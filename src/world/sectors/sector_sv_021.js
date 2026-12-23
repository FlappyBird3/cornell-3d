import * as THREE from 'three';

// Street View point 021 — Gothics Way fire lane between Alice Cook House (west, brick)
// and Boldt Hall's west end (east, Llenroc stone). Local anchor (x=-375, z=-104.6).

export const BUILDING_OVERRIDES = {
  'Alice Cook House': { wallColor: '#6f4842', trimColor: '#b8b0a2', roofColor: '#4b5059' },
  'Boldt Hall': { wallColor: '#8a7964', trimColor: '#cdc2ab', roofColor: '#4d535d' },
};

const CX = -375.0;
const CZ = -104.6;

export function buildSector(ctx) {
  const { getHeight } = ctx;
  const group = new THREE.Group();
  group.name = 'sector_sv_021_gothics_way';

  const mat = (color, roughness = 0.9, metalness = 0.0, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  const M = {
    asphalt: mat('#4a4c50', 0.95, 0.0, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    granite: mat('#b9b6ae', 0.82),
    setts: mat('#8f8a82', 0.95),
    concrete: mat('#b3afa6', 0.88),
    bronze: mat('#2b2a28', 0.45, 0.65),
    rail: mat('#3a3632', 0.5, 0.6),
    bark: mat('#4a3c30', 0.95),
    oak: mat('#3d6a2c', 0.85),
    oakDark: mat('#2f5524', 0.85),
    shrub: mat('#4b7a34', 0.9),
    shrubLight: mat('#6c9a43', 0.88),
    grass: mat('#4f7f36', 0.95),
    mulch: mat('#4b3527', 0.98),
    cone: mat('#c45a9a', 0.75),
    coneCenter: mat('#7a4a1e', 0.8),
    wood: mat('#7a6448', 0.85),
    sign: mat('#f2f0ea', 0.6),
    signRed: mat('#b3202a', 0.6),
    glow: new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffe4a8', emissiveIntensity: 0.6, roughness: 0.4 }),
  };
  const warmHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffdca0,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const add = (geo, m, x, y, z, ry = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.rotation.y = ry;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // Box sitting on terrain at (x,z): top at ground+top, sunk `sink` below lowest corner.
  const groundBox = (x, z, w, d, top, m, ry = 0, sink = 1.8) => {
    const c = Math.cos(ry), s = Math.sin(ry);
    let lo = Infinity;
    for (const [dx, dz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [0, 0]]) {
      lo = Math.min(lo, getHeight(x + dx * c + dz * s, z - dx * s + dz * c));
    }
    const yTop = getHeight(x, z) + top;
    const h = yTop - (lo - sink);
    return add(new THREE.BoxGeometry(w, h, d), m, x, yTop - h / 2, z, ry);
  };

  // --- 1. Plain asphalt fire lane (no centre lines) with granite curbs ---------------------
  const lanePts = [[-375, -136], [-375, -133], [-375, -105], [-373.6, -88], [-373, -81], [-371.6, -72]];
  const laneW = 5.3;
  {
    const pos = [];
    for (let i = 0; i < lanePts.length - 1; i++) {
      const [x0, z0] = lanePts[i];
      const [x1, z1] = lanePts[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const steps = Math.max(1, Math.ceil(len / 3));
      const nx = (-(z1 - z0) / len) * laneW * 0.5;
      const nz = ((x1 - x0) / len) * laneW * 0.5;
      for (let k = 0; k < steps; k++) {
        const t0 = k / steps, t1 = (k + 1) / steps;
        const ax = x0 + (x1 - x0) * t0, az = z0 + (z1 - z0) * t0;
        const bx = x0 + (x1 - x0) * t1, bz = z0 + (z1 - z0) * t1;
        const ya = getHeight(ax, az) + 0.235, yb = getHeight(bx, bz) + 0.235;
        const ya0 = getHeight(ax - nx, az - nz) + 0.235, ya1 = getHeight(ax + nx, az + nz) + 0.235;
        const yb0 = getHeight(bx - nx, bz - nz) + 0.235, yb1 = getHeight(bx + nx, bz + nz) + 0.235;
        const v0 = [ax - nx, Math.max(ya0, ya - 0.05), az - nz];
        const v1 = [ax + nx, Math.max(ya1, ya - 0.05), az + nz];
        const v2 = [bx + nx, Math.max(yb1, yb - 0.05), bz + nz];
        const v3 = [bx - nx, Math.max(yb0, yb - 0.05), bz - nz];
        pos.push(...v0, ...v2, ...v1, ...v0, ...v3, ...v2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const lane = new THREE.Mesh(geo, M.asphalt);
    lane.material.side = THREE.DoubleSide;
    lane.receiveShadow = true;
    group.add(lane);

    // Granite curbs along both edges, segmented.
    for (let i = 0; i < lanePts.length - 1; i++) {
      const [x0, z0] = lanePts[i];
      const [x1, z1] = lanePts[i + 1];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const ry = Math.atan2(x1 - x0, z1 - z0);
      const nx = (-(z1 - z0) / len), nz = ((x1 - x0) / len);
      const steps = Math.max(1, Math.ceil(len / 2.5));
      for (let k = 0; k < steps; k++) {
        const t = (k + 0.5) / steps;
        const mx = x0 + (x1 - x0) * t, mz = z0 + (z1 - z0) * t;
        for (const side of [-1, 1]) {
          const ox = mx + nx * side * (laneW * 0.5 + 0.12);
          const oz = mz + nz * side * (laneW * 0.5 + 0.12);
          groundBox(ox, oz, 0.22, len / steps + 0.02, 0.38, M.granite, ry, 0.6);
        }
      }
    }
  }

  // --- 2. Granite-sett apron + bronze bollards along Boldt Hall's west end ------------------
  groundBox(-370.55, -103.4, 3.1, 3.4, 0.3, M.setts, 0, 0.8);
  for (const [bx, bz] of [[-371.8, -104.6], [-371.8, -102.4], [-370.3, -101.95]]) {
    const by = getHeight(bx, bz);
    add(new THREE.CylinderGeometry(0.11, 0.13, 1.6, 10), M.bronze, bx, by + 0.3, bz);
    add(new THREE.SphereGeometry(0.115, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.bronze, bx, by + 1.1, bz);
  }

  // --- 3. Bluestone/granite entry stair rising east along Boldt's south face ---------------
  const stairX0 = -369.0;
  const stairZ = -103.82;
  const stairW = 3.2;
  const nSteps = 9;
  const tread = 0.36;
  const riser = 0.16;
  const baseY = getHeight(stairX0, stairZ) + 0.3;
  for (let i = 0; i < nSteps; i++) {
    const top = baseY + riser * (i + 1);
    const x = stairX0 + tread * (i + 0.5);
    const bottom = getHeight(x, stairZ) - 1.8;
    const h = top - bottom;
    add(new THREE.BoxGeometry(tread + 0.02, h, stairW), M.granite, x, bottom + h / 2, stairZ);
  }
  const stairTopX = stairX0 + tread * nSteps;
  const topY = baseY + riser * nSteps;
  // Upper concrete walk along Boldt's south face.
  {
    const len = 22;
    const x = stairTopX + len / 2;
    const lo = Math.min(getHeight(stairTopX, stairZ), getHeight(stairTopX + len, stairZ)) - 1.8;
    const yTop = Math.max(topY, getHeight(stairTopX + len, stairZ) + 0.25);
    add(new THREE.BoxGeometry(len, yTop - lo, stairW), M.concrete, x, (yTop + lo) / 2, stairZ);
  }
  // Granite cheek wall on the lawn side of the stair, sloped top.
  {
    const cz = stairZ + stairW / 2 + 0.25;
    for (let i = 0; i < nSteps; i++) {
      const x = stairX0 + tread * (i + 0.5);
      const top = baseY + riser * (i + 1) + 0.45;
      const bottom = getHeight(x, cz) - 1.8;
      add(new THREE.BoxGeometry(tread + 0.02, top - bottom, 0.5), M.granite, x, (top + bottom) / 2, cz);
    }
  }
  // Steel handrail against the building side.
  {
    const rz = stairZ - stairW / 2 + 0.22;
    const run = tread * nSteps;
    const rise = riser * nSteps;
    const railLen = Math.hypot(run, rise);
    const rail = add(new THREE.CylinderGeometry(0.03, 0.03, railLen, 8), M.rail,
      stairX0 + run / 2, baseY + rise / 2 + 0.9, rz);
    rail.rotation.z = Math.PI / 2 - Math.atan2(rise, run);
    rail.rotation.y = 0;
    for (const f of [0.05, 0.5, 0.95]) {
      const px = stairX0 + run * f;
      const py = baseY + rise * f;
      add(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 6), M.rail, px, py + 0.45, rz);
    }
  }

  const MX = -357, MZ = -96, MRX = 15, MRZ = 9.5;
  const moundPeak = Math.max(0.2, topY - getHeight(MX, MZ) - 0.1);
  // --- 4. Raised grassy lawn mound south-east of the stair (quad edge) ---------------------
  {
    const mx = MX, mz = MZ, rx = MRX, rz = MRZ, peak = moundPeak;
    const geo = new THREE.PlaneGeometry(rx * 2, rz * 2, 24, 18);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i), lz = p.getZ(i);
      const wx = mx + lx, wz = mz + lz;
      const r = Math.min(1, Math.hypot(lx / rx, lz / rz));
      const bump = peak * Math.pow(Math.cos(r * Math.PI / 2), 0.6);
      p.setX(i, wx); p.setZ(i, wz);
      p.setY(i, getHeight(wx, wz) + 0.12 + bump - (r >= 1 ? 0.2 : 0));
    }
    geo.computeVertexNormals();
    const mound = new THREE.Mesh(geo, M.grass);
    mound.receiveShadow = true;
    group.add(mound);
  }
  const moundY = (x, z) => {
    const r = Math.min(1, Math.hypot((x - MX) / MRX, (z - MZ) / MRZ));
    return getHeight(x, z) + 0.12 + moundPeak * Math.pow(Math.cos(r * Math.PI / 2), 0.6);
  };

  // --- 5. Mature oak on the mound + lamp post, fire-lane sign, picnic table ----------------
  const tree = (x, z, h, canopyR, baseY, leaf = M.oak, leaf2 = M.oakDark) => {
    const trunkH = h * 0.42;
    add(new THREE.CylinderGeometry(canopyR * 0.06, canopyR * 0.09, trunkH + 1.5, 10), M.bark, x, baseY + trunkH / 2 - 0.75, z);
    const blobs = [[0, 0, 0, 1], [0.45, -0.15, 0.2, 0.7], [-0.5, -0.1, -0.15, 0.72], [0.1, 0.35, -0.45, 0.65], [-0.2, 0.25, 0.5, 0.62], [0.55, 0.1, -0.4, 0.55]];
    blobs.forEach(([bx, by, bz, s], i) => {
      const m = add(new THREE.IcosahedronGeometry(canopyR * s, 1), i % 2 ? leaf2 : leaf,
        x + bx * canopyR, baseY + trunkH + canopyR * 0.75 + by * canopyR, z + bz * canopyR);
      m.scale.y = 0.78;
    });
    for (const a of [0.6, 2.4, 4.2]) {
      const limb = add(new THREE.CylinderGeometry(canopyR * 0.03, canopyR * 0.05, canopyR * 0.9, 6), M.bark,
        x + Math.cos(a) * canopyR * 0.3, baseY + trunkH + canopyR * 0.15, z + Math.sin(a) * canopyR * 0.3);
      limb.rotation.z = Math.cos(a) * 0.8;
      limb.rotation.x = -Math.sin(a) * 0.8;
    }
  };
  tree(-360.5, -96.5, 17, 7.2, moundY(-360.5, -96.5));
  tree(-344.5, -88.5, 12, 4.6, moundY(-344.5, -88.5));

  // Tall dark-bronze "mushroom" lamp.
  {
    const lx = -369.8, lz = -98.6, ly = moundY(lx, lz);
    add(new THREE.CylinderGeometry(0.07, 0.1, 5.6, 10), M.bronze, lx, ly + 2.3, lz);
    add(new THREE.CylinderGeometry(0.18, 0.18, 0.4, 10), M.bronze, lx, ly - 0.3, lz);
    add(new THREE.CylinderGeometry(0.42, 0.25, 0.22, 16), M.bronze, lx, ly + 5.2, lz);
    add(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 16), M.glow, lx, ly + 5.07, lz);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.82, 10, 8), warmHaloMat);
    halo.position.set(lx, ly + 4.98, lz);
    halo.scale.set(1.25, 0.75, 1.25);
    halo.castShadow = false;
    halo.receiveShadow = false;
    group.add(halo);
    // "No Parking / Fire Lane" sign on the lamp pole.
    add(new THREE.BoxGeometry(0.04, 0.6, 0.32), M.sign, lx - 0.1, ly + 1.9, lz);
    add(new THREE.BoxGeometry(0.045, 0.1, 0.32), M.signRed, lx - 0.1, ly + 2.12, lz);
  }
  // Second fire-lane sign post on the west side of the lane.
  {
    const sx = -378.4, sz = -96.0, sy = getHeight(sx, sz);
    add(new THREE.CylinderGeometry(0.035, 0.035, 3.6, 6), M.rail, sx, sy + 1.0, sz);
    add(new THREE.BoxGeometry(0.04, 0.6, 0.32), M.sign, sx + 0.06, sy + 2.4, sz);
    add(new THREE.BoxGeometry(0.045, 0.1, 0.32), M.signRed, sx + 0.06, sy + 2.62, sz);
  }

  // Wooden picnic table out on the quad lawn.
  {
    const tx = -352, tz = -91, ty = moundY(tx, tz), ry = 0.35;
    const t = new THREE.Group();
    t.position.set(tx, ty, tz); t.rotation.y = ry;
    const piece = (w, h, d, x, y, z, m = M.wood) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; t.add(mesh);
    };
    piece(1.9, 0.06, 0.8, 0, 0.76, 0);
    piece(1.9, 0.05, 0.28, 0, 0.45, 0.62);
    piece(1.9, 0.05, 0.28, 0, 0.45, -0.62);
    for (const sx of [-0.75, 0.75]) {
      piece(0.08, 1.0, 0.08, sx, 0.25, 0.35);
      piece(0.08, 1.0, 0.08, sx, 0.25, -0.35);
      piece(0.08, 0.06, 1.5, sx, 0.42, 0);
    }
    group.add(t);
  }

  // --- 6. Alice Cook House rain-garden beds: shrubs, young trees, purple coneflowers --------
  const shrub = (x, z, r, m = M.shrub) => {
    const y = getHeight(x, z);
    const s = add(new THREE.IcosahedronGeometry(r, 1), m, x, y + r * 0.55, z);
    s.scale.y = 0.8;
  };
  const coneflowers = (x0, z0, w, d, n, seed) => {
    let s = seed;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const stemGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.7, 4);
    const petalGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.02, 8);
    const ctrGeo = new THREE.SphereGeometry(0.03, 6, 4);
    for (let i = 0; i < n; i++) {
      const x = x0 + rnd() * w, z = z0 + rnd() * d, y = getHeight(x, z) + 0.15;
      const hgt = 0.55 + rnd() * 0.3;
      add(stemGeo, M.shrubLight, x, y + hgt / 2, z).castShadow = false;
      add(petalGeo, M.cone, x, y + hgt, z).castShadow = false;
      add(ctrGeo, M.coneCenter, x, y + hgt + 0.02, z).castShadow = false;
    }
  };
  const bed = (x, z, w, d, ry = 0) => groundBox(x, z, w, d, 0.2, M.mulch, ry, 0.5);

  // Strip along Alice Cook's east face (west side of the lane, north of the anchor).
  bed(-378.8, -112.5, 1.6, 14.0);
  for (const [z, r] of [[-106.2, 1.5], [-109.5, 1.1], [-113.0, 1.3], [-116.8, 1.0]]) shrub(-378.9, z, r, r > 1.2 ? M.shrub : M.shrubLight);
  // Big overgrown shrub mass at Alice Cook's SE corner.
  shrub(-380.0, -103.0, 2.1, M.shrub);
  shrub(-378.6, -101.6, 1.4, M.shrubLight);

  // Rain-garden courtyard beds south-west of the anchor (between lane and dining wing).
  bed(-383.5, -96.5, 8.5, 9.0);
  bed(-381.0, -88.0, 4.5, 6.0);
  coneflowers(-386.8, -100.5, 7.0, 8.0, 70, 21);
  coneflowers(-382.8, -90.6, 3.4, 5.0, 30, 7);
  for (const [x, z, r, m] of [
    [-385.5, -98.5, 1.3, M.shrubLight], [-382.0, -94.0, 1.1, M.shrub], [-387.5, -93.5, 1.4, M.shrub],
    [-380.6, -99.5, 0.9, M.shrubLight], [-382.2, -86.4, 1.0, M.shrubLight], [-379.6, -91.0, 0.8, M.shrub],
  ]) shrub(x, z, r, m);
  // Young street trees in the beds (lindens / serviceberry).
  tree(-384.2, -95.0, 7.5, 2.4, getHeight(-384.2, -95.0) + 0.2, M.shrubLight, M.shrub);
  tree(-380.8, -86.0, 6.5, 2.0, getHeight(-380.8, -86.0) + 0.2, M.shrubLight, M.shrub);
  tree(-379.6, -121.0, 7.0, 2.2, getHeight(-379.6, -121.0) + 0.2, M.shrubLight, M.shrub);

  // Low granite seat wall edging the rain garden along the lane.
  for (let z = -101; z <= -91; z += 2.5) groundBox(-378.6, z + 1.25, 0.45, 2.52, 0.5, M.granite, 0, 0.8);

  // Bench on the courtyard walk near the dining room.
  {
    const bx = -389.5, bz = -88.5, by = getHeight(bx, bz);
    add(new THREE.BoxGeometry(1.8, 0.06, 0.45), M.wood, bx, by + 0.46, bz, 0.5);
    add(new THREE.BoxGeometry(1.8, 0.4, 0.05), M.wood, bx - 0.1, by + 0.72, bz - 0.2, 0.5);
    for (const o of [-0.75, 0.75]) add(new THREE.BoxGeometry(0.06, 0.91, 0.45), M.bronze,
      bx + o * Math.cos(0.5), by + 0.005, bz - o * Math.sin(0.5), 0.5);
  }

  // Storm drain grates at the lane edges.
  add(new THREE.BoxGeometry(0.9, 0.04, 0.5), M.bronze, -372.2, getHeight(-372.2, -100) + 0.26, -100);
  add(new THREE.BoxGeometry(0.5, 0.04, 0.9), M.bronze, CX + 2.4, getHeight(CX + 2.4, CZ - 9) + 0.26, CZ - 9);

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
        M.glow.emissiveIntensity += (glowTarget - M.glow.emissiveIntensity) * blend;
      },
    });
  }

  return { group };
}
