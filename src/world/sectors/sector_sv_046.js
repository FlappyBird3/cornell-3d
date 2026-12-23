import * as THREE from 'three';

// Street View Point 046: Campus Rd & Noyes Service Drive junction (x = -254.7, z = 198.2)
// Visual-diff modeling from 6 panoramic Street View angles (0, 60, 120, 180, 240, 300 deg).

export const BUILDING_OVERRIDES = {
  'Noyes Community Recreation Center': {
    wallColor: '#6d6b64',
    trimColor: '#36393d',
    roofColor: '#3b4046',
    roofStyle: 'flat_parapet',
    windowStyle: 'modern_curtain',
    stories: 2,
  },
};

function makeBluestoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#5a5952';
  g.fillRect(0, 0, 256, 256);

  const palettes = ['#6e6d65', '#616058', '#78756b', '#55544e', '#807b70', '#67655d'];
  let y = 0;
  let row = 0;
  while (y < 256) {
    const h = 8 + ((row * 7) % 9);
    let x = -((row * 29) % 36);
    let col = 0;
    while (x < 256) {
      const w = 28 + (((row * 13 + col * 19) % 34));
      g.fillStyle = palettes[(row * 5 + col * 3) % palettes.length];
      g.fillRect(x + 1, y + 1, w - 2, h - 2);
      g.fillStyle = 'rgba(255,255,255,0.06)';
      g.fillRect(x + 1, y + 1, w - 2, 2);
      g.fillStyle = 'rgba(0,0,0,0.16)';
      g.fillRect(x + 1, y + h - 2, w - 2, 1);
      x += w;
      col++;
    }
    y += h;
    row++;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBasketballCourtTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 640;
  const g = c.getContext('2d');

  // Outer brick-red / terracotta apron
  g.fillStyle = '#9c4c42';
  g.fillRect(0, 0, 1024, 640);

  // Subtle concrete grain
  g.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 600; i++) {
    g.fillRect((i * 73) % 1024, (i * 41) % 640, 3, 3);
  }

  // Inner light gray playing surface
  const mx = 110;
  const my = 86;
  const cw = 1024 - mx * 2;
  const ch = 640 - my * 2;
  g.fillStyle = '#cfd3d8';
  g.fillRect(mx, my, cw, ch);

  // Paint keys / lanes in brick-red
  const keyW = 152;
  const keyH = 148;
  const cy = 320;
  g.fillStyle = '#9c4c42';
  g.fillRect(mx, cy - keyH / 2, keyW, keyH);
  g.fillRect(mx + cw - keyW, cy - keyH / 2, keyW, keyH);

  // Center circle fill in brick-red
  g.beginPath();
  g.arc(512, cy, 52, 0, Math.PI * 2);
  g.fillStyle = '#9c4c42';
  g.fill();

  // Crisp white court lines
  g.strokeStyle = '#f2f4f7';
  g.lineWidth = 5;
  g.strokeRect(mx, my, cw, ch);

  // Half-court line & center circle
  g.beginPath();
  g.moveTo(512, my);
  g.lineTo(512, my + ch);
  g.stroke();

  g.beginPath();
  g.arc(512, cy, 52, 0, Math.PI * 2);
  g.stroke();

  // Key outlines & free throw circles
  g.strokeRect(mx, cy - keyH / 2, keyW, keyH);
  g.strokeRect(mx + cw - keyW, cy - keyH / 2, keyW, keyH);

  g.beginPath();
  g.arc(mx + keyW, cy, 48, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(mx + cw - keyW, cy, 48, 0, Math.PI * 2);
  g.stroke();

  // 3-point arcs
  g.beginPath();
  g.arc(mx + 44, cy, 185, -Math.PI * 0.42, Math.PI * 0.42);
  g.stroke();
  g.beginPath();
  g.arc(mx + cw - 44, cy, 185, Math.PI * 0.58, Math.PI * 1.42);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeNoEntrySignTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 170;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f3ee';
  g.fillRect(0, 0, 256, 170);
  g.strokeStyle = '#c62828';
  g.lineWidth = 8;
  g.strokeRect(8, 8, 240, 154);
  g.fillStyle = '#b71c1c';
  g.font = 'bold 56px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('NO', 128, 58);
  g.fillText('ENTRY', 128, 118);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNoParkingSignTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#f2f1ec';
  g.fillRect(0, 0, 128, 192);
  g.strokeStyle = '#b71c1c';
  g.lineWidth = 6;
  g.strokeRect(6, 6, 116, 180);
  g.fillStyle = '#b71c1c';
  g.font = 'bold 24px sans-serif';
  g.textAlign = 'center';
  g.fillText('NO', 64, 48);
  g.fillText('PARKING', 64, 82);
  g.fillText('ANY', 64, 122);
  g.fillText('TIME', 64, 154);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addDeciduousTree(group, getHeight, x, z, scale = 1.0, hueShift = 0) {
  const y = getHeight(x, z);
  const tree = new THREE.Group();
  tree.position.set(x, y, z);

  const trunkH = 3.2 * scale;
  const trunkR = 0.22 * scale;
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4c3e32', roughness: 0.92 });
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(trunkR * 0.65, trunkR * 1.15, trunkH + 1.4, 7),
    trunkMat
  );
  trunk.position.y = (trunkH - 1.4) / 2;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const greens = ['#3f782b', '#4d8a32', '#356a25', '#5a9439', '#457f2f'];
  const baseHex = greens[Math.abs(Math.round(hueShift)) % greens.length];
  const crownMat = new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.85 });
  const crownMat2 = new THREE.MeshStandardMaterial({
    color: greens[(Math.abs(Math.round(hueShift)) + 1) % greens.length],
    roughness: 0.86,
  });

  const lobes = [
    [0, trunkH + 1.5 * scale, 0, 2.2 * scale],
    [-1.1 * scale, trunkH + 1.0 * scale, 0.7 * scale, 1.65 * scale],
    [1.15 * scale, trunkH + 1.1 * scale, -0.5 * scale, 1.7 * scale],
    [0.3 * scale, trunkH + 2.4 * scale, 0.4 * scale, 1.55 * scale],
    [-0.5 * scale, trunkH + 0.9 * scale, -1.0 * scale, 1.5 * scale],
  ];
  lobes.forEach(([lx, ly, lz, r], i) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), i % 2 === 0 ? crownMat : crownMat2);
    m.position.set(lx, ly, lz);
    m.scale.set(1.05, 0.88, 1.0);
    m.castShadow = true;
    m.receiveShadow = true;
    tree.add(m);
  });

  group.add(tree);
}

