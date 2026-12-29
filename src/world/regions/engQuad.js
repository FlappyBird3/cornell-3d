import * as THREE from 'three';

const PALETTE = {
  carnelian: 0xb31b1b,
  carnelianBright: 0xd92626,
  jetBlack: 0x111111,
  charcoal: 0x22252a,
  steelDark: 0x343942,
  steelMid: 0x6b7280,
  silverPanel: 0xdbe0e6,
  crispWhite: 0xffffff,
  offWhite: 0xf3f4f6,
  limestone: 0xd6cfc2,
  bluestone: 0x6d757d,
  brick: 0x8b4436,
  warmWood: 0x9c6b3f,
  glassCool: 0x9fc4db,
  glassAtrium: 0xb8d8ea,
  solarBlue: 0x16243d,
  warmGlow: 0xffc371,
  coolGlow: 0xd8f1ff,
  labCyan: 0x7ce8ff,
};

const ENG_RAIL_GEO = {
  plate: new THREE.CylinderGeometry(0.062, 0.076, 0.044, 8),
  post: new THREE.BoxGeometry(0.055, 1.0, 0.055),
  barX: new THREE.BoxGeometry(1.0, 0.056, 0.056),
  kneeX: new THREE.BoxGeometry(1.0, 0.034, 0.034),
  barZ: new THREE.BoxGeometry(0.056, 0.056, 1.0),
  kneeZ: new THREE.BoxGeometry(0.034, 0.034, 1.0),
  retHorizX: new THREE.BoxGeometry(0.16, 0.044, 0.044),
  retHorizZ: new THREE.BoxGeometry(0.044, 0.044, 0.16),
  retVert: new THREE.CylinderGeometry(0.022, 0.022, 0.40, 6),
  retCap: new THREE.SphereGeometry(0.028, 6, 5),
  stepNosing: new THREE.BoxGeometry(6.28, 0.048, 0.55),
  gorgePost: new THREE.BoxGeometry(0.058, 1.08, 0.058),
  gorgeShoe: new THREE.BoxGeometry(0.15, 0.055, 0.15),
  gorgeTopRail: new THREE.BoxGeometry(1.0, 0.036, 0.088),
  gorgeCable: new THREE.BoxGeometry(1.0, 0.022, 0.022),
  gorgeCoping: new THREE.BoxGeometry(1.0, 0.34, 0.48),
};

function createSignMaterial(ctx, text, bg, fg, w = 512, h = 128, emissiveIntensity = 0.55) {
  w = Math.max(w, Math.ceil(text.length * Math.round(h * 0.36) * 0.6 + 48));
  let tex = null;
  if (ctx && typeof ctx.makeSignTexture === 'function') {
    tex = ctx.makeSignTexture(text, bg, fg, w, h);
  } else if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    if (c) {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      c.fillStyle = fg;
      c.font = `700 ${Math.floor(h * 0.42)}px sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, w / 2, h / 2);
      tex = new THREE.CanvasTexture(canvas);
    }
  }

  return new THREE.MeshStandardMaterial({
    color: tex ? 0xffffff : bg,
    map: tex || null,
    emissive: new THREE.Color(tex ? 0xffffff : fg),
    emissiveMap: tex || null,
    emissiveIntensity,
    roughness: 0.35,
    metalness: 0.15,
  });
}

function createPerforatedMetalTexture() {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d');
  if (!c) return null;

  c.fillStyle = '#dde2e8';
  c.fillRect(0, 0, size, size);

  // Diagonal Morphosis-style structural panel seams
  c.strokeStyle = '#aeb6c0';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(size, size);
  c.moveTo(size * 0.5, 0);
  c.lineTo(size, size * 0.5);
  c.moveTo(0, size * 0.5);
  c.lineTo(size * 0.5, size);
  c.stroke();

  // Perforation dot grid
  c.fillStyle = '#6f7782';
  const step = 16;
  for (let y = 8; y < size; y += step) {
    for (let x = 8; x < size; x += step) {
      const offset = (Math.floor(y / step) % 2) * (step * 0.5);
      c.beginPath();
      c.arc((x + offset) % size, y, 2.4, 0, Math.PI * 2);
      c.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

const engGlassUniforms = {
  uNightGlow: { value: 0 },
  uRainWet: { value: 0 },
  uDuskWarmth: { value: 0 },
};

const engStoneWeatherUniforms = {
  uStoneWet: { value: 0 },
  uStoneSnow: { value: 0 },
};

function patchEngStoneWeather(mat, key, isTimber = false) {
  const streakBase = isTimber ? '0.025' : '0.050';
  const streakWet = isTimber ? '0.055' : '0.105';
  const wetRough = isTimber ? '0.42' : '0.34';
  mat.customProgramCacheKey = () => 'cornell-eng-stone-v1-' + key;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uStoneWet = engStoneWeatherUniforms.uStoneWet;
    sh.uniforms.uStoneSnow = engStoneWeatherUniforms.uStoneSnow;
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vEngStWPos;\nvarying vec3 vEngStWNorm;'
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 engStWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          engStWp = instanceMatrix * engStWp;
        #endif
        engStWp = modelMatrix * engStWp;
        vEngStWPos = engStWp.xyz;
        mat3 engStNm = mat3(modelMatrix);
        #ifdef USE_INSTANCING
          engStNm = engStNm * mat3(instanceMatrix);
        #endif
        vEngStWNorm = normalize(engStNm * objectNormal);`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uStoneWet;
        uniform float uStoneSnow;
        varying vec3 vEngStWPos;
        varying vec3 vEngStWNorm;
        float engStHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float engStNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(engStHash(i), engStHash(i + vec2(1.0, 0.0)), f.x), mix(engStHash(i + vec2(0.0, 1.0)), engStHash(i + vec2(1.0, 1.0)), f.x), f.y);
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec3 engStN = normalize(vEngStWNorm);
        float engStMacro = engStNoise(vEngStWPos.xz * 0.125 + vec2(vEngStWPos.y * 0.11, -vEngStWPos.y * 0.09));
        diffuseColor.rgb *= (0.93 + 0.14 * engStMacro);
        float engStDampNoise = engStNoise(vEngStWPos.xz * 0.35 + vec2(0.0, vEngStWPos.y * 0.25));
        float engStDampBand = (1.0 - smoothstep(0.0, 1.15, mod(vEngStWPos.y + engStDampNoise * 1.6, 5.2))) * (1.0 - abs(engStN.y));
        diffuseColor.rgb *= (1.0 - ${isTimber ? '0.06' : '0.10'} * engStDampBand * (0.55 + 0.45 * uStoneWet));
        float engStVert = smoothstep(0.35, 0.85, 1.0 - abs(engStN.y));
        float engStStreakCoord = (abs(engStN.x) > abs(engStN.z)) ? vEngStWPos.z : vEngStWPos.x;
        float engStStreak = engStNoise(vec2(engStStreakCoord * 1.85, vEngStWPos.y * 0.22));
        float engStStreakMask = smoothstep(0.54, 0.88, engStStreak) * engStVert;
        diffuseColor.rgb *= (1.0 - engStStreakMask * (${streakBase} + ${streakWet} * uStoneWet));
        float engStWetMask = clamp(uStoneWet * (0.65 + 0.35 * smoothstep(-0.1, 0.85, engStN.y) + 0.20 * engStStreakMask), 0.0, 1.0);
        diffuseColor.rgb *= mix(1.0, 0.78, engStWetMask);
        float engStSnowNoise = engStNoise(vEngStWPos.xz * 0.45) * 0.65 + engStNoise(vEngStWPos.xz * 1.6) * 0.35;
        float engStSnowEdge = smoothstep(0.58, 0.78, engStN.y + (engStSnowNoise - 0.5) * 0.18);
        float engStSnowCov = clamp(uStoneSnow * engStSnowEdge, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.91, 0.94, 0.98), engStSnowCov * 0.86);`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, ${wetRough}, engStWetMask * 0.92);
        roughnessFactor = mix(roughnessFactor, 0.88, engStSnowCov * 0.85);`
      );
  };
  mat.needsUpdate = true;
}

function patchEngBronzePatinaShader(mat) {
  mat.customProgramCacheKey = () => 'cornell-eng-bronze-v1';
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uStoneWet = engStoneWeatherUniforms.uStoneWet;
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vEngBrWPos;\nvarying vec3 vEngBrWNorm;'
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 engBrWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          engBrWp = instanceMatrix * engBrWp;
        #endif
        engBrWp = modelMatrix * engBrWp;
        vEngBrWPos = engBrWp.xyz;
        mat3 engBrNm = mat3(modelMatrix);
        #ifdef USE_INSTANCING
          engBrNm = engBrNm * mat3(instanceMatrix);
        #endif
        vEngBrWNorm = normalize(engBrNm * objectNormal);`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uStoneWet;
        varying vec3 vEngBrWPos;
        varying vec3 vEngBrWNorm;
        float engBrHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float engBrNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(engBrHash(i), engBrHash(i + vec2(1.0, 0.0)), f.x), mix(engBrHash(i + vec2(0.0, 1.0)), engBrHash(i + vec2(1.0, 1.0)), f.x), f.y);
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec3 engBrN = normalize(vEngBrWNorm);
        vec3 engBrV = normalize(cameraPosition - vEngBrWPos);
        float engBrPatch = engBrNoise(vEngBrWPos.xz * 1.45 + vec2(vEngBrWPos.y * 0.9, -vEngBrWPos.y * 0.7));
        float engBrPatinaMask = smoothstep(0.28, 0.85, engBrN.y) * (0.55 + 0.45 * engBrPatch) * 0.22;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.56, 0.48), clamp(engBrPatinaMask, 0.0, 0.72));
        float engBrFresnel = pow(1.0 - clamp(dot(engBrN, engBrV), 0.0, 1.0), 3.0);
        diffuseColor.rgb += vec3(0.78, 0.58, 0.32) * engBrFresnel * 0.20 * (1.0 - engBrPatinaMask * 0.7);
        float engBrWet = clamp(uStoneWet * (0.65 + 0.35 * smoothstep(-0.1, 0.85, engBrN.y)), 0.0, 1.0);
        diffuseColor.rgb *= mix(1.0, 0.82, engBrWet);`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.74, clamp(engBrPatinaMask, 0.0, 0.85));
        roughnessFactor = max(0.14, roughnessFactor - 0.22 * engBrWet);`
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

function makeEngBrushedMetalMaps(w = 128, h = 128, repX = 2, repY = 2) {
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

  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, w, h);
  rg.fillStyle = '#6c6c6c';
  rg.fillRect(0, 0, w, h);

  let seed = 131;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let y = 0; y < h; y += 2) {
    const v = 112 + Math.floor(rand() * 34);
    bg.fillStyle = `rgb(${v},${v},${v})`;
    bg.fillRect(0, y, w, 1);
    const rv = 82 + Math.floor(rand() * 52);
    rg.fillStyle = `rgb(${rv},${rv},${rv})`;
    rg.fillRect(0, y, w, 2);
  }
  // Anodized architectural panel seam grooves
  bg.fillStyle = '#3c3c3c';
  bg.fillRect(0, 0, w, 2);
  bg.fillRect(0, Math.floor(h / 2), w, 1);
  bg.fillRect(0, 0, 2, h);
  rg.fillStyle = '#c8c8c8';
  rg.fillRect(0, 0, w, 2);
  rg.fillRect(0, 0, 2, h);

  const bumpMap = new THREE.CanvasTexture(bc);
  const roughnessMap = new THREE.CanvasTexture(rc);
  for (const t of [bumpMap, roughnessMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repX, repY);
  }
  return { bumpMap, roughnessMap };
}

function makeEngBronzePlaqueTexture(title, subtitle = '', year = '') {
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

  let seed = 1868;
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
  c.fillText('CORNELL ENGINEERING', W / 2, 58);
  c.strokeStyle = 'rgba(232, 203, 136, 0.55)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(W * 0.26, 76);
  c.lineTo(W * 0.74, 76);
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

function makeEngMasonryMaps(style = 'stone', w = 256, h = 256, repX = 3, repY = 3) {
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

  let seed = style === 'brick' ? 73 : style === 'concrete' ? 211 : 47;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const scale = Math.max(1, Math.round(w / 128));

  if (style === 'concrete') {
    bg.fillStyle = '#848484';
    bg.fillRect(0, 0, w, h);
    rg.fillStyle = '#d4d4d4';
    rg.fillRect(0, 0, w, h);
    const seamStep = 32 * scale;
    for (let y = 0; y < h; y += seamStep) {
      bg.fillStyle = '#4e4e4e';
      bg.fillRect(0, y, w, 2 * scale);
      bg.fillStyle = '#a8a8a8';
      bg.fillRect(0, y + 2 * scale, w, scale);
      rg.fillStyle = '#ececec';
      rg.fillRect(0, y, w, 2 * scale);
    }
    for (let i = 0; i < 420; i++) {
      const px = Math.floor(rand() * w);
      const py = Math.floor(rand() * h);
      const bv = 92 + Math.floor(rand() * 68);
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(px, py, 2, 2);
      const rv = 184 + Math.floor(rand() * 56);
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(px, py, 3, 2);
    }
    // Form-tie dimples
    for (let ty = 16 * scale; ty < h; ty += seamStep) {
      for (let tx = 24 * scale; tx < w; tx += 64 * scale) {
        bg.fillStyle = '#343434';
        bg.fillRect(tx, ty, 3 * scale, 3 * scale);
      }
    }
  } else {
    const courseH = (style === 'brick' ? 16 : 32) * scale;
    const blockW = (style === 'brick' ? 32 : 64) * scale;
    const joint = Math.max(2, Math.round(1.6 * scale));
    const bevel = Math.max(1.5, 1.3 * scale);
    // Recessed mortar joints
    bg.fillStyle = '#242424';
    bg.fillRect(0, 0, w, h);
    rg.fillStyle = '#f4f4f4';
    rg.fillRect(0, 0, w, h);
    for (let row = 0; row * courseH < h; row++) {
      const y = row * courseH;
      const off = (row % 2) * Math.floor(blockW * 0.5);
      for (let x = -blockW; x < w + blockW; x += blockW) {
        const bx = x + off + joint;
        const by = y + joint;
        const bw = blockW - joint * 1.5;
        const bh = courseH - joint * 1.5;
        const bv = 138 + Math.floor(rand() * 56);
        bg.fillStyle = `rgb(${bv},${bv},${bv})`;
        bg.fillRect(bx, by, bw, bh);
        // Chamfered top/left highlight & bottom/right shadow bevels
        bg.fillStyle = 'rgb(242,242,242)';
        bg.fillRect(bx, by, bw, bevel);
        bg.fillRect(bx, by, bevel, bh);
        bg.fillStyle = 'rgb(96,96,96)';
        bg.fillRect(bx, by + bh - bevel, bw, bevel);
        bg.fillRect(bx + bw - bevel, by, bevel, bh);
        const rv = style === 'brick'
          ? 176 + Math.floor(rand() * 44)
          : 162 + Math.floor(rand() * 48);
        rg.fillStyle = `rgb(${rv},${rv},${rv})`;
        rg.fillRect(bx, by, bw, bh);
      }
    }
    // Fine micro-pitting grain
    for (let i = 0; i < 280; i++) {
      const px = Math.floor(rand() * w);
      const py = Math.floor(rand() * h);
      const ps = 1 + Math.floor(rand() * 3);
      bg.fillStyle = i % 3 === 0 ? 'rgba(64,64,64,0.28)' : 'rgba(232,232,232,0.18)';
      bg.fillRect(px, py, ps, ps);
      rg.fillStyle = i % 3 === 0 ? 'rgba(235,235,235,0.22)' : 'rgba(155,155,155,0.18)';
      rg.fillRect(px, py, ps, ps);
    }
  }

  const bumpMap = new THREE.CanvasTexture(bc);
  const roughnessMap = new THREE.CanvasTexture(rc);
  for (const t of [bumpMap, roughnessMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repX, repY);
    t.anisotropy = 4;
  }
  return { bumpMap, roughnessMap };
}

function makeEngWoodMaps(w = 128, h = 128, repX = 2, repY = 2) {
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

  bg.fillStyle = '#888888';
  bg.fillRect(0, 0, w, h);
  rg.fillStyle = '#b4b4b4';
  rg.fillRect(0, 0, w, h);

  let seed = 313;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let y = 0; y < h; y += 2) {
    const wave = Math.sin(y * 0.25) * 14;
    const bv = Math.max(40, Math.min(220, Math.round(132 + wave + (rand() - 0.5) * 26)));
    bg.fillStyle = `rgb(${bv},${bv},${bv})`;
    bg.fillRect(0, y, w, 2);
    const rv = Math.max(120, Math.min(235, Math.round(172 - wave * 0.6 + (rand() - 0.5) * 28)));
    rg.fillStyle = `rgb(${rv},${rv},${rv})`;
    rg.fillRect(0, y, w, 2);
  }
  // Cedar/oak plank seams
  for (let py = 0; py < h; py += 24) {
    bg.fillStyle = '#363636';
    bg.fillRect(0, py, w, 2);
    rg.fillStyle = '#e6e6e6';
    rg.fillRect(0, py, w, 2);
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

// Instanced louver fins, twin rails & corner caps around a w x d rooftop rectangle (y0 = fin base)
function addLouverCrest(parent, cx, y0, cz, w, d, finH, mat, { spacing = 0.5, topRail = true } = {}) {
  const spots = [];
  const nx = Math.round(w / spacing);
  const nz = Math.round(d / spacing);
  for (const side of [-1, 1]) {
    for (let i = 1; i < nx; i++) spots.push([cx - w / 2 + (i / nx) * w, cz + (side * d) / 2, 0]);
    for (let i = 1; i < nz; i++) spots.push([cx + (side * w) / 2, cz - d / 2 + (i / nz) * d, Math.PI / 2]);
    for (const y of topRail ? [y0 + finH * 0.3, y0 + finH] : [y0 + finH * 0.3]) {
      addBox(parent, w, 0.05, 0.07, mat, cx, y, cz + (side * d) / 2, false, false);
      addBox(parent, 0.07, 0.05, d, mat, cx + (side * w) / 2, y, cz, false, false);
    }
    for (const sz of [-1, 1]) {
      addBox(parent, 0.26, finH + 0.1, 0.26, mat, cx + (side * w) / 2, y0 + (finH + 0.1) / 2, cz + (sz * d) / 2, false, false);
    }
  }
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.045, finH, 0.18), mat, spots.length);
  const o = new THREE.Object3D();
  spots.forEach(([x, z, r], i) => {
    o.position.set(x, y0 + finH / 2, z);
    o.rotation.y = r;
    o.updateMatrix();
    inst.setMatrixAt(i, o.matrix);
  });
  parent.add(inst);
}

function patchEngGlassShader(mat, variant = 'cool') {
  const isAtrium = variant === 'atrium';
  mat.customProgramCacheKey = () => 'cornell-eng-glass-v4-' + variant;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uNightGlow = engGlassUniforms.uNightGlow;
    shader.uniforms.uRainWet = engGlassUniforms.uRainWet;
    shader.uniforms.uDuskWarmth = engGlassUniforms.uDuskWarmth;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vEngWPos;\nvarying vec3 vEngWNorm;'
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 engWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          engWp = instanceMatrix * engWp;
        #endif
        engWp = modelMatrix * engWp;
        vEngWPos = engWp.xyz;
        mat3 engNm = mat3(modelMatrix);
        #ifdef USE_INSTANCING
          engNm = engNm * mat3(instanceMatrix);
        #endif
        vEngWNorm = normalize(engNm * objectNormal);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uNightGlow;
        uniform float uRainWet;
        uniform float uDuskWarmth;
        varying vec3 vEngWPos;
        varying vec3 vEngWNorm;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        vec3 engN = normalize(vEngWNorm);
        vec3 engUp = abs(engN.y) > 0.85 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
        vec3 engT = normalize(cross(engUp, engN));
        vec3 engB = cross(engN, engT);
        vec2 engTanPos = vec2(dot(vEngWPos, engT), dot(vEngWPos, engB));

        // 1.85m mullion bay & 3.85m floor spandrel rhythm with anti-aliased smoothstep edges
        float engFloorF = fract(engTanPos.y / 3.85);
        float engBayF = fract(engTanPos.x / 1.85);
        float engSpandrel = (1.0 - smoothstep(0.115, 0.145, engFloorF)) + smoothstep(0.935, 0.965, engFloorF);
        float engMullion = (1.0 - smoothstep(0.032, 0.052, engBayF)) + smoothstep(0.948, 0.968, engBayF);
        float engFrame = clamp(engSpandrel + engMullion, 0.0, 1.0);
        float engPaneRough = mix(0.12, 0.06, uRainWet);
        roughnessFactor = mix(engPaneRough, 0.38, engFrame);`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 engV = normalize(cameraPosition - vEngWPos);
        float engNdotV = clamp(abs(dot(engN, engV)), 0.0, 1.0);
        float engFresnel = 0.06 + 0.94 * pow(1.0 - engNdotV, 4.5);

        // Unified 3.7m x 3.85m room cell for bounded interior-box parallax (unshifted cell ID)
        vec2 engRoomCell = vec2(engTanPos.x / 3.7, engTanPos.y / 3.85);
        vec2 engCell = floor(engRoomCell);
        vec2 engRawUV = fract(engRoomCell);
        float engRoomHash = fract(sin(dot(engCell, vec2(127.1, 311.7))) * 43758.5453);
        float engRoomHash2 = fract(sin(dot(engCell, vec2(269.5, 183.3))) * 43758.5453);

        float engNdv = max(engNdotV, 0.14);
        vec2 engParallax = vec2(dot(engV, engT), dot(engV, engB)) / engNdv;
        vec2 engBoxUV = clamp(engRawUV - engParallax * 0.34, 0.0, 1.0);

        // Interior box shading: ceiling + LED troffer strip, back wall, floor, dark desk/monitor line
        float engCeiling = smoothstep(0.76, 0.94, engBoxUV.y);
        float engTroffer = smoothstep(0.83, 0.89, engBoxUV.y) * (1.0 - smoothstep(0.92, 0.96, engBoxUV.y))
          * smoothstep(0.14, 0.22, engBoxUV.x) * (1.0 - smoothstep(0.78, 0.86, engBoxUV.x));
        float engFloor = 1.0 - smoothstep(0.05, 0.18, engBoxUV.y);
        float engDeskLine = smoothstep(0.20, 0.25, engBoxUV.y) * (1.0 - smoothstep(0.35, 0.40, engBoxUV.y))
          * smoothstep(0.10, 0.18, engBoxUV.x) * (1.0 - smoothstep(0.82, 0.90, engBoxUV.x));
        float engBackWall = (0.44 + 0.18 * step(0.45, fract(engBoxUV.x * 2.0 + engRoomHash2)))
          * (1.0 - engDeskLine * 0.62) * (1.0 - engCeiling * 0.45) * (1.0 - engFloor * 0.5);
        float engRoomDepth = 0.28 * engBackWall + 0.30 * engCeiling + 0.72 * engTroffer + 0.10 * engFloor;

        float engOcc = smoothstep(0.26, 0.48, engRoomHash) * (0.70 + 0.30 * engRoomHash2);

        vec3 engSkyRefl = mix(vec3(0.58, 0.76, 0.95), vec3(0.88, 0.54, 0.34), smoothstep(0.12, 0.65, uNightGlow) * (1.0 - smoothstep(0.65, 1.0, uNightGlow)));
        engSkyRefl = mix(engSkyRefl, vec3(0.12, 0.18, 0.30), smoothstep(0.62, 1.0, uNightGlow));
        engSkyRefl = mix(engSkyRefl, vec3(0.96, 0.56, 0.28), uDuskWarmth * 0.48);
        vec3 engWarmInt = mix(vec3(1.0, 0.78, 0.46), vec3(0.66, 0.88, 1.0), ${isAtrium ? '0.16' : 'step(0.72, engRoomHash) * 0.52'});
        engWarmInt = mix(engWarmInt, vec3(1.0, 0.64, 0.28), uDuskWarmth * 0.58);

        float engPane = (1.0 - engFrame) * (1.0 - step(0.85, abs(engN.y)));
        vec3 engGlassCol = mix(diffuseColor.rgb * (0.56 + 0.52 * engRoomDepth), engSkyRefl, clamp(engFresnel * (0.58 + 0.24 * uRainWet) * (1.0 - 0.32 * uNightGlow), 0.0, 0.80));
        vec3 engFrameCol = vec3(0.14, 0.17, 0.21) + vec3(0.24, 0.29, 0.36) * pow(1.0 - engNdotV, 2.5);
        diffuseColor.rgb = mix(engGlassCol, engFrameCol, engFrame * 0.86);
        totalEmissiveRadiance += engSkyRefl * engFresnel * (0.36 + 0.28 * uRainWet) * (1.0 - 0.50 * uNightGlow) * (1.0 - engFrame * 0.82);
        totalEmissiveRadiance += engWarmInt * engPane * engOcc * engRoomDepth * (0.02 + ${isAtrium ? '0.68' : '0.56'} * uNightGlow);`
      );
  };
  mat.needsUpdate = true;
}

function enableShadows(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

function addBox(parent, w, h, d, mat, x = 0, y = 0, z = 0, cast = true, receive = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  enableShadows(mesh, cast, receive);
  parent.add(mesh);
  return mesh;
}

// ============================================================================
// 1. BILL & MELINDA GATES HALL (x = 289.1, z = 334.6)
// ============================================================================
function buildGatesHall(ctx, shared, nightEmissives, animatedRefs) {
  // Exact OSM center (305.3, 339.4) & true ~72m x 40m Morphosis footprint
  const x = 305.3;
  const z = 339.4;
  const y = ctx.getHeight(x, z);

  const g = new THREE.Group();
  g.name = 'GatesHall';
  g.position.set(x, y, z);
  g.rotation.y = -0.14;
  // Local terrain offset under a point of the rotated Gates group (hill rises ~2m toward Campus Rd)
  const cosR = Math.cos(g.rotation.y);
  const sinR = Math.sin(g.rotation.y);
  const gy = (lx, lz) => ctx.getHeight(x + lx * cosR + lz * sinR, z - lx * sinR + lz * cosR) - y;

  const perfTex = createPerforatedMetalTexture();
  const gatesMetalMaps = makeEngBrushedMetalMaps(128, 128, 4, 4);
  const exoskeletonMat = new THREE.MeshStandardMaterial({
    color: 0xd4dbe4,
    map: perfTex,
    bumpMap: gatesMetalMaps.bumpMap,
    bumpScale: 0.016,
    roughnessMap: gatesMetalMaps.roughnessMap,
    roughness: 0.36,
    metalness: 0.78,
    envMapIntensity: 1.30,
  });

  // Morphosis signature sunset-orange metallic underside soffit & atrium frit
  const morphosisOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xe85d1a,
    emissive: new THREE.Color(0xc84308),
    emissiveIntensity: 0.22,
    roughness: 0.38,
    metalness: 0.35,
  });
  nightEmissives.push({ mat: morphosisOrangeMat, day: 0.1, night: 0.78 });

  const coolGlassGlowMat = new THREE.MeshStandardMaterial({
    color: 0xcbe8ff,
    emissive: new THREE.Color(PALETTE.coolGlow),
    emissiveIntensity: 0.22,
    roughness: 0.15,
    metalness: 0.2,
  });
  patchEngGlassShader(coolGlassGlowMat, 'cool');
  nightEmissives.push({
    mat: coolGlassGlowMat,
    day: 0.1,
    night: 0.92,
    baseEmissive: new THREE.Color(PALETTE.coolGlow),
    duskEmissive: new THREE.Color(0xffbd78),
    duskWeight: 0.45,
  });

  const precastColMat = new THREE.MeshStandardMaterial({
    color: 0xc9c6be,
    roughness: 0.82,
    metalness: 0.05,
  });

  // Sunk foundation plinth under the enclosed building only (west plaza is draped on real terrain below)
  addBox(g, 56, 5.2, 42, shared.concreteDark, 11, -2.2, 0, false, true);

  // Main 5-story Viracon glass curtain-wall core (east & center volume, ~20m tall)
  // Floors 1-2 recessed on the west end to carve out the dramatic double-height entrance plaza!
  const lowerH = 8.4;
  const upperH = 12.2;
  // Ground + 2nd floor glass core (recessed east of x=-12) + crisp vertical dark-steel curtain-wall mullions
  addBox(g, 46, lowerH, 32, shared.glassCool, 11, lowerH / 2 + 0.3, 0, true, true);
  for (let mx = -9; mx <= 31; mx += 5) {
    addBox(g, 0.22, lowerH, 0.24, shared.steelDark, mx, lowerH / 2 + 0.3, 16.08, false, false);
    addBox(g, 0.22, lowerH, 0.24, shared.steelDark, mx, lowerH / 2 + 0.3, -16.08, false, false);
  }
  for (let mz = -12; mz <= 12; mz += 6) {
    addBox(g, 0.24, lowerH, 0.22, shared.steelDark, -12.08, lowerH / 2 + 0.3, mz, false, false);
  }
  // Morphosis diagonal steel-skin mullions (InstancedMesh) across lower 2-story recessed glass (N, S, W faces)
  const lowerDiagCount = 8 * 2 * 2 + 4 * 2;
  const lowerDiagInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.18, 9.5, 0.2),
    shared.steelDark,
    lowerDiagCount
  );
  const ldDummy = new THREE.Object3D();
  let ldIdx = 0;
  for (let bi = 0; bi < 8; bi++) {
    const bx = -6.5 + bi * 5;
    for (const sz of [16.12, -16.12]) {
      for (const tilt of [0.5, -0.5]) {
        ldDummy.position.set(bx, lowerH / 2 + 0.3, sz);
        ldDummy.rotation.set(0, 0, tilt);
        ldDummy.scale.set(1, 1, 1);
        ldDummy.updateMatrix();
        lowerDiagInst.setMatrixAt(ldIdx++, ldDummy.matrix);
      }
    }
  }
  for (let bi = 0; bi < 4; bi++) {
    const bz = -9 + bi * 6;
    for (const tilt of [0.56, -0.56]) {
      ldDummy.position.set(-12.12, lowerH / 2 + 0.3, bz);
      ldDummy.rotation.set(tilt, Math.PI / 2, 0);
      ldDummy.scale.set(1, 1, 1);
      ldDummy.updateMatrix();
      lowerDiagInst.setMatrixAt(ldIdx++, ldDummy.matrix);
    }
  }
  lowerDiagInst.instanceMatrix.needsUpdate = true;
  g.add(lowerDiagInst);
  // Floors 3-5 full-length upper glass volume cantilevering dramatically west over the plaza!
  addBox(g, 68, upperH, 34, shared.glassCool, 0, lowerH + upperH / 2 + 0.3, 0, true, true);
  // Vertical end-cap dark-steel mullions on upper east/west glass faces matching lower core
  const upperCapZs = [-15, -10, -5, 0, 5, 10, 15];
  const upperCapInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.22, upperH, 0.20),
    shared.steelDark,
    upperCapZs.length * 2
  );
  const uCapDummy = new THREE.Object3D();
  let uCapIdx = 0;
  for (const cx of [-34.08, 34.08]) {
    for (const cz of upperCapZs) {
      uCapDummy.position.set(cx, lowerH + upperH / 2 + 0.3, cz);
      uCapDummy.rotation.set(0, 0, 0);
      uCapDummy.updateMatrix();
      upperCapInst.setMatrixAt(uCapIdx++, uCapDummy.matrix);
    }
  }
  upperCapInst.instanceMatrix.needsUpdate = true;
  g.add(upperCapInst);

  // Horizontal black floor slab bands & warm glowing interior studio levels (strictly recessed inside glass)
  for (let floor = 0; floor < 5; floor++) {
    const fy = 2.4 + floor * 3.9;
    const isUpper = floor >= 2;
    const w = isUpper ? 68.4 : 46.4;
    const cx = isUpper ? 0 : 11;
    const d = isUpper ? 34.4 : 32.4;
    addBox(g, w, 0.38, d, shared.jetBlack, cx, fy - 1.5, 0, false, false);
    const bandMat = floor === 2 ? morphosisOrangeMat : coolGlassGlowMat;
    addBox(g, w - 2.6, 1.45, d - 2.4, bandMat, cx, fy, 0, false, false);
  }

  // Faceted perforated stainless-steel Morphosis rainscreen skin wrapping North & South upper facades
  const northSkinShape = new THREE.Shape();
  northSkinShape.moveTo(-36, 7.6);
  northSkinShape.lineTo(-10, 7.2);
  northSkinShape.lineTo(35, 1.2);
  northSkinShape.lineTo(35, 21.2);
  northSkinShape.lineTo(-37, 22.0);
  northSkinShape.closePath();

  const skinExtrude = { depth: 0.9, bevelEnabled: false };
  const northSkin = new THREE.Mesh(new THREE.ExtrudeGeometry(northSkinShape, skinExtrude), exoskeletonMat);
  northSkin.position.set(0, 0, -17.9);
  northSkin.rotation.x = 0.06;
  enableShadows(northSkin);
  g.add(northSkin);

  const southSkinShape = new THREE.Shape();
  southSkinShape.moveTo(-36, 8.2);
  southSkinShape.lineTo(-8, 7.6);
  southSkinShape.lineTo(35, 1.5);
  southSkinShape.lineTo(35, 21.2);
  southSkinShape.lineTo(-37, 22.2);
  southSkinShape.closePath();

  const southSkin = new THREE.Mesh(new THREE.ExtrudeGeometry(southSkinShape, skinExtrude), exoskeletonMat);
  southSkin.position.set(0, 0, 17.0);
  southSkin.rotation.x = -0.06;
  enableShadows(southSkin);
  g.add(southSkin);

  // Interlocking Morphosis diagonal steel diagrid / X-truss exoskeleton (InstancedMesh) + horizontal chord rails
  const diagBayCount = 9;
  const diagDummy = new THREE.Object3D();
  // Continuous upper & lower horizontal steel chord rails on North & South facades
  for (const sz of [-18.08, 18.08]) {
    addBox(g, 66.8, 0.48, 0.66, shared.steelDark, 0.4, 21.15, sz, true, false);
    addBox(g, 66.8, 0.48, 0.66, shared.steelDark, 0.4, 8.45, sz, true, false);
  }
  const diagStruts = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.46, 14.6, 0.56),
    shared.steelDark,
    diagBayCount * 4
  );
  diagStruts.castShadow = true;
  const diagGussets = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.18, 1.18, 0.68),
    shared.steelDark,
    diagBayCount * 6
  );
  const diagPinClevises = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.24, 10),
    shared.silverPanel,
    diagBayCount * 6
  );
  let dsIdx = 0;
  let dgIdx = 0;
  let dpIdx = 0;
  for (let i = 0; i < diagBayCount; i++) {
    const rx = -30 + i * 7.6;
    for (const sz of [18.08, -18.08]) {
      // Counter-leaning X-truss diagonal pair
      for (const tilt of [0.34, -0.34]) {
        diagDummy.position.set(rx, 14.8, sz);
        diagDummy.rotation.set(0, 0, tilt);
        diagDummy.scale.set(1, 1, 1);
        diagDummy.updateMatrix();
        diagStruts.setMatrixAt(dsIdx++, diagDummy.matrix);
      }
      // Diamond gusset connector plates & proud cylindrical pin-joint clevis bosses at chord/X-nodes
      for (const gyNode of [8.45, 14.8, 21.15]) {
        const sgn = Math.sign(sz);
        diagDummy.position.set(rx, gyNode, sz + sgn * 0.04);
        diagDummy.rotation.set(0, 0, Math.PI / 4);
        diagDummy.scale.set(1, 1, 1);
        diagDummy.updateMatrix();
        diagGussets.setMatrixAt(dgIdx++, diagDummy.matrix);

        diagDummy.position.set(rx, gyNode, sz + sgn * 0.44);
        diagDummy.rotation.set(Math.PI / 2, 0, 0);
        diagDummy.scale.set(1, 1, 1);
        diagDummy.updateMatrix();
        diagPinClevises.setMatrixAt(dpIdx++, diagDummy.matrix);
      }
    }

    // Staggered faceted stainless-steel rainscreen fins mounted on dark steel stand-off anchor tabs
    if (i < 8) {
      const px = rx + 3.8;
      const tilt = (i % 2 === 0 ? 1 : -1) * 0.085;
      const zOff = (i % 2 === 0 ? 0.28 : 0.06);
      // South facade pleated Morphosis panel + stand-off tabs
      const panelS = addBox(g, 5.8, 10.6, 0.16, exoskeletonMat, px, 15.2, 18.35 + zOff, true, true);
      panelS.rotation.y = tilt;
      addBox(g, 0.22, 0.22, 0.95, shared.steelDark, px - 2.2, 19.2, 17.95, false, false);
      addBox(g, 0.22, 0.22, 0.95, shared.steelDark, px + 2.2, 11.4, 17.95, false, false);
      // North facade pleated Morphosis panel + stand-off tabs
      const panelN = addBox(g, 5.8, 10.6, 0.16, exoskeletonMat, px, 15.2, -18.35 - zOff, true, true);
      panelN.rotation.y = -tilt;
      addBox(g, 0.22, 0.22, 0.95, shared.steelDark, px - 2.2, 19.2, -17.95, false, false);
      addBox(g, 0.22, 0.22, 0.95, shared.steelDark, px + 2.2, 11.4, -17.95, false, false);
    }
  }
  diagStruts.instanceMatrix.needsUpdate = true;
  diagGussets.instanceMatrix.needsUpdate = true;
  diagPinClevises.instanceMatrix.needsUpdate = true;
  g.add(diagStruts, diagGussets, diagPinClevises);

  // Tilted perforated solar-louver sub-blades & dark-steel outrigger support brackets along South facade
  const louverBandYs = [6.4, 10.3, 14.2];
  const louverSubZs = [18.22, 18.44, 18.66, 18.88];
  const louverBlades = new THREE.InstancedMesh(
    new THREE.BoxGeometry(64.0, 0.05, 0.24),
    exoskeletonMat,
    louverBandYs.length * louverSubZs.length
  );
  louverBlades.castShadow = true;
  const outriggerXs = [];
  for (let ox = -29.5; ox <= 32.6; ox += 6.9) outriggerXs.push(ox);
  const louverBrackets = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.12, 0.16, 1.08),
    shared.steelDark,
    louverBandYs.length * outriggerXs.length
  );
  const louverKneeBraces = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.08, 0.08, 0.92),
    shared.steelDark,
    louverBandYs.length * outriggerXs.length
  );
  let lbIdx = 0;
  let brkIdx = 0;
  for (const ly of louverBandYs) {
    for (const lz of louverSubZs) {
      diagDummy.position.set(1.5, ly, lz);
      diagDummy.rotation.set(0.42, 0, 0);
      diagDummy.scale.set(1, 1, 1);
      diagDummy.updateMatrix();
      louverBlades.setMatrixAt(lbIdx++, diagDummy.matrix);
    }
    for (const ox of outriggerXs) {
      diagDummy.position.set(ox, ly - 0.06, 18.46);
      diagDummy.rotation.set(0, 0, 0);
      diagDummy.scale.set(1, 1, 1);
      diagDummy.updateMatrix();
      louverBrackets.setMatrixAt(brkIdx, diagDummy.matrix);

      diagDummy.position.set(ox, ly - 0.34, 18.38);
      diagDummy.rotation.set(-0.56, 0, 0);
      diagDummy.scale.set(1, 1, 1);
      diagDummy.updateMatrix();
      louverKneeBraces.setMatrixAt(brkIdx++, diagDummy.matrix);
    }
  }
  louverBlades.instanceMatrix.needsUpdate = true;
  louverBrackets.instanceMatrix.needsUpdate = true;
  louverKneeBraces.instanceMatrix.needsUpdate = true;
  g.add(louverBlades, louverBrackets, louverKneeBraces);

  // Gates Hall East Facade (facing Grumman Squash Courts / Hoy Garage):
  // Folded perforated stainless-steel corner cheek fins, upper/lower fascia bands, vertical mullions & egress bay
  const eastX = 34.6;
  addBox(g, 1.2, 2.4, 35.6, exoskeletonMat, eastX, 20.1, 0, true, true);
  addBox(g, 1.2, 2.0, 35.6, exoskeletonMat, eastX, 1.4, 0, true, true);
  addBox(g, 1.2, 20.6, 4.6, exoskeletonMat, eastX, 10.9, -15.4, true, true);
  addBox(g, 1.2, 20.6, 4.6, exoskeletonMat, eastX, 10.9, 15.4, true, true);
  // East curtain-wall vertical steel mullions & diagonal exoskeleton bracing struts
  for (let ez = -10.5; ez <= 10.5; ez += 5.25) {
    addBox(g, 0.34, 17.4, 0.32, shared.steelDark, eastX - 0.15, 10.9, ez, false, false);
  }
  const eastDiag1 = addBox(g, 0.32, 18.6, 0.36, shared.steelDark, eastX + 0.15, 11.0, -5.2, true, false);
  eastDiag1.rotation.x = 0.42;
  const eastDiag2 = addBox(g, 0.32, 18.6, 0.36, shared.steelDark, eastX + 0.15, 11.0, 5.2, true, false);
  eastDiag2.rotation.x = -0.42;
  // Grounded East egress vestibule, brushed-steel canopy, concrete apron & 2 stainless bollards
  const eastBaseY = gy(35.6, 0);
  addBox(g, 1.2, 3.6, 4.8, shared.steelDark, eastX - 0.2, eastBaseY + 1.85, 0, true, false);
  addBox(g, 0.16, 3.1, 3.8, shared.glassAtrium, eastX + 0.44, eastBaseY + 1.65, 0, false, false);
  addBox(g, 2.4, 0.28, 6.0, exoskeletonMat, eastX + 1.3, eastBaseY + 3.9, 0, true, false);
  addBox(g, 2.5, 0.1, 6.1, morphosisOrangeMat, eastX + 1.3, eastBaseY + 3.72, 0, false, false);
  addBox(g, 3.6, 1.8, 7.2, shared.concreteDark, eastX + 1.9, eastBaseY - 0.82, 0, false, true);
  for (const bz of [-2.8, 2.8]) {
    const byE = gy(eastX + 3.4, bz);
    addBox(g, 0.2, 0.95, 0.2, shared.silverPanel, eastX + 3.4, byE + 0.48, bz, false, false);
  }

  // Gates Hall South Terrace Entry overlooking Bowers CIS Green (Morphosis secondary south elevation portal)
  const sDoorX = -3.0;
  const sDoorZ = 17.3;
  const sDoorBaseY = gy(sDoorX, sDoorZ + 1.8);
  addBox(g, 6.4, 4.2, 1.2, shared.steelDark, sDoorX, sDoorBaseY + 2.1, sDoorZ - 0.2, true, false);
  addBox(g, 5.2, 3.6, 0.16, shared.glassAtrium, sDoorX, sDoorBaseY + 1.9, sDoorZ + 0.42, false, false);
  addBox(g, 9.2, 0.34, 3.4, exoskeletonMat, sDoorX, sDoorBaseY + 4.45, sDoorZ + 1.75, true, true);
  addBox(g, 9.3, 0.14, 3.5, morphosisOrangeMat, sDoorX, sDoorBaseY + 4.24, sDoorZ + 1.75, false, false);
  const gatesSouthSignMat = createSignMaterial(ctx, 'GATES HALL · SOUTH', '#111111', '#FFFFFF', 512, 96, 0.45);
  nightEmissives.push({ mat: gatesSouthSignMat, day: 0.25, night: 0.95 });
  const southPlaque = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.8), gatesSouthSignMat);
  southPlaque.position.set(sDoorX, sDoorBaseY + 5.05, sDoorZ + 3.46);
  g.add(southPlaque);
  addBox(g, 6.1, 0.95, 0.22, shared.jetBlack, sDoorX, sDoorBaseY + 5.05, sDoorZ + 3.34, true, false);
  // Grounded granite landing + 3 steps + steel handrails down toward Bowers CIS Green promenade
  addBox(g, 9.6, 2.2, 2.6, shared.bluestone, sDoorX, sDoorBaseY - 0.98, sDoorZ + 1.35, false, true);
  for (let s = 0; s < 3; s++) {
    const stZ = sDoorZ + 2.85 + s * 0.52;
    const stTop = sDoorBaseY + 0.12 - (s + 1) * 0.14;
    const stH = Math.max(0.32, stTop - (gy(sDoorX, stZ) - 0.55));
    addBox(g, 7.4, stH, 0.54, shared.limestone, sDoorX, stTop - stH / 2, stZ, false, true);
  }
  for (const rx of [sDoorX - 3.4, sDoorX + 3.4]) {
    const topPostTop = sDoorBaseY + 1.0;
    const botGround = gy(rx, sDoorZ + 4.2);
    const botPostTop = Math.max(botGround + 0.88, sDoorBaseY + 0.56);
    const botPostBot = Math.min(botGround - 0.12, sDoorBaseY - 0.26);
    const botPostH = Math.max(0.88, botPostTop - botPostBot);
    const railLen = Math.hypot(1.7, topPostTop - botPostTop);
    const rail = addBox(g, 0.06, 0.06, railLen, shared.silverPanel, rx, (topPostTop + botPostTop) / 2, sDoorZ + 3.35, false, false);
    rail.rotation.x = Math.atan2(topPostTop - botPostTop, 1.7);
    addBox(g, 0.06, 0.94, 0.06, shared.silverPanel, rx, topPostTop - 0.47, sDoorZ + 2.5, false, false);
    addBox(g, 0.06, botPostH, 0.06, shared.silverPanel, rx, botPostBot + botPostH / 2, sDoorZ + 4.2, false, false);
  }
  // Two DEM-grounded bluestone-and-limestone seat plinths & brushed-steel architectural bollards flanking South steps
  for (const px of [sDoorX - 5.4, sDoorX + 5.4]) {
    const pz = sDoorZ + 3.6;
    const pg = gy(px, pz);
    const pTop = pg + 0.50;
    const pBot = pg - 0.45;
    const pH = pTop - pBot;
    addBox(g, 2.2, pH, 0.92, shared.limestone, px, (pTop + pBot) * 0.5, pz, true, true);
    addBox(g, 2.34, 0.10, 1.04, shared.bluestone, px, pTop + 0.05, pz, true, true);
  }
  const sBollardPostGeo = new THREE.CylinderGeometry(0.10, 0.11, 1.25, 10);
  const sBollardCollarGeo = new THREE.CylinderGeometry(0.15, 0.16, 0.12, 10);
  for (const bx of [sDoorX - 4.15, sDoorX + 4.15]) {
    for (const bz of [sDoorZ + 3.0, sDoorZ + 4.55]) {
      const bg = gy(bx, bz);
      const bPost = new THREE.Mesh(sBollardPostGeo, shared.silverPanel);
      bPost.position.set(bx, bg + 0.28, bz);
      enableShadows(bPost, true, false);
      g.add(bPost);
      const bCollar = new THREE.Mesh(sBollardCollarGeo, shared.steelDark);
      bCollar.position.set(bx, bg + 0.04, bz);
      g.add(bCollar);
    }
  }

  // Iconic deep cantilevered West entrance overhang + sculptural framed stainless-steel prow & orange belly!
  const cantileverGroup = new THREE.Group();
  cantileverGroup.position.set(-24, 8.4, 0);
  // Signature vibrant sunset-orange metallic underside soffit over the west plaza!
  addBox(cantileverGroup, 26, 0.55, 34.4, morphosisOrangeMat, 0, 0, 0, false, true);

  // Morphosis framed panoramic west cantilever facade (recessed 3rd/4th-floor student lounge glazing
  // behind exposed diagonal steel truss, framed by perforated stainless-steel fascia & cheek fins)
  const prowX = -13.0;
  // Top & bottom perforated stainless fascia bands
  addBox(cantileverGroup, 1.5, 2.8, 35.4, exoskeletonMat, prowX, 11.8, 0, true, true);
  addBox(cantileverGroup, 1.5, 2.2, 35.4, exoskeletonMat, prowX, 1.2, 0, true, true);
  // North & south perforated stainless cheek fins framing the panoramic lounge bay
  addBox(cantileverGroup, 1.5, 13.4, 5.4, exoskeletonMat, prowX, 6.6, -15.0, true, true);
  addBox(cantileverGroup, 1.5, 13.4, 5.4, exoskeletonMat, prowX, 6.6, 15.0, true, true);
  // Recessed panoramic student lounge curtain wall & warm interior studio glow
  addBox(cantileverGroup, 0.25, 8.4, 24.8, shared.glassAtrium, prowX + 0.9, 6.4, 0, false, false);
  // Instanced 3D dark-steel vertical mullions (every 2.4m) + 2 horizontal transoms across upper west prow curtain wall
  const prowMullionZs = [];
  for (let mz = -12.0; mz <= 12.01; mz += 2.4) prowMullionZs.push(mz);
  const prowMullionInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.14, 8.4, 0.12),
    shared.steelDark,
    prowMullionZs.length
  );
  const prowDummy = new THREE.Object3D();
  for (let pi = 0; pi < prowMullionZs.length; pi++) {
    prowDummy.position.set(prowX + 0.76, 6.4, prowMullionZs[pi]);
    prowDummy.rotation.set(0, 0, 0);
    prowDummy.updateMatrix();
    prowMullionInst.setMatrixAt(pi, prowDummy.matrix);
  }
  prowMullionInst.instanceMatrix.needsUpdate = true;
  cantileverGroup.add(prowMullionInst);
  for (const ty of [4.6, 8.2]) {
    addBox(cantileverGroup, 0.14, 0.14, 24.8, shared.steelDark, prowX + 0.76, ty, 0, false, false);
  }
  addBox(cantileverGroup, 0.3, 2.2, 23.4, morphosisOrangeMat, prowX + 2.2, 4.2, 0, false, false);
  addBox(cantileverGroup, 0.3, 2.2, 23.4, coolGlassGlowMat, prowX + 2.2, 8.2, 0, false, false);
  // Exposed diagonal structural steel truss spanning the cantilevered west lounge window
  addBox(cantileverGroup, 0.42, 0.36, 25.0, shared.steelDark, prowX + 0.35, 10.3, 0, false, false);
  addBox(cantileverGroup, 0.42, 0.36, 25.0, shared.steelDark, prowX + 0.35, 2.4, 0, false, false);
  for (let tz = -10; tz <= 10; tz += 5) {
    addBox(cantileverGroup, 0.36, 8.0, 0.34, shared.steelDark, prowX + 0.35, 6.35, tz, false, false);
    if (tz < 10) {
      const diag = addBox(cantileverGroup, 0.32, 9.2, 0.28, shared.steelDark, prowX + 0.35, 6.35, tz + 2.5, false, false);
      diag.rotation.x = (tz % 10 === 0 ? 0.56 : -0.56);
    }
  }

  // Sweeping sculptural upper roof canopy / folded metal hood curving across the top of Gates Hall
  const roofHood = addBox(cantileverGroup, 72, 1.4, 36.4, exoskeletonMat, 23, 13.6, 0, true, true);
  roofHood.rotation.z = 0.03;

  // Tapered knife-edge brushed stainless-steel corner prow fins along the cantilevered West hood
  const prowWedgeShape = new THREE.Shape();
  prowWedgeShape.moveTo(0, 0);
  prowWedgeShape.lineTo(1.75, 0.35);
  prowWedgeShape.lineTo(1.75, -0.35);
  prowWedgeShape.closePath();
  const prowKnifeGeo = new THREE.ExtrudeGeometry(prowWedgeShape, { depth: 36.0, bevelEnabled: false });
  prowKnifeGeo.translate(0, 0, -18.0);
  const topKnifeFin = new THREE.Mesh(prowKnifeGeo, shared.silverPanel);
  topKnifeFin.position.set(prowX - 2.25, 13.15, 0);
  enableShadows(topKnifeFin, true, false);
  cantileverGroup.add(topKnifeFin);
  const botKnifeFin = new THREE.Mesh(prowKnifeGeo, shared.silverPanel);
  botKnifeFin.position.set(prowX - 1.95, 0.15, 0);
  botKnifeFin.scale.set(0.72, 0.68, 0.99);
  enableShadows(botKnifeFin, true, false);
  cantileverGroup.add(botKnifeFin);
  const cheekBladeShape = new THREE.Shape();
  cheekBladeShape.moveTo(0, 0);
  cheekBladeShape.lineTo(1.85, 0.6);
  cheekBladeShape.lineTo(1.85, 12.8);
  cheekBladeShape.lineTo(0, 13.3);
  cheekBladeShape.closePath();
  const cheekBladeGeo = new THREE.ExtrudeGeometry(cheekBladeShape, { depth: 0.28, bevelEnabled: false });
  for (const cz of [-17.85, 17.57]) {
    const blade = new THREE.Mesh(cheekBladeGeo, shared.silverPanel);
    blade.position.set(prowX - 2.15, 0.05, cz);
    enableShadows(blade, true, false);
    cantileverGroup.add(blade);
  }

  // Articulated sunset-orange soffit architectural baffle ribs (InstancedMesh) + recessed warm/cool dusk LED coves
  const baffleCount = 18;
  const baffleInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.24, 0.34, 33.4),
    morphosisOrangeMat,
    baffleCount
  );
  const baffleDummy = new THREE.Object3D();
  for (let b = 0; b < baffleCount; b++) {
    const bx = -11.6 + (b / (baffleCount - 1)) * 23.2;
    baffleDummy.position.set(bx, -0.34, 0);
    baffleDummy.rotation.set(0, 0, 0);
    baffleDummy.scale.set(1, 1, 1);
    baffleDummy.updateMatrix();
    baffleInst.setMatrixAt(b, baffleDummy.matrix);
  }
  baffleInst.instanceMatrix.needsUpdate = true;
  cantileverGroup.add(baffleInst);

  // Exposed dark-steel cantilevered I-beam soffit ribs (flange + web), bolted splice cover-plates & stainless reveal channels
  const ribZs = [-14.6, -10.8, -4.4, 4.4, 10.8, 14.6];
  const ribWebInst = new THREE.InstancedMesh(new THREE.BoxGeometry(23.2, 0.36, 0.10), shared.steelDark, ribZs.length);
  const ribFlangeInst = new THREE.InstancedMesh(new THREE.BoxGeometry(23.2, 0.09, 0.36), shared.steelDark, ribZs.length * 2);
  const splicePlateInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.15, 0.34, 0.22), shared.silverPanel, ribZs.length * 2);
  const spliceFlangeInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.15, 0.05, 0.42), shared.silverPanel, ribZs.length * 2);
  let flIdx = 0;
  let spIdx = 0;
  for (let ri = 0; ri < ribZs.length; ri++) {
    const rz = ribZs[ri];
    baffleDummy.position.set(0.2, -0.46, rz);
    baffleDummy.rotation.set(0, 0, 0);
    baffleDummy.scale.set(1, 1, 1);
    baffleDummy.updateMatrix();
    ribWebInst.setMatrixAt(ri, baffleDummy.matrix);
    for (const fy of [-0.30, -0.66]) {
      baffleDummy.position.set(0.2, fy, rz);
      baffleDummy.updateMatrix();
      ribFlangeInst.setMatrixAt(flIdx++, baffleDummy.matrix);
    }
    for (const sx of [-4.2, 4.6]) {
      baffleDummy.position.set(sx, -0.46, rz);
      baffleDummy.updateMatrix();
      splicePlateInst.setMatrixAt(spIdx, baffleDummy.matrix);
      baffleDummy.position.set(sx, -0.71, rz);
      baffleDummy.updateMatrix();
      spliceFlangeInst.setMatrixAt(spIdx++, baffleDummy.matrix);
    }
  }
  ribWebInst.instanceMatrix.needsUpdate = true;
  ribFlangeInst.instanceMatrix.needsUpdate = true;
  splicePlateInst.instanceMatrix.needsUpdate = true;
  spliceFlangeInst.instanceMatrix.needsUpdate = true;
  cantileverGroup.add(ribWebInst, ribFlangeInst, splicePlateInst, spliceFlangeInst);
  // Crisp stainless-steel soffit reveal channels framing the Morphosis orange underside perimeter
  for (const rz of [-17.0, 17.0]) {
    addBox(cantileverGroup, 25.8, 0.10, 0.22, shared.silverPanel, 0, -0.32, rz, false, false);
  }
  for (const rx of [-12.75, 12.75]) {
    addBox(cantileverGroup, 0.22, 0.10, 34.2, shared.silverPanel, rx, -0.32, 0, false, false);
  }

  const warmSoffitCoveMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b5,
    emissive: new THREE.Color(PALETTE.warmGlow),
    emissiveIntensity: 0.24,
    roughness: 0.2,
    metalness: 0.1,
  });
  nightEmissives.push({
    mat: warmSoffitCoveMat,
    day: 0.1,
    night: 1.0,
    baseEmissive: new THREE.Color(PALETTE.warmGlow),
    duskEmissive: new THREE.Color(0xff841c),
  });
  // Two recessed linear LED soffit light coves flanking the central beacon strip
  addBox(cantileverGroup, 22.8, 0.14, 0.42, warmSoffitCoveMat, -0.4, -0.26, -7.8, false, false);
  addBox(cantileverGroup, 22.8, 0.14, 0.42, coolGlassGlowMat, -0.4, -0.26, 7.8, false, false);
  // Glowing LED soffit strip under the orange belly
  const soffitStrip = addBox(cantileverGroup, 20, 0.22, 0.9, coolGlassGlowMat, -1, -0.35, 0, false, false);
  animatedRefs.gatesBeacon = soffitStrip.material;
  g.add(cantileverGroup);

  // Two monumental precast-concrete-clad steel columns + Morphosis angular rock-splinter forms at plaza base
  for (const cz of [-8.8, 8.8]) {
    const col = addBox(g, 2.2, 10.4, 2.2, precastColMat, -30.5, 3.6, cz, true, true);
    col.rotation.z = -0.09;
    // Sculptural angular precast rock splinters at column base (tribute to Ithaca gorges)
    const splZ = cz + (cz > 0 ? 1.8 : -1.8);
    const spl1 = addBox(g, 5.2, 1.8, 3.8, precastColMat, -31.2, gy(-31.2, splZ) + 0.55, splZ, true, true);
    spl1.rotation.y = cz > 0 ? 0.35 : -0.35;
    spl1.rotation.z = 0.14;
  }

  // Double-height glazed entrance vestibule & orange-fritted atrium wall under the cantilever
  addBox(g, 4.5, 9.4, 16.5, shared.glassAtrium, -13.5, 3.5, 0, true, true);
  addBox(g, 0.5, 9.0, 12.0, morphosisOrangeMat, -11.4, 3.5, -3.5, false, false);

  // Rooftop mechanical penthouse & faceted glazed Morphosis atrium skylight monitor
  addBox(g, 26, 2.8, 14, exoskeletonMat, 10, 23.2, -2, true, true);
  const skyMon = new THREE.Group();
  skyMon.position.set(-10, 22.3, 1.5);
  // Asymmetric faceted glazed skylight prism with warm Morphosis orange interior baffle & cool glass facets
  const skyShape = new THREE.Shape();
  skyShape.moveTo(-4.6, 0);
  skyShape.lineTo(4.6, 0);
  skyShape.lineTo(3.8, 2.45);
  skyShape.lineTo(-1.2, 3.25);
  skyShape.lineTo(-4.6, 1.55);
  skyShape.closePath();
  const skyPrismGeo = new THREE.ExtrudeGeometry(skyShape, { depth: 19.6, bevelEnabled: false });
  skyPrismGeo.translate(0, 0, -9.8);
  skyPrismGeo.rotateY(Math.PI / 2);
  const skyGlass = new THREE.Mesh(skyPrismGeo, coolGlassGlowMat);
  skyMon.add(skyGlass);
  // Recessed sunset-orange atrium lightwell baffle inside the skylight monitor
  addBox(skyMon, 17.6, 1.35, 6.2, morphosisOrangeMat, 0, 0.82, 0, false, false);
  // Dark-steel perimeter curb & diagrid skylight framing ribs (InstancedMesh, 0 PointLights)
  addBox(skyMon, 20.2, 0.38, 9.6, shared.steelDark, 0, 0.15, 0, true, false);
  const skyRibCount = 7;
  const skyRibInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.22, 9.4), shared.steelDark, skyRibCount * 2);
  const srDummy = new THREE.Object3D();
  let srIdx = 0;
  for (let ri = 0; ri < skyRibCount; ri++) {
    const rx = -8.4 + (ri / (skyRibCount - 1)) * 16.8;
    // Transverse arch-chord rib across top ridge
    srDummy.position.set(rx, 2.55, 0.4);
    srDummy.rotation.set(0.16, 0, 0);
    srDummy.scale.set(1, 1, 1);
    srDummy.updateMatrix();
    skyRibInst.setMatrixAt(srIdx++, srDummy.matrix);
    // Diagonal diagrid steel strut across skylight slope
    srDummy.position.set(rx, 2.48, 0.4);
    srDummy.rotation.set(0.16, ri % 2 === 0 ? 0.34 : -0.34, 0);
    srDummy.scale.set(1, 1, 1.04);
    srDummy.updateMatrix();
    skyRibInst.setMatrixAt(srIdx++, srDummy.matrix);
  }
  skyRibInst.instanceMatrix.needsUpdate = true;
  skyMon.add(skyRibInst);
  addBox(skyMon, 19.9, 0.22, 0.24, shared.steelDark, 0, 3.28, -1.2, false, false);
  g.add(skyMon);

  // Crisp "BILL & MELINDA GATES HALL" fascia sign mounted cleanly in front of lower west cantilever fascia
  const gatesSignMat = createSignMaterial(ctx, 'BILL & MELINDA GATES HALL', '#111111', '#FFFFFF', 896, 128, 0.65);
  nightEmissives.push({ mat: gatesSignMat, day: 0.35, night: 1.05 });

  const westSign = addBox(g, 0.36, 1.75, 14.8, shared.jetBlack, -38.05, 9.65, 0, true, false);
  const westSignFace = new THREE.Mesh(new THREE.PlaneGeometry(14.2, 1.4), gatesSignMat);
  westSignFace.position.set(-0.2, 0, 0);
  westSignFace.rotation.y = -Math.PI / 2;
  westSign.add(westSignFace);
  addBox(g, 0.42, 0.22, 14.8, morphosisOrangeMat, -38.05, 8.66, 0, false, false);

  // Full Gates Hall West Entry Plaza & Hoy Rd / Campus Rd Streetscape:
  // Granite plaza terrace, stepped amphitheater seating + brushed-steel handrails, 10-loop bike corral,
  // Cornell CIS entrance totem, lighted stainless bollards, benches & Campus Rd TCAT shelter!
  const plazaStone = new THREE.MeshLambertMaterial({ color: '#9c9e9a' });
  const steelRail = new THREE.MeshStandardMaterial({ color: '#bfc6ce', roughness: 0.28, metalness: 0.84 });
  const benchWood = new THREE.MeshLambertMaterial({ color: '#8f603a' });
  const foliageM = new THREE.MeshLambertMaterial({ color: '#3b6e35' });
  const trunkM = new THREE.MeshLambertMaterial({ color: '#5b4432' });
  const bollardGlow = new THREE.MeshStandardMaterial({
    color: '#fff3d4',
    emissive: new THREE.Color('#ffd98a'),
    emissiveIntensity: 0.18,
    roughness: 0.22,
  });
  nightEmissives.push({ mat: bollardGlow, day: 0.12, night: 1.25 });

  // Granite entrance plaza draped exactly on the sloping terrain (no floating deck edges, no buried corners)
  const plazaGeo = new THREE.PlaneGeometry(26, 38, 13, 19);
  plazaGeo.rotateX(-Math.PI / 2);
  const pPos = plazaGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const px = pPos.getX(i) - 25;
    const pz = pPos.getZ(i);
    pPos.setX(i, px);
    pPos.setY(i, gy(px, pz) + 0.08);
  }
  plazaGeo.computeVertexNormals();
  const plaza = new THREE.Mesh(plazaGeo, plazaStone);
  plaza.receiveShadow = true;
  g.add(plaza);
  // Darker bluestone banding strips across the plaza (Cornell paving rhythm), each draped per strip
  for (let bz = -15; bz <= 15; bz += 7.5) {
    const strip = new THREE.PlaneGeometry(26, 0.6, 13, 1);
    strip.rotateX(-Math.PI / 2);
    const sPos = strip.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      const px = sPos.getX(i) - 25;
      const pz = sPos.getZ(i) + bz;
      sPos.setXYZ(i, px, gy(px, pz) + 0.11, pz);
    }
    strip.computeVertexNormals();
    const stripMesh = new THREE.Mesh(strip, shared.bluestone);
    stripMesh.receiveShadow = true;
    g.add(stripMesh);
  }

  // 3-tier granite amphitheater seating steps, built in 6m grounded segments that follow the slope
  // Upgraded with slatted timber seat-top inserts, dark-steel brackets, bronze step-nosing & under-step evening glow
  const ampBracketGeo = new THREE.BoxGeometry(0.62, 0.045, 0.055);
  const ampNosingGeo = new THREE.BoxGeometry(0.05, 0.022, 5.92);
  const ampGlowGeo = new THREE.BoxGeometry(0.032, 0.026, 5.6);
  const ampBulbMat = shared.engLanternBulbMat || bollardGlow;
  const ampBronzeMat = shared.bronzeTrim || steelRail;
  for (let s = 0; s < 3; s++) {
    const tierH = 0.42 * (3 - s);
    const tx = -34.0 - s * 0.85;
    for (let seg = -1; seg <= 1; seg++) {
      const tz = 1.5 + seg * 6;
      const base = gy(tx, tz);
      const topY = base + tierH;
      addBox(g, 0.85, tierH + 0.6, 5.98, plazaStone, tx, base + (tierH - 0.6) / 2, tz, false, true);
      // Brushed-bronze step-nosing strip & recessed warm under-step glow strip along west leading edge
      const nos = new THREE.Mesh(ampNosingGeo, ampBronzeMat);
      nos.position.set(tx - 0.41, topY + 0.011, tz);
      g.add(nos);
      const glw = new THREE.Mesh(ampGlowGeo, ampBulbMat);
      glw.position.set(tx - 0.43, topY - 0.055, tz);
      g.add(glw);
      // Warm timber slatted seat-top inserts clear of handrails at rz = -7.2, 1.5, 10.2
      const subRuns = seg === 0 ? [[tz - 1.55, 2.35], [tz + 1.55, 2.35]] : [[tz + (seg === -1 ? 0.25 : -0.25), 4.8]];
      for (const [subZ, subLen] of subRuns) {
        for (const ox of [-0.18, 0.02, 0.22]) {
          addBox(g, 0.14, 0.04, subLen, shared.warmWood, tx + ox, topY + 0.055, subZ, false, true);
        }
        for (const bOff of [-subLen * 0.36, 0, subLen * 0.36]) {
          const brk = new THREE.Mesh(ampBracketGeo, shared.steelDark);
          brk.position.set(tx + 0.02, topY + 0.022, subZ + bOff);
          g.add(brk);
        }
      }
    }
  }
  // Grounded brushed-steel drinking-fountain & bottle-filler pedestal + bronze Cornell CIS plaza medallion (West/South junction)
  {
    const fx = -16.2;
    const fz = 11.2;
    const fy = gy(fx, fz) + 0.08;
    const df = new THREE.Group();
    df.position.set(fx, fy, fz);
    addBox(df, 0.64, 0.6, 0.64, shared.bluestone, 0, -0.28, 0, false, true);
    addBox(df, 0.36, 1.18, 0.36, shared.silverPanel, 0, 0.59, 0, true, true);
    addBox(df, 0.28, 0.42, 0.14, shared.steelDark, -0.14, 0.88, 0, false, false);
    addBox(df, 0.38, 0.08, 0.38, shared.steelDark, 0, 1.21, 0, false, false);
    addBox(df, 0.34, 0.06, 0.32, shared.silverPanel, -0.32, 0.78, 0, true, true);
    addBox(df, 0.26, 0.05, 0.24, shared.steelDark, -0.32, 0.82, 0, false, false);
    g.add(df);

    const mx = -24.8;
    const mz = 10.2;
    const my = gy(mx, mz) + 0.095;
    const cisMed = new THREE.Group();
    cisMed.position.set(mx, my, mz);
    cisMed.rotation.set(
      Math.atan2(gy(mx, mz - 0.8) - gy(mx, mz + 0.8), 1.6),
      0,
      Math.atan2(gy(mx + 0.8, mz) - gy(mx - 0.8, mz), 1.6)
    );
    const medOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.18, 0.04, 8), shared.bluestone);
    medOuter.position.y = -0.01;
    cisMed.add(medOuter);
    const medRing = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.98, 0.02, 8), ampBronzeMat);
    medRing.position.y = 0.012;
    cisMed.add(medRing);
    const medCore = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.024, 16), shared.steelDark);
    medCore.position.y = 0.016;
    cisMed.add(medCore);
    const cisRayGeo = new THREE.BoxGeometry(1.66, 0.016, 0.065);
    for (let ri = 0; ri < 4; ri++) {
      const r = new THREE.Mesh(cisRayGeo, ri < 2 ? shared.steelDark : ampBronzeMat);
      r.position.y = 0.018;
      r.rotation.y = (ri * Math.PI) / 4;
      cisMed.add(r);
    }
    g.add(cisMed);
  }
  // Crafted brushed-steel handrails stepping down the amphitheater (base plates, knee-rail, mid stanchion & return loops)
  for (const rz of [-7.2, 1.5, 10.2]) {
    const top = gy(-34.0, rz);
    const bot = gy(-36.6, rz);
    const r0 = top + 1.26 + 0.9;
    const r1 = bot + 0.42 + 0.9;
    const rMid = (r0 + r1) * 0.5;
    const spanLen = Math.hypot(2.6, r0 - r1);
    const slopeAng = Math.atan2(r0 - r1, 2.6);
    const rail = new THREE.Mesh(ENG_RAIL_GEO.barX, steelRail);
    rail.scale.set(spanLen + 0.08, 1, 1);
    rail.position.set(-35.3, rMid, rz);
    rail.rotation.z = slopeAng;
    g.add(rail);
    const knee = new THREE.Mesh(ENG_RAIL_GEO.kneeX, steelRail);
    knee.scale.set(spanLen + 0.02, 1, 1);
    knee.position.set(-35.3, rMid - 0.40, rz);
    knee.rotation.z = slopeAng;
    g.add(knee);
    for (const [px, pyTop] of [[-34.0, r0], [-35.3, rMid], [-36.6, r1]]) {
      const post = new THREE.Mesh(ENG_RAIL_GEO.post, steelRail);
      post.scale.set(1, 0.96, 1);
      post.position.set(px, pyTop - 0.48, rz);
      g.add(post);
      const plate = new THREE.Mesh(ENG_RAIL_GEO.plate, steelRail);
      plate.position.set(px, pyTop - 0.88, rz);
      plate.receiveShadow = true;
      g.add(plate);
    }
    for (const [rxOff, ryEnd, endX] of [[-33.92, r0, -33.84], [-36.68, r1, -36.76]]) {
      const rhTop = new THREE.Mesh(ENG_RAIL_GEO.retHorizX, steelRail);
      rhTop.position.set(rxOff, ryEnd, rz);
      g.add(rhTop);
      const rhKnee = new THREE.Mesh(ENG_RAIL_GEO.retHorizX, steelRail);
      rhKnee.position.set(rxOff, ryEnd - 0.40, rz);
      g.add(rhKnee);
      const rv = new THREE.Mesh(ENG_RAIL_GEO.retVert, steelRail);
      rv.position.set(endX, ryEnd - 0.20, rz);
      g.add(rv);
      const rc = new THREE.Mesh(ENG_RAIL_GEO.retCap, steelRail);
      rc.position.set(endX, ryEnd, rz);
      g.add(rc);
    }
  }
  // 10-loop stainless inverted-U bike corral along the plaza edge
  for (let bIdx = 0; bIdx < 10; bIdx++) {
    const bz = -14.5 + bIdx * 0.95;
    const by = gy(-26.5, bz) + 0.08;
    addBox(g, 0.82, 0.06, 0.06, steelRail, -26.5, by + 0.85, bz, false, false);
    addBox(g, 0.06, 0.85, 0.06, steelRail, -26.1, by + 0.42, bz, false, false);
    addBox(g, 0.06, 0.85, 0.06, steelRail, -26.9, by + 0.42, bz, false, false);
  }
  // Cornell CIS wayfinding totem monolith on the north-west plaza corner
  const totY = gy(-32.0, -13.5) + 0.08;
  addBox(g, 0.45, 3.4, 1.15, shared.jetBlack, -32.0, totY + 1.55, -13.5, true, false);
  addBox(g, 0.48, 0.42, 1.18, shared.carnelian, -32.0, totY + 3.0, -13.5, false, false);
  const totemSignMat = createSignMaterial(ctx, 'GATES · CIS', '#111111', '#FFFFFF', 256, 64, 0.4);
  nightEmissives.push({ mat: totemSignMat, day: 0.25, night: 0.9 });
  const totemFace = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.28), totemSignMat);
  totemFace.position.set(-32.24, totY + 2.4, -13.5);
  totemFace.rotation.y = -Math.PI / 2;
  g.add(totemFace);
  // Plaza wooden slat benches + stainless LED bollards
  for (const bz of [-8.5, 7.5, 12.5]) {
    const bby = gy(-21.5, bz) + 0.08;
    addBox(g, 0.72, 0.1, 2.5, benchWood, -21.5, bby + 0.45, bz, false, true);
    addBox(g, 0.6, 0.4, 0.12, shared.steelDark, -21.5, bby + 0.2, bz - 1.0, false, false);
    addBox(g, 0.6, 0.4, 0.12, shared.steelDark, -21.5, bby + 0.2, bz + 1.0, false, false);
    const boy = gy(-30.5, bz) + 0.08;
    addBox(g, 0.2, 0.95, 0.2, steelRail, -30.5, boy + 0.48, bz, false, false);
    addBox(g, 0.22, 0.18, 0.22, bollardGlow, -30.5, boy + 0.98, bz, false, false);
  }
  // Ornamental plaza trees in square cast-iron grates
  for (const [tx, tz] of [[-29.0, -10.5], [-29.0, 13.5], [-18.5, -15.5], [-18.5, 16.0]]) {
    const ty = gy(tx, tz) + 0.08;
    addBox(g, 1.6, 0.06, 1.6, shared.jetBlack, tx, ty + 0.03, tz, false, true);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 3.6, 7), trunkM);
    tr.position.set(tx, ty + 1.7, tz);
    g.add(tr);
    const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(2.3, 1), foliageM);
    cr.position.set(tx, ty + 4.4, tz);
    cr.castShadow = true;
    g.add(cr);
  }
  // Campus Rd TCAT bus shelter on the uphill north edge, seated on a deep concrete pad at real grade
  const shY = gy(-6.0, -24.5);
  const shPadBot = Math.min(gy(-8.7, -25.6), gy(-3.3, -25.6), gy(-8.7, -23.2), gy(-3.3, -23.2)) - 0.35;
  const shPadTop = shY + 0.12;
  const shPadH = Math.max(0.65, shPadTop - shPadBot);
  addBox(g, 5.6, shPadH, 2.7, shared.concreteDark, -6.0, shPadBot + shPadH / 2, -24.3, false, true);
  // Sloped dark-steel shelter roof with Carnelian TCAT fascia & illuminated stop header
  addBox(g, 5.0, 0.18, 2.2, shared.jetBlack, -6.0, shPadTop + 2.68, -24.45, true, false);
  addBox(g, 5.06, 0.08, 2.26, shared.carnelian, -6.0, shPadTop + 2.81, -24.45, false, false);
  const gatesBusSignMat = createSignMaterial(ctx, 'TCAT · GATES HALL · RT 30 / 81', '#111111', '#FFFFFF', 512, 64, 0.45);
  nightEmissives.push({ mat: gatesBusSignMat, day: 0.22, night: 1.0 });
  const gatesBusFace = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.38), gatesBusSignMat);
  gatesBusFace.position.set(-6.0, shPadTop + 2.48, -25.58);
  gatesBusFace.rotation.y = Math.PI;
  g.add(gatesBusFace);
  // Tempered glass rear & side windscreens with crisp dark-steel mullions
  addBox(g, 4.6, 2.38, 0.08, shared.glassAtrium, -6.0, shPadTop + 1.32, -23.5, false, false);
  addBox(g, 0.08, 2.38, 1.72, shared.glassAtrium, -8.35, shPadTop + 1.32, -24.4, false, false);
  addBox(g, 0.08, 2.38, 1.72, shared.glassAtrium, -3.65, shPadTop + 1.32, -24.4, false, false);
  for (const sx of [-8.35, -6.8, -5.2, -3.65]) {
    addBox(g, 0.09, 2.64, 0.09, shared.steelDark, sx, shPadTop + 1.34, -23.5, false, false);
  }
  for (const sx of [-8.35, -3.65]) {
    addBox(g, 0.1, 2.64, 0.1, shared.steelDark, sx, shPadTop + 1.34, -25.3, false, false);
  }
  addBox(g, 4.72, 0.08, 0.1, shared.steelDark, -6.0, shPadTop + 0.18, -23.5, false, false);
  // Slatted wood commuter bench + TCAT route map case
  addBox(g, 3.4, 0.09, 0.52, benchWood, -6.0, shPadTop + 0.48, -23.95, false, true);
  addBox(g, 0.12, 0.44, 0.44, shared.steelDark, -7.4, shPadTop + 0.22, -23.95, false, false);
  addBox(g, 0.12, 0.44, 0.44, shared.steelDark, -4.6, shPadTop + 0.22, -23.95, false, false);
  addBox(g, 0.12, 1.25, 1.15, shared.jetBlack, -8.48, shPadTop + 1.48, -24.45, false, false);
  addBox(g, 0.04, 0.96, 0.9, shared.carnelian, -8.56, shPadTop + 1.48, -24.45, false, false);

  // Recessed warm LED soffit bar & soft additive cantilever entrance halo (0 PointLights)
  const gatesSoffitMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b8,
    emissive: new THREE.Color(0xffb478),
    emissiveIntensity: 0.25,
    roughness: 0.22,
    metalness: 0.05,
  });
  nightEmissives.push({ mat: gatesSoffitMat, day: 0.12, night: 1.15 });
  addBox(g, 1.4, 0.12, 8.4, gatesSoffitMat, -24, 7.65, 0, false, false);
  const gatesHalo = new THREE.Mesh(new THREE.SphereGeometry(4.2, 12, 8), shared.warmHalo);
  gatesHalo.position.set(-24, 7.0, 0);
  enableShadows(gatesHalo, false, false);
  g.add(gatesHalo);
  for (const sz of [-3.2, 0, 3.2]) {
    const entrySprite = new THREE.Sprite(shared.warmEntrySpriteMat);
    entrySprite.position.set(-24, 7.35, sz);
    entrySprite.scale.set(3.4, 3.4, 1);
    g.add(entrySprite);
  }

  return { group: g };
}

// ============================================================================
// 2. DUFFIELD HALL (x = 162.6, z = 387.7)
//    Zimmer Gunsul Frasca (2004): 3-story sunlit glass atrium facing West onto
//    the Engineering Quad with brushed-aluminum roof trusses, Mattin's Cafe &
//    3 AM study tables, North cleanroom/lab wing with arched penthouse & 6
//    stainless exhaust stacks, SE Upson connector, and West & South entrances.
// ============================================================================
function buildDuffieldHall(ctx, shared, nightEmissives, animatedRefs) {
  const x = 162.6;
  const z = 387.7;
  const y = ctx.getHeight(x, z);
  const gy = (lx, lz) => ctx.getHeight(x + lx, z + lz) - y;

  const g = new THREE.Group();
  g.name = 'DuffieldHall';
  g.position.set(x, y, z);

  const warmTableGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffd599,
    emissive: new THREE.Color(PALETTE.warmGlow),
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.05,
  });
  nightEmissives.push({ mat: warmTableGlowMat, day: 0.25, night: 1.55 });

  const laptopGlowMat = new THREE.MeshStandardMaterial({
    color: 0xe6f7ff,
    emissive: new THREE.Color(PALETTE.labCyan),
    emissiveIntensity: 0.5,
    roughness: 0.2,
    metalness: 0.1,
  });
  nightEmissives.push({ mat: laptopGlowMat, day: 0.2, night: 1.3 });

  // Signature yellow-amber cleanroom lighting visible through Knight Lab viewing windows
  const cleanroomAmberMat = new THREE.MeshStandardMaterial({
    color: 0xffd670,
    emissive: new THREE.Color(0xffaa22),
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.1,
  });
  nightEmissives.push({ mat: cleanroomAmberMat, day: 0.3, night: 1.25 });

  const duffieldMetalMaps = makeEngBrushedMetalMaps(128, 128, 3, 2);
  const brushedAlumMat = new THREE.MeshStandardMaterial({
    color: 0xd2d9e2,
    bumpMap: duffieldMetalMaps.bumpMap,
    bumpScale: 0.018,
    roughnessMap: duffieldMetalMaps.roughnessMap,
    roughness: 0.32,
    metalness: 0.82,
  });

  const stainlessPanelMat = new THREE.MeshStandardMaterial({
    color: 0xb6c0cc,
    bumpMap: duffieldMetalMaps.bumpMap,
    bumpScale: 0.022,
    roughnessMap: duffieldMetalMaps.roughnessMap,
    roughness: 0.38,
    metalness: 0.74,
  });

  const atriumGlassMat = new THREE.MeshStandardMaterial({
    color: PALETTE.glassAtrium,
    emissive: new THREE.Color(0xffc97d),
    emissiveIntensity: 0.03,
    transparent: true,
    opacity: 0.34,
    roughness: 0.08,
    metalness: 0.28,
    side: THREE.DoubleSide,
  });
  patchEngGlassShader(atriumGlassMat, 'atrium');
  nightEmissives.push({
    mat: atriumGlassMat,
    day: 0.03,
    sunset: 0.26,
    night: 0.42,
    baseEmissive: new THREE.Color(0xffc97d),
    duskEmissive: new THREE.Color(0xff8e2a),
  });

  const shrubMat = new THREE.MeshStandardMaterial({
    color: 0x2f6835,
    roughness: 0.85,
  });

  const blueLightGlowMat = new THREE.MeshStandardMaterial({
    color: 0x60c5ff,
    emissive: new THREE.Color(0x1e90ff),
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  nightEmissives.push({ mat: blueLightGlowMat, day: 0.35, night: 1.48 });

  // --------------------------------------------------------------------------
  // A. NORTH CLEANROOM & NANOFABRICATION LAB WING (x=-18..+20, z=-53..-12)
  //    Fits inside true OSM footprint (world x=144.6..182.6, z=334.7..375.7)
  // --------------------------------------------------------------------------
  const labCx = 1.0;
  const labCz = -32.5;
  const labW = 38.0;
  const labD = 41.0;

  // Deep sunk granite foundation plinth so no corner floats on the Campus Rd slope
  addBox(g, labW + 0.8, 5.4, labD + 0.8, shared.bluestone, labCx, -2.2, labCz, false, true);
  // Ground-floor warm buff limestone podium
  addBox(g, labW, 4.4, labD, shared.limestone, labCx, 2.6, labCz, true, true);
  // 2nd & 3rd floor brushed stainless-steel architectural cladding
  addBox(g, labW - 0.3, 9.4, labD - 0.3, stainlessPanelMat, labCx, 9.5, labCz, true, true);
  // Crisp roof parapet cornice
  addBox(g, labW + 0.6, 0.55, labD + 0.6, brushedAlumMat, labCx, 14.45, labCz, true, false);

  // Horizontal ribbon lab windows + brushed-aluminum sunshades along West, North & East faces
  for (const fy of [6.8, 11.2]) {
    // West facade ribbon windows facing Engineering Quad
    addBox(g, 0.22, 2.2, labD - 4.0, shared.glassCool, labCx - labW / 2 - 0.02, fy, labCz, false, false);
    addBox(g, 0.85, 0.14, labD - 3.4, brushedAlumMat, labCx - labW / 2 - 0.38, fy + 1.2, labCz, true, false);
    // North facade ribbon windows facing Campus Rd
    addBox(g, labW - 4.0, 2.2, 0.22, shared.glassCool, labCx, fy, labCz - labD / 2 - 0.02, false, false);
    addBox(g, labW - 3.4, 0.14, 0.85, brushedAlumMat, labCx, fy + 1.2, labCz - labD / 2 - 0.38, true, false);
    // East facade ribbon windows facing Phillips Hall & Hoy Rd corridor (compact sunshade clears Phillips west wall)
    addBox(g, 0.22, 2.2, labD - 4.0, shared.glassCool, labCx + labW / 2 + 0.02, fy, labCz, false, false);
    addBox(g, 0.36, 0.14, labD - 3.4, brushedAlumMat, labCx + labW / 2 + 0.18, fy + 1.2, labCz, true, false);
  }
  // Ground-floor Knight Lab cleanroom observation windows (warm amber glow) on West & East faces
  addBox(g, 0.24, 2.0, 24.0, cleanroomAmberMat, labCx - labW / 2 - 0.02, 2.8, labCz, false, false);
  addBox(g, 0.24, 2.0, 18.0, cleanroomAmberMat, labCx + labW / 2 + 0.02, 2.8, labCz - 2.0, false, false);
  // Brushed-aluminum pressure-cap mullions & projecting drip-sills on Knight Lab observation windows
  const klDummy = new THREE.Object3D();
  const klMullionCount = 9 + 7;
  const klMullions = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 2.08, 0.10), brushedAlumMat, klMullionCount);
  let klIdx = 0;
  for (let i = 0; i < 9; i++) {
    klDummy.position.set(labCx - labW / 2 - 0.15, 2.8, labCz - 12.0 + i * 3.0);
    klDummy.rotation.set(0, 0, 0);
    klDummy.scale.set(1, 1, 1);
    klDummy.updateMatrix();
    klMullions.setMatrixAt(klIdx++, klDummy.matrix);
  }
  for (let i = 0; i < 7; i++) {
    klDummy.position.set(labCx + labW / 2 + 0.15, 2.8, labCz - 11.0 + i * 3.0);
    klDummy.updateMatrix();
    klMullions.setMatrixAt(klIdx++, klDummy.matrix);
  }
  klMullions.instanceMatrix.needsUpdate = true;
  g.add(klMullions);
  // Projecting brushed-aluminum drip-sills & head pressure-caps
  addBox(g, 0.38, 0.09, 24.3, brushedAlumMat, labCx - labW / 2 - 0.19, 1.76, labCz, false, false);
  addBox(g, 0.26, 0.08, 24.2, brushedAlumMat, labCx - labW / 2 - 0.14, 3.84, labCz, false, false);
  addBox(g, 0.32, 0.09, 18.3, brushedAlumMat, labCx + labW / 2 + 0.16, 1.76, labCz - 2.0, false, false);
  addBox(g, 0.24, 0.08, 18.2, brushedAlumMat, labCx + labW / 2 + 0.13, 3.84, labCz - 2.0, false, false);
  // Vertical stainless facade pilasters on West, North & East lab elevations
  for (let pz = -50; pz <= -15; pz += 7) {
    addBox(g, 0.42, 13.8, 0.42, brushedAlumMat, labCx - labW / 2 - 0.08, 7.4, pz, true, false);
    addBox(g, 0.42, 13.8, 0.42, brushedAlumMat, labCx + labW / 2 + 0.08, 7.4, pz, true, false);
  }
  for (let px = -15; px <= 17; px += 8) {
    addBox(g, 0.42, 13.8, 0.42, brushedAlumMat, px, 7.4, labCz - labD / 2 - 0.08, true, false);
  }

  // Duffield North Campus Rd Entrance & Terraced Edge (local z = -53..-58)
  const nEntZ = labCz - labD / 2;
  const nBaseY = gy(labCx, nEntZ - 3.4);
  const lift = nBaseY - 0.2;
  const landingTop = lift + 0.52;
  // Recessed glass north vestibule + double doors (staying below first ribbon window at y=5.7)
  addBox(g, 6.2, 3.1, 1.2, shared.steelDark, labCx, landingTop + 1.55, nEntZ + 0.2, true, false);
  addBox(g, 5.0, 2.9, 0.16, shared.glassAtrium, labCx, landingTop + 1.45, nEntZ - 0.44, false, false);
  addBox(g, 0.14, 2.9, 0.22, brushedAlumMat, labCx, landingTop + 1.45, nEntZ - 0.48, false, false);
  // Brushed-aluminum & Carnelian Campus Rd entrance canopy + diagonal tie-rods
  const northCanopy = new THREE.Group();
  northCanopy.position.set(labCx, lift + 3.9, nEntZ - 1.9);
  addBox(northCanopy, 9.8, 0.34, 3.8, brushedAlumMat, 0, 0, 0, true, true);
  addBox(northCanopy, 9.9, 0.12, 3.9, shared.carnelian, 0, -0.22, 0, false, false);
  for (const rx of [-4.0, 4.0]) {
    const rod = addBox(northCanopy, 0.08, 0.08, 3.9, shared.steelDark, rx, 1.25, 0.15, false, false);
    rod.rotation.x = 0.56;
    // Stainless-steel tension-rod clevis turnbuckle & upper/lower clevis anchor forks
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.44, 8), brushedAlumMat);
    tb.position.set(rx, 1.25, 0.15);
    tb.rotation.x = Math.PI / 2 + 0.56;
    northCanopy.add(tb);
    addBox(northCanopy, 0.16, 0.18, 0.26, brushedAlumMat, rx, 0.24, -1.48, false, false);
    addBox(northCanopy, 0.18, 0.22, 0.24, brushedAlumMat, rx, 2.26, 1.78, false, false);
  }
  for (const sx of [-3.6, 0, 3.6]) {
    addBox(northCanopy, 0.18, 0.24, 0.62, brushedAlumMat, sx, -0.32, 1.66, false, false);
    addBox(northCanopy, 0.26, 0.10, 0.12, shared.steelDark, sx, -0.36, 1.46, false, false);
  }
  const northSignMat = createSignMaterial(ctx, 'DUFFIELD HALL · 343 CAMPUS RD', '#111111', '#FFFFFF', 768, 112, 0.55);
  nightEmissives.push({ mat: northSignMat, day: 0.28, night: 1.05 });
  const northBoard = addBox(northCanopy, 8.2, 1.15, 0.26, shared.jetBlack, 0, 0.76, -1.78, true, false);
  const northFace = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 0.9), northSignMat);
  northFace.position.set(0, 0, -0.15);
  northFace.rotation.y = Math.PI;
  northBoard.add(northFace);
  g.add(northCanopy);
  // Grounded bluestone landing + 3 limestone steps + handrails stepping to Campus Rd grade
  addBox(g, 9.8, 2.6, 2.4, shared.bluestone, labCx, landingTop - 1.3, nEntZ - 1.2, false, true);
  for (let s = 0; s < 3; s++) {
    const sz = nEntZ - 2.55 - s * 0.52;
    const stepTop = landingTop - (s + 1) * 0.09;
    const stepH = Math.max(0.32, stepTop - (gy(labCx, sz) - 0.6));
    addBox(g, 7.8, stepH, 0.54, shared.limestone, labCx, stepTop - stepH / 2, sz, false, true);
  }
  for (const rx of [labCx - 3.6, labCx + 3.6]) {
    const botG = gy(rx, nEntZ - 3.9);
    const botTop = Math.max(botG + 0.88, lift + 0.92);
    const botBot = Math.min(botG - 0.12, lift);
    const botH = Math.max(0.92, botTop - botBot);
    const topTop = lift + 1.34;
    const rail = addBox(g, 0.06, 0.06, Math.hypot(1.7, topTop - botTop), brushedAlumMat, rx, (topTop + botTop) / 2, nEntZ - 3.05, false, false);
    rail.rotation.x = -Math.atan2(topTop - botTop, 1.7);
    addBox(g, 0.06, 0.92, 0.06, brushedAlumMat, rx, topTop - 0.46, nEntZ - 2.2, false, false);
    addBox(g, 0.06, botH, 0.06, brushedAlumMat, rx, botBot + botH / 2, nEntZ - 3.9, false, false);
  }
  // Campus Rd north-edge stepped limestone retaining planters flanking the north entry
  for (const px of [-12.5, -7.2, 9.2, 14.5]) {
    const py = gy(px, nEntZ - 1.4);
    addBox(g, 4.2, 1.35, 1.8, shared.limestone, px, py + 0.18, nEntZ - 1.4, true, true);
    const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.72, 0), shrubMat);
    sh.position.set(px, py + 1.1, nEntZ - 1.4);
    enableShadows(sh, true, false);
    g.add(sh);
  }

  // Arched brushed-aluminum mechanical penthouse + 6 signature stainless-steel exhaust stacks!
  addBox(g, 24.0, 2.6, 31.0, stainlessPanelMat, labCx + 1.0, 15.9, labCz, true, true);
  const archPenthouse = new THREE.Mesh(
    new THREE.CylinderGeometry(12.2, 12.2, 31.4, 16, 1, false, -Math.PI * 0.32, Math.PI * 0.64),
    brushedAlumMat
  );
  archPenthouse.rotation.x = Math.PI / 2;
  archPenthouse.scale.set(1.0, 1.0, 0.28);
  archPenthouse.position.set(labCx + 1.0, 15.2, labCz);
  enableShadows(archPenthouse, true, true);
  g.add(archPenthouse);

  const stackGeo = new THREE.CylinderGeometry(0.62, 0.74, 4.8, 12);
  const stackCapGeo = new THREE.CylinderGeometry(0.76, 0.64, 0.32, 12);
  for (const sx of [labCx - 4.2, labCx + 6.2]) {
    for (const sz of [labCz - 9.5, labCz, labCz + 9.5]) {
      const stack = new THREE.Mesh(stackGeo, brushedAlumMat);
      stack.position.set(sx, 19.6, sz);
      enableShadows(stack, true, false);
      g.add(stack);
      const cap = new THREE.Mesh(stackCapGeo, shared.steelDark);
      cap.position.set(sx, 22.1, sz);
      g.add(cap);
    }
  }

  // --------------------------------------------------------------------------
  // B. 3-STORY SUNLIT GLASS ATRIUM (x=-17..+19, z=-12..+25)
  //    Full glazed West & South curtain walls + brushed-aluminum roof trusses
  // --------------------------------------------------------------------------
  const atrCx = 1.0;
  const atrCz = 6.5;
  const atrW = 36.0;
  const atrD = 37.0;
  const atrH = 15.6;

  // Sunk bluestone foundation plinth + warm interior limestone atrium floor
  addBox(g, atrW + 1.4, 5.2, atrD + 1.4, shared.bluestone, atrCx, -2.15, atrCz, false, true);
  addBox(g, atrW - 0.4, 0.36, atrD - 0.4, shared.limestone, atrCx, 0.52, atrCz, false, true);

  // West curtain wall (facing Engineering Quad & Sundial!) — fully transparent so interior shines through
  const westGlass = new THREE.Mesh(new THREE.PlaneGeometry(atrD, atrH), atriumGlassMat);
  westGlass.position.set(atrCx - atrW / 2, atrH / 2 + 0.6, atrCz);
  westGlass.rotation.y = -Math.PI / 2;
  g.add(westGlass);

  // South curtain wall (facing Upson Hall & south quad)
  const southGlass = new THREE.Mesh(new THREE.PlaneGeometry(atrW, atrH), atriumGlassMat);
  southGlass.position.set(atrCx, atrH / 2 + 0.6, atrCz + atrD / 2);
  g.add(southGlass);

  // East wall connecting toward Phillips Hall (warm acoustic wood & limestone + Knight Lab viewing windows)
  addBox(g, 1.2, atrH + 0.4, atrD, shared.limestone, atrCx + atrW / 2 - 0.2, atrH / 2 + 0.6, atrCz, true, true);
  addBox(g, 0.35, 11.0, atrD - 3.0, shared.warmWood, atrCx + atrW / 2 - 0.95, 6.2, atrCz, false, true);
  addBox(g, 0.22, 2.4, 22.0, cleanroomAmberMat, atrCx + atrW / 2 - 1.12, 8.2, atrCz - 2.0, false, false);
  // Exterior East atrium articulation facing Phillips Hall: ribbon glazing, sunshades & vertical aluminum pilasters
  const eastAtrX = atrCx + atrW / 2 + 0.42;
  for (const fy of [6.4, 11.4]) {
    addBox(g, 0.2, 2.3, atrD - 5.0, shared.glassCool, eastAtrX, fy, atrCz, false, false);
    addBox(g, 0.34, 0.12, atrD - 4.4, brushedAlumMat, eastAtrX + 0.17, fy + 1.25, atrCz, true, false);
  }
  for (let ez = -10; ez <= 22; ez += 6.4) {
    addBox(g, 0.34, atrH + 0.2, 0.34, brushedAlumMat, eastAtrX + 0.06, atrH / 2 + 0.6, ez, true, false);
  }
  // Grounded east bluestone service/courtyard apron bridging Duffield & Phillips Hall
  const eastApronY = gy(eastAtrX + 0.58, atrCz);
  addBox(g, 1.1, 2.0, atrD + 2.0, shared.bluestone, eastAtrX + 0.58, eastApronY - 0.92, atrCz, false, true);

  // Brushed-aluminum vertical curtain-wall portal columns & overhead Warren roof trusses
  const trussZs = [-11.5, -5.5, 0.5, 6.5, 12.5, 18.5, 24.5];
  for (const tz of trussZs) {
    // West facade brushed-aluminum vertical portal column
    addBox(g, 0.42, atrH + 0.4, 0.42, brushedAlumMat, atrCx - atrW / 2, atrH / 2 + 0.6, tz, true, false);
    // East interior column
    addBox(g, 0.42, atrH + 0.4, 0.42, brushedAlumMat, atrCx + atrW / 2 - 0.8, atrH / 2 + 0.6, tz, false, false);

    // Overhead brushed-aluminum truss: bottom tension chord + pitched top chords + vertical web struts
    addBox(g, atrW + 0.4, 0.32, 0.3, brushedAlumMat, atrCx, atrH + 0.6, tz, true, false);
    const halfSpan = atrW / 2 + 0.3;
    const rafterW = addBox(g, halfSpan + 0.4, 0.28, 0.26, brushedAlumMat, atrCx - halfSpan / 2, atrH + 1.75, tz, false, false);
    rafterW.rotation.z = 0.125;
    const rafterE = addBox(g, halfSpan + 0.4, 0.28, 0.26, brushedAlumMat, atrCx + halfSpan / 2, atrH + 1.75, tz, false, false);
    rafterE.rotation.z = -0.125;
    // Center king post & quarter-span queen posts
    addBox(g, 0.18, 2.2, 0.18, brushedAlumMat, atrCx, atrH + 1.7, tz, false, false);
    addBox(g, 0.16, 1.15, 0.16, brushedAlumMat, atrCx - 9.0, atrH + 1.18, tz, false, false);
    addBox(g, 0.16, 1.15, 0.16, brushedAlumMat, atrCx + 9.0, atrH + 1.18, tz, false, false);
  }
  // South curtain wall intermediate vertical mullions
  for (let sx = -11; sx <= 13; sx += 6) {
    addBox(g, 0.34, atrH + 0.4, 0.38, brushedAlumMat, sx, atrH / 2 + 0.6, atrCz + atrD / 2, true, false);
  }
  // Horizontal dark-steel curtain-wall mullions + brushed-aluminum West exterior sunshade louvers
  for (const my of [4.8, 9.6, 14.4]) {
    addBox(g, 0.26, 0.22, atrD + 0.3, shared.steelDark, atrCx - atrW / 2 - 0.06, my, atrCz, false, false);
    addBox(g, atrW + 0.3, 0.22, 0.26, shared.steelDark, atrCx, my, atrCz + atrD / 2 + 0.06, false, false);
    if (my >= 9.0) {
      addBox(g, 0.9, 0.1, atrD - 1.2, brushedAlumMat, atrCx - atrW / 2 - 0.48, my + 0.25, atrCz, true, false);
    }
  }
  // Exterior brushed-aluminum vertical cable-truss tension mullions & spider-fitting transom nodes (InstancedMesh)
  const cableWestZs = [-9.5, -7.5, -3.5, -1.5, 2.5, 4.5, 8.5, 10.5, 14.5, 16.5, 20.5, 22.5];
  const cableSouthXs = [-14, -8, -2, 4, 10, 16];
  const cableTotal = cableWestZs.length + cableSouthXs.length;
  const cableMullions = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.045, 0.045, atrH + 0.15, 6),
    brushedAlumMat,
    cableTotal
  );
  const spiderYs = [2.4, 4.8, 7.2, 9.6, 12.0, 14.4];
  const spiderNodes = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.24, 0.24, 0.24),
    brushedAlumMat,
    cableTotal * spiderYs.length
  );
  const cDummy = new THREE.Object3D();
  let cmIdx = 0;
  let spIdx = 0;
  const westCableX = atrCx - atrW / 2 - 0.16;
  for (const cz of cableWestZs) {
    cDummy.position.set(westCableX, atrH / 2 + 0.6, cz);
    cDummy.rotation.set(0, 0, 0);
    cDummy.scale.set(1, 1, 1);
    cDummy.updateMatrix();
    cableMullions.setMatrixAt(cmIdx++, cDummy.matrix);
    for (const sy of spiderYs) {
      cDummy.position.set(westCableX + 0.04, sy, cz);
      cDummy.rotation.set(Math.PI / 4, 0, 0);
      cDummy.scale.set(1, 1, 1);
      cDummy.updateMatrix();
      spiderNodes.setMatrixAt(spIdx++, cDummy.matrix);
    }
  }
  const southCableZ = atrCz + atrD / 2 + 0.16;
  for (const sx of cableSouthXs) {
    cDummy.position.set(sx, atrH / 2 + 0.6, southCableZ);
    cDummy.rotation.set(0, 0, 0);
    cDummy.scale.set(1, 1, 1);
    cDummy.updateMatrix();
    cableMullions.setMatrixAt(cmIdx++, cDummy.matrix);
    for (const sy of spiderYs) {
      cDummy.position.set(sx, sy, southCableZ - 0.04);
      cDummy.rotation.set(0, 0, Math.PI / 4);
      cDummy.scale.set(1, 1, 1);
      cDummy.updateMatrix();
      spiderNodes.setMatrixAt(spIdx++, cDummy.matrix);
    }
  }
  cableMullions.instanceMatrix.needsUpdate = true;
  spiderNodes.instanceMatrix.needsUpdate = true;
  g.add(cableMullions, spiderNodes);

  // Dual-slope translucent glass clerestory roof seated flush on truss top chords
  const roofWest = new THREE.Mesh(new THREE.PlaneGeometry(atrW / 2 + 0.6, atrD + 0.6), atriumGlassMat);
  roofWest.position.set(atrCx - atrW / 4, atrH + 1.82, atrCz);
  roofWest.rotation.set(-Math.PI / 2, 0, 0.125);
  g.add(roofWest);

  const roofEast = new THREE.Mesh(new THREE.PlaneGeometry(atrW / 2 + 0.6, atrD + 0.6), atriumGlassMat);
  roofEast.position.set(atrCx + atrW / 4, atrH + 1.82, atrCz);
  roofEast.rotation.set(-Math.PI / 2, 0, -0.125);
  g.add(roofEast);

  // Crisp brushed-aluminum & Carnelian-accent roof ridge spine
  addBox(g, 0.48, 0.42, atrD + 0.8, brushedAlumMat, atrCx, atrH + 3.0, atrCz, true, false);
  addBox(g, 0.52, 0.14, atrD + 0.84, shared.carnelian, atrCx, atrH + 3.24, atrCz, false, false);

  // --------------------------------------------------------------------------
  // C. INTERIOR ATRIUM: MEZZANINE, MATTIN'S CAFE & 3 AM STUDY TABLES
  // --------------------------------------------------------------------------
  // L-shaped 2nd-floor elevated mezzanine walkway (North & East) with glass/steel guardrails
  addBox(g, atrW - 2.0, 0.42, 5.2, shared.warmWood, atrCx, 5.8, -8.8, true, true);
  addBox(g, atrW - 2.0, 1.05, 0.14, shared.steelDark, atrCx, 6.52, -6.25, false, false);
  addBox(g, 5.4, 0.42, atrD - 7.0, shared.warmWood, atrCx + 14.5, 5.8, atrCz + 2.2, true, true);
  addBox(g, 0.14, 1.05, atrD - 7.0, shared.steelDark, atrCx + 11.85, 6.52, atrCz + 2.2, false, false);

  // Mattin's Cafe counter kiosk on North-West interior floor (visible through West glass!)
  addBox(g, 9.5, 1.15, 2.4, shared.warmWood, -8.5, 1.25, -7.8, true, true);
  addBox(g, 9.7, 0.14, 2.6, shared.limestone, -8.5, 1.88, -7.8, false, true);
  const cafeSignMat = createSignMaterial(ctx, "MATTIN'S CAFE", '#B31B1B', '#FFFFFF', 384, 96, 0.55);
  nightEmissives.push({ mat: cafeSignMat, day: 0.35, night: 1.15 });
  const cafeBoard = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.1), cafeSignMat);
  cafeBoard.position.set(-8.5, 3.8, -11.4);
  g.add(cafeBoard);

  // Warm glowing 3 AM engineering study tables (ground floor & mezzanine)
  const tableGeo = new THREE.BoxGeometry(2.8, 0.14, 1.35);
  const legGeo = new THREE.BoxGeometry(0.12, 0.85, 1.15);
  const lampShadeGeo = new THREE.ConeGeometry(0.32, 0.3, 8);
  const laptopGeo = new THREE.BoxGeometry(0.45, 0.32, 0.05);

  const studyTableCoords = [
    [-11.5, 0.7, 2.0],
    [-11.5, 0.7, 8.5],
    [-11.5, 0.7, 15.0],
    [-4.5, 0.7, 3.0],
    [-4.5, 0.7, 10.5],
    [-4.5, 0.7, 17.5],
    [3.5, 0.7, 5.0],
    [3.5, 0.7, 14.0],
    // Mezzanine 3 AM study tables
    [-6.0, 6.02, -8.6],
    [4.0, 6.02, -8.6],
    [14.5, 6.02, 4.0],
    [14.5, 6.02, 13.0],
  ];

  for (const [tx, ty, tz] of studyTableCoords) {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, ty, tz);

    const top = new THREE.Mesh(tableGeo, shared.warmWood);
    top.position.y = 0.85;
    tGroup.add(top);

    const legL = new THREE.Mesh(legGeo, shared.jetBlack);
    legL.position.set(-1.12, 0.42, 0);
    tGroup.add(legL);

    const legR = new THREE.Mesh(legGeo, shared.jetBlack);
    legR.position.set(1.12, 0.42, 0);
    tGroup.add(legR);

    const lamp = new THREE.Mesh(lampShadeGeo, warmTableGlowMat);
    lamp.position.set(0, 1.95, 0);
    tGroup.add(lamp);
    const lampHalo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), shared.warmHalo);
    lampHalo.position.set(0, 1.95, 0);
    enableShadows(lampHalo, false, false);
    tGroup.add(lampHalo);

    const lap1 = new THREE.Mesh(laptopGeo, laptopGlowMat);
    lap1.position.set(-0.68, 1.08, 0.18);
    lap1.rotation.x = -0.22;
    tGroup.add(lap1);

    const lap2 = new THREE.Mesh(laptopGeo, laptopGlowMat);
    lap2.position.set(0.68, 1.08, -0.18);
    lap2.rotation.x = 0.22;
    tGroup.add(lap2);

    g.add(tGroup);
  }

  // Hanging warm atrium pendant globes along centerline
  for (let lz = -5; lz <= 19; lz += 6) {
    addBox(g, 0.06, 4.0, 0.06, shared.jetBlack, -3.5, 13.4, lz, false, false);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), warmTableGlowMat);
    bulb.position.set(-3.5, 11.3, lz);
    g.add(bulb);
  }
  animatedRefs.duffieldGlowMat = warmTableGlowMat;

  // --------------------------------------------------------------------------
  // D. SOUTH-EAST UPSON CONNECTOR GALLERY (local x=+13.5, z=+25..+41)
  // --------------------------------------------------------------------------
  addBox(g, 11.4, 4.2, 16.5, shared.bluestone, 13.5, -1.6, 33.2, false, true);
  addBox(g, 11.0, 10.6, 16.0, shared.limestone, 13.5, 5.8, 33.2, true, true);
  addBox(g, 0.25, 6.8, 13.0, shared.glassCool, 7.95, 6.2, 33.2, false, false);
  addBox(g, 11.4, 0.45, 16.4, brushedAlumMat, 13.5, 11.3, 33.2, true, false);

  // --------------------------------------------------------------------------
  // E. WEST ENTRANCE PLAZA (facing Engineering Quad & Sundial, x=-17..-25, z=+2..+15)
  // --------------------------------------------------------------------------
  const wEntZ = 8.5;
  // Recessed glass vestibule & double entrance doors
  addBox(g, 1.6, 3.8, 6.4, shared.steelDark, -16.6, 2.5, wEntZ, true, false);
  addBox(g, 0.16, 3.3, 5.2, shared.glassAtrium, -17.36, 2.25, wEntZ, false, false);
  addBox(g, 0.22, 3.4, 0.14, brushedAlumMat, -17.38, 2.3, wEntZ, false, false);
  addBox(g, 0.24, 0.85, 0.08, shared.carnelian, -17.44, 1.85, wEntZ - 0.35, false, false);
  addBox(g, 0.24, 0.85, 0.08, shared.carnelian, -17.44, 1.85, wEntZ + 0.35, false, false);

  // Overhanging brushed-aluminum & glass West Entrance canopy + crisp sign
  const westCanopy = new THREE.Group();
  westCanopy.position.set(-19.5, 4.7, wEntZ);
  addBox(westCanopy, 5.0, 0.36, 11.4, brushedAlumMat, 0, 0, 0, true, true);
  addBox(westCanopy, 5.1, 0.12, 11.5, shared.carnelian, 0, -0.22, 0, false, false);
  // Diagonal steel tension tie-rods anchoring canopy back to portal columns
  for (const rz of [-4.6, 4.6]) {
    const rod = addBox(westCanopy, 4.8, 0.08, 0.08, shared.steelDark, 0.2, 1.4, rz, false, false);
    rod.rotation.z = -0.58;
    // Stainless-steel tension-rod clevis turnbuckle & upper/lower clevis forks
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.48, 8), brushedAlumMat);
    tb.position.set(0.2, 1.4, rz);
    tb.rotation.z = Math.PI / 2 - 0.58;
    westCanopy.add(tb);
    addBox(westCanopy, 0.26, 0.18, 0.16, brushedAlumMat, -1.8, 0.22, rz, false, false);
    addBox(westCanopy, 0.24, 0.22, 0.18, brushedAlumMat, 2.2, 2.58, rz, false, false);
  }
  // Structural canopy spider-brackets along rear portal beam
  for (const sz of [-4.2, -1.4, 1.4, 4.2]) {
    addBox(westCanopy, 0.62, 0.24, 0.18, brushedAlumMat, 2.22, -0.32, sz, false, false);
    addBox(westCanopy, 0.12, 0.10, 0.26, shared.steelDark, 2.02, -0.36, sz, false, false);
  }
  const westSignMat = createSignMaterial(ctx, 'DUFFIELD HALL · ATRIUM', '#111111', '#FFFFFF', 768, 128, 0.55);
  nightEmissives.push({ mat: westSignMat, day: 0.3, night: 1.05 });
  const westBoard = addBox(westCanopy, 0.28, 1.25, 9.2, shared.jetBlack, -2.42, 0.78, 0, true, false);
  const westFace = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 1.0), westSignMat);
  westFace.position.set(-0.16, 0, 0);
  westFace.rotation.y = -Math.PI / 2;
  westBoard.add(westFace);
  g.add(westCanopy);

  // Grounded granite West Entrance landing + 3 wide stone steps + brushed-steel handrails
  const wBaseY = gy(-22.8, wEntZ);
  addBox(g, 4.4, 2.2, 13.6, shared.bluestone, -19.2, -0.55, wEntZ, false, true);
  for (let s = 0; s < 3; s++) {
    const sx = -21.6 - s * 0.55;
    const stepTop = 0.52 - (s + 1) * 0.16;
    const stepH = Math.max(0.3, stepTop - (wBaseY - 0.6));
    addBox(g, 0.58, stepH, 10.6, shared.limestone, sx, stepTop - stepH / 2, wEntZ, false, true);
  }
  for (const rz of [wEntZ - 5.0, wEntZ, wEntZ + 5.0]) {
    const botG = gy(-23.1, rz);
    const botTop = Math.max(botG + 0.88, 0.96);
    const botBot = Math.min(botG - 0.12, 0.04);
    const botH = Math.max(0.95, botTop - botBot);
    const topTop = 1.46;
    const rail = addBox(g, Math.hypot(1.9, topTop - botTop), 0.06, 0.06, brushedAlumMat, -22.15, (topTop + botTop) / 2, rz, false, false);
    rail.rotation.z = Math.atan2(topTop - botTop, 1.9);
    addBox(g, 0.06, 0.95, 0.06, brushedAlumMat, -21.2, topTop - 0.475, rz, false, false);
    addBox(g, 0.06, botH, 0.06, brushedAlumMat, -23.1, botBot + botH / 2, rz, false, false);
  }

  // Flanking limestone planters, benches, 6-loop stainless bike rack & Blue Light phone
  for (const pz of [wEntZ - 6.8, wEntZ + 6.8]) {
    const py = gy(-19.5, pz);
    addBox(g, 1.8, 0.85, 1.8, shared.limestone, -19.5, py + 0.32, pz, true, true);
    const sh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), shrubMat);
    sh.position.set(-19.5, py + 1.05, pz);
    enableShadows(sh, true, false);
    g.add(sh);
  }
  for (const bz of [wEntZ - 9.8, wEntZ + 9.8]) {
    const by = gy(-20.2, bz);
    // Grounded bluestone plinth pad beneath West Plaza bench
    addBox(g, 1.05, 0.52, 2.75, shared.bluestone, -20.2, by - 0.20, bz, false, true);
    addBox(g, 0.68, 0.1, 2.4, shared.warmWood, -20.2, by + 0.46, bz, false, true);
    addBox(g, 0.56, 0.44, 0.12, shared.steelDark, -20.2, by + 0.22, bz - 0.95, false, false);
    addBox(g, 0.56, 0.44, 0.12, shared.steelDark, -20.2, by + 0.22, bz + 0.95, false, false);
  }
  // Two DEM-grounded bluestone courtyard seat plinths framing West Entrance Plaza (x=-23.8, z=2.4 & 14.6)
  for (const sz of [wEntZ - 6.1, wEntZ + 6.1]) {
    const sg = gy(-23.8, sz);
    const sTop = sg + 0.46;
    const sBot = sg - 0.45;
    addBox(g, 0.88, sTop - sBot, 2.1, shared.bluestone, -23.8, (sTop + sBot) * 0.5, sz, true, true);
    addBox(g, 0.98, 0.09, 2.22, shared.limestone, -23.8, sTop + 0.045, sz, true, true);
  }
  // 6-loop stainless inverted-U bike rack along NW Duffield edge
  for (let b = 0; b < 6; b++) {
    const bz = -5.5 + b * 0.95;
    const by = gy(-20.4, bz);
    addBox(g, 0.78, 0.06, 0.06, brushedAlumMat, -20.4, by + 0.82, bz, false, false);
    addBox(g, 0.06, 0.82, 0.06, brushedAlumMat, -20.05, by + 0.41, bz, false, false);
    addBox(g, 0.06, 0.82, 0.06, brushedAlumMat, -20.75, by + 0.41, bz, false, false);
  }
  // Grounded Cornell Engineering bike-repair stand next to NW Duffield bike rack (clear of road lanes)
  {
    const rx = -20.4;
    const rz = -7.0;
    const ry = gy(rx, rz);
    addBox(g, 0.48, 0.16, 0.48, shared.bluestone, rx, ry + 0.04, rz, false, true);
    addBox(g, 0.18, 1.38, 0.14, shared.carnelian, rx, ry + 0.78, rz, true, true);
    addBox(g, 0.42, 0.08, 0.08, shared.steelDark, rx - 0.16, ry + 1.36, rz, false, false);
    addBox(g, 0.12, 0.56, 0.12, shared.steelMid, rx + 0.2, ry + 0.36, rz, false, false);
  }
  // Flush cast-iron storm drainage grates with slotted bars along Duffield West Entrance Plaza
  const grateZs = [wEntZ - 4.1, wEntZ, wEntZ + 4.1];
  const grateBarInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.025, 0.055), shared.jetBlack, grateZs.length * 6);
  let gbIdx = 0;
  for (const gz of grateZs) {
    const dgy = gy(-23.6, gz);
    addBox(g, 0.68, 0.36, 1.14, shared.bluestone, -23.6, dgy - 0.04, gz, false, true);
    addBox(g, 0.54, 0.04, 0.98, shared.steelDark, -23.6, dgy + 0.15, gz, false, true);
    for (let bi = 0; bi < 6; bi++) {
      klDummy.position.set(-23.6, dgy + 0.18, gz - 0.375 + bi * 0.15);
      klDummy.rotation.set(0, 0, 0);
      klDummy.scale.set(1, 1, 1);
      klDummy.updateMatrix();
      grateBarInst.setMatrixAt(gbIdx++, klDummy.matrix);
    }
  }
  grateBarInst.instanceMatrix.needsUpdate = true;
  g.add(grateBarInst);
  // Weathered bluestone coping caps on Duffield West entrance planters
  for (const pz of [wEntZ - 6.8, wEntZ + 6.8]) {
    const py = gy(-19.5, pz);
    addBox(g, 1.94, 0.10, 1.94, shared.bluestone, -19.5, py + 0.78, pz, false, true);
  }

  // Mattin's Cafe Outdoor Patio on NW/West atrium forecourt (local x=-21.2..-27.6, z=-11.5..+0.8)
  const patCx = -24.4;
  const patCz = -5.35;
  const patW = 6.4;
  const patD = 12.3;
  const patTopY = gy(patCx, patCz) + 0.16;
  const patMinG = Math.min(
    gy(patCx - patW / 2, patCz - patD / 2),
    gy(patCx + patW / 2, patCz - patD / 2),
    gy(patCx - patW / 2, patCz + patD / 2),
    gy(patCx + patW / 2, patCz + patD / 2)
  );
  const patBotY = patMinG - 1.1;
  const patH = Math.max(1.2, patTopY - patBotY);
  addBox(g, patW, patH, patD, shared.bluestone, patCx, patBotY + patH / 2, patCz, false, true);
  addBox(g, patW + 0.24, 0.14, patD + 0.24, shared.limestone, patCx, patTopY - 0.04, patCz, false, true);
  // Low limestone & warm-wood perimeter seat wall along West & North patio edges
  addBox(g, 0.56, 0.52, patD - 0.6, shared.limestone, patCx - patW / 2 + 0.28, patTopY + 0.26, patCz, true, true);
  addBox(g, 0.44, 0.08, patD - 0.9, shared.warmWood, patCx - patW / 2 + 0.28, patTopY + 0.56, patCz, true, true);
  addBox(g, patW - 0.6, 0.52, 0.56, shared.limestone, patCx, patTopY + 0.26, patCz - patD / 2 + 0.28, true, true);
  addBox(g, patW - 0.9, 0.08, 0.44, shared.warmWood, patCx, patTopY + 0.56, patCz - patD / 2 + 0.28, true, true);
  // 4 outdoor cafe tables with alternating Carnelian & crisp-white market umbrellas and stools
  const patioTableGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.07, 12);
  const patioStoolGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.06, 10);
  const patioUmbGeo = new THREE.ConeGeometry(1.42, 0.56, 8);
  const patioTables = [
    [-23.1, -9.2, shared.carnelian],
    [-25.6, -6.5, shared.crispWhite],
    [-23.1, -3.8, shared.carnelian],
    [-25.6, -1.2, shared.crispWhite],
  ];
  for (const [tx, tz, uMat] of patioTables) {
    const tGrp = new THREE.Group();
    tGrp.position.set(tx, patTopY + 0.03, tz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.48, 8), brushedAlumMat);
    pole.position.y = 1.24;
    enableShadows(pole, true, false);
    tGrp.add(pole);
    const tTop = new THREE.Mesh(patioTableGeo, shared.warmWood);
    tTop.position.y = 0.76;
    enableShadows(tTop, true, true);
    tGrp.add(tTop);
    const umb = new THREE.Mesh(patioUmbGeo, uMat);
    umb.position.y = 2.44;
    enableShadows(umb, true, false);
    tGrp.add(umb);
    for (const sx of [-0.88, 0.88]) {
      const sSeat = new THREE.Mesh(patioStoolGeo, shared.warmWood);
      sSeat.position.set(sx, 0.48, 0);
      tGrp.add(sSeat);
      addBox(tGrp, 0.08, 0.46, 0.08, shared.steelDark, sx, 0.23, 0, false, false);
    }
    g.add(tGrp);
  }
  // "MATTIN'S CAFE · PATIO" A-frame menu board at south patio entrance
  const menuMat = createSignMaterial(ctx, "MATTIN'S CAFE · PATIO", '#1b1d22', '#ffe4b5', 384, 192, 0.28);
  nightEmissives.push({ mat: menuMat, day: 0.16, night: 0.85 });
  const aFrame = new THREE.Group();
  aFrame.position.set(-22.4, patTopY + 0.04, 0.25);
  aFrame.rotation.y = -0.35;
  for (const side of [-1, 1]) {
    const leg = addBox(aFrame, 0.78, 1.05, 0.05, shared.warmWood, 0, 0.5, side * 0.2, true, false);
    leg.rotation.x = -side * 0.2;
    const mFace = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.78), menuMat);
    mFace.position.set(0, 0.04, side * 0.032);
    if (side < 0) mFace.rotation.y = Math.PI;
    leg.add(mFace);
  }
  g.add(aFrame);
  // 2 sleek dark-steel patio light standards with warm emissive globes + warmHalo (0 PointLights)
  for (const pz of [-10.6, -0.1]) {
    const px = -27.0;
    addBox(g, 0.12, 3.6, 0.12, shared.steelDark, px, patTopY + 1.8, pz, true, false);
    addBox(g, 0.6, 0.08, 0.1, shared.steelDark, px + 0.24, patTopY + 3.55, pz, false, false);
    const pGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), warmTableGlowMat);
    pGlobe.position.set(px + 0.48, patTopY + 3.4, pz);
    g.add(pGlobe);
    const pHalo = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), shared.warmHalo);
    pHalo.position.set(px + 0.48, patTopY + 3.4, pz);
    enableShadows(pHalo, false, false);
    g.add(pHalo);
  }
  // Cornell Blue Light emergency phone at SW corner of Duffield West Plaza
  const blY = gy(-23.2, wEntZ + 11.2);
  addBox(g, 0.34, 2.8, 0.34, shared.jetBlack, -23.2, blY + 1.35, wEntZ + 11.2, true, false);
  addBox(g, 0.36, 0.42, 0.36, shared.carnelian, -23.2, blY + 2.2, wEntZ + 11.2, false, false);
  const blDome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), blueLightGlowMat);
  blDome.position.set(-23.2, blY + 2.88, wEntZ + 11.2);
  g.add(blDome);

  // --------------------------------------------------------------------------
  // F. SOUTH ENTRANCE (facing Upson Hall at local x=-4.0, z=+25..+30)
  // --------------------------------------------------------------------------
  const sEntX = -4.0;
  const sEntZ = atrCz + atrD / 2;
  addBox(g, 5.6, 3.6, 1.4, shared.steelDark, sEntX, 2.4, sEntZ - 0.3, true, false);
  addBox(g, 4.6, 3.2, 0.16, shared.glassAtrium, sEntX, 2.2, sEntZ + 0.36, false, false);

  const southCanopy = new THREE.Group();
  southCanopy.position.set(sEntX, 4.6, sEntZ + 1.9);
  addBox(southCanopy, 9.6, 0.36, 3.8, brushedAlumMat, 0, 0, 0, true, true);
  addBox(southCanopy, 9.7, 0.14, 3.9, shared.carnelian, 0, -0.22, 0, false, false);
  const southSignMat = createSignMaterial(ctx, 'DUFFIELD ATRIUM', '#B31B1B', '#FFFFFF', 512, 128, 0.6);
  nightEmissives.push({ mat: southSignMat, day: 0.3, night: 1.1 });
  const southBoard = addBox(southCanopy, 7.6, 1.25, 0.28, shared.jetBlack, 0, 0.82, 1.78, true, false);
  const southFace = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.0), southSignMat);
  southFace.position.set(0, 0, 0.16);
  southBoard.add(southFace);
  g.add(southCanopy);

  const sBaseY = gy(sEntX, sEntZ + 3.8);
  addBox(g, 9.4, 2.0, 2.4, shared.bluestone, sEntX, -0.45, sEntZ + 1.2, false, true);
  for (let s = 0; s < 3; s++) {
    const sz = sEntZ + 2.55 + s * 0.55;
    const stepTop = 0.5 - (s + 1) * 0.15;
    const stepH = Math.max(0.3, stepTop - (sBaseY - 0.6));
    addBox(g, 8.2, stepH, 0.58, shared.limestone, sEntX, stepTop - stepH / 2, sz, false, true);
  }
  for (const rx of [sEntX - 3.8, sEntX + 3.8]) {
    const botG = gy(rx, sEntZ + 4.0);
    const botTop = Math.max(botG + 0.88, 0.94);
    const botBot = Math.min(botG - 0.12, 0.04);
    const botH = Math.max(0.92, botTop - botBot);
    const topTop = 1.4;
    const rail = addBox(g, 0.06, 0.06, Math.hypot(1.8, topTop - botTop), brushedAlumMat, rx, (topTop + botTop) / 2, sEntZ + 3.1, false, false);
    rail.rotation.x = Math.atan2(topTop - botTop, 1.8);
    addBox(g, 0.06, 0.92, 0.06, brushedAlumMat, rx, topTop - 0.46, sEntZ + 2.2, false, false);
    addBox(g, 0.06, botH, 0.06, brushedAlumMat, rx, botBot + botH / 2, sEntZ + 4.0, false, false);
  }

  // Soft additive warm 3 AM Duffield Atrium aura (0 PointLights)
  const duffieldHalo = new THREE.Mesh(new THREE.SphereGeometry(5.2, 12, 8), shared.warmHalo);
  duffieldHalo.position.set(-4.0, 6.5, 6.5);
  enableShadows(duffieldHalo, false, false);
  g.add(duffieldHalo);

  return { group: g };
}

// ============================================================================
// 3. ENGINEERING QUAD CENTERPIECE ("THE SUNDIAL" & QUAD PLAZA) (x = 95, z = 395)
// ============================================================================
function buildSundialPlaza(ctx, shared, nightEmissives, animatedRefs) {
  const x = 95;
  const z = 395;
  const y = ctx.getHeight(x, z);

  const g = new THREE.Group();
  g.name = 'EngQuadSundialPlaza';
  g.position.set(x, y, z);

  // Circular terraced granite plaza with 4.08m deep skirt foundation (top at y = 0.34, zero hover gap or z-fighting)
  const plazaBase = new THREE.Mesh(new THREE.CylinderGeometry(18.4, 19.0, 4.08, 32), shared.bluestone);
  plazaBase.position.y = -1.70;
  enableShadows(plazaBase, false, true);
  g.add(plazaBase);

  const innerPaving = new THREE.Mesh(new THREE.CylinderGeometry(14.8, 14.8, 0.10, 32), shared.limestone);
  innerPaving.position.y = 0.34;
  enableShadows(innerPaving, false, true);
  g.add(innerPaving);

  // Radial granite sett border on the terrace rim (embedded 0.012, top 0.368, inside the 32-gon edge)
  const settCount = 264;
  const setts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.04, 0.68), shared.limestone, settCount);
  const settDummy = new THREE.Object3D();
  const settTint = new THREE.Color();
  for (let i = 0; i < settCount; i++) {
    const a = (i / settCount) * Math.PI * 2;
    settDummy.position.set(Math.sin(a) * 17.95, 0.348, Math.cos(a) * 17.95);
    settDummy.rotation.y = a;
    settDummy.updateMatrix();
    setts.setMatrixAt(i, settDummy.matrix);
    setts.setColorAt(i, settTint.setScalar(0.62 + 0.26 * ((i * 0.618) % 1)));
  }
  setts.receiveShadow = true;
  g.add(setts);

  // Subtle concentric bluestone border ring at outer edge of inner limestone court (top 0.398 > innerPaving 0.390)
  const outerTrimRing = new THREE.Mesh(new THREE.RingGeometry(14.4, 14.85, 32), shared.bluestone);
  outerTrimRing.rotation.x = -Math.PI / 2;
  outerTrimRing.position.y = 0.398;
  g.add(outerTrimRing);

  // Carnelian red & crisp white inlaid compass rings (strictly separated Y heights -> zero z-fighting)
  const redRing = new THREE.Mesh(new THREE.RingGeometry(5.3, 6.15, 32), shared.carnelian);
  redRing.rotation.x = -Math.PI / 2;
  redRing.position.y = 0.414;
  g.add(redRing);

  const whiteRing = new THREE.Mesh(new THREE.RingGeometry(4.85, 5.3, 32), shared.crispWhite);
  whiteRing.rotation.x = -Math.PI / 2;
  whiteRing.position.y = 0.418;
  g.add(whiteRing);

  // 8 Radial granite walkways (4 cardinal + 4 diagonal) seated directly on plazaBase (0.340..0.406, zero hover)
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const isCardinal = i % 2 === 0;
    const pathW = isCardinal ? 2.6 : 1.75;
    const pathLen = 11.6;
    const rMid = 6.3 + pathLen / 2;
    const path = addBox(
      g,
      pathW,
      0.066,
      pathLen,
      isCardinal ? shared.offWhite : shared.limestone,
      Math.sin(angle) * rMid,
      0.373,
      Math.cos(angle) * rMid,
      false,
      true
    );
    path.rotation.y = angle;
  }

  const seatCopeGeo = makeChamferCapGeo(3.64, 0.13, 0.92, 0.045);
  // Cascadilla-Gorge-inspired low granite seat walls framing the outer terrace quadrants (r=15.8, seated on terrace)
  for (let i = 0; i < 4; i++) {
    const baseAngle = (i * Math.PI) / 2 + Math.PI / 8;
    for (let seg = 0; seg < 2; seg++) {
      const a = baseAngle + seg * (Math.PI / 4) - Math.PI / 16;
      const sx = Math.cos(a) * 15.8;
      const sz = Math.sin(a) * 15.8;
      const wall = addBox(g, 3.4, 0.52, 0.72, shared.limestone, sx, 0.51, sz, true, true);
      wall.rotation.y = -a + Math.PI / 2;
      const cap = new THREE.Mesh(seatCopeGeo, shared.limestone);
      cap.position.set(sx, 0.825, sz);
      enableShadows(cap, false, true);
      g.add(cap);
      const toe = addBox(g, 3.48, 0.14, 0.8, shared.steelDark, sx, 0.39, sz, false, true);
      cap.rotation.y = toe.rotation.y = -a + Math.PI / 2;
    }
  }

  // Sculptural Dale Corson Engineering Quad Sundial Monument at center
  const sundial = new THREE.Group();
  sundial.position.y = 0.40;

  // Stepped octagonal bluestone & jet-black granite pedestal with beveled stone plinth collars
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.7, 0.55, 8), shared.bluestone);
  step1.position.y = 0.27;
  enableShadows(step1);
  sundial.add(step1);

  const step1Bevel = new THREE.Mesh(new THREE.CylinderGeometry(3.32, 3.46, 0.09, 8), shared.limestone);
  step1Bevel.position.y = 0.56;
  enableShadows(step1Bevel, false, true);
  sundial.add(step1Bevel);

  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.65, 8), shared.jetBlack);
  step2.position.y = 0.87;
  enableShadows(step2);
  sundial.add(step2);

  const step2Bevel = new THREE.Mesh(new THREE.CylinderGeometry(2.14, 2.34, 0.08, 8), shared.bluestone);
  step2Bevel.position.y = 1.21;
  enableShadows(step2Bevel, false, true);
  sundial.add(step2Bevel);

  // Engraved cast-bronze dedication plaque on the north face of the pedestal in beveled frame with 4 corner studs
  const plaqueTex = makeEngBronzePlaqueTexture('CORSON SUNDIAL', 'ENGINEERING QUADRANGLE', "42°26'N 76°29'W");
  const plaqueMat = new THREE.MeshStandardMaterial({
    color: plaqueTex ? 0xffffff : 0x8c6d36,
    map: plaqueTex,
    emissive: new THREE.Color(0x5c441e),
    emissiveMap: plaqueTex || undefined,
    emissiveIntensity: 0.12,
    roughness: 0.40,
    metalness: 0.58,
  });
  nightEmissives.push({ mat: plaqueMat, day: 0.12, night: 0.72 });
  const plaqueGroup = new THREE.Group();
  plaqueGroup.position.set(0, 0.88, -2.36);
  plaqueGroup.rotation.y = Math.PI;
  const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.54, 0.05), shared.steelDark);
  plaqueGroup.add(plaqueFrame);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.46), plaqueMat);
  plaque.position.z = 0.030;
  plaqueGroup.add(plaque);
  const pStudGeo = new THREE.CylinderGeometry(0.016, 0.018, 0.022, 8);
  pStudGeo.rotateX(Math.PI / 2);
  for (const sx of [-0.57, 0.57]) {
    for (const sy of [-0.22, 0.22]) {
      const st = new THREE.Mesh(pStudGeo, shared.steelDark);
      st.position.set(sx, sy, 0.028);
      plaqueGroup.add(st);
    }
  }
  sundial.add(plaqueGroup);

  // 4 inlaid cardinal compass medallions (N/E/S/W) on the outer plaza rings
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x9c7a3c,
    roughness: 0.32,
    metalness: 0.78,
  });
  const giltMat = new THREE.MeshStandardMaterial({
    color: 0xe8c468,
    emissive: new THREE.Color(0xc89632),
    emissiveIntensity: 0.25,
    roughness: 0.24,
    metalness: 0.84,
  });
  nightEmissives.push({ mat: giltMat, day: 0.2, night: 0.95 });

  for (const [label, mx, mz] of [
    ['N', 0, -12.6],
    ['E', 12.6, 0],
    ['S', 0, 12.6],
    ['W', -12.6, 0],
  ]) {
    const medRim = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.96, 0.06, 20), bronzeMat);
    medRim.position.set(mx, 0.41, mz);
    g.add(medRim);
    const medMat = createSignMaterial(ctx, label, '#231e18', '#f0cf7b', 128, 128, 0.16);
    nightEmissives.push({ mat: medMat, day: 0.14, night: 0.7 });
    const medFace = new THREE.Mesh(new THREE.CircleGeometry(0.8, 20), medMat);
    medFace.rotation.x = -Math.PI / 2;
    medFace.position.set(mx, 0.445, mz);
    g.add(medFace);
  }

  // Dial plate (brushed steel/limestone disc with crisp Roman-numeral & analemma CanvasTexture)
  const dialPlate = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.1, 0.22, 24), shared.silverPanel);
  dialPlate.position.y = 1.3;
  enableShadows(dialPlate);
  sundial.add(dialPlate);

  // Engraved bronze degree/hour patina ring around dial plate + 24 brushed-bronze meridian degree collar notches + 12 radial hour-tick inlays
  const patinaRing = new THREE.Mesh(new THREE.TorusGeometry(2.04, 0.055, 8, 32), bronzeMat);
  patinaRing.rotation.x = Math.PI / 2;
  patinaRing.position.y = 1.40;
  sundial.add(patinaRing);
  {
    const notchInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.045, 0.14), bronzeMat, 24);
    const nDummy = new THREE.Object3D();
    for (let ni = 0; ni < 24; ni++) {
      const na = (ni / 24) * Math.PI * 2;
      const major = ni % 3 === 0 ? 1.45 : 1.0;
      nDummy.position.set(Math.sin(na) * 2.04, 1.43, Math.cos(na) * 2.04);
      nDummy.rotation.set(0, na, 0);
      nDummy.scale.set(major, 1, major);
      nDummy.updateMatrix();
      notchInst.setMatrixAt(ni, nDummy.matrix);
    }
    notchInst.instanceMatrix.needsUpdate = true;
    sundial.add(notchInst);
  }
  for (let h = 0; h < 12; h++) {
    const ha = (h / 12) * Math.PI * 2;
    const tick = addBox(
      g,
      0.08,
      0.03,
      0.42,
      bronzeMat,
      Math.sin(ha) * 5.72,
      0.426,
      Math.cos(ha) * 5.72,
      false,
      true
    );
    tick.rotation.y = ha;
  }

  let dialFaceTex = null;
  if (typeof document !== 'undefined') {
    const ds = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = ds;
    canvas.height = ds;
    const c2d = canvas.getContext('2d');
    if (c2d) {
      const r = ds / 2;
      const bgGrad = c2d.createRadialGradient(r, r, r * 0.08, r, r, r);
      bgGrad.addColorStop(0, '#d8dadf');
      bgGrad.addColorStop(0.75, '#c6c9ce');
      bgGrad.addColorStop(1, '#aeb2b8');
      c2d.fillStyle = bgGrad;
      c2d.beginPath();
      c2d.arc(r, r, r - 4, 0, Math.PI * 2);
      c2d.fill();

      // Aged bronze outer & inner chapter rings + subtle gilt inner fillet
      c2d.strokeStyle = '#6f5528';
      c2d.lineWidth = 26;
      c2d.beginPath();
      c2d.arc(r, r, r - 22, 0, Math.PI * 2);
      c2d.stroke();
      c2d.lineWidth = 7;
      c2d.beginPath();
      c2d.arc(r, r, r - 150, 0, Math.PI * 2);
      c2d.stroke();
      c2d.strokeStyle = '#b48c44';
      c2d.lineWidth = 3.5;
      c2d.beginPath();
      c2d.arc(r, r, r - 164, 0, Math.PI * 2);
      c2d.stroke();

      // 72 radial degree ticks (every 5°) around outer chapter ring
      for (let di = 0; di < 72; di++) {
        const da = (di / 72) * Math.PI * 2 - Math.PI / 2;
        const isMajor = di % 6 === 0;
        const inner = isMajor ? r - 64 : r - 48;
        c2d.strokeStyle = isMajor ? '#2c2214' : '#5e4924';
        c2d.lineWidth = isMajor ? 5 : 2.2;
        c2d.beginPath();
        c2d.moveTo(r + Math.cos(da) * inner, r + Math.sin(da) * inner);
        c2d.lineTo(r + Math.cos(da) * (r - 36), r + Math.sin(da) * (r - 36));
        c2d.stroke();
      }

      // Crisp serif Roman numerals around chapter ring
      const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      c2d.fillStyle = '#201a12';
      c2d.font = 'bold 64px Georgia, "Times New Roman", serif';
      c2d.textAlign = 'center';
      c2d.textBaseline = 'middle';
      for (let hi = 0; hi < 12; hi++) {
        const ha = (hi / 12) * Math.PI * 2 - Math.PI / 2;
        c2d.fillText(romans[hi], r + Math.cos(ha) * (r - 104), r + Math.sin(ha) * (r - 104));
      }

      // Engraved figure-8 solar analemma curve across inner dial
      c2d.strokeStyle = '#8b2323';
      c2d.lineWidth = 8;
      c2d.beginPath();
      for (let step = 0; step <= 96; step++) {
        const th = (step / 96) * Math.PI * 2;
        const ax = r + Math.sin(th * 2) * 76;
        const ay = r - Math.sin(th) * 224;
        if (step === 0) c2d.moveTo(ax, ay);
        else c2d.lineTo(ax, ay);
      }
      c2d.stroke();

      // Compass crosshairs & Cornell Corson Sundial latitude/longitude inscription
      c2d.strokeStyle = '#6f5528';
      c2d.lineWidth = 4.5;
      c2d.beginPath();
      c2d.moveTo(r, 168);
      c2d.lineTo(r, ds - 168);
      c2d.moveTo(168, r);
      c2d.lineTo(ds - 168, r);
      c2d.stroke();
      c2d.fillStyle = '#3c2e16';
      c2d.font = 'bold 28px Georgia, "Times New Roman", serif';
      c2d.fillText("42°26'N 76°29'W · CORSON SUNDIAL", r, ds - 208);

      dialFaceTex = new THREE.CanvasTexture(canvas);
      dialFaceTex.colorSpace = THREE.SRGBColorSpace;
      dialFaceTex.anisotropy = 8;
      dialFaceTex.needsUpdate = true;
    }
  }
  const dialFaceMat = new THREE.MeshStandardMaterial({
    color: dialFaceTex ? 0xffffff : 0xc9ccd0,
    map: dialFaceTex,
    roughness: 0.36,
    metalness: 0.52,
  });
  const dialFaceMesh = new THREE.Mesh(new THREE.CircleGeometry(2.01, 32), dialFaceMat);
  dialFaceMesh.rotation.x = -Math.PI / 2;
  dialFaceMesh.position.y = 1.415;
  sundial.add(dialFaceMesh);

  // 12 radial hour markers around the dial
  const tickGeo = new THREE.BoxGeometry(0.08, 0.06, 0.45);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tick = new THREE.Mesh(tickGeo, i % 3 === 0 ? shared.carnelian : shared.jetBlack);
    tick.position.set(Math.sin(a) * 1.65, 1.44, Math.cos(a) * 1.65);
    tick.rotation.y = a;
    sundial.add(tick);
  }

  // Sculptural triangular gnomon aligned north-south (Ithaca latitude ~42.45 deg)
  const gnomonShape = new THREE.Shape();
  gnomonShape.moveTo(-1.35, 0);
  gnomonShape.lineTo(1.35, 0);
  gnomonShape.lineTo(-0.45, 3.85);
  gnomonShape.lineTo(-0.95, 3.6);
  gnomonShape.closePath();

  const gnomon = new THREE.Mesh(
    new THREE.ExtrudeGeometry(gnomonShape, { depth: 0.22, bevelEnabled: false }),
    shared.steelDark
  );
  gnomon.position.set(-0.11, 1.42, 0);
  gnomon.rotation.y = Math.PI / 2;
  enableShadows(gnomon);
  sundial.add(gnomon);

  // Armillary equatorial steel ring encircling the gnomon
  const armillary = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.1, 8, 24), shared.carnelian);
  armillary.position.y = 2.85;
  armillary.rotation.x = 0.74; // ~42.4 degrees for Ithaca latitude
  enableShadows(armillary);
  sundial.add(armillary);

  // Perpendicular bronze meridian armillary ring (North-South YZ plane)
  const meridianRing = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.085, 8, 28), bronzeMat);
  meridianRing.position.y = 2.85;
  meridianRing.rotation.y = Math.PI / 2;
  enableShadows(meridianRing);
  sundial.add(meridianRing);

  // Gilt arrow-tipped polar axis rod aligned to Ithaca's 42.45°N latitude
  const polarAxis = new THREE.Group();
  polarAxis.position.set(0, 2.85, 0);
  polarAxis.rotation.x = -(Math.PI / 2 - 0.741);
  const axisShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 4.35, 8), giltMat);
  enableShadows(axisShaft, true, false);
  polarAxis.add(axisShaft);
  const axisHead = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.44, 6), giltMat);
  axisHead.position.y = 2.3;
  polarAxis.add(axisHead);
  const axisTail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.42, 0.04), giltMat);
  axisTail.position.y = -2.1;
  polarAxis.add(axisTail);
  sundial.add(polarAxis);

  // Subtle warm-gold gnomon time-of-day indicator sweeping across the dial face
  const dialPointer = new THREE.Group();
  dialPointer.position.set(0, 1.455, 0);
  addBox(dialPointer, 0.06, 0.035, 1.55, giltMat, 0, 0, -0.78, false, false);
  const ptrTip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), giltMat);
  ptrTip.position.set(0, 0.02, -1.55);
  dialPointer.add(ptrTip);
  sundial.add(dialPointer);
  animatedRefs.sundialPointer = dialPointer;

  // Solar-arc glowing orb indicator on the armillary ring (animated with timeOfDay)
  const orbMat = new THREE.MeshStandardMaterial({
    color: PALETTE.crispWhite,
    emissive: new THREE.Color(PALETTE.warmGlow),
    emissiveIntensity: 0.5,
    roughness: 0.2,
    metalness: 0.3,
  });
  nightEmissives.push({ mat: orbMat, day: 0.3, night: 1.4 });
  const solarOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), orbMat);
  solarOrb.position.set(0, 4.1, -0.7);
  sundial.add(solarOrb);
  animatedRefs.sundialOrb = solarOrb;

  g.add(sundial);

  // 6 Light Poles with waving Carnelian Red & Jet Black Cornell Engineering banners
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 6.4, 8);
  const lanternGeo = new THREE.SphereGeometry(0.32, 10, 8);
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e7,
    emissive: new THREE.Color(0xffe4b5),
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  nightEmissives.push({ mat: lanternMat, day: 0.15, night: 1.5 });

  const redBannerMat = createSignMaterial(ctx, 'CORNELL', '#B31B1B', '#FFFFFF', 256, 128, 0.18);
  const blackBannerMat = createSignMaterial(ctx, 'BIG RED', '#111111', '#FFFFFF', 256, 128, 0.18);
  const bannerGeo = new THREE.BoxGeometry(0.78, 1.85, 0.05);

  const banners = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const px = Math.cos(angle) * 14.8;
    const pz = Math.sin(angle) * 14.8;

    const poleGroup = new THREE.Group();
    poleGroup.position.set(px, 0.3, pz);
    poleGroup.rotation.y = -angle;

    const pole = new THREE.Mesh(poleGeo, shared.jetBlack);
    pole.position.y = 3.2;
    enableShadows(pole);
    poleGroup.add(pole);

    // Pedestal collar
    addBox(poleGroup, 0.55, 0.6, 0.55, shared.jetBlack, 0, 0.3, 0, true, true);

    // Top lantern globe with dark-metal neck collar & conical weather cap
    const lanternCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.13, 0.2, 8), shared.jetBlack);
    lanternCollar.position.y = 6.28;
    poleGroup.add(lanternCollar);
    const lantern = new THREE.Mesh(lanternGeo, lanternMat);
    lantern.position.y = 6.55;
    poleGroup.add(lantern);
    const lanternHalo = new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), shared.ivoryHalo);
    lanternHalo.position.y = 6.55;
    enableShadows(lanternHalo, false, false);
    poleGroup.add(lanternHalo);
    const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 8), shared.jetBlack);
    lanternCap.position.y = 6.92;
    poleGroup.add(lanternCap);

    // Banner crossbars
    addBox(poleGroup, 1.95, 0.08, 0.08, shared.steelMid, 0, 5.25, 0, false, false);

    // Left (Carnelian Red) & Right (Jet Black) hanging banners pivoted from top
    const bPivotL = new THREE.Group();
    bPivotL.position.set(-0.56, 5.2, 0);
    const bMeshL = new THREE.Mesh(bannerGeo, redBannerMat);
    bMeshL.position.y = -0.96;
    enableShadows(bMeshL, true, false);
    bPivotL.add(bMeshL);
    poleGroup.add(bPivotL);
    banners.push({ pivot: bPivotL, phase: i * 1.1 });

    const bPivotR = new THREE.Group();
    bPivotR.position.set(0.56, 5.2, 0);
    const bMeshR = new THREE.Mesh(bannerGeo, blackBannerMat);
    bMeshR.position.y = -0.96;
    enableShadows(bMeshR, true, false);
    bPivotR.add(bMeshR);
    poleGroup.add(bPivotR);
    banners.push({ pivot: bPivotR, phase: i * 1.1 + 0.6 });

    g.add(poleGroup);
  }
  animatedRefs.banners = banners;

  // 6 Outdoor study benches & stone planters along the plaza perimeter
  const seatGeo = new THREE.BoxGeometry(2.6, 0.12, 0.62);
  const backGeo = new THREE.BoxGeometry(2.6, 0.48, 0.1);
  const benchLegGeo = new THREE.BoxGeometry(0.14, 0.52, 0.56);
  const shrubGeo = new THREE.DodecahedronGeometry(0.72, 0);
  const shrubMat = new THREE.MeshStandardMaterial({
    color: 0x2f6835,
    roughness: 0.85,
  });

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const bx = Math.cos(angle) * 11.8;
    const bz = Math.sin(angle) * 11.8;

    const bench = new THREE.Group();
    bench.position.set(bx, 0.35, bz);
    bench.rotation.y = -angle + Math.PI / 2;

    const seat = new THREE.Mesh(seatGeo, shared.warmWood);
    seat.position.y = 0.52;
    enableShadows(seat);
    bench.add(seat);

    const back = new THREE.Mesh(backGeo, shared.warmWood);
    back.position.set(0, 0.82, -0.28);
    back.rotation.x = -0.18;
    enableShadows(back);
    bench.add(back);

    const legL = new THREE.Mesh(benchLegGeo, shared.jetBlack);
    legL.position.set(-1.05, 0.26, 0);
    bench.add(legL);

    const legR = new THREE.Mesh(benchLegGeo, shared.jetBlack);
    legR.position.set(1.05, 0.26, 0);
    bench.add(legR);

    g.add(bench);

    // Adjacent stone planter seated solidly on plazaBase (top y = 0.34) with stylized low-poly shrub
    const pAngle = angle + Math.PI / 12;
    const planter = new THREE.Group();
    planter.position.set(Math.cos(pAngle) * 16.4, 0.34, Math.sin(pAngle) * 16.4);
    addBox(planter, 1.5, 0.7, 1.5, shared.bluestone, 0, 0.35, 0, true, true);
    const shrub = new THREE.Mesh(shrubGeo, shrubMat);
    shrub.position.y = 1.05;
    enableShadows(shrub);
    planter.add(shrub);
    g.add(planter);
  }

  // Subtle additive centerpiece uplight halo on Sundial Plaza (0 PointLights)
  const plazaHalo = new THREE.Mesh(new THREE.SphereGeometry(3.0, 12, 8), shared.ivoryHalo);
  plazaHalo.position.set(0, 3.2, 0);
  enableShadows(plazaHalo, false, false);
  g.add(plazaHalo);

  // 8 carved granite terrace rim drainage scuppers around r = 18.2 (between radial paths)
  for (let i = 0; i < 8; i++) {
    const sa = i * (Math.PI / 4) + Math.PI / 8;
    const scup = new THREE.Group();
    scup.position.set(Math.cos(sa) * 18.2, 0.24, Math.sin(sa) * 18.2);
    scup.rotation.y = -sa + Math.PI / 2;
    addBox(scup, 0.64, 0.22, 0.56, shared.limestone, 0, 0, 0, false, true);
    addBox(scup, 0.36, 0.14, 0.60, shared.jetBlack, 0, -0.02, 0.02, false, false);
    g.add(scup);
  }

  // 2 grounded granite bike-rack pads with dark-steel U-hoops & cast-iron trash/recycling duo bins in NE & NW outer bays
  {
    const hoopArcGeo = new THREE.TorusGeometry(0.28, 0.028, 6, 12, Math.PI);
    const hoopLegGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.56, 6);
    const recycleBlueMat = new THREE.MeshStandardMaterial({ color: 0x1e5c96, roughness: 0.55, metalness: 0.25 });
    for (const bayAng of [-Math.PI * 0.35, -Math.PI * 0.65]) {
      const bx = Math.cos(bayAng) * 20.6;
      const bz = Math.sin(bayAng) * 20.6;
      const padLocalY = ctx.getHeight(x + bx, z + bz) - y;
      const bay = new THREE.Group();
      bay.position.set(bx, padLocalY, bz);
      bay.rotation.y = -bayAng + Math.PI / 2;
      addBox(bay, 4.2, 0.62, 2.0, shared.bluestone, 0, -0.21, 0, false, true);
      addBox(bay, 4.26, 0.06, 2.06, shared.limestone, 0, 0.11, 0, false, true);
      // 4 dark-steel U-hoop bike racks
      for (let h = 0; h < 4; h++) {
        const hx = -1.35 + h * 0.72;
        const arc = new THREE.Mesh(hoopArcGeo, shared.jetBlack);
        arc.position.set(hx, 0.70, 0);
        arc.rotation.y = Math.PI / 2;
        bay.add(arc);
        for (const oz of [-0.28, 0.28]) {
          const leg = new THREE.Mesh(hoopLegGeo, shared.jetBlack);
          leg.position.set(hx, 0.42, oz);
          bay.add(leg);
        }
      }
      // Cast-iron trash & recycling duo bins on the outer end of the pad
      for (const [ox, lidMat] of [[1.35, shared.jetBlack], [1.85, recycleBlueMat]]) {
        const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.18, 0.82, 10), shared.jetBlack);
        bin.position.set(ox, 0.55, 0);
        enableShadows(bin, true, false);
        bay.add(bin);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.10, 10), lidMat);
        lid.position.set(ox, 0.98, 0);
        bay.add(lid);
      }
      g.add(bay);
    }
  }

  return { group: g };
}

// ============================================================================
// 4. BOWERS-GATES GREEN & RAMBLE TERRACE (former Hoy Field court)
// ============================================================================
function buildBowersGreen(ctx, shared, nightEmissives) {
  const g = new THREE.Group();
  g.name = 'BowersGreen';

  // 1. Ramble paving beside the Bowers CIS north-west facade
  const startX = 289.6;
  const startZ = 429.5;
  const ux = 0.9086;
  const uz = -0.4177;
  const nx = -0.4177;
  const nz = -0.9086;
  const paveGeo = new THREE.BoxGeometry(4.0, 0.5, 2.8);
  const rambleSlabs = [];

  for (let s = 22; s <= 54; s += 4) {
    const cx = startX + ux * s + nx * 2.2;
    const cz = startZ + uz * s + nz * 2.2;
    let maxCornerH = -Infinity;
    for (const su of [-2.0, 2.0]) {
      for (const sn of [-1.4, 1.4]) {
        const h = ctx.getHeight(cx + ux * su + nx * sn, cz + uz * su + nz * sn);
        if (h > maxCornerH) maxCornerH = h;
      }
    }
    const topY = maxCornerH + 0.06;
    const slab = new THREE.Mesh(paveGeo, shared.limestone);
    slab.position.set(cx, topY - 0.25, cz);
    slab.rotation.y = 0.431;
    enableShadows(slab, false, true);
    g.add(slab);
    rambleSlabs.push({ cx, cz, topY });
  }

  // 1b. Weathered bluestone seat-wall copings, warm under-coping glow strips, bronze skate-deterrent studs & grates
  const bowersGlowMat = shared.engLanternBulbMat || shared.warmWood;
  const bowersBronzeMat = shared.bronzeTrim || shared.steelDark;
  const wallGlowGeo = new THREE.BoxGeometry(3.48, 0.028, 0.036);
  const wallHaloGeo = new THREE.SphereGeometry(0.24, 8, 6);
  const skateStudGeo = new THREE.BoxGeometry(0.055, 0.036, 0.18);
  for (let i = 1; i < rambleSlabs.length - 1; i += 2) {
    const sl = rambleSlabs[i];
    const wx = sl.cx + nx * 1.65;
    const wz = sl.cz + nz * 1.65;
    const wg = ctx.getHeight(wx, wz);
    const wallTop = Math.max(sl.topY + 0.46, wg + 0.48);
    const wallH = Math.max(0.85, wallTop - (wg - 0.55));
    const sw = addBox(g, 3.6, wallH, 0.56, shared.limestone, wx, wallTop - wallH / 2, wz, true, true);
    sw.rotation.y = 0.431;
    const cap = addBox(g, 3.74, 0.09, 0.66, shared.bluestone, wx, wallTop + 0.045, wz, false, true);
    cap.rotation.y = 0.431;
    // Recessed warm under-coping evening accent strip facing the ramble (-n) + subtle warmHalo
    const glw = new THREE.Mesh(wallGlowGeo, bowersGlowMat);
    glw.position.set(wx - nx * 0.30, wallTop - 0.02, wz - nz * 0.30);
    glw.rotation.y = 0.431;
    g.add(glw);
    for (const hOff of [-1.1, 1.1]) {
      const wh = new THREE.Mesh(wallHaloGeo, shared.warmHalo);
      wh.position.set(wx + ux * hOff - nx * 0.36, wallTop - 0.01, wz + uz * hOff - nz * 0.36);
      g.add(wh);
    }
    // Bronze end-scroll skate-deterrent studs along the bluestone coping edge
    for (const sOff of [-1.55, -0.78, 0, 0.78, 1.55]) {
      const stud = new THREE.Mesh(skateStudGeo, bowersBronzeMat);
      stud.position.set(wx + ux * sOff - nx * 0.22, wallTop + 0.105, wz + uz * sOff - nz * 0.22);
      stud.rotation.y = 0.431;
      g.add(stud);
    }
  }
  for (const idx of [0, 4, rambleSlabs.length - 1]) {
    const sl = rambleSlabs[idx];
    if (!sl) continue;
    const gx = sl.cx - nx * 1.12;
    const gz = sl.cz - nz * 1.12;
    const grateFrame = addBox(g, 0.92, 0.06, 0.48, shared.bluestone, gx, sl.topY + 0.005, gz, false, true);
    grateFrame.rotation.y = 0.431;
    const grate = addBox(g, 0.78, 0.03, 0.36, shared.steelDark, gx, sl.topY + 0.025, gz, false, true);
    grate.rotation.y = 0.431;
  }
  // Grounded Cornell CIS wayfinding & bike-repair accent at Bowers Green NW ramble entry (clear of road lanes)
  if (rambleSlabs.length > 0) {
    const first = rambleSlabs[0];
    const tx = first.cx - ux * 2.1 + nx * 0.9;
    const tz = first.cz - uz * 2.1 + nz * 0.9;
    const ty = ctx.getHeight(tx, tz);
    addBox(g, 0.72, 0.52, 0.46, shared.bluestone, tx, ty + 0.06, tz, false, true);
    const totem = addBox(g, 0.54, 2.05, 0.16, shared.steelDark, tx, ty + 1.28, tz, true, true);
    totem.rotation.y = 0.431;
    const stripe = addBox(g, 0.56, 0.24, 0.18, shared.carnelian, tx, ty + 2.16, tz, false, false);
    stripe.rotation.y = 0.431;
  }

  // 2. Four cafe sets on the ramble paving (round table + 3 stools each)
  const tblBaseGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.05, 10);
  const tblPostGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.72, 8);
  const tblTopGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.06, 14);
  const stoolLegGeo = new THREE.CylinderGeometry(0.04, 0.055, 0.46, 6);
  const stoolSeatGeo = new THREE.CylinderGeometry(0.22, 0.2, 0.05, 10);
  const lapBaseGeo = new THREE.BoxGeometry(0.32, 0.016, 0.22);
  const lapLidGeo = new THREE.BoxGeometry(0.32, 0.21, 0.014);
  const lapScrGeo = new THREE.BoxGeometry(0.28, 0.17, 0.008);
  const bowMugGeo = new THREE.CylinderGeometry(0.038, 0.032, 0.088, 8);
  const bowBookGeo = new THREE.BoxGeometry(0.20, 0.022, 0.15);
  const bowPageGeo = new THREE.BoxGeometry(0.185, 0.012, 0.14);
  const bowLanBaseGeo = new THREE.CylinderGeometry(0.044, 0.052, 0.026, 8);
  const bowLanLensGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.095, 8);
  const bowLanCapGeo = new THREE.ConeGeometry(0.048, 0.04, 8);
  const bowLanHaloGeo = new THREE.SphereGeometry(0.18, 8, 6);

  const cafeCoords = [
    [312.3, 416.6],
    [319.6, 413.3],
    [326.8, 410.0],
    [334.1, 406.6],
  ];
  for (let i = 0; i < cafeCoords.length; i++) {
    const [cx, cz] = cafeCoords[i];
    let bestSlab = rambleSlabs[0];
    let bestDist = Infinity;
    for (const slab of rambleSlabs) {
      const d = Math.hypot(cx - slab.cx, cz - slab.cz);
      if (d < bestDist) {
        bestDist = d;
        bestSlab = slab;
      }
    }
    const baseY = bestSlab ? bestSlab.topY : ctx.getHeight(cx, cz);
    const setGroup = new THREE.Group();
    setGroup.position.set(cx, baseY, cz);

    const tBase = new THREE.Mesh(tblBaseGeo, shared.steelDark);
    tBase.position.y = 0.025;
    setGroup.add(tBase);

    const tPost = new THREE.Mesh(tblPostGeo, shared.steelDark);
    tPost.position.y = 0.38;
    setGroup.add(tPost);

    const tTop = new THREE.Mesh(tblTopGeo, shared.warmWood);
    tTop.position.y = 0.76;
    enableShadows(tTop, true, true);
    setGroup.add(tTop);

    // Tabletop micro-props at top +0.79: open laptop silhouette, ceramic coffee mug, notebook & compact warm table lantern
    const topY = 0.79;
    const lapGroup = new THREE.Group();
    lapGroup.position.set(-0.14, topY, -0.10);
    lapGroup.rotation.y = 0.45 + i * 0.75;
    const lBase = new THREE.Mesh(lapBaseGeo, shared.silverPanel);
    lBase.position.y = 0.008;
    lapGroup.add(lBase);
    const lLid = new THREE.Mesh(lapLidGeo, shared.silverPanel);
    lLid.position.set(0, 0.11, -0.12);
    lLid.rotation.x = -0.22;
    lapGroup.add(lLid);
    const lScr = new THREE.Mesh(lapScrGeo, shared.steelDark);
    lScr.position.set(0, 0.11, -0.112);
    lScr.rotation.x = -0.22;
    lapGroup.add(lScr);
    setGroup.add(lapGroup);

    const mug = new THREE.Mesh(bowMugGeo, shared.limestone);
    mug.position.set(0.24, topY + 0.044, -0.14);
    setGroup.add(mug);

    const nb = new THREE.Mesh(bowBookGeo, i % 2 === 0 ? shared.carnelian : shared.steelDark);
    nb.position.set(0.18, topY + 0.011, 0.20);
    nb.rotation.y = -0.3 + i * 0.4;
    setGroup.add(nb);
    const np = new THREE.Mesh(bowPageGeo, shared.limestone);
    np.position.set(0.18, topY + 0.025, 0.20);
    np.rotation.y = -0.22 + i * 0.4;
    setGroup.add(np);

    const lx = -0.22;
    const lz = 0.22;
    const lb = new THREE.Mesh(bowLanBaseGeo, shared.steelDark);
    lb.position.set(lx, topY + 0.013, lz);
    setGroup.add(lb);
    const ll = new THREE.Mesh(bowLanLensGeo, bowersGlowMat);
    ll.position.set(lx, topY + 0.073, lz);
    setGroup.add(ll);
    const lc = new THREE.Mesh(bowLanCapGeo, shared.steelDark);
    lc.position.set(lx, topY + 0.14, lz);
    setGroup.add(lc);
    const lh = new THREE.Mesh(bowLanHaloGeo, shared.warmHalo);
    lh.position.set(lx, topY + 0.08, lz);
    setGroup.add(lh);

    for (let s = 0; s < 3; s++) {
      const ang = (s / 3) * Math.PI * 2 + 0.4 + i * 0.3;
      const sx = Math.cos(ang) * 0.92;
      const sz = Math.sin(ang) * 0.92;
      const sLeg = new THREE.Mesh(stoolLegGeo, shared.steelDark);
      sLeg.position.set(sx, 0.23, sz);
      setGroup.add(sLeg);
      const sSeat = new THREE.Mesh(stoolSeatGeo, shared.warmWood);
      sSeat.position.set(sx, 0.48, sz);
      enableShadows(sSeat, true, true);
      setGroup.add(sSeat);
    }
    g.add(setGroup);
  }

  // 3. Three multi-stem ornamental trees across the green
  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e32,
    roughness: 0.88,
    metalness: 0.0,
  });
  const stemGeo = new THREE.CylinderGeometry(0.1, 0.16, 4.1, 6);
  const crownGeo = new THREE.DodecahedronGeometry(1.45, 1);

  const treeCoords = [
    [330.5, 384.0],
    [298.5, 394.5],
    [312.0, 374.0],
  ];
  const stemSpecs = [
    { ang: 0.2, lean: 0.19, crownH: 4.5, crownR: 1.05, scale: [1.05, 0.82, 0.98] },
    { ang: 2.3, lean: 0.17, crownH: 4.9, crownR: 0.95, scale: [0.96, 0.88, 1.02] },
    { ang: 4.4, lean: 0.2, crownH: 4.3, crownR: 1.1, scale: [1.02, 0.8, 0.94] },
  ];

  const treeCurbGeo = new THREE.BoxGeometry(0.92, 0.58, 0.22);
  const treeCurbCapGeo = new THREE.BoxGeometry(0.96, 0.07, 0.26);
  for (let ti = 0; ti < treeCoords.length; ti++) {
    const [tx, tz] = treeCoords[ti];
    const ty = ctx.getHeight(tx, tz);
    const treeGroup = new THREE.Group();
    treeGroup.position.set(tx, ty, tz);

    // Chamfered 8-segment limestone tree-well curb ring sunk -0.35m below terrain
    for (let ci = 0; ci < 8; ci++) {
      const ca = (ci / 8) * Math.PI * 2;
      const cx = Math.cos(ca) * 1.12;
      const cz = Math.sin(ca) * 1.12;
      const curb = new THREE.Mesh(treeCurbGeo, shared.limestone);
      curb.position.set(cx, -0.06, cz);
      curb.rotation.y = -ca + Math.PI / 2;
      enableShadows(curb, true, true);
      treeGroup.add(curb);
      const cap = new THREE.Mesh(treeCurbCapGeo, shared.bluestone);
      cap.position.set(cx, 0.255, cz);
      cap.rotation.y = -ca + Math.PI / 2;
      enableShadows(cap, false, true);
      treeGroup.add(cap);
    }

    for (const sp of stemSpecs) {
      const a = sp.ang + ti * 0.7;
      const stemPivot = new THREE.Group();
      stemPivot.rotation.y = a;
      const stem = new THREE.Mesh(stemGeo, shared.warmWood);
      stem.position.set(0.32, 1.75, 0);
      stem.rotation.z = -sp.lean;
      enableShadows(stem, true, true);
      stemPivot.add(stem);
      treeGroup.add(stemPivot);

      const crown = new THREE.Mesh(crownGeo, foliageMat);
      crown.position.set(Math.cos(a) * sp.crownR, sp.crownH, -Math.sin(a) * sp.crownR);
      crown.scale.set(sp.scale[0], sp.scale[1], sp.scale[2]);
      enableShadows(crown, true, true);
      treeGroup.add(crown);
    }
    g.add(treeGroup);
  }

  // 4. Two backed benches near each tree (3.5-4.5m from trunk), facing the green
  const benchSeatGeo = new THREE.BoxGeometry(2.0, 0.09, 0.5);
  const benchBackGeo = new THREE.BoxGeometry(2.0, 0.4, 0.08);
  const benchLegGeo = new THREE.BoxGeometry(0.1, 0.65, 0.48);
  const greenCenterX = 313.7;
  const greenCenterZ = 384.2;

  for (const [tx, tz] of treeCoords) {
    const toCenterAng = Math.atan2(greenCenterZ - tz, greenCenterX - tx);
    for (const delta of [-0.75, 0.75]) {
      const ang = toCenterAng + delta;
      const bx = tx + Math.cos(ang) * 4.0;
      const bz = tz + Math.sin(ang) * 4.0;
      const by = ctx.getHeight(bx, bz);
      const bench = new THREE.Group();
      bench.position.set(bx, by, bz);
      bench.rotation.y = Math.atan2(greenCenterX - bx, greenCenterZ - bz);

      const seat = new THREE.Mesh(benchSeatGeo, shared.warmWood);
      seat.position.set(0, 0.46, 0);
      enableShadows(seat, true, true);
      bench.add(seat);

      const back = new THREE.Mesh(benchBackGeo, shared.warmWood);
      back.position.set(0, 0.75, -0.22);
      back.rotation.x = -0.18;
      enableShadows(back, true, true);
      bench.add(back);

      for (const lx of [-0.78, 0.78]) {
        const leg = new THREE.Mesh(benchLegGeo, shared.steelDark);
        leg.position.set(lx, 0.16, 0);
        bench.add(leg);
      }
      // Grounded granite bench plinth pad sunk -0.40m below local terrain
      addBox(bench, 2.38, 0.44, 0.94, shared.bluestone, 0, -0.18, 0, false, true);
      addBox(bench, 2.48, 0.10, 1.04, shared.limestone, 0, -0.01, 0, false, true);
      g.add(bench);
    }
  }

  // 5. Small post-mounted "BOWERS CIS GREEN" sign at (305, 388)
  const signX = 305.0;
  const signZ = 388.0;
  const signY = ctx.getHeight(signX, signZ);
  const signGroup = new THREE.Group();
  signGroup.position.set(signX, signY, signZ);
  signGroup.rotation.y = 0.431;
  addBox(signGroup, 0.12, 1.9, 0.12, shared.steelDark, -0.82, 0.65, 0, true, false);
  addBox(signGroup, 0.12, 1.9, 0.12, shared.steelDark, 0.82, 0.65, 0, true, false);
  addBox(signGroup, 2.2, 0.56, 0.14, shared.jetBlack, 0, 1.38, 0, true, false);
  addBox(signGroup, 2.24, 0.06, 0.16, shared.carnelian, 0, 1.69, 0, false, false);
  const greenSignMat = createSignMaterial(ctx, 'BOWERS CIS GREEN', '#14171c', '#FFFFFF', 512, 96, 0.35);
  nightEmissives.push({ mat: greenSignMat, day: 0.22, night: 0.9 });
  const greenSignFaceGeo = new THREE.PlaneGeometry(2.05, 0.42);
  for (const side of [1, -1]) {
    const face = new THREE.Mesh(greenSignFaceGeo, greenSignMat);
    face.position.set(0, 1.38, side * 0.08);
    if (side < 0) face.rotation.y = Math.PI;
    signGroup.add(face);
  }
  g.add(signGroup);

  // Grounded modern dark-steel promenade light mast with cool-white emissive head & additive halo (0 PointLights)
  const mastX = 327.4 + 8.64;
  const mastZ = 381.1 - 8.64;
  const lightY = ctx.getHeight(mastX, mastZ);
  const promenadeMast = new THREE.Group();
  promenadeMast.position.set(mastX, lightY, mastZ);
  const mastBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.8, 8), shared.steelDark);
  mastBase.position.y = 0.15;
  enableShadows(mastBase, true, false);
  promenadeMast.add(mastBase);
  const mastPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.4, 8), shared.steelDark);
  mastPole.position.y = 3.55;
  enableShadows(mastPole, true, false);
  promenadeMast.add(mastPole);
  addBox(promenadeMast, 1.35, 0.12, 0.34, shared.steelDark, 0.52, 6.72, 0, true, false);
  const coolHeadMat = new THREE.MeshStandardMaterial({
    color: 0xeaf2ff,
    emissive: new THREE.Color(0xcfe4ff),
    emissiveIntensity: 0.25,
    roughness: 0.2,
    metalness: 0.05,
  });
  nightEmissives.push({ mat: coolHeadMat, day: 0.14, night: 1.32 });
  addBox(promenadeMast, 1.15, 0.08, 0.26, coolHeadMat, 0.52, 6.62, 0, false, false);
  const greenHalo = new THREE.Mesh(new THREE.SphereGeometry(2.6, 12, 8), shared.coolHalo);
  greenHalo.position.set(0.52, 6.5, 0);
  enableShadows(greenHalo, false, false);
  promenadeMast.add(greenHalo);
  g.add(promenadeMast);

  return { group: g };
}

// ============================================================================
// 5. ENGINEERING QUAD ENTRANCE PLAZAS (HOLLISTER / CARPENTER / UPSON /
//    PHILLIPS / RHODES / KIMBALL) & CAMPUS RD / HOY RD STREETSCAPE POLISH
// ============================================================================
function buildPerimeterBuildings(ctx, shared, nightEmissives, animatedRefs) {
  // The real Carpenter/Phillips/Upson/Rhodes/Hollister/Kimball masses come from their true OSM footprints
  // in campusBuilder. Here we add grounded granite entrance plazas (2-3 steps, brushed-steel handrails,
  // stone planters, wooden-slat benches, inverted-U bike racks, and Cornell-standard building signs)
  // cleanly outside each facade, plus Campus Rd / Hoy Rd Blue Light phones & streetscape polish.
  const container = new THREE.Group();
  container.name = 'EngQuadPlazasAndStreetscape';

  const steelRail = new THREE.MeshStandardMaterial({
    color: 0xc4cbd3,
    roughness: 0.28,
    metalness: 0.82,
  });
  const shrubMat = new THREE.MeshStandardMaterial({
    color: 0x2f6835,
    roughness: 0.85,
  });
  const blueLightGlowMat = new THREE.MeshStandardMaterial({
    color: 0x60c5ff,
    emissive: new THREE.Color(0x1e90ff),
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  nightEmissives.push({ mat: blueLightGlowMat, day: 0.35, night: 1.48 });

  const shrubGeo = new THREE.DodecahedronGeometry(0.68, 0);

  // Helper: add a grounded Cornell-standard freestanding building sign
  const addBuildingSign = (label, sx, sz, rotY) => {
    const sg = new THREE.Group();
    sg.name = `Sign_${label.replace(/\s+/g, '')}`;
    const c = Math.cos(rotY);
    const sn = Math.sin(rotY);
    let minH = Infinity;
    for (const [lx, lz] of [[-1.5, -0.4], [1.5, -0.4], [-1.5, 0.4], [1.5, 0.4]]) {
      minH = Math.min(minH, ctx.getHeight(sx + lx * c + lz * sn, sz - lx * sn + lz * c));
    }
    sg.position.set(sx, minH, sz);
    sg.rotation.y = rotY;

    addBox(sg, 3.0, 1.1, 0.8, shared.limestone, 0, 0.05, 0, true, true);
    addBox(sg, 2.6, 1.0, 0.22, shared.jetBlack, 0, 1.1, 0, true, false);
    addBox(sg, 2.62, 0.08, 0.24, shared.carnelian, 0, 1.64, 0, false, false);

    const signMat = createSignMaterial(ctx, label, '#1a1a1a', '#FFFFFF', 512, 128, 0.35);
    nightEmissives.push({ mat: signMat, day: 0.2, night: 0.85 });
    for (const side of [1, -1]) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), signMat);
      face.position.set(0, 1.12, side * 0.115);
      if (side < 0) face.rotation.y = Math.PI;
      sg.add(face);
    }
    container.add(sg);
  };

  // Helper: add a grounded granite entrance plaza (apron + 3 steps + handrails + planters + bench + 4-loop bike rack)
  // Local +Z faces outward away from the building facade
  const addEntrancePlaza = (name, px, pz, rotY, includeBikeRack = true) => {
    const pg = new THREE.Group();
    pg.name = `Plaza_${name}`;
    const c = Math.cos(rotY);
    const sn = Math.sin(rotY);
    const baseY = ctx.getHeight(px, pz);
    const gy = (lx, lz) => ctx.getHeight(px + lx * c + lz * sn, pz - lx * sn + lz * c) - baseY;

    pg.position.set(px, baseY, pz);
    pg.rotation.y = rotY;

    // Sunk granite landing pad (extends 1.8m below grade so no corner ever floats on slopes)
    addBox(pg, 8.4, 2.2, 3.2, shared.bluestone, 0, -0.78, -0.6, false, true);
    // 3 granite entrance steps with subtle tread nosing lips stepping down toward +Z
    for (let s = 0; s < 3; s++) {
      const sz = 1.2 + s * 0.48;
      const topY = 0.32 - (s + 1) * 0.11;
      const gAt = gy(0, sz);
      const stepH = Math.max(0.28, topY - (gAt - 0.55));
      addBox(pg, 6.2, stepH, 0.5, shared.limestone, 0, topY - stepH / 2, sz, false, true);
      const nosing = new THREE.Mesh(ENG_RAIL_GEO.stepNosing, shared.limestone);
      nosing.position.set(0, topY - 0.018, sz + 0.025);
      nosing.receiveShadow = true;
      pg.add(nosing);
    }
    // Crafted brushed-steel handrails flanking the steps (base plates, knee-rail, mid stanchion & return loops)
    for (const rx of [-2.9, 2.9]) {
      const topPostTop = 1.22;
      const botG = gy(rx, 2.45);
      const botPostTop = Math.max(botG + 0.86, 0.84);
      const botPostBot = Math.min(botG - 0.14, -0.02);
      const botPostH = Math.max(0.88, botPostTop - botPostBot);
      const midPostTop = (topPostTop + botPostTop) * 0.5;
      const railSpan = Math.hypot(1.6, topPostTop - botPostTop);
      const railSlope = Math.atan2(topPostTop - botPostTop, 1.6);
      const rail = new THREE.Mesh(ENG_RAIL_GEO.barZ, steelRail);
      rail.scale.set(1, 1, railSpan + 0.08);
      rail.position.set(rx, midPostTop, 1.65);
      rail.rotation.x = railSlope;
      pg.add(rail);
      const knee = new THREE.Mesh(ENG_RAIL_GEO.kneeZ, steelRail);
      knee.scale.set(1, 1, railSpan + 0.02);
      knee.position.set(rx, midPostTop - 0.40, 1.65);
      knee.rotation.x = railSlope;
      pg.add(knee);
      // Top, mid-run, and bottom stanchions with stainless base escutcheon plates
      const topPost = new THREE.Mesh(ENG_RAIL_GEO.post, steelRail);
      topPost.scale.set(1, 0.94, 1);
      topPost.position.set(rx, topPostTop - 0.47, 0.85);
      pg.add(topPost);
      const topPlate = new THREE.Mesh(ENG_RAIL_GEO.plate, steelRail);
      topPlate.position.set(rx, 0.342, 0.85);
      topPlate.receiveShadow = true;
      pg.add(topPlate);
      const midPostH = Math.max(0.65, midPostTop - 0.02);
      const midPost = new THREE.Mesh(ENG_RAIL_GEO.post, steelRail);
      midPost.scale.set(1, midPostH, 1);
      midPost.position.set(rx, 0.02 + midPostH * 0.5, 1.65);
      pg.add(midPost);
      const midPlate = new THREE.Mesh(ENG_RAIL_GEO.plate, steelRail);
      midPlate.position.set(rx, 0.122, 1.65);
      midPlate.receiveShadow = true;
      pg.add(midPlate);
      const botPost = new THREE.Mesh(ENG_RAIL_GEO.post, steelRail);
      botPost.scale.set(1, botPostH, 1);
      botPost.position.set(rx, botPostBot + botPostH * 0.5, 2.45);
      pg.add(botPost);
      const botPlate = new THREE.Mesh(ENG_RAIL_GEO.plate, steelRail);
      botPlate.position.set(rx, Math.max(botG, -0.01) + 0.022, 2.45);
      botPlate.receiveShadow = true;
      pg.add(botPlate);
      // Top & bottom return loops
      for (const [rzOff, ryEnd, endZ] of [[0.77, topPostTop, 0.69], [2.53, botPostTop, 2.61]]) {
        const rhTop = new THREE.Mesh(ENG_RAIL_GEO.retHorizZ, steelRail);
        rhTop.position.set(rx, ryEnd, rzOff);
        pg.add(rhTop);
        const rhKnee = new THREE.Mesh(ENG_RAIL_GEO.retHorizZ, steelRail);
        rhKnee.position.set(rx, ryEnd - 0.40, rzOff);
        pg.add(rhKnee);
        const rv = new THREE.Mesh(ENG_RAIL_GEO.retVert, steelRail);
        rv.position.set(rx, ryEnd - 0.20, endZ);
        pg.add(rv);
        const rc = new THREE.Mesh(ENG_RAIL_GEO.retCap, steelRail);
        rc.position.set(rx, ryEnd, endZ);
        pg.add(rc);
      }
    }
    // Flanking limestone planters with evergreen shrubs
    for (const plX of [-3.6, 3.6]) {
      const py = gy(plX, 0.4);
      addBox(pg, 1.35, 0.72, 1.35, shared.limestone, plX, py + 0.32, 0.4, true, true);
      const sh = new THREE.Mesh(shrubGeo, shrubMat);
      sh.position.set(plX, py + 0.96, 0.4);
      enableShadows(sh, true, false);
      pg.add(sh);
    }
    // Slatted wooden bench on the left side of the forecourt
    const bY = gy(-5.8, 1.6);
    addBox(pg, 2.2, 0.1, 0.62, shared.warmWood, -5.8, bY + 0.46, 1.6, false, true);
    addBox(pg, 2.2, 0.42, 0.08, shared.warmWood, -5.8, bY + 0.72, 1.32, false, false);
    addBox(pg, 0.12, 0.46, 0.54, shared.steelDark, -6.65, bY + 0.23, 1.6, false, false);
    addBox(pg, 0.12, 0.46, 0.54, shared.steelDark, -4.95, bY + 0.23, 1.6, false, false);

    // 4-loop stainless inverted-U bike rack on the right side of the forecourt
    if (includeBikeRack) {
      for (let b = 0; b < 4; b++) {
        const bx = 5.0 + b * 0.85;
        const rY = gy(bx, 1.6);
        addBox(pg, 0.055, 0.055, 0.74, steelRail, bx, rY + 0.78, 1.6, false, false);
        addBox(pg, 0.055, 0.78, 0.055, steelRail, bx, rY + 0.39, 1.25, false, false);
        addBox(pg, 0.055, 0.78, 0.055, steelRail, bx, rY + 0.39, 1.95, false, false);
      }
    }

    container.add(pg);
  };

  // Helper: add a grounded Cornell Blue Light Emergency Phone
  const addBlueLightPhone = (bx, bz) => {
    const by = ctx.getHeight(bx, bz);
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    addBox(bg, 0.62, 0.36, 0.62, shared.concreteDark, 0, 0.04, 0, false, true);
    addBox(bg, 0.32, 2.75, 0.32, shared.jetBlack, 0, 1.42, 0, true, false);
    addBox(bg, 0.34, 0.42, 0.34, shared.carnelian, 0, 2.18, 0, false, false);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), blueLightGlowMat);
    dome.position.set(0, 2.9, 0);
    bg.add(dome);
    container.add(bg);
  };

  // Helper: add a grounded Cornell pedestrian wayfinding monolith totem
  const addWayfindingTotem = (label, wx, wz, rotY) => {
    const wy = ctx.getHeight(wx, wz);
    const tg = new THREE.Group();
    tg.name = `Wayfinding_${label.replace(/[^A-Za-z0-9]/g, '')}`;
    tg.position.set(wx, wy, wz);
    tg.rotation.y = rotY;

    addBox(tg, 0.72, 0.42, 1.38, shared.bluestone, 0, -0.05, 0, false, true);
    addBox(tg, 0.36, 3.1, 1.05, shared.jetBlack, 0, 1.65, 0, true, false);
    addBox(tg, 0.39, 0.34, 1.08, shared.carnelian, 0, 3.05, 0, false, false);
    const totMat = createSignMaterial(ctx, label, '#14171c', '#FFFFFF', 512, 128, 0.35);
    nightEmissives.push({ mat: totMat, day: 0.2, night: 0.9 });
    for (const side of [1, -1]) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.38), totMat);
      face.position.set(side * 0.19, 2.35, 0);
      face.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      tg.add(face);
    }
    container.add(tg);
  };

  // Helper: add a grounded sloped limestone walkway strip between two world points
  const addWalkwaySegment = (x0, z0, x1, z1, width = 2.4, segs = 4) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const totalLen = Math.hypot(dx, dz);
    const rotY = Math.atan2(dx, dz);
    const segLen = totalLen / segs;
    for (let i = 0; i < segs; i++) {
      const t = (i + 0.5) / segs;
      const mx = x0 + dx * t;
      const mz = z0 + dz * t;
      const my = ctx.getHeight(mx, mz);
      const pad = addBox(container, width, 0.55, segLen + 0.08, shared.limestone, mx, my - 0.19, mz, false, true);
      pad.rotation.y = rotY;
    }
  };

  // 1. Cornell-standard freestanding building identification signs (Engineering Quad & Campus Rd halls)
  const signs = [
    { label: 'CARPENTER HALL', x: 40, z: 333, rotY: 0 },
    { label: 'PHILLIPS HALL', x: 214, z: 321, rotY: 0 },
    { label: 'UPSON HALL', x: 226, z: 470, rotY: Math.PI / 2 },
    { label: 'RHODES HALL', x: 265, z: 468, rotY: 0 },
    { label: 'HOLLISTER HALL', x: 30, z: 424, rotY: Math.PI / 2 },
    { label: 'KIMBALL HALL', x: 106.0, z: 424.5, rotY: 0 },
    { label: 'THURSTON / TANG HALL', x: 68.5, z: 427.5, rotY: 0 },
    { label: 'BARD HALL · MSE', x: 38.5, z: 423.8, rotY: 0 },
    { label: 'SNEE HALL · EAS', x: 10.5, z: 488.2, rotY: Math.PI / 2 },
    { label: 'OLIN HALL · CHEM E', x: 15.2, z: 301.8, rotY: 0 },
  ];
  for (const sDef of signs) {
    addBuildingSign(sDef.label, sDef.x, sDef.z, sDef.rotY);
  }

  // 2. Grounded granite entrance plazas cleanly outside each OSM building footprint
  addEntrancePlaza('Carpenter', 47.1, 390.8, 0, true);                      // South quad-facing entry
  addEntrancePlaza('Hollister', 4.2, 400.0, 1.598, true);                   // East quad-facing entry
  addEntrancePlaza('Kimball', 111.0, 428.9, Math.PI - 0.04, true);          // North quad-facing entry
  addEntrancePlaza('ThurstonTang', 77.5, 435.7, Math.PI - 0.037, true);     // North quad-facing entry (Tang / Thurston)
  addEntrancePlaza('Bard', 45.7, 429.6, Math.PI - 0.037, true);             // North quad-facing entry (Bard MSE)
  addEntrancePlaza('Upson', 151.7, 432.4, Math.PI, true);                   // North quad-facing entry
  addEntrancePlaza('Phillips', 191.1, 326.2, Math.PI, true);                // North Campus Rd entry
  addEntrancePlaza('Rhodes', 260.96, 490.24, 2.388, true);                  // NE Hoy Rd entry

  // Connecting grounded limestone approach walkways to Engineering Quad perimeter path
  addWalkwaySegment(77.5, 433.8, 77.5, 420.5, 3.0, 4);             // Thurston / Tang Hall -> Eng Quad
  addWalkwaySegment(45.7, 427.8, 45.7, 419.5, 2.4, 3);             // Bard Hall -> Eng Quad
  addWalkwaySegment(111.0, 426.9, 111.0, 420.0, 2.4, 3);           // Kimball Hall -> Eng Quad

  // 3. Olin Hall (ChemE) Georgian South Entrance Piers & East Courtyard Terrace
  const warmSconceMat = new THREE.MeshStandardMaterial({
    color: 0xfff2d6,
    emissive: new THREE.Color(PALETTE.warmGlow),
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });
  nightEmissives.push({ mat: warmSconceMat, day: 0.18, night: 1.45 });

  // Flanking limestone Georgian entrance piers with warm sconce globes beside Olin south entry
  for (const px of [5.6, 12.8]) {
    const py = ctx.getHeight(px, 299.8);
    addBox(container, 0.85, 2.6, 0.85, shared.limestone, px, py + 0.9, 299.8, true, true);
    addBox(container, 0.98, 0.18, 0.98, shared.offWhite, px, py + 2.26, 299.8, false, true);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), warmSconceMat);
    globe.position.set(px, py + 2.55, 299.8);
    container.add(globe);
  }

  // Olin Hall East Courtyard (x=22..40, z=252..268 — clear of sector_sv_091 tree at (28.5,238.5) & stair tower at (14.2,272.5))
  const olinCourt = new THREE.Group();
  olinCourt.name = 'OlinHallEastCourtyard';
  const ocX = 31.0;
  const ocZ = 260.0;
  const ocY = ctx.getHeight(ocX, ocZ);
  const oGy = (lx, lz) => ctx.getHeight(ocX + lx, ocZ + lz) - ocY;
  olinCourt.position.set(ocX, ocY, ocZ);

  // Terrain-draped bluestone-bordered limestone courtyard terrace
  const ocGeo = new THREE.PlaneGeometry(16.0, 14.0, 8, 7);
  ocGeo.rotateX(-Math.PI / 2);
  const ocPos = ocGeo.attributes.position;
  for (let i = 0; i < ocPos.count; i++) {
    const lx = ocPos.getX(i);
    const lz = ocPos.getZ(i);
    ocPos.setY(i, oGy(lx, lz) + 0.08);
  }
  ocGeo.computeVertexNormals();
  const ocMesh = new THREE.Mesh(ocGeo, shared.limestone);
  ocMesh.receiveShadow = true;
  olinCourt.add(ocMesh);

  // Low limestone seat walls framing north & south edges of Olin East Courtyard
  for (const wz of [-6.8, 6.8]) {
    for (const wx of [-4.5, 4.5]) {
      const wy = oGy(wx, wz);
      addBox(olinCourt, 5.2, 0.72, 0.68, shared.limestone, wx, wy + 0.24, wz, true, true);
      addBox(olinCourt, 5.35, 0.09, 0.76, shared.offWhite, wx, wy + 0.64, wz, false, true);
    }
  }
  // Two slatted wooden study benches & flanking evergreen planters in Olin East Courtyard
  for (const bz of [-4.2, 4.2]) {
    const by = oGy(5.2, bz);
    addBox(olinCourt, 0.65, 0.1, 2.3, shared.warmWood, 5.2, by + 0.48, bz, false, true);
    addBox(olinCourt, 0.54, 0.44, 0.12, shared.steelDark, 5.2, by + 0.24, bz - 0.9, false, false);
    addBox(olinCourt, 0.54, 0.44, 0.12, shared.steelDark, 5.2, by + 0.24, bz + 0.9, false, false);
  }
  for (const [plx, plz] of [[-7.2, -5.8], [-7.2, 5.8], [7.2, -5.8], [7.2, 5.8]]) {
    const py = oGy(plx, plz);
    addBox(olinCourt, 1.35, 0.72, 1.35, shared.bluestone, plx, py + 0.28, plz, true, true);
    const sh = new THREE.Mesh(shrubGeo, shrubMat);
    sh.position.set(plx, py + 0.94, plz);
    enableShadows(sh, true, false);
    olinCourt.add(sh);
  }
  // Sculptural Chemical Engineering stainless-steel & copper molecular/column centerpiece
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xb86b3a, roughness: 0.34, metalness: 0.78 });
  const cplY = oGy(0, 0);
  const oPlinth = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.85, 0.65, 8), shared.bluestone);
  oPlinth.position.set(0, cplY + 0.26, 0);
  enableShadows(oPlinth, true, true);
  olinCourt.add(oPlinth);
  const oCol = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.6, 12), shared.silverPanel);
  oCol.position.set(0, cplY + 1.85, 0);
  enableShadows(oCol, true, false);
  olinCourt.add(oCol);
  const oRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.055, 8, 20), copperMat);
  oRing1.position.set(0, cplY + 2.35, 0);
  oRing1.rotation.set(0.65, 0.4, 0);
  olinCourt.add(oRing1);
  const oRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.055, 8, 20), shared.silverPanel);
  oRing2.position.set(0, cplY + 2.35, 0);
  oRing2.rotation.set(-0.65, -0.4, 0.6);
  olinCourt.add(oRing2);
  const oCore = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), copperMat);
  oCore.position.set(0, cplY + 2.35, 0);
  olinCourt.add(oCore);
  container.add(olinCourt);

  // Connecting walkways from Olin east courtyard door (x=12, z=260) across terrace to Sage Ave (x=46, z=260)
  addWalkwaySegment(12.2, 260.0, 23.2, 260.0, 2.6, 4);
  addWalkwaySegment(38.8, 260.0, 46.5, 260.0, 2.6, 3);
  // 4-loop stainless bike rack beside Olin east courtyard doorway
  for (let b = 0; b < 4; b++) {
    const bx = 15.2 + b * 0.85;
    const rY = ctx.getHeight(bx, 266.2);
    addBox(container, 0.055, 0.055, 0.74, steelRail, bx, rY + 0.78, 266.2, false, false);
    addBox(container, 0.055, 0.78, 0.055, steelRail, bx, rY + 0.39, 265.85, false, false);
    addBox(container, 0.055, 0.78, 0.055, steelRail, bx, rY + 0.39, 266.55, false, false);
  }

  // 4. Snee Hall EAS Geological Rock Garden & East Approach (x=2..12, z=474..487, clear of sector_sv_087)
  const sneeGarden = new THREE.Group();
  sneeGarden.name = 'SneeHallRockGarden';
  const rockBedMat = new THREE.MeshStandardMaterial({ color: 0x8e8b82, roughness: 0.94 });
  const ironstoneMat = new THREE.MeshStandardMaterial({ color: 0x7c5040, roughness: 0.88 });
  const graniteSpecMat = new THREE.MeshStandardMaterial({ color: 0xb6b9bc, roughness: 0.82 });
  const sgX = 6.2;
  const sgZ = 480.5;
  const sgY = ctx.getHeight(sgX, sgZ);
  sneeGarden.position.set(sgX, sgY, sgZ);
  let maxRimH = sgY;
  let minRimH = sgY;
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const rh = ctx.getHeight(sgX + Math.cos(ang) * 4.7, sgZ + Math.sin(ang) * 4.7);
    if (rh > maxRimH) maxRimH = rh;
    if (rh < minRimH) minRimH = rh;
  }
  const bedTop = maxRimH + 0.14 - sgY;
  const bedBot = minRimH - 0.55 - sgY;
  const bedH = bedTop - bedBot;
  const bed = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.7, bedH, 16), rockBedMat);
  bed.position.y = bedBot + bedH * 0.5;
  bed.receiveShadow = true;
  sneeGarden.add(bed);
  // 5 iconic Cornell EAS geological erratic/Devonian specimen boulders on bluestone plinths
  const specimens = [
    [-2.0, -1.6, 0.78, shared.bluestone, 0.3],
    [1.8, -1.8, 0.65, shared.limestone, 1.1],
    [0.0, 0.2, 0.92, ironstoneMat, 0.7],
    [-2.2, 1.8, 0.62, graniteSpecMat, 2.0],
    [2.1, 1.5, 0.72, shared.bluestone, 1.6],
  ];
  for (const [rx, rz, rad, rMat, rot] of specimens) {
    addBox(sneeGarden, rad * 1.6, 0.45, rad * 1.6, shared.bluestone, rx, bedTop + 0.12, rz, true, true);
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 0), rMat);
    rock.position.set(rx, bedTop + 0.35 + rad * 0.65, rz);
    rock.scale.set(1.15, 0.78, 0.95);
    rock.rotation.set(rot * 0.4, rot, rot * 0.2);
    enableShadows(rock, true, true);
    sneeGarden.add(rock);
  }
  // Observation bench (legs sunk 0.35m into slope) & 4-loop bike rack by Snee Hall rock garden
  const sbY = ctx.getHeight(sgX + 4.4, sgZ + 0.5) - sgY;
  addBox(sneeGarden, 0.65, 0.1, 2.2, shared.warmWood, 4.4, sbY + 0.46, 0.5, false, true);
  addBox(sneeGarden, 0.54, 0.79, 0.12, shared.steelDark, 4.4, sbY + 0.045, -0.4, false, false);
  addBox(sneeGarden, 0.54, 0.79, 0.12, shared.steelDark, 4.4, sbY + 0.045, 1.4, false, false);
  container.add(sneeGarden);

  for (let b = 0; b < 4; b++) {
    const bz = 485.0 + b * 0.85;
    const rY = ctx.getHeight(1.6, bz);
    addBox(container, 0.74, 0.055, 0.055, steelRail, 1.6, rY + 0.78, bz, false, false);
    addBox(container, 0.055, 1.03, 0.055, steelRail, 1.25, rY + 0.265, bz, false, false);
    addBox(container, 0.055, 1.03, 0.055, steelRail, 1.95, rY + 0.265, bz, false, false);
  }

  // 5. Hoy Rd Pedestrian Wayfinding Totems & LED Bypass Bollards (along west sidewalk edge, clear of asphalt lanes)
  addWayfindingTotem('HOY RD · GATES · DUFFIELD', 246.8, 330.0, 0);
  addWayfindingTotem('PEDESTRIAN WALKWAY · RHODES', 246.5, 374.0, 0);
  addWayfindingTotem('RHODES · UPSON · HOY GARAGE', 247.5, 463.5, 0);

  const bollardCapMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d4,
    emissive: new THREE.Color(0xffe0a8),
    emissiveIntensity: 0.45,
    roughness: 0.2,
  });
  nightEmissives.push({ mat: bollardCapMat, day: 0.2, night: 1.5 });
  for (const bz of [342, 362, 384, 406, 428, 450]) {
    const by = ctx.getHeight(246.5, bz);
    addBox(container, 0.22, 1.31, 0.22, steelRail, 246.5, by + 0.305, bz, false, false);
    addBox(container, 0.24, 0.16, 0.24, bollardCapMat, 246.5, by + 1.0, bz, false, false);
  }

  // 6. Campus Rd / Hoy Rd streetscape polish: Blue Light phones & limestone planters
  addBlueLightPhone(78.0, 333.5);   // Campus Rd / Carpenter-Sundial approach
  addBlueLightPhone(196.0, 322.5);  // Campus Rd outside Phillips Hall
  addBlueLightPhone(252.0, 358.0);  // Hoy Rd promenade opposite Gates Hall

  for (const [px, pz] of [[112.0, 330.0], [174.0, 325.5], [244.0, 325.0]]) {
    const py = ctx.getHeight(px, pz);
    addBox(container, 1.7, 1.13, 1.7, shared.limestone, px, py + 0.125, pz, true, true);
    const sh = new THREE.Mesh(shrubGeo, shrubMat);
    sh.position.set(px, py + 0.98, pz);
    enableShadows(sh, true, false);
    container.add(sh);
  }

  // 7. Architectural facades, canopies & rooftop mechanical crowns for Upson, Rhodes North, Carpenter, Hollister & Kimball
  container.add(buildEngQuadHallFacadesAndRooftops(ctx, shared, nightEmissives, animatedRefs));

  return container;
}

function addHvacFanRotorUnit(parent, x, y, z, shared, animatedRefs, radius = 1.15) {
  animatedRefs.hvacRotors = animatedRefs.hvacRotors || [];
  const unit = new THREE.Group();
  unit.position.set(x, y, z);

  // Outer cylindrical cooling-tower fan shroud (open-ended DoubleSide shell + rim)
  shared._hvacShroudMat =
    shared._hvacShroudMat ||
    new THREE.MeshStandardMaterial({
      color: PALETTE.steelDark,
      roughness: 0.4,
      metalness: 0.55,
      side: THREE.DoubleSide,
    });
  const shroud = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.06, 0.95, 12, 1, true),
    shared._hvacShroudMat
  );
  shroud.position.y = 0.475;
  enableShadows(shroud, true, true);
  unit.add(shroud);

  // Top bezel ring & dark recessed fan well
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.08, 6, 14),
    shared.silverPanel
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.95;
  unit.add(rim);

  const well = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.94, radius * 0.94, 0.12, 12),
    shared.jetBlack
  );
  well.position.y = 0.12;
  unit.add(well);

  // Spinning cross-blade rotor group animated around Y by buildRegion's update() loop
  const rotor = new THREE.Group();
  rotor.position.y = 0.62;
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.22, 0.22, 8),
    shared.silverPanel
  );
  rotor.add(hub);
  const bladeLen = radius * 1.72;
  for (let b = 0; b < 2; b++) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(bladeLen, 0.05, 0.24),
      shared.silverPanel
    );
    blade.rotation.y = (b * Math.PI) / 2;
    blade.rotation.x = 0.22;
    rotor.add(blade);
  }
  unit.add(rotor);
  animatedRefs.hvacRotors.push(rotor);
  parent.add(unit);
}

function buildEngQuadHallFacadesAndRooftops(ctx, shared, nightEmissives, animatedRefs) {
  const g = new THREE.Group();
  g.name = 'EngQuadHallFacadesAndRooftops';
  animatedRefs.hvacRotors = animatedRefs.hvacRotors || [];

  const upsonMetalMaps = makeEngBrushedMetalMaps(128, 128, 3, 2);
  const champagneAlumMat = new THREE.MeshStandardMaterial({
    color: 0xc2b59e,
    bumpMap: upsonMetalMaps.bumpMap,
    bumpScale: 0.016,
    roughnessMap: upsonMetalMaps.roughnessMap,
    roughness: 0.34,
    metalness: 0.78,
  });
  const brushedAlumMat = new THREE.MeshStandardMaterial({
    color: 0xc8d0d8,
    bumpMap: upsonMetalMaps.bumpMap,
    bumpScale: 0.018,
    roughnessMap: upsonMetalMaps.roughnessMap,
    roughness: 0.32,
    metalness: 0.76,
  });
  const anodizedDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1d222a,
    bumpMap: upsonMetalMaps.bumpMap,
    bumpScale: 0.014,
    roughnessMap: upsonMetalMaps.roughnessMap,
    roughness: 0.44,
    metalness: 0.66,
  });
  const warmSoffitMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d8,
    emissive: new THREE.Color(PALETTE.warmGlow),
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });
  nightEmissives.push({ mat: warmSoffitMat, day: 0.2, night: 1.55 });

  const interiorGlassGlowMat = new THREE.MeshStandardMaterial({
    color: 0x89aec4,
    emissive: new THREE.Color(0xffc97d),
    emissiveIntensity: 0.14,
    roughness: 0.16,
    metalness: 0.32,
  });
  patchEngGlassShader(interiorGlassGlowMat, 'atrium');
  nightEmissives.push({
    mat: interiorGlassGlowMat,
    day: 0.1,
    sunset: 0.36,
    night: 0.62,
    baseEmissive: new THREE.Color(0xffc97d),
    duskEmissive: new THREE.Color(0xff8620),
  });

  const sampleMaxH = (pts) => {
    let m = -Infinity;
    for (const [px, pz] of pts) m = Math.max(m, ctx.getHeight(px, pz));
    return m;
  };

  const edge = (a, b, n) => {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    const nLen = Math.hypot(n[0], n[1]) || 1;
    const nx = n[0] / nLen;
    const nz = n[1] / nLen;
    return {
      ax: a[0],
      az: a[1],
      bx: b[0],
      bz: b[1],
      len,
      mid: { x: (a[0] + b[0]) * 0.5, z: (a[1] + b[1]) * 0.5 },
      tx: dx / len,
      tz: dz / len,
      nx,
      nz,
      yaw: Math.atan2(nx, nz),
    };
  };

  // --------------------------------------------------------------------------
  // 1. UPSON HALL (2017 Perkins&Will Renovation) — 5 stories (18.25m)
  //    Attached to real L/U-shaped OSM walls (no span across Duffield join)
  // --------------------------------------------------------------------------
  const upsonMaxH = sampleMaxH([
    [134.37, 439.48], [155.49, 438.57], [174.12, 437.77], [193.08, 440.65],
    [192.84, 430.31], [215.15, 429.4], [217.96, 498.69], [213.18, 507.03],
    [195.83, 508.04], [185.43, 499.2], [184.84, 484.64], [194.5, 484.25],
    [193.17, 450.97], [184.81, 453.58], [156.01, 454.73], [135.03, 455.6],
  ]);
  const upsonEaveY = upsonMaxH + 5 * 3.65;
  const upsonRoofY = upsonEaveY + 0.76;

  const upNW = edge([134.37, 439.48], [174.12, 437.77], [-0.043, -0.999]);
  const upNE = edge([192.84, 430.31], [215.15, 429.40], [-0.041, -0.999]);
  const upE = edge([215.15, 429.40], [217.96, 498.69], [0.999, -0.041]);
  const upsonEdges = [upNW, upNE, upE];

  // InstancedMesh vertical champagne/silver anodized-aluminum solar-shading fins across floors 2-5
  const finPositions = [];
  const finFloor2Bot = upsonMaxH + 3.65;
  const finFullH = 4 * 3.65; // floors 2-5
  for (const e of upsonEdges) {
    const isNW = e === upNW;
    for (let d = 2.0; d <= e.len - 2.0; d += 3.2) {
      const fx = e.ax + e.tx * d + e.nx * 0.28;
      const fz = e.az + e.tz * d + e.nz * 0.28;
      const overLounge = isNW && fx >= 144.0 && fx <= 160.0;
      const fH = overLounge ? 3 * 3.65 : finFullH;
      const fY = overLounge ? upsonMaxH + 7.3 + fH * 0.5 : finFloor2Bot + fH * 0.5;
      finPositions.push({ x: fx, y: fY, z: fz, ry: e.yaw, sy: fH });
    }
  }
  const finGeo = new THREE.BoxGeometry(0.14, 1.0, 0.56);
  const finInst = new THREE.InstancedMesh(finGeo, champagneAlumMat, finPositions.length);
  const finDummy = new THREE.Object3D();
  for (let i = 0; i < finPositions.length; i++) {
    const fp = finPositions[i];
    finDummy.position.set(fp.x, fp.y, fp.z);
    finDummy.rotation.set(0, fp.ry, 0);
    finDummy.scale.set(1, fp.sy, 1);
    finDummy.updateMatrix();
    finInst.setMatrixAt(i, finDummy.matrix);
  }
  finInst.instanceMatrix.needsUpdate = true;
  enableShadows(finInst, true, false);
  g.add(finInst);

  // Dark anodized horizontal floor-slab spandrel bands split along real North-West, North-East & East walls
  for (let fl = 1; fl <= 5; fl++) {
    const fy = upsonMaxH + fl * 3.65;
    const hBand = fl === 5 ? 0.52 : 0.36;
    for (const e of upsonEdges) {
      const band = addBox(g, e.len, hBand, 0.32, anodizedDarkMat, e.mid.x + e.nx * 0.16, fy, e.mid.z + e.nz * 0.16, false, false);
      band.rotation.y = e.yaw;
    }
  }

  // Upson 2-story cantilevered glazed North Entrance Lounge & overhanging dark-steel canopy flush to NW wall
  const upLoungeX = 151.9;
  const upLoungeZ = 436.8;
  const upLoungeRotY = 0.043;
  const upCos = Math.cos(upLoungeRotY);
  const upSin = Math.sin(upLoungeRotY);
  const upCornerHs = [
    [-7.2, -2.4], [7.2, -2.4], [-7.2, 2.4], [7.2, 2.4],
  ].map(([lx, lz]) => ctx.getHeight(upLoungeX + lx * upCos + lz * upSin, upLoungeZ - lx * upSin + lz * upCos));
  const upEntryY = Math.max(...upCornerHs);
  const upMinLocalY = Math.min(...upCornerHs) - upEntryY;
  const upFoundBot = Math.min(-2.05, upMinLocalY - 0.6);
  const upFoundH = 0.15 - upFoundBot;
  const upLoungeG = new THREE.Group();
  upLoungeG.position.set(upLoungeX, upEntryY, upLoungeZ);
  upLoungeG.rotation.y = upLoungeRotY;
  // Sunk foundation plinth extending below lowest corner
  addBox(upLoungeG, 14.4, upFoundH, 4.8, shared.concreteDark, 0, 0.15 - upFoundH * 0.5, 0, false, true);
  // 2-story recessed glazed lounge volume
  addBox(upLoungeG, 13.6, 6.9, 4.2, interiorGlassGlowMat, 0, 3.55, 0, false, false);
  // Dark-steel structural frame mullions around lounge
  for (const mx of [-6.8, -3.4, 0, 3.4, 6.8]) {
    addBox(upLoungeG, 0.22, 7.1, 0.26, anodizedDarkMat, mx, 3.55, 2.15, true, false);
    addBox(upLoungeG, 0.22, 7.1, 0.26, anodizedDarkMat, mx, 3.55, -2.15, false, false);
  }
  addBox(upLoungeG, 14.0, 0.34, 4.45, anodizedDarkMat, 0, 3.65, 0, false, false);
  // Overhanging cantilevered dark-steel canopy & warm dusk/night emissive soffit strips
  addBox(upLoungeG, 15.8, 0.44, 5.6, anodizedDarkMat, 0, 7.32, -0.35, true, true);
  addBox(upLoungeG, 16.0, 0.14, 5.75, champagneAlumMat, 0, 7.56, -0.35, false, false);
  for (const sz of [-1.8, -0.4, 1.4]) {
    addBox(upLoungeG, 14.2, 0.08, 0.34, warmSoffitMat, 0, 7.06, sz, false, false);
  }
  g.add(upLoungeG);

  // Upson Rooftop Lab Mechanical Penthouse seated on solid east wing
  const upPent = new THREE.Group();
  upPent.position.set(205.3, upsonRoofY, 468.0);
  upPent.rotation.y = Math.PI / 2;
  // Recessed mechanical core
  addBox(upPent, 18.4, 2.9, 11.2, shared.steelDark, 0, 1.45, 0, true, true);
  // Slatted dark-steel acoustic screen perimeter
  for (let sy = 0.55; sy <= 3.15; sy += 0.52) {
    addBox(upPent, 22.0, 0.18, 0.16, anodizedDarkMat, 0, sy, 6.8, false, false);
    addBox(upPent, 22.0, 0.18, 0.16, anodizedDarkMat, 0, sy, -6.8, false, false);
    addBox(upPent, 0.16, 0.18, 13.6, anodizedDarkMat, -11.0, sy, 0, false, false);
    addBox(upPent, 0.16, 0.18, 13.6, anodizedDarkMat, 11.0, sy, 0, false, false);
  }
  for (const px of [-11.0, -5.5, 0, 5.5, 11.0]) {
    addBox(upPent, 0.24, 3.5, 0.24, anodizedDarkMat, px, 1.75, 6.8, true, false);
    addBox(upPent, 0.24, 3.5, 0.24, anodizedDarkMat, px, 1.75, -6.8, true, false);
  }
  // Top coping trim frame
  addBox(upPent, 22.3, 0.24, 0.36, brushedAlumMat, 0, 3.52, 6.8, false, false);
  addBox(upPent, 22.3, 0.24, 0.36, brushedAlumMat, 0, 3.52, -6.8, false, false);
  addBox(upPent, 0.36, 0.24, 13.9, brushedAlumMat, -11.0, 3.52, 0, false, false);
  addBox(upPent, 0.36, 0.24, 13.9, brushedAlumMat, 11.0, 3.52, 0, false, false);
  // Twin lab fume-hood exhaust stacks with conical weather nozzles
  for (const sx of [-4.2, 4.2]) {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 4.4, 10), brushedAlumMat);
    stack.position.set(sx, 5.0, -2.4);
    enableShadows(stack, true, false);
    upPent.add(stack);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.66, 0.9, 10), anodizedDarkMat);
    nozzle.position.set(sx, 7.6, -2.4);
    upPent.add(nozzle);
  }
  // 2 recessed cylindrical cooling-tower fan shrouds with spinning cross-blade rotors
  addHvacFanRotorUnit(upPent, -4.6, 2.9, 2.2, shared, animatedRefs, 1.25);
  addHvacFanRotorUnit(upPent, 4.6, 2.9, 2.2, shared, animatedRefs, 1.25);
  g.add(upPent);

  // --------------------------------------------------------------------------
  // 2. RHODES HALL NE HOY RD ENTRANCE (Gwathmey Siegel Atrium Drum & Canopy)
  //    Real NE facade (244.07,479.73)->(272.52,506.43), outward n=(0.684,-0.729)
  // --------------------------------------------------------------------------
  const rhX = 258.7;
  const rhZ = 492.6;
  const rhRotY = -0.754;
  const rhCos = Math.cos(rhRotY);
  const rhSin = Math.sin(rhRotY);
  const rhNorthY = ctx.getHeight(rhX, rhZ);
  const rhAtrium = new THREE.Group();
  rhAtrium.position.set(rhX, rhNorthY, rhZ);
  rhAtrium.rotation.y = rhRotY;
  // Sunk granite/limestone threshold plinth extending below lowest rotated corner
  const rhMinLocalY = Math.min(
    ...[[-5.9, -3.2], [5.9, -3.2], [-5.9, 2.0], [5.9, 2.0]].map(
      ([lx, lz]) => ctx.getHeight(rhX + lx * rhCos + lz * rhSin, rhZ - lx * rhSin + lz * rhCos) - rhNorthY
    )
  );
  const rhPlinthBot = Math.min(-1.85, rhMinLocalY - 0.6);
  const rhPlinthH = 0.15 - rhPlinthBot;
  addBox(rhAtrium, 11.8, rhPlinthH, 5.2, shared.limestone, 0, 0.15 - rhPlinthH * 0.5, -0.6, false, true);
  // 2-story recessed glazed cylindrical atrium drum
  const drumGlass = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 7.5, 18), interiorGlassGlowMat);
  drumGlass.position.set(0, 3.85, 0.4);
  enableShadows(drumGlass, false, false);
  rhAtrium.add(drumGlass);
  const drumCap = new THREE.Mesh(new THREE.CylinderGeometry(4.45, 4.45, 0.45, 18), brushedAlumMat);
  drumCap.position.set(0, 7.75, 0.4);
  enableShadows(drumCap, true, false);
  rhAtrium.add(drumCap);
  const drumMidRing = new THREE.Mesh(new THREE.CylinderGeometry(4.32, 4.32, 0.28, 18), brushedAlumMat);
  drumMidRing.position.set(0, 4.15, 0.4);
  rhAtrium.add(drumMidRing);
  for (let a = 0; a < 9; a++) {
    const ang = Math.PI + (a / 8) * Math.PI;
    addBox(rhAtrium, 0.14, 7.5, 0.18, brushedAlumMat, Math.cos(ang) * 4.28, 3.85, 0.4 + Math.sin(ang) * 4.28, false, false);
  }
  // Twin cylindrical precast limestone portico columns flanking the Hoy Rd entry
  for (const cx of [-4.8, 4.8]) {
    const cwx = rhX + cx * rhCos + -1.7 * rhSin;
    const cwz = rhZ - cx * rhSin + -1.7 * rhCos;
    const colBaseY = ctx.getHeight(cwx, cwz) - rhNorthY;
    const colH = Math.max(4.4, 4.35 - (colBaseY - 0.8));
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, colH, 12), shared.limestone);
    col.position.set(cx, 4.35 - colH * 0.5, -1.7);
    enableShadows(col, true, true);
    rhAtrium.add(col);
  }
  // Cantilevered silver-aluminum entrance canopy with Carnelian accent fascia & warm backlit soffit
  addBox(rhAtrium, 12.6, 0.36, 4.4, brushedAlumMat, 0, 4.5, -1.2, true, true);
  addBox(rhAtrium, 12.8, 0.14, 4.55, shared.carnelian, 0, 4.28, -1.2, false, false);
  addBox(rhAtrium, 10.4, 0.08, 0.42, warmSoffitMat, 0, 4.26, -2.4, false, false);
  addBox(rhAtrium, 10.4, 0.08, 0.42, warmSoffitMat, 0, 4.26, -0.4, false, false);
  g.add(rhAtrium);

  // --------------------------------------------------------------------------
  // 2b. PHILLIPS HALL NORTH CAMPUS RD ENTRANCE
  //     Real Campus Rd facade (183.48,328.91)->(198.94,328.25)
  // --------------------------------------------------------------------------
  const phEdge = edge([183.48, 328.91], [198.94, 328.25], [-0.043, -0.999]);
  const phDoorY = ctx.getHeight(phEdge.mid.x + phEdge.nx * 0.6, phEdge.mid.z + phEdge.nz * 0.6);
  const phEntry = new THREE.Group();
  phEntry.position.set(phEdge.mid.x, phDoorY, phEdge.mid.z);
  phEntry.rotation.y = phEdge.yaw;
  addBox(phEntry, 8.0, 1.4, 1.4, shared.limestone, 0, -0.6, 0.5, false, true);
  addBox(phEntry, 6.4, 3.4, 0.36, shared.glassCool, 0, 1.75, 0.16, false, false);
  for (const mx of [-3.2, -1.6, 0, 1.6, 3.2]) {
    addBox(phEntry, 0.16, 3.55, 0.42, shared.steelDark, mx, 1.8, 0.18, true, false);
  }
  addBox(phEntry, 6.6, 0.22, 0.44, shared.steelDark, 0, 3.48, 0.18, false, false);
  addBox(phEntry, 8.0, 0.36, 2.8, shared.limestone, 0, 3.74, 1.25, true, true);
  addBox(phEntry, 8.12, 0.1, 2.9, shared.steelDark, 0, 3.96, 1.25, false, false);
  g.add(phEntry);

  // --------------------------------------------------------------------------
  // 3. CARPENTER HALL (Mid-Century South Quad Portico & Rooftop Clerestory)
  //    Real footprint vertices, two south cornice/spandrel runs facing +Z
  //    (Strictly clear of sector_sv_086 North forecourt at z=338.5)
  // --------------------------------------------------------------------------
  const carpMaxH = sampleMaxH([
    [33.7, 339.04], [54.5, 338.81], [54.54, 343.01], [65.23, 342.89],
    [65.33, 351.58], [60.25, 351.64], [60.45, 368.73], [54.86, 368.78],
    [55.08, 388.05], [39.08, 388.23], [38.89, 370.67], [32.87, 370.74],
    [8.34, 371.02], [8.17, 356.28], [8.1, 349.81], [33.82, 349.52],
  ]);
  const carpEaveY = carpMaxH + 2 * 3.65;
  const carpSouthY = ctx.getHeight(47.1, 388.4);

  // Travertine/limestone horizontal cornice & mid-level spandrel bands along real South Quad walls
  const carpRuns = [
    edge([39.08, 388.23], [55.08, 388.05], [0.0112, 0.9999]),
    edge([8.34, 371.02], [32.87, 370.74], [0.0114, 0.9999]),
  ];
  for (const e of carpRuns) {
    const cornice = addBox(g, e.len, 0.38, 0.48, shared.limestone, e.mid.x + e.nx * 0.24, carpEaveY + 0.14, e.mid.z + e.nz * 0.24, true, false);
    cornice.rotation.y = e.yaw;
    const spandrel = addBox(g, e.len, 0.32, 0.36, shared.offWhite, e.mid.x + e.nx * 0.18, carpMaxH + 3.65, e.mid.z + e.nz * 0.18, false, false);
    spandrel.rotation.y = e.yaw;
  }

  // Recessed full-height mullioned glass reading-room curtain wall with warm interior dusk glow
  const carpPortico = new THREE.Group();
  carpPortico.position.set(47.1, carpSouthY, 388.4);
  addBox(carpPortico, 15.6, 6.7, 0.35, interiorGlassGlowMat, 0, 3.45, -0.05, false, false);
  for (let i = -3; i <= 3; i++) {
    addBox(carpPortico, 0.14, 6.8, 0.24, brushedAlumMat, i * 2.45, 3.45, 0.12, false, false);
  }
  // Deep cantilevered limestone entrance canopy supported by 4 slender cylindrical limestone columns
  addBox(carpPortico, 13.8, 0.44, 3.6, shared.limestone, 0, 4.18, 1.65, true, true);
  addBox(carpPortico, 14.0, 0.12, 3.74, shared.offWhite, 0, 4.44, 1.65, false, false);
  addBox(carpPortico, 11.4, 0.08, 0.34, warmSoffitMat, 0, 3.94, 1.8, false, false);
  for (const cx of [-5.6, -2.0, 2.0, 5.6]) {
    const cGnd = ctx.getHeight(47.1 + cx, 391.2) - carpSouthY;
    const cH = Math.max(4.0, 4.02 - (cGnd - 0.65));
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, cH, 10), shared.limestone);
    col.position.set(cx, 4.02 - cH * 0.5, 2.8);
    enableShadows(col, true, true);
    carpPortico.add(col);
  }
  g.add(carpPortico);

  // Raised central rooftop clerestory daylighting monitor (18m x 2.2m x 12m at x=36.7, z=363.5)
  const carpClerestory = new THREE.Group();
  carpClerestory.position.set(36.7, carpEaveY + 0.76, 363.5);
  addBox(carpClerestory, 18.2, 0.45, 12.2, shared.limestone, 0, 0.22, 0, true, true);
  addBox(carpClerestory, 17.8, 1.75, 11.8, interiorGlassGlowMat, 0, 1.25, 0, false, false);
  for (let mx = -8.4; mx <= 8.41; mx += 2.8) {
    addBox(carpClerestory, 0.14, 1.85, 0.18, anodizedDarkMat, mx, 1.25, 5.95, false, false);
    addBox(carpClerestory, 0.14, 1.85, 0.18, anodizedDarkMat, mx, 1.25, -5.95, false, false);
  }
  for (let mz = -4.0; mz <= 4.01; mz += 4.0) {
    addBox(carpClerestory, 0.18, 1.85, 0.14, anodizedDarkMat, -8.95, 1.25, mz, false, false);
    addBox(carpClerestory, 0.18, 1.85, 0.14, anodizedDarkMat, 8.95, 1.25, mz, false, false);
  }
  addBox(carpClerestory, 19.2, 0.32, 13.2, anodizedDarkMat, 0, 2.28, 0, true, true);
  // Overhanging drip-edge coping & anodized louver-screen crest seated on the roof slab
  const carpCoping = new THREE.Mesh(makeChamferCapGeo(19.6, 0.14, 13.6, 0.06), brushedAlumMat);
  carpCoping.position.y = 2.49;
  carpClerestory.add(carpCoping);
  addBox(carpClerestory, 19.36, 0.1, 13.36, anodizedDarkMat, 0, 2.38, 0, false, false);
  addLouverCrest(carpClerestory, 0, 2.55, 0, 18.9, 12.9, 0.62, brushedAlumMat);
  g.add(carpClerestory);

  // --------------------------------------------------------------------------
  // 4. HOLLISTER HALL (East Quad Facade Mullions, Canopy & Rooftop Hydraulics Penthouse)
  //    Attached to real east wall (0.40,366.46)->(1.87,420.65)
  //    (Strictly clear of sector_sv_087 South podium at z=454.5)
  // --------------------------------------------------------------------------
  const hollMaxH = sampleMaxH([
    [24.86, 454.14], [-25.13, 455.49], [-25.68, 435.31], [-12.14, 434.94],
    [-12.36, 426.59], [-14.28, 426.65], [-14.36, 423.91], [-14.42, 421.66],
    [-15.9, 366.89], [-4.82, 366.94], [0.4, 366.46], [1.87, 420.65],
    [1.97, 424.35], [-0.95, 424.43], [-1.27, 424.83], [-0.55, 439.49], [24.45, 438.81],
  ]);
  const hollWallH = 4 * 3.65;
  const hollEaveY = hollMaxH + hollWallH;
  const hollEast = edge([0.40, 366.46], [1.87, 420.65], [0.9996, -0.027]);

  // Horizontal limestone spandrel bands at floors 1-4 along real East facade
  for (let fl = 1; fl <= 4; fl++) {
    const fy = hollMaxH + fl * 3.65;
    const band = addBox(
      g,
      hollEast.len,
      fl === 4 ? 0.44 : 0.36,
      0.34,
      shared.limestone,
      hollEast.mid.x + hollEast.nx * 0.14,
      fy,
      hollEast.mid.z + hollEast.nz * 0.14,
      false,
      false
    );
    band.rotation.y = hollEast.yaw;
  }
  // InstancedMesh vertical brushed-aluminum curtain-wall mullions along real East facade
  const hollMullionPts = [];
  for (let d = 1.8; d <= hollEast.len - 1.8; d += 3.4) {
    hollMullionPts.push({
      x: hollEast.ax + hollEast.tx * d + hollEast.nx * 0.16,
      z: hollEast.az + hollEast.tz * d + hollEast.nz * 0.16,
    });
  }
  const hollMGeo = new THREE.BoxGeometry(0.14, 1.0, 0.2);
  const hollMInst = new THREE.InstancedMesh(hollMGeo, brushedAlumMat, hollMullionPts.length);
  for (let i = 0; i < hollMullionPts.length; i++) {
    const mp = hollMullionPts[i];
    const clearsDoor = Math.abs(mp.z - 400.0) < 3.6;
    const mH = clearsDoor ? hollWallH - 4.0 : hollWallH - 0.3;
    const mY = clearsDoor ? hollMaxH + 4.0 + mH * 0.5 : hollMaxH + hollWallH * 0.5;
    finDummy.position.set(mp.x, mY, mp.z);
    finDummy.rotation.set(0, hollEast.yaw, 0);
    finDummy.scale.set(1, mH, 1);
    finDummy.updateMatrix();
    hollMInst.setMatrixAt(i, finDummy.matrix);
  }
  hollMInst.instanceMatrix.needsUpdate = true;
  g.add(hollMInst);

  // Crisp cantilevered East entrance canopy with warm backlit soffit at real wall near z=400
  const hollEastY = ctx.getHeight(3.0, 400.0);
  const hollCanopy = new THREE.Group();
  hollCanopy.position.set(1.31 + hollEast.nx * 1.4, hollEastY, 400.0 + hollEast.nz * 1.4);
  hollCanopy.rotation.y = hollEast.yaw;
  addBox(hollCanopy, 9.4, 0.34, 3.2, anodizedDarkMat, 0, 3.92, 0, true, true);
  addBox(hollCanopy, 9.52, 0.1, 3.32, brushedAlumMat, 0, 4.12, 0, false, false);
  addBox(hollCanopy, 8.2, 0.08, 0.38, warmSoffitMat, 0, 3.72, 0.3, false, false);
  g.add(hollCanopy);

  // Rooftop hydraulics/environmental-lab screened mechanical penthouse + twin stacks + 1 spinning rotor
  const hollPent = new THREE.Group();
  hollPent.position.set(-6.6, hollEaveY + 0.76, 410.0);
  addBox(hollPent, 12.6, 2.5, 8.8, shared.steelDark, 0, 1.25, 0, true, true);
  for (let sy = 0.5; sy <= 2.6; sy += 0.52) {
    addBox(hollPent, 14.2, 0.16, 0.14, anodizedDarkMat, 0, sy, 5.1, false, false);
    addBox(hollPent, 14.2, 0.16, 0.14, anodizedDarkMat, 0, sy, -5.1, false, false);
    addBox(hollPent, 0.14, 0.16, 10.2, anodizedDarkMat, -7.1, sy, 0, false, false);
    addBox(hollPent, 0.14, 0.16, 10.2, anodizedDarkMat, 7.1, sy, 0, false, false);
  }
  addBox(hollPent, 14.4, 0.22, 10.4, brushedAlumMat, 0, 2.86, 0, false, false);
  for (const sz of [-2.4, 2.4]) {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 3.6, 10), brushedAlumMat);
    stack.position.set(-3.6, 4.4, sz);
    enableShadows(stack, true, false);
    hollPent.add(stack);
  }
  addHvacFanRotorUnit(hollPent, 2.8, 2.95, 0, shared, animatedRefs, 1.15);
  g.add(hollPent);

  // --------------------------------------------------------------------------
  // 5. KIMBALL HALL (North Quad Modernist Entry Bay & Stair-Tower Glazing)
  //    Exact 13-vertex OSM polygon, 3 stories => eaveY = maxH + 10.95
  //    (Strictly clear of sector_sv_098 South utility enclosure)
  // --------------------------------------------------------------------------
  const kimbMaxH = sampleMaxH([
    [99.7, 437.0], [100.6, 456.9], [101.2, 472.9], [124.7, 472.0],
    [124.5, 465.6], [127.2, 465.5], [127.0, 459.5], [124.2, 459.6],
    [123.3, 436.2], [116.8, 436.4], [116.6, 431.0], [101.6, 431.6],
    [101.8, 436.9],
  ]);
  const kimbWallH = 3 * 3.65;
  const kimbEaveY = kimbMaxH + kimbWallH;

  // Real tilted north OSM wall (101.6, 431.6) -> (116.6, 431.0), outward north normal (-0.04, -0.9992)
  const kimbEdge = edge([101.6, 431.6], [116.6, 431.0], [-0.04, -0.9992]);
  const kimbNorth = new THREE.Group();
  kimbNorth.position.set(kimbEdge.mid.x, 0, kimbEdge.mid.z);
  kimbNorth.rotation.y = kimbEdge.yaw;

  // Recessed modernist entry vestibule (width 7.6m, centered at world x ~ 111.0, strictly inside [101.6, 116.6])
  const entryLx = -(111.0 - kimbEdge.mid.x);
  const entryWx = kimbEdge.mid.x + entryLx * kimbEdge.nz;
  const entryWz = kimbEdge.mid.z - entryLx * kimbEdge.nx;
  const kimbNorthY = ctx.getHeight(entryWx, entryWz);
  const kimbEntry = new THREE.Group();
  kimbEntry.position.set(entryLx, kimbNorthY, 0);
  addBox(kimbEntry, 7.6, 3.7, 0.36, interiorGlassGlowMat, 0, 1.85, 0.04, false, false);
  for (const mx of [-3.7, -1.7, 1.7, 3.7]) {
    addBox(kimbEntry, 0.18, 3.85, 0.36, anodizedDarkMat, mx, 1.92, 0.14, true, false);
  }
  addBox(kimbEntry, 8.4, 0.36, 3.0, shared.limestone, 0, 3.96, 1.35, true, true);
  addBox(kimbEntry, 8.55, 0.1, 3.14, anodizedDarkMat, 0, 4.18, 1.35, false, false);
  addBox(kimbEntry, 7.4, 0.08, 0.34, warmSoffitMat, 0, 3.74, 1.5, false, false);
  kimbNorth.add(kimbEntry);

  // Full-height vertical aluminum-mullioned stair-tower glazing strip flush on tilted north wall (world x ~ 104.8)
  const stairLx = -(104.8 - kimbEdge.mid.x);
  addBox(kimbNorth, 3.2, kimbWallH - 0.5, 0.24, interiorGlassGlowMat, stairLx, kimbMaxH + kimbWallH * 0.5, 0.04, false, false);
  for (const sx of [-1.6, -0.54, 0.54, 1.6]) {
    addBox(kimbNorth, 0.14, kimbWallH - 0.3, 0.22, brushedAlumMat, stairLx + sx, kimbMaxH + kimbWallH * 0.5, 0.14, false, false);
  }
  for (let fl = 1; fl <= 3; fl++) {
    const bandY = fl === 3 ? kimbEaveY - 0.11 : kimbMaxH + fl * 3.65;
    addBox(kimbNorth, 3.4, 0.22, 0.26, brushedAlumMat, stairLx, bandY, 0.14, false, false);
  }
  g.add(kimbNorth);

  return g;
}

// ============================================================================
// REGION ENTRYPOINT
// ============================================================================
export function buildRegion(ctx) {
  const group = new THREE.Group();
  group.name = 'Region_EngQuad';

  const metalMaps = makeEngBrushedMetalMaps(128, 128, 2, 2);
  const stoneMaps = makeEngMasonryMaps('stone', 128, 128, 3, 3);
  const brickMaps = makeEngMasonryMaps('brick', 128, 128, 4, 4);
  const concreteMaps = makeEngMasonryMaps('concrete', 128, 128, 3, 3);
  const woodMaps = makeEngWoodMaps(128, 128, 2, 2);

  const shared = {
    carnelian: new THREE.MeshStandardMaterial({
      color: PALETTE.carnelian,
      roughness: 0.42,
      metalness: 0.15,
    }),
    jetBlack: new THREE.MeshStandardMaterial({
      color: PALETTE.jetBlack,
      roughness: 0.45,
      metalness: 0.45,
    }),
    steelDark: new THREE.MeshStandardMaterial({
      color: PALETTE.steelDark,
      bumpMap: metalMaps.bumpMap,
      bumpScale: 0.015,
      roughnessMap: metalMaps.roughnessMap,
      roughness: 0.52,
      metalness: 0.62,
      envMapIntensity: 1.30,
    }),
    steelMid: new THREE.MeshStandardMaterial({
      color: PALETTE.steelMid,
      bumpMap: metalMaps.bumpMap,
      bumpScale: 0.015,
      roughnessMap: metalMaps.roughnessMap,
      roughness: 0.54,
      metalness: 0.56,
    }),
    silverPanel: new THREE.MeshStandardMaterial({
      color: PALETTE.silverPanel,
      bumpMap: metalMaps.bumpMap,
      bumpScale: 0.012,
      roughnessMap: metalMaps.roughnessMap,
      roughness: 0.42,
      metalness: 0.68,
    }),
    crispWhite: new THREE.MeshStandardMaterial({
      color: PALETTE.crispWhite,
      roughness: 0.35,
      metalness: 0.1,
    }),
    offWhite: new THREE.MeshStandardMaterial({
      color: PALETTE.offWhite,
      roughness: 0.55,
      metalness: 0.08,
    }),
    limestone: new THREE.MeshStandardMaterial({
      color: PALETTE.limestone,
      bumpMap: stoneMaps.bumpMap,
      bumpScale: 0.032,
      roughnessMap: stoneMaps.roughnessMap,
      roughness: 0.92,
      metalness: 0.04,
    }),
    bluestone: new THREE.MeshStandardMaterial({
      color: PALETTE.bluestone,
      bumpMap: stoneMaps.bumpMap,
      bumpScale: 0.038,
      roughnessMap: stoneMaps.roughnessMap,
      roughness: 0.94,
      metalness: 0.06,
    }),
    concreteDark: new THREE.MeshStandardMaterial({
      color: 0x454a52,
      bumpMap: concreteMaps.bumpMap,
      bumpScale: 0.03,
      roughnessMap: concreteMaps.roughnessMap,
      roughness: 0.96,
      metalness: 0.04,
    }),
    brick: new THREE.MeshStandardMaterial({
      color: PALETTE.brick,
      bumpMap: brickMaps.bumpMap,
      bumpScale: 0.04,
      roughnessMap: brickMaps.roughnessMap,
      roughness: 0.94,
      metalness: 0.03,
    }),
    warmWood: new THREE.MeshStandardMaterial({
      color: PALETTE.warmWood,
      bumpMap: woodMaps.bumpMap,
      bumpScale: 0.025,
      roughnessMap: woodMaps.roughnessMap,
      roughness: 0.84,
      metalness: 0.04,
    }),
    glassCool: new THREE.MeshStandardMaterial({
      color: PALETTE.glassCool,
      roughness: 0.14,
      metalness: 0.35,
      envMapIntensity: 1.35,
    }),
    glassAtrium: new THREE.MeshStandardMaterial({
      color: PALETTE.glassAtrium,
      transparent: true,
      opacity: 0.45,
      roughness: 0.12,
      metalness: 0.25,
      envMapIntensity: 1.35,
    }),
    warmHalo: new THREE.MeshBasicMaterial({
      color: 0xffb563,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    ivoryHalo: new THREE.MeshBasicMaterial({
      color: 0xfff0d4,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    coolHalo: new THREE.MeshBasicMaterial({
      color: 0xcfe4ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  };

  softenHalo(shared.warmHalo);
  softenHalo(shared.ivoryHalo);
  softenHalo(shared.coolHalo);
  patchEngGlassShader(shared.glassCool, 'cool');
  patchEngGlassShader(shared.glassAtrium, 'atrium');
  patchEngStoneWeather(shared.limestone, 'limestone');
  patchEngStoneWeather(shared.bluestone, 'bluestone');
  patchEngStoneWeather(shared.concreteDark, 'concreteDark');
  patchEngStoneWeather(shared.brick, 'brick');

  const warmEntrySpriteTex = makeGlowSpriteTexture(
    'rgba(255,232,178,1)',
    'rgba(255,180,90,0.42)',
    'rgba(255,140,40,0)'
  );
  shared.warmEntrySpriteMat = new THREE.SpriteMaterial({
    map: warmEntrySpriteTex || undefined,
    color: 0xffd28a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: true,
  });
  const coolAccentSpriteTex = makeGlowSpriteTexture(
    'rgba(220,238,255,1)',
    'rgba(160,205,255,0.42)',
    'rgba(120,175,255,0)'
  );
  shared.coolAccentSpriteMat = new THREE.SpriteMaterial({
    map: coolAccentSpriteTex || undefined,
    color: 0xd6e9ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: true,
  });

  const nightEmissives = [];
  const animatedRefs = {};

  const engLanternBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff2cc,
    emissive: 0xffb84d,
    emissiveIntensity: 0.16,
    roughness: 0.22,
    metalness: 0.05,
    userData: { nightEmitter: true, noBake: true, noFastMatte: true },
  });
  nightEmissives.push({ mat: engLanternBulbMat, day: 0.16, sunset: 0.92, night: 1.42 });
  const engBronzeTrimMat = new THREE.MeshStandardMaterial({ color: 0xb68a48, roughness: 0.36, metalness: 0.78 });
  patchEngBronzePatinaShader(engBronzeTrimMat);
  shared.engLanternBulbMat = engLanternBulbMat;
  shared.bronzeTrim = engBronzeTrimMat;

  // Build all 5 authentic Engineering Quad & CIS landmarks
  const gates = buildGatesHall(ctx, shared, nightEmissives, animatedRefs);
  group.add(gates.group);

  const duffield = buildDuffieldHall(ctx, shared, nightEmissives, animatedRefs);
  group.add(duffield.group);

  const sundial = buildSundialPlaza(ctx, shared, nightEmissives, animatedRefs);
  group.add(sundial.group);

  const bowersGreen = buildBowersGreen(ctx, shared, nightEmissives);
  group.add(bowersGreen.group);

  const perimeter = buildPerimeterBuildings(ctx, shared, nightEmissives, animatedRefs);
  group.add(perimeter);

  const duffieldConstruction = buildDuffieldExpansionConstruction(ctx, shared, nightEmissives, animatedRefs);
  group.add(duffieldConstruction);

  const bowersCIS = buildBowersCISBuilding(ctx, shared, nightEmissives);
  group.add(bowersCIS);

  const campusRdStreetscape = buildCampusRdStreetscape(ctx, shared, nightEmissives);
  group.add(campusRdStreetscape);

  const rhodesGrumman = buildRhodesAndGrummanRearFacades(ctx, shared, nightEmissives, animatedRefs);
  group.add(rhodesGrumman);

  // =========================================================================
  // ROUND 9 CRAFT: Engineering Quad Stone Landings, Bronze Plaques,
  // Shared-Bulb Dusk Lanterns & Seasonal Planter/Bench Pairs
  // =========================================================================
  const engSeasonalLeafMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e38,
    roughness: 0.84,
    metalness: 0.02,
    userData: { noBake: true, noFastMatte: true },
  });
  const engSeasonalBloomMat = new THREE.MeshStandardMaterial({
    color: 0xf4ece0,
    roughness: 0.72,
    metalness: 0.02,
    userData: { noBake: true, noFastMatte: true },
  });
  const engPlanterSoilMat = new THREE.MeshStandardMaterial({ color: 0x34281f, roughness: 0.96, metalness: 0.0 });
  const eBulbBase = new THREE.Color(0xffb84d);
  const eBulbDusk = new THREE.Color(0xff9224);
  const eLeafSpring = new THREE.Color(0x467a3c);
  const eLeafSummer = new THREE.Color(0x346432);
  const eLeafAutumn = new THREE.Color(0x8c4724);
  const eLeafWinter = new THREE.Color(0x3d544c);
  const eBloomSpring = new THREE.Color(0xf6ead6);
  const eBloomSummer = new THREE.Color(0xe8d9b8);
  const eBloomAutumn = new THREE.Color(0xa82020);
  const eBloomWinter = new THREE.Color(0xd8e2ec);

  {
    const r9Eng = new THREE.Group();
    r9Eng.name = 'EngQuadRound9Craft';

    const sampleE = (cx, cz, hw, hd, rotY = 0) => {
      const c = Math.cos(rotY);
      const s = Math.sin(rotY);
      let minH = ctx.getHeight(cx, cz);
      let maxH = minH;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const lx = sx * hw;
          const lz = sz * hd;
          const h = ctx.getHeight(cx + lx * c + lz * s, cz - lx * s + lz * c);
          if (h < minH) minH = h;
          if (h > maxH) maxH = h;
        }
      }
      return { minH, maxH };
    };

    const gPlinth = new THREE.CylinderGeometry(0.24, 0.30, 1.0, 8);
    const gPost = new THREE.CylinderGeometry(0.065, 0.092, 2.75, 10);
    const gCollar = new THREE.CylinderGeometry(0.112, 0.112, 0.09, 10);
    const gCageRib = new THREE.BoxGeometry(0.025, 0.48, 0.025);
    const gBulb = new THREE.CylinderGeometry(0.112, 0.086, 0.34, 8);
    const gHalo = new THREE.SphereGeometry(0.68, 10, 8);
    const gHood = new THREE.ConeGeometry(0.27, 0.19, 4);
    const gFinial = new THREE.SphereGeometry(0.042, 8, 6);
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
    const gPlaqueFrameE = new THREE.BoxGeometry(0.60, 0.05, 0.40);
    const gPlaquePlateE = new THREE.BoxGeometry(0.54, 0.018, 0.34);
    const gPlaqueStudE = new THREE.CylinderGeometry(0.015, 0.017, 0.018, 8);

    const addSharedE = (parent, geo, m, x, y, z, cast = false) => {
      const mesh = new THREE.Mesh(geo, m);
      mesh.position.set(x, y, z);
      enableShadows(mesh, cast, true);
      parent.add(mesh);
      return mesh;
    };

    const gEngDuskStrip = new THREE.BoxGeometry(1, 0.022, 0.02);

    const addEngStairLanding = (cx, cz, w, d, rotY, steps = 2) => {
      const { minH, maxH } = sampleE(cx, cz, w * 0.5 + 0.35, d * 0.5 + steps * 0.35 + 0.25, rotY);
      const topY = maxH + 0.14;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const frontMaxGrade = (k) => {
        const lz = d * 0.5 + k * 0.34 + 0.05;
        let maxG = -Infinity;
        for (const lx of [-w * 0.5, 0, w * 0.5]) {
          const wx = cx + lx * cosR + lz * sinR;
          const wz = cz - lx * sinR + lz * cosR;
          const h = ctx.getHeight(wx, wz);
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
          const h = ctx.getHeight(cx + lx * cosR + lz * sinR, cz - lx * sinR + lz * cosR);
          if (h < extMinH) extMinH = h;
        }
      }
      const botY = extMinH - 0.52;
      const slabH = Math.max(0.66, topY - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      addBox(g, w, slabH, d, shared.bluestone, 0, (topY + botY) * 0.5, 0, false, true);
      addBox(g, w - 0.04, 0.022, 0.06, engBronzeTrimMat, 0, topY + 0.008, d * 0.5 - 0.04, false, false);
      const strip = new THREE.Mesh(gEngDuskStrip, shared.engLanternBulbMat);
      strip.position.set(0, topY - 0.03, d * 0.5 + 0.005);
      strip.scale.x = Math.max(0.2, w - 0.5);
      strip.castShadow = false;
      strip.receiveShadow = false;
      g.add(strip);
      for (let i = 1; i <= n; i++) {
        const sTop = topY - i * riser;
        const sH = Math.max(0.52, sTop - botY);
        const sz = d * 0.5 + i * 0.34 - 0.17;
        addBox(g, w, sH, 0.36, shared.bluestone, 0, (sTop + botY) * 0.5, sz, false, true);
        addBox(g, w - 0.04, 0.022, 0.055, engBronzeTrimMat, 0, sTop + 0.008, sz + 0.15, false, false);
      }
      const cheekLen = d + n * 0.34 + 0.12;
      const cheekZ = n * 0.17;
      const cheekTop = topY + 0.34;
      const cheekH = Math.max(0.88, cheekTop - botY);
      for (const side of [-1, 1]) {
        const wx = side * (w * 0.5 + 0.19);
        addBox(g, 0.34, cheekH, cheekLen, shared.limestone, wx, (cheekTop + botY) * 0.5, cheekZ, true, true);
        addBox(g, 0.40, 0.075, cheekLen + 0.06, shared.bluestone, wx, cheekTop + 0.036, cheekZ, false, true);
      }
      r9Eng.add(g);
    };

    const addEngBronzePlaque = (cx, cz, rotY, legend) => {
      const { minH, maxH } = sampleE(cx, cz, 0.46, 0.38, rotY);
      const baseY = maxH;
      const botY = minH - 0.52;
      const footH = Math.max(0.60, baseY + 0.14 - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      addBox(g, 0.84, footH, 0.64, shared.bluestone, 0, (baseY + 0.14 + botY) * 0.5, 0, true, true);
      addBox(g, 0.62, 0.86, 0.46, shared.bluestone, 0, baseY + 0.56, 0, true, true);
      addBox(g, 0.70, 0.09, 0.54, shared.limestone, 0, baseY + 1.02, 0, false, true);
      const lectern = new THREE.Group();
      lectern.position.set(0, baseY + 1.12, 0.02);
      lectern.rotation.x = 0.46;
      addSharedE(lectern, gPlaqueFrameE, shared.steelDark, 0, 0, 0, true);
      const parts = String(legend).split('·').map((s) => s.trim()).filter(Boolean);
      const pTitle = parts[0] || legend;
      const pSub = parts.length > 1 ? parts[1] : 'CORNELL ENGINEERING QUAD';
      const faceTex = makeEngBronzePlaqueTexture(pTitle, pSub, 'CORNELL UNIVERSITY');
      const faceMat = new THREE.MeshStandardMaterial({
        color: faceTex ? 0xffffff : 0x8c6d36,
        map: faceTex,
        emissive: new THREE.Color(0x5c441e),
        emissiveMap: faceTex || undefined,
        emissiveIntensity: 0.10,
        roughness: 0.42,
        metalness: 0.58,
      });
      nightEmissives.push({ mat: faceMat, day: 0.10, night: 0.58 });
      addSharedE(lectern, gPlaquePlateE, faceMat, 0, 0.030, 0, false);
      for (const sx of [-0.265, 0.265]) {
        for (const sz of [-0.165, 0.165]) {
          addSharedE(lectern, gPlaqueStudE, engBronzeTrimMat, sx, 0.029, sz, false);
        }
      }
      g.add(lectern);
      r9Eng.add(g);
    };

    const addEngLantern = (cx, cz, rotY = 0) => {
      const { minH, maxH } = sampleE(cx, cz, 0.34, 0.34, rotY);
      const baseY = maxH;
      const botY = minH - 0.52;
      const plinthTop = baseY + 0.38;
      const plinthH = Math.max(0.90, plinthTop - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      const plinth = addSharedE(g, gPlinth, shared.bluestone, 0, (plinthTop + botY) * 0.5, 0, true);
      plinth.scale.y = plinthH;
      addSharedE(g, gCollar, engBronzeTrimMat, 0, plinthTop + 0.04, 0, false);
      addSharedE(g, gPost, shared.steelDark, 0, plinthTop + 1.40, 0, true);
      addSharedE(g, gCollar, engBronzeTrimMat, 0, plinthTop + 2.42, 0, false);
      const cageY = plinthTop + 2.98;
      addSharedE(g, gBulb, engLanternBulbMat, 0, cageY, 0, false);
      addSharedE(g, gHalo, shared.warmHalo, 0, cageY, 0, false);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          addSharedE(g, gCageRib, shared.steelDark, sx * 0.145, cageY, sz * 0.145, false);
        }
      }
      const hood = addSharedE(g, gHood, shared.steelDark, 0, cageY + 0.33, 0, false);
      hood.rotation.y = Math.PI / 4;
      addSharedE(g, gFinial, engBronzeTrimMat, 0, cageY + 0.46, 0, false);
      r9Eng.add(g);
    };

    const addEngPlanterBench = (cx, cz, rotY) => {
      const { minH, maxH } = sampleE(cx, cz, 2.25, 0.72, rotY);
      const padTop = maxH + 0.04;
      const botY = minH - 0.52;
      const padH = Math.max(0.58, padTop - botY);
      const g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = rotY;
      addBox(g, 4.4, padH, 1.38, shared.bluestone, 0, (padTop + botY) * 0.5, 0, false, true);
      for (const lx of [-0.74, 0.74]) {
        addSharedE(g, gBenchLeg, shared.steelDark, lx, padTop + 0.24, 0.02, true);
        const bp = addSharedE(g, gBenchBackPost, shared.steelDark, lx, padTop + 0.68, -0.22, false);
        bp.rotation.x = -0.18;
        addSharedE(g, gBenchArmFront, shared.steelDark, lx, padTop + 0.57, 0.20, false);
        addSharedE(g, gBenchArmTop, shared.steelDark, lx, padTop + 0.67, 0.0, false);
      }
      addSharedE(g, gBenchStretcher, shared.steelDark, 0, padTop + 0.16, -0.02, false);
      addSharedE(g, gBenchCenterRib, shared.steelDark, 0, padTop + 0.44, 0.02, false);
      for (let s = 0; s < 3; s++) {
        addSharedE(g, gBenchSlat, shared.warmWood, 0, padTop + 0.48, -0.12 + s * 0.145, true);
      }
      for (let b = 0; b < 2; b++) {
        const bSlat = addSharedE(g, gBenchSlat, shared.warmWood, 0, padTop + 0.69 + b * 0.16, -0.23 - b * 0.03, true);
        bSlat.rotation.x = Math.PI / 2 - 0.18;
      }
      for (const px of [-1.58, 1.58]) {
        addSharedE(g, gPlanterToe, shared.bluestone, px, padTop + 0.045, 0, false);
        addSharedE(g, gPlanterBody, shared.limestone, px, padTop + 0.34, 0, true);
        for (const s of [-1, 1]) {
          addSharedE(g, gPlanterPanelFB, shared.bluestone, px, padTop + 0.35, s * 0.415, false);
          addSharedE(g, gPlanterPanelLR, shared.bluestone, px + s * 0.415, padTop + 0.35, 0, false);
        }
        addSharedE(g, gPlanterRim, shared.bluestone, px, padTop + 0.65, 0, false);
        addSharedE(g, gPlanterSoil, engPlanterSoilMat, px, padTop + 0.67, 0, false);
        const leafC = addSharedE(g, gLeafMain, engSeasonalLeafMat, px, padTop + 0.86, 0, true);
        leafC.scale.set(1.05, 0.78, 1.05);
        addSharedE(g, gLeafSide, engSeasonalLeafMat, px - 0.22, padTop + 0.79, 0.18, false);
        addSharedE(g, gLeafSide, engSeasonalLeafMat, px + 0.22, padTop + 0.79, -0.16, false);
        addSharedE(g, gBloom, engSeasonalBloomMat, px - 0.16, padTop + 1.02, 0.14, false);
        addSharedE(g, gBloom, engSeasonalBloomMat, px + 0.18, padTop + 1.00, -0.12, false);
        addSharedE(g, gBloom, engSeasonalBloomMat, px, padTop + 1.08, -0.02, false);
      }
      r9Eng.add(g);
    };

    // 4 cardinal Sundial Plaza radial approaches + Duffield / Upson / Bowers Green junctions
    const engLandings = [
      [95.0, 373.5, 4.4, 2.0, Math.PI, 2],
      [95.0, 416.5, 4.4, 2.0, 0, 2],
      [116.5, 395.0, 4.4, 2.0, Math.PI / 2, 2],
      [73.5, 395.0, 4.4, 2.0, -Math.PI / 2, 2],
      [136.5, 394.0, 4.2, 2.0, -Math.PI / 2, 2],
      [152.0, 422.0, 4.2, 2.0, 0, 2],
      [304.0, 420.5, 4.0, 2.0, 0.431, 2],
    ];
    for (const [x, z, w, d, r, st] of engLandings) addEngStairLanding(x, z, w, d, r, st);

    addEngBronzePlaque(90.5, 372.5, Math.PI, 'ENGINEERING QUADRANGLE · SUNDIAL PLAZA');
    addEngBronzePlaque(135.5, 389.0, -Math.PI / 2, 'DUFFIELD HALL · NANOSCALE SCIENCE');
    addEngBronzePlaque(284.5, 366.0, 0, 'GATES HALL & BOWERS CIS');

    const engLanterns = [
      [81.0, 381.0], [109.0, 381.0], [81.0, 409.0], [109.0, 409.0],
      [135.5, 398.5], [135.5, 385.5],
      [284.0, 362.0], [294.0, 362.0],
      [312.5, 416.0], [326.5, 410.0],
    ];
    for (const [x, z] of engLanterns) addEngLantern(x, z, 0);

    const engBenches = [
      [80.0, 395.0, -Math.PI / 2],
      [110.0, 395.0, Math.PI / 2],
      [134.5, 404.0, -Math.PI / 2],
      [289.0, 368.5, 0],
      [319.5, 412.5, 0.431],
    ];
    for (const [x, z, r] of engBenches) addEngPlanterBench(x, z, r);

    group.add(r9Eng);
  }

  // Add region group to scene
  ctx.scene.add(group);

  // Register smooth procedural animations & continuous golden-hour/night emissive transitions
  const engWarmHaloBase = new THREE.Color(0xffb563);
  const engWarmHaloDusk = new THREE.Color(0xff8e2c);
  const engWarmSpriteBase = new THREE.Color(0xffd28a);
  const engWarmSpriteDusk = new THREE.Color(0xff9a34);

  ctx.animatables.push({
    update(t, dt, state) {
      const weather = (state && state.weather) || 'clear';
      const glow = computeContinuousGlow(state);
      const duskWarmth = computeDuskWarmth(state);
      const duskSeg = Math.min(1, glow / 0.62);
      const nightSeg = glow > 0.62 ? Math.min(1, (glow - 0.62) / 0.38) : 0;
      const windAmp =
        weather === 'storm' || weather === 'snow' || weather === 'rain' ? 0.26 : 0.1;

      // 1. Waving Cornell Engineering banners around the Sundial Plaza
      if (animatedRefs.banners) {
        for (const b of animatedRefs.banners) {
          b.pivot.rotation.x = Math.sin(t * 2.4 + b.phase) * windAmp;
          b.pivot.rotation.z = Math.cos(t * 1.7 + b.phase) * (windAmp * 0.45);
        }
      }

      // 2. Spinning rooftop HVAC fans on Upson/Phillips/Carpenter/Rhodes
      if (animatedRefs.hvacRotors) {
        for (let i = 0; i < animatedRefs.hvacRotors.length; i++) {
          animatedRefs.hvacRotors[i].rotation.y += (dt || 0.016) * (3.2 + i * 0.6);
        }
      }

      // 3. Rhodes Hall pulsing Carnelian-red rooftop beacon (bloom-calibrated)
      if (animatedRefs.rhodesBeaconMat) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 3.6);
        const dayVal = 0.15 + pulse * 0.25;
        const nightVal = 0.35 + pulse * 1.15;
        animatedRefs.rhodesBeaconMat.emissiveIntensity = dayVal + (nightVal - dayVal) * glow;
      }

      // 4. Sundial solar-arc orb & warm-gold gnomon time-of-day indicator track timeOfDay
      const tod = state && typeof state.timeOfDay === 'number' ? state.timeOfDay : 0.5;
      const arc = (tod * Math.PI * 2) % (Math.PI * 2);
      if (animatedRefs.sundialOrb) {
        animatedRefs.sundialOrb.position.set(
          Math.sin(arc) * 1.45,
          2.85 + Math.cos(arc) * 1.15,
          Math.cos(arc) * 0.9
        );
      }
      if (animatedRefs.sundialPointer) {
        animatedRefs.sundialPointer.rotation.y = -arc;
      }

      // 4b. Duffield Expansion Tower Crane gently slews in the Ithaca breeze
      if (animatedRefs.craneJib) {
        animatedRefs.craneJib.rotation.y = -0.55 + Math.sin(t * 0.14) * 0.45;
      }

      // 5. Continuous golden-hour/night emissive intensity for windows, signs, study tables & Fresnel halos
      const wetTarget = weather === 'rain' || weather === 'storm' ? 1 : 0;
      const blend = Math.min(1, (dt || 0.016) * 3.5);
      const seasonStr = state && state.season ? String(state.season).toLowerCase() : 'summer';
      const snowTarget = weather === 'winter' ? 0.92 : (seasonStr === 'winter' ? 0.62 : 0);
      engGlassUniforms.uNightGlow.value += (glow - engGlassUniforms.uNightGlow.value) * blend;
      engGlassUniforms.uRainWet.value += (wetTarget - engGlassUniforms.uRainWet.value) * blend;
      engGlassUniforms.uDuskWarmth.value += (duskWarmth - engGlassUniforms.uDuskWarmth.value) * blend;
      engStoneWeatherUniforms.uStoneWet.value += (wetTarget - engStoneWeatherUniforms.uStoneWet.value) * blend;
      engStoneWeatherUniforms.uStoneSnow.value += (snowTarget - engStoneWeatherUniforms.uStoneSnow.value) * blend;
      shared.warmHalo.color.copy(engWarmHaloBase).lerp(engWarmHaloDusk, duskWarmth * 0.65);
      shared.warmEntrySpriteMat.color.copy(engWarmSpriteBase).lerp(engWarmSpriteDusk, duskWarmth * 0.65);
      engLanternBulbMat.emissive.copy(eBulbBase).lerp(eBulbDusk, duskWarmth * 0.65);
      const targetLeaf = seasonStr === 'winter'
        ? eLeafWinter
        : (seasonStr === 'autumn' ? eLeafAutumn : (seasonStr === 'spring' ? eLeafSpring : eLeafSummer));
      const targetBloom = seasonStr === 'winter'
        ? eBloomWinter
        : (seasonStr === 'autumn' ? eBloomAutumn : (seasonStr === 'spring' ? eBloomSpring : eBloomSummer));
      engSeasonalLeafMat.color.lerp(targetLeaf, blend);
      engSeasonalBloomMat.color.lerp(targetBloom, blend);
      for (const item of nightEmissives) {
        const sunsetVal = item.sunset ?? (item.day + (item.night - item.day) * 0.62);
        const target = glow <= 0.62
          ? item.day + (sunsetVal - item.day) * duskSeg
          : sunsetVal + (item.night - sunsetVal) * nightSeg;
        item.mat.emissiveIntensity += (target - item.mat.emissiveIntensity) * blend;
        if (item.baseEmissive && item.duskEmissive) {
          item.mat.emissive.copy(item.baseEmissive).lerp(item.duskEmissive, duskWarmth * (item.duskWeight ?? 0.65));
        }
      }
      shared.warmHalo.opacity += (0.19 * glow - shared.warmHalo.opacity) * blend;
      shared.ivoryHalo.opacity += (0.18 * glow - shared.ivoryHalo.opacity) * blend;
      shared.coolHalo.opacity += (0.16 * glow - shared.coolHalo.opacity) * blend;
      const spriteTarget = glow <= 0.62 ? 0.18 * duskSeg : 0.18 + (0.30 - 0.18) * nightSeg;
      shared.warmEntrySpriteMat.opacity += (spriteTarget - shared.warmEntrySpriteMat.opacity) * blend;
      shared.coolAccentSpriteMat.opacity += (spriteTarget - shared.coolAccentSpriteMat.opacity) * blend;
    },
  });

  const anchors = {
    gatesHall: new THREE.Vector3(289.1, ctx.getHeight(289.1, 334.6) + 2, 334.6),
    duffieldHall: new THREE.Vector3(162.6, ctx.getHeight(162.6, 387.7) + 2, 387.7),
    engQuadSundial: new THREE.Vector3(95, ctx.getHeight(95, 395) + 1.5, 395),
    hoyField: new THREE.Vector3(318, ctx.getHeight(318, 388) + 1.5, 388),
    upsonHall: new THREE.Vector3(184, ctx.getHeight(184, 459) + 21, 459),
    rhodesHall: new THREE.Vector3(265, ctx.getHeight(265, 513) + 21, 513),
  };

  return { group, anchors };
}

// ============================================================================
// 6. DUFFIELD HALL EXPANSION CONSTRUCTION SITE (116 Hoy Rd, across from Gates)
//    Active 4-story structural steel frame, Phillips Hall plywood/scaffolding,
//    44m yellow tower crane, Hoy Rd closure barricades & green-scrim fencing.
// ============================================================================
function buildDuffieldExpansionConstruction(ctx, shared, nightEmissives, animatedRefs) {
  // Positioned right along closed Hoy Rd corridor between Phillips/Duffield (west) & Gates Hall (east)
  // South of Gates along Hoy Rd: clear of Phillips, Gates, the CIS Building and existing streetscape fixtures
  const x = 265.5;
  const z = 398.0;
  const y = ctx.getHeight(x, z);
  const gy = (lx, lz) => ctx.getHeight(x + lx, z + lz) - y;

  const g = new THREE.Group();
  g.name = 'DuffieldExpansionConstruction';
  g.position.set(x, y, z);

  const dirtMat = new THREE.MeshStandardMaterial({ color: 0x7a6a55, roughness: 0.96, metalness: 0.0 });
  const gravelMat = new THREE.MeshStandardMaterial({ color: 0x8d8980, roughness: 0.94, metalness: 0.02 });
  const steelOxideMat = new THREE.MeshStandardMaterial({ color: 0x7c3428, roughness: 0.55, metalness: 0.52 });
  const deckMetalMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.45, metalness: 0.6 });
  const plywoodMat = new THREE.MeshStandardMaterial({ color: 0xc9a876, roughness: 0.88, metalness: 0.0 });
  const craneYellowMat = new THREE.MeshStandardMaterial({ color: 0xe6a817, roughness: 0.42, metalness: 0.35 });
  const safetyOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf25c19, roughness: 0.55, metalness: 0.08 });
  const scrimGreenMat = new THREE.MeshStandardMaterial({ color: 0x1e4d34, roughness: 0.9, metalness: 0.0, side: THREE.DoubleSide });
  const trailerWhiteMat = new THREE.MeshStandardMaterial({ color: 0xe8eaec, roughness: 0.72, metalness: 0.08 });
  const beaconRedMat = new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: new THREE.Color(0xff1a1a),
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });
  nightEmissives.push({ mat: beaconRedMat, day: 0.35, night: 1.48 });

  // 1. Excavated gravel & dirt construction staging pad spanning closed Hoy Rd across from Gates Hall
  addBox(g, 24, 5.6, 58, dirtMat, 0, -2.65, 0, false, true);
  addBox(g, 20, 0.25, 52, gravelMat, 0, 0.2, 0, false, true);
  // Soldier-pile & timber-lagging shoring wall where the pad drops toward Hoy Rd (west face)
  addBox(g, 0.25, 3.4, 57.6, plywoodMat, -12.1, -1.55, 0, false, true);
  for (let pz = -27; pz <= 27; pz += 3) {
    addBox(g, 0.32, 3.8, 0.32, shared.steelDark, -12.35, -1.6, pz, false, false);
  }

  // 2. New 4-story Duffield Hall Expansion structural steel frame (red-oxide I-beams + corrugated floor decking)
  const frameX = -3.0;
  const frameZ = 2.0;
  const colXs = [-6, 0, 6];
  const colZs = [-14, -7, 0, 7, 14];
  const floorHeights = [0.3, 4.3, 8.3, 12.3, 16.3];

  // Vertical steel H-columns
  for (const cx of colXs) {
    for (const cz of colZs) {
      addBox(g, 0.48, 16.4, 0.48, steelOxideMat, frameX + cx, 8.4, frameZ + cz, true, true);
    }
  }
  // Horizontal steel girders & corrugated metal floor decks on levels 1-3 (level 4 open steel skeleton!)
  for (let f = 1; f < floorHeights.length; f++) {
    const fy = floorHeights[f];
    for (const cz of colZs) {
      addBox(g, 12.6, 0.45, 0.36, steelOxideMat, frameX, fy, frameZ + cz, true, false);
    }
    for (const cx of colXs) {
      addBox(g, 0.36, 0.45, 28.6, steelOxideMat, frameX + cx, fy, frameZ, true, false);
    }
    if (f <= 3) {
      addBox(g, 11.8, 0.22, 27.6, deckMetalMat, frameX, fy + 0.25, frameZ, true, true);
      addBox(g, 12.4, 1.05, 0.12, safetyOrangeMat, frameX, fy + 0.85, frameZ - 14.1, false, false);
      addBox(g, 12.4, 1.05, 0.12, safetyOrangeMat, frameX, fy + 0.85, frameZ + 14.1, false, false);
      addBox(g, 0.12, 1.05, 28.4, safetyOrangeMat, frameX + 6.1, fy + 0.85, frameZ, false, false);
    }
  }
  // Diagonal structural cross-bracing bays on east facade facing Gates Hall
  for (const bz of [-10.5, 3.5]) {
    const brace = addBox(g, 0.26, 8.2, 0.26, steelOxideMat, frameX + 6.0, 6.3, frameZ + bz, false, false);
    brace.rotation.x = 0.68;
  }

  // 3. Plywood enclosure panels & exterior scaffolding on Phillips Hall renovation side (west edge)
  addBox(g, 0.45, 13.0, 30.0, plywoodMat, frameX - 6.8, 6.8, frameZ, true, true);
  for (let sz = -14; sz <= 14; sz += 7) {
    addBox(g, 0.16, 14.2, 0.16, shared.steelDark, frameX - 8.2, 7.2, frameZ + sz, false, false);
    addBox(g, 1.4, 0.14, 0.14, shared.steelDark, frameX - 7.5, 4.2, frameZ + sz, false, false);
    addBox(g, 1.4, 0.14, 0.14, shared.steelDark, frameX - 7.5, 8.4, frameZ + sz, false, false);
    addBox(g, 1.4, 0.14, 0.14, shared.steelDark, frameX - 7.5, 12.6, frameZ + sz, false, false);
  }
  for (const sy of [4.3, 8.5, 12.7]) {
    addBox(g, 1.3, 0.12, 29.0, plywoodMat, frameX - 7.5, sy, frameZ, false, false);
  }

  // 4. Tall 44m Yellow Lattice Tower Crane overlooking Gates Hall & Duffield
  const craneBaseX = 6.5;
  const craneBaseZ = -11.0;
  addBox(g, 4.8, 1.4, 4.8, shared.concreteDark, craneBaseX, 0.7, craneBaseZ, true, true);
  const mastH = 42.0;
  for (const [mx, mz] of [[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]]) {
    addBox(g, 0.24, mastH, 0.24, craneYellowMat, craneBaseX + mx, mastH / 2 + 1.0, craneBaseZ + mz, true, false);
  }
  for (let my = 3.5; my <= mastH; my += 3.5) {
    addBox(g, 2.0, 0.18, 0.18, craneYellowMat, craneBaseX, my, craneBaseZ - 0.95, false, false);
    addBox(g, 2.0, 0.18, 0.18, craneYellowMat, craneBaseX, my, craneBaseZ + 0.95, false, false);
    addBox(g, 0.18, 0.18, 2.0, craneYellowMat, craneBaseX - 0.95, my, craneBaseZ, false, false);
    addBox(g, 0.18, 0.18, 2.0, craneYellowMat, craneBaseX + 0.95, my, craneBaseZ, false, false);
  }

  // Rotating top jib assembly
  const jibPivot = new THREE.Group();
  jibPivot.position.set(craneBaseX, mastH + 1.2, craneBaseZ);
  jibPivot.userData.dynamic = true;
  addBox(jibPivot, 2.2, 2.6, 2.0, trailerWhiteMat, 1.6, 0.2, 1.2, true, false);
  addBox(jibPivot, 1.8, 1.4, 1.8, shared.glassCool, 1.9, 0.4, 1.35, false, false);
  addBox(jibPivot, 0.35, 6.2, 0.35, craneYellowMat, 0, 3.4, 0, false, false);
  addBox(jibPivot, 0.6, 0.6, 0.6, beaconRedMat, 0, 6.8, 0, false, false);
  addBox(jibPivot, 34.0, 1.2, 1.4, craneYellowMat, 15.0, 1.2, 0, true, false);
  addBox(jibPivot, 13.0, 1.1, 1.4, craneYellowMat, -6.5, 1.2, 0, true, false);
  addBox(jibPivot, 3.8, 2.4, 2.0, shared.concreteDark, -11.2, 1.0, 0, true, false);
  addBox(jibPivot, 0.12, 16.5, 0.12, shared.jetBlack, 21.0, -7.2, 0, false, false);
  addBox(jibPivot, 1.0, 1.2, 0.6, craneYellowMat, 21.0, -15.6, 0, false, false);
  g.add(jibPivot);
  animatedRefs.craneJib = jibPivot;

  // 5. Perimeter chain-link construction fence with dark-green privacy scrim + posts
  const fenceH = 2.5;
  addBox(g, 0.15, fenceH, 56.0, scrimGreenMat, 11.2, fenceH / 2 + 0.1, 0, false, true);
  addBox(g, 22.0, fenceH, 0.15, scrimGreenMat, 0.2, fenceH / 2 + 0.1, -28.0, false, true);
  addBox(g, 22.0, fenceH, 0.15, scrimGreenMat, 0.2, fenceH / 2 + 0.1, 28.0, false, true);
  for (let fz = -28; fz <= 28; fz += 5.6) {
    addBox(g, 0.12, fenceH + 0.25, 0.12, shared.steelDark, 11.2, fenceH / 2 + 0.15, fz, false, false);
  }

  // 6. Cornell Facilities Project Banner & "HOY RD CLOSED" Barricades
  const projSignMat = createSignMaterial(ctx, 'DUFFIELD EXPANSION', '#B31B1B', '#FFFFFF', 640, 128, 0.2);
  const projBaseY = gy(11.5, -14.0);
  const projTopY = projBaseY + 2.4;
  const projSign = addBox(g, 0.25, 2.2, 9.6, shared.jetBlack, 11.5, projTopY, -14.0, false, false);
  const projFace = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 1.85), projSignMat);
  projFace.position.set(0.15, 0, 0);
  projFace.rotation.y = Math.PI / 2;
  projSign.add(projFace);
  // Three grounded steel posts sunk 0.5m into local terrain supporting the project banner
  for (const pz of [-17.8, -14.0, -10.2]) {
    const pBot = gy(11.5, pz) - 0.5;
    const pTop = projTopY + 0.9;
    const pH = Math.max(1.2, pTop - pBot);
    addBox(g, 0.14, pH, 0.14, shared.steelDark, 11.5, pBot + pH * 0.5, pz, true, true);
  }

  const closedSignMat = createSignMaterial(ctx, 'HOY RD CLOSED', '#f25c19', '#111111', 512, 112, 0.2);
  const closedBaseY = gy(4.5, -29.8);
  const closedBoard = addBox(g, 5.2, 1.4, 0.25, shared.jetBlack, 4.5, closedBaseY + 1.55, -29.8, false, false);
  const closedFace = new THREE.Mesh(new THREE.PlaneGeometry(4.9, 1.15), closedSignMat);
  closedFace.position.set(0, 0, -0.15);
  closedFace.rotation.y = Math.PI;
  closedBoard.add(closedFace);
  for (const px of [2.3, 6.7]) {
    const pBot = gy(px, -29.8) - 0.5;
    const pTop = closedBaseY + 2.1;
    const pH = Math.max(1.0, pTop - pBot);
    addBox(g, 0.12, pH, 0.12, shared.steelDark, px, pBot + pH * 0.5, -29.8, true, true);
  }

  // Concrete Jersey barriers & orange safety cones along Campus Rd / Hoy Rd edge (slope-seated, no 0.2 clamp)
  for (let bx = -8; bx <= 10; bx += 4.2) {
    const yL = gy(bx - 1.8, -29.4);
    const yR = gy(bx + 1.8, -29.4);
    const yMid = (yL + yR) * 0.5;
    const bar = addBox(g, 3.6, 1.15, 0.65, shared.concreteDark, bx, yMid + 0.56, -29.4, false, true);
    bar.rotation.z = Math.atan2(yR - yL, 3.6);
  }
  // Jersey barriers physically closing the Hoy Rd travel lanes at the north end of the site
  for (const bx of [-16.5, -12.9]) {
    const yL = gy(bx - 1.7, -31.0);
    const yR = gy(bx + 1.7, -31.0);
    const yMid = (yL + yR) * 0.5;
    const tilt = Math.atan2(yR - yL, 3.4);
    const bar = addBox(g, 3.4, 1.15, 0.65, shared.concreteDark, bx, yMid + 0.56, -31.0, false, true);
    bar.rotation.z = tilt;
    const stripe = addBox(g, 3.4, 0.2, 0.67, safetyOrangeMat, bx, yMid + 1.04, -31.0, false, false);
    stripe.rotation.z = tilt;
  }
  const coneGeo = new THREE.ConeGeometry(0.24, 0.78, 8);
  for (let cz = -26; cz <= 26; cz += 6.5) {
    const cone = new THREE.Mesh(coneGeo, safetyOrangeMat);
    cone.position.set(12.4, gy(12.4, cz) + 0.39, cz);
    g.add(cone);
  }

  // 7. Jobsite construction trailer, yellow excavator & stacked steel I-beams
  addBox(g, 3.4, 3.0, 10.5, trailerWhiteMat, 7.6, 1.8, 16.5, true, true);
  addBox(g, 3.5, 0.35, 10.6, shared.carnelian, 7.6, 3.1, 16.5, false, false);

  // Yellow tracked excavator parked by the north entry
  addBox(g, 2.6, 0.75, 4.0, shared.jetBlack, 5.8, 0.55, -21.0, true, true);
  addBox(g, 2.3, 1.7, 3.0, craneYellowMat, 5.8, 1.75, -21.0, true, true);
  addBox(g, 1.0, 1.4, 1.4, shared.glassCool, 6.5, 2.2, -20.2, false, false);
  const boom1 = addBox(g, 0.42, 4.4, 0.52, craneYellowMat, 5.2, 3.5, -23.0, true, false);
  boom1.rotation.x = -0.65;
  const boom2 = addBox(g, 0.36, 3.4, 0.42, craneYellowMat, 5.2, 2.9, -25.4, true, false);
  boom2.rotation.x = 0.55;

  // Stacked steel I-beams & lumber bundles
  for (let i = 0; i < 4; i++) {
    addBox(g, 0.35, 0.35, 8.5, steelOxideMat, 5.2 + i * 0.55, 0.45, 2.0, false, true);
  }
  addBox(g, 2.2, 1.1, 4.8, plywoodMat, 7.2, 0.75, 7.0, false, true);

  return g;
}

// ============================================================================
// 7. ANN S. BOWERS CIS BUILDING (127 Hoy Rd, Leers Weinzapfel Associates 2025)
//    Angled "L" timber/glass & wave-patterned folded light-metal fin building
//    south-east of Gates Hall, framing Bowers CIS Green.
// ============================================================================
function buildBowersCISBuilding(ctx, shared, nightEmissives) {
  const g = new THREE.Group();
  g.name = 'BowersCISBuilding';

  // Exact OSM polygon vertices of Computing and Information Science Building
  const poly = [
    [344.1, 359.6],
    [366.4, 358.9],
    [368.3, 418.6],
    [310.1, 445.5],
    [299.3, 450.5],
    [289.6, 429.5],
    [301.9, 423.9],
    [345.5, 403.8],
  ];
  let maxH = -Infinity;
  for (const [px, pz] of poly) {
    maxH = Math.max(maxH, ctx.getHeight(px, pz));
  }
  const wallH = 4 * 3.65; // Matches campusBuilder stories=4 (14.6m)
  const eaveY = maxH + wallH;

  const bowersMetalMaps = makeEngBrushedMetalMaps(128, 128, 2, 3);
  const bowersWoodMaps = makeEngWoodMaps(128, 128, 2, 2);
  const champagneFinMat = new THREE.MeshStandardMaterial({
    color: 0xdfd5c3,
    bumpMap: bowersMetalMaps.bumpMap,
    bumpScale: 0.016,
    roughnessMap: bowersMetalMaps.roughnessMap,
    roughness: 0.32,
    metalness: 0.76,
    envMapIntensity: 1.35,
  });
  const cedarTimberMat = new THREE.MeshStandardMaterial({
    color: 0xb57640,
    bumpMap: bowersWoodMaps.bumpMap,
    bumpScale: 0.036,
    roughnessMap: bowersWoodMaps.roughnessMap,
    roughness: 0.74,
    metalness: 0.04,
  });
  const warmLobbyGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b8,
    emissive: new THREE.Color(PALETTE.warmGlow),
    emissiveIntensity: 0.32,
    roughness: 0.25,
    metalness: 0.08,
  });
  nightEmissives.push({
    mat: warmLobbyGlowMat,
    day: 0.12,
    night: 0.98,
    baseEmissive: new THREE.Color(PALETTE.warmGlow),
    duskEmissive: new THREE.Color(0xff8218),
  });
  const bowersCoveMat = new THREE.MeshStandardMaterial({
    color: 0xffe4be,
    emissive: 0xffc67a,
    emissiveIntensity: 0.05,
    roughness: 0.36,
    metalness: 0.06,
    userData: { keepPBR: true, noBake: true },
  });
  nightEmissives.push({
    mat: bowersCoveMat,
    day: 0.04,
    sunset: 0.56,
    night: 0.92,
    baseEmissive: new THREE.Color(0xffc67a),
    duskEmissive: new THREE.Color(0xff8620),
  });

  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x2f6835, roughness: 0.85 });
  const shrubGeo = new THREE.DodecahedronGeometry(0.68, 0);

  // Helper: decorate an exterior facade edge (x0,z0)->(x1,z1) with LWA wave-patterned folded metal fins,
  // crisp dark-steel spandrel/mullion lines, and optional warm timber ground-floor ramble soffit.
  const decorateBowersEdge = (x0, z0, x1, z1, opts = {}) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 2) return;
    // Outward normal for clockwise OSM polygon in (x, z) is (dz/len, -dx/len)
    const nx = dz / len;
    const nz = -dx / len;
    const rotY = Math.atan2(nx, nz); // Local +Z points along outward normal (nx, nz)
    const mx = (x0 + x1) * 0.5;
    const mz = (z0 + z1) * 0.5;

    const eg = new THREE.Group();
    eg.position.set(mx, 0, mz);
    eg.rotation.y = rotY;

    // Crisp horizontal dark-steel floor spandrel bands & upper parapet coping (offset 0.22m outside OSM wall)
    for (const fy of [maxH + 3.65, maxH + 7.3, maxH + 10.95]) {
      addBox(eg, len - 0.4, 0.22, 0.18, shared.steelDark, 0, fy, 0.22, false, false);
    }
    addBox(eg, len + 0.3, 0.38, 0.44, champagneFinMat, 0, eaveY + 0.12, 0.24, true, false);

    // Signature Leers Weinzapfel wave-patterned sculptural folded light-metal fins on floors 2-4
    // with instanced angled top/bottom folded champagne-metal return brackets
    const finSpacing = opts.finSpacing || 3.1;
    const finCount = Math.max(2, Math.floor((len - 1.6) / finSpacing));
    const finH = wallH - 3.95; // Floors 2-4
    const finCy = maxH + 3.85 + finH / 2;
    const bracketInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.18, 0.22, 0.72),
      champagneFinMat,
      (finCount + 1) * 2
    );
    const fullBayMullionInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.14, wallH - 0.4, 0.16),
      shared.steelDark,
      finCount + 1
    );
    const bDummy = new THREE.Object3D();
    let brIdx = 0;
    for (let i = 0; i <= finCount; i++) {
      const lx = -len / 2 + 0.9 + (i / finCount) * (len - 1.8);
      const wave = Math.sin(i * 0.72 + (opts.phase || 0));
      const finDepth = 0.46 + 0.16 * Math.abs(wave);
      const fin = addBox(eg, 0.15, finH, finDepth, champagneFinMat, lx, finCy, 0.36 + finDepth * 0.35, true, false);
      fin.rotation.y = wave * 0.26;
      // Angled top & bottom folded champagne-metal return brackets anchoring each sunshade fin
      for (const endSign of [-1, 1]) {
        bDummy.position.set(lx, finCy + endSign * (finH / 2 - 0.08), 0.34 + finDepth * 0.25);
        bDummy.rotation.set(endSign * 0.28, wave * 0.26, 0);
        bDummy.scale.set(1, 1, 1);
        bDummy.updateMatrix();
        bracketInst.setMatrixAt(brIdx++, bDummy.matrix);
      }
      // Crisp dark-steel vertical curtain-wall mullion behind every wave-fin bay
      bDummy.position.set(lx, maxH + wallH / 2, 0.18);
      bDummy.rotation.set(0, 0, 0);
      bDummy.scale.set(1, 1, 1);
      bDummy.updateMatrix();
      fullBayMullionInst.setMatrixAt(i, bDummy.matrix);
    }
    bracketInst.instanceMatrix.needsUpdate = true;
    fullBayMullionInst.instanceMatrix.needsUpdate = true;
    eg.add(bracketInst);
    eg.add(fullBayMullionInst);

    // Continuous upper/lower anodized transom drip-cap rails tying spider-glass rosettes to timber soffit & base
    addBox(eg, len - 0.4, 0.11, 0.24, shared.steelDark, 0, maxH + 3.55, 0.22, false, false);
    addBox(eg, len - 0.4, 0.11, 0.24, shared.steelDark, 0, maxH + 0.18, 0.22, false, false);

    // Secondary horizontal dark-steel atrium transom mullions & stainless spider-glass point-fixing rosettes
    const transomYs = [maxH + 1.25, maxH + 2.45];
    const transomInst = new THREE.InstancedMesh(new THREE.BoxGeometry(len - 0.6, 0.08, 0.08), shared.steelDark, transomYs.length);
    for (let ti = 0; ti < transomYs.length; ti++) {
      bDummy.position.set(0, transomYs[ti], 0.19);
      bDummy.rotation.set(0, 0, 0);
      bDummy.scale.set(1, 1, 1);
      bDummy.updateMatrix();
      transomInst.setMatrixAt(ti, bDummy.matrix);
    }
    transomInst.instanceMatrix.needsUpdate = true;
    eg.add(transomInst);
    const mullionIndices = [];
    for (let i = 0; i <= finCount; i += 2) mullionIndices.push(i);
    const spiderRosettes = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.07, 8),
      shared.silverPanel,
      mullionIndices.length * transomYs.length
    );
    let srIdx = 0;
    for (const mi of mullionIndices) {
      const lx = -len / 2 + 0.9 + (mi / finCount) * (len - 1.8);
      for (const ty of transomYs) {
        bDummy.position.set(lx, ty, 0.23);
        bDummy.rotation.set(Math.PI / 2, 0, 0);
        bDummy.scale.set(1, 1, 1);
        bDummy.updateMatrix();
        spiderRosettes.setMatrixAt(srIdx++, bDummy.matrix);
      }
    }
    spiderRosettes.instanceMatrix.needsUpdate = true;
    eg.add(spiderRosettes);

    // Warm instanced cedar-slat ground-floor student "ramble" soffit, exposed glulam cross-beams & dusk LED cove
    if (opts.timberBase) {
      addBox(eg, len - 0.4, 0.16, 1.18, champagneFinMat, 0, maxH + 3.78, 0.62, true, false);
      const slatCount = Math.max(8, Math.floor((len - 1.0) / 0.52));
      const edgeSlats = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.16, 0.09, 1.04),
        cedarTimberMat,
        slatCount
      );
      for (let s = 0; s < slatCount; s++) {
        const sx = -len / 2 + 0.6 + (s / (slatCount - 1)) * (len - 1.2);
        bDummy.position.set(sx, maxH + 3.63, 0.6);
        bDummy.rotation.set(0, 0, 0);
        bDummy.scale.set(1, 1, 1);
        bDummy.updateMatrix();
        edgeSlats.setMatrixAt(s, bDummy.matrix);
      }
      edgeSlats.instanceMatrix.needsUpdate = true;
      eg.add(edgeSlats);

      const glulamCount = Math.max(3, Math.floor((len - 1.2) / 3.2) + 1);
      const edgeGlulam = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.24, 0.24, 1.12),
        shared.warmWood,
        glulamCount
      );
      edgeGlulam.castShadow = true;
      const glulamKnifePlates = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.06, 0.30, 0.26),
        shared.steelDark,
        glulamCount * 2
      );
      const glulamBoltPins = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.30, 8),
        shared.silverPanel,
        glulamCount * 2
      );
      let kpIdx = 0;
      for (let k = 0; k < glulamCount; k++) {
        const gx = -len / 2 + 0.8 + (k / (glulamCount - 1)) * (len - 1.6);
        bDummy.position.set(gx, maxH + 3.48, 0.58);
        bDummy.rotation.set(0, 0, 0);
        bDummy.scale.set(1, 1, 1);
        bDummy.updateMatrix();
        edgeGlulam.setMatrixAt(k, bDummy.matrix);
        for (const [kz, bz] of [[0.14, 0.20], [1.06, 1.00]]) {
          bDummy.position.set(gx, maxH + 3.48, kz);
          bDummy.rotation.set(0, 0, 0);
          bDummy.updateMatrix();
          glulamKnifePlates.setMatrixAt(kpIdx, bDummy.matrix);
          bDummy.position.set(gx, maxH + 3.48, bz);
          bDummy.rotation.set(0, 0, Math.PI / 2);
          bDummy.updateMatrix();
          glulamBoltPins.setMatrixAt(kpIdx++, bDummy.matrix);
        }
      }
      edgeGlulam.instanceMatrix.needsUpdate = true;
      glulamKnifePlates.instanceMatrix.needsUpdate = true;
      glulamBoltPins.instanceMatrix.needsUpdate = true;
      eg.add(edgeGlulam, glulamKnifePlates, glulamBoltPins);

      // Recessed warm linear dusk LED cove strips along ground-floor student ramble (OSM polygon edges)
      addBox(eg, len - 1.4, 0.07, 0.16, bowersCoveMat, 0, maxH + 3.55, 0.36, false, false);
      addBox(eg, len - 1.6, 0.05, 0.10, bowersCoveMat, 0, maxH + 3.56, 0.88, false, false);
    }

    // Cantilevered upper-story warm cedar-slat soffit overhang & exposed glulam beams wrapping L-courtyard
    if (opts.upperTimberOverhang) {
      const ovDepth = 2.6;
      const ovY = eaveY - 0.18;
      addBox(eg, len + 0.4, 0.24, ovDepth, champagneFinMat, 0, ovY + 0.26, ovDepth / 2 + 0.12, true, true);
      const uSlatCount = Math.max(12, Math.floor((len - 0.8) / 0.5));
      const uSlats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.09, ovDepth - 0.26), cedarTimberMat, uSlatCount);
      for (let s = 0; s < uSlatCount; s++) {
        const sx = -len / 2 + 0.5 + (s / (uSlatCount - 1)) * (len - 1.0);
        bDummy.position.set(sx, ovY + 0.08, ovDepth / 2 + 0.12);
        bDummy.rotation.set(0, 0, 0);
        bDummy.scale.set(1, 1, 1);
        bDummy.updateMatrix();
        uSlats.setMatrixAt(s, bDummy.matrix);
      }
      uSlats.instanceMatrix.needsUpdate = true;
      eg.add(uSlats);

      const uBeamCount = Math.max(4, Math.floor((len - 1.2) / 3.4) + 1);
      const uBeams = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.26, ovDepth - 0.2), shared.warmWood, uBeamCount);
      uBeams.castShadow = true;
      for (let k = 0; k < uBeamCount; k++) {
        const gx = -len / 2 + 0.8 + (k / (uBeamCount - 1)) * (len - 1.6);
        bDummy.position.set(gx, ovY - 0.08, ovDepth / 2 + 0.1);
        bDummy.rotation.set(0, 0, 0);
        bDummy.scale.set(1, 1, 1);
        bDummy.updateMatrix();
        uBeams.setMatrixAt(k, bDummy.matrix);
      }
      uBeams.instanceMatrix.needsUpdate = true;
      eg.add(uBeams);
      addBox(eg, len - 1.2, 0.07, 0.18, warmLobbyGlowMat, 0, ovY + 0.02, 0.55, false, false);
    }

    g.add(eg);
  };

  // Apply LWA fins & mullions to all 5 main exterior elevations
  decorateBowersEdge(366.4, 358.9, 368.3, 418.6, { finSpacing: 3.3, phase: 0.4 });                    // East facade
  decorateBowersEdge(368.3, 418.6, 299.3, 450.5, { finSpacing: 3.1, phase: 1.2, timberBase: true });  // SE facade
  decorateBowersEdge(299.3, 450.5, 289.6, 429.5, { finSpacing: 2.8, phase: 2.0, timberBase: true });  // SW Hoy Rd main prow
  decorateBowersEdge(289.6, 429.5, 345.5, 403.8, { finSpacing: 3.0, phase: 0.8, timberBase: true, upperTimberOverhang: true });  // NW courtyard south wing
  decorateBowersEdge(345.5, 403.8, 344.1, 359.6, { finSpacing: 3.2, phase: 1.7, timberBase: true, upperTimberOverhang: true });  // West courtyard east wing

  // Timber-louvered rooftop clerestory monitor atop Bowers CIS East Wing (seated flush at roof deck eaveY + 0.76)
  const clere = new THREE.Group();
  clere.position.set(355.8, eaveY + 0.76, 386.5);
  clere.rotation.y = -0.032;
  const clW = 11.4;
  const clH = 2.6;
  const clD = 26.0;
  addBox(clere, clW, clH, clD, shared.glassAtrium, 0, clH / 2, 0, true, false);
  addBox(clere, clW - 1.2, clH - 0.6, clD - 1.2, warmLobbyGlowMat, 0, clH / 2, 0, false, false);
  addBox(clere, clW + 1.2, 0.36, clD + 1.2, champagneFinMat, 0, clH + 0.18, 0, true, true);
  // Instanced warm cedar vertical louvers wrapping East & West clerestory faces
  const clLouverPerSide = 22;
  const clLouvers = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, clH - 0.1, 0.34), cedarTimberMat, clLouverPerSide * 2);
  const clDummy = new THREE.Object3D();
  let clIdx = 0;
  for (const sx of [-clW / 2 - 0.16, clW / 2 + 0.16]) {
    for (let i = 0; i < clLouverPerSide; i++) {
      const lz = -clD / 2 + 0.6 + (i / (clLouverPerSide - 1)) * (clD - 1.2);
      clDummy.position.set(sx, clH / 2, lz);
      clDummy.rotation.set(0, 0.25, 0);
      clDummy.scale.set(1, 1, 1);
      clDummy.updateMatrix();
      clLouvers.setMatrixAt(clIdx++, clDummy.matrix);
    }
  }
  clLouvers.instanceMatrix.needsUpdate = true;
  clere.add(clLouvers);
  g.add(clere);

  // Terrain-grounded tiered limestone & warm-cedar amphitheater seating steps along Bowers NW ramble facing Bowers Green
  const nwDx = 345.5 - 289.6;
  const nwDz = 403.8 - 429.5;
  const nwLen = Math.hypot(nwDx, nwDz);
  const nwUx = nwDx / nwLen;
  const nwUz = nwDz / nwLen;
  const nwNx = nwDz / nwLen;
  const nwNz = -nwDx / nwLen;
  const nwRotY = Math.atan2(nwNx, nwNz);
  const ampMidX = 289.6 + nwDx * 0.46 + nwNx * 3.8;
  const ampMidZ = 429.5 + nwDz * 0.46 + nwNz * 3.8;
  const ampBaseY = ctx.getHeight(ampMidX, ampMidZ);
  const ampGrp = new THREE.Group();
  ampGrp.position.set(ampMidX, ampBaseY, ampMidZ);
  ampGrp.rotation.y = nwRotY;
  const ampCos = Math.cos(nwRotY);
  const ampSin = Math.sin(nwRotY);
  const ampGy = (lx, lz) => ctx.getHeight(ampMidX + lx * ampCos + lz * ampSin, ampMidZ - lx * ampSin + lz * ampCos) - ampBaseY;

  for (let tier = 0; tier < 4; tier++) {
    const tz = -1.35 + tier * 0.92;
    const tierTopOffset = 0.46 * (4 - tier);
    for (let seg = -1; seg <= 1; seg++) {
      const lx = seg * 5.8;
      const gH = Math.min(ampGy(lx - 2.8, tz), ampGy(lx + 2.8, tz), ampGy(lx, tz + 0.45));
      const topY = Math.max(ampGy(lx, tz) + 0.32, tierTopOffset * 0.65);
      const botY = gH - 0.85;
      const h = Math.max(0.65, topY - botY);
      addBox(ampGrp, 5.76, h, 0.9, shared.limestone, lx, botY + h / 2, tz, true, true);
      addBox(ampGrp, 5.64, 0.09, 0.72, cedarTimberMat, lx, topY + 0.045, tz - 0.04, true, true);
      // Recessed dusk-responsive step-edge glow strip under each cedar bench lip (0 PointLights)
      addBox(ampGrp, 5.4, 0.045, 0.06, warmLobbyGlowMat, lx, topY - 0.02, tz + 0.43, false, false);
    }
  }
  g.add(ampGrp);

  // Cantilevered West/SW Main Entry Overlook Terrace & Warm Timber-Slat Canopy facing Hoy Rd
  const entX = 294.45;
  const entZ = 440.0;
  const entNx = -0.908;
  const entNz = 0.419;
  const entRotY = Math.atan2(entNx, entNz);
  const entBaseY = ctx.getHeight(entX + entNx * 2.2, entZ + entNz * 2.2);
  const entCos = Math.cos(entRotY);
  const entSin = Math.sin(entRotY);
  const eGy = (lx, lz) => ctx.getHeight(entX + lx * entCos + lz * entSin, entZ - lx * entSin + lz * entCos) - entBaseY;

  const entry = new THREE.Group();
  entry.position.set(entX, entBaseY, entZ);
  entry.rotation.y = entRotY;

  // Double-height glazed vestibule & warm glowing café/ramble interior backing
  const canopyY = Math.max(4.4, maxH - entBaseY + 4.05);
  addBox(entry, 9.6, canopyY - 0.1, 0.9, shared.steelDark, 0, (canopyY - 0.1) / 2, 0.45, true, false);
  addBox(entry, 8.6, canopyY - 0.5, 0.14, shared.glassAtrium, 0, (canopyY - 0.5) / 2 + 0.15, 0.94, false, false);
  addBox(entry, 7.8, 2.2, 0.16, warmLobbyGlowMat, 0, 2.0, 0.72, false, false);
  for (const mx of [-2.8, 0, 2.8]) {
    addBox(entry, 0.16, canopyY - 0.3, 0.2, shared.steelDark, mx, (canopyY - 0.3) / 2 + 0.1, 0.96, false, false);
  }

  // Deep cantilevered cedar-slat soffit canopy + exposed glulam beams + champagne-metal fascia + dusk LED coves
  addBox(entry, 14.6, 0.26, 4.55, champagneFinMat, 0, canopyY + 0.22, 2.3, true, true);
  const entryDummy = new THREE.Object3D();
  const entrySlatCount = 36;
  const entrySlats = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.16, 0.09, 4.2),
    cedarTimberMat,
    entrySlatCount
  );
  for (let i = 0; i < entrySlatCount; i++) {
    const sx = -6.85 + (i / (entrySlatCount - 1)) * 13.7;
    entryDummy.position.set(sx, canopyY + 0.02, 2.3);
    entryDummy.rotation.set(0, 0, 0);
    entryDummy.scale.set(1, 1, 1);
    entryDummy.updateMatrix();
    entrySlats.setMatrixAt(i, entryDummy.matrix);
  }
  entrySlats.instanceMatrix.needsUpdate = true;
  entry.add(entrySlats);

  const entryGlulamCount = 7;
  const entryGlulam = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.24, 0.24, 4.25),
    shared.warmWood,
    entryGlulamCount
  );
  entryGlulam.castShadow = true;
  for (let i = 0; i < entryGlulamCount; i++) {
    const gx = -6.2 + (i / (entryGlulamCount - 1)) * 12.4;
    entryDummy.position.set(gx, canopyY - 0.12, 2.3);
    entryDummy.rotation.set(0, 0, 0);
    entryDummy.scale.set(1, 1, 1);
    entryDummy.updateMatrix();
    entryGlulam.setMatrixAt(i, entryDummy.matrix);
  }
  entryGlulam.instanceMatrix.needsUpdate = true;
  entry.add(entryGlulam);
  // Two recessed warm linear dusk LED cove strips along entry canopy underside + cool accent sprites
  for (const cz of [1.2, 3.35]) {
    addBox(entry, 13.2, 0.07, 0.18, bowersCoveMat, 0, canopyY - 0.03, cz, false, false);
  }
  for (const sx of [-4.5, 0, 4.5]) {
    const bowersEntrySprite = new THREE.Sprite(shared.coolAccentSpriteMat);
    bowersEntrySprite.position.set(sx, canopyY - 0.18, 2.3);
    bowersEntrySprite.scale.set(2.8, 2.8, 1);
    entry.add(bowersEntrySprite);
  }
  // Two slender brushed-steel support columns grounded cleanly into the terrace
  for (const cx of [-6.2, 6.2]) {
    const colBot = Math.min(eGy(cx, 3.9) - 0.3, -0.3);
    const colH = canopyY - colBot;
    addBox(entry, 0.28, colH, 0.28, champagneFinMat, cx, colBot + colH / 2, 3.9, true, false);
  }

  // Grounded granite overlook terrace + 3 wide limestone steps + terrain-grounded brushed-steel handrails
  const terrBot = Math.min(eGy(-7.4, 4.4), eGy(7.4, 4.4), eGy(0, 0.5)) - 0.8;
  const terrTop = 0.28;
  const terrH = Math.max(1.2, terrTop - terrBot);
  addBox(entry, 15.2, terrH, 4.6, shared.bluestone, 0, terrBot + terrH / 2, 2.3, false, true);
  for (let s = 0; s < 3; s++) {
    const sz = 4.82 + s * 0.52;
    const stTop = terrTop - (s + 1) * 0.13;
    const stBot = Math.min(eGy(-5.0, sz), eGy(5.0, sz)) - 0.55;
    const stH = Math.max(0.32, stTop - stBot);
    addBox(entry, 10.2, stH, 0.54, shared.limestone, 0, stTop - stH / 2, sz, false, true);
  }
  for (const rx of [-4.8, 0, 4.8]) {
    const topT = terrTop + 0.92;
    const botG = eGy(rx, 6.35);
    const botT = Math.max(botG + 0.86, terrTop + 0.52);
    const botB = Math.min(botG - 0.14, terrTop - 0.4);
    const botH = Math.max(0.88, botT - botB);
    const rLen = Math.hypot(1.85, topT - botT);
    const rail = addBox(entry, 0.055, 0.055, rLen, shared.silverPanel, rx, (topT + botT) / 2, 5.42, false, false);
    rail.rotation.x = Math.atan2(topT - botT, 1.85);
    addBox(entry, 0.055, 0.92, 0.055, shared.silverPanel, rx, topT - 0.46, 4.5, false, false);
    addBox(entry, 0.055, botH, 0.055, shared.silverPanel, rx, botB + botH / 2, 6.35, false, false);
  }

  // Flanking limestone planters, slatted wood benches & 6-loop stainless bike rack
  for (const px of [-6.4, 6.4]) {
    const py = eGy(px, 5.4);
    addBox(entry, 1.5, 0.82, 1.5, shared.limestone, px, py + 0.32, 5.4, true, true);
    const sh = new THREE.Mesh(shrubGeo, shrubMat);
    sh.position.set(px, py + 1.02, 5.4);
    enableShadows(sh, true, false);
    entry.add(sh);
  }
  for (const bx of [-3.4, 3.4]) {
    addBox(entry, 2.2, 0.1, 0.58, cedarTimberMat, bx, terrTop + 0.46, 3.2, false, true);
    addBox(entry, 0.12, 0.44, 0.48, shared.steelDark, bx - 0.85, terrTop + 0.22, 3.2, false, false);
    addBox(entry, 0.12, 0.44, 0.48, shared.steelDark, bx + 0.85, terrTop + 0.22, 3.2, false, false);
  }
  for (let b = 0; b < 6; b++) {
    const bx = -9.6 - b * 0.0;
    const bz = 1.6 + b * 0.85;
    const rY = eGy(bx, bz);
    addBox(entry, 0.74, 0.055, 0.055, shared.silverPanel, bx, rY + 0.78, bz, false, false);
    addBox(entry, 0.055, 0.78, 0.055, shared.silverPanel, bx - 0.34, rY + 0.39, bz, false, false);
    addBox(entry, 0.055, 0.78, 0.055, shared.silverPanel, bx + 0.34, rY + 0.39, bz, false, false);
  }

  // Crisp Cornell-standard "ANN S. BOWERS CIS · 127 HOY RD" monument sign
  const signY = eGy(7.6, 7.6);
  addBox(entry, 3.8, 1.15, 0.82, shared.limestone, 7.6, signY + 0.1, 7.6, true, true);
  addBox(entry, 3.4, 1.08, 0.24, shared.jetBlack, 7.6, signY + 1.15, 7.6, true, false);
  addBox(entry, 3.44, 0.09, 0.26, shared.carnelian, 7.6, signY + 1.72, 7.6, false, false);
  const bowersSignMat = createSignMaterial(ctx, 'BOWERS CIS · 127 HOY RD', '#14171c', '#FFFFFF', 640, 128, 0.4);
  nightEmissives.push({ mat: bowersSignMat, day: 0.22, night: 0.95 });
  for (const side of [1, -1]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(3.15, 0.64), bowersSignMat);
    face.position.set(7.6, signY + 1.16, 7.6 + side * 0.13);
    if (side < 0) face.rotation.y = Math.PI;
    entry.add(face);
  }
  g.add(entry);

  // Elevated Pedestrian Skybridge linking Bowers CIS East Wing (x=350, z=359.5) to Gates Hall SE (x=337.8, z=347.2)
  // Positioned along the north-east edge of Bowers CIS Green at levels 2-3
  const brX0 = 350.0;
  const brZ0 = 359.5;
  const brX1 = 337.8;
  const brZ1 = 347.2;
  const brDx = brX1 - brX0;
  const brDz = brZ1 - brZ0;
  const brLen = Math.hypot(brDx, brDz);
  const brMidX = (brX0 + brX1) * 0.5;
  const brMidZ = (brZ0 + brZ1) * 0.5;
  const brBaseY = maxH + 4.4;
  const brH = 6.6;

  const bridge = new THREE.Group();
  bridge.name = 'BowersGatesSkybridge';
  bridge.position.set(brMidX, brBaseY, brMidZ);
  bridge.rotation.y = Math.atan2(brDx, brDz);
  // Structural floor deck + instanced warm cedar underside soffit slats + brushed champagne roof fascia
  addBox(bridge, 4.6, 0.24, brLen, shared.steelDark, 0, 0.3, 0, true, true);
  addBox(bridge, 4.8, 0.48, brLen + 0.2, champagneFinMat, 0, brH + 0.24, 0, true, true);
  const brDummy = new THREE.Object3D();
  const brSlatCount = 26;
  const brSlats = new THREE.InstancedMesh(
    new THREE.BoxGeometry(4.45, 0.1, 0.2),
    cedarTimberMat,
    brSlatCount
  );
  for (let i = 0; i < brSlatCount; i++) {
    const bz = -brLen / 2 + 0.4 + (i / (brSlatCount - 1)) * (brLen - 0.8);
    brDummy.position.set(0, 0.09, bz);
    brDummy.rotation.set(0, 0, 0);
    brDummy.scale.set(1, 1, 1);
    brDummy.updateMatrix();
    brSlats.setMatrixAt(i, brDummy.matrix);
  }
  brSlats.instanceMatrix.needsUpdate = true;
  bridge.add(brSlats);
  // Subtle underside linear dusk glow strip recessed into the cedar soffit
  addBox(bridge, 0.24, 0.06, brLen - 1.2, warmLobbyGlowMat, 0, 0.03, 0, false, false);

  // Transparent glass walls + crisp dark-steel vertical mullions, mid floor slab & exposed diagonal side-truss chords
  addBox(bridge, 0.14, brH - 0.2, brLen - 0.3, shared.glassAtrium, -2.18, brH / 2 + 0.1, 0, false, false);
  addBox(bridge, 0.14, brH - 0.2, brLen - 0.3, shared.glassAtrium, 2.18, brH / 2 + 0.1, 0, false, false);
  addBox(bridge, 4.3, 0.28, brLen - 0.2, shared.steelDark, 0, brH / 2 + 0.1, 0, false, false);
  for (const sx of [-2.24, 2.24]) {
    addBox(bridge, 0.2, 0.24, brLen, shared.steelDark, sx, 0.34, 0, false, false);
    addBox(bridge, 0.2, 0.24, brLen, shared.steelDark, sx, brH - 0.06, 0, false, false);
  }
  const trussBays = 5;
  const bayLen = (brLen - 1.4) / trussBays;
  const diagLen = Math.hypot(bayLen, brH - 0.5);
  const diagAngle = Math.atan2(bayLen, brH - 0.5);
  const brDiags = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.16, diagLen, 0.18),
    shared.steelDark,
    trussBays * 4
  );
  let bdIdx = 0;
  for (let b = 0; b < trussBays; b++) {
    const bzCenter = -brLen / 2 + 0.7 + (b + 0.5) * bayLen;
    for (const sx of [-2.24, 2.24]) {
      for (const sgn of [-1, 1]) {
        brDummy.position.set(sx, brH / 2 + 0.12, bzCenter);
        brDummy.rotation.set(sgn * diagAngle, 0, 0);
        brDummy.scale.set(1, 1, 1);
        brDummy.updateMatrix();
        brDiags.setMatrixAt(bdIdx++, brDummy.matrix);
      }
    }
  }
  brDiags.instanceMatrix.needsUpdate = true;
  bridge.add(brDiags);
  for (let bz = -brLen / 2 + 1.2; bz <= brLen / 2 - 1.0; bz += 2.6) {
    addBox(bridge, 0.18, brH, 0.18, shared.steelDark, -2.22, brH / 2 + 0.1, bz, false, false);
    addBox(bridge, 0.18, brH, 0.18, shared.steelDark, 2.22, brH / 2 + 0.1, bz, false, false);
  }
  g.add(bridge);

  return g;
}

// ============================================================================
// 8. CAMPUS RD SIDEWALKS, ZEBRA CROSSWALKS & NORTH TCAT BUS SHELTER
//    Continuous terrain-draped south sidewalk + granite curb (x=110..336),
//    thermoplastic crosswalks at Duffield, Hoy Rd & Gates, and north shelter.
// ============================================================================
function buildCampusRdStreetscape(ctx, shared, nightEmissives) {
  const g = new THREE.Group();
  g.name = 'CampusRdStreetscape';

  // Exact OSM Campus Road centerline waypoints (w = 8.0m -> road edges at z +/- 4.0m)
  const pts = [
    [109.0, 316.8],
    [145.5, 315.7],
    [162.6, 314.6],
    [171.1, 314.0],
    [211.9, 311.1],
    [240.3, 309.2],
    [248.5, 308.6],
    [256.2, 308.4],
    [319.2, 305.9],
    [340.0, 305.1],
  ];
  const campusRdZ = (wx) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i];
      const [x1, z1] = pts[i + 1];
      if (wx <= x1 || i === pts.length - 2) {
        const t = Math.max(0, Math.min(1, (wx - x0) / (x1 - x0)));
        return z0 + (z1 - z0) * t;
      }
    }
    return pts[pts.length - 1][1];
  };

  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xbec2c6, roughness: 0.88, metalness: 0.04 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.65, metalness: 0.02 });

  // 1. Continuous terrain-draped South Sidewalk & Raised Granite Curb (split cleanly at Hoy Rd x=242..255)
  const addSidewalkRun = (xStart, xEnd, zOffset, width) => {
    const segLen = 5.5;
    const count = Math.max(1, Math.round((xEnd - xStart) / segLen));
    const step = (xEnd - xStart) / count;
    for (let i = 0; i < count; i++) {
      const x0 = xStart + i * step;
      const x1 = x0 + step;
      const z0 = campusRdZ(x0) + zOffset;
      const z1 = campusRdZ(x1) + zOffset;
      const mx = (x0 + x1) * 0.5;
      const mz = (z0 + z1) * 0.5;
      const len = Math.hypot(x1 - x0, z1 - z0);
      const yaw = Math.atan2(x1 - x0, z1 - z0);
      const y0 = ctx.getHeight(x0, z0);
      const y1 = ctx.getHeight(x1, z1);
      const my = Math.max(ctx.getHeight(mx, mz), (y0 + y1) * 0.5);
      const tilt = -Math.atan2(y1 - y0, len);

      const walk = addBox(g, width, 0.62, len + 0.08, sidewalkMat, mx, my - 0.08, mz, false, true);
      walk.rotation.set(tilt, yaw, 0, 'YXZ');

      // Raised granite curb along road-facing edge
      const curbZ0 = campusRdZ(x0) + (zOffset > 0 ? 4.12 : -4.12);
      const curbZ1 = campusRdZ(x1) + (zOffset > 0 ? 4.12 : -4.12);
      const curbZ = (curbZ0 + curbZ1) * 0.5;
      const cy0 = ctx.getHeight(x0, curbZ0);
      const cy1 = ctx.getHeight(x1, curbZ1);
      const curbY = Math.max(ctx.getHeight(mx, curbZ), (cy0 + cy1) * 0.5);
      const curb = addBox(g, 0.28, 0.66, len + 0.08, shared.bluestone, mx, curbY - 0.04, curbZ, false, true);
      curb.rotation.set(-Math.atan2(cy1 - cy0, len), yaw, 0, 'YXZ');
    }
  };
  addSidewalkRun(110, 241.5, 5.25, 2.15); // Carpenter -> Duffield -> Phillips south sidewalk
  addSidewalkRun(256.0, 336.0, 5.25, 2.15); // Gates Hall south sidewalk

  // 2. Crisp white thermoplastic zebra crosswalks across Campus Rd & Hoy Rd
  //    Matched to campusBuilder's level road cross-section (max(left, center, right) + 0.28) + 0.04m clearance
  const addCrosswalkAcrossCampusRd = (cx) => {
    const cz = campusRdZ(cx);
    const roadY = Math.max(
      ctx.getHeight(cx, cz),
      ctx.getHeight(cx, cz - 4.0),
      ctx.getHeight(cx, cz + 4.0)
    ) + 0.32;
    for (let s = -3; s <= 3; s++) {
      const sz = cz + s * 1.05;
      addBox(g, 2.8, 0.04, 0.54, stripeMat, cx, roadY, sz, false, true);
    }
  };
  addCrosswalkAcrossCampusRd(163.5); // Duffield North Entry crosswalk
  addCrosswalkAcrossCampusRd(239.0); // Phillips / Hoy Rd west crosswalk
  addCrosswalkAcrossCampusRd(294.0); // Gates Hall TCAT stop crosswalk

  // Tactile yellow ADA curb-cut warning plates & cast-iron storm-drain grates along south curb at the 3 crosswalks
  {
    const adaYellowMat = new THREE.MeshStandardMaterial({
      color: 0xe6b41e,
      roughness: 0.78,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const adaGeo = new THREE.BoxGeometry(1.55, 0.036, 0.62);
    const grateFrameGeo = new THREE.BoxGeometry(0.92, 0.04, 0.52);
    const grateSlatsGeo = new THREE.BoxGeometry(0.82, 0.048, 0.045);
    for (const cx of [163.5, 239.0, 294.0]) {
      const cz = campusRdZ(cx);
      const yaw = Math.atan2(2.0, campusRdZ(cx + 2.0) - cz) - Math.PI / 2;
      const adaZ = cz + 4.46;
      const adaY = ctx.getHeight(cx, adaZ) + 0.245;
      const ada = new THREE.Mesh(adaGeo, adaYellowMat);
      ada.position.set(cx, adaY, adaZ);
      ada.rotation.y = yaw;
      ada.receiveShadow = true;
      g.add(ada);

      const gx = cx - 2.35;
      const gz = campusRdZ(gx) + 3.74;
      const roadGutterY = Math.max(
        ctx.getHeight(gx, campusRdZ(gx)),
        ctx.getHeight(gx, campusRdZ(gx) - 4.0),
        ctx.getHeight(gx, campusRdZ(gx) + 4.0)
      ) + 0.30;
      const grate = new THREE.Group();
      grate.position.set(gx, roadGutterY, gz);
      grate.rotation.y = yaw;
      grate.add(new THREE.Mesh(grateFrameGeo, shared.jetBlack));
      for (const sz of [-0.16, -0.055, 0.055, 0.16]) {
        const sl = new THREE.Mesh(grateSlatsGeo, shared.steelMid);
        sl.position.z = sz;
        grate.add(sl);
      }
      g.add(grate);
    }
  }

  // Crosswalk across Hoy Rd just south of Campus Rd (z = 317.8, x = 245.5..252.5)
  const hoyRoadY = Math.max(
    ctx.getHeight(249.0, 317.8),
    ctx.getHeight(245.0, 317.8),
    ctx.getHeight(253.0, 317.8)
  ) + 0.32;
  for (let s = -3; s <= 3; s++) {
    const sx = 249.0 + s * 1.05;
    addBox(g, 0.54, 0.04, 2.6, stripeMat, sx, hoyRoadY, 317.8, false, true);
  }

  // 3. North-Side Campus Rd TCAT Bus Shelter across from Duffield / Phillips (x = 192.0, z = 302.4)
  const shX = 192.0;
  const shZ = campusRdZ(shX) - 6.0;
  const shY = ctx.getHeight(shX, shZ);
  const sh = new THREE.Group();
  sh.name = 'TCATShelter_CampusRdNorth';
  sh.position.set(shX, shY, shZ);
  sh.rotation.y = 0.06; // Parallel to Campus Rd, open toward +Z (south)

  const padBot = Math.min(
    ctx.getHeight(shX - 2.8, shZ - 1.3),
    ctx.getHeight(shX + 2.8, shZ - 1.3),
    ctx.getHeight(shX - 2.8, shZ + 1.3),
    ctx.getHeight(shX + 2.8, shZ + 1.3)
  ) - shY - 0.35;
  const padTop = 0.14;
  const padH = Math.max(0.7, padTop - padBot);
  addBox(sh, 5.6, padH, 2.7, shared.concreteDark, 0, padBot + padH / 2, 0, false, true);
  // Roof + Carnelian TCAT fascia + illuminated header
  addBox(sh, 5.0, 0.18, 2.2, shared.jetBlack, 0, padTop + 2.68, 0, true, false);
  addBox(sh, 5.06, 0.08, 2.26, shared.carnelian, 0, padTop + 2.81, 0, false, false);
  const northBusSignMat = createSignMaterial(ctx, 'TCAT · ENG QUAD · RT 30 / 81', '#111111', '#FFFFFF', 512, 64, 0.45);
  nightEmissives.push({ mat: northBusSignMat, day: 0.22, night: 1.0 });
  const northBusFace = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.38), northBusSignMat);
  northBusFace.position.set(0, padTop + 2.48, 1.13);
  sh.add(northBusFace);
  // Rear & side tempered glass panels + crisp dark-steel mullions
  addBox(sh, 4.6, 2.38, 0.08, shared.glassAtrium, 0, padTop + 1.32, -0.95, false, false);
  addBox(sh, 0.08, 2.38, 1.72, shared.glassAtrium, -2.35, padTop + 1.32, -0.05, false, false);
  addBox(sh, 0.08, 2.38, 1.72, shared.glassAtrium, 2.35, padTop + 1.32, -0.05, false, false);
  for (const sx of [-2.35, -0.8, 0.8, 2.35]) {
    addBox(sh, 0.09, 2.64, 0.09, shared.steelDark, sx, padTop + 1.34, -0.95, false, false);
  }
  for (const sx of [-2.35, 2.35]) {
    addBox(sh, 0.1, 2.64, 0.1, shared.steelDark, sx, padTop + 1.34, 0.85, false, false);
  }
  addBox(sh, 4.72, 0.08, 0.1, shared.steelDark, 0, padTop + 0.18, -0.95, false, false);
  // Commuter bench + TCAT route map case
  addBox(sh, 3.4, 0.09, 0.52, shared.warmWood, 0, padTop + 0.48, -0.5, false, true);
  addBox(sh, 0.12, 0.44, 0.44, shared.steelDark, -1.4, padTop + 0.22, -0.5, false, false);
  addBox(sh, 0.12, 0.44, 0.44, shared.steelDark, 1.4, padTop + 0.22, -0.5, false, false);
  addBox(sh, 0.12, 1.25, 1.15, shared.jetBlack, 2.48, padTop + 1.48, 0, false, false);
  addBox(sh, 0.04, 0.96, 0.9, shared.carnelian, 2.56, padTop + 1.48, 0, false, false);
  g.add(sh);

  return g;
}

// ============================================================================
// 9. RHODES HALL & GRUMMAN HALL REAR (CASCADILLA GORGE) FACADE POLISH
//    Gwathmey Siegel curved south-east mullions, cylindrical stair tower trim,
//    rooftop Theory Center penthouse/beacon, and Perkins & Will mid-century
//    aluminum mullions & teal porcelain-enamel spandrel louvers on Grumman.
// ============================================================================
function buildRhodesAndGrummanRearFacades(ctx, shared, nightEmissives, animatedRefs) {
  const g = new THREE.Group();
  g.name = 'RhodesAndGrummanRearFacades';

  const alumMullionMat = new THREE.MeshStandardMaterial({
    color: 0xd0d6dc,
    roughness: 0.30,
    metalness: 0.72,
  });
  const grummanTealMat = new THREE.MeshStandardMaterial({
    color: 0x35645c,
    roughness: 0.42,
    metalness: 0.22,
  });

  // --------------------------------------------------------------------------
  // A. FRANK H. T. RHODES HALL (1990, Gwathmey Siegel) — 7 stories (25.55m)
  // --------------------------------------------------------------------------
  const rhodesSamplePts = [
    [218.9, 534.5], [261.1, 533.0], [263.9, 511.5], [276.5, 524.0],
    [286.9, 532.8], [294.9, 537.8], [302.2, 541.3], [311.6, 544.6],
    [244.1, 479.7], [262.1, 483.2], [315.7, 535.6],
  ];
  let rhMaxH = -Infinity;
  for (const [px, pz] of rhodesSamplePts) {
    rhMaxH = Math.max(rhMaxH, ctx.getHeight(px, pz));
  }
  const rhWallH = 7 * 3.65; // Matches campusBuilder stories=7
  const rhEaveY = rhMaxH + rhWallH;

  // Helper: add Gwathmey Siegel silver-aluminum vertical mullions & precast stringcourses along rear edges
  const decorateRhodesRearEdge = (x0, z0, x1, z1) => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    if (len < 2) return;
    // Outward normal facing south / Cascadilla Gorge is (-dz/len, dx/len)
    const nx = -dz / len;
    const nz = dx / len;
    const rotY = Math.atan2(nx, nz);
    const eg = new THREE.Group();
    eg.position.set((x0 + x1) * 0.5, 0, (z0 + z1) * 0.5);
    eg.rotation.y = rotY;

    // Horizontal precast limestone stringcourses at floors 2, 4, 6 & cornice
    for (const fy of [rhMaxH + 7.3, rhMaxH + 14.6, rhMaxH + 21.9]) {
      addBox(eg, len + 0.15, 0.34, 0.36, shared.limestone, 0, fy, 0.24, true, false);
    }
    addBox(eg, len + 0.2, 0.42, 0.48, alumMullionMat, 0, rhEaveY + 0.14, 0.26, true, false);

    // Crisp silver-aluminum vertical curtain-wall mullions
    const count = Math.max(2, Math.round(len / 3.8));
    for (let i = 0; i <= count; i++) {
      const lx = -len / 2 + (i / count) * len;
      addBox(eg, 0.18, rhWallH - 0.3, 0.24, alumMullionMat, lx, rhMaxH + rhWallH / 2, 0.24, false, false);
    }
    g.add(eg);
  };

  // South west-wing rear facade & sweeping curved SE rear arc overlooking Cascadilla Gorge
  decorateRhodesRearEdge(218.9, 534.5, 261.1, 533.0);
  const rhodesArc = [
    [263.9, 511.5],
    [276.5, 524.0],
    [286.9, 532.8],
    [294.9, 537.8],
    [302.2, 541.3],
    [311.6, 544.6],
  ];
  for (let i = 0; i < rhodesArc.length - 1; i++) {
    decorateRhodesRearEdge(rhodesArc[i][0], rhodesArc[i][1], rhodesArc[i + 1][0], rhodesArc[i + 1][1]);
  }

  // SE Cylindrical Glass Stair Tower mullions & architectural cap (center ~ 316.8, 541.8, r ~ 3.65m)
  const stCx = 316.8;
  const stCz = 541.8;
  const stCap = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 3.85, 0.45, 16), alumMullionMat);
  stCap.position.set(stCx, rhEaveY + 0.35, stCz);
  enableShadows(stCap, true, false);
  g.add(stCap);
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2;
    addBox(g, 0.18, rhWallH, 0.18, alumMullionMat, stCx + Math.cos(ang) * 3.82, rhMaxH + rhWallH / 2, stCz + Math.sin(ang) * 3.82, false, false);
  }

  // Rhodes Hall Rooftop Mechanical Penthouse & Pulsing Carnelian-Red Beacon (wired to animatedRefs.rhodesBeaconMat)
  const rhBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xff3b3b,
    emissive: new THREE.Color(0xd92626),
    emissiveIntensity: 0.6,
    roughness: 0.2,
  });
  animatedRefs.rhodesBeaconMat = rhBeaconMat;
  addBox(g, 16.0, 3.4, 9.5, shared.steelDark, 240.0, rhEaveY + 2.46, 516.0, true, true);
  addBox(g, 16.4, 0.32, 9.9, alumMullionMat, 240.0, rhEaveY + 4.26, 516.0, false, false);
  addHvacFanRotorUnit(g, 235.4, rhEaveY + 4.41, 516.0, shared, animatedRefs, 1.15);
  addHvacFanRotorUnit(g, 244.6, rhEaveY + 4.41, 516.0, shared, animatedRefs, 1.15);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.2, 8), alumMullionMat);
  mast.position.set(240.0, rhEaveY + 5.81, 516.0);
  g.add(mast);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), rhBeaconMat);
  beacon.position.set(240.0, rhEaveY + 7.51, 516.0);
  g.add(beacon);

  // Grounded Rhodes Hall South Rear Egress Canopy & Cascadilla Gorge Overlook Terrace (x=240, z=535.5)
  const rhRearY = ctx.getHeight(240.0, 535.5);
  addBox(g, 7.2, 0.28, 2.8, alumMullionMat, 240.0, rhRearY + 3.6, 535.2, true, false);
  addBox(g, 7.3, 0.1, 2.9, shared.carnelian, 240.0, rhRearY + 3.42, 535.2, false, false);
  addBox(g, 9.6, 2.4, 3.4, shared.bluestone, 240.0, rhRearY - 1.05, 535.6, false, true);
  // Cornell gorge-edge balustrade along Rhodes south walkway: 2m-spaced stanchions & cast-steel shoes (InstancedMesh),
  // 3 tensioned stainless cable tiers, flat brushed-steel top grip rail & bluestone edge coping border
  {
    const gorgeXs = [];
    for (let rx = 224; rx <= 256; rx += 2.0) gorgeXs.push(rx);
    const gorgeYs = gorgeXs.map((rx) => ctx.getHeight(rx, 538.4));
    const postInst = new THREE.InstancedMesh(ENG_RAIL_GEO.gorgePost, alumMullionMat, gorgeXs.length);
    const shoeInst = new THREE.InstancedMesh(ENG_RAIL_GEO.gorgeShoe, shared.steelDark, gorgeXs.length);
    const gDummy = new THREE.Object3D();
    for (let i = 0; i < gorgeXs.length; i++) {
      gDummy.position.set(gorgeXs[i], gorgeYs[i] + 0.50, 538.4);
      gDummy.rotation.set(0, 0, 0);
      gDummy.scale.set(1, 1, 1);
      gDummy.updateMatrix();
      postInst.setMatrixAt(i, gDummy.matrix);
      gDummy.position.set(gorgeXs[i], gorgeYs[i] + 0.075, 538.4);
      gDummy.updateMatrix();
      shoeInst.setMatrixAt(i, gDummy.matrix);
    }
    postInst.instanceMatrix.needsUpdate = true;
    shoeInst.instanceMatrix.needsUpdate = true;
    shoeInst.receiveShadow = true;
    g.add(postInst);
    g.add(shoeInst);

    const spanCount = gorgeXs.length - 1;
    const topRailInst = new THREE.InstancedMesh(ENG_RAIL_GEO.gorgeTopRail, alumMullionMat, spanCount);
    const copingInst = new THREE.InstancedMesh(ENG_RAIL_GEO.gorgeCoping, shared.bluestone, spanCount);
    const cableInst = new THREE.InstancedMesh(ENG_RAIL_GEO.gorgeCable, alumMullionMat, spanCount * 3);
    const cableOffsets = [0.34, 0.56, 0.78];
    let cIdx = 0;
    for (let i = 0; i < spanCount; i++) {
      const x0 = gorgeXs[i];
      const y0 = gorgeYs[i];
      const y1 = gorgeYs[i + 1];
      const mx = x0 + 1.0;
      const midY = (y0 + y1) * 0.5;
      const spanLen = Math.hypot(2.0, y1 - y0) + 0.04;
      const slopeAng = Math.atan2(y1 - y0, 2.0);
      gDummy.position.set(mx, midY + 1.03, 538.4);
      gDummy.rotation.set(0, 0, slopeAng);
      gDummy.scale.set(spanLen, 1, 1);
      gDummy.updateMatrix();
      topRailInst.setMatrixAt(i, gDummy.matrix);

      gDummy.position.set(mx, midY - 0.11, 538.4);
      gDummy.rotation.set(0, 0, slopeAng);
      gDummy.scale.set(spanLen + 0.02, 1, 1);
      gDummy.updateMatrix();
      copingInst.setMatrixAt(i, gDummy.matrix);

      for (const co of cableOffsets) {
        gDummy.position.set(mx, midY + co, 538.4);
        gDummy.rotation.set(0, 0, slopeAng);
        gDummy.scale.set(spanLen, 1, 1);
        gDummy.updateMatrix();
        cableInst.setMatrixAt(cIdx++, gDummy.matrix);
      }
    }
    topRailInst.instanceMatrix.needsUpdate = true;
    copingInst.instanceMatrix.needsUpdate = true;
    copingInst.receiveShadow = true;
    cableInst.instanceMatrix.needsUpdate = true;
    g.add(topRailInst);
    g.add(copingInst);
    g.add(cableInst);
  }

  // --------------------------------------------------------------------------
  // B. GRUMMAN HALL (1957, Perkins & Will International Style) — 3 stories (10.95m)
  // --------------------------------------------------------------------------
  const grummanPts = [
    [190.7, 508.2], [220.5, 506.7], [218.8, 523.2], [191.3, 524.1],
  ];
  let grMaxH = -Infinity;
  for (const [px, pz] of grummanPts) {
    grMaxH = Math.max(grMaxH, ctx.getHeight(px, pz));
  }
  const grWallH = 3 * 3.65; // Matches campusBuilder stories=3
  const grEaveY = grMaxH + grWallH;

  // South rear facade (x=191.3..218.8, z=524.1..523.2, outward normal slightly east of south)
  const grDx = 218.8 - 191.3;
  const grDz = 523.2 - 524.1;
  const grLen = Math.hypot(grDx, grDz);
  const grNx = -grDz / grLen;
  const grNz = grDx / grLen;
  const grGroup = new THREE.Group();
  grGroup.position.set((191.3 + 218.8) * 0.5, 0, (524.1 + 523.2) * 0.5);
  grGroup.rotation.y = Math.atan2(grNx, grNz);

  // Signature Perkins & Will teal-green porcelain-enamel spandrel bands & brushed-aluminum sunshade louvers
  for (const fy of [grMaxH + 3.65, grMaxH + 7.3]) {
    addBox(grGroup, grLen - 0.3, 0.68, 0.16, grummanTealMat, 0, fy, 0.22, false, false);
    addBox(grGroup, grLen - 0.2, 0.12, 0.54, alumMullionMat, 0, fy + 0.38, 0.38, true, false);
  }
  // Crisp roof parapet aluminum fascia
  addBox(grGroup, grLen + 0.3, 0.36, 0.42, alumMullionMat, 0, grEaveY + 0.12, 0.24, true, false);

  // Crisp brushed-aluminum vertical curtain-wall mullions (clearing central south doorway around lx = 0)
  const grCols = 8;
  for (let i = 0; i <= grCols; i++) {
    const lx = -grLen / 2 + 0.4 + (i / grCols) * (grLen - 0.8);
    const clearsDoor = Math.abs(lx) < 3.6;
    const mH = clearsDoor ? grWallH - 3.9 : grWallH - 0.3;
    const mCy = clearsDoor ? grMaxH + 3.8 + mH / 2 : grMaxH + grWallH / 2;
    addBox(grGroup, 0.16, mH, 0.22, alumMullionMat, lx, mCy, 0.24, false, false);
  }
  // Low rooftop mechanical penthouse screen (base seated flush at roof deck grEaveY + 0.76)
  addBox(grGroup, 14.0, 1.85, 6.2, shared.steelDark, 0, grEaveY + 1.685, -7.5, true, true);
  addBox(grGroup, 14.3, 0.24, 6.5, alumMullionMat, 0, grEaveY + 2.73, -7.5, false, false);
  // Louver fins standing off the penthouse walls below an overhanging drip-edge coping
  addLouverCrest(grGroup, 0, grEaveY + 0.8, -7.5, 14.2, 6.4, 1.81, alumMullionMat, { spacing: 0.45, topRail: false });
  const grCoping = new THREE.Mesh(makeChamferCapGeo(14.9, 0.14, 7.1, 0.06), alumMullionMat);
  grCoping.position.set(0, grEaveY + 2.91, -7.5);
  grGroup.add(grCoping);
  const grCornerGeo = makeChamferCapGeo(0.5, 0.22, 0.5, 0.08);
  for (const cx of [-7.15, 7.15]) {
    for (const cz of [-10.75, -4.25]) {
      const cap = new THREE.Mesh(grCornerGeo, alumMullionMat);
      cap.position.set(cx, grEaveY + 3.06, cz);
      grGroup.add(cap);
    }
  }
  g.add(grGroup);

  return g;
}
