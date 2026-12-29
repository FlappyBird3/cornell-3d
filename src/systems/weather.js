import * as THREE from 'three';

const TIME_PRESET_HOURS = {
  day: 13.25,
  sunset: 18.75,
  night: 22.5,
};

const MAX_PMREM_CACHE = 32;
const PMREM_THROTTLE_MS = 150;

// 9-stop 24-hour atmospheric keyframe table (wraps seamlessly at 24.0 -> 0.0)
// Stops at 13.25 (Noon), 18.75 (Golden Hour), and 22.5 (Night) match TIME_PRESETS.
const TIME_KEYFRAMES = [
  {
    hour: 0.0,
    skyZenith: '#040814', skyMid: '#09132a', skyHorizon: '#0e1830', fog: '#0e1830', fogDensity: 0.00054,
    sunGlow: '#5d7fb8', sunGlowStrength: 0.20, sunColor: '#9ab9f5', sunIntensity: 1.12,
    hemiSky: '#39568c', hemiGround: '#151c2c', hemiIntensity: 0.72,
    shadowBias: -0.00032, shadowNormalBias: 0.028, shadowRadius: 1.8,
    windowGlow: 1.22, starsOpacity: 0.98, antiSolarStrength: 0.0,
    ridgeNear: '#060b16', ridgeFar: '#0b1324', ridgeStrength: 0.92, cirrus: '#5c6f94', cirrusStrength: 0.16,
    cloudColor: '#253454', cloudEmissive: '#141f38', cloudEmissiveIntensity: 0.22, cloudOpacity: 0.62,
    cloudRimColor: '#6f92c9', cloudRimStrength: 0.14,
    cloudDeckStrength: 0.18, cloudDeckColor: '#2a3d63', cloudShadowColor: '#0c152b',
    moteColor: '#a8c7f5', moteOpacity: 0.20, rainColor: '#6982ab', rainOpacity: 0.26, snowColor: '#b0c9eb', snowOpacity: 0.76,
    foliageTint: '#7389b3',
    discScale: 0.68, discColor: '#cdd9ee', innerHaloColor: '#9bbaf0', innerHaloOpacity: 0.48, outerHaloColor: '#6489cc', outerHaloOpacity: 0.38,
    exposure: 1.13, envIntensity: 0.46,
  },
  {
    hour: 5.25,
    skyZenith: '#0a1134', skyMid: '#252759', skyHorizon: '#7a5058', fog: '#7a5058', fogDensity: 0.00058,
    sunGlow: '#e38d74', sunGlowStrength: 0.44, sunColor: '#eba48b', sunIntensity: 1.28,
    hemiSky: '#6b6d96', hemiGround: '#2b2838', hemiIntensity: 0.84,
    shadowBias: -0.00036, shadowNormalBias: 0.034, shadowRadius: 1.9,
    windowGlow: 0.88, starsOpacity: 0.56, antiSolarStrength: 0.14,
    ridgeNear: '#1b182c', ridgeFar: '#46364d', ridgeStrength: 0.93, cirrus: '#e69f96', cirrusStrength: 0.32,
    cloudColor: '#7a637a', cloudEmissive: '#5e4359', cloudEmissiveIntensity: 0.24, cloudOpacity: 0.76,
    cloudRimColor: '#f09c84', cloudRimStrength: 0.28,
    cloudDeckStrength: 0.30, cloudDeckColor: '#a87d8a', cloudShadowColor: '#2b2847',
    moteColor: '#f0c4b8', moteOpacity: 0.26, rainColor: '#8d8c9e', rainOpacity: 0.31, snowColor: '#d9d8eb', snowOpacity: 0.82,
    foliageTint: '#b0a8c2',
    discScale: 0.85, discColor: '#ffd4b8', innerHaloColor: '#f0a58a', innerHaloOpacity: 0.68, outerHaloColor: '#d97e6a', outerHaloOpacity: 0.58,
    exposure: 1.08, envIntensity: 0.62,
  },
  {
    hour: 6.5,
    skyZenith: '#1d3576', skyMid: '#685f98', skyHorizon: '#f4a470', fog: '#f4a470', fogDensity: 0.00056,
    sunGlow: '#ffb873', sunGlowStrength: 0.66, sunColor: '#ffb178', sunIntensity: 2.15,
    hemiSky: '#c9b0cf', hemiGround: '#4a4352', hemiIntensity: 1.04,
    shadowBias: -0.00036, shadowNormalBias: 0.036, shadowRadius: 1.85,
    windowGlow: 0.42, starsOpacity: 0.16, antiSolarStrength: 0.24,
    ridgeNear: '#3a2d45', ridgeFar: '#8c616e', ridgeStrength: 0.94, cirrus: '#ffc2a0', cirrusStrength: 0.40,
    cloudColor: '#ffdfc9', cloudEmissive: '#db8670', cloudEmissiveIntensity: 0.24, cloudOpacity: 0.88,
    cloudRimColor: '#ffbe82', cloudRimStrength: 0.38,
    cloudDeckStrength: 0.36, cloudDeckColor: '#ffd1b3', cloudShadowColor: '#594b70',
    moteColor: '#ffe0b5', moteOpacity: 0.32, rainColor: '#c7b0a8', rainOpacity: 0.36, snowColor: '#ffefe0', snowOpacity: 0.87,
    foliageTint: '#ffe8cc',
    discScale: 1.04, discColor: '#ffebbf', innerHaloColor: '#ffc480', innerHaloOpacity: 0.88, outerHaloColor: '#ff965c', outerHaloOpacity: 0.78,
    exposure: 1.05, envIntensity: 0.80,
  },
  {
    hour: 9.5,
    skyZenith: '#2668bf', skyMid: '#68a8e6', skyHorizon: '#d4e8f8', fog: '#d4e8f8', fogDensity: 0.00040,
    sunGlow: '#fff4d4', sunGlowStrength: 0.34, sunColor: '#fff5e0', sunIntensity: 2.88,
    hemiSky: '#a8d6ff', hemiGround: '#545f50', hemiIntensity: 0.90,
    shadowBias: -0.00032, shadowNormalBias: 0.026, shadowRadius: 1.45,
    windowGlow: 0.08, starsOpacity: 0.0, antiSolarStrength: 0.0,
    ridgeNear: '#4c6d63', ridgeFar: '#8ba8bd', ridgeStrength: 0.92, cirrus: '#ffffff', cirrusStrength: 0.24,
    cloudColor: '#ffffff', cloudEmissive: '#d6e9fa', cloudEmissiveIntensity: 0.17, cloudOpacity: 0.88,
    cloudRimColor: '#fff7e6', cloudRimStrength: 0.20,
    cloudDeckStrength: 0.28, cloudDeckColor: '#f5f9ff', cloudShadowColor: '#7a9ec7',
    moteColor: '#fff7df', moteOpacity: 0.20, rainColor: '#bad0e6', rainOpacity: 0.41, snowColor: '#ffffff', snowOpacity: 0.90,
    foliageTint: '#fffcf5',
    discScale: 0.96, discColor: '#fffdf2', innerHaloColor: '#fff1c7', innerHaloOpacity: 0.80, outerHaloColor: '#ffe3a6', outerHaloOpacity: 0.70,
    exposure: 1.06, envIntensity: 0.74,
  },
  {
    hour: 13.25,
    skyZenith: '#1452b8', skyMid: '#4c96e6', skyHorizon: '#cde6fa', fog: '#cde6fa', fogDensity: 0.00038,
    sunGlow: '#fff2cf', sunGlowStrength: 0.28, sunColor: '#fff6e3', sunIntensity: 3.10,
    hemiSky: '#9ed2ff', hemiGround: '#4e5a49', hemiIntensity: 0.88,
    shadowBias: -0.00030, shadowNormalBias: 0.024, shadowRadius: 1.35,
    windowGlow: 0.05, starsOpacity: 0.0, antiSolarStrength: 0.0,
    ridgeNear: '#48695f', ridgeFar: '#86a3b8', ridgeStrength: 0.92, cirrus: '#ffffff', cirrusStrength: 0.22,
    cloudColor: '#ffffff', cloudEmissive: '#cfe4f8', cloudEmissiveIntensity: 0.16, cloudOpacity: 0.88,
    cloudRimColor: '#fff6e0', cloudRimStrength: 0.18,
    cloudDeckStrength: 0.26, cloudDeckColor: '#ffffff', cloudShadowColor: '#779ec9',
    moteColor: '#fff8e0', moteOpacity: 0.18, rainColor: '#b8cfe6', rainOpacity: 0.42, snowColor: '#ffffff', snowOpacity: 0.90,
    foliageTint: '#ffffff',
    discScale: 0.95, discColor: '#fffdf0', innerHaloColor: '#fff0c2', innerHaloOpacity: 0.78, outerHaloColor: '#ffe09e', outerHaloOpacity: 0.68,
    exposure: 1.07, envIntensity: 0.82,
  },
  {
    hour: 16.75,
    skyZenith: '#2252a1', skyMid: '#668fc9', skyHorizon: '#e8cfb4', fog: '#e8cfb4', fogDensity: 0.00044,
    sunGlow: '#ffd891', sunGlowStrength: 0.50, sunColor: '#ffe0b0', sunIntensity: 3.00,
    hemiSky: '#aec4e6', hemiGround: '#4d504f', hemiIntensity: 0.92,
    shadowBias: -0.00034, shadowNormalBias: 0.030, shadowRadius: 1.55,
    windowGlow: 0.18, starsOpacity: 0.02, antiSolarStrength: 0.10,
    ridgeNear: '#445458', ridgeFar: '#8b878e', ridgeStrength: 0.93, cirrus: '#ffe8d1', cirrusStrength: 0.30,
    cloudColor: '#fff0de', cloudEmissive: '#d9b59e', cloudEmissiveIntensity: 0.20, cloudOpacity: 0.89,
    cloudRimColor: '#ffd499', cloudRimStrength: 0.28,
    cloudDeckStrength: 0.32, cloudDeckColor: '#fff0d9', cloudShadowColor: '#6f87ad',
    moteColor: '#ffe8bd', moteOpacity: 0.26, rainColor: '#c2c4cc', rainOpacity: 0.39, snowColor: '#fff6eb', snowOpacity: 0.89,
    foliageTint: '#fff2de',
    discScale: 1.01, discColor: '#fff3d4', innerHaloColor: '#ffd899', innerHaloOpacity: 0.85, outerHaloColor: '#ffba73', outerHaloOpacity: 0.76,
    exposure: 1.05, envIntensity: 0.78,
  },
  {
    hour: 18.75,
    skyZenith: '#171e54', skyMid: '#5e3f78', skyHorizon: '#ee8a4c', fog: '#ee8a4c', fogDensity: 0.00058,
    sunGlow: '#ffa44a', sunGlowStrength: 0.72, sunColor: '#ff9648', sunIntensity: 3.15,
    hemiSky: '#9a82b8', hemiGround: '#2e283d', hemiIntensity: 0.88,
    shadowBias: -0.00038, shadowNormalBias: 0.038, shadowRadius: 1.85,
    windowGlow: 0.68, starsOpacity: 0.30, antiSolarStrength: 0.28,
    ridgeNear: '#33263f', ridgeFar: '#80505f', ridgeStrength: 0.94, cirrus: '#ffb184', cirrusStrength: 0.42,
    cloudColor: '#ffd4b2', cloudEmissive: '#d97054', cloudEmissiveIntensity: 0.26, cloudOpacity: 0.90,
    cloudRimColor: '#ffae66', cloudRimStrength: 0.42,
    cloudDeckStrength: 0.42, cloudDeckColor: '#ffc89e', cloudShadowColor: '#4e3b5e',
    moteColor: '#ffd89c', moteOpacity: 0.36, rainColor: '#c9a89e', rainOpacity: 0.36, snowColor: '#ffe9d6', snowOpacity: 0.86,
    foliageTint: '#ffe0b5',
    discScale: 1.08, discColor: '#ffe5ad', innerHaloColor: '#ffb463', innerHaloOpacity: 0.92, outerHaloColor: '#ff8240', outerHaloOpacity: 0.85,
    exposure: 1.06, envIntensity: 0.92,
  },
  {
    hour: 20.0,
    skyZenith: '#0b1139', skyMid: '#2b2658', skyHorizon: '#7c4b50', fog: '#7c4b50', fogDensity: 0.00056,
    sunGlow: '#b8767d', sunGlowStrength: 0.38, sunColor: '#c48f9c', sunIntensity: 1.55,
    hemiSky: '#686b99', hemiGround: '#262438', hemiIntensity: 0.90,
    shadowBias: -0.00035, shadowNormalBias: 0.032, shadowRadius: 1.85,
    windowGlow: 1.02, starsOpacity: 0.68, antiSolarStrength: 0.12,
    ridgeNear: '#19182b', ridgeFar: '#3f2e45', ridgeStrength: 0.93, cirrus: '#a87d8e', cirrusStrength: 0.26,
    cloudColor: '#695575', cloudEmissive: '#473452', cloudEmissiveIntensity: 0.24, cloudOpacity: 0.75,
    cloudRimColor: '#c9888c', cloudRimStrength: 0.24,
    cloudDeckStrength: 0.26, cloudDeckColor: '#7d6385', cloudShadowColor: '#21203d',
    moteColor: '#d4b8d9', moteOpacity: 0.26, rainColor: '#8d8ba6', rainOpacity: 0.31, snowColor: '#cfcde6', snowOpacity: 0.81,
    foliageTint: '#a69ebd',
    discScale: 0.82, discColor: '#e0c9db', innerHaloColor: '#b59ec9', innerHaloOpacity: 0.64, outerHaloColor: '#8c76ab', outerHaloOpacity: 0.52,
    exposure: 1.09, envIntensity: 0.60,
  },
  {
    hour: 22.5,
    skyZenith: '#040814', skyMid: '#09132a', skyHorizon: '#101b33', fog: '#101b33', fogDensity: 0.00052,
    sunGlow: '#6c8ec9', sunGlowStrength: 0.22, sunColor: '#a8c6ff', sunIntensity: 1.22,
    hemiSky: '#39568c', hemiGround: '#151c2c', hemiIntensity: 0.78,
    shadowBias: -0.00032, shadowNormalBias: 0.028, shadowRadius: 1.8,
    windowGlow: 1.18, starsOpacity: 0.95, antiSolarStrength: 0.0,
    ridgeNear: '#070d1a', ridgeFar: '#0d1629', ridgeStrength: 0.92, cirrus: '#64779b', cirrusStrength: 0.18,
    cloudColor: '#2b3b5e', cloudEmissive: '#182440', cloudEmissiveIntensity: 0.22, cloudOpacity: 0.65,
    cloudRimColor: '#7da0d6', cloudRimStrength: 0.16,
    cloudDeckStrength: 0.20, cloudDeckColor: '#31456e', cloudShadowColor: '#0f1930',
    moteColor: '#b8d4ff', moteOpacity: 0.22, rainColor: '#728cb5', rainOpacity: 0.28, snowColor: '#b8d0f2', snowOpacity: 0.78,
    foliageTint: '#7d93bd',
    discScale: 0.68, discColor: '#d3def2', innerHaloColor: '#a8c5f5', innerHaloOpacity: 0.52, outerHaloColor: '#6f94d6', outerHaloOpacity: 0.42,
    exposure: 1.12, envIntensity: 0.48,
  },
];

function normalizeHours(hours) {
  const h = Number(hours);
  if (!Number.isFinite(h)) return TIME_PRESET_HOURS.sunset;
  return ((h % 24) + 24) % 24;
}