function addPineTree(group, getHeight, x, z, height = 16) {
  const y = getHeight(x, z);
  const pine = new THREE.Group();
  pine.position.set(x, y, z);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#46382c', roughness: 0.93 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, height * 0.72 + 1.8, 7), trunkMat);
  trunk.position.y = (height * 0.72 - 1.8) / 2;
  trunk.castShadow = true;
  pine.add(trunk);

  const needleMat = new THREE.MeshStandardMaterial({ color: '#274c27', roughness: 0.88 });
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const r = (3.1 - t * 1.9) * (height / 16);
    const h = (4.2 - t * 1.0) * (height / 16);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), needleMat);
    cone.position.y = height * 0.32 + i * (height * 0.145);
    cone.rotation.y = i * 0.6;
    cone.castShadow = true;
    cone.receiveShadow = true;
    pine.add(cone);
  }
  group.add(pine);
}

function addShrubCluster(group, getHeight, x, z, radius = 1.4, height = 1.1, color = '#3c6e29') {
  const y = getHeight(x, z);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 1), mat);
  bush.position.set(x, y + height * 0.35 - 0.15, z);
  bush.scale.set(1.2, height / radius, 1.1);
  bush.castShadow = true;
  bush.receiveShadow = true;
  group.add(bush);
}

function addCurbRibbon(group, getHeight, pts, width, height, mat, yOffset = 0.0) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, z1] = pts[i];
    const [x2, z2] = pts[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) continue;
    const mx = (x1 + x2) * 0.5;
    const mz = (z1 + z2) * 0.5;
    const y1 = getHeight(x1, z1);
    const y2 = getHeight(x2, z2);
    const my = (y1 + y2) * 0.5;
    const slope = Math.atan2(y2 - y1, len);
    const yaw = Math.atan2(dx, dz);

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height + 0.45, len + 0.12), mat);
    mesh.position.set(mx, my + yOffset + height * 0.5 - 0.225, mz);
    mesh.rotation.order = 'YXZ';
    mesh.rotation.y = yaw;
    mesh.rotation.x = -slope;
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    group.add(mesh);
  }
}

