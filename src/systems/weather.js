import * as THREE from 'three';

const TIME_PRESETS = {
  day: {
    clock: '13:15',
    sky: '#76aee3',
    fog: '#9ec4e8',
    sunColor: '#fff7e6',
    sunIntensity: 2.15,
    sunPos: [280, 420, 180],
    hemiSky: '#c8e3ff',
    hemiGround: '#828779',
    hemiIntensity: 1.48,
    windowGlow: 0.06,
    starsOpacity: 0,
    isNight: false,
  },
  sunset: {
    clock: '18:45',
    sky: '#5a3d5c',
    fog: '#8b5759',
    sunColor: '#ff965e',
    sunIntensity: 2.05,
    sunPos: [-420, 145, -80],
    hemiSky: '#e8a293',
    hemiGround: '#4a4648',
    hemiIntensity: 1.25,
    windowGlow: 0.65,
    starsOpacity: 0.22,
    isNight: false,
  },
  night: {
    clock: '22:30',
    sky: '#080c1a',
    fog: '#101629',
    sunColor: '#8aaae6',
    sunIntensity: 0.85,
    sunPos: [-200, 320, -180],
    hemiSky: '#435a8f',
    hemiGround: '#242733',
    hemiIntensity: 0.88,
    windowGlow: 1.05,
    starsOpacity: 0.95,
    isNight: true,
  },
};

export class WeatherSystem {
  constructor(scene, terrain, campus) {
    this.scene = scene;
    this.terrain = terrain;
    this.campus = campus;

    this.weather = 'clear'; // 'clear' | 'rain' | 'winter'
    this.timePreset = 'sunset'; // 'day' | 'sunset' | 'night'
    this.nightLights = [];

    // Lights
    this.hemi = new THREE.HemisphereLight('#c76d63', '#1d1c24', 0.75);
    scene.add(this.hemi);

    this.sun = new THREE.DirectionalLight('#ff7b47', 1.65);
    this.sun.castShadow = true;
    // Tighter 1024x1024 shadow frustum (±160m = 0.31m/texel, sharper than ±420m@2048 at 4x less GPU fill!)
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 20;
    this.sun.shadow.camera.far = 900;
    const d = 160;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.0005;
    scene.add(this.sun);
    scene.add(this.sun.target);

    // Stars dome
    this.stars = this._createStars();
    scene.add(this.stars);

    // Rain particles
    this.rainCount = 2600;
    this.rainMesh = this._createRain();
    this.rainMesh.visible = false;
    scene.add(this.rainMesh);

    // Snow particles
    this.snowCount = 2400;
    this.snowMesh = this._createSnow();
    this.snowMesh.visible = false;
    scene.add(this.snowMesh);

    this.apply();
  }

