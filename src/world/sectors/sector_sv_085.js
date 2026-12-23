import * as THREE from 'three';

export const BUILDING_OVERRIDES = {
  'Sibley Hall': {
    wallColor: '#7c776e',
    trimColor: '#d8d2c4',
    roofColor: '#3d424b',
    roofStyle: 'mansard',
    windowStyle: 'roman_arched',
    hasDormers: true,
    stories: 4,
  },
  'Milstein Hall': {
    wallColor: '#b5bac0',
    trimColor: '#282d34',
    roofColor: '#7a8088',
    roofStyle: 'modern_cantilever',
    windowStyle: 'modern_curtain',
    stories: 2,
  },
  'The Foundry': {
    wallColor: '#964436',
    trimColor: '#32363c',
    roofColor: '#4a5058',
    roofStyle: 'gable',
    windowStyle: 'brick_punched',
    stories: 2,
  },
  'Olive Tjaden Hall': {
    wallColor: '#99473b',
    trimColor: '#c4b29c',
    roofColor: '#3e434c',
    roofStyle: 'mansard',
    windowStyle: 'roman_arched',
    hasDormers: true,
    stories: 4,
  },
};

function makeStoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5d5952';
  ctx.fillRect(0, 0, 256, 256);
  const tones = ['#6c675f', '#7a746a', '#635e56', '#837c71', '#58544d', '#736d63'];
  let idx = 0;
  for (let row = 0; row < 16; row++) {
    const y = row * 16;
    const offset = (row % 2) * 18;
    for (let x = -32; x < 288; x += 36) {
      const w = 32 + ((idx * 7) % 10) - 4;
      ctx.fillStyle = tones[idx % tones.length];
      ctx.fillRect(x + offset, y + 1, w, 14);
      idx++;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBrickTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#73443c';
  ctx.fillRect(0, 0, 256, 256);
  const tones = ['#8f5145', '#99584b', '#84493e', '#a16052', '#7d453b'];
  let idx = 0;
  for (let row = 0; row < 32; row++) {
    const y = row * 8;
    const offset = (row % 2) * 12;
    for (let x = -24; x < 280; x += 24) {
      ctx.fillStyle = tones[idx % tones.length];
      ctx.fillRect(x + offset, y + 1, 22, 6);
      idx++;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#52555a';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    const v = 72 + (i % 24);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMulchTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5e4532';
  ctx.fillRect(0, 0, 128, 128);
  const cols = ['#6d5039', '#4f3a2a', '#8d6c3e', '#a17c42', '#785a3a'];
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect((i * 37) % 128, (i * 71) % 128, 3, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDoNotEnterTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f4f4f0';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#c22026';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 240);
  ctx.fillStyle = '#c22026';
  ctx.beginPath();
  ctx.arc(128, 128, 104, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f8f8f5';
  ctx.fillRect(42, 110, 172, 36);
  ctx.font = '700 36px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DO NOT', 128, 74);
  ctx.fillText('ENTER', 128, 182);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeOneWayTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 112;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#181a1e';
  ctx.fillRect(0, 0, 256, 112);
  ctx.strokeStyle = '#f2f2ee';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 100);
  ctx.fillStyle = '#f2f2ee';
  ctx.beginPath();
  ctx.moveTo(22, 56);
  ctx.lineTo(74, 24);
  ctx.lineTo(74, 42);
  ctx.lineTo(234, 42);
  ctx.lineTo(234, 70);
  ctx.lineTo(74, 70);
  ctx.lineTo(74, 88);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#181a1e';
  ctx.font = '700 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ONE WAY', 150, 56);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addBox(parent, w, h, d, mat, x, y, z, cast = true, receive = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function buildMansardRoof(length, depth, height, inset, mat) {
  const halfL = length / 2;
  const halfD = depth / 2;
  const topL = halfL - inset;
  const topD = halfD - inset;
  const verts = new Float32Array([
    // bottom 0..3
    -halfL, 0, -halfD,
     halfL, 0, -halfD,
     halfL, 0,  halfD,
    -halfL, 0,  halfD,
    // top 4..7
    -topL, height, -topD,
     topL, height, -topD,
     topL, height,  topD,
    -topL, height,  topD,
  ]);
  const indices = [
    // north slope
    0, 4, 5, 0, 5, 1,
    // south slope
    2, 6, 7, 2, 7, 3,
    // west slope
    3, 7, 4, 3, 4, 0,
    // east slope
    1, 5, 6, 1, 6, 2,
    // top deck
    4, 7, 6, 4, 6, 5,
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function buildParkedVehicle(type, colorHex, x, z, rotY, getHeight, mats) {
  const g = new THREE.Group();
  const y = getHeight(x, z);
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.45 });

  if (type === 'van') {
    // White RAM cargo van (matches sv_180 & sv_240)
    addBox(g, 2.05, 1.55, 5.1, bodyMat, 0, 1.25, 0);
    addBox(g, 1.98, 0.72, 1.15, bodyMat, 0, 0.9, 2.45);
    addBox(g, 1.88, 0.72, 0.12, mats.carGlass, 0, 1.62, 2.52, false, false);
    addBox(g, 1.92, 0.48, 0.14, mats.darkTrim, 0, 0.86, 3.04, false, false);
    // Roof ladder rack
    addBox(g, 1.5, 0.12, 3.4, mats.metalLight, 0, 2.1, -0.3);
    for (const wx of [-0.96, 0.96]) {
      for (const wz of [-1.55, 1.65]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 12), mats.tire);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.38, wz);
        g.add(wheel);
      }
    }
  } else if (type === 'pickup') {
    addBox(g, 1.95, 0.78, 4.95, bodyMat, 0, 0.78, 0);
    addBox(g, 1.82, 0.72, 1.95, bodyMat, 0, 1.48, 0.45);
    addBox(g, 1.72, 0.56, 1.72, mats.carGlass, 0, 1.48, 0.48, false, false);
    addBox(g, 1.78, 0.16, 1.9, mats.darkTrim, 0, 1.18, -1.45, false, false);
    for (const wx of [-0.94, 0.94]) {
      for (const wz of [-1.45, 1.5]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.24, 12), mats.tire);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.37, wz);
        g.add(wheel);
      }
    }
  } else if (type === 'suv') {
    addBox(g, 1.88, 0.74, 4.45, bodyMat, 0, 0.72, 0);
    addBox(g, 1.72, 0.66, 2.65, bodyMat, 0, 1.38, -0.25);
    addBox(g, 1.76, 0.52, 2.42, mats.carGlass, 0, 1.38, -0.22, false, false);
    for (const wx of [-0.9, 0.9]) {
      for (const wz of [-1.32, 1.32]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.22, 12), mats.tire);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.35, wz);
        g.add(wheel);
      }
    }
  } else if (type === 'moto') {
    // Small dark motorcycle/moped beside the north-row SUV (sv_000 & sv_300)
    addBox(g, 0.42, 0.52, 1.35, mats.darkTrim, 0, 0.68, 0);
    addBox(g, 0.64, 0.08, 0.08, mats.darkTrim, 0, 1.02, 0.45);
    for (const wz of [-0.55, 0.55]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 10), mats.tire);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(0, 0.28, wz);
      g.add(wheel);
    }
  } else {
    // Sedan / hatchback
    addBox(g, 1.82, 0.62, 4.35, bodyMat, 0, 0.64, 0);
    addBox(g, 1.64, 0.55, 2.15, bodyMat, 0, 1.2, -0.12);
    addBox(g, 1.68, 0.44, 1.92, mats.carGlass, 0, 1.2, -0.1, false, false);
    for (const wx of [-0.88, 0.88]) {
      for (const wz of [-1.3, 1.3]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 12), mats.tire);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.32, wz);
        g.add(wheel);
      }
    }
  }
  return g;
}

