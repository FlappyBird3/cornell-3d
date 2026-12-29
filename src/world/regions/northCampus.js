import * as THREE from 'three';

const northGlassUniforms = {
  uNightGlow: { value: 0 },
  uRainWet: { value: 0 },
  uDuskWarmth: { value: 0 },
};

const northStoneWeatherUniforms = {
  uStoneWet: { value: 0 },
  uStoneSnow: { value: 0 },
};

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

function patchNorthStoneWeather(mat, key, isTimber = false) {
  const streakBase = isTimber ? '0.025' : '0.050';
  const streakWet = isTimber ? '0.055' : '0.105';
  const wetRough = isTimber ? '0.42' : '0.34';
  mat.customProgramCacheKey = () => 'cornell-north-stone-v1-' + key;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uStoneWet = northStoneWeatherUniforms.uStoneWet;
    sh.uniforms.uStoneSnow = northStoneWeatherUniforms.uStoneSnow;
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vNStWPos;\nvarying vec3 vNStWNorm;'
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 nStWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          nStWp = instanceMatrix * nStWp;
        #endif
        nStWp = modelMatrix * nStWp;
        vNStWPos = nStWp.xyz;
        mat3 nStNm = mat3(modelMatrix);
        #ifdef USE_INSTANCING
          nStNm = nStNm * mat3(instanceMatrix);
        #endif
        vNStWNorm = normalize(nStNm * objectNormal);`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uStoneWet;
        uniform float uStoneSnow;
        varying vec3 vNStWPos;
        varying vec3 vNStWNorm;
        float nStHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float nStNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(nStHash(i), nStHash(i + vec2(1.0, 0.0)), f.x), mix(nStHash(i + vec2(0.0, 1.0)), nStHash(i + vec2(1.0, 1.0)), f.x), f.y);
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec3 nStN = normalize(vNStWNorm);
        float nStMacro = nStNoise(vNStWPos.xz * 0.125 + vec2(vNStWPos.y * 0.11, -vNStWPos.y * 0.09));
        diffuseColor.rgb *= (0.93 + 0.14 * nStMacro);
        float nStDampNoise = nStNoise(vNStWPos.xz * 0.35 + vec2(0.0, vNStWPos.y * 0.25));
        float nStDampBand = (1.0 - smoothstep(0.0, 1.15, mod(vNStWPos.y + nStDampNoise * 1.6, 5.2))) * (1.0 - abs(nStN.y));
        diffuseColor.rgb *= (1.0 - ${isTimber ? '0.06' : '0.10'} * nStDampBand * (0.55 + 0.45 * uStoneWet));
        float nStVert = smoothstep(0.35, 0.85, 1.0 - abs(nStN.y));
        float nStStreakCoord = (abs(nStN.x) > abs(nStN.z)) ? vNStWPos.z : vNStWPos.x;
        float nStStreak = nStNoise(vec2(nStStreakCoord * 1.85, vNStWPos.y * 0.22));
        float nStStreakMask = smoothstep(0.54, 0.88, nStStreak) * nStVert;
        diffuseColor.rgb *= (1.0 - nStStreakMask * (${streakBase} + ${streakWet} * uStoneWet));
        float nStWetMask = clamp(uStoneWet * (0.65 + 0.35 * smoothstep(-0.1, 0.85, nStN.y) + 0.20 * nStStreakMask), 0.0, 1.0);
        diffuseColor.rgb *= mix(1.0, 0.78, nStWetMask);
        float nStSnowNoise = nStNoise(vNStWPos.xz * 0.45) * 0.65 + nStNoise(vNStWPos.xz * 1.6) * 0.35;
        float nStSnowEdge = smoothstep(0.58, 0.78, nStN.y + (nStSnowNoise - 0.5) * 0.18);
        float nStSnowCov = clamp(uStoneSnow * nStSnowEdge, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.91, 0.94, 0.98), nStSnowCov * 0.86);`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, ${wetRough}, nStWetMask * 0.92);
        roughnessFactor = mix(roughnessFactor, 0.88, nStSnowCov * 0.85);`
      );
  };
  mat.needsUpdate = true;
}

function patchNorthBronzePatinaShader(mat, key, patinaStrength = 0.30) {
  const patStr = Number(patinaStrength).toFixed(2);
  mat.customProgramCacheKey = () => 'cornell-north-bronze-v1-' + key;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uStoneWet = northStoneWeatherUniforms.uStoneWet;
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vNBrWPos;\nvarying vec3 vNBrWNorm;'
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 nBrWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          nBrWp = instanceMatrix * nBrWp;
        #endif
        nBrWp = modelMatrix * nBrWp;
        vNBrWPos = nBrWp.xyz;
        mat3 nBrNm = mat3(modelMatrix);
        #ifdef USE_INSTANCING
          nBrNm = nBrNm * mat3(instanceMatrix);
        #endif
        vNBrWNorm = normalize(nBrNm * objectNormal);`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uStoneWet;
        varying vec3 vNBrWPos;
        varying vec3 vNBrWNorm;
        float nBrHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float nBrNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(nBrHash(i), nBrHash(i + vec2(1.0, 0.0)), f.x), mix(nBrHash(i + vec2(0.0, 1.0)), nBrHash(i + vec2(1.0, 1.0)), f.x), f.y);
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec3 nBrN = normalize(vNBrWNorm);
        vec3 nBrV = normalize(cameraPosition - vNBrWPos);
        float nBrPatch = nBrNoise(vNBrWPos.xz * 1.45 + vec2(vNBrWPos.y * 0.9, -vNBrWPos.y * 0.7));
        float nBrPatinaMask = smoothstep(0.28, 0.85, nBrN.y) * (0.55 + 0.45 * nBrPatch) * ${patStr};
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.56, 0.48), clamp(nBrPatinaMask, 0.0, 0.72));
        float nBrFresnel = pow(1.0 - clamp(dot(nBrN, nBrV), 0.0, 1.0), 3.0);
        diffuseColor.rgb += vec3(0.78, 0.58, 0.32) * nBrFresnel * 0.20 * (1.0 - nBrPatinaMask * 0.7);
        float nBrWet = clamp(uStoneWet * (0.65 + 0.35 * smoothstep(-0.1, 0.85, nBrN.y)), 0.0, 1.0);
        diffuseColor.rgb *= mix(1.0, 0.82, nBrWet);`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.74, clamp(nBrPatinaMask, 0.0, 0.85));
        roughnessFactor = max(0.14, roughnessFactor - 0.22 * nBrWet);`
      );
  };
  mat.needsUpdate = true;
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

function makeNorthBronzePlaqueTexture(title, subtitle = '', year = '') {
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

  let seed = 1913;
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

function makeNorthPBRMaps(kind, w = 256, h = 256, repX = 3, repY = 3) {
  if (typeof document === 'undefined') return { map: null, bumpMap: null, roughnessMap: null };
  const dc = document.createElement('canvas');
  dc.width = w;
  dc.height = h;
  const dg = dc.getContext('2d');
  const bc = document.createElement('canvas');
  bc.width = w;
  bc.height = h;
  const bg = bc.getContext('2d');
  const rc = document.createElement('canvas');
  rc.width = w;
  rc.height = h;
  const rg = rc.getContext('2d');
  if (!dg || !bg || !rg) return { map: null, bumpMap: null, roughnessMap: null };

  let seed = kind.charCodeAt(0) * 97 + kind.length * 31;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (kind === 'brick' || kind === 'stone' || kind === 'slate') {
    const scale = Math.max(1, Math.round(w / 128));
    const courseH = (kind === 'brick' ? 16 : kind === 'slate' ? 20 : 28) * scale;
    const blockW = (kind === 'brick' ? 32 : kind === 'slate' ? 28 : 56) * scale;
    const joint = Math.max(2, Math.round(1.6 * scale));
    const bevel = Math.max(1.5, 1.3 * scale);
    // Darker weathered mortar joints
    dg.fillStyle = kind === 'brick' ? '#6c655e' : kind === 'slate' ? '#7b8088' : '#7a756c';
    dg.fillRect(0, 0, w, h);
    bg.fillStyle = '#202020';
    bg.fillRect(0, 0, w, h);
    rg.fillStyle = '#f6f6f6';
    rg.fillRect(0, 0, w, h);
    for (let row = 0; row * courseH < h; row++) {
      const y = row * courseH;
      const off = (row % 2) * Math.floor(blockW * 0.5);
      for (let x = -blockW; x < w + blockW; x += blockW) {
        if (kind === 'brick') {
          // Wider kiln-fired brick tone variation (clinker darks to warm terracotta highlights)
          const t = rand();
          const r = Math.round(172 + t * 80 + (rand() - 0.5) * 16);
          const g = Math.round(156 + t * 78 + (rand() - 0.5) * 14);
          const b = Math.round(146 + t * 74 + (rand() - 0.5) * 14);
          dg.fillStyle = `rgb(${Math.min(255, Math.max(130, r))},${Math.min(255, Math.max(115, g))},${Math.min(255, Math.max(110, b))})`;
        } else if (kind === 'stone') {
          // Weathered ashlar / llenroc variation (warm buff to cool grey-brown)
          const t = rand();
          const warm = rand() > 0.55 ? 10 : -8;
          const r = Math.round(178 + t * 70 + warm);
          const g = Math.round(174 + t * 68 + warm * 0.4);
          const b = Math.round(166 + t * 66 - warm * 0.6);
          dg.fillStyle = `rgb(${Math.min(255, Math.max(135, r))},${Math.min(255, Math.max(130, g))},${Math.min(255, Math.max(125, b))})`;
        } else {
          // Slate shingle variation (blue-grey to charcoal)
          const t = rand();
          const r = Math.round(176 + t * 64);
          const g = Math.round(180 + t * 64);
          const b = Math.round(190 + t * 62);
          dg.fillStyle = `rgb(${Math.min(255, r)},${Math.min(255, g)},${Math.min(255, b)})`;
        }
        const bx = x + off + joint;
        const by = y + joint;
        const bw = blockW - joint * 1.5;
        const bh = courseH - joint * 1.5;
        dg.fillRect(bx, by, bw, bh);
        // Chiseled top/left highlight & bottom/right undercut bevel relief
        dg.fillStyle = 'rgba(255,248,236,0.18)';
        dg.fillRect(bx, by, bw, bevel);
        dg.fillRect(bx, by, bevel, bh);
        dg.fillStyle = 'rgba(18,16,14,0.24)';
        dg.fillRect(bx, by + bh - bevel, bw, bevel);
        dg.fillRect(bx + bw - bevel, by, bevel, bh);
        const bv = 136 + Math.floor(rand() * 72);
        bg.fillStyle = `rgb(${bv},${bv},${bv})`;
        bg.fillRect(bx, by, bw, bh);
        bg.fillStyle = 'rgb(242,242,242)';
        bg.fillRect(bx, by, bw, bevel);
        bg.fillRect(bx, by, bevel, bh);
        bg.fillStyle = 'rgb(98,98,98)';
        bg.fillRect(bx, by + bh - bevel, bw, bevel);
        bg.fillRect(bx + bw - bevel, by, bevel, bh);
        // Keep stone roughness 0.8-0.95 (204..244) and slate 0.6-0.8 (154..206)
        const rv = kind === 'slate'
          ? 154 + Math.floor(rand() * 52)
          : 204 + Math.floor(rand() * 40);
        rg.fillStyle = `rgb(${rv},${rv},${rv})`;
        rg.fillRect(bx, by, bw, bh);
      }
    }
    // Fine mineral grain speckle across blocks
    for (let i = 0; i < 220; i++) {
      const gx = Math.floor(rand() * w);
      const gy = Math.floor(rand() * h);
      const gw = 1 + Math.floor(rand() * 4);
      const gh = 1 + Math.floor(rand() * 3);
      dg.fillStyle = i % 3 === 0 ? 'rgba(24,20,18,0.13)' : 'rgba(252,248,240,0.09)';
      dg.fillRect(gx, gy, gw, gh);
      if (i % 2 === 0) {
        bg.fillStyle = i % 4 === 0 ? 'rgba(115,115,115,0.22)' : 'rgba(232,232,232,0.18)';
        bg.fillRect(gx, gy, gw, gh);
      }
    }
    // Vertical rain run-off streaks below sills/courses
    const streakCount = kind === 'slate' ? 10 : 16;
    for (let s = 0; s < streakCount; s++) {
      const sx = Math.floor(rand() * w);
      const sy = Math.floor(rand() * (h * 0.55));
      const sw = 2 + Math.floor(rand() * 4);
      const sh = Math.floor(h * (0.28 + rand() * 0.45));
      const grad = dg.createLinearGradient(0, sy, 0, sy + sh);
      grad.addColorStop(0, 'rgba(32,28,24,0.22)');
      grad.addColorStop(0.55, 'rgba(32,28,24,0.11)');
      grad.addColorStop(1, 'rgba(32,28,24,0.0)');
      dg.fillStyle = grad;
      dg.fillRect(sx, sy, sw, sh);
      rg.fillStyle = 'rgba(235,235,235,0.18)';
      rg.fillRect(sx, sy, sw, sh);
    }
    // Damp grade staining near bottom of masonry tiles
    if (kind === 'brick' || kind === 'stone') {
      const dampH = Math.floor(h * 0.22);
      const dGrad = dg.createLinearGradient(0, h - dampH, 0, h);
      dGrad.addColorStop(0, 'rgba(26,24,20,0.0)');
      dGrad.addColorStop(1, 'rgba(26,24,20,0.28)');
      dg.fillStyle = dGrad;
      dg.fillRect(0, h - dampH, w, dampH);
      const rGrad = rg.createLinearGradient(0, h - dampH, 0, h);
      rGrad.addColorStop(0, 'rgba(175,175,175,0.0)');
      rGrad.addColorStop(1, 'rgba(175,175,175,0.22)');
      rg.fillStyle = rGrad;
      rg.fillRect(0, h - dampH, w, dampH);
    }
  } else if (kind === 'timber') {
    dg.fillStyle = '#e6e6e6';
    dg.fillRect(0, 0, w, h);
    bg.fillStyle = '#848484';
    bg.fillRect(0, 0, w, h);
    rg.fillStyle = '#b6b6b6';
    rg.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const wave = Math.sin(y * 0.24) * 14;
      const dv = Math.max(190, Math.min(255, Math.round(232 + wave * 0.7 + (rand() - 0.5) * 18)));
      dg.fillStyle = `rgb(${dv},${dv},${dv})`;
      dg.fillRect(0, y, w, 2);
      const bv = Math.max(40, Math.min(220, Math.round(132 + wave + (rand() - 0.5) * 24)));
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(0, y, w, 2);
      const rv = Math.max(125, Math.min(230, Math.round(176 - wave * 0.5 + (rand() - 0.5) * 24)));
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(0, y, w, 2);
    }
    for (let py = 0; py < h; py += 24) {
      dg.fillStyle = '#9a9a9a';
      dg.fillRect(0, py, w, 2);
      bg.fillStyle = '#323232';
      bg.fillRect(0, py, w, 2);
      rg.fillStyle = '#e8e8e8';
      rg.fillRect(0, py, w, 2);
    }
  } else if (kind === 'steel') {
    dg.fillStyle = '#ededed';
    dg.fillRect(0, 0, w, h);
    bg.fillStyle = '#808080';
    bg.fillRect(0, 0, w, h);
    rg.fillStyle = '#686868';
    rg.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const dv = 228 + Math.floor(rand() * 24);
      dg.fillStyle = `rgb(${dv},${dv},${dv})`;
      dg.fillRect(0, y, w, 1);
      const bv = 114 + Math.floor(rand() * 30);
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(0, y, w, 1);
      const rv = 76 + Math.floor(rand() * 48);
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(0, y, w, 2);
    }
  } else {
    // Architectural concrete
    dg.fillStyle = '#e2e2e2';
    dg.fillRect(0, 0, w, h);
    bg.fillStyle = '#848484';
    bg.fillRect(0, 0, w, h);
    rg.fillStyle = '#d4d4d4';
    rg.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      dg.fillStyle = '#c4c4c4';
      dg.fillRect(0, y, w, 2);
      bg.fillStyle = '#565656';
      bg.fillRect(0, y, w, 2);
      rg.fillStyle = '#ececec';
      rg.fillRect(0, y, w, 2);
    }
    for (let i = 0; i < 200; i++) {
      const px = Math.floor(rand() * w);
      const py = Math.floor(rand() * h);
      const dv = 205 + Math.floor(rand() * 44);
      dg.fillStyle = `rgb(${dv},${dv},${dv})`;
      dg.fillRect(px, py, 2, 2);
      const bv = 96 + Math.floor(rand() * 62);
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(px, py, 2, 2);
      const rv = 186 + Math.floor(rand() * 52);
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(px, py, 3, 2);
    }
  }

  const map = new THREE.CanvasTexture(dc);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bc);
  const roughnessMap = new THREE.CanvasTexture(rc);
  for (const t of [map, bumpMap, roughnessMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repX, repY);
    t.anisotropy = 4;
  }
  return { map, bumpMap, roughnessMap };
}

function patchNorthGlassShader(mat, variant = 'day') {
  const isGothic = variant === 'gothic';
  const isAtrium = variant === 'atrium';
  mat.customProgramCacheKey = () => 'cornell-north-glass-v4-' + variant;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uNightGlow = northGlassUniforms.uNightGlow;
    shader.uniforms.uRainWet = northGlassUniforms.uRainWet;
    shader.uniforms.uDuskWarmth = northGlassUniforms.uDuskWarmth;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vNorthWPos;\nvarying vec3 vNorthWNorm;'
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 northWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          northWp = instanceMatrix * northWp;
        #endif
        northWp = modelMatrix * northWp;
        vNorthWPos = northWp.xyz;
        mat3 northNm = mat3(modelMatrix);
        #ifdef USE_INSTANCING
          northNm = northNm * mat3(instanceMatrix);
        #endif
        vNorthWNorm = normalize(northNm * objectNormal);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uNightGlow;
        uniform float uRainWet;
        uniform float uDuskWarmth;
        varying vec3 vNorthWPos;
        varying vec3 vNorthWNorm;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        vec3 nN = normalize(vNorthWNorm);
        vec3 nUp = abs(nN.y) > 0.85 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
        vec3 nT = normalize(cross(nUp, nN));
        vec3 nB = cross(nN, nT);
        vec2 nTanPos = vec2(dot(vNorthWPos, nT), dot(vNorthWPos, nB));

        float nCellW = ${isGothic ? '0.56' : isAtrium ? '1.85' : '1.35'};
        float nCellH = ${isGothic ? '0.72' : isAtrium ? '3.50' : '2.10'};
        float nFX = fract(nTanPos.x / nCellW);
        float nFY = fract(nTanPos.y / nCellH);
        float nFYEdge = (1.0 - smoothstep(${isGothic ? '0.060, 0.090' : isAtrium ? '0.032, 0.058' : '0.055, 0.085'}, nFY))
          + smoothstep(${isGothic ? '0.910, 0.940' : isAtrium ? '0.942, 0.968' : '0.915, 0.945'}, nFY);
        float nFXEdge = (1.0 - smoothstep(${isGothic ? '0.055, 0.085' : isAtrium ? '0.028, 0.052' : '0.045, 0.075'}, nFX))
          + smoothstep(${isGothic ? '0.915, 0.945' : isAtrium ? '0.948, 0.972' : '0.925, 0.955'}, nFX);
        float nMidBar = ${isGothic ? '(1.0 - smoothstep(0.032, 0.058, abs(fract(nFX * 2.0) - 0.5))) * 0.65' : isAtrium ? '0.0' : '(1.0 - smoothstep(0.022, 0.042, abs(nFY - 0.5)))'};
        float nFrame = clamp(nFYEdge + nFXEdge + nMidBar, 0.0, 1.0);
        // Differentiate glossy wet/dry glass panes from anodized metallic or leaded gothic mullions
        roughnessFactor = mix(mix(roughnessFactor, 0.05, uRainWet * 0.65), ${isGothic ? '0.80' : '0.42'}, nFrame);`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 nV = normalize(cameraPosition - vNorthWPos);
        float nNdotV = clamp(abs(dot(nN, nV)), 0.0, 1.0);
        float nFresnel = 0.05 + 0.95 * pow(1.0 - nNdotV, 4.5);

        // Bounded interior-box parallax per room cell (unshifted room id so rooms never swim)
        vec2 nRoomCell = nTanPos * vec2(${isAtrium ? '0.27' : '0.31'}, ${isAtrium ? '0.28' : '0.31'});
        vec2 nRoomId = floor(nRoomCell);
        vec2 nRawUV = fract(nRoomCell);
        float nHash = fract(sin(dot(nRoomId, vec2(91.7, 263.3))) * 43758.5453);
        float nHash2 = fract(sin(dot(nRoomId, vec2(173.3, 419.1))) * 29713.1731);

        float nNdv = max(nNdotV, 0.14);
        vec2 nPar = vec2(dot(nV, nT), dot(nV, nB)) / nNdv;
        vec2 nBoxUV = clamp(nRawUV - nPar * ${isAtrium ? '0.38' : '0.34'}, 0.0, 1.0);

        float nCeil = smoothstep(0.76, 0.94, nBoxUV.y);
        float nFloor = 1.0 - smoothstep(0.06, 0.22, nBoxUV.y);
        // Back wall with varied bookcase/desk/curtain silhouette
        float nDesk = smoothstep(0.18, 0.24, nBoxUV.y) * (1.0 - smoothstep(0.36, 0.42, nBoxUV.y))
          * smoothstep(0.15, 0.25, nBoxUV.x) * (1.0 - smoothstep(0.72, 0.84, nBoxUV.x));
        float nShelf = smoothstep(0.46, 0.50, nBoxUV.y) * (1.0 - smoothstep(0.68, 0.72, nBoxUV.y))
          * step(0.42, fract(nBoxUV.x * (2.0 + floor(nHash2 * 2.0)) + nHash));
        float nBackWall = (0.48 + 0.26 * (1.0 - nDesk * 0.55) - 0.14 * nShelf) * (1.0 - nCeil * 0.5) * (1.0 - nFloor * 0.45);
        // Single warm interior lamp blob shifted by room hash
        vec2 nLampD = nBoxUV - vec2(0.28 + nHash * 0.44, 0.34 + nHash2 * 0.26);
        float nLamp = exp(-dot(nLampD, nLampD) * 8.5);

        // ~62% of rooms warmly lit at sunset/night, varied by hash
        float nOcc = smoothstep(0.28, 0.46, nHash) * (0.68 + 0.32 * nHash2);
        float nRoomDepth = (0.28 * nBackWall + 0.32 * nCeil + 0.12 * nFloor + 0.68 * nLamp);

        vec3 nSky = mix(vec3(0.56, 0.74, 0.94), vec3(0.90, 0.54, 0.32), smoothstep(0.12, 0.65, uNightGlow) * (1.0 - smoothstep(0.65, 1.0, uNightGlow)));
        nSky = mix(nSky, vec3(0.10, 0.16, 0.28), smoothstep(0.62, 1.0, uNightGlow));
        nSky = mix(nSky, vec3(0.95, 0.56, 0.28), uDuskWarmth * 0.45);
        vec3 nWarm = mix(vec3(1.0, 0.74, 0.38), vec3(1.0, 0.88, 0.64), nHash2);
        nWarm = mix(nWarm, vec3(1.0, 0.62, 0.26), uDuskWarmth * 0.62);
        vec3 nFrameCol = ${isGothic ? 'vec3(0.11, 0.11, 0.12)' : isAtrium ? '(vec3(0.18, 0.20, 0.23) + vec3(0.20, 0.24, 0.30) * pow(1.0 - nNdotV, 2.6))' : '(vec3(0.72, 0.72, 0.70) + vec3(0.16, 0.18, 0.21) * pow(1.0 - nNdotV, 2.6))'};

        float nPane = (1.0 - nFrame) * (1.0 - step(0.85, abs(nN.y)));
        vec3 nGlassBase = mix(diffuseColor.rgb * (0.52 + 0.54 * nRoomDepth), nSky, clamp(nFresnel * (0.62 + 0.22 * uRainWet) * (1.0 - 0.35 * uNightGlow), 0.0, 0.82));
        diffuseColor.rgb = mix(nGlassBase, nFrameCol, nFrame * ${isGothic ? '0.88' : '0.80'});
        totalEmissiveRadiance *= mix(0.12 + 0.88 * uNightGlow, 0.05, nFrame);
        totalEmissiveRadiance += nSky * nFresnel * (0.34 + 0.26 * uRainWet) * (1.0 - 0.55 * uNightGlow) * (1.0 - nFrame * 0.88);
        totalEmissiveRadiance += nWarm * nPane * nOcc * nRoomDepth * (0.02 + ${isGothic ? '0.52' : isAtrium ? '0.62' : '0.56'} * uNightGlow);`
      );
  };
  mat.needsUpdate = true;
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

/**
 * CORNELL SIMULATOR — North Campus & Fall Creek Gorge Region
 * Coordinates in meters relative to Arts Quad origin (lat 42.4480, lon -76.4846).
 * +X = East, -Z = North, +Y = Up.
 */
export function buildRegion(ctx) {
  const group = new THREE.Group();
  group.name = 'Region_NorthCampus';

  const anchors = {};
  const animatables = Array.isArray(ctx.animatables) ? ctx.animatables : [];
  const getH = (x, z) => (typeof ctx.getHeight === 'function' ? ctx.getHeight(x, z) : 0);

  const pbrBrick = makeNorthPBRMaps('brick', 128, 128, 4, 4);
  const pbrStone = makeNorthPBRMaps('stone', 128, 128, 3, 3);
  const pbrSlate = makeNorthPBRMaps('slate', 128, 128, 4, 4);
  const pbrConcrete = makeNorthPBRMaps('concrete', 128, 128, 3, 3);
  const pbrTimber = makeNorthPBRMaps('timber', 128, 128, 2, 2);
  const pbrSteel = makeNorthPBRMaps('steel', 128, 128, 2, 2);

  // ---------------------------------------------------------------------------
  // Shared Material Palette (Carnelian Red #B31B1B, Jet Black #111111, Crisp White #FFFFFF + authentic materials)
  // ---------------------------------------------------------------------------
  const mat = {
    carnelian: new THREE.MeshStandardMaterial({ color: 0xb31b1b, roughness: 0.45, metalness: 0.08 }),
    carnelianDark: new THREE.MeshStandardMaterial({ color: 0x821212, roughness: 0.55, metalness: 0.08 }),
    jetBlack: new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5, metalness: 0.25 }),
    charcoal: new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.55, metalness: 0.35 }),
    crispWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.05 }),
    offWhite: new THREE.MeshStandardMaterial({ color: 0xf2efe9, roughness: 0.65, metalness: 0.04 }),
    brickRed: new THREE.MeshStandardMaterial({
      color: 0x6b352c,
      map: pbrBrick.map,
      bumpMap: pbrBrick.bumpMap,
      bumpScale: 0.04,
      roughnessMap: pbrBrick.roughnessMap,
      roughness: 0.94,
      metalness: 0.03,
    }),
    brickWarm: new THREE.MeshStandardMaterial({
      color: 0x7c3e32,
      map: pbrBrick.map,
      bumpMap: pbrBrick.bumpMap,
      bumpScale: 0.038,
      roughnessMap: pbrBrick.roughnessMap,
      roughness: 0.92,
      metalness: 0.03,
    }),
    limestone: new THREE.MeshStandardMaterial({
      color: 0xd9d1c2,
      map: pbrStone.map,
      bumpMap: pbrStone.bumpMap,
      bumpScale: 0.034,
      roughnessMap: pbrStone.roughnessMap,
      roughness: 0.9,
      metalness: 0.02,
    }),
    gorgeStone: new THREE.MeshStandardMaterial({
      color: 0x5c6168,
      map: pbrStone.map,
      bumpMap: pbrStone.bumpMap,
      bumpScale: 0.048,
      roughnessMap: pbrStone.roughnessMap,
      roughness: 0.94,
      metalness: 0.04,
    }),
    slateRoof: new THREE.MeshStandardMaterial({
      color: 0x343a44,
      map: pbrSlate.map,
      bumpMap: pbrSlate.bumpMap,
      bumpScale: 0.036,
      roughnessMap: pbrSlate.roughnessMap,
      roughness: 0.72,
      metalness: 0.14,
    }),
    concrete: new THREE.MeshStandardMaterial({
      color: 0xc5c3bc,
      map: pbrConcrete.map,
      bumpMap: pbrConcrete.bumpMap,
      bumpScale: 0.028,
      roughnessMap: pbrConcrete.roughnessMap,
      roughness: 0.92,
      metalness: 0.04,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0xd4dae0,
      map: pbrSteel.map,
      bumpMap: pbrSteel.bumpMap,
      bumpScale: 0.014,
      roughnessMap: pbrSteel.roughnessMap,
      roughness: 0.34,
      metalness: 0.86,
    }),
    timber: new THREE.MeshStandardMaterial({
      color: 0x7c5333,
      map: pbrTimber.map,
      bumpMap: pbrTimber.bumpMap,
      bumpScale: 0.028,
      roughnessMap: pbrTimber.roughnessMap,
      roughness: 0.88,
      metalness: 0.04,
    }),
    timberWarm: new THREE.MeshStandardMaterial({
      color: 0xa87648,
      map: pbrTimber.map,
      bumpMap: pbrTimber.bumpMap,
      bumpScale: 0.024,
      roughnessMap: pbrTimber.roughnessMap,
      roughness: 0.82,
      metalness: 0.04,
    }),
    timberDark: new THREE.MeshStandardMaterial({
      color: 0x3c2718,
      map: pbrTimber.map,
      bumpMap: pbrTimber.bumpMap,
      bumpScale: 0.036,
      roughnessMap: pbrTimber.roughnessMap,
      roughness: 0.84,
      metalness: 0.04,
    }),
    asphalt: new THREE.MeshStandardMaterial({ color: 0x2b2d32, roughness: 0.92, metalness: 0.05 }),
    glassDay: new THREE.MeshStandardMaterial({
      color: 0x7ab0d1,
      roughness: 0.15,
      metalness: 0.38,
      envMapIntensity: 1.35,
      transparent: true,
      opacity: 0.78,
    }),
    warmWindow: new THREE.MeshStandardMaterial({
      color: 0xffe4a3,
      emissive: 0xffb347,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.1,
    }),
    atriumGlass: new THREE.MeshStandardMaterial({
      color: 0xd6ecff,
      emissive: 0xffc96b,
      emissiveIntensity: 0.45,
      roughness: 0.16,
      metalness: 0.22,
      envMapIntensity: 1.35,
      transparent: true,
      opacity: 0.84,
    }),
    lampGlobe: new THREE.MeshStandardMaterial({
      color: 0xfff6de,
      emissive: 0xffd27a,
      emissiveIntensity: 1.0,
      roughness: 0.2,
    }),
    interiorGlow: new THREE.MeshStandardMaterial({
      color: 0xffdf9e,
      emissive: 0xffb340,
      emissiveIntensity: 1.15,
      roughness: 0.4,
    }),
    pineGreen: new THREE.MeshStandardMaterial({ color: 0x224d34, roughness: 0.88 }),
    pineDark: new THREE.MeshStandardMaterial({ color: 0x183825, roughness: 0.9 }),
    lakeWater: new THREE.MeshStandardMaterial({
      color: 0x2c83a6,
      emissive: 0x0d3647,
      emissiveIntensity: 0.2,
      roughness: 0.18,
      metalness: 0.25,
      transparent: true,
      opacity: 0.86,
    }),
    waterSheet: new THREE.MeshStandardMaterial({
      color: 0xd8f8ff,
      emissive: 0x56c8e8,
      emissiveIntensity: 0.28,
      roughness: 0.14,
      metalness: 0.1,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    }),
    foamMat: new THREE.MeshStandardMaterial({
      color: 0xf4fcff,
      emissive: 0x9be6fa,
      emissiveIntensity: 0.2,
      roughness: 0.6,
      transparent: true,
      opacity: 0.72,
    }),
    mistMat: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
    skinTone: new THREE.MeshStandardMaterial({ color: 0xd9a78b, roughness: 0.75 }),
    mustard: new THREE.MeshStandardMaterial({ color: 0xe6b822, roughness: 0.45 }),
    festoonBulb: new THREE.MeshStandardMaterial({
      color: 0xfff4d6,
      emissive: 0xffc864,
      emissiveIntensity: 0.25,
      roughness: 0.22,
      metalness: 0.05,
    }),
    trailBlaze: new THREE.MeshStandardMaterial({ color: 0xe86a17, roughness: 0.55, metalness: 0.05 }),
    warmHalo: new THREE.MeshBasicMaterial({
      color: 0xffc966,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    amberHalo: new THREE.MeshBasicMaterial({
      color: 0xffb85c,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  };

  softenHalo(mat.warmHalo);
  softenHalo(mat.amberHalo);
  patchNorthGlassShader(mat.glassDay, 'day');
  patchNorthGlassShader(mat.warmWindow, 'gothic');
  patchNorthGlassShader(mat.atriumGlass, 'atrium');
  patchNorthStoneWeather(mat.limestone, 'limestone');
  patchNorthStoneWeather(mat.gorgeStone, 'gorgeStone');
  patchNorthStoneWeather(mat.brickRed, 'brickRed');
  patchNorthStoneWeather(mat.brickWarm, 'brickWarm');
  patchNorthStoneWeather(mat.concrete, 'concrete');
  patchNorthStoneWeather(mat.timber, 'timber', true);
  patchNorthStoneWeather(mat.timberWarm, 'timberWarm', true);
  patchNorthStoneWeather(mat.timberDark, 'timberDark', true);

  const bridgeLanternSpriteTex = makeGlowSpriteTexture(
    'rgba(255,232,178,1)',
    'rgba(255,180,90,0.42)',
    'rgba(255,140,40,0)'
  );
  const bridgeLanternSpriteMat = new THREE.SpriteMaterial({
    map: bridgeLanternSpriteTex || undefined,
    color: 0xffd28a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: true,
  });
  const bridgeCrestAccentMat = new THREE.MeshStandardMaterial({
    color: 0xffe2b4,
    emissive: 0xffb352,
    emissiveIntensity: 0.05,
    roughness: 0.42,
    metalness: 0.05,
    userData: { keepPBR: true, noBake: true },
  });

  const signMaterials = [];
  const waterfallSheets = [];
  const mistPuffs = [];
  const truckSteamPuffs = [];
  const studentNodes = [];
  const festoonBulbMatrices = [];
  let balchClockHands = null;
  let fuertesSlitGlowMat = null;

  // ---------------------------------------------------------------------------
  // Geometry & Placement Helpers
  // ---------------------------------------------------------------------------
  function addBox(parent, w, h, d, material, x, y, z, shadow = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    parent.add(mesh);
    return mesh;
  }

  function addCyl(parent, rt, rb, h, segs, material, x, y, z, shadow = true) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    parent.add(mesh);
    return mesh;
  }

  function addGableRoof(parent, width, height, depth, material, x, y, z, alongZ = true) {
    const shape = new THREE.Shape();
    shape.moveTo(-width / 2, 0);
    shape.lineTo(width / 2, 0);
    shape.lineTo(0, height);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    geo.translate(0, 0, -depth / 2);

    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    if (!alongZ) mesh.rotation.y = Math.PI / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function makeSignPanel(w, h, text, bg, fg, texW = 512, texH = 96, frameMat = mat.jetBlack) {
    const holder = new THREE.Group();
    const depth = 0.14;
    addBox(holder, w + 0.16, h + 0.16, depth, frameMat, 0, 0, 0, true);

    let signMat;
    if (typeof ctx.makeSignTexture === 'function') {
      const tex = ctx.makeSignTexture(text, bg, fg, texW, texH);
      signMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.45,
        roughness: 0.32,
      });
    } else {
      signMat = new THREE.MeshStandardMaterial({
        color: bg,
        emissive: bg,
        emissiveIntensity: 0.35,
        roughness: 0.35,
      });
    }
    signMaterials.push(signMat);

    const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat);
    front.position.set(0, 0, depth / 2 + 0.01);
    holder.add(front);

    const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat);
    back.position.set(0, 0, -depth / 2 - 0.01);
    back.rotation.y = Math.PI;
    holder.add(back);

    return holder;
  }

  function addWindowGrid(parent, cols, rows, spanW, spanH, winW, winH, x, y, z, rotY, material = mat.warmWindow) {
    const panelGroup = new THREE.Group();
    panelGroup.position.set(x, y, z);
    panelGroup.rotation.y = rotY;
    for (let c = 0; c < cols; c++) {
      const px = cols === 1 ? 0 : -spanW / 2 + (c / (cols - 1)) * spanW;
      for (let r = 0; r < rows; r++) {
        const py = rows === 1 ? 0 : -spanH / 2 + (r / (rows - 1)) * spanH;
        const win = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.14), material);
        win.position.set(px, py, 0);
        panelGroup.add(win);
      }
    }
    parent.add(panelGroup);
    return panelGroup;
  }

  // True pointed-arch Collegiate Gothic window: arch-clipped glowing glass inside a limestone
  // pointed-arch surround + non-glowing stone mullion/transom tracery (zero square light cutouts!)
  function addPointedGothicWindow(parent, w, h, x, y, z, rotY, frameMat = mat.limestone, glassMat = mat.warmWindow, hasTracery = true) {
    const win = new THREE.Group();
    win.position.set(x, y, z);
    win.rotation.y = rotY;

    const makePointedShape = (width, height) => {
      const hw = width / 2;
      const hh = height / 2;
      const springY = hh - width * 0.58;
      const s = new THREE.Shape();
      s.moveTo(-hw, -hh);
      s.lineTo(hw, -hh);
      s.lineTo(hw, springY);
      s.quadraticCurveTo(hw, hh - width * 0.14, 0, hh);
      s.quadraticCurveTo(-hw, hh - width * 0.14, -hw, springY);
      s.closePath();
      return s;
    };

    const frameGeo = new THREE.ExtrudeGeometry(makePointedShape(w + 0.3, h + 0.32), { depth: 0.16, bevelEnabled: false });
    const frameMesh = new THREE.Mesh(frameGeo, frameMat);
    frameMesh.position.z = -0.02;
    win.add(frameMesh);

    const glassGeo = new THREE.ExtrudeGeometry(makePointedShape(w, h), { depth: 0.08, bevelEnabled: false });
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    glassMesh.position.z = 0.11;
    win.add(glassMesh);

    // Crisp stone sill below jambs
    addBox(win, w + 0.44, 0.16, 0.3, frameMat, 0, -h / 2 - 0.14, 0.08, false);

    if (hasTracery) {
      const springY = h / 2 - w * 0.58;
      const mulH = springY + h / 2;
      // Central vertical limestone mullion (non-glowing, cleanly in front of glazing)
      addBox(win, 0.1, mulH, 0.1, frameMat, 0, -h / 2 + mulH / 2, 0.19, false);
      // Horizontal limestone transom bar at springline
      addBox(win, w + 0.04, 0.1, 0.1, frameMat, 0, springY, 0.19, false);
      if (h > 3.6) {
        addBox(win, w + 0.04, 0.09, 0.1, frameMat, 0, 0, 0.19, false);
      }
    }

    parent.add(win);
    return win;
  }

  // True semicircular Georgian fanlight: arch-clipped glowing glass + crisp white radial muntin spokes
  function addSemiCircularFanlight(parent, radius, x, y, z, rotY, frameMat = mat.crispWhite, glassMat = mat.warmWindow, spokes = 5) {
    const fan = new THREE.Group();
    fan.position.set(x, y, z);
    fan.rotation.y = rotY;

    const makeSemiShape = (r) => {
      const s = new THREE.Shape();
      s.moveTo(-r, 0);
      s.absarc(0, 0, r, Math.PI, 0, true);
      s.closePath();
      return s;
    };

    const frameGeo = new THREE.ExtrudeGeometry(makeSemiShape(radius + 0.14), { depth: 0.14, bevelEnabled: false });
    const frameMesh = new THREE.Mesh(frameGeo, frameMat);
    frameMesh.position.z = -0.02;
    fan.add(frameMesh);

    const glassGeo = new THREE.ExtrudeGeometry(makeSemiShape(radius), { depth: 0.08, bevelEnabled: false });
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    glassMesh.position.z = 0.09;
    fan.add(glassMesh);

    // Transom sill bar & radial non-glowing white muntin spokes
    addBox(fan, (radius + 0.16) * 2, 0.1, 0.16, frameMat, 0, 0.02, 0.12, false);
    for (let i = 1; i <= spokes; i++) {
      const ang = (i / (spokes + 1)) * Math.PI;
      const spoke = addBox(fan, 0.055, radius - 0.02, 0.08, frameMat, Math.cos(ang) * (radius * 0.5), Math.sin(ang) * (radius * 0.5), 0.16, false);
      spoke.rotation.z = ang - Math.PI / 2;
    }

    parent.add(fan);
    return fan;
  }

  function addLampPost(parent, x, y, z, height = 4.4) {
    const lp = new THREE.Group();
    lp.position.set(x, y, z);
    // Sink base plinth 0.35m below grade so it stays grounded on slopes
    addCyl(lp, 0.18, 0.25, 1.05, 8, mat.jetBlack, 0, 0.175, 0, true);
    addCyl(lp, 0.07, 0.1, height, 8, mat.jetBlack, 0, height / 2, 0, true);
    addCyl(lp, 0.12, 0.12, 0.14, 8, mat.carnelian, 0, height - 0.55, 0, false);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), mat.lampGlobe);
    globe.position.set(0, height + 0.14, 0);
    lp.add(globe);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.64, 10, 8), mat.warmHalo);
    halo.position.set(0, height + 0.14, 0);
    halo.castShadow = false;
    halo.receiveShadow = false;
    lp.add(halo);
    addCyl(lp, 0.04, 0.24, 0.18, 8, mat.jetBlack, 0, height + 0.38, 0, false);
    parent.add(lp);
    return lp;
  }

  function addPineTree(parent, x, y, z, scale = 1.0) {
    const tree = new THREE.Group();
    tree.position.set(x, y, z);
    // Sink trunk 1.6m below y so it stays grounded on slopes
    addCyl(tree, 0.22 * scale, 0.34 * scale, 4.2 * scale, 7, mat.timber, 0, 0.5 * scale, 0, true);
    const tiers = [
      { r: 2.35, h: 3.6, ty: 3.1, m: mat.pineDark },
      { r: 1.85, h: 3.2, ty: 5.1, m: mat.pineGreen },
      { r: 1.25, h: 2.7, ty: 6.9, m: mat.pineGreen },
    ];
    for (const t of tiers) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r * scale, t.h * scale, 7), t.m);
      cone.position.y = t.ty * scale;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tree.add(cone);
    }
    parent.add(tree);
    return tree;
  }


  // ---------------------------------------------------------------------------
  // OSM-footprint massing helpers (real Cornell building outlines, local XZ meters)
  // ---------------------------------------------------------------------------
  Object.assign(mat, {
    llenroc: new THREE.MeshStandardMaterial({
      color: 0x8b8173,
      map: pbrStone.map,
      bumpMap: pbrStone.bumpMap,
      bumpScale: 0.046,
      roughnessMap: pbrStone.roughnessMap,
      roughness: 0.93,
      metalness: 0.02,
    }),
    terracotta: new THREE.MeshStandardMaterial({ color: 0xb5583b, roughness: 0.8, metalness: 0.04 }),
    terracottaDark: new THREE.MeshStandardMaterial({ color: 0x8c4330, roughness: 0.82, metalness: 0.04 }),
    rainscreenGray: new THREE.MeshStandardMaterial({ color: 0x6d6f73, roughness: 0.7, metalness: 0.2 }),
    darkBronze: new THREE.MeshStandardMaterial({
      color: 0x3a3430,
      bumpMap: pbrSteel.bumpMap,
      bumpScale: 0.012,
      roughnessMap: pbrSteel.roughnessMap,
      roughness: 0.44,
      metalness: 0.68,
      envMapIntensity: 1.28,
    }),
    bluestone: new THREE.MeshStandardMaterial({
      color: 0x8e959b,
      map: pbrStone.map,
      bumpMap: pbrStone.bumpMap,
      bumpScale: 0.036,
      roughnessMap: pbrStone.roughnessMap,
      roughness: 0.94,
      metalness: 0.03,
    }),
    rpccBrick: new THREE.MeshStandardMaterial({ color: 0xb2643f, roughness: 0.86, metalness: 0.03 }),
    exposedConcrete: new THREE.MeshStandardMaterial({
      color: 0xbdb8ad,
      map: pbrConcrete.map,
      bumpMap: pbrConcrete.bumpMap,
      bumpScale: 0.028,
      roughnessMap: pbrConcrete.roughnessMap,
      roughness: 0.94,
      metalness: 0.02,
    }),
    darkGlass: new THREE.MeshStandardMaterial({
      color: 0x2a3440,
      emissive: 0xffb347,
      emissiveIntensity: 0.03,
      roughness: 0.18,
      metalness: 0.55,
    }),
    salmonBrick: new THREE.MeshStandardMaterial({
      color: 0xbf866a,
      map: pbrBrick.map,
      bumpMap: pbrBrick.bumpMap,
      bumpScale: 0.036,
      roughnessMap: pbrBrick.roughnessMap,
      roughness: 0.92,
      metalness: 0.03,
    }),
    precastTrim: new THREE.MeshStandardMaterial({ color: 0xd4c9b4, roughness: 0.78, metalness: 0.03 }),
    aluminum: new THREE.MeshStandardMaterial({
      color: 0xc6cdd4,
      bumpMap: pbrSteel.bumpMap,
      bumpScale: 0.012,
      roughnessMap: pbrSteel.roughnessMap,
      roughness: 0.36,
      metalness: 0.82,
    }),
    weatherSteel: new THREE.MeshStandardMaterial({
      color: 0x323942,
      bumpMap: pbrSteel.bumpMap,
      bumpScale: 0.014,
      roughnessMap: pbrSteel.roughnessMap,
      roughness: 0.44,
      metalness: 0.72,
    }),
    copperPatina: new THREE.MeshStandardMaterial({
      color: 0x4c8d79,
      bumpMap: pbrStone.bumpMap,
      bumpScale: 0.018,
      roughnessMap: pbrStone.roughnessMap,
      roughness: 0.58,
      metalness: 0.36,
    }),
  });
  patchNorthStoneWeather(mat.llenroc, 'llenroc');
  patchNorthStoneWeather(mat.bluestone, 'bluestone');
  patchNorthBronzePatinaShader(mat.darkBronze, 'darkBronze', 0.30);
  patchNorthGlassShader(mat.darkGlass, 'gothic');

  const crestFinialGeo = new THREE.LatheGeometry(
    [[0.09, 0], [0.09, 0.95], [0.17, 1.03], [0.07, 1.12], [0.16, 1.3], [0.05, 1.46], [0.001, 1.85]]
      .map(([r, h]) => new THREE.Vector2(r, h)),
    8
  );
  // Gothic ridge cresting: saddle cap, twin rails, instanced spear balusters & end finials
  function addRidgeCrest(parent, x0, z0, x1, z1, ridgeY, h = 0.72) {
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const len = Math.hypot(x1 - x0, z1 - z0);
    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    for (const [w, t, y] of [[0.3, 0.2, -0.03], [0.06, 0.06, 0.16], [0.06, 0.06, 0.06 + h * 0.68]]) {
      addBox(parent, alongX ? len : w, t, alongX ? w : len, mat.darkBronze, mx, ridgeY + y, mz, false);
    }
    const n = Math.max(3, Math.round(len / 0.4));
    const inst = new THREE.InstancedMesh(CREST_PICKET_GEO, mat.darkBronze, n - 1);
    const m = new THREE.Matrix4();
    for (let i = 1; i < n; i++) {
      m.makeScale(1, h, 1).setPosition(x0 + ((x1 - x0) * i) / n, ridgeY + 0.05, z0 + ((z1 - z0) * i) / n);
      inst.setMatrixAt(i - 1, m);
    }
    parent.add(inst);
    for (const [fx, fz] of [[x0, z0], [x1, z1]]) {
      const fin = new THREE.Mesh(crestFinialGeo, mat.darkBronze);
      fin.position.set(fx, ridgeY - 0.1, fz);
      parent.add(fin);
    }
  }

  function cleanPoly(pts) {
    const out = [];
    for (const p of pts) {
      const l = out[out.length - 1];
      if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.6) out.push(p);
    }
    const f = out[0];
    const l = out[out.length - 1];
    if (out.length > 3 && Math.hypot(f[0] - l[0], f[1] - l[1]) < 0.6) out.pop();
    return out;
  }

  function pointInPoly(x, z, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, zi] = pts[i];
      const [xj, zj] = pts[j];
      if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
    }
    return inside;
  }

  // Converts world-space footprint to local space and samples terrain at every vertex
  function prepFootprint(worldPts, ox, oz) {
    const pts = cleanPoly(worldPts).map(([px, pz]) => [px - ox, pz - oz]);
    let minH = Infinity;
    let maxH = -Infinity;
    for (const [px, pz] of worldPts) {
      const h = getH(px, pz);
      minH = Math.min(minH, h);
      maxH = Math.max(maxH, h);
    }
    return { pts, minH, maxH };
  }

  // Extrudes a footprint between y0 and y0+height; offset grows (+) or shrinks (-) the outline,
  // roofRise/roofInset turn the top into a hipped roof that rises while the outline steps inward.
  function addFootprintMass(parent, pts, y0, height, material, { offset = 0, roofRise = 0, roofInset = 0 } = {}) {
    const shape = new THREE.Shape(pts.map(([px, pz]) => new THREE.Vector2(px, -pz)));
    let opts = { depth: height, steps: 1, bevelEnabled: false };
    if (roofRise > 0) {
      opts = {
        depth: 0.02,
        steps: 1,
        bevelEnabled: true,
        bevelSegments: 1,
        bevelThickness: roofRise,
        bevelSize: offset + roofInset,
        bevelOffset: -roofInset,
      };
    } else if (offset !== 0) {
      opts = { ...opts, bevelEnabled: true, bevelSegments: 1, bevelThickness: 0.001, bevelSize: 0, bevelOffset: offset };
    }
    const geo = new THREE.ExtrudeGeometry(shape, opts);
    geo.rotateX(-Math.PI / 2);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.y = y0;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Iterates footprint edges with unit tangent (ux,uz), outward normal (nx,nz) and facade yaw
  function forEachEdge(pts, minLen, fn) {
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const len = Math.hypot(dx, dz);
      if (len < minLen) continue;
      const ux = dx / len;
      const uz = dz / len;
      let nx = uz;
      let nz = -ux;
      const mx = (a[0] + b[0]) / 2;
      const mz = (a[1] + b[1]) / 2;
      if (pointInPoly(mx + nx * 0.6, mz + nz * 0.6, pts)) {
        nx = -nx;
        nz = -nz;
      }
      fn({ a, b, len, ux, uz, nx, nz, mx, mz, rotY: Math.atan2(nx, nz), index: i });
    }
  }

  // Window bays + mullions + sills along every facade edge, floor by floor, grounded per edge
  function addFootprintFacade(parent, pts, groundAt, topY, o) {
    const {
      floorH = 3.2,
      firstY = 1.1,
      winW = 1.2,
      winH = 1.8,
      spacing = 3.2,
      endInset = 1.6,
      minEdge = 5,
      winMat = mat.warmWindow,
      mullionMat = null,
      sillMat = null,
      bandMat = null,
      bandH = 0.24,
      topClear = 0.9,
      skipGround = false,
    } = o;
    forEachEdge(pts, minEdge, (e) => {
      const gy = Math.max(groundAt(e.a[0], e.a[1]), groundAt(e.b[0], e.b[1]), groundAt(e.mx, e.mz));
      const count = Math.floor((e.len - endInset * 2) / spacing) + 1;
      if (count < 1) return;
      const start = (e.len - (count - 1) * spacing) / 2;
      for (let f = skipGround ? 1 : 0; ; f++) {
        const cy = gy + firstY + f * floorH + winH / 2;
        if (cy + winH / 2 > topY - topClear) break;
        for (let k = 0; k < count; k++) {
          const t = start + k * spacing;
          const px = e.a[0] + e.ux * t + e.nx * 0.05;
          const pz = e.a[1] + e.uz * t + e.nz * 0.05;
          const w = addBox(parent, winW, winH, 0.12, winMat, px, cy, pz, false);
          w.rotation.y = e.rotY;
          if (mullionMat) {
            const m = addBox(parent, 0.09, winH + 0.06, 0.2, mullionMat, px + e.nx * 0.04, cy, pz + e.nz * 0.04, false);
            m.rotation.y = e.rotY;
            const tr = addBox(parent, winW, 0.08, 0.2, mullionMat, px + e.nx * 0.04, cy + winH * 0.18, pz + e.nz * 0.04, false);
            tr.rotation.y = e.rotY;
          }
          if (sillMat) {
            const s = addBox(parent, winW + 0.3, 0.14, 0.3, sillMat, px + e.nx * 0.08, cy - winH / 2 - 0.07, pz + e.nz * 0.08, false);
            s.rotation.y = e.rotY;
          }
        }
        if (bandMat && f > 0) {
          const by = gy + firstY + f * floorH - 0.45;
          const band = addBox(parent, e.len + 0.1, bandH, 0.22, bandMat, e.mx + e.nx * 0.1, by, e.mz + e.nz * 0.1, false);
          band.rotation.y = e.rotY;
        }
      }
    });
  }

  const STOOP_GEO = {
    plate: new THREE.CylinderGeometry(0.062, 0.076, 0.044, 8),
    post: new THREE.CylinderGeometry(0.026, 0.026, 1.0, 6),
    topRail: new THREE.BoxGeometry(0.056, 0.056, 1.16),
    kneeRail: new THREE.BoxGeometry(0.034, 0.034, 1.10),
    retHoriz: new THREE.BoxGeometry(0.044, 0.044, 0.16),
    retVert: new THREE.CylinderGeometry(0.022, 0.022, 0.40, 6),
    retCap: new THREE.SphereGeometry(0.028, 6, 5),
    nosing: new THREE.BoxGeometry(1.0, 0.048, 0.47),
  };

  // 3-step bluestone stoop + crafted brushed-steel railings, grounded at the door threshold
  function addStoop(parent, px, py, pz, rotY, width = 4.2, stepMat = mat.bluestone, railMat = mat.steel) {
    const st = new THREE.Group();
    st.position.set(px, py, pz);
    st.rotation.y = rotY;
    for (let s = 0; s < 3; s++) {
      const h = 0.18 * (3 - s);
      const sw = width - s * 0.12;
      addBox(st, sw, h + 0.6, 0.42, stepMat, 0, h / 2 - 0.3, 0.21 + s * 0.42, true);
      // Overhanging bluestone step nosing lip
      const nose = new THREE.Mesh(STOOP_GEO.nosing, stepMat);
      nose.scale.set(sw + 0.06, 1, 1);
      nose.position.set(0, h - 0.018, 0.23 + s * 0.42);
      nose.receiveShadow = true;
      st.add(nose);
    }
    const postSpecs = [
      { z: 0.15, baseY: 0.54, topY: 1.44 },
      { z: 0.65, baseY: 0.36, topY: 1.26 },
      { z: 1.15, baseY: 0.18, topY: 1.08 },
    ];
    for (const sx of [-width / 2 + 0.18, width / 2 - 0.18]) {
      for (const ps of postSpecs) {
        const pH = ps.topY - (ps.baseY - 0.06);
        const post = new THREE.Mesh(STOOP_GEO.post, railMat);
        post.scale.set(1, pH, 1);
        post.position.set(sx, (ps.baseY - 0.06 + ps.topY) * 0.5, ps.z);
        st.add(post);
        // Stainless/steel base escutcheon plate seated flush on tread
        const plate = new THREE.Mesh(STOOP_GEO.plate, railMat);
        plate.position.set(sx, ps.baseY + 0.022, ps.z);
        plate.receiveShadow = true;
        st.add(plate);
      }
      const rail = new THREE.Mesh(STOOP_GEO.topRail, railMat);
      rail.position.set(sx, 1.26, 0.65);
      rail.rotation.x = 0.345;
      st.add(rail);
      // Intermediate sloped knee-rail
      const knee = new THREE.Mesh(STOOP_GEO.kneeRail, railMat);
      knee.position.set(sx, 0.86, 0.65);
      knee.rotation.x = 0.345;
      st.add(knee);
      // Horizontal top & bottom return bends
      for (const [rz, ry, endZ] of [[0.07, 1.44, 0.0], [1.23, 1.08, 1.30]]) {
        const rhTop = new THREE.Mesh(STOOP_GEO.retHoriz, railMat);
        rhTop.position.set(sx, ry, rz);
        st.add(rhTop);
        const rhKnee = new THREE.Mesh(STOOP_GEO.retHoriz, railMat);
        rhKnee.position.set(sx, ry - 0.40, rz);
        st.add(rhKnee);
        const rv = new THREE.Mesh(STOOP_GEO.retVert, railMat);
        rv.position.set(sx, ry - 0.20, endZ);
        st.add(rv);
        const rc = new THREE.Mesh(STOOP_GEO.retCap, railMat);
        rc.position.set(sx, ry, endZ);
        st.add(rc);
      }
    }
    parent.add(st);
    return st;
  }

  function addBikeRackRow(parent, px, pz, rotY, hoops = 6) {
    const r = new THREE.Group();
    r.position.set(px, getH(px + parent.position.x, pz + parent.position.z) - parent.position.y, pz);
    r.rotation.y = rotY;
    addBox(r, hoops * 0.75 + 0.6, 0.6, 1.8, mat.concrete, 0, -0.26, 0, true);
    for (let i = 0; i < hoops; i++) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.03, 6, 12, Math.PI), mat.steel);
      hoop.position.set((i - (hoops - 1) / 2) * 0.75, 0.04, 0);
      hoop.rotation.y = Math.PI / 2;
      r.add(hoop);
    }
    parent.add(r);
    return r;
  }

  const bikeWheelGeo = new THREE.TorusGeometry(0.32, 0.032, 6, 12);
  const bikeBarGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.68, 5);
  const bikeHandleGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.42, 5);
  const bikeSeatGeo = new THREE.BoxGeometry(0.11, 0.05, 0.22);
  const bikeFrameMats = [mat.carnelian, mat.steel, mat.charcoal, mat.jetBlack];

  function addParkedBikes(parent, rackX, rackZ, rotY, count = 4, hoops = 6) {
    const bikes = new THREE.Group();
    bikes.position.set(
      rackX,
      getH(rackX + parent.position.x, rackZ + parent.position.z) - parent.position.y + 0.04,
      rackZ
    );
    bikes.rotation.y = rotY;
    const total = Math.min(count, hoops);
    for (let i = 0; i < total; i++) {
      const slot = Math.min(hoops - 1, Math.floor((i * hoops) / total));
      const bx = (slot - (hoops - 1) / 2) * 0.75 + 0.14;
      const bz = i % 2 === 0 ? 0.18 : -0.18;
      const frameMat = bikeFrameMats[i % bikeFrameMats.length];
      const bk = new THREE.Group();
      bk.position.set(bx, 0, bz);
      bk.rotation.y = i % 2 === 0 ? 0.06 : Math.PI - 0.06;
      bk.rotation.z = (i % 2 === 0 ? -1 : 1) * 0.07;

      const wFront = new THREE.Mesh(bikeWheelGeo, mat.jetBlack);
      wFront.position.set(0, 0.32, 0.46);
      wFront.rotation.y = Math.PI / 2;
      bk.add(wFront);

      const wRear = new THREE.Mesh(bikeWheelGeo, mat.jetBlack);
      wRear.position.set(0, 0.32, -0.46);
      wRear.rotation.y = Math.PI / 2;
      bk.add(wRear);

      const topTube = new THREE.Mesh(bikeBarGeo, frameMat);
      topTube.position.set(0, 0.68, 0.02);
      topTube.rotation.x = Math.PI / 2;
      bk.add(topTube);

      const downTube = new THREE.Mesh(bikeBarGeo, frameMat);
      downTube.position.set(0, 0.5, 0.06);
      downTube.rotation.x = 0.85;
      bk.add(downTube);

      const seatTube = new THREE.Mesh(bikeBarGeo, frameMat);
      seatTube.position.set(0, 0.56, -0.22);
      seatTube.rotation.x = -0.22;
      bk.add(seatTube);

      const fork = new THREE.Mesh(bikeBarGeo, frameMat);
      fork.position.set(0, 0.62, 0.38);
      fork.rotation.x = -0.25;
      bk.add(fork);

      const handlebar = new THREE.Mesh(bikeHandleGeo, mat.steel);
      handlebar.position.set(0, 0.92, 0.34);
      handlebar.rotation.z = Math.PI / 2;
      bk.add(handlebar);

      const seat = new THREE.Mesh(bikeSeatGeo, mat.jetBlack);
      seat.position.set(0, 0.88, -0.28);
      bk.add(seat);

      bikes.add(bk);
    }
    parent.add(bikes);
    return bikes;
  }

  function addFestoonSpans(parent, spans, bulbMatrices, cordMat = mat.jetBlack) {
    const up = new THREE.Vector3(0, 1, 0);
    const p0 = new THREE.Vector3();
    const p1 = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const segs = 6;

    for (const sp of spans) {
      const [ax, ay, az] = sp.a;
      const [bx, by, bz] = sp.b;
      const sag = sp.sag ?? 0.65;
      const bulbs = sp.bulbs ?? 8;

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
        const m = new THREE.Matrix4().makeTranslation(
          parent.position.x + lx,
          parent.position.y + ly,
          parent.position.z + lz
        );
        bulbMatrices.push(m);
      }
    }
  }

  function addBench(parent, px, pz, rotY) {
    const b = new THREE.Group();
    b.position.set(px, getH(px + parent.position.x, pz + parent.position.z) - parent.position.y, pz);
    b.rotation.y = rotY;
    addBox(b, 1.9, 0.08, 0.5, mat.timberWarm, 0, 0.46, 0, true);
    addBox(b, 1.9, 0.4, 0.06, mat.timberWarm, 0, 0.75, -0.24, true);
    for (const sx of [-0.8, 0.8]) addBox(b, 0.08, 0.9, 0.55, mat.darkBronze, sx, 0.2, -0.02, false);
    parent.add(b);
    return b;
  }

  function addMonumentSign(parent, px, pz, rotY, text, bg = '#2B2B2B', fg = '#FFFFFF', w = 3.8) {
    const m = new THREE.Group();
    m.position.set(px, getH(px + parent.position.x, pz + parent.position.z) - parent.position.y, pz);
    m.rotation.y = rotY;
    // Grounded Llenroc/limestone plinth sunk 1.2m into terrain
    addBox(m, w + 0.55, 1.65, 0.62, mat.llenroc, 0, -0.35, 0, true);
    addBox(m, w + 0.7, 0.16, 0.74, mat.limestone, 0, 0.52, 0, true);
    const panel = makeSignPanel(w, 0.72, text, bg, fg, 512, 84, mat.darkBronze);
    panel.position.set(0, 1.02, 0);
    m.add(panel);
    parent.add(m);
    return m;
  }

  function addPlanter(parent, px, pz, rotY = 0, w = 1.8, d = 1.8) {
    const p = new THREE.Group();
    p.position.set(px, getH(px + parent.position.x, pz + parent.position.z) - parent.position.y, pz);
    p.rotation.y = rotY;
    addBox(p, w, 1.35, d, mat.concrete, 0, 0.15, 0, true);
    addBox(p, w + 0.12, 0.14, d + 0.12, mat.limestone, 0, 0.86, 0, true);
    addCyl(p, w * 0.38, w * 0.42, 0.42, 8, mat.pineGreen, 0, 1.12, 0, false);
    addCyl(p, w * 0.26, w * 0.34, 0.35, 8, mat.pineDark, 0, 1.44, 0, false);
    parent.add(p);
    return p;
  }

  function addPicnicTable(parent, px, pz, rotY = 0) {
    const t = new THREE.Group();
    t.position.set(px, getH(px + parent.position.x, pz + parent.position.z) - parent.position.y, pz);
    t.rotation.y = rotY;
    // Tabletop
    addBox(t, 2.1, 0.09, 0.85, mat.timberWarm, 0, 0.76, 0, true);
    // Attached benches
    for (const sz of [-0.72, 0.72]) {
      addBox(t, 2.1, 0.08, 0.34, mat.timberWarm, 0, 0.44, sz, true);
    }
    // Steel A-frame legs sunk 0.4m below local grade for slope grounding
    for (const sx of [-0.76, 0.76]) {
      addBox(t, 0.08, 1.15, 0.08, mat.jetBlack, sx, 0.18, -0.32, false);
      addBox(t, 0.08, 1.15, 0.08, mat.jetBlack, sx, 0.18, 0.32, false);
      addBox(t, 0.08, 0.08, 1.65, mat.jetBlack, sx, 0.38, 0, false);
    }
    parent.add(t);
    return t;
  }

  // Terrain-following segmented walkway (each segment samples getH so walks never float on slopes)
  function addTerrainWalkway(parent, x1, z1, x2, z2, width = 3.2, material = mat.bluestone, curbMat = null) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.5) return;
    const segs = Math.max(2, Math.ceil(dist / 3.4));
    const yaw = Math.atan2(dx, dz);
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const mx = x1 + dx * ((t0 + t1) / 2);
      const mz = z1 + dz * ((t0 + t1) / 2);
      const y0 = getH(x1 + dx * t0 + parent.position.x, z1 + dz * t0 + parent.position.z) - parent.position.y;
      const y1 = getH(x1 + dx * t1 + parent.position.x, z1 + dz * t1 + parent.position.z) - parent.position.y;
      const my = (y0 + y1) / 2;
      const segLen = dist / segs + 0.14;
      const tilt = -Math.atan2(y1 - y0, dist / segs);
      const slab = addBox(parent, width, 0.55, segLen, material, mx, my - 0.21, mz, true);
      slab.rotation.set(tilt, yaw, 0, 'YXZ');
      if (curbMat) {
        for (const side of [-1, 1]) {
          const cx = mx + Math.cos(yaw) * side * (width / 2 + 0.12);
          const cz = mz - Math.sin(yaw) * side * (width / 2 + 0.12);
          const curb = addBox(parent, 0.24, 0.62, segLen, curbMat, cx, my - 0.18, cz, false);
          curb.rotation.set(tilt, yaw, 0, 'YXZ');
        }
      }
    }
  }

  // Multi-canopy deciduous campus shade tree (trunk sunk 1.6m below grade)
  function addDeciduousTree(parent, px, pz, scale = 1.0) {
    const tr = new THREE.Group();
    const py = getH(px + parent.position.x, pz + parent.position.z) - parent.position.y;
    tr.position.set(px, py, pz);
    addCyl(tr, 0.18 * scale, 0.3 * scale, 4.4 * scale, 7, mat.timber, 0, 0.6 * scale, 0, true);
    const puffs = [
      { ox: 0, oy: 4.3, oz: 0, r: 2.3, m: mat.pineGreen },
      { ox: 1.05, oy: 3.7, oz: 0.65, r: 1.65, m: mat.pineDark },
      { ox: -1.0, oy: 3.85, oz: -0.55, r: 1.75, m: mat.pineGreen },
      { ox: 0.2, oy: 5.2, oz: -0.35, r: 1.55, m: mat.pineDark },
    ];
    for (const pf of puffs) {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(pf.r * scale, 1), pf.m);
      crown.position.set(pf.ox * scale, pf.oy * scale, pf.oz * scale);
      crown.castShadow = true;
      crown.receiveShadow = true;
      tr.add(crown);
    }
    parent.add(tr);
    return tr;
  }

  // Low evergreen foundation shrub cluster (sunk 0.25m into grade)
  function addShrubCluster(parent, px, pz, scale = 1.0) {
    const sh = new THREE.Group();
    const py = getH(px + parent.position.x, pz + parent.position.z) - parent.position.y;
    sh.position.set(px, py, pz);
    const blobs = [
      [0, 0.42, 0, 0.72, mat.pineGreen],
      [0.58, 0.34, 0.28, 0.56, mat.pineDark],
      [-0.54, 0.36, -0.22, 0.58, mat.pineGreen],
    ];
    for (const [bx, by, bz, br, bm] of blobs) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(br * scale, 1), bm);
      m.position.set(bx * scale, by * scale, bz * scale);
      m.scale.set(1.15, 0.78, 1.15);
      m.castShadow = true;
      m.receiveShadow = true;
      sh.add(m);
    }
    parent.add(sh);
    return sh;
  }

  // Outdoor cafe table with 4 chairs & Cornell patio umbrella (grounded pole & chair legs)
  function addCafeTableWithUmbrella(parent, px, pz, rotY = 0, umbrellaMat = mat.carnelian, localYOverride = null) {
    const tb = new THREE.Group();
    const py = localYOverride !== null
      ? localYOverride
      : getH(px + parent.position.x, pz + parent.position.z) - parent.position.y;
    tb.position.set(px, py, pz);
    tb.rotation.y = rotY;
    // Weighted pedestal base sunk 0.25m below local surface
    addCyl(tb, 0.32, 0.38, 0.34, 8, mat.darkBronze, 0, -0.06, 0, true);
    addCyl(tb, 0.055, 0.06, 0.78, 8, mat.darkBronze, 0, 0.38, 0, true);
    // Round timber tabletop
    addCyl(tb, 0.68, 0.68, 0.07, 10, mat.timberWarm, 0, 0.77, 0, true);
    // Center umbrella mast & octagonal fabric canopy
    addCyl(tb, 0.032, 0.032, 2.38, 8, mat.aluminum, 0, 1.24, 0, false);
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.38, 0.56, 8), umbrellaMat);
    canopy.position.y = 2.32;
    canopy.castShadow = true;
    canopy.receiveShadow = true;
    tb.add(canopy);
    addCyl(tb, 0.03, 0.05, 0.14, 6, mat.darkBronze, 0, 2.62, 0, false);
    // 4 outdoor patio chairs arranged around table
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const ch = new THREE.Group();
      ch.position.set(Math.cos(a) * 0.96, 0, Math.sin(a) * 0.96);
      ch.rotation.y = -a + Math.PI / 2;
      addBox(ch, 0.44, 0.06, 0.42, mat.charcoal, 0, 0.45, 0, true);
      addBox(ch, 0.44, 0.38, 0.05, mat.charcoal, 0, 0.68, -0.19, true);
      for (const lx of [-0.18, 0.18]) {
        addBox(ch, 0.05, 0.62, 0.05, mat.darkBronze, lx, 0.16, 0.16, false);
        addBox(ch, 0.05, 0.62, 0.05, mat.darkBronze, lx, 0.16, -0.16, false);
      }
      tb.add(ch);
    }
    parent.add(tb);
    return tb;
  }

  // Ground-relative helper so every footprint facade bay sits on its own local terrain
  function groundFor(groupObj) {
    return (lx, lz) => getH(lx + groupObj.position.x, lz + groupObj.position.z) - groupObj.position.y;
  }

  // ---------------------------------------------------------------------------
  // 1. LOUIE'S LUNCH FOOD TRUCK (x = 248, z = -515 — Wait Ave & Thurston Ave)
  // ---------------------------------------------------------------------------
  function buildLouiesLunch() {
    const x = 248;
    const z = -515;
    const y = getH(x, z);

    const site = new THREE.Group();
    site.name = 'LouiesLunch';
    site.position.set(x, y, z);
    site.rotation.y = 0.22;

    // Grounded asphalt/concrete pull-off pad sunk 3m below terrain
    addBox(site, 13.0, 3.1, 8.2, mat.asphalt, 0, -1.48, 0.6, true);
    addBox(site, 13.3, 0.16, 0.32, mat.crispWhite, 0, 0.1, 4.6, false);
    addBox(site, 13.3, 0.16, 0.32, mat.crispWhite, 0, 0.1, -3.4, false);

    const truck = new THREE.Group();
    truck.position.set(0, 0.08, -0.35);
    site.add(truck);

    // Chassis rail
    addBox(truck, 7.4, 0.28, 2.35, mat.jetBlack, 0, 0.56, 0, true);

    // Main 1985 repurposed fire rescue truck box (~7.5m total length, 2.6m wide, 3.2m tall)
    // Lower Carnelian Red body (rear cargo/kitchen section)
    addBox(truck, 5.45, 1.35, 2.6, mat.carnelian, -0.95, 1.32, 0, true);
    // Crisp White upper stripe & roof section
    addBox(truck, 5.45, 1.15, 2.6, mat.crispWhite, -0.95, 2.57, 0, true);
    // Bold Carnelian roof trim & jet-black rescue beltline
    addBox(truck, 5.52, 0.12, 2.66, mat.jetBlack, -0.95, 1.98, 0, false);
    addBox(truck, 5.5, 0.16, 2.64, mat.carnelian, -0.95, 3.18, 0, true);

    // Front cab (x = +1.78 to +3.72)
    addBox(truck, 1.95, 1.35, 2.52, mat.carnelian, 2.75, 1.32, 0, true);
    addBox(truck, 1.65, 1.05, 2.48, mat.crispWhite, 2.6, 2.52, 0, true);
    addBox(truck, 1.7, 0.14, 2.52, mat.carnelian, 2.6, 3.1, 0, true);

    // Cab windshield & side windows
    addBox(truck, 0.12, 0.82, 2.18, mat.glassDay, 3.43, 2.48, 0, false);
    addBox(truck, 0.95, 0.72, 2.54, mat.glassDay, 2.48, 2.48, 0, false);
    // Front grille & chrome bumpers
    addBox(truck, 0.16, 0.58, 1.45, mat.steel, 3.74, 1.24, 0, false);
    addBox(truck, 0.34, 0.28, 2.74, mat.steel, 3.84, 0.72, 0, true); // Front chrome bumper
    addBox(truck, 0.28, 0.26, 2.72, mat.steel, -3.76, 0.72, 0, true); // Rear chrome bumper

    // Headlights & emergency-style roof marker beacons
    for (const sz of [-0.95, 0.95]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 10), mat.lampGlobe);
      hl.rotation.z = Math.PI / 2;
      hl.position.set(3.75, 1.22, sz);
      truck.add(hl);

      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 8), mat.carnelian);
      beacon.position.set(2.95, 3.26, sz * 0.75);
      truck.add(beacon);
    }

    // 4 rubber tires with whitewall hubs
    const wheelCoords = [
      [-2.15, 0.48, 1.28],
      [-2.15, 0.48, -1.28],
      [2.55, 0.48, 1.28],
      [2.55, 0.48, -1.28],
    ];
    for (const [wx, wy, wz] of wheelCoords) {
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(wx, wy, wz);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.34, 14), mat.jetBlack);
      tire.rotation.x = Math.PI / 2;
      tire.castShadow = true;
      wheelGroup.add(tire);

      const whitewall = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.36, 14), mat.crispWhite);
      whitewall.rotation.x = Math.PI / 2;
      wheelGroup.add(whitewall);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.38, 10), mat.steel);
      hub.rotation.x = Math.PI / 2;
      wheelGroup.add(hub);

      truck.add(wheelGroup);
    }

    // Open side serving window (+Z side) with warm golden interior glow
    addBox(truck, 2.7, 1.05, 0.26, mat.jetBlack, -0.35, 2.15, 1.25, false);
    addBox(truck, 2.48, 0.88, 0.18, mat.interiorGlow, -0.35, 2.15, 1.29, false);

    // Stainless serving counter & condiments
    addBox(truck, 2.85, 0.1, 0.48, mat.steel, -0.35, 1.63, 1.5, true);
    addCyl(truck, 0.04, 0.045, 0.22, 8, mat.carnelian, 0.65, 1.79, 1.56, false); // Ketchup
    addCyl(truck, 0.04, 0.045, 0.22, 8, mat.mustard, 0.8, 1.79, 1.56, false); // Mustard

    // Under-awning warm emissive light strip & soft additive serving spill (0 PointLights)
    addBox(truck, 2.3, 0.08, 0.12, mat.lampGlobe, -0.35, 2.72, 1.55, false);
    const servingHalo = new THREE.Mesh(new THREE.SphereGeometry(1.75, 12, 8), mat.warmHalo);
    servingHalo.position.set(-0.35, 2.15, 1.85);
    servingHalo.scale.set(1.35, 0.85, 0.9);
    servingHalo.castShadow = false;
    servingHalo.receiveShadow = false;
    truck.add(servingHalo);

    // Striped red-and-white awning over the serving window
    const awning = new THREE.Group();
    awning.position.set(-0.35, 2.82, 1.32);
    awning.rotation.x = 0.34;
    const stripeCount = 7;
    const stripeW = 3.15 / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      const sx = -3.15 / 2 + stripeW * (i + 0.5);
      addBox(awning, stripeW - 0.01, 0.07, 1.15, i % 2 === 0 ? mat.carnelian : mat.crispWhite, sx, 0, 0.55, true);
    }
    truck.add(awning);

    // Glowing overhead signboard ("LOUIE'S LUNCH · SINCE 1918")
    const overheadSign = makeSignPanel(
      5.2,
      0.95,
      "LOUIE'S LUNCH · SINCE 1918",
      '#B31B1B',
      '#FFFFFF',
      512,
      96,
      mat.crispWhite
    );
    overheadSign.position.set(-0.75, 3.82, 1.08);
    truck.add(overheadSign);
    // Support struts
    addBox(truck, 0.12, 0.65, 0.12, mat.jetBlack, -2.85, 3.45, 1.08, false);
    addBox(truck, 0.12, 0.65, 0.12, mat.jetBlack, 1.35, 3.45, 1.08, false);

    // Side menu board ("CAJUN FRIES · MILKSHAKES · SUBS")
    const menuSign = makeSignPanel(
      1.75,
      0.86,
      'CAJUN FRIES · MILKSHAKES · SUBS',
      '#111111',
      '#FFFFFF',
      512,
      96,
      mat.carnelian
    );
    menuSign.position.set(-2.72, 2.15, 1.34);
    truck.add(menuSign);

    // Roof exhaust vent + animated grill steam puffs
    addBox(truck, 0.9, 0.32, 0.8, mat.steel, -1.5, 3.38, -0.35, true);
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), mat.mistMat);
      puff.position.set(-1.5, 3.7 + i * 0.45, -0.35);
      truck.add(puff);
      truckSteamPuffs.push({ mesh: puff, baseX: -1.5, baseY: 3.65, baseZ: -0.35, phase: i * 1.55 });
    }

    // 3 stylized late-night Cornell student silhouettes in red / black / white hoodies waiting in line
    const studentsSpec = [
      { x: -0.25, z: 2.35, rotY: Math.PI, hoodie: mat.carnelian, pants: mat.jetBlack, phase: 0.0 },
      { x: -1.35, z: 2.65, rotY: Math.PI * 0.85, hoodie: mat.jetBlack, pants: mat.charcoal, phase: 2.1 },
      { x: -2.45, z: 2.85, rotY: Math.PI * 0.78, hoodie: mat.crispWhite, pants: mat.jetBlack, phase: 4.2 },
    ];
    for (const s of studentsSpec) {
      const st = new THREE.Group();
      st.position.set(s.x, 0.08, s.z);
      st.rotation.y = s.rotY;
      // Legs
      addBox(st, 0.18, 0.76, 0.18, s.pants, -0.11, 0.38, 0, true);
      addBox(st, 0.18, 0.76, 0.18, s.pants, 0.11, 0.38, 0, true);
      // Hoodie torso
      addBox(st, 0.48, 0.68, 0.28, s.hoodie, 0, 1.06, 0, true);
      // Hood collar & sleeves
      addCyl(st, 0.22, 0.24, 0.14, 8, s.hoodie, 0, 1.42, -0.02, false);
      addBox(st, 0.14, 0.56, 0.15, s.hoodie, -0.31, 1.04, 0.04, true);
      addBox(st, 0.14, 0.56, 0.15, s.hoodie, 0.31, 1.04, 0.04, true);
      // Head
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mat.skinTone);
      head.position.set(0, 1.56, 0);
      head.castShadow = true;
      st.add(head);
      // Backpack
      addBox(st, 0.34, 0.44, 0.16, s.hoodie === mat.jetBlack ? mat.carnelian : mat.jetBlack, 0, 1.08, -0.2, true);
      site.add(st);
      studentNodes.push({ group: st, baseY: 0.08, baseRotY: s.rotY, phase: s.phase });
    }

    // Street lamp, trash/recycling bins, wheel stops & grounded west-side picnic tables
    addLampPost(site, 5.2, 0.08, 3.2, 4.4);
    for (const [bx, bm] of [[4.1, mat.charcoal], [4.75, mat.carnelianDark]]) {
      addBox(site, 0.52, 0.88, 0.52, bm, bx, 0.52, 2.2, true);
      addBox(site, 0.58, 0.1, 0.58, mat.steel, bx, 0.98, 2.2, false);
    }
    // Concrete parking wheel stops under truck tires
    for (const wx of [-2.15, 2.55]) {
      addBox(site, 0.3, 0.16, 2.8, mat.concrete, wx, 0.14, -0.35, false);
    }
    // Rear stainless roof-access ladder on the repurposed 1985 fire rescue truck
    for (const lz of [-0.28, 0.28]) {
      addCyl(truck, 0.025, 0.025, 2.25, 6, mat.steel, -3.72, 2.05, lz, false);
    }
    for (let r = 0; r < 6; r++) {
      addCyl(truck, 0.02, 0.02, 0.56, 6, mat.steel, -3.72, 1.15 + r * 0.36, 0, false).rotation.x = Math.PI / 2;
    }
    // Grounded timber & steel picnic tables on the west/south apron (clear of east tables)
    addPicnicTable(site, -5.2, 5.6, 0.08);
    addPicnicTable(site, -1.8, 6.2, -0.05);

    group.add(site);
    anchors.louiesLunch = new THREE.Vector3(x, y + 1.5, z);
  }

  // ---------------------------------------------------------------------------
  // 2. RISLEY HALL ("HOGWARTS") (x = 219.4, z = -560.3)
  // ---------------------------------------------------------------------------
  function buildRisleyHall() {
    const x = 219.4;
    const z = -560.3;
    const risleyCorners = [[-19, -12], [19, -12], [-19, 12], [19, 12]];
    let maxCornerH = -Infinity;
    let minCornerH = Infinity;
    for (const [dx, dz] of risleyCorners) {
      const ch = getH(x + dx, z + dz);
      if (ch > maxCornerH) maxCornerH = ch;
      if (ch < minCornerH) minCornerH = ch;
    }
    const y = maxCornerH + 0.1;

    const risley = new THREE.Group();
    risley.name = 'RisleyHall';
    risley.position.set(x, y, z);

    // Sunk limestone foundation plinth extending 2.5m below lowest corner DEM
    const plinthTop = 0.7;
    const plinthBot = minCornerH - 2.5 - y;
    const plinthH = plinthTop - plinthBot;
    addBox(risley, 38, plinthH, 24, mat.limestone, 0, plinthBot + plinthH * 0.5, 0, true);

    // Main Tudor Gothic Great Hall block (red brick + limestone trim)
    addBox(risley, 34, 13.5, 16, mat.brickRed, 0, 7.4, -2.5, true);
    addBox(risley, 34.2, 0.14, 16.2, mat.gorgeStone, 0, 13.72, -2.5, false);
    addBox(risley, 34.4, 0.65, 16.4, mat.limestone, 0, 14.1, -2.5, true);
    addGableRoof(risley, 16.6, 6.2, 34.4, mat.slateRoof, 0, 14.4, -2.5, false);
    // Three runs broken around the ridge chimneys at x = +/-8.5
    for (const [x0, x1] of [[-16.9, -9.9], [-7.1, 7.1], [9.9, 16.9]]) addRidgeCrest(risley, x0, -2.5, x1, -2.5, 20.6);

    // Projecting East & West Tudor wings forming a shallow courtyard
    const wingBargeSlope = Math.atan2(5.0, 4.95);
    const wingBargeLen = Math.hypot(4.95, 5.0) + 0.12;
    for (const sx of [-13.5, 13.5]) {
      addBox(risley, 9.5, 12.2, 11, mat.brickRed, sx, 6.8, 5.8, true);
      addBox(risley, 9.9, 0.55, 11.4, mat.limestone, sx, 12.9, 5.8, true);
      addGableRoof(risley, 9.9, 5.0, 11.4, mat.slateRoof, sx, 13.15, 5.8, true);
      // Dark-oak Tudor gable bargeboards & timber eave brackets on projecting wing gables
      for (const bSide of [-1, 1]) {
        const barge = addBox(risley, wingBargeLen, 0.22, 0.18, mat.timberDark, sx + bSide * 2.475, 13.15 + 2.5, 11.54, false);
        barge.rotation.z = -bSide * wingBargeSlope;
        const brk = addBox(risley, 0.2, 0.78, 0.22, mat.timberDark, sx + bSide * 4.55, 12.45, 11.38, false);
        brk.rotation.z = -bSide * 0.55;
      }
    }

    // Battlements (crenellations) along the central parapet above the Great Hall
    for (let i = -7; i <= 7; i++) {
      addBox(risley, 1.15, 1.05, 0.7, mat.limestone, i * 2.15, 14.85, 5.45, true);
    }

    // Corner octagonal Gothic turret (southeast corner facing Thurston Ave / Louie's)
    const turretX = 16.8;
    const turretZ = 9.8;
    addCyl(risley, 3.55, 3.65, plinthH, 8, mat.limestone, turretX, plinthBot + plinthH * 0.5, turretZ, true);
    addCyl(risley, 3.2, 3.45, 22.5, 8, mat.brickRed, turretX, 9.8, turretZ, true);
    addCyl(risley, 3.38, 3.38, 0.14, 8, mat.gorgeStone, turretX, 13.62, turretZ, false);
    addCyl(risley, 3.45, 3.45, 0.65, 8, mat.limestone, turretX, 14.0, turretZ, true);
    addCyl(risley, 3.42, 3.38, 0.16, 8, mat.gorgeStone, turretX, 20.0, turretZ, false);
    addCyl(risley, 3.65, 3.45, 1.1, 8, mat.limestone, turretX, 20.6, turretZ, true);
    // Turret battlements (8 merlons around octagon)
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const mx = turretX + Math.cos(ang) * 3.15;
      const mz = turretZ + Math.sin(ang) * 3.15;
      const merlon = addBox(risley, 1.15, 1.25, 0.65, mat.limestone, mx, 21.7, mz, true);
      merlon.rotation.y = -ang + Math.PI / 2;
    }
    // Conical slate turret spire cap inset slightly behind battlements
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.5, 5.2, 8), mat.slateRoof);
    spire.position.set(turretX, 23.6, turretZ);
    spire.castShadow = true;
    risley.add(spire);

    // Narrow limestone-framed glowing arrow-slit lancets around the upper brick shaft of the SE octagonal turret
    for (let i = 0; i < 8; i++) {
      const ang = (i + 0.5) * (Math.PI / 4);
      const sx = turretX + Math.sin(ang) * 3.04;
      const sz = turretZ + Math.cos(ang) * 3.04;
      const slitGrp = new THREE.Group();
      slitGrp.position.set(sx, 17.4, sz);
      slitGrp.rotation.y = ang;
      addBox(slitGrp, 0.54, 2.05, 0.22, mat.limestone, 0, 0, 0, false);
      addBox(slitGrp, 0.24, 1.72, 0.26, mat.warmWindow, 0, 0, 0.02, false);
      addBox(slitGrp, 0.66, 0.14, 0.3, mat.limestone, 0, -1.04, 0.04, false);
      addBox(slitGrp, 0.62, 0.14, 0.28, mat.limestone, 0, 1.04, 0.04, false);
      risley.add(slitGrp);
    }

    // Wrought-iron finial & weathervane atop the conical slate turret spire (apex y ~ 26.2)
    addCyl(risley, 0.045, 0.065, 2.2, 6, mat.jetBlack, turretX, 27.15, turretZ, true);
    const spireOrb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), mat.jetBlack);
    spireOrb.position.set(turretX, 26.45, turretZ);
    risley.add(spireOrb);
    addBox(risley, 1.15, 0.055, 0.055, mat.jetBlack, turretX, 27.25, turretZ, false);
    addBox(risley, 0.055, 0.055, 1.15, mat.jetBlack, turretX, 27.25, turretZ, false);
    const vaneBar = addBox(risley, 1.35, 0.06, 0.04, mat.jetBlack, turretX, 27.85, turretZ, false);
    vaneBar.rotation.y = 0.45;
    const vaneTail = addBox(risley, 0.42, 0.34, 0.04, mat.jetBlack, turretX - Math.cos(0.45) * 0.52, 27.88, turretZ + Math.sin(0.45) * 0.52, false);
    vaneTail.rotation.y = 0.45;
    const vaneTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 4), mat.jetBlack);
    vaneTip.position.set(turretX + Math.cos(0.45) * 0.68, 27.85, turretZ - Math.sin(0.45) * 0.68);
    vaneTip.rotation.z = -Math.PI / 2;
    vaneTip.rotation.y = 0.45;
    risley.add(vaneTip);

    // 4 projecting gabled slate roof dormers along the Great Hall south & north roof slopes (y ~ 15.6..18.2)
    for (const dSide of [1, -1]) {
      const dzBase = -2.5 + dSide * 5.25;
      for (const dx of [-12.2, -4.4, 4.4, 12.2]) {
        const dorm = new THREE.Group();
        dorm.position.set(dx, 16.55, dzBase);
        if (dSide < 0) dorm.rotation.y = Math.PI;
        // Slate dormer body penetrating cleanly into main roof slope
        addBox(dorm, 2.1, 2.05, 3.0, mat.slateRoof, 0, 0, -0.45, true);
        // Limestone cheek framing, sill, lintel & mullioned casement
        addBox(dorm, 1.72, 1.76, 0.22, mat.limestone, 0, -0.04, 1.02, false);
        addBox(dorm, 1.36, 1.44, 0.16, mat.warmWindow, 0, -0.04, 1.1, false);
        addBox(dorm, 0.11, 1.48, 0.22, mat.limestone, 0, -0.04, 1.14, false);
        addBox(dorm, 1.42, 0.1, 0.22, mat.limestone, 0, 0.12, 1.14, false);
        addBox(dorm, 1.94, 0.16, 0.34, mat.limestone, 0, -0.92, 1.12, false);
        // Miniature gabled slate cap + limestone rake coping & apex finial
        addGableRoof(dorm, 2.48, 1.28, 3.25, mat.slateRoof, 0, 1.0, -0.4, true);
        addGableRoof(dorm, 2.6, 1.34, 0.24, mat.limestone, 0, 0.98, 1.16, true);
        addCyl(dorm, 0.08, 0.11, 0.42, 6, mat.limestone, 0, 2.45, 1.16, false);
        risley.add(dorm);
      }
    }

    // Stepped limestone wall buttresses flanking the Great Hall lancet bays (south & north walls)
    for (const bx of [-5.1, 5.1, 8.5]) {
      addBox(risley, 0.92, 5.2, 0.85, mat.limestone, bx, 3.2, 5.75, true);
      addBox(risley, 0.76, 4.4, 0.64, mat.limestone, bx, 8.0, 5.68, true);
      addBox(risley, 0.58, 3.6, 0.44, mat.limestone, bx, 12.0, 5.6, true);
    }
    for (const bx of [-12.0, -5.1, 5.1, 12.0]) {
      addBox(risley, 0.92, 5.2, 0.85, mat.limestone, bx, 3.2, -10.75, true);
      addBox(risley, 0.76, 4.4, 0.64, mat.limestone, bx, 8.0, -10.68, true);
      addBox(risley, 0.58, 3.6, 0.44, mat.limestone, bx, 12.0, -10.6, true);
    }

    // Pointed-arch Gothic entrance portal (center front) with true extruded pointed arch
    const portal = new THREE.Group();
    portal.position.set(0, 0.7, 5.7);
    addBox(portal, 7.6, 8.8, 2.2, mat.limestone, 0, 4.4, 0, true);
    addGableRoof(portal, 7.8, 3.6, 2.4, mat.limestone, 0, 8.8, 0, true);
    addPointedGothicWindow(portal, 3.2, 5.4, 0, 3.1, 1.02, 0, mat.limestone, mat.timberDark, false);
    // Recessed dark-oak Tudor double doors, wrought-iron strap hinges & timber lintel/bracket trim
    addBox(portal, 2.75, 4.1, 0.16, mat.timberDark, 0, 2.5, 1.14, false);
    addBox(portal, 0.12, 4.2, 0.12, mat.jetBlack, 0, 2.5, 1.24, false);
    addBox(portal, 3.1, 0.2, 0.22, mat.timberDark, 0, 4.55, 1.18, false);
    for (const dSide of [-1, 1]) {
      for (const hy of [1.25, 2.5, 3.75]) {
        addBox(portal, 1.05, 0.08, 0.05, mat.jetBlack, dSide * 0.78, hy, 1.24, false);
      }
      const pBrk = addBox(portal, 0.18, 0.68, 0.2, mat.timberDark, dSide * 1.48, 4.22, 1.2, false);
      pBrk.rotation.z = dSide * 0.48;
    }
    // Wrought-iron hanging Gothic portal lantern
    addCyl(portal, 0.035, 0.035, 0.72, 6, mat.jetBlack, 0, 5.72, 1.35, false);
    const portalLanternGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), mat.lampGlobe);
    portalLanternGlobe.position.set(0, 5.2, 1.35);
    portal.add(portalLanternGlobe);
    addCyl(portal, 0.05, 0.3, 0.2, 6, mat.jetBlack, 0, 5.48, 1.35, false);
    // Projecting dripstone hood molding + carved pointed-arch raking dripstones & corbel stops (>= 0.12m proud)
    addBox(portal, 4.1, 0.24, 0.42, mat.limestone, 0, 5.95, 1.18, true);
    for (const hx of [-2.0, 2.0]) {
      addBox(portal, 0.24, 0.55, 0.36, mat.limestone, hx, 5.65, 1.16, false);
    }
    for (const side of [-1, 1]) {
      const drip = addBox(portal, 2.18, 0.22, 0.26, mat.limestone, side * 0.92, 5.42, 1.24, true);
      drip.rotation.z = -side * 0.68;
      addBox(portal, 0.28, 0.30, 0.28, mat.limestone, side * 1.82, 4.62, 1.24, false);
    }
    addBox(portal, 0.34, 0.44, 0.30, mat.limestone, 0, 6.26, 1.26, true);
    risley.add(portal);

    // Projecting 2-story octagonal Tudor limestone oriel bay window on the Great Hall courtyard facade
    const oriel = new THREE.Group();
    oriel.position.set(-6.8, 0, 5.85);
    // Stepped stone corbel tiers supporting cantilevered oriel bay
    addCyl(oriel, 1.15, 0.45, 0.9, 8, mat.limestone, 0, 3.35, 0.1, true);
    addCyl(oriel, 1.72, 1.18, 0.75, 8, mat.limestone, 0, 4.15, 0.15, true);
    // Two-story octagonal limestone bay body & horizontal stone transom belt
    addCyl(oriel, 1.85, 1.85, 7.1, 8, mat.limestone, 0, 8.05, 0.2, true);
    addCyl(oriel, 1.98, 1.98, 0.36, 8, mat.limestone, 0, 8.05, 0.2, true);
    addCyl(oriel, 2.04, 1.92, 0.52, 8, mat.limestone, 0, 11.75, 0.2, true);
    // Glowing mullioned casement facets on front 5 faces of the octagonal oriel
    for (let f = -2; f <= 2; f++) {
      const ang = f * (Math.PI / 4);
      const fx = Math.sin(ang) * 1.76;
      const fz = 0.2 + Math.cos(ang) * 1.76;
      for (const wy of [6.3, 9.85]) {
        const pane = addBox(oriel, 0.96, 2.45, 0.14, mat.warmWindow, fx, wy, fz, false);
        pane.rotation.y = ang;
        const mul = addBox(oriel, 0.1, 2.5, 0.2, mat.limestone, fx, wy, fz, false);
        mul.rotation.y = ang;
      }
    }
    // Crenelated limestone parapet cap atop oriel bay
    for (let m = -2; m <= 2; m++) {
      const ang = m * (Math.PI / 4);
      const merl = addBox(oriel, 0.62, 0.68, 0.36, mat.limestone, Math.sin(ang) * 1.82, 12.32, 0.2 + Math.cos(ang) * 1.82, true);
      merl.rotation.y = ang;
    }
    risley.add(oriel);

    // Tall warm glowing Great Hall Gothic lancet windows — arch-clipped pointed Gothic glazing + stone dripstone hood moldings
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const wx = i * 3.4;
      if (i !== -2) {
        addPointedGothicWindow(risley, 1.22, 5.35, wx, 8.6, 5.5, 0, mat.limestone, mat.warmWindow, true);
        // Projecting limestone dripstone hood molding with label stops
        addBox(risley, 1.78, 0.2, 0.36, mat.limestone, wx, 11.55, 5.66, false);
        addBox(risley, 0.18, 0.55, 0.32, mat.limestone, wx - 0.82, 11.24, 5.64, false);
        addBox(risley, 0.18, 0.55, 0.32, mat.limestone, wx + 0.82, 11.24, 5.64, false);
      }
      addPointedGothicWindow(risley, 1.22, 5.35, wx, 8.6, -10.5, Math.PI, mat.limestone, mat.warmWindow, true);
      addBox(risley, 1.78, 0.2, 0.36, mat.limestone, wx, 11.55, -10.66, false);
    }

    // Limestone steps + iron rails down from the entrance terrace to the locally grounded lawn
    const stoopLawnY = getH(x, z + 13.2) - y;
    addStoop(risley, 0, stoopLawnY, 12.0, 0, 4.4, mat.limestone, mat.jetBlack);
    if (plinthTop > stoopLawnY + 0.58) {
      const upperRise = plinthTop - (stoopLawnY + 0.54);
      const upperSteps = Math.max(2, Math.ceil(upperRise / 0.22));
      for (let s = 0; s < upperSteps; s++) {
        const stepTop = plinthTop - (s / upperSteps) * upperRise;
        const stepH = stepTop - (stoopLawnY - 0.6);
        const stepZ = 10.6 + (s / upperSteps) * 1.4;
        addBox(risley, 4.4, stepH, 0.44, mat.limestone, 0, (stoopLawnY - 0.6) + stepH * 0.5, stepZ, true);
      }
    }
    // Terrain-following bluestone courtyard main walk + curving branch paths to East & West Tudor wings
    addTerrainWalkway(risley, 0, 13.2, 0, 29.0, 3.6, mat.bluestone, mat.limestone);
    addTerrainWalkway(risley, 0, 18.2, -13.5, 13.2, 2.2, mat.bluestone);
    addTerrainWalkway(risley, 0, 18.2, 13.5, 13.2, 2.2, mat.bluestone);

    // Terrain-grounded octagonal Llenroc stone courtyard centerpiece planter/sundial plinth at walk focal point
    const fpZ = 18.2;
    const fpY = getH(x, z + fpZ) - y;
    const fpMinY = Math.min(
      getH(x - 2.6, z + fpZ),
      getH(x + 2.6, z + fpZ),
      getH(x, z + fpZ - 2.6),
      getH(x, z + fpZ + 2.6)
    ) - y;
    const apronH = Math.max(0.7, fpY + 0.14 - (fpMinY - 0.65));
    addCyl(risley, 2.65, 2.8, apronH, 8, mat.bluestone, 0, fpY + 0.14 - apronH / 2, fpZ, true);
    addCyl(risley, 2.72, 2.78, 0.12, 8, mat.limestone, 0, fpY + 0.16, fpZ, false);
    // Sunk octagonal Llenroc planter ring & limestone coping
    addCyl(risley, 1.32, 1.42, 1.45, 8, mat.llenroc, 0, fpY + 0.25, fpZ, true);
    addCyl(risley, 1.44, 1.44, 0.16, 8, mat.limestone, 0, fpY + 1.02, fpZ, true);
    // Low ornamental evergreen border ring + central carved limestone sundial pedestal & bronze gnomon
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), mat.pineGreen);
      bush.position.set(Math.cos(a) * 0.85, fpY + 1.15, fpZ + Math.sin(a) * 0.85);
      bush.scale.set(1.1, 0.72, 1.1);
      bush.castShadow = true;
      risley.add(bush);
    }
    addCyl(risley, 0.34, 0.44, 0.95, 8, mat.limestone, 0, fpY + 1.48, fpZ, true);
    addCyl(risley, 0.48, 0.42, 0.12, 8, mat.limestone, 0, fpY + 2.0, fpZ, true);
    addCyl(risley, 0.38, 0.38, 0.05, 12, mat.darkBronze, 0, fpY + 2.08, fpZ, false);
    const dialGnomon = addBox(risley, 0.04, 0.34, 0.28, mat.darkBronze, 0, fpY + 2.24, fpZ, false);
    dialGnomon.rotation.x = -0.35;

    // Low Llenroc & limestone stone edging flanking the front lawn walk (z = 21.2..27.8)
    for (const side of [-1, 1]) {
      const ex = side * 2.08;
      for (const ez of [22.2, 24.8, 27.2]) {
        const ey = getH(x + ex, z + ez) - y;
        addBox(risley, 0.36, 0.78, 2.45, mat.llenroc, ex, ey - 0.14, ez, true);
        addBox(risley, 0.42, 0.1, 2.5, mat.limestone, ex, ey + 0.28, ez, false);
      }
    }
    // Courtyard benches, period lamps, foundation shrubs & shade trees framing Risley's front lawn
    addBench(risley, -4.8, 22.0, Math.PI / 2);
    addBench(risley, 4.8, 22.0, -Math.PI / 2);
    addLampPost(risley, -3.2, getH(x - 3.2, z + 18.5) - y, 18.5, 4.1);
    addLampPost(risley, 3.2, getH(x + 3.2, z + 18.5) - y, 18.5, 4.1);
    for (const [sx, sz, sc] of [
      [-6.8, 10.6, 1.0], [-9.2, 12.4, 0.9], [6.8, 10.6, 1.0], [9.2, 12.4, 0.9],
      [-16.8, 13.2, 1.05], [16.8, 13.2, 1.05],
    ]) {
      addShrubCluster(risley, sx, sz, sc);
    }
    addDeciduousTree(risley, -11.5, 24.5, 0.95);
    addDeciduousTree(risley, 11.5, 24.5, 0.9);

    // Wait Ave stone gate pillars (Llenroc piers, limestone caps, lanterns) at the front walk
    for (const sx of [-3.4, 3.4]) {
      const py = getH(x + sx, z + 29) - y;
      addBox(risley, 1.3, 3.4, 1.3, mat.llenroc, sx, py + 1.2, 29, true);
      addBox(risley, 1.6, 0.35, 1.6, mat.limestone, sx, py + 3.05, 29, true);
      addCyl(risley, 0.22, 0.3, 0.6, 6, mat.lampGlobe, sx, py + 3.5, 29, false);
      const gateLanternHalo = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), mat.amberHalo);
      gateLanternHalo.position.set(sx, py + 3.5, 29);
      gateLanternHalo.castShadow = false;
      gateLanternHalo.receiveShadow = false;
      risley.add(gateLanternHalo);
      addBox(risley, 0.55, 0.12, 0.55, mat.jetBlack, sx, py + 3.86, 29, false);
      const wx = sx + Math.sign(sx) * 5.6;
      const wallY = getH(x + wx, z + 29) - y;
      addBox(risley, 10, 1.6, 0.5, mat.llenroc, wx, wallY + 0.15, 29, true);
      // Patinated limestone coping cap along Wait Ave flanking stone wall
      addBox(risley, 10.2, 0.14, 0.64, mat.limestone, wx, wallY + 1.0, 29, false);
      // Grounded stone bollard with bronze lantern trim framing Risley front walk
      const bY = getH(x + sx * 0.72, z + 25.4) - y;
      addCyl(risley, 0.2, 0.24, 1.05, 8, mat.limestone, sx * 0.72, bY + 0.38, 25.4, true);
      addCyl(risley, 0.22, 0.22, 0.12, 8, mat.darkBronze, sx * 0.72, bY + 0.94, 25.4, false);
    }
    // Bronze commemorative plaque on east Wait Ave gate pillar
    addBox(risley, 0.56, 0.38, 0.06, mat.darkBronze, 3.4, getH(x + 3.4, z + 29) - y + 1.75, 29.66, false);
    // Open wrought-iron Gothic courtyard gate leaves pinned back inward from Wait Ave pillars (5.3m clear walk)
    {
      const rPickets = [];
      for (const sx of [-3.4, 3.4]) {
        const sgn = Math.sign(sx);
        const gxLeaf = sx - sgn * 0.72;
        const gz0 = 28.35;
        const gz1 = 26.75;
        const gBaseY = getH(x + gxLeaf, z + 27.55) - y;
        for (const barY of [0.22, 1.04, 1.86]) {
          addBox(risley, 0.055, 0.05, 1.62, mat.darkBronze, gxLeaf, gBaseY + barY, (gz0 + gz1) * 0.5, false);
        }
        for (const ez of [gz0, gz1]) {
          addBox(risley, 0.075, 1.82, 0.075, mat.darkBronze, gxLeaf, gBaseY + 1.00, ez, false);
        }
        for (let pi = 0; pi < 7; pi++) {
          rPickets.push([gxLeaf, gBaseY + 1.04, gz0 + (gz1 - gz0) * ((pi + 0.5) / 7)]);
        }
      }
      const rPicketInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.026, 1.70, 0.026), mat.darkBronze, rPickets.length);
      const rFinialInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.032, 0.14, 5), mat.weatherSteel, rPickets.length);
      const rDummy = new THREE.Object3D();
      for (let i = 0; i < rPickets.length; i++) {
        const [rxP, ryP, rzP] = rPickets[i];
        rDummy.position.set(rxP, ryP, rzP);
        rDummy.updateMatrix();
        rPicketInst.setMatrixAt(i, rDummy.matrix);
        rDummy.position.set(rxP, ryP + 0.92, rzP);
        rDummy.updateMatrix();
        rFinialInst.setMatrixAt(i, rDummy.matrix);
      }
      rPicketInst.instanceMatrix.needsUpdate = true;
      rFinialInst.instanceMatrix.needsUpdate = true;
      risley.add(rPicketInst);
      risley.add(rFinialInst);
    }

    // Stone-mullioned & silled Tudor Gothic casement bays on East & West wings + gable coping bands & apex stone finials
    for (const sx of [-13.5, 13.5]) {
      for (let ix = -1; ix <= 1; ix++) {
        for (let iy = -1; iy <= 1; iy++) {
          const wx = sx + ix * 2.85;
          const wy = 6.8 + iy * 3.35;
          addBox(risley, 1.48, 2.16, 0.2, mat.limestone, wx, wy, 11.34, false);
          addBox(risley, 1.16, 1.82, 0.14, mat.warmWindow, wx, wy, 11.42, false);
          // Central vertical limestone mullion, horizontal transom, projecting stone sill & drip hood
          addBox(risley, 0.12, 1.86, 0.22, mat.limestone, wx, wy, 11.46, false);
          addBox(risley, 1.24, 0.11, 0.22, mat.limestone, wx, wy + 0.18, 11.46, false);
          addBox(risley, 1.66, 0.18, 0.36, mat.limestone, wx, wy - 1.08, 11.46, false);
          addBox(risley, 1.62, 0.16, 0.32, mat.limestone, wx, wy + 1.12, 11.46, false);
        }
      }
      // Limestone gable coping bands along wing roof rakes & carved stone apex finial
      const rakeLen = Math.hypot(4.95, 5.0);
      const rakeAng = Math.atan2(5.0, 4.95);
      for (const side of [-1, 1]) {
        const coping = addBox(risley, rakeLen + 0.3, 0.28, 0.42, mat.limestone, sx + side * 2.48, 15.68, 11.48, true);
        coping.rotation.z = -side * rakeAng;
      }
      addCyl(risley, 0.2, 0.28, 0.72, 8, mat.limestone, sx, 18.42, 11.48, true);
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.75, 8), mat.limestone);
      finial.position.set(sx, 19.12, 11.48);
      finial.castShadow = true;
      risley.add(finial);

      // Stone-mullioned Tudor casement window bays along inner-courtyard-facing walls (x = +/-8.75)
      const innerX = sx > 0 ? 8.75 : -8.75;
      const nDir = sx > 0 ? -1 : 1;
      for (const wz of [7.1, 9.8]) {
        for (const wy of [4.1, 7.35, 10.6]) {
          addBox(risley, 0.2, 2.16, 1.48, mat.limestone, innerX + nDir * 0.04, wy, wz, false);
          addBox(risley, 0.14, 1.82, 1.16, mat.warmWindow, innerX + nDir * 0.12, wy, wz, false);
          addBox(risley, 0.22, 1.86, 0.12, mat.limestone, innerX + nDir * 0.16, wy, wz, false);
          addBox(risley, 0.22, 0.11, 1.24, mat.limestone, innerX + nDir * 0.16, wy + 0.18, wz, false);
          addBox(risley, 0.36, 0.18, 1.66, mat.limestone, innerX + nDir * 0.16, wy - 1.08, wz, false);
          addBox(risley, 0.32, 0.16, 1.62, mat.limestone, innerX + nDir * 0.16, wy + 1.12, wz, false);
        }
      }
    }

    // Tall Tudor brick chimneys crowned with clusters of 3 octagonal terracotta chimney pots & limestone rings
    for (const chX of [-8.5, 8.5]) {
      addBox(risley, 1.8, 5.4, 1.8, mat.brickRed, chX, 19.2, -2.5, true);
      addBox(risley, 2.15, 0.45, 2.15, mat.limestone, chX, 22.0, -2.5, true);
      for (const potOff of [-0.58, 0, 0.58]) {
        addCyl(risley, 0.18, 0.24, 0.95, 8, mat.terracotta, chX + potOff, 22.68, -2.5, true);
        addCyl(risley, 0.23, 0.23, 0.14, 8, mat.limestone, chX + potOff, 23.12, -2.5, false);
        addCyl(risley, 0.13, 0.13, 0.08, 8, mat.charcoal, chX + potOff, 23.18, -2.5, false);
      }
    }

    // Grounded limestone monument sign beside the Risley front walk
    addMonumentSign(risley, -4.6, 26.2, 0.14, 'RISLEY HALL', '#B31B1B', '#FFFFFF', 4.2);

    // Soft additive Great Hall / Entrance amber aura (0 PointLights)
    const risleyHalo = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 8), mat.amberHalo);
    risleyHalo.position.set(0, 5.4, 7.6);
    risleyHalo.castShadow = false;
    risleyHalo.receiveShadow = false;
    risley.add(risleyHalo);

    group.add(risley);
    anchors.risleyHall = new THREE.Vector3(x, y + 12, z);
  }

  function pickEdge(pts, ox, oz, score, avoid = null) {
    let best = null;
    forEachEdge(pts, 8, (e) => {
      const tx = e.mx + e.nx * 4;
      const tz = e.mz + e.nz * 4;
      if (avoid && pointInPoly(tx + ox, tz + oz, avoid)) return;
      const s = score(e);
      if (!best || s > best.s) best = { ...e, s };
    });
    return best;
  }

  function addEdgeWall(parent, e, y, h, material, out = 0.1, thick = 0.3, lenScale = 1) {
    const m = addBox(parent, e.len * lenScale, h, thick, material, e.mx + e.nx * out, y, e.mz + e.nz * out, false);
    m.rotation.y = e.rotY;
    return m;
  }

  // ---------------------------------------------------------------------------
  // 3. BALCH HALL (1929 Collegiate Gothic quadrangle, Llenroc stone + limestone, slate)
  //    Real OSM footprint; steep slate roofs, stepped stone gables, Balch Arch on the south front
  // ---------------------------------------------------------------------------
  const BALCH_FOOTPRINT = [[379.4, -627.5], [388.1, -619.4], [403.3, -635.7], [390.6, -647.5], [388.9, -649.1], [396.9, -657.8], [406.4, -648.9], [416.1, -659.3], [424.6, -651.3], [414.7, -640.7], [423.8, -632.2], [415.6, -623.4], [414.2, -624.7], [412.1, -626.7], [393.1, -606.5], [382.0, -594.6], [383.8, -592.9], [379.4, -588.2], [389.8, -578.5], [400.6, -568.4], [402.1, -570.1], [410.2, -562.4], [442.4, -596.4], [443.4, -597.4], [432.6, -607.6], [431.0, -609.1], [439.4, -618.1], [443.3, -614.5], [457.1, -629.4], [465.4, -621.6], [450.8, -605.9], [465.9, -591.7], [463.5, -589.1], [465.6, -587.1], [459.8, -580.9], [451.1, -589.0], [447.5, -585.2], [449.1, -583.8], [447.9, -582.4], [446.5, -581.0], [445.1, -582.4], [442.0, -579.0], [445.4, -575.9], [437.9, -567.9], [433.9, -571.6], [429.6, -567.1], [418.5, -555.1], [420.0, -553.7], [412.1, -545.1], [408.2, -548.7], [401.8, -541.7], [398.7, -538.4], [390.1, -546.4], [395.9, -552.6], [390.5, -557.8], [392.1, -559.5], [369.7, -580.4], [368.3, -578.9], [362.0, -584.9], [356.3, -578.7], [342.0, -592.0], [349.5, -600.1], [347.0, -602.5], [355.2, -611.3], [365.5, -601.7], [366.3, -602.6], [369.1, -600.0], [379.2, -610.8], [371.0, -618.5]];

  function buildBalchHall() {
    const x = 409.9;
    const z = -595.4;
    const fp = prepFootprint(BALCH_FOOTPRINT, x, z);
    const y = fp.minH;
    const balch = new THREE.Group();
    balch.name = 'BalchHall';
    balch.position.set(x, y, z);
    const ground = groundFor(balch);
    const relTop = fp.maxH - y;
    const wallTop = relTop + 11.6;

    addFootprintMass(balch, fp.pts, -2.5, wallTop + 2.5, mat.llenroc);
    // Limestone water table following each facade's own grade
    forEachEdge(fp.pts, 1.5, (e) => {
      const gy = Math.min(ground(e.a[0], e.a[1]), ground(e.b[0], e.b[1]));
      const gt = Math.max(ground(e.a[0], e.a[1]), ground(e.b[0], e.b[1]));
      addEdgeWall(balch, e, (gy - 0.6 + gt + 1.0) / 2, gt - gy + 1.6, mat.limestone, 0.12, 0.3, 1.0 + 0.3 / e.len);
    });
    addFootprintMass(balch, fp.pts, wallTop - 0.4, 0.62, mat.limestone, { offset: 0.24 });
    addFootprintMass(balch, fp.pts, wallTop + 0.22, 0, mat.slateRoof, { offset: 0.5, roofRise: 5.4, roofInset: 4.6 });

    addFootprintFacade(balch, fp.pts, ground, wallTop, {
      floorH: 3.0, firstY: 1.3, winW: 1.0, winH: 1.85, spacing: 2.7, endInset: 1.8, minEdge: 6,
      mullionMat: mat.limestone, sillMat: mat.limestone,
    });

    // Stepped Llenroc gables with limestone copings on every short wing end
    forEachEdge(fp.pts, 8, (e) => {
      if (e.len > 16.5) return;
      const inA = pointInPoly(e.mx - e.nx * 4, e.mz - e.nz * 4, fp.pts);
      const outL = !pointInPoly(e.a[0] - e.ux * 1.5 - e.nx * 4, e.a[1] - e.uz * 1.5 - e.nz * 4, fp.pts);
      const outR = !pointInPoly(e.b[0] + e.ux * 1.5 - e.nx * 4, e.b[1] + e.uz * 1.5 - e.nz * 4, fp.pts);
      if (!inA || !outL || !outR) return;
      const g = addGableRoof(balch, e.len + 0.2, 5.9, 0.75, mat.llenroc, e.mx + e.nx * 0.12, wallTop - 0.4, e.mz + e.nz * 0.12);
      g.rotation.y = e.rotY;
      const cap = addGableRoof(balch, e.len + 0.9, 6.3, 0.95, mat.limestone, e.mx + e.nx * 0.06, wallTop - 0.55, e.mz + e.nz * 0.06);
      cap.rotation.y = e.rotY;
      cap.scale.set(1, 1, 0.9);
      addBox(balch, 0.7, 1.4, 0.7, mat.limestone, e.mx + e.nx * 0.1, wallTop + 6.0, e.mz + e.nz * 0.1, true);
      addPointedGothicWindow(balch, 2.1, 3.5, e.mx + e.nx * 0.45, wallTop + 1.4, e.mz + e.nz * 0.45, e.rotY, mat.limestone, mat.warmWindow, true);
    });

    // Balch Arch vaulted Gothic gatehouse on the longest south-facing facade (2.8m deep projection)
    const front = pickEdge(fp.pts, x, z, (e) => e.nz * 2 + e.len * 0.05 + e.mz * 0.02);
    if (front) {
      const gy = Math.max(ground(front.mx, front.mz), ground(front.mx + front.nx * 4, front.mz + front.nz * 4));
      const gate = new THREE.Group();
      gate.position.set(front.mx + front.nx * 0.2, gy, front.mz + front.nz * 0.2);
      gate.rotation.y = front.rotY;
      const gateWallH = wallTop - gy + 3.5;
      // Left & right gatehouse masonry piers + upper spandrel wall framing a true recessed 2.8m passage
      addBox(gate, 2.85, gateWallH, 2.8, mat.limestone, -3.38, gateWallH / 2 - 2.5, 1.4, true);
      addBox(gate, 2.85, gateWallH, 2.8, mat.limestone, 3.38, gateWallH / 2 - 2.5, 1.4, true);
      addBox(gate, 4.0, Math.max(4.8, gateWallH - 6.1), 2.8, mat.limestone, 0, 6.1 + Math.max(4.8, gateWallH - 6.1) / 2 - 2.5, 1.4, true);
      addGableRoof(gate, 10.2, 5.2, 2.95, mat.limestone, 0, wallTop - gy + 1.0, 1.4);
      addRidgeCrest(gate, 0, 0.1, 0, 2.15, wallTop - gy + 6.2, 0.62);

      // Horizontal Gothic limestone cornice band & trefoil relief frieze across gatehouse
      addBox(gate, 10.3, 0.42, 3.1, mat.limestone, 0, wallTop - gy + 0.92, 1.42, true);
      const friezeCount = 9;
      const friezeInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.36, 0.24), mat.limestone, friezeCount);
      const fDummy = new THREE.Object3D();
      for (let fi = 0; fi < friezeCount; fi++) {
        fDummy.position.set(-4.0 + fi * 1.0, wallTop - gy + 0.56, 2.88);
        fDummy.rotation.set(0, 0, Math.PI / 4);
        fDummy.updateMatrix();
        friezeInst.setMatrixAt(fi, fDummy.matrix);
      }
      friezeInst.instanceMatrix.needsUpdate = true;
      gate.add(friezeInst);

      // Flanking stepped limestone buttress pinnacles + central gable apex finial
      for (const bx of [-4.75, 4.75]) {
        addBox(gate, 1.05, gateWallH + 1.2, 1.15, mat.limestone, bx, (gateWallH + 1.2) / 2 - 2.5, 2.65, true);
        addBox(gate, 1.22, 0.32, 1.32, mat.limestone, bx, wallTop - gy + 1.05, 2.65, true);
        addBox(gate, 0.78, 1.55, 0.78, mat.limestone, bx, wallTop - gy + 2.0, 2.65, true);
        const pin = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.65, 6), mat.limestone);
        pin.position.set(bx, wallTop - gy + 3.55, 2.65);
        pin.castShadow = true;
        gate.add(pin);
      }
      const apexPin = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.45, 6), mat.limestone);
      apexPin.position.set(0, wallTop - gy + 6.75, 2.72);
      apexPin.castShadow = true;
      gate.add(apexPin);

      // Iconic Balch Arch Gothic Gatehouse Clock centered in south gable above the 3 lancets
      const clockY = Math.max(12.2, wallTop - gy + 2.35);
      const clockZ = 2.88;
      const clockGrp = new THREE.Group();
      clockGrp.position.set(0, clockY, clockZ);
      // Carved circular limestone surround & 4 cardinal stone bosses
      const clockRing = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.14, 8, 24), mat.limestone);
      clockRing.castShadow = true;
      clockGrp.add(clockRing);
      for (let bi = 0; bi < 4; bi++) {
        const ba = (bi * Math.PI) / 2;
        const boss = addBox(clockGrp, 0.28, 0.28, 0.22, mat.limestone, Math.cos(ba) * 1.04, Math.sin(ba) * 1.04, 0.04, false);
        boss.rotation.z = Math.PI / 4;
      }
      // Crisp CanvasTexture dark-slate/bronze clock dial with gold Roman numerals
      let clockDialTex = null;
      if (typeof document !== 'undefined') {
        const cSize = 256;
        const canvas = document.createElement('canvas');
        canvas.width = cSize;
        canvas.height = cSize;
        const c2d = canvas.getContext('2d');
        if (c2d) {
          const r = cSize / 2;
          c2d.fillStyle = '#1f232a';
          c2d.beginPath();
          c2d.arc(r, r, r - 2, 0, Math.PI * 2);
          c2d.fill();
          // Outer & inner bronze-gold chapters rings
          c2d.strokeStyle = '#d4af5a';
          c2d.lineWidth = 6;
          c2d.beginPath();
          c2d.arc(r, r, r - 10, 0, Math.PI * 2);
          c2d.stroke();
          c2d.lineWidth = 2.5;
          c2d.beginPath();
          c2d.arc(r, r, r - 48, 0, Math.PI * 2);
          c2d.stroke();
          // 60 minute ticks
          for (let m = 0; m < 60; m++) {
            const ma = (m / 60) * Math.PI * 2 - Math.PI / 2;
            const innerR = m % 5 === 0 ? r - 22 : r - 16;
            c2d.strokeStyle = m % 5 === 0 ? '#f0cf7b' : '#9c8348';
            c2d.lineWidth = m % 5 === 0 ? 3 : 1.5;
            c2d.beginPath();
            c2d.moveTo(r + Math.cos(ma) * innerR, r + Math.sin(ma) * innerR);
            c2d.lineTo(r + Math.cos(ma) * (r - 11), r + Math.sin(ma) * (r - 11));
            c2d.stroke();
          }
          // Gold Roman numerals I..XII
          const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
          c2d.fillStyle = '#f2d280';
          c2d.font = '700 22px Georgia, serif';
          c2d.textAlign = 'center';
          c2d.textBaseline = 'middle';
          for (let hi = 0; hi < 12; hi++) {
            const ha = (hi / 12) * Math.PI * 2 - Math.PI / 2;
            c2d.fillText(romans[hi], r + Math.cos(ha) * (r - 34), r + Math.sin(ha) * (r - 34));
          }
          // Subtle Gothic rose star at center
          c2d.strokeStyle = '#8f7540';
          c2d.lineWidth = 2;
          for (let s = 0; s < 8; s++) {
            const sa = (s / 8) * Math.PI * 2;
            c2d.beginPath();
            c2d.moveTo(r, r);
            c2d.lineTo(r + Math.cos(sa) * 32, r + Math.sin(sa) * 32);
            c2d.stroke();
          }
          clockDialTex = new THREE.CanvasTexture(canvas);
        }
      }
      const clockDialMat = new THREE.MeshStandardMaterial({
        color: clockDialTex ? 0xffffff : 0x1f232a,
        map: clockDialTex,
        emissive: new THREE.Color(0xffdfa0),
        emissiveMap: clockDialTex,
        emissiveIntensity: 0.35,
        roughness: 0.32,
        metalness: 0.35,
      });
      signMaterials.push(clockDialMat);
      const clockDial = new THREE.Mesh(new THREE.CircleGeometry(0.88, 24), clockDialMat);
      clockDial.position.z = 0.03;
      clockGrp.add(clockDial);
      // Gilt rotating hour & minute hand pivots driven by state.timeOfDay
      const giltHandMat = new THREE.MeshStandardMaterial({
        color: 0xf2d179,
        emissive: new THREE.Color(0xd9a844),
        emissiveIntensity: 0.25,
        roughness: 0.25,
        metalness: 0.85,
      });
      const hourPivot = new THREE.Group();
      hourPivot.position.z = 0.07;
      addBox(hourPivot, 0.075, 0.48, 0.03, giltHandMat, 0, 0.2, 0, false);
      clockGrp.add(hourPivot);
      const minutePivot = new THREE.Group();
      minutePivot.position.z = 0.095;
      addBox(minutePivot, 0.052, 0.68, 0.03, giltHandMat, 0, 0.3, 0, false);
      clockGrp.add(minutePivot);
      const centerCap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), giltHandMat);
      centerCap.position.z = 0.11;
      clockGrp.add(centerCap);
      balchClockHands = { hourPivot, minutePivot };
      gate.add(clockGrp);

      // Recessed dark stone archway tunnel (charcoal backing + splayed limestone jambs + 3 curved stone vault ribs)
      addPointedGothicWindow(gate, 3.85, 6.1, 0, 3.05, 0.55, 0, mat.limestone, mat.charcoal, false);
      addBox(gate, 3.85, 0.2, 2.4, mat.bluestone, 0, 0.05, 1.75, false);
      for (const sx of [-1.96, 1.96]) {
        const splay = addBox(gate, 0.42, 4.3, 2.35, mat.limestone, sx, 2.15, 1.68, true);
        splay.rotation.y = Math.sign(sx) * -0.1;
        addBox(gate, 0.56, 7.1, 0.58, mat.limestone, sx + Math.sign(sx) * 0.28, 3.55, 2.82, true);
      }
      const vaultRibGeo = new THREE.TorusGeometry(1.88, 0.16, 6, 14, Math.PI);
      for (const rz of [1.05, 1.88, 2.72]) {
        const vRib = new THREE.Mesh(vaultRibGeo, mat.limestone);
        vRib.position.set(0, 4.18, rz);
        vRib.castShadow = true;
        gate.add(vRib);
      }
      // Carved limestone pointed-arch dripstone hood-mould, apex keystone & corbel stops (>= 0.12m proud of jambs)
      for (const side of [-1, 1]) {
        const bDrip = addBox(gate, 2.62, 0.22, 0.26, mat.limestone, side * 1.08, 5.26, 2.94, true);
        bDrip.rotation.z = -side * 0.72;
        addBox(gate, 0.28, 0.30, 0.28, mat.limestone, side * 2.16, 4.22, 2.94, false);
      }
      addBox(gate, 0.44, 0.56, 0.30, mat.limestone, 0, 6.26, 2.96, true);
      // Folded-back wrought-iron archway gate leaves inside left & right jambs
      for (const side of [-1, 1]) {
        const gxLeaf = side * 1.68;
        addBox(gate, 0.06, 0.08, 1.45, mat.jetBlack, gxLeaf, 3.72, 1.85, false);
        addBox(gate, 0.06, 0.08, 1.45, mat.jetBlack, gxLeaf, 1.95, 1.85, false);
        addBox(gate, 0.06, 0.08, 1.45, mat.jetBlack, gxLeaf, 0.28, 1.85, false);
        for (let pk = 0; pk < 6; pk++) {
          const pz = 1.2 + pk * 0.26;
          addBox(gate, 0.045, 3.65, 0.045, mat.jetBlack, gxLeaf, 2.02, pz, false);
        }
      }

      // 3 pointed-arch Gothic gatehouse lancets above Balch Arch with projecting limestone dripstone hood moldings
      for (const gx of [-2.1, 0, 2.1]) {
        addPointedGothicWindow(gate, 0.92, 2.35, gx, 9.5, 2.76, 0, mat.limestone, mat.warmWindow, true);
        addBox(gate, 1.42, 0.16, 0.34, mat.limestone, gx, 10.9, 2.9, false);
        addBox(gate, 0.16, 0.42, 0.28, mat.limestone, gx - 0.64, 10.66, 2.88, false);
        addBox(gate, 0.16, 0.42, 0.28, mat.limestone, gx + 0.64, 10.66, 2.88, false);
      }
      // Hanging iron lantern in the vaulted arch + flanking warm arch sconce lanterns (emissive + additive halos)
      addCyl(gate, 0.04, 0.04, 1.2, 6, mat.jetBlack, 0, 5.85, 2.2, false);
      addCyl(gate, 0.32, 0.25, 0.6, 8, mat.lampGlobe, 0, 4.95, 2.2, false);
      const archCenterHalo = new THREE.Mesh(new THREE.SphereGeometry(0.82, 10, 8), mat.amberHalo);
      archCenterHalo.position.set(0, 4.95, 2.2);
      archCenterHalo.castShadow = false;
      archCenterHalo.receiveShadow = false;
      gate.add(archCenterHalo);
      for (const sx of [-2.55, 2.55]) {
        addBox(gate, 0.22, 0.16, 0.35, mat.jetBlack, sx, 4.65, 2.98, false);
        addCyl(gate, 0.14, 0.11, 0.36, 8, mat.lampGlobe, sx, 4.86, 3.08, false);
        const sconceHalo = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), mat.amberHalo);
        sconceHalo.position.set(sx, 4.86, 3.08);
        sconceHalo.castShadow = false;
        sconceHalo.receiveShadow = false;
        gate.add(sconceHalo);
      }
      const sign = makeSignPanel(4.0, 0.7, 'BALCH HALL', '#B31B1B', '#FFFFFF', 320, 64, mat.limestone);
      sign.position.set(0, 7.9, 2.9);
      gate.add(sign);
      // Terrain-following bluestone forecourt walk, stone stoop & rails, planters, bike rack, benches
      addStoop(gate, 3.9 + 3.2, 0, 2.8, 0, 3.0);
      balch.add(gate);
      addTerrainWalkway(
        balch,
        front.mx + front.nx * 1.8,
        front.mz + front.nz * 1.8,
        front.mx + front.nx * 13.5,
        front.mz + front.nz * 13.5,
        4.2,
        mat.bluestone,
        mat.limestone
      );
      const ex = front.mx + front.nx * 7;
      const ez = front.mz + front.nz * 7;
      addBikeRackRow(balch, ex + front.ux * 9, ez + front.uz * 9, front.rotY, 7);
      addParkedBikes(balch, ex + front.ux * 9, ez + front.uz * 9, front.rotY, 4, 7);
      addBench(balch, ex - front.ux * 6, ez - front.uz * 6, front.rotY + Math.PI);
      addBench(balch, ex + front.ux * 5, ez + front.uz * 5, front.rotY + Math.PI);
      addPlanter(balch, front.mx + front.nx * 3.8 - front.ux * 4.4, front.mz + front.nz * 3.8 - front.uz * 4.4, front.rotY, 1.5, 1.5);
      addPlanter(balch, front.mx + front.nx * 3.8 + front.ux * 4.4, front.mz + front.nz * 3.8 + front.uz * 4.4, front.rotY, 1.5, 1.5);
      addShrubCluster(balch, front.mx + front.nx * 3.2 - front.ux * 8.2, front.mz + front.nz * 3.2 - front.uz * 8.2, 1.0);
      addShrubCluster(balch, front.mx + front.nx * 3.2 + front.ux * 8.2, front.mz + front.nz * 3.2 + front.uz * 8.2, 1.0);
      addLampPost(balch, ex - front.ux * 3.2, ground(ex - front.ux * 3.2, ez - front.uz * 3.2), ez - front.uz * 3.2);
      addLampPost(balch, ex + front.ux * 3.2, ground(ex + front.ux * 3.2, ez + front.uz * 3.2), ez + front.uz * 3.2);
      anchors.balchHall = new THREE.Vector3(x + front.mx, y + gy + 9, z + front.mz);
    } else {
      anchors.balchHall = new THREE.Vector3(x, y + 9, z);
    }

    // Rhythmic gabled slate roof dormers & 2 clustered Llenroc/limestone Tudor chimney stacks along Balch's long eaves
    let balchChimneys = 0;
    forEachEdge(fp.pts, 18, (e) => {
      if (front && Math.hypot(e.mx - front.mx, e.mz - front.mz) < 3.0) return;
      const dCount = e.len >= 32 ? 3 : 2;
      for (let di = 0; di < dCount; di++) {
        const frac = (di + 1) / (dCount + 1);
        const dx = e.a[0] + (e.b[0] - e.a[0]) * frac - e.nx * 1.15;
        const dz = e.a[1] + (e.b[1] - e.a[1]) * frac - e.nz * 1.15;
        const dorm = new THREE.Group();
        dorm.position.set(dx, wallTop + 1.55, dz);
        dorm.rotation.y = e.rotY;
        addBox(dorm, 1.85, 1.85, 2.5, mat.slateRoof, 0, 0, -0.35, true);
        addBox(dorm, 1.48, 1.56, 0.2, mat.limestone, 0, -0.02, 0.92, false);
        addBox(dorm, 1.14, 1.26, 0.14, mat.warmWindow, 0, -0.02, 1.0, false);
        addBox(dorm, 0.09, 1.3, 0.2, mat.limestone, 0, -0.02, 1.04, false);
        addBox(dorm, 1.66, 0.14, 0.3, mat.limestone, 0, -0.82, 1.02, false);
        addGableRoof(dorm, 2.15, 1.1, 2.75, mat.slateRoof, 0, 0.9, -0.3, true);
        addGableRoof(dorm, 2.25, 1.16, 0.2, mat.limestone, 0, 0.88, 1.04, true);
        balch.add(dorm);
      }
      if (balchChimneys < 2 && e.len >= 20) {
        const chx = e.mx - e.nx * 3.8;
        const chz = e.mz - e.nz * 3.8;
        if (pointInPoly(chx, chz, fp.pts)) {
          const chGrp = new THREE.Group();
          chGrp.position.set(chx, wallTop + 4.4, chz);
          chGrp.rotation.y = e.rotY;
          addBox(chGrp, 2.2, 4.8, 1.35, mat.llenroc, 0, 0, 0, true);
          addBox(chGrp, 2.48, 0.38, 1.62, mat.limestone, 0, 2.52, 0, true);
          for (const po of [-0.66, 0, 0.66]) {
            addCyl(chGrp, 0.17, 0.22, 0.92, 8, mat.terracotta, po, 3.12, 0, true);
            addCyl(chGrp, 0.22, 0.22, 0.12, 8, mat.limestone, po, 3.55, 0, false);
          }
          balch.add(chGrp);
          balchChimneys++;
        }
      }
    });

    // Balch Hall secluded inner quadrangle: bluestone cross-walkways, central patio, benches & ornamental landscaping
    // Local coords relative to (409.9, -595.4): inner courtyard open space verified at (-12..+12, -14..+14)
    const quadY = ground(-1.0, 0.5);
    addCyl(balch, 4.4, 4.6, 0.7, 16, mat.bluestone, -1.0, quadY - 0.28, 0.5, true);
    addCyl(balch, 4.75, 4.85, 0.16, 16, mat.limestone, -1.0, quadY + 0.04, 0.5, false);
    // Carved limestone tiered basin / Gothic compass centerpiece seated on the circular inner-quadrangle patio
    addCyl(balch, 1.75, 1.88, 0.36, 8, mat.limestone, -1.0, quadY + 0.22, 0.5, true);
    addCyl(balch, 1.28, 1.4, 0.42, 8, mat.llenroc, -1.0, quadY + 0.58, 0.5, true);
    addCyl(balch, 1.38, 1.38, 0.14, 8, mat.limestone, -1.0, quadY + 0.84, 0.5, true);
    addCyl(balch, 0.44, 0.58, 0.92, 8, mat.limestone, -1.0, quadY + 1.34, 0.5, true);
    addCyl(balch, 0.88, 0.48, 0.32, 8, mat.limestone, -1.0, quadY + 1.94, 0.5, true);
    const basinFinial = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 8), mat.limestone);
    basinFinial.position.set(-1.0, quadY + 2.38, 0.5);
    basinFinial.castShadow = true;
    balch.add(basinFinial);
    for (let ci = 0; ci < 4; ci++) {
      const ca = (ci * Math.PI) / 4;
      const ray = addBox(balch, 0.14, 0.03, 7.6, mat.darkBronze, -1.0, quadY + 0.135, 0.5, false);
      ray.rotation.y = ca;
    }
    // Bronze commemorative plaque on Balch inner-quadrangle Gothic basin plinth + 4 grounded stone bollards
    addBox(balch, 0.52, 0.34, 0.06, mat.darkBronze, -1.0, quadY + 0.58, 1.94, false);
    for (const [bx, bz] of [[-4.9, -2.2], [2.9, -2.2], [-4.9, 3.2], [2.9, 3.2]]) {
      const by = ground(bx, bz);
      addCyl(balch, 0.19, 0.23, 1.0, 8, mat.limestone, bx, by + 0.36, bz, true);
      addCyl(balch, 0.21, 0.21, 0.1, 8, mat.darkBronze, bx, by + 0.89, bz, false);
    }
    addTerrainWalkway(balch, -1.0, -13.0, -1.0, 14.0, 2.4, mat.bluestone);
    addTerrainWalkway(balch, -13.0, 0.5, 11.5, 0.5, 2.4, mat.bluestone);
    for (const [bx, bz, br] of [
      [-1.0, -5.8, 0],
      [-1.0, 6.8, Math.PI],
      [-7.2, 0.5, Math.PI / 2],
      [5.2, 0.5, -Math.PI / 2],
    ]) {
      const by = ground(bx, bz);
      const cosR = Math.cos(br);
      const sinR = Math.sin(br);
      let minCornerY = by;
      for (const ox of [-1.1, 1.1]) {
        for (const oz of [-0.45, 0.45]) {
          const ch = ground(bx + ox * cosR + oz * sinR, bz - ox * sinR + oz * cosR);
          if (ch < minCornerY) minCornerY = ch;
        }
      }
      const pBot = minCornerY - by - 0.35;
      const pH = 0.05 - pBot;
      const bp = new THREE.Group();
      bp.position.set(bx, by, bz);
      bp.rotation.y = br;
      addBox(bp, 2.24, pH, 0.90, mat.llenroc, 0, pBot + pH * 0.5, 0, true);
      addBox(bp, 2.36, 0.08, 1.02, mat.limestone, 0, 0.05, 0, true);
      balch.add(bp);
      const bMesh = addBench(balch, bx, bz, br);
      bMesh.position.y = by + 0.09;
    }
    for (const [sx, sz, sc] of [
      [-8.5, -8.5, 0.95], [6.5, -8.5, 0.9], [-8.5, 9.0, 0.95], [6.5, 9.0, 0.9],
    ]) {
      addShrubCluster(balch, sx, sz, sc);
    }
    addDeciduousTree(balch, -10.5, -9.5, 0.85);
    addDeciduousTree(balch, 8.2, 9.8, 0.85);
    addLampPost(balch, -4.6, ground(-4.6, -3.2), -3.2, 3.9);
    addLampPost(balch, 2.6, ground(2.6, 4.2), 4.2, 3.9);
    // Warm festoon string lights across the secluded Balch inner quadrangle (0 PointLights)
    const bPole1Y = ground(-4.6, 4.2);
    const bPole2Y = ground(2.6, -3.2);
    addCyl(balch, 0.055, 0.07, 4.4, 7, mat.darkBronze, -4.6, bPole1Y + 1.85, 4.2, true);
    addCyl(balch, 0.055, 0.07, 4.4, 7, mat.darkBronze, 2.6, bPole2Y + 1.85, -3.2, true);
    const bA = [-4.6, ground(-4.6, -3.2) + 3.85, -3.2];
    const bB = [2.6, ground(2.6, 4.2) + 3.85, 4.2];
    const bC = [-4.6, bPole1Y + 3.9, 4.2];
    const bD = [2.6, bPole2Y + 3.9, -3.2];
    addFestoonSpans(balch, [
      { a: bA, b: bB, sag: 0.7, bulbs: 7 },
      { a: bC, b: bD, sag: 0.7, bulbs: 7 },
      { a: bA, b: bC, sag: 0.5, bulbs: 7 },
      { a: bD, b: bB, sag: 0.5, bulbs: 7 },
    ], festoonBulbMatrices);

    group.add(balch);
  }

  // ---------------------------------------------------------------------------
  // 4A. MARY DONLON HALL (x = 564.3, z = -777.1 — 1961 Salmon-Brick Y-Wing Dorm)
  // ---------------------------------------------------------------------------
  function buildDonlonHall() {
    const x = 564.3;
    const z = -777.1;
    const y = getH(x, z);

    const donlon = new THREE.Group();
    donlon.name = 'MaryDonlonHall';
    donlon.position.set(x, y, z);

    // Central cylindrical/12-sided core tower (sunk 3.5m below terrain)
    addCyl(donlon, 6.2, 6.5, 25.5, 12, mat.salmonBrick, 0, 9.25, 0, true);
    addCyl(donlon, 6.65, 6.65, 0.65, 12, mat.precastTrim, 0, 22.05, 0, true);
    // Penthouse mechanical drum with dark-bronze louver band
    addCyl(donlon, 4.45, 4.45, 2.8, 12, mat.precastTrim, 0, 23.6, 0, true);
    addCyl(donlon, 4.55, 4.55, 0.75, 12, mat.darkBronze, 0, 24.45, 0, false);
    addCyl(donlon, 4.65, 4.65, 0.25, 12, mat.precastTrim, 0, 25.05, 0, true);

    // Iconic projecting circular salmon-brick & glass ground-floor Drum Lounge wrapping the SE/SW core
    addCyl(donlon, 9.0, 9.2, 5.4, 24, mat.llenroc, 0, -1.9, 0, true);
    addCyl(donlon, 6.85, 6.85, 3.1, 16, mat.interiorGlow, 0, 2.15, 0, false);
    addCyl(donlon, 8.65, 8.65, 3.55, 24, mat.atriumGlass, 0, 2.22, 0, false);
    addCyl(donlon, 8.76, 8.76, 0.14, 24, mat.darkBronze, 0, 3.28, 0, false);
    // Cantilevered precast concrete circular roof overhang + dark-bronze fascia drip edge
    addCyl(donlon, 9.95, 9.95, 0.46, 24, mat.precastTrim, 0, 4.22, 0, true);
    addCyl(donlon, 10.04, 10.04, 0.14, 24, mat.darkBronze, 0, 4.48, 0, false);
    // Alternating curved salmon-brick piers, intermediate dark-bronze mullions & radial warm-timber soffit ribs
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      if (i % 2 === 0) {
        const pier = addBox(donlon, 0.86, 3.85, 0.46, mat.salmonBrick, cosA * 8.88, 2.22, sinA * 8.88, true);
        pier.rotation.y = -ang + Math.PI / 2;
      } else {
        const mul = addBox(donlon, 0.12, 3.6, 0.22, mat.darkBronze, cosA * 8.74, 2.22, sinA * 8.74, false);
        mul.rotation.y = -ang + Math.PI / 2;
      }
      const rib = addBox(donlon, 3.35, 0.1, 0.14, mat.timberWarm, cosA * 8.05, 3.94, sinA * 8.05, false);
      rib.rotation.y = -ang;
    }
    const drumHalo = new THREE.Mesh(new THREE.SphereGeometry(2.8, 12, 8), mat.warmHalo);
    drumHalo.position.set(0, 2.35, 3.0);
    drumHalo.scale.set(1.65, 0.65, 1.4);
    donlon.add(drumHalo);

    // Grounded semicircular bluestone terrace & low salmon-brick / precast curved seat wall around SE/SW Drum Lounge
    const entGround = getH(x, z + 10.6) - y;
    const drumTerrace = new THREE.Mesh(
      new THREE.CylinderGeometry(11.35, 11.55, 2.4, 24, 1, false, -Math.PI * 0.5, Math.PI),
      mat.bluestone
    );
    drumTerrace.position.set(0, entGround - 1.12, 0);
    drumTerrace.receiveShadow = true;
    donlon.add(drumTerrace);
    for (let s = 0; s < 10; s++) {
      const ang = 0.08 * Math.PI + (s / 9) * 0.84 * Math.PI;
      if (Math.abs(ang - Math.PI * 0.5) < 0.27) continue; // keep south main entrance steps clear
      const sx = Math.cos(ang) * 10.95;
      const sz = Math.sin(ang) * 10.95;
      const swY = getH(x + sx, z + sz) - y;
      const seg = new THREE.Group();
      seg.position.set(sx, swY, sz);
      seg.rotation.y = -ang + Math.PI / 2;
      addBox(seg, 2.45, 2.1, 0.62, mat.salmonBrick, 0, -0.5, 0, true);
      addBox(seg, 2.55, 0.14, 0.76, mat.precastTrim, 0, 0.6, 0, true);
      donlon.add(seg);
    }

    // 3 radiating Y-wings at 120-degree intervals (aligned cleanly with sector_19 Llenroc stone end-walls at x=22.3)
    const wingAngles = [Math.PI / 6, Math.PI / 6 + (2 * Math.PI) / 3, Math.PI / 6 + (4 * Math.PI) / 3];
    for (const ang of wingAngles) {
      const wing = new THREE.Group();
      wing.rotation.y = ang;

      // Grounded Llenroc base plinth & 6-story salmon-tan brick wing mass (ends cleanly at x=21.2)
      addBox(wing, 18.4, 5.2, 9.15, mat.llenroc, 12.0, -1.2, 0, true);
      addBox(wing, 18.2, 22.8, 8.8, mat.salmonBrick, 12.1, 8.0, 0, true);
      // Warm precast concrete horizontal floor spandrel bands (signature 1961 Donlon look)
      for (let floor = 0; floor < 6; floor++) {
        const fy = 2.6 + floor * 3.15;
        addBox(wing, 18.45, 0.36, 9.08, mat.precastTrim, 12.1, fy, 0, false);
      }
      // Roof coping fascia + rooftop precast stair/mechanical bulkhead with dark-bronze louver band (y = 19.8)
      addBox(wing, 18.55, 0.42, 9.16, mat.precastTrim, 12.1, 19.6, 0, true);
      addBox(wing, 5.2, 2.35, 4.6, mat.precastTrim, 14.5, 20.95, 0, true);
      addBox(wing, 5.32, 0.85, 4.72, mat.darkBronze, 14.5, 21.15, 0, false);
      addBox(wing, 5.4, 0.22, 4.8, mat.precastTrim, 14.5, 22.2, 0, true);

      // Grouped mid-century dorm windows with vertical precast sun-fins, dark-bronze mullions & precast sills
      for (const fz of [4.46, -4.46]) {
        const signZ = Math.sign(fz);
        for (let col = 0; col <= 5; col++) {
          const finX = 3.75 + col * 3.3;
          addBox(wing, 0.18, 16.8, 0.48, mat.precastTrim, finX, 11.1, fz + signZ * 0.16, false);
        }
        for (let floor = 0; floor < 5; floor++) {
          const wy = 4.25 + floor * 3.15;
          for (let col = 0; col < 5; col++) {
            const wx = 5.4 + col * 3.3;
            addBox(wing, 2.15, 1.45, 0.14, mat.warmWindow, wx, wy, fz, false);
            addBox(wing, 0.08, 1.5, 0.2, mat.darkBronze, wx, wy, fz + signZ * 0.04, false);
            addBox(wing, 2.28, 0.12, 0.26, mat.precastTrim, wx, wy - 0.78, fz + signZ * 0.06, false);
          }
        }
      }

      donlon.add(wing);
    }

    // South (+Z) main entrance: precast & dark-bronze canopy with warm cedar-slat soffit & LED cove strip
    const ent = new THREE.Group();
    ent.position.set(0, entGround, 8.6);
    addBox(ent, 9.2, 0.42, 4.4, mat.precastTrim, 0, 4.15, 1.6, true);
    addBox(ent, 9.3, 0.16, 4.5, mat.darkBronze, 0, 4.38, 1.6, false);
    for (let sx = -3.6; sx <= 3.61; sx += 1.2) {
      addBox(ent, 0.48, 0.06, 3.9, mat.timberWarm, sx, 3.91, 1.6, false);
    }
    addBox(ent, 7.6, 0.08, 0.42, mat.interiorGlow, 0, 3.88, 2.85, false);
    const canopyHalo = new THREE.Mesh(new THREE.SphereGeometry(1.9, 10, 8), mat.warmHalo);
    canopyHalo.position.set(0, 3.35, 2.65);
    canopyHalo.scale.set(1.85, 0.55, 0.85);
    ent.add(canopyHalo);
    for (const cx of [-4.0, 4.0]) {
      addCyl(ent, 0.16, 0.16, 4.3, 8, mat.darkBronze, cx, 2.0, 3.3, true);
    }
    // Recessed double glass entry doors
    addBox(ent, 4.2, 2.9, 0.24, mat.darkGlass, 0, 1.98, 0.12, false);
    for (const dx of [-1.05, 0, 1.05]) {
      addBox(ent, 0.09, 2.95, 0.3, mat.darkBronze, dx, 1.98, 0.16, false);
    }
    // Bluestone entry landing, 3-step stoop & grounded bluestone entry apron
    addBox(ent, 9.4, 2.0, 3.8, mat.bluestone, 0, -0.46, 1.6, true);
    addStoop(ent, 0, 0, 3.5, 0, 4.8);
    const apronRelY = getH(x, z + 15.2) - y - entGround;
    addBox(ent, 8.2, 2.0, 3.6, mat.bluestone, 0, apronRelY - 0.94, 6.6, true);
    addBox(ent, 8.5, 0.1, 3.85, mat.precastTrim, 0, apronRelY + 0.06, 6.6, false);
    const sign = makeSignPanel(5.0, 0.82, 'MARY DONLON HALL', '#B31B1B', '#FFFFFF', 384, 64, mat.precastTrim);
    sign.position.set(0, 4.92, 3.82);
    ent.add(sign);
    donlon.add(ent);

    // Entrance planters, courtyard lamps (with dusk halos) & bench (clear of sector_19 bike rack/bench at [-6.3,14.1], [6.7,13.1])
    addPlanter(donlon, -6.2, 11.4, 0, 1.6, 1.6);
    addPlanter(donlon, 6.2, 11.4, 0, 1.6, 1.6);
    addLampPost(donlon, -4.6, getH(x - 4.6, z + 12.6) - y, 12.6, 4.0);
    addLampPost(donlon, 4.6, getH(x + 4.6, z + 12.6) - y, 12.6, 4.0);
    addBench(donlon, -8.5, 14.5, 0.25);

    group.add(donlon);
    anchors.donlonHall = new THREE.Vector3(x, y + 14, z);
  }

  // ---------------------------------------------------------------------------
  // 4B. TONI MORRISON HALL & MORRISON DINING (2022 NCRE — Mackey Mitchell / ikon.5)
  //     Real footprints: 5-story reddish-orange terracotta rainscreen + charcoal bands,
  //     two-story glass dining pavilion with bronze canopy, bluestone stoop & bike corral
  // ---------------------------------------------------------------------------
  const TONI_MORRISON_FOOTPRINT = [[442.5, -803.3], [431.0, -791.4], [381.1, -838.5], [420.6, -879.3], [417.9, -883.9], [421.8, -885.8], [425.6, -881.4], [428.4, -883.9], [430.4, -885.6], [428.5, -888.5], [439.6, -899.8], [478.3, -863.6], [471.8, -846.4], [435.4, -880.9], [432.9, -878.4], [430.4, -875.9], [434.8, -870.3], [406.0, -838.9]];
  const MORRISON_DINING_FOOTPRINT = [[469.6, -825.3], [446.6, -803.6], [397.1, -850.4], [422.8, -876.7], [438.2, -866.8], [462.6, -835.0]];

  function buildMorrisonHall() {
    const x = 435;
    const z = -855;
    const hall = prepFootprint(TONI_MORRISON_FOOTPRINT, x, z);
    const dining = prepFootprint(MORRISON_DINING_FOOTPRINT, x, z);
    const y = Math.min(hall.minH, dining.minH);
    const morrison = new THREE.Group();
    morrison.name = 'ToniMorrisonHall';
    morrison.position.set(x, y, z);
    const ground = groundFor(morrison);

    const hTop = hall.maxH - y + 18.2;
    addFootprintMass(morrison, hall.pts, -2.5, hTop + 2.5, mat.terracotta);
    addFootprintMass(morrison, hall.pts, -2.5, hall.maxH - y + 4.0, mat.rainscreenGray, { offset: 0.12 });
    addFootprintMass(morrison, hall.pts, hTop - 0.15, 0.8, mat.charcoal, { offset: 0.18 });
    addFootprintFacade(morrison, hall.pts, ground, hTop, {
      floorH: 3.3, firstY: 4.6, winW: 1.5, winH: 2.0, spacing: 2.9, endInset: 2.0, minEdge: 6,
      winMat: mat.atriumGlass, mullionMat: mat.charcoal, bandMat: mat.terracottaDark, bandH: 0.5,
    });
    // Charcoal vertical rainscreen fins between bays
    forEachEdge(hall.pts, 20, (e) => {
      const gy = Math.max(ground(e.a[0], e.a[1]), ground(e.b[0], e.b[1]));
      const n = Math.floor(e.len / 11.6);
      for (let k = 1; k <= n; k++) {
        const t = (k / (n + 1)) * e.len;
        const fin = addBox(morrison, 0.9, hTop - gy - 4.2, 0.35, mat.charcoal,
          e.a[0] + e.ux * t + e.nx * 0.17, (hTop + gy + 4.2) / 2, e.a[1] + e.uz * t + e.nz * 0.17, false);
        fin.rotation.y = e.rotY;
      }
    });

    const dTop = dining.maxH - y + 9.0;
    addFootprintMass(morrison, dining.pts, -2.5, dTop + 2.5, mat.atriumGlass);
    addFootprintMass(morrison, dining.pts, dining.maxH - y + 4.4, 0.45, mat.interiorGlow, { offset: -0.8 });
    addFootprintMass(morrison, dining.pts, dTop, 0.35, mat.timberWarm, { offset: 1.6 });
    addFootprintMass(morrison, dining.pts, dTop + 0.35, 0.6, mat.charcoal, { offset: 1.7 });
    const louverSpecs = [];
    forEachEdge(dining.pts, 3, (e) => {
      const n = Math.max(1, Math.round(e.len / 3));
      for (let k = 0; k <= n; k++) {
        const t = (k / n) * e.len;
        const px = e.a[0] + e.ux * t;
        const pz = e.a[1] + e.uz * t;
        if (pointInPoly(px + x + e.nx * 0.5, pz + z + e.nz * 0.5, TONI_MORRISON_FOOTPRINT)) continue;
        const gy = ground(px, pz);
        const mu = addBox(morrison, 0.18, dTop - gy + 0.6, 0.28, mat.darkBronze, px + e.nx * 0.08, (dTop + gy - 0.6) / 2, pz + e.nz * 0.08, false);
        mu.rotation.y = e.rotY;
      }
      if (!pointInPoly(e.mx + x + e.nx * 0.5, e.mz + z + e.nz * 0.5, TONI_MORRISON_FOOTPRINT)) {
        const gy = Math.max(ground(e.a[0], e.a[1]), ground(e.b[0], e.b[1]));
        addEdgeWall(morrison, e, gy + 4.6, 0.32, mat.darkBronze, 0.1, 0.3, 0.98);
        // Continuous upper anodized dark-bronze drip-cap transom rail directly beneath cantilevered timber soffit
        addEdgeWall(morrison, e, dTop - 0.08, 0.16, mat.darkBronze, 0.12, 0.28, 0.99);
        // Collect vertical dark-bronze brise-soleil solar louver fins along south/east glazed curtain walls
        if (e.nz > 0.2 || e.nx > 0.2) {
          const finCount = Math.max(2, Math.floor((e.len - 0.8) / 0.95));
          for (let f = 0; f <= finCount; f++) {
            const ft = 0.4 + (f / finCount) * (e.len - 0.8);
            const fx = e.a[0] + e.ux * ft;
            const fz = e.a[1] + e.uz * ft;
            if (pointInPoly(fx + x + e.nx * 0.6, fz + z + e.nz * 0.6, TONI_MORRISON_FOOTPRINT)) continue;
            const fGy = ground(fx, fz);
            const finH = Math.max(2.6, dTop - (fGy + 4.55));
            louverSpecs.push({
              x: fx + e.nx * 0.34,
              y: fGy + 4.55 + finH / 2,
              z: fz + e.nz * 0.34,
              h: finH,
              rotY: e.rotY + 0.26,
            });
          }
        }
      }
    });
    if (louverSpecs.length > 0) {
      const louverInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.08, 1.0, 0.36),
        mat.darkBronze,
        louverSpecs.length
      );
      louverInst.castShadow = true;
      const lDummy = new THREE.Object3D();
      for (let i = 0; i < louverSpecs.length; i++) {
        const sp = louverSpecs[i];
        lDummy.position.set(sp.x, sp.y, sp.z);
        lDummy.rotation.set(0, sp.rotY, 0);
        lDummy.scale.set(1, sp.h, 1);
        lDummy.updateMatrix();
        louverInst.setMatrixAt(i, lDummy.matrix);
      }
      louverInst.instanceMatrix.needsUpdate = true;
      morrison.add(louverInst);
    }

    // Helper: instanced warm cedar-slat soffit + recessed warm linear dusk LED cove strips under NCRE canopies
    const addTimberCanopySoffit = (parent, w, d, yBot, zCenter) => {
      const sCount = Math.max(10, Math.floor((w - 0.5) / 0.28));
      const slats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.06, d - 0.34), mat.timberWarm, sCount);
      const sDummy = new THREE.Object3D();
      for (let i = 0; i < sCount; i++) {
        const sx = -(w - 0.55) / 2 + (i / (sCount - 1)) * (w - 0.55);
        sDummy.position.set(sx, yBot, zCenter);
        sDummy.rotation.set(0, 0, 0);
        sDummy.scale.set(1, 1, 1);
        sDummy.updateMatrix();
        slats.setMatrixAt(i, sDummy.matrix);
      }
      slats.instanceMatrix.needsUpdate = true;
      parent.add(slats);
      addBox(parent, w - 0.8, 0.05, 0.14, mat.interiorGlow, 0, yBot - 0.03, zCenter - d * 0.24, false);
      addBox(parent, w - 0.8, 0.05, 0.14, mat.interiorGlow, 0, yBot - 0.03, zCenter + d * 0.24, false);
    };

    // Dining entrance: dark-bronze canopy with warm cedar-slat soffit & dusk LED coves, recessed glass doors, stoop
    const front = pickEdge(dining.pts, x, z, (e) => e.nz * 2 + e.nx * 0.5 + e.len * 0.03, TONI_MORRISON_FOOTPRINT);
    if (front) {
      const gy = ground(front.mx + front.nx * 3, front.mz + front.nz * 3);
      const ent = new THREE.Group();
      ent.position.set(front.mx, gy, front.mz);
      ent.rotation.y = front.rotY;
      addBox(ent, 8.4, 0.4, 3.6, mat.darkBronze, 0, 4.4 + 0.54, 1.8, true);
      addTimberCanopySoffit(ent, 8.4, 3.6, 4.4 + 0.32, 1.8);
      for (const sx of [-3.9, 3.9]) addCyl(ent, 0.12, 0.12, 4.4, 8, mat.darkBronze, sx, 2.74, 3.4, true);
      addBox(ent, 3.6, 2.8, 0.2, mat.darkGlass, 0, 1.94, 0.15, false);
      addBox(ent, 0.12, 2.8, 0.26, mat.darkBronze, 0, 1.94, 0.2, false);
      addBox(ent, 3.6, 0.11, 0.26, mat.darkBronze, 0, 2.52, 0.2, false);
      addBox(ent, 8.6, 0.6, 3.6, mat.bluestone, 0, 0.24, 1.8, true);
      addStoop(ent, 0, 0, 3.6, 0, 4.6);
      const sign = makeSignPanel(5.2, 0.7, 'MORRISON DINING', '#2B2B2B', '#FFFFFF', 384, 64, mat.darkBronze);
      sign.position.set(0, 5.45, 3.62);
      ent.add(sign);
      morrison.add(ent);
      const ex = front.mx + front.nx * 9;
      const ez = front.mz + front.nz * 9;
      addBikeRackRow(morrison, ex + front.ux * 9, ez + front.uz * 9, front.rotY, 8);
      addParkedBikes(morrison, ex + front.ux * 9, ez + front.uz * 9, front.rotY, 5, 8);
      addBikeRackRow(morrison, ex - front.ux * 9, ez - front.uz * 9, front.rotY, 6);
      addParkedBikes(morrison, ex - front.ux * 9, ez - front.uz * 9, front.rotY, 3, 6);
      addBench(morrison, ex + front.ux * 4, ez + front.uz * 4, front.rotY + Math.PI);
      addBench(morrison, ex - front.ux * 4, ez - front.uz * 4, front.rotY + Math.PI);
      for (const s of [-6.5, 6.5]) {
        const px = front.mx + front.nx * 5 + front.ux * s;
        const pz = front.mz + front.nz * 5 + front.uz * s;
        const py = ground(px, pz);
        addBox(morrison, 1.6, 1.3, 1.6, mat.concrete, px, py + 0.25, pz, true);
        addCyl(morrison, 0.7, 0.7, 0.3, 8, mat.pineGreen, px, py + 1.0, pz, false);
      }

      // Morrison Dining outdoor seating plaza: grounded bluestone terrace, umbrella cafe tables & seat wall
      const pCx = front.mx + front.nx * 14.5;
      const pCz = front.mz + front.nz * 14.5;
      const pCy = ground(pCx, pCz);
      const patio = new THREE.Group();
      patio.position.set(pCx, pCy, pCz);
      patio.rotation.y = front.rotY;
      addBox(patio, 16.5, 1.5, 7.2, mat.bluestone, 0, -0.68, 0, true);
      addBox(patio, 16.8, 0.16, 7.5, mat.limestone, 0, 0.08, 0, false);
      // Low limestone perimeter seat wall with recessed shadow-reveal base course,
      // chamfered overhanging bluestone coping & stepped bronze collar rings on stone bollards
      addBox(patio, 13.86, 0.08, 0.44, mat.charcoal, 0, 0.20, 3.45, false);
      addBox(patio, 14.0, 0.44, 0.55, mat.limestone, 0, 0.46, 3.45, true);
      addBox(patio, 14.20, 0.045, 0.63, mat.bluestone, 0, 0.70, 3.45, false);
      addBox(patio, 14.36, 0.065, 0.72, mat.bluestone, 0, 0.75, 3.45, false);
      for (const bx of [-7.9, 7.9]) {
        addCyl(patio, 0.18, 0.22, 0.96, 8, mat.limestone, bx, 0.54, 3.45, true);
        addCyl(patio, 0.215, 0.215, 0.05, 8, mat.darkBronze, bx, 1.02, 3.45, false);
        addCyl(patio, 0.19, 0.19, 0.055, 8, mat.darkBronze, bx, 1.07, 3.45, false);
        addCyl(patio, 0.145, 0.175, 0.035, 8, mat.darkBronze, bx, 1.115, 3.45, false);
      }
      morrison.add(patio);
      for (const [uOff, nOff, umbMat] of [
        [-5.2, 13.8, mat.carnelian],
        [-1.8, 15.2, mat.crispWhite],
        [1.8, 15.2, mat.carnelian],
        [5.2, 13.8, mat.crispWhite],
      ]) {
        const tx = front.mx + front.nx * nOff + front.ux * uOff;
        const tz = front.mz + front.nz * nOff + front.uz * uOff;
        addCafeTableWithUmbrella(morrison, tx, tz, front.rotY, umbMat, pCy + 0.16);
      }
      const mL1x = pCx - front.ux * 7.8;
      const mL1z = pCz - front.uz * 7.8;
      const mL2x = pCx + front.ux * 7.8;
      const mL2z = pCz + front.uz * 7.8;
      const mL1y = ground(mL1x, mL1z);
      const mL2y = ground(mL2x, mL2z);
      addLampPost(morrison, mL1x, mL1y, mL1z, 4.1);
      addLampPost(morrison, mL2x, mL2y, mL2z, 4.1);

      // 2 dark-bronze terrace poles + warm overhead festoon string lights over Morrison Dining patio
      const mP1x = mL1x - front.nx * 3.6;
      const mP1z = mL1z - front.nz * 3.6;
      const mP2x = mL2x - front.nx * 3.6;
      const mP2z = mL2z - front.nz * 3.6;
      const mP1y = ground(mP1x, mP1z);
      const mP2y = ground(mP2x, mP2z);
      addCyl(morrison, 0.06, 0.075, 4.6, 7, mat.darkBronze, mP1x, mP1y + 1.9, mP1z, true);
      addCyl(morrison, 0.06, 0.075, 4.6, 7, mat.darkBronze, mP2x, mP2y + 1.9, mP2z, true);
      const mTop1 = [mL1x, mL1y + 4.0, mL1z];
      const mTop2 = [mL2x, mL2y + 4.0, mL2z];
      const mTop3 = [mP1x, mP1y + 4.05, mP1z];
      const mTop4 = [mP2x, mP2y + 4.05, mP2z];
      addFestoonSpans(morrison, [
        { a: mTop1, b: mTop2, sag: 0.72, bulbs: 8 },
        { a: mTop3, b: mTop4, sag: 0.72, bulbs: 8 },
        { a: mTop1, b: mTop4, sag: 0.85, bulbs: 8 },
        { a: mTop2, b: mTop3, sag: 0.85, bulbs: 8 },
      ], festoonBulbMatrices);

      // Grounded warm cedar-slat acoustic pergola/trellis lounge flanking the Morrison Dining patio
      const mpCx = front.mx + front.nx * 14.5 - front.ux * 12.6;
      const mpCz = front.mz + front.nz * 14.5 - front.uz * 12.6;
      const mpCy = ground(mpCx, mpCz);
      const mpGrp = new THREE.Group();
      mpGrp.position.set(mpCx, mpCy, mpCz);
      mpGrp.rotation.y = front.rotY;
      addBox(mpGrp, 6.2, 1.4, 4.8, mat.bluestone, 0, -0.62, 0, true);
      addBox(mpGrp, 6.45, 0.14, 5.05, mat.limestone, 0, 0.1, 0, false);
      for (const [px, pz] of [[-2.75, -2.05], [2.75, -2.05], [-2.75, 2.05], [2.75, 2.05]]) {
        const wpx = mpCx + px * front.ux + pz * front.nx;
        const wpz = mpCz + px * front.uz + pz * front.nz;
        const postBot = Math.min(ground(wpx, wpz) - mpCy - 0.65, -0.65);
        const postTop = 3.25;
        const postH = postTop - postBot;
        addBox(mpGrp, 0.18, postH, 0.18, mat.darkBronze, px, postBot + postH / 2, pz, true);
      }
      addBox(mpGrp, 6.0, 0.2, 0.2, mat.darkBronze, 0, 3.22, -2.05, true);
      addBox(mpGrp, 6.0, 0.2, 0.2, mat.darkBronze, 0, 3.22, 2.05, true);
      addBox(mpGrp, 0.2, 0.2, 4.3, mat.darkBronze, -2.75, 3.22, 0, true);
      addBox(mpGrp, 0.2, 0.2, 4.3, mat.darkBronze, 2.75, 3.22, 0, true);
      const mpRafterCount = 15;
      const mpRafters = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.18, 4.65), mat.timberWarm, mpRafterCount);
      mpRafters.castShadow = true;
      const mpDummy = new THREE.Object3D();
      for (let ri = 0; ri < mpRafterCount; ri++) {
        const rx = -2.65 + (ri / (mpRafterCount - 1)) * 5.3;
        mpDummy.position.set(rx, 3.36, 0);
        mpDummy.rotation.set(0, 0, 0);
        mpDummy.scale.set(1, 1, 1);
        mpDummy.updateMatrix();
        mpRafters.setMatrixAt(ri, mpDummy.matrix);
      }
      mpRafters.instanceMatrix.needsUpdate = true;
      mpGrp.add(mpRafters);
      for (const bz of [-1.25, 1.25]) {
        addBox(mpGrp, 3.4, 0.1, 0.62, mat.timberWarm, 0, 0.56, bz, true);
        addBox(mpGrp, 0.12, 0.42, 0.52, mat.darkBronze, -1.3, 0.34, bz, false);
        addBox(mpGrp, 0.12, 0.42, 0.52, mat.darkBronze, 1.3, 0.34, bz, false);
      }
      morrison.add(mpGrp);
    }
    // Residence-hall stoop + sign on the hall's most southern open facade
    const hallFront = pickEdge(hall.pts, x, z, (e) => e.nz * 2 + e.mz * 0.03, MORRISON_DINING_FOOTPRINT);
    if (hallFront) {
      const gy = ground(hallFront.mx + hallFront.nx * 3, hallFront.mz + hallFront.nz * 3);
      const ent = new THREE.Group();
      ent.position.set(hallFront.mx, gy, hallFront.mz);
      ent.rotation.y = hallFront.rotY;
      addBox(ent, 5.6, 0.35, 2.6, mat.darkBronze, 0, 3.6, 1.3, true);
      addTimberCanopySoffit(ent, 5.6, 2.6, 3.4, 1.3);
      addBox(ent, 2.6, 2.6, 0.2, mat.darkGlass, 0, 1.84, 0.14, false);
      addBox(ent, 5.8, 0.6, 2.4, mat.bluestone, 0, 0.24, 1.2, true);
      addStoop(ent, 0, 0, 2.4, 0, 3.6);
      const sign = makeSignPanel(4.6, 0.62, 'TONI MORRISON HALL', '#2B2B2B', '#FFFFFF', 384, 56, mat.darkBronze);
      sign.position.set(0, 4.05, 2.62);
      ent.add(sign);
      morrison.add(ent);
    }

    // Rear garden entrance on NE wall facing Ganedago (world 458.96, -881.72, yaw 2.390)
    const rearLx = 458.96 - x;
    const rearLz = -881.72 - z;
    const rearYaw = 2.390;
    const rCos = Math.cos(rearYaw);
    const rSin = Math.sin(rearYaw);
    const rearGy = ground(rearLx + rSin * 2.5, rearLz + rCos * 2.5);
    const rearEnt = new THREE.Group();
    rearEnt.position.set(rearLx, rearGy, rearLz);
    rearEnt.rotation.y = rearYaw;
    addBox(rearEnt, 5.6, 0.35, 2.6, mat.darkBronze, 0, 3.6, 1.3, true);
    addTimberCanopySoffit(rearEnt, 5.6, 2.6, 3.4, 1.3);
    addBox(rearEnt, 2.6, 2.6, 0.2, mat.darkGlass, 0, 1.84, 0.14, false);
    addBox(rearEnt, 0.1, 2.65, 0.24, mat.darkBronze, 0, 1.84, 0.18, false);
    const rMinY = Math.min(
      ...[[-2.9, 0], [2.9, 0], [-2.9, 2.4], [2.9, 2.4]].map(
        ([kx, kz]) => ground(rearLx + kx * rCos + kz * rSin, rearLz - kx * rSin + kz * rCos) - rearGy
      )
    );
    const rLandBot = Math.min(-0.2, rMinY - 0.5);
    const rLandH = 0.54 - rLandBot;
    addBox(rearEnt, 5.8, rLandH, 2.4, mat.bluestone, 0, 0.54 - rLandH * 0.5, 1.2, true);
    addStoop(rearEnt, 0, 0, 2.4, 0, 3.6);
    morrison.add(rearEnt);

    // Ground-storey glazing bays along exposed Morrison Hall elevations (>= 14 m), following grade
    const gBays = [];
    forEachEdge(hall.pts, 14, (e) => {
      const endInset = 2.4;
      const usable = e.len - endInset * 2;
      if (usable < 0) return;
      const count = Math.max(1, Math.floor(usable / 3.8) + 1);
      const step = count > 1 ? usable / (count - 1) : 0;
      for (let k = 0; k < count; k++) {
        const t = endInset + (count > 1 ? k * step : usable * 0.5);
        const px = e.a[0] + e.ux * t;
        const pz = e.a[1] + e.uz * t;
        if (pointInPoly(px + x + e.nx * 1.0, pz + z + e.nz * 1.0, MORRISON_DINING_FOOTPRINT)) continue;
        if (hallFront && Math.hypot(px - hallFront.mx, pz - hallFront.mz) < 4.0) continue;
        if (Math.hypot(px - rearLx, pz - rearLz) < 4.0) continue;
        const gy = ground(px, pz);
        gBays.push({ x: px, y: gy + 1.9, z: pz, nx: e.nx, nz: e.nz, rotY: e.rotY });
      }
    });
    if (gBays.length > 0) {
      const gGlassInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 2.3, 0.14), mat.darkGlass, gBays.length);
      const gMulInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 2.36, 0.2), mat.charcoal, gBays.length);
      const gSillInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.14, 0.28), mat.precastTrim, gBays.length);
      const gDummy = new THREE.Object3D();
      for (let i = 0; i < gBays.length; i++) {
        const b = gBays[i];
        gDummy.rotation.set(0, b.rotY, 0);
        gDummy.scale.set(1, 1, 1);

        gDummy.position.set(b.x + b.nx * 0.22, b.y, b.z + b.nz * 0.22);
        gDummy.updateMatrix();
        gGlassInst.setMatrixAt(i, gDummy.matrix);

        gDummy.position.set(b.x + b.nx * 0.25, b.y, b.z + b.nz * 0.25);
        gDummy.updateMatrix();
        gMulInst.setMatrixAt(i, gDummy.matrix);

        gDummy.position.set(b.x + b.nx * 0.24, b.y - 1.22, b.z + b.nz * 0.24);
        gDummy.updateMatrix();
        gSillInst.setMatrixAt(i, gDummy.matrix);
      }
      gGlassInst.instanceMatrix.needsUpdate = true;
      gMulInst.instanceMatrix.needsUpdate = true;
      gSillInst.instanceMatrix.needsUpdate = true;
      morrison.add(gGlassInst, gMulInst, gSillInst);
    }

    group.add(morrison);
    anchors.morrisonHall = new THREE.Vector3(x, y + 10, z);
  }

  // ---------------------------------------------------------------------------
  // 4C. ROBERT PURCELL COMMUNITY CENTER (1971 HOK late-modern)
  //     Real footprint: red-orange brick base, exposed-concrete cantilevered upper band
  //     with ribbon glazing, flat roof, bronze entrance canopy
  // ---------------------------------------------------------------------------
  const RPCC_FOOTPRINT = [[580.6, -913.7], [589.1, -910.6], [589.4, -911.3], [597.7, -908.3], [596.9, -906.3], [605.6, -903.1], [606.0, -904.4], [612.7, -902.0], [609.7, -893.8], [612.6, -892.7], [611.2, -888.7], [614.0, -887.7], [613.2, -885.5], [615.5, -884.7], [613.2, -878.3], [612.3, -876.0], [611.8, -874.4], [609.9, -869.4], [607.9, -870.1], [607.2, -868.1], [608.1, -867.8], [605.2, -859.8], [606.7, -859.3], [604.6, -853.4], [596.5, -856.3], [596.7, -856.9], [594.8, -857.6], [593.2, -853.3], [589.4, -854.7], [588.6, -852.4], [587.3, -852.8], [586.6, -851.0], [577.8, -854.2], [577.3, -852.8], [568.9, -855.8], [569.4, -857.3], [564.8, -859.0], [560.7, -860.5], [560.2, -859.2], [553.8, -861.6], [556.8, -869.7], [557.4, -869.5], [558.1, -871.3], [554.0, -872.8], [555.5, -877.0], [550.8, -878.7], [554.4, -888.4], [553.7, -888.7], [556.8, -897.1], [558.2, -896.6], [561.5, -905.6], [560.1, -906.1], [562.3, -912.3], [573.0, -908.4], [573.9, -911.0], [579.0, -909.2]];

  function buildRPCC() {
    const x = 585.2;
    const z = -879.0;
    const fp = prepFootprint(RPCC_FOOTPRINT, x, z);
    const y = getH(x, z);
    const rpcc = new THREE.Group();
    rpcc.name = 'RPCC';
    rpcc.position.set(x, y, z);
    const ground = groundFor(rpcc);
    const low = fp.maxH - y + 7.0;
    const top = low + 4.2;

    addFootprintMass(rpcc, fp.pts, fp.minH - y - 2.5, low - (fp.minH - y) + 2.5, mat.rpccBrick);
    addFootprintMass(rpcc, fp.pts, low, top - low, mat.exposedConcrete, { offset: 1.0 });
    addFootprintMass(rpcc, fp.pts, top, 0.4, mat.charcoal, { offset: 1.1 });
    addFootprintFacade(rpcc, fp.pts, ground, low, {
      floorH: 3.5, firstY: 0.9, winW: 1.9, winH: 2.0, spacing: 3.6, endInset: 1.4, minEdge: 5,
      mullionMat: mat.charcoal,
    });
    forEachEdge(fp.pts, 4, (e) => {
      addEdgeWall(rpcc, e, low + 2.1, 1.5, mat.warmWindow, 1.05, 0.12, 0.92);
      // Dark-bronze horizontal brise-soleil louver blades over upper ribbon glazing
      addEdgeWall(rpcc, e, low + 3.05, 0.12, mat.darkBronze, 1.32, 0.42, 0.92);
      addEdgeWall(rpcc, e, low + 3.38, 0.12, mat.darkBronze, 1.28, 0.34, 0.92);
      // Vertical exposed-concrete structural ribs along cantilevered 3rd-floor fascia
      const ribCount = Math.max(1, Math.floor((e.len - 1.6) / 3.2));
      for (let ri = 0; ri <= ribCount; ri++) {
        const t = 0.8 + (ri / Math.max(1, ribCount)) * (e.len - 1.6);
        const rx = e.a[0] + e.ux * t + e.nx * 1.18;
        const rz = e.a[1] + e.uz * t + e.nz * 1.18;
        const rib = addBox(rpcc, 0.3, top - low, 0.34, mat.exposedConcrete, rx, low + (top - low) * 0.5, rz, true);
        rib.rotation.y = e.rotY;
      }
    });

    // Stepped rooftop mechanical penthouse with recessed dark-bronze louvers (non-red materials only)
    addBox(rpcc, 22.0, 2.6, 18.0, mat.exposedConcrete, 0, top + 1.7, -2.0, true);
    addBox(rpcc, 22.16, 1.4, 18.16, mat.darkBronze, 0, top + 1.75, -2.0, false);
    addBox(rpcc, 14.5, 1.4, 11.5, mat.exposedConcrete, 0, top + 3.7, -2.0, true);
    addBox(rpcc, 14.66, 0.65, 11.66, mat.darkBronze, 0, top + 3.72, -2.0, false);
    addBox(rpcc, 15.0, 0.24, 12.0, mat.exposedConcrete, 0, top + 4.5, -2.0, true);

    const front = pickEdge(fp.pts, x, z, (e) => e.nz * 2 + e.len * 0.04);
    if (front) {
      const gy = ground(front.mx + front.nx * 3, front.mz + front.nz * 3);
      const ent = new THREE.Group();
      ent.position.set(front.mx, gy, front.mz);
      ent.rotation.y = front.rotY;
      addBox(ent, 10, 0.4, 4.2, mat.darkBronze, 0, 4.3, 2.1, true);
      // Warm cedar-slat canopy soffit & recessed dusk LED cove strip
      for (let sx = -4.2; sx <= 4.21; sx += 1.4) {
        addBox(ent, 0.56, 0.06, 3.8, mat.timberWarm, sx, 4.07, 2.1, false);
      }
      addBox(ent, 8.6, 0.07, 0.36, mat.interiorGlow, 0, 4.04, 3.35, false);
      const rpccCanopyHalo = new THREE.Mesh(new THREE.SphereGeometry(1.8, 10, 8), mat.warmHalo);
      rpccCanopyHalo.position.set(0, 3.5, 2.9);
      rpccCanopyHalo.scale.set(2.0, 0.5, 0.85);
      ent.add(rpccCanopyHalo);
      for (const sx of [-4.6, 4.6]) addCyl(ent, 0.13, 0.13, 4.3, 8, mat.darkBronze, sx, 2.1, 4.0, true);
      addBox(ent, 6.0, 3.0, 0.2, mat.darkGlass, 0, 1.5, 0.12, false);
      for (const sx of [-1.5, 0, 1.5]) addBox(ent, 0.1, 3.0, 0.26, mat.darkBronze, sx, 1.5, 0.16, false);
      addBox(ent, 12, 0.5, 6, mat.concrete, 0, -0.2, 3, true);
      const sign = makeSignPanel(7.6, 0.75, 'ROBERT PURCELL COMMUNITY CENTER', '#B31B1B', '#FFFFFF', 512, 52, mat.exposedConcrete);
      sign.position.set(0, low - gy + 1.0, 1.06);
      ent.add(sign);
      rpcc.add(ent);
      const ex = front.mx + front.nx * 8;
      const ez = front.mz + front.nz * 8;
      addBikeRackRow(rpcc, ex - front.ux * 10, ez - front.uz * 10, front.rotY, 8);
      addBench(rpcc, ex + front.ux * 6, ez + front.uz * 6, front.rotY + Math.PI);
    }

    group.add(rpcc);
    anchors.rpcc = new THREE.Vector3(x, y + 8, z);

    // RPCC Outdoor Seating Plaza in a sibling group (keeps patio umbrellas & finishes cleanly
    // isolated from sector_19's RPCC brick color-threshold pass)
    const plazaX = 592.0;
    const plazaZ = -842.0;
    const plazaY = getH(plazaX, plazaZ);
    const rpccPlaza = new THREE.Group();
    rpccPlaza.name = 'RPCCOutdoorPlaza';
    rpccPlaza.position.set(plazaX, plazaY, plazaZ);
    rpccPlaza.rotation.y = 0.34;
    addBox(rpccPlaza, 15.6, 1.6, 8.6, mat.bluestone, 0, -0.74, 0, true);
    addBox(rpccPlaza, 16.0, 0.16, 9.0, mat.precastTrim, 0, 0.08, 0, false);
    // 4 outdoor dining tables with Cornell Carnelian Red & crisp white patio umbrellas
    for (const [tx, tz, umb] of [
      [-4.8, -1.6, mat.carnelian],
      [0.0, -1.6, mat.crispWhite],
      [4.8, -1.6, mat.carnelian],
      [2.4, 2.0, mat.crispWhite],
    ]) {
      addCafeTableWithUmbrella(rpccPlaza, tx, tz, 0.15, umb, 0.16);
    }
    // Planters, benches, recycling/trash bins & period lamps
    for (const sx of [-6.8, 6.8]) {
      addBox(rpccPlaza, 1.5, 0.9, 1.5, mat.concrete, sx, 0.55, 3.2, true);
      addCyl(rpccPlaza, 0.58, 0.62, 0.45, 8, mat.pineGreen, sx, 1.15, 3.2, false);
      addLampPost(rpccPlaza, sx, 0.16, -3.4, 4.1);
    }
    for (const [bx, bm] of [[-5.6, mat.charcoal], [-4.9, mat.carnelianDark]]) {
      addBox(rpccPlaza, 0.5, 0.86, 0.5, bm, bx, 0.58, 3.2, true);
      addBox(rpccPlaza, 0.56, 0.09, 0.56, mat.steel, bx, 1.04, 3.2, false);
    }
    // 4 dark-bronze terrace poles + low precast-and-timber amphitheater seat walls
    const poleCoords = [[-6.8, -3.5], [6.8, -3.5], [-6.8, 3.5], [6.8, 3.5]];
    for (const [ppx, ppz] of poleCoords) {
      addCyl(rpccPlaza, 0.07, 0.09, 4.2, 8, mat.darkBronze, ppx, 2.26, ppz, true);
    }
    // Low precast-and-timber amphitheater seat walls framing the south & west plaza perimeter
    addBox(rpccPlaza, 11.4, 2.1, 0.72, mat.precastTrim, 0.4, -0.45, 4.35, true);
    addBox(rpccPlaza, 11.0, 0.08, 0.56, mat.timberWarm, 0.4, 0.65, 4.35, false);
    addBox(rpccPlaza, 0.72, 2.1, 5.4, mat.precastTrim, -7.85, -0.45, 0.6, true);
    addBox(rpccPlaza, 0.56, 0.08, 5.0, mat.timberWarm, -7.85, 0.65, 0.6, false);
    group.add(rpccPlaza);

    // Unrotated sibling group for overhead festoon lights & grounded bluestone connector walk to RPCC south entry
    const rpccFestoon = new THREE.Group();
    rpccFestoon.name = 'RPCCPlazaFestoon';
    rpccFestoon.position.set(plazaX, plazaY, plazaZ);
    const pCos = Math.cos(0.34);
    const pSin = Math.sin(0.34);
    const toPlazaWorldLocal = (lx, ly, lz) => [lx * pCos + lz * pSin, ly, -lx * pSin + lz * pCos];
    const pNW = toPlazaWorldLocal(-6.8, 4.3, -3.5);
    const pNE = toPlazaWorldLocal(6.8, 4.3, -3.5);
    const pSW = toPlazaWorldLocal(-6.8, 4.3, 3.5);
    const pSE = toPlazaWorldLocal(6.8, 4.3, 3.5);
    addFestoonSpans(rpccFestoon, [
      { a: pNW, b: pNE, sag: 0.55, bulbs: 9 },
      { a: pSW, b: pSE, sag: 0.55, bulbs: 9 },
      { a: pNW, b: pSE, sag: 0.7, bulbs: 10 },
      { a: pNE, b: pSW, sag: 0.7, bulbs: 10 },
    ], festoonBulbMatrices);
    addTerrainWalkway(rpccFestoon, -1.5, -4.4, -4.5, -13.5, 3.4, mat.bluestone, mat.precastTrim);
    group.add(rpccFestoon);
  }

  // ---------------------------------------------------------------------------
  // 4C-2. MARTIN Y. TANG WELCOME CENTER (616 Thurston Ave — Outdoor Arrival
  //       Plaza, Monument Sign & Scenic East Beebe Lake Overlook Terrace)
  // ---------------------------------------------------------------------------
  function buildTangWelcomeCenterPlaza() {
    const cx = 352.5;
    const cz = -463.8;
    const cy = getH(cx, cz);

    const tang = new THREE.Group();
    tang.name = 'TangWelcomeCenterPlaza';
    tang.position.set(cx, cy, cz);

    // 1. North/West Thurston Ave arrival plaza, Finger Lakes lodge arrival canopy & bluestone walkway
    const arrY = getH(cx, cz - 18.2) - cy;
    addBox(tang, 14.2, 1.6, 5.8, mat.bluestone, 0, arrY - 0.72, -18.2, true);
    addBox(tang, 14.6, 0.16, 6.2, mat.limestone, 0, arrY + 0.08, -18.2, false);
    addTerrainWalkway(tang, 0, -15.4, 0, -13.0, 4.2, mat.bluestone);
    // Finger Lakes lodge cantilevered dark-bronze & warm-cedar-soffit arrival canopy with dusk LED coves
    addBox(tang, 8.8, 0.44, 4.2, mat.darkBronze, 0, arrY + 4.18, -14.8, true);
    for (let sx = -3.6; sx <= 3.61; sx += 1.2) {
      addBox(tang, 0.54, 0.06, 3.8, mat.timberWarm, sx, arrY + 3.92, -14.8, false);
    }
    addBox(tang, 7.6, 0.07, 0.32, mat.interiorGlow, 0, arrY + 3.88, -15.85, false);
    addBox(tang, 7.6, 0.07, 0.32, mat.interiorGlow, 0, arrY + 3.88, -13.85, false);
    const arrCanopyHalo = new THREE.Mesh(new THREE.SphereGeometry(1.9, 10, 8), mat.warmHalo);
    arrCanopyHalo.position.set(0, arrY + 3.3, -14.85);
    arrCanopyHalo.scale.set(2.0, 0.5, 1.0);
    tang.add(arrCanopyHalo);
    for (const px of [-3.8, 3.8]) {
      const colY = getH(cx + px, cz - 16.2) - cy;
      addBox(tang, 0.68, 2.2, 0.68, mat.llenroc, px, colY - 0.1, -16.2, true);
      addBox(tang, 0.78, 0.12, 0.78, mat.limestone, px, colY + 1.04, -16.2, true);
      addBox(tang, 0.22, 3.1, 0.22, mat.darkBronze, px, arrY + 2.5, -16.2, true);
    }
    addMonumentSign(tang, -9.2, -19.5, -0.35, 'MARTIN Y. TANG WELCOME CENTER', '#B31B1B', '#FFFFFF', 4.8);
    addPlanter(tang, -5.6, -16.8, 0, 1.6, 1.6);
    addPlanter(tang, 5.6, -16.8, 0, 1.6, 1.6);
    addBench(tang, -3.5, -20.2, 0);
    addBench(tang, 3.5, -20.2, 0);
    addBikeRackRow(tang, 10.5, -18.5, 0, 8);
    addLampPost(tang, -6.5, getH(cx - 6.5, cz - 20.5) - cy, -20.5, 4.1);
    addLampPost(tang, 6.5, getH(cx + 6.5, cz - 20.5) - cy, -20.5, 4.1);
    addShrubCluster(tang, -11.5, -14.5, 1.0);
    addShrubCluster(tang, 12.2, -14.5, 0.95);

    // 2. East Beebe Lake Scenic Overlook Terrace (timber deck on grounded Llenroc stone retaining plinth)
    const deckX = 18.5;
    const deckZ = 2.5;
    const deckY = getH(cx + deckX, cz + deckZ) - cy + 1.1;
    const deckRot = Math.PI / 2 - 0.18;
    const deck = new THREE.Group();
    deck.position.set(deckX, deckY, deckZ);
    deck.rotation.y = deckRot; // +Z faces east across Beebe Lake & Triphammer Falls
    addBox(deck, 14.4, 4.8, 6.2, mat.llenroc, 0, -2.3, 0, true);
    // Limestone coping fascia wrapping the Llenroc stone retaining plinth edge
    addBox(deck, 14.76, 0.14, 0.34, mat.limestone, 0, 0.01, 3.08, false);
    addBox(deck, 14.76, 0.14, 0.34, mat.limestone, 0, 0.01, -3.08, false);
    addBox(deck, 0.34, 0.14, 6.50, mat.limestone, -7.22, 0.01, 0, false);
    addBox(deck, 0.34, 0.14, 6.50, mat.limestone, 7.22, 0.01, 0, false);
    addBox(deck, 14.8, 0.26, 6.6, mat.timber, 0, 0.16, 0, true);
    // Finger-Lakes lodge waterside balustrade (+Z edge): timber top cap, bronze under-bevel, 4 cable rails & base shoes
    addBox(deck, 14.52, 0.09, 0.15, mat.timberWarm, 0, 1.28, 3.12, false);
    addBox(deck, 14.40, 0.045, 0.09, mat.darkBronze, 0, 1.21, 3.12, false);
    const tangCableGeo = new THREE.BoxGeometry(14.36, 0.022, 0.022);
    for (const cy of [0.48, 0.68, 0.88, 1.08]) {
      const cable = new THREE.Mesh(tangCableGeo, mat.aluminum);
      cable.position.set(0, cy, 3.12);
      deck.add(cable);
    }
    const tangPostGeo = new THREE.BoxGeometry(0.08, 0.94, 0.08);
    const tangShoeGeo = new THREE.BoxGeometry(0.16, 0.055, 0.16);
    for (let rx = -6.8; rx <= 6.81; rx += 2.26) {
      const post = new THREE.Mesh(tangPostGeo, mat.darkBronze);
      post.position.set(rx, 0.76, 3.12);
      deck.add(post);
      const shoe = new THREE.Mesh(tangShoeGeo, mat.darkBronze);
      shoe.position.set(rx, 0.315, 3.12);
      shoe.receiveShadow = true;
      deck.add(shoe);
    }
    // 3 outdoor patio tables with Cornell Carnelian Red & crisp white umbrellas
    for (const [tx, umb] of [[-3.1, mat.carnelian], [-0.3, mat.crispWhite], [2.4, mat.carnelian]]) {
      addCafeTableWithUmbrella(deck, tx, -0.35, 0, umb, 0.29);
    }
    // Grounded Llenroc stone outdoor hearth-chimney & circular bluestone fire-pit lounge on overlook deck
    addBox(deck, 1.85, 7.0, 1.55, mat.llenroc, -6.1, 0.9, -1.65, true);
    addBox(deck, 2.08, 0.22, 1.78, mat.limestone, -6.1, 4.48, -1.65, true);
    addBox(deck, 1.05, 0.95, 0.35, mat.interiorGlow, -6.1, 1.05, -0.82, false);
    const hearthHalo = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), mat.amberHalo);
    hearthHalo.position.set(-6.1, 1.1, -0.55);
    deck.add(hearthHalo);
    addCyl(deck, 1.04, 1.18, 0.56, 12, mat.llenroc, 5.25, 0.54, 0.55, true);
    addCyl(deck, 1.18, 1.18, 0.1, 12, mat.bluestone, 5.25, 0.85, 0.55, true);
    addCyl(deck, 0.72, 0.72, 0.16, 10, mat.interiorGlow, 5.25, 0.82, 0.55, false);
    const pitHalo = new THREE.Mesh(new THREE.SphereGeometry(1.35, 10, 8), mat.amberHalo);
    pitHalo.position.set(5.25, 1.15, 0.55);
    deck.add(pitHalo);
    // Dark-bronze & warm-timber overhead pergola trellis across the overlook deck
    for (const px of [-6.4, 0, 6.4]) {
      for (const pz of [-2.6, 2.6]) {
        addBox(deck, 0.18, 3.65, 0.18, mat.darkBronze, px, 2.1, pz, true);
      }
    }
    for (const pz of [-2.6, 2.6]) {
      addBox(deck, 13.6, 0.18, 0.18, mat.darkBronze, 0, 3.92, pz, true);
    }
    for (let rx = -6.0; rx <= 6.01; rx += 1.5) {
      addBox(deck, 0.14, 0.2, 5.6, mat.timberWarm, rx, 4.08, 0, true);
    }
    addLampPost(deck, -6.6, 0.29, -2.5, 3.9);
    addLampPost(deck, 6.6, 0.29, -2.5, 3.9);
    // Interpretive Beebe Lake overlook plaque on deck rail
    const ovSign = makeSignPanel(3.4, 0.56, 'BEEBE LAKE OVERLOOK · TANG CENTER', '#2B2B2B', '#FFFFFF', 448, 64, mat.limestone);
    ovSign.position.set(0, 1.38, 2.75);
    deck.add(ovSign);
    tang.add(deck);

    // Overhead festoon lights strung across the overlook pergola trellis (transformed into unrotated tang space)
    const dCos = Math.cos(deckRot);
    const dSin = Math.sin(deckRot);
    const toTang = (lx, ly, lz) => [
      deckX + lx * dCos + lz * dSin,
      deckY + ly,
      deckZ - lx * dSin + lz * dCos,
    ];
    addFestoonSpans(tang, [
      { a: toTang(-6.4, 3.82, -2.6), b: toTang(6.4, 3.82, -2.6), sag: 0.42, bulbs: 9 },
      { a: toTang(-6.4, 3.82, 2.6), b: toTang(6.4, 3.82, 2.6), sag: 0.42, bulbs: 9 },
      { a: toTang(-6.4, 3.82, -2.6), b: toTang(0, 3.82, 2.6), sag: 0.45, bulbs: 7 },
      { a: toTang(0, 3.82, 2.6), b: toTang(6.4, 3.82, -2.6), sag: 0.45, bulbs: 7 },
    ], festoonBulbMatrices);

    group.add(tang);
    anchors.tangWelcomeCenter = new THREE.Vector3(cx, cy + 8, cz);
  }

  // ---------------------------------------------------------------------------
  // 4D. APPEL COMMONS (2001 Dagit-Saylor — Real OSM footprint stepped cleanly
  //     north of the outdoor dining terrace at z = -601, red brick & limestone,
  //     pitched slate roof, glazed North Star Dining rotunda & south portico)
  // ---------------------------------------------------------------------------
  const APPEL_FOOTPRINT = [
    [723.9, -637.3], [724.4, -605.8], [670.2, -605.4], [666.4, -608.5],
    [669.5, -636.9], [684.8, -636.8], [687.1, -644.2], [693.0, -637.4],
  ];

  function buildAppelCommons() {
    const x = 695.0;
    const z = -621.0;
    const fp = prepFootprint(APPEL_FOOTPRINT, x, z);
    const y = fp.minH;

    const appel = new THREE.Group();
    appel.name = 'AppelCommons';
    appel.position.set(x, y, z);
    const ground = groundFor(appel);
    const wallTop = fp.maxH - y + 10.6;

    // Main warm red-brick commons mass with grounded limestone water table & cornice
    addFootprintMass(appel, fp.pts, -3.0, wallTop + 3.0, mat.brickWarm);
    addFootprintMass(appel, fp.pts, -3.0, fp.maxH - y + 1.8, mat.limestone, { offset: 0.16 });
    addFootprintMass(appel, fp.pts, wallTop - 0.35, 0.65, mat.limestone, { offset: 0.28 });
    // Steep pitched slate hipped roof + 4 white-trimmed pitched slate dormers
    addFootprintMass(appel, fp.pts, wallTop + 0.3, 0, mat.slateRoof, { offset: 0.6, roofRise: 5.0, roofInset: 6.2 });
    for (const dx of [-20.5, 2.5, 11.5, 20.5]) {
      const dm = new THREE.Group();
      dm.position.set(dx, wallTop + 1.15, 11.8);
      addBox(dm, 1.65, 1.7, 1.85, mat.crispWhite, 0, 0.85, 0, true);
      addBox(dm, 1.02, 1.18, 0.1, mat.warmWindow, 0, 0.86, 0.94, false);
      addBox(dm, 0.08, 1.18, 0.14, mat.crispWhite, 0, 0.86, 0.96, false);
      addBox(dm, 1.02, 0.08, 0.14, mat.crispWhite, 0, 0.86, 0.96, false);
      addGableRoof(dm, 1.98, 0.98, 2.1, mat.slateRoof, 0, 1.7, 0, true);
      appel.add(dm);
    }

    // Multi-story commons facade windows with crisp limestone sills & dark-bronze mullions
    addFootprintFacade(appel, fp.pts, ground, wallTop, {
      floorH: 3.8, firstY: 1.6, winW: 1.85, winH: 2.15, spacing: 3.9, endInset: 2.8, minEdge: 8,
      mullionMat: mat.darkBronze, sillMat: mat.limestone, bandMat: mat.limestone, bandH: 0.24,
    });

    // Signature glazed octagonal North Star Dining rotunda & clerestory pavilion with white radial muntins & chandelier glow
    const rx = -8.0;
    const rz = 2.0;
    addCyl(appel, 7.6, 7.8, 3.8, 8, mat.atriumGlass, rx, wallTop + 2.0, rz, true);
    addCyl(appel, 7.68, 7.68, 0.14, 8, mat.crispWhite, rx, wallTop + 2.55, rz, false);
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const isCorner = i % 2 === 0;
      const mul = addBox(
        appel,
        isCorner ? 0.22 : 0.1,
        3.9,
        isCorner ? 0.28 : 0.18,
        isCorner ? mat.darkBronze : mat.crispWhite,
        rx + Math.cos(ang) * 7.65,
        wallTop + 2.0,
        rz + Math.sin(ang) * 7.65,
        false
      );
      mul.rotation.y = -ang + Math.PI / 2;
    }
    // Warm glowing interior chandelier/pendant ring inside the rotunda
    const chandelier = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.22, 8, 24), mat.interiorGlow);
    chandelier.rotation.x = Math.PI / 2;
    chandelier.position.set(rx, wallTop + 2.4, rz);
    appel.add(chandelier);
    const rotHalo = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 8), mat.warmHalo);
    rotHalo.position.set(rx, wallTop + 2.2, rz);
    rotHalo.scale.set(1.4, 0.65, 1.4);
    appel.add(rotHalo);
    // Twin red-brick chimneys with limestone caps flanking the North Star Dining rotunda
    for (const chX of [rx - 12.2, rx + 12.2]) {
      addBox(appel, 1.65, 6.4, 1.65, mat.brickWarm, chX, wallTop + 4.1, rz - 4.5, true);
      addBox(appel, 1.98, 0.34, 1.98, mat.limestone, chX, wallTop + 7.38, rz - 4.5, true);
      for (const ox of [-0.36, 0.36]) {
        addCyl(appel, 0.18, 0.22, 0.55, 8, mat.charcoal, chX + ox, wallTop + 7.82, rz - 4.5, false);
      }
    }
    addCyl(appel, 8.0, 8.0, 0.5, 8, mat.limestone, rx, wallTop + 4.05, rz, true);
    const rotundaRoof = new THREE.Mesh(new THREE.ConeGeometry(8.3, 4.1, 8), mat.slateRoof);
    rotundaRoof.position.set(rx, wallTop + 6.3, rz);
    rotundaRoof.castShadow = true;
    appel.add(rotundaRoof);
    addCyl(appel, 0.12, 0.24, 1.3, 8, mat.crispWhite, rx, wallTop + 8.8, rz, false);

    // South-facing limestone pedimented entrance portico leading to the Rawlings Green dining terrace
    const portX = -10.0;
    const portZ = 15.5;
    const pGround = ground(portX, portZ + 2.5);
    const portico = new THREE.Group();
    portico.position.set(portX, pGround, portZ);
    addBox(portico, 11.4, 0.72, 4.4, mat.limestone, 0, 5.5, 2.1, true);
    addGableRoof(portico, 11.8, 2.3, 4.5, mat.limestone, 0, 5.86, 2.1, true);
    // Carved circular limestone medallion inside the south portico pediment tympanum
    const medRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.1, 8, 16), mat.crispWhite);
    medRing.position.set(0, 6.72, 4.38);
    portico.add(medRing);
    const medDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 14), mat.limestone);
    medDisc.rotation.x = Math.PI / 2;
    medDisc.position.set(0, 6.72, 4.35);
    portico.add(medDisc);
    for (const cx of [-4.6, -1.6, 1.6, 4.6]) {
      addBox(portico, 0.78, 0.55, 0.78, mat.limestone, cx, 0.55, 3.8, true);
      addCyl(portico, 0.28, 0.33, 4.5, 10, mat.crispWhite, cx, 3.0, 3.8, true);
    }
    // Recessed double glass entry doors
    addBox(portico, 4.4, 3.0, 0.24, mat.darkGlass, 0, 2.0, 0.14, false);
    for (const dx of [-1.1, 0, 1.1]) {
      addBox(portico, 0.09, 3.0, 0.3, mat.darkBronze, dx, 2.0, 0.18, false);
    }
    // Bluestone landing + 3-step stoop with brushed-steel railings
    addBox(portico, 11.6, 0.75, 4.0, mat.bluestone, 0, 0.16, 2.0, true);
    addStoop(portico, 0, 0, 4.0, 0, 5.2);
    const sign = makeSignPanel(5.4, 0.82, 'APPEL COMMONS', '#B31B1B', '#FFFFFF', 384, 64, mat.limestone);
    sign.position.set(0, 6.2, 4.35);
    portico.add(sign);
    appel.add(portico);

    // Overhead festoon lights along the portico terrace edge (clear of sector_19 terrace tables at z = -601)
    const fPoleL = [portX - 7.4, ground(portX - 7.4, portZ + 4.4) + 4.1, portZ + 4.4];
    const fPoleR = [portX + 7.4, ground(portX + 7.4, portZ + 4.4) + 4.1, portZ + 4.4];
    addCyl(appel, 0.06, 0.08, 4.2, 8, mat.darkBronze, fPoleL[0], fPoleL[1] - 2.05, fPoleL[2], true);
    addCyl(appel, 0.06, 0.08, 4.2, 8, mat.darkBronze, fPoleR[0], fPoleR[1] - 2.05, fPoleR[2], true);
    addFestoonSpans(appel, [
      { a: fPoleL, b: [portX - 4.6, pGround + 5.1, portZ + 4.1], sag: 0.35, bulbs: 5 },
      { a: [portX - 4.6, pGround + 5.1, portZ + 4.1], b: [portX + 4.6, pGround + 5.1, portZ + 4.1], sag: 0.45, bulbs: 8 },
      { a: [portX + 4.6, pGround + 5.1, portZ + 4.1], b: fPoleR, sag: 0.35, bulbs: 5 },
    ], festoonBulbMatrices);

    // Flank planters & west-side monument sign facing North Campus Bowl
    addPlanter(appel, portX - 7.4, portZ + 3.2, 0, 1.7, 1.7);
    addPlanter(appel, portX + 7.4, portZ + 3.2, 0, 1.7, 1.7);
    addMonumentSign(appel, -32.5, 6.0, -Math.PI / 2, 'APPEL COMMONS', '#B31B1B', '#FFFFFF', 3.6);
    addBikeRackRow(appel, 16.0, 19.0, 0, 8);

    group.add(appel);
    anchors.appelCommons = new THREE.Vector3(x - 10, y + 10, z);
  }

  // ---------------------------------------------------------------------------
  // 4E. CLARA DICKSON HALL — Georgian Revival Limestone Portico & Courtyard
  //     (Refines the U-shaped 1946 residence hall's SE courtyard entrance)
  // ---------------------------------------------------------------------------
  function buildClaraDicksonPortico() {
    const px = 458.4;
    const pz = -756.7;
    const py = getH(px, pz);

    const dickson = new THREE.Group();
    dickson.name = 'ClaraDicksonPortico';
    dickson.position.set(px, py, pz);

    // Georgian limestone pedimented portico aligned to the inner U-courtyard facade (facing SE)
    const rotY = 0.76;
    const portico = new THREE.Group();
    portico.rotation.y = rotY;
    const entGround = getH(px + Math.sin(rotY) * 2.5, pz + Math.cos(rotY) * 2.5) - py;
    portico.position.y = entGround;

    // Limestone foundation podium + 4 crisp white Georgian columns + triangular pediment
    addBox(portico, 8.0, 1.4, 3.4, mat.limestone, 0, -0.15, 1.7, true);
    addBox(portico, 8.2, 0.72, 3.6, mat.limestone, 0, 5.45, 1.7, true);
    addGableRoof(portico, 8.6, 2.1, 3.7, mat.limestone, 0, 5.81, 1.7, true);
    addGableRoof(portico, 7.2, 1.55, 3.82, mat.crispWhite, 0, 5.86, 1.7, true);
    for (const cx of [-3.2, -1.2, 1.2, 3.2]) {
      addBox(portico, 0.68, 0.55, 0.68, mat.limestone, cx, 0.78, 3.1, true);
      addCyl(portico, 0.24, 0.28, 4.15, 10, mat.crispWhite, cx, 3.12, 3.1, true);
    }
    // Recessed paneled Georgian double door with true semicircular arch-clipped fanlight & carriage lanterns
    addBox(portico, 3.2, 3.3, 0.24, mat.limestone, 0, 2.2, 0.12, false);
    addBox(portico, 2.5, 2.7, 0.28, mat.timber, 0, 1.9, 0.16, false);
    addBox(portico, 0.08, 2.7, 0.32, mat.crispWhite, 0, 1.9, 0.18, false);
    addSemiCircularFanlight(portico, 1.15, 0, 3.26, 0.18, 0, mat.crispWhite, mat.glassDay, 5);
    for (const lx of [-1.85, 1.85]) {
      addBox(portico, 0.26, 0.42, 0.26, mat.lampGlobe, lx, 3.05, 0.35, false);
      addBox(portico, 0.34, 0.1, 0.34, mat.jetBlack, lx, 3.3, 0.35, false);
      const lanternHalo = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8), mat.warmHalo);
      lanternHalo.position.set(lx, 3.05, 0.42);
      portico.add(lanternHalo);
    }
    // Flanking white-trimmed Palladian stair-landing windows flush on real OSM courtyard walls
    const dicksonPalladianWalls = [
      // Edge 63: [473.71, -761.24] -> [464.25, -751.23], outward normal (0.727, 0.687)
      { wx: 468.98, wz: -756.24, nx: 0.727, nz: 0.687, ry: Math.atan2(0.727, 0.687) },
      // Edge 64: [464.25, -751.23] -> [455.22, -759.78], outward normal (-0.688, 0.726)
      { wx: 462.00, wz: -753.37, nx: -0.688, nz: 0.726, ry: Math.atan2(-0.688, 0.726) },
    ];
    for (const pw of dicksonPalladianWalls) {
      const winGrp = new THREE.Group();
      const wyBase = getH(pw.wx, pw.wz) - py;
      winGrp.position.set(pw.wx - px + pw.nx * 0.06, wyBase, pw.wz - pz + pw.nz * 0.06);
      winGrp.rotation.y = pw.ry;
      addBox(winGrp, 2.55, 0.18, 0.24, mat.limestone, 0, 2.48, 0.04, false);
      addBox(winGrp, 2.42, 2.15, 0.14, mat.crispWhite, 0, 3.55, 0.0, false);
      addBox(winGrp, 1.05, 1.85, 0.1, mat.glassDay, 0, 3.48, 0.06, false);
      addSemiCircularFanlight(winGrp, 0.54, 0, 4.42, 0.06, 0, mat.crispWhite, mat.glassDay, 5);
      for (const side of [-0.88, 0.88]) {
        addBox(winGrp, 0.44, 1.62, 0.1, mat.glassDay, side, 3.38, 0.06, false);
        addBox(winGrp, 0.12, 1.95, 0.18, mat.crispWhite, side * 0.65, 3.52, 0.06, false);
      }
      dickson.add(winGrp);
    }
    // 3-step limestone stoop + wrought-iron handrails & grounded stone bollards + bronze plaque pedestal
    addStoop(portico, 0, 0, 3.4, 0, 4.4, mat.limestone, mat.jetBlack);
    for (const bx of [-2.85, 2.85]) {
      addCyl(portico, 0.19, 0.23, 1.0, 8, mat.limestone, bx, 0.36, 5.15, true);
      addCyl(portico, 0.21, 0.21, 0.1, 8, mat.darkBronze, bx, 0.89, 5.15, false);
    }
    addBox(portico, 0.54, 0.86, 0.36, mat.limestone, 3.65, 0.32, 4.6, true);
    const cdBronze = addBox(portico, 0.44, 0.28, 0.05, mat.darkBronze, 3.65, 0.78, 4.62, false);
    cdBronze.rotation.x = -0.55;
    const plaque = makeSignPanel(4.2, 0.62, 'CLARA DICKSON HALL', '#B31B1B', '#FFFFFF', 384, 56, mat.limestone);
    plaque.position.set(0, 5.5, 3.56);
    portico.add(plaque);
    dickson.add(portico);

    // Compute campusBuilder's exact 5-story roof datum from Clara Dickson's OSM footprint maxH (16.37m)
    let cdMaxH = -Infinity;
    for (const [rx, rz] of [
      [431.48, -748.55], [440.25, -757.82], [455.22, -759.78], [464.25, -751.23],
      [473.71, -761.24], [480.20, -756.88], [419.22, -735.58], [445.20, -786.95],
      [507.93, -751.69], [431.98, -671.51], [393.71, -732.22],
    ]) {
      cdMaxH = Math.max(cdMaxH, getH(rx, rz));
    }
    const cdEaveY = cdMaxH + 18.25;       // 34.62m
    const cdRoofBase = cdEaveY + 0.68;    // 35.30m
    const cdRoofPeak = cdRoofBase + 2.60; // 37.90m

    // Signature Georgian octagonal white-painted wood cupola crowning the central ridge behind the SE portico
    const sinR = Math.sin(rotY);
    const cosR = Math.cos(rotY);
    const cupola = new THREE.Group();
    const cupolaBaseY = (cdRoofPeak - 0.60) - py;
    cupola.position.set(459.5 - px, cupolaBaseY, -765.0 - pz);
    cupola.rotation.y = rotY;
    addBox(cupola, 3.8, 3.4, 3.8, mat.crispWhite, 0, 1.7, 0, true);
    addBox(cupola, 4.15, 0.28, 4.15, mat.crispWhite, 0, 3.5, 0, true);
    addCyl(cupola, 1.56, 1.62, 2.8, 8, mat.crispWhite, 0, 5.0, 0, true);
    addCyl(cupola, 1.48, 1.48, 1.65, 8, mat.glassDay, 0, 5.0, 0, false);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pil = addBox(cupola, 0.24, 2.75, 0.26, mat.crispWhite, Math.cos(a) * 1.58, 5.0, Math.sin(a) * 1.58, false);
      pil.rotation.y = -a + Math.PI / 2;
    }
    addCyl(cupola, 1.82, 1.82, 0.24, 8, mat.crispWhite, 0, 6.5, 0, true);
    const cupolaDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.58, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
      mat.copperPatina
    );
    cupolaDome.position.set(0, 6.6, 0);
    cupolaDome.castShadow = true;
    cupola.add(cupolaDome);
    addCyl(cupola, 0.22, 0.62, 0.9, 8, mat.copperPatina, 0, 8.35, 0, true);
    addCyl(cupola, 0.03, 0.09, 2.1, 6, mat.crispWhite, 0, 9.75, 0, false);
    dickson.add(cupola);

    // Crisp white-trimmed gabled slate 5th-floor dormers (InstancedMesh) inset 1.8m inside real OSM inner-courtyard roof slopes
    const dormerSpecs = [];
    const dormerEdges = [
      { a: [464.25, -751.23], b: [455.22, -759.78], fracs: [0.26, 0.55, 0.84] },
      { a: [473.71, -761.24], b: [464.25, -751.23], fracs: [0.18, 0.48, 0.76] },
      { a: [480.20, -756.88], b: [474.61, -762.19], fracs: [0.30, 0.70] },
      { a: [440.25, -757.82], b: [431.48, -748.55], fracs: [0.20, 0.50, 0.80] },
      { a: [431.48, -748.55], b: [419.22, -735.58], fracs: [0.20, 0.50, 0.80] },
    ];
    for (const edge of dormerEdges) {
      const dx = edge.b[0] - edge.a[0];
      const dz = edge.b[1] - edge.a[1];
      const len = Math.hypot(dx, dz);
      const inX = -dz / len;
      const inZ = dx / len;
      const outRy = Math.atan2(-inX, -inZ);
      for (const f of edge.fracs) {
        const wx = edge.a[0] + dx * f + inX * 1.8;
        const wz = edge.a[1] + dz * f + inZ * 1.8;
        dormerSpecs.push({ lx: wx - px, lz: wz - pz, ry: outRy });
      }
    }
    const dormBodyGeo = new THREE.BoxGeometry(1.48, 1.52, 1.45);
    const dormWinGeo = new THREE.BoxGeometry(0.86, 1.08, 0.12);
    const dormRoofShape = new THREE.Shape();
    dormRoofShape.moveTo(-0.88, 0);
    dormRoofShape.lineTo(0.88, 0);
    dormRoofShape.lineTo(0, 0.82);
    dormRoofShape.closePath();
    const dormRoofGeo = new THREE.ExtrudeGeometry(dormRoofShape, { depth: 1.65, bevelEnabled: false });
    dormRoofGeo.translate(0, 0, -0.825);
    const dormBodies = new THREE.InstancedMesh(dormBodyGeo, mat.crispWhite, dormerSpecs.length);
    const dormWins = new THREE.InstancedMesh(dormWinGeo, mat.glassDay, dormerSpecs.length);
    const dormRoofs = new THREE.InstancedMesh(dormRoofGeo, mat.slateRoof, dormerSpecs.length);
    const dDummy = new THREE.Object3D();
    const dormerY = (cdRoofBase + 0.35) - py;
    dormerSpecs.forEach((ds, idx) => {
      dDummy.position.set(ds.lx, dormerY + 0.76, ds.lz);
      dDummy.rotation.set(0, ds.ry, 0);
      dDummy.updateMatrix();
      dormBodies.setMatrixAt(idx, dDummy.matrix);

      dDummy.position.set(ds.lx + Math.sin(ds.ry) * 0.74, dormerY + 0.78, ds.lz + Math.cos(ds.ry) * 0.74);
      dDummy.updateMatrix();
      dormWins.setMatrixAt(idx, dDummy.matrix);

      dDummy.position.set(ds.lx, dormerY + 1.52, ds.lz);
      dDummy.updateMatrix();
      dormRoofs.setMatrixAt(idx, dDummy.matrix);
    });
    dormBodies.instanceMatrix.needsUpdate = true;
    dormWins.instanceMatrix.needsUpdate = true;
    dormRoofs.instanceMatrix.needsUpdate = true;
    dickson.add(dormBodies, dormWins, dormRoofs);

    // Two Georgian brick-and-limestone wing-end secondary entrances snapped flush onto real NE & SW inner-courtyard OSM edges
    const wingEntrances = [
      { wx: 477.41, wz: -759.54, ry: -0.760 }, // NE inner-courtyard edge (480.20,-756.88)->(474.61,-762.19)
      { wx: 435.87, wz: -753.18, ry: 0.813 },  // SW inner-courtyard edge (440.25,-757.82)->(431.48,-748.55)
    ];
    for (const we of wingEntrances) {
      const lx = we.wx - px;
      const lz = we.wz - pz;
      const weY = getH(we.wx, we.wz) - py;
      const wg = new THREE.Group();
      wg.position.set(lx, weY, lz);
      wg.rotation.y = we.ry;
      addBox(wg, 3.8, 5.4, 1.4, mat.brickRed, 0, 1.1, -0.45, true);
      addBox(wg, 4.0, 1.8, 1.55, mat.limestone, 0, -0.7, -0.45, true);
      for (const side of [-1.25, 1.25]) {
        addBox(wg, 0.34, 3.5, 0.34, mat.crispWhite, side, 1.85, 0.34, true);
      }
      addBox(wg, 3.4, 0.36, 1.25, mat.crispWhite, 0, 3.72, 0.56, true);
      addGableRoof(wg, 3.65, 1.05, 1.32, mat.crispWhite, 0, 3.9, 0.56, true);
      addGableRoof(wg, 3.85, 1.15, 1.42, mat.slateRoof, 0, 3.98, 0.56, true);
      addBox(wg, 1.85, 2.55, 0.22, mat.timber, 0, 1.42, 0.24, false);
      addBox(wg, 0.08, 2.55, 0.26, mat.crispWhite, 0, 1.42, 0.26, false);
      addSemiCircularFanlight(wg, 0.9, 0, 2.75, 0.28, 0, mat.crispWhite, mat.warmWindow, 5);
      addStoop(wg, 0, 0, 0.65, 0, 3.2, mat.limestone, mat.jetBlack);
      dickson.add(wg);
    }

    // Terrain-following main courtyard walk + branching paths meeting the NE & SW wing-end stoops
    addTerrainWalkway(dickson, sinR * 4.8, cosR * 4.8, sinR * 17.5, cosR * 17.5, 4.0, mat.bluestone, mat.limestone);
    for (const we of wingEntrances) {
      const targetX = (we.wx - px) + Math.sin(we.ry) * 2.2;
      const targetZ = (we.wz - pz) + Math.cos(we.ry) * 2.2;
      addTerrainWalkway(dickson, sinR * 11.0, cosR * 11.0, targetX, targetZ, 2.4, mat.bluestone);
    }

    // Courtyard monument sign, benches, planters, foundation shrubs, ornamental trees & bike rack
    addMonumentSign(dickson, 12.2, 16.0, rotY, 'CLARA DICKSON HALL', '#B31B1B', '#FFFFFF', 3.8);
    addPlanter(dickson, 6.2, 1.5, rotY, 1.5, 1.5);
    addPlanter(dickson, 1.2, 6.5, rotY, 1.5, 1.5);
    addShrubCluster(dickson, 8.2, -0.5, 0.95);
    addShrubCluster(dickson, -0.5, 8.4, 0.95);
    addShrubCluster(dickson, 14.5, 6.5, 0.9);
    addShrubCluster(dickson, 6.5, 15.0, 0.9);
    addDeciduousTree(dickson, 16.5, 14.5, 0.9);
    addBench(dickson, 10.5, 6.0, rotY + Math.PI / 2);
    addBench(dickson, 5.8, 11.5, rotY - Math.PI / 2);
    addBikeRackRow(dickson, 14.5, 10.5, rotY, 8);
    addLampPost(dickson, 9.2, getH(px + 9.2, pz + 13.0) - py, 13.0, 4.2);
    addLampPost(dickson, 13.0, getH(px + 13.0, pz + 9.0) - py, 9.0, 4.2);

    group.add(dickson);
    anchors.claraDickson = new THREE.Vector3(px + 6, py + 8, pz + 6);
  }

  // ---------------------------------------------------------------------------
  // 4F. NORTH CAMPUS RESIDENTIAL EXPANSION (2022) — Barbara McClintock Hall,
  //     Hu Shih Hall & Ruth Bader Ginsburg Hall Entrances & Shared Courtyard
  // ---------------------------------------------------------------------------
  function buildNCRECourtyardAndEntrances() {
    const cx = 784.0;
    const cz = -700.0;
    const cy = getH(cx, cz);

    const ncre = new THREE.Group();
    ncre.name = 'NCRECourtyard';
    ncre.position.set(cx, cy, cz);

    // Helper for a crisp 2022 NCRE dark-bronze courtyard entry stoop & cedar-soffit canopy with dusk LED coves
    function addNCREEntry(lx, lz, rotY, label) {
      const ey = getH(cx + lx, cz + lz) - cy;
      const e = new THREE.Group();
      e.position.set(lx, ey, lz);
      e.rotation.y = rotY;
      addBox(e, 7.6, 0.34, 3.2, mat.darkBronze, 0, 3.85, 1.6, true);
      // Instanced warm cedar-slat soffit & recessed linear dusk LED cove strips
      const nSlatCount = 24;
      const nSlats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.06, 2.86), mat.timberWarm, nSlatCount);
      const nDummy = new THREE.Object3D();
      for (let i = 0; i < nSlatCount; i++) {
        const sx = -3.45 + (i / (nSlatCount - 1)) * 6.9;
        nDummy.position.set(sx, 3.65, 1.6);
        nDummy.rotation.set(0, 0, 0);
        nDummy.scale.set(1, 1, 1);
        nDummy.updateMatrix();
        nSlats.setMatrixAt(i, nDummy.matrix);
      }
      nSlats.instanceMatrix.needsUpdate = true;
      e.add(nSlats);
      addBox(e, 6.7, 0.05, 0.14, mat.interiorGlow, 0, 3.62, 0.9, false);
      addBox(e, 6.7, 0.05, 0.14, mat.interiorGlow, 0, 3.62, 2.3, false);
      for (const sx of [-3.4, 3.4]) {
        addCyl(e, 0.11, 0.11, 3.85, 8, mat.darkBronze, sx, 1.9, 3.0, true);
      }
      addBox(e, 3.4, 2.7, 0.22, mat.darkGlass, 0, 1.85, 0.15, false);
      for (const dx of [-0.85, 0, 0.85]) {
        addBox(e, 0.08, 2.75, 0.28, mat.darkBronze, dx, 1.85, 0.19, false);
      }
      const cR = Math.cos(rotY);
      const sR = Math.sin(rotY);
      const minCornerLocalY = Math.min(
        ...[[-3.9, 0], [3.9, 0], [-3.9, 3.0], [3.9, 3.0]].map(
          ([kx, kz]) => getH(cx + lx + kx * cR + kz * sR, cz + lz - kx * sR + kz * cR) - (cy + ey)
        )
      );
      const landBot = Math.min(-0.2, minCornerLocalY - 0.4);
      const landH = 0.5 - landBot;
      addBox(e, 7.8, landH, 3.0, mat.bluestone, 0, 0.5 - landH * 0.5, 1.5, true);
      addStoop(e, 0, 0, 3.0, 0, 4.2, mat.bluestone, mat.steel);
      const sign = makeSignPanel(5.2, 0.62, label, '#2B2B2B', '#FFFFFF', 448, 56, mat.darkBronze);
      sign.position.set(0, 4.35, 3.24);
      e.add(sign);
      ncre.add(e);
    }

    // Helper for low terrain-grounded Llenroc stone seat walls with warm timber bench tops
    function addLlenrocSeatWall(lx, lz, len, rotY) {
      const sy = getH(cx + lx, cz + lz) - cy;
      const sw = new THREE.Group();
      sw.position.set(lx, sy, lz);
      sw.rotation.y = rotY;
      addBox(sw, len, 1.35, 0.74, mat.llenroc, 0, -0.22, 0, true);
      addBox(sw, len + 0.08, 0.1, 0.8, mat.limestone, 0, 0.48, 0, false);
      addBox(sw, len - 0.3, 0.09, 0.56, mat.timberWarm, 0, 0.56, 0, true);
      ncre.add(sw);
    }

    // 1. Barbara McClintock Hall — courtyard entry flush on its N facade
    addNCREEntry(16.0, 61.2, 3.063, 'BARBARA MCCLINTOCK HALL');
    addLlenrocSeatWall(8.8, 51.0, 5.2, 0.08);
    addLlenrocSeatWall(23.2, 51.0, 5.2, -0.08);
    addMonumentSign(ncre, 2.0, 52.0, Math.PI - 0.15, 'BARBARA MCCLINTOCK HALL', '#2B2B2B', '#FFFFFF', 4.4);
    addBikeRackRow(ncre, 24.0, 52.0, 0, 8);
    addParkedBikes(ncre, 24.0, 52.0, 0, 4, 8);
    addPlanter(ncre, 10.5, 56.5, 0, 1.7, 1.7);
    addPlanter(ncre, 21.5, 56.5, 0, 1.7, 1.7);
    addBench(ncre, 8.0, 46.5, 0);
    addBench(ncre, 18.0, 46.5, 0);

    // 2. Hu Shih Hall — courtyard entry flush on its real S courtyard facade (world 764.2, -760.5)
    addNCREEntry(-19.8, -60.5, -0.3457, 'HU SHIH HALL');
    addMonumentSign(ncre, -2.0, -56.0, 0.2, 'HU SHIH HALL', '#2B2B2B', '#FFFFFF', 3.6);
    addBikeRackRow(ncre, 16.0, -56.0, 0, 8);
    addParkedBikes(ncre, 16.0, -56.0, 0, 4, 8);
    addPlanter(ncre, -25.5, -59.9, 0, 1.7, 1.7);
    addPlanter(ncre, -15.8, -56.4, 0, 1.7, 1.7);
    addBench(ncre, 4.0, -50.5, Math.PI);
    addBench(ncre, 14.0, -50.5, Math.PI);

    // 3. Ruth Bader Ginsburg Hall (South & North) — courtyard entries flush on E facades
    addNCREEntry(-35.6, 27.5, Math.PI / 2 - 0.32, 'RUTH BADER GINSBURG HALL');
    addNCREEntry(-19.15, -19.9, Math.PI / 2 - 0.32, 'RUTH BADER GINSBURG HALL');
    addMonumentSign(ncre, -22.0, 6.0, Math.PI / 2, 'RUTH BADER GINSBURG HALL', '#2B2B2B', '#FFFFFF', 4.6);
    addBikeRackRow(ncre, -24.0, 16.5, Math.PI / 2, 8);
    addParkedBikes(ncre, -24.0, 16.5, Math.PI / 2, 4, 8);
    addPlanter(ncre, -27.5, 22.0, 0, 1.6, 1.6);
    addPlanter(ncre, -25.5, 32.0, 0, 1.6, 1.6);
    addBench(ncre, -14.0, 22.0, -Math.PI / 2);
    addBench(ncre, -10.0, -12.0, -Math.PI / 2);

    // Central NCRE bluestone gathering plaza, Llenroc timber seat walls, benches, planters & emissive lamps
    // Paving follows the courtyard's cross slope: each piece is draped on the terrain at its own lift
    const drapeNCRE = (geo, material, px, py, pz) => {
      geo.translate(px, py, pz);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        pos.setY(i, pos.getY(i) + getH(cx + pos.getX(i), cz + pos.getZ(i)) - cy);
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, material);
      mesh.receiveShadow = true;
      ncre.add(mesh);
    };
    drapeNCRE(new THREE.BoxGeometry(14.0, 1.2, 14.0, 14, 1, 14), mat.bluestone, 0, -0.5, 0);
    // Inlaid limestone soldier-course frame (0.018 above the bluestone), corner curb blocks & compass ring
    const ncreJoints = [];
    for (const side of [-1, 1]) {
      drapeNCRE(new THREE.BoxGeometry(14.6, 1.2, 0.7, 14, 1, 1), mat.limestone, 0, -0.482, side * 6.95);
      drapeNCRE(new THREE.BoxGeometry(0.7, 1.2, 13.2, 1, 1, 14), mat.limestone, side * 6.95, -0.482, 0);
      for (let i = -10; i <= 10; i++) {
        ncreJoints.push([i * 0.62, side * 6.95, 0], [side * 6.95, i * 0.62, Math.PI / 2]);
      }
    }
    const ncreJointInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.022, 0.016, 0.68), mat.gorgeStone, ncreJoints.length);
    const ncreDummy = new THREE.Object3D();
    ncreJoints.forEach(([jx, jz, r], i) => {
      ncreDummy.position.set(jx, getH(cx + jx, cz + jz) - cy + 0.118, jz);
      ncreDummy.rotation.y = r;
      ncreDummy.updateMatrix();
      ncreJointInst.setMatrixAt(i, ncreDummy.matrix);
    });
    ncre.add(ncreJointInst);
    const ncreCurbGeo = makeChamferCapGeo(0.86, 0.9, 0.86, 0.07);
    for (const qx of [-6.95, 6.95]) {
      for (const qz of [-6.95, 6.95]) {
        const curb = new THREE.Mesh(ncreCurbGeo, mat.limestone);
        curb.position.set(qx, getH(cx + qx, cz + qz) - cy - 0.16, qz);
        curb.receiveShadow = true;
        ncre.add(curb);
      }
    }
    for (const [r0, r1, ringMat, lift] of [
      [1.72, 2.2, mat.gorgeStone, 0.116], [1.6, 1.72, mat.darkBronze, 0.12], [2.2, 2.3, mat.darkBronze, 0.12],
    ]) {
      drapeNCRE(new THREE.RingGeometry(r0, r1, 40).rotateX(-Math.PI / 2), ringMat, 0, lift, 0);
    }
    for (let i = 0; i < 8; i++) {
      const len = i % 2 ? 0.8 : 1.45;
      const ray = new THREE.BoxGeometry(0.12, 0.03, len).translate(0, 0, len / 2).rotateY((i * Math.PI) / 4);
      drapeNCRE(ray, i % 2 ? mat.limestone : mat.darkBronze, 0, i % 2 ? 0.103 : 0.107, 0);
    }
    addLlenrocSeatWall(-9.6, 9.6, 5.4, Math.PI / 4);
    addLlenrocSeatWall(9.6, 9.6, 5.4, -Math.PI / 4);
    addLlenrocSeatWall(-9.6, -9.6, 5.4, -Math.PI / 4);
    addLlenrocSeatWall(9.6, -9.6, 5.4, Math.PI / 4);
    for (const [bx, bz, br] of [
      [0, -8.2, 0],
      [0, 8.2, Math.PI],
      [-8.2, 0, Math.PI / 2],
      [8.2, 0, -Math.PI / 2],
    ]) {
      addBench(ncre, bx, bz, br);
    }
    const ncreCorners = [[-7.2, -7.2], [7.2, -7.2], [-7.2, 7.2], [7.2, 7.2]];
    const ncreTops = [];
    for (const [lx, lz] of ncreCorners) {
      const ly = getH(cx + lx, cz + lz) - cy;
      addLampPost(ncre, lx, ly, lz, 4.2);
      ncreTops.push([lx, ly + 4.1, lz]);
    }

    // Festoon poles toward McClintock, Hu Shih & RBG plazas + X-cross & perimeter catenary lights
    const ncreSpokes = [
      { px: 2.0, pz: 18.0, from: ncreTops[3] },
      { px: -2.0, pz: -18.0, from: ncreTops[0] },
      { px: -17.0, pz: 2.0, from: ncreTops[2] },
    ];
    const ncreSpans = [
      { a: ncreTops[0], b: ncreTops[1], sag: 0.65, bulbs: 8 },
      { a: ncreTops[1], b: ncreTops[3], sag: 0.65, bulbs: 8 },
      { a: ncreTops[3], b: ncreTops[2], sag: 0.65, bulbs: 8 },
      { a: ncreTops[2], b: ncreTops[0], sag: 0.65, bulbs: 8 },
      { a: ncreTops[0], b: ncreTops[3], sag: 0.88, bulbs: 8 },
      { a: ncreTops[1], b: ncreTops[2], sag: 0.88, bulbs: 8 },
    ];
    for (const sp of ncreSpokes) {
      const sy = getH(cx + sp.px, cz + sp.pz) - cy;
      addCyl(ncre, 0.06, 0.075, 4.6, 7, mat.darkBronze, sp.px, sy + 1.9, sp.pz, true);
      ncreSpans.push({ a: sp.from, b: [sp.px, sy + 4.05, sp.pz], sag: 0.72, bulbs: 8 });
    }
    addFestoonSpans(ncre, ncreSpans, festoonBulbMatrices);

    // Two grounded NCRE courtyard lawn picnic-table social clusters
    addPicnicTable(ncre, -11.8, -14.2, 0.25);
    addPicnicTable(ncre, -15.2, -10.8, -0.18);
    addPicnicTable(ncre, 12.2, 13.8, -0.22);
    addPicnicTable(ncre, 15.6, 10.4, 0.3);

    // Terrain-grounded warm cedar-slat acoustic pergola/trellis lounge pocket in NCRE/McClintock courtyard
    const npX = 14.5;
    const npZ = -12.5;
    const npY = getH(cx + npX, cz + npZ) - cy;
    const npGrp = new THREE.Group();
    npGrp.position.set(npX, npY, npZ);
    npGrp.rotation.y = -0.22;
    const npCos = Math.cos(-0.22);
    const npSin = Math.sin(-0.22);
    addBox(npGrp, 6.4, 1.4, 4.8, mat.bluestone, 0, -0.62, 0, true);
    addBox(npGrp, 6.65, 0.14, 5.05, mat.limestone, 0, 0.1, 0, false);
    for (const [px, pz] of [[-2.85, -2.05], [2.85, -2.05], [-2.85, 2.05], [2.85, 2.05]]) {
      const wx = cx + npX + px * npCos + pz * npSin;
      const wz = cz + npZ - px * npSin + pz * npCos;
      const postBot = Math.min(getH(wx, wz) - (cy + npY) - 0.65, -0.65);
      const postTop = 3.25;
      const postH = postTop - postBot;
      addBox(npGrp, 0.18, postH, 0.18, mat.darkBronze, px, postBot + postH / 2, pz, true);
    }
    addBox(npGrp, 6.2, 0.2, 0.2, mat.darkBronze, 0, 3.22, -2.05, true);
    addBox(npGrp, 6.2, 0.2, 0.2, mat.darkBronze, 0, 3.22, 2.05, true);
    addBox(npGrp, 0.2, 0.2, 4.3, mat.darkBronze, -2.85, 3.22, 0, true);
    addBox(npGrp, 0.2, 0.2, 4.3, mat.darkBronze, 2.85, 3.22, 0, true);
    const npRafterCount = 16;
    const npRafters = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.18, 4.65), mat.timberWarm, npRafterCount);
    npRafters.castShadow = true;
    const npDummy = new THREE.Object3D();
    for (let ri = 0; ri < npRafterCount; ri++) {
      const rx = -2.75 + (ri / (npRafterCount - 1)) * 5.5;
      npDummy.position.set(rx, 3.36, 0);
      npDummy.rotation.set(0, 0, 0);
      npDummy.scale.set(1, 1, 1);
      npDummy.updateMatrix();
      npRafters.setMatrixAt(ri, npDummy.matrix);
    }
    npRafters.instanceMatrix.needsUpdate = true;
    npGrp.add(npRafters);
    for (const bz of [-1.25, 1.25]) {
      addBox(npGrp, 3.6, 0.1, 0.62, mat.timberWarm, 0, 0.56, bz, true);
      addBox(npGrp, 0.12, 0.42, 0.52, mat.darkBronze, -1.4, 0.34, bz, false);
      addBox(npGrp, 0.12, 0.42, 0.52, mat.darkBronze, 1.4, 0.34, bz, false);
    }
    ncre.add(npGrp);

    group.add(ncre);
    anchors.ncreCourtyard = new THREE.Vector3(cx, cy + 8, cz);
  }

  // ---------------------------------------------------------------------------
  // 5A. THURSTON AVENUE BRIDGE (x = 195, z = -425 — Spanning Fall Creek Gorge)
  // ---------------------------------------------------------------------------
  function buildThurstonBridge() {
    const x = 195;
    const z = -425;
    const span = 56;
    const halfSpan = span / 2;

    const yN = getH(x, z - halfSpan);
    const yS = getH(x, z + halfSpan);
    const yMid = getH(x, z);
    const deckY = Math.max(yN, yS, yMid + 11);
    const gorgeFloorY = Math.min(yN, yS, yMid) - 6;
    const pierH = Math.max(10, deckY - gorgeFloorY);

    const bridge = new THREE.Group();
    bridge.name = 'ThurstonAveBridge';
    bridge.position.set(x, deckY, z);

    // Massive concrete gorge abutments sunk deep into both rims
    addBox(bridge, 13.2, pierH, 8.0, mat.concrete, 0, -pierH / 2, -halfSpan + 2.5, true);
    addBox(bridge, 13.2, pierH, 8.0, mat.concrete, 0, -pierH / 2, halfSpan - 2.5, true);

    // Roadway deck + clean non-overlapping asphalt/curbs/sidewalks + crisp white lane dashes
    addBox(bridge, 12.2, 1.1, span, mat.concrete, 0, -0.55, 0, true);
    addBox(bridge, 8.0, 0.12, span + 0.4, mat.asphalt, 0, 0.06, 0, false);
    for (let dz = -halfSpan + 4; dz <= halfSpan - 4; dz += 6) {
      addBox(bridge, 0.22, 0.04, 2.6, mat.crispWhite, 0, 0.14, dz, false);
    }
    // Carnelian Red accent curb strips (x = ±4.08, width 0.16) & raised limestone sidewalks (x = ±5.14, width 1.96)
    for (const sign of [-1, 1]) {
      addBox(bridge, 0.16, 0.24, span, mat.carnelian, sign * 4.08, 0.12, 0, false);
      addBox(bridge, 1.96, 0.28, span, mat.limestone, sign * 5.14, 0.14, 0, true);
    }

    // 4 induction-bent tubular weathered-steel arch ribs, vertical spandrel columns, floorbeams & X-bracing
    const archSpan = span - 10;
    const archRise = Math.min(11.5, Math.max(6.5, deckY - yMid - 1.5));
    const ribXs = [-5.55, -2.15, 2.15, 5.55];
    const samples = 24;
    const archYAt = (t) => -1.1 - archRise * Math.pow(2 * t - 1, 2);
    const archZAt = (t) => -archSpan / 2 + t * archSpan;

    const addStrut3D = (pA, pB, thickness, material) => {
      const dir = new THREE.Vector3().subVectors(pB, pA);
      const len = dir.length();
      if (len < 0.01) return;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(thickness, len, thickness), material);
      mesh.position.copy(pA).add(pB).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      bridge.add(mesh);
    };

    for (const rx of ribXs) {
      const archPts = [];
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        archPts.push(new THREE.Vector3(rx, archYAt(t), archZAt(t)));
      }
      const archCurve = new THREE.CatmullRomCurve3(archPts);
      const archGeo = new THREE.TubeGeometry(archCurve, 28, 0.52, 10, false);
      const archMesh = new THREE.Mesh(archGeo, mat.weatherSteel);
      archMesh.castShadow = true;
      archMesh.receiveShadow = true;
      bridge.add(archMesh);

      // Vertical tubular steel spandrel columns from arch rib up to deck
      for (let i = 2; i <= samples - 2; i += 2) {
        const pt = archPts[i];
        const colH = Math.max(0.4, -0.75 - pt.y);
        addCyl(bridge, 0.2, 0.2, colH, 8, mat.weatherSteel, rx, pt.y + colH / 2, pt.z, true);
      }
    }

    // Transverse deck floorbeams at each spandrel station
    for (let i = 2; i <= samples - 2; i += 2) {
      const pz = archZAt(i / samples);
      addBox(bridge, 11.8, 0.28, 0.28, mat.weatherSteel, 0, -1.16, pz, false);
    }

    // Horizontal steel tie-struts & diagonal X-bracing wind struts between adjacent ribs
    for (let i = 4; i <= 20; i += 4) {
      const t = i / samples;
      const pz = archZAt(t);
      const py = archYAt(t);
      addBox(bridge, 11.1, 0.3, 0.3, mat.weatherSteel, 0, py, pz, false);
      if (i <= 16) {
        const tNext = (i + 4) / samples;
        const pzN = archZAt(tNext);
        const pyN = archYAt(tNext);
        for (let r = 0; r < ribXs.length - 1; r++) {
          const rA = ribXs[r];
          const rB = ribXs[r + 1];
          addStrut3D(new THREE.Vector3(rA, py, pz), new THREE.Vector3(rB, pyN, pzN), 0.16, mat.weatherSteel);
          addStrut3D(new THREE.Vector3(rB, py, pz), new THREE.Vector3(rA, pyN, pzN), 0.16, mat.weatherSteel);
        }
      }
    }

    // 8 stepped concrete arch-thrust skewback bearing pedestals at the springings of all 4 arch ribs
    const springY = archYAt(0);
    for (const rx of ribXs) {
      for (const endSign of [-1, 1]) {
        const sz = endSign * (archSpan / 2);
        addBox(bridge, 1.55, 2.2, 2.3, mat.concrete, rx, springY - 0.85, sz + endSign * 0.55, true);
        addBox(bridge, 1.28, 1.05, 1.55, mat.concrete, rx, springY + 0.15, sz + endSign * 0.25, true);
        addBox(bridge, 1.02, 0.34, 1.05, mat.charcoal, rx, springY + 0.24, sz - endSign * 0.05, false);
      }
    }

    // Two mid-span cantilevered pedestrian gorge overlook bump-outs (x = ±6.8, z = 0, 6m long)
    for (const sign of [-1, 1]) {
      const ovX = sign * 6.84;
      addBox(bridge, 1.44, 0.28, 6.0, mat.limestone, ovX, 0.14, 0, true);
      addBox(bridge, 1.48, 0.14, 6.12, mat.concrete, ovX, -0.07, 0, false);
      // Angled dark-steel cantilevered support brackets
      for (const bz of [-2.4, 0, 2.4]) {
        addStrut3D(
          new THREE.Vector3(sign * 5.65, -1.65, bz),
          new THREE.Vector3(sign * 7.45, -0.05, bz),
          0.18,
          mat.jetBlack
        );
      }
      // Tall 2.25m ornamental gorge safety railing wrapping the 3 outer edges of each overlook
      const outerX = sign * 7.48;
      for (const [ry, thick] of [[2.25, 0.14], [1.65, 0.11], [1.05, 0.11], [0.45, 0.1]]) {
        addBox(bridge, thick, thick, 6.08, mat.jetBlack, outerX, ry, 0, false);
        addBox(bridge, 1.56, thick, thick, mat.jetBlack, sign * 6.72, ry, -3.0, false);
        addBox(bridge, 1.56, thick, thick, mat.jetBlack, sign * 6.72, ry, 3.0, false);
      }
      // Flush brushed-steel interpretive gorge plaque mounted inside each mid-span overlook
      const ovLabel = sign < 0
        ? 'FALL CREEK GORGE · SUSPENSION BRIDGE VIEW'
        : 'FALL CREEK GORGE · TRIPHAMMER FALLS VIEW';
      const ovPlaque = makeSignPanel(1.68, 0.44, ovLabel, '#262b30', '#f4f6f8', 448, 96, mat.steel);
      ovPlaque.position.set(sign * 7.36, 1.28, 0);
      ovPlaque.rotation.y = -sign * Math.PI / 2;
      bridge.add(ovPlaque);
    }

    // Llenroc stone & limestone gateway approach piers at north & south bridge ends
    for (const pz of [-halfSpan + 1.2, halfSpan - 1.2]) {
      for (const px of [-6.25, 6.25]) {
        addBox(bridge, 1.35, 3.0, 1.35, mat.llenroc, px, 1.2, pz, true);
        addBox(bridge, 1.6, 0.3, 1.6, mat.limestone, px, 2.8, pz, true);
        addCyl(bridge, 0.2, 0.26, 0.55, 8, mat.lampGlobe, px, 3.22, pz, false);
        addBox(bridge, 0.52, 0.1, 0.52, mat.jetBlack, px, 3.55, pz, false);
      }
    }
    // Flush-mounted pier plaque on south-east gateway pier face (zero protrusion into sidewalk/gorge)
    const bridgeSign = makeSignPanel(1.18, 0.36, 'THURSTON AVE BRIDGE', '#2B2B2B', '#FFFFFF', 384, 96, mat.limestone);
    bridgeSign.position.set(6.25, 1.65, halfSpan - 0.50);
    bridge.add(bridgeSign);

    // Tall 2.25m Cornell gorge-bridge ornamental black steel safety fencing (split around mid-span overlooks) & 6 period lamp posts
    const picketPositions = [];
    for (const sign of [-1, 1]) {
      const sx = sign * 5.95;
      // North & south railing runs leaving z = -3..+3 open into the mid-span overlooks
      const runLen = halfSpan - 1.5 - 3.0;
      const runCenter = 3.0 + runLen / 2;
      for (const rzSign of [-1, 1]) {
        const cz = rzSign * runCenter;
        addBox(bridge, 0.14, 0.14, runLen, mat.jetBlack, sx, 2.25, cz, false);
        addBox(bridge, 0.11, 0.11, runLen, mat.jetBlack, sx, 1.65, cz, false);
        addBox(bridge, 0.11, 0.11, runLen, mat.jetBlack, sx, 1.05, cz, false);
        addBox(bridge, 0.1, 0.1, runLen, mat.jetBlack, sx, 0.45, cz, false);
      }
      for (let dz = -halfSpan + 2.2; dz <= halfSpan - 2.2; dz += 1.6) {
        if (Math.abs(dz) < 2.95) continue;
        picketPositions.push([sx, 1.19, dz]);
      }
      // Overlook bump-out perimeter pickets
      for (let dz = -3.0; dz <= 3.01; dz += 1.2) {
        picketPositions.push([sign * 7.48, 1.19, dz]);
      }
      for (const rz of [-3.0, 3.0]) {
        picketPositions.push([sign * 6.72, 1.19, rz]);
      }
      for (const lz of [-16, 0, 16]) {
        addLampPost(bridge, lz === 0 ? sign * 7.35 : sx, 0.28, lz, 4.2);
      }
    }
    const picketInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.07, 2.12, 0.07),
      mat.jetBlack,
      picketPositions.length
    );
    const pMat4 = new THREE.Matrix4();
    for (let i = 0; i < picketPositions.length; i++) {
      const [px, py, pz] = picketPositions[i];
      pMat4.makeTranslation(px, py, pz);
      picketInst.setMatrixAt(i, pMat4);
    }
    picketInst.instanceMatrix.needsUpdate = true;
    bridge.add(picketInst);

    // Grounded north abutment viaduct pier & gently-graded south approach transition (zero >15-deg cliff-ramps)
    for (const dir of [-1, 1]) {
      const apronLen = 4.6;
      const zFar = z + dir * (halfSpan + apronLen);
      const yFar = getH(x, zFar);
      const rawDelta = yFar - deckY;
      const apronCenterZ = dir * (halfSpan + apronLen / 2 - 0.1);

      if (dir < 0 && rawDelta < -1.2) {
        // North rim drops sharply into gorge slope: build grounded stepped concrete/Llenroc viaduct pier sunk to gorgeFloorY - 2m
        const gentleDrop = -0.36; // ~4.5-degree smooth viaduct grade
        const rx = -dir * Math.atan2(gentleDrop, apronLen);
        const apron = addBox(bridge, 12.2, 0.85, apronLen + 0.3, mat.concrete, 0, gentleDrop / 2 - 0.38, apronCenterZ, true);
        apron.rotation.x = rx;
        const apronRoad = addBox(bridge, 8.0, 0.12, apronLen + 0.2, mat.asphalt, 0, gentleDrop / 2 + 0.06, apronCenterZ, false);
        apronRoad.rotation.x = rx;
        for (const sign of [-1, 1]) {
          const sw = addBox(bridge, 1.96, 0.28, apronLen + 0.2, mat.limestone, sign * 5.14, gentleDrop / 2 + 0.12, apronCenterZ, true);
          sw.rotation.x = rx;
        }
        // Massive stepped concrete & Llenroc north viaduct pier sunk 2m below gorgeFloorY
        const pierBotLocal = Math.min(gorgeFloorY, yFar) - deckY - 2.0;
        const vPierH = Math.max(8.0, -0.55 - pierBotLocal);
        addBox(bridge, 12.6, vPierH, apronLen + 0.6, mat.concrete, 0, pierBotLocal + vPierH / 2, apronCenterZ, true);
        addBox(bridge, 13.6, vPierH * 0.45, apronLen + 1.4, mat.gorgeStone, 0, pierBotLocal + vPierH * 0.225, apronCenterZ, false);
        // Graded Llenroc stone wingwalls & limestone caps integrated solidly into the viaduct pier
        const wingBotLocal = Math.min(yFar, gorgeFloorY) - deckY - 2.0;
        const wingTopLocal = gentleDrop / 2 + 1.38;
        const wingH = Math.max(3.2, wingTopLocal - wingBotLocal);
        for (const sign of [-1, 1]) {
          addBox(bridge, 0.95, wingH, apronLen + 0.3, mat.llenroc, sign * 6.25, wingBotLocal + wingH / 2, apronCenterZ, true);
          const wingCap = addBox(bridge, 1.12, 0.2, apronLen + 0.4, mat.limestone, sign * 6.25, wingTopLocal + 0.1, apronCenterZ, false);
          wingCap.rotation.x = rx;
          // Continue top safety rail along the north viaduct apron edge
          const vRail = addBox(bridge, 0.12, 0.12, apronLen, mat.jetBlack, sign * 6.25, wingTopLocal + 0.85, apronCenterZ, false);
          vRail.rotation.x = rx;
          for (const rzOff of [-1.4, 0, 1.4]) {
            addBox(bridge, 0.08, 0.72, 0.08, mat.jetBlack, sign * 6.25, wingTopLocal + 0.48, apronCenterZ + rzOff, false);
          }
        }
      } else {
        // South bank rises above deckY: clamp pitch cleanly <= 13 degrees so roadway rises smoothly onto terrain
        const maxDelta = apronLen * 0.23; // ~13 degrees max
        const deltaY = Math.max(-maxDelta, Math.min(maxDelta, rawDelta));
        const rx = -dir * Math.atan2(deltaY, apronLen);
        const apron = addBox(bridge, 12.2, 0.65, apronLen + 0.3, mat.concrete, 0, deltaY / 2 - 0.28, apronCenterZ, true);
        apron.rotation.x = rx;
        const apronRoad = addBox(bridge, 8.0, 0.12, apronLen + 0.2, mat.asphalt, 0, deltaY / 2 + 0.06, apronCenterZ, false);
        apronRoad.rotation.x = rx;
        for (const sign of [-1, 1]) {
          const sw = addBox(bridge, 1.96, 0.28, apronLen + 0.2, mat.limestone, sign * 5.14, deltaY / 2 + 0.12, apronCenterZ, true);
          sw.rotation.x = rx;
        }
        // Deep concrete under-apron foundation skirt grounded well below terrain & deck
        const skirtBot = Math.min(0, deltaY, yFar - deckY) - 3.5;
        const skirtTop = Math.min(0, deltaY) - 0.25;
        const skirtH = Math.max(3.0, skirtTop - skirtBot);
        addBox(bridge, 12.0, skirtH, apronLen, mat.concrete, 0, skirtBot + skirtH / 2, apronCenterZ, false);
        // Flanking Llenroc stone wingwalls rising with the south approach & grounded deep below deck
        for (const sign of [-1, 1]) {
          const wingH = 2.6 + Math.max(0, deltaY);
          const wing = addBox(bridge, 0.9, wingH, apronLen + 0.2, mat.llenroc, sign * 6.25, deltaY / 2 + 0.15, apronCenterZ, true);
          wing.rotation.x = rx * 0.7;
          const wingCap = addBox(bridge, 1.08, 0.2, apronLen + 0.3, mat.limestone, sign * 6.25, deltaY / 2 + wingH / 2 + 0.22, apronCenterZ, false);
          wingCap.rotation.x = rx * 0.7;
        }
      }
    }

    group.add(bridge);
    anchors.thurstonBridge = new THREE.Vector3(x, deckY + 2.5, z);
    return { yMid, deckY };
  }

  // ---------------------------------------------------------------------------
  // 5B. CORNELL SUSPENSION BRIDGE (x = -25, z = -435 — Iconic Pedestrian Span)
  // ---------------------------------------------------------------------------
  function buildSuspensionBridge() {
    const x = -25;
    const z = -435;
    const span = 46;
    const halfSpan = span / 2;
    const towerZ = 15.5;
    const towerH = 11.2;

    const yN = getH(x, z - halfSpan);
    const yS = getH(x, z + halfSpan);
    const yMid = getH(x, z);
    const deckY = Math.max(yN, yS, yMid + 12);
    const gorgeFloorY = Math.min(yN, yS, yMid) - 6;
    const pierH = Math.max(10, deckY - gorgeFloorY);

    const bridge = new THREE.Group();
    bridge.name = 'CornellSuspensionBridge';
    bridge.position.set(x, deckY, z);

    // Stone anchorage piers at both gorge rims with weathered limestone coping capstones
    addBox(bridge, 5.6, pierH, 5.2, mat.gorgeStone, 0, -pierH / 2, -halfSpan, true);
    addBox(bridge, 5.6, pierH, 5.2, mat.gorgeStone, 0, -pierH / 2, halfSpan, true);
    addBox(bridge, 5.9, 0.36, 5.5, mat.limestone, 0, 0.06, -halfSpan, true);
    addBox(bridge, 5.9, 0.36, 5.5, mat.limestone, 0, 0.06, halfSpan, true);

    // Wooden pedestrian deck with world-metric plank UVs + dark-oak wheel-guard curbs & instanced plank-seam cleats
    const deckGeo = scaleBoxUV(new THREE.BoxGeometry(3.2, 0.24, span), 3.2, 0.24, span, 2.2, mat.timber);
    const deckMesh = new THREE.Mesh(deckGeo, mat.timber);
    deckMesh.castShadow = true;
    deckMesh.receiveShadow = true;
    bridge.add(deckMesh);
    for (const sx of [-1.46, 1.46]) {
      addBox(bridge, 0.16, 0.12, span, mat.timberDark, sx, 0.17, 0, true);
    }
    const cleatZs = [];
    for (let cz = -halfSpan + 0.4; cz <= halfSpan - 0.4; cz += 0.65) cleatZs.push(cz);
    const cleatInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(2.74, 0.014, 0.04),
      mat.timberDark,
      cleatZs.length
    );
    const cleatDummy = new THREE.Object3D();
    for (let ci = 0; ci < cleatZs.length; ci++) {
      cleatDummy.position.set(0, 0.125, cleatZs[ci]);
      cleatDummy.rotation.set(0, 0, 0);
      cleatDummy.updateMatrix();
      cleatInst.setMatrixAt(ci, cleatDummy.matrix);
    }
    cleatInst.instanceMatrix.needsUpdate = true;
    bridge.add(cleatInst);
    for (const sx of [-1.62, 1.62]) {
      addBox(bridge, 0.22, 0.42, span, mat.charcoal, sx, -0.15, 0, true);
      // 4 horizontal tensioned safety cables/rails (y = 0.35, 0.72, 1.05, 1.32)
      addBox(bridge, 0.1, 0.1, span, mat.jetBlack, sx, 1.32, 0, false);
      addBox(bridge, 0.045, 0.045, span, mat.steel, sx, 1.05, 0, false);
      addBox(bridge, 0.055, 0.055, span, mat.steel, sx, 0.72, 0, false);
      addBox(bridge, 0.045, 0.045, span, mat.steel, sx, 0.35, 0, false);
      for (let dz = -halfSpan + 1; dz <= halfSpan - 1; dz += 2.6) {
        addBox(bridge, 0.08, 1.32, 0.08, mat.jetBlack, sx, 0.66, dz, false);
      }
    }

    // 6 pairs of compact period bridge deck lanterns mounted cleanly on railing posts (0 PointLights)
    const deckBracketGeo = new THREE.CylinderGeometry(0.05, 0.07, 0.14, 6);
    const deckBulbGeo = new THREE.SphereGeometry(0.11, 8, 6);
    const deckCapGeo = new THREE.ConeGeometry(0.14, 0.12, 6);
    for (const dz of [-19.5, -11.7, -3.9, 3.9, 11.7, 19.5]) {
      for (const sx of [-1.62, 1.62]) {
        const bracket = new THREE.Mesh(deckBracketGeo, mat.jetBlack);
        bracket.position.set(sx, 1.42, dz);
        bridge.add(bracket);
        const bulb = new THREE.Mesh(deckBulbGeo, mat.lampGlobe);
        bulb.position.set(sx, 1.56, dz);
        bridge.add(bulb);
        const lCap = new THREE.Mesh(deckCapGeo, mat.jetBlack);
        lCap.position.set(sx, 1.70, dz);
        bridge.add(lCap);
        const deckSprite = new THREE.Sprite(bridgeLanternSpriteMat);
        deckSprite.position.set(sx, 1.56, dz);
        deckSprite.scale.set(1.25, 1.25, 1);
        bridge.add(deckSprite);
      }
    }

    // Under-deck steel Warren stiffening truss along both deck edges (x = ±1.68) with instanced diagonals
    const trussTopY = -0.18;
    const trussBotY = -1.28;
    const bayLen = 2.3;
    const bayCount = Math.floor(span / bayLen);
    const diagLen = Math.hypot(bayLen, trussTopY - trussBotY);
    const diagMatrices = [];
    const dDummy = new THREE.Object3D();
    for (const sx of [-1.68, 1.68]) {
      addBox(bridge, 0.16, 0.18, span, mat.charcoal, sx, trussTopY, 0, false);
      addBox(bridge, 0.16, 0.18, span, mat.charcoal, sx, trussBotY, 0, false);
      for (let i = 0; i < bayCount; i++) {
        const z0 = -halfSpan + i * bayLen;
        const z1 = z0 + bayLen;
        const up = i % 2 === 0;
        const y0 = up ? trussBotY : trussTopY;
        const y1 = up ? trussTopY : trussBotY;
        dDummy.position.set(sx, (y0 + y1) / 2, (z0 + z1) / 2);
        dDummy.rotation.set(Math.atan2(z1 - z0, y1 - y0), 0, 0);
        dDummy.updateMatrix();
        diagMatrices.push(dDummy.matrix.clone());
      }
    }
    // Transverse under-deck floor struts connecting the two Warren trusses
    for (let pz = -halfSpan + 2.3; pz <= halfSpan - 2.3; pz += 4.6) {
      addBox(bridge, 3.36, 0.14, 0.14, mat.charcoal, 0, trussBotY, pz, false);
    }
    const trussDiagInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.11, diagLen, 0.11),
      mat.jetBlack,
      diagMatrices.length
    );
    diagMatrices.forEach((m, idx) => trussDiagInst.setMatrixAt(idx, m));
    trussDiagInst.instanceMatrix.needsUpdate = true;
    bridge.add(trussDiagInst);

    // Twin iconic steel H-frame towers with riveted base pedestals & 3 vertical tiers of lattice X-bracing
    for (const tz of [-towerZ, towerZ]) {
      // Deep concrete & Llenroc footing sunk all the way to gorgeFloorY - 2m (zero floating)
      const towerDEM = getH(x, z + tz);
      const footingBotY = Math.min(gorgeFloorY, towerDEM) - deckY - 2.0;
      const footingH = Math.max(4.0, -0.2 - footingBotY);
      addBox(bridge, 4.8, footingH, 2.4, mat.concrete, 0, footingBotY + footingH / 2, tz, true);
      addBox(bridge, 5.2, 1.15, 2.8, mat.gorgeStone, 0, -0.8, tz, true);
      for (const sx of [-1.85, 1.85]) {
        // Riveted base pedestal
        addBox(bridge, 0.96, 0.55, 0.96, mat.charcoal, sx, 0.05, tz, true);
        addBox(bridge, 0.72, 0.35, 0.72, mat.jetBlack, sx, 0.45, tz, false);
        addBox(bridge, 0.46, towerH, 0.46, mat.charcoal, sx, towerH / 2 - 0.3, tz, true);
        // Saddle cap at top of tower leg
        addBox(bridge, 0.68, 0.35, 0.75, mat.carnelian, sx, towerH - 0.2, tz, true);
      }
      // 4 horizontal portal cross-beams creating 3 vertical lattice tiers above pedestrian clearance
      const tierYs = [3.4, 5.7, 8.0, towerH - 0.9];
      for (const ty of tierYs) {
        addBox(bridge, 4.1, 0.34, 0.34, mat.charcoal, 0, ty, tz, true);
        // Riveted steel gusset plates & diagonal corner brackets at portal cross-beam joints
        for (const gx of [-1.56, 1.56]) {
          const gSign = Math.sign(gx);
          addBox(bridge, 0.38, 0.38, 0.48, mat.jetBlack, gx, ty - 0.14, tz, false);
          const brk = addBox(bridge, 0.48, 0.11, 0.20, mat.charcoal, gx - gSign * 0.16, ty - 0.36, tz, false);
          brk.rotation.z = gSign * 0.78;
        }
      }
      // 3 vertical tiers of diagonal lattice X-bracing
      for (let tIdx = 0; tIdx < tierYs.length - 1; tIdx++) {
        const yBot = tierYs[tIdx];
        const yTop = tierYs[tIdx + 1];
        const dy = yTop - yBot;
        const dx = 3.7;
        const bLen = Math.hypot(dx, dy);
        const ang = Math.atan2(dy, dx);
        for (const dir of [-1, 1]) {
          const brace = addBox(bridge, bLen, 0.14, 0.14, mat.jetBlack, 0, (yBot + yTop) / 2, tz, false);
          brace.rotation.z = dir * ang;
        }
      }
      // Crisp white & carnelian Cornell bridge crest + warm uplight accent strip beneath it
      addBox(bridge, 1.4, 0.65, 0.44, mat.crispWhite, 0, towerH - 0.9, tz, false);
      addBox(bridge, 1.0, 0.35, 0.48, mat.carnelian, 0, towerH - 0.9, tz, false);
      addBox(bridge, 1.28, 0.06, 0.50, bridgeCrestAccentMat, 0, towerH - 1.32, tz, false);
      // Warm bronze pendant portal lantern centered beneath lowest H-frame cross-beam (>2.8m headroom)
      addCyl(bridge, 0.03, 0.03, 0.14, 6, mat.jetBlack, 0, 3.18, tz, false);
      const portalCap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.14, 6), mat.jetBlack);
      portalCap.position.set(0, 3.14, tz);
      bridge.add(portalCap);
      const portalBulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), mat.lampGlobe);
      portalBulb.position.set(0, 3.05, tz);
      bridge.add(portalBulb);
      const portalSprite = new THREE.Sprite(bridgeLanternSpriteMat);
      portalSprite.position.set(0, 3.05, tz);
      portalSprite.scale.set(2.1, 2.1, 1);
      bridge.add(portalSprite);
    }

    // Sweeping catenary suspension cables anchored into sloped cable anchorage blocks at z = ±(halfSpan + 2.4)
    const cableSag = 7.4;
    const saddleY = towerH - 0.15;
    const anchorZ = halfSpan + 2.4;
    const anchorTopNorth = Math.max(0.55, getH(x, z - anchorZ) - deckY + 0.45);
    const anchorTopSouth = Math.max(0.55, getH(x, z + anchorZ) - deckY + 0.45);
    const catenaryY = (pz) => {
      if (Math.abs(pz) <= towerZ) {
        const u = pz / towerZ;
        return saddleY - cableSag * (1 - u * u);
      }
      const u = (Math.abs(pz) - towerZ) / (anchorZ - towerZ);
      const endY = pz < 0 ? anchorTopNorth : anchorTopSouth;
      return saddleY * (1 - u) + endY * u;
    };

    const clampMatrices = [];
    const cDummy = new THREE.Object3D();
    for (const sx of [-1.85, 1.85]) {
      const pts = [];
      const samples = 28;
      for (let i = 0; i <= samples; i++) {
        const pz = -anchorZ + (i / samples) * (anchorZ * 2);
        pts.push(new THREE.Vector3(sx, catenaryY(pz), pz));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const cableGeo = new THREE.TubeGeometry(curve, 40, 0.11, 7, false);
      const cableMesh = new THREE.Mesh(cableGeo, mat.steel);
      cableMesh.castShadow = true;
      bridge.add(cableMesh);

      // Vertical suspender rods from main cable to deck + steel cable clamp collars
      for (let pz = -towerZ + 2.5; pz <= towerZ - 2.5; pz += 2.5) {
        const cy = catenaryY(pz);
        const rodH = Math.max(0.4, cy - 0.1);
        addCyl(bridge, 0.035, 0.035, rodH, 6, mat.steel, sx, 0.1 + rodH / 2, pz, false);
        cDummy.position.set(sx, cy, pz);
        cDummy.rotation.set(0, 0, 0);
        cDummy.updateMatrix();
        clampMatrices.push(cDummy.matrix.clone());
      }
    }
    const clampInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.24, 0.26, 0.3),
      mat.jetBlack,
      clampMatrices.length
    );
    clampMatrices.forEach((m, idx) => clampInst.setMatrixAt(idx, m));
    clampInst.instanceMatrix.needsUpdate = true;
    bridge.add(clampInst);

    // Heavy sloped Llenroc/concrete cable anchorage blocks, 4 gateway lanterns (0 PointLights) & grounded approaches
    let southPierBaseTop = 0;
    for (const dir of [-1, 1]) {
      const az = dir * anchorZ;
      const anchorDEM = getH(x, z + az);
      const anchorBotY = Math.min(anchorDEM - deckY - 3.0, -3.5);
      const anchorTopY = dir < 0 ? anchorTopNorth : anchorTopSouth;
      const anchorH = Math.max(4.4, anchorTopY - anchorBotY);
      // Heavy anchorage block dynamically sunk >=3m below local DEM (zero floating at -45.14m north rim)
      addBox(bridge, 5.4, anchorH, 3.0, mat.llenroc, 0, anchorBotY + anchorH / 2, az, true);
      const slopeCap = addBox(bridge, 5.6, 0.35, 3.2, mat.concrete, 0, anchorTopY + 0.02, az, true);
      slopeCap.rotation.x = dir * 0.22;
      // Dark-steel cable splay housings
      for (const sx of [-1.85, 1.85]) {
        const splay = addBox(bridge, 0.62, 0.72, 1.05, mat.jetBlack, sx, anchorTopY + 0.14, dir * (anchorZ - 0.5), true);
        splay.rotation.x = dir * 0.42;
      }

      // 4 dusk-responsive Cornell period gateway lanterns dynamically elevated above local DEM (0 PointLights)
      const lz = dir * (halfSpan + 0.6);
      for (const px of [-2.1, 2.1]) {
        const pierDEM = getH(x + px, z + lz);
        const pBaseTop = Math.max(0.0, pierDEM - deckY + 0.18);
        if (dir > 0 && px > 0) southPierBaseTop = pBaseTop;
        const pBot = Math.min(-1.0, pierDEM - deckY - 2.6);
        const pShaftTop = pBaseTop + 1.45;
        const pShaftH = Math.max(2.4, pShaftTop - pBot);
        addBox(bridge, 0.78, pShaftH, 0.78, mat.llenroc, px, pBot + pShaftH / 2, lz, true);
        addBox(bridge, 0.94, 0.18, 0.94, mat.limestone, px, pShaftTop + 0.09, lz, true);
        addCyl(bridge, 0.16, 0.2, 0.14, 8, mat.jetBlack, px, pShaftTop + 0.24, lz, false);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat.lampGlobe);
        globe.position.set(px, pShaftTop + 0.48, lz);
        bridge.add(globe);
        const pierSprite = new THREE.Sprite(bridgeLanternSpriteMat);
        pierSprite.position.set(px, pShaftTop + 0.48, lz);
        pierSprite.scale.set(1.85, 1.85, 1);
        bridge.add(pierSprite);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 8), mat.jetBlack);
        cap.position.set(px, pShaftTop + 0.74, lz);
        bridge.add(cap);
      }

      if (dir < 0) {
        // North approach drops -7.24m to yN=-46.78: replace 64.5-deg cliff-ramp with grounded stone landing + stairway
        const landLen = 2.4;
        const landZ = -(halfSpan + landLen / 2);
        const landBot = Math.min(yN, gorgeFloorY) - deckY - 2.5;
        const landH = Math.max(4.0, -0.05 - landBot);
        addBox(bridge, 3.6, 0.28, landLen, mat.bluestone, 0, -0.04, landZ, true);
        addBox(bridge, 3.6, landH, landLen, mat.llenroc, 0, landBot + landH / 2, landZ, true);

        const stairSteps = 14;
        const stepRun = 0.52;
        const stairEndZ = -(halfSpan + landLen + stairSteps * stepRun);
        const yStairEnd = Math.min(yN, getH(x, z + stairEndZ));
        const totalDrop = Math.max(1.2, deckY - yStairEnd);
        const stepRise = totalDrop / stairSteps;
        const stairBotY = yStairEnd - deckY - 2.8;
        for (let s = 0; s < stairSteps; s++) {
          const sz = -(halfSpan + landLen + (s + 0.5) * stepRun);
          const sTop = -(s + 1) * stepRise;
          const sH = Math.max(0.8, sTop - stairBotY);
          addBox(bridge, 3.2, 0.16, stepRun + 0.04, mat.bluestone, 0, sTop - 0.08, sz, true);
          addBox(bridge, 3.1, sH, stepRun + 0.02, mat.llenroc, 0, stairBotY + sH / 2, sz, false);
        }
        // Dark-steel stair handrails & posts flanking both sides of the north stairway
        const stairLen = stairSteps * stepRun;
        const stairDiag = Math.hypot(stairLen, totalDrop);
        const stairPitch = Math.atan2(totalDrop, stairLen);
        const stairMidZ = -(halfSpan + landLen + stairLen / 2);
        const stairMidY = -totalDrop / 2;
        for (const sx of [-1.62, 1.62]) {
          // Landing side rails
          addBox(bridge, 0.08, 0.08, landLen, mat.jetBlack, sx, 1.15, landZ, false);
          addBox(bridge, 0.08, 1.15, 0.08, mat.jetBlack, sx, 0.58, -(halfSpan + landLen), false);
          // Sloped stair handrail
          const hRail = addBox(bridge, 0.08, 0.08, stairDiag, mat.jetBlack, sx, stairMidY + 1.05, stairMidZ, false);
          hRail.rotation.x = -stairPitch;
          for (let p = 2; p <= stairSteps; p += 3) {
            const pz = -(halfSpan + landLen + p * stepRun);
            const py = -p * stepRise;
            addBox(bridge, 0.07, 1.08, 0.07, mat.jetBlack, sx, py + 0.54, pz, false);
          }
        }
      } else {
        // South approach rises onto -35.95m south rim: gently-graded bluestone ramp clamped <= 14 degrees
        const rampLen = 4.2;
        const yEnd = getH(x, z + halfSpan + rampLen);
        const maxDelta = rampLen * 0.24; // ~13.5 deg max
        const deltaY = Math.max(-maxDelta, Math.min(maxDelta, yEnd - deckY));
        const rx = -Math.atan2(deltaY, rampLen);
        const rampZ = halfSpan + rampLen / 2 - 0.05;
        const ramp = addBox(bridge, 3.6, 0.3, rampLen + 0.2, mat.bluestone, 0, deltaY / 2 - 0.05, rampZ, true);
        ramp.rotation.x = rx;
        const baseBot = Math.min(-2.5, yEnd - deckY - 3.0);
        const baseTop = Math.min(0, deltaY) - 0.1;
        const baseH = Math.max(2.6, baseTop - baseBot);
        addBox(bridge, 3.5, baseH, rampLen, mat.gorgeStone, 0, baseBot + baseH / 2, rampZ, false);
      }
    }

    // Flush-mounted FALL CREEK SUSPENSION BRIDGE plaque on south-east gateway pier face
    const suspSign = makeSignPanel(1.36, 0.34, 'FALL CREEK SUSPENSION BRIDGE', '#2B2B2B', '#FFFFFF', 448, 96, mat.limestone);
    suspSign.position.set(2.1, southPierBaseTop + 0.92, halfSpan + 1.02);
    bridge.add(suspSign);

    group.add(bridge);

    // Grounded bluestone gorge-rim viewing balcony bump-out east of south approach at (-19.5, -409.5)
    {
      const bx = -19.5;
      const bz = -409.5;
      const bw = 4.2;
      const bd = 2.6;
      const cornerHs = [
        getH(bx, bz),
        getH(bx - bw * 0.5, bz - bd * 0.5),
        getH(bx + bw * 0.5, bz - bd * 0.5),
        getH(bx - bw * 0.5, bz + bd * 0.5),
        getH(bx + bw * 0.5, bz + bd * 0.5),
      ];
      const minCornerH = Math.min(...cornerHs);
      const maxCornerH = Math.max(...cornerHs);
      const balTopY = Math.max(maxCornerH + 0.14, deckY - 0.2);
      const footBotY = minCornerH - 3.8;
      const footH = Math.max(4.0, (balTopY - 0.22) - footBotY);

      const bal = new THREE.Group();
      bal.position.set(bx, balTopY, bz);
      addBox(bal, bw - 0.2, footH, bd - 0.2, mat.llenroc, 0, (footBotY - balTopY) + footH * 0.5, 0, true);
      addBox(bal, bw, 0.24, bd, mat.bluestone, 0, -0.12, 0, true);
      addBox(bal, bw + 0.16, 0.10, bd + 0.16, mat.limestone, 0, -0.02, 0, false);

      // Black-steel 4-cable safety railing along north, east, and west gorge edges
      const railYs = [1.32, 1.02, 0.70, 0.36];
      for (let ri = 0; ri < railYs.length; ri++) {
        const ry = railYs[ri];
        const rMat = ri === 0 ? mat.jetBlack : mat.steel;
        const th = ri === 0 ? 0.08 : 0.04;
        addBox(bal, bw - 0.16, th, th, rMat, 0, ry, -bd * 0.5 + 0.10, false);
        for (const sx of [-bw * 0.5 + 0.10, bw * 0.5 - 0.10]) {
          addBox(bal, th, th, bd - 0.16, rMat, sx, ry, 0, false);
        }
      }
      for (const px of [-bw * 0.5 + 0.10, -0.7, 0.7, bw * 0.5 - 0.10]) {
        addBox(bal, 0.075, 1.32, 0.075, mat.jetBlack, px, 0.66, -bd * 0.5 + 0.10, false);
      }
      for (const sx of [-bw * 0.5 + 0.10, bw * 0.5 - 0.10]) {
        addBox(bal, 0.075, 1.32, 0.075, mat.jetBlack, sx, 0.66, bd * 0.5 - 0.10, false);
      }

      // Warm-timber viewing bench facing the lower Fall Creek cascade at (-10, -435)
      const vBench = new THREE.Group();
      vBench.position.set(-0.65, 0, 0.45);
      vBench.rotation.y = -0.34;
      addBox(vBench, 1.85, 0.08, 0.50, mat.timberWarm, 0, 0.48, 0, true);
      addBox(vBench, 1.85, 0.36, 0.06, mat.timberWarm, 0, 0.76, 0.24, true);
      for (const lx of [-0.74, 0.74]) {
        addBox(vBench, 0.08, 0.48, 0.46, mat.jetBlack, lx, 0.24, 0, false);
      }
      bal.add(vBench);

      // Angled dark-bronze gorge geology plaque
      const geoLect = new THREE.Group();
      geoLect.position.set(1.25, 0, -0.82);
      geoLect.rotation.y = 0.22;
      addCyl(geoLect, 0.045, 0.06, 0.94, 8, mat.jetBlack, 0, 0.47, 0, false);
      const geoPlaque = makeSignPanel(0.84, 0.42, 'FALL CREEK GORGE · DEVONIAN SHALE', '#2a2117', '#ebd39e', 448, 160, mat.darkBronze);
      geoPlaque.position.set(0, 0.98, 0);
      geoPlaque.rotation.x = -0.56;
      geoLect.add(geoPlaque);
      bal.add(geoLect);

      group.add(bal);
    }

    anchors.suspensionBridge = new THREE.Vector3(x, deckY + 3, z);
    return { yMid, deckY };
  }

  // ---------------------------------------------------------------------------
  // 5C. FALL CREEK WATERFALLS (Animated shimmering sheets & rising mist)
  // ---------------------------------------------------------------------------
  function buildFallCreekWaterfalls(thurstonInfo, suspensionInfo) {
    const fallsGroup = new THREE.Group();
    fallsGroup.name = 'FallCreekWaterfalls';

    function addCascade(cx, cz, baseY, dropH, width, facingRotY, sheetCount, mistCount) {
      const cascade = new THREE.Group();
      cascade.position.set(cx, baseY, cz);
      cascade.rotation.y = facingRotY;

      // Stepped Ithaca shale gorge ledges (sunk 4m into gorge floor)
      addBox(cascade, width + 5.5, dropH + 4.0, 6.0, mat.gorgeStone, 0, (dropH - 4.0) / 2, -3.2, true);
      addBox(cascade, width + 3.2, dropH * 0.55 + 3.0, 4.4, mat.gorgeStone, 0, (dropH * 0.55 - 3.0) / 2, -1.0, true);
      // Darkened wet-sheen Devonian shale overhang ledges & damp collar above plunge pool
      const wetShaleMat = new THREE.MeshStandardMaterial({
        color: 0x2a2d32,
        roughness: 0.28,
        metalness: 0.08,
      });
      addBox(cascade, width + 4.0, 1.05, 1.45, wetShaleMat, 0, dropH - 0.55, 0.35, true);
      addBox(cascade, width + 3.6, 1.45, 1.10, wetShaleMat, 0, 0.72, 0.65, false);
      for (const sx of [-(width * 0.5 + 1.1), width * 0.5 + 1.1]) {
        addBox(cascade, 1.9, dropH * 0.65, 2.2, wetShaleMat, sx, dropH * 0.32, 0.55, true);
      }

      // Shimmering white-cyan waterfall sheets
      for (let i = 0; i < sheetCount; i++) {
        const offsetX = sheetCount === 1 ? 0 : -width / 2 + (i / (sheetCount - 1)) * width;
        const w = (width / sheetCount) * 1.15;
        const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w, dropH + 0.6), mat.waterSheet);
        sheet.position.set(offsetX, dropH / 2, 1.35 + (i % 2) * 0.16);
        sheet.rotation.x = -0.1;
        cascade.add(sheet);
        waterfallSheets.push({ mesh: sheet, baseY: dropH / 2, phase: i * 1.3 + cx * 0.1 });
      }

      // Plunge pool water & frothy foam
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.68, width * 0.72, 0.35, 12), mat.lakeWater);
      pool.position.set(0, -0.1, 3.6);
      cascade.add(pool);

      // Instanced mossy creek-bed boulders grounded around plunge pool perimeter (clear of waterfall sheets)
      {
        const bCount = 12;
        const mossyMat = new THREE.MeshStandardMaterial({ color: 0x3b4838, roughness: 0.52, metalness: 0.04 });
        const bInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.75, 0), mossyMat, bCount);
        const bDummy = new THREE.Object3D();
        const pRad = width * 0.68;
        for (let bi = 0; bi < bCount; bi++) {
          const ang = -0.35 + (bi / (bCount - 1)) * (Math.PI + 0.70);
          const rr = pRad * (0.94 + (bi % 3) * 0.10);
          const bxP = Math.cos(ang) * rr;
          const bzP = 3.6 + Math.sin(ang) * rr * 0.86;
          const sc = 0.72 + (bi % 4) * 0.22;
          bDummy.position.set(bxP, -0.08 + (bi % 2) * 0.12, bzP);
          bDummy.rotation.set(bi * 0.5, bi * 1.1, 0.2);
          bDummy.scale.set(sc * 1.25, sc * 0.62, sc);
          bDummy.updateMatrix();
          bInst.setMatrixAt(bi, bDummy.matrix);
        }
        bInst.instanceMatrix.needsUpdate = true;
        cascade.add(bInst);
      }

      for (let i = 0; i < 4; i++) {
        const fx = -width * 0.38 + (i / 3) * (width * 0.76);
        const foam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.28, 8), mat.foamMat);
        foam.position.set(fx, 0.12, 2.2);
        cascade.add(foam);
      }

      // Rising mist puffs
      for (let i = 0; i < mistCount; i++) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), mat.mistMat);
        const mx = -width * 0.42 + ((i + 0.5) / mistCount) * (width * 0.84);
        const mz = 2.4 + (i % 3) * 0.7;
        puff.position.set(mx, 0.8, mz);
        cascade.add(puff);
        mistPuffs.push({
          mesh: puff,
          baseX: mx,
          baseY: 0.6,
          baseZ: mz,
          riseH: Math.min(6.5, dropH * 0.65),
          phase: (i / mistCount) * Math.PI * 2 + cx * 0.05,
        });
      }

      fallsGroup.add(cascade);
    }

    // Cascade 1: Gorge falls just west of Thurston Ave Bridge (Triphammer / Fall Creek ledges)
    const f1Y = Math.min(getH(176, -426), thurstonInfo.yMid);
    const f1Drop = Math.max(7.5, Math.min(14, thurstonInfo.deckY - f1Y - 2.5));
    addCascade(176, -426, f1Y, f1Drop, 11.5, -Math.PI / 2, 4, 8);

    // Cascade 2: Gorge falls below Cornell Suspension Bridge
    const f2Y = Math.min(getH(-10, -435), suspensionInfo.yMid);
    const f2Drop = Math.max(8.0, Math.min(14, suspensionInfo.deckY - f2Y - 3.0));
    addCascade(-10, -435, f2Y, f2Drop, 9.5, -Math.PI / 2, 3, 6);

    group.add(fallsGroup);
    anchors.fallCreekGorge = new THREE.Vector3(176, f1Y + f1Drop * 0.5, -426);
  }

  // ---------------------------------------------------------------------------
  // 6. BEEBE LAKE SHORELINE, OVERLOOKS, GAZEBO & SACKETT FOOTBRIDGE
  //    Aligned 100% to real OSM BEEBE_LAKE dry shoreline (zero mid-lake water box):
  //    - Sackett Footbridge spans the real east Beebe Lake channel (x=830, z=-402..-352)
  //    - Lakeside Gazebo, North/South Overlook Decks & Trailhead Signs sit on dry banks
  // ---------------------------------------------------------------------------
  function buildBeebeLakeAndSackettBridge() {
    const beebe = new THREE.Group();
    beebe.name = 'BeebeLakeAndSackettBridge';

    // 1. Sackett Footbridge: arched stone & timber pedestrian span across east Beebe Lake channel
    //    North dry bank (830, -402) to Beebe Island / Botanic Gardens trail bank (830, -352)
    const sx = 830;
    const sz = -377;
    const span = 50;
    const yN = getH(sx, sz - span / 2);
    const yS = getH(sx, sz + span / 2);
    const yStart = yN + 0.45;
    const yEnd = yS + 0.45;
    const archH = 2.6;
    const yDeck = (t) => (1 - t) * yStart + t * yEnd + archH * (1 - Math.pow(2 * t - 1, 2));
    const yMid = yDeck(0.5);
    const footingBot = Math.min(yN, yS) - 2.8;

    const bridge = new THREE.Group();
    bridge.position.set(sx, 0, sz);
    const segs = 16;

    // Stone abutments sunk below min(yN, yS) - 2.5m into both dry banks + central stone channel pier with cutwater starlings
    const northAbutH = yStart - footingBot;
    addBox(bridge, 5.0, northAbutH, 4.4, mat.gorgeStone, 0, footingBot + northAbutH * 0.5, -span / 2 - 0.6, true);
    const southAbutH = yEnd - footingBot;
    addBox(bridge, 5.0, southAbutH, 4.4, mat.gorgeStone, 0, footingBot + southAbutH * 0.5, span / 2 + 0.6, true);
    const pierCapY = yMid - 1.05;
    const pierShaftH = (pierCapY - 0.175) - footingBot;
    const pierShaftCy = footingBot + pierShaftH * 0.5;
    addBox(bridge, 4.2, pierShaftH, 2.8, mat.gorgeStone, 0, pierShaftCy, 0, true);
    addBox(bridge, 4.6, 0.35, 3.2, mat.limestone, 0, pierCapY, 0, true);
    // Triangular upstream/downstream Llenroc stone cutwater starlings with limestone caps on east/west pier faces
    for (const sign of [-1, 1]) {
      const starling = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.48, pierShaftH, 3), mat.llenroc);
      starling.position.set(sign * 2.25, pierShaftCy, 0);
      starling.rotation.y = sign * (Math.PI / 2);
      starling.castShadow = true;
      starling.receiveShadow = true;
      bridge.add(starling);
      const starCap = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 0.35, 3), mat.limestone);
      starCap.position.set(sign * 2.25, pierCapY, 0);
      starCap.rotation.y = sign * (Math.PI / 2);
      starCap.castShadow = true;
      bridge.add(starCap);
      // Damp/moss-darkened stone water-line plinth collar around each cutwater starling
      const starCollar = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.64, 0.92, 3), mat.gorgeStone);
      starCollar.position.set(sign * 2.25, footingBot + pierShaftH * 0.42, 0);
      starCollar.rotation.y = sign * (Math.PI / 2);
      starCollar.receiveShadow = true;
      bridge.add(starCollar);
    }
    // Damp/moss-darkened stone water-line plinth collar around central channel pier
    addBox(bridge, 4.46, 0.92, 3.06, mat.gorgeStone, 0, footingBot + pierShaftH * 0.42, 0, false);
    addBox(bridge, 4.54, 0.14, 3.14, mat.llenroc, 0, footingBot + pierShaftH * 0.42 + 0.50, 0, false);

    const balusterPositions = [];
    const scrollRingPositions = [];
    const postFinialPositions = [];
    const strapTransforms = [];
    const boltPositions = [];
    const kneeTransforms = [];
    const soffitGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffd596,
      emissive: 0xffad42,
      emissiveIntensity: 0.16,
      roughness: 0.32,
      metalness: 0.08,
    });
    signMaterials.push(soffitGlowMat);
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      const z0 = -span / 2 + t0 * span;
      const z1 = -span / 2 + t1 * span;
      const y0 = yDeck(t0);
      const y1 = yDeck(t1);
      const dz = z1 - z0;
      const dy = y1 - y0;
      const len = Math.hypot(dz, dy) + 0.16;
      const tilt = -Math.atan2(dy, dz);

      const plank = addBox(bridge, 3.6, 0.28, len, mat.timber, 0, (y0 + y1) / 2, (z0 + z1) / 2, true);
      plank.rotation.x = tilt;
      const rib = addBox(bridge, 2.8, 0.78, len, mat.limestone, 0, (y0 + y1) / 2 - 0.54, (z0 + z1) / 2, true);
      rib.rotation.x = tilt;
      // Weathered timber deck-plank end-cap fascia boards along x = ±1.80
      for (const fx of [-1.80, 1.80]) {
        const fascia = addBox(bridge, 0.08, 0.32, len, mat.timberDark, fx, (y0 + y1) / 2, (z0 + z1) / 2, false);
        fascia.rotation.x = tilt;
      }
      // Subtle dusk-responsive warm under-arch reflection glow strips tucked along central arch soffit (0 PointLights)
      if (i >= 3 && i <= segs - 4) {
        const tm = (t0 + t1) * 0.5;
        const glowStrip = addBox(bridge, 2.1, 0.05, len * 0.92, soffitGlowMat, 0, yDeck(tm) - 0.96, (z0 + z1) / 2, false);
        glowStrip.rotation.x = tilt;
      }

      // Iron strap-plates with bolt bosses at each deck-rib joint + diagonal timber knee-braces beneath deck overhang
      for (const side of [-1, 1]) {
        strapTransforms.push([side * 1.43, y0 - 0.24, z0, tilt]);
        boltPositions.push([side * 1.47, y0 - 0.11, z0], [side * 1.47, y0 - 0.37, z0]);
        if (i > 0) {
          kneeTransforms.push([side * 1.56, y0 - 0.32, z0, side * 0.72]);
        }
      }

      for (const rx of [-1.68, 1.68]) {
        const rail = addBox(bridge, 0.12, 0.14, len, mat.timberWarm, rx, (y0 + y1) / 2 + 1.06, (z0 + z1) / 2, false);
        rail.rotation.x = tilt;
        const midRail = addBox(bridge, 0.08, 0.08, len, mat.weatherSteel, rx, (y0 + y1) / 2 + 0.58, (z0 + z1) / 2, false);
        midRail.rotation.x = tilt;
        addBox(bridge, 0.1, 1.08, 0.1, mat.weatherSteel, rx, y0 + 0.54, z0, false);
        addBox(bridge, 0.14, 0.06, 0.14, mat.steel, rx, y0 + 0.18, z0, false);
        postFinialPositions.push([rx, y0 + 1.17, z0]);
        if (i % 2 === 0) {
          scrollRingPositions.push([rx, (y0 + y1) * 0.5 + 0.82, (z0 + z1) * 0.5]);
        }
        // Intermediate vertical iron balusters batched via InstancedMesh
        for (const frac of [0.33, 0.67]) {
          const tb = t0 + (t1 - t0) * frac;
          const zb = -span / 2 + tb * span;
          const yb = yDeck(tb);
          balusterPositions.push([rx, yb + 0.54, zb]);
        }
      }
    }
    const balusterInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.055, 1.04, 0.055),
      mat.weatherSteel,
      balusterPositions.length
    );
    const bMat4 = new THREE.Matrix4();
    for (let i = 0; i < balusterPositions.length; i++) {
      const [bxPos, byPos, bzPos] = balusterPositions[i];
      bMat4.makeTranslation(bxPos, byPos, bzPos);
      balusterInst.setMatrixAt(i, bMat4);
    }
    balusterInst.instanceMatrix.needsUpdate = true;
    bridge.add(balusterInst);
    // Instanced wrought-iron scroll rings nestled between midRail & top timber rail + forged iron post-cap finials
    {
      const scrollGeo = new THREE.TorusGeometry(0.17, 0.022, 6, 12);
      scrollGeo.rotateY(Math.PI / 2);
      const scrollInst = new THREE.InstancedMesh(scrollGeo, mat.weatherSteel, scrollRingPositions.length);
      for (let i = 0; i < scrollRingPositions.length; i++) {
        bMat4.makeTranslation(scrollRingPositions[i][0], scrollRingPositions[i][1], scrollRingPositions[i][2]);
        scrollInst.setMatrixAt(i, bMat4);
      }
      scrollInst.instanceMatrix.needsUpdate = true;
      bridge.add(scrollInst);

      const finialInst = new THREE.InstancedMesh(
        new THREE.ConeGeometry(0.062, 0.13, 6),
        mat.darkBronze,
        postFinialPositions.length
      );
      for (let i = 0; i < postFinialPositions.length; i++) {
        bMat4.makeTranslation(postFinialPositions[i][0], postFinialPositions[i][1], postFinialPositions[i][2]);
        finialInst.setMatrixAt(i, bMat4);
      }
      finialInst.instanceMatrix.needsUpdate = true;
      bridge.add(finialInst);
    }
    // Instanced weathered iron strap-plates, bolt bosses & diagonal timber knee-braces along the 16 arched deck-rib joints
    {
      const strapInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.44, 0.18), mat.weatherSteel, strapTransforms.length);
      const boltInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.07, 6), mat.darkBronze, boltPositions.length);
      const kneeInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.54, 0.10, 0.12), mat.timberWarm, kneeTransforms.length);
      const sDummy = new THREE.Object3D();
      for (let i = 0; i < strapTransforms.length; i++) {
        const [xP, yP, zP, tP] = strapTransforms[i];
        sDummy.position.set(xP, yP, zP);
        sDummy.rotation.set(tP, 0, 0);
        sDummy.updateMatrix();
        strapInst.setMatrixAt(i, sDummy.matrix);
      }
      for (let i = 0; i < boltPositions.length; i++) {
        const [xP, yP, zP] = boltPositions[i];
        sDummy.position.set(xP, yP, zP);
        sDummy.rotation.set(0, 0, Math.PI / 2);
        sDummy.updateMatrix();
        boltInst.setMatrixAt(i, sDummy.matrix);
      }
      for (let i = 0; i < kneeTransforms.length; i++) {
        const [xP, yP, zP, rzP] = kneeTransforms[i];
        sDummy.position.set(xP, yP, zP);
        sDummy.rotation.set(0, 0, rzP);
        sDummy.updateMatrix();
        kneeInst.setMatrixAt(i, sDummy.matrix);
      }
      strapInst.instanceMatrix.needsUpdate = true;
      boltInst.instanceMatrix.needsUpdate = true;
      kneeInst.instanceMatrix.needsUpdate = true;
      bridge.add(strapInst);
      bridge.add(boltInst);
      bridge.add(kneeInst);
    }

    // Bridge gateway stone piers with 4 pier-mounted period globe lanterns & engraved bronze nameplate plaques
    const sackettPlaqueTex = makeNorthBronzePlaqueTexture('SACKETT FOOTBRIDGE', 'BEEBE LAKE', 'CORNELL UNIVERSITY');
    const sackettPlaqueMat = sackettPlaqueTex
      ? new THREE.MeshStandardMaterial({ map: sackettPlaqueTex, roughness: 0.42, metalness: 0.58 })
      : mat.darkBronze;
    const sackettPlaqueFaceGeo = new THREE.PlaneGeometry(0.48, 0.30);
    for (const [pz, pierBaseY] of [[-span / 2 + 0.6, yStart], [span / 2 - 0.6, yEnd]]) {
      for (const px of [-2.1, 2.1]) {
        addBox(bridge, 0.85, 1.55, 0.85, mat.llenroc, px, pierBaseY + 0.65, pz, true);
        addBox(bridge, 1.02, 0.18, 1.02, mat.limestone, px, pierBaseY + 1.52, pz, true);
        // Engraved bronze bridge nameplate plaque facing the walkway
        const signX = Math.sign(px);
        addBox(bridge, 0.05, 0.36, 0.56, mat.darkBronze, px - signX * 0.44, pierBaseY + 0.96, pz, false);
        const sFace = new THREE.Mesh(sackettPlaqueFaceGeo, sackettPlaqueMat);
        sFace.position.set(px - signX * 0.472, pierBaseY + 0.96, pz);
        sFace.rotation.y = signX > 0 ? -Math.PI / 2 : Math.PI / 2;
        bridge.add(sFace);
        // Dark-metal base collar + emissive globe + jet-black finial cap seated atop pier cap
        addCyl(bridge, 0.15, 0.21, 0.14, 8, mat.jetBlack, px, pierBaseY + 1.68, pz, false);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat.lampGlobe);
        globe.position.set(px, pierBaseY + 1.92, pz);
        bridge.add(globe);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 8), mat.jetBlack);
        cap.position.set(px, pierBaseY + 2.18, pz);
        bridge.add(cap);
      }
    }

    // Grounded bluestone approach ramps descending gently (<10 deg) from yStart / yEnd onto their DEM banks
    for (const dir of [-1, 1]) {
      const bankY = dir < 0 ? yN : yS;
      const deckEndY = dir < 0 ? yStart : yEnd;
      const rampLen = 3.6;
      const outerGroundY = getH(sx, sz + dir * (span / 2 + rampLen));
      // Keep ramp pitch under 10 deg while meeting rising or falling bank DEM cleanly above grade
      const maxSlope = Math.tan(8.5 * Math.PI / 180) * rampLen;
      const targetEndY = Math.max(bankY, outerGroundY) + 0.04;
      const rampEndY = Math.max(deckEndY - maxSlope, Math.min(deckEndY + maxSlope, targetEndY));
      const zInner = dir * (span / 2);
      const zOuter = dir * (span / 2 + rampLen);
      const yLo = zInner < zOuter ? deckEndY : rampEndY;
      const yHi = zInner < zOuter ? rampEndY : deckEndY;
      const tilt = -Math.atan2(yHi - yLo, rampLen);
      const rz = dir * (span / 2 + rampLen / 2 - 0.08);
      const rampMidY = (deckEndY + rampEndY) * 0.5;
      const ramp = addBox(bridge, 3.6, 0.28, rampLen + 0.24, mat.bluestone, 0, rampMidY, rz, true);
      ramp.rotation.x = tilt;
      const rampRib = addBox(bridge, 3.6, 0.72, rampLen + 0.16, mat.gorgeStone, 0, rampMidY - 0.48, rz, true);
      rampRib.rotation.x = tilt;
      const rampFootTop = Math.min(deckEndY, rampEndY) - 0.12;
      const rampFootH = rampFootTop - footingBot;
      addBox(bridge, 3.6, rampFootH, rampLen, mat.gorgeStone, 0, footingBot + rampFootH * 0.5, rz, false);
    }
    beebe.add(bridge);

    // Paired Llenroc stone trailhead bollards with Cornell Botanic Gardens orange-blaze bands at both Sackett approach ends
    for (const dir of [-1, 1]) {
      const bz = sz + dir * (span / 2 + 4.0);
      for (const bxOff of [-2.15, 2.15]) {
        const bx = sx + bxOff;
        const by = getH(bx, bz);
        addBox(beebe, 0.42, 1.38, 0.42, mat.llenroc, bx, by + 0.28, bz, true);
        addBox(beebe, 0.45, 0.18, 0.45, mat.trailBlaze, bx, by + 0.78, bz, false);
        addBox(beebe, 0.48, 0.10, 0.48, mat.limestone, bx, by + 1.02, bz, false);
      }
    }

    // Sackett Footbridge trailhead signs on both dry banks (North Campus & Botanic Gardens)
    addMonumentSign(beebe, sx - 4.8, sz - span / 2 - 3.5, 0.18, 'SACKETT FOOTBRIDGE · BEEBE LAKE TRAIL', '#2B2B2B', '#FFFFFF', 4.6);
    addMonumentSign(beebe, sx + 4.8, sz + span / 2 + 3.5, Math.PI - 0.15, 'CORNELL BOTANIC GARDENS · SACKETT BRIDGE', '#2B2B2B', '#FFFFFF', 4.8);
    addBench(beebe, sx + 4.5, sz - span / 2 - 4.0, -0.3);
    addBench(beebe, sx - 4.5, sz + span / 2 + 4.0, Math.PI + 0.3);

    // 2. Lakeside Red-Roofed Octagonal Gazebo grounded on the dry north shore bluff (612, -472)
    const gx = 612;
    const gz = -472;
    const gy = getH(gx, gz);
    const gazebo = new THREE.Group();
    gazebo.position.set(gx, gy, gz);

    addCyl(gazebo, 4.4, 4.7, 3.6, 8, mat.limestone, 0, -1.5, 0, true);
    addCyl(gazebo, 4.2, 4.2, 0.22, 8, mat.timber, 0, 0.38, 0, true);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const cx = Math.cos(ang) * 3.7;
      const cz = Math.sin(ang) * 3.7;
      addCyl(gazebo, 0.15, 0.17, 3.3, 8, mat.crispWhite, cx, 2.05, cz, true);
      // Crisp white wooden lattice corner knee-brackets under the Carnelian roof eaves
      const tanX = -Math.sin(ang);
      const tanZ = Math.cos(ang);
      for (const side of [-1, 1]) {
        const kb = addBox(gazebo, 0.08, 0.62, 0.10, mat.crispWhite, cx + tanX * side * 0.28, 3.38, cz + tanZ * side * 0.28, false);
        kb.rotation.y = -ang;
        kb.rotation.x = side * 0.72;
      }
      // Octagonal cedar perimeter bench inside the columns (leaving bay 0 open for entry)
      if (i > 0) {
        const nextAng = ((i + 1) / 8) * Math.PI * 2;
        const midAng = (ang + nextAng) * 0.5;
        const bx = Math.cos(midAng) * 3.18;
        const bz = Math.sin(midAng) * 3.18;
        const segW = 2 * 3.18 * Math.sin(Math.PI / 8) - 0.16;
        const seat = addBox(gazebo, segW, 0.08, 0.48, mat.timberWarm, bx, 0.92, bz, true);
        seat.rotation.y = -midAng + Math.PI / 2;
        const back = addBox(gazebo, segW, 0.34, 0.06, mat.timberWarm, Math.cos(midAng) * 3.40, 1.18, Math.sin(midAng) * 3.40, false);
        back.rotation.y = -midAng + Math.PI / 2;
        const leg = addBox(gazebo, 0.14, 0.42, 0.42, mat.crispWhite, bx, 0.68, bz, false);
        leg.rotation.y = -midAng + Math.PI / 2;
      }
    }
    const gRoof = new THREE.Mesh(new THREE.ConeGeometry(4.85, 2.7, 8), mat.carnelian);
    gRoof.position.y = 5.05;
    gRoof.castShadow = true;
    gRoof.receiveShadow = true;
    gazebo.add(gRoof);
    addCyl(gazebo, 0.06, 0.16, 0.75, 8, mat.crispWhite, 0, 6.65, 0, false);
    const gOrb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mat.lampGlobe);
    gOrb.position.y = 3.45;
    gazebo.add(gOrb);
    beebe.add(gazebo);

    // 3. Beebe Lake Dry-Shore Overlook Decks (north shore facing south + south shore facing north)
    const brassTrimMat = new THREE.MeshStandardMaterial({ color: 0xb68b44, roughness: 0.36, metalness: 0.72 });
    patchNorthBronzePatinaShader(brassTrimMat, 'brassTrim', 0.16);
    const ovShoeGeo = new THREE.BoxGeometry(0.16, 0.08, 0.16);
    const ovLanternLensGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.18, 8);
    const ovLanternCapGeo = new THREE.ConeGeometry(0.16, 0.11, 8);
    const ovLanternHaloGeo = new THREE.SphereGeometry(0.32, 8, 6);
    const ovCompassRingGeo = new THREE.CylinderGeometry(0.56, 0.58, 0.016, 16);
    const ovCompassDiscGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.02, 16);
    const ovCompassRayGeo = new THREE.BoxGeometry(0.76, 0.014, 0.045);
    const overlooks = [
      { ox: 586, oz: -474, rotY: 0 },        // North shore overlook facing south across Beebe Lake
      { ox: 590, oz: -328, rotY: Math.PI },  // South shore overlook facing north across Beebe Lake
    ];
    for (const ov of overlooks) {
      const oy = Math.max(
        getH(ov.ox, ov.oz),
        getH(ov.ox - 3.6, ov.oz - 2.1),
        getH(ov.ox + 3.6, ov.oz - 2.1),
        getH(ov.ox - 3.6, ov.oz + 2.1),
        getH(ov.ox + 3.6, ov.oz + 2.1)
      ) + 0.06;
      const deck = new THREE.Group();
      deck.position.set(ov.ox, oy, ov.oz);
      deck.rotation.y = ov.rotY;
      addBox(deck, 7.2, 4.4, 4.2, mat.llenroc, 0, -2.1, 0, true);
      addBox(deck, 7.5, 0.24, 4.5, mat.timber, 0, 0.16, 0, true);
      // Chamfered timber fascia trim boards wrapping the overlook deck perimeter
      addBox(deck, 7.62, 0.18, 0.07, mat.timberWarm, 0, 0.17, 2.28, false);
      addBox(deck, 7.62, 0.18, 0.07, mat.timberWarm, 0, 0.17, -2.28, false);
      addBox(deck, 0.07, 0.18, 4.62, mat.timberWarm, -3.78, 0.17, 0, false);
      addBox(deck, 0.07, 0.18, 4.62, mat.timberWarm, 3.78, 0.17, 0, false);
      // Flush brass trail-compass medallion inlaid at deck center (0, 0.285, 0.45)
      const cRing = new THREE.Mesh(ovCompassRingGeo, mat.darkBronze);
      cRing.position.set(0, 0.285, 0.45);
      deck.add(cRing);
      const cDisc = new THREE.Mesh(ovCompassDiscGeo, brassTrimMat);
      cDisc.position.set(0, 0.288, 0.45);
      deck.add(cDisc);
      for (let ri = 0; ri < 4; ri++) {
        const cRay = new THREE.Mesh(ovCompassRayGeo, mat.darkBronze);
        cRay.position.set(0, 0.294, 0.45);
        cRay.rotation.y = (ri * Math.PI) / 4;
        deck.add(cRay);
      }
      // Cedar deck plank relief battens, bronze overlook plaque & grounded stone corner bollards with warm cap lanterns
      for (let pz = -1.8; pz <= 1.8; pz += 0.72) {
        addBox(deck, 7.36, 0.03, 0.08, mat.timberWarm, 0, 0.295, pz, false);
      }
      const ovPlaque = addBox(deck, 0.68, 0.34, 0.05, mat.darkBronze, 0, 1.12, 1.98, false);
      ovPlaque.rotation.x = -0.52;
      for (const sx of [-3.35, 3.35]) {
        addCyl(deck, 0.2, 0.24, 0.92, 8, mat.llenroc, sx, 0.64, -1.95, true);
        addCyl(deck, 0.22, 0.22, 0.09, 8, mat.steel, sx, 1.13, -1.95, false);
        addCyl(deck, 0.12, 0.14, 0.05, 8, mat.darkBronze, sx, 1.20, -1.95, false);
        const bLens = new THREE.Mesh(ovLanternLensGeo, mat.lampGlobe);
        bLens.position.set(sx, 1.31, -1.95);
        deck.add(bLens);
        const bCap = new THREE.Mesh(ovLanternCapGeo, mat.darkBronze);
        bCap.position.set(sx, 1.44, -1.95);
        deck.add(bCap);
        const bHalo = new THREE.Mesh(ovLanternHaloGeo, mat.warmHalo);
        bHalo.position.set(sx, 1.32, -1.95);
        deck.add(bHalo);
      }
      addBox(deck, 7.2, 0.1, 0.1, mat.timberWarm, 0, 1.24, 2.08, false);
      addBox(deck, 7.2, 0.07, 0.07, mat.steel, 0, 0.74, 2.08, false);
      for (const rx of [-3.3, -1.65, 0, 1.65, 3.3]) {
        addBox(deck, 0.08, 1.06, 0.08, mat.weatherSteel, rx, 0.7, 2.08, false);
        const shoe = new THREE.Mesh(ovShoeGeo, mat.darkBronze);
        shoe.position.set(rx, 0.32, 2.08);
        deck.add(shoe);
      }
      for (const bx of [-1.85, 1.85]) {
        addBox(deck, 1.9, 0.08, 0.5, mat.timberWarm, bx, 0.72, -0.8, true);
        addBox(deck, 1.9, 0.38, 0.06, mat.timberWarm, bx, 1.0, -1.04, true);
        for (const sxB of [-0.78, 0.78]) addBox(deck, 0.08, 0.5, 0.52, mat.weatherSteel, bx + sxB, 0.48, -0.82, false);
      }
      addLampPost(deck, 3.25, 0.28, -1.65, 3.8);
      // Weathered-bronze binocular viewfinder pedestal facing across Beebe Lake
      {
        const vf = new THREE.Group();
        vf.position.set(2.05, 0.28, 1.42);
        addCyl(vf, 0.16, 0.20, 0.12, 8, mat.darkBronze, 0, 0.06, 0, false);
        addCyl(vf, 0.06, 0.085, 1.08, 8, mat.darkBronze, 0, 0.62, 0, true);
        addBox(vf, 0.24, 0.12, 0.16, mat.darkBronze, 0, 1.20, 0, false);
        for (const bx of [-0.07, 0.07]) {
          const b = addCyl(vf, 0.048, 0.06, 0.36, 8, mat.darkBronze, bx, 1.28, 0.06, false);
          b.rotation.x = Math.PI / 2 - 0.12;
        }
        deck.add(vf);
      }
      beebe.add(deck);
    }

    // 3b. Japes Lodge / Johnny Parson Club North-Shore Timber Overlook & Canoe-Launch Landing (495, -474)
    {
      const jx = 495;
      const jz = -474;
      const jy = getH(jx, jz);
      const japes = new THREE.Group();
      japes.position.set(jx, jy, jz);
      japes.rotation.y = 0;

      // Grounded Llenroc retaining plinth + timber deck
      addBox(japes, 8.6, 4.2, 5.2, mat.llenroc, 0, -2.0, 0, true);
      addBox(japes, 9.0, 0.24, 5.6, mat.timber, 0, 0.16, 0, true);

      // Weather-steel & warm-timber safety railing along lake-facing south edge (+Z)
      addBox(japes, 8.6, 0.1, 0.1, mat.timberWarm, 0, 1.24, 2.62, false);
      addBox(japes, 8.6, 0.07, 0.07, mat.steel, 0, 0.74, 2.62, false);
      for (const rx of [-4.0, -2.0, 0, 2.0, 4.0]) {
        addBox(japes, 0.08, 1.06, 0.08, mat.weatherSteel, rx, 0.7, 2.62, false);
        const jShoe = new THREE.Mesh(ovShoeGeo, mat.darkBronze);
        jShoe.position.set(rx, 0.32, 2.62);
        japes.add(jShoe);
      }
      // 2 warm bollard cap lanterns crowning the outer Japes Lodge railing posts (-4.0, 2.62) & (4.0, 2.62)
      for (const lx of [-4.0, 4.0]) {
        addCyl(japes, 0.11, 0.13, 0.06, 8, mat.darkBronze, lx, 1.32, 2.62, false);
        const jLens = new THREE.Mesh(ovLanternLensGeo, mat.lampGlobe);
        jLens.position.set(lx, 1.44, 2.62);
        japes.add(jLens);
        const jCap = new THREE.Mesh(ovLanternCapGeo, mat.darkBronze);
        jCap.position.set(lx, 1.57, 2.62);
        japes.add(jCap);
        const jHalo = new THREE.Mesh(ovLanternHaloGeo, mat.warmHalo);
        jHalo.position.set(lx, 1.45, 2.62);
        japes.add(jHalo);
      }

      // Timber sawhorse canoe rack holding two stylized 4.2m canoes (Carnelian red & crisp white)
      for (const sx of [-1.45, 1.45]) {
        addBox(japes, 0.14, 1.35, 0.14, mat.timber, sx - 1.5, 0.92, -1.65, true);
        addBox(japes, 0.14, 1.35, 0.14, mat.timber, sx - 1.5, 0.92, -0.55, true);
        addBox(japes, 0.14, 0.12, 1.35, mat.timberWarm, sx - 1.5, 0.85, -1.1, true);
        addBox(japes, 0.14, 0.12, 1.35, mat.timberWarm, sx - 1.5, 1.48, -1.1, true);
      }
      for (const [cyOff, hullMat] of [[0.96, mat.carnelian], [1.6, mat.crispWhite]]) {
        const canoe = new THREE.Group();
        canoe.position.set(-1.5, cyOff, -1.1);
        const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 3.55, 6, 10), hullMat);
        hull.rotation.z = Math.PI / 2;
        hull.scale.set(0.68, 1.0, 1.15);
        hull.castShadow = true;
        canoe.add(hull);
        addBox(canoe, 3.6, 0.06, 0.68, mat.timberWarm, 0, 0.18, 0, false);
        japes.add(canoe);
      }

      // Lakeside bench, slatted timber lounge table, heritage lectern plaque & period lamp post on east half
      addBox(japes, 2.0, 0.08, 0.5, mat.timberWarm, 2.5, 0.72, -1.2, true);
      addBox(japes, 2.0, 0.38, 0.06, mat.timberWarm, 2.5, 1.0, -1.44, true);
      for (const sxB of [-0.82, 0.82]) addBox(japes, 0.08, 0.5, 0.52, mat.darkBronze, 2.5 + sxB, 0.48, -1.22, false);
      // Slatted timber picnic/lounge table beside the east bench
      {
        const tbl = new THREE.Group();
        tbl.position.set(2.5, 0.28, 0.35);
        for (const tzOff of [-0.26, -0.09, 0.09, 0.26]) {
          addBox(tbl, 1.65, 0.045, 0.14, mat.timberWarm, 0, 0.72, tzOff, true);
        }
        for (const txOff of [-0.62, 0.62]) {
          addBox(tbl, 0.07, 0.70, 0.07, mat.darkBronze, txOff, 0.35, -0.26, false);
          addBox(tbl, 0.07, 0.70, 0.07, mat.darkBronze, txOff, 0.35, 0.26, false);
          addBox(tbl, 0.07, 0.06, 0.60, mat.darkBronze, txOff, 0.22, 0, false);
        }
        japes.add(tbl);
      }
      // Weathered-bronze interpretive Boathouse heritage lectern plaque at (2.8, 0.28, 1.85)
      {
        const jLec = new THREE.Group();
        jLec.position.set(2.8, 0.28, 1.85);
        for (const px of [-0.42, 0.42]) {
          addBox(jLec, 0.16, 0.04, 0.16, mat.darkBronze, px, 0.02, 0, false);
          addCyl(jLec, 0.035, 0.042, 0.86, 6, mat.darkBronze, px, 0.45, 0, false);
        }
        const jPlaque = makeSignPanel(1.22, 0.44, 'JAPES LODGE · BEEBE LAKE BOATHOUSE', '#2b241c', '#ebd39b', 384, 96, mat.darkBronze);
        jPlaque.position.set(0, 0.92, 0);
        jPlaque.rotation.x = -0.45;
        jLec.add(jPlaque);
        japes.add(jLec);
      }
      addLampPost(japes, 3.85, 0.28, -2.1, 3.8);

      // Coiled mooring rope & crossed wooden canoe paddles leaning against the Japes Lodge canoe rack
      {
        const ropeGeo = new THREE.TorusGeometry(0.22, 0.042, 6, 14);
        for (let r = 0; r < 3; r++) {
          const coil = new THREE.Mesh(ropeGeo, mat.timberWarm);
          coil.position.set(0.55, 0.32 + r * 0.072, -1.55);
          coil.rotation.x = Math.PI / 2;
          japes.add(coil);
        }
        for (const [tiltZ, ox] of [[0.24, 0.22], [-0.24, 0.48]]) {
          const paddle = new THREE.Group();
          paddle.position.set(ox, 0.98, -0.78);
          paddle.rotation.z = tiltZ;
          paddle.rotation.x = -0.18;
          addCyl(paddle, 0.022, 0.022, 1.48, 6, mat.timberWarm, 0, 0, 0, false);
          addBox(paddle, 0.17, 0.46, 0.028, mat.timberWarm, 0, -0.52, 0, false);
          addBox(paddle, 0.175, 0.09, 0.032, mat.carnelian, 0, -0.68, 0, false);
          japes.add(paddle);
        }
      }

      beebe.add(japes);
    }

    // Shoreline cattail/reed clusters (InstancedMesh) & 6 weathered fallen driftwood logs strictly on dry bank contours
    {
      const reedAnchors = [
        [510, -474], [526, -475], [542, -476], [566, -475], [600, -474], [626, -471],
        [654, -468], [685, -462], [718, -452], [752, -438], [786, -422], [818, -404],
        [842, -404], [816, -350], [842, -350], [770, -342], [720, -334], [660, -330],
        [616, -329], [574, -329], [540, -332], [505, -336],
      ];
      const stalksPerCluster = 3;
      const reedCount = reedAnchors.length * stalksPerCluster;
      const stalkInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.032, 1.25, 5), mat.foliageDark || mat.moss || mat.timberDark, reedCount);
      const headInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.042, 0.042, 0.24, 6), mat.timberDark, reedCount);
      const rDummy = new THREE.Object3D();
      let ri = 0;
      for (const [rx, rz] of reedAnchors) {
        const baseH = getH(rx, rz);
        for (let k = 0; k < stalksPerCluster; k++) {
          const ox = (k - 1) * 0.26;
          const oz = ((k * 7) % 3 - 1) * 0.22;
          const h = 0.85 + ((ri * 5) % 4) * 0.14;
          rDummy.position.set(rx + ox, baseH + 0.52 * h, rz + oz);
          rDummy.rotation.set(((k % 2) - 0.5) * 0.16, k * 1.1, (k - 1) * 0.12);
          rDummy.scale.set(1, h, 1);
          rDummy.updateMatrix();
          stalkInst.setMatrixAt(ri, rDummy.matrix);
          rDummy.position.set(rx + ox, baseH + 1.06 * h, rz + oz);
          rDummy.scale.set(1, 1, 1);
          rDummy.updateMatrix();
          headInst.setMatrixAt(ri, rDummy.matrix);
          ri++;
        }
      }
      stalkInst.instanceMatrix.needsUpdate = true;
      headInst.instanceMatrix.needsUpdate = true;
      beebe.add(stalkInst);
      beebe.add(headInst);

      // 6 weathered fallen driftwood logs grounded on dry north/south bank contours
      const logSpots = [
        [518, -475, 2.8, 0.25],
        [632, -470, 3.2, -0.32],
        [744, -442, 2.6, 0.48],
        [818, -349, 2.9, -0.18],
        [648, -330, 3.1, 0.22],
        [562, -330, 2.7, -0.28],
      ];
      for (const [lx, lz, lLen, lRot] of logSpots) {
        const ly = getH(lx, lz);
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, lLen, 7), mat.timberDark);
        log.position.set(lx, ly + 0.12, lz);
        log.rotation.z = Math.PI / 2;
        log.rotation.y = lRot;
        log.castShadow = true;
        log.receiveShadow = true;
        beebe.add(log);
      }
    }

    // 3c. Five Beebe Lake Natural Area Orange-Blaze Trailhead Posts with Directional Plaques
    const trailPosts = [
      { x: 490, z: -478, rotY: 0.12, label: 'JAPES LODGE · CANOE LAUNCH' },
      { x: 640, z: -468, rotY: -0.25, label: 'FUERTES OBSERVATORY · 0.2 MI' },
      { x: 822, z: -404, rotY: 0.2, label: 'HEMLOCK GORGE · SACKETT' },
      { x: 838, z: -348, rotY: Math.PI - 0.18, label: 'CAYUGA TRAIL · BOTANIC GARDENS' },
      { x: 454, z: -440, rotY: 0.3, label: 'BEEBE LAKE LOOP · TRIPHAMMER' },
    ];
    for (const tp of trailPosts) {
      const py = getH(tp.x, tp.z);
      const post = new THREE.Group();
      post.position.set(tp.x, py, tp.z);
      post.rotation.y = tp.rotY;
      // 1.8m timber post sunk 0.5m into terrain (total height 2.3m)
      addBox(post, 0.18, 2.3, 0.18, mat.timber, 0, 0.65, 0, true);
      // Cornell Botanic Gardens orange-blaze band (#e86a17) near top
      addBox(post, 0.2, 0.24, 0.2, mat.trailBlaze, 0, 1.56, 0, false);
      const plaque = makeSignPanel(2.35, 0.36, tp.label, '#2B2B2B', '#FFFFFF', 384, 56, mat.timber);
      plaque.position.set(0.85, 1.24, 0.14);
      post.add(plaque);
      beebe.add(post);
    }

    // North-shore Beebe Lake Trailhead Sign & interpretive overlook plaque
    addMonumentSign(beebe, 560, -478, 0.12, 'BEEBE LAKE TRAIL · SACKETT FOOTBRIDGE', '#2B2B2B', '#FFFFFF', 4.4);
    const northOvY = getH(586, -474);
    const trailPlaque = makeSignPanel(3.4, 0.58, 'BEEBE LAKE · NORTH SHORE OVERLOOK', '#2B2B2B', '#FFFFFF', 448, 64, mat.limestone);
    trailPlaque.position.set(582.6, northOvY + 1.25, -475.5);
    beebe.add(trailPlaque);
    for (const px of [-1.15, 1.15]) {
      addCyl(beebe, 0.045, 0.045, 1.15, 6, mat.darkBronze, 582.6 + px, northOvY + 0.65, -475.5, false);
    }

    // Pine trees & glacial boulders grounded along real dry north & south shorelines
    const shoreTrees = [
      [542, -478, 1.15], [552, -482, 0.98], [572, -480, 1.2], [600, -478, 1.08],
      [626, -474, 1.25], [642, -456, 1.1], [818, -408, 1.2], [842, -406, 1.15],
      [574, -326, 1.1], [606, -322, 1.2], [622, -310, 1.0], [820, -342, 1.05],
    ];
    for (const [tx, tz, sc] of shoreTrees) {
      addPineTree(beebe, tx, getH(tx, tz), tz, sc);
    }

    // Single InstancedMesh of 32 varied glacial boulders grounded along dry Beebe Lake shorelines
    const shoreBoulderSpecs = [
      // Tang rocky beach (x=382..424, z=-470..-452)
      [384, -468, 1.15, 1.35, 0.68, 1.1], [390, -462, 0.85, 1.2, 0.65, 0.95],
      [396, -456, 1.3, 1.45, 0.72, 1.15], [402, -466, 0.95, 1.15, 0.62, 1.25],
      [408, -454, 1.2, 1.3, 0.75, 1.05], [414, -460, 0.9, 1.25, 0.6, 1.1],
      [419, -453, 1.35, 1.4, 0.7, 1.2], [423, -464, 1.0, 1.15, 0.68, 1.0],
      // North bluff (x=538..645, z=-478..-455)
      [540, -475, 1.25, 1.4, 0.74, 1.1], [552, -472, 0.95, 1.2, 0.64, 1.15],
      [568, -474, 1.3, 1.35, 0.72, 1.1], [578, -476, 0.88, 1.25, 0.62, 1.05],
      [596, -473, 1.15, 1.3, 0.7, 1.2], [604, -470, 1.1, 1.25, 0.68, 1.1],
      [618, -471, 0.92, 1.35, 0.6, 1.0], [624, -468, 1.22, 1.3, 0.72, 1.15],
      [634, -462, 1.05, 1.2, 0.66, 1.1], [644, -456, 1.28, 1.4, 0.75, 1.05],
      // South shore (x=565..635, z=-332..-314)
      [567, -330, 1.18, 1.35, 0.7, 1.1], [576, -328, 0.9, 1.2, 0.64, 1.05],
      [580, -330, 1.25, 1.3, 0.72, 1.15], [592, -327, 0.96, 1.25, 0.62, 1.2],
      [600, -326, 1.15, 1.35, 0.7, 1.1], [612, -322, 1.05, 1.2, 0.66, 1.0],
      [624, -318, 1.3, 1.4, 0.74, 1.15], [634, -315, 0.95, 1.25, 0.64, 1.1],
      // Sackett approaches (x=814..844, z=-408..-344)
      [816, -406, 1.22, 1.35, 0.72, 1.1], [824, -402, 1.2, 1.3, 0.7, 1.15],
      [838, -404, 0.98, 1.25, 0.65, 1.05], [818, -346, 1.15, 1.3, 0.68, 1.2],
      [834, -345, 1.28, 1.4, 0.74, 1.1], [843, -352, 0.94, 1.2, 0.64, 1.0],
    ];
    const boulderInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1, 0),
      mat.gorgeStone,
      shoreBoulderSpecs.length
    );
    boulderInst.castShadow = true;
    boulderInst.receiveShadow = true;
    const bDummy = new THREE.Object3D();
    shoreBoulderSpecs.forEach(([bx, bz, br, sxB, syB, szB], idx) => {
      const by = getH(bx, bz);
      bDummy.position.set(bx, by + br * 0.16, bz);
      bDummy.rotation.set((idx * 0.73) % 1.2, (idx * 1.37) % (Math.PI * 2), (idx * 0.41) % 0.8);
      bDummy.scale.set(br * sxB, br * syB, br * szB);
      bDummy.updateMatrix();
      boulderInst.setMatrixAt(idx, bDummy.matrix);
    });
    boulderInst.instanceMatrix.needsUpdate = true;
    beebe.add(boulderInst);

    for (const [bx, bz, brot] of [
      [566, -476, 0.15],
      [620, -470, -0.18],
      [576, -330, Math.PI + 0.15],
      [604, -326, Math.PI - 0.12],
    ]) {
      addBench(beebe, bx, bz, brot);
    }

    // 4. Continuous terrain-draped crushed-bluestone North Shore loop trail
    //    Connecting Tang Overlook -> Japes Lodge -> North Overlook -> Gazebo -> Sackett Footbridge north bank
    const northTrailPts = [
      [375, -462],
      [418, -468],
      [454, -474],
      [495, -486],
      [528, -483],
      [556, -481],
      [586, -479],
      [612, -477],
      [618, -474],
      [648, -464],
      [690, -451],
      [742, -434],
      [792, -416],
      [824, -405],
      [830, -404],
    ];
    for (let i = 0; i < northTrailPts.length - 1; i++) {
      // Skip segments replaced by elevated timber boardwalks (indices 8 and 12)
      if (i === 8 || i === 12) continue;
      const [x1, z1] = northTrailPts[i];
      const [x2, z2] = northTrailPts[i + 1];
      addTerrainWalkway(beebe, x1, z1, x2, z2, 2.2, mat.bluestone);
    }

    // 5. Two elevated timber boardwalk sections with instanced cedar deck planks, wheel-guard curbs & split-rail fencing
    const addElevatedBoardwalk = (x1, z1, x2, z2, width = 2.45) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const yaw = Math.atan2(dx, dz);
      const ux = dx / len;
      const uz = dz / len;
      const rx = Math.cos(yaw);
      const rz = -Math.sin(yaw);
      const plankStep = 0.28;
      const plankCount = Math.max(8, Math.floor(len / plankStep));
      const plankInst = new THREE.InstancedMesh(new THREE.BoxGeometry(width, 0.08, 0.23), mat.timber, plankCount);
      plankInst.castShadow = true;
      plankInst.receiveShadow = true;
      const bwDummy = new THREE.Object3D();
      for (let i = 0; i < plankCount; i++) {
        const dist = (i + 0.5) * (len / plankCount);
        const px = x1 + ux * dist;
        const pz = z1 + uz * dist;
        const py = getH(px, pz) + 0.62;
        bwDummy.position.set(px, py, pz);
        bwDummy.rotation.set(0, yaw, 0);
        bwDummy.scale.set(1, 1, 1);
        bwDummy.updateMatrix();
        plankInst.setMatrixAt(i, bwDummy.matrix);
      }
      plankInst.instanceMatrix.needsUpdate = true;
      beebe.add(plankInst);

      // Pilings, longitudinal stringers, wheel-guard curbs with instanced iron lag-bolt heads & split-rail cedar fencing
      const bays = Math.max(4, Math.round(len / 3.2));
      const lagBoltPositions = [];
      for (let b = 0; b <= bays; b++) {
        const t = b / bays;
        const px = x1 + dx * t;
        const pz = z1 + dz * t;
        const py = getH(px, pz) + 0.62;
        for (const side of [-1, 1]) {
          const sxP = px + rx * side * (width / 2 - 0.16);
          const szP = pz + rz * side * (width / 2 - 0.16);
          // Grounded timber piling sunk -1.5m into slope
          addBox(beebe, 0.16, 2.15, 0.16, mat.timber, sxP, py - 1.08, szP, true);
          // Split-rail cedar fence post
          addBox(beebe, 0.12, 1.08, 0.12, mat.timber, sxP, py + 0.54, szP, false);
        }
        if (b < bays) {
          const tNext = (b + 1) / bays;
          const nx = x1 + dx * tNext;
          const nz = z1 + dz * tNext;
          const ny = getH(nx, nz) + 0.62;
          const mx = (px + nx) * 0.5;
          const mz = (pz + nz) * 0.5;
          const my = (py + ny) * 0.5;
          const bayLen = Math.hypot(nx - px, nz - pz) + 0.08;
          const tilt = -Math.atan2(ny - py, len / bays);
          for (const side of [-1, 1]) {
            const ox = rx * side * (width / 2 - 0.16);
            const oz = rz * side * (width / 2 - 0.16);
            // Longitudinal stringer & weathered cedar wheel-guard curb + chamfered top cap
            const stringer = addBox(beebe, 0.16, 0.24, bayLen, mat.timber, mx + ox, my - 0.14, mz + oz, false);
            stringer.rotation.set(tilt, yaw, 0, 'YXZ');
            const curb = addBox(beebe, 0.12, 0.12, bayLen, mat.timberWarm, mx + ox, my + 0.1, mz + oz, false);
            curb.rotation.set(tilt, yaw, 0, 'YXZ');
            const curbCap = addBox(beebe, 0.09, 0.04, bayLen, mat.timber, mx + ox, my + 0.175, mz + oz, false);
            curbCap.rotation.set(tilt, yaw, 0, 'YXZ');
            for (const frac of [0.22, 0.5, 0.78]) {
              const bxL = px + (nx - px) * frac + ox;
              const bzL = pz + (nz - pz) * frac + oz;
              const byL = py + (ny - py) * frac + 0.20;
              lagBoltPositions.push([bxL, byL, bzL]);
            }
            // Upper & lower split-rail cedar rails
            for (const railY of [0.58, 0.98]) {
              const rail = addBox(beebe, 0.09, 0.09, bayLen, mat.timberWarm, mx + ox, my + railY, mz + oz, false);
              rail.rotation.set(tilt, yaw, 0, 'YXZ');
            }
          }
        }
      }
      if (lagBoltPositions.length > 0) {
        const lagInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 6), mat.weatherSteel, lagBoltPositions.length);
        const lMat = new THREE.Matrix4();
        for (let i = 0; i < lagBoltPositions.length; i++) {
          lMat.makeTranslation(...lagBoltPositions[i]);
          lagInst.setMatrixAt(i, lMat);
        }
        lagInst.instanceMatrix.needsUpdate = true;
        beebe.add(lagInst);
      }
    };
    addElevatedBoardwalk(618, -474, 648, -464, 2.45); // Steep north bluff boardwalk
    addElevatedBoardwalk(792, -416, 824, -405, 2.45); // Sackett east approach boardwalk

    // 6. Grounded Llenroc stone stairway descending from the north bluff trail toward Japes Lodge
    const stairSteps = 10;
    for (let s = 0; s < stairSteps; s++) {
      const t = s / (stairSteps - 1);
      const stZ = -486.0 + t * 8.6;
      const stY = getH(495, stZ);
      addBox(beebe, 2.8, 0.95, 0.96, mat.llenroc, 495, stY - 0.36, stZ, true);
      for (const side of [-1, 1]) {
        addBox(beebe, 0.38, 1.15, 0.98, mat.llenroc, 495 + side * 1.56, stY - 0.14, stZ, true);
        if (s % 3 === 0 || s === stairSteps - 1) {
          addCyl(beebe, 0.04, 0.045, 0.98, 6, mat.darkBronze, 495 + side * 1.56, stY + 0.92, stZ, false);
        }
      }
    }
    const stTopY = getH(495, -486.0) + 1.38;
    const stBotY = getH(495, -477.4) + 1.38;
    const stRailLen = Math.hypot(8.6, stTopY - stBotY);
    const stTilt = -Math.atan2(stBotY - stTopY, 8.6);
    for (const side of [-1, 1]) {
      const sRail = addBox(beebe, 0.08, 0.08, stRailLen, mat.timberWarm, 495 + side * 1.56, (stTopY + stBotY) / 2, -481.7, false);
      sRail.rotation.x = stTilt;
    }

    // 7. Cornell Botanic Gardens covered trailhead map kiosk beside the North Shore Trailhead (x ≈ 556, z ≈ -479)
    {
      const kx = 556;
      const kz = -479;
      const ky = getH(kx, kz);
      const kiosk = new THREE.Group();
      kiosk.position.set(kx, ky, kz);
      kiosk.rotation.y = 0.12;
      addBox(kiosk, 3.4, 1.4, 2.2, mat.bluestone, 0, -0.62, 0, true);
      for (const [px, pz] of [[-1.35, -0.75], [1.35, -0.75], [-1.35, 0.75], [1.35, 0.75]]) {
        addBox(kiosk, 0.18, 2.95, 0.18, mat.timber, px, 1.38, pz, true);
      }
      addBox(kiosk, 3.5, 0.18, 2.4, mat.timberWarm, 0, 2.86, 0, true);
      addGableRoof(kiosk, 2.6, 1.05, 3.7, mat.slateRoof, 0, 2.95, 0, false);
      // Horizontal timber support rails tying the four outer posts (z=+/-0.75) to the center map board (z=0)
      for (const sx of [-1.35, 1.35]) {
        addBox(kiosk, 0.14, 0.14, 1.56, mat.timberWarm, sx, 1.12, 0, true);
        addBox(kiosk, 0.14, 0.14, 1.56, mat.timberWarm, sx, 2.18, 0, true);
        addBox(kiosk, 0.14, 1.22, 0.16, mat.timber, sx, 1.65, 0, true);
      }
      addBox(kiosk, 2.55, 1.35, 0.18, mat.timber, 0, 1.65, 0, true);
      const mapFront = makeSignPanel(2.3, 1.12, 'CORNELL BOTANIC GARDENS · BEEBE LAKE TRAIL MAP', '#1f3a2b', '#F5EFE0', 512, 224, mat.timberWarm);
      mapFront.position.set(0, 1.65, 0.12);
      kiosk.add(mapFront);
      const mapBack = makeSignPanel(2.3, 1.12, 'BEEBE LAKE LOOP · SACKETT BRIDGE · 1.1 MI', '#1f3a2b', '#F5EFE0', 512, 224, mat.timberWarm);
      mapBack.position.set(0, 1.65, -0.12);
      mapBack.rotation.y = Math.PI;
      kiosk.add(mapBack);
      beebe.add(kiosk);
    }

    group.add(beebe);
    anchors.sackettBridge = new THREE.Vector3(sx, yMid + 2.5, sz);
    anchors.beebeLake = new THREE.Vector3(gx, gy + 2.5, gz);
  }

  // ---------------------------------------------------------------------------
  // 7. NORTH CAMPUS BOWL (x = 610, z = -675 — Curved Limestone Seating Wall
  //    Plaza, Terminal Piers, Wayfinding Plinth, Benches & Period Lamps)
  // ---------------------------------------------------------------------------
  function buildNorthCampusBowl() {
    const cx = 610;
    const cz = -675;
    const cy = getH(cx, cz);

    const bowl = new THREE.Group();
    bowl.name = 'NorthCampusBowl';
    bowl.position.set(cx, cy, cz);

    // Inner curved bluestone promenade path (radius = 34.4, cleanly inset from streetscape wall at radius = 38)
    const walkR = 34.4;
    for (let i = 0; i < 16; i++) {
      const a = -0.68 + (i / 15) * 1.56;
      const wx = Math.cos(a) * walkR;
      const wz = Math.sin(a) * walkR;
      const wy = getH(cx + wx, cz + wz) - cy;
      const seg = addBox(bowl, 2.8, 0.45, 3.85, mat.bluestone, wx, wy - 0.16, wz, true);
      seg.rotation.y = -a;
    }

    // Llenroc & limestone terminal piers with emissive lanterns framing both ends of the seating arc
    for (const a of [-0.76, 0.96]) {
      const px = Math.cos(a) * 38.0;
      const pz = Math.sin(a) * 38.0;
      const py = getH(cx + px, cz + pz) - cy;
      addBox(bowl, 1.35, 2.4, 1.35, mat.llenroc, px, py + 0.65, pz, true);
      addBox(bowl, 1.6, 0.26, 1.6, mat.limestone, px, py + 1.95, pz, true);
      addCyl(bowl, 0.2, 0.25, 0.5, 8, mat.lampGlobe, px, py + 2.32, pz, false);
      addBox(bowl, 0.48, 0.1, 0.48, mat.jetBlack, px, py + 2.62, pz, false);
    }

    // Benches, planters & period lamps along the curved promenade facing the Bowl lawn
    for (const a of [-0.45, 0.12, 0.68]) {
      const bx = Math.cos(a) * 35.8;
      const bz = Math.sin(a) * 35.8;
      addBench(bowl, bx, bz, -a - Math.PI / 2);
    }
    for (const a of [-0.18, 0.42]) {
      const lx = Math.cos(a) * 36.2;
      const lz = Math.sin(a) * 36.2;
      addLampPost(bowl, lx, getH(cx + lx, cz + lz) - cy, lz, 4.2);
    }
    addMonumentSign(bowl, Math.cos(0.1) * 31.0, Math.sin(0.1) * 31.0, -Math.PI / 2 - 0.1, 'NORTH CAMPUS BOWL', '#B31B1B', '#FFFFFF', 3.8);

    group.add(bowl);
    anchors.northCampusBowl = new THREE.Vector3(cx + 30, cy + 4, cz);
  }

  // ---------------------------------------------------------------------------
  // 8. TRIPHAMMER FOOTBRIDGE & BEEBE LAKE DAM OVERLOOK (x = 434, z = -432)
  //    Grounded Llenroc stone overlook terraces, aluminum railings, benches &
  //    historical interpretive plaque framing streetscape's dam & footbridge
  // ---------------------------------------------------------------------------
  function buildTriphammerDamOverlook() {
    const bx = 434;
    const bz = -432;
    const by = getH(bx, bz);

    const overlook = new THREE.Group();
    overlook.name = 'TriphammerDamOverlook';
    overlook.position.set(bx, by, bz);
    overlook.rotation.y = 0.25;

    // West & East Llenroc stone overlook terraces at both ends of the 34m Triphammer Footbridge (z = -5.0)
    const cosR = Math.cos(0.25);
    const sinR = Math.sin(0.25);
    const toWorldXZ = (lx, lz) => [bx + lx * cosR + lz * sinR, bz - lx * sinR + lz * cosR];
    const balusterPositions = [];

    let westTy = 1.48;
    for (const side of [-1, 1]) {
      const tx = side * 19.6;
      const tz = -5.0;
      // Sample all 4 corners + center DEM so retaining plinths penetrate >= 2.5m below every corner (zero floating)
      let minCornerH = Infinity;
      let centerH = getH(...toWorldXZ(tx, tz));
      for (const fx of [-2.8, 0, 2.8]) {
        for (const fz of [-3.2, 0, 3.2]) {
          const h = getH(...toWorldXZ(tx + fx, tz + fz));
          if (h < minCornerH) minCornerH = h;
        }
      }
      // Raise ty to 1.48 so bluestone deck top (ty + 0.37 = 1.85) meets streetscape.js Triphammer Footbridge flush
      const ty = Math.max(centerH - by, 1.48);
      if (side === -1) westTy = ty;

      const plinthBot = minCornerH - by - 2.5;
      const plinthTop = ty + 0.13;
      const plinthH = Math.max(4.4, plinthTop - plinthBot);
      addBox(overlook, 5.4, plinthH, 6.2, mat.llenroc, tx, plinthBot + plinthH / 2, tz, true);
      // Stepped battered stone buttress skirt reinforcing the deep gorge retaining plinth
      addBox(overlook, 6.0, plinthH * 0.52, 6.8, mat.gorgeStone, tx, plinthBot + plinthH * 0.26, tz, false);
      addBox(overlook, 5.7, plinthH * 0.28, 6.5, mat.llenroc, tx, plinthBot + plinthH * 0.52, tz, false);
      // Bluestone terrace deck (top at ty + 0.37 = 1.85 local)
      addBox(overlook, 5.6, 0.24, 6.4, mat.bluestone, tx, ty + 0.25, tz, true);
      // Chamfered limestone water-table coping bands & dark-bronze masonry tie-back star-plates on retaining piers
      addBox(overlook, 5.76, 0.16, 6.56, mat.limestone, tx, ty + 0.08, tz, true);
      addBox(overlook, 6.08, 0.18, 6.88, mat.limestone, tx, plinthBot + plinthH * 0.66, tz, false);
      for (const tieY of [ty - 0.62, ty - 1.55]) {
        for (const tOff of [-1.5, 1.5]) {
          // Falls-facing (+Z) star-plates
          addBox(overlook, 0.24, 0.24, 0.06, mat.darkBronze, tx + tOff, tieY, tz + 3.12, false);
          const starZ = addBox(overlook, 0.24, 0.24, 0.06, mat.darkBronze, tx + tOff, tieY, tz + 3.13, false);
          starZ.rotation.z = Math.PI / 4;
          // Outer gorge (±X) star-plates
          addBox(overlook, 0.06, 0.24, 0.24, mat.darkBronze, tx + side * 2.72, tieY, tz + tOff, false);
          const starX = addBox(overlook, 0.06, 0.24, 0.24, mat.darkBronze, tx + side * 2.73, tieY, tz + tOff, false);
          starX.rotation.x = Math.PI / 4;
        }
      }

      // Stone corner piers at bridge entry crowned with warm bronze cap lanterns & scroll brackets (ty+2.02)
      const pierCagePostGeo = new THREE.BoxGeometry(0.032, 0.34, 0.032);
      const pierLanternCoreGeo = new THREE.CylinderGeometry(0.11, 0.10, 0.28, 8);
      const pierLanternCapGeo = new THREE.ConeGeometry(0.24, 0.16, 4);
      const pierLanternHaloGeo = new THREE.SphereGeometry(0.42, 8, 6);
      const pierScrollGeo = new THREE.TorusGeometry(0.075, 0.018, 6, 10);
      for (const dz of [-2.4, 2.4]) {
        const px = tx - side * 2.1;
        const pz = tz + dz;
        addBox(overlook, 0.95, 1.65, 0.95, mat.llenroc, px, ty + 1.0, pz, true);
        addBox(overlook, 1.15, 0.2, 1.15, mat.limestone, px, ty + 1.9, pz, true);
        addBox(overlook, 0.38, 0.06, 0.38, mat.darkBronze, px, ty + 2.03, pz, false);
        for (const ox of [-0.24, 0.24]) {
          const sc = new THREE.Mesh(pierScrollGeo, mat.darkBronze);
          sc.position.set(px + ox, ty + 2.11, pz);
          overlook.add(sc);
        }
        for (const oz of [-0.24, 0.24]) {
          const sc = new THREE.Mesh(pierScrollGeo, mat.darkBronze);
          sc.position.set(px, ty + 2.11, pz + oz);
          sc.rotation.y = Math.PI / 2;
          overlook.add(sc);
        }
        for (const ox of [-0.13, 0.13]) {
          for (const oz of [-0.13, 0.13]) {
            const cp = new THREE.Mesh(pierCagePostGeo, mat.darkBronze);
            cp.position.set(px + ox, ty + 2.23, pz + oz);
            overlook.add(cp);
          }
        }
        const core = new THREE.Mesh(pierLanternCoreGeo, mat.lampGlobe);
        core.position.set(px, ty + 2.23, pz);
        overlook.add(core);
        const halo = new THREE.Mesh(pierLanternHaloGeo, mat.warmHalo);
        halo.position.set(px, ty + 2.25, pz);
        overlook.add(halo);
        const pCap = new THREE.Mesh(pierLanternCapGeo, mat.darkBronze);
        pCap.position.set(px, ty + 2.47, pz);
        pCap.rotation.y = Math.PI / 4;
        overlook.add(pCap);
      }

      // Brushed non-corrosive aluminum 3-rail safety fencing wrapping falls-facing (+Z) AND outer gorge (±X) edges
      const railYs = [
        [ty + 1.38, 0.09],
        [ty + 1.0, 0.065],
        [ty + 0.64, 0.065],
      ];
      for (const [ry, thick] of railYs) {
        // Falls-facing +Z edge
        addBox(overlook, 5.28, thick, thick, mat.aluminum, tx, ry, tz + 2.95, false);
        // Outer gorge drop-off ±X edge
        addBox(overlook, thick, thick, 5.96, mat.aluminum, tx + side * 2.62, ry, tz, false);
      }
      // Corner & intermediate posts + instanced vertical balusters & cast-aluminum base flange shoes
      const flangePositions = [];
      for (const rx of [-2.62, -0.88, 0.88, 2.62]) {
        addBox(overlook, 0.08, 1.05, 0.08, mat.aluminum, tx + rx, ty + 0.88, tz + 2.95, false);
        flangePositions.push([tx + rx, ty + 0.392, tz + 2.95]);
      }
      for (let bxOff = -2.4; bxOff <= 2.41; bxOff += 0.32) {
        balusterPositions.push([tx + bxOff, ty + 0.88, tz + 2.95]);
      }
      for (const rz of [-2.95, -1.0, 1.0, 2.95]) {
        addBox(overlook, 0.08, 1.05, 0.08, mat.aluminum, tx + side * 2.62, ty + 0.88, tz + rz, false);
        flangePositions.push([tx + side * 2.62, ty + 0.392, tz + rz]);
      }
      for (let bzOff = -2.75; bzOff <= 2.76; bzOff += 0.32) {
        balusterPositions.push([tx + side * 2.62, ty + 0.88, tz + bzOff]);
      }
      const flangeInst = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.15, 0.044, 0.15),
        mat.aluminum,
        flangePositions.length
      );
      const flMat4 = new THREE.Matrix4();
      for (let fi = 0; fi < flangePositions.length; fi++) {
        flMat4.makeTranslation(flangePositions[fi][0], flangePositions[fi][1], flangePositions[fi][2]);
        flangeInst.setMatrixAt(fi, flMat4);
      }
      flangeInst.instanceMatrix.needsUpdate = true;
      overlook.add(flangeInst);

      // Multi-slat overlook bench (with timber armrest caps & lower stretcher bar) & period lamp post
      const b = new THREE.Group();
      b.position.set(tx + side * 0.6, ty + 0.36, tz - 1.6);
      for (let s = 0; s < 3; s++) {
        addBox(b, 1.9, 0.042, 0.13, mat.timberWarm, 0, 0.47, -0.14 + s * 0.155, true);
      }
      for (let k = 0; k < 2; k++) {
        const bSlat = addBox(b, 1.9, 0.14, 0.042, mat.timberWarm, 0, 0.69 + k * 0.17, -0.23 - k * 0.03, true);
        bSlat.rotation.x = -0.18;
      }
      addBox(b, 1.62, 0.042, 0.042, mat.darkBronze, 0, 0.16, -0.02, false);
      for (const sx of [-0.8, 0.8]) {
        addBox(b, 0.08, 0.52, 0.55, mat.darkBronze, sx, 0.24, -0.02, false);
        const bp = addBox(b, 0.055, 0.54, 0.055, mat.darkBronze, sx, 0.68, -0.23, false);
        bp.rotation.x = -0.18;
        addBox(b, 0.05, 0.20, 0.05, mat.darkBronze, sx, 0.58, 0.18, false);
        addBox(b, 0.10, 0.048, 0.54, mat.timberWarm, sx, 0.69, -0.02, false);
      }
      overlook.add(b);
      addLampPost(overlook, tx + side * 2.1, ty + 0.36, tz - 2.3, 3.9);

      // Grounded 4-step bluestone trailhead transition on the east terrace connecting to Beebe Lake loop trail
      if (side === 1) {
        const trailStepCount = 4;
        for (let s = 0; s < trailStepCount; s++) {
          const sz = tz - 3.2 - (s + 0.5) * 0.56;
          const sTop = ty + 0.22 - s * 0.18;
          const sDEM = getH(...toWorldXZ(tx, sz));
          const sBot = Math.min(sDEM - by - 2.0, sTop - 1.4);
          const sH = Math.max(0.8, sTop - sBot);
          addBox(overlook, 3.4, 0.16, 0.58, mat.bluestone, tx, sTop - 0.08, sz, true);
          addBox(overlook, 3.3, sH, 0.56, mat.llenroc, tx, sBot + sH / 2, sz, false);
          addBox(overlook, 3.42, 0.024, 0.055, mat.darkBronze, tx, sTop + 0.012, sz - 0.26, false);
        }
      }
    }

    // Instanced vertical brushed-aluminum balusters for both overlook terraces
    const tripBalInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.032, 0.98, 0.032),
      mat.aluminum,
      balusterPositions.length
    );
    const tbMat4 = new THREE.Matrix4();
    for (let i = 0; i < balusterPositions.length; i++) {
      const [px, py, pz] = balusterPositions[i];
      tbMat4.makeTranslation(px, py, pz);
      tripBalInst.setMatrixAt(i, tbMat4);
    }
    tripBalInst.instanceMatrix.needsUpdate = true;
    overlook.add(tripBalInst);

    // Engraved cast-bronze historical plaque on an angled dark-bronze lectern stand set back at tz + 1.6 (-3.4), clear of railing (-2.05)
    const lecternZ = -5.0 + 1.6;
    const tripPlaqueTex = makeNorthBronzePlaqueTexture('TRIPHAMMER FALLS', 'BEEBE LAKE DAM OVERLOOK', 'EST. 1898');
    const tripPlaqueMat = tripPlaqueTex
      ? new THREE.MeshStandardMaterial({ map: tripPlaqueTex, roughness: 0.42, metalness: 0.58 })
      : mat.darkBronze;
    const tripLectern = new THREE.Group();
    tripLectern.position.set(-19.6, westTy + 1.26, lecternZ);
    tripLectern.rotation.x = -0.35;
    addBox(tripLectern, 2.52, 0.82, 0.06, mat.darkBronze, 0, 0, 0, true);
    const tripFace = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 0.72), tripPlaqueMat);
    tripFace.position.z = 0.036;
    tripLectern.add(tripFace);
    const tripStudGeo = new THREE.CylinderGeometry(0.018, 0.020, 0.022, 8);
    tripStudGeo.rotateX(Math.PI / 2);
    for (const sx of [-1.20, 1.20]) {
      for (const sy of [-0.36, 0.36]) {
        const st = new THREE.Mesh(tripStudGeo, mat.darkBronze);
        st.position.set(sx, sy, 0.034);
        tripLectern.add(st);
      }
    }
    overlook.add(tripLectern);
    for (const sx of [-1.05, 1.05]) {
      addCyl(overlook, 0.045, 0.055, 0.88, 6, mat.darkBronze, -19.6 + sx, westTy + 0.80, lecternZ, false);
      addBox(overlook, 0.18, 0.06, 0.18, mat.darkBronze, -19.6 + sx, westTy + 0.39, lecternZ, false);
    }

    group.add(overlook);
    anchors.triphammerOverlook = new THREE.Vector3(bx, by + 4, bz - 5);
  }

  // ---------------------------------------------------------------------------
  // 9. GANEDAGO HALL (2022 NCRE — West & East Wings Courtyard & Entrances)
  // ---------------------------------------------------------------------------
  function buildGanedagoHall() {
    const cx = 442.0;
    const cz = -912.0;
    const cy = getH(cx, cz);

    const ganedago = new THREE.Group();
    ganedago.name = 'GanedagoHallDetails';
    ganedago.position.set(cx, cy, cz);

    function addCanopyEntry(wx, wz, rotY, label, width = 7.4) {
      const lx = wx - cx;
      const lz = wz - cz;
      const ey = getH(wx, wz) - cy;
      const ent = new THREE.Group();
      ent.position.set(lx, ey, lz);
      ent.rotation.y = rotY;
      addBox(ent, width, 0.34, 3.2, mat.darkBronze, 0, 3.85, 1.6, true);
      addBox(ent, width - 0.3, 0.14, 3.0, mat.terracotta, 0, 3.64, 1.6, false);
      for (const sx of [-width / 2 + 0.45, width / 2 - 0.45]) {
        addCyl(ent, 0.11, 0.11, 3.85, 8, mat.darkBronze, sx, 1.9, 3.0, true);
      }
      addBox(ent, 3.4, 2.75, 0.22, mat.darkGlass, 0, 1.88, 0.14, false);
      for (const dx of [-0.85, 0, 0.85]) {
        addBox(ent, 0.08, 2.8, 0.28, mat.darkBronze, dx, 1.88, 0.18, false);
      }
      addBox(ent, width + 0.3, 0.72, 3.1, mat.bluestone, 0, 0.16, 1.55, true);
      addStoop(ent, 0, 0, 3.1, 0, 4.2, mat.bluestone, mat.steel);
      const sign = makeSignPanel(4.8, 0.6, label, '#2B2B2B', '#FFFFFF', 448, 56, mat.darkBronze);
      sign.position.set(0, 4.35, 3.24);
      ent.add(sign);
      ganedago.add(ent);
    }

    // West Wing east-facing courtyard entrance + East Wing south & west courtyard entrances
    addCanopyEntry(401.4, -891.0, 1.55, 'GANEDAGO HALL · WEST', 7.2);
    addCanopyEntry(456.2, -925.1, -0.04, 'GANEDAGO HALL · EAST', 7.6);
    addCanopyEntry(478.2, -906.0, -Math.PI / 2, 'GANEDAGO HALL', 6.4);

    // Central bluestone courtyard gathering terrace, monument sign, planters, benches, bike racks & lamps
    addBox(ganedago, 11.5, 1.2, 11.5, mat.bluestone, 0, -0.52, 0, true);
    addBox(ganedago, 12.1, 0.2, 12.1, mat.limestone, 0, -0.02, 0, false);
    addMonumentSign(ganedago, -16.0, -2.0, 0.2, 'GANEDAGO HALL', '#2B2B2B', '#FFFFFF', 4.0);
    addBikeRackRow(ganedago, -24.0, 10.0, Math.PI / 2, 8);
    addBikeRackRow(ganedago, 24.0, -4.0, 0, 8);
    for (const [px, pz] of [[-5.6, -5.6], [5.6, -5.6], [-5.6, 5.6], [5.6, 5.6]]) {
      addPlanter(ganedago, px, pz, 0, 1.6, 1.6);
    }
    addBench(ganedago, 0, -6.8, 0);
    addBench(ganedago, 0, 6.8, Math.PI);
    addBench(ganedago, -6.8, 0, Math.PI / 2);
    addLampPost(ganedago, -7.4, getH(cx - 7.4, cz - 7.4) - cy, -7.4, 4.2);
    addLampPost(ganedago, 7.4, getH(cx + 7.4, cz + 7.4) - cy, 7.4, 4.2);

    group.add(ganedago);
    anchors.ganedagoHall = new THREE.Vector3(cx, cy + 10, cz);
  }

  // ---------------------------------------------------------------------------
  // 10. HIGH RISE 5 & GEORGE JAMESON HALL (1972 HOK Towers — Entrances & Plazas)
  // ---------------------------------------------------------------------------
  function buildHighRise5AndJameson() {
    const hrGroup = new THREE.Group();
    hrGroup.name = 'HighRise5AndJamesonDetails';

    function addTowerEntry(wx, wz, rotY, label, signX, signZ, signRot) {
      const ty = getH(wx, wz);
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const ent = new THREE.Group();
      ent.position.set(wx, ty, wz);
      ent.rotation.y = rotY;
      // 1970s HOK precast-concrete & dark-bronze cantilevered entrance canopy
      addBox(ent, 8.0, 0.44, 3.5, mat.exposedConcrete, 0, 4.05, 1.75, true);
      addBox(ent, 8.15, 0.16, 3.65, mat.darkBronze, 0, 4.32, 1.75, false);
      for (const sx of [-3.5, 3.5]) {
        const colWx = wx + sx * cosR + 3.25 * sinR;
        const colWz = wz - sx * sinR + 3.25 * cosR;
        const colBot = Math.min(0, getH(colWx, colWz) - 0.45 - ty);
        const colH = 4.0 - colBot;
        addBox(ent, 0.34, colH, 0.34, mat.exposedConcrete, sx, colBot + colH * 0.5, 3.25, true);
      }
      // Recessed double glass lobby doors
      addBox(ent, 4.0, 2.9, 0.24, mat.darkGlass, 0, 1.95, 0.15, false);
      for (const dx of [-1.0, 0, 1.0]) {
        addBox(ent, 0.09, 2.95, 0.3, mat.darkBronze, dx, 1.95, 0.19, false);
      }
      const minSlabH = Math.min(
        ...[[-4.1, 0], [4.1, 0], [-4.1, 3.4], [4.1, 3.4], [0, 1.7]].map(
          ([lx, lz]) => getH(wx + lx * cosR + lz * sinR, wz - lx * sinR + lz * cosR)
        )
      );
      const slabTop = 0.52;
      const slabBot = Math.min(-0.2, minSlabH - 0.65 - ty);
      const slabH = slabTop - slabBot;
      addBox(ent, 8.2, slabH, 3.4, mat.concrete, 0, slabBot + slabH * 0.5, 1.7, true);
      addStoop(ent, 0, 0, 3.4, 0, 4.4, mat.bluestone, mat.steel);
      const fascia = makeSignPanel(5.0, 0.65, label, '#B31B1B', '#FFFFFF', 448, 56, mat.exposedConcrete);
      fascia.position.set(0, 4.78, 3.6);
      ent.add(fascia);
      hrGroup.add(ent);

      addMonumentSign(hrGroup, signX, signZ, signRot, label, '#B31B1B', '#FFFFFF', 3.8);
    }

    // High Rise 5 — south main lobby entrance (cleanly clear of sector_19 SE pergola at 661.8,-894.5)
    addTowerEntry(646.2, -889.3, 0.28, 'HIGH RISE 5', 639.0, -878.5, 0.25);
    addBikeRackRow(hrGroup, 634.5, -884.5, 0.28, 8);
    addBench(hrGroup, 645.0, -880.5, Math.PI + 0.28);
    addPlanter(hrGroup, 641.5, -884.5, 0.28, 1.6, 1.6);

    // George Jameson Hall — east main lobby entrance facing RPCC across Northcross Rd
    addTowerEntry(539.2, -856.2, 1.92, 'GEORGE JAMESON HALL', 546.5, -846.5, 1.55);
    addBikeRackRow(hrGroup, 544.5, -864.5, 1.92, 8);
    addBench(hrGroup, 545.5, -854.5, -1.22);
    addPlanter(hrGroup, 543.2, -851.2, 1.92, 1.6, 1.6);
    addLampPost(hrGroup, 547.2, getH(547.2, -858.0), -858.0, 4.2);

    group.add(hrGroup);
    anchors.highRise5 = new THREE.Vector3(641.9, getH(641.9, -903.8) + 16, -903.8);
    anchors.jamesonHall = new THREE.Vector3(524.7, getH(524.7, -853.0) + 14, -853.0);
  }

  // ---------------------------------------------------------------------------
  // 11. LOW RISES 6, 7, 9 (JAM) & 10 (UJAMAA) — Courtyard Entrances & Signage
  // ---------------------------------------------------------------------------
  function buildLowRisesRefinements() {
    const lrGroup = new THREE.Group();
    lrGroup.name = 'LowRisesDetails';

    const specs = [
      { wx: 679.9, wz: -908.4, rotY: -0.35, label: 'LOW RISE 6', sx: 674.5, sz: -901.5, srot: -0.35 },
      { wx: 776.1, wz: -888.6, rotY: 1.23, label: 'LOW RISE 7', sx: 782.5, sz: -885.0, srot: 1.23 },
      { wx: 685.2, wz: -761.0, rotY: -0.35, label: 'JUST ABOUT MUSIC · LOW RISE 9', sx: 680.0, sz: -754.2, srot: -0.35 },
      { wx: 637.3, wz: -794.9, rotY: -0.35, label: 'UJAMAA · LOW RISE 10', sx: 632.0, sz: -788.0, srot: -0.35 },
    ];

    for (const sp of specs) {
      const ey = getH(sp.wx, sp.wz);
      const cosR = Math.cos(sp.rotY);
      const sinR = Math.sin(sp.rotY);
      const ent = new THREE.Group();
      ent.position.set(sp.wx, ey, sp.wz);
      ent.rotation.y = sp.rotY;
      // 1975 Low Rise precast concrete & dark-bronze entry canopy + double glass doors + stoop
      addBox(ent, 6.4, 0.36, 2.9, mat.exposedConcrete, 0, 3.65, 1.45, true);
      addBox(ent, 6.52, 0.14, 3.02, mat.darkBronze, 0, 3.88, 1.45, false);
      for (const px of [-2.8, 2.8]) {
        const colWx = sp.wx + px * cosR + 2.7 * sinR;
        const colWz = sp.wz - px * sinR + 2.7 * cosR;
        const colBot = Math.min(0, getH(colWx, colWz) - 0.45 - ey);
        const colH = 3.6 - colBot;
        addBox(ent, 0.28, colH, 0.28, mat.exposedConcrete, px, colBot + colH * 0.5, 2.7, true);
      }
      addBox(ent, 3.2, 2.65, 0.22, mat.darkGlass, 0, 1.82, 0.14, false);
      for (const dx of [-0.8, 0, 0.8]) {
        addBox(ent, 0.08, 2.7, 0.28, mat.darkBronze, dx, 1.82, 0.18, false);
      }
      const minSlabH = Math.min(
        ...[[-3.3, 0], [3.3, 0], [-3.3, 2.8], [3.3, 2.8], [0, 1.4]].map(
          ([lx, lz]) => getH(sp.wx + lx * cosR + lz * sinR, sp.wz - lx * sinR + lz * cosR)
        )
      );
      const slabTop = 0.48;
      const slabBot = Math.min(-0.2, minSlabH - 0.65 - ey);
      const slabH = slabTop - slabBot;
      addBox(ent, 6.6, slabH, 2.8, mat.concrete, 0, slabBot + slabH * 0.5, 1.4, true);
      addStoop(ent, 0, 0, 2.8, 0, 3.8, mat.bluestone, mat.steel);
      lrGroup.add(ent);

      addMonumentSign(lrGroup, sp.sx, sp.sz, sp.srot, sp.label, '#B31B1B', '#FFFFFF', 4.0);
      const bx = sp.wx + Math.sin(sp.rotY) * 5.8 + Math.cos(sp.rotY) * 4.5;
      const bz = sp.wz + Math.cos(sp.rotY) * 5.8 - Math.sin(sp.rotY) * 4.5;
      addBikeRackRow(lrGroup, bx, bz, sp.rotY, 6);
      const benchX = sp.wx + Math.sin(sp.rotY) * 6.2 - Math.cos(sp.rotY) * 4.2;
      const benchZ = sp.wz + Math.cos(sp.rotY) * 6.2 + Math.sin(sp.rotY) * 4.2;
      addBench(lrGroup, benchX, benchZ, sp.rotY + Math.PI);
    }

    group.add(lrGroup);
    anchors.lowRises = new THREE.Vector3(700.6, getH(700.6, -924.1) + 10, -924.1);
  }

  // ---------------------------------------------------------------------------
  // 12. TOWNHOUSE COMMUNITY (224 Jessup Rd — Paired 2-Story Gabled Apartments
  //     & Community Center north of RPCC / High Rise 5)
  // ---------------------------------------------------------------------------
  function buildTownhouseCommunity() {
    const cx = 590.0;
    const cz = -962.0;
    const cy = getH(cx, cz);

    const th = new THREE.Group();
    th.name = 'TownhouseCommunity';
    th.position.set(cx, cy, cz);

    function addTownhouseRow(lx, lz, rotY, units = 4) {
      const row = new THREE.Group();
      const unitW = 6.2;
      const totalW = units * unitW;
      const depth = 9.2;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      let minCornerH = Infinity;
      let maxCornerH = -Infinity;
      for (const sx of [-totalW / 2, totalW / 2]) {
        for (const sz of [-depth / 2, depth / 2]) {
          const wx = cx + lx + sx * cosR + sz * sinR;
          const wz = cz + lz - sx * sinR + sz * cosR;
          const h = getH(wx, wz);
          if (h < minCornerH) minCornerH = h;
          if (h > maxCornerH) maxCornerH = h;
        }
      }
      const floorWorldY = maxCornerH + 0.15;
      const ry = floorWorldY - cy;
      row.position.set(lx, ry, lz);
      row.rotation.y = rotY;
      // Sloped concrete foundation extending down to minCornerH - 1.0 + warm brick lower story + clapboard upper story
      const foundTop = 0.30;
      const foundBot = (minCornerH - 1.0) - floorWorldY;
      const foundH = foundTop - foundBot;
      addBox(row, totalW + 0.4, foundH, depth + 0.4, mat.concrete, 0, (foundTop + foundBot) * 0.5, 0, true);
      addBox(row, totalW, 3.2, depth, mat.brickWarm, 0, 1.9, 0, true);
      addBox(row, totalW + 0.16, 0.22, depth + 0.16, mat.precastTrim, 0, 3.55, 0, false);
      addBox(row, totalW, 2.8, depth, mat.offWhite, 0, 5.05, 0, true);
      // Pitched slate gable roof
      addGableRoof(row, depth + 0.9, 2.8, totalW + 0.8, mat.slateRoof, 0, 6.45, 0, false);
      // Individual townhouse unit doors, pitched entry canopies & 6-over-6 windows
      for (let u = 0; u < units; u++) {
        const ux = -totalW / 2 + (u + 0.5) * unitW;
        // Front (+Z) door + small timber porch canopy + locally DEM-grounded concrete step
        addBox(row, 1.15, 2.2, 0.16, mat.timber, ux - 1.35, 1.4, depth / 2 + 0.05, false);
        addBox(row, 1.9, 0.16, 1.15, mat.slateRoof, ux - 1.35, 2.72, depth / 2 + 0.55, true);
        const stepLx = ux - 1.35;
        const stepLz = depth / 2 + 0.55;
        const stepWx = cx + lx + stepLx * cosR + stepLz * sinR;
        const stepWz = cz + lz - stepLx * sinR + stepLz * cosR;
        const stepLocalDem = getH(stepWx, stepWz) - floorWorldY;
        const stepTop = Math.max(0.30, stepLocalDem + 0.25);
        const stepBot = stepLocalDem - 0.60;
        const stepH = stepTop - stepBot;
        addBox(row, 1.8, stepH, 1.1, mat.concrete, stepLx, (stepTop + stepBot) * 0.5, stepLz, true);
        // Front ground & upper windows
        addBox(row, 1.4, 1.35, 0.14, mat.warmWindow, ux + 1.1, 1.9, depth / 2 + 0.06, false);
        addBox(row, 0.08, 1.4, 0.18, mat.crispWhite, ux + 1.1, 1.9, depth / 2 + 0.09, false);
        for (const wx of [-1.25, 1.25]) {
          addBox(row, 1.25, 1.35, 0.14, mat.warmWindow, ux + wx, 5.05, depth / 2 + 0.06, false);
          addBox(row, 0.08, 1.4, 0.18, mat.crispWhite, ux + wx, 5.05, depth / 2 + 0.09, false);
          addBox(row, 1.25, 1.35, 0.14, mat.warmWindow, ux + wx, 5.05, -depth / 2 - 0.06, false);
        }
      }
      th.add(row);
    }

    // Terrain-draped grassy quad lawn pad following the E-W DEM slope across 82m x 54m
    const lawnGeo = new THREE.PlaneGeometry(82.0, 54.0, 16, 12);
    lawnGeo.rotateX(-Math.PI / 2);
    const lawnPos = lawnGeo.attributes.position;
    for (let i = 0; i < lawnPos.count; i++) {
      const vx = lawnPos.getX(i);
      const vz = lawnPos.getZ(i);
      lawnPos.setY(i, getH(cx + vx, cz + 2.0 + vz) - cy + 0.05);
    }
    lawnPos.needsUpdate = true;
    lawnGeo.computeVertexNormals();
    const lawnMesh = new THREE.Mesh(lawnGeo, mat.pineGreen);
    lawnMesh.position.set(0, 0, 2.0);
    lawnMesh.receiveShadow = true;
    th.add(lawnMesh);

    // Two paired townhouse clusters (Units A–D west quad, Units E–H east quad)
    addTownhouseRow(-24.0, -10.0, 0, 4);
    addTownhouseRow(-24.0, 8.5, Math.PI, 4);
    addTownhouseRow(24.0, -10.0, 0, 4);
    addTownhouseRow(24.0, 8.5, Math.PI, 4);

    // Townhouse Community Center pavilion between the quads facing south toward Jessup Rd
    let ccMinH = Infinity;
    let ccMaxH = -Infinity;
    for (const sx of [-7.0, 7.0]) {
      for (const sz of [-4.6, 4.6]) {
        const h = getH(cx + sx, cz + 18.0 + sz);
        if (h < ccMinH) ccMinH = h;
        if (h > ccMaxH) ccMaxH = h;
      }
    }
    const ccFloorWorldY = ccMaxH + 0.15;
    const ccY = ccFloorWorldY - cy;
    const cc = new THREE.Group();
    cc.position.set(0, ccY, 18.0);
    const ccFoundTop = 0.30;
    const ccFoundBot = (ccMinH - 1.0) - ccFloorWorldY;
    const ccFoundH = ccFoundTop - ccFoundBot;
    addBox(cc, 14.4, ccFoundH, 9.6, mat.concrete, 0, (ccFoundTop + ccFoundBot) * 0.5, 0, true);
    addBox(cc, 14.0, 4.0, 9.2, mat.brickRed, 0, 2.3, 0, true);
    addGableRoof(cc, 10.0, 2.6, 14.6, mat.slateRoof, 0, 4.3, 0, false);
    addBox(cc, 4.6, 2.7, 0.22, mat.atriumGlass, 0, 1.75, 4.62, false);
    addBox(cc, 5.6, 0.28, 2.2, mat.darkBronze, 0, 3.35, 5.5, true);
    addStoop(cc, 0, 0, 5.0, 0, 3.6, mat.bluestone, mat.steel);
    th.add(cc);

    addMonumentSign(th, 0, 26.0, 0, 'TOWNHOUSE COMMUNITY', '#B31B1B', '#FFFFFF', 4.4);
    addPicnicTable(th, -24.0, -0.8, 0);
    addPicnicTable(th, 24.0, -0.8, 0);
    addBench(th, -9.5, 22.0, 0);
    addBench(th, 9.5, 22.0, 0);
    addLampPost(th, -10.5, getH(cx - 10.5, cz + 15.0) - cy, 15.0, 4.2);
    addLampPost(th, 10.5, getH(cx + 10.5, cz + 15.0) - cy, 15.0, 4.2);

    group.add(th);
    anchors.townhouseCommunity = new THREE.Vector3(cx, cy + 8, cz);
  }

  // ---------------------------------------------------------------------------
  // 13. HELEN NEWMAN HALL (1963 Gym, 25-Yard Pool & Fitness Center —
  //     North Main Entrance Canopy, Grand Wide Steps, Ramp & Pool Clerestory)
  // ---------------------------------------------------------------------------
  function buildHelenNewmanHall() {
    const wx = 595.1;
    const wz = -568.6; // North facade facing Rawlings Green & Cradit Farm Dr
    const wy = getH(wx, wz);

    const hn = new THREE.Group();
    hn.name = 'HelenNewmanHallDetails';
    hn.position.set(wx, wy, wz);

    // North-facing main gym & pool entrance (local -Z is outward north)
    const ent = new THREE.Group();
    ent.rotation.y = Math.PI;
    // Wide mid-century cantilevered precast-concrete & dark-bronze entrance canopy
    addBox(ent, 13.6, 0.52, 4.6, mat.precastTrim, 0, 4.65, 2.3, true);
    addBox(ent, 13.8, 0.18, 4.75, mat.darkBronze, 0, 4.96, 2.3, false);
    for (const cx of [-6.0, -2.0, 2.0, 6.0]) {
      addCyl(ent, 0.16, 0.16, 4.6, 8, mat.darkBronze, cx, 2.35, 4.2, true);
    }
    // Wide glazed lobby vestibule & triple double-door entry bays
    addBox(ent, 9.8, 3.6, 0.28, mat.atriumGlass, 0, 2.35, 0.16, false);
    for (const dx of [-4.8, -2.4, 0, 2.4, 4.8]) {
      addBox(ent, 0.12, 3.65, 0.34, mat.darkBronze, dx, 2.35, 0.2, false);
    }
    addBox(ent, 9.8, 0.14, 0.34, mat.darkBronze, 0, 3.15, 0.2, false);

    // Elevated bluestone entry terrace + grand 5-step wide concrete/bluestone steps + brushed-steel railings
    addBox(ent, 15.2, 1.6, 4.8, mat.concrete, 0, -0.05, 2.4, true);
    addBox(ent, 15.4, 0.2, 5.0, mat.bluestone, 0, 0.78, 2.4, true);
    for (let s = 0; s < 5; s++) {
      const stepH = 0.16 * (5 - s);
      addBox(ent, 11.4 - s * 0.15, stepH + 0.9, 0.44, mat.bluestone, 0, stepH / 2 - 0.45, 5.05 + s * 0.44, true);
    }
    for (const rx of [-5.4, 0, 5.4]) {
      const rail = addBox(ent, 0.06, 0.06, 2.35, mat.steel, rx, 1.38, 6.0, false);
      rail.rotation.x = 0.33;
      addCyl(ent, 0.028, 0.028, 0.95, 6, mat.steel, rx, 1.25, 4.9, false);
      addCyl(ent, 0.028, 0.028, 0.95, 6, mat.steel, rx, 0.55, 7.1, false);
    }
    // Accessible side concrete ramp walk with solid concrete retaining skirt & seated handrail posts
    const ramp = addBox(ent, 7.2, 0.35, 1.8, mat.concrete, 10.6, 0.32, 3.5, true);
    ramp.rotation.z = -0.11;
    let minRampGround = Infinity;
    for (const rlx of [7.0, 10.6, 14.2]) {
      for (const rlz of [2.6, 3.5, 4.4]) {
        const gh = getH(wx - rlx, wz - rlz) - wy;
        if (gh < minRampGround) minRampGround = gh;
      }
    }
    const rampSkirtBot = minRampGround - 0.6;
    const skirtSegs = 6;
    const skirtSegW = 7.2 / skirtSegs;
    for (let i = 0; i < skirtSegs; i++) {
      const slx = 7.0 + (i + 0.5) * skirtSegW;
      const skirtTop = 0.32 - (slx - 10.6) * Math.sin(0.11) - 0.06;
      const skirtH = Math.max(0.2, skirtTop - rampSkirtBot);
      addBox(ent, skirtSegW + 0.04, skirtH, 1.74, mat.concrete, slx, rampSkirtBot + skirtH * 0.5, 3.5, true);
    }
    const rampRail = addBox(ent, 7.2, 0.06, 0.06, mat.steel, 10.6, 1.28, 4.35, false);
    rampRail.rotation.z = -0.11;
    for (const postX of [7.2, 9.4, 11.8, 14.0]) {
      const surfY = 0.32 - (postX - 10.6) * Math.sin(0.11) + 0.14;
      const railY = 1.28 - (postX - 10.6) * Math.sin(0.11);
      const postH = railY - surfY;
      addCyl(ent, 0.028, 0.028, postH, 6, mat.steel, postX, surfY + postH * 0.5, 4.35, false);
    }

    const sign = makeSignPanel(6.0, 0.78, 'HELEN NEWMAN HALL · GYM & POOL', '#B31B1B', '#FFFFFF', 512, 64, mat.precastTrim);
    sign.position.set(0, 5.48, 4.7);
    ent.add(sign);
    hn.add(ent);

    // Glazed pool-wing clerestory ribbon nestled cleanly below Helen Newman's roof cornice
    for (let k = -2; k <= 2; k++) {
      if (k === 0) continue;
      addBox(hn, 4.2, 1.8, 0.18, mat.atriumGlass, k * 12.0, 6.2, -0.14, false);
      addBox(hn, 4.4, 0.14, 0.24, mat.precastTrim, k * 12.0, 5.25, -0.16, false);
    }

    // Monument sign, planters, bike racks, benches & period lamps along the north entry plaza
    addMonumentSign(hn, -11.5, -10.5, Math.PI, 'HELEN NEWMAN HALL', '#B31B1B', '#FFFFFF', 4.0);
    addPlanter(hn, -8.8, -4.8, 0, 1.8, 1.8);
    addPlanter(hn, 8.8, -4.8, 0, 1.8, 1.8);
    addBikeRackRow(hn, -18.0, -7.5, 0, 10);
    addBikeRackRow(hn, 18.5, -7.5, 0, 8);
    addBench(hn, -12.5, -6.5, Math.PI);
    addBench(hn, 12.5, -6.5, Math.PI);
    addLampPost(hn, -9.2, getH(wx - 9.2, wz - 9.5) - wy, -9.5, 4.2);
    addLampPost(hn, 9.2, getH(wx + 9.2, wz - 9.5) - wy, -9.5, 4.2);

    group.add(hn);
    anchors.helenNewmanHall = new THREE.Vector3(wx, wy + 10, wz + 14);
  }

  // ---------------------------------------------------------------------------
  // 14. JESSUP FIELD (x = 835.7, z = -902.9 — Regulation Soccer Goals,
  //     Chalk Pitch Markings, Aluminum Bleachers & Team Benches)
  // ---------------------------------------------------------------------------
  function buildJessupField() {
    const fx = 835.7;
    const fz = -880.0;
    const fy = getH(fx, fz);

    const field = new THREE.Group();
    field.name = 'JessupField';
    field.position.set(fx, fy, fz);

    const halfW = 28.0; // 56m wide E-W
    const halfL = 30.0; // 60m long N-S (100% within green campus terrain z_min = -911.3)

    // Ground-hugging white chalk line helper
    function addChalkSeg(x1, z1, x2, z2, steps = 8) {
      for (let i = 0; i < steps; i++) {
        const t0 = i / steps;
        const t1 = (i + 1) / steps;
        const ax = x1 + (x2 - x1) * t0;
        const az = z1 + (z2 - z1) * t0;
        const bx = x1 + (x2 - x1) * t1;
        const bz = z1 + (z2 - z1) * t1;
        const mx = (ax + bx) / 2;
        const mz = (az + bz) / 2;
        const my = getH(fx + mx, fz + mz) - fy + 0.08;
        const len = Math.hypot(bx - ax, bz - az) + 0.05;
        const seg = addBox(field, 0.24, 0.05, len, mat.crispWhite, mx, my, mz, false);
        seg.rotation.y = Math.atan2(bx - ax, bz - az);
      }
    }

    // Perimeter touchlines, goal lines, halfway line & penalty boxes
    addChalkSeg(-halfW, -halfL, halfW, -halfL, 6);
    addChalkSeg(-halfW, halfL, halfW, halfL, 6);
    addChalkSeg(-halfW, -halfL, -halfW, halfL, 10);
    addChalkSeg(halfW, -halfL, halfW, halfL, 10);
    addChalkSeg(-halfW, 0, halfW, 0, 6);
    for (const s of [-1, 1]) {
      const gz = s * halfL;
      const pz = s * (halfL - 14.5);
      addChalkSeg(-16.5, pz, 16.5, pz, 4);
      addChalkSeg(-16.5, gz, -16.5, pz, 3);
      addChalkSeg(16.5, gz, 16.5, pz, 3);
    }
    // Center circle (16 segments)
    const circleR = 9.15;
    for (let i = 0; i < 16; i++) {
      const a0 = (i / 16) * Math.PI * 2;
      const a1 = ((i + 1) / 16) * Math.PI * 2;
      addChalkSeg(Math.cos(a0) * circleR, Math.sin(a0) * circleR, Math.cos(a1) * circleR, Math.sin(a1) * circleR, 1);
    }

    // Regulation soccer goals at north (-halfL) & south (+halfL) ends
    const netMat = mat.mistMat;
    for (const side of [-1, 1]) {
      const gz = side * halfL;
      const gy = getH(fx, fz + gz) - fy;
      const goal = new THREE.Group();
      goal.position.set(0, gy, gz);
      if (side === -1) goal.rotation.y = Math.PI; // back net extends outward from field
      const gw = 7.32;
      const gh = 2.44;
      const gd = 2.1;
      // White aluminum goalposts, crossbar & rear ground bar
      for (const px of [-gw / 2, gw / 2]) {
        addCyl(goal, 0.075, 0.075, gh + 0.5, 8, mat.crispWhite, px, gh / 2 - 0.2, 0, true);
        addCyl(goal, 0.055, 0.055, gd, 6, mat.crispWhite, px, 0.06, gd / 2, false).rotation.x = Math.PI / 2;
        const stay = addCyl(goal, 0.05, 0.05, Math.hypot(gh, gd), 6, mat.crispWhite, px, gh / 2, gd / 2, false);
        stay.rotation.x = -Math.atan2(gd, gh);
      }
      addCyl(goal, 0.075, 0.075, gw + 0.14, 8, mat.crispWhite, 0, gh, 0, true).rotation.z = Math.PI / 2;
      addCyl(goal, 0.055, 0.055, gw, 6, mat.crispWhite, 0, 0.06, gd, false).rotation.z = Math.PI / 2;
      // Semi-transparent goal netting (back, top, and both side panels)
      const backNet = new THREE.Mesh(new THREE.PlaneGeometry(gw, Math.hypot(gh, gd)), netMat);
      backNet.position.set(0, gh / 2, gd / 2);
      backNet.rotation.x = -Math.atan2(gd, gh);
      backNet.material.side = THREE.DoubleSide;
      goal.add(backNet);
      for (const px of [-gw / 2, gw / 2]) {
        const sideNet = new THREE.Mesh(new THREE.PlaneGeometry(gd, gh), netMat);
        sideNet.position.set(px, gh / 2, gd / 2);
        sideNet.rotation.y = Math.PI / 2;
        goal.add(sideNet);
      }
      field.add(goal);
    }

    // Two 4-tier aluminum spectator bleachers along the west sideline (facing east onto Jessup Field)
    for (const bz of [-16.0, 16.0]) {
      const bx = -40.5;
      const by = getH(fx + bx, fz + bz) - fy;
      const bl = new THREE.Group();
      bl.position.set(bx, by, bz);
      bl.rotation.y = Math.PI / 2; // faces +X (east onto field)
      const bLen = 14.0;
      // Concrete grounding pad sunk 1.2m
      addBox(bl, bLen + 0.8, 1.3, 4.2, mat.concrete, 0, -0.6, -0.8, true);
      // 4 tiered aluminum seat & footboard planks + dark-bronze frame A-legs
      for (let tier = 0; tier < 4; tier++) {
        const ty = 0.52 + tier * 0.44;
        const tz = 0.85 - tier * 0.72;
        addBox(bl, bLen, 0.09, 0.34, mat.aluminum, 0, ty, tz, true);
        addBox(bl, bLen, 0.07, 0.28, mat.steel, 0, ty - 0.24, tz + 0.32, false);
      }
      for (const lx of [-bLen / 2 + 0.8, -bLen / 6, bLen / 6, bLen / 2 - 0.8]) {
        for (let tier = 0; tier < 4; tier++) {
          const ty = 0.52 + tier * 0.44;
          const tz = 0.85 - tier * 0.72;
          addBox(bl, 0.1, ty + 0.3, 0.1, mat.darkBronze, lx, (ty - 0.3) / 2, tz, false);
        }
      }
      // Rear safety guardrail on top tier
      addBox(bl, bLen, 0.08, 0.08, mat.aluminum, 0, 2.75, -1.65, false);
      addBox(bl, bLen, 0.06, 0.06, mat.aluminum, 0, 2.25, -1.65, false);
      for (const lx of [-bLen / 2 + 0.5, 0, bLen / 2 - 0.5]) {
        addBox(bl, 0.08, 1.1, 0.08, mat.darkBronze, lx, 2.25, -1.65, false);
      }
      field.add(bl);
    }

    // Team benches along the east sideline & monument sign + corner path lamps
    addBench(field, 33.5, -10.0, -Math.PI / 2);
    addBench(field, 33.5, 10.0, -Math.PI / 2);
    addMonumentSign(field, -38.5, 36.0, -Math.PI / 4, 'JESSUP FIELD', '#B31B1B', '#FFFFFF', 3.8);
    addLampPost(field, -36.5, getH(fx - 36.5, fz - 34.0) - fy, -34.0, 4.5);
    addLampPost(field, -36.5, getH(fx - 36.5, fz + 34.0) - fy, 34.0, 4.5);

    group.add(field);
    anchors.jessupField = new THREE.Vector3(fx, fy + 6, fz);
  }

  // ---------------------------------------------------------------------------
  // 15. ECOLOGY HOUSE & NORTH CAMPUS WOODS EDGE (x = 858..880, z = -904..-822)
  //     Woodland trailhead kiosk, timber boardwalk path, mixed pine/hardwood edge,
  //     rustic benches, glacial boulders & Sapsucker Woods corridor markers
  // ---------------------------------------------------------------------------
  function buildEcologyWoodsEdge() {
    const wx = 860.0;
    const wz = -864.0;
    const wy = getH(wx, wz);

    const woods = new THREE.Group();
    woods.name = 'EcologyHouseWoodsEdge';
    woods.position.set(wx, wy, wz);

    // Timber-framed trailhead kiosk at south entry of North Campus Woods (world 858, -836)
    const kx = -2.0;
    const kz = 28.0;
    const ky = getH(wx + kx, wz + kz) - wy;
    const kiosk = new THREE.Group();
    kiosk.position.set(kx, ky, kz);
    kiosk.rotation.y = -Math.PI / 2 + 0.15;
    addBox(kiosk, 3.8, 0.9, 1.8, mat.bluestone, 0, -0.35, 0, true);
    for (const px of [-1.45, 1.45]) {
      addBox(kiosk, 0.22, 3.1, 0.22, mat.timber, px, 1.4, 0, true);
      addBox(kiosk, 0.42, 0.65, 0.42, mat.llenroc, px, 0.22, 0, true);
    }
    addGableRoof(kiosk, 2.2, 0.85, 4.1, mat.slateRoof, 0, 2.9, 0, false);
    const kioskSign = makeSignPanel(2.75, 0.82, 'NORTH CAMPUS WOODS · ECOLOGY HOUSE TRAIL', '#224D34', '#FFFFFF', 512, 96, mat.timber);
    kioskSign.position.set(0, 1.95, 0);
    kiosk.add(kioskSign);
    woods.add(kiosk);

    // Terrain-following timber boardwalk & woodland footpath running along the NE woods edge
    addTerrainWalkway(woods, -2.0, 24.5, 2.5, 0.0, 2.2, mat.timber);
    addTerrainWalkway(woods, 2.5, 0.0, 4.0, -32.0, 2.2, mat.timber);

    // Secondary trailhead monument sign at the north end leading toward Ecology House / Country Club Rd
    addMonumentSign(woods, 3.5, -34.0, -Math.PI / 2, 'ECOLOGY HOUSE · SAPSUCKER WOODS TRAIL', '#224D34', '#FFFFFF', 4.4);

    // Dense mixed Eastern White Pine & deciduous hardwood woodland edge (all trunks sunk 1.6m)
    const pineSpecs = [
      [10, 38, 1.25], [16, 30, 1.15], [12, 20, 1.3], [18, 12, 1.1],
      [11, 2, 1.28], [17, -6, 1.18], [12, -16, 1.32], [18, -24, 1.12],
      [13, -34, 1.25], [19, -40, 1.08], [6, -40, 1.18], [9, 32, 0.96],
    ];
    for (const [px, pz, sc] of pineSpecs) {
      addPineTree(woods, px, getH(wx + px, wz + pz) - wy, pz, sc);
    }
    const deciduousSpecs = [
      [7, 25, 1.05], [15, 16, 1.12], [8, 8, 1.0], [15, -2, 1.15],
      [8, -10, 1.08], [15, -20, 1.1], [9, -28, 1.02], [14, -36, 1.05],
    ];
    for (const [dx, dz, sc] of deciduousSpecs) {
      addDeciduousTree(woods, dx, dz, sc);
    }

    // Woodland edge evergreen understory shrubs, glacial boulders & rustic trail benches
    for (const [sx, sz, sc] of [
      [4.5, 22, 1.05], [6.5, 10, 1.1], [6.5, -4, 1.0], [7.5, -18, 1.1], [7.0, -30, 1.0],
    ]) {
      addShrubCluster(woods, sx, sz, sc);
    }
    for (const [bx, bz, br] of [[5.2, 16.0, 1.1], [6.8, -12.0, 1.25], [7.2, -26.0, 1.05]]) {
      const by = getH(wx + bx, wz + bz) - wy;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 0), mat.gorgeStone);
      rock.position.set(bx, by + br * 0.2, bz);
      rock.scale.set(1.3, 0.72, 1.1);
      rock.castShadow = true;
      rock.receiveShadow = true;
      woods.add(rock);
    }
    addBench(woods, -0.5, 12.0, -Math.PI / 2);
    addBench(woods, 0.5, -16.0, -Math.PI / 2);
    addLampPost(woods, -3.8, getH(wx - 3.8, wz + 26.0) - wy, 26.0, 4.0);

    group.add(woods);
    anchors.ecologyWoods = new THREE.Vector3(wx, wy + 6, wz);
  }

  // ---------------------------------------------------------------------------
  // 10B. FUERTES OBSERVATORY (1917, x = 829.4, z = -530.2 overlooking Beebe Lake)
  //      Additive ribbed dome upgrade, classical north portico & south stargazing deck
  // ---------------------------------------------------------------------------
  function buildFuertesObservatory() {
    const cx = 829.4;
    const cz = -530.2;
    const y = getH(cx, cz);

    // Match campusBuilder.js maxH sampling across the 1-story brick footprint (~14m x 10m)
    let maxH = y;
    for (let dx = -6; dx <= 6; dx += 3) {
      for (let dz = -5; dz <= 5; dz += 2.5) {
        const h = getH(cx + dx, cz + dz);
        if (h > maxH) maxH = h;
      }
    }
    const eaveY = maxH + 5.5;
    const relEaveY = eaveY - y;
    const domeBaseY = relEaveY + 3.2;

    const obs = new THREE.Group();
    obs.name = 'FuertesObservatory';
    obs.position.set(cx, y, cz);

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd4a948,
      roughness: 0.28,
      metalness: 0.84,
    });
    fuertesSlitGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffd58a,
      emissive: new THREE.Color(0xff9f38),
      emissiveIntensity: 0.15,
      roughness: 0.35,
      metalness: 0.08,
    });

    // 1. Ribbed Dome, Cream-Limestone Dentil Cornice, Brick Parapet Ring & 12-inch Refractor
    // Brick parapet collar & limestone dentil cornice strictly outside campusBuilder's r=4.5 drum
    addCyl(obs, 4.68, 4.72, 0.56, 20, mat.brickRed, 0, relEaveY + 1.38, 0, true);
    addCyl(obs, 4.76, 4.68, 0.24, 20, mat.limestone, 0, relEaveY + 1.78, 0, true);
    addCyl(obs, 4.82, 4.72, 0.28, 20, mat.limestone, 0, relEaveY + 3.22, 0, true);
    // 24 instanced limestone dentils beneath upper drum cornice
    const dentilCount = 24;
    const dentilInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.2, 0.22), mat.limestone, dentilCount);
    const dDummy = new THREE.Object3D();
    for (let i = 0; i < dentilCount; i++) {
      const a = (i / dentilCount) * Math.PI * 2;
      dDummy.position.set(Math.sin(a) * 4.74, relEaveY + 2.98, Math.cos(a) * 4.74);
      dDummy.rotation.set(0, a, 0);
      dDummy.scale.set(1, 1, 1);
      dDummy.updateMatrix();
      dentilInst.setMatrixAt(i, dDummy.matrix);
    }
    dentilInst.instanceMatrix.needsUpdate = true;
    obs.add(dentilInst);

    // 8 curved brushed-aluminum meridian ribs at r=4.50 (strictly outside existing r=4.35 dome)
    const ribGeo = new THREE.TorusGeometry(4.5, 0.065, 6, 18, Math.PI * 0.5);
    for (let i = 0; i < 8; i++) {
      const rib = new THREE.Mesh(ribGeo, mat.aluminum);
      rib.position.set(0, domeBaseY, 0);
      rib.rotation.y = (i / 8) * Math.PI * 2;
      rib.castShadow = true;
      obs.add(rib);
    }
    // Apex ventilator cap ring atop the ribbed dome
    addCyl(obs, 0.58, 0.66, 0.26, 12, mat.aluminum, 0, domeBaseY + 4.5, 0, true);
    addCyl(obs, 0.06, 0.08, 0.65, 6, brassMat, 0, domeBaseY + 4.88, 0, false);

    // Articulated dual shutter tracks flanking the south-facing slit + warm-amber dusk slit glow
    const trackGeo = new THREE.TorusGeometry(4.54, 0.075, 6, 16, Math.PI * 0.48);
    for (const sx of [-0.66, 0.66]) {
      const track = new THREE.Mesh(trackGeo, mat.charcoal);
      track.position.set(sx, domeBaseY, 0);
      track.rotation.y = -Math.PI / 2;
      obs.add(track);
    }
    // Warm-amber interior glow strip seated cleanly on front of existing slit (z=+3.78, zero z-fighting)
    addBox(obs, 0.86, 3.45, 0.08, fuertesSlitGlowMat, 0, relEaveY + 5.1, 3.79, false);
    const slitHalo = new THREE.Mesh(new THREE.SphereGeometry(1.45, 10, 8), mat.amberHalo);
    slitHalo.position.set(0, relEaveY + 5.3, 4.05);
    slitHalo.castShadow = false;
    slitHalo.receiveShadow = false;
    obs.add(slitHalo);

    // Brass-trimmed 12-inch Irving Porter Church refractor telescope barrel peeking out of the dome slit
    const mainScope = new THREE.Group();
    mainScope.position.set(0, relEaveY + 5.55, 3.25);
    mainScope.rotation.x = 0.96; // Aimed ~35 deg above southern horizon over Beebe Lake
    addCyl(mainScope, 0.23, 0.28, 3.1, 12, mat.offWhite, 0, 0.75, 0, true);
    addCyl(mainScope, 0.26, 0.26, 0.34, 12, brassMat, 0, 2.25, 0, false);
    addCyl(mainScope, 0.27, 0.27, 0.16, 12, brassMat, 0, 1.1, 0, false);
    addCyl(mainScope, 0.21, 0.21, 0.06, 12, mat.glassDay, 0, 2.42, 0, false);
    // Secondary brass finder scope mounted along upper side of barrel
    addCyl(mainScope, 0.06, 0.065, 1.25, 8, brassMat, 0.24, 1.35, 0.14, false);
    obs.add(mainScope);

    // 2. Classical Cream-Limestone Pedimented North Arrival Portico (local z ~ -5.0, world z ~ -535.2)
    const pZ = -5.0;
    const pY = getH(cx, cz + pZ - 1.5) - y;
    const portico = new THREE.Group();
    portico.position.set(0, pY, pZ);
    portico.rotation.y = Math.PI; // Faces North (-Z)
    // Sunk limestone podium + 3 stone arrival steps
    const pBot = Math.min(getH(cx - 3.0, cz + pZ - 2.6), getH(cx + 3.0, cz + pZ - 2.6)) - (y + pY) - 0.85;
    const pTop = 0.42;
    const pH = Math.max(1.1, pTop - pBot);
    addBox(portico, 5.8, pH, 2.8, mat.limestone, 0, pBot + pH / 2, 1.4, true);
    addStoop(portico, 0, 0, 2.8, 0, 3.6, mat.limestone, mat.jetBlack);
    // 4 Doric limestone columns with plinth bases & abacus capitals
    for (const colX of [-2.35, -0.95, 0.95, 2.35]) {
      addBox(portico, 0.56, 0.24, 0.56, mat.limestone, colX, pTop + 0.12, 2.42, true);
      addCyl(portico, 0.2, 0.23, 3.35, 12, mat.limestone, colX, pTop + 1.9, 2.42, true);
      addBox(portico, 0.54, 0.22, 0.54, mat.limestone, colX, pTop + 3.68, 2.42, true);
    }
    // Classical entablature cornice & triangular limestone pediment
    addBox(portico, 6.1, 0.58, 3.0, mat.limestone, 0, pTop + 4.08, 1.42, true);
    addGableRoof(portico, 6.3, 1.55, 3.1, mat.limestone, 0, pTop + 4.35, 1.42, true);
    // Panelled classical entry doorway + fanlight transom
    addBox(portico, 1.95, 2.95, 0.22, mat.limestone, 0, pTop + 1.5, 0.14, false);
    addBox(portico, 1.55, 2.55, 0.18, mat.timber, 0, pTop + 1.32, 0.22, false);
    addSemiCircularFanlight(portico, 0.72, 0, pTop + 2.66, 0.24, 0, mat.crispWhite, mat.warmWindow, 5);
    // Wrought-iron hanging portico lantern + warm amber halo (0 PointLights)
    addCyl(portico, 0.03, 0.03, 0.58, 6, mat.jetBlack, 0, pTop + 3.55, 1.55, false);
    addCyl(portico, 0.18, 0.14, 0.38, 8, mat.lampGlobe, 0, pTop + 3.1, 1.55, false);
    const portHalo = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), mat.amberHalo);
    portHalo.position.set(0, pTop + 3.1, 1.55);
    portHalo.castShadow = false;
    portHalo.receiveShadow = false;
    portico.add(portHalo);
    obs.add(portico);

    // Monument sign beside the north arrival walk
    addMonumentSign(obs, 5.2, -7.8, Math.PI - 0.18, 'FUERTES OBSERVATORY · EST. 1917', '#6B352C', '#FFFFFF', 4.8);

    // 3. South-Slope Beebe Lake Stargazing Observation Deck (local z = +10.0..+15.4, world z ~ -520..-515)
    const dZ = 12.6;
    const dW = 11.2;
    const dD = 5.4;
    const deckTopY = getH(cx, cz + dZ - dD / 2) - y + 0.18;
    const deckMinG = Math.min(
      getH(cx - dW / 2, cz + dZ - dD / 2),
      getH(cx + dW / 2, cz + dZ - dD / 2),
      getH(cx - dW / 2, cz + dZ + dD / 2),
      getH(cx + dW / 2, cz + dZ + dD / 2)
    ) - y;
    const plinthBotY = deckMinG - 1.25;
    const plinthH = Math.max(1.8, deckTopY - 0.22 - plinthBotY);
    // Grounded Llenroc retaining plinth + bluestone/timber deck surface
    addBox(obs, dW, plinthH, dD, mat.llenroc, 0, plinthBotY + plinthH / 2, dZ, true);
    addBox(obs, dW + 0.3, 0.2, dD + 0.3, mat.bluestone, 0, deckTopY - 0.1, dZ, true);
    addBox(obs, dW - 0.5, 0.08, dD - 0.5, mat.timberWarm, 0, deckTopY + 0.02, dZ, true);

    // Dark-iron perimeter safety railing along South, East & West deck edges
    const railTopY = deckTopY + 1.06;
    const railMidY = deckTopY + 0.56;
    addBox(obs, dW + 0.1, 0.07, 0.07, mat.jetBlack, 0, railTopY, dZ + dD / 2 - 0.08, false);
    addBox(obs, dW + 0.1, 0.05, 0.05, mat.jetBlack, 0, railMidY, dZ + dD / 2 - 0.08, false);
    for (const rx of [-dW / 2 + 0.08, dW / 2 - 0.08]) {
      addBox(obs, 0.07, 0.07, dD, mat.jetBlack, rx, railTopY, dZ, false);
      addBox(obs, 0.05, 0.05, dD, mat.jetBlack, rx, railMidY, dZ, false);
    }
    for (let px = -dW / 2 + 0.08; px <= dW / 2 - 0.07; px += 1.84) {
      addBox(obs, 0.06, 1.08, 0.06, mat.jetBlack, px, deckTopY + 0.54, dZ + dD / 2 - 0.08, false);
    }
    for (const pz of [dZ - dD / 2 + 0.08, dZ]) {
      addBox(obs, 0.06, 1.08, 0.06, mat.jetBlack, -dW / 2 + 0.08, deckTopY + 0.54, pz, false);
      addBox(obs, 0.06, 1.08, 0.06, mat.jetBlack, dW / 2 - 0.08, deckTopY + 0.54, pz, false);
    }

    // 3 brass & steel public tripod telescopes aimed skyward over Beebe Lake
    for (const [tx, tz, yaw, pitch] of [
      [-3.4, dZ + 1.35, -0.35, 0.85],
      [0.0, dZ + 1.55, 0.05, 0.78],
      [3.4, dZ + 1.35, 0.38, 0.88],
    ]) {
      const trip = new THREE.Group();
      trip.position.set(tx, deckTopY + 0.06, tz);
      trip.rotation.y = yaw;
      for (let li = 0; li < 3; li++) {
        const la = (li / 3) * Math.PI * 2;
        const leg = addCyl(trip, 0.025, 0.03, 1.25, 6, mat.charcoal, Math.sin(la) * 0.24, 0.58, Math.cos(la) * 0.24, true);
        leg.rotation.z = Math.sin(la) * 0.36;
        leg.rotation.x = -Math.cos(la) * 0.36;
      }
      addCyl(trip, 0.08, 0.09, 0.18, 8, mat.jetBlack, 0, 1.18, 0, false);
      const tube = new THREE.Group();
      tube.position.set(0, 1.32, 0);
      tube.rotation.x = pitch;
      addCyl(tube, 0.075, 0.09, 1.28, 10, mat.offWhite, 0, 0.18, 0, true);
      addCyl(tube, 0.088, 0.088, 0.18, 10, brassMat, 0, 0.78, 0, false);
      addCyl(tube, 0.04, 0.04, 0.2, 8, brassMat, 0, -0.5, 0, false);
      trip.add(tube);
      obs.add(trip);
    }

    // 2 stargazing benches on the deck
    for (const bx of [-3.6, 3.6]) {
      addBox(obs, 2.2, 0.1, 0.56, mat.timber, bx, deckTopY + 0.52, dZ - 1.35, true);
      addBox(obs, 0.12, 0.44, 0.46, mat.jetBlack, bx - 0.82, deckTopY + 0.28, dZ - 1.35, false);
      addBox(obs, 0.12, 0.44, 0.46, mat.jetBlack, bx + 0.82, deckTopY + 0.28, dZ - 1.35, false);
    }

    // Informational star-chart pedestal plaque
    const chartStand = new THREE.Group();
    chartStand.position.set(0, deckTopY + 0.06, dZ - 1.35);
    addCyl(chartStand, 0.06, 0.09, 1.02, 8, mat.jetBlack, 0, 0.51, 0, true);
    let starTex = null;
    if (typeof document !== 'undefined') {
      const sc = document.createElement('canvas');
      sc.width = 256;
      sc.height = 160;
      const c2d = sc.getContext('2d');
      if (c2d) {
        c2d.fillStyle = '#0d1a30';
        c2d.fillRect(0, 0, 256, 160);
        c2d.strokeStyle = '#d4af5a';
        c2d.lineWidth = 4;
        c2d.strokeRect(4, 4, 248, 152);
        c2d.fillStyle = '#f2d280';
        c2d.font = '700 14px sans-serif';
        c2d.textAlign = 'center';
        c2d.fillText('ITHACA NIGHT SKY · 42.45°N', 128, 24);
        // Constellation lines & stars
        const pts = [[46, 65], [82, 58], [116, 78], [156, 68], [198, 52], [176, 110], [134, 118], [72, 115]];
        c2d.strokeStyle = '#6da7e0';
        c2d.lineWidth = 1.6;
        c2d.beginPath();
        for (let i = 0; i < pts.length; i++) {
          if (i === 0) c2d.moveTo(pts[i][0], pts[i][1]);
          else c2d.lineTo(pts[i][0], pts[i][1]);
        }
        c2d.stroke();
        c2d.fillStyle = '#fff5d6';
        for (const [sx, sy] of pts) {
          c2d.beginPath();
          c2d.arc(sx, sy, 3.2, 0, Math.PI * 2);
          c2d.fill();
        }
        starTex = new THREE.CanvasTexture(sc);
      }
    }
    const starMat = new THREE.MeshStandardMaterial({
      color: starTex ? 0xffffff : 0x0d1a30,
      map: starTex,
      emissive: new THREE.Color(0x9fc4ff),
      emissiveMap: starTex,
      emissiveIntensity: 0.25,
      roughness: 0.35,
    });
    signMaterials.push(starMat);
    const lectern = new THREE.Group();
    lectern.position.set(0, 1.05, 0);
    lectern.rotation.x = -0.58;
    addBox(lectern, 0.94, 0.62, 0.08, mat.darkBronze, 0, 0, 0, true);
    const chartFace = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.52), starMat);
    chartFace.position.z = 0.048;
    lectern.add(chartFace);
    chartStand.add(lectern);
    obs.add(chartStand);

    // 2 dusk-glowing bollards flanking the north entry of the stargazing deck (0 PointLights)
    for (const bx of [-4.6, 4.6]) {
      addCyl(obs, 0.12, 0.14, 0.95, 8, mat.darkBronze, bx, deckTopY + 0.48, dZ - dD / 2 + 0.32, true);
      addCyl(obs, 0.11, 0.11, 0.22, 8, mat.lampGlobe, bx, deckTopY + 1.04, dZ - dD / 2 + 0.32, false);
      const bHalo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), mat.warmHalo);
      bHalo.position.set(bx, deckTopY + 1.04, dZ - dD / 2 + 0.32);
      bHalo.castShadow = false;
      bHalo.receiveShadow = false;
      obs.add(bHalo);
    }

    group.add(obs);
    anchors.fuertesObservatory = new THREE.Vector3(cx, y + 8, cz);
  }

  // ---------------------------------------------------------------------------
  // Assemble All Landmarks
  // ---------------------------------------------------------------------------
  buildLouiesLunch();
  buildRisleyHall();
  buildBalchHall();
  buildDonlonHall();
  buildMorrisonHall();
  buildRPCC();
  buildTangWelcomeCenterPlaza();
  buildAppelCommons();
  buildClaraDicksonPortico();
  buildNCRECourtyardAndEntrances();
  buildGanedagoHall();
  buildHighRise5AndJameson();
  buildLowRisesRefinements();
  buildTownhouseCommunity();
  buildHelenNewmanHall();
  buildJessupField();
  buildEcologyWoodsEdge();
  const thurstonInfo = buildThurstonBridge();
  const suspensionInfo = buildSuspensionBridge();
  buildFallCreekWaterfalls(thurstonInfo, suspensionInfo);
  buildBeebeLakeAndSackettBridge();
  buildNorthCampusBowl();
  buildTriphammerDamOverlook();
  buildFuertesObservatory();

  // Single region-wide InstancedMesh for all North Campus courtyard festoon bulbs (1 draw call, 0 PointLights)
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
  // ROUND 9 CRAFT: North Campus Residential Courtyards, Beebe Lake, Sackett
  // Bridge, Japes Lodge & Fuertes Observatory Stone Landings, Bronze Plaques,
  // Wrought-Iron Dusk Lanterns & Seasonal Planter/Bench Pairs
  // =========================================================================
  const northSeasonalLeafMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e38,
    roughness: 0.84,
    metalness: 0.02,
    userData: { noBake: true, noFastMatte: true },
  });
  const northSeasonalBloomMat = new THREE.MeshStandardMaterial({
    color: 0xf4ece0,
    roughness: 0.72,
    metalness: 0.02,
    userData: { noBake: true, noFastMatte: true },
  });
  const northPlanterSoilMat = new THREE.MeshStandardMaterial({ color: 0x34281f, roughness: 0.96, metalness: 0.0 });
  const northBronzeTrimMat = new THREE.MeshStandardMaterial({ color: 0xb68a48, roughness: 0.36, metalness: 0.78 });
  patchNorthBronzePatinaShader(northBronzeTrimMat, 'bronzeTrim', 0.16);
  const nLeafSpring = new THREE.Color(0x467a3c);
  const nLeafSummer = new THREE.Color(0x346432);
  const nLeafAutumn = new THREE.Color(0x8c4724);
  const nLeafWinter = new THREE.Color(0x3d544c);
  const nBloomSpring = new THREE.Color(0xf6ead6);
  const nBloomSummer = new THREE.Color(0xe8d9b8);
  const nBloomAutumn = new THREE.Color(0xa82020);
  const nBloomWinter = new THREE.Color(0xd8e2ec);

  {
    const r9North = new THREE.Group();
    r9North.name = 'NorthCampusRound9Craft';

    const sampleN = (cx, cz, hw, hd, rotY = 0) => {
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
    const gCrossArm = new THREE.BoxGeometry(0.52, 0.055, 0.055);
    const gCageRib = new THREE.BoxGeometry(0.026, 0.50, 0.026);
    const gBulb = new THREE.CylinderGeometry(0.115, 0.088, 0.34, 8);
    const gHalo = new THREE.SphereGeometry(0.66, 10, 8);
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
    const gPlaqueFrameN = new THREE.BoxGeometry(0.60, 0.05, 0.40);
    const gPlaquePlateN = new THREE.BoxGeometry(0.54, 0.018, 0.34);
    const gPlaqueStudN = new THREE.CylinderGeometry(0.015, 0.017, 0.018, 8);

    const addSharedN = (parent, geo, m, x, y, z, cast = false) => {
      const mesh = new THREE.Mesh(geo, m);
      mesh.position.set(x, y, z);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    const gRetUnitBox = new THREE.BoxGeometry(1, 1, 1);
    const gScupper = new THREE.BoxGeometry(0.11, 0.075, 0.12);
    const gGuardPost = new THREE.BoxGeometry(0.06, 1.05, 0.06);

    const addNorthStairLanding = (cx, cz, w, d, rotY, steps = 2, opts = null) => {
      const { minH, maxH } = sampleN(cx, cz, w * 0.5 + 0.35, d * 0.5 + steps * 0.35 + 0.25, rotY);
      const topY = maxH + 0.14;
      const botY = minH - 0.52;
      const slabH = Math.max(0.66, topY - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      addBox(g, w, slabH, d, mat.bluestone, 0, (topY + botY) * 0.5, 0, false);
      addBox(g, w - 0.04, 0.022, 0.06, northBronzeTrimMat, 0, topY + 0.008, d * 0.5 - 0.04, false);
      for (let i = 1; i <= steps; i++) {
        const sTop = topY - i * 0.14;
        const sH = Math.max(0.52, sTop - botY);
        const sz = d * 0.5 + i * 0.34 - 0.17;
        addBox(g, w, sH, 0.36, mat.bluestone, 0, (sTop + botY) * 0.5, sz, false);
        addBox(g, w - 0.04, 0.022, 0.055, northBronzeTrimMat, 0, sTop + 0.008, sz + 0.15, false);
      }
      const cheekLen = d + steps * 0.34 + 0.12;
      const cheekZ = steps * 0.17;
      const cheekTop = topY + 0.34;
      const cheekH = Math.max(0.88, cheekTop - botY);
      for (const side of [-1, 1]) {
        const wx = side * (w * 0.5 + 0.19);
        addBox(g, 0.34, cheekH, cheekLen, mat.llenroc, wx, (cheekTop + botY) * 0.5, cheekZ, true);
        addBox(g, 0.40, 0.075, cheekLen + 0.06, mat.limestone, wx, cheekTop + 0.036, cheekZ, false);
      }
      // Dress exposed back retaining face when back-edge drop exceeds 0.45 m
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      let backMinDEM = Infinity;
      let backMaxDEM = -Infinity;
      for (const lx of [-w * 0.5, 0, w * 0.5]) {
        const bz = -d * 0.5;
        const h = getH(cx + lx * cosR + bz * sinR, cz - lx * sinR + bz * cosR);
        if (h < backMinDEM) backMinDEM = h;
        if (h > backMaxDEM) backMaxDEM = h;
      }
      const maxBackDrop = topY - backMinDEM;
      if (maxBackDrop > 0.45 && !(opts && opts.skipBackFace)) {
        const backZ = -d * 0.5;
        const plinthBot = Math.min(botY, backMinDEM - 0.52);
        const plinthTop = Math.min(topY - 0.16, backMaxDEM + 0.35);
        if (plinthTop > plinthBot + 0.08) {
          const pH = plinthTop - plinthBot;
          // Battered gorgeStone rubble plinth projecting 0.14 m from back face
          const plinth = addSharedN(g, gRetUnitBox, mat.gorgeStone, 0, (plinthTop + plinthBot) * 0.5, backZ - 0.07, true);
          plinth.scale.set(w + 0.12, pH, 0.14);
          const batterCap = addSharedN(g, gRetUnitBox, mat.gorgeStone, 0, plinthTop - 0.03, backZ - 0.045, false);
          batterCap.scale.set(w + 0.08, 0.06, 0.09);
        }
        // Coursed Llenroc ashlar bands with 0.03 m recessed horizontal joints every 0.42 m
        const wallBot = Math.max(plinthTop, backMinDEM - 0.10);
        const wallTop = topY - 0.06;
        if (wallTop > wallBot + 0.08) {
          const courseH = 0.42;
          const jointH = 0.03;
          for (let cy = wallBot; cy < wallTop - 0.04; cy += courseH) {
            const bandTop = Math.min(wallTop, cy + courseH - jointH);
            const bandH = bandTop - cy;
            if (bandH > 0.04) {
              const course = addSharedN(g, gRetUnitBox, mat.llenroc, 0, cy + bandH * 0.5, backZ - 0.035, true);
              course.scale.set(w + 0.02, bandH, 0.07);
            }
          }
        }
        // Limestone coping lip along top of back retaining face
        const copingLip = addSharedN(g, gRetUnitBox, mat.limestone, 0, topY - 0.02, backZ - 0.05, false);
        copingLip.scale.set(w + 0.12, 0.08, 0.16);
        // Two bronze weep-hole scuppers just above the rubble plinth
        const scupY = Math.min(topY - 0.18, Math.max(backMaxDEM + 0.18, plinthTop + 0.12));
        for (const sx of [-w * 0.28, w * 0.28]) {
          addSharedN(g, gScupper, northBronzeTrimMat, sx, scupY, backZ - 0.06, false);
        }
        // Guard rail only when drop > 0.75 m and edge is an open walking edge (never across bridge approaches)
        if (maxBackDrop > 0.75 && opts && opts.openWalkingEdge) {
          const railZ = backZ + 0.08;
          const postCount = 4;
          for (let pi = 0; pi < postCount; pi++) {
            const px = -w * 0.46 + (pi / (postCount - 1)) * (w * 0.92);
            addSharedN(g, gGuardPost, mat.weatherSteel, px, topY + 0.525, railZ, true);
          }
          const topRail = addSharedN(g, gRetUnitBox, mat.timberWarm, 0, topY + 1.05, railZ, true);
          topRail.scale.set(w * 0.98, 0.065, 0.09);
          const midRail = addSharedN(g, gRetUnitBox, mat.weatherSteel, 0, topY + 0.54, railZ, false);
          midRail.scale.set(w * 0.94, 0.035, 0.035);
        }
      }
      r9North.add(g);
    };

    const addNorthBronzePlaque = (cx, cz, rotY, legend) => {
      const { minH, maxH } = sampleN(cx, cz, 0.46, 0.38, rotY);
      const baseY = maxH;
      const botY = minH - 0.52;
      const footH = Math.max(0.60, baseY + 0.14 - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      addBox(g, 0.84, footH, 0.64, mat.llenroc, 0, (baseY + 0.14 + botY) * 0.5, 0, true);
      addBox(g, 0.62, 0.86, 0.46, mat.llenroc, 0, baseY + 0.56, 0, true);
      addBox(g, 0.70, 0.09, 0.54, mat.limestone, 0, baseY + 1.02, 0, false);
      const lectern = new THREE.Group();
      lectern.position.set(0, baseY + 1.12, 0.02);
      lectern.rotation.x = 0.46;
      addSharedN(lectern, gPlaqueFrameN, mat.darkBronze, 0, 0, 0, true);
      const parts = String(legend).split('·').map((s) => s.trim()).filter(Boolean);
      const pTitle = parts[0] || legend;
      const pSub = parts.length > 2 ? parts[1] : (parts[1] && !/\d{4}/.test(parts[1]) ? parts[1] : 'CORNELL NORTH CAMPUS');
      const pYear = parts.length > 2 ? parts[2] : (parts[1] && /\d{4}/.test(parts[1]) ? parts[1] : 'EST. 1865');
      const faceTex = makeNorthBronzePlaqueTexture(pTitle, pSub, pYear);
      const faceMat = faceTex
        ? new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.42, metalness: 0.58 })
        : northBronzeTrimMat;
      addSharedN(lectern, gPlaquePlateN, faceMat, 0, 0.030, 0, false);
      for (const sx of [-0.265, 0.265]) {
        for (const sz of [-0.165, 0.165]) {
          addSharedN(lectern, gPlaqueStudN, northBronzeTrimMat, sx, 0.029, sz, false);
        }
      }
      g.add(lectern);
      r9North.add(g);
    };

    const addNorthLantern = (cx, cz, rotY = 0) => {
      const { minH, maxH } = sampleN(cx, cz, 0.34, 0.34, rotY);
      const baseY = maxH;
      const botY = minH - 0.52;
      const plinthTop = baseY + 0.38;
      const plinthH = Math.max(0.90, plinthTop - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      const plinth = addSharedN(g, gPlinth, mat.llenroc, 0, (plinthTop + botY) * 0.5, 0, true);
      plinth.scale.y = plinthH;
      addSharedN(g, gCollar, northBronzeTrimMat, 0, plinthTop + 0.04, 0, false);
      addSharedN(g, gPost, mat.darkBronze, 0, plinthTop + 1.40, 0, true);
      addSharedN(g, gCollar, northBronzeTrimMat, 0, plinthTop + 2.42, 0, false);
      addSharedN(g, gCrossArm, mat.darkBronze, 0, plinthTop + 2.38, 0, false);
      const cageY = plinthTop + 2.98;
      addSharedN(g, gBulb, mat.lampGlobe, 0, cageY, 0, false);
      addSharedN(g, gHalo, mat.warmHalo, 0, cageY, 0, false);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addSharedN(g, gCageRib, mat.darkBronze, sx * 0.145, cageY, sz * 0.145, false);
        }
      }
      const hood = addSharedN(g, gHood, mat.darkBronze, 0, cageY + 0.33, 0, false);
      hood.rotation.y = Math.PI / 4;
      addSharedN(g, gFinial, northBronzeTrimMat, 0, cageY + 0.46, 0, false);
      r9North.add(g);
    };

    const addNorthPlanterBench = (cx, cz, rotY, stoneMat = mat.limestone) => {
      const { minH, maxH } = sampleN(cx, cz, 2.25, 0.72, rotY);
      const padTop = maxH + 0.04;
      const botY = minH - 0.52;
      const padH = Math.max(0.58, padTop - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      addBox(g, 4.4, padH, 1.38, mat.bluestone, 0, (padTop + botY) * 0.5, 0, false);
      for (const lx of [-0.74, 0.74]) {
        addSharedN(g, gBenchLeg, mat.darkBronze, lx, padTop + 0.24, 0.02, true);
        const bp = addSharedN(g, gBenchBackPost, mat.darkBronze, lx, padTop + 0.68, -0.22, false);
        bp.rotation.x = -0.18;
        addSharedN(g, gBenchArmFront, northBronzeTrimMat, lx, padTop + 0.57, 0.20, false);
        addSharedN(g, gBenchArmTop, northBronzeTrimMat, lx, padTop + 0.67, 0.0, false);
      }
      addSharedN(g, gBenchStretcher, mat.darkBronze, 0, padTop + 0.16, -0.02, false);
      addSharedN(g, gBenchCenterRib, mat.darkBronze, 0, padTop + 0.44, 0.02, false);
      for (let s = 0; s < 3; s++) {
        addSharedN(g, gBenchSlat, mat.timberWarm, 0, padTop + 0.48, -0.12 + s * 0.145, true);
      }
      for (let b = 0; b < 2; b++) {
        const bSlat = addSharedN(g, gBenchSlat, mat.timberWarm, 0, padTop + 0.69 + b * 0.16, -0.23 - b * 0.03, true);
        bSlat.rotation.x = Math.PI / 2 - 0.18;
      }
      for (const px of [-1.58, 1.58]) {
        addSharedN(g, gPlanterToe, mat.bluestone, px, padTop + 0.045, 0, false);
        addSharedN(g, gPlanterBody, stoneMat, px, padTop + 0.34, 0, true);
        for (const s of [-1, 1]) {
          addSharedN(g, gPlanterPanelFB, mat.gorgeStone, px, padTop + 0.35, s * 0.415, false);
          addSharedN(g, gPlanterPanelLR, mat.gorgeStone, px + s * 0.415, padTop + 0.35, 0, false);
        }
        addSharedN(g, gPlanterRim, mat.limestone, px, padTop + 0.65, 0, false);
        addSharedN(g, gPlanterSoil, northPlanterSoilMat, px, padTop + 0.67, 0, false);
        const leafC = addSharedN(g, gLeafMain, northSeasonalLeafMat, px, padTop + 0.86, 0, true);
        leafC.scale.set(1.05, 0.78, 1.05);
        addSharedN(g, gLeafSide, northSeasonalLeafMat, px - 0.22, padTop + 0.79, 0.18, false);
        addSharedN(g, gLeafSide, northSeasonalLeafMat, px + 0.22, padTop + 0.79, -0.16, false);
        addSharedN(g, gBloom, northSeasonalBloomMat, px - 0.16, padTop + 1.02, 0.14, false);
        addSharedN(g, gBloom, northSeasonalBloomMat, px + 0.18, padTop + 1.00, -0.12, false);
        addSharedN(g, gBloom, northSeasonalBloomMat, px, padTop + 1.08, -0.02, false);
      }
      r9North.add(g);
    };

    // --- North Campus residential courtyards (Balch, Risley, Tang, NCRE) ---
    const resLandings = [
      [409.9, -572.5, 4.2, 2.0, 0, 2],
      [409.9, -622.5, 4.2, 2.0, Math.PI, 2],
      [219.4, -534.0, 4.0, 2.0, 0, 2],
      [352.5, -486.8, 4.4, 2.0, Math.PI, 2],
    ];
    for (const [x, z, w, d, r, st] of resLandings) addNorthStairLanding(x, z, w, d, r, st);

    addNorthBronzePlaque(404.8, -574.5, 0.25, 'BALCH HALL · 1929');
    addNorthBronzePlaque(214.0, -536.0, 0.3, 'PRUDENCE RISLEY HALL · 1913');
    addNorthBronzePlaque(778.5, -694.0, 0.4, 'NORTH CAMPUS RESIDENTIAL EXPANSION');

    const resLanterns = [
      [405.5, -573.0], [414.3, -573.0],
      [214.8, -540.5], [224.0, -540.5],
      [346.5, -485.0], [358.5, -485.0],
      [776.5, -700.0], [791.5, -700.0], [784.0, -691.0],
    ];
    for (const [x, z] of resLanterns) addNorthLantern(x, z, 0);

    addNorthPlanterBench(418.0, -573.5, 0, mat.limestone);
    addNorthPlanterBench(344.0, -479.0, Math.PI / 2, mat.limestone);
    addNorthPlanterBench(775.0, -706.5, 0, mat.limestone);
    addNorthPlanterBench(793.0, -706.5, 0, mat.limestone);

    // --- Beebe Lake, Sackett Bridge, Japes Lodge & Fuertes Observatory (dry banks) ---
    const lakeLandings = [
      [830.0, -407.6, 4.0, 2.0, Math.PI, 2],
      [830.0, -346.4, 4.0, 2.0, 0, 2],
      [495.0, -479.4, 3.8, 1.8, Math.PI, 2],
      [829.4, -539.5, 3.8, 1.8, Math.PI, 2],
    ];
    for (const [x, z, w, d, r, st] of lakeLandings) addNorthStairLanding(x, z, w, d, r, st);

    addNorthBronzePlaque(825.2, -409.0, 0.4, 'BEEBE LAKE · FALL CREEK NATURAL AREA');
    addNorthBronzePlaque(824.8, -538.5, 0.3, 'FUERTES OBSERVATORY · 1917');

    const lakeLanterns = [
      [826.4, -405.8], [833.6, -405.8],
      [826.4, -348.2], [833.6, -348.2],
      [490.2, -478.2], [499.8, -478.2],
      [825.8, -537.5], [833.0, -537.5],
    ];
    for (const [x, z] of lakeLanterns) addNorthLantern(x, z, 0);

    addNorthPlanterBench(822.5, -407.5, 0, mat.llenroc);
    addNorthPlanterBench(503.5, -478.5, 0, mat.llenroc);
    addNorthPlanterBench(837.5, -538.0, 0, mat.llenroc);

    group.add(r9North);
  }

  // ---------------------------------------------------------------------------
  // Animations: Waterfalls, Mist, Louie's Steam & Students, Day/Night Emissives
  // ---------------------------------------------------------------------------
  const northLampBase = new THREE.Color(0xffd27a);
  const northLampDusk = new THREE.Color(0xff9b34);
  const northWarmHaloBase = new THREE.Color(0xffc966);
  const northWarmHaloDusk = new THREE.Color(0xff9e32);
  const northAmberHaloBase = new THREE.Color(0xffb85c);
  const northAmberHaloDusk = new THREE.Color(0xff8e28);
  const northBridgeSpriteBase = new THREE.Color(0xffd28a);
  const northBridgeSpriteDusk = new THREE.Color(0xff9a34);
  const northWarmWinBase = new THREE.Color(0xffb347);
  const northWarmWinDusk = new THREE.Color(0xff8018);
  const northAtriumBase = new THREE.Color(0xffc96b);
  const northAtriumDusk = new THREE.Color(0xff8c24);
  const northDarkGlassBase = new THREE.Color(0xffb347);
  const northDarkGlassDusk = new THREE.Color(0xff841c);
  const northInteriorBase = new THREE.Color(0xffb340);
  const northInteriorDusk = new THREE.Color(0xff7e16);
  const northFuertesBase = new THREE.Color(0xff9f38);
  const northFuertesDusk = new THREE.Color(0xff7414);

  animatables.push({
    update(t, dt = 0.016, state = {}) {
      const isNight = Boolean(state.isNight);
      const isRain = state.weather === 'rain' || state.weather === 'storm';
      const flowSpeed = isRain ? 4.8 : 3.2;

      // 1. Waterfall sheet shimmer
      for (const s of waterfallSheets) {
        const wave = Math.sin(t * flowSpeed + s.phase);
        s.mesh.position.y = s.baseY + wave * 0.14;
        s.mesh.scale.x = 0.96 + 0.06 * Math.cos(t * (flowSpeed * 0.8) + s.phase);
      }

      // 2. Rising gorge & spillway mist puffs with bounded lateral wind-drift modulation
      for (const p of mistPuffs) {
        const cycle = ((t * (isRain ? 0.55 : 0.36) + p.phase) % 1 + 1) % 1;
        const driftScale = isRain ? 0.58 : 0.38;
        p.mesh.position.y = p.baseY + cycle * p.riseH;
        p.mesh.position.x = p.baseX + Math.sin(t * 1.1 + p.phase) * 0.45 + Math.sin(t * 0.52 + p.phase * 0.7) * driftScale;
        p.mesh.position.z = p.baseZ + Math.cos(t * 0.74 + p.phase * 1.3) * driftScale;
        const sc = 0.55 + Math.sin(cycle * Math.PI) * 1.15;
        p.mesh.scale.setScalar(sc);
      }

      // 3. Louie's Lunch grill exhaust steam puffs
      for (const p of truckSteamPuffs) {
        const cycle = ((t * 0.48 + p.phase) % 1 + 1) % 1;
        p.mesh.position.y = p.baseY + cycle * 2.1;
        p.mesh.position.x = p.baseX + Math.sin(t * 1.6 + p.phase) * 0.22;
        const sc = 0.45 + Math.sin(cycle * Math.PI) * 0.95;
        p.mesh.scale.setScalar(sc);
      }

      // 4. Subtle idle bob/sway for late-night students waiting at Louie's Lunch
      for (const st of studentNodes) {
        st.group.position.y = st.baseY + Math.abs(Math.sin(t * 1.8 + st.phase)) * 0.04;
        st.group.rotation.y = st.baseRotY + Math.sin(t * 0.9 + st.phase) * 0.08;
      }

      // 4b. Balch Arch live Gothic gatehouse clock hands synced to state.timeOfDay
      if (balchClockHands) {
        const rawTod = typeof state.timeOfDay === 'number' ? state.timeOfDay : 0.5;
        const totalHours = rawTod <= 1.0 ? rawTod * 24.0 : rawTod;
        balchClockHands.hourPivot.rotation.z = -((totalHours % 12) / 12) * Math.PI * 2;
        balchClockHands.minutePivot.rotation.z = -((totalHours % 1) * Math.PI * 2);
      }

      // 5. Continuous golden-hour & night responsive window, lantern, festoon bulb, and sign glow
      const glow = computeContinuousGlow(state);
      const duskWarmth = computeDuskWarmth(state);
      const duskSeg = Math.min(1, glow / 0.62);
      const nightSeg = glow > 0.62 ? Math.min(1, (glow - 0.62) / 0.38) : 0;
      const wetTarget = isRain ? 1 : 0;
      const snowTarget = state.weather === 'winter' ? 0.92 : (state.season === 'winter' ? 0.62 : 0.0);
      const alpha = dt > 0 ? Math.min(1, dt * 5) : 1;
      const lerpTo = (cur, target) => cur + (target - cur) * alpha;
      northGlassUniforms.uNightGlow.value = lerpTo(northGlassUniforms.uNightGlow.value, glow);
      northGlassUniforms.uRainWet.value = lerpTo(northGlassUniforms.uRainWet.value, wetTarget);
      northGlassUniforms.uDuskWarmth.value = lerpTo(northGlassUniforms.uDuskWarmth.value, duskWarmth);
      northStoneWeatherUniforms.uStoneWet.value = lerpTo(northStoneWeatherUniforms.uStoneWet.value, wetTarget);
      northStoneWeatherUniforms.uStoneSnow.value = lerpTo(northStoneWeatherUniforms.uStoneSnow.value, snowTarget);
      mat.lampGlobe.emissive.copy(northLampBase).lerp(northLampDusk, duskWarmth * 0.65);
      mat.warmHalo.color.copy(northWarmHaloBase).lerp(northWarmHaloDusk, duskWarmth * 0.65);
      mat.amberHalo.color.copy(northAmberHaloBase).lerp(northAmberHaloDusk, duskWarmth * 0.65);
      bridgeLanternSpriteMat.color.copy(northBridgeSpriteBase).lerp(northBridgeSpriteDusk, duskWarmth * 0.65);
      mat.warmWindow.emissive.copy(northWarmWinBase).lerp(northWarmWinDusk, duskWarmth * 0.65);
      mat.atriumGlass.emissive.copy(northAtriumBase).lerp(northAtriumDusk, duskWarmth * 0.65);
      mat.darkGlass.emissive.copy(northDarkGlassBase).lerp(northDarkGlassDusk, duskWarmth * 0.65);
      mat.interiorGlow.emissive.copy(northInteriorBase).lerp(northInteriorDusk, duskWarmth * 0.65);
      const warmWinTarget = glow <= 0.62 ? 0.04 + (0.62 - 0.04) * duskSeg : 0.62 + (0.96 - 0.62) * nightSeg;
      const atriumTarget = glow <= 0.62 ? 0.04 + (0.56 - 0.04) * duskSeg : 0.56 + (0.86 - 0.56) * nightSeg;
      mat.warmWindow.emissiveIntensity = lerpTo(mat.warmWindow.emissiveIntensity, warmWinTarget);
      mat.atriumGlass.emissiveIntensity = lerpTo(mat.atriumGlass.emissiveIntensity, atriumTarget);
      const darkGlassTarget = glow <= 0.62 ? 0.03 + (0.44 - 0.03) * duskSeg : 0.44 + (0.72 - 0.44) * nightSeg;
      mat.darkGlass.emissiveIntensity = lerpTo(mat.darkGlass.emissiveIntensity, darkGlassTarget);
      mat.lampGlobe.emissiveIntensity = lerpTo(mat.lampGlobe.emissiveIntensity, 0.18 + (1.42 - 0.18) * glow);
      mat.interiorGlow.emissiveIntensity = lerpTo(mat.interiorGlow.emissiveIntensity, 0.18 + (1.12 - 0.18) * glow);
      mat.festoonBulb.emissiveIntensity = lerpTo(mat.festoonBulb.emissiveIntensity, 0.12 + (1.48 - 0.12) * glow);
      const warmHaloTarget = glow <= 0.62 ? 0.16 * duskSeg : 0.16 + (0.26 - 0.16) * nightSeg;
      const amberHaloTarget = glow <= 0.62 ? 0.18 * duskSeg : 0.18 + (0.28 - 0.18) * nightSeg;
      mat.warmHalo.opacity = lerpTo(mat.warmHalo.opacity, warmHaloTarget);
      mat.amberHalo.opacity = lerpTo(mat.amberHalo.opacity, amberHaloTarget);
      const bridgeSpriteTarget = glow <= 0.62 ? 0.22 * duskSeg : 0.22 + (0.38 - 0.22) * nightSeg;
      bridgeLanternSpriteMat.opacity = lerpTo(bridgeLanternSpriteMat.opacity, bridgeSpriteTarget);
      const bridgeCrestTarget = glow <= 0.62 ? 0.04 + (0.52 - 0.04) * duskSeg : 0.52 + (0.88 - 0.52) * nightSeg;
      bridgeCrestAccentMat.emissiveIntensity = lerpTo(bridgeCrestAccentMat.emissiveIntensity, bridgeCrestTarget);
      if (fuertesSlitGlowMat) {
        fuertesSlitGlowMat.emissive.copy(northFuertesBase).lerp(northFuertesDusk, duskWarmth * 0.65);
        fuertesSlitGlowMat.emissiveIntensity = lerpTo(fuertesSlitGlowMat.emissiveIntensity, 0.06 + (1.05 - 0.06) * glow);
      }
      const signTarget = 0.16 + (0.88 - 0.16) * glow;
      for (const sm of signMaterials) {
        sm.emissiveIntensity = lerpTo(sm.emissiveIntensity, signTarget);
      }
      const seasonStr = state && state.season ? String(state.season).toLowerCase() : 'summer';
      const targetLeaf = seasonStr === 'winter'
        ? nLeafWinter
        : (seasonStr === 'autumn' ? nLeafAutumn : (seasonStr === 'spring' ? nLeafSpring : nLeafSummer));
      const targetBloom = seasonStr === 'winter'
        ? nBloomWinter
        : (seasonStr === 'autumn' ? nBloomAutumn : (seasonStr === 'spring' ? nBloomSpring : nBloomSummer));
      northSeasonalLeafMat.color.lerp(targetLeaf, alpha);
      northSeasonalBloomMat.color.lerp(targetBloom, alpha);
    },
  });

  if (ctx.scene && typeof ctx.scene.add === 'function') {
    ctx.scene.add(group);
  }

  return { group, anchors };
}
