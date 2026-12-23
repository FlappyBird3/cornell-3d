import * as THREE from 'three';

export const BUILDING_OVERRIDES = {
  'Phi Kappa Psi': {
    wallColor: '#826453',
    trimColor: '#e4dfd4',
    roofColor: '#484d54',
    roofStyle: 'gable',
    windowStyle: 'modern_curtain',
    stories: 3,
  },
  'William T Keeton House': {
    wallColor: '#835e4d',
    trimColor: '#c8c2b6',
    roofColor: '#565e68',
    roofStyle: 'gable',
    windowStyle: 'double_hung',
    stories: 5,
  },
  'Delta Tau Delta': {
    wallColor: '#8f4e3e',
    trimColor: '#dad4c6',
    roofColor: '#4a4e54',
    roofStyle: 'flat_parapet',
    windowStyle: 'brick_punched',
    stories: 3,
  },
};

function makeStreetSignTex(text) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#17663c';
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = '#f2f4f0';
  g.lineWidth = 7;
  g.strokeRect(8, 8, 496, 112);
  g.fillStyle = '#ffffff';
  g.font = 'bold 56px "Arial", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNoTrucksSignTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const g = c.getContext('2d');
  g.fillStyle = '#f3f4f2';
  g.fillRect(0, 0, 256, 320);
  g.strokeStyle = '#1e2022';
  g.lineWidth = 6;
  g.strokeRect(8, 8, 240, 304);

  // Truck silhouette in center
  g.fillStyle = '#1d1f22';
  g.fillRect(62, 102, 84, 52); // cargo box
  g.fillRect(148, 118, 42, 36); // cab
  g.fillStyle = '#f3f4f2';
  g.fillRect(158, 124, 24, 15); // window
  g.fillStyle = '#1d1f22';
  g.beginPath();
  g.arc(88, 160, 12, 0, Math.PI * 2);
  g.arc(170, 160, 12, 0, Math.PI * 2);
  g.fill();

  // Red prohibition circle and slash
  g.strokeStyle = '#c81e24';
  g.lineWidth = 18;
  g.beginPath();
  g.arc(128, 128, 84, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.moveTo(69, 69);
  g.lineTo(187, 187);
  g.stroke();

  // Sub-text
  g.fillStyle = '#1e2022';
  g.font = 'bold 24px "Arial", sans-serif';
  g.textAlign = 'center';
  g.fillText('NO THRU', 128, 258);
  g.fillText('TRUCKS', 128, 288);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCulvertGraffitiTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#8b8a85';
  g.fillRect(0, 0, 512, 160);
  // Weathered concrete mottling
  for (let i = 0; i < 160; i++) {
    const x = (i * 47) % 512;
    const y = (i * 29) % 160;
    g.fillStyle = i % 2 === 0 ? 'rgba(65,65,60,0.22)' : 'rgba(190,188,180,0.18)';
    g.fillRect(x, y, 22 + (i % 18), 10 + (i % 14));
  }
  // Street-art mural lettering matching Stewart Ave concrete culvert headwall
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const strokes = [
    { color: '#c4322b', pts: [[90, 120], [115, 48], [148, 118], [176, 52], [210, 116]] },
    { color: '#2b9c6e', pts: [[195, 118], [225, 46], [260, 112], [295, 50], [330, 116]] },
    { color: '#2b78b8', pts: [[135, 92], [240, 82], [355, 96]] },
    { color: '#d87f24', pts: [[330, 118], [358, 52], [395, 112], [425, 62]] },
  ];
  for (const s of strokes) {
    g.strokeStyle = '#1b1d20';
    g.lineWidth = 18;
    g.beginPath();
    s.pts.forEach(([x, y], idx) => (idx === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
    g.stroke();
    g.strokeStyle = s.color;
    g.lineWidth = 11;
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePlaqueTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#e7e4dc';
  g.fillRect(0, 0, 256, 160);
  g.strokeStyle = '#3b4b3f';
  g.lineWidth = 8;
  g.strokeRect(6, 6, 244, 148);
  g.fillStyle = '#253129';
  g.font = 'bold 20px "Georgia", serif';
  g.textAlign = 'center';
  g.fillText('ITHACA CITY', 128, 44);
  g.fillText('CEMETERY', 128, 68);
  g.fillStyle = '#4c544e';
  g.fillRect(42, 84, 172, 3);
  g.font = '13px "Arial", sans-serif';
  g.fillText('HISTORIC GROUNDS', 128, 112);
  g.fillText('EST. 1805', 128, 132);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeConcreteSidewalkTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c6c3ba';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(90,88,82,0.08)' : 'rgba(255,255,250,0.08)';
    g.fillRect((i * 37) % 256, (i * 53) % 256, 16, 16);
  }
  g.fillStyle = 'rgba(72,70,66,0.45)';
  g.fillRect(0, 0, 256, 4);
  g.fillRect(0, 128, 256, 3);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSector(ctx) {
  const { getHeight } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_004_dewitt_place';

  // Shared materials
  const galvSteelMat = new THREE.MeshStandardMaterial({ color: '#b4bcc2', roughness: 0.42, metalness: 0.72 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#272b30', roughness: 0.48, metalness: 0.65 });
  const woodPoleMat = new THREE.MeshStandardMaterial({ color: '#6b5744', roughness: 0.92 });
  const guyYellowMat = new THREE.MeshStandardMaterial({ color: '#e5c126', roughness: 0.5 });
  const wireMat = new THREE.MeshBasicMaterial({ color: '#1b1d20' });
  const concreteMat = new THREE.MeshStandardMaterial({ map: makeConcreteSidewalkTex(), roughness: 0.9 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#aba89f', roughness: 0.88 });
  const stoneWallMat = new THREE.MeshStandardMaterial({ color: '#837f75', roughness: 0.93 });
  const graniteLightMat = new THREE.MeshStandardMaterial({ color: '#b7b4ac', roughness: 0.82 });
  const graniteMidMat = new THREE.MeshStandardMaterial({ color: '#8d8b84', roughness: 0.86 });
  const graniteDarkMat = new THREE.MeshStandardMaterial({ color: '#5f6164', roughness: 0.78 });
  const barkMat = new THREE.MeshStandardMaterial({ color: '#4d3b2c', roughness: 0.94 });
  const pineBarkMat = new THREE.MeshStandardMaterial({ color: '#463529', roughness: 0.94 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4d8',
    emissive: new THREE.Color('#ffd382'),
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffcf78,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: '#427532', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#538a3a', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#39682c', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#649844', roughness: 0.85 }),
  ];
  const coniferMats = [
    new THREE.MeshStandardMaterial({ color: '#234a27', roughness: 0.9 }),
    new THREE.MeshStandardMaterial({ color: '#2b582e', roughness: 0.9 }),
  ];

  // Helper: build a continuous terrain-hugging ribbon/curb/sidewalk along 2D waypoints
  function addCurbOrSidewalk(points, width, height, sink, mat, yOffset = 0.05) {
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, z1] = points[i];
      const [x2, z2] = points[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.1) continue;
      const steps = Math.max(1, Math.ceil(len / 3.2));
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps;
        const t1 = (s + 1) / steps;
        const ax = x1 + dx * t0;
        const az = z1 + dz * t0;
        const bx = x1 + dx * t1;
        const bz = z1 + dz * t1;
        const mx = (ax + bx) * 0.5;
        const mz = (az + bz) * 0.5;
        const segLen = Math.hypot(bx - ax, bz - az) + 0.14;
        const ya = getHeight(ax, az);
        const yb = getHeight(bx, bz);
        const my = (ya + yb) * 0.5;
        const pitch = Math.atan2(yb - ya, Math.hypot(bx - ax, bz - az));
        const yaw = Math.atan2(bx - ax, bz - az);

        const totalH = height + sink;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, totalH, segLen), mat);
        mesh.position.set(mx, my + yOffset + height - totalH * 0.5, mz);
        mesh.rotation.order = 'YXZ';
        mesh.rotation.y = yaw;
        mesh.rotation.x = -pitch;
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        group.add(mesh);
      }
    }
  }

  // 1. SIDEWALKS & GRANITE CURBS (Stewart Ave west north/south of Dewitt mouth, Stewart Ave east, Dewitt Pl west)
  const westSidewalkNorthPts = [
    [-456.8, 224.0],
    [-453.8, 235.5],
    [-451.8, 243.5],
  ];
  addCurbOrSidewalk(westSidewalkNorthPts, 1.55, 0.16, 1.5, concreteMat, 0.04);

  const westSidewalkSouthPts = [
    [-445.2, 265.4],
    [-444.3, 269.0],
    [-441.5, 276.5],
    [-437.4, 285.5],
    [-433.6, 293.0],
  ];
  addCurbOrSidewalk(westSidewalkSouthPts, 1.55, 0.16, 1.5, concreteMat, 0.04);

  const eastSidewalkPts = [
    [-445.0, 222.0],
    [-441.4, 236.5],
    [-437.8, 251.0],
    [-435.5, 260.5],
    [-433.6, 268.5],
    [-430.5, 278.0],
    [-426.2, 287.5],
    [-422.8, 294.0],
  ];
  addCurbOrSidewalk(eastSidewalkPts, 1.45, 0.16, 1.5, concreteMat, 0.04);

  // Triangular fork island curb nose between Stewart Ave and Dewitt Place
  const islandCurbPts = [
    [-445.0, 265.2],
    [-446.6, 264.6],
    [-447.5, 266.2],
    [-448.1, 273.5],
    [-448.8, 283.5],
  ];
  addCurbOrSidewalk(islandCurbPts, 0.28, 0.22, 1.5, curbMat, 0.04);

  // Dewitt Place west curb (just inside the guardrail)
  const dewittWestCurbPts = [
    [-457.6, 236.0],
    [-455.8, 245.5],
    [-454.1, 253.5],
    [-453.8, 259.5],
    [-454.3, 266.0],
    [-455.1, 276.0],
    [-456.0, 286.5],
    [-456.8, 296.5],
  ];
  addCurbOrSidewalk(dewittWestCurbPts, 0.28, 0.20, 1.5, curbMat, 0.04);

  // 2. GALVANIZED W-BEAM STEEL GUARDRAIL ALONG WEST SIDE OF DEWITT PLACE (Cemetery Edge)
  const guardrailPts = [
    [-458.6, 235.5],
    [-456.7, 245.5],
    [-454.9, 253.6],
    [-454.6, 259.6],
    [-455.1, 266.0],
    [-455.9, 276.0],
    [-456.8, 286.5],
    [-457.6, 296.5],
  ];
  const postGeo = new THREE.BoxGeometry(0.11, 2.35, 0.14);
  for (let i = 0; i < guardrailPts.length - 1; i++) {
    const [x1, z1] = guardrailPts[i];
    const [x2, z2] = guardrailPts[i + 1];
    const segLen = Math.hypot(x2 - x1, z2 - z1);
    const nPosts = Math.max(1, Math.round(segLen / 2.4));
    const yaw = Math.atan2(x2 - x1, z2 - z1);

    for (let p = 0; p < nPosts; p++) {
      const t0 = p / nPosts;
      const t1 = (p + 1) / nPosts;
      const ax = x1 + (x2 - x1) * t0;
      const az = z1 + (z2 - z1) * t0;
      const bx = x1 + (x2 - x1) * t1;
      const bz = z1 + (z2 - z1) * t1;
      const ya = getHeight(ax, az);
      const yb = getHeight(bx, bz);

      // Post sunk 1.5m into slope
      const post = new THREE.Mesh(postGeo, galvSteelMat);
      post.position.set(ax, ya + 0.82 - 2.35 * 0.5, az);
      post.rotation.y = yaw;
      post.castShadow = true;
      group.add(post);

      // Corrugated W-beam rail span (upper + lower ridges)
      const mx = (ax + bx) * 0.5;
      const mz = (az + bz) * 0.5;
      const my = (ya + yb) * 0.5;
      const span = Math.hypot(bx - ax, bz - az) + 0.08;
      const pitch = Math.atan2(yb - ya, Math.hypot(bx - ax, bz - az));

      const railGroup = new THREE.Group();
      railGroup.position.set(mx, my + 0.68, mz);
      railGroup.rotation.order = 'YXZ';
      railGroup.rotation.y = yaw;
      railGroup.rotation.x = -pitch;

      const mainBeam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.31, span), galvSteelMat);
      mainBeam.position.x = 0.07;
      mainBeam.castShadow = true;
      railGroup.add(mainBeam);

      const topRidge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, span), galvSteelMat);
      topRidge.position.set(0.09, 0.11, 0);
      railGroup.add(topRidge);

      const botRidge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, span), galvSteelMat);
      botRidge.position.set(0.09, -0.11, 0);
      railGroup.add(botRidge);

      group.add(railGroup);
    }
  }

  // 3. INTERSECTION STREET SIGN (STEWART AVE / DEWITT PL) & NO-TRUCKS REGULATORY SIGN ON FORK ISLAND
  {
    const sx = -445.7;
    const sz = 268.2;
    const sy = getHeight(sx, sz);
    const signPole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.7, 8), galvSteelMat);
    signPole.position.set(sx, sy + 3.1 - 2.35, sz);
    signPole.castShadow = true;
    group.add(signPole);

    const stewartMat = new THREE.MeshStandardMaterial({ map: makeStreetSignTex('STEWART AVE'), roughness: 0.4 });
    const dewittMat = new THREE.MeshStandardMaterial({ map: makeStreetSignTex('DEWITT PL'), roughness: 0.4 });
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.03), stewartMat);
    blade1.position.set(sx, sy + 3.02, sz);
    blade1.rotation.y = 0.25;
    group.add(blade1);

    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.22, 0.03), dewittMat);
    blade2.position.set(sx, sy + 2.78, sz);
    blade2.rotation.y = 1.68;
    group.add(blade2);

    // No Trucks regulatory sign on west edge of fork island facing Dewitt Place
    const tx = -447.3;
    const tz = 269.6;
    const ty = getHeight(tx, tz);
    const tPole = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 4.1, 8), galvSteelMat);
    tPole.position.set(tx, ty + 2.45 - 2.05, tz);
    tPole.castShadow = true;
    group.add(tPole);

    const noTruckMat = new THREE.MeshStandardMaterial({ map: makeNoTrucksSignTex(), roughness: 0.42 });
    const backSignMat = new THREE.MeshStandardMaterial({ color: '#adb4ba', roughness: 0.5, metalness: 0.5 });
    const tBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.84, 0.03),
      [backSignMat, backSignMat, backSignMat, backSignMat, noTruckMat, backSignMat]
    );
    tBoard.position.set(tx, ty + 2.35, tz);
    tBoard.rotation.y = Math.PI + 0.12; // faces north toward approaching Dewitt Pl traffic
    tBoard.castShadow = true;
    group.add(tBoard);

    // Storm drain grate in Stewart Ave west gutter near fork
    const gx = -443.1;
    const gz = 269.2;
    const gy = getHeight(gx, gz);
    const grate = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.95), darkMetalMat);
    grate.position.set(gx, gy + 0.05, gz);
    grate.rotation.y = 0.26;
    group.add(grate);
  }

  // 4. WOODEN UTILITY POLES, COBRA-HEAD STREETLIGHT, YELLOW GUY-GUARDS & OVERHEAD POWER LINES
  const poleSpecs = [
    { x: -454.8, z: 227.5, h: 11.2, hasLamp: false, hasGuy: false },
    { x: -443.9, z: 271.5, h: 11.6, hasLamp: true, lampYaw: 1.35, hasGuy: true },
    { x: -435.8, z: 291.5, h: 11.2, hasLamp: false, hasGuy: false },
  ];
  const poleTops = [];

  for (const p of poleSpecs) {
    const py = getHeight(p.x, p.z);
    const totalH = p.h + 2.0; // sink 2.0m
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.21, totalH, 10), woodPoleMat);
    pole.position.set(p.x, py + p.h - totalH * 0.5, p.z);
    pole.castShadow = true;
    group.add(pole);

    // Wooden crossarm + insulators near top
    const crossarm = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.14), woodPoleMat);
    crossarm.position.set(p.x, py + p.h - 0.65, p.z);
    crossarm.rotation.y = 0.24;
    group.add(crossarm);

    for (const offset of [-0.85, 0, 0.85]) {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.16, 6), darkMetalMat);
      ins.position.set(p.x + Math.cos(0.24) * offset, py + p.h - 0.52, p.z - Math.sin(0.24) * offset);
      group.add(ins);
    }

    poleTops.push(new THREE.Vector3(p.x, py + p.h - 0.55, p.z));

    if (p.hasLamp) {
      // Curved galvanized mast arm extending over Stewart Ave
      const armGroup = new THREE.Group();
      armGroup.position.set(p.x, py + p.h - 2.4, p.z);
      armGroup.rotation.y = p.lampYaw;

      const armPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 3.6, 8), galvSteelMat);
      armPipe.rotation.z = Math.PI / 2 - 0.22;
      armPipe.position.set(1.65, 0.42, 0);
      armGroup.add(armPipe);

      const cobraHead = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.34), galvSteelMat);
      cobraHead.position.set(3.45, 0.78, 0);
      armGroup.add(cobraHead);

      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.22), lampGlowMat);
      bulb.position.set(3.48, 0.69, 0);
      armGroup.add(bulb);

      group.add(armGroup);

      const halo = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), warmHaloMat);
      halo.position.set(3.48, 0.58, 0);
      halo.scale.set(1.25, 0.72, 1.25);
      halo.castShadow = false;
      halo.receiveShadow = false;
      armGroup.add(halo);
    }

    if (p.hasGuy) {
      // Diagonal guy wire with bright yellow safety guy-guards anchored into fork island
      const gx = p.x - 2.3;
      const gz = p.z + 2.4;
      const gy = getHeight(gx, gz);
      const start = new THREE.Vector3(p.x, py + p.h - 2.6, p.z);
      const end = new THREE.Vector3(gx, gy - 0.4, gz);
      const dir = new THREE.Vector3().subVectors(end, start);
      const len = dir.length();
      const guyCable = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, len, 5), darkMetalMat);
      guyCable.position.copy(start).addScaledVector(dir, 0.5);
      guyCable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      group.add(guyCable);

      // Lower yellow plastic sleeve guard
      const guardLen = 2.6;
      const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, guardLen, 6), guyYellowMat);
      guard.position.copy(end).addScaledVector(dir.clone().normalize(), -guardLen * 0.5);
      guard.quaternion.copy(guyCable.quaternion);
      group.add(guard);
    }
  }

  // Overhead catenary power lines strung between the poles
  for (let i = 0; i < poleTops.length - 1; i++) {
    const a = poleTops[i];
    const b = poleTops[i + 1];
    for (const wireOff of [-0.75, 0, 0.75]) {
      const pts = [];
      for (let s = 0; s <= 12; s++) {
        const t = s / 12;
        const x = a.x + (b.x - a.x) * t + wireOff * 0.9;
        const z = a.z + (b.z - a.z) * t;
        const sag = Math.sin(t * Math.PI) * 1.15;
        const y = a.y + (b.y - a.y) * t - sag;
        pts.push(new THREE.Vector3(x, y, z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.024, 4, false), wireMat);
      group.add(tube);
    }
  }

  // 5. DUAL-HEAD PARKING METERS & MODERN BLACK POLE LAMP ON EAST SIDE OF STEWART AVE
  const meterPositions = [
    [-442.8, 229.0],
    [-440.6, 237.5],
    [-438.4, 246.0],
    [-436.3, 254.5],
    [-434.2, 263.0],
  ];
  for (const [mx, mz] of meterPositions) {
    const my = getHeight(mx, mz);
    const mPost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 2.7, 6), galvSteelMat);
    mPost.position.set(mx, my + 1.2 - 1.35, mz);
    mPost.castShadow = true;
    group.add(mPost);

    // Y-bracket + dual silver meter heads
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.34), galvSteelMat);
    bar.position.set(mx, my + 1.22, mz);
    bar.rotation.y = 0.24;
    group.add(bar);

    for (const dz of [-0.14, 0.14]) {
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.12), galvSteelMat);
      head.position.set(mx + Math.sin(0.24) * dz, my + 1.36, mz + Math.cos(0.24) * dz);
      head.rotation.y = 0.24;
      group.add(head);
    }
  }

  // Modern black rectangular-head campus lamp on east grassy bank below Phi Kappa Psi
  {
    const lx = -437.4;
    const lz = 238.5;
    const ly = getHeight(lx, lz);
    const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.095, 7.6, 8), darkMetalMat);
    lPole.position.set(lx, ly + 5.6 - 3.8, lz);
    lPole.castShadow = true;
    group.add(lPole);

    const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 0.11), darkMetalMat);
    lArm.position.set(lx - 0.42, ly + 5.55, lz);
    group.add(lArm);

    const lHead = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.28), darkMetalMat);
    lHead.position.set(lx - 0.85, ly + 5.54, lz);
    group.add(lHead);

    const lLens = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.2), lampGlowMat);
    lLens.position.set(lx - 0.85, ly + 5.47, lz);
    group.add(lLens);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), warmHaloMat);
    halo.position.set(lx - 0.85, ly + 5.38, lz);
    halo.castShadow = false;
    halo.receiveShadow = false;
    group.add(halo);
  }

  // 6. ICONIC CONCRETE CULVERT HEADWALL (WITH STREET-ART MURAL) & FIELDSTONE RETAINING WALL ON EAST STEWART AVE
  {
    const wx = -431.6;
    const wz = 269.4;
    const wy = getHeight(wx, wz);

    // Trapezoidal concrete abutment/headwall with sloped wing ends
    const wallShape = new THREE.Shape();
    wallShape.moveTo(-2.9, -1.6);
    wallShape.lineTo(2.9, -1.6);
    wallShape.lineTo(2.9, 0.25);
    wallShape.lineTo(1.75, 1.32);
    wallShape.lineTo(-1.75, 1.32);
    wallShape.lineTo(-2.9, 0.25);
    wallShape.closePath();

    const headwallGeo = new THREE.ExtrudeGeometry(wallShape, { depth: 0.65, bevelEnabled: false });
    headwallGeo.translate(0, 0, -0.325);
    const headwall = new THREE.Mesh(headwallGeo, curbMat);
    headwall.position.set(wx, wy, wz);
    headwall.rotation.y = -Math.PI / 2 + 0.30; // faces WSW toward Stewart Ave
    headwall.castShadow = true;
    headwall.receiveShadow = true;
    group.add(headwall);

    // Street-art mural panel on the road-facing concrete face
    const muralMat = new THREE.MeshStandardMaterial({ map: makeCulvertGraffitiTex(), roughness: 0.88 });
    const muralPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.12), muralMat);
    const faceAngle = -Math.PI / 2 + 0.30;
    muralPlane.position.set(
      wx - Math.cos(0.30) * 0.34,
      wy + 0.66,
      wz + Math.sin(0.30) * 0.34
    );
    muralPlane.rotation.y = faceAngle;
    group.add(muralPlane);

    // Low dry-laid Ithaca fieldstone retaining wall continuing south uphill along east edge of Stewart Ave
    const stoneWallPts = [
      [-429.2, 276.0],
      [-426.6, 282.5],
      [-423.8, 288.8],
      [-421.2, 294.5],
    ];
    addCurbOrSidewalk(stoneWallPts, 0.65, 1.15, 1.8, stoneWallMat, 0.0);
  }

  // 7. ITHACA CITY CEMETERY EDGE (HEADSTONES, MONUMENTS, BOX TOMBS & HISTORICAL PLAQUE WEST OF DEWITT PLACE)
  {
    const headstoneSpecs = [
      // [x, z, type, yaw, scale]  type: 0=tablet, 1=obelisk, 2=box_tomb, 3=wide_monument
      [-460.5, 244.5, 0, 1.4, 1.0],
      [-462.8, 241.0, 2, 1.35, 1.15],
      [-465.5, 247.5, 1, 1.5, 1.1],
      [-461.8, 250.5, 0, 1.45, 0.9],
      [-464.5, 253.8, 3, 1.4, 1.05],
      [-468.2, 244.0, 0, 1.3, 1.0],
      [-469.5, 250.2, 2, 1.45, 1.1],
      [-472.0, 255.0, 1, 1.5, 1.25],
      [-460.2, 258.5, 0, 1.55, 0.95],
      [-463.8, 261.2, 3, 1.5, 1.0],
      [-467.5, 264.5, 0, 1.45, 1.05],
      [-471.5, 260.5, 0, 1.4, 0.9],
      [-460.8, 266.8, 2, 1.55, 1.0],
      [-465.0, 269.5, 1, 1.5, 1.15],
      [-469.8, 271.8, 0, 1.48, 0.95],
      [-461.5, 274.2, 0, 1.6, 0.85],
      [-466.5, 276.8, 3, 1.52, 1.05],
      [-474.5, 267.5, 0, 1.4, 1.0],
      [-475.8, 248.5, 3, 1.35, 1.1],
      [-463.2, 236.2, 0, 1.3, 0.9],
      [-467.8, 237.8, 1, 1.35, 1.05],
      [-473.2, 241.5, 0, 1.4, 0.95],
    ];
    const gMats = [graniteLightMat, graniteMidMat, graniteDarkMat];

    headstoneSpecs.forEach(([hx, hz, type, yaw, sc], idx) => {
      const hy = getHeight(hx, hz);
      const mat = gMats[idx % gMats.length];
      const hg = new THREE.Group();
      hg.position.set(hx, hy, hz);
      hg.rotation.y = yaw;

      // Sunk plinth foundation so nothing floats on cemetery slope
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.95 * sc, 1.8, 0.55 * sc), graniteMidMat);
      plinth.position.y = 0.22 - 0.9;
      hg.add(plinth);

      if (type === 0) {
        // Upright rounded-top headstone tablet
        const slab = new THREE.Mesh(new THREE.BoxGeometry(0.76 * sc, 1.15 * sc, 0.22 * sc), mat);
        slab.position.y = 0.22 + 0.57 * sc;
        slab.castShadow = true;
        hg.add(slab);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.38 * sc, 0.38 * sc, 0.22 * sc, 10, 1, false, 0, Math.PI), mat);
        cap.rotation.x = Math.PI / 2;
        cap.rotation.z = Math.PI / 2;
        cap.position.y = 0.22 + 1.14 * sc;
        hg.add(cap);
      } else if (type === 1) {
        // Historic obelisk monument
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.78 * sc, 0.55 * sc, 0.78 * sc), mat);
        base.position.y = 0.22 + 0.27 * sc;
        hg.add(base);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * sc, 0.28 * sc, 1.95 * sc, 4), mat);
        shaft.rotation.y = Math.PI / 4;
        shaft.position.y = 0.22 + 0.55 * sc + 0.97 * sc;
        shaft.castShadow = true;
        hg.add(shaft);
      } else if (type === 2) {
        // Box tomb / sarcophagus
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.75 * sc, 0.78 * sc, 0.92 * sc), mat);
        box.position.y = 0.22 + 0.39 * sc;
        box.castShadow = true;
        hg.add(box);
        const lid = new THREE.Mesh(new THREE.BoxGeometry(1.92 * sc, 0.14 * sc, 1.06 * sc), graniteLightMat);
        lid.position.y = 0.22 + 0.84 * sc;
        hg.add(lid);
      } else {
        // Wide family monument
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.42 * sc, 0.98 * sc, 0.36 * sc), mat);
        body.position.y = 0.22 + 0.49 * sc;
        body.castShadow = true;
        hg.add(body);
      }
      group.add(hg);
    });

    // Small angled historical interpretive sign at north end of guardrail (visible in SV 0° & 300°)
    const px = -459.4;
    const pz = 235.2;
    const py = getHeight(px, pz);
    const pPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 6), darkMetalMat);
    pPost.position.set(px, py + 1.05 - 1.25, pz);
    group.add(pPost);
    const plaqueMat = new THREE.MeshStandardMaterial({ map: makePlaqueTex(), roughness: 0.45 });
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 0.05), plaqueMat);
    plaque.position.set(px, py + 1.12, pz);
    plaque.rotation.order = 'YXZ';
    plaque.rotation.y = 1.25;
    plaque.rotation.x = -0.58;
    group.add(plaque);
  }

  // 8. REALISTIC MULTI-CROWN DECIDUOUS TREES, CONIFERS & HILLSIDE UNDERSTORY
  function addDeciduousTree(x, z, scale = 1.0, seed = 1) {
    const y = getHeight(x, z);
    const tg = new THREE.Group();
    tg.position.set(x, y, z);

    const trunkH = (4.2 + (seed % 3) * 0.7) * scale;
    const trunkSink = 2.0;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * scale, 0.34 * scale, trunkH + trunkSink, 8),
      barkMat
    );
    trunk.position.y = trunkH * 0.5 - trunkSink * 0.5;
    trunk.castShadow = true;
    tg.add(trunk);

    // 2-3 main spreading limbs
    for (let b = 0; b < 3; b++) {
      const ang = (b * 2.1 + seed) % (Math.PI * 2);
      const limbLen = 2.4 * scale;
      const limb = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08 * scale, 0.14 * scale, limbLen, 6),
        barkMat
      );
      limb.position.set(Math.cos(ang) * 0.7 * scale, trunkH * 0.85, Math.sin(ang) * 0.7 * scale);
      limb.rotation.z = -Math.cos(ang) * 0.55;
      limb.rotation.x = Math.sin(ang) * 0.55;
      tg.add(limb);
    }

    // Irregular multi-lobe natural foliage crown
    const lobes = [
      [0, trunkH + 1.9 * scale, 0, 2.75 * scale],
      [1.7 * scale, trunkH + 1.2 * scale, 0.9 * scale, 2.15 * scale],
      [-1.6 * scale, trunkH + 1.3 * scale, -0.8 * scale, 2.25 * scale],
      [0.6 * scale, trunkH + 1.0 * scale, -1.6 * scale, 2.05 * scale],
      [-0.8 * scale, trunkH + 2.6 * scale, 1.1 * scale, 1.95 * scale],
    ];
    lobes.forEach(([lx, ly, lz, r], i) => {
      const mat = foliageMats[(seed + i) % foliageMats.length];
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
      puff.position.set(lx, ly, lz);
      puff.scale.set(1.12, 0.82, 1.06);
      puff.rotation.set(seed * 0.4 + i, i * 0.9, 0);
      puff.castShadow = true;
      puff.receiveShadow = true;
      tg.add(puff);
    });
    group.add(tg);
  }

  function addConiferTree(x, z, scale = 1.0, seed = 1) {
    const y = getHeight(x, z);
    const cg = new THREE.Group();
    cg.position.set(x, y, z);

    const trunkH = 3.0 * scale;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.30 * scale, trunkH + 2.0, 7), pineBarkMat);
    trunk.position.y = trunkH * 0.5 - 1.0;
    cg.add(trunk);

    const mat = coniferMats[seed % coniferMats.length];
    const tiers = 5;
    for (let t = 0; t < tiers; t++) {
      const frac = t / tiers;
      const r = (2.8 - frac * 1.9) * scale;
      const h = (3.4 - frac * 0.8) * scale;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), mat);
      cone.position.y = (2.8 + t * 2.05) * scale;
      cone.rotation.y = seed + t * 0.6;
      cone.castShadow = true;
      cone.receiveShadow = true;
      cg.add(cone);
    }
    group.add(cg);
  }

  function addShrubCluster(x, z, radius = 1.8, seed = 1) {
    const y = getHeight(x, z);
    for (let i = 0; i < 3; i++) {
      const ang = (i * 2.2 + seed) % (Math.PI * 2);
      const r = radius * (0.68 + (i % 2) * 0.22);
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 1),
        foliageMats[(seed + i) % foliageMats.length]
      );
      bush.position.set(
        x + Math.cos(ang) * radius * 0.42,
        y + r * 0.45 - 0.35,
        z + Math.sin(ang) * radius * 0.42
      );
      bush.scale.set(1.15, 0.72, 1.1);
      bush.castShadow = true;
      group.add(bush);
    }
  }

  // Signature lone spreading oak on the grassy lawn in front of Phi Kappa Psi (SV 0° & 60°)
  addDeciduousTree(-426.5, 246.5, 1.32, 3);

  // North lawn cluster of deciduous trees/shrubs along east Stewart Ave below Keeton/Phi Kappa Psi (SV 0° & 60°)
  addDeciduousTree(-433.5, 231.0, 1.15, 7);
  addDeciduousTree(-430.5, 224.0, 1.05, 11);
  addShrubCluster(-435.0, 234.5, 2.2, 5);

  // Dense wooded hillside behind concrete culvert headwall & stone wall on SE side of Stewart Ave (SV 60° & 120°)
  addDeciduousTree(-426.0, 261.5, 1.25, 2);
  addDeciduousTree(-422.0, 268.0, 1.38, 6);
  addDeciduousTree(-419.0, 275.5, 1.28, 9);
  addDeciduousTree(-417.0, 284.5, 1.22, 14);
  addConiferTree(-416.5, 264.0, 1.18, 1);
  addShrubCluster(-429.5, 263.5, 2.4, 3);
  addShrubCluster(-425.5, 273.0, 2.5, 8);
  addShrubCluster(-421.0, 281.5, 2.3, 12);

  // Fork island & wooded slope between Stewart Ave and Dewitt Place (SV 120° & 180°)
  addDeciduousTree(-444.2, 279.0, 1.12, 4);
  addDeciduousTree(-443.0, 288.0, 1.24, 10);
  addShrubCluster(-445.2, 274.5, 1.85, 6);
  addShrubCluster(-446.5, 284.0, 2.1, 13);

  // Tall mature deciduous trees right along the Dewitt Place west guardrail (SV 180°, 240°, 300°)
  addDeciduousTree(-457.5, 261.5, 1.36, 15);
  addDeciduousTree(-458.4, 269.0, 1.28, 19);
  addDeciduousTree(-459.5, 280.5, 1.32, 21);
  addDeciduousTree(-460.8, 241.5, 1.28, 23);
  addDeciduousTree(-463.5, 232.0, 1.18, 25);

  // Dense dark-green pine/spruce stand in Ithaca City Cemetery behind headstones (SV 0° & 300°)
  addConiferTree(-470.0, 246.5, 1.35, 0);
  addConiferTree(-474.5, 252.5, 1.42, 1);
  addConiferTree(-472.5, 239.0, 1.28, 0);
  addConiferTree(-478.0, 245.0, 1.38, 1);
  addConiferTree(-476.5, 259.5, 1.30, 0);
  addDeciduousTree(-468.5, 275.0, 1.22, 29);

  // 9. PARKED CARS ALONG EAST CURB OF STEWART AVE (SV 0°, 120°, 180°)
  function seatVehicle(vehicle, x, z, yaw, halfTrack, zFront, zRear) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const wheelY = (lx, lz) => getHeight(x + lx * cos + lz * sin, z - lx * sin + lz * cos);
    const fl = wheelY(-halfTrack, zFront);
    const fr = wheelY(halfTrack, zFront);
    const rl = wheelY(-halfTrack, zRear);
    const rr = wheelY(halfTrack, zRear);
    const pitchSlope = (fl + fr - rl - rr) / (2 * (zFront - zRear));
    const rollSlope = (fr + rr - fl - rl) / (4 * halfTrack);
    const originY = (fl + fr + rl + rr) / 4 - pitchSlope * (zFront + zRear) * 0.5;
    vehicle.position.set(x, originY, z);
    vehicle.rotation.order = 'YXZ';
    vehicle.rotation.set(-Math.atan(pitchSlope), yaw, Math.atan(rollSlope));
  }

  function addParkedCar(x, z, yaw, bodyHex) {
    const car = new THREE.Group();
    seatVehicle(car, x, z, yaw, 0.84, 1.28, -1.28);

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.34, metalness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#273544', roughness: 0.16, metalness: 0.55 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.9 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 4.25), bodyMat);
    chassis.position.y = 0.56;
    chassis.castShadow = true;
    car.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.54, 2.15), glassMat);
    cabin.position.set(0, 1.12, -0.15);
    cabin.castShadow = true;
    car.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 1.65), bodyMat);
    roof.position.set(0, 1.40, -0.18);
    car.add(roof);

    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [[-0.84, 1.28], [0.84, 1.28], [-0.84, -1.28], [0.84, -1.28]]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.32, wz);
      car.add(w);
    }
    group.add(car);
  }

  // Red & dark sedans parked north on east curb of Stewart Ave (SV 0°), silver sedan south on east curb (SV 120°/180°)
  addParkedCar(-444.3, 229.0, 0.24, '#b82824');
  addParkedCar(-445.9, 222.5, 0.24, '#2c3340');
  addParkedCar(-428.0, 282.5, 0.42, '#cfd4da');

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
        lampGlowMat.emissiveIntensity += (glowTarget - lampGlowMat.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
