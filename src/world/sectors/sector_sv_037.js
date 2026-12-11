import * as THREE from 'three';

// Street View Point 037 — 208 Williams Street, Collegetown, Ithaca, NY
// GPS: 42.442326, -76.488241 | Simulator local coords: (x = -299.1, z = 631.6)
// Modeled from 6 panoramic Google Street View angles (0°, 60°, 120°, 180°, 240°, 300°).

export const BUILDING_OVERRIDES = {
  'Cascadilla Hall': {
    wallColor: '#7f7c73',
    trimColor: '#dcd5c5',
    roofColor: '#3d424a',
    roofStyle: 'mansard',
    hasDormers: true,
    stories: 5,
    windowStyle: 'brick_punched',
  },
  'Stewart Little Co-op': {
    wallColor: '#c8beaa',
    trimColor: '#f0ece2',
    roofColor: '#42464d',
    roofStyle: 'gable',
    hasDormers: true,
    hasPortico: true,
    stories: 3,
    windowStyle: 'brick_punched',
  },
};

function roadCenterZ(x) {
  // Williams Street centerline from (-258.4, 630.3) to (-339.8, 633.0)
  return 631.65 + (x + 299.1) * -0.03317;
}

function makeAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#474a4f';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const v = 58 + ((i * 37) % 30);
    g.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    g.fillRect((i * 53) % 256, (i * 97) % 256, 2, 2);
  }
  // Subtle wheel-track sheen & longitudinal patch lines
  g.fillStyle = 'rgba(28,30,34,0.16)';
  g.fillRect(0, 54, 256, 34);
  g.fillRect(0, 168, 256, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSidewalkTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#b9b8b2';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const v = 168 + ((i * 29) % 24);
    g.fillStyle = `rgb(${v},${v},${v - 3})`;
    g.fillRect((i * 71) % 256, (i * 43) % 256, 2, 2);
  }
  // Expansion joints every 64px along sidewalk
  g.strokeStyle = 'rgba(72,70,66,0.55)';
  g.lineWidth = 3;
  for (let x = 0; x <= 256; x += 64) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 256);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeClapboardTexture(baseHex, lineHex) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = baseHex;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = lineHex;
  for (let y = 0; y < 128; y += 8) {
    g.fillRect(0, y + 6, 128, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStoneFoundationTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#6f6e68';
  g.fillRect(0, 0, 256, 128);
  const tones = ['#85837c', '#76756e', '#939086', '#676660', '#8d8a80'];
  for (let row = 0; row < 8; row++) {
    let x = (row % 2) * -18;
    let idx = row * 7;
    while (x < 256) {
      const w = 26 + ((idx * 17) % 24);
      g.fillStyle = tones[idx % tones.length];
      g.fillRect(x + 1, row * 16 + 1, w - 2, 14);
      x += w;
      idx++;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLatticeTexture(bgHex = '#2a2d2d', barHex = '#6d706c') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bgHex;
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = barHex;
  g.lineWidth = 4;
  for (let i = -128; i <= 256; i += 16) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 128, 128);
    g.stroke();
    g.beginPath();
    g.moveTo(i + 128, 0);
    g.lineTo(i, 128);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeParkingSignTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#f2f1ec';
  g.fillRect(0, 0, 128, 192);
  g.strokeStyle = '#b31b1b';
  g.lineWidth = 8;
  g.strokeRect(8, 8, 112, 176);
  g.fillStyle = '#b31b1b';
  g.font = '700 28px sans-serif';
  g.textAlign = 'center';
  g.fillText('NO', 64, 58);
  g.fillText('PARKING', 64, 94);
  g.fillText('ANY', 64, 130);
  g.fillText('TIME', 64, 162);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildTerrainRibbon(getHeight, xStart, xEnd, segsX, zOffsetFn, width, yLift, mat) {
  const geo = new THREE.PlaneGeometry(xEnd - xStart, width, segsX, 2);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const xMid = (xStart + xEnd) * 0.5;
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i) + xMid;
    const localZ = pos.getZ(i);
    const wz = zOffsetFn(wx) + localZ;
    const wy = getHeight(wx, wz) + yLift;
    pos.setXYZ(i, wx, wy, wz);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function addOrganicTree(group, getHeight, x, z, scale = 1.0, trunkMat, leafMats, multiTrunk = false) {
  const y = getHeight(x, z);
  const tree = new THREE.Group();
  tree.position.set(x, y, z);

  const trunkH = 3.2 * scale;
  const mainTrunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.28 * scale, trunkH + 1.5, 7),
    trunkMat
  );
  mainTrunk.position.y = (trunkH - 1.5) * 0.5;
  mainTrunk.castShadow = true;
  tree.add(mainTrunk);

  if (multiTrunk) {
    const b1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.10 * scale, 0.17 * scale, 2.8 * scale, 6),
      trunkMat
    );
    b1.position.set(0.35 * scale, 2.3 * scale, 0.25 * scale);
    b1.rotation.set(0.28, 0, -0.34);
    tree.add(b1);

    const b2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09 * scale, 0.15 * scale, 2.6 * scale, 6),
      trunkMat
    );
    b2.position.set(-0.35 * scale, 2.2 * scale, -0.2 * scale);
    b2.rotation.set(-0.22, 0, 0.36);
    tree.add(b2);
  }

  const puffs = [
    [0, trunkH + 1.4 * scale, 0, 2.15 * scale],
    [-1.15 * scale, trunkH + 0.9 * scale, 0.65 * scale, 1.55 * scale],
    [1.15 * scale, trunkH + 1.0 * scale, -0.55 * scale, 1.65 * scale],
    [0.5 * scale, trunkH + 0.6 * scale, 1.15 * scale, 1.45 * scale],
    [-0.6 * scale, trunkH + 0.7 * scale, -1.0 * scale, 1.4 * scale],
    [0.15 * scale, trunkH + 2.35 * scale, 0.1 * scale, 1.55 * scale],
  ];
  puffs.forEach(([px, py, pz, r], idx) => {
    const m = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 1),
      leafMats[idx % leafMats.length]
    );
    m.position.set(px, py, pz);
    m.scale.set(1.12, 0.84, 1.06);
    m.castShadow = true;
    m.receiveShadow = true;
    tree.add(m);
  });

  group.add(tree);
}

