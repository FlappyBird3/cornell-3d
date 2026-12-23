import * as THREE from 'three';

const TIME_PRESETS = {
  day: {
    clock: '13:15',
    sky: '#5b9ee0',
    skyZenith: '#1f5cb5',
    skyMid: '#5b9ee0',
    skyHorizon: '#c8e1f6',
    fog: '#c8e1f6',
    fogDensity: 0.00046,
    sunGlow: '#fff2cf',
    sunGlowStrength: 0.28,
    sunColor: '#fff4dc',
    sunIntensity: 2.55,
    sunPos: [280, 420, 180],
    hemiSky: '#b5dcff',
    hemiGround: '#6c7368',
    hemiIntensity: 1.15,
    shadowBias: -0.00030,
    shadowNormalBias: 0.024,
    windowGlow: 0.05,
    starsOpacity: 0,
    isNight: false,
  },
  sunset: {
    clock: '18:45',
    sky: '#6b4768',
    skyZenith: '#212652',
    skyMid: '#78486e',
    skyHorizon: '#e68c5e',
    fog: '#e68c5e',
    fogDensity: 0.00058,
    sunGlow: '#ffae58',
    sunGlowStrength: 0.68,
    sunColor: '#ff934a',
    sunIntensity: 2.75,
    sunPos: [-440, 108, -90],
    hemiSky: '#b894be',
    hemiGround: '#393246',
    hemiIntensity: 1.12,
    shadowBias: -0.00038,
    shadowNormalBias: 0.038,
    windowGlow: 0.68,
    starsOpacity: 0.30,
    isNight: false,
  },
  night: {
    clock: '22:30',
    sky: '#080e1f',
    skyZenith: '#050915',
    skyMid: '#0b1429',
    skyHorizon: '#111c34',
    fog: '#111c34',
    fogDensity: 0.00052,
    sunGlow: '#6c8ec9',
    sunGlowStrength: 0.22,
    sunColor: '#a8c6ff',
    sunIntensity: 1.22,
    sunPos: [-200, 320, -180],
    hemiSky: '#44629c',
    hemiGround: '#1b2233',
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

const WEATHER_QUALITY_TIERS = {
  high: {
    shadowMapSize: 2048,
    shadowFrustumHalf: 180,
    fogDensityScale: 0.90,
    particleScale: 1.0,
    showMotes: true,
    cloudUpdateInterval: 1,
    maxNightLights: 4,
  },
  med: {
    shadowMapSize: 1024,
    shadowFrustumHalf: 160,
    fogDensityScale: 1.0,
    particleScale: 1.0,
    showMotes: true,
    cloudUpdateInterval: 2,
    maxNightLights: 4,
  },
  eco: {
    shadowMapSize: 512,
    shadowFrustumHalf: 120,
    fogDensityScale: 1.32,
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
    this.timePreset = 'sunset'; // 'day' | 'sunset' | 'night'
    this._qualityTier = 'med'; // 'high' | 'med' | 'eco'
    this._shadowFrustumHalf = WEATHER_QUALITY_TIERS.med.shadowFrustumHalf;
    this._cloudFrame = 0;
    this.nightLights = [];
    this._sunDir = new THREE.Vector3();
    this._worldUp = new THREE.Vector3(0, 1, 0);
    this._altUp = new THREE.Vector3(0, 0, 1);
    this._lightRight = new THREE.Vector3();
    this._lightUp = new THREE.Vector3();
    this._snappedTarget = new THREE.Vector3();
    this._renderer = null;
    this._pmremGenerator = null;
    this._envScene = null;
    this._envCache = new Map();
    this._appliedEnvKey = null;

    // Lights (zero extra PointLights; 1 HemisphereLight + 1 DirectionalLight)
    this.hemi = new THREE.HemisphereLight('#f0b29e', '#5c5356', 1.38);
    scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight('#ff9d5c', 2.3);
    this.sun.castShadow = true;
    // Tighter 1024x1024 shadow frustum (±160m = 0.31m/texel, sharp & fast)
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 25;
    this.sun.shadow.camera.far = 820;
    const d = 160;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.00035;
    this.sun.shadow.normalBias = 0.032;
    this.sun.shadow.radius = 3.2;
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
      uAntiSolarStrength: { value: 0.0 },
      uTime: { value: 0.0 },
      uCirrusColor: { value: new THREE.Color('#ffb184') },
      uCirrusStrength: { value: 0.42 },
      uRidgeColorNear: { value: new THREE.Color('#33263f') },
      uRidgeColorFar: { value: new THREE.Color('#80505f') },
      uRidgeStrength: { value: 0.94 },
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
        uniform float uAntiSolarStrength;
        uniform float uTime;
        uniform vec3 uCirrusColor;
        uniform float uCirrusStrength;
        uniform vec3 uRidgeColorNear;
        uniform vec3 uRidgeColorFar;
        uniform float uRidgeStrength;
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

        float cirrusWisps(vec3 dir) {
          vec2 p = dir.xz / max(dir.y, 0.12) + vec2(uTime * 0.006, uTime * 0.0025);
          p = mat2(0.86, 0.51, -0.51, 0.86) * p;
          float warp = skyNoise(p * 0.7) - 0.5;
          vec2 q = vec2(p.x * 0.62, p.y * 2.5 + warp * 2.6 + p.x * 0.35);
          float n = skyNoise(q) * 0.62 + skyNoise(q * vec2(2.7, 3.3) + 11.7) * 0.38;
          float patches = smoothstep(0.3, 0.7, skyNoise(p * 0.45 + 4.2));
          return smoothstep(0.42, 0.86, n) * patches;
        }

        // Horizon ridges: integer harmonics of azimuth keep the skyline seamless behind West Hill (az = +-PI)
        vec3 blendRidges(vec3 col, vec3 dir, vec3 sunNorm) {
          float h = dir.y;
          if (h > 0.07) return col;
          vec2 flatDir = normalize(dir.xz);
          float az = atan(dir.z, dir.x);
          float basin = smoothstep(0.80, 0.99, dot(flatDir, vec2(-0.565, -0.825)));
          float west = smoothstep(-0.2, 0.8, dot(flatDir, vec2(-0.86, 0.51)));
          float farTop = 0.021 + 0.013 * west
            + 0.0060 * sin(az * 3.0 + 0.6) + 0.0042 * sin(az * 7.0 + 2.1) + 0.0020 * sin(az * 16.0 + 4.0);
          float nearTop = 0.005 + 0.019 * west
            + 0.0050 * sin(az * 4.0 + 3.4) + 0.0036 * sin(az * 9.0 + 0.9) + 0.0014 * sin(az * 23.0 + 1.3)
            + 0.0006 * sin(az * 71.0);
          farTop *= 1.0 - 0.62 * basin;
          nearTop = mix(nearTop, -0.012, basin * 0.85);

          float sunFacing = pow(max(dot(flatDir, normalize(sunNorm.xz)), 0.0), 9.0);
          vec3 rim = uSunGlowColor * uSunGlowStrength * sunFacing;
          float farMask = 1.0 - smoothstep(farTop - 0.0011, farTop + 0.0011, h);
          float nearMask = 1.0 - smoothstep(nearTop - 0.0011, nearTop + 0.0011, h);
          vec3 farCol = mix(uRidgeColorFar, uHorizonColor, 0.22) + rim * (0.16 + 0.3 * exp(-max(farTop - h, 0.0) * 150.0));
          vec3 nearCol = uRidgeColorNear + rim * (0.07 + 0.2 * exp(-max(nearTop - h, 0.0) * 190.0));
          // Valley haze pools at the foot of the hills and hides the far clip edge of the lake
          float footHaze = smoothstep(0.012, -0.075, h);
          farCol = mix(farCol, uHorizonColor, footHaze * 0.5);
          nearCol = mix(nearCol, uHorizonColor, footHaze * 0.62);
          col = mix(col, farCol, farMask * uRidgeStrength);
          return mix(col, nearCol, nearMask * uRidgeStrength);
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = dir.y;
          vec3 col;
          if (h >= 0.0) {
            float t1 = smoothstep(0.0, 0.24, h);
            float t2 = smoothstep(0.18, 0.85, h);
            col = mix(uHorizonColor, uMidColor, t1);
            col = mix(col, uZenithColor, t2);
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
          col += uSunGlowColor * uSunGlowStrength * (wideScatter + tightScatter);

          float antiCos = max(dot(dir, -sunNorm), 0.0);
          float antiBand = smoothstep(-0.02, 0.14, h) * (1.0 - smoothstep(0.14, 0.42, h));
          col += vec3(0.82, 0.46, 0.62) * uAntiSolarStrength * pow(antiCos, 2.2) * antiBand;

          if (h > 0.05) {
            float wisps = cirrusWisps(dir) * smoothstep(0.06, 0.28, h);
            vec3 wispCol = uCirrusColor * (1.0 + 0.35 * pow(sunCos, 3.0));
            col = mix(col, wispCol, clamp(wisps * uCirrusStrength, 0.0, 1.0));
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
    const palette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#dbe9ff'),
      new THREE.Color('#fff2d6'),
      new THREE.Color('#bcd4ff'),
    ];
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.08 + Math.random() * 0.92);
      const r = 1160;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const c = palette[i % palette.length];
      const brightness = 0.55 + Math.random() * 0.45;
      colors[i * 3] = c.r * brightness;
      colors[i * 3 + 1] = c.g * brightness;
      colors[i * 3 + 2] = c.b * brightness;
      phases[i] = Math.random() * Math.PI * 2;
      sizes[i] = 2.4 + Math.pow(Math.random(), 4) * 3.4;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    this._starUniforms = {
      uTime: this.skyUniforms.uTime,
      uOpacity: { value: 0.25 },
      uPixelRatio: { value: 1.0 },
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
        varying vec3 vStarColor;
        varying vec3 vStarDir;
        varying float vTwinkle;
        void main() {
          vStarColor = color;
          vStarDir = position;
          vTwinkle = 0.76 + 0.24 * sin(uTime * (0.9 + fract(aPhase * 3.7) * 1.9) + aPhase);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying vec3 vStarColor;
        varying vec3 vStarDir;
        varying float vTwinkle;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float core = 1.0 - smoothstep(0.15, 1.0, d);
          float haze = smoothstep(0.04, 0.24, normalize(vStarDir).y);
          gl_FragColor = vec4(vStarColor, core * haze * vTwinkle * uOpacity);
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

    return group;
  }

  _createClouds() {
    this._cloudUniforms = {
      uSunDir: this.skyUniforms.uSunDir,
      uCloudRimColor: { value: new THREE.Color('#ffae66') },
      uCloudRimStrength: { value: 0.42 },
    };
    this.cloudMat = new THREE.MeshLambertMaterial({
      color: '#ffffff',
      emissive: new THREE.Color('#dceeff'),
      emissiveIntensity: 0.16,
      transparent: true,
      opacity: 0.88,
      fog: false,
    });
    this.cloudMat.customProgramCacheKey = () => 'cornell-cloud-rim-v1';
    this.cloudMat.onBeforeCompile = (shader) => {
      shader.uniforms.uSunDir = this._cloudUniforms.uSunDir;
      shader.uniforms.uCloudRimColor = this._cloudUniforms.uCloudRimColor;
      shader.uniforms.uCloudRimStrength = this._cloudUniforms.uCloudRimStrength;
      shader.fragmentShader =
        'uniform vec3 uSunDir;\nuniform vec3 uCloudRimColor;\nuniform float uCloudRimStrength;\n' +
        shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `vec3 cNorm = normalize( normal );
         vec3 cView = normalize( vViewPosition );
         vec3 cSunView = normalize( ( viewMatrix * vec4( normalize( uSunDir ), 0.0 ) ).xyz );
         float cSunFace = max( dot( cNorm, cSunView ), 0.0 );
         float cGrazing = pow( 1.0 - max( dot( cNorm, cView ), 0.0 ), 2.2 );
         float cForward = pow( max( dot( -cView, cSunView ), 0.0 ), 3.0 );
         float cRim = cGrazing * ( 0.35 + 0.65 * cForward ) + pow( cSunFace, 2.5 ) * 0.42;
         outgoingLight += uCloudRimColor * uCloudRimStrength * cRim;
         #include <opaque_fragment>`
      );
    };
    const puffGeo = new THREE.IcosahedronGeometry(1, 2);

    this.cloudData = [];
    let totalPuffs = 0;
    for (let i = 0; i < 28; i++) {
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
          idx: totalPuffs++,
        });
      }
      const angle = (i / 28) * Math.PI * 2 + (i % 3) * 0.22;
      const dist = 250 + ((i * 137) % 680);
      this.cloudData.push({
        x: Math.cos(angle) * dist,
        y: 225 + ((i * 43) % 85),
        z: Math.sin(angle) * dist,
        rotY: (i * 0.73) % (Math.PI * 2),
        speed: 2.6 + (i % 5) * 0.9,
        puffs,
      });
    }

    const mesh = new THREE.InstancedMesh(puffGeo, this.cloudMat, totalPuffs);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;

    const crownCol = new THREE.Color(1.0, 0.99, 0.97);
    const baseCol = new THREE.Color(0.80, 0.83, 0.88);
    for (const c of this.cloudData) {
      for (const p of c.puffs) {
        mesh.setColorAt(p.idx, p.isCrown ? crownCol : baseCol);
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
    this._applyExposure();
  }

  _applyExposure() {
    const r = this._renderer || (typeof window !== 'undefined' ? window.__CORNELL__?.renderer : null);
    if (!r) return;
    this._renderer = r;
    let exposure = 1.06;
    if (this.weather === 'rain') exposure = 0.98;
    else if (this.timePreset === 'night') exposure = 1.12;
    else if (this.timePreset === 'sunset') exposure = 1.05;
    r.toneMappingExposure = exposure;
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
        varying vec3 vWorldDir;

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = dir.y;
          vec3 col;
          if (h >= 0.0) {
            float t1 = smoothstep(0.0, 0.24, h);
            float t2 = smoothstep(0.18, 0.85, h);
            col = mix(uHorizonColor, uMidColor, t1);
            col = mix(col, uZenithColor, t2);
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
          float tightScatter = pow(sunCos, 28.0) * 0.72;
          float sunHotspot = pow(sunCos, 96.0) * 1.45;
          col += uSunGlowColor * uSunGlowStrength * (wideScatter + tightScatter + sunHotspot);

          float antiCos = max(dot(dir, -sunNorm), 0.0);
          float antiBand = smoothstep(-0.02, 0.14, h) * (1.0 - smoothstep(0.14, 0.42, h));
          col += vec3(0.82, 0.46, 0.62) * uAntiSolarStrength * pow(antiCos, 2.2) * antiBand;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    envScene.add(new THREE.Mesh(geo, mat));
    this._envScene = envScene;
    return envScene;
  }

  _updateEnvironment(renderer) {
    const r = renderer || this._renderer || (typeof window !== 'undefined' ? window.__CORNELL__?.renderer : null);
    if (!r) return;
    this._renderer = r;

    const key = `${this.timePreset}|${this.weather}`;
    if (this._appliedEnvKey === key && this.scene.environment) return;

    let rt = this._envCache.get(key);
    if (!rt) {
      if (!this._pmremGenerator) {
        this._pmremGenerator = new THREE.PMREMGenerator(r);
        this._pmremGenerator.compileEquirectangularShader();
      }
      this._ensureEnvScene();
      rt = this._pmremGenerator.fromScene(this._envScene, 0.04);
      this._envCache.set(key, rt);
    }

    const baseIntensity = this.timePreset === 'sunset' ? 0.85 : (this.timePreset === 'night' ? 0.48 : 0.72);
    const weatherMult = this.weather === 'rain' ? 0.65 : (this.weather === 'winter' ? 1.05 : 1.0);
    this.scene.environment = rt.texture;
    this.scene.environmentIntensity = baseIntensity * weatherMult;
    this._appliedEnvKey = key;
  }

  _createRain() {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(this.rainCount * 6);
    for (let i = 0; i < this.rainCount; i++) {
      const x = (Math.random() - 0.5) * 220;
      const y = Math.random() * 110;
      const z = (Math.random() - 0.5) * 220;
      pos[i * 6] = x;
      pos[i * 6 + 1] = y;
      pos[i * 6 + 2] = z;
      pos[i * 6 + 3] = x - 0.55;
      pos[i * 6 + 4] = y - 4.0;
      pos[i * 6 + 5] = z - 0.2;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({
      color: '#b8cfe6',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    return new THREE.LineSegments(geo, mat);
  }

  _createSnow() {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(this.snowCount * 3);
    this._snowSpeeds = new Float32Array(this.snowCount);
    for (let i = 0; i < this.snowCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 220;
      pos[i * 3 + 1] = Math.random() * 100;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 220;
      this._snowSpeeds[i] = 0.75 + Math.random() * 0.55;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

    const flakeTex = this._makeRadialSpriteTexture([
      [0, 'rgba(255, 255, 255, 1.0)'],
      [0.42, 'rgba(245, 250, 255, 0.85)'],
      [0.75, 'rgba(230, 242, 255, 0.25)'],
      [1, 'rgba(220, 238, 255, 0)'],
    ], 64);

    const mat = new THREE.PointsMaterial({
      map: flakeTex,
      color: '#ffffff',
      size: 0.92,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
      alphaTest: 0.02,
      depthWrite: false,
    });
    return new THREE.Points(geo, mat);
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

  setWeather(mode) {
    this.weather = mode;
    this.apply();
  }

  setTimePreset(preset) {
    if (!TIME_PRESETS[preset]) return;
    this.timePreset = preset;
    this.apply();
  }

  getQualityTier() {
    return this._qualityTier;
  }

  setQualityTier(tier) {
    if (typeof tier !== 'string') return this._qualityTier;
    const t = tier.trim().toLowerCase();
    const norm = t === 'medium' ? 'med' : (t === 'low' ? 'eco' : t);
    const cfg = WEATHER_QUALITY_TIERS[norm];
    if (!cfg) return this._qualityTier;

    this._qualityTier = norm;
    this._shadowFrustumHalf = cfg.shadowFrustumHalf;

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
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.camera.updateProjectionMatrix();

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

    this.apply();
    if (this._renderer) {
      this._renderer.shadowMap.needsUpdate = true;
    }
    return this._qualityTier;
  }

  getState() {
    const p = TIME_PRESETS[this.timePreset];
    return {
      weather: this.weather,
      timePreset: this.timePreset,
      clock: p.clock,
      isNight: p.isNight,
    };
  }

  apply() {
    const p = TIME_PRESETS[this.timePreset];
    const zenithColor = new THREE.Color(p.skyZenith);
    const midColor = new THREE.Color(p.skyMid);
    const horizonColor = new THREE.Color(p.skyHorizon);
    const fogColor = new THREE.Color(p.fog);
    const sunColor = new THREE.Color(p.sunColor);
    const hemiSky = new THREE.Color(p.hemiSky);
    const hemiGround = new THREE.Color(p.hemiGround);

    let fogDensity = p.fogDensity;
    let sunIntensity = p.sunIntensity;
    let hemiIntensity = p.hemiIntensity;
    let sunGlowStrength = p.sunGlowStrength;

    if (this.weather === 'rain') {
      const rz = p.isNight ? '#0d121c' : '#2c3645';
      const rm = p.isNight ? '#131a27' : '#3d4a5b';
      const rh = p.isNight ? '#192230' : '#576577';
      zenithColor.lerp(new THREE.Color(rz), 0.78);
      midColor.lerp(new THREE.Color(rm), 0.78);
      horizonColor.lerp(new THREE.Color(rh), 0.80);
      fogColor.copy(horizonColor);
      fogDensity = 0.00118;

      sunColor.lerp(new THREE.Color(p.isNight ? '#7a90b0' : '#cfdbe8'), 0.55);
      sunIntensity = p.sunIntensity * 0.48;
      hemiSky.lerp(new THREE.Color(p.isNight ? '#35435c' : '#8da2b8'), 0.65);
      hemiGround.lerp(new THREE.Color(p.isNight ? '#1d222e' : '#4c545e'), 0.65);
      hemiIntensity = p.hemiIntensity * 0.92;
      sunGlowStrength *= 0.2;
    } else if (this.weather === 'winter') {
      const wz = p.isNight ? '#0f1829' : (this.timePreset === 'sunset' ? '#3a3b64' : '#7b99ba');
      const wm = p.isNight ? '#18243a' : (this.timePreset === 'sunset' ? '#8c6982' : '#adc4dc');
      const wh = p.isNight ? '#213048' : (this.timePreset === 'sunset' ? '#dfb09d' : '#dce6f0');
      zenithColor.lerp(new THREE.Color(wz), 0.62);
      midColor.lerp(new THREE.Color(wm), 0.62);
      horizonColor.lerp(new THREE.Color(wh), 0.68);
      fogColor.copy(horizonColor);
      fogDensity = 0.00095;

      if (!p.isNight && this.timePreset === 'day') {
        sunColor.lerp(new THREE.Color('#f2f7ff'), 0.55);
      }
      sunIntensity = p.sunIntensity * 0.96;
      hemiSky.lerp(new THREE.Color(p.isNight ? '#4c658f' : '#d6e6f7'), 0.5);
      hemiGround.set(p.isNight ? '#344054' : '#a6b6c7');
      hemiIntensity = p.hemiIntensity * (p.isNight ? 1.05 : 1.08);
      sunGlowStrength *= 0.55;
    }

    const qCfg = WEATHER_QUALITY_TIERS[this._qualityTier] || WEATHER_QUALITY_TIERS.med;
    fogDensity *= qCfg.fogDensityScale;

    if (this.scene.background?.isColor) {
      this.scene.background.copy(midColor);
    } else {
      this.scene.background = midColor.clone();
    }
    if (this.scene.fog?.isFogExp2) {
      this.scene.fog.color.copy(fogColor);
      this.scene.fog.density = fogDensity;
    } else {
      this.scene.fog = new THREE.FogExp2(fogColor, fogDensity);
    }

    // Update sky dome gradient uniforms
    if (this.skyUniforms) {
      this.skyUniforms.uZenithColor.value.copy(zenithColor);
      this.skyUniforms.uMidColor.value.copy(midColor);
      this.skyUniforms.uHorizonColor.value.copy(horizonColor);
      this.skyUniforms.uGroundColor.value.copy(horizonColor).lerp(hemiGround, 0.45);
      this._sunDir.set(p.sunPos[0], p.sunPos[1], p.sunPos[2]).normalize();
      this.skyUniforms.uSunDir.value.copy(this._sunDir);
      this.skyUniforms.uSunGlowColor.value.set(p.sunGlow);
      this.skyUniforms.uSunGlowStrength.value = sunGlowStrength;
      this.skyUniforms.uAntiSolarStrength.value =
        this.weather === 'clear' && this.timePreset === 'sunset' ? 0.28 : 0.0;

      const mood = (HORIZON_MOODS[this.weather] || HORIZON_MOODS.clear)[this.timePreset];
      this.skyUniforms.uRidgeColorNear.value.set(mood.near);
      this.skyUniforms.uRidgeColorFar.value.set(mood.far);
      this.skyUniforms.uRidgeStrength.value = mood.ridge;
      this.skyUniforms.uCirrusColor.value.set(mood.cirrus);
      this.skyUniforms.uCirrusStrength.value = mood.cirrusStrength;
    }

    this.sun.color.copy(sunColor);
    this.sun.intensity = sunIntensity;
    this.sun.shadow.bias = p.shadowBias;
    this.sun.shadow.normalBias = p.shadowNormalBias;
    if (this.weather === 'rain' || this.weather === 'winter') {
      this.sun.shadow.radius = 3.8;
    } else if (this.timePreset === 'night') {
      this.sun.shadow.radius = 2.2;
    } else if (this.timePreset === 'sunset') {
      this.sun.shadow.radius = 3.2;
    } else {
      this.sun.shadow.radius = 2.6;
    }
    this.hemi.color.copy(hemiSky);
    this.hemi.groundColor.copy(hemiGround);
    this.hemi.intensity = hemiIntensity;

    this._starUniforms.uOpacity.value = this.weather === 'clear' ? p.starsOpacity : p.starsOpacity * 0.2;
    this.rainMesh.visible = this.weather === 'rain';
    this.snowMesh.visible = this.weather === 'winter';
    if (this.moteMesh) {
      this.moteMesh.visible = this.weather === 'clear' && qCfg.showMotes;
      if (this.moteMesh.material) {
        if (p.isNight) {
          this.moteMesh.material.color.set('#b8d4ff');
          this.moteMesh.material.opacity = 0.22;
        } else if (this.timePreset === 'sunset') {
          this.moteMesh.material.color.set('#ffd89c');
          this.moteMesh.material.opacity = 0.36;
        } else {
          this.moteMesh.material.color.set('#fff8e0');
          this.moteMesh.material.opacity = 0.18;
        }
      }
    }

    if (this.snowMesh?.material) {
      const flake = SNOWFLAKE_MOODS[this.timePreset];
      this.snowMesh.material.color.set(flake.color);
      this.snowMesh.material.opacity = flake.opacity;
    }

    // Match rain streak color & opacity to time of day
    if (this.rainMesh?.material) {
      if (p.isNight) {
        this.rainMesh.material.color.set('#728cb5');
        this.rainMesh.material.opacity = 0.28;
      } else if (this.timePreset === 'sunset') {
        this.rainMesh.material.color.set('#c9a89e');
        this.rainMesh.material.opacity = 0.36;
      } else {
        this.rainMesh.material.color.set('#b8cfe6');
        this.rainMesh.material.opacity = 0.42;
      }
    }

    // Update visible 3D Sun/Moon + dual-layer corona
    if (this.sunDiscMat && this.sunHaloMat && this.sunInnerHaloMat) {
      const clearWeather = this.weather === 'clear';
      const rainWeather = this.weather === 'rain';
      const discMap = p.isNight ? this._moonTex : null;
      if (this.sunDiscMat.map !== discMap) {
        this.sunDiscMat.map = discMap;
        this.sunDiscMat.needsUpdate = true;
      }
      // Turn the textured near side toward the campus
      this.sunDisc.quaternion.setFromUnitVectors(this._altUp, this._lightRight.copy(this._sunDir).negate());
      // The moon draws over its corona so the additive glow never bleaches the maria
      this.sunDisc.renderOrder = p.isNight ? -4 : -6;
      if (p.isNight) {
        this.sunDisc.scale.setScalar(0.68);
        this.sunDiscMat.color.set('#d3def2');
        this.sunDiscMat.opacity = rainWeather ? 0.28 : 0.96;
        this.sunInnerHaloMat.color.set('#a8c5f5');
        this.sunInnerHaloMat.opacity = clearWeather ? 0.52 : (rainWeather ? 0.14 : 0.32);
        this.sunHaloMat.color.set('#6f94d6');
        this.sunHaloMat.opacity = clearWeather ? 0.42 : (rainWeather ? 0.10 : 0.24);
      } else if (this.timePreset === 'sunset') {
        this.sunDisc.scale.setScalar(1.08);
        this.sunDiscMat.color.set('#ffe5ad');
        this.sunDiscMat.opacity = rainWeather ? 0.32 : 1.0;
        this.sunInnerHaloMat.color.set('#ffb463');
        this.sunInnerHaloMat.opacity = clearWeather ? 0.92 : (rainWeather ? 0.22 : 0.55);
        this.sunHaloMat.color.set('#ff8240');
        this.sunHaloMat.opacity = clearWeather ? 0.85 : (rainWeather ? 0.18 : 0.45);
      } else {
        this.sunDisc.scale.setScalar(0.95);
        this.sunDiscMat.color.set('#fffdf0');
        this.sunDiscMat.opacity = rainWeather ? 0.25 : 1.0;
        this.sunInnerHaloMat.color.set('#fff0c2');
        this.sunInnerHaloMat.opacity = clearWeather ? 0.78 : (rainWeather ? 0.16 : 0.45);
        this.sunHaloMat.color.set('#ffe09e');
        this.sunHaloMat.opacity = clearWeather ? 0.68 : (rainWeather ? 0.12 : 0.35);
      }
    }

    if (this.cloudMat) {
      if (this.weather === 'rain') {
        this.cloudMat.color.set(p.isNight ? '#283347' : '#7c8896');
        this.cloudMat.emissive.set(p.isNight ? '#172030' : '#5a6674');
        this.cloudMat.emissiveIntensity = 0.28;
        this.cloudMat.opacity = 0.78;
      } else if (this.weather === 'winter') {
        this.cloudMat.color.set(p.isNight ? '#334361' : '#e8eff7');
        this.cloudMat.emissive.set(p.isNight ? '#1d2840' : '#b8c9dc');
        this.cloudMat.emissiveIntensity = 0.24;
        this.cloudMat.opacity = p.isNight ? 0.68 : 0.88;
      } else if (p.isNight) {
        this.cloudMat.color.set('#2b3b5e');
        this.cloudMat.emissive.set('#182440');
        this.cloudMat.emissiveIntensity = 0.22;
        this.cloudMat.opacity = 0.65;
      } else if (this.timePreset === 'sunset') {
        this.cloudMat.color.set('#ffd4b2');
        this.cloudMat.emissive.set('#d97054');
        this.cloudMat.emissiveIntensity = 0.26;
        this.cloudMat.opacity = 0.9;
      } else {
        this.cloudMat.color.set('#ffffff');
        this.cloudMat.emissive.set('#cfe4f8');
        this.cloudMat.emissiveIntensity = 0.16;
        this.cloudMat.opacity = 0.88;
      }
    }
    if (this._cloudUniforms) {
      if (this.weather === 'rain') {
        this._cloudUniforms.uCloudRimColor.value.set(p.isNight ? '#586d8c' : '#96a8ba');
        this._cloudUniforms.uCloudRimStrength.value = 0.04;
      } else if (this.weather === 'winter') {
        this._cloudUniforms.uCloudRimColor.value.set(
          p.isNight ? '#7da0d6' : (this.timePreset === 'sunset' ? '#ffb885' : '#eef6ff')
        );
        this._cloudUniforms.uCloudRimStrength.value =
          p.isNight ? 0.12 : (this.timePreset === 'sunset' ? 0.28 : 0.18);
      } else if (p.isNight) {
        this._cloudUniforms.uCloudRimColor.value.set('#7da0d6');
        this._cloudUniforms.uCloudRimStrength.value = 0.16;
      } else if (this.timePreset === 'sunset') {
        this._cloudUniforms.uCloudRimColor.value.set('#ffae66');
        this._cloudUniforms.uCloudRimStrength.value = 0.42;
      } else {
        this._cloudUniforms.uCloudRimColor.value.set('#fff6e0');
        this._cloudUniforms.uCloudRimStrength.value = 0.18;
      }
    }

    this.campus.setNightGlow(p.windowGlow);
    this.campus.setWeatherVisuals(this.weather);
    if (this.campus?.foliageMat) {
      if (this.weather === 'winter') {
        this.campus.foliageMat.color.set('#d4e2ef');
        this.campus.foliageMat.roughness = 0.82;
      } else if (this.weather === 'rain') {
        this.campus.foliageMat.color.set('#96b3a0');
        this.campus.foliageMat.roughness = 0.56;
      } else if (this.timePreset === 'sunset') {
        this.campus.foliageMat.color.set('#ffe0b5');
        this.campus.foliageMat.roughness = 0.84;
      } else if (p.isNight) {
        this.campus.foliageMat.color.set('#7d93bd');
        this.campus.foliageMat.roughness = 0.88;
      } else {
        this.campus.foliageMat.color.set('#ffffff');
        this.campus.foliageMat.roughness = 0.86;
      }
    }
    this.terrain.setSnowBlend(this.weather === 'winter' ? 0.92 : 0.0);
    this.terrain.setRainWetness(this.weather === 'rain' ? 1.0 : 0.0);
    this.terrain.setAtmosphereMood?.(this.weather, this.timePreset, this._sunDir);

    const maxLights = qCfg.maxNightLights;
    const lightScale = p.isNight ? 1.0 : (this.timePreset === 'sunset' ? 0.55 : 0);
    // Keep only real THREE.Light entries (some sector modules push materials into nightLights)
    this.nightLights = this.nightLights.filter((l) => l && l.isLight && l.position);
    let enabledCount = 0;
    for (const light of this.nightLights) {
      light.intensity = (light.userData?.nightIntensity || 18) * lightScale;
      // Setting visible=false removes lights from Three.js fragment shader loop completely!
      light.visible = lightScale > 0 && enabledCount < maxLights;
      if (light.visible) enabledCount++;
    }
    this._lightFrame = 0;
    this._updateEnvironment();
    this._applyExposure();
  }

  update(dt, playerPos, t) {
    const p = TIME_PRESETS[this.timePreset];
    const qCfg = WEATHER_QUALITY_TIERS[this._qualityTier] || WEATHER_QUALITY_TIERS.med;
    const envKey = `${this.timePreset}|${this.weather}`;
    if (this._appliedEnvKey !== envKey || !this.scene.environment) {
      this._updateEnvironment();
    }
    // At sunset/night, only keep the closest real lights active so fragment shaders stay fast
    this._lightFrame = (this._lightFrame || 0) + 1;
    const maxLights = qCfg.maxNightLights;
    if ((p.isNight || this.timePreset === 'sunset') && this.nightLights.length > maxLights && (this._lightFrame === 1 || this._lightFrame % 12 === 0)) {
      const scored = [];
      for (let i = 0; i < this.nightLights.length; i++) {
        const l = this.nightLights[i];
        if (!l || !l.isLight || !l.position) continue;
        const dx = l.position.x - playerPos.x;
        const dz = l.position.z - playerPos.z;
        scored.push({ l, d2: dx * dx + dz * dz });
      }
      scored.sort((a, b) => a.d2 - b.d2);
      for (let i = 0; i < scored.length; i++) {
        scored[i].l.visible = i < maxLights;
      }
    }

    // Light-space orthographic texel snapping eliminates shadow-edge swimming as the player moves
    this._sunDir.set(p.sunPos[0], p.sunPos[1], p.sunPos[2]).normalize();
    const refUp = Math.abs(this._sunDir.y) > 0.99 ? this._altUp : this._worldUp;
    this._lightRight.crossVectors(refUp, this._sunDir).normalize();
    this._lightUp.crossVectors(this._sunDir, this._lightRight).normalize();

    const mapSize = this.sun.shadow.mapSize.x || 1024;
    const frustumHalf = this._shadowFrustumHalf || 160;
    const texelSize = (2 * frustumHalf) / mapSize;
    const projR = Math.round(playerPos.dot(this._lightRight) / texelSize) * texelSize;
    const projU = Math.round(playerPos.dot(this._lightUp) / texelSize) * texelSize;
    const projD = playerPos.dot(this._sunDir);

    this._snappedTarget
      .set(0, 0, 0)
      .addScaledVector(this._lightRight, projR)
      .addScaledVector(this._lightUp, projU)
      .addScaledVector(this._sunDir, projD);

    this.sun.target.position.copy(this._snappedTarget);
    this.sun.position.set(
      this._snappedTarget.x + p.sunPos[0],
      this._snappedTarget.y + p.sunPos[1],
      this._snappedTarget.z + p.sunPos[2]
    );
    this.sun.target.updateMatrixWorld();

    this.skyUniforms.uTime.value = t;
    if (this._renderer) this._starUniforms.uPixelRatio.value = this._renderer.getPixelRatio();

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

    if (this.weather === 'rain') {
      this.rainMesh.position.set(playerPos.x, Math.max(-10, playerPos.y - 20), playerPos.z);
      const pos = this.rainMesh.geometry.attributes.position;
      const arr = pos.array;
      const fall = 96 * dt;
      const count = this._activeRainCount;
      // Streaks lean with slow wind gusts and travel along their own slant
      const gust = Math.sin(t * 0.7) * 0.6 + Math.sin(t * 0.31 + 1.4) * 0.4;
      const slantX = -0.7 - gust * 0.55;
      const slantZ = -0.2 - Math.sin(t * 0.43 + 0.8) * 0.22;
      const driftX = (slantX / 4.0) * fall;
      const driftZ = (slantZ / 4.0) * fall;
      for (let i = 0; i < count; i++) {
        const k = i * 6;
        let x = arr[k] + driftX;
        let y = arr[k + 1] - fall;
        let z = arr[k + 2] + driftZ;
        if (y < 0) y += 110;
        if (x < -110) x += 220;
        else if (x > 110) x -= 220;
        if (z < -110) z += 220;
        else if (z > 110) z -= 220;
        arr[k] = x;
        arr[k + 1] = y;
        arr[k + 2] = z;
        arr[k + 3] = x + slantX;
        arr[k + 4] = y - 4.0;
        arr[k + 5] = z + slantZ;
      }
      pos.needsUpdate = true;
    } else if (this.weather === 'winter') {
      this.snowMesh.position.set(playerPos.x, Math.max(-10, playerPos.y - 18), playerPos.z);
      const pos = this.snowMesh.geometry.attributes.position;
      const arr = pos.array;
      const baseFall = 11.5 * dt;
      const count = this._activeSnowCount;
      const gustX = (Math.sin(t * 0.37) * 1.5 + Math.sin(t * 0.83 + 2.1) * 0.7) * dt;
      const gustZ = Math.sin(t * 0.29 + 0.9) * 0.9 * dt;
      for (let i = 0; i < count; i++) {
        let y = arr[i * 3 + 1] - baseFall * this._snowSpeeds[i];
        if (y < 0) y += 100;
        arr[i * 3 + 1] = y;
        let x = arr[i * 3] + Math.sin(t * 1.3 + i * 0.7) * 1.8 * dt + gustX * this._snowSpeeds[i];
        let z = arr[i * 3 + 2] + Math.cos(t * 1.1 + i * 0.5) * 1.1 * dt + gustZ;
        if (x < -110) x += 220;
        else if (x > 110) x -= 220;
        if (z < -110) z += 220;
        else if (z > 110) z -= 220;
        arr[i * 3] = x;
        arr[i * 3 + 2] = z;
      }
      pos.needsUpdate = true;
    } else if (this.moteMesh && this.moteMesh.visible && this._activeMoteCount > 0) {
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
  }
}
