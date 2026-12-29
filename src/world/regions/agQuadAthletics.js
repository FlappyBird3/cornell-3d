import * as THREE from 'three';

function createSignMaterial(ctx, text, bg, fg, w = 512, h = 128, emissiveIntensity = 0.35) {
  let tex = null;
  if (h > w && typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = fg;
    g.lineWidth = Math.max(4, Math.round(w * 0.035));
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = fg;
    g.fillRect(18, 22, w - 36, 8);
    g.fillRect(18, h - 30, w - 36, 8);
    const words = text.split(/\s+/).filter(Boolean);
    const lines = [];
    for (const word of words) {
      if (lines.length > 0 && (lines[lines.length - 1] + ' ' + word).length <= 9) {
        lines[lines.length - 1] += ' ' + word;
      } else {
        lines.push(word);
      }
    }
    const maxLineLen = Math.max(4, ...lines.map((l) => l.length));
    const fontSize = Math.min(Math.floor((w - 36) / (maxLineLen * 0.62)), Math.floor((h - 90) / Math.max(1, lines.length) * 0.68));
    g.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const lineStep = (h - 96) / Math.max(1, lines.length);
    for (let i = 0; i < lines.length; i++) {
      g.fillText(lines[i], w / 2, 48 + lineStep * (i + 0.5));
    }
    tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
  } else {
    w = Math.max(w, Math.ceil(text.length * Math.round(h * 0.36) * 0.6 + 48));
    if (ctx && typeof ctx.makeSignTexture === 'function') {
      tex = ctx.makeSignTexture(text, bg, fg, w, h);
    }
  }
  if (tex) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.MeshStandardMaterial({
    map: tex || null,
    color: tex ? 0xffffff : bg,
    emissive: new THREE.Color(tex ? 0xffffff : fg),
    emissiveMap: tex || null,
    emissiveIntensity,
    roughness: 0.45,
    metalness: 0.05,
  });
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

function placeMesh(parent, geometry, material, x = 0, y = 0, z = 0, shadow = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  if (shadow) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }
  parent.add(mesh);
  return mesh;
}

function scaleBoxUV(geo, w, h, d, metresPerTile = 2.4, mat = null) {
  const uv = geo.attributes.uv;
  if (!uv || uv.count < 24) return geo;
  const refTex = mat && (mat.map || mat.bumpMap || mat.roughnessMap);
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
}

function placeScaledBox(parent, w, h, d, mat, x = 0, y = 0, z = 0, metresPerTile = 2.4, shadow = true) {
  return placeMesh(parent, scaleBoxUV(new THREE.BoxGeometry(w, h, d), w, h, d, metresPerTile, mat), mat, x, y, z, shadow);
}

const agGlassUniforms = {
  uNightGlow: { value: 0 },
  uRainWet: { value: 0 },
  uDuskWarmth: { value: 0 },
};

const agStoneWeatherUniforms = {
  uStoneWet: { value: 0 },
  uStoneSnow: { value: 0 },
};

function softenHalo(mat) {
  mat.customProgramCacheKey = () => 'cornell-ag-soft-halo-v1';
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHaloN;\nvarying vec3 vHaloV;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvHaloN = normalize(normalMatrix * normal);\nvHaloV = normalize(-mvPosition.xyz);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHaloN;\nvarying vec3 vHaloV;')
      .replace('#include <opaque_fragment>', 'float haloF = clamp(dot(normalize(vHaloN), normalize(vHaloV)), 0.0, 1.0);\ndiffuseColor.a *= haloF * haloF * haloF;\n#include <opaque_fragment>');
  };
  mat.needsUpdate = true;
}

function softenBeam(mat) {
  mat.customProgramCacheKey = () => 'cornell-ag-soft-beam-v1';
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vBeamUv;\nvarying vec3 vBeamN;\nvarying vec3 vBeamV;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvBeamUv = uv;\nvBeamN = normalize(normalMatrix * normal);\nvBeamV = normalize(-mvPosition.xyz);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vBeamUv;\nvarying vec3 vBeamN;\nvarying vec3 vBeamV;')
      .replace('#include <opaque_fragment>', 'float beamLen = smoothstep(0.0, 0.72, vBeamUv.y) * smoothstep(1.0, 0.90, vBeamUv.y);\nfloat beamEdge = abs(dot(normalize(vBeamN), normalize(vBeamV)));\ndiffuseColor.a *= beamLen * beamEdge * beamEdge;\n#include <opaque_fragment>');
  };
  mat.needsUpdate = true;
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

function patchStoneWeather(mat, key) {
  mat.customProgramCacheKey = () => 'cornell-ag-stone-v1-' + key;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uStoneWet = agStoneWeatherUniforms.uStoneWet;
    sh.uniforms.uStoneSnow = agStoneWeatherUniforms.uStoneSnow;
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vStWPos;\nvarying vec3 vStWNorm;'
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 stWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          stWp = instanceMatrix * stWp;
        #endif
        stWp = modelMatrix * stWp;
        vStWPos = stWp.xyz;
        mat3 stNm = mat3(modelMatrix);
        #ifdef USE_INSTANCING
          stNm = stNm * mat3(instanceMatrix);
        #endif
        vStWNorm = normalize(stNm * objectNormal);`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uStoneWet;
        uniform float uStoneSnow;
        varying vec3 vStWPos;
        varying vec3 vStWNorm;
        float stHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float stNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = stHash(i);
          float b = stHash(i + vec2(1.0, 0.0));
          float c = stHash(i + vec2(0.0, 1.0));
          float d = stHash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec3 stN = normalize(vStWNorm);
        float stMacro = stNoise(vStWPos.xz * 0.125 + vec2(vStWPos.y * 0.11, -vStWPos.y * 0.09));
        diffuseColor.rgb *= (0.94 + 0.12 * stMacro);
        float stDampNoise = stNoise(vStWPos.xz * 0.35 + vec2(0.0, vStWPos.y * 0.25));
        float stDampBand = (1.0 - smoothstep(0.0, 1.15, mod(vStWPos.y + stDampNoise * 1.6, 5.2))) * (1.0 - abs(stN.y));
        diffuseColor.rgb *= (1.0 - 0.09 * stDampBand * (0.55 + 0.45 * uStoneWet));
        float stVert = smoothstep(0.35, 0.85, 1.0 - abs(stN.y));
        float stStreakCoord = (abs(stN.x) > abs(stN.z)) ? vStWPos.z : vStWPos.x;
        float stStreak = stNoise(vec2(stStreakCoord * 1.85, vStWPos.y * 0.22));
        float stStreakMask = smoothstep(0.54, 0.88, stStreak) * stVert;
        diffuseColor.rgb *= (1.0 - stStreakMask * (0.04 + 0.10 * uStoneWet));
        float stWetMask = clamp(uStoneWet * (0.65 + 0.35 * smoothstep(-0.1, 0.85, stN.y) + 0.20 * stStreakMask), 0.0, 1.0);
        diffuseColor.rgb *= mix(1.0, 0.78, stWetMask);
        float stSnowNoise = stNoise(vStWPos.xz * 0.45) * 0.65 + stNoise(vStWPos.xz * 1.6) * 0.35;
        float stSnowEdge = smoothstep(0.58, 0.78, stN.y + (stSnowNoise - 0.5) * 0.18);
        float stSnowCov = clamp(uStoneSnow * stSnowEdge, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.91, 0.94, 0.98), stSnowCov * 0.88);`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.35, stWetMask * 0.92);
        roughnessFactor = mix(roughnessFactor, 0.88, stSnowCov * 0.85);`
      );
  };
  mat.needsUpdate = true;
}

function makeAgBronzePlaqueTexture(title, subtitle = '', year = '') {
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

  let seed = 1906;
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

function makeMasonryTexture(baseHex, seamHex, courseH = 16, jointW = 32, jitter = 10, w = 256, h = 256) {
  if (typeof document === 'undefined') return { map: null, bumpMap: null, roughnessMap: null };
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  const bc = document.createElement('canvas');
  bc.width = w;
  bc.height = h;
  const bg = bc.getContext('2d');
  const rc = document.createElement('canvas');
  rc.width = w;
  rc.height = h;
  const rg = rc.getContext('2d');
  if (!g || !bg || !rg) return { map: null, bumpMap: null, roughnessMap: null };

  const scale = Math.max(1, Math.round(w / 128));
  const cH = courseH * scale;
  const jW = jointW * scale;
  const seam = Math.max(1.5, 1.2 * scale);
  const bevel = Math.max(1.5, 1.25 * scale);

  g.fillStyle = baseHex;
  g.fillRect(0, 0, w, h);
  bg.fillStyle = '#242424';
  bg.fillRect(0, 0, w, h);
  rg.fillStyle = '#f4f4f4';
  rg.fillRect(0, 0, w, h);

  const baseCol = new THREE.Color(baseHex);
  const r0 = Math.round(baseCol.r * 255);
  const g0 = Math.round(baseCol.g * 255);
  const b0 = Math.round(baseCol.b * 255);
  let seed = 17;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let row = 0; row * cH < h; row++) {
    const y = row * cH;
    const offset = (row % 2) * (jW * 0.5);
    for (let x = -jW; x < w + jW; x += jW) {
      const n = rand();
      const d = Math.round((n - 0.5) * jitter * 2);
      const cr = Math.max(0, Math.min(255, r0 + d));
      const cg = Math.max(0, Math.min(255, g0 + d));
      const cb = Math.max(0, Math.min(255, b0 + d));
      const bx = x + offset + seam;
      const by = y + seam;
      const bw = Math.max(1, jW - seam * 1.5);
      const bh = Math.max(1, cH - seam * 1.5);

      g.fillStyle = `rgb(${cr},${cg},${cb})`;
      g.fillRect(bx, by, bw, bh);
      // Chiseled top/left bevel highlight & bottom/right shadow undercut
      g.fillStyle = 'rgba(255,248,236,0.18)';
      g.fillRect(bx, by, bw, bevel);
      g.fillRect(bx, by, bevel, bh);
      g.fillStyle = 'rgba(18,14,12,0.24)';
      g.fillRect(bx, by + bh - bevel, bw, bevel);
      g.fillRect(bx + bw - bevel, by, bevel, bh);
      // Vertical mortar seam
      g.fillStyle = seamHex;
      g.fillRect(x + offset, y, seam, cH);

      const bv = 144 + Math.floor(n * 54);
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(bx, by, bw, bh);
      bg.fillStyle = 'rgb(242,242,242)';
      bg.fillRect(bx, by, bw, bevel);
      bg.fillRect(bx, by, bevel, bh);
      bg.fillStyle = 'rgb(98,98,98)';
      bg.fillRect(bx, by + bh - bevel, bw, bevel);
      bg.fillRect(bx + bw - bevel, by, bevel, bh);

      const rv = 172 + Math.floor((1 - n) * 44);
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(bx, by, bw, bh);
    }
    g.fillStyle = seamHex;
    g.fillRect(0, y, w, seam);
  }
  // Mineral grain speckle
  for (let i = 0; i < 220; i++) {
    const gx = Math.floor(rand() * w);
    const gy = Math.floor(rand() * h);
    const gw = 1 + Math.floor(rand() * 4);
    const gh = 1 + Math.floor(rand() * 3);
    g.fillStyle = i % 3 === 0 ? 'rgba(22,18,16,0.13)' : 'rgba(252,248,240,0.08)';
    g.fillRect(gx, gy, gw, gh);
    if (i % 2 === 0) {
      bg.fillStyle = i % 4 === 0 ? 'rgba(110,110,110,0.22)' : 'rgba(232,232,232,0.18)';
      bg.fillRect(gx, gy, gw, gh);
    }
  }
  // Subtle vertical rain-wash streaks
  for (let s = 0; s < 14; s++) {
    const rx = Math.floor(rand() * w);
    const ry = Math.floor(rand() * (h * 0.45));
    const rw = 2 + Math.floor(rand() * 4);
    const rh = Math.floor(h * (0.25 + rand() * 0.45));
    const rGrad = g.createLinearGradient(0, ry, 0, ry + rh);
    rGrad.addColorStop(0, 'rgba(28,24,20,0.16)');
    rGrad.addColorStop(1, 'rgba(28,24,20,0)');
    g.fillStyle = rGrad;
    g.fillRect(rx, ry, rw, rh);
    rg.fillStyle = 'rgba(230,230,230,0.16)';
    rg.fillRect(rx, ry, rw, rh);
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bc);
  const roughnessMap = new THREE.CanvasTexture(rc);
  for (const t of [map, bumpMap, roughnessMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 3);
    t.anisotropy = 4;
  }
  return { map, bumpMap, roughnessMap };
}

function makeAgSurfaceMaps(kind, w = 128, h = 128, repX = 3, repY = 3) {
  if (typeof document === 'undefined') return { bumpMap: null, roughnessMap: null };
  const bc = document.createElement('canvas');
  bc.width = w;
  bc.height = h;
  const bg = bc.getContext('2d');
  const rc = document.createElement('canvas');
  rc.width = w;
  rc.height = h;
  const rg = rc.getContext('2d');
  if (!bg || !rg) return { bumpMap: null, roughnessMap: null };

  let seed = kind.charCodeAt(0) * 113 + kind.length * 41;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (kind === 'granite') {
    bg.fillStyle = '#888888';
    bg.fillRect(0, 0, w, h);
    rg.fillStyle = '#c4c4c4';
    rg.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const px = Math.floor(rand() * w);
      const py = Math.floor(rand() * h);
      const bv = 72 + Math.floor(rand() * 118);
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(px, py, 2, 2);
      const rv = 132 + Math.floor(rand() * 96);
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(px, py, 2, 2);
    }
  } else if (kind === 'concrete') {
    bg.fillStyle = '#828282';
    bg.fillRect(0, 0, w, h);
    rg.fillStyle = '#d6d6d6';
    rg.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      bg.fillStyle = '#4e4e4e';
      bg.fillRect(0, y, w, 2);
      rg.fillStyle = '#eeeeee';
      rg.fillRect(0, y, w, 2);
    }
    for (let i = 0; i < 240; i++) {
      const px = Math.floor(rand() * w);
      const py = Math.floor(rand() * h);
      const bv = 94 + Math.floor(rand() * 68);
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(px, py, 2, 2);
      const rv = 186 + Math.floor(rand() * 54);
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(px, py, 3, 2);
    }
  } else if (kind === 'spanishTile') {
    bg.fillStyle = '#505050';
    bg.fillRect(0, 0, w, h);
    rg.fillStyle = '#cccccc';
    rg.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      const grad = bg.createLinearGradient(x, 0, x + 16, 0);
      grad.addColorStop(0, '#303030');
      grad.addColorStop(0.5, '#dcdcdc');
      grad.addColorStop(1, '#303030');
      bg.fillStyle = grad;
      bg.fillRect(x, 0, 16, h);
      rg.fillStyle = '#b4b4b4';
      rg.fillRect(x + 3, 0, 10, h);
    }
    for (let y = 0; y < h; y += 24) {
      bg.fillStyle = '#282828';
      bg.fillRect(0, y, w, 2);
      rg.fillStyle = '#eaeaea';
      rg.fillRect(0, y, w, 2);
    }
  } else if (kind === 'slate') {
    bg.fillStyle = '#2c2c2c';
    bg.fillRect(0, 0, w, h);
    rg.fillStyle = '#ececec';
    rg.fillRect(0, 0, w, h);
    for (let row = 0; row * 20 < h; row++) {
      const y = row * 20;
      const off = (row % 2) * 14;
      for (let x = -28; x < w + 28; x += 28) {
        const bv = 136 + Math.floor(rand() * 58);
        bg.fillStyle = `rgb(${bv},${bv},${bv})`;
        bg.fillRect(x + off + 1, y + 1, 26, 18);
        const rv = 132 + Math.floor(rand() * 54);
        rg.fillStyle = `rgb(${rv},${rv},${rv})`;
        rg.fillRect(x + off + 1, y + 1, 26, 18);
      }
    }
  } else if (kind === 'barrelMetal') {
    bg.fillStyle = '#888888';
    bg.fillRect(0, 0, w, h);
    rg.fillStyle = '#7c7c7c';
    rg.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      bg.fillStyle = '#dcdcdc';
      bg.fillRect(x, 0, 3, h);
      bg.fillStyle = '#424242';
      bg.fillRect(x + 3, 0, 2, h);
      rg.fillStyle = '#b8b8b8';
      rg.fillRect(x, 0, 4, h);
    }
  } else if (kind === 'metal') {
    bg.fillStyle = '#808080';
    bg.fillRect(0, 0, w, h);
    rg.fillStyle = '#6c6c6c';
    rg.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const bv = 112 + Math.floor(rand() * 32);
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(0, y, w, 1);
      const rv = 78 + Math.floor(rand() * 56);
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(0, y, w, 2);
    }
  } else {
    // Wood planks
    bg.fillStyle = '#848484';
    bg.fillRect(0, 0, w, h);
    rg.fillStyle = '#b8b8b8';
    rg.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const wave = Math.sin(y * 0.25) * 14;
      const bv = Math.max(40, Math.min(220, Math.round(132 + wave + (rand() - 0.5) * 24)));
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(0, y, w, 2);
      const rv = Math.max(124, Math.min(234, Math.round(174 - wave * 0.5 + (rand() - 0.5) * 26)));
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(0, y, w, 2);
    }
    for (let py = 0; py < h; py += 24) {
      bg.fillStyle = '#323232';
      bg.fillRect(0, py, w, 2);
      rg.fillStyle = '#e8e8e8';
      rg.fillRect(0, py, w, 2);
    }
  }

  const bumpMap = new THREE.CanvasTexture(bc);
  const roughnessMap = new THREE.CanvasTexture(rc);
  for (const t of [bumpMap, roughnessMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repX, repY);
  }
  return { bumpMap, roughnessMap };
}

function patchAgBronzePatinaShader(mat) {
  mat.customProgramCacheKey = () => 'cornell-ag-bronze-v1';
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uStoneWet = agStoneWeatherUniforms.uStoneWet;
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vAgBrWPos;\nvarying vec3 vAgBrWNorm;'
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 agBrWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          agBrWp = instanceMatrix * agBrWp;
        #endif
        agBrWp = modelMatrix * agBrWp;
        vAgBrWPos = agBrWp.xyz;
        mat3 agBrNm = mat3(modelMatrix);
        #ifdef USE_INSTANCING
          agBrNm = agBrNm * mat3(instanceMatrix);
        #endif
        vAgBrWNorm = normalize(agBrNm * objectNormal);`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uStoneWet;
        varying vec3 vAgBrWPos;
        varying vec3 vAgBrWNorm;
        float agBrHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float agBrNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(agBrHash(i), agBrHash(i + vec2(1.0, 0.0)), f.x), mix(agBrHash(i + vec2(0.0, 1.0)), agBrHash(i + vec2(1.0, 1.0)), f.x), f.y);
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec3 agBrN = normalize(vAgBrWNorm);
        vec3 agBrV = normalize(cameraPosition - vAgBrWPos);
        float agBrPatch = agBrNoise(vAgBrWPos.xz * 1.45 + vec2(vAgBrWPos.y * 0.9, -vAgBrWPos.y * 0.7));
        float agBrPatina = smoothstep(0.28, 0.85, agBrN.y) * (0.55 + 0.45 * agBrPatch) * 0.36;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.56, 0.48), clamp(agBrPatina, 0.0, 0.72));
        float agBrFresnel = pow(1.0 - clamp(dot(agBrN, agBrV), 0.0, 1.0), 3.0);
        diffuseColor.rgb += vec3(0.78, 0.58, 0.32) * agBrFresnel * 0.20 * (1.0 - agBrPatina * 0.7);
        float agBrWet = clamp(uStoneWet * (0.65 + 0.35 * smoothstep(-0.1, 0.85, agBrN.y)), 0.0, 1.0);
        diffuseColor.rgb *= mix(1.0, 0.82, agBrWet);`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.74, clamp(agBrPatina, 0.0, 0.85));
        roughnessFactor = max(0.14, roughnessFactor - 0.22 * agBrWet);`
      );
  };
  mat.needsUpdate = true;
}

function patchAgGlassShader(mat, variant = 'mullion') {
  const isGreenhouse = variant === 'greenhouse';
  const isBiotech = variant === 'biotech';
  const hasTexMask = variant === 'mullion' || variant === 'arched';
  mat.customProgramCacheKey = () => 'cornell-ag-glass-v3-' + variant;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uNightGlow = agGlassUniforms.uNightGlow;
    shader.uniforms.uRainWet = agGlassUniforms.uRainWet;
    shader.uniforms.uDuskWarmth = agGlassUniforms.uDuskWarmth;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vAgWPos;\nvarying vec3 vAgWNorm;'
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 agWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          agWp = instanceMatrix * agWp;
        #endif
        agWp = modelMatrix * agWp;
        vAgWPos = agWp.xyz;
        mat3 agNm = mat3(modelMatrix);
        #ifdef USE_INSTANCING
          agNm = agNm * mat3(instanceMatrix);
        #endif
        vAgWNorm = normalize(agNm * objectNormal);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uNightGlow;
        uniform float uRainWet;
        uniform float uDuskWarmth;
        varying vec3 vAgWPos;
        varying vec3 vAgWNorm;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        ${hasTexMask ? `
        float agRoughGlassMask = smoothstep(0.28, 0.56, 1.0 - diffuseColor.r);
        float agPaneR = mix(0.10, 0.04, uRainWet);
        roughnessFactor = mix(0.58, agPaneR, agRoughGlassMask);
        ` : `
        roughnessFactor = mix(roughnessFactor, 0.05, uRainWet * 0.65);
        `}`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 agN = normalize(vAgWNorm);
        vec3 agV = normalize(cameraPosition - vAgWPos);
        float agNdotV = clamp(abs(dot(agN, agV)), 0.0, 1.0);
        float agFresnel = 0.05 + 0.95 * pow(1.0 - agNdotV, 5.0);

        float agHCoord = (abs(agN.x) > abs(agN.z)) ? vAgWPos.z : vAgWPos.x;
        vec3 agUp = abs(agN.y) > 0.85 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
        vec3 agT = normalize(cross(agUp, agN));
        vec3 agB = cross(agN, agT);
        vec2 agPar = vec2(dot(agV, agT), dot(agV, agB)) / (agNdotV + 0.36);

        vec3 agSky = mix(vec3(0.62, 0.78, 0.95), vec3(0.92, 0.54, 0.28), clamp(uDuskWarmth * 0.92 + smoothstep(0.15, 0.65, uNightGlow) * (1.0 - smoothstep(0.65, 1.0, uNightGlow)) * 0.4, 0.0, 1.0));
        agSky = mix(agSky, vec3(0.12, 0.19, 0.30), smoothstep(0.68, 1.0, uNightGlow));

        ${isGreenhouse ? `
        // Greenhouse glass: crisp glazing bar rhythm + misty botanical interior depth
        float ghBarX = step(fract(agHCoord / 0.85), 0.07) + step(0.93, fract(agHCoord / 0.85));
        float ghBarY = step(fract(vAgWPos.y / 1.1), 0.06);
        float ghFrame = clamp(ghBarX + ghBarY, 0.0, 1.0);
        float ghMist = 0.55 + 0.45 * sin(agHCoord * 1.4 - agPar.x * 2.5) * cos(vAgWPos.y * 1.8 - agPar.y * 2.0);
        vec3 ghBotanical = mix(vec3(0.24, 0.48, 0.30), vec3(0.76, 0.88, 0.80), clamp(ghMist * 0.65 + 0.25, 0.0, 1.0));
        diffuseColor.rgb = mix(mix(diffuseColor.rgb, ghBotanical, 0.38), vec3(0.82, 0.85, 0.84), ghFrame * 0.75);
        totalEmissiveRadiance += agSky * agFresnel * (0.48 + 0.26 * uRainWet) * (1.0 - ghFrame * 0.7);
        totalEmissiveRadiance += vec3(0.92, 0.86, 0.62) * (1.0 - ghFrame) * (0.04 + 0.26 * uNightGlow) * clamp(ghMist, 0.2, 1.0);
        ` : `
        vec2 agCell = floor(vec2(agHCoord / 3.4, vAgWPos.y / 3.6));
        float agHash = fract(sin(dot(agCell, vec2(127.1, 311.7))) * 43758.5453);
        float agOcc = smoothstep(0.18, 0.76, agHash);
        vec2 agRoomUV = vec2(fract(agHCoord / 3.4), fract(vAgWPos.y / 3.6)) - agPar * 0.22;
        float agDepth = 0.46 + 0.54 * smoothstep(0.58, 0.92, fract(agRoomUV.y));
        ${hasTexMask ? `
        float agGlassMask = smoothstep(0.05, 0.22, dot(totalEmissiveRadiance, vec3(0.333)) + 0.28 * (1.0 - diffuseColor.r));
        totalEmissiveRadiance += agSky * agFresnel * (0.36 + 0.26 * uRainWet) * agGlassMask;
        totalEmissiveRadiance += mix(vec3(1.0, 0.80, 0.48), vec3(1.0, 0.62, 0.22), uDuskWarmth * 0.5) * agGlassMask * agOcc * agDepth * 0.26 * uNightGlow;
        ` : `
        float agMull = clamp(step(fract(agHCoord / 1.9), 0.05) + step(0.95, fract(agHCoord / 1.9)) + step(fract(vAgWPos.y / 3.6), 0.11), 0.0, 1.0);
        float agPane = (1.0 - agMull) * (1.0 - step(0.85, abs(agN.y)));
        vec3 agIntCol = ${isBiotech ? 'mix(vec3(0.55, 0.92, 0.84), vec3(0.96, 0.86, 0.62), step(0.65, agHash))' : 'vec3(1.0, 0.78, 0.44)'};
        diffuseColor.rgb = mix(diffuseColor.rgb * (0.76 + 0.24 * agDepth), vec3(0.15, 0.17, 0.20), agMull * 0.72);
        totalEmissiveRadiance += agSky * agFresnel * (0.42 + 0.28 * uRainWet) * (1.0 - agMull * 0.7);
        totalEmissiveRadiance += agIntCol * agPane * agOcc * agDepth * (0.04 + 0.42 * uNightGlow);
        `}
        `}`
      );
  };
  mat.needsUpdate = true;
}

function makeMullionWindowTexture(topHex = '#6d8fae', botHex = '#233648', frameHex = '#dcd5c7', cols = 2, rows = 2, arched = false) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');

  // Matching emissive mask canvas: pure black outside glass & over all mullions/frames
  // so arched and mullioned windows NEVER produce square light cutouts or glowing mullions.
  const ec = document.createElement('canvas');
  ec.width = 128;
  ec.height = 128;
  const eg = ec.getContext('2d');
  eg.fillStyle = '#000000';
  eg.fillRect(0, 0, 128, 128);

  g.fillStyle = frameHex;
  g.fillRect(0, 0, 128, 128);

  const tracePane = (ctx2d) => {
    ctx2d.beginPath();
    if (arched) {
      ctx2d.arc(64, 48, 52, Math.PI, 0);
      ctx2d.lineTo(116, 120);
      ctx2d.lineTo(12, 120);
    } else {
      ctx2d.rect(8, 8, 112, 112);
    }
    ctx2d.closePath();
  };

  g.save();
  eg.save();
  tracePane(g);
  g.clip();
  tracePane(eg);
  eg.clip();

  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.62, '#354e66');
  grad.addColorStop(1, botHex);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);

  // Warm interior glow strictly clipped to the glass pane (arched or rectangular)
  const eGrad = eg.createLinearGradient(0, 0, 0, 128);
  eGrad.addColorStop(0, '#ffe3a3');
  eGrad.addColorStop(0.65, '#f0be6a');
  eGrad.addColorStop(1, '#c98e3e');
  eg.fillStyle = eGrad;
  eg.fillRect(0, 0, 128, 128);

  // Subtle diagonal sky reflection sheen
  g.fillStyle = 'rgba(225, 242, 255, 0.22)';
  g.beginPath();
  g.moveTo(16, 0);
  g.lineTo(54, 0);
  g.lineTo(22, 128);
  g.lineTo(0, 128);
  g.closePath();
  g.fill();

  // Crisp architectural mullions (and mask them out of emissive with extra 2px margin)
  g.fillStyle = frameHex;
  eg.fillStyle = '#000000';
  for (let i = 1; i < cols; i++) {
    const mx = Math.round((128 * i) / cols);
    g.fillRect(mx - 2, 0, 4, 128);
    eg.fillRect(mx - 3, 0, 6, 128);
  }
  for (let j = 1; j < rows; j++) {
    const my = Math.round((128 * j) / rows);
    g.fillRect(0, my - 2, 128, 4);
    eg.fillRect(0, my - 3, 128, 6);
  }
  if (arched) {
    // Arch springline transom bar
    g.fillRect(0, 46, 128, 4);
    eg.fillRect(0, 45, 128, 6);
  }

  eg.restore();
  g.restore();

  if (arched) {
    // Stone arch surround ring around semicircular crown (non-emissive)
    g.strokeStyle = frameHex;
    g.lineWidth = 6;
    tracePane(g);
    g.stroke();
    eg.strokeStyle = '#000000';
    eg.lineWidth = 8;
    tracePane(eg);
    eg.stroke();
  } else {
    g.strokeStyle = frameHex;
    g.lineWidth = 7;
    g.strokeRect(3, 3, 122, 122);
    eg.strokeStyle = '#000000';
    eg.lineWidth = 9;
    eg.strokeRect(3, 3, 122, 122);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = new THREE.CanvasTexture(ec);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}

function makeWindowGrid(parent, mat, countX, countY, spanX, spanY, winW, winH, depth, x, y, z, rotY = 0, trimMat = null) {
  const holder = new THREE.Group();
  holder.position.set(x, y, z);
  holder.rotation.y = rotY;
  const geo = new THREE.BoxGeometry(winW, winH, depth);
  const winMat = trimMat ? [trimMat, trimMat, trimMat, trimMat, mat, mat] : mat;
  const sillGeo = trimMat ? new THREE.BoxGeometry(winW + 0.36, 0.22, depth + 0.28) : null;
  const lintelGeo = trimMat ? new THREE.BoxGeometry(winW + 0.32, 0.24, depth + 0.2) : null;
  const stepX = countX > 1 ? spanX / (countX - 1) : 0;
  const stepY = countY > 1 ? spanY / (countY - 1) : 0;
  for (let ix = 0; ix < countX; ix++) {
    const ox = countX > 1 ? -spanX / 2 + ix * stepX : 0;
    for (let iy = 0; iy < countY; iy++) {
      const oy = countY > 1 ? -spanY / 2 + iy * stepY : 0;
      const m = new THREE.Mesh(geo, winMat);
      m.position.set(ox, oy, 0);
      holder.add(m);
      if (trimMat) {
        const sill = new THREE.Mesh(sillGeo, trimMat);
        sill.position.set(ox, oy - winH / 2 - 0.11, 0.08);
        holder.add(sill);
        const lintel = new THREE.Mesh(lintelGeo, trimMat);
        lintel.position.set(ox, oy + winH / 2 + 0.12, 0.05);
        holder.add(lintel);
      }
    }
  }
  parent.add(holder);
  return holder;
}

let activeSconceHaloMat = null;

const AG_STOOP_GEO = {
  collar: new THREE.CylinderGeometry(0.072, 0.088, 0.05, 8),
  post: new THREE.CylinderGeometry(0.042, 0.046, 1.0, 6),
  bar: new THREE.CylinderGeometry(0.038, 0.038, 1.0, 6),
  kneeBar: new THREE.CylinderGeometry(0.024, 0.024, 1.0, 6),
  retHoriz: new THREE.BoxGeometry(0.048, 0.048, 0.18),
  retVert: new THREE.CylinderGeometry(0.024, 0.024, 0.42, 6),
  retCap: new THREE.SphereGeometry(0.032, 6, 5),
  unitBox: new THREE.BoxGeometry(1.0, 1.0, 1.0),
};

const AG_BALUSTER_GEO = new THREE.LatheGeometry([
  new THREE.Vector2(0.068, 0.0),
  new THREE.Vector2(0.068, 0.10),
  new THREE.Vector2(0.042, 0.18),
  new THREE.Vector2(0.066, 0.44),
  new THREE.Vector2(0.036, 0.74),
  new THREE.Vector2(0.058, 0.90),
  new THREE.Vector2(0.066, 1.0),
], 8);

const SCHOELLKOPF_BALUSTER_GEO = new THREE.CylinderGeometry(0.095, 0.115, 0.82, 8);

// Reusable grounded entrance stoop: stone steps + crafted bronze/metal handrails + recessed double doors
function addEntranceStoop(parent, opts) {
  const {
    x = 0,
    y = 0,
    z = 0,
    rotY = 0,
    width = 6.4,
    steps = 3,
    stepRise = 0.24,
    stepRun = 0.55,
    doorW = 3.4,
    doorH = 2.8,
    stepMat,
    railMat,
    frameMat,
    glassMat,
    lampMat = null,
    haloMat = activeSconceHaloMat,
    centerRail = false,
  } = opts;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const topY = steps * stepRise;

  // Landing & stepped granite/limestone treads with overhanging granite step nosings (extending +Z outward)
  const stoopSink = 2.2;
  for (let i = 0; i < steps; i++) {
    const curTop = (steps - i) * stepRise;
    const h = curTop + stoopSink; // sunk 2.2m into plinth/ground so no floating edge on slopes
    const d = 1.2 + i * stepRun;
    const sw = width + i * 0.25;
    placeMesh(g, new THREE.BoxGeometry(sw, h, stepRun + 0.12), stepMat, 0, h / 2 - stoopSink, d - stepRun / 2);
    const nose = placeMesh(g, AG_STOOP_GEO.unitBox, stepMat, 0, curTop - 0.02, d - stepRun / 2 + 0.025, false);
    nose.scale.set(sw + 0.06, 0.052, stepRun + 0.17);
  }
  // Landing slab right outside door
  placeMesh(g, new THREE.BoxGeometry(width + 0.2, topY + stoopSink, 1.3), stepMat, 0, (topY + stoopSink) / 2 - stoopSink, 0.6);

  // Crafted metal/bronze handrails along left, right, and optional center
  const railXs = centerRail ? [-width / 2 + 0.25, 0, width / 2 - 0.25] : [-width / 2 + 0.25, width / 2 - 0.25];
  const runLen = steps * stepRun + 0.4;
  const slopeAngle = Math.atan2(topY, runLen);
  const railLen = Math.hypot(runLen, topY);
  const midZ = 0.95 + runLen * 0.5;
  const botZ = 0.95 + runLen;
  for (const rx of railXs) {
    // Top, mid-run, and bottom stanchions with cast-bronze base escutcheon collars
    const topPost = placeMesh(g, AG_STOOP_GEO.post, railMat, rx, topY + 0.48, 0.95, false);
    topPost.scale.set(1, 0.96, 1);
    placeMesh(g, AG_STOOP_GEO.collar, railMat, rx, topY + 0.025, 0.95, false);

    const midPostH = 1.06;
    const midPost = placeMesh(g, AG_STOOP_GEO.post, railMat, rx, topY * 0.5 + 0.96 - midPostH * 0.5, midZ, false);
    midPost.scale.set(1, midPostH, 1);
    placeMesh(g, AG_STOOP_GEO.collar, railMat, rx, topY * 0.5 + 0.025, midZ, false);

    const botPost = placeMesh(g, AG_STOOP_GEO.post, railMat, rx, 0.18, botZ, false);
    botPost.scale.set(1, 1.56, 1);
    placeMesh(g, AG_STOOP_GEO.collar, railMat, rx, 0.025, botZ, false);

    // Sloped top rail & parallel lower knee-rail
    const bar = placeMesh(g, AG_STOOP_GEO.bar, railMat, rx, topY * 0.5 + 0.96, midZ, false);
    bar.scale.set(1, railLen, 1);
    bar.rotation.x = Math.PI / 2 + slopeAngle;
    const knee = placeMesh(g, AG_STOOP_GEO.kneeBar, railMat, rx, topY * 0.5 + 0.56, midZ, false);
    knee.scale.set(1, railLen - 0.06, 1);
    knee.rotation.x = Math.PI / 2 + slopeAngle;

    // Top & bottom handrail return loops
    for (const [rzOff, ryEnd, endZ] of [[0.86, topY + 0.96, 0.78], [botZ + 0.09, 0.96, botZ + 0.17]]) {
      placeMesh(g, AG_STOOP_GEO.retHoriz, railMat, rx, ryEnd, rzOff, false);
      placeMesh(g, AG_STOOP_GEO.retHoriz, railMat, rx, ryEnd - 0.40, rzOff, false);
      placeMesh(g, AG_STOOP_GEO.retVert, railMat, rx, ryEnd - 0.20, endZ, false);
      placeMesh(g, AG_STOOP_GEO.retCap, railMat, rx, ryEnd, endZ, false);
    }
  }

  // Recessed entrance surround + double glazed doors + transom
  if (frameMat && glassMat) {
    placeMesh(g, new THREE.BoxGeometry(doorW + 0.65, doorH + 0.75, 0.42), frameMat, 0, topY + (doorH + 0.75) / 2, 0.06);
    placeMesh(g, new THREE.BoxGeometry(doorW, doorH, 0.16), glassMat, 0, topY + doorH / 2 + 0.05, 0.24, false);
    // Center mullion & horizontal push-bar
    placeMesh(g, new THREE.BoxGeometry(0.14, doorH, 0.22), railMat, 0, topY + doorH / 2 + 0.05, 0.28, false);
    placeMesh(g, new THREE.BoxGeometry(doorW * 0.86, 0.1, 0.24), railMat, 0, topY + 1.05, 0.29, false);
    // Transom bar
    placeMesh(g, new THREE.BoxGeometry(doorW + 0.1, 0.14, 0.22), railMat, 0, topY + doorH - 0.48, 0.28, false);
  }
  if (lampMat) {
    for (const sx of [-doorW / 2 - 0.55, doorW / 2 + 0.55]) {
      placeMesh(g, new THREE.BoxGeometry(0.24, 0.52, 0.28), railMat, sx, topY + doorH - 0.4, 0.22, false);
      placeMesh(g, new THREE.BoxGeometry(0.18, 0.36, 0.22), lampMat, sx, topY + doorH - 0.4, 0.29, false);
      if (haloMat) {
        placeMesh(g, new THREE.SphereGeometry(0.45, 10, 8), haloMat, sx, topY + doorH - 0.4, 0.34, false);
      }
    }
  }
  parent.add(g);
  return g;
}

// Grounded Cornell tubular U-loop bike rack on concrete pad
function addBikeRack(parent, x, y, z, rotY, slots, steelMat, padMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const len = slots * 0.75 + 0.5;
  placeMesh(g, new THREE.BoxGeometry(len, 0.6, 1.4), padMat, 0, -0.22, 0);
  const legGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.78, 6);
  const topGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.68, 6);
  for (let i = 0; i < slots; i++) {
    const ox = -((slots - 1) * 0.75) / 2 + i * 0.75;
    placeMesh(g, legGeo, steelMat, ox, 0.44, -0.32, false);
    placeMesh(g, legGeo, steelMat, ox, 0.44, 0.32, false);
    const bar = placeMesh(g, topGeo, steelMat, ox, 0.82, 0, false);
    bar.rotation.x = Math.PI / 2;
  }
  parent.add(g);
  return g;
}

const AG_BENCH_GEO = {
  leg: new THREE.BoxGeometry(0.085, 0.55, 0.50),
  backPost: new THREE.BoxGeometry(0.055, 0.56, 0.055),
  seatSlat: new THREE.BoxGeometry(2.08, 0.042, 0.13),
  backSlat: new THREE.BoxGeometry(2.08, 0.135, 0.042),
  armTop: new THREE.BoxGeometry(0.065, 0.040, 0.44),
  armFront: new THREE.BoxGeometry(0.052, 0.18, 0.052),
  stretcher: new THREE.BoxGeometry(1.66, 0.044, 0.044),
};
const AG_PLANTER_UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
const AG_PLANTER_LOBE = new THREE.SphereGeometry(1, 9, 7);
const AG_PLANTER_REVEAL_MAT = new THREE.MeshStandardMaterial({ color: 0x5c574f, roughness: 0.92 });

// Grounded Cornell slatted wood & cast-iron campus bench
function addBench(parent, x, y, z, rotY, woodMat, metalMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  for (const lx of [-0.82, 0.82]) {
    placeMesh(g, AG_BENCH_GEO.leg, metalMat, lx, 0.22, 0, false);
    const bp = placeMesh(g, AG_BENCH_GEO.backPost, metalMat, lx, 0.70, -0.23, false);
    bp.rotation.x = -0.18;
    placeMesh(g, AG_BENCH_GEO.armFront, metalMat, lx, 0.57, 0.19, false);
    placeMesh(g, AG_BENCH_GEO.armTop, metalMat, lx, 0.67, -0.01, false);
  }
  placeMesh(g, AG_BENCH_GEO.stretcher, metalMat, 0, 0.20, -0.02, false);
  for (let s = 0; s < 3; s++) {
    placeMesh(g, AG_BENCH_GEO.seatSlat, woodMat, 0, 0.48, -0.14 + s * 0.155, true);
  }
  for (let k = 0; k < 2; k++) {
    const bSlat = placeMesh(g, AG_BENCH_GEO.backSlat, woodMat, 0, 0.71 + k * 0.17, -0.23 - k * 0.03, true);
    bSlat.rotation.x = -0.18;
  }
  parent.add(g);
  return g;
}

// Grounded Indiana limestone planter with stepped plinth toe, recessed panels & multi-lobe evergreen shrubs
function addPlanter(parent, x, y, z, w, d, stoneMat, soilMat, foliageMat) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const toe = placeMesh(g, AG_PLANTER_UNIT_BOX, stoneMat, 0, -0.14, 0, false);
  toe.scale.set(w + 0.14, 0.36, d + 0.14);
  const body = placeMesh(g, AG_PLANTER_UNIT_BOX, stoneMat, 0, 0.36, 0, true);
  body.scale.set(w, 0.90, d);
  // Recessed side panel reveals on all 4 faces
  for (const s of [-1, 1]) {
    const pFB = placeMesh(g, AG_PLANTER_UNIT_BOX, AG_PLANTER_REVEAL_MAT, 0, 0.40, s * (d * 0.5 - 0.005), false);
    pFB.scale.set(Math.max(0.2, w - 0.34), 0.44, 0.035);
    const pLR = placeMesh(g, AG_PLANTER_UNIT_BOX, AG_PLANTER_REVEAL_MAT, s * (w * 0.5 - 0.005), 0.40, 0, false);
    pLR.scale.set(0.035, 0.44, Math.max(0.2, d - 0.34));
  }
  // Chamfered overhanging coping rim + dark mulch bed
  const rimLow = placeMesh(g, AG_PLANTER_UNIT_BOX, stoneMat, 0, 0.81, 0, false);
  rimLow.scale.set(w + 0.12, 0.06, d + 0.12);
  const rimTop = placeMesh(g, AG_PLANTER_UNIT_BOX, stoneMat, 0, 0.88, 0, true);
  rimTop.scale.set(w + 0.20, 0.09, d + 0.20);
  const soil = placeMesh(g, AG_PLANTER_UNIT_BOX, soilMat, 0, 0.88, 0, false);
  soil.scale.set(Math.max(0.2, w - 0.22), 0.08, Math.max(0.2, d - 0.22));
  const count = Math.max(1, Math.round(w / 1.1));
  const baseR = Math.min(w, d) * 0.32;
  for (let i = 0; i < count; i++) {
    const ox = count > 1 ? (-w * 0.32) + (i / (count - 1)) * (w * 0.64) : 0;
    const mainL = placeMesh(g, AG_PLANTER_LOBE, foliageMat, ox, 1.16 + (i % 2) * 0.06, 0, true);
    mainL.scale.set(baseR * 1.10, baseR * 0.84, baseR * 1.04);
    const sideA = placeMesh(g, AG_PLANTER_LOBE, foliageMat, ox - baseR * 0.55, 1.08, baseR * 0.36, false);
    sideA.scale.set(baseR * 0.72, baseR * 0.68, baseR * 0.72);
    const sideB = placeMesh(g, AG_PLANTER_LOBE, foliageMat, ox + baseR * 0.52, 1.10, -baseR * 0.34, false);
    sideB.scale.set(baseR * 0.70, baseR * 0.70, baseR * 0.68);
  }
  parent.add(g);
  return g;
}

export function buildRegion(ctx) {
  const group = new THREE.Group();
  group.name = 'agQuadAthletics';
  const anchors = {};

  const getH = (x, z) => (ctx && typeof ctx.getHeight === 'function' ? ctx.getHeight(x, z) : 0);

  // Shared procedural textures (reused across all landmarks)
  const franzenBrickTex = makeMasonryTexture('#9c6248', 'rgba(55,34,24,0.35)', 10, 24, 10);
  const redBrickTex = makeMasonryTexture('#8f3b2e', 'rgba(55,28,22,0.35)', 10, 24, 11);
  const buffBrickTex = makeMasonryTexture('#cbb694', 'rgba(72,60,44,0.3)', 10, 24, 9);
  const llenrocStoneTex = makeMasonryTexture('#b8ad98', 'rgba(50,46,38,0.36)', 16, 36, 13);
  const limestoneTex = makeMasonryTexture('#d8d0c2', 'rgba(85,78,68,0.22)', 20, 42, 7);
  const graniteMaps = makeAgSurfaceMaps('granite', 128, 128, 3, 3);
  const concreteMaps = makeAgSurfaceMaps('concrete', 128, 128, 3, 3);
  const spanishTileMaps = makeAgSurfaceMaps('spanishTile', 128, 128, 4, 4);
  const slateMaps = makeAgSurfaceMaps('slate', 128, 128, 4, 4);
  const barrelMetalMaps = makeAgSurfaceMaps('barrelMetal', 128, 128, 4, 2);
  const metalMaps = makeAgSurfaceMaps('metal', 128, 128, 2, 2);
  const woodMaps = makeAgSurfaceMaps('wood', 128, 128, 2, 2);
  const mullionWin = makeMullionWindowTexture('#6f93b5', '#203244', '#dfd8ca', 2, 2, false);
  const archedWin = makeMullionWindowTexture('#63829e', '#1c2b3a', '#cfc6b4', 3, 3, true);

  // Shared palette & architectural materials
  const mats = {
    carnelian: new THREE.MeshStandardMaterial({ color: 0xb31b1b, roughness: 0.55, metalness: 0.08 }),
    jetBlack: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.45, metalness: 0.35 }),
    crispWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.04 }),
    creamStone: new THREE.MeshStandardMaterial({
      color: 0xe6dfd3,
      map: limestoneTex.map,
      bumpMap: limestoneTex.bumpMap,
      bumpScale: 0.028,
      roughnessMap: limestoneTex.roughnessMap,
      roughness: 0.88,
      metalness: 0.02,
    }),
    limestone: new THREE.MeshStandardMaterial({
      color: 0xd8d0c2,
      map: limestoneTex.map,
      bumpMap: limestoneTex.bumpMap,
      bumpScale: 0.032,
      roughnessMap: limestoneTex.roughnessMap,
      roughness: 0.92,
      metalness: 0.02,
    }),
    warmStone: new THREE.MeshStandardMaterial({
      color: 0xc2b7a3,
      map: llenrocStoneTex.map,
      bumpMap: llenrocStoneTex.bumpMap,
      bumpScale: 0.038,
      roughnessMap: llenrocStoneTex.roughnessMap,
      roughness: 0.94,
      metalness: 0.02,
    }),
    pinkGranite: new THREE.MeshStandardMaterial({
      color: 0xc69d97,
      bumpMap: graniteMaps.bumpMap,
      bumpScale: 0.026,
      roughnessMap: graniteMaps.roughnessMap,
      roughness: 0.84,
      metalness: 0.06,
    }),
    graniteStep: new THREE.MeshStandardMaterial({
      color: 0x9b9892,
      bumpMap: graniteMaps.bumpMap,
      bumpScale: 0.03,
      roughnessMap: graniteMaps.roughnessMap,
      roughness: 0.9,
      metalness: 0.04,
    }),
    concrete: new THREE.MeshStandardMaterial({
      color: 0xb4b0a8,
      bumpMap: concreteMaps.bumpMap,
      bumpScale: 0.028,
      roughnessMap: concreteMaps.roughnessMap,
      roughness: 0.94,
      metalness: 0.03,
    }),
    darkConcrete: new THREE.MeshStandardMaterial({
      color: 0x67645f,
      bumpMap: concreteMaps.bumpMap,
      bumpScale: 0.032,
      roughnessMap: concreteMaps.roughnessMap,
      roughness: 0.96,
      metalness: 0.04,
    }),
    bradfieldBrick: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: franzenBrickTex.map,
      bumpMap: franzenBrickTex.bumpMap,
      bumpScale: 0.04,
      roughnessMap: franzenBrickTex.roughnessMap,
      roughness: 0.94,
      metalness: 0.02,
    }),
    redBrick: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: redBrickTex.map,
      bumpMap: redBrickTex.bumpMap,
      bumpScale: 0.04,
      roughnessMap: redBrickTex.roughnessMap,
      roughness: 0.92,
      metalness: 0.02,
    }),
    buffBrick: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: buffBrickTex.map,
      bumpMap: buffBrickTex.bumpMap,
      bumpScale: 0.038,
      roughnessMap: buffBrickTex.roughnessMap,
      roughness: 0.92,
      metalness: 0.02,
    }),
    tanBrick: new THREE.MeshStandardMaterial({ color: 0xc49c74, roughness: 0.82, metalness: 0.02 }),
    spanishTile: new THREE.MeshStandardMaterial({
      color: 0xb6523a,
      bumpMap: spanishTileMaps.bumpMap,
      bumpScale: 0.042,
      roughnessMap: spanishTileMaps.roughnessMap,
      roughness: 0.82,
      metalness: 0.06,
    }),
    slateRoof: new THREE.MeshStandardMaterial({
      color: 0x2c3239,
      bumpMap: slateMaps.bumpMap,
      bumpScale: 0.034,
      roughnessMap: slateMaps.roughnessMap,
      roughness: 0.82,
      metalness: 0.15,
    }),
    barrelMetal: new THREE.MeshStandardMaterial({
      color: 0x8e969e,
      bumpMap: barrelMetalMaps.bumpMap,
      bumpScale: 0.024,
      roughnessMap: barrelMetalMaps.roughnessMap,
      roughness: 0.52,
      metalness: 0.42,
    }),
    steel: new THREE.MeshStandardMaterial({ color: 0x3b4046, roughness: 0.45, metalness: 0.55 }),
    bronze: new THREE.MeshStandardMaterial({
      color: 0x5c4a36,
      bumpMap: metalMaps.bumpMap,
      bumpScale: 0.014,
      roughnessMap: metalMaps.roughnessMap,
      roughness: 0.44,
      metalness: 0.74,
      envMapIntensity: 1.30,
    }),
    darkBronzeSpandrel: new THREE.MeshStandardMaterial({
      color: 0x383a3c,
      roughness: 0.42,
      metalness: 0.62,
      envMapIntensity: 1.25,
    }),
    arcadeVoid: new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.92, metalness: 0.05 }),
    wood: new THREE.MeshStandardMaterial({
      color: 0x7b5233,
      bumpMap: woodMaps.bumpMap,
      bumpScale: 0.028,
      roughnessMap: woodMaps.roughnessMap,
      roughness: 0.88,
      metalness: 0.04,
    }),
    soil: new THREE.MeshStandardMaterial({ color: 0x463628, roughness: 0.95, metalness: 0.0 }),
    foliage: new THREE.MeshStandardMaterial({ color: 0x38642b, roughness: 0.88, metalness: 0.0 }),
    foliageLight: new THREE.MeshStandardMaterial({ color: 0x528238, roughness: 0.88, metalness: 0.0 }),
    copper: new THREE.MeshStandardMaterial({
      color: 0xb87333,
      bumpMap: metalMaps.bumpMap,
      bumpScale: 0.014,
      roughnessMap: metalMaps.roughnessMap,
      roughness: 0.46,
      metalness: 0.68,
    }),
    turfDark: new THREE.MeshStandardMaterial({ color: 0x246928, roughness: 0.92, metalness: 0.0 }),
    goalpostYellow: new THREE.MeshStandardMaterial({ color: 0xf5c518, roughness: 0.32, metalness: 0.25 }),
    asphalt: new THREE.MeshStandardMaterial({ color: 0x383a3e, roughness: 0.94, metalness: 0.02 }),
    waffleCone: new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.78, metalness: 0.02 }),
    vanillaSwirl: new THREE.MeshStandardMaterial({ color: 0xfff7e6, roughness: 0.35, metalness: 0.02 }),
    berrySwirl: new THREE.MeshStandardMaterial({ color: 0xd9485b, roughness: 0.35, metalness: 0.04 }),
    nightWindow: new THREE.MeshStandardMaterial({
      color: 0x32465a,
      emissive: 0xffd27d,
      emissiveIntensity: 0.18,
      roughness: 0.2,
      metalness: 0.25,
    }),
    mullionGlass: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: mullionWin.map,
      emissive: 0xffffff,
      emissiveMap: mullionWin.emissiveMap,
      emissiveIntensity: 0.12,
      roughness: 0.24,
      metalness: 0.34,
      envMapIntensity: 1.35,
    }),
    archedGlass: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: archedWin.map,
      emissive: 0xffffff,
      emissiveMap: archedWin.emissiveMap,
      emissiveIntensity: 0.12,
      roughness: 0.26,
      metalness: 0.32,
      envMapIntensity: 1.35,
    }),
    warmLamp: new THREE.MeshStandardMaterial({
      color: 0xfff4d4,
      emissive: 0xffd27a,
      emissiveIntensity: 0.45,
      roughness: 0.2,
    }),
    ledBank: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff5dc,
      emissiveIntensity: 0.35,
      roughness: 0.2,
    }),
    meierWhite: new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.36, metalness: 0.08 }),
    zinc: new THREE.MeshStandardMaterial({ color: 0x8d97a2, roughness: 0.38, metalness: 0.48 }),
    tcatBlue: new THREE.MeshStandardMaterial({ color: 0x165aa6, roughness: 0.45, metalness: 0.1 }),
    greenhouseGlass: new THREE.MeshStandardMaterial({
      color: 0xc4dfee,
      emissive: 0xffd9a0,
      emissiveIntensity: 0.04,
      roughness: 0.16,
      metalness: 0.32,
      transparent: true,
      opacity: 0.72,
    }),
    biotechGreenGlass: new THREE.MeshStandardMaterial({
      color: 0x4c7f78,
      emissive: 0x9be0d4,
      emissiveIntensity: 0.08,
      roughness: 0.2,
      metalness: 0.35,
    }),
  };

  patchStoneWeather(mats.creamStone, 'creamStone');
  patchStoneWeather(mats.limestone, 'limestone');
  patchStoneWeather(mats.warmStone, 'warmStone');
  patchStoneWeather(mats.pinkGranite, 'pinkGranite');
  patchStoneWeather(mats.graniteStep, 'graniteStep');
  patchStoneWeather(mats.concrete, 'concrete');
  patchStoneWeather(mats.darkConcrete, 'darkConcrete');
  patchStoneWeather(mats.bradfieldBrick, 'bradfieldBrick');
  patchStoneWeather(mats.redBrick, 'redBrick');
  patchStoneWeather(mats.buffBrick, 'buffBrick');
  patchStoneWeather(mats.slateRoof, 'slateRoof');
  patchStoneWeather(mats.spanishTile, 'spanishTile');
  patchAgBronzePatinaShader(mats.bronze);
  patchAgGlassShader(mats.mullionGlass, 'mullion');
  patchAgGlassShader(mats.archedGlass, 'arched');
  patchAgGlassShader(mats.nightWindow, 'night');
  patchAgGlassShader(mats.greenhouseGlass, 'greenhouse');
  patchAgGlassShader(mats.biotechGreenGlass, 'biotech');

  const floodHaloMat = new THREE.MeshBasicMaterial({
    color: 0xfff4dd,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  softenHalo(floodHaloMat);
  const floodBeamMat = new THREE.MeshBasicMaterial({
    color: 0xfff0cc,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  softenBeam(floodBeamMat);
  const sconceHaloMat = new THREE.MeshBasicMaterial({
    color: 0xffd27a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  softenHalo(sconceHaloMat);
  activeSconceHaloMat = sconceHaloMat;

  const floodFlareSpriteTex = makeGlowSpriteTexture(
    'rgba(255,252,240,1)',
    'rgba(255,240,205,0.44)',
    'rgba(255,220,160,0)'
  );
  const floodFlareSpriteMat = new THREE.SpriteMaterial({
    map: floodFlareSpriteTex || undefined,
    color: 0xfff6e5,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: true,
  });
  const arcadeLanternSpriteTex = makeGlowSpriteTexture(
    'rgba(255,232,178,1)',
    'rgba(255,180,90,0.42)',
    'rgba(255,140,40,0)'
  );
  const arcadeLanternSpriteMat = new THREE.SpriteMaterial({
    map: arcadeLanternSpriteTex || undefined,
    color: 0xffd28a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: true,
  });
  const pressFasciaGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4bc,
    emissive: 0xffbe66,
    emissiveIntensity: 0.05,
    roughness: 0.38,
    metalness: 0.05,
    userData: { keepPBR: true, noBake: true },
  });

  const nightSignMaterials = [];
  const registerSign = (text, bg, fg, w, h, baseIntensity = 0.25) => {
    const mat = createSignMaterial(ctx, text, bg, fg, w, h, baseIntensity);
    nightSignMaterials.push({ mat, day: baseIntensity, night: Math.min(1.15, baseIntensity + 0.7) });
    return mat;
  };

  // =========================================================================
  // 1. BRADFIELD HALL ("THE CORNELL WEATHER MACHINE") — x = 726.4, z = 18.0
  // =========================================================================
  const bradfieldX = 726.4;
  const bradfieldZ = 18.0;
  const bradfieldY = getH(bradfieldX, bradfieldZ);
  const bradfield = new THREE.Group();
  bradfield.name = 'bradfieldHall';
  bradfield.position.set(bradfieldX, bradfieldY, bradfieldZ);
  group.add(bradfield);

  // Deeply grounded brutalist plinth (sunk 4m below terrain)
  placeMesh(bradfield, new THREE.BoxGeometry(28, 5.2, 22), mats.darkConcrete, 0, -1.4, 0);
  // Entrance podium & canopy on West face
  placeMesh(bradfield, new THREE.BoxGeometry(6, 3.8, 12), mats.concrete, -14.5, 1.9, 0);
  placeMesh(bradfield, new THREE.BoxGeometry(6.6, 0.45, 12.6), mats.carnelian, -14.5, 4.0, 0);
  const bradfieldSignMat = registerSign('BRADFIELD HALL', '#111111', '#FFFFFF', 512, 96, 0.25);
  placeMesh(bradfield, new THREE.BoxGeometry(0.15, 1.0, 7.6), bradfieldSignMat, -17.6, 3.65, 0, false);

  // Grounded West entrance stoop (steps, bronze handrails, recessed glazed doors, planters, bike rack)
  addEntranceStoop(bradfield, {
    x: -17.5,
    y: 0.1,
    z: 0,
    rotY: -Math.PI / 2,
    width: 6.4,
    steps: 3,
    stepRise: 0.24,
    stepRun: 0.55,
    doorW: 3.4,
    doorH: 2.55,
    stepMat: mats.graniteStep,
    railMat: mats.bronze,
    frameMat: mats.darkConcrete,
    glassMat: mats.mullionGlass,
    lampMat: mats.warmLamp,
  });
  addPlanter(bradfield, -18.2, 0.1, -4.6, 1.4, 2.2, mats.limestone, mats.soil, mats.foliage);
  addPlanter(bradfield, -18.2, 0.1, 4.6, 1.4, 2.2, mats.limestone, mats.soil, mats.foliage);
  const bradRackY = getH(bradfieldX - 21.8, bradfieldZ + 7.2) - bradfieldY;
  addBikeRack(bradfield, -21.8, bradRackY, 7.2, Math.PI / 2, 5, mats.steel, mats.concrete);
  const bradBenchY = getH(bradfieldX - 21.5, bradfieldZ - 6.8) - bradfieldY;
  addBench(bradfield, -21.5, bradBenchY, -6.8, Math.PI / 2, mats.wood, mats.jetBlack);

  // Main 11-story windowless warm-brick brutalist tower shaft (Ulrich Franzen, 1969)
  placeMesh(bradfield, new THREE.BoxGeometry(23, 38.0, 17), mats.bradfieldBrick, 0, 20.2, 0);

  // Brutalist dark-concrete piloti arcade piers & deep shadow reveals (y=0..4.2) on North, South & East faces
  placeMesh(bradfield, new THREE.BoxGeometry(22.4, 4.1, 0.55), mats.arcadeVoid, 0, 2.05, -8.35, false);
  placeMesh(bradfield, new THREE.BoxGeometry(22.4, 4.1, 0.55), mats.arcadeVoid, 0, 2.05, 8.35, false);
  placeMesh(bradfield, new THREE.BoxGeometry(0.55, 4.1, 16.4), mats.arcadeVoid, 11.35, 2.05, 0, false);
  for (const px of [-9.6, -5.6, -1.8, 1.8, 5.6, 9.6]) {
    placeMesh(bradfield, new THREE.BoxGeometry(1.15, 4.3, 1.25), mats.darkConcrete, px, 2.1, -8.45);
    placeMesh(bradfield, new THREE.BoxGeometry(1.15, 4.3, 1.25), mats.darkConcrete, px, 2.1, 8.45);
  }
  for (const pz of [-6.4, -2.2, 2.2, 6.4]) {
    placeMesh(bradfield, new THREE.BoxGeometry(1.25, 4.3, 1.15), mats.darkConcrete, 11.45, 2.1, pz);
  }
  placeMesh(bradfield, new THREE.BoxGeometry(23.6, 0.55, 17.6), mats.concrete, 0, 4.3, 0);

  // Twin projecting sheer brick mechanical & elevator shafts on East & West facades (Franzen's articulated profile)
  for (const sx of [-12.6, 12.6]) {
    const dir = Math.sign(sx);
    for (const sz of [-4.6, 4.6]) {
      placeMesh(bradfield, new THREE.BoxGeometry(2.6, 38.4, 5.2), mats.bradfieldBrick, sx, 20.4, sz);
      // Recessed dark-concrete vertical shadow reveal slots separating shaft from main brick core
      placeMesh(bradfield, new THREE.BoxGeometry(0.45, 38.0, 0.38), mats.darkConcrete, dir * 11.55, 20.2, sz - 2.62, false);
      placeMesh(bradfield, new THREE.BoxGeometry(0.45, 38.0, 0.38), mats.darkConcrete, dir * 11.55, 20.2, sz + 2.62, false);
      // Stepped corbeled brick pilaster fins framing outer shaft corners
      placeMesh(bradfield, new THREE.BoxGeometry(0.7, 36.2, 0.65), mats.bradfieldBrick, sx + dir * 1.35, 19.3, sz - 2.2);
      placeMesh(bradfield, new THREE.BoxGeometry(0.7, 36.2, 0.65), mats.bradfieldBrick, sx + dir * 1.35, 19.3, sz + 2.2);
      placeMesh(bradfield, new THREE.BoxGeometry(0.55, 31.0, 1.6), mats.bradfieldBrick, sx + dir * 1.25, 16.8, sz);
      // Cantilevered brick exhaust-hood cowl & dark horizontal louver grille capping shaft below y=38.6
      placeMesh(bradfield, new THREE.BoxGeometry(3.4, 1.35, 5.7), mats.bradfieldBrick, sx + dir * 0.45, 37.9, sz);
      placeMesh(bradfield, new THREE.BoxGeometry(3.6, 0.24, 5.9), mats.concrete, sx + dir * 0.45, 38.62, sz);
      for (let ly = 36.6; ly <= 37.15; ly += 0.25) {
        placeMesh(bradfield, new THREE.BoxGeometry(0.22, 0.1, 4.4), mats.jetBlack, sx + dir * 1.36, ly, sz, false);
      }
    }
  }
  // Projecting central brick stairwell piers on North & South sheer walls
  for (const sz of [-9.4, 9.4]) {
    const dir = Math.sign(sz);
    placeMesh(bradfield, new THREE.BoxGeometry(6.8, 38.4, 2.0), mats.bradfieldBrick, 0, 20.4, sz);
    // Recessed vertical shadow reveal slots
    placeMesh(bradfield, new THREE.BoxGeometry(0.38, 38.0, 0.45), mats.darkConcrete, -3.45, 20.2, dir * 8.55, false);
    placeMesh(bradfield, new THREE.BoxGeometry(0.38, 38.0, 0.45), mats.darkConcrete, 3.45, 20.2, dir * 8.55, false);
    // Stepped corbeled brick pilaster fins
    placeMesh(bradfield, new THREE.BoxGeometry(0.8, 36.0, 0.7), mats.bradfieldBrick, -2.9, 19.2, sz + dir * 1.05);
    placeMesh(bradfield, new THREE.BoxGeometry(0.8, 36.0, 0.7), mats.bradfieldBrick, 2.9, 19.2, sz + dir * 1.05);
    // Cantilevered brick exhaust-hood cowl & louver grille below y=38.6
    placeMesh(bradfield, new THREE.BoxGeometry(7.3, 1.35, 2.85), mats.bradfieldBrick, 0, 37.9, sz + dir * 0.45);
    placeMesh(bradfield, new THREE.BoxGeometry(7.5, 0.24, 3.05), mats.concrete, 0, 38.62, sz + dir * 0.45);
    for (let ly = 36.6; ly <= 37.15; ly += 0.25) {
      placeMesh(bradfield, new THREE.BoxGeometry(5.6, 0.1, 0.22), mats.jetBlack, 0, ly, sz + dir * 1.06, false);
    }
  }

  // Subtle horizontal concrete relief reveals across the monolithic brick shaft
  for (const bandY of [11.5, 21.5, 31.5]) {
    placeMesh(bradfield, new THREE.BoxGeometry(23.5, 0.45, 17.5), mats.concrete, 0, bandY, 0);
  }

  // Signature 11th-story continuous dark-glass ribbon window band with dark-bronze mullions & concrete sun-hood fins
  placeMesh(bradfield, new THREE.BoxGeometry(22.4, 2.2, 16.4), mats.darkConcrete, 0, 39.8, 0);
  placeMesh(bradfield, new THREE.BoxGeometry(22.7, 1.55, 16.7), mats.mullionGlass, 0, 39.8, 0, false);
  for (let mx = -10.5; mx <= 10.51; mx += 2.1) {
    placeMesh(bradfield, new THREE.BoxGeometry(0.14, 1.7, 0.22), mats.darkBronzeSpandrel, mx, 39.8, 8.4, false);
    placeMesh(bradfield, new THREE.BoxGeometry(0.14, 1.7, 0.22), mats.darkBronzeSpandrel, mx, 39.8, -8.4, false);
    placeMesh(bradfield, new THREE.BoxGeometry(0.24, 0.9, 0.72), mats.concrete, mx, 40.35, 8.65, false);
    placeMesh(bradfield, new THREE.BoxGeometry(0.24, 0.9, 0.72), mats.concrete, mx, 40.35, -8.65, false);
  }
  for (let mz = -7.2; mz <= 7.21; mz += 2.4) {
    placeMesh(bradfield, new THREE.BoxGeometry(0.22, 1.7, 0.14), mats.darkBronzeSpandrel, 11.4, 39.8, mz, false);
    placeMesh(bradfield, new THREE.BoxGeometry(0.22, 1.7, 0.14), mats.darkBronzeSpandrel, -11.4, 39.8, mz, false);
    placeMesh(bradfield, new THREE.BoxGeometry(0.72, 0.9, 0.24), mats.concrete, 11.65, 40.35, mz, false);
    placeMesh(bradfield, new THREE.BoxGeometry(0.72, 0.9, 0.24), mats.concrete, -11.65, 40.35, mz, false);
  }

  // Stark cantilevered top parapet & mechanical penthouse (up to y + 44m)
  placeMesh(bradfield, new THREE.BoxGeometry(25.2, 1.35, 19.2), mats.bradfieldBrick, 0, 41.35, 0);
  placeMesh(bradfield, new THREE.BoxGeometry(25.6, 0.32, 19.6), mats.concrete, 0, 42.15, 0);
  // Perimeter concrete maintenance catwalk curb, 4 corner brick exhaust bulkheads & SW meteorological mast
  placeMesh(bradfield, new THREE.BoxGeometry(23.2, 0.36, 0.45), mats.concrete, 0, 42.48, 8.65, false);
  placeMesh(bradfield, new THREE.BoxGeometry(23.2, 0.36, 0.45), mats.concrete, 0, 42.48, -8.65, false);
  placeMesh(bradfield, new THREE.BoxGeometry(0.45, 0.36, 17.2), mats.concrete, -11.4, 42.48, 0, false);
  placeMesh(bradfield, new THREE.BoxGeometry(0.45, 0.36, 17.2), mats.concrete, 11.4, 42.48, 0, false);
  for (const bx of [-10.6, 10.6]) {
    for (const bz of [-7.6, 7.6]) {
      placeMesh(bradfield, new THREE.BoxGeometry(2.3, 1.35, 2.3), mats.bradfieldBrick, bx, 42.95, bz);
      placeMesh(bradfield, new THREE.BoxGeometry(2.45, 0.28, 2.45), mats.steel, bx, 43.72, bz, false);
    }
  }
  // Slender stainless-steel meteorological anemometer/sensor mast on SW parapet corner
  placeMesh(bradfield, new THREE.CylinderGeometry(0.06, 0.1, 5.2, 8), mats.barrelMetal, -11.3, 44.8, 8.3, false);
  placeMesh(bradfield, new THREE.BoxGeometry(1.4, 0.06, 0.06), mats.barrelMetal, -11.3, 47.0, 8.3, false);
  placeMesh(bradfield, new THREE.BoxGeometry(0.06, 0.06, 1.4), mats.barrelMetal, -11.3, 46.6, 8.3, false);
  for (const [ax, az] of [[-12.0, 8.3], [-10.6, 8.3], [-11.3, 9.0]]) {
    placeMesh(bradfield, new THREE.SphereGeometry(0.11, 6, 6), mats.crispWhite, ax, 47.05, az, false);
  }
  placeMesh(bradfield, new THREE.BoxGeometry(19.0, 2.1, 13.0), mats.darkConcrete, 0, 43.0, 0);
  // Roof slab cap at y + 44m
  placeMesh(bradfield, new THREE.BoxGeometry(19.8, 0.45, 13.8), mats.concrete, 0, 44.0, 0);

  // r/Cornell Easter Egg: THE CORNELL WEATHER MACHINE on roof (y + 44m)
  const weatherMachine = new THREE.Group();
  weatherMachine.position.set(0, 44.2, 0);
  bradfield.add(weatherMachine);

  // Heavy octagonal dark-steel turret & Carnelian hazard collar
  placeMesh(weatherMachine, new THREE.CylinderGeometry(3.4, 4.1, 1.4, 8), mats.jetBlack, 0, 0.7, 0);
  placeMesh(weatherMachine, new THREE.CylinderGeometry(3.55, 3.55, 0.28, 8), mats.carnelian, 0, 1.1, 0);

  // Weather-reactive emissive material for the Tesla spire, orb, and dish emitter
  const weatherGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd27a,
    emissive: 0xffb830,
    emissiveIntensity: 1.6,
    roughness: 0.15,
    metalness: 0.2,
  });

  // Rotating parabolic dish assembly (offset slightly West on turret deck)
  const dishYaw = new THREE.Group();
  dishYaw.position.set(-2.6, 1.4, 0);
  weatherMachine.add(dishYaw);

  placeMesh(dishYaw, new THREE.CylinderGeometry(0.65, 0.85, 1.8, 8), mats.steel, 0, 0.9, 0);
  const dishTilt = new THREE.Group();
  dishTilt.position.set(0, 2.0, 0);
  dishTilt.rotation.x = -0.5;
  dishYaw.add(dishTilt);

  // Procedural parabolic dish using LatheGeometry
  const dishPoints = [];
  for (let i = 0; i <= 8; i++) {
    const r = (i / 8) * 4.2;
    const dy = 0.14 * r * r;
    dishPoints.push(new THREE.Vector2(r, dy));
  }
  const dishGeo = new THREE.LatheGeometry(dishPoints, 18);
  const dishMat = new THREE.MeshStandardMaterial({
    color: 0xf4f6f8,
    roughness: 0.35,
    metalness: 0.35,
    side: THREE.DoubleSide,
  });
  placeMesh(dishTilt, dishGeo, dishMat, 0, 0, 0);
  // Carnelian accent rim around dish
  const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.14, 8, 24), mats.carnelian);
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = 0.14 * 4.2 * 4.2;
  dishTilt.add(rimTorus);

  // 3 feed-horn tripod struts + glowing focal emitter
  const strutGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.8, 6);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const strut = new THREE.Mesh(strutGeo, mats.jetBlack);
    strut.position.set(Math.cos(a) * 1.4, 2.6, Math.sin(a) * 1.4);
    strut.rotation.z = Math.cos(a) * 0.48;
    strut.rotation.x = -Math.sin(a) * 0.48;
    dishTilt.add(strut);
  }
  placeMesh(dishTilt, new THREE.SphereGeometry(0.55, 12, 10), weatherGlowMat, 0, 4.1, 0, false);

  // Glowing Tesla-coil spire on East half of roof deck
  const teslaGroup = new THREE.Group();
  teslaGroup.position.set(3.2, 1.2, 0);
  weatherMachine.add(teslaGroup);

  placeMesh(teslaGroup, new THREE.CylinderGeometry(0.28, 0.65, 8.6, 10), mats.jetBlack, 0, 4.3, 0);
  for (let i = 0; i < 3; i++) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(1.4 - i * 0.25, 0.22, 8, 20), mats.copper);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 2.6 + i * 2.1;
    coil.castShadow = true;
    teslaGroup.add(coil);
  }
  const plasmaOrb = placeMesh(teslaGroup, new THREE.IcosahedronGeometry(1.15, 1), weatherGlowMat, 0, 9.2, 0, false);
  const energyRing1 = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.09, 8, 24), weatherGlowMat);
  energyRing1.position.y = 9.2;
  teslaGroup.add(energyRing1);
  const energyRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.08, 8, 24), weatherGlowMat);
  energyRing2.position.y = 9.2;
  energyRing2.rotation.x = Math.PI / 2;
  teslaGroup.add(energyRing2);

  anchors.weatherMachine = new THREE.Vector3(bradfieldX, bradfieldY + 46, bradfieldZ);
  anchors.bradfield = new THREE.Vector3(bradfieldX, bradfieldY, bradfieldZ);

  // =========================================================================
  // 2. SCHOELLKOPF FIELD & CRESCENT — x = 505, z = 431
  // =========================================================================
  const fieldX = 505;
  const fieldZ = 431;
  const fieldY = getH(fieldX, fieldZ);
  // Lift playing field +0.45m so turf cleanly clears East Hill DEM (+0.65m at x=+28) while keeping field level
  const fieldLift = 0.45;
  const stadiumY = fieldY + fieldLift;
  const stadium = new THREE.Group();
  stadium.name = 'schoellkopfStadium';
  stadium.position.set(fieldX, stadiumY, fieldZ);
  group.add(stadium);

  // Broad sunken terrace foundation (bottom stays at fieldY - 6.05m to match East Hill slope without deepening)
  placeMesh(stadium, new THREE.BoxGeometry(156, 6.2 + fieldLift, 138), mats.darkConcrete, 0, -2.95 - fieldLift * 0.5, 0);
  // Track / sideline apron
  placeMesh(stadium, new THREE.BoxGeometry(72, 0.22, 114), mats.asphalt, 0, 0.16, 0);

  // East sideline limestone/concrete retaining wall + draped embankment hiding rising NE/E/SE hillside (+2.88m at 541, 374)
  {
    const wallSegs = 12;
    const zMin = -57.2;
    const zMax = 57.2;
    const segLen = (zMax - zMin) / wallSegs;
    for (let i = 0; i < wallSegs; i++) {
      const cz = zMin + (i + 0.5) * segLen;
      const hOuter = Math.max(
        getH(fieldX + 36.0, fieldZ + cz - segLen * 0.5),
        getH(fieldX + 36.0, fieldZ + cz),
        getH(fieldX + 36.0, fieldZ + cz + segLen * 0.5)
      ) - stadiumY;
      const wallTop = Math.max(1.35, hOuter + 0.42);
      const wallBot = -0.35;
      const wallH = wallTop - wallBot;
      placeScaledBox(stadium, 0.85, wallH, segLen + 0.12, mats.limestone, 29.45, (wallTop + wallBot) * 0.5, cz, 2.4);
      placeMesh(stadium, new THREE.BoxGeometry(1.06, 0.2, segLen + 0.14), mats.creamStone, 29.45, wallTop + 0.1, cz, false);
      // Weathered concrete pilaster buttress joint between retaining wall bays
      if (i > 0) {
        placeMesh(stadium, new THREE.BoxGeometry(1.02, wallH + 0.08, 0.42), mats.concrete, 29.42, (wallTop + wallBot) * 0.5, zMin + i * segLen, false);
      }
    }
    // North-East & South-East corner return retaining walls closing the embankment ends cleanly
    for (const endZ of [-57.2, 57.2]) {
      const hEnd = Math.max(getH(fieldX + 30.0, fieldZ + endZ), getH(fieldX + 36.5, fieldZ + endZ)) - stadiumY;
      const endTop = Math.max(1.35, hEnd + 0.42);
      const endH = endTop + 0.35;
      placeScaledBox(stadium, 8.6, endH, 0.85, mats.limestone, 33.7, endTop - endH * 0.5, endZ, 2.4);
      placeMesh(stadium, new THREE.BoxGeometry(8.8, 0.2, 1.06), mats.creamStone, 33.7, endTop + 0.1, endZ, false);
    }
    // Draped concrete/limestone terrace embankment covering x = 29.6..38.0 so no bare terrain pokes through apron
    const bankGeo = new THREE.PlaneGeometry(8.6, 114.6, 6, 28);
    bankGeo.rotateX(-Math.PI / 2);
    const bPos = bankGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const lx = bPos.getX(i) + 33.8;
      const lz = bPos.getZ(i);
      const demRel = getH(fieldX + lx, fieldZ + lz) - stadiumY;
      bPos.setXYZ(i, lx, Math.max(0.32, demRel + 0.24), lz);
    }
    bankGeo.computeVertexNormals();
    const bankMesh = new THREE.Mesh(bankGeo, mats.concrete);
    bankMesh.receiveShadow = true;
    stadium.add(bankMesh);
  }

  // Full Schoellkopf Field turf surface: single base slab + single crisp 1024x2048 painted canvas
  placeMesh(stadium, new THREE.BoxGeometry(56, 0.14, 106), mats.turfDark, 0, 0.3, 0);

  let fieldTex = null;
  if (typeof document !== 'undefined') {
    const fieldCanvas = document.createElement('canvas');
    fieldCanvas.width = 1024;
    fieldCanvas.height = 2048;
    const fc = fieldCanvas.getContext('2d');
    if (fc) {
      fc.save();
      fc.scale(1024 / 56, 2048 / 106);
      fc.translate(28, 53);

      // Base turf green
      fc.fillStyle = '#246928';
      fc.fillRect(-28, -53, 56, 106);

      // Ten 8.4m mowed turf bands between goal lines (z = -42..42)
      const bandLen = 8.4;
      for (let i = 0; i < 10; i++) {
        fc.fillStyle = i % 2 === 0 ? '#2e7d32' : '#246928';
        fc.fillRect(-25, -42 + i * bandLen, 50, bandLen);
      }

      // Carnelian Red end zones (|z| = 42..50)
      fc.fillStyle = '#B31B1B';
      fc.fillRect(-25, -50, 50, 8);
      fc.fillRect(-25, 42, 50, 8);

      // White 1.5m perimeter border outside x = +-25 and z = +-50
      fc.fillStyle = '#FFFFFF';
      fc.fillRect(-26.5, -51.5, 1.5, 103);
      fc.fillRect(25, -51.5, 1.5, 103);
      fc.fillRect(-26.5, -51.5, 53, 1.5);
      fc.fillRect(-26.5, 50, 53, 1.5);

      // Goal lines (0.3m wide at z = +-42)
      fc.fillRect(-25, -42 - 0.15, 50, 0.3);
      fc.fillRect(-25, 42 - 0.15, 50, 0.3);

      // 5-yard lines every 4.2m between goal lines (0.16m wide)
      for (let i = 1; i < 20; i++) {
        const lz = -42 + i * 4.2;
        fc.fillRect(-25, lz - 0.08, 50, 0.16);
      }

      // Hash marks every 0.84m between goal lines (0.6m long x 0.1m wide) at x = +-24.2 and +-6
      for (let i = 1; i < 100; i++) {
        if (i % 5 === 0) continue;
        const hz = -42 + i * 0.84;
        for (const hx of [-24.2, -6, 6, 24.2]) {
          fc.fillRect(hx - 0.3, hz - 0.05, 0.6, 0.1);
        }
      }

      // Yard-line numbers (10..50..10) reading upright from their nearest sideline
      const yardNums = ['10', '20', '30', '40', '50', '40', '30', '20', '10'];
      fc.fillStyle = '#FFFFFF';
      fc.font = '900 2.4px sans-serif';
      fc.textAlign = 'center';
      fc.textBaseline = 'middle';
      for (let i = 0; i < yardNums.length; i++) {
        const nz = -33.6 + 8.4 * i;
        fc.save();
        fc.translate(17, nz);
        fc.rotate(-Math.PI / 2);
        fc.fillText(yardNums[i], 0, 0);
        fc.restore();

        fc.save();
        fc.translate(-17, nz);
        fc.rotate(Math.PI / 2);
        fc.fillText(yardNums[i], 0, 0);
        fc.restore();
      }

      // End zone lettering: BIG RED north (right from Crescent), CORNELL south (left from Crescent)
      fc.font = '900 5.5px sans-serif';
      fc.save();
      fc.translate(0, -46);
      fc.fillText('BIG RED', 0, 0, 40);
      fc.restore();

      fc.save();
      fc.translate(0, 46);
      fc.rotate(Math.PI);
      fc.fillText('CORNELL', 0, 0, 40);
      fc.restore();

      // Midfield chamfered block C (9m wide x 7m tall, red fill, 0.35m white outline), upright from Crescent (East)
      fc.save();
      fc.rotate(-Math.PI / 2);
      fc.beginPath();
      fc.moveTo(4.5, -1.1);
      fc.lineTo(4.5, -2.5);
      fc.lineTo(3.5, -3.5);
      fc.lineTo(-3.5, -3.5);
      fc.lineTo(-4.5, -2.5);
      fc.lineTo(-4.5, 2.5);
      fc.lineTo(-3.5, 3.5);
      fc.lineTo(3.5, 3.5);
      fc.lineTo(4.5, 2.5);
      fc.lineTo(4.5, 1.1);
      fc.lineTo(2.5, 1.1);
      fc.lineTo(2.5, 1.35);
      fc.lineTo(2.15, 1.7);
      fc.lineTo(-2.15, 1.7);
      fc.lineTo(-2.5, 1.35);
      fc.lineTo(-2.5, -1.35);
      fc.lineTo(-2.15, -1.7);
      fc.lineTo(2.15, -1.7);
      fc.lineTo(2.5, -1.35);
      fc.lineTo(2.5, -1.1);
      fc.closePath();
      fc.fillStyle = '#B31B1B';
      fc.fill();
      fc.lineWidth = 0.35;
      fc.lineJoin = 'miter';
      fc.strokeStyle = '#FFFFFF';
      fc.stroke();
      fc.restore();

      fc.restore();
    }
    fieldTex = new THREE.CanvasTexture(fieldCanvas);
    fieldTex.colorSpace = THREE.SRGBColorSpace;
    fieldTex.anisotropy = 8;
  }

  const fieldSurfaceMat = new THREE.MeshStandardMaterial({
    map: fieldTex,
    color: fieldTex ? 0xffffff : 0x246928,
    roughness: 0.92,
    metalness: 0.0,
  });
  const fieldSurface = new THREE.Mesh(new THREE.PlaneGeometry(56, 106), fieldSurfaceMat);
  fieldSurface.rotation.x = -Math.PI / 2;
  fieldSurface.position.set(0, 0.4, 0);
  fieldSurface.receiveShadow = true;
  stadium.add(fieldSurface);

  // Bright yellow H-shaped goalposts at both ends
  function buildGoalpost(zPos, dir) {
    const gp = new THREE.Group();
    gp.position.set(0, 0.35, zPos);
    // Base post & gooseneck
    placeMesh(gp, new THREE.CylinderGeometry(0.14, 0.16, 3.1, 8), mats.goalpostYellow, 0, 1.55, dir * 1.1);
    const neck = placeMesh(gp, new THREE.CylinderGeometry(0.12, 0.12, 1.2, 8), mats.goalpostYellow, 0, 3.1, dir * 0.55);
    neck.rotation.x = Math.PI / 2;
    // Crossbar
    const crossbar = placeMesh(gp, new THREE.CylinderGeometry(0.11, 0.11, 5.8, 8), mats.goalpostYellow, 0, 3.1, 0);
    crossbar.rotation.z = Math.PI / 2;
    // Left & right uprights
    placeMesh(gp, new THREE.CylinderGeometry(0.09, 0.1, 6.8, 8), mats.goalpostYellow, -2.85, 6.5, 0);
    placeMesh(gp, new THREE.CylinderGeometry(0.09, 0.1, 6.8, 8), mats.goalpostYellow, 2.85, 6.5, 0);
    // Tiny Carnelian Red wind ribbons
    placeMesh(gp, new THREE.BoxGeometry(0.12, 0.7, 0.25), mats.carnelian, -2.85, 10.1, 0, false);
    placeMesh(gp, new THREE.BoxGeometry(0.12, 0.7, 0.25), mats.carnelian, 2.85, 10.1, 0, false);
    stadium.add(gp);
  }
  buildGoalpost(-49.2, -1);
  buildGoalpost(49.2, 1);

  // Field perimeter postcard detail: 8 orange end-zone pylons, West sideline down-box/chain-crew & sideline water-cooler tables
  {
    const pylonMat = new THREE.MeshStandardMaterial({ color: 0xff5a12, roughness: 0.42, metalness: 0.05 });
    const pylonGeo = new THREE.BoxGeometry(0.14, 0.48, 0.14);
    for (const px of [-25, 25]) {
      for (const pz of [-50, -42, 42, 50]) {
        placeMesh(stadium, pylonGeo, pylonMat, px, 0.64, pz, false);
      }
    }
    // West sideline chain-crew yard markers (z = -10, 0) & down-box (z = -5) at x = -26.8
    const poleGeo = new THREE.CylinderGeometry(0.032, 0.038, 2.25, 8);
    for (const cz of [-10, 0]) {
      placeMesh(stadium, poleGeo, mats.steel, -26.8, 1.52, cz, false);
      placeMesh(stadium, new THREE.CylinderGeometry(0.18, 0.18, 0.08, 12), pylonMat, -26.8, 2.48, cz, false).rotation.z = Math.PI / 2;
      placeMesh(stadium, new THREE.BoxGeometry(0.08, 0.28, 0.28), mats.crispWhite, -26.8, 2.12, cz, false);
    }
    placeMesh(stadium, new THREE.BoxGeometry(0.035, 0.035, 10.0), mats.jetBlack, -26.8, 0.43, -5.0, false);
    placeMesh(stadium, poleGeo, mats.steel, -26.8, 1.52, -5.0, false);
    placeMesh(stadium, new THREE.BoxGeometry(0.10, 0.46, 0.36), mats.jetBlack, -26.8, 2.38, -5.0, false);
    placeMesh(stadium, new THREE.BoxGeometry(0.12, 0.32, 0.24), mats.crispWhite, -26.8, 2.38, -5.0, false);

    // Weathered timber-and-steel player water-cooler / helmet tables behind East & West team benches (x = ±29.2, z = ±7)
    const tblTopGeo = new THREE.BoxGeometry(0.72, 0.08, 2.25);
    const tblLegGeo = new THREE.BoxGeometry(0.07, 0.78, 0.07);
    const jugGeo = new THREE.CylinderGeometry(0.22, 0.20, 0.52, 10);
    const jugLidGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.07, 10);
    const helmetGeo = new THREE.SphereGeometry(0.15, 8, 8);
    for (const tx of [-29.2, 29.2]) {
      for (const tz of [-7, 7]) {
        placeMesh(stadium, tblTopGeo, mats.wood, tx, 1.18, tz, true);
        for (const [ox, oz] of [[-0.28, -0.98], [0.28, -0.98], [-0.28, 0.98], [0.28, 0.98]]) {
          placeMesh(stadium, tblLegGeo, mats.steel, tx + ox, 0.79, tz + oz, false);
        }
        placeMesh(stadium, jugGeo, pylonMat, tx, 1.48, tz - 0.55, false);
        placeMesh(stadium, jugLidGeo, mats.crispWhite, tx, 1.77, tz - 0.55, false);
        placeMesh(stadium, helmetGeo, mats.carnelian, tx, 1.36, tz + 0.38, false);
        placeMesh(stadium, helmetGeo, mats.crispWhite, tx, 1.36, tz + 0.78, false);
      }
    }
  }

  // Massive curved stone-and-concrete SCHOELLKOPF CRESCENT along East side (centered around world x = 566, z = 431 -> local x = +61, z = 0)
  const crescent = new THREE.Group();
  // Arc center sits West of the Crescent so the curve embraces the field gracefully
  const arcCenterX = -44;
  const baseRadius = 86;
  const arcSegments = 14;
  const arcSpan = 1.08; // ~62 degrees
  const wavingFlags = [];

  const pennantShape = new THREE.Shape();
  pennantShape.moveTo(0, -0.7);
  pennantShape.lineTo(0, 0.7);
  pennantShape.lineTo(2.8, 0);
  pennantShape.closePath();
  const pennantGeo = new THREE.ShapeGeometry(pennantShape);
  pennantGeo.rotateY(-Math.PI / 2);
  const pennantMat = new THREE.MeshStandardMaterial({
    color: 0xb31b1b,
    emissive: new THREE.Color(0xb31b1b),
    emissiveIntensity: 0.05,
    roughness: 0.45,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const arcadeLanternGeo = new THREE.SphereGeometry(0.26, 8, 6);
  const arcadeLanterns = new THREE.InstancedMesh(arcadeLanternGeo, mats.warmLamp, arcSegments);
  const lanternDummy = new THREE.Object3D();

  // Instanced classical Roman colonnade loggia & arcade trim for all 14 Crescent segments
  const loggiaH = 3.8;
  const colsPerSeg = 4; // two Tuscan column pairs per curved arcade bay
  const totalLoggiaCols = arcSegments * colsPerSeg;
  const loggiaColShafts = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.24, 0.29, loggiaH - 0.62, 10),
    mats.creamStone,
    totalLoggiaCols
  );
  const loggiaColBases = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.76, 0.32, 0.76),
    mats.creamStone,
    totalLoggiaCols
  );
  const loggiaColCaps = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.84, 0.32, 0.84),
    mats.creamStone,
    totalLoggiaCols
  );
  loggiaColShafts.castShadow = true;
  loggiaColShafts.receiveShadow = true;

  const baseOuterR = baseRadius + 10 * 2.55;
  const baseArchR = (baseOuterR * (arcSpan / arcSegments) + 0.45) * 0.28;
  const archivoltInst = new THREE.InstancedMesh(
    new THREE.TorusGeometry(baseArchR + 0.14, 0.22, 6, 16, Math.PI),
    mats.creamStone,
    arcSegments
  );
  // Instanced carved trapezoidal limestone keystones crowning every exterior Roman arcade archivolt
  const keystoneInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.46, 0.28, 0.94, 4),
    mats.creamStone,
    arcSegments
  );
  keystoneInst.castShadow = true;
  keystoneInst.receiveShadow = true;
  // Dusk-responsive warm limestone cornice grazing strip beneath upper colonnade entablature (0 PointLights)
  const corniceGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd89b,
    emissive: 0xffab42,
    emissiveIntensity: 0.02,
    roughness: 0.36,
    metalness: 0.1,
  });
  nightSignMaterials.push({ mat: corniceGlowMat, day: 0.02, night: 0.92 });
  const champYears = ['1915', '1921', '1922', '1923', '1939'];
  const pilasterBaseInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(3.45, 1.35, 1.85),
    mats.creamStone,
    arcSegments
  );
  const pilasterCapInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(3.45, 0.85, 1.85),
    mats.creamStone,
    arcSegments
  );
  const instDummy = new THREE.Object3D();
  const benchSlatMatrices = [];
  let colIdx = 0;

  for (let s = 0; s < arcSegments; s++) {
    const theta = -arcSpan / 2 + ((s + 0.5) / arcSegments) * arcSpan;
    const segAngle = arcSpan / arcSegments;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const segGroup = new THREE.Group();
    segGroup.position.set(arcCenterX + cosT * baseRadius, 0, sinT * baseRadius);
    segGroup.rotation.y = -theta;

    // Sweeping Crescent profile: tallest at midfield (s=6..7), tapering gracefully toward N/S ends
    const centerNorm = Math.cos((theta / (arcSpan * 0.5)) * (Math.PI * 0.42));
    const tiers = 7 + Math.round(centerNorm * 3); // 7 tiers at ends -> 10 tiers at midfield
    for (let t = 0; t < tiers; t++) {
      const r = baseRadius + t * 2.55;
      const chordW = r * segAngle + 0.35;
      const tierH = 1.55 + t * 1.92 + 2.5 * (1 - t / 9);
      placeScaledBox(
        segGroup,
        2.62,
        tierH,
        chordW,
        t % 2 === 0 ? mats.concrete : mats.limestone,
        t * 2.55,
        tierH / 2 - 0.1,
        0,
        2.4
      );
      // Carnelian Red bench accent + weathered timber bench slats + crisp concrete seat-tread nosings & expansion joints
      placeMesh(segGroup, new THREE.BoxGeometry(0.18, 0.12, chordW + 0.04), mats.creamStone, t * 2.55 - 1.24, tierH - 0.14, 0, false);
      if (t % 2 === 1) {
        placeMesh(segGroup, new THREE.BoxGeometry(0.55, 0.22, chordW * 0.92), mats.carnelian, t * 2.55 - 0.8, tierH + 0.02, 0, false);
      } else {
        const rBench = baseRadius + t * 2.55 - 0.8;
        instDummy.position.set(arcCenterX + cosT * rBench, tierH - 0.02, sinT * rBench);
        instDummy.rotation.set(0, -theta, 0);
        instDummy.scale.set(1, 1, chordW * 0.92);
        instDummy.updateMatrix();
        benchSlatMatrices.push(instDummy.matrix.clone());
      }
      if (t % 3 === 0) {
        placeMesh(segGroup, new THREE.BoxGeometry(2.68, tierH + 0.04, 0.08), mats.darkConcrete, t * 2.55, tierH / 2 - 0.1, chordW * 0.5 - 0.04, false);
      }
    }

    // Outer classical Roman-coliseum limestone arcade wall along the back of the Crescent
    const outerR = baseRadius + 10 * 2.55;
    const outerW = outerR * segAngle + 0.45;
    const wallH = 16.8 + centerNorm * 5.2;
    const wallX = 10 * 2.55 + 0.8;

    // Sample outside grade along exterior face so plinth and arcade align with Crescent Drive / east terrace
    const sampleR = baseRadius + wallX + 2.2;
    const outerSamples = [-outerW / 2, 0, outerW / 2].map((lz) => {
      const wx = fieldX + arcCenterX + cosT * sampleR - sinT * lz;
      const wz = fieldZ + sinT * sampleR + cosT * lz;
      return getH(wx, wz) - stadiumY;
    });
    const outerGrade = Math.max(...outerSamples);
    const outerGradeMin = Math.min(...outerSamples);

    // Continuous terrain-sunk East exterior limestone base plinth + water-table ledge at outside grade
    const plinthTop = outerGrade + 0.35;
    const plinthBot = outerGradeMin - 1.8;
    const plinthH = Math.max(2.0, plinthTop - plinthBot);
    placeMesh(segGroup, new THREE.BoxGeometry(3.6, plinthH, outerW + 0.35), mats.limestone, wallX + 0.45, plinthTop - plinthH * 0.5, 0);
    placeMesh(segGroup, new THREE.BoxGeometry(3.88, 0.32, outerW + 0.42), mats.creamStone, wallX + 0.48, outerGrade + 0.35, 0, false);

    placeMesh(segGroup, new THREE.BoxGeometry(2.2, wallH, outerW), mats.limestone, wallX, wallH / 2 - 0.1, 0);
    // Recessed dark Roman-coliseum arched arcade opening on the East exterior face (true semicircular arch)
    const archW = outerW * 0.56;
    const archR = archW * 0.5;
    const archBaseY = outerGrade + 0.35;
    const archRectH = Math.max(3.2, wallH - 0.9 - archR - 0.7 - archBaseY);
    placeMesh(segGroup, new THREE.BoxGeometry(0.42, archRectH, archW), mats.arcadeVoid, wallX + 0.98, archBaseY + archRectH * 0.5, 0, false);
    const archCrown = placeMesh(
      segGroup,
      new THREE.CylinderGeometry(archR, archR, 0.42, 12, 1, false, 0, Math.PI),
      mats.arcadeVoid,
      wallX + 0.98,
      archBaseY + archRectH,
      0,
      false
    );
    archCrown.rotation.z = Math.PI / 2;
    // Limestone arch impost blocks on left/right jambs & central keystone (clear of dark arch opening)
    placeMesh(segGroup, new THREE.BoxGeometry(0.65, 0.42, 0.55), mats.creamStone, wallX + 1.02, archBaseY + archRectH, -(archW * 0.5 + 0.22), false);
    placeMesh(segGroup, new THREE.BoxGeometry(0.65, 0.42, 0.55), mats.creamStone, wallX + 1.02, archBaseY + archRectH, archW * 0.5 + 0.22, false);
    placeMesh(segGroup, new THREE.BoxGeometry(0.7, 0.85, 0.72), mats.creamStone, wallX + 1.04, archBaseY + archRectH + archR + 0.12, 0, false);
    // Classical limestone mid-cornice dividing main arcade from upper colonnade loggia + recessed shadow drip reveal
    placeMesh(segGroup, new THREE.BoxGeometry(2.58, 0.12, outerW + 0.08), mats.arcadeVoid, wallX + 0.06, wallH - 0.22, 0, false);
    placeMesh(segGroup, new THREE.BoxGeometry(2.8, 0.85, outerW + 0.1), mats.creamStone, wallX, wallH + 0.25, 0);
    // Vertical stone buttress pier between arcade bays
    placeMesh(segGroup, new THREE.BoxGeometry(3.0, wallH + 1.1, 1.35), mats.warmStone, wallX + 0.2, wallH / 2 + 0.35, outerW / 2 - 0.35);
    // Upper Carnelian Red frieze band facing the field
    placeMesh(segGroup, new THREE.BoxGeometry(0.4, 1.35, outerW), mats.carnelian, wallX - 1.15, wallH - 1.2, 0, false);

    // Upper classical Roman colonnade loggia: recessed dark gallery backing + soffit shadow + continuous entablature frieze & cornice drip reveal
    const loggiaBaseY = wallH + 0.68;
    placeMesh(segGroup, new THREE.BoxGeometry(0.9, loggiaH, outerW * 0.96), mats.arcadeVoid, wallX - 0.35, loggiaBaseY + loggiaH * 0.5, 0, false);
    placeMesh(segGroup, new THREE.BoxGeometry(2.25, 0.14, outerW * 0.96), mats.arcadeVoid, wallX + 0.18, loggiaBaseY + loggiaH - 0.04, 0, false);
    placeMesh(segGroup, new THREE.BoxGeometry(2.65, 0.92, outerW + 0.16), mats.creamStone, wallX + 0.05, loggiaBaseY + loggiaH + 0.46, 0);
    placeMesh(segGroup, new THREE.BoxGeometry(0.14, 0.07, outerW + 0.08), corniceGlowMat, wallX + 1.32, loggiaBaseY + loggiaH + 0.02, 0, false);
    placeMesh(segGroup, new THREE.BoxGeometry(2.82, 0.10, outerW + 0.18), mats.darkConcrete, wallX + 0.08, loggiaBaseY + loggiaH + 0.88, 0, false);
    placeMesh(segGroup, new THREE.BoxGeometry(2.95, 0.36, outerW + 0.24), mats.limestone, wallX + 0.05, loggiaBaseY + loggiaH + 1.06, 0);

    // Helper to convert segment-local (lx, ly, lz) into stadium-local world coordinates
    const setSegTransform = (lx, ly, lz, extraRotY = 0) => {
      const rTotal = baseRadius + lx;
      instDummy.position.set(
        arcCenterX + cosT * rTotal - sinT * lz,
        ly,
        sinT * rTotal + cosT * lz
      );
      instDummy.rotation.set(0, -theta + extraRotY, 0);
      instDummy.scale.set(1, 1, 1);
      instDummy.updateMatrix();
    };

    // Instanced paired Tuscan limestone columns along the upper loggia
    const colOffsets = [-outerW * 0.34, -outerW * 0.13, outerW * 0.13, outerW * 0.34];
    for (const cz of colOffsets) {
      setSegTransform(wallX + 0.72, loggiaBaseY + 0.16, cz);
      loggiaColBases.setMatrixAt(colIdx, instDummy.matrix);
      setSegTransform(wallX + 0.72, loggiaBaseY + loggiaH * 0.5, cz);
      loggiaColShafts.setMatrixAt(colIdx, instDummy.matrix);
      setSegTransform(wallX + 0.72, loggiaBaseY + loggiaH - 0.16, cz);
      loggiaColCaps.setMatrixAt(colIdx, instDummy.matrix);
      colIdx++;
    }

    // Instanced semicircular limestone archivolt trim ring & carved trapezoidal keystone
    setSegTransform(wallX + 1.08, archBaseY + archRectH, 0, Math.PI / 2);
    archivoltInst.setMatrixAt(s, instDummy.matrix);
    setSegTransform(wallX + 1.18, archBaseY + archRectH + archR + 0.14, 0, Math.PI / 4);
    keystoneInst.setMatrixAt(s, instDummy.matrix);

    // 5 recessed weathered-bronze Cornell football championship year plaques on central 5 exterior buttress piers
    if (s >= 4 && s <= 8) {
      const yr = champYears[s - 4];
      const yrMat = registerSign(`CORNELL · ${yr}`, '#36291a', '#ecd59c', 256, 128, 0.18);
      const bz = outerW / 2 - 0.35;
      placeMesh(segGroup, new THREE.BoxGeometry(0.08, 0.72, 0.96), mats.bronze, wallX + 1.72, outerGrade + 2.85, bz, false);
      placeMesh(segGroup, new THREE.BoxGeometry(0.04, 0.56, 0.82), yrMat, wallX + 1.76, outerGrade + 2.85, bz, false);
    }

    // Instanced engaged pilaster base & capital on exterior buttress pier
    setSegTransform(wallX + 0.25, outerGrade + 0.55, outerW / 2 - 0.35);
    pilasterBaseInst.setMatrixAt(s, instDummy.matrix);
    setSegTransform(wallX + 0.25, wallH - 0.15, outerW / 2 - 0.35);
    pilasterCapInst.setMatrixAt(s, instDummy.matrix);

    // Waving Big Red pennants along top rim of colonnade loggia (every 3rd segment)
    if (s % 3 === 1) {
      const poleBase = loggiaBaseY + loggiaH + 1.2;
      placeMesh(segGroup, new THREE.CylinderGeometry(0.08, 0.1, 5.2, 6), mats.crispWhite, wallX, poleBase + 2.6, 0, false);
      const flag = placeMesh(segGroup, pennantGeo, pennantMat, wallX, poleBase + 4.2, 0.1, false);
      wavingFlags.push({ mesh: flag, phase: s * 0.9 });
    }

    // Warm dusk lantern mounted inside the upper crown of each exterior Roman-coliseum arch bay
    const lanternR = baseRadius + wallX + 1.05;
    lanternDummy.position.set(
      arcCenterX + Math.cos(theta) * lanternR,
      archBaseY + archRectH + archR * 0.45,
      Math.sin(theta) * lanternR
    );
    lanternDummy.updateMatrix();
    arcadeLanterns.setMatrixAt(s, lanternDummy.matrix);
    const arcadeSprite = new THREE.Sprite(arcadeLanternSpriteMat);
    arcadeSprite.position.copy(lanternDummy.position);
    arcadeSprite.scale.set(1.65, 1.65, 1);
    stadium.add(arcadeSprite);

    crescent.add(segGroup);
  }
  loggiaColShafts.instanceMatrix.needsUpdate = true;
  loggiaColBases.instanceMatrix.needsUpdate = true;
  loggiaColCaps.instanceMatrix.needsUpdate = true;
  archivoltInst.instanceMatrix.needsUpdate = true;
  keystoneInst.instanceMatrix.needsUpdate = true;
  pilasterBaseInst.instanceMatrix.needsUpdate = true;
  pilasterCapInst.instanceMatrix.needsUpdate = true;
  if (benchSlatMatrices.length > 0) {
    const benchSlatInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.46, 0.12, 1.0),
      mats.wood,
      benchSlatMatrices.length
    );
    benchSlatMatrices.forEach((m, idx) => benchSlatInst.setMatrixAt(idx, m));
    benchSlatInst.instanceMatrix.needsUpdate = true;
    stadium.add(benchSlatInst);
  }
  arcadeLanterns.instanceMatrix.needsUpdate = true;
  stadium.add(loggiaColShafts, loggiaColBases, loggiaColCaps, archivoltInst, keystoneInst, pilasterBaseInst, pilasterCapInst);
  stadium.add(arcadeLanterns);
  stadium.add(crescent);

  // Schoellkopf Crescent East Gate Plaza (terrain-draped limestone terrace, gate piers, planters, benches & sign)
  const gatePlaza = new THREE.Group();
  gatePlaza.name = 'schoellkopfEastGatePlaza';
  const gateX = 580.8;
  const gateZ = 431.0;
  const gateY = getH(gateX, gateZ);
  const gateGy = (lx, lz) => getH(gateX + lx, gateZ + lz) - gateY;
  gatePlaza.position.set(gateX, gateY, gateZ);
  const gatePlaneGeo = new THREE.PlaneGeometry(9.0, 16.0, 6, 10);
  gatePlaneGeo.rotateX(-Math.PI / 2);
  const gatePos = gatePlaneGeo.attributes.position;
  for (let i = 0; i < gatePos.count; i++) {
    const lx = gatePos.getX(i);
    const lz = gatePos.getZ(i);
    gatePos.setY(i, gateGy(lx, lz) + 0.12);
  }
  gatePlaneGeo.computeVertexNormals();
  const gatePlaneMesh = new THREE.Mesh(gatePlaneGeo, mats.limestone);
  gatePlaneMesh.receiveShadow = true;
  gatePlaza.add(gatePlaneMesh);

  const gateBannerMat = registerSign('BIG RED · CORNELL', '#B31B1B', '#FFFFFF', 256, 512, 0.25);
  for (const pz of [-4.2, 4.2]) {
    const py = gateGy(2.4, pz);
    placeMesh(gatePlaza, new THREE.BoxGeometry(1.1, 3.6, 1.1), mats.warmStone, 2.4, py + 1.2, pz);
    placeMesh(gatePlaza, new THREE.BoxGeometry(1.26, 0.22, 1.26), mats.creamStone, 2.4, py + 3.05, pz, false);
    placeMesh(gatePlaza, new THREE.BoxGeometry(0.62, 0.56, 0.62), mats.warmLamp, 2.4, py + 3.44, pz, false);
    // Weathered bronze Big Red athletic heritage plaque on East Gate pier face
    placeMesh(gatePlaza, new THREE.BoxGeometry(0.06, 0.52, 0.68), mats.bronze, 2.97, py + 1.55, pz, false);
    // Vertical Carnelian-and-white Big Red welcome banner on bronze crossarms flanking outer pier side (clear of traffic)
    const outZ = pz + Math.sign(pz) * 0.92;
    placeMesh(gatePlaza, new THREE.BoxGeometry(0.06, 0.06, 0.92), mats.bronze, 2.4, py + 2.86, pz + Math.sign(pz) * 0.92, false);
    placeMesh(gatePlaza, new THREE.BoxGeometry(0.06, 0.06, 0.92), mats.bronze, 2.4, py + 1.46, pz + Math.sign(pz) * 0.92, false);
    placeMesh(gatePlaza, new THREE.BoxGeometry(0.08, 1.34, 0.72), gateBannerMat, 2.4, py + 2.16, outZ, false);
  }
  // Grounded granite stone curbing & bronze step-nosing wear strips along Schoellkopf East Gate plaza outer edge
  for (let cz = -6.4; cz <= 6.4; cz += 3.2) {
    const cy = gateGy(-4.35, cz);
    placeMesh(gatePlaza, new THREE.BoxGeometry(0.28, 0.44, 3.05), mats.graniteStep, -4.35, cy + 0.04, cz, false);
    placeMesh(gatePlaza, new THREE.BoxGeometry(0.07, 0.03, 3.05), mats.bronze, -4.23, cy + 0.27, cz, false);
  }
  for (const pz of [-6.5, 6.5]) {
    addPlanter(gatePlaza, 2.4, gateGy(2.4, pz), pz, 1.5, 1.5, mats.limestone, mats.soil, mats.foliage);
  }
  for (const bz of [-5.6, 5.6]) {
    const by = gateGy(-1.8, bz);
    addBench(gatePlaza, -1.8, by, bz, Math.PI / 2, mats.wood, mats.jetBlack);
    // Bronze backrest/armrest end-frames & recessed warm under-bench glow strip
    for (const endOff of [-0.88, 0.88]) {
      placeMesh(gatePlaza, new THREE.BoxGeometry(0.48, 0.045, 0.055), mats.bronze, -1.8, by + 0.72, bz + endOff, false);
      placeMesh(gatePlaza, new THREE.BoxGeometry(0.05, 0.24, 0.05), mats.bronze, -1.58, by + 0.60, bz + endOff, false);
      placeMesh(gatePlaza, new THREE.BoxGeometry(0.05, 0.42, 0.05), mats.bronze, -2.02, by + 0.72, bz + endOff, false);
    }
    placeMesh(gatePlaza, new THREE.BoxGeometry(0.036, 0.028, 1.66), mats.warmLamp, -1.62, by + 0.44, bz, false);
  }
  // Flush circular cast-bronze & limestone 'SCHOELLKOPF · 1915' concourse medallion at local (-0.9, 0)
  {
    const mx = -0.9;
    const mz = 0;
    const my = gateGy(mx, mz) + 0.135;
    const med = new THREE.Group();
    med.position.set(mx, my, mz);
    med.rotation.set(
      Math.atan2(gateGy(mx, mz - 0.8) - gateGy(mx, mz + 0.8), 1.6),
      0,
      Math.atan2(gateGy(mx + 0.8, mz) - gateGy(mx - 0.8, mz), 1.6)
    );
    placeMesh(med, new THREE.CylinderGeometry(1.18, 1.24, 0.04, 24), mats.limestone, 0, -0.012, 0, false);
    placeMesh(med, new THREE.CylinderGeometry(1.02, 1.04, 0.022, 24), mats.bronze, 0, 0.008, 0, false);
    const medSignMat = registerSign('SCHOELLKOPF · 1915', '#3b2c1d', '#edd39a', 512, 512, 0.2);
    const medDisc = new THREE.Mesh(new THREE.CircleGeometry(0.84, 24), medSignMat);
    medDisc.rotation.x = -Math.PI / 2;
    medDisc.position.y = 0.021;
    med.add(medDisc);
    gatePlaza.add(med);
  }
  // Paired carved limestone heritage bollards with catenary bronze chains flanking outer plaza corners (z=+-7.2, x=-3.6..1.8)
  {
    const hbFootGeo = new THREE.BoxGeometry(0.46, 0.65, 0.46);
    const hbShaftGeo = new THREE.CylinderGeometry(0.15, 0.19, 0.94, 8);
    const hbCollarGeo = new THREE.CylinderGeometry(0.175, 0.175, 0.08, 8);
    const hbCapGeo = new THREE.SphereGeometry(0.155, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const hbXs = [-3.6, -0.9, 1.8];
    for (const hz of [-7.2, 7.2]) {
      const hYs = hbXs.map((hx) => gateGy(hx, hz) + 0.12);
      for (let i = 0; i < hbXs.length; i++) {
        const hx = hbXs[i];
        const hy = hYs[i];
        placeMesh(gatePlaza, hbFootGeo, mats.graniteStep, hx, hy - 0.30, hz, false);
        placeMesh(gatePlaza, hbShaftGeo, mats.limestone, hx, hy + 0.47, hz);
        placeMesh(gatePlaza, hbCollarGeo, mats.warmStone, hx, hy + 0.80, hz, false);
        placeMesh(gatePlaza, hbCapGeo, mats.bronze, hx, hy + 0.94, hz, false);
      }
      for (let i = 0; i < hbXs.length - 1; i++) {
        const x0 = hbXs[i];
        const x1 = hbXs[i + 1];
        const y0 = hYs[i];
        const y1 = hYs[i + 1];
        const pts = [];
        for (let s = 0; s <= 6; s++) {
          const u = s / 6;
          pts.push(new THREE.Vector3(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + 0.78 - 0.24 * Math.sin(u * Math.PI), hz));
        }
        const chainMesh = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.022, 6, false),
          mats.bronze
        );
        chainMesh.receiveShadow = true;
        gatePlaza.add(chainMesh);
      }
    }
  }
  // Two dark-iron Big Red game-day program / waste-recycling kiosks at local (-3.2, +-3.0)
  {
    const kioskSignMat = registerSign('BIG RED · GAME DAY', '#B31B1B', '#FFFFFF', 256, 128, 0.22);
    const kBaseGeo = new THREE.BoxGeometry(0.84, 0.56, 0.68);
    const kBodyGeo = new THREE.BoxGeometry(0.72, 1.06, 0.56);
    const kCapGeo = new THREE.BoxGeometry(0.80, 0.12, 0.64);
    const kSlotGeo = new THREE.BoxGeometry(0.06, 0.12, 0.36);
    const kSignGeo = new THREE.BoxGeometry(0.04, 0.32, 0.48);
    for (const kz of [-3.0, 3.0]) {
      const ky = gateGy(-3.2, kz) + 0.12;
      placeMesh(gatePlaza, kBaseGeo, mats.graniteStep, -3.2, ky - 0.22, kz, false);
      placeMesh(gatePlaza, kBodyGeo, mats.jetBlack, -3.2, ky + 0.55, kz);
      placeMesh(gatePlaza, kCapGeo, mats.carnelian, -3.2, ky + 1.12, kz, false);
      placeMesh(gatePlaza, kSlotGeo, mats.bronze, -2.84, ky + 0.86, kz, false);
      placeMesh(gatePlaza, kSignGeo, kioskSignMat, -2.83, ky + 0.52, kz, false);
    }
  }
  // Low bronze bollard cap lanterns along the granite curbing at local x=-4.0, z in [-6.4, -3.2, 3.2, 6.4]
  {
    const cbFootGeo = new THREE.BoxGeometry(0.38, 0.58, 0.38);
    const cbShaftGeo = new THREE.CylinderGeometry(0.10, 0.12, 0.78, 8);
    const cbCollarGeo = new THREE.CylinderGeometry(0.125, 0.125, 0.06, 8);
    const cbLensGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.20, 8);
    const cbCapGeo = new THREE.ConeGeometry(0.15, 0.10, 8);
    const cbHaloGeo = new THREE.SphereGeometry(0.34, 8, 6);
    for (const lz of [-6.4, -3.2, 3.2, 6.4]) {
      const ly = gateGy(-4.0, lz) + 0.12;
      placeMesh(gatePlaza, cbFootGeo, mats.graniteStep, -4.0, ly - 0.26, lz, false);
      placeMesh(gatePlaza, cbShaftGeo, mats.jetBlack, -4.0, ly + 0.39, lz);
      placeMesh(gatePlaza, cbCollarGeo, mats.bronze, -4.0, ly + 0.79, lz, false);
      placeMesh(gatePlaza, cbLensGeo, mats.warmLamp, -4.0, ly + 0.92, lz, false);
      placeMesh(gatePlaza, cbCapGeo, mats.bronze, -4.0, ly + 1.07, lz, false);
      placeMesh(gatePlaza, cbHaloGeo, sconceHaloMat, -4.0, ly + 0.93, lz, false);
    }
  }
  // Wrought-iron ticket-gate stanchion railings with instanced balusters grounded via gateGy
  const gateRailZs = [-3.45, -1.15, 1.15, 3.45];
  const balPerRun = 6;
  const gateBalInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.025, 0.025, 1.15, 6),
    mats.jetBlack,
    gateRailZs.length * balPerRun
  );
  const gateCapInst = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.055, 6, 6),
    mats.bronze,
    gateRailZs.length * 2
  );
  const gDummy = new THREE.Object3D();
  let gbIdx = 0;
  let gcIdx = 0;
  for (const rz of gateRailZs) {
    const y0 = gateGy(0.1, rz) + 0.12;
    const y1 = gateGy(1.8, rz) + 0.12;
    const rLen = Math.hypot(1.7, y1 - y0);
    const rSlope = Math.atan2(y1 - y0, 1.7);
    for (const hOff of [0.22, 0.92]) {
      const bar = placeMesh(gatePlaza, new THREE.BoxGeometry(rLen, 0.045, 0.045), mats.jetBlack, 0.95, (y0 + y1) * 0.5 + hOff, rz, false);
      bar.rotation.z = rSlope;
    }
    for (let bi = 0; bi < balPerRun; bi++) {
      const bx = 0.1 + (bi / (balPerRun - 1)) * 1.7;
      const by = gateGy(bx, rz) + 0.12;
      gDummy.position.set(bx, by + 0.36, rz);
      gDummy.rotation.set(0, 0, 0);
      gDummy.scale.set(bi === 0 || bi === balPerRun - 1 ? 1.45 : 1, 1, bi === 0 || bi === balPerRun - 1 ? 1.45 : 1);
      gDummy.updateMatrix();
      gateBalInst.setMatrixAt(gbIdx++, gDummy.matrix);
      if (bi === 0 || bi === balPerRun - 1) {
        gDummy.position.set(bx, by + 0.96, rz);
        gDummy.scale.set(1, 1, 1);
        gDummy.updateMatrix();
        gateCapInst.setMatrixAt(gcIdx++, gDummy.matrix);
      }
    }
  }
  gateBalInst.instanceMatrix.needsUpdate = true;
  gateCapInst.instanceMatrix.needsUpdate = true;
  gatePlaza.add(gateBalInst, gateCapInst);
  const crescentGateSignMat = registerSign('SCHOELLKOPF CRESCENT', '#B31B1B', '#FFFFFF', 512, 96, 0.3);
  const gateSignY = gateGy(3.5, -5.2);
  placeMesh(gatePlaza, new THREE.BoxGeometry(0.45, 1.35, 3.4), mats.warmStone, 3.5, gateSignY + 0.45, -5.2);
  placeMesh(gatePlaza, new THREE.BoxGeometry(0.18, 0.82, 3.2), crescentGateSignMat, 3.74, gateSignY + 1.48, -5.2, false);
  group.add(gatePlaza);

  // Crescent main banner facing the field (curved open cylinder flush in front of center frieze)
  const crescentBannerMat = registerSign('SCHOELLKOPF CRESCENT · BIG RED', '#B31B1B', '#FFFFFF', 1024, 128, 0.3);
  crescentBannerMat.side = THREE.BackSide;
  if (crescentBannerMat.map) {
    crescentBannerMat.map.wrapS = THREE.RepeatWrapping;
    crescentBannerMat.map.repeat.x = -1;
    crescentBannerMat.map.offset.x = 1;
    crescentBannerMat.map.needsUpdate = true;
  }
  if (crescentBannerMat.emissiveMap && crescentBannerMat.emissiveMap !== crescentBannerMat.map) {
    crescentBannerMat.emissiveMap.wrapS = THREE.RepeatWrapping;
    crescentBannerMat.emissiveMap.repeat.x = -1;
    crescentBannerMat.emissiveMap.offset.x = 1;
    crescentBannerMat.emissiveMap.needsUpdate = true;
  }
  const bannerRadius = baseRadius + 10 * 2.55 - 0.55;
  placeMesh(
    stadium,
    new THREE.CylinderGeometry(bannerRadius, bannerRadius, 2.4, 24, 1, true, Math.PI / 2 - 0.125, 0.25),
    crescentBannerMat,
    arcCenterX,
    20.6,
    0,
    false
  );

  // Classic North Endzone Schoellkopf Scoreboard (grounded on twin piers)
  const sbGroup = new THREE.Group();
  sbGroup.position.set(0, 0, -58.5);
  stadium.add(sbGroup);
  for (const sx of [-7.5, 7.5]) {
    placeMesh(sbGroup, new THREE.BoxGeometry(1.6, 2.4, 1.6), mats.darkConcrete, sx, 0.9, 0);
    placeMesh(sbGroup, new THREE.CylinderGeometry(0.38, 0.46, 11.5, 8), mats.steel, sx, 6.8, 0);
  }
  // Diagonal X-brace steel struts & horizontal tie-beams between the twin scoreboard piers
  for (const tilt of [0.40, -0.40]) {
    const brace = placeMesh(sbGroup, new THREE.BoxGeometry(16.1, 0.22, 0.22), mats.steel, 0, 5.6, 0, false);
    brace.rotation.z = tilt;
  }
  placeMesh(sbGroup, new THREE.BoxGeometry(15.0, 0.24, 0.26), mats.steel, 0, 5.6, 0, false);
  placeMesh(sbGroup, new THREE.BoxGeometry(15.0, 0.24, 0.26), mats.steel, 0, 8.65, 0, false);
  placeMesh(sbGroup, new THREE.BoxGeometry(0.95, 0.95, 0.34), mats.steel, 0, 5.6, 0, false);
  // Rear steel lattice maintenance catwalk & safety handrail at y=9.2
  placeMesh(sbGroup, new THREE.BoxGeometry(19.6, 0.12, 1.15), mats.steel, 0, 9.2, -1.25);
  for (let cx = -8; cx <= 8; cx += 4) {
    placeMesh(sbGroup, new THREE.BoxGeometry(0.14, 0.32, 1.25), mats.steel, cx, 9.0, -1.18, false);
  }
  placeMesh(sbGroup, new THREE.BoxGeometry(19.6, 0.06, 0.06), mats.steel, 0, 10.25, -1.78, false);
  placeMesh(sbGroup, new THREE.BoxGeometry(19.6, 0.05, 0.05), mats.steel, 0, 9.75, -1.78, false);
  const catPostInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.06, 0.06), mats.steel, 11);
  for (let pi = 0; pi < 11; pi++) {
    gDummy.position.set(-9.5 + pi * 1.9, 9.73, -1.78);
    gDummy.rotation.set(0, 0, 0);
    gDummy.scale.set(1, 1, 1);
    gDummy.updateMatrix();
    catPostInst.setMatrixAt(pi, gDummy.matrix);
  }
  catPostInst.instanceMatrix.needsUpdate = true;
  sbGroup.add(catPostInst);
  // Flanked top-corner PA speaker-cabinet housings
  for (const side of [-1, 1]) {
    placeMesh(sbGroup, new THREE.BoxGeometry(1.4, 1.9, 1.1), mats.jetBlack, side * 10.95, 15.35, 0.2);
    placeMesh(sbGroup, new THREE.BoxGeometry(1.18, 1.66, 0.10), mats.steel, side * 10.95, 15.35, 0.78, false);
    placeMesh(sbGroup, new THREE.BoxGeometry(0.75, 0.22, 0.28), mats.steel, side * 10.25, 15.35, 0.0, false);
  }
  placeMesh(sbGroup, new THREE.BoxGeometry(20.5, 7.4, 1.3), mats.jetBlack, 0, 12.6, 0);
  placeMesh(sbGroup, new THREE.BoxGeometry(21.1, 0.55, 1.5), mats.carnelian, 0, 16.5, 0);
  const sbHeaderMat = registerSign('CORNELL  BIG RED  ·  SCHOELLKOPF', '#B31B1B', '#FFFFFF', 1024, 128, 0.5);
  placeMesh(sbGroup, new THREE.BoxGeometry(19.2, 1.9, 0.18), sbHeaderMat, 0, 14.9, 0.72, false);
  placeMesh(sbGroup, new THREE.BoxGeometry(19.2, 1.9, 0.18), sbHeaderMat, 0, 14.9, -0.72, false);
  let sbScoreTex = null;
  if (typeof document !== 'undefined') {
    const sbCanvas = document.createElement('canvas');
    sbCanvas.width = 1024;
    sbCanvas.height = 232;
    const sc = sbCanvas.getContext('2d');
    if (sc) {
      sc.fillStyle = '#0e1014';
      sc.fillRect(0, 0, 1024, 232);
      sc.strokeStyle = '#2d323b';
      sc.lineWidth = 4;
      sc.strokeRect(4, 4, 1016, 224);

      const cols = [
        { x: 185, label: 'CORNELL', val: '24', maxW: 290 },
        { x: 512, label: 'Q4', val: '04:18', maxW: 320 },
        { x: 839, label: 'GUEST', val: '10', maxW: 290 },
      ];
      sc.textAlign = 'center';
      sc.textBaseline = 'middle';
      for (const col of cols) {
        sc.fillStyle = '#FFFFFF';
        sc.font = '700 40px sans-serif';
        sc.fillText(col.label, col.x, 56, col.maxW);
        sc.fillStyle = '#FFD27D';
        sc.font = '900 104px monospace';
        sc.fillText(col.val, col.x, 152, col.maxW);
      }
    }
    sbScoreTex = new THREE.CanvasTexture(sbCanvas);
    sbScoreTex.colorSpace = THREE.SRGBColorSpace;
  }
  const sbScoreMat = new THREE.MeshStandardMaterial({
    map: sbScoreTex,
    color: sbScoreTex ? 0xffffff : 0x111111,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: sbScoreTex,
    emissiveIntensity: 0.65,
    roughness: 0.45,
    metalness: 0.05,
  });
  nightSignMaterials.push({ mat: sbScoreMat, day: 0.65, night: 1.15 });
  placeMesh(sbGroup, new THREE.BoxGeometry(18.6, 4.2, 0.18), sbScoreMat, 0, 11.5, 0.72, false);
  // Crisp Carnelian & bronze bezel molding framing sbScoreMat (front & rear offset z=±0.74)
  for (const fz of [0.74, -0.74]) {
    placeMesh(sbGroup, new THREE.BoxGeometry(19.0, 0.18, 0.20), mats.carnelian, 0, 13.68, fz, false);
    placeMesh(sbGroup, new THREE.BoxGeometry(19.0, 0.18, 0.20), mats.carnelian, 0, 9.32, fz, false);
    placeMesh(sbGroup, new THREE.BoxGeometry(0.18, 4.54, 0.20), mats.bronze, -9.42, 11.5, fz, false);
    placeMesh(sbGroup, new THREE.BoxGeometry(0.18, 4.54, 0.20), mats.bronze, 9.42, 11.5, fz, false);
  }

  // Sideline team benches on West & East aprons
  for (const sx of [-28.5, 28.5]) {
    for (const sz of [-14, 0, 14]) {
      placeMesh(stadium, new THREE.BoxGeometry(0.6, 0.55, 8.2), mats.steel, sx, 0.5, sz, false);
      placeMesh(stadium, new THREE.BoxGeometry(0.68, 0.12, 8.4), mats.carnelian, sx, 0.8, sz, false);
    }
  }

  // West Press Box & Bleachers (world x = 434, z = 436 -> local x = -71, z = +5)
  const westStand = new THREE.Group();
  westStand.position.set(-54, 0, 5);
  stadium.add(westStand);

  // Lower West bleachers (4 tiers rising westward with aluminum bench rows)
  for (let t = 0; t < 4; t++) {
    const h = 1.6 + t * 1.6;
    placeMesh(westStand, new THREE.BoxGeometry(2.6, h, 56), mats.concrete, -t * 2.6 + 15, h / 2, 0);
    placeMesh(westStand, new THREE.BoxGeometry(0.55, 0.16, 54.5), mats.barrelMetal, -t * 2.6 + 15.6, h + 0.08, 0, false);
  }
  // Elevated Press Box at local x = -17 (world x = 434, z = 436)
  const pressX = -17;
  // Support piers
  for (const pz of [-16, -5.5, 5.5, 16]) {
    placeMesh(westStand, new THREE.BoxGeometry(3.2, 11.5, 2.2), mats.darkConcrete, pressX, 5.6, pz);
  }
  // Multi-level broadcast box
  placeMesh(westStand, new THREE.BoxGeometry(11, 7.2, 40), mats.limestone, pressX, 14.5, 0);
  placeMesh(westStand, new THREE.BoxGeometry(11.6, 0.9, 40.6), mats.carnelian, pressX, 18.4, 0);
  placeMesh(westStand, new THREE.BoxGeometry(10.2, 0.6, 39.2), mats.slateRoof, pressX, 19.1, 0);
  // Rooftop camera-platform tubular guardrails (top & mid rails + instanced stanchions)
  placeMesh(westStand, new THREE.BoxGeometry(0.08, 0.08, 36.2), mats.steel, pressX + 4.8, 20.42, 0, false);
  placeMesh(westStand, new THREE.BoxGeometry(0.06, 0.06, 36.2), mats.steel, pressX + 4.8, 19.92, 0, false);
  for (const rz of [-18.0, 18.0]) {
    placeMesh(westStand, new THREE.BoxGeometry(4.4, 0.08, 0.08), mats.steel, pressX + 2.6, 20.42, rz, false);
    placeMesh(westStand, new THREE.BoxGeometry(4.4, 0.06, 0.06), mats.steel, pressX + 2.6, 19.92, rz, false);
  }
  const pbRailPosts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 6), mats.steel, 13);
  for (let pi = 0; pi < 13; pi++) {
    gDummy.position.set(pressX + 4.8, 19.9, -18.0 + pi * 3.0);
    gDummy.rotation.set(0, 0, 0);
    gDummy.scale.set(1, 1, 1);
    gDummy.updateMatrix();
    pbRailPosts.setMatrixAt(pi, gDummy.matrix);
  }
  pbRailPosts.instanceMatrix.needsUpdate = true;
  westStand.add(pbRailPosts);
  // Corner limestone quoin blocks on all 4 vertical edges of the West Press Box
  const quoinInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.68, 0.46, 0.68), mats.creamStone, 4 * 7);
  let qIdx = 0;
  for (const qx of [pressX - 5.42, pressX + 5.42]) {
    for (const qz of [-19.92, 19.92]) {
      for (let qi = 0; qi < 7; qi++) {
        gDummy.position.set(qx, 11.4 + qi * 1.0, qz);
        gDummy.rotation.set(0, 0, 0);
        gDummy.scale.set(qi % 2 === 0 ? 1.15 : 0.85, 1, qi % 2 === 0 ? 0.85 : 1.15);
        gDummy.updateMatrix();
        quoinInst.setMatrixAt(qIdx++, gDummy.matrix);
      }
    }
  }
  quoinInst.instanceMatrix.needsUpdate = true;
  westStand.add(quoinInst);
  // Panoramic mullioned broadcast windows facing East toward field + vertical bronze pilaster accents & sun-visor brow
  placeMesh(westStand, new THREE.BoxGeometry(0.3, 3.2, 35), mats.mullionGlass, pressX + 5.55, 14.8, 0, false);
  for (let mi = -4; mi <= 4; mi++) {
    placeMesh(westStand, new THREE.BoxGeometry(0.38, 3.3, 0.22), mats.steel, pressX + 5.62, 14.8, mi * 4.2, false);
  }
  for (const bz of [-17.85, -8.4, 0, 8.4, 17.85]) {
    placeMesh(westStand, new THREE.BoxGeometry(0.28, 3.65, 0.34), mats.bronze, pressX + 5.68, 14.8, bz, false);
  }
  const pbVisor = placeMesh(westStand, new THREE.BoxGeometry(1.35, 0.14, 36.2), mats.steel, pressX + 6.15, 16.55, 0);
  pbVisor.rotation.z = -0.10;
  for (let mi = -4; mi <= 4; mi++) {
    const vb = placeMesh(westStand, new THREE.BoxGeometry(1.15, 0.10, 0.10), mats.steel, pressX + 5.95, 16.36, mi * 4.2, false);
    vb.rotation.z = 0.24;
  }
  const pressSignMat = registerSign('SCHOELLKOPF FIELD', '#111111', '#FFFFFF', 512, 96, 0.35);
  placeMesh(westStand, new THREE.BoxGeometry(0.2, 1.5, 18), pressSignMat, pressX + 5.65, 11.8, 0, false);
  // Slim recessed press-box fascia uplight strip along the West Stand cornice
  placeMesh(westStand, new THREE.BoxGeometry(0.14, 0.08, 36), pressFasciaGlowMat, pressX + 5.6, 17.85, 0, false);

  // 4 Tall Stadium Floodlight Towers (emissive LED banks, soft halos & volumetric beams; 0 PointLights)
  const towerPositions = [
    [-39, -55],
    [39, -55],
    [-39, 55],
    [39, 55],
  ];
  for (const [tx, tz] of towerPositions) {
    const tower = new THREE.Group();
    tower.position.set(tx, 0, tz);
    // Concrete footing
    placeMesh(tower, new THREE.BoxGeometry(2.6, 2.5, 2.6), mats.darkConcrete, 0, 1.0, 0);
    // 32m tapered steel mast
    placeMesh(tower, new THREE.CylinderGeometry(0.32, 0.72, 32, 8), mats.steel, 0, 17, 0);
    // Angled LED floodlight bank facing field center (0, 2, 0) in stadium space
    const head = new THREE.Group();
    head.position.set(0, 33, 0);
    head.lookAt(-tx, 2, -tz);
    placeMesh(head, new THREE.BoxGeometry(7.2, 3.8, 0.8), mats.jetBlack, 0, 0, 0);
    placeMesh(head, new THREE.BoxGeometry(6.6, 3.2, 0.25), mats.ledBank, 0, 0, 0.45, false);
    const headHalo = placeMesh(head, new THREE.SphereGeometry(4.4, 12, 8), floodHaloMat, 0, 0, 0.75, false);
    headHalo.scale.set(1.15, 0.7, 0.45);
    const flareSprite = new THREE.Sprite(floodFlareSpriteMat);
    flareSprite.position.set(0, 0, 0.85);
    flareSprite.scale.set(11.5, 7.5, 1);
    head.add(flareSprite);
    const beam = placeMesh(head, new THREE.CylinderGeometry(2.6, 10.5, 26, 12, 1, true), floodBeamMat, 0, 0, 13.5, false);
    beam.rotation.x = -Math.PI / 2;
    tower.add(head);

    stadium.add(tower);
  }

  anchors.schoellkopf = new THREE.Vector3(fieldX, fieldY + 1.5, fieldZ);

  // =========================================================================
  // 3. LYNAH RINK + GIANT GLOWING RUBBER FISH EASTER EGG — x = 573.3, z = 264.4
  // =========================================================================
  const lynahX = 573.3;
  const lynahZ = 264.4;
  const lynahY = getH(lynahX, lynahZ);
  const lynah = new THREE.Group();
  lynah.name = 'lynahRink';
  lynah.position.set(lynahX, lynahY, lynahZ);
  group.add(lynah);

  // Sunken foundation plinth
  placeMesh(lynah, new THREE.BoxGeometry(58, 4.2, 38), mats.darkConcrete, 0, -1.7, 0);
  // Brick arena body
  placeMesh(lynah, new THREE.BoxGeometry(54, 9.2, 34), mats.redBrick, 0, 5.0, 0);
  // Concrete structural pilasters along North & South walls
  const lynahPilasterGeo = new THREE.BoxGeometry(1.1, 9.4, 0.8);
  for (let i = -3; i <= 3; i++) {
    placeMesh(lynah, lynahPilasterGeo, mats.concrete, i * 8, 5.0, 17.2);
    placeMesh(lynah, lynahPilasterGeo, mats.concrete, i * 8, 5.0, -17.2);
  }
  // Curved barrel roof spanning the 34m width along the 54m length
  const barrelRadius = 19.5;
  const barrelArc = Math.PI * 0.68;
  const barrelGeo = new THREE.CylinderGeometry(
    barrelRadius,
    barrelRadius,
    55,
    18,
    1,
    false,
    -barrelArc / 2,
    barrelArc
  );
  barrelGeo.rotateZ(Math.PI / 2);
  const barrelRoofY = 9.5 - Math.cos(barrelArc / 2) * barrelRadius + 0.2;
  const barrelRoof = placeMesh(lynah, barrelGeo, mats.barrelMetal, 0, barrelRoofY, 0);
  barrelRoof.receiveShadow = true;

  // Standing-seam structural ribs along Lynah's curved barrel roof
  const lynahRibGeo = new THREE.TorusGeometry(barrelRadius + 0.14, 0.18, 6, 18, barrelArc);
  for (let i = -3; i <= 3; i++) {
    const rMesh = new THREE.Mesh(lynahRibGeo, mats.steel);
    rMesh.position.set(i * 8.0, barrelRoofY, 0);
    rMesh.rotation.y = Math.PI / 2;
    rMesh.rotation.z = (Math.PI - barrelArc) / 2;
    lynah.add(rMesh);
  }
  // Curved gable lunette glazing on West & East arena ends
  placeMesh(lynah, new THREE.BoxGeometry(0.35, 3.8, 22), mats.mullionGlass, -27.15, 12.2, 0, false);
  placeMesh(lynah, new THREE.BoxGeometry(0.35, 3.8, 22), mats.mullionGlass, 27.15, 12.2, 0, false);

  // Carnelian Red fascia trim along roof eaves + galvanized snow-guard rails & vertical downspouts
  placeMesh(lynah, new THREE.BoxGeometry(55.2, 0.9, 0.6), mats.carnelian, 0, 9.5, 17.2);
  placeMesh(lynah, new THREE.BoxGeometry(55.2, 0.9, 0.6), mats.carnelian, 0, 9.5, -17.2);
  const sgClipInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.10, 0.36, 0.22), mats.steel, 28);
  const dsPipeInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.085, 0.085, 9.5, 8), mats.zinc, 14);
  const dsElbowInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.20, 0.42), mats.zinc, 14);
  let sgIdx = 0;
  let dsIdx = 0;
  for (const side of [-1, 1]) {
    placeMesh(lynah, new THREE.BoxGeometry(54.6, 0.07, 0.07), mats.zinc, 0, 10.12, side * 17.52, false);
    placeMesh(lynah, new THREE.BoxGeometry(54.6, 0.07, 0.07), mats.zinc, 0, 10.38, side * 17.46, false);
    for (let ci = 0; ci < 14; ci++) {
      gDummy.position.set(-26.0 + ci * 4.0, 10.22, side * 17.48);
      gDummy.rotation.set(0, 0, 0);
      gDummy.scale.set(1, 1, 1);
      gDummy.updateMatrix();
      sgClipInst.setMatrixAt(sgIdx++, gDummy.matrix);
    }
    for (let pi = -3; pi <= 3; pi++) {
      gDummy.position.set(pi * 8 + 0.68, 4.95, side * 17.34);
      gDummy.rotation.set(0, 0, 0);
      gDummy.scale.set(1, 1, 1);
      gDummy.updateMatrix();
      dsPipeInst.setMatrixAt(dsIdx, gDummy.matrix);
      gDummy.position.set(pi * 8 + 0.68, 0.24, side * 17.52);
      gDummy.rotation.set(side * 0.35, 0, 0);
      gDummy.updateMatrix();
      dsElbowInst.setMatrixAt(dsIdx++, gDummy.matrix);
    }
  }
  sgClipInst.instanceMatrix.needsUpdate = true;
  dsPipeInst.instanceMatrix.needsUpdate = true;
  dsElbowInst.instanceMatrix.needsUpdate = true;
  lynah.add(sgClipInst, dsPipeInst, dsElbowInst);

  // Projecting West entrance lobby wing flanked by Lynah's signature twin vertical stair towers
  placeMesh(lynah, new THREE.BoxGeometry(6.8, 6.2, 18.5), mats.limestone, -29.8, 3.4, 0);
  // Casement window strips flanking the entrance door surround + carved limestone lintels & projecting sills
  for (const wz of [-5.8, 5.8]) {
    placeMesh(lynah, new THREE.BoxGeometry(0.35, 2.2, 4.8), mats.mullionGlass, -33.25, 4.5, wz, false);
    placeMesh(lynah, new THREE.BoxGeometry(0.56, 0.26, 5.24), mats.creamStone, -33.34, 5.73, wz);
    placeMesh(lynah, new THREE.BoxGeometry(0.64, 0.20, 5.32), mats.limestone, -33.38, 3.30, wz);
  }
  placeMesh(lynah, new THREE.BoxGeometry(7.6, 0.65, 19.6), mats.carnelian, -29.8, 6.75, 0);
  for (const sz of [-11.4, 11.4]) {
    placeMesh(lynah, new THREE.BoxGeometry(5.6, 11.4, 4.6), mats.redBrick, -29.6, 5.9, sz);
    placeMesh(lynah, new THREE.BoxGeometry(6.0, 0.65, 5.0), mats.limestone, -29.6, 11.8, sz);
    // Tall multi-paned stair tower glass strip + carved limestone lintel & sill
    placeMesh(lynah, new THREE.BoxGeometry(0.32, 7.8, 2.2), mats.mullionGlass, -32.45, 6.0, sz, false);
    placeMesh(lynah, new THREE.BoxGeometry(0.52, 0.28, 2.66), mats.creamStone, -32.54, 10.04, sz);
    placeMesh(lynah, new THREE.BoxGeometry(0.58, 0.22, 2.74), mats.limestone, -32.58, 1.99, sz);
  }

  // Grounded West entrance stoop (granite steps, bronze handrails, recessed glazed lobby doors, bike rack)
  addEntranceStoop(lynah, {
    x: -33.2,
    y: 0.1,
    z: 0,
    rotY: -Math.PI / 2,
    width: 8.4,
    steps: 3,
    stepRise: 0.24,
    stepRun: 0.55,
    doorW: 4.4,
    doorH: 2.8,
    stepMat: mats.graniteStep,
    railMat: mats.bronze,
    frameMat: mats.darkConcrete,
    glassMat: mats.mullionGlass,
    lampMat: mats.warmLamp,
    centerRail: true,
  });
  const lynahRackY = getH(lynahX - 36.5, lynahZ - 11.5) - lynahY;
  addBikeRack(lynah, -36.5, lynahRackY, -11.5, Math.PI / 2, 6, mats.steel, mats.concrete);
  const lynahBenchY = getH(lynahX - 36.2, lynahZ + 11.5) - lynahY;
  // Grounded granite bench plinth sunk -0.35m below lynahBenchY
  placeMesh(lynah, new THREE.BoxGeometry(1.12, 0.42, 2.48), mats.graniteStep, -36.2, lynahBenchY - 0.14, 11.5);
  addBench(lynah, -36.2, lynahBenchY + 0.06, 11.5, Math.PI / 2, mats.wood, mats.jetBlack);
  // Low wrought-iron ticket queue rail beside West entrance stoop
  for (const qz of [4.65, 6.35]) {
    const qy0 = getH(lynahX - 35.6, lynahZ + qz) - lynahY;
    const qy1 = getH(lynahX - 38.4, lynahZ + qz) - lynahY;
    const qLen = Math.hypot(2.8, qy1 - qy0);
    const qSlope = Math.atan2(qy0 - qy1, 2.8);
    const qTop = placeMesh(lynah, new THREE.BoxGeometry(qLen, 0.05, 0.05), mats.jetBlack, -37.0, (qy0 + qy1) * 0.5 + 0.90, qz, false);
    qTop.rotation.z = qSlope;
    const qMid = placeMesh(lynah, new THREE.BoxGeometry(qLen, 0.04, 0.04), mats.jetBlack, -37.0, (qy0 + qy1) * 0.5 + 0.48, qz, false);
    qMid.rotation.z = qSlope;
    for (const qx of [-35.6, -37.0, -38.4]) {
      const py = getH(lynahX + qx, lynahZ + qz) - lynahY;
      placeMesh(lynah, new THREE.CylinderGeometry(0.032, 0.036, 1.22, 6), mats.jetBlack, qx, py + 0.34, qz, false);
      placeMesh(lynah, new THREE.SphereGeometry(0.052, 6, 6), mats.bronze, qx, py + 0.96, qz, false);
    }
  }

  // Glowing "LYNAH RINK · BIG RED HOCKEY" banner on West entrance
  const lynahBannerMat = registerSign('LYNAH RINK · BIG RED HOCKEY', '#B31B1B', '#FFFFFF', 1024, 144, 0.4);
  placeMesh(lynah, new THREE.BoxGeometry(0.25, 2.2, 18.5), lynahBannerMat, -33.3, 8.2, 0, false);

  // Iconic Big Red Hockey vertical championship banners along twin West brick stair towers
  const westTowerBanners = [
    { z: -13.15, text: '1967 · 1970 NCAA', bg: '#B31B1B', fg: '#FFFFFF' },
    { z: -9.65, text: 'LYNAH FAITHFUL', bg: '#FFFFFF', fg: '#B31B1B' },
    { z: 9.65, text: 'ECAC HOCKEY', bg: '#FFFFFF', fg: '#B31B1B' },
    { z: 13.15, text: 'BIG RED HOCKEY', bg: '#B31B1B', fg: '#FFFFFF' },
  ];
  for (const tb of westTowerBanners) {
    const bMat = registerSign(tb.text, tb.bg, tb.fg, 192, 512, 0.34);
    placeMesh(lynah, new THREE.BoxGeometry(0.1, 4.1, 1.05), bMat, -32.78, 6.2, tb.z, false);
    for (const by of [8.32, 4.08]) {
      placeMesh(lynah, new THREE.BoxGeometry(0.65, 0.08, 1.18), mats.jetBlack, -32.55, by, tb.z, false);
    }
  }
  // 6 alternating Carnelian/White exterior hockey banners on North & South concrete pilasters
  const sideBannerCarnelian = registerSign('BIG RED HOCKEY', '#B31B1B', '#FFFFFF', 192, 512, 0.3);
  const sideBannerWhite = registerSign('CORNELL HOCKEY', '#FFFFFF', '#B31B1B', 192, 512, 0.3);
  const sidePilasterXs = [-16, 0, 16];
  for (let pi = 0; pi < sidePilasterXs.length; pi++) {
    const px = sidePilasterXs[pi];
    const bMat = pi % 2 === 0 ? sideBannerCarnelian : sideBannerWhite;
    for (const sz of [-17.75, 17.75]) {
      const signDir = sz > 0 ? 1 : -1;
      placeMesh(lynah, new THREE.BoxGeometry(1.15, 4.2, 0.1), bMat, px, 5.4, sz, false);
      for (const by of [7.58, 3.22]) {
        placeMesh(lynah, new THREE.BoxGeometry(1.28, 0.08, 0.52), mats.jetBlack, px, by, sz - signDir * 0.22, false);
      }
    }
  }

  // West box-office ticket window, projecting Carnelian-and-steel awning hood & recessed soffit downlights
  placeMesh(lynah, new THREE.BoxGeometry(1.35, 0.32, 4.6), mats.carnelian, -33.85, 3.25, 5.8);
  placeMesh(lynah, new THREE.BoxGeometry(1.42, 0.08, 4.72), mats.steel, -33.85, 3.06, 5.8, false);
  const boxOfficeSignMat = registerSign('TICKETS · BOX OFFICE', '#111111', '#FFFFFF', 512, 96, 0.38);
  placeMesh(lynah, new THREE.BoxGeometry(0.1, 0.44, 4.2), boxOfficeSignMat, -34.56, 3.28, 5.8, false);
  placeMesh(lynah, new THREE.BoxGeometry(0.2, 1.35, 3.6), mats.mullionGlass, -33.28, 2.25, 5.8, false);
  placeMesh(lynah, new THREE.BoxGeometry(0.65, 0.12, 3.9), mats.steel, -33.48, 1.52, 5.8, false);
  for (const dz of [-7.5, -3.5, 0, 3.5, 7.5]) {
    placeMesh(lynah, new THREE.CylinderGeometry(0.2, 0.2, 0.08, 10), mats.warmLamp, -33.25, 6.4, dz, false);
    placeMesh(lynah, new THREE.SphereGeometry(0.55, 8, 6), sconceHaloMat, -33.25, 6.32, dz, false);
  }

  // Grounded West game-day bluestone/concrete gathering plaza bridging stoop and Rubber Fish monument
  const lynahPlazaY = getH(lynahX - 36.25, lynahZ) - lynahY;
  placeMesh(lynah, new THREE.BoxGeometry(6.5, 1.65, 25.0), mats.concrete, -36.25, lynahPlazaY - 0.8, 0);
  placeMesh(lynah, new THREE.BoxGeometry(6.65, 0.08, 25.15), mats.graniteStep, -36.25, lynahPlazaY + 0.03, 0, false);
  // Weathered bronze Big Red hockey heritage plaque pedestal & granite plaza curb at Lynah entrance
  placeMesh(lynah, new THREE.BoxGeometry(0.22, 0.16, 25.2), mats.graniteStep, -39.55, lynahPlazaY + 0.06, 0, false);
  placeMesh(lynah, new THREE.BoxGeometry(0.68, 0.96, 0.44), mats.limestone, -38.4, lynahPlazaY + 0.48, -7.8);
  const lynahPlaque = placeMesh(lynah, new THREE.BoxGeometry(0.54, 0.34, 0.06), mats.bronze, -38.4, lynahPlazaY + 1.0, -7.8, false);
  lynahPlaque.rotation.z = 0.52;

  // Center-ice faceoff circle & red-line inlay decal (polygonOffset prevents z-fighting)
  const iceWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fb,
    roughness: 0.42,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const iceRedMat = new THREE.MeshStandardMaterial({
    color: 0xb31b1b,
    roughness: 0.45,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const faceoffY = lynahPlazaY + 0.09;
  placeMesh(lynah, new THREE.CylinderGeometry(2.1, 2.1, 0.025, 24), iceRedMat, -36.2, faceoffY, -1.5, false);
  placeMesh(lynah, new THREE.CylinderGeometry(1.92, 1.92, 0.03, 24), iceWhiteMat, -36.2, faceoffY + 0.004, -1.5, false);
  placeMesh(lynah, new THREE.CylinderGeometry(0.32, 0.32, 0.035, 16), iceRedMat, -36.2, faceoffY + 0.008, -1.5, false);
  placeMesh(lynah, new THREE.BoxGeometry(0.18, 0.032, 5.4), iceRedMat, -36.2, faceoffY + 0.006, -1.5, false);

  // Twin tapered steel flagpoles with waving Carnelian pennants animated via wavingFlags
  for (const [fi, fz] of [[0, -9.5], [1, 10.5]]) {
    const poleY = getH(lynahX - 38.8, lynahZ + fz) - lynahY;
    placeMesh(lynah, new THREE.CylinderGeometry(0.38, 0.48, 1.1, 8), mats.limestone, -38.8, poleY - 0.3, fz);
    placeMesh(lynah, new THREE.CylinderGeometry(0.065, 0.12, 8.6, 8), mats.steel, -38.8, poleY + 4.4, fz);
    placeMesh(lynah, new THREE.SphereGeometry(0.14, 8, 8), mats.bronze, -38.8, poleY + 8.78, fz, false);
    const poleFlag = placeMesh(lynah, pennantGeo, pennantMat, -38.8, poleY + 8.15, fz + 0.08, false);
    wavingFlags.push({ mesh: poleFlag, phase: 2.4 + fi * 1.3 });
  }

  // 4 game-day plaza bollards with dusk halos (0 PointLights)
  const lynahBolPostGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.94, 8);
  const lynahBolLensGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.18, 8);
  const lynahBolHaloGeo = new THREE.SphereGeometry(0.45, 8, 6);
  for (const [bx, bz] of [[-39.0, -5.8], [-39.0, 0.6], [-34.4, -7.8], [-34.4, 8.2]]) {
    const bly = getH(lynahX + bx, lynahZ + bz) - lynahY;
    placeMesh(lynah, new THREE.BoxGeometry(0.36, 0.6, 0.36), mats.darkConcrete, bx, bly - 0.24, bz, false);
    placeMesh(lynah, lynahBolPostGeo, mats.steel, bx, bly + 0.48, bz);
    placeMesh(lynah, lynahBolLensGeo, mats.warmLamp, bx, bly + 0.98, bz, false);
    placeMesh(lynah, new THREE.CylinderGeometry(0.12, 0.12, 0.08, 8), mats.carnelian, bx, bly + 1.1, bz, false);
    placeMesh(lynah, lynahBolHaloGeo, sconceHaloMat, bx, bly + 0.98, bz, false);
  }

  // Grounded "LYNAH FAITHFUL · EST. 1957" championship plaque kiosk beside the Rubber Fish pedestal
  const kioskX = -38.2;
  const kioskZ = 8.4;
  const kioskY = getH(lynahX + kioskX, lynahZ + kioskZ) - lynahY;
  placeMesh(lynah, new THREE.BoxGeometry(0.95, 1.4, 2.2), mats.limestone, kioskX, kioskY - 0.35, kioskZ);
  placeMesh(lynah, new THREE.BoxGeometry(0.32, 1.75, 1.95), mats.darkConcrete, kioskX, kioskY + 1.15, kioskZ);
  placeMesh(lynah, new THREE.BoxGeometry(0.42, 0.16, 2.15), mats.carnelian, kioskX, kioskY + 2.08, kioskZ, false);
  const lynahKioskMat = registerSign('LYNAH FAITHFUL · EST. 1957', '#B31B1B', '#FFFFFF', 512, 128, 0.34);
  placeMesh(lynah, new THREE.BoxGeometry(0.08, 0.72, 1.76), lynahKioskMat, kioskX - 0.18, kioskY + 1.25, kioskZ, false);
  placeMesh(lynah, new THREE.BoxGeometry(0.08, 0.72, 1.76), lynahKioskMat, kioskX + 0.18, kioskY + 1.25, kioskZ, false);

  // Playful GIANT GLOWING RUBBER FISH Easter Egg pedestal out front (Cornell vs. Harvard tradition!)
  const fishX = lynahX - 38;
  const fishZ = lynahZ + 4;
  const fishY = getH(fishX, fishZ);
  const fishMonument = new THREE.Group();
  fishMonument.name = 'lynahRubberFish';
  fishMonument.position.set(fishX, fishY, fishZ);
  group.add(fishMonument);

  // Stepped trophy pedestal (sunk 2.5m below terrain)
  placeMesh(fishMonument, new THREE.CylinderGeometry(2.8, 3.2, 3.1, 12), mats.limestone, 0, -0.95, 0);
  placeMesh(fishMonument, new THREE.CylinderGeometry(2.1, 2.4, 1.3, 12), mats.carnelian, 0, 1.2, 0);
  placeMesh(fishMonument, new THREE.CylinderGeometry(2.25, 2.25, 0.25, 12), mats.crispWhite, 0, 1.95, 0);
  const fishPlaqueMat = registerSign('FISH ON THE ICE!', '#111111', '#FFFFFF', 384, 96, 0.35);
  placeMesh(fishMonument, new THREE.BoxGeometry(0.15, 0.65, 2.2), fishPlaqueMat, -2.25, 1.2, 0, false);

  // Glowing 3D Rubber Fish sculpture floating/mounted above pedestal
  const fishPivot = new THREE.Group();
  fishPivot.position.set(0, 3.5, 0);
  fishMonument.add(fishPivot);

  const fishGlowMat = new THREE.MeshStandardMaterial({
    color: 0x3ce8c8,
    emissive: 0x1fd1b8,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.15,
  });
  const fishFinMat = new THREE.MeshStandardMaterial({
    color: 0xff6b57,
    emissive: 0xe04838,
    emissiveIntensity: 0.55,
    roughness: 0.35,
  });

  // Streamlined fish body
  const fishBody = placeMesh(fishPivot, new THREE.SphereGeometry(1.0, 16, 12), fishGlowMat, 0, 0, 0);
  fishBody.scale.set(1.85, 0.72, 0.48);
  // Forked tail fin
  const tailUpper = placeMesh(fishPivot, new THREE.BoxGeometry(1.1, 0.55, 0.12), fishFinMat, -2.05, 0.38, 0);
  tailUpper.rotation.z = 0.45;
  const tailLower = placeMesh(fishPivot, new THREE.BoxGeometry(1.1, 0.55, 0.12), fishFinMat, -2.05, -0.38, 0);
  tailLower.rotation.z = -0.45;
  // Dorsal fin
  const dorsal = placeMesh(fishPivot, new THREE.ConeGeometry(0.55, 0.95, 4), fishFinMat, 0.05, 0.85, 0);
  dorsal.rotation.z = 0.35;
  dorsal.scale.set(1.2, 1.0, 0.28);
  // Pectoral fins
  const pecL = placeMesh(fishPivot, new THREE.BoxGeometry(0.75, 0.12, 0.55), fishFinMat, 0.35, -0.25, 0.55);
  pecL.rotation.x = 0.4;
  const pecR = placeMesh(fishPivot, new THREE.BoxGeometry(0.75, 0.12, 0.55), fishFinMat, 0.35, -0.25, -0.55);
  pecR.rotation.x = -0.4;
  // Googly cartoon eyes
  placeMesh(fishPivot, new THREE.SphereGeometry(0.18, 8, 8), mats.crispWhite, 1.25, 0.22, 0.34, false);
  placeMesh(fishPivot, new THREE.SphereGeometry(0.09, 8, 8), mats.jetBlack, 1.36, 0.24, 0.44, false);
  placeMesh(fishPivot, new THREE.SphereGeometry(0.18, 8, 8), mats.crispWhite, 1.25, 0.22, -0.34, false);
  placeMesh(fishPivot, new THREE.SphereGeometry(0.09, 8, 8), mats.jetBlack, 1.36, 0.24, -0.44, false);

  anchors.lynahRink = new THREE.Vector3(lynahX, lynahY, lynahZ);

  // =========================================================================
  // 4. BARTON HALL — OSM center (317.1, 229.2), real 127m x 76m drill hall armory
  // =========================================================================
  const bartonX = 317.1;
  const bartonZ = 229.2;
  const bartonY = getH(bartonX, bartonZ);
  const barton = new THREE.Group();
  barton.name = 'bartonHall';
  barton.position.set(bartonX, bartonY, bartonZ);
  group.add(barton);

  // Sunken heavy stone foundation (extends 5m deep for slope grounding)
  placeMesh(barton, new THREE.BoxGeometry(118, 5.6, 70), mats.darkConcrete, 0, -2.4, 0);
  // Fortress-like Ithaca Llenroc stone perimeter walls
  placeMesh(barton, new THREE.BoxGeometry(114, 12.0, 66), mats.warmStone, 0, 6.2, 0);

  // Corner armory turrets / buttresses with authentic 1915 fortress crenellations & belt courses
  const turretGeo = new THREE.BoxGeometry(8.2, 16.5, 8.2);
  const merlonGeo = new THREE.BoxGeometry(1.5, 1.15, 1.1);
  for (const [cx, cz] of [
    [-54.0, -30.0],
    [54.0, -30.0],
    [-54.0, 30.0],
    [54.0, 30.0],
  ]) {
    placeMesh(barton, turretGeo, mats.limestone, cx, 8.4, cz);
    // Mid-height & cornice limestone belt courses
    placeMesh(barton, new THREE.BoxGeometry(8.7, 0.55, 8.7), mats.creamStone, cx, 11.8, cz);
    placeMesh(barton, new THREE.BoxGeometry(8.9, 0.95, 8.9), mats.creamStone, cx, 16.9, cz);
    // Crenellated parapet merlons around each turret rim
    for (const o of [-3.1, 0, 3.1]) {
      placeMesh(barton, merlonGeo, mats.limestone, cx + o, 17.95, cz - 3.9, false);
      placeMesh(barton, merlonGeo, mats.limestone, cx + o, 17.95, cz + 3.9, false);
      const sideM1 = placeMesh(barton, merlonGeo, mats.limestone, cx - 3.9, 17.95, cz + o, false);
      sideM1.rotation.y = Math.PI / 2;
      const sideM2 = placeMesh(barton, merlonGeo, mats.limestone, cx + 3.9, 17.95, cz + o, false);
      sideM2.rotation.y = Math.PI / 2;
    }
  }
  // Rooftop flagpole & waving pennant atop SW armory turret
  placeMesh(barton, new THREE.CylinderGeometry(0.08, 0.14, 9.5, 6), mats.crispWhite, -54.0, 22.0, 30.0, false);
  const bartonFlag = placeMesh(barton, pennantGeo, pennantMat, -54.0, 25.5, 30.1, false);
  wavingFlags.push({ mesh: bartonFlag, phase: 1.7 });

  // Stone water-table base & projecting Llenroc buttresses between N/S drill-hall windows
  placeMesh(barton, new THREE.BoxGeometry(115.2, 1.35, 67.2), mats.limestone, 0, 1.0, 0);
  const buttressGeo = new THREE.BoxGeometry(1.35, 12.2, 1.1);
  // Sloped limestone weathering cap shape for all 26 N/S buttresses
  const buttCapShape = new THREE.Shape();
  buttCapShape.moveTo(-0.62, 0);
  buttCapShape.lineTo(0.62, 0);
  buttCapShape.lineTo(0.62, 0.22);
  buttCapShape.lineTo(-0.62, 0.72);
  buttCapShape.closePath();
  const buttCapGeo = new THREE.ExtrudeGeometry(buttCapShape, { depth: 1.56, bevelEnabled: false });
  buttCapGeo.translate(0, 0, -0.78);
  buttCapGeo.rotateY(Math.PI / 2);
  const buttCapInst = new THREE.InstancedMesh(buttCapGeo, mats.creamStone, 26);
  buttCapInst.castShadow = true;
  buttCapInst.receiveShadow = true;
  const bartonDummy = new THREE.Object3D();
  let buttIdx = 0;
  for (let i = -6; i <= 6; i++) {
    const bx = i * 7.5;
    placeMesh(barton, buttressGeo, mats.limestone, bx, 6.3, 33.4);
    placeMesh(barton, buttressGeo, mats.limestone, bx, 6.3, -33.4);
    bartonDummy.position.set(bx, 12.38, 33.42);
    bartonDummy.rotation.set(0, 0, 0);
    bartonDummy.scale.set(1, 1, 1);
    bartonDummy.updateMatrix();
    buttCapInst.setMatrixAt(buttIdx++, bartonDummy.matrix);
    bartonDummy.position.set(bx, 12.38, -33.42);
    bartonDummy.rotation.set(0, Math.PI, 0);
    bartonDummy.updateMatrix();
    buttCapInst.setMatrixAt(buttIdx++, bartonDummy.matrix);
  }
  buttCapInst.instanceMatrix.needsUpdate = true;
  barton.add(buttCapInst);

  // Continuous N/S limestone corbel cornice, corbel brackets & instanced crenellated parapet merlons between corner turrets
  for (const sideZ of [-1, 1]) {
    placeMesh(barton, new THREE.BoxGeometry(100.2, 0.65, 1.05), mats.creamStone, 0, 12.32, sideZ * 33.22);
    placeMesh(barton, new THREE.BoxGeometry(100.0, 0.3, 0.72), mats.limestone, 0, 11.86, sideZ * 33.15, false);
  }
  const eaveMerlonCount = 37;
  const eaveMerlons = new THREE.InstancedMesh(new THREE.BoxGeometry(1.52, 1.05, 0.76), mats.limestone, eaveMerlonCount * 2);
  const eaveCorbels = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.48, 0.52), mats.creamStone, eaveMerlonCount * 2);
  eaveMerlons.castShadow = true;
  eaveMerlons.receiveShadow = true;
  let mIdx = 0;
  for (let i = 0; i < eaveMerlonCount; i++) {
    const mx = -48.6 + (i / (eaveMerlonCount - 1)) * 97.2;
    for (const sideZ of [-1, 1]) {
      bartonDummy.position.set(mx, 13.12, sideZ * 33.15);
      bartonDummy.rotation.set(0, 0, 0);
      bartonDummy.scale.set(1, 1, 1);
      bartonDummy.updateMatrix();
      eaveMerlons.setMatrixAt(mIdx, bartonDummy.matrix);
      bartonDummy.position.set(mx, 11.62, sideZ * 33.28);
      bartonDummy.updateMatrix();
      eaveCorbels.setMatrixAt(mIdx, bartonDummy.matrix);
      mIdx++;
    }
  }
  eaveMerlons.instanceMatrix.needsUpdate = true;
  eaveCorbels.instanceMatrix.needsUpdate = true;
  barton.add(eaveMerlons, eaveCorbels);

  // Massive vaulted arched drill hall roof (spans 66m N-S, runs 110m E-W)
  const bartonR = 39.0;
  const bartonArc = Math.PI * 0.64;
  const bartonVaultGeo = new THREE.CylinderGeometry(
    bartonR,
    bartonR,
    110,
    20,
    1,
    false,
    -bartonArc / 2,
    bartonArc
  );
  bartonVaultGeo.rotateZ(Math.PI / 2);
  const bartonVaultY = 12.2 - Math.cos(bartonArc / 2) * bartonR;
  placeMesh(barton, bartonVaultGeo, mats.slateRoof, 0, bartonVaultY, 0);

  // East & West barrel-vault gable ends (x = ±55): Llenroc stone tympanum walls + tripartite arched armory lunette windows
  const halfArc = bartonArc / 2;
  const tympShape = new THREE.Shape();
  const chordZ = Math.sin(halfArc) * bartonR;
  const chordY = Math.cos(halfArc) * bartonR;
  tympShape.moveTo(-chordZ, chordY);
  tympShape.absarc(0, 0, bartonR, Math.PI / 2 + halfArc, Math.PI / 2 - halfArc, true);
  tympShape.closePath();
  const tympGeo = new THREE.ExtrudeGeometry(tympShape, { depth: 1.1, bevelEnabled: false });
  tympGeo.rotateY(Math.PI / 2);
  const gableCopingGeo = new THREE.TorusGeometry(bartonR + 0.34, 0.44, 6, 24, bartonArc);
  const centerLunetteArchGeo = new THREE.TorusGeometry(4.65, 0.38, 6, 18, Math.PI);
  const sideLunetteArchGeo = new THREE.TorusGeometry(2.75, 0.3, 6, 14, Math.PI);
  for (const endSign of [-1, 1]) {
    const endX = endSign * 55.0;
    placeMesh(barton, tympGeo, mats.warmStone, endX - (endSign > 0 ? 1.05 : 0.05), bartonVaultY, 0);
    const coping = new THREE.Mesh(gableCopingGeo, mats.creamStone);
    coping.position.set(endX, bartonVaultY, 0);
    coping.rotation.y = Math.PI / 2;
    coping.rotation.z = (Math.PI - bartonArc) / 2;
    barton.add(coping);

    // Tripartite arched armory lunette windows on each gable tympanum
    const faceX = endX + endSign * 0.22;
    // Central tall arched lunette
    placeMesh(barton, new THREE.BoxGeometry(0.32, 9.8, 9.0), mats.archedGlass, faceX, 18.8, 0, false);
    placeMesh(barton, new THREE.BoxGeometry(0.5, 0.36, 9.8), mats.creamStone, faceX + endSign * 0.08, 13.78, 0, false);
    for (const mz of [-2.25, 2.25]) {
      placeMesh(barton, new THREE.BoxGeometry(0.42, 9.8, 0.34), mats.creamStone, faceX + endSign * 0.1, 18.8, mz, false);
    }
    placeMesh(barton, new THREE.BoxGeometry(0.42, 0.32, 9.2), mats.creamStone, faceX + endSign * 0.1, 19.2, 0, false);
    const cArch = new THREE.Mesh(centerLunetteArchGeo, mats.creamStone);
    cArch.position.set(faceX + endSign * 0.12, 23.7, 0);
    cArch.rotation.y = Math.PI / 2;
    barton.add(cArch);

    // Flanking side arched armory lunettes
    for (const sz of [-10.4, 10.4]) {
      placeMesh(barton, new THREE.BoxGeometry(0.32, 6.8, 5.2), mats.archedGlass, faceX, 17.2, sz, false);
      placeMesh(barton, new THREE.BoxGeometry(0.48, 0.32, 5.8), mats.creamStone, faceX + endSign * 0.08, 13.68, sz, false);
      placeMesh(barton, new THREE.BoxGeometry(0.4, 6.8, 0.28), mats.creamStone, faceX + endSign * 0.1, 17.2, sz, false);
      const sArch = new THREE.Mesh(sideLunetteArchGeo, mats.creamStone);
      sArch.position.set(faceX + endSign * 0.12, 20.6, sz);
      sArch.rotation.y = Math.PI / 2;
      barton.add(sArch);
    }
  }

  // Exterior arched steel structural ribs along the vaulted roof
  const ribArcGeo = new THREE.TorusGeometry(bartonR + 0.22, 0.36, 6, 20, bartonArc);
  for (let i = -4; i <= 4; i++) {
    const rib = new THREE.Mesh(ribArcGeo, mats.steel);
    rib.position.set(i * 12.5, bartonVaultY, 0);
    rib.rotation.y = Math.PI / 2;
    rib.rotation.z = (Math.PI - bartonArc) / 2;
    barton.add(rib);
  }

  // Raised clerestory window monitor along the ridge of the vaulted roof
  placeMesh(barton, new THREE.BoxGeometry(92, 3.4, 9.6), mats.slateRoof, 0, bartonVaultY + bartonR + 1.2, 0);
  placeMesh(barton, new THREE.BoxGeometry(88, 1.8, 10.0), mats.mullionGlass, 0, bartonVaultY + bartonR + 0.9, 0, false);
  // Lower arched multi-pane drill-hall windows along North & South stone walls
  makeWindowGrid(barton, mats.archedGlass, 12, 1, 82.5, 0, 3.2, 5.4, 0.35, 0, 6.7, 33.1, 0, mats.creamStone);
  makeWindowGrid(barton, mats.archedGlass, 12, 1, 82.5, 0, 3.2, 5.4, 0.35, 0, 6.7, -33.1, 0, mats.creamStone);
  // Projecting semicircular limestone archivolt surrounds & keystones over all 24 N/S arched drill-hall windows
  const bartonArchivolts = new THREE.InstancedMesh(
    new THREE.TorusGeometry(1.72, 0.22, 6, 16, Math.PI),
    mats.creamStone,
    24
  );
  const bartonKeystones = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.56, 0.78, 0.48),
    mats.creamStone,
    24
  );
  let winIdx = 0;
  for (let ix = 0; ix < 12; ix++) {
    const ox = -41.25 + ix * 7.5;
    for (const sideZ of [-1, 1]) {
      bartonDummy.position.set(ox, 7.82, sideZ * 33.28);
      bartonDummy.rotation.set(0, 0, 0);
      bartonDummy.scale.set(1, 1, 1);
      bartonDummy.updateMatrix();
      bartonArchivolts.setMatrixAt(winIdx, bartonDummy.matrix);
      bartonDummy.position.set(ox, 7.82 + 1.74, sideZ * 33.34);
      bartonDummy.updateMatrix();
      bartonKeystones.setMatrixAt(winIdx, bartonDummy.matrix);
      winIdx++;
    }
  }
  bartonArchivolts.instanceMatrix.needsUpdate = true;
  bartonKeystones.instanceMatrix.needsUpdate = true;
  barton.add(bartonArchivolts, bartonKeystones);

  // Grand stone entrance portal on North facade (steps, triple bronze rails, recessed bronze/glass doors)
  placeMesh(barton, new THREE.BoxGeometry(16, 10.8, 4.0), mats.limestone, 0, 5.5, -34.6);
  placeMesh(barton, new THREE.BoxGeometry(16.8, 0.95, 4.5), mats.creamStone, 0, 11.2, -34.6);
  placeMesh(barton, new THREE.BoxGeometry(16.6, 0.45, 4.3), mats.carnelian, 0, 10.55, -34.6);
  const bartonSignMat = registerSign('BARTON HALL', '#111111', '#FFFFFF', 512, 96, 0.25);
  placeMesh(barton, new THREE.BoxGeometry(11.0, 1.6, 0.2), bartonSignMat, 0, 8.9, -36.7, false);
  addEntranceStoop(barton, {
    x: 0,
    y: 0.1,
    z: -36.6,
    rotY: Math.PI,
    width: 10.4,
    steps: 4,
    stepRise: 0.24,
    stepRun: 0.56,
    doorW: 5.2,
    doorH: 3.6,
    stepMat: mats.graniteStep,
    railMat: mats.bronze,
    frameMat: mats.creamStone,
    glassMat: mats.archedGlass,
    lampMat: mats.warmLamp,
    centerRail: true,
  });
  addPlanter(barton, -6.8, 0.1, -37.8, 2.0, 1.4, mats.limestone, mats.soil, mats.foliage);
  addPlanter(barton, 6.8, 0.1, -37.8, 2.0, 1.4, mats.limestone, mats.soil, mats.foliage);
  const bartonRackY = getH(bartonX - 13.5, bartonZ - 39.2) - bartonY;
  addBikeRack(barton, -13.5, bartonRackY, -39.2, 0, 6, mats.steel, mats.concrete);
  const bartonBenchY = getH(bartonX + 12.5, bartonZ - 39.2) - bartonY;
  addBench(barton, 12.5, bartonBenchY, -39.2, 0, mats.wood, mats.jetBlack);

  anchors.bartonHall = new THREE.Vector3(bartonX, bartonY, bartonZ);

  // =========================================================================
  // 5. STOCKING HALL & CORNELL DAIRY BAR — x = 808, z = -35 (cleanly West of OSM annex at x=825)
  // =========================================================================
  const stockingX = 808;
  const stockingZ = -35;
  let stockingMaxH = -Infinity;
  let stockingMinH = Infinity;
  for (let lx = -22.75; lx <= 18.01; lx += 2.0) {
    for (const lz of [-14, 14]) {
      const h = getH(stockingX + lx, stockingZ + lz);
      if (h > stockingMaxH) stockingMaxH = h;
      if (h < stockingMinH) stockingMinH = h;
    }
  }
  for (let lz = -14; lz <= 14.01; lz += 2.0) {
    for (const lx of [-22.75, 18]) {
      const h = getH(stockingX + lx, stockingZ + lz);
      if (h > stockingMaxH) stockingMaxH = h;
      if (h < stockingMinH) stockingMinH = h;
    }
  }
  const stockingY = stockingMaxH;
  const stocking = new THREE.Group();
  stocking.name = 'stockingHallDairyBar';
  stocking.position.set(stockingX, stockingY, stockingZ);
  group.add(stocking);

  // Sunken foundation extending below lowest east perimeter grade
  const stockFoundBot = stockingMinH - stockingY - 0.6;
  const stockFoundH = Math.max(4.2, 0.4 - stockFoundBot);
  placeMesh(stocking, new THREE.BoxGeometry(36, stockFoundH, 28), mats.darkConcrete, 0, 0.4 - stockFoundH * 0.5, 0);
  // Limestone water-table band & four shallow piers dressing the exposed east half of the south plinth
  placeMesh(stocking, new THREE.BoxGeometry(18.2, 0.36, 0.42), mats.limestone, 9.0, 0.4, 14.12, false);
  for (const px of [1.5, 6.8, 12.1, 17.4]) {
    const pGrade = getH(stockingX + px, stockingZ + 14.2) - stockingY;
    const pH = Math.max(0.6, 0.4 - (pGrade - 0.4));
    placeMesh(stocking, new THREE.BoxGeometry(0.95, pH, 0.38), mats.limestone, px, 0.4 - pH * 0.5, 14.12, false);
  }
  // Main collegiate food-science building (1923 Beaux-Arts brick + 2013 Mitchell Giurgola glass addition)
  placeMesh(stocking, new THREE.BoxGeometry(32, 13.0, 24), mats.redBrick, 0, 6.8, 0);
  placeMesh(stocking, new THREE.BoxGeometry(33.2, 1.0, 25.2), mats.limestone, 0, 13.6, 0);
  // Rooftop glazed clerestory monitor & zinc mechanical screen
  placeMesh(stocking, new THREE.BoxGeometry(22, 2.4, 11.5), mats.zinc, 1, 15.1, -1.5);
  placeMesh(stocking, new THREE.BoxGeometry(18, 1.4, 11.8), mats.mullionGlass, 1, 15.1, -1.5, false);
  // Vertical limestone pilasters articulating the Food Science laboratory bays
  for (let i = -2; i <= 2; i++) {
    placeMesh(stocking, new THREE.BoxGeometry(0.85, 13.0, 0.55), mats.limestone, i * 6.4, 6.8, -12.15);
  }
  // Double-height illuminated glass-fronted Dairy Processing Plant showcase wall facing Tower Rd (+Z)
  placeMesh(stocking, new THREE.BoxGeometry(27.5, 6.4, 1.3), mats.arcadeVoid, 0, 3.6, 11.5, false);
  // Warm interior showcase soffit light strip & stainless-steel dairy pasteurization vats
  placeMesh(stocking, new THREE.BoxGeometry(26.2, 0.25, 0.5), mats.warmLamp, 0, 6.45, 11.75, false);
  for (const vx of [-9.6, -4.8, 0, 4.8, 9.6]) {
    placeMesh(stocking, new THREE.CylinderGeometry(1.05, 1.05, 3.4, 12), mats.barrelMetal, vx, 2.3, 11.55, false);
    placeMesh(stocking, new THREE.CylinderGeometry(1.12, 1.12, 0.22, 12), mats.steel, vx, 4.05, 11.55, false);
  }
  // Crisp glazed showcase curtain wall panels + zinc structural mullions & cantilevered sunshade
  makeWindowGrid(stocking, mats.mullionGlass, 6, 1, 23.0, 0, 4.2, 6.2, 0.22, 0, 3.6, 12.18, 0, mats.zinc);
  placeMesh(stocking, new THREE.BoxGeometry(28.4, 0.28, 1.65), mats.zinc, 0, 7.05, 12.85);
  // Upper-story Food Science laboratory windows above Dairy Plant showcase (South) & full N grid
  makeWindowGrid(stocking, mats.mullionGlass, 5, 1, 24.0, 0, 2.8, 2.8, 0.35, 0, 10.0, 12.1, 0, mats.limestone);
  makeWindowGrid(stocking, mats.mullionGlass, 5, 2, 24.0, 5.2, 2.6, 2.4, 0.35, 0, 7.2, -12.1, 0, mats.limestone);
  // Modern double-height glass atrium facade facing West (-X) with zinc framing
  placeMesh(stocking, new THREE.BoxGeometry(0.45, 9.8, 16.5), mats.mullionGlass, -16.1, 6.4, 0, false);
  for (const mz of [-8.2, -4.1, 0, 4.1, 8.2]) {
    placeMesh(stocking, new THREE.BoxGeometry(0.55, 10.0, 0.26), mats.zinc, -16.15, 6.4, mz, false);
  }
  // "STOCKING HALL · FOOD SCIENCE" architectural frieze sign facing Tower Rd
  const stockingSignMat = registerSign('STOCKING HALL · FOOD SCIENCE', '#1A1E22', '#FFFFFF', 768, 96, 0.28);
  placeMesh(stocking, new THREE.BoxGeometry(14.5, 1.05, 0.18), stockingSignMat, 0, 12.45, 12.28, false);

  // Cornell Dairy Bar Pavilion projecting on West/SW corner (shifted +0.6m South for clean clearance from Fernow Hall)
  const dairyPavilion = new THREE.Group();
  dairyPavilion.position.set(-18.5, 0, 4.6);
  stocking.add(dairyPavilion);
  const pavMinLocalY = Math.min(
    ...[[-4.35, -7.35], [4.35, -7.35], [-4.35, 7.35], [4.35, 7.35]].map(
      ([dx, dz]) => getH(stockingX - 18.5 + dx, stockingZ + 4.6 + dz) - stockingY
    )
  );
  const pavPlinthBot = Math.min(-1.0, pavMinLocalY - 0.6);
  const pavPlinthH = 0.25 - pavPlinthBot;
  placeMesh(dairyPavilion, new THREE.BoxGeometry(8.7, pavPlinthH, 14.7), mats.darkConcrete, 0, 0.25 - pavPlinthH * 0.5, 0);
  placeMesh(dairyPavilion, new THREE.BoxGeometry(8.5, 5.4, 14.5), mats.creamStone, 0, 2.9, 0);
  placeMesh(dairyPavilion, new THREE.BoxGeometry(0.35, 3.0, 11.5), mats.mullionGlass, -4.3, 2.5, 0, false);
  // Dairy Bar entrance steps, handrail & recessed double doors
  addEntranceStoop(dairyPavilion, {
    x: -4.25,
    y: 0.1,
    z: 0,
    rotY: -Math.PI / 2,
    width: 5.4,
    steps: 2,
    stepRise: 0.22,
    stepRun: 0.55,
    doorW: 3.0,
    doorH: 2.5,
    stepMat: mats.graniteStep,
    railMat: mats.bronze,
    frameMat: mats.darkConcrete,
    glassMat: mats.mullionGlass,
    lampMat: mats.warmLamp,
  });
  // Outdoor Dairy Bar stone terrace slab, café tables with stools & low seat wall
  const slabWorldX = stockingX - 18.5 - 9.75;
  const slabWorldZ = stockingZ + 4.6 + 7.65;
  const slabCornerMaxY = Math.max(
    getH(slabWorldX - 4.25, slabWorldZ - 4.25),
    getH(slabWorldX + 4.25, slabWorldZ - 4.25),
    getH(slabWorldX - 4.25, slabWorldZ + 4.25),
    getH(slabWorldX + 4.25, slabWorldZ + 4.25)
  );
  const slabTopLocal = slabCornerMaxY + 0.06 - stockingY;
  placeMesh(dairyPavilion, new THREE.BoxGeometry(8.5, 1.2, 8.5), mats.limestone, -9.75, slabTopLocal - 0.6, 7.65);

  const dairyTblLegGeo = new THREE.CylinderGeometry(0.08, 0.14, 0.9, 8);
  const dairyTblTopGeo = new THREE.CylinderGeometry(0.85, 0.85, 0.08, 12);
  const dairyUmbPoleGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.45, 6);
  const dairyUmbCapGeo = new THREE.ConeGeometry(1.45, 0.55, 8);
  const dairyStoolLegGeo = new THREE.CylinderGeometry(0.045, 0.065, 0.48, 6);
  const dairyStoolSeatGeo = new THREE.CylinderGeometry(0.24, 0.22, 0.06, 10);

  for (const [ox, oz] of [[-10.2, 5.2], [-7.5, 9.4], [-12.0, 9.9]]) {
    const tbl = new THREE.Group();
    tbl.position.set(ox, slabTopLocal, oz);
    placeMesh(tbl, dairyTblLegGeo, mats.steel, 0, 0.45, 0, false);
    placeMesh(tbl, dairyTblTopGeo, mats.crispWhite, 0, 0.92, 0);
    placeMesh(tbl, dairyUmbPoleGeo, mats.steel, 0, 1.35, 0, false);
    placeMesh(tbl, dairyUmbCapGeo, mats.carnelian, 0, 2.55, 0);
    for (let s = 0; s < 3; s++) {
      const ang = (s / 3) * Math.PI * 2 + 0.35;
      const sx = Math.cos(ang) * 1.25;
      const sz = Math.sin(ang) * 1.25;
      placeMesh(tbl, dairyStoolLegGeo, mats.steel, sx, 0.24, sz, false);
      placeMesh(tbl, dairyStoolSeatGeo, mats.wood, sx, 0.5, sz);
    }
    dairyPavilion.add(tbl);
  }

  // Low seat wall along the south edge of the Dairy Bar terrace slab
  placeMesh(dairyPavilion, new THREE.BoxGeometry(8.5, 0.45, 0.5), mats.creamStone, -9.75, slabTopLocal + 0.225, 11.65);
  placeMesh(dairyPavilion, new THREE.BoxGeometry(8.56, 0.06, 0.56), mats.wood, -9.75, slabTopLocal + 0.47, 11.65);

  // Crisp red-and-white striped Dairy Bar awning (12 alternating angled slats)
  const stripeCount = 12;
  const awningLen = 14.0;
  const slatW = awningLen / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const az = -awningLen / 2 + (i + 0.5) * slatW;
    const mat = i % 2 === 0 ? mats.carnelian : mats.crispWhite;
    const slat = placeMesh(dairyPavilion, new THREE.BoxGeometry(3.4, 0.16, slatW), mat, -5.8, 4.4, az);
    slat.rotation.z = 0.28;
    // Vertical valance flap
    placeMesh(dairyPavilion, new THREE.BoxGeometry(0.14, 0.65, slatW), mat, -7.4, 3.65, az, false);
  }

  // Glowing "CORNELL DAIRY BAR" marquee sign
  const dairySignMat = registerSign('CORNELL DAIRY BAR', '#B31B1B', '#FFFFFF', 768, 128, 0.55);
  placeMesh(dairyPavilion, new THREE.BoxGeometry(0.35, 1.75, 12.2), dairySignMat, -4.45, 5.95, 0, false);

  // Whimsical GIANT 3D SWIRL ICE CREAM CONE sculpture out front
  const coneX = stockingX - 29;
  const coneZ = stockingZ + 4.6;
  const coneY = getH(coneX, coneZ);
  const coneMonument = new THREE.Group();
  coneMonument.name = 'dairyBarIceCreamCone';
  coneMonument.position.set(coneX, coneY, coneZ);
  group.add(coneMonument);

  // Grounded circular plaza plinth
  placeMesh(coneMonument, new THREE.CylinderGeometry(2.6, 3.0, 3.0, 14), mats.limestone, 0, -1.0, 0);
  placeMesh(coneMonument, new THREE.CylinderGeometry(2.0, 2.2, 0.7, 14), mats.carnelian, 0, 0.85, 0);

  const iceCreamPivot = new THREE.Group();
  iceCreamPivot.position.set(0, 1.2, 0);
  coneMonument.add(iceCreamPivot);

  // Inverted waffle cone
  const coneMesh = placeMesh(iceCreamPivot, new THREE.ConeGeometry(1.25, 3.2, 14), mats.waffleCone, 0, 1.65, 0);
  coneMesh.rotation.x = Math.PI;
  // Crisp white paper cone collar
  placeMesh(iceCreamPivot, new THREE.CylinderGeometry(1.18, 0.85, 0.9, 14, 1, true), mats.crispWhite, 0, 2.1, 0, false);

  // 4 stacked soft-serve swirl tiers (vanilla + berry-carnelian swirl)
  const swirlSpecs = [
    { r: 1.15, tube: 0.42, y: 3.35, mat: mats.vanillaSwirl },
    { r: 0.92, tube: 0.38, y: 3.92, mat: mats.berrySwirl },
    { r: 0.68, tube: 0.33, y: 4.45, mat: mats.vanillaSwirl },
    { r: 0.42, tube: 0.26, y: 4.92, mat: mats.berrySwirl },
  ];
  for (const s of swirlSpecs) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(s.r, s.tube, 10, 18), s.mat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = s.y;
    ring.castShadow = true;
    iceCreamPivot.add(ring);
  }
  // Curly soft-serve tip + shiny Carnelian Red cherry on top
  const tip = placeMesh(iceCreamPivot, new THREE.ConeGeometry(0.48, 0.95, 12), mats.vanillaSwirl, 0, 5.45, 0);
  tip.rotation.z = 0.22;
  placeMesh(iceCreamPivot, new THREE.SphereGeometry(0.32, 10, 10), mats.carnelian, 0.28, 5.75, 0.15);

  anchors.dairyBar = new THREE.Vector3(stockingX - 24, stockingY + 1, stockingZ + 4);

  // =========================================================================
  // 6. BAILEY HALL — x = 368.7, z = -135.7
  // =========================================================================
  const baileyX = 368.7;
  const baileyZ = -135.7;
  const baileyY = getH(baileyX, baileyZ);
  const bailey = new THREE.Group();
  bailey.name = 'baileyHall';
  bailey.position.set(baileyX, baileyY, baileyZ);
  group.add(bailey);

  // Paved Bailey Plaza terrace & grounded plinth
  placeMesh(bailey, new THREE.BoxGeometry(44, 4.0, 54), mats.limestone, 0, -1.7, 6);
  // Wide neoclassical entry steps on South plaza face with triple bronze handrails & flanking stepped cheek walls
  for (let i = 0; i < 4; i++) {
    placeMesh(bailey, new THREE.BoxGeometry(24 + i * 1.4, 0.4, 1.5), mats.creamStone, 0, 0.4 + (3 - i) * 0.35, 19.5 + i * 1.3);
  }
  const baileyRailLen = Math.hypot(4.2, 1.15);
  const baileyRailSlope = Math.atan2(1.15, 4.2);
  for (const rx of [-11.5, 0, 11.5]) {
    placeMesh(bailey, new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), mats.bronze, rx, 2.15, 19.3, false);
    placeMesh(bailey, new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6), mats.bronze, rx, 1.05, 23.5, false);
    const bar = placeMesh(bailey, new THREE.CylinderGeometry(0.045, 0.045, baileyRailLen, 6), mats.bronze, rx, 2.08, 21.4, false);
    bar.rotation.x = Math.PI / 2 + baileyRailSlope;
  }
  // Flanking stepped limestone cheek walls topped with bronze pedestal lanterns (0 PointLights)
  for (const cx of [-12.8, 12.8]) {
    placeMesh(bailey, new THREE.BoxGeometry(1.45, 2.2, 2.8), mats.limestone, cx, 1.05, 20.1);
    placeMesh(bailey, new THREE.BoxGeometry(1.62, 0.2, 2.96), mats.creamStone, cx, 2.22, 20.1);
    placeMesh(bailey, new THREE.BoxGeometry(1.45, 1.55, 2.6), mats.limestone, cx, 0.72, 22.8);
    placeMesh(bailey, new THREE.BoxGeometry(1.62, 0.2, 2.76), mats.creamStone, cx, 1.56, 22.8);
    // Bronze pedestal lantern on lower cheek-wall pier
    placeMesh(bailey, new THREE.CylinderGeometry(0.22, 0.3, 0.48, 8), mats.bronze, cx, 1.9, 23.4);
    placeMesh(bailey, new THREE.CylinderGeometry(0.26, 0.2, 0.56, 6), mats.warmLamp, cx, 2.42, 23.4, false);
    placeMesh(bailey, new THREE.ConeGeometry(0.34, 0.28, 6), mats.bronze, cx, 2.82, 23.4);
    placeMesh(bailey, new THREE.SphereGeometry(0.75, 10, 8), sconceHaloMat, cx, 2.42, 23.4, false);
  }
  // Bailey Plaza planters, benches & grounded bike rack
  addPlanter(bailey, -14.8, 0.3, 22.0, 2.2, 2.2, mats.limestone, mats.soil, mats.foliage);
  addPlanter(bailey, 14.8, 0.3, 22.0, 2.2, 2.2, mats.limestone, mats.soil, mats.foliage);
  addBench(bailey, -15.5, 0.3, 26.5, 0, mats.wood, mats.jetBlack);
  addBench(bailey, 15.5, 0.3, 26.5, 0, mats.wood, mats.jetBlack);
  const baileyRackY = getH(baileyX + 18.5, baileyZ + 29.5) - baileyY;
  addBikeRack(bailey, 18.5, baileyRackY, 29.5, 0, 6, mats.steel, mats.concrete);
  // Main classical auditorium body + curved rear semi-circular apse (size-consistent stone UVs)
  placeScaledBox(bailey, 32, 13.5, 28, mats.creamStone, 0, 7.0, 0, 2.4);
  placeMesh(bailey, new THREE.CylinderGeometry(15.5, 15.5, 13.0, 18, 1, false, Math.PI / 2, Math.PI), mats.creamStone, 0, 6.8, -14);
  // Roof parapet & slate crown
  placeScaledBox(bailey, 33.4, 1.1, 29.4, mats.limestone, 0, 14.1, 0, 2.4);
  placeMesh(bailey, new THREE.BoxGeometry(28, 2.2, 24), mats.slateRoof, 0, 15.5, -2);

  // Grand front portico with 6 classical white Ionic columns (facing South, z = +17.8) + Attic torus bases & volute bosses
  const baileyTorusGeo = new THREE.TorusGeometry(0.64, 0.1, 6, 16);
  baileyTorusGeo.rotateX(Math.PI / 2);
  const baileyVolEyeGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.18, 8);
  baileyVolEyeGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const cx = -11.5 + i * 4.6;
    // Column base + Attic torus ring
    placeMesh(bailey, new THREE.BoxGeometry(1.5, 0.7, 1.5), mats.crispWhite, cx, 2.0, 17.8);
    placeMesh(bailey, baileyTorusGeo, mats.crispWhite, cx, 2.42, 17.8, false);
    // Fluted-look crisp white column shaft
    placeMesh(bailey, new THREE.CylinderGeometry(0.52, 0.6, 10.0, 12), mats.crispWhite, cx, 7.3, 17.8);
    // Ionic capital with twin volute scrolls & carved volute eyes
    placeMesh(bailey, new THREE.BoxGeometry(1.45, 0.45, 1.3), mats.crispWhite, cx, 12.5, 17.8);
    const volL = placeMesh(bailey, new THREE.CylinderGeometry(0.24, 0.24, 1.1, 8), mats.crispWhite, cx - 0.65, 12.35, 17.8, false);
    volL.rotation.x = Math.PI / 2;
    const volR = placeMesh(bailey, new THREE.CylinderGeometry(0.24, 0.24, 1.1, 8), mats.crispWhite, cx + 0.65, 12.35, 17.8, false);
    volR.rotation.x = Math.PI / 2;
    placeMesh(bailey, baileyVolEyeGeo, mats.limestone, cx - 0.65, 12.35, 17.8, false);
    placeMesh(bailey, baileyVolEyeGeo, mats.limestone, cx + 0.65, 12.35, 17.8, false);
  }

  // Coffered portico ceiling soffit beneath entablature (y = 12.85)
  for (let sx = -11.5; sx <= 11.51; sx += 4.6) {
    placeMesh(bailey, new THREE.BoxGeometry(0.42, 0.24, 4.6), mats.limestone, sx, 12.85, 16.4, false);
  }
  for (const sz of [14.3, 16.4, 18.5]) {
    placeMesh(bailey, new THREE.BoxGeometry(25.2, 0.24, 0.42), mats.limestone, 0, 12.85, sz, false);
  }

  // Entablature, rhythmic dentil frieze & molded classical pediment with recessed limestone tympanum
  placeMesh(bailey, new THREE.BoxGeometry(27.5, 1.8, 5.2), mats.crispWhite, 0, 13.7, 16.5);
  placeMesh(bailey, new THREE.BoxGeometry(28.8, 0.34, 5.8), mats.crispWhite, 0, 14.66, 16.55);
  for (let dx = -13.2; dx <= 13.21; dx += 0.96) {
    placeMesh(bailey, new THREE.BoxGeometry(0.26, 0.24, 0.28), mats.crispWhite, dx, 14.48, 19.22, false);
  }
  const pedimentShape = new THREE.Shape();
  pedimentShape.moveTo(-14.2, 0);
  pedimentShape.lineTo(14.2, 0);
  pedimentShape.lineTo(0, 4.2);
  pedimentShape.closePath();
  const pedimentGeo = new THREE.ExtrudeGeometry(pedimentShape, { depth: 4.85, bevelEnabled: false });
  placeMesh(bailey, pedimentGeo, mats.crispWhite, 0, 14.7, 14.0);
  // Recessed limestone tympanum panel framed by projecting raking cornice moldings
  const baileyTympShape = new THREE.Shape();
  baileyTympShape.moveTo(-11.8, 0);
  baileyTympShape.lineTo(11.8, 0);
  baileyTympShape.lineTo(0, 3.35);
  baileyTympShape.closePath();
  const baileyTympGeo = new THREE.ExtrudeGeometry(baileyTympShape, { depth: 0.22, bevelEnabled: false });
  placeMesh(bailey, baileyTympGeo, mats.limestone, 0, 14.92, 18.78);
  const rakeLen = Math.hypot(14.7, 4.35);
  const rakeAngle = Math.atan2(4.35, 14.7);
  for (const side of [-1, 1]) {
    const rake = placeMesh(bailey, new THREE.BoxGeometry(rakeLen, 0.38, 0.72), mats.crispWhite, side * 7.25, 16.95, 19.05);
    rake.rotation.z = -side * rakeAngle;
  }

  // "BAILEY HALL" frieze sign & warm mullioned auditorium lobby doors with paired bronze sconces
  const baileySignMat = registerSign('BAILEY HALL', '#FFFFFF', '#B31B1B', 512, 96, 0.25);
  placeMesh(bailey, new THREE.BoxGeometry(11, 1.15, 0.2), baileySignMat, 0, 13.7, 19.2, false);
  makeWindowGrid(bailey, mats.mullionGlass, 5, 1, 19, 0, 2.4, 6.4, 0.35, 0, 6.2, 14.1, 0, mats.crispWhite);
  for (const dx of [-4.75, 0, 4.75]) {
    placeMesh(bailey, new THREE.BoxGeometry(2.7, 3.2, 0.42), mats.bronze, dx, 3.3, 14.15);
    placeMesh(bailey, new THREE.BoxGeometry(2.2, 2.7, 0.16), mats.mullionGlass, dx, 3.3, 14.34, false);
    // Bronze door relief: center stile, transom rail, kickplate & paired vertical pull bars
    placeMesh(bailey, new THREE.BoxGeometry(0.1, 2.7, 0.12), mats.bronze, dx, 3.3, 14.42, false);
    placeMesh(bailey, new THREE.BoxGeometry(2.26, 0.12, 0.12), mats.bronze, dx, 4.18, 14.42, false);
    placeMesh(bailey, new THREE.BoxGeometry(2.22, 0.34, 0.08), mats.bronze, dx, 2.12, 14.42, false);
    for (const hx of [-0.14, 0.14]) {
      placeMesh(bailey, new THREE.CylinderGeometry(0.025, 0.025, 0.68, 6), mats.copper, dx + hx, 3.15, 14.48, false);
    }
    for (const sSide of [-1.62, 1.62]) {
      const sx = dx + sSide;
      placeMesh(bailey, new THREE.BoxGeometry(0.22, 0.56, 0.22), mats.bronze, sx, 3.85, 14.22, false);
      placeMesh(bailey, new THREE.BoxGeometry(0.14, 0.32, 0.16), mats.warmLamp, sx, 3.85, 14.32, false);
      placeMesh(bailey, new THREE.SphereGeometry(0.45, 8, 6), sconceHaloMat, sx, 3.85, 14.35, false);
    }
  }

  anchors.baileyHall = new THREE.Vector3(baileyX, baileyY, baileyZ);

  // =========================================================================
  // 7. MANN LIBRARY — x = 683.3, z = -83.0
  // =========================================================================
  const mannX = 683.3;
  const mannZ = -83.0;
  const mannY = getH(mannX, mannZ);
  const mann = new THREE.Group();
  mann.name = 'mannLibrary';
  mann.position.set(mannX, mannY, mannZ);
  group.add(mann);

  // Sunken foundation & Ag Quad entrance terrace
  placeMesh(mann, new THREE.BoxGeometry(30, 4.2, 52), mats.darkConcrete, 0, -1.7, 0);
  // Limestone coping and steel guard rail along exposed north foundation ledge (z = -26..-23)
  placeMesh(mann, new THREE.BoxGeometry(30.3, 0.22, 3.15), mats.limestone, 0, 0.51, -24.55);
  placeMesh(mann, new THREE.BoxGeometry(29.6, 0.07, 0.07), mats.steel, 0, 1.55, -25.8, false);
  placeMesh(mann, new THREE.BoxGeometry(29.6, 0.05, 0.05), mats.steel, 0, 1.08, -25.8, false);
  for (let rx = -14.5; rx <= 14.51; rx += 2.9) {
    placeMesh(mann, new THREE.BoxGeometry(0.07, 1.02, 0.07), mats.steel, rx, 1.06, -25.8, false);
  }
  // Main 4-story limestone & brick library volume (oriented N-S overlooking Ag Quad to the West)
  placeScaledBox(mann, 24, 15.2, 46, mats.limestone, 0, 7.9, 0, 2.4);
  // Recessed glass top reading-room penthouse with limestone parapet coping & raised rooftop clerestory monitor
  placeMesh(mann, new THREE.BoxGeometry(19, 3.8, 38), mats.mullionGlass, 0, 17.3, 0);
  placeMesh(mann, new THREE.BoxGeometry(20.6, 0.8, 39.6), mats.slateRoof, 0, 19.5, 0);
  placeMesh(mann, new THREE.BoxGeometry(21.0, 0.28, 0.55), mats.limestone, 0, 20.04, 19.65);
  placeMesh(mann, new THREE.BoxGeometry(21.0, 0.28, 0.55), mats.limestone, 0, 20.04, -19.65);
  placeMesh(mann, new THREE.BoxGeometry(0.55, 0.28, 39.8), mats.limestone, -10.25, 20.04, 0);
  placeMesh(mann, new THREE.BoxGeometry(0.55, 0.28, 39.8), mats.limestone, 10.25, 20.04, 0);
  // Raised rooftop clerestory daylighting monitor crowning the penthouse with bronze mullion ribs & stair bulkhead
  placeMesh(mann, new THREE.BoxGeometry(14.2, 1.85, 28.0), mats.mullionGlass, 0, 20.8, 0, false);
  for (let mz = -12.0; mz <= 12.01; mz += 4.0) {
    placeMesh(mann, new THREE.BoxGeometry(0.16, 1.9, 0.16), mats.darkBronzeSpandrel, -7.15, 20.8, mz, false);
    placeMesh(mann, new THREE.BoxGeometry(0.16, 1.9, 0.16), mats.darkBronzeSpandrel, 7.15, 20.8, mz, false);
  }
  placeMesh(mann, new THREE.BoxGeometry(15.4, 0.42, 29.2), mats.slateRoof, 0, 21.88, 0);
  placeMesh(mann, new THREE.BoxGeometry(15.6, 0.18, 29.4), mats.limestone, 0, 22.14, 0);
  // Bronze drip coping & zinc louver crest around the monitor, held clear of the SE stair bulkhead (x > 3.9, z > 13.1)
  placeMesh(mann, makeChamferCapGeo(16.0, 0.12, 29.8, 0.05), mats.bronze, 0, 22.27, 0);
  const mannFins = [];
  for (const [x0, z0, x1, z1] of [
    [-7.6, -14.5, 7.6, -14.5], [-7.6, -14.5, -7.6, 14.5], [7.6, -14.5, 7.6, 13.1], [-7.6, 14.5, 3.9, 14.5],
  ]) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const alongX = z0 === z1;
    for (const ry of [22.48, 22.86]) {
      placeMesh(mann, new THREE.BoxGeometry(alongX ? len : 0.07, 0.05, alongX ? 0.07 : len), mats.zinc, (x0 + x1) / 2, ry, (z0 + z1) / 2, false);
    }
    const n = Math.round(len / 0.5);
    for (let i = 0; i <= n; i++) mannFins.push([x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, alongX ? 0 : Math.PI / 2]);
  }
  const mannFinInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.62, 0.2), mats.zinc, mannFins.length);
  const mannDummy = new THREE.Object3D();
  mannFins.forEach(([fx, fz, r], i) => {
    mannDummy.position.set(fx, 22.62, fz);
    mannDummy.rotation.y = r;
    mannDummy.updateMatrix();
    mannFinInst.setMatrixAt(i, mannDummy.matrix);
  });
  mann.add(mannFinInst);
  // Compact limestone roof-access stair bulkhead on South penthouse deck
  placeMesh(mann, new THREE.BoxGeometry(4.2, 2.55, 5.0), mats.limestone, 6.4, 21.2, 16.0);
  placeMesh(mann, new THREE.BoxGeometry(4.45, 0.22, 5.25), mats.creamStone, 6.4, 22.58, 16.0);
  placeMesh(mann, new THREE.BoxGeometry(1.15, 2.05, 0.14), mats.steel, 6.4, 20.95, 13.46, false);

  // 2000s East Reading Wing & Glazed Skylight Atrium Connector (x=+12..+34, width 22m, depth 36m)
  placeMesh(mann, new THREE.BoxGeometry(23.5, 4.4, 38.0), mats.darkConcrete, 23.0, -1.8, 0);
  placeScaledBox(mann, 22.0, 12.6, 36.0, mats.limestone, 23.0, 6.5, 0, 2.4);
  placeMesh(mann, new THREE.BoxGeometry(22.35, 10.6, 31.6), mats.mullionGlass, 23.0, 6.6, 0, false);
  for (const hy of [4.2, 8.4, 12.6]) {
    placeMesh(mann, new THREE.BoxGeometry(22.6, 0.55, 36.6), mats.creamStone, 23.0, hy, 0);
  }
  for (let ez = -14.0; ez <= 14.01; ez += 4.66) {
    placeMesh(mann, new THREE.BoxGeometry(0.24, 12.4, 0.22), mats.darkBronzeSpandrel, 34.18, 6.5, ez, false);
  }
  for (let ex = 14.0; ex <= 32.01; ex += 4.5) {
    placeMesh(mann, new THREE.BoxGeometry(0.22, 12.4, 0.24), mats.darkBronzeSpandrel, ex, 6.5, 18.12, false);
    placeMesh(mann, new THREE.BoxGeometry(0.22, 12.4, 0.24), mats.darkBronzeSpandrel, ex, 6.5, -18.12, false);
  }
  // Pitched glazed skylight atrium roof crowning the East Reading Wing with dark-bronze structural mullion ribs
  const ewSkyW = 14.8;
  const ewSkyD = 30.0;
  const ewSkyH = 2.6;
  const ewGableShape = new THREE.Shape();
  ewGableShape.moveTo(-ewSkyW / 2, 0);
  ewGableShape.lineTo(ewSkyW / 2, 0);
  ewGableShape.lineTo(0, ewSkyH);
  ewGableShape.closePath();
  const ewGableGeo = new THREE.ExtrudeGeometry(ewGableShape, { depth: ewSkyD, bevelEnabled: false });
  ewGableGeo.translate(0, 0, -ewSkyD / 2);
  placeMesh(mann, new THREE.BoxGeometry(ewSkyW + 0.6, 0.55, ewSkyD + 0.6), mats.limestone, 22.5, 13.05, 0);
  placeMesh(mann, ewGableGeo, mats.greenhouseGlass, 22.5, 13.3, 0, false);
  placeMesh(mann, new THREE.BoxGeometry(0.26, 0.28, ewSkyD + 0.4), mats.darkBronzeSpandrel, 22.5, 13.3 + ewSkyH + 0.05, 0, false);
  const ewSlopeLen = Math.hypot(ewSkyW / 2, ewSkyH) + 0.12;
  const ewSlopeAng = Math.atan2(ewSkyH, ewSkyW / 2);
  const ewRibGeo = new THREE.BoxGeometry(ewSlopeLen, 0.14, 0.14);
  for (let rz = -14.0; rz <= 14.01; rz += 4.66) {
    for (const side of [-1, 1]) {
      const rib = placeMesh(mann, ewRibGeo, mats.darkBronzeSpandrel, 22.5 + side * (ewSkyW / 4), 13.3 + ewSkyH * 0.5, rz, false);
      rib.rotation.z = -side * ewSlopeAng;
    }
  }
  // Low screened rooftop mechanical unit on East Reading Wing roof
  placeMesh(mann, new THREE.BoxGeometry(4.4, 2.0, 6.2), mats.darkConcrete, 31.4, 13.8, -12.6);
  placeMesh(mann, new THREE.BoxGeometry(5.0, 2.35, 6.8), mats.steel, 31.4, 13.95, -12.6);

  // Horizontal mid-century Stripped Classicism spandrel bands with recessed shadow reveals & projecting drip edges
  for (const hy of [4.6, 9.2, 13.8]) {
    placeScaledBox(mann, 24.7, 0.65, 46.7, mats.creamStone, 0, hy, 0, 2.4);
    placeMesh(mann, new THREE.BoxGeometry(24.92, 0.12, 46.92), mats.creamStone, 0, hy + 0.36, 0, false);
    placeMesh(mann, new THREE.BoxGeometry(24.48, 0.14, 46.48), mats.arcadeVoid, 0, hy - 0.38, 0, false);
    placeMesh(mann, new THREE.BoxGeometry(24.3, 0.95, 42.5), mats.darkBronzeSpandrel, 0, hy + 0.72, 0, false);
  }
  const mannPierGeo = new THREE.BoxGeometry(0.65, 15.2, 1.05);
  for (let i = -4; i <= 4; i++) {
    const pz = i * 4.75;
    placeMesh(mann, mannPierGeo, mats.creamStone, -12.25, 7.9, pz);
    placeMesh(mann, mannPierGeo, mats.creamStone, 12.25, 7.9, pz);
  }
  // Tall reading-room curtain-wall windows on West (Ag Quad) & East faces + West aluminum sun louvers
  makeWindowGrid(mann, mats.mullionGlass, 8, 3, 33.25, 9.0, 2.9, 2.7, 0.35, -12.1, 8.0, 0, Math.PI / 2);
  makeWindowGrid(mann, mats.mullionGlass, 8, 3, 33.25, 9.0, 2.9, 2.7, 0.35, 12.1, 8.0, 0, Math.PI / 2);
  // Matching 4x3 reading-room window grids and vertical limestone piers on South & North end walls
  makeWindowGrid(mann, mats.mullionGlass, 4, 3, 16.5, 9.0, 2.9, 2.7, 0.35, 0, 8.0, 23.1, 0, mats.creamStone);
  makeWindowGrid(mann, mats.mullionGlass, 4, 3, 16.5, 9.0, 2.9, 2.7, 0.35, 0, 8.0, -23.1, Math.PI, mats.creamStone);
  const mannEndPierGeo = new THREE.BoxGeometry(1.05, 15.2, 0.65);
  for (const px of [-11, -5.5, 0, 5.5, 11]) {
    placeMesh(mann, mannEndPierGeo, mats.creamStone, px, 7.9, 23.25);
    placeMesh(mann, mannEndPierGeo, mats.creamStone, px, 7.9, -23.25);
  }
  const mannLouverGeo = new THREE.BoxGeometry(0.46, 0.08, 3.45);
  const mannLouverYs = [7.35, 8.0, 8.65, 11.85, 12.5, 13.15];
  const mannBrkInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.14, 0.08), mats.zinc, 8 * mannLouverYs.length * 2);
  const mannTieInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 1.56, 0.06), mats.zinc, 8 * 2 * 2);
  const mannSillInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.14, 3.66), mats.limestone, 8 * 2);
  let mbIdx = 0;
  let mtIdx = 0;
  let msIdx = 0;
  for (let bi = -4; bi < 4; bi++) {
    const lz = (bi + 0.5) * 4.75;
    for (const ly of mannLouverYs) {
      placeMesh(mann, mannLouverGeo, mats.zinc, -12.52, ly, lz, false);
      for (const ez of [-1.74, 1.74]) {
        gDummy.position.set(-12.44, ly, lz + ez);
        gDummy.rotation.set(0, 0, 0);
        gDummy.scale.set(1, 1, 1);
        gDummy.updateMatrix();
        mannBrkInst.setMatrixAt(mbIdx++, gDummy.matrix);
      }
    }
    for (const ty of [8.0, 12.5]) {
      for (const tz of [-1.1, 1.1]) {
        gDummy.position.set(-12.70, ty, lz + tz);
        gDummy.rotation.set(0, 0, 0);
        gDummy.scale.set(1, 1, 1);
        gDummy.updateMatrix();
        mannTieInst.setMatrixAt(mtIdx++, gDummy.matrix);
      }
    }
    // Carved limestone window-sill drip-edges along West reading-room windows
    for (const sy of [6.52, 11.02]) {
      gDummy.position.set(-12.36, sy, lz);
      gDummy.rotation.set(0, 0, 0);
      gDummy.scale.set(1, 1, 1);
      gDummy.updateMatrix();
      mannSillInst.setMatrixAt(msIdx++, gDummy.matrix);
    }
  }
  mannBrkInst.instanceMatrix.needsUpdate = true;
  mannTieInst.instanceMatrix.needsUpdate = true;
  mannSillInst.instanceMatrix.needsUpdate = true;
  mann.add(mannBrkInst, mannTieInst, mannSillInst);

  // Monumental West Ag Quad entrance canopy, recessed 2-story glazed atrium, backlit soffit strips, steps & bike rack
  placeMesh(mann, new THREE.BoxGeometry(0.55, 8.6, 11.8), mats.darkBronzeSpandrel, -12.05, 4.7, 0, false);
  placeMesh(mann, new THREE.BoxGeometry(0.32, 4.2, 10.6), mats.mullionGlass, -12.22, 6.8, 0, false);
  // Dark-bronze vestibule transom muntins beneath West entrance canopy & across upper atrium glazing
  placeMesh(mann, new THREE.BoxGeometry(0.14, 0.14, 10.8), mats.darkBronzeSpandrel, -12.38, 3.45, 0, false);
  for (const ty of [5.85, 7.75]) {
    placeMesh(mann, new THREE.BoxGeometry(0.14, 0.12, 10.7), mats.darkBronzeSpandrel, -12.40, ty, 0, false);
  }
  for (let mz = -4.5; mz <= 4.51; mz += 1.5) {
    placeMesh(mann, new THREE.BoxGeometry(0.12, 0.92, 0.08), mats.darkBronzeSpandrel, -12.38, 3.88, mz, false);
  }
  placeMesh(mann, new THREE.BoxGeometry(5.6, 0.55, 16.4), mats.creamStone, -14.6, 4.75, 0);
  placeMesh(mann, new THREE.BoxGeometry(5.8, 0.35, 16.6), mats.carnelian, -14.6, 4.35, 0);
  // Warm backlit canopy soffit strips beneath West entrance canopy (0 PointLights)
  for (const sz of [-4.2, 0, 4.2]) {
    placeMesh(mann, new THREE.BoxGeometry(3.4, 0.08, 1.35), mats.warmLamp, -14.6, 4.14, sz, false);
    placeMesh(mann, new THREE.SphereGeometry(0.85, 8, 6), sconceHaloMat, -14.6, 3.95, sz, false);
  }
  for (const cz of [-6.8, -2.6, 2.6, 6.8]) {
    const colGrade = getH(mannX - 16.8, mannZ + cz) - mannY;
    const colBot = colGrade - 0.5;
    const colH = Math.max(4.4, 4.4 - colBot);
    placeMesh(mann, new THREE.CylinderGeometry(0.26, 0.3, colH, 8), mats.crispWhite, -16.8, 4.4 - colH * 0.5, cz);
    placeMesh(mann, new THREE.BoxGeometry(0.75, 0.3, 0.75), mats.creamStone, -16.8, colGrade + 0.12, cz);
  }
  const mannSignMat = registerSign('MANN LIBRARY', '#111111', '#FFFFFF', 512, 96, 0.3);
  placeMesh(mann, new THREE.BoxGeometry(0.2, 1.25, 10.5), mannSignMat, -17.55, 5.15, 0, false);
  addEntranceStoop(mann, {
    x: -12.1,
    y: 0.15,
    z: 0,
    rotY: -Math.PI / 2,
    width: 10.2,
    steps: 4,
    stepRise: 0.22,
    stepRun: 0.58,
    doorW: 5.2,
    doorH: 3.1,
    stepMat: mats.graniteStep,
    railMat: mats.bronze,
    frameMat: mats.darkConcrete,
    glassMat: mats.mullionGlass,
    lampMat: mats.warmLamp,
    centerRail: true,
  });
  addPlanter(mann, -16.2, getH(mannX - 16.2, mannZ - 9.2) - mannY, -9.2, 1.8, 2.4, mats.limestone, mats.soil, mats.foliage);
  addPlanter(mann, -16.2, getH(mannX - 16.2, mannZ + 9.2) - mannY, 9.2, 1.8, 2.4, mats.limestone, mats.soil, mats.foliage);
  const mannBenchY = getH(mannX - 19.2, mannZ - 8.5) - mannY;
  // Grounded granite plinth pad sunk -0.35m below local terrain beneath West terrace bench
  placeMesh(mann, new THREE.BoxGeometry(1.12, 0.42, 2.48), mats.graniteStep, -19.2, mannBenchY - 0.14, -8.5);
  addBench(mann, -19.2, mannBenchY + 0.06, -8.5, Math.PI / 2, mats.wood, mats.jetBlack);
  const mannRackY = getH(mannX - 19.5, mannZ + 9.5) - mannY;
  addBikeRack(mann, -19.5, mannRackY, 9.5, Math.PI / 2, 7, mats.steel, mats.concrete);
  // Wrought-iron bike-corral rail framing the West Ag Quad bike rack (posts sunk -0.35m below getH)
  const corralSegs = [
    [-21.2, 7.2, -17.8, 7.2],
    [-21.2, 11.8, -17.8, 11.8],
    [-21.2, 7.2, -21.2, 11.8],
  ];
  for (const [x0, z0, x1, z1] of corralSegs) {
    const y0 = getH(mannX + x0, mannZ + z0) - mannY;
    const y1 = getH(mannX + x1, mannZ + z1) - mannY;
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, dz);
    const pitch = Math.atan2(y1 - y0, len);
    for (const hOff of [0.38, 0.86]) {
      const rBar = placeMesh(mann, new THREE.BoxGeometry(0.05, 0.05, Math.hypot(len, y1 - y0)), mats.jetBlack, (x0 + x1) * 0.5, (y0 + y1) * 0.5 + hOff, (z0 + z1) * 0.5, false);
      rBar.rotation.order = 'YXZ';
      rBar.rotation.y = yaw;
      rBar.rotation.x = -pitch;
    }
    const posts = 3;
    for (let pi = 0; pi < posts; pi++) {
      const t = pi / (posts - 1);
      const px = x0 + dx * t;
      const pz = z0 + dz * t;
      const py = getH(mannX + px, mannZ + pz) - mannY;
      placeMesh(mann, new THREE.CylinderGeometry(0.032, 0.036, 1.24, 6), mats.jetBlack, px, py + 0.27, pz, false);
      placeMesh(mann, new THREE.SphereGeometry(0.05, 6, 6), mats.bronze, px, py + 0.90, pz, false);
    }
  }

  // Mann Library entrance garden beds & benches framing the approach walk (clear for |z| < 5)
  const mannBedShrubGeo = new THREE.DodecahedronGeometry(0.55, 0);
  const mannGardenBeds = [
    [-21.3, -13.5],
    [-21.3, 13.5],
    [-24.5, -11.0],
    [-24.5, 11.0],
  ];
  for (const [bx, bz] of mannGardenBeds) {
    const by = getH(mannX + bx, mannZ + bz) - mannY;
    const bed = addPlanter(mann, bx, by, bz, 1.8, 5.0, mats.limestone, mats.soil, mats.foliage);
    const shrubZs = [-1.65, -0.55, 0.55, 1.65];
    for (let si = 0; si < shrubZs.length; si++) {
      const shMat = si % 2 === 0 ? mats.foliageLight : mats.foliage;
      const sh = placeMesh(bed, mannBedShrubGeo, shMat, (si % 2 === 0 ? -0.18 : 0.18), 1.12 + (si % 2) * 0.06, shrubZs[si]);
      sh.scale.set(0.95, 0.78, 1.0);
    }
  }
  for (const [bx, bz, rot] of [[-22.5, -7.5, 0], [-22.5, 7.5, Math.PI]]) {
    const by = getH(mannX + bx, mannZ + bz) - mannY;
    placeMesh(mann, new THREE.BoxGeometry(2.48, 0.42, 1.12), mats.graniteStep, bx, by - 0.14, bz);
    addBench(mann, bx, by + 0.06, bz, rot, mats.wood, mats.jetBlack);
  }

  anchors.mannLibrary = new THREE.Vector3(mannX, mannY, mannZ);

  // =========================================================================
  // 8. THE STATLER HOTEL — OSM center (194.3, 183.6) (East side of Feeney Way / East Ave)
  // =========================================================================
  const statlerX = 194.3;
  const statlerZ = 183.6;
  const statlerY = getH(statlerX, statlerZ);
  const statler = new THREE.Group();
  statler.name = 'statlerHotel';
  statler.position.set(statlerX, statlerY, statlerZ);
  group.add(statler);

  // Sunken limestone foundation & stepped terrace podium
  placeMesh(statler, new THREE.BoxGeometry(36, 4.6, 38), mats.darkConcrete, 2, -2.1, 0);
  placeMesh(statler, new THREE.BoxGeometry(28, 7.2, 34), mats.limestone, -6, 3.6, 0);

  // Main 9-story cream limestone hotel tower (David Sheffield, 1987) with authentic pink granite bands
  placeMesh(statler, new THREE.BoxGeometry(22, 29.0, 22), mats.limestone, 3, 14.5, 0);
  // Signature horizontal bands of pink granite at 3rd-story belt course & 9th-story frieze
  placeMesh(statler, new THREE.BoxGeometry(22.6, 0.85, 22.6), mats.pinkGranite, 3, 7.6, 0);
  placeMesh(statler, new THREE.BoxGeometry(22.6, 0.75, 22.6), mats.pinkGranite, 3, 26.8, 0);
  placeMesh(statler, new THREE.BoxGeometry(23.2, 1.15, 23.2), mats.creamStone, 3, 29.4, 0);
  placeMesh(statler, new THREE.BoxGeometry(23.5, 0.45, 23.5), mats.pinkGranite, 3, 28.65, 0);
  placeMesh(statler, new THREE.BoxGeometry(14, 3.2, 12), mats.concrete, 3, 31.2, 0);

  // Crisp recessed sky-reflective hotel room windows with architectural mullions on all 4 faces
  makeWindowGrid(statler, mats.mullionGlass, 6, 7, 17, 18.8, 1.65, 1.8, 0.3, 3, 17.6, 11.1, 0, mats.creamStone);
  makeWindowGrid(statler, mats.mullionGlass, 6, 7, 17, 18.8, 1.65, 1.8, 0.3, 3, 17.6, -11.1, 0, mats.creamStone);
  makeWindowGrid(statler, mats.mullionGlass, 6, 7, 17, 18.8, 1.65, 1.8, 0.3, -8.1, 17.6, 0, Math.PI / 2, mats.creamStone);
  makeWindowGrid(statler, mats.mullionGlass, 6, 5, 17, 13.5, 1.65, 1.8, 0.3, 14.1, 20.2, 0, Math.PI / 2, mats.creamStone);

  // Lower 3-story Statler Hall / banquet wing to the East with Stripped Classical pilasters & bronze spandrels
  placeMesh(statler, new THREE.BoxGeometry(20, 11.2, 24), mats.limestone, 18, 5.9, 2);
  placeMesh(statler, new THREE.BoxGeometry(20.6, 0.75, 24.6), mats.creamStone, 18, 11.8, 2);
  for (let i = -2; i <= 2; i++) {
    placeMesh(statler, new THREE.BoxGeometry(0.7, 11.0, 0.5), mats.creamStone, 18 + i * 3.75, 5.8, 14.2);
    placeMesh(statler, new THREE.BoxGeometry(0.7, 11.0, 0.5), mats.creamStone, 18 + i * 3.75, 5.8, -10.2);
  }
  makeWindowGrid(statler, mats.mullionGlass, 5, 2, 15, 4.4, 2.0, 2.2, 0.35, 18, 6.2, 14.1, 0, mats.darkBronzeSpandrel);
  makeWindowGrid(statler, mats.mullionGlass, 5, 2, 15, 4.4, 2.0, 2.2, 0.35, 18, 6.2, -10.1, 0, mats.darkBronzeSpandrel);

  // Modernized steel-and-glass porte-cochère & red-awning hotel entrance on West arrival side (2022 Handel Architects)
  const porte = new THREE.Group();
  porte.position.set(-18.5, 0, 0);
  statler.add(porte);
  const pGy = (lx, lz) => getH(statlerX - 18.5 + lx, statlerZ + lz) - statlerY;

  // Sleek steel-and-glass canopy deck with exposed structural steel purlins & instanced cedar-slat soffit
  placeMesh(porte, new THREE.BoxGeometry(9.8, 0.62, 14.0), mats.steel, 0, 5.55, 0);
  placeMesh(porte, new THREE.BoxGeometry(8.8, 0.22, 12.8), mats.mullionGlass, 0, 5.9, 0, false);
  // Exposed structural steel purlin ribs across glazed canopy deck
  const purlinCount = 7;
  const purlinInst = new THREE.InstancedMesh(new THREE.BoxGeometry(9.2, 0.16, 0.22), mats.steel, purlinCount);
  const porteDummy = new THREE.Object3D();
  for (let i = 0; i < purlinCount; i++) {
    const pz = -5.7 + (i / (purlinCount - 1)) * 11.4;
    porteDummy.position.set(0, 6.02, pz);
    porteDummy.rotation.set(0, 0, 0);
    porteDummy.scale.set(1, 1, 1);
    porteDummy.updateMatrix();
    purlinInst.setMatrixAt(i, porteDummy.matrix);
  }
  purlinInst.instanceMatrix.needsUpdate = true;
  porte.add(purlinInst);
  for (const rx of [-2.8, 2.8]) {
    placeMesh(porte, new THREE.BoxGeometry(0.2, 0.22, 13.0), mats.steel, rx, 6.0, 0, false);
  }
  // Crisp 3D dark-bronze vertical mullions along porte-cochère glazed canopy edges
  for (const mx of [-4.92, 4.92]) {
    for (let mz = -6.4; mz <= 6.41; mz += 1.6) {
      placeMesh(porte, new THREE.BoxGeometry(0.09, 0.68, 0.09), mats.darkBronzeSpandrel, mx, 5.58, mz, false);
    }
  }

  // Instanced warm wood-slat underside soffit beneath porte-cochère canopy
  const slatCount = 34;
  const soffitSlats = new THREE.InstancedMesh(new THREE.BoxGeometry(8.8, 0.08, 0.18), mats.wood, slatCount);
  for (let i = 0; i < slatCount; i++) {
    const sz = -6.05 + (i / (slatCount - 1)) * 12.1;
    porteDummy.position.set(0, 5.21, sz);
    porteDummy.rotation.set(0, 0, 0);
    porteDummy.scale.set(1, 1, 1);
    porteDummy.updateMatrix();
    soffitSlats.setMatrixAt(i, porteDummy.matrix);
  }
  soffitSlats.instanceMatrix.needsUpdate = true;
  porte.add(soffitSlats);

  // Two recessed linear emissive downlight cove strips + subtle dusk/night additive glow
  for (const cx of [-2.2, 2.2]) {
    placeMesh(porte, new THREE.BoxGeometry(0.22, 0.06, 11.8), mats.warmLamp, cx, 5.17, 0, false);
    placeMesh(porte, new THREE.BoxGeometry(0.55, 0.08, 12.0), sconceHaloMat, cx, 5.1, 0, false);
  }

  // Sculptural exposed concrete arrival pylon & median granite curb island sunk -1.8m into terrain
  const pylonG = pGy(-3.9, 0);
  const pylonBot = pylonG - 1.8;
  const pylonH = 5.55 - pylonBot;
  placeMesh(porte, new THREE.BoxGeometry(1.6, pylonH, 3.6), mats.concrete, -3.9, pylonBot + pylonH / 2, 0);
  placeMesh(porte, new THREE.BoxGeometry(2.85, 2.04, 11.6), mats.graniteStep, -3.9, pylonG - 0.8, 0);
  addPlanter(porte, -3.9, pGy(-3.9, -3.8) + 0.15, -3.8, 1.9, 3.2, mats.graniteStep, mats.soil, mats.foliage);
  addPlanter(porte, -3.9, pGy(-3.9, 3.8) + 0.15, 3.8, 1.9, 3.2, mats.graniteStep, mats.soil, mats.foliage);
  // Statler Hotel terrace classical bronze urns & polished bronze bollard collars flanking the arrival island
  for (const uz of [-5.8, 5.8]) {
    const uy = pGy(-3.9, uz) + 0.18;
    placeMesh(porte, new THREE.CylinderGeometry(0.32, 0.38, 0.46, 10), mats.graniteStep, -3.9, uy + 0.23, uz);
    placeMesh(porte, new THREE.CylinderGeometry(0.36, 0.2, 0.52, 12), mats.bronze, -3.9, uy + 0.72, uz);
    placeMesh(porte, new THREE.DodecahedronGeometry(0.34, 0), mats.foliage, -3.9, uy + 1.12, uz, false);
  }

  // Grounded dark-bronze valet podium & velvet-rope stanchion rail on median granite arrival island (x=-3.9, z=±1.9)
  {
    const vpX = -3.15;
    const vpZ = 1.9;
    const vpG = pGy(vpX, vpZ);
    placeMesh(porte, new THREE.BoxGeometry(0.76, 0.54, 0.72), mats.graniteStep, vpX, vpG - 0.12, vpZ);
    placeMesh(porte, new THREE.BoxGeometry(0.58, 1.06, 0.52), mats.darkBronzeSpandrel, vpX, vpG + 0.66, vpZ);
    const vpTop = placeMesh(porte, new THREE.BoxGeometry(0.68, 0.08, 0.60), mats.bronze, vpX, vpG + 1.22, vpZ, false);
    vpTop.rotation.z = 0.16;
    // Velvet-rope stanchion rails flanking median arrival island at z=±1.9
    for (const sz of [-1.9, 1.9]) {
      const sPosts = [-4.65, -3.9, -3.15];
      for (const spx of sPosts) {
        if (sz > 0 && Math.abs(spx - vpX) < 0.2) continue;
        const sg = pGy(spx, sz);
        placeMesh(porte, new THREE.CylinderGeometry(0.14, 0.16, 0.06, 8), mats.bronze, spx, sg + 0.18, sz, false);
        placeMesh(porte, new THREE.CylinderGeometry(0.03, 0.034, 0.92, 8), mats.bronze, spx, sg + 0.64, sz, false);
        placeMesh(porte, new THREE.SphereGeometry(0.055, 6, 6), mats.bronze, spx, sg + 1.12, sz, false);
      }
      const rEndX = sz > 0 ? -3.9 : -3.15;
      const rMidX = (-4.65 + rEndX) * 0.5;
      const rSpan = Math.abs(rEndX - (-4.65));
      const rg0 = pGy(-4.65, sz);
      const rg1 = pGy(rEndX, sz);
      const rope = placeMesh(porte, new THREE.CylinderGeometry(0.028, 0.028, Math.hypot(rSpan, rg1 - rg0), 6), mats.carnelian, rMidX, (rg0 + rg1) * 0.5 + 0.96, sz, false);
      rope.rotation.z = Math.PI / 2 + Math.atan2(rg1 - rg0, rSpan);
    }
  }

  // 4 steel canopy columns sunk -1.8m into terrain-grounded granite curb islands with flanged gusset capitals & bolted bronze baseplate rings
  for (const [px, pz] of [
    [-3.8, -6.2],
    [-3.8, 6.2],
    [3.8, -6.2],
    [3.8, 6.2],
  ]) {
    const cg = pGy(px, pz);
    const colBot = cg - 1.8;
    const colH = 5.55 - colBot;
    placeMesh(porte, new THREE.CylinderGeometry(0.28, 0.34, colH, 10), mats.steel, px, colBot + colH / 2, pz);
    // Flanged steel beam-to-column gusset capital at y≈5.22
    placeMesh(porte, new THREE.BoxGeometry(0.92, 0.14, 0.92), mats.steel, px, 5.22, pz);
    placeMesh(porte, new THREE.BoxGeometry(0.76, 0.36, 0.14), mats.steel, px, 5.02, pz, false);
    placeMesh(porte, new THREE.BoxGeometry(0.14, 0.36, 0.76), mats.steel, px, 5.02, pz, false);
    placeMesh(porte, new THREE.CylinderGeometry(0.62, 0.68, 2.0, 10), mats.graniteStep, px, cg - 0.78, pz);
    // Bolted bronze baseplate ring seated at pGy(px, pz)+0.26
    placeMesh(porte, new THREE.CylinderGeometry(0.48, 0.52, 0.08, 12), mats.bronze, px, cg + 0.26, pz, false);
    for (const [bx, bz] of [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]]) {
      placeMesh(porte, new THREE.CylinderGeometry(0.032, 0.032, 0.09, 6), mats.steel, px + bx, cg + 0.31, pz + bz, false);
    }
  }

  // Terrain-grounded curved circular granite arrival curbing & drop-off apron along the East Ave slope
  const curbSegs = 12;
  for (let i = 0; i < curbSegs; i++) {
    const t0 = -1 + (2 * i) / curbSegs;
    const t1 = -1 + (2 * (i + 1)) / curbSegs;
    const tm = (t0 + t1) * 0.5;
    const z0 = t0 * 11.5;
    const z1 = t1 * 11.5;
    const x0 = -7.2 - Math.cos(t0 * Math.PI * 0.5) * 3.1;
    const x1 = -7.2 - Math.cos(t1 * Math.PI * 0.5) * 3.1;
    const mx = (x0 + x1) * 0.5;
    const mz = (z0 + z1) * 0.5;
    const segLen = Math.hypot(x1 - x0, z1 - z0) + 0.14;
    const yaw = Math.atan2(x1 - x0, z1 - z0);
    const cg = pGy(mx, mz);
    const curb = placeMesh(porte, new THREE.BoxGeometry(0.46, 2.0, segLen), mats.graniteStep, mx, cg - 0.82, mz);
    curb.rotation.y = yaw;
    // Paved drop-off drive lane segment grounded between outer curb and lobby island
    const laneX = (mx + 2.8) * 0.5;
    const laneW = Math.max(3.6, 2.8 - mx);
    const laneG = pGy(laneX, mz);
    const lane = placeMesh(porte, new THREE.BoxGeometry(laneW, 1.85, segLen + 0.1), mats.asphalt, laneX, laneG - 0.88, mz, false);
    lane.rotation.y = yaw * 0.35;
    // Inner granite drop-off curb flanking the lobby steps
    const innerG = pGy(3.25, tm * 10.5);
    placeMesh(porte, new THREE.BoxGeometry(0.42, 1.98, 1.95), mats.graniteStep, 3.25, innerG - 0.8, tm * 10.5);
  }

  // Signature Carnelian Red hotel awning extending from lobby under porte-cochère
  const awning = placeMesh(porte, new THREE.BoxGeometry(5.2, 0.3, 7.6), mats.carnelian, 1.6, 4.15, 0);
  awning.rotation.z = 0.14;
  placeMesh(porte, new THREE.BoxGeometry(0.2, 0.75, 7.6), mats.carnelian, -1.0, 3.55, 0, false);

  // Glowing "THE STATLER HOTEL" fascia sign
  const statlerSignMat = registerSign('THE STATLER HOTEL', '#B31B1B', '#FFFFFF', 640, 112, 0.4);
  placeMesh(porte, new THREE.BoxGeometry(0.22, 1.25, 10.6), statlerSignMat, -5.0, 5.55, 0, false);
  // Grounded lobby steps, bronze handrails & recessed glass revolving lobby doors
  addEntranceStoop(porte, {
    x: 4.4,
    y: 0.05,
    z: 0,
    rotY: -Math.PI / 2,
    width: 7.4,
    steps: 2,
    stepRise: 0.2,
    stepRun: 0.55,
    doorW: 4.8,
    doorH: 3.1,
    stepMat: mats.graniteStep,
    railMat: mats.bronze,
    frameMat: mats.bronze,
    glassMat: mats.mullionGlass,
    lampMat: mats.warmLamp,
  });

  // Cylindrical bronze-and-glass revolving door vestibule drum inside the stoop frame
  const revGroup = new THREE.Group();
  revGroup.position.set(3.85, 0.45, 0);
  placeMesh(revGroup, new THREE.CylinderGeometry(1.36, 1.36, 2.95, 16, 1, true), mats.mullionGlass, 0, 1.48, 0, false);
  placeMesh(revGroup, new THREE.CylinderGeometry(1.44, 1.44, 0.18, 16), mats.bronze, 0, 3.0, 0);
  placeMesh(revGroup, new THREE.CylinderGeometry(1.44, 1.44, 0.14, 16), mats.bronze, 0, 0.07, 0);
  placeMesh(revGroup, new THREE.CylinderGeometry(0.11, 0.11, 2.95, 10), mats.bronze, 0, 1.48, 0, false);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    placeMesh(revGroup, new THREE.BoxGeometry(0.08, 2.95, 0.08), mats.bronze, Math.cos(a) * 1.38, 1.48, Math.sin(a) * 1.38, false);
  }
  placeMesh(revGroup, new THREE.BoxGeometry(2.55, 2.75, 0.06), mats.mullionGlass, 0, 1.48, 0, false);
  placeMesh(revGroup, new THREE.BoxGeometry(0.06, 2.75, 2.55), mats.mullionGlass, 0, 1.48, 0, false);
  // Brass push-bars on revolving door wings + kickplates & vertical pull-handles on flanking lobby doors
  placeMesh(revGroup, new THREE.BoxGeometry(2.42, 0.06, 0.12), mats.bronze, 0, 1.15, 0, false);
  placeMesh(revGroup, new THREE.BoxGeometry(0.12, 0.06, 2.42), mats.bronze, 0, 1.15, 0, false);
  porte.add(revGroup);
  for (const dz of [-1.95, 1.95]) {
    placeMesh(porte, new THREE.BoxGeometry(0.06, 0.34, 0.92), mats.bronze, 4.24, 0.66, dz, false);
    placeMesh(porte, new THREE.CylinderGeometry(0.024, 0.024, 0.72, 8), mats.bronze, 4.14, 1.62, dz - Math.sign(dz) * 0.26, false);
    for (const hy of [1.30, 1.94]) {
      placeMesh(porte, new THREE.BoxGeometry(0.12, 0.04, 0.04), mats.bronze, 4.20, hy, dz - Math.sign(dz) * 0.26, false);
    }
  }
  // Crisp 3D dark-bronze vertical mullions & transom bar along west arrival lobby glazing
  for (const lz of [-3.4, -2.55, -1.7, 1.7, 2.55, 3.4]) {
    placeMesh(porte, new THREE.BoxGeometry(0.09, 3.1, 0.09), mats.darkBronzeSpandrel, 4.34, 2.0, lz, false);
  }
  placeMesh(porte, new THREE.BoxGeometry(0.1, 0.11, 7.2), mats.darkBronzeSpandrel, 4.34, 3.55, 0, false);

  // Grounded bronze-trimmed valet podium beside the drop-off lane
  const valG = pGy(1.85, -4.4);
  const valet = new THREE.Group();
  valet.position.set(1.85, valG, -4.4);
  placeMesh(valet, new THREE.BoxGeometry(1.2, 1.6, 0.9), mats.graniteStep, 0, -0.72, 0);
  placeMesh(valet, new THREE.BoxGeometry(0.92, 1.15, 0.62), mats.steel, 0, 0.65, 0);
  const valetTop = placeMesh(valet, new THREE.BoxGeometry(1.02, 0.08, 0.72), mats.bronze, 0, 1.24, 0);
  valetTop.rotation.z = 0.14;
  placeMesh(valet, new THREE.BoxGeometry(0.96, 0.08, 0.66), mats.bronze, 0, 0.12, 0, false);
  placeMesh(valet, new THREE.BoxGeometry(0.55, 0.06, 0.08), mats.warmLamp, -0.2, 1.3, 0, false);
  porte.add(valet);

  // Twin flanking flagpoles (US & Cornell Carnelian pennants) beside the arrival pylon
  const usFlagMat = new THREE.MeshStandardMaterial({
    color: 0x1c3f7a,
    emissive: new THREE.Color(0x1c3f7a),
    emissiveIntensity: 0.05,
    roughness: 0.48,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  for (const [fz, fMat, phase] of [
    [-7.8, usFlagMat, 0.6],
    [7.8, pennantMat, 2.1],
  ]) {
    const fg = pGy(-4.35, fz);
    placeMesh(porte, new THREE.CylinderGeometry(0.48, 0.55, 1.8, 8), mats.graniteStep, -4.35, fg - 0.72, fz);
    placeMesh(porte, new THREE.CylinderGeometry(0.065, 0.105, 9.6, 8), mats.crispWhite, -4.35, fg + 4.0, fz);
    placeMesh(porte, new THREE.SphereGeometry(0.15, 8, 6), mats.bronze, -4.35, fg + 8.88, fz, false);
    const poleFlag = placeMesh(porte, pennantGeo, fMat, -4.35, fg + 7.9, fz + 0.08, false);
    wavingFlags.push({ mesh: poleFlag, phase });
  }

  addBench(porte, 2.4, pGy(2.4, -8.2) + 0.05, -8.2, Math.PI / 2, mats.wood, mats.jetBlack);
  addBench(porte, 2.4, pGy(2.4, 8.2) + 0.05, 8.2, Math.PI / 2, mats.wood, mats.jetBlack);

  anchors.statlerHotel = new THREE.Vector3(statlerX, statlerY, statlerZ);

  // =========================================================================
  // 9. TEAGLE HALL — Campus Rd (South) Georgian Portico, 5 Granite Steps,
  //    Triple Bronze Handrails, Arched Gym Windows & Stone Wall Clock
  //    OSM footprint: x=[411.4, 497.2], z=[218.5, 274.8], Campus Rd at z~305
  // =========================================================================
  {
    const tx = 458.6;
    const tz = 275.05;
    const ty = getH(tx, tz + 3.0);
    const teagle = new THREE.Group();
    teagle.name = 'teagleCampusRdPortico';
    teagle.position.set(tx, ty, tz);
    group.add(teagle);

    // Grounded limestone portico plinth (sunk 1.8m for East Hill slope)
    placeMesh(teagle, new THREE.BoxGeometry(17.4, 2.8, 5.4), mats.limestone, 0, -0.2, 2.4);
    // 4 fluted Indiana-limestone columns with bases & capitals facing Campus Rd (+Z)
    for (const cx of [-6.4, -2.2, 2.2, 6.4]) {
      placeMesh(teagle, new THREE.BoxGeometry(1.35, 0.6, 1.35), mats.creamStone, cx, 1.45, 4.3);
      placeMesh(teagle, new THREE.CylinderGeometry(0.44, 0.52, 7.6, 12), mats.creamStone, cx, 5.55, 4.3);
      placeMesh(teagle, new THREE.BoxGeometry(1.35, 0.45, 1.35), mats.creamStone, cx, 9.55, 4.3);
    }
    // Portico entablature, cornice & classical triangular pediment
    placeMesh(teagle, new THREE.BoxGeometry(17.6, 1.45, 5.6), mats.creamStone, 0, 10.45, 2.6);
    placeMesh(teagle, new THREE.BoxGeometry(18.0, 0.35, 5.9), mats.limestone, 0, 11.3, 2.6);
    const teaglePed = new THREE.Shape();
    teaglePed.moveTo(-8.8, 0);
    teaglePed.lineTo(8.8, 0);
    teaglePed.lineTo(0, 2.75);
    teaglePed.closePath();
    placeMesh(teagle, new THREE.ExtrudeGeometry(teaglePed, { depth: 5.3, bevelEnabled: false }), mats.creamStone, 0, 11.45, -0.05);

    // Carved "TEAGLE HALL" frieze sign & Cornell Athletics accent bar
    const teagleSignMat = registerSign('TEAGLE HALL', '#E6DFD3', '#231F20', 512, 96, 0.22);
    placeMesh(teagle, new THREE.BoxGeometry(8.6, 0.92, 0.16), teagleSignMat, 0, 10.45, 5.45, false);

    // Wide 5-step granite entrance stairs + triple bronze handrails + recessed double doors
    addEntranceStoop(teagle, {
      x: 0,
      y: 0.0,
      z: 4.85,
      rotY: 0,
      width: 14.6,
      steps: 5,
      stepRise: 0.24,
      stepRun: 0.54,
      doorW: 4.8,
      doorH: 3.4,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.creamStone,
      glassMat: mats.archedGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });

    // Teagle's signature exterior circular stone wall clock above the South facade (clear of buttresses)
    const clockFace = new THREE.Group();
    clockFace.position.set(11.4, 9.4, 0.28);
    placeMesh(clockFace, new THREE.CylinderGeometry(1.15, 1.22, 0.28, 16), mats.creamStone, 0, 0, 0, false).rotation.x = Math.PI / 2;
    let teagleClockTex = null;
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const g2d = c.getContext('2d');
      if (g2d) {
        g2d.fillStyle = '#f6efe0';
        g2d.beginPath();
        g2d.arc(128, 128, 124, 0, Math.PI * 2);
        g2d.fill();
        g2d.strokeStyle = '#6e5034';
        g2d.lineWidth = 10;
        g2d.beginPath();
        g2d.arc(128, 128, 118, 0, Math.PI * 2);
        g2d.stroke();
        g2d.strokeStyle = '#9c784c';
        g2d.lineWidth = 3;
        g2d.beginPath();
        g2d.arc(128, 128, 102, 0, Math.PI * 2);
        g2d.stroke();
        const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
        g2d.fillStyle = '#1f1c18';
        g2d.strokeStyle = '#1f1c18';
        g2d.textAlign = 'center';
        g2d.textBaseline = 'middle';
        g2d.font = '700 20px Georgia, serif';
        for (let h = 0; h < 12; h++) {
          const ang = (h / 12) * Math.PI * 2 - Math.PI / 2;
          const isMajor = h % 3 === 0;
          g2d.lineWidth = isMajor ? 5 : 3;
          g2d.beginPath();
          g2d.moveTo(128 + Math.cos(ang) * 96, 128 + Math.sin(ang) * 96);
          g2d.lineTo(128 + Math.cos(ang) * (isMajor ? 108 : 105), 128 + Math.sin(ang) * (isMajor ? 108 : 105));
          g2d.stroke();
          g2d.fillText(numerals[h], 128 + Math.cos(ang) * 76, 128 + Math.sin(ang) * 76);
        }
        g2d.fillStyle = '#6e5034';
        g2d.beginPath();
        g2d.arc(128, 128, 8, 0, Math.PI * 2);
        g2d.fill();
      }
      teagleClockTex = new THREE.CanvasTexture(c);
      teagleClockTex.colorSpace = THREE.SRGBColorSpace;
    }
    const teagleClockMat = new THREE.MeshStandardMaterial({
      map: teagleClockTex || undefined,
      color: teagleClockTex ? 0xffffff : 0xf6efe0,
      emissive: new THREE.Color(0xffe2ad),
      emissiveMap: teagleClockTex || undefined,
      emissiveIntensity: 0.18,
      roughness: 0.42,
      metalness: 0.08,
    });
    nightSignMaterials.push({ mat: teagleClockMat, day: 0.18, night: 0.95 });
    placeMesh(clockFace, new THREE.CylinderGeometry(0.92, 0.92, 0.28, 24), mats.bronze, 0, 0, 0.02, false).rotation.x = Math.PI / 2;
    placeMesh(clockFace, new THREE.CircleGeometry(0.9, 24), teagleClockMat, 0, 0, 0.175, false);
    placeMesh(clockFace, new THREE.BoxGeometry(0.08, 0.62, 0.06), mats.jetBlack, 0, 0.22, 0.21, false);
    const minHand = placeMesh(clockFace, new THREE.BoxGeometry(0.07, 0.48, 0.06), mats.jetBlack, 0.18, 0.05, 0.22, false);
    minHand.rotation.z = -1.2;
    teagle.add(clockFace);

    // Arched 2nd-story gymnasium windows flanking the South portico (cleanly outside z=274.8)
    makeWindowGrid(teagle, mats.archedGlass, 3, 1, 15.0, 0, 2.5, 4.2, 0.28, -20.5, 7.6, 0.12, 0, mats.creamStone);
    makeWindowGrid(teagle, mats.archedGlass, 3, 1, 15.0, 0, 2.5, 4.2, 0.28, 22.0, 7.6, 0.12, 0, mats.creamStone);

    // Campus Rd arrival planters, benches & grounded 7-slot bike rack
    addPlanter(teagle, -9.8, getH(tx - 9.8, tz + 6.2) - ty, 6.2, 2.2, 1.6, mats.limestone, mats.soil, mats.foliage);
    addPlanter(teagle, 9.8, getH(tx + 9.8, tz + 6.2) - ty, 6.2, 2.2, 1.6, mats.limestone, mats.soil, mats.foliage);
    const benchLY = getH(tx - 13.5, tz + 10.5) - ty;
    const benchRY = getH(tx + 13.5, tz + 10.5) - ty;
    addBench(teagle, -13.5, benchLY, 10.5, 0, mats.wood, mats.jetBlack);
    addBench(teagle, 13.5, benchRY, 10.5, 0, mats.wood, mats.jetBlack);
    const rackY = getH(tx + 18.5, tz + 9.2) - ty;
    addBikeRack(teagle, 18.5, rackY, 9.2, 0, 7, mats.steel, mats.concrete);

    anchors.teagleHall = new THREE.Vector3(tx, ty, tz + 6);
  }

  // =========================================================================
  // 10. PLANT SCIENCE AG QUAD PORTICO & 1931 TOWER RD GLASS GREENHOUSE RANGE
  //     Plant Science OSM: x=[556.7, 692.9], z=[-57.1, -6.2]
  //     Greenhouse open court: x=[576..626], z=[6..34] (North of Tower Rd z=45.7)
  // =========================================================================
  {
    const psX = 600.6;
    const psZ = -46.3;
    const psY = getH(psX, psZ - 2.0);
    const plantSci = new THREE.Group();
    plantSci.name = 'plantSciencePortico';
    plantSci.position.set(psX, psY, psZ);
    group.add(plantSci);

    // Stripped-Classical limestone entrance surround facing North (-Z) onto Ag Quad (flush on north OSM facade z=-46.3)
    placeScaledBox(plantSci, 13.8, 10.2, 2.6, mats.limestone, 0, 4.9, -1.2, 2.4);
    placeScaledBox(plantSci, 14.6, 0.85, 3.1, mats.creamStone, 0, 10.25, -1.2, 2.4);
    for (const px of [-5.8, -3.4, 3.4, 5.8]) {
      placeMesh(plantSci, new THREE.BoxGeometry(0.85, 9.6, 0.65), mats.creamStone, px, 4.9, -2.55);
    }
    // Brick soldier-course window lintels & projecting limestone sills flanking the Plant Science portico
    for (const wx of [-9.4, 9.4]) {
      for (const wy of [3.4, 7.2]) {
        placeMesh(plantSci, new THREE.BoxGeometry(2.55, 0.34, 0.32), mats.redBrick, wx, wy + 1.15, -1.45, false);
        placeMesh(plantSci, new THREE.BoxGeometry(2.65, 0.16, 0.36), mats.creamStone, wx, wy - 1.12, -1.45, false);
      }
    }
    const psSignMat = registerSign('PLANT SCIENCE', '#E6DFD3', '#231F20', 512, 96, 0.22);
    placeMesh(plantSci, new THREE.BoxGeometry(8.8, 1.05, 0.16), psSignMat, 0, 8.65, -2.6, false);

    addEntranceStoop(plantSci, {
      x: 0,
      y: 0.0,
      z: -2.5,
      rotY: Math.PI,
      width: 9.2,
      steps: 4,
      stepRise: 0.23,
      stepRun: 0.55,
      doorW: 4.4,
      doorH: 3.2,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.creamStone,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addPlanter(plantSci, -7.8, getH(psX - 7.8, psZ - 3.6) - psY + 0.05, -3.6, 2.0, 1.6, mats.limestone, mats.soil, mats.foliage);
    addPlanter(plantSci, 7.8, getH(psX + 7.8, psZ - 3.6) - psY + 0.05, -3.6, 2.0, 1.6, mats.limestone, mats.soil, mats.foliage);
    const psBenchY = getH(psX - 11.5, psZ - 6.5) - psY;
    addBench(plantSci, -11.5, psBenchY, -6.5, Math.PI, mats.wood, mats.jetBlack);
    const psRackY = getH(psX + 12.2, psZ - 6.5) - psY;
    addBikeRack(plantSci, 12.2, psRackY, -6.5, 0, 6, mats.steel, mats.concrete);

    // 1931 Liberty Hyde Bailey Palm House & Tower Rd Glass Greenhouse Range (3 gabled bays)
    const ghRange = new THREE.Group();
    ghRange.name = 'towerRdGlassGreenhouses';
    const ghCenterX = 600.0;
    const ghCenterZ = 18.0;
    const ghBaseY = getH(ghCenterX, ghCenterZ);
    ghRange.position.set(ghCenterX, ghBaseY, ghCenterZ);
    group.add(ghRange);

    const bayXs = [-14.0, 0.0, 14.0];
    const bayW = 11.6;
    const bayD = 24.0;
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-bayW / 2, 0);
    gableShape.lineTo(bayW / 2, 0);
    gableShape.lineTo(0, 3.2);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: bayD, bevelEnabled: false });
    gableGeo.translate(0, 0, -bayD / 2);

    const mullionGeo = new THREE.BoxGeometry(0.14, 3.2, 0.14);
    const ghSlopeLen = Math.hypot(bayW / 2, 3.2) + 0.14;
    const ghSlopeAngle = Math.atan2(3.2, bayW / 2);
    const ghRafterGeo = new THREE.BoxGeometry(ghSlopeLen, 0.14, 0.12);
    const ghPurlinGeo = new THREE.BoxGeometry(0.11, 0.11, bayD + 0.25);
    const ghVentFrameGeo = new THREE.BoxGeometry(1.15, 0.09, bayD - 2.4);
    const ghVentGlassGeo = new THREE.BoxGeometry(0.92, 0.06, bayD - 2.8);
    for (let bi = 0; bi < bayXs.length; bi++) {
      const bx = bayXs[bi];
      const by = getH(ghCenterX + bx, ghCenterZ) - ghBaseY;
      const bay = new THREE.Group();
      bay.position.set(bx, by, 0);
      // Grounded concrete/limestone knee wall (sunk 1.4m for slope)
      placeMesh(bay, new THREE.BoxGeometry(bayW + 0.3, 2.5, bayD + 0.3), mats.limestone, 0, -0.15, 0);
      // Translucent sky-reflective glasshouse walls & pitched gable roof
      placeMesh(bay, new THREE.BoxGeometry(bayW, 3.1, bayD), mats.greenhouseGlass, 0, 2.65, 0, false);
      placeMesh(bay, gableGeo, mats.greenhouseGlass, 0, 4.2, 0, false);
      // Crisp white steel ridge beam, eaves, mid-slope purlins & angled roof glazing rafters
      placeMesh(bay, new THREE.BoxGeometry(0.28, 0.32, bayD + 0.4), mats.crispWhite, 0, 7.45, 0, false);
      placeMesh(bay, new THREE.BoxGeometry(0.2, 0.2, bayD + 0.3), mats.crispWhite, -bayW / 2, 4.2, 0, false);
      placeMesh(bay, new THREE.BoxGeometry(0.2, 0.2, bayD + 0.3), mats.crispWhite, bayW / 2, 4.2, 0, false);
      for (const side of [-1, 1]) {
        const purlin = placeMesh(bay, ghPurlinGeo, mats.crispWhite, side * (bayW / 4), 5.82, 0, false);
        purlin.rotation.z = -side * ghSlopeAngle;
      }
      for (let mz = -10; mz <= 10; mz += 4) {
        placeMesh(bay, mullionGeo, mats.crispWhite, -bayW / 2 - 0.04, 2.65, mz, false);
        placeMesh(bay, mullionGeo, mats.crispWhite, bayW / 2 + 0.04, 2.65, mz, false);
        for (const side of [-1, 1]) {
          const rafter = placeMesh(bay, ghRafterGeo, mats.crispWhite, side * (bayW / 4), 5.84, mz, false);
          rafter.rotation.z = -side * ghSlopeAngle;
        }
      }
      // Raised angled ridge-vent louver sashes, vent operator arms & continuous eave gutter lines with downspouts
      for (const side of [-1, 1]) {
        const vf = placeMesh(bay, ghVentFrameGeo, mats.crispWhite, side * 0.65, 7.62, 0, false);
        vf.rotation.z = -side * 0.38;
        const vg = placeMesh(bay, ghVentGlassGeo, mats.greenhouseGlass, side * 0.65, 7.67, 0, false);
        vg.rotation.z = -side * 0.38;
        // Continuous zinc eave gutter & corner downspouts
        placeMesh(bay, new THREE.BoxGeometry(0.22, 0.18, bayD + 0.45), mats.zinc, side * (bayW / 2 + 0.16), 4.12, 0, false);
        placeMesh(bay, new THREE.CylinderGeometry(0.06, 0.06, 3.9, 6), mats.zinc, side * (bayW / 2 + 0.2), 2.15, bayD / 2 - 0.3, false);
        placeMesh(bay, new THREE.CylinderGeometry(0.06, 0.06, 3.9, 6), mats.zinc, side * (bayW / 2 + 0.2), 2.15, -bayD / 2 + 0.3, false);
      }
      // Mullioned glass end-gable facing Tower Rd (+Z) with central double glasshouse doors
      const endZ = bayD / 2 + 0.06;
      placeMesh(bay, new THREE.BoxGeometry(bayW + 0.16, 0.16, 0.14), mats.crispWhite, 0, 4.2, endZ, false);
      for (const ex of [-4.0, -2.0, 2.0, 4.0]) {
        const gableH = 3.2 * (1 - Math.abs(ex) / (bayW / 2));
        placeMesh(bay, new THREE.BoxGeometry(0.12, 3.1 + gableH, 0.12), mats.crispWhite, ex, 1.1 + (3.1 + gableH) * 0.5, endZ, false);
      }
      placeMesh(bay, new THREE.BoxGeometry(0.14, 3.2, 0.14), mats.crispWhite, 0, 5.8, endZ, false);
      // Central double glasshouse doors on Tower Rd end-gable
      placeMesh(bay, new THREE.BoxGeometry(2.45, 2.75, 0.18), mats.crispWhite, 0, 2.45, endZ + 0.04, false);
      placeMesh(bay, new THREE.BoxGeometry(1.02, 2.45, 0.1), mats.mullionGlass, -0.56, 2.45, endZ + 0.11, false);
      placeMesh(bay, new THREE.BoxGeometry(1.02, 2.45, 0.1), mats.mullionGlass, 0.56, 2.45, endZ + 0.11, false);
      // Interior lush botanical plant beds & dusk/night warm botanical grow-light strips (0 PointLights)
      placeMesh(bay, new THREE.BoxGeometry(3.2, 1.35, bayD - 4.0), mats.foliage, -2.8, 1.9, 0, false);
      placeMesh(bay, new THREE.BoxGeometry(3.2, 1.55, bayD - 4.0), mats.foliage, 2.8, 2.0, 0, false);
      placeMesh(bay, new THREE.BoxGeometry(0.24, 0.1, bayD - 5.0), mats.warmLamp, -2.8, 4.35, 0, false);
      placeMesh(bay, new THREE.BoxGeometry(0.24, 0.1, bayD - 5.0), mats.warmLamp, 2.8, 4.35, 0, false);
      for (const hz of [-6.0, 0, 6.0]) {
        placeMesh(bay, new THREE.SphereGeometry(1.85, 8, 6), sconceHaloMat, 0, 3.8, hz, false);
      }
      ghRange.add(bay);
    }
    // Cross-connecting headhouse corridor linking all 3 greenhouse bays on the North side
    placeMesh(ghRange, new THREE.BoxGeometry(42.0, 3.8, 4.2), mats.limestone, 0, 1.7, -13.5);
    placeMesh(ghRange, new THREE.BoxGeometry(42.4, 0.45, 4.6), mats.slateRoof, 0, 3.8, -13.5);
    // Low limestone Minns Garden / Greenhouse border wall & plaque facing Tower Rd (+Z)
    const wallY = getH(ghCenterX, ghCenterZ + 17.0) - ghBaseY;
    placeMesh(ghRange, new THREE.BoxGeometry(44.0, 1.6, 0.75), mats.limestone, 0, wallY + 0.1, 17.0);
    placeMesh(ghRange, new THREE.BoxGeometry(44.4, 0.2, 0.95), mats.creamStone, 0, wallY + 0.95, 17.0);
    const ghSignMat = registerSign('PLANT SCIENCE GREENHOUSES', '#111111', '#FFFFFF', 640, 96, 0.25);
    placeMesh(ghRange, new THREE.BoxGeometry(7.2, 0.9, 0.16), ghSignMat, 0, wallY + 0.45, 17.46, false);

    anchors.plantScienceGreenhouses = new THREE.Vector3(ghCenterX, ghBaseY, ghCenterZ);

    // Plant Science Rooftop Botanical Headhouse Monitors & Central Lab Exhaust Screen (strictly inside OSM polygon at roofBase=42.60m)
    let psMaxH = -Infinity;
    for (const [rx, rz] of [
      [556.80, -6.18], [569.78, -6.21], [631.16, -6.43], [654.56, -7.50],
      [692.90, -7.57], [692.86, -30.02], [692.84, -39.80], [675.29, -57.11],
      [630.37, -46.33], [570.79, -46.23], [556.73, -48.95],
    ]) {
      psMaxH = Math.max(psMaxH, getH(rx, rz));
    }
    const psRoofY = psMaxH + 14.6 + 0.76; // world 42.60m
    const psRoofG = new THREE.Group();
    psRoofG.name = 'plantScienceRooftopMonitors';
    psRoofG.position.set(625.0, psRoofY, -38.2);
    group.add(psRoofG);

    // Glazed gabled rooftop botanical greenhouse monitors seated strictly inside Plant Science's OSM roof polygon
    const monW = 8.4;
    const monWallH = 1.65;
    const monPeakH = 1.65;
    const monGable = new THREE.Shape();
    monGable.moveTo(-monW / 2, 0);
    monGable.lineTo(monW / 2, 0);
    monGable.lineTo(0, monPeakH);
    monGable.closePath();
    const monSlopeLen = Math.hypot(monW / 2, monPeakH) + 0.1;
    const monSlopeAng = Math.atan2(monPeakH, monW / 2);
    const monRafterGeo = new THREE.BoxGeometry(0.12, 0.14, monSlopeLen);

    for (const spec of [
      { lx: 591.0 - 625.0, lz: -38.2 - (-38.2), len: 22.0 }, // West monitor at world (591.0, -38.2), 22m x 8.4m
      { lx: 670.0 - 625.0, lz: -34.0 - (-38.2), len: 18.0 }, // East monitor at world (670.0, -34.0), 18m x 8.4m
    ]) {
      const monL = spec.len;
      const monGableGeo = new THREE.ExtrudeGeometry(monGable, { depth: monL, bevelEnabled: false });
      monGableGeo.translate(0, 0, -monL / 2);
      monGableGeo.rotateY(Math.PI / 2);
      const mon = new THREE.Group();
      mon.position.set(spec.lx, 0, spec.lz);
      placeMesh(mon, new THREE.BoxGeometry(monL + 0.4, 0.48, monW + 0.4), mats.limestone, 0, 0.24, 0);
      placeMesh(mon, new THREE.BoxGeometry(monL, monWallH, monW), mats.greenhouseGlass, 0, 0.48 + monWallH * 0.5, 0, false);
      placeMesh(mon, monGableGeo, mats.greenhouseGlass, 0, 0.48 + monWallH, 0, false);
      placeMesh(mon, new THREE.BoxGeometry(monL + 0.3, 0.22, 0.24), mats.crispWhite, 0, 0.48 + monWallH + monPeakH + 0.04, 0, false);
      // Warm dusk interior botanical grow-light strips (0 PointLights)
      placeMesh(mon, new THREE.BoxGeometry(monL - 2.4, 0.1, 0.28), mats.warmLamp, 0, 0.48 + monWallH + 0.35, -1.8, false);
      placeMesh(mon, new THREE.BoxGeometry(monL - 2.4, 0.1, 0.28), mats.warmLamp, 0, 0.48 + monWallH + 0.35, 1.8, false);
      const rHalf = Math.floor((monL * 0.5 - 1.5) / 3.0) * 3.0;
      for (let rx = -rHalf; rx <= rHalf + 0.01; rx += 3.0) {
        placeMesh(mon, new THREE.BoxGeometry(0.12, monWallH, 0.12), mats.crispWhite, rx, 0.48 + monWallH * 0.5, -monW / 2 - 0.03, false);
        placeMesh(mon, new THREE.BoxGeometry(0.12, monWallH, 0.12), mats.crispWhite, rx, 0.48 + monWallH * 0.5, monW / 2 + 0.03, false);
        for (const side of [-1, 1]) {
          const rf = placeMesh(mon, monRafterGeo, mats.crispWhite, rx, 0.48 + monWallH + monPeakH * 0.5, side * (monW / 4), false);
          rf.rotation.x = side * monSlopeAng;
        }
      }
      psRoofG.add(mon);
    }

    // Central screened white-metal lab fume-hood exhaust penthouse at world (625.0, -38.2), 16m x 8.8m
    placeMesh(psRoofG, new THREE.BoxGeometry(14.0, 2.8, 7.6), mats.darkConcrete, 0, 1.4, 0);
    for (let sy = 0.55; sy <= 2.95; sy += 0.48) {
      placeMesh(psRoofG, new THREE.BoxGeometry(16.0, 0.16, 0.14), mats.crispWhite, 0, sy, 4.4, false);
      placeMesh(psRoofG, new THREE.BoxGeometry(16.0, 0.16, 0.14), mats.crispWhite, 0, sy, -4.4, false);
      placeMesh(psRoofG, new THREE.BoxGeometry(0.14, 0.16, 8.8), mats.crispWhite, -8.0, sy, 0, false);
      placeMesh(psRoofG, new THREE.BoxGeometry(0.14, 0.16, 8.8), mats.crispWhite, 8.0, sy, 0, false);
    }
    placeMesh(psRoofG, new THREE.BoxGeometry(16.3, 0.22, 9.1), mats.barrelMetal, 0, 3.22, 0, false);
    for (const sx of [-4.4, 0, 4.4]) {
      placeMesh(psRoofG, new THREE.CylinderGeometry(0.46, 0.54, 3.6, 10), mats.barrelMetal, sx, 4.6, 0);
    }
  }

  // =========================================================================
  // 11. AG QUAD NORTH RIM — WARREN HALL (1933 BEAUX-ARTS) & CALDWELL HALL (1913)
  //     Warren OSM recess: x=[599.5, 622.6], z=-124.8 (facing South +Z onto Ag Quad)
  //     Caldwell OSM South face: x=[498.0, 541.8], z=-129.4 (facing South +Z)
  // =========================================================================
  {
    // Warren Hall coupled-column Beaux-Arts central limestone entry pavilion
    const wx = 611.0;
    const wz = -124.6;
    const wy = getH(wx, wz + 3.0);
    const warren = new THREE.Group();
    warren.name = 'warrenHallPortico';
    warren.position.set(wx, wy, wz);
    group.add(warren);

    placeMesh(warren, new THREE.BoxGeometry(15.6, 2.4, 4.4), mats.limestone, 0, -0.1, 1.9);
    // Chamfered granite border framing the terrace (top 0.018 above the paving)
    for (const side of [-1, 1]) {
      placeMesh(warren, makeChamferCapGeo(0.4, 0.2, 4.5, 0.03), mats.graniteStep, side * 7.66, 1.018, 1.95);
    }
    placeMesh(warren, makeChamferCapGeo(14.92, 0.2, 0.3, 0.03), mats.graniteStep, 0, 1.018, 4.05);
    // Signature coupled (paired) Ionic columns on left & right of central bay
    for (const cx of [-6.0, -4.4, 4.4, 6.0]) {
      placeMesh(warren, new THREE.BoxGeometry(1.15, 0.55, 1.15), mats.creamStone, cx, 1.35, 3.5);
      placeMesh(warren, new THREE.CylinderGeometry(0.4, 0.46, 8.2, 10), mats.creamStone, cx, 5.7, 3.5);
      placeMesh(warren, new THREE.BoxGeometry(1.2, 0.45, 1.2), mats.creamStone, cx, 9.95, 3.5);
    }
    placeMesh(warren, new THREE.BoxGeometry(16.0, 1.5, 4.8), mats.creamStone, 0, 10.9, 2.0);
    placeMesh(warren, new THREE.BoxGeometry(16.4, 0.4, 5.1), mats.limestone, 0, 11.8, 2.0);
    const warrenSignMat = registerSign('WARREN HALL', '#E6DFD3', '#231F20', 512, 96, 0.22);
    placeMesh(warren, new THREE.BoxGeometry(8.0, 0.95, 0.16), warrenSignMat, 0, 10.9, 4.46, false);

    addEntranceStoop(warren, {
      x: 0,
      y: 0.0,
      z: 3.9,
      rotY: 0,
      width: 11.4,
      steps: 4,
      stepRise: 0.24,
      stepRun: 0.56,
      doorW: 4.8,
      doorH: 3.3,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.creamStone,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addPlanter(warren, -8.4, 0.05, 5.4, 2.0, 1.6, mats.limestone, mats.soil, mats.foliage);
    addPlanter(warren, 8.4, 0.05, 5.4, 2.0, 1.6, mats.limestone, mats.soil, mats.foliage);
    addBench(warren, -9.2, getH(wx - 9.2, wz + 9.2) - wy, 9.2, 0, mats.wood, mats.jetBlack);

    // Beaux-Arts flanking-wing pediments & pilasters snapped flush onto Warren Hall's real asymmetric OSM south wings
    const wingPedShape = new THREE.Shape();
    wingPedShape.moveTo(-6.6, 0);
    wingPedShape.lineTo(6.6, 0);
    wingPedShape.lineTo(0, 2.15);
    wingPedShape.closePath();
    const wingPedGeo = new THREE.ExtrudeGeometry(wingPedShape, { depth: 0.7, bevelEnabled: false });
    for (const wing of [
      { wingX: -51.3, wingZ: 3.7 },  // West wing: world (559.7, -120.9), flush on (552.2,-120.9)->(567.2,-120.9)
      { wingX: 52.0, wingZ: 18.4 },  // East wing: world (663.0, -106.2), flush on (653.9,-106.2)->(672.0,-106.2)
    ]) {
      const { wingX, wingZ } = wing;
      const wingGndY = getH(wx + wingX, wz + wingZ) - wy;
      placeMesh(warren, new THREE.BoxGeometry(13.6, 2.2, 1.6), mats.limestone, wingX, wingGndY - 0.15, wingZ);
      for (const px of [-5.2, -1.8, 1.8, 5.2]) {
        placeMesh(warren, new THREE.BoxGeometry(0.75, 10.6, 0.55), mats.creamStone, wingX + px, wingGndY + 6.1, wingZ + 0.15);
      }
      placeMesh(warren, new THREE.BoxGeometry(13.8, 0.95, 1.35), mats.creamStone, wingX, wingGndY + 11.75, wingZ + 0.1);
      placeMesh(warren, wingPedGeo, mats.limestone, wingX, wingGndY + 12.22, wingZ - 0.22);
      placeMesh(warren, new THREE.BoxGeometry(14.0, 0.25, 1.5), mats.limestone, wingX, wingGndY + 12.2, wingZ + 0.15);
    }

    // Articulated Beaux-Arts Indiana-limestone courtyard balustrades with instanced balusters,
    // recessed-panel stone piers, overhanging chamfered creamStone coping & stepped pyramidal pier caps
    {
      const warrenBalMats = [];
      const wDummy = new THREE.Object3D();
      const addWarrenPier = (px, pz, gndY, size = 0.92, withPyramid = true) => {
        placeMesh(warren, new THREE.BoxGeometry(size + 0.12, 0.72, size + 0.12), mats.limestone, px, gndY - 0.04, pz);
        placeMesh(warren, new THREE.BoxGeometry(size - 0.08, 0.92, size - 0.08), mats.limestone, px, gndY + 0.74, pz);
        placeMesh(warren, new THREE.BoxGeometry(size, 0.80, 0.18), mats.creamStone, px, gndY + 0.74, pz - (size * 0.5 - 0.09));
        placeMesh(warren, new THREE.BoxGeometry(size, 0.80, 0.18), mats.creamStone, px, gndY + 0.74, pz + (size * 0.5 - 0.09));
        placeMesh(warren, new THREE.BoxGeometry(0.18, 0.80, size), mats.creamStone, px - (size * 0.5 - 0.09), gndY + 0.74, pz);
        placeMesh(warren, new THREE.BoxGeometry(0.18, 0.80, size), mats.creamStone, px + (size * 0.5 - 0.09), gndY + 0.74, pz);
        placeMesh(warren, new THREE.BoxGeometry(size + 0.18, 0.12, size + 0.18), mats.creamStone, px, gndY + 1.24, pz);
        if (withPyramid) {
          placeMesh(warren, new THREE.BoxGeometry(size * 0.96, 0.09, size * 0.96), mats.creamStone, px, gndY + 1.345, pz);
          placeMesh(warren, new THREE.BoxGeometry(size * 0.70, 0.09, size * 0.70), mats.limestone, px, gndY + 1.435, pz);
          placeMesh(warren, new THREE.BoxGeometry(size * 0.42, 0.08, size * 0.42), mats.creamStone, px, gndY + 1.52, pz);
        }
      };
      for (const side of [-1, 1]) {
        const bx = side * 23.5;
        // Side balustrade segments along z = 4.5..17.5 with intermediate pier at z = 11.2
        addWarrenPier(bx, 11.2, getH(wx + bx, wz + 11.2) - wy, 0.78, false);
        for (let bz = 6.0; bz <= 16.5; bz += 3.0) {
          const bGnd = getH(wx + bx, wz + bz) - wy;
          placeMesh(warren, new THREE.BoxGeometry(0.64, 0.76, 3.06), mats.limestone, bx, bGnd - 0.06, bz);
          placeMesh(warren, new THREE.BoxGeometry(0.48, 0.10, 3.04), mats.creamStone, bx, bGnd + 0.34, bz);
          placeMesh(warren, new THREE.BoxGeometry(0.54, 0.07, 3.06), mats.limestone, bx, bGnd + 0.90, bz);
          placeMesh(warren, new THREE.BoxGeometry(0.74, 0.12, 3.12), mats.creamStone, bx, bGnd + 0.98, bz);
          for (let oz = -1.12; oz <= 1.13; oz += 0.45) {
            const zPos = bz + oz;
            if (Math.abs(zPos - 11.2) < 0.48) continue;
            wDummy.position.set(bx, bGnd + 0.38, zPos);
            wDummy.rotation.set(0, 0, 0);
            wDummy.scale.set(1, 0.52, 1);
            wDummy.updateMatrix();
            warrenBalMats.push(wDummy.matrix.clone());
          }
        }
        // Corner pier + front return balustrade leaving central entry lawn wide open (|x| < 11)
        const cGnd = getH(wx + bx, wz + 18.0) - wy;
        addWarrenPier(bx, 18.0, cGnd, 0.96, true);
        addWarrenPier(side * 17.25, 18.0, getH(wx + side * 17.25, wz + 18.0) - wy, 0.78, false);
        for (let rx = 12.5; rx <= 22.0; rx += 3.15) {
          const rGnd = getH(wx + side * rx, wz + 18.0) - wy;
          placeMesh(warren, new THREE.BoxGeometry(3.20, 0.76, 0.64), mats.limestone, side * rx, rGnd - 0.06, 18.0);
          placeMesh(warren, new THREE.BoxGeometry(3.18, 0.10, 0.48), mats.creamStone, side * rx, rGnd + 0.34, 18.0);
          placeMesh(warren, new THREE.BoxGeometry(3.20, 0.07, 0.54), mats.limestone, side * rx, rGnd + 0.90, 18.0);
          placeMesh(warren, new THREE.BoxGeometry(3.26, 0.12, 0.74), mats.creamStone, side * rx, rGnd + 0.98, 18.0);
          for (let ox = -1.12; ox <= 1.13; ox += 0.45) {
            const xPos = rx + ox;
            if (Math.abs(xPos - 17.25) < 0.48 || xPos < 11.55 || xPos > 22.95) continue;
            wDummy.position.set(side * xPos, rGnd + 0.38, 18.0);
            wDummy.rotation.set(0, 0, 0);
            wDummy.scale.set(1, 0.52, 1);
            wDummy.updateMatrix();
            warrenBalMats.push(wDummy.matrix.clone());
          }
        }
        const endGnd = getH(wx + side * 11.0, wz + 18.0) - wy;
        addWarrenPier(side * 11.0, 18.0, endGnd, 0.96, true);
      }
      if (warrenBalMats.length > 0) {
        const wBalInst = new THREE.InstancedMesh(AG_BALUSTER_GEO, mats.limestone, warrenBalMats.length);
        warrenBalMats.forEach((m, idx) => wBalInst.setMatrixAt(idx, m));
        wBalInst.instanceMatrix.needsUpdate = true;
        wBalInst.castShadow = true;
        wBalInst.receiveShadow = true;
        warren.add(wBalInst);
      }
    }
    addBikeRack(warren, 9.5, getH(wx + 9.5, wz + 9.2) - wy, 9.2, 0, 6, mats.steel, mats.concrete);
    anchors.warrenHall = new THREE.Vector3(wx, wy, wz + 5);

    // Caldwell Hall 1913 Colonial Revival South Entrance Portico
    const cx = 520.0;
    const cz = -129.3;
    const cy = getH(cx, cz + 2.5);
    const caldwell = new THREE.Group();
    caldwell.name = 'caldwellHallPortico';
    caldwell.position.set(cx, cy, cz);
    group.add(caldwell);

    placeMesh(caldwell, new THREE.BoxGeometry(9.6, 2.0, 3.6), mats.limestone, 0, -0.1, 1.5);
    for (const px of [-3.4, -2.2, 2.2, 3.4]) {
      placeMesh(caldwell, new THREE.CylinderGeometry(0.3, 0.35, 5.6, 10), mats.crispWhite, px, 3.6, 2.7);
    }
    placeMesh(caldwell, new THREE.BoxGeometry(10.0, 0.95, 3.8), mats.crispWhite, 0, 6.75, 1.6);
    const caldPed = new THREE.Shape();
    caldPed.moveTo(-5.0, 0);
    caldPed.lineTo(5.0, 0);
    caldPed.lineTo(0, 1.8);
    caldPed.closePath();
    placeMesh(caldwell, new THREE.ExtrudeGeometry(caldPed, { depth: 3.6, bevelEnabled: false }), mats.crispWhite, 0, 7.2, -0.2);
    const caldwellSignMat = registerSign('CALDWELL HALL', '#FFFFFF', '#231F20', 512, 96, 0.22);
    placeMesh(caldwell, new THREE.BoxGeometry(6.6, 0.72, 0.16), caldwellSignMat, 0, 6.75, 3.56, false);

    addEntranceStoop(caldwell, {
      x: 0,
      y: 0.0,
      z: 3.1,
      rotY: 0,
      width: 7.4,
      steps: 3,
      stepRise: 0.24,
      stepRun: 0.55,
      doorW: 3.4,
      doorH: 2.9,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.crispWhite,
      glassMat: mats.archedGlass,
      lampMat: mats.warmLamp,
    });
    addPlanter(caldwell, -5.6, 0.05, 4.2, 1.8, 1.4, mats.limestone, mats.soil, mats.foliage);
    addPlanter(caldwell, 5.6, 0.05, 4.2, 1.8, 1.4, mats.limestone, mats.soil, mats.foliage);
    addBench(caldwell, -7.8, getH(cx - 7.8, cz + 7.2) - cy, 7.2, 0, mats.wood, mats.jetBlack);
    anchors.caldwellHall = new THREE.Vector3(cx, cy, cz + 4);
  }

  // =========================================================================
  // 12. WEILL HALL (RICHARD MEIER, 2008) — White Porcelain-Enamel North Entry
  //     Canopy & NW Courtyard Louvered Brise-Soleil Pergola / Synapsis Café
  //     OSM: x=[554.2, 619.2], z=[69.8, 196.5]; open NW court at (572, 92)
  // =========================================================================
  {
    // West Courtyard cantilevered white porcelain-enamel entrance canopy (clear of Tower Rd streetscape greenhouse)
    const wnx = 589.65;
    const wnz = 92.0;
    const wny = getH(wnx - 2.5, wnz);
    const weillNorth = new THREE.Group();
    weillNorth.name = 'weillHallWestEntry';
    weillNorth.position.set(wnx, wny, wnz);
    weillNorth.rotation.y = Math.PI / 2;
    group.add(weillNorth);

    placeMesh(weillNorth, new THREE.BoxGeometry(16.0, 0.55, 5.0), mats.meierWhite, 0, 5.2, -2.3);
    // Crisp white Meier louver fins across canopy
    for (let lx = -6.8; lx <= 6.8; lx += 1.7) {
      placeMesh(weillNorth, new THREE.BoxGeometry(0.16, 0.42, 4.4), mats.meierWhite, lx, 5.55, -2.3, false);
    }
    for (const cx of [-6.8, 6.8]) {
      placeMesh(weillNorth, new THREE.CylinderGeometry(0.24, 0.24, 5.2, 12), mats.meierWhite, cx, 2.6, -4.3);
    }
    const weillSignMat = registerSign('WEILL HALL · LIFE SCIENCES', '#F4F7FA', '#182028', 640, 96, 0.25);
    placeMesh(weillNorth, new THREE.BoxGeometry(9.6, 0.85, 0.16), weillSignMat, 0, 5.2, -4.86, false);

    addEntranceStoop(weillNorth, {
      x: 0,
      y: 0.0,
      z: -0.5,
      rotY: Math.PI,
      width: 10.6,
      steps: 3,
      stepRise: 0.22,
      stepRun: 0.58,
      doorW: 5.4,
      doorH: 3.3,
      stepMat: mats.graniteStep,
      railMat: mats.steel,
      frameMat: mats.meierWhite,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addBikeRack(weillNorth, -11.2, getH(wnx - 4.5, wnz + 11.2) - wny, -4.5, 0, 7, mats.steel, mats.concrete);

    // NW Courtyard Richard Meier white louvered pergola & Synapsis Café terrace
    const wcx = 572.0;
    const wcz = 92.0;
    const wcy = getH(wcx, wcz);
    const weillCourt = new THREE.Group();
    weillCourt.name = 'weillHallMeierPergola';
    weillCourt.position.set(wcx, wcy, wcz);
    group.add(weillCourt);

    // Crisp rectilinear concrete terrace pad (sunk 1.5m)
    placeMesh(weillCourt, new THREE.BoxGeometry(24.0, 2.0, 26.0), mats.concrete, 0, -0.85, 0);
    // White Meier perimeter beams + cylindrical columns + brise-soleil louvers
    for (const [px, pz] of [[-9.5, -10.5], [9.5, -10.5], [-9.5, 0], [9.5, 0], [-9.5, 10.5], [9.5, 10.5]]) {
      placeMesh(weillCourt, new THREE.CylinderGeometry(0.24, 0.24, 5.4, 10), mats.meierWhite, px, 2.8, pz);
    }
    placeMesh(weillCourt, new THREE.BoxGeometry(20.4, 0.5, 0.5), mats.meierWhite, 0, 5.55, -10.5);
    placeMesh(weillCourt, new THREE.BoxGeometry(20.4, 0.5, 0.5), mats.meierWhite, 0, 5.55, 10.5);
    placeMesh(weillCourt, new THREE.BoxGeometry(0.5, 0.5, 21.8), mats.meierWhite, -9.5, 5.55, 0);
    placeMesh(weillCourt, new THREE.BoxGeometry(0.5, 0.5, 21.8), mats.meierWhite, 9.5, 5.55, 0);
    for (let lz = -9.0; lz <= 9.0; lz += 2.25) {
      placeMesh(weillCourt, new THREE.BoxGeometry(19.2, 0.34, 0.16), mats.meierWhite, 0, 5.65, lz, false);
    }
    // White rectilinear planters & Synapsis Café outdoor seating
    addPlanter(weillCourt, -9.8, 0.15, -11.8, 4.2, 1.5, mats.meierWhite, mats.soil, mats.foliage);
    addPlanter(weillCourt, 9.8, 0.15, -11.8, 4.2, 1.5, mats.meierWhite, mats.soil, mats.foliage);
    for (const [bx, bz] of [[-4.5, -4.5], [4.5, -4.5], [-4.5, 4.5], [4.5, 4.5]]) {
      placeMesh(weillCourt, new THREE.CylinderGeometry(0.07, 0.12, 0.85, 8), mats.steel, bx, 0.55, bz, false);
      placeMesh(weillCourt, new THREE.CylinderGeometry(0.9, 0.9, 0.08, 12), mats.meierWhite, bx, 1.0, bz);
    }
    addBench(weillCourt, 0, 0.15, -8.0, 0, mats.wood, mats.steel);
    addBench(weillCourt, 0, 0.15, 8.0, Math.PI, mats.wood, mats.steel);

    anchors.weillHall = new THREE.Vector3(wnx, wny, wnz - 4);
  }

  // =========================================================================
  // 13. BIOTECHNOLOGY BUILDING (SOUTH ENTRY) & PHYSICAL SCIENCES BUILDING
  //     (WEST FEENEY WAY GLASS/ZINC ATRIUM VESTIBULE)
  // =========================================================================
  {
    // Biotechnology Building (Davis, Brody 1986) South Biology Quad Entrance at (510.0, 202.35)
    const bx = 510.0;
    const bz = 202.35;
    const by = getH(bx, bz + 2.5);
    const biotech = new THREE.Group();
    biotech.name = 'biotechnologySouthEntry';
    biotech.position.set(bx, by, bz);
    group.add(biotech);

    // Signature green-tinted glass canopy + limestone & red-brick framed piers
    placeMesh(biotech, new THREE.BoxGeometry(13.6, 0.55, 4.6), mats.limestone, 0, 4.85, 2.2);
    placeMesh(biotech, new THREE.BoxGeometry(12.6, 0.2, 3.8), mats.biotechGreenGlass, 0, 5.18, 2.2, false);
    for (const px of [-6.0, 6.0]) {
      placeMesh(biotech, new THREE.BoxGeometry(1.1, 4.9, 1.1), mats.redBrick, px, 2.45, 3.9);
    }
    const bioSignMat = registerSign('BIOTECHNOLOGY BUILDING', '#1E3431', '#FFFFFF', 640, 96, 0.25);
    placeMesh(biotech, new THREE.BoxGeometry(9.2, 0.9, 0.16), bioSignMat, 0, 4.85, 4.56, false);

    addEntranceStoop(biotech, {
      x: 0,
      y: 0.0,
      z: 0.6,
      rotY: 0,
      width: 8.6,
      steps: 3,
      stepRise: 0.22,
      stepRun: 0.56,
      doorW: 4.4,
      doorH: 3.1,
      stepMat: mats.graniteStep,
      railMat: mats.steel,
      frameMat: mats.limestone,
      glassMat: mats.biotechGreenGlass,
      lampMat: mats.warmLamp,
    });
    addPlanter(biotech, -7.8, 0.05, 4.6, 2.0, 1.6, mats.limestone, mats.soil, mats.foliage);
    addPlanter(biotech, 7.8, 0.05, 4.6, 2.0, 1.6, mats.limestone, mats.soil, mats.foliage);
    addBikeRack(biotech, -10.8, getH(bx - 10.8, bz + 6.5) - by, 6.5, 0, 6, mats.steel, mats.concrete);
    anchors.biotechnology = new THREE.Vector3(bx, by, bz + 4);

    // Physical Sciences Building (Koetter, Kim 2010) West Feeney Way Glass/Zinc Atrium Entry at (203.7, -209.5)
    const px = 203.7;
    const pz = -209.5;
    const py = getH(px - 2.5, pz);
    const psb = new THREE.Group();
    psb.name = 'physicalSciencesWestEntry';
    psb.position.set(px, py, pz);
    group.add(psb);

    // Sleek zinc-and-glass cantilevered atrium vestibule projecting West (-X)
    placeMesh(psb, new THREE.BoxGeometry(5.0, 0.55, 14.4), mats.zinc, -2.4, 5.1, 0);
    placeMesh(psb, new THREE.BoxGeometry(4.2, 0.22, 13.4), mats.mullionGlass, -2.4, 5.45, 0, false);
    for (const fz of [-6.4, -2.2, 2.2, 6.4]) {
      placeMesh(psb, new THREE.BoxGeometry(0.32, 5.1, 0.28), mats.zinc, -4.55, 2.55, fz);
    }
    const psbSignMat = registerSign('PHYSICAL SCIENCES BUILDING', '#2B3138', '#FFFFFF', 640, 96, 0.28);
    placeMesh(psb, new THREE.BoxGeometry(0.16, 0.9, 10.4), psbSignMat, -4.96, 5.1, 0, false);

    addEntranceStoop(psb, {
      x: -0.5,
      y: 0.0,
      z: 0,
      rotY: -Math.PI / 2,
      width: 9.6,
      steps: 3,
      stepRise: 0.22,
      stepRun: 0.56,
      doorW: 4.8,
      doorH: 3.2,
      stepMat: mats.graniteStep,
      railMat: mats.steel,
      frameMat: mats.zinc,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addBench(psb, -7.2, getH(px - 7.2, pz - 6.8) - py, -6.8, Math.PI / 2, mats.wood, mats.steel);
    addBikeRack(psb, -7.4, getH(px - 7.4, pz + 6.8) - py, 6.8, Math.PI / 2, 6, mats.steel, mats.concrete);
    anchors.physicalSciences = new THREE.Vector3(px - 4, py, pz);
  }

  // =========================================================================
  // 14. BARTELS HALL & RAMIN ROOM (GWATHMEY SIEGEL, 1990) — Campus Rd South
  //     Entry Arcade, Standing-Seam Barrel Canopy & Arena Plaza
  //     OSM: x=[619.9, 746.3], z=[210.8, 288.7], Campus Rd at z~305
  // =========================================================================
  {
    const bhx = 683.0;
    const bhz = 288.65;
    const bhy = getH(bhx, bhz + 3.0);
    const bartels = new THREE.Group();
    bartels.name = 'bartelsHallCampusRdEntry';
    bartels.position.set(bhx, bhy, bhz);
    group.add(bartels);

    // Precast concrete & red-brick Postmodern entry portal piers
    for (const px of [-9.4, -4.2, 4.2, 9.4]) {
      placeMesh(bartels, new THREE.BoxGeometry(1.5, 6.4, 2.2), mats.redBrick, px, 3.0, 2.6);
      placeMesh(bartels, new THREE.BoxGeometry(1.75, 0.55, 2.45), mats.creamStone, px, 6.35, 2.6);
    }
    // Signature standing-seam metal barrel-vaulted entry canopy arching upward (+Y)
    const canopyGeo = new THREE.CylinderGeometry(3.2, 3.2, 20.0, 14, 1, false, -Math.PI / 2, Math.PI);
    canopyGeo.rotateZ(Math.PI / 2);
    placeMesh(bartels, canopyGeo, mats.barrelMetal, 0, 6.75, 2.8);
    placeMesh(bartels, new THREE.BoxGeometry(20.6, 0.65, 6.5), mats.creamStone, 0, 6.45, 2.8);
    placeMesh(bartels, new THREE.BoxGeometry(20.8, 0.35, 6.7), mats.carnelian, 0, 6.0, 2.8);

    // "BARTELS HALL · NEWMAN ARENA · RAMIN ROOM" Carnelian & White banner clearly mounted on front fascia
    const bartelsSignMat = registerSign('BARTELS HALL · NEWMAN ARENA · RAMIN ROOM', '#B31B1B', '#FFFFFF', 1024, 112, 0.38);
    placeMesh(bartels, new THREE.BoxGeometry(17.4, 1.35, 0.2), bartelsSignMat, 0, 7.15, 6.22, false);

    addEntranceStoop(bartels, {
      x: 0,
      y: 0.0,
      z: 3.6,
      rotY: 0,
      width: 14.0,
      steps: 4,
      stepRise: 0.23,
      stepRun: 0.56,
      doorW: 5.8,
      doorH: 3.4,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.darkConcrete,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addPlanter(bartels, -11.4, 0.05, 5.6, 2.4, 1.8, mats.limestone, mats.soil, mats.foliage);
    addPlanter(bartels, 11.4, 0.05, 5.6, 2.4, 1.8, mats.limestone, mats.soil, mats.foliage);
    addBench(bartels, -13.5, getH(bhx - 13.5, bhz + 9.2) - bhy, 9.2, 0, mats.wood, mats.jetBlack);
    addBench(bartels, 13.5, getH(bhx + 13.5, bhz + 9.2) - bhy, 9.2, 0, mats.wood, mats.jetBlack);
    addBikeRack(bartels, -18.5, getH(bhx - 18.5, bhz + 8.6) - bhy, 8.6, 0, 8, mats.steel, mats.concrete);
    anchors.bartelsHall = new THREE.Vector3(bhx, bhy, bhz + 6);
  }

  // =========================================================================
  // 15. TOWER ROAD STREETSCAPE — TCAT BUS SHELTERS, SIDEWALK BENCHES &
  //     PEDESTRIAN CROSSWALK LINKING AG QUAD / GREENHOUSES TO WEILL HALL
  // =========================================================================
  function addTowerRdTcatShelter(sx, sz, rotY, label) {
    const sy = getH(sx, sz);
    const sh = new THREE.Group();
    sh.position.set(sx, sy, sz);
    sh.rotation.y = rotY;

    // Grounded concrete bus-pad slab (sunk 1.2m so no floating edges on East Hill)
    placeMesh(sh, new THREE.BoxGeometry(5.6, 1.4, 3.0), mats.concrete, 0, -0.58, 0);
    // Dark-steel structural frame & curved roof
    for (const [px, pz] of [[-2.2, -1.0], [2.2, -1.0], [-2.2, 1.0], [2.2, 1.0]]) {
      placeMesh(sh, new THREE.BoxGeometry(0.14, 2.75, 0.14), mats.jetBlack, px, 1.48, pz);
    }
    placeMesh(sh, new THREE.BoxGeometry(5.2, 0.18, 2.65), mats.jetBlack, 0, 2.9, 0);
    placeMesh(sh, new THREE.BoxGeometry(4.8, 0.12, 2.2), mats.greenhouseGlass, 0, 3.02, 0, false);
    // Back & side wind-screen glass panels
    placeMesh(sh, new THREE.BoxGeometry(4.3, 2.25, 0.08), mats.greenhouseGlass, 0, 1.5, -1.0, false);
    placeMesh(sh, new THREE.BoxGeometry(0.08, 2.25, 1.85), mats.greenhouseGlass, -2.2, 1.5, 0, false);
    placeMesh(sh, new THREE.BoxGeometry(0.08, 2.25, 1.85), mats.greenhouseGlass, 2.2, 1.5, 0, false);
    // Backlit TCAT route sign & interior bench
    const tcatSignMat = registerSign(label, '#165AA6', '#FFFFFF', 512, 96, 0.35);
    placeMesh(sh, new THREE.BoxGeometry(3.8, 0.52, 0.12), tcatSignMat, 0, 2.62, 1.28, false);
    addBench(sh, 0, 0.12, -0.45, 0, mats.wood, mats.jetBlack);
    // Standing blue TCAT bus-stop sign pole beside shelter
    placeMesh(sh, new THREE.CylinderGeometry(0.04, 0.04, 2.7, 6), mats.steel, 3.15, 1.35, 0.9, false);
    placeMesh(sh, new THREE.BoxGeometry(0.55, 0.72, 0.06), mats.tcatBlue, 3.15, 2.38, 0.9, false);

    group.add(sh);
    return sh;
  }

  // TCAT Stop #1: Tower Rd at Weill Hall / Plant Science (South curb, facing North -Z)
  addTowerRdTcatShelter(576.0, 53.8, Math.PI, 'TCAT · TOWER RD / WEILL · RT 10·81·82');
  // TCAT Stop #2: Tower Rd at Bradfield / Dairy Bar (North curb, facing South +Z)
  addTowerRdTcatShelter(758.0, 39.2, 0, 'TCAT · TOWER RD / DAIRY BAR · RT 81·82');

  // Tower Rd pedestrian zebra crosswalk & curbside benches linking Greenhouses <-> Weill Hall
  {
    const cwX = 602.0;
    const cwZ = 45.7;
    const cwY = getH(cwX, cwZ);
    const stripeGeo = new THREE.BoxGeometry(3.6, 0.06, 0.65);
    for (let i = -3; i <= 3; i++) {
      const sz = cwZ + i * 1.15;
      placeMesh(group, stripeGeo, mats.crispWhite, cwX, getH(cwX, sz) + 0.06, sz, false);
    }
    // Tower Rd north & south sidewalk benches
    for (const [bx, bz, rot] of [
      [564.0, 38.6, 0],
      [620.0, 38.6, 0],
      [626.0, 53.4, Math.PI],
      [685.0, 39.2, 0],
    ]) {
      addBench(group, bx, getH(bx, bz), bz, rot, mats.wood, mats.jetBlack);
    }
    anchors.towerRdCrossing = new THREE.Vector3(cwX, cwY, cwZ);
  }

  // =========================================================================
  // 16. KENNEDY HALL & ROBERTS HALL (GWATHMEY SIEGEL, 1990) — AG QUAD WEST RIM
  //     Roberts OSM: x=[415.1, 434.7], z=[-114.6, -58.5], h=12.5
  //     Kennedy OSM: x=[415.3, 464.1], z=[-58.5, 20.7], h=12.5
  // =========================================================================
  {
    // Roberts Hall crowning standing-seam barrel-vaulted rooftop studio & East Ag Quad portal
    const rx = 425.0;
    const rz = -86.5;
    const ry = getH(rx, rz);
    const roberts = new THREE.Group();
    roberts.name = 'robertsHallDetails';
    roberts.position.set(rx, ry, rz);
    group.add(roberts);

    // Signature Gwathmey Siegel barrel-vaulted Landscape Architecture studio atop Roberts Hall
    const robVaultR = 6.6;
    const robVaultGeo = new THREE.CylinderGeometry(robVaultR, robVaultR, 52.0, 14, 1, false, -Math.PI * 0.36, Math.PI * 0.72);
    robVaultGeo.rotateX(Math.PI / 2);
    const robVaultY = 12.6 - Math.cos(Math.PI * 0.36) * robVaultR;
    placeMesh(roberts, robVaultGeo, mats.barrelMetal, 0, robVaultY, 0);
    // Double-height studio ribbon glazing along the Ag Quad (+X) roof edge
    placeMesh(roberts, new THREE.BoxGeometry(0.35, 2.4, 46.0), mats.mullionGlass, 9.55, 13.5, 0, false);
    placeMesh(roberts, new THREE.BoxGeometry(1.1, 0.45, 53.0), mats.creamStone, 9.65, 12.45, 0);

    // Roberts Hall East entrance surround facing Ag Quad (+X)
    const robEntryY = getH(435.0, -86.5) - ry;
    placeMesh(roberts, new THREE.BoxGeometry(2.6, 8.6, 12.2), mats.limestone, 10.2, robEntryY + 4.3, 0);
    placeMesh(roberts, new THREE.BoxGeometry(3.0, 0.75, 12.8), mats.creamStone, 10.2, robEntryY + 8.85, 0);
    const robertsSignMat = registerSign('ROBERTS HALL', '#E6DFD3', '#231F20', 512, 96, 0.22);
    placeMesh(roberts, new THREE.BoxGeometry(0.16, 0.95, 7.6), robertsSignMat, 11.58, robEntryY + 7.55, 0, false);
    addEntranceStoop(roberts, {
      x: 11.5,
      y: robEntryY,
      z: 0,
      rotY: Math.PI / 2,
      width: 8.6,
      steps: 3,
      stepRise: 0.23,
      stepRun: 0.56,
      doorW: 4.4,
      doorH: 3.1,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.creamStone,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addPlanter(roberts, 12.4, robEntryY + 0.05, -6.8, 1.6, 2.0, mats.limestone, mats.soil, mats.foliage);
    addPlanter(roberts, 12.4, robEntryY + 0.05, 6.8, 1.6, 2.0, mats.limestone, mats.soil, mats.foliage);
    addBikeRack(roberts, 15.2, getH(440.2, -76.5) - ry, 10.0, Math.PI / 2, 6, mats.steel, mats.concrete);
    anchors.robertsHall = new THREE.Vector3(436.0, ry, rz);

    // Kennedy–Roberts 3-story Ag Quad Gateway & Kennedy Hall curved galleria entrance
    const kx = 449.6;
    const kz = -40.8;
    const ky = getH(kx, kz - 2.0);
    const kennedy = new THREE.Group();
    kennedy.name = 'kennedyHallDetails';
    kennedy.position.set(kx, ky, kz);
    group.add(kennedy);

    // Framed cast-stone & warm-brick North Ag Quad galleria entrance at Kennedy's curved OSM bay
    placeMesh(kennedy, new THREE.BoxGeometry(14.8, 0.55, 4.4), mats.creamStone, 0, 5.1, -2.0);
    placeMesh(kennedy, new THREE.BoxGeometry(15.2, 0.3, 4.6), mats.carnelian, 0, 4.72, -2.0);
    for (const px of [-6.4, -3.2, 3.2, 6.4]) {
      placeMesh(kennedy, new THREE.BoxGeometry(0.85, 5.1, 0.85), mats.limestone, px, 2.55, -3.85);
    }
    const kennedySignMat = registerSign('KENNEDY HALL · TRILLIUM', '#1A1E22', '#FFFFFF', 640, 96, 0.28);
    placeMesh(kennedy, new THREE.BoxGeometry(10.6, 0.95, 0.16), kennedySignMat, 0, 5.1, -4.3, false);
    addEntranceStoop(kennedy, {
      x: 0,
      y: 0.0,
      z: -1.4,
      rotY: Math.PI,
      width: 9.8,
      steps: 3,
      stepRise: 0.23,
      stepRun: 0.56,
      doorW: 5.0,
      doorH: 3.2,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.creamStone,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addPlanter(kennedy, -8.2, 0.05, -4.4, 2.0, 1.6, mats.limestone, mats.soil, mats.foliage);
    addPlanter(kennedy, 8.2, 0.05, -4.4, 2.0, 1.6, mats.limestone, mats.soil, mats.foliage);
    addBench(kennedy, -9.8, getH(kx - 9.8, kz - 7.8) - ky, -7.8, Math.PI, mats.wood, mats.jetBlack);
    addBench(kennedy, 9.8, getH(kx + 9.8, kz - 7.8) - ky, -7.8, Math.PI, mats.wood, mats.jetBlack);
    anchors.kennedyHall = new THREE.Vector3(kx, ky, kz - 4);
  }

  // =========================================================================
  // 17. FERNOW HALL (1912–15) & RICE HALL (1912) — GREEN & WICKS PRAIRIE /
  //     COLONIAL REVIVAL EAST AG QUAD & TOWER RD
  //     Fernow OSM: x=[744.7, 791.3], z=[-59.7, -38.1], h=12.5
  //     Rice OSM:   x=[842.8, 885.1], z=[5.4, 24.9], h=12.5
  // =========================================================================
  {
    // Fernow Hall (Natural Resources) — deep overhanging hipped roof & South Mann Dr portico
    const fx = 767.7;
    const fz = -48.8;
    const fy = getH(fx, fz);
    const fernow = new THREE.Group();
    fernow.name = 'fernowHallDetails';
    fernow.position.set(fx, fy, fz);
    group.add(fernow);

    // Limestone cornice trim anchored to exact campusBuilder 3-story eaveY = maxH + 10.95 (41.53m), inset inside OSM bounds
    // (campusBuilder.js builds Fernow Hall's polygon-exact hipped slate roof)
    let fernMaxH = -Infinity;
    for (const [rx, rz] of [
      [744.70, -56.97], [745.03, -39.65], [757.39, -38.12], [778.14, -38.52],
      [791.30, -40.01], [790.97, -58.27], [777.60, -59.67], [757.18, -59.29],
    ]) {
      fernMaxH = Math.max(fernMaxH, getH(rx, rz));
    }
    const fernEaveY = fernMaxH + 10.95 - fy; // world ~41.53m
    placeMesh(fernow, new THREE.BoxGeometry(46.2, 0.65, 18.0), mats.creamStone, 0, fernEaveY, 0);

    // South Mann Dr classical limestone entrance portico (z = +10.6 -> world z = -38.2)
    const fernEntryY = getH(fx, -36.5) - fy;
    placeMesh(fernow, new THREE.BoxGeometry(10.8, 1.8, 3.6), mats.limestone, 0, fernEntryY - 0.1, 11.6);
    for (const px of [-4.0, -2.4, 2.4, 4.0]) {
      placeMesh(fernow, new THREE.CylinderGeometry(0.3, 0.35, 5.4, 10), mats.creamStone, px, fernEntryY + 3.4, 12.9);
    }
    placeMesh(fernow, new THREE.BoxGeometry(11.4, 1.0, 3.9), mats.creamStone, 0, fernEntryY + 6.45, 11.7);
    const fernSignMat = registerSign('FERNOW HALL', '#E6DFD3', '#231F20', 512, 96, 0.22);
    placeMesh(fernow, new THREE.BoxGeometry(7.0, 0.78, 0.16), fernSignMat, 0, fernEntryY + 6.45, 13.72, false);
    addEntranceStoop(fernow, {
      x: 0,
      y: fernEntryY,
      z: 13.1,
      rotY: 0,
      width: 7.8,
      steps: 3,
      stepRise: 0.23,
      stepRun: 0.55,
      doorW: 3.6,
      doorH: 2.9,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.creamStone,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
    });
    addPlanter(fernow, -6.2, fernEntryY + 0.05, 13.8, 1.8, 1.4, mats.limestone, mats.soil, mats.foliage);
    addPlanter(fernow, 6.2, fernEntryY + 0.05, 13.8, 1.8, 1.4, mats.limestone, mats.soil, mats.foliage);
    anchors.fernowHall = new THREE.Vector3(fx, fy, fz + 14);

    // Rice Hall (1912) — hipped slate roof & South Tower Rd Colonial Revival portico
    const rix = 863.9;
    const riz = 15.6;
    const riy = getH(rix, riz);
    const rice = new THREE.Group();
    rice.name = 'riceHallDetails';
    rice.position.set(rix, riy, riz);
    group.add(rice);

    // Limestone cornice trim anchored to exact campusBuilder 3-story eaveY = maxH + 10.95 (37.10m), inset inside OSM bounds
    // (campusBuilder.js builds Rice Hall's polygon-exact hipped slate roof)
    let riceMaxH = -Infinity;
    for (const [rx, rz] of [
      [842.76, 23.78], [852.08, 24.88], [875.83, 24.89], [885.11, 23.86],
      [885.12, 8.08], [875.51, 5.37], [852.13, 5.37], [842.77, 7.87],
    ]) {
      riceMaxH = Math.max(riceMaxH, getH(rx, rz));
    }
    const riceEaveY = riceMaxH + 10.95 - riy; // world ~37.10m
    placeMesh(rice, new THREE.BoxGeometry(42.0, 0.65, 15.8), mats.creamStone, 0, riceEaveY, 0);

    const riceEntryY = getH(rix, 26.5) - riy;
    placeMesh(rice, new THREE.BoxGeometry(10.0, 1.8, 3.6), mats.limestone, 0, riceEntryY - 0.1, 10.6);
    for (const px of [-3.6, -2.2, 2.2, 3.6]) {
      placeMesh(rice, new THREE.CylinderGeometry(0.28, 0.34, 5.2, 10), mats.crispWhite, px, riceEntryY + 3.3, 11.9);
    }
    placeMesh(rice, new THREE.BoxGeometry(10.6, 0.95, 3.8), mats.crispWhite, 0, riceEntryY + 6.25, 10.7);
    const ricePed = new THREE.Shape();
    ricePed.moveTo(-5.3, 0);
    ricePed.lineTo(5.3, 0);
    ricePed.lineTo(0, 1.75);
    ricePed.closePath();
    placeMesh(rice, new THREE.ExtrudeGeometry(ricePed, { depth: 3.6, bevelEnabled: false }), mats.crispWhite, 0, riceEntryY + 6.7, 8.9);
    const riceSignMat = registerSign('RICE HALL', '#FFFFFF', '#231F20', 512, 96, 0.22);
    placeMesh(rice, new THREE.BoxGeometry(6.2, 0.72, 0.16), riceSignMat, 0, riceEntryY + 6.25, 12.68, false);
    addEntranceStoop(rice, {
      x: 0,
      y: riceEntryY,
      z: 12.0,
      rotY: 0,
      width: 7.4,
      steps: 3,
      stepRise: 0.23,
      stepRun: 0.55,
      doorW: 3.4,
      doorH: 2.85,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.crispWhite,
      glassMat: mats.archedGlass,
      lampMat: mats.warmLamp,
    });
    addPlanter(rice, -5.8, riceEntryY + 0.05, 12.8, 1.8, 1.4, mats.limestone, mats.soil, mats.foliage);
    addPlanter(rice, 5.8, riceEntryY + 0.05, 12.8, 1.8, 1.4, mats.limestone, mats.soil, mats.foliage);
    anchors.riceHall = new THREE.Vector3(rix, riy, riz + 13);
  }

  // =========================================================================
  // 18. SCHOELLKOPF MEMORIAL HALL (1913 GIBB & WALTZ, ITALIAN RENAISSANCE) &
  //     GRUMMAN SQUASH COURTS (1953) — CAMPUS RD ATHLETICS ROW
  //     Schoellkopf Memorial OSM: x=[460.1, 519.5], z=[320.0, 344.9], h=12.5
  //     Grumman Squash OSM:       x=[354.7, 420.5], z=[320.3, 362.8], h=12.5
  // =========================================================================
  {
    const smx = 489.5;
    const smz = 332.5;
    const smy = getH(smx, smz);
    const smHall = new THREE.Group();
    smHall.name = 'schoellkopfMemorialHall';
    smHall.position.set(smx, smy, smz);
    group.add(smHall);

    // Authentic 1913 Italian Renaissance bracketed cornice anchored to exact campusBuilder 3-story eaveY = maxH + 10.95 (30.41m)
    // (campusBuilder.js builds Schoellkopf Memorial Hall's polygon-exact hipped roof)
    let smMaxH = -Infinity;
    for (const [rx, rz] of [
      [519.55, 344.18], [511.78, 344.42], [464.68, 344.92], [460.32, 338.01],
      [460.14, 320.56], [512.32, 320.03], [519.24, 321.95],
    ]) {
      smMaxH = Math.max(smMaxH, getH(rx, rz));
    }
    const smEaveY = smMaxH + 10.95 - smy; // world ~30.41m
    placeMesh(smHall, new THREE.BoxGeometry(46.8, 0.70, 23.4), mats.creamStone, -1.3, smEaveY, -0.05);
    // Decorative timber/stone eaves brackets inset within real OSM North & South facades (x=[464.7..511.7], z=[320.6..344.3])
    for (let bx = -22.0; bx <= 20.01; bx += 4.0) {
      placeMesh(smHall, new THREE.BoxGeometry(0.42, 0.65, 0.85), mats.wood, bx, smEaveY - 0.55, -11.5, false);
      placeMesh(smHall, new THREE.BoxGeometry(0.42, 0.65, 0.85), mats.wood, bx, smEaveY - 0.55, 11.4, false);
    }
    // Roof dormers seated on campusBuilder's flat mansard deck (smEaveY + 3.28) inside the OSM roof polygon
    const dormY = smEaveY + 2.3;
    const dormShape = new THREE.Shape();
    dormShape.moveTo(-1.6, 0);
    dormShape.lineTo(1.6, 0);
    dormShape.lineTo(0, 0.85);
    dormShape.closePath();
    const dormRoofGeo = new THREE.ExtrudeGeometry(dormShape, { depth: 3.0, bevelEnabled: false });
    const ridgeTileGeo = new THREE.CylinderGeometry(0.15, 0.18, 0.44, 8);
    ridgeTileGeo.rotateX(Math.PI / 2);
    const dormFinialGeo = new THREE.LatheGeometry(
      [[0.13, 0], [0.13, 0.22], [0.05, 0.3], [0.05, 0.42], [0.14, 0.56], [0.05, 0.7], [0.001, 1.05]].map(([r, h]) => new THREE.Vector2(r, h)),
      8
    );
    for (const dx of [-14.0, 0, 14.0]) {
      // Pitched tile cap, overlapping barrel ridge tiles & bronze apex finial
      placeMesh(smHall, dormRoofGeo, mats.spanishTile, dx, dormY + 2.9, -10.0);
      for (let ri = 0; ri < 7; ri++) {
        placeMesh(smHall, ridgeTileGeo, mats.spanishTile, dx, dormY + 3.74, -9.76 + ri * 0.42, false);
      }
      placeMesh(smHall, dormFinialGeo, mats.bronze, dx, dormY + 3.72, -9.86, false);
      placeMesh(smHall, new THREE.BoxGeometry(2.8, 1.9, 2.6), mats.buffBrick, dx, dormY + 1.65, -8.5);
      placeMesh(smHall, new THREE.BoxGeometry(3.2, 0.35, 3.0), mats.spanishTile, dx, dormY + 2.75, -8.5);
      placeMesh(smHall, new THREE.BoxGeometry(1.6, 1.2, 0.18), mats.archedGlass, dx, dormY + 1.65, -9.82, false);
    }

    // North Campus Rd projecting 2-story classical arched entrance wing (world z ~ 320.0)
    const smNorthY = getH(smx, 318.0) - smy;
    placeMesh(smHall, new THREE.BoxGeometry(13.8, 9.8, 3.8), mats.buffBrick, 0, smNorthY + 4.9, -13.6);
    placeMesh(smHall, new THREE.BoxGeometry(14.6, 0.85, 4.3), mats.creamStone, 0, smNorthY + 10.0, -13.6);
    for (const cx of [-4.6, -2.6, 2.6, 4.6]) {
      placeMesh(smHall, new THREE.CylinderGeometry(0.32, 0.38, 6.2, 10), mats.creamStone, cx, smNorthY + 3.6, -15.4);
    }
    const smSignMat = registerSign('SCHOELLKOPF MEMORIAL HALL', '#E6DFD3', '#231F20', 768, 96, 0.24);
    placeMesh(smHall, new THREE.BoxGeometry(11.6, 0.95, 0.16), smSignMat, 0, smNorthY + 8.6, -15.58, false);
    addEntranceStoop(smHall, {
      x: 0,
      y: smNorthY,
      z: -15.4,
      rotY: Math.PI,
      width: 9.8,
      steps: 4,
      stepRise: 0.23,
      stepRun: 0.56,
      doorW: 4.4,
      doorH: 3.3,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.creamStone,
      glassMat: mats.archedGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addPlanter(smHall, -7.8, smNorthY + 0.05, -16.4, 2.0, 1.5, mats.limestone, mats.soil, mats.foliage);
    addPlanter(smHall, 7.8, smNorthY + 0.05, -16.4, 2.0, 1.5, mats.limestone, mats.soil, mats.foliage);

    // South field-facing Trophy Room arched windows (zero square light cutout!) & crafted balustrade terrace
    makeWindowGrid(smHall, mats.archedGlass, 5, 1, 32.0, 0, 2.6, 4.2, 0.3, 0, 7.4, 12.6, 0, mats.creamStone);
    const smSouthY = getH(smx, 347.5) - smy;
    placeMesh(smHall, new THREE.BoxGeometry(36.0, 2.6, 4.4), mats.concrete, 0, smSouthY - 0.4, 14.5);
    // Continuous moulded bottom plinth rail
    placeMesh(smHall, new THREE.BoxGeometry(36.2, 0.18, 0.50), mats.creamStone, 0, smSouthY + 0.98, 16.5);
    placeMesh(smHall, new THREE.BoxGeometry(36.0, 0.08, 0.38), mats.limestone, 0, smSouthY + 1.10, 16.5);
    // Denser chamfered balusters at 1.0m spacing via InstancedMesh
    {
      const smBalXs = [];
      for (let bx = -17.0; bx <= 17.01; bx += 1.0) smBalXs.push(bx);
      const smBalInst = new THREE.InstancedMesh(SCHOELLKOPF_BALUSTER_GEO, mats.creamStone, smBalXs.length);
      const smDummy = new THREE.Object3D();
      for (let i = 0; i < smBalXs.length; i++) {
        smDummy.position.set(smBalXs[i], smSouthY + 1.54, 16.5);
        smDummy.rotation.set(0, Math.PI / 8, 0);
        smDummy.scale.set(1, 1, 1);
        smDummy.updateMatrix();
        smBalInst.setMatrixAt(i, smDummy.matrix);
      }
      smBalInst.instanceMatrix.needsUpdate = true;
      smBalInst.receiveShadow = true;
      smHall.add(smBalInst);
    }
    // Stepped overhanging cornice cap
    placeMesh(smHall, new THREE.BoxGeometry(36.2, 0.09, 0.42), mats.limestone, 0, smSouthY + 1.96, 16.5);
    placeMesh(smHall, new THREE.BoxGeometry(36.6, 0.16, 0.58), mats.creamStone, 0, smSouthY + 2.07, 16.5);
    anchors.schoellkopfMemorial = new THREE.Vector3(smx, smy, smz - 16);

    // Grumman Squash Courts (1953) — Campus Rd North entrance vestibule & clerestory glazing
    const gsx = 381.0;
    const gsz = 329.5;
    const gsy = getH(gsx, gsz - 2.0);
    const grumman = new THREE.Group();
    grumman.name = 'grummanSquashCourts';
    grumman.position.set(gsx, gsy, gsz);
    group.add(grumman);

    // Mid-century cantilevered concrete canopy & brick entrance piers facing Campus Rd (-Z)
    placeMesh(grumman, new THREE.BoxGeometry(12.4, 0.55, 4.2), mats.concrete, 0, 4.85, -2.0);
    placeMesh(grumman, new THREE.BoxGeometry(12.6, 0.28, 4.4), mats.carnelian, 0, 4.48, -2.0);
    for (const px of [-5.4, 5.4]) {
      placeMesh(grumman, new THREE.BoxGeometry(0.95, 4.8, 1.1), mats.redBrick, px, 2.4, -3.5);
    }
    // Upper squash-court clerestory glass strip along North facade
    placeMesh(grumman, new THREE.BoxGeometry(42.0, 1.8, 0.3), mats.mullionGlass, 0, 10.4, -0.1, false);
    const grumSignMat = registerSign('GRUMMAN SQUASH COURTS', '#1A1E22', '#FFFFFF', 640, 96, 0.28);
    placeMesh(grumman, new THREE.BoxGeometry(9.8, 0.88, 0.16), grumSignMat, 0, 4.85, -4.18, false);
    addEntranceStoop(grumman, {
      x: 0,
      y: 0.0,
      z: -1.0,
      rotY: Math.PI,
      width: 8.2,
      steps: 3,
      stepRise: 0.22,
      stepRun: 0.55,
      doorW: 4.0,
      doorH: 3.0,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.darkConcrete,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
    });
    addBikeRack(grumman, -9.8, getH(gsx - 9.8, gsz - 5.2) - gsy, -5.2, 0, 6, mats.steel, mats.concrete);
    anchors.grummanSquash = new THREE.Vector3(gsx, gsy, gsz - 4);
  }

  // =========================================================================
  // 19. RILEY-ROBB HALL (1956, BIOLOGICAL & ENVIRONMENTAL ENGINEERING) &
  //     OXLEY EQUESTRIAN EAST EDGE
  //     Clear open parcel South of Tower Rd: Riley-Robb at (796, 112)
  //     Oxley Equestrian eastern trailhead edge at (856, 178)
  // =========================================================================
  {
    const rrx = 796.0;
    const rrz = 112.0;
    const rry = getH(rrx, rrz);
    const rileyRobb = new THREE.Group();
    rileyRobb.name = 'rileyRobbHall';
    rileyRobb.position.set(rrx, rry, rrz);
    group.add(rileyRobb);

    // Sunken foundation plinth (4.5m deep for East Hill slope)
    placeMesh(rileyRobb, new THREE.BoxGeometry(54, 4.8, 30), mats.darkConcrete, 0, -2.1, 0);
    // 3-story mid-century buff-brick & limestone academic volume (Coffin & Coffin, 1956)
    placeMesh(rileyRobb, new THREE.BoxGeometry(50, 12.2, 26), mats.buffBrick, 0, 6.4, 0);
    placeMesh(rileyRobb, new THREE.BoxGeometry(51.0, 0.85, 27.0), mats.limestone, 0, 12.75, 0);
    // Mechanical penthouse on flat roof
    placeMesh(rileyRobb, new THREE.BoxGeometry(18, 2.6, 10), mats.concrete, 4, 14.3, 0);
    // Signature horizontal continuous ribbon windows & limestone spandrel bands on N/S faces
    for (const ryBand of [4.2, 8.6]) {
      placeMesh(rileyRobb, new THREE.BoxGeometry(50.4, 0.55, 26.4), mats.creamStone, 0, ryBand - 1.35, 0);
      makeWindowGrid(rileyRobb, mats.mullionGlass, 10, 1, 41.0, 0, 3.9, 2.05, 0.3, 0, ryBand, -13.08, 0, mats.darkBronzeSpandrel);
      makeWindowGrid(rileyRobb, mats.mullionGlass, 10, 1, 41.0, 0, 3.9, 2.05, 0.3, 0, ryBand, 13.08, 0, mats.darkBronzeSpandrel);
    }
    // Cantilevered North entrance canopy facing Tower Rd (-Z)
    const rrEntryY = getH(rrx, rrz - 15.0) - rry;
    placeMesh(rileyRobb, new THREE.BoxGeometry(13.2, 0.55, 4.4), mats.creamStone, 0, rrEntryY + 4.9, -15.0);
    for (const px of [-5.8, 5.8]) {
      placeMesh(rileyRobb, new THREE.CylinderGeometry(0.24, 0.28, 4.8, 8), mats.steel, px, rrEntryY + 2.45, -16.8);
    }
    const rrSignMat = registerSign('RILEY-ROBB HALL · BEE', '#1A1E22', '#FFFFFF', 640, 96, 0.28);
    placeMesh(rileyRobb, new THREE.BoxGeometry(10.2, 0.9, 0.16), rrSignMat, 0, rrEntryY + 4.9, -17.28, false);
    addEntranceStoop(rileyRobb, {
      x: 0,
      y: rrEntryY,
      z: -13.1,
      rotY: Math.PI,
      width: 9.2,
      steps: 3,
      stepRise: 0.22,
      stepRun: 0.55,
      doorW: 4.4,
      doorH: 3.1,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.darkConcrete,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addPlanter(rileyRobb, -7.2, rrEntryY + 0.05, -15.8, 2.0, 1.5, mats.limestone, mats.soil, mats.foliage);
    addPlanter(rileyRobb, 7.2, rrEntryY + 0.05, -15.8, 2.0, 1.5, mats.limestone, mats.soil, mats.foliage);
    addBikeRack(rileyRobb, 12.5, getH(rrx + 12.5, rrz - 17.5) - rry, -17.5, 0, 6, mats.steel, mats.concrete);
    anchors.rileyRobb = new THREE.Vector3(rrx, rry, rrz - 16);

    // Oxley Equestrian Center East Edge — white 3-rail timber paddock fence & stone trailhead pier
    const oxGroup = new THREE.Group();
    oxGroup.name = 'oxleyEquestrianEdge';
    group.add(oxGroup);
    const fenceXs = [854, 854, 854, 854, 854, 854, 854, 854, 860, 866, 872, 878];
    const fenceZs = [160, 166, 172, 178, 184, 190, 196, 202, 202, 202, 202, 202];
    const postGeo = new THREE.BoxGeometry(0.18, 1.85, 0.18);
    for (let i = 0; i < fenceXs.length; i++) {
      const fx0 = fenceXs[i];
      const fz0 = fenceZs[i];
      const fy0 = getH(fx0, fz0);
      placeMesh(oxGroup, postGeo, mats.crispWhite, fx0, fy0 + 0.55, fz0, false);
      if (i < fenceXs.length - 1) {
        const fx1 = fenceXs[i + 1];
        const fz1 = fenceZs[i + 1];
        const fy1 = getH(fx1, fz1);
        const mx = (fx0 + fx1) * 0.5;
        const mz = (fz0 + fz1) * 0.5;
        const my = (fy0 + fy1) * 0.5;
        const dx = fx1 - fx0;
        const dz = fz1 - fz0;
        const segLen = Math.hypot(dx, dz);
        const ang = Math.atan2(dx, dz);
        for (const rh of [0.45, 0.85, 1.25]) {
          const rail = placeMesh(oxGroup, new THREE.BoxGeometry(0.08, 0.12, segLen), mats.crispWhite, mx, my + rh, mz, false);
          rail.rotation.y = ang;
        }
      }
    }
    // Stone gateway pier & directional sign toward Oxley Equestrian Center
    const pierX = 853.2;
    const pierZ = 158.2;
    const pierY = getH(pierX, pierZ);
    placeMesh(oxGroup, new THREE.BoxGeometry(1.3, 3.0, 1.3), mats.warmStone, pierX, pierY + 0.85, pierZ);
    placeMesh(oxGroup, new THREE.BoxGeometry(1.5, 0.25, 1.5), mats.creamStone, pierX, pierY + 2.45, pierZ);
    const oxSignMat = registerSign('OXLEY EQUESTRIAN CENTER →', '#B31B1B', '#FFFFFF', 640, 96, 0.3);
    placeMesh(oxGroup, new THREE.BoxGeometry(0.18, 0.85, 4.6), oxSignMat, pierX - 0.72, pierY + 1.55, pierZ + 3.0, false);
    anchors.oxleyEdge = new THREE.Vector3(pierX, pierY, pierZ);
  }

  // =========================================================================
  // 20. AG QUAD CENTRAL LAWN — WALKWAYS, COMPASS PLAZA, BENCHES, SIGNAGE & TREES
  //     Threads cleanly around streetscape.js props (lamps z=-95, benches z=-90)
  // =========================================================================
  {
    const agLawn = new THREE.Group();
    agLawn.name = 'agQuadCentralLawn';
    group.add(agLawn);

    const jointTransforms = [];
    const jointDummy = new THREE.Object3D();

    // curbTrim stops the edge curbs short of a T-junction so they do not cross the other walk
    const addWalkwaySegment = (x0, z0, x1, z1, width = 3.2, curbTrim = 0) => {
      const dx = x1 - x0;
      const dz = z1 - z0;
      const totalLen = Math.hypot(dx, dz);
      if (totalLen < 0.5) return;
      const dirX = dx / totalLen;
      const dirZ = dz / totalLen;
      const nx = -dirZ;
      const nz = dirX;
      const crossSegs = 4;
      const lenSegs = Math.max(1, Math.ceil(totalLen / 1.5));
      const rows = lenSegs + 1;
      const cols = crossSegs + 1;
      const topLift = 0.14;
      const skirtDrop = 0.18;

      const positions = [];
      const uvs = [];
      const indices = [];

      // Top ribbon vertices: row-major [r * cols + c]
      for (let r = 0; r < rows; r++) {
        const along = (r / lenSegs) * totalLen;
        const uLen = r / lenSegs;
        for (let c = 0; c < cols; c++) {
          const across = -width * 0.5 + (c / crossSegs) * width;
          const wx = x0 + dx * uLen + nx * across;
          const wz = z0 + dz * uLen + nz * across;
          const wy = getH(wx, wz) + topLift;
          positions.push(wx, wy, wz);
          uvs.push(across + width * 0.5, along);
        }
      }
      for (let r = 0; r < lenSegs; r++) {
        for (let c = 0; c < crossSegs; c++) {
          const a = r * cols + c;
          const b = a + 1;
          const cIdx = (r + 1) * cols + c;
          const dIdx = cIdx + 1;
          indices.push(a, b, cIdx, b, dIdx, cIdx);
        }
      }

      // Left and right 0.18 m edge skirts (keeps walkway solidly grounded on side slopes)
      for (const side of [-1, 1]) {
        const across = side * width * 0.5;
        const baseIdx = positions.length / 3;
        for (let r = 0; r < rows; r++) {
          const along = (r / lenSegs) * totalLen;
          const uLen = r / lenSegs;
          const wx = x0 + dx * uLen + nx * across;
          const wz = z0 + dz * uLen + nz * across;
          const wy = getH(wx, wz) + topLift;
          positions.push(wx, wy, wz, wx, wy - skirtDrop, wz);
          uvs.push(0, along, skirtDrop, along);
        }
        for (let r = 0; r < lenSegs; r++) {
          const t0 = baseIdx + r * 2;
          const b0 = t0 + 1;
          const t1 = t0 + 2;
          const b1 = t0 + 3;
          if (side > 0) {
            indices.push(t0, b0, t1, t1, b0, b1);
          } else {
            indices.push(t0, t1, b0, t1, b1, b0);
          }
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mats.concrete);
      mesh.receiveShadow = true;
      agLawn.add(mesh);

      // Limestone curb strips along both edges with an outer skirt sunk 0.18 m below grade
      const cPos = [];
      const cUv = [];
      const cIdx = [];
      const curbLen = totalLen - curbTrim;
      const curbSegs = Math.max(1, Math.ceil(curbLen / 1.5));
      const hw = width * 0.5;
      const topY = topLift + 0.008;
      for (const strip of [
        [[-hw - 0.05, -skirtDrop], [-hw - 0.05, topY]], [[-hw - 0.05, topY], [-hw + 0.15, topY]],
        [[hw - 0.15, topY], [hw + 0.05, topY]], [[hw + 0.05, topY], [hw + 0.05, -skirtDrop]],
      ]) {
        for (let r = 0; r <= curbSegs; r++) {
          const along = (r / curbSegs) * curbLen;
          strip.forEach(([across, lift], e) => {
            const wx = x0 + dirX * along + nx * across;
            const wz = z0 + dirZ * along + nz * across;
            const b = cPos.length / 3;
            cPos.push(wx, getH(wx, wz) + lift, wz);
            cUv.push(e * 0.2, along);
            if (e === 0 && r < curbSegs) cIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
          });
        }
      }
      const curbGeo = new THREE.BufferGeometry();
      curbGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
      curbGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
      curbGeo.setIndex(cIdx);
      curbGeo.computeVertexNormals();
      const curbMesh = new THREE.Mesh(curbGeo, mats.limestone);
      curbMesh.receiveShadow = true;
      agLawn.add(curbMesh);

      // Collect scored control-joint strip transforms every 1.5 m
      const yaw = Math.atan2(dx, dz);
      for (let dist = 1.5; dist < totalLen - 0.5; dist += 1.5) {
        const u = dist / totalLen;
        const jx = x0 + dx * u;
        const jz = z0 + dz * u;
        const jy = getH(jx, jz) + topLift + 0.004;
        const hAhead = getH(jx + dirX * 0.25, jz + dirZ * 0.25);
        const hBehind = getH(jx - dirX * 0.25, jz - dirZ * 0.25);
        const pitch = -Math.atan2(hAhead - hBehind, 0.5);
        const hRight = getH(jx + nx * 0.4, jz + nz * 0.4);
        const hLeft = getH(jx - nx * 0.4, jz - nz * 0.4);
        const roll = Math.atan2(hLeft - hRight, 0.8);
        jointDummy.position.set(jx, jy, jz);
        jointDummy.rotation.order = 'YXZ';
        jointDummy.rotation.set(pitch, yaw, roll);
        jointDummy.scale.set(width - 0.06, 1, 1);
        jointDummy.updateMatrix();
        jointTransforms.push(jointDummy.matrix.clone());
      }
    };

    // Main East-West Ag Quad promenade (Roberts Hall <-> Mann Library) along z=-92, stopping cleanly at r=6.0 plaza edge
    addWalkwaySegment(440, -92, 552, -92, 3.4);
    addWalkwaySegment(564, -92, 664, -92, 3.4);
    // North-South & diagonal links to Caldwell, Warren, Plant Science, and Kennedy
    addWalkwaySegment(520, -122, 520, -92, 2.8, 1.75);
    addWalkwaySegment(611, -116, 611, -92, 3.0, 1.75);
    addWalkwaySegment(625, -62, 625, -92, 3.0, 1.75);
    addWalkwaySegment(450, -48, 450, -92, 2.8, 1.75);

    if (jointTransforms.length > 0) {
      const jointInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 0.006, 0.036),
        mats.darkConcrete,
        jointTransforms.length
      );
      jointTransforms.forEach((m, idx) => jointInst.setMatrixAt(idx, m));
      jointInst.instanceMatrix.needsUpdate = true;
      jointInst.receiveShadow = true;
      agLawn.add(jointInst);
    }

    // Central circular stone gathering plaza at (558, -92) with Carnelian compass medallion & 4 benches
    const plX = 558;
    const plZ = -92;
    const plY = getH(plX, plZ);
    placeMesh(agLawn, new THREE.CylinderGeometry(5.8, 6.1, 0.75, 24), mats.limestone, plX, plY - 0.24, plZ, false);
    placeMesh(agLawn, new THREE.CylinderGeometry(4.9, 4.9, 0.12, 24), mats.creamStone, plX, plY + 0.14, plZ, false);
    placeMesh(agLawn, new THREE.CylinderGeometry(1.5, 1.5, 0.14, 16), mats.carnelian, plX, plY + 0.16, plZ, false);
    // Carved stone rim bezel & 4 cardinal bronze compass points on Ag Quad Compass Plaza
    const agRim = placeMesh(agLawn, new THREE.TorusGeometry(4.92, 0.09, 8, 32), mats.graniteStep, plX, plY + 0.21, plZ, false);
    agRim.rotation.x = Math.PI / 2;
    const agInnerRim = placeMesh(agLawn, new THREE.TorusGeometry(1.54, 0.05, 8, 24), mats.bronze, plX, plY + 0.23, plZ, false);
    agInnerRim.rotation.x = Math.PI / 2;
    for (let ci = 0; ci < 4; ci++) {
      const ca = (ci * Math.PI) / 2;
      const pt = placeMesh(agLawn, new THREE.BoxGeometry(0.22, 0.04, 1.1), mats.bronze, plX + Math.sin(ca) * 3.25, plY + 0.215, plZ + Math.cos(ca) * 3.25, false);
      pt.rotation.y = ca;
    }
    for (let bi = 0; bi < 4; bi++) {
      const ang = Math.PI / 4 + bi * (Math.PI / 2);
      const bx = plX + Math.cos(ang) * 4.55;
      const bz = plZ + Math.sin(ang) * 4.55;
      addBench(agLawn, bx, plY + 0.255, bz, -ang - Math.PI / 2, mats.wood, mats.jetBlack);
    }
    // 24 instanced granite radial setts ringing the outer limestone disc (top at plY + 0.135)
    {
      const settCount = 24;
      const settInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.32, 0.06, 0.58),
        mats.graniteStep,
        settCount
      );
      const settDummy = new THREE.Object3D();
      for (let si = 0; si < settCount; si++) {
        const a = (si / settCount) * Math.PI * 2;
        settDummy.position.set(plX + Math.sin(a) * 5.45, plY + 0.135 + 0.025, plZ + Math.cos(a) * 5.45);
        settDummy.rotation.set(0, a, 0);
        settDummy.scale.set(1, 1, 1);
        settDummy.updateMatrix();
        settInst.setMatrixAt(si, settDummy.matrix);
      }
      settInst.instanceMatrix.needsUpdate = true;
      settInst.receiveShadow = true;
      agLawn.add(settInst);
    }

    // Heritage "AGRICULTURE QUAD · CALS" stone-base signage monument at West entry of Ag Quad
    const signX = 472;
    const signZ = -84;
    const signY = getH(signX, signZ);
    placeMesh(agLawn, new THREE.BoxGeometry(3.8, 1.0, 0.9), mats.limestone, signX, signY + 0.15, signZ);
    placeMesh(agLawn, new THREE.BoxGeometry(3.4, 1.55, 0.45), mats.jetBlack, signX, signY + 1.38, signZ);
    placeMesh(agLawn, new THREE.BoxGeometry(3.55, 0.22, 0.55), mats.carnelian, signX, signY + 2.22, signZ);
    const agSignMat = registerSign('AGRICULTURE QUAD · CALS', '#111111', '#FFFFFF', 640, 128, 0.32);
    placeMesh(agLawn, new THREE.BoxGeometry(3.15, 1.25, 0.08), agSignMat, signX, signY + 1.4, signZ + 0.26, false);
    placeMesh(agLawn, new THREE.BoxGeometry(3.15, 1.25, 0.08), agSignMat, signX, signY + 1.4, signZ - 0.26, false);

    // Stately grounded Ag Quad shade trees (elms & maples) in open lawn quadrants
    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 4.4, 7);
    const canopyLowGeo = new THREE.DodecahedronGeometry(3.4, 1);
    const canopyTopGeo = new THREE.DodecahedronGeometry(2.5, 1);
    const agTrees = [
      [474, -72, 1.05],
      [486, -112, 1.15],
      [556, -114, 1.1],
      [594, -68, 1.0],
      [642, -108, 1.12],
      [512, -68, 0.96],
      [648, -70, 1.04],
      [584, -112, 1.02],
    ];
    for (const [tx, tz, sc] of agTrees) {
      const ty = getH(tx, tz);
      const tr = new THREE.Group();
      tr.position.set(tx, ty, tz);
      tr.scale.setScalar(sc);
      placeMesh(tr, trunkGeo, mats.wood, 0, 1.8, 0);
      const c1 = placeMesh(tr, canopyLowGeo, mats.foliage, 0, 5.4, 0);
      c1.scale.set(1.12, 0.82, 1.08);
      const c2 = placeMesh(tr, canopyTopGeo, mats.foliage, 0.55, 7.2, -0.35);
      c2.scale.set(1.05, 0.85, 1.0);
      agLawn.add(tr);
    }

    anchors.agQuad = new THREE.Vector3(plX, plY + 1, plZ);
  }

  // =========================================================================
  // 21. CORNELL COLLEGE OF VETERINARY MEDICINE — SCHURMAN HALL & TAKODA'S RUN
  //     GLASS ATRIUM (Weiss/Manfredi 2018 Expansion) — East Tower Rd (856, 108)
  // =========================================================================
  {
    const vx = 856.0;
    const vz = 108.0;
    const vy = getH(vx, vz);
    const vet = new THREE.Group();
    vet.name = 'vetSchoolSchurmanHall';
    vet.position.set(vx, vy, vz);
    group.add(vet);

    // Deeply grounded plinth (sunk 9.5m to handle the 8.6m East Hill slope cleanly)
    placeMesh(vet, new THREE.BoxGeometry(46.0, 10.5, 38.0), mats.darkConcrete, 0, -4.75, 0);

    // Schurman Hall flanking 3-story limestone & buff-brick academic wings (East & West) with size-consistent UVs
    for (const wx of [-15.2, 15.2]) {
      placeScaledBox(vet, 13.6, 12.6, 30.0, mats.buffBrick, wx, 6.5, 2.0, 1.6);
      placeScaledBox(vet, 14.2, 0.85, 30.6, mats.creamStone, wx, 13.0, 2.0, 2.4);
      // Horizontal limestone belt courses & crisp mullioned ribbon windows
      for (const wy of [4.2, 8.8]) {
        placeMesh(vet, new THREE.BoxGeometry(13.9, 0.45, 30.3), mats.limestone, wx, wy - 1.35, 2.0);
        makeWindowGrid(vet, mats.mullionGlass, 3, 1, 8.6, 0, 2.6, 2.1, 0.28, wx, wy, -13.05, 0, mats.darkBronzeSpandrel);
        makeWindowGrid(vet, mats.mullionGlass, 3, 1, 8.6, 0, 2.6, 2.1, 0.28, wx, wy, 17.05, 0, mats.darkBronzeSpandrel);
      }
      // Side elevation windows
      const sideX = wx < 0 ? wx - 6.85 : wx + 6.85;
      makeWindowGrid(vet, mats.mullionGlass, 6, 2, 22.0, 4.6, 2.5, 2.0, 0.28, sideX, 6.6, 2.0, Math.PI / 2, mats.darkBronzeSpandrel);
    }

    // Rear connecting Vet Education wing (south side behind atrium)
    placeScaledBox(vet, 18.0, 11.4, 14.0, mats.limestone, 0, 5.9, 9.5, 2.4);
    placeMesh(vet, new THREE.BoxGeometry(18.6, 0.7, 14.6), mats.zinc, 0, 11.8, 9.5);

    // Central double-height Takoda's Run Glass Atrium pavilion facing Tower Rd (-Z)
    placeMesh(vet, new THREE.BoxGeometry(16.8, 10.6, 17.5), mats.mullionGlass, 0, 5.6, -5.8);
    // Warm custom wood-slat atrium ceiling/soffit visible above glazing
    placeMesh(vet, new THREE.BoxGeometry(17.8, 0.45, 20.6), mats.wood, 0, 10.85, -6.4);
    // Cantilevered zinc-and-steel roof canopy extending over Lefty's Plaza + standing-seam zinc panel reveals
    placeMesh(vet, new THREE.BoxGeometry(19.6, 0.65, 22.0), mats.zinc, 0, 11.35, -6.8);
    for (let zx = -9.0; zx <= 9.01; zx += 1.5) {
      placeMesh(vet, new THREE.BoxGeometry(0.06, 0.68, 0.08), mats.darkConcrete, zx, 11.35, -17.82, false);
      placeMesh(vet, new THREE.BoxGeometry(0.06, 0.07, 22.0), mats.darkConcrete, zx, 11.7, -6.8, false);
    }
    // Architectural vertical steel curtain-wall fins & deep horizontal mullion transoms along North atrium face
    for (let fx = -7.2; fx <= 7.2; fx += 2.4) {
      placeMesh(vet, new THREE.BoxGeometry(0.24, 10.8, 0.68), mats.steel, fx, 5.6, -14.66, false);
    }
    for (const ty of [2.9, 8.1]) {
      placeMesh(vet, new THREE.BoxGeometry(16.9, 0.16, 0.46), mats.steel, 0, ty, -14.62, false);
    }
    for (const sx of [-8.75, 8.75]) {
      placeMesh(vet, new THREE.BoxGeometry(0.92, 1.45, 0.92), mats.limestone, sx, 0.75, -14.85);
      placeMesh(vet, new THREE.BoxGeometry(1.04, 0.14, 1.04), mats.creamStone, sx, 1.52, -14.85, false);
      placeMesh(vet, new THREE.BoxGeometry(0.56, 0.34, 0.05), mats.bronze, sx, 0.95, -15.32, false);
    }
    // Horizontal steel transom bar & exterior solar brise-soleil louver band at second-story gallery (y = 5.45)
    placeMesh(vet, new THREE.BoxGeometry(17.2, 0.36, 0.55), mats.steel, 0, 5.4, -14.6, false);
    for (let bi = 0; bi < 3; bi++) {
      placeMesh(vet, new THREE.BoxGeometry(16.8, 0.08, 0.28), mats.steel, 0, 5.3 + bi * 0.18, -14.95 - bi * 0.14, false);
    }
    placeMesh(vet, new THREE.BoxGeometry(16.6, 0.05, 0.72), mats.greenhouseGlass, 0, 5.56, -15.1, false);
    for (let ox = -7.2; ox <= 7.2; ox += 2.4) {
      placeMesh(vet, new THREE.BoxGeometry(0.1, 0.42, 0.85), mats.steel, ox, 5.48, -15.0, false);
    }
    // Warm-wood interior ceiling ribs/baffles beneath the cantilevered soffit (y = 10.6)
    for (let rz = -17.0; rz <= -12.2; rz += 0.96) {
      placeMesh(vet, new THREE.BoxGeometry(16.8, 0.22, 0.16), mats.wood, 0, 10.6, rz, false);
    }
    // Raised longitudinal glazed skylight monitor atop the cantilevered atrium roof (y = 11.7..13.5, z = -5.8)
    placeMesh(vet, new THREE.BoxGeometry(12.4, 1.62, 13.5), mats.mullionGlass, 0, 12.48, -5.8, false);
    placeMesh(vet, new THREE.BoxGeometry(13.2, 0.28, 14.3), mats.zinc, 0, 13.42, -5.8);
    for (let smx = -6.0; smx <= 6.01; smx += 2.4) {
      placeMesh(vet, new THREE.BoxGeometry(0.14, 1.68, 0.22), mats.steel, smx, 12.5, -12.58, false);
      placeMesh(vet, new THREE.BoxGeometry(0.14, 1.68, 0.22), mats.steel, smx, 12.5, 0.98, false);
    }
    for (let smz = -11.8; smz <= 0.21; smz += 2.4) {
      placeMesh(vet, new THREE.BoxGeometry(0.22, 1.68, 0.14), mats.steel, -6.22, 12.5, smz, false);
      placeMesh(vet, new THREE.BoxGeometry(0.22, 1.68, 0.14), mats.steel, 6.22, 12.5, smz, false);
    }

    // Angled structural steel V-columns supporting the cantilevered zinc overhang over Lefty's Plaza
    const vetUp = new THREE.Vector3(0, 1, 0);
    for (const cx of [-7.6, -3.8, 3.8, 7.6]) {
      const cz = -17.35;
      const footY = getH(vx + cx, vz + cz) - vy;
      placeMesh(vet, new THREE.BoxGeometry(0.86, 2.2, 0.86), mats.limestone, cx, footY - 0.8, cz);
      const basePt = new THREE.Vector3(cx, footY + 0.3, cz);
      for (const side of [-1, 1]) {
        const topPt = new THREE.Vector3(cx + side * 0.92, 10.95, cz + 0.35);
        const dir = new THREE.Vector3().subVectors(topPt, basePt);
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, dir.length(), 8), mats.steel);
        strut.position.copy(basePt).add(topPt).multiplyScalar(0.5);
        strut.quaternion.setFromUnitVectors(vetUp, dir.normalize());
        strut.castShadow = true;
        strut.receiveShadow = true;
        vet.add(strut);
      }
    }

    // Grounded Lefty's Plaza stone terrace, draped granite entrance paving & Tower Rd entrance stoop
    const vetEntryY = getH(vx, vz - 16.5) - vy;
    placeScaledBox(vet, 24.0, 4.2, 8.0, mats.limestone, 0, vetEntryY - 2.0, -17.5, 2.4);
    const vetPaveGeo = new THREE.PlaneGeometry(18.0, 7.6, 8, 5);
    vetPaveGeo.rotateX(-Math.PI / 2);
    const vpPos = vetPaveGeo.attributes.position;
    for (let i = 0; i < vpPos.count; i++) {
      const lx = vpPos.getX(i);
      const lz = vpPos.getZ(i) - 18.8;
      vpPos.setXYZ(i, lx, Math.max(vetEntryY + 0.12, getH(vx + lx, vz + lz) - vy + 0.16), lz);
    }
    vetPaveGeo.computeVertexNormals();
    const vetPaveMesh = new THREE.Mesh(vetPaveGeo, mats.graniteStep);
    vetPaveMesh.receiveShadow = true;
    vet.add(vetPaveMesh);
    // Crisp fascia signage over Takoda's Run entrance
    const vetSignMat = registerSign('CORNELL VETERINARY MEDICINE · SCHURMAN HALL', '#1A1E22', '#FFFFFF', 768, 96, 0.28);
    placeMesh(vet, new THREE.BoxGeometry(15.6, 0.92, 0.16), vetSignMat, 0, 11.35, -17.88, false);
    addEntranceStoop(vet, {
      x: 0,
      y: vetEntryY,
      z: -14.6,
      rotY: Math.PI,
      width: 11.2,
      steps: 4,
      stepRise: 0.22,
      stepRun: 0.56,
      doorW: 5.2,
      doorH: 3.2,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.steel,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    // Lefty's Plaza stone planters, benches & bike rack
    addPlanter(vet, -9.2, vetEntryY + 0.05, -18.2, 2.4, 1.6, mats.limestone, mats.soil, mats.foliage);
    addPlanter(vet, 9.2, vetEntryY + 0.05, -18.2, 2.4, 1.6, mats.limestone, mats.soil, mats.foliage);
    addBench(vet, -6.5, getH(vx - 6.5, vz - 20.5) - vy, -20.5, 0, mats.wood, mats.jetBlack);
    addBench(vet, 6.5, getH(vx + 6.5, vz - 20.5) - vy, -20.5, 0, mats.wood, mats.jetBlack);
    addBikeRack(vet, -14.5, getH(vx - 14.5, vz - 18.8) - vy, -18.8, 0, 6, mats.steel, mats.concrete);

    // 2 stepped/terraced limestone amphitheater seat-walls flanking Lefty's Plaza with timber bench slats
    for (const side of [-1, 1]) {
      const sx = side * 10.3;
      const upperY = getH(vx + sx, vz - 20.1) - vy;
      const lowerY = getH(vx + sx, vz - 21.4) - vy;
      placeMesh(vet, new THREE.BoxGeometry(4.6, 3.0, 1.05), mats.limestone, sx, upperY - 0.95, -20.1);
      placeMesh(vet, new THREE.BoxGeometry(4.75, 0.12, 1.15), mats.creamStone, sx, upperY + 0.58, -20.1, false);
      placeMesh(vet, new THREE.BoxGeometry(4.2, 0.09, 0.62), mats.wood, sx, upperY + 0.68, -20.1, false);
      placeMesh(vet, new THREE.BoxGeometry(4.6, 2.8, 1.05), mats.limestone, sx, lowerY - 1.1, -21.35);
      placeMesh(vet, new THREE.BoxGeometry(4.75, 0.12, 1.15), mats.creamStone, sx, lowerY + 0.32, -21.35, false);
    }

    // Grounded Cornell Vet School bronze medallion monument pedestal on Lefty's Plaza forecourt (local x=0, z=-22.2)
    const monY = getH(vx, vz - 22.2) - vy;
    placeMesh(vet, new THREE.BoxGeometry(3.4, 2.4, 1.35), mats.limestone, 0, monY - 0.85, -22.2);
    placeMesh(vet, new THREE.BoxGeometry(3.55, 0.16, 1.48), mats.creamStone, 0, monY + 0.4, -22.2, false);
    placeMesh(vet, new THREE.BoxGeometry(2.85, 1.18, 0.68), mats.darkConcrete, 0, monY + 1.06, -22.2);
    placeMesh(vet, new THREE.BoxGeometry(2.96, 0.14, 0.78), mats.bronze, 0, monY + 1.7, -22.2, false);
    const vetMedallion = placeMesh(vet, new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16), mats.bronze, 0, monY + 1.98, -22.2, false);
    vetMedallion.rotation.x = Math.PI / 2;
    const plazaSignMat = registerSign("TAKODA'S RUN · LEFTY'S PLAZA", '#1A1E22', '#E8D4A2', 512, 96, 0.25);
    placeMesh(vet, new THREE.BoxGeometry(2.65, 0.56, 0.08), plazaSignMat, 0, monY + 1.06, -22.58, false);

    // 4 sleek dark-steel architectural plaza bollards with dusk halos (0 PointLights)
    const vetBollardPostGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.96, 8);
    const vetBollardLensGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.18, 8);
    const vetBollardHaloGeo = new THREE.SphereGeometry(0.45, 8, 6);
    for (const bx of [-13.0, -5.8, 5.8, 13.0]) {
      const bly = getH(vx + bx, vz - 19.5) - vy;
      placeMesh(vet, new THREE.BoxGeometry(0.38, 0.8, 0.38), mats.limestone, bx, bly - 0.35, -19.5, false);
      placeMesh(vet, vetBollardPostGeo, mats.steel, bx, bly + 0.5, -19.5);
      placeMesh(vet, vetBollardLensGeo, mats.warmLamp, bx, bly + 1.0, -19.5, false);
      placeMesh(vet, new THREE.CylinderGeometry(0.12, 0.12, 0.08, 8), mats.steel, bx, bly + 1.13, -19.5, false);
      placeMesh(vet, vetBollardHaloGeo, sconceHaloMat, bx, bly + 1.0, -19.5, false);
    }
    anchors.vetSchool = new THREE.Vector3(vx, vy, vz - 18);
  }

  // =========================================================================
  // 22. MARTHA VAN RENSSELAER HALL (1933 GEORGIAN REVIVAL PORTICO) &
  //     HUMAN ECOLOGY BUILDING (2011 LEED PLATINUM GLASS-AND-ZINC WING)
  //     MVR OSM: x=[436.2, 558.3], z=[-268.7, -183.4], south forecourt z=-211.2
  //     HEB OSM: x=[455.8, 544.2], z=[-304.1, -225.7], north face z=-304.1
  // =========================================================================
  {
    // Martha Van Rensselaer Hall — 1933 Georgian Revival South Forecourt Portico
    const mvrX = 489.5;
    const mvrZ = -211.2;
    const mvrY = getH(mvrX, mvrZ + 3.0);
    const mvr = new THREE.Group();
    mvr.name = 'mvrGeorgianPortico';
    mvr.position.set(mvrX, mvrY, mvrZ);
    group.add(mvr);

    // Monumental 2-story Indiana limestone Georgian Revival portico projecting into South forecourt (+Z)
    placeMesh(mvr, new THREE.BoxGeometry(16.4, 2.4, 5.2), mats.limestone, 0, -0.35, 2.4);
    for (const cx of [-6.0, -2.2, 2.2, 6.0]) {
      // Pedestal bases, fluted classical shafts, and capitals
      placeMesh(mvr, new THREE.BoxGeometry(1.15, 0.85, 1.15), mats.creamStone, cx, 1.25, 4.35);
      placeMesh(mvr, new THREE.CylinderGeometry(0.42, 0.48, 7.6, 12), mats.creamStone, cx, 5.45, 4.35);
      placeMesh(mvr, new THREE.BoxGeometry(1.15, 0.48, 1.15), mats.creamStone, cx, 9.45, 4.35);
    }
    // Carved limestone entablature & triangular Georgian Revival pediment
    placeMesh(mvr, new THREE.BoxGeometry(17.2, 1.25, 5.6), mats.creamStone, 0, 10.3, 2.5);
    const mvrPed = new THREE.Shape();
    mvrPed.moveTo(-8.6, 0);
    mvrPed.lineTo(8.6, 0);
    mvrPed.lineTo(0, 2.65);
    mvrPed.closePath();
    placeMesh(mvr, new THREE.ExtrudeGeometry(mvrPed, { depth: 5.2, bevelEnabled: false }), mats.creamStone, 0, 10.9, -0.1);
    // Raking pediment cornice, copper-bronze ridge crest rail & carved urn apex finial
    const rakeLen = Math.hypot(8.6, 2.65);
    const rakeAng = Math.atan2(2.65, 8.6);
    for (const [t, d, off, rz] of [[0.2, 0.62, 0.1, 5.02], [0.16, 0.4, -0.12, 5.02]]) {
      const rakeGeo = new THREE.BoxGeometry(rakeLen + 0.1, t, d);
      for (const side of [-1, 1]) {
        const rake = placeMesh(mvr, rakeGeo, mats.creamStone, side * 4.3 + side * Math.sin(rakeAng) * off, 12.225 + Math.cos(rakeAng) * off, rz);
        rake.rotation.z = -side * rakeAng;
      }
    }
    placeMesh(mvr, new THREE.BoxGeometry(0.42, 0.16, 4.8), mats.bronze, 0, 13.53, 2.3, false);
    placeMesh(mvr, new THREE.BoxGeometry(0.06, 0.06, 4.4), mats.bronze, 0, 13.95, 2.3, false);
    const crestBalGeo = new THREE.CylinderGeometry(0.025, 0.035, 0.5, 6);
    for (let ci = 0; ci <= 10; ci++) placeMesh(mvr, crestBalGeo, mats.bronze, 0, 13.78, 0.12 + ci * 0.43, false);
    placeMesh(mvr, makeChamferCapGeo(0.86, 0.56, 0.86, 0.08), mats.creamStone, 0, 13.78, 5.0);
    placeMesh(mvr, new THREE.LatheGeometry(
      [[0.2, 0], [0.2, 0.08], [0.09, 0.18], [0.12, 0.26], [0.34, 0.56], [0.37, 0.72], [0.25, 0.8], [0.27, 0.86], [0.1, 1.0], [0.12, 1.08], [0.001, 1.3]]
        .map(([r, h]) => new THREE.Vector2(r, h)),
      14
    ), mats.creamStone, 0, 14.04, 5.0);
    const mvrSignMat = registerSign('MARTHA VAN RENSSELAER HALL', '#E6DFD3', '#231F20', 768, 96, 0.24);
    placeMesh(mvr, new THREE.BoxGeometry(13.2, 0.92, 0.16), mvrSignMat, 0, 10.3, 5.38, false);

    // Arch-clipped Georgian Palladian & tall forecourt windows flanking the portico (no square light cutout!)
    makeWindowGrid(mvr, mats.archedGlass, 2, 1, 9.0, 0, 2.1, 3.6, 0.28, -14.8, 6.2, 0.12, 0, mats.creamStone);
    makeWindowGrid(mvr, mats.archedGlass, 2, 1, 9.0, 0, 2.1, 3.6, 0.28, 14.8, 6.2, 0.12, 0, mats.creamStone);

    // Wide grounded granite entrance steps with triple bronze handrails & arched glazed doors
    addEntranceStoop(mvr, {
      x: 0,
      y: 0.0,
      z: 4.5,
      rotY: 0,
      width: 12.2,
      steps: 4,
      stepRise: 0.22,
      stepRun: 0.56,
      doorW: 4.8,
      doorH: 3.4,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.creamStone,
      glassMat: mats.archedGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addPlanter(mvr, -8.8, 0.05, 5.6, 2.2, 1.6, mats.limestone, mats.soil, mats.foliage);
    addPlanter(mvr, 8.8, 0.05, 5.6, 2.2, 1.6, mats.limestone, mats.soil, mats.foliage);
    addBench(mvr, -10.5, getH(mvrX - 10.5, mvrZ + 10.5) - mvrY, 10.5, 0, mats.wood, mats.jetBlack);
    addBench(mvr, 10.5, getH(mvrX + 10.5, mvrZ + 10.5) - mvrY, 10.5, 0, mats.wood, mats.jetBlack);
    anchors.mvrHall = new THREE.Vector3(mvrX, mvrY, mvrZ + 10);

    // Human Ecology Building (2011 LEED Platinum Glass-and-Zinc Wing) — North facade facing Beebe Lake (-Z)
    const hebX = 500.0;
    const hebZ = -304.1;
    const hebY = getH(hebX, hebZ - 2.0);
    const heb = new THREE.Group();
    heb.name = 'humanEcologyGlassZincWing';
    heb.position.set(hebX, hebY, hebZ);
    group.add(heb);

    // Standing-seam zinc roof cornice & cantilevered modern overhang atop y=12.5
    placeMesh(heb, new THREE.BoxGeometry(58.0, 0.95, 5.6), mats.zinc, 0, 12.6, 1.2);
    // Double-height reflective glass curtain-wall bay with vertical zinc fins & solar louvers
    placeMesh(heb, new THREE.BoxGeometry(44.0, 10.4, 0.55), mats.mullionGlass, 0, 6.4, -0.25, false);
    for (let zx = -21.0; zx <= 21.0; zx += 3.0) {
      placeMesh(heb, new THREE.BoxGeometry(0.26, 10.8, 0.95), mats.zinc, zx, 6.4, -0.45, false);
    }
    // Horizontal zinc solar brise-soleil louver bands at 2nd & 3rd floor spandrels
    for (const ly of [4.8, 8.8]) {
      placeMesh(heb, new THREE.BoxGeometry(44.6, 0.32, 1.45), mats.zinc, 0, ly, -0.75, false);
    }
    // Cantilevered zinc-and-steel North entrance canopy & grounded stone plaza
    placeMesh(heb, new THREE.BoxGeometry(14.8, 0.48, 4.6), mats.zinc, 0, 4.65, -2.3);
    for (const sx of [-6.4, 6.4]) {
      placeMesh(heb, new THREE.CylinderGeometry(0.2, 0.22, 4.6, 8), mats.steel, sx, 2.35, -4.1);
    }
    const hebSignMat = registerSign('HUMAN ECOLOGY BUILDING', '#262E36', '#FFFFFF', 640, 96, 0.28);
    placeMesh(heb, new THREE.BoxGeometry(11.4, 0.85, 0.16), hebSignMat, 0, 4.65, -4.68, false);
    addEntranceStoop(heb, {
      x: 0,
      y: 0.0,
      z: -0.5,
      rotY: Math.PI,
      width: 10.4,
      steps: 3,
      stepRise: 0.22,
      stepRun: 0.56,
      doorW: 4.8,
      doorH: 3.1,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.zinc,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addPlanter(heb, -8.4, 0.05, -4.8, 2.2, 1.5, mats.warmStone, mats.soil, mats.foliage);
    addPlanter(heb, 8.4, 0.05, -4.8, 2.2, 1.5, mats.warmStone, mats.soil, mats.foliage);
    addBikeRack(heb, 14.0, getH(hebX + 14.0, hebZ - 5.2) - hebY, -5.2, 0, 6, mats.steel, mats.concrete);
    anchors.humanEcology = new THREE.Vector3(hebX, hebY, hebZ - 6);
  }

  // =========================================================================
  // 23. CORSON-MUDD HALL (DALE R. CORSON & SEELEY G. MUDD HALL, 1982) — TOWER RD
  //     Mudd OSM:   x=[437.8, 486.3], z=[71.5, 101.0], h=12.9
  //     Corson OSM: x=[486.3, 542.1], z=[67.1, 128.3], h=12.9
  // =========================================================================
  {
    const cmx = 486.3;
    const cmz = 69.0;
    const cmy = getH(cmx, cmz - 2.0);
    const corsonMudd = new THREE.Group();
    corsonMudd.name = 'corsonMuddHallDetails';
    corsonMudd.position.set(cmx, cmy, cmz);
    group.add(corsonMudd);

    // Signature glass-and-brick connecting atrium entrance linking Mudd & Corson along Tower Rd (-Z)
    placeMesh(corsonMudd, new THREE.BoxGeometry(15.6, 11.4, 4.4), mats.mullionGlass, 0, 5.7, -1.6);
    // Flanking red-brown brick piers & precast concrete fascia band
    for (const px of [-7.6, 7.6]) {
      placeMesh(corsonMudd, new THREE.BoxGeometry(1.6, 12.6, 4.8), mats.redBrick, px, 6.2, -1.6);
    }
    placeMesh(corsonMudd, new THREE.BoxGeometry(17.8, 0.95, 5.4), mats.creamStone, 0, 12.2, -1.6);
    // Vertical steel atrium mullions
    for (let mx = -4.8; mx <= 4.8; mx += 2.4) {
      placeMesh(corsonMudd, new THREE.BoxGeometry(0.22, 11.4, 0.45), mats.steel, mx, 5.7, -3.85, false);
    }
    // Cantilevered precast entrance canopy over Tower Rd stoop
    placeMesh(corsonMudd, new THREE.BoxGeometry(13.6, 0.55, 3.6), mats.creamStone, 0, 4.6, -4.6);
    const cmSignMat = registerSign('CORSON-MUDD HALL · ECOLOGY & NEUROBIOLOGY', '#1A1E22', '#FFFFFF', 768, 96, 0.28);
    placeMesh(corsonMudd, new THREE.BoxGeometry(12.6, 0.88, 0.16), cmSignMat, 0, 4.6, -6.48, false);
    addEntranceStoop(corsonMudd, {
      x: 0,
      y: 0.0,
      z: -3.6,
      rotY: Math.PI,
      width: 9.8,
      steps: 3,
      stepRise: 0.22,
      stepRun: 0.56,
      doorW: 4.4,
      doorH: 3.1,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.steel,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addPlanter(corsonMudd, -7.8, 0.05, -5.8, 2.0, 1.5, mats.limestone, mats.soil, mats.foliage);
    addPlanter(corsonMudd, 7.8, 0.05, -5.8, 2.0, 1.5, mats.limestone, mats.soil, mats.foliage);
    addBikeRack(corsonMudd, -13.5, getH(cmx - 13.5, cmz - 5.5) - cmy, -5.5, 0, 6, mats.steel, mats.concrete);

    // Iconic rooftop glass research greenhouses atop Dale R. Corson Hall (h=12.9, center ~ x=514, z=84)
    const ghRoofY = getH(514.0, 84.0) - cmy + 12.9;
    const ghBaseX = 514.0 - cmx;
    const ghBaseZ = 84.0 - cmz;
    // Precast concrete parapet curb around rooftop greenhouse pad
    placeMesh(corsonMudd, new THREE.BoxGeometry(34.0, 0.8, 22.0), mats.creamStone, ghBaseX, ghRoofY + 0.35, ghBaseZ);
    // Two parallel gabled glasshouse bays with crisp white glazing ribs
    const ghGable = new THREE.Shape();
    ghGable.moveTo(-4.4, 0);
    ghGable.lineTo(4.4, 0);
    ghGable.lineTo(4.4, 2.4);
    ghGable.lineTo(0, 4.4);
    ghGable.lineTo(-4.4, 2.4);
    ghGable.closePath();
    const ghGeo = new THREE.ExtrudeGeometry(ghGable, { depth: 28.0, bevelEnabled: false });
    ghGeo.rotateY(Math.PI / 2);
    for (const goz of [-5.2, 5.2]) {
      placeMesh(corsonMudd, ghGeo, mats.greenhouseGlass, ghBaseX - 14.0, ghRoofY + 0.7, ghBaseZ + goz, false);
      placeMesh(corsonMudd, new THREE.BoxGeometry(28.4, 0.18, 0.22), mats.crispWhite, ghBaseX, ghRoofY + 5.12, ghBaseZ + goz, false);
      for (let rx = -12; rx <= 12; rx += 6) {
        placeMesh(corsonMudd, new THREE.BoxGeometry(0.16, 2.5, 8.95), mats.crispWhite, ghBaseX + rx, ghRoofY + 1.95, ghBaseZ + goz, false);
      }
    }
    anchors.corsonMudd = new THREE.Vector3(cmx, cmy, cmz - 6);
  }

  // =========================================================================
  // 24. COMSTOCK HALL (1985, LEVATICH & HOFFMAN — ENTOMOLOGY & BIOLOGY)
  //     OSM: x=[414.5, 450.0], z=[125.2, 203.5], h=9.1 (Garden Ave West facade)
  // =========================================================================
  {
    const cox = 414.5;
    const coz = 164.0;
    const coy = getH(cox - 2.0, coz);
    const comstock = new THREE.Group();
    comstock.name = 'comstockHallDetails';
    comstock.position.set(cox, coy, coz);
    group.add(comstock);

    const coCenterY = getH(432.0, 164.0) - coy;
    // Precast concrete roof cornice band & stepped 6-story upper mechanical/lab crown atop h=9.1
    placeMesh(comstock, new THREE.BoxGeometry(29.5, 0.75, 76.0), mats.creamStone, 15.2, coCenterY + 9.25, 0);
    placeMesh(comstock, new THREE.BoxGeometry(22.0, 3.2, 54.0), mats.redBrick, 15.5, coCenterY + 11.1, 0);
    placeMesh(comstock, new THREE.BoxGeometry(22.8, 0.65, 54.8), mats.creamStone, 15.5, coCenterY + 12.9, 0);
    // Louvered dark-bronze mechanical screens along the upper crown
    placeMesh(comstock, new THREE.BoxGeometry(0.35, 1.8, 44.0), mats.darkBronzeSpandrel, 4.45, coCenterY + 11.1, 0, false);
    placeMesh(comstock, new THREE.BoxGeometry(0.35, 1.8, 44.0), mats.darkBronzeSpandrel, 26.55, coCenterY + 11.1, 0, false);

    // Recessed Garden Ave West entrance vestibule (-X) with cantilevered precast canopy
    placeMesh(comstock, new THREE.BoxGeometry(4.2, 0.55, 13.4), mats.creamStone, -2.0, 4.7, 0);
    for (const pz of [-6.0, 6.0]) {
      placeMesh(comstock, new THREE.BoxGeometry(1.4, 8.8, 1.6), mats.redBrick, -1.8, 4.4, pz);
    }
    // Tall vertical glazed stair-tower accent above the West entrance
    placeMesh(comstock, new THREE.BoxGeometry(0.42, 4.2, 9.6), mats.mullionGlass, -0.15, 7.1, 0, false);
    const coSignMat = registerSign('COMSTOCK HALL · ENTOMOLOGY', '#1A1E22', '#FFFFFF', 640, 96, 0.28);
    placeMesh(comstock, new THREE.BoxGeometry(0.16, 0.88, 11.0), coSignMat, -4.18, 4.7, 0, false);
    addEntranceStoop(comstock, {
      x: -0.2,
      y: 0.0,
      z: 0,
      rotY: -Math.PI / 2,
      width: 9.6,
      steps: 3,
      stepRise: 0.22,
      stepRun: 0.56,
      doorW: 4.2,
      doorH: 3.0,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.darkConcrete,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addPlanter(comstock, -4.6, 0.05, -7.2, 1.6, 2.0, mats.limestone, mats.soil, mats.foliage);
    addPlanter(comstock, -4.6, 0.05, 7.2, 1.6, 2.0, mats.limestone, mats.soil, mats.foliage);
    addBikeRack(comstock, -5.2, getH(cox - 5.2, coz + 12.5) - coy, 12.5, Math.PI / 2, 6, mats.steel, mats.concrete);
    anchors.comstockHall = new THREE.Vector3(cox - 5, coy, coz);
  }

  // =========================================================================
  // 25. EMERSON HALL (1968, ULRICH FRANZEN — PAIRED WITH BRADFIELD HALL)
  //     OSM: x=[692.8, 745.7], z=[-54.9, -4.8], h=12.5 (Mann Dr North facade)
  // =========================================================================
  {
    const emx = 711.0;
    const emz = -54.9;
    const emy = getH(emx, emz - 2.0);
    const emerson = new THREE.Group();
    emerson.name = 'emersonHallDetails';
    emerson.position.set(emx, emy, emz);
    group.add(emerson);

    // Compute campusBuilder's exact 3-story roof datum from Emerson's L-shaped OSM polygon maxH (~29.98m)
    let emMaxH = -Infinity;
    for (const [rx, rz] of [
      [745.74, -9.74], [745.69, -35.10], [741.76, -35.10], [741.73, -50.51],
      [729.20, -50.49], [729.19, -54.92], [692.85, -54.87], [692.84, -39.80],
      [692.86, -30.02], [724.76, -30.06], [724.80, -4.79], [734.26, -4.80],
      [734.25, -9.71], [743.50, -9.72],
    ]) {
      emMaxH = Math.max(emMaxH, getH(rx, rz));
    }
    const emEaveY = emMaxH + 10.95 - emy; // world ~40.93m
    const emPentY = emEaveY + 0.76;       // world ~41.69m
    // Franzen precast concrete parapet coping & continuous upper ribbon clerestory along Mann Dr (-Z)
    placeMesh(emerson, new THREE.BoxGeometry(36.3, 0.78, 1.4), mats.creamStone, 0, emEaveY + 0.3, 0.6);
    placeMesh(emerson, new THREE.BoxGeometry(33.0, 2.1, 0.32), mats.mullionGlass, 0, 9.2, -0.15, false);
    placeMesh(emerson, new THREE.BoxGeometry(33.6, 0.45, 0.55), mats.darkBronzeSpandrel, 0, 10.35, -0.2, false);
    placeMesh(emerson, new THREE.BoxGeometry(33.6, 0.45, 0.55), mats.creamStone, 0, 8.05, -0.2, false);

    // Mid-century cantilevered concrete entrance canopy & Franzen brick flanking piers facing Mann Dr
    placeMesh(emerson, new THREE.BoxGeometry(12.6, 0.55, 4.2), mats.concrete, 0, 4.75, -2.0);
    for (const px of [-5.6, 5.6]) {
      placeMesh(emerson, new THREE.BoxGeometry(1.3, 4.8, 1.6), mats.bradfieldBrick, px, 2.4, -3.2);
    }
    const emSignMat = registerSign('EMERSON HALL · PLANT BREEDING', '#1A1E22', '#FFFFFF', 640, 96, 0.28);
    placeMesh(emerson, new THREE.BoxGeometry(10.6, 0.85, 0.16), emSignMat, 0, 4.75, -4.18, false);
    addEntranceStoop(emerson, {
      x: 0,
      y: 0.0,
      z: -0.4,
      rotY: Math.PI,
      width: 9.0,
      steps: 3,
      stepRise: 0.22,
      stepRun: 0.55,
      doorW: 4.2,
      doorH: 3.0,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.darkConcrete,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
      centerRail: true,
    });
    addPlanter(emerson, -7.2, 0.05, -4.2, 2.0, 1.5, mats.limestone, mats.soil, mats.foliage);
    addPlanter(emerson, 7.2, 0.05, -4.2, 2.0, 1.5, mats.limestone, mats.soil, mats.foliage);

    // West structural piers & parapet trimmed to north-wing west face z=[-54.9..-30.0] (lx=-18.15, wz=3..23)
    for (let wz = 3.0; wz <= 23.01; wz += 5.0) {
      const pGnd = getH(emx - 18.15, emz + wz) - emy;
      const pH = Math.max(10.0, emEaveY - pGnd + 0.4);
      placeMesh(emerson, new THREE.BoxGeometry(0.95, pH, 1.15), mats.bradfieldBrick, -18.15, pGnd + pH * 0.5, wz);
      placeMesh(emerson, new THREE.BoxGeometry(1.1, 0.45, 1.3), mats.creamStone, -18.15, emEaveY + 0.4, wz);
    }
    placeMesh(emerson, new THREE.BoxGeometry(1.15, 0.65, 25.0), mats.creamStone, -18.15, emEaveY + 0.35, 12.5);

    // South structural piers & parapet trimmed to real stepped east-wing south faces:
    // West sub-face x=[724.8..734.26], z=-4.80 (lz=50.1) & East sub-face x=[734.25..745.74], z=-9.72 (lz=45.18)
    for (const sx of [14.6, 18.8, 22.8]) {
      const pGnd = getH(emx + sx, emz + 50.1) - emy;
      const pH = Math.max(10.0, emEaveY - pGnd + 0.4);
      placeMesh(emerson, new THREE.BoxGeometry(1.15, pH, 0.95), mats.bradfieldBrick, sx, pGnd + pH * 0.5, 50.1);
      placeMesh(emerson, new THREE.BoxGeometry(1.3, 0.45, 1.1), mats.creamStone, sx, emEaveY + 0.4, 50.1);
    }
    placeMesh(emerson, new THREE.BoxGeometry(9.5, 0.65, 1.15), mats.creamStone, 18.55, emEaveY + 0.35, 50.1);
    for (const sx of [24.5, 29.2, 33.8]) {
      const pGnd = getH(emx + sx, emz + 45.18) - emy;
      const pH = Math.max(10.0, emEaveY - pGnd + 0.4);
      placeMesh(emerson, new THREE.BoxGeometry(1.15, pH, 0.95), mats.bradfieldBrick, sx, pGnd + pH * 0.5, 45.18);
      placeMesh(emerson, new THREE.BoxGeometry(1.3, 0.45, 1.1), mats.creamStone, sx, emEaveY + 0.4, 45.18);
    }
    placeMesh(emerson, new THREE.BoxGeometry(11.4, 0.65, 1.15), mats.creamStone, 29.0, emEaveY + 0.35, 45.18);

    // Inner-L courtyard structural piers along recessed north-wing south wall (z=-30.04, x=696..722) & east-wing west wall (x=724.78, z=-27..-8)
    for (let cx = -15.0; cx <= 11.01; cx += 6.5) {
      const pGnd = getH(emx + cx, emz + 24.86) - emy;
      const pH = Math.max(10.0, emEaveY - pGnd + 0.4);
      placeMesh(emerson, new THREE.BoxGeometry(1.15, pH, 0.95), mats.bradfieldBrick, cx, pGnd + pH * 0.5, 24.86);
      placeMesh(emerson, new THREE.BoxGeometry(1.3, 0.45, 1.1), mats.creamStone, cx, emEaveY + 0.4, 24.86);
    }
    placeMesh(emerson, new THREE.BoxGeometry(31.8, 0.65, 1.15), mats.creamStone, -2.2, emEaveY + 0.35, 24.86);
    for (let cz = 27.9; cz <= 46.91; cz += 6.3) {
      const pGnd = getH(emx + 13.78, emz + cz) - emy;
      const pH = Math.max(10.0, emEaveY - pGnd + 0.4);
      placeMesh(emerson, new THREE.BoxGeometry(0.95, pH, 1.15), mats.bradfieldBrick, 13.78, pGnd + pH * 0.5, cz);
      placeMesh(emerson, new THREE.BoxGeometry(1.1, 0.45, 1.3), mats.creamStone, 13.78, emEaveY + 0.4, cz);
    }
    placeMesh(emerson, new THREE.BoxGeometry(1.15, 0.65, 25.2), mats.creamStone, 13.78, emEaveY + 0.35, 37.5);

    // Brutalist concrete rooftop mechanical penthouse, louver screens & twin lab exhaust stacks seated at emPentY inside north wing (world 716.0, -42.5)
    const pentLx = 5.0;
    const pentLz = 12.4;
    placeMesh(emerson, new THREE.BoxGeometry(15.6, 2.9, 9.6), mats.concrete, pentLx, emPentY + 1.45, pentLz);
    placeMesh(emerson, new THREE.BoxGeometry(16.2, 0.32, 10.2), mats.creamStone, pentLx, emPentY + 3.05, pentLz);
    for (let ly = 0.65; ly <= 2.45; ly += 0.45) {
      placeMesh(emerson, new THREE.BoxGeometry(12.8, 0.16, 0.16), mats.darkConcrete, pentLx, emPentY + ly, pentLz + 4.88, false);
      placeMesh(emerson, new THREE.BoxGeometry(12.8, 0.16, 0.16), mats.darkConcrete, pentLx, emPentY + ly, pentLz - 4.88, false);
    }
    for (const sx of [pentLx - 3.8, pentLx + 3.8]) {
      placeMesh(emerson, new THREE.CylinderGeometry(0.45, 0.54, 3.6, 10), mats.barrelMetal, sx, emPentY + 4.8, pentLz);
    }

    // Grounded elevated brick-and-concrete terrace link from Emerson South (z=-4.5) toward Bradfield North plinth (z=5.5, x=720..732)
    const linkLocalX = 15.0; // world x=726.0 (x=720..732)
    const linkLocalZ = 55.4; // world z=+0.5 (z=-4.5..+5.5)
    let linkMinDem = Infinity;
    for (const lx of [720.0, 732.0]) {
      for (const lz of [-4.5, 5.5]) {
        linkMinDem = Math.min(linkMinDem, getH(lx, lz));
      }
    }
    const linkGndY = getH(emx + linkLocalX, emz + linkLocalZ) - emy;
    const linkBaseTop = linkGndY + 0.45;
    const linkBaseBot = (linkMinDem - 0.8) - emy;
    const linkBaseH = linkBaseTop - linkBaseBot;
    placeMesh(emerson, new THREE.BoxGeometry(12.0, linkBaseH, 10.4), mats.darkConcrete, linkLocalX, (linkBaseTop + linkBaseBot) * 0.5, linkLocalZ);
    placeMesh(emerson, new THREE.BoxGeometry(12.2, 0.24, 10.6), mats.concrete, linkLocalX, linkGndY + 0.55, linkLocalZ);
    for (const side of [-1, 1]) {
      placeMesh(emerson, new THREE.BoxGeometry(0.65, 1.05, 10.4), mats.bradfieldBrick, linkLocalX + side * 5.75, linkGndY + 1.15, linkLocalZ);
      placeMesh(emerson, new THREE.BoxGeometry(0.8, 0.16, 10.55), mats.creamStone, linkLocalX + side * 5.75, linkGndY + 1.74, linkLocalZ);
    }

    anchors.emersonHall = new THREE.Vector3(emx, emy, emz - 5);
  }

  // =========================================================================
  // 26. CORNELL BOTANIC GARDENS — BRIAN C. NEVIN WELCOME CENTER (2011) &
  //     FINGER LAKES STONE GARDEN WALLS (Open parcel 778..824, -142..-106)
  // =========================================================================
  {
    const bgx = 801.0;
    const bgz = -124.0;
    const bgy = getH(bgx, bgz);
    const botanic = new THREE.Group();
    botanic.name = 'cornellBotanicGardensNevin';
    botanic.position.set(bgx, bgy, bgz);
    group.add(botanic);

    // Local Finger Lakes limestone terraced base extended downward to minCornerDEM - 1.2m (~9.0m world) across the 9.7m slope
    let nevinMinH = Infinity;
    for (const sx of [-12.0, 12.0]) {
      for (const sz of [-6.0, 10.0]) {
        nevinMinH = Math.min(nevinMinH, getH(bgx + sx, bgz + sz));
      }
    }
    const plinthTop = 0.40;
    const plinthBot = (nevinMinH - 1.2) - bgy;
    const plinthH = plinthTop - plinthBot;
    placeScaledBox(botanic, 24.0, plinthH, 16.0, mats.warmStone, 0, (plinthTop + plinthBot) * 0.5, 2.0, 2.4);
    // Stepped uphill retaining cheek wall along the south/SW hillside edge (DEM up to 17.46m)
    const addSteppedRetainingCheek = (x1, z1, x2, z2, thickness, hAboveDem) => {
      const dist = Math.hypot(x2 - x1, z2 - z1);
      const segs = Math.max(1, Math.round(dist / 3.5));
      const isAlongX = Math.abs(x2 - x1) >= Math.abs(z2 - z1);
      for (let i = 0; i < segs; i++) {
        const t0 = i / segs;
        const t1 = (i + 1) / segs;
        const ax = x1 + (x2 - x1) * t0;
        const az = z1 + (z2 - z1) * t0;
        const bx = x1 + (x2 - x1) * t1;
        const bz = z1 + (z2 - z1) * t1;
        const h0 = getH(bgx + ax, bgz + az);
        const h1 = getH(bgx + bx, bgz + bz);
        const segTop = (Math.max(h0, h1) + hAboveDem) - bgy;
        const segBot = Math.min(plinthTop - 0.5, (Math.min(h0, h1) - 0.8) - bgy);
        const segH = segTop - segBot;
        const mx = (ax + bx) * 0.5;
        const mz = (az + bz) * 0.5;
        const segLen = dist / segs + 0.08;
        const sx = isAlongX ? segLen : thickness;
        const sz = isAlongX ? thickness : segLen;
        placeMesh(botanic, new THREE.BoxGeometry(sx, segH, sz), mats.warmStone, mx, (segTop + segBot) * 0.5, mz);
        placeMesh(botanic, new THREE.BoxGeometry(sx + 0.16, 0.18, sz + 0.16), mats.creamStone, mx, segTop + 0.09, mz);
      }
    };
    addSteppedRetainingCheek(-12.0, 10.2, 12.0, 10.2, 0.85, 0.55);
    addSteppedRetainingCheek(-12.2, 2.0, -12.2, 10.2, 0.85, 0.55);
    // Nevin Welcome Center 2-story glass-and-ipe-wood pavilion (Baird Sampson Neuert, 2011)
    placeMesh(botanic, new THREE.BoxGeometry(19.6, 6.8, 12.2), mats.mullionGlass, 0, 3.8, 2.0);
    // Interior/rear Finger Lakes stone feature wall anchoring the pavilion into the garden slope (size-consistent UVs)
    placeScaledBox(botanic, 20.6, 7.4, 2.4, mats.warmStone, 0, 4.1, 7.2, 2.4);
    // Vertical warm ipe-wood sun louvers wrapping the South & West/East glass facades
    for (let lx = -9.0; lx <= 9.0; lx += 1.5) {
      if (Math.abs(lx) < 3.2) continue; // Keep center entrance doors open
      placeMesh(botanic, new THREE.BoxGeometry(0.18, 6.8, 0.55), mats.wood, lx, 3.8, -4.25, false);
    }
    for (let lz = -3.0; lz <= 6.0; lz += 1.8) {
      placeMesh(botanic, new THREE.BoxGeometry(0.55, 6.8, 0.18), mats.wood, -9.95, 3.8, lz, false);
      placeMesh(botanic, new THREE.BoxGeometry(0.55, 6.8, 0.18), mats.wood, 9.95, 3.8, lz, false);
    }
    // Cantilevered overhanging dark-steel roof with warm ipe-wood timber soffit, multi-tone planted green roof, clerestories & stone hearth chimney
    placeMesh(botanic, new THREE.BoxGeometry(24.8, 0.52, 16.8), mats.slateRoof, 0, 7.62, 1.4);
    placeMesh(botanic, new THREE.BoxGeometry(24.4, 0.16, 16.4), mats.wood, 0, 7.28, 1.4, false);
    placeMesh(botanic, new THREE.BoxGeometry(23.4, 0.42, 15.2), mats.foliage, 0, 8.05, 1.4);
    // Multi-tone sedum & native meadow green-roof planting patches
    for (const [gx, gz, gw, gd] of [
      [-6.5, -2.5, 7.5, 5.2],
      [5.8, -1.8, 8.2, 5.6],
      [-2.0, 4.2, 9.6, 4.8],
      [7.4, 4.6, 5.2, 4.0],
    ]) {
      placeMesh(botanic, new THREE.BoxGeometry(gw, 0.24, gd), mats.foliageLight, gx, 8.28, gz, false);
    }
    // 2 raised glazed clerestory daylighting monitors rising through the green roof
    for (const mx of [-5.4, 5.4]) {
      placeMesh(botanic, new THREE.BoxGeometry(6.8, 1.45, 3.4), mats.mullionGlass, mx, 8.95, 1.2, false);
      placeMesh(botanic, new THREE.BoxGeometry(7.5, 0.26, 4.1), mats.slateRoof, mx, 9.75, 1.2);
      placeMesh(botanic, new THREE.BoxGeometry(7.2, 0.1, 3.8), mats.wood, mx, 9.58, 1.2, false);
    }
    // Finger Lakes stone hearth chimney rising through the planted roof
    placeMesh(botanic, new THREE.BoxGeometry(2.2, 7.2, 1.85), mats.warmStone, 8.4, 7.6, 5.6);
    placeMesh(botanic, new THREE.BoxGeometry(2.45, 0.26, 2.1), mats.creamStone, 8.4, 11.28, 5.6);
    placeMesh(botanic, new THREE.BoxGeometry(1.1, 0.35, 0.9), mats.steel, 8.4, 11.55, 5.6, false);

    // 4 pairs of angled dark-steel V-columns supporting the cantilevered North (-Z) entrance overhang
    const nevinUp = new THREE.Vector3(0, 1, 0);
    for (const vx of [-9.6, -4.6, 4.6, 9.6]) {
      const vz = -5.85;
      const footY = getH(bgx + vx, bgz + vz) - bgy;
      placeMesh(botanic, new THREE.BoxGeometry(0.75, 1.2, 0.75), mats.warmStone, vx, footY - 0.3, vz);
      // Dark-steel pin-joint clevis shoe, anchor baseplate & bronze clevis pin at footY+0.25
      placeMesh(botanic, new THREE.BoxGeometry(0.58, 0.07, 0.58), mats.steel, vx, footY + 0.31, vz, false);
      for (const ez of [-0.14, 0.14]) {
        placeMesh(botanic, new THREE.BoxGeometry(0.34, 0.34, 0.06), mats.steel, vx, footY + 0.48, vz + ez, false);
      }
      const cPin = placeMesh(botanic, new THREE.CylinderGeometry(0.055, 0.055, 0.38, 8), mats.bronze, vx, footY + 0.50, vz, false);
      cPin.rotation.x = Math.PI / 2;
      const basePt = new THREE.Vector3(vx, footY + 0.25, vz);
      for (const side of [-1, 1]) {
        const topPt = new THREE.Vector3(vx + side * 0.95, 7.25, vz);
        const dir = new THREE.Vector3().subVectors(topPt, basePt);
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, dir.length(), 8), mats.steel);
        strut.position.copy(basePt).add(topPt).multiplyScalar(0.5);
        strut.quaternion.setFromUnitVectors(nevinUp, dir.normalize());
        strut.castShadow = true;
        strut.receiveShadow = true;
        botanic.add(strut);
      }
    }

    // Copper rainwater scuppers & vertical rain-chain drops at cantilevered roof corners (x=±12.1, z=-6.9)
    const rcCupGeo = new THREE.CylinderGeometry(0.11, 0.045, 0.16, 8);
    for (const sx of [-12.1, 12.1]) {
      const sz = -6.9;
      placeMesh(botanic, new THREE.BoxGeometry(0.32, 0.24, 0.58), mats.copper, sx, 7.42, sz - 0.18);
      const rcG = getH(bgx + sx, bgz + sz - 0.36) - bgy;
      const rcTop = 7.30;
      const rcBot = rcG + 0.12;
      const rcH = Math.max(0.8, rcTop - rcBot);
      placeMesh(botanic, new THREE.CylinderGeometry(0.018, 0.018, rcH, 6), mats.copper, sx, (rcTop + rcBot) * 0.5, sz - 0.36, false);
      const cupCount = Math.max(3, Math.floor(rcH / 0.42));
      const cupInst = new THREE.InstancedMesh(rcCupGeo, mats.copper, cupCount);
      for (let ci = 0; ci < cupCount; ci++) {
        const cy = rcTop - 0.18 - (ci / Math.max(1, cupCount - 1)) * (rcH - 0.32);
        gDummy.position.set(sx, cy, sz - 0.36);
        gDummy.rotation.set(0, 0, 0);
        gDummy.scale.set(1, 1, 1);
        gDummy.updateMatrix();
        cupInst.setMatrixAt(ci, gDummy.matrix);
      }
      cupInst.instanceMatrix.needsUpdate = true;
      botanic.add(cupInst);
      // Grounded stone splash basin sunk -0.35m below terrain
      placeMesh(botanic, new THREE.BoxGeometry(0.76, 0.48, 0.76), mats.warmStone, sx, rcG - 0.11, sz - 0.36);
      placeMesh(botanic, new THREE.BoxGeometry(0.56, 0.06, 0.56), mats.soil, sx, rcG + 0.14, sz - 0.36, false);
    }

    // Two dry-laid Finger Lakes stone garden bench plinths & angled cast-bronze botanical bed-marker plaques
    for (const side of [-1, 1]) {
      const bx = side * 4.3;
      const bz = -10.4;
      const bg = getH(bgx + bx, bgz + bz) - bgy;
      const bTop = bg + 0.46;
      const bBot = bg - 0.40;
      placeScaledBox(botanic, 2.15, bTop - bBot, 0.82, mats.warmStone, bx, (bTop + bBot) * 0.5, bz, 2.0);
      placeMesh(botanic, new THREE.BoxGeometry(2.30, 0.10, 0.94), mats.creamStone, bx, bTop + 0.05, bz);

      const mx = side * 3.8;
      const mz = -8.6;
      const mg = getH(bgx + mx, bgz + mz) - bgy;
      placeMesh(botanic, new THREE.BoxGeometry(0.26, 0.46, 0.26), mats.warmStone, mx, mg - 0.17, mz);
      placeMesh(botanic, new THREE.BoxGeometry(0.08, 0.96, 0.08), mats.steel, mx, mg + 0.08, mz, false);
      const plaque = placeMesh(botanic, new THREE.BoxGeometry(0.46, 0.28, 0.04), mats.bronze, mx, mg + 0.58, mz, false);
      plaque.rotation.x = -0.62;
    }

    // Entrance fascia sign & grounded terrace steps facing Forest Home Dr (-Z)
    const bgEntryY = getH(bgx, bgz - 5.2) - bgy;
    const bgSignMat = registerSign('BOTANIC GARDENS · NEVIN CENTER', '#2B3A2C', '#F4F1EA', 768, 96, 0.28);
    placeMesh(botanic, new THREE.BoxGeometry(15.2, 0.88, 0.16), bgSignMat, 0, 7.55, -7.08, false);
    addEntranceStoop(botanic, {
      x: 0,
      y: bgEntryY,
      z: -4.2,
      rotY: Math.PI,
      width: 8.6,
      steps: 3,
      stepRise: 0.22,
      stepRun: 0.56,
      doorW: 4.0,
      doorH: 2.9,
      stepMat: mats.graniteStep,
      railMat: mats.bronze,
      frameMat: mats.wood,
      glassMat: mats.mullionGlass,
      lampMat: mats.warmLamp,
    });

    // Dry-laid Finger Lakes stone garden walls stepped in ~3.5m terrain-following segments across the 9.7m slope
    const addStoneWall = (wx, wz, lenX, lenZ, h = 1.15) => {
      const isAlongX = lenX >= lenZ;
      const totalLen = isAlongX ? lenX : lenZ;
      const thickness = isAlongX ? lenZ : lenX;
      const segs = Math.max(1, Math.round(totalLen / 3.5));
      const stepLen = totalLen / segs;
      for (let i = 0; i < segs; i++) {
        const off0 = -totalLen * 0.5 + i * stepLen;
        const off1 = off0 + stepLen;
        const ax = isAlongX ? wx + off0 : wx;
        const az = isAlongX ? wz : wz + off0;
        const bx = isAlongX ? wx + off1 : wx;
        const bz = isAlongX ? wz : wz + off1;
        const h0 = getH(bgx + ax, bgz + az);
        const h1 = getH(bgx + bx, bgz + bz);
        const wallTop = (Math.max(h0, h1) + h) - bgy;
        const wallBot = (Math.min(h0, h1) - 0.6) - bgy;
        const wallH = wallTop - wallBot;
        const mx = (ax + bx) * 0.5;
        const mz = (az + bz) * 0.5;
        const sx = isAlongX ? stepLen + 0.06 : thickness;
        const sz = isAlongX ? thickness : stepLen + 0.06;
        placeScaledBox(botanic, sx, wallH, sz, mats.warmStone, mx, (wallTop + wallBot) * 0.5, mz, 2.4);
        placeMesh(botanic, new THREE.BoxGeometry(sx + 0.22, 0.16, sz + 0.22), mats.creamStone, mx, wallTop + 0.08, mz);
        placeMesh(botanic, new THREE.BoxGeometry(sx + 0.1, 0.08, sz + 0.1), mats.limestone, mx, wallTop + 0.19, mz, false);
        // Vertical dry-stone joint relief pier at segment boundary
        if (i > 0) {
          const jx = isAlongX ? ax : mx;
          const jz = isAlongX ? mz : az;
          placeMesh(botanic, new THREE.BoxGeometry(isAlongX ? 0.12 : thickness + 0.12, wallH + 0.06, isAlongX ? thickness + 0.12 : 0.12), mats.darkConcrete, jx, (wallTop + wallBot) * 0.5, jz, false);
        }
      }
    };
    // North perimeter stone garden walls with central gateway opening
    addStoneWall(-12.5, -15.5, 13.0, 0.85, 1.1);
    addStoneWall(12.5, -15.5, 13.0, 0.85, 1.1);
    // West & East flanking stone garden walls
    addStoneWall(-18.6, -5.5, 0.85, 20.5, 1.1);
    addStoneWall(18.6, -5.5, 0.85, 20.5, 1.1);
    // Twin stone gateway piers framing the Botanic Gardens entrance on Forest Home Dr + bronze heritage plaques
    for (const gx of [-5.8, 5.8]) {
      const gy = getH(bgx + gx, bgz - 15.5) - bgy;
      placeMesh(botanic, new THREE.BoxGeometry(1.35, 3.0, 1.35), mats.warmStone, gx, gy + 0.9, -15.5);
      placeMesh(botanic, new THREE.BoxGeometry(1.55, 0.24, 1.55), mats.creamStone, gx, gy + 2.48, -15.5);
      placeMesh(botanic, new THREE.BoxGeometry(0.62, 0.42, 0.05), mats.bronze, gx, gy + 1.35, -16.19, false);
    }

    // Stepped Finger Lakes limestone entry terrace, retaining seat-curbs & bioswale strip (z = -4.5..-7.8)
    const terraceY = getH(bgx, bgz - 6.15) - bgy;
    placeMesh(botanic, new THREE.BoxGeometry(22.0, 2.6, 3.3), mats.warmStone, 0, terraceY - 1.25, -6.15);
    placeMesh(botanic, new THREE.BoxGeometry(22.3, 0.14, 3.55), mats.creamStone, 0, terraceY + 0.08, -6.15, false);
    for (const side of [-1, 1]) {
      // Low limestone retaining seat-curbs flanking the central entrance stoop
      placeMesh(botanic, new THREE.BoxGeometry(6.2, 0.62, 0.56), mats.warmStone, side * 7.8, terraceY + 0.38, -7.65);
      placeMesh(botanic, new THREE.BoxGeometry(6.35, 0.12, 0.66), mats.creamStone, side * 7.8, terraceY + 0.72, -7.65, false);
      placeMesh(botanic, new THREE.BoxGeometry(0.56, 0.62, 3.1), mats.warmStone, side * 10.75, terraceY + 0.38, -6.15);
      placeMesh(botanic, new THREE.BoxGeometry(0.66, 0.12, 3.25), mats.creamStone, side * 10.75, terraceY + 0.72, -6.15, false);
      // Bioswale rain-garden sedge & river-stone strip fronting the terrace + raised stone planting-bed curbing
      const swaleY = getH(bgx + side * 7.6, bgz - 8.55) - bgy;
      placeMesh(botanic, new THREE.BoxGeometry(5.6, 0.6, 1.05), mats.soil, side * 7.6, swaleY - 0.24, -8.55, false);
      placeMesh(botanic, new THREE.BoxGeometry(5.85, 0.24, 0.16), mats.wood, side * 7.6, swaleY + 0.06, -9.12, false);
      placeMesh(botanic, new THREE.BoxGeometry(5.96, 0.16, 0.26), mats.limestone, side * 7.6, swaleY - 0.06, -9.12, false);
      placeMesh(botanic, new THREE.BoxGeometry(0.22, 0.26, 1.24), mats.limestone, side * 7.6 - 2.9, swaleY + 0.02, -8.55, false);
      placeMesh(botanic, new THREE.BoxGeometry(0.22, 0.26, 1.24), mats.limestone, side * 7.6 + 2.9, swaleY + 0.02, -8.55, false);
      for (let si = -2; si <= 2; si++) {
        const tuft = placeMesh(
          botanic,
          new THREE.DodecahedronGeometry(0.36, 0),
          si % 2 === 0 ? mats.foliage : mats.foliageLight,
          side * 7.6 + si * 1.05,
          swaleY + 0.18,
          -8.55,
          false
        );
        tuft.scale.set(1.2, 0.7, 0.9);
      }
    }

    // 4 low bronze/steel garden path bollards flanking the walkway pavers (0 PointLights)
    const bollardPostGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.92, 8);
    const bollardLensGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.18, 8);
    const bollardCapGeo = new THREE.ConeGeometry(0.15, 0.1, 8);
    const bollardHaloGeo = new THREE.SphereGeometry(0.42, 8, 6);
    for (const bx of [-2.4, 2.4]) {
      for (const bz of [-7.2, -12.8]) {
        const bly = getH(bgx + bx, bgz + bz) - bgy;
        placeMesh(botanic, new THREE.BoxGeometry(0.36, 0.5, 0.36), mats.warmStone, bx, bly - 0.18, bz, false);
        placeMesh(botanic, bollardPostGeo, mats.bronze, bx, bly + 0.48, bz);
        placeMesh(botanic, bollardLensGeo, mats.warmLamp, bx, bly + 0.96, bz, false);
        placeMesh(botanic, bollardCapGeo, mats.steel, bx, bly + 1.1, bz, false);
        placeMesh(botanic, bollardHaloGeo, sconceHaloMat, bx, bly + 0.96, bz, false);
      }
    }

    // Geometric herb garden planting beds with stepped second stone tier & single InstancedMesh seasonal perennials
    const bedCoords = [
      [-10.2, -10.2],
      [10.2, -10.2],
      [-11.8, -3.2],
      [11.8, -3.2],
    ];
    const perennialPalette = [
      new THREE.Color(0x9a7ad6), // lavender
      new THREE.Color(0xe8b923), // goldenrod
      new THREE.Color(0xc82838), // crimson bee balm
      new THREE.Color(0xf5eedc), // cream
    ];
    const perennialMatrices = [];
    const perennialColors = [];
    const tmpPerennialMat4 = new THREE.Matrix4();
    const tmpPerennialScale = new THREE.Vector3();
    const tmpPerennialPos = new THREE.Vector3();
    const tmpPerennialQuat = new THREE.Quaternion();
    for (let bi = 0; bi < bedCoords.length; bi++) {
      const [bx, bz] = bedCoords[bi];
      const by = getH(bgx + bx, bgz + bz) - bgy;
      // Lower stone tier
      placeMesh(botanic, new THREE.BoxGeometry(5.6, 1.2, 3.6), mats.warmStone, bx, by - 0.3, bz);
      placeMesh(botanic, new THREE.BoxGeometry(5.76, 0.1, 3.76), mats.creamStone, bx, by + 0.32, bz, false);
      placeMesh(botanic, new THREE.BoxGeometry(5.0, 0.25, 3.0), mats.soil, bx, by + 0.28, bz, false);
      // Stepped upper stone tier
      placeMesh(botanic, new THREE.BoxGeometry(3.8, 0.52, 2.15), mats.warmStone, bx, by + 0.58, bz);
      placeMesh(botanic, new THREE.BoxGeometry(3.94, 0.09, 2.28), mats.creamStone, bx, by + 0.86, bz, false);
      placeMesh(botanic, new THREE.BoxGeometry(3.4, 0.16, 1.75), mats.soil, bx, by + 0.85, bz, false);
      for (let oi = 0; oi < 3; oi++) {
        const ox = (oi - 1) * 1.15;
        const bushMat = oi === 1 ? mats.foliageLight : mats.foliage;
        const bush = placeMesh(botanic, new THREE.DodecahedronGeometry(0.68, 1), bushMat, bx + ox, by + 1.28, bz);
        bush.scale.set(1.12, 0.72, 1.0);
      }
      // Collect perennial flower clusters around both lower and upper tiers
      for (let fi = 0; fi < 14; fi++) {
        const isUpper = fi < 6;
        const angle = (fi / (isUpper ? 6 : 8)) * Math.PI * 2 + bi * 0.7;
        const rx = isUpper ? 1.25 : 2.1;
        const rz = isUpper ? 0.58 : 1.18;
        const fx = bx + Math.cos(angle) * rx;
        const fz = bz + Math.sin(angle) * rz;
        const fy = by + (isUpper ? 1.12 : 0.58) + ((fi * 3) % 3) * 0.06;
        const s = isUpper ? 0.26 : 0.22;
        tmpPerennialPos.set(fx, fy, fz);
        tmpPerennialScale.set(s * 1.2, s * 0.85, s * 1.2);
        tmpPerennialMat4.compose(tmpPerennialPos, tmpPerennialQuat, tmpPerennialScale);
        perennialMatrices.push(tmpPerennialMat4.clone());
        perennialColors.push(perennialPalette[(bi + fi) % perennialPalette.length]);
      }
    }
    if (perennialMatrices.length > 0) {
      const perennialInst = new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(1.0, 0),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.02 }),
        perennialMatrices.length
      );
      for (let i = 0; i < perennialMatrices.length; i++) {
        perennialInst.setMatrixAt(i, perennialMatrices[i]);
        perennialInst.setColorAt(i, perennialColors[i]);
      }
      perennialInst.instanceMatrix.needsUpdate = true;
      if (perennialInst.instanceColor) perennialInst.instanceColor.needsUpdate = true;
      botanic.add(perennialInst);
    }

    // Robison Herb Garden central octagonal limestone terrace ring & bronze sundial centerpiece (local x=0, z=-10.2)
    const sundialY = getH(bgx, bgz - 10.2) - bgy;
    placeMesh(botanic, new THREE.CylinderGeometry(2.55, 2.75, 1.4, 8), mats.warmStone, 0, sundialY - 0.62, -10.2);
    placeMesh(botanic, new THREE.CylinderGeometry(2.65, 2.65, 0.1, 8), mats.creamStone, 0, sundialY + 0.12, -10.2, false);
    placeMesh(botanic, new THREE.CylinderGeometry(0.68, 0.82, 0.34, 8), mats.warmStone, 0, sundialY + 0.32, -10.2);
    placeMesh(botanic, new THREE.CylinderGeometry(0.32, 0.42, 1.15, 8), mats.creamStone, 0, sundialY + 1.04, -10.2);
    placeMesh(botanic, new THREE.CylinderGeometry(0.56, 0.48, 0.14, 8), mats.creamStone, 0, sundialY + 1.66, -10.2);
    placeMesh(botanic, new THREE.CylinderGeometry(0.46, 0.46, 0.06, 16), mats.bronze, 0, sundialY + 1.76, -10.2, false);
    const gnomon = placeMesh(botanic, new THREE.BoxGeometry(0.05, 0.42, 0.38), mats.bronze, 0, sundialY + 1.96, -10.2, false);
    gnomon.rotation.x = -0.35;

    // Grounded limestone walkway pavers linking Forest Home Dr gateway piers (-15.5) to the Nevin entrance stoop (-4.8)
    for (let pz = -14.8; pz <= -5.6; pz += 1.55) {
      if (Math.abs(pz + 10.2) < 2.2) continue; // Octagonal sundial terrace occupies center
      const py = getH(bgx, bgz + pz) - bgy;
      placeMesh(botanic, new THREE.BoxGeometry(3.4, 0.26, 1.22), mats.graniteStep, 0, py + 0.02, pz, false);
    }

    // Vine-draped timber botanical arbor pergola along the West garden walk (local x=-14.5, z=-1.5..5.5)
    const pergY = getH(bgx - 14.5, bgz + 2.0) - bgy;
    for (const pz of [-1.5, 5.5]) {
      placeMesh(botanic, new THREE.BoxGeometry(0.24, 3.4, 0.24), mats.wood, -16.2, pergY + 1.4, pz);
      placeMesh(botanic, new THREE.BoxGeometry(0.24, 3.4, 0.24), mats.wood, -12.8, pergY + 1.4, pz);
    }
    placeMesh(botanic, new THREE.BoxGeometry(0.22, 0.28, 7.6), mats.wood, -16.2, pergY + 3.15, 2.0);
    placeMesh(botanic, new THREE.BoxGeometry(0.22, 0.28, 7.6), mats.wood, -12.8, pergY + 3.15, 2.0);
    for (let rz = -1.4; rz <= 5.4; rz += 0.85) {
      placeMesh(botanic, new THREE.BoxGeometry(4.2, 0.16, 0.14), mats.wood, -14.5, pergY + 3.35, rz, false);
    }
    // Climbing foliage clusters along posts & rafters + hanging wisteria blooms
    const wisteriaMat = new THREE.MeshStandardMaterial({ color: 0x9b7ed9, roughness: 0.78, metalness: 0.02 });
    const vineClusterGeo = new THREE.DodecahedronGeometry(0.55, 0);
    const wisteriaDropGeo = new THREE.ConeGeometry(0.16, 0.62, 6);
    for (const px of [-16.2, -12.8]) {
      for (const pz of [-1.5, 5.5]) {
        for (let vy = 1.0; vy <= 2.9; vy += 0.85) {
          const v = placeMesh(botanic, vineClusterGeo, vy > 2.0 ? mats.foliageLight : mats.foliage, px, pergY + vy, pz, false);
          v.scale.set(0.75, 0.85, 0.75);
        }
      }
    }
    for (let vz = -1.2; vz <= 5.2; vz += 1.05) {
      for (const vx of [-15.8, -14.5, -13.2]) {
        const canopy = placeMesh(
          botanic,
          vineClusterGeo,
          (Math.round(vz * 2) + Math.round(vx)) % 2 === 0 ? mats.foliage : mats.foliageLight,
          vx,
          pergY + 3.55,
          vz,
          false
        );
        canopy.scale.set(1.25, 0.48, 1.1);
      }
      // Hanging purple & cream wisteria bloom racemes beneath rafters
      for (const [wx, isCream] of [[-15.4, false], [-14.5, true], [-13.6, false]]) {
        const drop = placeMesh(
          botanic,
          wisteriaDropGeo,
          isCream ? mats.vanillaSwirl : wisteriaMat,
          wx,
          pergY + 2.95,
          vz + (isCream ? 0.2 : -0.15),
          false
        );
        drop.rotation.x = Math.PI;
      }
    }
    // Grounded bluestone flagstones & centered bench beneath the West pergola
    for (let fz = -1.6; fz <= 5.6; fz += 1.2) {
      const fy = getH(bgx - 14.5, bgz + fz) - bgy;
      placeMesh(botanic, new THREE.BoxGeometry(2.6, 0.36, 0.96), mats.graniteStep, -14.5, fy - 0.12, fz, false);
    }
    addBench(botanic, -14.5, getH(bgx - 14.5, bgz + 2.0) - bgy + 0.05, 2.0, Math.PI / 2, mats.wood, mats.jetBlack);

    // Pounder Heritage Vegetable Garden (East walk, local x=13.5..17.2, z=-1.0..6.0 inside east wall at x=18.6)
    const cropLeafGeo = new THREE.DodecahedronGeometry(0.28, 0);
    for (const [bi, hz] of [[0, 0.2], [1, 2.6], [2, 5.0]]) {
      const hy = getH(bgx + 15.4, bgz + hz) - bgy;
      placeMesh(botanic, new THREE.BoxGeometry(3.1, 0.95, 1.55), mats.wood, 15.4, hy + 0.05, hz);
      placeMesh(botanic, new THREE.BoxGeometry(2.85, 0.2, 1.32), mats.soil, 15.4, hy + 0.48, hz, false);
      for (let cx = -1.0; cx <= 1.01; cx += 0.66) {
        for (const cz of [-0.34, 0.34]) {
          const leaf = placeMesh(
            botanic,
            cropLeafGeo,
            (bi + Math.round(cx * 3)) % 2 === 0 ? mats.foliage : mats.foliageLight,
            15.4 + cx,
            hy + 0.72,
            hz + cz,
            false
          );
          leaf.scale.set(1.1, 0.75, 1.0);
        }
      }
    }
    // Arched timber garden trellis arbor gate at north entry of Pounder Heritage Garden (x=15.4, z=-1.2)
    const arborY = getH(bgx + 15.4, bgz - 1.2) - bgy;
    for (const ax of [14.1, 16.7]) {
      placeMesh(botanic, new THREE.BoxGeometry(0.18, 2.9, 0.18), mats.wood, ax, arborY + 1.15, -1.2);
      placeMesh(botanic, new THREE.BoxGeometry(0.18, 2.9, 0.18), mats.wood, ax, arborY + 1.15, -0.55);
      for (let ty = 0.6; ty <= 2.2; ty += 0.52) {
        placeMesh(botanic, new THREE.BoxGeometry(0.1, 0.08, 0.65), mats.wood, ax, arborY + ty, -0.88, false);
      }
    }
    for (const az of [-1.2, -0.55]) {
      const arch = placeMesh(botanic, new THREE.TorusGeometry(1.3, 0.08, 6, 14, Math.PI), mats.wood, 15.4, arborY + 2.55, az, false);
      arch.castShadow = true;
    }
    for (let ai = 1; ai <= 5; ai++) {
      const ang = (ai / 6) * Math.PI;
      placeMesh(
        botanic,
        new THREE.BoxGeometry(0.08, 0.08, 0.85),
        mats.wood,
        15.4 + Math.cos(ang) * 1.3,
        arborY + 2.55 + Math.sin(ang) * 1.3,
        -0.88,
        false
      );
    }
    // Climbing foliage accent over the arbor
    for (const [vx, vy] of [[14.2, 2.6], [15.4, 3.85], [16.6, 2.6]]) {
      const v = placeMesh(botanic, vineClusterGeo, mats.foliageLight, vx, arborY + vy, -0.88, false);
      v.scale.set(0.75, 0.55, 0.75);
    }
    // Angled bronze Cornell Botanic Gardens interpretive trail map lectern
    const lecX = 13.5;
    const lecZ = -0.35;
    const lecY = getH(bgx + lecX, bgz + lecZ) - bgy;
    placeMesh(botanic, new THREE.BoxGeometry(0.72, 0.6, 0.52), mats.warmStone, lecX, lecY - 0.22, lecZ, false);
    placeMesh(botanic, new THREE.CylinderGeometry(0.07, 0.09, 1.05, 8), mats.bronze, lecX, lecY + 0.52, lecZ);
    const pounderSignMat = registerSign('POUNDER HERITAGE GARDEN', '#2B3A2C', '#F4F1EA', 512, 128, 0.22);
    const lecFrame = placeMesh(botanic, new THREE.BoxGeometry(1.18, 0.08, 0.68), mats.bronze, lecX, lecY + 1.08, lecZ);
    lecFrame.rotation.x = 0.42;
    const lecFace = placeMesh(botanic, new THREE.PlaneGeometry(1.06, 0.54), pounderSignMat, lecX, lecY + 1.13, lecZ + 0.02, false);
    lecFace.rotation.x = -Math.PI / 2 + 0.42;

    addBench(botanic, -5.8, getH(bgx - 5.8, bgz - 10.2) - bgy, -10.2, Math.PI / 2, mats.wood, mats.jetBlack);
    addBench(botanic, 5.8, getH(bgx + 5.8, bgz - 10.2) - bgy, -10.2, -Math.PI / 2, mats.wood, mats.jetBlack);
    anchors.botanicGardens = new THREE.Vector3(bgx, bgy, bgz - 14);
  }

  // =========================================================================
  // ROUND 9 CRAFT: Ag Quad, Mann, Bailey, Schoellkopf & Botanic Gardens
  // Stone Landings, Bronze Plaques, Wrought-Iron Dusk Lanterns &
  // Seasonal Planter/Bench Pairs
  // =========================================================================
  const agSeasonalLeafMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e38,
    roughness: 0.84,
    metalness: 0.02,
    userData: { noBake: true, noFastMatte: true },
  });
  const agSeasonalBloomMat = new THREE.MeshStandardMaterial({
    color: 0xf4ece0,
    roughness: 0.72,
    metalness: 0.02,
    userData: { noBake: true, noFastMatte: true },
  });
  const agPlanterSoilMat = new THREE.MeshStandardMaterial({ color: 0x34281f, roughness: 0.96, metalness: 0.0 });
  const aLeafSpring = new THREE.Color(0x467a3c);
  const aLeafSummer = new THREE.Color(0x346432);
  const aLeafAutumn = new THREE.Color(0x8c4724);
  const aLeafWinter = new THREE.Color(0x3d544c);
  const aBloomSpring = new THREE.Color(0xf6ead6);
  const aBloomSummer = new THREE.Color(0xe8d9b8);
  const aBloomAutumn = new THREE.Color(0xa82020);
  const aBloomWinter = new THREE.Color(0xd8e2ec);

  {
    const r9Ag = new THREE.Group();
    r9Ag.name = 'AgQuadAthleticsRound9Craft';

    const sampleA = (cx, cz, hw, hd, rotY = 0) => {
      const c = Math.cos(rotY);
      const s = Math.sin(rotY);
      let minH = getH(cx, cz);
      let maxH = minH;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const lx = sx * hw;
          const lz = sz * hd;
          const h = getH(cx + lx * c + lz * s, cz - lx * s + lz * c);
          if (h < minH) minH = h;
          if (h > maxH) maxH = h;
        }
      }
      return { minH, maxH };
    };

    const gPlinth = new THREE.CylinderGeometry(0.24, 0.30, 1.0, 8);
    const gPost = new THREE.CylinderGeometry(0.068, 0.095, 2.75, 10);
    const gCollar = new THREE.CylinderGeometry(0.115, 0.115, 0.09, 10);
    const gBracket = new THREE.BoxGeometry(0.54, 0.055, 0.055);
    const gScroll = new THREE.TorusGeometry(0.085, 0.017, 6, 10);
    const gCageRib = new THREE.BoxGeometry(0.026, 0.50, 0.026);
    const gBulb = new THREE.CylinderGeometry(0.115, 0.088, 0.34, 8);
    const gHalo = new THREE.SphereGeometry(0.68, 10, 8);
    const gHood = new THREE.ConeGeometry(0.28, 0.20, 4);
    const gFinial = new THREE.SphereGeometry(0.044, 8, 6);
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
    const gPlaqueFrameA = new THREE.BoxGeometry(0.60, 0.05, 0.40);
    const gPlaquePlateA = new THREE.BoxGeometry(0.54, 0.018, 0.34);
    const gPlaqueStudA = new THREE.CylinderGeometry(0.015, 0.017, 0.018, 8);

    const gAgDuskStrip = new THREE.BoxGeometry(1, 0.022, 0.02);

    const addAgStairLanding = (cx, cz, w, d, rotY, steps = 2) => {
      const { minH, maxH } = sampleA(cx, cz, w * 0.5 + 0.35, d * 0.5 + steps * 0.35 + 0.25, rotY);
      const topY = maxH + 0.14;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const frontMaxGrade = (k) => {
        const lz = d * 0.5 + k * 0.34 + 0.05;
        let maxG = -Infinity;
        for (const lx of [-w * 0.5, 0, w * 0.5]) {
          const wx = cx + lx * cosR + lz * sinR;
          const wz = cz - lx * sinR + lz * cosR;
          const h = getH(wx, wz);
          if (h > maxG) maxG = h;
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
      let extMinH = minH;
      const zMinL = -d * 0.5 - 0.35;
      const zMaxL = d * 0.5 + n * 0.34 + 0.35;
      for (const lx of [-w * 0.5 - 0.35, 0, w * 0.5 + 0.35]) {
        for (const lz of [zMinL, (zMinL + zMaxL) * 0.5, zMaxL]) {
          const h = getH(cx + lx * cosR + lz * sinR, cz - lx * sinR + lz * cosR);
          if (h < extMinH) extMinH = h;
        }
      }
      const botY = extMinH - 0.52;
      const slabH = Math.max(0.66, topY - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      placeMesh(g, new THREE.BoxGeometry(w, slabH, d), mats.graniteStep, 0, (topY + botY) * 0.5, 0, false);
      placeMesh(g, new THREE.BoxGeometry(w - 0.04, 0.022, 0.06), mats.bronze, 0, topY + 0.008, d * 0.5 - 0.04, false);
      const strip = new THREE.Mesh(gAgDuskStrip, mats.warmLamp);
      strip.position.set(0, topY - 0.03, d * 0.5 + 0.005);
      strip.scale.x = Math.max(0.2, w - 0.5);
      strip.castShadow = false;
      strip.receiveShadow = false;
      g.add(strip);
      for (let i = 1; i <= n; i++) {
        const sTop = topY - i * riser;
        const sH = Math.max(0.52, sTop - botY);
        const sz = d * 0.5 + i * 0.34 - 0.17;
        placeMesh(g, new THREE.BoxGeometry(w, sH, 0.36), mats.graniteStep, 0, (sTop + botY) * 0.5, sz, false);
        placeMesh(g, new THREE.BoxGeometry(w - 0.04, 0.022, 0.055), mats.bronze, 0, sTop + 0.008, sz + 0.15, false);
      }
      const cheekLen = d + n * 0.34 + 0.12;
      const cheekZ = n * 0.17;
      const cheekTop = topY + 0.34;
      const cheekH = Math.max(0.88, cheekTop - botY);
      for (const side of [-1, 1]) {
        const wx = side * (w * 0.5 + 0.19);
        placeMesh(g, new THREE.BoxGeometry(0.34, cheekH, cheekLen), mats.warmStone, wx, (cheekTop + botY) * 0.5, cheekZ, true);
        placeMesh(g, new THREE.BoxGeometry(0.40, 0.075, cheekLen + 0.06), mats.limestone, wx, cheekTop + 0.036, cheekZ, false);
      }
      r9Ag.add(g);
    };

    const addAgBronzePlaque = (cx, cz, rotY, legend) => {
      const { minH, maxH } = sampleA(cx, cz, 0.46, 0.38, rotY);
      const baseY = maxH;
      const botY = minH - 0.52;
      const footH = Math.max(0.60, baseY + 0.14 - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      placeMesh(g, new THREE.BoxGeometry(0.84, footH, 0.64), mats.warmStone, 0, (baseY + 0.14 + botY) * 0.5, 0, true);
      placeMesh(g, new THREE.BoxGeometry(0.62, 0.86, 0.46), mats.warmStone, 0, baseY + 0.56, 0, true);
      placeMesh(g, new THREE.BoxGeometry(0.70, 0.09, 0.54), mats.limestone, 0, baseY + 1.02, 0, false);
      const lectern = new THREE.Group();
      lectern.position.set(0, baseY + 1.12, 0.02);
      lectern.rotation.x = 0.46;
      placeMesh(lectern, gPlaqueFrameA, mats.bronze, 0, 0, 0, true);
      const parts = String(legend).split('·').map((s) => s.trim()).filter(Boolean);
      const pTitle = parts[0] || legend;
      const pSub = parts.length > 2 ? parts[1] : (parts[1] && !/\d{4}/.test(parts[1]) ? parts[1] : 'CORNELL CAMPUS LANDMARK');
      const pYear = parts.length > 2 ? parts[2] : (parts[1] && /\d{4}/.test(parts[1]) ? parts[1] : 'EST. 1865');
      const faceTex = makeAgBronzePlaqueTexture(pTitle, pSub, pYear);
      const faceMat = faceTex
        ? new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.42, metalness: 0.58 })
        : mats.bronze;
      placeMesh(lectern, gPlaquePlateA, faceMat, 0, 0.030, 0, false);
      for (const sx of [-0.265, 0.265]) {
        for (const sz of [-0.165, 0.165]) {
          placeMesh(lectern, gPlaqueStudA, mats.bronze, sx, 0.029, sz, false);
        }
      }
      g.add(lectern);
      r9Ag.add(g);
    };

    const addAgLantern = (cx, cz, rotY = 0) => {
      const { minH, maxH } = sampleA(cx, cz, 0.34, 0.34, rotY);
      const baseY = maxH;
      const botY = minH - 0.52;
      const plinthTop = baseY + 0.38;
      const plinthH = Math.max(0.90, plinthTop - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      const plinth = placeMesh(g, gPlinth, mats.warmStone, 0, (plinthTop + botY) * 0.5, 0, true);
      plinth.scale.y = plinthH;
      placeMesh(g, gCollar, mats.bronze, 0, plinthTop + 0.04, 0, false);
      placeMesh(g, gPost, mats.jetBlack, 0, plinthTop + 1.40, 0, true);
      placeMesh(g, gCollar, mats.bronze, 0, plinthTop + 2.42, 0, false);
      placeMesh(g, gBracket, mats.jetBlack, 0, plinthTop + 2.38, 0, false);
      placeMesh(g, gScroll, mats.jetBlack, -0.18, plinthTop + 2.26, 0, false);
      placeMesh(g, gScroll, mats.jetBlack, 0.18, plinthTop + 2.26, 0, false);
      const cageY = plinthTop + 2.98;
      placeMesh(g, gBulb, mats.warmLamp, 0, cageY, 0, false);
      placeMesh(g, gHalo, sconceHaloMat, 0, cageY, 0, false);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          placeMesh(g, gCageRib, mats.jetBlack, sx * 0.145, cageY, sz * 0.145, false);
        }
      }
      const hood = placeMesh(g, gHood, mats.jetBlack, 0, cageY + 0.33, 0, false);
      hood.rotation.y = Math.PI / 4;
      placeMesh(g, gFinial, mats.bronze, 0, cageY + 0.46, 0, false);
      r9Ag.add(g);
    };

    const addAgPlanterBench = (cx, cz, rotY) => {
      const { minH, maxH } = sampleA(cx, cz, 2.25, 0.72, rotY);
      const padTop = maxH + 0.04;
      const botY = minH - 0.52;
      const padH = Math.max(0.58, padTop - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      placeMesh(g, new THREE.BoxGeometry(4.4, padH, 1.38), mats.graniteStep, 0, (padTop + botY) * 0.5, 0, false);
      for (const lx of [-0.74, 0.74]) {
        placeMesh(g, gBenchLeg, mats.jetBlack, lx, padTop + 0.24, 0.02, true);
        const bp = placeMesh(g, gBenchBackPost, mats.jetBlack, lx, padTop + 0.68, -0.22, false);
        bp.rotation.x = -0.18;
        placeMesh(g, gBenchArmFront, mats.jetBlack, lx, padTop + 0.57, 0.20, false);
        placeMesh(g, gBenchArmTop, mats.jetBlack, lx, padTop + 0.67, 0.0, false);
      }
      placeMesh(g, gBenchStretcher, mats.jetBlack, 0, padTop + 0.16, -0.02, false);
      placeMesh(g, gBenchCenterRib, mats.jetBlack, 0, padTop + 0.44, 0.02, false);
      for (let s = 0; s < 3; s++) {
        placeMesh(g, gBenchSlat, mats.wood, 0, padTop + 0.48, -0.12 + s * 0.145, true);
      }
      for (let b = 0; b < 2; b++) {
        const bSlat = placeMesh(g, gBenchSlat, mats.wood, 0, padTop + 0.69 + b * 0.16, -0.23 - b * 0.03, true);
        bSlat.rotation.x = Math.PI / 2 - 0.18;
      }
      for (const px of [-1.58, 1.58]) {
        placeMesh(g, gPlanterToe, mats.graniteStep, px, padTop + 0.045, 0, false);
        placeMesh(g, gPlanterBody, mats.limestone, px, padTop + 0.34, 0, true);
        for (const s of [-1, 1]) {
          placeMesh(g, gPlanterPanelFB, AG_PLANTER_REVEAL_MAT, px, padTop + 0.35, s * 0.415, false);
          placeMesh(g, gPlanterPanelLR, AG_PLANTER_REVEAL_MAT, px + s * 0.415, padTop + 0.35, 0, false);
        }
        placeMesh(g, gPlanterRim, mats.warmStone, px, padTop + 0.65, 0, false);
        placeMesh(g, gPlanterSoil, agPlanterSoilMat, px, padTop + 0.67, 0, false);
        const leafC = placeMesh(g, gLeafMain, agSeasonalLeafMat, px, padTop + 0.86, 0, true);
        leafC.scale.set(1.05, 0.78, 1.05);
        placeMesh(g, gLeafSide, agSeasonalLeafMat, px - 0.22, padTop + 0.79, 0.18, false);
        placeMesh(g, gLeafSide, agSeasonalLeafMat, px + 0.22, padTop + 0.79, -0.16, false);
        placeMesh(g, gBloom, agSeasonalBloomMat, px - 0.16, padTop + 1.02, 0.14, false);
        placeMesh(g, gBloom, agSeasonalBloomMat, px + 0.18, padTop + 1.00, -0.12, false);
        placeMesh(g, gBloom, agSeasonalBloomMat, px, padTop + 1.08, -0.02, false);
      }
      r9Ag.add(g);
    };

    // Ag Quad (clear of streetscape.js lamps at z=-95 and benches at z=-90), Mann, Bailey, Schoellkopf, Botanic Gardens
    const agLandings = [
      [558.0, -78.0, 4.4, 2.0, 0, 2],
      [558.0, -106.0, 4.4, 2.0, Math.PI, 2],
      [652.0, -83.0, 4.4, 2.0, -Math.PI / 2, 2],
      [368.7, -105.0, 4.4, 2.0, 0, 2],
      [588.5, 431.0, 4.4, 2.0, Math.PI / 2, 2],
      [505.0, 356.0, 4.4, 2.0, Math.PI, 2],
      [801.0, -141.5, 4.2, 2.0, Math.PI, 2],
    ];
    for (const [x, z, w, d, r, st] of agLandings) addAgStairLanding(x, z, w, d, r, st);

    addAgBronzePlaque(551.5, -82.0, 0.3, 'AGRICULTURE QUADRANGLE · EST. 1906');
    addAgBronzePlaque(587.0, 424.5, Math.PI / 2, 'SCHOELLKOPF CRESCENT · 1915');
    addAgBronzePlaque(795.5, -140.5, 0.3, 'CORNELL BOTANIC GARDENS · NEVIN CENTER');

    const agLanterns = [
      [548.5, -82.5], [567.5, -82.5], [548.5, -101.5], [567.5, -101.5],
      [650.0, -78.5], [650.0, -87.5],
      [363.5, -106.5], [373.9, -106.5],
      [587.5, 426.8], [587.5, 435.2], [500.5, 358.0], [509.5, 358.0],
      [796.5, -139.0], [805.5, -139.0],
    ];
    for (const [x, z] of agLanterns) addAgLantern(x, z, 0);

    const agBenches = [
      [545.0, -78.0, 0],
      [571.0, -106.0, Math.PI],
      [648.0, -73.0, -Math.PI / 2],
      [589.5, 439.5, Math.PI / 2],
      [809.5, -140.5, Math.PI],
    ];
    for (const [x, z, r] of agBenches) addAgPlanterBench(x, z, r);

    group.add(r9Ag);
  }

  // =========================================================================
  // ANIMATIONS & WEATHER / NIGHT REACTIVITY
  // =========================================================================
  const WEATHER_COLORS = {
    clear: new THREE.Color(0xffb830),  // warm gold
    rain: new THREE.Color(0x00e5ff),   // electric cyan
    winter: new THREE.Color(0xcfefff), // icy white-blue
  };
  const currentWeatherColor = WEATHER_COLORS.clear.clone();
  const whiteColor = new THREE.Color(0xffffff);
  const warmLampBaseCol = new THREE.Color(0xffd27a);
  const warmLampDuskCol = new THREE.Color(0xff9c2e);
  const sconceHaloBaseCol = new THREE.Color(0xffd27a);
  const sconceHaloDuskCol = new THREE.Color(0xffa030);
  const floodHaloBaseCol = new THREE.Color(0xfff4dd);
  const floodHaloDuskCol = new THREE.Color(0xffc978);
  const floodBeamBaseCol = new THREE.Color(0xfff0cc);
  const floodBeamDuskCol = new THREE.Color(0xffc46e);
  const arcadeSpriteBaseCol = new THREE.Color(0xffd28a);
  const arcadeSpriteDuskCol = new THREE.Color(0xff9a34);
  const agNightWinBase = new THREE.Color(0xffd27d);
  const agNightWinDusk = new THREE.Color(0xff841c);
  const agMullionBase = new THREE.Color(0xffffff);
  const agMullionDusk = new THREE.Color(0xffaa44);
  const agArchedBase = new THREE.Color(0xffffff);
  const agArchedDusk = new THREE.Color(0xffa63e);
  const agGreenhouseBase = new THREE.Color(0xffd9a0);
  const agGreenhouseDusk = new THREE.Color(0xff9c3c);
  const agBiotechBase = new THREE.Color(0x9be0d4);
  const agBiotechDusk = new THREE.Color(0xffbd76);

  if (ctx && Array.isArray(ctx.animatables)) {
    ctx.animatables.push({
      update(t, dt, state) {
        const weather = state && state.weather ? String(state.weather).toLowerCase() : 'clear';
        const season = state && state.season ? String(state.season).toLowerCase() : 'summer';
        const targetColor = WEATHER_COLORS[weather] || WEATHER_COLORS.clear;

        // Smoothly transition Weather Machine emissive color
        const lerpRate = Math.min(1, (dt || 0.016) * 3.5);
        const glow = computeContinuousGlow(state);
        const duskWarmth = computeDuskWarmth(state);
        const duskSeg = Math.min(1, glow / 0.62);
        const nightSeg = glow > 0.62 ? Math.min(1, (glow - 0.62) / 0.38) : 0;
        currentWeatherColor.lerp(targetColor, lerpRate);
        weatherGlowMat.emissive.copy(currentWeatherColor);
        weatherGlowMat.color.copy(currentWeatherColor).lerp(whiteColor, 0.35);

        const pulse = 0.85 + 0.3 * Math.sin(t * 3.4);
        weatherGlowMat.emissiveIntensity = (0.55 + 0.75 * glow) * pulse;

        // Rotate Weather Machine parabolic dish & Tesla energy rings
        dishYaw.rotation.y = t * 0.55;
        dishTilt.rotation.x = -0.5 + Math.sin(t * 0.75) * 0.14;
        plasmaOrb.rotation.y = t * 1.4;
        plasmaOrb.rotation.x = t * 0.9;
        const orbScale = 0.96 + 0.08 * Math.sin(t * 4.2);
        plasmaOrb.scale.setScalar(orbScale);
        energyRing1.rotation.z = t * 1.6;
        energyRing1.rotation.y = t * 0.8;
        energyRing2.rotation.x = Math.PI / 2 + t * 1.3;
        energyRing2.rotation.z = -t * 1.1;

        // Playful bobbing & gentle showcase spin for Lynah Rink's glowing rubber fish
        fishPivot.position.y = 3.5 + Math.sin(t * 2.1) * 0.22;
        fishPivot.rotation.y = t * 0.65;
        fishPivot.rotation.z = Math.sin(t * 3.2) * 0.08;
        fishGlowMat.emissiveIntensity = (0.38 + 0.68 * glow) + 0.10 * Math.sin(t * 2.6);

        // Slow playful spin for the Dairy Bar giant swirl ice cream cone
        iceCreamPivot.rotation.y = t * 0.4;

        // Waving Carnelian Red pennants atop Schoellkopf Crescent
        for (const f of wavingFlags) {
          f.mesh.rotation.y = Math.sin(t * 3.6 + f.phase) * 0.25;
        }

        // Rain & winter snow weathering across Ag Quad & Athletics stone/brick/roof materials
        const wetTarget = weather === 'rain' || weather.includes('rain') || weather.includes('storm') ? 1.0 : 0.0;
        const snowTarget = weather === 'winter' ? 0.92 : (season === 'winter' ? 0.62 : 0.0);
        agStoneWeatherUniforms.uStoneWet.value += (wetTarget - agStoneWeatherUniforms.uStoneWet.value) * lerpRate;
        agStoneWeatherUniforms.uStoneSnow.value += (snowTarget - agStoneWeatherUniforms.uStoneSnow.value) * lerpRate;

        // Continuous dusk & nighttime glow for windows, sconces, LED floodlight banks, pennants, and backlit signs
        agGlassUniforms.uNightGlow.value += (glow - agGlassUniforms.uNightGlow.value) * lerpRate;
        agGlassUniforms.uRainWet.value += (wetTarget - agGlassUniforms.uRainWet.value) * lerpRate;
        agGlassUniforms.uDuskWarmth.value += (duskWarmth - agGlassUniforms.uDuskWarmth.value) * lerpRate;
        mats.warmLamp.emissive.copy(warmLampBaseCol).lerp(warmLampDuskCol, duskWarmth * 0.65);
        mats.nightWindow.emissive.copy(agNightWinBase).lerp(agNightWinDusk, duskWarmth * 0.60);
        mats.mullionGlass.emissive.copy(agMullionBase).lerp(agMullionDusk, duskWarmth * 0.60);
        mats.archedGlass.emissive.copy(agArchedBase).lerp(agArchedDusk, duskWarmth * 0.60);
        mats.greenhouseGlass.emissive.copy(agGreenhouseBase).lerp(agGreenhouseDusk, duskWarmth * 0.65);
        mats.biotechGreenGlass.emissive.copy(agBiotechBase).lerp(agBiotechDusk, duskWarmth * 0.60);
        sconceHaloMat.color.copy(sconceHaloBaseCol).lerp(sconceHaloDuskCol, duskWarmth * 0.65);
        arcadeLanternSpriteMat.color.copy(arcadeSpriteBaseCol).lerp(arcadeSpriteDuskCol, duskWarmth * 0.65);
        floodHaloMat.color.copy(floodHaloBaseCol).lerp(floodHaloDuskCol, duskWarmth * 0.45);
        floodBeamMat.color.copy(floodBeamBaseCol).lerp(floodBeamDuskCol, duskWarmth * 0.45);
        const lerpEmissive = (mat, target) => {
          mat.emissiveIntensity += (target - mat.emissiveIntensity) * lerpRate;
        };
        const nightWinTarget = glow <= 0.62 ? 0.08 + (0.64 - 0.08) * duskSeg : 0.64 + (0.96 - 0.64) * nightSeg;
        const mullionTarget = glow <= 0.62 ? 0.10 + (0.56 - 0.10) * duskSeg : 0.56 + (0.82 - 0.56) * nightSeg;
        const archedTarget = glow <= 0.62 ? 0.10 + (0.54 - 0.10) * duskSeg : 0.54 + (0.78 - 0.54) * nightSeg;
        const biotechTarget = glow <= 0.62 ? 0.08 + (0.36 - 0.08) * duskSeg : 0.36 + (0.55 - 0.36) * nightSeg;
        const greenhouseTarget = glow <= 0.62 ? 0.04 + (0.42 - 0.04) * duskSeg : 0.42 + (0.68 - 0.42) * nightSeg;
        lerpEmissive(mats.greenhouseGlass, greenhouseTarget);
        lerpEmissive(mats.nightWindow, nightWinTarget);
        lerpEmissive(mats.mullionGlass, mullionTarget);
        lerpEmissive(mats.archedGlass, archedTarget);
        lerpEmissive(mats.biotechGreenGlass, biotechTarget);
        lerpEmissive(mats.warmLamp, 0.18 + (1.42 - 0.18) * glow);
        lerpEmissive(mats.ledBank, 0.18 + (1.58 - 0.18) * glow);
        const pressFasciaTarget = glow <= 0.62 ? 0.04 + (0.50 - 0.04) * duskSeg : 0.50 + (0.86 - 0.50) * nightSeg;
        lerpEmissive(pressFasciaGlowMat, pressFasciaTarget);
        lerpEmissive(pennantMat, 0.05 + (0.55 - 0.05) * glow);
        for (const entry of nightSignMaterials) {
          lerpEmissive(entry.mat, entry.day + (entry.night - entry.day) * glow);
        }
        const floodHaloTarget = glow <= 0.62 ? 0.12 * duskSeg : 0.12 + (0.20 - 0.12) * nightSeg;
        const floodBeamTarget = glow <= 0.62 ? 0.032 * duskSeg : 0.032 + (0.055 - 0.032) * nightSeg;
        const floodFlareTarget = glow <= 0.62 ? 0.18 * duskSeg : 0.18 + (0.34 - 0.18) * nightSeg;
        const arcadeSpriteTarget = glow <= 0.62 ? 0.18 * duskSeg : 0.18 + (0.30 - 0.18) * nightSeg;
        floodHaloMat.opacity += (floodHaloTarget - floodHaloMat.opacity) * lerpRate;
        floodBeamMat.opacity += (floodBeamTarget - floodBeamMat.opacity) * lerpRate;
        floodFlareSpriteMat.opacity += (floodFlareTarget - floodFlareSpriteMat.opacity) * lerpRate;
        arcadeLanternSpriteMat.opacity += (arcadeSpriteTarget - arcadeLanternSpriteMat.opacity) * lerpRate;
        sconceHaloMat.opacity += (0.18 * glow - sconceHaloMat.opacity) * lerpRate;
        const targetLeaf = season === 'winter'
          ? aLeafWinter
          : (season === 'autumn' ? aLeafAutumn : (season === 'spring' ? aLeafSpring : aLeafSummer));
        const targetBloom = season === 'winter'
          ? aBloomWinter
          : (season === 'autumn' ? aBloomAutumn : (season === 'spring' ? aBloomSpring : aBloomSummer));
        agSeasonalLeafMat.color.lerp(targetLeaf, lerpRate);
        agSeasonalBloomMat.color.lerp(targetBloom, lerpRate);
      },
    });
  }

  activeSconceHaloMat = null;
  if (ctx && ctx.scene) {
    ctx.scene.add(group);
  }

  return { group, anchors };
}