function addShrubCluster(group, getHeight, x, z, radius = 0.75, count = 3, leafMats) {
  for (let i = 0; i < count; i++) {
    const angle = (i / Math.max(1, count)) * Math.PI * 2 + (x * 0.7);
    const ox = count === 1 ? 0 : Math.cos(angle) * radius * 0.52;
    const oz = count === 1 ? 0 : Math.sin(angle) * radius * 0.42;
    const sx = x + ox;
    const sz = z + oz;
    const sy = getHeight(sx, sz);
    const r = radius * (0.72 + ((i * 31) % 10) * 0.04);
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 1),
      leafMats[i % leafMats.length]
    );
    bush.position.set(sx, sy + r * 0.55 - 0.12, sz);
    bush.scale.set(1.18, 0.78, 1.12);
    bush.castShadow = true;
    bush.receiveShadow = true;
    group.add(bush);
  }
}

function addFacadeWindow(group, x, y, z, w, h, facingSign, trimMat, glassMat) {
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, h + 0.22, 0.10), trimMat);
  frame.position.set(x, y, z + facingSign * 0.04);
  group.add(frame);

  const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), glassMat);
  pane.position.set(x, y, z + facingSign * 0.08);
  group.add(pane);

  const mullion = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.06, 0.08), trimMat);
  mullion.position.set(x, y + 0.04, z + facingSign * 0.10);
  group.add(mullion);
}

function addPickupTruck(group, getHeight, x, z, yawRad) {
  const y = getHeight(x, z);
  const truck = new THREE.Group();
  truck.position.set(x, y + 0.05, z);
  truck.rotation.y = yawRad;

  // Tilt slightly to match driveway slope along local forward (-Z/+Z)
  const fwdX = Math.sin(yawRad);
  const fwdZ = Math.cos(yawRad);
  const yFront = getHeight(x + fwdX * 2.1, z + fwdZ * 2.1);
  const yBack = getHeight(x - fwdX * 2.1, z - fwdZ * 2.1);
  const pitch = Math.atan2(yFront - yBack, 4.2);
  truck.rotation.x = -pitch;

  const bodyMat = new THREE.MeshStandardMaterial({ color: '#1b1e23', roughness: 0.32, metalness: 0.55 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#d7dce2', roughness: 0.2, metalness: 0.88 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#273542', roughness: 0.15, metalness: 0.45 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#181818', roughness: 0.9 });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#eef4ff', emissive: '#b8ccff', emissiveIntensity: 0.25 });

  // Lower chassis / bed / hood
  const lower = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.85, 5.2), bodyMat);
  lower.position.set(0, 0.82, 0);
  lower.castShadow = true;
  truck.add(lower);

  // Cab
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.78, 2.05), bodyMat);
  cab.position.set(0, 1.58, 0.15);
  cab.castShadow = true;
  truck.add(cab);

  // Windshield & rear cab glass
  const wind = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 2.09), glassMat);
  wind.position.set(0, 1.60, 0.15);
  truck.add(wind);

  // Bold chrome front grille (GMC style from sv_0 / sv_300)
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.58, 0.10), chromeMat);
  grille.position.set(0, 0.92, 2.60);
  truck.add(grille);

  for (const sx of [-0.76, 0.76]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.08), lampMat);
    hl.position.set(sx, 0.98, 2.60);
    truck.add(hl);
  }

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const wx of [-0.98, 0.98]) {
    for (const wz of [-1.55, 1.55]) {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.position.set(wx, 0.42, wz);
      truck.add(wheel);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.30, 8), chromeMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(wx, 0.42, wz);
      truck.add(rim);
    }
  }

  group.add(truck);
}

