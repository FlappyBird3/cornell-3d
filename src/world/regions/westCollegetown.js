import * as THREE from 'three';

/**
 * CORNELL 3D — West Campus, Libe Slope, Collegetown & Cascadilla Gorge Region
 * Coordinates in meters relative to Arts Quad origin (lat 42.4480, lon -76.4846).
 * +X = East, -Z = North, +Y = Up.
 */

function makeLlenrocGothicTexture(cols = 3, rows = 4) {
  const W = 512;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');

  const ec = document.createElement('canvas');
  ec.width = W;
  ec.height = H;
  const eg = ec.getContext('2d');
  eg.fillStyle = '#000000';
  eg.fillRect(0, 0, W, H);

  const bc = document.createElement('canvas');
  bc.width = W;
  bc.height = H;
  const bg = bc.getContext('2d');
  bg.fillStyle = 'rgb(72,72,72)';
  bg.fillRect(0, 0, W, H);

  const rc = document.createElement('canvas');
  rc.width = W;
  rc.height = H;
  const rg = rc.getContext('2d');
  rg.fillStyle = 'rgb(244,244,244)';
  rg.fillRect(0, 0, W, H);

  // Coursed Ithaca Llenroc bluestone / warm sandstone masonry (rich blue-grey + rust-ochre variation)
  g.fillStyle = '#79756c';
  g.fillRect(0, 0, W, H);
  const tones = ['#5f6973', '#6b727a', '#867867', '#967860', '#7a756b', '#5a636d', '#8e6f57', '#717478', '#99826a', '#646b72'];
  for (let y = 0; y < H; y += 14) {
    const rowIdx = (y / 14) | 0;
    const off = (rowIdx % 2) * 20;
    for (let x = -24; x < W + 24; x += 42) {
      const bw = 38 + (((x * 7 + y * 13) & 7) - 3);
      const tIdx = Math.abs((x * 3 + y * 5 + rowIdx * 7) | 0) % tones.length;
      g.fillStyle = tones[tIdx];
      g.fillRect(x + off + 1, y + 1, bw, 12);
      const bv = 186 + ((tIdx * 9) % 44);
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(x + off + 1.5, y + 1.5, bw - 1, 11);
      const rv = 194 + ((tIdx * 5) % 34);
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(x + off + 1.5, y + 1.5, bw - 1, 11);
    }
    g.fillStyle = 'rgba(42, 39, 35, 0.34)';
    g.fillRect(0, y, W, 1.5);
  }
  // Darker damp course in the lowest ~0.6 m (bottom ~16% of facade tile)
  const dampGrad = g.createLinearGradient(0, H * 0.82, 0, H);
  dampGrad.addColorStop(0, 'rgba(26, 28, 24, 0)');
  dampGrad.addColorStop(0.55, 'rgba(24, 26, 22, 0.20)');
  dampGrad.addColorStop(1, 'rgba(18, 20, 17, 0.38)');
  g.fillStyle = dampGrad;
  g.fillRect(0, H * 0.82, W, H * 0.18);

  // Indiana limestone horizontal stringcourses + strictly clipped Collegiate Gothic lancet windows
  const cellW = W / cols;
  const cellH = H / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = r * cellH;
    g.fillStyle = '#cfc7b8';
    g.fillRect(0, y0, W, 7);
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(0, y0 + 7, W, 3);
    bg.fillStyle = 'rgb(236,236,236)';
    bg.fillRect(0, y0, W, 7);
    bg.fillStyle = 'rgb(64,64,64)';
    bg.fillRect(0, y0 + 7, W, 3);
    rg.fillStyle = 'rgb(206,206,206)';
    rg.fillRect(0, y0, W, 7);

    // Indiana limestone sills with vertical rain run-off streaks below
    for (let col = 0; col < cols; col++) {
      const cx = (col + 0.5) * cellW;
      const winW = cellW * 0.46;
      const winH = cellH * 0.62;
      const wx = cx - winW * 0.5;
      const wy = y0 + cellH * 0.22;
      const streak = g.createLinearGradient(0, wy + winH + 6, 0, wy + winH + 34);
      streak.addColorStop(0, 'rgba(30, 28, 24, 0.28)');
      streak.addColorStop(1, 'rgba(30, 28, 24, 0)');
      g.fillStyle = streak;
      g.fillRect(wx - 4, wy + winH + 6, 8, 28);
      g.fillRect(wx + winW - 4, wy + winH + 6, 8, 28);
    }

    for (let col = 0; col < cols; col++) {
      const cx = (col + 0.5) * cellW;
      const winW = cellW * 0.46;
      const winH = cellH * 0.62;
      const wx = cx - winW * 0.5;
      const wy = y0 + cellH * 0.22;
      const springY = wy + winW * 0.42;

      // Limestone pointed-arch hood-moulding surround
      const traceHood = (target) => {
        target.beginPath();
        target.moveTo(wx - 7, wy + winH + 6);
        target.lineTo(wx - 7, springY);
        target.quadraticCurveTo(wx - 7, wy - 7, cx, wy - 11);
        target.quadraticCurveTo(wx + winW + 7, wy - 7, wx + winW + 7, springY);
        target.lineTo(wx + winW + 7, wy + winH + 6);
        target.closePath();
      };
      g.fillStyle = '#d3cbbd';
      traceHood(g);
      g.fill();
      bg.fillStyle = 'rgb(240,240,240)';
      traceHood(bg);
      bg.fill();
      rg.fillStyle = 'rgb(204,204,204)';
      traceHood(rg);
      rg.fill();

      // Shared pointed-arch path used to strictly clip diffuse, emissive, bump & roughness
      const traceLancet = (target) => {
        target.beginPath();
        target.moveTo(wx, wy + winH);
        target.lineTo(wx, springY);
        target.quadraticCurveTo(wx, wy, cx, wy - 4);
        target.quadraticCurveTo(wx + winW, wy, wx + winW, springY);
        target.lineTo(wx + winW, wy + winH);
        target.closePath();
      };

      const warm = ((r * 5 + col * 3) % 4) === 0;
      g.save();
      eg.save();
      bg.save();
      rg.save();
      traceLancet(g);
      g.clip();
      traceLancet(eg);
      eg.clip();
      traceLancet(bg);
      bg.clip();
      traceLancet(rg);
      rg.clip();

      const grad = g.createLinearGradient(wx, wy - 4, wx, wy + winH);
      if (warm) {
        grad.addColorStop(0, '#5a4a33');
        grad.addColorStop(0.55, '#b69054');
        grad.addColorStop(1, '#e0bc74');
      } else {
        grad.addColorStop(0, '#1e2c39');
        grad.addColorStop(1, '#364b5f');
      }
      g.fillStyle = grad;
      g.fillRect(wx - 2, wy - 8, winW + 4, winH + 12);

      // Recessed glossy glass panes in bump & roughness maps
      bg.fillStyle = 'rgb(42,42,42)';
      bg.fillRect(wx - 2, wy - 8, winW + 4, winH + 12);
      rg.fillStyle = 'rgb(38,38,38)';
      rg.fillRect(wx - 2, wy - 8, winW + 4, winH + 12);

      if (warm) {
        const eGrad = eg.createLinearGradient(wx, wy - 4, wx, wy + winH);
        eGrad.addColorStop(0, '#3a2d18');
        eGrad.addColorStop(0.55, '#b08642');
        eGrad.addColorStop(1, '#f0c878');
        eg.fillStyle = eGrad;
        eg.fillRect(wx - 2, wy - 8, winW + 4, winH + 12);
      }

      // Stone central mullion & leaded transoms drawn STRICTLY inside clip and masked from emissive
      g.fillStyle = '#c8bfb0';
      g.fillRect(cx - 2.5, wy - 6, 5, winH + 8);
      bg.fillStyle = 'rgb(196,196,196)';
      bg.fillRect(cx - 2.5, wy - 6, 5, winH + 8);
      rg.fillStyle = 'rgb(212,212,212)';
      rg.fillRect(cx - 2.5, wy - 6, 5, winH + 8);
      g.fillStyle = '#22262b';
      bg.fillStyle = 'rgb(156,156,156)';
      rg.fillStyle = 'rgb(186,186,186)';
      for (let t = 1; t <= 3; t++) {
        g.fillRect(wx, wy + (winH * t) / 4, winW, 2.5);
        bg.fillRect(wx, wy + (winH * t) / 4, winW, 2.5);
        rg.fillRect(wx, wy + (winH * t) / 4, winW, 2.5);
      }

      if (warm) {
        eg.fillStyle = '#000000';
        eg.fillRect(cx - 3.5, wy - 6, 7, winH + 8);
        for (let t = 1; t <= 3; t++) {
          eg.fillRect(wx, wy + (winH * t) / 4 - 0.5, winW, 3.5);
        }
      }

      rg.restore();
      bg.restore();
      eg.restore();
      g.restore();

      // Limestone sill bar
      g.fillStyle = '#cfc7b8';
      g.fillRect(wx - 9, wy + winH + 3, winW + 18, 5);
      bg.fillStyle = 'rgb(245,245,245)';
      bg.fillRect(wx - 9, wy + winH + 3, winW + 18, 5);
      rg.fillStyle = 'rgb(208,208,208)';
      rg.fillRect(wx - 9, wy + winH + 3, winW + 18, 5);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const emissiveMap = new THREE.CanvasTexture(ec);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  return { map, emissiveMap, bumpMap, roughnessMap };
}

function makeBrickStorefrontTexture() {
  const W = 512;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');

  // Matching emissive, height bump & roughness canvases
  const ec = document.createElement('canvas');
  ec.width = W;
  ec.height = H;
  const eg = ec.getContext('2d');
  eg.fillStyle = '#000000';
  eg.fillRect(0, 0, W, H);

  const bc = document.createElement('canvas');
  bc.width = W;
  bc.height = H;
  const bg = bc.getContext('2d');
  bg.fillStyle = 'rgb(74,74,74)';
  bg.fillRect(0, 0, W, H);

  const rc = document.createElement('canvas');
  rc.width = W;
  rc.height = H;
  const rg = rc.getContext('2d');
  rg.fillStyle = 'rgb(248,248,248)';
  rg.fillRect(0, 0, W, H);

  // Warm Ithaca Collegetown red-brown brick with matte recessed mortar
  g.fillStyle = '#5c4b42';
  g.fillRect(0, 0, W, H);
  const bTones = ['#7c3429', '#8b3e30', '#6a2c22', '#944536', '#723228', '#83392c'];
  for (let y = 0; y < H; y += 10) {
    const off = ((y / 10) & 1) * 14;
    for (let x = -16; x < W + 16; x += 28) {
      const idx = Math.abs((x * 3 + y * 7) | 0) % bTones.length;
      g.fillStyle = bTones[idx];
      g.fillRect(x + off + 1, y + 1, 25, 8);
      const bv = 194 + (idx % 4) * 8;
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(x + off + 1.2, y + 1.2, 24.6, 7.6);
      const rv = 192 + (idx % 4) * 7;
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(x + off + 1.2, y + 1.2, 24.6, 7.6);
    }
    g.fillStyle = 'rgba(46, 38, 34, 0.28)';
    g.fillRect(0, y, W, 1);
  }
  const brickDamp = g.createLinearGradient(0, H * 0.84, 0, H);
  brickDamp.addColorStop(0, 'rgba(22, 18, 16, 0)');
  brickDamp.addColorStop(1, 'rgba(22, 18, 16, 0.28)');
  g.fillStyle = brickDamp;
  g.fillRect(0, H * 0.84, W, H * 0.16);

  // Limestone upper cornice & mid-floor stringcourse
  g.fillStyle = '#d8d0c2';
  g.fillRect(0, 0, W, 18);
  g.fillStyle = '#b9b0a1';
  g.fillRect(0, 18, W, 5);
  g.fillStyle = '#d4ccbe';
  g.fillRect(0, 245, W, 14);
  bg.fillStyle = 'rgb(240,240,240)';
  bg.fillRect(0, 0, W, 18);
  bg.fillRect(0, 245, W, 14);
  rg.fillStyle = 'rgb(206,206,206)';
  rg.fillRect(0, 0, W, 18);
  rg.fillRect(0, 245, W, 14);

  // Upper floor Collegetown apartment sash windows (4 bays)
  for (let i = 0; i < 4; i++) {
    const wx = 32 + i * 120;
    const wy = 56;
    const ww = 72;
    const wh = 132;
    g.fillStyle = '#d9d1c3';
    g.fillRect(wx - 6, wy - 10, ww + 12, 12); // lintel
    g.fillRect(wx - 6, wy + wh, ww + 12, 9); // sill
    bg.fillStyle = 'rgb(242,242,242)';
    bg.fillRect(wx - 6, wy - 10, ww + 12, 12);
    bg.fillRect(wx - 6, wy + wh, ww + 12, 9);
    rg.fillStyle = 'rgb(204,204,204)';
    rg.fillRect(wx - 6, wy - 10, ww + 12, 12);
    rg.fillRect(wx - 6, wy + wh, ww + 12, 9);

    g.fillStyle = '#1b2128';
    g.fillRect(wx - 3, wy - 2, ww + 6, wh + 4);
    bg.fillStyle = 'rgb(138,138,138)';
    bg.fillRect(wx - 3, wy - 2, ww + 6, wh + 4);
    rg.fillStyle = 'rgb(184,184,184)';
    rg.fillRect(wx - 3, wy - 2, ww + 6, wh + 4);

    const grad = g.createLinearGradient(wx, wy, wx, wy + wh);
    grad.addColorStop(0, i % 2 === 0 ? '#5c4a32' : '#263847');
    grad.addColorStop(1, i % 2 === 0 ? '#e3bd74' : '#405d75');
    g.fillStyle = grad;
    g.fillRect(wx, wy, ww, wh);
    bg.fillStyle = 'rgb(44,44,44)';
    bg.fillRect(wx, wy, ww, wh);
    rg.fillStyle = 'rgb(36,36,36)';
    rg.fillRect(wx, wy, ww, wh);

    g.fillStyle = '#e7e4dc';
    g.fillRect(wx, wy + wh * 0.48, ww, 4);
    g.fillRect(wx + ww * 0.48, wy, 3, wh);
    bg.fillStyle = 'rgb(176,176,176)';
    bg.fillRect(wx, wy + wh * 0.48, ww, 4);
    bg.fillRect(wx + ww * 0.48, wy, 3, wh);
    rg.fillStyle = 'rgb(198,198,198)';
    rg.fillRect(wx, wy + wh * 0.48, ww, 4);
    rg.fillRect(wx + ww * 0.48, wy, 3, wh);

    // Emissive mask for warm upper-floor apartment sash panes (mullions masked out in black)
    const eGrad = eg.createLinearGradient(wx, wy, wx, wy + wh);
    if (i % 2 === 0) {
      eGrad.addColorStop(0, '#4a3518');
      eGrad.addColorStop(0.55, '#c29346');
      eGrad.addColorStop(1, '#f4ca76');
    } else {
      eGrad.addColorStop(0, '#2a2012');
      eGrad.addColorStop(0.6, '#7a5c2c');
      eGrad.addColorStop(1, '#b68c48');
    }
    eg.fillStyle = eGrad;
    eg.fillRect(wx, wy, ww, wh);
    eg.fillStyle = '#000000';
    eg.fillRect(wx, wy + wh * 0.48 - 0.5, ww, 5);
    eg.fillRect(wx + ww * 0.48 - 0.5, wy, 4, wh);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = new THREE.CanvasTexture(ec);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.colorSpace = THREE.NoColorSpace;
  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  return { map, emissiveMap, bumpMap, roughnessMap };
}

function makeWestBronzePlaqueTexture(title, subtitle = '', year = '') {
  if (typeof document === 'undefined') return null;
  const W = 512;
  const H = 320;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  if (!c) return null;

  c.fillStyle = '#241a12';
  c.fillRect(0, 0, W, H);

  let seed = 1896;
  for (let i = 0; i < title.length; i++) seed = (seed * 31 + title.charCodeAt(i)) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed & 0xffff) / 0xffff;
  };
  for (let i = 0; i < 220; i++) {
    const gx = rand() * W;
    const gy = rand() * H;
    const gr = 2 + rand() * 7;
    c.fillStyle = i % 2 === 0 ? 'rgba(232,203,136,0.035)' : 'rgba(10,6,3,0.10)';
    c.beginPath();
    c.arc(gx, gy, gr, 0, Math.PI * 2);
    c.fill();
  }

  c.strokeStyle = '#e8cb88';
  c.lineWidth = 6;
  c.strokeRect(14, 14, W - 28, H - 28);
  c.strokeStyle = 'rgba(232, 203, 136, 0.72)';
  c.lineWidth = 2.5;
  c.strokeRect(26, 26, W - 52, H - 52);

  for (const rx of [36, W - 36]) {
    for (const ry of [36, H - 36]) {
      c.beginPath();
      c.arc(rx, ry, 7, 0, Math.PI * 2);
      c.fillStyle = '#c8a35a';
      c.fill();
      c.lineWidth = 1.5;
      c.strokeStyle = '#4a3520';
      c.stroke();
      c.beginPath();
      c.arc(rx - 1.5, ry - 1.5, 2.2, 0, Math.PI * 2);
      c.fillStyle = '#f8e5b2';
      c.fill();
    }
  }

  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#d7b56d';
  c.font = 'bold 17px Georgia, "Times New Roman", serif';
  c.fillText('CORNELL · 1865', W / 2, 58);
  c.strokeStyle = 'rgba(232, 203, 136, 0.55)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(W * 0.28, 76);
  c.lineTo(W * 0.72, 76);
  c.stroke();

  const titleFontSize = title.length > 26 ? 25 : title.length > 18 ? 30 : 35;
  c.fillStyle = '#f4dfa8';
  c.font = `bold ${titleFontSize}px Georgia, "Times New Roman", serif`;
  c.fillText(title, W / 2, subtitle ? 148 : 168, W - 88);

  if (subtitle) {
    c.fillStyle = '#dfc382';
    c.font = '21px Georgia, "Times New Roman", serif';
    c.fillText(subtitle, W / 2, 204, W - 96);
  }
  if (year) {
    c.fillStyle = '#e8cb88';
    c.font = 'bold 19px Georgia, "Times New Roman", serif';
    c.fillText(year, W / 2, 252, W - 120);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makeStonePBRTexture(style = 'ashlar') {
  if (typeof document === 'undefined') return { map: null, bumpMap: null, roughnessMap: null };
  const W = 256;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const bc = document.createElement('canvas');
  bc.width = W;
  bc.height = H;
  const bg = bc.getContext('2d');
  const rc = document.createElement('canvas');
  rc.width = W;
  rc.height = H;
  const rg = rc.getContext('2d');
  if (!g || !bg || !rg) return { map: null, bumpMap: null, roughnessMap: null };

  let seed = (style.charCodeAt(0) * 197 + style.length * 41) & 0xffff;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed & 0xffff) / 0xffff;
  };

  // Bright neutral diffuse base so each material's tint color is preserved cleanly
  g.fillStyle = 'rgb(236,234,230)';
  g.fillRect(0, 0, W, H);
  bg.fillStyle = 'rgb(88,88,88)';
  bg.fillRect(0, 0, W, H);
  rg.fillStyle = 'rgb(242,242,242)';
  rg.fillRect(0, 0, W, H);

  if (style === 'marble') {
    g.fillStyle = 'rgb(244,243,240)';
    g.fillRect(0, 0, W, H);
    bg.fillStyle = 'rgb(196,196,196)';
    bg.fillRect(0, 0, W, H);
    rg.fillStyle = 'rgb(138,138,138)';
    rg.fillRect(0, 0, W, H);
    for (let i = 0; i < 24; i++) {
      g.strokeStyle = i % 2 ? 'rgba(155,152,146,0.16)' : 'rgba(255,255,255,0.22)';
      g.lineWidth = 1 + rand() * 2.5;
      g.beginPath();
      const sy = rand() * H;
      g.moveTo(0, sy);
      g.quadraticCurveTo(W * 0.5, sy + (rand() - 0.5) * 44, W, sy + (rand() - 0.5) * 28);
      g.stroke();
    }
    for (let y = 0; y < H; y += 64) {
      bg.fillStyle = 'rgb(120,120,120)';
      bg.fillRect(0, y, W, 1.5);
      rg.fillStyle = 'rgb(218,218,218)';
      rg.fillRect(0, y, W, 1.5);
    }
  } else if (style === 'brick') {
    const rows = 20;
    const rh = H / rows;
    for (let r = 0; r < rows; r++) {
      const y0 = r * rh;
      const off = (r % 2) * 16;
      for (let x = -16; x < W + 16; x += 32) {
        const d = Math.round((rand() - 0.5) * 26);
        const v = Math.max(198, Math.min(252, 232 + d));
        const bx = x + off + 1;
        const by = y0 + 1;
        const bw = 29.5;
        const bh = rh - 2;
        g.fillStyle = `rgb(${v},${v - 2},${v - 3})`;
        g.fillRect(bx, by, bw, bh);
        g.fillStyle = 'rgba(255,250,240,0.16)';
        g.fillRect(bx, by, bw, 1.3);
        g.fillRect(bx, by, 1.3, bh);
        g.fillStyle = 'rgba(22,18,15,0.22)';
        g.fillRect(bx, by + bh - 1.3, bw, 1.3);
        g.fillRect(bx + bw - 1.3, by, 1.3, bh);
        const bv = Math.max(176, Math.min(234, 206 + d));
        bg.fillStyle = `rgb(${bv},${bv},${bv})`;
        bg.fillRect(bx + 0.2, by + 0.2, bw - 0.5, bh - 0.4);
        bg.fillStyle = 'rgb(242,242,242)';
        bg.fillRect(bx + 0.2, by + 0.2, bw - 0.5, 1.2);
        bg.fillStyle = 'rgb(112,112,112)';
        bg.fillRect(bx + 0.2, by + bh - 1.4, bw - 0.5, 1.2);
        const rv = Math.max(182, Math.min(220, 200 - Math.round(d * 0.5)));
        rg.fillStyle = `rgb(${rv},${rv},${rv})`;
        rg.fillRect(bx + 0.2, by + 0.2, bw - 0.5, bh - 0.4);
      }
    }
  } else if (style === 'shale') {
    // Stratified Devonian gorge shale ledges with chiseled lip bevels
    for (let y = 0; y < H; y += 6) {
      const d = Math.round((rand() - 0.5) * 34);
      const v = Math.max(186, Math.min(250, 224 + d));
      g.fillStyle = `rgb(${v},${v},${v + 2})`;
      g.fillRect(0, y, W, 5);
      g.fillStyle = 'rgba(255,252,246,0.16)';
      g.fillRect(0, y, W, 1.2);
      g.fillStyle = 'rgba(18,18,22,0.26)';
      g.fillRect(0, y + 4, W, 1.2);
      const bv = Math.max(120, Math.min(236, 184 + d * 1.2));
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(0, y, W, 5);
      bg.fillStyle = 'rgb(236,236,236)';
      bg.fillRect(0, y, W, 1.2);
      bg.fillStyle = 'rgb(96,96,96)';
      bg.fillRect(0, y + 4, W, 1.2);
      const rv = Math.max(196, Math.min(242, 220 - Math.round(d * 0.4)));
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(0, y, W, 5);
    }
  } else {
    // Coursed ashlar / bluestone / sandstone / concrete blocks with chiseled bevel relief
    const rows = style === 'concrete' ? 8 : 10;
    const rh = H / rows;
    for (let r = 0; r < rows; r++) {
      const y0 = Math.round(r * rh);
      const h = Math.round((r + 1) * rh) - y0;
      let x = -(r % 2) * 28;
      while (x < W) {
        const w = style === 'concrete' ? 64 : (40 + Math.round(rand() * 34));
        const d = Math.round((rand() - 0.5) * 22);
        const v = Math.max(200, Math.min(252, 234 + d));
        g.fillStyle = `rgb(${v},${v - 1},${v - 2})`;
        g.fillRect(x + 1, y0 + 1, w - 2, h - 2);
        g.fillStyle = 'rgba(255,250,240,0.18)';
        g.fillRect(x + 1.5, y0 + 1.5, Math.max(0, w - 3), 1.5);
        g.fillRect(x + 1.5, y0 + 1.5, 1.5, Math.max(0, h - 3));
        g.fillStyle = 'rgba(20,18,15,0.24)';
        g.fillRect(x + 1.5, y0 + h - 2.5, Math.max(0, w - 3), 1.5);
        g.fillRect(x + w - 2.5, y0 + 1.5, 1.5, Math.max(0, h - 3));
        const bv = Math.max(178, Math.min(234, 206 + d));
        bg.fillStyle = `rgb(${bv},${bv},${bv})`;
        bg.fillRect(x + 1.5, y0 + 1.5, w - 3, h - 3);
        bg.fillStyle = 'rgb(244,244,244)';
        bg.fillRect(x + 1.5, y0 + 1.5, Math.max(0, w - 3), 1.5);
        bg.fillRect(x + 1.5, y0 + 1.5, 1.5, Math.max(0, h - 3));
        bg.fillStyle = 'rgb(108,108,108)';
        bg.fillRect(x + 1.5, y0 + h - 2.5, Math.max(0, w - 3), 1.5);
        bg.fillRect(x + w - 2.5, y0 + 1.5, 1.5, Math.max(0, h - 3));
        const rv = Math.max(182, Math.min(222, 202 - Math.round(d * 0.5)));
        rg.fillStyle = `rgb(${rv},${rv},${rv})`;
        rg.fillRect(x + 1.5, y0 + 1.5, w - 3, h - 3);
        x += w;
      }
    }
  }
  // Fine mineral speckle & weathering grain, sill/course runoff streaks & lower damp band
  for (let i = 0; i < 180; i++) {
    const sx = Math.floor(rand() * W);
    const sy = Math.floor(rand() * H);
    const sw = 1 + Math.floor(rand() * 5);
    const sh = 1 + Math.floor(rand() * 4);
    g.fillStyle = i % 3 === 0 ? 'rgba(34,30,26,0.12)' : 'rgba(255,253,248,0.08)';
    g.fillRect(sx, sy, sw, sh);
    if (i % 2 === 0) {
      bg.fillStyle = i % 4 === 0 ? 'rgba(130,130,130,0.22)' : 'rgba(235,235,235,0.18)';
      bg.fillRect(sx, sy, sw, sh);
    }
  }
  if (style !== 'marble') {
    for (let i = 0; i < 12; i++) {
      const rx = Math.floor(rand() * W);
      const ry = Math.floor(rand() * (H * 0.65));
      const rh = 24 + Math.floor(rand() * 44);
      const rGrad = g.createLinearGradient(0, ry, 0, ry + rh);
      rGrad.addColorStop(0, 'rgba(32,30,26,0.14)');
      rGrad.addColorStop(1, 'rgba(32,30,26,0)');
      g.fillStyle = rGrad;
      g.fillRect(rx, ry, 4 + (i % 5), rh);
    }
    const baseDamp = g.createLinearGradient(0, H * 0.80, 0, H);
    baseDamp.addColorStop(0, 'rgba(24,24,20,0)');
    baseDamp.addColorStop(1, 'rgba(24,24,20,0.22)');
    g.fillStyle = baseDamp;
    g.fillRect(0, H * 0.80, W, H * 0.20);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = 4;
  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.anisotropy = 4;
  return { map, bumpMap, roughnessMap };
}

function makeWoodPBRTexture() {
  const W = 256;
  const H = 128;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const bc = document.createElement('canvas');
  bc.width = W;
  bc.height = H;
  const bg = bc.getContext('2d');
  const rc = document.createElement('canvas');
  rc.width = W;
  rc.height = H;
  const rg = rc.getContext('2d');
  g.fillStyle = 'rgb(232,226,218)';
  g.fillRect(0, 0, W, H);
  bg.fillStyle = 'rgb(160,160,160)';
  bg.fillRect(0, 0, W, H);
  rg.fillStyle = 'rgb(196,196,196)';
  rg.fillRect(0, 0, W, H);
  let seed = 2718;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed & 0xffff) / 0xffff;
  };
  for (let y = 0; y < H; y += 2) {
    const d = Math.round((rand() - 0.5) * 28);
    const v = Math.max(194, Math.min(252, 228 + d));
    g.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
    g.fillRect(0, y, W, 2);
    const bv = Math.max(118, Math.min(212, 166 + d));
    bg.fillStyle = `rgb(${bv},${bv},${bv})`;
    bg.fillRect(0, y, W, 2);
    const rv = Math.max(166, Math.min(228, 198 - Math.round(d * 0.6)));
    rg.fillStyle = `rgb(${rv},${rv},${rv})`;
    rg.fillRect(0, y, W, 2);
  }
  for (let y = 0; y < H; y += 32) {
    g.fillStyle = 'rgba(42,28,16,0.28)';
    g.fillRect(0, y, W, 2);
    bg.fillStyle = 'rgb(64,64,64)';
    bg.fillRect(0, y, W, 2);
    rg.fillStyle = 'rgb(242,242,242)';
    rg.fillRect(0, y, W, 2);
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.colorSpace = THREE.NoColorSpace;
  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  return { map, bumpMap, roughnessMap };
}

function makeSlatePBRTexture() {
  const W = 256;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const bc = document.createElement('canvas');
  bc.width = W;
  bc.height = H;
  const bg = bc.getContext('2d');
  const rc = document.createElement('canvas');
  rc.width = W;
  rc.height = H;
  const rg = rc.getContext('2d');
  g.fillStyle = 'rgb(228,232,238)';
  g.fillRect(0, 0, W, H);
  bg.fillStyle = 'rgb(76,76,76)';
  bg.fillRect(0, 0, W, H);
  rg.fillStyle = 'rgb(232,232,232)';
  rg.fillRect(0, 0, W, H);
  const rows = 14;
  const rh = H / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = r * rh;
    const off = (r % 2) * 16;
    for (let x = -16; x < W + 16; x += 32) {
      const h = ((r * 11 + x * 3) & 15) - 7;
      const warmTint = ((r * 5 + x * 7) & 7) === 0 ? 8 : 0;
      const v = Math.max(188, Math.min(248, 224 + h * 3));
      g.fillStyle = `rgb(${Math.min(255, v + warmTint)},${v + 2},${Math.min(255, v + 6 - warmTint)})`;
      g.fillRect(x + off + 1, y0 + 1, 30, rh - 2.5);
      const bv = Math.max(162, Math.min(234, 202 + h * 3));
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(x + off + 1, y0 + 1, 30, rh - 2.5);
      const rv = Math.max(158, Math.min(218, 184 - h * 2));
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(x + off + 1, y0 + 1, 30, rh - 2.5);
    }
    bg.fillStyle = 'rgb(48,48,48)';
    bg.fillRect(0, y0, W, 2);
  }
  for (let i = 0; i < 10; i++) {
    const sx = (i * 29 + 11) % W;
    const sGrad = g.createLinearGradient(0, 0, 0, H);
    sGrad.addColorStop(0, 'rgba(34,38,44,0.10)');
    sGrad.addColorStop(1, 'rgba(34,38,44,0)');
    g.fillStyle = sGrad;
    g.fillRect(sx, 0, 5 + (i % 4), H);
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 4);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 4);
  bumpMap.colorSpace = THREE.NoColorSpace;
  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 4);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  return { map, bumpMap, roughnessMap };
}

function makeBronzePatinaTexture() {
  const W = 256;
  const H = 256;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const bc = document.createElement('canvas');
  bc.width = W;
  bc.height = H;
  const bg = bc.getContext('2d');
  const rc = document.createElement('canvas');
  rc.width = W;
  rc.height = H;
  const rg = rc.getContext('2d');
  g.fillStyle = '#8a6b38';
  g.fillRect(0, 0, W, H);
  bg.fillStyle = 'rgb(154,154,154)';
  bg.fillRect(0, 0, W, H);
  rg.fillStyle = 'rgb(104,104,104)';
  rg.fillRect(0, 0, W, H);
  let seed = 6173;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed & 0xffff) / 0xffff;
  };
  for (let i = 0; i < 110; i++) {
    const sx = Math.floor(rand() * W);
    const sy = Math.floor(rand() * H);
    const sw = 2 + Math.floor(rand() * 8);
    const sh = 16 + Math.floor(rand() * 72);
    g.fillStyle = i % 3 === 0 ? 'rgba(84,136,118,0.22)' : 'rgba(42,32,20,0.12)';
    g.fillRect(sx, sy, sw, sh);
    rg.fillStyle = i % 3 === 0 ? 'rgba(218,218,218,0.34)' : 'rgba(82,82,82,0.2)';
    rg.fillRect(sx, sy, sw, sh);
    bg.fillStyle = i % 2 ? 'rgba(188,188,188,0.2)' : 'rgba(118,118,118,0.18)';
    bg.fillRect(sx, sy, sw, sh);
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.colorSpace = THREE.NoColorSpace;
  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  return { map, bumpMap, roughnessMap };
}

function makeStripedAwningTexture(hexA, hexB) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');

  const stripes = 16;
  const sw = c.width / stripes;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 === 0 ? hexA : hexB;
    g.fillRect(i * sw, 0, sw + 0.5, c.height);
    // Subtle fabric fold shadow along stripe seams
    g.fillStyle = 'rgba(0,0,0,0.08)';
    g.fillRect(i * sw, 0, 1.5, c.height);
  }

  // Dark scalloped bottom hem
  g.fillStyle = '#181a1f';
  g.fillRect(0, c.height - 16, c.width, 16);
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 === 0 ? hexA : hexB;
    g.beginPath();
    g.arc(i * sw + sw * 0.5, c.height - 16, sw * 0.44, 0, Math.PI);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function makeChalkboardTexture(title, lines) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const g = c.getContext('2d');

  g.fillStyle = '#1f2326';
  g.fillRect(0, 0, 256, 384);
  g.strokeStyle = '#d8cfb8';
  g.lineWidth = 6;
  g.strokeRect(14, 14, 228, 356);

  g.fillStyle = '#f5ecd4';
  g.font = 'bold 26px sans-serif';
  g.textAlign = 'center';
  g.fillText(title, 128, 66, 206);

  g.fillStyle = '#b31b1b';
  g.fillRect(48, 84, 160, 4);

  g.fillStyle = '#e7e2d5';
  g.font = '20px sans-serif';
  lines.forEach((line, idx) => {
    g.fillText(line, 128, 134 + idx * 46, 206);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFittedSignTexture(label, bg = '#B31B1B', fg = '#FFFFFF', w = 512, h = 128, { vertical = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');

  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = fg;
  g.lineWidth = 6;
  g.strokeRect(5, 5, w - 10, h - 10);

  const availLen = vertical ? h : w;
  const availH = vertical ? w : h;
  const maxW = Math.max(24, availLen - 44);

  const fitLines = (lines, startSize) => {
    let size = Math.max(10, Math.round(startSize));
    while (size > 10) {
      g.font = `700 ${size}px "JetBrains Mono", monospace`;
      const widest = Math.max(...lines.map((line) => g.measureText(line).width));
      if (widest <= maxW) break;
      size -= 1;
    }
    return size;
  };

  let lines = [String(label)];
  let fontSize = fitLines(lines, availH * 0.36);
  if (fontSize < availH * 0.24 && lines[0].includes(' · ')) {
    const text = lines[0];
    const sep = ' · ';
    const midChar = text.length * 0.5;
    let bestIdx = -1;
    let bestDist = Infinity;
    let pos = text.indexOf(sep);
    while (pos !== -1) {
      const dist = Math.abs(pos + sep.length * 0.5 - midChar);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = pos;
      }
      pos = text.indexOf(sep, pos + sep.length);
    }
    if (bestIdx !== -1) {
      lines = [text.slice(0, bestIdx), text.slice(bestIdx + sep.length)];
      fontSize = fitLines(lines, availH * 0.31);
    }
  }

  g.save();
  g.translate(w / 2, h / 2);
  if (vertical) {
    g.rotate(-Math.PI / 2);
  }
  g.fillStyle = fg;
  g.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (lines.length === 1) {
    g.fillText(lines[0], 0, 0);
  } else {
    const dy = fontSize * 0.62;
    g.fillText(lines[0], 0, -dy);
    g.fillText(lines[1], 0, dy);
  }
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLlenrocAshlarTexture() {
  const W = 512;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');

  g.fillStyle = '#868074';
  g.fillRect(0, 0, W, H);

  // 14 irregular coursed ashlar rows around #868074 (134, 128, 116) +/- 14
  const courses = 14;
  const courseHeights = [];
  let sumH = 0;
  for (let r = 0; r < courses; r++) {
    const h = 30 + ((r * 11 + 5) % 13);
    courseHeights.push(h);
    sumH += h;
  }
  const scaleY = H / sumH;

  let y = 0;
  for (let r = 0; r < courses; r++) {
    const ch = r === courses - 1 ? H - y : Math.round(courseHeights[r] * scaleY);
    const stagger = ((r * 73) % 128) - 64;
    let x = stagger;
    let col = 0;
    while (x < W) {
      const bw = 54 + (((r * 17 + col * 31) & 31) * 2);
      const delta = (((r * 23 + col * 41) % 35) - 17);
      const hueKind = (r * 7 + col * 13) % 5;
      // Distinct Ithaca Llenroc blue-grey shale vs iron-rich rust/ochre blocks
      const rShift = hueKind === 0 ? 18 : hueKind === 1 ? -14 : hueKind === 2 ? 10 : -8;
      const gShift = hueKind === 0 ? 2 : hueKind === 1 ? -4 : hueKind === 2 ? 4 : -2;
      const bShift = hueKind === 0 ? -18 : hueKind === 1 ? 14 : hueKind === 2 ? -10 : 8;
      const cr = Math.max(0, Math.min(255, 130 + delta + rShift));
      const cg = Math.max(0, Math.min(255, 126 + delta + gShift));
      const cb = Math.max(0, Math.min(255, 120 + delta + bShift));
      g.fillStyle = `rgb(${cr},${cg},${cb})`;
      g.fillRect(x, y, bw, ch);
      if (x + bw > W) {
        g.fillRect(x - W, y, bw, ch);
      }
      // Vertical mortar joint
      g.fillStyle = 'rgba(34,32,28,0.48)';
      g.fillRect(x, y, 2, ch);
      if (x < 0) {
        g.fillRect(x + W, y, 2, ch);
      }
      x += bw;
      col += 1;
    }
    // Horizontal mortar joint
    g.fillStyle = 'rgba(34,32,28,0.48)';
    g.fillRect(0, y, W, 2);
    y += ch;
  }
  // Vertical sill/course run-off streaks + darker damp courses in lowest 0.6 m
  for (let i = 0; i < 14; i++) {
    const rx = (i * 37 + 19) % W;
    const ry = (i * 53) % (H * 0.6);
    const rh = 42 + (i % 4) * 18;
    const st = g.createLinearGradient(0, ry, 0, ry + rh);
    st.addColorStop(0, 'rgba(26,24,20,0.20)');
    st.addColorStop(1, 'rgba(26,24,20,0)');
    g.fillStyle = st;
    g.fillRect(rx, ry, 5 + (i % 5), rh);
  }
  const ashlarDamp = g.createLinearGradient(0, H * 0.80, 0, H);
  ashlarDamp.addColorStop(0, 'rgba(22,24,20,0)');
  ashlarDamp.addColorStop(0.55, 'rgba(22,24,20,0.20)');
  ashlarDamp.addColorStop(1, 'rgba(16,18,15,0.36)');
  g.fillStyle = ashlarDamp;
  g.fillRect(0, H * 0.80, W, H * 0.20);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeCafeInteriorTexture(kind = 'cafe') {
  const W = 1024;
  const H = 424;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');

  const ec = document.createElement('canvas');
  ec.width = W;
  ec.height = H;
  const eg = ec.getContext('2d');
  eg.fillStyle = '#000000';
  eg.fillRect(0, 0, W, H);

  // Distinct warm back-wall separation by storefront kind (brighter back wall, mid tables/shelves, dark foreground)
  const wallBg = kind === 'noodle' ? '#52291c' : kind === 'books' ? '#463322' : '#4f3a29';
  g.fillStyle = wallBg;
  g.fillRect(0, 0, W, H);

  const wallWash = eg.createLinearGradient(0, 0, 0, H);
  wallWash.addColorStop(0, kind === 'noodle' ? '#7d4a22' : kind === 'books' ? '#6c4d28' : '#78562b');
  wallWash.addColorStop(0.58, kind === 'noodle' ? '#5c3318' : kind === 'books' ? '#4e371d' : '#583d20');
  wallWash.addColorStop(1, '#181009');
  eg.fillStyle = wallWash;
  eg.fillRect(0, 0, W, H);

  // Back-wall architectural feature per kind for instant storefront distinction from the sidewalk
  if (kind === 'cafe') {
    // Cream metro-tile espresso backsplash + warm upper cornice
    g.fillStyle = '#d4c3a6';
    g.fillRect(36, 56, 620, 178);
    g.fillStyle = 'rgba(92, 68, 48, 0.25)';
    for (let ty = 64; ty < 234; ty += 18) g.fillRect(36, ty, 620, 2);
    for (let tx = 56; tx < 656; tx += 36) g.fillRect(tx, 56, 2, 178);
    eg.fillStyle = '#8b683b';
    eg.fillRect(42, 64, 608, 162);
  } else if (kind === 'noodle') {
    // Warm shoji-style backlit timber grid panels behind noodle bar
    for (let p = 0; p < 4; p++) {
      const px = 48 + p * 238;
      g.fillStyle = '#e8c488';
      g.fillRect(px, 52, 206, 186);
      g.strokeStyle = '#381e14';
      g.lineWidth = 5;
      g.strokeRect(px, 52, 206, 186);
      g.fillStyle = '#381e14';
      g.fillRect(px + 101, 52, 4, 186);
      g.fillRect(px, 114, 206, 4);
      g.fillRect(px, 176, 206, 4);
      eg.fillStyle = '#a87638';
      eg.fillRect(px + 6, 58, 194, 174);
    }
  } else {
    // Books: rich floor-to-ceiling library wood bays with warm brass-lit alcoves
    for (let b = 0; b < 5; b++) {
      const bx = 28 + b * 196;
      g.fillStyle = '#382518';
      g.fillRect(bx, 38, 180, 236);
      g.strokeStyle = '#6c492e';
      g.lineWidth = 6;
      g.strokeRect(bx, 38, 180, 236);
      eg.fillStyle = '#73532a';
      eg.fillRect(bx + 10, 48, 160, 216);
    }
  }

  // Warm floor strip
  g.fillStyle = '#251a13';
  g.fillRect(0, H - 72, W, 72);
  g.fillStyle = 'rgba(255, 210, 150, 0.08)';
  g.fillRect(0, H - 72, W, 4);

  // Two wall shelves with small coloured items + lit shelf strips
  const shelfYs = [132, 206];
  const itemColors = kind === 'books'
    ? ['#9e2a2b', '#2b4c7e', '#3a6b4c', '#d4a33a', '#7c4d2b', '#c75d38', '#485a73']
    : kind === 'noodle'
      ? ['#d4a33a', '#c93b2b', '#ebe3d0', '#346348', '#b8682c', '#e6c88a']
      : ['#e8dcc8', '#b33028', '#4c7552', '#d4a448', '#5c4033', '#efe5d1'];

  for (let s = 0; s < shelfYs.length; s++) {
    const sy = shelfYs[s];
    const sx0 = kind === 'books' ? 36 : 44;
    const sx1 = kind === 'books' ? 660 : 580;
    // Lit strip beneath shelf on emissive
    const stripGrad = eg.createLinearGradient(0, sy + 6, 0, sy + 36);
    stripGrad.addColorStop(0, '#ffcf80');
    stripGrad.addColorStop(1, '#000000');
    eg.fillStyle = stripGrad;
    eg.fillRect(sx0, sy + 6, sx1 - sx0, 30);

    // Shelf plank
    g.fillStyle = '#4e3524';
    g.fillRect(sx0, sy, sx1 - sx0, 10);

    // Small coloured items (books, jars, bowls, mugs)
    let ix = sx0 + 12;
    let idx = s * 17;
    while (ix < sx1 - 24) {
      const iw = kind === 'books' ? 12 + ((idx * 7) % 12) : 16 + ((idx * 11) % 18);
      const ih = kind === 'books' ? 34 + ((idx * 13) % 18) : 22 + ((idx * 9) % 24);
      g.fillStyle = itemColors[idx % itemColors.length];
      g.fillRect(ix, sy - ih, iw, ih);
      ix += iw + (kind === 'books' ? 3 : 10);
      idx += 1;
    }
  }

  // Menu board on right back wall
  const mbX = kind === 'books' ? 700 : 624;
  const mbW = 340;
  const mbH = 148;
  g.fillStyle = '#1b1d20';
  g.fillRect(mbX, 66, mbW, mbH);
  g.strokeStyle = '#c9a66b';
  g.lineWidth = 4;
  g.strokeRect(mbX + 2, 68, mbW - 4, mbH - 4);
  g.fillStyle = '#f2e6cf';
  for (let row = 0; row < 5; row++) {
    const rw = 160 + ((row * 47) % 110);
    g.fillRect(mbX + 24, 92 + row * 22, rw, 7);
    g.fillRect(mbX + mbW - 56, 92 + row * 22, 30, 7);
  }
  eg.fillStyle = '#806438';
  eg.fillRect(mbX + 12, 78, mbW - 24, mbH - 24);

  // Pendant lamps & radial emissive pools (#ffcf80)
  const pendantXs = kind === 'noodle' ? [180, 400, 620, 840] : [210, 512, 814];
  for (const px of pendantXs) {
    // Emissive warm pool
    const pool = eg.createRadialGradient(px, 118, 12, px, 175, 195);
    pool.addColorStop(0, '#ffcf80');
    pool.addColorStop(0.45, 'rgba(255, 198, 108, 0.55)');
    pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
    eg.fillStyle = pool;
    eg.fillRect(px - 200, 0, 400, 380);

    // Diffuse glow + cord + shade
    const dPool = g.createRadialGradient(px, 112, 8, px, 160, 145);
    dPool.addColorStop(0, 'rgba(255, 224, 155, 0.45)');
    dPool.addColorStop(1, 'rgba(255, 200, 120, 0)');
    g.fillStyle = dPool;
    g.fillRect(px - 150, 0, 300, 320);

    g.fillStyle = '#181614';
    g.fillRect(px - 2, 0, 4, 82);
    if (kind === 'noodle') {
      g.fillStyle = '#c9442e';
      g.beginPath();
      g.ellipse(px, 96, 28, 34, 0, 0, Math.PI * 2);
      g.fill();
      eg.fillStyle = '#ffbe66';
      eg.beginPath();
      eg.ellipse(px, 96, 22, 26, 0, 0, Math.PI * 2);
      eg.fill();
    } else {
      g.fillStyle = '#24201c';
      g.beginPath();
      g.moveTo(px - 32, 104);
      g.lineTo(px + 32, 104);
      g.lineTo(px + 14, 78);
      g.lineTo(px - 14, 78);
      g.closePath();
      g.fill();
      g.fillStyle = '#fff0c4';
      g.beginPath();
      g.arc(px, 106, 9, 0, Math.PI * 2);
      g.fill();
      eg.fillStyle = '#fff0c4';
      eg.beginPath();
      eg.arc(px, 106, 12, 0, Math.PI * 2);
      eg.fill();
    }
  }

  // Counter / pastry case / noodle bar / book tables (dark on emissive so they stay silhouettes)
  if (kind === 'books') {
    for (const bx of [110, 430, 740]) {
      g.fillStyle = '#4a3121';
      g.fillRect(bx, 286, 200, 96);
      g.fillStyle = '#6b4730';
      g.fillRect(bx - 8, 276, 216, 14);
      // Stacked books on table
      for (let st = 0; st < 4; st++) {
        g.fillStyle = itemColors[(st * 3 + bx) % itemColors.length];
        g.fillRect(bx + 18 + st * 44, 250 - (st % 2) * 12, 34, 26 + (st % 2) * 12);
      }
      eg.fillStyle = '#000000';
      eg.fillRect(bx - 8, 276, 216, 110);
    }
  } else {
    // Long service counter
    g.fillStyle = '#3b2619';
    g.fillRect(40, 294, 944, 130);
    g.fillStyle = '#6e4c34';
    g.fillRect(32, 284, 960, 14);
    eg.fillStyle = '#000000';
    eg.fillRect(32, 284, 960, 140);

    if (kind === 'cafe') {
      // Illuminated pastry display case on counter
      g.fillStyle = 'rgba(220, 238, 248, 0.22)';
      g.fillRect(160, 224, 240, 62);
      g.strokeStyle = '#9aa4ad';
      g.lineWidth = 3;
      g.strokeRect(160, 224, 240, 62);
      g.fillStyle = '#d9a45b';
      for (let p = 0; p < 5; p++) {
        g.beginPath();
        g.ellipse(192 + p * 44, 268, 15, 10, 0, 0, Math.PI * 2);
        g.fill();
      }
      eg.fillStyle = '#c89b52';
      eg.fillRect(166, 230, 228, 48);
    } else {
      // Steaming ramen bowls & condiment caddies on noodle bar
      for (let b = 0; b < 4; b++) {
        g.fillStyle = '#ebe4d8';
        g.beginPath();
        g.ellipse(200 + b * 170, 276, 24, 11, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  // 4 dark seated / standing figure silhouettes (black in both map and emissiveMap)
  const figures = [
    { x: 145, y: 245, standing: true },
    { x: 465, y: 262, standing: false },
    { x: 645, y: 258, standing: false },
    { x: 870, y: 242, standing: true },
  ];
  for (const target of [g, eg]) {
    target.fillStyle = target === eg ? '#000000' : '#14110f';
    for (const f of figures) {
      const headR = f.standing ? 22 : 20;
      const bodyW = f.standing ? 58 : 54;
      const bodyH = f.standing ? 140 : 120;
      target.beginPath();
      target.arc(f.x, f.y - 34, headR, 0, Math.PI * 2);
      target.fill();
      target.beginPath();
      target.ellipse(f.x, f.y + 42, bodyW * 0.5, bodyH * 0.5, 0, 0, Math.PI * 2);
      target.fill();
    }
  }

  // Faint pale-blue diagonal window glass reflection at alpha 0.10
  g.save();
  g.fillStyle = 'rgba(185, 220, 255, 0.10)';
  g.beginPath();
  g.moveTo(140, 0);
  g.lineTo(310, 0);
  g.lineTo(170, H);
  g.lineTo(0, H);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(640, 0);
  g.lineTo(745, 0);
  g.lineTo(605, H);
  g.lineTo(500, H);
  g.closePath();
  g.fill();
  g.restore();

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = new THREE.CanvasTexture(ec);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}

function makeStorefrontSpillTexture() {
  const S = 128;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(S / 2, S / 2, 2, S / 2, S / 2, S / 2);
  grad.addColorStop(0, '#ffc873');
  grad.addColorStop(0.55, 'rgba(255, 190, 95, 0.42)');
  grad.addColorStop(1, '#000000');
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function softenHalo(mat) {
  mat.customProgramCacheKey = () => 'cornell-soft-halo-v1';
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHaloN;\nvarying vec3 vHaloV;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvHaloN = normalize(normalMatrix * normal);\nvHaloV = normalize(-mvPosition.xyz);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHaloN;\nvarying vec3 vHaloV;')
      .replace('#include <opaque_fragment>', 'float haloF = clamp(dot(normalize(vHaloN), normalize(vHaloV)), 0.0, 1.0);\ndiffuseColor.a *= haloF * haloF * haloF;\n#include <opaque_fragment>');
  };
}

function smoothstepRange(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function computeContinuousGlow(state) {
  const rawH = state && typeof state.timeHours === 'number' && Number.isFinite(state.timeHours)
    ? state.timeHours
    : NaN;
  if (!Number.isFinite(rawH)) {
    const isNight = Boolean(state && state.isNight);
    const tp = state && state.timePreset ? String(state.timePreset).toLowerCase() : '';
    return isNight ? 1.0 : (tp === 'sunset' ? 0.62 : 0.0);
  }
  const h = ((rawH % 24) + 24) % 24;
  if (h >= 7.25 && h <= 16.75) return 0.0;
  if (h > 16.75 && h <= 18.5) return 0.62 * smoothstepRange(16.75, 18.5, h);
  if (h > 18.5 && h <= 20.5) return 0.62 + 0.38 * smoothstepRange(18.5, 20.5, h);
  if (h > 20.5 || h < 5.0) return 1.0;
  return 1.0 - smoothstepRange(5.0, 7.25, h);
}

function computeDuskWarmth(state) {
  const rawH = state && typeof state.timeHours === 'number' && Number.isFinite(state.timeHours)
    ? state.timeHours
    : NaN;
  if (!Number.isFinite(rawH)) {
    const tp = state && state.timePreset ? String(state.timePreset).toLowerCase() : '';
    return tp === 'sunset' ? 1.0 : 0.0;
  }
  const h = ((rawH % 24) + 24) % 24;
  const d = (h - 18.75) / 1.35;
  return Math.exp(-d * d);
}

function makeGlowSpriteTexture(
  innerRgba = 'rgba(255,232,178,1)',
  midRgba = 'rgba(255,180,90,0.42)',
  outerRgba = 'rgba(255,140,40,0)'
) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  if (!g) return null;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.45, midRgba);
  grad.addColorStop(1, outerRgba);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Box whose top edge is beveled inward by c (coping stones, curb blocks)
function makeChamferCapGeo(w, h, d, c = 0.05) {
  const box = new THREE.BoxGeometry(w, h, d, 1, 2, 1);
  const p = box.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > h * 0.25) {
      p.setX(i, p.getX(i) - Math.sign(p.getX(i)) * c);
      p.setZ(i, p.getZ(i) - Math.sign(p.getZ(i)) * c);
    }
  }
  const geo = box.toNonIndexed();
  geo.computeVertexNormals();
  return geo;
}

// Wrought-iron cresting baluster with an integral spear tip (unit height, base at y = 0)
const CREST_PICKET_GEO = new THREE.LatheGeometry(
  [[0.022, 0], [0.022, 0.7], [0.052, 0.77], [0.03, 0.84], [0.001, 1]].map(([r, h]) => new THREE.Vector2(r, h)),
  5
);

export function buildRegion(ctx) {
  const group = new THREE.Group();
  group.name = 'west-campus-collegetown';
  const anchors = {};
  const getH = (x, z) => ctx.getHeight(x, z);
  const fittedSignCache = new Map();
  function getFittedSignTexture(label, bg = '#B31B1B', fg = '#FFFFFF', w = 512, h = 128, { vertical = false } = {}) {
    const key = `${label}|${bg}|${fg}|${w}|${h}|${vertical}`;
    let tex = fittedSignCache.get(key);
    if (!tex) {
      tex = makeFittedSignTexture(label, bg, fg, w, h, { vertical });
      fittedSignCache.set(key, tex);
    }
    return tex;
  }

  // Shared procedural PBR texture sets (reused across mat entries so optimizer.js preserves PBR)
  const stoneAshlarPBR = makeStonePBRTexture('ashlar');
  const marblePBR = makeStonePBRTexture('marble');
  const brickPBR = makeStonePBRTexture('brick');
  const shalePBR = makeStonePBRTexture('shale');
  const concretePBR = makeStonePBRTexture('concrete');
  const slatePBR = makeSlatePBRTexture();
  const woodPBR = makeWoodPBRTexture();
  const bronzePBR = makeBronzePatinaTexture();

  // Shared interior-mapping parallax + Fresnel glazing shader for Gothic & Collegetown windows
  const westWindowUniforms = {
    uNightGlow: { value: 0 },
    uRainWet: { value: 0 },
    uDuskWarmth: { value: 0 },
  };
  const westStoneWeatherUniforms = {
    uStoneWet: { value: 0 },
    uStoneSnow: { value: 0 },
  };
  const scaleBoxUV = (geo, w, h, d, metresPerTile = 2.4, targetMat = null) => {
    const uv = geo.attributes.uv;
    if (!uv || uv.count < 24) return geo;
    const refTex = targetMat && (targetMat.map || targetMat.bumpMap || targetMat.roughnessMap);
    const repX = refTex && refTex.repeat ? Math.max(0.01, refTex.repeat.x) : 1;
    const repY = refTex && refTex.repeat ? Math.max(0.01, refTex.repeat.y) : 1;
    const faceDims = [
      [d, h], [d, h],
      [w, d], [w, d],
      [w, h], [w, h],
    ];
    for (let f = 0; f < 6; f++) {
      const sx = faceDims[f][0] / (metresPerTile * repX);
      const sy = faceDims[f][1] / (metresPerTile * repY);
      const base = f * 4;
      for (let k = 0; k < 4; k++) {
        uv.setXY(base + k, uv.getX(base + k) * sx, uv.getY(base + k) * sy);
      }
    }
    uv.needsUpdate = true;
    return geo;
  };
  const patchWestStoneWeather = (targetMat, key, isTimber = false) => {
    const streakBase = isTimber ? '0.025' : '0.050';
    const streakWet = isTimber ? '0.055' : '0.105';
    const wetRough = isTimber ? '0.42' : '0.34';
    targetMat.customProgramCacheKey = () => 'cornell-west-stone-v1-' + key;
    targetMat.onBeforeCompile = (sh) => {
      sh.uniforms.uStoneWet = westStoneWeatherUniforms.uStoneWet;
      sh.uniforms.uStoneSnow = westStoneWeatherUniforms.uStoneSnow;
      sh.vertexShader = sh.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vWStWPos;\nvarying vec3 vWStWNorm;'
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vec4 wStWp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wStWp = instanceMatrix * wStWp;
          #endif
          wStWp = modelMatrix * wStWp;
          vWStWPos = wStWp.xyz;
          mat3 wStNm = mat3(modelMatrix);
          #ifdef USE_INSTANCING
            wStNm = wStNm * mat3(instanceMatrix);
          #endif
          vWStWNorm = normalize(wStNm * objectNormal);`
        );
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uStoneWet;
          uniform float uStoneSnow;
          varying vec3 vWStWPos;
          varying vec3 vWStWNorm;
          float wStHash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }
          float wStNoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(wStHash(i), wStHash(i + vec2(1.0, 0.0)), f.x), mix(wStHash(i + vec2(0.0, 1.0)), wStHash(i + vec2(1.0, 1.0)), f.x), f.y);
          }`
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          vec3 wStN = normalize(vWStWNorm);
          float wStMacro = wStNoise(vWStWPos.xz * 0.125 + vec2(vWStWPos.y * 0.11, -vWStWPos.y * 0.09));
          diffuseColor.rgb *= (0.93 + 0.14 * wStMacro);
          float wStDampNoise = wStNoise(vWStWPos.xz * 0.35 + vec2(0.0, vWStWPos.y * 0.25));
          float wStDampBand = (1.0 - smoothstep(0.0, 1.15, mod(vWStWPos.y + wStDampNoise * 1.6, 5.2))) * (1.0 - abs(wStN.y));
          diffuseColor.rgb *= (1.0 - ${isTimber ? '0.06' : '0.10'} * wStDampBand * (0.55 + 0.45 * uStoneWet));
          float wStVert = smoothstep(0.35, 0.85, 1.0 - abs(wStN.y));
          float wStStreakCoord = (abs(wStN.x) > abs(wStN.z)) ? vWStWPos.z : vWStWPos.x;
          float wStStreak = wStNoise(vec2(wStStreakCoord * 1.85, vWStWPos.y * 0.22));
          float wStStreakMask = smoothstep(0.54, 0.88, wStStreak) * wStVert;
          diffuseColor.rgb *= (1.0 - wStStreakMask * (${streakBase} + ${streakWet} * uStoneWet));
          float wStWetMask = clamp(uStoneWet * (0.65 + 0.35 * smoothstep(-0.1, 0.85, wStN.y) + 0.20 * wStStreakMask), 0.0, 1.0);
          diffuseColor.rgb *= mix(1.0, 0.78, wStWetMask);
          float wStSnowNoise = wStNoise(vWStWPos.xz * 0.45) * 0.65 + wStNoise(vWStWPos.xz * 1.6) * 0.35;
          float wStSnowEdge = smoothstep(0.58, 0.78, wStN.y + (wStSnowNoise - 0.5) * 0.18);
          float wStSnowCov = clamp(uStoneSnow * wStSnowEdge, 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.91, 0.94, 0.98), wStSnowCov * 0.86);`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, ${wetRough}, wStWetMask * 0.92);
          roughnessFactor = mix(roughnessFactor, 0.88, wStSnowCov * 0.85);`
        );
    };
    targetMat.needsUpdate = true;
  };
  const patchWestBronzePatinaShader = (targetMat) => {
    targetMat.customProgramCacheKey = () => 'cornell-west-bronze-v1';
    targetMat.onBeforeCompile = (sh) => {
      sh.uniforms.uStoneWet = westStoneWeatherUniforms.uStoneWet;
      sh.vertexShader = sh.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vWBrWPos;\nvarying vec3 vWBrWNorm;'
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vec4 wBrWp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            wBrWp = instanceMatrix * wBrWp;
          #endif
          wBrWp = modelMatrix * wBrWp;
          vWBrWPos = wBrWp.xyz;
          mat3 wBrNm = mat3(modelMatrix);
          #ifdef USE_INSTANCING
            wBrNm = wBrNm * mat3(instanceMatrix);
          #endif
          vWBrWNorm = normalize(wBrNm * objectNormal);`
        );
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uStoneWet;
          varying vec3 vWBrWPos;
          varying vec3 vWBrWNorm;
          float wBrHash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }
          float wBrNoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(mix(wBrHash(i), wBrHash(i + vec2(1.0, 0.0)), f.x), mix(wBrHash(i + vec2(0.0, 1.0)), wBrHash(i + vec2(1.0, 1.0)), f.x), f.y);
          }`
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          vec3 wBrN = normalize(vWBrWNorm);
          vec3 wBrV = normalize(cameraPosition - vWBrWPos);
          float wBrPatch = wBrNoise(vWBrWPos.xz * 1.45 + vec2(vWBrWPos.y * 0.9, -vWBrWPos.y * 0.7));
          float wBrPatinaMask = smoothstep(0.28, 0.85, wBrN.y) * (0.55 + 0.45 * wBrPatch) * 0.38;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.56, 0.48), clamp(wBrPatinaMask, 0.0, 0.72));
          float wBrFresnel = pow(1.0 - clamp(dot(wBrN, wBrV), 0.0, 1.0), 3.0);
          diffuseColor.rgb += vec3(0.78, 0.58, 0.32) * wBrFresnel * 0.20 * (1.0 - wBrPatinaMask * 0.7);
          float wBrWet = clamp(uStoneWet * (0.65 + 0.35 * smoothstep(-0.1, 0.85, wBrN.y)), 0.0, 1.0);
          diffuseColor.rgb *= mix(1.0, 0.82, wBrWet);`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor, 0.74, clamp(wBrPatinaMask, 0.0, 0.85));
          roughnessFactor = max(0.14, roughnessFactor - 0.22 * wBrWet);`
        );
    };
    targetMat.needsUpdate = true;
  };
  const patchWestFacadeShader = (targetMat) => {
    targetMat.customProgramCacheKey = () => 'cornell-west-facade-v3';
    targetMat.onBeforeCompile = (sh) => {
      sh.uniforms.uNightGlow = westWindowUniforms.uNightGlow;
      sh.uniforms.uRainWet = westWindowUniforms.uRainWet;
      sh.uniforms.uDuskWarmth = westWindowUniforms.uDuskWarmth;
      sh.vertexShader = sh.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vWestWPos;\nvarying vec3 vWestWNorm;'
        )
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvec4 westWp = modelMatrix * vec4(transformed, 1.0);\nvWestWPos = westWp.xyz;\nvWestWNorm = normalize(mat3(modelMatrix) * objectNormal);'
        );
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float uNightGlow;\nuniform float uRainWet;\nuniform float uDuskWarmth;\nvarying vec3 vWestWPos;\nvarying vec3 vWestWNorm;'
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
float isGlass = 1.0 - smoothstep(0.26, 0.48, roughnessFactor);
if (isGlass > 0.01) {
  vec3 wN = normalize(vWestWNorm);
  vec3 wV = normalize(cameraPosition - vWestWPos);
  vec3 wUp = abs(wN.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 wT = normalize(cross(wUp, wN));
  vec3 wB = cross(wN, wT);
  vec2 wCell = vec2(dot(vWestWPos, wT), dot(vWestWPos, wB)) * vec2(0.38, 0.32);
  vec2 rUV = fract(wCell);
  vec2 rId = floor(wCell);
  float rHash = fract(sin(dot(rId, vec2(127.1, 311.7))) * 43758.5453);
  float rHash2 = fract(sin(dot(rId + vec2(19.3, 41.7), vec2(269.5, 183.3))) * 43758.5453);
  float ndv = max(dot(wN, wV), 0.14);
  vec2 vTan = vec2(dot(wV, wT), dot(wV, wB));
  vec2 bUV = clamp(rUV - (vTan / ndv) * 0.34, 0.0, 1.0);
  float ceiling = smoothstep(0.78, 0.95, bUV.y);
  float floorBand = 1.0 - smoothstep(0.06, 0.18, bUV.y);
  float shelfX = smoothstep(0.10, 0.16, bUV.x) * (1.0 - smoothstep(0.56 + rHash2 * 0.28, 0.62 + rHash2 * 0.28, bUV.x));
  float shelf1 = shelfX * (smoothstep(0.46, 0.49, bUV.y) - smoothstep(0.51, 0.54, bUV.y));
  float shelf2 = shelfX * (smoothstep(0.60, 0.63, bUV.y) - smoothstep(0.65, 0.68, bUV.y));
  float deskX = smoothstep(0.16 + rHash * 0.18, 0.22 + rHash * 0.18, bUV.x) * (1.0 - smoothstep(0.74, 0.80, bUV.x));
  float tableShape = deskX * (1.0 - smoothstep(0.24, 0.29, bUV.y)) * smoothstep(0.08, 0.12, bUV.y);
  float backWall = (0.38 + 0.24 * (1.0 - abs(bUV.x - 0.5) * 1.4)) * (1.0 - 0.55 * (shelf1 + shelf2) - 0.65 * tableShape);
  float roomLit = smoothstep(0.38, 0.52, rHash);
  vec2 lampD = bUV - vec2(0.28 + rHash2 * 0.44, 0.36 + rHash * 0.16);
  float lamp = exp(-dot(lampD, lampD) * 8.5) * roomLit;
  float roomDepth = (0.28 + 0.38 * backWall + 0.28 * ceiling - 0.14 * floorBand + 0.68 * lamp) * (0.26 + 0.84 * roomLit);
  float fresnel = 0.04 + 0.96 * pow(1.0 - clamp(dot(wN, wV), 0.0, 1.0), 4.0);
  vec3 duskSky = mix(vec3(0.36, 0.52, 0.72), vec3(0.95, 0.52, 0.24), clamp(uDuskWarmth * 0.92 + uNightGlow * 0.45 * (1.0 - uNightGlow), 0.0, 1.0));
  vec3 skyRefl = mix(duskSky, vec3(0.10, 0.16, 0.26), smoothstep(0.65, 1.0, uNightGlow));
  float wetBoost = 1.0 + uRainWet * 0.42;
  vec3 warmTint = mix(vec3(1.0, 0.80, 0.48), vec3(0.94, 0.70, 0.38), rHash2);
  warmTint = mix(warmTint, vec3(1.0, 0.64, 0.26), uDuskWarmth * 0.65);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * (0.76 + 0.28 * roomDepth), skyRefl, clamp(fresnel * 0.54 * wetBoost, 0.0, 0.72)), isGlass);
  totalEmissiveRadiance += warmTint * roomDepth * roomLit * (0.02 + uNightGlow * 0.56) * isGlass;
}`
        );
    };
  };

  // Shared Cornell architectural material palette (reused across meshes for optimal batching)
  const mat = {
    carnelian: new THREE.MeshStandardMaterial({ color: '#B31B1B', roughness: 0.46, metalness: 0.12 }),
    carnelianDark: new THREE.MeshStandardMaterial({ color: '#7d1313', roughness: 0.56, metalness: 0.1 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: '#1b1e24', roughness: 0.48, metalness: 0.55 }),
    charcoal: new THREE.MeshStandardMaterial({ color: '#262930', roughness: 0.72, metalness: 0.2 }),
    white: new THREE.MeshStandardMaterial({ color: '#f2f1ed', roughness: 0.52 }),
    limestone: new THREE.MeshStandardMaterial({
      color: '#cfc7b8',
      map: stoneAshlarPBR.map,
      bumpMap: stoneAshlarPBR.bumpMap,
      roughnessMap: stoneAshlarPBR.roughnessMap,
      bumpScale: 0.055,
      roughness: 0.86,
    }),
    vermontMarble: new THREE.MeshStandardMaterial({
      color: '#e4e2dc',
      map: marblePBR.map,
      bumpMap: marblePBR.bumpMap,
      roughnessMap: marblePBR.roughnessMap,
      bumpScale: 0.03,
      roughness: 0.62,
    }),
    medinaStone: new THREE.MeshStandardMaterial({
      color: '#c5b296',
      map: stoneAshlarPBR.map,
      bumpMap: stoneAshlarPBR.bumpMap,
      roughnessMap: stoneAshlarPBR.roughnessMap,
      bumpScale: 0.065,
      roughness: 0.88,
    }),
    sandstoneRed: new THREE.MeshStandardMaterial({
      color: '#9c5240',
      map: stoneAshlarPBR.map,
      bumpMap: stoneAshlarPBR.bumpMap,
      roughnessMap: stoneAshlarPBR.roughnessMap,
      bumpScale: 0.07,
      roughness: 0.9,
    }),
    forestAwning: new THREE.MeshStandardMaterial({ color: '#214d38', roughness: 0.62 }),
    navyAwning: new THREE.MeshStandardMaterial({ color: '#1f3654', roughness: 0.62 }),
    stirlingTeal: new THREE.MeshStandardMaterial({ color: '#2e7d6b', roughness: 0.44, metalness: 0.42 }),
    warmGold: new THREE.MeshStandardMaterial({ color: '#e2b640', roughness: 0.65 }),
    bluestone: new THREE.MeshStandardMaterial({
      color: '#6b7075',
      map: stoneAshlarPBR.map,
      bumpMap: stoneAshlarPBR.bumpMap,
      roughnessMap: stoneAshlarPBR.roughnessMap,
      bumpScale: 0.06,
      roughness: 0.88,
    }),
    llenroc: new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: makeLlenrocAshlarTexture(),
      bumpMap: stoneAshlarPBR.bumpMap,
      roughnessMap: stoneAshlarPBR.roughnessMap,
      bumpScale: 0.075,
      roughness: 0.9,
    }),
    shale: new THREE.MeshStandardMaterial({
      color: '#4d5054',
      map: shalePBR.map,
      bumpMap: shalePBR.bumpMap,
      roughnessMap: shalePBR.roughnessMap,
      bumpScale: 0.09,
      roughness: 0.94,
    }),
    brick: new THREE.MeshStandardMaterial({
      color: '#84392e',
      map: brickPBR.map,
      bumpMap: brickPBR.bumpMap,
      roughnessMap: brickPBR.roughnessMap,
      bumpScale: 0.065,
      roughness: 0.88,
    }),
    slateRoof: new THREE.MeshStandardMaterial({
      color: '#333a44',
      map: slatePBR.map,
      bumpMap: slatePBR.bumpMap,
      roughnessMap: slatePBR.roughnessMap,
      bumpScale: 0.06,
      roughness: 0.78,
      metalness: 0.14,
    }),
    wood: new THREE.MeshStandardMaterial({
      color: '#614127',
      map: woodPBR.map,
      bumpMap: woodPBR.bumpMap,
      roughnessMap: woodPBR.roughnessMap,
      bumpScale: 0.04,
      roughness: 0.86,
    }),
    walnut: new THREE.MeshStandardMaterial({
      color: '#3c2718',
      map: woodPBR.map,
      bumpMap: woodPBR.bumpMap,
      roughnessMap: woodPBR.roughnessMap,
      bumpScale: 0.035,
      roughness: 0.82,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: bronzePBR.map,
      bumpMap: bronzePBR.bumpMap,
      roughnessMap: bronzePBR.roughnessMap,
      bumpScale: 0.035,
      roughness: 0.46,
      metalness: 0.68,
      envMapIntensity: 1.32,
    }),
    gold: new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.28, metalness: 0.75 }),
    steel: new THREE.MeshStandardMaterial({ color: '#adb4bf', roughness: 0.32, metalness: 0.76 }),
    concrete: new THREE.MeshStandardMaterial({
      color: '#bcbab2',
      map: concretePBR.map,
      bumpMap: concretePBR.bumpMap,
      roughnessMap: concretePBR.roughnessMap,
      bumpScale: 0.055,
      roughness: 0.9,
    }),
    pineLight: new THREE.MeshStandardMaterial({ color: '#2b5938', roughness: 0.88 }),
    pineDark: new THREE.MeshStandardMaterial({ color: '#1d4029', roughness: 0.9 }),
    boxwood: new THREE.MeshStandardMaterial({ color: '#346338', roughness: 0.88 }),
    glassDark: new THREE.MeshStandardMaterial({ color: '#294052', roughness: 0.18, metalness: 0.42 }),
    warmGlow: new THREE.MeshStandardMaterial({
      color: '#ffe4a8',
      emissive: '#ffb84d',
      emissiveIntensity: 0.85,
      roughness: 0.22,
    }),
    lampGlobe: new THREE.MeshStandardMaterial({
      color: '#fff6de',
      emissive: '#ffd27a',
      emissiveIntensity: 1.05,
      roughness: 0.2,
    }),
    festoonBulb: new THREE.MeshStandardMaterial({
      color: '#fff4d6',
      emissive: '#ffc864',
      emissiveIntensity: 0.25,
      roughness: 0.22,
      metalness: 0.05,
    }),
    lampHalo: new THREE.MeshBasicMaterial({
      color: 0xffd27a,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  };
  softenHalo(mat.lampHalo);
  patchWestFacadeShader(mat.glassDark);
  patchWestFacadeShader(mat.warmGlow);
  patchWestStoneWeather(mat.limestone, 'limestone');
  patchWestStoneWeather(mat.llenroc, 'llenroc');
  patchWestStoneWeather(mat.medinaStone, 'medinaStone');
  patchWestStoneWeather(mat.sandstoneRed, 'sandstoneRed');
  patchWestStoneWeather(mat.concrete, 'concrete');
  patchWestStoneWeather(mat.bluestone, 'bluestone');
  patchWestStoneWeather(mat.wood, 'wood', true);
  patchWestStoneWeather(mat.walnut, 'walnut', true);
  patchWestBronzePatinaShader(mat.bronze);

  const warmGlowSpriteTex = makeGlowSpriteTexture(
    'rgba(255,232,178,1)',
    'rgba(255,180,90,0.42)',
    'rgba(255,140,40,0)'
  );
  const warmGlowSpriteMat = new THREE.SpriteMaterial({
    map: warmGlowSpriteTex || undefined,
    color: 0xffd28a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: true,
  });
  const cloisterUplightMat = new THREE.MeshStandardMaterial({
    color: 0xffe4bc,
    emissive: 0xffb355,
    emissiveIntensity: 0.05,
    roughness: 0.42,
    metalness: 0.05,
    userData: { keepPBR: true, noBake: true },
  });

  const storefrontGlowMat = new THREE.MeshStandardMaterial({
    color: '#ffe8b8',
    emissive: '#ffbe55',
    emissiveIntensity: 0.28,
    roughness: 0.25,
    metalness: 0.08,
  });
  patchWestFacadeShader(storefrontGlowMat);
  const cafeInteriorMats = {};
  for (const kind of ['cafe', 'noodle', 'books']) {
    const texSet = makeCafeInteriorTexture(kind);
    cafeInteriorMats[kind] = new THREE.MeshStandardMaterial({
      map: texSet.map,
      emissiveMap: texSet.emissiveMap,
      emissive: '#ffffff',
      emissiveIntensity: 0.25,
      roughness: 0.26,
      metalness: 0.0,
    });
    patchWestFacadeShader(cafeInteriorMats[kind]);
  }
  const storefrontSpillMat = new THREE.MeshBasicMaterial({
    map: makeStorefrontSpillTexture(),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const stripedCarnelianAwning = new THREE.MeshStandardMaterial({
    map: makeStripedAwningTexture('#B31B1B', '#F4EFE4'),
    roughness: 0.62,
  });
  const stripedForestAwning = new THREE.MeshStandardMaterial({
    map: makeStripedAwningTexture('#214D38', '#F4EFE4'),
    roughness: 0.62,
  });
  const stripedNavyAwning = new THREE.MeshStandardMaterial({
    map: makeStripedAwningTexture('#1F3654', '#F4EFE4'),
    roughness: 0.62,
  });
  const cafeMenuChalkMat = new THREE.MeshStandardMaterial({
    map: makeChalkboardTexture('DAILY SPECIALS', ['Espresso & Lattes', 'Fresh Pastries', 'Iced Tea & Boba', 'Hot Soup & Paninis']),
    roughness: 0.85,
  });
  const ctbMenuChalkMat = new THREE.MeshStandardMaterial({
    map: makeChalkboardTexture('CTB · BAGELS', ['Hot Bagels', 'House Espresso', 'Ithaca Roasters', 'Open Late']),
    roughness: 0.85,
  });

  const signMaterials = [];
  const festoonBulbMatrices = [];

  const gothicTex = makeLlenrocGothicTexture(3, 5);
  const gothicFacadeMat = new THREE.MeshStandardMaterial({
    map: gothicTex.map,
    bumpMap: gothicTex.bumpMap,
    roughnessMap: gothicTex.roughnessMap,
    bumpScale: 0.07,
    emissive: '#ffd280',
    emissiveMap: gothicTex.emissiveMap,
    emissiveIntensity: 0.72,
    roughness: 0.92,
  });
  patchWestFacadeShader(gothicFacadeMat);
  const brickStoreTex = makeBrickStorefrontTexture();
  const brickStoreMat = new THREE.MeshStandardMaterial({
    map: brickStoreTex.map,
    bumpMap: brickStoreTex.bumpMap,
    roughnessMap: brickStoreTex.roughnessMap,
    bumpScale: 0.06,
    emissive: '#ffd080',
    emissiveMap: brickStoreTex.emissiveMap,
    emissiveIntensity: 0.08,
    roughness: 0.9,
  });
  patchWestFacadeShader(brickStoreMat);

  // Strictly arch-clipped 3D window & Gothic pointed-arch geometry helpers (zero square light cutouts)
  function makeArchShape(w, h, style = 'gothic_pointed') {
    const hw = w * 0.5;
    const hh = h * 0.5;
    const shape = new THREE.Shape();
    shape.moveTo(-hw, -hh);
    if (style === 'roman_round') {
      const springY = hh - hw;
      shape.lineTo(-hw, springY);
      shape.absarc(0, springY, hw, Math.PI, 0, true);
      shape.lineTo(hw, -hh);
    } else {
      const springY = hh - w * 0.48;
      shape.lineTo(-hw, springY);
      shape.quadraticCurveTo(-hw, hh - w * 0.06, 0, hh);
      shape.quadraticCurveTo(hw, hh - w * 0.06, hw, springY);
      shape.lineTo(hw, -hh);
    }
    shape.closePath();
    return shape;
  }

  function makePointedArchRingGeo(innerR, outerR, depth) {
    const shape = new THREE.Shape();
    const outSpring = outerR * 0.35;
    const inSpring = innerR * 0.35;
    shape.moveTo(-outerR, 0);
    shape.lineTo(-outerR, outSpring);
    shape.quadraticCurveTo(-outerR, outerR * 0.96, 0, outerR * 1.18);
    shape.quadraticCurveTo(outerR, outerR * 0.96, outerR, outSpring);
    shape.lineTo(outerR, 0);
    shape.lineTo(innerR, 0);
    shape.lineTo(innerR, inSpring);
    shape.quadraticCurveTo(innerR, innerR * 0.92, 0, innerR * 1.12);
    shape.quadraticCurveTo(-innerR, innerR * 0.92, -innerR, inSpring);
    shape.lineTo(-innerR, 0);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12 });
    geo.translate(0, 0, -depth * 0.5);
    return geo;
  }

  function addClippedArchedWindow(parent, {
    x = 0, y = 0, z = 0,
    w = 1.6, h = 3.2,
    depth = 0.26,
    framePad = 0.22,
    style = 'gothic_pointed',
    frameMat = mat.limestone,
    glassMat = mat.glassDark,
    mullionMat = mat.limestone,
    transoms = 2,
    hasCenterMullion = true,
    rotY = 0,
  }) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    // Extruded arch surround frame
    const outerGeo = new THREE.ExtrudeGeometry(
      makeArchShape(w + framePad * 2, h + framePad * 1.6, style),
      { depth, bevelEnabled: false, curveSegments: 12 }
    );
    const frame = new THREE.Mesh(outerGeo, frameMat);
    frame.position.z = -depth * 0.5;
    g.add(frame);

    // Strictly arch-clipped glazing pane (ShapeGeometry matches exact arch profile — zero square corners)
    const paneGeo = new THREE.ShapeGeometry(makeArchShape(w, h, style), 12);
    const pane = new THREE.Mesh(paneGeo, glassMat);
    pane.position.z = depth * 0.5 + 0.015;
    g.add(pane);

    // Non-glowing central mullion & horizontal transoms placed cleanly in front of clipped glass
    const hh = h * 0.5;
    const springY = style === 'roman_round' ? (hh - w * 0.5) : (hh - w * 0.48);
    if (hasCenterMullion) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, h - 0.04, 0.08), mullionMat);
      m.position.set(0, 0, depth * 0.5 + 0.045);
      g.add(m);
    }
    for (let t = 1; t <= transoms; t++) {
      const ty = -hh + ((springY + hh) * t) / (transoms + 1);
      const tr = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.09, 0.07), mullionMat);
      tr.position.set(0, ty, depth * 0.5 + 0.042);
      g.add(tr);
    }

    // Projecting stone sill
    const sill = new THREE.Mesh(new THREE.BoxGeometry(w + framePad * 2.5, 0.16, depth + 0.18), frameMat);
    sill.position.set(0, -hh - framePad * 0.65, 0.06);
    g.add(sill);

    parent.add(g);
    return g;
  }

  // Reusable grounded helpers (all sink foundations/trunks into sloped terrain so zero corners float)
  function addEvergreenPine(parent, x, z, height = 11.5, radius = 2.8) {
    const y = getH(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const trunkH = height * 0.34 + 2.2;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.08, radius * 0.15, trunkH, 7),
      mat.walnut
    );
    trunk.position.y = trunkH * 0.5 - 2.2;
    trunk.castShadow = true;
    tree.add(trunk);

    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const r = radius * (1.0 - t * 0.56);
      const h = height * (0.34 - t * 0.04);
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(r, h, 8),
        i % 2 === 0 ? mat.pineDark : mat.pineLight
      );
      cone.position.y = height * (0.24 + t * 0.52);
      cone.rotation.y = i * 0.65;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tree.add(cone);
    }
    parent.add(tree);
  }

  function addCampusLamppost(parent, x, z, height = 3.9, worldGrounded = true) {
    const lamp = new THREE.Group();
    lamp.position.set(x, worldGrounded ? getH(x, z) : 0, z);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.4, 8), mat.darkMetal);
    plinth.position.y = -0.3;
    lamp.add(plinth);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, height, 8), mat.darkMetal);
    shaft.position.y = height * 0.5;
    shaft.castShadow = true;
    lamp.add(shaft);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.2, 8), mat.darkMetal);
    collar.position.y = height;
    lamp.add(collar);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), mat.lampGlobe);
    globe.position.y = height + 0.28;
    lamp.add(globe);

    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), mat.lampHalo);
    halo.position.y = height + 0.28;
    halo.castShadow = false;
    halo.receiveShadow = false;
    lamp.add(halo);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.22, 8), mat.darkMetal);
    cap.position.y = height + 0.56;
    lamp.add(cap);

    parent.add(lamp);
  }

  function sampleFootprintDEM(cx, cz, w, d, rotY = 0) {
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    let minDEM = Infinity;
    let maxDEM = -Infinity;
    for (const fx of [-0.5, 0, 0.5]) {
      for (const fz of [-0.5, 0, 0.5]) {
        const lx = fx * w;
        const lz = fz * d;
        const wx = cx + lx * cosR + lz * sinR;
        const wz = cz - lx * sinR + lz * cosR;
        const h = getH(wx, wz);
        if (h < minDEM) minDEM = h;
        if (h > maxDEM) maxDEM = h;
      }
    }
    return { minDEM, maxDEM };
  }

  const benchStanchionGeo = new THREE.BoxGeometry(0.05, 0.62, 0.06);
  const benchArmUprightGeo = new THREE.BoxGeometry(0.05, 0.22, 0.06);
  function addCampusBench(parent, x, z, rotY = 0, withPad = true, yOverride = null) {
    const y = yOverride !== null ? yOverride : getH(x, z);
    const bench = new THREE.Group();
    bench.position.set(x, y, z);
    bench.rotation.y = rotY;

    if (withPad) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 3.6), mat.bluestone);
      pad.position.y = -0.68;
      pad.receiveShadow = true;
      bench.add(pad);
    }

    // Slatted hardwood seat & contoured backrest
    for (const sx of [-0.18, 0.0, 0.18]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 2.8), mat.wood);
      slat.position.set(sx, 0.48, 0);
      slat.castShadow = true;
      bench.add(slat);
    }
    for (const by of [0.72, 0.92]) {
      const backSlat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 2.8), mat.wood);
      backSlat.position.set(0.28, by, 0);
      backSlat.rotation.z = -0.14;
      backSlat.castShadow = true;
      bench.add(backSlat);
    }
    // Cast-iron legs & curved armrests
    for (const lz of [-1.15, 0, 1.15]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 0.08), mat.darkMetal);
      leg.position.set(0.02, 0.24, lz);
      bench.add(leg);
      if (lz !== 0) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.08), mat.darkMetal);
        arm.position.set(0.04, 0.68, lz);
        bench.add(arm);
        // Front cast-iron arm upright tying armrest down to the seat frame
        const upright = new THREE.Mesh(benchArmUprightGeo, mat.darkMetal);
        upright.position.set(-0.2, 0.58, lz);
        bench.add(upright);
      }
      // Tilted cast-iron back stanchion carrying both back slats down into the seat
      const stanchion = new THREE.Mesh(benchStanchionGeo, mat.darkMetal);
      stanchion.position.set(0.26, 0.70, lz);
      stanchion.rotation.z = -0.14;
      stanchion.castShadow = true;
      bench.add(stanchion);
    }
    parent.add(bench);
  }

  function addShared(parent, geometry, material, x, y, z, cast = true, receive = true) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  }

  const adirondackGeo = {
    seat: new THREE.BoxGeometry(0.62, 0.05, 0.6),
    back: new THREE.BoxGeometry(0.62, 0.8, 0.05),
    arm: new THREE.BoxGeometry(0.13, 0.04, 0.72),
    leg: new THREE.BoxGeometry(0.07, 0.6, 0.07),
  };

  // Local +Z is the direction the sitter faces
  function addAdirondackChair(parent, material, x, y, z, rotY = 0) {
    const chair = new THREE.Group();
    chair.position.set(x, y, z);
    chair.rotation.y = rotY;
    addShared(chair, adirondackGeo.seat, material, 0, 0.32, 0).rotation.x = -0.14;
    addShared(chair, adirondackGeo.back, material, 0, 0.68, -0.34).rotation.x = -0.35;
    for (const side of [-1, 1]) {
      addShared(chair, adirondackGeo.arm, material, side * 0.38, 0.55, 0);
      for (const lz of [-0.28, 0.28]) {
        addShared(chair, adirondackGeo.leg, material, side * 0.35, 0.23, lz);
      }
    }
    parent.add(chair);
  }

  function addBikeRack(parent, x, z, rotY = 0, loops = 3, yOverride = null) {
    const rack = new THREE.Group();
    rack.position.set(x, yOverride !== null ? yOverride : getH(x, z), z);
    rack.rotation.y = rotY;

    const padW = loops * 0.85 + 0.8;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(padW, 1.2, 1.4), mat.concrete);
    pad.position.y = -0.58;
    pad.receiveShadow = true;
    rack.add(pad);

    for (let i = 0; i < loops; i++) {
      const lx = -((loops - 1) * 0.425) + i * 0.85;
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.032, 6, 12, Math.PI),
        mat.darkMetal
      );
      arch.position.set(lx, 0.56, 0);
      arch.rotation.y = Math.PI / 2;
      rack.add(arch);
      for (const lz of [-0.32, 0.32]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.58, 6), mat.darkMetal);
        post.position.set(lx, 0.28, lz);
        rack.add(post);
      }
    }
    parent.add(rack);
  }

  function addStonePlanter(parent, x, z, rotY = 0) {
    const p = new THREE.Group();
    p.position.set(x, getH(x, z), z);
    p.rotation.y = rotY;

    const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.6, 1.5), mat.limestone);
    box.position.y = -0.15;
    box.castShadow = true;
    box.receiveShadow = true;
    p.add(box);

    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 1.66), mat.limestone);
    rim.position.y = 0.68;
    p.add(rim);

    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 1), mat.boxwood);
    shrub.scale.set(1.15, 0.82, 1.15);
    shrub.position.y = 0.96;
    shrub.castShadow = true;
    p.add(shrub);

    parent.add(p);
  }

  function addCornellSign(parent, x, z, rotY, label) {
    const s = new THREE.Group();
    s.position.set(x, getH(x, z), z);
    s.rotation.y = rotY;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.6, 0.6), mat.limestone);
    plinth.position.y = -0.4;
    s.add(plinth);

    for (const px of [-1.15, 1.15]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.55, 0.18), mat.walnut);
      post.position.set(px, 1.05, 0);
      post.castShadow = true;
      s.add(post);
    }

    const tex = getFittedSignTexture(label, '#2c1e14', '#f4efe4', 512, 110);
    const boardMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: '#ffffff',
      emissiveMap: tex,
      emissiveIntensity: 0.3,
      roughness: 0.38,
    });
    signMaterials.push(boardMat);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.72, 0.12),
      boardMat
    );
    board.position.set(0, 1.32, 0);
    board.castShadow = true;
    s.add(board);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.24), mat.limestone);
    cap.position.set(0, 1.74, 0);
    s.add(cap);

    parent.add(s);
  }

  function addSteppedStonePath(parent, x1, z1, x2, z2, width = 2.4, opts = {}) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.0) return;
    const stepRun = opts.stepRun ?? 1.4;
    const steps = Math.max(4, Math.round(dist / stepRun));
    const yaw = Math.atan2(dx, dz);
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const pathGroup = new THREE.Group();
    const treadGeo = new THREE.BoxGeometry(width, 1.36, stepRun + 0.22);
    const curbGeo = new THREE.BoxGeometry(0.28, 0.9, stepRun + 0.22);

    const postInterval = opts.postInterval ?? 4;
    const railPtsL = [];
    const railPtsR = [];

    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      const mx = x1 + dx * t;
      const mz = z1 + dz * t;
      const my = getH(mx, mz);

      const tread = new THREE.Mesh(treadGeo, mat.bluestone);
      tread.position.set(mx, my - 0.56, mz);
      tread.rotation.y = yaw;
      tread.receiveShadow = true;
      pathGroup.add(tread);

      for (const side of [-1, 1]) {
        const off = side * (width * 0.5 + 0.14);
        const cx = mx + off * cosY;
        const cz = mz - off * sinY;
        const curb = new THREE.Mesh(curbGeo, mat.llenroc);
        curb.position.set(cx, my - 0.22, cz);
        curb.rotation.y = yaw;
        curb.castShadow = true;
        curb.receiveShadow = true;
        pathGroup.add(curb);
      }

      if (opts.handrails !== false && (i % postInterval === 0 || i === steps - 1)) {
        for (const side of [-1, 1]) {
          const off = side * (width * 0.5 + 0.06);
          const px = mx + off * cosY;
          const pz = mz - off * sinY;
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.05, 6), mat.darkMetal);
          post.position.set(px, my + 0.52, pz);
          pathGroup.add(post);
          const pt = new THREE.Vector3(px, my + 1.02, pz);
          if (side < 0) railPtsL.push(pt);
          else railPtsR.push(pt);
        }
      }
    }

    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    const mid = new THREE.Vector3();
    for (const pts of [railPtsL, railPtsR]) {
      for (let i = 0; i < pts.length - 1; i++) {
        dir.subVectors(pts[i + 1], pts[i]);
        const len = dir.length();
        if (len < 0.05) continue;
        mid.addVectors(pts[i], pts[i + 1]).multiplyScalar(0.5);
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, len + 0.04, 5), mat.darkMetal);
        bar.position.copy(mid);
        bar.quaternion.setFromUnitVectors(up, dir.normalize());
        pathGroup.add(bar);
      }
    }

    parent.add(pathGroup);
  }

  function addFestoonSpans(parent, spans, bulbMatrices, cordMat = mat.darkMetal) {
    const up = new THREE.Vector3(0, 1, 0);
    const p0 = new THREE.Vector3();
    const p1 = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const segs = 6;
    const cosR = Math.cos(parent.rotation.y || 0);
    const sinR = Math.sin(parent.rotation.y || 0);

    for (const sp of spans) {
      const [ax, ay, az] = sp.a;
      const [bx, by, bz] = sp.b;
      const sag = sp.sag ?? 0.58;
      const bulbs = sp.bulbs ?? 6;

      for (let i = 0; i < segs; i++) {
        const t0 = i / segs;
        const t1 = (i + 1) / segs;
        p0.set(
          ax + (bx - ax) * t0,
          ay + (by - ay) * t0 - 4 * sag * t0 * (1 - t0),
          az + (bz - az) * t0
        );
        p1.set(
          ax + (bx - ax) * t1,
          ay + (by - ay) * t1 - 4 * sag * t1 * (1 - t1),
          az + (bz - az) * t1
        );
        dir.subVectors(p1, p0);
        const len = dir.length();
        if (len < 0.01) continue;
        mid.addVectors(p0, p1).multiplyScalar(0.5);
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, len + 0.02, 4), cordMat);
        seg.position.copy(mid);
        seg.quaternion.setFromUnitVectors(up, dir.normalize());
        parent.add(seg);
      }

      for (let i = 0; i < bulbs; i++) {
        const t = (i + 1) / (bulbs + 1);
        const lx = ax + (bx - ax) * t;
        const ly = ay + (by - ay) * t - 4 * sag * t * (1 - t) - 0.1;
        const lz = az + (bz - az) * t;
        const wx = parent.position.x + lx * cosR + lz * sinR;
        const wy = parent.position.y + ly;
        const wz = parent.position.z - lx * sinR + lz * cosR;
        bulbMatrices.push(new THREE.Matrix4().makeTranslation(wx, wy, wz));
      }
    }
  }

  const wcBikeWheelGeo = new THREE.TorusGeometry(0.3, 0.03, 6, 12);
  const wcBikeBarGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.64, 5);
  const wcBikeHandleGeo = new THREE.CylinderGeometry(0.017, 0.017, 0.4, 5);
  const wcBikeSeatGeo = new THREE.BoxGeometry(0.11, 0.05, 0.2);
  const wcBikeFrameMats = [mat.carnelian, mat.steel, mat.navyAwning, mat.charcoal];

  function addParkedBikes(parent, rackX, rackZ, rotY, count = 3, loops = 3) {
    const bikes = new THREE.Group();
    bikes.position.set(rackX, getH(rackX, rackZ) + 0.02, rackZ);
    bikes.rotation.y = rotY;
    const total = Math.min(count, loops);
    for (let i = 0; i < total; i++) {
      const lx = -((loops - 1) * 0.425) + i * 0.85 + 0.16;
      const lz = i % 2 === 0 ? 0.14 : -0.14;
      const frameMat = wcBikeFrameMats[i % wcBikeFrameMats.length];
      const bk = new THREE.Group();
      bk.position.set(lx, 0, lz);
      bk.rotation.y = i % 2 === 0 ? 0.08 : Math.PI - 0.08;
      bk.rotation.z = (i % 2 === 0 ? -1 : 1) * 0.06;

      const wFront = new THREE.Mesh(wcBikeWheelGeo, mat.darkMetal);
      wFront.position.set(0, 0.3, 0.44);
      wFront.rotation.y = Math.PI / 2;
      bk.add(wFront);

      const wRear = new THREE.Mesh(wcBikeWheelGeo, mat.darkMetal);
      wRear.position.set(0, 0.3, -0.44);
      wRear.rotation.y = Math.PI / 2;
      bk.add(wRear);

      const topTube = new THREE.Mesh(wcBikeBarGeo, frameMat);
      topTube.position.set(0, 0.64, 0.02);
      topTube.rotation.x = Math.PI / 2;
      bk.add(topTube);

      const downTube = new THREE.Mesh(wcBikeBarGeo, frameMat);
      downTube.position.set(0, 0.48, 0.05);
      downTube.rotation.x = 0.84;
      bk.add(downTube);

      const seatTube = new THREE.Mesh(wcBikeBarGeo, frameMat);
      seatTube.position.set(0, 0.54, -0.2);
      seatTube.rotation.x = -0.22;
      bk.add(seatTube);

      const fork = new THREE.Mesh(wcBikeBarGeo, frameMat);
      fork.position.set(0, 0.58, 0.36);
      fork.rotation.x = -0.24;
      bk.add(fork);

      const handlebar = new THREE.Mesh(wcBikeHandleGeo, mat.steel);
      handlebar.position.set(0, 0.86, 0.32);
      handlebar.rotation.z = Math.PI / 2;
      bk.add(handlebar);

      const seat = new THREE.Mesh(wcBikeSeatGeo, mat.darkMetal);
      seat.position.set(0, 0.82, -0.26);
      bk.add(seat);

      bikes.add(bk);
    }
    parent.add(bikes);
  }

  function addAFrameMenu(parent, x, y, z, rotY, chalkMat) {
    const af = new THREE.Group();
    af.position.set(x, y, z);
    af.rotation.y = rotY;
    for (const side of [-1, 1]) {
      const panel = new THREE.Group();
      panel.position.set(0, 0.46, side * 0.14);
      panel.rotation.x = side * -0.18;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.94, 0.045), mat.walnut);
      frame.castShadow = true;
      panel.add(frame);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.8), chalkMat);
      face.position.z = side * 0.025;
      if (side < 0) face.rotation.y = Math.PI;
      panel.add(face);
      af.add(panel);
    }
    parent.add(af);
  }

  const poleBannerMatCache = new Map();
  const poleBannerClothGeo = new THREE.PlaneGeometry(0.52, 1.24);
  function addVerticalPoleBanner(parent, x, z, rotY, label, bgHex, fgHex, paired = false, poleH = 3.9) {
    const g = new THREE.Group();
    g.position.set(x, getH(x, z), z);
    g.rotation.y = rotY;
    const matKey = `${label}|${bgHex}|${fgHex}`;
    let bMat = poleBannerMatCache.get(matKey);
    if (!bMat) {
      const tex = getFittedSignTexture(label, bgHex, fgHex, 192, 448, { vertical: true });
      bMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: '#ffffff',
        emissiveMap: tex,
        emissiveIntensity: 0.22,
        roughness: 0.42,
        side: THREE.FrontSide,
      });
      poleBannerMatCache.set(matKey, bMat);
      signMaterials.push(bMat);
    }

    const sides = paired ? [-1, 1] : [1];
    for (const side of sides) {
      const bx = side * 0.36;
      for (const ay of [poleH - 0.35, poleH - 1.65]) {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.68, 5), mat.darkMetal);
        arm.rotation.z = Math.PI / 2;
        arm.position.set(bx, ay, 0);
        g.add(arm);
      }
      const frontCloth = new THREE.Mesh(poleBannerClothGeo, bMat);
      frontCloth.position.set(bx, poleH - 1.0, 0.008);
      frontCloth.castShadow = true;
      g.add(frontCloth);

      const backCloth = new THREE.Mesh(poleBannerClothGeo, bMat);
      backCloth.position.set(bx, poleH - 1.0, -0.008);
      backCloth.rotation.y = Math.PI;
      backCloth.castShadow = true;
      g.add(backCloth);
    }
    parent.add(g);
  }

  function addCornellStreetBanner(parent, x, z, rotY, label = 'CORNELL · COLLEGETOWN') {
    addVerticalPoleBanner(parent, x, z, rotY, label, '#B31B1B', '#FFFFFF', true, 3.9);
  }

  // =========================================================================
  // 1. LIBE SLOPE, SLOPE DAY FESTIVAL STAGE & RIM OVERLOOK
  // =========================================================================
  {
    const sx = -215;
    const sz = 85;
    const sy = getH(sx, sz);
    const stage = new THREE.Group();
    stage.position.set(sx, sy, sz);
    stage.rotation.y = Math.PI / 2; // Faces uphill east toward Libe Slope

    // Deeply grounded stage foundation skirt (sunk 3.5m so downhill edge never floats on Libe Slope)
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(21.4, 5.2, 12.2), mat.charcoal);
    skirt.position.y = -1.6;
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    stage.add(skirt);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(21.8, 0.45, 12.6), mat.darkMetal);
    deck.position.y = 1.15;
    deck.castShadow = true;
    deck.receiveShadow = true;
    stage.add(deck);

    // Stage apron edge trim in Carnelian Red
    const apronTrim = new THREE.Mesh(new THREE.BoxGeometry(21.9, 0.28, 0.22), mat.carnelian);
    apronTrim.position.set(0, 1.05, 6.32);
    stage.add(apronTrim);

    // Grounded access stairs on downhill south-west stage flank (local -X, z = -0.5) + grounded darkMetal handrails
    {
      const stairZ = -0.5;
      const stairStartX = -10.9;
      const stairWidth = 3.2;
      const stepRun = 0.52;
      const stairBotWorldX = sx + stairZ;
      const stairBotWorldZ = sz - (stairStartX - 2.3);
      const stairGroundY = Math.min(0.25, getH(stairBotWorldX, stairBotWorldZ) - sy);
      const deckTopY = 1.15;
      const stairRise = Math.max(0.9, deckTopY - stairGroundY);
      const stepCount = Math.max(4, Math.round(stairRise / 0.28));
      const stepH = stairRise / stepCount;
      const totalRun = stepCount * stepRun;
      const sinkBottom = stairGroundY - 1.5;

      for (let st = 0; st < stepCount; st++) {
        const treadTopY = deckTopY - (st + 1) * stepH;
        const solidH = Math.max(0.4, treadTopY - sinkBottom);
        const step = new THREE.Mesh(new THREE.BoxGeometry(stepRun + 0.06, solidH, stairWidth), mat.bluestone);
        step.position.set(stairStartX - (st + 0.5) * stepRun, sinkBottom + solidH * 0.5, stairZ);
        step.castShadow = true;
        step.receiveShadow = true;
        stage.add(step);
      }

      const slopeAngle = Math.atan2(stairRise, totalRun);
      const railLen = Math.hypot(totalRun, stairRise) + 0.16;
      const topPostX = stairStartX - 0.1;
      const botPostX = stairStartX - totalRun + 0.1;
      const topPostH = 1.15;
      const botPostH = 1.55;
      for (const hz of [stairZ - stairWidth * 0.5 + 0.14, stairZ + stairWidth * 0.5 - 0.14]) {
        const topPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, topPostH, 6), mat.darkMetal);
        topPost.position.set(topPostX, deckTopY + 0.92 - topPostH * 0.5, hz);
        stage.add(topPost);

        const botPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, botPostH, 6), mat.darkMetal);
        botPost.position.set(botPostX, stairGroundY + 0.92 - botPostH * 0.5, hz);
        stage.add(botPost);

        const rail = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.07, 0.07), mat.darkMetal);
        rail.position.set(stairStartX - totalRun * 0.5, (deckTopY + stairGroundY) * 0.5 + 0.92, hz);
        rail.rotation.z = slopeAngle;
        stage.add(rail);
      }
    }

    // Back acoustic backdrop wall + pitched black festival canopy roof
    const backdrop = new THREE.Mesh(new THREE.BoxGeometry(19.2, 8.8, 0.35), mat.charcoal);
    backdrop.position.set(0, 5.7, -5.6);
    backdrop.castShadow = true;
    stage.add(backdrop);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(21.6, 0.42, 12.4), mat.darkMetal);
    canopy.position.set(0, 11.4, -0.2);
    canopy.rotation.x = -0.06;
    canopy.castShadow = true;
    stage.add(canopy);

    // Four aluminum truss towers + diagonal cross-braces + dual speaker stacks
    for (const tx of [-9.8, 9.8]) {
      for (const tz of [-5.2, 4.8]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.75, 10.4, 0.75), mat.steel);
        col.position.set(tx, 6.4, tz);
        col.castShadow = true;
        stage.add(col);
      }
      const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 10.4), mat.steel);
      sideBeam.position.set(tx, 11.0, -0.2);
      stage.add(sideBeam);

      // Line-array speaker wing
      const spk = new THREE.Mesh(new THREE.BoxGeometry(2.1, 5.4, 1.7), mat.charcoal);
      spk.position.set(tx * 1.15, 5.4, 3.6);
      spk.castShadow = true;
      stage.add(spk);
      const redBand = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.38, 1.78), mat.carnelian);
      redBand.position.set(tx * 1.15, 8.1, 3.6);
      stage.add(redBand);
    }

    // Stage floor monitor wedges
    for (const mx of [-5.5, -1.8, 1.8, 5.5]) {
      const mon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.72), mat.darkMetal);
      mon.position.set(mx, 1.56, 4.8);
      mon.rotation.x = -0.35;
      stage.add(mon);
    }

    // Backlit proscenium header banner
    const headerTex = getFittedSignTexture('SLOPE DAY · CORNELL', '#B31B1B', '#FFFFFF', 512, 110);
    const headerMat = new THREE.MeshStandardMaterial({
      map: headerTex,
      emissive: '#b31b1b',
      emissiveIntensity: 0.48,
      roughness: 0.38,
    });
    signMaterials.push(headerMat);
    const header = new THREE.Mesh(
      new THREE.BoxGeometry(20.4, 2.4, 0.6),
      headerMat
    );
    header.position.set(0, 11.8, 4.95);
    stage.add(header);

    // Animated emissive stage wash globes (no dynamic PointLight for crisp performance)
    const lights = [];
    for (let i = 0; i < 7; i++) {
      const isRed = i % 2 === 0;
      const lm = new THREE.MeshStandardMaterial({
        color: isRed ? '#ef3340' : '#fff5df',
        emissive: isRed ? '#ef3340' : '#ffcf70',
        emissiveIntensity: 0.9,
        roughness: 0.3,
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 8), lm);
      bulb.position.set(-7.2 + i * 2.4, 10.35, 4.9);
      stage.add(bulb);
      lights.push(lm);
    }

    ctx.animatables.push({
      update(t) {
        lights.forEach((m, i) => {
          m.emissiveIntensity = 0.55 + 0.45 * Math.sin(t * 4.2 + i * 1.15);
        });
      },
    });
    group.add(stage);

    // Evergreen White Pines & Norway Spruces framing the north & south flanks of Libe Slope
    // (Leaves the central sweeping hillside vista toward Cayuga Lake & West Campus open)
    const slopePines = [
      // North flank (z = 12..36)
      [-132, 16, 13.5, 3.2],
      [-148, 22, 12.0, 2.9],
      [-166, 14, 14.5, 3.4],
      [-186, 26, 11.5, 2.7],
      [-205, 18, 13.0, 3.0],
      [-224, 30, 12.5, 2.9],
      // South flank (z = 112..148)
      [-128, 118, 13.0, 3.1],
      [-144, 128, 14.0, 3.3],
      [-162, 116, 11.8, 2.8],
      [-178, 134, 13.2, 3.1],
      [-196, 122, 12.4, 2.9],
      [-214, 138, 14.2, 3.3],
      // Rim accent pines framing the overlook
      [-116, 36, 12.5, 2.9],
      [-116, 108, 13.0, 3.0],
    ];
    for (const [px, pz, ph, pr] of slopePines) {
      addEvergreenPine(group, px, pz, ph, pr);
    }

    // Scenic Libe Slope bluestone stepped path ascending north flank from West Ave (-244, 30) to Rim Overlook (-116, 42)
    addSteppedStonePath(group, -244, 30, -116, 42, 2.5, { stepRun: 1.6, postInterval: 4, handrails: true });
    // Dusk-responsive warm brass step-nosing accent strips on north-flank stepped path landings (0 PointLights)
    {
      const nosingMat = new THREE.MeshStandardMaterial({
        color: 0xdcb46a,
        emissive: 0xffb347,
        emissiveIntensity: 0.22,
        roughness: 0.34,
        metalness: 0.58,
      });
      signMaterials.push(nosingMat);
      const pDx = -116 - (-244);
      const pDz = 42 - 30;
      const pYaw = Math.atan2(pDx, pDz);
      const nosingGeo = new THREE.BoxGeometry(2.38, 0.045, 0.14);
      for (const u of [0.02, 0.35, 0.68, 0.98]) {
        const nx = -244 + pDx * u;
        const nz = 30 + pDz * u;
        const ny = getH(nx, nz);
        const strip = new THREE.Mesh(nosingGeo, nosingMat);
        strip.position.set(nx, ny + 0.15, nz);
        strip.rotation.y = pYaw;
        group.add(strip);
      }
    }
    // Continuous terrain-draped Ithaca bluestone rim promenade ribbon (width 2.6m, x=-112.0, z=41..101) + landing connector
    {
      const promMat = mat.bluestone.clone();
      promMat.polygonOffset = true;
      promMat.polygonOffsetFactor = -2;
      promMat.polygonOffsetUnits = -2;
      const makeRimRibbon = (w, d, segW, segD, cx, cz) => {
        const g = new THREE.PlaneGeometry(w, d, segW, segD);
        g.rotateX(-Math.PI / 2);
        const pos = g.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const wx = pos.getX(i) + cx;
          const wz = pos.getZ(i) + cz;
          pos.setXYZ(i, wx, getH(wx, wz) + 0.10, wz);
        }
        g.computeVertexNormals();
        const m = new THREE.Mesh(g, promMat);
        m.receiveShadow = true;
        group.add(m);
      };
      makeRimRibbon(2.6, 60.0, 4, 48, -112.0, 71.0);
      makeRimRibbon(4.6, 2.8, 6, 4, -114.0, 42.0);
    }

    // Libe Slope Rim Sunset Overlook (x = -112, z = 44..100): grounded benches, parapet seat wall, lantern piers, vista plaque
    for (let i = 0; i < 5; i++) {
      addCampusBench(group, -112, 48 + i * 12, 0, true);
    }
    for (const lz of [42, 78, 102]) {
      addCampusLamppost(group, -110.6, lz, 3.8, true);
    }
    addCornellSign(group, -111.5, 38.5, Math.PI / 2, 'LIBE SLOPE · OVERLOOK');

    // Low Llenroc stone parapet seat wall with stepped plinth toe, bronze drip-edge reveal,
    // Indiana limestone cap, mortar pilasters & chamfered bay-end pier caps (3 bay segments)
    const rimBays = [[46, 61], [64, 79], [82, 97]];
    const rimPilasterMatrices = [];
    const rimDummy = new THREE.Object3D();
    const rimEndPierGeo = new THREE.BoxGeometry(0.78, 1.88, 0.78);
    const rimEndPlinthGeo = new THREE.BoxGeometry(0.94, 0.92, 0.94);
    const rimEndCrestCollarGeo = new THREE.BoxGeometry(0.84, 0.048, 0.84);
    const rimEndCapLowGeo = new THREE.BoxGeometry(0.92, 0.10, 0.92);
    const rimEndCapTopGeo = new THREE.BoxGeometry(0.76, 0.08, 0.76);
    const rimEndFinialGeo = new THREE.BoxGeometry(0.52, 0.036, 0.52);
    for (const [zStart, zEnd] of rimBays) {
      const subSegs = 5;
      const dz = (zEnd - zStart) / subSegs;
      for (let s = 0; s < subSegs; s++) {
        const mz = zStart + (s + 0.5) * dz;
        const my = getH(-113.8, mz);
        // Stepped Llenroc plinth toe course sunk cleanly into the slope
        const toe = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, dz + 0.10), mat.llenroc);
        toe.position.set(-113.8, my - 0.54, mz);
        toe.receiveShadow = true;
        group.add(toe);
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.75, dz + 0.08), mat.llenroc);
        wall.position.set(-113.8, my - 0.32, mz);
        wall.castShadow = true;
        wall.receiveShadow = true;
        group.add(wall);
        // Bronze drip-edge reveal trim beneath the Indiana limestone cap
        const drip = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.042, dz + 0.09), mat.bronze);
        drip.position.set(-113.8, my + 0.525, mz);
        group.add(drip);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.12, dz + 0.10), mat.limestone);
        cap.position.set(-113.8, my + 0.60, mz);
        cap.receiveShadow = true;
        group.add(cap);
        if (s > 0) {
          const jz = zStart + s * dz;
          const jy = getH(-113.8, jz);
          rimDummy.position.set(-113.8, jy + 0.10, jz);
          rimDummy.rotation.set(0, 0, 0);
          rimDummy.scale.set(1, 1, 1);
          rimDummy.updateMatrix();
          rimPilasterMatrices.push(rimDummy.matrix.clone());
        }
      }
      // Chamfered limestone pier caps with bronze crest collars at the 6 bay ends
      for (const ez of [zStart, zEnd]) {
        const ey = getH(-113.8, ez);
        addShared(group, rimEndPlinthGeo, mat.llenroc, -113.8, ey - 0.52, ez, false, true);
        addShared(group, rimEndPierGeo, mat.llenroc, -113.8, ey - 0.24, ez, true, true);
        addShared(group, rimEndCrestCollarGeo, mat.bronze, -113.8, ey + 0.69, ez, false, false);
        addShared(group, rimEndCapLowGeo, mat.limestone, -113.8, ey + 0.75, ez, false, true);
        addShared(group, rimEndCapTopGeo, mat.limestone, -113.8, ey + 0.83, ez, false, true);
        addShared(group, rimEndFinialGeo, mat.bronze, -113.8, ey + 0.885, ez, false, false);
      }
    }
    const rimPilasterInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.66, 0.92, 0.16),
      mat.limestone,
      rimPilasterMatrices.length
    );
    rimPilasterMatrices.forEach((m, idx) => rimPilasterInst.setMatrixAt(idx, m));
    rimPilasterInst.instanceMatrix.needsUpdate = true;
    rimPilasterInst.receiveShadow = true;
    group.add(rimPilasterInst);
    // 2 grounded cast-bronze Cayuga Lake brass sightline viewfinders on stepped Llenroc pedestals (sunk >= 0.45m)
    {
      const vfPostGeo = new THREE.CylinderGeometry(0.065, 0.095, 1.12, 10);
      const vfBarrelGeo = new THREE.CylinderGeometry(0.052, 0.066, 0.40, 10);
      for (const vz of [60.8, 82.2]) {
        const vx = -113.1;
        const vy = getH(vx, vz);
        const vf = new THREE.Group();
        vf.position.set(vx, vy, vz);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.76), mat.llenroc);
        foot.position.y = -0.22;
        foot.receiveShadow = true;
        vf.add(foot);
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.62), mat.limestone);
        step.position.y = 0.22;
        step.receiveShadow = true;
        vf.add(step);
        const post = new THREE.Mesh(vfPostGeo, mat.bronze);
        post.position.y = 0.86;
        post.castShadow = true;
        vf.add(post);
        const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.26), mat.gold);
        yoke.position.y = 1.46;
        vf.add(yoke);
        for (const bz of [-0.075, 0.075]) {
          const barrel = new THREE.Mesh(vfBarrelGeo, mat.gold);
          barrel.position.set(-0.06, 1.54, bz);
          barrel.rotation.z = Math.PI / 2 - 0.14;
          barrel.castShadow = true;
          vf.add(barrel);
        }
        group.add(vf);
      }
    }
    // 4 Llenroc stone viewing piers topped with warm Cornell period lanterns (0 PointLights)
    for (const pz of [44.5, 62.5, 80.5, 98.5]) {
      const py = getH(-113.8, pz);
      const pier = new THREE.Group();
      pier.position.set(-113.8, py, pz);
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.3, 0.95), mat.llenroc);
      shaft.position.y = 0.05;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      pier.add(shaft);
      const pCap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.16, 1.12), mat.limestone);
      pCap.position.y = 1.26;
      pier.add(pCap);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.18, 8), mat.darkMetal);
      collar.position.y = 1.42;
      pier.add(collar);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat.lampGlobe);
      globe.position.y = 1.72;
      pier.add(globe);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.64, 10, 8), mat.lampHalo);
      halo.position.y = 1.72;
      halo.castShadow = false;
      halo.receiveShadow = false;
      pier.add(halo);
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.22, 8), mat.darkMetal);
      hood.position.y = 1.98;
      pier.add(hood);
      group.add(pier);
    }
    // Angled bronze interpretive vista plaque at (-112.8, 66.0) in open viewing bay between benches
    {
      const vx = -112.8;
      const vz = 66.0;
      const vy = getH(vx, vz);
      const vista = new THREE.Group();
      vista.position.set(vx, vy, vz);
      vista.rotation.y = -Math.PI / 2;
      for (const lx of [-0.45, 0.45]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, 1.35, 6), mat.darkMetal);
        leg.position.set(lx, 0.42, 0);
        vista.add(leg);
      }
      const vTex = getFittedSignTexture('CAYUGA LAKE · LIBE SLOPE OVERLOOK', '#2a2218', '#e8d4a2', 512, 160);
      const vMat = new THREE.MeshStandardMaterial({
        map: vTex,
        emissive: '#ffffff',
        emissiveMap: vTex,
        emissiveIntensity: 0.28,
        roughness: 0.36,
        metalness: 0.35,
      });
      signMaterials.push(vMat);
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.56, 0.08), mat.bronze);
      board.position.set(0, 1.12, 0);
      board.rotation.x = -0.62;
      vista.add(board);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.46), vMat);
      face.position.set(0, 1.15, 0.045);
      face.rotation.x = -0.62;
      vista.add(face);
      group.add(vista);
    }

    anchors.libeSlope = new THREE.Vector3(-155, getH(-155, 65) + 1.5, 65);
  }

  // =========================================================================
  // 2. BAKER FLAGPOLE MEMORIAL PLAZA (x = -265, z = -35)
  //    Seat-wall arc stays open to the west so the plaza clears Founders Hall (x_max = -268.9)
  // =========================================================================
  {
    const fx = -265;
    const fz = -35;
    const fy = getH(fx, fz);
    const poleGroup = new THREE.Group();
    poleGroup.position.set(fx, fy, fz);

    // Circular bluestone plaza & 2 stepped Indiana limestone plinth tiers (sunk 1.4m into slope)
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.25, 1.5, 16), mat.bluestone);
    apron.position.y = -0.68;
    apron.receiveShadow = true;
    poleGroup.add(apron);

    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.35, 0.34, 8), mat.limestone);
    step1.position.y = 0.24;
    step1.castShadow = true;
    step1.receiveShadow = true;
    poleGroup.add(step1);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.65, 1.45, 8), mat.llenroc);
    base.position.y = 1.12;
    base.castShadow = true;
    poleGroup.add(base);

    const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 0.2, 8), mat.limestone);
    baseCap.position.y = 1.92;
    poleGroup.add(baseCap);

    // Bronze dedication plaque facing east toward West Ave
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.85), mat.bronze);
    plaque.position.set(1.52, 1.15, 0);
    poleGroup.add(plaque);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.23, 21.5, 10), mat.white);
    mast.position.y = 12.6;
    mast.castShadow = true;
    poleGroup.add(mast);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 10), mat.gold);
    finial.position.y = 23.5;
    poleGroup.add(finial);

    const flagTex = getFittedSignTexture('CORNELL', '#B31B1B', '#FFFFFF', 256, 128);
    // Hoist edge at the local origin so the flag swings from the mast
    const flagGeo = new THREE.PlaneGeometry(4.6, 2.6, 6, 1);
    flagGeo.translate(2.3, 0, 0);
    const flag = new THREE.Mesh(
      flagGeo,
      new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide })
    );
    flag.position.set(0, 21.4, 0);
    poleGroup.add(flag);

    ctx.animatables.push({
      update(t) {
        flag.rotation.y = Math.sin(t * 2.4) * 0.22;
      },
    });

    // Semicircular gathering terrace: paving, seat walls & lantern piers around an east-facing entrance.
    // Slab top face is y = 0; angle a maps to local (cos a, sin a) in x,z.
    const makeArcSlabGeo = (inner, outer, depth, a0, a1) => {
      const shape = new THREE.Shape();
      shape.absarc(0, 0, outer, a0, a1, false);
      shape.absarc(0, 0, inner, a1, a0, true);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 });
      geo.rotateX(Math.PI / 2);
      return geo;
    };
    const rad = THREE.MathUtils.degToRad;
    addShared(poleGroup, makeArcSlabGeo(3.0, 4.75, 1.4, rad(-75), rad(103)), mat.bluestone, 0, 0.24, 0, false, true);
    for (const [d0, d1] of [[-72, -14], [14, 100]]) {
      addShared(poleGroup, makeArcSlabGeo(4.0, 4.5, 1.6, rad(d0), rad(d1)), mat.llenroc, 0, 0.66, 0);
      addShared(poleGroup, makeArcSlabGeo(3.94, 4.56, 0.1, rad(d0), rad(d1)), mat.limestone, 0, 0.76, 0);
    }
    const pierGeo = new THREE.BoxGeometry(0.62, 1.9, 0.62);
    const pierCapGeo = new THREE.BoxGeometry(0.78, 0.12, 0.78);
    const pierGlobeGeo = new THREE.SphereGeometry(0.2, 10, 8);
    const pierHaloGeo = new THREE.SphereGeometry(0.55, 10, 8);
    for (const deg of [-72, -14, 14, 100]) {
      const a = rad(deg);
      const px = Math.cos(a) * 4.25;
      const pz = Math.sin(a) * 4.25;
      addShared(poleGroup, pierGeo, mat.llenroc, px, 0.35, pz).rotation.y = -a;
      addShared(poleGroup, pierCapGeo, mat.limestone, px, 1.36, pz).rotation.y = -a;
      addShared(poleGroup, pierGlobeGeo, mat.lampGlobe, px, 1.62, pz, false, false);
      addShared(poleGroup, pierHaloGeo, mat.lampHalo, px, 1.62, pz, false, false);
    }
    group.add(poleGroup);

    // East link to the West Ave sidewalk
    const linkLen = 3.6;
    const linkRise = getH(-258.9 + linkLen / 2, fz) - getH(-258.9 - linkLen / 2, fz);
    addShared(group, new THREE.BoxGeometry(linkLen, 1.2, 2.0), mat.bluestone, -258.9, getH(-258.9, fz) + 0.08 - 0.6, fz, false, true)
      .rotation.z = Math.atan2(linkRise, linkLen);

    // South lawn: chairs facing the flagpole & picnic blankets
    [[-265.4, -26.6], [-263.9, -25.8], [-262.3, -25.8], [-260.9, -26.6]].forEach(([cx, cz], i) => {
      addAdirondackChair(group, i % 2 === 0 ? mat.carnelian : mat.white, cx, getH(cx, cz), cz, Math.atan2(fx - cx, fz - cz));
    });
    for (const [bx, bz, blanketMat] of [[-264.2, -22.6, mat.carnelian], [-261.4, -22.8, mat.navyAwning]]) {
      const blanketGeo = new THREE.PlaneGeometry(2.0, 1.6, 4, 4);
      blanketGeo.rotateX(-Math.PI / 2);
      const pos = blanketGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const wx = pos.getX(i) + bx;
        const wz = pos.getZ(i) + bz;
        pos.setXYZ(i, wx, getH(wx, wz) + 0.07, wz);
      }
      blanketGeo.computeVertexNormals();
      addShared(group, blanketGeo, blanketMat, 0, 0, 0, false, true);
    }

    // West Campus Gothic stepped lantern walk connecting Baker Flagpole Plaza (-265, -35) to Baker Tower / War Memorial (-276, -86)
    addSteppedStonePath(group, -266.2, -38.8, -276.0, -84.5, 2.3, { stepRun: 1.5, postInterval: 4, handrails: true });
    for (const [lx, lz] of [[-266.2, -46.5], [-271.2, -57.5], [-270.8, -69.5], [-276.6, -80.5]]) {
      addCampusLamppost(group, lx, lz, 3.8, true);
    }
  }

  // =========================================================================
  // 3. BAKER TOWER & BAKER ARCHWAY (x = -288, z = -101.3)
  //    Core 14x29x14 shaft stays strictly inside sector_sv_039's N/W/E cladding (±0.28m)
  //    while enriching the south face, turrets, and Baker Tower cloister arch!
  // =========================================================================
  {
    const bx = -288;
    const bz = -101.3;
    const by = getH(bx, bz);
    const baker = new THREE.Group();
    baker.position.set(bx, by, bz);

    // Core Collegiate Gothic tower with Llenroc masonry + leaded lancet window texture
    const tower = new THREE.Mesh(new THREE.BoxGeometry(14, 29, 14), gothicFacadeMat);
    tower.position.y = 12.5;
    tower.castShadow = true;
    tower.receiveShadow = true;
    baker.add(tower);

    // South-face crenellated Gothic parapet battlements + limestone stringcourses + 3D clipped lancet windows
    // (North/West/East faces are clad by sector_sv_039; south face z=+7.0 is ours to detail!)
    for (const sy of [8.5, 17.5, 26.8]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(14.3, 0.42, 0.35), mat.limestone);
      band.position.set(0, sy, 7.05);
      baker.add(band);
    }
    // Paired 3D Collegiate Gothic pointed-arch lancet windows on Baker Tower south face
    for (const [wy, warmRow] of [[13.0, true], [22.2, false]]) {
      for (const wx of [-2.4, 2.4]) {
        addClippedArchedWindow(baker, {
          x: wx, y: wy, z: 7.04,
          w: 1.55, h: 4.2, depth: 0.24, framePad: 0.22,
          style: 'gothic_pointed',
          frameMat: mat.limestone,
          glassMat: (warmRow && wx < 0) ? mat.warmGlow : mat.glassDark,
          mullionMat: mat.limestone,
          transoms: 2,
        });
      }
    }
    for (let mx = -6.0; mx <= 6.0; mx += 2.4) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.8, 0.85), mat.llenroc);
      merlon.position.set(mx, 27.6, 6.85);
      baker.add(merlon);
      const mCap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.98), mat.limestone);
      mCap.position.set(mx, 28.6, 6.85);
      baker.add(mCap);
    }

    // Four octagonal Gothic corner turrets with limestone stringcourses & steep slate spires
    for (const cx of [-6.8, 6.8]) {
      for (const cz of [-6.8, 6.8]) {
        const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.72, 32, 8), mat.llenroc);
        turret.position.set(cx, 14, cz);
        turret.castShadow = true;
        baker.add(turret);

        for (const ringY of [10, 20, 29.6]) {
          const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.36, 8), mat.limestone);
          ring.position.set(cx, ringY, cz);
          baker.add(ring);
        }

        const spire = new THREE.Mesh(new THREE.ConeGeometry(1.85, 4.4, 8), mat.slateRoof);
        spire.position.set(cx, 32.1, cz);
        spire.castShadow = true;
        baker.add(spire);

        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), mat.bronze);
        finial.position.set(cx, 34.4, cz);
        baker.add(finial);
      }
    }

    // WAR MEMORIAL CLOISTER ARCHWAY (connecting east/south along z = +14 local)
    // Authentic Collegiate Gothic triple-bay cloister arcade with pointed arches & battlements
    const archGroup = new THREE.Group();
    archGroup.position.set(14, getH(bx + 14, bz + 14) - by, 14);
    baker.add(archGroup);

    // Upper Llenroc spandrel wall & moulded Indiana limestone cornice (clean masonry, no squished windows)
    const upperWall = new THREE.Mesh(new THREE.BoxGeometry(24.6, 4.2, 5.8), mat.llenroc);
    upperWall.position.set(0, 11.4, 0);
    upperWall.castShadow = true;
    upperWall.receiveShadow = true;
    archGroup.add(upperWall);

    // Recessed limestone pointed-arch Gothic blind-tracery niches flanking the War Memorial tablet
    for (const fx of [-8.4, -6.2, 6.2, 8.4]) {
      addClippedArchedWindow(archGroup, {
        x: fx, y: 11.4, z: 2.94,
        w: 1.02, h: 1.85, depth: 0.22, framePad: 0.18,
        style: 'gothic_pointed',
        frameMat: mat.limestone,
        glassMat: mat.shale,
        mullionMat: mat.limestone,
        transoms: 1,
      });
    }

    for (const cy of [9.25, 13.55]) {
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(25.2, 0.42, 6.3), mat.limestone);
      cornice.position.set(0, cy, 0);
      archGroup.add(cornice);
    }

    // Crenellated Gothic battlements along top of War Memorial arcade
    for (let mx = -11.4; mx <= 11.5; mx += 2.28) {
      for (const mz of [-2.65, 2.65]) {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.35, 0.65), mat.llenroc);
        merlon.position.set(mx, 14.4, mz);
        archGroup.add(merlon);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.18, 0.78), mat.limestone);
        cap.position.set(mx, 15.16, mz);
        archGroup.add(cap);
      }
    }

    // Four grounded Llenroc piers with stepped Gothic buttresses (deepened +2.5m so west pier stays grounded on slope)
    const pierXs = [-10.6, -4.0, 4.0, 10.6];
    for (let i = 0; i < pierXs.length; i++) {
      const px = pierXs[i];
      const isOuter = i === 0 || i === pierXs.length - 1;
      const pw = isOuter ? 3.4 : 2.1;
      const pier = new THREE.Mesh(new THREE.BoxGeometry(pw, 16.1, 6.0), mat.llenroc);
      pier.position.set(px, 1.45, 0);
      pier.castShadow = true;
      pier.receiveShadow = true;
      archGroup.add(pier);

      // Stepped Gothic buttresses on north & south faces of each pier
      for (const bzSide of [-3.35, 3.35]) {
        const buttLow = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.62, 10.1, 0.9), mat.llenroc);
        buttLow.position.set(px, -0.65, bzSide);
        archGroup.add(buttLow);
        const weather = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.68, 0.3, 1.05), mat.limestone);
        weather.position.set(px, 4.5, bzSide);
        archGroup.add(weather);
        const buttHi = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.48, 5.2, 0.6), mat.llenroc);
        buttHi.position.set(px, 7.2, bzSide * 0.92);
        archGroup.add(buttHi);
      }

      // Limestone pier impost capital
      const cap = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.32, 0.38, 6.35), mat.limestone);
      cap.position.set(px, 6.1, 0);
      archGroup.add(cap);
    }

    // Three pointed Collegiate Gothic limestone arch voussoirs + hanging bronze cloister lanterns
    const bays = [
      { cx: -7.3, r: 2.35 },
      { cx: 0.0, r: 3.15 }, // wide central War Memorial passage
      { cx: 7.3, r: 2.35 },
    ];
    for (const bay of bays) {
      const pointedArchGeo = makePointedArchRingGeo(bay.r - 0.32, bay.r + 0.32, 0.56);
      const archivoltGeo = makePointedArchRingGeo(bay.r + 0.26, bay.r + 0.54, 0.22);
      for (const az of [-2.85, 2.85]) {
        const archRing = new THREE.Mesh(pointedArchGeo, mat.limestone);
        archRing.position.set(bay.cx, 5.85, az);
        archGroup.add(archRing);
        // Projecting carved limestone archivolt, central apex keystone & corbelled springline imposts (>= 0.14m proud)
        const sgn = Math.sign(az);
        const archivolt = new THREE.Mesh(archivoltGeo, mat.limestone);
        archivolt.position.set(bay.cx, 5.85, sgn * 3.06);
        archGroup.add(archivolt);
        const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.34), mat.limestone);
        keystone.position.set(bay.cx, 5.85 + bay.r * 1.18, sgn * 3.12);
        archGroup.add(keystone);
        const keyCap = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 0.40), mat.limestone);
        keyCap.position.set(bay.cx, 6.24 + bay.r * 1.18, sgn * 3.14);
        archGroup.add(keyCap);
        for (const iside of [-1, 1]) {
          const impX = bay.cx + iside * (bay.r + 0.22);
          const impost = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.32, 0.40), mat.limestone);
          impost.position.set(impX, 5.86, sgn * 3.06);
          archGroup.add(impost);
          const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.32), mat.limestone);
          corbel.position.set(impX, 5.58, sgn * 3.04);
          archGroup.add(corbel);
        }
      }
      // Hanging Collegiate Gothic wrought-iron drop lantern inside each cloister bay (0 PointLights)
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.45, 5), mat.darkMetal);
      chain.position.set(bay.cx, 8.62, 0);
      archGroup.add(chain);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 6), mat.darkMetal);
      crown.position.set(bay.cx, 8.05, 0);
      archGroup.add(crown);
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.17, 0.52, 6), mat.lampGlobe);
      lantern.position.set(bay.cx, 7.68, 0);
      archGroup.add(lantern);
      const lanternHalo = new THREE.Mesh(new THREE.SphereGeometry(0.76, 10, 8), mat.lampHalo);
      lanternHalo.position.set(bay.cx, 7.68, 0);
      lanternHalo.castShadow = false;
      lanternHalo.receiveShadow = false;
      archGroup.add(lanternHalo);
      const bakerLanternSprite = new THREE.Sprite(warmGlowSpriteMat);
      bakerLanternSprite.position.set(bay.cx, 7.68, 0);
      bakerLanternSprite.scale.set(1.85, 1.85, 1);
      archGroup.add(bakerLanternSprite);
      // Slim recessed vault uplight cove strip tucked under the triple-bay vault deck (clear of chains & piers)
      const bakerCove = new THREE.Mesh(new THREE.BoxGeometry(bay.r * 1.35, 0.06, 0.10), cloisterUplightMat);
      bakerCove.position.set(bay.cx, 9.25, 1.35);
      archGroup.add(bakerCove);
      const bottomCap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.2, 6), mat.darkMetal);
      bottomCap.rotation.x = Math.PI;
      bottomCap.position.set(bay.cx, 7.34, 0);
      archGroup.add(bottomCap);
      for (let bar = 0; bar < 4; bar++) {
        const ang = (bar / 4) * Math.PI * 2;
        const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.54, 4), mat.darkMetal);
        rib.position.set(bay.cx + Math.cos(ang) * 0.23, 7.68, Math.sin(ang) * 0.23);
        archGroup.add(rib);
      }
    }

    // Open wrought-iron Gothic gate leaves pinned back against the outer bay piers (clear of central & outer passages)
    {
      const bakerPicketGeo = new THREE.BoxGeometry(0.032, 3.35, 0.032);
      const bakerFinialGeo = new THREE.ConeGeometry(0.036, 0.16, 5);
      const bLeafPickets = 14;
      const bakerPicketInst = new THREE.InstancedMesh(bakerPicketGeo, mat.darkMetal, bLeafPickets * 2);
      const bakerFinialInst = new THREE.InstancedMesh(bakerFinialGeo, mat.bronze, bLeafPickets * 2);
      const bpDummy = new THREE.Object3D();
      let bpIdx = 0;
      for (const side of [-1, 1]) {
        const gxLeaf = side * 8.74;
        for (const barY of [0.35, 1.95, 3.55]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.065, 4.4), mat.darkMetal);
          bar.position.set(gxLeaf, barY, 0);
          archGroup.add(bar);
        }
        for (const endZ of [-2.2, 2.2]) {
          const stile = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.55, 0.08), mat.darkMetal);
          stile.position.set(gxLeaf, 1.95, endZ);
          archGroup.add(stile);
        }
        for (let pi = 0; pi < bLeafPickets; pi++) {
          const pz = -1.95 + (pi / (bLeafPickets - 1)) * 3.9;
          bpDummy.position.set(gxLeaf, 1.95, pz);
          bpDummy.rotation.set(0, 0, 0);
          bpDummy.scale.set(1, 1, 1);
          bpDummy.updateMatrix();
          bakerPicketInst.setMatrixAt(bpIdx, bpDummy.matrix);
          bpDummy.position.set(gxLeaf, 3.70, pz);
          bpDummy.updateMatrix();
          bakerFinialInst.setMatrixAt(bpIdx, bpDummy.matrix);
          bpIdx++;
        }
      }
      bakerPicketInst.instanceMatrix.needsUpdate = true;
      bakerFinialInst.instanceMatrix.needsUpdate = true;
      archGroup.add(bakerPicketInst);
      archGroup.add(bakerFinialInst);
    }

    // Baker Tower bronze inscription tablet centered above the main arch
    const wmTex = getFittedSignTexture('BAKER TOWER', '#2a241b', '#e6d3a3', 512, 88);
    const wmMat = new THREE.MeshStandardMaterial({
      map: wmTex,
      emissive: '#e6d3a3',
      emissiveMap: wmTex,
      emissiveIntensity: 0.24,
      roughness: 0.45,
      metalness: 0.35,
    });
    signMaterials.push(wmMat);
    const wmPlaque = new THREE.Mesh(new THREE.BoxGeometry(8.4, 1.3, 0.22), wmMat);
    wmPlaque.position.set(0, 11.4, 2.98);
    archGroup.add(wmPlaque);

    // Bluestone passage paving & entry steps under the central Baker arch
    const passagePad = new THREE.Mesh(new THREE.BoxGeometry(24.0, 2.8, 7.4), mat.bluestone);
    passagePad.position.set(0, -1.55, 0);
    passagePad.receiveShadow = true;
    archGroup.add(passagePad);

    // Weathered limestone coping & bronze memorial plaques flanking Baker Archway passage
    for (const sx of [-4.15, 4.15]) {
      const coping = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 6.2), mat.limestone);
      coping.position.set(sx, 0.02, 0);
      coping.receiveShadow = true;
      archGroup.add(coping);
      const memorial = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.96), mat.bronze);
      memorial.position.set(sx - Math.sign(sx) * 0.46, 1.82, 1.4);
      archGroup.add(memorial);
    }

    group.add(baker);
  }

  // =========================================================================
  // 3b. CORNELL WAR MEMORIAL — ARMY & NAVY TOWERS + 7-BAY CLOISTER ARCADE
  //     Anchored to the Lyon/McFaddin east front (x = -270.8..-267.75, z = 30.5..75.8)
  // =========================================================================
  {
    const warMem = new THREE.Group();
    warMem.name = 'WarMemorialCloister';

    // 1) Twin crenellated Army (north) & Navy (south) towers
    const towerEntryArchGeo = makePointedArchRingGeo(1.0, 1.35, 0.4);
    const towerPinnacleShaftGeo = new THREE.CylinderGeometry(0.45, 0.55, 3.0, 8);
    const towerPinnacleConeGeo = new THREE.ConeGeometry(0.6, 1.8, 8);
    const towerMerlonXGeo = new THREE.BoxGeometry(1.1, 1.3, 0.6);
    const towerMerlonCapXGeo = new THREE.BoxGeometry(1.18, 0.16, 0.68);
    const towerMerlonZGeo = new THREE.BoxGeometry(0.6, 1.3, 1.1);
    const towerMerlonCapZGeo = new THREE.BoxGeometry(0.68, 0.16, 1.18);

    const memorialTowers = [
      { label: 'ARMY TOWER', x: -272.9, z: 30.5, wx: 9.0, wz: 7.4, upperGlass: mat.warmGlow },
      { label: 'NAVY TOWER', x: -272.55, z: 75.8, wx: 9.6, wz: 8.7, upperGlass: mat.glassDark },
    ];
    for (const t of memorialTowers) {
      const base = getH(-266, t.z);
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(t.wx, 24, t.wz), mat.llenroc);
      shaft.position.set(t.x, base + 9.0, t.z);
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      warMem.add(shaft);

      // Limestone stringcourses at base+4.6, +12.6, +20.4 with recessed dark-stone AO drip-edge reveals
      for (const bandOff of [4.6, 12.6, 20.4]) {
        const drip = new THREE.Mesh(
          new THREE.BoxGeometry(t.wx + 0.16, 0.12, t.wz + 0.16),
          mat.shale
        );
        drip.position.set(t.x, base + bandOff - 0.25, t.z);
        warMem.add(drip);
        const band = new THREE.Mesh(
          new THREE.BoxGeometry(t.wx + 0.35, 0.4, t.wz + 0.35),
          mat.limestone
        );
        band.position.set(t.x, base + bandOff, t.z);
        warMem.add(band);
      }

      // Crenellations on all four sides (pitch ~1.9 m)
      const countX = Math.max(2, Math.round((t.wx - 2.0) / 1.9));
      const spanX = t.wx - 2.2;
      for (const sz of [-1, 1]) {
        const mz = t.z + sz * (t.wz * 0.5 - 0.3);
        for (let i = 0; i <= countX; i++) {
          const mx = t.x - spanX * 0.5 + (i / countX) * spanX;
          const m = new THREE.Mesh(towerMerlonXGeo, mat.llenroc);
          m.position.set(mx, base + 21.65, mz);
          warMem.add(m);
          const cap = new THREE.Mesh(towerMerlonCapXGeo, mat.limestone);
          cap.position.set(mx, base + 22.38, mz);
          warMem.add(cap);
        }
      }
      const countZ = Math.max(2, Math.round((t.wz - 2.0) / 1.9));
      const spanZ = t.wz - 2.2;
      for (const sx of [-1, 1]) {
        const mx = t.x + sx * (t.wx * 0.5 - 0.3);
        for (let i = 0; i <= countZ; i++) {
          const mz = t.z - spanZ * 0.5 + (i / countZ) * spanZ;
          const m = new THREE.Mesh(towerMerlonZGeo, mat.llenroc);
          m.position.set(mx, base + 21.65, mz);
          warMem.add(m);
          const cap = new THREE.Mesh(towerMerlonCapZGeo, mat.limestone);
          cap.position.set(mx, base + 22.38, mz);
          warMem.add(cap);
        }
      }

      // Four octagonal corner pinnacles
      for (const cx of [-1, 1]) {
        for (const cz of [-1, 1]) {
          const px = t.x + cx * (t.wx * 0.5 - 0.35);
          const pz = t.z + cz * (t.wz * 0.5 - 0.35);
          const pinShaft = new THREE.Mesh(towerPinnacleShaftGeo, mat.llenroc);
          pinShaft.position.set(px, base + 22.5, pz);
          pinShaft.castShadow = true;
          warMem.add(pinShaft);
          const pinCone = new THREE.Mesh(towerPinnacleConeGeo, mat.slateRoof);
          pinCone.position.set(px, base + 24.9, pz);
          pinCone.castShadow = true;
          warMem.add(pinCone);
        }
      }

      // East-face Gothic lancet windows
      const eastX = t.x + t.wx * 0.5;
      addClippedArchedWindow(warMem, {
        x: eastX + 0.04,
        y: base + 16.4,
        z: t.z,
        w: 1.8,
        h: 4.6,
        depth: 0.24,
        framePad: 0.22,
        style: 'gothic_pointed',
        frameMat: mat.limestone,
        glassMat: t.upperGlass,
        mullionMat: mat.limestone,
        transoms: 3,
        rotY: Math.PI / 2,
      });
      for (const dz of [-1.7, 1.7]) {
        addClippedArchedWindow(warMem, {
          x: eastX + 0.04,
          y: base + 8.8,
          z: t.z + dz,
          w: 1.0,
          h: 2.8,
          depth: 0.22,
          framePad: 0.18,
          style: 'gothic_pointed',
          frameMat: mat.limestone,
          glassMat: mat.glassDark,
          mullionMat: mat.limestone,
          transoms: 2,
          hasCenterMullion: false,
          rotY: Math.PI / 2,
        });
      }

      // Pointed-arch ground entry with recessed walnut Gothic double doors, wrought-iron strap hinges & ring pulls
      const entryArch = new THREE.Mesh(towerEntryArchGeo, mat.limestone);
      entryArch.rotation.y = Math.PI / 2;
      entryArch.position.set(eastX + 0.05, base + 1.5, t.z);
      warMem.add(entryArch);
      const entryDoor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.6, 1.9), mat.walnut);
      entryDoor.position.set(eastX + 0.02, base + 1.3, t.z);
      warMem.add(entryDoor);
      const entryStile = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.62, 0.1), mat.darkMetal);
      entryStile.position.set(eastX + 0.12, base + 1.3, t.z);
      warMem.add(entryStile);
      const doorPullGeo = new THREE.TorusGeometry(0.055, 0.014, 6, 10);
      for (const dSide of [-1, 1]) {
        for (const hy of [0.55, 1.3, 2.05]) {
          const strap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.72), mat.darkMetal);
          strap.position.set(eastX + 0.12, base + hy, t.z + dSide * 0.56);
          warMem.add(strap);
        }
        const pull = new THREE.Mesh(doorPullGeo, mat.darkMetal);
        pull.rotation.y = Math.PI / 2;
        pull.position.set(eastX + 0.14, base + 1.18, t.z + dSide * 0.18);
        warMem.add(pull);
      }

      const tSignTex = getFittedSignTexture(t.label, '#cfc7b8', '#3a342b', 512, 88);
      const tSignMat = new THREE.MeshStandardMaterial({
        map: tSignTex,
        emissive: '#ffffff',
        emissiveMap: tSignTex,
        emissiveIntensity: 0.12,
        roughness: 0.48,
      });
      const tSign = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.5, 0.14), tSignMat);
      tSign.rotation.y = Math.PI / 2;
      tSign.position.set(eastX + 0.08, base + 3.65, t.z);
      warMem.add(tSign);
    }

    // 2) Seven-bay Gothic cloister arcade between Army & Navy towers (z = 36.8..67.6, x = -270.8..-267.75)
    const cBase = getH(-268.4, 52.2);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.15, 8.8, 30.8), mat.shale);
    backWall.position.set(-270.0, cBase + 1.2, 52.2);
    backWall.receiveShadow = true;
    warMem.add(backWall);

    const pierGeo = new THREE.BoxGeometry(1.9, 9.0, 0.8);
    const buttressGeo = new THREE.BoxGeometry(0.3, 6.6, 0.55);
    const weatheringGeo = new THREE.BoxGeometry(0.34, 0.22, 0.62);
    for (let i = 0; i < 8; i++) {
      const pz = 36.8 + i * 4.4;
      const pier = new THREE.Mesh(pierGeo, mat.llenroc);
      pier.position.set(-269.05, cBase + 1.3, pz);
      pier.castShadow = true;
      pier.receiveShadow = true;
      warMem.add(pier);

      const buttress = new THREE.Mesh(buttressGeo, mat.llenroc);
      buttress.position.set(-267.95, cBase + 0.1, pz);
      buttress.castShadow = true;
      warMem.add(buttress);

      const weather = new THREE.Mesh(weatheringGeo, mat.limestone);
      weather.position.set(-267.96, cBase + 3.45, pz);
      warMem.add(weather);
    }

    const bayArchGeo = makePointedArchRingGeo(1.55, 1.85, 0.5);
    const sillWallGeo = new THREE.BoxGeometry(0.55, 4.35, 3.6);
    const sillCapGeo = new THREE.BoxGeometry(0.66, 0.14, 3.6);
    const mullionGeo = new THREE.BoxGeometry(0.16, 2.95, 0.12);
    const tabletGeo = new THREE.BoxGeometry(0.08, 1.5, 2.4);
    const lanternGlobeGeo = new THREE.CylinderGeometry(0.2, 0.15, 0.45, 6);
    const lanternCapGeo = new THREE.ConeGeometry(0.24, 0.18, 6);
    const lanternChainGeo = new THREE.CylinderGeometry(0.02, 0.02, 1.65, 4);
    const lanternHaloGeo = new THREE.SphereGeometry(0.8, 10, 8);

    for (let k = -3; k <= 3; k++) {
      const bz = 52.2 + k * 4.4;
      const arch = new THREE.Mesh(bayArchGeo, mat.limestone);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(-268.35, cBase + 2.9, bz);
      arch.castShadow = true;
      warMem.add(arch);

      if (k !== 0) {
        const sill = new THREE.Mesh(sillWallGeo, mat.llenroc);
        sill.position.set(-268.35, cBase - 1.025, bz);
        sill.castShadow = true;
        sill.receiveShadow = true;
        warMem.add(sill);

        const sillCap = new THREE.Mesh(sillCapGeo, mat.limestone);
        sillCap.position.set(-268.35, cBase + 1.15, bz);
        warMem.add(sillCap);

        for (const mz of [-0.55, 0.55]) {
          const mul = new THREE.Mesh(mullionGeo, mat.limestone);
          mul.position.set(-268.35, cBase + 2.625, bz + mz);
          warMem.add(mul);
        }

        const tablet = new THREE.Mesh(tabletGeo, mat.bronze);
        tablet.position.set(-269.88, cBase + 2.5, bz);
        warMem.add(tablet);
      } else {
        // Open centre bay with bluestone paving aligned to the z = 52.2 campus path
        const centerPad = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.26, 3.6), mat.bluestone);
        centerPad.position.set(-268.9, cBase - 1.57, 52.2);
        centerPad.receiveShadow = true;
        warMem.add(centerPad);
      }

      // Hanging bronze cloister lantern (0 lights; chain extended to meet vault roof deck)
      const chain = new THREE.Mesh(lanternChainGeo, mat.darkMetal);
      chain.position.set(-268.95, cBase + 4.72, bz);
      warMem.add(chain);
      const cap = new THREE.Mesh(lanternCapGeo, mat.darkMetal);
      cap.position.set(-268.95, cBase + 3.9, bz);
      warMem.add(cap);
      const globe = new THREE.Mesh(lanternGlobeGeo, mat.lampGlobe);
      globe.position.set(-268.95, cBase + 3.6, bz);
      warMem.add(globe);
      const halo = new THREE.Mesh(lanternHaloGeo, mat.lampHalo);
      halo.position.set(-268.95, cBase + 3.6, bz);
      halo.castShadow = false;
      halo.receiveShadow = false;
      warMem.add(halo);
      const cloisterSprite = new THREE.Sprite(warmGlowSpriteMat);
      cloisterSprite.position.set(-268.95, cBase + 3.6, bz);
      cloisterSprite.scale.set(1.85, 1.85, 1);
      warMem.add(cloisterSprite);
      // Slim recessed vault uplight cove strip tucked flush under the cloister spandrel deck
      const coveStrip = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.06, 3.2), cloisterUplightMat);
      coveStrip.position.set(-268.62, cBase + 4.88, bz);
      warMem.add(coveStrip);
      // Transverse limestone vault-rib bands framing each hanging bronze lantern across the cloister ceiling underside
      for (const ribOff of [-1.85, 1.85]) {
        const vaultRib = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 0.22), mat.limestone);
        vaultRib.position.set(-269.18, cBase + 5.42, bz + ribOff);
        warMem.add(vaultRib);
      }
    }

    // Continuous spandrel, cloister roof deck, recessed AO drip-edge reveal, limestone coping & crenellations
    const spandrel = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.2, 31.6), mat.llenroc);
    spandrel.position.set(-268.35, cBase + 5.5, 52.2);
    spandrel.castShadow = true;
    warMem.add(spandrel);

    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.35, 31.4), mat.slateRoof);
    roofDeck.position.set(-269.2, cBase + 5.65, 52.2);
    warMem.add(roofDeck);

    const copingDrip = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.10, 31.65), mat.shale);
    copingDrip.position.set(-268.35, cBase + 6.06, 52.2);
    warMem.add(copingDrip);

    const coping = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.2, 31.8), mat.limestone);
    coping.position.set(-268.35, cBase + 6.2, 52.2);
    warMem.add(coping);

    const cMerlonGeo = new THREE.BoxGeometry(0.5, 0.8, 0.9);
    const cMerlonCapGeo = new THREE.BoxGeometry(0.58, 0.12, 0.98);
    for (let mz = 37.0; mz <= 67.45; mz += 1.75) {
      const m = new THREE.Mesh(cMerlonGeo, mat.llenroc);
      m.position.set(-268.35, cBase + 6.7, mz);
      warMem.add(m);
      const cap = new THREE.Mesh(cMerlonCapGeo, mat.limestone);
      cap.position.set(-268.35, cBase + 7.16, mz);
      warMem.add(cap);
    }

    // Centre inscription tablet above the open middle arch
    const centerTabTex = getFittedSignTexture('WAR MEMORIAL · 1917–1918', '#2a241b', '#e6d3a3', 512, 92);
    const centerTabMat = new THREE.MeshStandardMaterial({
      map: centerTabTex,
      emissive: '#e6d3a3',
      emissiveMap: centerTabTex,
      emissiveIntensity: 0.24,
      roughness: 0.45,
      metalness: 0.35,
    });
    signMaterials.push(centerTabMat);
    const centerTab = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.7, 0.16), centerTabMat);
    centerTab.rotation.y = Math.PI / 2;
    centerTab.position.set(-268.0, cBase + 5.5, 52.2);
    warMem.add(centerTab);

    group.add(warMem);
  }

  // =========================================================================
  // 4. WEST CAMPUS HOUSES ENTRANCE PLAZAS & STREETSCAPE
  //    (Alice Cook, Carl Becker, Flora Rose, Hans Bethe, William Keeton, Noyes)
  //    All coordinates verified 100% clear of OSM building footprints!
  // =========================================================================
  {
    // Snap all 6 West Campus House entrance stoops flush onto their real OSM entrance edges
    // and grade each landing + step run dynamically to the local DEM
    const westHouseEdges = [
      { name: 'ALICE COOK HOUSE', p0: [-398.19, -88.16], p1: [-394.27, -104.19], wantOut: [1, 0] },
      { name: 'CARL BECKER HOUSE', p0: [-381.58, -22.37], p1: [-359.3, -37.59], wantOut: [1, 1] },
      { name: 'FLORA ROSE HOUSE', p0: [-345.69, 29.34], p1: [-315.28, 19.78], wantOut: [1, 1] },
      { name: 'HANS BETHE HOUSE', p0: [-329.67, 133.24], p1: [-302.69, 140.32], wantOut: [0, 1] },
      { name: 'WILLIAM KEETON HOUSE', p0: [-394.21, 133.44], p1: [-390.69, 153.54], wantOut: [1, 0] },
      { name: 'NOYES COMMUNITY CENTER', p0: [-301.95, 148.64], p1: [-264.94, 155.79], wantOut: [0, -1] },
    ];

    for (const h of westHouseEdges) {
      const mx = (h.p0[0] + h.p1[0]) * 0.5;
      const mz = (h.p0[1] + h.p1[1]) * 0.5;
      const edx = h.p1[0] - h.p0[0];
      const edz = h.p1[1] - h.p0[1];
      const elen = Math.hypot(edx, edz);
      let nx = -edz / elen;
      let nz = edx / elen;
      if (nx * h.wantOut[0] + nz * h.wantOut[1] < 0) {
        nx = -nx;
        nz = -nz;
      }
      const rotY = Math.atan2(nx, nz);
      // Place stoop center 1.45m outward from OSM wall so the 3.0m-deep landing embeds 0.15m flush into the facade
      const hx = mx + nx * 1.45;
      const hz = mz + nz * 1.45;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const toWorld = (lx, lz) => [hx + lx * cosR + lz * sinR, hz - lx * sinR + lz * cosR];

      const landDEM = sampleFootprintDEM(hx, hz, 4.6, 3.0, rotY);
      let frontMaxDEM = -Infinity;
      let frontMinDEM = Infinity;
      let frontSumDEM = 0;
      for (const flx of [-1.85, 0, 1.85]) {
        const [fwx, fwz] = toWorld(flx, 2.75);
        const fh = getH(fwx, fwz);
        if (fh > frontMaxDEM) frontMaxDEM = fh;
        if (fh < frontMinDEM) frontMinDEM = fh;
        frontSumDEM += fh;
      }
      const frontAvgDEM = frontSumDEM / 3;
      const landingTopY = Math.max(landDEM.maxDEM, frontMaxDEM) + 0.35;
      const padBottomY = Math.min(landDEM.minDEM, frontMinDEM) - 0.55;
      const landingH = Math.max(1.2, landingTopY - padBottomY);

      const plaza = new THREE.Group();
      plaza.position.set(hx, landingTopY, hz);
      plaza.rotation.y = rotY;

      // Grounded bluestone entrance stoop flush with OSM facade (back edge at local z = -1.6m)
      const landing = new THREE.Mesh(new THREE.BoxGeometry(4.6, landingH, 3.0), mat.bluestone);
      landing.position.set(0, -landingH * 0.5, -0.1);
      landing.receiveShadow = true;
      plaza.add(landing);

      // 3 Granite steps with bullnose limestone tread nosings descending dynamically to front-edge DEM
      const stepDrop = Math.max(0.36, landingTopY - frontAvgDEM);
      const riserH = stepDrop / 3;
      const stepBottomLocal = padBottomY - landingTopY;
      if (!group.userData._westStoopGeo) {
        group.userData._westStoopGeo = {
          nosing: new THREE.BoxGeometry(3.86, 0.052, 0.49),
          flange: new THREE.CylinderGeometry(0.066, 0.082, 0.048, 8),
          post: new THREE.CylinderGeometry(0.034, 0.034, 1.0, 6),
          railBar: new THREE.BoxGeometry(0.058, 0.058, 1.0),
          kneeBar: new THREE.BoxGeometry(0.036, 0.036, 1.0),
          retHoriz: new THREE.BoxGeometry(0.046, 0.046, 0.18),
          retVert: new THREE.CylinderGeometry(0.024, 0.024, 0.42, 6),
          retCap: new THREE.SphereGeometry(0.032, 6, 5),
        };
      }
      const wsg = group.userData._westStoopGeo;
      for (let st = 0; st < 3; st++) {
        const treadTop = -(st + 0.5) * riserH;
        const treadH = Math.max(0.28, treadTop - stepBottomLocal);
        const step = new THREE.Mesh(new THREE.BoxGeometry(3.8, treadH, 0.44), mat.limestone);
        step.position.set(0, treadTop - treadH * 0.5, 1.6 + st * 0.42);
        step.receiveShadow = true;
        plaza.add(step);
        addShared(plaza, wsg.nosing, mat.limestone, 0, treadTop - 0.02, 1.62 + st * 0.42, false, true);
      }
      const railSlope = Math.atan2(stepDrop, 1.24);
      const railLen = Math.hypot(1.24, stepDrop) + 0.10;
      const midTreadTop = -1.5 * riserH;
      const botTreadTop = -2.5 * riserH;
      for (const rx of [-1.85, 1.85]) {
        // Top, mid-run, and bottom stanchions with cast-iron base escutcheon flanges
        const postSpecs = [
          { z: 1.38, baseY: 0, topY: 0.94 },
          { z: 2.00, baseY: midTreadTop, topY: 0.94 - stepDrop * 0.5 },
          { z: 2.62, baseY: botTreadTop, topY: 0.94 - stepDrop },
        ];
        for (const ps of postSpecs) {
          const pH = Math.max(0.42, ps.topY - (ps.baseY - 0.10));
          const post = new THREE.Mesh(wsg.post, mat.darkMetal);
          post.scale.set(1, pH, 1);
          post.position.set(rx, (ps.baseY - 0.10 + ps.topY) * 0.5, ps.z);
          plaza.add(post);
          addShared(plaza, wsg.flange, mat.darkMetal, rx, ps.baseY + 0.024, ps.z, false, true);
        }
        // Sloped top handrail & parallel lower knee-rail
        const handrail = new THREE.Mesh(wsg.railBar, mat.darkMetal);
        handrail.scale.set(1, 1, railLen);
        handrail.position.set(rx, 0.94 - stepDrop * 0.5, 2.0);
        handrail.rotation.x = railSlope;
        plaza.add(handrail);
        const kneeRail = new THREE.Mesh(wsg.kneeBar, mat.darkMetal);
        kneeRail.scale.set(1, 1, railLen - 0.06);
        kneeRail.position.set(rx, 0.54 - stepDrop * 0.5, 2.0);
        kneeRail.rotation.x = railSlope;
        plaza.add(kneeRail);
        // Rounded handrail return ends at top & bottom
        addShared(plaza, wsg.retHoriz, mat.darkMetal, rx, 0.94, 1.29, false, false);
        addShared(plaza, wsg.retHoriz, mat.darkMetal, rx, 0.54, 1.29, false, false);
        addShared(plaza, wsg.retVert, mat.darkMetal, rx, 0.74, 1.21, false, false);
        addShared(plaza, wsg.retCap, mat.darkMetal, rx, 0.94, 1.21, false, false);
        const botTopY = 0.94 - stepDrop;
        addShared(plaza, wsg.retHoriz, mat.darkMetal, rx, botTopY, 2.71, false, false);
        addShared(plaza, wsg.retHoriz, mat.darkMetal, rx, botTopY - 0.40, 2.71, false, false);
        addShared(plaza, wsg.retVert, mat.darkMetal, rx, botTopY - 0.20, 2.79, false, false);
        addShared(plaza, wsg.retCap, mat.darkMetal, rx, botTopY, 2.79, false, false);
      }

      group.add(plaza);

      const [sx, sz] = toWorld(-3.2, 3.0);
      addCornellSign(group, sx, sz, rotY, h.name);

      const [bx, bz] = toWorld(3.4, 2.8);
      addBikeRack(group, bx, bz, rotY, 3);
      addParkedBikes(group, bx, bz, rotY, 3, 3);

      const [px1, pz1] = toWorld(-2.4, 0.9);
      const [px2, pz2] = toWorld(2.4, 0.9);
      addStonePlanter(group, px1, pz1, rotY);
      addStonePlanter(group, px2, pz2, rotY);

      const [lx, lz] = toWorld(3.0, -0.2);
      addCampusLamppost(group, lx, lz, 3.8, true);
    }

    // 4b. West Campus House Courtyards (Cook, Becker, Rose, Bethe, Keeton)
    //     Grounded bluestone gathering terraces, limestone seat walls, bistro tables & specimen trees
    //     All centers verified 14.6m-19.3m clear of surrounding building footprints
    //     lift: extra height to clear the Gothics Way lawn mound (Cook) & the service road surface (Rose)
    const houseCourtyards = [
      { name: 'Cook', bannerLabel: 'ALICE COOK', bannerBg: '#B31B1B', x: -363, z: -86, rotY: 0.15, lift: 0.9, accent: mat.carnelian },
      { name: 'Becker', bannerLabel: 'CARL BECKER', bannerBg: '#214D38', x: -344, z: -34, rotY: -0.1, accent: mat.forestAwning },
      { name: 'Rose', bannerLabel: 'FLORA ROSE', bannerBg: '#B31B1B', x: -315.5, z: -3.0, rotY: 0.2, accent: mat.carnelian, lampOff: [3.8, -3.6] },
      { name: 'Bethe', bannerLabel: 'HANS BETHE', bannerBg: '#1F3654', x: -307, z: 155, rotY: 0.0, scale: 0.65, accent: mat.navyAwning },
      { name: 'Keeton', bannerLabel: 'WM. KEETON', bannerBg: '#214D38', x: -360, z: 142, rotY: 0.12, accent: mat.forestAwning },
    ];
    const chairSeatGeo = new THREE.BoxGeometry(0.44, 0.05, 0.44);
    const chairBackGeo = new THREE.BoxGeometry(0.44, 0.42, 0.05);
    const chairLegGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.46, 5);
    const fireBowlGeo = new THREE.CylinderGeometry(0.52, 0.34, 0.36, 12);
    const fireRingGeo = new THREE.TorusGeometry(0.54, 0.06, 6, 16);
    fireRingGeo.rotateX(Math.PI / 2);
    const emberGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.05, 12);
    const flameGeo = new THREE.ConeGeometry(0.09, 0.32, 5);
    const fireHaloGeo = new THREE.SphereGeometry(0.8, 10, 8);
    for (const c of houseCourtyards) {
      const s = c.scale ?? 1.0;
      // Raise the terrace so the sloping lawn never cuts through the paving
      let maxGround = -Infinity;
      const cosR = Math.cos(c.rotY);
      const sinR = Math.sin(c.rotY);
      for (let i = 0; i <= 8; i++) {
        for (let j = 0; j <= 8; j++) {
          const lx = (-4.4 + i * 1.1) * s;
          const lz = (-4.4 + j * 1.1) * s;
          maxGround = Math.max(maxGround, getH(c.x + lx * cosR + lz * sinR, c.z - lx * sinR + lz * cosR));
        }
      }
      const cy = Math.max(getH(c.x, c.z), maxGround - 0.02) + (c.lift ?? 0);
      const court = new THREE.Group();
      court.position.set(c.x, cy, c.z);
      court.rotation.y = c.rotY;

      // Deeply grounded bluestone courtyard patio (sunk 2.2m for West Campus hillside)
      const patio = new THREE.Mesh(new THREE.BoxGeometry(8.8 * s, 2.6, 8.8 * s), mat.bluestone);
      patio.position.y = -1.22;
      patio.receiveShadow = true;
      court.add(patio);

      // Overhanging chamfered limestone curb framing the patio & flush trim ring around the planter bed
      const rim = 4.25 * s;
      const rimLen = 8.92 * s;
      for (const side of [-1, 1]) {
        addShared(court, makeChamferCapGeo(rimLen, 0.17, 0.42 * s, 0.015), mat.limestone, 0, 0.003, side * rim, false, true);
        addShared(court, makeChamferCapGeo(0.42 * s, 0.17, rimLen - 0.84 * s, 0.015), mat.limestone, side * rim, 0.003, 0, false, true);
      }
      for (const [r0, r1, ringMat] of [[1.48, 1.56, mat.bronze], [1.56, 1.72, mat.limestone]]) {
        const ring = addShared(court, new THREE.RingGeometry(r0 * s, r1 * s, 32), ringMat, 0, 0.092, 0, false, true);
        ring.rotation.x = -Math.PI / 2;
      }

      // Low Indiana limestone courtyard seat walls along north & west edges
      const seatN = new THREE.Mesh(new THREE.BoxGeometry(7.2 * s, 0.56, 0.62), mat.limestone);
      seatN.position.set(0, 0.34, -3.9 * s);
      seatN.castShadow = true;
      seatN.receiveShadow = true;
      court.add(seatN);
      const seatW = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 6.4 * s), mat.limestone);
      seatW.position.set(-3.9 * s, 0.34, 0.2 * s);
      seatW.castShadow = true;
      seatW.receiveShadow = true;
      court.add(seatW);
      addShared(court, makeChamferCapGeo(7.2 * s + 0.12, 0.1, 0.74, 0.035), mat.limestone, 0, 0.64, -3.9 * s, false, true);
      addShared(court, makeChamferCapGeo(0.74, 0.1, 6.4 * s + 0.12, 0.035), mat.limestone, -3.9 * s, 0.64, 0.2 * s, false, true);

      // Central circular limestone planter bed with boxwood & specimen ornamental accent
      const bed = new THREE.Mesh(new THREE.CylinderGeometry(1.35 * s, 1.48 * s, 0.62, 12), mat.limestone);
      bed.position.set(0, 0.34, 0);
      bed.castShadow = true;
      bed.receiveShadow = true;
      court.add(bed);
      const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 * s, 1), mat.boxwood);
      shrub.scale.set(1.25, 0.72, 1.25);
      shrub.position.set(0, 0.88, 0);
      shrub.castShadow = true;
      court.add(shrub);

      // Two outdoor study/dining bistro tables with colored umbrellas
      for (const [tx0, tz0] of [[2.35, -1.85], [2.35, 2.05]]) {
        const tx = tx0 * s;
        const tz = tz0 * s;
        const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.08, 8), mat.darkMetal);
        tBase.position.set(tx, 0.12, tz);
        court.add(tBase);
        const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.07, 10), mat.wood);
        tTop.position.set(tx, 0.82, tz);
        tTop.castShadow = true;
        court.add(tTop);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.55, 6), mat.darkMetal);
        pole.position.set(tx, 1.4, tz);
        court.add(pole);
        const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.28, 0.5, 8), c.accent);
        canopy.position.set(tx, 2.74, tz);
        canopy.castShadow = true;
        court.add(canopy);

        for (const a of [0.5, 2.6, 4.7]) {
          const chair = new THREE.Group();
          chair.position.set(tx + Math.cos(a), 0, tz + Math.sin(a));
          chair.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));
          addShared(chair, chairSeatGeo, mat.darkMetal, 0, 0.54, 0);
          addShared(chair, chairBackGeo, mat.darkMetal, 0, 0.78, -0.2);
          for (const lx of [-0.18, 0.18]) {
            for (const lz of [-0.18, 0.18]) {
              addShared(chair, chairLegGeo, mat.darkMetal, lx, 0.31, lz, false, false);
            }
          }
          court.add(chair);
        }
      }

      // Fire-bowl circle in the south-west quadrant
      const bowlX = -2.0 * s;
      const bowlZ = 2.5 * s;
      addShared(court, fireBowlGeo, mat.charcoal, bowlX, 0.26, bowlZ);
      addShared(court, fireRingGeo, mat.limestone, bowlX, 0.44, bowlZ);
      addShared(court, emberGeo, mat.warmGlow, bowlX, 0.43, bowlZ, false, false);
      for (let i = 0; i < 5; i++) {
        const a = i * 2.4;
        const r = i === 0 ? 0 : 0.17;
        addShared(court, flameGeo, mat.warmGlow, bowlX + Math.cos(a) * r, 0.58, bowlZ + Math.sin(a) * r, false, false);
      }
      addShared(court, fireHaloGeo, mat.lampHalo, bowlX, 0.7, bowlZ, false, false);
      for (const [ax0, az0, chairMat] of [[-0.75, 2.9, c.accent], [-1.9, 3.8, mat.wood], [-2.95, 1.65, mat.wood]]) {
        const ax = ax0 * s;
        const az = az0 * s;
        addAdirondackChair(court, chairMat, ax, 0.08, az, Math.atan2(bowlX - ax, bowlZ - az));
      }

      // 4 slender dark-metal corner poles + overhead festoon string lights across the House courtyard (0 PointLights)
      const pOff = 3.85 * s;
      const hCorners = [[-pOff, -pOff], [pOff, -pOff], [-pOff, pOff], [pOff, pOff]];
      const hTops = [];
      for (const [px, pz] of hCorners) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 4.4, 7), mat.darkMetal);
        pole.position.set(px, 1.7, pz);
        pole.castShadow = true;
        court.add(pole);
        hTops.push([px, 3.85, pz]);
      }
      addFestoonSpans(court, [
        { a: hTops[0], b: hTops[1], sag: 0.55, bulbs: 6 },
        { a: hTops[2], b: hTops[3], sag: 0.55, bulbs: 6 },
        { a: hTops[0], b: hTops[3], sag: 0.72, bulbs: 6 },
        { a: hTops[1], b: hTops[2], sag: 0.72, bulbs: 6 },
      ], festoonBulbMatrices);

      group.add(court);

      // Grounded courtyard bench, specimen pine, warm globe lamppost & double-sided vertical House banner
      const [lampDx, lampDz] = c.lampOff ?? [4.8 * s, -4.4 * s];
      addCampusBench(group, c.x - 1.8 * s, c.z + 5.2 * s, Math.PI / 2, true);
      addCampusLamppost(group, c.x + lampDx, c.z + lampDz, 3.8, true);
      addVerticalPoleBanner(group, c.x + lampDx, c.z + lampDz, c.rotY, c.bannerLabel, c.bannerBg, '#FFFFFF', false, 3.8);
      addEvergreenPine(group, c.x - 5.6 * s, c.z - 5.4 * s, 10.5, 2.4);
    }
  }

  // =========================================================================
  // 5. HOT TRUCK LEGACY TRIBUTE (x = -310, z = 146, West Campus Open Plaza)
  //    Clear of Hans Bethe House, Bethe stoop/bike rack, and West Campus roadway!
  // =========================================================================
  {
    const hx = -310;
    const hz = 146;
    const hy = getH(hx, hz);
    const truck = new THREE.Group();
    truck.position.set(hx, hy, hz);
    truck.rotation.y = 0.25;

    // Grounded concrete pad so all 4 wheels sit flush with zero floating
    const pad = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.4, 5.2), mat.concrete);
    pad.position.y = -0.68;
    pad.receiveShadow = true;
    truck.add(pad);

    // Main stainless step-van body + front cab nose
    const body = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.65, 2.45), mat.steel);
    body.position.set(-0.6, 1.82, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    truck.add(body);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.1, 2.32), mat.steel);
    cab.position.set(2.85, 1.55, 0);
    cab.castShadow = true;
    truck.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 2.02), mat.glassDark);
    windshield.position.set(3.7, 1.98, 0);
    windshield.rotation.z = -0.18;
    truck.add(windshield);

    // Iconic Carnelian Red racing stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(7.35, 0.48, 2.52), mat.carnelian);
    stripe.position.set(0.08, 1.32, 0);
    truck.add(stripe);

    // Warm glowing serving window + propped-open Carnelian awning + stainless counter shelf
    const serveWin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 0.16), mat.warmGlow);
    serveWin.position.set(-0.5, 2.05, 1.2);
    truck.add(serveWin);

    const awning = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 1.05), mat.carnelian);
    awning.position.set(-0.5, 2.75, 1.68);
    awning.rotation.x = 0.36;
    truck.add(awning);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.1, 0.42), mat.steel);
    counter.position.set(-0.5, 1.48, 1.42);
    truck.add(counter);

    // Headlights (emissive warm)
    for (const lz of [-0.82, 0.82]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 8), mat.lampGlobe);
      hl.rotation.z = Math.PI / 2;
      hl.position.set(3.74, 1.05, lz);
      truck.add(hl);
    }

    // Rooftop illuminated marquee sign
    const signTex = getFittedSignTexture('HOT TRUCK · PMP · MBC', '#111111', '#EF3340', 512, 96);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.92, 0.28),
      new THREE.MeshStandardMaterial({ map: signTex, emissive: '#b31b1b', emissiveIntensity: 0.48 })
    );
    sign.position.set(-0.5, 3.62, 0);
    truck.add(sign);

    // Wheels with silver hubcaps
    for (const wx of [-2.3, 2.35]) {
      for (const wz of [-1.24, 1.24]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.34, 12), mat.charcoal);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.48, wz);
        truck.add(wheel);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 10), mat.steel);
        hub.rotation.x = Math.PI / 2;
        hub.position.set(wx, 0.48, wz);
        truck.add(hub);
      }
    }

    group.add(truck);
    addCampusBench(group, hx - 1.2, hz + 4.4, Math.PI / 2, true);
  }

  // =========================================================================
  // 6. CASCADILLA GORGE STONE ARCH FOOTBRIDGE & WATERFALL (x = -115, z = 550)
  //    Properly spans gorge rims with deep shale abutments & animated waterfall!
  // =========================================================================
  {
    const gx = -115;
    const gz = 550;
    const hNorth = getH(gx, gz - 16);
    const hSouth = getH(gx, gz + 16);
    const deckY = Math.max(hNorth, hSouth) - 0.5;
    const gorgeBottom = getH(gx, gz - 5);

    const gorge = new THREE.Group();
    gorge.position.set(gx, deckY, gz);

    // Bluestone roadway/footbridge deck spanning 34m across Cascadilla Gorge
    const deck = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.4, 34), mat.bluestone);
    deck.position.y = -0.2;
    deck.castShadow = true;
    deck.receiveShadow = true;
    gorge.add(deck);

    // Deep Ithaca shale abutments sunk 18m into both gorge walls (zero floating)
    for (const az of [-15.2, 15.2]) {
      const abut = new THREE.Mesh(new THREE.BoxGeometry(9.4, 22, 5.2), mat.shale);
      abut.position.set(0, -11.2, az);
      abut.castShadow = true;
      abut.receiveShadow = true;
      gorge.add(abut);

      // Stepped Llenroc stone gateway piers, weathered limestone coping & engraved bronze memorial plaques
      const dir = az > 0 ? 1 : -1;
      const cascPlaqueTex = makeWestBronzePlaqueTexture('CASCADILLA GORGE', 'STONE ARCH BRIDGE', 'EST. 1896');
      const cascPlaqueMat = cascPlaqueTex
        ? new THREE.MeshStandardMaterial({ map: cascPlaqueTex, roughness: 0.42, metalness: 0.58 })
        : mat.bronze;
      const cascPlaqueFaceGeo = new THREE.PlaneGeometry(0.56, 0.38);
      const cascCollarGeo = new THREE.BoxGeometry(0.14, 0.32, 0.10);
      for (const px of [-4.22, 4.22]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.55, 1.18), mat.llenroc);
        pier.position.set(px, 0.85, az + dir * 2.1);
        pier.castShadow = true;
        gorge.add(pier);
        const pCap = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.24, 1.38), mat.limestone);
        pCap.position.set(px, 2.22, az + dir * 2.1);
        gorge.add(pCap);
        const pCoping = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.08, 1.46), mat.medinaStone);
        pCoping.position.set(px, 2.38, az + dir * 2.1);
        gorge.add(pCoping);
        const signX = Math.sign(px);
        const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.44, 0.62), mat.bronze);
        plaqueFrame.position.set(px - signX * 0.61, 1.32, az + dir * 2.1);
        gorge.add(plaqueFrame);
        const plaqueFace = new THREE.Mesh(cascPlaqueFaceGeo, cascPlaqueMat);
        plaqueFace.position.set(px - signX * 0.642, 1.32, az + dir * 2.1);
        plaqueFace.rotation.y = signX > 0 ? -Math.PI / 2 : Math.PI / 2;
        gorge.add(plaqueFace);
        // Cast-iron newel end collar where parapet rails meet gateway pier
        const newelCollar = new THREE.Mesh(cascCollarGeo, mat.darkMetal);
        newelCollar.position.set(px, 1.98, az + dir * 2.1 - dir * 0.62);
        gorge.add(newelCollar);
      }
    }

    // Open hollow stone arch ribs spanning between gorge abutments (clear sightline through arch to waterfall)
    for (const ribX of [-3.4, 0, 3.4]) {
      const archRib = new THREE.Mesh(
        new THREE.TorusGeometry(11.6, 0.85, 8, 22, Math.PI),
        mat.llenroc
      );
      archRib.rotation.y = Math.PI / 2;
      archRib.position.set(ribX, -12.4, 0);
      archRib.castShadow = true;
      gorge.add(archRib);
    }

    // Spandrel stone haunch walls anchoring arch shoulders to the bridge deck
    for (const sz of [-12.2, 12.2]) {
      const haunch = new THREE.Mesh(new THREE.BoxGeometry(8.2, 5.6, 5.4), mat.llenroc);
      haunch.position.set(0, -3.5, sz);
      haunch.castShadow = true;
      gorge.add(haunch);
    }

    for (const rx of [-4.22, 4.22]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(11.8, 0.42, 8, 22, Math.PI),
        mat.limestone
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.set(rx, -12.4, 0);
      gorge.add(ring);

      // Projecting Indiana limestone arch keystone at the crown (z = 0, y = -0.6)
      const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.35, 1.05), mat.limestone);
      keystone.position.set(rx, -0.6, 0);
      keystone.castShadow = true;
      gorge.add(keystone);
      const keyCap = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.24, 1.24), mat.vermontMarble);
      keyCap.position.set(rx, 0.08, 0);
      gorge.add(keyCap);

      // Vertical spandrel pilasters above the haunches
      for (const pz of [-12.2, -7.2, 7.2, 12.2]) {
        const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.84, 4.2, 0.9), mat.limestone);
        pilaster.position.set(rx, -0.85, pz);
        pilaster.castShadow = true;
        gorge.add(pilaster);
      }

      // Llenroc stone parapet walls with Indiana limestone coping & anchored wrought-iron railing
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.15, 34.4), mat.llenroc);
      parapet.position.set(rx, 1.05, 0);
      parapet.castShadow = true;
      gorge.add(parapet);

      const coping = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.18, 34.8), mat.limestone);
      coping.position.set(rx, 1.68, 0);
      gorge.add(coping);

      // Recessed dark-stone drip molding course directly beneath limestone coping
      const dripMolding = new THREE.Mesh(new THREE.BoxGeometry(0.73, 0.055, 34.5), mat.shale);
      dripMolding.position.set(rx, 1.565, 0);
      gorge.add(dripMolding);

      const ironRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 34.4), mat.darkMetal);
      ironRail.position.set(rx, 2.08, 0);
      gorge.add(ironRail);

      const ironMidRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 34.4), mat.darkMetal);
      ironMidRail.position.set(rx, 1.93, 0);
      gorge.add(ironMidRail);
    }

    // Single InstancedMesh of 42 alternating radial Indiana limestone voussoir blocks along both outer arch rings
    {
      const voussoirCountPerSide = 21;
      const voussoirInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.56, 0.88, 0.56),
        mat.limestone,
        voussoirCountPerSide * 2
      );
      const vObj = new THREE.Object3D();
      let vIdx = 0;
      for (const rx of [-4.22, 4.22]) {
        for (let i = 0; i < voussoirCountPerSide; i++) {
          const t = i / (voussoirCountPerSide - 1);
          const theta = 0.18 + t * (Math.PI - 0.36);
          const vz = Math.cos(theta) * 11.8;
          const vy = -12.4 + Math.sin(theta) * 11.8;
          vObj.position.set(rx, vy, vz);
          vObj.rotation.set(theta - Math.PI / 2, 0, 0);
          const alt = i % 2 === 0 ? 1.12 : 0.92;
          vObj.scale.set(i % 2 === 0 ? 1.08 : 0.96, alt, 1.0);
          vObj.updateMatrix();
          voussoirInst.setMatrixAt(vIdx++, vObj.matrix);
        }
      }
      voussoirInst.instanceMatrix.needsUpdate = true;
      voussoirInst.castShadow = true;
      voussoirInst.receiveShadow = true;
      gorge.add(voussoirInst);
    }

    // Single InstancedMesh of vertical wrought-iron balusters + base shoes + ornamental scroll rings
    const cascBalusters = [];
    const cascScrolls = [];
    for (const rx of [-4.22, 4.22]) {
      for (let bz = -16.6; bz <= 16.61; bz += 0.95) {
        cascBalusters.push([rx, 1.92, bz]);
        if (bz + 0.95 <= 16.61) {
          cascScrolls.push([rx, 2.005, bz + 0.475]);
        }
      }
    }
    const cascBalInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.045, 0.34, 0.045),
      mat.darkMetal,
      cascBalusters.length
    );
    const cascShoeInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.10, 0.045, 0.10),
      mat.darkMetal,
      cascBalusters.length
    );
    const cMat4 = new THREE.Matrix4();
    for (let i = 0; i < cascBalusters.length; i++) {
      const [bx, by, bz] = cascBalusters[i];
      cMat4.makeTranslation(bx, by, bz);
      cascBalInst.setMatrixAt(i, cMat4);
      cMat4.makeTranslation(bx, 1.792, bz);
      cascShoeInst.setMatrixAt(i, cMat4);
    }
    cascBalInst.instanceMatrix.needsUpdate = true;
    cascShoeInst.instanceMatrix.needsUpdate = true;
    gorge.add(cascBalInst);
    gorge.add(cascShoeInst);

    const cascScrollGeo = new THREE.TorusGeometry(0.062, 0.014, 6, 12);
    cascScrollGeo.rotateY(Math.PI / 2);
    const cascScrollInst = new THREE.InstancedMesh(cascScrollGeo, mat.darkMetal, cascScrolls.length);
    for (let i = 0; i < cascScrolls.length; i++) {
      const [sx, sy, sz] = cascScrolls[i];
      cMat4.makeTranslation(sx, sy, sz);
      cascScrollInst.setMatrixAt(i, cMat4);
    }
    cascScrollInst.instanceMatrix.needsUpdate = true;
    gorge.add(cascScrollInst);

    // Two mid-span semi-octagonal limestone viewing alcoves (x = ±4.95, z = 0) overlooking Cascadilla Falls
    for (const sign of [-1, 1]) {
      const alcCorbel = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 0.85, 1.8, 8), mat.limestone);
      alcCorbel.position.set(sign * 4.65, -0.58, 0);
      alcCorbel.castShadow = true;
      gorge.add(alcCorbel);
      const alcDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.52, 0.42, 8), mat.bluestone);
      alcDeck.position.set(sign * 4.75, 0.32, 0);
      alcDeck.receiveShadow = true;
      gorge.add(alcDeck);
      const alcWall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.15, 2.5), mat.llenroc);
      alcWall.position.set(sign * 5.85, 1.05, 0);
      alcWall.castShadow = true;
      gorge.add(alcWall);
      const alcCap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.18, 2.75), mat.limestone);
      alcCap.position.set(sign * 5.85, 1.68, 0);
      gorge.add(alcCap);
      const alcRail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 2.55), mat.darkMetal);
      alcRail.position.set(sign * 5.85, 2.08, 0);
      gorge.add(alcRail);
      for (const rz of [-1.25, 1.25]) {
        const retWall = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.15, 0.55), mat.llenroc);
        retWall.position.set(sign * 5.05, 1.05, rz);
        gorge.add(retWall);
        const retCap = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 0.72), mat.limestone);
        retCap.position.set(sign * 5.05, 1.68, rz);
        gorge.add(retCap);
        const retRail = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.07, 0.07), mat.darkMetal);
        retRail.position.set(sign * 5.05, 2.08, rz);
        gorge.add(retRail);
      }
    }

    // Grounded north approach viaduct landing + deep shale pier + stepped gorge-trail stairway (replaces 75-deg cliff apron)
    {
      const landLen = 3.4;
      const landZ = -(17.0 + landLen / 2);
      const landDeck = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.45, landLen), mat.bluestone);
      landDeck.position.set(0, 0.275, landZ);
      landDeck.receiveShadow = true;
      gorge.add(landDeck);

      const pierBotLocal = Math.min(hNorth, gorgeBottom) - deckY - 3.0;
      const pierH = Math.max(8.0, 0.05 - pierBotLocal);
      const northPier = new THREE.Mesh(new THREE.BoxGeometry(8.8, pierH, landLen + 0.4), mat.shale);
      northPier.position.set(0, pierBotLocal + pierH / 2, landZ);
      northPier.castShadow = true;
      northPier.receiveShadow = true;
      gorge.add(northPier);

      // Continue Llenroc parapet & wrought-iron railing along both sides of the north landing
      for (const rx of [-4.22, 4.22]) {
        const lParapet = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.15, landLen), mat.llenroc);
        lParapet.position.set(rx, 1.05, landZ);
        gorge.add(lParapet);
        const lCoping = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.18, landLen + 0.12), mat.limestone);
        lCoping.position.set(rx, 1.68, landZ);
        gorge.add(lCoping);
        const lRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, landLen), mat.darkMetal);
        lRail.position.set(rx, 2.08, landZ);
        gorge.add(lRail);
      }

      // Stepped bluestone gorge-trail stairway descending cleanly from north landing toward the north rim
      const stairSteps = 16;
      const stepRun = 0.54;
      const stairStartZ = -(17.0 + landLen);
      const ySlopeFar = getH(gx, gz + stairStartZ - stairSteps * stepRun);
      const targetLocalY = Math.max(Math.min(hNorth, ySlopeFar) - deckY, -10.5);
      const totalDrop = Math.max(2.0, 0.5 - targetLocalY);
      const stepRise = totalDrop / stairSteps;
      const stairBotLocal = Math.min(hNorth, ySlopeFar) - deckY - 3.0;
      for (let s = 0; s < stairSteps; s++) {
        const sz = stairStartZ - (s + 0.5) * stepRun;
        const sTop = 0.5 - (s + 1) * stepRise;
        const sH = Math.max(1.2, sTop - stairBotLocal);
        const tread = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.18, stepRun + 0.05), mat.bluestone);
        tread.position.set(0, sTop - 0.09, sz);
        tread.receiveShadow = true;
        gorge.add(tread);
        const riserBase = new THREE.Mesh(new THREE.BoxGeometry(3.88, sH, stepRun + 0.02), mat.llenroc);
        riserBase.position.set(0, stairBotLocal + sH / 2, sz);
        gorge.add(riserBase);
      }
      // Wrought-iron handrails & posts flanking the north gorge-trail stairway
      const stairLen = stairSteps * stepRun;
      const stairDiag = Math.hypot(stairLen, totalDrop);
      const stairPitch = Math.atan2(totalDrop, stairLen);
      const stairMidZ = stairStartZ - stairLen / 2;
      const stairMidY = 0.5 - totalDrop / 2;
      for (const sx of [-1.92, 1.92]) {
        const hRail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, stairDiag), mat.darkMetal);
        hRail.position.set(sx, stairMidY + 1.05, stairMidZ);
        hRail.rotation.x = -stairPitch;
        gorge.add(hRail);
        const mRail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, stairDiag), mat.darkMetal);
        mRail.position.set(sx, stairMidY + 0.58, stairMidZ);
        mRail.rotation.x = -stairPitch;
        gorge.add(mRail);
        for (let p = 0; p <= stairSteps; p += 4) {
          const pz = stairStartZ - p * stepRun;
          const py = 0.5 - p * stepRise;
          const sPost = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.1, 0.06), mat.darkMetal);
          sPost.position.set(sx, py + 0.55, pz);
          gorge.add(sPost);
        }
      }
    }

    // Gently-graded south approach apron rising smoothly onto -26.75m south rim without diving underground
    {
      const apronLen = 4.6;
      const ySouthFar = getH(gx, gz + 17.0 + apronLen);
      const maxRise = apronLen * 0.24; // ~13.5 degrees max
      const deltaY = Math.max(-maxRise, Math.min(maxRise, ySouthFar - deckY));
      const rx = -Math.atan2(deltaY, apronLen);
      const az = 17.0 + apronLen / 2 - 0.1;
      const apron = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.45, apronLen + 0.3), mat.bluestone);
      apron.position.set(0, 0.28 + deltaY / 2, az);
      apron.rotation.x = rx;
      apron.receiveShadow = true;
      gorge.add(apron);
      const skirtBot = Math.min(0, deltaY) - 4.0;
      const skirtTop = Math.min(0.1, deltaY);
      const skirtH = Math.max(3.5, skirtTop - skirtBot);
      const apronSkirt = new THREE.Mesh(new THREE.BoxGeometry(8.6, skirtH, apronLen), mat.shale);
      apronSkirt.position.set(0, skirtBot + skirtH / 2, az);
      gorge.add(apronSkirt);
    }

    // Six historic Cornell bridge parapet globe lamps with cast-iron base/neck collars & conical caps (0 PointLights)
    for (const lz of [-11, 0, 11]) {
      for (const lx of [-4.22, 4.22]) {
        const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.22, 8), mat.darkMetal);
        baseCollar.position.set(lx, 1.77, lz);
        gorge.add(baseCollar);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 2.4, 7), mat.darkMetal);
        post.position.set(lx, 3.0, lz);
        gorge.add(post);
        const neckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.2, 8), mat.darkMetal);
        neckCollar.position.set(lx, 4.18, lz);
        gorge.add(neckCollar);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), mat.lampGlobe);
        globe.position.set(lx, 4.44, lz);
        gorge.add(globe);
        const globeHalo = new THREE.Mesh(new THREE.SphereGeometry(0.74, 8, 8), mat.lampHalo);
        globeHalo.position.set(lx, 4.44, lz);
        globeHalo.castShadow = false;
        globeHalo.receiveShadow = false;
        gorge.add(globeHalo);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.22, 8), mat.darkMetal);
        cap.position.set(lx, 4.72, lz);
        gorge.add(cap);
      }
    }

    // Multi-tiered Animated Cascadilla Gorge Waterfall & Plunge Pool below the bridge
    const fallsMat = new THREE.MeshStandardMaterial({
      color: '#bfe8ff',
      emissive: '#428ab8',
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    });
    const foamMat = new THREE.MeshStandardMaterial({
      color: '#f2fbff',
      emissive: '#89c9e8',
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.78,
    });
    const poolMat = new THREE.MeshStandardMaterial({
      color: '#256c85',
      roughness: 0.2,
      metalness: 0.25,
      transparent: true,
      opacity: 0.88,
    });

    // Ground plunge pool, waterfall sheet, mist & shale ledges directly to local waterfall DEM (~-55.53m, zero floating)
    const plungeDEM = Math.min(getH(gx - 12.5, gz - 4), getH(gx - 10.5, gz - 4));
    const fallBaseLocalY = plungeDEM - deckY;
    const fallMainH = Math.max(13.5, (gorgeBottom - plungeDEM) + 13.5);
    const fallsMain = new THREE.Mesh(new THREE.PlaneGeometry(8.5, fallMainH), fallsMat);
    fallsMain.position.set(-10.5, fallBaseLocalY + fallMainH * 0.5, -4);
    fallsMain.rotation.y = Math.PI / 2;
    gorge.add(fallsMain);

    const fallsTier = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 8.5), fallsMat);
    fallsTier.position.set(-14.2, fallBaseLocalY + 4.0, -3.5);
    fallsTier.rotation.y = Math.PI / 2;
    gorge.add(fallsTier);

    // 2.4m submerged Devonian shale stone basin skirt grounding the plunge pool solidly into the gorge floor
    const poolBasin = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.9, 2.4, 16), mat.shale);
    poolBasin.position.set(-12.5, fallBaseLocalY - 1.15, -4);
    poolBasin.receiveShadow = true;
    gorge.add(poolBasin);

    const pool = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 8.2, 0.5, 16), poolMat);
    pool.position.set(-12.5, fallBaseLocalY + 0.1, -4);
    gorge.add(pool);

    const foam = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.2, 0.35, 14), foamMat);
    foam.position.set(-11.8, fallBaseLocalY + 0.32, -4);
    gorge.add(foam);

    // Stepped dark Ithaca shale rock ledges flanking the Cascadilla waterfall chute (local x=-10.5..-14.5, z=-8..0)
    const shaleLedges = [
      [-10.8, 1.4, -7.2, 3.2, 2.8, 2.4],
      [-11.8, 4.4, -7.5, 2.8, 3.2, 2.2],
      [-12.8, 7.6, -7.2, 2.6, 3.4, 2.0],
      [-13.8, 10.2, -6.8, 2.4, 2.8, 1.8],
      [-10.6, 1.6, -0.6, 3.0, 3.0, 2.2],
      [-12.0, 4.8, -0.4, 2.8, 3.4, 2.0],
      [-13.5, 8.0, -0.7, 2.6, 3.2, 1.9],
      [-14.4, 2.2, -3.8, 2.2, 4.4, 3.6],
    ];
    for (const [lx, lyOff, lz, lw, lh, ld] of shaleLedges) {
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(lw, lh, ld), mat.shale);
      ledge.position.set(lx, fallBaseLocalY + lyOff, lz);
      ledge.castShadow = true;
      ledge.receiveShadow = true;
      gorge.add(ledge);
    }

    // 2 translucent rising mist-spray cones at the plunge pool base
    const mistMat1 = new THREE.MeshBasicMaterial({
      color: '#e8f6ff',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mistMat2 = new THREE.MeshBasicMaterial({
      color: '#dff2ff',
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mistCone1 = new THREE.Mesh(new THREE.ConeGeometry(3.2, 4.6, 12, 1, true), mistMat1);
    mistCone1.position.set(-11.4, fallBaseLocalY + 2.2, -4.1);
    mistCone1.rotation.x = Math.PI;
    gorge.add(mistCone1);
    const mistCone2 = new THREE.Mesh(new THREE.ConeGeometry(2.6, 3.8, 12, 1, true), mistMat2);
    mistCone2.position.set(-13.1, fallBaseLocalY + 1.8, -3.6);
    mistCone2.rotation.x = Math.PI;
    gorge.add(mistCone2);

    ctx.animatables.push({
      update(t) {
        fallsMat.opacity = 0.7 + Math.sin(t * 5.8) * 0.12;
        foamMat.opacity = 0.62 + Math.cos(t * 4.6) * 0.16;
        mistCone1.position.y = fallBaseLocalY + 2.2 + Math.sin(t * 1.4) * 0.35;
        mistCone1.scale.setScalar(0.95 + Math.sin(t * 1.8) * 0.08);
        mistMat1.opacity = 0.2 + Math.sin(t * 2.1) * 0.07;
        mistCone2.position.y = fallBaseLocalY + 1.8 + Math.cos(t * 1.6 + 1.1) * 0.3;
        mistCone2.scale.setScalar(0.94 + Math.cos(t * 1.5) * 0.09);
        mistMat2.opacity = 0.17 + Math.cos(t * 1.9) * 0.06;
      },
    });
    group.add(gorge);

    // Eastern Hemlock conifers framing Cascadilla Gorge rims
    for (const [hx2, hz2, hh] of [
      [-126, 534, 12.5],
      [-104, 535, 13.2],
      [-128, 566, 11.8],
      [-103, 568, 12.8],
    ]) {
      addEvergreenPine(group, hx2, hz2, hh, 2.7);
    }
    // North gorge overlook trailhead sign & cantilevered Llenroc-and-bluestone viewing terrace
    addCornellSign(group, gx + 7.2, gz - 19.2, 0.15, 'CASCADILLA GORGE · FOOTBRIDGE');
    {
      const ovX = gx - 7.8;
      const ovZ = gz - 19.5;
      // Sample all 4 corners + center DEM so deck top clears uphill terrain (+0.25m) & pier penetrates >=2.5m below west drop
      const ovDEM = sampleFootprintDEM(ovX, ovZ, 6.5, 4.4, 0);
      const ovDeckTopWorld = ovDEM.maxDEM + 0.25;
      const ovOriginY = ovDeckTopWorld - 0.2;
      const ovGroup = new THREE.Group();
      ovGroup.position.set(ovX, ovOriginY, ovZ);

      // Deep grounded Llenroc stone cantilever pier sunk to minCornerH - 2.5m (zero west drop-off overhang)
      const pierBotLocal = (ovDEM.minDEM - 2.5) - ovOriginY;
      const pierH = Math.max(4.2, -0.08 - pierBotLocal);
      const ovBase = new THREE.Mesh(new THREE.BoxGeometry(6.3, pierH, 4.2), mat.llenroc);
      ovBase.position.set(0, pierBotLocal + pierH / 2, 0);
      ovBase.castShadow = true;
      ovBase.receiveShadow = true;
      ovGroup.add(ovBase);
      const ovDeck = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.28, 4.4), mat.bluestone);
      ovDeck.position.set(0, 0.06, 0);
      ovDeck.receiveShadow = true;
      ovGroup.add(ovDeck);

      // Low Llenroc parapet & Indiana limestone coping along south, west, and east gorge edges
      const southParapet = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.56, 0.34), mat.llenroc);
      southParapet.position.set(0, 0.44, 2.03);
      southParapet.castShadow = true;
      ovGroup.add(southParapet);
      const southCoping = new THREE.Mesh(new THREE.BoxGeometry(6.62, 0.12, 0.44), mat.limestone);
      southCoping.position.set(0, 0.76, 2.03);
      ovGroup.add(southCoping);
      for (const side of [-1, 1]) {
        const sideParapet = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.56, 4.4), mat.llenroc);
        sideParapet.position.set(side * 3.08, 0.44, 0);
        sideParapet.castShadow = true;
        ovGroup.add(sideParapet);
        const sideCoping = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 4.52), mat.limestone);
        sideCoping.position.set(side * 3.08, 0.76, 0);
        ovGroup.add(sideCoping);
      }

      // Wrought-iron safety rail matching bridge balusters atop the parapet
      const railTopS = new THREE.Mesh(new THREE.BoxGeometry(6.24, 0.06, 0.06), mat.darkMetal);
      railTopS.position.set(0, 1.32, 2.03);
      ovGroup.add(railTopS);
      const railMidS = new THREE.Mesh(new THREE.BoxGeometry(6.24, 0.04, 0.04), mat.darkMetal);
      railMidS.position.set(0, 1.04, 2.03);
      ovGroup.add(railMidS);
      for (let bx = -2.85; bx <= 2.86; bx += 0.57) {
        const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 5), mat.darkMetal);
        bal.position.set(bx, 1.06, 2.03);
        ovGroup.add(bal);
      }
      for (const side of [-1, 1]) {
        const railTopSide = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 4.16), mat.darkMetal);
        railTopSide.position.set(side * 3.08, 1.32, 0);
        ovGroup.add(railTopSide);
        const railMidSide = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 4.16), mat.darkMetal);
        railMidSide.position.set(side * 3.08, 1.04, 0);
        ovGroup.add(railMidSide);
        for (let bz = -1.85; bz <= 1.86; bz += 0.62) {
          const bal = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 5), mat.darkMetal);
          bal.position.set(side * 3.08, 1.06, bz);
          ovGroup.add(bal);
        }
      }

      // Bronze-framed interpretive trailhead kiosk ('CASCADILLA GORGE TRAIL · 8 FALLS')
      const kPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.65, 8), mat.bronze);
      kPostL.position.set(1.45, 0.96, -1.05);
      kPostL.castShadow = true;
      ovGroup.add(kPostL);
      const kPostR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.65, 8), mat.bronze);
      kPostR.position.set(2.55, 0.96, -0.75);
      kPostR.castShadow = true;
      ovGroup.add(kPostR);
      const kioskPanel = new THREE.Group();
      kioskPanel.position.set(2.0, 1.48, -0.9);
      kioskPanel.rotation.y = -0.26;
      const kFrame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.84, 0.1), mat.bronze);
      kFrame.castShadow = true;
      kioskPanel.add(kFrame);
      const kRoof = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.1, 0.42), mat.slateRoof);
      kRoof.position.set(0, 0.48, 0);
      kioskPanel.add(kRoof);
      const trailTex = getFittedSignTexture('CASCADILLA GORGE TRAIL · 8 FALLS', '#262018', '#e8d4a2', 512, 128);
      const trailMat = new THREE.MeshStandardMaterial({
        map: trailTex,
        emissive: '#e8d4a2',
        emissiveMap: trailTex,
        emissiveIntensity: 0.22,
        roughness: 0.48,
        metalness: 0.22,
      });
      signMaterials.push(trailMat);
      const kFaceF = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.68), trailMat);
      kFaceF.position.z = 0.055;
      kioskPanel.add(kFaceF);
      const kFaceB = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.68), trailMat);
      kFaceB.position.z = -0.055;
      kFaceB.rotation.y = Math.PI;
      kioskPanel.add(kFaceB);
      ovGroup.add(kioskPanel);

      group.add(ovGroup);
      // Re-seat overlook bench cleanly atop the bluestone terrace deck (zero burial)
      addCampusBench(group, gx - 9.0, gz - 19.6, 0, false, ovDeckTopWorld);
    }
  }

  // =========================================================================
  // 7. COLLEGETOWN & COLLEGETOWN BAGELS (CTB) (x = -108, z = 663)
  //    Relocated cleanly out of Dryden Rd Garage onto open flat Collegetown lot
  //    beside Sheldon Court & Schwartz Center (zero building collisions!)
  // =========================================================================
  {
    const cx = -108;
    const cz = 663;
    const ctbStoreDEM = sampleFootprintDEM(cx, cz, 15.6, 12.8, 0);
    const ctbPatioDEM = sampleFootprintDEM(cx, cz - 9.8, 16.0, 7.2, 0);
    // Grade CTB patio top >= 0.12m above maxDEM across the 16m x 7.2m patio footprint (clearing uphill east burial)
    const cy = Math.max(getH(cx, cz), ctbPatioDEM.maxDEM + 0.12);
    const ctb = new THREE.Group();
    ctb.position.set(cx, cy, cz);

    // Deep grounded foundation plinth extending >= 0.55m below minDEM
    const ctbPlinthBot = Math.min(ctbStoreDEM.minDEM, ctbPatioDEM.minDEM) - 0.55;
    const ctbPlinthH = Math.max(2.4, (cy + 0.3) - ctbPlinthBot);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(15.6, ctbPlinthH, 12.8), mat.bluestone);
    plinth.position.y = 0.3 - ctbPlinthH * 0.5;
    plinth.receiveShadow = true;
    ctb.add(plinth);

    // Two-story Ithaca brick Collegetown storefront building
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(15.2, 9.6, 12.4), brickStoreMat);
    bldg.position.y = 5.1;
    bldg.castShadow = true;
    bldg.receiveShadow = true;
    ctb.add(bldg);

    // Moulded Indiana limestone parapet cornice & flat gravel roof cap
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(15.9, 0.55, 13.1), mat.limestone);
    cornice.position.y = 10.1;
    cornice.castShadow = true;
    ctb.add(cornice);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.28, 12.0), mat.charcoal);
    roof.position.y = 10.4;
    ctb.add(roof);

    // Ground-floor storefront on north face (z = -6.2, facing outdoor patio & Schwartz Plaza)
    // Recessed entry door with 2 granite steps + black metal handrails
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 0.45), mat.darkMetal);
    doorFrame.position.set(0, 1.9, -6.18);
    ctb.add(doorFrame);
    const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.75, 0.14), mat.warmGlow);
    doorGlass.position.set(0, 1.85, -6.08);
    ctb.add(doorGlass);

    for (let st = 0; st < 2; st++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 0.44), mat.limestone);
      step.position.set(0, 0.34 - st * 0.18, -6.62 - st * 0.44);
      ctb.add(step);
    }
    for (const rx of [-1.52, 1.52]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.05), mat.darkMetal);
      rail.position.set(rx, 1.02, -6.85);
      rail.rotation.x = -0.25;
      ctb.add(rail);
      // Grounded vertical handrail support posts anchored into granite steps & patio
      const upperPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.12, 6), mat.darkMetal);
      upperPost.position.set(rx, 0.56, -6.38);
      ctb.add(upperPost);
      const lowerPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.90, 6), mat.darkMetal);
      lowerPost.position.set(rx, 0.45, -7.32);
      ctb.add(lowerPost);
    }

    // Large warm-lit mullioned cafe display windows flanking the entrance
    for (const wx of [-4.4, 4.4]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.8, 0.28), mat.darkMetal);
      frame.position.set(wx, 2.05, -6.22);
      ctb.add(frame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.4, 0.12), mat.warmGlow);
      pane.position.set(wx, 2.05, -6.3);
      ctb.add(pane);
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.45, 0.16), mat.darkMetal);
      mullion.position.set(wx, 2.05, -6.32);
      ctb.add(mullion);
    }

    // Striped Carnelian-red & cream sloped storefront awning
    const awning = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.16, 2.1), stripedCarnelianAwning);
    awning.position.set(0, 3.85, -7.15);
    awning.rotation.x = 0.28;
    awning.castShadow = true;
    ctb.add(awning);

    const valance = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.36, 0.08), mat.darkMetal);
    valance.position.set(0, 3.42, -8.14);
    ctb.add(valance);
    // Cast-iron scroll support brackets under CTB's sloped storefront awning (z = -6.2..-7.9, y = 3.35..3.82)
    {
      const brPlateGeo = new THREE.BoxGeometry(0.11, 0.52, 0.06);
      const brArmGeo = new THREE.BoxGeometry(0.045, 0.045, 1.52);
      const brDiagGeo = new THREE.BoxGeometry(0.04, 0.04, 1.32);
      const brScrollGeo = new THREE.TorusGeometry(0.15, 0.022, 6, 12);
      for (const bx of [-6.8, -3.4, 0, 3.4, 6.8]) {
        const plate = new THREE.Mesh(brPlateGeo, mat.darkMetal);
        plate.position.set(bx, 3.56, -6.24);
        ctb.add(plate);
        const arm = new THREE.Mesh(brArmGeo, mat.darkMetal);
        arm.position.set(bx, 3.74, -7.02);
        ctb.add(arm);
        const diag = new THREE.Mesh(brDiagGeo, mat.darkMetal);
        diag.position.set(bx, 3.52, -6.86);
        diag.rotation.x = 0.28;
        ctb.add(diag);
        const scroll = new THREE.Mesh(brScrollGeo, mat.darkMetal);
        scroll.position.set(bx, 3.58, -6.68);
        scroll.rotation.y = Math.PI / 2;
        ctb.add(scroll);
      }
    }
    for (const sx of [-4.2, 0, 4.2]) {
      const ctbCanopySprite = new THREE.Sprite(warmGlowSpriteMat);
      ctbCanopySprite.position.set(sx, 3.35, -7.25);
      ctbCanopySprite.scale.set(1.35, 1.35, 1);
      ctb.add(ctbCanopySprite);
    }

    // Iconic illuminated CTB fascia sign above the awning
    const signTex = getFittedSignTexture('CTB · COLLEGETOWN BAGELS', '#0B0B0D', '#FFFFFF', 512, 96);
    const ctbSignMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: '#ef3340',
      emissiveIntensity: 0.42,
      roughness: 0.38,
    });
    signMaterials.push(ctbSignMat);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(13.6, 1.65, 0.35),
      ctbSignMat
    );
    sign.position.set(0, 5.15, -6.38);
    ctb.add(sign);

    // Bluestone-paved outdoor patio (north of storefront, z = -6.2..-13.4)
    // Walkable top sits at local y = 0 (ctbPatioDEM.maxDEM + 0.12m); retaining apron extends >= 0.55m below minDEM
    const ctbPatioH = Math.max(1.4, cy - (ctbPatioDEM.minDEM - 0.55));
    const patio = new THREE.Mesh(new THREE.BoxGeometry(16.0, ctbPatioH, 7.2), mat.bluestone);
    patio.position.set(0, -ctbPatioH * 0.5, -9.8);
    patio.receiveShadow = true;
    ctb.add(patio);

    // Open wrought-iron patio perimeter railings with corner newel posts, bronze finials, instanced pickets & scroll rings
    {
      const ctbPickets = [];
      const ctbRings = [];
      for (const px of [-7.8, 7.8]) {
        for (const [ry, rh] of [[0.90, 0.05], [0.72, 0.04], [0.12, 0.045]]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, rh, 6.8), mat.darkMetal);
          bar.position.set(px, ry, -9.8);
          ctb.add(bar);
        }
        for (const nz of [-6.4, -9.8, -13.2]) {
          const newel = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.96, 0.09), mat.darkMetal);
          newel.position.set(px, 0.48, nz);
          ctb.add(newel);
          const finial = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), mat.bronze);
          finial.position.set(px, 1.01, nz);
          ctb.add(finial);
        }
        for (let pi = 0; pi < 22; pi++) {
          const pz = -6.68 - (pi / 21) * 6.24;
          ctbPickets.push([px, 0.50, pz]);
          if (pi % 2 === 0) ctbRings.push([px, 0.81, pz]);
        }
        const planter = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 0.72), mat.sandstoneRed);
        planter.position.set(px - Math.sign(px) * 0.42, 0.31, -13.0);
        planter.castShadow = true;
        planter.receiveShadow = true;
        ctb.add(planter);
        const rim = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.8), mat.limestone);
        rim.position.set(px - Math.sign(px) * 0.42, 0.64, -13.0);
        ctb.add(rim);
        const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), mat.boxwood);
        shrub.position.set(px - Math.sign(px) * 0.42, 0.86, -13.0);
        shrub.castShadow = true;
        ctb.add(shrub);
      }
      const ctbPicketInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.026, 0.78, 0.026), mat.darkMetal, ctbPickets.length);
      const ctbRingInst = new THREE.InstancedMesh(new THREE.TorusGeometry(0.075, 0.015, 5, 10), mat.darkMetal, ctbRings.length);
      const cpDummy = new THREE.Object3D();
      for (let i = 0; i < ctbPickets.length; i++) {
        cpDummy.position.set(...ctbPickets[i]);
        cpDummy.rotation.set(0, 0, 0);
        cpDummy.updateMatrix();
        ctbPicketInst.setMatrixAt(i, cpDummy.matrix);
      }
      for (let i = 0; i < ctbRings.length; i++) {
        cpDummy.position.set(...ctbRings[i]);
        cpDummy.rotation.set(0, Math.PI / 2, 0);
        cpDummy.updateMatrix();
        ctbRingInst.setMatrixAt(i, cpDummy.matrix);
      }
      ctbPicketInst.instanceMatrix.needsUpdate = true;
      ctbRingInst.instanceMatrix.needsUpdate = true;
      ctb.add(ctbPicketInst);
      ctb.add(ctbRingInst);
    }

    // 4 Outdoor bistro tables with pedestals, 4-legged chairs & Cornell Red/Black octagonal patio umbrellas
    const ctbTableColGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.70, 6);
    const ctbChairLegGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.46, 5);
    for (let i = 0; i < 4; i++) {
      const ux = -5.4 + i * 3.6;
      const uz = -10.4;

      // Cafe table pedestal base, column & round top
      const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.08, 8), mat.darkMetal);
      tBase.position.set(ux, 0.06, uz);
      ctb.add(tBase);
      const tCol = new THREE.Mesh(ctbTableColGeo, mat.darkMetal);
      tCol.position.set(ux, 0.41, uz);
      ctb.add(tCol);
      const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.07, 12), mat.wood);
      tTop.position.set(ux, 0.78, uz);
      tTop.castShadow = true;
      ctb.add(tTop);
      // Grounded cafe bistro ceramic saucer, coffee mug & tabletop menu card on each CTB table
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.016, 8), mat.white);
      saucer.position.set(ux - 0.22, 0.823, uz - 0.14);
      ctb.add(saucer);
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.09, 8), mat.carnelian);
      mug.position.set(ux - 0.22, 0.875, uz - 0.14);
      ctb.add(mug);
      const menuStand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.04), mat.walnut);
      menuStand.position.set(ux + 0.24, 0.905, uz + 0.12);
      menuStand.rotation.y = 0.35;
      ctb.add(menuStand);
      // Tabletop napkin/condiment caddy & small ceramic pastry plate with bagel seated flush on tTop (y = 0.815)
      const caddy = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.10), mat.darkMetal);
      caddy.position.set(ux + 0.04, 0.865, uz - 0.26);
      ctb.add(caddy);
      const napkins = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.036), mat.white);
      napkins.position.set(ux + 0.04, 0.885, uz - 0.26);
      ctb.add(napkins);
      const shaker = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.07, 6), mat.bronze);
      shaker.position.set(ux + 0.13, 0.85, uz - 0.24);
      ctb.add(shaker);
      const pastryPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.085, 0.016, 10), mat.white);
      pastryPlate.position.set(ux + 0.18, 0.823, uz - 0.05);
      ctb.add(pastryPlate);
      const bagel = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.018, 6, 10), mat.sandstoneRed);
      bagel.rotation.x = Math.PI / 2;
      bagel.position.set(ux + 0.18, 0.842, uz - 0.05);
      ctb.add(bagel);

      // Two 4-legged bistro chairs flanking each table with diagonal wrought-iron leg cross-braces
      for (const chZ of [-0.95, 0.95]) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), mat.darkMetal);
        seat.position.set(ux, 0.46, uz + chZ);
        ctb.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.06), mat.darkMetal);
        back.position.set(ux, 0.68, uz + chZ + (chZ > 0 ? 0.2 : -0.2));
        ctb.add(back);
        for (const lx of [-0.18, 0.18]) {
          for (const lz of [-0.18, 0.18]) {
            const leg = new THREE.Mesh(ctbChairLegGeo, mat.darkMetal);
            leg.position.set(ux + lx, 0.23, uz + chZ + lz);
            ctb.add(leg);
          }
        }
        for (const diagRot of [Math.PI / 4, -Math.PI / 4]) {
          const xBrace = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.022, 0.022), mat.darkMetal);
          xBrace.position.set(ux, 0.16, uz + chZ);
          xBrace.rotation.y = diagRot;
          ctb.add(xBrace);
        }
      }

      // Patio umbrella
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.75, 6), mat.darkMetal);
      pole.position.set(ux, 1.4, uz);
      ctb.add(pole);
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(1.48, 0.62, 8),
        i % 2 === 0 ? mat.carnelian : mat.charcoal
      );
      canopy.position.set(ux, 2.86, uz);
      canopy.castShadow = true;
      ctb.add(canopy);
    }

    // 3 perimeter iron poles + overhead festoon string lights across CTB patio (0 PointLights)
    const ctbPoleXs = [-6.8, 0, 6.8];
    const ctbSpans = [];
    for (const px of ctbPoleXs) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 4.4, 7), mat.darkMetal);
      pole.position.set(px, 1.7, -13.1);
      pole.castShadow = true;
      ctb.add(pole);
      ctbSpans.push({ a: [px, 4.15, -6.3], b: [px, 3.85, -13.1], sag: 0.52, bulbs: 7 });
    }
    ctbSpans.push({ a: [-6.8, 3.85, -13.1], b: [0, 3.85, -13.1], sag: 0.42, bulbs: 6 });
    ctbSpans.push({ a: [0, 3.85, -13.1], b: [6.8, 3.85, -13.1], sag: 0.42, bulbs: 6 });
    // Twin corner dark-metal stanchions + awning-valance bistro festoon spans (headroom >= 2.9m, 0 PointLights)
    for (const sx of [-7.6, 7.6]) {
      const stanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.062, 3.6, 7), mat.darkMetal);
      stanchion.position.set(sx, 1.25, -13.1);
      stanchion.castShadow = true;
      ctb.add(stanchion);
      const sCap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), mat.gold);
      sCap.position.set(sx, 3.08, -13.1);
      ctb.add(sCap);
      ctbSpans.push({ a: [sx * 0.88, 3.42, -8.14], b: [sx, 3.05, -13.1], sag: 0.24, bulbs: 6 });
    }
    ctbSpans.push({ a: [-7.6, 3.05, -13.1], b: [7.6, 3.05, -13.1], sag: 0.30, bulbs: 10 });
    addFestoonSpans(ctb, ctbSpans, festoonBulbMatrices);

    // CTB sidewalk A-frame chalkboard menu near patio entry
    addAFrameMenu(ctb, -2.4, 0.02, -12.6, 0.2, ctbMenuChalkMat);

    group.add(ctb);

    // Collegetown streetscape around CTB patio: brick/stone planters, bike racks + parked bikes, globe lamps
    addStonePlanter(group, cx - 7.4, cz - 13.4, 0);
    addStonePlanter(group, cx + 7.4, cz - 13.4, 0);
    // 2 walnut-and-boxwood cafe planter dividers framing the CTB patio entrance (world x=-112.5 and x=-103.5, z=649.8)
    for (const dpx of [-112.5, -103.5]) {
      const dpz = 649.8;
      const dpy = getH(dpx, dpz);
      const divGroup = new THREE.Group();
      divGroup.position.set(dpx, dpy, dpz);
      const dBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.1, 0.62), mat.bluestone);
      dBase.position.y = -0.45;
      divGroup.add(dBase);
      const dBox = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.68, 0.56), mat.walnut);
      dBox.position.y = 0.42;
      dBox.castShadow = true;
      dBox.receiveShadow = true;
      divGroup.add(dBox);
      const dTrim = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.08, 0.62), mat.darkMetal);
      dTrim.position.y = 0.78;
      divGroup.add(dTrim);
      const dHedge = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.46, 0.44), mat.boxwood);
      dHedge.position.y = 0.98;
      dHedge.castShadow = true;
      divGroup.add(dHedge);
      group.add(divGroup);
    }
    // Bronze curb-nosing & 4 cast-iron bike-hitch bollards along CTB patio north entrance rim (z=649.2, clear of planters)
    {
      const rimZ = 649.2;
      const rimY = ctbPatioDEM.maxDEM + 0.12;
      const rimBaseH = rimY - (ctbPatioDEM.minDEM - 0.55);
      addShared(group, new THREE.BoxGeometry(15.6, rimBaseH, 0.24), mat.bluestone, cx, rimY - rimBaseH * 0.5, rimZ, false, true);
      addShared(group, new THREE.BoxGeometry(15.6, 0.032, 0.09), mat.bronze, cx, rimY + 0.016, rimZ - 0.08, false, true);
      const hitchPostGeo = new THREE.CylinderGeometry(0.055, 0.068, 0.88, 8);
      const hitchCollarGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.06, 8);
      const hitchRingGeo = new THREE.TorusGeometry(0.14, 0.022, 6, 14);
      const hitchFootGeo = new THREE.CylinderGeometry(0.13, 0.15, 0.65, 8);
      for (const hx of [-115.0, -110.2, -105.8, -101.0]) {
        const hDEM = sampleFootprintDEM(hx, rimZ, 0.35, 0.35, 0);
        const hy = Math.max(hDEM.maxDEM + 0.12, rimY);
        addShared(group, hitchFootGeo, mat.bluestone, hx, hy - 0.30, rimZ, false, true);
        addShared(group, hitchPostGeo, mat.darkMetal, hx, hy + 0.44, rimZ, true, true);
        addShared(group, hitchCollarGeo, mat.bronze, hx, hy + 0.84, rimZ, false, false);
        addShared(group, hitchRingGeo, mat.darkMetal, hx, hy + 0.66, rimZ, false, false);
      }
    }
    addBikeRack(group, cx + 9.8, cz - 8.5, Math.PI / 2, 4);
    addParkedBikes(group, cx + 9.8, cz - 8.5, Math.PI / 2, 4, 4);
    addCampusLamppost(group, cx - 8.4, cz - 13.8, 3.9, true);
    addCampusLamppost(group, cx + 8.4, cz - 13.8, 3.9, true);

    // Classic dark-iron & brass Collegetown four-sided clock/directory pillar kiosk at Dryden & College (x=-98.0, z=672.5)
    {
      const kx = -98.0;
      const kz = 672.5;
      const ky = getH(kx, kz);
      const kGroup = new THREE.Group();
      kGroup.position.set(kx, ky, kz);

      const kPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, 1.8, 8), mat.bluestone);
      kPlinth.position.y = -0.68;
      kPlinth.receiveShadow = true;
      kGroup.add(kPlinth);
      const kBaseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.42, 8), mat.darkMetal);
      kBaseCollar.position.y = 0.42;
      kBaseCollar.castShadow = true;
      kGroup.add(kBaseCollar);
      const kShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 2.55, 10), mat.darkMetal);
      kShaft.position.y = 1.85;
      kShaft.castShadow = true;
      kGroup.add(kShaft);
      for (const ry of [0.68, 1.32, 2.18, 2.95]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 6, 14), mat.gold);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = ry;
        kGroup.add(ring);
      }
      // Eye-level directory drum with 'COLLEGETOWN · EST. 1889' collar plaques
      const kDrum = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.62, 0.86), mat.darkMetal);
      kDrum.position.y = 1.75;
      kDrum.castShadow = true;
      kGroup.add(kDrum);
      const ctDirTex = getFittedSignTexture('COLLEGETOWN · EST. 1889', '#1b1e24', '#e8d4a2', 512, 96);
      const ctDirMat = new THREE.MeshStandardMaterial({
        map: ctDirTex,
        emissive: '#e8d4a2',
        emissiveMap: ctDirTex,
        emissiveIntensity: 0.28,
        roughness: 0.42,
        metalness: 0.25,
      });
      signMaterials.push(ctDirMat);
      for (const rotY of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const pWrap = new THREE.Group();
        pWrap.position.y = 1.75;
        pWrap.rotation.y = rotY;
        const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.44), ctDirMat);
        plaque.position.z = 0.44;
        pWrap.add(plaque);
        kGroup.add(pWrap);
      }
      // Four-sided backlit clock head & brass finial
      const kHead = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.78), mat.darkMetal);
      kHead.position.y = 3.42;
      kHead.castShadow = true;
      kGroup.add(kHead);
      for (const rotY of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        const dWrap = new THREE.Group();
        dWrap.position.y = 3.42;
        dWrap.rotation.y = rotY;
        const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 16), mat.gold);
        bezel.position.z = 0.4;
        dWrap.add(bezel);
        const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 16), mat.warmGlow);
        dial.rotation.x = Math.PI / 2;
        dial.position.z = 0.39;
        dWrap.add(dial);
        const handH = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.02), mat.darkMetal);
        handH.position.set(0.03, 0.05, 0.42);
        handH.rotation.z = -0.5;
        dWrap.add(handH);
        const handM = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.22, 0.02), mat.darkMetal);
        handM.position.set(-0.04, 0.06, 0.42);
        handM.rotation.z = 0.7;
        dWrap.add(handM);
        kGroup.add(dWrap);
      }
      const kCap = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.48, 4), mat.darkMetal);
      kCap.rotation.y = Math.PI / 4;
      kCap.position.y = 4.05;
      kGroup.add(kCap);
      const kFinial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), mat.gold);
      kFinial.position.y = 4.35;
      kGroup.add(kFinial);
      group.add(kGroup);

      // Grounded octagonal bluestone-and-walnut pocket gathering bench collar, 2 stone planter pedestals & bronze compass inlay
      const collarDEM = sampleFootprintDEM(kx, kz, 3.6, 3.6, 0);
      const collarTopY = collarDEM.maxDEM + 0.14;
      const collarFootY = collarDEM.minDEM - 0.58;
      const collarBaseH = collarTopY + 0.40 - collarFootY;
      const cCollar = new THREE.Group();
      cCollar.position.set(kx, 0, kz);
      const segBaseGeo = new THREE.BoxGeometry(1.16, collarBaseH, 0.54);
      const segCapGeo = new THREE.BoxGeometry(1.22, 0.06, 0.60);
      const segSlatGeo = new THREE.BoxGeometry(1.14, 0.04, 0.15);
      const segGlowGeo = new THREE.BoxGeometry(1.04, 0.026, 0.032);
      for (let si = 0; si < 8; si++) {
        const ang = (si * Math.PI) / 4;
        const sg = new THREE.Group();
        sg.rotation.y = ang;
        addShared(sg, segBaseGeo, mat.bluestone, 0, collarFootY + collarBaseH * 0.5, 1.48, true, true);
        addShared(sg, segCapGeo, mat.vermontMarble, 0, collarTopY + 0.43, 1.48, false, true);
        for (const zOff of [-0.17, 0, 0.17]) {
          addShared(sg, segSlatGeo, mat.walnut, 0, collarTopY + 0.48, 1.48 + zOff, true, true);
        }
        addShared(sg, segGlowGeo, mat.lampGlobe, 0, collarTopY + 0.37, 1.77, false, false);
        cCollar.add(sg);
      }
      group.add(cCollar);

      // 2 grounded stone planter pedestals flanking the clock kiosk
      const plCapGeo = new THREE.BoxGeometry(0.92, 0.09, 0.92);
      const plBushGeo = new THREE.DodecahedronGeometry(0.36, 1);
      for (const [px, pz] of [[-98.0, 669.6], [-98.0, 675.4]]) {
        const pDEM = sampleFootprintDEM(px, pz, 0.96, 0.96, 0);
        const pFootY = pDEM.minDEM - 0.58;
        const pTopY = pDEM.maxDEM + 0.14;
        const pH = pTopY + 0.72 - pFootY;
        const pg = new THREE.Group();
        pg.position.set(px, 0, pz);
        addShared(pg, new THREE.BoxGeometry(0.82, pH, 0.82), mat.bluestone, 0, pFootY + pH * 0.5, 0, true, true);
        addShared(pg, plCapGeo, mat.vermontMarble, 0, pTopY + 0.76, 0, false, true);
        addShared(pg, plBushGeo, mat.boxwood, 0, pTopY + 1.06, 0, true, true);
        group.add(pg);
      }

      // Bronze sidewalk compass inlay at (-102.5, 671.5)
      {
        const mx = -102.5;
        const mz = 671.5;
        const my = getH(mx, mz) + 0.06;
        const comp = new THREE.Group();
        comp.position.set(mx, my, mz);
        comp.rotation.set(
          Math.atan2(getH(mx, mz - 0.8) - getH(mx, mz + 0.8), 1.6),
          0,
          Math.atan2(getH(mx + 0.8, mz) - getH(mx - 0.8, mz), 1.6)
        );
        addShared(comp, new THREE.CylinderGeometry(1.06, 1.12, 0.05, 8), mat.bluestone, 0, -0.015, 0, false, true);
        addShared(comp, new THREE.CylinderGeometry(0.92, 0.95, 0.022, 8), mat.bronze, 0, 0.012, 0, false, true);
        addShared(comp, new THREE.CylinderGeometry(0.68, 0.68, 0.026, 20), mat.gold, 0, 0.015, 0, false, true);
        const cRayGeo = new THREE.BoxGeometry(1.36, 0.018, 0.065);
        for (let ri = 0; ri < 4; ri++) {
          const r = addShared(comp, cRayGeo, ri < 2 ? mat.darkMetal : mat.bronze, 0, 0.022, 0, false, true);
          r.rotation.y = (ri * Math.PI) / 4;
        }
        group.add(comp);
      }
    }

    // 3 overhead pedestrian catenary festoon spans across College Ave Cafe Row (z=644, 666, 678)
    // West anchor poles placed at x = -60.6 clear of the 8m College Ave roadway (west curb at -59.7)
    // Batched into the single existing festoonInst InstancedMesh (0 PointLights)
    {
      const cafeFestoonSpans = [];
      const westSideX = -60.6;
      for (const fz of [644, 666, 678]) {
        const yEast = getH(-48.6, fz);
        const yWest = getH(westSideX, fz);
        // Slim iron anchor poles where no lamppost stands
        const eastPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 4.4, 7), mat.darkMetal);
        eastPole.position.set(-48.6, yEast + 1.85, fz);
        eastPole.castShadow = true;
        group.add(eastPole);
        if (fz !== 678) {
          const westPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 4.4, 7), mat.darkMetal);
          westPole.position.set(westSideX, yWest + 1.85, fz);
          westPole.castShadow = true;
          group.add(westPole);
        }
        cafeFestoonSpans.push({
          a: [-48.6, yEast + 3.65, fz],
          b: [westSideX, yWest + 3.65, fz],
          sag: 0.72,
          bulbs: 9,
        });
      }
      addFestoonSpans(group, cafeFestoonSpans, festoonBulbMatrices);
    }

    // College Ave & Dryden Rd Collegetown sidewalk streetscape (verified clear of all footprints & roadway)
    addCornellSign(group, -106.0, 673.6, 0, 'COLLEGETOWN · DRYDEN & COLLEGE');
    addCampusBench(group, -95.2, 673.5, Math.PI / 2, true);
    addBikeRack(group, -100.8, 673.6, 0, 3);
    addCampusLamppost(group, -91.5, 673.8, 3.9, true);
    addCampusBench(group, -60.6, 648.0, 0, true);
    addCampusLamppost(group, -60.6, 654.5, 3.9, true);
    addCornellStreetBanner(group, -60.6, 654.5, 0, 'BIG RED · ITHACA');
    addCampusLamppost(group, -60.6, 632.0, 3.9, true);
    addCornellStreetBanner(group, -60.6, 632.0, 0, 'CORNELL · COLLEGETOWN');
    addCampusLamppost(group, -60.6, 678.0, 3.9, true);
    addCornellStreetBanner(group, -60.6, 678.0, 0, 'CORNELL · COLLEGETOWN');
    addBikeRack(group, -60.6, 681.5, Math.PI / 2, 3);
    addStonePlanter(group, -60.6, 675.2, 0);

    // 7b. College Avenue Storefronts & Sidewalk Cafes (z = 626..696, clear of 8m roadway x = -56..-53)
    const collegeAveCafes = [
      // East sidewalk (x = -47.6, facing west toward College Ave)
      { x: -47.6, z: 632.0, facing: -1, awningMat: stripedCarnelianAwning, label: 'COLLEGE AVE · CAFE ROW', kind: 'cafe', blade: 'CAFE' },
      { x: -47.6, z: 656.5, facing: -1, awningMat: stripedForestAwning, label: 'COLLEGETOWN · NOODLE & TEA', kind: 'noodle', blade: 'NOODLES' },
      { x: -47.6, z: 674.5, facing: -1, awningMat: stripedNavyAwning, label: 'ITHACA · BAKERY & COFFEE', kind: 'cafe', blade: 'BAKERY' },
      { x: -47.6, z: 691.5, facing: -1, awningMat: stripedCarnelianAwning, label: 'DRYDEN CORNER · BISTRO', kind: 'cafe', blade: 'BISTRO' },
      // West sidewalk (x = -60.6, facing east toward College Ave beside Sheldon Court)
      { x: -60.6, z: 641.5, facing: 1, awningMat: stripedForestAwning, label: 'SHELDON COURT · ESPRESSO', kind: 'cafe', blade: 'ESPRESSO' },
      { x: -60.6, z: 692.5, facing: 1, awningMat: stripedNavyAwning, label: 'COLLEGE AVE · BOOKS & CAFE', kind: 'books', blade: 'BOOKS' },
    ];

    // Shared geometries & double-sided awning material clones for section 7b
    const doubleSideAwningCache = new Map();
    const getDoubleSideAwningMat = (baseMat) => {
      let cloned = doubleSideAwningCache.get(baseMat);
      if (!cloned) {
        cloned = baseMat.clone();
        cloned.side = THREE.DoubleSide;
        doubleSideAwningCache.set(baseMat, cloned);
      }
      return cloned;
    };

    // Scalloped valance ShapeGeometry (6.4 wide x 0.34 high, 16 semicircular scallops, UVs normalised 0..1)
    const scallopShape = new THREE.Shape();
    const valW = 6.4;
    const valTop = 0.17;
    const scallopCount = 16;
    const scallopR = valW / (scallopCount * 2); // 0.2
    const scallopCy = valTop - 0.14; // +0.03, lowest point -0.17 -> total height 0.34
    scallopShape.moveTo(-valW * 0.5, valTop);
    scallopShape.lineTo(valW * 0.5, valTop);
    scallopShape.lineTo(valW * 0.5, scallopCy);
    for (let i = scallopCount - 1; i >= 0; i--) {
      const cxSc = -valW * 0.5 + (i + 0.5) * (scallopR * 2);
      scallopShape.absarc(cxSc, scallopCy, scallopR, 0, Math.PI, true);
    }
    scallopShape.closePath();
    const valanceGeo = new THREE.ShapeGeometry(scallopShape, 6);
    {
      const pos = valanceGeo.attributes.position;
      const uv = valanceGeo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, (pos.getX(i) + valW * 0.5) / valW, (pos.getY(i) + 0.17) / 0.34);
      }
      uv.needsUpdate = true;
    }

    // Triangular awning side cheek ShapeGeometry matching sloped canopy (z -0.79..0.99, y 2.81..3.29)
    const cheekShape = new THREE.Shape();
    cheekShape.moveTo(-0.79, 2.81);
    cheekShape.lineTo(0.99, 2.81);
    cheekShape.lineTo(-0.79, 3.29);
    cheekShape.closePath();
    const cheekGeo = new THREE.ShapeGeometry(cheekShape);
    {
      const pos = cheekGeo.attributes.position;
      const uv = cheekGeo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, (pos.getX(i) + 0.79) / 1.78, (pos.getY(i) - 2.81) / 0.48);
      }
      uv.needsUpdate = true;
    }

    const frontBarGeo = new THREE.BoxGeometry(6.44, 0.05, 0.05);
    const interiorPlaneGeo = new THREE.PlaneGeometry(5.2, 2.15);
    const gooseArmVertGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.14, 5);
    const gooseArmHorizGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.42, 5);
    const gooseShadeGeo = new THREE.ConeGeometry(0.16, 0.18, 8);
    const gooseBulbGeo = new THREE.SphereGeometry(0.07, 6, 6);
    const gooseHaloGeo = new THREE.SphereGeometry(0.32, 8, 6);
    const bladeBracketGeo = new THREE.BoxGeometry(0.55, 0.04, 0.04);
    const bladeSignGeo = new THREE.BoxGeometry(0.7, 0.7, 0.06);
    const winBoxGeo = new THREE.BoxGeometry(5.2, 0.24, 0.26);
    const winBoxFoliageGeo = new THREE.BoxGeometry(5.0, 0.14, 0.20);
    const spillPlaneGeo = new THREE.PlaneGeometry(6.8, 2.6);
    const cafeBloomInstances = [];
    const bloomPalette = [new THREE.Color('#B31B1B'), new THREE.Color('#f5f1e6'), new THREE.Color('#e8b838')];

    for (let cfIdx = 0; cfIdx < collegeAveCafes.length; cfIdx++) {
      const cf = collegeAveCafes[cfIdx];
      const cfy = getH(cf.x, cf.z);
      const stall = new THREE.Group();
      stall.position.set(cf.x, cfy, cf.z);
      stall.rotation.y = cf.facing > 0 ? Math.PI / 2 : -Math.PI / 2;

      // Grounded bluestone cafe sidewalk apron
      const pad = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.6, 2.8), mat.bluestone);
      pad.position.set(0, -0.76, 0);
      pad.receiveShadow = true;
      stall.add(pad);

      // Recessed framed storefront display window with illustrated lit interior
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.5, 0.22), mat.darkMetal);
      winFrame.position.set(0, 1.55, -1.15);
      stall.add(winFrame);
      const winGlass = new THREE.Mesh(interiorPlaneGeo, cafeInteriorMats[cf.kind]);
      winGlass.position.set(0, 1.55, -1.02);
      stall.add(winGlass);
      for (const mx of [-1.75, 0, 1.75]) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 0.16), mat.darkMetal);
        mullion.position.set(mx, 1.55, -1.06);
        stall.add(mullion);
      }

      // Sloped striped canvas storefront awning with scalloped valance, side cheeks & front bar
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.14, 1.85), cf.awningMat);
      canopy.position.set(0, 3.05, 0.1);
      canopy.rotation.x = 0.26;
      canopy.castShadow = true;
      stall.add(canopy);
      const dsAwningMat = getDoubleSideAwningMat(cf.awningMat);
      const valance = new THREE.Mesh(valanceGeo, dsAwningMat);
      valance.position.set(0, 2.66, 0.99);
      stall.add(valance);
      for (const sideX of [-3.19, 3.19]) {
        const cheek = new THREE.Mesh(cheekGeo, dsAwningMat);
        cheek.rotation.y = -Math.PI / 2;
        cheek.position.set(sideX, 0, 0);
        stall.add(cheek);
      }
      const frontBar = new THREE.Mesh(frontBarGeo, mat.darkMetal);
      frontBar.position.set(0, 2.82, 0.99);
      stall.add(frontBar);
      for (const px of [-2.95, 2.95]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.85, 6), mat.darkMetal);
        post.position.set(px, 1.42, 0.92);
        stall.add(post);
        // Cast-iron awning wall-escutcheon plate, bronze stud & diagonal stay rod
        const esc = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.06), mat.darkMetal);
        esc.position.set(px, 3.28, -0.78);
        stall.add(esc);
        const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 6), mat.bronze);
        stud.rotation.x = Math.PI / 2;
        stud.position.set(px, 3.28, -0.74);
        stall.add(stud);
        const stay = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.72, 5), mat.darkMetal);
        stay.rotation.x = Math.PI / 2 + 0.24;
        stay.position.set(px, 3.06, 0.08);
        stall.add(stay);
      }

      // Warm backlit storefront fascia signboard
      const fTex = getFittedSignTexture(cf.label, '#17191f', '#f6efe0', 512, 84);
      const fasciaMat = new THREE.MeshStandardMaterial({
        map: fTex,
        emissive: '#ffffff',
        emissiveMap: fTex,
        emissiveIntensity: 0.28,
        roughness: 0.42,
      });
      signMaterials.push(fasciaMat);
      const fascia = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 0.68, 0.16),
        fasciaMat
      );
      fascia.position.set(0, 3.62, -0.72);
      stall.add(fascia);

      // Three gooseneck fascia lamps mounted flush onto the fascia (y = 3.62 ± 0.34, shared geometries, 0 lights)
      for (const lx of [-1.8, 0, 1.8]) {
        const wallPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.05), mat.darkMetal);
        wallPlate.position.set(lx, 3.89, -0.70);
        stall.add(wallPlate);
        const hArm = new THREE.Mesh(gooseArmHorizGeo, mat.darkMetal);
        hArm.rotation.x = Math.PI / 2;
        hArm.position.set(lx, 3.89, -0.58);
        stall.add(hArm);
        const vArm = new THREE.Mesh(gooseArmVertGeo, mat.darkMetal);
        vArm.position.set(lx, 3.83, -0.38);
        stall.add(vArm);
        const shade = new THREE.Mesh(gooseShadeGeo, mat.darkMetal);
        shade.position.set(lx, 3.77, -0.38);
        stall.add(shade);
        const bulb = new THREE.Mesh(gooseBulbGeo, mat.lampGlobe);
        bulb.position.set(lx, 3.67, -0.38);
        stall.add(bulb);
        const halo = new THREE.Mesh(gooseHaloGeo, mat.lampHalo);
        halo.position.set(lx, 3.67, -0.38);
        halo.castShadow = false;
        halo.receiveShadow = false;
        stall.add(halo);
        if (lx === 0) {
          const fasciaSprite = new THREE.Sprite(warmGlowSpriteMat);
          fasciaSprite.position.set(0, 3.65, -0.38);
          fasciaSprite.scale.set(1.35, 1.35, 1);
          stall.add(fasciaSprite);
        }
      }

      // Double-sided projecting blade sign facing +/-x along sidewalk (underside at y = 2.2 m)
      const bladeBracket = new THREE.Mesh(bladeBracketGeo, mat.darkMetal);
      bladeBracket.position.set(-3.22, 2.93, 0.55);
      stall.add(bladeBracket);
      const bladeTex = getFittedSignTexture(cf.blade, '#17191f', '#f6efe0', 256, 256);
      const bladeMat = new THREE.MeshStandardMaterial({
        map: bladeTex,
        emissive: '#ffffff',
        emissiveMap: bladeTex,
        emissiveIntensity: 0.28,
        roughness: 0.42,
      });
      signMaterials.push(bladeMat);
      const bladeSign = new THREE.Mesh(bladeSignGeo, bladeMat);
      bladeSign.rotation.y = Math.PI / 2;
      bladeSign.position.set(-3.4, 2.55, 0.55);
      stall.add(bladeSign);

      // Walnut window-sill flower box with cast-iron support brackets, boxwood sprigs & blooms
      const winBox = new THREE.Mesh(winBoxGeo, mat.walnut);
      winBox.position.set(0, 0.42, -0.92);
      stall.add(winBox);
      for (const brX of [-1.9, 0, 1.9]) {
        const sBr = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.24), mat.darkMetal);
        sBr.position.set(brX, 0.24, -0.94);
        stall.add(sBr);
      }
      const winFoliage = new THREE.Mesh(winBoxFoliageGeo, mat.boxwood);
      winFoliage.position.set(0, 0.56, -0.92);
      stall.add(winFoliage);
      for (const spX of [-2.0, -1.0, 0, 1.0, 2.0]) {
        const sprig = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), mat.boxwood);
        sprig.position.set(spX, 0.62, -0.90);
        stall.add(sprig);
      }
      stall.updateMatrixWorld(true);
      // Grounded bluestone-plinth sidewalk chalkboard menu stand clear of sidewalk pedestrian centerline
      {
        const sbWorld = new THREE.Vector3(3.15, 0, 0.28).applyMatrix4(stall.matrixWorld);
        const sbLocalY = getH(sbWorld.x, sbWorld.z) - cfy;
        const sbPlinthH = 0.52;
        const sbPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, sbPlinthH, 0.42), mat.bluestone);
        sbPlinth.position.set(3.15, sbLocalY + 0.17 - sbPlinthH * 0.5, 0.28);
        sbPlinth.receiveShadow = true;
        stall.add(sbPlinth);
        const sbFrame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.88, 0.06), mat.walnut);
        sbFrame.position.set(3.15, sbLocalY + 0.61, 0.28);
        sbFrame.rotation.y = -0.22;
        stall.add(sbFrame);
        const sbBoard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.74, 0.075), mat.charcoal);
        sbBoard.position.set(3.15, sbLocalY + 0.61, 0.28);
        sbBoard.rotation.y = -0.22;
        stall.add(sbBoard);
      }
      for (let b = 0; b < 14; b++) {
        const bx = -2.3 + (b / 13) * 4.6;
        const bz = -0.92 + ((b % 3) - 1) * 0.055;
        const by = 0.64 + ((b * 7) % 3) * 0.02;
        const localPos = new THREE.Vector3(bx, by, bz).applyMatrix4(stall.matrixWorld);
        const m4 = new THREE.Matrix4().makeTranslation(localPos.x, localPos.y, localPos.z);
        cafeBloomInstances.push({
          matrix: m4,
          color: bloomPalette[(cfIdx * 5 + b) % bloomPalette.length],
        });
      }

      // Warm additive pavement glow spill on the sidewalk apron
      const spill = new THREE.Mesh(spillPlaneGeo, storefrontSpillMat);
      spill.rotation.x = -Math.PI / 2;
      spill.position.set(0, 0.07, 0.05);
      spill.castShadow = false;
      spill.receiveShadow = false;
      stall.add(spill);

      // Two sidewalk bistro tables with pedestals, 4-legged chairs + backrests, mugs & napkin holder under the awning
      const cafeColGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.70, 6);
      const cafeLegGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.44, 5);
      const cafeBackGeo = new THREE.BoxGeometry(0.05, 0.40, 0.40);
      for (const tx of [-1.65, 1.65]) {
        const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.07, 8), mat.darkMetal);
        tBase.position.set(tx, 0.06, 0.15);
        stall.add(tBase);
        const tCol = new THREE.Mesh(cafeColGeo, mat.darkMetal);
        tCol.position.set(tx, 0.41, 0.15);
        stall.add(tCol);
        const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.06, 10), mat.wood);
        tTop.position.set(tx, 0.76, 0.15);
        tTop.castShadow = true;
        stall.add(tTop);
        // Tabletop mugs & napkin dispenser
        const mug1 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.09, 6), mat.white);
        mug1.position.set(tx - 0.18, 0.835, 0.22);
        stall.add(mug1);
        const mug2 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.09, 6), mat.carnelian);
        mug2.position.set(tx + 0.16, 0.835, 0.08);
        stall.add(mug2);
        const napkin = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.06), mat.darkMetal);
        napkin.position.set(tx, 0.835, 0.15);
        stall.add(napkin);
        for (const cxOff of [-0.72, 0.72]) {
          const seat = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.4), mat.darkMetal);
          seat.position.set(tx + cxOff, 0.44, 0.15);
          stall.add(seat);
          const back = new THREE.Mesh(cafeBackGeo, mat.darkMetal);
          back.position.set(tx + cxOff + (cxOff > 0 ? 0.18 : -0.18), 0.65, 0.15);
          stall.add(back);
          for (const lx of [-0.16, 0.16]) {
            for (const lz of [-0.16, 0.16]) {
              const leg = new THREE.Mesh(cafeLegGeo, mat.darkMetal);
              leg.position.set(tx + cxOff + lx, 0.22, 0.15 + lz);
              stall.add(leg);
            }
          }
        }
      }

      // Sidewalk wooden A-frame chalkboard menu stand
      addAFrameMenu(stall, -3.25, 0.02, 0.78, 0.22, cafeMenuChalkMat);

      group.add(stall);
      addStonePlanter(group, cf.x + cf.facing * 0.6, cf.z + 4.1, 0);
    }
    if (cafeBloomInstances.length > 0) {
      const bloomMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78 });
      const bloomInst = new THREE.InstancedMesh(
        new THREE.IcosahedronGeometry(0.09, 0),
        bloomMat,
        cafeBloomInstances.length
      );
      cafeBloomInstances.forEach((b, idx) => {
        bloomInst.setMatrixAt(idx, b.matrix);
        bloomInst.setColorAt(idx, b.color);
      });
      bloomInst.instanceMatrix.needsUpdate = true;
      if (bloomInst.instanceColor) bloomInst.instanceColor.needsUpdate = true;
      group.add(bloomInst);
    }
    addCampusLamppost(group, -48.6, 644.0, 3.9, true);
    addCornellStreetBanner(group, -48.6, 644.0, 0, 'CORNELL · COLLEGETOWN');
    addCampusLamppost(group, -48.6, 666.0, 3.9, true);
    addCornellStreetBanner(group, -48.6, 666.0, 0, 'BIG RED · ITHACA');
    addCampusLamppost(group, -48.6, 684.0, 3.9, true);
    addCornellStreetBanner(group, -48.6, 684.0, 0, 'CORNELL · COLLEGETOWN');

    // Wrought-iron tree-pit grates & cast-iron hanging flower baskets on the 3 College Ave lampposts
    {
      const grateFrameGeo = new THREE.BoxGeometry(1.18, 0.05, 1.18);
      const grateBarGeo = new THREE.BoxGeometry(1.10, 0.055, 0.05);
      const armGeo = new THREE.BoxGeometry(0.56, 0.045, 0.045);
      const basketGeo = new THREE.CylinderGeometry(0.24, 0.14, 0.24, 10);
      const foliageGeo = new THREE.DodecahedronGeometry(0.26, 0);
      const bloomGeo = new THREE.DodecahedronGeometry(0.08, 0);
      for (const lz of [644.0, 666.0, 684.0]) {
        const ly = getH(-48.6, lz);
        const grate = new THREE.Group();
        grate.position.set(-48.6, ly + 0.05, lz);
        grate.add(new THREE.Mesh(grateFrameGeo, mat.charcoal));
        for (const bz of [-0.42, -0.22, 0.22, 0.42]) {
          const bar = new THREE.Mesh(grateBarGeo, mat.darkMetal);
          bar.position.z = bz;
          grate.add(bar);
        }
        group.add(grate);
        // Hanging flower basket on west-facing bracket arm at y = 2.95
        const arm = new THREE.Mesh(armGeo, mat.darkMetal);
        arm.position.set(-48.6 - 0.30, ly + 2.98, lz);
        group.add(arm);
        const basket = new THREE.Mesh(basketGeo, mat.darkMetal);
        basket.position.set(-48.6 - 0.52, ly + 2.74, lz);
        group.add(basket);
        const bush = new THREE.Mesh(foliageGeo, mat.boxwood);
        bush.position.set(-48.6 - 0.52, ly + 2.92, lz);
        group.add(bush);
        for (const [ox, oz] of [[-0.12, 0.08], [0.10, -0.09], [0, 0.14]]) {
          const fl = new THREE.Mesh(bloomGeo, mat.carnelian);
          fl.position.set(-48.6 - 0.52 + ox, ly + 3.04, lz + oz);
          group.add(fl);
        }
      }
    }
    // Weathered-bronze Collegetown historic district lectern plaque on sunk bluestone plinth near (-99.2, 650.5)
    {
      const lx = -99.2;
      const lz = 650.5;
      const ly = getH(lx, lz);
      const lect = new THREE.Group();
      lect.position.set(lx, ly, lz);
      lect.rotation.y = Math.PI * 0.15;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.72, 0.62), mat.bluestone);
      plinth.position.y = -0.22;
      plinth.receiveShadow = true;
      lect.add(plinth);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.96, 8), mat.darkMetal);
      post.position.y = 0.62;
      lect.add(post);
      const hdTex = getFittedSignTexture('COLLEGETOWN · HISTORIC DISTRICT', '#2c2216', '#ebd39d', 512, 160);
      const hdMat = new THREE.MeshStandardMaterial({
        map: hdTex,
        emissive: '#ebd39d',
        emissiveMap: hdTex,
        emissiveIntensity: 0.24,
        roughness: 0.38,
        metalness: 0.32,
      });
      signMaterials.push(hdMat);
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.44, 0.06), mat.bronze);
      board.position.set(0, 1.12, 0);
      board.rotation.x = -0.56;
      lect.add(board);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.36), hdMat);
      face.position.set(0, 1.145, 0.036);
      face.rotation.x = -0.56;
      lect.add(face);
      group.add(lect);
    }

    anchors.collegetown = new THREE.Vector3(cx, cy + 1.5, cz - 10);
  }

  // =========================================================================
  // 8. MYRON TAYLOR HALL (CORNELL LAW SCHOOL) — GOTHIC BELL TOWER,
  //    CRENELLATED PURCELL COURTYARD & HUGHES HALL ENTRANCE
  // =========================================================================
  {
    const mtCorners = [
      [-69.2, 426.0], [-66.4, 450.2], [-70.4, 491.3],
      [-123.0, 493.6], [-127.7, 445.5], [-99.0, 450.3],
    ];
    let mtMaxH = -Infinity;
    for (const [px, pz] of mtCorners) mtMaxH = Math.max(mtMaxH, getH(px, pz));
    const mtEaveY = mtMaxH + 4 * 3.65; // matches campusBuilder 4-story Myron Taylor Hall

    // 8a. Iconic Collegiate Gothic Bell Tower ("Peace Tower") rising above Myron Taylor Hall
    const tx = -98.5;
    const tz = 466.5;
    const towerBaseY = mtMaxH - 2.0;
    const towerH = (mtEaveY - towerBaseY) + 18.5; // rises ~18.5m above eave (~33m total)
    const bellTower = new THREE.Group();
    bellTower.position.set(tx, towerBaseY, tz);

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(10.0, towerH, 10.0), gothicFacadeMat);
    shaft.position.y = towerH * 0.5;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    bellTower.add(shaft);

    // Four stepped Collegiate Gothic corner buttresses with Indiana limestone weatherings
    for (const bx of [-5.05, 5.05]) {
      for (const bz of [-5.05, 5.05]) {
        const butt = new THREE.Mesh(new THREE.BoxGeometry(1.45, towerH - 1.2, 1.45), mat.llenroc);
        butt.position.set(bx, (towerH - 1.2) * 0.5, bz);
        butt.castShadow = true;
        bellTower.add(butt);

        for (const wy of [towerH - 12.5, towerH - 6.5, towerH - 1.2]) {
          const wCap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.34, 1.7), mat.limestone);
          wCap.position.set(bx, wy, bz);
          bellTower.add(wCap);
        }

        // Tall Gothic corner pinnacle spire + bronze finial
        const pin = new THREE.Mesh(new THREE.ConeGeometry(0.72, 3.8, 4), mat.limestone);
        pin.rotation.y = Math.PI / 4;
        pin.position.set(bx, towerH + 2.8, bz);
        pin.castShadow = true;
        bellTower.add(pin);

        const fin = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), mat.bronze);
        fin.position.set(bx, towerH + 4.85, bz);
        bellTower.add(fin);
      }
    }

    // Horizontal Indiana limestone stringcourses & belfry cornice
    for (const sy of [towerH - 12.2, towerH - 6.2, towerH - 0.15]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.44, 10.7), mat.limestone);
      band.position.y = sy;
      bellTower.add(band);
    }

    // Paired pointed-arch Gothic belfry lancet openings on all 4 faces (strictly arch-clipped, zero square cutouts)
    const belfryY = towerH - 3.5;
    for (let side = 0; side < 4; side++) {
      const face = new THREE.Group();
      face.rotation.y = (side * Math.PI) / 2;
      for (const lx of [-1.9, 1.9]) {
        const belfryWin = addClippedArchedWindow(face, {
          x: lx, y: belfryY, z: 5.04,
          w: 1.56, h: 4.55, depth: 0.28, framePad: 0.26,
          style: 'gothic_pointed',
          frameMat: mat.limestone,
          glassMat: mat.charcoal,
          mullionMat: mat.limestone,
          transoms: 4,
          hasCenterMullion: true,
        });
        // Subtle strictly pointed-arch clipped warm upper tracery glow inside the arch apex (behind stone mullion)
        const apexGlassGeo = new THREE.ShapeGeometry(makeArchShape(1.26, 1.55, 'gothic_pointed'), 12);
        const apexGlass = new THREE.Mesh(apexGlassGeo, mat.warmGlow);
        apexGlass.position.set(0, 1.38, 0.162);
        belfryWin.add(apexGlass);
      }
      bellTower.add(face);
    }

    // Crenellated Gothic parapet battlements + recessed slate pyramidal cap
    for (let side = 0; side < 4; side++) {
      const batt = new THREE.Group();
      batt.rotation.y = (side * Math.PI) / 2;
      for (let mx = -3.4; mx <= 3.5; mx += 1.7) {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.55, 0.72), mat.llenroc);
        merlon.position.set(mx, towerH + 0.8, 4.72);
        batt.add(merlon);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 0.86), mat.limestone);
        cap.position.set(mx, towerH + 1.65, 4.72);
        batt.add(cap);
      }
      bellTower.add(batt);
    }
    const roofCap = new THREE.Mesh(new THREE.ConeGeometry(6.2, 4.2, 4), mat.slateRoof);
    roofCap.rotation.y = Math.PI / 4;
    roofCap.position.y = towerH + 2.1;
    bellTower.add(roofCap);

    group.add(bellTower);

    // 8b. Crenellated Law School Courtyard & Gothic Entry Archway (x = -112, z = 499, 22m x 9.6m)
    const cyX = -112;
    const cyZ = 499;
    const cyDEM = sampleFootprintDEM(cyX, cyZ, 22.0, 9.6, 0);
    // Raise bluestone terrace top >= 0.14m above maxDEM (-17.79m) and embed plinth >= 0.55m below minDEM (-21.20m)
    const cyY = cyDEM.maxDEM + 0.14;
    const cyTerraceH = cyY - (cyDEM.minDEM - 0.55);
    const courtyard = new THREE.Group();
    courtyard.position.set(cyX, cyY, cyZ);

    // Grounded bluestone terrace pad (top flush at local y = 0)
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(22.0, cyTerraceH, 9.6), mat.bluestone);
    terrace.position.y = -cyTerraceH * 0.5;
    terrace.receiveShadow = true;
    courtyard.add(terrace);

    const merlonCapGeo = makeChamferCapGeo(1.24, 0.18, 0.82, 0.08);
    const pierStepGeos = [makeChamferCapGeo(1.2, 0.3, 1.2, 0.1), makeChamferCapGeo(0.84, 0.28, 0.84, 0.1)];
    const pierSpireGeo = new THREE.ConeGeometry(0.44, 0.95, 4);
    pierSpireGeo.rotateY(Math.PI / 4);
    const pierOrbGeo = new THREE.SphereGeometry(0.11, 8, 6);
    // Low crenellated Llenroc courtyard wall along south rim flanking central Gothic gateway
    for (const wx of [-6.8, 6.8]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.45, 0.72), mat.llenroc);
      wall.position.set(wx, 0.72, 4.35);
      wall.castShadow = true;
      courtyard.add(wall);
      const cope = new THREE.Mesh(new THREE.BoxGeometry(7.85, 0.2, 0.88), mat.limestone);
      cope.position.set(wx, 1.52, 4.35);
      courtyard.add(cope);
      for (const mx of [-2.4, 0, 2.4]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.68), mat.llenroc);
        m.position.set(wx + mx, 1.85, 4.35);
        courtyard.add(m);
        addShared(courtyard, merlonCapGeo, mat.limestone, wx + mx, 2.19, 4.35, false, true);
      }
    }

    // Central Gothic limestone courtyard entry piers, arch ring & hanging lantern
    for (const px of [-2.55, 2.55]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.3, 4.2, 1.3), mat.llenroc);
      pier.position.set(px, 2.1, 4.35);
      pier.castShadow = true;
      courtyard.add(pier);
      const pCap = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.26, 1.52), mat.limestone);
      pCap.position.set(px, 4.32, 4.35);
      courtyard.add(pCap);
      addShared(courtyard, pierStepGeos[0], mat.limestone, px, 4.59, 4.35, true, true);
      addShared(courtyard, pierStepGeos[1], mat.limestone, px, 4.86, 4.35, true, true);
      addShared(courtyard, pierSpireGeo, mat.limestone, px, 5.46, 4.35, true, true);
      addShared(courtyard, pierOrbGeo, mat.limestone, px, 5.95, 4.35, false, true);
    }
    const archRing = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.24, 8, 16, Math.PI), mat.limestone);
    archRing.position.set(0, 3.35, 4.35);
    courtyard.add(archRing);
    // Carved limestone hood-mould dripstones with corbel stops & crown keystone over Gothic courtyard portal
    for (const hz of [4.94, 3.76]) {
      const hood = new THREE.Mesh(new THREE.TorusGeometry(2.34, 0.09, 6, 20, Math.PI), mat.limestone);
      hood.position.set(0, 3.35, hz);
      courtyard.add(hood);
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.58, 0.22), mat.limestone);
      key.position.set(0, 5.56, hz + Math.sign(hz - 4.35) * 0.04);
      courtyard.add(key);
      for (const cSide of [-1, 1]) {
        const stop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.30, 0.26), mat.limestone);
        stop.position.set(cSide * 2.38, 3.24, hz);
        courtyard.add(stop);
      }
    }
    const archLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.42, 6), mat.lampGlobe);
    archLantern.position.set(0, 4.45, 4.35);
    courtyard.add(archLantern);
    // Low wrought-iron courtyard fence segments on sunk limestone coping plinths (-0.4m below getH) flanking the courtyard
    {
      const mtPickets = [];
      for (const fSide of [-1, 1]) {
        const fx0 = fSide * 11.45;
        const fx1 = fSide * 15.65;
        const fz = 4.35;
        const h0 = getH(cyX + fx0, cyZ + fz);
        const h1 = getH(cyX + fx1, cyZ + fz);
        const minH = Math.min(h0, h1);
        const maxH = Math.max(h0, h1);
        const topY = (maxH - cyY) + 0.36;
        const botY = (minH - cyY) - 0.45;
        const plinthH = Math.max(0.85, topY - botY);
        const fMx = (fx0 + fx1) * 0.5;
        const fLen = Math.abs(fx1 - fx0);
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(fLen, plinthH, 0.44), mat.limestone);
        plinth.position.set(fMx, botY + plinthH * 0.5, fz);
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        courtyard.add(plinth);
        const coping = new THREE.Mesh(new THREE.BoxGeometry(fLen + 0.14, 0.10, 0.54), mat.limestone);
        coping.position.set(fMx, topY + 0.05, fz);
        courtyard.add(coping);
        for (const ry of [topY + 0.18, topY + 1.06]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(fLen, 0.05, 0.05), mat.darkMetal);
          bar.position.set(fMx, ry, fz);
          courtyard.add(bar);
        }
        for (const px of [fx0, fx1]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.08, 0.09), mat.darkMetal);
          post.position.set(px, topY + 0.60, fz);
          courtyard.add(post);
          const ball = new THREE.Mesh(new THREE.SphereGeometry(0.06, 7, 7), mat.bronze);
          ball.position.set(px, topY + 1.18, fz);
          courtyard.add(ball);
        }
        for (let pi = 1; pi < 16; pi++) {
          mtPickets.push([fx0 + (fx1 - fx0) * (pi / 16), topY + 0.62, fz]);
        }
      }
      const mtPicketInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.028, 0.88, 0.028), mat.darkMetal, mtPickets.length);
      const mtDummy = new THREE.Object3D();
      for (let i = 0; i < mtPickets.length; i++) {
        mtDummy.position.set(...mtPickets[i]);
        mtDummy.updateMatrix();
        mtPicketInst.setMatrixAt(i, mtDummy.matrix);
      }
      mtPicketInst.instanceMatrix.needsUpdate = true;
      courtyard.add(mtPicketInst);
    }

    // Granite entry steps + black steel handrails descending from courtyard top to south gorge walk DEM
    const cyStepFrontDEM = getH(cyX, cyZ + 6.2);
    const cyStepDrop = Math.max(0.45, cyY - cyStepFrontDEM);
    const cySteps = Math.max(3, Math.min(8, Math.ceil(cyStepDrop / 0.2)));
    const cyStepRiser = cyStepDrop / cySteps;
    const cyStepRun = 0.42;
    for (let st = 0; st < cySteps; st++) {
      const treadTop = -(st + 0.5) * cyStepRiser;
      const treadH = Math.max(0.28, treadTop - (cyStepFrontDEM - 0.45 - cyY));
      const step = new THREE.Mesh(new THREE.BoxGeometry(3.8, treadH, cyStepRun + 0.04), mat.limestone);
      step.position.set(0, treadTop - treadH * 0.5, 4.95 + st * cyStepRun);
      step.receiveShadow = true;
      courtyard.add(step);
    }
    const cyRailRun = Math.max(1.2, (cySteps - 1) * cyStepRun + 0.36);
    const cyRailMidZ = 4.85 + cyRailRun * 0.5;
    const cyRailSlope = Math.atan2(cyStepDrop, cyRailRun);
    const cyRailLen = Math.hypot(cyRailRun, cyStepDrop);
    for (const rx of [-1.85, 1.85]) {
      const postTop = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.92, 6), mat.darkMetal);
      postTop.position.set(rx, 0.45, 4.85);
      courtyard.add(postTop);
      const postBotH = 0.92 + cyStepDrop;
      const postBot = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, postBotH, 6), mat.darkMetal);
      postBot.position.set(rx, 0.45 - cyStepDrop * 0.5, 4.85 + cyRailRun);
      courtyard.add(postBot);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, cyRailLen), mat.darkMetal);
      rail.position.set(rx, 0.92 - cyStepDrop * 0.5, cyRailMidZ);
      rail.rotation.x = cyRailSlope;
      courtyard.add(rail);
    }

    // Courtyard benches, bike rack & lamps seated directly on the raised bluestone terrace top (cyY)
    addCampusLamppost(courtyard, -9.8, 4.4, 3.8, false);
    addCampusLamppost(courtyard, 9.8, 4.4, 3.8, false);

    group.add(courtyard);

    // Courtyard benches, planters, bike rack & Cornell Law monument sign
    addCornellSign(group, cyX + 5.6, cyZ + 6.2, 0, 'CORNELL LAW · MYRON TAYLOR HALL');
    addCampusBench(group, cyX - 5.5, cyZ + 0.5, Math.PI / 2, false, cyY);
    addCampusBench(group, cyX + 5.5, cyZ + 0.5, Math.PI / 2, false, cyY);
    addStonePlanter(group, cyX - 3.6, cyZ + 5.4, 0);
    addStonePlanter(group, cyX + 3.6, cyZ + 5.4, 0);
    addBikeRack(group, cyX - 8.2, cyZ + 4.2, 0, 3, cyY);

    // 8c. Hughes Hall South-West Entrance Plaza (x = -153, z = 491.5, clear of Hughes footprint)
    const huX = -153;
    const huZ = 491.5;
    const huGroup = new THREE.Group();
    huGroup.position.set(huX, getH(huX, huZ), huZ);
    const huPad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.2, 3.4), mat.bluestone);
    huPad.position.set(0, -0.9, -0.4);
    huPad.receiveShadow = true;
    huGroup.add(huPad);
    for (let st = 0; st < 3; st++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.24, 0.42), mat.limestone);
      step.position.set(0, 0.22 - st * 0.14, 1.2 + st * 0.42);
      huGroup.add(step);
    }
    for (const rx of [-1.85, 1.85]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.25), mat.darkMetal);
      rail.position.set(rx, 0.92, 1.68);
      rail.rotation.x = 0.24;
      huGroup.add(rail);
    }
    group.add(huGroup);
    addCornellSign(group, huX - 4.4, huZ + 2.4, 0, 'HUGHES HALL · CORNELL LAW');
    addBikeRack(group, huX + 4.4, huZ + 2.2, 0, 3);
    addCampusLamppost(group, huX + 3.2, huZ - 0.6, 3.8, true);

    anchors.myronTaylor = new THREE.Vector3(cyX, cyY + 1.5, cyZ + 6);
  }

  // =========================================================================
  // 9. SCHWARTZ CENTER FOR THE PERFORMING ARTS — VERMONT MARBLE PILASTERS,
  //    TEAL-GREEN OPEN-TRUSS LOGGIA PAVILION, CORNELL-RED BANNERS & PLAZA
  // =========================================================================
  {
    const swCorners = [
      [-70.2, 589.7], [-147.2, 592.0], [-136.3, 637.5], [-102.5, 643.7],
    ];
    let swMaxH = -Infinity;
    for (const [px, pz] of swCorners) swMaxH = Math.max(swMaxH, getH(px, pz));
    const swEaveY = swMaxH + 4 * 3.65; // matches campusBuilder 4-story Schwartz Center

    // Exact north facade line: (-70.2, 589.7) -> (-147.2, 592.0)
    const wallZ = (x) => 589.7 + ((-70.2 - x) / 77.0) * 2.3;
    const swRotY = Math.atan2(2.3, 77.0); // aligns cleanly parallel to north marble wall

    // 9a. Vermont marble architectural pilasters & open-joint cornice band proud of north facade
    const swGroup = new THREE.Group();
    swGroup.position.set(-108.7, swMaxH, 590.85);
    swGroup.rotation.y = swRotY;

    const wallH = swEaveY - swMaxH;
    // Upper Vermont marble cornice fascia & dark teal accent reveal
    const marbleCornice = new THREE.Mesh(new THREE.BoxGeometry(76.4, 0.78, 0.55), mat.vermontMarble);
    marbleCornice.position.set(0, wallH - 0.35, -0.32);
    marbleCornice.castShadow = true;
    swGroup.add(marbleCornice);

    const tealReveal = new THREE.Mesh(new THREE.BoxGeometry(76.2, 0.24, 0.44), mat.stirlingTeal);
    tealReveal.position.set(0, wallH - 0.92, -0.28);
    swGroup.add(tealReveal);

    // Mid-height Vermont marble stringcourse
    const midBand = new THREE.Mesh(new THREE.BoxGeometry(76.2, 0.36, 0.42), mat.vermontMarble);
    midBand.position.set(0, wallH * 0.52, -0.26);
    swGroup.add(midBand);

    // Classical bay pilasters along north gorge facade — each dynamically grounded >= 0.5m below local gorge-rim DEM
    const cosSW = Math.cos(swRotY);
    const sinSW = Math.sin(swRotY);
    for (let lx = -35.0; lx <= 35.1; lx += 8.75) {
      const pWX = -108.7 + lx * cosSW + (-0.26) * sinSW;
      const pWZ = 590.85 - lx * sinSW + (-0.26) * cosSW;
      const localDEM = Math.min(getH(pWX, pWZ), getH(pWX - 0.5, pWZ), getH(pWX + 0.5, pWZ));
      const pilBotY = (localDEM - 0.55) - swMaxH;
      const pilH = wallH - pilBotY;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.92, pilH, 0.46), mat.vermontMarble);
      pil.position.set(lx, (wallH + pilBotY) * 0.5, -0.26);
      pil.castShadow = true;
      swGroup.add(pil);
      // Matching stone plinth footing anchoring each pilaster cleanly into the sloping gorge rim
      const footTopY = (localDEM + 0.65) - swMaxH;
      const footH = Math.max(1.2, footTopY - pilBotY);
      const footing = new THREE.Mesh(new THREE.BoxGeometry(1.12, footH, 0.62), mat.bluestone);
      footing.position.set(lx, pilBotY + footH * 0.5, -0.26);
      footing.receiveShadow = true;
      swGroup.add(footing);
    }

    // 6 Tall vertical Cornell-Red Performing Arts theater banners on black steel brackets
    for (const bx of [-30.6, -21.8, -13.1, 13.1, 21.8, 30.6]) {
      const banner = new THREE.Mesh(new THREE.BoxGeometry(1.45, 5.6, 0.12), mat.carnelian);
      banner.position.set(bx, wallH * 0.62, -0.78);
      banner.castShadow = true;
      swGroup.add(banner);
      const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.26, 0.14), mat.warmGold);
      goldStripe.position.set(bx, wallH * 0.62 - 2.35, -0.78);
      swGroup.add(goldStripe);
      for (const by of [wallH * 0.62 + 2.85, wallH * 0.62 - 2.85]) {
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.09, 0.72), mat.darkMetal);
        bracket.position.set(bx, by, -0.45);
        swGroup.add(bracket);
      }
    }
    group.add(swGroup);

    // 9b. Stirling Teal-Green Open-Truss Loggia Pavilion on east-center gorge approach
    //     (x = -88..-72, clear of center entry, existing west portico & Eissner Pavilion)
    const logX = -81.0;
    const logZ = wallZ(logX) - 3.4;
    const logDEM = sampleFootprintDEM(logX, logZ, 15.2, 5.8, swRotY);
    const logY = logDEM.maxDEM + 0.14;
    const logPadH = logY - (logDEM.minDEM - 0.55);
    const loggia = new THREE.Group();
    loggia.position.set(logX, logY, logZ);
    loggia.rotation.y = swRotY;

    // Grounded bluestone promenade terrace under the loggia (top at local y = 0, plinth >= 0.55m below minDEM)
    const logPad = new THREE.Mesh(new THREE.BoxGeometry(15.2, logPadH, 5.8), mat.bluestone);
    logPad.position.y = -logPadH * 0.5;
    logPad.receiveShadow = true;
    loggia.add(logPad);

    // 4 Vermont marble columns supporting the teal open-truss steel canopy
    for (let cx = -6.3; cx <= 6.4; cx += 4.2) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 6.2, 10), mat.vermontMarble);
      col.position.set(cx, 3.1, -2.0);
      col.castShadow = true;
      loggia.add(col);
      const colCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.92), mat.vermontMarble);
      colCap.position.set(cx, 6.25, -2.0);
      loggia.add(colCap);
    }

    // Teal-green steel roof fascia, open rafters & soffit downlights
    const tealFascia = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.54, 4.8), mat.stirlingTeal);
    tealFascia.position.set(0, 6.62, -0.2);
    tealFascia.castShadow = true;
    loggia.add(tealFascia);

    for (let rx = -6.3; rx <= 6.4; rx += 2.1) {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 5.0), mat.stirlingTeal);
      rafter.position.set(rx, 6.28, -0.2);
      loggia.add(rafter);
    }
    for (const lx of [-4.2, 0, 4.2]) {
      const downlight = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 8), mat.lampGlobe);
      downlight.position.set(lx, 6.3, -0.5);
      loggia.add(downlight);
    }
    // Two low bluestone-and-wood loggia benches under the teal pavilion
    for (const bx of [-3.8, 3.8]) {
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.52), mat.bluestone);
      legL.position.set(bx - 0.85, 0.24, 0.55);
      loggia.add(legL);
      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.52), mat.bluestone);
      legR.position.set(bx + 0.85, 0.24, 0.55);
      loggia.add(legR);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.1, 0.56), mat.wood);
      seat.position.set(bx, 0.48, 0.55);
      seat.castShadow = true;
      loggia.add(seat);
    }
    // 2 perimeter iron poles on the east terrace + 3 warm catenary festoon spans from teal loggia fascia
    const loggiaSpans = [];
    for (const px of [-5.6, 5.6]) {
      const poleWX = logX + px * cosSW + (-4.2) * sinSW;
      const poleWZ = logZ - px * sinSW + (-4.2) * cosSW;
      const poleBotLocal = (getH(poleWX, poleWZ) - 0.45) - logY;
      const poleH = 4.1 - poleBotLocal;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, poleH, 7), mat.darkMetal);
      pole.position.set(px, poleBotLocal + poleH * 0.5, -4.2);
      pole.castShadow = true;
      loggia.add(pole);
      loggiaSpans.push({ a: [px, 6.2, -2.2], b: [px, 4.05, -4.2], sag: 0.48, bulbs: 6 });
    }
    loggiaSpans.push({ a: [-5.6, 4.05, -4.2], b: [5.6, 4.05, -4.2], sag: 0.52, bulbs: 8 });
    addFestoonSpans(loggia, loggiaSpans, festoonBulbMatrices);
    group.add(loggia);

    // 9c. Schwartz Gorge-Side Performing Arts Plaza: unified bluestone courtyard terraces with Vermont marble
    //     seat-curbs, backlit theater show-bill vitrines, cafe tables with Cornell-red & gold umbrellas
    const swTerraces = [
      { cx: -126.0, cz: 585.0, w: 16.0, d: 6.0, topY: 0 }, // West terrace x=-134..-118, z=582..588
      { cx: -82.0, cz: 584.5, w: 16.0, d: 6.0, topY: 0 },  // East terrace x=-90..-74, z=581.5..587.5 (clear of Eissner Pavilion)
    ];
    for (const tr of swTerraces) {
      const trDEM = sampleFootprintDEM(tr.cx, tr.cz, tr.w, tr.d, swRotY);
      const ty = trDEM.maxDEM + 0.14;
      tr.topY = ty;
      const slabH = ty - (trDEM.minDEM - 0.55);
      const tGroup = new THREE.Group();
      tGroup.position.set(tr.cx, ty, tr.cz);
      tGroup.rotation.y = swRotY;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(tr.w, slabH, tr.d), mat.bluestone);
      slab.position.y = -slabH * 0.5;
      slab.receiveShadow = true;
      tGroup.add(slab);
      // Low Vermont marble seat-curbs with recessed dark-granite shadow-reveal base toe,
      // overhanging chamfered Vermont marble coping caps & brushed-bronze skate-deterrent brackets
      const skateBracketGeo = new THREE.BoxGeometry(0.055, 0.068, 0.14);
      const northToe = new THREE.Mesh(new THREE.BoxGeometry(tr.w + 0.02, 0.076, 0.38), mat.charcoal);
      northToe.position.set(0, 0.038, -tr.d * 0.5 + 0.23);
      tGroup.add(northToe);
      const northCurb = new THREE.Mesh(new THREE.BoxGeometry(tr.w + 0.12, 0.41, 0.46), mat.vermontMarble);
      northCurb.position.set(0, 0.275, -tr.d * 0.5 + 0.23);
      northCurb.castShadow = true;
      northCurb.receiveShadow = true;
      tGroup.add(northCurb);
      const northBevel = new THREE.Mesh(new THREE.BoxGeometry(tr.w + 0.20, 0.042, 0.52), mat.vermontMarble);
      northBevel.position.set(0, 0.495, -tr.d * 0.5 + 0.23);
      tGroup.add(northBevel);
      const northCap = new THREE.Mesh(new THREE.BoxGeometry(tr.w + 0.26, 0.054, 0.58), mat.vermontMarble);
      northCap.position.set(0, 0.535, -tr.d * 0.5 + 0.23);
      northCap.receiveShadow = true;
      tGroup.add(northCap);
      for (let bx = -7.0; bx <= 7.01; bx += 2.0) {
        addShared(tGroup, skateBracketGeo, mat.bronze, bx, 0.555, -tr.d * 0.5 + 0.48, false, false);
      }
      for (const side of [-1, 1]) {
        const sx = side * (tr.w * 0.5 - 0.23);
        const sideToe = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.076, tr.d - 0.08), mat.charcoal);
        sideToe.position.set(sx, 0.038, 0);
        tGroup.add(sideToe);
        const sideCurb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.41, tr.d), mat.vermontMarble);
        sideCurb.position.set(sx, 0.275, 0);
        sideCurb.castShadow = true;
        sideCurb.receiveShadow = true;
        tGroup.add(sideCurb);
        const sideBevel = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.042, tr.d + 0.08), mat.vermontMarble);
        sideBevel.position.set(sx, 0.495, 0);
        tGroup.add(sideBevel);
        const sideCap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.054, tr.d + 0.14), mat.vermontMarble);
        sideCap.position.set(sx, 0.535, 0);
        sideCap.receiveShadow = true;
        tGroup.add(sideCap);
        for (const bz of [-1.8, 0, 1.8]) {
          const br = addShared(tGroup, skateBracketGeo, mat.bronze, side * (tr.w * 0.5 - 0.48), 0.555, bz, false, false);
          br.rotation.y = Math.PI / 2;
        }
        // Recessed warm evening accent strip tucked beneath inner edge of side Vermont marble seat-curb
        const sideStrip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.028, tr.d - 0.92), mat.lampGlobe);
        sideStrip.position.set(side * (tr.w * 0.5 - 0.47), 0.04, 0.22);
        tGroup.add(sideStrip);
      }
      // Recessed warm evening accent strip & soft halo beads tucked beneath north Vermont marble seat-curb
      const northStrip = new THREE.Mesh(new THREE.BoxGeometry(tr.w - 0.92, 0.028, 0.032), mat.lampGlobe);
      northStrip.position.set(0, 0.04, -tr.d * 0.5 + 0.47);
      tGroup.add(northStrip);
      const curbHaloGeo = new THREE.SphereGeometry(0.24, 8, 6);
      for (const hx of [-5.2, 0, 5.2]) {
        addShared(tGroup, curbHaloGeo, mat.lampHalo, hx, 0.09, -tr.d * 0.5 + 0.52, false, false);
      }
      group.add(tGroup);
    }

    // 2 backlit dark-steel & Stirling-teal glass theater poster vitrines near central entrance
    const swVitrines = [
      { x: -116.5, z: 586.5, label: 'BIG RED THEATRE · SEASON', bg: '#142623', fg: '#f5ecd4' },
      { x: -95.5, z: 586.0, label: 'CORNELL DANCE & FILM', bg: '#7d1313', fg: '#f5ecd4' },
    ];
    for (const vt of swVitrines) {
      const vy = getH(vt.x, vt.z);
      const vGroup = new THREE.Group();
      vGroup.position.set(vt.x, vy, vt.z);
      vGroup.rotation.y = swRotY;
      const vBase = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.4, 0.56), mat.bluestone);
      vBase.position.y = -0.58;
      vGroup.add(vBase);
      const vFrame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 2.25, 0.34), mat.darkMetal);
      vFrame.position.y = 1.24;
      vFrame.castShadow = true;
      vGroup.add(vFrame);
      const vCap = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.16, 0.48), mat.stirlingTeal);
      vCap.position.y = 2.42;
      vGroup.add(vCap);
      const vTex = getFittedSignTexture(vt.label, vt.bg, vt.fg, 256, 384, { vertical: true });
      const vMat = new THREE.MeshStandardMaterial({
        map: vTex,
        emissive: vt.fg,
        emissiveMap: vTex,
        emissiveIntensity: 0.34,
        roughness: 0.35,
        metalness: 0.08,
      });
      signMaterials.push(vMat);
      const vFront = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 1.88), vMat);
      vFront.position.set(0, 1.24, 0.18);
      vGroup.add(vFront);
      const vBack = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 1.88), vMat);
      vBack.position.set(0, 1.24, -0.18);
      vBack.rotation.y = Math.PI;
      vGroup.add(vBack);
      group.add(vGroup);
    }

    const plazaUmbrellas = [
      [-131, 584.5, true, 0],
      [-122, 584.2, false, 0],
      [-84, 583.8, true, 1],
      [-78, 583.6, false, 1],
    ];
    // Shared-geometry bistro chairs & tabletop micro-props for the 4 Schwartz Plaza umbrella tables
    const bistroSeatGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.04, 10);
    const bistroLegGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.46, 6);
    const bistroBraceGeo = new THREE.BoxGeometry(0.32, 0.02, 0.02);
    const bistroBackPostGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6);
    const bistroBackSlatGeo = new THREE.BoxGeometry(0.36, 0.08, 0.025);
    const swMugGeo = new THREE.CylinderGeometry(0.038, 0.032, 0.088, 8);
    const swStandBaseGeo = new THREE.BoxGeometry(0.09, 0.022, 0.06);
    const swPlaybillGeo = new THREE.BoxGeometry(0.11, 0.16, 0.014);
    const swVotiveBaseGeo = new THREE.CylinderGeometry(0.044, 0.052, 0.026, 8);
    const swVotiveGlassGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.095, 8);
    const swVotiveCapGeo = new THREE.ConeGeometry(0.048, 0.04, 8);
    const swVotiveHaloGeo = new THREE.SphereGeometry(0.18, 8, 6);
    for (const [ux, uz, isRed, trIdx] of plazaUmbrellas) {
      const uy = Math.max(getH(ux, uz), swTerraces[trIdx].topY);
      const uGroup = new THREE.Group();
      uGroup.position.set(ux, uy, uz);
      const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.08, 8), mat.darkMetal);
      tBase.position.y = 0.06;
      uGroup.add(tBase);
      const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.07, 10), mat.wood);
      tTop.position.y = 0.76;
      uGroup.add(tTop);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.65, 6), mat.darkMetal);
      pole.position.y = 1.35;
      uGroup.add(pole);
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(1.42, 0.58, 8),
        isRed ? mat.carnelian : mat.warmGold
      );
      canopy.position.y = 2.78;
      canopy.castShadow = true;
      uGroup.add(canopy);
      // 2 bistro chairs with wrought-iron cross-braces
      for (const side of [-1, 1]) {
        const ch = new THREE.Group();
        ch.position.set(side * 0.94, 0, 0);
        ch.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        addShared(ch, bistroSeatGeo, mat.walnut, 0, 0.46, 0, true, true);
        for (const lx of [-0.14, 0.14]) {
          for (const lz of [-0.14, 0.14]) {
            addShared(ch, bistroLegGeo, mat.darkMetal, lx, 0.23, lz, false, false);
          }
          addShared(ch, bistroBackPostGeo, mat.darkMetal, lx, 0.68, -0.17, false, false);
        }
        const br1 = addShared(ch, bistroBraceGeo, mat.darkMetal, 0, 0.22, 0, false, false);
        br1.rotation.y = Math.PI / 4;
        const br2 = addShared(ch, bistroBraceGeo, mat.darkMetal, 0, 0.22, 0, false, false);
        br2.rotation.y = -Math.PI / 4;
        addShared(ch, bistroBackSlatGeo, mat.walnut, 0, 0.80, -0.17, false, false);
        addShared(ch, bistroBackSlatGeo, mat.walnut, 0, 0.67, -0.17, false, false);
        uGroup.add(ch);
      }
      // Tabletop micro-props at top +0.795: ceramic mugs, playbill/menu stand & warm votive reusing mat.festoonBulb
      const topY = 0.795;
      addShared(uGroup, swMugGeo, mat.white, -0.34, topY + 0.044, 0.14, false, false);
      addShared(uGroup, swMugGeo, mat.white, 0.32, topY + 0.044, -0.16, false, false);
      addShared(uGroup, swStandBaseGeo, mat.darkMetal, 0.26, topY + 0.011, 0.24, false, false);
      const pb = addShared(uGroup, swPlaybillGeo, isRed ? mat.carnelian : mat.white, 0.26, topY + 0.092, 0.24, false, false);
      pb.rotation.set(-0.18, -0.35, 0);
      addShared(uGroup, swVotiveBaseGeo, mat.bronze, -0.22, topY + 0.013, -0.22, false, false);
      addShared(uGroup, swVotiveGlassGeo, mat.festoonBulb, -0.22, topY + 0.073, -0.22, false, false);
      addShared(uGroup, swVotiveCapGeo, mat.darkMetal, -0.22, topY + 0.14, -0.22, false, false);
      addShared(uGroup, swVotiveHaloGeo, mat.lampHalo, -0.22, topY + 0.08, -0.22, false, false);
      group.add(uGroup);
    }

    addCornellSign(group, -101.5, 582.5, 0.03, 'SCHWARTZ CENTER · PERFORMING ARTS');
    addStonePlanter(group, -110.5, 583.2, 0);
    addStonePlanter(group, -92.5, 582.8, 0);
    addCampusBench(group, -114.5, 583.0, Math.PI / 2, true);
    addBikeRack(group, -88.5, 583.2, 0, 3);
    addCampusLamppost(group, -135.5, 583.8, 3.9, true);
    addCampusLamppost(group, -75.2, 582.4, 3.9, true);
  }

  // =========================================================================
  // 10. CASCADILLA HALL (1866 HISTORIC SECOND EMPIRE STONE RESIDENCE HALL)
  //     Double-tier slate Mansard crown, arched dormers, Medina sandstone
  //     corner quoins & projecting two-story oriel bay window
  // =========================================================================
  {
    const chCorners = [
      [-208.9, 630.2], [-153.1, 628.5], [-154.0, 599.5], [-209.8, 601.3],
    ];
    let chMaxH = -Infinity;
    for (const [px, pz] of chCorners) chMaxH = Math.max(chMaxH, getH(px, pz));
    const chWallH = 5 * 3.65; // matches campusBuilder 5-story Cascadilla Hall (18.25m)
    const chEaveY = chMaxH + chWallH;
    const chRotY = Math.atan2(1.8, 55.8); // exact OSM footprint orientation

    const casca = new THREE.Group();
    casca.position.set(-181.45, chMaxH, 614.875);
    casca.rotation.y = chRotY;

    const W = 55.8;
    const D = 29.0;

    // 10a. Projecting Medina sandstone bracketed eave cornice
    const eaveCornice = new THREE.Mesh(new THREE.BoxGeometry(W + 1.3, 0.68, D + 1.3), mat.medinaStone);
    eaveCornice.position.y = chWallH + 0.1;
    eaveCornice.castShadow = true;
    casca.add(eaveCornice);

    // 10b. Medina sandstone alternating corner quoins on all 4 historic corners
    for (const qx of [-W * 0.5, W * 0.5]) {
      for (const qz of [-D * 0.5, D * 0.5]) {
        const sx = qx > 0 ? 1 : -1;
        const sz = qz > 0 ? 1 : -1;
        for (let qy = 1.0; qy < chWallH - 0.6; qy += 1.45) {
          const isWide = (((qy / 1.45) | 0) % 2) === 0;
          const q = new THREE.Mesh(
            new THREE.BoxGeometry(isWide ? 1.15 : 0.72, 0.88, isWide ? 0.72 : 1.15),
            mat.medinaStone
          );
          q.position.set(qx + sx * 0.08, qy, qz + sz * 0.08);
          casca.add(q);
        }
      }
    }

    // 10c. Second Empire double-tier slate Mansard crown & wrought-iron crest rail
    //      Sits cleanly above campusBuilder's lower mansard skirt (ridgeH ~3.6m)
    const upperMansard = new THREE.Mesh(new THREE.BoxGeometry(W * 0.79, 2.35, D * 0.79), mat.slateRoof);
    upperMansard.position.y = chWallH + 4.05;
    upperMansard.castShadow = true;
    casca.add(upperMansard);

    const upperCornice = new THREE.Mesh(new THREE.BoxGeometry(W * 0.81, 0.28, D * 0.81), mat.medinaStone);
    upperCornice.position.y = chWallH + 5.32;
    casca.add(upperCornice);

    // Open wrought-iron mansard cresting around all 4 upper cornice edges with corner urn finials
    const crestX = W * 0.39;
    const crestZ = D * 0.39;
    const crestY = chWallH + 5.46;
    const crestSpots = [];
    for (const side of [-1, 1]) {
      for (const [barY, t] of [[0.1, 0.07], [0.62, 0.06]]) {
        addShared(casca, new THREE.BoxGeometry(crestX * 2, t, t), mat.darkMetal, 0, crestY + barY, side * crestZ, false, true);
        addShared(casca, new THREE.BoxGeometry(t, t, crestZ * 2), mat.darkMetal, side * crestX, crestY + barY, 0, false, true);
      }
      const nx = Math.round((crestX * 2) / 0.65);
      const nz = Math.round((crestZ * 2) / 0.65);
      for (let i = 1; i < nx; i++) crestSpots.push([-crestX + (i / nx) * crestX * 2, side * crestZ]);
      for (let i = 1; i < nz; i++) crestSpots.push([side * crestX, -crestZ + (i / nz) * crestZ * 2]);
    }
    const crestInst = new THREE.InstancedMesh(CREST_PICKET_GEO, mat.darkMetal, crestSpots.length);
    const crestM = new THREE.Matrix4();
    crestSpots.forEach(([px, pz], i) => {
      crestInst.setMatrixAt(i, crestM.makeScale(1.2, 0.95, 1.2).setPosition(px, crestY - 0.02, pz));
    });
    casca.add(crestInst);
    const urnGeo = new THREE.LatheGeometry(
      [[0.26, 0], [0.26, 0.42], [0.12, 0.52], [0.1, 0.64], [0.3, 0.9], [0.32, 1.04], [0.2, 1.12], [0.08, 1.26], [0.1, 1.34], [0.001, 1.58]]
        .map(([r, h]) => new THREE.Vector2(r, h)),
      12
    );
    for (const ux of [-crestX, crestX]) {
      for (const uz of [-crestZ, crestZ]) addShared(casca, urnGeo, mat.bronze, ux, crestY - 0.02, uz, true, true);
    }

    // 10 Second Empire round-arched dormer windows (5 north gorge face, 5 south Collegetown face)
    // Strictly round-arch clipped ShapeGeometry glazing with zero square light cutouts
    for (const side of [-1, 1]) {
      for (let i = -2; i <= 2; i++) {
        const dx = i * 9.8;
        const dz = side * (D * 0.44);
        const dormer = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.35, 1.95), mat.slateRoof);
        dormer.position.set(dx, chWallH + 1.75, dz);
        dormer.castShadow = true;
        casca.add(dormer);

        // Curved Second Empire Medina sandstone dormer hood pediment
        const hoodGeo = new THREE.CylinderGeometry(1.26, 1.26, 2.08, 12, 1, false, 0, Math.PI);
        hoodGeo.rotateZ(Math.PI / 2);
        hoodGeo.rotateY(Math.PI / 2);
        const hood = new THREE.Mesh(hoodGeo, mat.medinaStone);
        hood.position.set(dx, chWallH + 2.55, dz);
        casca.add(hood);

        const isLit = ((i + 2 + (side > 0 ? 1 : 0)) % 3) === 0;
        addClippedArchedWindow(casca, {
          x: dx, y: chWallH + 1.88, z: dz + side * 0.98,
          w: 1.42, h: 1.92, depth: 0.16, framePad: 0.18,
          style: 'roman_round',
          frameMat: mat.medinaStone,
          glassMat: isLit ? mat.warmGlow : mat.glassDark,
          mullionMat: mat.darkMetal,
          transoms: 1,
          hasCenterMullion: true,
          rotY: side > 0 ? 0 : Math.PI,
        });
      }

      // Signature two-story projecting Medina sandstone oriel bay window above the SOUTH entrance
      // Three paired Second Empire round-arched lancet bays (strictly arch-clipped, zero square cutout)
      if (side === 1) {
        const oriel = new THREE.Mesh(new THREE.BoxGeometry(5.2, 6.8, 1.65), mat.medinaStone);
        oriel.position.set(0, chWallH * 0.62, side * (D * 0.5 + 0.68));
        oriel.castShadow = true;
        casca.add(oriel);

        for (const ox of [-1.52, 0, 1.52]) {
          addClippedArchedWindow(casca, {
            x: ox, y: chWallH * 0.62, z: side * (D * 0.5 + 1.52),
            w: 1.08, h: 4.85, depth: 0.18, framePad: 0.16,
            style: 'roman_round',
            frameMat: mat.medinaStone,
            glassMat: ox === 0 ? mat.warmGlow : mat.glassDark,
            mullionMat: mat.darkMetal,
            transoms: 2,
            hasCenterMullion: false,
          });
        }

        const orielCap = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 1.95), mat.slateRoof);
        orielCap.position.set(0, chWallH * 0.62 + 3.6, side * (D * 0.5 + 0.72));
        casca.add(orielCap);
      }
    }

    group.add(casca);

    // South Collegetown approach planters, bench & lamp (north lawn handled by sector_sv_060)
    addStonePlanter(group, -184.5, 632.2, chRotY);
    addStonePlanter(group, -178.5, 632.0, chRotY);
    addCampusBench(group, -172.0, 632.4, Math.PI / 2, true);
    addCampusLamppost(group, -188.0, 632.8, 3.9, true);
  }

  // =========================================================================
  // 11. REAL 83.3m OSM FALL CREEK SUSPENSION BRIDGE SPAN & APPROACH OVERLOOKS
  //     Span from (-120.77, -408.17) to (-119.79, -491.42) — dressed cleanly
  //     above campusBuilder.js slab (deck top -17.75m) with twin 12.5m steel
  //     H-frame cable towers, catenary cables, suspenders, Warren truss,
  //     1.45m 4-cable railings & grounded bluestone approach overlooks.
  // =========================================================================
  {
    const xS = -120.77;
    const zS = -408.17;
    const xN = -119.79;
    const zN = -491.42;
    const midX = (xS + xN) * 0.5;
    const midZ = (zS + zN) * 0.5;
    const spanLen = Math.hypot(xN - xS, zN - zS);
    const halfSpan = spanLen * 0.5;
    const yaw = Math.atan2(xN - xS, zN - zS);
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const deckTopY = -17.75; // ~0.19m proud of campusBuilder.js slab (-17.94m), zero z-fighting
    const toBridgeWorld = (lx, lz) => [midX + lx * cosY + lz * sinY, midZ - lx * sinY + lz * cosY];

    const suspBridge = new THREE.Group();
    suspBridge.name = 'OSMFallCreekSuspensionBridge';
    suspBridge.position.set(midX, deckTopY, midZ);
    suspBridge.rotation.y = yaw;

    // Timber-and-steel pedestrian deck surface (top at local y = 0.00 = -17.75m world) with world-metric plank UVs
    const deckGeo = scaleBoxUV(new THREE.BoxGeometry(3.4, 0.2, spanLen), 3.4, 0.2, spanLen, 2.2, mat.wood);
    const deckSurf = new THREE.Mesh(deckGeo, mat.wood);
    deckSurf.position.set(0, -0.1, 0);
    deckSurf.castShadow = true;
    deckSurf.receiveShadow = true;
    suspBridge.add(deckSurf);
    // Continuous walnut wheel-guard timber curbs & instanced transverse plank-seam cleats (zero z-fighting at y = 0.006)
    for (const sx of [-1.58, 1.58]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, spanLen), mat.walnut);
      curb.position.set(sx, 0.07, 0);
      curb.castShadow = true;
      curb.receiveShadow = true;
      suspBridge.add(curb);
    }
    const plankZs = [];
    for (let pz = -halfSpan + 0.4; pz <= halfSpan - 0.4; pz += 0.75) plankZs.push(pz);
    const plankCleatInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(2.96, 0.012, 0.04),
      mat.walnut,
      plankZs.length
    );
    const pDummy = new THREE.Object3D();
    for (let pi = 0; pi < plankZs.length; pi++) {
      pDummy.position.set(0, 0.006, plankZs[pi]);
      pDummy.rotation.set(0, 0, 0);
      pDummy.updateMatrix();
      plankCleatInst.setMatrixAt(pi, pDummy.matrix);
    }
    plankCleatInst.instanceMatrix.needsUpdate = true;
    suspBridge.add(plankCleatInst);
    for (const sx of [-1.82, 1.82]) {
      const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, spanLen), mat.charcoal);
      stringer.position.set(sx, -0.18, 0);
      stringer.castShadow = true;
      suspBridge.add(stringer);
    }

    // Under-deck steel Warren stiffening truss along both deck edges (x = ±1.88) with InstancedMesh diagonals
    const trussTopY = -0.22;
    const trussBotY = -1.48;
    const bayLen = 2.6;
    const bayCount = Math.floor(spanLen / bayLen);
    const diagLen = Math.hypot(bayLen, trussTopY - trussBotY);
    const diagMatrices = [];
    const dummy = new THREE.Object3D();
    for (const sx of [-1.88, 1.88]) {
      const topChord = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, spanLen), mat.charcoal);
      topChord.position.set(sx, trussTopY, 0);
      suspBridge.add(topChord);
      const botChord = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, spanLen), mat.charcoal);
      botChord.position.set(sx, trussBotY, 0);
      suspBridge.add(botChord);
      for (let i = 0; i < bayCount; i++) {
        const z0 = -halfSpan + i * bayLen;
        const z1 = z0 + bayLen;
        const up = i % 2 === 0;
        const y0 = up ? trussBotY : trussTopY;
        const y1 = up ? trussTopY : trussBotY;
        dummy.position.set(sx, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
        dummy.rotation.set(Math.atan2(z1 - z0, y1 - y0), 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        diagMatrices.push(dummy.matrix.clone());
      }
    }
    for (let pz = -halfSpan + bayLen; pz <= halfSpan - bayLen; pz += bayLen * 2) {
      const floorStrut = new THREE.Mesh(new THREE.BoxGeometry(3.76, 0.14, 0.14), mat.charcoal);
      floorStrut.position.set(0, trussBotY, pz);
      suspBridge.add(floorStrut);
    }
    const warrenInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.11, diagLen, 0.11),
      mat.darkMetal,
      diagMatrices.length
    );
    diagMatrices.forEach((m, idx) => warrenInst.setMatrixAt(idx, m));
    warrenInst.instanceMatrix.needsUpdate = true;
    suspBridge.add(warrenInst);

    // 1.45m black steel 4-cable gorge safety railings with InstancedMesh vertical posts
    const railPostMatrices = [];
    for (const sx of [-1.76, 1.76]) {
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, spanLen), mat.darkMetal);
      topRail.position.set(sx, 1.45, 0);
      suspBridge.add(topRail);
      for (const cy of [1.12, 0.76, 0.38]) {
        const cable = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, spanLen), mat.steel);
        cable.position.set(sx, cy, 0);
        suspBridge.add(cable);
      }
      for (let pz = -halfSpan + 1.2; pz <= halfSpan - 1.2; pz += 2.4) {
        dummy.position.set(sx, 0.725, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        railPostMatrices.push(dummy.matrix.clone());
      }
    }
    const railPostInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.08, 1.45, 0.08),
      mat.darkMetal,
      railPostMatrices.length
    );
    railPostMatrices.forEach((m, idx) => railPostInst.setMatrixAt(idx, m));
    railPostInst.instanceMatrix.needsUpdate = true;
    suspBridge.add(railPostInst);

    // Instanced steel cable-tensioner turnbuckles & swage collars along the 3 horizontal safety cables
    {
      const tbPositions = [];
      const tbZs = [-(halfSpan - 1.2), -27.0 - 0.85, -27.0 + 0.85, 27.0 - 0.85, 27.0 + 0.85, halfSpan - 1.2];
      for (const sx of [-1.76, 1.76]) {
        for (const cy of [1.12, 0.76, 0.38]) {
          for (const tz of tbZs) {
            tbPositions.push([sx, cy, tz]);
          }
        }
      }
      const tbGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.34, 8);
      tbGeo.rotateX(Math.PI / 2);
      const tbInst = new THREE.InstancedMesh(tbGeo, mat.steel, tbPositions.length);
      for (let i = 0; i < tbPositions.length; i++) {
        dummy.position.set(tbPositions[i][0], tbPositions[i][1], tbPositions[i][2]);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        tbInst.setMatrixAt(i, dummy.matrix);
      }
      tbInst.instanceMatrix.needsUpdate = true;
      suspBridge.add(tbInst);
    }

    // 8 pairs of compact dusk-responsive period deck-post lanterns atop 1.45m railing posts (0 PointLights)
    {
      const lCollarGeo = new THREE.CylinderGeometry(0.065, 0.08, 0.08, 8);
      const lGlobeGeo = new THREE.SphereGeometry(0.11, 8, 8);
      const lCapGeo = new THREE.ConeGeometry(0.13, 0.11, 8);
      for (const lpz of [-33.6, -21.6, -9.6, -2.4, 2.4, 9.6, 21.6, 33.6]) {
        for (const sx of [-1.76, 1.76]) {
          const col = new THREE.Mesh(lCollarGeo, mat.darkMetal);
          col.position.set(sx, 1.49, lpz);
          suspBridge.add(col);
          const glb = new THREE.Mesh(lGlobeGeo, mat.lampGlobe);
          glb.position.set(sx, 1.63, lpz);
          suspBridge.add(glb);
          const cap = new THREE.Mesh(lCapGeo, mat.darkMetal);
          cap.position.set(sx, 1.77, lpz);
          suspBridge.add(cap);
          const spr = new THREE.Sprite(warmGlowSpriteMat);
          spr.position.set(sx, 1.63, lpz);
          spr.scale.set(0.92, 0.92, 1);
          suspBridge.add(spr);
        }
      }
    }

    // Twin 12.5m riveted dark-charcoal steel H-frame cable towers at ±27m with 3 tiers of lattice X-bracing & deep pier footings to -60m
    const towerZ = 27.0;
    const towerH = 12.5;
    for (const tz of [-towerZ, towerZ]) {
      const [twx, twz] = toBridgeWorld(0, tz);
      const towerDEM = getH(twx, twz);
      const footingBotLocal = Math.min(-60.0, towerDEM - 4.0) - deckTopY;
      const footingH = Math.max(20.0, -0.25 - footingBotLocal);
      const pierFoot = new THREE.Mesh(new THREE.BoxGeometry(5.2, footingH, 2.8), mat.concrete);
      pierFoot.position.set(0, footingBotLocal + footingH * 0.5, tz);
      pierFoot.castShadow = true;
      pierFoot.receiveShadow = true;
      suspBridge.add(pierFoot);
      const shaleSkirt = new THREE.Mesh(new THREE.BoxGeometry(6.0, footingH * 0.45, 3.4), mat.shale);
      shaleSkirt.position.set(0, footingBotLocal + footingH * 0.225, tz);
      suspBridge.add(shaleSkirt);

      for (const sx of [-1.95, 1.95]) {
        const pedBase = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.55, 0.98), mat.charcoal);
        pedBase.position.set(sx, 0.06, tz);
        pedBase.castShadow = true;
        suspBridge.add(pedBase);
        const pedCollar = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.34, 0.74), mat.darkMetal);
        pedCollar.position.set(sx, 0.46, tz);
        suspBridge.add(pedCollar);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.48, towerH, 0.48), mat.charcoal);
        leg.position.set(sx, towerH * 0.5 - 0.15, tz);
        leg.castShadow = true;
        suspBridge.add(leg);
        const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.38, 0.85), mat.carnelian);
        saddle.position.set(sx, towerH - 0.15, tz);
        saddle.castShadow = true;
        suspBridge.add(saddle);
      }
      const tierYs = [3.6, 6.2, 8.8, towerH - 0.9];
      for (const ty of tierYs) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.34, 0.34), mat.charcoal);
        beam.position.set(0, ty, tz);
        beam.castShadow = true;
        suspBridge.add(beam);
      }
      for (let tIdx = 0; tIdx < tierYs.length - 1; tIdx++) {
        const yBot = tierYs[tIdx];
        const yTop = tierYs[tIdx + 1];
        const dy = yTop - yBot;
        const dx = 3.9;
        const bLen = Math.hypot(dx, dy);
        const ang = Math.atan2(dy, dx);
        for (const dir of [-1, 1]) {
          const brace = new THREE.Mesh(new THREE.BoxGeometry(bLen, 0.15, 0.15), mat.darkMetal);
          brace.position.set(0, (yBot + yTop) * 0.5, tz);
          brace.rotation.z = dir * ang;
          suspBridge.add(brace);
        }
      }
      // Cornell crest plates at top portal beam
      const crestWhite = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.68, 0.46), mat.white);
      crestWhite.position.set(0, towerH - 0.9, tz);
      suspBridge.add(crestWhite);
      const crestRed = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.36, 0.5), mat.carnelian);
      crestRed.position.set(0, towerH - 0.9, tz);
      suspBridge.add(crestRed);
      // Transverse steel cross-tie struts linking the twin Carnelian cable saddles atop each H-frame tower
      for (const szOff of [-0.22, 0.22]) {
        const tieStrut = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.14, 0.14), mat.steel);
        tieStrut.position.set(0, towerH - 0.15, tz + szOff);
        suspBridge.add(tieStrut);
      }
      // Riveted dark-steel corner gusset plates, diagonal knee-brackets & twin engraved bronze builder plaques
      const fcPlaqueTex = makeWestBronzePlaqueTexture('FALL CREEK SUSPENSION BRIDGE', 'CORNELL GORGE FOOTBRIDGE', 'EST. 1913 · REBUILT 1960');
      const fcPlaqueMat = fcPlaqueTex
        ? new THREE.MeshStandardMaterial({ map: fcPlaqueTex, roughness: 0.42, metalness: 0.58 })
        : mat.bronze;
      const fcPlaqueFaceGeo = new THREE.PlaneGeometry(0.32, 0.42);
      for (const sx of [-1.62, 1.62]) {
        const signX = Math.sign(sx);
        for (const gy of [8.8, towerH - 0.9]) {
          const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.52), mat.darkMetal);
          gusset.position.set(sx, gy - 0.16, tz);
          suspBridge.add(gusset);
          const knee = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.24), mat.charcoal);
          knee.position.set(sx - signX * 0.18, gy - 0.42, tz);
          knee.rotation.z = signX * 0.78;
          suspBridge.add(knee);
        }
        const bPlaque = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 0.38), mat.bronze);
        bPlaque.position.set(signX * 1.69, 2.1, tz);
        suspBridge.add(bPlaque);
        const bFace = new THREE.Mesh(fcPlaqueFaceGeo, fcPlaqueMat);
        bFace.position.set(signX * 1.66, 2.1, tz);
        bFace.rotation.y = signX > 0 ? -Math.PI / 2 : Math.PI / 2;
        suspBridge.add(bFace);
      }
    }
    // Instanced riveted dark-steel flange bolt bosses on tower pedestal collars (y=0.46) & upper corner gussets
    {
      const boltCoords = [];
      for (const tz of [-towerZ, towerZ]) {
        for (const sx of [-1.95, 1.95]) {
          for (const bx of [-0.28, 0.28]) {
            for (const bz of [-0.28, 0.28]) {
              boltCoords.push([sx + bx, 0.46, tz + bz]);
            }
          }
        }
        for (const sx of [-1.62, 1.62]) {
          for (const gy of [8.8, towerH - 0.9]) {
            for (const bz of [-0.27, 0.27]) {
              for (const by of [-0.10, 0.10]) {
                boltCoords.push([sx, gy - 0.16 + by, tz + bz]);
              }
            }
          }
        }
      }
      const boltInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), mat.steel, boltCoords.length);
      for (let i = 0; i < boltCoords.length; i++) {
        dummy.position.set(boltCoords[i][0], boltCoords[i][1], boltCoords[i][2]);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        boltInst.setMatrixAt(i, dummy.matrix);
      }
      boltInst.instanceMatrix.needsUpdate = true;
      suspBridge.add(boltInst);
    }
    // Instanced cylindrical steel cable-saddle rollers atop the Carnelian saddles (16 rollers)
    {
      const rollerInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.065, 0.065, 0.58, 8), mat.steel, 16);
      let rIdx = 0;
      for (const tz of [-towerZ, towerZ]) {
        for (const sx of [-1.95, 1.95]) {
          for (const rz of [-0.27, -0.09, 0.09, 0.27]) {
            dummy.position.set(sx, towerH + 0.06, tz + rz);
            dummy.rotation.set(0, 0, Math.PI / 2);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            rollerInst.setMatrixAt(rIdx++, dummy.matrix);
          }
        }
      }
      rollerInst.instanceMatrix.needsUpdate = true;
      suspBridge.add(rollerInst);
    }

    // Dual sweeping TubeGeometry catenary main cables (7.8m sag), rim anchorages sunk 4m into DEM & InstancedMesh suspenders/clamps
    const cableSag = 7.8;
    const saddleY = towerH - 0.12;
    const anchorZ = halfSpan + 3.2;
    const catenaryY = (pz) => {
      if (Math.abs(pz) <= towerZ) {
        const u = pz / towerZ;
        return saddleY - cableSag * (1 - u * u);
      }
      const u = (Math.abs(pz) - towerZ) / (anchorZ - towerZ);
      return saddleY * (1 - u) + 0.65 * u;
    };

    const suspRodMatrices = [];
    const suspClampMatrices = [];
    for (const sx of [-1.95, 1.95]) {
      const pts = [];
      const samples = 40;
      for (let i = 0; i <= samples; i++) {
        const pz = -anchorZ + (i / samples) * (anchorZ * 2);
        pts.push(new THREE.Vector3(sx, catenaryY(pz), pz));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const cableMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 52, 0.12, 8, false), mat.steel);
      cableMesh.castShadow = true;
      suspBridge.add(cableMesh);

      for (let pz = -halfSpan + 2.5; pz <= halfSpan - 2.5; pz += 2.5) {
        if (Math.abs(Math.abs(pz) - towerZ) < 1.2) continue;
        const cy = catenaryY(pz);
        const rodH = Math.max(0.4, cy - 0.08);
        dummy.position.set(sx, 0.08 + rodH * 0.5, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, rodH, 1);
        dummy.updateMatrix();
        suspRodMatrices.push(dummy.matrix.clone());

        dummy.position.set(sx, cy, pz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        suspClampMatrices.push(dummy.matrix.clone());
      }
    }
    const suspRodInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.036, 0.036, 1, 6),
      mat.steel,
      suspRodMatrices.length
    );
    suspRodMatrices.forEach((m, idx) => suspRodInst.setMatrixAt(idx, m));
    suspRodInst.instanceMatrix.needsUpdate = true;
    suspBridge.add(suspRodInst);

    const suspClampInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.24, 0.28, 0.3),
      mat.darkMetal,
      suspClampMatrices.length
    );
    suspClampMatrices.forEach((m, idx) => suspClampInst.setMatrixAt(idx, m));
    suspClampInst.instanceMatrix.needsUpdate = true;
    suspBridge.add(suspClampInst);

    // Heavy sloped Llenroc/concrete anchorage blocks at both rims (sunk 4m into DEM)
    for (const dir of [-1, 1]) {
      const az = dir * anchorZ;
      const [awx, awz] = toBridgeWorld(0, az);
      const ancDEM = getH(awx, awz);
      const ancBotLocal = Math.min(ancDEM - 4.0, deckTopY - 4.5) - deckTopY;
      const ancH = Math.max(4.5, 0.65 - ancBotLocal);
      const ancBlock = new THREE.Mesh(new THREE.BoxGeometry(5.8, ancH, 3.4), mat.llenroc);
      ancBlock.position.set(0, ancBotLocal + ancH * 0.5, az);
      ancBlock.castShadow = true;
      ancBlock.receiveShadow = true;
      suspBridge.add(ancBlock);
      const slopeCap = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.36, 3.7), mat.limestone);
      slopeCap.position.set(0, 0.68, az);
      slopeCap.rotation.x = dir * 0.22;
      suspBridge.add(slopeCap);
      for (const sx of [-1.95, 1.95]) {
        const splay = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.78, 1.15), mat.darkMetal);
        splay.position.set(sx, 0.8, dir * (anchorZ - 0.55));
        splay.rotation.x = dir * 0.42;
        suspBridge.add(splay);
      }
    }

    group.add(suspBridge);

    // Grounded South (-120.8, -404.0) & North (-119.8, -495.0) bluestone approach overlooks flush to bridge ends (0 PointLights)
    const approaches = [
      { x: -120.8, z: -404.0, rotY: 0, label: 'FALL CREEK · SUSPENSION BRIDGE' },
      { x: -119.8, z: -495.0, rotY: Math.PI, label: 'CORNELL HEIGHTS · FALL CREEK' },
    ];
    for (const ap of approaches) {
      const apDEM = sampleFootprintDEM(ap.x, ap.z, 7.2, 4.6, ap.rotY);
      const apDeckTop = Math.max(deckTopY, apDEM.maxDEM + 0.08);
      const apGroup = new THREE.Group();
      apGroup.position.set(ap.x, apDeckTop, ap.z);
      apGroup.rotation.y = ap.rotY;

      // Grounded bluestone overlook deck + deep Llenroc foundation plinth sunk >=2.5m below minDEM
      const plinthBotLocal = (apDEM.minDEM - 2.5) - apDeckTop;
      const plinthH = Math.max(2.4, -0.22 - plinthBotLocal);
      const apronPlinth = new THREE.Mesh(new THREE.BoxGeometry(7.0, plinthH, 4.4), mat.llenroc);
      apronPlinth.position.y = plinthBotLocal + plinthH * 0.5;
      apronPlinth.receiveShadow = true;
      apGroup.add(apronPlinth);
      const apronDeck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 4.6), mat.bluestone);
      apronDeck.position.y = -0.12;
      apronDeck.receiveShadow = true;
      apGroup.add(apronDeck);
      // Weathered limestone coping caps along approach overlook rim walls
      for (const sx of [-3.52, 3.52]) {
        const sideCoping = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 4.72), mat.limestone);
        sideCoping.position.set(sx, 0.04, 0);
        apGroup.add(sideCoping);
      }

      // Paired Llenroc stone gateway piers with limestone caps & dusk-responsive period globe lanterns (0 PointLights)
      for (const px of [-2.85, 2.85]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.4, 1.15), mat.llenroc);
        pier.position.set(px, 1.2, -1.5);
        pier.castShadow = true;
        apGroup.add(pier);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.22, 1.35), mat.limestone);
        cap.position.set(px, 2.5, -1.5);
        apGroup.add(cap);
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.14, 8), mat.darkMetal);
        collar.position.set(px, 2.66, -1.5);
        apGroup.add(collar);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), mat.lampGlobe);
        globe.position.set(px, 2.9, -1.5);
        apGroup.add(globe);
        const halo = new THREE.Mesh(new THREE.SphereGeometry(0.68, 8, 8), mat.lampHalo);
        halo.position.set(px, 2.9, -1.5);
        apGroup.add(halo);
        const weatherCap = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.2, 8), mat.darkMetal);
        weatherCap.position.set(px, 3.16, -1.5);
        apGroup.add(weatherCap);
      }

      // 3-sided black steel gorge rim safety railing with mid-rails (side runs + gorge-facing returns clear of portal)
      for (const sx of [-3.4, 3.4]) {
        const topSide = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 4.4), mat.darkMetal);
        topSide.position.set(sx, 1.32, 0.0);
        apGroup.add(topSide);
        const midSide = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 4.4), mat.darkMetal);
        midSide.position.set(sx, 0.72, 0.0);
        apGroup.add(midSide);
        for (const sz of [-2.15, -0.7, 0.75, 2.15]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.34, 6), mat.darkMetal);
          post.position.set(sx, 0.67, sz);
          apGroup.add(post);
        }
        // Gorge-facing return railing from outer corner to bridge portal edge (±1.85..±3.4)
        const retSign = Math.sign(sx);
        const retX = retSign * 2.62;
        const retTop = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 0.08), mat.darkMetal);
        retTop.position.set(retX, 1.32, -2.15);
        apGroup.add(retTop);
        const retMid = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.055, 0.055), mat.darkMetal);
        retMid.position.set(retX, 0.72, -2.15);
        apGroup.add(retMid);
        const retPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.34, 6), mat.darkMetal);
        retPost.position.set(retSign * 1.85, 0.67, -2.15);
        apGroup.add(retPost);
      }

      // Angled weathered-bronze gorge interpretive lectern plaque at local (-2.1, 0, -1.6), drainage curbs & Devonian shale rim boulders
      {
        const gLect = new THREE.Group();
        gLect.position.set(-2.1, 0, -1.6);
        gLect.rotation.y = 0.36;
        const gPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.98, 8), mat.darkMetal);
        gPost.position.y = 0.49;
        gLect.add(gPost);
        const gTex = getFittedSignTexture('FALL CREEK GORGE · SUSPENSION BRIDGE', '#282016', '#e9d3a0', 512, 160);
        const gMat = new THREE.MeshStandardMaterial({
          map: gTex,
          emissive: '#e9d3a0',
          emissiveMap: gTex,
          emissiveIntensity: 0.22,
          roughness: 0.38,
          metalness: 0.32,
        });
        signMaterials.push(gMat);
        const gBoard = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.36, 0.05), mat.bronze);
        gBoard.position.set(0, 1.0, 0);
        gBoard.rotation.x = -0.58;
        gLect.add(gBoard);
        const gFace = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.30), gMat);
        gFace.position.set(0, 1.02, 0.03);
        gFace.rotation.x = -0.58;
        gLect.add(gFace);
        apGroup.add(gLect);

        // Stepped limestone drainage curbs along outer approach edges
        for (const sx of [-3.68, 3.68]) {
          const dCurb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 4.86), mat.limestone);
          dCurb.position.set(sx, -0.08, 0);
          dCurb.receiveShadow = true;
          apGroup.add(dCurb);
        }
        const rearCurb = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.16, 0.24), mat.limestone);
        rearCurb.position.set(0, -0.06, 2.34);
        apGroup.add(rearCurb);

        // Instanced Devonian shale boulders grounded around Llenroc foundation skirts (sunk below apDEM.minDEM)
        const bOffsets = [
          [-4.1, -1.6, 1.15], [-4.2, 0.4, 0.95], [-3.9, 2.1, 1.05],
          [4.1, -1.5, 1.10], [4.2, 0.5, 0.90], [3.9, 2.0, 1.08],
          [-2.2, -2.6, 0.88], [2.2, -2.6, 0.92],
        ];
        const bInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.68, 0), mat.shale, bOffsets.length);
        const bCos = Math.cos(ap.rotY);
        const bSin = Math.sin(ap.rotY);
        const bDummy = new THREE.Object3D();
        bOffsets.forEach(([bx, bz, bs], idx) => {
          const wx = ap.x + bx * bCos + bz * bSin;
          const wz = ap.z - bx * bSin + bz * bCos;
          const localGround = Math.min(getH(wx, wz), apDEM.minDEM) - apDeckTop;
          bDummy.position.set(bx, localGround - 0.12, bz);
          bDummy.rotation.set(idx * 0.4, idx * 0.9, 0.15);
          bDummy.scale.set(bs * 1.25, bs * 0.68, bs);
          bDummy.updateMatrix();
          bInst.setMatrixAt(idx, bDummy.matrix);
        });
        bInst.instanceMatrix.needsUpdate = true;
        bInst.receiveShadow = true;
        apGroup.add(bInst);
      }

      group.add(apGroup);

      const dir = ap.rotY === 0 ? 1 : -1;
      addCornellSign(group, ap.x + 4.8 * dir, ap.z + 1.2 * dir, ap.rotY, ap.label);
      addCampusBench(group, ap.x - 5.2 * dir, ap.z + 1.0 * dir, ap.rotY + Math.PI / 2, true);
      if (ap.rotY === 0) {
        addBikeRack(group, ap.x + 5.2, ap.z + 4.4, 0, 3);
      }
    }
  }

  // =========================================================================
  // 12. EDDY STREET GATE (1896 ANDREW DICKSON WHITE MEMORIAL GATE)
  //     Architect William H. Miller — alternating reddish sandstone & Indiana
  //     limestone courses ("chocolate layer cake") + wrought-iron Ezra Cornell arch
  //     Located at top of Eddy St where it meets Cascadilla Place (x = -237.8, z = 631.5)
  // =========================================================================
  {
    const ex = -237.8;
    const ez = 631.5;
    const ey = getH(ex, ez);
    const gate = new THREE.Group();
    gate.position.set(ex, ey, ez);
    gate.rotation.y = 0.05; // aligned perpendicular to Eddy St roadway

    // Two monumental banded masonry piers flanking Eddy Street (clear 8.2m roadway opening)
    const courseCount = 9;
    const courseH = 0.56;
    for (const side of [-1, 1]) {
      const px = side * 4.85;

      // Deep grounded bluestone foundation plinth (extended downward 3.6m for downhill Eddy St grade)
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.35, 6.4, 2.35), mat.bluestone);
      base.position.set(px, -2.75, 0);
      base.receiveShadow = true;
      gate.add(base);

      // Alternating reddish Medina sandstone & pale Indiana limestone courses
      for (let c = 0; c < courseCount; c++) {
        const isRed = c % 2 === 0;
        const w = isRed ? 1.88 : 1.98;
        const block = new THREE.Mesh(
          new THREE.BoxGeometry(w, courseH - 0.03, w),
          isRed ? mat.sandstoneRed : mat.limestone
        );
        block.position.set(px, 0.72 + c * courseH, 0);
        block.castShadow = true;
        block.receiveShadow = true;
        gate.add(block);
      }

      // Stepped Indiana limestone cornice cap, pyramidal stone finial & bronze lantern
      const topY = 0.72 + courseCount * courseH;
      const cap1 = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.34, 2.38), mat.limestone);
      cap1.position.set(px, topY + 0.1, 0);
      cap1.castShadow = true;
      gate.add(cap1);
      const cap2 = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.95, 4), mat.sandstoneRed);
      cap2.rotation.y = Math.PI / 4;
      cap2.position.set(px, topY + 0.72, 0);
      gate.add(cap2);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), mat.bronze);
      finial.position.set(px, topY + 1.28, 0);
      gate.add(finial);
      // Weathered stone coping bevel & bronze commemorative plaque on each Eddy Street Gate pier
      const pierCoping = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.12, 2.48), mat.medinaStone);
      pierCoping.position.set(px, topY - 0.1, 0);
      gate.add(pierCoping);
      const gatePlaque = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.64, 0.86), mat.bronze);
      gatePlaque.position.set(px - side * 1.01, 2.15, 0);
      gate.add(gatePlaque);

      // Flanking banded stone wing walls & pedestrian outer pilasters (extended downward 3.6m into downhill grade)
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.5, 6.2, 0.92), mat.sandstoneRed);
      wing.position.set(px + side * 2.1, -0.65, 0.35);
      wing.rotation.y = -side * 0.22;
      wing.castShadow = true;
      gate.add(wing);
      const wingBand = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.34, 1.02), mat.limestone);
      wingBand.position.set(px + side * 2.1, 2.52, 0.35);
      wingBand.rotation.y = -side * 0.22;
      gate.add(wingBand);

      const outerPier = new THREE.Mesh(new THREE.BoxGeometry(1.18, 7.2, 1.18), mat.limestone);
      outerPier.position.set(px + side * 3.45, -0.25, 0.65);
      outerPier.castShadow = true;
      gate.add(outerPier);
      const outerCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.16, 8), mat.darkMetal);
      outerCollar.position.set(px + side * 3.45, 3.40, 0.65);
      gate.add(outerCollar);
      const outerLamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), mat.lampGlobe);
      outerLamp.position.set(px + side * 3.45, 3.64, 0.65);
      gate.add(outerLamp);
      const outerHalo = new THREE.Mesh(new THREE.SphereGeometry(0.68, 8, 8), mat.lampHalo);
      outerHalo.position.set(px + side * 3.45, 3.64, 0.65);
      outerHalo.castShadow = false;
      outerHalo.receiveShadow = false;
      gate.add(outerHalo);
      const outerCap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.22, 8), mat.darkMetal);
      outerCap.position.set(px + side * 3.45, 3.92, 0.65);
      gate.add(outerCap);

      // Grounded bluestone pedestrian sidewalk threshold apron & limestone curbs raised to local ground on each side
      const apronX = side * 7.4;
      const aWx = ex + apronX * Math.cos(0.05) + 0.25 * Math.sin(0.05);
      const aWz = ez - apronX * Math.sin(0.05) + 0.25 * Math.cos(0.05);
      const apronLift = Math.max(0, getH(aWx, aWz) - ey) + 0.04;
      const apron = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.8, 3.5), mat.bluestone);
      apron.position.set(apronX, apronLift - 1.86, 0.25);
      apron.receiveShadow = true;
      gate.add(apron);
      const innerCurb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 3.55), mat.limestone);
      innerCurb.position.set(apronX - side * 1.12, apronLift + 0.12, 0.25);
      gate.add(innerCurb);
      const outerCurb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 3.55), mat.limestone);
      outerCurb.position.set(apronX + side * 1.12, apronLift + 0.12, 0.25);
      gate.add(outerCurb);
      // Decorative wrought-iron pedestrian side-arch grille between main pier & outer pilaster above wing wall
      {
        const gGrp = new THREE.Group();
        gGrp.position.set(px + side * 2.1, 2.70, 0.35);
        gGrp.rotation.y = -side * 0.22;
        const gTop = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.055, 0.055), mat.darkMetal);
        gTop.position.set(0, 0.88, 0);
        gGrp.add(gTop);
        const gBot = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.045, 0.045), mat.darkMetal);
        gBot.position.set(0, 0.06, 0);
        gGrp.add(gBot);
        const gArch = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.036, 6, 16, Math.PI), mat.darkMetal);
        gArch.position.set(0, 0.88, 0);
        gGrp.add(gArch);
        for (let gi = -4; gi <= 4; gi++) {
          const gp = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.82, 0.028), mat.darkMetal);
          gp.position.set(gi * 0.24, 0.47, 0);
          gGrp.add(gp);
        }
        gate.add(gGrp);
      }
      // Grounded sandstone/limestone bench plinth flanking each pedestrian sidewalk apron
      {
        const benchX = apronX + side * 1.68;
        const bWx = ex + benchX * Math.cos(0.05) + 0.25 * Math.sin(0.05);
        const bWz = ez - benchX * Math.sin(0.05) + 0.25 * Math.cos(0.05);
        const bLift = Math.max(apronLift, Math.max(0, getH(bWx, bWz) - ey) + 0.04);
        const bPlinthH = 1.05;
        const bPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, bPlinthH, 1.72), mat.sandstoneRed);
        bPlinth.position.set(benchX, bLift + 0.42 - bPlinthH * 0.5, 0.25);
        bPlinth.castShadow = true;
        bPlinth.receiveShadow = true;
        gate.add(bPlinth);
        const bSeat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 1.84), mat.limestone);
        bSeat.position.set(benchX, bLift + 0.48, 0.25);
        bSeat.castShadow = true;
        bSeat.receiveShadow = true;
        gate.add(bSeat);
      }
    }

    // Cast-bronze scroll gussets flanking the overhead wrought-iron arch springlines
    for (const side of [-1, 1]) {
      const gussetBig = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.038, 6, 12), mat.bronze);
      gussetBig.position.set(side * 4.02, 5.22, 0);
      gate.add(gussetBig);
      const gussetSmall = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 6, 10), mat.bronze);
      gussetSmall.position.set(side * 4.18, 5.66, 0);
      gate.add(gussetSmall);
      const gussetBar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.08), mat.bronze);
      gussetBar.position.set(side * 4.14, 4.92, 0);
      gate.add(gussetBar);
    }

    // Ornate wrought-iron overhead arch spanning Eddy Street with central bronze Ezra Cornell medallion
    const ironArchLower = new THREE.Mesh(
      new THREE.TorusGeometry(4.65, 0.11, 8, 28, Math.PI),
      mat.darkMetal
    );
    ironArchLower.position.set(0, 4.9, 0);
    gate.add(ironArchLower);

    const ironArchUpper = new THREE.Mesh(
      new THREE.TorusGeometry(5.25, 0.09, 8, 28, Math.PI),
      mat.darkMetal
    );
    ironArchUpper.position.set(0, 4.9, 0);
    gate.add(ironArchUpper);

    // Radial wrought-iron scroll spokes between lower & upper arch rings
    for (let i = 1; i <= 9; i++) {
      const ang = (i / 10) * Math.PI;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 5), mat.darkMetal);
      spoke.position.set(Math.cos(ang) * 4.95, 4.9 + Math.sin(ang) * 4.95, 0);
      spoke.rotation.z = ang - Math.PI / 2;
      gate.add(spoke);
    }

    // Decorative wrought-iron scroll finials atop the upper arch shoulders & crown
    for (const ang of [Math.PI * 0.22, Math.PI * 0.78]) {
      const fx = Math.cos(ang) * 5.45;
      const fy = 4.9 + Math.sin(ang) * 5.45;
      const scrollRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 6, 12), mat.darkMetal);
      scrollRing.position.set(fx, fy, 0);
      gate.add(scrollRing);
      const spear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 6), mat.darkMetal);
      spear.position.set(fx, fy + 0.36, 0);
      gate.add(spear);
    }
    const crownSpear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.55, 6), mat.darkMetal);
    crownSpear.position.set(0, 11.08, 0);
    gate.add(crownSpear);

    // Central bronze Ezra Cornell medallion at the crown of the wrought-iron arch
    const medRim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.14, 16), mat.darkMetal);
    medRim.rotation.x = Math.PI / 2;
    medRim.position.set(0, 10.15, 0);
    gate.add(medRim);
    const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.18, 16), mat.bronze);
    medallion.rotation.x = Math.PI / 2;
    medallion.position.set(0, 10.15, 0);
    gate.add(medallion);

    // Ornate suspended dark-iron central arch hanging lantern beneath the medallion (local x=0, y=8.9, z=0)
    const chainRod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.58, 6), mat.darkMetal);
    chainRod.position.set(0, 9.48, 0);
    gate.add(chainRod);
    const lanternRoof = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.28, 6), mat.darkMetal);
    lanternRoof.position.set(0, 9.16, 0);
    gate.add(lanternRoof);
    const lanternBase = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 6), mat.darkMetal);
    lanternBase.position.set(0, 8.62, 0);
    lanternBase.rotation.x = Math.PI;
    gate.add(lanternBase);
    for (let li = 0; li < 6; li++) {
      const la = (li / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 4), mat.darkMetal);
      rib.position.set(Math.cos(la) * 0.25, 8.89, Math.sin(la) * 0.25);
      gate.add(rib);
    }
    const lanternGlobe = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.36, 6), mat.lampGlobe);
    lanternGlobe.position.set(0, 8.89, 0);
    gate.add(lanternGlobe);
    const lanternHalo = new THREE.Mesh(new THREE.SphereGeometry(0.88, 8, 8), mat.lampHalo);
    lanternHalo.position.set(0, 8.89, 0);
    lanternHalo.castShadow = false;
    lanternHalo.receiveShadow = false;
    gate.add(lanternHalo);

    // Carved Paduan motto bronze inscription tablets mounted on both east and west piers
    const mottoTex = getFittedSignTexture('EDDY GATE · A.D. WHITE · 1896', '#281f16', '#e8d4a2', 512, 92);
    const mottoMat = new THREE.MeshStandardMaterial({
      map: mottoTex,
      emissive: '#e8d4a2',
      emissiveMap: mottoTex,
      emissiveIntensity: 0.24,
      roughness: 0.45,
      metalness: 0.35,
    });
    signMaterials.push(mottoMat);
    const mottoPlaque = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.68, 0.12), mottoMat);
    mottoPlaque.position.set(4.85, 2.55, 1.02);
    gate.add(mottoPlaque);

    const departTex = getFittedSignTexture('SO ENTER · SO DEPART · 1896', '#281f16', '#e8d4a2', 512, 92);
    const departMat = new THREE.MeshStandardMaterial({
      map: departTex,
      emissive: '#e8d4a2',
      emissiveMap: departTex,
      emissiveIntensity: 0.24,
      roughness: 0.45,
      metalness: 0.35,
    });
    signMaterials.push(departMat);
    const departPlaque = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.68, 0.12), departMat);
    departPlaque.position.set(-4.85, 2.55, 1.02);
    gate.add(departPlaque);

    group.add(gate);
    addStonePlanter(group, ex + 8.6, ez + 3.2, 0);
    addStonePlanter(group, ex - 8.6, ez + 3.2, 0);
    // Paired Cornell street-pole banners flanking the Eddy Street Gate approach
    addCampusLamppost(group, ex - 6.8, ez + 5.2, 3.9, true);
    addCornellStreetBanner(group, ex - 6.8, ez + 5.2, 0.05, 'CORNELL · COLLEGETOWN');
    addCampusLamppost(group, ex + 6.8, ez + 5.2, 3.9, true);
    addCornellStreetBanner(group, ex + 6.8, ez + 5.2, 0.05, 'BIG RED · ITHACA');
    anchors.eddyGate = new THREE.Vector3(ex, ey + 1.6, ez + 6);
  }

  // =========================================================================
  // 13. STEWART AVENUE GORGE BRIDGE APPROACHES
  //     13a. Cascadilla Gorge Bridge North (-405.8, 487.5) & South (-416.2, 560.5)
  //          (Cleanly outside sector_sv_016 bridge deck & brick aprons)
  //     13b. Fall Creek Gorge Bridge South (-430.5, -452.0) & North (-425.2, -516.5)
  //          (Aligned with real OSM Fall Creek bridge portal; every pier & terrace
  //           individually DEM-grounded with zero floating or burial)
  // =========================================================================
  {
    const buildGroundedStewartPier = (apGroup, ap, ay, px, pierW, pierH, plaqueText) => {
      const cosR = Math.cos(ap.rotY);
      const sinR = Math.sin(ap.rotY);
      const pwx = ap.x + px * cosR;
      const pwz = ap.z - px * sinR;
      const pierDEM = getH(pwx, pwz);
      const baseLocalY = Math.max(0, pierDEM - ay);
      const plinthBotLocal = Math.min(pierDEM, ay) - ay - 2.5;
      const plinthTopLocal = baseLocalY + 0.25;
      const plinthH = Math.max(2.2, plinthTopLocal - plinthBotLocal);

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(pierW + 0.32, plinthH, pierW + 0.32), mat.bluestone);
      plinth.position.set(px, plinthBotLocal + plinthH * 0.5, 0);
      plinth.receiveShadow = true;
      apGroup.add(plinth);

      const pier = new THREE.Mesh(new THREE.BoxGeometry(pierW, pierH, pierW), mat.llenroc);
      pier.position.set(px, plinthTopLocal + pierH * 0.5, 0);
      pier.castShadow = true;
      apGroup.add(pier);

      const capY = plinthTopLocal + pierH + 0.13;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(pierW + 0.24, 0.26, pierW + 0.24), mat.limestone);
      cap.position.set(px, capY, 0);
      apGroup.add(cap);

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.16, 8), mat.darkMetal);
      collar.position.set(px, capY + 0.2, 0);
      apGroup.add(collar);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.27, 8, 8), mat.lampGlobe);
      globe.position.set(px, capY + 0.44, 0);
      apGroup.add(globe);
      const weatherCap = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.22, 8), mat.darkMetal);
      weatherCap.position.set(px, capY + 0.74, 0);
      apGroup.add(weatherCap);

      // Short Llenroc approach wingwall extending away from the bridge portal (-Z in local frame)
      const wingLen = 2.4;
      const wingZ = -pierW * 0.5 - wingLen * 0.5;
      const wwx = ap.x + px * cosR + wingZ * sinR;
      const wwz = ap.z - px * sinR + wingZ * cosR;
      const wingDEM = getH(wwx, wwz);
      const wingBotLocal = Math.min(wingDEM, pierDEM, ay) - ay - 2.5;
      const wingTopLocal = Math.max(plinthTopLocal + 1.15, wingDEM - ay + 1.05);
      const wingH = Math.max(2.0, wingTopLocal - wingBotLocal);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.68, wingH, wingLen), mat.llenroc);
      wing.position.set(px, wingBotLocal + wingH * 0.5, wingZ);
      wing.castShadow = true;
      wing.receiveShadow = true;
      apGroup.add(wing);
      const wingCap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.18, wingLen + 0.12), mat.limestone);
      wingCap.position.set(px, wingTopLocal + 0.09, wingZ);
      apGroup.add(wingCap);

      // Flush bronze gorge plaque on inner roadway-facing pier face
      if (plaqueText) {
        const signSide = px > 0 ? -1 : 1;
        const pTex = getFittedSignTexture(plaqueText, '#382a18', '#f0dcad', 384, 96);
        const pMat = new THREE.MeshStandardMaterial({
          map: pTex,
          emissive: '#f0dcad',
          emissiveMap: pTex,
          emissiveIntensity: 0.18,
          roughness: 0.42,
          metalness: 0.45,
        });
        signMaterials.push(pMat);
        const pFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.96), mat.bronze);
        pFrame.position.set(px + signSide * (pierW * 0.5 + 0.03), plinthTopLocal + pierH * 0.56, 0);
        apGroup.add(pFrame);
        const pFace = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.34), pMat);
        pFace.position.set(px + signSide * (pierW * 0.5 + 0.065), plinthTopLocal + pierH * 0.56, 0);
        pFace.rotation.y = signSide > 0 ? Math.PI / 2 : -Math.PI / 2;
        apGroup.add(pFace);
      }
    };

    const stewartCascadillaApproaches = [
      { x: -405.8, z: 487.5, rotY: 0.15, label: 'STEWART AVE · CASCADILLA GORGE', isNorth: true },
      { x: -416.2, z: 560.5, rotY: Math.PI + 0.15, label: 'CASCADILLA GORGE · OVERLOOK', isNorth: false },
    ];
    for (const ap of stewartCascadillaApproaches) {
      const ay = getH(ap.x, ap.z);
      const cosR = Math.cos(ap.rotY);
      const sinR = Math.sin(ap.rotY);
      const toWorld = (lx, lz) => [ap.x + lx * cosR + lz * sinR, ap.z - lx * sinR + lz * cosR];

      const apGroup = new THREE.Group();
      apGroup.position.set(ap.x, ay, ap.z);
      apGroup.rotation.y = ap.rotY;

      // Paired individually-grounded Llenroc stone gateway piers flanking Stewart Ave sidewalks (±7.6m)
      buildGroundedStewartPier(apGroup, ap, ay, -7.6, 1.32, 2.65, 'CASCADILLA GORGE');
      buildGroundedStewartPier(apGroup, ap, ay, 7.6, 1.32, 2.65, 'STEWART AVE BRIDGE');

      // East-side bluestone gorge-rim overlook terrace elevated cleanly above local DEM (zero burial!)
      const lookX = ap.isNorth ? 11.4 : -11.4;
      const [twx, twz] = toWorld(lookX, 0.6);
      const tDEM = sampleFootprintDEM(twx, twz, 5.4, 6.4, ap.rotY);
      const deckTopWorld = tDEM.maxDEM + 0.18;
      const deckTopLocal = deckTopWorld - ay;
      const plinthBotLocal = (tDEM.minDEM - 2.5) - ay;
      const plinthH = Math.max(2.8, (deckTopLocal - 0.24) - plinthBotLocal);

      const terracePlinth = new THREE.Mesh(new THREE.BoxGeometry(5.2, plinthH, 6.2), mat.llenroc);
      terracePlinth.position.set(lookX, plinthBotLocal + plinthH * 0.5, 0.6);
      terracePlinth.castShadow = true;
      terracePlinth.receiveShadow = true;
      apGroup.add(terracePlinth);
      const terraceDeck = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.26, 6.4), mat.bluestone);
      terraceDeck.position.set(lookX, deckTopLocal - 0.13, 0.6);
      terraceDeck.receiveShadow = true;
      apGroup.add(terraceDeck);

      // Black steel 3-sided gorge-rim safety railing with InstancedMesh balusters seated atop deckTopLocal
      const railTopY = deckTopLocal + 1.12;
      const railMidY = deckTopLocal + 0.62;
      const postMidY = deckTopLocal + 0.57;
      const balPositions = [];

      const rail = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.08, 0.08), mat.darkMetal);
      rail.position.set(lookX, railTopY, 3.55);
      apGroup.add(rail);
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.06, 0.06), mat.darkMetal);
      midRail.position.set(lookX, railMidY, 3.55);
      apGroup.add(midRail);
      for (const rx of [-2.45, 0, 2.45]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.15, 6), mat.darkMetal);
        post.position.set(lookX + rx, postMidY, 3.55);
        apGroup.add(post);
      }
      for (let bxOff = -2.25; bxOff <= 2.26; bxOff += 0.35) {
        balPositions.push([lookX + bxOff, postMidY, 3.55]);
      }
      for (const sx of [-2.45, 2.45]) {
        const sideTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 5.9), mat.darkMetal);
        sideTop.position.set(lookX + sx, railTopY, 0.6);
        apGroup.add(sideTop);
        const sideMid = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 5.9), mat.darkMetal);
        sideMid.position.set(lookX + sx, railMidY, 0.6);
        apGroup.add(sideMid);
        for (const rz of [-2.35, 0.6]) {
          const sPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.15, 6), mat.darkMetal);
          sPost.position.set(lookX + sx, postMidY, rz);
          apGroup.add(sPost);
        }
        for (let bzOff = -2.15; bzOff <= 3.35; bzOff += 0.38) {
          balPositions.push([lookX + sx, postMidY, bzOff]);
        }
      }
      const stewBalInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.032, 1.08, 0.032),
        mat.darkMetal,
        balPositions.length
      );
      const sbMat4 = new THREE.Matrix4();
      for (let i = 0; i < balPositions.length; i++) {
        const [bx, by, bz] = balPositions[i];
        sbMat4.makeTranslation(bx, by, bz);
        stewBalInst.setMatrixAt(i, sbMat4);
      }
      stewBalInst.instanceMatrix.needsUpdate = true;
      apGroup.add(stewBalInst);

      group.add(apGroup);

      // Re-seat overlook bench cleanly onto terrace deck top (zero burial!), plus sign & conifers
      const [bwx, bwz] = toWorld(lookX, -0.8);
      addCampusBench(group, bwx, bwz, ap.rotY + Math.PI / 2, false, deckTopWorld);
      if (ap.isNorth) {
        addCornellSign(group, ap.x + 11.6, ap.z - 5.2, 0.15, ap.label);
      }
      addEvergreenPine(group, ap.x + 16.5, ap.z + (ap.isNorth ? -2.0 : 2.0), 12.2, 2.7);
      addEvergreenPine(group, ap.x - 13.5, ap.z + (ap.isNorth ? -3.5 : 3.5), 11.6, 2.6);
    }

    // 13b. Stewart Avenue / Fall Creek Gorge Bridge South (-430.5, -452.0) & North (-425.2, -516.5 at real OSM bridge portal)
    const stewartFallCreek = [
      { x: -430.5, z: -452.0, rotY: -0.08, withSign: true },
      { x: -425.2, z: -516.5, rotY: Math.PI - 0.08, withSign: false },
    ];
    for (const ap of stewartFallCreek) {
      const ay = getH(ap.x, ap.z);
      const apGroup = new THREE.Group();
      apGroup.position.set(ap.x, ay, ap.z);
      apGroup.rotation.y = ap.rotY;

      // Ground every individual pier to its own world (wx, wz) DEM (zero floating at -46.58m SW pier!)
      buildGroundedStewartPier(apGroup, ap, ay, -7.4, 1.24, 2.5, 'FALL CREEK GORGE');
      buildGroundedStewartPier(apGroup, ap, ay, 7.4, 1.24, 2.5, 'STEWART AVE BRIDGE');

      group.add(apGroup);
      if (ap.withSign) {
        addCornellSign(group, ap.x + 10.6, ap.z + 3.2, -0.08, 'STEWART AVE · FALL CREEK GORGE');
        addCampusBench(group, ap.x + 10.2, ap.z - 1.5, Math.PI / 2, true);
      }
    }
  }

  // Single region-wide InstancedMesh for all West Campus House & CTB patio festoon bulbs (1 draw call, 0 PointLights)
  if (festoonBulbMatrices.length > 0) {
    const festoonInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.11, 6, 6),
      mat.festoonBulb,
      festoonBulbMatrices.length
    );
    festoonBulbMatrices.forEach((m, idx) => festoonInst.setMatrixAt(idx, m));
    festoonInst.instanceMatrix.needsUpdate = true;
    group.add(festoonInst);
  }

  // =========================================================================
  // ROUND 9 CRAFT: West Campus Houses, Baker Archway, Collegetown, Schwartz,
  // Myron Taylor & Eddy Gate Stone Landings, Bronze Plaques, Gothic Lanterns
  // & Seasonal Planter/Bench Pairs
  // =========================================================================
  const westSeasonalLeafMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e38,
    roughness: 0.84,
    metalness: 0.02,
    userData: { noBake: true, noFastMatte: true },
  });
  const westSeasonalBloomMat = new THREE.MeshStandardMaterial({
    color: 0xf4ece0,
    roughness: 0.72,
    metalness: 0.02,
    userData: { noBake: true, noFastMatte: true },
  });
  const westPlanterSoilMat = new THREE.MeshStandardMaterial({ color: 0x34281f, roughness: 0.96, metalness: 0.0 });
  const wLeafSpring = new THREE.Color(0x467a3c);
  const wLeafSummer = new THREE.Color(0x346432);
  const wLeafAutumn = new THREE.Color(0x8c4724);
  const wLeafWinter = new THREE.Color(0x3d544c);
  const wBloomSpring = new THREE.Color(0xf6ead6);
  const wBloomSummer = new THREE.Color(0xe8d9b8);
  const wBloomAutumn = new THREE.Color(0xa82020);
  const wBloomWinter = new THREE.Color(0xd8e2ec);

  {
    const r9West = new THREE.Group();
    r9West.name = 'WestCollegetownRound9Craft';

    const gPlinth = new THREE.CylinderGeometry(0.24, 0.30, 1.0, 8);
    const gPost = new THREE.CylinderGeometry(0.068, 0.095, 2.75, 8);
    const gCollar = new THREE.CylinderGeometry(0.115, 0.115, 0.09, 8);
    const gBracket = new THREE.BoxGeometry(0.54, 0.055, 0.055);
    const gScroll = new THREE.TorusGeometry(0.09, 0.018, 6, 10);
    const gStrut = new THREE.BoxGeometry(0.026, 0.50, 0.026);
    const gBulb = new THREE.CylinderGeometry(0.115, 0.088, 0.34, 8);
    const gHalo = new THREE.SphereGeometry(0.68, 10, 8);
    const gCap = new THREE.ConeGeometry(0.26, 0.22, 4);
    const gFinial = new THREE.ConeGeometry(0.055, 0.16, 6);
    const gLeafMain = new THREE.SphereGeometry(0.36, 9, 7);
    const gLeafSide = new THREE.SphereGeometry(0.24, 8, 6);
    const gBloom = new THREE.SphereGeometry(0.105, 7, 6);
    const gBenchLeg = new THREE.BoxGeometry(0.07, 0.48, 0.52);
    const gBenchBackPost = new THREE.BoxGeometry(0.055, 0.54, 0.055);
    const gBenchSlat = new THREE.BoxGeometry(1.76, 0.042, 0.115);
    const gBenchArmTop = new THREE.BoxGeometry(0.062, 0.038, 0.42);
    const gBenchArmFront = new THREE.BoxGeometry(0.05, 0.18, 0.05);
    const gBenchStretcher = new THREE.BoxGeometry(1.48, 0.042, 0.042);
    const gBenchCenterRib = new THREE.BoxGeometry(0.055, 0.06, 0.44);
    const gPlanterToe = new THREE.BoxGeometry(0.94, 0.09, 0.94);
    const gPlanterBody = new THREE.BoxGeometry(0.84, 0.56, 0.84);
    const gPlanterPanelFB = new THREE.BoxGeometry(0.56, 0.34, 0.032);
    const gPlanterPanelLR = new THREE.BoxGeometry(0.032, 0.34, 0.56);
    const gPlanterRim = new THREE.BoxGeometry(0.96, 0.09, 0.96);
    const gPlanterSoil = new THREE.BoxGeometry(0.74, 0.05, 0.74);
    const gPlaqueFrameW = new THREE.BoxGeometry(0.60, 0.05, 0.40);
    const gPlaquePlateW = new THREE.BoxGeometry(0.54, 0.018, 0.34);
    const gPlaqueStudW = new THREE.CylinderGeometry(0.015, 0.017, 0.018, 8);

    const addBoxW = (parent, w, h, d, m, x, y, z, cast = false, recv = true) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(x, y, z);
      mesh.castShadow = cast;
      mesh.receiveShadow = recv;
      parent.add(mesh);
      return mesh;
    };

    const gWestRailPost = new THREE.CylinderGeometry(0.024, 0.028, 1.0, 8);
    const gWestRailBar = new THREE.CylinderGeometry(0.026, 0.026, 1.0, 8);
    const gWestRailCap = new THREE.SphereGeometry(0.032, 8, 6);

    const addWestStairLanding = (cx, cz, w, d, rotY, steps = 2, lift = 0) => {
      const dem = sampleFootprintDEM(cx, cz, w + 0.7, d + steps * 0.35 + 0.5, rotY);
      const topY = dem.maxDEM + lift + 0.14;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const frontMaxGrade = (k) => {
        const lz = d * 0.5 + k * 0.34 + 0.05;
        let maxG = -Infinity;
        for (const lx of [-w * 0.5, 0, w * 0.5]) {
          const wx = cx + lx * cosR + lz * sinR;
          const wz = cz - lx * sinR + lz * cosR;
          const g = getH(wx, wz) + lift;
          if (g > maxG) maxG = g;
        }
        return maxG;
      };
      let n = steps;
      let riser = 0.14;
      while (n < 10) {
        riser = n > 6 ? 0.17 : 0.14;
        if (topY - n * riser <= frontMaxGrade(n) + 0.17) break;
        n++;
      }
      riser = n > 6 ? 0.17 : 0.14;
      const extCz = n * 0.17;
      const extDem = sampleFootprintDEM(
        cx + extCz * sinR,
        cz + extCz * cosR,
        w + 0.7,
        d + n * 0.34 + 0.5,
        rotY
      );
      const botY = Math.min(dem.minDEM, extDem.minDEM) - 0.52;
      const slabH = Math.max(0.66, topY - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      addBoxW(g, w, slabH, d, mat.bluestone, 0, (topY + botY) * 0.5, 0, false, true);
      addBoxW(g, w - 0.04, 0.022, 0.06, mat.bronze, 0, topY + 0.008, d * 0.5 - 0.04, false, false);
      for (let i = 1; i <= n; i++) {
        const sTop = topY - i * riser;
        const sH = Math.max(0.52, sTop - botY);
        const sz = d * 0.5 + i * 0.34 - 0.17;
        addBoxW(g, w, sH, 0.36, mat.bluestone, 0, (sTop + botY) * 0.5, sz, false, true);
        addBoxW(g, w - 0.04, 0.022, 0.055, mat.bronze, 0, sTop + 0.008, sz + 0.15, false, false);
      }
      const cheekLen = d + n * 0.34 + 0.12;
      const cheekZ = n * 0.17;
      const cheekTop = topY + 0.34;
      if (n >= 5) {
        const midStep = Math.floor(n / 2);
        const segs = [
          { z0: -d * 0.5 - 0.06, z1: d * 0.5, top: topY + 0.34 },
          { z0: d * 0.5, z1: d * 0.5 + midStep * 0.34, top: topY - midStep * riser + 0.34 },
          { z0: d * 0.5 + midStep * 0.34, z1: d * 0.5 + n * 0.34 + 0.06, top: topY - n * riser + 0.34 },
        ];
        const z0R = d * 0.5 - 0.04;
        const z1R = d * 0.5 + n * 0.34 - 0.04;
        const y0R = topY + 0.90;
        const y1R = topY - n * riser + 0.90;
        const railDz = z1R - z0R;
        const railDy = y1R - y0R;
        const railLen = Math.hypot(railDz, railDy);
        const railRotX = Math.atan2(railDz, railDy);
        const postSpecs = [
          { pz: z0R, pyTop: y0R, baseY: segs[0].top + 0.073 },
          { pz: d * 0.5 + midStep * 0.34 - 0.17, pyTop: y0R + ((d * 0.5 + midStep * 0.34 - 0.17 - z0R) / railDz) * railDy, baseY: segs[1].top + 0.073 },
          { pz: z1R, pyTop: y1R, baseY: segs[2].top + 0.073 },
        ];
        for (const side of [-1, 1]) {
          const wx = side * (w * 0.5 + 0.19);
          for (const seg of segs) {
            const slen = seg.z1 - seg.z0;
            const scz = (seg.z0 + seg.z1) * 0.5;
            const sh = Math.max(0.60, seg.top - botY);
            addBoxW(g, 0.34, sh, slen, mat.llenroc, wx, (seg.top + botY) * 0.5, scz, true, true);
            addBoxW(g, 0.40, 0.075, slen + 0.04, mat.limestone, wx, seg.top + 0.036, scz, false, true);
          }
          for (const ps of postSpecs) {
            const ph = Math.max(0.18, ps.pyTop - ps.baseY);
            const post = addShared(g, gWestRailPost, mat.bronze, wx, ps.baseY + ph * 0.5, ps.pz, true, true);
            post.scale.y = ph;
          }
          const bar = addShared(g, gWestRailBar, mat.bronze, wx, (y0R + y1R) * 0.5, (z0R + z1R) * 0.5, true, false);
          bar.scale.y = railLen;
          bar.rotation.x = railRotX;
          addShared(g, gWestRailCap, mat.bronze, wx, y0R, z0R, false, false);
          addShared(g, gWestRailCap, mat.bronze, wx, y1R, z1R, false, false);
        }
      } else {
        const cheekH = Math.max(0.88, cheekTop - botY);
        for (const side of [-1, 1]) {
          const wx = side * (w * 0.5 + 0.19);
          addBoxW(g, 0.34, cheekH, cheekLen, mat.llenroc, wx, (cheekTop + botY) * 0.5, cheekZ, true, true);
          addBoxW(g, 0.40, 0.075, cheekLen + 0.06, mat.limestone, wx, cheekTop + 0.036, cheekZ, false, true);
        }
      }
      r9West.add(g);
    };

    const addWestBronzePlaque = (cx, cz, rotY, legend, lift = 0) => {
      const dem = sampleFootprintDEM(cx, cz, 0.92, 0.76, rotY);
      const baseY = dem.maxDEM + lift;
      const botY = dem.minDEM - 0.52;
      const footH = Math.max(0.60, baseY + 0.14 - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      addBoxW(g, 0.84, footH, 0.64, mat.llenroc, 0, (baseY + 0.14 + botY) * 0.5, 0, true, true);
      addBoxW(g, 0.62, 0.86, 0.46, mat.llenroc, 0, baseY + 0.56, 0, true, true);
      addBoxW(g, 0.70, 0.09, 0.54, mat.limestone, 0, baseY + 1.02, 0, false, true);
      const lectern = new THREE.Group();
      lectern.position.set(0, baseY + 1.12, 0.02);
      lectern.rotation.x = 0.46;
      addShared(lectern, gPlaqueFrameW, mat.darkMetal, 0, 0, 0, true, true);
      const parts = String(legend).split('·').map((s) => s.trim()).filter(Boolean);
      const pTitle = parts[0] || legend;
      const pSub = parts.length > 2 ? parts[1] : (parts[1] && !/\d{4}/.test(parts[1]) ? parts[1] : 'CORNELL WEST CAMPUS');
      const pYear = parts.length > 2 ? parts[2] : (parts[1] && /\d{4}/.test(parts[1]) ? parts[1] : 'EST. 1865');
      const faceTex = makeWestBronzePlaqueTexture(pTitle, pSub, pYear);
      const faceMat = faceTex
        ? new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.42, metalness: 0.58 })
        : mat.bronze;
      addShared(lectern, gPlaquePlateW, faceMat, 0, 0.030, 0, false, false);
      for (const sx of [-0.265, 0.265]) {
        for (const sz of [-0.165, 0.165]) {
          addShared(lectern, gPlaqueStudW, mat.bronze, sx, 0.029, sz, false, false);
        }
      }
      g.add(lectern);
      r9West.add(g);
    };

    const addGothicLantern = (cx, cz, rotY = 0, lift = 0) => {
      const dem = sampleFootprintDEM(cx, cz, 0.68, 0.68, rotY);
      const baseY = dem.maxDEM + lift;
      const botY = dem.minDEM - 0.52;
      const plinthTop = baseY + 0.38;
      const plinthH = Math.max(0.90, plinthTop - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      const plinth = addShared(g, gPlinth, mat.llenroc, 0, (plinthTop + botY) * 0.5, 0, true, true);
      plinth.scale.y = plinthH;
      addShared(g, gCollar, mat.bronze, 0, plinthTop + 0.04, 0, false, true);
      addShared(g, gPost, mat.darkMetal, 0, plinthTop + 1.40, 0, true, true);
      addShared(g, gCollar, mat.bronze, 0, plinthTop + 2.42, 0, false, false);
      addShared(g, gBracket, mat.darkMetal, 0, plinthTop + 2.38, 0, false, false);
      addShared(g, gScroll, mat.darkMetal, -0.18, plinthTop + 2.26, 0, false, false);
      addShared(g, gScroll, mat.darkMetal, 0.18, plinthTop + 2.26, 0, false, false);
      const cageY = plinthTop + 2.98;
      addShared(g, gBulb, mat.lampGlobe, 0, cageY, 0, false, false);
      addShared(g, gHalo, mat.lampHalo, 0, cageY, 0, false, false);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addShared(g, gStrut, mat.darkMetal, sx * 0.145, cageY, sz * 0.145, false, false);
        }
      }
      const cap = addShared(g, gCap, mat.darkMetal, 0, cageY + 0.34, 0, false, false);
      cap.rotation.y = Math.PI / 4;
      addShared(g, gFinial, mat.bronze, 0, cageY + 0.50, 0, false, false);
      r9West.add(g);
    };

    const addWestPlanterBench = (cx, cz, rotY, lift = 0) => {
      const dem = sampleFootprintDEM(cx, cz, 4.5, 1.45, rotY);
      const padTop = dem.maxDEM + lift + 0.04;
      const botY = dem.minDEM - 0.52;
      const padH = Math.max(0.58, padTop - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      addBoxW(g, 4.4, padH, 1.38, mat.bluestone, 0, (padTop + botY) * 0.5, 0, false, true);
      for (const lx of [-0.74, 0.74]) {
        addShared(g, gBenchLeg, mat.darkMetal, lx, padTop + 0.24, 0.02, true, true);
        const bp = addShared(g, gBenchBackPost, mat.darkMetal, lx, padTop + 0.68, -0.22, false, true);
        bp.rotation.x = -0.18;
        addShared(g, gBenchArmFront, mat.darkMetal, lx, padTop + 0.57, 0.20, false, true);
        addShared(g, gBenchArmTop, mat.darkMetal, lx, padTop + 0.67, 0.0, false, true);
      }
      addShared(g, gBenchStretcher, mat.darkMetal, 0, padTop + 0.16, -0.02, false, true);
      addShared(g, gBenchCenterRib, mat.darkMetal, 0, padTop + 0.44, 0.02, false, true);
      for (let s = 0; s < 3; s++) {
        addShared(g, gBenchSlat, mat.wood, 0, padTop + 0.48, -0.12 + s * 0.145, true, true);
      }
      for (let b = 0; b < 2; b++) {
        const bSlat = addShared(g, gBenchSlat, mat.wood, 0, padTop + 0.69 + b * 0.16, -0.23 - b * 0.03, true, true);
        bSlat.rotation.x = Math.PI / 2 - 0.18;
      }
      for (const px of [-1.58, 1.58]) {
        addShared(g, gPlanterToe, mat.bluestone, px, padTop + 0.045, 0, false, true);
        addShared(g, gPlanterBody, mat.limestone, px, padTop + 0.34, 0, true, true);
        for (const s of [-1, 1]) {
          addShared(g, gPlanterPanelFB, mat.shale, px, padTop + 0.35, s * 0.415, false, true);
          addShared(g, gPlanterPanelLR, mat.shale, px + s * 0.415, padTop + 0.35, 0, false, true);
        }
        addShared(g, gPlanterRim, mat.limestone, px, padTop + 0.65, 0, false, true);
        addShared(g, gPlanterSoil, westPlanterSoilMat, px, padTop + 0.67, 0, false, true);
        const leafC = addShared(g, gLeafMain, westSeasonalLeafMat, px, padTop + 0.86, 0, true, true);
        leafC.scale.set(1.05, 0.78, 1.05);
        addShared(g, gLeafSide, westSeasonalLeafMat, px - 0.22, padTop + 0.79, 0.18, false, true);
        addShared(g, gLeafSide, westSeasonalLeafMat, px + 0.22, padTop + 0.79, -0.16, false, true);
        addShared(g, gBloom, westSeasonalBloomMat, px - 0.16, padTop + 1.02, 0.14, false, false);
        addShared(g, gBloom, westSeasonalBloomMat, px + 0.18, padTop + 1.00, -0.12, false, false);
        addShared(g, gBloom, westSeasonalBloomMat, px, padTop + 1.08, -0.02, false, false);
      }
      r9West.add(g);
    };

    // --- West Campus Houses & Baker Archway / Flagpole Plaza ---
    const westLandings = [
      [-258.5, -35.0, 4.2, 2.0, Math.PI / 2, 2, 0],
      [-265.0, -28.2, 4.2, 2.0, 0, 2, 0],
      [-281.5, -101.3, 4.4, 2.0, Math.PI / 2, 2, 0],
      [-351.0, -34.0, 3.8, 1.8, Math.PI / 2, 2, 0],
      [-322.5, -3.0, 3.8, 1.8, Math.PI / 2, 2, 0],
      [-283.5, 142.0, 4.0, 1.8, Math.PI, 2, 0],
    ];
    for (const [x, z, w, d, r, st, lift] of westLandings) addWestStairLanding(x, z, w, d, r, st, lift);

    addWestBronzePlaque(-348.5, -27.5, 0.3, 'WEST CAMPUS HOUSE SYSTEM', 0);
    addWestBronzePlaque(-279.5, -96.5, Math.PI / 2, 'BAKER TOWER & ARCHWAY · 1915', 0);

    const westLanterns = [
      [-282.5, -97.6, 0], [-282.5, -105.0, 0],
      [-355.5, -86.0, 0], [-350.0, -29.5, 0],
      [-321.0, 1.5, 0], [-314.0, 155.0, 0],
      [-367.5, 142.0, 0], [-286.5, 143.5, 0],
    ];
    for (const [x, z, r] of westLanterns) addGothicLantern(x, z, r, 0);

    const westBenches = [
      [-259.5, -41.0, Math.PI / 2],
      [-354.5, -80.5, 0],
      [-347.5, -40.5, Math.PI],
      [-366.5, 136.0, 0],
    ];
    for (const [x, z, r] of westBenches) addWestPlanterBench(x, z, r, 0);

    // --- Collegetown (CTB), Schwartz Center, Myron Taylor & Eddy Street Gate ---
    const ctownLandings = [
      [-112.0, 506.2, 4.4, 2.0, 0, 2, 0.16],
      [-108.0, 583.5, 4.6, 2.0, Math.PI, 2, 0.16],
      [-244.6, 626.8, 3.2, 1.8, 0.05, 2, 0.16],
      [-231.0, 626.8, 3.2, 1.8, 0.05, 2, 0.16],
    ];
    for (const [x, z, w, d, r, st, lift] of ctownLandings) addWestStairLanding(x, z, w, d, r, st, lift);

    addWestBronzePlaque(-107.2, 505.5, 0, 'MYRON TAYLOR HALL · CORNELL LAW', 0.14);
    addWestBronzePlaque(-231.2, 636.2, -0.4, 'EDDY STREET GATE · A.D. WHITE MEMORIAL 1896', 0.14);

    const ctownLanterns = [
      [-116.5, 505.6, 0], [-107.5, 505.6, 0],
      [-114.5, 584.0, 0], [-101.5, 584.0, 0],
      [-244.6, 635.2, 0.05], [-231.0, 635.2, 0.05],
      [-117.2, 650.5, 0], [-98.8, 650.5, 0],
    ];
    for (const [x, z, r] of ctownLanterns) addGothicLantern(x, z, r, 0.14);

    const ctownBenches = [
      [-121.5, 505.0, 0],
      [-118.5, 656.5, Math.PI / 2],
      [-245.5, 621.5, 0.05],
    ];
    for (const [x, z, r] of ctownBenches) addWestPlanterBench(x, z, r, 0.14);

    group.add(r9West);
  }

  // Region-wide continuous golden-hour & night emissive response for windows, lamp globes, festoon bulbs, storefronts & backlit signs
  const westLampHaloBase = new THREE.Color(0xffd27a);
  const westLampHaloDusk = new THREE.Color(0xffa436);
  const westLampGlobeBase = new THREE.Color('#ffd27a');
  const westLampGlobeDusk = new THREE.Color('#ff9d34');
  const westSpriteBase = new THREE.Color(0xffd28a);
  const westSpriteDusk = new THREE.Color(0xff9a34);
  const westWarmGlowBase = new THREE.Color(0xffb84d);
  const westWarmGlowDusk = new THREE.Color(0xff841c);
  const westStorefrontBase = new THREE.Color(0xffbe55);
  const westStorefrontDusk = new THREE.Color(0xff861e);
  const westGothicBase = new THREE.Color(0xffd280);
  const westGothicDusk = new THREE.Color(0xff8e24);
  const westBrickStoreBase = new THREE.Color(0xffd080);
  const westBrickStoreDusk = new THREE.Color(0xff8c22);
  const westCloisterBase = new THREE.Color(0xffb355);
  const westCloisterDusk = new THREE.Color(0xff861e);
  const westCafeBase = new THREE.Color(0xffffff);
  const westCafeDusk = new THREE.Color(0xffb066);

  if (Array.isArray(ctx.animatables)) {
    ctx.animatables.push({
      update(_t, dt = 0, state = {}) {
        const weatherStr = state && state.weather ? String(state.weather).toLowerCase() : 'clear';
        const isRain = weatherStr.includes('rain') || weatherStr.includes('storm');
        const glow = computeContinuousGlow(state);
        const duskWarmth = computeDuskWarmth(state);
        const duskSeg = Math.min(1, glow / 0.62);
        const nightSeg = glow > 0.62 ? Math.min(1, (glow - 0.62) / 0.38) : 0;
        const alpha = dt > 0 ? Math.min(1, dt * 6) : 1;
        const lerpTo = (cur, target) => cur + (target - cur) * alpha;
        const wetTarget = isRain ? 1 : 0;
        const snowTarget = weatherStr === 'winter' ? 0.92 : (state && state.season === 'winter' ? 0.62 : 0.0);
        westWindowUniforms.uNightGlow.value = lerpTo(westWindowUniforms.uNightGlow.value, glow);
        westWindowUniforms.uRainWet.value = lerpTo(westWindowUniforms.uRainWet.value, wetTarget);
        westWindowUniforms.uDuskWarmth.value = lerpTo(westWindowUniforms.uDuskWarmth.value, duskWarmth);
        westStoneWeatherUniforms.uStoneWet.value = lerpTo(westStoneWeatherUniforms.uStoneWet.value, wetTarget);
        westStoneWeatherUniforms.uStoneSnow.value = lerpTo(westStoneWeatherUniforms.uStoneSnow.value, snowTarget);
        mat.lampHalo.color.copy(westLampHaloBase).lerp(westLampHaloDusk, duskWarmth * 0.65);
        mat.lampGlobe.emissive.copy(westLampGlobeBase).lerp(westLampGlobeDusk, duskWarmth * 0.65);
        warmGlowSpriteMat.color.copy(westSpriteBase).lerp(westSpriteDusk, duskWarmth * 0.65);
        mat.warmGlow.emissive.copy(westWarmGlowBase).lerp(westWarmGlowDusk, duskWarmth * 0.65);
        storefrontGlowMat.emissive.copy(westStorefrontBase).lerp(westStorefrontDusk, duskWarmth * 0.65);
        gothicFacadeMat.emissive.copy(westGothicBase).lerp(westGothicDusk, duskWarmth * 0.65);
        cloisterUplightMat.emissive.copy(westCloisterBase).lerp(westCloisterDusk, duskWarmth * 0.65);
        cafeInteriorMats.cafe.emissive.copy(westCafeBase).lerp(westCafeDusk, duskWarmth * 0.65);
        cafeInteriorMats.noodle.emissive.copy(cafeInteriorMats.cafe.emissive);
        cafeInteriorMats.books.emissive.copy(cafeInteriorMats.cafe.emissive);
        brickStoreMat.emissive.copy(westBrickStoreBase).lerp(westBrickStoreDusk, duskWarmth * 0.65);
        const warmGlowTarget = glow <= 0.62 ? 0.12 + (0.68 - 0.12) * duskSeg : 0.68 + (1.02 - 0.68) * nightSeg;
        mat.warmGlow.emissiveIntensity = lerpTo(mat.warmGlow.emissiveIntensity, warmGlowTarget);
        mat.lampGlobe.emissiveIntensity = lerpTo(mat.lampGlobe.emissiveIntensity, 0.18 + (1.42 - 0.18) * glow);
        const lampHaloTarget = glow <= 0.62 ? 0.18 * duskSeg : 0.18 + (0.28 - 0.18) * nightSeg;
        mat.lampHalo.opacity = lerpTo(mat.lampHalo.opacity, lampHaloTarget);
        const spriteTarget = glow <= 0.62 ? 0.20 * duskSeg : 0.20 + (0.34 - 0.20) * nightSeg;
        warmGlowSpriteMat.opacity = lerpTo(warmGlowSpriteMat.opacity, spriteTarget);
        const cloisterTarget = glow <= 0.62 ? 0.04 + (0.52 - 0.04) * duskSeg : 0.52 + (0.86 - 0.52) * nightSeg;
        cloisterUplightMat.emissiveIntensity = lerpTo(cloisterUplightMat.emissiveIntensity, cloisterTarget);
        mat.festoonBulb.emissiveIntensity = lerpTo(mat.festoonBulb.emissiveIntensity, 0.12 + (1.48 - 0.12) * glow);
        const storefrontTarget = glow <= 0.62 ? 0.14 + (0.72 - 0.14) * duskSeg : 0.72 + (1.06 - 0.72) * nightSeg;
        storefrontGlowMat.emissiveIntensity = lerpTo(storefrontGlowMat.emissiveIntensity, storefrontTarget);
        const interiorTarget = 0.14 + (0.92 - 0.14) * glow;
        cafeInteriorMats.cafe.emissiveIntensity = lerpTo(cafeInteriorMats.cafe.emissiveIntensity, interiorTarget);
        cafeInteriorMats.noodle.emissiveIntensity = lerpTo(cafeInteriorMats.noodle.emissiveIntensity, interiorTarget);
        cafeInteriorMats.books.emissiveIntensity = lerpTo(cafeInteriorMats.books.emissiveIntensity, interiorTarget);
        const spillTarget = glow <= 0.62 ? 0.16 * duskSeg : 0.16 + (0.24 - 0.16) * nightSeg;
        storefrontSpillMat.opacity = lerpTo(storefrontSpillMat.opacity, spillTarget);
        const gothicTarget = glow <= 0.62 ? 0.06 + (0.56 - 0.06) * duskSeg : 0.56 + (0.90 - 0.56) * nightSeg;
        gothicFacadeMat.emissiveIntensity = lerpTo(gothicFacadeMat.emissiveIntensity, gothicTarget);
        const brickTarget = glow <= 0.62 ? 0.05 + (0.52 - 0.05) * duskSeg : 0.52 + (0.86 - 0.52) * nightSeg;
        brickStoreMat.emissiveIntensity = lerpTo(brickStoreMat.emissiveIntensity, brickTarget);
        const signTarget = 0.16 + (0.86 - 0.16) * glow;
        for (const sm of signMaterials) {
          sm.emissiveIntensity = lerpTo(sm.emissiveIntensity, signTarget);
        }
        const seasonStr = state && state.season ? String(state.season).toLowerCase() : 'summer';
        const targetLeaf = seasonStr === 'winter'
          ? wLeafWinter
          : (seasonStr === 'autumn' ? wLeafAutumn : (seasonStr === 'spring' ? wLeafSpring : wLeafSummer));
        const targetBloom = seasonStr === 'winter'
          ? wBloomWinter
          : (seasonStr === 'autumn' ? wBloomAutumn : (seasonStr === 'spring' ? wBloomSpring : wBloomSummer));
        westSeasonalLeafMat.color.lerp(targetLeaf, alpha);
        westSeasonalBloomMat.color.lerp(targetBloom, alpha);
      },
    });
  }

  // Scale UVs on all mat.llenroc meshes so one ashlar tile covers 4 m
  {
    const processedLlenrocGeos = new Set();
    group.traverse((obj) => {
      if (!obj.isMesh || obj.material !== mat.llenroc || !obj.geometry) return;
      const geo = obj.geometry;
      if (processedLlenrocGeos.has(geo)) return;
      processedLlenrocGeos.add(geo);
      const uv = geo.attributes && geo.attributes.uv;
      if (!uv) return;

      if (geo.type === 'BoxGeometry' && geo.parameters) {
        const w = geo.parameters.width ?? 1;
        const h = geo.parameters.height ?? 1;
        const d = geo.parameters.depth ?? 1;
        // 6 faces x 4 vertices in order +x, -x, +y, -y, +z, -z
        const faceScales = [
          [d / 4, h / 4],
          [d / 4, h / 4],
          [w / 4, d / 4],
          [w / 4, d / 4],
          [w / 4, h / 4],
          [w / 4, h / 4],
        ];
        if (uv.count === 24) {
          for (let f = 0; f < 6; f++) {
            const [su, sv] = faceScales[f];
            for (let v = 0; v < 4; v++) {
              const idx = f * 4 + v;
              uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
            }
          }
          uv.needsUpdate = true;
        }
      } else if (geo.type === 'CylinderGeometry' && geo.parameters) {
        const r = geo.parameters.radiusBottom ?? 1;
        const h = geo.parameters.height ?? 1;
        const su = (2 * Math.PI * r) / 4;
        const sv = h / 4;
        for (let i = 0; i < uv.count; i++) {
          uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
        }
        uv.needsUpdate = true;
      } else if (geo.type === 'ExtrudeGeometry') {
        for (let i = 0; i < uv.count; i++) {
          uv.setXY(i, uv.getX(i) * 0.25, uv.getY(i) * 0.25);
        }
        uv.needsUpdate = true;
      }
    });
  }

  return { group, anchors };
}
