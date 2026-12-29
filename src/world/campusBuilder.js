import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const FOOTING = 0.55; // metres every skirt, pad & step base is embedded below the lowest ground it covers
const MAX_SKIRT = 8.0;

function isPointInPolygon(pts, x, z) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], zi = pts[i][1];
    const xj = pts[j][0], zj = pts[j][1];
    const intersect = ((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function _segmentsProperlyIntersect(ax, az, bx, bz, cx, cz, dx, dz) {
  const d1 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
  const d2 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
  if (!((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0))) return false;
  const d3 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx);
  const d4 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
  return (d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0);
}

function isBoxInPolygon(pts, cx, cz, hx, hz, angle = 0) {
  if (!isPointInPolygon(pts, cx, cz)) return false;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  // Three.js Y-rotation convention: local +X = (cosA, -sinA), local +Z = (sinA, cosA)
  const c0x = cx - hx * cosA - hz * sinA, c0z = cz + hx * sinA - hz * cosA;
  const c1x = cx + hx * cosA - hz * sinA, c1z = cz - hx * sinA - hz * cosA;
  const c2x = cx + hx * cosA + hz * sinA, c2z = cz - hx * sinA + hz * cosA;
  const c3x = cx - hx * cosA + hz * sinA, c3z = cz + hx * sinA + hz * cosA;
  if (!isPointInPolygon(pts, c0x, c0z)
    || !isPointInPolygon(pts, c1x, c1z)
    || !isPointInPolygon(pts, c2x, c2z)
    || !isPointInPolygon(pts, c3x, c3z)) {
    return false;
  }
  const corners = [[c0x, c0z], [c1x, c1z], [c2x, c2z], [c3x, c3z]];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const px = pts[i][0], pz = pts[i][1];
    // Reject if any polygon vertex lies strictly inside (or on) the OBB
    const rdx = px - cx, rdz = pz - cz;
    const lx = rdx * cosA - rdz * sinA;
    const lz = rdx * sinA + rdz * cosA;
    if (Math.abs(lx) <= hx && Math.abs(lz) <= hz) return false;

    const qx = pts[(i + 1) % n][0], qz = pts[(i + 1) % n][1];
    for (let e = 0; e < 4; e++) {
      const [ax, az] = corners[e];
      const [bx, bz] = corners[(e + 1) % 4];
      if (_segmentsProperlyIntersect(ax, az, bx, bz, px, pz, qx, qz)) return false;
    }
  }
  return true;
}

function isNonConvexRoofPolygon(pts, cx, cz, bcx, bcz, roofStyle = 'hip') {
  if (!isPointInPolygon(pts, cx, cz) || !isPointInPolygon(pts, bcx, bcz)) return true;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const px = pts[i][0];
    const pz = pts[i][1];
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (pz < minZ) minZ = pz;
    if (pz > maxZ) maxZ = pz;
    if (!isPointInPolygon(pts, (px + cx) * 0.5, (pz + cz) * 0.5)) return true;
  }
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;
  const alongX = spanX >= spanZ;
  const ridgeHalf = Math.abs(spanX - spanZ) * (roofStyle === 'gable' ? 0.42 : 0.28);
  const r0x = alongX ? cx - ridgeHalf : cx;
  const r0z = alongX ? cz : cz - ridgeHalf;
  const r1x = alongX ? cx + ridgeHalf : cx;
  const r1z = alongX ? cz : cz + ridgeHalf;
  if (!isPointInPolygon(pts, r0x, r0z) || !isPointInPolygon(pts, r1x, r1z)) return true;
  for (let i = 0; i < pts.length; i++) {
    const px = pts[i][0];
    const pz = pts[i][1];
    const useR0 = alongX ? px < cx : pz < cz;
    const rx = useR0 ? r0x : r1x;
    const rz = useR0 ? r0z : r1z;
    if (!isPointInPolygon(pts, (px + rx) * 0.5, (pz + rz) * 0.5)) return true;
  }
  return false;
}

function findInteriorRoofPoint(pts, hx, hz, angle = 0) {
  if (!pts || pts.length < 3) return null;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  let vx = 0, vz = 0;
  let area = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[(i + 1) % n];
    if (x0 < minX) minX = x0;
    if (x0 > maxX) maxX = x0;
    if (z0 < minZ) minZ = z0;
    if (z0 > maxZ) maxZ = z0;
    vx += x0;
    vz += z0;
    area += (x0 * z1 - x1 * z0);
  }
  vx /= n;
  vz /= n;
  const candidates = [
    [(minX + maxX) * 0.5, (minZ + maxZ) * 0.5],
    [vx, vz],
  ];

  // Inward-offset midpoints of the 3 longest edges
  const flip = area < 0;
  const edges = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % n];
    const [x0, z0] = flip ? p1 : p0;
    const [x1, z1] = flip ? p0 : p1;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 1.0) continue;
    // Outward normal for CCW polygon is (dz/len, -dx/len); inward normal is (-dz/len, dx/len)
    edges.push({ len, mx: (x0 + x1) * 0.5, mz: (z0 + z1) * 0.5, inx: -dz / len, inz: dx / len });
  }
  edges.sort((a, b) => b.len - a.len);
  const padA = Math.max(hx, hz) + 1.2;
  const padB = Math.max(hx, hz) + 3.6;
  for (let ei = 0; ei < Math.min(3, edges.length); ei++) {
    const e = edges[ei];
    candidates.push([e.mx + e.inx * padA, e.mz + e.inz * padA]);
    candidates.push([e.mx + e.inx * padB, e.mz + e.inz * padB]);
  }

  // 5x5 grid across bbox
  for (let gx = 0; gx < 5; gx++) {
    const fx = 0.14 + gx * 0.18;
    const x = minX + (maxX - minX) * fx;
    for (let gz = 0; gz < 5; gz++) {
      const fz = 0.14 + gz * 0.18;
      const z = minZ + (maxZ - minZ) * fz;
      candidates.push([x, z]);
    }
  }

  for (const [cx, cz] of candidates) {
    if (isBoxInPolygon(pts, cx, cz, hx, hz, angle)) return [cx, cz];
  }
  return null;
}

function findInteriorRoofPoints(pts, hx, hz, maxCount = 3, minSep = 8.0, angle = 0) {
  if (!pts || pts.length < 3 || maxCount <= 0) return [];
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  let vx = 0, vz = 0;
  let area = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[(i + 1) % n];
    if (x0 < minX) minX = x0;
    if (x0 > maxX) maxX = x0;
    if (z0 < minZ) minZ = z0;
    if (z0 > maxZ) maxZ = z0;
    vx += x0;
    vz += z0;
    area += (x0 * z1 - x1 * z0);
  }
  vx /= n;
  vz /= n;
  const candidates = [
    [(minX + maxX) * 0.5, (minZ + maxZ) * 0.5],
    [vx, vz],
  ];

  const flip = area < 0;
  const edges = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % n];
    const [x0, z0] = flip ? p1 : p0;
    const [x1, z1] = flip ? p0 : p1;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 1.0) continue;
    edges.push({ len, mx: (x0 + x1) * 0.5, mz: (z0 + z1) * 0.5, inx: -dz / len, inz: dx / len });
  }
  edges.sort((a, b) => b.len - a.len);
  const padA = Math.max(hx, hz) + 1.2;
  const padB = Math.max(hx, hz) + 3.6;
  for (let ei = 0; ei < Math.min(3, edges.length); ei++) {
    const e = edges[ei];
    candidates.push([e.mx + e.inx * padA, e.mz + e.inz * padA]);
    candidates.push([e.mx + e.inx * padB, e.mz + e.inz * padB]);
  }

  for (let gx = 0; gx < 5; gx++) {
    const fx = 0.14 + gx * 0.18;
    const x = minX + (maxX - minX) * fx;
    for (let gz = 0; gz < 5; gz++) {
      const fz = 0.14 + gz * 0.18;
      const z = minZ + (maxZ - minZ) * fz;
      candidates.push([x, z]);
    }
  }

  const minSepSq = minSep * minSep;
  const selected = [];
  for (const [cx, cz] of candidates) {
    if (!isBoxInPolygon(pts, cx, cz, hx, hz, angle)) continue;
    let clear = true;
    for (let i = 0; i < selected.length; i++) {
      const dx = cx - selected[i][0];
      const dz = cz - selected[i][1];
      if (dx * dx + dz * dz < minSepSq) {
        clear = false;
        break;
      }
    }
    if (clear) {
      selected.push([cx, cz]);
      if (selected.length >= maxCount) break;
    }
  }
  return selected;
}

function heightCanvasToNormalTexture(heightCanvas, w, h, strength = 2.2) {
  const cn = document.createElement('canvas');
  cn.width = w;
  cn.height = h;
  const nctx = cn.getContext('2d');
  const hctx = heightCanvas && heightCanvas.getContext ? heightCanvas.getContext('2d') : null;
  const srcImg = hctx && hctx.getImageData ? hctx.getImageData(0, 0, w, h) : null;
  const src = srcImg && srcImg.data ? srcImg.data : null;
  const outImg = nctx.createImageData(w, h);
  const out = outImg.data;
  const totalBytes = w * h * 4;

  let minVal = 255;
  let maxVal = 0;
  if (src && src.length >= totalBytes) {
    for (let i = 0; i < totalBytes; i += 4) {
      const v = src[i];
      if (v < minVal) minVal = v;
      if (v > maxVal) maxVal = v;
    }
  }

  if (!src || src.length < totalBytes || maxVal === minVal) {
    for (let i = 0; i < totalBytes; i += 4) {
      out[i] = 128;
      out[i + 1] = 128;
      out[i + 2] = 255;
      out[i + 3] = 255;
    }
  } else {
    const inv255 = 1 / 255;
    for (let y = 0; y < h; y++) {
      const rowM = ((y - 1 + h) % h) * w;
      const row0 = y * w;
      const rowP = ((y + 1) % h) * w;
      for (let x = 0; x < w; x++) {
        const xm = (x - 1 + w) % w;
        const xp = (x + 1) % w;
        const tl = src[(rowM + xm) * 4] * inv255;
        const tc = src[(rowM + x) * 4] * inv255;
        const tr = src[(rowM + xp) * 4] * inv255;
        const ml = src[(row0 + xm) * 4] * inv255;
        const mr = src[(row0 + xp) * 4] * inv255;
        const bl = src[(rowP + xm) * 4] * inv255;
        const bc = src[(rowP + x) * 4] * inv255;
        const br = src[(rowP + xp) * 4] * inv255;
        const gx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
        const gy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
        const nx = -gx * strength;
        const ny = -gy * strength;
        const nz = 1.0;
        const invLen = 1.0 / Math.hypot(nx, ny, nz);
        const idx = (row0 + x) * 4;
        out[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
        out[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
        out[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
        out[idx + 3] = 255;
      }
    }
  }

  nctx.putImageData(outImg, 0, 0);
  const normalMap = new THREE.CanvasTexture(cn);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.anisotropy = 4;
  normalMap.colorSpace = THREE.NoColorSpace;
  return normalMap;
}

function createFacadeTextures(wallHex, trimHex, windowStyle) {
  const W = 512;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const ce = document.createElement('canvas');
  ce.width = W;
  ce.height = H;
  const ectx = ce.getContext('2d');
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, W, H);

  // Companion PBR height (bumpMap) & roughness (roughnessMap) canvases (linear NoColorSpace)
  const cb = document.createElement('canvas');
  cb.width = W;
  cb.height = H;
  const bctx = cb.getContext('2d');
  bctx.fillStyle = 'rgb(185,185,185)';
  bctx.fillRect(0, 0, W, H);

  const cr = document.createElement('canvas');
  cr.width = W;
  cr.height = H;
  const rctx = cr.getContext('2d');
  rctx.fillStyle = 'rgb(228,228,228)';
  rctx.fillRect(0, 0, W, H);

  const gray = (v) => `rgb(${v},${v},${v})`;
  const paintPBR = (x, y, w, h, bVal, rVal) => {
    if (bVal !== null) {
      bctx.fillStyle = gray(bVal);
      bctx.fillRect(x, y, w, h);
    }
    if (rVal !== null) {
      rctx.fillStyle = gray(rVal);
      rctx.fillRect(x, y, w, h);
    }
  };

  // Detect reddish/terracotta brick wall colors so Gothic/Romanesque/Classical red-brick halls get brick masonry instead of gray fieldstone
  const parseHexRgb = (hex) => {
    const h = (hex || '#b8ae9e').replace('#', '');
    if (h.length !== 6) return [180, 170, 155];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  };
  const [wr, wg, wb] = parseHexRgb(wallHex);
  const isRedBrickWall = wr > wg + 22 && wr > wb + 28;

  // Mask opaque mullions/muntins/transoms out of the emissive map so frames NEVER glow at night
  const maskEmissiveRect = (x, y, w, h) => {
    ectx.fillStyle = '#000000';
    ectx.fillRect(x, y, w, h);
  };

  // Multi-stepped molded limestone stringcourse with sunlit lip, ashlar joints, optional dentils, drip undercut & PBR relief
  const paintStringcourse = (y, bandH, shadowH, hasDentils = false) => {
    // (1) Cut-stone face with subtle top-to-bottom sunlit limestone gradient
    ctx.fillStyle = trimHex;
    ctx.fillRect(0, y, W, bandH);
    const faceGrad = ctx.createLinearGradient(0, y, 0, y + bandH);
    faceGrad.addColorStop(0, 'rgba(255,250,238,0.14)');
    faceGrad.addColorStop(0.55, 'rgba(255,255,255,0)');
    faceGrad.addColorStop(1, 'rgba(32,26,20,0.14)');
    ctx.fillStyle = faceGrad;
    ctx.fillRect(0, y, W, bandH);
    // (2) Crisper warm-ivory sunlit upper bevel lip + 1px lower chamfer line
    ctx.fillStyle = 'rgba(255,251,240,0.44)';
    ctx.fillRect(0, y, W, 2);
    ctx.fillStyle = 'rgba(255,254,248,0.28)';
    ctx.fillRect(0, y, W, 1);
    if (bandH >= 4) {
      ctx.fillStyle = 'rgba(34,28,22,0.34)';
      ctx.fillRect(0, y + bandH - 1, W, 1);
    }
    // (3) Stronger PBR relief between molded upper lip, dressed ashlar face & lower chamfer
    paintPBR(0, y, W, 2, 254, 186);
    paintPBR(0, y + 2, W, Math.max(1, bandH - 3), 232, 218);
    if (bandH >= 4) {
      paintPBR(0, y + bandH - 1, W, 1, 168, 228);
    }
    // Subtle vertical ashlar joint ticks every 56px (painted after base PBR so joint grooves keep crisp relief)
    const jointStep = 56;
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    for (let jx = 24; jx < W; jx += jointStep) {
      ctx.fillRect(jx, y + 1, 1.5, bandH - 1);
      ctx.fillStyle = 'rgba(255,252,244,0.16)';
      ctx.fillRect(jx + 1.5, y + 2, 1, Math.max(1, bandH - 3));
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      paintPBR(jx, y + 1, 1.5, Math.max(1, bandH - 1), 62, 244);
    }
    // (4) Optional classical dentil rhythm blocks along lower edge
    if (hasDentils) {
      const dentH = 4;
      const dentY = y + bandH;
      for (let dx = 4; dx < W; dx += 16) {
        ctx.fillStyle = trimHex;
        ctx.fillRect(dx, dentY, 9, dentH);
        ctx.fillStyle = 'rgba(255,252,244,0.24)';
        ctx.fillRect(dx, dentY, 9, 1);
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.fillRect(dx + 9, dentY, 7, dentH);
        paintPBR(dx, dentY, 9, dentH, 242, 206);
        paintPBR(dx + 9, dentY, 7, dentH, 74, 236);
      }
      // (5) Crisp 2px drip-edge undercut + cast shadow gradient below dentils
      const underY = dentY + dentH;
      ctx.fillStyle = 'rgba(0,0,0,0.62)';
      ctx.fillRect(0, underY, W, 2);
      paintPBR(0, underY, W, 2, 22, 244);
      const sGrad = ctx.createLinearGradient(0, underY + 2, 0, underY + 2 + shadowH);
      sGrad.addColorStop(0, 'rgba(0,0,0,0.44)');
      sGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sGrad;
      ctx.fillRect(0, underY + 2, W, shadowH);
      // (6) Mask emissive across band + dentils
      maskEmissiveRect(0, y, W, bandH + dentH + 2);
    } else {
      // (5) Crisp 2px drip-edge undercut + vertical linear-gradient cast shadow
      const underY = y + bandH;
      ctx.fillStyle = 'rgba(0,0,0,0.62)';
      ctx.fillRect(0, underY, W, 2);
      paintPBR(0, underY, W, 2, 22, 244);
      const sGrad = ctx.createLinearGradient(0, underY + 2, 0, underY + 2 + shadowH);
      sGrad.addColorStop(0, 'rgba(0,0,0,0.44)');
      sGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sGrad;
      ctx.fillRect(0, underY + 2, W, shadowH);
      // (6) Mask emissive across band
      maskEmissiveRect(0, y, W, bandH + 2);
    }
  };

  // Shared proud window sill helper: 2px sunlit top bevel (bVal 252), deep drip undercut (bVal 24) & cast-shadow AO gradient
  const paintSill = (x, y, w, h, color = trimHex, shadowH = 7) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255,252,244,0.38)';
    ctx.fillRect(x, y, w, 2);
    paintPBR(x, y + 2, w, Math.max(1, h - 2), 244, 214);
    paintPBR(x, y, w, 2, 252, 206);
    const underY = y + h;
    ctx.fillStyle = 'rgba(0,0,0,0.68)';
    ctx.fillRect(x, underY, w, 2.5);
    paintPBR(x, underY, w, 2.5, 24, 242);
    paintPBR(x, underY + 2.5, w, 2, 112, 236);
    const sGrad = ctx.createLinearGradient(0, underY + 2, 0, underY + 2 + shadowH);
    sGrad.addColorStop(0, 'rgba(0,0,0,0.54)');
    sGrad.addColorStop(0.45, 'rgba(0,0,0,0.22)');
    sGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sGrad;
    ctx.fillRect(x, underY + 2, w, shadowH);
    maskEmissiveRect(x, y, w, h + 3);
  };

  // Shared proud mullion/muntin/transom helper: height 208-232 with 1.5-2px sunlit top/left bevel, shadow edge & roughness >= 140 (or anodized cap 92-112 when allowAnodized)
  const paintMullion = (x, y, w, h, fillCol, bVal = 216, rVal = 158, isHoriz = false, allowAnodized = false) => {
    const safeR = allowAnodized ? Math.max(92, rVal) : Math.max(140, rVal);
    const noseR = allowAnodized ? Math.max(92, safeR - 14) : safeR;
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    if (isHoriz) {
      ctx.fillRect(x, y + h, w, 1.8);
    } else {
      ctx.fillRect(x + w, y, 1.8, h);
    }
    ctx.fillStyle = fillCol;
    ctx.fillRect(x, y, w, h);
    const bev = isHoriz ? Math.min(1.6, h * 0.45) : Math.min(1.6, w * 0.45);
    ctx.fillStyle = allowAnodized ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.26)';
    if (isHoriz) {
      ctx.fillRect(x, y, w, bev);
    } else {
      ctx.fillRect(x, y, bev, h);
    }
    paintPBR(x, y, w, h, bVal, safeR);
    if (isHoriz) {
      paintPBR(x, y, w, bev, Math.min(232, bVal + 6), noseR);
    } else {
      paintPBR(x, y, bev, h, Math.min(232, bVal + 6), noseR);
    }
  };

  // Helper: realistic sky-reflective architectural glass pane with 3D recessed reveal, subtle interior blinds/depth & varied night glow
  const fillGlass = (x, y, w, h, tintTop = '#5b7ea1', tintBot = '#283d54', lit = false, opts = {}) => {
    const {
      blindFrac = 0,
      emissiveColor = '#ffe0a3',
      inset = 2,
      deepReveal = 0.38,
      sheenAlpha = 0.16,
    } = opts;

    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, tintTop);
    grad.addColorStop(0.58, tintBot);
    grad.addColorStop(1, '#16222e');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Subtle interior depth: darker room ceiling & faint warm desk/wall hint in lower half
    ctx.fillStyle = 'rgba(12, 18, 26, 0.24)';
    ctx.fillRect(x, y + h * 0.14, w, h * 0.22);
    ctx.fillStyle = 'rgba(210, 188, 152, 0.08)';
    ctx.fillRect(x + w * 0.1, y + h * 0.56, w * 0.8, h * 0.32);

    // Optional partially pulled interior roller/Venetian blind with varied slat contrast for crisp mid/far mips
    if (blindFrac > 0.05) {
      const bh = h * blindFrac;
      ctx.fillStyle = 'rgba(226, 218, 202, 0.34)';
      ctx.fillRect(x, y, w, bh);
      for (let by = y + 2.5, si = 0; by < y + bh - 1.5; by += 3.5, si++) {
        ctx.fillStyle = (si & 1) ? 'rgba(255, 248, 232, 0.16)' : 'rgba(20, 24, 30, 0.28)';
        ctx.fillRect(x, by, w, 1.2);
      }
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.fillRect(x, y + bh - 2, w, 2.5);
    }

    // Subtle diagonal sky reflection streak
    ctx.fillStyle = `rgba(218, 238, 255, ${sheenAlpha})`;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.12, y);
    ctx.lineTo(x + w * 0.44, y);
    ctx.lineTo(x + w * 0.14, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();

    // Deep 3D recessed shadow reveal under lintel and along side jambs with smooth AO falloff
    const topSh = Math.max(6.5, h * 0.17);
    const sideSh = Math.max(3.5, w * 0.11);
    const topGrad = ctx.createLinearGradient(x, y, x, y + topSh);
    topGrad.addColorStop(0, `rgba(0, 0, 0, ${Math.min(0.80, deepReveal + 0.30)})`);
    topGrad.addColorStop(0.38, `rgba(0, 0, 0, ${Math.min(0.46, deepReveal * 0.92)})`);
    topGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(x, y, w, topSh);
    const leftGrad = ctx.createLinearGradient(x, y, x + sideSh, y);
    leftGrad.addColorStop(0, `rgba(0, 0, 0, ${Math.min(0.68, deepReveal + 0.20)})`);
    leftGrad.addColorStop(0.5, `rgba(0, 0, 0, ${Math.min(0.30, deepReveal * 0.62)})`);
    leftGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(x, y, sideSh, h);
    const rightW = sideSh * 0.78;
    const rightGrad = ctx.createLinearGradient(x + w, y, x + w - rightW, y);
    rightGrad.addColorStop(0, `rgba(0, 0, 0, ${Math.min(0.56, deepReveal + 0.08)})`);
    rightGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rightGrad;
    ctx.fillRect(x + w - rightW, y, rightW, h);
    // Faint sky bounce highlight along bottom interior sill edge
    ctx.fillStyle = 'rgba(220, 235, 250, 0.15)';
    ctx.fillRect(x, y + h - 2, w, 2);

    // PBR: deeply recessed window glass (~36) with strong inner-reveal bump drop (~14) & glossy sky-reflective roughness (~36)
    bctx.fillStyle = 'rgb(36,36,36)';
    bctx.fillRect(x, y, w, h);
    bctx.fillStyle = 'rgb(14,14,14)';
    bctx.fillRect(x, y, w, Math.max(3.5, topSh * 0.65));
    bctx.fillRect(x, y, Math.max(2.5, sideSh * 0.70), h);
    bctx.fillRect(x + w - Math.max(2, sideSh * 0.50), y, Math.max(2, sideSh * 0.50), h);

    rctx.fillStyle = 'rgb(36,36,36)';
    rctx.fillRect(x, y, w, h);
    if (blindFrac > 0.05) {
      const bh = h * blindFrac;
      rctx.fillStyle = 'rgb(56,56,56)';
      rctx.fillRect(x, y, w, bh);
      bctx.fillStyle = 'rgb(58,58,58)';
      bctx.fillRect(x, y, w, bh);
    }

    const litStrength = typeof lit === 'number' ? lit : (lit ? 1.0 : 0);
    if (litStrength > 0) {
      const ex = x + inset;
      const ey = y + inset + 1;
      const ew = Math.max(2, w - inset * 2);
      const eh = Math.max(2, h - inset * 2 - 1);
      const eGrad = ectx.createLinearGradient(ex, ey, ex, ey + eh);
      eGrad.addColorStop(0, '#c98c44');
      eGrad.addColorStop(0.35, emissiveColor);
      eGrad.addColorStop(1, emissiveColor);
      ectx.save();
      ectx.globalAlpha = litStrength;
      ectx.fillStyle = eGrad;
      ectx.fillRect(ex, ey, ew, eh);
      // Dim the upper zone if interior blinds are partially lowered
      if (blindFrac > 0.05) {
        ectx.fillStyle = 'rgba(0, 0, 0, 0.52)';
        ectx.fillRect(ex, ey, ew, eh * blindFrac);
      }
      ectx.restore();
    }
  };

  // Warm golden-amber dusk interior lamp palette + deterministic 2-tier room occupancy (~38-42% lit)
  const lampColors = ['#ffca6e', '#ffd98a', '#ffb95c', '#ffe4ad', '#fff0cc'];
  const modernLampColors = ['#ffd98a', '#ffca6e', '#ffe4ad', '#ffb95c', '#fff0cc'];
  const litLevel = (hash) => {
    const m = ((hash % 12) + 12) % 12;
    if (m === 0 || m === 4 || m === 8) return 1.0;
    if (m === 2 || m === 7) return 0.45;
    return 0;
  };

  // Base wall color
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, W, H);

  // 1. Era-authentic base wall surface texture (+ matching height/normal & roughnessMap PBR contrast)
  if ((windowStyle === 'gothic_lancet' || windowStyle === 'roman_arched') && !isRedBrickWall) {
    // Coursed Ithaca Llenroc fieldstone ashlar blocks: deeply recessed matte mortar vs burnished stone faces
    const tones = ['rgba(166,156,138,0.54)', 'rgba(132,124,110,0.50)', 'rgba(184,172,150,0.48)', 'rgba(112,108,98,0.50)'];
    const bHeights = [224, 200, 240, 190];
    const rVals = [192, 208, 186, 216];
    bctx.fillStyle = 'rgb(42,42,42)';
    bctx.fillRect(0, 0, W, H);
    rctx.fillStyle = 'rgb(248,248,248)';
    rctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 12) {
      let x = ((y / 12) % 2) * -18;
      let idx = y;
      while (x < W) {
        const bw = 24 + ((idx * 17) % 30);
        ctx.fillStyle = tones[idx % tones.length];
        ctx.fillRect(x + 1.5, y + 1.5, bw - 3, 9.5);
        // Subtle sunlit upper bevel & shadowed lower lip per fieldstone block
        ctx.fillStyle = 'rgba(255,250,240,0.13)';
        ctx.fillRect(x + 1.5, y + 1.5, bw - 3, 1.2);
        ctx.fillStyle = 'rgba(20,18,15,0.28)';
        ctx.fillRect(x, y + 1.5, 1.5, 9.5);
        bctx.fillStyle = gray(bHeights[idx % bHeights.length]);
        bctx.fillRect(x + 1.5, y + 1.5, bw - 3, 9);
        rctx.fillStyle = gray(rVals[idx % rVals.length]);
        rctx.fillRect(x + 1.5, y + 1.5, bw - 3, 9.5);
        x += bw;
        idx++;
      }
      // Deeply recessed horizontal mortar trench with warm-lime highlight edge
      ctx.fillStyle = 'rgba(24,20,16,0.34)';
      ctx.fillRect(0, y, W, 1.2);
      ctx.fillStyle = 'rgba(236,228,210,0.34)';
      ctx.fillRect(0, y + 1.1, W, 0.9);
      bctx.fillStyle = 'rgb(38,38,38)';
      bctx.fillRect(0, y, W, 1.8);
      rctx.fillStyle = 'rgb(248,248,248)';
      rctx.fillRect(0, y, W, 1.8);
    }
  } else if (windowStyle === 'brick_punched' || windowStyle === 'tudor_brick' || isRedBrickWall) {
    // Kiln-fired Ithaca terracotta brick courses: 6 subtle kiln tones (clinker headers + warm ochre/salmon stretchers), recessed mortar variation & lime efflorescence flecks
    const bTones = [
      'rgba(0,0,0,0.14)',
      'rgba(255,206,142,0.12)',
      'rgba(46,12,8,0.22)',
      'rgba(242,158,128,0.11)',
      'rgba(82,18,12,0.16)',
      'rgba(26,12,8,0.10)',
    ];
    const bHeights = [216, 230, 202, 224, 210, 220];
    const rVals = [196, 204, 186, 214, 224, 210];
    bctx.fillStyle = 'rgb(42,42,42)';
    bctx.fillRect(0, 0, W, H);
    rctx.fillStyle = 'rgb(246,246,246)';
    rctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 8) {
      const courseIdx = y / 8;
      const off = (courseIdx % 2) * 12;
      const courseVar = (courseIdx * 11 + 3) % 5;
      for (let x = -12; x < W; x += 24) {
        const brickHash = Math.abs((x * 7 + y * 13) ^ (x * 3 + y * 5));
        const ti = brickHash % 6;
        const bx = x + off;
        ctx.fillStyle = bTones[ti];
        ctx.fillRect(bx + 1.2, y + 1.2, 21.6, 5.8);
        // Vertical head-joint mortar with subtle recession & roughness micro-variation
        const hjTone = (brickHash & 1) ? 'rgba(230,220,200,0.24)' : 'rgba(216,204,186,0.20)';
        ctx.fillStyle = hjTone;
        ctx.fillRect(bx, y + 1.2, 1.2, 5.8);
        bctx.fillStyle = gray(36 + (brickHash & 3) * 4);
        bctx.fillRect(bx, y + 1.2, 1.2, 5.8);
        rctx.fillStyle = gray(240 + (brickHash & 3) * 2);
        rctx.fillRect(bx, y + 1.2, 1.2, 5.8);
        bctx.fillStyle = gray(bHeights[ti]);
        bctx.fillRect(bx + 1.2, y + 1.2, 21.6, 5.8);
        rctx.fillStyle = gray(rVals[ti]);
        rctx.fillRect(bx + 1.2, y + 1.2, 21.6, 5.8);
        // Delicate lime-mortar efflorescence flecks along select bed joints
        if (brickHash % 9 === 0) {
          ctx.fillStyle = 'rgba(240,234,220,0.18)';
          ctx.fillRect(bx + 3.0, y + 1.1, 7.2, 1.3);
          rctx.fillStyle = 'rgb(246,246,246)';
          rctx.fillRect(bx + 3.0, y + 1.1, 7.2, 1.3);
        }
      }
      // Crisp recessed mortar bed-joint with per-course depth/roughness micro-variation & warm-lime highlight edge
      ctx.fillStyle = courseVar === 0 ? 'rgba(20,8,5,0.30)' : 'rgba(24,10,6,0.25)';
      ctx.fillRect(0, y, W, 0.9);
      ctx.fillStyle = 'rgba(232,222,204,0.28)';
      ctx.fillRect(0, y + 0.8, W, 0.8);
      bctx.fillStyle = gray(34 + courseVar * 4);
      bctx.fillRect(0, y, W, 1.4);
      rctx.fillStyle = gray(240 + courseVar * 2);
      rctx.fillRect(0, y, W, 1.4);
    }
  } else if (windowStyle === 'barn_timber') {
    // Vertical board-and-batten timber siding with subtle wood plank variation
    rctx.fillStyle = 'rgb(230,230,230)';
    rctx.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 16) {
      const isDark = ((x / 16) % 3 === 0);
      ctx.fillStyle = isDark ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.04)';
      ctx.fillRect(x, 0, 14, H);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x + 14, 0, 2, H);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x + 12, 0, 1, H);
      paintPBR(x, 0, 12, H, isDark ? 196 : 206, isDark ? 234 : 226);
      paintPBR(x + 12, 0, 2, H, 224, 218);
      paintPBR(x + 14, 0, 2, H, 85, 242);
    }
  } else if (windowStyle === 'double_hung') {
    // Horizontal residential clapboard siding with crisp bevel shadows
    rctx.fillStyle = 'rgb(220,220,220)';
    rctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 10) {
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(0, y + 8, W, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, y, W, 1);
      paintPBR(0, y, W, 3, 192, 220);
      paintPBR(0, y + 3, W, 5, 216, 216);
      paintPBR(0, y + 8, W, 2, 86, 236);
    }
  } else if (windowStyle === 'brutalist_slit' || windowStyle === 'windowless') {
    // Board-formed / bush-hammered precast concrete panels with tie-rod joints
    bctx.fillStyle = 'rgb(198,198,198)';
    bctx.fillRect(0, 0, W, H);
    rctx.fillStyle = 'rgb(234,234,234)';
    rctx.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 32) {
      ctx.fillStyle = 'rgba(0,0,0,0.13)';
      ctx.fillRect(x, 0, 2, H);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(x + 2, 0, 2, H);
      paintPBR(x, 0, 2, H, 90, 242);
      paintPBR(x + 2, 0, 2, H, 214, 228);
    }
    for (let y = 0; y < H; y += 64) {
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(0, y, W, 2);
      paintPBR(0, y, W, 2, 88, 242);
    }
  } else if (windowStyle === 'modern_curtain' || windowStyle === 'modern_panel' || windowStyle === 'midcentury_ribbon') {
    // Crisp architectural metal/composite rainscreen panel seams with subtle panel tone variation
    bctx.fillStyle = 'rgb(196,196,196)';
    bctx.fillRect(0, 0, W, H);
    rctx.fillStyle = 'rgb(206,206,206)';
    rctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 64) {
      for (let x = 0; x < W; x += 64) {
        if (((x + y) / 64) % 2 === 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.03)';
          ctx.fillRect(x, y, 64, 64);
          paintPBR(x, y, 64, 64, 202, 198);
        }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.11)';
      ctx.fillRect(0, y, W, 2);
      paintPBR(0, y, W, 2, 96, 228);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.09)';
    for (let x = 0; x < W; x += 32) {
      ctx.fillRect(x, 0, 1, H);
      paintPBR(x, 0, 1.5, H, 102, 226);
    }
  } else {
    // Cut Indiana limestone ashlar courses (classical_tall, art_deco_stone)
    bctx.fillStyle = 'rgb(218,218,218)';
    bctx.fillRect(0, 0, W, H);
    rctx.fillStyle = 'rgb(212,212,212)';
    rctx.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 16) {
      const off = ((y / 16) % 2) * 24;
      for (let x = -24; x < W; x += 48) {
        const jx = x + off;
        ctx.fillStyle = 'rgba(0,0,0,0.11)';
        ctx.fillRect(jx, y + 1.5, 1.3, 14.5);
        ctx.fillStyle = 'rgba(255,250,240,0.11)';
        ctx.fillRect(jx + 1.3, y + 1.5, 1, 14.5);
        paintPBR(jx, y + 1.5, 1.3, 14.5, 48, 246);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(0, y, W, 1.6);
      ctx.fillStyle = 'rgba(255,250,240,0.14)';
      ctx.fillRect(0, y + 1.6, W, 1.1);
      paintPBR(0, y, W, 1.6, 46, 248);
      paintPBR(0, y + 1.6, W, 1.5, 228, 204);
    }
  }

  // 2. Style-specific real Cornell fenestration (zero generic black rectangles, strict ectx clipping & mullion masking!)
  if (windowStyle === 'windowless') {
    // Vertical architectural precast ribs (Bradfield / utilities)
    for (let x = 0; x < W; x += 28) {
      ctx.fillStyle = 'rgba(0,0,0,0.20)';
      ctx.fillRect(x, 0, 6, H);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x + 6, 0, 3, H);
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(x + 9, 0, 3, H);
      paintPBR(x, 0, 6, H, 88, 240);
      paintPBR(x + 6, 0, 6, H, 232, 224);
    }
  } else if (windowStyle === 'greenhouse_glass') {
    // Plant Science / Muenscher Glasshouse: bright sky-reflective panes with interior botanical depth & white steel glazing bars
    fillGlass(0, 0, W, H, '#a6cde8', '#6e9ab8', false, { deepReveal: 0.14, sheenAlpha: 0.22 });
    // Subtle greenhouse foliage/bench depth in lower third behind glass
    ctx.fillStyle = 'rgba(48, 86, 56, 0.24)';
    ctx.fillRect(0, H - 150, W, 94);
    // Faint diagonal interior steel truss shadow
    ctx.strokeStyle = 'rgba(30, 50, 68, 0.16)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = -H; x < W; x += 128) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 128, H - 56);
    }
    ctx.stroke();
    // Subtle botanical grow-light glow on select lower panes (strictly masked by glazing bars & knee wall!)
    ectx.fillStyle = '#c8a66a';
    for (let x = 0; x < W; x += 48) {
      ectx.fillRect(x + 4, H - 240, 18, 178);
    }
    // Crisp white steel glazing bars + subtle cast shadow
    for (let x = 0; x < W; x += 24) {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x + 3, 0, 2, H);
      ctx.fillStyle = '#edf3f7';
      ctx.fillRect(x, 0, 3, H);
      paintPBR(x, 0, 3, H, 195, 152);
      maskEmissiveRect(x - 1, 0, 6, H);
    }
    for (let y = 0; y < H; y += 48) {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(0, y + 4, W, 2);
      ctx.fillStyle = '#edf3f7';
      ctx.fillRect(0, y, W, 4);
      paintPBR(0, y, W, 4, 195, 152);
      maskEmissiveRect(0, y - 1, W, 7);
    }
    // Masonry/metal greenhouse knee wall at base
    ctx.fillStyle = '#cfd6dc';
    ctx.fillRect(0, H - 56, W, 56);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, H - 56, W, 4);
    paintPBR(0, H - 56, W, 56, 224, 218);
    maskEmissiveRect(0, H - 58, W, 58);
  } else if (windowStyle === 'modern_curtain') {
    // Contemporary full-height bright sky-reflective glass curtain wall (Gates, Duffield, Tang, Fischell, Morrison Dining)
    const floors = 3;
    const fH = H / floors;
    for (let r = 0; r < floors; r++) {
      const y0 = r * fH;
      // Dark metallic floor-slab spandrel + silver anodized cap
      ctx.fillStyle = '#232b34';
      ctx.fillRect(0, y0, W, 15);
      ctx.fillStyle = '#a8b8c8';
      ctx.fillRect(0, y0 + 15, W, 3);
      paintPBR(0, y0, W, 15, 192, 114);
      paintPBR(0, y0 + 15, W, 3, 228, 96);
      maskEmissiveRect(0, y0, W, 19);
      const wy = y0 + 18;
      const wh = fH - 18;
      const panes = 6;
      const pW = W / panes;
      for (let col = 0; col < panes; col++) {
        const px = col * pW;
        const lit = litLevel(r * 11 + col * 7);
        const blindFrac = ((r * 5 + col * 3) % 4 === 0) ? 0.34 : (((r + col) % 3 === 0) ? 0.16 : 0);
        const lamp = modernLampColors[(r * 3 + col) % modernLampColors.length];
        fillGlass(px + 2.5, wy, pW - 5, wh, '#96cdf2', '#4778a1', lit, {
          blindFrac,
          emissiveColor: lamp,
          inset: 2,
          deepReveal: 0.28,
          sheenAlpha: 0.22,
        });
        // Horizontal architectural anodized transom cap at upper quarter (crisp cap nose 94-108 roughness, proud 224-230 bump)
        const ty = wy + wh * 0.24;
        paintMullion(px, ty, pW, 3.2, '#2b3440', 224, 108, true, true);
        // Vertical razor-thin anodized aluminum mullion
        paintMullion(px, wy, 3.2, wh, '#2b3440', 224, 104, false, true);
        // Strictly mask mullions & transom out of emissive map
        if (lit) {
          maskEmissiveRect(px, ty - 1, pW, 5);
          maskEmissiveRect(px - 1, wy, 5, wh);
          maskEmissiveRect(px + pW - 2, wy, 4, wh);
        }
      }
    }
  } else if (windowStyle === 'modern_panel') {
    // Contemporary architectural rainscreen panels with 2 panoramic glass bays per floor (Weill, Physical Sciences, Bowers, Klarman, NCRE)
    const floors = 3;
    const fH = H / floors;
    for (let r = 0; r < floors; r++) {
      const y0 = r * fH;
      // Crisp floor-joint reveal with upper bevel & cast drop shadow
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(0, y0, W, 1.5);
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(0, y0 + 1.5, W, 3.5);
      const mpGrad = ctx.createLinearGradient(0, y0 + 5, 0, y0 + 12);
      mpGrad.addColorStop(0, 'rgba(0,0,0,0.22)');
      mpGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mpGrad;
      ctx.fillRect(0, y0 + 5, W, 7);
      paintPBR(0, y0, W, 1.5, 224, 198);
      paintPBR(0, y0 + 1.5, W, 3.5, 76, 232);
      maskEmissiveRect(0, y0, W, 6);
      const wy = y0 + 26;
      const wh = fH - 46;
      const bays = 2;
      const bW = W / bays;
      for (let col = 0; col < bays; col++) {
        const bx = col * bW + 22;
        const bw = bW - 44;
        const lit = litLevel(r * 7 + col * 5);
        const blindFrac = ((r * 3 + col) % 3 === 0) ? 0.28 : 0;
        const lamp = modernLampColors[(r * 2 + col * 3) % modernLampColors.length];
        // Deep recessed dark-anodized surround + proud anodized sill with drip undercut & cast shadow
        ctx.fillStyle = '#1d232a';
        ctx.fillRect(bx - 6, wy - 6, bw + 12, wh + 10);
        paintPBR(bx - 6, wy - 6, bw + 12, wh + 10, 170, 158);
        paintSill(bx - 7, wy + wh + 2, bw + 14, 5, '#2b333c', 6);
        fillGlass(bx, wy, bw, wh, '#82b6dc', '#365c7e', lit, {
          blindFrac,
          emissiveColor: lamp,
          inset: 2,
          deepReveal: 0.36,
          sheenAlpha: 0.2,
        });
        // Warm wood interior ceiling soffit visible at top of contemporary glass bay (dimmed in emissive)
        ctx.fillStyle = 'rgba(218, 172, 118, 0.34)';
        ctx.fillRect(bx, wy, bw, 13);
        if (lit) {
          ectx.fillStyle = 'rgba(0,0,0,0.68)';
          ectx.fillRect(bx, wy, bw, 13);
        }
        // Asymmetric slim anodized bronze/silver mullions + lower transom cap (proud 222-230 bump, crisp 94-112 cap nose roughness)
        const m1 = bx + bw * 0.32;
        const m2 = bx + bw * 0.68;
        const ty = wy + wh * 0.72;
        paintMullion(m1, wy, 3.5, wh, trimHex, 224, 108, false, true);
        paintMullion(m2, wy, 3.5, wh, trimHex, 224, 108, false, true);
        paintMullion(bx, ty, bw, 3.2, trimHex, 222, 110, true, true);
        // Strictly mask mullions & transom out of emissive map
        if (lit) {
          maskEmissiveRect(m1 - 1, wy, 5.5, wh);
          maskEmissiveRect(m2 - 1, wy, 5.5, wh);
          maskEmissiveRect(bx, ty - 1, bw, 5);
        }
      }
    }
  } else if (windowStyle === 'midcentury_ribbon') {
    // 1950s-60s Cornell Engineering/Science Quad: continuous horizontal ribbon glass + teal enameled spandrels + hopper transoms
    const floors = 3;
    const fH = H / floors;
    for (let r = 0; r < floors; r++) {
      const y0 = r * fH;
      // Solid concrete/masonry ribbon band + sharpened drip reveal + silver aluminum drip sill
      ctx.fillStyle = wallHex;
      ctx.fillRect(0, y0, W, 36);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(0, y0, W, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.40)';
      ctx.fillRect(0, y0 + 34, W, 3);
      ctx.fillStyle = '#d4dce3';
      ctx.fillRect(0, y0 + 37, W, 5);
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(0, y0 + 42, W, 2.5);
      paintPBR(0, y0, W, 34, 224, 228);
      paintPBR(0, y0 + 34, W, 3, 82, 232);
      paintPBR(0, y0 + 37, W, 5, 238, 144);
      maskEmissiveRect(0, y0, W, 43);
      // Continuous teal enameled mid-century spandrel band with sharpened lower floor-joint reveal
      ctx.fillStyle = '#295b64';
      ctx.fillRect(0, y0 + fH - 34, W, 30);
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(0, y0 + fH - 4, W, 4);
      ctx.fillStyle = '#d4dce3';
      ctx.fillRect(0, y0 + fH - 38, W, 4);
      paintPBR(0, y0 + fH - 34, W, 30, 174, 128);
      paintPBR(0, y0 + fH - 38, W, 4, 236, 144);
      paintPBR(0, y0 + fH - 4, W, 4, 78, 232);
      maskEmissiveRect(0, y0 + fH - 38, W, 38);
      // Continuous wrap-around horizontal ribbon glazing
      const wy = y0 + 43;
      const wh = fH - 81;
      const panes = 8;
      const pW = W / panes;
      for (let p = 0; p < panes; p++) {
        const px = p * pW;
        // Subtle spandrel vertical panel seam
        ctx.fillStyle = 'rgba(200,220,225,0.24)';
        ctx.fillRect(px, y0 + fH - 34, 1.5, 30);
        paintPBR(px, y0 + fH - 34, 1.5, 30, 110, 165);
        const lit = litLevel(r * 9 + p * 5);
        const blindFrac = ((r * 3 + p) % 3 === 0) ? 0.36 : 0.14;
        const lamp = modernLampColors[(r + p * 2) % modernLampColors.length];
        fillGlass(px + 3, wy, pW - 5, wh, '#6b9db9', '#29485e', lit, {
          blindFrac,
          emissiveColor: lamp,
          inset: 2,
          deepReveal: 0.38,
          sheenAlpha: 0.16,
        });
        // Iconic 1950s lower operable hopper/awning sash transom bar + silver anodized vertical mullion
        const hy = wy + wh * 0.72;
        paintMullion(px, hy, pW, 3.2, '#cfd7de', 216, 146, true);
        paintMullion(px, wy, 3.5, wh, '#cfd7de', 218, 144, false);
        // Strictly mask mullions & hopper transom out of emissive map
        if (lit) {
          maskEmissiveRect(px - 1, wy, 5.5, wh);
          maskEmissiveRect(px + pW - 2, wy, 4, wh);
          maskEmissiveRect(px, hy - 1, pW, 5.5);
        }
      }
    }
  } else if (windowStyle === 'gothic_lancet') {
    // Collegiate Gothic: 2 grand pointed-arch stone tracery bays per tile + multi-order splayed archivolts + trefoil cusps + diamond leaded muntins
    const floors = 3;
    const cols = 2;
    const fH = H / floors;
    const cW = W / cols;
    for (let r = 0; r < floors; r++) {
      paintStringcourse(r * fH, 10, 9, false);

      for (let col = 0; col < cols; col++) {
        const cx = col * cW + cW * 0.5;
        const groupW = cW * 0.46;
        const winH = fH * 0.68;
        const gx = cx - groupW * 0.5;
        const gy = r * fH + (fH - winH) * 0.56;
        const springY = gy + groupW * 0.48;

        // Cast shadow under Gothic pointed hood mold & projecting sill
        ctx.fillStyle = 'rgba(0,0,0,0.62)';
        ctx.beginPath();
        ctx.moveTo(gx - 17, gy + winH + 18);
        ctx.lineTo(gx - 17, springY + 6);
        ctx.quadraticCurveTo(gx - 17, gy - 8, cx, gy - 12);
        ctx.quadraticCurveTo(gx + groupW + 17, gy - 8, gx + groupW + 17, springY + 6);
        ctx.lineTo(gx + groupW + 17, gy + winH + 18);
        ctx.closePath();
        ctx.fill();
        bctx.fillStyle = 'rgb(28,28,28)';
        bctx.beginPath();
        bctx.moveTo(gx - 16, gy + winH + 14);
        bctx.lineTo(gx - 16, springY + 5);
        bctx.quadraticCurveTo(gx - 16, gy - 9, cx, gy - 13);
        bctx.quadraticCurveTo(gx + groupW + 16, gy - 9, gx + groupW + 16, springY + 5);
        bctx.lineTo(gx + groupW + 16, gy + winH + 14);
        bctx.closePath();
        bctx.fill();

        // Bold carved limestone Gothic pointed hood mold & surround
        const traceHood = (target) => {
          target.beginPath();
          target.moveTo(gx - 12, gy + winH + 10);
          target.lineTo(gx - 12, springY);
          target.quadraticCurveTo(gx - 12, gy - 13, cx, gy - 18);
          target.quadraticCurveTo(gx + groupW + 12, gy - 13, gx + groupW + 12, springY);
          target.lineTo(gx + groupW + 12, gy + winH + 10);
          target.closePath();
        };
        const traceDripArch = (target, inset = 0) => {
          target.beginPath();
          target.moveTo(gx - 12 + inset, springY + inset * 0.25);
          target.quadraticCurveTo(gx - 12 + inset, gy - 13 + inset, cx, gy - 18 + inset * 1.15);
          target.quadraticCurveTo(gx + groupW + 12 - inset, gy - 13 + inset, gx + groupW + 12 - inset, springY + inset * 0.25);
        };
        ctx.fillStyle = trimHex;
        traceHood(ctx);
        ctx.fill();
        bctx.fillStyle = 'rgb(236,236,236)';
        traceHood(bctx);
        bctx.fill();
        rctx.fillStyle = 'rgb(218,218,218)';
        traceHood(rctx);
        rctx.fill();

        // (1) Carved outer dripstone bevel highlight (bctx 250) + recessed underside shadow groove (bctx 24)
        ctx.strokeStyle = 'rgba(255,252,244,0.48)';
        ctx.lineWidth = 2.2;
        traceDripArch(ctx, 0);
        ctx.stroke();
        bctx.strokeStyle = 'rgb(250,250,250)';
        bctx.lineWidth = 2.6;
        traceDripArch(bctx, 0);
        bctx.stroke();
        rctx.strokeStyle = 'rgb(204,204,204)';
        rctx.lineWidth = 2.4;
        traceDripArch(rctx, 0);
        rctx.stroke();

        const dripUndercutGrad = ctx.createLinearGradient(0, gy - 16, 0, springY + 4);
        dripUndercutGrad.addColorStop(0, 'rgba(6,8,12,0.82)');
        dripUndercutGrad.addColorStop(0.55, 'rgba(10,12,16,0.58)');
        dripUndercutGrad.addColorStop(1, 'rgba(14,16,20,0.34)');
        ctx.strokeStyle = dripUndercutGrad;
        ctx.lineWidth = 3.2;
        traceDripArch(ctx, 3.2);
        ctx.stroke();
        bctx.strokeStyle = 'rgb(24,24,24)';
        bctx.lineWidth = 2.8;
        traceDripArch(bctx, 3.2);
        bctx.stroke();
        rctx.strokeStyle = 'rgb(240,240,240)';
        rctx.lineWidth = 2.8;
        traceDripArch(rctx, 3.2);
        rctx.stroke();

        // Carved stone label-stops (returned dripstone corbels) at left & right springlines
        for (const side of [-1, 1]) {
          const lsX = side < 0 ? gx - 16.5 : gx + groupW + 9.5;
          const lsY = springY - 2.5;
          const lsW = 7.0;
          const lsH = 5.5;
          // Under-corbel drop shadow
          ctx.fillStyle = 'rgba(0,0,0,0.68)';
          ctx.fillRect(lsX + (side < 0 ? 0.5 : 0), lsY + lsH, lsW, 3.0);
          bctx.fillStyle = 'rgb(24,24,24)';
          bctx.fillRect(lsX, lsY + lsH, lsW, 2.5);
          // Corbel return stone block + sunlit top bevel + carved boss
          ctx.fillStyle = trimHex;
          ctx.fillRect(lsX, lsY, lsW, lsH);
          ctx.fillStyle = 'rgba(255,252,244,0.46)';
          ctx.fillRect(lsX, lsY, lsW, 1.6);
          ctx.fillStyle = 'rgba(16,18,22,0.28)';
          ctx.fillRect(lsX + 1.5, lsY + 2.2, lsW - 3.0, lsH - 3.0);
          bctx.fillStyle = 'rgb(242,242,242)';
          bctx.fillRect(lsX, lsY + 1.5, lsW, lsH - 1.5);
          bctx.fillStyle = 'rgb(250,250,250)';
          bctx.fillRect(lsX, lsY, lsW, 1.8);
          rctx.fillStyle = 'rgb(210,210,210)';
          rctx.fillRect(lsX, lsY, lsW, lsH);
        }

        // (2) Multi-order splayed stone archivolt around the Gothic tracery spandrel
        const traceSpandrel = (target, pad = 0) => {
          target.beginPath();
          target.moveTo(gx - 4 + pad, gy + groupW * 0.34 - pad * 0.25);
          target.quadraticCurveTo(gx - 4 + pad, gy - 8 + pad, cx, gy - 12 + pad * 1.15);
          target.quadraticCurveTo(gx + groupW + 4 - pad, gy - 8 + pad, gx + groupW + 4 - pad, gy + groupW * 0.34 - pad * 0.25);
          target.closePath();
        };
        // Outer splayed archivolt order (stepped recess)
        const archOrderGrad = ctx.createLinearGradient(0, gy - 15, 0, gy + groupW * 0.36);
        archOrderGrad.addColorStop(0, 'rgba(8,10,14,0.58)');
        archOrderGrad.addColorStop(0.55, 'rgba(12,14,18,0.32)');
        archOrderGrad.addColorStop(1, 'rgba(16,18,22,0.16)');
        ctx.fillStyle = archOrderGrad;
        traceSpandrel(ctx, -3.5);
        ctx.fill();
        bctx.fillStyle = 'rgb(168,168,168)';
        traceSpandrel(bctx, -3.5);
        bctx.fill();
        rctx.fillStyle = 'rgb(226,226,226)';
        traceSpandrel(rctx, -3.5);
        rctx.fill();
        // Inner recessed spandrel tympanum with directional top-down soffit shadow gradient
        const spandrelSoffit = ctx.createLinearGradient(0, gy - 12, 0, gy + groupW * 0.35);
        spandrelSoffit.addColorStop(0, 'rgba(6,8,12,0.74)');
        spandrelSoffit.addColorStop(0.5, 'rgba(12,14,18,0.50)');
        spandrelSoffit.addColorStop(1, 'rgba(16,18,22,0.32)');
        ctx.fillStyle = spandrelSoffit;
        traceSpandrel(ctx, 0);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,250,240,0.22)';
        ctx.lineWidth = 1.2;
        traceSpandrel(ctx, 0);
        ctx.stroke();
        bctx.fillStyle = 'rgb(92,92,92)';
        traceSpandrel(bctx, 0);
        bctx.fill();
        rctx.fillStyle = 'rgb(236,236,236)';
        traceSpandrel(rctx, 0);
        rctx.fill();

        // (3a) Carved quatrefoil oculus with deeper foil shadows & stone cusps in spandrel
        const ocY = gy - 1;
        const ocR = Math.max(4.5, groupW * 0.092);
        // Deep recessed oculus shadow pocket
        ctx.fillStyle = 'rgba(6,8,12,0.72)';
        ctx.beginPath();
        ctx.arc(cx, ocY, ocR, 0, Math.PI * 2);
        ctx.fill();
        bctx.fillStyle = 'rgb(38,38,38)';
        bctx.beginPath();
        bctx.arc(cx, ocY, ocR, 0, Math.PI * 2);
        bctx.fill();
        // Four deeper quatrefoil lobe recesses
        const lobeOff = ocR * 0.44;
        const lobeR = ocR * 0.35;
        const lobes = [
          [cx, ocY - lobeOff],
          [cx, ocY + lobeOff],
          [cx - lobeOff, ocY],
          [cx + lobeOff, ocY],
        ];
        ctx.fillStyle = 'rgba(3,5,8,0.88)';
        bctx.fillStyle = 'rgb(20,20,20)';
        for (const [lx0, ly0] of lobes) {
          ctx.beginPath();
          ctx.arc(lx0, ly0, lobeR, 0, Math.PI * 2);
          ctx.fill();
          bctx.beginPath();
          bctx.arc(lx0, ly0, lobeR, 0, Math.PI * 2);
          bctx.fill();
        }
        // Four diagonal carved stone quatrefoil cusp tips
        const cuspD = ocR * 0.56;
        ctx.fillStyle = trimHex;
        bctx.fillStyle = 'rgb(220,220,220)';
        for (const [dxC, dyC] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          ctx.beginPath();
          ctx.arc(cx + dxC * cuspD, ocY + dyC * cuspD, Math.max(1.2, ocR * 0.16), 0, Math.PI * 2);
          ctx.fill();
          bctx.beginPath();
          bctx.arc(cx + dxC * cuspD, ocY + dyC * cuspD, Math.max(1.2, ocR * 0.16), 0, Math.PI * 2);
          bctx.fill();
        }
        // Molded outer stone ring of oculus
        ctx.strokeStyle = trimHex;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, ocY, ocR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,252,244,0.34)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.arc(cx, ocY - 0.6, ocR + 0.4, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        bctx.strokeStyle = 'rgb(238,238,238)';
        bctx.lineWidth = 2.2;
        bctx.beginPath();
        bctx.arc(cx, ocY, ocR, 0, Math.PI * 2);
        bctx.stroke();
        // Keep spandrel oculus strictly dark in emissive map
        ectx.fillStyle = '#000000';
        ectx.beginPath();
        ectx.arc(cx, ocY, ocR + 2.5, 0, Math.PI * 2);
        ectx.fill();

        // Carved limestone sill with proud top bevel (252), drip undercut (24) & cast-shadow gradient
        paintSill(gx - 14, gy + winH + 2, groupW + 28, 9, trimHex, 8);

        // Paired tall Gothic pointed-arch lancets with multi-order splayed jamb reveals & trefoil cusp tracery
        const lancetW = (groupW - 10) * 0.5;
        for (let k = 0; k < 2; k++) {
          const lx = gx + k * (lancetW + 10);
          const lit = litLevel(r * 13 + col * 7 + k * 3);
          const lamp = lampColors[(r * 3 + col + k) % lampColors.length];
          const traceLancet = (target, pad = 0) => {
            const x0 = lx + pad;
            const y0 = gy + pad;
            const lw = lancetW - pad * 2;
            const lh = winH - pad * 2;
            target.beginPath();
            target.moveTo(x0, y0 + lh);
            target.lineTo(x0, y0 + lw * 0.72);
            target.quadraticCurveTo(x0, y0, x0 + lw * 0.5, y0);
            target.quadraticCurveTo(x0 + lw, y0, x0 + lw, y0 + lw * 0.72);
            target.lineTo(x0 + lw, y0 + lh);
            target.closePath();
          };

          // Multi-order splayed stone archivolt / jamb reveal steps around each lancet
          // Order 1: outer splayed stone reveal with directional top-down soffit shadow gradient
          const jambOrder1Grad = ctx.createLinearGradient(0, gy - 4, 0, gy + winH);
          jambOrder1Grad.addColorStop(0, 'rgba(8,10,14,0.56)');
          jambOrder1Grad.addColorStop(0.35, 'rgba(12,14,18,0.34)');
          jambOrder1Grad.addColorStop(1, 'rgba(14,16,20,0.22)');
          ctx.fillStyle = jambOrder1Grad;
          traceLancet(ctx, -4.4);
          ctx.fill();
          bctx.fillStyle = 'rgb(154,154,154)';
          traceLancet(bctx, -4.4);
          bctx.fill();
          rctx.fillStyle = 'rgb(228,228,228)';
          traceLancet(rctx, -4.4);
          rctx.fill();

          // Order 2: mid stepped chamfer reveal with deeper soffit shadow
          const jambOrder2Grad = ctx.createLinearGradient(0, gy - 2, 0, gy + winH);
          jambOrder2Grad.addColorStop(0, 'rgba(6,8,12,0.82)');
          jambOrder2Grad.addColorStop(0.38, 'rgba(10,12,16,0.66)');
          jambOrder2Grad.addColorStop(1, 'rgba(12,14,18,0.48)');
          ctx.fillStyle = jambOrder2Grad;
          traceLancet(ctx, -2.2);
          ctx.fill();
          bctx.fillStyle = 'rgb(64,64,64)';
          traceLancet(bctx, -2.2);
          bctx.fill();
          rctx.fillStyle = 'rgb(238,238,238)';
          traceLancet(rctx, -2.2);
          rctx.fill();

          // Order 3: deepest recessed glass-pocket shadow groove
          ctx.fillStyle = 'rgba(5,7,10,0.88)';
          traceLancet(ctx, -0.7);
          ctx.fill();
          bctx.fillStyle = 'rgb(24,24,24)';
          traceLancet(bctx, -0.7);
          bctx.fill();

          ctx.save();
          ectx.save();
          bctx.save();
          rctx.save();
          traceLancet(ctx, 0);
          ctx.clip();
          traceLancet(bctx, 0);
          bctx.clip();
          traceLancet(rctx, 0);
          rctx.clip();
          // Inset emissive clip by 2.5px so light NEVER bleeds onto stone jambs or forms square corners
          traceLancet(ectx, 2.5);
          ectx.clip();

          fillGlass(lx, gy, lancetW, winH, '#35495c', '#141e28', lit, {
            emissiveColor: lamp,
            inset: 1,
            deepReveal: 0.48,
            sheenAlpha: 0.13,
          });

          // Crisp stone transom + leaded glass muntins (strictly masked out of emissive!)
          const ty = gy + winH * 0.44;
          const drawGothicLead = (target, strokeCol, lineW, transomW) => {
            target.strokeStyle = strokeCol;
            target.lineWidth = lineW;
            target.beginPath();
            // Vertical center bar
            target.moveTo(lx + lancetW * 0.5, gy);
            target.lineTo(lx + lancetW * 0.5, gy + winH);
            // Horizontal leaded bars
            target.moveTo(lx, gy + winH * 0.24);
            target.lineTo(lx + lancetW, gy + winH * 0.24);
            target.moveTo(lx, gy + winH * 0.66);
            target.lineTo(lx + lancetW, gy + winH * 0.66);
            target.moveTo(lx, gy + winH * 0.84);
            target.lineTo(lx + lancetW, gy + winH * 0.84);
            target.stroke();
            // Heavier horizontal stone transom
            target.fillStyle = strokeCol;
            target.fillRect(lx, ty - transomW * 0.5, lancetW, transomW);
          };
          drawGothicLead(ctx, 'rgba(12, 16, 22, 0.62)', 3.2, 6.8);
          drawGothicLead(ctx, 'rgba(228, 220, 202, 0.90)', 1.8, 4.8);
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(lx, ty - 2.4, lancetW, 1.5);
          drawGothicLead(bctx, 'rgb(214,214,214)', 2.2, 5.2);
          bctx.fillStyle = 'rgb(232,232,232)';
          bctx.fillRect(lx, ty - 2.4, lancetW, 2.0);
          drawGothicLead(rctx, 'rgb(172,172,172)', 2.2, 5.2);

          // (3b) Subtle Gothic trefoil / cusp tracery relief in the upper arch head of each lancet
          const lMidX = lx + lancetW * 0.5;
          const cuspY = gy + lancetW * 0.44;
          const cuspIn = lancetW * 0.16;
          const foilSpringY = gy + lancetW * 0.68;
          const drawLancetTrefoil = (target, fillCol, strokeCol, lineW, pad = 0) => {
            // Left & right carved stone cusp spandrel wedges jutting inward at arch haunches
            target.fillStyle = fillCol;
            target.beginPath();
            target.moveTo(lx - 1, gy + lancetW * 0.24);
            target.quadraticCurveTo(lx + cuspIn + pad, cuspY - lancetW * 0.08, lx + cuspIn + pad, cuspY);
            target.quadraticCurveTo(lx + cuspIn * 0.35 + pad * 0.5, cuspY + lancetW * 0.12, lx - 1, foilSpringY);
            target.closePath();
            target.fill();

            target.beginPath();
            target.moveTo(lx + lancetW + 1, gy + lancetW * 0.24);
            target.quadraticCurveTo(lx + lancetW - cuspIn - pad, cuspY - lancetW * 0.08, lx + lancetW - cuspIn - pad, cuspY);
            target.quadraticCurveTo(lx + lancetW - cuspIn * 0.35 - pad * 0.5, cuspY + lancetW * 0.12, lx + lancetW + 1, foilSpringY);
            target.closePath();
            target.fill();

            // Molded inner trefoil foil rib framing upper pointed head
            target.strokeStyle = strokeCol;
            target.lineWidth = lineW;
            target.beginPath();
            target.moveTo(lx + 1, foilSpringY);
            target.quadraticCurveTo(lx + cuspIn * 0.4 + pad * 0.4, cuspY + lancetW * 0.10, lx + cuspIn + pad, cuspY);
            target.quadraticCurveTo(lx + lancetW * 0.22, gy + lancetW * 0.14, lMidX, gy + 3.2 + pad);
            target.quadraticCurveTo(lx + lancetW * 0.78, gy + lancetW * 0.14, lx + lancetW - cuspIn - pad, cuspY);
            target.quadraticCurveTo(lx + lancetW - cuspIn * 0.4 - pad * 0.4, cuspY + lancetW * 0.10, lx + lancetW - 1, foilSpringY);
            target.stroke();
          };
          // Deep soffit shadow under trefoil cusps, then carved limestone face + bevel highlight
          drawLancetTrefoil(ctx, 'rgba(8,10,14,0.72)', 'rgba(8,10,14,0.74)', 4.0, 1.1);
          drawLancetTrefoil(ctx, trimHex, 'rgba(228,220,202,0.94)', 2.1, 0);
          drawLancetTrefoil(ctx, 'rgba(255,252,244,0.22)', 'rgba(255,252,244,0.34)', 0.9, -0.4);
          // Bump & roughness for trefoil cusps
          drawLancetTrefoil(bctx, 'rgb(38,38,38)', 'rgb(38,38,38)', 3.8, 1.0);
          drawLancetTrefoil(bctx, 'rgb(224,224,224)', 'rgb(232,232,232)', 2.2, 0);
          drawLancetTrefoil(rctx, 'rgb(214,214,214)', 'rgb(214,214,214)', 2.6, 0.4);

          // Strictly mask all stone cusps, mullions, transoms & jamb border to #000000 in emissive
          if (lit) {
            drawGothicLead(ectx, '#000000', 3.4, 6.6);
            drawLancetTrefoil(ectx, '#000000', '#000000', 4.2, 1.6);
            ectx.strokeStyle = '#000000';
            ectx.lineWidth = 3.5;
            traceLancet(ectx, 0.5);
            ectx.stroke();
          }

          rctx.restore();
          bctx.restore();
          ectx.restore();
          ctx.restore();
        }
      }
    }
  } else if (windowStyle === 'tudor_brick') {
    // Collegiate Tudor / Victorian Brick: 2 wide triple-light limestone casement bays + drip hood shadow + masked mullions
    const floors = 3;
    const cols = 2;
    const fH = H / floors;
    const cW = W / cols;
    for (let r = 0; r < floors; r++) {
      paintStringcourse(r * fH, 9, 8, false);
      for (let col = 0; col < cols; col++) {
        const cx = col * cW + cW * 0.5;
        const bw = cW * 0.54;
        const bh = fH * 0.52;
        const bx = cx - bw * 0.5;
        const by = r * fH + (fH - bh) * 0.56;
        // Heavy Tudor drip hood mold with deep underside AO gradient, limestone surround & proud sill
        ctx.fillStyle = trimHex;
        ctx.fillRect(bx - 8, by - 2, bw + 16, bh + 6);
        paintPBR(bx - 8, by - 2, bw + 16, bh + 6, 236, 218);
        const tudorHoodAO = ctx.createLinearGradient(0, by - 2, 0, by + 5);
        tudorHoodAO.addColorStop(0, 'rgba(0,0,0,0.68)');
        tudorHoodAO.addColorStop(0.5, 'rgba(0,0,0,0.34)');
        tudorHoodAO.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = tudorHoodAO;
        ctx.fillRect(bx - 14, by - 2, bw + 28, 7);
        ctx.fillStyle = trimHex;
        ctx.fillRect(bx - 13, by - 12, bw + 26, 10);
        ctx.fillStyle = 'rgba(255,250,240,0.36)';
        ctx.fillRect(bx - 13, by - 12, bw + 26, 2);
        paintPBR(bx - 13, by - 12, bw + 26, 10, 250, 214);
        paintPBR(bx - 13, by - 2, bw + 26, 3, 24, 240);
        paintSill(bx - 11, by + bh + 2, bw + 22, 8, trimHex, 7);
        // Dark recessed casement frame with crisp inner-reveal bump drop
        ctx.fillStyle = '#14181d';
        ctx.fillRect(bx - 2.5, by - 2.5, bw + 5, bh + 5);
        bctx.fillStyle = 'rgb(28,28,28)';
        bctx.fillRect(bx - 2.5, by - 2.5, bw + 5, bh + 5);

        const lit = litLevel(r * 11 + col * 13);
        const lamp = lampColors[(r * 2 + col * 3) % lampColors.length];
        fillGlass(bx, by, bw, bh, '#445c70', '#1a2734', lit, {
          emissiveColor: lamp,
          inset: 2,
          deepReveal: 0.42,
          sheenAlpha: 0.14,
        });

        // Thick 3-light Tudor stone mullions + upper transom + fine leaded casement muntins (proud 208-226 relief)
        const m1 = bx + bw / 3 - 3;
        const m2 = bx + (2 * bw) / 3 - 3;
        const ty = by + bh * 0.30;
        paintMullion(m1, by, 6, bh, trimHex, 226, 176, false);
        paintMullion(m2, by, 6, bh, trimHex, 226, 176, false);
        paintMullion(bx, ty, bw, 5.5, trimHex, 226, 176, true);
        // Fine leaded horizontal casement bar
        paintMullion(bx, by + bh * 0.64, bw, 1.8, 'rgba(220, 212, 194, 0.78)', 208, 165, true);

        // Strictly mask ALL stone mullions, transom & muntins out of emissive map!
        if (lit) {
          maskEmissiveRect(m1 - 1, by, 8, bh);
          maskEmissiveRect(m2 - 1, by, 8, bh);
          maskEmissiveRect(bx, ty - 1, bw, 7.5);
          maskEmissiveRect(bx, by + bh * 0.64 - 0.5, bw, 2.5);
        }
      }
    }
  } else if (windowStyle === 'roman_arched') {
    // Richardsonian Romanesque: 3 bold semicircular sandstone arches with real radial voussoirs, keystone & strict ectx clip!
    const floors = 3;
    const cols = 3;
    const fH = H / floors;
    const cW = W / cols;
    for (let r = 0; r < floors; r++) {
      paintStringcourse(r * fH, 10, 9, true);
      for (let col = 0; col < cols; col++) {
        const cx = col * cW + cW * 0.5;
        const winW = cW * 0.54;
        const winH = fH * 0.64;
        const wx = cx - winW * 0.5;
        const wy = r * fH + (fH - winH) * 0.56;
        const archCy = wy + winW * 0.5;
        const archR = winW * 0.5;

        // Cast shadow behind semicircular arch surround & sill
        ctx.fillStyle = 'rgba(0,0,0,0.56)';
        ctx.beginPath();
        ctx.arc(cx, archCy + 3, archR + 15, Math.PI, 0);
        ctx.lineTo(wx + winW + 15, wy + winH + 17);
        ctx.lineTo(wx - 15, wy + winH + 17);
        ctx.closePath();
        ctx.fill();

        // Bold semicircular sandstone arch surround
        const traceArchSurround = (target) => {
          target.beginPath();
          target.arc(cx, archCy, archR + 12, Math.PI, 0);
          target.lineTo(wx + winW + 12, wy + winH + 10);
          target.lineTo(wx - 12, wy + winH + 10);
          target.closePath();
        };
        ctx.fillStyle = trimHex;
        traceArchSurround(ctx);
        ctx.fill();
        bctx.fillStyle = 'rgb(242,242,242)';
        traceArchSurround(bctx);
        bctx.fill();
        rctx.fillStyle = 'rgb(218,218,218)';
        traceArchSurround(rctx);
        rctx.fill();

        // Alternating radial voussoir stones around the semicircular arch with deeply carved mortar joints
        const nVous = 9;
        for (let v = 0; v < nVous; v++) {
          const a0 = Math.PI + (v / nVous) * Math.PI;
          const a1 = Math.PI + ((v + 1) / nVous) * Math.PI;
          ctx.fillStyle = (v % 2 === 0) ? 'rgba(0,0,0,0.22)' : 'rgba(255,250,240,0.24)';
          ctx.beginPath();
          ctx.arc(cx, archCy, archR + 12, a0, a1);
          ctx.arc(cx, archCy, archR + 1, a1, a0, true);
          ctx.closePath();
          ctx.fill();
          // Deep radial mortar joint (albedo + bump)
          ctx.strokeStyle = 'rgba(0,0,0,0.62)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a0) * (archR + 1), archCy + Math.sin(a0) * (archR + 1));
          ctx.lineTo(cx + Math.cos(a0) * (archR + 12.5), archCy + Math.sin(a0) * (archR + 12.5));
          ctx.stroke();
          bctx.strokeStyle = 'rgb(26,26,26)';
          bctx.lineWidth = 2.1;
          bctx.beginPath();
          bctx.moveTo(cx + Math.cos(a0) * (archR + 1), archCy + Math.sin(a0) * (archR + 1));
          bctx.lineTo(cx + Math.cos(a0) * (archR + 12.5), archCy + Math.sin(a0) * (archR + 12.5));
          bctx.stroke();
        }
        // Raised central keystone with crisp bevel shadow & top highlight
        const traceKeystone = (target, ox = 0, oy = 0) => {
          target.beginPath();
          target.moveTo(cx - 7 + ox, wy - 15 + oy);
          target.lineTo(cx + 7 + ox, wy - 15 + oy);
          target.lineTo(cx + 5 + ox, wy + 2 + oy);
          target.lineTo(cx - 5 + ox, wy + 2 + oy);
          target.closePath();
        };
        ctx.fillStyle = 'rgba(0,0,0,0.52)';
        traceKeystone(ctx, 1.5, 2.2);
        ctx.fill();
        ctx.fillStyle = trimHex;
        traceKeystone(ctx);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,252,244,0.34)';
        ctx.fillRect(cx - 6.5, wy - 15, 13, 2);
        ctx.strokeStyle = 'rgba(0,0,0,0.58)';
        ctx.lineWidth = 1.4;
        traceKeystone(ctx);
        ctx.stroke();
        bctx.fillStyle = 'rgb(252,252,252)';
        traceKeystone(bctx);
        bctx.fill();
        bctx.strokeStyle = 'rgb(28,28,28)';
        bctx.lineWidth = 1.6;
        traceKeystone(bctx);
        bctx.stroke();

        // Projecting sandstone sill with proud bevel (252), drip undercut (24) & cast-shadow gradient
        paintSill(wx - 13, wy + winH + 2, winW + 26, 8, trimHex, 8);

        const lit = litLevel(r * 7 + col * 11);
        const lamp = lampColors[(r * 3 + col * 2) % lampColors.length];
        const traceArch = (target, pad = 0) => {
          const rIn = Math.max(2, archR - pad);
          target.beginPath();
          target.arc(cx, archCy, rIn, Math.PI, 0);
          target.lineTo(wx + winW - pad, wy + winH - pad);
          target.lineTo(wx + pad, wy + winH - pad);
          target.closePath();
        };

        // Deep recessed inner arch shadow rim (albedo + bump)
        ctx.fillStyle = 'rgba(12, 14, 18, 0.72)';
        traceArch(ctx, -2.5);
        ctx.fill();
        bctx.fillStyle = 'rgb(24,24,24)';
        traceArch(bctx, -2.5);
        bctx.fill();

        ctx.save();
        ectx.save();
        bctx.save();
        rctx.save();
        traceArch(ctx, 0);
        ctx.clip();
        traceArch(bctx, 0);
        bctx.clip();
        traceArch(rctx, 0);
        rctx.clip();
        // Inset emissive clip by 2px so light follows the semicircular arch with ZERO square corners
        traceArch(ectx, 2);
        ectx.clip();

        fillGlass(wx, wy, winW, winH, '#51697c', '#1a2733', lit, {
          emissiveColor: lamp,
          inset: 1,
          deepReveal: 0.48,
          sheenAlpha: 0.14,
        });

        // Dual-pass curved shadow soffit AO under the stone arch
        ctx.strokeStyle = 'rgba(0,0,0,0.32)';
        ctx.lineWidth = 9.5;
        ctx.beginPath();
        ctx.arc(cx, archCy, archR - 1, Math.PI, 0);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,0.68)';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(cx, archCy, archR - 1, Math.PI, 0);
        ctx.stroke();
        bctx.strokeStyle = 'rgb(14,14,14)';
        bctx.lineWidth = 4.0;
        bctx.beginPath();
        bctx.arc(cx, archCy, archR - 1, Math.PI, 0);
        bctx.stroke();

        // Stone center mullion, springing-line transom & radial fanlight spokes with crisp proud relief
        paintMullion(cx - 2.5, wy, 5, winH, trimHex, 224, 174, false);
        paintMullion(wx, archCy - 2, winW, 5, trimHex, 224, 174, true);
        ctx.strokeStyle = trimHex;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (const ang of [Math.PI * 1.25, Math.PI * 1.75]) {
          ctx.moveTo(cx, archCy);
          ctx.lineTo(cx + Math.cos(ang) * archR, archCy + Math.sin(ang) * archR);
        }
        ctx.stroke();
        bctx.strokeStyle = 'rgb(214,214,214)';
        bctx.lineWidth = 2.4;
        rctx.strokeStyle = 'rgb(172,172,172)';
        rctx.lineWidth = 2.4;
        for (const tCtx of [bctx, rctx]) {
          tCtx.beginPath();
          for (const ang of [Math.PI * 1.25, Math.PI * 1.75]) {
            tCtx.moveTo(cx, archCy);
            tCtx.lineTo(cx + Math.cos(ang) * archR, archCy + Math.sin(ang) * archR);
          }
          tCtx.stroke();
        }

        // Strictly mask mullion, transom & fanlight spokes out of emissive map!
        if (lit) {
          maskEmissiveRect(cx - 3.5, wy, 7, winH);
          maskEmissiveRect(wx, archCy - 3, winW, 7);
          ectx.strokeStyle = '#000000';
          ectx.lineWidth = 3.5;
          ectx.beginPath();
          for (const ang of [Math.PI * 1.25, Math.PI * 1.75]) {
            ectx.moveTo(cx, archCy);
            ectx.lineTo(cx + Math.cos(ang) * archR, archCy + Math.sin(ang) * archR);
          }
          ectx.stroke();
        }
        rctx.restore();
        bctx.restore();
        ectx.restore();
        ctx.restore();
      }
    }
  } else if (windowStyle === 'art_deco_stone') {
    // 1930s-40s Art Deco / Stripped Classical fluted limestone piers + stepped bronze spandrels (Statler Hall, Mann Library)
    const floors = 4;
    const cols = 6;
    const fH = H / floors;
    const cW = W / cols;
    // Continuous vertical limestone fluted pilasters with highlight + shadow flutes
    for (let col = 0; col <= cols; col++) {
      const px = col * cW - 8;
      ctx.fillStyle = trimHex;
      ctx.fillRect(px, 0, 16, H);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(px + 3, 0, 2.5, H);
      ctx.fillRect(px + 10, 0, 2.5, H);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(px + 5.5, 0, 1.5, H);
      ctx.fillRect(px + 12.5, 0, 1.5, H);
      // Cast shadow from pilaster onto bay
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(px + 16, 0, 3, H);
      paintPBR(px, 0, 16, H, 236, 218);
      paintPBR(px + 3, 0, 2.5, H, 168, 224);
      paintPBR(px + 10, 0, 2.5, H, 168, 224);
    }
    for (let r = 0; r < floors; r++) {
      const y0 = r * fH;
      if (r === 0 || r === 2) {
        paintStringcourse(y0, 6, 6, false);
      }
      for (let col = 0; col < cols; col++) {
        const bx = col * cW + 10;
        const bw = cW - 20;
        // Dark cast-bronze Art Deco stepped spandrel relief panel
        ctx.fillStyle = '#343638';
        ctx.fillRect(bx, y0 + 2, bw, 28);
        ctx.fillStyle = '#575349';
        ctx.fillRect(bx + 5, y0 + 7, bw - 10, 18);
        ctx.fillStyle = '#3d3c39';
        ctx.fillRect(bx + 10, y0 + 11, bw - 20, 10);
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.fillRect(bx, y0 + 30, bw, 3);
        paintPBR(bx, y0 + 2, bw, 28, 188, 148);
        paintPBR(bx + 5, y0 + 7, bw - 10, 18, 216, 138);
        paintPBR(bx + 10, y0 + 11, bw - 20, 10, 174, 152);

        const wy = y0 + 33;
        const wh = fH - 37;
        const lit = litLevel(r * 13 + col * 5);
        const blindFrac = ((r + col) % 3 === 0) ? 0.30 : 0;
        const lamp = lampColors[(r * 2 + col) % lampColors.length];
        fillGlass(bx, wy, bw, wh, '#567692', '#24374a', lit, {
          blindFrac,
          emissiveColor: lamp,
          inset: 2,
          deepReveal: 0.4,
          sheenAlpha: 0.16,
        });
        const mx = bx + bw * 0.5 - 1.5;
        const my = wy + wh * 0.5 - 1.5;
        paintMullion(mx, wy, 3.5, wh, '#3f4348', 214, 154, false);
        paintMullion(bx, my, bw, 3.5, '#3f4348', 214, 154, true);
        paintSill(bx - 1, wy + wh - 2, bw + 2, 4, trimHex, 5);
        // Strictly mask bronze mullions out of emissive map!
        if (lit) {
          maskEmissiveRect(mx - 1, wy, 5.5, wh);
          maskEmissiveRect(bx, my - 1, bw, 5.5);
        }
      }
    }
  } else if (windowStyle === 'brutalist_slit') {
    // Cornell Brutalist / Cor-Ten with deep vertical structural fins & recessed dark bronze glazing (Uris Hall, Rhodes, Space Sciences, Olin Chem)
    const floors = 4;
    const cols = 6;
    const fH = H / floors;
    const cW = W / cols;
    for (let r = 0; r < floors; r++) {
      const y0 = r * fH;
      // Heavy protruding horizontal waffle-slab spandrel + deep soffit shadow
      ctx.fillStyle = wallHex;
      ctx.fillRect(0, y0, W, 38);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, y0, W, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(0, y0 + 38, W, 7);
      paintPBR(0, y0, W, 38, 234, 232);
      for (let col = 0; col < cols; col++) {
        const bx = col * cW;
        // Deep concrete/Cor-Ten structural fin + cast shadow
        ctx.fillStyle = trimHex;
        ctx.fillRect(bx, y0 + 38, 16, fH - 38);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(bx, y0 + 38, 2, fH - 38);
        ctx.fillStyle = 'rgba(0,0,0,0.40)';
        ctx.fillRect(bx + 16, y0 + 38, 9, fH - 38);
        paintPBR(bx, y0 + 38, 16, fH - 38, 240, 230);
        // Deeply recessed smoked bronze-tinted brutalist window
        const wx = bx + 25;
        const ww = cW - 29;
        const wy = y0 + 45;
        const wh = fH - 51;
        const lit = litLevel(r * 5 + col * 11);
        const blindFrac = ((r * 3 + col) % 4 === 0) ? 0.35 : 0;
        const lamp = modernLampColors[(r + col) % modernLampColors.length];
        fillGlass(wx, wy, ww, wh, '#4a4f54', '#1d2024', lit, {
          blindFrac,
          emissiveColor: lamp,
          inset: 2,
          deepReveal: 0.48,
          sheenAlpha: 0.12,
        });
        const mx = wx + ww * 0.5 - 1.5;
        paintMullion(mx, wy, 3.2, wh, '#26292d', 210, 162, false);
        // Strictly mask vertical center mullion out of emissive map!
        if (lit) {
          maskEmissiveRect(mx - 1, wy, 5, wh);
        }
      }
    }
  } else if (windowStyle === 'barn_timber') {
    // Rustic Cornell barns, timber lodges & shingled Craftsman pavilions (Big Red Barn, Toboggan Lodge, Akwe:kon): timber-framed casements, NO suburban shutters!
    const floors = 3;
    const cols = 4;
    const fH = H / floors;
    const cW = W / cols;
    for (let r = 0; r < floors; r++) {
      // Heavy horizontal timber beam belt between stories
      ctx.fillStyle = trimHex;
      ctx.fillRect(0, r * fH, W, 7);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(0, r * fH + 7, W, 3);
      paintPBR(0, r * fH, W, 7, 234, 218);
      for (let col = 0; col < cols; col++) {
        const cx = col * cW + cW * 0.5;
        const winW = cW * 0.44;
        const winH = fH * 0.50;
        const wx = cx - winW * 0.5;
        const wy = r * fH + (fH - winH) * 0.54;
        // Projecting timber lintel & proud sill with drip undercut & cast shadow
        ctx.fillStyle = trimHex;
        ctx.fillRect(wx - 7, wy - 8, winW + 14, 7);
        ctx.fillRect(wx - 5, wy - 2, winW + 10, winH + 5);
        paintPBR(wx - 7, wy - 8, winW + 14, 7, 238, 214);
        paintPBR(wx - 5, wy - 2, winW + 10, winH + 5, 230, 214);
        paintSill(wx - 7, wy + winH + 2, winW + 14, 5, trimHex, 6);

        const lit = litLevel(r * 7 + col * 11 + 3);
        const lamp = lampColors[(r + col) % lampColors.length];
        fillGlass(wx, wy, winW, winH, '#58728a', '#243545', lit, {
          emissiveColor: lamp,
          inset: 2,
          deepReveal: 0.4,
          sheenAlpha: 0.14,
        });

        // Crisp 4-over-4 timber muntins with proud relief (strictly masked out of emissive!)
        paintMullion(wx, wy + winH * 0.5 - 2, winW, 4, trimHex, 218, 170, true);
        paintMullion(wx + winW * 0.5 - 1.5, wy, 3, winH, trimHex, 216, 170, false);
        paintMullion(wx, wy + winH * 0.25 - 1, winW, 2, trimHex, 210, 170, true);
        paintMullion(wx, wy + winH * 0.75 - 1, winW, 2, trimHex, 210, 170, true);
        if (lit) {
          maskEmissiveRect(wx, wy + winH * 0.5 - 3, winW, 6);
          maskEmissiveRect(wx + winW * 0.5 - 2.5, wy, 5, winH);
          maskEmissiveRect(wx, wy + winH * 0.25 - 1.5, winW, 3);
          maskEmissiveRect(wx, wy + winH * 0.75 - 1.5, winW, 3);
        }
      }
    }
  } else if (windowStyle === 'double_hung') {
    // Ithaca Colonial Revival / Residential wood-frame houses: crisp white 6-over-6 sash windows with slatted louvered shutters
    const floors = 3;
    const cols = 5;
    const fH = H / floors;
    const cW = W / cols;
    for (let r = 0; r < floors; r++) {
      for (let col = 0; col < cols; col++) {
        const cx = col * cW + cW * 0.5;
        const winW = cW * 0.38;
        const winH = fH * 0.52;
        const wx = cx - winW * 0.5;
        const wy = r * fH + (fH - winH) * 0.5;
        const shW = winW * 0.32;
        // Dark forest-green/charcoal louvered shutters with slat lines & drop shadow
        for (const sx of [wx - shW - 4, wx + winW + 4]) {
          ctx.fillStyle = 'rgba(0,0,0,0.24)';
          ctx.fillRect(sx + 2, wy + 2, shW, winH);
          ctx.fillStyle = '#24352c';
          ctx.fillRect(sx, wy, shW, winH);
          paintPBR(sx, wy, shW, winH, 212, 206);
          ctx.fillStyle = 'rgba(0,0,0,0.34)';
          for (let sy = wy + 4; sy < wy + winH - 3; sy += 5) {
            ctx.fillRect(sx + 2, sy, shW - 4, 1.5);
            paintPBR(sx + 2, sy, shW - 4, 1.5, 138, 224);
          }
        }
        // Molded white wooden crown header, casing & proud sill with drip undercut + cast shadow
        ctx.fillStyle = '#f2efe8';
        ctx.fillRect(wx - 6, wy - 8, winW + 12, 5);
        ctx.fillRect(wx - 4, wy - 4, winW + 8, winH + 6);
        paintPBR(wx - 6, wy - 8, winW + 12, 5, 238, 186);
        paintPBR(wx - 4, wy - 4, winW + 8, winH + 6, 232, 186);
        paintSill(wx - 6, wy + winH + 1, winW + 12, 5, '#f2efe8', 5);

        const lit = litLevel(r * 7 + col * 13);
        const blindFrac = ((r * 2 + col) % 3 === 0) ? 0.28 : 0;
        const lamp = lampColors[(r * 3 + col) % lampColors.length];
        fillGlass(wx, wy, winW, winH, '#6486a8', '#2b4158', lit, {
          blindFrac,
          emissiveColor: lamp,
          inset: 2,
          deepReveal: 0.38,
          sheenAlpha: 0.16,
        });

        // Crisp white 6-over-6 muntin grid + meeting rail with proud PBR relief (strictly masked out of emissive!)
        paintMullion(wx, wy + winH * 0.5 - 2, winW, 4, '#f5f2eb', 218, 165, true);
        paintMullion(wx + winW / 3 - 1, wy, 2, winH, '#f5f2eb', 212, 165, false);
        paintMullion(wx + (2 * winW) / 3 - 1, wy, 2, winH, '#f5f2eb', 212, 165, false);
        paintMullion(wx, wy + winH * 0.25 - 0.75, winW, 1.8, '#f5f2eb', 210, 165, true);
        paintMullion(wx, wy + winH * 0.75 - 0.75, winW, 1.8, '#f5f2eb', 210, 165, true);
        if (lit) {
          maskEmissiveRect(wx, wy + winH * 0.5 - 3, winW, 6);
          maskEmissiveRect(wx + winW / 3 - 1.8, wy, 3.6, winH);
          maskEmissiveRect(wx + (2 * winW) / 3 - 1.8, wy, 3.6, winH);
          maskEmissiveRect(wx, wy + winH * 0.25 - 1.2, winW, 2.8);
          maskEmissiveRect(wx, wy + winH * 0.75 - 1.2, winW, 2.8);
        }
      }
    }
  } else if (windowStyle === 'brick_punched') {
    // Georgian / Cornell Red-Brick academic & dorms: 6-over-6 white sash with splayed jack-arch lintels, shaded keystones & sill shadows
    const floors = 4;
    const cols = 5;
    const fH = H / floors;
    const cW = W / cols;
    for (let r = 0; r < floors; r++) {
      if (r === 1 || r === 3) {
        paintStringcourse(r * fH, 8, 8, false);
      } else {
        paintStringcourse(r * fH, 5, 5, false);
      }
      for (let col = 0; col < cols; col++) {
        const cx = col * cW + cW * 0.5;
        const winW = cW * 0.44;
        const winH = fH * 0.56;
        const wx = cx - winW * 0.5;
        const wy = r * fH + (fH - winH) * 0.52;

        // Splayed limestone jack-arch lintel with deep underside AO, radial joints & crisp keystone contrast
        const jackAO = ctx.createLinearGradient(0, wy - 2, 0, wy + 4);
        jackAO.addColorStop(0, 'rgba(0,0,0,0.66)');
        jackAO.addColorStop(0.5, 'rgba(0,0,0,0.32)');
        jackAO.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = jackAO;
        ctx.fillRect(wx - 7, wy - 2, winW + 14, 6);
        paintPBR(wx - 6, wy - 2, winW + 12, 2.5, 24, 240);
        const traceJackArch = (target) => {
          target.beginPath();
          target.moveTo(wx - 7, wy - 10);
          target.lineTo(wx + winW + 7, wy - 10);
          target.lineTo(wx + winW + 4, wy - 2);
          target.lineTo(wx - 4, wy - 2);
          target.closePath();
        };
        ctx.fillStyle = trimHex;
        traceJackArch(ctx);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,250,240,0.32)';
        ctx.fillRect(wx - 7, wy - 10, winW + 14, 1.8);
        bctx.fillStyle = 'rgb(244,244,244)';
        traceJackArch(bctx);
        bctx.fill();
        rctx.fillStyle = 'rgb(218,218,218)';
        traceJackArch(rctx);
        rctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.56)';
        ctx.lineWidth = 1.4;
        bctx.strokeStyle = 'rgb(26,26,26)';
        bctx.lineWidth = 1.8;
        for (let s = 1; s < 5; s++) {
          const sx = wx - 4 + ((winW + 8) * s) / 5;
          const tx = sx + (sx - cx) * 0.08;
          ctx.beginPath();
          ctx.moveTo(sx, wy - 2);
          ctx.lineTo(tx, wy - 10);
          ctx.stroke();
          bctx.beginPath();
          bctx.moveTo(sx, wy - 2);
          bctx.lineTo(tx, wy - 10);
          bctx.stroke();
        }
        // Raised central keystone with drop shadow, top highlight & carved bevel border
        ctx.fillStyle = 'rgba(0,0,0,0.50)';
        ctx.fillRect(cx - 4, wy - 11, 11, 12.5);
        ctx.fillStyle = trimHex;
        ctx.fillRect(cx - 5, wy - 13, 10, 12);
        ctx.fillStyle = 'rgba(255,252,244,0.38)';
        ctx.fillRect(cx - 5, wy - 13, 10, 2);
        ctx.strokeStyle = 'rgba(0,0,0,0.56)';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(cx - 5, wy - 13, 10, 12);
        paintPBR(cx - 5, wy - 13, 10, 12, 252, 212);
        bctx.strokeStyle = 'rgb(28,28,28)';
        bctx.lineWidth = 1.4;
        bctx.strokeRect(cx - 5, wy - 13, 10, 12);

        // Projecting limestone sill with proud top bevel (252), drip undercut (24) & cast-shadow gradient
        paintSill(wx - 7, wy + winH + 1, winW + 14, 7, trimHex, 7);

        // Crisp white wood window casing
        ctx.fillStyle = '#ede8dc';
        ctx.fillRect(wx - 2, wy - 2, winW + 4, winH + 3);
        paintPBR(wx - 2, wy - 2, winW + 4, winH + 3, 208, 170);

        const lit = litLevel(r * 13 + col * 7);
        const blindFrac = ((r * 3 + col * 2) % 4 === 0) ? 0.30 : 0;
        const lamp = lampColors[(r * 2 + col) % lampColors.length];
        fillGlass(wx, wy, winW, winH, '#5e81a3', '#283d52', lit, {
          blindFrac,
          emissiveColor: lamp,
          inset: 2,
          deepReveal: 0.4,
          sheenAlpha: 0.16,
        });

        // Crisp 6-over-6 Georgian muntins with proud PBR relief (strictly masked out of emissive!)
        paintMullion(wx, wy + winH * 0.5 - 2, winW, 4, '#f2ede2', 218, 165, true);
        paintMullion(wx + winW / 3 - 1, wy, 2, winH, '#f2ede2', 212, 165, false);
        paintMullion(wx + (2 * winW) / 3 - 1, wy, 2, winH, '#f2ede2', 212, 165, false);
        paintMullion(wx, wy + winH * 0.25 - 0.75, winW, 1.8, '#f2ede2', 210, 165, true);
        paintMullion(wx, wy + winH * 0.75 - 0.75, winW, 1.8, '#f2ede2', 210, 165, true);
        if (lit) {
          maskEmissiveRect(wx, wy + winH * 0.5 - 3, winW, 6);
          maskEmissiveRect(wx + winW / 3 - 1.8, wy, 3.6, winH);
          maskEmissiveRect(wx + (2 * winW) / 3 - 1.8, wy, 3.6, winH);
          maskEmissiveRect(wx, wy + winH * 0.25 - 1.2, winW, 2.8);
          maskEmissiveRect(wx, wy + winH * 0.75 - 1.2, winW, 2.8);
        }
      }
    }
  } else {
    // classical_tall: Grand 3-bay Beaux-Arts / Neoclassical Cornell limestone with recessed pediments, sill brackets & fluted pilasters
    const floors = 3;
    const cols = 3;
    const fH = H / floors;
    const cW = W / cols;
    // Continuous fluted classical limestone pilasters with shadow/highlight flutes
    for (let col = 0; col <= cols; col++) {
      const px = col * cW - 14;
      ctx.fillStyle = trimHex;
      ctx.fillRect(px, 0, 28, H);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(px + 5, 0, 3, H);
      ctx.fillRect(px + 13, 0, 3, H);
      ctx.fillRect(px + 21, 0, 3, H);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(px + 8, 0, 2, H);
      ctx.fillRect(px + 16, 0, 2, H);
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(px + 28, 0, 4, H);
      paintPBR(px, 0, 28, H, 236, 218);
      paintPBR(px + 5, 0, 3, H, 168, 226);
      paintPBR(px + 13, 0, 3, H, 168, 226);
      paintPBR(px + 21, 0, 3, H, 168, 226);
    }
    for (let r = 0; r < floors; r++) {
      paintStringcourse(r * fH, 10, 9, true);
      for (let col = 0; col < cols; col++) {
        const cx = col * cW + cW * 0.5;
        const winW = cW * 0.44;
        const winH = fH * 0.58;
        const wx = cx - winW * 0.5;
        const wy = r * fH + (fH - winH) * 0.58;

        // Molded limestone architrave surround with outer/inner contact AO
        ctx.fillStyle = 'rgba(0,0,0,0.36)';
        ctx.fillRect(wx - 5, wy - 3, winW + 13.5, winH + 7);
        ctx.fillStyle = trimHex;
        ctx.fillRect(wx - 6, wy - 4, winW + 12, winH + 6);
        paintPBR(wx - 6, wy - 4, winW + 12, winH + 6, 236, 218);

        // Bold triangular classical pediment with shaded tympanum on piano nobile floor, molded cornice hood on others
        if (r === 1) {
          const pedAO = ctx.createLinearGradient(0, wy - 6, 0, wy + 2);
          pedAO.addColorStop(0, 'rgba(0,0,0,0.66)');
          pedAO.addColorStop(0.5, 'rgba(0,0,0,0.30)');
          pedAO.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = pedAO;
          ctx.fillRect(wx - 16, wy - 6, winW + 32, 8);
          paintPBR(wx - 15, wy - 6, winW + 30, 2.5, 24, 240);
          const tracePed = (target) => {
            target.beginPath();
            target.moveTo(wx - 15, wy - 6);
            target.lineTo(cx, wy - 27);
            target.lineTo(wx + winW + 15, wy - 6);
            target.closePath();
          };
          ctx.fillStyle = trimHex;
          tracePed(ctx);
          ctx.fill();
          bctx.fillStyle = 'rgb(250,250,250)';
          tracePed(bctx);
          bctx.fill();
          rctx.fillStyle = 'rgb(216,216,216)';
          tracePed(rctx);
          rctx.fill();
          // Recessed shaded tympanum triangle inside pediment
          const traceTymp = (target) => {
            target.beginPath();
            target.moveTo(wx - 7, wy - 9);
            target.lineTo(cx, wy - 21);
            target.lineTo(wx + winW + 7, wy - 9);
            target.closePath();
          };
          ctx.fillStyle = 'rgba(0,0,0,0.38)';
          traceTymp(ctx);
          ctx.fill();
          bctx.fillStyle = 'rgb(126,126,126)';
          traceTymp(bctx);
          bctx.fill();
        } else {
          const hoodAO = ctx.createLinearGradient(0, wy - 4, 0, wy + 3);
          hoodAO.addColorStop(0, 'rgba(0,0,0,0.64)');
          hoodAO.addColorStop(0.5, 'rgba(0,0,0,0.28)');
          hoodAO.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = hoodAO;
          ctx.fillRect(wx - 14, wy - 4, winW + 28, 7);
          ctx.fillStyle = trimHex;
          ctx.fillRect(wx - 13, wy - 13, winW + 26, 9);
          ctx.fillStyle = 'rgba(255,250,240,0.34)';
          ctx.fillRect(wx - 13, wy - 13, winW + 26, 2);
          paintPBR(wx - 13, wy - 13, winW + 26, 9, 248, 216);
          paintPBR(wx - 13, wy - 4, winW + 26, 2.5, 24, 240);
        }

        // Proud sill with carved bracket consoles + drip undercut
        paintSill(wx - 11, wy + winH + 2, winW + 22, 9, trimHex, 8);
        // Sill brackets (consoles) with cast shadow
        ctx.fillStyle = 'rgba(0,0,0,0.46)';
        ctx.fillRect(wx - 7, wy + winH + 19, 8, 3.5);
        ctx.fillRect(wx + winW, wy + winH + 19, 8, 3.5);
        ctx.fillStyle = trimHex;
        ctx.fillRect(wx - 7, wy + winH + 13, 7, 6);
        ctx.fillRect(wx + winW, wy + winH + 13, 7, 6);
        paintPBR(wx - 7, wy + winH + 13, 7, 6, 242, 218);
        paintPBR(wx + winW, wy + winH + 13, 7, 6, 242, 218);
        // Inner architrave reveal shadow border
        ctx.fillStyle = 'rgba(14,16,20,0.56)';
        ctx.fillRect(wx - 2, wy - 2, winW + 4, winH + 3);

        const lit = litLevel(r * 11 + col * 17);
        const blindFrac = ((r * 2 + col) % 3 === 0) ? 0.25 : 0;
        const lamp = lampColors[(r * 3 + col) % lampColors.length];
        fillGlass(wx, wy, winW, winH, '#5a7fa4', '#24384c', lit, {
          blindFrac,
          emissiveColor: lamp,
          inset: 2,
          deepReveal: 0.4,
          sheenAlpha: 0.16,
        });

        // Bright crisp 12-pane classical muntins with proud PBR relief (strictly masked out of emissive!)
        paintMullion(wx, wy + winH * 0.28, winW, 3.5, '#f5f0e4', 218, 165, true);
        paintMullion(wx, wy + winH * 0.64, winW, 3.5, '#f5f0e4', 218, 165, true);
        paintMullion(wx + winW / 3 - 1.5, wy, 3, winH, '#f5f0e4', 214, 165, false);
        paintMullion(wx + (2 * winW) / 3 - 1.5, wy, 3, winH, '#f5f0e4', 214, 165, false);
        if (lit) {
          maskEmissiveRect(wx, wy + winH * 0.28 - 1, winW, 5.5);
          maskEmissiveRect(wx, wy + winH * 0.64 - 1, winW, 5.5);
          maskEmissiveRect(wx + winW / 3 - 2.5, wy, 5, winH);
          maskEmissiveRect(wx + (2 * winW) / 3 - 2.5, wy, 5, winH);
        }
      }
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;

  const emissiveMap = new THREE.CanvasTexture(ce);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;
  bumpMap.colorSpace = THREE.NoColorSpace;

  const normalMap = heightCanvasToNormalTexture(cb, W, H, 2.65);

  const roughnessMap = new THREE.CanvasTexture(cr);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 4;
  roughnessMap.colorSpace = THREE.NoColorSpace;

  return { map, emissiveMap, bumpMap, normalMap, roughnessMap };
}

function createRoadTexture() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const cb = document.createElement('canvas');
  cb.width = S;
  cb.height = S;
  const bctx = cb.getContext('2d');
  const cr = document.createElement('canvas');
  cr.width = S;
  cr.height = S;
  const rctx = cr.getContext('2d');

  // Weathered Ithaca asphalt base (matched to Campus Rd & Feeney Way Street View)
  ctx.fillStyle = '#4a4d54';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = 'rgb(128,128,128)';
  bctx.fillRect(0, 0, S, S);
  // Matte aggregate asphalt baseline roughness (rgb 238)
  rctx.fillStyle = 'rgb(238,238,238)';
  rctx.fillRect(0, 0, S, S);

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Multi-scale crushed traprock aggregate specks in diffuse, bump, and roughness
  for (let i = 0; i < 11000; i++) {
    const gx = Math.floor(rand() * S);
    const gy = Math.floor(rand() * S);
    const r = rand();
    const sz = r > 0.86 ? 3 : (r > 0.48 ? 2 : 1);
    const bright = rand() > 0.48;
    ctx.fillStyle = bright ? 'rgba(224,228,236,0.10)' : 'rgba(16,18,22,0.15)';
    ctx.fillRect(gx, gy, sz, sz);
    const bv = bright ? Math.floor(156 + rand() * 58) : Math.floor(68 + rand() * 44);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(gx, gy, sz, sz);
    const rv = Math.floor(225 + rand() * 18);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(gx, gy, sz, sz);
  }

  // Subtle transverse tar-sealed hairline cracks
  for (let k = 0; k < 4; k++) {
    let cy = Math.floor((k + 0.35 + rand() * 0.3) * (S / 4)) % S;
    let cx = Math.floor(rand() * S);
    const span = 120 + Math.floor(rand() * 210);
    ctx.strokeStyle = 'rgba(20,22,26,0.42)';
    ctx.lineWidth = 1.6;
    bctx.strokeStyle = 'rgb(44,44,44)';
    bctx.lineWidth = 2.0;
    rctx.strokeStyle = 'rgb(162,162,162)';
    rctx.lineWidth = 2.0;
    ctx.beginPath();
    bctx.beginPath();
    rctx.beginPath();
    ctx.moveTo(cx, cy);
    bctx.moveTo(cx, cy);
    rctx.moveTo(cx, cy);
    for (let s = 0; s < span; s += 14) {
      cx = (cx + 14) % S;
      cy = Math.max(2, Math.min(S - 2, cy + (rand() - 0.5) * 7));
      if (cx < 14) {
        ctx.moveTo(cx, cy);
        bctx.moveTo(cx, cy);
        rctx.moveTo(cx, cy);
      } else {
        ctx.lineTo(cx, cy);
        bctx.lineTo(cx, cy);
        rctx.lineTo(cx, cy);
      }
    }
    ctx.stroke();
    bctx.stroke();
    rctx.stroke();
  }

  // Subtle gutter aggregate raveling & curb-edge silt along left/right road shoulders
  for (const [gx0, gx1] of [[0, 22], [S - 22, S]]) {
    const gEdge = ctx.createLinearGradient(gx0 === 0 ? 0 : S, 0, gx0 === 0 ? 22 : S - 22, 0);
    gEdge.addColorStop(0, 'rgba(26,28,31,0.34)');
    gEdge.addColorStop(1, 'rgba(26,28,31,0)');
    ctx.fillStyle = gEdge;
    ctx.fillRect(gx0, 0, 22, S);
    for (let i = 0; i < 650; i++) {
      const rx = gx0 + Math.floor(rand() * 20);
      const ry = Math.floor(rand() * S);
      const sz = rand() > 0.65 ? 3 : 2;
      ctx.fillStyle = rand() > 0.45 ? 'rgba(18,20,24,0.28)' : 'rgba(196,198,204,0.16)';
      ctx.fillRect(rx, ry, sz, sz);
      bctx.fillStyle = rand() > 0.5 ? 'rgb(52,52,52)' : 'rgb(192,192,192)';
      bctx.fillRect(rx, ry, sz, sz);
      rctx.fillStyle = 'rgb(238,238,238)';
      rctx.fillRect(rx, ry, sz, sz);
    }
  }

  // Polished tire-track wheel paths in both travel lanes (darker diffuse, sharper smoother roughness rgb 156-172 vs 238 baseline)
  for (const wx of [100, 168, 344, 412]) {
    const g = ctx.createLinearGradient(wx - 30, 0, wx + 30, 0);
    g.addColorStop(0, 'rgba(18,20,24,0)');
    g.addColorStop(0.5, 'rgba(18,20,24,0.24)');
    g.addColorStop(1, 'rgba(18,20,24,0)');
    ctx.fillStyle = g;
    ctx.fillRect(wx - 30, 0, 60, S);

    const rg = rctx.createLinearGradient(wx - 30, 0, wx + 30, 0);
    rg.addColorStop(0, 'rgba(176,176,176,0)');
    rg.addColorStop(0.30, 'rgba(168,168,168,0.78)');
    rg.addColorStop(0.50, 'rgba(156,156,156,0.96)');
    rg.addColorStop(0.70, 'rgba(168,168,168,0.78)');
    rg.addColorStop(1, 'rgba(176,176,176,0)');
    rctx.fillStyle = rg;
    rctx.fillRect(wx - 30, 0, 60, S);
  }

  // Crisp white exclusive bike-lane edge stripes (slightly raised thermoplastic, smoother rgb 148)
  ctx.fillStyle = 'rgba(242,244,248,0.92)';
  ctx.fillRect(24, 0, 10, S);
  ctx.fillRect(S - 34, 0, 10, S);
  bctx.fillStyle = 'rgb(154,154,154)';
  bctx.fillRect(24, 0, 10, S);
  bctx.fillRect(S - 34, 0, 10, S);
  rctx.fillStyle = 'rgb(148,148,148)';
  rctx.fillRect(24, 0, 10, S);
  rctx.fillRect(S - 34, 0, 10, S);

  // Double yellow centerlines
  ctx.fillStyle = '#e8ba32';
  ctx.fillRect(240, 0, 10, S);
  ctx.fillRect(262, 0, 10, S);
  bctx.fillStyle = 'rgb(154,154,154)';
  bctx.fillRect(240, 0, 10, S);
  bctx.fillRect(262, 0, 10, S);
  rctx.fillStyle = 'rgb(148,148,148)';
  rctx.fillRect(240, 0, 10, S);
  rctx.fillRect(262, 0, 10, S);

  // Realistic tire-scuffed thermoplastic wear breaks & asphalt micro-abrasions on lane stripes
  for (const sx of [24, S - 34, 240, 262]) {
    for (let i = 0; i < 42; i++) {
      const wy = Math.floor(rand() * S);
      const wx = sx + Math.floor(rand() * 8);
      const ww = 2 + Math.floor(rand() * 5);
      const wh = 3 + Math.floor(rand() * 10);
      ctx.fillStyle = rand() > 0.35 ? 'rgba(72,75,82,0.52)' : 'rgba(34,36,42,0.40)';
      ctx.fillRect(wx, wy, ww, wh);
      bctx.fillStyle = 'rgb(122,122,122)';
      bctx.fillRect(wx, wy, ww, wh);
      rctx.fillStyle = 'rgb(218,218,218)';
      rctx.fillRect(wx, wy, ww, wh);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;
  bumpMap.colorSpace = THREE.NoColorSpace;

  const roughnessMap = new THREE.CanvasTexture(cr);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 4;
  roughnessMap.colorSpace = THREE.NoColorSpace;

  return { map, bumpMap, roughnessMap };
}

function createCrosswalkTexture() {
  const W = 256;
  const H = 128;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const cr = document.createElement('canvas');
  cr.width = W;
  cr.height = H;
  const rctx = cr.getContext('2d');

  // Crisp off-white matte thermoplastic bar base (high contrast vs polished worn aggregate)
  ctx.fillStyle = '#eff1f5';
  ctx.fillRect(0, 0, W, H);
  rctx.fillStyle = 'rgb(228,228,228)';
  rctx.fillRect(0, 0, W, H);

  let seed = 8831;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Twin wheel-track abrasion bands along the driving axis (u ≈ 0.30 & 0.70)
  for (const bandCenter of [Math.floor(W * 0.30), Math.floor(W * 0.70)]) {
    const bandHalf = 20;
    const grad = ctx.createLinearGradient(bandCenter - bandHalf, 0, bandCenter + bandHalf, 0);
    grad.addColorStop(0.0, 'rgba(54,58,66,0.0)');
    grad.addColorStop(0.28, 'rgba(52,56,64,0.28)');
    grad.addColorStop(0.50, 'rgba(42,46,54,0.42)');
    grad.addColorStop(0.72, 'rgba(52,56,64,0.28)');
    grad.addColorStop(1.0, 'rgba(54,58,66,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(bandCenter - bandHalf, 0, bandHalf * 2, H);

    // Polished exposed aggregate / rubberized track has much lower roughness than matte paint
    const rgrad = rctx.createLinearGradient(bandCenter - bandHalf, 0, bandCenter + bandHalf, 0);
    rgrad.addColorStop(0.0, 'rgba(110,110,110,0.0)');
    rgrad.addColorStop(0.30, 'rgba(104,104,104,0.72)');
    rgrad.addColorStop(0.50, 'rgba(88,88,88,0.88)');
    rgrad.addColorStop(0.70, 'rgba(104,104,104,0.72)');
    rgrad.addColorStop(1.0, 'rgba(110,110,110,0.0)');
    rctx.fillStyle = rgrad;
    rctx.fillRect(bandCenter - bandHalf, 0, bandHalf * 2, H);

    // Longitudinal tire-rub streaks & exposed stone grit inside each wheel track
    for (let s = 0; s < 26; s++) {
      const sx = bandCenter - bandHalf + Math.floor(rand() * bandHalf * 2);
      const sw = 1 + Math.floor(rand() * 3);
      ctx.fillStyle = rand() > 0.45 ? 'rgba(38,41,48,0.34)' : 'rgba(66,70,78,0.26)';
      ctx.fillRect(sx, 0, sw, H);
      rctx.fillStyle = 'rgb(98,98,98)';
      rctx.fillRect(sx, 0, sw, H);
    }
    for (let g = 0; g < 160; g++) {
      const gx = bandCenter - bandHalf + Math.floor(rand() * bandHalf * 2);
      const gy = Math.floor(rand() * H);
      const gw = 1 + Math.floor(rand() * 3);
      const gh = 2 + Math.floor(rand() * 5);
      ctx.fillStyle = rand() > 0.35 ? 'rgba(46,50,58,0.52)' : 'rgba(78,82,90,0.44)';
      ctx.fillRect(gx, gy, gw, gh);
      rctx.fillStyle = 'rgb(112,112,112)';
      rctx.fillRect(gx, gy, gw, gh);
    }
  }

  // Subtle cross-wear streaks & exposed asphalt micro-pitting across remaining thermoplastic paint
  for (let i = 0; i < 16; i++) {
    const sy = Math.floor(rand() * H);
    const sh = 2 + Math.floor(rand() * 4);
    ctx.fillStyle = `rgba(58,62,70,${(0.07 + rand() * 0.12).toFixed(2)})`;
    ctx.fillRect(0, sy, W, sh);
    rctx.fillStyle = 'rgb(168,168,168)';
    rctx.fillRect(0, sy, W, sh);
  }
  for (let i = 0; i < 340; i++) {
    const px = Math.floor(rand() * W);
    const py = Math.floor(rand() * H);
    const pw = 2 + Math.floor(rand() * 5);
    const ph = 1 + Math.floor(rand() * 3);
    ctx.fillStyle = rand() > 0.35 ? 'rgba(64,68,76,0.40)' : 'rgba(34,37,42,0.36)';
    ctx.fillRect(px, py, pw, ph);
    rctx.fillStyle = 'rgb(132,132,132)';
    rctx.fillRect(px, py, pw, ph);
  }

  // Sharper chipped thermoplastic outer edges along top/bottom & side margins
  for (let x = 0; x < W; x += 3) {
    const chipTop = 2 + Math.floor(rand() * 7);
    const chipBot = 2 + Math.floor(rand() * 7);
    const cw = 2 + Math.floor(rand() * 4);
    ctx.fillStyle = rand() > 0.3 ? 'rgba(42,46,54,0.72)' : 'rgba(60,64,72,0.52)';
    ctx.fillRect(x, 0, cw, chipTop);
    ctx.fillRect(x, H - chipBot, cw, chipBot);
    rctx.fillStyle = 'rgb(122,122,122)';
    rctx.fillRect(x, 0, cw, chipTop);
    rctx.fillRect(x, H - chipBot, cw, chipBot);
  }
  for (let y = 0; y < H; y += 4) {
    const chipL = 2 + Math.floor(rand() * 5);
    const chipR = 2 + Math.floor(rand() * 5);
    const ch = 2 + Math.floor(rand() * 4);
    ctx.fillStyle = 'rgba(46,50,58,0.62)';
    ctx.fillRect(0, y, chipL, ch);
    ctx.fillRect(W - chipR, y, chipR, ch);
    rctx.fillStyle = 'rgb(126,126,126)';
    rctx.fillRect(0, y, chipL, ch);
    rctx.fillRect(W - chipR, y, chipR, ch);
  }

  const map = new THREE.CanvasTexture(c);
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.CanvasTexture(cr);
  roughnessMap.anisotropy = 4;
  roughnessMap.colorSpace = THREE.NoColorSpace;
  return { map, roughnessMap };
}

function createCurbTopTexture() {
  const W = 256;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const cb = document.createElement('canvas');
  cb.width = W;
  cb.height = H;
  const bctx = cb.getContext('2d');
  const cr = document.createElement('canvas');
  cr.width = W;
  cr.height = H;
  const rctx = cr.getContext('2d');

  // Weathered Ithaca concrete / light granite curb base
  ctx.fillStyle = '#c5c2b8';
  ctx.fillRect(0, 0, W, H);
  bctx.fillStyle = 'rgb(148,148,148)';
  bctx.fillRect(0, 0, W, H);
  rctx.fillStyle = 'rgb(218,218,218)';
  rctx.fillRect(0, 0, W, H);

  let seed = 4919;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Mineral aggregate speckle & weathering variation
  for (let i = 0; i < 1400; i++) {
    const x = Math.floor(rand() * W);
    const y = Math.floor(rand() * H);
    const w = 1 + Math.floor(rand() * 3);
    const h = 1 + Math.floor(rand() * 3);
    const light = rand() > 0.48;
    ctx.fillStyle = light ? 'rgba(222,220,212,0.28)' : 'rgba(116,114,108,0.24)';
    ctx.fillRect(x, y, w, h);
    bctx.fillStyle = light ? 'rgb(166,166,166)' : 'rgb(126,126,126)';
    bctx.fillRect(x, y, w, h);
  }

  // Chipped curb arris lip along u ≈ 0.54 (x ≈ 132..146)
  for (let y = 0; y < H; y += 3) {
    const chip = rand() > 0.52;
    const cw = 3 + Math.floor(rand() * 8);
    const ch = 2 + Math.floor(rand() * 4);
    ctx.fillStyle = chip ? 'rgba(164,160,152,0.58)' : 'rgba(226,223,215,0.44)';
    ctx.fillRect(134 - Math.floor(cw * 0.4), y, cw, ch);
    bctx.fillStyle = chip ? 'rgb(92,92,92)' : 'rgb(196,196,196)';
    bctx.fillRect(134 - Math.floor(cw * 0.4), y, cw, ch);
  }

  // Tire-rub black rubber scuffs on the inner gutter-facing bevel (x ≈ 148..208)
  for (let i = 0; i < 22; i++) {
    const sy = Math.floor(rand() * H);
    const sh = 6 + Math.floor(rand() * 18);
    const sx = 148 + Math.floor(rand() * 34);
    const sw = 12 + Math.floor(rand() * 24);
    ctx.fillStyle = `rgba(48,50,54,${(0.16 + rand() * 0.22).toFixed(2)})`;
    ctx.fillRect(sx, sy, sw, sh);
    rctx.fillStyle = 'rgb(142,142,142)';
    rctx.fillRect(sx, sy, sw, sh);
  }

  // Salt-stained efflorescence & gutter grime along lower inner bevel (x ≈ 205..256)
  const saltGrad = ctx.createLinearGradient(196, 0, W, 0);
  saltGrad.addColorStop(0.0, 'rgba(228,230,232,0.0)');
  saltGrad.addColorStop(0.45, 'rgba(226,228,230,0.36)');
  saltGrad.addColorStop(0.78, 'rgba(120,118,112,0.38)');
  saltGrad.addColorStop(1.0, 'rgba(66,68,70,0.55)');
  ctx.fillStyle = saltGrad;
  ctx.fillRect(196, 0, W - 196, H);
  rctx.fillStyle = 'rgb(188,188,188)';
  rctx.fillRect(216, 0, W - 216, H);

  // Crisp concrete expansion joints every ~1.5m along the curb length (y = 64 & 192)
  for (const jy of [64, 192]) {
    ctx.fillStyle = 'rgba(54,55,58,0.78)';
    ctx.fillRect(0, jy - 2, W, 4);
    ctx.fillStyle = 'rgba(220,218,210,0.32)';
    ctx.fillRect(0, jy - 4, W, 2);
    bctx.fillStyle = 'rgb(44,44,44)';
    bctx.fillRect(0, jy - 2, W, 4);
    rctx.fillStyle = 'rgb(242,242,242)';
    rctx.fillRect(0, jy - 2, W, 4);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;
  bumpMap.colorSpace = THREE.NoColorSpace;
  const roughnessMap = new THREE.CanvasTexture(cr);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 4;
  roughnessMap.colorSpace = THREE.NoColorSpace;
  return { map, bumpMap, roughnessMap };
}

function createSolarPanelTexture() {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const cb = document.createElement('canvas');
  cb.width = S;
  cb.height = S;
  const bctx = cb.getContext('2d');

  // Anodized silver-aluminum outer module frame
  ctx.fillStyle = '#9aa4b0';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = 'rgb(230,230,230)';
  bctx.fillRect(0, 0, S, S);

  // Dark monocrystalline silicon indigo-blue backing
  ctx.fillStyle = '#0e1a33';
  ctx.fillRect(6, 6, S - 12, S - 12);
  bctx.fillStyle = 'rgb(120,120,120)';
  bctx.fillRect(6, 6, S - 12, S - 12);

  let seed = 6173;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const cols = 6;
  const rows = 10;
  const pad = 8;
  const cellW = (S - pad * 2) / cols;
  const cellH = (S - pad * 2) / rows;
  const cellShades = ['#112040', '#132448', '#0f1c38', '#152850', '#122244'];

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = pad + col * cellW;
      const y = pad + r * cellH;
      ctx.fillStyle = cellShades[Math.floor(rand() * cellShades.length)];
      ctx.fillRect(x + 1, y + 1, cellW - 2, cellH - 2);
      bctx.fillStyle = 'rgb(148,148,148)';
      bctx.fillRect(x + 1, y + 1, cellW - 2, cellH - 2);

      // Fine horizontal collector finger lines
      ctx.fillStyle = 'rgba(186,206,232,0.18)';
      for (let fy = y + 4; fy < y + cellH - 2; fy += 4) {
        ctx.fillRect(x + 2, fy, cellW - 4, 1);
      }
      // Crisp vertical silver busbars (2 per cell)
      ctx.fillStyle = 'rgba(220,230,242,0.68)';
      ctx.fillRect(x + cellW * 0.30, y + 1, 1.2, cellH - 2);
      ctx.fillRect(x + cellW * 0.70, y + 1, 1.2, cellH - 2);
    }
  }

  // Crisp bright silver inter-cell grid lines
  ctx.fillStyle = 'rgba(210,222,236,0.52)';
  for (let col = 1; col < cols; col++) {
    const gx = pad + col * cellW;
    ctx.fillRect(gx - 0.5, pad, 1.2, S - pad * 2);
    bctx.fillStyle = 'rgb(96,96,96)';
    bctx.fillRect(gx - 0.5, pad, 1.2, S - pad * 2);
  }
  for (let r = 1; r < rows; r++) {
    const gy = pad + r * cellH;
    ctx.fillRect(pad, gy - 0.5, S - pad * 2, 1.2);
    bctx.fillStyle = 'rgb(96,96,96)';
    bctx.fillRect(pad, gy - 0.5, S - pad * 2, 1.2);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;
  bumpMap.colorSpace = THREE.NoColorSpace;
  return { map, bumpMap };
}

function createSidewalkTexture() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const cb = document.createElement('canvas');
  cb.width = S;
  cb.height = S;
  const bctx = cb.getContext('2d');
  const cr = document.createElement('canvas');
  cr.width = S;
  cr.height = S;
  const rctx = cr.getContext('2d');

  // Recessed dark mortar / expansion joint bed
  ctx.fillStyle = '#5a5c5c';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = 'rgb(68,68,68)';
  bctx.fillRect(0, 0, S, S);
  rctx.fillStyle = 'rgb(245,245,245)';
  rctx.fillRect(0, 0, S, S);

  let seed = 9187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Ithaca bluestone / flagstone palette (warm-gray & blue-gray mineral tones)
  const slabPalette = ['#9c9ea0', '#8f969c', '#a6a39a', '#969ba0', '#a09e97', '#8b9196'];
  const borderPalette = ['#959799', '#8c9094', '#9e9b93', '#909498'];
  const borderW = 54;
  const joint = 4;
  const innerX0 = borderW + joint;
  const innerW = S - 2 * innerX0;

  const paintSlab = (x, y, w, h, color, bumpBase, roughBase) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    bctx.fillStyle = `rgb(${bumpBase},${bumpBase},${bumpBase})`;
    bctx.fillRect(x, y, w, h);
    rctx.fillStyle = `rgb(${roughBase},${roughBase},${roughBase})`;
    rctx.fillRect(x, y, w, h);
    // Crisp stone top-edge bevel highlight
    ctx.fillStyle = 'rgba(244,244,240,0.16)';
    ctx.fillRect(x, y, w, 2);
    ctx.fillRect(x, y, 2, h);
    ctx.fillStyle = 'rgba(28,32,36,0.18)';
    ctx.fillRect(x, y + h - 2, w, 2);
  };

  // Dressed bluestone border strips along left & right edges
  const borderRows = 4;
  const borderRowH = S / borderRows;
  for (let row = 0; row < borderRows; row++) {
    const y = row * borderRowH + joint * 0.5;
    const h = borderRowH - joint;
    const cL = borderPalette[Math.floor(rand() * borderPalette.length)];
    const cR = borderPalette[Math.floor(rand() * borderPalette.length)];
    const bL = Math.floor(198 + rand() * 24);
    const bR = Math.floor(198 + rand() * 24);
    paintSlab(joint * 0.5, y, borderW - joint, h, cL, bL, 184);
    paintSlab(S - borderW + joint * 0.5, y, borderW - joint, h, cR, bR, 184);
  }

  // Staggered coursed Ithaca bluestone flagstone slabs across the interior walkway
  const courseCount = 8;
  const courseH = S / courseCount;
  for (let row = 0; row < courseCount; row++) {
    const y = row * courseH + joint * 0.5;
    const h = courseH - joint;
    const splits = row % 2 === 0 ? [0, 0.36, 0.68, 1] : [0, 0.24, 0.58, 0.84, 1];
    for (let k = 0; k < splits.length - 1; k++) {
      const sx = innerX0 + Math.round(splits[k] * innerW) + (k === 0 ? 0 : joint * 0.5);
      const ex = innerX0 + Math.round(splits[k + 1] * innerW) - (k === splits.length - 2 ? 0 : joint * 0.5);
      const w = Math.max(8, ex - sx);
      const col = slabPalette[Math.floor(rand() * slabPalette.length)];
      const bumpBase = Math.floor(195 + rand() * 34);
      const roughBase = Math.floor(200 + rand() * 27);
      paintSlab(sx, y, w, h, col, bumpBase, roughBase);
    }
  }

  // Split-face bluestone mineral grain across slabs
  for (let i = 0; i < 6500; i++) {
    const gx = Math.floor(rand() * S);
    const gy = Math.floor(rand() * S);
    const bright = rand() > 0.48;
    ctx.fillStyle = bright ? 'rgba(250,248,242,0.08)' : 'rgba(34,38,44,0.09)';
    ctx.fillRect(gx, gy, 3, 2);
    const bv = bright ? Math.floor(210 + rand() * 24) : Math.floor(172 + rand() * 22);
    bctx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bctx.fillRect(gx, gy, 3, 2);
  }

  // Subtle damp/weathered outer walkway margin shading
  const leftGrad = ctx.createLinearGradient(0, 0, 44, 0);
  leftGrad.addColorStop(0, 'rgba(52,58,64,0.26)');
  leftGrad.addColorStop(1, 'rgba(52,58,64,0)');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(0, 0, 44, S);
  const rightGrad = ctx.createLinearGradient(S - 44, 0, S, 0);
  rightGrad.addColorStop(0, 'rgba(52,58,64,0)');
  rightGrad.addColorStop(1, 'rgba(52,58,64,0.26)');
  ctx.fillStyle = rightGrad;
  ctx.fillRect(S - 44, 0, 44, S);

  // Reinforce transverse expansion joints every 128px
  for (let y = 0; y < S; y += 128) {
    ctx.fillStyle = 'rgba(40,42,44,0.44)';
    ctx.fillRect(0, y, S, 3);
    bctx.fillStyle = 'rgb(64,64,64)';
    bctx.fillRect(0, y, S, 3);
    rctx.fillStyle = 'rgb(246,246,246)';
    rctx.fillRect(0, y, S, 3);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;
  bumpMap.colorSpace = THREE.NoColorSpace;

  const roughnessMap = new THREE.CanvasTexture(cr);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 4;
  roughnessMap.colorSpace = THREE.NoColorSpace;

  return { map, bumpMap, roughnessMap };
}

// Coursed Ithaca ashlar stone texture for retaining plinths & foundations (tinted per-building in _patchPlinthAo)
function createPlinthTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const cb = document.createElement('canvas');
  cb.width = 256;
  cb.height = 256;
  const bctx = cb.getContext('2d');
  // Deepened recessed mortar bed
  ctx.fillStyle = '#3a3732';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = 'rgb(24,24,24)';
  bctx.fillRect(0, 0, 256, 256);
  const tones = ['#9c978d', '#847f76', '#928d83', '#78736a', '#a49f95'];
  const bTones = ['rgb(236,236,236)', 'rgb(198,198,198)', 'rgb(220,220,220)', 'rgb(184,184,184)', 'rgb(244,244,244)'];
  for (let y = 0; y < 256; y += 16) {
    let x = ((y / 16) % 2) * -22;
    let idx = y;
    while (x < 256) {
      const bw = 28 + ((idx * 19) % 28);
      ctx.fillStyle = tones[idx % tones.length];
      ctx.fillRect(x + 1.5, y + 1.5, bw - 3, 13);
      // Sharpened sunlit upper & left chisel bevel highlights + deepened lower shadow undercut
      ctx.fillStyle = 'rgba(255,252,245,0.22)';
      ctx.fillRect(x + 1.5, y + 1.5, bw - 3, 2.0);
      ctx.fillStyle = 'rgba(255,252,245,0.11)';
      ctx.fillRect(x + 1.5, y + 1.5, 1.5, 12.5);
      ctx.fillStyle = 'rgba(0,0,0,0.40)';
      ctx.fillRect(x + 1.5, y + 12.3, bw - 3, 2.4);
      // Recessed vertical mortar shadow groove on block joint
      ctx.fillStyle = 'rgba(14,12,10,0.68)';
      ctx.fillRect(x - 0.8, y + 1.0, 2.2, 14.5);
      // Subtle pitched-face stone weathering & chisel streaks
      ctx.fillStyle = (idx % 3 === 0) ? 'rgba(24,22,18,0.13)' : 'rgba(255,248,236,0.06)';
      ctx.fillRect(x + 4, y + 3.2, Math.max(4, bw * 0.36), 8.6);
      // Deepened bump map: crisp chisel top lip, recessed underside & vertical mortar groove
      bctx.fillStyle = bTones[idx % bTones.length];
      bctx.fillRect(x + 1.5, y + 2.5, bw - 3, 10.0);
      bctx.fillStyle = 'rgb(252,252,252)';
      bctx.fillRect(x + 1.5, y + 1.5, bw - 3, 1.6);
      bctx.fillStyle = 'rgb(42,42,42)';
      bctx.fillRect(x + 1.5, y + 12.5, bw - 3, 1.8);
      bctx.fillStyle = 'rgb(22,22,22)';
      bctx.fillRect(x - 1.0, y, 2.5, 16);
      x += bw;
      idx++;
    }
    // Deep horizontal mortar joint shadow groove + crisp mineral catchlight along course lip
    ctx.fillStyle = 'rgba(14,12,10,0.72)';
    ctx.fillRect(0, y, 256, 2.2);
    ctx.fillStyle = 'rgba(242,236,226,0.22)';
    ctx.fillRect(0, y + 2.2, 256, 1.1);
    bctx.fillStyle = 'rgb(20,20,20)';
    bctx.fillRect(0, y, 256, 2.6);
  }
  // Subtle vertical base weathering / damp-earth contact gradient across lower courses
  const wGrad = ctx.createLinearGradient(0, 0, 0, 256);
  wGrad.addColorStop(0, 'rgba(0,0,0,0.10)');
  wGrad.addColorStop(0.25, 'rgba(0,0,0,0.0)');
  wGrad.addColorStop(0.75, 'rgba(0,0,0,0.03)');
  wGrad.addColorStop(1, 'rgba(18,16,12,0.18)');
  ctx.fillStyle = wGrad;
  ctx.fillRect(0, 0, 256, 256);
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(0.14, 0.14);
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(0.14, 0.14);
  bumpMap.anisotropy = 4;
  bumpMap.colorSpace = THREE.NoColorSpace;
  return { map, bumpMap };
}

function hashBuildingSeed(cx, cz, name = '') {
  let h = Math.imul(Math.round(cx * 3.1) | 0, 0x27d4eb2d) ^ Math.imul(Math.round(cz * 3.1) | 0, 0x165667b1);
  for (let i = 0; i < name.length; i++) {
    h = Math.imul(h ^ name.charCodeAt(i), 0x85ebca6b);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return h >>> 0;
}

// Build a world-space UV-mapped wall mesh around a polygon footprint so windows never stretch
function createWallRingGeometry(pts, baseY, height, tileW = 18.0, tileH = 12.0, opts = {}) {
  const { enableAO = true, tintRgb = [1, 1, 1], uOffset = 0, weathering = 0.55, mossyPlinth = false, eaveAOStrength = 1.0 } = opts || {};
  const useAO = Boolean(enableAO) && height > 2.6;
  const positions = [];
  const normals = [];
  const uvs = [];
  const colors = useAO ? [] : null;

  const n = pts.length;
  if (n < 3) {
    const emptyGeo = new THREE.BufferGeometry();
    emptyGeo.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
    emptyGeo.setAttribute('normal', new THREE.Float32BufferAttribute([], 3));
    emptyGeo.setAttribute('uv', new THREE.Float32BufferAttribute([], 2));
    return emptyGeo;
  }
  // Determine polygon centroid & winding so normals ALWAYS point outward
  let area = 0;
  let cx = 0, cz = 0;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[(i + 1) % n];
    area += (x0 * z1 - x1 * z0);
    cx += x0;
    cz += z0;
  }
  cx /= n;
  cz /= n;
  const flip = area < 0;
  const woundPts = flip ? pts.slice().reverse() : pts;

  const clampC = (v) => Math.max(0.4, Math.min(1.12, v));
  const clampFinalC = (v) => Math.max(0.32, Math.min(1.12, v));
  const [tR, tG, tB] = tintRgb;
  const tintC = (c) => [clampC(c[0] * tR), clampC(c[1] * tG), clampC(c[2] * tB)];
  const wStrength = Math.max(0.2, Math.min(1.0, Number.isFinite(weathering) ? weathering : 0.55));
  const eaveStr = Math.max(0.6, Math.min(1.3, Number.isFinite(eaveAOStrength) ? eaveAOStrength : 1.0));
  const botBlend = 0.52 + 0.54 * wStrength;
  const topBlend = Math.min(1.0, (0.68 + 0.30 * wStrength) * eaveStr);
  const botAO = [
    1.0 - (1.0 - 0.64) * botBlend,
    1.0 - (1.0 - 0.63) * botBlend,
    1.0 - (1.0 - 0.59) * botBlend,
  ];
  if (mossyPlinth && wStrength >= 0.60) {
    // Subtle mossy plinth vertex-color grounding on historic Collegiate Gothic walls
    const mossMix = Math.min(1.0, (wStrength - 0.55) / 0.35);
    botAO[0] *= 1.0 - 0.11 * mossMix;
    botAO[1] *= 1.0 - 0.02 * mossMix;
    botAO[2] *= 1.0 - 0.13 * mossMix;
  }
  // Crisp deepened cornice/eave topAO (~0.52-0.60 with subtle cool shadow fill)
  const topAO = [
    Math.max(0.50, 1.0 - 0.48 * topBlend),
    Math.max(0.51, 1.0 - 0.47 * topBlend),
    Math.max(0.55, 1.0 - 0.42 * topBlend),
  ];

  // Precompute per-vertex concave (re-entrant) courtyard corner AO on consistently wound polygon
  const neutralCorner = [1.0, 1.0, 1.0];
  const cornerConcaveT = useAO ? new Float32Array(n) : null;
  const cornerRgb = useAO ? new Array(n) : null;
  if (useAO) {
    const minTurn = 0.35; // ~20 deg re-entrant turn threshold
    const maxTurn = 1.65; // ~95 deg courtyard corner saturation
    const maxDepth = 0.16 + 0.06 * wStrength; // cornerAO ~0.82..0.78 at 90deg+ concave corners
    for (let i = 0; i < n; i++) {
      const prev = woundPts[(i - 1 + n) % n];
      const curr = woundPts[i];
      const next = woundPts[(i + 1) % n];
      const inX = curr[0] - prev[0];
      const inZ = curr[1] - prev[1];
      const outX = next[0] - curr[0];
      const outZ = next[1] - curr[1];
      const inLen = Math.hypot(inX, inZ);
      const outLen = Math.hypot(outX, outZ);
      let concaveT = 0;
      if (inLen > 1e-4 && outLen > 1e-4) {
        const ux0 = inX / inLen;
        const uz0 = inZ / inLen;
        const ux1 = outX / outLen;
        const uz1 = outZ / outLen;
        const cross = ux0 * uz1 - uz0 * ux1;
        const dot = Math.max(-1, Math.min(1, ux0 * ux1 + uz0 * uz1));
        const turnAngle = Math.atan2(-cross, dot);
        if (Number.isFinite(turnAngle) && turnAngle > minTurn) {
          const t = Math.max(0, Math.min(1, (turnAngle - minTurn) / (maxTurn - minTurn)));
          concaveT = t * t * (3 - 2 * t);
        }
      }
      cornerConcaveT[i] = concaveT;
      if (concaveT > 0.01) {
        const cMul = 1.0 - maxDepth * concaveT;
        cornerRgb[i] = [
          cMul * (1.0 - 0.03 * concaveT),
          cMul * (1.0 - 0.02 * concaveT),
          cMul * (1.0 + 0.02 * concaveT),
        ];
      } else {
        cornerRgb[i] = neutralCorner;
      }
    }
  }

  const hBot = useAO ? Math.min(2.2, height * 0.26) : 0;
  const hTop = useAO ? Math.min(0.88, height * 0.12) : 0;
  const strips = useAO
    ? [
        { yA: baseY, yB: baseY + hBot, vA: 0, vB: hBot / tileH, cA: tintC(botAO), cB: tintC([1.0, 1.0, 1.0]) },
        { yA: baseY + hBot, yB: baseY + height - hTop, vA: hBot / tileH, vB: (height - hTop) / tileH, cA: tintC([1.0, 1.0, 1.0]), cB: tintC([1.0, 1.0, 1.0]) },
        { yA: baseY + height - hTop, yB: baseY + height, vA: (height - hTop) / tileH, vB: height / tileH, cA: tintC([1.0, 1.0, 1.0]), cB: tintC(topAO) },
      ]
    : [
        { yA: baseY, yB: baseY + height, vA: 0, vB: height / tileH, cA: null, cB: null },
      ];

  let uAcc = uOffset;
  for (let i = 0; i < n; i++) {
    const iNext = (i + 1) % n;
    const [x0, z0] = woundPts[i];
    const [x1, z1] = woundPts[iNext];
    const dx = x1 - x0;
    const dz = z1 - z0;
    const segLen = Math.hypot(dx, dz);
    if (!Number.isFinite(segLen) || segLen < 0.2) continue;

    // Guaranteed outward normal (verified against centroid)
    let nx = dz / segLen;
    let nz = -dx / segLen;
    const mx = (x0 + x1) * 0.5 - cx;
    const mz = (z0 + z1) * 0.5 - cz;
    if (nx * mx + nz * mz < 0) {
      nx = -nx;
      nz = -nz;
    }

    // Subdivide long edges touching concave corners so courtyard AO falls off tightly (~2.6m)
    const isConcave0 = useAO && cornerConcaveT[i] > 0.01;
    const isConcave1 = useAO && cornerConcaveT[iNext] > 0.01;
    const cRgb0 = useAO ? cornerRgb[i] : neutralCorner;
    const cRgb1 = useAO ? cornerRgb[iNext] : neutralCorner;
    let subSegs;
    if (useAO && segLen > 3.0 && (isConcave0 || isConcave1)) {
      const retFrac = Math.min(2.6, segLen * 0.28) / segLen;
      if (isConcave0 && isConcave1) {
        subSegs = [
          { t0: 0, t1: retFrac, c0: cRgb0, c1: neutralCorner },
          { t0: retFrac, t1: 1 - retFrac, c0: neutralCorner, c1: neutralCorner },
          { t0: 1 - retFrac, t1: 1, c0: neutralCorner, c1: cRgb1 },
        ];
      } else if (isConcave0) {
        subSegs = [
          { t0: 0, t1: retFrac, c0: cRgb0, c1: neutralCorner },
          { t0: retFrac, t1: 1, c0: neutralCorner, c1: neutralCorner },
        ];
      } else {
        subSegs = [
          { t0: 0, t1: 1 - retFrac, c0: neutralCorner, c1: neutralCorner },
          { t0: 1 - retFrac, t1: 1, c0: neutralCorner, c1: cRgb1 },
        ];
      }
    } else {
      subSegs = [{ t0: 0, t1: 1, c0: cRgb0, c1: cRgb1 }];
    }

    for (const seg of subSegs) {
      const sx0 = x0 + dx * seg.t0;
      const sz0 = z0 + dz * seg.t0;
      const sx1 = x0 + dx * seg.t1;
      const sz1 = z0 + dz * seg.t1;
      const su0 = (uAcc + segLen * seg.t0) / tileW;
      const su1 = (uAcc + segLen * seg.t1) / tileW;
      const [c0r, c0g, c0b] = seg.c0;
      const [c1r, c1g, c1b] = seg.c1;

      for (const s of strips) {
        positions.push(
          sx0, s.yA, sz0,
          sx1, s.yA, sz1,
          sx1, s.yB, sz1,
          sx0, s.yA, sz0,
          sx1, s.yB, sz1,
          sx0, s.yB, sz0
        );
        for (let k = 0; k < 6; k++) normals.push(nx, 0, nz);
        uvs.push(su0, s.vA, su1, s.vA, su1, s.vB, su0, s.vA, su1, s.vB, su0, s.vB);
        if (colors) {
          const [rA, gA, bA] = s.cA;
          const [rB, gB, bB] = s.cB;
          const rA0 = clampFinalC(rA * c0r), gA0 = clampFinalC(gA * c0g), bA0 = clampFinalC(bA * c0b);
          const rA1 = clampFinalC(rA * c1r), gA1 = clampFinalC(gA * c1g), bA1 = clampFinalC(bA * c1b);
          const rB0 = clampFinalC(rB * c0r), gB0 = clampFinalC(gB * c0g), bB0 = clampFinalC(bB * c0b);
          const rB1 = clampFinalC(rB * c1r), gB1 = clampFinalC(gB * c1g), bB1 = clampFinalC(bB * c1b);
          colors.push(
            rA0, gA0, bA0,
            rA1, gA1, bA1,
            rB1, gB1, bB1,
            rA0, gA0, bA0,
            rB1, gB1, bB1,
            rB0, gB0, bB0
          );
        }
      }
    }
    uAcc += segLen;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (colors) {
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  }
  return geo;
}

// Procedural roof surface texture (slate shingles, terracotta clay tile, standing-seam metal, oxidized copper, or flat gravel/membrane)
function createRoofTexture(kind) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const cb = document.createElement('canvas');
  cb.width = S;
  cb.height = S;
  const bctx = cb.getContext('2d');
  const cr = document.createElement('canvas');
  cr.width = S;
  cr.height = S;
  const rctx = cr.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = 'rgb(180,180,180)';
  bctx.fillRect(0, 0, S, S);
  rctx.fillStyle = 'rgb(210,210,210)';
  rctx.fillRect(0, 0, S, S);

  let seed = kind === 'slate' ? 1337 : (kind === 'terracotta' ? 3863 : (kind === 'metal' ? 2749 : (kind === 'copper' ? 5197 : 7919)));
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (kind === 'slate') {
    // Staggered Ithaca split-slate courses: blue-gray, charcoal, subtle plum-slate & weathered lap moss
    const shades = ['#e4e9f0', '#cdd5e0', '#b8c0cc', '#cfc4ce', '#dfe4ec', '#aeb5c0', '#c4bac6', '#d6dde6'];
    bctx.fillStyle = 'rgb(54,54,54)';
    bctx.fillRect(0, 0, S, S);
    rctx.fillStyle = 'rgb(240,240,240)';
    rctx.fillRect(0, 0, S, S);
    const courseH = 32;
    const tileW = 64;
    for (let y = 0; y < S; y += courseH) {
      const off = ((y / courseH) % 2) * (tileW * 0.5);
      for (let x = -tileW; x < S + tileW; x += tileW) {
        const sx = x + off;
        const si = Math.floor(rand() * shades.length);
        const bv = Math.floor(184 + rand() * 56);
        const rv = Math.floor(142 + rand() * 78);
        ctx.fillStyle = shades[si];
        ctx.fillRect(sx + 2, y + 2, tileW - 3, courseH - 5);
        // Subtle vertical split-slate cleavage gradient
        const g = ctx.createLinearGradient(0, y + 2, 0, y + courseH - 3);
        g.addColorStop(0, 'rgba(255,255,255,0.14)');
        g.addColorStop(1, 'rgba(0,0,0,0.17)');
        ctx.fillStyle = g;
        ctx.fillRect(sx + 2, y + 2, tileW - 3, courseH - 5);
        // Occasional weathered lap moss along lower shingle lip
        if (rand() < 0.22) {
          ctx.fillStyle = 'rgba(72, 98, 58, 0.22)';
          ctx.fillRect(sx + 4, y + courseH - 10, tileW - 8, 6);
          rctx.fillStyle = 'rgb(246,246,246)';
          rctx.fillRect(sx + 4, y + courseH - 10, tileW - 8, 6);
        }

        bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bctx.fillRect(sx + 2, y + 2, tileW - 3, courseH - 6);
        rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rctx.fillRect(sx + 2, y + 2, tileW - 3, courseH - 5);
      }
      // Crisp lap-shadow undercut at the bottom of each course
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(0, y + courseH - 4, S, 4);
      bctx.fillStyle = 'rgb(36,36,36)';
      bctx.fillRect(0, y + courseH - 4, S, 4);
      rctx.fillStyle = 'rgb(246,246,246)';
      rctx.fillRect(0, y + courseH - 4, S, 4);
    }
    // Fine split-slate mineral grain & mica sparkle
    for (let i = 0; i < 4500; i++) {
      const gx = Math.floor(rand() * S);
      const gy = Math.floor(rand() * S);
      ctx.fillStyle = rand() > 0.48 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)';
      ctx.fillRect(gx, gy, 3, 1);
    }
  } else if (kind === 'terracotta') {
    // Scalloped barrel/Spanish clay-tile courses with kiln-fired sienna/terracotta/ochre per-tile variation,
    // curved lap-shadow bump/normal relief, and satin-matte glazed-clay roughness (128..215)
    const kilnShades = ['#fff1e4', '#f7dcc8', '#ebd0bc', '#fce6d0', '#e3c0a8', '#f2d5be', '#dcbaa2', '#fae9d6'];
    bctx.fillStyle = 'rgb(52,52,52)';
    bctx.fillRect(0, 0, S, S);
    rctx.fillStyle = 'rgb(198,198,198)';
    rctx.fillRect(0, 0, S, S);
    const courseH = 32;
    const tileW = 32;
    for (let y = 0; y < S; y += courseH) {
      for (let x = 0; x < S; x += tileW) {
        const si = Math.floor(rand() * kilnShades.length);
        ctx.fillStyle = kilnShades[si];
        ctx.fillRect(x, y, tileW, courseH - 3);

        // Curved horizontal barrel-tile crown highlight & flanking flute shadows
        const barrelGrad = ctx.createLinearGradient(x, 0, x + tileW, 0);
        barrelGrad.addColorStop(0.0, 'rgba(42,16,8,0.34)');
        barrelGrad.addColorStop(0.22, 'rgba(255,244,232,0.18)');
        barrelGrad.addColorStop(0.46, 'rgba(255,250,242,0.28)');
        barrelGrad.addColorStop(0.76, 'rgba(56,22,10,0.16)');
        barrelGrad.addColorStop(1.0, 'rgba(34,12,6,0.40)');
        ctx.fillStyle = barrelGrad;
        ctx.fillRect(x, y, tileW, courseH - 3);

        // Vertical kiln-fired warm gradient down each barrel course
        const vGrad = ctx.createLinearGradient(0, y, 0, y + courseH - 2);
        vGrad.addColorStop(0, 'rgba(255,245,235,0.10)');
        vGrad.addColorStop(0.75, 'rgba(0,0,0,0.06)');
        vGrad.addColorStop(1, 'rgba(36,14,6,0.28)');
        ctx.fillStyle = vGrad;
        ctx.fillRect(x, y, tileW, courseH - 2);

        // Scalloped lower tile lip shadow arc
        ctx.fillStyle = 'rgba(26,10,4,0.42)';
        ctx.beginPath();
        ctx.arc(x + tileW * 0.5, y + courseH - 5, tileW * 0.46, 0.12 * Math.PI, 0.88 * Math.PI);
        ctx.fill();

        // Curved barrel height profile for normal map: trough -> rounded crown -> trough
        const bGrad = bctx.createLinearGradient(x, 0, x + tileW, 0);
        bGrad.addColorStop(0.0, 'rgb(48,48,48)');
        bGrad.addColorStop(0.25, 'rgb(186,186,186)');
        bGrad.addColorStop(0.50, 'rgb(242,242,242)');
        bGrad.addColorStop(0.75, 'rgb(182,182,182)');
        bGrad.addColorStop(1.0, 'rgb(44,44,44)');
        bctx.fillStyle = bGrad;
        bctx.fillRect(x, y + 1, tileW, courseH - 5);

        // Satin-matte glazed-clay roughness variation (128..215): smoother crown, matte flute trough
        const crownR = Math.floor(128 + rand() * 34);
        const troughR = Math.floor(184 + rand() * 31);
        const rGrad = rctx.createLinearGradient(x, 0, x + tileW, 0);
        rGrad.addColorStop(0.0, `rgb(${troughR},${troughR},${troughR})`);
        rGrad.addColorStop(0.45, `rgb(${crownR},${crownR},${crownR})`);
        rGrad.addColorStop(1.0, `rgb(${troughR},${troughR},${troughR})`);
        rctx.fillStyle = rGrad;
        rctx.fillRect(x, y, tileW, courseH - 3);
      }
      // Deep curved lap-shadow undercut between courses
      ctx.fillStyle = 'rgba(24,10,4,0.44)';
      ctx.fillRect(0, y + courseH - 4, S, 4);
      bctx.fillStyle = 'rgb(28,28,28)';
      bctx.fillRect(0, y + courseH - 4, S, 4);
      rctx.fillStyle = 'rgb(215,215,215)';
      rctx.fillRect(0, y + courseH - 4, S, 4);
    }
    // Fine kiln-fired clay mineral speckling & subtle lichen flecks
    for (let i = 0; i < 3200; i++) {
      const gx = Math.floor(rand() * S);
      const gy = Math.floor(rand() * S);
      ctx.fillStyle = rand() > 0.52 ? 'rgba(255,240,224,0.10)' : 'rgba(54,24,12,0.12)';
      ctx.fillRect(gx, gy, 2, 2);
    }
  } else if (kind === 'metal') {
    // Standing-seam architectural metal panels with oil-canning subtlety and raised lock-seam ridges
    const panW = 32;
    for (let x = 0; x < S; x += panW) {
      const panShade = (x % (panW * 2) === 0) ? '#f7f8fa' : '#eaecef';
      const panGrad = ctx.createLinearGradient(x, 0, x + panW - 6, 0);
      panGrad.addColorStop(0, panShade);
      panGrad.addColorStop(0.45, '#ffffff');
      panGrad.addColorStop(1, '#e4e7ec');
      ctx.fillStyle = panGrad;
      ctx.fillRect(x, 0, panW - 5, S);

      // Subtle oil-canning tonal wave down the pan
      for (let y = 0; y < S; y += 64) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(x + 2, y, panW - 9, 64);
      }

      // Seam highlight + shadow crevice
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.fillRect(x + panW - 6, 0, 2, S);
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.fillRect(x + panW - 4, 0, 4, S);

      // Height: flat pan -> sharp raised lock-seam crest -> deeply recessed shadow slot
      bctx.fillStyle = 'rgb(154,154,154)';
      bctx.fillRect(x, 0, panW - 7, S);
      bctx.fillStyle = 'rgb(248,248,248)';
      bctx.fillRect(x + panW - 7, 0, 3, S);
      bctx.fillStyle = 'rgb(60,60,60)';
      bctx.fillRect(x + panW - 4, 0, 4, S);

      // Roughness: satin pans (106-140), shinier seam crests (82), matte crevices (218)
      const panR = Math.floor(106 + rand() * 34);
      rctx.fillStyle = `rgb(${panR},${panR},${panR})`;
      rctx.fillRect(x, 0, panW - 7, S);
      rctx.fillStyle = 'rgb(82,82,82)';
      rctx.fillRect(x + panW - 7, 0, 3, S);
      rctx.fillStyle = 'rgb(218,218,218)';
      rctx.fillRect(x + panW - 4, 0, 4, S);
    }
  } else if (kind === 'copper') {
    // Oxidized verdigris standing-seam copper ribs with high-contrast turquoise-mint oxide washes vs burnished bronze seams
    const panW = 32;
    for (let x = 0; x < S; x += panW) {
      const panGrad = ctx.createLinearGradient(x, 0, x + panW - 6, 0);
      panGrad.addColorStop(0, '#b8e2d3');
      panGrad.addColorStop(0.5, '#ddf3ea');
      panGrad.addColorStop(1, '#a6d4c4');
      ctx.fillStyle = panGrad;
      ctx.fillRect(x, 0, panW - 6, S);

      // Vertical turquoise-mint oxidized verdigris streaks & warm bronze runoff
      for (let s = 0; s < 8; s++) {
        const sx = x + 2 + Math.floor(rand() * (panW - 10));
        const sw = 2 + Math.floor(rand() * 4);
        const isVerdigris = rand() > 0.34;
        ctx.fillStyle = isVerdigris ? 'rgba(74,196,170,0.38)' : 'rgba(176,118,74,0.28)';
        ctx.fillRect(sx, 0, sw, S);
        rctx.fillStyle = isVerdigris ? 'rgb(238,238,238)' : 'rgb(132,132,132)';
        rctx.fillRect(sx, 0, sw, S);
      }

      // Warm burnished bronze-copper standing-seam ridge + specular crest + deep shadow crevice
      ctx.fillStyle = '#e8ad76';
      ctx.fillRect(x + panW - 7, 0, 3, S);
      ctx.fillStyle = '#ffdcb4';
      ctx.fillRect(x + panW - 7, 0, 1.2, S);
      ctx.fillStyle = 'rgba(28,22,16,0.48)';
      ctx.fillRect(x + panW - 4, 0, 4, S);

      bctx.fillStyle = 'rgb(148,148,148)';
      bctx.fillRect(x, 0, panW - 7, S);
      bctx.fillStyle = 'rgb(250,250,250)';
      bctx.fillRect(x + panW - 7, 0, 3, S);
      bctx.fillStyle = 'rgb(48,48,48)';
      bctx.fillRect(x + panW - 4, 0, 4, S);

      // Matte oxidized pans (208-242) vs smoother burnished bronze-copper seams (72-96)
      const panR = Math.floor(208 + rand() * 34);
      const seamR = Math.floor(72 + rand() * 24);
      rctx.fillStyle = `rgb(${panR},${panR},${panR})`;
      rctx.fillRect(x, 0, panW - 7, S);
      rctx.fillStyle = `rgb(${seamR},${seamR},${seamR})`;
      rctx.fillRect(x + panW - 7, 0, 3, S);
      rctx.fillStyle = 'rgb(238,238,238)';
      rctx.fillRect(x + panW - 4, 0, 4, S);
    }
    // Mottled patina speckling
    for (let i = 0; i < 3600; i++) {
      const gx = Math.floor(rand() * S);
      const gy = Math.floor(rand() * S);
      ctx.fillStyle = rand() > 0.5 ? 'rgba(212,248,236,0.20)' : 'rgba(66,122,106,0.18)';
      ctx.fillRect(gx, gy, 3, 5);
    }
  } else {
    // Flat architectural membrane with granular ballast gravel, weathered lap seams & subtle ponding sheen patches
    rctx.fillStyle = 'rgb(234,234,234)';
    rctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 9000; i++) {
      const gx = Math.floor(rand() * S);
      const gy = Math.floor(rand() * S);
      const sz = rand() > 0.72 ? 3 : 2;
      const bright = rand() > 0.5;
      ctx.fillStyle = bright ? 'rgba(255,255,255,0.13)' : 'rgba(28,30,34,0.16)';
      ctx.fillRect(gx, gy, sz, sz);
      const bv = bright ? Math.floor(198 + rand() * 44) : Math.floor(110 + rand() * 44);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(gx, gy, sz, sz);
      const rv = Math.floor(218 + rand() * 28);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(gx, gy, sz, sz);
    }
    // Subtle weathered ponding/damp sheen patches on flat membrane
    for (let p = 0; p < 7; p++) {
      const px = Math.floor(rand() * S);
      const py = Math.floor(rand() * S);
      const pr = 26 + Math.floor(rand() * 44);
      const pGrad = ctx.createRadialGradient(px, py, 2, px, py, pr);
      pGrad.addColorStop(0, 'rgba(22,26,32,0.16)');
      pGrad.addColorStop(1, 'rgba(22,26,32,0)');
      ctx.fillStyle = pGrad;
      ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
      const rGrad = rctx.createRadialGradient(px, py, 2, px, py, pr);
      rGrad.addColorStop(0, 'rgba(118,118,118,0.85)');
      rGrad.addColorStop(1, 'rgba(232,232,232,0)');
      rctx.fillStyle = rGrad;
      rctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    }
    for (let y = 0; y < S; y += 128) {
      ctx.fillStyle = 'rgba(0,0,0,0.20)';
      ctx.fillRect(0, y, S, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(0, y + 3, S, 2);
      bctx.fillStyle = 'rgb(74,74,74)';
      bctx.fillRect(0, y, S, 3);
      bctx.fillStyle = 'rgb(220,220,220)';
      bctx.fillRect(0, y + 3, S, 2);
      rctx.fillStyle = 'rgb(244,244,244)';
      rctx.fillRect(0, y, S, 3);
    }
    for (let x = 0; x < S; x += 128) {
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(x, 0, 3, S);
      bctx.fillStyle = 'rgb(80,80,80)';
      bctx.fillRect(x, 0, 3, S);
    }
    // Subtle perimeter ballast drift & roof-drain weathering rings
    for (let d = 0; d < 3; d++) {
      const dx = 96 + Math.floor(rand() * (S - 192));
      const dy = 96 + Math.floor(rand() * (S - 192));
      const dr = 18 + Math.floor(rand() * 20);
      const dGrad = ctx.createRadialGradient(dx, dy, 3, dx, dy, dr);
      dGrad.addColorStop(0, 'rgba(18,22,26,0.30)');
      dGrad.addColorStop(0.55, 'rgba(32,36,40,0.14)');
      dGrad.addColorStop(1, 'rgba(32,36,40,0)');
      ctx.fillStyle = dGrad;
      ctx.fillRect(dx - dr, dy - dr, dr * 2, dr * 2);
      ctx.fillStyle = 'rgba(18,20,24,0.45)';
      ctx.fillRect(dx - 3, dy - 3, 6, 6);
      bctx.fillStyle = 'rgb(52,52,52)';
      bctx.fillRect(dx - 3, dy - 3, 6, 6);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cb);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = 4;
  bumpMap.colorSpace = THREE.NoColorSpace;

  const normalMap = heightCanvasToNormalTexture(cb, S, S, kind === 'terracotta' ? 3.1 : (kind === 'slate' ? 2.8 : (kind === 'flat' ? 1.95 : 2.65)));

  const roughnessMap = new THREE.CanvasTexture(cr);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = 4;
  roughnessMap.colorSpace = THREE.NoColorSpace;

  return { map, bumpMap, normalMap, roughnessMap };
}

// Build a pitched hip / mansard / gable / barrel roof directly over an arbitrary polygon footprint
function createPitchedRoofGeometry(pts, eaveY, ridgeH, roofStyle) {
  const n = pts.length;
  let cx = 0, cz = 0;
  for (const [x, z] of pts) { cx += x; cz += z; }
  cx /= n;
  cz /= n;

  // Compute principal axis for nice ridge line on rectangular buildings
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;
  const bcx = (minX + maxX) * 0.5;
  const bcz = (minZ + maxZ) * 0.5;
  const isConcave = isNonConvexRoofPolygon(pts, cx, cz, bcx, bcz, roofStyle);

  const positions = [];
  const uvs = [];
  const pushTri = (ax, ay, az, bx, by, bz, dx, dy, dz) => {
    positions.push(ax, ay, az, bx, by, bz, dx, dy, dz);
    uvs.push(ax / 10, az / 10, bx / 10, bz / 10, dx / 10, dz / 10);
  };
  const topY = eaveY + ridgeH;

  if (isConcave && roofStyle !== 'barrel') {
    // Polygon-conformal stepped slate roof for concave L/U/C buildings (MVR, Anabel Taylor, Clara Dickson, Mews, Lyon)
    // so zero roof triangles ever span across an open courtyard!
    let area = 0;
    for (let i = 0; i < n; i++) {
      const [x0, z0] = pts[i];
      const [x1, z1] = pts[(i + 1) % n];
      area += (x0 * z1 - x1 * z0);
    }
    const flip = area < 0;
    const vNormals = pts.map(() => [0, 0]);
    for (let i = 0; i < n; i++) {
      const i0 = i;
      const i1 = (i + 1) % n;
      const [x0, z0] = flip ? pts[i1] : pts[i0];
      const [x1, z1] = flip ? pts[i0] : pts[i1];
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz) || 1;
      const nx = dz / len;
      const nz = -dx / len;
      vNormals[i0][0] += nx; vNormals[i0][1] += nz;
      vNormals[i1][0] += nx; vNormals[i1][1] += nz;
    }
    const eavePts = pts.map(([x, z], i) => {
      const nl = Math.hypot(vNormals[i][0], vNormals[i][1]) || 1;
      return [x + (vNormals[i][0] / nl) * 0.48, z + (vNormals[i][1] / nl) * 0.48];
    });
    const deckY = eaveY + Math.min(2.6, ridgeH * 0.48);
    // Perimeter sloped slate mansard/fascia ring connecting eavePts at eaveY up to pts at deckY
    for (let i = 0; i < n; i++) {
      const iNext = (i + 1) % n;
      const a0 = eavePts[i];
      const a1 = eavePts[iNext];
      const b0 = pts[i];
      const b1 = pts[iNext];
      pushTri(a0[0], eaveY, a0[1], a1[0], eaveY, a1[1], b1[0], deckY, b1[1]);
      pushTri(a0[0], eaveY, a0[1], b1[0], deckY, b1[1], b0[0], deckY, b0[1]);
    }
    // Conformal top deck via ShapeGeometry(shape) at deckY with world-space UVs
    const deckShape = new THREE.Shape();
    deckShape.moveTo(pts[0][0], -pts[0][1]);
    for (let i = 1; i < n; i++) deckShape.lineTo(pts[i][0], -pts[i][1]);
    deckShape.closePath();
    const deckGeo = new THREE.ShapeGeometry(deckShape);
    deckGeo.rotateX(-Math.PI / 2);
    const nonIdx = deckGeo.index ? deckGeo.toNonIndexed() : deckGeo;
    const dPos = nonIdx.attributes.position;
    for (let i = 0; i + 2 < dPos.count; i += 3) {
      pushTri(
        dPos.getX(i), deckY, dPos.getZ(i),
        dPos.getX(i + 1), deckY, dPos.getZ(i + 1),
        dPos.getX(i + 2), deckY, dPos.getZ(i + 2)
      );
    }
    deckGeo.dispose();
    if (nonIdx !== deckGeo) nonIdx.dispose();

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    return geo;
  }

  // Slightly overhang eaves by 0.45m outward from centroid
  const eavePts = pts.map(([x, z]) => {
    const dx = x - cx;
    const dz = z - cz;
    const d = Math.hypot(dx, dz) || 1;
    return [x + (dx / d) * 0.45, z + (dz / d) * 0.45];
  });

  if (roofStyle === 'barrel') {
    // True curved standing-seam barrel vault spanning the shorter axis along the longer axis
    const alongX = spanX >= spanZ;
    const halfLen = (alongX ? spanX : spanZ) * 0.5 + 0.35;
    const halfWid = (alongX ? spanZ : spanX) * 0.5 + 0.35;
    const segs = 10;
    for (let s = 0; s < segs; s++) {
      const a0 = (s / segs) * Math.PI;
      const a1 = ((s + 1) / segs) * Math.PI;
      const w0 = -Math.cos(a0) * halfWid;
      const w1 = -Math.cos(a1) * halfWid;
      const y0 = eaveY + Math.sin(a0) * ridgeH;
      const y1 = eaveY + Math.sin(a1) * ridgeH;
      if (alongX) {
        const x0 = cx - halfLen, x1 = cx + halfLen;
        pushTri(x0, y0, cz + w0, x1, y0, cz + w0, x1, y1, cz + w1);
        pushTri(x0, y0, cz + w0, x1, y1, cz + w1, x0, y1, cz + w1);
        // End tympanums
        pushTri(x0, eaveY, cz, x0, y1, cz + w1, x0, y0, cz + w0);
        pushTri(x1, eaveY, cz, x1, y0, cz + w0, x1, y1, cz + w1);
      } else {
        const z0 = cz - halfLen, z1 = cz + halfLen;
        pushTri(cx + w0, y0, z0, cx + w1, y1, z0, cx + w1, y1, z1);
        pushTri(cx + w0, y0, z0, cx + w1, y1, z1, cx + w0, y0, z1);
        // End tympanums
        pushTri(cx, eaveY, z0, cx + w0, y0, z0, cx + w1, y1, z0);
        pushTri(cx, eaveY, z1, cx + w1, y1, z1, cx + w0, y0, z1);
      }
    }
  } else if (roofStyle === 'mansard') {
    // Steep sloped slate skirt tapering inward 22% to a flat cap
    const capPts = eavePts.map(([x, z]) => [cx + (x - cx) * 0.78, cz + (z - cz) * 0.78]);
    for (let i = 0; i < n; i++) {
      const a0 = eavePts[i];
      const a1 = eavePts[(i + 1) % n];
      const b0 = capPts[i];
      const b1 = capPts[(i + 1) % n];
      pushTri(a0[0], eaveY, a0[1], a1[0], eaveY, a1[1], b1[0], topY, b1[1]);
      pushTri(a0[0], eaveY, a0[1], b1[0], topY, b1[1], b0[0], topY, b0[1]);
      // Cap triangle fan
      pushTri(cx, topY, cz, b0[0], topY, b0[1], b1[0], topY, b1[1]);
    }
  } else {
    // Hip / gable / gothic_steep: ridge line along longer axis (gables extend ridge closer to ends)
    const ridgeFactor = roofStyle === 'gable' ? 0.42 : 0.28;
    const ridgeHalf = Math.max(0, Math.abs(spanX - spanZ) * ridgeFactor);
    const alongX = spanX >= spanZ;
    for (let i = 0; i < n; i++) {
      const a0 = eavePts[i];
      const a1 = eavePts[(i + 1) % n];
      const mx = (a0[0] + a1[0]) * 0.5;
      const mz = (a0[1] + a1[1]) * 0.5;
      let rx = cx, rz = cz;
      if (alongX) rx = Math.max(cx - ridgeHalf, Math.min(cx + ridgeHalf, mx));
      else rz = Math.max(cz - ridgeHalf, Math.min(cz + ridgeHalf, mz));
      pushTri(a0[0], eaveY, a0[1], a1[0], eaveY, a1[1], rx, topY, rz);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

// Buildings that have full bespoke custom 3D models in src/world/regions/*.js
const CUSTOM_HERO_BUILDINGS = [
  'mcgraw tower',
  'uris library',
  'olin library',
  'bill and melinda gates hall',
  'duffield hall',
  'bradfield hall',
  'schoellkopf crescent',
  'schoellkopf pressbox',
  'barton hall',
  'lynah rink',
  'risley hall',
  'balch hall',
  'baker tower',
  'herbert f. johnson',
  'johnson museum',
  'sage chapel',
  'willard straight hall',
  'sibley hall',
  'mary donlon hall',
  'toni morrison hall',
  'morrison dining',
  'robert purcell community center',
  'appel commons',
  'bailey hall',
  'mann library',
  'the statler hotel',
  'stocking hall',
];

export class CampusBuilder {
  constructor(campusData, terrain, buildingCatalog = {}) {
    this.data = campusData;
    this.terrain = terrain;
    this.catalog = buildingCatalog || {};
    this.group = new THREE.Group();
    this.windowMaterials = [];
    this.facadeCache = new Map();
    this._facadeTexCache = new Map();
    this.roadMaterial = null;
    this.pathMaterial = null;
    this._roofTextures = null;
    const terrainRain = terrain?.getRainUniforms?.();
    this._sharedTerrainRainWet = terrainRain?.uRainWet || null;
    this._roofWeatherUniforms = {
      uSnowAmount: { value: 0.0 },
      uRainWet: this._sharedTerrainRainWet || { value: 0.0 },
    };
    this._facadeUniforms = {
      uNightGlow: { value: 0.0 },
      uRainWet: this._sharedTerrainRainWet || { value: 0.0 },
      uSnowAmount: { value: 0.0 },
      uSkyTop: { value: new THREE.Color('#3b74b8') },
      uSkyHorizon: { value: new THREE.Color('#cbe0f4') },
      uSunDir: { value: new THREE.Vector3(-0.46, 0.58, -0.67).normalize() },
      uSunGlint: { value: 0.32 },
    };
    this._currentWeather = 'clear';
    this._currentNightIntensity = 0;
    this._tmpColorA = new THREE.Color();
    this._tmpColorB = new THREE.Color();
    this._tmpColorC = new THREE.Color();
    this._tmpVecA = new THREE.Vector3();
    this._tmpVecB = new THREE.Vector3();
    this._tmpVecC = new THREE.Vector3();
    this._plinthMat = null;
    this.foliageMesh = null;
    this.foliageMat = null;
    this.buildingColliders = [];

    this._buildRoads();
    this._buildSteps();
    this._buildBuildings();
    this._buildTrees();
  }

  _getFacadeMaterial(wallHex, trimHex, windowStyle, interiorPalette = 'academic', nightOccupancy = null, weathering = 0.55, hasDisplayWindows = false, accentMode = 'none') {
    const paletteKey = (interiorPalette === 'historic' || interiorPalette === 'library' || interiorPalette === 'student_center' || interiorPalette === 'academic' || interiorPalette === 'lab' || interiorPalette === 'dorm' || interiorPalette === 'studio')
      ? interiorPalette
      : 'academic';
    const occNum = Number.isFinite(nightOccupancy)
      ? Math.round(Math.max(0.25, Math.min(0.92, nightOccupancy)) * 20) / 20
      : null;
    const wClamped = Number.isFinite(weathering) ? Math.max(0.2, Math.min(1.0, weathering)) : 0.55;
    const wBucket = Math.round(wClamped * 4) / 4;
    const displayFlag = Boolean(hasDisplayWindows);
    const accentKey = accentMode === 'tower' ? 'tower' : (accentMode === 'stairwell' ? 'stairwell' : 'none');
    const occSuffix = occNum !== null ? `|o${Math.round(occNum * 100)}` : '';
    const displaySuffix = displayFlag ? '|dw' : '';
    const accentSuffix = accentKey === 'tower' ? '|tw' : (accentKey === 'stairwell' ? '|sw' : '');
    const matKey = `${wallHex}|${trimHex}|${windowStyle}|${paletteKey}${occSuffix}|w${Math.round(wBucket * 100)}${displaySuffix}${accentSuffix}`;
    if (this.facadeCache.has(matKey)) return this.facadeCache.get(matKey);
    const texKey = `${wallHex}|${trimHex}|${windowStyle}`;
    let textures = this._facadeTexCache.get(texKey);
    if (!textures) {
      textures = createFacadeTextures(wallHex, trimHex, windowStyle);
      this._facadeTexCache.set(texKey, textures);
    }
    const { map, emissiveMap, normalMap, roughnessMap } = textures;
    const isCurtain = windowStyle === 'modern_curtain' || windowStyle === 'greenhouse_glass';
    const isModernGlass = windowStyle === 'modern_panel' || windowStyle === 'midcentury_ribbon';
    const isGlassy = isCurtain || isModernGlass;
    const nScale = isGlassy ? 0.52 : 0.96;
    const mat = new THREE.MeshStandardMaterial({
      map,
      normalMap,
      normalScale: new THREE.Vector2(nScale, nScale),
      roughnessMap,
      roughness: 1.0,
      emissive: new THREE.Color('#ffbd63'),
      emissiveMap,
      emissiveIntensity: 0,
      metalness: isCurtain ? 0.44 : (isModernGlass ? 0.34 : 0.08),
      envMapIntensity: isCurtain ? 1.45 : (isModernGlass ? 1.25 : 1.0),
      vertexColors: true,
      side: THREE.DoubleSide,
    });
    if (isCurtain) {
      mat.userData.keepPBR = true;
    }
    mat.userData.keepShaderHook = true;
    this._patchFacadeInteriorShader(mat, windowStyle, paletteKey, occNum, wBucket, displayFlag, accentKey);
    this.facadeCache.set(matKey, mat);
    this.windowMaterials.push(mat);
    return mat;
  }

  // GPU interior-mapping parallax room depth, grazing-angle Fresnel sky reflection & masonry micro-weathering
  _patchFacadeInteriorShader(mat, windowStyle, interiorPalette = 'academic', nightOccupancy = null, weathering = 0.55, hasDisplayWindows = false, accentMode = 'none') {
    let styleGroup = 'classical';
    let gridX = '3.0';
    let gridY = '3.0';
    if (windowStyle === 'modern_curtain' || windowStyle === 'greenhouse_glass') {
      styleGroup = 'curtain';
      gridX = '6.0';
      gridY = '3.0';
    } else if (windowStyle === 'modern_panel' || windowStyle === 'midcentury_ribbon' || windowStyle === 'brutalist_slit' || windowStyle === 'windowless') {
      styleGroup = 'modern';
      gridX = '4.0';
      gridY = '3.0';
    } else if (windowStyle === 'gothic_lancet' || windowStyle === 'roman_arched' || windowStyle === 'tudor_brick' || windowStyle === 'barn_timber') {
      styleGroup = 'historic';
      gridX = '2.0';
      gridY = '3.0';
    }

    const palettePresets = {
      library: {
        wall: 'vec3(0.44, 0.29, 0.17)',
        ceil: 'vec3(0.72, 0.62, 0.49)',
        floor: 'vec3(0.20, 0.13, 0.08)',
        lamp: 'vec3(1.00, 0.70, 0.30)',
        shelfProb: '0.18',
        shelfStrength: '0.78',
        trofferW: '0.20',
        trofferD: '0.20',
        blindProb: '0.26',
        curtainProb: '0.24',
        blindMax: '0.44',
        blindCol: 'vec3(0.82, 0.75, 0.64)',
        curtainCol: 'vec3(0.80, 0.70, 0.56)',
        blindNightMix: '0.44',
        blindDim: '0.30',
        unoccGlow: '0.08',
        defaultOcc: 0.86,
        lumaGain: '1.14',
        warmCut: '0.54',
        neutralCut: '0.86',
        coolCut: '0.93',
        warmTint: 'vec3(1.00, 0.72, 0.34)',
        neutralTint: 'vec3(0.98, 0.93, 0.82)',
        coolTint: 'vec3(0.88, 0.93, 0.97)',
        bedsideTint: 'vec3(1.00, 0.64, 0.26)',
        twilightShift: 'vec3(1.05, 0.89, 0.64)',
        twilightStrength: '0.46',
        clerestory: '0.44',
        clerestoryCol: 'vec3(1.00, 0.76, 0.40)',
      },
      student_center: {
        wall: 'vec3(0.76, 0.64, 0.49)',
        ceil: 'vec3(0.90, 0.82, 0.70)',
        floor: 'vec3(0.32, 0.22, 0.14)',
        lamp: 'vec3(1.00, 0.76, 0.40)',
        shelfProb: '0.32',
        shelfStrength: '0.54',
        trofferW: '0.24',
        trofferD: '0.24',
        blindProb: '0.18',
        curtainProb: '0.18',
        blindMax: '0.34',
        blindCol: 'vec3(0.88, 0.80, 0.68)',
        curtainCol: 'vec3(0.86, 0.75, 0.60)',
        blindNightMix: '0.40',
        blindDim: '0.24',
        unoccGlow: '0.10',
        defaultOcc: 0.84,
        lumaGain: '0.94',
        warmCut: '0.54',
        neutralCut: '0.84',
        coolCut: '0.92',
        warmTint: 'vec3(1.00, 0.72, 0.38)',
        neutralTint: 'vec3(1.00, 0.85, 0.62)',
        coolTint: 'vec3(0.90, 0.93, 0.98)',
        bedsideTint: 'vec3(1.00, 0.65, 0.32)',
        twilightShift: 'vec3(1.04, 0.89, 0.68)',
        twilightStrength: '0.38',
        clerestory: '0.52',
        clerestoryCol: 'vec3(1.00, 0.78, 0.44)',
      },
      historic: {
        wall: 'vec3(0.62, 0.54, 0.44)',
        ceil: 'vec3(0.79, 0.73, 0.64)',
        floor: 'vec3(0.28, 0.20, 0.14)',
        lamp: 'vec3(1.00, 0.78, 0.44)',
        shelfProb: '0.36',
        shelfStrength: '0.60',
        trofferW: '0.20',
        trofferD: '0.21',
        blindProb: '0.28',
        curtainProb: '0.38',
        blindMax: '0.48',
        blindCol: 'vec3(0.84, 0.79, 0.71)',
        curtainCol: 'vec3(0.84, 0.75, 0.63)',
        blindNightMix: '0.48',
        blindDim: '0.34',
        unoccGlow: '0.05',
        defaultOcc: 0.46,
        lumaGain: '1.05',
        warmCut: '0.48',
        neutralCut: '0.78',
        coolCut: '0.88',
        warmTint: 'vec3(1.00, 0.75, 0.44)',
        neutralTint: 'vec3(1.00, 0.88, 0.68)',
        coolTint: 'vec3(0.88, 0.93, 0.99)',
        bedsideTint: 'vec3(1.00, 0.68, 0.36)',
        twilightShift: 'vec3(1.03, 0.91, 0.74)',
        twilightStrength: '0.36',
        clerestory: '0.0',
        clerestoryCol: 'vec3(1.00, 0.82, 0.52)',
      },
      dorm: {
        wall: 'vec3(0.76, 0.67, 0.56)',
        ceil: 'vec3(0.88, 0.83, 0.76)',
        floor: 'vec3(0.34, 0.25, 0.18)',
        lamp: 'vec3(1.00, 0.78, 0.42)',
        shelfProb: '0.48',
        shelfStrength: '0.50',
        trofferW: '0.19',
        trofferD: '0.20',
        blindProb: '0.32',
        curtainProb: '0.42',
        blindMax: '0.56',
        blindCol: 'vec3(0.93, 0.85, 0.73)',
        curtainCol: 'vec3(0.91, 0.82, 0.70)',
        blindNightMix: '0.36',
        blindDim: '0.22',
        unoccGlow: '0.06',
        defaultOcc: 0.66,
        lumaGain: '0.98',
        warmCut: '0.44',
        neutralCut: '0.64',
        coolCut: '0.80',
        warmTint: 'vec3(1.00, 0.70, 0.34)',
        neutralTint: 'vec3(1.00, 0.84, 0.60)',
        coolTint: 'vec3(0.78, 0.89, 1.00)',
        bedsideTint: 'vec3(1.00, 0.60, 0.25)',
        twilightShift: 'vec3(1.06, 0.85, 0.58)',
        twilightStrength: '0.56',
        clerestory: '0.0',
        clerestoryCol: 'vec3(1.00, 0.82, 0.52)',
      },
      lab: {
        wall: 'vec3(0.74, 0.86, 0.90)',
        ceil: 'vec3(0.94, 0.97, 1.00)',
        floor: 'vec3(0.36, 0.43, 0.47)',
        lamp: 'vec3(0.78, 0.94, 1.00)',
        shelfProb: '0.56',
        shelfStrength: '0.45',
        trofferW: '0.34',
        trofferD: '0.32',
        blindProb: '0.28',
        curtainProb: '0.06',
        blindMax: '0.32',
        blindCol: 'vec3(0.84, 0.88, 0.90)',
        curtainCol: 'vec3(0.82, 0.85, 0.88)',
        blindNightMix: '0.52',
        blindDim: '0.32',
        unoccGlow: '0.06',
        defaultOcc: 0.58,
        lumaGain: '1.08',
        warmCut: '0.15',
        neutralCut: '0.42',
        coolCut: '0.90',
        warmTint: 'vec3(0.98, 0.88, 0.72)',
        neutralTint: 'vec3(0.94, 0.96, 1.00)',
        coolTint: 'vec3(0.82, 0.93, 1.00)',
        bedsideTint: 'vec3(0.96, 0.82, 0.62)',
        twilightShift: 'vec3(0.98, 0.99, 1.02)',
        twilightStrength: '0.16',
        clerestory: '0.0',
        clerestoryCol: 'vec3(0.95, 0.98, 1.00)',
      },
      studio: {
        wall: 'vec3(0.84, 0.85, 0.84)',
        ceil: 'vec3(0.95, 0.96, 0.97)',
        floor: 'vec3(0.46, 0.47, 0.48)',
        lamp: 'vec3(0.94, 0.97, 1.00)',
        shelfProb: '0.52',
        shelfStrength: '0.46',
        trofferW: '0.28',
        trofferD: '0.28',
        blindProb: '0.26',
        curtainProb: '0.08',
        blindMax: '0.30',
        blindCol: 'vec3(0.90, 0.91, 0.90)',
        curtainCol: 'vec3(0.88, 0.88, 0.86)',
        blindNightMix: '0.46',
        blindDim: '0.28',
        unoccGlow: '0.07',
        defaultOcc: 0.78,
        lumaGain: '1.02',
        warmCut: '0.15',
        neutralCut: '0.55',
        coolCut: '0.90',
        warmTint: 'vec3(1.00, 0.86, 0.66)',
        neutralTint: 'vec3(0.96, 0.97, 1.00)',
        coolTint: 'vec3(0.86, 0.94, 1.00)',
        bedsideTint: 'vec3(1.00, 0.78, 0.52)',
        twilightShift: 'vec3(0.99, 0.99, 1.01)',
        twilightStrength: '0.14',
        clerestory: '0.58',
        clerestoryCol: 'vec3(0.95, 0.98, 1.00)',
      },
      academic: {
        wall: 'vec3(0.71, 0.68, 0.62)',
        ceil: 'vec3(0.86, 0.84, 0.81)',
        floor: 'vec3(0.34, 0.30, 0.26)',
        lamp: 'vec3(0.95, 0.92, 0.84)',
        shelfProb: '0.40',
        shelfStrength: '0.55',
        trofferW: '0.21',
        trofferD: '0.22',
        blindProb: '0.42',
        curtainProb: '0.16',
        blindMax: '0.48',
        blindCol: 'vec3(0.84, 0.81, 0.75)',
        curtainCol: 'vec3(0.84, 0.79, 0.71)',
        blindNightMix: '0.48',
        blindDim: '0.34',
        unoccGlow: '0.04',
        defaultOcc: 0.42,
        lumaGain: '1.10',
        warmCut: '0.24',
        neutralCut: '0.62',
        coolCut: '0.92',
        warmTint: 'vec3(1.00, 0.78, 0.46)',
        neutralTint: 'vec3(0.96, 0.95, 0.89)',
        coolTint: 'vec3(0.84, 0.93, 1.00)',
        bedsideTint: 'vec3(1.00, 0.70, 0.38)',
        twilightShift: 'vec3(1.01, 0.95, 0.85)',
        twilightStrength: '0.24',
        clerestory: '0.0',
        clerestoryCol: 'vec3(1.00, 0.84, 0.56)',
      },
    };
    const pKey = palettePresets[interiorPalette] ? interiorPalette : 'academic';
    const pal = palettePresets[pKey];
    const isWarmGroundFacade = pKey === 'library' || pKey === 'student_center' || Boolean(hasDisplayWindows);
    const warmGroundStr = isWarmGroundFacade ? '1.0' : '0.0';
    const displayTag = hasDisplayWindows ? '-dw' : '';
    const accentKey = accentMode === 'tower' ? 'tower' : (accentMode === 'stairwell' ? 'stairwell' : 'none');
    const accentTag = accentKey === 'tower' ? '-tw' : (accentKey === 'stairwell' ? '-sw' : '');
    const stairwellBayGlsl = accentKey !== 'none'
      ? `
               float swFaceSeed = facadeHash21(floor(vFacadeWorldPos.xz * 0.035) + vec2(37.1, 89.3));
               float swSpan = max(${gridX} * 2.0, 5.0);
               float swTargetCol = floor(swFaceSeed * swSpan);
               float swColIdx = mod(floor(roomUvFull.x), swSpan);
               float isStairBay = 1.0 - step(0.5, abs(swColIdx - swTargetCol));`
      : `
               float isStairBay = 0.0;`;
    const stairwellTowerEmissiveGlsl = accentKey !== 'none'
      ? `
               // Warm 2600K stairwell circulation bay (early-dusk ramp uNightGlow > 0.03, half-story landing offset, never blocked by blinds)
               vec3 accentEmissive = vec3(0.0);
               if (uNightGlow > 0.03) {
                 float swDuskRamp = smoothstep(0.03, 0.36, uNightGlow);
                 if (isStairBay > 0.5) {
                   float swLandingPhase = fract(roomUvFull.y + 0.5);
                   float swLandingBand = exp(-pow((swLandingPhase - 0.52) * 3.1, 2.0));
                   float swFlightShade = mix(0.76, 1.08, smoothstep(0.18, 0.85, fract(cellUv.x * 0.65 + swLandingPhase * 0.85)));
                   vec3 swCol2600K = vec3(1.00, 0.66, 0.26);
                   accentEmissive += swCol2600K * (swDuskRamp * (0.44 + 0.42 * swLandingBand) * swFlightShade);
                   roomCol = mix(roomCol, roomCol * vec3(1.08, 0.94, 0.78) + swCol2600K * 0.10, swDuskRamp * 0.42);
                 }${accentKey === 'tower' ? `
                 // Upper-story belfry / tower lantern-warmth accent on top story band
                 float twTopBand = smoothstep(0.82, 1.55, vFacadeUv.y) * 0.55;
                 #ifdef USE_COLOR
                   float twVCol = dot(vColor.rgb, vec3(0.299, 0.587, 0.114));
                   float twEaveProx = smoothstep(0.92, 0.60, twVCol) * smoothstep(0.45, 0.85, vFacadeUv.y);
                   twTopBand = max(twTopBand, twEaveProx);
                 #endif
                 float twArchGrad = 0.74 + 0.26 * sin(clamp(cellUv.x, 0.0, 1.0) * 3.14159);
                 vec3 twLanternCol = vec3(1.00, 0.71, 0.30);
                 accentEmissive += twLanternCol * (clamp(twTopBand, 0.0, 1.0) * swDuskRamp * 0.64 * twArchGrad);` : ''}
               }`
      : `
               vec3 accentEmissive = vec3(0.0);`;
    const occRate = Number.isFinite(nightOccupancy)
      ? Math.max(0.25, Math.min(0.92, nightOccupancy))
      : pal.defaultOcc;
    const occRateStr = occRate.toFixed(2);
    const occTag = Number.isFinite(nightOccupancy) ? `-o${Math.round(occRate * 100)}` : '';
    const enableIvy = windowStyle === 'gothic_lancet' || windowStyle === 'tudor_brick';
    const ivyGlsl = enableIvy
      ? `
               // Zero-draw-call Collegiate Gothic climbing ivy tendrils on non-glass masonry
               float ivyBay = sin(vFacadeWorldPos.x * 0.23 + vFacadeWorldPos.z * 0.29) * 0.5 + 0.5;
               float ivyPatch = smoothstep(0.42, 0.74, ivyBay);
               float ivyReach = mix(0.28, 0.78, sin(vFacadeWorldPos.x * 0.13 - vFacadeWorldPos.z * 0.17) * 0.5 + 0.5);
               float ivyHeightFade = 1.0 - smoothstep(0.06, ivyReach, vFacadeUv.y);
               float vineWave = sin(vFacadeWorldPos.x * 2.4 + vFacadeWorldPos.z * 2.1 + sin(vFacadeWorldPos.y * 1.35) * 1.4) * 0.5 + 0.5;
               float vineTendril = smoothstep(0.36, 0.68, vineWave);
               float leafCluster = (sin(vFacadeWorldPos.x * 9.5 + vFacadeWorldPos.y * 8.2) * cos(vFacadeWorldPos.z * 9.1 - vFacadeWorldPos.y * 7.6)) * 0.5 + 0.5;
               float ivyMask = clamp(ivyPatch * ivyHeightFade * mix(0.55, 1.0, vineTendril) * smoothstep(0.26, 0.62, leafCluster + 0.22 * ivyHeightFade), 0.0, 0.92);
               if (ivyMask > 0.02) {
                 vec3 ivyCol = mix(vec3(0.16, 0.29, 0.13), vec3(0.24, 0.39, 0.18), leafCluster);
                 if (uSnowAmount > 0.01) {
                   vec3 dormantIvy = vec3(0.24, 0.25, 0.20);
                   ivyCol = mix(ivyCol, dormantIvy, uSnowAmount * 0.65);
                   ivyCol = mix(ivyCol, vec3(0.76, 0.80, 0.86), uSnowAmount * 0.28 * leafCluster);
                 }
                 diffuseColor.rgb = mix(diffuseColor.rgb, ivyCol, ivyMask * 0.88);
                 roughnessFactor = mix(roughnessFactor, 0.88, ivyMask);
               }`
      : '';

    const isMetalClad =
      windowStyle === 'modern_curtain' ||
      windowStyle === 'modern_panel' ||
      windowStyle === 'midcentury_ribbon' ||
      windowStyle === 'greenhouse_glass';
    const isPorousStoneBrick =
      windowStyle === 'gothic_lancet' ||
      windowStyle === 'roman_arched' ||
      windowStyle === 'tudor_brick' ||
      windowStyle === 'brick_punched';
    const isKilnBrick = windowStyle === 'brick_punched' || windowStyle === 'tudor_brick';
    const brickMortarGlsl = isKilnBrick
      ? `
               // World-space kiln brick-mortar micro-variation & weathered lime efflorescence (fwidth AA)
               {
                 float bHCoord = abs(wN.x) > abs(wN.z) ? vFacadeWorldPos.z : vFacadeWorldPos.x;
                 float bCourseY = vFacadeWorldPos.y * 13.33;
                 float bCourseIdx = floor(bCourseY);
                 float bCfY = fract(bCourseY);
                 float bStretchX = bHCoord * 4.55 + mod(bCourseIdx, 2.0) * 0.5;
                 float bStretchIdx = floor(bStretchX);
                 float bBfX = fract(bStretchX);
                 float bFwY = max(fwidth(bCourseY), 0.004);
                 float bFwX = max(fwidth(bStretchX), 0.004);
                 float bAa = clamp(1.0 - smoothstep(0.22, 0.62, max(bFwY, bFwX)), 0.0, 1.0);
                 float bCourseSeed = facadeHash21(vec2(bCourseIdx, floor(vFacadeWorldPos.x * 0.12) + floor(vFacadeWorldPos.z * 0.12) * 3.1));
                 float bBrickSeed = facadeHash21(vec2(bStretchIdx, bCourseIdx));
                 float bMortarH = 1.0 - smoothstep(0.065, 0.065 + bFwY * 1.5, min(bCfY, 1.0 - bCfY));
                 float bMortarV = 1.0 - smoothstep(0.032, 0.032 + bFwX * 1.5, min(bBfX, 1.0 - bBfX));
                 float bMortar = clamp(max(bMortarH, bMortarV * 0.72), 0.0, 1.0) * bAa;
                 float bW = clamp(uWeathering, 0.2, 1.0);
                 vec3 kilnShift = mix(vec3(0.94, 0.91, 0.89), vec3(1.06, 1.02, 0.96), bBrickSeed);
                 diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * kilnShift, (1.0 - bMortar) * bAa * 0.55);
                 diffuseColor.rgb *= mix(1.0, mix(0.86, 0.74, bCourseSeed), bMortar * (0.42 + 0.58 * bW));
                 roughnessFactor = mix(roughnessFactor, 0.96, bMortar * 0.58);
                 roughnessFactor = mix(roughnessFactor, max(0.58, roughnessFactor - 0.09), (1.0 - bMortar) * bAa * smoothstep(0.55, 0.95, bBrickSeed) * 0.52);
                 float effZone = clamp(underSill * 0.85 + smoothstep(0.78, 0.98, vFacadeUv.y) * 0.70 + baseMask * 0.42, 0.0, 1.0);
                 float effPatch = smoothstep(0.46, 0.88, streakA * 0.55 + streakB * 0.45) * smoothstep(0.32, 0.86, bCourseSeed);
                 float effMask = clamp(effZone * effPatch * (0.35 + 0.65 * bMortarH * bAa) * smoothstep(0.38, 0.90, bW) * (1.0 - uRainWet * 0.65), 0.0, 0.42);
                 diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.87, 0.85, 0.80), effMask * 0.36);
                 roughnessFactor = mix(roughnessFactor, 0.97, effMask * 0.50);
               }`
      : '';
    const mullionGlintGlsl = isMetalClad
      ? `
               // Sun-aligned directional anodized-mullion specular highlight on non-glass metallic frames (soft-clamped vs bloom)
               if (roughnessFactor < 0.62 && dayFactor > 0.01) {
                 vec3 mVVec = cameraPosition - vFacadeWorldPos;
                 float mVLen = length(mVVec);
                 vec3 mV = mVLen > 1e-4 ? (mVVec / mVLen) : vec3(0.0, 0.0, 1.0);
                 vec3 mHVec = sunN + mV;
                 float mHLen = length(mHVec);
                 vec3 mH = mHLen > 1e-4 ? (mHVec / mHLen) : wN;
                 float mSpec = pow(max(dot(wN, mH), 0.0), 42.0);
                 float mBand = smoothstep(0.62, 0.36, roughnessFactor);
                 float mSunGate = smoothstep(0.03, 0.24, sunN.y) * smoothstep(-0.04, 0.20, sunDot);
                 float mDaySuppress = 1.0 - smoothstep(0.45, 0.92, uNightGlow);
                 float mRaw = mSpec * uSunGlint * mDaySuppress * mBand * mSunGate * (1.0 + uRainWet * 0.28) * (1.0 - uSnowAmount * 0.55);
                 float mSoft = mRaw / (1.0 + mRaw * 1.45);
                 vec3 mTint = mix(vec3(0.98, 0.95, 0.89), uSkyHorizon * 1.08, 0.28);
                 facadeMullionGlint = mTint * min(mSoft * 0.72, 0.44);
               }`
      : '';
    const enableRustication =
      isPorousStoneBrick ||
      windowStyle === 'classical_tall' ||
      windowStyle === 'art_deco_stone';
    const bounceStrength = enableRustication ? '1.0' : '0.45';
    const rusticationGlsl = enableRustication
      ? `
               // Zero-draw-call procedural ground-floor ashlar stone rustication (~3.2m band, fwidth AA)
               float rustBand = 1.0 - smoothstep(0.252, 0.274, vFacadeUv.y);
               if (rustBand > 0.01) {
                 float courseY = vFacadeUv.y * 22.5;
                 float courseIdx = floor(courseY);
                 float cfY = fract(courseY);
                 float blockX = vFacadeUv.x * 16.0 + mod(courseIdx, 2.0) * 0.5;
                 float blockIdx = floor(blockX);
                 float bfX = fract(blockX);
                 float fwY = max(fwidth(courseY), 0.004);
                 float fwX = max(fwidth(blockX), 0.004);
                 float aaFade = clamp(1.0 - smoothstep(0.18, 0.55, max(fwY, fwX)), 0.0, 1.0);
                 float hJoint = 1.0 - smoothstep(0.038, 0.038 + fwY * 1.6, min(cfY, 1.0 - cfY));
                 float vJoint = 1.0 - smoothstep(0.022, 0.022 + fwX * 1.6, min(bfX, 1.0 - bfX));
                 float jointMask = clamp(max(hJoint, vJoint * 0.68), 0.0, 1.0) * aaFade;
                 float topBevel = smoothstep(0.76 - fwY, 0.88, cfY) * (1.0 - smoothstep(0.92, 0.96 + fwY, cfY)) * aaFade;
                 float dripUndercut = smoothstep(0.04, 0.10 + fwY, cfY) * (1.0 - smoothstep(0.16, 0.24 + fwY, cfY)) * aaFade;
                 float capMolding = smoothstep(0.236, 0.250, vFacadeUv.y) * rustBand * aaFade;
                 float bSeed = facadeHash21(vec2(blockIdx, courseIdx));
                 vec3 stoneTint = mix(vec3(0.91, 0.90, 0.87), vec3(1.07, 1.05, 1.01), bSeed);
                 float rustSun = clamp(dot(wN, normalize(uSunDir)) * 0.5 + 0.5, 0.0, 1.0) * dayFactor;
                 diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * stoneTint, rustBand * 0.82);
                 diffuseColor.rgb *= mix(1.0, 0.58, rustBand * jointMask);
                 diffuseColor.rgb *= mix(1.0, 0.78, rustBand * dripUndercut);
                 diffuseColor.rgb *= mix(1.0, 1.0 + (0.14 + 0.16 * rustSun), rustBand * topBevel);
                 diffuseColor.rgb *= mix(1.0, 1.08, capMolding * 0.65);
                 roughnessFactor = mix(roughnessFactor, 0.96, rustBand * jointMask * 0.65);
               }`
      : '';
    const wetBaseDark = isMetalClad ? '0.86' : (isPorousStoneBrick ? '0.74' : '0.76');
    const wetDeepDark = isMetalClad ? '0.78' : (isPorousStoneBrick ? '0.62' : '0.65');
    const glassFresnelGlsl = styleGroup === 'curtain'
      ? `
               vec2 paneTilt = (vec2(h2, h3) - 0.5) * 0.036;
               vec3 paneN = normalize(fN + fT * paneTilt.x + fB * paneTilt.y);
               float ndotv = clamp(dot(paneN, -fV), 0.0, 1.0);
               float fresnel = 0.07 + 0.93 * pow(1.0 - ndotv, 5.0);
               vec3 reflDir = reflect(fV, paneN);
               float floorReflBias = mix(-0.09, 0.15, upperFloorFactor) + (floorHash - 0.5) * 0.04;
               float skyZenith = clamp(smoothstep(-0.02, 0.66, reflDir.y + floorReflBias) + upperFloorFactor * 0.18, 0.0, 1.0);
               float horizonBand = exp(-abs(reflDir.y - 0.03) * 5.4);
               vec3 courtyardTint = mix(vec3(0.47, 0.42, 0.35), vec3(0.30, 0.40, 0.28), h2 * 0.55);
               courtyardTint = mix(courtyardTint, vec3(0.68, 0.74, 0.82), clamp(uSnowAmount, 0.0, 1.0) * 0.55);
               vec3 groundBounce = mix(uSkyHorizon * courtyardTint, uSkyHorizon * vec3(0.36, 0.39, 0.42), upperFloorFactor);
               vec3 skyGradCol = mix(uSkyHorizon, uSkyTop, skyZenith);
               float groundCutoffLo = -0.18 + 0.14 * (1.0 - upperFloorFactor);
               float groundCutoffHi = 0.07 + 0.11 * (1.0 - upperFloorFactor);
               vec3 skyRefl = mix(groundBounce, skyGradCol, smoothstep(groundCutoffLo, groundCutoffHi, reflDir.y));
               skyRefl += uSkyHorizon * (0.12 * horizonBand * mix(0.80, 1.06, upperFloorFactor));
               skyRefl = mix(skyRefl, skyRefl * vec3(0.95, 0.99, 1.05), upperFloorFactor * 0.30);
               skyRefl *= mix(0.94, 1.06, h1);
               float floorFresnelGain = mix(0.80, 1.12, upperFloorFactor);
               float nightSkyFade = mix(1.0, 0.18, smoothstep(0.08, 0.88, clamp(uNightGlow, 0.0, 1.25)));
               float rainSkyAtten = 1.0 - clamp(uRainWet, 0.0, 1.0) * 0.40;
               float daySuppress = (1.0 - smoothstep(0.38, 0.88, uNightGlow)) * (1.0 - clamp(uRainWet, 0.0, 1.0) * 0.82);
               float sunAlign = max(dot(reflDir, normalize(uSunDir)), 0.0);
               float solarGlint = pow(sunAlign, 24.0) * clamp(uSunGlint, 0.0, 0.65) * daySuppress * (0.32 + 0.68 * fresnel) * mix(0.74, 1.10, upperFloorFactor);
               vec3 glintCol = mix(vec3(1.0, 0.95, 0.86), uSkyHorizon * 1.12, 0.35) * solarGlint;
               vec3 rawFresnel = skyRefl * fresnel * floorFresnelGain * 0.62 * nightSkyFade * rainSkyAtten + glintCol;
               facadeFresnelSky = min(rawFresnel / (vec3(1.0) + rawFresnel * 0.55), vec3(0.76));

               // Day interior depth + balanced curtain-wall oblique sky reflection
               float diffReflFade = mix(0.32, 1.0, nightSkyFade) * (1.0 - clamp(uRainWet, 0.0, 1.0) * 0.22);
               diffuseColor.rgb = mix(diffuseColor.rgb, roomCol * mix(0.54, 0.88, luminaire), 0.66);
               diffuseColor.rgb = mix(diffuseColor.rgb, skyRefl, clamp(fresnel * 0.52 * floorFresnelGain * diffReflFade, 0.0, 0.68));`
      : `
               float ndotv = clamp(dot(fN, -fV), 0.0, 1.0);
               float fresnel = 0.05 + 0.95 * pow(1.0 - ndotv, 4.2);
               vec3 reflDir = reflect(fV, fN);
               float floorReflBias = mix(-0.10, 0.16, upperFloorFactor) + (floorHash - 0.5) * 0.04;
               float skyGrad = clamp(smoothstep(-0.04, 0.64, reflDir.y + floorReflBias) + upperFloorFactor * 0.18, 0.0, 1.0);
               vec3 courtyardTint = mix(vec3(0.49, 0.44, 0.36), vec3(0.32, 0.42, 0.29), h2 * 0.52);
               courtyardTint = mix(courtyardTint, vec3(0.68, 0.74, 0.82), clamp(uSnowAmount, 0.0, 1.0) * 0.55);
               vec3 courtyardBounce = uSkyHorizon * courtyardTint;
               vec3 skyBand = mix(uSkyHorizon, uSkyTop, skyGrad) * mix(0.86, 1.08, smoothstep(-0.15, 0.45, reflDir.y + floorReflBias));
               vec3 skyRefl = mix(courtyardBounce, skyBand, smoothstep(-0.22 + 0.16 * (1.0 - upperFloorFactor), 0.09 + 0.10 * (1.0 - upperFloorFactor), reflDir.y));
               skyRefl = mix(skyRefl, skyRefl * vec3(0.95, 0.99, 1.05), upperFloorFactor * 0.28);
               float floorFresnelGain = mix(0.78, 1.12, upperFloorFactor);
               float nightSkyFade = mix(1.0, 0.22, smoothstep(0.08, 0.88, clamp(uNightGlow, 0.0, 1.25)));
               float rainSkyAtten = 1.0 - clamp(uRainWet, 0.0, 1.0) * 0.38;
               float daySuppress = (1.0 - smoothstep(0.38, 0.88, uNightGlow)) * (1.0 - clamp(uRainWet, 0.0, 1.0) * 0.82);
               float sunAlign = max(dot(reflDir, normalize(uSunDir)), 0.0);
               float solarGlint = pow(sunAlign, 30.0) * clamp(uSunGlint, 0.0, 0.65) * daySuppress * (0.28 + 0.72 * fresnel) * mix(0.68, 1.05, upperFloorFactor) * 0.48;
               vec3 glintCol = mix(vec3(1.0, 0.95, 0.86), uSkyHorizon * 1.10, 0.35) * solarGlint;
               vec3 rawFresnel = skyRefl * fresnel * floorFresnelGain * 0.48 * nightSkyFade * rainSkyAtten + glintCol;
               facadeFresnelSky = min(rawFresnel / (vec3(1.0) + rawFresnel * 0.55), vec3(0.68));

               // Day interior depth + balanced oblique sky reflection
               float diffReflFade = mix(0.36, 1.0, nightSkyFade) * (1.0 - clamp(uRainWet, 0.0, 1.0) * 0.22);
               diffuseColor.rgb = mix(diffuseColor.rgb, roomCol * mix(0.58, 0.92, luminaire), 0.74);
               diffuseColor.rgb = mix(diffuseColor.rgb, skyRefl, clamp(fresnel * 0.34 * floorFresnelGain * diffReflFade, 0.0, 0.56));`;

    const porosityKey = isMetalClad ? 'm' : (isPorousStoneBrick ? 'p' : 's');
    mat.customProgramCacheKey = () => `cornell-facade-interior-v13-${styleGroup}-${pKey}-${porosityKey}${isKilnBrick ? '-brick' : ''}${enableIvy ? '-ivy' : ''}${enableRustication ? '-rust' : ''}${displayTag}${occTag}${accentTag}`;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uNightGlow = this._facadeUniforms.uNightGlow;
      shader.uniforms.uRainWet = this._facadeUniforms.uRainWet;
      shader.uniforms.uSnowAmount = this._facadeUniforms.uSnowAmount;
      shader.uniforms.uSkyTop = this._facadeUniforms.uSkyTop;
      shader.uniforms.uSkyHorizon = this._facadeUniforms.uSkyHorizon;
      shader.uniforms.uSunDir = this._facadeUniforms.uSunDir;
      shader.uniforms.uSunGlint = this._facadeUniforms.uSunGlint;
      shader.uniforms.uWeathering = { value: Number.isFinite(weathering) ? Math.max(0.2, Math.min(1.0, weathering)) : 0.55 };

      shader.vertexShader =
        'varying vec3 vFacadeWorldPos;\nvarying vec3 vFacadeWorldNormal;\nvarying vec2 vFacadeUv;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vFacadeWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
           vFacadeWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
           vFacadeUv = uv;`
        );

      shader.fragmentShader =
        `uniform float uNightGlow;
         uniform float uRainWet;
         uniform float uSnowAmount;
         uniform vec3 uSkyTop;
         uniform vec3 uSkyHorizon;
         uniform vec3 uSunDir;
         uniform float uSunGlint;
         uniform float uWeathering;
         varying vec3 vFacadeWorldPos;
         varying vec3 vFacadeWorldNormal;
         varying vec2 vFacadeUv;
         float facadeHash21(vec2 p) {
           p = fract(p * vec2(123.34, 456.21));
           p += dot(p, p + 45.32);
           return fract(p.x * p.y);
         }\n` +
        shader.fragmentShader
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>
             bool isFacadeGlass = roughnessFactor < 0.30;
             vec3 facadeGlassEmissive = vec3(0.0);
             vec3 facadeFresnelSky = vec3(0.0);
             vec3 facadeWetWallSheen = vec3(0.0);
             vec3 facadeMullionGlint = vec3(0.0);
             if (isFacadeGlass) {
               vec3 fN = normalize(vFacadeWorldNormal);
               if (!gl_FrontFacing) fN = -fN;
               vec2 nXZ = fN.xz;
               float nXZLen = max(length(nXZ), 0.0001);
               vec3 fT = vec3(-nXZ.y / nXZLen, 0.0, nXZ.x / nXZLen);
               vec3 fB = vec3(0.0, 1.0, 0.0);
               vec3 fV = normalize(vFacadeWorldPos - cameraPosition);
               vec3 rDir = vec3(dot(fV, fT), dot(fV, fB), max(-dot(fV, fN), 0.06));

               vec2 roomGrid = vec2(${gridX}, ${gridY});
               vec2 roomUvFull = vFacadeUv * roomGrid;
               float floorIdx = floor(roomUvFull.y);
               float floorNorm = clamp(vFacadeUv.y, 0.0, 1.0);
               float isGroundFloor = 1.0 - smoothstep(0.0, 1.05, floorIdx);
               float upperFloorFactor = smoothstep(0.14, 0.86, floorNorm);
               float floorHash = facadeHash21(vec2(floorIdx * 13.7 + 1.9, floor(vFacadeWorldPos.x * 0.04) + floor(vFacadeWorldPos.z * 0.04) * 7.3));
               vec2 cellId = floor(roomUvFull) + floor(vFacadeWorldPos.xz * 0.07);
               vec2 cellUv = fract(roomUvFull);
               float h1 = facadeHash21(cellId);
               float h2 = facadeHash21(cellId + vec2(17.3, 31.7));
               float h3 = facadeHash21(cellId + vec2(43.1, 11.9));
               float h4 = facadeHash21(cellId + vec2(71.9, 19.3));
               float h5 = facadeHash21(cellId + vec2(97.1, 53.7));
               float baseRoomDepth = mix(0.52, 1.08, h1) * mix(0.90, 1.12, floorHash);
               float roomDepth = mix(baseRoomDepth, mix(0.96, 1.42, h1), isGroundFloor);

               float tX = rDir.x > 0.0005 ? (1.0 - cellUv.x) / rDir.x : (rDir.x < -0.0005 ? -cellUv.x / rDir.x : 1e4);
               float tY = rDir.y > 0.0005 ? (1.0 - cellUv.y) / rDir.y : (rDir.y < -0.0005 ? -cellUv.y / rDir.y : 1e4);
               float tZ = roomDepth / rDir.z;
               float tHit = min(min(tX, tY), tZ);
               vec3 hitPos = vec3(cellUv, 0.0) + rDir * tHit;
               float depthNorm = clamp(hitPos.z / roomDepth, 0.0, 1.0);

               vec3 pWall = ${pal.wall} * mix(0.84, 1.14, h2);
               vec3 pCeil = ${pal.ceil};
               vec3 pFloor = ${pal.floor};
               vec3 roomCol = pWall;
               float luminaire = 0.0;
               float deskLamp = 0.0;

               if (tZ <= tX && tZ <= tY) {
                 // Back wall: upper ceiling-lamp downward cone, multi-hue bookshelf rows, desk/chair/desk-lamp silhouettes & corner AO
                 roomCol = pWall * 0.88;
                 float upperConeDist = length(vec2((hitPos.x - 0.5) * 1.45, (1.0 - hitPos.y) * 1.15));
                 float upperCone = exp(-upperConeDist * upperConeDist * 3.8) * smoothstep(0.32, 0.96, hitPos.y);
                 roomCol += ${pal.lamp} * (upperCone * 0.16);
                 if (hitPos.y < 0.36) {
                   float deskL = mix(0.08, 0.24, h2);
                   float deskR = mix(0.76, 0.92, h1);
                   float deskH = mix(0.22, 0.30, h3);
                   float deskTop = step(deskL, hitPos.x) * step(hitPos.x, deskR) * step(deskH - 0.045, hitPos.y) * step(hitPos.y, deskH);
                   float deskUnder = step(deskL + 0.04, hitPos.x) * step(hitPos.x, deskR - 0.04) * step(hitPos.y, deskH - 0.045);
                   roomCol = mix(roomCol, pFloor * 0.76, deskTop * 0.74);
                   roomCol = mix(roomCol, pFloor * 0.44, deskUnder * 0.58);
                   if (h2 > 0.26) {
                     float chairX = mix(0.32, 0.68, fract(h1 * 3.1 + h3 * 1.7));
                     float chairBack = step(abs(hitPos.x - chairX), 0.085) * step(0.06, hitPos.y) * step(hitPos.y, deskH + 0.055);
                     roomCol = mix(roomCol, pFloor * 0.34, chairBack * 0.68);
                   }
                   if (h1 > 0.34) {
                     float dlX = h3 > 0.5 ? (deskL + 0.11) : (deskR - 0.11);
                     float dlDist = length(vec2((hitPos.x - dlX) * 2.4, (hitPos.y - (deskH + 0.04)) * 2.8));
                     deskLamp = exp(-dlDist * dlDist * 4.5) * 0.62;
                     roomCol = mix(roomCol, vec3(1.0, 0.88, 0.64), deskLamp * 0.55);
                   }
                 } else if (h3 > ${pal.shelfProb} && hitPos.y < 0.80) {
                   float shelfRow = floor(hitPos.y * 7.5);
                   float shelfFracY = fract(hitPos.y * 7.5);
                   float shelfLedge = step(0.76, shelfFracY);
                   float stileX = fract(hitPos.x * 3.0);
                   float shelfStile = clamp(step(0.92, stileX) + step(stileX, 0.06), 0.0, 1.0);
                   float spineSlot = hitPos.x * 22.0 + shelfRow * 3.7;
                   float spineIdx = floor(spineSlot);
                   float spineSeed = facadeHash21(cellId + vec2(spineIdx, shelfRow * 5.3));
                   float spineH = mix(0.56, 0.74, facadeHash21(cellId + vec2(spineIdx * 1.7, shelfRow * 9.1)));
                   float isBook = step(shelfFracY, spineH) * step(0.08, fract(spineSlot));
                   vec3 spineCol = spineSeed < 0.25 ? vec3(0.46, 0.18, 0.19)
                                 : (spineSeed < 0.50 ? vec3(0.18, 0.26, 0.40)
                                 : (spineSeed < 0.75 ? vec3(0.66, 0.50, 0.24)
                                 : vec3(0.80, 0.75, 0.64)));
                   spineCol *= mix(0.80, 1.12, fract(spineSeed * 7.3));
                   vec3 bayCol = mix(roomCol * 0.66, spineCol, isBook * 0.72);
                   float woodFrame = clamp(shelfLedge + shelfStile, 0.0, 1.0);
                   roomCol = mix(bayCol, pFloor * 0.56, woodFrame * ${pal.shelfStrength});
                 } else if (hitPos.y > 0.54 && hitPos.y < 0.82 && hitPos.x > 0.24 && hitPos.x < 0.76) {
                   float frameEdge = clamp(step(hitPos.x, 0.27) + step(0.73, hitPos.x) + step(hitPos.y, 0.57) + step(0.79, hitPos.y), 0.0, 1.0);
                   roomCol = mix(roomCol * 1.09, pFloor * 0.62, frameEdge * 0.45);
                 }
                 float backCornerAO = mix(0.68, 1.0, smoothstep(0.0, 0.14, hitPos.x)) * mix(0.68, 1.0, smoothstep(0.0, 0.14, 1.0 - hitPos.x));
                 float floorCeilAO = mix(0.76, 1.0, smoothstep(0.0, 0.12, hitPos.y)) * mix(0.80, 1.0, smoothstep(0.0, 0.12, 1.0 - hitPos.y));
                 roomCol *= backCornerAO * floorCeilAO;
               } else if (tY <= tX && tY < tZ) {
                 if (rDir.y > 0.0) {
                   roomCol = pCeil * 0.90;
                   vec2 lampDelta = vec2((hitPos.x - 0.5) / max(${pal.trofferW}, 0.12), (depthNorm - 0.48) / max(${pal.trofferD}, 0.12));
                   float lampRad = length(lampDelta);
                   float lampCore = smoothstep(1.05, 0.22, lampRad);
                   float ceilBounce = exp(-lampRad * lampRad * 0.42) * 0.34;
                   luminaire = clamp(lampCore + ceilBounce * 0.35, 0.0, 1.0);
                   roomCol = mix(roomCol, vec3(1.0, 0.95, 0.84), clamp(lampCore * 0.72 + ceilBounce, 0.0, 0.88));
                 } else {
                   roomCol = pFloor * (0.85 + 0.15 * sin(hitPos.x * 18.0));
                 }
               } else {
                 float sideEdgeAO = mix(0.78, 1.0, smoothstep(0.0, 0.14, hitPos.y)) * mix(0.82, 1.0, smoothstep(0.0, 0.12, 1.0 - hitPos.y));
                 roomCol = pWall * mix(0.92, 0.62, depthNorm) * sideEdgeAO;
               }

               float roomAO = mix(0.96, 0.54, depthNorm * 0.75) * mix(0.72, 1.0, smoothstep(0.0, 0.14, cellUv.y));
               roomCol *= roomAO;

               // Deterministic staggered per-window dusk/night occupancy keyed to uNightGlow + floor-band bias
               float occRand = fract(h1 * 0.67 + h2 * 0.33);
               float groundBias = 1.0 - smoothstep(0.0, 1.35, roomUvFull.y);
               float warmGroundMask = max(isGroundFloor, groundBias * 0.88) * ${warmGroundStr};
               float effOccRate = clamp(${occRateStr} + (0.18 + 0.12 * ${warmGroundStr}) * groundBias, 0.22, 0.96);
               float willLight = step(occRand, effOccRate);
               float stagger = clamp(occRand / max(effOccRate, 0.01), 0.0, 1.0);
               float occThresh = mix(0.05, 0.82, stagger) * mix(1.0, mix(0.52, 0.34, ${warmGroundStr}), groundBias);
               float isOccupied = willLight * smoothstep(occThresh, occThresh + 0.18, uNightGlow);

               // Per-cell window treatments: per-floor varied-drop Venetian blinds with slat daylight sheen & recessed hem reveal, parted curtains, or open lobby/display glass${stairwellBayGlsl}
               float inBlind = 0.0;
               float inCurtain = 0.0;
               float curtainBleed = 0.0;
               float effBlindProb = ${pal.blindProb} * mix(0.32, 1.08, smoothstep(0.0, 1.4, floorIdx + 0.35 * floorNorm)) * mix(1.0, 0.20, warmGroundMask);
               if (isStairBay < 0.5 && h5 < effBlindProb) {
                 float upperDrop = mix(0.16, ${pal.blindMax}, fract(h2 * 3.7 + floorHash * 0.41));
                 float gfDrop = mix(mix(0.08, 0.24, fract(h2 * 3.7)), mix(0.04, 0.11, fract(h2 * 3.7)), ${warmGroundStr});
                 float blindDrop = mix(upperDrop, gfDrop, isGroundFloor);
                 inBlind = step(1.0 - blindDrop, cellUv.y);
                 if (inBlind > 0.5) {
                   float slatWave = 0.5 + 0.5 * sin(cellUv.y * 132.0 + floorIdx * 1.7 + h1 * 4.0);
                   float slat = mix(0.68, 0.96, slatWave);
                   float slatAngle = mix(0.18, 0.95, fract(h3 * 2.3 + floorHash * 0.67));
                   float blindDay = 1.0 - smoothstep(0.35, 0.88, uNightGlow);
                   float blindSunHit = clamp(dot(fN, normalize(uSunDir)), 0.0, 1.0);
                   float slatSheen = smoothstep(0.58, 0.98, slatWave) * slatAngle * (0.14 + 0.24 * blindSunHit) * blindDay * (1.0 - uRainWet * 0.55);
                   vec3 blindCol = ${pal.blindCol} * slat + mix(vec3(1.0, 0.96, 0.88), uSkyHorizon, 0.35) * slatSheen;
                   roomCol = mix(roomCol, blindCol, mix(0.78, ${pal.blindNightMix}, uNightGlow * 0.6 * isOccupied));
                 } else {
                   float hemShadow = smoothstep(1.0 - blindDrop - 0.055, 1.0 - blindDrop, cellUv.y) * smoothstep(0.06, 0.20, blindDrop);
                   roomCol *= mix(1.0, 0.62, hemShadow * 0.82);
                 }
               } else if (isStairBay < 0.5 && h5 < (effBlindProb + ${pal.curtainProb} * mix(mix(0.45, 0.16, ${warmGroundStr}), 1.0, 1.0 - isGroundFloor))) {
                 float curtW = mix(0.14, 0.33, fract(h2 * 5.3));
                 float curtEdge = curtW + 0.032 * sin(cellUv.y * 3.14159);
                 inCurtain = clamp(step(cellUv.x, curtEdge) + step(1.0 - curtEdge, cellUv.x), 0.0, 1.0);
                 if (inCurtain > 0.5) {
                   float pleat = 0.74 + 0.26 * sin(cellUv.x * 58.0 + h1 * 12.0);
                   vec3 curtCol = mix(${pal.curtainCol}, vec3(0.88, 0.78, 0.66), h3 * 0.50) * pleat;
                   roomCol = mix(roomCol, curtCol, mix(0.82, 0.62, isOccupied * uNightGlow * 0.7));
                   curtainBleed = isOccupied * mix(0.28, 0.58, pleat);
                 }
               }

               // Upper-band clerestory & atrium skylight glow (cool north-lit for studio, warm amber-gold for library & student_center)
               float clerestory = smoothstep(0.68, 0.88, cellUv.y) * ${pal.clerestory};
               vec3 clerestoryCol = ${pal.clerestoryCol};
               roomCol = mix(roomCol, clerestoryCol, clerestory * 0.58);

               // Palette-specific 4-tier occupied lamp spectrum with warm twilight Kelvin progression & per-cell/floor Kelvin micro-shift
               float twilightWarm = smoothstep(0.05, 0.55, uNightGlow) * (1.0 - smoothstep(0.75, 1.05, uNightGlow));
               vec3 occLampTint = h4 < ${pal.warmCut}
                 ? ${pal.warmTint}
                 : (h4 < ${pal.neutralCut}
                   ? ${pal.neutralTint}
                   : (h4 < ${pal.coolCut}
                     ? ${pal.coolTint}
                     : ${pal.bedsideTint}));
               float kelvinCell = facadeHash21(cellId + vec2(131.7, 79.3));
               float kelvinShift = (kelvinCell - 0.5) * 0.14 + (floorHash - 0.5) * 0.08;
               vec3 kelvinMicro = vec3(1.0 + kelvinShift * 0.48, 1.0 + kelvinShift * 0.04, 1.0 - kelvinShift * 0.82);
               occLampTint = clamp(occLampTint * kelvinMicro, vec3(0.55), vec3(1.12));
               occLampTint = mix(occLampTint, occLampTint * ${pal.twilightShift}, twilightWarm * ${pal.twilightStrength});
               float tintLuma = max(dot(occLampTint, vec3(0.2126, 0.7152, 0.0722)), 0.35);
               occLampTint *= mix(1.0, 0.84 / tintLuma, 0.55);
               float tierGain = h4 < ${pal.warmCut}
                 ? 1.00
                 : (h4 < ${pal.neutralCut}
                   ? 1.02
                   : (h4 < ${pal.coolCut} ? 1.04 : 0.54));
               float lampCoreBoost = smoothstep(0.55, 0.98, luminaire);
               float unoccFallback = ${pal.unoccGlow} * (0.76 + 0.48 * h3);
               float occIntensity = (0.62 + 0.42 * h3 + 0.44 * luminaire + 0.30 * lampCoreBoost + 0.38 * deskLamp + 0.44 * clerestory) * tierGain * ${pal.lumaGain};
               float treatmentDim = (1.0 - ${pal.blindDim} * inBlind * mix(1.0, 0.45, warmGroundMask)) * (1.0 - 0.32 * inCurtain * mix(1.0, 0.50, warmGroundMask));
               vec3 clerestoryGlow = clerestoryCol * (clerestory * (0.24 + 0.22 * isOccupied) * (1.0 + 0.16 * twilightWarm * ${pal.twilightStrength}) * treatmentDim);
               float gfDuskRamp = smoothstep(0.04, 0.48, uNightGlow);
               float gfPoolGrad = mix(1.04, 0.76, smoothstep(0.14, 0.92, cellUv.y));
               vec3 gfDisplayTint = vec3(1.00, 0.76, 0.42);
               vec3 gfDisplayGlow = gfDisplayTint * (warmGroundMask * gfPoolGrad * gfDuskRamp * (0.22 + 0.20 * isOccupied) * treatmentDim);
               roomCol = mix(roomCol, roomCol * vec3(1.05, 0.96, 0.85) + gfDisplayTint * 0.08, warmGroundMask * gfDuskRamp * 0.40);${stairwellTowerEmissiveGlsl}
               vec3 unoccCol = roomCol * vec3(0.56, 0.66, 0.82) * unoccFallback + clerestoryGlow * 0.55 + gfDisplayGlow * 0.60;
               vec3 occCol = roomCol * occLampTint * occIntensity * treatmentDim + occLampTint * vec3(1.0, 0.84, 0.62) * (curtainBleed * 0.40) + clerestoryGlow + gfDisplayGlow;
               vec3 rawEmissive = mix(unoccCol, occCol, isOccupied) * clamp(uNightGlow, 0.0, 1.25) + gfDisplayGlow * 0.12 + accentEmissive;
               float rawPeak = max(rawEmissive.r, max(rawEmissive.g, rawEmissive.b));
               float softPeak = rawPeak > 0.86 ? (0.86 + (rawPeak - 0.86) / (1.0 + (rawPeak - 0.86) * 2.4)) : rawPeak;
               vec3 balancedEmissive = rawEmissive * (softPeak / max(rawPeak, 0.0001));
               facadeGlassEmissive = min(balancedEmissive, vec3(1.28));${glassFresnelGlsl}
             } else {
               // Non-glass masonry micro-weathering: rustication, cornice/sill contact AO, sunlit bounce tint & rain porosity
               vec3 wN = normalize(vFacadeWorldNormal);
               if (!gl_FrontFacing) wN = -wN;
               float dayFactor = clamp(1.0 - smoothstep(0.35, 0.92, uNightGlow), 0.0, 1.0);
               float streakA = sin(vFacadeWorldPos.x * 1.15 + vFacadeWorldPos.z * 1.05) * 0.5 + 0.5;
               float streakB = sin(vFacadeWorldPos.x * 4.3 - vFacadeWorldPos.z * 3.7 + vFacadeWorldPos.y * 0.18) * 0.5 + 0.5;
               float drip = streakA * streakB;
               float baseMask = clamp(1.0 - vFacadeUv.y * 1.40, 0.0, 1.0);
               float storyPhase = fract(vFacadeUv.y * ${gridY});
               diffuseColor.rgb *= mix(1.0, 0.91, drip * 0.55);${rusticationGlsl}${ivyGlsl}
               // Sun-elevation & weathering-scaled under-cornice contact AO, sunlit cornice lip & per-story sill/lintel contrast
               vec3 sunN = normalize(uSunDir);
               float sunDot = dot(wN, sunN);
               float sunFacing = smoothstep(-0.15, 0.85, sunDot);
               float sunHigh = smoothstep(0.15, 0.75, sunN.y) * dayFactor;
               float overcast = clamp(uRainWet * 0.8 + uSnowAmount * 0.3, 0.0, 1.0);
               float wScale = mix(0.45, 1.25, smoothstep(0.25, 0.85, clamp(uWeathering, 0.2, 1.0)));
               vec3 reliefMul = vec3(1.0);
               float lipBoost = 0.0;
               #ifdef USE_COLOR
                 float vColLuma = dot(vColor.rgb, vec3(0.299, 0.587, 0.114));
                 float corniceBand = smoothstep(0.92, 0.54, vColLuma) * smoothstep(0.22, 0.38, vFacadeUv.y);
                 float corniceContactAO = pow(corniceBand, 1.80);
                 float corniceAoStr = clamp(mix(0.40, 0.62, sunHigh) * (1.0 - 0.45 * overcast) * wScale, 0.0, 0.88);
                 vec3 corniceTint = mix(vec3(0.82), vec3(0.76, 0.78, 0.84), dayFactor);
                 reliefMul *= mix(vec3(1.0), corniceTint, corniceContactAO * corniceAoStr);
                 float lip = smoothstep(0.85, 0.93, vColLuma) * (1.0 - smoothstep(0.94, 0.99, vColLuma)) * smoothstep(0.38, 0.42, vFacadeUv.y);
                 lipBoost = 0.08 * lip * sunFacing * dayFactor * (1.0 - 0.6 * overcast) * wScale;
               #endif
               float underSill = smoothstep(0.08, 0.19, storyPhase) * (1.0 - smoothstep(0.20, 0.27, storyPhase));
               float underLintel = smoothstep(0.77, 0.80, storyPhase) * (1.0 - smoothstep(0.84, 0.87, storyPhase));
               float sillStr = clamp(mix(0.50, 0.78, sunHigh) * (1.0 - 0.45 * overcast) * wScale, 0.0, 1.0);
               float lintelDark = clamp(mix(0.10, 0.14, sunHigh) * (1.0 - 0.45 * overcast) * wScale, 0.0, 0.22);
               reliefMul *= mix(1.0, 0.88, underSill * sillStr);
               reliefMul *= (1.0 - underLintel * lintelDark);
               // Ground-floor stone water-table belt course (plinth-to-wall transition) with sunlit chamfer highlight & recessed base shadow band
               float wtClear = clamp((1.0 - overcast * 0.60) * (1.0 - uSnowAmount * 0.50), 0.0, 1.0);
               float wtScale = clamp(wScale * 0.88, 0.35, 1.15) * wtClear;
               float wtBaseShadow = 1.0 - smoothstep(0.0, 0.048, vFacadeUv.y);
               float wtBeltCourse = smoothstep(0.028, 0.046, vFacadeUv.y) * (1.0 - smoothstep(0.088, 0.110, vFacadeUv.y));
               float wtUnderDrip = smoothstep(0.036, 0.050, vFacadeUv.y) * (1.0 - smoothstep(0.062, 0.078, vFacadeUv.y));
               float wtChamfer = smoothstep(0.072, 0.086, vFacadeUv.y) * (1.0 - smoothstep(0.094, 0.110, vFacadeUv.y));
               reliefMul *= mix(1.0, 0.72, clamp(wtBaseShadow * 0.82 * wtScale, 0.0, 0.85));
               reliefMul *= mix(1.0, 0.80, clamp(wtUnderDrip * 0.75 * wtScale, 0.0, 0.75));
               diffuseColor.rgb *= max(vec3(0.50), reliefMul);
               float wtChamferBoost = clamp(wtChamfer * (0.06 + 0.16 * sunFacing * dayFactor) * wtScale, 0.0, 0.24);
               diffuseColor.rgb *= (1.0 + lipBoost + wtChamferBoost);
               diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.03, 1.02, 0.99), clamp(wtBeltCourse * 0.38 * wtScale, 0.0, 0.45));
               roughnessFactor = clamp(roughnessFactor - wtChamfer * 0.08 * wtScale + wtBaseShadow * 0.07 * wtScale, 0.24, 0.98);${brickMortarGlsl}${mullionGlintGlsl}
               // Zero-light warm sunlit ground-bounce on lower/mid walls + cool shadow-side sky fill (snow-bounce in winter)
               if (dayFactor > 0.01) {
                 float shadeFacing = smoothstep(0.15, -0.75, sunDot);
                 float lowerMidMask = clamp(1.0 - smoothstep(0.25, 1.35, vFacadeUv.y), 0.18, 1.0);
                 float dryDamp = 1.0 - uRainWet * 0.72;
                 float bounceEnergy = dayFactor * (0.35 + 0.65 * clamp(uSunGlint * 2.1, 0.0, 1.0)) * dryDamp;
                 vec3 warmBounceCol = mix(vec3(1.08, 1.01, 0.91), vec3(0.92, 0.97, 1.06), uSnowAmount);
                 vec3 coolFillCol = mix(vec3(0.90, 0.95, 1.05), vec3(0.88, 0.94, 1.07), uSnowAmount);
                 diffuseColor.rgb *= mix(vec3(1.0), warmBounceCol, sunFacing * lowerMidMask * bounceEnergy * 0.72 * ${bounceStrength});
                 diffuseColor.rgb += mix(vec3(0.030, 0.020, 0.008), vec3(0.018, 0.025, 0.038), uSnowAmount) * sunFacing * lowerMidMask * bounceEnergy * ${bounceStrength};
                 diffuseColor.rgb *= mix(vec3(1.0), coolFillCol, shadeFacing * dayFactor * (0.55 + 0.25 * uSnowAmount) * dryDamp * ${bounceStrength});
               }
               if (uRainWet > 0.01) {
                 float streakC = sin(vFacadeWorldPos.x * 11.2 + vFacadeWorldPos.z * 10.4 + sin(vFacadeWorldPos.y * 0.65) * 0.45) * 0.5 + 0.5;
                 float multiDrip = clamp(drip * 0.62 + streakB * streakC * 0.55, 0.0, 1.0);
                 float sillRunoff = smoothstep(0.0, 0.28, storyPhase) * (1.0 - smoothstep(0.42, 0.92, storyPhase));
                 float eaveRunoff = smoothstep(0.74, 1.0, vFacadeUv.y);
                 float runoffMask = clamp(multiDrip * (0.45 + 0.55 * max(sillRunoff, eaveRunoff)), 0.0, 1.0);
                 float splashMask = pow(baseMask, 1.30);
                 float wetConcentrate = clamp(runoffMask * 0.62 + splashMask * 0.78, 0.0, 1.0);
                 float wetDark = mix(${wetBaseDark}, ${wetDeepDark}, wetConcentrate);
                 diffuseColor.rgb *= mix(1.0, wetDark, uRainWet);
                 float targetWetRough = mix(0.38, 0.24, wetConcentrate);
                 float wetFilm = clamp(0.34 + 0.42 * runoffMask + 0.48 * splashMask, 0.0, 1.0);
                 roughnessFactor = mix(roughnessFactor, targetWetRough, uRainWet * wetFilm);
                 vec3 wV = normalize(vFacadeWorldPos - cameraPosition);
                 float wallGrazing = pow(1.0 - clamp(dot(wN, -wV), 0.0, 1.0), 4.0);
                 facadeWetWallSheen = mix(uSkyHorizon, uSkyTop, 0.35) * wallGrazing * uRainWet * wetFilm * 0.20 * mix(1.0, 0.30, clamp(uNightGlow, 0.0, 1.0));
               }
               if (uSnowAmount > 0.01) {
                 diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.95, 0.97, 1.03), uSnowAmount * 0.22);
               }
             }`
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
             if (isFacadeGlass) {
               float emMask = clamp(max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b)) * 1.35, 0.0, 1.0);
               float glassGlowMix = smoothstep(0.0, 0.12, uNightGlow);
               totalEmissiveRadiance = mix(totalEmissiveRadiance, facadeGlassEmissive * (0.28 + 0.92 * emMask), glassGlowMix);
               totalEmissiveRadiance += facadeFresnelSky;
             } else {
               totalEmissiveRadiance += facadeWetWallSheen + facadeMullionGlint;
             }`
          );
    };
  }

  // Lowest visible ground at (x, z): LiDAR height or the carved creek/lake channel below it
  _groundY(x, z) {
    const h = this.terrain.getHeight(x, z);
    return this.terrain.getMeshHeight ? Math.min(h, this.terrain.getMeshHeight(x, z)) : h;
  }

  // Lowest & highest ground across an axis-aligned footprint
  _groundRange(minX, maxX, minZ, maxZ, step = 1.5) {
    const nx = Math.max(1, Math.ceil((maxX - minX) / step));
    const nz = Math.max(1, Math.ceil((maxZ - minZ) / step));
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i <= nx; i++) {
      for (let j = 0; j <= nz; j++) {
        const y = this._groundY(minX + ((maxX - minX) * i) / nx, minZ + ((maxZ - minZ) * j) / nz);
        min = Math.min(min, y);
        max = Math.max(max, y);
      }
    }
    return { min, max };
  }

  _buildGreens() {
    const quadMat = new THREE.MeshStandardMaterial({
      color: '#436e38',
      roughness: 0.94,
    });
    for (const g of this.data.greens) {
      if (!g.p || g.p.length < 3) continue;
      if ((g.n || '').toLowerCase().includes('schoellkopf')) continue;
      const shape = new THREE.Shape();
      shape.moveTo(g.p[0][0], -g.p[0][1]);
      for (let i = 1; i < g.p.length; i++) shape.lineTo(g.p[i][0], -g.p[i][1]);
      shape.closePath();
      const geo = new THREE.ShapeGeometry(shape);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        pos.setY(i, this.terrain.getHeight(pos.getX(i), pos.getZ(i)) + 0.14);
      }
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, quadMat);
      m.receiveShadow = true;
      this.group.add(m);
    }
  }

  _buildRoads() {
    const roadTex = createRoadTexture();
    const sidewalkTex = createSidewalkTexture();
    this.roadMaterial = new THREE.MeshStandardMaterial({
      map: roadTex.map,
      bumpMap: roadTex.bumpMap,
      bumpScale: 0.035,
      roughnessMap: roadTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const pathMat = new THREE.MeshStandardMaterial({
      map: sidewalkTex.map,
      bumpMap: sidewalkTex.bumpMap,
      bumpScale: 0.04,
      roughnessMap: sidewalkTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -0.5,
      polygonOffsetUnits: -0.5,
    });
    this.pathMaterial = pathMat;
    const curbMat = new THREE.MeshLambertMaterial({
      color: '#3d3f42',
    });
    const curbTopTex = createCurbTopTexture();
    const curbTopMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: curbTopTex.map,
      bumpMap: curbTopTex.bumpMap,
      bumpScale: 0.025,
      roughnessMap: curbTopTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.04,
    });
    const cwTex = createCrosswalkTexture();
    const crosswalkMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: cwTex.map,
      roughnessMap: cwTex.roughnessMap,
      roughness: 1.0,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const bridgeMat = new THREE.MeshStandardMaterial({
      color: '#32353d',
      roughness: 0.8,
    });

    const roadPositions = [];
    const roadNormals = [];
    const roadUvs = [];
    const curbPositions = [];
    const curbTopPositions = [];
    const curbTopUvs = [];
    const pathPositions = [];
    const pathNormals = [];
    const pathUvs = [];
    const pathCurbPositions = [];
    const roadSkirtY = (v) =>
      v[1] - Math.min(MAX_SKIRT, Math.max(1.0, v[1] - this._groundY(v[0], v[2]) + 0.65));
    const pathSkirtY = (v) =>
      v[1] - Math.min(6.0, Math.max(0, v[1] - this._groundY(v[0], v[2])) + FOOTING);
    const pathNeedsSkirt = (v) => v[1] - this._groundY(v[0], v[2]) > 0.12;

    const addRibbon = (pts, width, yOff, isRoad) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i];
        const [bx, bz] = pts[i + 1];
        const totalLen = Math.hypot(bx - ax, bz - az);
        if (totalLen < 0.4) continue;
        // Subdivide every ~6m so roads & paths hug the 256x256 USGS 3DEP LiDAR hills smoothly
        const segs = Math.max(1, Math.ceil(totalLen / 6.0));
        const ux = -(bz - az) / totalLen;
        const uz = (bx - ax) / totalLen;
        const nx = ux * (width * 0.5);
        const nz = uz * (width * 0.5);

        let vAcc = 0;
        let curbVAcc = 0;
        for (let s = 0; s < segs; s++) {
          const t0 = s / segs;
          const t1 = (s + 1) / segs;
          const x0 = ax + (bx - ax) * t0;
          const z0 = az + (bz - az) * t0;
          const x1 = ax + (bx - ax) * t1;
          const z1 = az + (bz - az) * t1;
          const segLen = totalLen / segs;

          // Level civil-engineering road cross-section: use max of (left, center, right) so roads NEVER tilt sideways
          // on hillside slopes or get sliced by terrain triangles poking through the asphalt!
          const y0 = Math.max(
            this.terrain.getHeight(x0, z0),
            this.terrain.getHeight(x0 - nx, z0 - nz),
            this.terrain.getHeight(x0 + nx, z0 + nz)
          ) + yOff;
          const y1 = Math.max(
            this.terrain.getHeight(x1, z1),
            this.terrain.getHeight(x1 - nx, z1 - nz),
            this.terrain.getHeight(x1 + nx, z1 + nz)
          ) + yOff;

          const v0 = [x0 - nx, y0, z0 - nz];
          const v1 = [x0 + nx, y0, z0 + nz];
          const v2 = [x1 + nx, y1, z1 + nz];
          const v3 = [x1 - nx, y1, z1 - nz];

          if (isRoad) {
            const v0u = vAcc;
            const v1u = vAcc + segLen / 10;
            vAcc = v1u;
            roadPositions.push(...v0, ...v1, ...v2, ...v0, ...v2, ...v3);
            for (let k = 0; k < 6; k++) roadNormals.push(0, 1, 0);
            roadUvs.push(0, v0u, 1, v0u, 1, v1u, 0, v0u, 1, v1u, 0, v1u);
            // Grounded Ithaca concrete curb / embankment skirts along both road edges so sloped streets never float
            const l0b = [v0[0], roadSkirtY(v0), v0[2]];
            const l1b = [v3[0], roadSkirtY(v3), v3[2]];
            const r0b = [v1[0], roadSkirtY(v1), v1[2]];
            const r1b = [v2[0], roadSkirtY(v2), v2[2]];
            curbPositions.push(...v0, ...v3, ...l1b, ...v0, ...l1b, ...l0b);
            curbPositions.push(...v2, ...v1, ...r0b, ...v2, ...r0b, ...r1b);
            // Raised 0.26m-wide light-granite/concrete top curb lips along both outer road edges at y + 0.065m
            const cW = 0.26;
            const cH = 0.065;
            const cv0 = curbVAcc;
            const cv1 = curbVAcc + segLen / 3.0;
            curbVAcc = cv1;
            // Left curb (-u outward)
            const li0 = [v0[0], v0[1] + cH, v0[2]];
            const li1 = [v3[0], v3[1] + cH, v3[2]];
            const lo0 = [v0[0] - ux * cW, v0[1] + cH, v0[2] - uz * cW];
            const lo1 = [v3[0] - ux * cW, v3[1] + cH, v3[2] - uz * cW];
            const lob0 = [v0[0] - ux * cW, v0[1] - 0.06, v0[2] - uz * cW];
            const lob1 = [v3[0] - ux * cW, v3[1] - 0.06, v3[2] - uz * cW];
            curbTopPositions.push(...lo0, ...li0, ...li1, ...lo0, ...li1, ...lo1); // top
            curbTopUvs.push(0.0, cv0, 0.55, cv0, 0.55, cv1, 0.0, cv0, 0.55, cv1, 0.0, cv1);
            curbTopPositions.push(...v0, ...li0, ...li1, ...v0, ...li1, ...v3);    // inner face
            curbTopUvs.push(1.0, cv0, 0.55, cv0, 0.55, cv1, 1.0, cv0, 0.55, cv1, 1.0, cv1);
            curbTopPositions.push(...lo1, ...lob1, ...lob0, ...lo1, ...lob0, ...lo0); // outer face
            curbTopUvs.push(0.0, cv1, 0.35, cv1, 0.35, cv0, 0.0, cv1, 0.35, cv0, 0.0, cv0);
            // Right curb (+u outward)
            const ri0 = [v1[0], v1[1] + cH, v1[2]];
            const ri1 = [v2[0], v2[1] + cH, v2[2]];
            const ro0 = [v1[0] + ux * cW, v1[1] + cH, v1[2] + uz * cW];
            const ro1 = [v2[0] + ux * cW, v2[1] + cH, v2[2] + uz * cW];
            const rob0 = [v1[0] + ux * cW, v1[1] - 0.06, v1[2] + uz * cW];
            const rob1 = [v2[0] + ux * cW, v2[1] - 0.06, v2[2] + uz * cW];
            curbTopPositions.push(...ri0, ...ro0, ...ro1, ...ri0, ...ro1, ...ri1); // top
            curbTopUvs.push(0.55, cv0, 0.0, cv0, 0.0, cv1, 0.55, cv0, 0.0, cv1, 0.55, cv1);
            curbTopPositions.push(...ri1, ...v2, ...v1, ...ri1, ...v1, ...ri0);    // inner face
            curbTopUvs.push(0.55, cv1, 1.0, cv1, 1.0, cv0, 0.55, cv1, 1.0, cv0, 0.55, cv0);
            curbTopPositions.push(...ro0, ...rob0, ...rob1, ...ro0, ...rob1, ...ro1); // outer face
            curbTopUvs.push(0.0, cv0, 0.35, cv0, 0.35, cv1, 0.0, cv0, 0.35, cv1, 0.0, cv1);
          } else {
            const v0u = vAcc;
            const v1u = vAcc + segLen / 4.5;
            vAcc = v1u;
            pathPositions.push(...v0, ...v1, ...v2, ...v0, ...v2, ...v3);
            for (let k = 0; k < 6; k++) pathNormals.push(0, 1, 0);
            pathUvs.push(0, v0u, 1, v0u, 1, v1u, 0, v0u, 1, v1u, 0, v1u);
            // Concrete retaining edges wherever the level walkway stands proud of the hillside
            for (const [a, c] of [[v0, v3], [v2, v1]]) {
              if (!pathNeedsSkirt(a) && !pathNeedsSkirt(c)) continue;
              const ab = [a[0], pathSkirtY(a), a[2]];
              const cb = [c[0], pathSkirtY(c), c[2]];
              pathCurbPositions.push(...a, ...c, ...cb, ...a, ...cb, ...ab);
            }
          }
        }
      }
    };

    const namedRoadSegs = [];
    for (const r of this.data.roads) {
      if (!r.p || r.p.length < 2) continue;
      if (r.b) {
        const [sx, sz] = r.p[0];
        const [ex, ez] = r.p[r.p.length - 1];
        const yStart = this.terrain.getHeight(sx, sz) + 0.35;
        const yEnd = this.terrain.getHeight(ex, ez) + 0.35;
        const totalSegs = Math.max(1, r.p.length - 1);
        for (let i = 0; i < totalSegs; i++) {
          const [ax, az] = r.p[i];
          const [bx, bz] = r.p[i + 1];
          const len = Math.hypot(bx - ax, bz - az);
          if (len < 0.5) continue;
          const ya = yStart + (yEnd - yStart) * (i / totalSegs);
          const yb = yStart + (yEnd - yStart) * ((i + 1) / totalSegs);
          const ym = (ya + yb) * 0.5;
          const bGeo = new THREE.BoxGeometry(Math.max(2.6, r.w || 4.0), 0.9, len + 0.6);
          const bMesh = new THREE.Mesh(bGeo, bridgeMat);
          bMesh.position.set((ax + bx) * 0.5, ym, (az + bz) * 0.5);
          bMesh.rotation.y = Math.atan2(bx - ax, bz - az);
          bMesh.rotation.x = -Math.atan2(yb - ya, len);
          bMesh.castShadow = true;
          bMesh.receiveShadow = true;
          this.group.add(bMesh);
        }
      } else if (r.k === 'road') {
        // Crisp 3D asphalt streets with double-yellow centerlines & white bike-lane stripes
        addRibbon(r.p, r.w, 0.28, true);
        if (r.n) {
          for (let i = 0; i < r.p.length - 1; i++) {
            const [x1, z1] = r.p[i];
            const [x2, z2] = r.p[i + 1];
            const len = Math.hypot(x2 - x1, z2 - z1);
            if (len < 1.2) continue;
            namedRoadSegs.push({
              name: r.n,
              w: r.w || 7.0,
              x1, z1, x2, z2, len,
              dx: (x2 - x1) / len,
              dz: (z2 - z1) / len,
            });
          }
        }
      } else if (r.k === 'path') {
        // Crisp 3D campus concrete walkways hugging the 384x384 USGS 3DEP LiDAR terrain
        addRibbon(r.p, Math.max(1.8, Math.min(r.w || 2.4, 3.2)), 0.2, false);
      }
    }

    // Batched intersection crosswalks & stop bars across major named Cornell road crossings
    const intersections = [];
    for (let i = 0; i < namedRoadSegs.length; i++) {
      const a = namedRoadSegs[i];
      for (let j = i + 1; j < namedRoadSegs.length; j++) {
        const b = namedRoadSegs[j];
        if (a.name === b.name) continue;
        if (Math.abs(a.dx * b.dx + a.dz * b.dz) > 0.88) continue;
        const denom = (a.x1 - a.x2) * (b.z1 - b.z2) - (a.z1 - a.z2) * (b.x1 - b.x2);
        if (Math.abs(denom) < 1e-6) continue;
        const t = ((a.x1 - b.x1) * (b.z1 - b.z2) - (a.z1 - b.z1) * (b.x1 - b.x2)) / denom;
        const u = -((a.x1 - a.x2) * (a.z1 - b.z1) - (a.z1 - a.z2) * (a.x1 - b.x1)) / denom;
        const padA = 3.0 / a.len;
        const padB = 3.0 / b.len;
        if (t >= -padA && t <= 1 + padA && u >= -padB && u <= 1 + padB) {
          const ix = a.x1 + t * (a.x2 - a.x1);
          const iz = a.z1 + t * (a.z2 - a.z1);
          if (!intersections.some((q) => Math.hypot(ix - q.x, iz - q.z) < 14)) {
            intersections.push({ x: ix, z: iz });
          }
        }
      }
    }

    const cwPositions = [];
    const cwNormals = [];
    const cwUvs = [];
    const pushStripeQuad = (cx, cz, dirX, dirZ, nx, nz, halfW, halfL, roadHalfW) => {
      // Match road cross-section max terrain height so stripes never clip beneath sloped asphalt
      const yBase = Math.max(
        this.terrain.getHeight(cx, cz),
        this.terrain.getHeight(cx - nx * roadHalfW, cz - nz * roadHalfW),
        this.terrain.getHeight(cx + nx * roadHalfW, cz + nz * roadHalfW)
      ) + 0.31;
      const fx = dirX * halfL;
      const fz = dirZ * halfL;
      const rx = nx * halfW;
      const rz = nz * halfW;
      const p0 = [cx - rx - fx, yBase, cz - rz - fz];
      const p1 = [cx + rx - fx, yBase, cz + rz - fz];
      const p2 = [cx + rx + fx, yBase, cz + rz + fz];
      const p3 = [cx - rx + fx, yBase, cz - rz + fz];
      cwPositions.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
      cwUvs.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
      for (let k = 0; k < 6; k++) cwNormals.push(0, 1, 0);
    };

    for (const inter of intersections) {
      const legs = [];
      for (const seg of namedRoadSegs) {
        // Point-to-segment distance check
        const vx = inter.x - seg.x1;
        const vz = inter.z - seg.z1;
        const proj = Math.max(0, Math.min(seg.len, vx * seg.dx + vz * seg.dz));
        const px = seg.x1 + seg.dx * proj;
        const pz = seg.z1 + seg.dz * proj;
        if (Math.hypot(inter.x - px, inter.z - pz) > 6.5) continue;

        const d1 = Math.hypot(seg.x1 - inter.x, seg.z1 - inter.z);
        const d2 = Math.hypot(seg.x2 - inter.x, seg.z2 - inter.z);
        const dirs = [];
        if (d1 > 5.0) dirs.push([-seg.dx, -seg.dz]);
        if (d2 > 5.0) dirs.push([seg.dx, seg.dz]);
        for (const [ldx, ldz] of dirs) {
          if (!legs.some((l) => l.dx * ldx + l.dz * ldz > 0.85)) {
            legs.push({ dx: ldx, dz: ldz, w: seg.w });
          }
        }
      }
      for (const leg of legs) {
        const roadW = Math.max(5.2, Math.min(leg.w || 7.0, 10.5));
        const roadHalfW = roadW * 0.5;
        const backoff = Math.max(4.5, Math.min(5.6, roadW * 0.65));
        const cwCx = inter.x + leg.dx * backoff;
        const cwCz = inter.z + leg.dz * backoff;
        const nx = -leg.dz;
        const nz = leg.dx;
        const usableW = Math.max(3.6, roadW - 1.0);
        const barCount = Math.max(4, Math.min(6, Math.round(usableW / 0.95)));
        const spacing = barCount > 1 ? usableW / (barCount - 1) : 0;
        for (let bIdx = 0; bIdx < barCount; bIdx++) {
          const latOff = -usableW * 0.5 + bIdx * spacing;
          pushStripeQuad(
            cwCx + nx * latOff, cwCz + nz * latOff,
            leg.dx, leg.dz, nx, nz,
            0.225, 1.3, roadHalfW
          );
        }
        // Crisp 0.45m-thick white thermoplastic stop bar 1.4m behind the crosswalk
        const sbDist = backoff + 1.3 + 1.4;
        const sbCx = inter.x + leg.dx * sbDist;
        const sbCz = inter.z + leg.dz * sbDist;
        pushStripeQuad(
          sbCx + nx * (usableW * 0.24), sbCz + nz * (usableW * 0.24),
          leg.dx, leg.dz, nx, nz,
          usableW * 0.24, 0.225, roadHalfW
        );
      }
    }

    if (roadPositions.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(roadNormals, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUvs, 2));
      const mesh = new THREE.Mesh(geo, this.roadMaterial);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }

    if (curbPositions.length) {
      const cGeo = new THREE.BufferGeometry();
      cGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbPositions, 3));
      cGeo.computeVertexNormals();
      const cMesh = new THREE.Mesh(cGeo, curbMat);
      cMesh.receiveShadow = true;
      this.group.add(cMesh);
    }

    if (curbTopPositions.length) {
      const ctGeo = new THREE.BufferGeometry();
      ctGeo.setAttribute('position', new THREE.Float32BufferAttribute(curbTopPositions, 3));
      ctGeo.setAttribute('uv', new THREE.Float32BufferAttribute(curbTopUvs, 2));
      ctGeo.computeVertexNormals();
      const ctMesh = new THREE.Mesh(ctGeo, curbTopMat);
      ctMesh.receiveShadow = true;
      this.group.add(ctMesh);
    }

    if (cwPositions.length) {
      const cwGeo = new THREE.BufferGeometry();
      cwGeo.setAttribute('position', new THREE.Float32BufferAttribute(cwPositions, 3));
      cwGeo.setAttribute('normal', new THREE.Float32BufferAttribute(cwNormals, 3));
      cwGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cwUvs, 2));
      const cwMesh = new THREE.Mesh(cwGeo, crosswalkMat);
      cwMesh.receiveShadow = true;
      this.group.add(cwMesh);
    }

    if (pathPositions.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pathPositions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(pathNormals, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(pathUvs, 2));
      const mesh = new THREE.Mesh(geo, pathMat);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }

    if (pathCurbPositions.length) {
      const pcGeo = new THREE.BufferGeometry();
      pcGeo.setAttribute('position', new THREE.Float32BufferAttribute(pathCurbPositions, 3));
      pcGeo.computeVertexNormals();
      const pcMesh = new THREE.Mesh(pcGeo, new THREE.MeshLambertMaterial({ color: '#8e8b84' }));
      pcMesh.receiveShadow = true;
      this.group.add(pcMesh);
    }
  }

  _buildSteps() {
    const stepsList = this.data.steps;
    if (!stepsList || !stepsList.length) return;

    const treadPos = [];
    const cheekPos = [];
    const copingPos = [];
    const railPos = [];

    const pushBox = (arr, cx, cy, cz, w, h, d, ux, uz, rx, rz) => {
      // Oriented box with local axes: right=(rx,0,rz)*w/2, up=(0,1,0)*h/2, fwd=(ux,0,uz)*d/2
      const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
      const p = (sx, sy, sz) => [
        cx + sx * hw * rx + sz * hd * ux,
        cy + sy * hh,
        cz + sx * hw * rz + sz * hd * uz,
      ];
      const v000 = p(-1, -1, -1), v100 = p(1, -1, -1), v110 = p(1, 1, -1), v010 = p(-1, 1, -1);
      const v001 = p(-1, -1, 1),  v101 = p(1, -1, 1),  v111 = p(1, 1, 1),  v011 = p(-1, 1, 1);
      const quad = (a, b, c, e) => {
        arr.push(...a, ...b, ...c, ...a, ...c, ...e);
      };
      quad(v010, v110, v111, v011); // top
      quad(v011, v111, v101, v001); // front
      quad(v110, v010, v000, v100); // back
      quad(v010, v011, v001, v000); // left
      quad(v111, v110, v100, v101); // right
    };

    const pushSlopedBeam = (arr, ax, ay, az, bx, by, bz, halfW, halfH, rx, rz, dropA = halfH, dropB = halfH) => {
      const aL0 = [ax - rx * halfW, ay - dropA, az - rz * halfW];
      const aR0 = [ax + rx * halfW, ay - dropA, az + rz * halfW];
      const aR1 = [ax + rx * halfW, ay + halfH, az + rz * halfW];
      const aL1 = [ax - rx * halfW, ay + halfH, az - rz * halfW];
      const bL0 = [bx - rx * halfW, by - dropB, bz - rz * halfW];
      const bR0 = [bx + rx * halfW, by - dropB, bz + rz * halfW];
      const bR1 = [bx + rx * halfW, by + halfH, bz + rz * halfW];
      const bL1 = [bx - rx * halfW, by + halfH, bz - rz * halfW];
      const quad = (p0, p1, p2, p3) => arr.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
      quad(aL1, aR1, bR1, bL1); // top
      quad(aR0, aL0, bL0, bR0); // bottom
      quad(aL0, aL1, bL1, bL0); // left
      quad(aR1, aR0, bR0, bR1); // right
      quad(aL1, aL0, aR0, aR1); // start cap
      quad(bR1, bR0, bL0, bL1); // end cap
    };

    const pushNewel = (nx, ny, nz, ux, uz, rx, rz, isCenter = false) => {
      const baseTop = ny + (isCenter ? 0.22 : 0.42);
      const shaftTop = ny + 1.24;
      const shaftBot = baseTop - 0.22;
      const shaftH = shaftTop - shaftBot;
      // Base escutcheon flange
      pushBox(railPos, nx, baseTop + 0.03, nz, 0.15, 0.06, 0.15, ux, uz, rx, rz);
      // Square newel shaft
      pushBox(railPos, nx, shaftBot + shaftH * 0.5, nz, 0.11, shaftH, 0.11, ux, uz, rx, rz);
      // Stepped pyramidal finial cap
      pushBox(railPos, nx, shaftTop + 0.0175, nz, 0.14, 0.035, 0.14, ux, uz, rx, rz);
      pushBox(railPos, nx, shaftTop + 0.0525, nz, 0.10, 0.035, 0.10, ux, uz, rx, rz);
      pushBox(railPos, nx, shaftTop + 0.0825, nz, 0.05, 0.025, 0.05, ux, uz, rx, rz);
    };

    for (const st of stepsList) {
      if (!st.p || st.p.length < 2) continue;
      const w = st.w || 2.6;
      const hasRail = st.hr !== 0;
      const cheekOff = w * 0.5 + 0.18;
      const isGorgeTrail = /gorge|cascadilla|fall creek/i.test(st.n || '');
      const railOffsets = w >= 3.8 ? [-cheekOff, 0, cheekOff] : [-cheekOff, cheekOff];

      const crossGround = (x, z, rx, rz) => {
        const hC = this.terrain.getHeight(x, z);
        const hL = this.terrain.getHeight(x - rx * cheekOff, z - rz * cheekOff);
        const hR = this.terrain.getHeight(x + rx * cheekOff, z + rz * cheekOff);
        return {
          hi: Math.max(hC, hL, hR),
          lo: Math.min(
            this._groundY(x, z),
            this._groundY(x - rx * cheekOff, z - rz * cheekOff),
            this._groundY(x + rx * cheekOff, z + rz * cheekOff)
          ),
        };
      };

      const validSegs = [];
      for (let i = 0; i < st.p.length - 1; i++) {
        const [ax, az] = st.p[i];
        const [bx, bz] = st.p[i + 1];
        const fullDx = bx - ax;
        const fullDz = bz - az;
        const fullLen = Math.hypot(fullDx, fullDz);
        if (fullLen < 0.8) continue;
        const ux = fullDx / fullLen;
        const uz = fullDz / fullLen;
        validSegs.push({ i, ax, az, bx, bz, fullDx, fullDz, fullLen, ux, uz, rx: -uz, rz: ux });
      }
      if (!validSegs.length) continue;

      let prevEndY = null;
      let prevSeg = null;

      for (let sIdx = 0; sIdx < validSegs.length; sIdx++) {
        const segInfo = validSegs[sIdx];
        const { ax, az, fullDx, fullDz, fullLen, ux, uz, rx, rz } = segInfo;

        // Subdivide long stair flights every ~5m so cheek walls, treads & handrails hug curved hills cleanly
        const subSegs = Math.max(1, Math.ceil(fullLen / 5.0));
        const nodeG = [];
        for (let k = 0; k <= subSegs; k++) {
          const xk = ax + fullDx * (k / subSegs);
          const zk = az + fullDz * (k / subSegs);
          nodeG.push(crossGround(xk, zk, rx, rz));
        }
        const yStart = nodeG[0].hi;
        const yEnd = nodeG[subSegs].hi;
        const nodeY = [];
        for (let k = 0; k <= subSegs; k++) {
          const linYk = yStart + (yEnd - yStart) * (k / subSegs);
          nodeY.push(Math.max(linYk, nodeG[k].hi));
        }

        // Close polyline turn V-gaps with grounded landing block, cheek junction piers, coping caps & turn newels
        if (prevSeg && Math.hypot(ax - prevSeg.bx, az - prevSeg.bz) < 0.5) {
          const turnY = Math.max(prevEndY, nodeY[0]);
          const gTurn = nodeG[0];
          const landTop = turnY + 0.22;
          const landH = Math.min(MAX_SKIRT, Math.max(0.55, landTop - (gTurn.lo - FOOTING)));
          pushBox(treadPos, ax, landTop - landH * 0.5, az, w, landH, w, ux, uz, rx, rz);

          // Bisector of adjacent right normals for outer/inner cheek junction piers
          let bxN = prevSeg.rx + rx;
          let bzN = prevSeg.rz + rz;
          const bLen = Math.hypot(bxN, bzN);
          if (bLen > 0.01) {
            bxN /= bLen;
            bzN /= bLen;
          } else {
            bxN = rx;
            bzN = rz;
          }
          const cheekTop = turnY + 0.34;
          const pierH = Math.min(MAX_SKIRT, Math.max(0.65, cheekTop - (gTurn.lo - FOOTING)));
          for (const side of [-1, 1]) {
            const jx = ax + bxN * side * cheekOff;
            const jz = az + bzN * side * cheekOff;
            pushBox(cheekPos, jx, cheekTop - pierH * 0.5, jz, 0.42, pierH, 0.42, ux, uz, rx, rz);
            pushBox(copingPos, jx, cheekTop + 0.04, jz, 0.48, 0.08, 0.48, ux, uz, rx, rz);
            if (hasRail) {
              pushNewel(jx, turnY, jz, ux, uz, rx, rz, false);
              // Bridge top & mid rails from previous end and current start into the turn newel
              const pxPrev = prevSeg.bx + prevSeg.rx * side * cheekOff;
              const pzPrev = prevSeg.bz + prevSeg.rz * side * cheekOff;
              const pxCur = ax + rx * side * cheekOff;
              const pzCur = az + rz * side * cheekOff;
              const linkRail = (p1x, p1y, p1z, p2x, p2y, p2z, halfW, halfH) => {
                const ldx = p2x - p1x, ldz = p2z - p1z;
                const lLen = Math.hypot(ldx, ldz);
                if (lLen > 0.03) {
                  pushSlopedBeam(railPos, p1x, p1y, p1z, p2x, p2y, p2z, halfW, halfH, -ldz / lLen, ldx / lLen);
                }
              };
              linkRail(pxPrev, prevEndY + 1.14, pzPrev, jx, turnY + 1.14, jz, 0.035, 0.035);
              linkRail(jx, turnY + 1.14, jz, pxCur, nodeY[0] + 1.14, pzCur, 0.035, 0.035);
              linkRail(pxPrev, prevEndY + 0.76, pzPrev, jx, turnY + 0.76, jz, 0.022, 0.022);
              linkRail(jx, turnY + 0.76, jz, pxCur, nodeY[0] + 0.76, pzCur, 0.022, 0.022);
            }
          }
          if (hasRail && w >= 3.8) {
            pushNewel(ax, turnY, az, ux, uz, rx, rz, true);
          }
        }

        for (let seg = 0; seg < subSegs; seg++) {
          const x0 = ax + fullDx * (seg / subSegs);
          const z0 = az + fullDz * (seg / subSegs);
          const x1 = ax + fullDx * ((seg + 1) / subSegs);
          const z1 = az + fullDz * ((seg + 1) / subSegs);
          const dx = x1 - x0;
          const dz = z1 - z0;
          const len = Math.hypot(dx, dz);
          if (len < 0.4) continue;

          const g0 = nodeG[seg];
          const g1 = nodeG[seg + 1];
          const y0 = nodeY[seg];
          const y1 = nodeY[seg + 1];
          const dy = y1 - y0;
          const isSteep = isGorgeTrail || (Math.abs(dy) / len >= 0.22);

          // Number of individual stone steps along this sub-flight (~0.42m tread)
          const nSteps = Math.max(2, Math.min(30, Math.round(len / 0.42)));
          const treadD = (len / nSteps) + 0.08;
          const riserH = Math.max(0.36, Math.abs(dy) / nSteps + 0.42);
          // Extra depth the cheek walls need where the ground dips between the two sampled ends
          let sag = 0;

          for (let s = 0; s < nSteps; s++) {
            const frac = (s + 0.5) / nSteps;
            const sx = x0 + dx * frac;
            const sz = z0 + dz * frac;
            const linY = y0 + dy * frac;
            const g = crossGround(sx, sz, rx, rz);
            const sy = Math.max(linY, g.hi) + 0.22;
            const blockH = Math.min(MAX_SKIRT, Math.max(riserH, sy - (g.lo - FOOTING)));
            pushBox(treadPos, sx, sy - blockH * 0.5, sz, w, blockH, treadD, ux, uz, rx, rz);
            sag = Math.max(sag, g0.lo + (g1.lo - g0.lo) * frac - g.lo);
          }

          // Flanking Ithaca bluestone/limestone cheek walls + overhanging bluestone coping caps
          for (const side of [-1, 1]) {
            const ox = rx * side * cheekOff;
            const oz = rz * side * cheekOff;
            const cheekDrop = (y, g) => Math.min(MAX_SKIRT, Math.max(0.50, y + 0.15 - (g.lo - sag - FOOTING)));
            pushSlopedBeam(
              cheekPos,
              x0 + ox, y0 + 0.15, z0 + oz,
              x1 + ox, y1 + 0.15, z1 + oz,
              0.16, 0.19, rx, rz, cheekDrop(y0, g0), cheekDrop(y1, g1)
            );
            // Overhanging 0.40m-wide x 0.08m-thick weathered Ithaca bluestone coping cap
            pushSlopedBeam(
              copingPos,
              x0 + ox, y0 + 0.38, z0 + oz,
              x1 + ox, y1 + 0.38, z1 + oz,
              0.20, 0.04, rx, rz
            );
          }

          // Metallic wrought-iron handrails, terminal newels, finials, return ends & steep-slope balusters
          if (hasRail) {
            const isFlightStart = (sIdx === 0 && seg === 0);
            const isFlightEnd = (sIdx === validSegs.length - 1 && seg === subSegs - 1);
            for (const roff of railOffsets) {
              const isCenter = roff === 0;
              const ox = rx * roff;
              const oz = rz * roff;
              // Top bar
              pushSlopedBeam(
                railPos,
                x0 + ox, y0 + 1.14, z0 + oz,
                x1 + ox, y1 + 1.14, z1 + oz,
                0.035, 0.035, rx, rz
              );
              // Mid bar
              pushSlopedBeam(
                railPos,
                x0 + ox, y0 + 0.76, z0 + oz,
                x1 + ox, y1 + 0.76, z1 + oz,
                0.022, 0.022, rx, rz
              );
              // Lower safety rail + slender vertical baluster pickets on steep / gorge flights
              if (isSteep) {
                const lowerY0 = y0 + (isCenter ? 0.50 : 0.50);
                const lowerY1 = y1 + (isCenter ? 0.50 : 0.50);
                pushSlopedBeam(
                  railPos,
                  x0 + ox, lowerY0, z0 + oz,
                  x1 + ox, lowerY1, z1 + oz,
                  0.020, 0.020, rx, rz
                );
                const nBal = Math.max(2, Math.floor(len / 0.45));
                for (let b = 1; b < nBal; b++) {
                  const frac = b / nBal;
                  const bxP = x0 + dx * frac + ox;
                  const bzP = z0 + dz * frac + oz;
                  const by = y0 + dy * frac;
                  const balBot = by + (isCenter ? 0.22 : 0.40);
                  const balTop = by + 1.14;
                  const balH = balTop - balBot;
                  pushBox(railPos, bxP, balBot + balH * 0.5, bzP, 0.022, balH, 0.022, ux, uz, rx, rz);
                }
              }
              // Vertical stanchion posts anchored cleanly from rail top down into cheek/tread
              const nPosts = Math.max(2, Math.ceil(len / 2.6) + 1);
              for (let p = 0; p < nPosts; p++) {
                if ((isFlightStart && p === 0) || (isFlightEnd && p === nPosts - 1)) continue;
                const frac = p / (nPosts - 1);
                const px = x0 + dx * frac + ox;
                const pz = z0 + dz * frac + oz;
                const railTopY = y0 + dy * frac + 1.14;
                const postH = isCenter ? 1.12 : 0.94;
                pushBox(railPos, px, railTopY - postH * 0.5, pz, 0.055, postH, 0.055, ux, uz, rx, rz);
              }
              // Terminal newel posts + horizontal 0.20m handrail return extensions at flight start & end
              if (isFlightStart) {
                const rx0 = x0 + ox;
                const rz0 = z0 + oz;
                const rx1 = rx0 - ux * 0.20;
                const rz1 = rz0 - uz * 0.20;
                pushSlopedBeam(railPos, rx1, y0 + 1.14, rz1, rx0, y0 + 1.14, rz0, 0.035, 0.035, rx, rz);
                pushSlopedBeam(railPos, rx1, y0 + 0.76, rz1, rx0, y0 + 0.76, rz0, 0.022, 0.022, rx, rz);
                pushNewel(rx1, y0, rz1, ux, uz, rx, rz, isCenter);
              }
              if (isFlightEnd) {
                const rx0 = x1 + ox;
                const rz0 = z1 + oz;
                const rx1 = rx0 + ux * 0.20;
                const rz1 = rz0 + uz * 0.20;
                pushSlopedBeam(railPos, rx0, y1 + 1.14, rz0, rx1, y1 + 1.14, rz1, 0.035, 0.035, rx, rz);
                pushSlopedBeam(railPos, rx0, y1 + 0.76, rz0, rx1, y1 + 0.76, rz1, 0.022, 0.022, rx, rz);
                pushNewel(rx1, y1, rz1, ux, uz, rx, rz, isCenter);
              }
            }
          }
        }

        prevEndY = nodeY[subSegs];
        prevSeg = segInfo;
      }
    }

    const addBatched = (posArr, matOrColor) => {
      if (!posArr.length) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
      geo.computeVertexNormals();
      const mat = (matOrColor && matOrColor.isMaterial)
        ? matOrColor
        : new THREE.MeshLambertMaterial({ color: matOrColor });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    };

    addBatched(treadPos, new THREE.MeshStandardMaterial({ color: '#a8a49a', roughness: 0.88, metalness: 0.04 }));
    addBatched(cheekPos, new THREE.MeshStandardMaterial({ color: '#7a756b', roughness: 0.90, metalness: 0.03 }));
    addBatched(copingPos, new THREE.MeshStandardMaterial({ color: '#b8b3a7', roughness: 0.82, metalness: 0.04 }));
    addBatched(railPos, new THREE.MeshStandardMaterial({ color: '#24282e', roughness: 0.34, metalness: 0.78 }));
  }

  _deriveDefaultFacadeMeta(windowStyle, roofStyle, zoneHint = '') {
    const styleWeather = {
      gothic_lancet: 0.78,
      roman_arched: 0.76,
      tudor_brick: 0.70,
      barn_timber: 0.68,
      art_deco_stone: 0.64,
      classical_tall: 0.62,
      brick_punched: 0.56,
      double_hung: 0.58,
      midcentury_ribbon: 0.50,
      brutalist_slit: 0.52,
      windowless: 0.50,
      modern_panel: 0.30,
      modern_curtain: 0.24,
      greenhouse_glass: 0.26,
    };
    let weathering = styleWeather[windowStyle] ?? 0.52;
    if (roofStyle === 'gothic_steep' || roofStyle === 'mansard') weathering = Math.min(0.88, weathering + 0.05);
    if (roofStyle === 'modern_cantilever') weathering = Math.max(0.20, weathering - 0.05);

    let interiorPalette = 'academic';
    if (zoneHint === 'dorm' || windowStyle === 'double_hung') {
      interiorPalette = 'dorm';
    } else if (windowStyle === 'modern_curtain' || windowStyle === 'greenhouse_glass' || windowStyle === 'midcentury_ribbon' || windowStyle === 'brutalist_slit') {
      interiorPalette = 'lab';
    } else if (windowStyle === 'gothic_lancet' || windowStyle === 'roman_arched' || windowStyle === 'tudor_brick' || windowStyle === 'barn_timber') {
      interiorPalette = 'historic';
    }
    return { weathering, interiorPalette };
  }

  _defaultSpecFor(b) {
    // Zone-aware architectural variety for unnamed Cornell / Collegetown / Ithaca buildings
    // so adjacent houses, dorms & campus wings never repeat one identical window style!
    const pts = b.p && b.p.length ? b.p : [[0, 0]];
    let x = 0;
    let z = 0;
    for (let i = 0; i < pts.length; i++) {
      x += pts[i][0];
      z += pts[i][1];
    }
    x /= pts.length;
    z /= pts.length;
    const hash = hashBuildingSeed(x, z) % 6;

    const chosen = (() => {
      if (z > 460) {
        // Collegetown: varied residential clapboard, brick apartment, modern student housing
        const ctown = [
          { wallColor: '#d9d2c3', trimColor: '#f2eee4', roofColor: '#3a3d42', roofStyle: 'gable',        windowStyle: 'double_hung',    stories: 2.5, interiorPalette: 'dorm' },
          { wallColor: '#9e4d3e', trimColor: '#e6dfd0', roofColor: '#34383f', roofStyle: 'flat_parapet', windowStyle: 'brick_punched',  stories: 3.5, interiorPalette: 'dorm', hasDisplayWindows: true },
          { wallColor: '#c2b9a7', trimColor: '#30363e', roofColor: '#2c3038', roofStyle: 'flat_parapet', windowStyle: 'modern_panel',   stories: 4.0, interiorPalette: 'dorm', hasDisplayWindows: true },
          { wallColor: '#8d9b8c', trimColor: '#f2eee4', roofColor: '#3b3e44', roofStyle: 'gable',        windowStyle: 'double_hung',    stories: 2.5, interiorPalette: 'dorm' },
          { wallColor: '#b56e52', trimColor: '#ede6d8', roofColor: '#40444c', roofStyle: 'hip',          windowStyle: 'tudor_brick',    stories: 3.0, interiorPalette: 'dorm' },
          { wallColor: '#7a8a99', trimColor: '#f0ece2', roofColor: '#353a42', roofStyle: 'gable',        windowStyle: 'double_hung',    stories: 2.5, interiorPalette: 'dorm' },
        ];
        return ctown[hash];
      }
      if (z < -420) {
        // North Campus / Cayuga Heights: Tudor brick fraternities, modern residential halls & gables
        const north = [
          { wallColor: '#8a3d33', trimColor: '#e2dac8', roofColor: '#3a3f47', roofStyle: 'gothic_steep', windowStyle: 'tudor_brick',    stories: 3.0, interiorPalette: 'dorm' },
          { wallColor: '#cfd4d8', trimColor: '#2e343c', roofColor: '#2e333b', roofStyle: 'flat_parapet', windowStyle: 'modern_panel',   stories: 4.0, interiorPalette: 'dorm' },
          { wallColor: '#a85a46', trimColor: '#e8e2d3', roofColor: '#3f444d', roofStyle: 'gable',        windowStyle: 'brick_punched',  stories: 3.0, interiorPalette: 'dorm' },
          { wallColor: '#d6cfc0', trimColor: '#f2eee5', roofColor: '#3c4047', roofStyle: 'gable',        windowStyle: 'double_hung',    stories: 2.5, interiorPalette: 'dorm' },
          { wallColor: '#8e887b', trimColor: '#dad3c2', roofColor: '#3e444e', roofStyle: 'gothic_steep', windowStyle: 'gothic_lancet',  stories: 3.0, interiorPalette: 'dorm' },
          { wallColor: '#9c4b3c', trimColor: '#e5ded0', roofColor: '#42464f', roofStyle: 'hip',          windowStyle: 'tudor_brick',    stories: 3.0, interiorPalette: 'dorm' },
        ];
        return north[hash];
      }
      if (x < -210) {
        // West Campus: Collegiate Gothic Llenroc stone, Tudor brick, Arts-and-Crafts shingle & Ithaca clapboard
        const west = [
          { wallColor: '#8b8578', trimColor: '#d6cfc0', roofColor: '#393f48', roofStyle: 'gothic_steep', windowStyle: 'gothic_lancet', stories: 3.5, interiorPalette: 'dorm' },
          { wallColor: '#8f4438', trimColor: '#e2dac8', roofColor: '#3f444c', roofStyle: 'gable',        windowStyle: 'tudor_brick',   stories: 3.0, interiorPalette: 'dorm' },
          { wallColor: '#9c9588', trimColor: '#dfd8c8', roofColor: '#434952', roofStyle: 'hip',          windowStyle: 'gothic_lancet', stories: 3.5, interiorPalette: 'dorm' },
          { wallColor: '#a65743', trimColor: '#ebe4d6', roofColor: '#3b4048', roofStyle: 'gothic_steep', windowStyle: 'brick_punched', stories: 3.0, interiorPalette: 'dorm' },
          { wallColor: '#7a7265', trimColor: '#e6dfd0', roofColor: '#363b42', roofStyle: 'gable',        windowStyle: 'double_hung',   stories: 2.5, interiorPalette: 'dorm' },
          { wallColor: '#cfc8b8', trimColor: '#f2eee4', roofColor: '#3c4048', roofStyle: 'gable',        windowStyle: 'double_hung',   stories: 2.5, interiorPalette: 'dorm' },
        ];
        return west[hash];
      }
      if (x > 460) {
        // Ag / East Campus: limestone academic halls, greenhouses, barns & mid-century labs
        const east = [
          { wallColor: '#c4baaa', trimColor: '#e8e2d5', roofColor: '#434852', roofStyle: 'hip',          windowStyle: 'classical_tall',    stories: 3.5 },
          { wallColor: '#8f3a2e', trimColor: '#f2eee6', roofColor: '#3e4249', roofStyle: 'gable',        windowStyle: 'barn_timber',       stories: 2.0 },
          { wallColor: '#c8d6e2', trimColor: '#f0f5f8', roofColor: '#6f8ea8', roofStyle: 'gable',        windowStyle: 'greenhouse_glass',  stories: 1.5 },
          { wallColor: '#b5b8ba', trimColor: '#d6dce0', roofColor: '#333840', roofStyle: 'flat_parapet', windowStyle: 'midcentury_ribbon', stories: 3.5 },
          { wallColor: '#9b4a3c', trimColor: '#e3dcd0', roofColor: '#40454d', roofStyle: 'hip',          windowStyle: 'brick_punched',     stories: 3.0 },
          { wallColor: '#d4d8dc', trimColor: '#2d333b', roofColor: '#2e333b', roofStyle: 'flat_parapet', windowStyle: 'modern_curtain',    stories: 4.0 },
        ];
        return east[hash];
      }

      const defaults = {
        stone:    { wallColor: '#8d897f', trimColor: '#cfc9bc', roofColor: '#454a52', roofStyle: 'mansard',      windowStyle: 'roman_arched',      stories: 3.5 },
        brick:    { wallColor: '#984438', trimColor: '#dfd8c8', roofColor: '#3f444c', roofStyle: 'hip',          windowStyle: 'brick_punched',     stories: 3.5 },
        modern:   { wallColor: '#b7c2cd', trimColor: '#2d333b', roofColor: '#2c3138', roofStyle: 'flat_parapet', windowStyle: 'modern_curtain',    stories: 4 },
        dorm:     { wallColor: '#9f5746', trimColor: '#e4dfd2', roofColor: '#43474f', roofStyle: 'gable',        windowStyle: 'tudor_brick',       stories: 3, interiorPalette: 'dorm' },
        academic: { wallColor: '#b8ae9e', trimColor: '#e0d9ca', roofColor: '#41464f', roofStyle: 'hip',          windowStyle: 'classical_tall',    stories: 3.5 },
        athletic: { wallColor: '#84888f', trimColor: '#d8d5ce', roofColor: '#30343b', roofStyle: 'flat_parapet', windowStyle: 'midcentury_ribbon', stories: 3 },
        landmark: { wallColor: '#a89f91', trimColor: '#dcd6c8', roofColor: '#484d57', roofStyle: 'hip',          windowStyle: 'roman_arched',      stories: 3.5 },
      };
      return defaults[b.s] || defaults.academic;
    })();
    const meta = this._deriveDefaultFacadeMeta(chosen.windowStyle, chosen.roofStyle, b.s || '');
    const resolvedPalette = chosen.interiorPalette || meta.interiorPalette;
    let nightOccupancy = chosen.nightOccupancy;
    if (!Number.isFinite(nightOccupancy)) {
      const occSeed = hashBuildingSeed(x, z, `occ:${b.s || ''}`);
      let occBuckets;
      if (z > 460) {
        occBuckets = chosen.hasDisplayWindows ? [0.65, 0.70, 0.75, 0.80] : [0.60, 0.65, 0.70, 0.75];
      } else if (z < -420 || x < -210) {
        occBuckets = [0.55, 0.60, 0.65, 0.70];
      } else if (x > 460) {
        if (resolvedPalette === 'lab') occBuckets = [0.45, 0.50, 0.55];
        else if (resolvedPalette === 'historic') occBuckets = [0.30, 0.35, 0.40];
        else occBuckets = [0.35, 0.40, 0.45];
      } else if (resolvedPalette === 'dorm') {
        occBuckets = [0.60, 0.65, 0.70];
      } else if (resolvedPalette === 'lab') {
        occBuckets = [0.50, 0.55, 0.60];
      } else if (resolvedPalette === 'historic') {
        occBuckets = [0.35, 0.40, 0.45];
      } else {
        occBuckets = [0.35, 0.40, 0.45, 0.50];
      }
      nightOccupancy = occBuckets[occSeed % occBuckets.length];
    }
    return {
      ...chosen,
      weathering: chosen.weathering ?? meta.weathering,
      interiorPalette: resolvedPalette,
      nightOccupancy,
    };
  }

  _getDetailMats() {
    if (!this._detailMats) {
      const solarTex = createSolarPanelTexture();
      this._detailMats = {
        stepStone: new THREE.MeshLambertMaterial({ color: '#8f908a' }),
        railMetal: new THREE.MeshStandardMaterial({ color: '#3b4048', roughness: 0.35, metalness: 0.78 }),
        bikeSteel: new THREE.MeshStandardMaterial({ color: '#aeb5bd', roughness: 0.3, metalness: 0.82 }),
        doorFrame: new THREE.MeshLambertMaterial({ color: '#272a30' }),
        doorGlass: new THREE.MeshStandardMaterial({
          color: '#5c82a6',
          emissive: new THREE.Color('#ffb85c'),
          emissiveIntensity: 0,
          roughness: 0.18,
          metalness: 0.35,
        }),
        sconceGlow: new THREE.MeshStandardMaterial({
          color: '#e8dcc4',
          emissive: new THREE.Color('#ffbe66'),
          emissiveIntensity: 0,
          roughness: 0.35,
        }),
        binDark: new THREE.MeshLambertMaterial({ color: '#1b1d22' }),
        binBlue: new THREE.MeshLambertMaterial({ color: '#1f5ea8' }),
        hedge: new THREE.MeshLambertMaterial({ color: '#2f5c30' }),
        hvac: new THREE.MeshStandardMaterial({ color: '#889098', roughness: 0.62, metalness: 0.35 }),
        hvacLow: new THREE.MeshStandardMaterial({ color: '#929aa2', roughness: 0.56, metalness: 0.40 }),
        hvacHigh: new THREE.MeshStandardMaterial({ color: '#7e868e', roughness: 0.68, metalness: 0.30 }),
        plaqueBronze: new THREE.MeshStandardMaterial({ color: '#2d2620', roughness: 0.44, metalness: 0.52 }),
        roofFlash: new THREE.MeshStandardMaterial({ color: '#3b3d3a', roughness: 0.42, metalness: 0.64, side: THREE.DoubleSide }),
        chimneyBrick: new THREE.MeshStandardMaterial({ color: '#8e4638', roughness: 0.90, metalness: 0.03 }),
        chimneyCrown: new THREE.MeshStandardMaterial({ color: '#d6d0c2', roughness: 0.78, metalness: 0.04 }),
        flueClay: new THREE.MeshStandardMaterial({ color: '#8c4a36', roughness: 0.86, metalness: 0.04 }),
        louverDark: new THREE.MeshStandardMaterial({ color: '#22262c', roughness: 0.72, metalness: 0.25 }),
        skylightGlass: new THREE.MeshStandardMaterial({
          color: '#6b94b8',
          emissive: new THREE.Color('#ffbe66'),
          emissiveIntensity: 0,
          roughness: 0.16,
          metalness: 0.42,
        }),
        solarPanel: new THREE.MeshStandardMaterial({
          map: solarTex.map,
          bumpMap: solarTex.bumpMap,
          bumpScale: 0.02,
          roughness: 0.18,
          metalness: 0.65,
        }),
        vestibuleInterior: new THREE.MeshStandardMaterial({
          color: '#d8c29a',
          emissive: new THREE.Color('#ffbe66'),
          emissiveIntensity: 0.10,
          roughness: 0.85,
        }),
        thresholdGlow: new THREE.MeshStandardMaterial({
          color: '#f5e2ba',
          emissive: new THREE.Color('#ffbe66'),
          emissiveIntensity: 0.06,
          roughness: 0.42,
          metalness: 0.04,
        }),
        doorBrass: new THREE.MeshStandardMaterial({ color: '#b8944f', roughness: 0.30, metalness: 0.82 }),
        dormerGlassLit: new THREE.MeshStandardMaterial({
          color: '#3c5368',
          emissive: new THREE.Color('#ffb354'),
          emissiveIntensity: 0,
          roughness: 0.18,
          metalness: 0.32,
        }),
        dormerGlassDim: new THREE.MeshStandardMaterial({
          color: '#34485c',
          emissive: new THREE.Color('#e89c48'),
          emissiveIntensity: 0,
          roughness: 0.20,
          metalness: 0.32,
        }),
        dormerGlassDark: new THREE.MeshStandardMaterial({
          color: '#263646',
          emissive: new THREE.Color('#000000'),
          emissiveIntensity: 0,
          roughness: 0.22,
          metalness: 0.34,
        }),
      };
      for (const dk of ['dormerGlassLit', 'dormerGlassDim', 'dormerGlassDark']) {
        this._detailMats[dk].userData.keepPBR = true;
        this._detailMats[dk].userData.noBake = true;
      }
      this._patchRoofFlashMaterial(this._detailMats.roofFlash);
      this._patchFoyerGlass(this._detailMats.doorGlass);
      this._patchRoofMechWeathering(this._detailMats.hvac, 0.55);
      this._patchRoofMechWeathering(this._detailMats.hvacLow, 0.25);
      this._patchRoofMechWeathering(this._detailMats.hvacHigh, 0.82);
      this._patchSkylightGrime(this._detailMats.skylightGlass);
      this._patchChimneyWeather(this._detailMats.chimneyBrick, false);
      this._patchChimneyWeather(this._detailMats.chimneyCrown, true);
    }
    return this._detailMats;
  }

  _buildBuildings() {
    const dm = this._getDetailMats();
    const plinthTex = createPlinthTexture();
    const plinthMat = new THREE.MeshStandardMaterial({
      map: plinthTex.map,
      bumpMap: plinthTex.bumpMap,
      bumpScale: 0.13,
      roughness: 0.92,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    plinthMat.userData.keepPBR = true;
    plinthMat.userData.keepShaderHook = true;
    this._patchPlinthAo(plinthMat);
    this._plinthMat = plinthMat;
    const quoinInstances = [];
    const _qX = new THREE.Vector3();
    const _qY = new THREE.Vector3();
    const _qZ = new THREE.Vector3();
    const _qPos = new THREE.Vector3();
    const roofMatCache = new Map();
    const trimMatCache = new Map();
    const roofTextures = {
      slate: createRoofTexture('slate'),
      terracotta: createRoofTexture('terracotta'),
      metal: createRoofTexture('metal'),
      copper: createRoofTexture('copper'),
      flat: createRoofTexture('flat'),
    };
    this._roofTextures = roofTextures;

    const isCopperHex = (hex) => {
      if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex)) return false;
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return g > r + 10 && g >= b - 8;
    };

    const isTerracottaHex = (hex) => {
      if (typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex)) return false;
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return r > g + 16 && r > b + 22;
    };

    const getRoofMat = (hex, roofStyle = 'hip', roofMaterial = '') => {
      let kind;
      if (roofMaterial === 'terracotta' || roofMaterial === 'metal' || roofMaterial === 'copper' || roofMaterial === 'slate' || roofMaterial === 'flat') {
        kind = roofMaterial;
      } else if (isCopperHex(hex)) {
        kind = 'copper';
      } else if (roofStyle === 'barrel' || roofStyle === 'modern_cantilever') {
        kind = 'metal';
      } else if (roofStyle === 'flat_parapet') {
        kind = 'flat';
      } else if (isTerracottaHex(hex)) {
        kind = 'terracotta';
      } else {
        kind = 'slate';
      }
      const key = `${hex}|${kind}`;
      if (!roofMatCache.has(key)) {
        const nScale = kind === 'terracotta' ? 0.92 : (kind === 'slate' ? 0.85 : (kind === 'copper' ? 0.78 : (kind === 'metal' ? 0.78 : 0.55)));
        const metalness = kind === 'metal' ? 0.58 : (kind === 'copper' ? 0.48 : (kind === 'slate' ? 0.14 : (kind === 'terracotta' ? 0.08 : 0.04)));
        const roofM = new THREE.MeshStandardMaterial({
          color: hex,
          map: roofTextures[kind].map,
          normalMap: roofTextures[kind].normalMap,
          normalScale: new THREE.Vector2(nScale, nScale),
          roughnessMap: roofTextures[kind].roughnessMap,
          roughness: 1.0,
          metalness,
          side: THREE.DoubleSide,
          polygonOffset: kind === 'flat',
          polygonOffsetFactor: kind === 'flat' ? -0.5 : 0,
          polygonOffsetUnits: kind === 'flat' ? -0.5 : 0,
        });
        this._patchRoofWeather(roofM, kind);
        roofMatCache.set(key, roofM);
      }
      return roofMatCache.get(key);
    };
    const getTrimMat = (hex) => {
      if (!trimMatCache.has(hex)) {
        const trimM = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.72, metalness: 0.06 });
        this._patchTrimWeather(trimM);
        trimMatCache.set(hex, trimM);
      }
      return trimMatCache.get(hex);
    };

    const resolvePlinthStoneScalar = (specObj, winStyle, wallHex, slopeDropVal, seed) => {
      const jitter = (((seed >>> 8) & 0xff) / 255 - 0.5) * 0.06;
      const explicit = typeof specObj.plinthStone === 'string' ? specObj.plinthStone.toLowerCase() : '';
      if (explicit === 'sandstone') return Math.max(0.05, Math.min(0.28, 0.15 + jitter));
      if (explicit === 'limestone') return Math.max(0.38, Math.min(0.62, 0.50 + jitter));
      if (explicit === 'bluestone') return Math.max(0.72, Math.min(0.95, 0.85 + jitter));
      if (winStyle === 'gothic_lancet' || slopeDropVal >= 3.4) {
        return Math.max(0.72, Math.min(0.95, 0.85 + jitter));
      }
      let isRedBrick = false;
      if (typeof wallHex === 'string' && /^#[0-9a-f]{6}$/i.test(wallHex)) {
        const wr = parseInt(wallHex.slice(1, 3), 16);
        const wg = parseInt(wallHex.slice(3, 5), 16);
        const wb = parseInt(wallHex.slice(5, 7), 16);
        isRedBrick = wr > wg + 22 && wr > wb + 28;
      }
      if (
        isRedBrick ||
        winStyle === 'roman_arched' ||
        winStyle === 'tudor_brick' ||
        winStyle === 'brick_punched' ||
        winStyle === 'double_hung'
      ) {
        return Math.max(0.05, Math.min(0.28, 0.15 + jitter));
      }
      if (
        winStyle === 'classical_tall' ||
        winStyle === 'art_deco_stone' ||
        winStyle === 'modern_curtain' ||
        winStyle === 'modern_panel' ||
        winStyle === 'midcentury_ribbon' ||
        winStyle === 'brutalist_slit'
      ) {
        return Math.max(0.38, Math.min(0.62, 0.50 + jitter));
      }
      return Math.max(0.72, Math.min(0.95, 0.85 + jitter));
    };

    for (const b of this.data.buildings) {
      if (!b.p || b.p.length < 3) continue;
      const nameLower = (b.n || '').toLowerCase();
      if (CUSTOM_HERO_BUILDINGS.some((s) => nameLower.includes(s))) continue;

      const spec = (b.n && this.catalog[b.n]) ? this.catalog[b.n] : this._defaultSpecFor(b);
      const wallColor = spec.wallColor || '#b8ae9e';
      const trimColor = spec.trimColor || '#dfd9cb';
      const roofColor = spec.roofColor || '#444952';
      const roofStyle = spec.roofStyle || 'hip';
      const windowStyle = spec.windowStyle || 'classical_tall';
      const derivedMeta = (spec.weathering === undefined || !spec.interiorPalette)
        ? this._deriveDefaultFacadeMeta(windowStyle, roofStyle, b.s || '')
        : null;
      const weathering = Number.isFinite(spec.weathering) ? spec.weathering : derivedMeta.weathering;
      const roofWeathering = Number.isFinite(spec.roofWeathering) ? spec.roofWeathering : weathering;
      const hvacMat = roofWeathering < 0.4 ? dm.hvacLow : (roofWeathering < 0.7 ? dm.hvac : dm.hvacHigh);
      const interiorPalette = spec.interiorPalette || derivedMeta.interiorPalette;
      const stories = Number(spec.stories) || Math.max(2, b.h / 3.6);
      const wallH = Math.max(5.5, Math.min(48, stories * 3.65));

      let minH = Infinity, maxH = -Infinity;
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const [px, pz] of b.p) {
        const h = this.terrain.getHeight(px, pz);
        if (h < minH) minH = h;
        if (h > maxH) maxH = h;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (pz < minZ) minZ = pz;
        if (pz > maxZ) maxZ = pz;
      }

      const slopeDrop = maxH - minH;
      const sink = Math.max(3.5, slopeDrop + 4.0);
      const baseY = maxH - sink;
      const eaveY = maxH + wallH;

      // 1. Solid Ithaca stone retaining foundation from true ground floor (maxH - 0.45) down to minH - 4m
      //    so hillside/gorge-rim buildings NEVER stretch window textures down into a gorge!
      const shape = new THREE.Shape();
      shape.moveTo(b.p[0][0], -b.p[0][1]);
      for (let i = 1; i < b.p.length; i++) shape.lineTo(b.p[i][0], -b.p[i][1]);
      shape.closePath();

      const bCx = (minX + maxX) * 0.5;
      const bCz = (minZ + maxZ) * 0.5;
      const bSeed = hashBuildingSeed(bCx, bCz, b.n || '');
      const plinthStoneTone = resolvePlinthStoneScalar(spec, windowStyle, wallColor, slopeDrop, bSeed);

      const wallBottom = maxH - 0.45;
      const plinthTop = wallBottom + 0.03;
      const plinthH = Math.max(3.0, plinthTop - baseY);
      const plinthBaseY = plinthTop - plinthH;
      const plinthGeo = new THREE.ExtrudeGeometry(shape, { depth: plinthH, bevelEnabled: false });
      plinthGeo.rotateX(-Math.PI / 2);
      const plinthPos = plinthGeo.attributes.position;
      const plinthAoColors = new Float32Array(plinthPos.count * 3);
      const fallbackTerrainY = Number.isFinite(minH) ? minH : (plinthTop - 0.5);
      for (let vi = 0; vi < plinthPos.count; vi++) {
        const vx = plinthPos.getX(vi);
        const vy = plinthPos.getY(vi);
        const vz = plinthPos.getZ(vi);
        const worldY = plinthBaseY + vy;
        const rawTH = this.terrain.getHeight(vx, vz);
        const localTH = Number.isFinite(rawTH) ? rawTH : fallbackTerrainY;
        const hAbove = worldY - localTH;
        const dBelow = plinthTop - worldY;
        plinthAoColors[vi * 3] = Number.isFinite(hAbove) ? Math.max(-50, Math.min(50, hAbove)) : 1.0;
        plinthAoColors[vi * 3 + 1] = Number.isFinite(dBelow) ? Math.max(-50, Math.min(50, dBelow)) : 1.0;
        plinthAoColors[vi * 3 + 2] = plinthStoneTone;
      }
      plinthGeo.setAttribute('color', new THREE.BufferAttribute(plinthAoColors, 3));
      const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
      plinthMesh.position.y = plinthBaseY;
      plinthMesh.receiveShadow = true;
      this.group.add(plinthMesh);

      // 2. World-space UV architectural walls with era-specific bay spacing (tileW/tileH) so no two styles share a monotonous grid!
      const wallTotalH = eaveY - wallBottom;
      const styleUV = {
        gothic_lancet:     [21.0, 12.2],
        tudor_brick:       [20.0, 11.6],
        roman_arched:      [21.0, 12.4],
        classical_tall:    [21.0, 12.4],
        modern_curtain:    [16.0, 11.6],
        modern_panel:      [18.0, 11.6],
        midcentury_ribbon: [17.0, 11.4],
        brutalist_slit:    [17.0, 13.5],
        brick_punched:     [16.5, 13.6],
        double_hung:       [13.5, 11.2],
        art_deco_stone:    [18.0, 13.5],
        greenhouse_glass:  [12.0, 9.0],
        barn_timber:       [14.0, 10.5],
      }[windowStyle] || [18.0, 12.5];
      const u01 = ((bSeed & 0xffff) / 65535) * 2 - 1;
      const u02 = (((bSeed >>> 16) & 0xffff) / 65535) * 2 - 1;
      const isGlassyFacade = windowStyle === 'modern_curtain' || windowStyle === 'greenhouse_glass';
      const lumAmp = isGlassyFacade ? 0.035 : 0.055;
      const chromaAmp = isGlassyFacade ? 0.018 : 0.03;
      const lumShift = 1.0 + u01 * lumAmp;
      const tintRgb = [
        lumShift + u02 * chromaAmp,
        lumShift + u02 * chromaAmp * 0.15,
        lumShift - u02 * chromaAmp,
      ];
      const uOffset = ((bSeed % 100) / 100) * styleUV[0];
      const mossyPlinth = Boolean(spec.hasIvy) || ((windowStyle === 'gothic_lancet' || windowStyle === 'tudor_brick') && weathering >= 0.70);
      const isCantilever = roofStyle === 'modern_cantilever';
      const isPitchedEave = roofStyle === 'hip' || roofStyle === 'gable' || roofStyle === 'gothic_steep' || roofStyle === 'mansard';
      const eaveAOStrength = isCantilever
        ? 1.22
        : ((roofStyle === 'gothic_steep' || roofStyle === 'mansard')
          ? 1.15
          : (isPitchedEave ? 1.08 : (roofStyle === 'flat_parapet' ? 0.85 : 0.95)));
      const wallGeo = createWallRingGeometry(b.p, wallBottom, wallTotalH, styleUV[0], styleUV[1], { tintRgb, uOffset, weathering, mossyPlinth, eaveAOStrength });
      const accentMode = spec.hasTowerAccent
        ? 'tower'
        : ((spec.hasStairwellGlow || stories >= 3) ? 'stairwell' : 'none');
      const wallMat = this._getFacadeMaterial(wallColor, trimColor, windowStyle, interiorPalette, spec.nightOccupancy, weathering, Boolean(spec.hasDisplayWindows), accentMode);
      const wallMesh = new THREE.Mesh(wallGeo, wallMat);
      wallMesh.castShadow = true;
      wallMesh.receiveShadow = true;
      this.group.add(wallMesh);

      // 3. Cornice / roofline trim slab (wider overhang for modern cantilevers, crisp bevel + dark soffit shadow fascia for pitched/classical eaves)
      if (isPitchedEave) {
        const soffitGeo = new THREE.ExtrudeGeometry(shape, {
          depth: 0.14,
          bevelEnabled: true,
          bevelThickness: 0.04,
          bevelSize: 0.24,
          bevelSegments: 1,
        });
        soffitGeo.rotateX(-Math.PI / 2);
        const soffitMesh = new THREE.Mesh(soffitGeo, dm.louverDark);
        soffitMesh.position.y = eaveY - 0.25;
        this.group.add(soffitMesh);
      }
      const corniceGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.65,
        bevelEnabled: true,
        bevelThickness: 0.15,
        bevelSize: isCantilever ? 0.65 : 0.38,
        bevelSegments: 1,
      });
      corniceGeo.rotateX(-Math.PI / 2);
      const corniceMesh = new THREE.Mesh(corniceGeo, getTrimMat(trimColor));
      corniceMesh.position.y = eaveY - 0.1;
      corniceMesh.castShadow = true;
      this.group.add(corniceMesh);

      // 4. Authentic 3D roofline geometry (top of corniceMesh is at eaveY + 0.70, so roof sits cleanly above it!)
      const span = Math.min(maxX - minX, maxZ - minZ);
      const roofMat = getRoofMat(roofColor, roofStyle, spec.roofMaterial || '');
      const usedPads = [];
      if (roofStyle === 'flat_parapet' || roofStyle === 'modern_cantilever') {
        const capGeo = new THREE.ShapeGeometry(shape);
        capGeo.rotateX(-Math.PI / 2);
        // Normalize world-space UVs so flat membrane texture tiles cleanly
        const capPos = capGeo.attributes.position;
        const capUv = capGeo.attributes.uv;
        for (let vi = 0; vi < capPos.count; vi++) {
          capUv.setXY(vi, capPos.getX(vi) / 14, capPos.getZ(vi) / 14);
        }
        const capMesh = new THREE.Mesh(capGeo, roofMat);
        capMesh.position.y = eaveY + 0.76;
        capMesh.receiveShadow = true;
        this.group.add(capMesh);

        // Crisp raised perimeter parapet coping wall + overhanging stone coping cap on flat_parapet buildings
        if (roofStyle === 'flat_parapet') {
          const trimM = getTrimMat(trimColor);
          const parapetGeo = createWallRingGeometry(b.p, eaveY + 0.70, 0.55, 16, 4, { enableAO: false });
          const parapetMesh = new THREE.Mesh(parapetGeo, trimM);
          parapetMesh.castShadow = true;
          this.group.add(parapetMesh);

          // Overhanging stone coping cap sitting cleanly atop the parapet ring at eaveY + 1.32
          let pArea = 0;
          for (let pi = 0; pi < b.p.length; pi++) {
            const [ax, az] = b.p[pi];
            const [bx, bz] = b.p[(pi + 1) % b.p.length];
            pArea += (ax * bz - bx * az);
          }
          const pFlip = pArea < 0;
          for (let pi = 0; pi < b.p.length; pi++) {
            const p0 = b.p[pi];
            const p1 = b.p[(pi + 1) % b.p.length];
            const [x0, z0] = pFlip ? p1 : p0;
            const [x1, z1] = pFlip ? p0 : p1;
            const edx = x1 - x0;
            const edz = z1 - z0;
            const elen = Math.hypot(edx, edz);
            if (elen < 0.4) continue;
            const enx = edz / elen;
            const enz = -edx / elen;
            // Crisp counter-flashing shadow reveal strip beneath stone coping cap (reuses dm.louverDark)
            const copingReveal = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.055, Math.max(0.2, elen - 0.10)), dm.louverDark);
            copingReveal.position.set((x0 + x1) * 0.5 + enx * 0.03, eaveY + 1.215 + (pi % 2) * 0.004, (z0 + z1) * 0.5 + enz * 0.03);
            copingReveal.rotation.y = Math.atan2(edx, edz);
            this.group.add(copingReveal);

            const coping = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.16, Math.max(0.2, elen - 0.08)), trimM);
            coping.position.set((x0 + x1) * 0.5 + enx * 0.04, eaveY + 1.32 + (pi % 2) * 0.004, (z0 + z1) * 0.5 + enz * 0.04);
            coping.rotation.y = Math.atan2(edx, edz);
            coping.castShadow = true;
            coping.receiveShadow = true;
            this.group.add(coping);

            // Metallic perimeter cap flashing lip along parapet coping (reuses dm.roofFlash for zero extra draw calls)
            const flashStrip = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.045, Math.max(0.2, elen - 0.06)), dm.roofFlash);
            flashStrip.position.set((x0 + x1) * 0.5 + enx * 0.04, eaveY + 1.422 + (pi % 2) * 0.004, (z0 + z1) * 0.5 + enz * 0.04);
            flashStrip.rotation.y = Math.atan2(edx, edz);
            this.group.add(flashStrip);

            // Recessed metallic rainwater scupper accent on longer parapet walls
            if (elen >= 12.0 && (pi % 2 === 0)) {
              const scup = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.42), dm.louverDark);
              scup.position.set((x0 + x1) * 0.5 + enx * 0.09, eaveY + 0.96, (z0 + z1) * 0.5 + enz * 0.09);
              scup.rotation.y = Math.atan2(edx, edz);
              this.group.add(scup);
              const scupLip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.48), dm.roofFlash);
              scupLip.position.set((x0 + x1) * 0.5 + enx * 0.14, eaveY + 0.85, (z0 + z1) * 0.5 + enz * 0.14);
              scupLip.rotation.y = Math.atan2(edx, edz);
              this.group.add(scupLip);
            }
          }

          // Raised limestone corner pier blocks + overhanging cap pads at major parapet corners
          let cornerPierCount = 0;
          for (let pi = 0; pi < b.p.length && cornerPierCount < 12; pi++) {
            const prev = b.p[(pi - 1 + b.p.length) % b.p.length];
            const curr = b.p[pi];
            const next = b.p[(pi + 1) % b.p.length];
            const lenPrev = Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
            const lenNext = Math.hypot(next[0] - curr[0], next[1] - curr[1]);
            if (lenPrev < 4.0 || lenNext < 4.0) continue;
            const pier = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.30, 0.78), trimM);
            pier.position.set(curr[0], eaveY + 1.44, curr[1]);
            pier.castShadow = true;
            pier.receiveShadow = true;
            this.group.add(pier);
            const pierCap = new THREE.Mesh(new THREE.BoxGeometry(0.90, 0.10, 0.90), trimM);
            pierCap.position.set(curr[0], eaveY + 1.64, curr[1]);
            pierCap.castShadow = true;
            pierCap.receiveShadow = true;
            this.group.add(pierCap);
            cornerPierCount++;
          }
        }

        // Crisp dark metal perimeter drip-edge fascia flashing on modern_cantilever eaves
        if (roofStyle === 'modern_cantilever') {
          const dripGeo = createWallRingGeometry(b.p, eaveY + 0.66, 0.16, 16, 4, { enableAO: false });
          const dripMesh = new THREE.Mesh(dripGeo, dm.roofFlash);
          dripMesh.castShadow = true;
          this.group.add(dripMesh);
        }

        // Rooftop architectural penthouse & silhouettes on larger flat buildings (strictly inside polygon; skip Bowers CIS, Weill, Klarman & Physical Sciences)
        const hasBespokeCrown = nameLower.includes('computing and information science')
          || nameLower.includes('weill hall')
          || nameLower.includes('klarman')
          || nameLower.includes('physical sciences');
        const isGarage = nameLower.includes('garage');
        if (span >= 14 && !hasBespokeCrown) {
          const roofDeckY = eaveY + 0.76;
          const pickOpenPad = (hx, hz, minSep = 7.5) => {
            const cands = findInteriorRoofPoints(b.p, hx, hz, 4, minSep);
            const padR = Math.hypot(hx, hz);
            for (const [cx, cz] of cands) {
              let ok = true;
              for (const u of usedPads) {
                const need = padR + u.r + 1.0;
                const dx = cx - u.x;
                const dz = cz - u.z;
                if (dx * dx + dz * dz < need * need) {
                  ok = false;
                  break;
                }
              }
              if (ok) return [cx, cz];
            }
            return null;
          };

          const pentW = Math.min(14, (maxX - minX) * 0.35);
          const pentD = Math.min(12, (maxZ - minZ) * 0.35);
          const pentPt = span > 16 ? findInteriorRoofPoint(b.p, pentW * 0.5 + 0.8, pentD * 0.5 + 0.8) : null;
          if (pentPt) {
            const px = pentPt[0];
            const pz = pentPt[1];
            usedPads.push({ x: px, z: pz, r: Math.hypot(pentW * 0.5, pentD * 0.5) + 1.0 });
            const pent = new THREE.Mesh(
              new THREE.BoxGeometry(pentW, 2.8, pentD),
              getTrimMat(trimColor)
            );
            pent.position.set(px, eaveY + 2.1, pz);
            pent.castShadow = true;
            this.group.add(pent);

            // Overhanging dark metal roof flashing cap
            const pentCap = new THREE.Mesh(
              new THREE.BoxGeometry(pentW + 0.36, 0.22, pentD + 0.36),
              dm.roofFlash
            );
            pentCap.position.set(px, eaveY + 3.58, pz);
            pentCap.castShadow = true;
            this.group.add(pentCap);

            // Recessed horizontal intake louver grilles on opposing faces
            const louverW = Math.max(1.8, pentW * 0.68);
            const louverD = Math.max(1.6, pentD * 0.68);
            for (const sz of [-1, 1]) {
              for (const lyOff of [-0.32, 0.08, 0.48]) {
                const strip = new THREE.Mesh(new THREE.BoxGeometry(louverW, 0.16, 0.08), dm.louverDark);
                strip.position.set(px, eaveY + 2.1 + lyOff, pz + sz * (pentD * 0.5 + 0.02));
                this.group.add(strip);
              }
            }
            for (const sx of [-1, 1]) {
              for (const lyOff of [-0.32, 0.08, 0.48]) {
                const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, louverD), dm.louverDark);
                strip.position.set(px + sx * (pentW * 0.5 + 0.02), eaveY + 2.1 + lyOff, pz);
                this.group.add(strip);
              }
            }

            // Slender cylindrical exhaust stacks with weather caps atop penthouse
            const stackOffsets = pentW >= 8 ? [-pentW * 0.22, pentW * 0.22] : [0];
            for (const sox of stackOffsets) {
              const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.35, 8), dm.roofFlash);
              stack.position.set(px + sox, eaveY + 4.35, pz);
              stack.castShadow = true;
              this.group.add(stack);
              const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.24, 8), dm.roofFlash);
              cap.position.set(px + sox, eaveY + 5.12, pz);
              this.group.add(cap);
            }

            // Upgraded slatted acoustic equipment screen, cooling-tower shrouds & ductwork trunk on larger roofs (span > 20)
            if (span > 20) {
              const scrW = pentW + 1.4;
              const scrD = pentD + 1.4;
              if (isBoxInPolygon(b.p, px, pz, scrW * 0.5 + 0.3, scrD * 0.5 + 0.3)) {
                for (const slatY of [roofDeckY + 0.75, roofDeckY + 1.45, roofDeckY + 2.15]) {
                  const sN = new THREE.Mesh(new THREE.BoxGeometry(scrW - 0.20, 0.18, 0.12), dm.roofFlash);
                  sN.position.set(px, slatY, pz - scrD * 0.5);
                  this.group.add(sN);
                  const sS = new THREE.Mesh(new THREE.BoxGeometry(scrW - 0.20, 0.18, 0.12), dm.roofFlash);
                  sS.position.set(px, slatY, pz + scrD * 0.5);
                  this.group.add(sS);
                  const sW = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, scrD - 0.20), dm.roofFlash);
                  sW.position.set(px - scrW * 0.5, slatY, pz);
                  this.group.add(sW);
                  const sE = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18, scrD - 0.20), dm.roofFlash);
                  sE.position.set(px + scrW * 0.5, slatY, pz);
                  this.group.add(sE);
                }
                for (const cxOff of [-scrW * 0.5, scrW * 0.5]) {
                  for (const czOff of [-scrD * 0.5, scrD * 0.5]) {
                    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.55, 0.18), dm.louverDark);
                    post.position.set(px + cxOff, roofDeckY + 1.28, pz + czOff);
                    this.group.add(post);
                  }
                }
              }

              // 1-2 low-poly 8-sided cylindrical cooling-tower fan shrouds with recessed dark fan wells
              const fanCount = pentW >= 9.5 ? 2 : 1;
              for (let fi = 0; fi < fanCount; fi++) {
                const fx = fanCount === 2 ? px + (fi === 0 ? -pentW * 0.24 : pentW * 0.24) : px;
                const fz = pz + (pentD >= 7 ? pentD * 0.22 : 0);
                const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.98, 0.85, 8), hvacMat);
                shroud.position.set(fx, eaveY + 4.1, fz);
                shroud.castShadow = true;
                this.group.add(shroud);
                const well = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.12, 8), dm.louverDark);
                well.position.set(fx, eaveY + 4.5, fz);
                this.group.add(well);
              }

              // Horizontal galvanized ductwork trunk bridging off penthouse along interior deck
              const ductLen = 4.2;
              const ductX = px + pentW * 0.5 + ductLen * 0.5;
              if (isBoxInPolygon(b.p, ductX, pz, ductLen * 0.5 + 0.4, 0.9)) {
                const duct = new THREE.Mesh(new THREE.BoxGeometry(ductLen, 0.68, 0.82), hvacMat);
                duct.position.set(ductX, roofDeckY + 0.62, pz);
                duct.castShadow = true;
                this.group.add(duct);
                const riser = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.84, 0.76), hvacMat);
                riser.position.set(px + pentW * 0.5 + ductLen - 0.37, roofDeckY + 0.42, pz);
                this.group.add(riser);
              }
            }
          }

          // Architectural clerestory skylight monitor on secondary non-overlapping roof pad (span >= 18 or catalog hasSkylight, skip garages)
          if ((span >= 18 || spec.hasSkylight) && !isGarage) {
            const skyW = Math.min(8.8, Math.max(5.2, span * 0.24));
            const skyD = Math.min(5.6, Math.max(3.8, span * 0.17));
            const skyPt = pickOpenPad(skyW * 0.5 + 0.7, skyD * 0.5 + 0.7, 8.0);
            if (skyPt) {
              const [sx, sz] = skyPt;
              usedPads.push({ x: sx, z: sz, r: Math.hypot(skyW * 0.5, skyD * 0.5) + 0.8 });
              // Raised perimeter curb
              const curb = new THREE.Mesh(new THREE.BoxGeometry(skyW + 0.4, 0.55, skyD + 0.4), getTrimMat(trimColor));
              curb.position.set(sx, roofDeckY + 0.27, sz);
              curb.castShadow = true;
              this.group.add(curb);

              if (bSeed % 2 === 0) {
                // Pitched ridge-glass atrium skylight with anodized-metal framing mullions, purlins & eave rails
                const rise = 1.45;
                const slopeLen = Math.hypot(skyD * 0.5, rise);
                const slopeAng = Math.atan2(rise, skyD * 0.5);
                for (const side of [-1, 1]) {
                  const pane = new THREE.Mesh(new THREE.BoxGeometry(skyW, 0.1, slopeLen), dm.skylightGlass);
                  pane.position.set(sx, roofDeckY + 0.55 + rise * 0.5, sz + side * skyD * 0.25);
                  pane.rotation.x = side * slopeAng;
                  this.group.add(pane);
                  // Mid-slope horizontal anodized purlin transom + eave cap rail
                  const purlin = new THREE.Mesh(new THREE.BoxGeometry(skyW + 0.14, 0.12, 0.11), dm.railMetal);
                  purlin.position.set(sx, roofDeckY + 0.55 + rise * 0.5 + 0.04, sz + side * skyD * 0.25);
                  purlin.rotation.x = side * slopeAng;
                  this.group.add(purlin);
                  const eaveRail = new THREE.Mesh(new THREE.BoxGeometry(skyW + 0.16, 0.12, 0.13), dm.railMetal);
                  eaveRail.position.set(sx, roofDeckY + 0.58, sz + side * (skyD * 0.5 + 0.02));
                  this.group.add(eaveRail);
                }
                const ridge = new THREE.Mesh(new THREE.BoxGeometry(skyW + 0.2, 0.18, 0.2), dm.roofFlash);
                ridge.position.set(sx, roofDeckY + 0.55 + rise + 0.04, sz);
                this.group.add(ridge);
                for (let mi = -1; mi <= 1; mi++) {
                  const mx = sx + mi * (skyW * 0.34);
                  for (const side of [-1, 1]) {
                    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.15, slopeLen + 0.08), dm.roofFlash);
                    rib.position.set(mx, roofDeckY + 0.55 + rise * 0.5 + 0.03, sz + side * skyD * 0.25);
                    rib.rotation.x = side * slopeAng;
                    this.group.add(rib);
                  }
                }
                // End-gable perimeter framing mullions
                for (const endSide of [-1, 1]) {
                  const ex = sx + endSide * (skyW * 0.5);
                  for (const side of [-1, 1]) {
                    const endRib = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.15, slopeLen + 0.08), dm.roofFlash);
                    endRib.position.set(ex, roofDeckY + 0.55 + rise * 0.5 + 0.03, sz + side * skyD * 0.25);
                    endRib.rotation.x = side * slopeAng;
                    this.group.add(endRib);
                  }
                }
              } else {
                // 3-bay sawtooth north-facing clerestory monitor with anodized vertical glazing bars
                const bays = 3;
                const bayD = skyD / bays;
                for (let bi = 0; bi < bays; bi++) {
                  const bz = sz - skyD * 0.5 + (bi + 0.5) * bayD;
                  const glassFace = new THREE.Mesh(new THREE.BoxGeometry(skyW - 0.1, 1.2, 0.1), dm.skylightGlass);
                  glassFace.position.set(sx, roofDeckY + 1.15, bz - bayD * 0.45);
                  this.group.add(glassFace);
                  for (let mi = -1; mi <= 1; mi++) {
                    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.24, 0.14), dm.railMetal);
                    bar.position.set(sx + mi * (skyW * 0.32), roofDeckY + 1.15, bz - bayD * 0.45);
                    this.group.add(bar);
                  }
                  const slopeBackLen = Math.hypot(bayD * 0.92, 1.2);
                  const slopeBack = new THREE.Mesh(new THREE.BoxGeometry(skyW + 0.1, 0.14, slopeBackLen), dm.roofFlash);
                  slopeBack.position.set(sx, roofDeckY + 1.15, bz + bayD * 0.02);
                  slopeBack.rotation.x = Math.atan2(1.2, bayD * 0.92);
                  slopeBack.castShadow = true;
                  this.group.add(slopeBack);
                }
              }
            }
          }

          // Compact roof-access stair/elevator bulkhead on large flat roofs (span >= 22)
          if (span >= 22) {
            const bhPt = pickOpenPad(2.4, 2.9, 7.0);
            if (bhPt) {
              const [bx, bz] = bhPt;
              usedPads.push({ x: bx, z: bz, r: 3.4 });
              const bh = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.8, 4.4), getTrimMat(trimColor));
              bh.position.set(bx, roofDeckY + 1.4, bz);
              bh.castShadow = true;
              this.group.add(bh);
              const bhCap = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.2, 4.7), dm.roofFlash);
              bhCap.position.set(bx, roofDeckY + 2.88, bz);
              this.group.add(bhCap);
              const bhDoor = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.1, 0.12), dm.louverDark);
              bhDoor.position.set(bx, roofDeckY + 1.05, bz + 2.22);
              this.group.add(bhDoor);
              const bhHood = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.65), dm.roofFlash);
              bhHood.position.set(bx, roofDeckY + 2.24, bz + 2.48);
              this.group.add(bhHood);
              const hatch = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.28, 1.2), hvacMat);
              hatch.position.set(bx, roofDeckY + 3.1, bz - 0.6);
              this.group.add(hatch);
            }
          }

          // South-facing multi-row framed PV solar racks on modern/midcentury flat roofs (100% polygon-contained)
          const isModernSolar = !isGarage && (
            !!spec.hasSolar ||
            ((windowStyle === 'modern_curtain' || windowStyle === 'modern_panel' || windowStyle === 'midcentury_ribbon') && (bSeed % 2 === 0))
          );
          if (isModernSolar) {
            const arrayCount = span >= 34 ? 2 : 1;
            const rowCount = span >= 26 ? 3 : 2;
            const panelW = span >= 22 ? 6.2 : 4.8;
            const rowSpacing = 2.05;
            const halfW = panelW * 0.5;
            const halfD = ((rowCount - 1) * rowSpacing + 1.65) * 0.5;
            for (let ai = 0; ai < arrayCount; ai++) {
              const solPt = pickOpenPad(halfW + 1.2, halfD + 1.2, 6.5);
              if (!solPt) break;
              const [rx, rz] = solPt;
              if (!isBoxInPolygon(b.p, rx, rz, halfW + 1.2, halfD + 1.2)) continue;
              usedPads.push({ x: rx, z: rz, r: Math.hypot(halfW, halfD) + 1.0 });
              const rowStart = -((rowCount - 1) * rowSpacing) * 0.5;
              for (let ri = 0; ri < rowCount; ri++) {
                const rowZ = rowStart + ri * rowSpacing;
                // Anodized aluminum perimeter rack frame + textured monocrystalline PV panel tilted south (+Z)
                const frame = new THREE.Mesh(new THREE.BoxGeometry(panelW + 0.14, 0.06, 1.72), dm.bikeSteel);
                frame.position.set(rx, roofDeckY + 0.70, rz + rowZ);
                frame.rotation.x = 0.34;
                this.group.add(frame);
                const panel = new THREE.Mesh(new THREE.BoxGeometry(panelW, 0.08, 1.62), dm.solarPanel);
                panel.position.set(rx, roofDeckY + 0.74, rz + rowZ);
                panel.rotation.x = 0.34;
                panel.castShadow = true;
                this.group.add(panel);
                const legSpan = panelW * 0.38;
                for (const legX of [-legSpan, 0, legSpan]) {
                  const strut = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.74, 0.09), dm.railMetal);
                  strut.position.set(rx + legX, roofDeckY + 0.37, rz + rowZ - 0.44);
                  this.group.add(strut);
                  const ballast = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.52), dm.stepStone);
                  ballast.position.set(rx + legX, roofDeckY + 0.07, rz + rowZ - 0.38);
                  this.group.add(ballast);
                }
              }
            }
          }

          // Compact curb-mounted dome skylights on flat roofs (span >= 14, strictly inside non-convex polygon with >= 1.2m inset)
          if (!isGarage) {
            const domeCount = span >= 26 ? 2 : 1;
            const domeHalf = 1.0;
            for (let di = 0; di < domeCount; di++) {
              const domePt = pickOpenPad(domeHalf + 1.2, domeHalf + 1.2, 5.2);
              if (!domePt) break;
              const [dx, dz] = domePt;
              if (!isBoxInPolygon(b.p, dx, dz, domeHalf + 1.2, domeHalf + 1.2)) continue;
              usedPads.push({ x: dx, z: dz, r: 1.9 });
              const dCurb = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.38, 1.96), dm.roofFlash);
              dCurb.position.set(dx, roofDeckY + 0.19, dz);
              dCurb.castShadow = true;
              this.group.add(dCurb);
              const dFrame = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.08, 2.08), dm.bikeSteel);
              dFrame.position.set(dx, roofDeckY + 0.40, dz);
              this.group.add(dFrame);
              const dome = new THREE.Mesh(
                new THREE.SphereGeometry(0.90, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.48),
                dm.skylightGlass
              );
              dome.scale.set(1.0, 0.52, 1.0);
              dome.position.set(dx, roofDeckY + 0.42, dz);
              this.group.add(dome);
            }

            // Compact cylindrical mushroom & goose-neck exhaust vents (strictly inside polygon with >= 1.2m inset)
            const ventCount = span >= 24 ? 3 : 2;
            const ventHalf = 0.6;
            for (let vi = 0; vi < ventCount; vi++) {
              const vPt = pickOpenPad(ventHalf + 1.2, ventHalf + 1.2, 4.0);
              if (!vPt) break;
              const [vx, vz] = vPt;
              if (!isBoxInPolygon(b.p, vx, vz, ventHalf + 1.2, ventHalf + 1.2)) continue;
              usedPads.push({ x: vx, z: vz, r: 1.35 });
              const vCurb = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.28, 0.84), dm.roofFlash);
              vCurb.position.set(vx, roofDeckY + 0.14, vz);
              this.group.add(vCurb);
              if ((bSeed + vi) % 2 === 0) {
                // Spun-aluminum mushroom exhaust fan
                const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.30, 0.44, 8), hvacMat);
                stem.position.set(vx, roofDeckY + 0.48, vz);
                this.group.add(stem);
                const cap = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.26, 10), dm.bikeSteel);
                cap.position.set(vx, roofDeckY + 0.78, vz);
                cap.castShadow = true;
                this.group.add(cap);
              } else {
                // Cylindrical goose-neck exhaust vent with louvered hood
                const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 0.78, 8), hvacMat);
                riser.position.set(vx, roofDeckY + 0.64, vz);
                this.group.add(riser);
                const hood = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.66), hvacMat);
                hood.position.set(vx, roofDeckY + 1.02, vz + 0.16);
                hood.castShadow = true;
                this.group.add(hood);
                const grille = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.06), dm.louverDark);
                grille.position.set(vx, roofDeckY + 1.00, vz + 0.49);
                this.group.add(grille);
              }
            }
          }
        }
      } else {
        const ridgeH = roofStyle === 'gothic_steep'
          ? Math.min(9.5, Math.max(3.8, span * 0.32))
          : roofStyle === 'mansard'
            ? Math.min(5.2, Math.max(2.6, span * 0.18))
            : roofStyle === 'barrel'
              ? Math.min(6.5, Math.max(2.4, span * 0.20))
              : Math.min(7.2, Math.max(2.6, span * 0.22));
        const roofGeo = createPitchedRoofGeometry(b.p, eaveY + 0.68, ridgeH, roofStyle);
        const roofMesh = new THREE.Mesh(roofGeo, roofMat);
        roofMesh.castShadow = true;
        roofMesh.receiveShadow = true;
        this.group.add(roofMesh);

        // Metal eave/verge drip-edge gutter flashing along pitched gothic_steep, mansard, and historic hip/gable slate & copper eaves (reuses dm.roofFlash)
        const pitchedRoofKind = (spec.roofMaterial === 'terracotta' || spec.roofMaterial === 'metal' || spec.roofMaterial === 'copper' || spec.roofMaterial === 'slate' || spec.roofMaterial === 'flat')
          ? spec.roofMaterial
          : (isCopperHex(roofColor) ? 'copper' : (roofStyle === 'barrel' || roofStyle === 'modern_cantilever' ? 'metal' : (isTerracottaHex(roofColor) ? 'terracotta' : 'slate')));
        if (
          roofStyle === 'gothic_steep' ||
          roofStyle === 'mansard' ||
          ((roofStyle === 'hip' || roofStyle === 'gable') && (pitchedRoofKind === 'slate' || pitchedRoofKind === 'copper'))
        ) {
          const eaveFlashGeo = new THREE.ExtrudeGeometry(shape, {
            depth: 0.08,
            bevelEnabled: true,
            bevelThickness: 0.02,
            bevelSize: 0.44,
            bevelSegments: 1,
          });
          eaveFlashGeo.rotateX(-Math.PI / 2);
          const eaveFlash = new THREE.Mesh(eaveFlashGeo, dm.roofFlash);
          eaveFlash.position.y = eaveY + 0.64;
          this.group.add(eaveFlash);
        }

        // Dark metal ridge & upper-deck flashing caps across convex hip/gable/gothic_steep, concave pitched, and mansard roofs
        if (roofStyle === 'hip' || roofStyle === 'gable' || roofStyle === 'gothic_steep' || roofStyle === 'mansard') {
          let rcx = 0, rcz = 0;
          for (const [px, pz] of b.p) { rcx += px; rcz += pz; }
          rcx /= b.p.length;
          rcz /= b.p.length;
          const spanX = maxX - minX;
          const spanZ = maxZ - minZ;
          const bcx = (minX + maxX) * 0.5;
          const bcz = (minZ + maxZ) * 0.5;
          const isConcave = isNonConvexRoofPolygon(b.p, rcx, rcz, bcx, bcz, roofStyle);
          const eaveBaseY = eaveY + 0.68;
          if (!isConcave && roofStyle !== 'mansard') {
            const ridgeFactor = roofStyle === 'gable' ? 0.42 : 0.28;
            const ridgeHalf = Math.max(0, Math.abs(spanX - spanZ) * ridgeFactor);
            const alongX = spanX >= spanZ;
            const ridgeLen = Math.max(0.65, ridgeHalf * 2 + 0.35);
            const ridgeCap = new THREE.Mesh(
              new THREE.BoxGeometry(alongX ? ridgeLen : 0.30, 0.18, alongX ? 0.30 : ridgeLen),
              dm.roofFlash
            );
            ridgeCap.position.set(rcx, eaveBaseY + ridgeH + 0.06, rcz);
            ridgeCap.castShadow = true;
            this.group.add(ridgeCap);
          } else {
            // Perimeter upper-deck ridge/cornice flashing strips matching createPitchedRoofGeometry's stepped-deck or mansard cap elevation
            let deckPts;
            let flashY;
            if (isConcave) {
              deckPts = b.p;
              flashY = eaveBaseY + Math.min(2.6, ridgeH * 0.48) + 0.05;
            } else {
              // Convex mansard upper deck matches createPitchedRoofGeometry's 0.45m overhang tapered 22% inward
              deckPts = b.p.map(([px, pz]) => {
                const dx = px - rcx;
                const dz = pz - rcz;
                const d = Math.hypot(dx, dz) || 1;
                const ex = px + (dx / d) * 0.45;
                const ez = pz + (dz / d) * 0.45;
                return [rcx + (ex - rcx) * 0.78, rcz + (ez - rcz) * 0.78];
              });
              flashY = eaveBaseY + ridgeH + 0.05;
            }
            const dn = deckPts.length;
            for (let pi = 0; pi < dn; pi++) {
              const [x0, z0] = deckPts[pi];
              const [x1, z1] = deckPts[(pi + 1) % dn];
              const edx = x1 - x0;
              const edz = z1 - z0;
              const elen = Math.hypot(edx, edz);
              if (!Number.isFinite(elen) || elen < 0.35) continue;
              const deckFlash = new THREE.Mesh(
                new THREE.BoxGeometry(0.24, 0.10, elen + 0.14),
                dm.roofFlash
              );
              deckFlash.position.set((x0 + x1) * 0.5, flashY + (pi % 2) * 0.004, (z0 + z1) * 0.5);
              deckFlash.rotation.y = Math.atan2(edx, edz);
              this.group.add(deckFlash);
            }
          }
        }
      }

      // 5. Classical columned portico on buildings that have one (attached to real polygon edge; Goldwin Smith faces WEST onto Arts Quad!)
      if (spec.hasPortico && span > 14) {
        const isGoldwin = nameLower.includes('goldwin smith');
        const pPts = b.p;
        const pn = pPts.length;
        let pArea = 0;
        for (let pi = 0; pi < pn; pi++) {
          const [ax, az] = pPts[pi];
          const [bx, bz] = pPts[(pi + 1) % pn];
          pArea += (ax * bz - bx * az);
        }
        const pFlip = pArea < 0;
        let bestGoldwinEdge = null;
        let bestClearEdge = null;
        let bestAnyEdge = null;
        for (let pi = 0; pi < pn; pi++) {
          const p0 = pPts[pi];
          const p1 = pPts[(pi + 1) % pn];
          const [x0, z0] = pFlip ? p1 : p0;
          const [x1, z1] = pFlip ? p0 : p1;
          const dx = x1 - x0;
          const dz = z1 - z0;
          const len = Math.hypot(dx, dz);
          if (len < 12.0) continue;
          const nx = dz / len;
          const nz = -dx / len;
          const tx = dx / len;
          const tz = dz / len;
          const mx = (x0 + x1) * 0.5;
          const mz = (z0 + z1) * 0.5;
          const edge = { dx, dz, len, nx, nz, mx, mz };
          if (!bestAnyEdge || len > bestAnyEdge.len) bestAnyEdge = edge;
          const isClear = this._isOutwardEdgeClear(b, mx, mz, nx, nz, tx, tz, [1.0, 2.5, 4.0], [-4.0, 0, 4.0]);
          if (isClear) {
            if (!bestClearEdge || len > bestClearEdge.len) bestClearEdge = edge;
            if (isGoldwin && nx < -0.5 && (!bestGoldwinEdge || len > bestGoldwinEdge.len)) {
              bestGoldwinEdge = edge;
            }
          }
        }
        const pEdge = bestGoldwinEdge || bestClearEdge || bestAnyEdge;
        if (pEdge) {
          const portico = new THREE.Group();
          const px = pEdge.mx + pEdge.nx * 2.1;
          const pz = pEdge.mz + pEdge.nz * 2.1;
          const py = Math.min(this.terrain.getHeight(px, pz), wallBottom);
          portico.position.set(px, py, pz);
          // Local +Z faces outward along (nx, nz), rear embeds 0.1m into the wall
          portico.rotation.y = Math.atan2(pEdge.dx, pEdge.dz) + Math.PI / 2;

          const colH = Math.min(wallH * 0.78, 9.5);
          const trimM = getTrimMat(trimColor);
          // Extended stone portico podium skirt so sloped terrain never leaves floating corners
          const step = new THREE.Mesh(new THREE.BoxGeometry(11, 3.2, 4.4), trimM);
          step.position.y = -0.6;
          portico.add(step);
          for (const ox of [-4.2, -1.4, 1.4, 4.2]) {
            const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, colH, 10), trimM);
            col.position.set(ox, colH * 0.5 + 0.8, 0.8);
            col.castShadow = true;
            portico.add(col);
          }
          const entab = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.1, 4.6), trimM);
          entab.position.set(0, colH + 1.2, 0);
          portico.add(entab);
          const pedShape = new THREE.Shape();
          pedShape.moveTo(-5.8, 0);
          pedShape.lineTo(5.8, 0);
          pedShape.lineTo(0, 2.4);
          pedShape.closePath();
          const pedGeo = new THREE.ExtrudeGeometry(pedShape, { depth: 4.4, bevelEnabled: false });
          pedGeo.translate(0, 0, -2.2);
          const ped = new THREE.Mesh(pedGeo, trimM);
          ped.position.set(0, colH + 1.7, 0);
          portico.add(ped);

          this.group.add(portico);
        }
      }

      // 6. Real 3D Era-Specific Architectural Relief (buttresses, modern fins/floor slabs, pilasters, dormers)
      //    + Engraved 3D Building Name Plaque on every named Cornell building!
      //    Pass wallBottom & wallTotalH so relief seats flush onto plinthTop on hillside slopes!
      this._addEraReliefAndSign(b, spec, wallBottom, wallTotalH, eaveY, getTrimMat(trimColor), roofMat, slopeDrop, usedPads);

      // 6b. Collect alternating rusticated limestone corner quoins for historic masonry buildings
      const isQuoinStyle = windowStyle === 'gothic_lancet' || windowStyle === 'roman_arched' || windowStyle === 'tudor_brick' || windowStyle === 'art_deco_stone';
      if (spec.hasQuoins || (isQuoinStyle && wallTotalH >= 7.0)) {
        const rawPts = b.p;
        let qPts = rawPts.slice();
        if (qPts.length > 3) {
          const first = qPts[0];
          const last = qPts[qPts.length - 1];
          if (Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.05) qPts.pop();
        }
        const qn = qPts.length;
        if (qn >= 3) {
          let qArea = 0;
          for (let i = 0; i < qn; i++) {
            const [x0, z0] = qPts[i];
            const [x1, z1] = qPts[(i + 1) % qn];
            qArea += (x0 * z1 - x1 * z0);
          }
          if (qArea < 0) qPts = qPts.slice().reverse();

          const minTurn = (50 * Math.PI) / 180;
          const maxTurn = (135 * Math.PI) / 180;
          const courseH = 0.42;
          const courseStep = 0.48;
          const yLo = wallBottom + 0.35 + courseH * 0.5;
          const yHi = eaveY - 0.35 - courseH * 0.5;

          for (let i = 0; i < qn; i++) {
            const prev = qPts[(i - 1 + qn) % qn];
            const cur = qPts[i];
            const next = qPts[(i + 1) % qn];
            const ePrevX = cur[0] - prev[0];
            const ePrevZ = cur[1] - prev[1];
            const eNextX = next[0] - cur[0];
            const eNextZ = next[1] - cur[1];
            const lenPrev = Math.hypot(ePrevX, ePrevZ);
            const lenNext = Math.hypot(eNextX, eNextZ);
            if (lenPrev < 3.0 || lenNext < 3.0) continue;

            const pUx = ePrevX / lenPrev, pUz = ePrevZ / lenPrev;
            const nUx = eNextX / lenNext, nUz = eNextZ / lenNext;
            const cross = pUx * nUz - pUz * nUx;
            if (cross <= 0) continue;
            const dot = pUx * nUx + pUz * nUz;
            const turnAngle = Math.atan2(cross, dot);
            if (turnAngle < minTurn || turnAngle > maxTurn) continue;

            // Wall directions going away from corner vertex along edge A (next) and edge B (prev)
            const dirAx = nUx, dirAz = nUz;
            const dirBx = -pUx, dirBz = -pUz;
            const proud = Math.min(0.14, Math.max(0.08, 0.08 / Math.max(0.5, cross)));

            let courseIdx = 0;
            for (let qy = yLo; qy <= yHi; qy += courseStep, courseIdx++) {
              const isLongA = (courseIdx % 2) === 0;
              const lenA = isLongA ? 0.68 : 0.38;
              const lenB = isLongA ? 0.38 : 0.68;
              const sx = lenA + proud;
              const sz = lenB + proud;
              const cx = cur[0] + dirAx * ((lenA - proud) * 0.5) + dirBx * ((lenB - proud) * 0.5);
              const cz = cur[1] + dirAz * ((lenA - proud) * 0.5) + dirBz * ((lenB - proud) * 0.5);

              _qX.set(dirAx * sx, 0, dirAz * sx);
              _qY.set(0, courseH, 0);
              _qZ.set(dirBx * sz, 0, dirBz * sz);
              _qPos.set(cx, qy, cz);
              const mat4 = new THREE.Matrix4().makeBasis(_qX, _qY, _qZ);
              mat4.setPosition(_qPos);

              const hTint = ((bSeed ^ ((i * 73 + courseIdx * 31) * 2654435761)) >>> 0) % 1000 / 1000;
              const shade = 0.93 + hTint * 0.12;
              const warm = (hTint - 0.5) * 0.04;
              const col = new THREE.Color(
                Math.min(1.06, shade + warm),
                Math.min(1.05, shade),
                Math.min(1.04, shade - warm)
              );
              quoinInstances.push({ mat4, col });
            }
          }
        }
      }

      // 7. Bespoke 3D architectural crowns (towers, spires, cupolas, vaulted glass atriums) for iconic named halls
      this._addBespokeBuildingFeatures(b, nameLower, (minX + maxX) * 0.5, (minZ + maxZ) * 0.5, maxX - minX, maxZ - minZ, eaveY, getTrimMat(trimColor), roofMat, shape);

      this.buildingColliders.push({
        minX, maxX, minZ, maxZ,
        topY: eaveY + 3,
        name: b.n || '',
      });
    }

    // Single campus-wide InstancedMesh for all alternating rusticated limestone corner quoins
    if (quoinInstances.length > 0) {
      const quoinGeo = new THREE.BoxGeometry(1, 1, 1);
      const quoinMat = new THREE.MeshStandardMaterial({
        color: '#ddd6c7',
        roughness: 0.86,
        metalness: 0.04,
      });
      this._patchQuoinMaterial(quoinMat);
      const quoinMesh = new THREE.InstancedMesh(quoinGeo, quoinMat, quoinInstances.length);
      quoinMesh.receiveShadow = true;
      for (let i = 0; i < quoinInstances.length; i++) {
        quoinMesh.setMatrixAt(i, quoinInstances[i].mat4);
        quoinMesh.setColorAt(i, quoinInstances[i].col);
      }
      quoinMesh.instanceMatrix.needsUpdate = true;
      if (quoinMesh.instanceColor) quoinMesh.instanceColor.needsUpdate = true;
      this.group.add(quoinMesh);
    }
  }

  _isOutwardEdgeClear(b, mx, mz, nx, nz, tx, tz, lxSamples = [0.8, 2.0, 2.8], lzSamples = [-2.0, 0, 2.0]) {
    if (!this._buildingBBoxes) {
      const bboxes = [];
      for (const ob of (this.data.buildings || [])) {
        if (!ob.p || ob.p.length < 3) continue;
        let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
        for (const [x, z] of ob.p) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
        }
        bboxes.push({ b: ob, minX, maxX, minZ, maxZ });
      }
      this._buildingBBoxes = bboxes;
    }
    for (const lx of lxSamples) {
      for (const lz of lzSamples) {
        const sx = mx + nx * lx + tx * lz;
        const sz = mz + nz * lx + tz * lz;
        if (isPointInPolygon(b.p, sx, sz)) return false;
        for (let bi = 0; bi < this._buildingBBoxes.length; bi++) {
          const eb = this._buildingBBoxes[bi];
          if (eb.b === b) continue;
          if (sx < eb.minX || sx > eb.maxX || sz < eb.minZ || sz > eb.maxZ) continue;
          if (isPointInPolygon(eb.b.p, sx, sz)) return false;
        }
      }
    }
    return true;
  }

  _addEraReliefAndSign(b, spec, wallBaseY, wallH, eaveY, trimMat, roofMat, slopeDrop = 0, usedPads = []) {
    const pts = b.p;
    const n = pts.length;
    if (n < 3) return;

    const winStyle = spec.windowStyle || 'classical_tall';
    const roofStyle = spec.roofStyle || 'hip';
    const isGothic = winStyle === 'gothic_lancet' || winStyle === 'tudor_brick' || roofStyle === 'gothic_steep' || !!spec.hasButtresses;
    const isModern = winStyle === 'modern_curtain' || winStyle === 'modern_panel' || winStyle === 'midcentury_ribbon' || roofStyle === 'modern_cantilever';
    const isBrutalist = winStyle === 'brutalist_slit';
    const isClassical = winStyle === 'classical_tall' || winStyle === 'roman_arched' || winStyle === 'art_deco_stone';
    const hasWaterTable =
      winStyle === 'classical_tall' ||
      winStyle === 'gothic_lancet' ||
      winStyle === 'roman_arched' ||
      winStyle === 'tudor_brick' ||
      winStyle === 'art_deco_stone' ||
      winStyle === 'brick_punched' ||
      !!spec.hasRustication;

    // Shared lightweight materials cached on instance so optimizer batches all entrances, dormers & plaque trims!
    const dm = this._getDetailMats();
    const dormerPalette = spec.interiorPalette || this._deriveDefaultFacadeMeta(winStyle, roofStyle, b.s || '').interiorPalette;
    const isDormBuilding = dormerPalette === 'dorm';

    // Determine polygon winding for outward normals & roof concavity
    let area = 0;
    let pCx = 0, pCz = 0;
    let pMinX = Infinity, pMaxX = -Infinity, pMinZ = Infinity, pMaxZ = -Infinity;
    for (let i = 0; i < n; i++) {
      const [x0, z0] = pts[i];
      const [x1, z1] = pts[(i + 1) % n];
      area += (x0 * z1 - x1 * z0);
      pCx += x0;
      pCz += z0;
      if (x0 < pMinX) pMinX = x0;
      if (x0 > pMaxX) pMaxX = x0;
      if (z0 < pMinZ) pMinZ = z0;
      if (z0 > pMaxZ) pMaxZ = z0;
    }
    pCx /= n;
    pCz /= n;
    const dormerBaseSeed = hashBuildingSeed(pCx, pCz, b.n || '');
    const isConcaveRoof = roofStyle !== 'barrel' && isNonConvexRoofPolygon(pts, pCx, pCz, (pMinX + pMaxX) * 0.5, (pMinZ + pMaxZ) * 0.5, roofStyle);
    const flip = area < 0;

    let longestClearLen = 0;
    let bestClearEdge = null;
    let bestClearEdgeIdx = -1;
    let longestLen = 0;
    let fallbackEdge = null;
    let fallbackEdgeIdx = -1;
    for (let i = 0; i < n; i++) {
      const p0 = pts[i];
      const p1 = pts[(i + 1) % n];
      const [x0, z0] = flip ? p1 : p0;
      const [x1, z1] = flip ? p0 : p1;
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 6.0) continue;
      const nx = dz / len;
      const nz = -dx / len;
      const tx = dx / len;
      const tz = dz / len;
      const edgeObj = { x0, z0, x1, z1, nx, nz, len, angle: Math.atan2(dx, dz) };
      if (len > longestLen) {
        longestLen = len;
        fallbackEdge = edgeObj;
        fallbackEdgeIdx = i;
      }
      if (len >= 9.0 && len > longestClearLen) {
        const mx = (x0 + x1) * 0.5;
        const mz = (z0 + z1) * 0.5;
        if (this._isOutwardEdgeClear(b, mx, mz, nx, nz, tx, tz)) {
          longestClearLen = len;
          bestClearEdge = edgeObj;
          bestClearEdgeIdx = i;
        }
      }
    }
    const bestEdge = bestClearEdge || fallbackEdge;
    const bestEdgeIdx = bestClearEdge ? bestClearEdgeIdx : fallbackEdgeIdx;
    if (!this._finMatCache) this._finMatCache = new Map();
    const finHex = spec.trimColor || '#c5ccd4';
    let finMat = trimMat;
    if (isModern || spec.hasLouvers) {
      if (!this._finMatCache.has(finHex)) {
        this._finMatCache.set(finHex, new THREE.MeshStandardMaterial({ color: finHex, roughness: 0.35, metalness: 0.65 }));
      }
      finMat = this._finMatCache.get(finHex);
    }

    for (let i = 0; i < n; i++) {
      const p0 = pts[i];
      const p1 = pts[(i + 1) % n];
      const [x0, z0] = flip ? p1 : p0;
      const [x1, z1] = flip ? p0 : p1;
      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      if (len < 6.0) continue;

      const nx = dz / len;
      const nz = -dx / len;
      const angle = Math.atan2(dx, dz);
      const isBestEdge = i === bestEdgeIdx;

      // Era-specific 3D wall relief along major facades
      if (isGothic && len >= 10) {
        // 3D projecting stone buttresses every ~8m
        const count = Math.min(8, Math.floor(len / 8.5));
        for (let k = 1; k <= count; k++) {
          const t = k / (count + 1);
          const bx = x0 + dx * t + nx * 0.38;
          const bz = z0 + dz * t + nz * 0.38;
          const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.75, wallH * 0.94, 0.72), trimMat);
          buttress.position.set(bx, wallBaseY + wallH * 0.47, bz);
          buttress.rotation.y = angle;
          buttress.castShadow = true;
          this.group.add(buttress);
        }
      } else if (isModern && len >= 12) {
        // 3D protruding horizontal floor-slab ledges + vertical architectural sun-shade fins
        const floors = Math.min(6, Math.max(2, Math.round(wallH / 3.8)));
        for (let f = 1; f < floors; f++) {
          const fy = wallBaseY + (wallH / floors) * f;
          const slab = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.28, len * 0.98), finMat);
          slab.position.set((x0 + x1) * 0.5 + nx * 0.2, fy, (z0 + z1) * 0.5 + nz * 0.2);
          slab.rotation.y = angle;
          this.group.add(slab);
        }
        const fins = Math.min(9, Math.floor(len / 6.5));
        for (let k = 1; k <= fins; k++) {
          const t = k / (fins + 1);
          const fx = x0 + dx * t + nx * 0.28;
          const fz = z0 + dz * t + nz * 0.28;
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.5, wallH * 0.96, 0.16), finMat);
          fin.position.set(fx, wallBaseY + wallH * 0.48, fz);
          fin.rotation.y = angle;
          this.group.add(fin);
        }
        // Horizontal architectural brise-soleil sun-louver blades on buildings tagged with hasLouvers
        if (spec.hasLouvers && len >= 14) {
          for (let f = 1; f < floors; f++) {
            const ly = wallBaseY + (wallH / floors) * f + 0.55;
            const louver = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, len * 0.94), finMat);
            louver.position.set((x0 + x1) * 0.5 + nx * 0.38, ly, (z0 + z1) * 0.5 + nz * 0.38);
            louver.rotation.y = angle;
            this.group.add(louver);
          }
        }
      } else if (isBrutalist && len >= 12) {
        // 3D heavy projecting concrete vertical fins + waffle floor ledges (Uris Hall, Clark, Space Sciences, Rhodes)
        const fins = Math.min(10, Math.floor(len / 5.5));
        for (let k = 1; k <= fins; k++) {
          const t = k / (fins + 1);
          const fx = x0 + dx * t + nx * 0.42;
          const fz = z0 + dz * t + nz * 0.42;
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.85, wallH * 0.96, 0.36), trimMat);
          fin.position.set(fx, wallBaseY + wallH * 0.48, fz);
          fin.rotation.y = angle;
          this.group.add(fin);
        }
      } else if (isClassical && len >= 14) {
        // 3D vertical limestone pilasters at bay intervals
        const pilCount = Math.min(6, Math.floor(len / 11));
        for (let k = 1; k <= pilCount; k++) {
          const t = k / (pilCount + 1);
          const px = x0 + dx * t + nx * 0.22;
          const pz = z0 + dz * t + nz * 0.22;
          const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, wallH * 0.92, 0.65), trimMat);
          pil.position.set(px, wallBaseY + wallH * 0.46, pz);
          pil.rotation.y = angle;
          this.group.add(pil);
        }
      }

      // 3D Brick/Stone Chimneys with base flashing, stepped shoulder, corbeled stone crown & twin clay flue pots (strictly inside footprint)
      const oppEdgeIdx = Math.floor(n / 2);
      if (spec.hasChimneys && ((i === 0 && len >= 10) || (i === oppEdgeIdx && oppEdgeIdx !== 0 && len >= 18))) {
        const chX = (x0 + x1) * 0.5 - nx * 1.8;
        const chZ = (z0 + z1) * 0.5 - nz * 1.8;
        const isFlatRoof = roofStyle === 'flat_parapet' || roofStyle === 'modern_cantilever';
        const chR = Math.hypot(0.72, 0.72);
        let chValid = isBoxInPolygon(pts, chX, chZ, 0.72, 0.72, angle);
        if (chValid && isFlatRoof && usedPads.length > 0) {
          for (const u of usedPads) {
            const need = chR + u.r + 0.6;
            const cdx = chX - u.x;
            const cdz = chZ - u.z;
            if (cdx * cdx + cdz * cdz < need * need) {
              chValid = false;
              break;
            }
          }
        }
        if (chValid) {
          if (isFlatRoof) usedPads.push({ x: chX, z: chZ, r: chR });
          const isBrickWall = winStyle === 'tudor_brick' || winStyle === 'brick_punched' || winStyle === 'double_hung';
          const shaftMat = isBrickWall ? dm.chimneyBrick : trimMat;
          const isSteepRoof = roofStyle === 'gothic_steep' || roofStyle === 'gable' || roofStyle === 'hip' || roofStyle === 'mansard';
          const chGroup = new THREE.Group();
          chGroup.position.set(chX, eaveY + (isSteepRoof ? 1.45 : 0.72), chZ);
          chGroup.rotation.y = angle;
          // Grounded lower skirt into roof deck so elevated flashing never floats
          if (isSteepRoof) {
            const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.6, 1.22), shaftMat);
            skirt.position.y = -0.72;
            chGroup.add(skirt);
          }
          // Dark metal base flashing collar
          const collar = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.24, 1.38), dm.roofFlash);
          collar.position.y = 0.12;
          chGroup.add(collar);
          // Lower masonry shaft
          const lowerShaft = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.45, 1.22), shaftMat);
          lowerShaft.position.y = 0.85;
          lowerShaft.castShadow = true;
          chGroup.add(lowerShaft);
          // Stepped mid-shaft masonry shoulder band
          const shoulder = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.18, 1.30), trimMat);
          shoulder.position.y = 1.62;
          shoulder.castShadow = true;
          chGroup.add(shoulder);
          // Upper masonry shaft
          const upperShaft = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.85, 1.06), shaftMat);
          upperShaft.position.y = 2.60;
          upperShaft.castShadow = true;
          chGroup.add(upperShaft);
          // Necking band below crown
          const necking = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.16, 1.22), trimMat);
          necking.position.y = 3.46;
          necking.castShadow = true;
          chGroup.add(necking);
          // Overhanging corbeled stone crown cap (uses shared dm.chimneyCrown for zero-draw-call winter snow-cap tinting)
          const crown = new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.28, 1.40), dm.chimneyCrown);
          crown.position.y = 3.68;
          crown.castShadow = true;
          chGroup.add(crown);
          // Twin cylindrical terracotta clay flue pots with soot-darkened top rim collars
          for (const fz of [-0.26, 0.26]) {
            const flue = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.62, 8), dm.flueClay);
            flue.position.set(0, 4.10, fz);
            flue.castShadow = true;
            chGroup.add(flue);
            const sootRim = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.146, 0.08, 8), dm.louverDark);
            sootRim.position.set(0, 4.41, fz);
            chGroup.add(sootRim);
          }
          this.group.add(chGroup);
        }
      }

      // Crisp stepped stone water-table belt band with drip-cap bevel & dark underside shadow reveal
      // Split around the entrance opening (+/- 2.4m) on bestEdge for named buildings so it never intersects surrounds/vestibules
      if (hasWaterTable && len >= 8) {
        const addWaterTableSeg = (cx, cz, segLen) => {
          const wt = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, segLen), trimMat);
          wt.position.set(cx + nx * 0.10, wallBaseY + 0.58, cz + nz * 0.10);
          wt.rotation.y = angle;
          wt.receiveShadow = true;
          this.group.add(wt);
          const dripBevel = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, segLen), trimMat);
          dripBevel.position.set(cx + nx * 0.13, wallBaseY + 0.78, cz + nz * 0.13);
          dripBevel.rotation.y = angle;
          dripBevel.receiveShadow = true;
          this.group.add(dripBevel);
          const underReveal = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, segLen), dm.louverDark);
          underReveal.position.set(cx + nx * 0.09, wallBaseY + 0.39, cz + nz * 0.09);
          underReveal.rotation.y = angle;
          this.group.add(underReveal);
        };
        if (isBestEdge && b.n) {
          const halfGap = 2.4;
          const segLen = len * 0.495 - halfGap;
          if (segLen > 0.4) {
            const ux = dx / len;
            const uz = dz / len;
            const midX = (x0 + x1) * 0.5;
            const midZ = (z0 + z1) * 0.5;
            for (const dir of [-1, 1]) {
              const off = dir * (halfGap + segLen * 0.5);
              addWaterTableSeg(midX + ux * off, midZ + uz * off, segLen);
            }
          }
        } else {
          addWaterTableSeg((x0 + x1) * 0.5, (z0 + z1) * 0.5, len * 0.99);
        }
      } else if (!hasWaterTable && slopeDrop >= 0.6 && len >= 10) {
        // Thin projecting stone drip-cap band at wallBottom to cap sloped plinth transitions cleanly
        if (isBestEdge && b.n && len >= 12) {
          const halfGap = 2.4;
          const segLen = len * 0.495 - halfGap;
          if (segLen > 0.4) {
            const ux = dx / len;
            const uz = dz / len;
            const midX = (x0 + x1) * 0.5 + nx * 0.03;
            const midZ = (z0 + z1) * 0.5 + nz * 0.03;
            for (const dir of [-1, 1]) {
              const off = dir * (halfGap + segLen * 0.5);
              const dripSeg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, segLen), trimMat);
              dripSeg.position.set(midX + ux * off, wallBaseY + 0.02, midZ + uz * off);
              dripSeg.rotation.y = angle;
              dripSeg.receiveShadow = true;
              this.group.add(dripSeg);
            }
          }
        } else {
          const dripCap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, len * 0.99), trimMat);
          dripCap.position.set((x0 + x1) * 0.5 + nx * 0.03, wallBaseY + 0.02, (z0 + z1) * 0.5 + nz * 0.03);
          dripCap.rotation.y = angle;
          dripCap.receiveShadow = true;
          this.group.add(dripCap);
        }
      }

      // 3D Roof Dormers on historic dorms & gothic/mansard halls (pitched gable roof, bargeboard, framed mullioned window)
      if (spec.hasDormers && len >= 14 && roofStyle !== 'flat_parapet' && roofStyle !== 'modern_cantilever') {
        const dormers = Math.min(5, Math.floor(len / 10));
        for (let k = 1; k <= dormers; k++) {
          const t = k / (dormers + 1);
          const dmx = x0 + dx * t - nx * 0.7;
          const dmz = z0 + dz * t - nz * 0.7;
          if (!isBoxInPolygon(pts, dmx - nx * 0.075, dmz - nz * 0.075, 0.68, 0.70, angle)) continue;
          const dGroup = new THREE.Group();
          dGroup.position.set(dmx, eaveY + (isConcaveRoof ? 1.15 : 1.35), dmz);
          dGroup.rotation.y = angle;
          // Dormer body
          const dBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.7, 1.4), trimMat);
          dGroup.add(dBox);
          // Roof-intersection valley flashing / AO skirt collar hugging dormer cheeks
          const dSkirt = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.22, 1.56), dm.roofFlash);
          dSkirt.position.set(-0.02, -0.78, 0);
          dGroup.add(dSkirt);
          // Dark window frame surround + staggered dusk-lit recessed glass pane + vertical sash mullion + projecting sill + under-sill shadow apron
          const dFrame = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.18, 0.96), dm.doorFrame);
          dFrame.position.set(0.74, 0.03, 0);
          dGroup.add(dFrame);
          let dh = Math.imul(dormerBaseSeed ^ Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(k, 0x85ebca6b), 0x27d4eb2d);
          dh ^= dh >>> 15;
          dh = Math.imul(dh, 0x2c1b3c6d);
          dh ^= dh >>> 12;
          const dRoll = (dh >>> 0) / 4294967296;
          const litThresh = isDormBuilding ? 0.45 : 0.20;
          const dimThresh = isDormBuilding ? 0.70 : 0.35;
          const dormerPaneMat = dRoll < litThresh ? dm.dormerGlassLit : (dRoll < dimThresh ? dm.dormerGlassDim : dm.dormerGlassDark);
          const dPane = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.02, 0.80), dormerPaneMat);
          dPane.position.set(0.76, 0.03, 0);
          dGroup.add(dPane);
          const dMullion = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.06, 0.07), dm.doorFrame);
          dMullion.position.set(0.78, 0.03, 0);
          dGroup.add(dMullion);
          const dSill = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 1.12), trimMat);
          dSill.position.set(0.82, -0.58, 0);
          dGroup.add(dSill);
          const dSillShadow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 1.06), dm.doorFrame);
          dSillShadow.position.set(0.77, -0.70, 0);
          dGroup.add(dSillShadow);
          // Under-pediment frieze shadow strip
          const dEaveShadow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, 1.44), dm.doorFrame);
          dEaveShadow.position.set(0.77, 0.80, 0);
          dGroup.add(dEaveShadow);
          // Triangular front pediment gable face
          const gShape = new THREE.Shape();
          gShape.moveTo(-0.70, 0);
          gShape.lineTo(0.70, 0);
          gShape.lineTo(0, 0.72);
          gShape.closePath();
          const gGeo = new THREE.ExtrudeGeometry(gShape, { depth: 1.52, bevelEnabled: false });
          gGeo.translate(0, 0, -0.76);
          gGeo.rotateY(Math.PI / 2);
          const gMesh = new THREE.Mesh(gGeo, trimMat);
          gMesh.position.y = 0.85;
          dGroup.add(gMesh);
          // Pitched gable roof planes + recessed under-bargeboard soffit shadow fascia + overhanging front bargeboard trim
          for (const side of [-1, 1]) {
            const roofSlope = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.10, 1.14), roofMat);
            roofSlope.position.set(0.06, 1.23, side * 0.40);
            roofSlope.rotation.x = side * 0.80;
            dGroup.add(roofSlope);
            const soffit = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 1.06), dm.doorFrame);
            soffit.position.set(0.84, 1.13, side * 0.39);
            soffit.rotation.x = side * 0.80;
            dGroup.add(soffit);
            const barge = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.14, 1.12), trimMat);
            barge.position.set(0.95, 1.19, side * 0.40);
            barge.rotation.x = side * 0.80;
            dGroup.add(barge);
          }
          this.group.add(dGroup);
        }
      }
    }

    const bestMx = bestEdge ? (bestEdge.x0 + bestEdge.x1) * 0.5 : 0;
    const bestMz = bestEdge ? (bestEdge.z0 + bestEdge.z1) * 0.5 : 0;
    const entGroundY = bestEdge ? this.terrain.getHeight(bestMx + bestEdge.nx * 2.2, bestMz + bestEdge.nz * 2.2) : wallBaseY;
    const entY = Math.min(entGroundY, wallBaseY);

    // 3D Glazed Architectural Entrance Canopy with perimeter fascia & tension tie-rods on contemporary hasCanopy buildings
    if (spec.hasCanopy && bestEdge && bestEdge.len >= 14) {
      const canopyW = Math.min(8.5, bestEdge.len * 0.35);
      const canopyD = 2.8;
      const canopyGroup = new THREE.Group();
      canopyGroup.position.set(bestMx, entY + 3.64, bestMz);
      canopyGroup.rotation.y = bestEdge.angle;
      // Dark metallic perimeter fascia frame
      const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, canopyW), dm.roofFlash);
      frontFascia.position.set(canopyD - 0.08, 0, 0);
      canopyGroup.add(frontFascia);
      const backLedger = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, canopyW), dm.roofFlash);
      backLedger.position.set(0.08, 0, 0);
      canopyGroup.add(backLedger);
      for (const side of [-1, 1]) {
        const sideFascia = new THREE.Mesh(new THREE.BoxGeometry(canopyD, 0.24, 0.16), dm.roofFlash);
        sideFascia.position.set(canopyD * 0.5, 0, side * (canopyW * 0.5 - 0.08));
        canopyGroup.add(sideFascia);
      }
      // Recessed tinted glass skylight panel inset into canopy deck
      const canopyGlass = new THREE.Mesh(new THREE.BoxGeometry(canopyD - 0.32, 0.08, canopyW - 0.32), dm.doorGlass);
      canopyGlass.position.set(canopyD * 0.5, 0.02, 0);
      canopyGroup.add(canopyGlass);
      // Twin angled brushed-steel tension tie-rods anchoring outer canopy corners back into wall at wallBaseY + 4.95
      for (const side of [-1, 1]) {
        const rz = side * (canopyW * 0.5 - 0.35);
        const tieRod = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.06, 0.06), dm.railMetal);
        tieRod.position.set(1.055, 0.725, rz);
        tieRod.rotation.z = -0.56;
        canopyGroup.add(tieRod);
        const wallAnchor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.16), dm.roofFlash);
        wallAnchor.position.set(0.05, 1.35, rz);
        canopyGroup.add(wallAnchor);
      }
      this.group.add(canopyGroup);
    }

    // Crisp 3D Building Name Plaque + Fine-Detail Entrance Stoop (steps, dual handrails, glass double doors,
    // sconces, bike rack, trash/recycling bin, foundation hedges & corner pilasters) on EVERY named Cornell building!
    if (b.n && bestEdge && bestEdge.len >= 9) {
      const mxBase = (bestEdge.x0 + bestEdge.x1) * 0.5;
      const mzBase = (bestEdge.z0 + bestEdge.z1) * 0.5;
      const tx = (bestEdge.x1 - bestEdge.x0) / bestEdge.len;
      const tz = (bestEdge.z1 - bestEdge.z0) / bestEdge.len;

      // 1. Cornell-authentic Architectural Bronze/Stone 3D Building Name Plaque
      if (bestEdge.len >= 12) {
        const label = b.n.toUpperCase();
        const sc = document.createElement('canvas');
        sc.width = 512;
        sc.height = 96;
        const sctx = sc.getContext('2d');
        const bgGrad = sctx.createLinearGradient(0, 0, 0, 96);
        bgGrad.addColorStop(0, '#221f1c');
        bgGrad.addColorStop(0.5, '#1a1816');
        bgGrad.addColorStop(1, '#141210');
        sctx.fillStyle = bgGrad;
        sctx.fillRect(0, 0, 512, 96);
        // Refined Carnelian-red top & bottom accent rules
        sctx.fillStyle = '#B31B1B';
        sctx.fillRect(0, 0, 512, 6);
        sctx.fillRect(0, 90, 512, 6);
        // Hairline antique-gold inner frame
        sctx.strokeStyle = '#c9a96e';
        sctx.lineWidth = 2;
        sctx.strokeRect(10, 12, 492, 72);
        // Crisp Georgia/serif uppercase lettering with subtle engraved shadow
        sctx.textAlign = 'center';
        sctx.textBaseline = 'middle';
        const fontSize = label.length > 26 ? 21 : label.length > 18 ? 27 : 33;
        sctx.font = `bold ${fontSize}px Georgia, "Times New Roman", serif`;
        sctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
        sctx.fillText(label.slice(0, 34), 257, 51);
        sctx.fillStyle = '#f4efe2';
        sctx.fillText(label.slice(0, 34), 256, 49);

        const tex = new THREE.CanvasTexture(sc);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        const signW = Math.min(11.0, Math.max(5.5, bestEdge.len * 0.28));
        const signH = signW * (96 / 512);
        const signY = Math.min(eaveY - 0.8, wallBaseY + Math.max(4.5, wallH * 0.72));

        // Bevelled bronze/stone backing plate so plaques catch directional sunlight cleanly
        const backing = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, signH + 0.24, signW + 0.30),
          dm.plaqueBronze
        );
        backing.position.set(mxBase + bestEdge.nx * 0.36, signY, mzBase + bestEdge.nz * 0.36);
        backing.rotation.y = bestEdge.angle;
        backing.castShadow = true;
        this.group.add(backing);

        const plaqueFaceMat = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.42,
          metalness: 0.35,
        });
        const signMesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, signH, signW),
          [
            plaqueFaceMat,
            plaqueFaceMat,
            dm.plaqueBronze, dm.plaqueBronze, dm.plaqueBronze, dm.plaqueBronze,
          ]
        );
        signMesh.position.set(mxBase + bestEdge.nx * 0.46, signY, mzBase + bestEdge.nz * 0.46);
        signMesh.rotation.y = bestEdge.angle;
        this.group.add(signMesh);
      }

      // 2. Era-appropriate 3D Corner Pilasters (only on classical/double_hung buildings not using rusticated quoins;
      //    omitted on modern curtain-wall, brutalist, and quoined historic masonry facades)
      const isQuoinStyle = winStyle === 'gothic_lancet' || winStyle === 'roman_arched' || winStyle === 'tudor_brick' || winStyle === 'art_deco_stone';
      const usesQuoins = !!(spec.hasQuoins || (isQuoinStyle && wallH >= 7.0));
      if (!usesQuoins && !isModern && !isBrutalist && (isClassical || winStyle === 'double_hung')) {
        for (const [cxp, czp] of [[bestEdge.x0, bestEdge.z0], [bestEdge.x1, bestEdge.z1]]) {
          const cornerP = new THREE.Mesh(new THREE.BoxGeometry(0.55, wallH * 0.98, 0.55), trimMat);
          cornerP.position.set(cxp + bestEdge.nx * 0.14, wallBaseY + wallH * 0.49, czp + bestEdge.nz * 0.14);
          cornerP.rotation.y = bestEdge.angle;
          this.group.add(cornerP);
        }
      }

      // 3. Detailed 3D Entrance Group: projecting warm-lit glass vestibule (on major hasVestibule halls)
      //    OR recessed double glass doors with hardware, lintel/canopy, sconces,
      //    3 Ithaca bluestone steps with bullnose nosings, dual metal handrails, bike rack, bins & hedges!
      const entGroup = new THREE.Group();
      entGroup.position.set(mxBase, entY, mzBase);
      // Local +X points outward along (nx, nz), Local +Z points along facade edge (tx, tz)
      entGroup.rotation.y = bestEdge.angle;

      const localGroundOffset = (lx, lz) => {
        const wx = mxBase + bestEdge.nx * lx + tx * lz;
        const wz = mzBase + bestEdge.nz * lx + tz * lz;
        return this._groundY(wx, wz) - entY;
      };
      // Lowest & highest ground beneath a facade-aligned rectangle (4 corners + mid-span points)
      const localGroundRange = (lx, lz, w, d) => {
        let min = Infinity;
        let max = -Infinity;
        for (const ox of [-0.5, 0, 0.5]) {
          for (const oz of [-0.5, 0, 0.5]) {
            const y = localGroundOffset(lx + ox * w, lz + oz * d);
            min = Math.min(min, y);
            max = Math.max(max, y);
          }
        }
        return { min, max };
      };
      // Box whose top stays at topY while its base is buried below the lowest ground under it
      const addGroundedBox = (mat, w, d, lx, topY, lz) => {
        const h = Math.max(0.3, topY - (localGroundRange(lx, lz, w, d).min - FOOTING));
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(lx, topY - h * 0.5, lz);
        entGroup.add(m);
      };

      const stoopBase = Math.min(-0.8, localGroundRange(1.42, 0, 2.84, 4.2).min - FOOTING);
      const useVestibule = !!(spec.hasVestibule && !spec.hasPortico && bestEdge.len >= 12);
      const useArcade = !useVestibule && !spec.hasPortico && !!bestClearEdge && (
        (!!spec.hasArcade && bestEdge.len >= 14) ||
        (bestEdge.len >= 18 && (winStyle === 'roman_arched' || winStyle === 'gothic_lancet' || winStyle === 'classical_tall'))
      );

      if (useVestibule) {
        const vestMat = (isModern || isBrutalist) ? dm.roofFlash : trimMat;
        const hasCanopyHere = !!(spec.hasCanopy && bestEdge.len >= 14);
        const vestTopY = hasCanopyHere ? 3.49 : 3.60;
        const vestDepth = 1.25;
        const pierTop = vestTopY - 0.16;
        const pierH = pierTop - stoopBase;

        // Grounded left & right cheek piers (width = 4.4m outer-to-outer: z = +/-2.07, width 0.26, inset 0.02m off wall x = 0)
        for (const sz of [-2.07, 2.07]) {
          const pier = new THREE.Mesh(new THREE.BoxGeometry(vestDepth - 0.02, pierH, 0.26), vestMat);
          pier.position.set(0.02 + (vestDepth - 0.02) * 0.5, pierTop - pierH * 0.5, sz);
          entGroup.add(pier);
        }

        // Warm-lit interior vestibule lobby backdrop proud of wall at x = 0.08 (zero z-fighting)
        const lobbyH = Math.max(1.8, (vestTopY - 0.20) - 0.72);
        const lobbyBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, lobbyH, 3.86), dm.vestibuleInterior);
        lobbyBack.position.set(0.08, 0.72 + lobbyH * 0.5, 0);
        entGroup.add(lobbyBack);

        // Glazed front entry assembly recessed slightly inside the 1.25m vestibule (frame face at x = 1.22, glass at x = 1.12)
        const doorTopY = Math.min(2.84, vestTopY - 0.58);
        const doorH = doorTopY - 0.74;
        const transomTopY = vestTopY - 0.24;
        const transomH = Math.max(0.24, transomTopY - (doorTopY + 0.06));

        // Central double glass doors
        const vGlassDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, doorH, 2.56), dm.doorGlass);
        vGlassDoor.position.set(1.12, 0.74 + doorH * 0.5, 0);
        entGroup.add(vGlassDoor);

        // Flanking vertical sidelight glazing panels at z = +/-1.65
        for (const sz of [-1.65, 1.65]) {
          const sidelight = new THREE.Mesh(new THREE.BoxGeometry(0.08, doorH, 0.52), dm.doorGlass);
          sidelight.position.set(1.14, 0.74 + doorH * 0.5, sz);
          entGroup.add(sidelight);
        }

        // Upper glazed transom band + vertical transom muntin dividers
        const transomCenterY = doorTopY + 0.06 + transomH * 0.5;
        const transomGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, transomH, 3.82), dm.doorGlass);
        transomGlass.position.set(1.14, transomCenterY, 0);
        entGroup.add(transomGlass);
        for (const tmz of [-0.95, 0, 0.95]) {
          const tMuntin = new THREE.Mesh(new THREE.BoxGeometry(0.13, transomH + 0.02, 0.05), dm.doorFrame);
          tMuntin.position.set(1.165, transomCenterY, tmz);
          entGroup.add(tMuntin);
        }

        // Perimeter & dividing mullions (dm.doorFrame)
        const headerBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 3.88), dm.doorFrame);
        headerBar.position.set(1.16, vestTopY - 0.25, 0);
        entGroup.add(headerBar);
        const transomBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 3.88), dm.doorFrame);
        transomBar.position.set(1.16, doorTopY + 0.03, 0);
        entGroup.add(transomBar);
        const fullFrameH = (vestTopY - 0.20) - 0.72;
        const centerMul = new THREE.Mesh(new THREE.BoxGeometry(0.14, doorH, 0.10), dm.doorFrame);
        centerMul.position.set(1.16, 0.74 + doorH * 0.5, 0);
        entGroup.add(centerMul);
        for (const mz of [-1.91, -1.34, 1.34, 1.91]) {
          const mul = new THREE.Mesh(new THREE.BoxGeometry(0.16, fullFrameH, 0.10), dm.doorFrame);
          mul.position.set(1.16, 0.72 + fullFrameH * 0.5, mz);
          entGroup.add(mul);
        }

        // Stainless kickplates on both door leaves + twin brushed-brass door pull handles
        for (const kz of [-0.66, 0.66]) {
          const kp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 1.18), dm.railMetal);
          kp.position.set(1.16, 0.85, kz);
          entGroup.add(kp);
        }
        for (const hz of [-0.22, 0.22]) {
          const pull = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.58, 0.04), dm.doorBrass);
          pull.position.set(1.22, 1.88, hz);
          entGroup.add(pull);
        }

        // Crisp stepped cornice roof cap with bed-molding reveal & metallic coping drip-cap (inset >= 0.02m off wall x = 0)
        const bedMolding = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.05, 4.38), vestMat);
        bedMolding.position.set(0.65, vestTopY - 0.225, 0);
        entGroup.add(bedMolding);
        const corniceLower = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.12, 4.46), vestMat);
        corniceLower.position.set(0.67, vestTopY - 0.14, 0);
        entGroup.add(corniceLower);
        const corniceUpper = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.08, 4.56), vestMat);
        corniceUpper.position.set(0.71, vestTopY - 0.04, 0);
        entGroup.add(corniceUpper);
        const corniceDripCap = new THREE.Mesh(new THREE.BoxGeometry(1.405, 0.03, 4.61), dm.roofFlash);
        corniceDripCap.position.set(0.7225, vestTopY + 0.015, 0);
        entGroup.add(corniceDripCap);

        // Flanking entrance sconces mounted on front faces of vestibule cheek piers
        for (const sz of [-2.07, 2.07]) {
          const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.20), dm.sconceGlow);
          sconce.position.set(vestDepth + 0.08, Math.min(2.65, vestTopY - 0.65), sz);
          entGroup.add(sconce);
        }
      } else if (useArcade) {
        // 3-bay recessed stone/brick arcade entry threshold (1.35m deep) with grounded piers,
        // arched/lintel header, recessed glazed entry, and warm emissive overhead soffit welcome glow
        const arcadeDepth = 1.35;
        const arcadeTopY = 3.84;
        const pierTopY = 3.06;
        const isArchedHeader = winStyle === 'roman_arched' || winStyle === 'gothic_lancet';

        // Grounded bluestone threshold sill spanning the full 3-bay arcade base (3cm proud of landing to avoid coplanar z-fighting)
        addGroundedBox(dm.stepStone, arcadeDepth + 0.06, 7.12, 0.02 + arcadeDepth * 0.5, 0.75, 0);

        // 4 grounded stone/brick arcade piers defining 3 bays (center entry bay + 2 flanking bays)
        for (const pz of [-3.30, -1.10, 1.10, 3.30]) {
          const pierRange = localGroundRange(0.02 + arcadeDepth * 0.5, pz, arcadeDepth, 0.46);
          const pierBase = Math.min(stoopBase, pierRange.min - FOOTING);
          const pierH = pierTopY - pierBase;
          const pier = new THREE.Mesh(new THREE.BoxGeometry(arcadeDepth - 0.02, pierH, 0.42), trimMat);
          pier.position.set(0.02 + (arcadeDepth - 0.02) * 0.5, pierTopY - pierH * 0.5, pz);
          pier.castShadow = true;
          entGroup.add(pier);
          // Molded pier plinth collar & impost capital
          const plinth = new THREE.Mesh(new THREE.BoxGeometry(arcadeDepth + 0.06, 0.24, 0.50), dm.stepStone);
          plinth.position.set(0.02 + arcadeDepth * 0.5, 0.84, pz);
          entGroup.add(plinth);
          const capital = new THREE.Mesh(new THREE.BoxGeometry(arcadeDepth + 0.08, 0.16, 0.52), trimMat);
          capital.position.set(0.02 + arcadeDepth * 0.5, pierTopY - 0.04, pz);
          entGroup.add(capital);
        }

        // Lintel / arched arcade entablature header + stepped architrave fillet + projecting cornice cap & metallic drip-cap
        const headerBand = new THREE.Mesh(new THREE.BoxGeometry(arcadeDepth + 0.08, 0.66, 7.08), trimMat);
        headerBand.position.set(0.02 + arcadeDepth * 0.5, pierTopY + 0.35, 0);
        headerBand.castShadow = true;
        entGroup.add(headerBand);
        const architraveFillet = new THREE.Mesh(new THREE.BoxGeometry(arcadeDepth + 0.12, 0.06, 7.16), trimMat);
        architraveFillet.position.set(0.02 + (arcadeDepth + 0.12) * 0.5, arcadeTopY - 0.15, 0);
        entGroup.add(architraveFillet);
        const corniceCap = new THREE.Mesh(new THREE.BoxGeometry(arcadeDepth + 0.20, 0.14, 7.26), trimMat);
        corniceCap.position.set(0.02 + (arcadeDepth + 0.12) * 0.5, arcadeTopY - 0.05, 0);
        entGroup.add(corniceCap);
        const arcadeDripCap = new THREE.Mesh(new THREE.BoxGeometry(arcadeDepth + 0.21, 0.035, 7.32), dm.roofFlash);
        arcadeDripCap.position.set(0.02 + (arcadeDepth + 0.21) * 0.5, arcadeTopY + 0.0375, 0);
        entGroup.add(arcadeDripCap);

        // Bay arch spandrel & keystone relief for Romanesque/Gothic civic halls
        if (isArchedHeader) {
          for (const bz of [-2.20, 0, 2.20]) {
            const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.26), dm.stepStone);
            keystone.position.set(arcadeDepth + 0.05, pierTopY + 0.18, bz);
            entGroup.add(keystone);
            for (const sz of [-0.72, 0.72]) {
              const haunch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.36), trimMat);
              haunch.position.set(arcadeDepth - 0.04, pierTopY - 0.08, bz + sz);
              entGroup.add(haunch);
            }
          }
        }

        // Warm emissive overhead soffit welcome glow tucked cleanly under the arcade ceiling
        const soffitGlow = new THREE.Mesh(new THREE.BoxGeometry(arcadeDepth - 0.22, 0.06, 6.28), dm.thresholdGlow);
        soffitGlow.position.set(0.06 + (arcadeDepth - 0.16) * 0.5, pierTopY - 0.01, 0);
        entGroup.add(soffitGlow);

        // Warm-lit interior lobby backing plane behind the recessed glazed doors & flanking bay windows
        const arcadeBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.34, 6.26), dm.vestibuleInterior);
        arcadeBack.position.set(0.08, 0.72 + 1.17, 0);
        entGroup.add(arcadeBack);

        // Recessed central double glazed doors + flanking glazed arcade bays
        const centerGlass = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.30, 1.82), dm.doorGlass);
        centerGlass.position.set(0.32, 1.89, 0);
        entGroup.add(centerGlass);
        const centerMul = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.32, 0.10), dm.doorFrame);
        centerMul.position.set(0.36, 1.89, 0);
        entGroup.add(centerMul);
        const centerTransom = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 1.86), dm.doorFrame);
        centerTransom.position.set(0.37, 2.74, 0);
        entGroup.add(centerTransom);
        const centerTransomTop = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 1.86), dm.doorFrame);
        centerTransomTop.position.set(0.365, 3.01, 0);
        entGroup.add(centerTransomTop);
        for (const cmz of [-0.52, 0.52]) {
          const cMuntin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.05), dm.doorFrame);
          cMuntin.position.set(0.365, 2.89, cmz);
          entGroup.add(cMuntin);
        }
        const centerKick = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.20, 1.80), dm.railMetal);
        centerKick.position.set(0.36, 0.84, 0);
        entGroup.add(centerKick);
        for (const hz of [-0.20, 0.20]) {
          const pull = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.04), dm.doorBrass);
          pull.position.set(0.42, 1.84, hz);
          entGroup.add(pull);
        }
        for (const bz of [-2.20, 2.20]) {
          const bayGlass = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.22, 1.72), dm.doorGlass);
          bayGlass.position.set(0.30, 1.87, bz);
          entGroup.add(bayGlass);
          const bayFrameTop = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 1.78), dm.doorFrame);
          bayFrameTop.position.set(0.34, 2.98, bz);
          entGroup.add(bayFrameTop);
          const bayTransom = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1.76), dm.doorFrame);
          bayTransom.position.set(0.35, 2.66, bz);
          entGroup.add(bayTransom);
          for (const bmz of [-0.46, 0.46]) {
            const bMuntin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.30, 0.05), dm.doorFrame);
            bMuntin.position.set(0.345, 2.82, bz + bmz);
            entGroup.add(bMuntin);
          }
          const bayMullion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.24, 0.08), dm.doorFrame);
          bayMullion.position.set(0.34, 1.87, bz);
          entGroup.add(bayMullion);
        }

        // Flanking pier-mounted bronze welcome lanterns on the two inner arcade piers
        for (const sz of [-1.10, 1.10]) {
          const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.20), dm.sconceGlow);
          sconce.position.set(arcadeDepth + 0.08, 2.48, sz);
          entGroup.add(sconce);
        }
      } else {
        // Deep 0.68m recessed double-door surround with masonry/stone jambs, recessed lintel soffit,
        // warm-lit interior backing plane behind doorGlass, and grounded bluestone threshold sill
        for (const jz of [-1.52, 1.52]) {
          const jambRange = localGroundRange(0.34, jz, 0.68, 0.36);
          const jambBase = Math.min(0.72, jambRange.min - FOOTING);
          const jambH = 3.92 - jambBase;
          const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.68, jambH, 0.36), trimMat);
          jamb.position.set(0.34, 3.92 - jambH * 0.5, jz);
          jamb.castShadow = true;
          entGroup.add(jamb);
          const innerReveal = new THREE.Mesh(new THREE.BoxGeometry(0.64, 3.10, 0.08), dm.doorFrame);
          innerReveal.position.set(0.32, 2.33, jz + (jz < 0 ? 0.19 : -0.19));
          entGroup.add(innerReveal);
        }
        const headFrame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.32, 3.40), trimMat);
        headFrame.position.set(0.34, 3.78, 0);
        headFrame.castShadow = true;
        entGroup.add(headFrame);
        // Projecting stepped cornice hood (+0.12m proud of headFrame) with bed-molding undercut & metallic drip-cap (inset >= 0.02m off wall x = 0)
        const headBedMolding = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.05, 3.48), trimMat);
        headBedMolding.position.set(0.38, 3.965, 0);
        entGroup.add(headBedMolding);
        const headCorniceHood = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.07, 3.58), trimMat);
        headCorniceHood.position.set(0.41, 4.025, 0);
        entGroup.add(headCorniceHood);
        const headDripCap = new THREE.Mesh(new THREE.BoxGeometry(0.805, 0.025, 3.62), dm.roofFlash);
        headDripCap.position.set(0.4225, 4.0725, 0);
        entGroup.add(headDripCap);
        // Warm emissive recessed soffit strip under the deep lintel
        const lintelSoffit = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 2.66), dm.thresholdGlow);
        lintelSoffit.position.set(0.40, 3.60, 0);
        entGroup.add(lintelSoffit);
        // Grounded bluestone threshold sill
        addGroundedBox(dm.stepStone, 0.76, 3.44, 0.38, 0.78, 0);

        // Warm-lit interior vestibule backing plane behind dm.doorGlass
        const doorInteriorBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.74, 2.60), dm.vestibuleInterior);
        doorInteriorBack.position.set(0.08, 2.18, 0);
        entGroup.add(doorInteriorBack);

        const glassDoor = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.74, 2.62), dm.doorGlass);
        glassDoor.position.set(0.28, 2.21, 0);
        entGroup.add(glassDoor);
        const centerMullion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.76, 0.12), dm.doorFrame);
        centerMullion.position.set(0.34, 2.21, 0);
        entGroup.add(centerMullion);
        const transomBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 2.64), dm.doorFrame);
        transomBar.position.set(0.35, 3.16, 0);
        entGroup.add(transomBar);
        const transomHeaderBar = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 2.64), dm.doorFrame);
        transomHeaderBar.position.set(0.35, 3.555, 0);
        entGroup.add(transomHeaderBar);
        for (const tmz of [-0.84, -0.42, 0.42, 0.84]) {
          const tMuntin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.045), dm.doorFrame);
          tMuntin.position.set(0.345, 3.365, tmz);
          entGroup.add(tMuntin);
        }
        const kickplate = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.20, 2.60), dm.railMetal);
        kickplate.position.set(0.33, 0.94, 0);
        entGroup.add(kickplate);
        for (const hz of [-0.22, 0.22]) {
          const pull = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.04), dm.doorBrass);
          pull.position.set(0.39, 1.94, hz);
          entGroup.add(pull);
        }

        // Era-appropriate overhead entrance hood / pitched awning (skip if building already has a 3D modern canopy on this edge)
        if (!(spec.hasCanopy && bestEdge.len >= 14)) {
          const isAwningStyle = winStyle === 'double_hung' || winStyle === 'tudor_brick' || winStyle === 'brick_punched';
          if (isAwningStyle) {
            const awning = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.10, 4.0), dm.roofFlash);
            awning.position.set(0.92, 3.94, 0);
            awning.rotation.z = -0.24;
            entGroup.add(awning);
            for (const sz of [-1.78, 1.78]) {
              const strut = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.06, 0.06), dm.railMetal);
              strut.position.set(0.62, 3.46, sz);
              strut.rotation.z = 0.52;
              entGroup.add(strut);
            }
          } else {
            const hoodLower = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.18, 4.0), trimMat);
            hoodLower.position.set(0.78, 3.94, 0);
            entGroup.add(hoodLower);
            const hoodUpper = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.16, 4.24), trimMat);
            hoodUpper.position.set(0.86, 4.11, 0);
            entGroup.add(hoodUpper);
            const hoodDripCap = new THREE.Mesh(new THREE.BoxGeometry(1.77, 0.03, 4.30), dm.roofFlash);
            hoodDripCap.position.set(0.905, 4.205, 0);
            entGroup.add(hoodDripCap);
            for (const sz of [-1.75, 1.75]) {
              const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.56, 0.24), trimMat);
              corbel.position.set(0.34, 3.58, sz);
              entGroup.add(corbel);
            }
          }
        }
        // Flanking wall-mounted entrance sconces
        for (const sz of [-1.98, 1.98]) {
          const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.22), dm.sconceGlow);
          sconce.position.set(0.42, 2.85, sz);
          entGroup.add(sconce);
        }
      }

      // 3 Ithaca bluestone entrance steps + top landing: non-overlapping abutted risers with overhanging bullnose nosings
      const landingBaseH = (0.72 - 0.05) - stoopBase;
      const landingW = useVestibule ? 3.86 : 4.20;
      const landingNosingW = useVestibule ? 3.90 : 4.26;
      const landing = new THREE.Mesh(new THREE.BoxGeometry(1.48, landingBaseH, landingW), dm.stepStone);
      landing.position.set(0.76, 0.67 - landingBaseH * 0.5, 0);
      entGroup.add(landing);
      const landingNosing = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.05, landingNosingW), dm.stepStone);
      landingNosing.position.set(0.78, 0.695, 0);
      entGroup.add(landingNosing);
      for (let st = 0; st < 3; st++) {
        const stepTop = 0.22 * (3 - st);
        const riserTop = stepTop - 0.05;
        const stepH = riserTop - stoopBase;
        const riserW = 4.20 - 0.008 * (st + 1);
        const stepX = 1.50 + st * 0.44 + 0.22;
        const stepM = new THREE.Mesh(new THREE.BoxGeometry(0.44, stepH, riserW), dm.stepStone);
        stepM.position.set(stepX, riserTop - stepH * 0.5, 0);
        entGroup.add(stepM);
        const stepNosing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 4.26), dm.stepStone);
        stepNosing.position.set(stepX + 0.02, stepTop - 0.025, 0);
        entGroup.add(stepNosing);
      }

      // Dual metal handrails on both sides of the entrance steps
      for (const rz of [-1.95, 1.95]) {
        const railBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.07), dm.railMetal);
        railBar.position.set(1.92, 1.25, rz);
        railBar.rotation.z = -0.34;
        entGroup.add(railBar);
        for (const [px, py] of [[1.15, 1.05], [1.95, 0.85], [2.72, 0.55]]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.92, 0.06), dm.railMetal);
          post.position.set(px, py, rz);
          entGroup.add(post);
        }
      }

      // Galvanized steel U-loop Cornell bike rack right beside the entrance (individually terrain-grounded on slopes!)
      if (bestEdge.len >= 13) {
        // Level pad seated on its uphill edge so no loop is buried, with its base below the lowest corner
        const rackY = localGroundRange(1.55, 4.2, 1.6, 3.2).max;
        addGroundedBox(dm.stepStone, 1.6, 3.2, 1.55, rackY + 0.1, 4.2);
        for (let bIdx = 0; bIdx < 4; bIdx++) {
          const bz = 3.1 + bIdx * 0.72;
          const uTop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.06), dm.bikeSteel);
          uTop.position.set(1.55, rackY + 0.82, bz);
          entGroup.add(uTop);
          for (const bx of [1.2, 1.9]) {
            const uLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.06), dm.bikeSteel);
            uLeg.position.set(bx, rackY + 0.42, bz);
            entGroup.add(uLeg);
          }
        }
        // Cornell black trash + blue recycling station on the opposite side (grounded to exact slope height)
        for (const [mat, bz] of [[dm.binDark, -3.5], [dm.binBlue, -4.15]]) {
          addGroundedBox(mat, 0.55, 0.55, 1.35, localGroundOffset(1.35, bz) + 0.98, bz);
        }
        // Foundation evergreen hedges flanking the stoop (grounded individually on sloped terrain)
        for (const hz of [-2.75, 2.75]) {
          addGroundedBox(dm.hedge, 0.95, 1.35, 0.68, localGroundOffset(0.68, hz) + 0.825, hz);
        }
      }
      this.group.add(entGroup);

      // 4. Rooftop Mechanical Penthouse / HVAC units on flat/modern campus buildings (validated strictly inside footprint & pad-clear)
      const bNameLow = (b.n || '').toLowerCase();
      const skipHvac = bNameLow.includes('computing and information science')
        || bNameLow.includes('weill hall')
        || bNameLow.includes('klarman')
        || bNameLow.includes('physical sciences');
      if (!skipHvac && (roofStyle === 'flat_parapet' || roofStyle === 'modern_cantilever') && bestEdge.len >= 18) {
        const mechHx = 2.4;
        const mechHz = 3.0;
        const mechR = Math.hypot(mechHx, mechHz);
        const isPadClear = (cx, cz) => {
          for (const u of usedPads) {
            const need = mechR + u.r + 1.0;
            const dx = cx - u.x;
            const dz = cz - u.z;
            if (dx * dx + dz * dz < need * need) return false;
          }
          return true;
        };
        let mechX = mxBase - bestEdge.nx * 5.0;
        let mechZ = mzBase - bestEdge.nz * 5.0;
        let validMech = isBoxInPolygon(pts, mechX, mechZ, mechHx, mechHz, bestEdge.angle) && isPadClear(mechX, mechZ);
        if (!validMech) {
          const cands = findInteriorRoofPoints(pts, mechHx, mechHz, 6, 7.0, bestEdge.angle);
          for (const [fx, fz] of cands) {
            if (isPadClear(fx, fz)) {
              mechX = fx;
              mechZ = fz;
              validMech = true;
              break;
            }
          }
        }
        if (validMech) {
          usedPads.push({ x: mechX, z: mechZ, r: mechR });
          const mechGroup = new THREE.Group();
          mechGroup.position.set(mechX, eaveY + 0.76, mechZ);
          mechGroup.rotation.y = bestEdge.angle;

          const mech = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.1, 5.4), dm.hvac);
          mech.position.y = 1.05;
          mech.castShadow = true;
          mechGroup.add(mech);

          // Overhanging dark metal flashing cap
          const mechCap = new THREE.Mesh(new THREE.BoxGeometry(4.46, 0.18, 5.66), dm.roofFlash);
          mechCap.position.y = 2.18;
          mechCap.castShadow = true;
          mechGroup.add(mechCap);

          // Recessed horizontal intake louver grille strips on opposing faces
          for (const sx of [-2.12, 2.12]) {
            for (const ly of [0.68, 1.08, 1.48]) {
              const lStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 3.8), dm.louverDark);
              lStrip.position.set(sx, ly, 0);
              mechGroup.add(lStrip);
            }
          }

          // Slender exhaust stack with weather cap
          const exStack = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 1.05, 8), dm.roofFlash);
          exStack.position.set(0, 2.75, 1.2);
          exStack.castShadow = true;
          mechGroup.add(exStack);
          const exCap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.20, 8), dm.roofFlash);
          exCap.position.set(0, 3.35, 1.2);
          mechGroup.add(exCap);

          this.group.add(mechGroup);
        }
      }
    }
  }

  _addBespokeBuildingFeatures(b, nameLower, cx, cz, spanX, spanZ, eaveY, trimMat, roofMat, shape = null) {
    if (!nameLower) return;
    if (!this._bespokeGlassMat) {
      this._bespokeGlassMat = new THREE.MeshStandardMaterial({
        color: '#7da4c4',
        emissive: new THREE.Color('#ffb85c'),
        emissiveIntensity: 0,
        roughness: 0.22,
        metalness: 0.48,
        transparent: true,
        opacity: 0.86,
      });
    }
    const glassMat = this._bespokeGlassMat;
    const dm = this._getDetailMats();
    const ensureShape = () => {
      if (shape) return shape;
      const s = new THREE.Shape();
      s.moveTo(b.p[0][0], -b.p[0][1]);
      for (let i = 1; i < b.p.length; i++) s.lineTo(b.p[i][0], -b.p[i][1]);
      s.closePath();
      return s;
    };
    const pushOrientedBox = (arr, bx, by, bz, w, h, d, ux, uz, rx, rz) => {
      const hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
      const pt = (sx, sy, sz) => [
        bx + sx * hw * rx + sz * hd * ux,
        by + sy * hh,
        bz + sx * hw * rz + sz * hd * uz,
      ];
      const v000 = pt(-1, -1, -1), v100 = pt(1, -1, -1), v110 = pt(1, 1, -1), v010 = pt(-1, 1, -1);
      const v001 = pt(-1, -1, 1),  v101 = pt(1, -1, 1),  v111 = pt(1, 1, 1),  v011 = pt(-1, 1, 1);
      const q = (a, c, e, f) => arr.push(...a, ...c, ...e, ...a, ...e, ...f);
      q(v010, v110, v111, v011); // top
      q(v100, v000, v001, v101); // bottom
      q(v001, v101, v111, v011); // front
      q(v100, v000, v010, v110); // back
      q(v000, v001, v011, v010); // left
      q(v101, v100, v110, v111); // right
    };

    if (nameLower.includes('myron taylor')) {
      // Cornell Law School: iconic crenellated Llenroc stone Gothic bell tower with 4 corner pinnacles
      const stoneMat = new THREE.MeshLambertMaterial({ color: '#8e887b' });
      const tower = new THREE.Mesh(new THREE.BoxGeometry(9.5, 16.0, 9.5), stoneMat);
      tower.position.set(cx, eaveY + 7.5, cz);
      tower.castShadow = true;
      this.group.add(tower);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(10.2, 1.4, 10.2), trimMat);
      crown.position.set(cx, eaveY + 15.8, cz);
      this.group.add(crown);
      for (const [ox, oz] of [[-4.4, -4.4], [4.4, -4.4], [-4.4, 4.4], [4.4, 4.4]]) {
        const pin = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.8, 4), trimMat);
        pin.position.set(cx + ox, eaveY + 18.2, cz + oz);
        this.group.add(pin);
      }
    } else if (nameLower.includes('sage hall')) {
      // Johnson School of Management: High Victorian Gothic red-brick central spire + vaulted courtyard glass atrium
      const brickMat = new THREE.MeshLambertMaterial({ color: '#8c3930' });
      const tower = new THREE.Mesh(new THREE.BoxGeometry(7.2, 11.5, 7.2), brickMat);
      tower.position.set(cx, eaveY + 5.5, cz - spanZ * 0.22);
      tower.castShadow = true;
      this.group.add(tower);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(5.2, 11.0, 4), roofMat);
      spire.position.set(cx, eaveY + 16.5, cz - spanZ * 0.22);
      spire.rotation.y = Math.PI / 4;
      this.group.add(spire);
      const atrium = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 22, 12, 1, false, 0, Math.PI), glassMat);
      atrium.rotation.z = Math.PI / 2;
      atrium.position.set(cx, eaveY + 0.8, cz + 4);
      this.group.add(atrium);
      // Arched anodized metallic rib mullions & longitudinal purlins on Sage Hall vaulted atrium
      for (let ri = -2; ri <= 2; ri++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(8.58, 0.14, 6, 18, Math.PI), dm.roofFlash);
        rib.rotation.y = Math.PI / 2;
        rib.position.set(cx + ri * 4.8, eaveY + 0.8, cz + 4);
        this.group.add(rib);
      }
      const sageRidge = new THREE.Mesh(new THREE.BoxGeometry(22.2, 0.20, 0.24), dm.roofFlash);
      sageRidge.position.set(cx, eaveY + 0.8 + 8.58, cz + 4);
      this.group.add(sageRidge);
      for (const side of [-1, 1]) {
        const purlin = new THREE.Mesh(new THREE.BoxGeometry(22.2, 0.14, 0.16), dm.railMetal);
        purlin.position.set(cx, eaveY + 0.8 + 8.58 * 0.7071, cz + 4 + side * 8.58 * 0.7071);
        this.group.add(purlin);
      }
    } else if (nameLower.includes('klarman')) {
      // Klarman Hall: soaring white-steel & glass vaulted humanities atrium roof with arched metallic rib mullions
      const kLen = Math.min(34, spanZ * 0.55);
      const vault = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, kLen, 14, 1, false, 0, Math.PI), glassMat);
      vault.rotation.x = Math.PI / 2;
      vault.position.set(cx, eaveY + 0.6, cz);
      this.group.add(vault);
      const kRibs = 5;
      for (let ri = 0; ri < kRibs; ri++) {
        const frac = (ri / (kRibs - 1)) - 0.5;
        const rib = new THREE.Mesh(new THREE.TorusGeometry(7.58, 0.14, 6, 18, Math.PI), dm.roofFlash);
        rib.rotation.z = -Math.PI / 2;
        rib.position.set(cx, eaveY + 0.6, cz + frac * (kLen - 1.2));
        this.group.add(rib);
      }
      const klarmanCrown = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, kLen + 0.2), dm.roofFlash);
      klarmanCrown.position.set(cx + 7.58, eaveY + 0.6, cz);
      this.group.add(klarmanCrown);
      for (const side of [-1, 1]) {
        const purlin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, kLen + 0.2), dm.railMetal);
        purlin.position.set(cx + 7.58 * 0.7071, eaveY + 0.6 + side * 7.58 * 0.7071, cz);
        this.group.add(purlin);
      }
    } else if (nameLower.includes('physical sciences')) {
      // Physical Sciences Building: iconic curved glass atrium roof with arched anodized rib mullions & purlins
      const vault = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, 26, 14, 1, false, 0, Math.PI), glassMat);
      vault.rotation.z = Math.PI / 2;
      vault.position.set(cx, eaveY + 0.8, cz);
      this.group.add(vault);
      for (let ri = -2; ri <= 2; ri++) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(8.28, 0.14, 6, 18, Math.PI), dm.roofFlash);
        rib.rotation.y = Math.PI / 2;
        rib.position.set(cx + ri * 5.8, eaveY + 0.8, cz);
        this.group.add(rib);
      }
      const psbRidge = new THREE.Mesh(new THREE.BoxGeometry(26.2, 0.20, 0.24), dm.roofFlash);
      psbRidge.position.set(cx, eaveY + 0.8 + 8.28, cz);
      this.group.add(psbRidge);
      for (const side of [-1, 1]) {
        const purlin = new THREE.Mesh(new THREE.BoxGeometry(26.2, 0.14, 0.16), dm.railMetal);
        purlin.position.set(cx, eaveY + 0.8 + 8.28 * 0.7071, cz + side * 8.28 * 0.7071);
        this.group.add(purlin);
      }
    } else if (nameLower.includes('weill hall')) {
      // Richard Meier footprint-conformal white porcelain-enamel brise-soleil roof frame + slim perimeter columns
      const whiteMat = new THREE.MeshStandardMaterial({ color: '#f3f5f8', roughness: 0.38, metalness: 0.18 });
      const bShape = ensureShape();
      const frameGeo = new THREE.ExtrudeGeometry(bShape, {
        depth: 0.42,
        bevelEnabled: true,
        bevelThickness: 0.12,
        bevelSize: 0.55,
        bevelSegments: 1,
      });
      frameGeo.rotateX(-Math.PI / 2);
      const frameMesh = new THREE.Mesh(frameGeo, whiteMat);
      frameMesh.position.y = eaveY + 1.85;
      frameMesh.castShadow = true;
      frameMesh.receiveShadow = true;
      this.group.add(frameMesh);

      // Perimeter slim white columns along b.p vertices & long edges (merged into one BufferGeometry)
      const colPos = [];
      const pts = b.p;
      const n = pts.length;
      const colY = eaveY + 1.28;
      const colH = 1.26;
      for (let i = 0; i < n; i++) {
        const [x0, z0] = pts[i];
        const [x1, z1] = pts[(i + 1) % n];
        pushOrientedBox(colPos, x0, colY, z0, 0.28, colH, 0.28, 0, 1, 1, 0);
        const segLen = Math.hypot(x1 - x0, z1 - z0);
        if (segLen >= 10) {
          const steps = Math.max(2, Math.floor(segLen / 7.5));
          for (let s = 1; s < steps; s++) {
            const t = s / steps;
            pushOrientedBox(colPos, x0 + (x1 - x0) * t, colY, z0 + (z1 - z0) * t, 0.26, colH, 0.26, 0, 1, 1, 0);
          }
        }
      }
      if (colPos.length) {
        const colGeo = new THREE.BufferGeometry();
        colGeo.setAttribute('position', new THREE.Float32BufferAttribute(colPos, 3));
        colGeo.computeVertexNormals();
        const colMesh = new THREE.Mesh(colGeo, whiteMat);
        colMesh.castShadow = true;
        this.group.add(colMesh);
      }
    } else if (nameLower.includes('computing and information science')) {
      // 2025-2026 Bowers CIS Building (Leers Weinzapfel): footprint-conformal upper crown,
      // alternating faceted light-metal fin ribbon & warm CLT mass-timber underside soffit strictly following b.p!
      const metalMat = new THREE.MeshStandardMaterial({ color: '#dce2e8', roughness: 0.34, metalness: 0.56 });
      const membraneMat = new THREE.MeshStandardMaterial({ color: '#353a42', roughness: 0.86, metalness: 0.08, side: THREE.DoubleSide });
      const timberMat = new THREE.MeshStandardMaterial({ color: '#b98a58', roughness: 0.78, metalness: 0.04 });
      const pts = b.p;
      const n = pts.length;
      const bShape = ensureShape();

      // (1) Crisp 1.55m-tall brushed aluminum parapet/clerestory band extruded directly from b.p + dark cap membrane
      const bandGeo = createWallRingGeometry(pts, eaveY + 0.70, 1.55, 16, 4, { enableAO: false });
      const bandMesh = new THREE.Mesh(bandGeo, metalMat);
      bandMesh.castShadow = true;
      bandMesh.receiveShadow = true;
      this.group.add(bandMesh);

      const capGeo = new THREE.ShapeGeometry(bShape);
      capGeo.rotateX(-Math.PI / 2);
      const capMesh = new THREE.Mesh(capGeo, membraneMat);
      capMesh.position.y = eaveY + 2.26;
      capMesh.receiveShadow = true;
      this.group.add(capMesh);

      // (2) Faceted light-metal fin blades (every ~2.6m, height 2.35m) + warm CLT soffit along every edge >= 6m
      let area = 0;
      for (let i = 0; i < n; i++) {
        const [x0, z0] = pts[i];
        const [x1, z1] = pts[(i + 1) % n];
        area += (x0 * z1 - x1 * z0);
      }
      const flip = area < 0;
      const finPos = [];
      const soffitPos = [];
      let finIdx = 0;
      for (let i = 0; i < n; i++) {
        const p0 = pts[i];
        const p1 = pts[(i + 1) % n];
        const [x0, z0] = flip ? p1 : p0;
        const [x1, z1] = flip ? p0 : p1;
        const dx = x1 - x0;
        const dz = z1 - z0;
        const segLen = Math.hypot(dx, dz);
        if (segLen < 6.0) continue;
        const tx = dx / segLen;
        const tz = dz / segLen;
        // Outward normal for CCW polygon
        const nx = dz / segLen;
        const nz = -dx / segLen;

        // Warm CLT mass-timber underside soffit strip along perimeter eave overhang
        const mx = (x0 + x1) * 0.5 + nx * 0.38;
        const mz = (z0 + z1) * 0.5 + nz * 0.38;
        pushOrientedBox(soffitPos, mx, eaveY - 0.14, mz, 0.96, 0.22, segLen + 0.4, tx, tz, nx, nz);

        // Alternating angled light-metal fin blades spaced every ~2.6m, height 2.35m
        const count = Math.max(2, Math.floor((segLen - 1.2) / 2.6));
        for (let fi = 0; fi <= count; fi++) {
          const dist = 0.8 + (fi / Math.max(1, count)) * (segLen - 1.6);
          const fx = x0 + tx * dist + nx * 0.42;
          const fz = z0 + tz * dist + nz * 0.42;
          const yaw = (finIdx++ % 2 === 0 ? 1 : -1) * 0.38; // alternating +/-22 deg faceted angle
          const ca = Math.cos(yaw);
          const sa = Math.sin(yaw);
          const rnx = nx * ca - tx * sa;
          const rnz = nz * ca - tz * sa;
          const rtx = tx * ca + nx * sa;
          const rtz = tz * ca + nz * sa;
          pushOrientedBox(finPos, fx, eaveY + 1.32, fz, 0.58, 2.35, 0.14, rtx, rtz, rnx, rnz);
        }
      }
      if (finPos.length) {
        const finGeo = new THREE.BufferGeometry();
        finGeo.setAttribute('position', new THREE.Float32BufferAttribute(finPos, 3));
        finGeo.computeVertexNormals();
        const finMesh = new THREE.Mesh(finGeo, metalMat);
        finMesh.castShadow = true;
        finMesh.receiveShadow = true;
        this.group.add(finMesh);
      }
      if (soffitPos.length) {
        const sofGeo = new THREE.BufferGeometry();
        sofGeo.setAttribute('position', new THREE.Float32BufferAttribute(soffitPos, 3));
        sofGeo.computeVertexNormals();
        const sofMesh = new THREE.Mesh(sofGeo, timberMat);
        sofMesh.receiveShadow = true;
        this.group.add(sofMesh);
      }
    } else if (nameLower.includes('martha van rensselaer')) {
      // Georgian Revival white wooden octagonal cupola with copper dome (anchored strictly on interior roof deck!)
      const mvrPt = findInteriorRoofPoint(b.p, 3.0, 3.0) || [cx, cz];
      const whiteMat = new THREE.MeshLambertMaterial({ color: '#f2eee4' });
      const copperTex = this._roofTextures?.copper;
      const copperMat = new THREE.MeshStandardMaterial({
        color: '#4d8a76',
        map: copperTex?.map || null,
        bumpMap: copperTex?.bumpMap || null,
        bumpScale: 0.08,
        roughnessMap: copperTex?.roughnessMap || null,
        roughness: 1.0,
        metalness: 0.48,
      });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 4.4, 8), whiteMat);
      base.position.set(mvrPt[0], eaveY + 4.8, mvrPt[1]);
      this.group.add(base);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.5, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), copperMat);
      dome.position.set(mvrPt[0], eaveY + 7.0, mvrPt[1]);
      this.group.add(dome);
    } else if (nameLower.includes('barnes hall')) {
      // Richardsonian Romanesque red-brick corner bell tower with steep slate spire
      const brickMat = new THREE.MeshLambertMaterial({ color: '#8b4037' });
      const tower = new THREE.Mesh(new THREE.BoxGeometry(5.6, 9.5, 5.6), brickMat);
      tower.position.set(cx - spanX * 0.25, eaveY + 4.5, cz - spanZ * 0.25);
      this.group.add(tower);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(4.2, 8.5, 4), roofMat);
      spire.position.set(cx - spanX * 0.25, eaveY + 13.5, cz - spanZ * 0.25);
      spire.rotation.y = Math.PI / 4;
      this.group.add(spire);
    } else if (nameLower.includes('teagle')) {
      // Teagle Hall (1954 restrained Collegiate Gothic Llenroc stone Cornell Athletics): limestone front portico facing Campus Rd,
      // wide 5-step granite entrance stairs with triple bronze handrails, rooftop octagonal cupola + Llenroc stone chimneys!
      const stoneChimneyMat = new THREE.MeshLambertMaterial({ color: '#8d8678' });
      const graniteMat = new THREE.MeshLambertMaterial({ color: '#9c9b95' });
      const bronzeMat = new THREE.MeshStandardMaterial({ color: '#5c4b37', roughness: 0.35, metalness: 0.72 });
      const gy = this.terrain.getHeight(cx, cz - spanZ * 0.5);

      // Rooftop Georgian octagonal cupola + slate dome + gold spire
      const cupBase = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.2, 5.8), trimMat);
      cupBase.position.set(cx, eaveY + 1.6, cz);
      this.group.add(cupBase);
      const cupDrum = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 3.6, 8), trimMat);
      cupDrum.position.set(cx, eaveY + 4.9, cz);
      this.group.add(cupDrum);
      const cupDome = new THREE.Mesh(new THREE.SphereGeometry(2.35, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), roofMat);
      cupDome.position.set(cx, eaveY + 6.7, cz);
      this.group.add(cupDome);
      const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 2.6, 6), bronzeMat);
      finial.position.set(cx, eaveY + 10.1, cz);
      this.group.add(finial);
      // Twin Llenroc stone end chimneys with limestone caps
      for (const ox of [-spanX * 0.34, spanX * 0.34]) {
        const ch = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5.5, 2.2), stoneChimneyMat);
        ch.position.set(cx + ox, eaveY + 2.6, cz);
        this.group.add(ch);
      }
      // Monumental Campus Rd (north) Limestone Portico with 4 fluted columns, pediment & 5 granite steps + bronze rails
      const portZ = cz - spanZ * 0.5 - 2.6;
      const portBase = this._groundRange(cx - 7.6, cx + 7.6, portZ - 4.9, portZ - 1.2).min - FOOTING;
      const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(16.0, 1.4, 5.6), trimMat);
      porticoRoof.position.set(cx, gy + 9.4, portZ);
      this.group.add(porticoRoof);
      for (const ox of [-6.0, -2.0, 2.0, 6.0]) {
        const colH = Math.max(8.2, gy + 9.1 - portBase);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, colH, 12), trimMat);
        col.position.set(cx + ox, gy + 9.1 - colH * 0.5, portZ - 1.8);
        col.castShadow = true;
        this.group.add(col);
      }
      for (let s = 0; s < 5; s++) {
        const stepTop = 0.24 * (5 - s);
        const sh = Math.max(stepTop + 0.65, gy + stepTop - portBase);
        const step = new THREE.Mesh(new THREE.BoxGeometry(15.2, sh, 0.55), graniteMat);
        step.position.set(cx, gy + stepTop - sh * 0.5, portZ - 2.6 - s * 0.5);
        this.group.add(step);
      }
      for (const ox of [-6.8, 0, 6.8]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.0), bronzeMat);
        rail.position.set(cx + ox, gy + 1.55, portZ - 3.6);
        rail.rotation.x = 0.36;
        this.group.add(rail);
      }
    } else if (nameLower.includes('mcclintock') || nameLower.includes('hu shih') || nameLower.includes('ruth bader')) {
      // 2022 North Campus Residential Expansion (McClintock, Hu Shih, RBG):
      // Crisp cantilevered dark-bronze entry canopy, 3-step bluestone terrace + ADA ramp with brushed-steel railings,
      // covered 8-loop bike rack corral & courtyard wood-slat benches!
      const bronzeMat = new THREE.MeshStandardMaterial({ color: '#383635', roughness: 0.35, metalness: 0.72 });
      const steelMat = new THREE.MeshStandardMaterial({ color: '#c4cbd2', roughness: 0.28, metalness: 0.85 });
      const stoneMat = new THREE.MeshLambertMaterial({ color: '#9c9d96' });
      const woodMat = new THREE.MeshLambertMaterial({ color: '#8f5f39' });
      const gy = this.terrain.getHeight(cx, cz + spanZ * 0.5 + 2.0);
      const ez = cz + spanZ * 0.5 + 1.6;
      const terraceBase = Math.min(gy, this._groundRange(cx - 4.9, cx + 4.9, ez - 1.9, ez + 2.7).min) - FOOTING;
      // Concrete pad whose top stays at topY while its base is buried below its lowest corner
      const addPad = (px, pz, w, d, topY) => {
        const base = this._groundRange(px - w * 0.5, px + w * 0.5, pz - d * 0.5, pz + d * 0.5).min - FOOTING;
        const h = Math.max(0.3, topY - base);
        const pad = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stoneMat);
        pad.position.set(px, topY - h * 0.5, pz);
        pad.receiveShadow = true;
        this.group.add(pad);
      };

      // Glass lobby pavilion & cantilevered dark-bronze canopy
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.38, 4.4), bronzeMat);
      canopy.position.set(cx, gy + 4.4, ez);
      this.group.add(canopy);
      const vestH = gy + 4.2 - terraceBase;
      const vestibule = new THREE.Mesh(new THREE.BoxGeometry(9.6, vestH, 2.2), glassMat);
      vestibule.position.set(cx, gy + 4.2 - vestH * 0.5, ez - 0.8);
      this.group.add(vestibule);
      // 3-step bluestone terrace + dual brushed-steel handrails with subsurface grounding skirt
      for (let s = 0; s < 3; s++) {
        const stepTop = 0.22 * (3 - s);
        const sh = Math.max(stepTop + 0.65, gy + stepTop - terraceBase);
        const st = new THREE.Mesh(new THREE.BoxGeometry(9.8, sh, 0.52), stoneMat);
        st.position.set(cx, gy + stepTop - sh * 0.5, ez + 1.4 + s * 0.48);
        this.group.add(st);
      }
      for (const ox of [-4.6, 0, 4.6]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 2.1), steelMat);
        rail.position.set(cx + ox, gy + 1.25, ez + 2.0);
        rail.rotation.x = -0.34;
        this.group.add(rail);
        for (const dz of [1.2, 2.7]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.06), steelMat);
          post.position.set(cx + ox, gy + 0.75, ez + dz);
          this.group.add(post);
        }
      }
      // Dedicated 8-loop stainless bike rack corral + courtyard benches
      for (let bIdx = 0; bIdx < 8; bIdx++) {
        const bx = cx + 7.2 + bIdx * 0.85;
        const loopY = this.terrain.getHeight(bx, ez + 1.8);
        addPad(bx, ez + 1.8, 0.86, 1.3, loopY + 0.08);
        const loopTop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.82), steelMat);
        loopTop.position.set(bx, loopY + 0.85, ez + 1.8);
        this.group.add(loopTop);
        for (const dz of [1.4, 2.2]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.82, 0.06), steelMat);
          leg.position.set(bx, loopY + 0.42, ez + dz);
          this.group.add(leg);
        }
      }
      for (const ox of [-8.2, -11.4]) {
        const benchY = this.terrain.getHeight(cx + ox, ez + 2.4);
        addPad(cx + ox, ez + 2.4, 2.6, 1.1, benchY + 0.1);
        const bench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.62, 0.65), woodMat);
        bench.position.set(cx + ox, benchY + 0.38, ez + 2.4);
        this.group.add(bench);
      }
    } else if (nameLower.includes('fuertes observatory')) {
      // Fuertes Observatory (1917): iconic silver-gray hemispherical rotating telescope dome on brick drum
      const domeMetal = new THREE.MeshStandardMaterial({ color: '#b8c0c8', roughness: 0.34, metalness: 0.65 });
      const slitMat = new THREE.MeshStandardMaterial({ color: '#3a4048', roughness: 0.5, metalness: 0.4 });
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.5, 2.2, 16), trimMat);
      drum.position.set(cx, eaveY + 2.2, cz);
      drum.castShadow = true;
      this.group.add(drum);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(4.35, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), domeMetal);
      dome.position.set(cx, eaveY + 3.2, cz);
      dome.castShadow = true;
      this.group.add(dome);
      const slit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.2, 4.5), slitMat);
      slit.position.set(cx, eaveY + 5.1, cz + 1.5);
      this.group.add(slit);
    } else if (nameLower.includes('goldwin smith')) {
      // Goldwin Smith Hall (1906, Carrere & Hastings): long central rooftop clerestory skylight monitor
      const skyBase = new THREE.Mesh(new THREE.BoxGeometry(10.0, 2.2, Math.min(62, spanZ * 0.52)), trimMat);
      skyBase.position.set(cx, eaveY + 5.4, cz);
      this.group.add(skyBase);
      const skyGlass = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.4, Math.min(58, spanZ * 0.48)), glassMat);
      skyGlass.position.set(cx, eaveY + 6.9, cz);
      this.group.add(skyGlass);
    } else if (nameLower.includes('mcgraw hall') || nameLower.includes('white hall') || nameLower.includes('morrill hall')) {
      // Stone Row Second Empire landmarks: iconic raised central mansard pavilion tower
      const stoneMat = new THREE.MeshLambertMaterial({ color: '#8e897e' });
      const pav = new THREE.Mesh(new THREE.BoxGeometry(11.5, 4.6, 13.5), stoneMat);
      pav.position.set(cx, eaveY + 3.2, cz);
      pav.castShadow = true;
      this.group.add(pav);
      const pavCornice = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.7, 14.4), trimMat);
      pavCornice.position.set(cx, eaveY + 5.6, cz);
      this.group.add(pavCornice);
      const pavCap = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 7.6, 3.8, 4), roofMat);
      pavCap.rotation.y = Math.PI / 4;
      pavCap.position.set(cx, eaveY + 7.7, cz);
      pavCap.castShadow = true;
      this.group.add(pavCap);
    } else if (nameLower.includes('warren hall')) {
      // Warren Hall (1933, Ag Quad): Beaux-Arts rooftop limestone lantern/cupola with glowing lantern windows, pilasters & verdigris spire
      const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.4, 5.2), trimMat);
      base.position.set(cx, eaveY + 5.2, cz);
      this.group.add(base);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.2, 3.2, 8), trimMat);
      drum.position.set(cx, eaveY + 7.8, cz);
      this.group.add(drum);
      // Night-glowing arched lantern windows & classical corner pilasters around the octagonal drum
      for (let i = 0; i < 8; i++) {
        const winAng = ((i + 0.5) / 8) * Math.PI * 2;
        const winPane = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.85, 0.14), glassMat);
        winPane.position.set(cx + Math.cos(winAng) * 2.08, eaveY + 7.8, cz + Math.sin(winAng) * 2.08);
        winPane.rotation.y = -winAng + Math.PI / 2;
        this.group.add(winPane);
        const pilAng = (i / 8) * Math.PI * 2;
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.3, 0.28), trimMat);
        pil.position.set(cx + Math.cos(pilAng) * 2.18, eaveY + 7.8, cz + Math.sin(pilAng) * 2.18);
        pil.rotation.y = -pilAng;
        this.group.add(pil);
      }
      const cornice = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.38, 0.34, 8), trimMat);
      cornice.position.set(cx, eaveY + 9.48, cz);
      this.group.add(cornice);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.6, 8), roofMat);
      cap.position.set(cx, eaveY + 10.85, cz);
      this.group.add(cap);
      const verdigrisMat = new THREE.MeshStandardMaterial({ color: '#4a8b78', roughness: 0.42, metalness: 0.48 });
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), verdigrisMat);
      orb.position.set(cx, eaveY + 12.25, cz);
      this.group.add(orb);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.1, 2.1, 8), verdigrisMat);
      spire.position.set(cx, eaveY + 13.35, cz);
      this.group.add(spire);
    }
  }

  // Spatial hash of every street, walkway, bridge & stair segment. Returns true when (x, z) lies within
  // `clear` metres of a paved edge (clear must stay <= 6)
  _createPavementIndex() {
    const CELL = 16;
    const MAX_CLEAR = 6;
    const grid = new Map();
    const key = (i, j) => i * 4096 + j;
    const addLine = (pts, halfW) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, az] = pts[i];
        const [bx, bz] = pts[i + 1];
        const pad = halfW + MAX_CLEAR;
        const seg = { ax, az, dx: bx - ax, dz: bz - az, halfW };
        const i1 = Math.floor((Math.max(ax, bx) + pad) / CELL);
        const j1 = Math.floor((Math.max(az, bz) + pad) / CELL);
        for (let gi = Math.floor((Math.min(ax, bx) - pad) / CELL); gi <= i1; gi++) {
          for (let gj = Math.floor((Math.min(az, bz) - pad) / CELL); gj <= j1; gj++) {
            const k = key(gi, gj);
            if (!grid.has(k)) grid.set(k, []);
            grid.get(k).push(seg);
          }
        }
      }
    };
    for (const r of this.data.roads) {
      if (!r.p || r.p.length < 2) continue;
      const isRoad = (r.k || '').startsWith('road');
      addLine(r.p, (isRoad ? r.w || 7.0 : Math.max(1.8, Math.min(r.w || 2.4, 3.2))) * 0.5);
    }
    for (const st of this.data.steps || []) {
      if (st.p && st.p.length > 1) addLine(st.p, (st.w || 2.6) * 0.5 + 0.32);
    }

    return (x, z, clear) => {
      const segs = grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
      if (!segs) return false;
      for (const s of segs) {
        const len2 = s.dx * s.dx + s.dz * s.dz;
        const t = len2 > 0 ? Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (z - s.az) * s.dz) / len2)) : 0;
        if (Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t) < s.halfW + clear) return true;
      }
      return false;
    };
  }

  // Static trunk + crown templates per species (origin = ground line, trunks run below it into the slope)
  _createTreeTemplates() {
    const merge = (parts) => {
      const flat = parts.map((g) => {
        const f = g.index ? g.toNonIndexed() : g;
        f.deleteAttribute('uv');
        return f;
      });
      const merged = mergeGeometries(flat);
      merged.computeVertexNormals();
      return merged;
    };
    const ROOT = 0.9;
    const trunk = (rTop, rBase, h, sides = 7) => {
      const g = new THREE.CylinderGeometry(rTop, rBase, h + ROOT, sides, 1, true);
      g.translate(0, (h - ROOT) * 0.5, 0);
      return g;
    };
    const limb = (from, to, rTop, rBase) => {
      const a = new THREE.Vector3(...from);
      const dir = new THREE.Vector3(...to).sub(a);
      const len = dir.length();
      const g = new THREE.CylinderGeometry(rTop, rBase, len, 5, 1, true);
      g.translate(0, len * 0.5, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
      g.translate(...from);
      return g;
    };
    const lobe = (r, squash, x, y, z) => {
      const g = new THREE.IcosahedronGeometry(r, 1);
      g.scale(1, squash, 1);
      g.translate(x, y, z);
      return g;
    };
    // Tapered conifer tier whose outer boughs droop below its hub
    const tier = (r, h, y, turn) => {
      const g = new THREE.ConeGeometry(r, h, 9, 2);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const f = Math.hypot(pos.getX(i), pos.getZ(i)) / r;
        pos.setY(i, pos.getY(i) - f * f * h * 0.17);
      }
      g.rotateY(turn);
      g.translate(0, y + h * 0.5, 0);
      return g;
    };

    const elmLimbs = [
      [2.5, 7.6, 0.5],
      [-1.5, 7.9, 2.1],
      [-1.1, 7.7, -2.2],
    ];
    return {
      hemlock: {
        trunk: merge([trunk(0.12, 0.36, 7.6)]),
        crown: merge([
          tier(2.75, 3.7, 1.7, 0),
          tier(2.2, 3.4, 3.9, 0.35),
          tier(1.6, 3.0, 6.0, 0.7),
          tier(0.95, 2.6, 8.0, 1.05),
        ]),
      },
      elm: {
        trunk: merge([
          trunk(0.36, 0.44, 4.4, 8),
          limb([0, -ROOT, 0], [0, 1.1, 0], 0.4, 0.78),
          ...elmLimbs.map((to) => limb([0, 4.1, 0], to, 0.14, 0.3)),
        ]),
        crown: merge([
          lobe(2.7, 0.66, 2.6, 8.4, 0.5),
          lobe(2.6, 0.68, -1.6, 8.7, 2.2),
          lobe(2.6, 0.66, -1.2, 8.5, -2.3),
          lobe(2.8, 0.7, 0.1, 9.9, 0),
        ]),
      },
      maple: {
        trunk: merge([trunk(0.24, 0.42, 3.8)]),
        crown: merge([
          lobe(3.0, 0.95, 0, 5.9, 0),
          lobe(2.1, 0.9, 1.7, 4.9, 1.0),
          lobe(2.0, 0.9, -1.5, 4.8, -1.1),
        ]),
      },
      ornamental: {
        trunk: merge([trunk(0.11, 0.2, 2.1, 6)]),
        crown: merge([lobe(1.55, 0.85, 0, 3.0, 0), lobe(1.1, 0.85, 0.8, 2.6, 0.5)]),
      },
    };
  }

  _buildTrees() {
    let seed = 1865;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const terrain = this.terrain;
    const waterDistance = (x, z) => terrain.getWaterDistance?.(x, z) ?? Infinity;
    const slopeAt = (x, z) => terrain.getSlope?.(x, z) ?? 0;
    const onPavement = this._createPavementIndex();
    const greens = this.data.greens.filter((g) => g.p && g.p.length >= 3);
    const playingFields = greens.filter((g) => /field|court/i.test(g.n || '')).map((g) => g.p);

    // Every footprint, including the hand-modelled hero halls that register no collider here
    const footprints = this.data.buildings.filter((b) => b.p && b.p.length >= 3).map((b) => {
      const xs = b.p.map((q) => q[0]);
      const zs = b.p.map((q) => q[1]);
      return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
    });
    const nearBuilding = (x, z, pad) =>
      footprints.some((c) => x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad);

    const isBlocked = (x, z, pad = 4, paveClear = 1.2) => {
      if (terrain._inBounds && !terrain._inBounds(x, z, 6)) return true;
      if (x > -24 && x < 55 && z > -240 && z < -30) return true;
      if (x > 445 && x < 560 && z > 350 && z < 515) return true;
      if (Math.hypot(x - 248, z + 515) < 22) return true;
      if (Math.hypot(x + 36, z - 48) < 28) return true;
      if (waterDistance(x, z) < 4.5 || slopeAt(x, z) > 0.92) return true;
      if (onPavement(x, z, paveClear)) return true;
      if (playingFields.some((p) => isPointInPolygon(p, x, z))) return true;
      return nearBuilding(x, z, pad);
    };

    // Talus boulders were placed before trails, stairs & foundations were known: clear any that overlap them
    terrain.removeGorgeOutcrops?.((x, z, r) => onPavement(x, z, r + 0.3) || nearBuilding(x, z, r));

    const pick = (list) => list[Math.floor(rand() * list.length)];
    const anywhere = () => [-660 + rand() * 1520, -900 + rand() * 1680];
    const inBox = (x0, x1, z0, z1) => [x0 + rand() * (x1 - x0), z0 + rand() * (z1 - z0)];

    const avenueSegs = [];
    for (const r of this.data.roads) {
      // Feeney Way is the present-day name of East Avenue
      if (r.k !== 'road' || !/^(Central Avenue|East Avenue|Feeney Way|Tower Road|Garden Avenue)$/.test(r.n || '')) continue;
      for (let i = 0; i < r.p.length - 1; i++) {
        const [ax, az] = r.p[i];
        const [bx, bz] = r.p[i + 1];
        const len = Math.hypot(bx - ax, bz - az);
        if (len > 1) avenueSegs.push({ ax, az, dx: (bx - ax) / len, dz: (bz - az) / len, len, halfW: (r.w || 7) * 0.5 });
      }
    }
    const avenueLen = avenueSegs.reduce((sum, s) => sum + s.len, 0);
    const alongAvenue = () => {
      let d = rand() * avenueLen;
      const s = avenueSegs.find((a) => (d -= a.len) <= 0) || avenueSegs[avenueSegs.length - 1];
      const t = rand() * s.len;
      const off = (s.halfW + 2.8 + rand() * 4) * (rand() > 0.5 ? 1 : -1);
      return [s.ax + s.dx * t - s.dz * off, s.az + s.dz * t + s.dx * off];
    };
    const quads = greens.filter((g) => /quad|rawlings green|minn's garden/i.test(g.n || ''));
    const lawns = greens.filter((g) => /quad|rawlings green|libe slope/i.test(g.n || ''));
    const onLawn = () => {
      const g = pick(lawns);
      const xs = g.p.map((q) => q[0]);
      const zs = g.p.map((q) => q[1]);
      const pt = inBox(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs));
      return isPointInPolygon(g.p, pt[0], pt[1]) ? pt : null;
    };
    const quadEdge = () => {
      const pts = pick(quads).p;
      const i = Math.floor(rand() * pts.length);
      const [ax, az] = pts[i];
      const [bx, bz] = pts[(i + 1) % pts.length];
      const t = rand();
      return [ax + (bx - ax) * t + (rand() - 0.5) * 9, az + (bz - az) * t + (rand() - 0.5) * 9];
    };
    const besideBuilding = (near, far) => {
      const c = pick(footprints);
      const [x, z] = inBox(c.minX - far, c.maxX + far, c.minZ - far, c.maxZ + far);
      const inside = x > c.minX - near && x < c.maxX + near && z > c.minZ - near && z < c.maxZ + near;
      return inside ? null : [x, z];
    };
    // Maples gather in loose groves of about five trees among campus & neighbourhood buildings
    let grove = null;
    let groveLeft = 0;
    const inGrove = () => {
      if (groveLeft-- <= 0 || !grove) {
        grove = besideBuilding(9, 34);
        groveLeft = 5;
        return grove;
      }
      return [grove[0] + (rand() - 0.5) * 34, grove[1] + (rand() - 0.5) * 34];
    };

    const species = [
      {
        key: 'hemlock',
        count: 260,
        radius: 2.7,
        scale: [0.85, 0.75],
        pad: 4,
        propose: anywhere,
        accept: (x, z, i) => {
          const wd = waterDistance(x, z);
          return wd < 34 || (i % 4 === 0 && slopeAt(x, z) >= 0.24);
        },
        tint: (c) => c.setHSL(0.31 + rand() * 0.05, 0.36 + rand() * 0.12, 0.05 + rand() * 0.035),
      },
      {
        key: 'elm',
        count: 180,
        radius: 4.6,
        scale: [0.9, 0.45],
        pad: 5.5,
        propose: (i) => {
          if (i % 9 < 4 && avenueSegs.length) return alongAvenue();
          if (i % 9 < 6) return inBox(-62, 86, -322, -4);
          if (i % 9 < 7) return inBox(434, 652, -132, -42);
          return lawns.length ? onLawn() : anywhere();
        },
        accept: (x, z) => slopeAt(x, z) < 0.5,
        tint: (c) => c.setHSL(0.235 + rand() * 0.075, 0.36 + rand() * 0.1, 0.2 + rand() * 0.08),
      },
      {
        key: 'maple',
        count: 270,
        radius: 3.4,
        scale: [0.75, 0.6],
        pad: 4,
        propose: inGrove,
        accept: (x, z) => slopeAt(x, z) < 0.6,
        tint: (c) => {
          const r = rand();
          if (r < 0.46) c.setHSL(0.24 + rand() * 0.06, 0.42, 0.24 + rand() * 0.08);
          else if (r < 0.68) c.set('#c98a2c');
          else if (r < 0.85) c.set('#b85824');
          else c.set('#a62e26');
          return c.multiplyScalar(0.88 + rand() * 0.24);
        },
      },
      {
        key: 'ornamental',
        count: 110,
        radius: 1.7,
        scale: [0.85, 0.5],
        pad: 2.5,
        propose: (i) => (i % 3 < 2 && quads.length ? quadEdge() : besideBuilding(3, 10)),
        accept: (x, z) => slopeAt(x, z) < 0.45,
        tint: (c) =>
          rand() < 0.22
            ? c.setHSL(0.965 + rand() * 0.02, 0.32, 0.3 + rand() * 0.06)
            : c.setHSL(0.22 + rand() * 0.08, 0.4, 0.27 + rand() * 0.08),
      },
    ];

    this.foliageMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.86,
      flatShading: true,
    });
    this._patchCanopyWind(this.foliageMat);
    const barkMat = new THREE.MeshStandardMaterial({ color: '#4d3b2b', roughness: 0.94 });
    const darkBarkMat = new THREE.MeshStandardMaterial({ color: '#33281f', roughness: 0.96 });

    const templates = this._createTreeTemplates();
    const placed = [];
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    for (const sp of species) {
      const own = [];
      for (let attempt = 0; attempt < 60000 && own.length < sp.count; attempt++) {
        const pt = sp.propose(attempt);
        if (!pt) continue;
        const [x, z] = pt;
        if (!sp.accept(x, z, attempt) || isBlocked(x, z, sp.pad)) continue;
        const scale = sp.scale[0] + rand() * sp.scale[1];
        const radius = sp.radius * scale;
        if (placed.some((q) => Math.hypot(q.x - x, q.z - z) < (q.radius + radius) * 0.72)) continue;
        const tree = { x, z, y: terrain.getHeight(x, z), scale, radius, rot: rand() * Math.PI * 2 };
        own.push(tree);
        placed.push(tree);
      }
      if (!own.length) continue;

      const { trunk, crown } = templates[sp.key];
      const trunks = new THREE.InstancedMesh(trunk, sp.key === 'hemlock' ? darkBarkMat : barkMat, own.length);
      const crowns = new THREE.InstancedMesh(crown, this.foliageMat, own.length);
      trunks.name = `trees-${sp.key}-trunks`;
      crowns.name = `trees-${sp.key}-crowns`;
      trunks.castShadow = true;
      crowns.castShadow = true;
      crowns.receiveShadow = true;
      own.forEach((p, i) => {
        dummy.position.set(p.x, p.y - 0.45, p.z);
        dummy.rotation.set(0, p.rot, 0);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);
        crowns.setMatrixAt(i, dummy.matrix);
        crowns.setColorAt(i, sp.tint(col));
      });
      this.group.add(trunks, crowns);
      if (sp.key === 'maple') this.foliageMesh = crowns;
    }
  }

  // Slope-aware world-space roof patina, snow-frost & rain-wetness shader response on campus roofs
  _patchRoofWeather(mat, kind) {
    const isFlat = kind === 'flat';
    const baseSnowGain = isFlat ? 0.94 : (kind === 'slate' ? 0.72 : (kind === 'terracotta' ? 0.66 : 0.58));
    let patinaColorGlsl = '';
    let patinaRoughGlsl = '';
    if (kind === 'slate') {
      patinaColorGlsl = `
             float rPat1 = sin(vRoofWorldPos.x * 0.14 + vRoofWorldPos.z * 0.11) * cos(vRoofWorldPos.z * 0.16 - vRoofWorldPos.x * 0.09) * 0.5 + 0.5;
             float rPat2 = sin(vRoofWorldPos.x * 0.58 - vRoofWorldPos.z * 0.49 + vRoofWorldPos.y * 0.35) * 0.5 + 0.5;
             float rCourseY = vRoofWorldPos.y * 2.65 + (vRoofWorldPos.x + vRoofWorldPos.z) * 0.04;
             float rRowIdx = floor(rCourseY);
             float rCoursePhase = fract(rCourseY);
             float rCourseLip = smoothstep(0.76, 0.94, rCoursePhase);
             float rCourseShadow = 1.0 - smoothstep(0.0, 0.18, rCoursePhase);
             float rColIdx = floor((vRoofWorldPos.x * 0.72 + vRoofWorldPos.z * 0.69) * 2.2 + mod(rRowIdx, 2.0) * 0.5);
             float rShingle = fract(sin(dot(vec2(rColIdx, rRowIdx), vec2(127.1, 311.7))) * 43758.5453);
             vec3 rSlateTint = mix(vec3(0.84, 0.90, 1.02), vec3(1.06, 0.92, 0.96), smoothstep(0.18, 0.84, rShingle));
             vec3 rRoofN = normalize(vRoofWorldNormal);
             vec3 rSunN = normalize(uSunDir);
             float rUpSlate = clamp(rRoofN.y, 0.0, 1.0);
             float rRidgeShade = smoothstep(0.50, 0.92, rUpSlate);
             float rSunGrazing = smoothstep(-0.08, 0.88, dot(rRoofN, rSunN)) * smoothstep(0.02, 0.25, rSunN.y);
             float rDrySlate = clamp((1.0 - roofSnowCov) * (1.0 - uRainWet * 0.55), 0.0, 1.0);
             float rRidgeCatch = rRidgeShade * (0.45 + 0.55 * rCourseLip) * mix(0.76, 1.16, rShingle) * rSunGrazing * rDrySlate;
             float rMica = pow(abs(sin(vRoofWorldPos.x * 2.9 + vRoofWorldPos.z * 3.1) * cos(vRoofWorldPos.z * 2.7 - vRoofWorldPos.y * 3.4)), 4.0);
             float rSoot = smoothstep(0.35, 0.82, rPat1 * rPat2);
             float rMoss = smoothstep(0.62, 0.90, rPat1 * (1.0 - rPat2 * 0.4));
             float rFlashWisp = smoothstep(0.76, 0.96, abs(sin((vRoofWorldPos.x - vRoofWorldPos.z) * 0.24)) * (0.55 + 0.45 * rPat2)) * smoothstep(0.28, 0.88, rUpSlate);
             diffuseColor.rgb *= rSlateTint * mix(0.92, 1.08, rShingle);
             diffuseColor.rgb *= mix(1.0, 0.82, rCourseShadow * 0.68);
             diffuseColor.rgb *= mix(1.0, 1.11, rCourseLip * 0.58);
             diffuseColor.rgb = mix(diffuseColor.rgb * 0.92, diffuseColor.rgb * vec3(1.04, 1.05, 1.08) + vec3(0.025, 0.028, 0.036) * rCourseLip, rRidgeShade * 0.62);
             diffuseColor.rgb += vec3(0.048, 0.054, 0.066) * rRidgeCatch;
             diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.76, 0.78, 0.82), rSoot * 0.40);
             diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.31, 0.21), rMoss * 0.24);
             diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.54, 0.48), rFlashWisp * 0.16);`;
      patinaRoughGlsl = `
             float rCleavDelta = mix(0.12, -0.08, clamp(rShingle * 0.56 + rCourseLip * 0.26 + rRidgeShade * rSunGrazing * 0.36, 0.0, 1.0)) * rDrySlate;
             roughnessFactor = clamp(roughnessFactor - rMica * 0.22 - rCourseLip * 0.10 + rCourseShadow * 0.08 + rCleavDelta, 0.24, 0.96);
             roughnessFactor = mix(roughnessFactor, 0.94, rMoss * 0.36);
             roughnessFactor = mix(roughnessFactor, 0.76, rFlashWisp * 0.20);`;
    } else if (kind === 'terracotta') {
      patinaColorGlsl = `
             float rKiln1 = sin(vRoofWorldPos.x * 0.32 + vRoofWorldPos.z * 0.27) * cos(vRoofWorldPos.z * 0.29 - vRoofWorldPos.x * 0.21) * 0.5 + 0.5;
             float rKiln2 = sin(vRoofWorldPos.x * 1.45 - vRoofWorldPos.z * 1.25 + vRoofWorldPos.y * 0.85) * 0.5 + 0.5;
             float rKiln = clamp(rKiln1 * 0.65 + rKiln2 * 0.35, 0.0, 1.0);
             float rValleySoot = smoothstep(0.55, 0.92, (1.0 - rKiln1) * rKiln2);
             float rBarrelPhase = fract(vRoofWorldPos.y * 2.85 + (vRoofWorldPos.x - vRoofWorldPos.z) * 0.05);
             float rBarrelLip = smoothstep(0.72, 0.94, rBarrelPhase);
             float rBarrelOverlap = 1.0 - smoothstep(0.0, 0.22, rBarrelPhase);
             float rBarrelFlute = sin((vRoofWorldPos.x * 0.76 + vRoofWorldPos.z * 0.65) * 9.5) * 0.5 + 0.5;
             float rTileCrest = smoothstep(0.35, 0.92, rBarrelFlute);
             float rTileTrough = 1.0 - rTileCrest;
             vec3 rRoofN = normalize(vRoofWorldNormal);
             vec3 rSunN = normalize(uSunDir);
             float rSunFacing = smoothstep(-0.08, 0.86, dot(rRoofN, rSunN)) * smoothstep(0.02, 0.25, rSunN.y);
             float rDryClay = clamp((1.0 - roofSnowCov) * (1.0 - uRainWet * 0.55), 0.0, 1.0);
             float rKilnRidge = smoothstep(0.45, 0.88, rRoofN.y) * rKiln * rSunFacing * rDryClay;
             diffuseColor.rgb *= mix(vec3(0.90, 0.82, 0.78), vec3(1.12, 1.04, 0.92), rKiln);
             diffuseColor.rgb *= mix(1.0, 0.84, rBarrelOverlap * (0.48 + 0.32 * rTileTrough));
             diffuseColor.rgb *= mix(1.0, 1.09, rBarrelLip * (0.45 + 0.55 * rTileCrest));
             diffuseColor.rgb += vec3(0.055, 0.036, 0.022) * rKilnRidge * (0.55 + 0.45 * rTileCrest);
             diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.66, 0.62, 0.58), clamp(rValleySoot * 0.42 + rTileTrough * rBarrelOverlap * 0.22, 0.0, 0.62));`;
      patinaRoughGlsl = `
             float rGlazeTighten = mix(0.10, 0.16, rTileCrest) * rKilnRidge;
             roughnessFactor = clamp(roughnessFactor * mix(0.84, 1.08, rKiln) + rValleySoot * 0.16 + rTileTrough * rBarrelOverlap * 0.08 - rGlazeTighten, 0.26, 0.96);`;
    } else if (kind === 'metal') {
      patinaColorGlsl = `
             float rOilCan = sin(vRoofWorldPos.x * 0.28 + vRoofWorldPos.z * 0.24) * cos(vRoofWorldPos.z * 0.34 - vRoofWorldPos.x * 0.19) * 0.5 + 0.5;
             float rRib = pow(abs(sin((vRoofWorldPos.x + vRoofWorldPos.z) * 2.4)), 10.0);
             diffuseColor.rgb *= mix(0.93, 1.06, rOilCan);
             diffuseColor.rgb += vec3(0.05) * rRib;`;
      patinaRoughGlsl = `
             roughnessFactor = clamp(roughnessFactor * mix(0.92, 1.12, rOilCan) - rRib * 0.22, 0.16, 0.88);`;
    } else if (kind === 'copper') {
      patinaColorGlsl = `
             float rPat1 = sin(vRoofWorldPos.x * 0.18 + vRoofWorldPos.z * 0.15) * cos(vRoofWorldPos.z * 0.21 - vRoofWorldPos.x * 0.13) * 0.5 + 0.5;
             float rPat2 = sin(vRoofWorldPos.x * 0.65 + vRoofWorldPos.z * 0.52) * 0.5 + 0.5;
             float rUpCop = clamp(vRoofWorldNormal.y, 0.0, 1.0);
             float rEaveBand = 1.0 - smoothstep(0.08, 0.76, fract(vRoofWorldPos.y * 0.16));
             float rRunoff = smoothstep(0.36, 0.84, sin(vRoofWorldPos.x * 1.15 - vRoofWorldPos.z * 0.95) * 0.5 + 0.5) * (0.45 + 0.55 * rEaveBand);
             float rSeam = pow(abs(sin((vRoofWorldPos.x * 0.85 + vRoofWorldPos.z * 0.52) * 3.0)), 10.0);
             float rCrest = clamp(rSeam * 0.82 + (1.0 - rEaveBand) * smoothstep(0.28, 0.82, rUpCop) * 0.48, 0.0, 1.0);
             float rValley = clamp((1.0 - rSeam * 0.85) * (0.52 + 0.48 * rEaveBand) * smoothstep(0.16, 0.92, rUpCop), 0.0, 1.0);
             float rVerd = clamp(smoothstep(0.22, 0.74, rPat1 * 0.58 + rPat2 * 0.42) * rValley + rRunoff * 0.36 - rCrest * 0.58, 0.0, 1.0);
             vec3 burnishedCopper = diffuseColor.rgb * vec3(1.16, 0.92, 0.70) + vec3(0.11, 0.07, 0.03) * rCrest;
             vec3 verdigrisCol = mix(diffuseColor.rgb * vec3(0.76, 0.92, 0.88), vec3(0.31, 0.68, 0.58), 0.62);
             diffuseColor.rgb = mix(burnishedCopper, verdigrisCol, rVerd);`;
      patinaRoughGlsl = `
             float rCopperRough = mix(mix(0.42, 0.22, rCrest), 0.86, rVerd);
             roughnessFactor = clamp(mix(roughnessFactor, rCopperRough, 0.84), 0.20, 0.92);`;
    } else if (kind === 'flat') {
      patinaColorGlsl = `
             float rPat1 = sin(vRoofWorldPos.x * 0.16 + vRoofWorldPos.z * 0.19) * cos(vRoofWorldPos.z * 0.13 - vRoofWorldPos.x * 0.22) * 0.5 + 0.5;
             float rSeam = smoothstep(0.78, 0.96, abs(sin(vRoofWorldPos.x * 0.45)) * abs(sin(vRoofWorldPos.z * 0.45)));
             diffuseColor.rgb *= mix(1.0, 0.84, rPat1 * 0.55 + rSeam * 0.35);`;
      patinaRoughGlsl = `
             roughnessFactor = mix(roughnessFactor, 0.62, rSeam * 0.25);`;
    } else {
      patinaColorGlsl = `
             float rPat1 = sin(vRoofWorldPos.x * 0.22 + vRoofWorldPos.z * 0.18) * 0.5 + 0.5;
             diffuseColor.rgb *= mix(0.93, 1.05, rPat1);`;
    }
    mat.customProgramCacheKey = () => `cornell-roof-weather-v6-${kind}`;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSnowAmount = this._roofWeatherUniforms.uSnowAmount;
      shader.uniforms.uRainWet = this._roofWeatherUniforms.uRainWet;
      shader.uniforms.uSunDir = this._facadeUniforms.uSunDir;
      shader.vertexShader =
        'varying vec3 vRoofWorldPos;\nvarying vec3 vRoofWorldNormal;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vRoofWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
           vRoofWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
        );
      shader.fragmentShader =
        'uniform float uSnowAmount;\nuniform float uRainWet;\nuniform vec3 uSunDir;\nvarying vec3 vRoofWorldPos;\nvarying vec3 vRoofWorldNormal;\n' +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
             float roofSnowCov = 0.0;
             if (uSnowAmount > 0.001) {
               float rN1 = sin(vRoofWorldPos.x * 0.17 + vRoofWorldPos.z * 0.13) * cos(vRoofWorldPos.z * 0.19 - vRoofWorldPos.x * 0.11);
               float rN2 = sin(vRoofWorldPos.x * 0.43 - vRoofWorldPos.z * 0.37) * 0.5 + cos(vRoofWorldPos.z * 0.51 + vRoofWorldPos.x * 0.29) * 0.5;
               float rDrift = 0.5 + 0.32 * rN1 + 0.18 * rN2;
               float rSlope = smoothstep(0.32, 0.88, vRoofWorldNormal.y);
               float rMask = clamp(rSlope * ${isFlat ? '1.12' : '0.92'} + (rDrift - 0.5) * ${isFlat ? '0.28' : '0.52'}, 0.0, 1.0);
               roofSnowCov = clamp(rMask * ${baseSnowGain.toFixed(2)} * uSnowAmount, 0.0, 0.95);
             }${patinaColorGlsl}
             if (roofSnowCov > 0.001) {
               diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.89, 0.93, 0.98), roofSnowCov);
             }
             if (uRainWet > 0.001) {
               diffuseColor.rgb *= mix(1.0, 0.74, uRainWet);
             }`
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>${patinaRoughGlsl}
             if (roofSnowCov > 0.001) {
               roughnessFactor = mix(roughnessFactor, 0.86, roofSnowCov);
             }
             if (uRainWet > 0.001) {
               roughnessFactor = mix(roughnessFactor, 0.24, uRainWet * 0.72);
             }`
          )
          .replace(
            '#include <metalnessmap_fragment>',
            `#include <metalnessmap_fragment>
             if (roofSnowCov > 0.001) {
               metalnessFactor = mix(metalnessFactor, 0.02, roofSnowCov);
             }`
          );
    };
  }

  // Parapet/coping dry-weather runoff streaks, limestone mottling, sunlit bevels + winter snow/frost & rain shading
  _patchTrimWeather(mat) {
    mat.userData.keepShaderHook = true;
    mat.customProgramCacheKey = () => 'cornell-trim-weather-v3';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSnowAmount = this._roofWeatherUniforms.uSnowAmount;
      shader.uniforms.uRainWet = this._roofWeatherUniforms.uRainWet;
      shader.uniforms.uSunDir = this._facadeUniforms.uSunDir;
      shader.uniforms.uSunGlint = this._facadeUniforms.uSunGlint;
      shader.uniforms.uSkyTop = this._facadeUniforms.uSkyTop;
      shader.uniforms.uSkyHorizon = this._facadeUniforms.uSkyHorizon;
      shader.uniforms.uNightGlow = this._facadeUniforms.uNightGlow;
      shader.vertexShader =
        'varying vec3 vTrimWorldPos;\nvarying vec3 vTrimWorldNormal;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vTrimWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
           vTrimWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
        );
      shader.fragmentShader =
        `uniform float uSnowAmount;
         uniform float uRainWet;
         uniform vec3 uSunDir;
         uniform float uSunGlint;
         uniform vec3 uSkyTop;
         uniform vec3 uSkyHorizon;
         uniform float uNightGlow;
         varying vec3 vTrimWorldPos;
         varying vec3 vTrimWorldNormal;\n` +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
             float twBaseNLen = length(vTrimWorldNormal);
             vec3 twBaseN = twBaseNLen > 1e-4 ? (vTrimWorldNormal / twBaseNLen) : vec3(0.0, 1.0, 0.0);
             if (!gl_FrontFacing) twBaseN = -twBaseN;
             float tMottleA = sin(vTrimWorldPos.x * 0.43 + vTrimWorldPos.z * 0.37 + vTrimWorldPos.y * 0.51) * 0.5 + 0.5;
             float tMottleB = cos(vTrimWorldPos.x * 1.31 - vTrimWorldPos.z * 1.17 + vTrimWorldPos.y * 0.93) * 0.5 + 0.5;
             float tMottle = tMottleA * 0.62 + tMottleB * 0.38;
             float tVertFace = smoothstep(0.55, 0.12, abs(twBaseN.y));
             float tEfflor = smoothstep(0.66, 0.92, tMottleA * tMottleB) * tVertFace;
             float tHorizCoord = vTrimWorldPos.x * abs(twBaseN.z) + vTrimWorldPos.z * abs(twBaseN.x);
             float tStreakA = sin(tHorizCoord * 2.9 + sin(vTrimWorldPos.y * 0.35) * 0.6) * 0.5 + 0.5;
             float tStreakB = cos(tHorizCoord * 7.3 + vTrimWorldPos.x * 0.19 - vTrimWorldPos.z * 0.23) * 0.5 + 0.5;
             float tStreak = smoothstep(0.56, 0.92, tStreakA * 0.62 + tStreakB * 0.38);
             float tCopingRunoff = tStreak * tVertFace * mix(0.55, 1.0, fract(vTrimWorldPos.y * 0.42));
             float tDay = 1.0 - smoothstep(0.45, 0.95, uNightGlow);
             float tSunDot = clamp(dot(twBaseN, normalize(uSunDir)), 0.0, 1.0);
             float tTopBevel = smoothstep(0.28, 0.86, twBaseN.y);
             diffuseColor.rgb *= mix(0.94, 1.04, tMottle);
             diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.06, 1.05, 1.02) + vec3(0.025, 0.024, 0.020), tEfflor * 0.42);
             diffuseColor.rgb *= mix(1.0, 0.86, tCopingRunoff * 0.65);
             diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.10, 1.08, 1.04) + vec3(0.026, 0.024, 0.018), tTopBevel * (0.28 + 0.72 * tSunDot) * tDay * (1.0 - uRainWet * 0.45));
             float trimSnowCov = 0.0;
             float trimFrostLip = 0.0;
             if (uSnowAmount > 0.001) {
               float tN1 = sin(vTrimWorldPos.x * 0.27 + vTrimWorldPos.z * 0.21) * cos(vTrimWorldPos.z * 0.23 - vTrimWorldPos.x * 0.19);
               float tN2 = sin(vTrimWorldPos.x * 0.68 - vTrimWorldPos.z * 0.59) * 0.5 + 0.5;
               float tDrift = clamp(0.55 + 0.28 * tN1 + 0.18 * (tN2 - 0.5), 0.15, 1.0);
               float upward = smoothstep(0.52, 0.88, twBaseN.y);
               trimFrostLip = smoothstep(0.14, 0.56, twBaseN.y) * (1.0 - upward) * (0.45 + 0.35 * tN2);
               trimSnowCov = clamp((upward * mix(0.76, 1.0, tDrift) + trimFrostLip * 0.38) * uSnowAmount, 0.0, 0.96);
               vec3 trimSnowCol = vec3(0.933, 0.957, 0.984);
               diffuseColor.rgb = mix(diffuseColor.rgb, trimSnowCol, trimSnowCov);
               diffuseColor.rgb += vec3(0.035, 0.045, 0.060) * trimFrostLip * uSnowAmount;
             }
             if (uRainWet > 0.001) {
               diffuseColor.rgb *= mix(1.0, 0.78, uRainWet * (1.0 - trimSnowCov));
             }`
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>
             roughnessFactor = clamp(roughnessFactor + (tMottle - 0.5) * 0.07 + tCopingRunoff * 0.05 - tTopBevel * 0.04, 0.24, 0.98);
             if (trimSnowCov > 0.001) {
               roughnessFactor = mix(roughnessFactor, 0.86, trimSnowCov);
             }
             if (uRainWet > 0.001) {
               roughnessFactor = mix(roughnessFactor, 0.30, uRainWet * 0.65 * (1.0 - trimSnowCov));
             }`
          )
          .replace(
            '#include <opaque_fragment>',
            `if (uSnowAmount > 0.01) {
               float twNLen = length(vTrimWorldNormal);
               vec3 twN = twNLen > 1e-4 ? (vTrimWorldNormal / twNLen) : vec3(0.0, 1.0, 0.0);
               if (!gl_FrontFacing) twN = -twN;
               vec3 twVVec = cameraPosition - vTrimWorldPos;
               float twVLen = length(twVVec);
               vec3 twV = twVLen > 1e-4 ? (twVVec / twVLen) : vec3(0.0, 1.0, 0.0);
               vec3 twL = normalize(uSunDir);
               vec3 twHVec = twL + twV;
               float twHLen = length(twHVec);
               vec3 twH = twHLen > 1e-4 ? (twHVec / twHLen) : twN;
               float twNdotV = clamp(dot(twN, twV), 0.0, 1.0);
               float twNdotL = clamp(dot(twN, twL), 0.0, 1.0);
               float twNdotH = clamp(dot(twN, twH), 0.0, 1.0);
               float twSnow = clamp(uSnowAmount, 0.0, 1.0);
               float twNightDamp = mix(1.0, 0.16, clamp(uNightGlow, 0.0, 1.0));
               float twUpwardBevel = smoothstep(0.18, 0.85, twN.y);
               float twFrostEdge = clamp(twUpwardBevel * 0.72 + trimFrostLip * 0.85 + trimSnowCov * 0.35, 0.0, 1.0);
               float twFresnel = pow(1.0 - twNdotV, 3.2);
               vec3 twSkyCol = mix(uSkyHorizon, uSkyTop, clamp(0.32 + 0.48 * twN.y, 0.0, 1.0));
               vec3 twIceRimCol = mix(twSkyCol, vec3(0.86, 0.94, 1.00), 0.48);
               vec3 twFrostRim = twIceRimCol * twFresnel * twFrostEdge * 0.34 * twSnow * twNightDamp;
               float twCrystalA = sin(vTrimWorldPos.x * 23.7 + vTrimWorldPos.z * 19.3 + vTrimWorldPos.y * 11.1) * 0.5 + 0.5;
               float twCrystalB = cos(vTrimWorldPos.x * 37.1 - vTrimWorldPos.z * 29.7 + vTrimWorldPos.y * 17.3) * 0.5 + 0.5;
               float twCrystalSpark = smoothstep(0.58, 0.96, twCrystalA * twCrystalB);
               float twSunGate = smoothstep(0.02, 0.22, twL.y) * smoothstep(0.0, 0.16, twNdotL);
               vec3 twSunCol = mix(vec3(1.00, 0.97, 0.92), vec3(1.00, 0.86, 0.68), clamp(uNightGlow * 1.2, 0.0, 1.0));
               vec3 twFrostGlint = twSunCol * pow(twNdotH, 64.0) * (0.35 + 1.15 * twCrystalSpark) * twFrostEdge * twSunGate * clamp(uSunGlint * 1.8, 0.0, 1.2) * twSnow * twNightDamp * 0.58;
               outgoingLight += twFrostRim + twFrostGlint;
             }
             #include <opaque_fragment>`
          );
    };
  }

  // Sunlit upper-chamfer limestone highlights, ashlar grain, drip-edge shadow, rain wetting & snow dusting on instanced corner quoins
  _patchQuoinMaterial(mat) {
    mat.userData.keepShaderHook = true;
    mat.userData.noBake = true;
    mat.customProgramCacheKey = () => 'cornell-quoin-limestone-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSunDir = this._facadeUniforms.uSunDir;
      shader.uniforms.uNightGlow = this._facadeUniforms.uNightGlow;
      shader.uniforms.uRainWet = this._roofWeatherUniforms.uRainWet;
      shader.uniforms.uSnowAmount = this._roofWeatherUniforms.uSnowAmount;
      shader.vertexShader =
        'varying vec3 vQuoinWorldPos;\nvarying vec3 vQuoinWorldNormal;\nvarying vec3 vQuoinLocalPos;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vQuoinLocalPos = position;
           #ifdef USE_INSTANCING
             vec4 qWPos = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
             vec3 qWNorm = mat3(modelMatrix) * (mat3(instanceMatrix) * objectNormal);
           #else
             vec4 qWPos = modelMatrix * vec4(transformed, 1.0);
             vec3 qWNorm = mat3(modelMatrix) * objectNormal;
           #endif
           vQuoinWorldPos = qWPos.xyz;
           float qWNLen = length(qWNorm);
           vQuoinWorldNormal = qWNLen > 1e-4 ? (qWNorm / qWNLen) : vec3(0.0, 1.0, 0.0);`
        );
      shader.fragmentShader =
        `uniform vec3 uSunDir;
         uniform float uNightGlow;
         uniform float uRainWet;
         uniform float uSnowAmount;
         varying vec3 vQuoinWorldPos;
         varying vec3 vQuoinWorldNormal;
         varying vec3 vQuoinLocalPos;\n` +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
             float qNLen = length(vQuoinWorldNormal);
             vec3 qN = qNLen > 1e-4 ? (vQuoinWorldNormal / qNLen) : vec3(0.0, 1.0, 0.0);
             if (!gl_FrontFacing) qN = -qN;
             float qLocalY = clamp(vQuoinLocalPos.y + 0.5, 0.0, 1.0);
             float qGrainA = sin(vQuoinWorldPos.x * 9.3 + vQuoinWorldPos.z * 8.1 + vQuoinWorldPos.y * 14.7) * 0.5 + 0.5;
             float qGrainB = cos(vQuoinWorldPos.x * 23.1 - vQuoinWorldPos.z * 19.7 + vQuoinWorldPos.y * 27.3) * 0.5 + 0.5;
             diffuseColor.rgb *= mix(0.94, 1.05, qGrainA * 0.6 + qGrainB * 0.4);
             float qDay = 1.0 - smoothstep(0.45, 0.95, uNightGlow);
             float qSunDot = clamp(dot(qN, normalize(uSunDir)), 0.0, 1.0);
             float qUpperChamfer = smoothstep(0.76, 0.97, qLocalY);
             float qTopFace = smoothstep(0.55, 0.88, qN.y);
             float qSunBevel = clamp(qUpperChamfer * (0.35 + 0.65 * qSunDot) + qTopFace * (0.25 + 0.55 * qSunDot), 0.0, 1.0);
             diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.14, 1.12, 1.06) + vec3(0.036, 0.032, 0.024), qSunBevel * (0.45 + 0.55 * qDay) * (1.0 - uRainWet * 0.40));
             float qLowerDrip = 1.0 - smoothstep(0.02, 0.16, qLocalY);
             float qUnderFace = smoothstep(-0.55, -0.88, qN.y);
             diffuseColor.rgb *= mix(1.0, 0.72, clamp(qLowerDrip * 0.85 + qUnderFace * 0.65, 0.0, 1.0));
             float qSnowCov = 0.0;
             if (uSnowAmount > 0.001) {
               float qDrift = 0.62 + 0.38 * qGrainA;
               float qSnowLip = clamp(qTopFace * 0.95 + qUpperChamfer * 0.32, 0.0, 1.0);
               qSnowCov = clamp(qSnowLip * qDrift * uSnowAmount, 0.0, 0.92);
               diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.933, 0.957, 0.984), qSnowCov);
             }
             if (uRainWet > 0.001) {
               diffuseColor.rgb *= mix(1.0, 0.74, uRainWet * (1.0 - qSnowCov));
             }`
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>
             roughnessFactor = clamp(roughnessFactor + (qGrainB - 0.5) * 0.08 - qUpperChamfer * 0.05, 0.25, 0.98);
             if (qSnowCov > 0.001) {
               roughnessFactor = mix(roughnessFactor, 0.86, qSnowCov);
             }
             if (uRainWet > 0.001) {
               roughnessFactor = mix(roughnessFactor, 0.28, uRainWet * 0.68 * (1.0 - qSnowCov));
             }`
          );
    };
  }

  // Rooftop chimney brick mortar-course variation, flue-top soot darkening, limestone crown weathering, rain sheen & snow dusting
  _patchChimneyWeather(mat, isCrown = false) {
    mat.userData.keepShaderHook = true;
    mat.userData.noBake = true;
    mat.customProgramCacheKey = () => (isCrown ? 'cornell-chimney-crown-v1' : 'cornell-chimney-brick-v1');
    const bodyGlsl = isCrown
      ? `
             float chMottleA = sin(vChimWorldPos.x * 2.1 + vChimWorldPos.z * 1.9 + vChimWorldPos.y * 2.7) * 0.5 + 0.5;
             float chMottleB = cos(vChimWorldPos.x * 6.3 - vChimWorldPos.z * 5.7) * 0.5 + 0.5;
             diffuseColor.rgb *= mix(0.92, 1.05, chMottleA * 0.65 + chMottleB * 0.35);
             float chTopSun = smoothstep(0.45, 0.88, chN.y) * clamp(dot(chN, normalize(uSunDir)), 0.0, 1.0) * (1.0 - smoothstep(0.45, 0.95, uNightGlow));
             diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.09, 1.07, 1.03) + vec3(0.022, 0.020, 0.016), chTopSun * (1.0 - uRainWet * 0.45));
             float chSoot = clamp(smoothstep(0.58, 1.0, vChimUv.y) * 0.55 + smoothstep(0.55, 0.90, chN.y) * 0.42, 0.0, 1.0) * (0.55 + 0.45 * chMottleB);
             diffuseColor.rgb *= mix(1.0, 0.66, chSoot * 0.58);
             float chRoughDelta = (chMottleB - 0.5) * 0.07 + chSoot * 0.05;`
      : `
             float chVert = smoothstep(0.55, 0.15, abs(chN.y));
             float chCourseY = vChimWorldPos.y * 12.5;
             float chRow = floor(chCourseY);
             float chRowFrac = fract(chCourseY);
             float chHoriz = (vChimWorldPos.x * abs(chN.z) + vChimWorldPos.z * abs(chN.x)) * 4.5 + mod(chRow, 2.0) * 0.5;
             float chCol = floor(chHoriz);
             float chColFrac = fract(chHoriz);
             float chMortarH = 1.0 - smoothstep(0.06, 0.15, chRowFrac) * smoothstep(0.04, 0.12, 1.0 - chRowFrac);
             float chMortarV = 1.0 - smoothstep(0.04, 0.11, chColFrac) * smoothstep(0.04, 0.11, 1.0 - chColFrac);
             float chMortar = clamp(max(chMortarH, chMortarV * 0.85), 0.0, 1.0) * chVert;
             float chBrickVar = sin(chRow * 17.3 + chCol * 31.7) * 0.5 + 0.5;
             diffuseColor.rgb *= mix(0.88, 1.10, chBrickVar);
             diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.68, 0.65, 0.60), chMortar * 0.40);
             float chSootNoise = sin(vChimWorldPos.x * 5.7 + vChimWorldPos.z * 6.3 + vChimWorldPos.y * 2.1) * 0.5 + 0.5;
             float chSoot = smoothstep(0.64, 1.0, vChimUv.y) * (0.55 + 0.45 * chSootNoise) * chVert;
             diffuseColor.rgb *= mix(1.0, 0.58, chSoot * 0.62);
             float chRoughDelta = chMortar * 0.06 + chSoot * 0.05;`;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uRainWet = this._roofWeatherUniforms.uRainWet;
      shader.uniforms.uSnowAmount = this._roofWeatherUniforms.uSnowAmount;
      shader.uniforms.uSunDir = this._facadeUniforms.uSunDir;
      shader.uniforms.uNightGlow = this._facadeUniforms.uNightGlow;
      shader.vertexShader =
        'varying vec3 vChimWorldPos;\nvarying vec3 vChimWorldNormal;\nvarying vec2 vChimUv;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vChimWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
           vec3 chWN = mat3(modelMatrix) * objectNormal;
           float chWNLen = length(chWN);
           vChimWorldNormal = chWNLen > 1e-4 ? (chWN / chWNLen) : vec3(0.0, 1.0, 0.0);
           vChimUv = uv;`
        );
      shader.fragmentShader =
        `uniform float uRainWet;
         uniform float uSnowAmount;
         uniform vec3 uSunDir;
         uniform float uNightGlow;
         varying vec3 vChimWorldPos;
         varying vec3 vChimWorldNormal;
         varying vec2 vChimUv;\n` +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
             float chNLen = length(vChimWorldNormal);
             vec3 chN = chNLen > 1e-4 ? (vChimWorldNormal / chNLen) : vec3(0.0, 1.0, 0.0);
             if (!gl_FrontFacing) chN = -chN;${bodyGlsl}
             float chSnowCov = 0.0;
             if (uSnowAmount > 0.001) {
               float chDrift = 0.62 + 0.38 * (sin(vChimWorldPos.x * 1.7 + vChimWorldPos.z * 1.5) * 0.5 + 0.5);
               float chUp = smoothstep(0.50, 0.88, chN.y);
               chSnowCov = clamp(chUp * chDrift * uSnowAmount, 0.0, 0.94);
               diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.933, 0.957, 0.984), chSnowCov);
             }
             if (uRainWet > 0.001) {
               diffuseColor.rgb *= mix(1.0, 0.78, uRainWet * (1.0 - chSnowCov));
             }`
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>
             roughnessFactor = clamp(roughnessFactor + chRoughDelta, 0.24, 0.98);
             if (chSnowCov > 0.001) {
               roughnessFactor = mix(roughnessFactor, 0.86, chSnowCov);
             }
             if (uRainWet > 0.001) {
               roughnessFactor = mix(roughnessFactor, 0.28, uRainWet * 0.65 * (1.0 - chSnowCov));
             }`
          );
    };
  }

  // View-dependent warm interior foyer depth on glazed entrances at dusk/night + daytime sky Fresnel (0 lights)
  _patchFoyerGlass(mat) {
    mat.userData.keepShaderHook = true;
    mat.userData.noBake = true;
    mat.customProgramCacheKey = () => 'cornell-foyer-glass-v2';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uNightGlow = this._facadeUniforms.uNightGlow;
      shader.uniforms.uSkyTop = this._facadeUniforms.uSkyTop;
      shader.uniforms.uSkyHorizon = this._facadeUniforms.uSkyHorizon;
      shader.uniforms.uSunDir = this._facadeUniforms.uSunDir;
      shader.uniforms.uRainWet = this._facadeUniforms.uRainWet;
      shader.uniforms.uSnowAmount = this._facadeUniforms.uSnowAmount;
      shader.vertexShader =
        'varying vec3 vFoyerWorldPos;\nvarying vec3 vFoyerWorldNormal;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vFoyerWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
           vFoyerWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
        );
      shader.fragmentShader =
        `uniform float uNightGlow;
         uniform vec3 uSkyTop;
         uniform vec3 uSkyHorizon;
         uniform vec3 uSunDir;
         uniform float uRainWet;
         uniform float uSnowAmount;
         varying vec3 vFoyerWorldPos;
         varying vec3 vFoyerWorldNormal;
         float foyerHash21(vec2 p) {
           p = fract(p * vec2(123.34, 456.21));
           p += dot(p, p + 45.32);
           return fract(p.x * p.y);
         }\n` +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
           {
             float fgNLen = length(vFoyerWorldNormal);
             vec3 fgN = fgNLen > 1e-4 ? (vFoyerWorldNormal / fgNLen) : vec3(0.0, 1.0, 0.0);
             if (!gl_FrontFacing) fgN = -fgN;
             vec3 fgVVec = cameraPosition - vFoyerWorldPos;
             float fgVLen = length(fgVVec);
             vec3 fgV = fgVLen > 1e-4 ? (fgVVec / fgVLen) : vec3(0.0, 1.0, 0.0);
             float fgNdotV = clamp(dot(fgN, fgV), 0.0, 1.0);
             float depth = 1.0 - pow(1.0 - fgNdotV, 2.0);
             float yBand = fract(vFoyerWorldPos.y / 3.2);
             vec3 foyerCol = mix(vec3(1.00, 0.72, 0.38), vec3(1.00, 0.86, 0.62), smoothstep(0.22, 0.90, yBand));
             vec2 bCell = floor(vFoyerWorldPos.xz / 6.0);
             float bHash = foyerHash21(bCell);
             float bHash2 = foyerHash21(bCell + vec2(19.7, 43.1));
             foyerCol *= mix(vec3(0.95, 0.91, 0.86), vec3(1.05, 1.02, 0.96), bHash2);
             float lowerPool = (1.0 - smoothstep(0.06, 0.62, yBand)) * (0.86 + 0.28 * bHash);
             float upperPendant = smoothstep(0.64, 0.96, yBand) * (0.88 + 0.24 * bHash2);
             float vertPool = (0.64 + 0.32 * yBand + 0.18 * upperPendant) * (0.86 + 0.28 * bHash);
             float nightGate = smoothstep(0.04, 0.50, uNightGlow);
             vec3 lowerStorefrontGlow = vec3(1.00, 0.76, 0.42) * lowerPool * depth * nightGate * 0.44;
             vec3 foyerEmissive = foyerCol * depth * vertPool * nightGate * 0.86 + lowerStorefrontGlow;
             float dayMix = 1.0 - clamp(uNightGlow, 0.0, 1.0);
             float rainAtten = 1.0 - clamp(uRainWet, 0.0, 1.0) * 0.36;
             float snowDamp = 1.0 - clamp(uSnowAmount, 0.0, 1.0) * 0.18;
             vec3 skyRefl = mix(uSkyHorizon, uSkyTop, 0.42) * pow(1.0 - fgNdotV, 4.0) * 0.34 * dayMix * rainAtten * snowDamp;
             vec3 sunL = normalize(uSunDir);
             vec3 sunHVec = sunL + fgV;
             float sunHLen = length(sunHVec);
             vec3 sunH = sunHLen > 1e-4 ? (sunHVec / sunHLen) : fgN;
             float sunSpec = pow(clamp(dot(fgN, sunH), 0.0, 1.0), 48.0) * smoothstep(0.05, 0.35, sunL.y) * 0.14 * dayMix * (1.0 - clamp(uRainWet, 0.0, 1.0) * 0.72);
             vec3 addedEmissive = min(foyerEmissive + skyRefl + vec3(1.0, 0.95, 0.86) * sunSpec, vec3(1.28));
             totalEmissiveRadiance = min(totalEmissiveRadiance + addedEmissive, vec3(1.28));
           }`
        );
    };
  }

  // Galvanized mottling, vertical rust/drip streaks, rain darkening & winter snow caps on rooftop HVAC units & ducts
  _patchRoofMechWeathering(mat, weatherLevel = 0.55) {
    mat.userData.keepShaderHook = true;
    mat.userData.noBake = true;
    mat.customProgramCacheKey = () => 'cornell-hvac-weather-v1';
    const wLvl = Number.isFinite(weatherLevel) ? Math.max(0.15, Math.min(1.0, weatherLevel)) : 0.55;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSkyTop = this._facadeUniforms.uSkyTop;
      shader.uniforms.uSkyHorizon = this._facadeUniforms.uSkyHorizon;
      shader.uniforms.uSunDir = this._facadeUniforms.uSunDir;
      shader.uniforms.uRainWet = this._facadeUniforms.uRainWet;
      shader.uniforms.uSnowAmount = this._facadeUniforms.uSnowAmount;
      shader.uniforms.uNightGlow = this._facadeUniforms.uNightGlow;
      shader.uniforms.uRoofWeather = { value: wLvl };
      shader.vertexShader =
        'varying vec3 vHvacWorldPos;\nvarying vec3 vHvacWorldNormal;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vHvacWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
           vHvacWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
        );
      shader.fragmentShader =
        `uniform vec3 uSkyTop;
         uniform vec3 uSkyHorizon;
         uniform vec3 uSunDir;
         uniform float uRainWet;
         uniform float uSnowAmount;
         uniform float uNightGlow;
         uniform float uRoofWeather;
         varying vec3 vHvacWorldPos;
         varying vec3 vHvacWorldNormal;
         float hvacHash21(vec2 p) {
           p = fract(p * vec2(123.34, 456.21));
           p += dot(p, p + 45.32);
           return fract(p.x * p.y);
         }
         float hvacNoise2(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           f = f * f * (3.0 - 2.0 * f);
           float a = hvacHash21(i);
           float b = hvacHash21(i + vec2(1.0, 0.0));
           float c = hvacHash21(i + vec2(0.0, 1.0));
           float d = hvacHash21(i + vec2(1.0, 1.0));
           return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
         }\n` +
        shader.fragmentShader
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>
             float hvNLen = length(vHvacWorldNormal);
             vec3 hvN = hvNLen > 1e-4 ? (vHvacWorldNormal / hvNLen) : vec3(0.0, 1.0, 0.0);
             if (!gl_FrontFacing) hvN = -hvN;
             vec3 hvWp = vHvacWorldPos;
             float hvCellVar = hvacHash21(floor(hvWp.xz / 12.0));
             float hvWAmt = clamp(mix(uRoofWeather * 0.75, uRoofWeather * 1.25, hvCellVar), 0.15, 1.0);
             float hvN1 = hvacNoise2(hvWp.xz * 1.85 + hvWp.y * 1.15);
             float hvN2 = hvacNoise2(hvWp.xz * 5.2 - hvWp.y * 2.9 + vec2(11.3, 7.1));
             float hvMottle = hvN1 * 0.65 + hvN2 * 0.35;
             diffuseColor.rgb *= mix(0.90, 1.10, hvMottle);
             roughnessFactor = clamp(roughnessFactor + (hvMottle - 0.5) * 0.16, 0.25, 0.95);
             float hvStreak = smoothstep(0.55, 0.95, sin(hvWp.x * 7.1 + hvWp.z * 6.3) * 0.5 + 0.5) * (sin(hvWp.x * 23.0 - hvWp.z * 19.0) * 0.5 + 0.5);
             float hvSeamDecay = 1.0 - smoothstep(0.05, 0.85, fract(hvWp.y * 1.15));
             float hvSideMask = 1.0 - smoothstep(0.55, 0.88, abs(hvN.y));
             float hvRustMask = clamp(hvStreak * (0.45 + 0.55 * hvSeamDecay) * hvSideMask * hvWAmt * 1.35, 0.0, 1.0);
             float hvRustStr = clamp(hvRustMask * (0.18 + 0.22 * hvWAmt), 0.0, 0.55);
             diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.48, 0.30, 0.20), hvRustStr);
             roughnessFactor = mix(roughnessFactor, 0.90, hvRustMask * 0.65);
             float hvTopMask = smoothstep(0.65, 0.90, hvN.y);
             diffuseColor.rgb *= mix(1.0, 0.84, hvTopMask * hvMottle * hvWAmt * 0.60);
             if (uRainWet > 0.01) {
               float hvRw = clamp(uRainWet, 0.0, 1.0);
               diffuseColor.rgb *= mix(1.0, 0.74, hvRw * (0.65 + 0.35 * hvTopMask));
               roughnessFactor = mix(roughnessFactor, 0.22, hvRw * 0.75);
             }
             float hvSnowCap = 0.0;
             if (uSnowAmount > 0.01) {
               float hvSn = clamp(uSnowAmount, 0.0, 1.0);
               hvSnowCap = smoothstep(0.68, 0.88, hvN.y) * hvSn * mix(0.75, 1.0, hvMottle);
               diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.95, 1.0), hvSnowCap);
               roughnessFactor = mix(roughnessFactor, 0.88, hvSnowCap);
             }`
          )
          .replace(
            '#include <opaque_fragment>',
            `{
               vec3 hvVVec = cameraPosition - vHvacWorldPos;
               float hvVLen = length(hvVVec);
               vec3 hvV = hvVLen > 1e-4 ? (hvVVec / hvVLen) : vec3(0.0, 1.0, 0.0);
               float hvNdotV = clamp(dot(hvN, hvV), 0.0, 1.0);
               float hvFresnel = pow(1.0 - hvNdotV, 3.5);
               float hvCleanMetal = (1.0 - hvRustMask * 0.75) * (1.0 - hvSnowCap);
               float hvNightDamp = mix(1.0, 0.20, clamp(uNightGlow, 0.0, 1.0));
               float hvWetBoost = 1.0 + clamp(uRainWet, 0.0, 1.0) * 0.55;
               vec3 hvSkyCol = mix(uSkyHorizon, uSkyTop, clamp(0.30 + 0.50 * hvN.y, 0.0, 1.0));
               float hvSunUp = smoothstep(0.05, 0.35, normalize(uSunDir).y);
               outgoingLight += hvSkyCol * hvFresnel * (0.20 + 0.10 * hvSunUp) * hvCleanMetal * hvWetBoost * hvNightDamp;
             }
             #include <opaque_fragment>`
          );
    };
  }

  // Lower-edge dust/pollen grime, frame-edge buildup, rain-wash streaks, daylight/rain specular glints & winter snow on rooftop skylights (grime never glows)
  _patchSkylightGrime(mat) {
    mat.userData.keepShaderHook = true;
    mat.userData.noBake = true;
    mat.customProgramCacheKey = () => 'cornell-skylight-grime-v2';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSunDir = this._facadeUniforms.uSunDir;
      shader.uniforms.uSunGlint = this._facadeUniforms.uSunGlint;
      shader.uniforms.uSkyTop = this._facadeUniforms.uSkyTop;
      shader.uniforms.uSkyHorizon = this._facadeUniforms.uSkyHorizon;
      shader.uniforms.uRainWet = this._facadeUniforms.uRainWet;
      shader.uniforms.uSnowAmount = this._facadeUniforms.uSnowAmount;
      shader.uniforms.uNightGlow = this._facadeUniforms.uNightGlow;
      shader.vertexShader =
        'varying vec3 vSkyWorldPos;\nvarying vec3 vSkyWorldNormal;\nvarying vec2 vSkyUv;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vSkyWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
           vSkyWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
           vSkyUv = uv;`
        );
      shader.fragmentShader =
        `uniform vec3 uSunDir;
         uniform float uSunGlint;
         uniform vec3 uSkyTop;
         uniform vec3 uSkyHorizon;
         uniform float uRainWet;
         uniform float uSnowAmount;
         uniform float uNightGlow;
         varying vec3 vSkyWorldPos;
         varying vec3 vSkyWorldNormal;
         varying vec2 vSkyUv;\n` +
        shader.fragmentShader
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>
             float skNLen = length(vSkyWorldNormal);
             vec3 skN = skNLen > 1e-4 ? (vSkyWorldNormal / skNLen) : vec3(0.0, 1.0, 0.0);
             if (!gl_FrontFacing) skN = -skN;
             vec3 swp = vSkyWorldPos;
             float skPitch = smoothstep(0.15, 0.95, abs(skN.y));
             float skLowerEdge = 1.0 - smoothstep(0.0, 0.55, vSkyUv.y);
             float skFrameEdge = 1.0 - smoothstep(0.0, 0.12, min(min(vSkyUv.x, 1.0 - vSkyUv.x), min(vSkyUv.y, 1.0 - vSkyUv.y)));
             float skDustNoise = (sin(swp.x * 3.7 + swp.z * 4.1) * cos(swp.x * 8.3 - swp.z * 7.9)) * 0.5 + 0.5;
             float skGrime = clamp((skLowerEdge * 0.62 * skPitch + skFrameEdge * 0.72) * (0.65 + 0.35 * skDustNoise), 0.0, 1.0);
             diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.56, 0.54, 0.46), skGrime * 0.42);
             roughnessFactor = mix(roughnessFactor, 0.78, skGrime * 0.65);
             if (uRainWet > 0.01) {
               float skRw = clamp(uRainWet, 0.0, 1.0);
               float skWash = smoothstep(0.45, 0.90, sin(swp.x * 13.0 + swp.z * 11.5) * 0.5 + 0.5);
               skGrime *= (1.0 - skRw * skWash * 0.35);
               diffuseColor.rgb *= mix(1.0, 0.80, skRw * (0.40 + 0.40 * skWash));
               roughnessFactor = mix(roughnessFactor, 0.10, skRw * (0.55 + 0.35 * skWash));
             }
             float skSnow = 0.0;
             if (uSnowAmount > 0.01) {
               float skSn = clamp(uSnowAmount, 0.0, 1.0);
               skSnow = smoothstep(0.52, 0.84, skN.y) * skSn * clamp(0.55 + 0.45 * skLowerEdge + 0.25 * skDustNoise, 0.0, 1.0);
               diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.95, 1.0), skSnow * 0.88);
               roughnessFactor = mix(roughnessFactor, 0.86, skSnow);
             }`
          )
          .replace(
            '#include <emissivemap_fragment>',
            `#include <emissivemap_fragment>
             totalEmissiveRadiance *= (1.0 - skGrime * 0.60) * (1.0 - skSnow * 0.75);
             {
               vec3 skVVec = cameraPosition - vSkyWorldPos;
               float skVLen = length(skVVec);
               vec3 skV = skVLen > 1e-4 ? (skVVec / skVLen) : vec3(0.0, 1.0, 0.0);
               float skNdotV = clamp(dot(skN, skV), 0.0, 1.0);
               float skFresnel = pow(1.0 - skNdotV, 3.8);
               float skDay = 1.0 - clamp(uNightGlow, 0.0, 1.0);
               float skClean = (1.0 - skGrime * 0.75) * (1.0 - skSnow);
               vec3 skSkyCol = mix(uSkyHorizon, uSkyTop, clamp(0.35 + 0.55 * skN.y, 0.0, 1.0));
               vec3 skL = normalize(uSunDir);
               float skSunUp = smoothstep(0.04, 0.30, skL.y);
               vec3 skHVec = skL + skV;
               float skHLen = length(skHVec);
               vec3 skH = skHLen > 1e-4 ? (skHVec / skHLen) : skN;
               float skNdotH = clamp(dot(skN, skH), 0.0, 1.0);
               float skNdotL = clamp(dot(skN, skL), 0.0, 1.0);
               float skSunGate = smoothstep(0.03, 0.24, skL.y) * smoothstep(0.0, 0.16, skNdotL);
               float skRainBoost = 1.0 + clamp(uRainWet, 0.0, 1.0) * 0.55;
               float skSpecRaw = (pow(skNdotH, 68.0) * 0.72 + pow(skNdotH, 20.0) * 0.16) * skSunGate * clamp(uSunGlint * 1.8, 0.0, 1.2) * skRainBoost * skDay * skClean;
               float skSpecSoft = skSpecRaw / (1.0 + skSpecRaw * 1.35);
               vec3 skSpecCol = mix(vec3(1.0, 0.96, 0.88), uSkyHorizon * 1.12, 0.30);
               totalEmissiveRadiance += skSkyCol * skFresnel * (0.28 + 0.12 * skSunUp) * skDay * skClean + skSpecCol * min(skSpecSoft * 0.78, 0.48);
             }`
          );
    };
  }

  // Crisp metallic grazing sky-rim, directional sun specular glint & winter rime-frost sparkle on roof ridge caps, parapet flashings, drip edges & atrium mullions
  _patchRoofFlashMaterial(mat) {
    mat.userData.keepShaderHook = true;
    mat.userData.noBake = true;
    mat.customProgramCacheKey = () => 'cornell-roof-flash-v4';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSunDir = this._facadeUniforms.uSunDir;
      shader.uniforms.uSunGlint = this._facadeUniforms.uSunGlint;
      shader.uniforms.uSkyTop = this._facadeUniforms.uSkyTop;
      shader.uniforms.uSkyHorizon = this._facadeUniforms.uSkyHorizon;
      shader.uniforms.uRainWet = this._facadeUniforms.uRainWet;
      shader.uniforms.uSnowAmount = this._facadeUniforms.uSnowAmount;
      shader.uniforms.uNightGlow = this._facadeUniforms.uNightGlow;
      shader.vertexShader =
        'varying vec3 vFlashWorldPos;\nvarying vec3 vFlashWorldNormal;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vFlashWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
           vFlashWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
        );
      shader.fragmentShader =
        `uniform vec3 uSunDir;
         uniform float uSunGlint;
         uniform vec3 uSkyTop;
         uniform vec3 uSkyHorizon;
         uniform float uRainWet;
         uniform float uSnowAmount;
         uniform float uNightGlow;
         varying vec3 vFlashWorldPos;
         varying vec3 vFlashWorldNormal;\n` +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `{
             float rfNLen = length(vFlashWorldNormal);
             vec3 rfN = rfNLen > 1e-4 ? (vFlashWorldNormal / rfNLen) : vec3(0.0, 1.0, 0.0);
             if (!gl_FrontFacing) rfN = -rfN;
             vec3 rfVVec = cameraPosition - vFlashWorldPos;
             float rfVLen = length(rfVVec);
             vec3 rfV = rfVLen > 1e-4 ? (rfVVec / rfVLen) : vec3(0.0, 1.0, 0.0);
             vec3 rfL = normalize(uSunDir);
             vec3 rfHVec = rfL + rfV;
             float rfHLen = length(rfHVec);
             vec3 rfH = rfHLen > 1e-4 ? (rfHVec / rfHLen) : rfN;
             float rfNdotV = clamp(dot(rfN, rfV), 0.0, 1.0);
             float rfNdotL = clamp(dot(rfN, rfL), 0.0, 1.0);
             float rfNdotH = clamp(dot(rfN, rfH), 0.0, 1.0);
             float rfFresnel = pow(1.0 - rfNdotV, 3.2);
             float rfUpCrest = smoothstep(0.32, 0.90, rfN.y);
             float rfSeam = 0.86 + 0.14 * sin((vFlashWorldPos.x + vFlashWorldPos.z) * 14.0 + vFlashWorldPos.y * 6.0);
             float rfSnowDamp = 1.0 - clamp(uSnowAmount, 0.0, 1.0) * 0.72;
             float rfNightDamp = mix(1.0, 0.18, clamp(uNightGlow, 0.0, 1.0));
             float rfWetBoost = 1.0 + clamp(uRainWet, 0.0, 1.0) * 0.52;
             vec3 rfSkyCol = mix(uSkyHorizon * vec3(0.95, 0.98, 1.04), uSkyTop * vec3(0.96, 1.02, 1.12), clamp(0.32 + 0.54 * rfN.y, 0.0, 1.0));
             vec3 rfRim = rfSkyCol * rfFresnel * (0.40 + 0.24 * clamp(uRainWet, 0.0, 1.0)) * mix(0.86, 1.18, rfUpCrest) * rfSeam * rfSnowDamp * rfNightDamp;
             float rfTight = pow(rfNdotH, 120.0);
             float rfBroad = pow(rfNdotH, 28.0);
             float rfSunGate = smoothstep(0.02, 0.24, rfL.y) * smoothstep(0.0, 0.18, rfNdotL);
             vec3 rfSunCol = mix(vec3(1.00, 0.95, 0.86), vec3(1.00, 0.78, 0.54), clamp(uNightGlow * 1.4, 0.0, 1.0));
             vec3 rfGlintRaw = rfSunCol * (rfTight * 1.04 + rfBroad * 0.26) * mix(0.78, 1.24, rfUpCrest) * rfSeam * rfSunGate * clamp(uSunGlint * 1.9, 0.0, 1.25) * rfWetBoost * rfSnowDamp * rfNightDamp;
             vec3 rfGlint = rfGlintRaw / (vec3(1.0) + rfGlintRaw * 0.95);
             vec3 rfFrostRim = vec3(0.0);
             vec3 rfFrostGlint = vec3(0.0);
             if (uSnowAmount > 0.01) {
               float rfSnow = clamp(uSnowAmount, 0.0, 1.0);
               float rfFrostUp = smoothstep(0.12, 0.78, rfN.y);
               float rfFrostMask = clamp(rfFrostUp * 0.75 + rfFresnel * 0.55, 0.0, 1.0);
               float rfIceA = sin(vFlashWorldPos.x * 27.3 + vFlashWorldPos.z * 21.9 + vFlashWorldPos.y * 13.7) * 0.5 + 0.5;
               float rfIceB = cos(vFlashWorldPos.x * 41.1 - vFlashWorldPos.z * 33.7 + vFlashWorldPos.y * 19.1) * 0.5 + 0.5;
               float rfCrystal = smoothstep(0.54, 0.95, rfIceA * rfIceB);
               vec3 rfFrostCol = mix(rfSkyCol, vec3(0.88, 0.95, 1.00), 0.52);
               rfFrostRim = rfFrostCol * pow(1.0 - rfNdotV, 3.0) * rfFrostMask * (0.40 * rfSnow) * rfNightDamp;
               rfFrostGlint = mix(rfSunCol, vec3(0.95, 0.98, 1.00), 0.35) * (pow(rfNdotH, 72.0) * (0.45 + 1.25 * rfCrystal) + rfBroad * 0.14 * rfFrostUp) * rfFrostMask * rfSunGate * clamp(uSunGlint * 1.9, 0.0, 1.25) * rfSnow * rfNightDamp * 0.65;
             }
             outgoingLight += rfRim + rfGlint + rfFrostRim + rfFrostGlint;
           }
           #include <opaque_fragment>`
        );
    };
  }

  // Crisp ground-contact AO band, per-building weathered stone contrast, sunlit water-table coping, drip-shadow crease, rain capillary splash & winter snow-bank seam on building plinths
  _patchPlinthAo(mat) {
    mat.userData.keepPBR = true;
    mat.userData.keepShaderHook = true;
    mat.customProgramCacheKey = () => 'cornell-plinth-ao-v3';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSnowAmount = this._roofWeatherUniforms.uSnowAmount;
      shader.uniforms.uRainWet = this._roofWeatherUniforms.uRainWet;
      shader.uniforms.uSunDir = this._facadeUniforms.uSunDir;
      shader.vertexShader =
        `#ifndef USE_COLOR
         attribute vec3 color;
         #endif
         varying vec3 vPlinthAo;
         varying vec3 vPlinthWorldPos;
         varying vec3 vPlinthWorldNormal;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vPlinthAo = color.rgb;
           vPlinthWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
           vPlinthWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
        );
      shader.fragmentShader =
        `uniform float uSnowAmount;
         uniform float uRainWet;
         uniform vec3 uSunDir;
         varying vec3 vPlinthAo;
         varying vec3 vPlinthWorldPos;
         varying vec3 vPlinthWorldNormal;\n` +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
             vec3 pN = normalize(vPlinthWorldNormal);
             vec3 pSun = normalize(uSunDir);
             float pSide = 1.0 - smoothstep(0.65, 0.92, abs(pN.y));
             float pNoise = sin(vPlinthWorldPos.x * 1.85 + vPlinthWorldPos.z * 2.05) * 0.5 + 0.5;
             float pNoiseFine = sin(vPlinthWorldPos.x * 6.3 - vPlinthWorldPos.z * 5.7 + vPlinthWorldPos.y * 4.2) * 0.5 + 0.5;
             float pMineral = mix(pNoise, pNoiseFine, 0.42);
             float hGround = max(vPlinthAo.x, 0.0);
             float dTop = max(vPlinthAo.y, 0.0);
             float stoneTone = clamp(vPlinthAo.z, 0.0, 1.0);
             vec3 sandstoneTint = vec3(1.14, 0.96, 0.78);
             vec3 limestoneTint = vec3(1.22, 1.19, 1.10);
             vec3 bluestoneTint = vec3(0.74, 0.78, 0.84);
             float tSandToLime = smoothstep(0.15, 0.50, stoneTone);
             float tLimeToBlue = smoothstep(0.50, 0.85, stoneTone);
             vec3 stoneTint = mix(mix(sandstoneTint, limestoneTint, tSandToLime), bluestoneTint, tLimeToBlue);
             vec3 mineralVar = mix(vec3(0.92, 0.91, 0.89), vec3(1.07, 1.05, 1.02), pMineral);
             diffuseColor.rgb *= stoneTint * mineralVar;
             float contactBand = (1.0 - smoothstep(0.0, 0.68 + 0.10 * pNoise, hGround)) * pSide;
             vec3 earthMossTint = mix(vec3(0.54, 0.57, 0.52), vec3(0.68, 0.67, 0.62), smoothstep(0.0, 0.68, hGround));
             diffuseColor.rgb *= mix(vec3(1.0), earthMossTint, contactBand);
             float pSunBevel = smoothstep(-0.1, 0.85, dot(pN, pSun)) * smoothstep(0.02, 0.25, pSun.y) * (1.0 - uRainWet * 0.55) * (1.0 - uSnowAmount * 0.65);
             float copingHighlight = (1.0 - smoothstep(0.0, 0.10, dTop)) * pSide;
             float waterTableLip = smoothstep(0.0, 0.032, dTop) * (1.0 - smoothstep(0.055, 0.13, dTop)) * pSide;
             float dripCrease = smoothstep(0.06, 0.14, dTop) * (1.0 - smoothstep(0.18, 0.38, dTop)) * pSide;
             float pAshlarCourse = sin(vPlinthWorldPos.y * 14.5 + pNoise * 1.4) * 0.5 + 0.5;
             diffuseColor.rgb *= mix(1.0, 1.14 + 0.14 * pSunBevel, copingHighlight);
             diffuseColor.rgb += vec3(0.052, 0.049, 0.042) * waterTableLip * pSunBevel;
             diffuseColor.rgb *= mix(1.0, 0.54, dripCrease);
             float plinthSplash = 0.0;
             if (uRainWet > 0.001) {
               plinthSplash = (1.0 - smoothstep(0.0, 0.90 + 0.14 * pNoise, hGround)) * pSide * uRainWet;
               diffuseColor.rgb *= mix(1.0, 0.68, plinthSplash);
             }
             float plinthSnowSeam = 0.0;
             if (uSnowAmount > 0.001) {
               float sDrift = sin(vPlinthWorldPos.x * 0.41 - vPlinthWorldPos.z * 0.37) * 0.5 + 0.5;
               plinthSnowSeam = (1.0 - smoothstep(0.0, 0.45 + 0.12 * sDrift, hGround)) * pSide * uSnowAmount * mix(0.55, 0.85, sDrift);
               diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.91, 0.94, 0.98), plinthSnowSeam);
             }`
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>
             float pChiselRough = (pAshlarCourse - 0.5) * 0.08 - waterTableLip * pSunBevel * 0.10 + dripCrease * 0.09;
             roughnessFactor = clamp(roughnessFactor + mix(0.03, -0.05, tLimeToBlue) + (pNoiseFine - 0.5) * 0.06 + pChiselRough, 0.18, 0.98);
             if (plinthSplash > 0.001) {
               roughnessFactor = mix(roughnessFactor, 0.22, plinthSplash * 0.75);
             }
             if (plinthSnowSeam > 0.001) {
               roughnessFactor = mix(roughnessFactor, 0.86, plinthSnowSeam);
             }`
          );
    };
  }

  // Sways instanced crowns in the vertex shader using the same wind uniforms as the quad grass
  _patchCanopyWind(mat) {
    const wind = this.terrain.getWindUniforms?.() || { uTime: { value: 0 }, uWindStrength: { value: 1.0 } };
    mat.customProgramCacheKey = () => 'cornell-tree-canopy-wind-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = wind.uTime;
      shader.uniforms.uWindStrength = wind.uWindStrength;
      shader.vertexShader =
        'uniform float uTime;\nuniform float uWindStrength;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           #ifdef USE_INSTANCING
             float phase = instanceMatrix[3].x * 0.09 + instanceMatrix[3].z * 0.07;
             float w = smoothstep(1.8, 7.5, position.y);
             float flutter = sin(uTime * 2.8 + position.x * 1.6 + position.z * 1.4 + phase) * 0.055;
             vec3 sway = vec3(
               sin(uTime * 1.15 + phase) * 0.22 + flutter,
               0.0,
               cos(uTime * 0.92 + phase * 1.3) * 0.16 + flutter
             ) * w * uWindStrength;
             // World-space gust direction expressed in each tree's own rotated frame
             transformed += (sway * mat3(instanceMatrix)) / length(instanceMatrix[0].xyz);
           #endif`
        );
    };
  }

  _syncFacadeSkyUniforms() {
    if (!this._facadeUniforms) return;
    const raw = Math.max(0, Math.min(1.4, Number(this._currentNightIntensity) || 0));
    const weather = this._currentWeather || 'clear';
    const ss = (e0, e1, x) => {
      const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    };
    const duskT = ss(0.05, 0.45, raw);
    const nightT = ss(0.55, 1.05, raw);

    let dayTop = '#366fb5', dayHor = '#cde2f6', dayGlint = 0.30;
    let sunTop = '#3c4476', sunHor = '#eba062', sunGlint = 0.42;
    let dayDx = -0.46, dayDy = 0.58, dayDz = -0.67;
    let sunDx = -0.68, sunDy = 0.19, sunDz = -0.71;
    if (weather === 'rain') {
      dayTop = '#4c5b6c'; dayHor = '#8795a3'; dayGlint = 0.04;
      dayDx = -0.44; dayDy = 0.54; dayDz = -0.71;
      sunTop = '#323a4d'; sunHor = '#766e6d'; sunGlint = 0.03;
      sunDx = -0.68; sunDy = 0.18; sunDz = -0.71;
    } else if (weather === 'winter') {
      dayTop = '#567ead'; dayHor = '#dbe8f6'; dayGlint = 0.26;
      dayDx = -0.50; dayDy = 0.44; dayDz = -0.74;
      sunTop = '#444e7a'; sunHor = '#e49a6c'; sunGlint = 0.38;
      sunDx = -0.68; sunDy = 0.18; sunDz = -0.71;
    }

    this._tmpColorA.set(dayTop);
    this._tmpColorB.set(sunTop);
    this._tmpColorC.set('#0a1426');
    const skyTop = this._facadeUniforms.uSkyTop.value.copy(this._tmpColorA).lerp(this._tmpColorB, duskT).lerp(this._tmpColorC, nightT);
    skyTop.r = Math.max(0, Math.min(1, Number.isFinite(skyTop.r) ? skyTop.r : 0.1));
    skyTop.g = Math.max(0, Math.min(1, Number.isFinite(skyTop.g) ? skyTop.g : 0.2));
    skyTop.b = Math.max(0, Math.min(1, Number.isFinite(skyTop.b) ? skyTop.b : 0.4));

    this._tmpColorA.set(dayHor);
    this._tmpColorB.set(sunHor);
    this._tmpColorC.set('#1b2e49');
    const skyHor = this._facadeUniforms.uSkyHorizon.value.copy(this._tmpColorA).lerp(this._tmpColorB, duskT).lerp(this._tmpColorC, nightT);
    skyHor.r = Math.max(0, Math.min(1, Number.isFinite(skyHor.r) ? skyHor.r : 0.5));
    skyHor.g = Math.max(0, Math.min(1, Number.isFinite(skyHor.g) ? skyHor.g : 0.6));
    skyHor.b = Math.max(0, Math.min(1, Number.isFinite(skyHor.b) ? skyHor.b : 0.7));

    this._tmpVecA.set(dayDx, dayDy, dayDz).normalize();
    this._tmpVecB.set(sunDx, sunDy, sunDz).normalize();
    this._tmpVecC.set(-0.45, 0.48, -0.75).normalize();
    const sunDir = this._facadeUniforms.uSunDir.value.copy(this._tmpVecA).lerp(this._tmpVecB, duskT).lerp(this._tmpVecC, nightT);
    if (sunDir.lengthSq() > 1e-6) {
      sunDir.normalize();
    } else {
      sunDir.set(-0.45, 0.55, -0.70).normalize();
    }

    const glint = (dayGlint + (sunGlint - dayGlint) * duskT) * (1 - nightT);
    this._facadeUniforms.uSunGlint.value = Number.isFinite(glint) ? Math.max(0, Math.min(0.55, glint)) : 0;
  }

  setNightGlow(intensity) {
    const raw = Math.max(0, Math.min(1.4, Number(intensity) || 0));
    this._currentNightIntensity = raw;
    const ss = (e0, e1, x) => {
      const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    };
    const duskBlend = ss(0.05, 0.45, raw);
    const nightBlend = ss(0.55, 1.05, raw);
    const uNight = raw * ss(0.02, 0.18, raw);

    this._tmpColorA.set('#ffbd63');
    this._tmpColorB.set('#ffe4b8');
    this._tmpColorA.lerp(this._tmpColorB, nightBlend);
    const facadeIntensity = duskBlend * raw * (1.68 + (1.32 - 1.68) * nightBlend);

    if (this._facadeUniforms) {
      this._facadeUniforms.uNightGlow.value = uNight;
      this._syncFacadeSkyUniforms();
    }

    for (const m of this.windowMaterials) {
      m.emissive.copy(this._tmpColorA);
      m.emissiveIntensity = facadeIntensity;
    }
    if (this._detailMats) {
      if (this._detailMats.doorGlass) {
        this._detailMats.doorGlass.emissiveIntensity = 0.18 * duskBlend + (0.30 - 0.18) * nightBlend;
      }
      if (this._detailMats.sconceGlow) {
        this._detailMats.sconceGlow.emissiveIntensity = 1.25 * duskBlend + (1.85 - 1.25) * nightBlend;
      }
      if (this._detailMats.skylightGlass) {
        this._tmpColorA.set('#ffc16b');
        this._tmpColorB.set('#ffd796');
        this._detailMats.skylightGlass.emissive.copy(this._tmpColorA).lerp(this._tmpColorB, nightBlend * 0.65);
        this._detailMats.skylightGlass.emissiveIntensity = 0.56 * duskBlend + (0.82 - 0.56) * nightBlend;
      }
      if (this._detailMats.vestibuleInterior) {
        this._tmpColorA.set('#ffb152');
        this._tmpColorB.set('#ffc978');
        this._detailMats.vestibuleInterior.emissive.copy(this._tmpColorA).lerp(this._tmpColorB, nightBlend);
        this._detailMats.vestibuleInterior.emissiveIntensity = 0.10 + 0.80 * duskBlend + 0.60 * nightBlend;
      }
      if (this._detailMats.thresholdGlow) {
        this._tmpColorA.set('#ffae4c');
        this._tmpColorB.set('#ffcb7d');
        this._detailMats.thresholdGlow.emissive.copy(this._tmpColorA).lerp(this._tmpColorB, nightBlend);
        this._detailMats.thresholdGlow.emissiveIntensity = 0.06 + 0.89 * duskBlend + 0.75 * nightBlend;
      }
      if (this._detailMats.dormerGlassLit) {
        this._tmpColorA.set('#ffb354');
        this._tmpColorB.set('#ffd996');
        this._detailMats.dormerGlassLit.emissive.copy(this._tmpColorA).lerp(this._tmpColorB, nightBlend);
        this._detailMats.dormerGlassLit.emissiveIntensity = 0.62 * duskBlend + (0.95 - 0.62) * nightBlend;
      }
      if (this._detailMats.dormerGlassDim) {
        this._tmpColorA.set('#e89c48');
        this._tmpColorB.set('#f2c47d');
        this._detailMats.dormerGlassDim.emissive.copy(this._tmpColorA).lerp(this._tmpColorB, nightBlend);
        this._detailMats.dormerGlassDim.emissiveIntensity = 0.24 * duskBlend + (0.38 - 0.24) * nightBlend;
      }
      if (this._detailMats.dormerGlassDark) {
        this._detailMats.dormerGlassDark.emissiveIntensity = 0;
      }
    }
    if (this._bespokeGlassMat) {
      this._bespokeGlassMat.emissiveIntensity = 0.32 * duskBlend + (0.48 - 0.32) * nightBlend;
    }
  }

  _applyMasonryWetness(wet, isWinter = false) {
    const w = Math.max(0, Math.min(1, Number(wet) || 0));
    if (this._plinthMat) {
      this._plinthMat.roughness = 0.92 - 0.50 * w;
      const shade = 1.0 - 0.28 * w;
      this._plinthMat.color.setRGB(shade, shade, shade * (1.0 + 0.02 * w));
    }
    if (this._detailMats) {
      if (this._detailMats.roofFlash) {
        this._detailMats.roofFlash.roughness = 0.48 - 0.26 * w;
      }
      if (this._detailMats.stepStone) {
        if (isWinter) {
          this._detailMats.stepStone.color.set('#b6c0ca');
        } else {
          this._detailMats.stepStone.color.setRGB(
            0.561 - 0.185 * w,
            0.565 - 0.180 * w,
            0.541 - 0.165 * w
          );
        }
      }
      if (this._detailMats.chimneyBrick) {
        if (isWinter) {
          this._detailMats.chimneyBrick.color.set('#a88d88');
        } else {
          this._detailMats.chimneyBrick.color.setRGB(
            0.557 - 0.155 * w,
            0.275 - 0.085 * w,
            0.220 - 0.072 * w
          );
        }
      }
      if (this._detailMats.chimneyCrown) {
        if (isWinter) {
          this._detailMats.chimneyCrown.roughness = 0.76;
          this._detailMats.chimneyCrown.color.set('#dde6f0');
        } else {
          this._detailMats.chimneyCrown.roughness = 0.78 - 0.36 * w;
          this._detailMats.chimneyCrown.color.setRGB(
            0.839 - 0.20 * w,
            0.816 - 0.19 * w,
            0.761 - 0.17 * w
          );
        }
      }
      if (this._detailMats.flueClay) {
        if (isWinter) {
          this._detailMats.flueClay.roughness = 0.78;
          this._detailMats.flueClay.color.set('#ab9086');
        } else {
          this._detailMats.flueClay.roughness = 0.86 - 0.38 * w;
          this._detailMats.flueClay.color.setRGB(
            0.549 - 0.145 * w,
            0.290 - 0.085 * w,
            0.212 - 0.068 * w
          );
        }
      }
    }
  }

  setRainWetness(wet) {
    const w = Math.max(0, Math.min(1, Number(wet) || 0));
    if (this._facadeUniforms?.uRainWet) {
      this._facadeUniforms.uRainWet.value = w;
    }
    if (this._roofWeatherUniforms?.uRainWet && this._roofWeatherUniforms.uRainWet !== this._facadeUniforms?.uRainWet) {
      this._roofWeatherUniforms.uRainWet.value = w;
    }
    this._applyMasonryWetness(w, this._currentWeather === 'winter');
  }

  setWeatherVisuals(weather) {
    this._currentWeather = weather || 'clear';
    const isRain = weather === 'rain';
    const isWinter = weather === 'winter';
    if (this._roofWeatherUniforms) {
      this._roofWeatherUniforms.uSnowAmount.value = isWinter ? 1.0 : 0.0;
      if (!this._sharedTerrainRainWet) {
        this._roofWeatherUniforms.uRainWet.value = isRain ? 1.0 : 0.0;
      }
    }
    if (this._facadeUniforms) {
      this._facadeUniforms.uSnowAmount.value = isWinter ? 1.0 : 0.0;
      if (!this._sharedTerrainRainWet) {
        this._facadeUniforms.uRainWet.value = isRain ? 1.0 : 0.0;
      }
      this._syncFacadeSkyUniforms();
    }
    this._applyMasonryWetness(isRain ? 1.0 : 0.0, isWinter);
    if (this._detailMats) {
      if (this._detailMats.hedge) {
        this._detailMats.hedge.color.set(isWinter ? '#6e8c78' : (isRain ? '#264d29' : '#2f5c30'));
      }
    }
    if (this.roadMaterial) {
      this.roadMaterial.roughness = weather === 'rain' ? 0.36 : (weather === 'winter' ? 0.82 : 1.0);
      this.roadMaterial.metalness = weather === 'rain' ? 0.32 : 0.08;
    }
    if (this.pathMaterial) {
      this.pathMaterial.roughness = weather === 'rain' ? 0.44 : (weather === 'winter' ? 0.88 : 1.0);
      this.pathMaterial.metalness = weather === 'rain' ? 0.22 : 0.04;
    }
    if (this.foliageMat) {
      this.foliageMat.color.set(weather === 'winter' ? '#d4e2ef' : '#ffffff');
    }
  }
}