function buildDeciduousTree(x, z, scale, palette, getHeight, trunkMat) {
  const g = new THREE.Group();
  const y = getHeight(x, z);
  g.position.set(x, y, z);

  // Sink the trunk below the lowest ground in its root footprint so it never floats on slopes
  const r = 0.45 * scale;
  const minBaseY = Math.min(
    getHeight(x - r, z - r),
    getHeight(x + r, z - r),
    getHeight(x - r, z + r),
    getHeight(x + r, z + r),
    getHeight(x, z - 1.5 * scale)
  );
  const sinkDepth = Math.max(1.2, y - minBaseY + 1.2);
  const trunkH = 3.2 * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.24 * scale, trunkH + sinkDepth, 8),
    trunkMat
  );
  trunk.position.y = (trunkH - sinkDepth) / 2;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Upper main branches
  for (let b = 0; b < 3; b++) {
    const a = (b / 3) * Math.PI * 2 + (x * 0.3);
    const br = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06 * scale, 0.11 * scale, 1.7 * scale, 6),
      trunkMat
    );
    br.position.set(Math.cos(a) * 0.55 * scale, trunkH + 0.5 * scale, Math.sin(a) * 0.55 * scale);
    br.rotation.z = -Math.cos(a) * 0.48;
    br.rotation.x = Math.sin(a) * 0.48;
    g.add(br);
  }

  // Multi-lobe autumn/late-summer canopy
  const offsets = [
    [0, 1.6, 0, 1.95],
    [1.15, 0.9, 0.55, 1.45],
    [-1.1, 1.0, 0.65, 1.4],
    [0.35, 0.85, -1.15, 1.5],
    [-0.75, 1.2, -0.85, 1.35],
    [0.7, 2.15, -0.35, 1.25],
  ];
  offsets.forEach(([ox, oy, oz, r], i) => {
    const mat = palette[i % palette.length];
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), mat);
    puff.position.set(ox * scale, trunkH + oy * scale, oz * scale);
    puff.scale.set(1.08, 0.88, 1.04);
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  });

  return g;
}

