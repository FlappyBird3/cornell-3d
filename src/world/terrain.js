import * as THREE from 'three';

// Beebe Lake shoreline + island (OSM relation 1530035, local metres from campus origin, ~1.5 m simplified).
// The source waters feed only carries Fall Creek's centerline across the lake, so the real shoreline lives here.
const BEEBE_LAKE = {
  outer: [
    [390.8, -456.6], [393.9, -455.5], [393.2, -453.1], [408.9, -445.2], [418.8, -435.8], [426.9, -421.8],
    [428, -409.4], [431.4, -409.2], [431.3, -403.7], [476.1, -403.9], [475.9, -392.2], [488.6, -394.2],
    [498.4, -390.7], [510.6, -380], [531.7, -369.5], [543.8, -358.5], [583.8, -340.4], [636.8, -308.4],
    [675.5, -266], [678.9, -247.1], [777.1, -219.9], [809.4, -219.4], [819.8, -221.4], [824.6, -226.8],
    [830.5, -225.1], [828.8, -239.7], [868.8, -278.2], [882.5, -295.6], [887.3, -306.3], [890.5, -315.3],
    [890.7, -333.5], [883.9, -345.9], [884.4, -350.7], [906, -358.2], [933, -374], [939.4, -380],
    [946.9, -408.8], [935.5, -414.4], [915.4, -412.3], [911.8, -409.7], [902.6, -412.6], [899.1, -409.7],
    [885.9, -408.8], [865.1, -401], [842.7, -396.7], [785.9, -394], [755.1, -406.2], [720.6, -432.6],
    [705.9, -439.7], [673.6, -442], [655.6, -439.3], [633.8, -439.8], [614.3, -450.7], [610.5, -461.7],
    [606.7, -464.1], [562.8, -470.3], [539.2, -469.3], [486.6, -472.1], [482.1, -474], [466.4, -494.2],
    [452.3, -500.3], [436, -498.4], [426.2, -493], [420.1, -486.8], [414.4, -472.7], [400.5, -471.6],
    [393.8, -464.8],
  ],
  holes: [[
    [757.7, -348.8], [761.1, -357.7], [766.2, -359.3], [800.6, -358.9], [832.3, -351.9], [842.7, -330.3],
    [866, -320], [868, -302.2], [865.3, -296.9], [851.2, -284.9], [823.6, -273.3], [819.9, -277.7],
    [820.6, -284.9], [815, -300.8], [809, -310.9], [800.9, -318.7], [772.3, -329.3], [764.9, -334.2],
    [758.8, -342],
  ]],
};

const STREAM_HALF_WIDTH = { 'Fall Creek': 7.5, 'Cascadilla Creek': 4.5 };
const DEFAULT_STREAM_HALF_WIDTH = 1.6;
const STREAM_STEP = 3;
const WATER_SURFACE_LIFT = 0.45;
const CASCADE_GRADE = 0.2;
const FALLS_MIN_DROP = 3;
const WATER_UV_SCALE = 1 / 24;

// Gorge outcrop corridor: dry, steep shale walls beside Fall Creek & Cascadilla Creek
const OUTCROP_TARGET = 300;
const OUTCROP_WATER_MIN = 2.5;
const OUTCROP_WATER_MAX = 28;
const OUTCROP_SLOPE_MIN = 0.36;
const OUTCROP_SLOPE_MAX = 1.35;

// '#rrggbb' -> GLSL vec3 literal in the renderer's linear working color space
const glslColor = (hex) => {
  const c = new THREE.Color(hex);
  return `vec3(${c.r.toFixed(5)}, ${c.g.toFixed(5)}, ${c.b.toFixed(5)})`;
};

// Sun/moon glint + rain response of the water surface per weather & time preset (cayuga / campus = glint strength)
const WATER_GLINT = {
  clear: {
    day: { color: '#fff5dc', cayuga: 0.65, campus: 0.65 },
    sunset: { color: '#ffbe6b', cayuga: 1.15, campus: 0.95 },
    night: { color: '#bdd6ff', cayuga: 0.88, campus: 0.88 },
  },
  winter: {
    day: { color: '#eaf2fc', cayuga: 0.42, campus: 0.42 },
    sunset: { color: '#ffd0a0', cayuga: 0.42, campus: 0.42 },
    night: { color: '#c4d6f2', cayuga: 0.42, campus: 0.42 },
  },
  rain: {
    day: { color: '#c4d2e0', cayuga: 0.18, campus: 0.18 },
    sunset: { color: '#dcb99c', cayuga: 0.18, campus: 0.18 },
    night: { color: '#8fa6c8', cayuga: 0.18, campus: 0.18 },
  },
};

const SNOW_EMISSIVE = {
  day: { color: '#c8d8eb', intensity: 0.28, sparkle: 0.9 },
  sunset: { color: '#ddbca8', intensity: 0.2, sparkle: 0.7 },
  night: { color: '#3d5478', intensity: 0.1, sparkle: 0.35 },
};

const WET_SHEEN = { day: 0.22, sunset: 0.26, night: 0.12 };

const SKIRT_COLOR = { winter: '#9fb2c7', rain: '#25303b', sunset: '#2c2734', night: '#0d1526', day: '#233328' };

const VALID_SEASONS = new Set(['spring', 'autumn', 'winter']);

const SEASON_TERRAIN_PROFILES = {
  autumn: {
    turfTint: '#d8d69e',
    leafScatter: 0.85,
    springBloom: 0.0,
    reedColor: '#c8a96e',
    skirtDay: '#3d3324',
    skirtSunset: '#3c2b26',
    skirtNight: '#121524',
    grassDay: '#d2c87e',
    grassSunset: '#e8bd74',
    grassNight: '#848da6',
    grassRain: '#9ea37c',
    tipDay: '#f2b84b',
    tipSunset: '#ffaa4a',
    tipDayStrength: 0.17,
    tipSunsetStrength: 0.37,
    waterColor: '#23699b',
    waterEmissive: '#0a2740',
    lakeColor: '#143d63',
    flowMult: 1.0,
  },
  spring: {
    turfTint: '#9ee896',
    leafScatter: 0.0,
    springBloom: 1.0,
    reedColor: '#c6f0aa',
    skirtDay: '#24422a',
    skirtSunset: '#2c3138',
    skirtNight: '#0d1826',
    grassDay: '#a4f090',
    grassSunset: '#d4e29a',
    grassNight: '#7896b3',
    grassRain: '#84b08c',
    tipDay: '#e8f89a',
    tipSunset: '#ffd884',
    tipDayStrength: 0.16,
    tipSunsetStrength: 0.35,
    waterColor: '#2e88bd',
    waterEmissive: '#0d334d',
    lakeColor: '#1c527a',
    flowMult: 1.18,
  },
  winter: {
    turfTint: '#cfdce8',
    leafScatter: 0.0,
    springBloom: 0.0,
    reedColor: '#c7ab7c',
    skirtDay: '#4b5a6b',
    skirtSunset: '#3f3d4f',
    skirtNight: '#0f1829',
    grassDay: '#c6d6e6',
    grassSunset: '#d4c9d6',
    grassNight: '#7689ab',
    grassRain: '#9aaab8',
    tipDay: '#e2f0ff',
    tipSunset: '#f0d8d0',
    tipDayStrength: 0.08,
    tipSunsetStrength: 0.14,
    waterColor: '#36759c',
    waterEmissive: '#112f45',
    lakeColor: '#1f4969',
    flowMult: 0.85,
  },
};

const smoothstep = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], zi = ring[i][1];
    const xj = ring[j][0], zj = ring[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function pointInPolygon(x, z, poly) {
  if (!pointInRing(x, z, poly.outer)) return false;
  for (const h of poly.holes) if (pointInRing(x, z, h)) return false;
  return true;
}

function ringArea(ring) {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    a += (ring[j][0] - ring[i][0]) * (ring[j][1] + ring[i][1]);
  }
  return Math.abs(a) * 0.5;
}

function distToRing(x, z, ring) {
  let best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = ring[j][0], az = ring[j][1];
    const dx = ring[i][0] - ax, dz = ring[i][1] - az;
    const l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

// Join OSM waterway pieces that share endpoints so each creek is one continuous downstream profile
function chainStreams(lines) {
  const pool = lines.map((l) => ({ n: l.n || '', p: l.p.slice() }));
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.0;
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < pool.length && !merged; i++) {
      for (let j = 0; j < pool.length && !merged; j++) {
        if (i === j || pool[i].n !== pool[j].n) continue;
        const a = pool[i].p, b = pool[j].p;
        let joined = null;
        if (near(a[a.length - 1], b[0])) joined = a.concat(b.slice(1));
        else if (near(b[b.length - 1], a[0])) joined = b.concat(a.slice(1));
        else if (near(a[a.length - 1], b[b.length - 1])) joined = a.concat(b.slice(0, -1).reverse());
        else if (near(a[0], b[0])) joined = a.slice().reverse().concat(b.slice(1));
        if (joined) {
          pool[i].p = joined;
          pool.splice(j, 1);
          merged = true;
        }
      }
    }
  }
  return pool;
}

export class CampusTerrain {
  constructor(terrainData, watersData) {
    this.data = terrainData;
    this.xMin = terrainData.x_min;
    this.xMax = terrainData.x_max;
    this.zMin = terrainData.z_min;
    this.zMax = terrainData.z_max;
    this.rows = terrainData.rows;
    this.cols = terrainData.cols;
    this.heights = terrainData.heights;
    this.cellX = (this.xMax - this.xMin) / (this.cols - 1);
    this.cellZ = (this.zMax - this.zMin) / (this.rows - 1);

    this.group = new THREE.Group();
    this.terrainMesh = null;
    this.waterMeshes = [];
    this.baseColors = null;
    this.snowColors = null;
    this.currentSnow = 0;
    this.currentRainWet = 0;
    this._dryColor = new THREE.Color('#ffffff');
    this._wetColor = new THREE.Color('#bfc9d2');
    this._waterNormalMap = this._createWaterNormalMap(256);
    this._horizonUniforms = {
      uHorizonColor: { value: new THREE.Color('#e68c5e') },
      uHorizonFadeStart: { value: 860 },
      uHorizonFadeEnd: { value: 1260 },
    };
    const sharedAutumnLeafScatter = { value: SEASON_TERRAIN_PROFILES.autumn.leafScatter };
    this._waterUniforms = {
      uTime: { value: 0 },
      uFlowSpeed: { value: 1.0 },
      uSkySheen: { value: new THREE.Color('#8ec5e8') },
      uSunDir: { value: new THREE.Vector3(-440, 108, -90).normalize() },
      uGlintColor: { value: new THREE.Color('#ffbe6b') },
      uGlintStrength: { value: 0.95 },
      uRainRipples: { value: 0 },
      uIceBlend: { value: 0 },
      uFoamLight: { value: new THREE.Color('#ffffff') },
      uAutumnLeafScatter: sharedAutumnLeafScatter,
      uHorizonColor: this._horizonUniforms.uHorizonColor,
      uHorizonFadeStart: this._horizonUniforms.uHorizonFadeStart,
      uHorizonFadeEnd: this._horizonUniforms.uHorizonFadeEnd,
    };
    this._lakeUniforms = {
      uTime: this._waterUniforms.uTime,
      uFlowSpeed: { value: 0.42 },
      uSkySheen: this._waterUniforms.uSkySheen,
      uSunDir: this._waterUniforms.uSunDir,
      uGlintColor: this._waterUniforms.uGlintColor,
      uGlintStrength: { value: 1.15 },
      uRainRipples: this._waterUniforms.uRainRipples,
      uIceBlend: this._waterUniforms.uIceBlend,
      uFoamLight: this._waterUniforms.uFoamLight,
      uHorizonColor: this._horizonUniforms.uHorizonColor,
      uHorizonFadeStart: this._horizonUniforms.uHorizonFadeStart,
      uHorizonFadeEnd: this._horizonUniforms.uHorizonFadeEnd,
    };
    this._grassUniforms = {
      uTime: { value: 0 },
      uWindStrength: { value: 1.0 },
      uWindDir: { value: new THREE.Vector2(0.84, 0.54).normalize() },
      uWindGust: { value: 0.5 },
      uPlayerPos: { value: new THREE.Vector3(0, -9999, 0) },
      uTrampleRadius: { value: 1.55 },
      uGrassTint: { value: new THREE.Color('#ffffff') },
      uTipGlowColor: { value: new THREE.Color('#ffba68') },
      uTipGlowStrength: { value: 0.0 },
      uRainDroop: { value: 0.0 },
      uDewSparkle: { value: 0.0 },
      uFrostSparkle: { value: 0.0 },
    };
    this.season = 'autumn'; // 'spring' | 'autumn' | 'winter'
    this._weather = 'clear';
    this._timeHours = null;
    this._tmpWaterCol = new THREE.Color();
    this._terrainUniforms = {
      uTime: this._waterUniforms.uTime,
      uSnowBlend: { value: 0 },
      uRainWet: { value: 0 },
      uRainActive: { value: 0 },
      uSunDir: this._waterUniforms.uSunDir,
      uSkySheen: this._waterUniforms.uSkySheen,
      uWetSheenStrength: { value: WET_SHEEN.sunset },
      uSnowSparkle: { value: SNOW_EMISSIVE.sunset.sparkle },
      uSeasonTint: { value: new THREE.Color(SEASON_TERRAIN_PROFILES.autumn.turfTint) },
      uAutumnLeafScatter: sharedAutumnLeafScatter,
      uSpringBloom: { value: SEASON_TERRAIN_PROFILES.autumn.springBloom },
      uCanopySssStrength: { value: 0.55 },
    };
    this._timePreset = 'sunset';
    this._mistUniforms = null;
    this._valleyMistUniforms = null;
    this._valleyMistTotalCount = 0;
    this.waterfalls = [];
    this.waterMat = null;
    this.lakeMat = null;
    this.skirtMat = null;
    this.foamMat = null;
    this.plungeMat = null;
    this.waterTex = null;
    this.grassMesh = null;
    this.mistMesh = null;
    this.valleyMistMesh = null;
    this.cobbleMesh = null;
    this.reedMesh = null;
    this.gorgeOutcropMesh = null;
    this._gorgeOutcrops = [];

    this._prepareWaters(watersData || []);
    this._buildTerrainMesh();
    this._buildWaters();
    this._populateWaterfallSprayAttribute();
    this._buildWaterfallMist();
    this._buildGorgeValleyMist();
    this._buildShorelineCobbles();
    this._buildShorelineReeds();
    this._buildGorgeOutcrops();
    this._buildQuadGrass();
  }

  _createWaterNormalMap(size = 256) {
    const data = new Uint8Array(size * size * 4);
    const tau = Math.PI * 2;
    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        // Seamless multi-octave periodic wave derivatives (integer frequencies => exact RepeatWrapping)
        const dhdu =
          Math.cos(tau * (2 * u + 1 * v)) * 0.42 +
          Math.cos(tau * (4 * u - 3 * v + 0.17)) * 0.28 +
          Math.cos(tau * (7 * u + 5 * v + 0.41)) * 0.16 +
          Math.cos(tau * (11 * u - 8 * v + 0.73)) * 0.08;
        const dhdv =
          Math.cos(tau * (1 * u + 3 * v + 0.11)) * 0.40 +
          Math.cos(tau * (-3 * u + 5 * v + 0.37)) * 0.26 +
          Math.cos(tau * (6 * u + 8 * v + 0.59)) * 0.16 +
          Math.cos(tau * (-9 * u + 12 * v + 0.83)) * 0.08;

        const nx = -dhdu * 0.75;
        const ny = -dhdv * 0.75;
        const nz = 1.0;
        const invLen = 1 / Math.hypot(nx, ny, nz);
        const idx = (y * size + x) * 4;
        data[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
        data[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
  }

  _patchWaterMaterial(mat, uniforms, cacheKey, enableShoreFoam = false) {
    mat.customProgramCacheKey = () => cacheKey;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uniforms.uTime;
      shader.uniforms.uFlowSpeed = uniforms.uFlowSpeed;
      shader.uniforms.uSkySheen = uniforms.uSkySheen;
      shader.uniforms.uSunDir = uniforms.uSunDir;
      shader.uniforms.uGlintColor = uniforms.uGlintColor;
      shader.uniforms.uGlintStrength = uniforms.uGlintStrength;
      shader.uniforms.uRainRipples = uniforms.uRainRipples;
      shader.uniforms.uIceBlend = uniforms.uIceBlend;
      shader.uniforms.uFoamLight = uniforms.uFoamLight;
      shader.uniforms.uAutumnLeafScatter = uniforms.uAutumnLeafScatter || { value: 0 };
      shader.uniforms.uHorizonColor = uniforms.uHorizonColor;
      shader.uniforms.uHorizonFadeStart = uniforms.uHorizonFadeStart;
      shader.uniforms.uHorizonFadeEnd = uniforms.uHorizonFadeEnd;

      if (enableShoreFoam) {
        shader.vertexShader =
          'attribute float aShore;\nattribute float aRapid;\nattribute float aCreek;\nattribute float aInflow;\nvarying float vShore;\nvarying float vRapid;\nvarying float vCreek;\nvarying float vInflow;\n' +
          shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvShore = aShore;\nvRapid = aRapid;\nvCreek = aCreek;\nvInflow = aInflow;'
        );
      } else {
        shader.vertexShader =
          'varying vec3 vWorldPos;\n' +
          shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
        );
      }

      shader.fragmentShader =
        (enableShoreFoam ? '#define USE_SHORE_FOAM\nvarying float vShore;\nvarying float vRapid;\nvarying float vCreek;\nvarying float vInflow;\n' : 'varying vec3 vWorldPos;\n') +
        `uniform float uTime;
         uniform float uFlowSpeed;
         uniform vec3 uSkySheen;
         uniform vec3 uSunDir;
         uniform vec3 uGlintColor;
         uniform float uGlintStrength;
         uniform float uRainRipples;
         uniform float uIceBlend;
         uniform vec3 uFoamLight;
         uniform float uAutumnLeafScatter;
         uniform vec3 uHorizonColor;
         uniform float uHorizonFadeStart;
         uniform float uHorizonFadeEnd;

         vec3 rippleHash(vec2 c) {
           vec3 q = fract(vec3(c.xyx) * vec3(0.1031, 0.1030, 0.0973));
           q += dot(q, q.yxz + 33.33);
           return fract((q.xxy + q.yzz) * q.zyx);
         }

         float iceNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           f = f * f * (3.0 - 2.0 * f);
           return mix(
             mix(rippleHash(i).x, rippleHash(i + vec2(1.0, 0.0)).x, f.x),
             mix(rippleHash(i + vec2(0.0, 1.0)).x, rippleHash(i + vec2(1.0, 1.0)).x, f.x),
             f.y
           );
         }

         float shoreIceMask(vec2 uv, float shore) {
           if (uIceBlend <= 0.01) return 0.0;
           float plate = iceNoise(uv * 3.2) * 0.62 + iceNoise(uv * 8.4 + 4.7) * 0.38;
           float ragged = smoothstep(0.46, 0.92, shore + (plate - 0.5) * 0.24);
           return clamp(ragged * uIceBlend, 0.0, 1.0);
         }

         // One expanding, fading ring per cell; returns the surface tilt (xy) it adds
         vec2 rainRings(vec2 uv, float cells, float rate, float footprint) {
           vec2 p = uv * cells;
           float fade = 1.0 - smoothstep(0.12, 0.42, footprint * cells);
           if (fade <= 0.0) return vec2(0.0);
           vec2 cell = floor(p);
           float seed = rippleHash(cell).x;
           float cycle = uTime * rate + seed;
           float age = fract(cycle);
           vec3 h = rippleHash(cell + floor(cycle) * 7.0);
           vec2 d = fract(p) - 0.5 - (h.yz - 0.5) * 0.3;
           float dist = length(d);
           float front = dist - age * 0.34;
           float ring = sin(front * 46.0) * exp(-front * front * 260.0) * (1.0 - age) * step(0.35, h.x);
           return d / max(dist, 0.001) * ring * fade;
         }
` + shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `#ifdef USE_NORMALMAP_TANGENTSPACE
           vec2 wUv1 = vNormalMapUv * 1.15 + vec2(uTime * 0.045 * uFlowSpeed, -uTime * 0.085 * uFlowSpeed);
           vec2 wUv2 = vNormalMapUv * 1.85 + vec2(-uTime * 0.052 * uFlowSpeed, -uTime * 0.042 * uFlowSpeed);
           #ifndef USE_SHORE_FOAM
             // Warp and counter-rotate both samples so the 24 m tile never lines up into a grid on open water
             vec2 cayUv = vNormalMapUv + ( vec2( iceNoise( vWorldPos.xz * 0.017 ), iceNoise( vWorldPos.xz * 0.017 + 17.3 ) ) - 0.5 ) * 0.55;
             wUv1 = mat2( 0.921, -0.389, 0.389, 0.921 ) * cayUv * 1.15 + vec2( uTime * 0.045, -uTime * 0.085 ) * uFlowSpeed;
             wUv2 = mat2( 0.788, 0.616, -0.616, 0.788 ) * cayUv * 0.73 + vec2( -uTime * 0.052, -uTime * 0.042 ) * uFlowSpeed;
           #endif
           vec3 mapN1 = texture2D( normalMap, wUv1 ).xyz * 2.0 - 1.0;
           vec3 mapN2 = texture2D( normalMap, wUv2 ).xyz * 2.0 - 1.0;
           vec3 mapN = normalize( vec3( ( mapN1.xy + mapN2.xy ) * 0.65, max( 0.25, ( mapN1.z + mapN2.z ) * 0.5 ) ) );
           mapN.xy *= normalScale;
           if ( uRainRipples > 0.01 ) {
             vec2 wFoot = fwidth( vNormalMapUv );
             float wFootprint = max( wFoot.x, wFoot.y );
             vec2 wRipple = rainRings( vNormalMapUv, 34.0, 1.15, wFootprint );
             wRipple += rainRings( vNormalMapUv + 0.37, 19.0, 0.85, wFootprint );
             wRipple += rainRings( vNormalMapUv + 0.71, 6.0, 0.55, wFootprint ) * 0.6;
             mapN.xy += wRipple * 0.42 * uRainRipples;
           }
           #ifdef USE_SHORE_FOAM
             float iceDamp = uIceBlend > 0.01 ? shoreIceMask( vNormalMapUv, vShore ) : 0.0;
             float inflowCrest = 0.0;
             if ( vRapid > 0.01 ) {
               vec2 rUv = vNormalMapUv * vec2( 2.4, 3.2 ) + vec2( 0.0, -uTime * ( 0.42 + 0.34 * vRapid ) * uFlowSpeed );
               vec3 rN = texture2D( normalMap, rUv ).xyz * 2.0 - 1.0;
               mapN.xy += rN.xy * normalScale * vRapid * ( 0.72 + 0.28 * uFlowSpeed );
               mapN.xy *= 1.0 + vRapid * ( 0.55 + 0.30 * uFlowSpeed );
             }
             if ( ( vInflow > 0.01 || ( vRapid > 0.01 && vShore > 0.25 ) ) && iceDamp < 0.99 ) {
               vec2 infFoot = fwidth( vNormalMapUv );
               float infFootMax = max( infFoot.x, infFoot.y );
               float infAA1 = 1.0 - smoothstep( 0.025, 0.12, infFootMax );
               float infAA2 = 1.0 - smoothstep( 0.012, 0.065, infFootMax );
               if ( infAA1 > 0.005 ) {
                 float infFlow = max( uFlowSpeed, 0.35 );
                 float inflowDrive = clamp( max( vInflow, vRapid * smoothstep( 0.25, 0.85, vShore ) * 0.72 ), 0.0, 1.0 );
                 float infPerturb = ( iceNoise( vNormalMapUv * 4.8 + vec2( uTime * 0.08, -uTime * 0.06 ) * infFlow ) - 0.5 ) * 2.1
                   + ( iceNoise( vNormalMapUv * 11.2 - vec2( uTime * 0.14, uTime * 0.11 ) * infFlow ) - 0.5 ) * 0.75;
                 float infPhaseBase = ( 1.0 - vInflow ) * 16.0 + length( fract( vNormalMapUv * 0.65 ) - 0.5 ) * 5.2 + infPerturb;
                 float ringP1 = infPhaseBase * 2.6 - uTime * 3.1 * infFlow;
                 float ringP2 = infPhaseBase * 4.9 - uTime * 4.8 * infFlow + 1.4;
                 float shoreBeatP = vShore * 14.5 + uTime * 1.95 * infFlow + infPerturb * 0.85;
                 float wave1 = sin( ringP1 ) * infAA1;
                 float wave2 = sin( ringP2 ) * 0.55 * infAA2;
                 float lapWave = sin( shoreBeatP ) * smoothstep( 0.25, 0.90, vShore ) * infAA1;
                 float beatEnv = 0.55 + 0.45 * cos( ringP1 - shoreBeatP );
                 float dRing1 = cos( ringP1 ) * infAA1;
                 float dRing2 = cos( ringP2 ) * 0.62 * infAA2;
                 float dLap = cos( shoreBeatP ) * smoothstep( 0.25, 0.90, vShore ) * 0.65 * infAA1;
                 float ringAng = infPerturb * 1.7 + ( vNormalMapUv.x + vNormalMapUv.y ) * 2.4;
                 vec2 ringDir = vec2( cos( ringAng ), sin( ringAng ) );
                 vec2 crossDir = vec2( -ringDir.y, ringDir.x );
                 vec2 infTilt = ( ringDir * ( dRing1 + dRing2 ) * beatEnv + crossDir * dLap ) * inflowDrive * ( 1.0 - iceDamp );
                 mapN.xy += infTilt * normalScale * 0.78;
                 inflowCrest = clamp( ( max( 0.0, wave1 * 0.62 + wave2 * 0.48 ) * beatEnv + max( 0.0, wave1 * lapWave ) * 0.65 ) * inflowDrive * ( 1.0 - iceDamp ), 0.0, 1.0 );
               }
             }
             if ( iceDamp > 0.005 ) {
               mapN.xy *= mix( 1.0, 0.14, iceDamp );
             }
           #else
             float cayLane = iceNoise( vWorldPos.xz * vec2( 0.016, 0.0055 ) ) * 0.65 + iceNoise( vWorldPos.xz * vec2( 0.047, 0.019 ) + 5.3 ) * 0.35;
             mapN.xy *= mix( 0.45, 1.05, smoothstep( 0.30, 0.70, cayLane ) ) * mix( 1.0, 0.6, smoothstep( 120.0, 700.0, length( vWorldPos.xz - cameraPosition.xz ) ) );
           #endif
           normal = normalize( tbn * mapN );
         #endif`
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float iceShelf = 0.0;
         #ifdef USE_SHORE_FOAM
           if ( uIceBlend > 0.01 ) {
             iceShelf = shoreIceMask( vNormalMapUv, vShore );
           }
         #endif
         float sunDirLen = length( uSunDir );
         vec3 safeSunDir = sunDirLen > 1e-4 ? ( uSunDir / sunDirLen ) : vec3( 0.0, 1.0, 0.0 );
         vec3 wN = normalize( normal );
         vec3 wV = normalize( vViewPosition );
         vec3 wLraw = ( viewMatrix * vec4( safeSunDir, 0.0 ) ).xyz;
         float wLLen = length( wLraw );
         vec3 wL = wLLen > 1e-4 ? ( wLraw / wLLen ) : vec3( 0.0, 1.0, 0.0 );
         vec3 wHraw = wL + wV;
         float wHLen = length( wHraw );
         vec3 wH = wHLen > 1e-4 ? ( wHraw / wHLen ) : wN;
         float wNdotV = max( dot( wN, wV ), 0.0 );
         float wNdotH = max( dot( wN, wH ), 0.0 );
         float wFresnel = 0.02 + 0.98 * pow( 1.0 - wNdotV, 5.0 );
         // Project wV and wL onto the water tangent plane orthogonal to wN for the anisotropic reflection corridor
         vec3 wVt = wV - wN * dot( wV, wN );
         vec3 wLt = wL - wN * dot( wL, wN );
         float wVtLen = length( wVt );
         float wLtLen = length( wLt );
         vec3 wVDir = wVtLen > 1e-4 ? ( wVt / wVtLen ) : vec3( 0.0, 0.0, 1.0 );
         vec3 wLDir = wLtLen > 1e-4 ? ( wLt / wLtLen ) : vec3( 0.0, 0.0, -1.0 );
         vec3 wAzRaw = wVDir - wLDir;
         float wAzLen = length( wAzRaw );
         vec3 wAzAxis = wAzLen > 1e-4 ? ( wAzRaw / wAzLen ) : wVDir;
         vec3 wLatRaw = cross( wN, wAzAxis );
         float wLatLen = length( wLatRaw );
         vec3 wLatAxis = wLatLen > 1e-4 ? ( wLatRaw / wLatLen ) : vec3( 1.0, 0.0, 0.0 );
         // Anisotropic half-vector lobe: tight laterally across azimuth, elongated along ripple-tilt slope
         float hN = max( dot( wH, wN ), 1e-4 );
         float hAz = dot( wH, wAzAxis );
         float hLat = dot( wH, wLatAxis );
         float rainBroaden = 1.0 + uRainRipples * 0.48;
         float alphaLat = 0.052 * rainBroaden;
         float alphaAz = 0.22 * ( 1.0 + uRainRipples * 0.26 );
         float anisoSlope = ( hLat * hLat ) / ( alphaLat * alphaLat ) + ( hAz * hAz ) / ( alphaAz * alphaAz );
         float azCorridor = 0.45 + 0.55 * smoothstep( 0.35, 0.99, dot( wVDir, -wLDir ) );
         float wHorizonGate = smoothstep( -0.08, 0.03, safeSunDir.y );
         float wAnisoTrail = exp( -min( anisoSlope / max( hN * hN, 0.08 ), 40.0 ) ) * smoothstep( 0.0, 0.14, wNdotH ) * azCorridor;
         // Broad crests stay resolvable on distant Cayuga; fwidth-AA micro-facet sparkle stays shimmer-free
         float wCrest = 0.5;
         float wMicroSparkle = 0.0;
         #ifdef USE_NORMALMAP_TANGENTSPACE
           vec2 wSwell = texture2D( normalMap, vNormalMapUv * 0.17 + vec2( uTime * 0.011, -uTime * 0.017 ) * uFlowSpeed ).xy - 0.5;
           vec2 wUvFoot = fwidth( vNormalMapUv );
           float wUvFootMax = max( wUvFoot.x, wUvFoot.y );
           float wSparkleAA = 1.0 - smoothstep( 0.035, 0.18, wUvFootMax );
           wCrest = clamp( 0.5 + ( wSwell.x + wSwell.y ) * 0.7 + ( mapN1.x + mapN2.y ) * 0.45 * wSparkleAA, 0.0, 1.0 );
           float wFacetPeak = smoothstep( 0.46, 0.88, clamp( 0.5 + ( mapN1.x - mapN2.x ) * 0.65 + ( mapN1.y + mapN2.y ) * 0.55 + ( wSwell.x - wSwell.y ) * 0.45, 0.0, 1.0 ) );
           wMicroSparkle = pow( wNdotH, mix( 168.0, 96.0, uRainRipples ) ) * wFacetPeak * wSparkleAA * azCorridor;
         #endif
         float wIceGlintDamp = 1.0 - iceShelf * 0.88;
         float wRainGlintScale = 1.0 - uRainRipples * 0.22;
         float wRibbon = ( wAnisoTrail * 0.84 + pow( wNdotH, mix( 28.0, 18.0, uRainRipples ) ) * 0.22 )
           * ( 0.32 + 0.68 * wFresnel ) * ( 0.70 + 0.60 * wCrest );
         float wGlitter = ( pow( wNdotH, mix( 155.0, 92.0, uRainRipples ) ) * ( 0.22 + 1.35 * smoothstep( 0.44, 0.86, wCrest ) ) * azCorridor + wMicroSparkle * 1.15 )
           * ( 0.40 + 0.60 * wFresnel );
         outgoingLight += mix( uSkySheen, uHorizonColor, smoothstep( 0.25, 0.92, wFresnel ) ) * wFresnel * 0.34;
         outgoingLight += uGlintColor * uGlintStrength * ( wRibbon * 0.64 + wGlitter * 0.92 ) * wIceGlintDamp * wRainGlintScale * wHorizonGate;
         #ifdef USE_SHORE_FOAM
           // Finger Lakes bathymetric color ramp: deep slate-indigo -> emerald-teal mid-shallows -> warm olive-amber shale margin
           float deepMask = 1.0 - smoothstep( 0.0, 0.48, vShore );
           float midMask = smoothstep( 0.12, 0.52, vShore ) * ( 1.0 - smoothstep( 0.54, 0.94, vShore ) );
           float shallowMask = smoothstep( 0.40, 0.96, vShore );
           float depthOptical = deepMask * ( 1.0 - wFresnel * 0.58 );
           vec3 beerAbsorb = exp( -vec3( 0.86, 0.38, 0.18 ) * depthOptical );
           outgoingLight *= mix( vec3( 1.0 ), beerAbsorb, 0.64 );
           outgoingLight = mix( outgoingLight, outgoingLight * vec3( 0.38, 0.56, 0.78 ) + vec3( 0.006, 0.018, 0.044 ), deepMask * 0.72 );
           outgoingLight = mix( outgoingLight, outgoingLight * vec3( 0.74, 1.10, 0.94 ) + vec3( 0.018, 0.062, 0.052 ), midMask * 0.52 );
           outgoingLight = mix( outgoingLight, outgoingLight * vec3( 1.04, 0.96, 0.70 ) + vec3( 0.072, 0.062, 0.028 ), shallowMask * 0.50 );
          // Warm submerged sandbar and silt depth tinting along calm Beebe Lake coves and island margins
          float lakeMask = 1.0 - smoothstep( 0.08, 0.38, vCreek );
          float sandbarShoal = 0.0;
          if ( lakeMask > 0.005 && uIceBlend < 0.99 ) {
            float sandbarNoise = iceNoise( vNormalMapUv * 5.2 + vec2( 2.7, -1.9 ) ) * 0.62
              + iceNoise( vNormalMapUv * 12.6 - vec2( 4.3, 3.1 ) ) * 0.38;
            sandbarShoal = smoothstep( 0.56, 0.98, vShore + ( sandbarNoise - 0.5 ) * 0.16 )
              * lakeMask * ( 1.0 - wFresnel * 0.7 ) * ( 1.0 - uIceBlend );
            if ( sandbarShoal > 0.005 ) {
              float sandbarSun = 0.32 + 0.68 * smoothstep( -0.02, 0.32, safeSunDir.y );
              vec3 sandbarMult = mix( vec3( 1.12, 1.00, 0.68 ), vec3( 1.24, 1.08, 0.62 ), sandbarNoise );
              vec3 sandbarGlow = mix( vec3( 0.095, 0.072, 0.030 ), vec3( 0.135, 0.102, 0.044 ), sandbarNoise )
                * sandbarSun * ( 0.45 + 0.55 * uFoamLight );
              outgoingLight = mix( outgoingLight, outgoingLight * sandbarMult + sandbarGlow, clamp( sandbarShoal * ( 0.44 + 0.24 * sandbarNoise ), 0.0, 0.68 ) );
            }
          }
           // Dual-octave animated shallow caustic interference web along Beebe Lake and gorge shorelines
           float wCamDist = length( vViewPosition );
           float causticDistFade = smoothstep( 85.0, 28.0, wCamDist );
           float causticWeb = 0.0;
           if ( causticDistFade > 0.005 && uIceBlend < 0.99 && shallowMask > 0.005 ) {
             float sunElev = max( safeSunDir.y, 0.0 );
             float rainDamp = 1.0 - uRainRipples * 0.65;
             float dayMix = smoothstep( 0.03, 0.28, sunElev );
             float lakeSunGate = lakeMask * smoothstep( 0.04, 0.26, sunElev ) * rainDamp;
             vec2 cUv1 = vNormalMapUv * 22.0 + vec2( uTime * 0.95, -uTime * 0.72 ) * uFlowSpeed;
             vec2 cWarp1 = vec2(
               sin( cUv1.y * 0.85 + uTime * 1.15 * uFlowSpeed ),
               cos( cUv1.x * 0.78 - uTime * 0.98 * uFlowSpeed )
             );
             float cOct1 = abs( sin( cUv1.x + cWarp1.x * 1.35 ) + cos( cUv1.y + cWarp1.y * 1.35 ) );
             float cWeb1Base = clamp( 1.0 - cOct1 * 0.5, 0.0, 1.0 );
             float cWeb1 = pow( max( cWeb1Base, 1e-4 ), mix( 3.2, 4.4, lakeSunGate ) );

             vec2 cUv2 = mat2( 0.80, -0.60, 0.60, 0.80 ) * vNormalMapUv * 37.0 + vec2( -uTime * 1.35, -uTime * 1.18 ) * uFlowSpeed;
             vec2 cWarp2 = vec2(
               cos( cUv2.y * 0.92 - uTime * 1.42 * uFlowSpeed ),
               sin( cUv2.x * 0.88 + uTime * 1.26 * uFlowSpeed )
             );
             float cOct2 = abs( sin( cUv2.x + cWarp2.x * 1.15 ) + cos( cUv2.y + cWarp2.y * 1.15 ) );
             float cWeb2Base = clamp( 1.0 - cOct2 * 0.5, 0.0, 1.0 );
             float cWeb2 = pow( max( cWeb2Base, 1e-4 ), mix( 3.8, 5.2, lakeSunGate ) );

             // Bright filament intersection nodes sharpen where both octaves converge over sunlit sandbars
             float cNodes = pow( max( cWeb1Base * cWeb2Base, 1e-4 ), 2.6 ) * ( 0.50 + 0.50 * sandbarShoal );
             causticWeb = clamp( cWeb1 * 0.62 + cWeb2 * 0.52 + cWeb1 * cWeb2 * ( 0.45 + 0.65 * lakeSunGate ) + cNodes * 0.58 * lakeSunGate, 0.0, 1.65 );
             // Subtle dark-trough absorption between bright caustic ridges over sunlit Beebe Lake sandbars and coves
             float causticTrough = smoothstep( 0.14, 0.68, 1.0 - max( cWeb1, cWeb2 ) );
             float lakeContrastMask = clamp( shallowMask * 0.65 + sandbarShoal * 0.55, 0.0, 1.0 )
               * lakeSunGate * ( 1.0 - wFresnel ) * ( 1.0 - uIceBlend ) * causticDistFade;
             outgoingLight *= 1.0 - clamp( causticTrough * lakeContrastMask * 0.28, 0.0, 0.30 );

             vec3 dayCaustic = mix( vec3( 0.24, 0.34, 0.28 ), uGlintColor * 0.46 + vec3( 0.20, 0.17, 0.07 ), 0.55 + 0.22 * lakeSunGate );
             vec3 nightCaustic = vec3( 0.10, 0.14, 0.18 ) + uSkySheen * 0.14;
             vec3 causticCol = mix( nightCaustic, dayCaustic, dayMix );
             float lakeBoost = 1.0 + lakeSunGate * ( 0.38 + 0.42 * sandbarShoal );
             float causticStrength = mix( 0.22, ( 0.72 + 0.48 * sunElev ) * mix( 1.0, rainDamp, lakeMask * 0.85 ) * lakeBoost, dayMix );
             float causticMask = shallowMask * ( 1.0 - wFresnel ) * ( 1.0 - uIceBlend ) * causticDistFade;
             outgoingLight += causticCol * causticWeb * causticStrength * causticMask;
           }
           // Multi-scale fwidth-anti-aliased Ithaca gorge riverbed in shallow Fall Creek / Cascadilla margins and clear pools
           if ( vCreek > 0.05 && shallowMask > 0.005 && uIceBlend < 0.99 && wCamDist < 75.0 ) {
             vec2 pebbleFoot = fwidth( vNormalMapUv );
             float pebbleFootMax = max( pebbleFoot.x, pebbleFoot.y );
             float pebbleDistFade = smoothstep( 75.0, 22.0, wCamDist );
             float pebbleFade0 = ( 1.0 - smoothstep( 0.026, 0.095, pebbleFootMax ) ) * pebbleDistFade;
             float pebbleFade1 = ( 1.0 - smoothstep( 0.012, 0.052, pebbleFootMax ) ) * pebbleDistFade;
             float pebbleFade2 = ( 1.0 - smoothstep( 0.005, 0.024, pebbleFootMax ) ) * pebbleDistFade;
             float pebbleMask = vCreek * shallowMask * ( 1.0 - wFresnel ) * ( 1.0 - uIceBlend ) * pebbleDistFade;
             vec2 bedUv = vNormalMapUv;
             #ifdef USE_NORMALMAP_TANGENTSPACE
               bedUv += ( mapN1.xy + mapN2.xy ) * 0.012;
             #endif
             // Hydraulic sorting: calm eddies hold finer silt/pebbles while riffles expose coarse flagstones and cobbles
             float bedPatch = mix( 0.5, iceNoise( bedUv * 9.5 + 1.4 ), pebbleFade0 );
             float riffleSort = clamp( vRapid * 0.72 + smoothstep( 0.42, 0.82, bedPatch ) * 0.45, 0.0, 1.0 );
             float eddySort = 1.0 - riffleSort;

             // Mineral palette: Genesee blue-gray shale, iron-stained rust/ochre, warm buff siltstone, wet quartz/calcite
             vec3 shaleCol = vec3( 0.16, 0.19, 0.21 );
             vec3 rustCol = vec3( 0.46, 0.31, 0.19 );
             vec3 siltCol = vec3( 0.44, 0.39, 0.29 );
             vec3 quartzCol = vec3( 0.56, 0.55, 0.50 );

             // Scale 1: Broad Devonian shale flagstones (bedUv * 12.0 with slight downstream stretch)
             vec2 flagUv = bedUv * vec2( 12.0, 9.6 );
             vec3 fh = rippleHash( floor( flagUv ) + 3.1 );
             vec2 flagD = abs( fract( flagUv ) - ( 0.34 + fh.yz * 0.32 ) );
             float flagAA = max( pebbleFootMax * 12.0 * 0.75, 0.03 );
             float flagMetric = max( flagD.x * 0.92, flagD.y * 1.08 ) * 0.65 + length( flagD ) * 0.35;
             float flagFace = ( 1.0 - smoothstep( 0.34 - flagAA, 0.46 + flagAA, flagMetric ) ) * pebbleFade0;
             float flagJoint = ( 1.0 - flagFace ) * pebbleFade0;
             vec3 flagCol = mix( shaleCol, siltCol, clamp( fh.x * 0.58 + bedPatch * 0.28, 0.0, 1.0 ) );

             // Scale 2: Medium rounded river cobbles (bedUv * 26.0, jittered Voronoi-like centers + dark interstitial AO rims)
             vec2 cobbleUv = bedUv * 26.0;
             vec2 cBase = floor( cobbleUv - 0.5 );
             vec2 cFrac = cobbleUv - cBase;
             float cD1 = 8.0;
             float cD2 = 8.0;
             vec3 ch = vec3( 0.5 );
             for ( int cj = 0; cj <= 1; cj++ ) {
               for ( int ci = 0; ci <= 1; ci++ ) {
                 vec2 cOff = vec2( float( ci ), float( cj ) );
                 vec3 h = rippleHash( cBase + cOff + 11.7 );
                 vec2 cPos = cOff + 0.18 + h.yz * 0.64;
                 vec2 cDiff = ( cFrac - cPos ) * vec2( 1.0, 1.18 );
                 float cDist = length( cDiff );
                 if ( cDist < cD1 ) {
                   cD2 = cD1;
                   cD1 = cDist;
                   ch = h;
                 } else if ( cDist < cD2 ) {
                   cD2 = cDist;
                 }
               }
             }
             float cobbleAA = max( pebbleFootMax * 26.0 * 0.85, 0.035 );
             float cobbleShape = ( 1.0 - smoothstep( 0.22 - cobbleAA, 0.48 + cobbleAA, cD1 ) ) * pebbleFade1;
             float cobbleCrevice = ( 1.0 - smoothstep( 0.03, 0.15 + cobbleAA, cD2 - cD1 ) ) * pebbleFade1;
             float cobbleHue = clamp( ch.x * 0.68 + bedPatch * 0.32, 0.0, 1.0 );
             vec3 cobbleCol = cobbleHue < 0.38
               ? mix( shaleCol, siltCol, cobbleHue / 0.38 )
               : mix( siltCol, rustCol, ( cobbleHue - 0.38 ) / 0.62 );
             cobbleCol = mix( cobbleCol, quartzCol, smoothstep( 0.86, 0.98, ch.z ) * 0.42 );

             // Scale 3: Fine gravel/pebble scatter (bedUv * 58.0, gated by pebbleFade2)
             vec2 gravelUv = bedUv * 58.0;
             vec3 gh = rippleHash( floor( gravelUv ) + 29.3 );
             vec2 gravelD = fract( gravelUv ) - ( 0.24 + gh.yz * 0.52 );
             float gravelAA = max( pebbleFootMax * 58.0 * 0.85, 0.04 );
             float gravelRad = mix( 0.14, 0.28, gh.z );
             float gravelDot = ( 1.0 - smoothstep( gravelRad - gravelAA, gravelRad + gravelAA, length( gravelD ) ) ) * pebbleFade2;
             float quartzFleck = smoothstep( 0.78, 0.94, gh.x ) * gravelDot;
             vec3 gravelCol = mix( mix( shaleCol, siltCol, gh.y ), rustCol, smoothstep( 0.45, 0.85, gh.z ) * 0.65 );
             float shaleFine = mix( 0.5, iceNoise( bedUv * 64.0 + 3.7 ), pebbleFade2 );

             // Composite riverbed across hydraulic zones with interstitial AO
             vec3 pebbleCol = mix( shaleCol, siltCol, clamp( 0.28 + 0.44 * eddySort + 0.18 * bedPatch, 0.0, 1.0 ) );
             pebbleCol = mix( pebbleCol, flagCol, flagFace * ( 0.42 + 0.46 * riffleSort ) );
             pebbleCol *= 1.0 - flagJoint * ( 0.12 + 0.10 * riffleSort );
             pebbleCol = mix( pebbleCol, cobbleCol, cobbleShape * ( 0.42 + 0.44 * riffleSort ) );
             pebbleCol *= 1.0 - cobbleCrevice * ( 0.24 + 0.16 * riffleSort );
             pebbleCol = mix( pebbleCol, gravelCol, gravelDot * ( 0.26 + 0.46 * eddySort ) );
             pebbleCol = mix( pebbleCol, quartzCol, quartzFleck * ( 0.45 + 0.35 * eddySort ) );
             pebbleCol *= 0.86 + 0.28 * shaleFine;

             float bedDepth = clamp( 1.0 - vShore, 0.0, 1.0 ) * 1.45;
             vec3 bedBeer = exp( -vec3( 0.92, 0.48, 0.28 ) * bedDepth );
             vec3 bedTint = mix( vec3( 0.94, 0.86, 0.58 ), vec3( 0.46, 0.72, 0.58 ), smoothstep( 0.15, 0.85, bedDepth ) );
             pebbleCol *= bedBeer * bedTint * ( 0.78 + 0.52 * causticWeb ) * ( 0.45 + 0.55 * uFoamLight );
             outgoingLight = mix( outgoingLight, pebbleCol, clamp( pebbleMask * ( 0.42 + 0.24 * max( pebbleFade0 * 0.7, pebbleFade1 ) ), 0.0, 0.64 ) );
           }
           // Subtle autumn floating-leaf shoreline eddies along calm Beebe Lake margins
           if ( uAutumnLeafScatter > 0.005 && uIceBlend < 0.95 && vCreek < 0.35 ) {
             float leafEdgeMask = ( 1.0 - smoothstep( 0.08, 0.35, vCreek ) )
               * smoothstep( 0.54, 0.96, vShore )
               * ( 1.0 - smoothstep( 0.95, 1.0, vShore ) * 0.30 )
               * ( 1.0 - uIceBlend )
               * uAutumnLeafScatter
               * smoothstep( 75.0, 22.0, wCamDist );
             if ( leafEdgeMask > 0.005 ) {
               vec2 leafFoot = fwidth( vNormalMapUv );
               float leafFootMax = max( leafFoot.x, leafFoot.y );
               float leafTime = uTime * 0.032 * max( uFlowSpeed, 0.35 );
               vec2 eddySwirl = vec2(
                 sin( vNormalMapUv.y * 8.5 + leafTime * 2.4 ),
                 cos( vNormalMapUv.x * 7.8 - leafTime * 2.1 )
               ) * 0.014;
               float eddyPocket = smoothstep( 0.28, 0.76, iceNoise( vNormalMapUv * 6.5 + eddySwirl * 3.0 + 2.1 ) );

               // Layer 1: larger maple/oak floating leaves
               float lScale1 = 46.0;
               float lAA1 = 1.0 - smoothstep( 0.14, 0.42, leafFootMax * lScale1 );
               vec2 lUv1 = ( vNormalMapUv + eddySwirl + vec2( leafTime * 0.85, -leafTime * 0.62 ) ) * lScale1;
               vec2 lCell1 = floor( lUv1 );
               vec3 lh1 = rippleHash( lCell1 );
               float lAng1 = lh1.x * 6.2831853 + sin( uTime * 0.72 + lh1.y * 12.0 ) * 0.24;
               float lc1 = cos( lAng1 );
               float ls1 = sin( lAng1 );
               vec2 ld1 = fract( lUv1 ) - ( 0.26 + lh1.yz * 0.48 );
               vec2 lr1 = vec2( lc1 * ld1.x - ls1 * ld1.y, ls1 * ld1.x + lc1 * ld1.y ) * vec2( 1.0, 1.82 );
               float lDist1 = length( lr1 );
               float lRad1 = mix( 0.15, 0.25, lh1.z );
               float lSoft1 = max( leafFootMax * lScale1 * 0.65, 0.045 );
               float lPres1 = smoothstep( 0.56 - eddyPocket * 0.22, 0.74 - eddyPocket * 0.18, lh1.x );
               float lMask1 = ( 1.0 - smoothstep( lRad1 - lSoft1, lRad1 + lSoft1, lDist1 ) ) * lPres1 * lAA1;
               float lHalo1 = ( 1.0 - smoothstep( lRad1, lRad1 + 0.11 + lSoft1, lDist1 ) ) * lPres1 * lAA1;

               // Layer 2: smaller counter-drifting autumn leaf flecks
               float lScale2 = 74.0;
               float lAA2 = 1.0 - smoothstep( 0.14, 0.42, leafFootMax * lScale2 );
               vec2 lUv2 = ( mat2( 0.84, -0.54, 0.54, 0.84 ) * vNormalMapUv - eddySwirl * 0.8 + vec2( -leafTime * 0.58, leafTime * 0.74 ) ) * lScale2;
               vec2 lCell2 = floor( lUv2 );
               vec3 lh2 = rippleHash( lCell2 + 19.7 );
               float lAng2 = lh2.y * 6.2831853 + cos( uTime * 0.64 + lh2.x * 11.0 ) * 0.22;
               float lc2 = cos( lAng2 );
               float ls2 = sin( lAng2 );
               vec2 ld2 = fract( lUv2 ) - ( 0.26 + lh2.xz * 0.48 );
               vec2 lr2 = vec2( lc2 * ld2.x - ls2 * ld2.y, ls2 * ld2.x + lc2 * ld2.y ) * vec2( 1.0, 1.72 );
               float lDist2 = length( lr2 );
               float lRad2 = mix( 0.14, 0.23, lh2.x );
               float lSoft2 = max( leafFootMax * lScale2 * 0.65, 0.05 );
               float lPres2 = smoothstep( 0.60 - eddyPocket * 0.20, 0.78 - eddyPocket * 0.16, lh2.y );
               float lMask2 = ( 1.0 - smoothstep( lRad2 - lSoft2, lRad2 + lSoft2, lDist2 ) ) * lPres2 * lAA2;
               float lHalo2 = ( 1.0 - smoothstep( lRad2, lRad2 + 0.10 + lSoft2, lDist2 ) ) * lPres2 * lAA2;

               float leafCov = clamp( max( lMask1, lMask2 * 0.85 ) * leafEdgeMask, 0.0, 0.88 );
               float leafHalo = clamp( max( lHalo1, lHalo2 * 0.80 ) * leafEdgeMask, 0.0, 0.85 );
               if ( leafHalo > 0.005 ) {
                 float huePick = lMask1 >= lMask2 ? fract( lh1.z * 1.73 + lh1.y * 0.41 ) : fract( lh2.z * 1.61 + lh2.x * 0.53 );
                 vec3 cCrimson = vec3( 0.54, 0.11, 0.07 );
                 vec3 cAmber = vec3( 0.72, 0.26, 0.08 );
                 vec3 cOchre = vec3( 0.78, 0.50, 0.12 );
                 vec3 cRusset = vec3( 0.42, 0.20, 0.09 );
                 vec3 leafCol = huePick < 0.30
                   ? mix( cCrimson, cAmber, huePick / 0.30 )
                   : ( huePick < 0.65
                     ? mix( cAmber, cOchre, ( huePick - 0.30 ) / 0.35 )
                     : mix( cOchre, cRusset, ( huePick - 0.65 ) / 0.35 ) );
                 vec3 leafLit = leafCol * ( 0.24 + 0.76 * uFoamLight ) * mix( 0.78, 1.0, 1.0 - wFresnel * 0.35 );
                 outgoingLight *= 1.0 - leafHalo * 0.18;
                 outgoingLight = mix( outgoingLight, leafLit, leafCov * 0.86 );
               }
             }
           }
           // Rhythmic wave-set shoreline foam-wash lapping on Beebe Lake & campus creeks
           float lapPeriod = 6.5;
           float lapPhase = fract( uTime * uFlowSpeed / lapPeriod + iceNoise( vNormalMapUv * 1.7 ) * 0.35 );
           float runUp = smoothstep( 0.0, 0.35, lapPhase ) * ( 1.0 - smoothstep( 0.35, 1.0, lapPhase ) );
           float line = mix( 0.62, 0.97, runUp );
           float wash = smoothstep( line - 0.10, line, vShore ) * ( 1.0 - smoothstep( line, line + 0.04, vShore ) );
           vec2 lapFoot = fwidth( vNormalMapUv );
           float lapFootMax = max( lapFoot.x, lapFoot.y );
           float lapAA = 1.0 - smoothstep( 0.025, 0.12, lapFootMax );
           float washLace = smoothstep( 0.35, 0.80, iceNoise( vNormalMapUv * 18.0 + vec2( uTime * 0.12, 0.0 ) ) ) * lapAA;
           float washFoam = wash * ( 0.22 + 0.78 * washLace ) * ( 0.32 + 0.68 * lapAA );
           float edgeCrest = smoothstep( 0.84, 1.0, vShore ) * ( 0.35 + 0.65 * runUp );
           float rainFoamBoost = 1.0 + uRainRipples * 0.25;
           float shoreFoam = clamp( ( washFoam * 0.74 + edgeCrest * 0.42 ) * rainFoamBoost, 0.0, 1.0 );
           outgoingLight *= 1.0 - 0.10 * smoothstep( 0.85, 1.0, vShore ) * ( 1.0 - runUp ) * ( 1.0 - iceShelf );
           float thinIceFringe = 0.0;
           if ( uIceBlend > 0.01 ) {
             // Keep deeper center channels dark cold slate-blue while margins freeze
             outgoingLight = mix( outgoingLight, outgoingLight * vec3( 0.56, 0.68, 0.82 ) + vec3( 0.010, 0.024, 0.046 ), deepMask * uIceBlend * 0.52 );
             // Translucent pale-turquoise thin-ice transition fringe bridging open center channel to frosted shore shelf
             float fringeNoise = iceNoise( vNormalMapUv * 5.6 + 2.3 ) * 0.60 + iceNoise( vNormalMapUv * 13.4 - 4.1 ) * 0.40;
             thinIceFringe = smoothstep( 0.26, 0.52, vShore + ( fringeNoise - 0.5 ) * 0.14 )
               * ( 1.0 - iceShelf * 0.65 ) * uIceBlend;
             if ( thinIceFringe > 0.005 ) {
               vec3 turquoiseIce = mix( vec3( 0.34, 0.64, 0.74 ), vec3( 0.58, 0.84, 0.90 ), fringeNoise );
               float thinGlint = pow( wNdotH, 72.0 ) * ( 0.35 + 0.65 * wFresnel );
               outgoingLight = mix( outgoingLight, outgoingLight * 0.42 + turquoiseIce * 0.68, thinIceFringe * 0.62 );
               outgoingLight += vec3( 0.78, 0.94, 0.98 ) * thinGlint * thinIceFringe * 0.26;
             }
             shoreFoam *= ( 1.0 - iceShelf * 0.88 );
           }
           vec3 foamCol = mix( vec3( 0.86, 0.93, 0.98 ), uSkySheen * 1.15 + vec3( 0.35 ), 0.38 ) * uFoamLight;
           outgoingLight = mix( outgoingLight, foamCol, shoreFoam * 0.72 );
           #ifdef USE_NORMALMAP_TANGENTSPACE
             if ( inflowCrest > 0.005 && iceShelf < 0.99 ) {
               float infDistFade = smoothstep( 95.0, 24.0, wCamDist );
               float infIceGate = 1.0 - iceShelf;
               if ( infDistFade > 0.005 ) {
                 float infCrestGlint = pow( wNdotH, mix( 116.0, 72.0, uRainRipples ) ) * inflowCrest * ( 0.42 + 0.58 * wFresnel );
                 outgoingLight += mix( uGlintColor, foamCol, 0.28 ) * uGlintStrength * infCrestGlint * infIceGate * infDistFade * wHorizonGate * 0.88;
                 float infShoreBand = smoothstep( 0.45, 0.72, vShore ) * ( 1.0 - smoothstep( 0.92, 0.99, vShore ) * 0.28 );
                 if ( infShoreBand > 0.005 ) {
                   float infFilNoise = 1.0 - abs( iceNoise( vNormalMapUv * 16.5 + vec2( uTime * 0.18, -uTime * 0.14 ) * max( uFlowSpeed, 0.35 ) ) * 2.0 - 1.0 );
                   float infFilFine = 1.0 - abs( iceNoise( vNormalMapUv * 31.0 - vec2( uTime * 0.24, uTime * 0.19 ) * max( uFlowSpeed, 0.35 ) ) * 2.0 - 1.0 );
                   float infLace = smoothstep( 0.58, 0.92, infFilNoise ) * 0.65 + smoothstep( 0.64, 0.95, infFilFine ) * 0.45;
                   float infFoam = clamp( inflowCrest * infLace * infShoreBand * infIceGate * infDistFade * ( 0.30 + 0.70 * lapAA ), 0.0, 0.82 );
                   outgoingLight = mix( outgoingLight, foamCol, infFoam * 0.76 );
                 }
               }
             }
           #endif
           // Animated shallow creek foam-ribbons drifting downstream along eddy banks and below rapids/plunge pools
           if ( vCreek > 0.05 && iceShelf < 0.99 ) {
             vec2 foamFoot = fwidth( vNormalMapUv );
             float foamFootMax = max( foamFoot.x, foamFoot.y );
             float ribbonAA = 1.0 - smoothstep( 0.035, 0.14, foamFootMax );
             float cFlow = uFlowSpeed * ( 0.75 + 0.65 * vRapid );
             vec2 fUv1 = vec2( vNormalMapUv.x * 5.2, vNormalMapUv.y * 1.45 - uTime * 0.48 * cFlow );
             vec2 fWarp = vec2(
               iceNoise( vec2( vNormalMapUv.x * 3.4 + 2.1, vNormalMapUv.y * 1.15 - uTime * 0.32 * cFlow ) ) - 0.5,
               iceNoise( vec2( vNormalMapUv.x * 4.8 - 5.3, vNormalMapUv.y * 1.85 - uTime * 0.56 * cFlow ) ) - 0.5
             );
             float fil1 = 1.0 - abs( iceNoise( fUv1 + fWarp * 1.15 ) * 2.0 - 1.0 );
             float fil2 = 1.0 - abs( iceNoise( vec2( vNormalMapUv.x * 11.4 + 3.7, vNormalMapUv.y * 3.1 - uTime * 0.78 * cFlow ) + fWarp * 0.85 ) * 2.0 - 1.0 );
             float lace = smoothstep( 0.62, 0.93, fil1 ) * 0.64 + smoothstep( 0.68, 0.95, fil2 ) * 0.46;
             float eddyBank = smoothstep( 0.18, 0.62, vShore ) * ( 1.0 - smoothstep( 0.86, 1.0, vShore ) * 0.35 );
             float plungeTrail = smoothstep( 0.04, 0.48, vRapid );
             float ribbonZone = clamp( eddyBank * 0.72 + plungeTrail * 0.85 + 0.14, 0.0, 1.0 );
             float creekFoamRibbon = clamp( lace * ribbonZone * vCreek * ( 1.0 - iceShelf ) * ( 0.35 + 0.65 * ribbonAA ), 0.0, 0.88 );
             outgoingLight = mix( outgoingLight, foamCol, creekFoamRibbon * 0.78 );
           }
           if ( vRapid > 0.01 ) {
             float rFlow = uFlowSpeed * ( 0.85 + 0.45 * vRapid );
             vec2 rStreakUv = vec2( vNormalMapUv.x * 7.5, vNormalMapUv.y * 2.8 - uTime * 0.95 * rFlow );
             float rStreakA = iceNoise( rStreakUv );
             float rStreakB = iceNoise( vec2( vNormalMapUv.x * 15.0 + 3.1, vNormalMapUv.y * 5.2 - uTime * 1.55 * rFlow ) );
             float rBoil = sin( vNormalMapUv.y * 22.0 - uTime * 4.8 * rFlow + rStreakA * 3.6 ) * 0.5 + 0.5;
             float rapidAer = clamp( vRapid * ( 0.48 + 0.52 * rStreakA ) * ( 1.0 - iceShelf * 0.75 ), 0.0, 1.0 );
             vec3 turquoiseTint = vec3( 0.24, 0.82, 0.84 ) * uFoamLight;
             outgoingLight = mix( outgoingLight, mix( outgoingLight * 0.62 + turquoiseTint * 0.58, foamCol, smoothstep( 0.34, 0.86, vRapid ) ), rapidAer * 0.64 );
             float whiteStreak = smoothstep( 0.34, 0.80, rStreakA * 0.52 + rStreakB * 0.33 + rBoil * 0.25 ) * smoothstep( 0.05, 0.62, vRapid ) * ( 1.0 - iceShelf * 0.82 );
             outgoingLight = mix( outgoingLight, foamCol, clamp( whiteStreak * 0.88, 0.0, 0.94 ) );
             float rapidSparkle = pow( wNdotH, 128.0 ) * ( 0.35 + 1.25 * whiteStreak ) * vRapid * uGlintStrength;
             outgoingLight += mix( uGlintColor, foamCol, 0.45 ) * rapidSparkle * 0.85;
           }
           if ( iceShelf > 0.005 ) {
             vec2 iceFoot = fwidth( vNormalMapUv );
             float iceFootMax = max( iceFoot.x, iceFoot.y );
             float crackFade1 = 1.0 - smoothstep( 0.018, 0.065, iceFootMax );
             float crackFade2 = 1.0 - smoothstep( 0.008, 0.032, iceFootMax );
             // Multi-octave ridged pressure-crack veins across fractured crystalline ice plates
             float ridgeA = abs( iceNoise( vNormalMapUv * 12.0 + 0.7 ) - 0.5 );
             float ridgeB = abs( iceNoise( mat2( 0.80, -0.60, 0.60, 0.80 ) * vNormalMapUv * 25.0 + 5.4 ) - 0.5 );
             float crackPrimary = ( 1.0 - smoothstep( 0.012, 0.055, ridgeA ) ) * crackFade1;
             float crackFine = ( 1.0 - smoothstep( 0.010, 0.048, ridgeB ) ) * crackFade2;
             float iceCrack = clamp( crackPrimary * 0.78 + crackFine * 0.48, 0.0, 1.0 );
             float icePlateFacet = iceNoise( vNormalMapUv * 6.4 + 3.1 );
             float iceGrain = iceNoise( vNormalMapUv * 18.0 + 1.9 );
             vec3 iceCol = mix( vec3( 0.68, 0.81, 0.91 ), vec3( 0.85, 0.92, 0.97 ), 0.45 + 0.35 * iceGrain + 0.20 * icePlateFacet );
             iceCol = mix( iceCol, vec3( 0.28, 0.48, 0.62 ), iceCrack * 0.58 );
             float crackRim = smoothstep( 0.045, 0.095, ridgeA ) * ( 1.0 - smoothstep( 0.095, 0.16, ridgeA ) ) * crackFade1;
             iceCol = mix( iceCol, vec3( 0.93, 0.97, 1.0 ), crackRim * 0.45 );
             float snowRim = smoothstep( 0.78, 0.98, vShore ) * iceShelf;
             iceCol = mix( iceCol, vec3( 0.90, 0.94, 0.98 ), snowRim * 0.58 );
             float shelfMargin = iceShelf * ( 1.0 - smoothstep( 0.78, 0.98, vShore ) * 0.45 );
             float crystalCell = rippleHash( floor( vNormalMapUv * 64.0 ) ).x;
             float crystalSparkle = smoothstep( 0.86, 0.98, crystalCell ) * crackFade2 * pow( wNdotH, 96.0 );
             float iceGlint = pow( wNdotH, 48.0 ) * ( 0.35 + 0.65 * smoothstep( 0.45, 0.88, iceGrain ) ) * iceShelf;
             outgoingLight = mix( outgoingLight, iceCol, iceShelf * 0.88 );
             outgoingLight += mix( vec3( 0.86, 0.93, 1.0 ), uGlintColor, 0.35 ) * iceGlint * 0.40;
             outgoingLight += mix( vec3( 0.90, 0.97, 1.0 ), uGlintColor, 0.25 ) * crystalSparkle * shelfMargin * 0.85;
           }
           float bankFeather = smoothstep( 0.84, 1.0, vShore ) * ( 1.0 - wFresnel * 0.65 ) * ( 1.0 - iceShelf );
           diffuseColor.a = mix( mix( 0.95, 0.98, vRapid ), 0.42, bankFeather );
         #else
           // 3-zone Finger Lakes bathymetric ramp: warm eastern sandbar/silt shoal -> emerald littoral -> sapphire mid-basin -> deep glacial indigo
           float lakeDist = length( vWorldPos.xz - cameraPosition.xz );
           float lakeFade = smoothstep( uHorizonFadeStart, uHorizonFadeEnd, lakeDist );
           float shelfJitter = ( iceNoise( vWorldPos.xz * 0.0065 + 2.7 ) - 0.5 ) * 36.0;
           float bathyX = vWorldPos.x + shelfJitter;
           float littoralMask = smoothstep( -1065.0, -955.0, bathyX );
           float deepBasinMask = 1.0 - smoothstep( -1440.0, -1310.0, bathyX );
           float midBasinMask = clamp( 1.0 - littoralMask - deepBasinMask, 0.0, 1.0 );
           float sandbarMask = 0.0;
           float siltTex = 0.5;
           if ( vWorldPos.x > -1060.0 && lakeFade < 0.99 && uIceBlend < 0.99 ) {
             float siltCoarse = iceNoise( vWorldPos.xz * vec2( 0.011, 0.0085 ) + vec2( 4.1, -2.6 ) );
             float siltFine = iceNoise( vWorldPos.xz * vec2( 0.029, 0.022 ) - vec2( 6.3, 1.9 ) );
             siltTex = siltCoarse * 0.64 + siltFine * 0.36;
             float siltPlume = ( siltTex - 0.5 ) * 38.0;
             sandbarMask = smoothstep( -1035.0, -952.0, bathyX + siltPlume ) * ( 1.0 - uIceBlend ) * ( 1.0 - lakeFade );
           }
           float cayViewDepth = ( deepBasinMask * 1.15 + midBasinMask * 0.55 ) * ( 1.0 - wFresnel * 0.65 );
           vec3 cayBeer = exp( -vec3( 0.85, 0.36, 0.14 ) * cayViewDepth );
           outgoingLight *= mix( vec3( 1.0 ), cayBeer, 0.62 );
           vec3 deepIndigoTint = vec3( 0.54, 0.68, 0.96 );
           vec3 midSapphireTint = vec3( 0.68, 0.92, 1.04 );
           vec3 littoralEmeraldTint = vec3( 0.94, 1.08, 0.90 );
           vec3 sandbarOchreTint = mix( vec3( 1.12, 1.02, 0.72 ), vec3( 1.24, 1.06, 0.64 ), siltTex );
           vec3 littoralWarmTint = mix( littoralEmeraldTint, sandbarOchreTint, sandbarMask * ( 1.0 - wFresnel * 0.65 ) * 0.78 );
           vec3 cayugaDepthTint = deepIndigoTint * deepBasinMask + midSapphireTint * midBasinMask + littoralWarmTint * littoralMask;
           outgoingLight *= cayugaDepthTint;
           outgoingLight += vec3( 0.005, 0.015, 0.036 ) * deepBasinMask * ( 1.0 - wFresnel * 0.5 );
           outgoingLight += vec3( 0.010, 0.038, 0.048 ) * midBasinMask * ( 1.0 - wFresnel * 0.6 );
           outgoingLight += vec3( 0.034, 0.056, 0.036 ) * littoralMask * ( 1.0 - wFresnel * 0.72 );
           if ( sandbarMask > 0.005 ) {
             float caySandSun = 0.32 + 0.68 * smoothstep( -0.02, 0.32, safeSunDir.y );
             vec3 caySandGlow = mix( vec3( 0.068, 0.050, 0.020 ), vec3( 0.105, 0.076, 0.030 ), siltTex )
               * caySandSun * ( 0.45 + 0.55 * uFoamLight );
             outgoingLight += caySandGlow * sandbarMask * ( 1.0 - wFresnel * 0.72 );
           }
           float cayWindLane = iceNoise( vWorldPos.xz * vec2( 0.014, 0.0048 ) + vec2( uTime * 0.008, 0.0 ) ) * 0.65
             + iceNoise( vWorldPos.xz * vec2( 0.041, 0.016 ) + 5.3 ) * 0.35;
           float laneSlick = smoothstep( 0.32, 0.72, cayWindLane );
           outgoingLight += mix( uSkySheen, uHorizonColor, 0.5 ) * ( laneSlick - 0.45 ) * 0.11 * ( 0.35 + 0.65 * wFresnel );
           // Eastern Cayuga Lake shoreline lapping foam band (suppressed on frozen winter margins & distant horizon)
           if ( vWorldPos.x > -1015.0 && lakeFade < 0.99 ) {
             float cShore = smoothstep( -1000.0, -948.0, vWorldPos.x + ( iceNoise( vWorldPos.xz * 0.03 ) - 0.5 ) * 14.0 );
             if ( cShore > 0.005 ) {
               float cLapRate = max( uFlowSpeed / 0.42, 0.25 );
               float cLapPhase = fract( uTime * cLapRate / 8.0 + iceNoise( vWorldPos.xz * 0.015 ) * 0.35 );
               float cRunUp = smoothstep( 0.0, 0.35, cLapPhase ) * ( 1.0 - smoothstep( 0.35, 1.0, cLapPhase ) );
               float cLine = mix( 0.48, 0.95, cRunUp );
               float cWash = smoothstep( cLine - 0.065, cLine, cShore ) * ( 1.0 - smoothstep( cLine, cLine + 0.03, cShore ) );
               vec2 cFoot = fwidth( vWorldPos.xz );
               float cFootMax = max( cFoot.x, cFoot.y );
               float cLaceAA = 1.0 - smoothstep( 0.35, 1.8, cFootMax );
               float cLace = smoothstep( 0.32, 0.78, iceNoise( vWorldPos.xz * 0.42 + vec2( uTime * 0.14, 0.0 ) ) ) * cLaceAA;
               float cEdge = smoothstep( 0.86, 1.0, cShore ) * ( 0.30 + 0.70 * cRunUp );
               float cRainBoost = 1.0 + uRainRipples * 0.25;
               float cFoam = clamp( ( cWash * ( 0.25 + 0.75 * cLace ) * ( 0.35 + 0.65 * cLaceAA ) * 0.78 + cEdge * 0.38 ) * cRainBoost, 0.0, 1.0 );
               cFoam *= ( 1.0 - uIceBlend * 0.85 ) * ( 1.0 - lakeFade );
               vec3 cFoamCol = mix( vec3( 0.86, 0.93, 0.98 ), uSkySheen * 1.15 + vec3( 0.35 ), 0.38 ) * uFoamLight;
               outgoingLight *= 1.0 - 0.08 * smoothstep( 0.84, 1.0, cShore ) * ( 1.0 - cRunUp ) * ( 1.0 - uIceBlend * 0.85 ) * ( 1.0 - lakeFade );
               outgoingLight = mix( outgoingLight, cFoamCol, cFoam * 0.70 );
             }
           }
           if ( uIceBlend > 0.01 && vWorldPos.x > -995.0 ) {
             float cIceNoise = iceNoise( vWorldPos.xz * 0.028 ) * 0.6 + iceNoise( vWorldPos.xz * 0.085 + 3.1 ) * 0.4;
             float cShoreIce = smoothstep( -990.0, -942.0, vWorldPos.x + ( cIceNoise - 0.5 ) * 16.0 ) * uIceBlend;
             vec3 cIceCol = mix( vec3( 0.74, 0.84, 0.93 ), vec3( 0.86, 0.92, 0.97 ), cIceNoise );
             outgoingLight = mix( outgoingLight, cIceCol, cShoreIce * 0.68 );
           }
           outgoingLight = mix( outgoingLight, uHorizonColor, lakeFade );
         #endif
         #include <opaque_fragment>`
      );
    };
  }

  getHeight(x, z) {
    const u = (x - this.xMin) / (this.xMax - this.xMin);
    // Note: rows go from lat_min (zMax) to lat_max (zMin)
    const v = (this.zMax - z) / (this.zMax - this.zMin);
    const cu = Math.max(0, Math.min(1, u)) * (this.cols - 1);
    const cv = Math.max(0, Math.min(1, v)) * (this.rows - 1);

    const c0 = Math.floor(cu);
    const r0 = Math.floor(cv);
    const c1 = Math.min(this.cols - 1, c0 + 1);
    const r1 = Math.min(this.rows - 1, r0 + 1);
    const fc = cu - c0;
    const fr = cv - r0;

    const h00 = this.heights[r0 * this.cols + c0];
    const h10 = this.heights[r0 * this.cols + c1];
    const h01 = this.heights[r1 * this.cols + c0];
    const h11 = this.heights[r1 * this.cols + c1];

    const h0 = h00 + (h10 - h00) * fc;
    const h1 = h01 + (h11 - h01) * fc;
    return h0 + (h1 - h0) * fr;
  }

  // Grid cell + fractional position in the terrain mesh vertex layout (row j runs north -> south)
  _meshCell(x, z) {
    const u = Math.max(0, Math.min(this.cols - 1, (x - this.xMin) / this.cellX));
    const v = Math.max(0, Math.min(this.rows - 1, (z - this.zMin) / this.cellZ));
    const c = Math.min(this.cols - 2, Math.floor(u));
    const j = Math.min(this.rows - 2, Math.floor(v));
    return { i: j * this.cols + c, fx: u - c, fz: v - j };
  }

  // Height of the rendered terrain triangle at (x, z), including carved lakebeds & creek channels
  getMeshHeight(x, z) {
    const { i, fx, fz } = this._meshCell(x, z);
    const b = this._meshY(i + this.cols);
    const d = this._meshY(i + 1);
    if (fx + fz <= 1) {
      const a = this._meshY(i);
      return a + (d - a) * fx + (b - a) * fz;
    }
    const c = this._meshY(i + this.cols + 1);
    return c + (b - c) * (1 - fx) + (d - c) * (1 - fz);
  }

  // Metres to the nearest lake, pond or creek (0 inside water), bilinear over the proximity field
  getWaterDistance(x, z) {
    const { i, fx, fz } = this._meshCell(x, z);
    const d = this.waterDist;
    const n = d[i] + (d[i + 1] - d[i]) * fx;
    const s = d[i + this.cols] + (d[i + this.cols + 1] - d[i + this.cols]) * fx;
    return n + (s - n) * fz;
  }

  // Terrain gradient magnitude (rise over run) from central differences
  getSlope(x, z, step = 2) {
    const hx = this.getHeight(x + step, z) - this.getHeight(x - step, z);
    const hz = this.getHeight(x, z + step) - this.getHeight(x, z - step);
    return Math.hypot(hx, hz) / (2 * step);
  }

  // Live wind uniforms shared with the quad grass, reeds, mist & tree canopies, driven every frame by update()
  getWindUniforms() {
    return {
      uTime: this._grassUniforms.uTime,
      uWindStrength: this._grassUniforms.uWindStrength,
      uWindDir: this._grassUniforms.uWindDir,
      uWindGust: this._grassUniforms.uWindGust,
    };
  }

  // Live rain & wetness uniforms shared with terrain, bluestone margins & gorge stone
  getRainUniforms() {
    return {
      uRainWet: this._terrainUniforms.uRainWet,
      uRainActive: this._terrainUniforms.uRainActive,
      uSkySheen: this._terrainUniforms.uSkySheen,
      uWetSheenStrength: this._terrainUniforms.uWetSheenStrength,
    };
  }

  // Patch an instanced tree-crown material to sway in lockstep with the live 2D campus wind field
  // and render warm backlit leaf subsurface-scattering (SSS) translucency toward the sun
  patchTreeCanopyWind(mat) {
    if (!mat) return mat;
    mat.customProgramCacheKey = () => 'cornell-tree-canopy-wind-sss-v4';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this._grassUniforms.uTime;
      shader.uniforms.uWindStrength = this._grassUniforms.uWindStrength;
      shader.uniforms.uWindDir = this._grassUniforms.uWindDir;
      shader.uniforms.uWindGust = this._grassUniforms.uWindGust;
      shader.uniforms.uSunDir = this._terrainUniforms.uSunDir;
      shader.uniforms.uSnowBlend = this._terrainUniforms.uSnowBlend;
      shader.uniforms.uGlintColor = this._waterUniforms.uGlintColor;
      shader.uniforms.uCanopySssStrength = this._terrainUniforms.uCanopySssStrength;
      shader.uniforms.uAutumnLeafScatter = this._terrainUniforms.uAutumnLeafScatter;

      shader.vertexShader =
        `uniform float uTime;
         uniform float uWindStrength;
         uniform vec2 uWindDir;
         uniform float uWindGust;
         varying vec3 vCanopyWorldPos;
         varying vec3 vCanopyWorldNormal;
         varying float vCanopyThinness;
         varying float vCanopyTreeHash;
         varying float vCanopyLocalHeight;
` + shader.vertexShader;

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float cHeight = clamp(position.y * 0.45 + 0.55, 0.0, 1.0);
         float cRadial = clamp(length(position.xz) * 0.95, 0.0, 1.0);
         vCanopyThinness = clamp(0.32 + 0.42 * cHeight + 0.36 * cRadial, 0.15, 1.0);
         vCanopyLocalHeight = cHeight;
         #ifdef USE_INSTANCING
           vec2 cRootXZ = instanceMatrix[3].xz;
           vec3 cHashQ = fract(vec3(cRootXZ.xyx) * 0.1031);
           cHashQ += dot(cHashQ, cHashQ.yzx + 33.33);
           vCanopyTreeHash = fract((cHashQ.x + cHashQ.y) * cHashQ.z);
           float cTravel = dot(cRootXZ, uWindDir) * 0.055 - uTime * 1.35;
           float cGust = (0.45 + 0.55 * uWindGust) * (0.55 + 0.45 * sin(cTravel) + 0.22 * sin(cTravel * 1.9 + 1.1));
           vec2 cCross = vec2(-uWindDir.y, uWindDir.x);
           float cFlutter = sin(uTime * 4.4 + dot(position.xyz, vec3(3.1, 4.7, 2.9)) + dot(cRootXZ, vec2(0.7, 0.9))) * 0.045;
           float cSway = sin(cTravel * 0.7 + 0.8) * 0.055;
           vec3 cWorldDisp = vec3(
             uWindDir.x * (0.14 * cGust + cFlutter) + cCross.x * cSway,
             sin(uTime * 3.6 + dot(position.xz, vec2(3.7, 2.3))) * 0.025,
             uWindDir.y * (0.14 * cGust + cFlutter) + cCross.y * cSway
           ) * uWindStrength * cHeight;

           mat3 cBasis = mat3(instanceMatrix);
           vec3 cCol0 = cBasis[0];
           vec3 cCol1 = cBasis[1];
           vec3 cCol2 = cBasis[2];
           transformed += vec3(
             dot(cWorldDisp, cCol0) / max(dot(cCol0, cCol0), 0.0001),
             dot(cWorldDisp, cCol1) / max(dot(cCol1, cCol1), 0.0001),
             dot(cWorldDisp, cCol2) / max(dot(cCol2, cCol2), 0.0001)
           );
           vCanopyWorldPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
           vCanopyWorldNormal = normalize(mat3(modelMatrix) * cBasis * objectNormal);
         #else
           vCanopyTreeHash = 0.5;
           vCanopyWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
           vCanopyWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
         #endif`
      );

      shader.fragmentShader =
        `uniform vec3 uSunDir;
         uniform float uSnowBlend;
         uniform vec3 uGlintColor;
         uniform float uCanopySssStrength;
         uniform float uAutumnLeafScatter;
         varying vec3 vCanopyWorldPos;
         varying vec3 vCanopyWorldNormal;
         varying float vCanopyThinness;
         varying float vCanopyTreeHash;
         varying float vCanopyLocalHeight;
` + shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         if (uAutumnLeafScatter > 0.005 && uSnowBlend < 0.85) {
           float canopyLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
           float isConifer = (1.0 - smoothstep(0.105, 0.165, canopyLuma))
             * smoothstep(0.005, 0.035, diffuseColor.g - diffuseColor.r * 1.05);
           float deciduousGate = (1.0 - isConifer)
             * smoothstep(0.005, 0.18, uAutumnLeafScatter)
             * (1.0 - smoothstep(0.55, 0.85, uSnowBlend));
           if (deciduousGate > 0.005) {
             float subHash = fract(vCanopyTreeHash * 7.319 + 0.17);
             vec3 autumnArchetype = vCanopyTreeHash < 0.34
               ? mix(${glslColor('#b8261a')}, ${glslColor('#d9481e')}, subHash)
               : (vCanopyTreeHash < 0.68
                 ? mix(${glslColor('#8f3e1b')}, ${glslColor('#a85224')}, subHash)
                 : mix(${glslColor('#d89b24')}, ${glslColor('#e6b83a')}, subHash));
             float crownElev = clamp(normalize(vCanopyWorldNormal).y * 0.55 + 0.45, 0.0, 1.0);
             float crownTopWeight = clamp(crownElev * 0.65 + vCanopyLocalHeight * 0.35, 0.0, 1.0);
             autumnArchetype *= mix(vec3(0.76, 0.72, 0.70), vec3(1.12, 1.05, 0.94), crownTopWeight);
             float autumnMix = clamp(deciduousGate * mix(0.62, 0.84, fract(vCanopyTreeHash * 13.7)), 0.0, 0.86);
             diffuseColor.rgb = mix(diffuseColor.rgb, autumnArchetype, autumnMix);
           }
         }`
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `if (uCanopySssStrength > 0.005) {
           vec3 sssSunDir = normalize(uSunDir);
           float sssSunGate = smoothstep(0.02, 0.22, sssSunDir.y);
           if (sssSunGate > 0.005) {
             vec3 viewDirW = normalize(cameraPosition - vCanopyWorldPos);
             vec3 worldN = normalize(vCanopyWorldNormal);
             float backDot = pow(clamp(dot(-viewDirW, sssSunDir), 0.0, 1.0), 3.5);
             float rimWrap = pow(1.0 - max(dot(worldN, viewDirW), 0.0), 2.2);
             vec3 sssTint = mix(vec3(1.20, 0.92, 0.38), uGlintColor, 0.42);
             outgoingLight += diffuseColor.rgb * sssTint
               * (backDot * 0.85 + backDot * rimWrap * 0.65)
               * vCanopyThinness * (1.0 - uSnowBlend * 0.85)
               * sssSunGate * uCanopySssStrength;
           }
         }
         #include <opaque_fragment>`
      );
    };
    mat.needsUpdate = true;
    return mat;
  }

  _inBounds(x, z, pad = 0) {
    return x >= this.xMin + pad && x <= this.xMax - pad && z >= this.zMin + pad && z <= this.zMax - pad;
  }

  // Rendered terrain height at a grid node (lakebeds & creek channels carved at most 3 m under the DEM)
  _meshY(idx) {
    const c = idx % this.cols;
    const j = (idx - c) / this.cols;
    const h = this.heights[(this.rows - 1 - j) * this.cols + c];
    return Math.max(h - 3, Math.min(h, this.carveY[idx]));
  }

  // Grid nodes use the terrain mesh vertex layout: row j runs north (zMin) -> south, col c west -> east
  _forNodesInBox(x0, x1, z0, z1, fn) {
    const c0 = Math.max(0, Math.floor((x0 - this.xMin) / this.cellX));
    const c1 = Math.min(this.cols - 1, Math.ceil((x1 - this.xMin) / this.cellX));
    const j0 = Math.max(0, Math.floor((z0 - this.zMin) / this.cellZ));
    const j1 = Math.min(this.rows - 1, Math.ceil((z1 - this.zMin) / this.cellZ));
    for (let j = j0; j <= j1; j++) {
      const z = this.zMin + j * this.cellZ;
      for (let c = c0; c <= c1; c++) fn(j * this.cols + c, this.xMin + c * this.cellX, z);
    }
  }

  _prepareWaters(watersData) {
    const nodeCount = this.rows * this.cols;
    // Water level each terrain vertex must sit beneath (channel/lakebed carve) and a water-proximity field for bank shading
    this.carveY = new Float32Array(nodeCount).fill(Infinity);
    this.waterDist = new Float32Array(nodeCount).fill(1e6);

    const lines = watersData.filter((w) => w.p && w.p.length >= 2 && !(w.poly && w.p.length >= 3));
    const polys = watersData
      .filter((w) => w.poly && w.p && w.p.length >= 3)
      .map((w) => ({ outer: w.p, holes: [] }));
    polys.push({ outer: BEEBE_LAKE.outer, holes: BEEBE_LAKE.holes, name: 'Beebe Lake' });

    // 1) Creek profiles from the CUGIR 2 m LiDAR DEM: channel-floor level, forced to never flow uphill
    this.streams = [];
    for (const line of chainStreams(lines)) {
      const halfW = STREAM_HALF_WIDTH[line.n] ?? DEFAULT_STREAM_HALF_WIDTH;
      let run = [];
      const flush = () => {
        if (run.length >= 2) this.streams.push(this._streamProfile(run, halfW, line.n));
        run = [];
      };
      for (const p of line.p) {
        if (this._inBounds(p[0], p[1], 2)) run.push(p);
        else flush();
      }
      flush();
    }

    // 2) Classify OSM water areas: flat lakes/ponds vs sloped riverbank channels (Fall Creek riverbank polygon)
    this.lakes = [];
    this.riverbanks = [];
    for (const poly of polys) {
      const xs = poly.outer.map((p) => p[0]);
      const zs = poly.outer.map((p) => p[1]);
      const box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      const nodes = [];
      this._forNodesInBox(box[0], box[1], box[2], box[3], (idx, x, z) => {
        if (this._inBounds(x, z, 0.5) && pointInPolygon(x, z, poly)) nodes.push({ idx, x, z, h: this.getHeight(x, z) });
      });
      const rimH = poly.outer.filter((p) => this._inBounds(p[0], p[1])).map((p) => this.getHeight(p[0], p[1]));
      const samples = nodes.length ? nodes.map((n) => n.h) : rimH;
      if (!samples.length) continue;
      const sorted = samples.slice().sort((a, b) => a - b);
      const q = (f) => sorted[Math.min(sorted.length - 1, Math.floor(f * (sorted.length - 1)))];
      const entry = { ...poly, box, nodes, area: ringArea(poly.outer) };
      if (q(0.9) - q(0.1) > 2.5) {
        this.riverbanks.push(entry);
      } else {
        entry.level = q(0.5) + WATER_SURFACE_LIFT * 0.8;
        this.lakes.push(entry);
      }
    }

    // Small ponds touching a larger lake (Beebe's dam pools) share its surface so their shorelines meet flush
    this.lakes.sort((a, b) => b.area - a.area);
    for (let i = 1; i < this.lakes.length; i++) {
      const small = this.lakes[i];
      for (let k = 0; k < i; k++) {
        const big = this.lakes[k];
        const touching = small.outer.some(
          (p) => pointInPolygon(p[0], p[1], big) || distToRing(p[0], p[1], big.outer) < 6
        );
        if (touching) {
          small.level = big.level;
          break;
        }
      }
    }

    // Riverbank water follows the creek that runs through it (sloped surface stepping down every cascade)
    for (const rb of this.riverbanks) {
      const feeders = this.streams.filter((s) => {
        let inside = 0;
        for (const p of s.pts) if (pointInPolygon(p[0], p[1], rb)) inside++;
        return inside > s.pts.length * 0.3;
      });
      const cand = (feeders.length ? feeders : this.streams).flatMap((s) => s.pts.map((p, i) => [p[0], p[1], s.lvl[i]]));
      for (const n of rb.nodes) {
        let best = Infinity;
        let lvl = n.h + WATER_SURFACE_LIFT;
        for (const c of cand) {
          const d = (c[0] - n.x) ** 2 + (c[1] - n.z) ** 2;
          if (d < best) {
            best = d;
            lvl = c[2];
          }
        }
        n.level = best < 45 * 45 ? lvl : n.h + WATER_SURFACE_LIFT;
      }
    }

    // 3) Carve masks + proximity seeds
    this.wetLevel = new Map();
    this.wetCreek = new Set();
    const markWater = (idx, level, isCreek = false) => {
      if (this.wetLevel.has(idx)) return;
      this.wetLevel.set(idx, level);
      if (isCreek) this.wetCreek.add(idx);
      this.waterDist[idx] = 0;
      this.carveY[idx] = Math.min(this.carveY[idx], level - 0.55);
    };
    // Nodes standing well above the water inside a mapped polygon are dry bank/ledges: never carve or flood them
    const BANK_CLEARANCE = 1.2;
    for (const lake of this.lakes) for (const n of lake.nodes) if (n.h <= lake.level + BANK_CLEARANCE) markWater(n.idx, lake.level, false);
    for (const rb of this.riverbanks) for (const n of rb.nodes) if (n.h <= n.level + BANK_CLEARANCE) markWater(n.idx, n.level, true);
    for (const s of this.streams) {
      const r = s.halfW;
      s.pts.forEach((p, i) => {
        this._forNodesInBox(p[0] - r, p[0] + r, p[1] - r, p[1] + r, (idx, x, z) => {
          const d = Math.hypot(x - p[0], z - p[1]);
          if (d <= r) this.waterDist[idx] = 0;
          if (d <= r * 0.6 + 1) this.carveY[idx] = Math.min(this.carveY[idx], s.lvl[i] - 0.55);
        });
      });
    }

    // Two-pass chamfer distance transform (metres) from every water node
    const cols = this.cols, rows = this.rows, dist = this.waterDist;
    const dx = this.cellX, dz = this.cellZ, dd = Math.hypot(dx, dz);
    for (let j = 0; j < rows; j++) {
      for (let c = 0; c < cols; c++) {
        const i = j * cols + c;
        let v = dist[i];
        if (c > 0) v = Math.min(v, dist[i - 1] + dx);
        if (j > 0) {
          v = Math.min(v, dist[i - cols] + dz);
          if (c > 0) v = Math.min(v, dist[i - cols - 1] + dd);
          if (c < cols - 1) v = Math.min(v, dist[i - cols + 1] + dd);
        }
        dist[i] = v;
      }
    }
    for (let j = rows - 1; j >= 0; j--) {
      for (let c = cols - 1; c >= 0; c--) {
        const i = j * cols + c;
        let v = dist[i];
        if (c < cols - 1) v = Math.min(v, dist[i + 1] + dx);
        if (j < rows - 1) {
          v = Math.min(v, dist[i + cols] + dz);
          if (c < cols - 1) v = Math.min(v, dist[i + cols + 1] + dd);
          if (c > 0) v = Math.min(v, dist[i + cols - 1] + dd);
        }
        dist[i] = v;
      }
    }
  }

  _streamProfile(points, halfW, name) {
    // Densify to ~3 m so the surface hugs every ledge of the shale gorge floor
    let pts = [];
    for (let i = 0; i < points.length - 1; i++) {
      const [ax, az] = points[i];
      const [bx, bz] = points[i + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / STREAM_STEP));
      for (let k = 0; k < n; k++) pts.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
    }
    pts.push(points[points.length - 1].slice());

    const normalsAt = (arr) => arr.map((p, i) => {
      const a = arr[Math.max(0, i - 1)];
      const b = arr[Math.min(arr.length - 1, i + 1)];
      const tx = b[0] - a[0], tz = b[1] - a[1];
      const l = Math.hypot(tx, tz) || 1;
      return [-tz / l, tx / l];
    });

    // Channel floor = lowest DEM sample across the stream's cross-section
    const floorAt = (arr, nrm) => arr.map((p, i) => {
      let m = this.getHeight(p[0], p[1]);
      for (const o of [-halfW, -halfW * 0.5, halfW * 0.5, halfW]) {
        m = Math.min(m, this.getHeight(p[0] + nrm[i][0] * o, p[1] + nrm[i][1] * o));
      }
      return m;
    });

    let normals = normalsAt(pts);
    let floor = floorAt(pts, normals);
    if (floor[0] < floor[floor.length - 1]) {
      pts = pts.reverse();
      normals = normalsAt(pts);
      floor = floor.reverse();
    }

    const mono = floor.slice();
    for (let i = 1; i < mono.length; i++) mono[i] = Math.min(mono[i], mono[i - 1]);
    let smooth = mono.slice();
    for (let pass = 0; pass < 3; pass++) {
      const prev = smooth;
      smooth = prev.map((v, i) => (prev[Math.max(0, i - 1)] + 2 * v + prev[Math.min(prev.length - 1, i + 1)]) * 0.25);
    }
    const lvl = smooth.map((v, i) => Math.min(v, mono[i] + 0.25) + WATER_SURFACE_LIFT);

    const dist = [0];
    for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));

    const grade = lvl.map((_, i) => {
      const a = Math.max(0, i - 1), b = Math.min(lvl.length - 1, i + 1);
      return (lvl[a] - lvl[b]) / Math.max(0.5, dist[b] - dist[a]);
    });

    return { name, pts, normals, lvl, dist, grade, halfW };
  }

  _buildTerrainMesh() {
    const width = this.xMax - this.xMin;
    const depth = this.zMax - this.zMin;
    const segX = this.cols - 1;
    const segZ = this.rows - 1;

    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const cx = (this.xMin + this.xMax) * 0.5;
    const cz = (this.zMin + this.zMax) * 0.5;

    const colors = new Float32Array(pos.count * 3);
    const baseColors = new Float32Array(pos.count * 3);
    const snowColors = new Float32Array(pos.count * 3);
    const cliff = new Float32Array(pos.count);
    const waterDistNorm = new Float32Array(pos.count);

    // Palette: manicured quad turf, wooded hemlock gorge rims, layered Ithaca shale cliffs, wet shale/silt banks
    const cGrass = new THREE.Color('#40693a');
    const cHighGrass = new THREE.Color('#4f7a41');
    const cRiparian = new THREE.Color('#2d4a2b');
    const cGorgeRock = new THREE.Color('#4b4842');
    const cDeepGorge = new THREE.Color('#2f3034');
    const cBankSlate = new THREE.Color('#3a3b3d');
    const cBankSilt = new THREE.Color('#565042');
    const cBankCobble = new THREE.Color('#78746a');
    const cSnow = new THREE.Color('#e8eef5');
    const cSnowRock = new THREE.Color('#7d8794');
    const cSnowBank = new THREE.Color('#a9b4bf');
    const rock = new THREE.Color();
    const bankCol = new THREE.Color();
    const tmp = new THREE.Color();
    const snow = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + cx;
      const wz = pos.getZ(i) + cz;
      const h = this.getHeight(wx, wz);
      // Lakebeds & creek channels sit just under the water surface so shorelines meet the OSM outline cleanly
      pos.setXYZ(i, wx, this._meshY(i), wz);

      // Local slope from the 384x384 CUGIR 2 m LiDAR DEM: Fall Creek & Cascadilla gorge walls render as
      // bedded Ithaca shale while quads, Libe Slope & the hills stay manicured turf
      const hx = this.getHeight(wx + 4, wz) - this.getHeight(wx - 4, wz);
      const hz = this.getHeight(wx, wz + 4) - this.getHeight(wx, wz - 4);
      const slope = Math.hypot(hx, hz) / 8;
      const wd = this.waterDist[i];
      // Bare-rock eligibility: gorge corridors, plus truly sheer faces elsewhere (steep lawns like Libe Slope stay turf)
      cliff[i] = Math.max(1 - smoothstep(40, 80, wd), smoothstep(0.75, 1.0, slope));
      waterDistNorm[i] = Math.max(0, Math.min(1, wd / 8.0));

      const elevT = Math.max(0, Math.min(1, (h + 30) / 70));
      tmp.copy(cGrass).lerp(cHighGrass, elevT);

      // Hemlock & hardwood canopy lines the gorge rims and creek corridors
      const forestT = (1 - smoothstep(8, 34, wd)) * smoothstep(0.12, 0.3, slope + (wd < 18 ? 0.12 : 0));
      tmp.lerp(cRiparian, 0.65 * forestT);

      // Horizontal shale bedding bands give the cliffs their stacked-ledge look, feathered gently near waterlines
      const rockT = smoothstep(0.32, 0.78, slope);
      const rockWaterFeather = 0.52 + 0.48 * smoothstep(0.4, 5.5, wd);
      if (rockT > 0) {
        const bedding = 0.88 + 0.16 * (0.5 + 0.5 * Math.sin(h * 2.3 + wx * 0.011 + Math.sin(wz * 0.05) * 0.8));
        rock.copy(cGorgeRock).lerp(cDeepGorge, smoothstep(-10, -40, h) * 0.75).multiplyScalar(bedding);
        tmp.lerp(rock, rockT * rockWaterFeather);
      }

      // Wet Devonian shale / talus / silt / cobble banks smoothly transitioning from cliff base into the waterline
      const bankT = 1 - smoothstep(0, 7.5, wd);
      if (bankT > 0) {
        const m1 = 0.5 + 0.5 * Math.sin(wx * 0.37 + wz * 0.29 + Math.sin(wz * 0.13) * 1.7);
        const m2 = 0.5 + 0.5 * Math.cos(wx * 0.91 - wz * 0.83 + Math.sin(wx * 0.41) * 1.4);
        const pebble = 0.5 + 0.5 * Math.sin(wx * 1.73 + wz * 1.47 + m2 * 3.1);
        bankCol.copy(cBankSlate).lerp(cBankSilt, m1);
        bankCol.lerp(cBankCobble, smoothstep(0.56, 0.94, pebble * m2) * 0.68);
        const talusWeight = Math.min(0.86, (0.76 + 0.14 * rockT) * bankT);
        tmp.lerp(bankCol, talusWeight);
      }

      baseColors[i * 3] = tmp.r;
      baseColors[i * 3 + 1] = tmp.g;
      baseColors[i * 3 + 2] = tmp.b;
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;

      // Snow blend color for Ithaca Winter mode: cliffs and wet banks stay darker than the snowy lawns
      snow.copy(cSnow).lerp(cSnowRock, smoothstep(0.38, 0.6, slope)).lerp(cSnowBank, 0.7 * bankT);
      snowColors[i * 3] = snow.r;
      snowColors[i * 3 + 1] = snow.g;
      snowColors[i * 3 + 2] = snow.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aCliff', new THREE.BufferAttribute(cliff, 1));
    geo.setAttribute('aWaterDist', new THREE.BufferAttribute(waterDistNorm, 1));
    geo.setAttribute('aWaterfallSpray', new THREE.BufferAttribute(new Float32Array(pos.count), 1));
    geo.computeVertexNormals();

    this.baseColors = baseColors;
    this.snowColors = snowColors;

    // Seamless 512x512 multi-scale procedural turf texture (tonal patches + angled grass blades + earth flecks)
    const turfSize = 512;
    const turfCanvas = document.createElement('canvas');
    turfCanvas.width = turfSize;
    turfCanvas.height = turfSize;
    const tctx = turfCanvas.getContext('2d');
    tctx.fillStyle = '#dce7d4';
    tctx.fillRect(0, 0, turfSize, turfSize);

    let tSeed = 133791;
    const tRand = () => {
      tSeed = (tSeed * 1664525 + 1013904223) >>> 0;
      return tSeed / 4294967296;
    };

    // Soft low-frequency tonal turf patches (wrapped across tile edges for seamless tiling)
    for (let i = 0; i < 110; i++) {
      const px = tRand() * turfSize;
      const py = tRand() * turfSize;
      const pr = 26 + tRand() * 54;
      const warm = tRand() > 0.5;
      const alpha = 0.045 + tRand() * 0.055;
      const col = warm
        ? `rgba(232, 240, 210, ${alpha.toFixed(3)})`
        : `rgba(176, 198, 168, ${alpha.toFixed(3)})`;
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const cxp = px + ox * turfSize;
          const cyp = py + oy * turfSize;
          if (cxp + pr < 0 || cxp - pr > turfSize || cyp + pr < 0 || cyp - pr > turfSize) continue;
          const grad = tctx.createRadialGradient(cxp, cyp, 0, cxp, cyp, pr);
          grad.addColorStop(0, col);
          grad.addColorStop(1, 'rgba(220, 231, 212, 0)');
          tctx.fillStyle = grad;
          tctx.beginPath();
          tctx.arc(cxp, cyp, pr, 0, Math.PI * 2);
          tctx.fill();
        }
      }
    }

    // Fine angled grass-blade strokes
    tctx.lineWidth = 1.1;
    for (let i = 0; i < 9500; i++) {
      const gx = tRand() * turfSize;
      const gy = tRand() * turfSize;
      const len = 3.5 + tRand() * 6.5;
      const ang = -Math.PI * 0.5 + (tRand() - 0.5) * 0.9;
      const dx = Math.cos(ang) * len;
      const dy = Math.sin(ang) * len;
      const shade = 190 + Math.floor(tRand() * 52);
      tctx.strokeStyle = `rgba(${shade - 10}, ${Math.min(255, shade + 10)}, ${shade - 16}, 0.52)`;
      tctx.beginPath();
      tctx.moveTo(gx, gy);
      tctx.lineTo(gx + dx, gy + dy);
      tctx.stroke();
      // Wrap near edges
      if (gx + dx < 0 || gx + dx > turfSize || gy + dy < 0 || gy + dy > turfSize) {
        const wx = gx + (gx + dx < 0 ? turfSize : (gx + dx > turfSize ? -turfSize : 0));
        const wy = gy + (gy + dy < 0 ? turfSize : (gy + dy > turfSize ? -turfSize : 0));
        tctx.beginPath();
        tctx.moveTo(wx, wy);
        tctx.lineTo(wx + dx, wy + dy);
        tctx.stroke();
      }
    }

    // Subtle organic earth flecks
    for (let i = 0; i < 1600; i++) {
      const ex = tRand() * turfSize;
      const ey = tRand() * turfSize;
      const s = 1 + tRand() * 1.6;
      tctx.fillStyle = tRand() > 0.5 ? 'rgba(150, 142, 120, 0.24)' : 'rgba(170, 165, 138, 0.20)';
      tctx.fillRect(ex, ey, s, s);
    }

    const turfTex = new THREE.CanvasTexture(turfCanvas);
    turfTex.wrapS = THREE.RepeatWrapping;
    turfTex.wrapT = THREE.RepeatWrapping;
    turfTex.repeat.set(82, 82);
    turfTex.anisotropy = 4;
    turfTex.colorSpace = THREE.SRGBColorSpace;

    const mat = new THREE.MeshStandardMaterial({
      map: turfTex,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.0,
    });
    this._patchTerrainMaterial(mat);
    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainMesh.receiveShadow = true;
    this.group.add(this.terrainMesh);

    // Perimeter-stitched Finger Lakes & Cayuga Valley horizon ring (zero cliff drop-off in Jetpack mode)
    this._buildHorizonSkirt(cx, cz);

    // Cayuga Lake glowing water sheet far to the west-northwest!
    const lakeX = -1780;
    const lakeZ = -780;
    const lakeYaw = 0.2;
    const lakeGeo = new THREE.PlaneGeometry(1650, 4200, 8, 48);
    lakeGeo.rotateX(-Math.PI / 2);
    // The yawed sheet would run under the DEM's south-west corner, so its eastern shore is held west of x = -930
    const lakePos = lakeGeo.attributes.position;
    const lakeUv = lakeGeo.attributes.uv;
    const lakeHalfW = 825;
    for (let i = 0; i < lakePos.count; i++) {
      const lz = lakePos.getZ(i);
      const u = (lakePos.getX(i) + lakeHalfW) / (lakeHalfW * 2);
      const shoreX = -944 + Math.sin(lz * 0.0061) * 9 + Math.sin(lz * 0.0173 + 1.2) * 5;
      const maxX = Math.min(lakeHalfW, (shoreX - lakeX - lz * Math.sin(lakeYaw)) / Math.cos(lakeYaw));
      const nx = -lakeHalfW + u * (maxX + lakeHalfW);
      lakePos.setX(i, nx);
      lakeUv.setXY(i, nx / 24, -lz / 24);
    }
    lakeGeo.computeVertexNormals();
    const lakeMat = new THREE.MeshStandardMaterial({
      color: '#1a4a6e',
      normalMap: this._waterNormalMap,
      normalScale: new THREE.Vector2(0.24, 0.24),
      roughness: 0.18,
      metalness: 0.45,
    });
    this._patchWaterMaterial(lakeMat, this._lakeUniforms, 'cornell-cayuga-water-v7');
    this.lakeMat = lakeMat;
    const lake = new THREE.Mesh(lakeGeo, lakeMat);
    lake.userData.noBatch = true;
    lake.position.set(lakeX, -126, lakeZ);
    lake.rotation.y = lakeYaw;
    this.group.add(lake);
    this.waterMeshes.push(lake);
  }

  _buildHorizonSkirt(cx, cz) {
    const segPerSide = 48;
    const perimCount = segPerSide * 4; // 192 perimeter vertices
    const ringDists = [0, 18, 45, 85, 145, 225, 330, 460, 620, 820, 1060, 1340, 1660, 2020, 2400];
    const ringCount = ringDists.length; // 15 rings (ring 0 + 14 outward rings) => 2,880 vertices

    // Perimeter loop in clockwise order (North -> East -> South -> West) so outward triangles face +Y
    const perim = new Array(perimCount);
    let idx = 0;
    for (let s = 0; s < segPerSide; s++) {
      const t = s / segPerSide;
      perim[idx++] = [this.xMin + (this.xMax - this.xMin) * t, this.zMin];
    }
    for (let s = 0; s < segPerSide; s++) {
      const t = s / segPerSide;
      perim[idx++] = [this.xMax, this.zMin + (this.zMax - this.zMin) * t];
    }
    for (let s = 0; s < segPerSide; s++) {
      const t = s / segPerSide;
      perim[idx++] = [this.xMax - (this.xMax - this.xMin) * t, this.zMax];
    }
    for (let s = 0; s < segPerSide; s++) {
      const t = s / segPerSide;
      perim[idx++] = [this.xMin, this.zMax - (this.zMax - this.zMin) * t];
    }

    const edgeHeights = new Float32Array(perimCount);
    const outDirs = new Float32Array(perimCount * 2);
    for (let p = 0; p < perimCount; p++) {
      const [px, pz] = perim[p];
      edgeHeights[p] = this.getMeshHeight(px, pz) - 0.15;
      const dx = px - cx;
      const dz = pz - cz;
      const len = Math.hypot(dx, dz) || 1;
      outDirs[p * 2] = dx / len;
      outDirs[p * 2 + 1] = dz / len;
    }

    const vertCount = ringCount * perimCount;
    const positions = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);

    const cForestLow = new THREE.Color('#2c492d');
    const cForestMid = new THREE.Color('#3b5d36');
    const cForestHigh = new THREE.Color('#4c6e3f');
    const cValleyFloor = new THREE.Color('#344838');
    const cBasinFloor = new THREE.Color('#1a2b38');
    const cBorderGrass = new THREE.Color('#3d6238');
    const tmpCol = new THREE.Color();

    for (let r = 0; r < ringCount; r++) {
      const d = ringDists[r];
      const blendT = smoothstep(0, 380, d);
      const borderBlend = 1 - smoothstep(0, 110, d);

      for (let p = 0; p < perimCount; p++) {
        const [px, pz] = perim[p];
        const x = px + outDirs[p * 2] * d;
        const z = pz + outDirs[p * 2 + 1] * d;
        const edgeY = edgeHeights[p];

        let y;
        let cayugaMask = 0;
        let flatsDip = 0;
        const rolling =
          Math.sin(x * 0.0019 + 0.4) * Math.cos(z * 0.0017 - 0.3) * 24 +
          Math.sin(x * 0.0038 - z * 0.0031 + 1.2) * 14 +
          Math.cos(x * 0.0073 + z * 0.0064 + 2.5) * 6.5 +
          Math.sin(x * 0.0135 - z * 0.0112 + 0.7) * 2.8;

        if (r === 0) {
          y = edgeY;
        } else {
          // East/NE/SE wooded Finger Lakes hills (Turkey Hill / Mount Pleasant: +10..+75 m)
          const eastWeight = smoothstep(-220, 1050, x);
          const southHillWeight = smoothstep(750, 1750, z) * (1 - smoothstep(-1350, -550, x) * 0.4);
          const baseHills = Math.max(-15, Math.min(75, 16 + eastWeight * 26 + southHillWeight * 10 + rolling * 0.62));

          // South/Southwest Ithaca Flats valley dip leading into south end of Cayuga Lake
          const flatsX = Math.exp(-Math.pow((x + 820) / 520, 2));
          const flatsZ = smoothstep(520, 960, z) * (1 - smoothstep(1450, 2350, z));
          flatsDip = flatsX * flatsZ;
          let targetY = baseHills * (1 - flatsDip) + (-102 + rolling * 0.16) * flatsDip;

          // West-Northwest Cayuga Lake basin (east shore x ~ -944, floor ~ -134 m beneath y = -126 water)
          const cayugaEast = smoothstep(-740, -960, x);
          const cayugaWest = 1 - smoothstep(-2360, -2520, x);
          const cayugaSouth = 1 - smoothstep(420, 1040, z);
          cayugaMask = cayugaEast * cayugaWest * cayugaSouth;
          targetY = targetY * (1 - cayugaMask) + (-134.5) * cayugaMask;

          // West Hill / Trumansburg ridges beyond x < -2450 (-20..+45 m)
          const westHillMask = smoothstep(-2340, -2780, x);
          const westHillY = Math.max(-20, Math.min(45, 12 + rolling * 0.66));
          targetY = targetY * (1 - westHillMask) + westHillY * westHillMask;

          y = edgeY + (targetY - edgeY) * blendT;
          // Guarantee skirt stays cleanly beneath the Cayuga Lake water plane (y = -126)
          if (d > 25 && x < -948 && x > -2420 && z < 650) {
            y = Math.min(y, -130.5);
          }
        }

        const vIdx = r * perimCount + p;
        positions[vIdx * 3] = x;
        positions[vIdx * 3 + 1] = y;
        positions[vIdx * 3 + 2] = z;

        // Forested Finger Lakes hills, valley floor, and submerged basin vertex coloring
        const elevT = smoothstep(-25, 65, y);
        const canopyVar = 0.5 + 0.5 * Math.sin(x * 0.0091 + z * 0.0077 + Math.sin(x * 0.0031) * 1.6);
        tmpCol.copy(cForestLow).lerp(cForestMid, canopyVar * 0.65 + elevT * 0.35);
        tmpCol.lerp(cForestHigh, elevT * 0.45);
        const valleyT = Math.max(flatsDip, smoothstep(-35, -105, y) * (1 - cayugaMask));
        tmpCol.lerp(cValleyFloor, valleyT * 0.65);
        tmpCol.lerp(cBasinFloor, smoothstep(-105, -130, y));
        if (borderBlend > 0.001) {
          tmpCol.lerp(cBorderGrass, borderBlend * (y > -45 ? 0.55 : 0.2));
        }

        colors[vIdx * 3] = tmpCol.r;
        colors[vIdx * 3 + 1] = tmpCol.g;
        colors[vIdx * 3 + 2] = tmpCol.b;
      }
    }

    const indices = [];
    for (let r = 0; r < ringCount - 1; r++) {
      const rowA = r * perimCount;
      const rowB = (r + 1) * perimCount;
      for (let p = 0; p < perimCount; p++) {
        const pNext = (p + 1) % perimCount;
        const i0 = rowA + p;
        const i1 = rowA + pNext;
        const o0 = rowB + p;
        const o1 = rowB + pNext;
        indices.push(i0, i1, o0, i1, o1, o0);
      }
    }

    const skirtGeo = new THREE.BufferGeometry();
    skirtGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    skirtGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    skirtGeo.setIndex(indices);
    skirtGeo.computeVertexNormals();

    const skirtMat = new THREE.MeshLambertMaterial({
      color: '#ffffff',
      vertexColors: true,
      fog: true,
    });
    skirtMat.customProgramCacheKey = () => 'cornell-horizon-skirt-v2';
    skirtMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSeasonTint = this._terrainUniforms.uSeasonTint;
      shader.uniforms.uSnowBlend = this._terrainUniforms.uSnowBlend;
      shader.uniforms.uRainWet = this._terrainUniforms.uRainWet;
      shader.uniforms.uHorizonColor = this._horizonUniforms.uHorizonColor;
      shader.uniforms.uHorizonFadeStart = this._horizonUniforms.uHorizonFadeStart;
      shader.uniforms.uHorizonFadeEnd = this._horizonUniforms.uHorizonFadeEnd;

      shader.vertexShader =
        'varying vec3 vWorldPos;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
        );

      shader.fragmentShader =
        `uniform vec3 uSeasonTint;
         uniform float uSnowBlend;
         uniform float uRainWet;
         uniform vec3 uHorizonColor;
         uniform float uHorizonFadeStart;
         uniform float uHorizonFadeEnd;
         varying vec3 vWorldPos;
` + shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float hillFactor = smoothstep(-65.0, 20.0, vWorldPos.y);
         float canopyPatch = 0.5 + 0.5 * sin(vWorldPos.x * 0.014 + sin(vWorldPos.z * 0.011) * 1.9);
         diffuseColor.rgb *= mix(vec3(1.0), uSeasonTint, (0.55 + 0.30 * canopyPatch) * hillFactor * (1.0 - uSnowBlend));
         diffuseColor.rgb *= 1.0 - uRainWet * (1.0 - uSnowBlend) * 0.22;
         // Cayuga shingle beach, keyed to height above the y=-126 waterline so it follows the real shore
         float cayShore = 1.0 - smoothstep(-900.0, -860.0, vWorldPos.x);
         if (cayShore > 0.0) {
           float cayUp = vWorldPos.y + 126.0 + 0.30 * sin(vWorldPos.x * 0.21 + vWorldPos.z * 0.17) + 0.18 * sin(vWorldPos.z * 0.53);
           diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.23, 0.165, 0.095), cayShore * 0.88 * (1.0 - smoothstep(7.0, 12.0, cayUp)));
           diffuseColor.rgb *= 1.0 - 0.5 * cayShore * (1.0 - smoothstep(2.4, 4.2, cayUp));
         }
         if (uSnowBlend > 0.005) {
           vec3 snowHill = mix(vec3(0.66, 0.73, 0.81), vec3(0.86, 0.90, 0.95), 0.45 + 0.55 * hillFactor);
           diffuseColor.rgb = mix(diffuseColor.rgb, snowHill, uSnowBlend * (0.68 + 0.24 * canopyPatch));
         }`
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float hDist = length(vWorldPos.xz - cameraPosition.xz);
         float hFade = smoothstep(uHorizonFadeStart, uHorizonFadeEnd, hDist);
         outgoingLight = mix(outgoingLight, uHorizonColor, hFade);
         #include <opaque_fragment>`
      );
    };

    this.skirtMat = skirtMat;
    const skirt = new THREE.Mesh(skirtGeo, skirtMat);
    skirt.userData.noBatch = true;
    skirt.castShadow = false;
    skirt.receiveShadow = false;
    this.horizonSkirtMesh = skirt;
    this.group.add(skirt);
  }

  // Per-pixel Devonian shale (Genesee Group / Ithaca Formation) strata on steep faces; gentle ground keeps its turf
  _patchTerrainMaterial(mat) {
    mat.customProgramCacheKey = () => 'cornell-terrain-strata-v17';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this._terrainUniforms.uTime;
      shader.uniforms.uSnowBlend = this._terrainUniforms.uSnowBlend;
      shader.uniforms.uRainWet = this._terrainUniforms.uRainWet;
      shader.uniforms.uRainActive = this._terrainUniforms.uRainActive;
      shader.uniforms.uSunDir = this._terrainUniforms.uSunDir;
      shader.uniforms.uSkySheen = this._terrainUniforms.uSkySheen;
      shader.uniforms.uHorizonColor = this._horizonUniforms.uHorizonColor;
      shader.uniforms.uWetSheenStrength = this._terrainUniforms.uWetSheenStrength;
      shader.uniforms.uSnowSparkle = this._terrainUniforms.uSnowSparkle;
      shader.uniforms.uSeasonTint = this._terrainUniforms.uSeasonTint;
      shader.uniforms.uAutumnLeafScatter = this._terrainUniforms.uAutumnLeafScatter;
      shader.uniforms.uSpringBloom = this._terrainUniforms.uSpringBloom;

      shader.vertexShader =
        'attribute float aCliff;\nattribute float aWaterDist;\nattribute float aWaterfallSpray;\nvarying float vCliff;\nvarying float vWaterDist;\nvarying float vWaterfallSpray;\nvarying vec3 vWorldPos;\nvarying vec3 vWorldNormal;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vCliff = aCliff;
           vWaterDist = aWaterDist;
           vWaterfallSpray = aWaterfallSpray;
           vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
           vWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
        );

      shader.fragmentShader =
        `uniform float uTime;
         uniform float uSnowBlend;
         uniform float uRainWet;
         uniform float uRainActive;
         uniform vec3 uSunDir;
         uniform vec3 uSkySheen;
         uniform vec3 uHorizonColor;
         uniform float uWetSheenStrength;
         uniform float uSnowSparkle;
         uniform vec3 uSeasonTint;
         uniform float uAutumnLeafScatter;
         uniform float uSpringBloom;
         varying float vCliff;
         varying float vWaterDist;
         varying float vWaterfallSpray;
         varying vec3 vWorldPos;
         varying vec3 vWorldNormal;

         float quadBoxMask(vec2 p, vec2 lo, vec2 hi, float feather) {
           vec2 a = smoothstep(lo, lo + feather, p);
           vec2 b = 1.0 - smoothstep(hi - feather, hi, p);
           return a.x * a.y * b.x * b.y;
         }

         float groundHash(vec2 c) {
           vec3 q = fract(vec3(c.xyx) * 0.1031);
           q += dot(q, q.yzx + 33.33);
           return fract((q.x + q.y) * q.z);
         }

         vec3 terrainRippleHash(vec2 c) {
           vec3 q = fract(vec3(c.xyx) * vec3(0.1031, 0.1030, 0.0973));
           q += dot(q, q.yxz + 33.33);
           return fract((q.xxy + q.yzz) * q.zyx);
         }

         vec2 terrainRainRings(vec2 xz, float cells, float rate, float footprint) {
           vec2 p = xz * cells;
           float fade = 1.0 - smoothstep(0.12, 0.42, footprint * cells);
           if (fade <= 0.0) return vec2(0.0);
           vec2 cell = floor(p);
           float seed = terrainRippleHash(cell).x;
           float cycle = uTime * rate + seed;
           float age = fract(cycle);
           vec3 h = terrainRippleHash(cell + floor(cycle) * 7.0);
           vec2 d = fract(p) - 0.5 - (h.yz - 0.5) * 0.3;
           float dist = length(d);
           float front = dist - age * 0.34;
           float ring = sin(front * 46.0) * exp(-front * front * 260.0) * (1.0 - age) * step(0.35, h.x);
           return d / max(dist, 0.001) * ring * fade;
         }

         float groundNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           f = f * f * (3.0 - 2.0 * f);
           return mix(
             mix(groundHash(i), groundHash(i + vec2(1.0, 0.0)), f.x),
             mix(groundHash(i + vec2(0.0, 1.0)), groundHash(i + vec2(1.0, 1.0)), f.x),
             f.y
           );
         }

         // Fades a sine band toward its mean once its period drops below a few pixels (no distant moire)
         float strataFade(float phase) {
           return 1.0 - smoothstep(0.9, 2.6, fwidth(phase));
         }

         vec3 shaleStrata(vec3 p, float up, out float outCrevice, out float outUndercut, out float outLedge, out float outSeep) {
           float yDip = p.y + p.x * 0.012 - p.z * 0.008 + sin(p.x * 0.031 + p.z * 0.017) * 0.45;
           float bedPhase = yDip * 3.6 + sin(p.z * 0.09) * 0.7;
           float lamPhase = yDip * 11.5 + sin(p.x * 0.25) * 0.5;
           float crevPhase = yDip * 2.1;
           float jointPhase = p.x * 0.75 + p.z * 0.65;
           float bedFade = strataFade(bedPhase);
           float bed = sin(bedPhase) * bedFade;
           float lam = sin(lamPhase) * strataFade(lamPhase);
           // Bedding-plane crevices pinch out laterally instead of running as unbroken contour lines
           float pinch = smoothstep(-0.2, 0.6, sin(p.x * 0.11 - p.z * 0.07 + yDip * 0.4));
           float crevice = smoothstep(0.82, 0.98, abs(sin(crevPhase))) * pinch * strataFade(crevPhase * 2.0);
           float joint = smoothstep(0.965, 0.998, abs(sin(jointPhase + sin(yDip * 0.8) * 0.35))) * strataFade(jointPhase * 2.0);

           vec3 col = mix(${glslColor('#2d3036')}, ${glslColor('#5b5448')}, smoothstep(-0.55, 0.45, bed));
           float marker = smoothstep(0.90, 0.985, sin(yDip * 0.92 + 1.3)) * smoothstep(-0.4, 0.3, bed);
           col = mix(col, ${glslColor('#797367')}, marker * 0.85);
           col *= 1.0 + lam * 0.11;
           col *= 1.0 - crevice * 0.34;
           col *= 1.0 - joint * 0.18;

           // Stepped overhang shadow undercuts beneath horizontal Devonian bedding planes
           float overhangUndercut = smoothstep(0.18, 0.86, -cos(bedPhase))
             * smoothstep(-0.25, 0.65, sin(bedPhase))
             * (1.0 - smoothstep(0.50, 0.86, up))
             * bedFade;
           col *= 1.0 - overhangUndercut * 0.32;

           // Subtle dark mineral seep streaks on steep faces near gorge waterlines
           float steepFace = 1.0 - smoothstep(0.26, 0.68, up);
           float lowGorge = smoothstep(18.0, -28.0, p.y);
           float seepNoise = groundNoise(vec2(p.x * 0.52 + p.z * 0.46, p.y * 0.075 + 2.7)) * 0.65
             + groundNoise(vec2(p.x * 1.15 - p.z * 0.92, p.y * 0.16 + 8.3)) * 0.35;
           float seepStreak = smoothstep(0.56, 0.88, seepNoise) * steepFace * (0.45 + 0.55 * lowGorge);
           col *= mix(vec3(1.0), vec3(0.62, 0.66, 0.72), seepStreak * (0.55 + 0.30 * uRainWet) * (1.0 - uSnowBlend * 0.65));

           outCrevice = clamp(max(crevice, joint * 0.85), 0.0, 1.0);
           outUndercut = clamp(overhangUndercut, 0.0, 1.0);
           float cleavedLedge = smoothstep(0.12, 0.78, cos(bedPhase)) * bedFade * (1.0 - outCrevice * 0.85) * (1.0 - outUndercut * 0.90);
           outLedge = clamp(max(cleavedLedge, marker * 0.85 * (1.0 - outCrevice * 0.85)), 0.0, 1.0);
           outSeep = clamp(seepStreak * (1.0 - uSnowBlend * 0.85), 0.0, 1.0);

           // Rain-soaked shale darkens and cools, most of all along the seeping bedding planes
           col *= mix(vec3(1.0), vec3(0.60, 0.64, 0.70) * (1.0 - crevice * 0.2), uRainWet * (1.0 - uSnowBlend));

           // Snow rests on the upward-facing tread of each ledge and leaves the risers bare
           float shelf = smoothstep(0.1, 0.75, cos(bedPhase)) * smoothstep(0.22, 0.72, up);
           shelf = max(shelf * bedFade, smoothstep(0.62, 0.9, up) * 0.55);
           return mix(col, ${glslColor('#e2eaf2')}, clamp(shelf * uSnowBlend, 0.0, 0.92));
         }
` + shader.fragmentShader;

      // Blended after <color_fragment> so neither the turf map nor the coarse vertex colors tint bare rock
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float waterDistM = vWaterDist * 8.0;
         float rimNoise = groundNoise(vWorldPos.xz * 0.48 + 4.3) * 0.62
           + groundNoise(vWorldPos.xz * 1.35 - 9.1) * 0.38;
         float rockUp = clamp(normalize(vWorldNormal).y, 0.0, 1.0);
         float rawRockMask = (1.0 - smoothstep(0.72, 0.92, rockUp)) * vCliff;
         float cliffWaterNoise = groundNoise(vWorldPos.xz * 0.22 + 7.9) * 0.58 + rimNoise * 0.42;
         float cliffWaterReach = 5.5 + (cliffWaterNoise - 0.5) * 1.4;
         float cliffWaterApron = (1.0 - smoothstep(0.4, max(1.2, cliffWaterReach), waterDistM)) * vCliff;
         float waterlineFeather = mix(0.62, 1.0, smoothstep(0.4, 3.8, waterDistM + (cliffWaterNoise - 0.5) * 0.9));
         float rockMask = rawRockMask * waterlineFeather;
         float cliffWaterBlend = clamp(cliffWaterApron * (0.45 + 0.55 * rawRockMask), 0.0, 1.0);
         float terrainFoot = max(fwidth(vWorldPos.x), fwidth(vWorldPos.z));
         float terrainDist = distance(cameraPosition, vWorldPos);
         float wetAmount = uRainWet * (1.0 - uSnowBlend);
         float rockCrevMask = 0.0;
         float rockUndercutMask = 0.0;
         float rockLedgeMask = 0.0;
         float rockSeepMask = 0.0;
         if (rockMask > 0.001) {
           diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * shaleStrata(vWorldPos, rockUp, rockCrevMask, rockUndercutMask, rockLedgeMask, rockSeepMask), rockMask);
           totalEmissiveRadiance *= 1.0 - 0.6 * rockMask;
         }
         if (cliffWaterBlend > 0.005) {
           vec3 talusCol = mix(${glslColor('#35373a')}, ${glslColor('#4f4b42')}, smoothstep(0.22, 0.80, cliffWaterNoise));
           talusCol *= mix(vec3(1.0), vec3(0.68, 0.71, 0.75), clamp(wetAmount * 0.75 + (1.0 - smoothstep(0.4, 2.8, waterDistM)) * 0.45, 0.0, 1.0));
           vec3 winterTalus = mix(talusCol, ${glslColor('#7e8d9c')}, uSnowBlend * 0.45);
           diffuseColor.rgb = mix(diffuseColor.rgb, winterTalus, cliffWaterBlend * mix(0.58, 0.28, uSnowBlend));
         }
         // Fall Creek & Cascadilla waterfall-zone cliff bryophyte moss, crustose lichen & spray-dampened rock
         float wfSpray = clamp(vWaterfallSpray, 0.0, 1.0);
         float waterfallSprayMask = wfSpray * rockMask * (1.0 - uSnowBlend);
         float cliffMossMask = 0.0;
         float cliffIceMask = 0.0;
         float cliffIcicleMask = 0.0;
         if (rockMask > 0.01 && uSnowBlend > 0.05) {
           float winterGate = smoothstep(0.05, 0.35, uSnowBlend);
           float rockFootW = max(terrainFoot, fwidth(vWorldPos.y));
           float iceDistFade = (1.0 - smoothstep(55.0, 120.0, terrainDist)) * (1.0 - smoothstep(0.14, 0.72, rockFootW));
           float yDipIce = vWorldPos.y + vWorldPos.x * 0.012 - vWorldPos.z * 0.008 + sin(vWorldPos.x * 0.031 + vWorldPos.z * 0.017) * 0.45;
           float bedPhaseIce = yDipIce * 3.6 + sin(vWorldPos.z * 0.09) * 0.7;
           float iceOverhang = smoothstep(0.16, 0.84, -cos(bedPhaseIce))
             * smoothstep(-0.25, 0.65, sin(bedPhaseIce))
             * (1.0 - smoothstep(0.50, 0.86, rockUp))
             * strataFade(bedPhaseIce);
           float iceLedge = smoothstep(0.08, 0.76, cos(bedPhaseIce))
             * smoothstep(0.18, 0.72, rockUp)
             * strataFade(bedPhaseIce);
           float iceSteep = 1.0 - smoothstep(0.26, 0.68, rockUp);
           float iceLowGorge = smoothstep(18.0, -28.0, vWorldPos.y);
           float iceSeepNoise = groundNoise(vec2(vWorldPos.x * 0.52 + vWorldPos.z * 0.46, vWorldPos.y * 0.075 + 2.7)) * 0.65
             + groundNoise(vec2(vWorldPos.x * 1.15 - vWorldPos.z * 0.92, vWorldPos.y * 0.16 + 8.3)) * 0.35;
           float iceSeepStreak = smoothstep(0.52, 0.86, iceSeepNoise) * iceSteep * (0.45 + 0.55 * iceLowGorge);
           float fluteCoord = vWorldPos.x * 3.2 + vWorldPos.z * 2.9 + sin(vWorldPos.y * 0.45) * 0.35;
           float flutePhase = fluteCoord * 6.2831853 * 0.55;
           float fluteFinePhase = fluteCoord * 6.2831853 * 1.35 + 1.7;
           float flutePrimary = (0.5 + 0.5 * sin(flutePhase)) * strataFade(flutePhase);
           float fluteFine = (0.5 + 0.5 * sin(fluteFinePhase)) * strataFade(fluteFinePhase);
           float icicleRib = smoothstep(0.42, 0.88, flutePrimary * 0.65 + fluteFine * 0.35);
           float icicleZone = clamp(iceOverhang * 0.95 + iceSeepStreak * 0.85 + wfSpray * 0.90 + iceLedge * 0.45, 0.0, 1.0);
           cliffIcicleMask = icicleRib * icicleZone * iceDistFade * rockMask * winterGate;
           cliffIceMask = clamp((iceSeepStreak * 0.78 + wfSpray * 0.82 + iceOverhang * 0.55 + iceLedge * 0.38) * rockMask * winterGate, 0.0, 1.0);
           if (cliffIceMask > 0.005) {
             vec3 glacialIce = mix(${glslColor('#b8d6ee')}, ${glslColor('#d8ecfa')}, clamp(cliffIcicleMask * 0.75 + iceLedge * 0.35, 0.0, 1.0));
             diffuseColor.rgb = mix(diffuseColor.rgb, glacialIce, clamp((cliffIceMask * 0.42 + cliffIcicleMask * 0.38) * (0.45 + 0.55 * iceDistFade), 0.0, 0.76));
           }
         }
         if (rockMask > 0.01 && uSnowBlend < 0.99) {
           float dryRockGate = 1.0 - uSnowBlend;
           float rockFoot = max(terrainFoot, fwidth(vWorldPos.y));
           float bioFade = (1.0 - smoothstep(0.18, 0.85, rockFoot)) * (1.0 - smoothstep(65.0, 160.0, terrainDist));
           float yDipBio = vWorldPos.y + vWorldPos.x * 0.012 - vWorldPos.z * 0.008 + sin(vWorldPos.x * 0.031 + vWorldPos.z * 0.017) * 0.45;
           float ledgePhase = yDipBio * 3.6 + sin(vWorldPos.z * 0.09) * 0.7;
           float ledgeTread = smoothstep(0.05, 0.75, cos(ledgePhase)) * strataFade(ledgePhase);
           float crevLine = smoothstep(0.74, 0.97, abs(sin(yDipBio * 2.1))) * strataFade(yDipBio * 4.2);
           vec2 cliffUv = vec2(vWorldPos.x * 0.38 + vWorldPos.z * 0.34, vWorldPos.y * 0.44);
           float mossPatch = groundNoise(cliffUv * 0.85 + 4.1) * 0.58 + mix(0.5, groundNoise(cliffUv * 2.6 - 7.3), bioFade) * 0.42;
           float upwardShelf = smoothstep(0.16, 0.68, rockUp) * (0.45 + 0.55 * ledgeTread);
           float mossCling = clamp(upwardShelf * 0.82 + crevLine * 0.62, 0.0, 1.0);
           cliffMossMask = smoothstep(0.32, 0.74, mossPatch + wfSpray * 0.22) * mossCling * wfSpray * rockMask * dryRockGate;
           if (cliffMossMask > 0.005) {
             vec3 mossEmerald = ${glslColor('#2a4a24')};
             vec3 mossOlive = ${glslColor('#3c5e2c')};
             vec3 mossCol = mix(mossEmerald, mossOlive, smoothstep(0.35, 0.78, mossPatch));
             mossCol *= mix(vec3(1.0), vec3(0.72, 0.76, 0.74), clamp(wfSpray * 0.55 + wetAmount * 0.45, 0.0, 1.0));
             diffuseColor.rgb = mix(diffuseColor.rgb, mossCol, clamp(cliffMossMask * 0.82, 0.0, 0.86));
           }
           float drierUpper = smoothstep(-24.0, 14.0, vWorldPos.y) * (1.0 - smoothstep(0.55, 0.92, wfSpray) * 0.55) * (1.0 - cliffMossMask * 0.85);
           float lichenSpot = groundNoise(cliffUv * 1.45 + 19.6) * 0.55 + mix(0.5, groundNoise(cliffUv * 4.4 + 2.8), bioFade) * 0.45;
           float lichenMask = smoothstep(0.58, 0.82, lichenSpot) * drierUpper * (0.25 + 0.75 * bioFade) * rockMask * dryRockGate * (0.35 + 0.65 * wfSpray);
           if (lichenMask > 0.005) {
             float lichenTone = groundNoise(cliffUv * 0.95 - 11.4);
             vec3 lichenSage = ${glslColor('#7c8768')};
             vec3 lichenOchre = ${glslColor('#8f8862')};
             vec3 lichenCol = mix(lichenSage, lichenOchre, smoothstep(0.30, 0.72, lichenTone));
             lichenCol *= mix(vec3(1.0), vec3(0.74, 0.76, 0.78), wetAmount);
             diffuseColor.rgb = mix(diffuseColor.rgb, lichenCol, clamp(lichenMask * 0.58, 0.0, 0.62));
           }
           if (waterfallSprayMask > 0.005) {
             diffuseColor.rgb *= mix(vec3(1.0), vec3(0.74, 0.77, 0.80), waterfallSprayMask * (1.0 - cliffMossMask * 0.5) * 0.65);
           }
         }
         float groundFlat = smoothstep(0.84, 0.99, rockUp);
         float turfMask = groundFlat * (1.0 - rockMask) * (1.0 - uSnowBlend);
         float fMacro = 1.0 - smoothstep(0.45, 1.4, terrainFoot * 0.024);
         float fMeso = 1.0 - smoothstep(0.45, 1.4, terrainFoot * 0.11);
         float fMicro = (1.0 - smoothstep(0.45, 1.4, terrainFoot * 0.55)) * (1.0 - smoothstep(32.0, 62.0, terrainDist));
         float tMacro = mix(0.5, groundNoise(vWorldPos.xz * 0.024 + 2.1), fMacro);
         float tMeso = mix(0.5, groundNoise(vWorldPos.xz * 0.11 + 13.7), fMeso);
         float tMicro = mix(0.5, groundNoise(vWorldPos.xz * 0.55 + 29.3), fMicro);
         float turfDetail = tMacro * 0.48 + tMeso * 0.34 + tMicro * 0.18;
         float microRough = clamp(0.5 + (tMeso - 0.5) * 0.55 + (tMicro - 0.5) * 0.45, 0.0, 1.0);
         float mowedStripe = 0.0;
         float mowedWeight = 0.0;
         vec2 mowerDir = vec2(0.0, 1.0);
         float autumnLeafWeight = 0.0;
         float understoryMulch = 0.0;
         float walkwaySlope = smoothstep(0.86, 0.935, rockUp) * (1.0 - smoothstep(0.955, 0.988, rockUp));
         float borderZone = 0.0;
         vec2 qPos = vWorldPos.xz;
         float mArts = 0.0;
         float mAg = 0.0;
         float mPew = 0.0;
         float mMask = 0.0;
         float quadRim = 0.0;
         if (turfMask > 0.005 || uSnowBlend > 0.005) {
           vec2 qEdgeWarp = (vec2(
             groundNoise(vWorldPos.xz * 0.085 + 5.7),
             groundNoise(vWorldPos.xz * 0.085 - 11.3)
           ) - 0.5) * 6.5;
           qPos = vWorldPos.xz + qEdgeWarp;
           mArts = quadBoxMask(qPos, vec2(-40.0, -292.0), vec2(62.0, -32.0), 7.5);
           mAg = quadBoxMask(qPos, vec2(458.0, -102.0), vec2(634.0, -62.0), 6.0);
           mPew = quadBoxMask(qPos, vec2(22.0, 332.0), vec2(128.0, 405.0), 6.5);
           mMask = clamp(mArts + mAg + mPew, 0.0, 1.0);
           quadRim = mMask * (1.0 - mMask) * 4.0;
         }
         float turfMicroFade = (1.0 - smoothstep(14.0, 36.0, terrainDist))
           * (1.0 - smoothstep(0.04, 0.16, terrainFoot))
           * fMicro * turfMask * (1.0 - uSnowBlend);
         vec2 turfMicroGrad = vec2(0.0);
         if (turfMask > 0.005) {
           vec3 turfDetailTint = mix(vec3(0.92, 0.96, 0.93), vec3(1.08, 1.04, 0.94), turfDetail);
           diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uSeasonTint * turfDetailTint, turfMask);
           // Natural slope-aspect micro-color tinting (+Z = South warm golden-olive, -Z = North / gorge-rim cool emerald)
           vec2 slopeXZDir = normalize(vWorldNormal).xz;
           float slopeHoriz = length(slopeXZDir);
           float aspectMask = smoothstep(0.05, 0.38, slopeHoriz);
           vec2 normXZ = slopeHoriz > 0.001 ? (slopeXZDir / slopeHoriz) : vec2(0.0);
           float gorgeShade = smoothstep(0.18, 0.72, vCliff) * (1.0 - rockMask);
           float aspectNoise = 0.68 + 0.64 * turfDetail;
           float southWarm = clamp(normXZ.y, 0.0, 1.0) * aspectMask * (1.0 - gorgeShade * 0.5);
           float northCool = clamp(clamp(-normXZ.y, 0.0, 1.0) * aspectMask + gorgeShade * 0.62, 0.0, 1.0);
           vec3 southTint = mix(vec3(1.0), vec3(1.055, 1.025, 0.935), clamp(southWarm * aspectNoise, 0.0, 1.0));
           vec3 northTint = mix(vec3(1.0), vec3(0.91, 1.02, 0.955), clamp(northCool * aspectNoise, 0.0, 1.0));
           diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * southTint * northTint, turfMask * (1.0 - uSnowBlend));
           if (turfMicroFade > 0.005) {
             float epsClump = 0.08;
             vec2 pClump = vWorldPos.xz * 1.85 + vec2(7.3, -4.1);
             float hC0 = groundNoise(pClump);
             float hCx = groundNoise(pClump + vec2(epsClump, 0.0));
             float hCz = groundNoise(pClump + vec2(0.0, epsClump));
             float epsThatch = 0.12;
             vec2 pThatch = vWorldPos.xz * 5.2 + vec2(-13.7, 9.4);
             float hT0 = groundNoise(pThatch);
             float hTx = groundNoise(pThatch + vec2(epsThatch, 0.0));
             float hTz = groundNoise(pThatch + vec2(0.0, epsThatch));
             float microHeight = hC0 * 0.58 + hT0 * 0.42;
             float microAO = mix(0.90, 1.08, microHeight);
             microAO = mix(microAO, mix(0.93, 1.02, microHeight), wetAmount * 0.65);
             diffuseColor.rgb *= mix(1.0, microAO, turfMicroFade);
             float rainFlatten = 1.0 - wetAmount * 0.55;
             vec2 gClump = vec2(hCx - hC0, hCz - hC0) / epsClump;
             vec2 gThatch = vec2(hTx - hT0, hTz - hT0) / epsThatch;
             turfMicroGrad = (gClump * 0.22 + gThatch * 0.14) * turfMicroFade * rainFlatten;
           }
           // Subtle anti-aliased mowed-lawn striping strictly inside Arts, Ag, and Pew Engineering Quads
           borderZone = clamp(quadRim * 0.78 + walkwaySlope * 0.58, 0.0, 1.0) * turfMask;
           if (borderZone > 0.005) {
             float borderNoise = groundNoise(vWorldPos.xz * 0.24 + 17.8) * 0.60
               + groundNoise(vWorldPos.xz * 0.68 - 4.3) * 0.40;
             vec3 warmEarth = ${glslColor('#5a543c')} * uSeasonTint;
             vec3 softClover = ${glslColor('#4c6b3a')} * uSeasonTint;
             vec3 borderCol = mix(warmEarth, softClover, smoothstep(0.32, 0.74, borderNoise));
             diffuseColor.rgb = mix(diffuseColor.rgb, borderCol, borderZone * (0.16 + 0.14 * borderNoise));
           }
           if (mMask > 0.005) {
             float mDistFade = 1.0 - smoothstep(135.0, 310.0, terrainDist);
             float pArts = dot(vWorldPos.xz, vec2(0.996, 0.087)) * 0.85;
             float pAg = dot(vWorldPos.xz, vec2(0.087, 0.996)) * 0.85;
             float pPew = dot(vWorldPos.xz, vec2(0.866, 0.500)) * 0.85;
             float sArts = sin(pArts) * strataFade(pArts) * mArts;
             float sAg = sin(pAg) * strataFade(pAg) * mAg;
             float sPew = sin(pPew) * strataFade(pPew) * mPew;
             mowedStripe = clamp(sArts + sAg + sPew, -1.0, 1.0);
             vec2 rawMowerDir = vec2(-0.087, 0.996) * mArts + vec2(-0.996, 0.087) * mAg + vec2(-0.500, 0.866) * mPew;
             float mowerDirLen = length(rawMowerDir);
             if (mowerDirLen > 0.001) mowerDir = rawMowerDir / mowerDirLen;
             mowedWeight = mMask * mDistFade * turfMask * (1.0 - uSnowBlend) * (1.0 - 0.35 * wetAmount);
             diffuseColor.rgb *= 1.0 + mowedStripe * 0.045 * mowedWeight;
           }
           // Spring/summer meadow wildflower flecks outside mowed quads (6 Finger Lakes species in organic pockets)
           if (uSpringBloom > 0.005 && uSnowBlend < 0.05 && terrainDist < 55.0) {
             float meadowMask = (1.0 - mMask) * turfMask;
             float flwScale = 2.6;
             float flwFoot = terrainFoot * flwScale;
             float flwFade = (1.0 - smoothstep(26.0, 55.0, terrainDist))
               * (1.0 - smoothstep(0.16, 0.52, flwFoot))
               * (1.0 - smoothstep(0.01, 0.05, uSnowBlend));
             if (meadowMask > 0.005 && flwFade > 0.005) {
               float pocket = groundNoise(vWorldPos.xz * 0.075 + 6.3) * 0.62
                 + groundNoise(vWorldPos.xz * 0.19 - 4.1) * 0.38;
               float pocketMask = smoothstep(0.38, 0.74, pocket);
               vec2 flwUv = vWorldPos.xz * flwScale;
               vec2 flwCell = floor(flwUv);
               float h1 = groundHash(flwCell);
               float h2 = groundHash(flwCell + vec2(37.2, 17.9));
               float h3 = groundHash(flwCell + vec2(91.7, 63.1));
               vec2 flwCenter = vec2(0.24 + h2 * 0.52, 0.24 + h3 * 0.52);
               float dFlw = length(fract(flwUv) - flwCenter);
               float flwRad = mix(0.075, 0.155, h3);
               float flwAA = max(flwFoot * 0.85, 0.025);
               float flwDot = 1.0 - smoothstep(flwRad - flwAA, flwRad + flwAA, dFlw);
               float flwAppear = smoothstep(0.56 - pocketMask * 0.34, 0.88 - pocketMask * 0.20, h1) * pocketMask;
               float spPocket = groundNoise(vWorldPos.xz * 0.052 + 19.3) * 0.64
                 + groundNoise(vWorldPos.xz * 0.14 - 27.4) * 0.36;
               float spPick = clamp(spPocket * 0.78 + h2 * 0.22, 0.0, 1.0);
               vec3 flwWhite = ${glslColor('#f3f1e4')};
               vec3 flwYellow = ${glslColor('#f0c832')};
               vec3 flwViolet = ${glslColor('#a688d8')};
               vec3 flwRose = ${glslColor('#e38cae')};
               vec3 flwBlue = ${glslColor('#7aa8e8')};
               vec3 flwAmber = ${glslColor('#e8962e')};
               vec3 flwCol = spPick < 0.24 ? flwWhite
                 : (spPick < 0.44 ? flwYellow
                 : (spPick < 0.60 ? flwViolet
                 : (spPick < 0.74 ? flwRose
                 : (spPick < 0.87 ? flwBlue : flwAmber))));
               flwCol *= mix(vec3(1.0), vec3(0.76, 0.78, 0.80), wetAmount);
               diffuseColor.rgb = mix(diffuseColor.rgb, flwCol, flwDot * flwAppear * flwFade * meadowMask * uSpringBloom * 0.88);
             }
           }
           float mHoLibe = clamp(
             quadBoxMask(qPos, vec2(-68.0, 32.0), vec2(22.0, 148.0), 6.5)
             + quadBoxMask(qPos, vec2(-210.0, -110.0), vec2(-96.0, 110.0), 6.5),
             0.0, 1.0
           );
           // Spring fallen blossom petal micro-flecks in organic canopy-drip rings along quads, Ho Plaza, and Libe Slope
           if (uSpringBloom > 0.005 && uSnowBlend < 0.05 && terrainDist < 55.0) {
             float quadBlossomZone = clamp(mMask * 0.75 + mHoLibe * 0.72 + quadRim * 0.90 + borderZone * 0.60, 0.0, 1.0) * turfMask;
             float petalScale = 4.4;
             float petalFoot = terrainFoot * petalScale;
             float petalFade = (1.0 - smoothstep(24.0, 55.0, terrainDist))
               * (1.0 - smoothstep(0.14, 0.46, petalFoot))
               * (1.0 - smoothstep(0.01, 0.05, uSnowBlend));
             if (quadBlossomZone > 0.005 && petalFade > 0.005) {
               float canopyField = groundNoise(vWorldPos.xz * 0.068 + 14.7) * 0.64
                 + groundNoise(vWorldPos.xz * 0.165 - 8.3) * 0.36;
               float dripRing = smoothstep(0.36, 0.56, canopyField) * (1.0 - smoothstep(0.68, 0.88, canopyField) * 0.55);
               float dripCluster = smoothstep(0.34, 0.76, groundNoise(vWorldPos.xz * 0.24 + 31.2));
               float dripPocket = clamp(dripRing * (0.45 + 0.55 * dripCluster) + quadRim * dripCluster * 0.32, 0.0, 1.0);
               vec2 petalUv = vWorldPos.xz * petalScale;
               vec2 petalCell = floor(petalUv);
               float ph1 = groundHash(petalCell + vec2(13.4, 29.1));
               float ph2 = groundHash(petalCell + vec2(53.7, 11.3));
               float ph3 = groundHash(petalCell + vec2(87.9, 47.6));
               vec2 petalCenter = vec2(0.22 + ph2 * 0.56, 0.22 + ph3 * 0.56);
               float pAng = ph1 * 6.2831853;
               float pCos = cos(pAng);
               float pSin = sin(pAng);
               vec2 pRel = fract(petalUv) - petalCenter;
               vec2 pRot = vec2(pCos * pRel.x - pSin * pRel.y, pSin * pRel.x + pCos * pRel.y) * vec2(1.0, 1.55);
               float dPetal = length(pRot);
               float petalRad = mix(0.065, 0.135, ph3);
               float petalAA = max(petalFoot * 0.90, 0.024);
               float petalDot = 1.0 - smoothstep(petalRad - petalAA, petalRad + petalAA, dPetal);
               float petalAppear = smoothstep(0.58 - dripPocket * 0.36, 0.86 - dripPocket * 0.22, ph1) * dripPocket;
               float blossomPick = clamp(groundNoise(vWorldPos.xz * 0.085 - 22.6) * 0.72 + ph2 * 0.28, 0.0, 1.0);
               vec3 cherryBlush = ${glslColor('#f7d8e2')};
               vec3 magnoliaCream = ${glslColor('#fbf3e8')};
               vec3 dogwoodPink = ${glslColor('#f1bed0')};
               vec3 petalCol = blossomPick < 0.38 ? cherryBlush
                 : (blossomPick < 0.70 ? magnoliaCream : dogwoodPink);
               petalCol *= mix(vec3(1.0), vec3(0.74, 0.72, 0.76), wetAmount);
               diffuseColor.rgb = mix(diffuseColor.rgb, petalCol, petalDot * petalAppear * petalFade * quadBlossomZone * uSpringBloom * 0.84);
             }
           }
           // Wooded canopy floor damp humic mulch darkening (keeps manicured quads clean; masked by winter snow)
           float canopyZone = smoothstep(0.32, 0.78, groundNoise(vWorldPos.xz * 0.036 + 11.4) * 0.62 + vCliff * 0.48);
           float mulchCoarse = mix(0.5, groundNoise(vWorldPos.xz * 0.095 + 23.4), fMeso);
           float mulchFine = mix(0.5, groundNoise(vWorldPos.xz * 0.48 - 14.2), fMicro);
           float mulchNoise = clamp(mulchCoarse * 0.62 + mulchFine * 0.38, 0.0, 1.0);
           float mulchPatch = smoothstep(0.28, 0.76, mulchNoise);
           float quadCleanGuard = (1.0 - mMask * 0.78) * (1.0 - mHoLibe * 0.78);
           understoryMulch = clamp(canopyZone * mulchPatch * turfMask * quadCleanGuard * (1.0 - uSnowBlend), 0.0, 1.0);
           if (understoryMulch > 0.005) {
             vec3 mulchCol = mix(${glslColor('#33261b')}, ${glslColor('#453424')}, mulchNoise);
             mulchCol *= mix(vec3(1.0), vec3(0.64, 0.60, 0.56), wetAmount);
             diffuseColor.rgb = mix(diffuseColor.rgb, mulchCol, clamp(understoryMulch * (0.42 + 0.16 * wetAmount), 0.0, 0.62));
             diffuseColor.rgb *= 1.0 - understoryMulch * (0.08 + 0.10 * wetAmount);
           }
           // Autumn fallen maple leaf litter weighted toward wooded canopy zones and low-slope trail/path margins
           if (uAutumnLeafScatter > 0.005) {
             float edgeMargin = clamp((1.0 - mMask) * 0.72 + mMask * (1.0 - mMask) * 1.4, 0.0, 1.0);
             float slopeMargin = smoothstep(0.84, 0.94, rockUp) * (1.0 - smoothstep(0.955, 0.996, rockUp));
             float litterWeight = clamp(0.24 + 0.58 * canopyZone * edgeMargin + 0.32 * slopeMargin, 0.0, 1.0);
             float leafCoarse = groundNoise(vWorldPos.xz * 0.13 + 3.7) * 0.56
               + groundNoise(vWorldPos.xz * 0.42 + 19.2) * 0.44;
             float leafMicro = mix(0.5, groundNoise(vWorldPos.xz * 1.45 + 7.3), fMicro);
             float leafSpeck = smoothstep(0.49, 0.76, leafCoarse + (leafMicro - 0.5) * 0.28);
             float leafHue = groundNoise(vWorldPos.xz * 0.29 + 41.1);
             vec3 mapleCrimson = ${glslColor('#8f1d14')};
             vec3 mapleOrange = ${glslColor('#c44714')};
             vec3 mapleOchre = ${glslColor('#cf871f')};
             vec3 leafCol = leafHue < 0.45
               ? mix(mapleCrimson, mapleOrange, leafHue / 0.45)
               : mix(mapleOrange, mapleOchre, (leafHue - 0.45) / 0.55);
             leafCol *= mix(vec3(1.0), vec3(0.58, 0.54, 0.50), wetAmount);
             float leafBlend = leafSpeck * (0.34 + 0.46 * litterWeight) * uAutumnLeafScatter * turfMask;
             autumnLeafWeight = clamp(leafBlend, 0.0, 0.85);
             diffuseColor.rgb = mix(diffuseColor.rgb, leafCol, autumnLeafWeight);
           }
         }
         float puddle = 0.0;
         float porosityRim = 0.0;
         if (wetAmount > 0.005) {
           float macroDrain = groundNoise(vWorldPos.xz * 0.032 + 1.3) * 0.58
             + groundNoise(vWorldPos.xz * 0.075 + 9.4) * 0.42;
           float microPool = groundNoise(vWorldPos.xz * 0.21 + 17.3) * 0.62
             + groundNoise(vWorldPos.xz * 0.78 + 5.1) * 0.38;
           float dampField = macroDrain * 0.62 + microPool * 0.38;
           puddle = smoothstep(0.52, 0.71, dampField) * groundFlat;
           porosityRim = smoothstep(0.05, 0.18, puddle) * (1.0 - smoothstep(0.24, 0.38, puddle));
           diffuseColor.rgb *= 1.0 - wetAmount * (1.0 - rockMask) * (0.09 + 0.19 * porosityRim + 0.28 * puddle);
         }
         // fwidth-filtered curb-edge and asphalt-shoulder micro-wear (gutter silt, crushed bluestone grit, rain-wet capillary pooling)
         float tRoughDistFade = 1.0 - smoothstep(26.0, 55.0, terrainDist);
         float tGrainFade1 = (1.0 - smoothstep(0.06, 0.24, terrainFoot)) * tRoughDistFade;
         float tGrainFade2 = (1.0 - smoothstep(0.02, 0.10, terrainFoot)) * tRoughDistFade;
         float bankMask = smoothstep(0.75, 0.96, rockUp);
         float curbTransition = bankMask * (1.0 - smoothstep(0.96, 0.998, rockUp));
         float shoulderMask = clamp(borderZone + (walkwaySlope * 0.65 + curbTransition * 0.45) * (1.0 - rockMask) * (1.0 - uSnowBlend), 0.0, 1.0);
         float shoulderGrit = 0.5;
         float shoulderFleck = 0.0;
         float curbWetPool = 0.0;
         float curbLeafPool = 0.0;
         float slabApronMask = 0.0;
         float slabJointMask = 0.0;
         float slabJointWet = 0.0;
         float slabToneHash = 0.5;
         float bluestoneGlintMask = 0.0;
         if (shoulderMask > 0.005 && uSnowBlend < 0.99) {
           float sDryGate = 1.0 - uSnowBlend;
           float siltNoise = groundNoise(vWorldPos.xz * 0.52 + 6.4) * 0.58
             + mix(0.5, groundNoise(vWorldPos.xz * 2.4 - 11.2), tGrainFade1) * 0.42;
           float seamMask = clamp((walkwaySlope * 0.88 + curbTransition * 0.78) * (1.0 - rockMask), 0.0, 1.0) * sDryGate;
           float gutterSilt = smoothstep(0.28, 0.78, siltNoise) * seamMask;
           vec3 siltCol = ${glslColor('#2e2c26')} * mix(vec3(1.0), vec3(0.64, 0.66, 0.70), wetAmount);
           diffuseColor.rgb = mix(diffuseColor.rgb, siltCol, gutterSilt * (0.36 + 0.20 * wetAmount));
           diffuseColor.rgb *= 1.0 - seamMask * (0.15 + 0.16 * siltNoise) * sDryGate;
           float gCoarse = mix(0.5, groundNoise(vWorldPos.xz * 7.5 + 8.9), tGrainFade1);
           float gFine = mix(0.5, groundNoise(vWorldPos.xz * 19.5 - 3.4), tGrainFade2);
           shoulderGrit = clamp(gCoarse * 0.55 + gFine * 0.45, 0.0, 1.0);
           shoulderFleck = smoothstep(0.60, 0.86, gFine) * tGrainFade2;
           vec3 bluestoneChip = mix(${glslColor('#78828e')}, ${glslColor('#aaa89c')}, gCoarse);
           vec3 mineralDust = ${glslColor('#787162')};
           vec3 gritCol = mix(mineralDust, bluestoneChip, smoothstep(0.38, 0.74, gCoarse));
           gritCol *= mix(vec3(1.0), vec3(0.62, 0.65, 0.70), wetAmount);
           diffuseColor.rgb = mix(diffuseColor.rgb, gritCol, shoulderMask * (0.14 * tGrainFade1 + 0.42 * shoulderFleck) * sDryGate);
           if (uRainWet > 0.01) {
             float poolNoise = groundNoise(vWorldPos.xz * 0.36 + 14.7) * 0.60
               + mix(0.5, groundNoise(vWorldPos.xz * 1.65 - 3.8), tGrainFade1) * 0.40;
             curbWetPool = smoothstep(0.30, 0.72, poolNoise) * clamp(shoulderMask * 0.75 + seamMask * 0.65, 0.0, 1.0) * wetAmount;
             diffuseColor.rgb *= 1.0 - curbWetPool * 0.24;
           }
           // Feathered turf-to-bluestone blending, soil-thatch micro-AO & bluestone grit across Arts, Engineering, Ag Quads, Ho Plaza & Libe Slope
           float mPathArts = quadBoxMask(vWorldPos.xz, vec2(-40.0, -292.0), vec2(62.0, -32.0), 6.0);
           float mPathHo = quadBoxMask(vWorldPos.xz, vec2(-68.0, 32.0), vec2(22.0, 148.0), 6.0);
           float mPathLibe = quadBoxMask(vWorldPos.xz, vec2(-210.0, -110.0), vec2(-96.0, 110.0), 6.0);
           float mPathEng = quadBoxMask(vWorldPos.xz, vec2(22.0, 332.0), vec2(128.0, 405.0), 6.5);
           float mPathAg = quadBoxMask(vWorldPos.xz, vec2(458.0, -102.0), vec2(634.0, -62.0), 6.0);
           float manicuredPathZone = clamp(mPathArts + mPathHo + mPathLibe + mPathEng + mPathAg, 0.0, 1.0);
           float pathEdgeBand = clamp((walkwaySlope * 0.90 + curbTransition * 0.80 + borderZone * 0.28) * (1.0 - rockMask), 0.0, 1.0) * sDryGate;
           float pathEdgeFW = max(fwidth(pathEdgeBand), 0.02);
           if (manicuredPathZone > 0.005 && pathEdgeBand > 0.005) {
             float edgeBladeAA = (1.0 - smoothstep(0.05, 0.22, terrainFoot)) * (1.0 - smoothstep(24.0, 62.0, terrainDist));
             float edgeTuftAA = (1.0 - smoothstep(0.03, 0.14, terrainFoot)) * (1.0 - smoothstep(18.0, 48.0, terrainDist));
             float bladeCoarse = groundNoise(vWorldPos.xz * 2.2 + 5.1);
             float bladeMid = mix(0.5, groundNoise(vWorldPos.xz * 5.8 + 14.3), edgeBladeAA);
             float bladeFine = mix(0.5, groundNoise(vWorldPos.xz * 12.5 - 12.7), edgeTuftAA);
             float tuftField = bladeCoarse * 0.44 + bladeMid * 0.34 + bladeFine * 0.22;
             float tuftSoft = max(0.14, pathEdgeFW * 1.25);
             float bladeFeath = smoothstep(0.30 - tuftSoft * 0.35, 0.72 + tuftSoft * 0.35, tuftField + (pathEdgeBand - 0.5) * 0.22)
               * smoothstep(0.04, 0.32 + pathEdgeFW, pathEdgeBand) * manicuredPathZone;
             float thatchBand = smoothstep(0.14, 0.58 + pathEdgeFW, pathEdgeBand) * (1.0 - bladeFeath * 0.52) * manicuredPathZone;
             vec3 warmThatch = ${glslColor('#594c34')} * uSeasonTint * mix(vec3(1.0), vec3(0.66, 0.68, 0.70), wetAmount);
             diffuseColor.rgb = mix(diffuseColor.rgb, warmThatch, clamp(thatchBand * (0.22 + 0.16 * edgeBladeAA), 0.0, 0.42));
             diffuseColor.rgb *= 1.0 - thatchBand * (0.10 + 0.09 * edgeBladeAA) * (1.0 + 0.18 * wetAmount);
             // Subtle crushed-bluestone mineral grit feathering along the walkway rim
             float rimGritNoise = mix(0.5, groundNoise(vWorldPos.xz * 14.0 + 3.7), edgeTuftAA);
             float bluestoneRimBand = smoothstep(0.38, 0.86, pathEdgeBand + (rimGritNoise - 0.5) * 0.24)
               * (1.0 - bladeFeath * 0.72) * manicuredPathZone * edgeBladeAA;
             vec3 crushedBluestone = mix(${glslColor('#6c7682')}, ${glslColor('#989e9c')}, clamp(shoulderGrit * 0.55 + rimGritNoise * 0.45, 0.0, 1.0));
             crushedBluestone *= mix(vec3(1.0), vec3(0.62, 0.65, 0.71), wetAmount);
             diffuseColor.rgb = mix(diffuseColor.rgb, crushedBluestone, clamp(bluestoneRimBand * (0.20 + 0.18 * rimGritNoise), 0.0, 0.36));
             vec3 edgeTurfCol = mix(${glslColor('#486e36')}, ${glslColor('#618845')}, clamp(bladeMid * 0.55 + bladeFine * 0.45, 0.0, 1.0))
               * uSeasonTint * mix(vec3(1.0), vec3(0.70, 0.74, 0.73), wetAmount);
             diffuseColor.rgb = mix(diffuseColor.rgb, edgeTurfCol, clamp(bladeFeath * (0.28 + 0.24 * edgeBladeAA), 0.0, 0.52));
           }
           // Wind-swept autumn curb leaf-drift pools in sidewalk gutters and quad rim seams
           if (uAutumnLeafScatter > 0.005 && uSnowBlend < 0.85) {
             float eddyNoise = groundNoise(vWorldPos.xz * 0.14 + vec2(3.7, -8.2)) * 0.62
               + groundNoise(vWorldPos.xz * 0.38 - vec2(5.1, 2.9)) * 0.38;
             float gutterPocket = clamp(seamMask * 0.72 + curbTransition * 0.58 + walkwaySlope * 0.44, 0.0, 1.0)
               * (manicuredPathZone * 0.6 + 0.4);
             float eddyMask = smoothstep(0.30, 0.74, eddyNoise);
             float leafDriftDist = 1.0 - smoothstep(32.0, 72.0, terrainDist);
             float leafN0 = groundNoise(vWorldPos.xz * 0.38 + 11.4);
             float leafN1 = mix(0.5, groundNoise(vWorldPos.xz * 1.45 - 6.7), tGrainFade1);
             float leafN2 = mix(0.5, groundNoise(vWorldPos.xz * 4.2 + 19.3), tGrainFade2);
             float leafCluster = smoothstep(0.34, 0.78, leafN0 * 0.44 + leafN1 * 0.36 + leafN2 * 0.20);
             float leafSnowGate = smoothstep(0.85, 0.35, uSnowBlend);
             curbLeafPool = clamp(gutterPocket * eddyMask * leafCluster * uAutumnLeafScatter * leafSnowGate * leafDriftDist, 0.0, 0.92);
             if (curbLeafPool > 0.005) {
               vec3 cLeafCrimson = ${glslColor('#821b14')};
               vec3 cLeafOrange = ${glslColor('#bd4816')};
               vec3 cLeafOchre = ${glslColor('#c98820')};
               vec3 cLeafRusset = ${glslColor('#5c351e')};
               float cLeafHue = clamp(groundNoise(vWorldPos.xz * 0.62 + 27.5) * 0.65 + leafN1 * 0.35, 0.0, 1.0);
               vec3 cLeafCol = cLeafHue < 0.33
                 ? mix(cLeafCrimson, cLeafOrange, cLeafHue / 0.33)
                 : (cLeafHue < 0.66
                   ? mix(cLeafOrange, cLeafOchre, (cLeafHue - 0.33) / 0.33)
                   : mix(cLeafOchre, cLeafRusset, (cLeafHue - 0.66) / 0.34));
               float cLeafWet = clamp(max(wetAmount, curbWetPool * 1.15), 0.0, 1.0);
               cLeafCol *= mix(vec3(1.0), vec3(0.52, 0.46, 0.41), cLeafWet);
               diffuseColor.rgb = mix(diffuseColor.rgb, cLeafCol, clamp(curbLeafPool * 0.86, 0.0, 0.86));
             }
           }
           // Subtle fwidth-anti-aliased concrete sidewalk slab-joint & curb-apron expansion seams
           float apronZone = clamp(
             (walkwaySlope * 0.78 + curbTransition * 0.72) * (0.55 + 0.45 * manicuredPathZone)
             + shoulderMask * manicuredPathZone * 0.42,
             0.0, 1.0
           ) * (1.0 - rockMask) * sDryGate;
           if (apronZone > 0.005 && tRoughDistFade > 0.005) {
             vec2 slabSlopeXZ = vWorldNormal.xz;
             float slabSlopeLen = length(slabSlopeXZ);
             vec2 slabAcrossDir = slabSlopeLen > 0.005 ? (slabSlopeXZ / slabSlopeLen) : vec2(0.84, 0.54);
             vec2 slabAlongDir = vec2(-slabAcrossDir.y, slabAcrossDir.x);
             float slabAlong = dot(vWorldPos.xz, slabAlongDir);
             float slabAcross = dot(vWorldPos.xz, slabAcrossDir);
             float slabFootFade = 1.0 - smoothstep(0.05, 0.22, terrainFoot);
             float slabCell = slabAlong / 1.8;
             float slabPhase = slabCell * 6.2831853;
             float fwTrans = max(fwidth(slabCell), 0.003);
             float slabJointAA = strataFade(slabPhase * 2.0) * tRoughDistFade * slabFootFade * (1.0 - smoothstep(0.06, 0.18, fwTrans));
             float distTrans = abs(fract(slabCell + 0.5) - 0.5);
             float transJoint = (1.0 - smoothstep(max(0.0, 0.011 - fwTrans * 0.75), 0.011 + fwTrans * 1.35, distTrans)) * slabJointAA;
             float curbCell = slabAcross / 1.6;
             float curbPhase = curbCell * 6.2831853;
             float fwLong = max(fwidth(curbCell), 0.003);
             float curbSeamAA = strataFade(curbPhase * 2.0) * tRoughDistFade * slabFootFade * (1.0 - smoothstep(0.06, 0.18, fwLong));
             float distLong = abs(fract(curbCell + 0.5) - 0.5);
             float longSeam = (1.0 - smoothstep(max(0.0, 0.010 - fwLong * 0.75), 0.010 + fwLong * 1.35, distLong)) * curbSeamAA * (0.45 + 0.55 * curbTransition);
             slabApronMask = apronZone * tRoughDistFade;
             slabJointMask = clamp(max(transJoint, longSeam * 0.85), 0.0, 1.0) * slabApronMask;
             vec2 slabId = vec2(floor(slabCell), floor(curbCell));
             slabToneHash = groundHash(slabId + vec2(13.7, -9.3));
             float slabToneWeight = clamp(slabApronMask * manicuredPathZone * (1.0 - slabJointMask), 0.0, 1.0);
             if (slabToneWeight > 0.005) {
               vec3 bsSlate = ${glslColor('#667382')};
               vec3 bsBuff = ${glslColor('#8e897b')};
               vec3 bsOchre = ${glslColor('#8c7d6b')};
               vec3 bsPale = ${glslColor('#7f8a96')};
               vec3 bsTone = slabToneHash < 0.33
                 ? mix(bsSlate, bsBuff, slabToneHash / 0.33)
                 : (slabToneHash < 0.66
                   ? mix(bsBuff, bsOchre, (slabToneHash - 0.33) / 0.33)
                   : mix(bsOchre, bsPale, (slabToneHash - 0.66) / 0.34));
               bsTone *= mix(vec3(1.0), vec3(0.68, 0.71, 0.76), wetAmount);
               float bsMix = clamp((0.08 + 0.04 * groundHash(slabId + vec2(4.1, 19.7))) * slabToneWeight, 0.0, 0.14);
               diffuseColor.rgb = mix(diffuseColor.rgb, bsTone, bsMix);
               bluestoneGlintMask = slabApronMask * (1.0 - slabJointMask) * tGrainFade2 * (1.0 - uSnowBlend);
             }
             diffuseColor.rgb *= 1.0 - slabJointMask * (0.08 + 0.04 * wetAmount);
             if (wetAmount > 0.01) {
               float jointPoolNoise = groundNoise(vWorldPos.xz * 1.15 + 7.4);
               slabJointWet = slabJointMask * wetAmount * (0.55 + 0.45 * jointPoolNoise);
               diffuseColor.rgb *= 1.0 - slabJointWet * 0.14;
             }
           }
         }
         // Subtle fwidth-filtered step-edge contrast where steep gorge cliff rock meets flat trail shoulders
         float cliffShoulderEdge = rockMask * (1.0 - rockMask) * 4.0 * clamp(curbTransition * 0.85 + shoulderMask * 0.65, 0.0, 1.0) * (1.0 - uSnowBlend);
         float stepEdgeAA = (1.0 - smoothstep(0.08, 0.30, terrainFoot)) * (1.0 - smoothstep(32.0, 72.0, terrainDist));
         if (cliffShoulderEdge > 0.005 && stepEdgeAA > 0.005) {
           float edgeShadow = smoothstep(0.22, 0.60, rockMask) * (1.0 - smoothstep(0.60, 0.90, rockMask));
           float edgeLip = smoothstep(0.54, 0.88, rockMask) * max(dot(normalize(vWorldNormal), normalize(uSunDir)), 0.0);
           diffuseColor.rgb *= 1.0 - edgeShadow * cliffShoulderEdge * stepEdgeAA * 0.22;
           diffuseColor.rgb += vec3(0.085, 0.092, 0.098) * edgeLip * cliffShoulderEdge * stepEdgeAA * (1.0 - wetAmount * 0.45);
         }
         // Rain-wet roadside shoulder wheel-track and tire-runoff specular channels (fwidth anti-aliased)
         float wheelTrackBand = 0.0;
         float wheelTrackEdge = 0.0;
         float trackZone = clamp(shoulderMask * 0.72 + curbTransition * 0.62 + walkwaySlope * 0.52, 0.0, 1.0)
           * (1.0 - rockMask) * (1.0 - uSnowBlend);
         if (wetAmount > 0.01 && trackZone > 0.005) {
           vec2 slopeXZ = vWorldNormal.xz;
           float slopeLen = length(slopeXZ);
           vec2 acrossDir = slopeLen > 0.005 ? (slopeXZ / slopeLen) : vec2(0.84, 0.54);
           vec2 alongDir = vec2(-acrossDir.y, acrossDir.x);
           float trackWarp = (groundNoise(vWorldPos.xz * 0.095 + 3.2) - 0.5) * 1.15
             + (groundNoise(vWorldPos.xz * 0.24 - 7.8) - 0.5) * 0.35;
           float acrossCoord = dot(vWorldPos.xz, acrossDir) + trackWarp;
           float alongCoord = dot(vWorldPos.xz, alongDir);
           float laneCoord = acrossCoord * 0.28;
           float trackAA = strataFade(laneCoord * 6.2831853 * 4.0) * (1.0 - smoothstep(28.0, 95.0, terrainDist));
           if (trackAA > 0.005) {
             float lanePos = fract(laneCoord + 0.5) - 0.5;
             float trackFoot = max(fwidth(laneCoord), 0.002);
             float trackHalfW = 0.095;
             float trackOff = 0.22;
             float dA = abs(lanePos - trackOff);
             float dB = abs(lanePos + trackOff);
             float chA = 1.0 - smoothstep(trackHalfW - trackFoot * 1.4, trackHalfW + trackFoot * 1.4, dA);
             float chB = 1.0 - smoothstep(trackHalfW - trackFoot * 1.4, trackHalfW + trackFoot * 1.4, dB);
             float rutPool = smoothstep(0.24, 0.76, groundNoise(vec2(alongCoord * 0.14, acrossCoord * 0.45) + 12.1));
             wheelTrackBand = clamp(max(chA, chB), 0.0, 1.0) * (0.48 + 0.52 * rutPool) * trackZone * wetAmount * trackAA;
             float edgeA = smoothstep(trackHalfW * 0.85, trackHalfW * 1.55, dA) * (1.0 - smoothstep(trackHalfW * 1.55, trackHalfW * 2.6, dA));
             float edgeB = smoothstep(trackHalfW * 0.85, trackHalfW * 1.55, dB) * (1.0 - smoothstep(trackHalfW * 1.55, trackHalfW * 2.6, dB));
             wheelTrackEdge = clamp(max(edgeA, edgeB), 0.0, 1.0) * trackZone * wetAmount * trackAA;
             vec3 compactedSilt = ${glslColor('#3a3730')} * vec3(0.70, 0.72, 0.75);
             diffuseColor.rgb = mix(diffuseColor.rgb, compactedSilt, wheelTrackEdge * 0.18);
             diffuseColor.rgb *= 1.0 - wheelTrackBand * 0.22 - wheelTrackEdge * 0.10;
           }
         }
         // Dark capillary-rise wet stone/bank rim within 0..2.4m (albedo) and 0..3.0m (roughness) of Beebe Lake & gorge waterlines
         float rimReach = 2.4 + 0.60 * wetAmount + (rimNoise - 0.5) * 0.70;
         float capillaryRim = (1.0 - smoothstep(0.18, max(0.65, rimReach), waterDistM)) * (1.0 - uSnowBlend * 0.88);
         float capillaryRoughRim = (1.0 - smoothstep(0.0, max(1.0, 3.0 + 0.45 * wetAmount + (rimNoise - 0.5) * 0.65), waterDistM))
           * (1.0 - uSnowBlend * 0.82);
         if (capillaryRim > 0.005) {
           float rimDarken = mix(0.28, 0.46, clamp((1.0 - smoothstep(0.0, 1.6, waterDistM)) * 0.65 + rockMask * 0.35, 0.0, 1.0));
           diffuseColor.rgb *= mix(vec3(1.0), vec3(1.0 - rimDarken * 1.04, 1.0 - rimDarken, 1.0 - rimDarken * 0.92), capillaryRim);
         }
         // Sparkling winter hoarfrost / frozen-spray shoreline rim along Beebe Lake & gorge banks
         float hoarfrostRim = 0.0;
         if (uSnowBlend > 0.20) {
           float frostReach = 2.6 + (rimNoise - 0.5) * 0.75;
           float frostBand = 1.0 - smoothstep(0.15, max(0.65, frostReach), waterDistM);
           float frostCrystal = mix(0.5, groundNoise(vWorldPos.xz * 2.8 + 14.2), fMicro);
           hoarfrostRim = frostBand * smoothstep(0.20, 0.65, uSnowBlend) * (0.65 + 0.35 * frostCrystal);
           if (hoarfrostRim > 0.005) {
             vec3 frostCol = mix(${glslColor('#c8dff2')}, ${glslColor('#dce9f5')}, frostCrystal);
             diffuseColor.rgb = mix(diffuseColor.rgb, frostCol, clamp(hoarfrostRim * 0.76, 0.0, 0.82));
           }
         }
         float microSmooth = clamp((1.0 - microRough) * (1.0 - rockMask * 0.35) + puddle * 0.45 + rockMask * 0.18 + capillaryRim * 0.36, 0.0, 1.0);
         float snowCrest = 0.0;
         float driftEdgeMask = 0.0;
         float snowEdgePowder = 0.0;
         if (uSnowBlend > 0.005) {
           vec2 sWind = vec2(0.82, 0.57);
           vec2 sCross = vec2(-0.57, 0.82);
           float uAlong = dot(vWorldPos.xz, sWind);
           float uAcross = dot(vWorldPos.xz, sCross);
           float sWarp = groundNoise(vWorldPos.xz * 0.045 + 4.2) * 3.2;
           float ridgePhase = uAcross * 0.34 + sWarp + sin(uAlong * 0.085) * 1.1;
           float finePhase = uAcross * 0.88 - uAlong * 0.14 + sWarp * 0.7;
           float sastrugi = sin(ridgePhase) * strataFade(ridgePhase) * 0.62
             + sin(finePhase) * strataFade(finePhase) * 0.38;
           // fwidth-safe multi-octave wind-feathered snow-drift edge along walkways and quad rims
           float rawDriftEdge = clamp(walkwaySlope * 0.85 + curbTransition * 0.72 + quadRim * 0.55, 0.0, 1.0);
           float edgeFeatherF1 = 1.0 - smoothstep(0.35, 1.35, terrainFoot * 0.14);
           float edgeFeatherF2 = 1.0 - smoothstep(0.35, 1.35, terrainFoot * 0.48);
           float edgeWindLow = mix(0.5, groundNoise(vec2(uAlong * 0.085, uAcross * 0.16) + 7.4), edgeFeatherF1);
           float edgeWindMid = mix(0.5, groundNoise(vec2(uAlong * 0.28, uAcross * 0.52) - 11.8), edgeFeatherF2);
           float edgeWindNoise = edgeWindLow * 0.62 + edgeWindMid * 0.38;
           float edgeSoftW = max(0.18, fwidth(rawDriftEdge) * 1.4);
           driftEdgeMask = smoothstep(0.06, 0.06 + edgeSoftW + 0.52, rawDriftEdge + (edgeWindNoise - 0.5) * 0.38)
             * bankMask * (1.0 - rockMask * 0.75);
           float bankDrift = (edgeWindNoise - 0.36) * (0.45 * curbTransition + 0.95 * driftEdgeMask);
           float driftField = clamp(sastrugi * 0.62 + bankDrift, -1.0, 1.0);
           float sunFace = clamp(dot(normalize(vWorldNormal), normalize(uSunDir)), 0.0, 1.0);
           snowCrest = smoothstep(-0.28, 0.70, driftField + (sunFace - 0.35) * 0.58 + driftEdgeMask * (edgeWindLow - 0.42) * 0.45);
           float leeTrough = clamp((1.0 - snowCrest) * (0.45 + 0.55 * driftEdgeMask), 0.0, 1.0);
           snowEdgePowder = smoothstep(0.18, 0.82, snowCrest * 0.72 + edgeWindNoise * 0.28);
           vec3 snowTroughCol = ${glslColor('#b8cfe6')};
           vec3 snowCrestCol = ${glslColor('#f5f8fc')};
           vec3 driftTint = mix(snowTroughCol, snowCrestCol, snowCrest);
           float driftBlend = clamp((0.28 + 0.36 * driftEdgeMask + 0.12 * leeTrough) * uSnowBlend * bankMask, 0.0, 0.72);
           diffuseColor.rgb = mix(diffuseColor.rgb, driftTint, driftBlend);
           diffuseColor.rgb *= 1.0 + (driftField * 0.055 - 0.015 * leeTrough) * uSnowBlend * (groundFlat * 0.85 + driftEdgeMask * 0.15);
         }`
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float tBaseRough = mix(0.86, 0.96, microRough);
         // Exposed Devonian bluestone/shale bedding faces, cleavage facets & deeply matte crevices on steep cliff rockMask
         float rockFacetMask = 0.0;
         float rockRecessMask = 0.0;
         if (rockMask > 0.005) {
           float rFoot = max(terrainFoot, fwidth(vWorldPos.y));
           float rFade1 = (1.0 - smoothstep(0.05, 0.22, rFoot)) * tRoughDistFade;
           float rFade2 = (1.0 - smoothstep(0.02, 0.09, rFoot)) * tRoughDistFade;
           vec2 rGrainUv = vWorldPos.xz + vec2(vWorldPos.y * 0.68, -vWorldPos.y * 0.44);
           float rGrain1 = mix(0.5, groundNoise(rGrainUv * 6.5 + 3.1), rFade1);
           float rGrain2 = mix(0.5, groundNoise(rGrainUv * 18.0 - 5.7), rFade2);
           float rFleck = smoothstep(0.62, 0.86, rGrain2) * rFade2;
           rockRecessMask = clamp(rockCrevMask * 0.95 + rockUndercutMask * 0.88, 0.0, 1.0);
           float rCleavedFace = clamp(max(rFleck * 0.88, rockLedgeMask * (0.62 + 0.38 * rFade1)), 0.0, 1.0) * (1.0 - rockRecessMask * 0.85);
           float rStoneRough = mix(0.78, 0.92, rGrain1 * 0.60 + rGrain2 * 0.40);
           rStoneRough = mix(rStoneRough, mix(0.40, 0.64, rGrain1 * 0.65 + (1.0 - rFleck) * 0.35), rCleavedFace * 0.88);
           rStoneRough = mix(rStoneRough, mix(0.94, 0.98, rGrain1), rockRecessMask * 0.95);
           tBaseRough = mix(tBaseRough, rStoneRough, rockMask);
           rockFacetMask = clamp((rCleavedFace * 0.90 + smoothstep(0.56, 0.86, rockUp) * 0.42 * (1.0 - rockRecessMask)) * (0.35 + 0.65 * rFade1), 0.0, 1.0) * rockMask;
         }
         // Compacted path / asphalt-edge gravel shoulders (borderZone, walkwaySlope, curbTransition)
         if (shoulderMask > 0.005) {
           float gRough = mix(0.86, 0.97, shoulderGrit);
           gRough = mix(gRough, mix(0.34, 0.50, shoulderGrit), shoulderFleck * 0.88);
           tBaseRough = mix(tBaseRough, gRough, shoulderMask * 0.90);
         }
         // Broom-finished concrete & Devonian bluestone walkway/sidewalk shoulder aprons (0.76..0.84 +/- 0.06 per slab) vs matte slab-joint crevices (0.95..0.98)
         if (slabApronMask > 0.005) {
           float slabRoughJitter = (slabToneHash - 0.5) * 0.12;
           float broomRough = clamp(mix(0.76, 0.84, shoulderGrit) + slabRoughJitter, 0.68, 0.92);
           tBaseRough = mix(tBaseRough, broomRough, slabApronMask * 0.72);
         }
         if (slabJointMask > 0.005) {
           float jointRough = mix(0.95, 0.98, shoulderGrit);
           tBaseRough = mix(tBaseRough, jointRough, clamp(slabJointMask * 0.92, 0.0, 0.95));
         }
         if (understoryMulch > 0.005) {
           float dryMulchRough = mix(0.92, 0.96, microRough);
           tBaseRough = mix(tBaseRough, dryMulchRough, understoryMulch * 0.85);
         }
         if (cliffWaterBlend > 0.005) {
           float talusRough = mix(0.76, 0.88, cliffWaterNoise);
           tBaseRough = mix(tBaseRough, talusRough, cliffWaterBlend * 0.65);
         }
         float capillaryWetMask = max(capillaryRim * 0.84, capillaryRoughRim * 0.68);
         float tWetMask = clamp(max(max(max(wetAmount * (0.55 + 0.45 * puddle), capillaryWetMask), curbWetPool * 0.92), slabJointWet * 0.88), 0.0, 1.0);
         float tWetRough = mix(0.34, 0.12, clamp(puddle * wetAmount + capillaryRim * 0.48 + capillaryRoughRim * 0.24 + curbWetPool * 0.68 + slabJointWet * 0.55, 0.0, 1.0));
         roughnessFactor = mix(tBaseRough, tWetRough, tWetMask);
         if (understoryMulch > 0.005 && wetAmount > 0.005) {
           float humicRough = mix(0.56, 0.44, clamp(wetAmount * (0.65 + 0.35 * puddle), 0.0, 1.0));
           roughnessFactor = mix(roughnessFactor, humicRough, clamp(understoryMulch * wetAmount * (1.0 - puddle * 0.55) * 0.85, 0.0, 0.85));
         }
         float wetStoneApron = clamp(rockFacetMask * 0.72 + slabApronMask * (1.0 - slabJointMask) * 0.65, 0.0, 1.0) * wetAmount;
         if (wetStoneApron > 0.005) {
           roughnessFactor = mix(roughnessFactor, mix(0.18, 0.10, clamp(rockFacetMask + curbWetPool * 0.6, 0.0, 1.0)), wetStoneApron * 0.72);
         }
         if (curbLeafPool > 0.005) {
           float leafWetness = clamp(max(wetAmount * 0.85, curbWetPool * 1.15), 0.0, 1.0);
           float leafRough = mix(0.88, 0.42, leafWetness);
           roughnessFactor = mix(roughnessFactor, leafRough, clamp(curbLeafPool * 0.85, 0.0, 0.88));
         }
         if (rockMask > 0.005 && uSnowBlend < 0.99) {
           float rockWetDrive = clamp(max(wetAmount, rockSeepMask * (0.58 + 0.38 * wetAmount)), 0.0, 1.0) * (1.0 - uSnowBlend);
           if (rockWetDrive > 0.005) {
             float rWetFaceRough = mix(0.24, 0.10, clamp(rockFacetMask + rockLedgeMask * 0.55 + rockSeepMask * 0.35, 0.0, 1.0));
             roughnessFactor = mix(
               roughnessFactor,
               rWetFaceRough,
               rockWetDrive * rockMask * (1.0 - rockRecessMask * 0.92) * (0.55 + 0.45 * clamp(rockLedgeMask + rockFacetMask, 0.0, 1.0))
             );
           }
           if (rockRecessMask > 0.005) {
             float rRecessTarget = mix(0.96, 0.88, rockWetDrive * 0.65);
             roughnessFactor = mix(roughnessFactor, max(roughnessFactor, rRecessTarget), rockRecessMask * rockMask * (1.0 - cliffIceMask * 0.85));
           }
         }
         if (waterfallSprayMask > 0.005) {
           float sprayRough = mix(0.48, 0.34, clamp(wfSpray * (1.0 - cliffMossMask * 0.45), 0.0, 1.0));
           roughnessFactor = mix(roughnessFactor, min(roughnessFactor, sprayRough), clamp(waterfallSprayMask * 0.88, 0.0, 0.92));
         }
         if (wheelTrackBand > 0.005) {
           roughnessFactor = mix(roughnessFactor, 0.07, clamp(wheelTrackBand * 0.92, 0.0, 0.95));
         }
         if (hoarfrostRim > 0.005) {
           roughnessFactor = mix(roughnessFactor, 0.38, hoarfrostRim * 0.65);
         }
         if (cliffIceMask > 0.005) {
           float iceRough = mix(0.32, 0.14, clamp(cliffIcicleMask * 1.2, 0.0, 1.0));
           roughnessFactor = mix(roughnessFactor, min(roughnessFactor, iceRough), clamp(cliffIceMask * 0.72, 0.0, 0.78));
         }
         if (uSnowBlend > 0.005 && driftEdgeMask > 0.005) {
           float slushToPowder = smoothstep(0.14, 0.86, driftEdgeMask * 0.55 + snowEdgePowder * 0.45);
           float snowEdgeRough = mix(0.50, 0.84, slushToPowder);
           roughnessFactor = mix(roughnessFactor, snowEdgeRough, clamp(driftEdgeMask * uSnowBlend * 0.78, 0.0, 0.82));
         }
         roughnessFactor = clamp(roughnessFactor, 0.04, 1.0);`
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float directLit = smoothstep(0.01, 0.16, dot(reflectedLight.directDiffuse, vec3(0.3333)));
         vec3 wV = normalize(cameraPosition - vWorldPos);
         vec3 wN = normalize(vWorldNormal);
         vec3 baseWN = wN;
         vec3 tSunDirW = normalize(uSunDir);
         if (turfMicroFade > 0.005 || mowedWeight > 0.005) {
           vec2 microTilt = turfMicroGrad;
           if (mowedWeight > 0.005) {
             microTilt += mowerDir * (0.16 * mowedStripe * mowedWeight * (1.0 - wetAmount * 0.60));
           }
           wN = normalize(wN + vec3(-microTilt.x, 0.0, -microTilt.y));
         }
         float wNdotH = max(dot(wN, normalize(tSunDirW + wV)), 0.0);
         float specExp = mix(14.0, 44.0, microSmooth);
         if (uSnowBlend < 0.99) {
           if (turfMicroFade > 0.005) {
             float baseSunN = max(dot(baseWN, tSunDirW), 0.0);
             float microSunN = max(dot(wN, tSunDirW), 0.0);
             float wrapDelta = clamp((microSunN - baseSunN) * 0.55, -0.14, 0.18);
             outgoingLight *= 1.0 + wrapDelta * turfMicroFade * (0.35 + 0.65 * directLit) * (1.0 - wetAmount * 0.55);
           }
           float clearGradeWeight = (1.0 - uSnowBlend) * (1.0 - wetAmount * 0.7);
           outgoingLight *= mix(vec3(1.0), mix(vec3(0.92, 0.96, 1.04), vec3(1.04, 1.02, 0.97), directLit), clearGradeWeight);
           float dryGrazing = pow(1.0 - max(dot(wN, wV), 0.0), 3.6);
           float dryWeight = (1.0 - uSnowBlend) * (1.0 - wetAmount * 0.85);
           outgoingLight += uSkySheen * dryGrazing * (0.025 + 0.055 * microSmooth) * dryWeight;
           outgoingLight += mix(uSkySheen, vec3(1.0), 0.42) * pow(wNdotH, specExp)
             * (0.02 + 0.055 * microSmooth) * (0.25 + 0.75 * directLit) * dryWeight;
           if (mowedWeight > 0.005) {
             float vXZLen = length(wV.xz);
             vec2 vXZDir = vXZLen > 0.001 ? (wV.xz / vXZLen) : vec2(0.0);
             float sXZLen = length(tSunDirW.xz);
             vec2 sXZDir = sXZLen > 0.001 ? (tSunDirW.xz / sXZLen) : vec2(0.0);
             float viewAlongMow = dot(vXZDir, mowerDir) * mowedStripe;
             float sunAlongMow = dot(sXZDir, mowerDir) * mowedStripe;
             float mowAniso = 0.5 + 0.5 * clamp(viewAlongMow * 0.65 + sunAlongMow * 0.35, -1.0, 1.0);
             outgoingLight += mix(uSkySheen, vec3(1.0, 0.98, 0.92), 0.38) * dryGrazing
               * (0.38 + 0.62 * mowAniso) * mowedWeight * 0.042 * (0.35 + 0.65 * directLit) * dryWeight;
             outgoingLight += mix(uSkySheen, vec3(1.0, 0.97, 0.88), 0.55) * pow(wNdotH, 22.0)
               * (0.40 + 0.60 * mowAniso) * mowedWeight * 0.036 * (0.30 + 0.70 * directLit) * dryWeight;
           }
           if (autumnLeafWeight > 0.01) {
             outgoingLight += vec3(0.95, 0.64, 0.34) * pow(wNdotH, 24.0)
               * autumnLeafWeight * 0.055 * (0.30 + 0.70 * directLit) * dryWeight;
           }
           if (bluestoneGlintMask > 0.005) {
             float bsSunDot = max(dot(baseWN, tSunDirW), 0.0);
             if (bsSunDot > 0.01) {
               vec2 micaUv = vWorldPos.xz * 13.5;
               float micaFoot = terrainFoot * 13.5;
               float micaAA = (1.0 - smoothstep(0.28, 0.95, micaFoot)) * (1.0 - smoothstep(18.0, 46.0, terrainDist));
               if (micaAA > 0.005) {
                 vec2 micaCell = floor(micaUv);
                 float micaSeed = groundHash(micaCell + vec2(7.3, 21.9));
                 float micaDot = 1.0 - smoothstep(0.10, 0.36, length(fract(micaUv) - 0.5));
                 float micaAngle = 0.5 + 0.5 * sin(micaSeed * 197.0 + dot(wV, vec3(29.0, 17.0, 23.0)));
                 float micaSpark = smoothstep(0.84, 0.985, micaSeed) * micaDot * micaAngle * pow(wNdotH, 36.0);
                 float bsDryGate = (1.0 - wetAmount * 0.7) * (1.0 - uSnowBlend);
                 outgoingLight += vec3(0.95, 0.94, 0.89) * micaSpark * bsSunDot * bsDryGate * bluestoneGlintMask * micaAA * (0.35 + 0.65 * directLit) * 0.42;
               }
             }
           }
         }
         if (waterfallSprayMask > 0.005) {
           float sprayNdotV = max(dot(wN, wV), 0.0);
           float sprayFresnel = 0.03 + 0.97 * pow(1.0 - sprayNdotV, 4.2);
           float spraySheenScale = (1.0 - cliffMossMask * 0.55) * (1.0 - wetAmount * 0.45);
           vec3 sprayHorizon = mix(uSkySheen, uHorizonColor, smoothstep(0.20, 0.88, sprayFresnel));
           outgoingLight += sprayHorizon * pow(1.0 - sprayNdotV, 3.0) * 0.16 * waterfallSprayMask * spraySheenScale;
           float spraySpec = pow(wNdotH, 48.0) * 0.42 + pow(wNdotH, 18.0) * 0.18;
           outgoingLight += mix(sprayHorizon, vec3(1.0, 0.98, 0.95), 0.42) * spraySpec * (0.35 + 0.65 * directLit)
             * waterfallSprayMask * spraySheenScale * (0.55 + 0.45 * uWetSheenStrength);
         }
         if (capillaryRim > 0.005) {
           float capNdotV = max(dot(wN, wV), 0.0);
           float capFresnel = 0.03 + 0.97 * pow(1.0 - capNdotV, 4.4);
           vec3 capHorizon = mix(uSkySheen, uHorizonColor, smoothstep(0.18, 0.86, capFresnel));
           float capSheenBoost = 1.0 - wetAmount * 0.45;
           outgoingLight = mix(outgoingLight, capHorizon * (0.78 + 0.24 * directLit), clamp(capFresnel * capillaryRim * 0.34 * capSheenBoost, 0.0, 0.38));
           outgoingLight += capHorizon * pow(1.0 - capNdotV, 3.0) * (0.16 + 0.14 * rockMask) * capillaryRim * capSheenBoost;
           float capSpec = pow(wNdotH, 72.0) * 0.52 + pow(wNdotH, 26.0) * 0.22;
           outgoingLight += mix(capHorizon, vec3(1.0, 0.98, 0.94), 0.45) * capSpec * (0.35 + 0.65 * directLit)
             * capillaryRim * (0.55 + 0.45 * uWetSheenStrength) * capSheenBoost;
         }
         if (hoarfrostRim > 0.005) {
           float frostNdotV = max(dot(wN, wV), 0.0);
           float frostGrazing = pow(1.0 - frostNdotV, 3.2);
           float frostSpec = pow(wNdotH, 64.0) * 0.55 + pow(wNdotH, 24.0) * 0.22;
           outgoingLight += mix(vec3(0.84, 0.93, 1.0), uSkySheen, 0.35) * frostGrazing * hoarfrostRim * 0.22;
           outgoingLight += vec3(0.90, 0.96, 1.0) * frostSpec * (0.35 + 0.65 * directLit) * hoarfrostRim * 0.42;
         }
         if (cliffIceMask > 0.005 && terrainDist < 120.0) {
           float cIceDistFade = 1.0 - smoothstep(65.0, 120.0, terrainDist);
           float cIceNdotV = max(dot(wN, wV), 0.0);
           float cIceFresnel = pow(1.0 - cIceNdotV, 3.4);
           float cIceGlint = pow(wNdotH, 84.0) * (0.55 + 0.85 * cliffIcicleMask) + pow(wNdotH, 32.0) * 0.20;
           vec3 cIceTint = mix(vec3(0.78, 0.90, 1.0), uSkySheen, 0.30);
           outgoingLight += cIceTint * cIceFresnel * (0.18 + 0.16 * cliffIcicleMask) * cliffIceMask * cIceDistFade;
           outgoingLight += vec3(0.92, 0.97, 1.0) * cIceGlint * directLit * (0.42 + 0.48 * cliffIcicleMask) * cliffIceMask * cIceDistFade;
         }
         if (wetAmount > 0.005 || uSnowBlend > 0.005) {
           if (wetAmount > 0.005) {
             float ripDistFade = 1.0 - smoothstep(26.0, 92.0, terrainDist);
             if (puddle > 0.04 && uRainActive > 0.01 && ripDistFade > 0.01) {
               vec2 pRip = terrainRainRings(vWorldPos.xz, 0.85, 1.25, terrainFoot);
               pRip += terrainRainRings(vWorldPos.xz + vec2(3.7, 1.9), 0.48, 0.92, terrainFoot) * 0.85;
               pRip += terrainRainRings(vWorldPos.xz + vec2(8.1, 5.3), 0.26, 0.65, terrainFoot) * 0.55;
               wN = normalize(wN + vec3(pRip.x, 0.0, pRip.y) * 0.34 * puddle * uRainActive * ripDistFade);
               wNdotH = max(dot(wN, normalize(normalize(uSunDir) + wV)), 0.0);
             }
             float wNdotV = max(dot(wN, wV), 0.0);
             float schlickFresnel = 0.02 + 0.98 * pow(1.0 - wNdotV, 4.5);
             float dampGrazing = pow(1.0 - wNdotV, 3.2);
             vec3 mirrorHorizon = mix(uSkySheen, uHorizonColor, smoothstep(0.18, 0.88, schlickFresnel));
             float cliffCrev = rockMask > 0.01
               ? smoothstep(0.76, 0.98, abs(sin((vWorldPos.y + vWorldPos.x * 0.012 - vWorldPos.z * 0.008) * 2.1)))
               : 0.0;
             float dampFilm = (0.11 + 0.10 * porosityRim + 0.18 * curbWetPool + 0.22 * wheelTrackBand + (0.14 + 0.24 * cliffCrev) * rockMask) * (0.85 + 0.30 * microSmooth);
             float wetMirrorMask = max(max(puddle * wetAmount, curbWetPool * 0.86), wheelTrackBand * 0.94);
             outgoingLight = mix(outgoingLight, mirrorHorizon * (0.82 + 0.24 * directLit), clamp(schlickFresnel * wetMirrorMask * 0.72, 0.0, 0.76));
             outgoingLight += mirrorHorizon * dampGrazing * dampFilm * wetAmount;
             float puddleSpec = pow(wNdotH, 96.0) * max(puddle, curbWetPool * 0.88) * 1.15;
             float trackSpec = pow(wNdotH, 128.0) * wheelTrackBand * 1.45;
             float marginSpec = pow(wNdotH, 28.0) * (0.32 * (1.0 - puddle * 0.6) + 0.22 * porosityRim + 0.26 * curbWetPool + (0.32 + 0.45 * cliffCrev) * rockMask);
             float bluestoneAA = (1.0 - smoothstep(0.05, 0.24, terrainFoot)) * (1.0 - smoothstep(32.0, 88.0, terrainDist));
             float wetBluestoneMask = clamp(rockFacetMask * 1.15 + slabApronMask * (1.0 - slabJointMask) * 0.88, 0.0, 1.0);
             float bluestoneSpec = pow(wNdotH, 112.0) * wetBluestoneMask * bluestoneAA * (0.95 + 0.45 * cliffCrev);
             outgoingLight += mix(mirrorHorizon, vec3(1.0), 0.42) * (puddleSpec + marginSpec + trackSpec + bluestoneSpec)
               * uWetSheenStrength * (0.4 + 0.6 * directLit) * wetAmount;
           }
           float grainFootprint = terrainFoot * 7.0;
           if (uSnowBlend > 0.005 && terrainDist < 65.0) {
             vec2 grainUv = vWorldPos.xz * 7.0;
             vec2 grainCell = floor(grainUv);
             float grain = groundHash(grainCell);
             float facet = 0.5 + 0.5 * sin(grain * 251.0 + dot(wV, vec3(37.0, 23.0, 31.0)));
             float grainDot = 1.0 - smoothstep(0.12, 0.42, length(fract(grainUv) - 0.5));
             float grainFade = (1.0 - smoothstep(24.0, 65.0, terrainDist))
               * (1.0 - smoothstep(0.35, 1.1, grainFootprint));
             outgoingLight += vec3(0.92, 0.96, 1.0) * smoothstep(0.955, 0.995, grain) * facet * grainDot
               * pow(wNdotH, 18.0) * uSnowSparkle * (0.85 + 0.35 * snowCrest) * grainFade * directLit * groundFlat * uSnowBlend;
           }
         }
         #include <opaque_fragment>`
      );
    };
  }

  _buildWaters() {
    // Rich sky-reflective Cornell gorge & lake water material with subtle flow texture
    const wCanvas = document.createElement('canvas');
    wCanvas.width = 256;
    wCanvas.height = 256;
    const wctx = wCanvas.getContext('2d');
    wctx.fillStyle = '#1d6f9e';
    wctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const rx = (i * 59) % 256;
      const ry = (i * 113) % 256;
      wctx.fillStyle = i % 3 === 0 ? 'rgba(180,230,255,0.28)' : 'rgba(20,65,102,0.24)';
      wctx.fillRect(rx, ry, 14 + (i % 18), 2);
    }
    const waterTex = new THREE.CanvasTexture(wCanvas);
    waterTex.wrapS = THREE.RepeatWrapping;
    waterTex.wrapT = THREE.RepeatWrapping;
    waterTex.colorSpace = THREE.SRGBColorSpace;
    this.waterTex = waterTex;

    const waterMat = new THREE.MeshStandardMaterial({
      color: '#2c82b5',
      map: waterTex,
      normalMap: this._waterNormalMap,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.14,
      metalness: 0.42,
      emissive: new THREE.Color('#0c2f48'),
      emissiveIntensity: 0.42,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    this._patchWaterMaterial(waterMat, this._waterUniforms, 'cornell-campus-water-v7', true);
    this.waterMat = waterMat;

    // Whitewater overlays draw on top of the water surface via polygon offset (never z-fight with it)
    const foamTex = this._createCascadeFoamTexture(128);
    this._foamTex = foamTex;
    const foamMat = new THREE.MeshBasicMaterial({
      color: '#eef8ff',
      map: foamTex,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });
    this.foamMat = foamMat;

    const plungeTex = this._createPlungeTexture(128);
    const plungeMat = new THREE.MeshBasicMaterial({
      color: '#e3f4fc',
      map: plungeTex,
      transparent: true,
      opacity: 0.74,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -6,
    });
    plungeMat.userData.keepShaderHook = true;
    plungeMat.userData.noBake = true;
    plungeMat.customProgramCacheKey = () => 'cornell-plunge-rings-v1';
    plungeMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this._waterUniforms.uTime;
      shader.uniforms.uFlowSpeed = this._waterUniforms.uFlowSpeed;
      shader.uniforms.uFoamLight = this._waterUniforms.uFoamLight;
      shader.uniforms.uIceBlend = this._waterUniforms.uIceBlend;
      shader.fragmentShader =
        `uniform float uTime;
         uniform float uFlowSpeed;
         uniform vec3 uFoamLight;
         uniform float uIceBlend;
` + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
           vec4 sampledDiffuseColor = texture2D( map, vMapUv );
           float texelA = sampledDiffuseColor.a;
           vec2 pc = vMapUv - 0.5;
           float r = length( pc ) * 2.0;
           float ang = r > 1e-4 ? atan( pc.y, pc.x ) : 0.0;
           float iceSlow = mix( 1.0, 0.30, smoothstep( 0.40, 0.70, uIceBlend ) );
           float ringSpeed = uFlowSpeed * iceSlow;
           float rings = 0.0;
           for ( int i = 0; i < 3; i++ ) {
             float fi = float( i );
             float ph = fract( uTime * 0.38 * ringSpeed + fi / 3.0 );
             float rr = mix( 0.12, 0.98, ph );
             float w = 0.05 + 0.05 * ph;
             float wobble = 0.03 * sin( ang * 6.0 + uTime * 1.7 * iceSlow + fi * 2.1 );
             rings += ( 1.0 - smoothstep( 0.0, w, abs( r - rr - wobble ) ) ) * ( 1.0 - ph );
           }
           float boil = ( 1.0 - smoothstep( 0.0, 0.32, r ) ) * ( 0.65 + 0.35 * sin( uTime * 5.3 * iceSlow + ang * 3.0 ) );
           float outerFade = 1.0 - smoothstep( 0.90, 1.0, r );
           float ringMod = clamp( texelA * 0.55 + rings * 0.45 + boil * 0.50, 0.0, 1.0 ) * outerFade;
           vec3 crestCol = sampledDiffuseColor.rgb * ( 1.0 + clamp( rings * 0.22 + boil * 0.14, 0.0, 0.34 ) );
           vec3 paleIce = mix( vec3( 0.84, 0.93, 1.0 ), crestCol, 0.35 );
           crestCol = mix( crestCol, paleIce, smoothstep( 0.40, 0.85, uIceBlend ) * 0.65 );
           diffuseColor.rgb *= crestCol;
           diffuseColor.rgb += vec3( 0.10, 0.13, 0.16 ) * uFoamLight * clamp( rings * 0.50 + boil * 0.25, 0.0, 0.75 ) * ( 1.0 - uIceBlend * 0.45 );
           diffuseColor.a *= ringMod;
         #endif`
      );
    };
    this.plungeMat = plungeMat;

    const addWater = (geo, mat, renderOrder = 0) => {
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.userData.noBatch = true;
      mesh.renderOrder = renderOrder;
      this.group.add(mesh);
      this.waterMeshes.push(mesh);
      return mesh;
    };

    // Lakes, ponds & the Fall Creek riverbank share one DEM-grid water surface: every wet node holds its water level,
    // rim vertices dive just under the bank so the shoreline is the clean terrain/water intersection (no floating lips)
    const levelAt = this.wetLevel;
    const creekAt = this.wetCreek;
    const positions = [];
    const uvs = [];
    const shores = [];
    const creeks = [];
    const indices = [];
    const vIndex = new Map();
    const doneCells = new Set();
    const neighborOffsets = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    // Multi-ring BFS shoreline proximity over wet DEM cells (rim=1.0 -> 1-cell=0.72 -> 2-cell=0.45 -> 3-cell=0.22 -> 4+=0.0)
    const shoreRing = new Map();
    let ringFrontier = [];
    for (const idx of levelAt.keys()) {
      const c = idx % this.cols;
      const j = (idx - c) / this.cols;
      let touchesDry = false;
      for (const [oj, oc] of neighborOffsets) {
        const jj = j + oj, cc = c + oc;
        if (jj < 0 || cc < 0 || jj >= this.rows || cc >= this.cols || !levelAt.has(jj * this.cols + cc)) {
          touchesDry = true;
          break;
        }
      }
      if (touchesDry) {
        shoreRing.set(idx, 1);
        ringFrontier.push(idx);
      }
    }
    for (let ring = 2; ring <= 3 && ringFrontier.length; ring++) {
      const next = [];
      for (const idx of ringFrontier) {
        const c = idx % this.cols;
        const j = (idx - c) / this.cols;
        for (const [oj, oc] of neighborOffsets) {
          const jj = j + oj, cc = c + oc;
          if (jj < 0 || cc < 0 || jj >= this.rows || cc >= this.cols) continue;
          const nIdx = jj * this.cols + cc;
          if (levelAt.has(nIdx) && !shoreRing.has(nIdx)) {
            shoreRing.set(nIdx, ring);
            next.push(nIdx);
          }
        }
      }
      ringFrontier = next;
    }
    const shoreByRing = [0.0, 0.72, 0.45, 0.22];

    const vert = (idx) => {
      if (vIndex.has(idx)) return vIndex.get(idx);
      const c = idx % this.cols;
      const j = (idx - c) / this.cols;
      const x = this.xMin + c * this.cellX;
      const z = this.zMin + j * this.cellZ;
      let y = levelAt.get(idx);
      let shore = 0.0;
      let creek = 0.0;
      if (y === undefined) {
        let sum = 0, cnt = 0, creekCnt = 0;
        for (const [oj, oc] of neighborOffsets) {
          const jj = j + oj, cc = c + oc;
          if (jj < 0 || cc < 0 || jj >= this.rows || cc >= this.cols) continue;
          const nIdx = jj * this.cols + cc;
          const l = levelAt.get(nIdx);
          if (l !== undefined) {
            sum += l;
            cnt++;
            if (creekAt.has(nIdx)) creekCnt++;
          }
        }
        y = Math.min(sum / Math.max(1, cnt), this._meshY(idx) - 0.25);
        shore = 1.0;
        creek = creekCnt / Math.max(1, cnt);
      } else {
        shore = shoreByRing[shoreRing.get(idx) || 0];
        creek = creekAt.has(idx) ? 1.0 : 0.0;
      }
      const k = positions.length / 3;
      positions.push(x, y, z);
      uvs.push(x * WATER_UV_SCALE, z * WATER_UV_SCALE);
      shores.push(shore);
      creeks.push(creek);
      vIndex.set(idx, k);
      return k;
    };
    for (const idx of levelAt.keys()) {
      const c = idx % this.cols;
      const j = (idx - c) / this.cols;
      // The four cells around each wet node, so the surface always reaches one cell into the bank
      for (const [oj, oc] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) {
        const jj = j + oj, cc = c + oc;
        if (jj < 0 || cc < 0 || jj >= this.rows - 1 || cc >= this.cols - 1) continue;
        const a = jj * this.cols + cc;
        if (doneCells.has(a)) continue;
        doneCells.add(a);
        // Same diagonal as the terrain PlaneGeometry so water/terrain intersect along straight lines
        const v00 = vert(a), v10 = vert(a + 1), v01 = vert(a + this.cols), v11 = vert(a + this.cols + 1);
        indices.push(v00, v01, v10, v10, v01, v11);
      }
    }
    const shoreWaterGeos = [];
    if (indices.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setAttribute('aShore', new THREE.Float32BufferAttribute(shores, 1));
      geo.setAttribute('aRapid', new THREE.Float32BufferAttribute(new Float32Array(shores.length), 1));
      geo.setAttribute('aCreek', new THREE.Float32BufferAttribute(creeks, 1));
      geo.setIndex(indices);
      shoreWaterGeos.push(geo);
      addWater(geo, waterMat);
    }

    const covered = (x, z) => {
      const c = Math.round((x - this.xMin) / this.cellX);
      const j = Math.round((z - this.zMin) / this.cellZ);
      return levelAt.has(j * this.cols + c);
    };
    // Creek ribbons: continuous 5-vertex cross-section strip per creek (tight bank foam margins, deep center channel)
    this.waterfalls = [];
    const foamPos = [];
    const foamUv = [];
    const foamIdx = [];
    const crossT = [-1.0, -0.58, 0.0, 0.58, 1.0];
    const crossShore = [1.0, 0.44, 0.0, 0.44, 1.0];
    for (const s of this.streams) {
      const positions = [];
      const uvs = [];
      const ribbonShores = [];
      const ribbonRapids = [];
      const indices = [];
      const wet = s.pts.map((p) => !covered(p[0], p[1]));
      s.pts.forEach((p, i) => {
        const [nx, nz] = s.normals[i];
        const v = s.dist[i] * WATER_UV_SCALE;
        const rapid = smoothstep(0.045, 0.24, s.grade[i]);
        for (let k = 0; k < 5; k++) {
          const t = crossT[k];
          const px = p[0] + nx * s.halfW * t;
          const pz = p[1] + nz * s.halfW * t;
          // Outer bank edges tuck under the gorge walls; inner channel sits cleanly at water level
          const py = (k === 0 || k === 4) ? Math.min(s.lvl[i], this.getHeight(px, pz) - 0.2) : s.lvl[i];
          positions.push(px, py, pz);
          uvs.push((t + 1.0) * s.halfW * WATER_UV_SCALE, v);
          ribbonShores.push(crossShore[k]);
          ribbonRapids.push((k === 0 || k === 4) ? rapid * 0.72 : (k === 2 ? Math.min(1.0, rapid * 1.12) : rapid));
        }
        if (i > 0 && wet[i] && wet[i - 1]) {
          const a = (i - 1) * 5;
          for (let q = 0; q < 4; q++) {
            indices.push(a + q, a + q + 1, a + 5 + q, a + 5 + q, a + q + 1, a + 5 + q + 1);
          }
        }
      });
      if (indices.length) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        const ribbonCreeks = new Float32Array(ribbonShores.length);
        ribbonCreeks.fill(1.0);
        geo.setAttribute('aShore', new THREE.Float32BufferAttribute(ribbonShores, 1));
        geo.setAttribute('aRapid', new THREE.Float32BufferAttribute(ribbonRapids, 1));
        geo.setAttribute('aCreek', new THREE.Float32BufferAttribute(ribbonCreeks, 1));
        geo.setIndex(indices);
        shoreWaterGeos.push(geo);
        addWater(geo, waterMat);
      }

      // Whitewater on every cascade reach (drawn over ribbon and riverbank surfaces alike)
      const fw = s.halfW * 0.82;
      let prevFoam = -1;
      for (let i = 0; i < s.pts.length; i++) {
        if (s.grade[i] <= CASCADE_GRADE) { prevFoam = -1; continue; }
        const [nx, nz] = s.normals[i];
        const p = s.pts[i];
        const k = foamPos.length / 3;
        const fv = s.dist[i] * 0.22;
        foamPos.push(p[0] - nx * fw, s.lvl[i] + 0.05, p[1] - nz * fw, p[0] + nx * fw, s.lvl[i] + 0.05, p[1] + nz * fw);
        foamUv.push(0, fv, 1, fv);
        if (prevFoam >= 0) foamIdx.push(prevFoam, prevFoam + 1, k, k, prevFoam + 1, k + 1);
        prevFoam = k;
      }

      // Waterfalls (Triphammer, Fall Creek Gorge ledges, Ithaca Falls, Cascadilla's staircase): plunge-pool foam at each drop
      let start = -1;
      for (let i = 0; i <= s.pts.length; i++) {
        const steep = i < s.pts.length && s.grade[i] > CASCADE_GRADE;
        if (steep && start < 0) start = i;
        if (!steep && start >= 0) {
          const end = i - 1;
          const drop = s.lvl[start] - s.lvl[end];
          if (drop >= FALLS_MIN_DROP) {
            const bi = Math.min(s.pts.length - 1, end + 1);
            const r = s.halfW * (drop > 12 ? 1.35 : 1.05);
            const pool = new THREE.Mesh(new THREE.CircleGeometry(r, 20), plungeMat);
            pool.userData.noBatch = true;
            pool.rotation.x = -Math.PI / 2;
            pool.position.set(s.pts[bi][0], s.lvl[bi] + 0.04, s.pts[bi][1]);
            pool.renderOrder = 2;
            this.group.add(pool);
            this.waterfalls.push({
              x: s.pts[bi][0],
              y: s.lvl[bi],
              z: s.pts[bi][1],
              topY: s.lvl[start],
              drop,
              halfW: s.halfW,
              name: s.name,
            });
          }
          start = -1;
        }
      }
    }
    // Populate finite per-vertex aInflow (0..1) on all shore-foam water geometries from plunge pools + Beebe Lake inflow/dam transitions
    const inflowSources = [];
    const pushInflowSource = (x, z, radius, weight = 1.0) => {
      if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(radius) || radius <= 0) return;
      inflowSources.push({ x, z, radius, radiusSq: radius * radius, weight });
    };
    for (const wf of this.waterfalls) {
      const r = Math.min(32, Math.max(18, 18 + (Number.isFinite(wf.drop) ? wf.drop * 0.72 : 3) + (Number.isFinite(wf.halfW) ? wf.halfW * 0.65 : 3)));
      pushInflowSource(wf.x, wf.z, r, 1.0);
    }
    // Stream-to-Beebe Lake inflow/outflow transitions plus explicit eastern Fall Creek inflow & Triphammer Falls dam transition
    for (const s of this.streams) {
      let prevCov = covered(s.pts[0][0], s.pts[0][1]);
      for (let i = 1; i < s.pts.length; i++) {
        const p = s.pts[i];
        const curCov = covered(p[0], p[1]);
        if (curCov !== prevCov && p[0] >= 370 && p[0] <= 970 && p[1] >= -520 && p[1] <= -200) {
          pushInflowSource(p[0], p[1], 28, 0.95);
        }
        prevCov = curCov;
      }
    }
    const beebeLandmarks = [
      [939.4, -396.0, 30, 0.95], // Beebe Lake eastern Fall Creek inflow
      [393.5, -459.0, 26, 0.95], // Triphammer Falls dam transition
    ];
    for (const [bx, bz, br, bw] of beebeLandmarks) {
      const hasNear = inflowSources.some((src) => ((src.x - bx) ** 2 + (src.z - bz) ** 2) < 64);
      if (!hasNear) pushInflowSource(bx, bz, br, bw);
    }
    for (const geo of shoreWaterGeos) {
      const posAttr = geo.attributes.position;
      const inflows = new Float32Array(posAttr.count);
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        let best = 0;
        for (let s = 0; s < inflowSources.length; s++) {
          const src = inflowSources[s];
          const dx = vx - src.x;
          const dz = vz - src.z;
          const dSq = dx * dx + dz * dz;
          if (dSq >= src.radiusSq) continue;
          const d = Math.sqrt(dSq);
          const falloff = (1 - smoothstep(0, src.radius, d)) * src.weight;
          if (falloff > best) best = falloff;
        }
        inflows[i] = Number.isFinite(best) ? Math.max(0, Math.min(1, best)) : 0;
      }
      geo.setAttribute('aInflow', new THREE.Float32BufferAttribute(inflows, 1));
    }
    if (foamIdx.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(foamPos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(foamUv, 2));
      geo.setIndex(foamIdx);
      addWater(geo, foamMat, 1);
    }
  }

  // Spray-zone weight per terrain vertex around each Fall Creek / Cascadilla plunge (drives cliff moss & mist sheen)
  _populateWaterfallSprayAttribute() {
    const geo = this.terrainMesh && this.terrainMesh.geometry;
    const sprayAttr = geo && geo.attributes.aWaterfallSpray;
    if (!sprayAttr) return;
    const spray = sprayAttr.array;
    spray.fill(0);
    const pos = geo.attributes.position;
    const cliffAttr = geo.attributes.aCliff;

    const falls = [];
    for (const wf of this.waterfalls || []) {
      if (!wf || !Number.isFinite(wf.x) || !Number.isFinite(wf.y) || !Number.isFinite(wf.z)) continue;
      const drop = Number.isFinite(wf.drop) ? Math.max(0, wf.drop) : FALLS_MIN_DROP;
      const topY = Number.isFinite(wf.topY) ? wf.topY : wf.y + drop;
      const radius = Math.min(45, Math.max(30, 28 + drop * 0.85));
      const vertReach = Math.max(14, drop * 0.85 + 10);
      falls.push({ x: wf.x, z: wf.z, midY: (wf.y + topY) * 0.5, radius, radiusSq: radius * radius, vertReach });
    }

    if (falls.length) {
      for (let i = 0; i < pos.count; i++) {
        const cliffVal = cliffAttr ? cliffAttr.getX(i) : 1;
        if (!(cliffVal > 0.001)) continue;
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        if (!Number.isFinite(vx) || !Number.isFinite(vy) || !Number.isFinite(vz)) continue;
        let best = 0;
        for (const f of falls) {
          const dx = vx - f.x;
          const dz = vz - f.z;
          const dSq = dx * dx + dz * dz;
          if (dSq >= f.radiusSq) continue;
          const horiz = 1 - smoothstep(f.radius * 0.22, f.radius, Math.sqrt(dSq));
          const vert = 1 - smoothstep(f.vertReach * 0.45, f.vertReach * 1.35, Math.abs(vy - f.midY));
          best = Math.max(best, horiz * vert * Math.min(1, cliffVal));
        }
        spray[i] = Number.isFinite(best) ? Math.max(0, Math.min(1, best)) : 0;
      }
    }
    sprayAttr.needsUpdate = true;
  }

  _createCascadeFoamTexture(size = 128) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    // Base aerated veil with soft lateral edge fade
    const baseGrad = ctx.createLinearGradient(0, 0, size, 0);
    baseGrad.addColorStop(0.0, 'rgba(224, 244, 255, 0.0)');
    baseGrad.addColorStop(0.16, 'rgba(232, 247, 255, 0.38)');
    baseGrad.addColorStop(0.5, 'rgba(246, 252, 255, 0.62)');
    baseGrad.addColorStop(0.84, 'rgba(232, 247, 255, 0.38)');
    baseGrad.addColorStop(1.0, 'rgba(224, 244, 255, 0.0)');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);

    // Seamlessly tiling longitudinal whitewater plumes & foam streaks
    let seed = 51731;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 42; i++) {
      const u = 0.12 + rand() * 0.76;
      const lateralFade = Math.sin(u * Math.PI);
      const cx = u * size;
      const cy = rand() * size;
      const rx = (0.018 + rand() * 0.055) * size;
      const ry = (0.14 + rand() * 0.28) * size;
      const alpha = (0.30 + rand() * 0.55) * lateralFade;
      for (const oy of [-size, 0, size]) {
        const g = ctx.createRadialGradient(cx, cy + oy, 0, cx, cy + oy, 1);
        g.addColorStop(0.0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
        g.addColorStop(0.55, `rgba(230, 246, 255, ${(alpha * 0.45).toFixed(3)})`);
        g.addColorStop(1.0, 'rgba(218, 240, 255, 0.0)');
        ctx.save();
        ctx.translate(cx, cy + oy);
        ctx.scale(rx, ry);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  _createPlungeTexture(size = 128) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const half = size * 0.5;

    // Soft feathered aerated core
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
    grad.addColorStop(0.32, 'rgba(232, 247, 255, 0.68)');
    grad.addColorStop(0.62, 'rgba(205, 234, 248, 0.30)');
    grad.addColorStop(0.84, 'rgba(190, 226, 244, 0.08)');
    grad.addColorStop(1.0, 'rgba(190, 226, 244, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Concentric multi-ring frothy boil turbulence
    for (const [rad, lw, alpha, freqA, freqB] of [
      [0.20, 3.0, 0.56, 7, 4],
      [0.34, 2.7, 0.48, 5, 3],
      [0.49, 2.4, 0.38, 6, 4],
      [0.64, 2.0, 0.28, 5, 3],
      [0.78, 1.6, 0.18, 7, 5],
      [0.90, 1.1, 0.09, 4, 3],
    ]) {
      ctx.strokeStyle = `rgba(248, 253, 255, ${alpha})`;
      ctx.lineWidth = lw;
      ctx.beginPath();
      for (let a = 0; a <= 64; a++) {
        const theta = (a / 64) * Math.PI * 2;
        const wobble = 1
          + Math.sin(theta * freqA + rad * 13) * 0.055
          + Math.cos(theta * freqB - rad * 9) * 0.042
          + Math.sin(theta * (freqA + freqB) + rad * 5) * 0.024;
        const rr = half * rad * wobble;
        const px = half + Math.cos(theta) * rr;
        const py = half + Math.sin(theta) * rr;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Radial turbulent boil surges & aerated bubbles
    let seed = 918273;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + (rand() - 0.5) * 0.18;
      const r0 = half * (0.14 + rand() * 0.18);
      const r1 = half * (0.48 + rand() * 0.34);
      ctx.strokeStyle = `rgba(244, 252, 255, ${(0.14 + rand() * 0.18).toFixed(3)})`;
      ctx.lineWidth = 1.2 + rand() * 1.6;
      ctx.beginPath();
      ctx.moveTo(half + Math.cos(ang) * r0, half + Math.sin(ang) * r0);
      ctx.lineTo(half + Math.cos(ang + 0.06) * r1, half + Math.sin(ang + 0.06) * r1);
      ctx.stroke();
    }
    for (let i = 0; i < 96; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * half * 0.86;
      const r = 0.9 + rand() * 2.6;
      const falloff = 1 - dist / (half * 0.94);
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.20 + falloff * 0.42).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(half + Math.cos(ang) * dist, half + Math.sin(ang) * dist, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _createMistPuffTexture(size = 128) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const half = size * 0.5;

    // Soft overlapping radial cloud puffs so mist silhouettes feel airy and organic
    const lobes = [
      [0.0, 0.0, 0.48, 0.52],
      [-0.14, 0.06, 0.34, 0.34],
      [0.15, 0.04, 0.33, 0.34],
      [0.02, -0.14, 0.32, 0.30],
      [-0.08, -0.10, 0.28, 0.24],
      [0.10, 0.14, 0.26, 0.22],
    ];
    for (const [ox, oy, rr, peak] of lobes) {
      const cx = half + ox * size;
      const cy = half + oy * size;
      const r = rr * size;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0.0, `rgba(255, 255, 255, ${peak})`);
      grad.addColorStop(0.45, `rgba(255, 255, 255, ${(peak * 0.45).toFixed(3)})`);
      grad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _buildWaterfallMist() {
    if (!this.waterfalls || !this.waterfalls.length) return;

    const totalTarget = 340;
    const weights = this.waterfalls.map((w) => Math.max(1, w.drop * 0.9 + w.halfW * 1.1));
    const weightSum = weights.reduce((a, b) => a + b, 0) || 1;
    const counts = weights.map((wt) => Math.max(6, Math.round((wt / weightSum) * totalTarget)));
    const totalCount = counts.reduce((a, b) => a + b, 0);

    const origins = new Float32Array(totalCount * 3);
    const params = new Float32Array(totalCount * 4);
    const layers = new Float32Array(totalCount);

    let seed = 731921;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    let cursor = 0;
    for (let wi = 0; wi < this.waterfalls.length; wi++) {
      const w = this.waterfalls[wi];
      const n = counts[wi];
      const baseScaleMid = Math.min(6.4, Math.max(1.8, 1.5 + w.drop * 0.19 + w.halfW * 0.16));
      const boilCount = Math.max(2, Math.round(n * 0.45));
      for (let k = 0; k < n; k++) {
        const isPlume = k >= boilCount ? 1.0 : 0.0;
        const ang = rand() * Math.PI * 2;
        const rad = Math.sqrt(rand()) * Math.max(1.2, w.halfW * (isPlume > 0.5 ? 0.88 : 0.68));
        origins[cursor * 3] = w.x + Math.cos(ang) * rad;
        origins[cursor * 3 + 1] = w.y + (isPlume > 0.5 ? (0.4 + rand() * Math.min(2.6, w.drop * 0.22)) : (0.12 + rand() * 0.75));
        origins[cursor * 3 + 2] = w.z + Math.sin(ang) * rad;

        const phase = rand();
        const speed = isPlume > 0.5 ? (0.13 + rand() * 0.12) : (0.20 + rand() * 0.16);
        const baseScale = baseScaleMid * (isPlume > 0.5 ? (0.78 + rand() * 0.62) : (0.62 + rand() * 0.45));
        const driftAngle = rand() * Math.PI * 2;
        params[cursor * 4] = phase;
        params[cursor * 4 + 1] = speed;
        params[cursor * 4 + 2] = baseScale;
        params[cursor * 4 + 3] = driftAngle;
        layers[cursor] = isPlume;
        cursor++;
      }
    }

    const puffGeo = new THREE.PlaneGeometry(1, 1);
    puffGeo.setAttribute('aMistOrigin', new THREE.InstancedBufferAttribute(origins, 3));
    puffGeo.setAttribute('aMistParams', new THREE.InstancedBufferAttribute(params, 4));
    puffGeo.setAttribute('aMistLayer', new THREE.InstancedBufferAttribute(layers, 1));

    const mistTex = this._createMistPuffTexture(128);
    const mistUniforms = THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uTime: { value: 0 },
        uMistMap: { value: mistTex },
        uMistColor: { value: new THREE.Color('#ffe0bf') },
        uMistOpacity: { value: 0.44 },
        uWindStrength: { value: 1.0 },
        uWindDir: { value: new THREE.Vector2(0.84, 0.54) },
        uWindGust: { value: 0.5 },
        uSunDir: { value: new THREE.Vector3() },
        uSunTint: { value: new THREE.Color('#ffd09e') },
        uNightMix: { value: 0.0 },
        uGoldenMix: { value: 0.6 },
      },
    ]);
    // Preserve shared texture & live uniform references across UniformsUtils.merge
    mistUniforms.uMistMap.value = mistTex;
    mistUniforms.uWindDir = this._grassUniforms.uWindDir;
    mistUniforms.uWindGust = this._grassUniforms.uWindGust;
    mistUniforms.uSunDir = this._waterUniforms.uSunDir;
    this._mistUniforms = mistUniforms;

    const mistMat = new THREE.ShaderMaterial({
      uniforms: mistUniforms,
      transparent: true,
      depthWrite: false,
      fog: true,
      blending: THREE.NormalBlending,
      vertexShader: `
        attribute vec3 aMistOrigin;
        attribute vec4 aMistParams;
        attribute float aMistLayer;
        uniform float uTime;
        uniform float uWindStrength;
        uniform vec2 uWindDir;
        uniform float uWindGust;
        varying vec2 vUv;
        varying float vAlpha;
        varying vec3 vViewDir;
        varying float vLayer;
        varying float vSeed;
        varying float vGustPhase;
        #include <fog_pars_vertex>

        void main() {
          vUv = uv;
          vLayer = aMistLayer;
          vSeed = aMistParams.x * 17.3 + aMistParams.w;
          float gustMod = 0.65 + 0.70 * uWindGust;
          vGustPhase = uTime * (0.28 + 0.34 * uWindStrength * (0.55 + 0.65 * clamp(uWindGust, 0.0, 1.5))) + aMistParams.x * 6.2831;
          float ph = fract(aMistParams.x + uTime * aMistParams.y * (0.88 + 0.16 * uWindStrength));
          float baseScale = aMistParams.z;
          float driftAngle = aMistParams.w;
          float riseHeight = mix(baseScale * 0.85, baseScale * 2.75, aMistLayer);
          float spread = baseScale * mix(0.65, 1.05 + 0.35 * uWindStrength, aMistLayer);
          float windShear = baseScale * mix(0.45, 2.35, aMistLayer) * uWindStrength * gustMod * (ph * ph * 0.75 + ph * 0.25);
          vec2 perpWind = vec2(-uWindDir.y, uWindDir.x);
          float eddy = sin(uTime * 0.65 + aMistParams.x * 6.2831) * 0.45 * uWindStrength * ph;

          vec3 center = aMistOrigin;
          center.y += ph * ph * riseHeight + ph * mix(0.95, 2.8, aMistLayer);
          center.x += cos(driftAngle) * ph * spread + uWindDir.x * windShear + perpWind.x * eddy;
          center.z += sin(driftAngle) * ph * spread + uWindDir.y * windShear + perpWind.y * eddy;

          float scale = baseScale * mix(0.75 + 1.15 * ph, 0.70 + 2.15 * ph, aMistLayer);
          float layerAlpha = mix(1.15, 0.85, aMistLayer);
          vec4 mvPosition = modelViewMatrix * vec4(center, 1.0);
          float viewDist = length(mvPosition.xyz);
          float distFade = smoothstep(2.5, 10.5, viewDist) * (1.0 - smoothstep(240.0, 460.0, viewDist));
          vAlpha = smoothstep(0.0, 0.20, ph) * (1.0 - smoothstep(0.52, 1.0, ph)) * layerAlpha * distFade;
          vViewDir = normalize(center - cameraPosition);

          mvPosition.xy += position.xy * scale;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }
      `,
      fragmentShader: `
        uniform sampler2D uMistMap;
        uniform vec3 uMistColor;
        uniform float uMistOpacity;
        uniform float uTime;
        uniform float uWindGust;
        uniform float uWindStrength;
        uniform vec3 uSunDir;
        uniform vec3 uSunTint;
        uniform float uNightMix;
        uniform float uGoldenMix;
        varying vec2 vUv;
        varying float vAlpha;
        varying vec3 vViewDir;
        varying float vLayer;
        varying float vSeed;
        varying float vGustPhase;
        #include <fog_pars_fragment>

        float sprayHash(vec2 p) {
          vec3 q = fract(vec3(p.xyx) * 0.1031);
          q += dot(q, q.yzx + 33.33);
          return fract((q.x + q.y) * q.z);
        }

        float sprayNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(sprayHash(i), sprayHash(i + vec2(1.0, 0.0)), f.x),
            mix(sprayHash(i + vec2(0.0, 1.0)), sprayHash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          vec4 tex = texture2D(uMistMap, vUv);
          float gustClamp = clamp(uWindGust, 0.0, 1.5);
          float windClamp = clamp(uWindStrength, 0.0, 2.5);
          float advSpeed = 0.18 + 0.14 * gustClamp * (0.65 + 0.35 * windClamp);
          vec2 nUv = vUv * vec2(3.4, 3.8) + vec2(vSeed + sin(vGustPhase * 0.45) * 0.22 * gustClamp, -uTime * advSpeed);
          float wispBase = sprayNoise(nUv) * 0.62 + sprayNoise(nUv * 2.15 + vec2(4.3, -vGustPhase * 0.25)) * 0.38;
          float radial = length((vUv - 0.5) * 2.0);
          float edgeTurb = (sprayNoise(nUv * 3.1 - vec2(vGustPhase * 0.35, 2.7)) - 0.5) * (0.14 + 0.16 * gustClamp);
          float wisp = clamp(wispBase + edgeTurb * smoothstep(0.20, 0.85, radial), 0.0, 1.0);
          float eroded = tex.a * smoothstep(0.08, 0.92, tex.a * (0.72 + 0.56 * wisp) - radial * 0.14);
          float a = clamp(eroded * vAlpha * uMistOpacity, 0.0, 0.95);
          if (a < 0.004) discard;
          float fwd = max(dot(normalize(vViewDir), normalize(uSunDir)), 0.0);
          float sunScatter = pow(fwd, 4.0) * (1.0 - uNightMix);
          float rim = smoothstep(0.14, 0.50, length(vUv - 0.5)) * (0.45 + 0.55 * vLayer);
          vec3 sunGlow = uSunTint * (sunScatter * (0.36 + 0.44 * uGoldenMix) + rim * sunScatter * (0.32 + 0.30 * uGoldenMix));
          vec3 lunarGlow = vec3(0.46, 0.62, 0.88) * (0.12 + 0.24 * pow(fwd, 3.0) + rim * 0.14) * uNightMix;
          // Wind-gust modulated backlit spray shimmer (warm-gold to pale-cyan spectral shift in sun; cool silver at night)
          vec2 glintUv = vUv * vec2(11.5, 12.5) + vec2(vSeed * 2.3 + vGustPhase * 0.55, -uTime * (0.42 + 0.28 * gustClamp));
          float sprayFine = sprayNoise(glintUv) * 0.58 + sprayNoise(glintUv * 1.95 + vec2(7.1, -vGustPhase * 0.4)) * 0.42;
          float spraySpark = smoothstep(0.62, 0.90, sprayFine) * (0.55 + 0.45 * sin(vGustPhase * 1.7 + sprayFine * 9.0));
          float gustFactor = 0.35 + 0.65 * clamp(uWindGust, 0.0, 1.25);
          float sunRimGlint = pow(fwd, 6.0) * rim * gustFactor * (1.0 - uNightMix);
          float prismPhase = clamp(sprayFine * 1.4 - 0.2 + 0.25 * sin(vGustPhase + radial * 4.2), 0.0, 1.0);
          vec3 prismWarm = mix(vec3(1.0, 0.88, 0.64), vec3(1.0, 0.78, 0.50), uGoldenMix);
          vec3 prismCyan = vec3(0.76, 0.95, 1.0);
          vec3 prismCol = mix(prismWarm, prismCyan, smoothstep(0.35, 0.85, prismPhase) * (1.0 - 0.45 * uGoldenMix));
          vec3 daySprayShimmer = mix(uSunTint, prismCol, 0.65) * spraySpark * sunRimGlint * (0.48 + 0.34 * uGoldenMix);
          float nightRimGlint = (0.28 + 0.72 * pow(fwd, 4.0)) * rim * gustFactor * uNightMix;
          vec3 nightSprayShimmer = vec3(0.66, 0.80, 0.98) * spraySpark * nightRimGlint * 0.22;
          vec3 col = clamp(uMistColor + sunGlow + lunarGlow + daySprayShimmer + nightSprayShimmer, vec3(0.0), vec3(2.5));
          gl_FragColor = vec4(col * tex.rgb, a);
          #include <fog_fragment>
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    const mistMesh = new THREE.InstancedMesh(puffGeo, mistMat, totalCount);
    mistMesh.userData.noBatch = true;
    mistMesh.frustumCulled = false;
    mistMesh.renderOrder = 3;
    const id = new THREE.Matrix4();
    for (let i = 0; i < totalCount; i++) mistMesh.setMatrixAt(i, id);
    mistMesh.instanceMatrix.needsUpdate = true;

    this.mistMesh = mistMesh;
    this.group.add(mistMesh);
  }

  _buildGorgeValleyMist() {
    const streamTarget = 176;
    const coveTarget = 24;
    const streamSamples = [];

    let seed = 918273;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const gorgeStreams = (this.streams || []).filter(
      (s) => (s.name === 'Fall Creek' || s.name === 'Cascadilla Creek') && s.pts && s.pts.length >= 2
    );
    const totalPts = gorgeStreams.reduce((acc, s) => acc + s.pts.length, 0);

    if (totalPts > 0) {
      for (const s of gorgeStreams) {
        const count = Math.max(12, Math.round((s.pts.length / totalPts) * streamTarget));
        for (let k = 0; k < count; k++) {
          const frac = (k + rand() * 0.85) / count;
          const idx = Math.min(s.pts.length - 1, Math.max(0, Math.floor(frac * (s.pts.length - 1))));
          const a = s.pts[Math.max(0, idx - 1)];
          const b = s.pts[Math.min(s.pts.length - 1, idx + 1)];
          let tx = b[0] - a[0];
          let tz = b[1] - a[1];
          const tLen = Math.hypot(tx, tz) || 1;
          tx /= tLen;
          tz /= tLen;
          const [px, pz] = s.pts[idx];
          const [nx, nz] = s.normals[idx] || [-tz, tx];
          const lateral = (rand() - 0.5) * Math.max(8, s.halfW * 2.2);
          const ox = px + nx * lateral;
          const oz = pz + nz * lateral;
          const oy = s.lvl[idx] + 1.5 + rand() * 8.0;
          streamSamples.push({
            ox,
            oy,
            oz,
            tx,
            tz,
            phase: rand(),
            driftSpeed: 0.018 + rand() * 0.018,
            scaleW: 14.0 + rand() * 18.0,
            scaleH: 4.5 + rand() * 6.0,
          });
        }
      }
    }

    // Add ~24 Beebe Lake shoreline cove mist puffs
    const outer = BEEBE_LAKE.outer;
    if (outer && outer.length >= 3) {
      let beebeLevel = null;
      for (const lake of this.lakes || []) {
        if (lake.nodes && lake.nodes.length) {
          const n0 = lake.nodes[0];
          const lx = this.xMin + (n0.idx % this.cols) * this.cellX;
          const lz = this.zMin + Math.floor(n0.idx / this.cols) * this.cellZ;
          if (pointInPolygon(lx, lz, BEEBE_LAKE)) {
            beebeLevel = lake.level;
            break;
          }
        }
      }
      for (let k = 0; k < coveTarget; k++) {
        const idx = Math.floor(((k + rand() * 0.8) / coveTarget) * outer.length) % outer.length;
        const p = outer[idx];
        const nextP = outer[(idx + 1) % outer.length];
        let tx = nextP[0] - p[0];
        let tz = nextP[1] - p[1];
        const tLen = Math.hypot(tx, tz) || 1;
        tx /= tLen;
        tz /= tLen;
        const ox = p[0] + (rand() - 0.5) * 14.0;
        const oz = p[1] + (rand() - 0.5) * 14.0;
        const baseY = beebeLevel !== null ? beebeLevel : this.getHeight(ox, oz);
        streamSamples.push({
          ox,
          oy: baseY + 1.5 + rand() * 5.5,
          oz,
          tx,
          tz,
          phase: rand(),
          driftSpeed: 0.012 + rand() * 0.014,
          scaleW: 16.0 + rand() * 16.0,
          scaleH: 4.5 + rand() * 5.0,
        });
      }
    }

    const totalCount = streamSamples.length;
    if (!totalCount) return;

    const origins = new Float32Array(totalCount * 3);
    const params = new Float32Array(totalCount * 4);
    const dirs = new Float32Array(totalCount * 2);

    for (let i = 0; i < totalCount; i++) {
      const s = streamSamples[i];
      origins[i * 3] = s.ox;
      origins[i * 3 + 1] = s.oy;
      origins[i * 3 + 2] = s.oz;
      params[i * 4] = s.phase;
      params[i * 4 + 1] = s.driftSpeed;
      params[i * 4 + 2] = s.scaleW;
      params[i * 4 + 3] = s.scaleH;
      dirs[i * 2] = s.tx;
      dirs[i * 2 + 1] = s.tz;
    }

    const puffGeo = new THREE.PlaneGeometry(1, 1);
    puffGeo.setAttribute('aValleyOrigin', new THREE.InstancedBufferAttribute(origins, 3));
    puffGeo.setAttribute('aValleyParams', new THREE.InstancedBufferAttribute(params, 4));
    puffGeo.setAttribute('aValleyDir', new THREE.InstancedBufferAttribute(dirs, 2));

    const mistTex = this._createMistPuffTexture(128);
    const valleyUniforms = THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uTime: { value: 0 },
        uMistMap: { value: mistTex },
        uMistColor: { value: new THREE.Color('#f4c7aa') },
        uMistOpacity: { value: 0.0 },
        uSunDir: { value: new THREE.Vector3() },
        uSunTint: { value: new THREE.Color('#ffc285') },
        uWindStrength: { value: 1.0 },
        uWindDir: { value: new THREE.Vector2(0.84, 0.54) },
        uWindGust: { value: 0.5 },
        uNightMix: { value: 0.0 },
        uGoldenMix: { value: 0.6 },
      },
    ]);
    valleyUniforms.uMistMap.value = mistTex;
    valleyUniforms.uSunDir = this._waterUniforms.uSunDir;
    valleyUniforms.uWindDir = this._grassUniforms.uWindDir;
    valleyUniforms.uWindGust = this._grassUniforms.uWindGust;
    this._valleyMistUniforms = valleyUniforms;
    this._valleyMistTotalCount = totalCount;

    const valleyMat = new THREE.ShaderMaterial({
      uniforms: valleyUniforms,
      transparent: true,
      depthWrite: false,
      fog: true,
      blending: THREE.NormalBlending,
      vertexShader: `
        attribute vec3 aValleyOrigin;
        attribute vec4 aValleyParams;
        attribute vec2 aValleyDir;
        uniform float uTime;
        uniform float uWindStrength;
        uniform vec2 uWindDir;
        uniform float uWindGust;
        varying vec2 vUv;
        varying float vAlpha;
        varying vec3 vViewDir;
        varying float vWorldY;
        varying float vOriginY;
        varying float vSeed;
        #include <fog_pars_vertex>

        void main() {
          vUv = uv;
          vOriginY = aValleyOrigin.y;
          vSeed = aValleyParams.x * 23.7;
          float gustScale = 0.72 + 0.56 * uWindGust;
          float ph = fract(aValleyParams.x + uTime * aValleyParams.y * (0.75 + 0.25 * uWindStrength * gustScale));
          float scaleW = aValleyParams.z;
          float scaleH = aValleyParams.w;
          vec2 dir = normalize(mix(aValleyDir, uWindDir, 0.42));
          vec2 perp = vec2(-dir.y, dir.x);

          float travel = (ph - 0.5) * (24.0 + 11.0 * uWindStrength * gustScale);
          float sway = sin(uTime * 0.24 + aValleyParams.x * 6.2831) * (3.0 + 1.6 * uWindStrength * gustScale);
          float breath = sin(uTime * 0.35 + aValleyParams.x * 12.566) * 0.95;

          vec3 center = aValleyOrigin;
          center.x += dir.x * travel + perp.x * sway + uWindDir.x * (ph * 4.5 * uWindStrength * uWindGust);
          center.z += dir.y * travel + perp.y * sway + uWindDir.y * (ph * 4.5 * uWindStrength * uWindGust);
          center.y += breath + ph * 1.4;
          vWorldY = center.y + position.y * scaleH;

          vec4 mvPosition = modelViewMatrix * vec4(center, 1.0);
          float viewDist = length(mvPosition.xyz);
          float distFade = smoothstep(6.0, 26.0, viewDist) * (1.0 - smoothstep(320.0, 620.0, viewDist));
          float lifeFade = smoothstep(0.0, 0.22, ph) * (1.0 - smoothstep(0.74, 1.0, ph));
          vAlpha = distFade * lifeFade;
          vViewDir = normalize(center - cameraPosition);

          mvPosition.x += position.x * scaleW * (0.92 + 0.16 * sin(ph * 3.14159));
          mvPosition.y += position.y * scaleH;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }
      `,
      fragmentShader: `
        uniform sampler2D uMistMap;
        uniform vec3 uMistColor;
        uniform float uMistOpacity;
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uSunTint;
        uniform float uNightMix;
        uniform float uGoldenMix;
        varying vec2 vUv;
        varying float vAlpha;
        varying vec3 vViewDir;
        varying float vWorldY;
        varying float vOriginY;
        varying float vSeed;
        #include <fog_pars_fragment>

        float valleyHash(vec2 p) {
          vec3 q = fract(vec3(p.xyx) * 0.1031);
          q += dot(q, q.yzx + 33.33);
          return fract((q.x + q.y) * q.z);
        }

        float valleyNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(valleyHash(i), valleyHash(i + vec2(1.0, 0.0)), f.x),
            mix(valleyHash(i + vec2(0.0, 1.0)), valleyHash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        void main() {
          vec4 tex = texture2D(uMistMap, vUv);
          // Procedural UV noise erosion breaks up billboard circles into drifting mist ribbons
          vec2 nUv = vUv * vec2(2.8, 2.2) + vec2(vSeed + uTime * 0.045, vSeed * 0.6 - uTime * 0.025);
          float wisp = valleyNoise(nUv) * 0.62 + valleyNoise(nUv * 2.25 + 7.1) * 0.38;
          float radial = length((vUv - 0.5) * vec2(1.85, 2.10));
          float eroded = tex.a * smoothstep(0.08, 0.90, tex.a * (0.68 + 0.62 * wisp) - radial * 0.18);

          // Vertical stratification: thicker pooling low in gorges, soft feather near rim & bridge heights
          float relY = vWorldY - vOriginY;
          float bandStrat = mix(1.22, 0.42, smoothstep(-3.2, 6.2, relY));
          float rimFeather = mix(1.14, 0.68, smoothstep(-24.0, 26.0, vWorldY));
          float a = eroded * bandStrat * rimFeather * vAlpha * uMistOpacity;
          if (a < 0.003) discard;

          float fwd = max(dot(normalize(vViewDir), normalize(uSunDir)), 0.0);
          float sunScatter = pow(fwd, 4.0) * (1.0 - uNightMix);
          float rim = smoothstep(0.14, 0.52, length(vUv - 0.5));
          vec3 sunGlow = uSunTint * (sunScatter * (0.38 + 0.46 * uGoldenMix) + rim * sunScatter * 0.24 * uGoldenMix);
          vec3 lunarGlow = vec3(0.45, 0.61, 0.88) * (0.14 + 0.26 * pow(fwd, 3.0) + rim * 0.12) * uNightMix;
          vec3 col = uMistColor + sunGlow + lunarGlow;
          gl_FragColor = vec4(col * tex.rgb, clamp(a, 0.0, 1.0));
          #include <fog_fragment>
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });

    const valleyMistMesh = new THREE.InstancedMesh(puffGeo, valleyMat, totalCount);
    valleyMistMesh.userData.noBatch = true;
    valleyMistMesh.frustumCulled = false;
    valleyMistMesh.renderOrder = 2;
    valleyMistMesh.visible = false;
    const id = new THREE.Matrix4();
    for (let i = 0; i < totalCount; i++) valleyMistMesh.setMatrixAt(i, id);
    valleyMistMesh.instanceMatrix.needsUpdate = true;

    this.valleyMistMesh = valleyMistMesh;
    this.group.add(valleyMistMesh);
  }

  _patchGorgeStoneMaterial(mat) {
    if (!mat) return;
    mat.customProgramCacheKey = () => 'cornell-gorge-stone-wet-v8';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uRainWet = this._terrainUniforms.uRainWet;
      shader.uniforms.uSnowBlend = this._terrainUniforms.uSnowBlend;
      shader.uniforms.uSkySheen = this._terrainUniforms.uSkySheen;
      shader.uniforms.uHorizonColor = this._horizonUniforms.uHorizonColor;
      shader.uniforms.uSunDir = this._waterUniforms.uSunDir;
      shader.uniforms.uWetSheenStrength = this._terrainUniforms.uWetSheenStrength;

      shader.vertexShader =
        'varying vec3 vStoneWorldPos;\nvarying vec3 vStoneWorldNormal;\nvarying float vStoneLocalY;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vStoneLocalY = position.y;
           #ifdef USE_INSTANCING
             vStoneWorldPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
             vStoneWorldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);
           #else
             vStoneWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
             vStoneWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
           #endif`
        );

      shader.fragmentShader =
        `uniform float uRainWet;
         uniform float uSnowBlend;
         uniform vec3 uSkySheen;
         uniform vec3 uHorizonColor;
         uniform vec3 uSunDir;
         uniform float uWetSheenStrength;
         varying vec3 vStoneWorldPos;
         varying vec3 vStoneWorldNormal;
         varying float vStoneLocalY;

         float stoneHash(vec2 c) {
           vec3 q = fract(vec3(c.xyx) * 0.1031);
           q += dot(q, q.yzx + 33.33);
           return fract((q.x + q.y) * q.z);
         }

         float stoneNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           f = f * f * (3.0 - 2.0 * f);
           return mix(
             mix(stoneHash(i), stoneHash(i + vec2(1.0, 0.0)), f.x),
             mix(stoneHash(i + vec2(0.0, 1.0)), stoneHash(i + vec2(1.0, 1.0)), f.x),
             f.y
           );
         }

         float stoneBandFade(float phase) {
           return 1.0 - smoothstep(0.9, 2.6, fwidth(phase));
         }
` + shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 stoneN = normalize(vStoneWorldNormal);
         float stoneUp = clamp(stoneN.y, 0.0, 1.0);
         float stoneWet = uRainWet * (1.0 - uSnowBlend);

         // Dry-weather world-space Devonian horizontal bedding strata & vertical joint cracks
         float sDip = vStoneWorldPos.y + vStoneWorldPos.x * 0.025 - vStoneWorldPos.z * 0.018;
         float sBedPhase = sDip * 4.2 + sin(vStoneWorldPos.z * 0.12) * 0.55;
         float sLamPhase = sDip * 12.5 + sin(vStoneWorldPos.x * 0.31) * 0.4;
         float sJointPhase = (vStoneWorldPos.x * 1.15 + vStoneWorldPos.z * 0.95) * 1.35 + sin(sDip * 0.9) * 0.3;
         float sBed = sin(sBedPhase) * stoneBandFade(sBedPhase);
         float sLam = sin(sLamPhase) * stoneBandFade(sLamPhase);
         float sBedCrev = smoothstep(0.74, 0.97, abs(sin(sBedPhase * 0.55))) * stoneBandFade(sBedPhase * 1.1);
         float sJointCrev = smoothstep(0.87, 0.992, abs(sin(sJointPhase))) * stoneBandFade(sJointPhase * 2.0);
         float stoneCrev = max(sBedCrev, sJointCrev * 0.85);

         // Dry strata banding, deepened stepped overhang undercut shadows, and sunlit top-edge course bevels
         float sUndercut = smoothstep(0.16, 0.84, -cos(sBedPhase)) * (1.0 - smoothstep(0.42, 0.84, stoneUp)) * stoneBandFade(sBedPhase);
         float sCourseBevel = smoothstep(0.42, 0.94, cos(sBedPhase)) * (1.0 - smoothstep(0.55, 0.92, stoneUp)) * stoneBandFade(sBedPhase);
         float sSunLit = max(dot(stoneN, normalize(uSunDir)), 0.0) * (1.0 - uSnowBlend);
         vec3 strataTint = mix(vec3(0.82, 0.85, 0.90), vec3(1.13, 1.09, 1.00), smoothstep(-0.6, 0.6, sBed));
         float sReliefShade = max(0.24, 1.0 - sBedCrev * 0.36 - sJointCrev * 0.30 - sUndercut * 0.32);
         diffuseColor.rgb *= strataTint * (1.0 + sLam * 0.09) * sReliefShade;
         diffuseColor.rgb *= 1.0 + sCourseBevel * sSunLit * (1.0 - stoneCrev * 0.75) * 0.22;

         // Lower-band capillary-rise wet darkening on shoreline cobbles and low gorge shale ledges (active even in clear weather)
         float sCapNoise = stoneNoise(vStoneWorldPos.xz * 1.45 + 6.7) * 0.65 + stoneNoise(vStoneWorldPos.xz * 3.4 - 2.3) * 0.35;
         float sLowBand = 1.0 - smoothstep(-0.28, 0.24 + 0.14 * stoneWet + (sCapNoise - 0.5) * 0.24, vStoneLocalY);
         float sLowGorge = mix(0.62, 1.0, smoothstep(26.0, 6.0, vStoneWorldPos.y));
         float stoneCapillary = sLowBand * sLowGorge * (1.0 - uSnowBlend * 0.88);
         if (stoneCapillary > 0.005) {
           diffuseColor.rgb *= mix(vec3(1.0), vec3(0.58, 0.62, 0.68) * (1.0 - 0.18 * stoneCrev), stoneCapillary);
         }

         // Creekside wet-moss splash collar (between waterline and upper faces) & mossy top-ledge patina
         float mossNoise = stoneNoise(vStoneWorldPos.xz * 0.85 + 3.4) * 0.52
           + stoneNoise(vStoneWorldPos.xz * 2.1 - 7.1) * 0.30
           + stoneNoise(vStoneWorldPos.xz * 4.8 + vStoneWorldPos.y * 1.7 + 12.3) * 0.18;
         float collarNoiseWarp = (sCapNoise - 0.5) * 0.18 + (mossNoise - 0.5) * 0.14;
         float collarRise = smoothstep(-0.18, 0.06, vStoneLocalY + collarNoiseWarp);
         float collarTop = 1.0 - smoothstep(0.20 + 0.10 * stoneWet, 0.52 + 0.08 * stoneWet, vStoneLocalY + collarNoiseWarp);
         float northShade = smoothstep(-0.25, 0.65, -stoneN.z);
         float facetUp = smoothstep(0.14, 0.78, stoneUp);
         float crevGrip = smoothstep(0.15, 0.82, stoneCrev);
         float collarWeight = clamp(0.28 + 0.38 * northShade + 0.42 * facetUp + 0.36 * crevGrip, 0.0, 1.0);
         float creekMossBand = collarRise * collarTop * sLowGorge
           * smoothstep(0.32, 0.76, mossNoise + 0.14 * crevGrip + 0.08 * northShade)
           * collarWeight * (1.0 - uSnowBlend);
         float upperMossMask = smoothstep(0.52, 0.88, stoneUp)
           * smoothstep(0.40, 0.76, mossNoise + 0.08 * northShade + 0.10 * crevGrip)
           * (1.0 - uSnowBlend);
         float mossMask = clamp(max(upperMossMask, creekMossBand), 0.0, 1.0);
         float mossBlend = clamp(upperMossMask * (0.50 + 0.18 * stoneWet) + creekMossBand * (0.68 + 0.16 * stoneWet), 0.0, 0.88);
         if (mossBlend > 0.005) {
           float mossDryness = clamp(mossNoise * 0.62 + (1.0 - creekMossBand * 0.65) * 0.38, 0.0, 1.0);
           vec3 mossCol = mix(${glslColor('#233c1e')}, ${glslColor('#385428')}, mossDryness);
           float mossMoisture = clamp(max(stoneWet, creekMossBand * 0.72 + stoneCapillary * 0.55), 0.0, 1.0);
           mossCol *= mix(vec3(1.0), vec3(0.68, 0.73, 0.68), mossMoisture * 0.75);
           diffuseColor.rgb = mix(diffuseColor.rgb, mossCol, mossBlend);
         }

         // Sparkling winter hoarfrost / frozen-spray shoreline rim on lower-band cobbles and gorge ledges
         float stoneHoarfrost = 0.0;
         if (uSnowBlend > 0.20) {
           float frostBand = 1.0 - smoothstep(-0.24, 0.38 + (sCapNoise - 0.5) * 0.26, vStoneLocalY);
           float frostCrystal = stoneNoise(vStoneWorldPos.xz * 4.2 + 9.1);
           stoneHoarfrost = frostBand * sLowGorge * smoothstep(0.20, 0.65, uSnowBlend) * (0.62 + 0.38 * frostCrystal);
           if (stoneHoarfrost > 0.005) {
             vec3 frostAlbedo = mix(${glslColor('#c6ddf0')}, ${glslColor('#dce9f5')}, frostCrystal);
             diffuseColor.rgb = mix(diffuseColor.rgb, frostAlbedo, clamp(stoneHoarfrost * 0.78, 0.0, 0.84));
           }
         }

         // Rain-wet darkening along crevices and exposed bare-rock faces
         if (stoneWet > 0.005) {
           diffuseColor.rgb *= mix(vec3(1.0), vec3(0.64, 0.69, 0.75) * (1.0 - 0.28 * stoneCrev), stoneWet * (1.0 - mossBlend * 0.65));
         }

         // Winter rime-frost upward-edge whitening and frozen-seep ribs on gorge outcrops (coheres with frosted cliffs)
         float stoneRimeFrost = 0.0;
         if (uSnowBlend > 0.05) {
           float sWinterGate = smoothstep(0.05, 0.35, uSnowBlend);
           float sRimeEdge = clamp(
             sCourseBevel * 0.78 + smoothstep(0.28, 0.76, stoneUp) * (1.0 - smoothstep(0.76, 0.96, stoneUp)) * 0.65
             + sUndercut * 0.45,
             0.0, 1.0
           );
           float sRimeFlutePhase = (vStoneWorldPos.x * 3.1 + vStoneWorldPos.z * 2.8) * 3.4;
           float sRimeFlute = (0.5 + 0.5 * sin(sRimeFlutePhase)) * stoneBandFade(sRimeFlutePhase);
           float sRimeNoise = stoneNoise(vStoneWorldPos.xz * 2.4 + vStoneWorldPos.y * 0.9 + 5.7);
           stoneRimeFrost = sRimeEdge * (0.48 + 0.52 * max(sRimeFlute, sRimeNoise)) * sWinterGate;
           if (stoneRimeFrost > 0.005) {
             vec3 rimeCol = mix(${glslColor('#c8dff2')}, ${glslColor('#e8f2fa')}, clamp(sRimeFlute * 0.6 + stoneUp * 0.4, 0.0, 1.0));
             diffuseColor.rgb = mix(diffuseColor.rgb, rimeCol, clamp(stoneRimeFrost * 0.58, 0.0, 0.64));
           }
         }

         // Upward-facing winter snow-cap accumulation on shale benches (steep risers stay bare rock)
         if (uSnowBlend > 0.005) {
           float snowCapNoise = stoneNoise(vStoneWorldPos.xz * 0.75 + 11.2);
           float snowCap = smoothstep(0.45, 0.85, stoneN.y + (snowCapNoise - 0.5) * 0.14) * uSnowBlend;
           diffuseColor.rgb = mix(diffuseColor.rgb, ${glslColor('#e4ecf5')}, clamp(snowCap * 0.92, 0.0, 0.92));
         }`
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float sCamDist = distance(cameraPosition, vStoneWorldPos);
         float sFoot = max(fwidth(vStoneWorldPos.x), max(fwidth(vStoneWorldPos.y), fwidth(vStoneWorldPos.z)));
         float sDistFade = 1.0 - smoothstep(28.0, 55.0, sCamDist);
         float sGrainFade1 = (1.0 - smoothstep(0.05, 0.22, sFoot)) * sDistFade;
         float sGrainFade2 = (1.0 - smoothstep(0.02, 0.09, sFoot)) * sDistFade;
         vec2 sGrainUv = vStoneWorldPos.xz + vec2(vStoneWorldPos.y * 0.73, -vStoneWorldPos.y * 0.51);
         float sGrainCoarse = mix(0.5, stoneNoise(sGrainUv * 6.5 + 2.3), sGrainFade1);
         float sGrainFine = mix(0.5, stoneNoise(sGrainUv * 18.0 - 7.9), sGrainFade2);
         float sGrainMix = clamp(sGrainCoarse * 0.58 + sGrainFine * 0.42, 0.0, 1.0);
         // Deeply matte recessed crevices/undercuts (0.94..0.98) vs crisp Devonian shale cleavage planes & course bevels (0.40..0.62 dry, 0.10..0.24 wet)
         float sMicaFleck = smoothstep(0.62, 0.86, sGrainFine) * sGrainFade2;
         float sRecessMask = clamp(stoneCrev * 0.95 + sUndercut * 0.85, 0.0, 1.0);
         float sBeddingFace = smoothstep(0.10, 0.76, cos(sBedPhase)) * stoneBandFade(sBedPhase) * (1.0 - sRecessMask * 0.85);
         float sCleavagePlane = clamp(
           sMicaFleck * 0.88 + sCourseBevel * (0.48 + 0.30 * sGrainFade1) + sBeddingFace * 0.38 * (0.40 + 0.60 * sGrainFade1),
           0.0,
           1.0
         ) * (1.0 - sRecessMask * 0.85);
         float sDryRough = mix(0.78, 0.92, sGrainMix);
         sDryRough = mix(sDryRough, mix(0.40, 0.62, sGrainCoarse * 0.70 + (1.0 - sMicaFleck) * 0.30), sCleavagePlane);
         sDryRough = mix(sDryRough, mix(0.94, 0.98, sGrainCoarse), sRecessMask);
         float treadUp = smoothstep(0.68, 0.94, stoneUp);
         float treadGlintAA = (1.0 - smoothstep(0.05, 0.24, sFoot)) * (1.0 - smoothstep(38.0, 95.0, sCamDist));
         float treadMicroPool = 0.0;
         float treadBevelMask = 0.0;
         if (stoneWet > 0.005 && uSnowBlend < 0.99) {
           float poolBase = stoneNoise(vStoneWorldPos.xz * 1.85 + vec2(4.2, -3.7)) * 0.62
             + mix(0.5, stoneNoise(vStoneWorldPos.xz * 5.4 - vec2(2.1, 6.8)), sGrainFade1) * 0.38;
           treadMicroPool = smoothstep(0.32, 0.78, poolBase);
           treadBevelMask = clamp(treadUp * (0.68 + 0.32 * treadMicroPool) + sCourseBevel * 0.85, 0.0, 1.0)
             * (1.0 - clamp(mossMask * 0.92, 0.0, 0.92)) * (1.0 - uSnowBlend);
         }
         float sWetFilm = max(stoneWet, stoneCapillary * 0.85);
         float sWetRough = mix(0.24, 0.12, clamp(sCleavagePlane * 0.75 + sCourseBevel * 0.45, 0.0, 1.0));
         sWetRough = mix(sWetRough, mix(0.76, 0.90, sGrainMix), sRecessMask * 0.85);
         if (treadBevelMask > 0.005) {
           float sTreadRough = mix(0.16, 0.09, clamp(treadMicroPool * 0.72 + sCourseBevel * 0.35, 0.0, 1.0) * (1.0 - sRecessMask * 0.75));
           sWetRough = mix(sWetRough, sTreadRough, treadBevelMask * stoneWet * (1.0 - sRecessMask * 0.65));
         }
         roughnessFactor = mix(sDryRough, sWetRough, clamp(sWetFilm, 0.0, 1.0));
         if (mossMask > 0.005) {
           float mossRough = mix(0.64, 0.78, clamp(mossNoise * 0.65 + sGrainMix * 0.35, 0.0, 1.0));
           roughnessFactor = mix(roughnessFactor, mossRough, clamp(mossMask * 0.90, 0.0, 0.92));
         }
         if (stoneHoarfrost > 0.005) {
           roughnessFactor = mix(roughnessFactor, mix(0.32, 0.52, sGrainCoarse), stoneHoarfrost * 0.72);
         }
         if (stoneRimeFrost > 0.005) {
           roughnessFactor = mix(roughnessFactor, mix(0.28, 0.42, sGrainCoarse), stoneRimeFrost * 0.62);
         }
         roughnessFactor = clamp(roughnessFactor, 0.04, 1.0);`
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float stoneGloss = max(stoneWet, stoneCapillary * 0.78) * (1.0 - clamp(mossMask * 0.88, 0.0, 0.88));
         if (stoneGloss > 0.005) {
           vec3 sV = normalize(cameraPosition - vStoneWorldPos);
           vec3 sN = normalize(vStoneWorldNormal);
           float sNdotV = max(dot(sN, sV), 0.0);
           float sFresnel = 0.02 + 0.98 * pow(1.0 - sNdotV, 4.2);
           float sNdotH = max(dot(sN, normalize(normalize(uSunDir) + sV)), 0.0);
           vec3 sHorizon = mix(uSkySheen, uHorizonColor, smoothstep(0.18, 0.86, sFresnel));
           outgoingLight += sHorizon * sFresnel * (0.26 + 0.16 * (1.0 - stoneCrev)) * stoneGloss;
           float sGlint = pow(sNdotH, 52.0) * (0.65 + 0.45 * (1.0 - stoneCrev)) + pow(sNdotH, 22.0) * 0.26;
           float sSheenScale = mix(0.45, 0.62, stoneWet) * (0.55 + 0.45 * uWetSheenStrength);
           outgoingLight += mix(sHorizon, vec3(1.0), 0.42) * sGlint * sSheenScale * stoneGloss;
           if (treadBevelMask > 0.005 && stoneWet > 0.005) {
             float sTreadFresnel = 0.02 + 0.98 * pow(1.0 - sNdotV, 4.8);
             float sTreadWeight = treadBevelMask * stoneWet * (1.0 - stoneCrev * 0.55);
             outgoingLight = mix(outgoingLight, sHorizon * 0.92, clamp(sTreadFresnel * sTreadWeight * 0.34 * (0.45 + 0.55 * treadGlintAA), 0.0, 0.38));
             float sSharpLobe = pow(sNdotH, 128.0) * (0.85 + 0.65 * treadMicroPool + 0.45 * sCourseBevel) * (0.35 + 0.65 * treadGlintAA);
             float sBroadLobe = pow(sNdotH, 48.0) * (0.42 + 0.28 * treadMicroPool);
             outgoingLight += mix(sHorizon, vec3(1.0, 0.99, 0.96), 0.54) * (sSharpLobe + sBroadLobe)
               * (0.42 + 0.58 * uWetSheenStrength) * sTreadWeight;
           }
         }
         if (stoneHoarfrost > 0.005) {
           vec3 fV = normalize(cameraPosition - vStoneWorldPos);
           vec3 fN = normalize(vStoneWorldNormal);
           float fNdotV = max(dot(fN, fV), 0.0);
           float fGrazing = pow(1.0 - fNdotV, 3.0);
           float fNdotH = max(dot(fN, normalize(normalize(uSunDir) + fV)), 0.0);
           outgoingLight += mix(vec3(0.84, 0.93, 1.0), uSkySheen, 0.32) * fGrazing * stoneHoarfrost * 0.26;
           outgoingLight += vec3(0.92, 0.97, 1.0) * pow(fNdotH, 68.0) * stoneHoarfrost * 0.45;
         }
         if (stoneRimeFrost > 0.005 && sCamDist < 120.0) {
           float rDistFade = 1.0 - smoothstep(65.0, 120.0, sCamDist);
           vec3 rV = normalize(cameraPosition - vStoneWorldPos);
           vec3 rN = normalize(vStoneWorldNormal);
           float rNdotV = max(dot(rN, rV), 0.0);
           float rGrazing = pow(1.0 - rNdotV, 3.4);
           float rNdotH = max(dot(rN, normalize(normalize(uSunDir) + rV)), 0.0);
           float rDirect = smoothstep(0.01, 0.16, dot(reflectedLight.directDiffuse, vec3(0.3333)));
           outgoingLight += mix(vec3(0.80, 0.91, 1.0), uSkySheen, 0.30) * rGrazing * stoneRimeFrost * 0.22 * rDistFade;
           outgoingLight += vec3(0.92, 0.97, 1.0) * pow(rNdotH, 84.0) * rDirect * stoneRimeFrost * 0.52 * rDistFade;
         }
         #include <opaque_fragment>`
      );
    };
  }

  _buildShorelineCobbles() {
    let seed = 319427;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const placements = [];
    const maxCobbles = 320;
    const tryAdd = (x, z, sizeBias = 1.0) => {
      if (placements.length >= maxCobbles) return;
      if (!this._inBounds(x, z, 3)) return;
      const y = this.getHeight(x, z) - 0.12;
      const sx = (0.36 + rand() * 0.72) * sizeBias;
      const sy = (0.16 + rand() * 0.26) * sizeBias;
      const sz = (0.32 + rand() * 0.68) * sizeBias;
      placements.push({
        x,
        y,
        z,
        rx: (rand() - 0.5) * 0.35,
        ry: rand() * Math.PI * 2,
        rz: (rand() - 0.5) * 0.35,
        sx,
        sy,
        sz,
        cPick: rand(),
      });
    };

    // 1) Beebe Lake outer shoreline & Beebe Island ring
    const sampleRing = (ring, targetCount) => {
      if (!ring || ring.length < 3) return;
      let perim = 0;
      const segLens = [];
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i];
        const b = ring[(i + 1) % ring.length];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        segLens.push(len);
        perim += len;
      }
      const step = perim / Math.max(1, targetCount);
      let acc = step * 0.5;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i];
        const b = ring[(i + 1) % ring.length];
        const len = segLens[i] || 1;
        const nx = -(b[1] - a[1]) / len;
        const nz = (b[0] - a[0]) / len;
        while (acc < len) {
          const t = acc / len;
          const px = a[0] + (b[0] - a[0]) * t;
          const pz = a[1] + (b[1] - a[1]) * t;
          const sign = pointInPolygon(px + nx * 1.2, pz + nz * 1.2, BEEBE_LAKE) ? -1 : 1;
          const bankOff = (0.5 + rand() * 2.1) * sign;
          const cx = px + nx * bankOff + (rand() - 0.5) * 0.9;
          const cz = pz + nz * bankOff + (rand() - 0.5) * 0.9;
          if (!pointInPolygon(cx, cz, BEEBE_LAKE)) {
            tryAdd(cx, cz, 0.85 + rand() * 0.45);
          }
          acc += step * (0.7 + rand() * 0.6);
        }
        acc -= len;
      }
    };

    sampleRing(BEEBE_LAKE.outer, 130);
    for (const hole of BEEBE_LAKE.holes) {
      sampleRing(hole, 40);
    }

    // 2) Fall Creek & Cascadilla Creek cascade banks
    for (const s of this.streams) {
      if (s.name !== 'Fall Creek' && s.name !== 'Cascadilla Creek') continue;
      for (let i = 1; i < s.pts.length - 1 && placements.length < maxCobbles; i++) {
        const isCascade = s.grade[i] > CASCADE_GRADE * 0.65;
        if (!isCascade && rand() > 0.16) continue;
        if (isCascade && rand() > 0.52) continue;
        const [px, pz] = s.pts[i];
        const [nx, nz] = s.normals[i];
        const side = rand() > 0.5 ? 1 : -1;
        const dist = s.halfW + 0.5 + rand() * 2.4;
        const cx = px + nx * side * dist + (rand() - 0.5) * 1.0;
        const cz = pz + nz * side * dist + (rand() - 0.5) * 1.0;
        tryAdd(cx, cz, isCascade ? 1.05 + rand() * 0.55 : 0.8 + rand() * 0.4);
      }
    }

    if (!placements.length) return;

    const stoneGeo = new THREE.DodecahedronGeometry(1, 0);
    const stoneMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      flatShading: true,
      roughness: 0.88,
      metalness: 0.04,
    });
    this._patchGorgeStoneMaterial(stoneMat);
    const cobbleMesh = new THREE.InstancedMesh(stoneGeo, stoneMat, placements.length);
    cobbleMesh.castShadow = false;
    cobbleMesh.receiveShadow = true;

    const palette = [
      new THREE.Color('#565a5e'), // wet Devonian shale
      new THREE.Color('#6a6d70'), // weathered gray stone
      new THREE.Color('#494d50'), // dark slate
      new THREE.Color('#5b6454'), // mossy gorge boulder
      new THREE.Color('#7a756b'), // pale river cobble
    ];
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    for (let i = 0; i < placements.length; i++) {
      const p = placements[i];
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rx, p.ry, p.rz);
      dummy.scale.set(p.sx, p.sy, p.sz);
      dummy.updateMatrix();
      cobbleMesh.setMatrixAt(i, dummy.matrix);

      tmpCol.copy(palette[Math.floor(p.cPick * palette.length)]);
      tmpCol.multiplyScalar(0.88 + ((i * 29) % 23) * 0.01);
      cobbleMesh.setColorAt(i, tmpCol);
    }
    cobbleMesh.instanceMatrix.needsUpdate = true;
    if (cobbleMesh.instanceColor) cobbleMesh.instanceColor.needsUpdate = true;
    if (placements.length > 0) {
      try {
        cobbleMesh.computeBoundingSphere();
        cobbleMesh.computeBoundingBox();
      } catch { /* ignore */ }
    }

    this._cobblePlacements = placements.map((p) => ({ x: p.x, z: p.z, r: 0.35 }));
    this.cobbleMesh = cobbleMesh;
    this.group.add(cobbleMesh);
  }

  _buildShorelineReeds() {
    let seed = 874129;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Build one compact merged BufferGeometry: 5 arching tapered 3-segment reed blades + 2 cattail stalks with brown seed heads
    const positions = [];
    const colors = [];
    const indices = [];
    const pushVert = (x, y, z, r, g, b) => {
      const idx = positions.length / 3;
      positions.push(x, y, z);
      colors.push(r, g, b);
      return idx;
    };

    const rootCol = new THREE.Color('#2d4720');
    const midCol = new THREE.Color('#4d7332');
    const tipCol = new THREE.Color('#7c9a4d');
    const stalkCol = new THREE.Color('#476a2e');
    const headDark = new THREE.Color('#3b2617');
    const headMid = new THREE.Color('#4b3320');
    const headLight = new THREE.Color('#5d4029');
    const tmpC = new THREE.Color();

    // 5 arching tapered 3-segment reed blades (0.85m - 1.55m tall)
    const bladeSpecs = [
      { ang: 0.15, r0: 0.08, h: 1.48, lean: 0.42, w: 0.055 },
      { ang: 1.38, r0: 0.11, h: 1.18, lean: 0.36, w: 0.050 },
      { ang: 2.62, r0: 0.07, h: 1.55, lean: 0.46, w: 0.056 },
      { ang: 3.92, r0: 0.12, h: 0.96, lean: 0.30, w: 0.048 },
      { ang: 5.18, r0: 0.09, h: 1.32, lean: 0.38, w: 0.052 },
    ];
    for (const b of bladeSpecs) {
      const ca = Math.cos(b.ang);
      const sa = Math.sin(b.ang);
      const px = -sa;
      const pz = ca;
      const ox = ca * b.r0;
      const oz = sa * b.r0;
      const ringT = [0.0, 0.35, 0.70, 1.0];
      const ringW = [1.0, 0.78, 0.44, 0.04];
      const ringLean = [0.0, 0.16, 0.52, 1.0];
      const rows = [];
      for (let s = 0; s < 4; s++) {
        const t = ringT[s];
        const y = t * b.h;
        const dist = ringLean[s] * b.lean;
        const cx = ox + ca * dist;
        const cz = oz + sa * dist;
        const hw = b.w * ringW[s];
        if (t < 0.5) tmpC.copy(rootCol).lerp(midCol, t * 2);
        else tmpC.copy(midCol).lerp(tipCol, (t - 0.5) * 2);
        const l = pushVert(cx - px * hw, y, cz - pz * hw, tmpC.r, tmpC.g, tmpC.b);
        const r = pushVert(cx + px * hw, y, cz + pz * hw, tmpC.r, tmpC.g, tmpC.b);
        rows.push([l, r]);
      }
      for (let s = 0; s < 3; s++) {
        const [a0, a1] = rows[s];
        const [b0, b1] = rows[s + 1];
        indices.push(a0, a1, b0, a1, b1, b0);
      }
    }

    // 2 slender cattail stalks topped with low-poly 5-sided cylindrical chestnut seed heads
    const cattailSpecs = [
      { ang: 0.78, r0: 0.05, h: 1.46, lean: 0.14, headLen: 0.22, headRad: 0.028 },
      { ang: 3.35, r0: 0.09, h: 1.24, lean: 0.12, headLen: 0.19, headRad: 0.025 },
    ];
    for (const ct of cattailSpecs) {
      const ca = Math.cos(ct.ang);
      const sa = Math.sin(ct.ang);
      const px = -sa;
      const pz = ca;
      const ox = ca * ct.r0;
      const oz = sa * ct.r0;
      // Slender cross-fin stalk from base up past the seed head
      const sw = 0.014;
      const topX = ox + ca * ct.lean;
      const topZ = oz + sa * ct.lean;
      const tipY = ct.h + 0.10;
      const s0 = pushVert(ox - px * sw, 0, oz - pz * sw, rootCol.r, rootCol.g, rootCol.b);
      const s1 = pushVert(ox + px * sw, 0, oz + pz * sw, rootCol.r, rootCol.g, rootCol.b);
      const s2 = pushVert(topX - px * sw * 0.45, tipY, topZ - pz * sw * 0.45, stalkCol.r, stalkCol.g, stalkCol.b);
      const s3 = pushVert(topX + px * sw * 0.45, tipY, topZ + pz * sw * 0.45, stalkCol.r, stalkCol.g, stalkCol.b);
      indices.push(s0, s1, s2, s1, s3, s2);

      // Low-poly 5-sided cylindrical brown cattail head
      const sides = 5;
      const h0 = ct.h - ct.headLen;
      const h1 = ct.h;
      const hx0 = ox + ca * ct.lean * (h0 / tipY);
      const hz0 = oz + sa * ct.lean * (h0 / tipY);
      const hx1 = ox + ca * ct.lean * (h1 / tipY);
      const hz1 = oz + sa * ct.lean * (h1 / tipY);
      const botRing = [];
      const topRing = [];
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2;
        const dx = Math.cos(a) * ct.headRad;
        const dz = Math.sin(a) * ct.headRad;
        const colB = k % 2 === 0 ? headDark : headMid;
        const colT = k % 2 === 0 ? headMid : headLight;
        botRing.push(pushVert(hx0 + dx, h0, hz0 + dz, colB.r, colB.g, colB.b));
        topRing.push(pushVert(hx1 + dx, h1, hz1 + dz, colT.r, colT.g, colT.b));
      }
      const botCenter = pushVert(hx0, h0 - 0.015, hz0, headDark.r, headDark.g, headDark.b);
      const topCenter = pushVert(hx1, h1 + 0.018, hz1, headLight.r, headLight.g, headLight.b);
      for (let k = 0; k < sides; k++) {
        const kn = (k + 1) % sides;
        indices.push(botRing[k], botRing[kn], topRing[k], botRing[kn], topRing[kn], topRing[k]);
        indices.push(botCenter, botRing[kn], botRing[k]);
        indices.push(topCenter, topRing[k], topRing[kn]);
      }
    }

    const reedGeo = new THREE.BufferGeometry();
    reedGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    reedGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    reedGeo.setIndex(indices);
    reedGeo.computeVertexNormals();

    const reedMat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
    });
    reedMat.customProgramCacheKey = () => 'cornell-shore-reeds-v2';
    reedMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this._grassUniforms.uTime;
      shader.uniforms.uWindStrength = this._grassUniforms.uWindStrength;
      shader.uniforms.uWindDir = this._grassUniforms.uWindDir;
      shader.uniforms.uWindGust = this._grassUniforms.uWindGust;
      shader.uniforms.uGrassTint = this._grassUniforms.uGrassTint;
      shader.uniforms.uTipGlowColor = this._grassUniforms.uTipGlowColor;
      shader.uniforms.uTipGlowStrength = this._grassUniforms.uTipGlowStrength;
      shader.uniforms.uRainDroop = this._grassUniforms.uRainDroop;

      shader.vertexShader =
        'uniform float uTime;\nuniform float uWindStrength;\nuniform vec2 uWindDir;\nuniform float uWindGust;\nuniform float uRainDroop;\nvarying float vReedH;\n' +
        shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vReedH = clamp(position.y / 1.55, 0.0, 1.0);
         #ifdef USE_INSTANCING
           vec2 rRootXZ = instanceMatrix[3].xz;
           float rWave = dot(rRootXZ, uWindDir) * 0.11 - uTime * 1.85;
           float rGust = (0.40 + 0.60 * uWindGust) * (0.62 + 0.38 * sin(rWave) + 0.18 * sin(rWave * 1.85 + 1.3));
           float rBend = vReedH * vReedH * 0.28 * uWindStrength;
           vec2 rCross = vec2(-uWindDir.y, uWindDir.x);
           float rSway = cos(uTime * 1.45 + dot(rRootXZ, vec2(0.14, 0.11))) * 0.35;
           vec2 rWorldBend = uWindDir * (rGust * rBend) + rCross * (rSway * rBend);

           vec2 rAxX = instanceMatrix[0].xz;
           vec2 rAxZ = instanceMatrix[2].xz;
           rAxX /= max(length(rAxX), 0.0001);
           rAxZ /= max(length(rAxZ), 0.0001);
           transformed.xz += vec2(dot(rWorldBend, rAxX), dot(rWorldBend, rAxZ));
           float rBendLen = length(rWorldBend);
           transformed.y -= min(0.18, rBendLen * rBendLen * 0.28);
           if (uRainDroop > 0.001) {
             float rPhase = rRootXZ.x * 0.16 + rRootXZ.y * 0.13;
             float rDroop = vReedH * vReedH * uRainDroop;
             transformed.y -= rDroop * 0.18;
             vec2 rWorldDroop = vec2(sin(rPhase * 2.1), cos(rPhase * 1.7)) * rDroop * 0.14;
             transformed.xz += vec2(dot(rWorldDroop, rAxX), dot(rWorldDroop, rAxZ));
           }
         #endif`
      );

      shader.fragmentShader =
        'uniform vec3 uGrassTint;\nuniform vec3 uTipGlowColor;\nuniform float uTipGlowStrength;\nvarying float vReedH;\n' +
        shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         diffuseColor.rgb *= uGrassTint;`
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `outgoingLight += uTipGlowColor * uTipGlowStrength * smoothstep(0.45, 1.0, vReedH);
         #include <opaque_fragment>`
      );
    };

    const placements = [];
    const maxReeds = 620;
    const tryAdd = (x, z, scaleBias = 1.0) => {
      if (placements.length >= maxReeds) return;
      if (!this._inBounds(x, z, 3)) return;
      if (this.getSlope(x, z) >= 0.55) return;
      const meshY = this.getMeshHeight(x, z);
      const demY = this.getHeight(x, z);
      const y = Math.min(meshY, demY) - 0.14;
      const s = (0.78 + rand() * 0.46) * scaleBias;
      const sy = s * (0.85 + rand() * 0.34);
      placements.push({
        x,
        y,
        z,
        yaw: rand() * Math.PI * 2,
        s,
        sy,
        cPick: rand(),
      });
    };

    // 1) Beebe Lake outer shoreline & Beebe Island shallow-margin perimeter (-0.4m to +2.2m)
    const sampleLakeRing = (ring, targetCount) => {
      if (!ring || ring.length < 3) return;
      let perim = 0;
      const segLens = [];
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i];
        const b = ring[(i + 1) % ring.length];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        segLens.push(len);
        perim += len;
      }
      const step = perim / Math.max(1, targetCount);
      let acc = step * 0.35;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i];
        const b = ring[(i + 1) % ring.length];
        const len = segLens[i] || 1;
        const nx = -(b[1] - a[1]) / len;
        const nz = (b[0] - a[0]) / len;
        while (acc < len && placements.length < maxReeds) {
          const t = acc / len;
          const px = a[0] + (b[0] - a[0]) * t;
          const pz = a[1] + (b[1] - a[1]) * t;
          const sign = pointInPolygon(px + nx * 1.2, pz + nz * 1.2, BEEBE_LAKE) ? -1 : 1;
          const bankOff = (-0.4 + rand() * 2.6) * sign;
          const cx = px + nx * bankOff + (rand() - 0.5) * 0.75;
          const cz = pz + nz * bankOff + (rand() - 0.5) * 0.75;
          tryAdd(cx, cz, 0.92 + rand() * 0.28);
          acc += step * (0.55 + rand() * 0.85);
        }
        acc -= len;
      }
    };

    sampleLakeRing(BEEBE_LAKE.outer, 390);
    for (const hole of BEEBE_LAKE.holes) {
      sampleLakeRing(hole, 140);
    }

    // 2) Sparse riparian clusters along calm Fall Creek backwaters
    for (const s of this.streams) {
      if (s.name !== 'Fall Creek') continue;
      for (let i = 2; i < s.pts.length - 2 && placements.length < maxReeds; i++) {
        if (s.grade[i] >= CASCADE_GRADE * 0.35) continue;
        if (rand() > 0.22) continue;
        const [px, pz] = s.pts[i];
        const [nx, nz] = s.normals[i];
        const side = rand() > 0.5 ? 1 : -1;
        const dist = s.halfW + 0.1 + rand() * 1.8;
        const cx = px + nx * side * dist + (rand() - 0.5) * 0.8;
        const cz = pz + nz * side * dist + (rand() - 0.5) * 0.8;
        tryAdd(cx, cz, 0.82 + rand() * 0.28);
      }
    }

    if (!placements.length) return;

    const reedMesh = new THREE.InstancedMesh(reedGeo, reedMat, placements.length);
    reedMesh.castShadow = false;
    reedMesh.receiveShadow = true;
    reedMesh.frustumCulled = false;
    reedMesh.userData.noBatch = true;

    const tintPalette = [
      new THREE.Color('#eef4e4'),
      new THREE.Color('#e2ebd6'),
      new THREE.Color('#f4f6ea'),
      new THREE.Color('#dce6cf'),
      new THREE.Color('#ebe8d5'),
    ];
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    for (let i = 0; i < placements.length; i++) {
      const p = placements[i];
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.scale.set(p.s, p.sy, p.s);
      dummy.updateMatrix();
      reedMesh.setMatrixAt(i, dummy.matrix);

      tmpCol.copy(tintPalette[Math.floor(p.cPick * tintPalette.length)]);
      tmpCol.multiplyScalar(0.92 + ((i * 31) % 17) * 0.01);
      reedMesh.setColorAt(i, tmpCol);
    }
    reedMesh.instanceMatrix.needsUpdate = true;
    if (reedMesh.instanceColor) reedMesh.instanceColor.needsUpdate = true;
    if (placements.length > 0) {
      try {
        reedMesh.computeBoundingSphere();
        reedMesh.computeBoundingBox();
      } catch { /* ignore */ }
    }

    this._reedPlacements = placements.map((p) => ({ x: p.x, z: p.z, r: 0.45 }));
    this.reedMesh = reedMesh;
    this.group.add(reedMesh);
  }

  _buildGorgeOutcrops() {
    let seed = 640277;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const corridor = [];
    for (const s of this.streams) {
      if (s.name !== 'Fall Creek' && s.name !== 'Cascadilla Creek') continue;
      s.pts.forEach((p, i) => corridor.push({ p, n: s.normals[i], halfW: s.halfW }));
    }
    if (!corridor.length) return;

    const ground = (x, z) => Math.min(this.getHeight(x, z), this.getMeshHeight(x, z));
    const up = new THREE.Vector3(0, 1, 0);
    const normal = new THREE.Vector3();
    const rim = new THREE.Vector3();
    const tilt = new THREE.Quaternion();
    const yaw = new THREE.Quaternion();
    const placements = [];

    for (let a = 0; a < 16000 && placements.length < OUTCROP_TARGET; a++) {
      const { p, n, halfW } = corridor[Math.floor(rand() * corridor.length)];
      const off = (halfW + OUTCROP_WATER_MIN + rand() * OUTCROP_WATER_MAX) * (rand() > 0.5 ? 1 : -1);
      const x = p[0] + n[0] * off + (rand() - 0.5) * 3;
      const z = p[1] + n[1] * off + (rand() - 0.5) * 3;
      if (!this._inBounds(x, z, 4)) continue;
      const wd = this.getWaterDistance(x, z);
      if (wd < OUTCROP_WATER_MIN || wd > OUTCROP_WATER_MAX) continue;
      const slope = this.getSlope(x, z, 3);
      if (slope < OUTCROP_SLOPE_MIN || slope > OUTCROP_SLOPE_MAX) continue;
      if (placements.some((q) => Math.hypot(q.x - x, q.z - z) < 2.6)) continue;

      const sx = 0.7 + rand() * 1.5;
      const sy = 0.32 + rand() * 0.53;
      const sz = 0.6 + rand() * 1.3;
      normal.set(
        this.getHeight(x - 3, z) - this.getHeight(x + 3, z),
        6,
        this.getHeight(x, z - 3) - this.getHeight(x, z + 3)
      ).normalize();
      // Ledges lean out of the slope slightly instead of lying perfectly flush with it
      tilt.setFromUnitVectors(up, normal.lerp(up, 0.18).normalize());
      yaw.setFromAxisAngle(up, rand() * Math.PI * 2);
      const quat = tilt.clone().multiply(yaw);

      // Lower the block until its whole mid-height rim is buried, so no downhill edge hangs in the air
      let y = ground(x, z) - 0.35 * sy;
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2;
        rim.set(Math.cos(ang) * sx * 0.95, -0.25 * sy, Math.sin(ang) * sz * 0.95).applyQuaternion(quat);
        y = Math.min(y, ground(x + rim.x, z + rim.z) - rim.y);
      }
      if (y + 0.55 * sy < this.getMeshHeight(x, z)) continue;

      placements.push({ x, y, z, quat, sx, sy, sz, damp: 1 - smoothstep(4, 16, wd), cPick: rand(), shade: rand() });
    }
    if (!placements.length) return;

    // Two stepped horizontal Devonian shale bench/overhang tiers merged into one draw-call geometry
    const lowerTier = new THREE.DodecahedronGeometry(1, 0);
    const lp = lowerTier.attributes.position;
    for (let i = 0; i < lp.count; i++) {
      const y = lp.getY(i);
      const terrace = Math.sign(y) * Math.min(Math.abs(y), 0.72);
      const yMapped = -0.32 + terrace * 0.56; // [-0.72, +0.08] lower bench plinth
      const overhangLip = y > 0.15 ? 1.06 : 0.98;
      const flare = (1.02 + (0.72 - Math.abs(terrace)) * 0.14) * overhangLip;
      lp.setXYZ(i, lp.getX(i) * flare, yMapped, lp.getZ(i) * flare);
    }

    const upperTier = new THREE.DodecahedronGeometry(1, 0);
    const upPos = upperTier.attributes.position;
    for (let i = 0; i < upPos.count; i++) {
      const y = upPos.getY(i);
      const terrace = Math.sign(y) * Math.min(Math.abs(y), 0.72);
      const yMapped = 0.34 + terrace * 0.53; // [-0.04, +0.72] upper stepped overhang tier
      const crownOverhang = y > 0.2 ? 1.08 : 0.94;
      const flare = (0.76 + (0.72 - Math.abs(terrace)) * 0.12) * crownOverhang;
      upPos.setXYZ(i, upPos.getX(i) * flare + 0.12, yMapped, upPos.getZ(i) * flare + 0.05);
    }

    const mergedPos = new Float32Array((lp.count + upPos.count) * 3);
    mergedPos.set(lp.array, 0);
    mergedPos.set(upPos.array, lp.count * 3);
    lowerTier.dispose();
    upperTier.dispose();

    const blockGeo = new THREE.BufferGeometry();
    blockGeo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
    blockGeo.computeVertexNormals();

    const outcropMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      flatShading: true,
      roughness: 0.88,
      metalness: 0.04,
    });
    this._patchGorgeStoneMaterial(outcropMat);
    const outcrops = new THREE.InstancedMesh(
      blockGeo,
      outcropMat,
      placements.length
    );
    outcrops.castShadow = false;
    outcrops.receiveShadow = true;

    const slate = new THREE.Color('#3a3d43');
    const darkSlate = new THREE.Color('#2f3237');
    const siltstone = new THREE.Color('#625a4d');
    const mossy = new THREE.Color('#46503f');
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const tint = new THREE.Color();
    placements.forEach((p, i) => {
      matrix.compose(position.set(p.x, p.y, p.z), p.quat, scale.set(p.sx, p.sy, p.sz));
      outcrops.setMatrixAt(i, matrix);
      if (p.cPick < 0.2 + p.damp * 0.3) tint.copy(mossy);
      else if (p.cPick < 0.62) tint.copy(slate).lerp(darkSlate, p.shade);
      else tint.copy(siltstone).lerp(slate, p.shade * 0.5);
      outcrops.setColorAt(i, tint.multiplyScalar(0.9 + p.shade * 0.25));
    });

    outcrops.instanceMatrix.needsUpdate = true;
    if (outcrops.instanceColor) outcrops.instanceColor.needsUpdate = true;
    if (placements.length > 0) {
      try {
        outcrops.computeBoundingSphere();
        outcrops.computeBoundingBox();
      } catch { /* ignore */ }
    }

    this._gorgeOutcrops = placements;
    this.gorgeOutcropMesh = outcrops;
    this.group.add(outcrops);
  }

  _compactInstancedMesh(mesh, placements, isBlocked) {
    if (!mesh || !Array.isArray(placements) || !placements.length) return placements || [];
    const matrix = new THREE.Matrix4();
    const hasColor = Boolean(mesh.instanceColor);
    const tint = new THREE.Color();
    const kept = [];
    for (let i = 0; i < placements.length; i++) {
      const p = placements[i];
      if (isBlocked(p.x, p.z, p.r)) continue;
      const dst = kept.length;
      if (dst !== i) {
        mesh.getMatrixAt(i, matrix);
        mesh.setMatrixAt(dst, matrix);
        if (hasColor) {
          mesh.getColorAt(i, tint);
          mesh.setColorAt(dst, tint);
        }
      }
      kept.push(p);
    }
    mesh.count = kept.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (hasColor) mesh.instanceColor.needsUpdate = true;
    if (mesh.count > 0) {
      try {
        mesh.computeBoundingSphere();
        mesh.computeBoundingBox();
      } catch { /* ignore */ }
    }
    return kept;
  }

  // Drops outcrops, quad grass, shoreline reeds & cobbles for which isBlocked(x, z, radius) is true
  removeGorgeOutcrops(isBlocked) {
    const mesh = this.gorgeOutcropMesh;
    if (mesh) {
      const matrix = new THREE.Matrix4();
      const tint = new THREE.Color();
      const kept = [];
      this._gorgeOutcrops.forEach((p, i) => {
        if (isBlocked(p.x, p.z, Math.max(p.sx, p.sz))) return;
        mesh.getMatrixAt(i, matrix);
        mesh.getColorAt(i, tint);
        mesh.setMatrixAt(kept.length, matrix);
        mesh.setColorAt(kept.length, tint);
        kept.push(p);
      });
      this._gorgeOutcrops = kept;
      mesh.count = kept.length;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      if (mesh.count > 0) {
        try {
          mesh.computeBoundingSphere();
          mesh.computeBoundingBox();
        } catch { /* ignore */ }
      }
    }
    if (this.grassMesh && this._grassPlacements) {
      const gMesh = this.grassMesh;
      const gPlacements = this._grassPlacements;
      const gMat = new THREE.Matrix4();
      const gPos = new THREE.Vector3();
      const gQuat = new THREE.Quaternion();
      const gScl = new THREE.Vector3();
      const hasColor = Boolean(gMesh.instanceColor);
      const gTint = new THREE.Color();
      const warmEdgeTint = new THREE.Color('#8f844c');
      const keptGrass = [];
      for (let i = 0; i < gPlacements.length; i++) {
        const p = gPlacements[i];
        if (isBlocked(p.x, p.z, p.r)) continue;
        const dst = keptGrass.length;
        const nearMargin = isBlocked(p.x, p.z, p.r + 1.8);
        if (nearMargin || dst !== i) {
          gMesh.getMatrixAt(i, gMat);
          if (hasColor) gMesh.getColorAt(i, gTint);
          if (nearMargin) {
            const innerHit = isBlocked(p.x, p.z, p.r + 0.9) ? 1 : 0;
            let cardHits = 0;
            if (isBlocked(p.x + 1.8, p.z, p.r)) cardHits++;
            if (isBlocked(p.x - 1.8, p.z, p.r)) cardHits++;
            if (isBlocked(p.x, p.z + 1.8, p.r)) cardHits++;
            if (isBlocked(p.x, p.z - 1.8, p.r)) cardHits++;
            const marginT = Math.min(1, Math.max(0, innerHit * 0.65 + (cardHits / 4) * 0.35 + 0.15));
            const yTaper = 0.72 - 0.27 * marginT; // smoothly in [0.45, 0.72]
            const xzTaper = 0.88 + 0.12 * (1 - marginT);
            gMat.decompose(gPos, gQuat, gScl);
            if (Number.isFinite(gScl.y) && gScl.y > 0.01) {
              gScl.y *= yTaper;
              gScl.x *= xzTaper;
              gScl.z *= xzTaper;
              gMat.compose(gPos, gQuat, gScl);
            }
            if (hasColor) {
              gTint.lerp(warmEdgeTint, 0.18 * marginT);
            }
          }
          gMesh.setMatrixAt(dst, gMat);
          if (hasColor) gMesh.setColorAt(dst, gTint);
        }
        keptGrass.push(p);
      }
      gMesh.count = keptGrass.length;
      gMesh.instanceMatrix.needsUpdate = true;
      if (hasColor) gMesh.instanceColor.needsUpdate = true;
      if (gMesh.count > 0) {
        try {
          gMesh.computeBoundingSphere();
          gMesh.computeBoundingBox();
        } catch { /* ignore */ }
      }
      this._grassPlacements = keptGrass;
    }
    if (this.reedMesh && this._reedPlacements) {
      this._reedPlacements = this._compactInstancedMesh(this.reedMesh, this._reedPlacements, isBlocked);
    }
    if (this.cobbleMesh && this._cobblePlacements) {
      this._cobblePlacements = this._compactInstancedMesh(this.cobbleMesh, this._cobblePlacements, isBlocked);
    }
  }

  _buildQuadGrass() {
    // Compact 3-blade crossed-tuft BufferGeometry (3 intersecting 2-segment tapered quads with AO vertex gradient)
    const positions = [];
    const normals = [];
    const colors = [];
    const indices = [];

    const bladeCount = 3;
    const baseHalfW = 0.085;
    const midHalfW = 0.052;
    const tipHalfW = baseHalfW * 0.15;
    const bladeH = 0.38;

    for (let b = 0; b < bladeCount; b++) {
      const ang = (b / bladeCount) * Math.PI + (b === 1 ? 0.14 : -0.09);
      const tx = Math.cos(ang);
      const tz = Math.sin(ang);
      // Forward arch direction perpendicular to blade plane
      const nx = -tz;
      const nz = tx;
      const archMid = 0.028;
      const archTip = 0.082;
      const hScale = b === 0 ? 1.06 : (b === 1 ? 0.94 : 0.86);
      const hMid = bladeH * hScale * 0.52;
      const hTip = bladeH * hScale;
      const baseIdx = positions.length / 3;

      const rows = [
        { y: 0, hw: baseHalfW, arch: 0, ao: 0.36 },
        { y: hMid, hw: midHalfW, arch: archMid, ao: 0.80 },
        { y: hTip, hw: tipHalfW, arch: archTip, ao: 1.14 },
      ];
      for (const r of rows) {
        positions.push(
          -tx * r.hw + nx * r.arch, r.y, -tz * r.hw + nz * r.arch,
          tx * r.hw + nx * r.arch, r.y, tz * r.hw + nz * r.arch
        );
        // Upward-tilted normals for soft sunlit turf shading
        normals.push(
          nx * 0.35, 0.936, nz * 0.35,
          nx * 0.35, 0.936, nz * 0.35
        );
        colors.push(r.ao, r.ao, r.ao, r.ao, r.ao, r.ao);
      }
      indices.push(
        baseIdx + 0, baseIdx + 1, baseIdx + 2,
        baseIdx + 2, baseIdx + 1, baseIdx + 3,
        baseIdx + 2, baseIdx + 3, baseIdx + 4,
        baseIdx + 4, baseIdx + 3, baseIdx + 5
      );
    }

    const tuftGeo = new THREE.BufferGeometry();
    tuftGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    tuftGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    tuftGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    tuftGeo.setIndex(indices);

    const grassMat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
    });
    grassMat.customProgramCacheKey = () => 'cornell-quad-grass-v9';
    grassMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this._grassUniforms.uTime;
      shader.uniforms.uWindStrength = this._grassUniforms.uWindStrength;
      shader.uniforms.uWindDir = this._grassUniforms.uWindDir;
      shader.uniforms.uWindGust = this._grassUniforms.uWindGust;
      shader.uniforms.uPlayerPos = this._grassUniforms.uPlayerPos;
      shader.uniforms.uTrampleRadius = this._grassUniforms.uTrampleRadius;
      shader.uniforms.uGrassTint = this._grassUniforms.uGrassTint;
      shader.uniforms.uTipGlowColor = this._grassUniforms.uTipGlowColor;
      shader.uniforms.uTipGlowStrength = this._grassUniforms.uTipGlowStrength;
      shader.uniforms.uRainDroop = this._grassUniforms.uRainDroop;
      shader.uniforms.uDewSparkle = this._grassUniforms.uDewSparkle;
      shader.uniforms.uFrostSparkle = this._grassUniforms.uFrostSparkle;
      shader.uniforms.uSnowBlend = this._terrainUniforms.uSnowBlend;
      shader.uniforms.uRainWet = this._terrainUniforms.uRainWet;
      shader.uniforms.uSpringBloom = this._terrainUniforms.uSpringBloom;
      shader.uniforms.uAutumnLeafScatter = this._terrainUniforms.uAutumnLeafScatter;
      shader.uniforms.uSeasonTint = this._terrainUniforms.uSeasonTint;
      shader.uniforms.uSunDir = this._terrainUniforms.uSunDir;
      shader.uniforms.uSkySheen = this._terrainUniforms.uSkySheen;

      shader.vertexShader =
        `uniform float uTime;
         uniform float uWindStrength;
         uniform vec2 uWindDir;
         uniform float uWindGust;
         uniform vec3 uPlayerPos;
         uniform float uTrampleRadius;
         uniform float uRainDroop;
         varying float vGrassH;
         varying float vWindGust;
         varying float vGustWave;
         varying vec2 vGrassWorldXZ;
         varying vec3 vGrassWorldPos;

         float grassWindHash(vec2 p) {
           vec3 q = fract(vec3(p.xyx) * 0.1031);
           q += dot(q, q.yzx + 33.33);
           return fract((q.x + q.y) * q.z);
         }

         float grassWindNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           f = f * f * (3.0 - 2.0 * f);
           return mix(
             mix(grassWindHash(i), grassWindHash(i + vec2(1.0, 0.0)), f.x),
             mix(grassWindHash(i + vec2(0.0, 1.0)), grassWindHash(i + vec2(1.0, 1.0)), f.x),
             f.y
           );
         }
` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vGrassH = clamp(position.y / 0.40, 0.0, 1.0);
         vWindGust = 0.0;
         vGustWave = 0.5;
         vGrassWorldXZ = vec2(0.0);
         vGrassWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
         #ifdef USE_INSTANCING
           vec3 bladeRoot = instanceMatrix[3].xyz;
           vec2 rootXZ = bladeRoot.xz;
           vGrassWorldXZ = rootXZ;

           float broad = grassWindNoise(rootXZ * 0.022 - uWindDir * uTime * 0.42);
           float swell = 0.5 + 0.5 * sin(dot(rootXZ, uWindDir) * 0.09 - uTime * 1.45 + broad * 2.4);
           float eddy = grassWindNoise(rootXZ * 0.075 - uWindDir * uTime * 0.78 + 11.3);
           float gust = clamp((broad * 0.52 + swell * 0.34 + eddy * 0.14) * (0.65 + 0.70 * uWindGust), 0.0, 1.0);
           vWindGust = gust;

           // Coherent rolling macro gust wave crest/trough aligned with uWindDir and uTime
           float alongWind = dot(rootXZ, uWindDir);
           float acrossWind = dot(rootXZ, vec2(-uWindDir.y, uWindDir.x));
           float waveWarp = grassWindNoise(rootXZ * 0.018 - uWindDir * uTime * 0.24) * 2.2
             + sin(acrossWind * 0.045 + uTime * 0.35) * 0.65;
           float macroWave = 0.5 + 0.5 * sin(alongWind * 0.145 - uTime * 1.85 + waveWarp);
           float secondWave = 0.5 + 0.5 * sin(alongWind * 0.072 - uTime * 1.05 + broad * 1.9);
           vGustWave = clamp((macroWave * 0.64 + secondWave * 0.36) * (0.55 + 0.45 * gust), 0.0, 1.0);

           float bendH = vGrassH * vGrassH;
           vec2 crossDir = vec2(-uWindDir.y, uWindDir.x);
           float primaryBend = (0.10 + gust * 0.28) * uWindStrength * bendH;
           float crossBend = (eddy - 0.5) * 0.14 * uWindStrength * bendH;
           float flutter = sin(uTime * 5.2 + dot(rootXZ, vec2(1.7, 2.3))) * bendH * vGrassH * 0.06 * uWindStrength;
           vec2 worldBend = uWindDir * (primaryBend + flutter) + crossDir * crossBend;

           vec2 axX = instanceMatrix[0].xz;
           vec2 axZ = instanceMatrix[2].xz;
           axX /= max(length(axX), 0.0001);
           axZ /= max(length(axZ), 0.0001);

           transformed.xz += vec2(dot(worldBend, axX), dot(worldBend, axZ));
           float bendLen = length(worldBend);
           transformed.y -= min(0.14, bendLen * bendLen * 0.38);

           if (uRainDroop > 0.001) {
             float droop = bendH * uRainDroop;
             transformed.y -= droop * 0.10;
             float droopAng = dot(rootXZ, vec2(0.37, 0.29));
             vec2 worldDroop = vec2(sin(droopAng), cos(droopAng)) * droop * 0.08;
             transformed.xz += vec2(dot(worldDroop, axX), dot(worldDroop, axZ));
           }

           vec2 toBlade = bladeRoot.xz - uPlayerPos.xz;
           float pDist = length(toBlade);
           float vertGate = 1.0 - smoothstep(1.8, 3.2, abs((uPlayerPos.y - 1.1) - bladeRoot.y));
           float trample = (1.0 - smoothstep(0.22, uTrampleRadius, pDist)) * vertGate;
           if (trample > 0.001) {
             vec2 pushXZ = toBlade / max(pDist, 0.001);
             vec2 localPush = vec2(dot(pushXZ, axX), dot(pushXZ, axZ));
             transformed.xz += localPush * vGrassH * trample * 0.44;
             transformed.y *= mix(1.0, 0.30, trample * smoothstep(0.12, 0.85, vGrassH));
           }
           vGrassWorldPos = (modelMatrix * (instanceMatrix * vec4(transformed, 1.0))).xyz;
         #endif`
      );

      shader.fragmentShader =
        `uniform vec3 uGrassTint;
         uniform vec3 uTipGlowColor;
         uniform float uTipGlowStrength;
         uniform float uWindStrength;
         uniform vec2 uWindDir;
         uniform vec3 uSunDir;
         uniform vec3 uSkySheen;
         uniform float uSnowBlend;
         uniform float uRainWet;
         uniform float uSpringBloom;
         uniform float uAutumnLeafScatter;
         uniform vec3 uSeasonTint;
         uniform float uDewSparkle;
         uniform float uFrostSparkle;
         varying float vGrassH;
         varying float vWindGust;
         varying float vGustWave;
         varying vec2 vGrassWorldXZ;
         varying vec3 vGrassWorldPos;

         float grassFragHash(vec2 p) {
           vec3 q = fract(vec3(p.xyx) * 0.1031);
           q += dot(q, q.yzx + 33.33);
           return fract((q.x + q.y) * q.z);
         }

         float grassFragNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           f = f * f * (3.0 - 2.0 * f);
           return mix(
             mix(grassFragHash(i), grassFragHash(i + vec2(1.0, 0.0)), f.x),
             mix(grassFragHash(i + vec2(0.0, 1.0)), grassFragHash(i + vec2(1.0, 1.0)), f.x),
             f.y
           );
         }

         float grassQuadMask(vec2 p, vec2 lo, vec2 hi, float feather) {
           vec2 a = smoothstep(lo, lo + feather, p);
           vec2 b = 1.0 - smoothstep(hi - feather, hi, p);
           return a.x * a.y * b.x * b.y;
         }

         float grassStripeFade(float phase) {
           return 1.0 - smoothstep(0.9, 2.6, fwidth(phase));
         }
` + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float gPatch = grassFragNoise(vGrassWorldXZ * 0.045) * 0.65 + grassFragNoise(vGrassWorldXZ * 0.13 + 7.4) * 0.35;
         vec3 meadowShift = mix(vec3(0.92, 0.96, 0.94), vec3(1.08, 1.05, 0.94), gPatch);
         float grassAo = mix(0.62, 1.08, smoothstep(0.0, 0.85, vGrassH));
         vec2 gEdgeWarp = (vec2(
           grassFragNoise(vGrassWorldXZ * 0.085 + 5.7),
           grassFragNoise(vGrassWorldXZ * 0.085 - 11.3)
         ) - 0.5) * 6.5;
         vec2 gQPos = vGrassWorldXZ + gEdgeWarp;
         float gMArts = grassQuadMask(gQPos, vec2(-40.0, -292.0), vec2(62.0, -32.0), 7.5);
         float gMAg = grassQuadMask(gQPos, vec2(458.0, -102.0), vec2(634.0, -62.0), 6.0);
         float gMPew = grassQuadMask(gQPos, vec2(22.0, 332.0), vec2(128.0, 405.0), 6.5);
         float gMMask = clamp(gMArts + gMAg + gMPew, 0.0, 1.0);
         float gMowedTint = 1.0;
         if (gMMask > 0.005) {
           float gDist = length(vGrassWorldXZ - cameraPosition.xz);
           float gDistFade = 1.0 - smoothstep(135.0, 310.0, gDist);
           float gPArts = dot(vGrassWorldXZ, vec2(0.996, 0.087)) * 0.85;
           float gPAg = dot(vGrassWorldXZ, vec2(0.087, 0.996)) * 0.85;
           float gPPew = dot(vGrassWorldXZ, vec2(0.866, 0.500)) * 0.85;
           float gStripe = clamp(
             sin(gPArts) * grassStripeFade(gPArts) * gMArts
             + sin(gPAg) * grassStripeFade(gPAg) * gMAg
             + sin(gPPew) * grassStripeFade(gPPew) * gMPew,
             -1.0,
             1.0
           );
           float gWet = uRainWet * (1.0 - uSnowBlend);
           gMowedTint = 1.0 + gStripe * 0.045 * gMMask * gDistFade * (1.0 - uSnowBlend) * (1.0 - 0.35 * gWet);
         }
         diffuseColor.rgb *= uGrassTint * meadowShift * grassAo * gMowedTint;
         // Subtle mid-to-base darkening in rolling wind-gust troughs (0.85..1.0), suppressed by snow
         float gWindGate = clamp(uWindStrength * 0.85, 0.0, 1.0) * (1.0 - uSnowBlend);
         float gTroughBand = (1.0 - smoothstep(0.18, 0.66, vGustWave)) * (1.0 - smoothstep(0.32, 0.92, vGrassH));
         diffuseColor.rgb *= mix(1.0, 0.85, gTroughBand * gWindGate);
         // Blend blade bases smoothly toward underlying terrain turf tone to eliminate hard root seams
         float rootBlend = 1.0 - smoothstep(0.0, 0.25, vGrassH);
         if (rootBlend > 0.005) {
           vec3 terrainTurfTone = mix(${glslColor('#3e6638')}, ${glslColor('#4d7640')}, gPatch) * uSeasonTint;
           terrainTurfTone *= mix(vec3(1.0), vec3(0.76, 0.78, 0.80), uRainWet * (1.0 - uSnowBlend));
           terrainTurfTone = mix(terrainTurfTone, ${glslColor('#dce5ef')}, uSnowBlend * 0.85);
           diffuseColor.rgb = mix(diffuseColor.rgb, terrainTurfTone, rootBlend * 0.72);
         }
         float gUnmowed = (1.0 - gMMask) * (1.0 - uSnowBlend);
         if (uSpringBloom > 0.005 && gUnmowed > 0.01) {
           float cloverTint = smoothstep(0.50, 1.0, vGrassH) * smoothstep(0.45, 0.85, gPatch) * uSpringBloom * gUnmowed;
           diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.06, 1.10, 0.96), cloverTint * 0.45);
         }
         if (uAutumnLeafScatter > 0.005 && gUnmowed > 0.01) {
           float litterBase = (1.0 - smoothstep(0.0, 0.55, vGrassH)) * smoothstep(0.42, 0.82, gPatch) * uAutumnLeafScatter * gUnmowed;
           diffuseColor.rgb = mix(diffuseColor.rgb, ${glslColor('#8f4a1c')}, litterBase * 0.34);
           float amberTip = smoothstep(0.60, 1.0, vGrassH) * gPatch * uAutumnLeafScatter * gUnmowed;
           diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, 0.98, 0.78), amberTip * 0.40);
         }`
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `float gDirectLit = smoothstep(0.02, 0.18, dot(reflectedLight.directDiffuse, vec3(0.3333)));
         outgoingLight += uTipGlowColor * uTipGlowStrength * smoothstep(0.45, 1.0, vGrassH) * gDirectLit * (0.75 + 0.55 * vWindGust);
         // Directional sunlit blade-bend sheen and cool sky grazing highlight along traveling gust crests
         float gCrest = smoothstep(0.34, 0.86, vGustWave * vGrassH);
         float gCrestGate = gCrest * clamp(uWindStrength * 0.90, 0.0, 1.0) * (1.0 - uSnowBlend);
         if (gCrestGate > 0.005) {
           vec3 gV = normalize(cameraPosition - vGrassWorldPos);
           vec3 gSun = normalize(uSunDir);
           vec3 gBentN = normalize(vec3(uWindDir.x * 0.42 * vGustWave, 0.90, uWindDir.y * 0.42 * vGustWave));
           vec3 gH = normalize(gSun + gV);
           float gSunSheen = pow(max(dot(gBentN, gH), 0.0), 14.0) * (0.45 + 0.55 * max(dot(gBentN, gSun), 0.0));
           float gGrazing = pow(1.0 - max(dot(gBentN, gV), 0.0), 2.8);
           vec3 gWarmSheen = mix(uTipGlowColor, vec3(0.96, 0.94, 0.72), 0.45);
           outgoingLight += gWarmSheen * gSunSheen * gDirectLit * gCrestGate * 0.26;
           outgoingLight += mix(uSkySheen, vec3(0.76, 0.88, 0.98), 0.35) * gGrazing * (0.28 + 0.72 * gDirectLit) * gCrestGate * 0.18;
         }
         // Dawn dew droplets & winter frost crystal glints on grass blade tips
         if (uDewSparkle > 0.005 || uFrostSparkle > 0.005) {
           if (uFrostSparkle > 0.005) {
             float frostTip = smoothstep(0.55, 1.0, vGrassH) * uFrostSparkle * 0.55 * (1.0 - uSnowBlend);
             outgoingLight = mix(outgoingLight, outgoingLight * 0.6 + vec3(0.72, 0.80, 0.90) * 0.35, frostTip);
           }
           float gCamDist = length(vGrassWorldPos - cameraPosition);
           float gSparkleDistFade = 1.0 - smoothstep(55.0, 95.0, gCamDist);
           if (gSparkleDistFade > 0.005) {
             vec2 gc = floor(vGrassWorldPos.xz * 22.0 + vGrassH * 9.0);
             float gh = grassFragHash(gc);
             vec3 gViewDir = gCamDist > 1e-4 ? ((cameraPosition - vGrassWorldPos) / gCamDist) : vec3(0.0, 1.0, 0.0);
             float gSunLen = length(uSunDir);
             vec3 gSunDir = gSunLen > 1e-4 ? (uSunDir / gSunLen) : vec3(0.0, 1.0, 0.0);
             vec3 gHalfRaw = gSunDir + gViewDir;
             float gHalfLen = length(gHalfRaw);
             vec3 gHalf = gHalfLen > 1e-4 ? (gHalfRaw / gHalfLen) : vec3(0.0, 1.0, 0.0);
             vec3 gDropN = normalize(vec3(gh - 0.5, 1.0, fract(gh * 7.3) - 0.5));
             float gSp = pow(max(dot(gDropN, gHalf), 0.0), 220.0);
             vec3 gSparkleAdd = vec3(0.0);
             if (uDewSparkle > 0.005) {
               float gDrop = smoothstep(0.93, 0.995, gh) * smoothstep(0.35, 0.95, vGrassH);
               gSparkleAdd += vec3(1.0, 0.97, 0.90) * gSp * gDrop * uDewSparkle * 2.2 * gDirectLit;
             }
             if (uFrostSparkle > 0.005) {
               float gCrystal = smoothstep(0.86, 0.99, gh) * smoothstep(0.42, 0.98, vGrassH) * (1.0 - uSnowBlend);
               float gFrostSp = pow(max(dot(gDropN, gHalf), 0.0), 160.0);
               vec3 gFrostLight = mix(uSkySheen * 0.85 + vec3(0.22), vec3(0.86, 0.94, 1.0), gDirectLit);
               float gMoonGrazing = pow(max(dot(gDropN, gViewDir), 0.0), 32.0) * (1.0 - gDirectLit) * 0.45;
               gSparkleAdd += gFrostLight * (gFrostSp * (0.25 + 0.75 * gDirectLit) + gMoonGrazing) * gCrystal * uFrostSparkle * 1.9;
             }
             outgoingLight += min(gSparkleAdd * gSparkleDistFade, vec3(1.5));
           }
         }
         #include <opaque_fragment>`
      );
    };

    // Deterministic seeded PRNG for reproducible quad grass & wildflower placement
    let seed = 482711;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const lawns = [
      { xMin: -40, xMax: 62, zMin: -292, zMax: -32, target: 5200, manicured: true, meadowMode: 'none' }, // Arts Quad
      { xMin: 458, xMax: 634, zMin: -102, zMax: -62, target: 1900, manicured: true, meadowMode: 'border' }, // Ag Quad
      { xMin: -210, xMax: -96, zMin: -110, zMax: 110, target: 5000, manicured: false, meadowMode: 'full' }, // Libe Slope
      { xMin: 22, xMax: 128, zMin: 332, zMax: 405, target: 1900, manicured: true, meadowMode: 'none' }, // Pew Engineering Quad
      { xMin: -68, xMax: 22, zMin: 32, zMax: 148, target: 1100, manicured: true, meadowMode: 'none' }, // Ho Plaza lawn edges
    ];

    // Deterministic 2D value noise for organic clover/wildflower pocket clustering & meadow height stratification
    const hash2D = (ix, iz) => {
      const h = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
      return h - Math.floor(h);
    };
    const noise2D = (x, z) => {
      const ix = Math.floor(x);
      const iz = Math.floor(z);
      const fx = x - ix;
      const fz = z - iz;
      const ux = fx * fx * (3 - 2 * fx);
      const uz = fz * fz * (3 - 2 * fz);
      const a = hash2D(ix, iz);
      const b = hash2D(ix + 1, iz);
      const c = hash2D(ix, iz + 1);
      const d = hash2D(ix + 1, iz + 1);
      return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
    };
    const meadowField = (x, z) =>
      noise2D(x * 0.042 + 3.1, z * 0.042 - 1.7) * 0.62 +
      noise2D(x * 0.115 - 7.4, z * 0.115 + 5.2) * 0.38;

    const grassPalette = [
      new THREE.Color('#4c7c3e'),
      new THREE.Color('#5a8c47'),
      new THREE.Color('#416d36'),
      new THREE.Color('#64944c'),
      new THREE.Color('#538242'),
    ];
    const flowerPalette = [
      new THREE.Color('#f3f1e4'), // White clover / oxeye daisy
      new THREE.Color('#f0c832'), // Buttercup / goldenrod
      new THREE.Color('#a688d8'), // Wild bergamot / aster violet
      new THREE.Color('#e38cae'), // Pink-rose clover / milkweed
      new THREE.Color('#7aa8e8'), // Chicory sky-blue
      new THREE.Color('#e8962e'), // Black-eyed Susan warm amber
    ];

    const placements = [];
    for (const lawn of lawns) {
      let placed = 0;
      const maxAttempts = lawn.target * 3;
      for (let a = 0; a < maxAttempts && placed < lawn.target; a++) {
        const x = lawn.xMin + rand() * (lawn.xMax - lawn.xMin);
        const z = lawn.zMin + rand() * (lawn.zMax - lawn.zMin);
        if (!this._inBounds(x, z, 2)) continue;

        const c = Math.max(0, Math.min(this.cols - 1, Math.round((x - this.xMin) / this.cellX)));
        const j = Math.max(0, Math.min(this.rows - 1, Math.round((z - this.zMin) / this.cellZ)));
        if (this.waterDist[j * this.cols + c] < 6) continue;

        const hx = this.getHeight(x + 2, z) - this.getHeight(x - 2, z);
        const hz = this.getHeight(x, z + 2) - this.getHeight(x, z - 2);
        const slope = Math.hypot(hx, hz) / 4;
        if (slope > 0.42) continue;

        const edgeDist = Math.min(x - lawn.xMin, lawn.xMax - x, z - lawn.zMin, lawn.zMax - z);
        const edgeJitter = (noise2D(x * 0.14 + 4.2, z * 0.14 - 8.7) - 0.5) * 2.2;
        const edgeT = smoothstep(0.0, 5.5, edgeDist + edgeJitter);
        if (edgeT < 0.999 && rand() > (0.14 + 0.86 * edgeT)) continue;

        const y = this.getHeight(x, z) - 0.04;
        const yaw = rand() * Math.PI * 2;
        const pocket = meadowField(x, z);
        const borderFactor = lawn.meadowMode === 'border'
          ? (1.0 - smoothstep(2.0, 11.5, edgeDist))
          : (lawn.meadowMode === 'full' ? 1.0 : 0.0);

        let s;
        let sy;
        if (lawn.manicured) {
          // Manicured quad interiors stay shorter & uniform; meadow borders grow slightly taller
          s = 0.68 + rand() * 0.42;
          const heightBias = 0.78 + rand() * 0.18 + borderFactor * (0.14 + pocket * 0.28);
          sy = s * heightBias;
        } else {
          // Unmowed Libe Slope: lush meadow height stratification (taller in fertile pockets)
          const lush = smoothstep(0.42, 0.80, pocket);
          s = 0.72 + rand() * 0.58 + lush * 0.18;
          sy = s * (0.86 + rand() * 0.30 + lush * 0.42);
        }
        const edgeHeightTaper = 0.52 + 0.48 * smoothstep(0.0, 6.0, edgeDist + edgeJitter * 0.6);
        sy *= edgeHeightTaper;
        s *= (0.76 + 0.24 * edgeHeightTaper);

        const clusterMask = smoothstep(0.56, 0.84, pocket) * borderFactor;
        const flowerProb = clusterMask * 0.24;
        const isFlower = flowerProb > 0.005 && rand() < flowerProb;
        const spMacro = noise2D(x * 0.048 + 19.3, z * 0.048 - 11.8);
        const spMid = noise2D(x * 0.135 - 27.4, z * 0.135 + 14.6);
        const speciesVal = Math.max(0, Math.min(0.9999, spMacro * 0.68 + spMid * 0.32));
        const flowerIdx = speciesVal < 0.24 ? 0
          : speciesVal < 0.44 ? 1
          : speciesVal < 0.60 ? 2
          : speciesVal < 0.74 ? 3
          : speciesVal < 0.87 ? 4
          : 5;
        placements.push({ x, y, z, yaw, s, sy, isFlower, flowerIdx, cPick: rand() });
        placed++;
      }
    }

    const grassMesh = new THREE.InstancedMesh(tuftGeo, grassMat, placements.length);
    grassMesh.castShadow = false;
    grassMesh.receiveShadow = true;
    grassMesh.frustumCulled = true;

    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    for (let i = 0; i < placements.length; i++) {
      const p = placements[i];
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.scale.set(p.s, p.sy, p.s);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(i, dummy.matrix);

      if (p.isFlower) {
        tmpCol.copy(flowerPalette[p.flowerIdx]);
        tmpCol.multiplyScalar(0.94 + ((i * 29) % 13) * 0.01);
      } else {
        tmpCol.copy(grassPalette[Math.floor(p.cPick * grassPalette.length)]);
        const shade = 0.9 + ((i * 37) % 21) * 0.01;
        tmpCol.multiplyScalar(shade);
      }
      grassMesh.setColorAt(i, tmpCol);
    }
    grassMesh.instanceMatrix.needsUpdate = true;
    if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
    if (placements.length > 0) {
      try {
        grassMesh.computeBoundingSphere();
        grassMesh.computeBoundingBox();
      } catch { /* ignore */ }
    }

    this._grassPlacements = placements.map((p) => ({ x: p.x, z: p.z, r: 0.45 }));
    this.grassMesh = grassMesh;
    this.group.add(grassMesh);
  }

  setSeason(season) {
    if (typeof season !== 'string') return this.season;
    const s = season.trim().toLowerCase();
    if (!VALID_SEASONS.has(s)) return this.season;
    this.season = s;
    const prof = SEASON_TERRAIN_PROFILES[s] || SEASON_TERRAIN_PROFILES.autumn;
    this._terrainUniforms.uSeasonTint.value.set(prof.turfTint);
    this._terrainUniforms.uAutumnLeafScatter.value = prof.leafScatter;
    this._terrainUniforms.uSpringBloom.value = prof.springBloom ?? 0.0;
    this._applySeasonalGrassMood(this._weather, this._timePreset);
    this._updateGrassDewFrost(this._weather, this._timePreset, this._timeHours);
    this._applyTerrainSurfaceShading();
    this._updateWaterAppearance();
    return this.season;
  }

  _applySeasonalGrassMood(weather, timePreset) {
    const prof = SEASON_TERRAIN_PROFILES[this.season] || SEASON_TERRAIN_PROFILES.autumn;
    if (weather === 'rain') {
      this._grassUniforms.uGrassTint.value.set(prof.grassRain);
      this._grassUniforms.uTipGlowColor.value.set('#9ab5a8');
      this._grassUniforms.uTipGlowStrength.value = 0.04;
      this._grassUniforms.uRainDroop.value = 0.35;
      this._dryColor.set(timePreset === 'night' ? '#e8eef6' : '#ffffff');
    } else if (weather === 'winter' || this.season === 'winter') {
      this._grassUniforms.uGrassTint.value.set(
        timePreset === 'night' ? prof.grassNight : (timePreset === 'sunset' ? prof.grassSunset : prof.grassDay)
      );
      this._grassUniforms.uTipGlowColor.value.set(timePreset === 'sunset' ? prof.tipSunset : prof.tipDay);
      this._grassUniforms.uTipGlowStrength.value = timePreset === 'sunset' ? prof.tipSunsetStrength : prof.tipDayStrength;
      this._grassUniforms.uRainDroop.value = 0.0;
      this._dryColor.set(timePreset === 'night' ? '#e8eef6' : '#ffffff');
    } else if (timePreset === 'night') {
      this._grassUniforms.uGrassTint.value.set(prof.grassNight);
      this._grassUniforms.uTipGlowColor.value.set('#8fb2e6');
      this._grassUniforms.uTipGlowStrength.value = 0.10;
      this._grassUniforms.uRainDroop.value = 0.0;
      this._dryColor.set('#e8eef6');
    } else if (timePreset === 'sunset') {
      this._grassUniforms.uGrassTint.value.set(prof.grassSunset);
      this._grassUniforms.uTipGlowColor.value.set(prof.tipSunset);
      this._grassUniforms.uTipGlowStrength.value = prof.tipSunsetStrength;
      this._grassUniforms.uRainDroop.value = 0.0;
      this._dryColor.set('#fff7ea');
    } else {
      this._grassUniforms.uGrassTint.value.set(prof.grassDay);
      this._grassUniforms.uTipGlowColor.value.set(prof.tipDay);
      this._grassUniforms.uTipGlowStrength.value = prof.tipDayStrength;
      this._grassUniforms.uRainDroop.value = 0.0;
      this._dryColor.set('#ffffff');
    }
  }

  _applyTerrainSurfaceShading() {
    if (!this.terrainMesh?.material) return;
    const mat = this.terrainMesh.material;
    const prof = SEASON_TERRAIN_PROFILES[this.season] || SEASON_TERRAIN_PROFILES.autumn;
    const wetFactor = this.currentRainWet * (1 - this.currentSnow * 0.85);
    mat.color.copy(this._dryColor).lerp(this._wetColor, wetFactor);

    if (this.currentSnow > 0.05) {
      const glow = SNOW_EMISSIVE[this._timePreset] || SNOW_EMISSIVE.day;
      mat.emissive.set(glow.color);
      mat.emissiveIntensity = this.currentSnow * glow.intensity;
    } else if (this.currentRainWet > 0.005) {
      mat.emissive.set('#182433');
      mat.emissiveIntensity = this.currentRainWet * 0.06;
    } else {
      mat.emissive.set('#000000');
      mat.emissiveIntensity = 0;
    }

    const snowy = this.currentSnow > 0.05;
    const rainy = !snowy && this.currentRainWet > 0.005;
    const stoneTint = snowy ? '#dce6f2' : (rainy ? '#c4ccd4' : '#ffffff');
    this.cobbleMesh?.material.color.set(stoneTint);
    this.gorgeOutcropMesh?.material.color.set(stoneTint);
    if (this.reedMesh) {
      this.reedMesh.material.color.set(this.currentSnow > 0.35 ? '#c7ab7c' : prof.reedColor);
    }
    if (this.skirtMat) {
      if (snowy) {
        this.skirtMat.color.set('#eef4fa');
      } else if (rainy) {
        this.skirtMat.color.set('#c4ced8');
      } else if (this._timePreset === 'night') {
        this.skirtMat.color.set('#8ca0c0');
      } else if (this._timePreset === 'sunset') {
        this.skirtMat.color.set('#f5e4d6');
      } else {
        this.skirtMat.color.set('#ffffff');
      }
    }
  }

  _updateWaterAppearance() {
    const prof = SEASON_TERRAIN_PROFILES[this.season] || SEASON_TERRAIN_PROFILES.autumn;
    const icy = this.currentSnow > 0.5 ? Math.min(1, (this.currentSnow - 0.5) * 2) : 0;
    this._waterUniforms.uIceBlend.value = smoothstep(0.35, 0.90, this.currentSnow);
    if (this.waterMat) {
      this.waterMat.normalScale.setScalar(0.28 + this.currentRainWet * 0.16 - icy * 0.10);
      this.waterMat.color.set(prof.waterColor).lerp(this._tmpWaterCol.set('#6e8fa6'), icy);
      this.waterMat.emissive.set(prof.waterEmissive).lerp(this._tmpWaterCol.set('#294459'), icy);
      this.waterMat.roughness = 0.14 + icy * 0.26;
    }
    if (this.lakeMat) {
      this.lakeMat.normalScale.setScalar(0.24 + this.currentRainWet * 0.14 - icy * 0.08);
      this.lakeMat.color.set(prof.lakeColor).lerp(this._tmpWaterCol.set('#4d6e87'), icy);
      this.lakeMat.roughness = 0.18 + icy * 0.26;
    }
  }

  setHorizonFogColor(color) {
    if (!color) return;
    if (color.isColor) {
      this._horizonUniforms.uHorizonColor.value.copy(color);
    } else {
      this._horizonUniforms.uHorizonColor.value.set(color);
    }
  }

  setHorizonFadeRange(start, end) {
    if (Number.isFinite(start)) {
      this._horizonUniforms.uHorizonFadeStart.value = start;
    }
    if (Number.isFinite(end)) {
      this._horizonUniforms.uHorizonFadeEnd.value = Math.max(
        this._horizonUniforms.uHorizonFadeStart.value + 40,
        end
      );
    }
  }

  setPlayerPosition(pos) {
    if (pos && Number.isFinite(pos.x) && Number.isFinite(pos.y) && Number.isFinite(pos.z)) {
      this._grassUniforms.uPlayerPos.value.set(pos.x, pos.y, pos.z);
    } else {
      this._grassUniforms.uPlayerPos.value.set(0, -9999, 0);
    }
  }

  update(dt, t, playerPos, weather, timePreset) {
    const safeT = Number.isFinite(t) ? t : 0;
    const safeDt = Number.isFinite(dt) ? dt : 0;
    this._waterUniforms.uTime.value = safeT;
    const prof = SEASON_TERRAIN_PROFILES[this.season] || SEASON_TERRAIN_PROFILES.autumn;
    const baseFlow = weather === 'rain' ? 1.35 : (weather === 'winter' ? 0.45 : 1.0);
    const flow = weather === 'winter' ? baseFlow : baseFlow * prof.flowMult;
    this._waterUniforms.uFlowSpeed.value = flow;
    this._lakeUniforms.uFlowSpeed.value = flow * 0.42;
    this._waterUniforms.uFoamLight.value.set(
      timePreset === 'night' ? '#6a7fa3'
        : (timePreset === 'sunset' ? '#e8c4ab' : (weather === 'rain' ? '#d3dde6' : '#ffffff'))
    );

    if (timePreset === 'sunset') {
      this._waterUniforms.uSkySheen.value.set(weather === 'rain' ? '#8c8184' : '#f5a673');
    } else if (timePreset === 'night') {
      this._waterUniforms.uSkySheen.value.set('#3b5d94');
    } else if (weather === 'rain') {
      this._waterUniforms.uSkySheen.value.set('#7c93ab');
    } else if (weather === 'winter') {
      this._waterUniforms.uSkySheen.value.set('#c5dcf0');
    } else {
      this._waterUniforms.uSkySheen.value.set('#8ec5e8');
    }

    if (this.waterTex) {
      this.waterTex.offset.y = -((safeT * 0.035 * flow) % 1);
      this.waterTex.offset.x = Math.sin(safeT * 0.25) * 0.04;
    }
    if (this._foamTex) {
      this._foamTex.offset.y -= safeDt * (0.55 * flow);
    }
    const flowBoost = Math.min(1.35, Math.max(0.55, 0.72 + flow * 0.28));
    if (this.foamMat) {
      this.foamMat.color.set('#eef8ff').multiply(this._waterUniforms.uFoamLight.value);
      this.foamMat.opacity = Math.min(0.96, (0.72 + Math.sin(safeT * (2.2 + flow * 0.4)) * 0.08) * flowBoost);
    }
    if (this.plungeMat) {
      if (this.foamMat) this.plungeMat.color.copy(this.foamMat.color);
      this.plungeMat.opacity = Math.min(0.92, (0.56 + Math.sin(safeT * (1.9 + flow * 0.4) + 1.1) * 0.04) * flowBoost);
    }

    const wind = weather === 'rain' ? 1.85 : (weather === 'winter' ? 0.6 : 1.0);
    const windAngle = 0.57 + Math.sin(safeT * 0.055) * 0.42 + Math.sin(safeT * 0.023 + 1.4) * 0.25;
    this._grassUniforms.uWindDir.value.set(Math.cos(windAngle), Math.sin(windAngle));
    const gustRaw = 0.5
      + 0.26 * Math.sin(safeT * 0.62)
      + 0.16 * Math.sin(safeT * 1.37 + 1.1)
      + 0.08 * Math.sin(safeT * 2.55 + 2.7);
    this._grassUniforms.uWindGust.value = Math.max(0, Math.min(1, gustRaw * (weather === 'rain' ? 1.15 : 1.0)));
    this._grassUniforms.uTime.value = safeT;
    this._grassUniforms.uWindStrength.value = wind;
    this.setPlayerPosition(playerPos);

    if (this._mistUniforms) {
      this._mistUniforms.uTime.value = safeT;
      this._mistUniforms.uWindStrength.value = wind;
      if (timePreset === 'night') {
        this._mistUniforms.uMistColor.value.set('#7b98c4');
        this._mistUniforms.uMistOpacity.value = weather === 'rain' ? 0.30 : 0.20;
      } else if (weather === 'rain') {
        this._mistUniforms.uMistColor.value.set('#cbd9e8');
        this._mistUniforms.uMistOpacity.value = 0.56;
      } else if (weather === 'winter') {
        this._mistUniforms.uMistColor.value.set('#dcebf8');
        this._mistUniforms.uMistOpacity.value = 0.38;
      } else if (timePreset === 'sunset') {
        this._mistUniforms.uMistColor.value.set('#ffe0bf');
        this._mistUniforms.uMistOpacity.value = 0.45;
      } else {
        this._mistUniforms.uMistColor.value.set('#eef7ff');
        this._mistUniforms.uMistOpacity.value = 0.42;
      }
    }
    if (this._valleyMistUniforms) {
      this._valleyMistUniforms.uTime.value = safeT;
      this._valleyMistUniforms.uWindStrength.value = wind;
    }
  }

  setValleyMistMood(opacity, color, sunTint) {
    if (!this._valleyMistUniforms || !this.valleyMistMesh) return;
    const op = Math.max(0, Math.min(1, Number.isFinite(opacity) ? opacity : 0));
    this._valleyMistUniforms.uMistOpacity.value = op;
    if (color) {
      if (color.isColor) {
        if (Number.isFinite(color.r) && Number.isFinite(color.g) && Number.isFinite(color.b)) {
          this._valleyMistUniforms.uMistColor.value.copy(color);
        }
      } else if (typeof color === 'string' || Number.isFinite(color)) {
        this._valleyMistUniforms.uMistColor.value.set(color);
      }
    }
    if (sunTint) {
      if (sunTint.isColor) {
        if (Number.isFinite(sunTint.r) && Number.isFinite(sunTint.g) && Number.isFinite(sunTint.b)) {
          this._valleyMistUniforms.uSunTint.value.copy(sunTint);
          if (this._mistUniforms) this._mistUniforms.uSunTint.value.copy(sunTint);
        }
      } else if (typeof sunTint === 'string' || Number.isFinite(sunTint)) {
        this._valleyMistUniforms.uSunTint.value.set(sunTint);
        if (this._mistUniforms) this._mistUniforms.uSunTint.value.set(sunTint);
      }
    }
    this.valleyMistMesh.visible = op > 0.003;
  }

  setValleyMistQuality(scale) {
    if (!this.valleyMistMesh || !this._valleyMistTotalCount) return;
    const s = Number.isFinite(scale) ? Math.max(0, Math.min(1, scale)) : 1.0;
    this.valleyMistMesh.count = Math.max(1, Math.min(this._valleyMistTotalCount, Math.round(this._valleyMistTotalCount * s)));
  }

  setSunDirection(dir) {
    if (
      dir &&
      Number.isFinite(dir.x) &&
      Number.isFinite(dir.y) &&
      Number.isFinite(dir.z) &&
      dir.lengthSq() > 0
    ) {
      this._waterUniforms.uSunDir.value.copy(dir).normalize();
    }
  }

  _updateGrassDewFrost(weather, timePreset, timeHours) {
    let rawDew = 0.0;
    let rawFrost = 0.0;
    if (Number.isFinite(timeHours)) {
      const h = ((timeHours % 24) + 24) % 24;
      const nightMix = h >= 19.25
        ? smoothstep(19.25, 20.75, h)
        : (h < 5.75 ? 1.0 - smoothstep(4.5, 5.75, h) : 0.0);
      if (weather !== 'winter' && this.season !== 'winter') {
        rawDew = smoothstep(4.75, 6.0, h) * (1.0 - smoothstep(7.5, 9.5, h)) * (weather === 'rain' ? 0.35 : 1.0);
      }
      if (this.season === 'winter' || weather === 'winter') {
        const dawnFrost = smoothstep(4.5, 6.0, h) * (1.0 - smoothstep(8.5, 10.5, h));
        rawFrost = Math.max(dawnFrost, nightMix * 0.55);
      }
    } else if (this.season === 'winter' || weather === 'winter') {
      rawFrost = timePreset === 'night' ? 0.55 : 0.0;
    }
    this._grassUniforms.uDewSparkle.value = Number.isFinite(rawDew) ? Math.max(0, Math.min(1, rawDew)) : 0;
    this._grassUniforms.uFrostSparkle.value = Number.isFinite(rawFrost) ? Math.max(0, Math.min(1, rawFrost)) : 0;
  }

  setAtmosphereMood(weather, timePreset, sunDir, timeHours) {
    this._weather = weather;
    this._timePreset = timePreset;
    this._timeHours = Number.isFinite(timeHours) ? ((timeHours % 24) + 24) % 24 : null;
    this.setSunDirection(sunDir);
    const glintSet = WATER_GLINT[weather] || WATER_GLINT.clear;
    const glint = glintSet[timePreset] || glintSet.day;
    this._waterUniforms.uGlintColor.value.set(glint.color);
    this._waterUniforms.uGlintStrength.value = glint.campus;
    this._lakeUniforms.uGlintStrength.value = glint.cayuga;
    this._waterUniforms.uRainRipples.value = weather === 'rain' ? 1.0 : 0.0;
    let wetSheen = WET_SHEEN[timePreset] ?? WET_SHEEN.day;
    let goldenMix = timePreset === 'sunset' ? 0.9 : 0.0;
    let nightMix = timePreset === 'night' ? 1.0 : 0.0;
    if (Number.isFinite(timeHours)) {
      const h = ((timeHours % 24) + 24) % 24;
      const dawnGlow = smoothstep(4.75, 6.25, h) * (1.0 - smoothstep(7.0, 9.25, h));
      const duskGlow = smoothstep(16.25, 18.25, h) * (1.0 - smoothstep(19.25, 20.75, h));
      goldenMix = Math.max(dawnGlow, duskGlow);
      nightMix = h >= 19.25
        ? smoothstep(19.25, 20.75, h)
        : (h < 5.75 ? 1.0 - smoothstep(4.5, 5.75, h) : 0.0);
      wetSheen += goldenMix * 0.14;
    }
    this._terrainUniforms.uWetSheenStrength.value = wetSheen;
    this._terrainUniforms.uSnowSparkle.value = (SNOW_EMISSIVE[timePreset] || SNOW_EMISSIVE.day).sparkle;
    const clearCanopySss = 0.48 + 0.24 * Math.min(1, goldenMix / 0.9);
    this._terrainUniforms.uCanopySssStrength.value = (weather === 'rain' ? 0.18 : clearCanopySss) * (1.0 - nightMix);
    if (this._mistUniforms) {
      this._mistUniforms.uNightMix.value = nightMix;
      this._mistUniforms.uGoldenMix.value = goldenMix;
      if (timePreset === 'night') {
        this._mistUniforms.uSunTint.value.set('#5a7bb0');
      } else if (timePreset === 'sunset') {
        this._mistUniforms.uSunTint.value.set(weather === 'rain' ? '#c8a998' : '#ffb974');
      } else if (weather === 'rain') {
        this._mistUniforms.uSunTint.value.set('#b8cadb');
      } else {
        this._mistUniforms.uSunTint.value.set('#fff0d2');
      }
    }
    if (this._valleyMistUniforms) {
      this._valleyMistUniforms.uNightMix.value = nightMix;
      this._valleyMistUniforms.uGoldenMix.value = goldenMix;
    }

    this._applySeasonalGrassMood(weather, timePreset);
    this._updateGrassDewFrost(weather, timePreset, timeHours);
    this._applyTerrainSurfaceShading();
  }

  setSnowBlend(amount) {
    if (Math.abs(amount - this.currentSnow) < 0.005) return;
    this.currentSnow = amount;
    this._terrainUniforms.uSnowBlend.value = amount;
    this._applyTerrainSurfaceShading();
    this._updateWaterAppearance();
    if (this.grassMesh) {
      this.grassMesh.visible = amount < 0.75;
    }
    const colAttr = this.terrainMesh.geometry.attributes.color;
    const arr = colAttr.array;
    const base = this.baseColors;
    const snow = this.snowColors;
    for (let i = 0; i < arr.length; i++) {
      arr[i] = base[i] + (snow[i] - base[i]) * amount;
    }
    colAttr.needsUpdate = true;
  }

  setRainWetness(wet, active = wet) {
    this.currentRainWet = Math.max(0, Math.min(1, wet));
    this._terrainUniforms.uRainWet.value = this.currentRainWet;
    this._terrainUniforms.uRainActive.value = Math.max(0, Math.min(1, Number.isFinite(active) ? active : this.currentRainWet));
    this._applyTerrainSurfaceShading();
    this._updateWaterAppearance();
  }
}