function addStreetlight(group, ctx, x, z, height = 9.5, armYaw = 0, style = 'cobra', glowMats) {
  const { diffuserMat, warmHaloMat } = glowMats;
  const y = ctx.getHeight(x, z);
  const poleGroup = new THREE.Group();
  poleGroup.position.set(x, y, z);

  const isCobra = style === 'cobra';
  const poleMat = new THREE.MeshStandardMaterial({
    color: isCobra ? '#7e848a' : '#35373a',
    roughness: 0.48,
    metalness: 0.65,
  });

  // Concrete plinth base sunk 1.5m into slope
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 1.8, 8),
    new THREE.MeshStandardMaterial({ color: '#9a9b98', roughness: 0.88 })
  );
  plinth.position.y = -0.65;
  poleGroup.add(plinth);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(isCobra ? 0.08 : 0.065, isCobra ? 0.14 : 0.09, height, 8),
    poleMat
  );
  pole.position.y = height * 0.5;
  pole.castShadow = true;
  poleGroup.add(pole);

  const halo = new THREE.Mesh(new THREE.SphereGeometry(isCobra ? 1.05 : 0.72, 10, 8), warmHaloMat);
  halo.castShadow = false;
  halo.receiveShadow = false;
  if (isCobra) {
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.85), poleMat);
    head.position.set(Math.sin(armYaw) * 0.35, height + 0.02, Math.cos(armYaw) * 0.35);
    head.rotation.y = armYaw;
    poleGroup.add(head);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.62), diffuserMat);
    lens.position.set(Math.sin(armYaw) * 0.42, height - 0.08, Math.cos(armYaw) * 0.42);
    lens.rotation.y = armYaw;
    poleGroup.add(lens);
    halo.position.set(Math.sin(armYaw) * 0.42, height - 0.14, Math.cos(armYaw) * 0.42);
  } else {
    // Modern square bronze Cornell pedestrian lamp head
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.56), poleMat);
    cap.position.y = height + 0.08;
    poleGroup.add(cap);
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.36), diffuserMat);
    diffuser.position.y = height - 0.06;
    poleGroup.add(diffuser);
    halo.position.set(0, height - 0.06, 0);
  }

  poleGroup.add(halo);

  group.add(poleGroup);
  return poleGroup;
}

function addBasketballHoop(group, x, z, baseY, facingYaw) {
  const hoop = new THREE.Group();
  hoop.position.set(x, baseY, z);
  hoop.rotation.y = facingYaw;

  const metalMat = new THREE.MeshStandardMaterial({ color: '#2b2e33', roughness: 0.45, metalness: 0.7 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 4.4, 8), metalMat);
  post.position.set(0, 1.6, 0);
  post.castShadow = true;
  hoop.add(post);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 1.35, 8), metalMat);
  arm.position.set(0, 3.65, 0.55);
  arm.rotation.x = Math.PI * 0.38;
  hoop.add(arm);

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 1.05, 0.06),
    new THREE.MeshStandardMaterial({ color: '#eef2f5', roughness: 0.25, metalness: 0.1 })
  );
  board.position.set(0, 3.45, 1.05);
  board.castShadow = true;
  hoop.add(board);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.025, 8, 16),
    new THREE.MeshStandardMaterial({ color: '#d84a1b', roughness: 0.4, metalness: 0.5 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 3.05, 1.32);
  hoop.add(rim);

  const net = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.13, 0.42, 10, 1, true),
    new THREE.MeshStandardMaterial({ color: '#f5f5f5', roughness: 0.8, side: THREE.DoubleSide, wireframe: true })
  );
  net.position.set(0, 2.84, 1.32);
  hoop.add(net);

  group.add(hoop);
}