function buildShrubCluster(x, z, w, h, d, getHeight, mat) {
  const g = new THREE.Group();
  const y = getHeight(x, z);
  g.position.set(x, y, z);
  const count = Math.max(2, Math.round(w / 1.4));
  for (let i = 0; i < count; i++) {
    const frac = count === 1 ? 0 : (i / (count - 1)) - 0.5;
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(h * 0.62, 1), mat);
    puff.position.set(frac * (w * 0.72), h * 0.42 - 0.15, ((i % 2) - 0.5) * d * 0.3);
    puff.scale.set(1.15, 0.82, d / Math.max(1.2, h));
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  }
  return g;
}

export function buildSector(ctx) {
  const { getHeight } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_085';

  // Shared materials
  const stoneTex = makeStoneTexture();
  const brickTex = makeBrickTexture();
  const asphaltTex = makeAsphaltTexture();
  const mulchTex = makeMulchTexture();

  const mats = {
    bluestone: new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.9 }),
    bluestoneDark: new THREE.MeshStandardMaterial({ color: '#504c46', roughness: 0.92 }),
    limestone: new THREE.MeshStandardMaterial({ color: '#dad4c6', roughness: 0.82 }),
    brickRed: new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.88 }),
    slateMansard: new THREE.MeshStandardMaterial({ color: '#393f48', roughness: 0.78 }),
    windowGlass: new THREE.MeshStandardMaterial({ color: '#1b2430', roughness: 0.22, metalness: 0.4 }),
    windowSash: new THREE.MeshStandardMaterial({ color: '#ebe7dc', roughness: 0.65 }),
    asphalt: new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.92 }),
    curbGranite: new THREE.MeshStandardMaterial({ color: '#c4c1b8', roughness: 0.82 }),
    concrete: new THREE.MeshStandardMaterial({ color: '#bcb9b0', roughness: 0.85 }),
    mulch: new THREE.MeshStandardMaterial({ map: mulchTex, roughness: 0.95 }),
    grass: new THREE.MeshStandardMaterial({ color: '#5c6b45', roughness: 0.94 }),
    stripeWhite: new THREE.MeshStandardMaterial({ color: '#dcdcd5', roughness: 0.8 }),
    darkTrim: new THREE.MeshStandardMaterial({ color: '#26292e', roughness: 0.55, metalness: 0.5 }),
    metalLight: new THREE.MeshStandardMaterial({ color: '#aeb4bc', roughness: 0.35, metalness: 0.65 }),
    milsteinRib: new THREE.MeshStandardMaterial({ color: '#a8aeb6', roughness: 0.42, metalness: 0.58 }),
    milsteinGlass: new THREE.MeshStandardMaterial({ color: '#6b8494', roughness: 0.16, metalness: 0.45, transparent: true, opacity: 0.74 }),
    ivyGreen: new THREE.MeshStandardMaterial({ color: '#456b2e', roughness: 0.88 }),
    carGlass: new THREE.MeshStandardMaterial({ color: '#232c36', roughness: 0.18, metalness: 0.5 }),
    tire: new THREE.MeshStandardMaterial({ color: '#1a1b1e', roughness: 0.9 }),
    trunk: new THREE.MeshStandardMaterial({ color: '#4a3a2d', roughness: 0.92 }),
    signPost: new THREE.MeshStandardMaterial({ color: '#4d3a2c', roughness: 0.85 }),
    lampGlow: new THREE.MeshStandardMaterial({
      color: '#fff4d8',
      emissive: new THREE.Color('#ffd07a'),
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
    warmHalo: new THREE.MeshBasicMaterial({
      color: 0xffd288,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  };

  const autumnPalette = [
    new THREE.MeshStandardMaterial({ color: '#5e7a38', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#868736', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#a88332', roughness: 0.88 }),
  ];
  const greenPalette = [
    new THREE.MeshStandardMaterial({ color: '#4c6d33', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#5d7c3b', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#6e843c', roughness: 0.88 }),
  ];
  const shrubMatGreen = new THREE.MeshStandardMaterial({ color: '#425b31', roughness: 0.92 });
  const shrubMatRust = new THREE.MeshStandardMaterial({ color: '#7b4f32', roughness: 0.92 });

  // =========================================================================
  // 1. WEST SIBLEY HALL WING (x = -22.6..23.4, z = -329.3..-314.2)
  // Missing in base simulator! Modeled from sv_180.png & sv_240.png:
  // Second Empire Llenroc bluestone walls, limestone quoins & arched voussoir
  // windows, steep dark slate mansard roof with 10 arched white dormers,
  // and projecting west end pavilion.
  // =========================================================================
  {
    const cx = 0.5;
    const cz = -322.2;
    const baseY = Math.min(getHeight(-22, -322), getHeight(0, -322), getHeight(23, -322));
    const westSibley = new THREE.Group();
    westSibley.name = 'WestSibleyHall';
    westSibley.position.set(cx, baseY, cz);
    westSibley.rotation.y = -0.04; // matches real OSM footprint angle

    const wingLen = 46.2;
    const wingDepth = 15.2;
    const wallH = 10.6;

    // Sunk rusticated bluestone basement (-2.8m to +1.8m)
    addBox(westSibley, wingLen + 0.4, 4.6, wingDepth + 0.4, mats.bluestoneDark, 0, -0.5, 0);
    // Limestone water table belt course
    addBox(westSibley, wingLen + 0.6, 0.36, wingDepth + 0.6, mats.limestone, 0, 1.85, 0);

    // Main 2-story coursed Llenroc bluestone body
    addBox(westSibley, wingLen, wallH - 1.8, wingDepth, mats.bluestone, 0, 1.8 + (wallH - 1.8) / 2, 0);

    // Limestone mid-level stringcourse & upper dentil cornice
    addBox(westSibley, wingLen + 0.45, 0.32, wingDepth + 0.45, mats.limestone, 0, 6.1, 0);
    addBox(westSibley, wingLen + 0.85, 0.58, wingDepth + 0.85, mats.limestone, 0, wallH + 0.15, 0);

    // Corner limestone quoins on west end
    for (let qy = 2.2; qy < wallH; qy += 0.85) {
      const alt = Math.round(qy * 2) % 2 === 0;
      const qw = alt ? 0.9 : 0.55;
      addBox(westSibley, qw, 0.52, 0.65, mats.limestone, -wingLen / 2 + qw / 2 - 0.08, qy, -wingDepth / 2 - 0.04, false, false);
      addBox(westSibley, qw, 0.52, 0.65, mats.limestone, -wingLen / 2 + qw / 2 - 0.08, qy, wingDepth / 2 + 0.04, false, false);
    }

    // 10 bays of arched classical windows with limestone voussoir surrounds on NORTH facade (facing SV 085)
    const bayCount = 10;
    const baySpan = 40.0;
    for (let i = 0; i < bayCount; i++) {
      const wx = -baySpan / 2 + (i / (bayCount - 1)) * baySpan;
      const nz = -wingDepth / 2;

      for (const wy of [4.1, 8.2]) {
        // Limestone surround & sill
        addBox(westSibley, 1.72, 2.55, 0.24, mats.limestone, wx, wy, nz - 0.06, false, false);
        addBox(westSibley, 1.94, 0.22, 0.34, mats.limestone, wx, wy - 1.28, nz - 0.1, false, false);
        // Arched limestone keystone crown
        const arch = new THREE.Mesh(
          new THREE.CylinderGeometry(0.86, 0.86, 0.24, 12, 1, false, 0, Math.PI),
          mats.limestone
        );
        arch.rotation.x = Math.PI / 2;
        arch.rotation.z = Math.PI / 2;
        arch.position.set(wx, wy + 1.2, nz - 0.06);
        westSibley.add(arch);

        // Dark recessed glass + white sash mullions
        addBox(westSibley, 1.24, 2.2, 0.28, mats.windowGlass, wx, wy, nz - 0.09, false, false);
        addBox(westSibley, 1.28, 0.1, 0.32, mats.windowSash, wx, wy + 0.08, nz - 0.11, false, false);
        addBox(westSibley, 0.08, 2.22, 0.32, mats.windowSash, wx, wy, nz - 0.11, false, false);
      }
    }

    // West gable end windows
    for (const wz of [-3.6, 0, 3.6]) {
      for (const wy of [4.1, 8.2]) {
        addBox(westSibley, 0.24, 2.4, 1.6, mats.limestone, -wingLen / 2 - 0.06, wy, wz, false, false);
        addBox(westSibley, 0.28, 2.05, 1.15, mats.windowGlass, -wingLen / 2 - 0.09, wy, wz, false, false);
      }
    }

    // Steep dark slate mansard roof
    const mansard = buildMansardRoof(wingLen + 0.4, wingDepth + 0.4, 3.6, 1.65, mats.slateMansard);
    mansard.position.set(0, wallH + 0.4, 0);
    westSibley.add(mansard);

    // 10 arched white/limestone-trimmed dormer windows along the north mansard slope (iconic in sv_180 & sv_240!)
    for (let i = 0; i < bayCount; i++) {
      const dx = -baySpan / 2 + (i / (bayCount - 1)) * baySpan;
      const dz = -wingDepth / 2 + 0.65;
      const dy = wallH + 2.05;
      // Dormer box & curved hood
      addBox(westSibley, 1.85, 2.1, 1.6, mats.windowSash, dx, dy, dz);
      addBox(westSibley, 1.32, 1.65, 0.16, mats.windowGlass, dx, dy - 0.04, dz - 0.78, false, false);
      addBox(westSibley, 1.34, 0.08, 0.2, mats.windowSash, dx, dy, dz - 0.8, false, false);
      addBox(westSibley, 0.08, 1.65, 0.2, mats.windowSash, dx, dy - 0.04, dz - 0.8, false, false);
      // Curved dormer pediment hood
      const hood = new THREE.Mesh(
        new THREE.CylinderGeometry(0.98, 0.98, 1.72, 10, 1, false, 0, Math.PI),
        mats.limestone
      );
      hood.rotation.x = Math.PI / 2;
      hood.rotation.z = Math.PI / 2;
      hood.position.set(dx, dy + 0.98, dz);
      westSibley.add(hood);
    }

    // Projecting West End Pavilion on north face (clearly visible on right of sv_180 & center-left of sv_240)
    {
      const px = -wingLen / 2 + 3.6;
      const pz = -wingDepth / 2 - 2.1;
      addBox(westSibley, 7.6, 4.4, 4.4, mats.bluestoneDark, px, -0.5, pz);
      addBox(westSibley, 7.4, 5.4, 4.2, mats.bluestone, px, 4.4, pz);
      addBox(westSibley, 7.8, 0.42, 4.6, mats.limestone, px, 7.25, pz);
      // Corner quoins on projecting pavilion
      for (let qy = 2.0; qy < 7.0; qy += 0.8) {
        addBox(westSibley, 0.68, 0.48, 0.68, mats.limestone, px - 3.65, qy, pz - 2.05, false, false);
        addBox(westSibley, 0.68, 0.48, 0.68, mats.limestone, px + 3.65, qy, pz - 2.05, false, false);
      }
      // Pavilion mansard cap + arched dormer
      const pavRoof = buildMansardRoof(7.6, 4.4, 2.4, 1.1, mats.slateMansard);
      pavRoof.position.set(px, 7.45, pz);
      westSibley.add(pavRoof);
      addBox(westSibley, 1.6, 1.65, 1.2, mats.windowSash, px, 8.5, pz - 1.65);
      addBox(westSibley, 1.1, 1.25, 0.14, mats.windowGlass, px, 8.45, pz - 2.24, false, false);
    }

    group.add(westSibley);
  }

  // =========================================================================
  // 2. SIBLEY CENTRAL PAVILION NORTH BRICK FACADE (x = 23.4..49.6, z = -336.2..-333.6)
  // In sv_120.png & sv_180.png, the north face of Sibley Dome's central pavilion
  // is warm weathered red-brown brick with white-sash windows & limestone cornice
  // (in base sim it was a blank featureless gray box).
  // =========================================================================
  {
    const cx = 36.2;
    const cz = -335.2;
    const baseY = Math.min(getHeight(24, -335), getHeight(36, -335), getHeight(49, -335));
    const brickWing = new THREE.Group();
    brickWing.name = 'SibleyNorthBrickFacade';
    brickWing.position.set(cx, baseY, cz);

    const w = 26.2;
    const h = 12.6;
    const d = 2.8;

    // Sunk foundation & brick wall
    addBox(brickWing, w + 0.3, 3.4, d + 0.3, mats.bluestoneDark, 0, -0.7, 0);
    addBox(brickWing, w, h, d, mats.brickRed, 0, 1.0 + h / 2, 0);
    // Limestone cornice & sill band
    addBox(brickWing, w + 0.6, 0.55, d + 0.5, mats.limestone, 0, 1.0 + h + 0.2, 0);
    addBox(brickWing, w + 0.3, 0.28, d + 0.3, mats.limestone, 0, 1.1, 0);

    // 3 stories of white-trimmed sash windows facing north
    for (const wx of [-9.5, -5.0, -0.5, 4.5, 9.2]) {
      for (const wy of [3.2, 6.8, 10.4]) {
        addBox(brickWing, 1.55, 2.25, 0.2, mats.windowSash, wx, wy, -d / 2 - 0.04, false, false);
        addBox(brickWing, 1.2, 1.9, 0.24, mats.windowGlass, wx, wy, -d / 2 - 0.07, false, false);
        addBox(brickWing, 1.24, 0.09, 0.28, mats.windowSash, wx, wy + 0.05, -d / 2 - 0.09, false, false);
        addBox(brickWing, 1.72, 0.18, 0.32, mats.limestone, wx, wy - 1.16, -d / 2 - 0.08, false, false);
      }
    }
    // Dark metal rainwater downspout on NW corner (visible in sv_120 & sv_180)
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, h + 1.0, 8), mats.darkTrim);
    pipe.position.set(-w / 2 + 0.5, 1.0 + h / 2, -d / 2 - 0.16);
    brickWing.add(pipe);

    group.add(brickWing);
  }

  // =========================================================================
  // 3. MILSTEIN HALL WEST CANTILEVER ACCENT & IVY-DRAPED STAIR TOWER
  // Visible in sv_060.png & sv_120.png (~30-38m east of point 085)
  // =========================================================================
  {
    const mx = 56.0;
    const mz = -355.0;
    const my = getHeight(mx, mz);
    const milsteinAccent = new THREE.Group();
    milsteinAccent.name = 'MilsteinWestAccent';
    milsteinAccent.position.set(mx, my, mz);

    // Horizontal ribbed silver-gray cantilever fascia band wrapping the NW corner
    addBox(milsteinAccent, 13.5, 2.6, 15.8, mats.milsteinRib, 0, 10.6, 0);
    // Vertical silver louvers/ribs along the west fascia
    for (let rz = -7.4; rz <= 7.4; rz += 1.2) {
      addBox(milsteinAccent, 0.18, 2.65, 0.16, mats.metalLight, -6.78, 10.6, rz, false, false);
    }

    // Tall glass-and-steel mechanical/stair tower rising above Milstein's roof (prominent in sv_060 & sv_120)
    const tx = 2.8;
    const tz = -5.2;
    addBox(milsteinAccent, 5.2, 8.2, 5.2, mats.milsteinGlass, tx, 15.6, tz);
    // Steel corner & horizontal mullions on tower
    for (const cx of [-2.58, 2.58]) {
      for (const cz of [-2.58, 2.58]) {
        addBox(milsteinAccent, 0.24, 8.4, 0.24, mats.metalLight, tx + cx, 15.6, tz + cz);
      }
    }
    addBox(milsteinAccent, 5.45, 0.28, 5.45, mats.metalLight, tx, 19.75, tz);
    // Climbing green ivy covering the lower half of the stair tower (matches sv_060 & sv_120)
    const ivyPuffs = [
      [tx - 2.4, 13.4, tz - 1.2, 1.3],
      [tx - 2.2, 15.2, tz + 0.6, 1.4],
      [tx - 1.0, 13.8, tz - 2.4, 1.35],
      [tx + 1.2, 14.4, tz - 2.3, 1.25],
      [tx - 2.3, 12.2, tz + 1.8, 1.15],
    ];
    for (const [ix, iy, iz, ir] of ivyPuffs) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(ir, 1), mats.ivyGreen);
      puff.position.set(ix, iy, iz);
      puff.scale.set(0.85, 1.35, 0.85);
      milsteinAccent.add(puff);
    }

    group.add(milsteinAccent);
  }

  // =========================================================================
  // 4. SIBLEY NORTH PARKING LOT ASPHALT, PAINTED STALLS & CURBS
  // Draped smoothly on terrain height (x = -22..38, z = -357..-340)
  // =========================================================================
  {
    const lotW = 60;
    const lotD = 17;
    const lotCX = 8.0;
    const lotCZ = -348.5;
    const lotGeo = new THREE.PlaneGeometry(lotW, lotD, 36, 14);
    lotGeo.rotateX(-Math.PI / 2);
    const pos = lotGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + lotCX;
      const wz = pos.getZ(i) + lotCZ;
      pos.setXYZ(i, wx, getHeight(wx, wz) + 0.14, wz);
    }
    lotGeo.computeVertexNormals();
    const lotMesh = new THREE.Mesh(lotGeo, mats.asphalt);
    lotMesh.receiveShadow = true;
    group.add(lotMesh);

    // Painted white parking stall lines along north row (z = -356.6..-352.4) & south row (z = -345.2..-341.0)
    for (let sx = -14; sx <= 18; sx += 4.0) {
      // North stall divider
      const ny = getHeight(sx, -354.5) + 0.17;
      addBox(group, 0.12, 0.02, 4.4, mats.stripeWhite, sx, ny, -354.5, false, true);
      // South stall divider
      const sy = getHeight(sx, -343.2) + 0.17;
      addBox(group, 0.12, 0.02, 4.4, mats.stripeWhite, sx, sy, -343.2, false, true);
    }

    // North granite curb separating parking lot from grassy University Ave median (x = -22..20.5, z = -357.2)
    for (let cx = -21; cx <= 20; cx += 3.0) {
      const cy = getHeight(cx, -357.2);
      addBox(group, 3.05, 0.36, 0.28, mats.curbGranite, cx, cy + 0.04, -357.2);
    }

    // South sidewalk + low concrete retaining edge & metal pipe guardrail along Sibley north edge (x = -22..20, z = -339.6)
    for (let cx = -21; cx <= 19; cx += 4.0) {
      const cy = getHeight(cx, -339.6);
      addBox(group, 4.05, 0.36, 1.8, mats.concrete, cx, cy + 0.02, -339.6);
      // Metal pipe guardrail posts & top rail (visible behind parked cars in sv_180 & sv_240)
      addBox(group, 0.08, 1.05, 0.08, mats.darkTrim, cx, cy + 0.52, -338.7);
      addBox(group, 4.02, 0.07, 0.07, mats.darkTrim, cx, cy + 0.96, -338.7);
      addBox(group, 4.02, 0.05, 0.05, mats.darkTrim, cx, cy + 0.54, -338.7);
    }

    // White square concrete wheel-stop / bollard blocks in front of Sibley brick pavilion (visible in sv_120 & sv_180)
    for (const bx of [27.5, 31.5, 35.5, 39.5, 43.5]) {
      const by = getHeight(bx, -339.8);
      addBox(group, 0.58, 0.62, 0.58, mats.limestone, bx, by + 0.26, -339.8);
    }
  }

  // =========================================================================
  // 5. NORTH & SOUTH CURVED GRANITE-CURBED MULCH ISLANDS + TRAFFIC SIGNS + LAMPS
  // Directly framing point 085 in sv_000, sv_060, sv_120, sv_180!
  // =========================================================================
  {
    // Helper to build a rounded granite-curbed mulch island
    const buildMulchIsland = (ix, iz, rx, rz) => {
      const ig = new THREE.Group();
      const iy = getHeight(ix, iz);
      ig.position.set(ix, iy, iz);
      // Granite curb ring
      const curb = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.45, 20), mats.curbGranite);
      curb.scale.set(rx, 1, rz);
      curb.position.y = 0.02;
      curb.receiveShadow = true;
      ig.add(curb);
      // Mulch interior slightly raised
      const bed = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.94, 0.48, 20), mats.mulch);
      bed.scale.set(rx, 1, rz);
      bed.position.y = 0.05;
      bed.receiveShadow = true;
      ig.add(bed);
      group.add(ig);
    };

    // North island (seen directly ahead/right in sv_000 & foreground-left in sv_060)
    buildMulchIsland(23.8, -356.2, 3.1, 3.8);

    // South island (seen directly foreground-right in sv_120 & foreground-left in sv_180)
    buildMulchIsland(24.4, -344.2, 2.7, 3.5);

    // "DO NOT ENTER" & "ONE WAY" signs at the north tip of the south island (sv_120 & sv_180!)
    {
      const sx = 25.0;
      const sz = -346.6;
      const sy = getHeight(sx, sz);
      const signGroup = new THREE.Group();
      signGroup.position.set(sx, sy, sz);
      signGroup.rotation.y = -0.35; // faces NW toward camera at (20.4, -351.8)

      // Two dark posts
      addBox(signGroup, 0.09, 2.6, 0.09, mats.signPost, -0.32, 1.1, 0);
      addBox(signGroup, 0.09, 2.5, 0.09, mats.signPost, 0.28, 1.05, 0.12);

      // DO NOT ENTER square red/white sign
      const dneMat = new THREE.MeshStandardMaterial({ map: makeDoNotEnterTexture(), roughness: 0.45 });
      const dneMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.86, 0.04),
        [mats.metalLight, mats.metalLight, mats.metalLight, mats.metalLight, dneMat, mats.metalLight]
      );
      dneMesh.position.set(-0.32, 2.05, -0.04);
      dneMesh.rotation.y = Math.PI; // face -Z / NW
      dneMesh.castShadow = true;
      signGroup.add(dneMesh);

      // ONE WAY black/white arrow sign slightly behind/left
      const owMat = new THREE.MeshStandardMaterial({ map: makeOneWayTexture(), roughness: 0.45 });
      const owMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.42, 0.04),
        [mats.metalLight, mats.metalLight, mats.metalLight, mats.metalLight, owMat, mats.metalLight]
      );
      owMesh.position.set(0.35, 2.08, 0.16);
      owMesh.rotation.y = Math.PI + 0.25;
      owMesh.castShadow = true;
      signGroup.add(owMesh);

      group.add(signGroup);
    }

    // Pedestrian lamp post on concrete pedestal at south edge of south island (sv_120 & sv_180)
    const addCampusLamp = (lx, lz, h = 3.6) => {
      const ly = getHeight(lx, lz);
      const lg = new THREE.Group();
      lg.position.set(lx, ly, lz);
      // Concrete pedestal sunk -0.6m
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.1, 10), mats.concrete);
      ped.position.y = 0.05;
      lg.add(ped);
      // Dark steel pole
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, h, 8), mats.darkTrim);
      pole.position.y = 0.55 + h / 2;
      pole.castShadow = true;
      lg.add(pole);
      // Lantern head
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.36, 10), mats.lampGlow);
      bulb.position.y = 0.55 + h + 0.16;
      lg.add(bulb);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.16, 10), mats.darkTrim);
      cap.position.y = 0.55 + h + 0.4;
      lg.add(cap);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), mats.warmHalo);
      halo.position.y = 0.55 + h + 0.16;
      halo.castShadow = false;
      halo.receiveShadow = false;
      lg.add(halo);
      group.add(lg);
    };

    addCampusLamp(22.2, -341.2, 3.4);
    addCampusLamp(18.6, -361.8, 2.2); // shorter median post visible in sv_000
  }

  // =========================================================================
  // 6. PARKED VEHICLES (Matched to Street View 0°, 120°, 180°, 240°, 300°)
  // Central driving lane (z = -351.8..-347.5) kept clear!
  // =========================================================================
  {
    const vehicles = [
      // South row facing Sibley / backed-in RAM van (sv_180 & sv_240)
      { type: 'van',    color: '#ecece8', x: 14.5, z: -343.2, rotY: Math.PI + 0.06 },
      { type: 'sedan',  color: '#22252b', x: 10.2, z: -343.2, rotY: Math.PI + 0.05 },
      { type: 'suv',    color: '#32363d', x:  6.2, z: -343.2, rotY: Math.PI },
      { type: 'suv',    color: '#5a5f66', x:  2.2, z: -343.2, rotY: Math.PI - 0.04 },
      { type: 'sedan',  color: '#aeb4bc', x: -2.0, z: -343.2, rotY: Math.PI },
      { type: 'pickup', color: '#7b8088', x: -6.5, z: -343.2, rotY: Math.PI + 0.04 },
      { type: 'suv',    color: '#e2e4e6', x: -11.0, z: -343.2, rotY: Math.PI },
      // Sedan parked east of south island (sv_120)
      { type: 'sedan',  color: '#1e2126', x: 29.2, z: -345.2, rotY: Math.PI * 0.58 },

      // North row head-in against granite curb (sv_000, sv_240, sv_300)
      { type: 'moto',   color: '#202226', x: 16.0, z: -354.4, rotY: 0.35 },
      { type: 'suv',    color: '#23262c', x: 12.6, z: -354.6, rotY: Math.PI + 0.15 },
      { type: 'sedan',  color: '#8f242c', x:  8.4, z: -354.6, rotY: Math.PI + 0.12 },
      { type: 'sedan',  color: '#465d78', x:  4.2, z: -354.6, rotY: Math.PI + 0.12 },
      { type: 'sedan',  color: '#c2c6cc', x:  0.0, z: -354.6, rotY: Math.PI + 0.12 },
      { type: 'suv',    color: '#3d4148', x: -4.4, z: -354.6, rotY: Math.PI + 0.12 },
      { type: 'sedan',  color: '#2b384a', x: -8.8, z: -354.6, rotY: Math.PI + 0.12 },
    ];

    for (const v of vehicles) {
      group.add(buildParkedVehicle(v.type, v.color, v.x, v.z, v.rotY, getHeight, mats));
    }
  }

  // =========================================================================
  // 7. TREES, LANDSCAPE MEDIAN & SIBLEY FOUNDATION SHRUBS
  // =========================================================================
  {
    // Hero trees in north & south mulch islands (sv_000, sv_060, sv_120, sv_180)
    group.add(buildDeciduousTree(23.6, -356.0, 1.15, autumnPalette, getHeight, mats.trunk));
    group.add(buildDeciduousTree(24.2, -344.2, 0.88, autumnPalette, getHeight, mats.trunk));

    // Grassy median tree line between parking lot & University Ave (z = -362.0)
    const medianTrees = [
      [14.8, -362.0, 1.12, autumnPalette],
      [ 4.5, -361.5, 1.08, greenPalette],
      [-5.5, -361.0, 1.15, autumnPalette],
      [-15.5, -360.5, 1.18, greenPalette],
      [-24.5, -360.0, 1.10, autumnPalette],
    ];
    for (const [tx, tz, sc, pal] of medianTrees) {
      group.add(buildDeciduousTree(tx, tz, sc, pal, getHeight, mats.trunk));
    }

    // Mature deciduous woodland wall along north side of University Ave (Fall Creek gorge rim, sv_000 & sv_300)
    const gorgeTrees = [
      [-22, -379.5, 1.45, greenPalette],
      [-13, -380.0, 1.55, autumnPalette],
      [ -4, -380.5, 1.50, greenPalette],
      [  5, -381.0, 1.60, greenPalette],
      [ 14, -381.5, 1.52, autumnPalette],
      [ 23, -382.0, 1.48, greenPalette],
      [ 33, -382.5, 1.42, autumnPalette],
    ];
    for (const [tx, tz, sc, pal] of gorgeTrees) {
      group.add(buildDeciduousTree(tx, tz, sc, pal, getHeight, mats.trunk));
    }

    // Foundation shrubs & small autumn trees hugging West Sibley Hall's north base (sv_180 & sv_240)
    const shrubs = [
      [ 15.5, -334.5, 5.5, 2.4, 2.6, shrubMatRust],
      [  8.0, -334.2, 6.0, 2.6, 2.8, shrubMatGreen],
      [  0.5, -333.8, 5.5, 2.3, 2.5, shrubMatRust],
      [ -7.0, -333.5, 6.0, 2.5, 2.6, shrubMatGreen],
      [-14.5, -333.2, 5.0, 2.2, 2.4, shrubMatGreen],
    ];
    for (const [sx, sz, w, h, d, mat] of shrubs) {
      group.add(buildShrubCluster(sx, sz, w, h, d, getHeight, mat));
    }
  }

  if (Array.isArray(ctx?.animatables)) {
    ctx.animatables.push({
      update(_t, dt, state) {
        const isNight = Boolean(state?.isNight);
        const isSunset = !isNight && state?.timePreset === 'sunset';
        const blend = Math.min(1, (dt || 0.016) * 3.5);
        const haloTarget = isNight ? 0.22 : (isSunset ? 0.12 : 0);
        const glowTarget = isNight ? 1.85 : (isSunset ? 1.15 : 0.3);
        mats.warmHalo.opacity += (haloTarget - mats.warmHalo.opacity) * blend;
        mats.warmHalo.visible = mats.warmHalo.opacity > 0.003;
        mats.lampGlow.emissiveIntensity += (glowTarget - mats.lampGlow.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