export function buildSector(ctx) {
  const { getHeight, nightLights } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_037_williams_street';

  // Shared materials
  const asphaltMat = new THREE.MeshStandardMaterial({ map: makeAsphaltTexture(), roughness: 0.92 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: makeSidewalkTexture(), roughness: 0.88 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#aba9a1', roughness: 0.88 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#9c9b95', roughness: 0.9 });
  const mulchMat = new THREE.MeshStandardMaterial({ color: '#4c3828', roughness: 0.96 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: makeStoneFoundationTexture(), roughness: 0.92 });
  const darkRoofMat = new THREE.MeshStandardMaterial({ color: '#393d42', roughness: 0.84 });
  const creamTrimMat = new THREE.MeshStandardMaterial({ color: '#e6e3d8', roughness: 0.72 });
  const whiteTrimMat = new THREE.MeshStandardMaterial({ color: '#efeee8', roughness: 0.68 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#46413d', roughness: 0.85 });
  const weatheredWoodMat = new THREE.MeshStandardMaterial({ color: '#6b533b', roughness: 0.9 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#212327', roughness: 0.5, metalness: 0.65 });
  const wireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.75 });
  const metalPostMat = new THREE.MeshStandardMaterial({ color: '#8e9499', roughness: 0.45, metalness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#2b3844', roughness: 0.18, metalness: 0.35 });
  const darkDoorMat = new THREE.MeshStandardMaterial({ color: '#1c2026', roughness: 0.55 });
  const latticeDarkMat = new THREE.MeshStandardMaterial({ map: makeLatticeTexture('#232626', '#656965'), roughness: 0.85 });
  const latticeLightMat = new THREE.MeshStandardMaterial({ map: makeLatticeTexture('#5d615e', '#d9d7ce'), roughness: 0.82 });

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#554638', roughness: 0.94 });
  const leafMats = [
    new THREE.MeshStandardMaterial({ color: '#3b6b2f', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#4a7d37', roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: '#2f5825', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#588940', roughness: 0.84 }),
  ];
  const ivyMat = new THREE.MeshStandardMaterial({ color: '#2e5d24', roughness: 0.88 });
  const porchGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff6de',
    emissive: new THREE.Color('#ffd384'),
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });

  // =========================================================================
  // 1. WILLIAMS STREET ROADWAY, RAISED CURBS & BOTH SIDEWALKS (x: -335..-262)
  // =========================================================================
  const xMin = -335;
  const xMax = -262;
  const segsX = 36;

  // Weathered asphalt road deck
  group.add(buildTerrainRibbon(getHeight, xMin, xMax, segsX, roadCenterZ, 6.5, 0.08, asphaltMat));

  // North & South concrete sidewalks (width 1.65m)
  group.add(buildTerrainRibbon(getHeight, xMin, xMax, segsX, (x) => roadCenterZ(x) - 4.08, 1.65, 0.16, sidewalkMat));
  group.add(buildTerrainRibbon(getHeight, xMin, xMax, segsX, (x) => roadCenterZ(x) + 4.08, 1.65, 0.16, sidewalkMat));

  // Raised concrete curbs along both edges of Williams Street (sunk into slope)
  for (let x = xMin; x < xMax; x += 4.5) {
    const segLen = Math.min(4.6, xMax - x + 0.15);
    const xm = x + segLen * 0.5;
    for (const side of [-1, 1]) {
      const zm = roadCenterZ(xm) + side * 3.26;
      const y1 = getHeight(x, roadCenterZ(x) + side * 3.26);
      const y2 = getHeight(x + segLen, roadCenterZ(x + segLen) + side * 3.26);
      const ym = (y1 + y2) * 0.5;
      const slopeAngle = Math.atan2(y2 - y1, segLen);
      const curb = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.55, 0.22), curbMat);
      curb.position.set(xm, ym - 0.06, zm);
      curb.rotation.set(0, 0.033, slopeAngle);
      curb.receiveShadow = true;
      group.add(curb);
    }
  }

  // Concrete driveway aprons (north side west of 208 Williams St, south side east of 209 Williams St)
  group.add(buildTerrainRibbon(getHeight, -311.6, -307.2, 4, () => 624.8, 6.2, 0.14, concreteMat));
  group.add(buildTerrainRibbon(getHeight, -294.0, -291.8, 3, () => 640.0, 9.5, 0.13, concreteMat));

  // =========================================================================
  // 2. SOUTH SIDE HERO: 209 WILLIAMS ST (#245: x=[-303.9,-294.1], z=[639,650])
  //    Dark charcoal Victorian with full-width white porch, east stairs,
  //    lattice under-skirt, walkout basement, fire escape, & front shrubs.
  // =========================================================================
  {
    const xL = -303.9;
    const xR = -294.1;
    const xMid = (xL + xR) * 0.5; // -299.0
    const zFront = 639.0;
    const w = xR - xL; // 9.8m
    const baseY = getHeight(xMid, zFront);

    const charcoalMat = new THREE.MeshStandardMaterial({
      map: makeClapboardTexture('#4c504f', '#383b3a'),
      roughness: 0.86,
    });
    const mansardMat = new THREE.MeshStandardMaterial({
      map: makeClapboardTexture('#5a6065', '#42464b'),
      roughness: 0.84,
    });

    // Street-facing charcoal clapboard cladding over the generic brick facade
    const facadeH = 12.6;
    const facade = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, facadeH + 2.0, 0.16), charcoalMat);
    facade.position.set(xMid, baseY + facadeH * 0.5 - 1.0, zFront - 0.08);
    facade.receiveShadow = true;
    group.add(facade);

    // Upper mansard shingle band (3rd floor)
    const mansard = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 3.3, 0.35), mansardMat);
    mansard.position.set(xMid, baseY + 10.6, zFront - 0.14);
    group.add(mansard);

    // Covered raised front porch (z = 636.65..639.0, deck at baseY + 1.95)
    const porchDepth = 2.35;
    const porchZ = zFront - porchDepth * 0.5;
    const deckY = baseY + 1.95;
    const roofY = deckY + 2.85;

    // Walkout basement wall under porch (sunk 2.2m so nothing floats on slope)
    const bsmtH = 4.15;
    const bsmt = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, bsmtH, porchDepth - 0.2), charcoalMat);
    bsmt.position.set(xMid, deckY - bsmtH * 0.5, porchZ + 0.05);
    bsmt.receiveShadow = true;
    group.add(bsmt);

    // Wide white-framed basement window + basement door (as seen in sv_180 & sv_240)
    addFacadeWindow(group, -299.1, baseY + 0.92, zFront - porchDepth + 0.14, 2.25, 1.05, -1, creamTrimMat, glassMat);
    const bsmtDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.85, 0.10), creamTrimMat);
    bsmtDoorFrame.position.set(-301.4, baseY + 0.92, zFront - porchDepth + 0.12);
    group.add(bsmtDoorFrame);
    const bsmtDoor = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.72, 0.12), glassMat);
    bsmtDoor.position.set(-301.4, baseY + 0.92, zFront - porchDepth + 0.11);
    group.add(bsmtDoor);

    // Porch deck floor
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w + 0.15, 0.22, porchDepth + 0.15), creamTrimMat);
    deck.position.set(xMid, deckY, porchZ);
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    // 4 cream square porch columns along front edge
    const colXs = [-303.6, -300.6, -297.5, -294.4];
    colXs.forEach((cx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.85, 0.22), creamTrimMat);
      col.position.set(cx, deckY + 1.42, zFront - porchDepth + 0.08);
      col.castShadow = true;
      group.add(col);
    });

    // Porch roof fascia & shingled eave
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.34, porchDepth + 0.38), creamTrimMat);
    fascia.position.set(xMid, roofY, porchZ - 0.06);
    fascia.castShadow = true;
    group.add(fascia);
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, 0.24, porchDepth + 0.48), darkRoofMat);
    porchRoof.position.set(xMid, roofY + 0.22, porchZ - 0.08);
    porchRoof.rotation.x = -0.14;
    group.add(porchRoof);

    // Warm porch ceiling globe light
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), porchGlowMat);
    lamp.position.set(xMid, roofY - 0.22, porchZ);
    group.add(lamp);
    if (nightLights) nightLights.push(lamp);

    // Front porch cream railing (west half & center: x = -303.6..-297.3)
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.09, 0.10), creamTrimMat);
    railTop.position.set(-300.45, deckY + 0.92, zFront - porchDepth + 0.08);
    group.add(railTop);
    const railBot = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.08, 0.09), creamTrimMat);
    railBot.position.set(-300.45, deckY + 0.18, zFront - porchDepth + 0.08);
    group.add(railBot);
    for (let bx = -303.4; bx <= -297.4; bx += 0.35) {
      const bal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.06), creamTrimMat);
      bal.position.set(bx, deckY + 0.55, zFront - porchDepth + 0.08);
      group.add(bal);
    }

    // East-side angled porch entry stairs (x = -297.3 descending east to -294.4)
    const stairSteps = 8;
    const stairZ = zFront - porchDepth + 0.22;
    for (let s = 0; s < stairSteps; s++) {
      const t = s / (stairSteps - 1);
      const sx = -297.2 + t * 2.75;
      const sy = deckY - 0.12 - t * 1.85;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.10, 1.05), darkWoodMat);
      tread.position.set(sx, sy, stairZ);
      tread.castShadow = true;
      group.add(tread);
    }
    // Sloped cream stair handrail
    const railLen = Math.hypot(2.85, 1.88);
    const stairAngle = Math.atan2(-1.88, 2.85);
    const stairRail = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.10, 0.10), creamTrimMat);
    stairRail.position.set(-295.8, deckY - 0.15, zFront - porchDepth - 0.26);
    stairRail.rotation.z = stairAngle;
    group.add(stairRail);
    const stairStringer = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.18, 0.10), creamTrimMat);
    stairStringer.position.set(-295.8, deckY - 0.95, zFront - porchDepth - 0.26);
    stairStringer.rotation.z = stairAngle;
    group.add(stairStringer);

    // Dark lattice under-skirt beneath the stairs
    const latticeSkirt = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.45, 0.08), latticeDarkMat);
    latticeSkirt.position.set(-296.0, baseY + 0.65, zFront - porchDepth - 0.20);
    group.add(latticeSkirt);

    // Porch-level main door & twin cream-trimmed windows
    const frontDoor = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.15, 0.12), darkDoorMat);
    frontDoor.position.set(xMid, deckY + 1.12, zFront - 0.15);
    group.add(frontDoor);
    const doorTrim = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.30, 0.08), creamTrimMat);
    doorTrim.position.set(xMid, deckY + 1.15, zFront - 0.12);
    group.add(doorTrim);
    addFacadeWindow(group, -301.8, deckY + 1.25, zFront - 0.14, 1.65, 1.65, -1, creamTrimMat, glassMat);
    addFacadeWindow(group, -296.2, deckY + 1.25, zFront - 0.14, 1.65, 1.65, -1, creamTrimMat, glassMat);

    // 2nd-story windows & exterior black iron fire-escape staircase
    addFacadeWindow(group, -301.5, deckY + 4.85, zFront - 0.14, 1.5, 1.5, -1, creamTrimMat, glassMat);
    addFacadeWindow(group, -296.5, deckY + 4.85, zFront - 0.14, 1.5, 1.5, -1, creamTrimMat, glassMat);
    const fireEscape = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 0.72), ironMat);
    fireEscape.position.set(xMid + 0.2, roofY + 2.4, zFront - 0.65);
    fireEscape.rotation.z = 0.62;
    group.add(fireEscape);
    const balconyRail = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 0.92, 0.06), ironMat);
    balconyRail.position.set(xMid, roofY + 0.78, zFront - 1.15);
    group.add(balconyRail);

    // West-side narrow exterior wooden stairs + shed awning (between #245 & #244)
    const sideAwning = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 2.6), darkRoofMat);
    sideAwning.position.set(xL - 0.55, deckY + 0.75, zFront - 0.9);
    sideAwning.rotation.x = 0.45;
    group.add(sideAwning);
    for (let s = 0; s < 5; s++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.36), darkWoodMat);
      st.position.set(xL - 0.55, baseY + 0.25 + s * 0.34, zFront - 2.1 + s * 0.38);
      group.add(st);
    }

    // Continuous dark-green foundation shrubs right along the south sidewalk
    for (let sx = -303.5; sx <= -294.5; sx += 1.45) {
      addShrubCluster(group, getHeight, sx, zFront - porchDepth - 0.45, 0.62, 2, leafMats);
    }
  }

  // =========================================================================
  // 3. SOUTH-EAST HOUSE: 211 WILLIAMS ST (#246: x=[-291.9,-282.1], z=[639.7,650.9])
  //    Warm gray clapboard, rough stone basement, dark covered porch,
  //    low bluestone retaining curb, mulch bed, & mature east-side tree.
  // =========================================================================
  {
    const xL = -291.9;
    const xR = -282.1;
    const xMid = (xL + xR) * 0.5; // -287.0
    const zFront = 639.7;
    const w = xR - xL;
    const baseY = getHeight(xMid, zFront);

    const grayClapMat = new THREE.MeshStandardMaterial({
      map: makeClapboardTexture('#a3a095', '#827f75'),
      roughness: 0.85,
    });

    const facade = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 13.8, 0.16), grayClapMat);
    facade.position.set(xMid, baseY + 5.6, zFront - 0.08);
    group.add(facade);

    // Rough stone foundation under porch
    const porchD = 2.25;
    const porchZ = zFront - porchD * 0.5;
    const deckY = baseY + 1.85;
    const found = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 3.8, porchD - 0.1), stoneMat);
    found.position.set(xMid, deckY - 1.9, porchZ + 0.05);
    found.receiveShadow = true;
    group.add(found);

    // Dark brown/charcoal covered front porch
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.22, porchD + 0.1), darkWoodMat);
    deck.position.set(xMid, deckY, porchZ);
    group.add(deck);

    for (const cx of [-291.6, -288.6, -285.4, -282.4]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.75, 0.18), darkWoodMat);
      post.position.set(cx, deckY + 1.38, zFront - porchD + 0.08);
      post.castShadow = true;
      group.add(post);
    }

    const rail = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.82, 0.10), darkWoodMat);
    rail.position.set(xMid, deckY + 0.52, zFront - porchD + 0.08);
    group.add(rail);

    const pRoof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.28, porchD + 0.45), darkRoofMat);
    pRoof.position.set(xMid, deckY + 2.85, porchZ - 0.08);
    pRoof.rotation.x = -0.16;
    pRoof.castShadow = true;
    group.add(pRoof);

    // Low bluestone retaining curb & mulch planting bed along south sidewalk
    const retWall = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.65, 0.32), stoneMat);
    retWall.position.set(xMid, getHeight(xMid, zFront - porchD - 0.9) - 0.05, zFront - porchD - 0.9);
    group.add(retWall);
    group.add(buildTerrainRibbon(getHeight, xL, xR, 4, () => zFront - porchD - 0.45, 0.95, 0.14, mulchMat));
    for (let sx = xL + 1.0; sx <= xR - 1.0; sx += 2.2) {
      addShrubCluster(group, getHeight, sx, zFront - porchD - 0.48, 0.48, 2, leafMats);
    }

    // Mature leafy deciduous tree on the east edge (very visible in sv_60 & sv_120!)
    addOrganicTree(group, getHeight, -281.4, 636.6, 1.35, trunkMat, leafMats, true);
  }

  // =========================================================================
  // 4. SOUTH-WEST HOUSES: 207 WILLIAMS ST (#244) & 205 WILLIAMS ST (#698)
  //    Medium-gray gabled house with ivy-draped porch, wooden steps,
  //    & lush sidewalk garden (visible in sv_240 & sv_300).
  // =========================================================================
  {
    // #244: x=[-313.5, -306.0], z=[640.1, 651.3]
    const xL = -313.5;
    const xR = -306.0;
    const xMid = (xL + xR) * 0.5; // -309.75
    const zFront = 640.1;
    const w = xR - xL;
    const baseY = getHeight(xMid, zFront);

    const medGrayMat = new THREE.MeshStandardMaterial({
      map: makeClapboardTexture('#6c6e6b', '#525451'),
      roughness: 0.87,
    });
    const facade = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 13.8, 0.16), medGrayMat);
    facade.position.set(xMid, baseY + 5.6, zFront - 0.08);
    group.add(facade);

    const porchD = 2.3;
    const porchZ = zFront - porchD * 0.5;
    const deckY = baseY + 1.15;
    const baseWall = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 3.0, porchD - 0.1), darkWoodMat);
    baseWall.position.set(xMid, deckY - 1.5, porchZ + 0.05);
    group.add(baseWall);

    const pRoof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.25, porchD + 0.45), darkRoofMat);
    pRoof.position.set(xMid, deckY + 2.65, porchZ - 0.08);
    pRoof.rotation.x = -0.18;
    pRoof.castShadow = true;
    group.add(pRoof);

    for (const cx of [xL + 0.25, xMid, xR - 0.25]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.65, 0.16), darkWoodMat);
      post.position.set(cx, deckY + 1.32, zFront - porchD + 0.1);
      group.add(post);
    }

    // Lush climbing green ivy hugging the porch post, eave, and front clapboard wall
    const ivySpecs = [
      [xL + 0.35, deckY + 1.1, zFront - porchD + 0.15, 0.45, 1.2, 0.42],
      [xL + 0.85, deckY + 2.2, zFront - porchD + 0.12, 0.85, 0.65, 0.35],
      [xL + 1.65, deckY + 2.55, zFront - porchD + 0.08, 0.95, 0.45, 0.30],
      [xL + 1.15, deckY + 3.4, zFront - 0.18, 1.15, 0.95, 0.28],
      [xL + 2.15, deckY + 4.3, zFront - 0.18, 1.05, 0.85, 0.25],
    ];
    for (const [ix, iy, iz, sx, sy, sz] of ivySpecs) {
      const ivyPad = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 1), ivyMat);
      ivyPad.position.set(ix, iy, iz);
      ivyPad.scale.set(sx, sy, sz);
      group.add(ivyPad);
    }
    // Dense perennial garden overflowing along the south sidewalk
    for (let sx = xL + 0.5; sx <= xR - 0.5; sx += 1.35) {
      addShrubCluster(group, getHeight, sx, zFront - porchD - 0.45, 0.72, 3, leafMats);
    }

    // #698 (205 Williams St): x=[-325.0, -315.0], z=[639.2, 650.2]
    const w2 = 10.0;
    const x2Mid = -320.0;
    const z2Front = 639.2;
    const y2 = getHeight(x2Mid, z2Front);
    const lightGrayMat = new THREE.MeshStandardMaterial({
      map: makeClapboardTexture('#b5b6b0', '#969891'),
      roughness: 0.85,
    });
    const f2 = new THREE.Mesh(new THREE.BoxGeometry(w2 + 0.12, 13.8, 0.16), lightGrayMat);
    f2.position.set(x2Mid, y2 + 5.6, z2Front - 0.08);
    group.add(f2);
    const p2Roof = new THREE.Mesh(new THREE.BoxGeometry(w2 + 0.3, 0.24, 2.3), darkRoofMat);
    p2Roof.position.set(x2Mid, y2 + 3.85, z2Front - 1.1);
    p2Roof.rotation.x = -0.15;
    group.add(p2Roof);
    for (const cx of [-324.6, -321.5, -318.5, -315.4]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.7, 0.18), whiteTrimMat);
      col.position.set(cx, y2 + 2.45, z2Front - 2.0);
      group.add(col);
    }
    for (let sx = -324.2; sx <= -315.8; sx += 1.9) {
      addShrubCluster(group, getHeight, sx, z2Front - 2.35, 0.58, 2, leafMats);
    }
  }

  // =========================================================================
  // 5. NORTH SIDE HERO: 208 WILLIAMS ST (#250: x=[-306.7,-294.9], z=[611.5,624.2])
  //    Charcoal-gray Victorian, steep front stairs with white railings,
  //    mulch bed & dark-green hedge, arching street tree, weeping west tree,
  //    & black GMC pickup truck parked in west driveway!
  // =========================================================================
  {
    const xL = -306.7;
    const xR = -294.9;
    const xMid = (xL + xR) * 0.5; // -300.8
    const zFront = 624.2;
    const w = xR - xL; // 11.8m
    const baseY = getHeight(xMid, zFront);

    const grayHouseMat = new THREE.MeshStandardMaterial({
      map: makeClapboardTexture('#6c6f69', '#52554f'),
      roughness: 0.87,
    });

    // Street-facing gray clapboard cladding on south wall of #250
    const facade = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 14.0, 0.16), grayHouseMat);
    facade.position.set(xMid, baseY + 5.7, zFront + 0.08);
    facade.receiveShadow = true;
    group.add(facade);

    addFacadeWindow(group, -298.8, baseY + 2.6, zFront + 0.14, 1.5, 1.45, 1, whiteTrimMat, glassMat);
    addFacadeWindow(group, -298.8, baseY + 6.0, zFront + 0.14, 1.5, 1.45, 1, whiteTrimMat, glassMat);
    addFacadeWindow(group, -304.2, baseY + 6.0, zFront + 0.14, 1.4, 1.4, 1, whiteTrimMat, glassMat);

    // Steep concrete + wood front entry stairs on west side (x = -304.8, z = 624.2..626.95)
    const stairX = -304.8;
    const yBot = getHeight(stairX, 626.95) + 0.14;
    const yTop = getHeight(stairX, 624.2) + 1.80;
    const nSteps = 9;
    for (let s = 0; s < nSteps; s++) {
      const t = s / (nSteps - 1);
      const sz = 626.92 - t * 2.65;
      const sy = yBot + t * (yTop - yBot);
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(1.70, 0.22, 0.38),
        s < 4 ? concreteMat : darkWoodMat
      );
      step.position.set(stairX, sy, sz);
      step.castShadow = true;
      step.receiveShadow = true;
      group.add(step);
    }
    // Off-white open wooden stair railings (handrail + stringer + balusters) on both sides
    const stairRun = Math.hypot(2.65, yTop - yBot);
    const stairPitch = Math.atan2(yTop - yBot, 2.65);
    for (const sxOff of [-0.90, 0.90]) {
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, stairRun), creamTrimMat);
      topRail.position.set(stairX + sxOff, (yBot + yTop) * 0.5 + 0.85, 625.60);
      topRail.rotation.x = stairPitch;
      group.add(topRail);

      const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.22, stairRun), creamTrimMat);
      stringer.position.set(stairX + sxOff, (yBot + yTop) * 0.5 + 0.08, 625.60);
      stringer.rotation.x = stairPitch;
      group.add(stringer);

      for (let b = 0; b <= 6; b++) {
        const bt = b / 6;
        const bz = 626.92 - bt * 2.65;
        const by = yBot + bt * (yTop - yBot);
        const bal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.78, 0.06), creamTrimMat);
        bal.position.set(stairX + sxOff, by + 0.48, bz);
        group.add(bal);
      }
    }

    // Sloped brown mulch bed + lush dark-green foundation hedge along front
    group.add(buildTerrainRibbon(getHeight, -303.6, -295.4, 4, () => 625.8, 2.6, 0.15, mulchMat));
    for (let sx = -303.2; sx <= -296.8; sx += 1.25) {
      addShrubCluster(group, getHeight, sx, 626.25, 0.72, 2, leafMats);
    }

    // Concrete narrow walkway between #250 and #251 (x = -294.5)
    group.add(buildTerrainRibbon(getHeight, -295.1, -293.9, 2, () => 625.8, 3.2, 0.17, concreteMat));

    // Large weeping/flowering small tree overhanging west side of stairs
    addOrganicTree(group, getHeight, -306.6, 626.3, 0.92, trunkMat, leafMats, true);

    // Mature multi-trunk deciduous street tree arching over sidewalk & road (sv_0 / sv_60!)
    addOrganicTree(group, getHeight, -296.0, 626.0, 1.42, trunkMat, leafMats, true);

    // Black GMC pickup truck parked nose-out in west driveway (sv_0 / sv_300!)
    addPickupTruck(group, getHeight, -309.5, 624.8, 0.12);
  }

  // =========================================================================
  // 6. NORTH-EAST HOUSE: 210 WILLIAMS ST (#251: x=[-294.1,-285.2], z=[612.2,624.3])
  //    Light warm-gray clapboard, stone base, prominent white-trimmed covered
  //    front porch, sloped brown mulch yard with timber steps, & street sign.
  // =========================================================================
  {
    const xL = -294.1;
    const xR = -285.2;
    const xMid = (xL + xR) * 0.5; // -289.65
    const zFront = 624.3;
    const w = xR - xL; // 8.9m
    const baseY = getHeight(xMid, zFront);

    const lightClapMat = new THREE.MeshStandardMaterial({
      map: makeClapboardTexture('#b0b3ad', '#90948e'),
      roughness: 0.84,
    });

    const facade = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 14.0, 0.16), lightClapMat);
    facade.position.set(xMid, baseY + 5.7, zFront + 0.08);
    group.add(facade);

    // White-trimmed covered front porch on east 2/3 of house (x = -292.4..-285.3, z = 624.3..626.5)
    const pw = 7.1;
    const pxMid = -288.85;
    const porchD = 2.2;
    const porchZ = zFront + porchD * 0.5;
    const deckY = baseY + 1.35;

    // Lattice skirt + stone foundation beneath porch (sunk into slope)
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(pw, 2.8, porchD - 0.1), latticeLightMat);
    skirt.position.set(pxMid, deckY - 1.4, porchZ);
    group.add(skirt);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.15, 0.20, porchD + 0.15), whiteTrimMat);
    deck.position.set(pxMid, deckY, porchZ);
    group.add(deck);

    // Solid white paneled balustrade
    const balFront = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.92, 0.14), whiteTrimMat);
    balFront.position.set(pxMid, deckY + 0.52, zFront + porchD - 0.05);
    group.add(balFront);

    for (const cx of [-292.2, -288.85, -285.5]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.75, 0.24), whiteTrimMat);
      col.position.set(cx, deckY + 1.42, zFront + porchD - 0.06);
      col.castShadow = true;
      group.add(col);
    }

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.4, 0.36, porchD + 0.38), whiteTrimMat);
    cornice.position.set(pxMid, deckY + 2.85, porchZ + 0.06);
    cornice.castShadow = true;
    group.add(cornice);
    const pRoof = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.5, 0.22, porchD + 0.45), darkRoofMat);
    pRoof.position.set(pxMid, deckY + 3.08, porchZ + 0.06);
    pRoof.rotation.x = 0.14;
    group.add(pRoof);

    // Sloped brown mulch front yard + timber railroad-tie landscape steps on west edge
    group.add(buildTerrainRibbon(getHeight, xL + 0.2, xR, 4, () => 625.9, 2.5, 0.14, mulchMat));
    for (let t = 0; t < 4; t++) {
      const tz = 626.8 - t * 0.48;
      const ty = getHeight(-293.2, tz) + 0.18;
      const tie = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.18, 0.22), weatheredWoodMat);
      tie.position.set(-293.2, ty, tz);
      group.add(tie);
    }
    addShrubCluster(group, getHeight, -289.2, 626.5, 0.52, 2, leafMats);
    addShrubCluster(group, getHeight, -286.6, 626.5, 0.55, 2, leafMats);

    // Metal "NO PARKING ANY TIME" street sign at north curb (sv_60!)
    const signX = -285.4;
    const signZ = roadCenterZ(signX) - 3.38;
    const signY = getHeight(signX, signZ);
    const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.75, 6), metalPostMat);
    signPost.position.set(signX, signY + 1.15, signZ);
    group.add(signPost);
    const signPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.60, 0.03),
      new THREE.MeshStandardMaterial({ map: makeParkingSignTexture(), roughness: 0.45 })
    );
    signPlate.position.set(signX, signY + 2.25, signZ);
    signPlate.rotation.y = Math.PI * 0.48;
    group.add(signPlate);
  }

  // =========================================================================
  // 7. UPHILL & DOWNHILL ROADSIDE TREES & HEDGES (North Side)
  // =========================================================================
  // East uphill greenery between #251 and Highland Pl (sv_60 / sv_120)
  addOrganicTree(group, getHeight, -281.0, 625.2, 1.35, trunkMat, leafMats, false);
  addOrganicTree(group, getHeight, -274.0, 624.8, 1.50, trunkMat, leafMats, true);
  addShrubCluster(group, getHeight, -283.2, 626.1, 0.85, 3, leafMats);
  addShrubCluster(group, getHeight, -277.5, 625.8, 0.95, 3, leafMats);

  // West downhill greenery between #250 driveway & #260 (sv_300 / sv_240)
  addOrganicTree(group, getHeight, -317.8, 624.0, 1.55, trunkMat, leafMats, true);
  addOrganicTree(group, getHeight, -323.5, 625.6, 1.30, trunkMat, leafMats, false);
  addShrubCluster(group, getHeight, -315.5, 626.8, 0.78, 2, leafMats);

  // =========================================================================
  // 8. WOODEN UTILITY POLES, CROSSARMS & OVERHEAD POWER LINES
  //    Signature feature along Williams Street in sv_60, sv_120, sv_240, sv_300!
  // =========================================================================
  const poleCoords = [
    { x: -335.5, z: roadCenterZ(-335.5) - 3.45, hasTransformer: false },
    { x: -314.5, z: roadCenterZ(-314.5) - 3.45, hasTransformer: false }, // Prominent in sv_240 & sv_300
    { x: -269.0, z: roadCenterZ(-269.0) - 3.45, hasTransformer: true },  // Prominent in sv_60 & sv_120
  ];

  const poleTops = [];
  for (const p of poleCoords) {
    const py = getHeight(p.x, p.z);
    const poleH = 10.6;
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.21, poleH + 1.8, 8),
      weatheredWoodMat
    );
    pole.position.set(p.x, py + poleH * 0.5 - 0.9, p.z);
    pole.castShadow = true;
    group.add(pole);

    // Top wooden crossarm
    const armY = py + poleH - 0.65;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 2.35), weatheredWoodMat);
    arm.position.set(p.x, armY, p.z);
    group.add(arm);

    // Secondary lower communication crossarm
    const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.65), weatheredWoodMat);
    arm2.position.set(p.x, armY - 1.35, p.z);
    group.add(arm2);

    // Ceramic insulators
    for (const iz of [-0.95, 0, 0.95]) {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.14, 6), creamTrimMat);
      ins.position.set(p.x, armY + 0.14, p.z + iz);
      group.add(ins);
    }

    if (p.hasTransformer) {
      const xfmr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.95, 10), metalPostMat);
      xfmr.position.set(p.x + 0.35, armY - 1.85, p.z - 0.15);
      group.add(xfmr);
    }

    poleTops.push({ x: p.x, y: armY + 0.18, z: p.z });
  }

  // Catenary overhead power lines spanning between utility poles
  for (let i = 0; i < poleTops.length - 1; i++) {
    const a = poleTops[i];
    const b = poleTops[i + 1];
    for (const zOff of [-0.95, 0, 0.95]) {
      const p0 = new THREE.Vector3(a.x, a.y, a.z + zOff);
      const p2 = new THREE.Vector3(b.x, b.y, b.z + zOff);
      const mid = p0.clone().lerp(p2, 0.5);
      mid.y -= 0.72; // Natural wire sag
      const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.022, 4, false), wireMat);
      group.add(tube);
    }
    // Lower comms cable
    const c0 = new THREE.Vector3(a.x, a.y - 1.5, a.z);
    const c2 = new THREE.Vector3(b.x, b.y - 1.5, b.z);
    const cm = c0.clone().lerp(c2, 0.5);
    cm.y -= 0.85;
    group.add(new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(c0, cm, c2), 16, 0.028, 4, false),
      wireMat
    ));
  }

  return { group };
}
