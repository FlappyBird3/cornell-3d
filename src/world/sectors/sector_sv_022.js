import * as THREE from 'three';

export const BUILDING_OVERRIDES = {
  'Delta Tau Delta': {
    wallColor: '#8d4839',
    trimColor: '#e2dfd7',
    roofColor: '#4a3531',
    roofStyle: 'flat_parapet',
    windowStyle: 'brick_punched',
    stories: 3,
    hasDormers: false,
    hasPortico: false,
  },
  'Phi Kappa Psi': {
    wallColor: '#945040',
    trimColor: '#3a3633',
    roofColor: '#3e4249',
    roofStyle: 'gable',
    windowStyle: 'brick_punched',
    stories: 3,
    hasDormers: false,
    hasPortico: false,
  },
};

function makeYellowPedSignTex() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f2c12e';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#181818';
  g.lineWidth = 7;
  g.strokeRect(8, 8, 112, 112);
  g.fillStyle = '#181818';
  // Simple pedestrian silhouette
  g.beginPath();
  g.arc(64, 34, 9, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 8;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(64, 46);
  g.lineTo(62, 74);
  g.moveTo(62, 52);
  g.lineTo(46, 68);
  g.moveTo(64, 52);
  g.lineTo(80, 66);
  g.moveTo(62, 74);
  g.lineTo(48, 102);
  g.moveTo(62, 74);
  g.lineTo(78, 102);
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSector(ctx) {
  const { getHeight, makeSignTexture } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_022';

  // Shared materials
  const brickMat = new THREE.MeshStandardMaterial({ color: '#8d4839', roughness: 0.88 });
  const darkBrickMat = new THREE.MeshStandardMaterial({ color: '#783c30', roughness: 0.9 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#8f8a7e', roughness: 0.92 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#c8c5bc', roughness: 0.86 });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#bdbab0', roughness: 0.88 });
  const fasciaMat = new THREE.MeshStandardMaterial({ color: '#5b2e26', roughness: 0.55, metalness: 0.25 });
  const whiteTrimMat = new THREE.MeshStandardMaterial({ color: '#ebe8e0', roughness: 0.45, metalness: 0.15 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: '#2f3033', roughness: 0.48, metalness: 0.45 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#222428', roughness: 0.42, metalness: 0.72 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#6e8ea4',
    roughness: 0.14,
    metalness: 0.35,
    transparent: true,
    opacity: 0.76,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#7a5233', roughness: 0.82 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3b2d', roughness: 0.95 });
  const foliageDark = new THREE.MeshStandardMaterial({ color: '#2f5a27', roughness: 0.88 });
  const foliageMid = new THREE.MeshStandardMaterial({ color: '#3f7031', roughness: 0.86 });
  const foliageLight = new THREE.MeshStandardMaterial({ color: '#4e8339', roughness: 0.84 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: '#315726', roughness: 0.9 });
  const shrubMat2 = new THREE.MeshStandardMaterial({ color: '#3d692f', roughness: 0.88 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4d8',
    emissive: new THREE.Color('#ffcf78'),
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd28a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Helper: place box sunk into terrain by `sink` meters
  function addGroundedBox(w, h, d, x, z, rotY, mat, sink = 2.0, yOffset = 0) {
    const y = getHeight(x, z);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h + sink, d), mat);
    mesh.position.set(x, y + yOffset + (h - sink) * 0.5, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // Helper: realistic mature deciduous tree (red oak / maple) matching Street View canopy
  function addMatureTree(x, z, scale = 1.0, seed = 1) {
    const tGroup = new THREE.Group();
    const y = getHeight(x, z);
    tGroup.position.set(x, y - 0.6, z);

    const trunkH = 4.6 * scale;
    const trunkR = 0.28 * scale;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(trunkR * 0.65, trunkR * 1.35, trunkH, 8),
      trunkMat
    );
    trunk.position.y = trunkH * 0.5;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tGroup.add(trunk);

    // 2 forked upper branches
    for (let b = 0; b < 2; b++) {
      const ang = seed * 1.7 + b * 2.6;
      const br = new THREE.Mesh(
        new THREE.CylinderGeometry(trunkR * 0.35, trunkR * 0.58, 2.2 * scale, 6),
        trunkMat
      );
      br.position.set(Math.cos(ang) * 0.5 * scale, trunkH * 0.88, Math.sin(ang) * 0.5 * scale);
      br.rotation.z = Math.cos(ang) * 0.42;
      br.rotation.x = Math.sin(ang) * 0.42;
      tGroup.add(br);
    }

    // Multi-lobe organic leafy crown
    const lobes = [
      [0, trunkH + 2.3 * scale, 0, 3.1 * scale, foliageMid],
      [-1.7 * scale, trunkH + 1.5 * scale, 0.9 * scale, 2.2 * scale, foliageDark],
      [1.8 * scale, trunkH + 1.7 * scale, -0.8 * scale, 2.3 * scale, foliageLight],
      [0.4 * scale, trunkH + 1.3 * scale, 1.8 * scale, 2.1 * scale, foliageMid],
      [-0.6 * scale, trunkH + 1.4 * scale, -1.7 * scale, 2.0 * scale, foliageDark],
      [0.2 * scale, trunkH + 3.4 * scale, 0.2 * scale, 2.0 * scale, foliageLight],
    ];
    for (let i = 0; i < lobes.length; i++) {
      const [lx, ly, lz, r, mat] = lobes[i];
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
      const rot = seed * 0.7 + i * 1.1;
      puff.position.set(
        lx * Math.cos(rot) - lz * Math.sin(rot),
        ly,
        lx * Math.sin(rot) + lz * Math.cos(rot)
      );
      puff.scale.set(1.08, 0.78, 1.04);
      puff.castShadow = true;
      puff.receiveShadow = true;
      tGroup.add(puff);
    }
    group.add(tGroup);
  }

  // Helper: foundation shrub / hedge cluster
  function addShrubCluster(x, z, w, h, d, rotY = 0) {
    const y = getHeight(x, z);
    const sGroup = new THREE.Group();
    sGroup.position.set(x, y - 0.25, z);
    sGroup.rotation.y = rotY;
    const count = Math.max(2, Math.round(w / 1.15));
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : (i / (count - 1) - 0.5) * (w - 0.8);
      const r = 0.55 + (i % 2) * 0.14;
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r, 1),
        i % 2 === 0 ? shrubMat : shrubMat2
      );
      bush.position.set(t, h * 0.55, ((i % 3) - 1) * 0.12);
      bush.scale.set(1.05, h / (r * 1.55), Math.max(0.8, d / (r * 1.8)));
      bush.castShadow = true;
      bush.receiveShadow = true;
      sGroup.add(bush);
    }
    group.add(sGroup);
  }

  // Helper: Cornell campus acorn street lamp
  function addStreetLamp(x, z, _withLight = false) {
    const y = getHeight(x, z);
    const lGroup = new THREE.Group();
    lGroup.position.set(x, y - 0.5, z);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.9, 8), ironMat);
    base.position.y = 0.45;
    lGroup.add(base);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.1, 4.1, 8), ironMat);
    pole.position.y = 2.6;
    pole.castShadow = true;
    lGroup.add(pole);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.1, 0.18, 8), ironMat);
    collar.position.y = 4.65;
    lGroup.add(collar);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), lampGlowMat);
    globe.scale.set(1, 1.25, 1);
    globe.position.y = 4.95;
    lGroup.add(globe);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.18, 8), ironMat);
    cap.position.y = 5.26;
    lGroup.add(cap);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), warmHaloMat);
    halo.position.y = 4.95;
    halo.castShadow = false;
    halo.receiveShadow = false;
    lGroup.add(halo);
    group.add(lGroup);
  }

  // Seat a vehicle on the DEM plane under its four wheels; `lift` is the paving height above grade
  function seatVehicle(vehicle, x, z, yaw, halfTrack, halfBase, lift) {
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const wheelY = (lx, lz) => getHeight(x + lx * cos + lz * sin, z - lx * sin + lz * cos);
    const fl = wheelY(-halfTrack, halfBase);
    const fr = wheelY(halfTrack, halfBase);
    const rl = wheelY(-halfTrack, -halfBase);
    const rr = wheelY(halfTrack, -halfBase);
    vehicle.position.set(x, (fl + fr + rl + rr) / 4 + lift, z);
    vehicle.rotation.order = 'YXZ';
    vehicle.rotation.set(
      -Math.atan((fl + fr - rl - rr) / (4 * halfBase)),
      yaw,
      Math.atan((fr + rr - fl - rl) / (4 * halfTrack))
    );
  }

  // Helper: parked car (compact sedan / SUV)
  function addParkedCar(x, z, rotY, colorHex, isSuv = false) {
    const cGroup = new THREE.Group();
    seatVehicle(cGroup, x, z, rotY, 0.88, 1.32, 0.04);

    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.34, metalness: 0.45 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.9 });
    const winMat = new THREE.MeshStandardMaterial({ color: '#263442', roughness: 0.15, metalness: 0.5 });

    const bodyH = isSuv ? 0.72 : 0.58;
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.86, bodyH, 4.35), bodyMat);
    body.position.y = 0.34 + bodyH * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    cGroup.add(body);

    const cabinLen = isSuv ? 2.65 : 2.15;
    const cabinH = isSuv ? 0.62 : 0.52;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.64, cabinH, cabinLen), winMat);
    cabin.position.set(0, 0.34 + bodyH + cabinH * 0.48, isSuv ? -0.15 : -0.18);
    cabin.castShadow = true;
    cGroup.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.08, cabinLen - 0.12), bodyMat);
    roof.position.set(0, 0.34 + bodyH + cabinH * 0.96, isSuv ? -0.15 : -0.18);
    cGroup.add(roof);

    for (const wx of [-0.88, 0.88]) {
      for (const wz of [-1.32, 1.32]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 10), tireMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.33, wz);
        cGroup.add(wheel);
      }
    }
    group.add(cGroup);
  }

  // =========================================================================
  // 1. DELTA TAU DELTA (104 Mary Ann Wood Dr) — Mid-Century Modern Massing
  //    Footprint center (-364.03, 286.58), rotY = +0.2932 rad
  //    Width (local X) = 20.06m, Depth (local Z) = 41.9m
  //    North wall at localZ = -20.95 (faces driveway at (-369.4, 260.4))
  // =========================================================================
  {
    const cx = -364.03;
    const cz = 286.58;
    const rotY = 0.2932;
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const toWorld = (lx, lz) => [
      cx + lx * cosR + lz * sinR,
      cz - lx * sinR + lz * cosR,
    ];

    // Terrain height reference along north and east faces
    const [nx, nz] = toWorld(0, -21.0);
    const northY = getHeight(nx, nz);

    // 1a. Grounded concrete/stone foundation plinth along north & east walls (fixes slope gaps)
    {
      const [fx, fz] = toWorld(0, -21.05);
      addGroundedBox(20.5, 1.35, 0.75, fx, fz, rotY, stoneMat, 2.4);

      // East wall northern half (within 40m of point 022)
      const [ex, ez] = toWorld(10.15, -10.5);
      addGroundedBox(0.75, 1.45, 22.0, ex, ez, rotY, stoneMat, 2.4);

      // West wall northern stub
      const [wx, wz] = toWorld(-10.15, -15.5);
      addGroundedBox(0.75, 1.45, 12.0, wx, wz, rotY, stoneMat, 2.4);
    }

    // 1b. Mid-century cantilevered flat entry canopy + steel posts + steps at North Entrance
    {
      const [ex, ez] = toWorld(0.4, -22.35);
      const ey = getHeight(ex, ez);
      const entryGroup = new THREE.Group();
      entryGroup.position.set(ex, ey, ez);
      entryGroup.rotation.y = rotY;

      // Sunk concrete entry stoop / landing
      const stoop = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.4, 2.9), concreteMat);
      stoop.position.set(0, -0.75, 0.2);
      stoop.castShadow = true;
      stoop.receiveShadow = true;
      entryGroup.add(stoop);

      // 3 wide concrete steps leading down toward driveway
      for (let s = 0; s < 3; s++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 0.42), curbMat);
        step.position.set(0, 0.36 - s * 0.16, -1.32 - s * 0.38);
        step.receiveShadow = true;
        entryGroup.add(step);
      }

      // Iron handrails flanking entry steps
      for (const side of [-2.1, 2.1]) {
        const postTop = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 6), ironMat);
        postTop.position.set(side, 0.92, -1.15);
        entryGroup.add(postTop);
        const postBot = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 6), ironMat);
        postBot.position.set(side, 0.56, -2.2);
        entryGroup.add(postBot);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.25), ironMat);
        rail.position.set(side, 1.22, -1.68);
        rail.rotation.x = -0.32;
        entryGroup.add(rail);
      }

      // Recessed glazed double entry doors & white mid-century aluminum surround
      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.1, 0.28), whiteTrimMat);
      frame.position.set(0, 2.0, 1.28);
      entryGroup.add(frame);
      const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(3.3, 2.65, 0.32), glassMat);
      doorGlass.position.set(0, 1.95, 1.26);
      entryGroup.add(doorGlass);
      for (const mx of [-0.85, 0, 0.85]) {
        const mull = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.7, 0.36), whiteTrimMat);
        mull.position.set(mx, 1.95, 1.26);
        entryGroup.add(mull);
      }

      // Flat cantilevered mid-century roof canopy with dark burgundy-brown fascia
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.32, 3.2), fasciaMat);
      canopy.position.set(0, 3.65, 0.05);
      canopy.castShadow = true;
      canopy.receiveShadow = true;
      entryGroup.add(canopy);
      const soffit = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.08, 2.9), whiteTrimMat);
      soffit.position.set(0, 3.47, 0.05);
      entryGroup.add(soffit);

      // Slim steel support columns
      for (const sx of [-2.85, 2.85]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.4, 0.14), darkTrimMat);
        col.position.set(sx, 1.85, -1.25);
        col.castShadow = true;
        entryGroup.add(col);
      }

      // Warm recessed entry ceiling light
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 8), lampGlowMat);
      bulb.position.set(0, 3.42, 0.2);
      entryGroup.add(bulb);
      const entryHalo = new THREE.Mesh(new THREE.SphereGeometry(1.55, 12, 8), warmHaloMat);
      entryHalo.position.set(0, 3.15, 0.2);
      entryHalo.scale.set(1.25, 0.65, 1.0);
      entryHalo.castShadow = false;
      entryHalo.receiveShadow = false;
      entryGroup.add(entryHalo);

      group.add(entryGroup);
    }

    // 1c. Mid-century white-mullioned ribbon clerestory windows & vertical glazed stairwell bay
    //     (distinctive feature seen in Street View real_0.png and real_300.png!)
    {
      const [bx, bz] = toWorld(0, -20.98);
      const facadeGroup = new THREE.Group();
      facadeGroup.position.set(bx, northY, bz);
      facadeGroup.rotation.y = rotY;

      // Vertical stairwell glass bay on left (east) side of north facade
      const stairFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 10.6, 0.26), whiteTrimMat);
      stairFrame.position.set(6.2, 5.9, -0.05);
      facadeGroup.add(stairFrame);
      const stairGlass = new THREE.Mesh(new THREE.BoxGeometry(2.25, 10.2, 0.30), glassMat);
      stairGlass.position.set(6.2, 5.9, -0.06);
      facadeGroup.add(stairGlass);
      for (let m = 0; m < 4; m++) {
        const transom = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.12, 0.34), whiteTrimMat);
        transom.position.set(6.2, 2.1 + m * 2.5, -0.06);
        facadeGroup.add(transom);
      }

      // Horizontal white-mullioned ribbon window bands across upper floors (west side of north facade)
      for (const wy of [4.6, 8.2]) {
        const bandFrame = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.65, 0.22), whiteTrimMat);
        bandFrame.position.set(-5.2, wy, -0.04);
        facadeGroup.add(bandFrame);
        const bandGlass = new THREE.Mesh(new THREE.BoxGeometry(6.9, 1.38, 0.26), glassMat);
        bandGlass.position.set(-5.2, wy, -0.05);
        facadeGroup.add(bandGlass);
        for (let i = -2; i <= 2; i++) {
          const mull = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.5, 0.29), whiteTrimMat);
          mull.position.set(-5.2 + i * 1.35, wy, -0.05);
          facadeGroup.add(mull);
        }
      }

      // Dark burgundy-brown metal roofline fascia overhang along north face
      const northFascia = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.48, 0.65), fasciaMat);
      northFascia.position.set(0, 12.45, -0.22);
      northFascia.castShadow = true;
      facadeGroup.add(northFascia);

      group.add(facadeGroup);
    }

    // 1d. East facade roofline fascia & upper ribbon window accent (visible from 60° & 120°)
    {
      const [ex, ez] = toWorld(10.05, -10.5);
      const ey = getHeight(ex, ez);
      const eastGroup = new THREE.Group();
      eastGroup.position.set(ex, ey, ez);
      eastGroup.rotation.y = rotY;

      const eastFascia = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.48, 22.0), fasciaMat);
      eastFascia.position.set(0.2, 12.45, 0);
      eastGroup.add(eastFascia);

      for (const wz of [-6.0, 2.5]) {
        const bandFrame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.6, 6.4), whiteTrimMat);
        bandFrame.position.set(0.06, 8.4, wz);
        eastGroup.add(bandFrame);
        const bandGlass = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.34, 6.1), glassMat);
        bandGlass.position.set(0.07, 8.4, wz);
        eastGroup.add(bandGlass);
      }

      group.add(eastGroup);
    }

    // 1e. Foundation shrubs hugging Delta Tau Delta's north & east walls (as in real_0.png / real_300.png)
    const [sh1x, sh1z] = toWorld(-6.2, -22.2);
    addShrubCluster(sh1x, sh1z, 6.2, 1.15, 1.3, rotY);
    const [sh2x, sh2z] = toWorld(6.5, -22.1);
    addShrubCluster(sh2x, sh2z, 5.4, 1.2, 1.25, rotY);
    const [sh3x, sh3z] = toWorld(11.3, -15.5);
    addShrubCluster(sh3x, sh3z, 1.2, 1.1, 6.0, rotY);
    const [sh4x, sh4z] = toWorld(11.3, -6.5);
    addShrubCluster(sh4x, sh4z, 1.2, 1.15, 6.2, rotY);

    // 1f. Brick monument house sign near driveway entrance
    if (typeof makeSignTexture === 'function') {
      const [sx, sz] = toWorld(8.6, -24.0);
      const sy = getHeight(sx, sz);
      const signGroup = new THREE.Group();
      signGroup.position.set(sx, sy, sz);
      signGroup.rotation.y = rotY + 0.18;

      const base = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, 0.52), darkBrickMat);
      base.position.y = -0.35;
      base.castShadow = true;
      base.receiveShadow = true;
      signGroup.add(base);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.12, 0.62), concreteMat);
      cap.position.y = 0.8;
      signGroup.add(cap);

      const tex = makeSignTexture('DELTA TAU DELTA', '#4a1b16', '#f2ede4', 560, 128);
      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(2.05, 0.56),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 })
      );
      plaque.position.set(0, 0.36, -0.27);
      plaque.rotation.y = Math.PI;
      signGroup.add(plaque);

      group.add(signGroup);
    }

    // 1g. Bike rack near north-west side of entry
    {
      const [bx, bz] = toWorld(-4.6, -23.6);
      const by = getHeight(bx, bz);
      const rack = new THREE.Group();
      rack.position.set(bx, by, bz);
      rack.rotation.y = rotY;
      const pad = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.5, 1.4), concreteMat);
      pad.position.y = -0.18;
      rack.add(pad);
      for (let i = 0; i < 4; i++) {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.032, 6, 12, Math.PI), ironMat);
        hoop.position.set(-1.05 + i * 0.7, 0.08, 0);
        hoop.castShadow = true;
        rack.add(hoop);
      }
      group.add(rack);
    }
  }

  // =========================================================================
  // 2. PHI KAPPA PSI SE WING ("The Gables" — 1964 Mid-Century Modern)
  //    South face (-386.1, 255.6) to (-373.2, 250.3), rotY = +0.390 rad
  //    Visible at 0° and 300° just NW of our point (-369.4, 260.4)
  // =========================================================================
  {
    const rotY = 0.390;
    // Grounded stone foundation plinth on the steep slope
    addGroundedBox(14.2, 1.4, 0.85, -379.6, 253.0, rotY, stoneMat, 2.5);
    addGroundedBox(0.85, 1.4, 26.8, -379.0, 237.8, rotY, stoneMat, 2.5);

    // Mid-century cantilevered dark-bronze eave overhang & glazed lounge bay on SE face
    const sx = -379.4;
    const sz = 253.2;
    const sy = getHeight(sx, sz);
    const pkpGroup = new THREE.Group();
    pkpGroup.position.set(sx, sy, sz);
    pkpGroup.rotation.y = rotY;

    // Glazed mid-century bay window on ground/second floor
    const bayFrame = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.2, 0.65), darkTrimMat);
    bayFrame.position.set(0, 3.0, 0.28);
    bayFrame.castShadow = true;
    pkpGroup.add(bayFrame);
    const bayGlass = new THREE.Mesh(new THREE.BoxGeometry(6.3, 2.7, 0.7), glassMat);
    bayGlass.position.set(0, 3.0, 0.28);
    pkpGroup.add(bayGlass);

    // Dark-timber mid-century overhang cornice
    const eave = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.36, 1.1), darkTrimMat);
    eave.position.set(0, 12.25, 0.35);
    eave.castShadow = true;
    pkpGroup.add(eave);

    group.add(pkpGroup);

    // Foundation shrubs along Phi Kappa Psi SE and East facades
    addShrubCluster(-379.2, 254.6, 8.8, 1.15, 1.3, rotY);
    addShrubCluster(-374.5, 244.0, 1.3, 1.1, 7.0, rotY);
    addShrubCluster(-377.5, 234.5, 1.3, 1.15, 6.5, rotY);
  }

  // =========================================================================
  // 3. STREETSCAPE: CURBS, STONE RETAINING WALLS, BENCH, HYDRANT, LAMPS, SIGN
  //    All carefully offset from road centerlines so zero meshes clip roads!
  // =========================================================================

  // 3a. Concrete curbs bordering the main driveway (parallel to road vector, segmented for slope)
  for (let i = 0; i < 3; i++) {
    const t = i - 1; // -1, 0, +1 along road direction (+0.887, -0.462)
    // The south curb stops short of the parking-branch mouth
    if (i === 0) addGroundedBox(4.2, 0.22, 0.30, -356.2 + t * 4.3 * 0.887, 255.8 + t * 4.3 * (-0.462), 0.48, curbMat, 0.6);
    addGroundedBox(4.2, 0.22, 0.30, -354.0 + t * 4.3 * 0.887, 248.0 + t * 4.3 * (-0.462), 0.48, curbMat, 0.6);
  }

  // 3b. Low Ithaca dry-stacked stone retaining walls on the west hillside lawn (visible at 240°)
  addGroundedBox(11.5, 0.95, 0.72, -384.5, 265.2, 0.26, stoneMat, 2.2);
  addGroundedBox(9.0, 0.85, 0.68, -388.2, 275.5, 1.25, stoneMat, 2.2);

  // 3c. Stone retaining wall along east edge of parking / lawn toward Mary Ann Wood Dr
  addGroundedBox(13.5, 0.75, 0.65, -333.8, 270.0, -1.07, stoneMat, 2.0);

  // 3d. Campus acorn street lamps (north driveway corner, west lawn edge, parking lot entrance)
  addStreetLamp(-361.8, 259.6, true);
  addStreetLamp(-375.6, 258.4, false);
  addStreetLamp(-348.2, 253.8, true);
  addStreetLamp(-345.5, 275.5, false);

  // 3e. Yellow pedestrian crossing / drive sign near Mary Ann Wood Dr junction (seen in real_60.png)
  {
    const px = -343.6;
    const pz = 249.4;
    const py = getHeight(px, pz);
    const signG = new THREE.Group();
    signG.position.set(px, py - 0.3, pz);
    signG.rotation.y = -0.75;

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.75, 6), ironMat);
    post.position.y = 1.38;
    post.castShadow = true;
    signG.add(post);

    const diamond = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.68, 0.04),
      new THREE.MeshStandardMaterial({ map: makeYellowPedSignTex(), roughness: 0.45 })
    );
    diamond.position.y = 2.55;
    diamond.rotation.z = Math.PI / 4;
    signG.add(diamond);
    group.add(signG);
  }

  // 3f. Red fire hydrant near driveway split
  {
    const hx = -359.5;
    const hz = 259.6;
    const hy = getHeight(hx, hz);
    const hydMat = new THREE.MeshStandardMaterial({ color: '#c4241c', roughness: 0.42, metalness: 0.35 });
    const hGroup = new THREE.Group();
    hGroup.position.set(hx, hy - 0.1, hz);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.78, 8), hydMat);
    body.position.y = 0.39;
    body.castShadow = true;
    hGroup.add(body);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), hydMat);
    cap.position.y = 0.8;
    hGroup.add(cap);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.44, 6), hydMat);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.y = 0.56;
    hGroup.add(nozzle);
    group.add(hGroup);
  }

  // 3g. Campus wood & iron bench on lawn north of driveway
  {
    const bx = -364.2;
    const bz = 251.4;
    const by = getHeight(bx, bz);
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, by, bz);
    bGroup.rotation.y = -0.45;
    for (const lx of [-0.72, 0.72]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 0.52), ironMat);
      leg.position.set(lx, 0.02, 0);
      bGroup.add(leg);
    }
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.08, 0.48), woodMat);
    seat.position.set(0, 0.48, 0.02);
    seat.castShadow = true;
    bGroup.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.42, 0.07), woodMat);
    back.position.set(0, 0.74, -0.2);
    back.rotation.x = -0.18;
    back.castShadow = true;
    bGroup.add(back);
    group.add(bGroup);
  }

  // =========================================================================
  // 4. PARKED CARS IN DELTA TAU DELTA EAST PARKING LOT (seen in real_0 / real_60)
  //    Parked neatly along west edge of parking branch, clear of travel lane
  // =========================================================================
  addParkedCar(-350.1, 269.2, 0.53, '#3d4c5e', false);
  addParkedCar(-347.7, 273.7, 0.53, '#d2d4d8', true);
  addParkedCar(-345.0, 278.6, 0.53, '#24272c', false);
  addParkedCar(-344.6, 286.4, 0.14, '#9e2622', false);

  // =========================================================================
  // 5. MATURE DECIDUOUS TREES (Red Oaks & Maples) — Lush Canopy Across All 6 Angles
  //    Carefully placed on lawns well clear of roads and building footprints
  // =========================================================================
  const trees = [
    // Framing north & northwest lawn between Phi Kappa Psi and Mary Ann Wood Dr (0°, 60°)
    [-367.2, 246.4, 1.18, 1],
    [-355.0, 243.5, 1.25, 2],
    [-360.8, 231.2, 1.12, 3],
    // Framing east side of driveway & parking lot (60°, 120°)
    [-352.5, 263.8, 1.15, 4],
    [-339.2, 263.5, 1.28, 5],
    [-331.5, 249.5, 1.08, 6],
    // West hillside lawn beside Delta Tau Delta & Phi Kappa Psi (240°, 300°)
    [-382.6, 261.4, 1.22, 7],
    [-389.5, 267.8, 1.32, 8],
    [-386.8, 281.5, 1.16, 9],
    [-392.4, 250.2, 1.14, 10],
    // South-east lawn edge near parking lot (120°)
    [-347.6, 294.2, 1.12, 11],
  ];
  for (const [tx, tz, sc, sd] of trees) {
    addMatureTree(tx, tz, sc, sd);
  }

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
