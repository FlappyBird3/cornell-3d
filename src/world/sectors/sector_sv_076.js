import * as THREE from 'three';

// Street View Point 076 — 524 College Avenue (Myron Taylor Hall / Cornell Law School & Snee Hall)
// Local anchor: (x = -56.1, z = 461.5), GPS: (42.443854, -76.485283)

export const BUILDING_OVERRIDES = {
  'Snee Hall': {
    wallColor: '#b5a88e',
    trimColor: '#c9bea6',
    roofColor: '#565a60',
    windowStyle: 'modern_curtain',
    roofStyle: 'flat_parapet',
    stories: 4,
  },
  'Myron Taylor Hall': {
    wallColor: '#998b74',
    trimColor: '#d9d0bd',
    roofColor: '#6b6864',
    windowStyle: 'gothic_lancet',
    roofStyle: 'gothic_steep',
    hasDormers: true,
    stories: 4,
  },
  'Hollister Hall;DeFrees Laboratory': {
    wallColor: '#a65a48',
    trimColor: '#cdc4b0',
    roofColor: '#50545a',
    windowStyle: 'modern_curtain',
    stories: 4,
  },
};

// Exact OSM College Ave centerline polyline through point 076 (-56.1, 461.5)
const COLLEGE_AVE_PTS = [
  [-42.0, 419.0],
  [-45.7, 432.1],
  [-56.1, 461.5],
  [-58.5, 471.2],
  [-60.0, 478.7],
  [-60.9, 486.0],
  [-60.9, 493.0],
  [-60.4, 499.5],
  [-59.3, 507.6],
];

function sampleCollegeAve(z) {
  for (let i = 0; i < COLLEGE_AVE_PTS.length - 1; i++) {
    const [x0, z0] = COLLEGE_AVE_PTS[i];
    const [x1, z1] = COLLEGE_AVE_PTS[i + 1];
    if (z <= z1 || i === COLLEGE_AVE_PTS.length - 2) {
      const t = Math.max(0, Math.min(1, (z - z0) / (z1 - z0)));
      const x = x0 + (x1 - x0) * t;
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz) || 1;
      // Tangent pointing south (+z), normal pointing east (+x)
      const tx = dx / len;
      const tz = dz / len;
      const nx = dz / len;
      const nz = -dx / len;
      return { x, z, tx, tz, nx, nz, angle: Math.atan2(dx, dz) };
    }
  }
  return { x: -56.1, z, tx: 0, tz: 1, nx: 1, nz: 0, angle: 0 };
}

function makeLlenrocStoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#8b7e68';
  g.fillRect(0, 0, 256, 256);
  const tones = ['#9e9078', '#857862', '#ad9e84', '#746957', '#948670', '#a6967c'];
  for (let row = 0; row < 22; row++) {
    const y = row * 12;
    let x = (row % 2) * -18;
    let idx = row * 13;
    while (x < 256) {
      const w = 22 + ((idx * 19) % 30);
      g.fillStyle = tones[idx % tones.length];
      g.fillRect(x + 1, y + 1, w - 2, 10);
      x += w;
      idx++;
    }
    g.fillStyle = 'rgba(220,212,195,0.28)';
    g.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFlutedConcreteTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#b4a88f';
  g.fillRect(0, 0, 256, 256);
  // Vertical board-formed concrete ribs/flutes matched to Snee Hall retaining wall
  for (let x = 0; x < 256; x += 8) {
    g.fillStyle = 'rgba(72,64,52,0.28)';
    g.fillRect(x, 0, 2, 256);
    g.fillStyle = 'rgba(235,228,210,0.22)';
    g.fillRect(x + 2, 0, 2, 256);
  }
  // Subtle weathering stain near bottom
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(60,54,42,0.12)');
  grad.addColorStop(0.7, 'rgba(60,54,42,0.0)');
  grad.addColorStop(1, 'rgba(48,44,34,0.34)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBannerTexture(text, bg, fg = '#f5f2eb') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 128, 512);
  g.strokeStyle = 'rgba(255,255,255,0.25)';
  g.lineWidth = 4;
  g.strokeRect(8, 8, 112, 496);
  g.save();
  g.translate(64, 256);
  g.rotate(-Math.PI / 2);
  g.fillStyle = fg;
  g.font = '700 28px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 0, 0);
  g.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSharrowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 256);
  g.strokeStyle = 'rgba(242,244,248,0.82)';
  g.fillStyle = 'rgba(242,244,248,0.82)';
  g.lineWidth = 8;
  // Two chevrons
  for (const cy of [42, 82]) {
    g.beginPath();
    g.moveTo(32, cy + 22);
    g.lineTo(64, cy);
    g.lineTo(96, cy + 22);
    g.stroke();
  }
  // Simplified bicycle icon
  g.beginPath();
  g.arc(38, 196, 18, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(90, 196, 18, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.moveTo(38, 196);
  g.lineTo(64, 162);
  g.lineTo(90, 196);
  g.moveTo(52, 162);
  g.lineTo(74, 162);
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLouverTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#25282c';
  g.fillRect(0, 0, 128, 128);
  for (let y = 6; y < 128; y += 10) {
    g.fillStyle = '#4e545c';
    g.fillRect(0, y, 128, 4);
    g.fillStyle = '#181a1d';
    g.fillRect(0, y + 4, 128, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_076_college_ave';
  const getH = (x, z) => ctx.getHeight(x, z);

  // Shared materials
  const stoneTex = makeLlenrocStoneTexture();
  stoneTex.repeat.set(2.5, 4.5);
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.88, metalness: 0.04 });

  const stoneTileTex = makeLlenrocStoneTexture();
  stoneTileTex.repeat.set(1.5, 1.5);
  const stoneLowMat = new THREE.MeshStandardMaterial({ map: stoneTileTex, roughness: 0.9, metalness: 0.04 });

  const limestoneMat = new THREE.MeshStandardMaterial({ color: 0xd9d0bd, roughness: 0.86, metalness: 0.04 });
  const slateMat = new THREE.MeshStandardMaterial({ color: 0x6b6864, roughness: 0.85, metalness: 0.06 });
  const darkGlassMat = new THREE.MeshStandardMaterial({ color: 0x263544, roughness: 0.2, metalness: 0.55 });
  const darkBronzeMat = new THREE.MeshStandardMaterial({ color: 0x2b2926, roughness: 0.45, metalness: 0.65 });
  const woodDoorMat = new THREE.MeshStandardMaterial({ color: 0x3b2f24, roughness: 0.7, metalness: 0.1 });

  const flutedTex = makeFlutedConcreteTexture();
  flutedTex.repeat.set(4, 1);
  const flutedMat = new THREE.MeshStandardMaterial({ map: flutedTex, roughness: 0.9, metalness: 0.04 });
  const precastMat = new THREE.MeshStandardMaterial({ color: 0xbfb39a, roughness: 0.86, metalness: 0.04 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xd0cec6, roughness: 0.89, metalness: 0.02 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xa69d8c, roughness: 0.88, metalness: 0.04 });
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x4b7d31, roughness: 0.92, metalness: 0.0 });
  const mulchMat = new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.96, metalness: 0.0 });

  const redBannerMat = new THREE.MeshStandardMaterial({
    map: makeBannerTexture('CORNELL LAW', '#b31b1b'),
    roughness: 0.75,
    side: THREE.DoubleSide,
  });
  const oliveBannerMat = new THREE.MeshStandardMaterial({
    map: makeBannerTexture('CORNELL LAW', '#5c6642'),
    roughness: 0.75,
    side: THREE.DoubleSide,
  });

  // Helper: add a box whose bottom sits at (yGround - sink) and top at (yGround + topH)
  function addGroundedBox(w, topH, d, x, z, mat, rotY = 0, sink = 2.0, yRef = null) {
    const baseY = yRef !== null ? yRef : getH(x, z);
    const totalH = topH + sink;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, d), mat);
    mesh.position.set(x, baseY - sink + totalH / 2, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // =========================================================================
  // 1. MYRON TAYLOR HALL — CENTRAL COLLEGIATE GOTHIC TOWER & PORTAL
  //    (West side of College Ave, x ≈ -70.4, z ≈ 468.5, seen in 240° & 300°)
  // =========================================================================
  {
    const tx = -71.2;
    const tz = 468.5;
    const ty = getH(tx, tz);
    const towerW = 8.4; // X depth
    const towerD = 8.6; // Z width
    const towerH = 23.5;

    // Main square stone tower shaft
    addGroundedBox(towerW, towerH, towerD, tx, tz, stoneMat, 0, 2.5, ty);

    // 4 stepped Gothic corner buttresses on east/west corners
    const buttressOffsets = [
      [towerW / 2 + 0.15, towerD / 2 - 0.3],
      [towerW / 2 + 0.15, -towerD / 2 + 0.3],
      [-towerW / 2 - 0.15, towerD / 2 - 0.3],
      [-towerW / 2 - 0.15, -towerD / 2 + 0.3],
    ];
    for (const [bx, bz] of buttressOffsets) {
      // Lower broader tier
      addGroundedBox(1.15, 11.5, 1.15, tx + bx, tz + bz, stoneLowMat, 0, 2.5, ty);
      // Limestone cap at tier 1
      const cap1 = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.35, 1.25), limestoneMat);
      cap1.position.set(tx + bx, ty + 11.65, tz + bz);
      group.add(cap1);
      // Upper narrower tier
      addGroundedBox(0.85, 22.8, 0.85, tx + bx * 0.96, tz + bz * 0.96, stoneLowMat, 0, 2.0, ty);
      const cap2 = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.4, 0.98), limestoneMat);
      cap2.position.set(tx + bx * 0.96, ty + 23.0, tz + bz * 0.96);
      group.add(cap2);
    }

    // Tower limestone cornice & parapet crown
    const crown = new THREE.Mesh(new THREE.BoxGeometry(towerW + 0.5, 0.7, towerD + 0.5), limestoneMat);
    crown.position.set(tx, ty + towerH + 0.25, tz);
    crown.castShadow = true;
    group.add(crown);

    // Paired vertical stone-framed windows up the east face (4 stories + arched belfry)
    const eastFaceX = tx + towerW / 2 + 0.04;
    for (const wy of [9.6, 12.6, 15.6, 18.6]) {
      for (const wz of [-1.15, 1.15]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.1, 1.25), limestoneMat);
        frame.position.set(eastFaceX, ty + wy, tz + wz);
        group.add(frame);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.75, 0.92), darkGlassMat);
        glass.position.set(eastFaceX + 0.03, ty + wy, tz + wz);
        group.add(glass);
      }
    }
    // Upper belfry twin recessed openings
    for (const wz of [-1.35, 1.35]) {
      const belfry = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.0, 1.45), darkBronzeMat);
      belfry.position.set(eastFaceX + 0.02, ty + 21.5, tz + wz);
      group.add(belfry);
    }

    // Grand Limestone Entrance Portal ("CORNELL LAW SCHOOL") on east face
    const portalX = eastFaceX + 0.35;
    addGroundedBox(0.9, 7.6, 4.8, portalX, tz, limestoneMat, 0, 2.2, ty);
    // Portal cornice hood
    const portalHood = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.4, 5.2), limestoneMat);
    portalHood.position.set(portalX + 0.1, ty + 7.65, tz);
    group.add(portalHood);

    // Recessed arched dark wood/glass entrance doors
    const doorRecess = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.4, 2.8), woodDoorMat);
    doorRecess.position.set(portalX + 0.35, ty + 1.8, tz);
    group.add(doorRecess);
    for (const dz of [-0.68, 0.68]) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.48, 2.6, 0.95), darkGlassMat);
      pane.position.set(portalX + 0.38, ty + 1.85, tz + dz);
      group.add(pane);
    }

    // Inscribed "CORNELL LAW SCHOOL" limestone frieze above doorway
    const signTex = ctx.makeSignTexture('CORNELL LAW SCHOOL', '#d9d0bd', '#5a5244', 512, 96);
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 0.65),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.8 })
    );
    signMesh.position.set(portalX + 0.48, ty + 4.1, tz);
    signMesh.rotation.y = Math.PI / 2;
    group.add(signMesh);

    // 4-part mullioned limestone window above portal sign
    const transomGlass = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.9, 3.2), darkGlassMat);
    transomGlass.position.set(portalX + 0.42, ty + 5.9, tz);
    group.add(transomGlass);
    for (const mz of [-0.8, 0, 0.8]) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.0, 0.14), limestoneMat);
      mullion.position.set(portalX + 0.44, ty + 5.9, tz + mz);
      group.add(mullion);
    }

    // Flanking wrought-iron wall lanterns (with night glow)
    for (const lz of [-2.25, 2.25]) {
      const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.55, 0.32), darkBronzeMat);
      lantern.position.set(portalX + 0.6, ty + 3.4, tz + lz);
      group.add(lantern);
      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xffe4b5,
        emissive: 0xffc978,
        emissiveIntensity: 0.4,
      });
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.35, 0.22), bulbMat);
      bulb.position.set(portalX + 0.62, ty + 3.4, tz + lz);
      group.add(bulb);
      if (ctx.nightLights) ctx.nightLights.push(bulbMat);
    }

    // Two tall vertical olive-green banners flanking the tower portal
    for (const bz of [-3.35, 3.35]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), darkBronzeMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(eastFaceX + 0.45, ty + 7.4, tz + bz);
      group.add(rod);
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 3.4), oliveBannerMat);
      banner.position.set(eastFaceX + 0.62, ty + 5.6, tz + bz);
      banner.rotation.y = Math.PI / 2;
      group.add(banner);
    }

    // Projecting curved/slotted Llenroc stone entry terrace & parapet wall
    const terrX = -65.2;
    const terrY = getH(terrX, tz);
    // Entry terrace deck
    addGroundedBox(4.0, 0.45, 9.2, -66.6, tz, limestoneMat, 0, 2.0, terrY);
    // Low slotted stone parapet along the east edge of the terrace (5 piers + coping)
    addGroundedBox(0.55, 0.55, 8.8, terrX, tz, stoneLowMat, 0, 2.0, terrY);
    for (let i = -3; i <= 3; i++) {
      addGroundedBox(0.55, 1.35, 0.58, terrX, tz + i * 1.25, stoneLowMat, 0, 0.4, terrY);
    }
    // Limestone coping across the balustrade top
    const coping = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.18, 9.2), limestoneMat);
    coping.position.set(terrX, terrY + 1.44, tz);
    coping.castShadow = true;
    group.add(coping);
    // End return walls
    addGroundedBox(2.4, 1.35, 0.55, -66.1, tz - 4.3, stoneLowMat, 0, 2.0, terrY);
    addGroundedBox(2.4, 1.35, 0.55, -66.1, tz + 4.3, stoneLowMat, 0, 2.0, terrY);
  }

  // =========================================================================
  // 2. MYRON TAYLOR HALL — NORTH GABLE WING, CHIMNEY, RED BANNERS & STAIRS
  //    (x ≈ -66.4, z ≈ 431..450, seen in 0° & 300°)
  // =========================================================================
  {
    const gx = -66.4;
    const gz = 440.2;
    const gy = getH(gx, gz);

    // Projecting stone gable end peak rising above eaves (z = 432.5..448)
    const eaveY = gy + 15.2;
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-7.6, 0);
    gableShape.lineTo(7.6, 0);
    gableShape.lineTo(0, 6.0);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 3.8, bevelEnabled: false });
    const gableMesh = new THREE.Mesh(gableGeo, stoneMat);
    gableMesh.rotation.y = Math.PI / 2;
    gableMesh.position.set(gx - 3.6, eaveY, gz);
    gableMesh.castShadow = true;
    group.add(gableMesh);

    // Limestone coping along both gable slopes + apex medallion
    const slopeLen = Math.hypot(7.6, 6.0) + 0.4;
    const slopeAngle = Math.atan2(6.0, 7.6);
    for (const dir of [-1, 1]) {
      const cope = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.35, slopeLen), limestoneMat);
      cope.position.set(gx + 0.1, eaveY + 3.05, gz + dir * 3.85);
      cope.rotation.x = dir * slopeAngle;
      group.add(cope);
    }
    const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.25, 16), limestoneMat);
    medallion.rotation.z = Math.PI / 2;
    medallion.position.set(gx + 0.22, eaveY + 4.5, gz);
    group.add(medallion);

    // Tall Llenroc stone chimney stack at SE corner of north gable wing
    addGroundedBox(1.85, 20.8, 1.85, -67.1, 449.2, stoneMat, 0, 2.5, gy);
    const chimCap = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.45, 2.15), limestoneMat);
    chimCap.position.set(-67.1, gy + 21.0, 449.2);
    group.add(chimCap);

    // Large multi-pane limestone Gothic traceried window above the north entrance
    const winX = gx + 0.15;
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 6.4, 4.4), limestoneMat);
    winFrame.position.set(winX, gy + 8.6, gz);
    group.add(winFrame);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.38, 5.8, 3.8), darkGlassMat);
    winGlass.position.set(winX + 0.04, gy + 8.6, gz);
    group.add(winGlass);
    for (const mz of [-1.2, -0.4, 0.4, 1.2]) {
      const mul = new THREE.Mesh(new THREE.BoxGeometry(0.42, 5.9, 0.12), limestoneMat);
      mul.position.set(winX + 0.06, gy + 8.6, gz + mz);
      group.add(mul);
    }
    for (const my of [6.9, 8.6, 10.3]) {
      const tran = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 3.9), limestoneMat);
      tran.position.set(winX + 0.06, gy + my, gz);
      group.add(tran);
    }

    // Two tall vertical Cornell Red ("CORNELL LAW") banners flanking the gable window
    for (const bz of [-2.85, 2.85]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), darkBronzeMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.set(winX + 0.45, gy + 8.9, gz + bz);
      group.add(rod);
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 3.6), redBannerMat);
      banner.position.set(winX + 0.65, gy + 7.0, gz + bz);
      banner.rotation.y = Math.PI / 2;
      group.add(banner);
    }

    // Dark-framed glazed entrance doors at top of stairs
    const entY = gy + 1.4;
    const entFrame = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.5, 4.2), darkBronzeMat);
    entFrame.position.set(gx + 0.25, entY + 1.75, gz);
    group.add(entFrame);
    const entGlass = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.0, 3.6), darkGlassMat);
    entGlass.position.set(gx + 0.28, entY + 1.7, gz);
    group.add(entGlass);

    // Wide 7-step granite/concrete entrance stairs leading down to the plaza
    const steps = 7;
    const stairW = 5.8;
    for (let s = 0; s < steps; s++) {
      const stepX = gx + 0.6 + s * 0.42;
      const stepTop = 1.4 - s * 0.2;
      addGroundedBox(0.5, Math.max(0.15, stepTop), stairW, stepX, gz, sidewalkMat, 0, 1.8, gy);
    }
    // Dark metal stair handrails on both sides
    for (const hz of [-stairW / 2 + 0.15, stairW / 2 - 0.15]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.2, 6), darkBronzeMat);
      rail.position.set(gx + 1.9, gy + 1.55, gz + hz);
      rail.rotation.z = 0.44;
      group.add(rail);
      for (const px of [0.65, 3.1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 6), darkBronzeMat);
        post.position.set(gx + px, gy + (px < 1 ? 1.8 : 0.75), gz + hz);
        group.add(post);
      }
    }

    // South Wing Cross-Gable & Slate Dormers (z = 483, seen in 180° & 240°)
    const sy = getH(-70.4, 483.5);
    const sgEaveY = sy + 15.6;
    const sgShape = new THREE.Shape();
    sgShape.moveTo(-4.6, 0);
    sgShape.lineTo(4.6, 0);
    sgShape.lineTo(0, 4.0);
    sgShape.closePath();
    const sgMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(sgShape, { depth: 2.6, bevelEnabled: false }), stoneMat);
    sgMesh.rotation.y = Math.PI / 2;
    sgMesh.position.set(-72.8, sgEaveY, 484.5);
    group.add(sgMesh);

    // Roof dormers along Myron Taylor Hall east slate roof (z = 456, 461, 477)
    for (const dz of [456.5, 461.5, 477.5]) {
      const dy = getH(-70.8, dz);
      const dormBox = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 1.6), stoneLowMat);
      dormBox.position.set(-71.4, dy + 16.4, dz);
      group.add(dormBox);
      const dormRoof = new THREE.Mesh(new THREE.ConeGeometry(1.35, 1.1, 4), slateMat);
      dormRoof.rotation.y = Math.PI / 4;
      dormRoof.position.set(-71.4, dy + 17.6, dz);
      group.add(dormRoof);
    }
  }

  // =========================================================================
  // 3. SNEE HALL — FLUTED CONCRETE RETAINING WALL, PODIUM, COLONNADE & VENTS
  //    (East side of College Ave, z = 440..501, seen in 60°, 120°, 180°)
  // =========================================================================
  {
    // Retaining wall polyline following the hillside north of Snee Hall + Snee Hall's curved west plinth
    const wallPts = [
      [-41.8, 442.0],
      [-44.5, 452.0],
      [-47.0, 462.5],
      [-47.6, 466.5],
      [-51.1, 475.5],
      [-53.6, 488.5],
      [-53.2, 499.0],
      [-51.4, 504.0],
    ];

    const louverMat = new THREE.MeshStandardMaterial({ map: makeLouverTexture(), roughness: 0.65, metalness: 0.4 });

    for (let i = 0; i < wallPts.length - 1; i++) {
      const [x0, z0] = wallPts[i];
      const [x1, z1] = wallPts[i + 1];
      const mx = (x0 + x1) * 0.5;
      const mz = (z0 + z1) * 0.5;
      const len = Math.hypot(x1 - x0, z1 - z0);
      const ang = Math.atan2(x1 - x0, z1 - z0);
      const isPodium = z0 >= 464.0;
      const wallH = isPodium ? 2.65 : 2.15;
      const wy = getH(mx, mz);

      // Fluted vertical board-formed concrete retaining wall (sunk 2.5m into slope)
      addGroundedBox(0.95, wallH, len + 0.35, mx, mz, flutedMat, ang, 2.5, wy);

      // Top concrete coping cap
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.22, len + 0.4), precastMat);
      cap.position.set(mx, wy + wallH + 0.08, mz);
      cap.rotation.y = ang;
      cap.castShadow = true;
      group.add(cap);

      // Projecting concrete scupper blocks along Snee Hall podium
      if (isPodium) {
        const scup = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.38, 0.45), precastMat);
        const nx = (z1 - z0) / len;
        const nz = -(x1 - x0) / len;
        scup.position.set(mx - nx * 0.55, wy + wallH - 0.45, mz - nz * 0.55);
        scup.rotation.y = ang;
        group.add(scup);

        // Dark bronze 3-rail tubular safety railing atop the podium
        for (const rh of [0.35, 0.72, 1.08]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, len + 0.15), darkBronzeMat);
          rail.position.set(mx, wy + wallH + 0.18 + rh, mz);
          rail.rotation.y = ang;
          group.add(rail);
        }
        // Railing posts every ~2.6m
        const postCount = Math.max(2, Math.round(len / 2.6));
        for (let p = 0; p <= postCount; p++) {
          const t = p / postCount;
          const px = x0 + (x1 - x0) * t;
          const pz = z0 + (z1 - z0) * t;
          const py = getH(px, pz);
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.15, 0.07), darkBronzeMat);
          post.position.set(px, py + wallH + 0.72, pz);
          group.add(post);
        }

        // Elevated terrace deck slab connecting retaining wall back to Snee Hall facade
        const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.4, len + 0.3), precastMat);
        deck.position.set(mx + 1.4, wy + wallH - 0.1, mz);
        deck.rotation.y = ang;
        deck.receiveShadow = true;
        group.add(deck);

        // Thick cylindrical precast concrete colonnade columns supporting upper slab
        const colCount = Math.max(1, Math.round(len / 5.2));
        for (let c = 0; c < colCount; c++) {
          const t = (c + 0.5) / colCount;
          const cx = x0 + (x1 - x0) * t + 1.15;
          const cz = z0 + (z1 - z0) * t;
          const cy = getH(cx, cz);
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 3.8, 14), precastMat);
          col.position.set(cx, cy + wallH + 1.85, cz);
          col.castShadow = true;
          group.add(col);
        }

        // Projecting 2nd-floor and 3rd-floor buff precast concrete horizontal spandrel bands
        for (const bandH of [wallH + 3.8, wallH + 7.2, wallH + 10.6]) {
          const band = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.85, len + 0.45), precastMat);
          band.position.set(mx + 1.35, wy + bandH, mz);
          band.rotation.y = ang;
          band.castShadow = true;
          group.add(band);
        }
      }
    }

    // Three signature circular louvered ventilation intake grilles on SW curve of Snee Hall podium (seen in 120° & 180°)
    const ventPositions = [
      [-53.6, 486.8, -0.18],
      [-53.8, 491.6, -0.02],
      [-53.5, 496.5, 0.14],
    ];
    for (const [vx, vz, vang] of ventPositions) {
      const vy = getH(vx, vz) + 1.35;
      // Outer precast concrete ring
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.55, 20), precastMat);
      ring.rotation.z = Math.PI / 2;
      ring.rotation.y = vang;
      ring.position.set(vx - 0.38, vy, vz);
      ring.castShadow = true;
      group.add(ring);
      // Inner dark louvered grille
      const grille = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.62, 18), louverMat);
      grille.rotation.z = Math.PI / 2;
      grille.rotation.y = vang;
      grille.position.set(vx - 0.42, vy, vz);
      group.add(grille);
    }

    // Recessed lower service door & concrete stairwell cheek walls (z ≈ 481.2, seen in 120° & 180°)
    const doorX = -52.5;
    const doorZ = 481.2;
    const doorY = getH(doorX, doorZ);
    const svcDoor = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.0, 1.15), new THREE.MeshStandardMaterial({ color: 0xc2b59b, roughness: 0.7 }));
    svcDoor.position.set(doorX - 0.35, doorY + 1.0, doorZ);
    svcDoor.rotation.y = -0.2;
    group.add(svcDoor);
    for (const cz of [-0.75, 0.75]) {
      addGroundedBox(1.5, 0.65, 0.28, doorX - 0.9, doorZ + cz, precastMat, -0.2, 1.5, doorY);
    }
  }

  // =========================================================================
  // 4. COLLEGE AVENUE CURBS, SIDEWALKS, LAWN STRIPS, PLAZA & ROAD MARKINGS
  //    (z = 428..500, strictly aligned to College Ave polyline)
  // =========================================================================
  {
    // Helper for smooth slope-aligned strip segments (no stair-stepping on College Ave hill)
    function addSlopedStrip(w, topH, latOff, z0, z1, mat, sink = 0.65) {
      const s0 = sampleCollegeAve(z0);
      const s1 = sampleCollegeAve(z1);
      const x0 = s0.x + s0.nx * latOff;
      const zp0 = s0.z + s0.nz * latOff;
      const x1 = s1.x + s1.nx * latOff;
      const zp1 = s1.z + s1.nz * latOff;
      const y0 = getH(x0, zp0);
      const y1 = getH(x1, zp1);
      const mx = (x0 + x1) * 0.5;
      const my = (y0 + y1) * 0.5;
      const mz = (zp0 + zp1) * 0.5;
      const horizLen = Math.hypot(x1 - x0, zp1 - zp0);
      const slopeLen = Math.hypot(horizLen, y1 - y0) + 0.14;
      const yaw = Math.atan2(x1 - x0, zp1 - zp0);
      const pitch = -Math.atan2(y1 - y0, horizLen);
      const totalH = topH + sink;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, slopeLen), mat);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.y = yaw;
      mesh.rotation.x = pitch;
      mesh.position.set(mx, my - sink + totalH / 2, mz);
      mesh.receiveShadow = true;
      group.add(mesh);
    }

    const stepZ = 3.0;
    for (let z = 428; z < 499; z += stepZ) {
      // West curb (-4.25m), west tree-lawn grass (-5.05m), west concrete sidewalk (-6.85m)
      addSlopedStrip(0.32, 0.2, -4.25, z, z + stepZ, curbMat, 0.6);
      addSlopedStrip(1.3, 0.14, -5.05, z, z + stepZ, grassMat, 0.6);
      addSlopedStrip(2.25, 0.16, -6.85, z, z + stepZ, sidewalkMat, 0.6);

      // East curb (+4.25m), east concrete sidewalk (+5.45m), east sloped grass + mulch border
      addSlopedStrip(0.32, 0.2, 4.25, z, z + stepZ, curbMat, 0.6);
      addSlopedStrip(2.15, 0.16, 5.45, z, z + stepZ, sidewalkMat, 0.6);
      addSlopedStrip(2.6, 0.12, 7.8, z, z + stepZ, grassMat, 0.8);
      if (z >= 442 && z <= 486) {
        addSlopedStrip(1.8, 0.1, 9.8, z, z + stepZ, mulchMat, 0.8);
      }
    }

    // Wide Myron Taylor Hall entry plaza (connecting west sidewalk to north gable stairs & bike racks)
    for (let z = 434; z <= 454; z += 4) {
      const s = sampleCollegeAve(z);
      const px = (s.x - 6.8 + -66.0) * 0.5;
      const pw = Math.abs((s.x - 6.8) - (-66.0)) + 1.5;
      addGroundedBox(pw, 0.15, 4.3, px, z, sidewalkMat, 0, 0.8);
    }

    // Gutter storm drain grate on west edge of College Ave (seen in 240° & 300°)
    const dg = sampleCollegeAve(461.5);
    const grateX = dg.x - dg.nx * 3.65;
    const grateZ = dg.z - dg.nz * 3.65;
    const grate = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.05, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 0.75, metalness: 0.6 })
    );
    grate.position.set(grateX, getH(grateX, grateZ) + 0.09, grateZ);
    grate.rotation.y = dg.angle;
    group.add(grate);

    // Painted white bike-lane sharrow markings on College Ave (seen in 180° & 240°)
    const sharrowMat = new THREE.MeshBasicMaterial({
      map: makeSharrowTexture(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    for (const [sz, latOff, flip] of [[470, 2.5, 0], [476, -2.5, Math.PI], [451, 2.5, 0]]) {
      const sp = sampleCollegeAve(sz);
      const sx = sp.x + sp.nx * latOff;
      const szp = sp.z + sp.nz * latOff;
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.4), sharrowMat);
      decal.rotation.x = -Math.PI / 2;
      decal.rotation.z = -sp.angle + flip;
      decal.position.set(sx, getH(sx, szp) + 0.12, szp);
      group.add(decal);
    }
  }

  // =========================================================================
  // 5. MATURE STREET TREES, ORNAMENTAL TREES & SHRUBBERY
  // =========================================================================
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x6b6050, roughness: 0.92 });
  const sycamoreBarkMat = new THREE.MeshStandardMaterial({ color: 0x877d6b, roughness: 0.88 });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: 0x3b6e28, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x4d8232, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x2f5c20, roughness: 0.90 }),
    new THREE.MeshStandardMaterial({ color: 0x5c913a, roughness: 0.86 }),
  ];

  function addMatureTree(x, z, scale = 1.0, sycamore = false, seed = 1) {
    const y = getH(x, z);
    const tGroup = new THREE.Group();
    tGroup.position.set(x, y, z);

    // Mulch ring around base (deep skirt so downhill side never floats on College Ave slope)
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.15 * scale, 1.3 * scale, 0.42, 12), mulchMat);
    ring.position.y = -0.11;
    tGroup.add(ring);

    // Trunk (sunk 1.2m into slope)
    const trunkH = 4.6 * scale;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22 * scale, 0.36 * scale, trunkH + 1.2, 8),
      sycamore ? sycamoreBarkMat : barkMat
    );
    trunk.position.y = trunkH / 2 - 0.6;
    trunk.castShadow = true;
    tGroup.add(trunk);

    // 3 primary forked limbs
    for (let b = 0; b < 3; b++) {
      const a = (b * Math.PI * 2) / 3 + seed * 0.7;
      const limb = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09 * scale, 0.16 * scale, 2.6 * scale, 6),
        sycamore ? sycamoreBarkMat : barkMat
      );
      limb.position.set(Math.cos(a) * 0.7 * scale, trunkH + 0.5 * scale, Math.sin(a) * 0.7 * scale);
      limb.rotation.z = -Math.cos(a) * 0.55;
      limb.rotation.x = Math.sin(a) * 0.55;
      tGroup.add(limb);
    }

    // Layered multi-cluster canopy (7 overlapping leaf lobes for organic silhouette)
    const lobes = [
      [0, trunkH + 2.8 * scale, 0, 2.7 * scale],
      [1.8 * scale, trunkH + 2.1 * scale, 0.9 * scale, 2.1 * scale],
      [-1.7 * scale, trunkH + 2.2 * scale, -0.8 * scale, 2.2 * scale],
      [0.6 * scale, trunkH + 1.9 * scale, -1.9 * scale, 2.0 * scale],
      [-0.9 * scale, trunkH + 2.0 * scale, 1.8 * scale, 2.0 * scale],
      [1.1 * scale, trunkH + 3.6 * scale, -0.7 * scale, 1.9 * scale],
      [-1.0 * scale, trunkH + 3.5 * scale, 0.8 * scale, 1.8 * scale],
    ];
    lobes.forEach(([lx, ly, lz, r], idx) => {
      const leaf = new THREE.Mesh(
        new THREE.IcosahedronGeometry(r, 1),
        leafMats[(idx + seed) % leafMats.length]
      );
      leaf.position.set(lx, ly, lz);
      leaf.scale.y = 0.78;
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      tGroup.add(leaf);
    });

    group.add(tGroup);
  }

  function addOrnamentalTree(x, z, scale = 1.0) {
    const y = getH(x, z);
    const tGroup = new THREE.Group();
    tGroup.position.set(x, y, z);

    // Mulch bed (sunk deep into slope so wide bed never floats)
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(2.1 * scale, 2.3 * scale, 0.60, 14), mulchMat);
    bed.position.y = -0.18;
    tGroup.add(bed);

    // Short multi-stem trunk
    for (const [ox, oz, rz] of [[-0.12, 0.08, 0.18], [0.14, -0.06, -0.2]]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.13 * scale, 2.3 * scale, 6), barkMat);
      st.position.set(ox, 0.9 * scale, oz);
      st.rotation.z = rz;
      tGroup.add(st);
    }

    // Wide umbrella canopy (crabapple/dogwood silhouette from sv_240 & sv_300)
    const canopyOffsets = [
      [0, 2.6 * scale, 0, 2.1 * scale],
      [1.4 * scale, 2.2 * scale, 0.5 * scale, 1.45 * scale],
      [-1.3 * scale, 2.3 * scale, -0.6 * scale, 1.5 * scale],
      [0.3 * scale, 2.2 * scale, 1.3 * scale, 1.4 * scale],
      [-0.4 * scale, 2.2 * scale, -1.3 * scale, 1.35 * scale],
    ];
    canopyOffsets.forEach(([lx, ly, lz, r], idx) => {
      const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMats[idx % leafMats.length]);
      leaf.position.set(lx, ly, lz);
      leaf.scale.y = 0.58;
      leaf.castShadow = true;
      tGroup.add(leaf);
    });
    group.add(tGroup);
  }

  function addShrubCluster(x, z, radius = 1.2, count = 4) {
    const y = getH(x, z);
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count + x;
      const r = radius * (0.55 + (i % 2) * 0.25);
      const sx = x + Math.cos(a) * radius * 0.45;
      const sz = z + Math.sin(a) * radius * 0.45;
      const bush = new THREE.Mesh(
        new THREE.IcosahedronGeometry(r, 1),
        leafMats[i % leafMats.length]
      );
      bush.position.set(sx, y + r * 0.48, sz);
      bush.scale.y = 0.72;
      bush.castShadow = true;
      group.add(bush);
    }
  }

  // East side (Snee Hall lawn) mature sycamore & shade trees (shifted cleanly behind east sidewalk)
  addMatureTree(-49.5, 468.8, 1.15, true, 1);   // Iconic foreground London plane tree by Snee Hall!
  addMatureTree(-46.2, 459.5, 1.05, true, 2);   // Second shade tree north of Snee Hall corner
  addMatureTree(-42.2, 448.0, 1.0, false, 3);   // Tree along east retaining wall
  addMatureTree(-38.4, 436.0, 0.95, false, 4);  // Further north along east sidewalk
  addMatureTree(-52.8, 497.5, 1.08, false, 5);  // Large tree at SW corner of Snee Hall overlooking gorge

  // West side (Myron Taylor Hall) ornamental trees & foundation shrubs (clear of west sidewalk)
  addOrnamentalTree(-65.8, 456.8, 1.05);        // Signature spreading crabapple tree in Myron Taylor alcove!
  addMatureTree(-60.5, 429.5, 0.72, false, 6);  // Young ornamental tree north of north gable wing
  addMatureTree(-67.2, 496.5, 1.05, false, 7);  // Mature trees at south end by Cascadilla Gorge bridge
  addShrubCluster(-66.8, 451.8, 1.1, 4);        // Shrubs beside north gable bike racks
  addShrubCluster(-69.8, 479.5, 1.1, 5);        // Lush shrubs along Myron Taylor south wing
  addShrubCluster(-69.9, 486.0, 1.0, 4);        // Shrubs continuing south along Myron Taylor

  // =========================================================================
  // 6. STREET FURNITURE: CAMPUS SIGN, BIKE RACKS + BIKES, STREETLAMPS
  // =========================================================================

  // Dark brown wooden Cornell building sign ("MYRON TAYLOR HALL") in alcove mulch bed (clear of sidewalk)
  {
    const sx = -66.4;
    const sz = 459.2;
    const sy = getH(sx, sz);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.85 });
    for (const dz of [-0.68, 0.68]) {
      const py = getH(sx, sz + dz);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.25, 0.11), postMat);
      post.position.set(sx, py + 0.45, sz + dz);
      post.castShadow = true;
      group.add(post);
    }
    const boardTex = ctx.makeSignTexture('MYRON TAYLOR HALL', '#3d2b1f', '#e8dfc8', 768, 128);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.62, 1.85),
      [
        new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.75 }),
        new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.75 }),
        postMat,
        postMat,
        postMat,
        postMat,
      ]
    );
    board.position.set(sx, sy + 1.18, sz);
    board.castShadow = true;
    group.add(board);
  }

  // Black U-loop bike racks + 4 parked bicycles on Myron Taylor concrete alcove plaza (clear of sidewalk)
  {
    const rackBaseX = -65.2;
    const rackBaseZ = 450.2;
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e2022, roughness: 0.85 });
    const frameColors = [0xb31b1b, 0x2d5a88, 0x3b7a4a, 0x44484f];

    for (let i = 0; i < 5; i++) {
      const rx = rackBaseX;
      const rz = rackBaseZ + i * 0.95;
      const ry = getH(rx, rz);

      // Inverted U-loop rack (legs sunk 0.4m into plaza)
      for (const ox of [-0.32, 0.32]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.22, 6), darkBronzeMat);
        leg.position.set(rx + ox, ry + 0.22, rz);
        group.add(leg);
      }
      const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.68, 6), darkBronzeMat);
      topBar.rotation.z = Math.PI / 2;
      topBar.position.set(rx, ry + 0.82, rz);
      group.add(topBar);

      // Parked bicycle on 4 of the 5 racks (grounded to local plaza DEM)
      if (i < 4) {
        const bMat = new THREE.MeshStandardMaterial({ color: frameColors[i], roughness: 0.45, metalness: 0.5 });
        const bz = rz + 0.16;
        const by = getH(rx, bz) + 0.14;
        for (const wx of [-0.46, 0.46]) {
          const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 6, 14), wheelMat);
          wheel.position.set(rx + wx, by + 0.32, bz);
          group.add(wheel);
        }
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 0.06), bMat);
        frame.position.set(rx, by + 0.60, bz);
        group.add(frame);
        const hbar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.42), darkBronzeMat);
        hbar.position.set(rx + 0.38, by + 0.76, bz);
        group.add(hbar);
      }
    }
  }

  // Tall dark-bronze campus streetlamps along the east Snee Hall lawn (seen in 0°, 60°, 120°, 180°)
  function addStreetlamp(z) {
    const s = sampleCollegeAve(z);
    const lx = s.x + s.nx * 7.25;
    const lz = s.z + s.nz * 7.25;
    const ly = getH(lx, lz);

    // Concrete footing collar (sunk 1.0m)
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.3, 10), sidewalkMat);
    foot.position.set(lx, ly - 0.35, lz);
    group.add(foot);

    // Tapered dark-bronze metal pole
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 7.6, 8), darkBronzeMat);
    pole.position.set(lx, ly + 3.9, lz);
    pole.castShadow = true;
    group.add(pole);

    // Horizontal luminaire arm reaching toward College Ave
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.12), darkBronzeMat);
    arm.position.set(lx - s.nx * 0.7, ly + 7.55, lz - s.nz * 0.7);
    arm.rotation.y = s.angle;
    group.add(arm);

    // LED fixture head + night glow
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xfff2d6,
      emissive: 0xffd996,
      emissiveIntensity: 0.35,
    });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.28), lampMat);
    head.position.set(lx - s.nx * 1.35, ly + 7.48, lz - s.nz * 1.35);
    head.rotation.y = s.angle;
    group.add(head);
    if (ctx.nightLights) ctx.nightLights.push(lampMat);
  }

  addStreetlamp(474.5); // Foreground streetlamp on Snee Hall lawn (sv_120, sv_180)
  addStreetlamp(444.0); // North streetlamp along College Ave east lawn (sv_0, sv_60)

  return { group };
}