  _createStars() {
    const geo = new THREE.BufferGeometry();
    const count = 1400;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.12 + Math.random() * 0.88);
      const r = 1800;
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: '#ffffff',
      size: 3.2,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    });
    return new THREE.Points(geo, mat);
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
      pos[i * 6 + 3] = x - 0.35;
      pos[i * 6 + 4] = y - 3.6;
      pos[i * 6 + 5] = z;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({
      color: '#a8c6e8',
      transparent: true,
      opacity: 0.52,
    });
    return new THREE.LineSegments(geo, mat);
  }

  _createSnow() {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(this.snowCount * 3);
    for (let i = 0; i < this.snowCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 220;
      pos[i * 3 + 1] = Math.random() * 100;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 220;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: '#ffffff',
      size: 1.15,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    return new THREE.Points(geo, mat);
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
    const skyColor = new THREE.Color(p.sky);
    const fogColor = new THREE.Color(p.fog);
    let fogDensity = 0.00058;

    if (this.weather === 'rain') {
      skyColor.lerp(new THREE.Color('#1c2430'), 0.65);
      fogColor.lerp(new THREE.Color('#212a36'), 0.68);
      fogDensity = 0.00125;
    } else if (this.weather === 'winter') {
      skyColor.lerp(new THREE.Color(p.isNight ? '#101826' : '#b8c8db'), 0.55);
      fogColor.lerp(new THREE.Color(p.isNight ? '#141d2e' : '#c6d4e3'), 0.6);
      fogDensity = 0.00105;
    }

    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2(fogColor, fogDensity);

    this.sun.color.set(p.sunColor);
    this.sun.intensity = this.weather === 'rain' ? p.sunIntensity * 0.55 : p.sunIntensity;
    this.hemi.color.set(p.hemiSky);
    this.hemi.groundColor.set(this.weather === 'winter' ? '#6c7a89' : p.hemiGround);
    this.hemi.intensity = p.hemiIntensity;

    this.stars.material.opacity = this.weather === 'clear' ? p.starsOpacity : p.starsOpacity * 0.25;
    this.rainMesh.visible = this.weather === 'rain';
    this.snowMesh.visible = this.weather === 'winter';

    this.campus.setNightGlow(p.windowGlow);
    this.campus.setWeatherVisuals(this.weather);
    this.terrain.setSnowBlend(this.weather === 'winter' ? 0.92 : 0.0);
    this.terrain.setRainWetness(this.weather === 'rain' ? 1.0 : 0.0);

    const lightScale = p.isNight ? 1.0 : (this.timePreset === 'sunset' ? 0.55 : 0);
    // Keep only real THREE.Light entries (some sector modules push materials into nightLights)
    this.nightLights = this.nightLights.filter((l) => l && l.isLight && l.position);
    let enabledCount = 0;
    for (const light of this.nightLights) {
      light.intensity = (light.userData?.nightIntensity || 18) * lightScale;
      // Setting visible=false removes lights from Three.js fragment shader loop completely!
      light.visible = lightScale > 0 && enabledCount < 4;
      if (light.visible) enabledCount++;
    }
    this._lightFrame = 0;
  }

  update(dt, playerPos, t) {
    const p = TIME_PRESETS[this.timePreset];
    // At sunset/night, only keep the 4 closest real lights active so fragment shaders stay fast
    this._lightFrame = (this._lightFrame || 0) + 1;
    if ((p.isNight || this.timePreset === 'sunset') && this.nightLights.length > 4 && (this._lightFrame === 1 || this._lightFrame % 12 === 0)) {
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
        scored[i].l.visible = i < 4;
      }
    }
    // Snap directional shadow frustum to a 4m grid near player to eliminate shadow shimmer
    const sx = Math.round(playerPos.x * 0.25) * 4;
    const sy = Math.round(playerPos.y * 0.25) * 4;
    const sz = Math.round(playerPos.z * 0.25) * 4;
    this.sun.position.set(
      sx + p.sunPos[0],
      sy + p.sunPos[1],
      sz + p.sunPos[2]
    );
    this.sun.target.position.set(sx, sy, sz);
    this.stars.position.set(playerPos.x, 0, playerPos.z);

    if (this.weather === 'rain') {
      this.rainMesh.position.set(playerPos.x, Math.max(-10, playerPos.y - 20), playerPos.z);
      const pos = this.rainMesh.geometry.attributes.position;
      const arr = pos.array;
      const fall = 92 * dt;
      for (let i = 0; i < this.rainCount; i++) {
        let y = arr[i * 6 + 1] - fall;
        if (y < 0) y += 110;
        arr[i * 6 + 1] = y;
        arr[i * 6 + 4] = y - 3.6;
      }
      pos.needsUpdate = true;
    } else if (this.weather === 'winter') {
      this.snowMesh.position.set(playerPos.x, Math.max(-10, playerPos.y - 18), playerPos.z);
      const pos = this.snowMesh.geometry.attributes.position;
      const arr = pos.array;
      const fall = 12 * dt;
      for (let i = 0; i < this.snowCount; i++) {
        let y = arr[i * 3 + 1] - fall;
        if (y < 0) y += 100;
        arr[i * 3 + 1] = y;
        arr[i * 3] += Math.sin(t * 1.4 + i) * 1.6 * dt;
      }
      pos.needsUpdate = true;
    }
  }
}
