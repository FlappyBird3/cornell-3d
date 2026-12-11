import * as THREE from 'three';

// Street View Point 048 — Thurston Avenue (lat 42.453714, lon -76.487554; local x=-242.7, z=-636.1)
// Note: In cornell_campus.json, the OSM footprint directly north of (-242.7, -636.1) at (-242.89, -667.99)
// is physically 210 Thurston Ave (Alpha Chi Omega, AXO), tagged as "Alpha Epsilon Pi"; and the adjacent
// western brick house at (-276.96, -668.66) is tagged as "Alpha Chi Omega".
export const BUILDING_OVERRIDES = {
  'Alpha Epsilon Pi': {
    wallColor: '#e8e4d8',
    trimColor: '#f4f1ea',
    roofColor: '#52504b',
    roofStyle: 'hip',
    windowStyle: 'classical_tall',
    stories: 2.2,
    hasDormers: false,
    hasPortico: false,
  },
  'Alpha Chi Omega': {
    wallColor: '#985042',
    trimColor: '#e4dfd4',
    roofColor: '#484a50',
    roofStyle: 'hip',
    windowStyle: 'brick_punched',
    stories: 2.5,
    hasDormers: false,
    hasPortico: false,
  },
};

function makeAxoFriezeTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f3f0e6';
  ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = '#d9d3c3';
  ctx.fillRect(0, 0, 512, 8);
  ctx.fillRect(0, 88, 512, 8);
  ctx.fillStyle = '#b99c5b';
  ctx.font = '700 54px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('\u0391 \u03A7 \u03A9', 256, 50);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePalladianWindowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f2efe6';
  ctx.fillRect(0, 0, 256, 128);

  // Center arched window
  ctx.fillStyle = '#24303e';
  ctx.beginPath();
  ctx.arc(128, 48, 28, Math.PI, 0);
  ctx.lineTo(156, 114);
  ctx.lineTo(100, 114);
  ctx.closePath();
  ctx.fill();

  // Flanking square diamond-mullion windows
  for (const wx of [34, 174]) {
    ctx.fillStyle = '#24303e';
    ctx.fillRect(wx, 52, 48, 58);
    ctx.strokeStyle = '#f2efe6';
    ctx.lineWidth = 3;
    ctx.strokeRect(wx, 52, 48, 58);
    ctx.beginPath();
    ctx.moveTo(wx, 52); ctx.lineTo(wx + 48, 110);
    ctx.moveTo(wx + 48, 52); ctx.lineTo(wx, 110);
    ctx.moveTo(wx + 24, 52); ctx.lineTo(wx + 24, 110);
    ctx.stroke();
  }

  // Center mullions
  ctx.strokeStyle = '#f2efe6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 20); ctx.lineTo(128, 114);
  ctx.moveTo(100, 56); ctx.lineTo(156, 56);
  ctx.moveTo(100, 86); ctx.lineTo(156, 86);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWarningSignTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e8b923';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#181818';
  ctx.lineWidth = 7;
  ctx.strokeRect(8, 8, 112, 112);
  ctx.strokeStyle = '#181818';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(64, 98);
  ctx.lineTo(64, 34);
  ctx.moveTo(36, 62);
  ctx.lineTo(92, 62);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Helper to sample a polyline at distance t and return point + unit tangent/normal
function samplePolyline(pts, step = 2.0) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const segLen = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.ceil(segLen / step));
    const tx = (x1 - x0) / segLen;
    const tz = (z1 - z0) / segLen;
    const nx = -tz;
    const nz = tx;
    for (let k = 0; k < n; k++) {
      const f = (k + 0.5) / n;
      out.push({
        x: x0 + (x1 - x0) * f,
        z: z0 + (z1 - z0) * f,
        len: segLen / n,
        angle: Math.atan2(x1 - x0, z1 - z0),
        tx, tz, nx, nz,
      });
    }
  }
  return out;
}

