import * as THREE from 'three';

// Street View Point 086 — 311 Campus Road (Olin Hall, 311 Info Booth, Carpenter Hall)
// GPS: 42.445154, -76.484439 | Local: (x=13.2, z=316.8)

export const BUILDING_OVERRIDES = {
  'Olin Hall': {
    wallColor: '#a6876f',
    trimColor: '#c7bfb0',
    roofColor: '#484a4e',
    roofStyle: 'flat_parapet',
    windowStyle: 'brick_punched',
    stories: 3,
  },
  'Carpenter Hall': {
    wallColor: '#cfc6b4',
    trimColor: '#948d80',
    roofColor: '#7b7d80',
    roofStyle: 'flat_parapet',
    windowStyle: 'classical_tall',
    stories: 2,
  },
  'Hollister Hall;DeFrees Laboratory': {
    wallColor: '#a55644',
    trimColor: '#cfc6b4',
    roofColor: '#4e5258',
    roofStyle: 'flat_parapet',
    windowStyle: 'modern_curtain',
    stories: 4,
  },
};

function makeCanvasTex(width, height, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d');
  drawFn(g, width, height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

function makeBrickPaverTex() {
  return makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#9a5a4a';
    g.fillRect(0, 0, w, h);
    const cols = ['#a86352', '#8f4f40', '#b27160', '#854a3d'];
    for (let y = 0; y < h; y += 16) {
      const offset = ((y / 16) % 2) * 16;
      for (let x = -16; x < w; x += 32) {
        g.fillStyle = cols[((x + y) / 16) & 3];
        g.fillRect(x + offset + 1, y + 1, 29, 13);
      }
    }
  }, 6, 2);
}

function makeLlenrocTex() {
  return makeCanvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#7e786c';
    g.fillRect(0, 0, w, h);
    const cols = ['#8c8577', '#756f64', '#979082', '#6b665c', '#a19888'];
    let y = 0;
    let row = 0;
    while (y < h) {
      const rh = 12 + (row % 3) * 4;
      let x = (row % 2) * -14;
      let col = row;
      while (x < w) {
        const rw = 26 + ((col * 17) % 24);
        g.fillStyle = cols[col % cols.length];
        g.fillRect(x + 1, y + 1, rw - 2, rh - 2);
        x += rw;
        col++;
      }
      y += rh;
      row++;
    }
  }, 8, 1);
}

function makeSignBannerTex(text, bg, fg, border = null) {
  return makeCanvasTex(512, 96, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    if (border) {
      g.strokeStyle = border;
      g.lineWidth = 6;
      g.strokeRect(3, 3, w - 6, h - 6);
    }
    g.fillStyle = fg;
    g.font = 'bold 42px system-ui, -apple-system, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  });
}

function makeWelcomeBoardTex() {
  return makeCanvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#252422';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#6b655a';
    g.lineWidth = 10;
    g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#e8c474';
    g.font = 'bold 34px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('CORNELL UNIVERSITY', w / 2, 95);
    g.fillStyle = '#d4d0c6';
    g.font = '600 24px system-ui, sans-serif';
    g.fillText('VISITOR INFORMATION', w / 2, 150);
    g.fillStyle = '#9aa0a6';
    g.font = '500 20px system-ui, sans-serif';
    g.fillText('311 CAMPUS ROAD', w / 2, 195);
  });
}