function addSedanCar(group, getHeight, x, z, yaw, bodyColor = '#b7bec6') {
  const halfTrack = 0.92;
  const halfBase = 1.35;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const fl = getHeight(x - halfTrack * cosY + halfBase * sinY, z + halfTrack * sinY + halfBase * cosY);
  const fr = getHeight(x + halfTrack * cosY + halfBase * sinY, z - halfTrack * sinY + halfBase * cosY);
  const rl = getHeight(x - halfTrack * cosY - halfBase * sinY, z + halfTrack * sinY - halfBase * cosY);
  const rr = getHeight(x + halfTrack * cosY - halfBase * sinY, z - halfTrack * sinY - halfBase * cosY);
  const car = new THREE.Group();
  car.position.set(x, (fl + fr + rl + rr) * 0.25 + 0.32, z);
  car.rotation.order = 'YXZ';
  car.rotation.y = yaw;
  car.rotation.x = -Math.atan((fl + fr - rl - rr) / (4 * halfBase));
  car.rotation.z = Math.atan((fr + rr - fl - rl) / (4 * halfTrack));

  const paintMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.32, metalness: 0.62 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#26313d', roughness: 0.15, metalness: 0.7 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1d1f22', roughness: 0.9 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.62, 4.4), paintMat);
  chassis.position.y = 0.56;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  car.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.54, 2.2), glassMat);
  cabin.position.set(0, 1.08, -0.15);
  cabin.castShadow = true;
  car.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 1.75), paintMat);
  roof.position.set(0, 1.37, -0.15);
  car.add(roof);

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-0.92, 1.35], [0.92, 1.35], [-0.92, -1.35], [0.92, -1.35]]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.32, wz);
    car.add(w);
  }

  // Taillights
  const tailMat = new THREE.MeshStandardMaterial({ color: '#c62828', emissive: '#7f0000', emissiveIntensity: 0.5 });
  for (const tx of [-0.66, 0.66]) {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.06), tailMat);
    tl.position.set(tx, 0.66, -2.21);
    car.add(tl);
  }

  group.add(car);
}

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_046';
  const { getHeight } = ctx;

  const bluestoneTex = makeBluestoneTexture();
  bluestoneTex.repeat.set(2.5, 2.5);
  const bluestoneMat = new THREE.MeshStandardMaterial({ map: bluestoneTex, roughness: 0.88, metalness: 0.04 });

  const bluestoneWallTex = makeBluestoneTexture();
  bluestoneWallTex.repeat.set(5.0, 0.8);
  const retainingWallMat = new THREE.MeshStandardMaterial({ map: bluestoneWallTex, roughness: 0.9 });

  const bronzeMat = new THREE.MeshStandardMaterial({ color: '#33363a', roughness: 0.42, metalness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#2c3d47',
    roughness: 0.18,
    metalness: 0.68,
  });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#cbc6bc', roughness: 0.86 });
  const graniteCurbMat = new THREE.MeshStandardMaterial({ color: '#a8a59e', roughness: 0.84 });
  const asphaltPathMat = new THREE.MeshStandardMaterial({ color: '#4c4f54', roughness: 0.92 });
  const boulderMat = new THREE.MeshStandardMaterial({ color: '#86847d', roughness: 0.92 });
  const diffuserMat = new THREE.MeshStandardMaterial({
    color: '#fff4d8',
    emissive: '#ffdf9e',
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffdca8,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lampMats = { diffuserMat, warmHaloMat };

  // =========================================================================
  // 1. NOYES COMMUNITY RECREATION CENTER — EAST & SE ARCHITECTURAL DETAILING
  //    (x ≈ -262.3, z ≈ 156..190 — within 11–40m of point 046)
  // =========================================================================
  const noyesSEBaseY = getHeight(-262.3, 187.5);
  const noyesMidBaseY = getHeight(-263.0, 170.0);

  // Iconic coursed Llenroc bluestone projecting SE wing pier (sv_000 & sv_300)
  const sePier = new THREE.Mesh(new THREE.BoxGeometry(2.6, 11.4, 7.2), bluestoneMat);
  sePier.position.set(-261.9, noyesSEBaseY + 3.4, 186.4);
  sePier.castShadow = true;
  sePier.receiveShadow = true;
  group.add(sePier);

  // Dark bronze coping cap on SE stone pier
  const sePierCap = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.28, 7.45), bronzeMat);
  sePierCap.position.set(-261.9, noyesSEBaseY + 9.15, 186.4);
  group.add(sePierCap);

  // Second projecting bluestone wing pier along east facade north of main entrance
  const nePier = new THREE.Mesh(new THREE.BoxGeometry(2.4, 10.6, 8.8), bluestoneMat);
  nePier.position.set(-262.9, noyesMidBaseY + 3.0, 166.5);
  nePier.rotation.y = 0.14;
  nePier.castShadow = true;
  nePier.receiveShadow = true;
  group.add(nePier);

  const nePierCap = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.28, 9.05), bronzeMat);
  nePierCap.position.set(-262.9, noyesMidBaseY + 8.35, 166.5);
  nePierCap.rotation.y = 0.14;
  group.add(nePierCap);

  // Recessed dark glass curtain wall & bronze mullions along SE/south facade
  const southGlass = new THREE.Mesh(new THREE.BoxGeometry(14.5, 9.2, 0.45), glassMat);
  southGlass.position.set(-271.2, noyesSEBaseY + 3.6, 190.45);
  group.add(southGlass);

  for (let i = 0; i <= 7; i++) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.16, 9.5, 0.62), bronzeMat);
    mullion.position.set(-278.4 + i * 2.05, noyesSEBaseY + 3.65, 190.5);
    group.add(mullion);
  }
  for (const hy of [3.2, 6.2, 8.2]) {
    const transom = new THREE.Mesh(new THREE.BoxGeometry(14.7, 0.16, 0.58), bronzeMat);
    transom.position.set(-271.2, noyesSEBaseY + hy, 190.5);
    group.add(transom);
  }

  // East recessed glazed entry bay between SE and NE stone piers
  const eastGlass = new THREE.Mesh(new THREE.BoxGeometry(0.45, 9.0, 10.2), glassMat);
  eastGlass.position.set(-262.05, noyesSEBaseY + 3.4, 177.8);
  group.add(eastGlass);

  // Entry overhang canopy in dark bronze steel
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 8.2), bronzeMat);
  canopy.position.set(-260.9, noyesSEBaseY + 3.8, 177.8);
  canopy.castShadow = true;
  group.add(canopy);

  // Upper clerestory glass monitor with cantilevered dark roof (distinctive silhouette in sv_000 & sv_300)
  const monitorGlass = new THREE.Mesh(new THREE.BoxGeometry(11.0, 2.3, 12.0), glassMat);
  monitorGlass.position.set(-269.0, noyesSEBaseY + 10.6, 182.5);
  group.add(monitorGlass);

  const monitorRoof = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.35, 13.6), bronzeMat);
  monitorRoof.position.set(-268.8, noyesSEBaseY + 11.9, 182.5);
  monitorRoof.rotation.z = -0.06;
  monitorRoof.castShadow = true;
  group.add(monitorRoof);

  // Concrete sidewalk & curb along west edge of Noyes service drive
  const noyesWalkPts = [
    [-258.4, 162.0],
    [-258.4, 172.0],
    [-258.3, 182.0],
    [-258.3, 192.0],
    [-258.4, 198.0],
  ];
  addCurbRibbon(group, getHeight, noyesWalkPts, 1.9, 0.14, concreteMat, 0.02);

  // Row of cylindrical concrete/steel bollards along Noyes east plaza edge
  for (let i = 0; i < 6; i++) {
    const bx = -259.1;
    const bz = 166.5 + i * 3.1;
    const by = getHeight(bx, bz);
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.35, 8), concreteMat);
    bollard.position.set(bx, by + 0.35, bz);
    bollard.castShadow = true;
    group.add(bollard);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.08, 8), bronzeMat);
    cap.position.set(bx, by + 1.03, bz);
    group.add(cap);
  }

  // Dark bronze square-head pedestrian lamp + white NO PARKING sign in front of SE pier (sv_000 & sv_300)
  const noyesLamp = addStreetlight(group, ctx, -259.3, 186.8, 4.3, 0, 'pedestrian', lampMats);
  const npSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.46, 0.04),
    new THREE.MeshStandardMaterial({ map: makeNoParkingSignTexture(), roughness: 0.6 })
  );
  npSign.position.set(0.08, 2.05, 0.12);
  npSign.rotation.y = 0.45;
  noyesLamp.add(npSign);

  // Foundation shrubs tucked along Noyes east & south walls
  for (const [sx, sz, r, h] of [
    [-260.4, 174.5, 1.2, 1.0],
    [-260.3, 179.0, 1.1, 0.9],
    [-264.0, 192.5, 1.6, 1.4],
    [-269.0, 193.0, 1.8, 1.5],
    [-274.5, 193.2, 1.7, 1.4],
  ]) {
    addShrubCluster(group, getHeight, sx, sz, r, h, '#3d742b');
  }

  // =========================================================================
  // 2. TRIANGULAR GRASS MEDIAN ISLAND, CURB NOSE, BOULDERS & "NO ENTRY" SIGN
  //    (between Noyes service drive R18 and Campus Rd west sidewalk R649)
  // =========================================================================
  const westSidewalkNorthPts = [
    [-241.0, 174.5],
    [-240.0, 180.5],
    [-241.0, 185.5],
    [-243.5, 190.2],
    [-246.8, 195.2],
    [-249.1, 198.9],
    [-250.6, 201.4],
  ];
  addCurbRibbon(group, getHeight, westSidewalkNorthPts, 2.1, 0.15, concreteMat, 0.02);

  const westSidewalkSouthPts = [
    [-255.6, 213.2],
    [-260.8, 225.2],
    [-265.2, 235.5],
  ];
  addCurbRibbon(group, getHeight, westSidewalkSouthPts, 2.1, 0.15, concreteMat, 0.02);

  // Concrete curb outlining the west/south tip of the median island
  const islandCurbPts = [
    [-251.8, 176.0],
    [-251.9, 184.0],
    [-251.9, 192.0],
    [-251.5, 198.5],
    [-250.6, 201.4],
    [-249.2, 199.4],
  ];
  addCurbRibbon(group, getHeight, islandCurbPts, 0.24, 0.18, graniteCurbMat, 0.03);

  // 3 natural gray Ithaca landscape boulders along the island west edge (sv_000 & sv_300)
  for (const [bx, bz, sx, sy, sz, rot] of [
    [-251.0, 199.6, 0.58, 0.40, 0.48, 0.4],
    [-250.7, 194.2, 0.52, 0.36, 0.44, 1.3],
    [-250.8, 189.8, 0.48, 0.34, 0.42, 2.1],
  ]) {
    const by = getHeight(bx, bz);
    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 0), boulderMat);
    boulder.position.set(bx, by + sy * 0.32, bz);
    boulder.scale.set(sx, sy, sz);
    boulder.rotation.set(0.2, rot, 0.15);
    boulder.castShadow = true;
    boulder.receiveShadow = true;
    group.add(boulder);
  }

  // White/red "NO ENTRY" sign on short wooden post at southern island nose (sv_000 & sv_300)
  {
    const sx = -251.25;
    const sz = 200.4;
    const sy = getHeight(sx, sz);
    const signGroup = new THREE.Group();
    signGroup.position.set(sx, sy, sz);
    signGroup.rotation.y = 0.55; // angled toward approaching Campus Rd / service drive

    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.35, 0.08),
      new THREE.MeshStandardMaterial({ color: '#8f7354', roughness: 0.9 })
    );
    post.position.set(0, 0.32, -0.055);
    post.castShadow = true;
    signGroup.add(post);

    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.46, 0.03),
      new THREE.MeshStandardMaterial({ map: makeNoEntrySignTexture(), roughness: 0.55 })
    );
    board.position.set(0, 0.92, 0.01);
    board.castShadow = true;
    signGroup.add(board);
    group.add(signGroup);
  }

  // Young/medium deciduous trees & ornamental grasses on the triangular median island (sv_000 & sv_300)
  for (const [tx, tz, sc, h] of [
    [-248.4, 190.2, 0.72, 1],
    [-246.2, 186.5, 0.85, 3],
    [-249.4, 182.8, 0.78, 0],
    [-245.4, 179.0, 0.88, 2],
    [-249.0, 174.5, 0.76, 4],
    [-244.5, 172.0, 0.82, 1],
  ]) {
    addDeciduousTree(group, getHeight, tx, tz, sc, h);
  }
  addShrubCluster(group, getHeight, -248.5, 192.5, 1.3, 0.75, '#4f8636');
  addShrubCluster(group, getHeight, -247.5, 188.5, 1.2, 0.7, '#457b30');

  // Streetlight on west side of Campus Rd north of island (sv_000 & sv_060)
  addStreetlight(group, ctx, -239.2, 176.2, 9.2, Math.PI * 0.65, 'cobra', lampMats);

  // =========================================================================
  // 3. EAST SIDE OF CAMPUS ROAD — GRANITE CURB, ASPHALT SIDEWALK, UPHILL PATH,
  //    TALL COBRA STREETLIGHT & DENSE WOODLAND SLOPE (sv_060, sv_120, sv_180)
  // =========================================================================
  const eastCurbPts = [
    [-227.6, 189.3],
    [-231.4, 192.7],
    [-234.8, 196.4],
    [-237.3, 200.0],
    [-239.6, 204.0],
    [-242.3, 209.0],
    [-245.5, 215.2],
    [-249.6, 224.2],
    [-254.0, 234.3],
  ];
  addCurbRibbon(group, getHeight, eastCurbPts, 0.24, 0.18, graniteCurbMat, 0.03);

  const eastWalkPts = eastCurbPts.map(([x, z]) => [x + 1.25, z + 0.55]);
  addCurbRibbon(group, getHeight, eastWalkPts, 2.2, 0.12, asphaltPathMat, 0.02);

  // Uphill asphalt footpath branching SSE from east sidewalk (sv_120 & sv_180)
  const uphillPathPts = [
    [-242.0, 209.5],
    [-239.8, 214.5],
    [-237.6, 220.2],
    [-235.5, 226.5],
    [-233.6, 233.0],
  ];
  addCurbRibbon(group, getHeight, uphillPathPts, 2.1, 0.12, asphaltPathMat, 0.02);

  // Tall galvanized streetlight pole on east grass verge (dead-center in sv_120, left in sv_180)
  addStreetlight(group, ctx, -239.6, 205.2, 9.6, -Math.PI * 0.65, 'cobra', lampMats);

  // Pedestrian light poles along uphill footpath (sv_120 & sv_180)
  addStreetlight(group, ctx, -236.2, 219.5, 4.4, 0, 'pedestrian', lampMats);
  addStreetlight(group, ctx, -233.0, 230.5, 4.4, 0, 'pedestrian', lampMats);

  // Dense lush woodland tree wall on the steep uphill slope east of Campus Rd
  // (x ∈ [-237, -216], z ∈ [190, 226] — within 40m of point 046)
  const eastWoods = [
    // Front canopy edge right behind east sidewalk
    [-230.5, 193.0, 1.25, 0],
    [-233.2, 196.2, 1.35, 2],
    [-235.6, 199.8, 1.28, 1],
    [-236.8, 204.2, 1.18, 4],
    [-237.2, 208.5, 1.22, 0],
    [-235.4, 212.8, 1.15, 3],
    // Mid-slope dense deciduous mass
    [-226.5, 194.5, 1.45, 2],
    [-229.0, 199.0, 1.50, 0],
    [-231.5, 203.5, 1.42, 4],
    [-232.2, 208.2, 1.38, 1],
    [-231.8, 213.5, 1.32, 2],
    [-230.5, 218.8, 1.25, 0],
    [-229.0, 224.2, 1.18, 3],
    // Upper-slope tall backdrop trees
    [-222.5, 198.0, 1.55, 1],
    [-224.5, 204.5, 1.60, 2],
    [-225.8, 211.0, 1.52, 0],
    [-225.2, 217.5, 1.45, 4],
    [-223.8, 224.0, 1.35, 1],
  ];
  for (const [tx, tz, sc, h] of eastWoods) {
    addDeciduousTree(group, getHeight, tx, tz, sc, h);
  }

  // Tall Eastern White Pines rising behind the deciduous canopy (sv_120 & sv_180 skyline)
  addPineTree(group, getHeight, -226.8, 206.5, 19.5);
  addPineTree(group, getHeight, -228.4, 214.0, 18.0);
  addPineTree(group, getHeight, -221.5, 210.5, 20.5);

  // Dense woodland understory shrubs along the base of the east woods
  for (const [sx, sz, r, h] of [
    [-232.2, 195.0, 1.8, 1.6],
    [-234.8, 198.5, 2.0, 1.8],
    [-236.5, 202.5, 1.9, 1.7],
    [-237.4, 206.8, 2.0, 1.8],
    [-236.0, 210.8, 1.7, 1.5],
    [-233.8, 215.5, 1.6, 1.4],
  ]) {
    addShrubCluster(group, getHeight, sx, sz, r, h, '#2f5e22');
  }

  // Young saplings on the sunny grassy slope south of the woods (sv_120 right & sv_180)
  addDeciduousTree(group, getHeight, -241.5, 223.5, 0.55, 3);
  addDeciduousTree(group, getHeight, -243.8, 229.5, 0.58, 1);

  // =========================================================================
  // 4. NOYES OUTDOOR BASKETBALL COURT, STONE RETAINING WALL & SHADE TREES
  //    (x ≈ -275.5, z ≈ 214.0 — clearly visible in sv_180, sv_240, sv_300)
  // =========================================================================
  {
    const cx = -277.5;
    const cz = 214.0;
    const courtYaw = 0.25; // aligned with Noyes / Campus Rd corridor
    const courtW = 24.5;
    const courtD = 15.0;
    const courtY = getHeight(cx, cz) + 0.18;

    const courtGroup = new THREE.Group();
    courtGroup.position.set(cx, courtY, cz);
    courtGroup.rotation.y = courtYaw;

    // Deep sunken concrete/stone foundation plinth (2.8m deep so nothing floats on slope)
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(courtW + 0.6, 2.8, courtD + 0.6),
      retainingWallMat
    );
    plinth.position.y = -1.42;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    courtGroup.add(plinth);

    // Painted brick-red & light-gray basketball court surface
    const courtSurf = new THREE.Mesh(
      new THREE.PlaneGeometry(courtW, courtD),
      new THREE.MeshStandardMaterial({
        map: makeBasketballCourtTexture(),
        roughness: 0.84,
      })
    );
    courtSurf.rotation.x = -Math.PI / 2;
    courtSurf.position.y = 0.02;
    courtSurf.receiveShadow = true;
    courtGroup.add(courtSurf);

    // Perimeter concrete curb around the court
    const curbH = 0.22;
    for (const [bx, bz, bw, bd] of [
      [0, -courtD / 2 - 0.18, courtW + 0.7, 0.36],
      [0, courtD / 2 + 0.18, courtW + 0.7, 0.36],
      [-courtW / 2 - 0.18, 0, 0.36, courtD],
      [courtW / 2 + 0.18, 0, 0.36, courtD],
    ]) {
      const cMesh = new THREE.Mesh(new THREE.BoxGeometry(bw, curbH, bd), concreteMat);
      cMesh.position.set(bx, curbH * 0.5, bz);
      cMesh.receiveShadow = true;
      courtGroup.add(cMesh);
    }

    // Two basketball hoops facing each other along the long axis
    addBasketballHoop(courtGroup, -courtW / 2 + 1.3, 0, 0, Math.PI / 2);
    addBasketballHoop(courtGroup, courtW / 2 - 1.3, 0, 0, -Math.PI / 2);

    // Low coursed Ithaca bluestone retaining wall on north/uphill edge (sv_240 & sv_300)
    const northWall = new THREE.Mesh(
      new THREE.BoxGeometry(courtW + 2.0, 2.6, 0.65),
      retainingWallMat
    );
    northWall.position.set(0, 0.15, -courtD / 2 - 0.75);
    northWall.castShadow = true;
    northWall.receiveShadow = true;
    courtGroup.add(northWall);

    const northCap = new THREE.Mesh(
      new THREE.BoxGeometry(courtW + 2.2, 0.16, 0.8),
      graniteCurbMat
    );
    northCap.position.set(0, 1.5, -courtD / 2 - 0.75);
    courtGroup.add(northCap);

    // Low concrete/stone seat bench along east/Campus Rd side of court (sv_180 & sv_240)
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.52, 6.2), graniteCurbMat);
    bench.position.set(courtW / 2 + 0.75, 0.26, 0);
    bench.castShadow = true;
    bench.receiveShadow = true;
    courtGroup.add(bench);

    group.add(courtGroup);
  }

  // Row of mature shade trees along the grassy verge between Campus Rd west sidewalk
  // and the basketball court (prominent in sv_180, sv_240, sv_300)
  for (const [tx, tz, sc, h] of [
    [-258.2, 209.5, 1.02, 1],
    [-261.2, 215.5, 1.08, 3],
    [-264.5, 222.0, 1.05, 0],
    [-268.2, 228.5, 1.12, 2],
    [-275.0, 231.5, 1.00, 4],
    // Trees on grassy bank between Noyes and basketball court (sv_240 & sv_300)
    [-266.2, 196.2, 1.10, 0],
    [-273.5, 195.8, 1.18, 2],
    [-282.0, 196.2, 1.12, 1],
  ]) {
    addDeciduousTree(group, getHeight, tx, tz, sc, h);
  }

  // =========================================================================
  // 5. CAMPUS ROAD TRAFFIC DETAIL (sv_000 & sv_060)
  // =========================================================================
  // Silver sedan heading uphill (NE) in the right lane of Campus Rd
  addSedanCar(group, getHeight, -232.3, 188.2, 2.28, '#c3cad1');

  // Smooth day / sunset / night fade for lamp lenses & additive halos
  if (Array.isArray(ctx?.animatables)) {
    ctx.animatables.push({
      update(_t, dt, state) {
        const isNight = Boolean(state?.isNight);
        const isSunset = !isNight && state?.timePreset === 'sunset';
        const blend = Math.min(1, (dt || 0.016) * 3.5);
        const haloTarget = isNight ? 0.22 : (isSunset ? 0.12 : 0);
        const glowTarget = isNight ? 1.85 : (isSunset ? 1.15 : 0.3);
        warmHaloMat.opacity += (haloTarget - warmHaloMat.opacity) * blend;
        warmHaloMat.visible = warmHaloMat.opacity > 0.003;
        diffuserMat.emissiveIntensity += (glowTarget - diffuserMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