function formatHoursClock(hours) {
  const h = normalizeHours(hours);
  const totalMin = Math.round(h * 60) % 1440;
  const hh = String(Math.floor(totalMin / 60)).padStart(2, '0');
  const mm = String(totalMin % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function deriveTimePreset(hours) {
  const h = normalizeHours(hours);
  if (h >= 20.5 || h < 5.5) return 'night';
  if ((h >= 5.5 && h < 8.0) || (h >= 17.25 && h < 20.5)) return 'sunset';
  return 'day';
}

function deriveTimeLabel(hours) {
  const h = normalizeHours(hours);
  if (h >= 5.5 && h < 7.5) return 'DAWN';
  if (h >= 7.5 && h < 11.5) return 'MORNING';
  if (h >= 11.5 && h < 14.5) return 'NOON';
  if (h >= 14.5 && h < 17.25) return 'AFTERNOON';
  if (h >= 17.25 && h < 19.5) return 'GOLDEN HOUR';
  if (h >= 19.5 && h < 20.75) return 'TWILIGHT';
  return 'NIGHT';
}

function smoothstep01(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function lerpNum(a, b, t) {
  return a + (b - a) * t;
}

// Parsed palette colors: Color.set('#rrggbb') allocates on every call, and weather crossfades blend every frame.
// Returned colors are shared: read them, never mutate them.
const _paletteColors = new Map();
function paletteColor(hex) {
  let color = _paletteColors.get(hex);
  if (color === undefined) {
    color = new THREE.Color(hex);
    _paletteColors.set(hex, color);
  }
  return color;
}

function lerpColorHex(hexA, hexB, t, out) {
  return out.copy(paletteColor(hexA)).lerp(paletteColor(hexB), t);
}

function _compareLightDist(a, b) {
  return a.d2 - b.d2;
}

// Sky GLSL shared by the visible dome and the PMREM environment scene so reflections always match the sky
const SKY_COMMON_GLSL = `
        vec3 skyElevationGradient(float h) {
          float t1 = smoothstep(0.0, 0.24, h);
          float t2 = smoothstep(0.18, 0.85, h);
          return mix(mix(uHorizonColor, uMidColor, t1), uZenithColor, t2);
        }

        // Azimuth-focused dawn/golden-hour Mie horizon warmth band
        float mieHorizonWarmth(float h, vec2 flatDir, vec2 sunFlat) {
          float azForward = pow(max(dot(flatDir, sunFlat), 0.0), 2.8);
          return exp(-abs(h - 0.018) * 13.5) * azForward * uHorizonWarmth * 1.15;
        }

        vec3 mieWarmTint(float sunY) {
          float lowSunGate = 1.0 - smoothstep(0.08, 0.48, sunY);
          return mix(
            uSunGlowColor,
            uSunGlowColor * vec3(1.06, 0.86, 0.68),
            clamp(uHorizonWarmth * lowSunGate * 0.72, 0.0, 0.65)
          );
        }

        vec3 lumaShoulder(vec3 c, float kneeStart, float kneeCeiling) {
          float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
          if (luma <= kneeStart) return c;
          float excess = luma - kneeStart;
          float headroom = kneeCeiling - kneeStart;
          float softLuma = kneeStart + headroom * (excess / (excess + headroom));
          return c * (softLuma / max(luma, 1e-4));
        }

        // Smooth luminance soft-shoulder knee keeps saturated horizon glow below twilight bloomThreshold (0.92)
        vec3 skySoftShoulder(vec3 c) {
          return lumaShoulder(c, 0.66, 0.88);
        }

        // Layered anti-solar antitwilight arch: cool slate-indigo Earth's shadow below warm Belt of Venus
        vec3 antiTwilightArch(vec3 col, vec3 dir, vec3 sunNorm) {
          if (uAntiSolarStrength <= 0.002) return col;
          float h = dir.y;
          float antiLowSun = 1.0 - smoothstep(0.06, 0.36, max(sunNorm.y, 0.0));
          float antiCos = max(dot(dir, -sunNorm), 0.0);
          float earthShadowBand = smoothstep(-0.02, 0.025, h) * (1.0 - smoothstep(0.045, 0.115, h)) * pow(antiCos, 1.8);
          float earthShadowMix = min(earthShadowBand * antiLowSun * 0.38 * uAntiSolarStrength, 0.38);
          col = mix(col, vec3(0.16, 0.22, 0.38), earthShadowMix);
          float beltBand = smoothstep(0.035, 0.125, h) * (1.0 - smoothstep(0.145, 0.35, h)) * pow(antiCos, 2.4);
          return col + vec3(0.90, 0.46, 0.58) * uAntiSolarStrength * antiLowSun * beltBand;
        }
`;

const TIME_PRESETS = {
  day: {
    clock: '13:15',
    sky: '#4c96e6',
    skyZenith: '#1452b8',
    skyMid: '#4c96e6',
    skyHorizon: '#cde6fa',
    fog: '#cde6fa',
    fogDensity: 0.00038,
    sunGlow: '#fff2cf',
    sunGlowStrength: 0.28,
    sunColor: '#fff6e3',
    sunIntensity: 3.10,
    sunPos: [280, 420, 180],
    hemiSky: '#9ed2ff',
    hemiGround: '#4e5a49',
    hemiIntensity: 0.88,
    shadowBias: -0.00030,
    shadowNormalBias: 0.024,
    windowGlow: 0.05,
    starsOpacity: 0,
    isNight: false,
  },
  sunset: {
    clock: '18:45',
    sky: '#5e3f78',
    skyZenith: '#171e54',
    skyMid: '#5e3f78',
    skyHorizon: '#ee8a4c',
    fog: '#ee8a4c',
    fogDensity: 0.00058,
    sunGlow: '#ffa44a',
    sunGlowStrength: 0.72,
    sunColor: '#ff9648',
    sunIntensity: 3.15,
    sunPos: [-440, 108, -90],
    hemiSky: '#9a82b8',
    hemiGround: '#2e283d',
    hemiIntensity: 0.88,
    shadowBias: -0.00038,
    shadowNormalBias: 0.038,
    windowGlow: 0.68,
    starsOpacity: 0.30,
    isNight: false,
  },
  night: {
    clock: '22:30',
    sky: '#080e1f',
    skyZenith: '#040814',
    skyMid: '#09132a',
    skyHorizon: '#101b33',
    fog: '#101b33',
    fogDensity: 0.00052,
    sunGlow: '#6c8ec9',
    sunGlowStrength: 0.22,
    sunColor: '#a8c6ff',
    sunIntensity: 1.22,
    sunPos: [-200, 320, -180],
    hemiSky: '#39568c',
    hemiGround: '#151c2c',
    hemiIntensity: 0.78,
    shadowBias: -0.00032,
    shadowNormalBias: 0.028,
    windowGlow: 1.18,
    starsOpacity: 0.95,
    isNight: true,
  },
};

// Finger Lakes ridge silhouettes on the horizon + high-altitude cirrus, per weather & time preset
const HORIZON_MOODS = {
  clear: {
    day: { near: '#48695f', far: '#86a3b8', ridge: 0.92, cirrus: '#ffffff', cirrusStrength: 0.22 },
    sunset: { near: '#33263f', far: '#80505f', ridge: 0.94, cirrus: '#ffb184', cirrusStrength: 0.42 },
    night: { near: '#070d1a', far: '#0d1629', ridge: 0.92, cirrus: '#64779b', cirrusStrength: 0.18 },
  },
  winter: {
    day: { near: '#94a8bc', far: '#bccbdb', ridge: 0.88, cirrus: '#ffffff', cirrusStrength: 0.15 },
    sunset: { near: '#8b758c', far: '#c1999c', ridge: 0.88, cirrus: '#ffc9a8', cirrusStrength: 0.28 },
    night: { near: '#26364f', far: '#2a3b57', ridge: 0.85, cirrus: '#64779b', cirrusStrength: 0.1 },
  },
  rain: {
    day: { near: '#4b5865', far: '#5d6b7b', ridge: 0.7, cirrus: '#a9b7c6', cirrusStrength: 0.05 },
    sunset: { near: '#4d4a53', far: '#665f66', ridge: 0.7, cirrus: '#c2a9a0', cirrusStrength: 0.05 },
    night: { near: '#111823', far: '#151e2b', ridge: 0.7, cirrus: '#6f83a3', cirrusStrength: 0.05 },
  },
};

const SNOWFLAKE_MOODS = {
  day: { color: '#ffffff', opacity: 0.9 },
  sunset: { color: '#ffe9d6', opacity: 0.86 },
  night: { color: '#b8d0f2', opacity: 0.78 },
};

const VALID_SEASONS = new Set(['spring', 'autumn', 'winter']);

// Subtle per-season clear-sky atmospheric, shadow-fill & Finger Lakes ridge grading
const SEASON_PROFILES = {
  autumn: {
    zenithTint: '#22539e', zenithWeight: 0.18,
    midTint: '#6e94c4', midWeight: 0.14,
    horizonTint: '#edd0a4', horizonWeight: 0.24,
    fogTint: '#edd0a4', fogWeight: 0.22,
    sunTint: '#ffd99e', sunWeight: 0.16,
    sunGlowTint: '#ffbe70', sunGlowWeight: 0.20,
    hemiSkyTint: '#a6b4d4', hemiSkyWeight: 0.22,
    hemiGroundTint: '#594b3b', hemiGroundWeight: 0.26,
    ridgeNearDay: '#734427', ridgeFarDay: '#b07b58',
    ridgeNearSunset: '#4d262b', ridgeFarSunset: '#9c5646',
    ridgeWeight: 0.58,
  },
  spring: {
    zenithTint: '#1666d6', zenithWeight: 0.20,
    midTint: '#5cb4eb', midWeight: 0.16,
    horizonTint: '#d2eef0', horizonWeight: 0.24,
    fogTint: '#d2eef0', fogWeight: 0.20,
    sunTint: '#fff9e6', sunWeight: 0.10,
    sunGlowTint: '#fff0c4', sunGlowWeight: 0.10,
    hemiSkyTint: '#b0dcff', hemiSkyWeight: 0.22,
    hemiGroundTint: '#4c6348', hemiGroundWeight: 0.26,
    ridgeNearDay: '#3e7356', ridgeFarDay: '#7fb3ad',
    ridgeNearSunset: '#36324d', ridgeFarSunset: '#7c6978',
    ridgeWeight: 0.52,
  },
  winter: {
    zenithTint: '#2d5488', zenithWeight: 0.30,
    midTint: '#7a9ec4', midWeight: 0.28,
    horizonTint: '#d8e6f4', horizonWeight: 0.34,
    fogTint: '#d8e6f4', fogWeight: 0.32,
    sunTint: '#e6f0ff', sunWeight: 0.26,
    sunGlowTint: '#dce9fa', sunGlowWeight: 0.24,
    hemiSkyTint: '#bdd8f2', hemiSkyWeight: 0.32,
    hemiGroundTint: '#8ea2b8', hemiGroundWeight: 0.38,
    ridgeNearDay: '#8a9eb5', ridgeFarDay: '#bacad9',
    ridgeNearSunset: '#7c6f88', ridgeFarSunset: '#b59ba6',
    ridgeWeight: 0.68,
  },
};

const TREE_SPECIES_MESH_NAMES = [
  ['maple', 'trees-maple-crowns'],
  ['elm', 'trees-elm-crowns'],
  ['ornamental', 'trees-ornamental-crowns'],
  ['hemlock', 'trees-hemlock-crowns'],
];

const SEASON_FOLIAGE_PALETTES = {
  autumn: {
    maple: ['#c82e24', '#dc5a1e', '#e39224', '#a82020'],
    elm: ['#d9a52e', '#c88b26', '#e2b646'],
    ornamental: ['#9e3a2e', '#b85a32', '#7c2430'],
    hemlock: ['#1f3a29', '#264531', '#1b3224'],
  },
  spring: {
    maple: ['#3f8c46', '#4fa150', '#357a3c', '#5eb058'],
    elm: ['#4b9846', '#5ba650', '#3e853c'],
    ornamentalBlossom: ['#f2c4d0', '#f5efe6', '#eab0c2'],
    ornamentalGreen: ['#58a152', '#498f46', '#62ab59'],
    hemlock: ['#2d5e3a', '#356b43', '#265232'],
  },
  winter: {
    maple: ['#9aa8b8', '#b6c4d2', '#8e9cad'],
    elm: ['#9aa8b8', '#b0bfd0', '#8b99aa'],
    ornamental: ['#a2b0bf', '#b6c4d2', '#92a0b0'],
    hemlock: ['#6d858c', '#7c969e', '#5e757c'],
  },
};

const LEAF_SEASON_PALETTES = {
  autumn: ['#c82e24', '#dc5a1e', '#e39224', '#d9721e', '#a82020'],
  spring: ['#f6cfd8', '#f9f3eb', '#efb8c7', '#fce3ea'],
};

const WEATHER_QUALITY_TIERS = {
  high: {
    shadowMapSize: 2048,
    shadowFrustumHalf: 120,
    shadowBiasScale: 0.90,
    shadowNormalBiasScale: 0.88,
    shadowDepthPad: 1.65,
    fogDensityScale: 0.90,
    horizonFadeStart: 920,
    horizonFadeEnd: 1320,
    particleScale: 1.0,
    showMotes: true,
    cloudUpdateInterval: 1,
    maxNightLights: 4,
  },
  med: {
    shadowMapSize: 1024,
    shadowFrustumHalf: 96,
    shadowBiasScale: 1.0,
    shadowNormalBiasScale: 1.0,
    shadowDepthPad: 1.85,
    fogDensityScale: 1.0,
    horizonFadeStart: 860,
    horizonFadeEnd: 1260,
    particleScale: 1.0,
    showMotes: true,
    cloudUpdateInterval: 2,
    maxNightLights: 4,
  },
  eco: {
    shadowMapSize: 512,
    shadowFrustumHalf: 76,
    shadowBiasScale: 1.25,
    shadowNormalBiasScale: 0.92,
    shadowDepthPad: 2.0,
    fogDensityScale: 1.32,
    horizonFadeStart: 760,
    horizonFadeEnd: 1180,
    particleScale: 0.5,
    showMotes: false,
    cloudUpdateInterval: 3,
    maxNightLights: 2,
  },
};

export class WeatherSystem {
  constructor(scene, terrain, campus) {
    this.scene = scene;
    this.terrain = terrain;
    this.campus = campus;

    this.weather = 'clear'; // 'clear' | 'rain' | 'winter'
    this.season = 'autumn'; // 'spring' | 'autumn' | 'winter'
    this._nonWinterSeason = 'autumn';
    this._explicitWinterSeason = false;
    this._treeCrownCache = null;
    this._appliedFoliageSeason = null;
    this._appliedLeafSeason = null;
    this.timeHours = TIME_PRESET_HOURS.sunset; // 0..24 continuous hours (18.75 = sunset default)
    this.timePreset = deriveTimePreset(this.timeHours); // 'day' | 'sunset' | 'night'
    this._currentSunPos = [-440, 108, -90];
    this._currentExposure = 1.05;
    this._adaptedExposure = 1.05;
    this._targetExposure = 1.05;
    this._gorgeFactor = 0;
    this._exposureSnapped = false;
    this._exposureState = { current: 1.05, target: 1.05, gorgeFactor: 0 };
    this._shadowStats = {
      mapSize: WEATHER_QUALITY_TIERS.med.shadowMapSize,
      frustumHalf: WEATHER_QUALITY_TIERS.med.shadowFrustumHalf,
      texelSize: (2 * WEATHER_QUALITY_TIERS.med.shadowFrustumHalf) / WEATHER_QUALITY_TIERS.med.shadowMapSize,
      bias: -0.00022,
      normalBias: 0.028,
      radius: 1.85,
      near: 40,
      far: 650,
    };
    this._atmosphereTelemetry = {
      weather: this.weather,
      season: this.season,
      timeHours: this.timeHours,
      timeLabel: deriveTimeLabel(this.timeHours),
      rainWetness: 0,
      sunShaftStrength: 0,
      rainbowStrength: 0,
      solarHaloStrength: 0,
      groundBounceWarmth: 0,
      lightningStrength: 0,
      cloudDapple: 1.0,
      valleyMistOpacity: 0,
      fogAltitudeScale: 1.0,
      weatherTransition: 0,
      stormCloudDarkening: 0,
      moonRimGlow: 0,
      moonHorizonGlow: 0,
      ridgeAlpenglow: 0,
    };
    this._weatherWeights = {
      clear: this.weather === 'clear' ? 1 : 0,
      rain: this.weather === 'rain' ? 1 : 0,
      winter: this.weather === 'winter' ? 1 : 0,
    };
    this._targetWeatherWeights = {
      clear: this._weatherWeights.clear,
      rain: this._weatherWeights.rain,
      winter: this._weatherWeights.winter,
    };
    this._rainbowStrength = 0;
    this._solarHaloStrength = 0;
    this._groundBounceWarmth = 0;
    this._stormCloudDarkening = 0;
    this._moonRimGlow = 0;
    this._moonHorizonGlow = 0;
    this._ridgeAlpenglow = 0;
    const initClockMin = Math.round(normalizeHours(this.timeHours) * 60) % 1440;
    const initClockStr = formatHoursClock(this.timeHours);
    this._cachedClockMinute = initClockMin;
    this._cachedClockStr = initClockStr;
    this._stateObj = {
      weather: this.weather,
      season: this.season,
      timePreset: this.timePreset,
      clock: initClockStr,
      isNight: this.timePreset === 'night',
      timeHours: this.timeHours,
      timeOfDay: this.timeHours / 24,
      timeLabel: deriveTimeLabel(this.timeHours),
      duskEmissiveCurve: 0,
    };
    this._keyframePair = { a: null, b: null, t: 0 };
    this._duskEmissiveCurve = 0;
    this._realNightLights = [];
    this._nightEmitters = [];
    this._nightEmitterSet = new Set();
    this._syncedNightLightCount = 0;
    this._tmpEmitterPos = new THREE.Vector3();
    this._envKeyBucket = -1;
    this._envKeyWeather = '';
    this._envKeySeason = '';
    this._envKeyPreset = '';
    this._envKeyTier = '';
    this._envKeyStr = '';
    this._appliedEnvBucket = -1;
    this._appliedEnvWeather = '';
    this._appliedEnvSeason = '';
    this._appliedEnvPreset = '';
    this._appliedEnvTier = '';
    this._nightLightScratch = [];
    this._valleyMistOpacity = 0;
    this._currentEnvIntensity = 0.85;
    this._lastPmremAt = 0;
    this._pendingEnvFinalize = false;
    this._cZenith = new THREE.Color();
    this._cMid = new THREE.Color();
    this._cHorizon = new THREE.Color();
    this._cFog = new THREE.Color();
    this._cSunGlow = new THREE.Color();
    this._cSun = new THREE.Color();
    this._cHemiSky = new THREE.Color();
    this._cHemiGround = new THREE.Color();
    this._cTmp = new THREE.Color();
    this._cTmp2 = new THREE.Color();
    this._cTmp3 = new THREE.Color();
    this._cValleyMist = new THREE.Color();
    this._cMistRim = new THREE.Color();
    this._cMoonMistTint = new THREE.Color('#a8c4ec');
    this._cAlpenglowDawn = new THREE.Color('#e88f8e');
    this._cAlpenglowDusk = new THREE.Color('#eb866e');
    this._cPavementSheen = new THREE.Color();
    this._cPavementNight = new THREE.Color('#476a9e');
    this._cClear = new THREE.Color();
    this._cRain = new THREE.Color();
    this._cWinter = new THREE.Color();
    this._cBlendA = new THREE.Color();
    this._cBlendB = new THREE.Color();
    this._cBlendC = new THREE.Color();
    this._moodWeights = { dayW: 0, twilightW: 1, nightW: 0 };
    // Smooth dynamic rain wetness state (soak-in & post-rain evaporation)
    this._rainWetness = 0;
    this._rainActive = 0;
    this._targetRainWetness = 0;
    this._appliedTerrainWetness = -1;
    this._initialApplyDone = false;
    this._pavementUniforms = null;
    this._fireflyUniforms = null;
    this.fireflyCount = 260;
    this.fireflyMesh = null;
    // Non-strobing rainstorm sheet-lightning state (0 PointLights/SpotLights/RectAreaLights)
    this._lightningCooldown = 16 + Math.random() * 14;
    this._lightningAge = -1;
    this._lightningDuration = 0.24;
    this._lightningStrength = 0;
    this._thunderTimer = -1;
    this._thunderIntensity = 0;
    this._lightningActive = false;
    this._postFxProfile = { bloomStrength: 0.22, bloomRadius: 0.45, bloomThreshold: 0.94 };
    this._bloomTarget = { strength: 0.22, radius: 0.45, threshold: 0.94 };
    this._smoothedBloomStrength = 0.22;
    this._bloomSnapped = false;
    this._baseBloomStrength = 0.22;
    this._baseSkyMid = new THREE.Color();
    this._baseSkyHorizon = new THREE.Color();
    this._baseHemiIntensity = 1.0;
    this._baseSunIntensity = 1.0;
    this._baseSunColor = new THREE.Color('#ff9648');
    this._dappleWarmColor = new THREE.Color('#fff5df');
    this._dappleCoolColor = new THREE.Color('#dce9ff');
    this._cloudDapple = 1.0;
    this._cloudMottleOffset = new THREE.Vector2(0, 0);
    this._baseCloudEmissiveIntensity = 0.28;
    this._lightningTint = new THREE.Color('#c4d8f5');
    this._qualityTier = 'med'; // 'high' | 'med' | 'eco'
    this._shadowFrustumHalf = WEATHER_QUALITY_TIERS.med.shadowFrustumHalf;
    this._baseFogDensity = 0.00058;
    this._fogAltClearT = 0;
    this._cloudFrame = 0;
    this.nightLights = [];
    this._sunDir = new THREE.Vector3();
    this._worldUp = new THREE.Vector3(0, 1, 0);
    this._altUp = new THREE.Vector3(0, 0, 1);
    this._lightRight = new THREE.Vector3();
    this._lightUp = new THREE.Vector3();
    this._shadowFocus = new THREE.Vector3();
    this._snappedTarget = new THREE.Vector3();
    this._snappedTexelR = NaN;
    this._snappedTexelU = NaN;
    this._snappedTexelD = NaN;
    this._snappedSunDirX = NaN;
    this._snappedSunDirY = NaN;
    this._snappedSunDirZ = NaN;
    this._snappedSunDist = NaN;
    this._snappedTexelSize = NaN;
    this._renderer = null;
    this._pmremGenerator = null;
    this._envScene = null;
    this._envCache = new Map();
    this._envCrossfadeKeys = new Set();
    this._appliedEnvKey = null;

    // Lights (zero extra PointLights; 1 HemisphereLight + 1 DirectionalLight)
    this.hemi = new THREE.HemisphereLight('#f0b29e', '#5c5356', 1.38);
    scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight('#ff9648', 3.15);
    this.sun.castShadow = true;
    const initShadowCfg = WEATHER_QUALITY_TIERS[this._qualityTier] || WEATHER_QUALITY_TIERS.med;
    this.sun.shadow.mapSize.set(initShadowCfg.shadowMapSize, initShadowCfg.shadowMapSize);
    this.sun.shadow.camera.near = 40;
    this.sun.shadow.camera.far = 650;
    const d = initShadowCfg.shadowFrustumHalf;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.00022;
    this.sun.shadow.normalBias = 0.028;
    this.sun.shadow.radius = 1.85;
    scene.add(this.sun);
    scene.add(this.sun.target);

    // Procedural atmospheric gradient sky dome (inside camera.far = 1400)
    this.skyDome = this._createSkyDome();
    scene.add(this.skyDome);

    // Stars dome (r = 1160 so it renders cleanly inside camera.far = 1400)
    this.stars = this._createStars();
    scene.add(this.stars);

    // Visible glowing 3D Sun/Moon + layered atmospheric corona halo
    this.celestialGroup = this._createSunAndHalo();
    scene.add(this.celestialGroup);

    // Drifting sunlit 3D Ithaca cumulus clouds
    this.cloudGroup = this._createClouds();
    scene.add(this.cloudGroup);

    // Rain particles
    this.rainCount = 2600;
    this._activeRainCount = this.rainCount;
    this.rainMesh = this._createRain();
    this.rainMesh.visible = false;
    scene.add(this.rainMesh);

    // Snow particles (soft circular snowflake sprites)
    this.snowCount = 2400;
    this._activeSnowCount = this.snowCount;
    this.snowMesh = this._createSnow();
    this.snowMesh.visible = false;
    scene.add(this.snowMesh);

    // Floating golden-hour / clear-sky atmospheric motes around the player
    this.moteCount = 360;
    this._activeMoteCount = this.moteCount;
    this.moteMesh = this._createAtmosphereMotes();
    scene.add(this.moteMesh);

    // Seasonal drifting autumn leaves / spring blossom petals (1 draw call)
    this.leafCount = 420;
    this._activeLeafCount = this.leafCount;
    this.leafMesh = this._createSeasonalLeaves();
    scene.add(this.leafMesh);

    // Dusk/night bioluminescent fireflies over Beebe Lake, Botanic Gardens, Arts Quad & gorge rims (1 draw call)
    this.fireflyMesh = this._createFireflies();
    if (this.fireflyMesh) scene.add(this.fireflyMesh);

    // Rain-slick puddle roughness, Fresnel sky sheen & raindrop ripples on campus roads and paths
    this._patchWetPavementMaterials();
    this.terrain?.patchTreeCanopyWind?.(this.campus?.foliageMat);

    this.apply();
  }

  _makeRadialSpriteTexture(stops, size = 128) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const half = size * 0.5;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    for (const [offset, color] of stops) {
      grad.addColorStop(offset, color);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _makeHorizontalFlareTexture(width = 256, height = 64) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(width, height);
    for (let y = 0; y < height; y++) {
      const ny = ((y + 0.5) / height) * 2 - 1;
      const edgeY = Math.max(0, 1 - ny * ny);
      for (let x = 0; x < width; x++) {
        const nx = ((x + 0.5) / width) * 2 - 1;
        const edgeX = Math.max(0, 1 - nx * nx);
        const core = Math.exp(-nx * nx * 16.0) * Math.exp(-ny * ny * 6.5) * 0.52;
        const streak = Math.exp(-nx * nx * 4.8) * Math.exp(-ny * ny * 18.0) * 0.85;
        const a = Math.min(1, (core + streak) * edgeX * edgeY);
        const warm = Math.min(1, Math.abs(nx) * 0.65 + Math.abs(ny) * 0.35);
        const i = (y * width + x) * 4;
        img.data[i] = 255;
        img.data[i + 1] = Math.round(252 - warm * 54);
        img.data[i + 2] = Math.round(236 - warm * 120);
        img.data[i + 3] = Math.round(a * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createSkyDome() {
    const geo = new THREE.SphereGeometry(1260, 32, 18);
    this.skyUniforms = {
      uZenithColor: { value: new THREE.Color('#2868bd') },
      uMidColor: { value: new THREE.Color('#5b9ee0') },
      uHorizonColor: { value: new THREE.Color('#c8e1f6') },
      uGroundColor: { value: new THREE.Color('#8eaac2') },
      uSunDir: { value: new THREE.Vector3(0.5, 0.7, 0.3).normalize() },
      uSunGlowColor: { value: new THREE.Color('#fff2cf') },
      uSunGlowStrength: { value: 0.28 },
      uSunShaftStrength: { value: 0.0 },
      uHorizonWarmth: { value: 0.0 },
      uAltitudeNorm: { value: 0.0 },
      uAntiSolarStrength: { value: 0.0 },
      uTime: { value: 0.0 },
      uCirrusColor: { value: new THREE.Color('#ffb184') },
      uCirrusStrength: { value: 0.42 },
      uCloudDeckStrength: { value: 0.34 },
      uCloudDeckColor: { value: new THREE.Color('#ffc89e') },
      uCloudShadowColor: { value: new THREE.Color('#4e3b5e') },
      uNightBandStrength: { value: 0.0 },
      uMoonSheen: { value: 0.0 },
      uMoonHorizonGlow: { value: 0.0 },
      uMoonHaloBoost: { value: 1.0 },
      uSolarHaloStrength: { value: 0.0 },
      uRidgeColorNear: { value: new THREE.Color('#33263f') },
      uRidgeColorFar: { value: new THREE.Color('#80505f') },
      uRidgeStrength: { value: 0.94 },
      uRidgeAlpenglowColor: { value: new THREE.Color('#eb866e') },
      uRidgeAlpenglowStrength: { value: 0.0 },
      uRainbowStrength: { value: 0.0 },
      uStormDarken: { value: 0.0 },
      uLightningStrength: { value: 0.0 },
      uLightningDir: { value: new THREE.Vector3(-0.62, 0.24, -0.75).normalize() },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenithColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uGroundColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunGlowColor;
        uniform float uSunGlowStrength;
        uniform float uSunShaftStrength;
        uniform float uHorizonWarmth;
        uniform float uAltitudeNorm;
        uniform float uAntiSolarStrength;
        uniform float uTime;
        uniform vec3 uCirrusColor;
        uniform float uCirrusStrength;
        uniform float uCloudDeckStrength;
        uniform vec3 uCloudDeckColor;
        uniform vec3 uCloudShadowColor;
        uniform float uNightBandStrength;
        uniform float uMoonSheen;
        uniform float uMoonHorizonGlow;
        uniform float uMoonHaloBoost;
        uniform float uSolarHaloStrength;
        uniform vec3 uRidgeColorNear;
        uniform vec3 uRidgeColorFar;
        uniform float uRidgeStrength;
        uniform vec3 uRidgeAlpenglowColor;
        uniform float uRidgeAlpenglowStrength;
        uniform float uRainbowStrength;
        uniform float uStormDarken;
        uniform float uLightningStrength;
        uniform vec3 uLightningDir;
        varying vec3 vWorldDir;

        float skyHash(vec2 c) {
          vec3 q = fract(vec3(c.xyx) * 0.1031);
          q += dot(q, q.yzx + 33.33);
          return fract((q.x + q.y) * q.z);
        }

        float skyNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(skyHash(i), skyHash(i + vec2(1.0, 0.0)), f.x),
            mix(skyHash(i + vec2(0.0, 1.0)), skyHash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        vec2 cirrusWisps(vec3 dir) {
          vec2 p = dir.xz / max(dir.y, 0.14) + vec2(uTime * 0.0052, uTime * 0.0019);
          p = mat2(0.88, 0.47, -0.47, 0.88) * p;
          float shearA = skyNoise(p * 0.42 + vec2(1.7, 3.1)) - 0.5;
          float shearB = skyNoise(p * 0.85 + vec2(7.3, -2.4) + vec2(uTime * 0.0012, 0.0)) - 0.5;

          // Wind-sheared high-altitude cirrus fibratus filament bands
          vec2 fibUv = vec2(p.x * 0.48 + shearA * 0.65, p.y * 2.85 + shearA * 2.2 + p.x * 0.28);
          float fib1 = skyNoise(fibUv);
          float fib2 = skyNoise(fibUv * vec2(2.3, 3.1) + vec2(11.7, 4.3) + shearB * 0.9);
          float fibRidge = 1.0 - abs(fib1 * 2.0 - 1.0);
          float fibratus = smoothstep(0.46, 0.88, fibRidge * 0.58 + fib2 * 0.42);

          // Finer domain-warped mare's-tail (cirrus uncinus) curls
          float hookWarp = sin(p.x * 1.35 + shearA * 4.2) * 0.45 + shearB * 1.4;
          vec2 uncinusUv = vec2(
            p.x * 1.05 + hookWarp * 0.72 + uTime * 0.0015,
            p.y * 4.10 + hookWarp * 1.85 - p.x * 0.18
          );
          float unc1 = skyNoise(uncinusUv);
          float unc2 = skyNoise(uncinusUv * vec2(2.6, 2.2) + vec2(19.4, 8.2));
          float uncStreak = smoothstep(0.50, 0.90, unc1 * 0.60 + unc2 * 0.40);

          float macroPatch = smoothstep(0.28, 0.74, skyNoise(p * 0.34 + vec2(4.2, -1.8)));
          float subPatch = smoothstep(0.32, 0.78, skyNoise(p * 0.72 + vec2(-6.1, 9.4) + shearA * 0.8));
          float density = clamp((fibratus * 0.68 + uncStreak * 0.52) * macroPatch * (0.48 + 0.52 * subPatch), 0.0, 1.0);
          float crest = smoothstep(0.36, 0.84, fib1 * 0.55 + unc2 * 0.45);
          return vec2(density, crest);
        }

        // Lower-altitude drifting altocumulus/stratocumulus deck (returns vec2(alpha, opticalThickness))
        vec2 altocumulusLayer(vec3 dir) {
          vec2 p = dir.xz / max(dir.y + 0.06, 0.14) + vec2(uTime * 0.013, -uTime * 0.0042);
          p = mat2(0.94, -0.34, 0.34, 0.94) * p;
          float warpX = skyNoise(p * 0.55 + vec2(2.3, 7.1)) - 0.5;
          float warpY = skyNoise(p * 0.55 + vec2(8.7, 1.9)) - 0.5;
          vec2 q = p * 0.95 + vec2(warpX, warpY) * 1.15;
          float f1 = skyNoise(q * 1.25);
          float f2 = skyNoise(q * 2.65 + vec2(5.4, 3.1));
          float f3 = skyNoise(q * 5.4 + vec2(11.2, 8.6));
          float density = f1 * 0.54 + f2 * 0.31 + f3 * 0.15;
          float cells = smoothstep(0.42, 0.78, density);
          float coverage = smoothstep(0.28, 0.72, skyNoise(p * 0.34 + vec2(9.1, 4.7)));
          float alpha = cells * (0.45 + 0.55 * coverage);
          float thickness = smoothstep(0.50, 0.84, density);
          return vec2(alpha, thickness);
        }

        // Horizon ridges: 3 layered Finger Lakes silhouettes using integer azimuth harmonics for seamless wrap at +-PI
        vec3 blendRidges(vec3 col, vec3 dir, vec3 sunNorm) {
          float h = dir.y;
          float hEff = h + uAltitudeNorm * 0.028;
          if (h > 0.085) return col;
          vec2 flatDir = normalize(dir.xz + vec2(1e-5, 0.0));
          float az = atan(dir.z, dir.x);
          float basin = smoothstep(0.80, 0.99, dot(flatDir, vec2(-0.565, -0.825)));
          float west = smoothstep(-0.2, 0.8, dot(flatDir, vec2(-0.86, 0.51)));
          float distantTop = 0.032 + 0.011 * west
            + 0.0055 * sin(az * 2.0 + 1.3) + 0.0038 * sin(az * 5.0 + 0.4) + 0.0018 * sin(az * 11.0 + 2.9);
          float farTop = 0.021 + 0.013 * west
            + 0.0060 * sin(az * 3.0 + 0.6) + 0.0042 * sin(az * 7.0 + 2.1) + 0.0020 * sin(az * 16.0 + 4.0);
          float nearTop = 0.005 + 0.019 * west
            + 0.0050 * sin(az * 4.0 + 3.4) + 0.0036 * sin(az * 9.0 + 0.9) + 0.0014 * sin(az * 23.0 + 1.3)
            + 0.0006 * sin(az * 71.0);
          distantTop *= 1.0 - 0.50 * basin;
          farTop *= 1.0 - 0.62 * basin;
          nearTop = mix(nearTop, -0.012, basin * 0.85);

          vec2 sunFlat = normalize(sunNorm.xz + vec2(1e-5, 0.0));
          float sunDot = max(dot(flatDir, sunFlat), 0.0);
          float sunFacing = pow(sunDot, 9.0);
          float sunSide = pow(sunDot, 2.5);
          float moonFacing = pow(sunDot, 5.0);
          float moonSide = pow(sunDot, 1.8);
          float moonWideAz = pow(sunDot, 1.15);
          float moonHorizonClamped = clamp(uMoonHorizonGlow, 0.0, 1.0);
          vec3 rim = uSunGlowColor * uSunGlowStrength * sunFacing;
          vec3 moonRimTint = mix(vec3(0.58, 0.74, 0.98), vec3(0.86, 0.78, 0.66), moonHorizonClamped * 0.72);
          vec3 moonRim = moonRimTint * uMoonSheen * (0.26 + 0.74 * moonFacing);
          vec3 warmHazeCol = mix(uHorizonColor, uSunGlowColor, clamp(uHorizonWarmth * (0.45 + 0.45 * sunSide), 0.0, 0.68));
          vec3 moonMistTint = mix(vec3(0.54, 0.70, 0.95), vec3(0.86, 0.78, 0.66), moonHorizonClamped * 0.78);
          float moonMistMix = clamp(
            uMoonSheen * (0.30 + 0.42 * moonSide) + moonHorizonClamped * (0.14 + 0.22 * moonWideAz),
            0.0,
            0.64
          );
          vec3 mistHazeCol = mix(
            warmHazeCol,
            mix(uHorizonColor, moonMistTint, 0.42 + 0.14 * moonHorizonClamped),
            moonMistMix
          );

          float distantMask = 1.0 - smoothstep(distantTop - 0.0013, distantTop + 0.0013, hEff);
          float farMask = 1.0 - smoothstep(farTop - 0.0011, farTop + 0.0011, hEff);
          float nearMask = 1.0 - smoothstep(nearTop - 0.0011, nearTop + 0.0011, hEff);
          float alpenglowStr = clamp(uRidgeAlpenglowStrength, 0.0, 1.0);
          float alpenglowAz = 1.0 - 0.55 * sunDot;
          float distantAlpenglowCrest = exp(-max(distantTop - hEff, 0.0) * 115.0);
          float farAlpenglowCrest = exp(-max(farTop - hEff, 0.0) * 130.0);
          vec3 alpenglowDistant = uRidgeAlpenglowColor * alpenglowStr * alpenglowAz * (0.10 + 0.30 * distantAlpenglowCrest);
          vec3 alpenglowFar = uRidgeAlpenglowColor * alpenglowStr * alpenglowAz * (0.06 + 0.20 * farAlpenglowCrest);
          vec3 alpenglowHazeCol = mix(mistHazeCol, uRidgeAlpenglowColor, clamp(alpenglowStr * alpenglowAz * 0.42, 0.0, 0.45));
          vec3 distantCol = mix(uRidgeColorFar, mistHazeCol, 0.56)
            + rim * (0.14 + 0.24 * exp(-max(distantTop - hEff, 0.0) * 135.0))
            + moonRim * (0.06 + 0.20 * exp(-max(distantTop - hEff, 0.0) * 145.0))
            + alpenglowDistant;
          vec3 farCol = mix(uRidgeColorFar, uHorizonColor, 0.22)
            + rim * (0.16 + 0.30 * exp(-max(farTop - hEff, 0.0) * 150.0))
            + moonRim * (0.08 + 0.24 * exp(-max(farTop - hEff, 0.0) * 160.0))
            + alpenglowFar;
          vec3 nearCol = uRidgeColorNear
            + rim * (0.07 + 0.20 * exp(-max(nearTop - hEff, 0.0) * 190.0))
            + moonRim * (0.04 + 0.16 * exp(-max(nearTop - hEff, 0.0) * 200.0));
          // Layered aerial-perspective valley haze between distant, far, and near Finger Lakes ridges
          float footHaze = smoothstep(0.012, -0.075, h);
          float farValleyMist = exp(-max(hEff - (farTop - 0.016), 0.0) * 85.0) * (0.20 + 0.38 * uHorizonWarmth + 0.24 * uMoonSheen + 0.16 * moonHorizonClamped * (0.35 + 0.65 * moonWideAz) + 0.18 * alpenglowStr * alpenglowAz);
          float nearValleyMist = exp(-max(hEff - (nearTop - 0.010), 0.0) * 105.0) * (0.14 + 0.32 * uHorizonWarmth + 0.18 * uMoonSheen);
          distantCol = mix(distantCol, alpenglowHazeCol, clamp(footHaze * 0.38 + farValleyMist * 0.55, 0.0, 0.85));
          farCol = mix(farCol, mix(mistHazeCol, alpenglowHazeCol, 0.55), clamp(footHaze * 0.50 + nearValleyMist * 0.60, 0.0, 0.85));
          nearCol = mix(nearCol, mix(uHorizonColor, mistHazeCol, 0.45), footHaze * 0.62);
          col = mix(col, distantCol, distantMask * uRidgeStrength * 0.86);
          col = mix(col, alpenglowHazeCol, distantMask * farValleyMist * 0.36 * uRidgeStrength);
          col = mix(col, farCol, farMask * uRidgeStrength);
          col = mix(col, mistHazeCol, farMask * nearValleyMist * 0.30 * uRidgeStrength);
          col = mix(col, nearCol, nearMask * uRidgeStrength);
          // Below-horizon valley mist band merges seamlessly into uHorizonColor with soft silver-blue lunar veil at night
          float valleyMist = 1.0 - smoothstep(-0.09, 0.015, h);
          vec3 valleyBandCol = uHorizonColor;
          if (uMoonSheen > 0.002) {
            float lunarVeil = clamp(
              uMoonSheen * (0.22 + 0.34 * moonSide + 0.14 * basin) + moonHorizonClamped * (0.10 + 0.18 * moonWideAz),
              0.0,
              0.58
            );
            valleyBandCol = mix(uHorizonColor, min(uHorizonColor + moonMistTint * 0.34, vec3(0.74)), lunarVeil);
          }
          vec3 ridgeOut = mix(col, valleyBandCol, valleyMist * 0.85);
          if (uMoonSheen > 0.002) {
            float outLuma = dot(ridgeOut, vec3(0.2126, 0.7152, 0.0722));
            float nightCap = mix(0.86, 0.78, clamp(uMoonSheen, 0.0, 1.0));
            if (outLuma > nightCap) {
              ridgeOut *= nightCap / max(outLuma, 1e-4);
            }
          }
          return ridgeOut;
        }

        ${SKY_COMMON_GLSL}
        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = dir.y;
          vec3 col;
          if (h >= 0.0) {
            col = skyElevationGradient(h);
          } else {
            float tg = smoothstep(0.0, -0.35, h);
            col = mix(uHorizonColor, uGroundColor, tg);
          }

          float horizonHaze = exp(-abs(h) * 14.0) * 0.12;
          col = mix(col, uHorizonColor * 1.05, horizonHaze);

          vec3 sunNorm = normalize(uSunDir);
          float sunCos = max(dot(dir, sunNorm), 0.0);
          float horizonBoost = 1.0 - smoothstep(0.0, 0.55, max(h, 0.0));
          float wideScatter = pow(sunCos, 4.0) * (0.35 + 0.65 * horizonBoost);
          float tightScatter = pow(sunCos, 28.0) * 0.55;
          vec3 baseScatter = uSunGlowColor * uSunGlowStrength * (wideScatter + tightScatter);

          // Mie horizon warmth band & forward-scattered apricot/amber aureole
          vec2 flatDir = normalize(dir.xz + vec2(1e-5, 0.0));
          vec2 sunFlat = normalize(sunNorm.xz + vec2(1e-5, 0.0));
          float lowSunGate = 1.0 - smoothstep(0.08, 0.48, sunNorm.y);
          float mieWarmth = mieHorizonWarmth(h, flatDir, sunFlat);
          float solarAureole = (pow(sunCos, 96.0) * 0.48 + pow(sunCos, 16.0) * 0.24) * lowSunGate * uHorizonWarmth;
          vec3 warmScatterTint = mieWarmTint(sunNorm.y);
          vec3 skyScatter = baseScatter + warmScatterTint * (mieWarmth + solarAureole);

          col = skySoftShoulder(col + skyScatter);

          // Procedural crepuscular sun-shafts fanning over the Finger Lakes ridges (blended before blendRidges)
          if (uSunShaftStrength > 0.002 && sunCos > 0.15) {
            vec3 refUp = abs(sunNorm.y) > 0.99 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
            vec3 shaftRight = normalize(cross(refUp, sunNorm));
            vec3 shaftUp = cross(sunNorm, shaftRight);
            float rayAngle = atan(dot(dir, shaftUp), dot(dir, shaftRight));
            float r7 = 0.5 + 0.5 * sin(rayAngle * 7.0 + uTime * 0.045);
            float r13 = 0.5 + 0.5 * sin(rayAngle * 13.0 - uTime * 0.032 + 1.4);
            float r23 = 0.5 + 0.5 * sin(rayAngle * 23.0 + uTime * 0.021 + 2.7);
            float rays = pow(r7 * 0.45 + r13 * 0.35 + r23 * 0.20, 2.2);
            float shaftAz = atan(dir.z, dir.x);
            float ridgeProfile = 0.5 + 0.5 * (
              sin(shaftAz * 4.0 + 3.4) * 0.50 +
              sin(shaftAz * 9.0 + 0.9) * 0.32 +
              sin(shaftAz * 16.0 + 4.0) * 0.18
            );
            float ridgeGap = 0.42 + 0.58 * (1.0 - smoothstep(0.32, 0.78, ridgeProfile));
            float shaftGate = pow(sunCos, 5.5) * smoothstep(-0.02, 0.08, h) * (1.0 - smoothstep(0.24, 0.56, h)) * ridgeGap;
            col += uSunGlowColor * rays * shaftGate * uSunShaftStrength;
          }

          col = antiTwilightArch(col, dir, sunNorm);

          // Subtle Cayuga zenith Milky Way galactic dust band on clear nights
          if (uNightBandStrength > 0.002 && h > 0.05) {
            vec3 galNormal = normalize(vec3(0.58, 0.36, -0.73));
            vec3 galU = normalize(cross(vec3(0.0, 1.0, 0.0), galNormal));
            vec3 galV = cross(galNormal, galU);
            float galLat = abs(dot(dir, galNormal));
            float bandEnv = exp(-galLat * galLat * 22.0) * smoothstep(0.06, 0.34, h);
            vec2 gUv = vec2(dot(dir, galU), dot(dir, galV)) * 4.2;
            float gCloud = skyNoise(gUv) * 0.58 + skyNoise(gUv * 2.3 + vec2(6.1, 2.8)) * 0.42;
            float gRift = smoothstep(0.38, 0.76, skyNoise(gUv * 2.8 + vec2(13.4, 7.9))) * exp(-galLat * galLat * 88.0);
            float gGlow = bandEnv * smoothstep(0.28, 0.82, gCloud) * (1.0 - 0.62 * gRift);
            vec3 galCol = mix(vec3(0.30, 0.42, 0.68), vec3(0.68, 0.74, 0.88), smoothstep(0.45, 0.85, gCloud));
            col += galCol * gGlow * uNightBandStrength;
          }

          // Cool silver-indigo moonlight inner corona, low-elevation pearl-amber horizon glow & 22-degree ice halo
          if (uMoonSheen > 0.002) {
            float moonInner = pow(sunCos, 32.0) * 0.20 + pow(sunCos, 9.0) * 0.10;
            float moonGlow = moonInner * (0.44 + 0.56 * horizonBoost);
            float haloDelta = sunCos - 0.927;
            float halo22 = exp(-(haloDelta * haloDelta) / 0.00055) * 0.095 * uMoonHaloBoost * smoothstep(-0.02, 0.12, h);
            float moonAz = max(dot(flatDir, sunFlat), 0.0);
            float moonHorizonW = clamp(uMoonHorizonGlow, 0.0, 1.0);
            float moonHorizon = exp(-abs(h - 0.012) * 12.0) * pow(moonAz, 2.0) * 0.12;
            float moonRiseExtinction = exp(-abs(h - 0.018) * 9.5) * pow(moonAz, 1.55) * 0.14 * moonHorizonW;
            vec3 moonHorizonCol = mix(vec3(0.56, 0.72, 0.98), vec3(0.86, 0.78, 0.66), moonHorizonW);
            col += vec3(0.56, 0.72, 0.98) * moonGlow * uMoonSheen;
            col += moonHorizonCol * (moonHorizon * uMoonSheen + moonRiseExtinction);
            col += vec3(0.68, 0.80, 0.98) * halo22 * uMoonSheen;
          }

          if (h > 0.045 && uCirrusStrength > 0.002) {
            vec2 cirrus = cirrusWisps(dir);
            float cirrusEnv = smoothstep(0.05, 0.24, h) * (1.0 - smoothstep(0.86, 1.0, h) * 0.18);
            float wisps = cirrus.x * cirrusEnv;
            vec3 coolUnderside = mix(uCirrusColor * 0.76, mix(uMidColor, uZenithColor, 0.35), 0.34);
            vec3 wispCol = mix(coolUnderside, uCirrusColor * 1.12, cirrus.y);
            float fwdTight = pow(sunCos, 6.0);
            float fwdBroad = pow(sunCos, 2.2);
            float warmBias = clamp(0.35 + uHorizonWarmth * 0.95, 0.35, 1.0);
            vec3 sunRimTint = mix(uCirrusColor, uSunGlowColor, warmBias);
            float rimWeight = (fwdTight * 0.62 + fwdBroad * 0.28) * (0.45 + 0.55 * cirrus.y);
            wispCol += sunRimTint * rimWeight * (0.65 + uHorizonWarmth * 0.85);
            wispCol += vec3(0.66, 0.81, 1.0) * (pow(sunCos, 4.0) * 0.42 + 0.14 * cirrus.y) * uMoonSheen;
            col = mix(col, wispCol, clamp(wisps * uCirrusStrength, 0.0, 0.92));
          }

          // Lower-altitude altocumulus/stratocumulus deck with cool underside & forward-scattered silver-lining
          if (h > 0.03 && uCloudDeckStrength > 0.002) {
            vec2 alto = altocumulusLayer(dir);
            float deckMask = alto.x * smoothstep(0.04, 0.22, h) * (1.0 - smoothstep(0.84, 0.99, h) * 0.25);
            vec3 coolUnder = mix(uCloudShadowColor, uZenithColor, 0.38);
            float stormBellyMix = mix(0.62, 0.80, uStormDarken);
            vec3 deckCol = mix(uCloudDeckColor, coolUnder, alto.y * stormBellyMix);
            vec3 stormSlate = mix(vec3(0.14, 0.19, 0.27), uCloudShadowColor * 0.92, 0.45);
            deckCol = mix(deckCol, stormSlate, uStormDarken * (0.18 + 0.24 * alto.y));
            float silverDamp = 1.0 - uStormDarken * 0.68;
            float silverLining = (pow(sunCos, 6.0) * 0.65 + pow(sunCos, 2.5) * 0.35) * (1.0 - alto.y * 0.55) * silverDamp;
            deckCol += uSunGlowColor * (uSunGlowStrength * 0.85 + 0.18) * silverLining;
            deckCol += vec3(0.56, 0.72, 0.96) * pow(sunCos, 4.0) * uMoonSheen * 0.35 * (1.0 - alto.y * 0.5);
            col = mix(col, deckCol, clamp(deckMask * uCloudDeckStrength, 0.0, 0.88));
          }
          // Sun-lit shafts, cirrus and deck stack on top of the knee: hold them under bloomThreshold at twilight & night
          col = mix(col, lumaShoulder(col, 0.80, 0.90), clamp(uHorizonWarmth * 2.5, 0.0, 1.0));
          if (uMoonSheen > 0.002) {
            col = lumaShoulder(col, 0.76, 0.84);
          }

          // Localized distant storm-cell sheet-lightning cloud-scatter lobe (0 dynamic lights)
          if (uLightningStrength > 0.002 && h > 0.01) {
            vec3 lDir = normalize(uLightningDir);
            float lCos = max(dot(dir, lDir), 0.0);
            float broadGlow = pow(lCos, 5.0);
            float tightCore = pow(lCos, 22.0);
            vec2 stormCloud = altocumulusLayer(dir);
            float cloudMod = 0.35 + 0.65 * (stormCloud.x * 0.60 + stormCloud.y * 0.40);
            float elevGate = smoothstep(0.01, 0.14, h) * (1.0 - smoothstep(0.38, 0.72, h));
            float lobe = (broadGlow * 0.52 + tightCore * 0.68) * cloudMod * elevGate;
            vec3 flashCol = mix(
              vec3(0.56, 0.66, 0.95),
              vec3(0.84, 0.90, 1.0),
              clamp(tightCore * 0.85 + stormCloud.y * 0.25, 0.0, 1.0)
            );
            col += flashCol * lobe * uLightningStrength;
          }
          // Subtle post-rain Ithaca rainbow arc around the 42-deg anti-solar cone (occluded by horizon ridges)
          if (uRainbowStrength > 0.002 && h > 0.0) {
            float rbCos = dot(dir, -sunNorm);
            // Primary bow centered near cos(42 deg) = 0.743 (red outer -> violet inner)
            float rbBand = (rbCos - 0.736) / 0.028;
            float rbEnv = exp(-pow((rbCos - 0.747) / 0.0155, 2.0));
            float rCh = smoothstep(-0.08, 0.24, rbBand) * (1.0 - smoothstep(0.36, 0.68, rbBand));
            float gCh = smoothstep(0.18, 0.48, rbBand) * (1.0 - smoothstep(0.62, 0.88, rbBand));
            float bCh = smoothstep(0.46, 0.74, rbBand) * (1.0 - smoothstep(0.86, 1.12, rbBand));
            vec3 primarySpec = vec3(
              rCh * 1.05 + bCh * 0.22,
              gCh * 0.96 + rCh * 0.16,
              bCh * 1.05 + gCh * 0.12
            ) * rbEnv;
            // Faint 51-deg secondary bow (cos(51 deg) ~= 0.629, reversed spectral order)
            float rb2Band = (0.646 - rbCos) / 0.032;
            float rb2Env = exp(-pow((rbCos - 0.630) / 0.018, 2.0)) * 0.28;
            float r2 = smoothstep(-0.08, 0.26, rb2Band) * (1.0 - smoothstep(0.38, 0.70, rb2Band));
            float g2 = smoothstep(0.20, 0.50, rb2Band) * (1.0 - smoothstep(0.64, 0.90, rb2Band));
            float b2 = smoothstep(0.48, 0.76, rb2Band) * (1.0 - smoothstep(0.88, 1.12, rb2Band));
            vec3 secondarySpec = vec3(
              r2 * 1.02 + b2 * 0.18,
              g2 * 0.92 + r2 * 0.14,
              b2 * 1.02 + g2 * 0.10
            ) * rb2Env;
            float rbHorizGate = smoothstep(0.0, 0.055, h) * (1.0 - smoothstep(0.55, 0.88, h));
            col += (primarySpec + secondarySpec) * rbHorizGate * uRainbowStrength * 0.42;
          }
          // Subtle winter 22-degree ice-crystal solar halo & twin parhelia (sun-dogs) behind horizon ridges
          if (uSolarHaloStrength > 0.002 && sunNorm.y > 0.03) {
            float shElevGate = smoothstep(0.04, 0.14, sunNorm.y) * (1.0 - smoothstep(0.42, 0.58, sunNorm.y));
            float shHorizGate = smoothstep(-0.01, 0.10, h);
            float shGate = shElevGate * shHorizGate * uSolarHaloStrength;
            if (shGate > 0.001) {
              // Circular 22-deg halo around cos(22 deg) ~= 0.927 with soft red-inner (0.922) to cool-white outer (0.931) dispersion
              float dRingR = sunCos - 0.922;
              float dRingG = sunCos - 0.927;
              float dRingB = sunCos - 0.931;
              float ringR = exp(-(dRingR * dRingR) / 0.00018);
              float ringG = exp(-(dRingG * dRingG) / 0.00022);
              float ringB = exp(-(dRingB * dRingB) / 0.00028);
              vec3 haloCol = vec3(ringR * 1.05, ringG * 0.96, ringB * 1.02) * 0.14;

              // Twin parhelia (sun-dogs) along the horizontal parhelic circle near dot(dir, sunRight) ~= +/-0.375
              vec3 haloRefUp = abs(sunNorm.y) > 0.99 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
              vec3 sunRight = normalize(cross(haloRefUp, sunNorm));
              float parhelicVert = exp(-pow((h - sunNorm.y) / 0.042, 2.0));
              float sideOff = abs(dot(dir, sunRight));
              float dogR = exp(-pow((sideOff - 0.365) / 0.028, 2.0));
              float dogG = exp(-pow((sideOff - 0.375) / 0.032, 2.0));
              float dogB = exp(-pow((sideOff - 0.388) / 0.038, 2.0));
              float dogFwd = smoothstep(0.70, 0.92, sunCos);
              float parheliaLowSun = 1.0 - smoothstep(0.28, 0.56, sunNorm.y);
              vec3 parheliaCol = vec3(dogR * 1.12, dogG * 0.98, dogB * 0.94) * parhelicVert * dogFwd * parheliaLowSun * 0.22;

              col += (haloCol + parheliaCol) * shGate;
            }
          }
          col = blendRidges(col, dir, sunNorm);

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = -10;
    return mesh;
  }

  _createStars() {
    const geo = new THREE.BufferGeometry();
    const count = 1400;
    const pos = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);
    // Realistic B/A/F/G/K spectral star palette (blue-white, pure white, ivory, pale gold, subtle warm amber)
    const palette = [
      new THREE.Color('#a8caff'),
      new THREE.Color('#c8dfff'),
      new THREE.Color('#f4f8ff'),
      new THREE.Color('#ffffff'),
      new THREE.Color('#fff6e5'),
      new THREE.Color('#ffe8b6'),
      new THREE.Color('#ffcf96'),
    ];
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.06 + Math.random() * 0.94);
      const r = 1160;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const sp = Math.random();
      const pIdx = sp < 0.14 ? 0 : sp < 0.34 ? 1 : sp < 0.52 ? 2 : sp < 0.68 ? 3 : sp < 0.83 ? 4 : sp < 0.94 ? 5 : 6;
      const c = palette[pIdx];
      const brightness = 0.52 + Math.random() * 0.48;
      colors[i * 3] = c.r * brightness;
      colors[i * 3 + 1] = c.g * brightness;
      colors[i * 3 + 2] = c.b * brightness;
      phases[i] = Math.random() * Math.PI * 2;
      sizes[i] = 2.0 + Math.pow(Math.random(), 4.2) * 3.8;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    this._starUniforms = {
      uTime: this.skyUniforms.uTime,
      uOpacity: { value: 0.25 },
      uPixelRatio: { value: 1.0 },
      uScintStrength: { value: 1.0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this._starUniforms,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float aPhase;
        attribute float aSize;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uScintStrength;
        varying vec3 vStarColor;
        varying vec3 vStarDir;
        varying float vTwinkle;
        varying float vStarSize;
        varying vec3 vScintTint;
        void main() {
          vStarColor = color;
          vStarDir = position;
          vStarSize = aSize;
          float elev = normalize(position).y;
          float airmass = 1.0 / max(elev + 0.08, 0.12);
          float scint = clamp(0.10 + 0.045 * airmass, 0.10, 0.42) * uScintStrength;
          float f = sin(uTime * (2.3 + fract(aPhase * 3.7) * 2.1) + aPhase) * 0.55
                  + sin(uTime * (5.1 + fract(aPhase * 7.3) * 3.4) + aPhase * 2.3) * 0.30
                  + sin(uTime * (11.7 + fract(aPhase * 1.9) * 4.0) + aPhase * 5.1) * 0.15;
          vTwinkle = clamp(1.0 - scint * (0.5 + 0.5 * f), 0.45, 1.0);
          float f2 = sin(uTime * (7.3 + fract(aPhase * 5.9) * 3.1) + aPhase * 3.7);
          vScintTint = mix(vec3(1.0), vec3(1.0 + 0.10 * f2, 1.0, 1.0 - 0.10 * f2), smoothstep(0.30, 0.06, elev) * clamp(uScintStrength, 0.0, 1.0));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (0.92 + 0.08 * vTwinkle);
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying vec3 vStarColor;
        varying vec3 vStarDir;
        varying float vTwinkle;
        varying float vStarSize;
        varying vec3 vScintTint;
        void main() {
          vec2 p = (gl_PointCoord - 0.5) * 2.0;
          float d = length(p);
          if (d > 1.0) discard;
          float core = exp(-d * d * 7.5);
          float brightGate = smoothstep(4.2, 5.4, vStarSize);
          float halo = exp(-d * d * 2.2) * 0.26 * brightGate;
          float spikes = (
            exp(-abs(p.x) * 16.0) * exp(-abs(p.y) * 3.8) +
            exp(-abs(p.y) * 16.0) * exp(-abs(p.x) * 3.8)
          ) * 0.20 * brightGate;
          float shape = min(1.0, core + halo + spikes);
          float elev = normalize(vStarDir).y;
          float extinction = smoothstep(0.03, 0.28, elev);
          vec3 starCol = mix(vStarColor * vec3(1.0, 0.90, 0.78), vStarColor, smoothstep(0.04, 0.22, elev)) * vScintTint;
          gl_FragColor = vec4(starCol, shape * extinction * vTwinkle * uOpacity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.renderOrder = -8;
    return pts;
  }

  // Near-side lunar disc for a sphere whose +Z faces the viewer (repeat.x = 2 maps the full canvas onto that side)
  _createMoonTexture(size = 128) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(size, size);
    // [x, y, radius, depth] on the unit disc
    const maria = [
      [-0.42, 0.36, 0.34, 0.34], [-0.52, -0.02, 0.36, 0.3], [0.16, 0.46, 0.22, 0.32], [0.33, 0.18, 0.24, 0.36],
      [0.55, 0.02, 0.2, 0.28], [0.68, 0.34, 0.13, 0.32], [-0.18, -0.36, 0.22, 0.24], [0.46, -0.2, 0.15, 0.2],
    ];
    const craters = [[-0.12, -0.7, 0.07], [-0.33, 0.1, 0.045], [-0.6, 0.42, 0.035], [0.3, -0.52, 0.05], [0.05, -0.2, 0.035]];
    for (let py = 0; py < size; py++) {
      const lat = (0.5 - (py + 0.5) / size) * Math.PI;
      for (let px = 0; px < size; px++) {
        const lon = ((px + 0.5) / size - 0.5) * Math.PI;
        const x = Math.sin(lon) * Math.cos(lat);
        const y = Math.sin(lat);
        const facing = Math.max(0, Math.cos(lon) * Math.cos(lat));
        const wobble = Math.sin(x * 13 + y * 7) * 0.035 + Math.sin(y * 19 - x * 11) * 0.025;
        let shade = 0.97 + Math.sin(x * 41 + Math.sin(y * 37) * 2) * 0.018;
        for (const [mx, my, mr, depth] of maria) {
          const d = (Math.hypot(x - mx, y - my) + wobble) / mr;
          const k = Math.max(0, Math.min(1, (1.15 - d) / 0.55));
          shade -= depth * k * k * (3 - 2 * k) * (shade - 0.4);
        }
        for (const [cx, cy, cr] of craters) {
          const d = Math.hypot(x - cx, y - cy) / cr;
          shade += 0.16 * Math.exp(-((d - 1) ** 2) * 6) - 0.1 * Math.exp(-d * d * 3);
        }
        const limb = 0.66 + 0.34 * Math.sqrt(facing);
        const v = Math.max(0, Math.min(1, shade * limb)) * 255;
        const i = (py * size + px) * 4;
        img.data[i] = v;
        img.data[i + 1] = v * 0.985;
        img.data[i + 2] = v * 0.96;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);
    return tex;
  }

  _createSunAndHalo() {
    const group = new THREE.Group();
    const sunGeo = new THREE.SphereGeometry(36, 24, 24);
    this.sunDiscMat = new THREE.MeshBasicMaterial({
      color: '#fff6da',
      transparent: true,
      opacity: 1.0,
      fog: false,
      depthWrite: false,
    });
    this._moonTex = this._createMoonTexture();
    this.sunDisc = new THREE.Mesh(sunGeo, this.sunDiscMat);
    this.sunDisc.renderOrder = -6;
    group.add(this.sunDisc);

    // Tight inner solar/lunar corona
    const innerTex = this._makeRadialSpriteTexture([
      [0, 'rgba(255, 252, 238, 1.0)'],
      [0.24, 'rgba(255, 225, 165, 0.72)'],
      [0.58, 'rgba(255, 175, 105, 0.22)'],
      [1, 'rgba(255, 140, 75, 0)'],
    ], 256);
    this.sunInnerHaloMat = new THREE.SpriteMaterial({
      map: innerTex,
      color: '#ffe0aa',
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.sunInnerHalo = new THREE.Sprite(this.sunInnerHaloMat);
    this.sunInnerHalo.scale.set(220, 220, 1);
    this.sunInnerHalo.renderOrder = -5;
    group.add(this.sunInnerHalo);

    // Wide soft atmospheric scattering halo
    const outerTex = this._makeRadialSpriteTexture([
      [0, 'rgba(255, 240, 200, 0.52)'],
      [0.35, 'rgba(255, 185, 115, 0.24)'],
      [0.7, 'rgba(255, 130, 75, 0.06)'],
      [1, 'rgba(255, 110, 60, 0)'],
    ], 256);
    this.sunHaloMat = new THREE.SpriteMaterial({
      map: outerTex,
      color: '#ffd29a',
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.sunOuterHalo = new THREE.Sprite(this.sunHaloMat);
    this.sunOuterHalo.scale.set(460, 460, 1);
    this.sunOuterHalo.renderOrder = -5;
    group.add(this.sunOuterHalo);

    // Soft horizontal golden-hour solar corona streak
    const streakTex = this._makeHorizontalFlareTexture(256, 64);
    this.sunStreakHaloMat = new THREE.SpriteMaterial({
      map: streakTex,
      color: '#ffbe70',
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.sunStreakHalo = new THREE.Sprite(this.sunStreakHaloMat);
    this.sunStreakHalo.scale.set(680, 110, 1);
    this.sunStreakHalo.renderOrder = -5;
    group.add(this.sunStreakHalo);

    return group;
  }

  _createClouds() {
    this._cloudUniforms = {
      uSunDir: this.skyUniforms.uSunDir,
      uCloudRimColor: { value: new THREE.Color('#ffae66') },
      uCloudRimStrength: { value: 0.42 },
      uCloudShadowColor: this.skyUniforms.uCloudShadowColor,
      uMoonSheen: this.skyUniforms.uMoonSheen,
      uStormDarken: this.skyUniforms.uStormDarken,
    };
    this.cloudMat = new THREE.MeshLambertMaterial({
      color: '#ffffff',
      emissive: new THREE.Color('#dceeff'),
      emissiveIntensity: 0.16,
      transparent: true,
      opacity: 0.88,
      fog: false,
    });
    this.cloudMat.customProgramCacheKey = () => 'cornell-cloud-rim-v3';
    this.cloudMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSunDir = this._cloudUniforms.uSunDir;
      shader.uniforms.uCloudRimColor = this._cloudUniforms.uCloudRimColor;
      shader.uniforms.uCloudRimStrength = this._cloudUniforms.uCloudRimStrength;
      shader.uniforms.uCloudShadowColor = this._cloudUniforms.uCloudShadowColor;
      shader.uniforms.uMoonSheen = this._cloudUniforms.uMoonSheen;
      shader.uniforms.uStormDarken = this._cloudUniforms.uStormDarken;
      shader.vertexShader =
        'varying float vCloudLocalY;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvCloudLocalY = position.y;'
        );
      shader.fragmentShader =
        'uniform vec3 uSunDir;\nuniform vec3 uCloudRimColor;\nuniform float uCloudRimStrength;\nuniform vec3 uCloudShadowColor;\nuniform float uMoonSheen;\nuniform float uStormDarken;\nvarying float vCloudLocalY;\n' +
        shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `vec3 cNorm = normalize( normal );
         vec3 cView = normalize( vViewPosition );
         vec3 cSunView = normalize( ( viewMatrix * vec4( normalize( uSunDir ), 0.0 ) ).xyz );
         float cSunFace = max( dot( cNorm, cSunView ), 0.0 );
         float cGrazing = pow( 1.0 - max( dot( cNorm, cView ), 0.0 ), 2.0 );
         float cForward = pow( max( dot( -cView, cSunView ), 0.0 ), 3.0 );
         float cSilver = pow( max( dot( -cView, cSunView ), 0.0 ), 7.0 );
         float cBelly = smoothstep( -0.85, 0.55, vCloudLocalY );
         float cBellyScale = mix( 0.72, 0.50, uStormDarken );
         outgoingLight = mix( outgoingLight * cBellyScale + uCloudShadowColor * mix( 0.14, 0.18, uStormDarken ), outgoingLight, cBelly );
         float cRimDamp = 1.0 - uStormDarken * 0.62;
         float cRim = cGrazing * ( 0.36 + 0.64 * cForward + 0.42 * cSilver ) + pow( cSunFace, 2.2 ) * ( 0.34 + 0.22 * cBelly );
         outgoingLight += uCloudRimColor * uCloudRimStrength * cRim * cRimDamp;
         float cLunarRim = cGrazing * ( 0.40 + 0.60 * cForward ) * uMoonSheen * 0.34;
         outgoingLight += vec3( 0.58, 0.74, 0.96 ) * cLunarRim;
         #include <opaque_fragment>`
      );
    };
    const puffGeo = new THREE.IcosahedronGeometry(1, 2);

    this.cloudData = [];
    let totalPuffs = 0;
    // Band 1: Low cumulus deck (y = 215..275)
    const lowCount = 22;
    for (let i = 0; i < lowCount; i++) {
      const puffCount = 4 + (i % 4);
      const puffs = [];
      for (let p = 0; p < puffCount; p++) {
        const isCrown = p === Math.floor(puffCount * 0.5) || (puffCount > 5 && p === Math.floor(puffCount * 0.5) - 1);
        const rx = (isCrown ? 26 : 22) + ((i * 19 + p * 11) % 20);
        const ry = (isCrown ? 13 : 8.5) + ((i * 7 + p * 5) % 6);
        const rz = (isCrown ? 20 : 17) + ((i * 13 + p * 9) % 15);
        const spread = (p - (puffCount - 1) * 0.5) * 19;
        const yOff = isCrown ? 5.5 + (p % 2) * 2.5 : (p % 2) * 2.2;
        const zOff = (((i * 5 + p * 7) % 14) - 7);
        puffs.push({
          ox: spread,
          oy: yOff,
          oz: zOff,
          sx: rx,
          sy: ry,
          sz: rz,
          isCrown,
          isHigh: false,
          idx: totalPuffs++,
        });
      }
      const angle = (i / lowCount) * Math.PI * 2 + (i % 3) * 0.22;
      const dist = 240 + ((i * 137) % 660);
      this.cloudData.push({
        x: Math.cos(angle) * dist,
        y: 215 + ((i * 29) % 61),
        z: Math.sin(angle) * dist,
        rotY: (i * 0.73) % (Math.PI * 2),
        speed: 2.6 + (i % 5) * 0.85,
        puffs,
      });
    }

    // Band 2: Higher sunlit altocumulus wisps (y = 325..385), same single InstancedMesh draw call
    const highCount = 12;
    for (let j = 0; j < highCount; j++) {
      const puffCount = 3 + (j % 3);
      const puffs = [];
      for (let p = 0; p < puffCount; p++) {
        const isCrown = p === Math.floor(puffCount * 0.5);
        const rx = (isCrown ? 36 : 30) + ((j * 17 + p * 13) % 18);
        const ry = (isCrown ? 6.5 : 4.8) + ((j * 5 + p * 3) % 3);
        const rz = (isCrown ? 22 : 18) + ((j * 11 + p * 7) % 12);
        const spread = (p - (puffCount - 1) * 0.5) * 26;
        const yOff = isCrown ? 2.2 : (p % 2) * 1.1;
        const zOff = (((j * 7 + p * 5) % 16) - 8);
        puffs.push({
          ox: spread,
          oy: yOff,
          oz: zOff,
          sx: rx,
          sy: ry,
          sz: rz,
          isCrown,
          isHigh: true,
          idx: totalPuffs++,
        });
      }
      const angle = ((j + 0.5) / highCount) * Math.PI * 2 + (j % 2) * 0.31;
      const dist = 300 + ((j * 173) % 620);
      this.cloudData.push({
        x: Math.cos(angle) * dist,
        y: 325 + ((j * 31) % 61),
        z: Math.sin(angle) * dist,
        rotY: (j * 1.17) % (Math.PI * 2),
        speed: 4.8 + (j % 4) * 1.1,
        puffs,
      });
    }

    const mesh = new THREE.InstancedMesh(puffGeo, this.cloudMat, totalPuffs);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;

    const crownCol = new THREE.Color(1.0, 0.99, 0.97);
    const baseCol = new THREE.Color(0.80, 0.83, 0.88);
    const highCol = new THREE.Color(1.0, 0.995, 0.985);
    const highEdgeCol = new THREE.Color(0.90, 0.92, 0.96);
    for (const c of this.cloudData) {
      for (const p of c.puffs) {
        mesh.setColorAt(
          p.idx,
          p.isHigh ? (p.isCrown ? highCol : highEdgeCol) : (p.isCrown ? crownCol : baseCol)
        );
      }
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    this._cloudDummy = new THREE.Object3D();
    this.cloudMesh = mesh;
    this._updateCloudMatrices();
    return mesh;
  }

  _updateCloudMatrices() {
    if (!this.cloudMesh || !this.cloudData) return;
    const dummy = this._cloudDummy;
    const mesh = this.cloudMesh;
    for (let i = 0; i < this.cloudData.length; i++) {
      const c = this.cloudData[i];
      const cos = Math.cos(c.rotY);
      const sin = Math.sin(c.rotY);
      const puffs = c.puffs;
      for (let j = 0; j < puffs.length; j++) {
        const p = puffs[j];
        dummy.position.set(
          c.x + p.ox * cos + p.oz * sin,
          c.y + p.oy,
          c.z - p.ox * sin + p.oz * cos
        );
        dummy.rotation.set(0, c.rotY, 0);
        dummy.scale.set(p.sx, p.sy, p.sz);
        dummy.updateMatrix();
        mesh.setMatrixAt(p.idx, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  initEnvironment(renderer) {
    if (renderer) this._renderer = renderer;
    this._updateEnvironment(renderer);
    this._applyExposure(true);
  }

  releaseEnvironment() {
    for (const rt of this._envCache.values()) {
      if (rt && typeof rt.dispose === 'function') rt.dispose();
    }
    this._envCache.clear();
    this._envCrossfadeKeys.clear();
    if (this._pmremGenerator) {
      this._pmremGenerator.dispose();
      this._pmremGenerator = null;
    }
    this._appliedEnvKey = null;
    this._appliedEnvBucket = -1;
    this._appliedEnvWeather = '';
    this._appliedEnvSeason = '';
    this._appliedEnvPreset = '';
    this._appliedEnvTier = '';
    this._pendingEnvFinalize = false;
    this.scene.environment = null;
  }

  rebuildEnvironment() {
    this.releaseEnvironment();
    this.apply();
  }

  _computeTargetExposure() {
    const baseExp = Number.isFinite(this._currentExposure) ? this._currentExposure : 1.06;
    const w = this._weatherWeights;
    const wClear = w ? w.clear : (this.weather === 'clear' ? 1 : 0);
    const wRain = w ? w.rain : (this.weather === 'rain' ? 1 : 0);
    const wWinter = w ? w.winter : (this.weather === 'winter' ? 1 : 0);
    let clearExp = baseExp;
    if (this.season === 'winter') {
      // Sunlit snow cover under clear skies: ease toward 1.04 by day only so nights keep their lift
      clearExp -= Math.max(0, clearExp - 1.04) * this._moodWeights.dayW;
    }
    const rainExp = Math.min(baseExp, 0.98);
    const winterExp = Math.min(baseExp, 1.02);
    const exposure = clearExp * wClear + rainExp * wRain + winterExp * wWinter;
    const gorgeFactor = Number.isFinite(this._gorgeFactor) ? this._gorgeFactor : 0;
    const altClearT = Number.isFinite(this._fogAltClearT) ? this._fogAltClearT : 0;
    const gorgeLift = 0.09 * gorgeFactor * (1.0 - 0.70 * this._moodWeights.nightW);
    const overlookCompress = 0.03 * altClearT;
    const target = exposure + gorgeLift - overlookCompress;
    return Number.isFinite(target) ? Math.max(0.90, Math.min(1.24, target)) : 1.06;
  }

  _computeGorgeFactor(playerPos, groundY) {
    if (!this.terrain?.getHeight || !playerPos) return 0;
    const px = playerPos.x;
    const pz = playerPos.z;
    if (!Number.isFinite(px) || !Number.isFinite(pz) || !Number.isFinite(groundY)) return 0;
    const rimDist = 28.0;
    const hE = this.terrain.getHeight(px + rimDist, pz);
    const hW = this.terrain.getHeight(px - rimDist, pz);
    const hN = this.terrain.getHeight(px, pz + rimDist);
    const hS = this.terrain.getHeight(px, pz - rimDist);
    const rimMean = 0.25 * (hE + hW + hN + hS);
    const rimMax = Math.max(hE, hW, hN, hS);
    const rimRise = Math.max(0, (rimMean * 0.65 + rimMax * 0.35) - groundY);
    const rimFactor = smoothstep01((rimRise - 2.5) / 14.0);
    const waterDist = this.terrain.getWaterDistance ? this.terrain.getWaterDistance(px, pz) : 999;
    const waterFactor = Number.isFinite(waterDist) ? (1.0 - smoothstep01((waterDist - 4.0) / 36.0)) : 0;
    const slope = this.terrain.getSlope ? this.terrain.getSlope(px, pz, 3) : 0;
    const slopeFactor = Number.isFinite(slope) ? smoothstep01((slope - 0.18) / 0.55) : 0;
    const agl = Math.max(0, (Number.isFinite(playerPos.y) ? playerPos.y : groundY) - groundY);
    const lowAltGate = 1.0 - smoothstep01((agl - 8.0) / 26.0);
    const raw = (rimFactor * (0.55 + 0.30 * waterFactor + 0.15 * slopeFactor) + waterFactor * slopeFactor * 0.25) * lowAltGate;
    return Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 0;
  }

  _applyExposure(snap = false) {
    this._targetExposure = this._computeTargetExposure();
    if (snap || !this._exposureSnapped || !Number.isFinite(this._adaptedExposure)) {
      this._adaptedExposure = this._targetExposure;
      this._exposureSnapped = true;
    }
    const r = this._renderer || (typeof window !== 'undefined' ? window.__CORNELL__?.renderer : null);
    if (!r) return;
    this._renderer = r;
    if (Number.isFinite(this._adaptedExposure)) {
      r.toneMappingExposure = this._adaptedExposure;
    }
  }

  getExposureState() {
    const cur = Number.isFinite(this._adaptedExposure) ? this._adaptedExposure : 1.06;
    const tgt = Number.isFinite(this._targetExposure) ? this._targetExposure : cur;
    const gf = Number.isFinite(this._gorgeFactor) ? this._gorgeFactor : 0;
    this._exposureState.current = cur;
    this._exposureState.target = tgt;
    this._exposureState.gorgeFactor = gf;
    return this._exposureState;
  }

  getShadowStats() {
    return this._shadowStats;
  }

  _updateRainbowStrength() {
    const isNight = this.timePreset === 'night';
    const effectiveSeason = (this.weather === 'winter' || this.season === 'winter') ? 'winter' : this.season;
    let strength = 0.0;
    if (this.weather === 'clear' && !isNight && effectiveSeason !== 'winter') {
      const wetness = Number.isFinite(this._rainWetness) ? Math.max(0, Math.min(1, this._rainWetness)) : 0;
      const rainActive = Number.isFinite(this._rainActive) ? Math.max(0, Math.min(1, this._rainActive)) : 0;
      const postRain = wetness * (1.0 - rainActive);
      const elev = Number.isFinite(this._sunDir?.y) ? this._sunDir.y : 0;
      if (postRain > 0.001 && elev > 0.08 && elev < 0.52) {
        const elevGate = smoothstep01((elev - 0.08) / 0.08) * (1.0 - smoothstep01((elev - 0.44) / 0.08));
        strength = Math.max(0, Math.min(1, postRain * elevGate));
      }
    }
    this._rainbowStrength = Number.isFinite(strength) ? strength : 0.0;
    if (this.skyUniforms?.uRainbowStrength) {
      this.skyUniforms.uRainbowStrength.value = this._rainbowStrength;
    }
    return this._rainbowStrength;
  }

  _setTargetWeatherWeights(mode) {
    const w = mode === 'rain' ? 'rain' : (mode === 'winter' ? 'winter' : 'clear');
    this._targetWeatherWeights.clear = w === 'clear' ? 1 : 0;
    this._targetWeatherWeights.rain = w === 'rain' ? 1 : 0;
    this._targetWeatherWeights.winter = w === 'winter' ? 1 : 0;
  }

  _snapWeatherWeights() {
    this._weatherWeights.clear = this._targetWeatherWeights.clear;
    this._weatherWeights.rain = this._targetWeatherWeights.rain;
    this._weatherWeights.winter = this._targetWeatherWeights.winter;
  }

  _computeWeatherTransition() {
    const w = this._weatherWeights;
    const tw = this._targetWeatherWeights;
    const delta = 0.5 * (
      Math.abs(w.clear - tw.clear) +
      Math.abs(w.rain - tw.rain) +
      Math.abs(w.winter - tw.winter)
    );
    return Number.isFinite(delta) ? Math.max(0, Math.min(1, delta)) : 0;
  }

  isWeatherTransitioning() {
    return this._computeWeatherTransition() > 1e-3;
  }

  _blend3ColorWeights(cClear, cRain, cWinter, wClear, wRain, wWinter, out) {
    out.setRGB(
      cClear.r * wClear + cRain.r * wRain + cWinter.r * wWinter,
      cClear.g * wClear + cRain.g * wRain + cWinter.g * wWinter,
      cClear.b * wClear + cRain.b * wRain + cWinter.b * wWinter
    );
    return out;
  }

  getAtmosphereTelemetry() {
    this._atmosphereTelemetry.weather = this.weather;
    this._atmosphereTelemetry.season = this.season;
    this._atmosphereTelemetry.timeHours = Number.isFinite(this.timeHours) ? this.timeHours : 0;
    this._atmosphereTelemetry.timeLabel = deriveTimeLabel(this.timeHours);
    this._atmosphereTelemetry.rainWetness = Number.isFinite(this._rainWetness) ? this._rainWetness : 0;
    const shaft = this.skyUniforms?.uSunShaftStrength?.value;
    this._atmosphereTelemetry.sunShaftStrength = Number.isFinite(shaft) ? shaft : 0;
    const rainbow = Number.isFinite(this._rainbowStrength) ? Math.max(0, Math.min(1, this._rainbowStrength)) : 0;
    this._atmosphereTelemetry.rainbowStrength = rainbow;
    const solarHaloRaw = this.skyUniforms?.uSolarHaloStrength?.value ?? this._solarHaloStrength;
    this._atmosphereTelemetry.solarHaloStrength = Number.isFinite(solarHaloRaw)
      ? Math.max(0, Math.min(1, solarHaloRaw))
      : 0;
    const groundBounceRaw = this._groundBounceWarmth;
    this._atmosphereTelemetry.groundBounceWarmth = Number.isFinite(groundBounceRaw)
      ? Math.max(0, Math.min(1, groundBounceRaw))
      : 0;
    const lightningRaw = this.skyUniforms?.uLightningStrength?.value;
    this._atmosphereTelemetry.lightningStrength = Number.isFinite(lightningRaw)
      ? Math.max(0, Math.min(1, lightningRaw))
      : 0;
    this._atmosphereTelemetry.cloudDapple = Number.isFinite(this._cloudDapple) ? this._cloudDapple : 1.0;
    this._atmosphereTelemetry.valleyMistOpacity = Number.isFinite(this._valleyMistOpacity) ? this._valleyMistOpacity : 0;
    const fogAltScale = this._fogAltitudeScale();
    this._atmosphereTelemetry.fogAltitudeScale = Number.isFinite(fogAltScale) ? fogAltScale : 1.0;
    const wt = this._computeWeatherTransition();
    this._atmosphereTelemetry.weatherTransition = Number.isFinite(wt) ? wt : 0;
    const stormDarkenRaw = this.skyUniforms?.uStormDarken?.value ?? this._stormCloudDarkening;
    this._atmosphereTelemetry.stormCloudDarkening = Number.isFinite(stormDarkenRaw)
      ? Math.max(0, Math.min(1, stormDarkenRaw))
      : 0;
    const moonRimRaw = this._moonRimGlow;
    this._atmosphereTelemetry.moonRimGlow = Number.isFinite(moonRimRaw)
      ? Math.max(0, Math.min(1, moonRimRaw))
      : 0;
    const moonHorizonGlowRaw = this.skyUniforms?.uMoonHorizonGlow?.value ?? this._moonHorizonGlow;
    this._atmosphereTelemetry.moonHorizonGlow = Number.isFinite(moonHorizonGlowRaw)
      ? Math.max(0, Math.min(1, moonHorizonGlowRaw))
      : 0;
    const ridgeAlpenglowRaw = this.skyUniforms?.uRidgeAlpenglowStrength?.value ?? this._ridgeAlpenglow;
    this._atmosphereTelemetry.ridgeAlpenglow = Number.isFinite(ridgeAlpenglowRaw)
      ? Math.max(0, Math.min(1, ridgeAlpenglowRaw))
      : 0;
    return this._atmosphereTelemetry;
  }

  /** Live bloom settings for the current time/weather. Returns a shared object: read it, don't keep or mutate it. */
  getPostFxProfile() {
    return this._postFxProfile;
  }

  _updatePostFxProfile(mw, effectiveSeason) {
    let threshold = 1.08 * mw.dayW + 0.92 * mw.twilightW + 0.86 * mw.nightW;
    let strength = 0.10 * mw.dayW + 0.24 * mw.twilightW + 0.30 * mw.nightW;
    const radius = 0.35 * mw.dayW + 0.48 * mw.twilightW + 0.52 * mw.nightW;
    if (effectiveSeason === 'winter') {
      threshold += 0.12;
      strength *= 0.65;
    }
    const wRainRaw = this._weatherWeights ? this._weatherWeights.rain : (this.weather === 'rain' ? 1 : 0);
    const wRain = Number.isFinite(wRainRaw) ? Math.max(0, Math.min(1, wRainRaw)) : 0;
    if (wRain > 0.0001) {
      const rainScale = 0.80 * mw.dayW + 0.92 * (mw.twilightW + mw.nightW);
      strength *= (1.0 - wRain) + rainScale * wRain;
    }
    const clampedThreshold = Number.isFinite(threshold) ? Math.max(0.80, Math.min(1.30, threshold)) : 0.94;
    const clampedStrength = Number.isFinite(strength) ? Math.max(0.0, Math.min(0.40, strength)) : 0.22;
    const clampedRadius = Number.isFinite(radius) ? Math.max(0.25, Math.min(0.60, radius)) : 0.45;
    this._bloomTarget.threshold = clampedThreshold;
    this._bloomTarget.strength = clampedStrength;
    this._bloomTarget.radius = clampedRadius;
    this._baseBloomStrength = clampedStrength;
  }

  // Fog, terrain horizon skirt and Cayuga Lake all fade to the exact sky-dome horizon color
  _syncHorizonFog() {
    this.scene.fog.color.copy(this.skyUniforms.uHorizonColor.value);
    this.terrain?.setHorizonFogColor?.(this.scene.fog.color);
  }

  _ensureEnvScene() {
    if (this._envScene) return this._envScene;
    const envScene = new THREE.Scene();
    const geo = new THREE.SphereGeometry(12, 24, 14);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenithColor;
        uniform vec3 uMidColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uGroundColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunGlowColor;
        uniform float uSunGlowStrength;
        uniform float uAntiSolarStrength;
        uniform float uHorizonWarmth;
        varying vec3 vWorldDir;
        ${SKY_COMMON_GLSL}
        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = dir.y;
          vec3 col;
          if (h >= 0.0) {
            col = skyElevationGradient(h);
          } else {
            float tg = smoothstep(0.0, -0.35, h);
            float groundDark = smoothstep(0.0, -0.45, h);
            vec3 grounded = mix(uGroundColor, uGroundColor * 0.42, groundDark);
            col = mix(uHorizonColor, grounded, tg);
          }

          float horizonHaze = exp(-abs(h) * 14.0) * 0.12;
          col = mix(col, uHorizonColor * 1.05, horizonHaze);

          vec3 sunNorm = normalize(uSunDir);
          float sunCos = max(dot(dir, sunNorm), 0.0);
          float horizonBoost = 1.0 - smoothstep(0.0, 0.55, max(h, 0.0));
          float wideScatter = pow(sunCos, 4.0) * (0.35 + 0.65 * horizonBoost);
          float tightScatter = pow(sunCos, 28.0) * 0.72;
          float sunHotspot = pow(sunCos, 128.0) * 1.85;
          vec2 flatDir = normalize(dir.xz + vec2(1e-5, 0.0));
          vec2 sunFlat = normalize(sunNorm.xz + vec2(1e-5, 0.0));
          col += uSunGlowColor * uSunGlowStrength * wideScatter;
          col += mieWarmTint(sunNorm.y) * mieHorizonWarmth(h, flatDir, sunFlat);
          // Match the dome's shoulder at twilight only; the sun core stays HDR for crisp IBL highlights
          col = mix(col, skySoftShoulder(col), clamp(uHorizonWarmth * 2.0, 0.0, 1.0));
          col += uSunGlowColor * uSunGlowStrength * (tightScatter + sunHotspot);

          col = antiTwilightArch(col, dir, sunNorm);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    envScene.add(new THREE.Mesh(geo, mat));
    this._envScene = envScene;
    return envScene;
  }

  _isEnvKeyApplied() {
    const bucket = (Math.round(this.timeHours * 2) / 2) % 24;
    return (
      this._appliedEnvKey !== null &&
      bucket === this._appliedEnvBucket &&
      this.weather === this._appliedEnvWeather &&
      this.season === this._appliedEnvSeason &&
      this.timePreset === this._appliedEnvPreset &&
      this._qualityTier === this._appliedEnvTier
    );
  }

  _getEnvCacheKey() {
    const bucket = (Math.round(this.timeHours * 2) / 2) % 24;
    if (
      bucket !== this._envKeyBucket ||
      this.weather !== this._envKeyWeather ||
      this.season !== this._envKeySeason ||
      this.timePreset !== this._envKeyPreset ||
      this._qualityTier !== this._envKeyTier
    ) {
      this._envKeyBucket = bucket;
      this._envKeyWeather = this.weather;
      this._envKeySeason = this.season;
      this._envKeyPreset = this.timePreset;
      this._envKeyTier = this._qualityTier;
      this._envKeyStr = `${bucket.toFixed(1)}|${this.weather}|${this.season}|${this.timePreset}|${this._qualityTier}`;
    }
    return this._envKeyStr;
  }

  hasPendingEnvUpdate() {
    if (!this.scene.environment) return true;
    if (this._isEnvKeyApplied()) return false;
    const envKey = this._getEnvCacheKey();
    return this._appliedEnvKey !== envKey && (!this._pendingEnvFinalize || performance.now() - this._lastPmremAt >= PMREM_THROTTLE_MS);
  }

  _updateEnvironment(renderer, finalizeEnv = true) {
    const r = renderer || this._renderer || (typeof window !== 'undefined' ? window.__CORNELL__?.renderer : null);
    if (!r) return;
    this._renderer = r;

    const key = this._getEnvCacheKey();
    const baseIntensity = Number.isFinite(this._currentEnvIntensity)
      ? this._currentEnvIntensity
      : (this.timePreset === 'sunset' ? 0.92 : (this.timePreset === 'night' ? 0.48 : 0.82));
    const weatherMult = this.weather === 'rain' ? 0.65 : (this.weather === 'winter' ? 1.05 : 1.0);
    this.scene.environmentIntensity = baseIntensity * weatherMult;

    if (this._appliedEnvKey === key && this.scene.environment) {
      this._pendingEnvFinalize = false;
      return;
    }

    // Render targets created on a lost context can never be freed; rebuildEnvironment() re-bakes on restore
    if (r.getContext?.()?.isContextLost?.()) return;

    const isCrossfading = this.isWeatherTransitioning();
    let rt = this._envCache.get(key);
    const staleRt = rt && !isCrossfading && this._envCrossfadeKeys.has(key) ? rt : null;
    if (rt && !staleRt) {
      // Refresh LRU recency
      this._envCache.delete(key);
      this._envCache.set(key, rt);
    } else {
      if (!finalizeEnv && this.scene.environment) {
        this._pendingEnvFinalize = true;
        return;
      }
      const now = performance.now();
      if (!this._pmremGenerator) {
        this._pmremGenerator = new THREE.PMREMGenerator(r);
        this._pmremGenerator.compileEquirectangularShader();
      }
      this._ensureEnvScene();
      rt = this._pmremGenerator.fromScene(this._envScene, 0.04);
      this._lastPmremAt = now;
      if (isCrossfading) this._envCrossfadeKeys.add(key);
      else this._envCrossfadeKeys.delete(key);
      if (staleRt) {
        this._envCache.delete(key);
      } else if (this._envCache.size >= MAX_PMREM_CACHE) {
        const oldestKey = this._envCache.keys().next().value;
        const oldestRt = this._envCache.get(oldestKey);
        this._envCache.delete(oldestKey);
        this._envCrossfadeKeys.delete(oldestKey);
        if (oldestRt && oldestRt !== rt) oldestRt.dispose();
      }
      this._envCache.set(key, rt);
    }

    this.scene.environment = rt.texture;
    if (staleRt) staleRt.dispose();
    this._appliedEnvKey = key;
    this._appliedEnvBucket = this._envKeyBucket;
    this._appliedEnvWeather = this._envKeyWeather;
    this._appliedEnvSeason = this._envKeySeason;
    this._appliedEnvPreset = this._envKeyPreset;
    this._appliedEnvTier = this._envKeyTier;
    this._pendingEnvFinalize = false;
  }

  _createRain() {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(this.rainCount * 6);
    const ends = new Float32Array(this.rainCount * 2);
    const brights = new Float32Array(this.rainCount * 2);
    this._rainLengths = new Float32Array(this.rainCount);
    this._rainSpeeds = new Float32Array(this.rainCount);
    for (let i = 0; i < this.rainCount; i++) {
      const x = (Math.random() - 0.5) * 220;
      const y = Math.random() * 110;
      const z = (Math.random() - 0.5) * 220;
      // 3 depth-layered streak lengths (3.2m..6.8m) with matched fall speed & brightness
      const r = Math.random();
      let len;
      let spd;
      let br;
      if (r < 0.42) {
        len = 3.2 + Math.random() * 1.0;
        spd = 0.85 + Math.random() * 0.14;
        br = 0.72 + Math.random() * 0.16;
      } else if (r < 0.80) {
        len = 4.2 + Math.random() * 1.3;
        spd = 0.98 + Math.random() * 0.14;
        br = 0.90 + Math.random() * 0.18;
      } else {
        len = 5.5 + Math.random() * 1.3;
        spd = 1.10 + Math.random() * 0.14;
        br = 1.08 + Math.random() * 0.20;
      }
      this._rainLengths[i] = len;
      this._rainSpeeds[i] = spd;
      pos[i * 6] = x;
      pos[i * 6 + 1] = y;
      pos[i * 6 + 2] = z;
      pos[i * 6 + 3] = x - 0.14 * len;
      pos[i * 6 + 4] = y - len;
      pos[i * 6 + 5] = z - 0.05 * len;
      ends[i * 2] = 0.0;
      ends[i * 2 + 1] = 1.0;
      brights[i * 2] = br;
      brights[i * 2 + 1] = br;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aEnd', new THREE.BufferAttribute(ends, 1));
    geo.setAttribute('aBright', new THREE.BufferAttribute(brights, 1));

    this._rainUniforms = {
      uColor: { value: new THREE.Color('#b8cfe6') },
      uOpacity: { value: 0.48 },
      uRimBoost: { value: 0.18 },
      uGust: { value: 0.0 },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this._rainUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        attribute float aEnd;
        attribute float aBright;
        uniform float uGust;
        varying float vEnd;
        varying float vDistFade;
        varying float vBright;
        void main() {
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          float dist = max(1.0, -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
          vEnd = aEnd;
          vDistFade = smoothstep(138.0, 22.0, dist) * smoothstep(1.8, 6.5, dist);
          vBright = aBright * (1.0 + abs(uGust) * 0.16);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uRimBoost;
        varying float vEnd;
        varying float vDistFade;
        varying float vBright;
        void main() {
          float taper = smoothstep(0.0, 0.25, vEnd) * (0.28 + 0.72 * vEnd);
          float tipSpec = smoothstep(0.72, 1.0, vEnd);
          vec3 col = uColor * (0.88 + 0.34 * tipSpec) + vec3(uRimBoost * (0.45 + 0.55 * tipSpec));
          float alpha = clamp(uOpacity * taper * vDistFade * vBright, 0.0, 0.92);
          if (alpha < 0.015) discard;
          gl_FragColor = vec4(col, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    const lines = new THREE.LineSegments(geo, mat);
    lines.frustumCulled = false;
    return lines;
  }

  _createSnow() {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(this.snowCount * 3);
    const sizes = new Float32Array(this.snowCount);
    const phases = new Float32Array(this.snowCount);
    this._snowSpeeds = new Float32Array(this.snowCount);
    this._snowLayers = new Uint8Array(this.snowCount);
    for (let i = 0; i < this.snowCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 220;
      pos[i * 3 + 1] = Math.random() * 100;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 220;
      phases[i] = Math.random() * Math.PI * 2;
      // 3 depth-layered flake classes: 0 = fine distant snow veil, 1 = medium flurry, 2 = crisp foreground flakes
      const r = Math.random();
      if (r < 0.45) {
        this._snowLayers[i] = 0;
        sizes[i] = 0.58 + Math.random() * 0.28;
        this._snowSpeeds[i] = 0.58 + Math.random() * 0.28;
      } else if (r < 0.83) {
        this._snowLayers[i] = 1;
        sizes[i] = 0.95 + Math.random() * 0.40;
        this._snowSpeeds[i] = 0.86 + Math.random() * 0.34;
      } else {
        this._snowLayers[i] = 2;
        sizes[i] = 1.48 + Math.random() * 0.52;
        this._snowSpeeds[i] = 1.12 + Math.random() * 0.38;
      }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this._snowUniforms = {
      uTime: this.skyUniforms.uTime,
      uColor: { value: new THREE.Color('#ffffff') },
      uOpacity: { value: 0.9 },
      uPixelRatio: { value: 1.0 },
      uWindGust: { value: 0.0 },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this._snowUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uWindGust;
        varying float vTwinkle;
        varying float vDepthAlpha;
        varying float vGustShear;
        void main() {
          vec3 p = position;
          float fgWeight = smoothstep(0.95, 1.65, aSize);
          p.x += sin(uTime * 1.45 + aPhase) * 0.35 + uWindGust * 0.42 * fgWeight;
          p.z += cos(uTime * 1.18 + aPhase * 1.3) * 0.28;
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          float dist = max(6.0, -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
          vGustShear = clamp(uWindGust * fgWeight * 0.55, -0.55, 0.55);
          gl_PointSize = clamp(aSize * (1.0 + abs(vGustShear) * 0.35) * uPixelRatio * (180.0 / dist), 1.6, 18.0);
          vTwinkle = 0.82 + 0.18 * sin(uTime * (1.8 + fract(aPhase * 2.7) * 2.2) + aPhase);
          vDepthAlpha = smoothstep(145.0, 28.0, dist) * smoothstep(2.5, 9.0, dist);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vTwinkle;
        varying float vDepthAlpha;
        varying float vGustShear;
        void main() {
          vec2 uv = (gl_PointCoord - 0.5) * 2.0;
          float shear = vGustShear;
          uv.x -= uv.y * shear * 0.65;
          uv.x /= (1.0 + abs(shear) * 0.55);
          uv.y *= (1.0 + abs(shear) * 0.25);
          float d = length(uv);
          if (d > 1.0) discard;
          float soft = (1.0 - smoothstep(0.18, 1.0, d));
          float core = 1.0 - smoothstep(0.0, 0.55, d);
          float alpha = (soft * 0.72 + core * 0.28) * vTwinkle * vDepthAlpha * uOpacity;
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(uColor, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    return pts;
  }

  _createLeafTexture(size = 64) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const c = size * 0.5;
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(-0.35);
    const grad = ctx.createRadialGradient(-size * 0.06, -size * 0.06, size * 0.04, 0, 0, size * 0.44);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.75, 'rgba(248, 244, 236, 0.94)');
    grad.addColorStop(1, 'rgba(235, 228, 215, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.42);
    ctx.quadraticCurveTo(size * 0.30, -size * 0.12, size * 0.18, size * 0.18);
    ctx.quadraticCurveTo(0, size * 0.42, 0, size * 0.44);
    ctx.quadraticCurveTo(0, size * 0.42, -size * 0.18, size * 0.18);
    ctx.quadraticCurveTo(-size * 0.30, -size * 0.12, 0, -size * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createSeasonalLeaves() {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(this.leafCount * 3);
    const colors = new Float32Array(this.leafCount * 3);
    this._leafSeeds = new Float32Array(this.leafCount * 3);
    for (let i = 0; i < this.leafCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 150;
      pos[i * 3 + 1] = Math.random() * 38;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 150;
      this._leafSeeds[i * 3] = Math.random() * Math.PI * 2;     // phase
      this._leafSeeds[i * 3 + 1] = 0.65 + Math.random() * 0.75; // fall speed scale
      this._leafSeeds[i * 3 + 2] = 0.6 + Math.random() * 0.9;   // flutter/sway amp
      colors[i * 3] = 1;
      colors[i * 3 + 1] = 1;
      colors[i * 3 + 2] = 1;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const leafTex = this._createLeafTexture(64);
    const mat = new THREE.PointsMaterial({
      map: leafTex,
      vertexColors: true,
      color: '#ffffff',
      size: 1.05,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.92,
      alphaTest: 0.05,
      depthWrite: false,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    return pts;
  }

  _updateLeafColors(effectiveSeason) {
    if (!this.leafMesh?.geometry) return;
    if (effectiveSeason === 'winter') return;
    if (this._appliedLeafSeason === effectiveSeason) return;
    const paletteHex = LEAF_SEASON_PALETTES[effectiveSeason];
    if (!paletteHex) return;
    const palette = paletteHex.map((h) => new THREE.Color(h));
    const colAttr = this.leafMesh.geometry.attributes.color;
    const arr = colAttr.array;
    const tmp = this._cTmp;
    for (let i = 0; i < this.leafCount; i++) {
      const pick = palette[i % palette.length];
      const shade = 0.86 + (((i * 29) % 19) / 18) * 0.24;
      tmp.copy(pick).multiplyScalar(shade);
      arr[i * 3] = tmp.r;
      arr[i * 3 + 1] = tmp.g;
      arr[i * 3 + 2] = tmp.b;
    }
    colAttr.needsUpdate = true;
    this._appliedLeafSeason = effectiveSeason;
  }

  _ensureTreeCrownCache() {
    if (this._treeCrownCache || !this.campus?.group) return this._treeCrownCache;
    const cache = [];
    for (const [species, meshName] of TREE_SPECIES_MESH_NAMES) {
      const mesh = this.campus.group.getObjectByName(meshName);
      if (!mesh || !mesh.isInstancedMesh) continue;
      const count = mesh.count || 0;
      const hashes = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        // Deterministic per-tree [0, 1) hash
        const v = Math.sin((i + 1) * 12.9898 + species.length * 78.233) * 43758.5453;
        hashes[i] = v - Math.floor(v);
      }
      cache.push({ species, mesh, count, hashes });
    }
    if (cache.length > 0) {
      this._treeCrownCache = cache;
    }
    return this._treeCrownCache;
  }

  _applySeasonalFoliage(effectiveSeason) {
    const cache = this._ensureTreeCrownCache();
    if (!cache || !cache.length) return;
    if (this._appliedFoliageSeason === effectiveSeason) return;
    const specPalettes = SEASON_FOLIAGE_PALETTES[effectiveSeason] || SEASON_FOLIAGE_PALETTES.autumn;
    const col = this._cTmp;

    for (let s = 0; s < cache.length; s++) {
      const { species, mesh, count, hashes } = cache[s];
      if (effectiveSeason === 'spring' && species === 'ornamental') {
        const blossoms = specPalettes.ornamentalBlossom.map((h) => new THREE.Color(h));
        const greens = specPalettes.ornamentalGreen.map((h) => new THREE.Color(h));
        for (let i = 0; i < count; i++) {
          const h = hashes[i];
          const isBlossom = h < 0.45;
          const list = isBlossom ? blossoms : greens;
          const idx = Math.floor(((h * 31.7) % 1) * list.length);
          const shade = 0.90 + ((h * 17.3) % 1) * 0.20;
          col.copy(list[idx]).multiplyScalar(shade);
          mesh.setColorAt(i, col);
        }
      } else {
        const hexList = specPalettes[species] || specPalettes.maple;
        const colors = hexList.map((h) => new THREE.Color(h));
        for (let i = 0; i < count; i++) {
          const h = hashes[i];
          const idx = Math.min(colors.length - 1, Math.floor(h * colors.length));
          const shade = 0.88 + ((h * 19.7) % 1) * 0.24;
          col.copy(colors[idx]).multiplyScalar(shade);
          mesh.setColorAt(i, col);
        }
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    this._appliedFoliageSeason = effectiveSeason;
  }

  _resetLightningState() {
    if (this._lightningActive) {
      if (this.skyUniforms) {
        this.skyUniforms.uMidColor.value.copy(this._baseSkyMid);
        this.skyUniforms.uHorizonColor.value.copy(this._baseSkyHorizon);
        this._syncHorizonFog();
      }
      this.hemi.intensity = this._baseHemiIntensity;
      this.sun.intensity = this._baseSunIntensity;
      if (this.cloudMat) {
        this.cloudMat.emissiveIntensity = this._baseCloudEmissiveIntensity;
      }
      const baseBloom = Number.isFinite(this._smoothedBloomStrength) ? this._smoothedBloomStrength : this._baseBloomStrength;
      this._postFxProfile.bloomStrength = Math.max(0.0, Math.min(0.50, baseBloom));
    }
    if (this.skyUniforms?.uLightningStrength) {
      this.skyUniforms.uLightningStrength.value = 0;
    }
    this._lightningActive = false;
    this._lightningAge = -1;
    this._thunderTimer = -1;
    this._lightningCooldown = 16 + Math.random() * 14;
  }

  _updateLightning(dt) {
    if (this.weather !== 'rain') {
      if (
        this._lightningActive ||
        this._thunderTimer >= 0 ||
        (this.skyUniforms?.uLightningStrength?.value ?? 0) > 0
      ) {
        this._resetLightningState();
      }
      return;
    }

    if (this._thunderTimer > 0) {
      this._thunderTimer -= dt;
      if (this._thunderTimer <= 0) {
        this._thunderTimer = -1;
        if (typeof window !== 'undefined') {
          window.__CORNELL__?.audio?.playThunder?.(this._thunderIntensity);
        }
      }
    }

    if (this._lightningAge >= 0) {
      this._lightningAge += dt;
      if (this._lightningAge >= this._lightningDuration) {
        if (this.skyUniforms) {
          this.skyUniforms.uMidColor.value.copy(this._baseSkyMid);
          this.skyUniforms.uHorizonColor.value.copy(this._baseSkyHorizon);
          if (this.skyUniforms.uLightningStrength) {
            this.skyUniforms.uLightningStrength.value = 0;
          }
          this._syncHorizonFog();
        }
        this.hemi.intensity = this._baseHemiIntensity;
        this.sun.intensity = this._baseSunIntensity;
        if (this.cloudMat) {
          this.cloudMat.emissiveIntensity = this._baseCloudEmissiveIntensity;
        }
        const baseBloom = Number.isFinite(this._smoothedBloomStrength) ? this._smoothedBloomStrength : this._baseBloomStrength;
        this._postFxProfile.bloomStrength = Math.max(0.0, Math.min(0.50, baseBloom));
        this._lightningAge = -1;
        this._lightningActive = false;
      } else {
        const p = this._lightningAge / this._lightningDuration;
        // Soft non-strobing double-pulse sheet-lightning envelope
        const pulse1 = Math.exp(-Math.pow((p - 0.22) / 0.14, 2));
        const pulse2 = 0.68 * Math.exp(-Math.pow((p - 0.64) / 0.18, 2));
        const fadeOut = 1.0 - smoothstep01((p - 0.80) / 0.20);
        const env = Math.min(1.0, (pulse1 + pulse2) * fadeOut) * this._lightningStrength;

        if (this.skyUniforms) {
          this.skyUniforms.uMidColor.value.copy(this._baseSkyMid).lerp(this._lightningTint, env * 0.18);
          this.skyUniforms.uHorizonColor.value.copy(this._baseSkyHorizon).lerp(this._lightningTint, env * 0.22);
          if (this.skyUniforms.uLightningStrength) {
            this.skyUniforms.uLightningStrength.value = Math.max(0, Math.min(1, env));
          }
          this._syncHorizonFog();
        }
        this.hemi.intensity = this._baseHemiIntensity + env * 0.48;
        this.sun.intensity = this._baseSunIntensity + env * 0.56;
        if (this.cloudMat) {
          this.cloudMat.emissiveIntensity = this._baseCloudEmissiveIntensity + env * 0.36;
        }
        // env already carries _lightningStrength
        const baseBloom = Number.isFinite(this._smoothedBloomStrength) ? this._smoothedBloomStrength : this._baseBloomStrength;
        this._postFxProfile.bloomStrength = Math.max(0.0, Math.min(0.50, baseBloom + env * 0.10));
      }
      return;
    }

    this._lightningCooldown -= dt;
    if (this._lightningCooldown <= 0) {
      this._lightningCooldown = 16 + Math.random() * 14;
      this._lightningDuration = 0.24 + Math.random() * 0.06;
      this._lightningStrength = 0.48 + Math.random() * 0.32;
      this._lightningAge = 0;
      this._lightningActive = true;
      if (this.skyUniforms?.uLightningDir) {
        const az = Math.random() * Math.PI * 2;
        const elevY = 0.16 + Math.random() * 0.16;
        const horiz = Math.sqrt(Math.max(0.01, 1 - elevY * elevY));
        this.skyUniforms.uLightningDir.value
          .set(Math.cos(az) * horiz, elevY, Math.sin(az) * horiz)
          .normalize();
      }
      this._thunderIntensity = Math.min(1.0, 0.50 + this._lightningStrength * 0.50);
      this._thunderTimer = 0.7 + (1.0 - this._lightningStrength) * 1.6;
    }
  }

  _createAtmosphereMotes() {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(this.moteCount * 3);
    this._moteSeeds = new Float32Array(this.moteCount * 2);
    for (let i = 0; i < this.moteCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 140;
      pos[i * 3 + 1] = Math.random() * 34;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 140;
      this._moteSeeds[i * 2] = Math.random() * Math.PI * 2;
      this._moteSeeds[i * 2 + 1] = 0.45 + Math.random() * 0.75;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

    const moteTex = this._makeRadialSpriteTexture([
      [0, 'rgba(255, 255, 255, 1.0)'],
      [0.35, 'rgba(255, 248, 232, 0.65)'],
      [0.72, 'rgba(255, 235, 200, 0.14)'],
      [1, 'rgba(255, 235, 200, 0)'],
    ], 64);

    const mat = new THREE.PointsMaterial({
      map: moteTex,
      color: '#ffd89c',
      size: 0.65,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    return pts;
  }

  _createFireflies() {
    const totalCount = this.fireflyCount;
    const origins = new Float32Array(totalCount * 3);
    const params = new Float32Array(totalCount * 4);

    let seed = 482917;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const getGroundY = (x, z) => (this.terrain?.getHeight ? this.terrain.getHeight(x, z) : 0);
    let cursor = 0;

    const pushFirefly = (x, y, z) => {
      if (cursor >= totalCount) return;
      origins[cursor * 3] = x;
      origins[cursor * 3 + 1] = y;
      origins[cursor * 3 + 2] = z;
      params[cursor * 4] = rand(); // phase
      params[cursor * 4 + 1] = 1.15 + rand() * 1.45; // freq
      params[cursor * 4 + 2] = 0.65 + rand() * 1.45; // driftRadius
      params[cursor * 4 + 3] = 0.55 + rand() * 0.65; // scale
      cursor++;
    };

    // Zone 1: Beebe Lake shorelines & island (85 fireflies)
    const z1Target = 85;
    let z1Added = 0;
    for (let attempt = 0; attempt < 2400 && z1Added < z1Target; attempt++) {
      const x = 410 + rand() * 480;
      const z = -485 + rand() * 250;
      const wd = this.terrain?.getWaterDistance ? this.terrain.getWaterDistance(x, z) : 8;
      if (wd < 1 || wd > 24) continue;
      pushFirefly(x, getGroundY(x, z) + 1.0 + rand() * 3.5, z);
      z1Added++;
    }
    while (z1Added < z1Target && cursor < totalCount) {
      const x = 420 + rand() * 460;
      const z = -475 + rand() * 230;
      pushFirefly(x, getGroundY(x, z) + 1.0 + rand() * 3.5, z);
      z1Added++;
    }

    // Zone 2: Cornell Botanic Gardens & Nevin terraces (55 fireflies)
    for (let i = 0; i < 55 && cursor < totalCount; i++) {
      const x = 735 + rand() * 120;
      const z = -230 + rand() * 135;
      pushFirefly(x, getGroundY(x, z) + 0.9 + rand() * 3.3, z);
    }

    // Zone 3: Arts Quad lawn & tree canopy edges (60 fireflies)
    for (let i = 0; i < 60 && cursor < totalCount; i++) {
      const x = -42 + rand() * 106;
      const z = -292 + rand() * 260;
      pushFirefly(x, getGroundY(x, z) + 1.0 + rand() * 4.0, z);
    }

    // Zone 4: Fall Creek & Cascadilla gorge rim clearings (remaining 60 fireflies)
    const remaining = totalCount - cursor;
    const fallCount = Math.floor(remaining * 0.5);
    for (let i = 0; i < fallCount && cursor < totalCount; i++) {
      const x = -180 + rand() * 540;
      const z = -510 + rand() * 120;
      pushFirefly(x, getGroundY(x, z) + 1.2 + rand() * 3.3, z);
    }
    while (cursor < totalCount) {
      const x = -220 + rand() * 480;
      const z = 430 + rand() * 105;
      pushFirefly(x, getGroundY(x, z) + 1.2 + rand() * 3.3, z);
    }

    const geo = new THREE.PlaneGeometry(1, 1);
    geo.setAttribute('aOrigin', new THREE.InstancedBufferAttribute(origins, 3));
    geo.setAttribute('aParams', new THREE.InstancedBufferAttribute(params, 4));

    const fireflyUniforms = THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
      },
    ]);
    fireflyUniforms.uTime = this.skyUniforms.uTime;
    this._fireflyUniforms = fireflyUniforms;

    const mat = new THREE.ShaderMaterial({
      uniforms: fireflyUniforms,
      transparent: true,
      depthWrite: false,
      fog: true,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 aOrigin;
        attribute vec4 aParams;
        uniform float uTime;
        varying vec2 vUv;
        varying float vPhase;
        varying float vFreq;
        varying float vDistFade;
        #include <fog_pars_vertex>

        void main() {
          vUv = uv;
          float phase = aParams.x;
          float freq = aParams.y;
          float driftR = aParams.z;
          float scale = aParams.w;
          vPhase = phase;
          vFreq = freq;

          vec3 center = aOrigin + vec3(
            sin(uTime * 0.42 + phase * 6.2831) * driftR,
            sin(uTime * 0.68 + phase * 11.3) * 0.55 + cos(uTime * 0.31 + phase * 4.7) * 0.35,
            cos(uTime * 0.37 + phase * 8.1) * driftR
          );

          vec4 mvPosition = modelViewMatrix * vec4(center, 1.0);
          float viewDist = length(mvPosition.xyz);
          vDistFade = smoothstep(260.0, 90.0, viewDist);
          mvPosition.xy += position.xy * scale;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;
        varying float vPhase;
        varying float vFreq;
        varying float vDistFade;
        #include <fog_pars_fragment>

        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r2 = dot(p, p);
          if (r2 > 1.0) discard;

          float pulse = pow(0.5 + 0.5 * sin(uTime * vFreq + vPhase * 6.2831), 5.0);
          float restGate = smoothstep(0.18, 0.55, 0.5 + 0.5 * sin(uTime * (0.16 + vFreq * 0.05) + vPhase * 17.3));
          float blink = 0.06 + 0.94 * pulse * restGate;

          float core = exp(-r2 * 14.0);
          float halo = exp(-r2 * 3.4) * 0.56;
          float alpha = (core + halo) * blink * vDistFade * uOpacity;
          if (alpha < 0.004) discard;

          vec3 col = mix(vec3(0.482, 0.878, 0.235), vec3(0.910, 1.0, 0.502), clamp(core * 1.4, 0.0, 1.0));
          gl_FragColor = vec4(col * (1.25 + core * 0.9), alpha);
          #include <fog_fragment>
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    const mesh = new THREE.InstancedMesh(geo, mat, totalCount);
    mesh.userData.noBatch = true;
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    mesh.visible = false;
    const id = new THREE.Matrix4();
    for (let i = 0; i < totalCount; i++) mesh.setMatrixAt(i, id);
    mesh.instanceMatrix.needsUpdate = true;
    return mesh;
  }

  _patchWetPavementMaterials() {
    const entries = [];
    if (this.campus?.roadMaterial) entries.push({ mat: this.campus.roadMaterial, isRoad: true });
    if (this.campus?.pathMaterial) entries.push({ mat: this.campus.pathMaterial, isRoad: false });
    if (!entries.length || !this.skyUniforms) return;

    this._pavementUniforms = {
      uTime: this.skyUniforms.uTime,
      uRainWet: { value: 0 },
      uRainActive: { value: 0 },
      uSkySheen: { value: new THREE.Color('#8ec5e8') },
      uHorizonColor: this.skyUniforms.uHorizonColor,
      uSunDir: this.skyUniforms.uSunDir,
      uWetSheenStrength: { value: 0.28 },
      uCloudMottleStrength: { value: 0.0 },
      uCloudMottleOffset: { value: this._cloudMottleOffset },
    };

    const uniforms = this._pavementUniforms;
    for (const { mat, isRoad } of entries) {
      mat.userData.keepWetness = true;
      mat.userData.keepShaderHook = true;
      const cacheKey = isRoad ? 'cornell-wet-pavement-v4-road' : 'cornell-wet-pavement-v4-path';
      mat.customProgramCacheKey = () => cacheKey;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = uniforms.uTime;
        shader.uniforms.uRainWet = uniforms.uRainWet;
        shader.uniforms.uRainActive = uniforms.uRainActive;
        shader.uniforms.uSkySheen = uniforms.uSkySheen;
        shader.uniforms.uHorizonColor = uniforms.uHorizonColor;
        shader.uniforms.uSunDir = uniforms.uSunDir;
        shader.uniforms.uWetSheenStrength = uniforms.uWetSheenStrength;
        shader.uniforms.uCloudMottleStrength = uniforms.uCloudMottleStrength;
        shader.uniforms.uCloudMottleOffset = uniforms.uCloudMottleOffset;

        shader.vertexShader =
          'varying vec3 vWetWorldPos;\nvarying vec3 vWetWorldNormal;\nvarying vec2 vWetUv;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
             vWetWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
             vWetWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
             #if defined( USE_UV )
               vWetUv = uv;
             #else
               vWetUv = vec2(0.5, 0.0);
             #endif`
          );

        shader.fragmentShader =
          `#define CORNELL_WET_ROAD ${isRoad ? 1 : 0}
           uniform float uTime;
           uniform float uRainWet;
           uniform float uRainActive;
           uniform vec3 uSkySheen;
           uniform vec3 uHorizonColor;
           uniform vec3 uSunDir;
           uniform float uWetSheenStrength;
           uniform float uCloudMottleStrength;
           uniform vec2 uCloudMottleOffset;
           varying vec3 vWetWorldPos;
           varying vec3 vWetWorldNormal;
           varying vec2 vWetUv;

           float wetHash(vec2 c) {
             vec3 q = fract(vec3(c.xyx) * 0.1031);
             q += dot(q, q.yzx + 33.33);
             return fract((q.x + q.y) * q.z);
           }

           float wetNoise(vec2 p) {
             vec2 i = floor(p);
             vec2 f = fract(p);
             f = f * f * (3.0 - 2.0 * f);
             return mix(
               mix(wetHash(i), wetHash(i + vec2(1.0, 0.0)), f.x),
               mix(wetHash(i + vec2(0.0, 1.0)), wetHash(i + vec2(1.0, 1.0)), f.x),
               f.y
             );
           }

           vec3 wetRippleHash(vec2 c) {
             vec3 q = fract(vec3(c.xyx) * vec3(0.1031, 0.1030, 0.0973));
             q += dot(q, q.yxz + 33.33);
             return fract((q.xxy + q.yzz) * q.zyx);
           }

           vec2 wetRainRings(vec2 xz, float cells, float rate, float footprint) {
             vec2 p = xz * cells;
             float fade = 1.0 - smoothstep(0.12, 0.42, footprint * cells);
             if (fade <= 0.0) return vec2(0.0);
             vec2 cell = floor(p);
             float seed = wetRippleHash(cell).x;
             float cycle = uTime * rate + seed;
             float age = fract(cycle);
             vec3 h = wetRippleHash(cell + floor(cycle) * 7.0);
             vec2 d = fract(p) - 0.5 - (h.yz - 0.5) * 0.3;
             float dist = length(d);
             float front = dist - age * 0.34;
             float ring = sin(front * 46.0) * exp(-front * front * 260.0) * (1.0 - age) * step(0.35, h.x);
             return d / max(dist, 0.001) * ring * fade;
           }
` + shader.fragmentShader;

        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           float pPuddle = 0.0;
           float pWetRim = 0.0;
           float pWheelTrack = 0.0;
           if (uRainWet > 0.005) {
             float pBasin = wetNoise(vWetWorldPos.xz * 0.042);
             float pMid = wetNoise(vWetWorldPos.xz * 0.115 + vec2(13.7, 7.1));
             float pFine = wetNoise(vWetWorldPos.xz * 0.31 - vec2(4.3, 9.2));
             float pMask = pBasin * 0.50 + pMid * 0.33 + pFine * 0.17;
             pPuddle = smoothstep(0.50, 0.72, pMask);
             pWetRim = smoothstep(0.36, 0.56, pMask) * (1.0 - pPuddle * 0.55);
             #if CORNELL_WET_ROAD
               float pUFilt = max(fwidth(vWetUv.x), 0.004);
               float pUFade = 1.0 - smoothstep(0.06, 0.22, pUFilt);
               float pLaneL = 1.0 - smoothstep(0.045, 0.095 + pUFilt * 1.5, abs(vWetUv.x - 0.28));
               float pLaneR = 1.0 - smoothstep(0.045, 0.095 + pUFilt * 1.5, abs(vWetUv.x - 0.72));
               float pRutA = wetNoise(vec2(vWetUv.x * 4.5, vWetUv.y * 0.65) + vWetWorldPos.xz * 0.025);
               float pRutB = wetNoise(vec2(vWetUv.x * 9.0, vWetUv.y * 1.45) + vec2(5.3, 11.7));
               float pRutMask = smoothstep(0.24, 0.72, pRutA * 0.65 + pRutB * 0.35);
               pWheelTrack = max(pLaneL, pLaneR) * pRutMask * pUFade;
             #endif
             diffuseColor.rgb *= 1.0 - uRainWet * (0.12 + 0.22 * pWetRim + 0.24 * pPuddle + 0.14 * pWheelTrack);
           }
           if (uCloudMottleStrength > 0.005) {
             float mCamDist = length(cameraPosition - vWetWorldPos);
             float mDistFade = 1.0 - smoothstep(140.0, 260.0, mCamDist);
             float mWetFade = 1.0 - uRainWet * 0.85;
             float mGate = uCloudMottleStrength * mDistFade * mWetFade;
             if (mGate > 0.003) {
               float mOct1 = wetNoise(vWetWorldPos.xz * 0.012 + uCloudMottleOffset);
               float mOct2 = wetNoise(vWetWorldPos.xz * 0.029 - uCloudMottleOffset * 0.6);
               float mCloud = (mOct1 * 0.64 + mOct2 * 0.36) * 2.0 - 1.0;
               diffuseColor.rgb *= 1.0 + vec3(0.068, 0.058, 0.042) * (mCloud * mGate);
             }
           }`
        );

        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
           if (uRainWet > 0.005) {
             float pTargetRough = max(0.04, mix(0.34, 0.05, pPuddle) - 0.06 * pWetRim);
             #if CORNELL_WET_ROAD
               pTargetRough = mix(pTargetRough, 0.06, pWheelTrack * 0.85);
             #endif
             roughnessFactor = mix(roughnessFactor, pTargetRough, uRainWet);
           }`
        );

        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `if (uRainWet > 0.005) {
             vec3 pToCam = cameraPosition - vWetWorldPos;
             float pCamDist = length(pToCam);
             vec3 pV = pToCam / max(pCamDist, 1e-4);
             vec3 pN = normalize(vWetWorldNormal);
             if (pPuddle > 0.04 && uRainActive > 0.01) {
               float pDistFade = 1.0 - smoothstep(24.0, 72.0, pCamDist);
               if (pDistFade > 0.005) {
                 float pFoot = max(fwidth(vWetWorldPos.x), fwidth(vWetWorldPos.z));
                 vec2 pRip = wetRainRings(vWetWorldPos.xz, 0.85, 1.20, pFoot);
                 pRip += wetRainRings(vWetWorldPos.xz + vec2(4.1, 2.3), 0.48, 0.90, pFoot) * 0.75;
                 pN = normalize(pN + vec3(pRip.x, 0.0, pRip.y) * 0.28 * pPuddle * uRainActive * pDistFade);
               }
             }
             float pNdotV = max(dot(pN, pV), 0.0);
             float pFresnel = 0.02 + 0.98 * pow(1.0 - pNdotV, 4.4);
             vec3 pReflCol = mix(uSkySheen, uHorizonColor, smoothstep(0.15, 0.85, 1.0 - pNdotV));
             outgoingLight += pReflCol * pFresnel * (0.12 + 0.58 * pPuddle + 0.34 * pWheelTrack) * uRainWet;
             vec3 pH = normalize(normalize(uSunDir) + pV);
             float pNdotH = max(dot(pN, pH), 0.0);
             float pSpecBroad = pow(pNdotH, 24.0) * (0.28 + 0.22 * pWetRim + 0.16 * pWheelTrack);
             float pSpecTight = pow(pNdotH, 112.0) * (1.25 * pPuddle + 0.85 * pWheelTrack);
             float pGraze = smoothstep(0.20, 0.90, 1.0 - pNdotV);
             vec3 pGlintCol = mix(mix(uHorizonColor, vec3(1.0), 0.45), uSkySheen, 0.18 + 0.24 * pGraze);
             outgoingLight += pGlintCol * (pSpecBroad + pSpecTight) * uWetSheenStrength * uRainWet;
           }
           #include <opaque_fragment>`
        );
      };
      mat.needsUpdate = true;
    }
  }

  _syncWetPavementState() {
    const isWinter = this.weather === 'winter' || this.season === 'winter';
    const wet = isWinter ? 0 : (Number.isFinite(this._rainWetness) ? Math.max(0, Math.min(1, this._rainWetness)) : 0);
    const rainActive = isWinter ? 0 : (Number.isFinite(this._rainActive) ? Math.max(0, Math.min(1, this._rainActive)) : 0);
    if (this._pavementUniforms) {
      this._pavementUniforms.uRainWet.value = wet;
      this._pavementUniforms.uRainActive.value = rainActive;
      const su = this.skyUniforms;
      const w = this._weatherWeights;
      const wRain = w && Number.isFinite(w.rain) ? Math.max(0, Math.min(1, w.rain)) : (this.weather === 'rain' ? 1 : 0);
      const mw = this._moodWeights;
      const nightW = mw && Number.isFinite(mw.nightW) ? Math.max(0, Math.min(1, mw.nightW)) : (this.timePreset === 'night' ? 1 : 0);
      const twilightW = mw && Number.isFinite(mw.twilightW) ? Math.max(0, Math.min(1, mw.twilightW)) : (this.timePreset === 'sunset' ? 1 : 0);
      const hrs = normalizeHours(this.timeHours);
      const dawnPeak = smoothstep01((hrs - 4.95) / 1.15) * (1.0 - smoothstep01((hrs - 6.85) / 1.6));
      const duskPeak = smoothstep01((hrs - 15.85) / 1.8) * (1.0 - smoothstep01((hrs - 19.1) / 1.55));
      const goldenPeak = Math.max(dawnPeak * 0.94, duskPeak);
      const sunElev = Number.isFinite(this._sunDir?.y) ? Math.max(0, Math.min(1, this._sunDir.y)) : 0.35;

      if (su) {
        const stormDarken = Number.isFinite(su.uStormDarken?.value) ? Math.max(0, Math.min(1, su.uStormDarken.value)) : 0;
        const moonSheen = Number.isFinite(su.uMoonSheen?.value) ? Math.max(0, Math.min(1, su.uMoonSheen.value)) : 0;
        const sheen = this._pavementUniforms.uSkySheen.value;
        sheen.copy(su.uMidColor.value)
          .lerp(su.uZenithColor.value, 0.20 * (1.0 - twilightW * 0.5))
          .lerp(su.uHorizonColor.value, 0.32 + 0.16 * goldenPeak);
        const warmTint = goldenPeak * (1.0 - nightW) * (1.0 - wRain * 0.72) * 0.26;
        if (warmTint > 0.001) {
          sheen.lerp(su.uSunGlowColor.value, warmTint);
        }
        const overcastAmt = Math.max(0, Math.min(1, wRain * 0.42 + stormDarken * 0.28));
        if (overcastAmt > 0.001) {
          const luma = sheen.r * 0.2126 + sheen.g * 0.7152 + sheen.b * 0.0722;
          this._cPavementSheen.setRGB(luma * 0.90, luma * 0.97, luma * 1.06);
          sheen.lerp(this._cPavementSheen, overcastAmt * 0.65);
          sheen.multiplyScalar(1.0 - overcastAmt * 0.18);
        }
        const lunarShift = Math.max(0, Math.min(0.65, nightW * 0.38 + moonSheen * 0.28));
        if (lunarShift > 0.001) {
          sheen.lerp(this._cPavementNight, lunarShift * 0.55);
        }
        if (!Number.isFinite(sheen.r) || !Number.isFinite(sheen.g) || !Number.isFinite(sheen.b)) {
          sheen.set('#7c93ab');
        }
      }

      const rawSheenStrength =
        (0.24 + 0.06 * sunElev + 0.10 * goldenPeak - 0.10 * nightW) * (1.0 - 0.18 * wRain);
      this._pavementUniforms.uWetSheenStrength.value = Number.isFinite(rawSheenStrength)
        ? Math.max(0.12, Math.min(0.38, rawSheenStrength))
        : 0.24;
    }
    if (this.campus?.roadMaterial) {
      this.campus.roadMaterial.roughness = isWinter ? 0.82 : lerpNum(1.0, 0.36, wet);
      this.campus.roadMaterial.metalness = isWinter ? 0.08 : lerpNum(0.08, 0.32, wet);
      this.campus.roadMaterial.envMapIntensity = lerpNum(1.0, 1.45, wet);
    }
    if (this.campus?.pathMaterial) {
      this.campus.pathMaterial.roughness = isWinter ? 0.88 : lerpNum(1.0, 0.44, wet);
      this.campus.pathMaterial.metalness = isWinter ? 0.04 : lerpNum(0.04, 0.22, wet);
      this.campus.pathMaterial.envMapIntensity = lerpNum(1.0, 1.45, wet);
    }
  }

  setWeather(mode) {
    const prevWeather = this.weather;
    this.weather = mode;
    if (mode === 'winter') {
      if (this.season !== 'winter') {
        this._nonWinterSeason = this.season;
      }
      this.season = 'winter';
    } else if (prevWeather === 'winter' && !this._explicitWinterSeason && this.season === 'winter') {
      this.season = this._nonWinterSeason || 'autumn';
    }
    this._setTargetWeatherWeights(mode);
    if (mode !== 'rain') {
      this._resetLightningState();
    }
    this.apply({ finalizeEnv: true });
  }

  setSeason(season) {
    if (typeof season !== 'string') return this.season;
    const s = season.trim().toLowerCase();
    if (!VALID_SEASONS.has(s)) return this.season;
    this.season = s;
    if (s === 'winter') {
      this._explicitWinterSeason = true;
    } else {
      this._nonWinterSeason = s;
      this._explicitWinterSeason = false;
      if (this.weather === 'winter') {
        this.weather = 'clear';
        this._setTargetWeatherWeights('clear');
      }
    }
    this.apply({ finalizeEnv: true });
    return this.season;
  }

  getSeason() {
    return this.season;
  }

  setTimePreset(preset) {
    if (!TIME_PRESETS[preset]) return;
    this.timeHours = TIME_PRESET_HOURS[preset];
    this.timePreset = preset;
    this.apply({ finalizeEnv: true });
  }

  setTimeOfDay(hours, { finalizeEnv = true } = {}) {
    this.timeHours = normalizeHours(hours);
    this.timePreset = deriveTimePreset(this.timeHours);
    this.apply({ finalizeEnv });
  }

  getTimeOfDay() {
    return this.timeHours;
  }

  getTimeLabel() {
    return deriveTimeLabel(this.timeHours);
  }

  _sampleKeyframePair(hours) {
    const h = normalizeHours(hours);
    const frames = TIME_KEYFRAMES;
    const n = frames.length;
    const pair = this._keyframePair;
    for (let i = 0; i < n; i++) {
      const a = frames[i];
      const nextIdx = (i + 1) % n;
      const b = frames[nextIdx];
      const aHour = a.hour;
      const bHour = nextIdx === 0 ? 24.0 : b.hour;
      if (h >= aHour && h <= bHour) {
        const span = Math.max(0.0001, bHour - aHour);
        pair.a = a;
        pair.b = b;
        pair.t = smoothstep01((h - aHour) / span);
        return pair;
      }
    }
    pair.a = frames[0];
    pair.b = frames[0];
    pair.t = 0;
    return pair;
  }

  _computeCelestialPos(hours) {
    const h = normalizeHours(hours);
    if (h >= 5.5 && h < 20.5) {
      // Ithaca solar arc: sunrise East (+X), high southern arc at noon, sunset West (-X over Cayuga Lake)
      const t = (h - 5.5) / 15.0;
      const angle = t * Math.PI;
      const sinA = Math.sin(angle);
      const x = Math.cos(angle) * 465;
      const y = Math.max(52, Math.pow(Math.max(0, sinA), 1.12) * 430);
      const z = sinA * 190 - 110 * (t - 0.5);
      this._currentSunPos[0] = x;
      this._currentSunPos[1] = y;
      this._currentSunPos[2] = z;
    } else {
      // Nighttime lunar arc across Ithaca sky
      const nightH = h >= 20.5 ? (h - 20.5) : (h + 3.5);
      const t = nightH / 9.0;
      const angle = t * Math.PI;
      const sinA = Math.sin(angle);
      this._currentSunPos[0] = -Math.cos(angle) * 300;
      this._currentSunPos[1] = Math.max(105, 115 + sinA * 225);
      this._currentSunPos[2] = -195 + sinA * 38;
    }
    return this._currentSunPos;
  }

  getQualityTier() {
    return this._qualityTier;
  }

  _updateShadowDepthBounds(sunPos, frustumHalf, depthPad) {
    const cam = this.sun?.shadow?.camera;
    if (!cam) return;
    const d = Number.isFinite(frustumHalf) && frustumHalf > 0
      ? frustumHalf
      : WEATHER_QUALITY_TIERS.med.shadowFrustumHalf;
    const pad = Number.isFinite(depthPad) && depthPad > 0 ? depthPad : 1.85;
    const sx = sunPos ? sunPos[0] : -440;
    const sy = sunPos ? sunPos[1] : 108;
    const sz = sunPos ? sunPos[2] : -90;
    const sunDist = Math.hypot(sx, sy, sz) || 450;
    const nextNear = Math.max(30, sunDist - d * pad);
    const nextFar = Math.max(nextNear + 20, sunDist + d * pad);
    const changed =
      Math.abs(cam.left - (-d)) > 1e-3 ||
      Math.abs(cam.right - d) > 1e-3 ||
      Math.abs(cam.top - d) > 1e-3 ||
      Math.abs(cam.bottom - (-d)) > 1e-3 ||
      Math.abs(cam.near - nextNear) > 1e-3 ||
      Math.abs(cam.far - nextFar) > 1e-3;
    if (changed) {
      cam.left = -d;
      cam.right = d;
      cam.top = d;
      cam.bottom = -d;
      cam.near = nextNear;
      cam.far = nextFar;
      cam.updateProjectionMatrix();
    }
    this._shadowStats.near = cam.near;
    this._shadowStats.far = cam.far;
  }

  setQualityTier(tier) {
    if (typeof tier !== 'string') return this._qualityTier;
    const t = tier.trim().toLowerCase();
    const norm = t === 'medium' ? 'med' : (t === 'low' ? 'eco' : t);
    const cfg = WEATHER_QUALITY_TIERS[norm];
    if (!cfg) return this._qualityTier;

    this._qualityTier = norm;
    this._shadowFrustumHalf = cfg.shadowFrustumHalf;
    this._bloomSnapped = false;

    if (
      this.sun.shadow.mapSize.x !== cfg.shadowMapSize ||
      this.sun.shadow.mapSize.y !== cfg.shadowMapSize
    ) {
      if (this.sun.shadow.map) {
        this.sun.shadow.map.dispose();
        this.sun.shadow.map = null;
      }
      this.sun.shadow.mapSize.set(cfg.shadowMapSize, cfg.shadowMapSize);
    }

    const d = cfg.shadowFrustumHalf;
    const depthPad = cfg.shadowDepthPad || 1.85;
    const sunPos = this._currentSunPos || [-440, 108, -90];
    this._updateShadowDepthBounds(sunPos, d, depthPad);

    this._activeRainCount = Math.max(1, Math.floor(this.rainCount * cfg.particleScale));
    if (this.rainMesh?.geometry) {
      this.rainMesh.geometry.setDrawRange(0, this._activeRainCount * 2);
    }
    this._activeSnowCount = Math.max(1, Math.floor(this.snowCount * cfg.particleScale));
    if (this.snowMesh?.geometry) {
      this.snowMesh.geometry.setDrawRange(0, this._activeSnowCount);
    }
    this._activeMoteCount = cfg.showMotes ? Math.max(1, Math.floor(this.moteCount * cfg.particleScale)) : 0;
    if (this.moteMesh?.geometry) {
      this.moteMesh.geometry.setDrawRange(0, this._activeMoteCount);
    }
    this._activeLeafCount = cfg.showMotes ? Math.max(1, Math.floor(this.leafCount * cfg.particleScale)) : 0;
    if (this.leafMesh?.geometry) {
      this.leafMesh.geometry.setDrawRange(0, this._activeLeafCount);
    }
    if (this.fireflyMesh) {
      const ffScale = norm === 'high' ? 1.0 : (norm === 'eco' ? 0.35 : 0.75);
      this.fireflyMesh.count = Math.max(1, Math.min(this.fireflyCount, Math.round(this.fireflyCount * ffScale)));
    }

    this.terrain?.setValleyMistQuality?.(norm === 'high' ? 1.0 : (norm === 'eco' ? 0.4 : 0.75));
    this.terrain?.setHorizonFadeRange?.(cfg.horizonFadeStart, cfg.horizonFadeEnd);
    this.apply();
    if (this._renderer) {
      this._renderer.shadowMap.needsUpdate = true;
    }
    return this._qualityTier;
  }

  getState() {
    const h = normalizeHours(this.timeHours);
    const totalMin = Math.round(h * 60) % 1440;
    if (totalMin !== this._cachedClockMinute) {
      this._cachedClockMinute = totalMin;
      this._cachedClockStr = formatHoursClock(h);
    }
    const s = this._stateObj;
    s.weather = this.weather;
    s.season = this.season;
    s.timePreset = this.timePreset;
    s.clock = this._cachedClockStr;
    s.isNight = this.timePreset === 'night';
    s.timeHours = this.timeHours;
    s.timeOfDay = this.timeHours / 24;
    s.timeLabel = deriveTimeLabel(this.timeHours);
    s.duskEmissiveCurve = Number.isFinite(this._duskEmissiveCurve) ? this._duskEmissiveCurve : 0;
    return s;
  }

  _computeDuskEmissiveCurve(hours, offsetHours = 0) {
    const h = normalizeHours(hours);
    const rainShift = this.weather === 'rain' ? 0.45 : 0.0;
    const duskStart = 17.6 - rainShift + offsetHours;
    const dawnStart = 5.3 + rainShift + offsetHours;
    const duskOn = smoothstep01((h - duskStart) / 1.8);
    const dawnOff = 1.0 - smoothstep01((h - dawnStart) / 1.5);
    const curve = duskOn > dawnOff ? duskOn : dawnOff;
    return Number.isFinite(curve) ? Math.max(0, Math.min(1, curve)) : 0;
  }

  _indexNightMaterial(mat, seedX, seedZ) {
    if (!mat || !mat.isMaterial || !mat.emissive || this._nightEmitterSet.has(mat)) return;
    this._nightEmitterSet.add(mat);
    if (!mat.userData) mat.userData = {};
    if (!Number.isFinite(mat.userData._baseNightEmissiveIntensity)) {
      const rawBase = Number.isFinite(mat.emissiveIntensity) && mat.emissiveIntensity > 0.01
        ? mat.emissiveIntensity
        : 1.0;
      mat.userData._baseNightEmissiveIntensity = rawBase;
    }
    mat.userData.nightEmitter = true;
    const idx = this._nightEmitters.length + 1;
    const hVal = Math.sin(seedX * 12.9898 + seedZ * 78.233 + idx * 43.17) * 43758.5453;
    const frac = hVal - Math.floor(hVal);
    const duskOffset = (frac * 2.0 - 1.0) * 0.35;
    this._nightEmitters.push({
      mat,
      baseIntensity: mat.userData._baseNightEmissiveIntensity,
      duskOffset,
    });
  }

  _syncNightEmitters() {
    const list = this.nightLights;
    if (!Array.isArray(list)) return;
    const len = list.length;
    if (len === this._syncedNightLightCount) return;
    if (len < this._syncedNightLightCount) {
      this._syncedNightLightCount = 0;
      this._realNightLights.length = 0;
      this._nightEmitters.length = 0;
      this._nightEmitterSet.clear();
    }
    for (let i = this._syncedNightLightCount; i < len; i++) {
      const entry = list[i];
      if (!entry) continue;
      if (entry.isLight && entry.position) {
        this._realNightLights.push(entry);
      } else if (entry.isMaterial) {
        this._indexNightMaterial(entry, i * 1.37, i * 2.91);
      } else if (entry.isMesh && entry.material) {
        let sx = i * 1.37;
        let sz = i * 2.91;
        if (entry.matrixWorld && entry.matrixWorld.elements) {
          const e = entry.matrixWorld.elements;
          if (e[12] !== 0 || e[14] !== 0) {
            sx = e[12];
            sz = e[14];
          } else if (entry.position) {
            sx = entry.position.x;
            sz = entry.position.z;
          }
        } else if (entry.position) {
          sx = entry.position.x;
          sz = entry.position.z;
        }
        if (Array.isArray(entry.material)) {
          for (let j = 0; j < entry.material.length; j++) {
            this._indexNightMaterial(entry.material[j], sx + j * 0.31, sz - j * 0.47);
          }
        } else {
          this._indexNightMaterial(entry.material, sx, sz);
        }
      }
    }
    this._syncedNightLightCount = len;
  }

  _fogAltitudeScale() {
    const w = this._weatherWeights;
    const wClear = w ? w.clear : (this.weather === 'clear' ? 1 : 0);
    const wRain = w ? w.rain : (this.weather === 'rain' ? 1 : 0);
    const wWinter = w ? w.winter : (this.weather === 'winter' ? 1 : 0);
    const fogClearMax = 0.34 * wClear + 0.14 * wRain + 0.22 * wWinter;
    const altClearT = Number.isFinite(this._fogAltClearT) ? Math.max(0, Math.min(1, this._fogAltClearT)) : 0;
    const gorgeFactor = Number.isFinite(this._gorgeFactor) ? Math.max(0, Math.min(1, this._gorgeFactor)) : 0;
    const twiWeight = Number.isFinite(this._moodWeights?.twilightW) ? this._moodWeights.twilightW : 0;
    const mistGate = Math.max(twiWeight, Math.min(1, (this._valleyMistOpacity || 0) * 2.5));
    const valleyBoostMax = 0.32 * wRain + (0.18 + 0.14 * mistGate) * (1.0 - wRain);
    const scale = (1.0 - fogClearMax * altClearT) * (1.0 + valleyBoostMax * gorgeFactor);
    return Number.isFinite(scale) ? Math.max(0.55, Math.min(1.45, scale)) : 1.0;
  }

  _computeMoodWeights(hours) {
    const h = normalizeHours(hours);
    const dawnIn = smoothstep01((h - 4.75) / 1.5);
    const dayIn = smoothstep01((h - 6.75) / 1.75);
    const duskIn = smoothstep01((h - 16.5) / 1.75);
    const nightIn = smoothstep01((h - 19.3) / 1.5);

    const rawDay = Math.max(0, Math.min(1, dayIn * (1.0 - duskIn)));
    const rawNight = Math.max(0, Math.min(1, (1.0 - dawnIn) + nightIn));
    const rawTwi = Math.max(0, 1.0 - rawDay - rawNight);
    const sum = rawDay + rawTwi + rawNight || 1.0;

    this._moodWeights.dayW = rawDay / sum;
    this._moodWeights.twilightW = rawTwi / sum;
    this._moodWeights.nightW = rawNight / sum;
    return this._moodWeights;
  }

  _blend3Hex(dayHex, twiHex, nightHex, w, out) {
    out.copy(paletteColor(dayHex)).multiplyScalar(w.dayW);
    this._cTmp3.copy(paletteColor(twiHex)).multiplyScalar(w.twilightW);
    out.add(this._cTmp3);
    this._cTmp3.copy(paletteColor(nightHex)).multiplyScalar(w.nightW);
    out.add(this._cTmp3);
    return out;
  }

  _applyAtmosphereBlend(opts) {
    const snapFog = Boolean(opts && opts.snapFog);
    const pair = this._sampleKeyframePair(this.timeHours);
    const a = pair.a;
    const b = pair.b;
    const t = pair.t;
    const isNight = this.timePreset === 'night';
    const mw = this._computeMoodWeights(this.timeHours);
    const sunPos = this._computeCelestialPos(this.timeHours);
    this._sunDir.set(sunPos[0], sunPos[1], sunPos[2]).normalize();

    const w = this._weatherWeights;
    const wClear = w ? w.clear : (this.weather === 'clear' ? 1 : 0);
    const wRain = w ? w.rain : (this.weather === 'rain' ? 1 : 0);
    const wWinter = w ? w.winter : (this.weather === 'winter' ? 1 : 0);

    const effectiveSeason = (this.weather === 'winter' || this.season === 'winter') ? 'winter' : this.season;
    const seasonProfile = SEASON_PROFILES[effectiveSeason] || SEASON_PROFILES.autumn;
    const dayScale = 1.0 * mw.dayW + 0.68 * mw.twilightW + 0.08 * mw.nightW;

    // Zenith color: blend clear (seasonal), rain, winter
    lerpColorHex(a.skyZenith, b.skyZenith, t, this._cBlendA);
    this._cClear.copy(this._cBlendA).lerp(paletteColor(seasonProfile.zenithTint), seasonProfile.zenithWeight * dayScale);
    this._cRain.copy(this._cBlendA).lerp(this._blend3Hex('#232f40', '#1f283a', '#0a101b', mw, this._cTmp), 0.80);
    this._cWinter.copy(this._cBlendA).lerp(this._blend3Hex('#7b99ba', '#3a3b64', '#0f1829', mw, this._cTmp), 0.62);
    const zenithColor = this._blend3ColorWeights(this._cClear, this._cRain, this._cWinter, wClear, wRain, wWinter, this._cZenith);

    // Mid sky color: blend clear (seasonal), rain, winter
    lerpColorHex(a.skyMid, b.skyMid, t, this._cBlendA);
    this._cClear.copy(this._cBlendA).lerp(paletteColor(seasonProfile.midTint), seasonProfile.midWeight * dayScale);
    this._cRain.copy(this._cBlendA).lerp(this._blend3Hex('#334357', '#2e374b', '#101826', mw, this._cTmp), 0.80);
    this._cWinter.copy(this._cBlendA).lerp(this._blend3Hex('#adc4dc', '#8c6982', '#18243a', mw, this._cTmp), 0.62);
    const midColor = this._blend3ColorWeights(this._cClear, this._cRain, this._cWinter, wClear, wRain, wWinter, this._cMid);

    // Horizon color: blend clear (seasonal), rain, winter
    lerpColorHex(a.skyHorizon, b.skyHorizon, t, this._cBlendA);
    this._cClear.copy(this._cBlendA).lerp(paletteColor(seasonProfile.horizonTint), seasonProfile.horizonWeight * dayScale);
    this._cRain.copy(this._cBlendA).lerp(this._blend3Hex('#4f6174', '#4a5063', '#141d2c', mw, this._cTmp), 0.82);
    this._cWinter.copy(this._cBlendA).lerp(this._blend3Hex('#dce6f0', '#dfb09d', '#213048', mw, this._cTmp), 0.68);
    const horizonColor = this._blend3ColorWeights(this._cClear, this._cRain, this._cWinter, wClear, wRain, wWinter, this._cHorizon);

    // Sun glow color (seasonal tint weighted by wClear)
    const sunGlowColor = lerpColorHex(a.sunGlow, b.sunGlow, t, this._cSunGlow);
    if (wClear > 0.0001) {
      sunGlowColor.lerp(paletteColor(seasonProfile.sunGlowTint), seasonProfile.sunGlowWeight * dayScale * wClear);
    }

    // Sun color: blend clear (seasonal), rain, winter
    lerpColorHex(a.sunColor, b.sunColor, t, this._cBlendA);
    this._cClear.copy(this._cBlendA).lerp(paletteColor(seasonProfile.sunTint), seasonProfile.sunWeight * dayScale);
    this._cRain.copy(this._cBlendA).lerp(this._blend3Hex('#d8e6f5', '#c8d2e2', '#829bc0', mw, this._cTmp), 0.52);
    this._cWinter.copy(this._cBlendA);
    if (mw.dayW > 0.001) {
      this._cWinter.lerp(paletteColor('#f2f7ff'), 0.55 * mw.dayW);
    }
    const sunColor = this._blend3ColorWeights(this._cClear, this._cRain, this._cWinter, wClear, wRain, wWinter, this._cSun);

    // Hemisphere sky color: blend clear (seasonal), rain, winter
    lerpColorHex(a.hemiSky, b.hemiSky, t, this._cBlendA);
    this._cClear.copy(this._cBlendA).lerp(paletteColor(seasonProfile.hemiSkyTint), seasonProfile.hemiSkyWeight * dayScale);
    this._cRain.copy(this._cBlendA).lerp(this._blend3Hex('#7d99b6', '#687d99', '#2c3d59', mw, this._cTmp), 0.68);
    this._cWinter.copy(this._cBlendA).lerp(this._blend3Hex('#d6e6f7', '#d6cde6', '#4c658f', mw, this._cTmp), 0.5);
    const hemiSky = this._blend3ColorWeights(this._cClear, this._cRain, this._cWinter, wClear, wRain, wWinter, this._cHemiSky);

    // Hemisphere ground color: blend clear (seasonal), rain, winter
    lerpColorHex(a.hemiGround, b.hemiGround, t, this._cBlendA);
    this._cClear.copy(this._cBlendA).lerp(paletteColor(seasonProfile.hemiGroundTint), seasonProfile.hemiGroundWeight * dayScale);
    this._cRain.copy(this._cBlendA).lerp(this._blend3Hex('#2a3544', '#242b3a', '#111724', mw, this._cTmp), 0.72);
    this._blend3Hex('#a6b6c7', '#979ab2', '#344054', mw, this._cWinter);
    const hemiGround = this._blend3ColorWeights(this._cClear, this._cRain, this._cWinter, wClear, wRain, wWinter, this._cHemiGround);

    const baseFogDensity = lerpNum(a.fogDensity, b.fogDensity, t);
    let fogDensity = baseFogDensity * wClear + 0.00118 * wRain + 0.00095 * wWinter;

    const baseSunIntensity = lerpNum(a.sunIntensity, b.sunIntensity, t);
    const baseHemiIntensity = lerpNum(a.hemiIntensity, b.hemiIntensity, t);
    const baseSunGlowStrength = lerpNum(a.sunGlowStrength, b.sunGlowStrength, t);
    const starsOpacity = lerpNum(a.starsOpacity, b.starsOpacity, t);
    const antiSolarStrength = lerpNum(a.antiSolarStrength, b.antiSolarStrength, t);
    const shadowRadius = lerpNum(a.shadowRadius, b.shadowRadius, t);
    this._currentExposure = lerpNum(a.exposure, b.exposure, t);
    const baseEnvIntensity = lerpNum(a.envIntensity, b.envIntensity, t);
    this._currentEnvIntensity = baseEnvIntensity * (wClear + 1.08 * wRain + wWinter);

    const sunGlowStrength = baseSunGlowStrength * (wClear + 0.24 * wRain + 0.55 * wWinter);

    this._updatePostFxProfile(mw, effectiveSeason);

    const hrs = this.timeHours;
    const dawnPeak = smoothstep01((hrs - 4.95) / 1.15) * (1.0 - smoothstep01((hrs - 6.85) / 1.6));
    const duskPeak = smoothstep01((hrs - 15.85) / 1.8) * (1.0 - smoothstep01((hrs - 19.1) / 1.55));
    const daySubtle = smoothstep01((hrs - 7.0) / 2.0) * (1.0 - smoothstep01((hrs - 17.5) / 1.5));
    const goldenPeak = Math.max(dawnPeak * 0.94, duskPeak);

    // Golden-hour haze warmth goes into the shared horizon color so sky and fog stay identical
    const hazeWarmth = goldenPeak * (0.15 * wClear + 0.02 * wRain + 0.07 * wWinter);
    horizonColor.lerp(sunGlowColor, hazeWarmth);
    const fogColor = this._cFog.copy(horizonColor);

    const keyContrast = Math.max(daySubtle, goldenPeak);
    const sunMultClear = 1.0 + 0.05 * keyContrast;
    const sunMultRain = 0.64 * mw.dayW + 0.60 * mw.twilightW + 0.58 * mw.nightW;
    const sunMultWinter = 0.96;
    let sunIntensity = baseSunIntensity * (sunMultClear * wClear + sunMultRain * wRain + sunMultWinter * wWinter);

    const hemiMultClear = 1.0 - 0.08 * keyContrast;
    const hemiMultRain = 0.78 * mw.dayW + 0.82 * mw.twilightW + 0.86 * mw.nightW;
    const hemiMultWinter = 1.08 * (mw.dayW + mw.twilightW) + 1.05 * mw.nightW;
    let hemiIntensity = baseHemiIntensity * (hemiMultClear * wClear + hemiMultRain * wRain + hemiMultWinter * wWinter);

    // Seamless sun <-> moon celestial shadow handoff envelope around 5.5h and 20.5h (+/- 0.60h)
    const minSwapDist = Math.min(Math.abs(hrs - 5.5), Math.abs(hrs - 20.5));
    const handoffDip = 1.0 - smoothstep01(minSwapDist / 0.60);
    const handoffFade = 1.0 - handoffDip;
    sunIntensity *= (1.0 - 0.84 * handoffDip);
    hemiIntensity += 0.12 * handoffDip;

    // Warm sunset/dawn ground-bounce shift on hemisphere under-lighting & IBL ground reflection
    const bounceWeatherScale = 1.0 * wClear + 0.10 * wRain + 0.55 * wWinter;
    const bouncePeak = Math.max(duskPeak, dawnPeak * 0.72, goldenPeak * 0.85);
    const groundBounceWarmth = Math.max(
      0,
      Math.min(1, bouncePeak * (1.0 - mw.nightW) * handoffFade * bounceWeatherScale)
    );
    this._groundBounceWarmth = Number.isFinite(groundBounceWarmth) ? groundBounceWarmth : 0.0;
    if (this._groundBounceWarmth > 0.001) {
      const bounceHex = effectiveSeason === 'winter' ? '#a87d76' : '#8a5438';
      const bounceBlend = this._groundBounceWarmth * (effectiveSeason === 'winter' ? 0.34 : 0.38);
      hemiGround.lerp(paletteColor(bounceHex), bounceBlend);
    }

    const qCfg = WEATHER_QUALITY_TIERS[this._qualityTier] || WEATHER_QUALITY_TIERS.med;
    fogDensity *= qCfg.fogDensityScale;
    this._baseFogDensity = fogDensity;

    if (this.scene.background?.isColor) {
      this.scene.background.copy(midColor);
    } else {
      this.scene.background = midColor.clone();
    }
    if (this.scene.fog?.isFogExp2) {
      this.scene.fog.color.copy(fogColor);
      if (snapFog) {
        this.scene.fog.density = fogDensity * this._fogAltitudeScale();
      }
    } else {
      this.scene.fog = new THREE.FogExp2(fogColor, fogDensity * this._fogAltitudeScale());
    }

    const weatherShaftScale = 1.0 * wClear + 0.08 * wRain + 0.55 * wWinter;
    const tierShaftScale = this._qualityTier === 'eco' ? 0.65 : 1.0;
    const stormDarkenRaw = Math.pow(smoothstep01(wRain / 0.85), 1.35);
    const stormDarken = Number.isFinite(stormDarkenRaw) ? Math.max(0, Math.min(1, stormDarkenRaw)) : 0;
    this._stormCloudDarkening = stormDarken;

    // Update sky dome gradient, ridge, cirrus & cloud deck uniforms smoothly across weather weights
    if (this.skyUniforms) {
      this.skyUniforms.uZenithColor.value.copy(zenithColor);
      this.skyUniforms.uMidColor.value.copy(midColor);
      this.skyUniforms.uHorizonColor.value.copy(horizonColor);
      this.skyUniforms.uGroundColor.value.copy(horizonColor).lerp(hemiGround, 0.45);
      this.skyUniforms.uSunDir.value.copy(this._sunDir);
      this.skyUniforms.uSunGlowColor.value.copy(sunGlowColor);
      this.skyUniforms.uSunGlowStrength.value = Number.isFinite(sunGlowStrength) ? Math.max(0, sunGlowStrength) : 0;
      const twilightFade = 1.0 - smoothstep01((mw.nightW - 0.55) / 0.40);
      const rawShaftStrength = Math.max(goldenPeak * handoffFade, daySubtle * 0.08) * weatherShaftScale * tierShaftScale * 0.45;
      this.skyUniforms.uSunShaftStrength.value = Number.isFinite(rawShaftStrength)
        ? Math.max(0, Math.min(1, rawShaftStrength))
        : 0;
      const rawHorizonWarmth =
        Math.max(goldenPeak * (0.40 + 0.60 * handoffFade), daySubtle * 0.06) * weatherShaftScale * tierShaftScale * 0.68 * twilightFade;
      this.skyUniforms.uHorizonWarmth.value = Number.isFinite(rawHorizonWarmth)
        ? Math.max(0, Math.min(1, rawHorizonWarmth))
        : 0;
      const rawAntiSolar = antiSolarStrength * twilightFade * (0.45 + 0.55 * handoffFade) * wClear;
      this.skyUniforms.uAntiSolarStrength.value = Number.isFinite(rawAntiSolar)
        ? Math.max(0, Math.min(1, rawAntiSolar))
        : 0;
      this._syncHorizonFog();

      const rainMoods = HORIZON_MOODS.rain;
      const winterMoods = HORIZON_MOODS.winter;
      const nonNightW = mw.dayW + mw.twilightW;

      // Near ridge color
      lerpColorHex(a.ridgeNear, b.ridgeNear, t, this._cClear);
      if (nonNightW > 0.001) {
        const twiRatio = mw.twilightW / nonNightW;
        const rW = seasonProfile.ridgeWeight * dayScale * nonNightW;
        lerpColorHex(seasonProfile.ridgeNearDay, seasonProfile.ridgeNearSunset, twiRatio, this._cTmp);
        this._cClear.lerp(this._cTmp, rW);
      }
      this._blend3Hex(rainMoods.day.near, rainMoods.sunset.near, rainMoods.night.near, mw, this._cRain);
      this._blend3Hex(winterMoods.day.near, winterMoods.sunset.near, winterMoods.night.near, mw, this._cWinter);
      this._blend3ColorWeights(this._cClear, this._cRain, this._cWinter, wClear, wRain, wWinter, this.skyUniforms.uRidgeColorNear.value);

      // Far ridge color
      lerpColorHex(a.ridgeFar, b.ridgeFar, t, this._cClear);
      if (nonNightW > 0.001) {
        const twiRatio = mw.twilightW / nonNightW;
        const rW = seasonProfile.ridgeWeight * dayScale * nonNightW;
        lerpColorHex(seasonProfile.ridgeFarDay, seasonProfile.ridgeFarSunset, twiRatio, this._cTmp);
        this._cClear.lerp(this._cTmp, rW);
      }
      this._blend3Hex(rainMoods.day.far, rainMoods.sunset.far, rainMoods.night.far, mw, this._cRain);
      this._blend3Hex(winterMoods.day.far, winterMoods.sunset.far, winterMoods.night.far, mw, this._cWinter);
      this._blend3ColorWeights(this._cClear, this._cRain, this._cWinter, wClear, wRain, wWinter, this.skyUniforms.uRidgeColorFar.value);

      // Ridge strength & dawn/dusk Finger Lakes alpenglow
      const ridgeStrClear = lerpNum(a.ridgeStrength, b.ridgeStrength, t);
      const ridgeStrRain = rainMoods.day.ridge * mw.dayW + rainMoods.sunset.ridge * mw.twilightW + rainMoods.night.ridge * mw.nightW;
      const ridgeStrWinter = winterMoods.day.ridge * mw.dayW + winterMoods.sunset.ridge * mw.twilightW + winterMoods.night.ridge * mw.nightW;
      this.skyUniforms.uRidgeStrength.value = ridgeStrClear * wClear + ridgeStrRain * wRain + ridgeStrWinter * wWinter;

      const alpenglowWeather = (wClear + 0.55 * wWinter) * (1.0 - stormDarken * 0.85);
      const rawAlpenglow = goldenPeak * twilightFade * alpenglowWeather * 0.78;
      const alpenglowStrength = Number.isFinite(rawAlpenglow) ? Math.max(0, Math.min(1, rawAlpenglow)) : 0;
      this._ridgeAlpenglow = alpenglowStrength;
      this.skyUniforms.uRidgeAlpenglowStrength.value = alpenglowStrength;
      const dawnDuskDenom = dawnPeak + duskPeak;
      const duskMix = dawnDuskDenom > 1e-4 ? duskPeak / dawnDuskDenom : (hrs >= 12 ? 1 : 0);
      this.skyUniforms.uRidgeAlpenglowColor.value
        .copy(this._cAlpenglowDawn)
        .lerp(this._cAlpenglowDusk, duskMix)
        .lerp(sunGlowColor, 0.22);

      // Cirrus color & strength
      lerpColorHex(a.cirrus, b.cirrus, t, this._cClear);
      this._blend3Hex(rainMoods.day.cirrus, rainMoods.sunset.cirrus, rainMoods.night.cirrus, mw, this._cRain);
      this._blend3Hex(winterMoods.day.cirrus, winterMoods.sunset.cirrus, winterMoods.night.cirrus, mw, this._cWinter);
      this._blend3ColorWeights(this._cClear, this._cRain, this._cWinter, wClear, wRain, wWinter, this.skyUniforms.uCirrusColor.value);

      const cirrusStrClear = lerpNum(a.cirrusStrength, b.cirrusStrength, t);
      const cirrusStrRain = rainMoods.day.cirrusStrength * mw.dayW + rainMoods.sunset.cirrusStrength * mw.twilightW + rainMoods.night.cirrusStrength * mw.nightW;
      const cirrusStrWinter = winterMoods.day.cirrusStrength * mw.dayW + winterMoods.sunset.cirrusStrength * mw.twilightW + winterMoods.night.cirrusStrength * mw.nightW;
      this.skyUniforms.uCirrusStrength.value = cirrusStrClear * wClear + cirrusStrRain * wRain + cirrusStrWinter * wWinter;

      // Cloud deck color, shadow color & strength
      lerpColorHex(a.cloudDeckColor, b.cloudDeckColor, t, this._cClear);
      this._blend3Hex('#526478', '#495468', '#141e2e', mw, this._cRain);
      this._blend3Hex('#dce6f2', '#dfc8c8', '#283754', mw, this._cWinter);
      this._blend3ColorWeights(this._cClear, this._cRain, this._cWinter, wClear, wRain, wWinter, this.skyUniforms.uCloudDeckColor.value);

      lerpColorHex(a.cloudShadowColor, b.cloudShadowColor, t, this._cClear);
      this._blend3Hex('#243142', '#1f2838', '#090f1a', mw, this._cRain);
      this._blend3Hex('#7c91ab', '#6f6178', '#141e33', mw, this._cWinter);
      this._blend3ColorWeights(this._cClear, this._cRain, this._cWinter, wClear, wRain, wWinter, this.skyUniforms.uCloudShadowColor.value);

      const deckStrClear = lerpNum(a.cloudDeckStrength, b.cloudDeckStrength, t);
      this.skyUniforms.uCloudDeckStrength.value = deckStrClear * wClear + 0.78 * wRain + 0.56 * wWinter;
      this.skyUniforms.uStormDarken.value = stormDarken;

      // Milky Way zenith dust band & silver-blue moonlight atmospheric sheen
      this.skyUniforms.uNightBandStrength.value = smoothstep01((starsOpacity - 0.2) / 0.65) * 0.34 * wClear;
      const moonVis = 1.0 * wClear + 0.30 * wWinter;
      const moonSheenRaw = moonVis * mw.nightW * handoffFade * smoothstep01((starsOpacity - 0.22) / 0.55);
      const moonSheen = Number.isFinite(moonSheenRaw) ? Math.max(0, Math.min(1, moonSheenRaw)) : 0;
      this.skyUniforms.uMoonSheen.value = moonSheen;
      this._moonRimGlow = moonSheen;
      const moonElev = Number.isFinite(this._sunDir?.y) ? this._sunDir.y : 0.5;
      const moonHorizonGlowRaw = moonSheen * (1.0 - smoothstep01((moonElev - 0.28) / 0.36));
      const moonHorizonGlow = Number.isFinite(moonHorizonGlowRaw)
        ? Math.max(0, Math.min(1, moonHorizonGlowRaw))
        : 0;
      this._moonHorizonGlow = moonHorizonGlow;
      this.skyUniforms.uMoonHorizonGlow.value = moonHorizonGlow;
      this.skyUniforms.uMoonHaloBoost.value = effectiveSeason === 'winter' ? 1.45 : 1.0;
      const solarHaloWeather = effectiveSeason === 'winter'
        ? (0.85 * wClear + 0.42 * wWinter)
        : 0.0;
      const solarHaloStrength = Math.max(
        0,
        Math.min(1, solarHaloWeather * (1.0 - mw.nightW) * handoffFade * tierShaftScale)
      );
      this._solarHaloStrength = Number.isFinite(solarHaloStrength) ? solarHaloStrength : 0.0;
      this.skyUniforms.uSolarHaloStrength.value = this._solarHaloStrength;
      this._updateRainbowStrength();
      this._syncWetPavementState();
    }

    // Per-tier, texel-proportional & grazing-angle shadow tuning
    const frustumHalf = this._shadowFrustumHalf || WEATHER_QUALITY_TIERS.med.shadowFrustumHalf;
    const sunElev = Math.max(0, Math.min(1, this._sunDir.y));
    const grazingFactor = 1.0 - smoothstep01((sunElev - 0.12) / 0.36);
    const mapSize = this.sun.shadow.mapSize.x || 1024;
    const texelSize = (2 * frustumHalf) / mapSize;
    const baseShadowRadius = shadowRadius * wClear + 2.9 * wRain + 2.6 * wWinter;
    const biasScale = qCfg.shadowBiasScale ?? 1.0;
    const normalBiasScale = qCfg.shadowNormalBiasScale ?? 1.0;
    const maxNormalBias = this._qualityTier === 'high' ? 0.028 : (this._qualityTier === 'eco' ? 0.055 : 0.042);

    this.sun.color.copy(sunColor);
    this.sun.intensity = Number.isFinite(sunIntensity) ? Math.max(0, sunIntensity) : 1.0;
    const rawBias = -(0.00018 + grazingFactor * 0.00006) * biasScale;
    const rawNormalBias = texelSize * (0.13 + grazingFactor * 0.08) * normalBiasScale;
    this.sun.shadow.bias = Math.max(-0.0006, Math.min(-0.00012, rawBias));
    this.sun.shadow.normalBias = Math.max(texelSize * 0.08, Math.min(maxNormalBias, rawNormalBias));
    const rawShadowRadius = baseShadowRadius + grazingFactor * 0.35;
    this.sun.shadow.radius = Number.isFinite(rawShadowRadius) ? Math.max(0, rawShadowRadius) : 1.5;
    this._shadowStats.mapSize = mapSize;
    this._shadowStats.frustumHalf = frustumHalf;
    this._shadowStats.texelSize = texelSize;
    this._shadowStats.bias = this.sun.shadow.bias;
    this._shadowStats.normalBias = this.sun.shadow.normalBias;
    this._shadowStats.radius = this.sun.shadow.radius;
    this.hemi.color.copy(hemiSky);
    this.hemi.groundColor.copy(hemiGround);
    this.hemi.intensity = Number.isFinite(hemiIntensity) ? Math.max(0, hemiIntensity) : 0.85;

    // Stars & precipitation visibility/opacities driven by continuous weather weights
    this._starUniforms.uOpacity.value = starsOpacity * wClear;
    const scintStrength = 0.6 + 0.4 * wClear;
    this._starUniforms.uScintStrength.value = Number.isFinite(scintStrength) ? scintStrength : 1.0;
    this.rainMesh.visible = wRain > 0.004;
    this.snowMesh.visible = wWinter > 0.004;
    if (this.moteMesh) {
      this.moteMesh.visible = wClear > 0.01 && qCfg.showMotes;
      if (this.moteMesh.material) {
        lerpColorHex(a.moteColor, b.moteColor, t, this.moteMesh.material.color);
        this.moteMesh.material.opacity = lerpNum(a.moteOpacity, b.moteOpacity, t) * wClear;
      }
    }

    if (this._snowUniforms) {
      lerpColorHex(a.snowColor, b.snowColor, t, this._snowUniforms.uColor.value);
      this._snowUniforms.uOpacity.value = lerpNum(a.snowOpacity, b.snowOpacity, t) * wWinter;
    }

    if (this._rainUniforms) {
      lerpColorHex(a.rainColor, b.rainColor, t, this._rainUniforms.uColor.value);
      const baseRainOp = lerpNum(a.rainOpacity, b.rainOpacity, t);
      const rainFullOp = Math.min(0.88, baseRainOp * (1.12 + 0.24 * mw.twilightW + 0.32 * mw.nightW));
      this._rainUniforms.uOpacity.value = rainFullOp * wRain;
      this._rainUniforms.uRimBoost.value = 0.14 * mw.dayW + 0.24 * mw.twilightW + 0.28 * mw.nightW;
    }

    // Update visible 3D Sun/Moon + dual-layer corona
    if (this.sunDiscMat && this.sunHaloMat && this.sunInnerHaloMat) {
      const discMap = isNight ? this._moonTex : null;
      if (this.sunDiscMat.map !== discMap) {
        this.sunDiscMat.map = discMap;
        this.sunDiscMat.needsUpdate = true;
      }
      this.sunDisc.quaternion.setFromUnitVectors(this._altUp, this._lightRight.copy(this._sunDir).negate());
      this.sunDisc.renderOrder = isNight ? -4 : -6;
      this.sunDisc.scale.setScalar(lerpNum(a.discScale, b.discScale, t));
      lerpColorHex(a.discColor, b.discColor, t, this.sunDiscMat.color);
      const extinctWeather = 0.34 * wClear + 0.10 * wRain + 0.22 * wWinter;
      const lowSunExtinct = goldenPeak * (1.0 - mw.nightW) * (1.0 - handoffDip) * extinctWeather;
      if (lowSunExtinct > 0.001) {
        this.sunDiscMat.color.lerp(paletteColor('#ff8f4a'), lowSunExtinct);
      }
      const discOpClear = 1.0 * (1.0 - mw.nightW) + 0.96 * mw.nightW;
      const discOpRain = 0.30 * (1.0 - mw.nightW) + 0.28 * mw.nightW;
      const baseDiscOp = discOpClear * (1.0 - wRain) + discOpRain * wRain;
      this.sunDiscMat.opacity = baseDiscOp * (1.0 - 0.92 * handoffDip);

      const goldenHaloScale = goldenPeak * (1.0 - mw.nightW) * handoffFade * weatherShaftScale * tierShaftScale;
      lerpColorHex(a.innerHaloColor, b.innerHaloColor, t, this.sunInnerHaloMat.color);
      const innerBase = lerpNum(a.innerHaloOpacity, b.innerHaloOpacity, t);
      const innerWeatherScale = 1.0 * wClear + 0.24 * wRain + 0.60 * wWinter;
      this.sunInnerHaloMat.opacity = innerBase * innerWeatherScale * (1.0 - 0.85 * handoffDip);
      const innerScale = 210 + goldenHaloScale * 68;
      this.sunInnerHalo.scale.set(innerScale, innerScale, 1);

      lerpColorHex(a.outerHaloColor, b.outerHaloColor, t, this.sunHaloMat.color);
      const outerBase = lerpNum(a.outerHaloOpacity, b.outerHaloOpacity, t);
      const outerWeatherScale = 1.0 * wClear + 0.22 * wRain + 0.54 * wWinter;
      this.sunHaloMat.opacity = outerBase * outerWeatherScale * (1.0 - 0.85 * handoffDip);

      if (this.sunStreakHalo && this.sunStreakHaloMat) {
        const streakFactor = goldenPeak * (1.0 - mw.nightW) * handoffFade;
        const streakOpacity = streakFactor * weatherShaftScale * tierShaftScale * 0.58;
        this.sunStreakHalo.visible = streakOpacity > 0.01;
        this.sunStreakHaloMat.color.copy(sunGlowColor);
        this.sunStreakHaloMat.opacity = streakOpacity;
        this.sunStreakHalo.scale.set(
          520 + streakFactor * weatherShaftScale * 340,
          84 + streakFactor * weatherShaftScale * 40,
          1
        );
      }
    }

    // Instanced clouds: smooth weighted blend of clear, rain, winter
    if (this.cloudMat) {
      lerpColorHex(a.cloudColor, b.cloudColor, t, this._cClear);
      this._blend3Hex('#738699', '#677487', '#243147', mw, this._cRain);
      this._blend3Hex('#e8eff7', '#e6d6d8', '#334361', mw, this._cWinter);
      this._blend3ColorWeights(this._cClear, this._cRain, this._cWinter, wClear, wRain, wWinter, this.cloudMat.color);
      if (stormDarken > 0.001) {
        this._blend3Hex('#4a5b6e', '#404d60', '#1d293d', mw, this._cTmp);
        this.cloudMat.color.lerp(this._cTmp, stormDarken * (0.28 * (1.0 - 0.5 * mw.nightW)));
      }

      lerpColorHex(a.cloudEmissive, b.cloudEmissive, t, this._cClear);
      this._blend3Hex('#4f6174', '#465266', '#152032', mw, this._cRain);
      this._blend3Hex('#b8c9dc', '#b59aa8', '#1d2840', mw, this._cWinter);
      this._blend3ColorWeights(this._cClear, this._cRain, this._cWinter, wClear, wRain, wWinter, this.cloudMat.emissive);

      const emClear = lerpNum(a.cloudEmissiveIntensity, b.cloudEmissiveIntensity, t);
      this.cloudMat.emissiveIntensity = emClear * wClear + 0.30 * wRain + 0.24 * wWinter;

      const opClear = lerpNum(a.cloudOpacity, b.cloudOpacity, t);
      const opWinter = 0.88 * (mw.dayW + mw.twilightW) + 0.68 * mw.nightW;
      this.cloudMat.opacity = opClear * wClear + 0.80 * wRain + opWinter * wWinter;
    }
    if (this._cloudUniforms) {
      lerpColorHex(a.cloudRimColor, b.cloudRimColor, t, this._cClear);
      this._blend3Hex('#96a8ba', '#8898aa', '#586d8c', mw, this._cRain);
      this._cWinter.copy(this._cClear).lerp(paletteColor('#e8f2ff'), 0.35);
      this._blend3ColorWeights(this._cClear, this._cRain, this._cWinter, wClear, wRain, wWinter, this._cloudUniforms.uCloudRimColor.value);

      const rimClear = lerpNum(a.cloudRimStrength, b.cloudRimStrength, t);
      this._cloudUniforms.uCloudRimStrength.value = rimClear * wClear + 0.04 * wRain + (rimClear * 0.7) * wWinter;
    }

    // Foliage material tint & roughness blend
    if (this.campus?.foliageMat) {
      if (effectiveSeason === 'winter') {
        this.campus.foliageMat.color.copy(paletteColor('#d4e2ef'));
        this.campus.foliageMat.roughness = 0.82;
      } else {
        lerpColorHex(a.foliageTint, b.foliageTint, t, this._cClear);
        this._cRain.copy(paletteColor(effectiveSeason === 'autumn' ? '#b8a898' : '#96b3a0'));
        this._cWinter.copy(paletteColor('#d4e2ef'));
        this._blend3ColorWeights(this._cClear, this._cRain, this._cWinter, wClear, wRain, wWinter, this.campus.foliageMat.color);
        const clearRough = 0.85 * (1.0 - mw.nightW) + 0.88 * mw.nightW;
        this.campus.foliageMat.roughness = clearRough * wClear + 0.56 * wRain + 0.82 * wWinter;
      }
    }

    // Twilight & night bioluminescent fireflies
    if (this.fireflyMesh && this._fireflyUniforms) {
      let ffTime = 0;
      if (hrs >= 18.25) {
        ffTime = smoothstep01((hrs - 18.25) / 2.0);
      } else if (hrs < 5.75) {
        ffTime = 1.0 - smoothstep01((hrs - 4.5) / 1.25);
      }
      const ffOpacity = effectiveSeason !== 'winter' ? ffTime * wClear : 0;
      this._fireflyUniforms.uOpacity.value = ffOpacity;
      this.fireflyMesh.visible = ffOpacity > 0.005;
    }

    // Solar-elevation-coupled morning gorge mist dissipation & continuous dawn/dusk/night mood tinting
    const solarDayGate = smoothstep01((hrs - 5.35) / 0.45);
    const morningSunElev = sunElev * solarDayGate;
    const morningRise = smoothstep01((hrs - 4.4) / 0.85);
    const morningWindow = morningRise * (1.0 - smoothstep01((hrs - 8.4) / 2.1));
    const preDawnHold = 1.0 - smoothstep01((morningSunElev - 0.06) / 0.08);
    const burnSpan = effectiveSeason === 'autumn' ? 0.31 : 0.26;
    const solarBurn = smoothstep01((morningSunElev - 0.12) / burnSpan);
    const thermalTail = 1.0 - smoothstep01((hrs - (effectiveSeason === 'autumn' ? 7.2 : 6.7)) / 2.8);
    const morningRetention = Math.max(
      preDawnHold,
      Math.pow(1.0 - solarBurn, 1.35) * 0.84 + thermalTail * 0.16
    );
    const dawnMistCurve = Math.max(0, Math.min(1, morningWindow * morningRetention));
    const dawnGrazeWarmth =
      smoothstep01((morningSunElev - 0.03) / 0.19) *
      (1.0 - smoothstep01((morningSunElev - 0.24) / 0.18)) *
      morningWindow;

    const duskMistCurve = smoothstep01((hrs - 16.5) / 1.1) * (1.0 - smoothstep01((hrs - 19.1) / 1.2));
    const nightMistCurve = hrs >= 19.5
      ? smoothstep01((hrs - 19.5) / 1.25)
      : (hrs < 5.25 ? 1.0 - smoothstep01((hrs - 4.5) / 0.75) : 0.0);

    const dawnSeasonMult = effectiveSeason === 'autumn' ? 1.08 : 1.0;
    const dOp = dawnMistCurve * 0.34 * dawnSeasonMult;
    const eOp = duskMistCurve * 0.30;
    const nOp = nightMistCurve * 0.14;
    const mistOpWinter = Math.max(dawnMistCurve * 0.20, duskMistCurve * 0.19, nightMistCurve * 0.10);
    const mistOpClear = effectiveSeason === 'winter'
      ? mistOpWinter
      : Math.max(dOp, eOp, nOp);
    const mistOpRain = 0.42 * (mw.dayW + mw.twilightW) + 0.24 * mw.nightW;

    if (effectiveSeason === 'winter') {
      this._blend3Hex('#cfe0f0', '#d4c9d6', '#5c78a3', mw, this._cClear).lerp(horizonColor, 0.35);
    } else {
      const wSum = dOp + eOp + nOp;
      const wDawn = wSum > 1e-5 ? dOp / wSum : 0;
      const wDusk = wSum > 1e-5 ? eOp / wSum : 0;
      const wNight = wSum > 1e-5 ? nOp / wSum : 1;
      this._cTmp.copy(paletteColor('#f4c8ae'));
      if (dawnGrazeWarmth > 0.001) {
        this._cTmp2.copy(paletteColor('#ffbe86'));
        this._cTmp.lerp(this._cTmp2, dawnGrazeWarmth * 0.48);
      }
      this._cTmp2.copy(paletteColor('#ebb08a'));
      this._cTmp3.copy(paletteColor('#6684b0'));
      this._cClear.setRGB(
        this._cTmp.r * wDawn + this._cTmp2.r * wDusk + this._cTmp3.r * wNight,
        this._cTmp.g * wDawn + this._cTmp2.g * wDusk + this._cTmp3.g * wNight,
        this._cTmp.b * wDawn + this._cTmp2.b * wDusk + this._cTmp3.b * wNight
      );
      const horizonMix = 0.45 * wDawn + 0.42 * wDusk + 0.08 * wNight;
      this._cClear.lerp(horizonColor, horizonMix);
    }
    this._blend3Hex('#b9cadb', '#aebece', '#5e779c', mw, this._cRain);
    this._blend3Hex('#cfe0f0', '#d4c9d6', '#5c78a3', mw, this._cWinter).lerp(horizonColor, 0.35);
    this._blend3ColorWeights(this._cClear, this._cRain, this._cWinter, wClear, wRain, wWinter, this._cValleyMist);
    const valleyMistOpacity = mistOpClear * wClear + mistOpRain * wRain + mistOpWinter * wWinter;
    this._valleyMistOpacity = Number.isFinite(valleyMistOpacity) ? Math.max(0, Math.min(1, valleyMistOpacity)) : 0;
    this._cMistRim.copy(sunGlowColor);
    const moonSheenVal = this.skyUniforms ? this.skyUniforms.uMoonSheen.value : this._moonRimGlow;
    if (moonSheenVal > 0.002) {
      const lunarMistBlend = Math.min(0.85, moonSheenVal * (0.55 + 0.35 * mw.nightW));
      this._cMistRim.lerp(this._cMoonMistTint, lunarMistBlend);
      this._cValleyMist.lerp(this._cMoonMistTint, Math.min(0.32, moonSheenVal * 0.28 * mw.nightW));
    }
    this.terrain?.setValleyMistMood?.(this._valleyMistOpacity, this._cValleyMist, this._cMistRim);

    // Capture exact baseline values for rainstorm sheet-lightning flashes & cloud dapple
    if (this.skyUniforms) {
      this._baseSkyMid.copy(this.skyUniforms.uMidColor.value);
      this._baseSkyHorizon.copy(this.skyUniforms.uHorizonColor.value);
    }
    this._baseHemiIntensity = this.hemi.intensity;
    this._baseSunIntensity = this.sun.intensity;
    this._baseSunColor.copy(this.sun.color);
    this._baseCloudEmissiveIntensity = this.cloudMat ? this.cloudMat.emissiveIntensity : 0.28;
  }

  apply(opts) {
    const finalizeEnv = opts ? opts.finalizeEnv !== false : true;
    const isInitialApply = !this._initialApplyDone;
    if (isInitialApply) {
      this._setTargetWeatherWeights(this.weather);
      this._snapWeatherWeights();
    }

    const pair = this._sampleKeyframePair(this.timeHours);
    const a = pair.a;
    const b = pair.b;
    const t = pair.t;
    const mw = this._computeMoodWeights(this.timeHours);
    const sunPos = this._computeCelestialPos(this.timeHours);
    const windowGlow = lerpNum(a.windowGlow, b.windowGlow, t);
    const effectiveSeason = (this.weather === 'winter' || this.season === 'winter') ? 'winter' : this.season;
    const qCfg = WEATHER_QUALITY_TIERS[this._qualityTier] || WEATHER_QUALITY_TIERS.med;

    this.terrain?.setHorizonFadeRange?.(qCfg.horizonFadeStart, qCfg.horizonFadeEnd);

    // Dynamically tighten directional shadow depth bounds around sun distance per quality tier
    const frustumHalf = this._shadowFrustumHalf || WEATHER_QUALITY_TIERS.med.shadowFrustumHalf;
    const depthPad = qCfg.shadowDepthPad || 1.85;
    this._updateShadowDepthBounds(sunPos, frustumHalf, depthPad);

    // Apply continuous weather-blended atmosphere, lighting, sky dome, clouds & precipitation
    this._applyAtmosphereBlend({ snapFog: finalizeEnv && !this.isWeatherTransitioning() });

    if (this.leafMesh) {
      const showLeaves = qCfg.showMotes && this._activeLeafCount > 0 && (
        (effectiveSeason === 'autumn' && this.weather !== 'winter') ||
        (effectiveSeason === 'spring' && this.weather === 'clear')
      );
      this.leafMesh.visible = showLeaves;
      if (showLeaves) {
        this._updateLeafColors(effectiveSeason);
        if (this.leafMesh.material) {
          this.leafMesh.material.size = effectiveSeason === 'spring' ? 0.82 : 1.08;
          const dayLeafOp = effectiveSeason === 'spring' ? 0.84 : 0.92;
          this.leafMesh.material.opacity = dayLeafOp * (1.0 - mw.nightW) + 0.58 * mw.nightW;
        }
      }
    }

    this.campus.setNightGlow(windowGlow);
    this.campus.setWeatherVisuals(this.weather);
    this._applySeasonalFoliage(effectiveSeason);
    this.terrain?.setSeason?.(effectiveSeason);
    if (typeof window !== 'undefined') {
      window.__CORNELL__?.audio?.setSeason?.(effectiveSeason);
    }
    this.terrain.setSnowBlend(this.weather === 'winter' ? 0.92 : (this.season === 'winter' ? 0.62 : 0.0));

    // Smooth dynamic rain wetness state (snap on initial apply or winter; soak/evaporate in update())
    this._targetRainWetness = this.weather === 'rain' ? 1.0 : 0.0;
    this._rainActive = this.weather === 'rain' ? 1.0 : 0.0;
    if (effectiveSeason === 'winter' || this.weather === 'winter') {
      this._rainWetness = 0;
      this._targetRainWetness = 0;
      this._rainActive = 0;
    } else if (isInitialApply) {
      this._rainWetness = this._targetRainWetness;
    }
    this._initialApplyDone = true;
    this._appliedTerrainWetness = this._rainWetness;
    this.terrain.setRainWetness(this._rainWetness, this._rainActive);
    this.terrain.setAtmosphereMood?.(this.weather, this.timePreset, this._sunDir, this.timeHours);
    this._syncWetPavementState();

    this._cloudDapple = 1.0;
    if (this.weather !== 'rain') {
      this._lightningActive = false;
      this._lightningAge = -1;
      this._thunderTimer = -1;
      if (this.skyUniforms?.uLightningStrength) {
        this.skyUniforms.uLightningStrength.value = 0;
      }
    }

    const maxLights = qCfg.maxNightLights;
    this._syncNightEmitters();
    const duskCurve = this._computeDuskEmissiveCurve(this.timeHours, 0);
    this._duskEmissiveCurve = duskCurve;
    for (let i = 0; i < this._nightEmitters.length; i++) {
      const em = this._nightEmitters[i];
      const curve = this._computeDuskEmissiveCurve(this.timeHours, em.duskOffset);
      em.mat.emissiveIntensity = em.baseIntensity * curve;
    }
    const lightScale = Math.max(0, Math.min(1, duskCurve * 0.92));
    let enabledCount = 0;
    for (let i = 0; i < this._realNightLights.length; i++) {
      const light = this._realNightLights[i];
      light.intensity = (light.userData?.nightIntensity || 18) * lightScale;
      // Setting visible=false removes lights from Three.js fragment shader loop completely!
      light.visible = lightScale > 0.08 && enabledCount < maxLights;
      if (light.visible) enabledCount++;
    }
    this._lightFrame = 0;
    this._updateEnvironment(null, finalizeEnv);
    this._applyExposure(isInitialApply);

    // Flag shadow map update directly on finalized changes; during Time-of-Day scrubbing main.js staggers shadows vs PMREM
    const r = this._renderer || (typeof window !== 'undefined' ? window.__CORNELL__?.renderer : null);
    if (r?.shadowMap) {
      this._renderer = r;
      if (finalizeEnv) {
        r.shadowMap.needsUpdate = true;
      }
    }
  }

  update(dt, playerPos, t, options = null) {
    const isNight = this.timePreset === 'night';
    const sunPos = this._currentSunPos;
    const qCfg = WEATHER_QUALITY_TIERS[this._qualityTier] || WEATHER_QUALITY_TIERS.med;
    const needsInitialEnv = !this.scene.environment;
    let needsEnvRefresh = false;
    if (!needsInitialEnv && !this._isEnvKeyApplied()) {
      const envKey = this._getEnvCacheKey();
      needsEnvRefresh = this._appliedEnvKey !== envKey && (!this._pendingEnvFinalize || performance.now() - this._lastPmremAt >= PMREM_THROTTLE_MS);
    }
    if (needsInitialEnv || (needsEnvRefresh && !options?.deferEnvFinalize)) {
      this._updateEnvironment(null, true);
    }
    // At sunset/night, only keep the closest real lights active so fragment shaders stay fast
    this._lightFrame = (this._lightFrame || 0) + 1;
    const maxLights = qCfg.maxNightLights;
    if ((isNight || this.timePreset === 'sunset') && this._realNightLights.length > maxLights && (this._lightFrame === 1 || this._lightFrame % 12 === 0)) {
      const scratch = this._nightLightScratch;
      let count = 0;
      for (let i = 0; i < this._realNightLights.length; i++) {
        const l = this._realNightLights[i];
        if (!l || !l.isLight || !l.position) continue;
        const dx = l.position.x - playerPos.x;
        const dz = l.position.z - playerPos.z;
        let entry = scratch[count];
        if (!entry) {
          entry = { l: null, d2: 0 };
          scratch[count] = entry;
        }
        entry.l = l;
        entry.d2 = dx * dx + dz * dz;
        count++;
      }
      scratch.length = count;
      scratch.sort(_compareLightDist);
      for (let i = 0; i < count; i++) {
        scratch[i].l.visible = i < maxLights;
      }
    }

    const terrainGroundY = this.terrain?.getHeight ? this.terrain.getHeight(playerPos.x, playerPos.z) : 0;
    this._shadowFocus.set(playerPos.x, Math.min(playerPos.y, terrainGroundY + 12), playerPos.z);

    // Light-space orthographic texel snapping (right, up, and quantized depth) eliminates shadow-edge swimming
    this._sunDir.set(sunPos[0], sunPos[1], sunPos[2]).normalize();
    const refUp = Math.abs(this._sunDir.y) > 0.99 ? this._altUp : this._worldUp;
    this._lightRight.crossVectors(refUp, this._sunDir).normalize();
    this._lightUp.crossVectors(this._sunDir, this._lightRight).normalize();

    const mapSize = this.sun.shadow.mapSize.x || 1024;
    const frustumHalf = this._shadowFrustumHalf || WEATHER_QUALITY_TIERS.med.shadowFrustumHalf;
    const texelSize = (2 * frustumHalf) / mapSize;
    const depthStep = texelSize * 2;
    const sunDist = Math.hypot(sunPos[0], sunPos[1], sunPos[2]) || 450;
    const texelR = Math.round(this._shadowFocus.dot(this._lightRight) / texelSize);
    const texelU = Math.round(this._shadowFocus.dot(this._lightUp) / texelSize);
    const texelD = Math.round(this._shadowFocus.dot(this._sunDir) / depthStep);

    const sunTransformChanged =
      Math.abs(this._sunDir.x - this._snappedSunDirX) > 1e-6 ||
      Math.abs(this._sunDir.y - this._snappedSunDirY) > 1e-6 ||
      Math.abs(this._sunDir.z - this._snappedSunDirZ) > 1e-6 ||
      Math.abs(sunDist - this._snappedSunDist) > 1e-4 ||
      Math.abs(texelSize - this._snappedTexelSize) > 1e-6;

    if (
      sunTransformChanged ||
      texelR !== this._snappedTexelR ||
      texelU !== this._snappedTexelU ||
      texelD !== this._snappedTexelD
    ) {
      this._snappedTexelR = texelR;
      this._snappedTexelU = texelU;
      this._snappedTexelD = texelD;
      this._snappedSunDirX = this._sunDir.x;
      this._snappedSunDirY = this._sunDir.y;
      this._snappedSunDirZ = this._sunDir.z;
      this._snappedSunDist = sunDist;
      this._snappedTexelSize = texelSize;

      const projR = texelR * texelSize;
      const projU = texelU * texelSize;
      const projD = texelD * depthStep;
      this._snappedTarget
        .set(0, 0, 0)
        .addScaledVector(this._lightRight, projR)
        .addScaledVector(this._lightUp, projU)
        .addScaledVector(this._sunDir, projD);

      this.sun.target.position.copy(this._snappedTarget);
      this.sun.position.copy(this._snappedTarget).addScaledVector(this._sunDir, sunDist);
      this.sun.target.updateMatrixWorld();
      this.sun.updateMatrixWorld();
    }

    this.skyUniforms.uTime.value = Number.isFinite(t) ? t : 0;
    const clampedDt = Math.min(Math.max(Number.isFinite(dt) ? dt : 0, 0), 0.1);
    const w = this._weatherWeights;
    const tw = this._targetWeatherWeights;
    if (this.isWeatherTransitioning() && clampedDt > 0) {
      const k = 1 - Math.exp(-2.1 * clampedDt);
      w.clear += (tw.clear - w.clear) * k;
      w.rain += (tw.rain - w.rain) * k;
      w.winter += (tw.winter - w.winter) * k;
      const sum = w.clear + w.rain + w.winter;
      if (sum > 1e-6) {
        w.clear /= sum;
        w.rain /= sum;
        w.winter /= sum;
      } else {
        w.clear = tw.clear;
        w.rain = tw.rain;
        w.winter = tw.winter;
      }
      if (
        Math.abs(w.clear - tw.clear) < 1e-3 &&
        Math.abs(w.rain - tw.rain) < 1e-3 &&
        Math.abs(w.winter - tw.winter) < 1e-3
      ) {
        w.clear = tw.clear;
        w.rain = tw.rain;
        w.winter = tw.winter;
      }
      this._applyAtmosphereBlend(null);
      // A PMREM baked mid-crossfade holds the previous weather's sky: re-bake it once the blend settles
      if (!this.isWeatherTransitioning() && this._envCrossfadeKeys.has(this._getEnvCacheKey())) {
        this._appliedEnvKey = null;
      }
    }
    const agl = Math.max(0, playerPos.y - terrainGroundY);
    const worldAltT = smoothstep01((playerPos.y - 28.0) / 120.0);
    const aglAltT = smoothstep01((agl - 14.0) / 96.0);
    const altClearT = Math.max(worldAltT * 0.65, aglAltT);
    this._fogAltClearT = altClearT;
    const rawGorgeFactor = this._computeGorgeFactor(playerPos, terrainGroundY);
    const gorgeDamp = 1 - Math.exp(-3.2 * clampedDt);
    this._gorgeFactor += (rawGorgeFactor - this._gorgeFactor) * gorgeDamp;
    if (!Number.isFinite(this._gorgeFactor)) this._gorgeFactor = 0;
    const rawAltNorm = Math.max((playerPos.y - 10.0) / 140.0, agl / 120.0);
    this.skyUniforms.uAltitudeNorm.value = Number.isFinite(rawAltNorm) ? Math.max(0, Math.min(1, rawAltNorm)) : 0;
    if (this.scene.fog?.isFogExp2 && Number.isFinite(this._baseFogDensity)) {
      const targetDensity = this._baseFogDensity * this._fogAltitudeScale();
      const fogDamp = 1 - Math.exp(-4.5 * clampedDt);
      this.scene.fog.density += (targetDensity - this.scene.fog.density) * fogDamp;
    }

    // Dynamic eye-adaptation exposure ramping (gorge shadow lift + overlook compression)
    this._targetExposure = this._computeTargetExposure();
    if (!this._exposureSnapped || !Number.isFinite(this._adaptedExposure)) {
      this._adaptedExposure = this._targetExposure;
      this._exposureSnapped = true;
    } else {
      const expDiff = this._targetExposure - this._adaptedExposure;
      if (Math.abs(expDiff) <= 0.0005) {
        this._adaptedExposure = this._targetExposure;
      } else {
        const adaptRate = expDiff > 0 ? 0.85 : 1.35;
        this._adaptedExposure += expDiff * (1 - Math.exp(-adaptRate * clampedDt));
      }
    }
    this._adaptedExposure = Number.isFinite(this._adaptedExposure)
      ? Math.max(0.90, Math.min(1.24, this._adaptedExposure))
      : 1.06;
    const expRenderer = this._renderer || (typeof window !== 'undefined' ? window.__CORNELL__?.renderer : null);
    if (expRenderer) {
      this._renderer = expRenderer;
      expRenderer.toneMappingExposure = this._adaptedExposure;
    }
    if (this._renderer) {
      const dpr = this._renderer.getPixelRatio();
      this._starUniforms.uPixelRatio.value = dpr;
      if (this._snowUniforms) this._snowUniforms.uPixelRatio.value = dpr;
    }
    // Temporally smooth postFx bloom targets to eliminate popping on time scrubs & preset/weather switches
    const targetStrength = Number.isFinite(this._bloomTarget.strength) ? this._bloomTarget.strength : 0.22;
    const targetRadius = Number.isFinite(this._bloomTarget.radius) ? this._bloomTarget.radius : 0.45;
    const targetThreshold = Number.isFinite(this._bloomTarget.threshold) ? this._bloomTarget.threshold : 0.94;
    if (
      !this._bloomSnapped ||
      !Number.isFinite(this._smoothedBloomStrength) ||
      !Number.isFinite(this._postFxProfile.bloomRadius) ||
      !Number.isFinite(this._postFxProfile.bloomThreshold)
    ) {
      this._smoothedBloomStrength = targetStrength;
      this._postFxProfile.bloomStrength = targetStrength;
      this._postFxProfile.bloomRadius = targetRadius;
      this._postFxProfile.bloomThreshold = targetThreshold;
      this._bloomSnapped = true;
    } else {
      const bloomK = 1 - Math.exp(-3.0 * clampedDt);
      const nextStrength = this._smoothedBloomStrength + (targetStrength - this._smoothedBloomStrength) * bloomK;
      const nextRadius = this._postFxProfile.bloomRadius + (targetRadius - this._postFxProfile.bloomRadius) * bloomK;
      const nextThreshold = this._postFxProfile.bloomThreshold + (targetThreshold - this._postFxProfile.bloomThreshold) * bloomK;
      this._smoothedBloomStrength = Number.isFinite(nextStrength) ? Math.max(0.0, Math.min(0.40, nextStrength)) : 0.22;
      this._postFxProfile.bloomStrength = this._smoothedBloomStrength;
      this._postFxProfile.bloomRadius = Number.isFinite(nextRadius) ? Math.max(0.25, Math.min(0.60, nextRadius)) : 0.45;
      this._postFxProfile.bloomThreshold = Number.isFinite(nextThreshold) ? Math.max(0.80, Math.min(1.30, nextThreshold)) : 0.94;
    }
    this._updateLightning(dt);

    // Gentle clear-daytime cloud-dapple sun modulation (+/-6%, ~18-35s multi-sine drift)
    // Weighted smoothly by wClear; yields to sheet-lightning when active
    const wClearDapple = this._weatherWeights ? this._weatherWeights.clear : (this.weather === 'clear' ? 1 : 0);
    const sunElevGate = isNight ? 0 : smoothstep01((this._sunDir.y - 0.06) / 0.18);
    if (wClearDapple > 0.01 && !isNight && !this._lightningActive) {
      const safeT = Number.isFinite(t) ? t : 0;
      const wave =
        Math.sin(safeT * 0.24 + 0.4) * 0.48 +
        Math.sin(safeT * 0.34 + 2.1) * 0.32 +
        Math.sin(safeT * 0.18 + 4.3) * 0.20;
      const dayGate = sunElevGate * wClearDapple;
      const rawDapple = 0.99 + wave * 0.05;
      const gatedDapple = 1.0 + (rawDapple - 1.0) * dayGate;
      const dapple = Number.isFinite(gatedDapple) ? Math.max(0.94, Math.min(1.04, gatedDapple)) : 1.0;
      this._cloudDapple = dapple;
      const modIntensity = this._baseSunIntensity * dapple;
      if (Number.isFinite(modIntensity)) {
        this.sun.intensity = modIntensity;
      }
      this.sun.color.copy(this._baseSunColor);
      if (dapple > 1.0) {
        this.sun.color.lerp(this._dappleWarmColor, (dapple - 1.0) * 1.4);
      } else if (dapple < 1.0) {
        this.sun.color.lerp(this._dappleCoolColor, (1.0 - dapple) * 1.3);
      }
    } else if (!this._lightningActive) {
      this._cloudDapple = 1.0;
      if (Number.isFinite(this._baseSunIntensity)) {
        this.sun.intensity = this._baseSunIntensity;
      }
      this.sun.color.copy(this._baseSunColor);
    } else {
      this._cloudDapple = 1.0;
    }

    // Spatially drifting world-space daytime cloud-mottling across campus quads & walkways
    const stormDarkenMottle = Number.isFinite(this._stormCloudDarkening)
      ? Math.max(0, Math.min(1, this._stormCloudDarkening))
      : 0;
    const rawMottleStrength =
      wClearDapple * sunElevGate * (1.0 - stormDarkenMottle) * (this._lightningActive ? 0 : 1);
    const mottleStrength = Number.isFinite(rawMottleStrength)
      ? Math.max(0, Math.min(1, rawMottleStrength))
      : 0;
    const mottleDt = Number.isFinite(clampedDt) ? clampedDt : 0;
    const nextMx = (this._cloudMottleOffset.x + mottleDt * 0.011) % 1000.0;
    const nextMy = (this._cloudMottleOffset.y + mottleDt * 0.004) % 1000.0;
    this._cloudMottleOffset.set(
      Number.isFinite(nextMx) ? nextMx : 0,
      Number.isFinite(nextMy) ? nextMy : 0
    );
    if (this._pavementUniforms) {
      this._pavementUniforms.uCloudMottleStrength.value = mottleStrength;
    }
    this.terrain?.setCloudMottle?.(mottleStrength, this._cloudMottleOffset.x, this._cloudMottleOffset.y);

    // Smooth rain-wetness soak-in (~0.28/s) and post-rain evaporation (~0.10/s)
    if (Math.abs(this._rainWetness - this._targetRainWetness) > 0.0005) {
      const rate = this._targetRainWetness > this._rainWetness ? 0.28 : 0.10;
      const step = Math.min(Math.abs(this._targetRainWetness - this._rainWetness), rate * Math.min(dt, 0.1));
      this._rainWetness += Math.sign(this._targetRainWetness - this._rainWetness) * step;
      if (Math.abs(this._rainWetness - this._targetRainWetness) <= 0.0005) {
        this._rainWetness = this._targetRainWetness;
      }
      if (Math.abs(this._rainWetness - this._appliedTerrainWetness) > 0.002 || this._rainWetness === this._targetRainWetness) {
        this._appliedTerrainWetness = this._rainWetness;
        this.terrain?.setRainWetness?.(this._rainWetness, this._rainActive);
      }
      this._syncWetPavementState();
    }
    this._updateRainbowStrength();

    // Keep sky dome & stars centered on the player
    if (this.skyDome) {
      this.skyDome.position.set(playerPos.x, playerPos.y, playerPos.z);
    }
    this.stars.position.set(playerPos.x, playerPos.y * 0.2, playerPos.z);

    // Keep the visible 3D Sun/Moon anchored along the exact sky direction vector from the player
    if (this.celestialGroup) {
      this.celestialGroup.position.set(
        playerPos.x + this._sunDir.x * 1040,
        Math.max(92, playerPos.y + this._sunDir.y * 1040),
        playerPos.z + this._sunDir.z * 1040
      );
    }

    // Gently drift instanced Ithaca cumulus clouds across the sky (1 draw call)
    if (this.cloudData && this.cloudMesh) {
      for (let i = 0; i < this.cloudData.length; i++) {
        const c = this.cloudData[i];
        c.x += c.speed * dt;
        if (c.x > playerPos.x + 980) c.x -= 1960;
        if (c.x < playerPos.x - 980) c.x += 1960;
      }
      const cloudInterval = qCfg.cloudUpdateInterval || 1;
      if (this._cloudFrame % cloudInterval === 0) {
        this._updateCloudMatrices();
      }
      this._cloudFrame++;
    }

    this.terrain?.update?.(dt, t, playerPos, this.weather, this.timePreset);

    if (this.rainMesh && this.rainMesh.visible) {
      this.rainMesh.position.set(playerPos.x, Math.max(-10, playerPos.y - 20), playerPos.z);
      const pos = this.rainMesh.geometry.attributes.position;
      const arr = pos.array;
      const lengths = this._rainLengths;
      const speeds = this._rainSpeeds;
      const fall = 96 * dt;
      const count = this._activeRainCount;
      // Streaks lean and elongate with slow wind gusts and travel along their own slant
      const gust = Math.sin(t * 0.7) * 0.6 + Math.sin(t * 0.31 + 1.4) * 0.4;
      const gustMag = Math.abs(gust);
      if (this._rainUniforms) this._rainUniforms.uGust.value = gust;
      const lengthMult = 1.0 + gustMag * 0.28;
      const slantPerMeterX = (-0.7 - gust * 0.68) / 4.0;
      const slantPerMeterZ = (-0.2 - Math.sin(t * 0.43 + 0.8) * 0.26) / 4.0;
      for (let i = 0; i < count; i++) {
        const k = i * 6;
        const dropSpd = speeds ? speeds[i] : 1.0;
        const dropFall = fall * dropSpd;
        const len = (lengths ? lengths[i] : 4.2) * lengthMult;
        let x = arr[k] + slantPerMeterX * dropFall;
        let y = arr[k + 1] - dropFall;
        let z = arr[k + 2] + slantPerMeterZ * dropFall;
        if (y < 0) y += 110;
        if (x < -110) x += 220;
        else if (x > 110) x -= 220;
        if (z < -110) z += 220;
        else if (z > 110) z -= 220;
        arr[k] = x;
        arr[k + 1] = y;
        arr[k + 2] = z;
        arr[k + 3] = x + slantPerMeterX * len;
        arr[k + 4] = y - len;
        arr[k + 5] = z + slantPerMeterZ * len;
      }
      pos.needsUpdate = true;
    }
    if (this.snowMesh && this.snowMesh.visible) {
      this.snowMesh.position.set(playerPos.x, Math.max(-10, playerPos.y - 18), playerPos.z);
      const pos = this.snowMesh.geometry.attributes.position;
      const arr = pos.array;
      const baseFall = 10.8 * dt;
      const count = this._activeSnowCount;
      const layers = this._snowLayers;
      const rawGustX = Math.sin(t * 0.37) * 1.8 + Math.sin(t * 0.83 + 2.1) * 0.95;
      const gustX = rawGustX * dt;
      const gustZ = (Math.sin(t * 0.29 + 0.9) * 1.15 + Math.cos(t * 0.61) * 0.55) * dt;
      if (this._snowUniforms) {
        this._snowUniforms.uWindGust.value = rawGustX / 2.75;
      }
      for (let i = 0; i < count; i++) {
        const layer = layers ? layers[i] : 1;
        const spd = this._snowSpeeds[i];
        const eddyScale = layer === 0 ? 0.65 : (layer === 1 ? 1.05 : 1.45);
        let y = arr[i * 3 + 1] - baseFall * spd;
        if (y < 0) y += 100;
        arr[i * 3 + 1] = y;
        const swirl = Math.sin(t * (1.1 + layer * 0.35) + i * 0.7 + y * 0.06);
        let x = arr[i * 3] + swirl * 1.9 * eddyScale * dt + gustX * spd * eddyScale;
        let z = arr[i * 3 + 2] + Math.cos(t * (0.95 + layer * 0.25) + i * 0.5) * 1.25 * eddyScale * dt + gustZ * eddyScale;
        if (x < -110) x += 220;
        else if (x > 110) x -= 220;
        if (z < -110) z += 220;
        else if (z > 110) z -= 220;
        arr[i * 3] = x;
        arr[i * 3 + 2] = z;
      }
      pos.needsUpdate = true;
    }
    if (this.moteMesh && this.moteMesh.visible && this._activeMoteCount > 0) {
      this.moteMesh.position.set(playerPos.x, Math.max(-6, playerPos.y - 4), playerPos.z);
      const pos = this.moteMesh.geometry.attributes.position;
      const arr = pos.array;
      const seeds = this._moteSeeds;
      const count = this._activeMoteCount;
      for (let i = 0; i < count; i++) {
        const phase = seeds[i * 2];
        const spd = seeds[i * 2 + 1];
        let x = arr[i * 3] + Math.sin(t * 0.45 * spd + phase) * 0.65 * dt;
        let y = arr[i * 3 + 1] + (0.28 + Math.cos(t * 0.7 * spd + phase) * 0.25) * dt;
        let z = arr[i * 3 + 2] + Math.cos(t * 0.38 * spd + phase * 1.3) * 0.55 * dt;
        if (x > 70) x -= 140;
        else if (x < -70) x += 140;
        if (y > 34) y -= 34;
        else if (y < 0) y += 34;
        if (z > 70) z -= 140;
        else if (z < -70) z += 140;
        arr[i * 3] = x;
        arr[i * 3 + 1] = y;
        arr[i * 3 + 2] = z;
      }
      pos.needsUpdate = true;
    }

    if (this.leafMesh && this.leafMesh.visible && this._activeLeafCount > 0) {
      this.leafMesh.position.set(playerPos.x, Math.max(-6, playerPos.y - 8), playerPos.z);
      const pos = this.leafMesh.geometry.attributes.position;
      const arr = pos.array;
      const seeds = this._leafSeeds;
      const count = this._activeLeafCount;
      const isSpring = this.season === 'spring';
      const baseFall = (isSpring ? 1.55 : (this.weather === 'rain' ? 3.4 : 2.35)) * dt;
      const breezeX = (Math.sin(t * 0.42) * 1.8 + Math.sin(t * 0.91 + 1.2) * 0.8) * (isSpring ? 0.65 : 1.0) * dt;
      const breezeZ = Math.cos(t * 0.34 + 0.7) * (isSpring ? 0.8 : 1.25) * dt;
      for (let i = 0; i < count; i++) {
        const phase = seeds[i * 3];
        const spd = seeds[i * 3 + 1];
        const amp = seeds[i * 3 + 2];
        const flutter = Math.sin(t * (isSpring ? 1.4 : 2.2) * spd + phase);
        let x = arr[i * 3] + breezeX * spd + flutter * 1.35 * amp * dt;
        let y = arr[i * 3 + 1] - baseFall * spd + Math.cos(t * 1.9 + phase) * 0.32 * dt;
        let z = arr[i * 3 + 2] + breezeZ * spd + Math.cos(t * 1.6 * spd + phase * 1.3) * 1.05 * amp * dt;
        if (y < 0) y += 38;
        else if (y > 38) y -= 38;
        if (x > 75) x -= 150;
        else if (x < -75) x += 150;
        if (z > 75) z -= 150;
        else if (z < -75) z += 150;
        arr[i * 3] = x;
        arr[i * 3 + 1] = y;
        arr[i * 3 + 2] = z;
      }
      pos.needsUpdate = true;
    }
  }
}