export function buildSector(ctx) {
  const { getHeight, nightLights } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_048';

  // Shared materials
  const creamMat = new THREE.MeshStandardMaterial({ color: '#ece8dc', roughness: 0.78 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f6f4ee', roughness: 0.68 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#514f4a', roughness: 0.88 });
  const redDoorMat = new THREE.MeshStandardMaterial({ color: '#8f2424', roughness: 0.55 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: '#21382b', roughness: 0.75 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#948f84', roughness: 0.92 });
  const capStoneMat = new THREE.MeshStandardMaterial({ color: '#b4afa4', roughness: 0.85 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#c4c1b8', roughness: 0.9 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#aba89f', roughness: 0.88 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#45484d', roughness: 0.92 });
  const gravelMat = new THREE.MeshStandardMaterial({ color: '#d8d5cc', roughness: 0.95 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#9e7c56', roughness: 0.85 });
  const poleWoodMat = new THREE.MeshStandardMaterial({ color: '#6b5c4c', roughness: 0.92 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#8c929a', roughness: 0.4, metalness: 0.75 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#202328', roughness: 0.45, metalness: 0.7 });
  const wireMat = new THREE.MeshBasicMaterial({ color: '#1b1d20' });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#334659', roughness: 0.18, metalness: 0.35 });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#4e3f32', roughness: 0.95 });
  const sycamoreBarkMat = new THREE.MeshStandardMaterial({ color: '#7b7365', roughness: 0.9 });

  const leafMats = [
    new THREE.MeshStandardMaterial({ color: '#386b2a', roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: '#477f31', roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: '#589438', roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ color: '#2d5822', roughness: 0.86 }),
  ];
  const coniferMats = [
    new THREE.MeshStandardMaterial({ color: '#234525', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#2d562d', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#1d3a20', roughness: 0.9 }),
  ];
  const groundcoverMat = new THREE.MeshStandardMaterial({ color: '#2f5a26', roughness: 0.9 });

  // =========================================================================
  // 1. 210 THURSTON AVE — ALPHA CHI OMEGA (AXO) TWO-STORY PORCH, GABLE & LAWN
  // =========================================================================
  {
    const axo = new THREE.Group();
    // Exact front polygon center of 210 Thurston Ave: x=-243.5, front edge z=-654.9
    // Compute maxH across building footprint to match campusBuilder eaveY = maxH + 2.2 * 3.65
    const bPts = [
      [-248.13, -654.78], [-253.96, -667.45], [-253.63, -675.8],
      [-235.68, -679.14], [-233.91, -663.06], [-238.93, -655.06],
    ];
    let maxH = -Infinity;
    for (const [bx, bz] of bPts) {
      const h = getHeight(bx, bz);
      if (h > maxH) maxH = h;
    }
    const eaveY = maxH + 2.2 * 3.65;
    const cx = -243.53;
    const frontZ = -654.85; // Building front face
    const porchDepth = 3.2;
    const porchW = 9.4;
    const porchCenterZ = frontZ + porchDepth * 0.5;
    const groundY = getHeight(cx, porchCenterZ);
    const floorY = Math.max(groundY + 0.55, maxH - 0.15);
    const secondFloorY = floorY + (eaveY - floorY) * 0.50;

    // Foundation plinth sunk 2.4m into slope
    const plinthH = 3.0;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.2, plinthH, porchDepth + 0.2), stoneMat);
    plinth.position.set(cx, floorY - plinthH * 0.5, porchCenterZ);
    plinth.receiveShadow = true;
    axo.add(plinth);

    // Ground floor porch deck slab
    const deck1 = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.3, 0.22, porchDepth + 0.3), concreteMat);
    deck1.position.set(cx, floorY + 0.11, porchCenterZ);
    deck1.receiveShadow = true;
    axo.add(deck1);

    // Back recessed clapboard screen wall (covers generic windows on the porch bay)
    const backWallH = eaveY - floorY;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(porchW - 0.2, backWallH, 0.25), creamMat);
    backWall.position.set(cx, floorY + backWallH * 0.5, frontZ + 0.08);
    backWall.receiveShadow = true;
    axo.add(backWall);

    // Crimson red front entry door + white surround + sidelights
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.55, 0.16), whiteMat);
    doorFrame.position.set(cx, floorY + 1.48, frontZ + 0.22);
    axo.add(doorFrame);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.35, 0.2), redDoorMat);
    door.position.set(cx, floorY + 1.40, frontZ + 0.25);
    axo.add(door);
    for (const sx of [-0.82, 0.82]) {
      const sideLight = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.9, 0.19), glassMat);
      sideLight.position.set(cx + sx, floorY + 1.45, frontZ + 0.24);
      axo.add(sideLight);
    }

    // 2nd-floor recessed door and windows
    const upperDoor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 0.18), whiteMat);
    upperDoor.position.set(cx + 0.4, secondFloorY + 1.25, frontZ + 0.22);
    axo.add(upperDoor);
    const upperDoorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.25, 0.2), glassMat);
    upperDoorGlass.position.set(cx + 0.4, secondFloorY + 1.55, frontZ + 0.23);
    axo.add(upperDoorGlass);
    for (const wx of [-2.8, 2.8]) {
      const wFrame = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.85, 0.16), whiteMat);
      wFrame.position.set(cx + wx, secondFloorY + 1.45, frontZ + 0.22);
      axo.add(wFrame);
      const wGlass = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.6, 0.18), glassMat);
      wGlass.position.set(cx + wx, secondFloorY + 1.45, frontZ + 0.23);
      axo.add(wGlass);
    }

    // 2nd-story veranda deck + frieze with AXO Greek letters
    const deck2 = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.35, 0.42, porchDepth + 0.35), whiteMat);
    deck2.position.set(cx, secondFloorY, porchCenterZ);
    deck2.castShadow = true;
    deck2.receiveShadow = true;
    axo.add(deck2);

    const axoSignMat = new THREE.MeshStandardMaterial({ map: makeAxoFriezeTexture(), roughness: 0.6 });
    const frieze = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.38, 0.85, 0.12), axoSignMat);
    frieze.position.set(cx, secondFloorY + 0.45, frontZ + porchDepth + 0.16);
    axo.add(frieze);

    // 2nd-story horizontal balcony balustrade
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.2, 0.12, 0.16), whiteMat);
    railTop.position.set(cx, secondFloorY + 1.05, frontZ + porchDepth + 0.05);
    axo.add(railTop);
    for (const side of [-1, 1]) {
      const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.88, porchDepth), whiteMat);
      sideRail.position.set(cx + side * (porchW * 0.5 - 0.1), secondFloorY + 0.62, porchCenterZ);
      axo.add(sideRail);
    }

    // 4 square white columns on ground floor + 4 on 2nd story
    const colOffsets = [-porchW * 0.46, -porchW * 0.17, porchW * 0.17, porchW * 0.46];
    const col1H = secondFloorY - floorY - 0.15;
    const col2H = eaveY - secondFloorY - 0.25;
    for (const ox of colOffsets) {
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, col1H, 0.36), whiteMat);
      c1.position.set(cx + ox, floorY + 0.2 + col1H * 0.5, frontZ + porchDepth - 0.15);
      c1.castShadow = true;
      axo.add(c1);

      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, col2H, 0.34), whiteMat);
      c2.position.set(cx + ox, secondFloorY + 0.2 + col2H * 0.5, frontZ + porchDepth - 0.15);
      c2.castShadow = true;
      axo.add(c2);
    }

    // Upper porch entablature / cornice beam
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.6, 0.48, porchDepth + 0.5), whiteMat);
    topBeam.position.set(cx, eaveY + 0.12, porchCenterZ + 0.05);
    topBeam.castShadow = true;
    axo.add(topBeam);

    // Front triangular gable pediment with triple Palladian attic window
    const gableW = porchW + 0.8;
    const gableH = 3.1;
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-gableW * 0.5, 0);
    gableShape.lineTo(gableW * 0.5, 0);
    gableShape.lineTo(0, gableH);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: porchDepth + 1.6, bevelEnabled: false });
    const gableMesh = new THREE.Mesh(gableGeo, creamMat);
    gableMesh.position.set(cx, eaveY + 0.32, frontZ - 1.2);
    gableMesh.castShadow = true;
    axo.add(gableMesh);

    // Gable sloped roof planes + white rake trim
    const halfSpan = gableW * 0.5 + 0.45;
    const slopeLen = Math.hypot(halfSpan, gableH + 0.2);
    const slopeAng = Math.atan2(gableH + 0.2, halfSpan);
    for (const side of [-1, 1]) {
      const rPlane = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.22, porchDepth + 2.2), roofMat);
      rPlane.position.set(
        cx + side * (halfSpan * 0.5),
        eaveY + 0.32 + (gableH + 0.2) * 0.5 + 0.1,
        frontZ + porchDepth * 0.5 - 0.4
      );
      rPlane.rotation.z = -side * slopeAng;
      rPlane.castShadow = true;
      axo.add(rPlane);

      const rake = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.26, 0.22), whiteMat);
      rake.position.set(
        cx + side * (halfSpan * 0.5),
        eaveY + 0.32 + (gableH + 0.2) * 0.5,
        frontZ + porchDepth + 0.42
      );
      rake.rotation.z = -side * slopeAng;
      axo.add(rake);
    }

    // Triple Palladian attic window centered on gable face
    const palladianMat = new THREE.MeshStandardMaterial({ map: makePalladianWindowTexture(), roughness: 0.4 });
    const atticWin = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.45, 0.14), palladianMat);
    atticWin.position.set(cx, eaveY + 1.45, frontZ + porchDepth + 0.42);
    axo.add(atticWin);

    // Entry steps + stepped concrete front walkway to north sidewalk
    const walkStartZ = frontZ + porchDepth + 0.2;
    const walkEndZ = -646.3;
    const steps = 8;
    for (let i = 0; i < steps; i++) {
      const f = (i + 0.5) / steps;
      const wz = walkStartZ + (walkEndZ - walkStartZ) * f;
      const wy = getHeight(cx, wz);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.35, (walkEndZ - walkStartZ) / steps + 0.15), concreteMat);
      seg.position.set(cx, wy - 0.08, wz);
      seg.receiveShadow = true;
      axo.add(seg);
    }

    // Two pairs of low coursed-stone masonry piers with flat limestone capstones flanking the walk
    const pierCoords = [
      [cx - 1.55, -650.9], [cx + 1.55, -650.9],
      [cx - 1.85, -648.6], [cx + 1.85, -648.6],
    ];
    for (const [px, pz] of pierCoords) {
      const py = getHeight(px, pz);
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.5, 0.95), stoneMat);
      pier.position.set(px, py + 0.12, pz);
      pier.castShadow = true;
      pier.receiveShadow = true;
      axo.add(pier);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 1.1), capStoneMat);
      cap.position.set(px, py + 0.92, pz);
      cap.castShadow = true;
      axo.add(cap);
    }
    // Low connecting stone cheek walls between front & rear piers
    for (const side of [-1, 1]) {
      const wx = cx + side * 1.7;
      const wz = -649.75;
      const wy = getHeight(wx, wz);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, 2.1), stoneMat);
      wall.position.set(wx, wy + 0.02, wz);
      wall.receiveShadow = true;
      axo.add(wall);
    }

    // Foundation ornamental shrubs flanking front porch and piers
    const shrubCoords = [
      [cx - 2.3, -651.5, 0.72], [cx + 2.3, -651.5, 0.68],
      [cx - 3.9, -651.8, 0.58], [cx + 4.0, -651.8, 0.65],
      [cx + 2.6, -648.5, 0.55], [cx - 2.6, -648.5, 0.48],
      [cx + 6.2, -652.4, 0.62],
    ];
    for (let i = 0; i < shrubCoords.length; i++) {
      const [sx, sz, sr] = shrubCoords[i];
      const sy = getHeight(sx, sz);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(sr, 1), leafMats[i % leafMats.length]);
      bush.scale.set(1.2, 0.85, 1.15);
      bush.position.set(sx, sy + sr * 0.55, sz);
      bush.castShadow = true;
      axo.add(bush);
    }

    // Wooden picnic table on the west side of the Alpha Chi Omega front lawn
    {
      const pt = new THREE.Group();
      const tx = -249.5, tz = -651.4;
      const ty = getHeight(tx, tz);
      pt.position.set(tx, ty, tz);
      pt.rotation.y = 0.28;
      // Tabletop
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.09, 0.85), woodMat);
      top.position.set(0, 0.76, 0);
      top.castShadow = true;
      pt.add(top);
      // Twin benches
      for (const bz of [-0.66, 0.66]) {
        const bench = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 0.30), woodMat);
        bench.position.set(0, 0.44, bz);
        bench.castShadow = true;
        pt.add(bench);
      }
      // A-frame legs sunk slightly into sloped lawn
      for (const lx of [-0.62, 0.62]) {
        for (const s of [-1, 1]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.1, 0.1), woodMat);
          leg.position.set(lx, 0.34, s * 0.34);
          leg.rotation.x = s * 0.42;
          pt.add(leg);
        }
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 1.5), woodMat);
        bar.position.set(lx, 0.38, 0);
        pt.add(bar);
      }
      axo.add(pt);
    }

    // Asphalt driveway east of 210 Thurston Ave
    for (let i = 0; i < 6; i++) {
      const dz = -647.5 - i * 2.8;
      const dx = -231.0 - i * 0.35;
      const dy = getHeight(dx, dz);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.3, 3.0), asphaltMat);
      slab.position.set(dx, dy - 0.1, dz);
      slab.rotation.y = 0.12;
      slab.receiveShadow = true;
      axo.add(slab);
    }

    group.add(axo);
  }

  // =========================================================================
  // 2. 205 THURSTON AVE (SOUTH SIDE) WHITE SUNROOM, SHUTTERS & GRAVEL DRIVE
  // =========================================================================
  {
    const h205 = new THREE.Group();
    // Sunroom/enclosed porch wing on the north-west street-facing side of (-231.3, -607.9)
    const sx = -234.8, sz = -614.4;
    const sy = getHeight(sx, sz);
    const sunBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.4, 3.4), stoneMat);
    sunBase.position.set(sx, sy - 0.9, sz);
    h205.add(sunBase);
    const sunBody = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.2, 3.3), whiteMat);
    sunBody.position.set(sx, sy + 1.85, sz);
    sunBody.castShadow = true;
    h205.add(sunBody);
    // Multi-pane sunroom windows facing Thurston Ave (-Z)
    for (let i = -2; i <= 2; i++) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.65, 0.12), glassMat);
      pane.position.set(sx + i * 1.0, sy + 2.05, sz - 1.66);
      h205.add(pane);
    }
    const sunRoof = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.35, 3.8), roofMat);
    sunRoof.position.set(sx, sy + 3.55, sz);
    sunRoof.rotation.x = -0.14;
    h205.add(sunRoof);

    // White fascia & corner pilasters on the sunroom so it blends cleanly with 205 Thurston
    const sunFascia = new THREE.Mesh(new THREE.BoxGeometry(5.75, 0.24, 3.55), whiteMat);
    sunFascia.position.set(sx, sy + 3.38, sz);
    h205.add(sunFascia);

    // Curved pale gravel/concrete driveway in front of 205 Thurston
    const drivePts = [
      [-239.0, -622.5], [-235.5, -619.0], [-231.0, -618.0], [-226.5, -619.5], [-223.5, -623.0],
    ];
    for (const seg of samplePolyline(drivePts, 2.2)) {
      const dy = getHeight(seg.x, seg.z);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.32, seg.len + 0.5), gravelMat);
      pad.position.set(seg.x, dy - 0.11, seg.z);
      pad.rotation.y = seg.angle;
      pad.receiveShadow = true;
      h205.add(pad);
    }

    // Lush roadside groundcover/myrtle beds along south sidewalk in front of 205 Thurston
    for (let gx = -238; gx <= -220; gx += 2.6) {
      const gz = -627.0 + (gx + 238) * 0.22;
      const gy = getHeight(gx, gz);
      const bed = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), groundcoverMat);
      bed.scale.set(1.5, 0.32, 1.1);
      bed.position.set(gx, gy + 0.14, gz);
      h205.add(bed);
    }

    group.add(h205);
  }

  // =========================================================================
  // 3. THURSTON AVENUE CURBS, MANHOLE, PARKING METERS, FENCE, SIGN & HYDRANT
  // =========================================================================
  const roadPts = [
    [-280.0, -638.6], [-263.4, -635.8], [-253.4, -634.5],
    [-247.9, -635.0], [-242.7, -636.1], [-231.9, -639.8],
    [-209.0, -645.7],
  ];
  for (const seg of samplePolyline(roadPts, 2.8)) {
    for (const side of [-1, 1]) {
      const cx = seg.x + seg.nx * (4.15 * side);
      const cz = seg.z + seg.nz * (4.15 * side);
      const cy = getHeight(cx, cz);
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, seg.len + 0.15), curbMat);
      curb.position.set(cx, cy - 0.14, cz);
      curb.rotation.y = seg.angle;
      curb.receiveShadow = true;
      group.add(curb);
    }
  }

  // Stormwater manhole cover in Thurston Ave asphalt (visible in sv_180)
  {
    const mx = -243.0, mz = -633.6;
    const my = getHeight(mx, mz);
    const manhole = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.06, 18), darkMetalMat);
    manhole.position.set(mx, my + 0.04, mz);
    group.add(manhole);
  }

  // Twin-head Ithaca parking meters (north verge + south verge)
  function addTwinParkingMeter(x, z, rotY = 0) {
    const m = new THREE.Group();
    const y = getHeight(x, z);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.55, 8), metalMat);
    post.position.y = 0.52;
    m.add(post);
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.06), metalMat);
    yoke.position.y = 1.24;
    m.add(yoke);
    for (const ox of [-0.17, 0.17]) {
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.12), metalMat);
      head.position.set(ox, 1.44, 0);
      head.castShadow = true;
      m.add(head);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.14), darkMetalMat);
      visor.position.set(ox, 1.48, 0);
      m.add(visor);
    }
    group.add(m);
  }
  addTwinParkingMeter(-242.8, -642.2, 0.25);
  addTwinParkingMeter(-241.0, -629.5, -0.2);
  addTwinParkingMeter(-258.5, -628.6, 0.1);

  // Black metal post-and-rail fence along the south sidewalk west of 205 Thurston
  {
    const fencePts = [
      [-243.0, -627.4], [-249.1, -626.3], [-257.2, -626.8], [-274.2, -628.6],
    ];
    for (const seg of samplePolyline(fencePts, 2.4)) {
      const fy = getHeight(seg.x, seg.z);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.35, 6), darkMetalMat);
      post.position.set(seg.x, fy + 0.35, seg.z);
      group.add(post);
      for (const ry of [0.42, 0.88]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, seg.len + 0.05), darkMetalMat);
        rail.position.set(seg.x, fy + ry, seg.z);
        rail.rotation.y = seg.angle;
        group.add(rail);
      }
    }
  }

  // Yellow diamond road warning sign & silver/white fire hydrant near Barton Pl curve (NW verge)
  {
    const sx = -272.0, sz = -642.4;
    const sy = getHeight(sx, sz);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.6, 0.07), darkMetalMat);
    post.position.set(sx, sy + 1.0, sz);
    group.add(post);
    const signMat = new THREE.MeshStandardMaterial({ map: makeWarningSignTexture(), roughness: 0.45 });
    const diamond = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 0.04), signMat);
    diamond.position.set(sx, sy + 2.25, sz);
    diamond.rotation.y = 1.35;
    diamond.rotation.z = Math.PI / 4;
    group.add(diamond);

    // Hydrant / post
    const hx = -267.4, hz = -641.5;
    const hy = getHeight(hx, hz);
    const hydBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.95, 10), whiteMat);
    hydBody.position.set(hx, hy + 0.32, hz);
    group.add(hydBody);
    const hydCap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 10), metalMat);
    hydCap.position.set(hx, hy + 0.82, hz);
    group.add(hydCap);
  }

  // =========================================================================
  // 4. WOODEN UTILITY POLES, TRANSFORMER, STREETLIGHT & OVERHEAD POWER LINES
  // =========================================================================
  const poleAnchors = [];
  function addUtilityPole(x, z, opts = {}) {
    const { hasTransformer = false, hasLamp = false, rotY = 0 } = opts;
    const y = getHeight(x, z);
    const h = 11.2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.21, h + 1.6, 10), poleWoodMat);
    pole.position.set(x, y + (h - 1.6) * 0.5, z);
    pole.castShadow = true;
    group.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.14), poleWoodMat);
    arm.position.set(x, y + h - 0.5, z);
    arm.rotation.y = rotY;
    group.add(arm);

    if (hasTransformer) {
      const tx = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.95, 12), metalMat);
      tx.position.set(x + Math.cos(rotY) * 0.42, y + h - 1.55, z - Math.sin(rotY) * 0.42);
      tx.castShadow = true;
      group.add(tx);
    }

    if (hasLamp) {
      const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.2), metalMat);
      lampArm.position.set(x, y + h - 2.3, z + 1.0);
      group.add(lampArm);
      const lampGlowMat = new THREE.MeshStandardMaterial({
        color: '#fff3d6',
        emissive: new THREE.Color('#ffcf78'),
        emissiveIntensity: 1.4,
        roughness: 0.2,
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), lampGlowMat);
      bulb.position.set(x, y + h - 2.42, z + 2.0);
      group.add(bulb);
      if (nightLights) nightLights.push(lampGlowMat);
    }

    poleAnchors.push(new THREE.Vector3(x, y + h - 0.4, z));
  }

  // North side utility pole line (matches sv_0, sv_60, sv_240, sv_300)
  addUtilityPole(-278.0, -644.2, { rotY: 0.15 });
  addUtilityPole(-257.5, -641.8, { hasTransformer: true, rotY: 0.18 });
  addUtilityPole(-221.5, -648.5, { hasLamp: true, rotY: -0.25 });
  addUtilityPole(-201.0, -652.0, { rotY: -0.15 });
  // South side utility pole (visible in sv_180 & sv_240)
  addUtilityPole(-255.0, -628.5, { rotY: 0.1 });

  // Overhead power cables spanning the 4 north-side poles
  for (let i = 0; i < 3; i++) {
    const a = poleAnchors[i];
    const b = poleAnchors[i + 1];
    for (const [dy, dz] of [[0, -0.55], [0, 0.55], [-1.1, 0]]) {
      const mid = a.clone().lerp(b, 0.5);
      mid.y -= 0.75;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(a.x, a.y + dy, a.z + dz),
        new THREE.Vector3(mid.x, mid.y + dy, mid.z + dz),
        new THREE.Vector3(b.x, b.y + dy, b.z + dz)
      );
      const cableGeo = new THREE.TubeGeometry(curve, 12, 0.024, 4, false);
      group.add(new THREE.Mesh(cableGeo, wireMat));
    }
  }

  // =========================================================================
  // 5. CHAMPAGNE/BEIGE PARKED SEDAN ALONG SOUTH CURB OF THURSTON AVE
  // =========================================================================
  {
    const car = new THREE.Group();
    const cx = -224.2, cz = -638.0;
    const cy = getHeight(cx, cz);
    car.position.set(cx, cy + 0.04, cz);
    car.rotation.y = 1.82; // Parallel to south curb of Thurston Ave facing WNW

    const bodyMat = new THREE.MeshStandardMaterial({ color: '#b8b099', roughness: 0.32, metalness: 0.45 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1c1e', roughness: 0.85 });
    const hubMat = new THREE.MeshStandardMaterial({ color: '#c4c8ce', roughness: 0.35, metalness: 0.8 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 4.55), bodyMat);
    chassis.position.y = 0.62;
    chassis.castShadow = true;
    car.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.56, 2.25), bodyMat);
    cabin.position.set(0, 1.15, -0.18);
    cabin.castShadow = true;
    car.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.46, 2.3), glassMat);
    windshield.position.set(0, 1.14, -0.18);
    car.add(windshield);

    for (const [wx, wz] of [[-0.86, 1.38], [0.86, 1.38], [-0.86, -1.38], [0.86, -1.38]]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.32, wz);
      car.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 10), hubMat);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(wx, 0.32, wz);
      car.add(hub);
    }
    group.add(car);
  }

  // =========================================================================
  // 6. MATURE CORNELL HEIGHTS TREES (HEMLOCKS, MAPLES, SYCAMORES, ORNAMENTALS)
  // =========================================================================
  function addDeciduousTree(x, z, scale = 1.0, opts = {}) {
    const { leanX = 0, leanZ = 0, multiTrunk = false, sycamore = false, guard = false, seed = 1 } = opts;
    const t = new THREE.Group();
    const y = getHeight(x, z);
    t.position.set(x, y, z);

    const bMat = sycamore ? sycamoreBarkMat : barkMat;
    const trunkH = 5.4 * scale;
    const trunkR = 0.26 * scale;
    const trunks = multiTrunk ? [[-0.22, 0.1, -0.07, 0.05], [0.24, -0.08, 0.08, -0.04], [0, 0.18, 0.02, 0.07]] : [[0, 0, leanX, leanZ]];

    for (const [ox, oz, lx, lz] of trunks) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(trunkR * 0.65, trunkR * 1.15, trunkH + 1.8, 8), bMat);
      trunk.position.set(ox, (trunkH - 1.8) * 0.5, oz);
      trunk.rotation.z = -lx;
      trunk.rotation.x = lz;
      trunk.castShadow = true;
      t.add(trunk);
    }

    if (guard) {
      const meshGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 1.35, 8, 1, true), darkMetalMat);
      meshGuard.position.y = 0.65;
      t.add(meshGuard);
    }

    // Multi-lobe organic leafy crown
    const topX = Math.sin(leanX) * trunkH;
    const topZ = Math.sin(leanZ) * trunkH;
    const lobes = [
      [0, 0, 0, 2.7],
      [1.4, -0.5, 0.9, 2.1],
      [-1.5, -0.4, 0.8, 2.0],
      [0.6, -0.3, -1.4, 2.1],
      [-0.8, 0.9, -0.5, 1.9],
    ];
    for (let i = 0; i < lobes.length; i++) {
      const [lx, ly, lz, r] = lobes[i];
      const lobe = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), leafMats[(i + seed) % leafMats.length]);
      lobe.scale.set(1.18, 0.86, 1.15);
      lobe.position.set(topX + lx * scale, trunkH + 0.9 * scale + ly * scale, topZ + lz * scale);
      lobe.castShadow = true;
      t.add(lobe);
    }
    group.add(t);
  }

  function addConiferTree(x, z, scale = 1.0, seed = 0) {
    const t = new THREE.Group();
    const y = getHeight(x, z);
    t.position.set(x, y, z);

    const h = 11.5 * scale;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.32 * scale, h + 1.8, 8), barkMat);
    trunk.position.y = (h - 1.8) * 0.5;
    trunk.castShadow = true;
    t.add(trunk);

    const tiers = 5;
    for (let i = 0; i < tiers; i++) {
      const f = i / (tiers - 1);
      const r = (3.4 - f * 2.1) * scale;
      const ch = (3.4 - f * 0.8) * scale;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, ch, 9), coniferMats[(i + seed) % coniferMats.length]);
      cone.position.y = (2.4 + i * 2.05) * scale;
      cone.castShadow = true;
      t.add(cone);
    }
    group.add(t);
  }

  // North verge ornamental street trees right in front of Alpha Chi Omega (sv_0, sv_60, sv_300)
  addDeciduousTree(-246.0, -642.8, 0.56, { guard: true, seed: 2 });
  addDeciduousTree(-235.5, -644.8, 0.72, { leanX: -0.22, leanZ: 0.14, seed: 1 });

  // Towering Hemlock/Spruce evergreen grove west of Alpha Chi Omega lawn (sv_0, sv_300)
  addConiferTree(-256.8, -650.5, 1.25, 0);
  addConiferTree(-261.2, -654.2, 1.35, 1);
  addConiferTree(-264.8, -648.6, 1.15, 2);
  addConiferTree(-258.5, -660.5, 1.2, 1);
  addConiferTree(-267.5, -656.8, 1.1, 0);

  // Mature deciduous woods east of Alpha Chi Omega driveway (sv_0, sv_60)
  addDeciduousTree(-225.2, -656.5, 1.45, { seed: 0 });
  addDeciduousTree(-218.8, -659.8, 1.55, { seed: 2 });
  addDeciduousTree(-213.5, -656.2, 1.35, { seed: 1 });
  addDeciduousTree(-229.5, -661.5, 1.25, { seed: 3 });

  // South side towering American Sycamore / Maple canopy tunnel along Thurston Ave (sv_60, sv_120, sv_180, sv_240)
  addDeciduousTree(-220.8, -634.0, 1.55, { leanZ: -0.18, sycamore: true, seed: 1 });
  addDeciduousTree(-214.5, -636.2, 1.45, { leanZ: -0.14, sycamore: true, seed: 2 });
  addConiferTree(-224.0, -628.0, 0.92, 1);
  addConiferTree(-219.5, -624.5, 0.98, 2);
  addDeciduousTree(-236.8, -622.2, 1.55, { multiTrunk: true, seed: 0 });
  addDeciduousTree(-244.6, -621.8, 1.6, { multiTrunk: true, seed: 3 });
  addDeciduousTree(-250.5, -624.5, 1.45, { seed: 1 });
  addDeciduousTree(-257.8, -624.8, 1.5, { seed: 2 });
  addDeciduousTree(-264.5, -625.5, 1.45, { seed: 0 });
  addDeciduousTree(-271.5, -626.8, 1.4, { seed: 3 });

  // Understory foliage bushes along west & east woodland edges
  const hedgeCoords = [
    [-256.5, -646.5, 1.3], [-260.5, -646.0, 1.4], [-264.5, -645.8, 1.2],
    [-226.5, -651.8, 1.4], [-222.5, -653.5, 1.5], [-248.5, -625.8, 1.3],
    [-253.8, -626.0, 1.2], [-261.2, -626.8, 1.3],
  ];
  for (let i = 0; i < hedgeCoords.length; i++) {
    const [hx, hz, hr] = hedgeCoords[i];
    const hy = getHeight(hx, hz);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(hr, 1), leafMats[i % leafMats.length]);
    bush.scale.set(1.4, 0.85, 1.2);
    bush.position.set(hx, hy + hr * 0.45, hz);
    bush.castShadow = true;
    group.add(bush);
  }

  return { group };
}
