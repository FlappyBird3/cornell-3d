import * as THREE from 'three';

// Street View Point #043 — Gothics Way (x = -266.1, z = 107.3)
// Visual-diff building overrides for nearby named Cornell buildings.
export const BUILDING_OVERRIDES = {
  'Lyon Hall': {
    wallColor: '#9e917d',
    trimColor: '#cfc6b4',
    roofColor: '#525862',
    roofStyle: 'gothic_steep',
    windowStyle: 'gothic_lancet',
    hasDormers: true,
    stories: 4,
  },
  'Hans Bethe House': {
    wallColor: '#6f5349',
    trimColor: '#5a5e66',
    roofColor: '#424954',
    roofStyle: 'gable',
    windowStyle: 'brick_punched',
    hasDormers: false,
    stories: 5,
  },
};

function makeFireLaneSignTexture() {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f2f2f0';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#b81d24';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);
  ctx.fillStyle = '#b81d24';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('NO', 80, 56);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('PARKING', 80, 92);
  ctx.fillRect(24, 108, 112, 4);
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('FIRE', 80, 148);
  ctx.fillText('LANE', 80, 182);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('◄  ►', 80, 224);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWayfindingSignTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2d2926';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#B31B1B';
  ctx.fillRect(14, 14, c.width - 28, 66);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('WEST CAMPUS', 128, 56);
  ctx.fillStyle = '#e5e0d8';
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('← Hans Bethe', 26, 130);
  ctx.fillText('↑ Lyon Hall', 26, 175);
  ctx.fillText('→ West Ave', 26, 220);
  ctx.fillText('↓ Noyes Center', 26, 265);
  ctx.fillStyle = '#a89f92';
  ctx.font = '16px sans-serif';
  ctx.fillText('Gothics Way', 26, 336);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCoursedStoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5b5f66';
  ctx.fillRect(0, 0, 256, 256);
  const tones = ['#686d75', '#555961', '#74787f', '#4e5259', '#6c6a64'];
  let idx = 0;
  for (let y = 0; y < 256; y += 16) {
    let x = ((y / 16) % 2) * -22;
    while (x < 256) {
      const w = 28 + ((idx * 19) % 34);
      ctx.fillStyle = tones[idx % tones.length];
      ctx.fillRect(x + 1, y + 1, w - 2, 14);
      x += w;
      idx++;
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function buildSector(ctx) {
  const group = new THREE.Group();
  group.name = 'sector_sv_043_gothics_way';

  const getH = (x, z) => ctx.getHeight(x, z);

  // Shared materials tuned to Street View daylight palette
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#c8c6be', roughness: 0.88 });
  const concreteDarkMat = new THREE.MeshStandardMaterial({ color: '#a8a69e', roughness: 0.92 });
  const gravelMat = new THREE.MeshStandardMaterial({ color: '#9c988e', roughness: 0.95 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: '#2b2725', roughness: 0.48, metalness: 0.62 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#3b4048', roughness: 0.42, metalness: 0.68 });
  const slateCladMat = new THREE.MeshStandardMaterial({ color: '#4d535e', roughness: 0.72, metalness: 0.12 });
  const stoneTex = makeCoursedStoneTexture();
  const betheStoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.86 });
  const lyonStoneMat = new THREE.MeshStandardMaterial({ color: '#9b8f7b', roughness: 0.88 });
  const lyonSlateMat = new THREE.MeshStandardMaterial({ color: '#565d68', roughness: 0.78 });
  const limestoneMat = new THREE.MeshStandardMaterial({ color: '#cfc7b8', roughness: 0.82 });
  const boulderMat = new THREE.MeshStandardMaterial({ color: '#8a8c89', roughness: 0.92 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#4e677d',
    roughness: 0.16,
    metalness: 0.45,
    transparent: true,
    opacity: 0.84,
  });
  const mulchMat = new THREE.MeshStandardMaterial({ color: '#4a3a2d', roughness: 0.96 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4b3c', roughness: 0.92 });
  const cedarMat = new THREE.MeshStandardMaterial({ color: '#7d5b3e', roughness: 0.86 });
  const ivyDarkMat = new THREE.MeshStandardMaterial({ color: '#385c28', roughness: 0.9 });
  const ivyBrightMat = new THREE.MeshStandardMaterial({ color: '#4e7a34', roughness: 0.88 });
  const acMetalMat = new THREE.MeshStandardMaterial({ color: '#9ca09e', roughness: 0.55, metalness: 0.35 });
  const hydrantRedMat = new THREE.MeshStandardMaterial({ color: '#b52323', roughness: 0.45, metalness: 0.25 });
  const hydrantCapMat = new THREE.MeshStandardMaterial({ color: '#d6c84b', roughness: 0.45, metalness: 0.3 });

  const leafMats = [
    new THREE.MeshStandardMaterial({ color: '#4c7b30', roughness: 0.86 }),
    new THREE.MeshStandardMaterial({ color: '#5c8c38', roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: '#3d6928', roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: '#6b9a3f', roughness: 0.84 }),
  ];

  // Helper: realistic deciduous tree with circular mulch bed & multi-cluster crown
  function addDeciduousTree(x, z, scale = 1.0, seed = 1, isMature = false) {
    const y = getH(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    // Circular dark mulch ring sunk slightly into slope
    const mulchR = isMature ? 1.8 * scale : 1.15 * scale;
    const mulch = new THREE.Mesh(
      new THREE.CylinderGeometry(mulchR, mulchR + 0.15, 0.55, 14),
      mulchMat
    );
    mulch.position.y = -0.22;
    mulch.receiveShadow = true;
    tree.add(mulch);

    // Tapered trunk sunk 1.5m into ground so it never floats on slope
    const trunkH = (isMature ? 4.2 : 2.6) * scale;
    const trunkR = (isMature ? 0.32 : 0.11) * scale;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(trunkR * 0.68, trunkR * 1.15, trunkH + 1.5, 8),
      trunkMat
    );
    trunk.position.y = (trunkH - 1.5) * 0.5;
    trunk.castShadow = true;
    tree.add(trunk);

    // Secondary ascending limbs
    const branchCount = isMature ? 5 : 3;
    for (let i = 0; i < branchCount; i++) {
      const ang = (i / branchCount) * Math.PI * 2 + seed * 1.3;
      const bLen = (isMature ? 3.2 : 1.6) * scale;
      const br = new THREE.Mesh(
        new THREE.CylinderGeometry(trunkR * 0.3, trunkR * 0.52, bLen, 6),
        trunkMat
      );
      br.position.set(
        Math.cos(ang) * bLen * 0.28,
        trunkH * 0.78 + bLen * 0.34,
        Math.sin(ang) * bLen * 0.28
      );
      br.rotation.z = -Math.cos(ang) * 0.58;
      br.rotation.x = Math.sin(ang) * 0.58;
      tree.add(br);
    }

    // Layered leafy canopy clusters
    const clusters = isMature
      ? [
          [0, 5.8, 0, 3.3],
          [-2.3, 5.1, 1.4, 2.5],
          [2.4, 5.0, -1.2, 2.6],
          [-1.5, 4.8, -2.0, 2.4],
          [1.6, 5.3, 2.0, 2.3],
          [0.3, 7.1, 0.2, 2.4],
        ]
      : [
          [0, 3.9, 0, 1.45],
          [-0.95, 3.2, 0.55, 1.15],
          [0.95, 3.3, -0.5, 1.1],
          [0.2, 4.9, 0.15, 1.15],
          [-0.4, 3.5, -0.85, 1.0],
        ];
    clusters.forEach(([cx, cy, cz, r], i) => {
      const puff = new THREE.Mesh(
        new THREE.DodecahedronGeometry(r * scale, 1),
        leafMats[(seed + i) % leafMats.length]
      );
      puff.position.set(cx * scale, cy * scale, cz * scale);
      puff.scale.set(1.08, isMature ? 0.82 : 1.12, 1.04);
      puff.rotation.set(seed * 0.7 + i, i * 1.1, seed * 0.4);
      puff.castShadow = true;
      puff.receiveShadow = true;
      tree.add(puff);
    });

    group.add(tree);
  }

  const diffuserMat = new THREE.MeshStandardMaterial({
    color: '#f7eed2',
    emissive: '#ffdf9a',
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffdca0,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Helper: Cornell dark-bronze saucer/mushroom pedestrian lamp post
  function addCampusLamp(x, z, opts = {}) {
    const y = getH(x, z);
    const lamp = new THREE.Group();
    lamp.position.set(x, y, z);

    // Buried plinth base
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 1.9, 10), bronzeMat);
    base.position.y = -0.7;
    lamp.add(base);

    // Slim tapered pole
    const poleH = opts.tall ? 6.8 : 3.7;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, poleH, 10), bronzeMat);
    pole.position.y = poleH * 0.5 + 0.1;
    pole.castShadow = true;
    lamp.add(pole);

    if (opts.tall) {
      // West Ave cobra/rectangular luminaire head
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.1), bronzeMat);
      arm.position.set(-0.4, poleH + 0.05, 0);
      lamp.add(arm);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 0.32), bronzeMat);
      head.position.set(-0.75, poleH + 0.02, 0);
      lamp.add(head);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.24), diffuserMat);
      lens.position.set(-0.75, poleH - 0.07, 0);
      lamp.add(lens);
    } else {
      // Classic Cornell inverted-cone diffuser & saucer cap
      const globe = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.13, 0.34, 12), diffuserMat);
      globe.position.y = poleH + 0.22;
      lamp.add(globe);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.14, 14), bronzeMat);
      cap.position.y = poleH + 0.44;
      lamp.add(cap);
    }

    if (opts.fireLaneSign) {
      const signTex = makeFireLaneSignTexture();
      const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.5 });
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.54, 0.03), signMat);
      sign.position.set(0, 2.05, 0.1);
      sign.rotation.y = opts.signYaw || 0;
      lamp.add(sign);
    }

    const halo = new THREE.Mesh(new THREE.SphereGeometry(opts.tall ? 1.05 : 0.68, 10, 8), warmHaloMat);
    if (opts.tall) halo.position.set(-0.75, poleH - 0.16, 0);
    else halo.position.set(0, poleH + 0.22, 0);
    halo.castShadow = false;
    halo.receiveShadow = false;
    lamp.add(halo);

    group.add(lamp);
  }

  // =========================================================================
  // 1. WIDE TWO-FLIGHT CONCRETE STAIRCASE (Gothics Way -> West Avenue)
  // Visible in sv_000 (right edge), sv_060 (center), sv_120 (left foreground)
  // Runs ENE from (-262.8, 105.4) up the grassy embankment to (-252.8, 99.6)
  // =========================================================================
  {
    const x0 = -262.8;
    const z0 = 105.4;
    const x1 = -252.6;
    const z1 = 99.6;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const totalLen = Math.hypot(dx, dz);
    const stairAngle = Math.atan2(dx, dz);
    const stairW = 3.1;

    const stairGroup = new THREE.Group();

    // Helper to place a concrete stair tread/landing slab anchored into terrain
    function placeSlab(distStart, distEnd, width, extraY = 0) {
      const midDist = (distStart + distEnd) * 0.5;
      const frac = midDist / totalLen;
      const sx = x0 + dx * frac;
      const sz = z0 + dz * frac;
      const sy = getH(sx, sz) + extraY;
      const len = distEnd - distStart;
      const depth = 2.0; // Sunk 2.0m into slope so treads never float
      const slab = new THREE.Mesh(new THREE.BoxGeometry(width, depth, len + 0.06), concreteMat);
      slab.position.set(sx, sy - depth * 0.5 + 0.12, sz);
      slab.rotation.y = stairAngle;
      slab.castShadow = true;
      slab.receiveShadow = true;
      stairGroup.add(slab);

      // Subtle step nosing lip
      const nose = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.07, 0.08), concreteDarkMat);
      const nx = x0 + dx * (distStart / totalLen);
      const nz = z0 + dz * (distStart / totalLen);
      nose.position.set(nx, sy + 0.09, nz);
      nose.rotation.y = stairAngle;
      stairGroup.add(nose);
    }

    // Bottom concrete apron
    placeSlab(0.0, 0.9, stairW + 0.4, -0.04);
    // Lower flight: 7 steps (dist 0.9 -> 4.05)
    const lowerSteps = 7;
    const stepRun = 0.45;
    for (let i = 0; i < lowerSteps; i++) {
      placeSlab(0.9 + i * stepRun, 0.9 + (i + 1) * stepRun, stairW, 0.04);
    }
    // Wide mid-slope flat landing (dist 4.05 -> 6.35)
    placeSlab(4.05, 6.35, stairW + 0.15, 0.06);
    // Upper flight: 8 steps (dist 6.35 -> 9.95)
    const upperSteps = 8;
    for (let i = 0; i < upperSteps; i++) {
      placeSlab(6.35 + i * stepRun, 6.35 + (i + 1) * stepRun, stairW, 0.06);
    }
    // Top landing apron meeting West Ave west sidewalk (staying clear of West Ave roadway x=-248±4)
    placeSlab(9.95, totalLen, stairW + 0.35, 0.04);

    group.add(stairGroup);
  }

  // =========================================================================
  // 2. CONCRETE COURTYARD WALKWAY (Gothics Way -> Hans Bethe Courtyard)
  // Visible in sv_180 (foreground right) and sv_240 (center)
  // =========================================================================
  {
    const pathPts = [
      [-268.4, 109.2],
      [-274.5, 113.0],
      [-282.5, 117.5],
      [-289.8, 121.6],
      [-295.8, 124.2],
    ];
    for (let i = 0; i < pathPts.length - 1; i++) {
      const [ax, az] = pathPts[i];
      const [bx, bz] = pathPts[i + 1];
      const segLen = Math.hypot(bx - ax, bz - az);
      const subSegs = Math.max(3, Math.ceil(segLen / 1.8));
      const ang = Math.atan2(bx - ax, bz - az);
      for (let s = 0; s < subSegs; s++) {
        const t0 = s / subSegs;
        const t1 = (s + 1) / subSegs;
        const mx = ax + (bx - ax) * (t0 + t1) * 0.5;
        const mz = az + (bz - az) * (t0 + t1) * 0.5;
        const my = getH(mx, mz);
        const pieceLen = segLen / subSegs + 0.08;
        const slab = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.75, pieceLen), concreteMat);
        slab.position.set(mx, my - 0.31, mz);
        slab.rotation.y = ang;
        slab.receiveShadow = true;
        group.add(slab);

        // Expansion joint line
        const joint = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.02, 0.04), concreteDarkMat);
        joint.position.set(mx, my + 0.07, mz);
        joint.rotation.y = ang;
        group.add(joint);
      }
    }

    // Secondary concrete cross-walkway toward Bethe courtyard north lawn
    const crossPts = [
      [-289.8, 121.6],
      [-294.5, 115.2],
      [-299.2, 109.0],
    ];
    for (let i = 0; i < crossPts.length - 1; i++) {
      const [ax, az] = crossPts[i];
      const [bx, bz] = crossPts[i + 1];
      const segLen = Math.hypot(bx - ax, bz - az);
      const subSegs = 4;
      const ang = Math.atan2(bx - ax, bz - az);
      for (let s = 0; s < subSegs; s++) {
        const frac = (s + 0.5) / subSegs;
        const mx = ax + (bx - ax) * frac;
        const mz = az + (bz - az) * frac;
        const my = getH(mx, mz);
        const slab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.7, segLen / subSegs + 0.06), concreteMat);
        slab.position.set(mx, my - 0.29, mz);
        slab.rotation.y = ang;
        slab.receiveShadow = true;
        group.add(slab);
      }
    }
  }

  // =========================================================================
  // 3. ICONIC GRAY GLACIAL LIMESTONE BOULDER AT WALKWAY FORK
  // Prominent in sv_120 (bottom-right), sv_180 (foreground center), sv_240 (bottom)
  // =========================================================================
  {
    const bx = -267.9;
    const bz = 111.4;
    const by = getH(bx, bz);
    const boulderGroup = new THREE.Group();
    boulderGroup.position.set(bx, by, bz);

    // Mulch/gravel pocket beneath boulder
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.4, 10), mulchMat);
    bed.position.y = -0.16;
    boulderGroup.add(bed);

    // Main faceted glacial limestone rock
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 0), boulderMat);
    rock.scale.set(1.25, 0.78, 0.92);
    rock.position.set(0, 0.22, 0);
    rock.rotation.set(0.35, 0.8, 0.18);
    rock.castShadow = true;
    rock.receiveShadow = true;
    boulderGroup.add(rock);

    const subRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), boulderMat);
    subRock.scale.set(1.1, 0.65, 0.9);
    subRock.position.set(0.38, 0.1, 0.22);
    subRock.rotation.set(-0.2, 1.4, 0.3);
    boulderGroup.add(subRock);

    group.add(boulderGroup);
  }

  // =========================================================================
  // 4. LYON HALL SOUTH FACADE REFINEMENTS (z ≈ 89.3, x = -294..-269)
  // Visible in sv_000 and sv_300: climbing ivy, gable dormers, corner tower,
  // foundation shrubs, and AC condenser units
  // =========================================================================
  {
    const lyonSouthZ = 89.3;

    // 4a. Lush climbing ivy blanketing eastern half of Lyon Hall south stone wall
    const ivySpecs = [
      [-270.6, 1.8, 2.2, 3.2, 0.24],
      [-272.2, 2.4, 2.6, 4.2, 0.26],
      [-274.4, 1.4, 2.5, 2.4, 0.24],
      [-276.6, 1.0, 2.2, 1.8, 0.22],
      [-271.2, 4.2, 1.8, 2.6, 0.22],
      [-273.0, 4.8, 1.6, 2.2, 0.2],
      [-270.0, 5.8, 1.4, 1.8, 0.2],
      [-283.5, 1.1, 3.6, 1.9, 0.24],
      [-286.8, 0.9, 3.0, 1.6, 0.22],
    ];
    ivySpecs.forEach(([ix, iyOff, iw, ih, id], idx) => {
      const groundY = getH(ix, lyonSouthZ + 0.25);
      const mat = idx % 2 === 0 ? ivyDarkMat : ivyBrightMat;
      const patch = new THREE.Mesh(new THREE.BoxGeometry(iw, ih + 1.0, id), mat);
      patch.position.set(ix, groundY + iyOff - 0.5, lyonSouthZ + 0.14);
      patch.castShadow = true;
      patch.receiveShadow = true;
      group.add(patch);

      // Organic leafy tufts across face & crown of ivy
      for (let k = -1; k <= 1; k++) {
        const tuft = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.68, 1),
          (idx + k) % 2 === 0 ? ivyBrightMat : ivyDarkMat
        );
        tuft.position.set(ix + k * (iw * 0.34), groundY + iyOff + ih * 0.35, lyonSouthZ + 0.24);
        tuft.scale.set(1.15, 0.9, 0.42);
        group.add(tuft);
      }
    });

    // 4b. Two pointed Collegiate Gothic stone gable dormers on Lyon Hall south roof
    for (const dx of [-277.5, -286.5]) {
      const baseY = getH(dx, lyonSouthZ) + 13.0;
      const dormer = new THREE.Group();
      dormer.position.set(dx, baseY, lyonSouthZ - 2.0);

      const wall = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.6, 3.2), lyonStoneMat);
      wall.position.y = 1.2;
      wall.castShadow = true;
      dormer.add(wall);

      // Triangular gable peak
      const peak = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.2, 4), lyonStoneMat);
      peak.rotation.y = Math.PI / 4;
      peak.position.set(0, 3.4, 0.15);
      peak.scale.set(1.0, 1.0, 0.85);
      dormer.add(peak);

      // Slate dormer roof pitch
      const roofL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 3.6), lyonSlateMat);
      roofL.position.set(-1.0, 3.35, -0.15);
      roofL.rotation.z = 0.72;
      dormer.add(roofL);
      const roofR = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 3.6), lyonSlateMat);
      roofR.position.set(1.0, 3.35, -0.15);
      roofR.rotation.z = -0.72;
      dormer.add(roofR);

      // Limestone mullioned window in dormer
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 0.18), limestoneMat);
      winFrame.position.set(0, 1.35, 1.58);
      dormer.add(winFrame);
      const winGlass = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.2, 0.22), glassMat);
      winGlass.position.set(0, 1.35, 1.59);
      dormer.add(winGlass);

      group.add(dormer);
    }

    // 4c. Crenelated War Memorial / Lyon SE stone tower rising above east end
    {
      const tx = -271.2;
      const tz = 85.2;
      const ty = getH(tx, tz) + 12.0;
      const tower = new THREE.Group();
      tower.position.set(tx, ty, tz);

      const shaft = new THREE.Mesh(new THREE.BoxGeometry(5.6, 7.2, 5.6), lyonStoneMat);
      shaft.position.y = 3.2;
      shaft.castShadow = true;
      tower.add(shaft);

      // Limestone cornice band
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.42, 6.0), limestoneMat);
      cornice.position.y = 6.6;
      tower.add(cornice);

      // Battlement merlons around parapet
      for (const mx of [-2.3, -0.8, 0.8, 2.3]) {
        for (const mz of [-2.55, 2.55]) {
          const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 0.55), lyonStoneMat);
          merlon.position.set(mx, 7.2, mz);
          tower.add(merlon);
        }
      }
      for (const mz of [-1.2, 1.2]) {
        for (const mx of [-2.55, 2.55]) {
          const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 0.9), lyonStoneMat);
          merlon.position.set(mx, 7.2, mz);
          tower.add(merlon);
        }
      }

      // Upper tower lancet window
      const tWin = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.2), glassMat);
      tWin.position.set(0, 4.4, 2.82);
      tower.add(tWin);

      group.add(tower);
    }

    // 4d. Foundation shrubs & AC condenser units at west-south base of Lyon Hall
    for (const [sx, sz, r] of [
      [-289.8, 90.5, 0.85],
      [-288.2, 90.8, 0.95],
      [-284.4, 90.6, 1.05],
      [-282.6, 90.9, 1.15],
      [-280.4, 90.6, 0.95],
      [-278.5, 90.5, 1.0],
      [-268.2, 89.8, 1.1],
    ]) {
      const sy = getH(sx, sz);
      const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), ivyDarkMat);
      shrub.position.set(sx, sy + r * 0.42, sz);
      shrub.scale.set(1.2, 0.85, 1.0);
      shrub.castShadow = true;
      group.add(shrub);
    }

    for (const acX of [-290.8, -287.2]) {
      const acZ = 90.25;
      const acY = getH(acX, acZ);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.6, 1.1), concreteDarkMat);
      pad.position.set(acX, acY - 0.22, acZ);
      group.add(pad);
      const unit = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.85), acMetalMat);
      unit.position.set(acX, acY + 0.5, acZ);
      unit.castShadow = true;
      group.add(unit);
    }
  }

  // =========================================================================
  // 5. HANS BETHE HOUSE ARCHITECTURAL & COURTYARD DETAILS
  // Visible in sv_180, sv_240, sv_300: projecting charcoal-slate & glass
  // stairwell tower, coursed stone lower cladding & breezeway portal,
  // crushed-gravel drip strip, rooftop chimneys, and NW slate accent bay
  // =========================================================================
  {
    // 5a. Projecting vertical charcoal-slate & glass stairwell tower on north face of south wing
    const stX = -279.6;
    const stZ = 127.0;
    const stY = getH(stX, stZ);
    const stairTower = new THREE.Group();
    stairTower.position.set(stX, stY, stZ);
    stairTower.rotation.y = 0.12; // Align with Bethe south wing north wall angle

    // Deep foundation sunk 2.2m + full-height slate frame
    const towerH = 19.5;
    const backCore = new THREE.Mesh(new THREE.BoxGeometry(3.5, towerH + 2.2, 2.4), slateCladMat);
    backCore.position.set(0, (towerH - 2.2) * 0.5, 0.4);
    backCore.castShadow = true;
    backCore.receiveShadow = true;
    stairTower.add(backCore);

    // Tall recessed blue-gray glass stairwell curtain wall
    const glassPane = new THREE.Mesh(new THREE.BoxGeometry(2.3, towerH - 1.2, 0.25), glassMat);
    glassPane.position.set(0, towerH * 0.5, -0.78);
    stairTower.add(glassPane);

    // Horizontal aluminum spandrel mullions per floor
    for (let fl = 1; fl <= 5; fl++) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.24, 0.34), steelMat);
      mullion.position.set(0, fl * 3.45, -0.82);
      stairTower.add(mullion);
    }

    // Angled overhanging slate cap on stair tower
    const cap = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.65, 2.9), slateCladMat);
    cap.position.set(0, towerH + 0.35, 0.3);
    cap.rotation.x = -0.14;
    stairTower.add(cap);

    group.add(stairTower);

    // 5b. Coursed blue-gray Llenroc stone lower cladding & recessed breezeway portal
    const bwX = -288.4;
    const bwZ = 127.8;
    const bwY = getH(bwX, bwZ);
    const breezeway = new THREE.Group();
    breezeway.position.set(bwX, bwY, bwZ);
    breezeway.rotation.y = 0.12;

    // Two-story coursed Ithaca stone facade accent cladding
    const stoneWall = new THREE.Mesh(new THREE.BoxGeometry(12.2, 9.6, 1.4), betheStoneMat);
    stoneWall.position.set(0, 3.2, 0.2);
    stoneWall.castShadow = true;
    stoneWall.receiveShadow = true;
    breezeway.add(stoneWall);

    // Recessed shadowed courtyard entry breezeway opening
    const voidMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.95 });
    const portalVoid = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5.2, 0.6), voidMat);
    portalVoid.position.set(-1.4, 2.4, -0.35);
    breezeway.add(portalVoid);

    // Stone lintel beam above breezeway
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.55, 0.75), slateCladMat);
    lintel.position.set(-1.4, 5.15, -0.45);
    breezeway.add(lintel);

    // Recessed warm soffit bar & entry glow
    const soffitBar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.24), diffuserMat);
    soffitBar.position.set(-1.4, 4.82, -0.55);
    breezeway.add(soffitBar);
    const entryHalo = new THREE.Mesh(new THREE.SphereGeometry(1.65, 12, 8), warmHaloMat);
    entryHalo.position.set(-1.4, 4.35, -0.85);
    entryHalo.scale.set(1.3, 0.65, 0.9);
    entryHalo.castShadow = false;
    entryHalo.receiveShadow = false;
    breezeway.add(entryHalo);

    group.add(breezeway);

    // 5c. Crushed-gravel foundation drip strip along Hans Bethe east-north brick wall
    const stripPts = [
      [-266.2, 125.4],
      [-272.5, 126.1],
      [-278.0, 126.8],
    ];
    for (let i = 0; i < stripPts.length - 1; i++) {
      const [ax, az] = stripPts[i];
      const [bx, bz] = stripPts[i + 1];
      const mx = (ax + bx) * 0.5;
      const mz = (az + bz) * 0.5;
      const my = getH(mx, mz);
      const len = Math.hypot(bx - ax, bz - az);
      const ang = Math.atan2(bx - ax, bz - az);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.55, len + 0.1), gravelMat);
      strip.position.set(mx, my - 0.22, mz);
      strip.rotation.y = ang;
      strip.receiveShadow = true;
      group.add(strip);
    }

    // 5d. Rooftop stone/slate chimneys & ventilation dormers along Bethe south wing
    for (const [cx, cz] of [
      [-271.5, 131.5],
      [-283.5, 133.2],
      [-295.0, 134.8],
    ]) {
      const cy = getH(cx, cz) + 20.2;
      const chimney = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.2, 1.5), slateCladMat);
      chimney.position.set(cx, cy + 1.2, cz);
      chimney.castShadow = true;
      group.add(chimney);

      const flue = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.4, 8), steelMat);
      flue.position.set(cx + 0.35, cy + 3.2, cz);
      group.add(flue);
    }

    // 5e. North-west slate-clad gable accent facade (within ~39m WNW, seen in sv_240 & sv_300)
    {
      const nx = -305.5;
      const nz = 93.8;
      const ny = getH(nx, nz);
      const accent = new THREE.Group();
      accent.position.set(nx, ny, nz);
      accent.rotation.y = -0.22;

      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 17.5, 9.2), slateCladMat);
      panel.position.set(0, 7.6, 0);
      panel.castShadow = true;
      accent.add(panel);

      // Asymmetric modern ribbon windows with crisp charcoal frames on slate gable end
      const winCoords = [
        [4.2, -1.8, 2.2, 1.4],
        [7.6, 0.6, 2.8, 1.3],
        [10.8, -1.2, 2.6, 1.4],
        [13.8, 1.2, 2.2, 1.4],
      ];
      for (const [wy, wz, ww, wh] of winCoords) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.24, wh + 0.22, ww + 0.22), steelMat);
        frame.position.set(0.52, wy, wz);
        accent.add(frame);
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.28, wh, ww), glassMat);
        w.position.set(0.55, wy, wz);
        accent.add(w);
      }

      group.add(accent);
    }
  }

  // =========================================================================
  // 6. CAMPUS PEDESTRIAN LAMPS, FIRE LANE SIGN, WAYFINDING SIGN & HYDRANT
  // =========================================================================
  // Bottom-south of concrete staircase with "NO PARKING / FIRE LANE" sign (sv_060, sv_120)
  addCampusLamp(-262.6, 108.4, { fireLaneSign: true, signYaw: -Math.PI * 0.65 });
  // North edge of Gothics Way in front of Lyon Hall (sv_000, sv_300)
  addCampusLamp(-280.2, 96.6);
  // Hans Bethe courtyard entry walkway (sv_180, sv_240)
  addCampusLamp(-285.8, 123.6);
  // South along Gothics Way (sv_120)
  addCampusLamp(-265.8, 126.5);
  // Tall West Ave street light pole west curb (sv_060, sv_120)
  addCampusLamp(-252.4, 96.2, { tall: true, noLight: true });

  // Campus wayfinding kiosk along Gothics Way south (sv_120)
  {
    const sx = -265.0;
    const sz = 131.2;
    const sy = getH(sx, sz);
    const kiosk = new THREE.Group();
    kiosk.position.set(sx, sy, sz);
    kiosk.rotation.y = 0.25;

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.6, 0.35), concreteDarkMat);
    base.position.y = -0.65;
    kiosk.add(base);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.75, 0.16), bronzeMat);
    frame.position.y = 1.05;
    frame.castShadow = true;
    kiosk.add(frame);

    const panelTex = makeWayfindingSignTexture();
    const panelMat = new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.45 });
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.56, 0.18), panelMat);
    panel.position.y = 1.05;
    kiosk.add(panel);

    group.add(kiosk);
  }

  // Red/yellow fire hydrant on east grassy slope toward West Ave (sv_120, sv_180)
  {
    const hx = -253.6;
    const hz = 121.2;
    const hy = getH(hx, hz);
    const hyd = new THREE.Group();
    hyd.position.set(hx, hy, hz);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 1.35, 10), hydrantRedMat);
    body.position.y = 0.22;
    body.castShadow = true;
    hyd.add(body);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), hydrantCapMat);
    cap.position.y = 0.9;
    hyd.add(cap);

    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8), hydrantCapMat);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.y = 0.68;
    hyd.add(nozzle);

    group.add(hyd);
  }

  // =========================================================================
  // 7. BIKE RACKS & COURTYARD PICNIC TABLES (Hans Bethe Courtyard)
  // Visible in sv_180, sv_240, sv_300
  // =========================================================================
  {
    const rx = -288.2;
    const rz = 124.8;
    const ry = getH(rx, rz);
    const rackGroup = new THREE.Group();
    rackGroup.position.set(rx, ry, rz);
    rackGroup.rotation.y = 0.12;

    // Flush concrete bike pad sunk into slope
    const pad = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.7, 1.8), concreteMat);
    pad.position.y = -0.3;
    pad.receiveShadow = true;
    rackGroup.add(pad);

    // 6 inverted-U charcoal steel bike hoops
    for (let i = 0; i < 6; i++) {
      const ox = -1.75 + i * 0.7;
      for (const oz of [-0.36, 0.36]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.82, 6), steelMat);
        leg.position.set(ox, 0.42, oz);
        leg.castShadow = true;
        rackGroup.add(leg);
      }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.74, 6), steelMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(ox, 0.82, 0);
      rackGroup.add(bar);
    }

    group.add(rackGroup);
  }

  // Two courtyard wooden picnic tables (visible in sv_240 & sv_300)
  for (const [px, pz, yaw] of [
    [-292.2, 112.4, 0.2],
    [-298.2, 108.8, -0.15],
  ]) {
    const py = getH(px, pz);
    const tbl = new THREE.Group();
    tbl.position.set(px, py, pz);
    tbl.rotation.y = yaw;

    const top = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.88), cedarMat);
    top.position.y = 0.76;
    top.castShadow = true;
    tbl.add(top);

    for (const sz of [-0.72, 0.72]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.07, 0.32), cedarMat);
      seat.position.set(0, 0.44, sz);
      seat.castShadow = true;
      tbl.add(seat);
    }

    for (const lx of [-0.78, 0.78]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.35, 1.35), bronzeMat);
      leg.position.set(lx, 0.12, 0);
      tbl.add(leg);
    }

    group.add(tbl);
  }

  // =========================================================================
  // 8. REALISTIC DECIDUOUS TREES & MULCHED SAPLINGS AROUND POINT 043
  // Matched directly to Street View positions across all 6 angles
  // =========================================================================
  // Lyon Hall south grassy berm saplings (sv_000, sv_300)
  addDeciduousTree(-281.8, 95.4, 0.92, 1, false);
  addDeciduousTree(-272.2, 94.6, 0.82, 2, false);
  addDeciduousTree(-266.2, 95.2, 0.85, 3, false);

  // Hans Bethe foreground lawn maple right beside Gothics Way (sv_180, sv_240)
  addDeciduousTree(-270.0, 115.6, 1.18, 4, false);
  // Hans Bethe courtyard triangle young maple (sv_240, sv_300)
  addDeciduousTree(-276.8, 111.0, 1.05, 5, false);
  // Smaller sapling closer to Bethe east-north wall (sv_180, sv_240)
  addDeciduousTree(-277.6, 121.6, 0.72, 6, false);

  // Grassy slope saplings between Gothics Way & West Avenue (sv_120, sv_180)
  addDeciduousTree(-256.8, 118.4, 0.95, 7, false);
  addDeciduousTree(-254.6, 130.2, 0.88, 8, false);

  // Mature spreading oak/maple on upper slope NE toward West Ave (sv_000, sv_060)
  addDeciduousTree(-255.8, 84.5, 1.05, 9, true);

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