export function buildSector(ctx) {
  const { getHeight } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_086';

  // Shared materials
  const curbMat = new THREE.MeshStandardMaterial({ color: '#c4bfb6', roughness: 0.88 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#b7b3aa', roughness: 0.9 });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#45484e', roughness: 0.92 });
  const llenrocMat = new THREE.MeshStandardMaterial({ map: makeLlenrocTex(), roughness: 0.9 });
  const limestoneMat = new THREE.MeshStandardMaterial({ color: '#cec6b6', roughness: 0.84 });
  const boothCreamMat = new THREE.MeshStandardMaterial({ color: '#e4dfd4', roughness: 0.62, metalness: 0.08 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#24272c', roughness: 0.45, metalness: 0.68 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: '#38342f', roughness: 0.48, metalness: 0.62 });
  const patinaMat = new THREE.MeshStandardMaterial({ color: '#5b7a6c', roughness: 0.6, metalness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#2d3f4d',
    roughness: 0.14,
    metalness: 0.35,
    transparent: true,
    opacity: 0.72,
  });
  const clearGlassMat = new THREE.MeshStandardMaterial({
    color: '#9ec1d6',
    roughness: 0.12,
    metalness: 0.2,
    transparent: true,
    opacity: 0.36,
  });
  const brickPaverMat = new THREE.MeshStandardMaterial({ map: makeBrickPaverTex(), roughness: 0.86 });
  const mulchMat = new THREE.MeshStandardMaterial({ color: '#4a3322', roughness: 0.96 });
  const grassBermMat = new THREE.MeshStandardMaterial({ color: '#4c7536', roughness: 0.94 });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#4b3b2e', roughness: 0.95 });
  const leafDarkMat = new THREE.MeshStandardMaterial({ color: '#3b6b28', roughness: 0.88 });
  const leafMidMat = new THREE.MeshStandardMaterial({ color: '#4d8232', roughness: 0.86 });
  const leafBrightMat = new THREE.MeshStandardMaterial({ color: '#64993a', roughness: 0.84 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: '#2f5722', roughness: 0.9 });
  const redFlowerMat = new THREE.MeshStandardMaterial({ color: '#d4332a', roughness: 0.78 });
  const whitePaintMat = new THREE.MeshStandardMaterial({ color: '#ecebe6', roughness: 0.85 });
  const yellowPaintMat = new THREE.MeshStandardMaterial({ color: '#d6a938', roughness: 0.82 });
  const woodPalletMat = new THREE.MeshStandardMaterial({ color: '#b59466', roughness: 0.9 });
  const dumpsterBrownMat = new THREE.MeshStandardMaterial({ color: '#4f433b', roughness: 0.75, metalness: 0.25 });
  const dumpsterDarkMat = new THREE.MeshStandardMaterial({ color: '#2b2d30', roughness: 0.7, metalness: 0.3 });
  const truckPaintMat = new THREE.MeshStandardMaterial({ color: '#16181c', roughness: 0.28, metalness: 0.65 });
  const suvPaintMat = new THREE.MeshStandardMaterial({ color: '#1e2228', roughness: 0.32, metalness: 0.6 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.9 });
  const blueBinMat = new THREE.MeshStandardMaterial({ color: '#1e5aa8', roughness: 0.55 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4d8',
    emissive: new THREE.Color('#ffcf78'),
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd288,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const boothHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffe0a3,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Helper: terrain-conforming flat ground patch (no blocky edges on slopes)
  const addTerrainPatch = (w, d, cx, cz, yOffset, mat, segX = 8, segZ = 8) => {
    const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + cx;
      const wz = pos.getZ(i) + cz;
      pos.setXYZ(i, wx, getHeight(wx, wz) + yOffset, wz);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // Helper: place a box whose top sits at getHeight(x,z) + topOffset and bottom sinks below grade
  const addGroundedBox = (w, h, d, x, z, topOffset, mat, rotY = 0, parent = group) => {
    const y = getHeight(x, z);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y + topOffset - h / 2, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Helper: realistic multi-cluster deciduous tree anchored deep into terrain
  const addMatureTree = (x, z, scale = 1.0, spread = 1.0, bright = false, multiTrunk = false) => {
    const y = getHeight(x, z);
    const t = new THREE.Group();
    t.position.set(x, y, z);

    const trunkH = 4.6 * scale;
    const trunkR = 0.32 * scale;
    if (multiTrunk) {
      for (const [dx, dz, tiltX, tiltZ] of [[-0.22, -0.1, 0.14, -0.18], [0.22, 0.12, -0.12, 0.16]]) {
        const tr = new THREE.Mesh(
          new THREE.CylinderGeometry(trunkR * 0.58, trunkR * 0.85, trunkH + 1.8, 8),
          barkMat
        );
        tr.position.set(dx * scale, trunkH * 0.5 - 0.9, dz * scale);
        tr.rotation.set(tiltX, 0, tiltZ);
        tr.castShadow = true;
        t.add(tr);
      }
    } else {
      const tr = new THREE.Mesh(
        new THREE.CylinderGeometry(trunkR * 0.65, trunkR * 1.15, trunkH + 1.8, 9),
        barkMat
      );
      tr.position.y = trunkH * 0.5 - 0.9;
      tr.castShadow = true;
      t.add(tr);
    }

    // Main limbs angling out
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + 0.4;
      const limb = new THREE.Mesh(
        new THREE.CylinderGeometry(trunkR * 0.24, trunkR * 0.45, 3.0 * scale, 6),
        barkMat
      );
      limb.position.set(Math.cos(ang) * 0.9 * scale, trunkH * 0.85, Math.sin(ang) * 0.9 * scale);
      limb.rotation.set(Math.sin(ang) * 0.6, 0, -Math.cos(ang) * 0.6);
      t.add(limb);
    }

    const crownMats = bright ? [leafBrightMat, leafMidMat] : [leafDarkMat, leafMidMat, leafBrightMat];
    const puffs = [
      [0, trunkH + 2.2 * scale, 0, 3.2 * spread * scale, 2.3 * scale],
      [-2.1 * spread * scale, trunkH + 1.3 * scale, 0.9 * spread * scale, 2.4 * spread * scale, 1.8 * scale],
      [2.2 * spread * scale, trunkH + 1.4 * scale, -0.8 * spread * scale, 2.5 * spread * scale, 1.9 * scale],
      [0.6 * spread * scale, trunkH + 1.2 * scale, 2.1 * spread * scale, 2.2 * spread * scale, 1.7 * scale],
      [-0.8 * spread * scale, trunkH + 1.5 * scale, -2.0 * spread * scale, 2.3 * spread * scale, 1.8 * scale],
      [0.2 * spread * scale, trunkH + 3.4 * scale, 0.2 * spread * scale, 2.1 * spread * scale, 1.6 * scale],
    ];
    puffs.forEach(([px, py, pz, rx, ry], idx) => {
      const geo = new THREE.IcosahedronGeometry(1, 1);
      geo.scale(rx, ry, rx * 0.92);
      const mesh = new THREE.Mesh(geo, crownMats[idx % crownMats.length]);
      mesh.position.set(px, py, pz);
      mesh.rotation.set(idx * 0.5, idx * 1.1, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      t.add(mesh);
    });
    group.add(t);
  };

  // Helper: trimmed shrub / hedge cluster
  const addShrub = (x, z, rx, ry, rz, mat = hedgeMat) => {
    const y = getHeight(x, z);
    const geo = new THREE.IcosahedronGeometry(1, 1);
    geo.scale(rx, ry, rz);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y + ry * 0.55 - 0.15, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  };

  // Helper: Campus street lamp pole
  const addStreetLamp = (x, z, height = 5.4, cobra = false, cobraYaw = 0) => {
    const y = getHeight(x, z);
    const lg = new THREE.Group();
    lg.position.set(x, y, z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.6, 8), darkMetalMat);
    base.position.y = -0.35;
    lg.add(base);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, height, 8), darkMetalMat);
    pole.position.y = height / 2;
    pole.castShadow = true;
    lg.add(pole);

    if (cobra) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.08), darkMetalMat);
      arm.position.set(Math.cos(cobraYaw) * 0.72, height - 0.1, Math.sin(cobraYaw) * 0.72);
      arm.rotation.y = -cobraYaw;
      lg.add(arm);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.24), darkMetalMat);
      head.position.set(Math.cos(cobraYaw) * 1.4, height - 0.14, Math.sin(cobraYaw) * 1.4);
      head.rotation.y = -cobraYaw;
      lg.add(head);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.16), lampGlowMat);
      glow.position.set(Math.cos(cobraYaw) * 1.4, height - 0.21, Math.sin(cobraYaw) * 1.4);
      glow.rotation.y = -cobraYaw;
      lg.add(glow);
    } else {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 8), darkMetalMat);
      cap.position.y = height + 0.34;
      lg.add(cap);
      const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.36, 8), lampGlowMat);
      globe.position.y = height + 0.14;
      lg.add(globe);
    }

    const halo = new THREE.Mesh(new THREE.SphereGeometry(cobra ? 1.0 : 0.7, 10, 8), warmHaloMat);
    if (cobra) {
      halo.position.set(Math.cos(cobraYaw) * 1.4, height - 0.25, Math.sin(cobraYaw) * 1.4);
      halo.scale.set(1.2, 0.72, 1.2);
    } else {
      halo.position.set(0, height + 0.14, 0);
    }
    halo.castShadow = false;
    halo.receiveShadow = false;
    lg.add(halo);
    group.add(lg);
  };

  // Helper: parked vehicle (pickup truck or SUV)
  const addVehicle = (x, z, yaw, isPickup = false, paintMat = truckPaintMat, surfaceY = getHeight) => {
    const v = new THREE.Group();

    const length = isPickup ? 5.5 : 4.5;
    const width = 2.02;

    // Lower chassis
    const body = new THREE.Mesh(new THREE.BoxGeometry(length, 0.78, width), paintMat);
    body.position.set(0, 0.72, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    v.add(body);

    if (isPickup) {
      // Crew cab (shifted forward)
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.72, width * 0.92), paintMat);
      cab.position.set(-0.35, 1.42, 0);
      cab.castShadow = true;
      v.add(cab);
      const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.52, width * 0.94), glassMat);
      cabGlass.position.set(-0.35, 1.42, 0);
      v.add(cabGlass);
      // Dark truck bed interior
      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, width * 0.84), darkMetalMat);
      bed.position.set(1.68, 1.07, 0);
      v.add(bed);
    } else {
      // SUV cabin
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.68, width * 0.9), paintMat);
      cab.position.set(0.25, 1.38, 0);
      cab.castShadow = true;
      v.add(cab);
      const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.48, width * 0.92), glassMat);
      cabGlass.position.set(0.25, 1.38, 0);
      v.add(cabGlass);
    }

    // 4 wheels
    const wx = length * 0.31;
    const wz = width * 0.48;

    // Seat the vehicle on the plane through its four wheel contacts
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const wheelY = (lx, lz) => surfaceY(x + lx * cos + lz * sin, z - lx * sin + lz * cos);
    const nn = wheelY(-wx, -wz);
    const np = wheelY(-wx, wz);
    const pn = wheelY(wx, -wz);
    const pp = wheelY(wx, wz);
    v.position.set(x, (nn + np + pn + pp) / 4 + 0.04, z);
    v.rotation.order = 'YXZ';
    v.rotation.set(-Math.atan((np + pp - nn - pn) / (4 * wz)), yaw, Math.atan((pn + pp - nn - np) / (4 * wx)));

    for (const sx of [-wx, wx]) {
      for (const sz of [-wz, wz]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 12), tireMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(sx, 0.38, sz);
        wheel.castShadow = true;
        v.add(wheel);
      }
    }
    group.add(v);
  };

  // =========================================================================
  // 1. 311 CAMPUS ROAD INFORMATION BOOTH & MEDIAN ISLAND (x=16.5..41, z=321.4)
  // =========================================================================
  {
    const iz = 321.45;
    // Elongated raised curbed median island (sunk 1.8m below grade)
    addGroundedBox(23.2, 2.0, 2.25, 29.2, iz, 0.22, curbMat);
    // Rounded west nose of island
    {
      const nx = 17.6;
      const ny = getHeight(nx, iz);
      const nose = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.16, 2.0, 16), curbMat);
      nose.position.set(nx, ny + 0.22 - 1.0, iz);
      nose.receiveShadow = true;
      group.add(nose);
    }
    // Red-brick paved east apron extending east of booth (x=26.6..40.6)
    addGroundedBox(14.0, 0.16, 1.92, 33.6, iz, 0.25, brickPaverMat);

    // West-tip red flower planter bed (geraniums/begonias in dark mulch)
    {
      const fx = 17.75;
      const fy = getHeight(fx, iz);
      const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.95, 0.2, 14), mulchMat);
      soil.position.set(fx, fy + 0.18, iz);
      group.add(soil);
      // Flower clusters + foliage (contained neatly inside the rounded west curb)
      const offsets = [
        [0, 0], [-0.36, -0.26], [-0.36, 0.26], [0.14, -0.4], [0.14, 0.4],
        [-0.14, -0.44], [-0.14, 0.44], [0.38, -0.2], [0.38, 0.2], [-0.46, 0],
      ];
      offsets.forEach(([ox, oz], idx) => {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), leafDarkMat);
        bush.position.set(fx + ox, fy + 0.34, iz + oz);
        group.add(bush);
        const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), redFlowerMat);
        bloom.position.set(fx + ox + (idx % 2 ? 0.05 : -0.05), fy + 0.48, iz + oz);
        group.add(bloom);
      });
    }

    // Monument "WELCOME" sign facing west (x=19.45, z=321.45)
    {
      const sx = 19.45;
      const sy = getHeight(sx, iz);
      const sg = new THREE.Group();
      sg.position.set(sx, sy + 0.22, iz);

      // Limestone monument base & frame
      const stoneFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.55, 1.55), limestoneMat);
      stoneFrame.position.y = 0.77;
      stoneFrame.castShadow = true;
      stoneFrame.receiveShadow = true;
      sg.add(stoneFrame);

      // Sloped stone cap
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 1.62), limestoneMat);
      cap.position.y = 1.58;
      sg.add(cap);

      // "WELCOME" header strip on west face
      const welcomeTex = makeSignBannerTex('WELCOME', '#cec6b6', '#3c3832');
      const headerMat = new THREE.MeshStandardMaterial({ map: welcomeTex, roughness: 0.8 });
      const header = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.24), headerMat);
      header.position.set(-0.215, 1.36, 0);
      header.rotation.y = -Math.PI / 2;
      sg.add(header);

      // Dark digital display board on west face
      const boardMat = new THREE.MeshStandardMaterial({ map: makeWelcomeBoardTex(), roughness: 0.4 });
      const board = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.72), boardMat);
      board.position.set(-0.216, 0.82, 0);
      board.rotation.y = -Math.PI / 2;
      sg.add(board);

      group.add(sg);
    }

    // 311 Campus Road Prefab Information Booth (x=23.5, z=321.45)
    {
      const bx = 23.5;
      const by = getHeight(bx, iz);
      const bg = new THREE.Group();
      bg.position.set(bx, by + 0.22, iz);

      const bLen = 4.7;
      const bWid = 2.02;
      const bH = 2.75;

      // Dark concrete plinth base
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(bLen + 0.14, 0.38, bWid + 0.14), bronzeMat);
      plinth.position.y = 0.19;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      bg.add(plinth);

      // Main off-white kiosk body
      const body = new THREE.Mesh(new THREE.BoxGeometry(bLen, bH, bWid), boothCreamMat);
      body.position.y = 0.38 + bH / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      bg.add(body);

      // Lower kickplate / knee-wall trim band
      const knee = new THREE.Mesh(new THREE.BoxGeometry(bLen + 0.04, 0.86, bWid + 0.04), boothCreamMat);
      knee.position.y = 0.38 + 0.43;
      bg.add(knee);

      // Upper fascia overhang cornice
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(bLen + 0.16, 0.34, bWid + 0.16), boothCreamMat);
      fascia.position.y = 0.38 + bH - 0.12;
      fascia.castShadow = true;
      bg.add(fascia);

      // Raised rooftop HVAC / clerestory cap
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.42, 1.32), boothCreamMat);
      hvac.position.y = 0.38 + bH + 0.22;
      hvac.castShadow = true;
      bg.add(hvac);

      // Dark bronze-framed windows on North & South long sides (3 tall bays each)
      for (const side of [-1, 1]) {
        for (const wx of [-1.42, 0, 1.42]) {
          const frame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.24, 0.08), darkMetalMat);
          frame.position.set(wx, 1.92, side * (bWid / 2 + 0.01));
          bg.add(frame);
          const pane = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.12, 0.1), glassMat);
          pane.position.set(wx, 1.92, side * (bWid / 2 + 0.015));
          bg.add(pane);
        }
      }

      // Panoramic end windows on West & East ends
      for (const end of [-1, 1]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.24, 1.48), darkMetalMat);
        frame.position.set(end * (bLen / 2 + 0.01), 1.92, 0);
        bg.add(frame);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.12, 1.36), glassMat);
        pane.position.set(end * (bLen / 2 + 0.015), 1.92, 0);
        bg.add(pane);
      }

      // "311 CAMPUS ROAD" fascia signs on West, North, and South faces
      const signTex = makeSignBannerTex('311 CAMPUS ROAD', '#e4dfd4', '#26292e');
      const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.65 });

      const westSign = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 0.28), signMat);
      westSign.position.set(-bLen / 2 - 0.09, 0.38 + bH - 0.12, 0);
      westSign.rotation.y = -Math.PI / 2;
      bg.add(westSign);

      const northSign = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.28), signMat);
      northSign.position.set(-0.8, 0.38 + bH - 0.12, -bWid / 2 - 0.09);
      northSign.rotation.y = Math.PI;
      bg.add(northSign);

      const southSign = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.28), signMat);
      southSign.position.set(-0.8, 0.38 + bH - 0.12, bWid / 2 + 0.09);
      bg.add(southSign);

      // Subtle interior dusk/night glow
      const boothCeilingPanel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.6), lampGlowMat);
      boothCeilingPanel.position.set(bx, by + 2.2, iz);
      group.add(boothCeilingPanel);
      const boothAura = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), boothHaloMat);
      boothAura.position.set(bx, by + 2.2, iz);
      boothAura.scale.set(1.2, 0.65, 1.0);
      boothAura.castShadow = false;
      boothAura.receiveShadow = false;
      group.add(boothAura);

      group.add(bg);
    }
  }

  // =========================================================================
  // 2. OLIN HALL SOUTH FACADE, ENTRY STAIRS, LOADING DOCK & FRONTAGE
  // =========================================================================
  {
    // Dressed stone lower plinth along Olin Hall south facade
    addGroundedBox(12.8, 3.6, 0.55, -12.6, 297.15, 2.05, llenrocMat);
    addGroundedBox(13.2, 3.8, 0.55, 0.15, 299.05, 2.2, llenrocMat);
    addGroundedBox(43.4, 3.6, 0.55, 28.4, 295.0, 2.05, llenrocMat);

    // "OLIN HALL" carved stone plaque on west-center base wall (visible in sv_000 & sv_300)
    {
      const ox = -1.5;
      const oz = 299.38;
      const oy = getHeight(ox, oz);
      const olinTex = makeSignBannerTex('OLIN HALL', '#b7b0a2', '#3a3732', '#8f887b');
      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(2.5, 0.52),
        new THREE.MeshStandardMaterial({ map: olinTex, roughness: 0.82 })
      );
      plaque.position.set(ox, oy + 1.45, oz);
      group.add(plaque);
    }

    // Olin Hall recessed south entrance steps & parallel black pipe handrails (x=6.8..11.6, z=299..308.5)
    {
      const stepCount = 9;
      for (let i = 0; i < stepCount; i++) {
        const sz = 307.6 - i * 0.72;
        const topH = 0.18 + i * 0.16;
        addGroundedBox(4.8, 1.8 + topH, 0.76, 9.2, sz, topH, concreteMat);
      }
      // Top entry landing platform
      addGroundedBox(5.2, 3.2, 3.4, 9.2, 299.8, 1.62, concreteMat);

      // 4 parallel black steel handrails running up the stairs
      for (const rx of [7.0, 8.45, 9.95, 11.4]) {
        const yBot = getHeight(rx, 307.6) + 1.05;
        const yTop = getHeight(rx, 301.8) + 2.4;
        const dxz = 5.8;
        const len = Math.hypot(dxz, yTop - yBot);
        const pitch = Math.atan2(yTop - yBot, dxz);
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, len, 6), darkMetalMat);
        rail.position.set(rx, (yBot + yTop) / 2, 304.7);
        rail.rotation.x = Math.PI / 2 - pitch;
        group.add(rail);

        for (const [pz, pyOff] of [[307.6, 0.52], [304.7, 1.2], [301.8, 1.88]]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.05, 6), darkMetalMat);
          post.position.set(rx, getHeight(rx, pz) + pyOff, pz);
          group.add(post);
        }
      }
    }

    // Terrain-hugging mulch bed & foundation hedges flanking Olin Hall south entrance
    addTerrainPatch(10.8, 7.2, 12.2, 306.8, 0.07, mulchMat, 8, 6);
    addShrub(4.5, 303.2, 1.7, 0.75, 1.1);
    addShrub(2.2, 303.8, 1.4, 0.7, 1.0);
    addShrub(11.4, 304.5, 1.8, 0.8, 1.2);
    addShrub(13.8, 304.2, 1.4, 0.72, 1.0);

    // 3 pyramidal evergreen arborvitae shrubs against Olin Hall east-of-entry wall
    for (const ax of [15.4, 16.5, 17.5]) {
      const ay = getHeight(ax, 297.2);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.35, 8), hedgeMat);
      cone.position.set(ax, ay + 1.15, 297.2);
      cone.castShadow = true;
      group.add(cone);
    }

    // Black wave steel bike rack on east edge of mulch bed (x=16.6, z=305.2)
    {
      const brx = 16.6;
      const brz = 305.2;
      const bry = getHeight(brx, brz);
      const rack = new THREE.Group();
      rack.position.set(brx, bry, brz);
      for (let i = 0; i < 5; i++) {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.028, 6, 12, Math.PI), darkMetalMat);
        hoop.position.set(0, 0.42, (i - 2) * 0.62);
        hoop.castShadow = true;
        rack.add(hoop);
        for (const lx of [-0.36, 0.36]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.56, 6), darkMetalMat);
          leg.position.set(lx, 0.14, (i - 2) * 0.62);
          leg.castShadow = true;
          rack.add(leg);
        }
      }
      const baseRail = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.16, 3.2), darkMetalMat);
      baseRail.position.y = -0.04;
      baseRail.receiveShadow = true;
      rack.add(baseRail);
      group.add(rack);
    }

    // Olin Hall East-Wing Loading Dock, Canopy, Dumpsters & Service Apron (x=18..29, z=295..311)
    {
      // Terrain-hugging asphalt service driveway apron connecting Campus Road to Olin loading bay
      addTerrainPatch(11.5, 14.5, 23.2, 303.5, 0.05, asphaltMat, 8, 8);

      // Concrete loading dock platform & steps
      addGroundedBox(4.8, 2.4, 2.2, 20.6, 296.3, 0.95, concreteMat);

      // Dark brown roll-up / paneled service door flush with Olin east wing
      const dx = 20.6;
      const dy = getHeight(dx, 295.3);
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.2, 0.35), concreteMat);
      doorFrame.position.set(dx, dy + 2.45, 295.25);
      group.add(doorFrame);
      const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.8, 0.25), dumpsterBrownMat);
      doorPanel.position.set(dx, dy + 2.35, 295.36);
      group.add(doorPanel);

      // Flat green-patina metal overhang canopy above loading dock
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 1.85), patinaMat);
      canopy.position.set(dx, dy + 4.05, 296.15);
      canopy.castShadow = true;
      group.add(canopy);

      // Two dumpsters / recycling bins + wooden pallet next to loading dock
      addGroundedBox(1.85, 1.35, 1.2, 23.6, 297.0, 1.25, dumpsterBrownMat, 0.04);
      addGroundedBox(1.55, 1.2, 1.1, 25.8, 297.1, 1.15, dumpsterDarkMat, -0.05);
      addGroundedBox(0.9, 0.95, 0.18, 22.3, 296.6, 0.9, woodPalletMat, 0.12);

      // Black pickup truck parked on east side of service apron (sv_000 & sv_060)
      addVehicle(27.8, 303.6, -0.08, true, truckPaintMat);
    }
  }

  // =========================================================================
  // 3. SOUTH PULL-OFF LOOP, GRASSY BERM, STONE WALL & CARPENTER FORECOURT
  // =========================================================================
  {
    // Yellow diagonal hatched no-parking lines on pull-off loop (sv_120, sv_180, sv_240)
    for (let i = 0; i < 6; i++) {
      const hx = 6.5 + i * 2.2;
      const hz = 324.4;
      const hy = getHeight(hx, hz);
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 3.6), yellowPaintMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.rotation.z = 0.58;
      stripe.position.set(hx, hy + 0.09, hz);
      group.add(stripe);
    }

    // Dark SUV parked along south curb of pull-off bay (sv_120 & sv_180)
    const bermSurfaceY = (wx, wz) => {
      const lx = wx - 9.0;
      const lz = wz - 331.4;
      if (Math.abs(lx) > 24.01 || Math.abs(lz) > 4.21) return getHeight(wx, wz);
      const u = Math.max(0, 1 - (lz / 4.2) ** 2);
      const endTaper = Math.max(0, Math.min(1, 1 - Math.max(0, (Math.abs(lx) - 18) / 6)));
      return getHeight(wx, wz) + 0.65 * u * endTaper + 0.04;
    };
    addVehicle(30.2, 328.2, 0.04, false, suvPaintMat, bermSurfaceY);

    // Granite curb along south edge of pull-off road (starts east of pull-off entrance mouth)
    addGroundedBox(38.0, 1.8, 0.32, 23.0, 327.0, 0.2, curbMat);

    // Gently mounded grassy berm between pull-off road and south sidewalk (x=-14..32, z=327.4..335.2)
    {
      const bermGeo = new THREE.PlaneGeometry(48, 8.4, 24, 6);
      bermGeo.rotateX(-Math.PI / 2);
      const pos = bermGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const wx = pos.getX(i) + 9.0;
        const wz = pos.getZ(i) + 331.4;
        pos.setXYZ(i, wx, bermSurfaceY(wx, wz), wz);
      }
      bermGeo.computeVertexNormals();
      const berm = new THREE.Mesh(bermGeo, grassBermMat);
      berm.receiveShadow = true;
      group.add(berm);
    }

    // Low Llenroc stone retaining wall & foundation hedges along Carpenter Hall north forecourt
    addGroundedBox(24.0, 2.4, 0.55, 21.0, 344.2, 0.95, llenrocMat);
    addGroundedBox(14.5, 2.2, 0.55, 41.5, 336.8, 0.85, llenrocMat);
    for (const [sx, sz, rx] of [
      [12.5, 345.2, 2.0], [17.0, 345.2, 2.2], [22.5, 345.2, 2.1], [28.0, 345.2, 1.9],
      [36.5, 337.6, 1.6], [42.0, 337.6, 1.8], [4.5, 341.0, 2.4],
    ]) {
      addShrub(sx, sz, rx, 0.95, 1.25);
    }

    // Carpenter Hall north limestone entrance colonnade piers & entry canopy (x=34..52, z=338.5)
    {
      const cy = getHeight(43, 338.5);
      const soffit = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.45, 2.2), limestoneMat);
      soffit.position.set(43.5, cy + 4.2, 338.3);
      soffit.castShadow = true;
      group.add(soffit);
      for (const px of [34.4, 38.9, 43.5, 48.1, 52.6]) {
        addGroundedBox(0.72, 6.2, 0.85, px, 337.8, 4.15, llenrocMat);
      }
    }

    // Small campus parking / regulatory signposts on south berm
    for (const [px, pz] of [[25.5, 328.2], [11.0, 328.0]]) {
      const py = getHeight(px, pz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), darkMetalMat);
      post.position.set(px, py + 1.2, pz);
      group.add(post);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.55, 0.42), whitePaintMat);
      plate.position.set(px, py + 2.15, pz);
      group.add(plate);
    }
  }

  // =========================================================================
  // 4. CAMPUS ROAD CURBS, CROSSWALKS & WEST TCAT BUS SHELTER
  // =========================================================================
  {
    // North granite curb along Campus Road (split at Olin service driveway x=17..29)
    addGroundedBox(42.5, 1.7, 0.32, -4.5, 312.6, 0.18, curbMat);
    addGroundedBox(19.5, 1.7, 0.32, 39.0, 312.7, 0.18, curbMat);

    // White crosswalk / driveway bar on north edge (visible in sv_000)
    {
      const wy = getHeight(14.5, 312.0);
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.8), whitePaintMat);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(14.5, wy + 0.08, 311.8);
      group.add(bar);
    }

    // West crosswalk zebra stripes across Campus Road at x=-29.2 (sv_240 & sv_300)
    for (let i = 0; i < 6; i++) {
      const cz = 313.2 + i * 1.15;
      const cy = getHeight(-29.2, cz);
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.52), whitePaintMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(-29.2, cy + 0.08, cz);
      group.add(stripe);
    }

    // Westbound white lane arrow on Campus Road (sv_240 & sv_300)
    {
      const ay = getHeight(-18.5, 314.8);
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.22), whitePaintMat);
      shaft.rotation.x = -Math.PI / 2;
      shaft.position.set(-18.5, ay + 0.08, 314.8);
      group.add(shaft);
    }

    // TCAT Glass & Dark-Steel Bus Stop Shelter on south side of Campus Road (x=-17.8, z=324.4)
    {
      const bx = -17.8;
      const bz = 324.4;
      const by = getHeight(bx, bz);
      const shelter = new THREE.Group();
      shelter.position.set(bx, by, bz);

      // Concrete pad sunk into slope
      addGroundedBox(4.4, 1.8, 2.2, bx, bz, 0.1, concreteMat);

      // 4 corner posts
      for (const px of [-1.85, 1.85]) {
        for (const pz of [-0.75, 0.75]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.45, 0.08), darkMetalMat);
          post.position.set(px, 1.32, pz);
          post.castShadow = true;
          shelter.add(post);
        }
      }
      // Flat cantilevered dark roof
      const roof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 2.0), darkMetalMat);
      roof.position.set(0, 2.58, 0);
      roof.castShadow = true;
      shelter.add(roof);

      // Back & side glass windscreens
      const backGlass = new THREE.Mesh(new THREE.BoxGeometry(3.62, 2.1, 0.04), clearGlassMat);
      backGlass.position.set(0, 1.38, 0.75);
      shelter.add(backGlass);
      for (const sx of [-1.85, 1.85]) {
        const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.1, 1.42), clearGlassMat);
        sideGlass.position.set(sx, 1.38, 0);
        shelter.add(sideGlass);
      }

      // Interior dark bench
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 0.48), darkMetalMat);
      bench.position.set(0, 0.56, 0.42);
      shelter.add(bench);

      // Blue recycling/trash bin beside shelter
      const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.92, 10), blueBinMat);
      bin.position.set(-2.55, 0.52, 0.2);
      bin.castShadow = true;
      shelter.add(bin);

      group.add(shelter);
    }
  }

  // =========================================================================
  // 5. MATURE DECIDUOUS TREES, SHRUBS & CAMPUS STREET LAMPS
  // =========================================================================
  // North side (Olin Hall front lawn — sv_000, sv_060, sv_300)
  addMatureTree(-5.2, 306.8, 1.12, 1.05, false, false);
  addMatureTree(11.6, 307.2, 0.95, 1.0, true, false);
  addMatureTree(30.6, 307.8, 1.22, 1.15, false, false);
  addMatureTree(39.8, 306.0, 1.08, 1.0, false, false);
  addMatureTree(35.8, 304.2, 0.52, 0.9, true, false); // smaller bright-green ornamental tree
  addShrub(-13.5, 307.8, 1.8, 0.9, 1.4, leafMidMat);
  addShrub(-21.0, 307.2, 2.1, 1.0, 1.5, hedgeMat);

  // South side (Berm & Carpenter lawn — sv_120, sv_180, sv_240)
  addMatureTree(26.5, 330.4, 1.12, 1.1, false, false);
  addMatureTree(12.2, 331.4, 1.24, 1.18, false, false);
  addMatureTree(-1.2, 331.8, 1.04, 0.95, false, true);
  addMatureTree(-16.2, 329.5, 1.18, 1.15, false, false);
  addMatureTree(45.0, 331.5, 1.02, 1.05, false, false);

  // Campus street lamps
  addStreetLamp(5.2, 311.5, 5.2, false);
  addStreetLamp(36.0, 312.2, 5.2, false);
  addStreetLamp(-22.2, 322.2, 7.2, true, -Math.PI / 2);
  addStreetLamp(21.5, 328.4, 5.2, false);

  if (Array.isArray(ctx?.animatables)) {
    ctx.animatables.push({
      update(_t, dt, state) {
        const isNight = Boolean(state?.isNight);
        const isSunset = !isNight && state?.timePreset === 'sunset';
        const blend = Math.min(1, (dt || 0.016) * 3.5);
        const haloTarget = isNight ? 0.22 : (isSunset ? 0.12 : 0);
        const boothTarget = isNight ? 0.18 : (isSunset ? 0.10 : 0);
        const glowTarget = isNight ? 1.85 : (isSunset ? 1.15 : 0.3);
        warmHaloMat.opacity += (haloTarget - warmHaloMat.opacity) * blend;
        warmHaloMat.visible = warmHaloMat.opacity > 0.003;
        boothHaloMat.opacity += (boothTarget - boothHaloMat.opacity) * blend;
        boothHaloMat.visible = boothHaloMat.opacity > 0.003;
        lampGlowMat.emissiveIntensity += (glowTarget - lampGlowMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
