// Cornell McGraw Tower 21-bell carillon pitch table (G major)
const N = {
  D4: 293.66, E4: 329.63, Fs4: 369.99, G4: 392.00,
  A4: 440.00, B4: 493.88, C5: 523.25, Cs5: 554.37,
  D5: 587.33, E5: 659.25, Fs5: 739.99, G5: 783.99,
};

// 1. "Far Above Cayuga's Waters" (Alma Mater / Annie Lisle, G major, 4/4 dotted-quarter phrasing)
const CHIMES_ALMA_MATER = [
  // "Far a-bove Ca-yu-ga's wa-ters,"
  { freq: N.B4, dur: 0.62, vel: 1.0 },
  { freq: N.B4, dur: 0.22, vel: 0.82 },
  { freq: N.C5, dur: 0.42, vel: 0.92 },
  { freq: N.D5, dur: 0.42, vel: 1.0 },
  { freq: N.B4, dur: 0.62, vel: 0.95 },
  { freq: N.A4, dur: 0.22, vel: 0.80 },
  { freq: N.G4, dur: 0.82, vel: 0.96 },
  // "With its waves of blue,"
  { freq: N.A4, dur: 0.62, vel: 0.90 },
  { freq: N.A4, dur: 0.22, vel: 0.78 },
  { freq: N.B4, dur: 0.42, vel: 0.92 },
  { freq: N.C5, dur: 0.42, vel: 0.96 },
  { freq: N.B4, dur: 0.78, vel: 0.95 },
  { freq: N.A4, dur: 0.78, vel: 0.86 },
  // "Stands our no-ble Al-ma Ma-ter, Glo-rious to view."
  { freq: N.B4, dur: 0.62, vel: 1.0 },
  { freq: N.B4, dur: 0.22, vel: 0.84 },
  { freq: N.C5, dur: 0.42, vel: 0.94 },
  { freq: N.D5, dur: 0.42, vel: 1.04 },
  { freq: N.E5, dur: 0.62, vel: 1.06 },
  { freq: N.D5, dur: 0.22, vel: 0.88 },
  { freq: N.C5, dur: 0.42, vel: 0.92 },
  { freq: N.B4, dur: 0.42, vel: 0.90 },
  // "Hail, all hail, Cor-nell!"
  { freq: N.A4, dur: 0.52, vel: 0.96 },
  { freq: N.B4, dur: 0.28, vel: 0.88 },
  { freq: N.A4, dur: 0.42, vel: 0.92 },
  { freq: N.Fs4, dur: 0.42, vel: 0.88 },
  { freq: N.G4, dur: 1.15, vel: 1.08 },
];

// 2. "Cornell Evening Song" (O Tannenbaum, G major, 3/4 sunset closing phrases)
const CHIMES_EVENING_SONG = [
  // "When the sun fades far a-way,"
  { freq: N.D4, dur: 0.44, vel: 0.82 },
  { freq: N.G4, dur: 0.56, vel: 0.96 },
  { freq: N.G4, dur: 0.26, vel: 0.82 },
  { freq: N.G4, dur: 0.50, vel: 0.94 },
  { freq: N.A4, dur: 0.44, vel: 0.92 },
  { freq: N.B4, dur: 0.56, vel: 1.0 },
  { freq: N.B4, dur: 0.26, vel: 0.84 },
  { freq: N.B4, dur: 0.74, vel: 0.98 },
  // "In the crim-son of the west,"
  { freq: N.B4, dur: 0.38, vel: 0.90 },
  { freq: N.A4, dur: 0.38, vel: 0.88 },
  { freq: N.B4, dur: 0.38, vel: 0.92 },
  { freq: N.C5, dur: 0.54, vel: 1.0 },
  { freq: N.Fs4, dur: 0.48, vel: 0.86 },
  { freq: N.A4, dur: 0.48, vel: 0.92 },
  { freq: N.G4, dur: 0.92, vel: 1.02 },
  // "Mur-mur low and sink to rest,"
  { freq: N.D5, dur: 0.38, vel: 1.02 },
  { freq: N.D5, dur: 0.38, vel: 0.92 },
  { freq: N.B4, dur: 0.38, vel: 0.94 },
  { freq: N.E5, dur: 0.68, vel: 1.05 },
  { freq: N.D5, dur: 0.38, vel: 0.96 },
  { freq: N.C5, dur: 0.38, vel: 0.92 },
  { freq: N.B4, dur: 0.38, vel: 0.90 },
  { freq: N.A4, dur: 0.42, vel: 0.88 },
  { freq: N.G4, dur: 1.15, vel: 1.06 },
];

// 3. "Jennie McGraw Rag" / Cornell Changes (lively descending & syncopated morning bell peal)
const CHIMES_JENNIE_MCGRAW = [
  // Iconic descending McGraw Tower morning peal
  { freq: N.G5, dur: 0.28, vel: 1.0 },
  { freq: N.Fs5, dur: 0.28, vel: 0.92 },
  { freq: N.E5, dur: 0.28, vel: 0.95 },
  { freq: N.D5, dur: 0.36, vel: 1.0 },
  { freq: N.E5, dur: 0.22, vel: 0.88 },
  { freq: N.D5, dur: 0.26, vel: 0.92 },
  { freq: N.C5, dur: 0.26, vel: 0.90 },
  { freq: N.B4, dur: 0.38, vel: 0.96 },
  // Syncopated Jennie McGraw Rag turnaround
  { freq: N.D5, dur: 0.24, vel: 0.96 },
  { freq: N.B4, dur: 0.24, vel: 0.88 },
  { freq: N.C5, dur: 0.24, vel: 0.92 },
  { freq: N.A4, dur: 0.36, vel: 0.94 },
  { freq: N.B4, dur: 0.24, vel: 0.90 },
  { freq: N.G4, dur: 0.24, vel: 0.88 },
  { freq: N.A4, dur: 0.24, vel: 0.86 },
  { freq: N.D4, dur: 0.44, vel: 0.92 },
  // Joyful G-major cadence
  { freq: N.G4, dur: 0.24, vel: 0.94 },
  { freq: N.B4, dur: 0.24, vel: 0.96 },
  { freq: N.D5, dur: 0.24, vel: 1.0 },
  { freq: N.G5, dur: 0.40, vel: 1.06 },
  { freq: N.E5, dur: 0.24, vel: 0.94 },
  { freq: N.D5, dur: 0.24, vel: 0.92 },
  { freq: N.B4, dur: 0.28, vel: 0.94 },
  { freq: N.A4, dur: 0.28, vel: 0.90 },
  { freq: N.G4, dur: 0.95, vel: 1.08 },
];

// Fallback gorge waterfall anchors (Beebe Lake Dam / Triphammer Falls & Cascadilla Gorge)
const FALLBACK_WATERFALLS = [
  { x: 185, y: 20, z: -210 },
  { x: -120, y: 12, z: -245 },
  { x: 40, y: 15, z: 330 },
];

// Classic 5-partial bronze carillon spectrum (hum, prime, minor-third tierce, quint, nominal)
const CARILLON_PARTIALS = [
  { ratio: 0.5,    amp: 0.22, decay: 2.6 },
  { ratio: 1.0,    amp: 0.34, decay: 2.2 },
  { ratio: 1.1892, amp: 0.18, decay: 1.55 },
  { ratio: 1.5,    amp: 0.14, decay: 1.15 },
  { ratio: 2.0,    amp: 0.16, decay: 0.85 },
];

const MCGRAW_TOWER_X = -36.35;
const MCGRAW_TOWER_Z = 47.79;
const VALID_SEASONS = new Set(['spring', 'summer', 'autumn', 'winter']);
const CHIMES_TITLES = new Map([
  [CHIMES_ALMA_MATER, 'Alma Mater'],
  [CHIMES_EVENING_SONG, 'Evening Song'],
  [CHIMES_JENNIE_MCGRAW, 'Jennie McGraw Rag'],
]);
const CHECKPOINT_LADDER = [392, 440, 493.88, 587.33, 659.25, 783.99, 880];
const PB_ARPEGGIO = [1174.66, 1567.98, 1975.53, 2349.32, 3135.96];
const HAWK_SOARING_CENTERS = [
  [-60, -455],
  [10, -150],
  [-200, 60],
];
const BEEBE_LAKE_ANCHORS = [
  [505, -425],
  [640, -370],
  [790, -340],
];
const COLLEGETOWN_ANCHORS = [
  [-135, 635],
  [-92, 616],
  [-65, 535], // Collegetown bridge-approach anchor
];
const QUAD_ANCHORS = [
  [10, -135],    // Arts Quad
  [560, -75],    // Ag Quad
  [135, 355],    // Engineering Quad
  [-145, 50],    // Libe Slope open lawn
];
const GARDEN_ANCHORS = [
  [795, -370],   // Cornell Botanic Gardens
  [855, -320],   // Beebe Meadow
];
const CAMPUS_MURMUR_ANCHORS = [
  [-28, 124, 1.0],  // Ho Plaza
  [10, -115, 0.95], // Arts Quad
  [560, -75, 0.62], // Ag Quad (secondary)
  [135, 355, 0.58], // Engineering Quad (secondary)
  [-92, 616, 0.72], // Collegetown cafe / College Ave bustle
  [-65, 535, 0.55], // Collegetown bridge approach
];
const CANOPY_ANCHORS = [
  [10, -135],   // Arts Quad elms
  [560, -75],   // Ag Quad canopy
  [545, -345],  // Beebe Lake wooded trail
  [125, 360],   // Engineering Quad trees
  [-185, 55],   // Libe Slope pines
  [795, -370],  // Cornell Botanic Gardens
];
const PINE_GROVE_ANCHORS = [
  [-185, 55],   // Libe Slope pines
  [545, -345],  // Beebe Lake wooded south trail
  [640, -455],  // Beebe Lake wooded north trail
  [140, -340],  // Fall Creek gorge pine rim
  [-40, 290],   // Cascadilla gorge pine rim
  [855, -320],  // Botanic Gardens conifers
];
// Major campus bridges: [cx, cz, halfW, halfL]
const CAMPUS_BRIDGES = [
  [-25, -435, 10, 26],     // Fall Creek Suspension Bridge
  [195, -425, 12, 30],     // Thurston Ave Bridge
  [434, -432, 20, 10],     // Triphammer Footbridge
  [575, -410, 12, 24],     // Sackett Footbridge (Beebe Lake landmark)
  [830, -377, 12, 28],     // Sackett Footbridge (east Beebe channel)
  [-411, 524, 14, 38],     // Stone Arch / Stewart Ave Cascadilla Bridge
  [-135, 635, 12, 20],     // Cascadilla Gorge Bridge
  [-53.35, 541.8, 11, 26], // College Ave Bridge
];
// Bluestone walkway rectangles: [minX, maxX, minZ, maxZ]
const BLUESTONE_ZONES = [
  [-56, -8, 60, 215],     // Ho Plaza
  [-65, 55, 15, 70],      // McGraw / Uris / Olin Library terrace
  [-48, -14, -235, -30],  // Arts Quad Stone Row walkway
  [44, 72, -235, -30],    // Arts Quad Goldwin Smith / Klarman walkway
];
// Arts Quad diagonal bluestone paths: [x0, z0, x1, z1, halfWidth]
const BLUESTONE_SEGMENTS = [
  [-18, -42, 46, -185, 4.5],
  [46, -65, -18, -195, 4.5],
];
// Major campus road corridors: [x0, z0, x1, z1, halfWidth]
const ROAD_SEGMENTS = [
  [-50, 20, -50, 260, 7.5],     // Central Ave (north)
  [-50, 260, -110, 565, 7.5],   // Central Ave (south)
  [148, -315, 160, 315, 8.0],   // East Ave / Feeney Way
  [155, 46, 760, 46, 8.0],      // Tower Rd
  [160, 310, 440, 306, 8.0],    // Campus Rd (east-west)
  [396, 190, 435, 306, 8.0],    // Campus Rd / Garden Ave bend
  [185, -525, 465, -522, 8.0],  // Thurston Ave
  [195, -455, 248, -525, 7.5],  // Thurston Ave bridge approach
  [-135, 565, -82, 690, 8.0],   // College Ave
];

function pointNearSegment2D(px, pz, x0, z0, x1, z1, radius) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len2 = dx * dx + dz * dz;
  if (len2 < 1e-6) {
    const ex = px - x0;
    const ez = pz - z0;
    return ex * ex + ez * ez <= radius * radius;
  }
  let t = ((px - x0) * dx + (pz - z0) * dz) / len2;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const qx = px - (x0 + dx * t);
  const qz = pz - (z0 + dz * t);
  return qx * qx + qz * qz <= radius * radius;
}

const DAY_BIRD_LEVEL = 0.62; // steady daytime chorus relative to the dawn peak
const CRICKET_BED_MAX = 0.0055;
const BIRD_SEASON = { spring: 1.0, summer: 0.95, autumn: 0.8, winter: 0 };
const CRICKET_SEASON = { spring: 0.85, summer: 1.12, autumn: 1.0, winter: 0 };
// Seasonal water: gain multipliers and filter brightness (spring meltwater, warm summer flow, winter icy hush)
const WATER_SEASON = {
  spring: { gorge: 1.28, lake: 1.15, bright: 1.16 },
  summer: { gorge: 0.95, lake: 1.05, bright: 1.04 },
  autumn: { gorge: 1.0, lake: 1.0, bright: 1.0 },
  winter: { gorge: 0.62, lake: 0.25, bright: 0.62 },
};
const FOLIAGE_SEASON = { spring: 0.9, summer: 1.05, autumn: 1.15, winter: 0.18 };
const PINE_SEASON = { spring: 0.92, summer: 0.96, autumn: 1.0, winter: 1.05 };
const MURMUR_SEASON = { spring: 1.0, summer: 0.92, autumn: 1.0, winter: 0.55 };
const QUAD_BREEZE_SEASON = { spring: 1.0, summer: 0.94, autumn: 1.05, winter: 0.32 };

function smooth01(a, b, v) {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function resolveTimeHours(weather) {
  const h = weather?.timeHours;
  if (typeof h === 'number' && Number.isFinite(h)) return ((h % 24) + 24) % 24;
  if (weather?.timePreset === 'day') return 13;
  return weather?.timePreset === 'night' ? 22.5 : 18.5;
}

export class AudioEngine {
  constructor() {
    this.enabled = true;
    this.season = 'autumn'; // 'spring' | 'summer' | 'autumn' | 'winter'
    this._seasonExplicit = false;
    this.ctx = null;
    this.masterGain = null;
    this.masterCompressor = null;
    this.acousticLowShelf = null;
    this.acousticHighShelf = null;
    this.gorgeEchoDelay = null;
    this.gorgeEchoLp = null;
    this.gorgeEchoFeedback = null;
    this.gorgeEchoWet = null;
    this.jetGain = null;
    this.jetFilter = null;
    this.jetSubOsc = null;
    this.jetSubGain = null;
    this.rainGain = null;
    this.rainPatterGain = null;
    this.windGain = null;
    this.windFilter = null;
    this.windWhistleOsc = null;
    this.windWhistleGain = null;
    this.gorgeGain = null;
    this.gorgeFilter = null;
    this.passingBusSrc = null;
    this.passingBusFilter = null;
    this.passingBusGain = null;
    this._lastPassingBusTarget = 0;
    this.passingBusRumbleOsc = null;
    this.passingBusRumbleHarmOsc = null;
    this.passingBusRumbleFilter = null;
    this.passingBusRumbleGain = null;
    this._lastPassingBusRumbleTarget = 0;
    this._passingBusIdx = -1;
    this._passingBusDist = 0;
    this._busWasDwelling = new Uint8Array(4);
    this._lastBusAirBrakeTime = -Infinity;
    this._cyclistBellCooldowns = new Float64Array(16);
    this._lastCyclistBellTime = -Infinity;
    this._altAboveGround = 0;
    this.lakeGain = null;
    this.lakeFilter = null;
    this.townGain = null;
    this.townFilter = null;
    this.murmurGain = null;
    this.murmurFilter = null;
    this.leafRustleGain = null;
    this.leafRustleFilter = null;
    this._lastLeafRustleTarget = 0;
    this.pineWindGain = null;
    this.pineWindFilter = null;
    this._lastPineWindTarget = 0;
    this._lastQuadBreezeTarget = 0;
    this.cricketBedGain = null;
    this.cricketBedFilter = null;
    this._lastCricketBedTarget = 0;
    this.gorgeBandpass = null;
    this.lakeLowpass = null;
    this._timeHours = 18.5;
    this._dawnChorus = 0;
    this._surfCacheQX = NaN;
    this._surfCacheQZ = NaN;
    this._surfCacheSeason = '';
    this._surfCacheWeather = '';
    this._surfCacheResult = 'grass';
    this.chimeEchoIn = null;
    this.chimeEchoDelay = null;
    this.chimeEchoDelay2 = null;
    this.chimeEchoLp = null;
    this.chimeEchoFeedback = null;
    this.chimeEchoWet = null;
    this.chimeOcclusionLp = null;
    this.chimeMasterGain = null;
    this._chimesNowPlaying = null;
    this.vehOsc = null;
    this.vehFilter = null;
    this.vehGain = null;
    this.vehRollFilter = null;
    this.vehRollGain = null;
    this._activeChimeBus = null;
    this._activeChimeIsAuto = false;
    this._activeFanfareBus = null;
    this._lastFanfareTime = -Infinity;
    this._chimeCycleIdx = 0;
    this._lastChimePreset = null;
    this._rainLevel = 0;
    this._windInputLevel = 0;
    this._windAltNorm = 0;
    this._windVertNorm = 0;
    this._breezePhase = 0;
    this._lakeWavePhase = 0;
    this._lakeRipplePhase = 0;
    this._stepParity = 0;
    this._lastAirBrakeTime = -Infinity;
    this._lastWingFlutterTime = -Infinity;
    this._noiseBuf = null;
    this._lastChimeHour = -1;
    this._ambientCheckAccum = 0;
    this._gorgeCheckAccum = 0;
    this._zoneSmooth = { gorge: 0, lake: 0, collegetown: 0, quad: 0, garden: 0, murmur: 0, pine: 0, campus: 1 };
    this._seasonSmooth = {
      birdMult: BIRD_SEASON.autumn,
      cricketMult: CRICKET_SEASON.autumn,
      waterGorge: WATER_SEASON.autumn.gorge,
      waterLake: WATER_SEASON.autumn.lake,
      waterBright: WATER_SEASON.autumn.bright,
      foliageWeight: FOLIAGE_SEASON.autumn,
      pineWeight: PINE_SEASON.autumn,
      murmurMult: MURMUR_SEASON.autumn,
      quadBreezeMult: QUAD_BREEZE_SEASON.autumn,
      eveningCalm: 0,
    };
    this._zonePresenceDuck = 1;
    this._lifeTimer = 2.8 + Math.random() * 2.5;
    this._hawkTimer = 12 + Math.random() * 15;
    this._bellTollTimer = 45 + Math.random() * 45;
    this._windChimeTimer = 6 + Math.random() * 10;
    this._soundscapeState = {
      activeZone: 'campus',
      lastSurface: 'grass',
      weights: {
        gorge: 0,
        lake: 0,
        collegetown: 0,
        quad: 0,
        garden: 0,
        pine: 0,
        passingBus: 0,
        birdChorus: 0,
        crickets: 0,
      },
      enabled: this.enabled,
      season: this.season,
      acousticProfile: 'campus',
      gorgeEchoWet: 0,
      chimesActive: false,
      chimesGorgeDuck: 1,
    };

    this._bindGestureUnlock();
  }

  _bindGestureUnlock() {
    if (typeof window === 'undefined') return;
    const unlock = () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      this._ensure();
    };
    window.addEventListener('pointerdown', unlock, { passive: true, once: true });
    window.addEventListener('keydown', unlock, { passive: true, once: true });
  }

  _ensure() {
    if (!this.enabled) return false;
    if (!this.ctx) {
      if (typeof window === 'undefined') return false;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 1 : 0;
      if (typeof this.ctx.createDynamicsCompressor === 'function') {
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -6;
        comp.knee.value = 12;
        comp.ratio.value = 4;
        comp.attack.value = 0.005;
        comp.release.value = 0.15;
        this.masterCompressor = comp;
        comp.connect(this.ctx.destination);
      }
      this._setupAcousticCharacter(this.masterCompressor || this.ctx.destination);
      this._setupContinuous();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  // Master acoustic stage: low/high shelf EQ in series plus a parallel gorge slapback send, both into `output`
  _setupAcousticCharacter(output) {
    const c = this.ctx;
    this.acousticLowShelf = c.createBiquadFilter();
    this.acousticLowShelf.type = 'lowshelf';
    this.acousticLowShelf.frequency.value = 240;
    this.acousticLowShelf.gain.value = 0;
    this.acousticHighShelf = c.createBiquadFilter();
    this.acousticHighShelf.type = 'highshelf';
    this.acousticHighShelf.frequency.value = 3400;
    this.acousticHighShelf.gain.value = 0;
    this.masterGain.connect(this.acousticLowShelf).connect(this.acousticHighShelf).connect(output);

    this.gorgeEchoDelay = c.createDelay(0.5);
    this.gorgeEchoDelay.delayTime.value = 0.17;
    this.gorgeEchoLp = c.createBiquadFilter();
    this.gorgeEchoLp.type = 'lowpass';
    this.gorgeEchoLp.frequency.value = 1350;
    this.gorgeEchoFeedback = c.createGain();
    this.gorgeEchoFeedback.gain.value = 0.24;
    this.gorgeEchoWet = c.createGain();
    this.gorgeEchoWet.gain.value = 0;
    this.masterGain.connect(this.gorgeEchoDelay);
    this.gorgeEchoDelay.connect(this.gorgeEchoLp);
    this.gorgeEchoLp.connect(this.gorgeEchoFeedback).connect(this.gorgeEchoDelay);
    this.gorgeEchoLp.connect(this.gorgeEchoWet).connect(output);

    // Dedicated McGraw Chimes output bus routed around gorgeEchoDelay (preserves chimeEchoDelay/chimeEchoDelay2 valley tail without double-reverb)
    this.chimeOcclusionLp = c.createBiquadFilter();
    this.chimeOcclusionLp.type = 'lowpass';
    this.chimeOcclusionLp.frequency.value = 18000;
    this.chimeOcclusionLp.Q.value = 0.7;
    this.chimeMasterGain = c.createGain();
    this.chimeMasterGain.gain.value = this.enabled ? 1 : 0;
    this.chimeOcclusionLp.connect(this.chimeMasterGain).connect(output);
  }

  _setupContinuous() {
    // Shared 2-second white noise buffer for jetpack, rain, wind, and foley
    const bufSize = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;

    // 1. Jetpack thruster noise bus (modulated bandpass + sub-rumble oscillator)
    const jetSrc = this.ctx.createBufferSource();
    jetSrc.buffer = buf;
    jetSrc.loop = true;
    this.jetFilter = this.ctx.createBiquadFilter();
    this.jetFilter.type = 'bandpass';
    this.jetFilter.frequency.value = 220;
    this.jetFilter.Q.value = 1.15;
    this.jetGain = this.ctx.createGain();
    this.jetGain.gain.value = 0;
    jetSrc.connect(this.jetFilter).connect(this.jetGain).connect(this.masterGain);
    jetSrc.start();

    this.jetSubOsc = this.ctx.createOscillator();
    this.jetSubOsc.type = 'triangle';
    this.jetSubOsc.frequency.value = 58;
    const subFilter = this.ctx.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.frequency.value = 160;
    this.jetSubGain = this.ctx.createGain();
    this.jetSubGain.gain.value = 0;
    this.jetSubOsc.connect(subFilter).connect(this.jetSubGain).connect(this.masterGain);
    this.jetSubOsc.start();

    // 2. Rain ambiance bus (deep body lowpass + gusting high-frequency patter bandpass)
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = buf;
    rainSrc.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.value = 1100;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = this.enabled ? this._rainLevel * 0.062 : 0;
    rainSrc.connect(rainFilter).connect(this.rainGain).connect(this.masterGain);

    const rainPatterBp = this.ctx.createBiquadFilter();
    rainPatterBp.type = 'bandpass';
    rainPatterBp.frequency.value = 2400;
    rainPatterBp.Q.value = 0.9;
    this.rainPatterGain = this.ctx.createGain();
    this.rainPatterGain.gain.value = this.enabled ? Math.min(0.022, this._rainLevel * 0.018) : 0;
    rainSrc.connect(rainPatterBp).connect(this.rainPatterGain).connect(this.masterGain);
    rainSrc.start();

    // 3. High-speed / high-altitude wind-rush bus
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = buf;
    windSrc.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 320;
    this.windFilter.Q.value = 0.85;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    windSrc.connect(this.windFilter).connect(this.windGain).connect(this.masterGain);
    windSrc.start();

    // 3b. Subtle harmonic wind-whistle overtone for high speed / altitude flight
    this.windWhistleOsc = this.ctx.createOscillator();
    this.windWhistleOsc.type = 'sine';
    this.windWhistleOsc.frequency.value = 520;
    this.windWhistleGain = this.ctx.createGain();
    this.windWhistleGain.gain.value = 0;
    this.windWhistleOsc.connect(this.windWhistleGain).connect(this.masterGain);
    this.windWhistleOsc.start();

    // 4. Spatial Fall Creek / Cascadilla Gorge waterfall & brook ambient bus
    const gorgeSrc = this.ctx.createBufferSource();
    gorgeSrc.buffer = buf;
    gorgeSrc.loop = true;
    const gorgeLp = this.ctx.createBiquadFilter();
    gorgeLp.type = 'lowpass';
    gorgeLp.frequency.value = 950;
    this.gorgeFilter = gorgeLp;
    const gorgeBp = this.ctx.createBiquadFilter();
    gorgeBp.type = 'bandpass';
    gorgeBp.frequency.value = 420;
    gorgeBp.Q.value = 0.65;
    this.gorgeBandpass = gorgeBp;
    this.gorgeGain = this.ctx.createGain();
    this.gorgeGain.gain.value = 0;
    gorgeSrc.connect(gorgeLp).connect(gorgeBp).connect(this.gorgeGain).connect(this.masterGain);
    gorgeSrc.start();

    // 4b. Spatial Beebe Lake shoreline water-lapping ambient bus (shared noise buffer)
    const lakeSrc = this.ctx.createBufferSource();
    lakeSrc.buffer = buf;
    lakeSrc.loop = true;
    const lakeLp = this.ctx.createBiquadFilter();
    lakeLp.type = 'lowpass';
    lakeLp.frequency.value = 620;
    this.lakeLowpass = lakeLp;
    this.lakeFilter = this.ctx.createBiquadFilter();
    this.lakeFilter.type = 'bandpass';
    this.lakeFilter.frequency.value = 360;
    this.lakeFilter.Q.value = 1.05;
    this.lakeGain = this.ctx.createGain();
    this.lakeGain.gain.value = 0;
    lakeSrc.connect(lakeLp).connect(this.lakeFilter).connect(this.lakeGain).connect(this.masterGain);
    lakeSrc.start();

    // 4c. Spatial Collegetown café / College Ave street hum bus (shared noise buffer)
    const townSrc = this.ctx.createBufferSource();
    townSrc.buffer = buf;
    townSrc.loop = true;
    this.townFilter = this.ctx.createBiquadFilter();
    this.townFilter.type = 'bandpass';
    this.townFilter.frequency.value = 360;
    this.townFilter.Q.value = 0.7;
    this.townGain = this.ctx.createGain();
    this.townGain.gain.value = 0;
    townSrc.connect(this.townFilter).connect(this.townGain).connect(this.masterGain);
    townSrc.start();

    // 4d. Subtle daytime Ho Plaza / Arts Quad campus-life murmur bus (warm formant bandpass 450-900 Hz)
    const murmurSrc = this.ctx.createBufferSource();
    murmurSrc.buffer = buf;
    murmurSrc.loop = true;
    this.murmurFilter = this.ctx.createBiquadFilter();
    this.murmurFilter.type = 'bandpass';
    this.murmurFilter.frequency.value = 640;
    this.murmurFilter.Q.value = 1.4;
    this.murmurGain = this.ctx.createGain();
    this.murmurGain.gain.value = 0;
    murmurSrc.connect(this.murmurFilter).connect(this.murmurGain).connect(this.masterGain);
    murmurSrc.start();

    // 4e. Seasonal wind-in-leaves canopy rustle bus (2100-3400 Hz bandpass from shared _noiseBuf, 0 per-frame allocs)
    const leafSrc = this.ctx.createBufferSource();
    leafSrc.buffer = buf;
    leafSrc.loop = true;
    this.leafRustleFilter = this.ctx.createBiquadFilter();
    this.leafRustleFilter.type = 'bandpass';
    this.leafRustleFilter.frequency.value = 2650;
    this.leafRustleFilter.Q.value = 1.25;
    this.leafRustleGain = this.ctx.createGain();
    this.leafRustleGain.gain.value = 0;
    leafSrc.connect(this.leafRustleFilter).connect(this.leafRustleGain).connect(this.masterGain);
    leafSrc.start();

    // 4e-i. Year-round evergreen pine-wind spatial whisper (~1180 Hz bandpass from shared _noiseBuf, 0 per-frame allocs)
    const pineSrc = this.ctx.createBufferSource();
    pineSrc.buffer = buf;
    pineSrc.loop = true;
    this.pineWindFilter = this.ctx.createBiquadFilter();
    this.pineWindFilter.type = 'bandpass';
    this.pineWindFilter.frequency.value = 1180;
    this.pineWindFilter.Q.value = 1.15;
    this.pineWindGain = this.ctx.createGain();
    this.pineWindGain.gain.value = 0;
    pineSrc.connect(this.pineWindFilter).connect(this.pineWindGain).connect(this.masterGain);
    pineSrc.start();

    // 4e-ii. Night cricket-chorus shimmer: shared noise -> 4100 Hz bandpass -> cricketBedGain
    const cricketSrc = this.ctx.createBufferSource();
    cricketSrc.buffer = buf;
    cricketSrc.loop = true;
    this.cricketBedFilter = this.ctx.createBiquadFilter();
    this.cricketBedFilter.type = 'bandpass';
    this.cricketBedFilter.frequency.value = 4100;
    this.cricketBedFilter.Q.value = 3.2;
    this.cricketBedGain = this.ctx.createGain();
    this.cricketBedGain.gain.value = 0;
    cricketSrc.connect(this.cricketBedFilter).connect(this.cricketBedGain).connect(this.masterGain);
    cricketSrc.start();

    // 4e-iii. Spatial open-quad & Botanic Garden breeze swell (460-780 Hz bandpass from shared _noiseBuf)
    const quadBreezeSrc = this.ctx.createBufferSource();
    quadBreezeSrc.buffer = buf;
    quadBreezeSrc.loop = true;
    this.quadBreezeFilter = this.ctx.createBiquadFilter();
    this.quadBreezeFilter.type = 'bandpass';
    this.quadBreezeFilter.frequency.value = 580;
    this.quadBreezeFilter.Q.value = 0.7;
    this.quadBreezeGain = this.ctx.createGain();
    this.quadBreezeGain.gain.value = 0;
    quadBreezeSrc.connect(this.quadBreezeFilter).connect(this.quadBreezeGain).connect(this.masterGain);
    quadBreezeSrc.start();

    // 4f. Passing TCAT bus diesel hum: shared noise -> lowpass (90-210 Hz) -> makeup -> passingBusGain (<= 0.028)
    // The narrow lowpass removes most of the white-noise energy, so a fixed makeup gain keeps the hum audible.
    this.passingBusSrc = this.ctx.createBufferSource();
    this.passingBusSrc.buffer = buf;
    this.passingBusSrc.loop = true;
    this.passingBusFilter = this.ctx.createBiquadFilter();
    this.passingBusFilter.type = 'lowpass';
    this.passingBusFilter.frequency.value = 90;
    this.passingBusFilter.Q.value = 4;
    const passingBusMakeup = this.ctx.createGain();
    passingBusMakeup.gain.value = 5;
    this.passingBusGain = this.ctx.createGain();
    this.passingBusGain.gain.value = 0;
    this.passingBusSrc
      .connect(this.passingBusFilter)
      .connect(passingBusMakeup)
      .connect(this.passingBusGain)
      .connect(this.masterGain);
    this.passingBusSrc.start();

    // 4f-ii. Proximity TCAT bus low-frequency diesel engine rumble (fundamental + soft 2nd harmonic -> ~140 Hz lowpass -> <= 0.024)
    this.passingBusRumbleOsc = this.ctx.createOscillator();
    this.passingBusRumbleOsc.type = 'triangle';
    this.passingBusRumbleOsc.frequency.value = 46;
    this.passingBusRumbleHarmOsc = this.ctx.createOscillator();
    this.passingBusRumbleHarmOsc.type = 'sine';
    this.passingBusRumbleHarmOsc.frequency.value = 92;
    const rumbleHarmMix = this.ctx.createGain();
    rumbleHarmMix.gain.value = 0.42;
    this.passingBusRumbleFilter = this.ctx.createBiquadFilter();
    this.passingBusRumbleFilter.type = 'lowpass';
    this.passingBusRumbleFilter.frequency.value = 140;
    this.passingBusRumbleFilter.Q.value = 1.2;
    this.passingBusRumbleGain = this.ctx.createGain();
    this.passingBusRumbleGain.gain.value = 0;
    this.passingBusRumbleOsc.connect(this.passingBusRumbleFilter);
    this.passingBusRumbleHarmOsc.connect(rumbleHarmMix).connect(this.passingBusRumbleFilter);
    this.passingBusRumbleFilter.connect(this.passingBusRumbleGain).connect(this.masterGain);
    this.passingBusRumbleOsc.start();
    this.passingBusRumbleHarmOsc.start();

    // 5. Reusable McGraw Tower distance-reactive acoustic echo bus (0.26s + 0.41s valley tail)
    this.chimeEchoIn = this.ctx.createGain();
    this.chimeEchoIn.gain.value = 1.0;
    this.chimeEchoDelay = this.ctx.createDelay(1.0);
    this.chimeEchoDelay.delayTime.value = 0.26;
    this.chimeEchoDelay2 = this.ctx.createDelay(1.0);
    this.chimeEchoDelay2.delayTime.value = 0.41;
    const echoTap2Gain = this.ctx.createGain();
    echoTap2Gain.gain.value = 0.55;
    this.chimeEchoLp = this.ctx.createBiquadFilter();
    this.chimeEchoLp.type = 'lowpass';
    this.chimeEchoLp.frequency.value = 1800;
    this.chimeEchoFeedback = this.ctx.createGain();
    this.chimeEchoFeedback.gain.value = 0.28;
    this.chimeEchoWet = this.ctx.createGain();
    this.chimeEchoWet.gain.value = 0.28;
    this.chimeEchoIn.connect(this.chimeEchoDelay);
    this.chimeEchoIn.connect(this.chimeEchoDelay2);
    this.chimeEchoDelay.connect(this.chimeEchoLp);
    this.chimeEchoDelay2.connect(echoTap2Gain);
    echoTap2Gain.connect(this.chimeEchoLp);
    this.chimeEchoLp.connect(this.chimeEchoFeedback);
    this.chimeEchoFeedback.connect(this.chimeEchoDelay);
    this.chimeEchoLp.connect(this.chimeEchoWet);
    this.chimeEchoWet.connect(this.chimeOcclusionLp || this.masterGain);

    // 6. Subtle continuous vehicle motion foley bus (zero per-frame node allocations)
    this.vehOsc = this.ctx.createOscillator();
    this.vehOsc.type = 'triangle';
    this.vehOsc.frequency.value = 65;
    this.vehFilter = this.ctx.createBiquadFilter();
    this.vehFilter.type = 'lowpass';
    this.vehFilter.frequency.value = 220;
    this.vehGain = this.ctx.createGain();
    this.vehGain.gain.value = 0;
    this.vehOsc.connect(this.vehFilter).connect(this.vehGain).connect(this.masterGain);
    this.vehOsc.start();

    // 6b. Persistent filtered noise vehicle road-roll & cornering tire-scuff bus
    const vehRollSrc = this.ctx.createBufferSource();
    vehRollSrc.buffer = buf;
    vehRollSrc.loop = true;
    this.vehRollFilter = this.ctx.createBiquadFilter();
    this.vehRollFilter.type = 'bandpass';
    this.vehRollFilter.frequency.value = 420;
    this.vehRollFilter.Q.value = 0.95;
    this.vehRollGain = this.ctx.createGain();
    this.vehRollGain.gain.value = 0;
    vehRollSrc.connect(this.vehRollFilter).connect(this.vehRollGain).connect(this.masterGain);
    vehRollSrc.start();
  }

  _smoothParam(param, target, now, tau = 0.08) {
    if (!param || !Number.isFinite(target) || !Number.isFinite(now)) return;
    const safeTau = Number.isFinite(tau) && tau > 0.001 ? tau : 0.08;
    if (typeof param.setTargetAtTime === 'function') {
      param.setTargetAtTime(target, now, safeTau);
    } else {
      param.value = target;
    }
  }

  setSeason(season) {
    if (typeof season !== 'string') return this.season;
    const s = season.trim().toLowerCase();
    if (!VALID_SEASONS.has(s)) return this.season;
    this.season = s;
    this._seasonExplicit = true;
    if (this.ctx && this.windGain) {
      this._applyWindBus(this.ctx.currentTime);
    }
    return this.season;
  }

  _getEffectiveSeason() {
    const w = typeof window !== 'undefined' ? window.__CORNELL__?.weather : null;
    if (w?.weather === 'winter') return 'winter';
    if (this._seasonExplicit && VALID_SEASONS.has(this.season)) return this.season;
    if (w?.season && VALID_SEASONS.has(w.season)) return w.season;
    return this.season || 'autumn';
  }

  _nightness() {
    const h = this._timeHours;
    return h < 12 ? 1 - smooth01(4.5, 6.5, h) : smooth01(18.5, 21, h);
  }

  _stepSeasonSmooth(weather, dt) {
    const stepDt = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.5)) : 0;
    const alpha = stepDt > 0 ? 1 - Math.exp(-stepDt / 1.4) : 0;
    if (alpha <= 0) return;
    const season = this._getEffectiveSeason();
    const water = WATER_SEASON[season] || WATER_SEASON.autumn;
    const h = resolveTimeHours(weather);
    const rawEvening = smooth01(17.0, 20.8, h);
    const ss = this._seasonSmooth;
    ss.birdMult += ((BIRD_SEASON[season] ?? 0) - ss.birdMult) * alpha;
    ss.cricketMult += ((CRICKET_SEASON[season] ?? 0) - ss.cricketMult) * alpha;
    ss.waterGorge += (water.gorge - ss.waterGorge) * alpha;
    ss.waterLake += (water.lake - ss.waterLake) * alpha;
    ss.waterBright += (water.bright - ss.waterBright) * alpha;
    ss.foliageWeight += ((FOLIAGE_SEASON[season] ?? 1.0) - ss.foliageWeight) * alpha;
    ss.pineWeight += ((PINE_SEASON[season] ?? 1.0) - ss.pineWeight) * alpha;
    ss.murmurMult += ((MURMUR_SEASON[season] ?? 1.0) - ss.murmurMult) * alpha;
    ss.quadBreezeMult += ((QUAD_BREEZE_SEASON[season] ?? 1.0) - ss.quadBreezeMult) * alpha;
    ss.eveningCalm += (rawEvening - ss.eveningCalm) * alpha;
  }

  // Crossfades dawn chorus -> daytime birds -> golden-hour overlap -> evening crickets from the continuous clock
  _updateLifeWeights(weather) {
    const h = resolveTimeHours(weather);
    this._timeHours = h;
    const dry = weather?.weather === 'rain' ? 0 : Math.max(0, 1 - this._rainLevel / 0.05);
    const dawn = smooth01(4.4, 5.4, h) * (1 - smooth01(7.25, 8.25, h));
    const daylight = smooth01(4.4, 5.4, h) * (1 - smooth01(17.0, 20.2, h));
    const night = h < 12 ? 1 - smooth01(4.5, 6.0, h) : smooth01(17.4, 20.8, h);
    const birdMult = this._seasonSmooth.birdMult * dry;
    this._dawnChorus = dawn * birdMult;
    this._soundscapeState.weights.birdChorus = daylight * (DAY_BIRD_LEVEL + (1 - DAY_BIRD_LEVEL) * dawn) * birdMult;
    this._soundscapeState.weights.crickets = night * this._seasonSmooth.cricketMult * dry;
  }

  _applyWindBus(now) {
    if (!this.ctx || !this.windGain) return;
    if (!this.enabled) {
      this._smoothParam(this.windGain.gain, 0, now, 0.08);
      if (this.windWhistleGain) this._smoothParam(this.windWhistleGain.gain, 0, now, 0.08);
      return;
    }
    const lvl = this._windInputLevel;
    const alt = this._windAltNorm;
    const vert = this._windVertNorm;
    const breezeAllowed = this._rainLevel <= 0.15;
    const breezeWave = Math.sin(this._breezePhase);
    const season = this._getEffectiveSeason();
    let breezeGain = 0;
    let breezeFreq = 265 + Math.sin(this._breezePhase * 0.7) * 45;
    if (breezeAllowed) {
      if (season === 'winter') {
        breezeGain = 0.0075 + breezeWave * 0.0025;
        breezeFreq = 490 + Math.sin(this._breezePhase * 0.7) * 70; // 420-560 Hz hushed winter wind
      } else if (season === 'autumn') {
        breezeGain = 0.012 + breezeWave * 0.0045;
        breezeFreq = 355 + Math.sin(this._breezePhase * 0.7) * 75; // 280-430 Hz crisp leaf-rustling breeze
      } else if (season === 'summer') {
        breezeGain = 0.0105 + breezeWave * 0.0038;
        breezeFreq = 290 + Math.sin(this._breezePhase * 0.7) * 50; // 240-340 Hz warm summer foliage breeze
      } else {
        breezeGain = 0.011 + breezeWave * 0.004;
      }
      // Daily thermal curve: calm around dawn, fullest mid-afternoon, thinner but crisper at night
      const h = this._timeHours;
      const dawnCalm = Math.exp(-Math.pow((h - 6) / 1.8, 2));
      breezeGain *= (1 + 0.22 * Math.cos(((h - 14.5) / 12) * Math.PI) - 0.16 * dawnCalm) * this._zonePresenceDuck;
      breezeFreq += 55 * this._nightness();
    }

    const motionDrive = Math.max(lvl, alt * 0.55, vert * 0.65);
    const blendT = Math.max(0, Math.min(1, (motionDrive - 0.05) / 0.35));
    const rushBlend = blendT * blendT * (3 - 2 * blendT);

    const gustWave = Math.sin(this._breezePhase * 1.45) * 0.6 + Math.sin(this._breezePhase * 2.35 + 1.1) * 0.4;
    const altGust = gustWave * alt;

    const rawMotionGain = (lvl * 0.068 + alt * 0.012 + vert * 0.014) * (1 + altGust * 0.14);
    const motionGain = Math.max(0, Math.min(0.085, rawMotionGain));
    const targetGain = Math.max(
      0,
      Math.min(0.085, breezeGain * (1 - rushBlend) + Math.max(breezeGain, motionGain) * rushBlend)
    );
    this._smoothParam(this.windGain.gain, targetGain, now, 0.14);

    if (this.windFilter) {
      const rushFreq = Math.max(260, Math.min(1080, 280 + lvl * 540 + alt * 175 + vert * 125 + altGust * 80));
      const targetFreq = Math.max(260, Math.min(1080, breezeFreq + (rushFreq - breezeFreq) * rushBlend));
      const breezeQ = season === 'winter' ? 1.05 : 0.85;
      const rushQ = Math.max(0.75, Math.min(1.45, 0.90 + alt * 0.48 - vert * 0.24 + altGust * 0.08));
      const targetQ = Math.max(0.75, Math.min(1.45, breezeQ + (rushQ - breezeQ) * rushBlend));
      this._smoothParam(this.windFilter.frequency, targetFreq, now, 0.16);
      this._smoothParam(this.windFilter.Q, targetQ, now, 0.18);
    }

    if (this.windWhistleOsc && this.windWhistleGain) {
      const highAirDrive = Math.max(0, Math.min(1, (lvl * 0.65 + alt * 0.75 + vert * 0.45 - 0.32) / 0.68));
      const whistleGain = highAirDrive * highAirDrive * 0.011 * (1 + altGust * 0.18);
      const whistleFreq = Math.max(440, Math.min(820, 460 + lvl * 175 + alt * 115 + altGust * 38));
      this._smoothParam(this.windWhistleGain.gain, Math.max(0, Math.min(0.012, whistleGain)), now, 0.18);
      this._smoothParam(this.windWhistleOsc.frequency, whistleFreq, now, 0.16);
    }
  }

  setEnabled(enabled) {
    return Boolean(enabled) === this.enabled ? this.enabled : this.toggle();
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled && !this.ctx) {
      this._ensure();
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      const mg = this.masterGain.gain;
      if (typeof mg.cancelScheduledValues === 'function') mg.cancelScheduledValues(now);
      if (typeof mg.setValueAtTime === 'function') mg.setValueAtTime(mg.value, now);
      if (typeof mg.linearRampToValueAtTime === 'function') {
        mg.linearRampToValueAtTime(this.enabled ? 1 : 0, now + 0.08);
      } else {
        this._smoothParam(mg, this.enabled ? 1 : 0, now, 0.04);
      }
      if (this.chimeMasterGain) {
        const cmg = this.chimeMasterGain.gain;
        if (typeof cmg.cancelScheduledValues === 'function') cmg.cancelScheduledValues(now);
        if (typeof cmg.setValueAtTime === 'function') cmg.setValueAtTime(cmg.value, now);
        if (typeof cmg.linearRampToValueAtTime === 'function') {
          cmg.linearRampToValueAtTime(this.enabled ? 1 : 0, now + 0.08);
        } else {
          this._smoothParam(cmg, this.enabled ? 1 : 0, now, 0.04);
        }
      }
      if (!this.enabled) {
        if (this.vehGain) this._smoothParam(this.vehGain.gain, 0, now, 0.04);
        if (this.vehRollGain) this._smoothParam(this.vehRollGain.gain, 0, now, 0.04);
        if (this.jetGain) this._smoothParam(this.jetGain.gain, 0, now, 0.04);
        if (this.jetSubGain) this._smoothParam(this.jetSubGain.gain, 0, now, 0.04);
        if (this.windGain) this._smoothParam(this.windGain.gain, 0, now, 0.04);
        if (this.windWhistleGain) this._smoothParam(this.windWhistleGain.gain, 0, now, 0.04);
        if (this.gorgeGain) this._smoothParam(this.gorgeGain.gain, 0, now, 0.04);
        if (this.passingBusGain) this._smoothParam(this.passingBusGain.gain, 0, now, 0.04);
        this._lastPassingBusTarget = 0;
        if (this.passingBusRumbleGain) this._smoothParam(this.passingBusRumbleGain.gain, 0, now, 0.04);
        this._lastPassingBusRumbleTarget = 0;
        this._soundscapeState.weights.passingBus = 0;
        if (this.gorgeEchoWet) this._smoothParam(this.gorgeEchoWet.gain, 0, now, 0.04);
        this._soundscapeState.gorgeEchoWet = 0;
        if (this.lakeGain) this._smoothParam(this.lakeGain.gain, 0, now, 0.04);
        if (this.townGain) this._smoothParam(this.townGain.gain, 0, now, 0.04);
        if (this.murmurGain) this._smoothParam(this.murmurGain.gain, 0, now, 0.04);
        if (this.leafRustleGain) this._smoothParam(this.leafRustleGain.gain, 0, now, 0.04);
        if (this.pineWindGain) this._smoothParam(this.pineWindGain.gain, 0, now, 0.04);
        if (this.quadBreezeGain) this._smoothParam(this.quadBreezeGain.gain, 0, now, 0.04);
        if (this.cricketBedGain) this._smoothParam(this.cricketBedGain.gain, 0, now, 0.04);
        if (this.rainGain) this._smoothParam(this.rainGain.gain, 0, now, 0.04);
        if (this.rainPatterGain) this._smoothParam(this.rainPatterGain.gain, 0, now, 0.04);
      } else {
        if (this.rainGain) {
          this._smoothParam(this.rainGain.gain, this._rainLevel * 0.062, now, 0.18);
        }
        if (this.rainPatterGain) {
          this._smoothParam(this.rainPatterGain.gain, Math.min(0.022, this._rainLevel * 0.018), now, 0.18);
        }
        if (this.lakeGain) {
          const lw = this._soundscapeState.weights.lake;
          this._smoothParam(this.lakeGain.gain, Math.min(0.044, 0.043 * lw), now, 0.18);
        }
        if (this.townGain) {
          const tw = Math.sin(Math.max(0, Math.min(1, this._soundscapeState.weights.collegetown)) * Math.PI * 0.5);
          this._smoothParam(this.townGain.gain, Math.min(0.026, 0.026 * tw), now, 0.18);
        }
        if (this.leafRustleGain) {
          this._smoothParam(this.leafRustleGain.gain, this._lastLeafRustleTarget, now, 0.18);
        }
        if (this.pineWindGain) {
          this._smoothParam(this.pineWindGain.gain, this._lastPineWindTarget, now, 0.18);
        }
        if (this.quadBreezeGain) {
          this._smoothParam(this.quadBreezeGain.gain, this._lastQuadBreezeTarget, now, 0.18);
        }
        if (this.cricketBedGain) {
          this._smoothParam(this.cricketBedGain.gain, this._lastCricketBedTarget, now, 0.18);
        }
        this._gorgeCheckAccum = 0.12;
        this._applyWindBus(now);
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      }
    }
    this._soundscapeState.enabled = this.enabled;
    return this.enabled;
  }

  getSoundscapeState() {
    this._soundscapeState.enabled = this.enabled;
    this._soundscapeState.season = this._getEffectiveSeason();
    const active = Boolean(this.getActiveChimesInfo());
    this._soundscapeState.chimesActive = active;
    if (!active) this._soundscapeState.chimesGorgeDuck = 1;
    return this._soundscapeState;
  }

  setJetpackThrust(level, boost = false, hovering = false) {
    if (!this.ctx || !this.jetGain) return;
    const lvl = Math.max(0, Math.min(1, level || 0));
    const now = this.ctx.currentTime;
    const isSteadyHover = !!(hovering && !boost && lvl > 0.02);
    const vert = this._windVertNorm;

    const target = this.enabled
      ? (isSteadyHover
        ? Math.min(0.082, lvl * 0.085)
        : Math.min(0.165, lvl * (boost ? 0.155 : 0.125)))
      : 0;
    this._smoothParam(this.jetGain.gain, target, now, isSteadyHover ? 0.11 : 0.07);

    if (this.jetFilter) {
      const freq = isSteadyHover
        ? (185 + lvl * 55)
        : (215 + lvl * 385 + (boost ? 220 : 0) + vert * 55);
      const qVal = isSteadyHover
        ? 1.32
        : (boost ? 1.02 : (lvl < 0.25 ? 0.92 : 1.15));
      this._smoothParam(this.jetFilter.frequency, freq, now, isSteadyHover ? 0.12 : 0.08);
      this._smoothParam(this.jetFilter.Q, qVal, now, 0.12);
    }
    if (this.jetSubOsc && this.jetSubGain) {
      const subFreq = isSteadyHover
        ? (55 + lvl * 13)
        : (58 + lvl * 28 + (boost ? 19 : 0) + vert * 6);
      const subTarget = this.enabled && lvl > 0.02
        ? (isSteadyHover
          ? Math.min(0.048, lvl * 0.048)
          : Math.min(0.060, lvl * (boost ? 0.060 : 0.045)))
        : 0;
      this._smoothParam(this.jetSubOsc.frequency, subFreq, now, 0.09);
      this._smoothParam(this.jetSubGain.gain, subTarget, now, 0.08);
    }
  }

  setRainLevel(level) {
    const lvl = Math.max(0, Math.min(1, level || 0));
    this._rainLevel = lvl;
    if (!this.ctx || !this.rainGain) return;
    const now = this.ctx.currentTime;
    const target = this.enabled ? lvl * 0.062 : 0;
    this._smoothParam(this.rainGain.gain, target, now, 0.25);
    if (this.rainPatterGain) {
      const patterTarget = this.enabled ? Math.min(0.022, lvl * 0.018) : 0;
      this._smoothParam(this.rainPatterGain.gain, patterTarget, now, 0.25);
    }
    this._applyWindBus(now);
  }

  playThunder(intensity = 0.7) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.enabled || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const intens = Math.max(0.25, Math.min(1.0, Number.isFinite(intensity) ? intensity : 0.7));
    const totalDecay = 2.2 + intens * 1.3; // 2.2-3.5s rolling decay

    // Dedicated thunder bus strictly capped at <= 0.16 peak gain into masterGain
    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(Math.min(0.16, 0.16 * intens), now);
    bus.connect(this.masterGain);

    // 1. Initial lowpass-filtered noise crack (420 -> 95 Hz sweep)
    if (this._noiseBuf) {
      const crackSrc = this.ctx.createBufferSource();
      crackSrc.buffer = this._noiseBuf;
      crackSrc.loop = true;
      const crackLp = this.ctx.createBiquadFilter();
      crackLp.type = 'lowpass';
      crackLp.frequency.setValueAtTime(420, now);
      crackLp.frequency.exponentialRampToValueAtTime(95, now + Math.min(1.6, totalDecay * 0.55));
      const crackGain = this.ctx.createGain();
      crackGain.gain.setValueAtTime(0.0001, now);
      crackGain.gain.exponentialRampToValueAtTime(0.82, now + 0.06);
      crackGain.gain.exponentialRampToValueAtTime(0.0001, now + totalDecay);
      crackSrc.connect(crackLp).connect(crackGain).connect(bus);
      crackSrc.start(now, Math.random() * 1.2);
      crackSrc.stop(now + totalDecay + 0.05);

      // 3. Delayed muffled gorge echo (~0.45s later)
      const echoStart = now + 0.45;
      const echoDur = Math.max(1.6, totalDecay - 0.35);
      const echoSrc = this.ctx.createBufferSource();
      echoSrc.buffer = this._noiseBuf;
      echoSrc.loop = true;
      const echoLp = this.ctx.createBiquadFilter();
      echoLp.type = 'lowpass';
      echoLp.frequency.setValueAtTime(260, echoStart);
      echoLp.frequency.exponentialRampToValueAtTime(85, echoStart + echoDur * 0.75);
      const echoGain = this.ctx.createGain();
      echoGain.gain.setValueAtTime(0.0001, echoStart);
      echoGain.gain.exponentialRampToValueAtTime(0.45, echoStart + 0.14);
      echoGain.gain.exponentialRampToValueAtTime(0.0001, echoStart + echoDur);
      echoSrc.connect(echoLp).connect(echoGain).connect(bus);
      echoSrc.start(echoStart, Math.random() * 1.2);
      echoSrc.stop(echoStart + echoDur + 0.05);
    }

    // 2. 46-66 Hz sub-rumble oscillator swell
    const subOsc = this.ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(58 + Math.random() * 8, now);
    subOsc.frequency.exponentialRampToValueAtTime(46, now + totalDecay * 0.85);
    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.exponentialRampToValueAtTime(0.48, now + 0.16);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + totalDecay);
    subOsc.connect(subGain).connect(bus);
    subOsc.start(now);
    subOsc.stop(now + totalDecay + 0.05);
  }

  setVehicleMotion(mode, speedNorm, boost = false, driftNorm = 0) {
    if (!this.ctx || !this.vehGain || !this.vehOsc || !this.vehFilter) return;
    const now = this.ctx.currentTime;
    const s = Math.max(0, Math.min(1, speedNorm || 0));
    const drift = Math.max(0, Math.min(1, driftNorm || 0));
    if (!this.enabled || mode === 'walk' || mode === 'jetpack' || s < 0.02) {
      this._smoothParam(this.vehGain.gain, 0, now, 0.08);
      if (this.vehRollGain) this._smoothParam(this.vehRollGain.gain, 0, now, 0.08);
      return;
    }

    let freq = 65;
    let cutoff = 220;
    let gain = 0;
    let rollBaseGain = 0;
    let rollBaseFreq = 420;

    if (mode === 'bike') {
      freq = 140 + s * 135;
      cutoff = 320 + s * 280;
      gain = 0.014 * s;
      rollBaseGain = 0.0045 * s;
      rollBaseFreq = 580 + s * 320;
    } else if (mode === 'car') {
      freq = 62 + s * 88 + (boost ? 22 : 0);
      cutoff = 210 + s * 260 + (boost ? 80 : 0);
      gain = (0.026 + (boost ? 0.008 : 0)) * (0.25 + 0.75 * s);
      rollBaseGain = 0.011 * s;
      rollBaseFreq = 340 + s * 260;
    } else if (mode === 'tcat') {
      freq = 46 + s * 42 + (boost ? 10 : 0);
      cutoff = 150 + s * 140;
      gain = 0.030 * (0.3 + 0.7 * s);
      rollBaseGain = 0.013 * s;
      rollBaseFreq = 260 + s * 180;
    } else if (mode === 'dragon') {
      freq = 92 + s * 155 + (boost ? 45 : 0);
      cutoff = 320 + s * 420 + (boost ? 140 : 0);
      gain = (0.028 + (boost ? 0.010 : 0)) * (0.25 + 0.75 * s);
      rollBaseGain = 0.009 * s;
      rollBaseFreq = 460 + s * 340;
    }

    this._smoothParam(this.vehOsc.frequency, freq, now, 0.08);
    this._smoothParam(this.vehFilter.frequency, cutoff, now, 0.09);
    this._smoothParam(this.vehGain.gain, gain, now, 0.08);

    if (this.vehRollGain && this.vehRollFilter) {
      const scuff = drift > 0.08 ? Math.min(1, (drift - 0.08) / 0.72) : 0;
      const rollFreq = rollBaseFreq + scuff * (mode === 'bike' ? 420 : 880);
      const rollQ = 0.95 + scuff * 1.45;
      const rollGain = Math.min(0.032, rollBaseGain + scuff * s * (mode === 'bike' ? 0.008 : 0.021));
      this._smoothParam(this.vehRollFilter.frequency, rollFreq, now, 0.07);
      this._smoothParam(this.vehRollFilter.Q, rollQ, now, 0.08);
      this._smoothParam(this.vehRollGain.gain, rollGain, now, 0.07);
    }
  }

  setWindLevel(level, altitudeNorm = 0, verticalSpeedNorm = 0) {
    this._windInputLevel = Math.max(0, Math.min(1, level || 0));
    this._windAltNorm = Math.max(0, Math.min(1, altitudeNorm || 0));
    this._windVertNorm = Math.max(0, Math.min(1, verticalSpeedNorm || 0));
    if (!this.ctx || !this.windGain) return;
    this._applyWindBus(this.ctx.currentTime);
  }

  _selectChimesScore() {
    const preset = (typeof window !== 'undefined' && window.__CORNELL__?.weather?.timePreset) || 'sunset';
    const isEvening = preset === 'sunset' || preset === 'night';
    const bucket = isEvening ? 'evening' : 'day';
    if (this._lastChimePreset !== bucket) {
      this._lastChimePreset = bucket;
      this._chimeCycleIdx = 0;
    }
    const playlist = isEvening
      ? [CHIMES_EVENING_SONG, CHIMES_ALMA_MATER, CHIMES_JENNIE_MCGRAW]
      : [CHIMES_ALMA_MATER, CHIMES_JENNIE_MCGRAW, CHIMES_EVENING_SONG];
    const score = playlist[this._chimeCycleIdx % playlist.length];
    this._chimeCycleIdx = (this._chimeCycleIdx + 1) % playlist.length;
    return score;
  }

  _chimeDryGainForDist(dist, isAutoConcert = true) {
    const d = Number.isFinite(dist) ? Math.max(0, dist) : 0;
    const raw = 0.86 / (1 + Math.max(0, d - 55) / 165);
    return isAutoConcert ? Math.max(0.14, raw) : Math.max(0.55, raw);
  }

  _updateChimesAcousticDistance(playerPos, now) {
    if (!playerPos || !this.chimeEchoWet || !this.chimeEchoFeedback || !this.chimeEchoLp) return 0;
    const dx = (Number.isFinite(playerPos.x) ? playerPos.x : 0) - MCGRAW_TOWER_X;
    const dz = (Number.isFinite(playerPos.z) ? playerPos.z : 0) - MCGRAW_TOWER_Z;
    const dist = Math.hypot(dx, dz);
    const distNorm = Math.max(0, Math.min(1, dist / 360));
    const gorgeWeight = this._soundscapeState?.weights?.gorge || 0;
    const canyonDepth = gorgeWeight > 0.45 ? smooth01(0.45, 0.95, gorgeWeight) : 0;

    const wetTarget = 0.16 + distNorm * (0.48 - 0.16);
    const fbTarget = 0.20 + distNorm * (0.42 - 0.20);
    const lpTarget = (2600 - distNorm * (2600 - 980)) * (1 - 0.22 * canyonDepth);
    this._smoothParam(this.chimeEchoWet.gain, wetTarget, now, 0.25);
    this._smoothParam(this.chimeEchoFeedback.gain, fbTarget, now, 0.25);
    this._smoothParam(this.chimeEchoLp.frequency, lpTarget, now, 0.25);

    if (this.chimeOcclusionLp) {
      // Subtle canyon-wall lowpass attenuation on distant chimes when deep inside Fall Creek / Cascadilla Gorge
      const occAmt = canyonDepth * (0.45 + 0.55 * distNorm);
      const occFreq = 18000 * Math.pow(1950 / 18000, occAmt);
      this._smoothParam(this.chimeOcclusionLp.frequency, occFreq, now, 0.35);
    }

    if (this._activeChimeBus && this.getActiveChimesInfo()) {
      const dryTarget = this._chimeDryGainForDist(dist, this._activeChimeIsAuto);
      this._smoothParam(this._activeChimeBus.gain, dryTarget, now, 0.25);
    }
    return dist;
  }

  getActiveChimesInfo() {
    const info = this._chimesNowPlaying;
    if (!info) return null;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const elapsedSec = (nowMs - info.startedAt) / 1000;
    if (elapsedSec < 0 || elapsedSec > info.durationSec) return null;
    return {
      title: info.title,
      startedAt: info.startedAt,
      durationSec: info.durationSec,
      elapsedSec,
      remainingSec: Math.max(0, info.durationSec - elapsedSec),
      distanceM: info.distanceM,
    };
  }

  playChimes(notes, gainScale = 1, delaySec = 0, titleHint = null) {
    if (!this._ensure()) return;
    const now = this.ctx.currentTime;
    const scale = Math.max(0.02, Math.min(1.2, gainScale));
    const isAutoConcert = notes === undefined || notes === null;
    const score = isAutoConcert ? this._selectChimesScore() : notes;
    if (!score || !score.length) return;

    const playerPos = typeof window !== 'undefined' ? window.__CORNELL__?.player?.pos : null;
    const distM = playerPos ? this._updateChimesAcousticDistance(playerPos, now) : 0;

    // Route multi-phrase concerts through a trackable bus bypassing gorgeEchoDelay so retriggering crossfades cleanly over 0.12s
    const chimeDest = this.chimeOcclusionLp || this.masterGain;
    const isConcert = isAutoConcert || score.length > 4;
    let targetBus = chimeDest;
    if (isConcert) {
      this._fadeBus(this._activeChimeBus, now, 0.12);
      const concertBus = this.ctx.createGain();
      const dryGain = this._chimeDryGainForDist(distM, isAutoConcert);
      concertBus.gain.setValueAtTime(dryGain, now);
      concertBus.connect(chimeDest);
      if (this.chimeEchoIn) concertBus.connect(this.chimeEchoIn);
      this._activeChimeBus = concertBus;
      this._activeChimeIsAuto = isAutoConcert;
      targetBus = concertBus;
    }

    let cursor = now + Math.max(0, Number.isFinite(delaySec) ? delaySec : 0);
    for (let idx = 0; idx < score.length; idx++) {
      const entry = score[idx];
      const isObj = entry !== null && typeof entry === 'object';
      const freq = isObj ? entry.freq : entry;
      const dur = isObj ? (entry.dur ?? 0.42) : 0.42;
      const vel = isObj ? (entry.vel ?? 1.0) : 1.0;

      if (!freq || freq <= 0) {
        cursor += dur;
        continue;
      }

      const t0 = cursor;
      cursor += dur;

      const bellBus = this.ctx.createGain();
      bellBus.gain.value = 0.175 * scale * vel;
      bellBus.connect(targetBus);
      if (!isConcert && this.chimeEchoIn) {
        bellBus.connect(this.chimeEchoIn);
      }

      // 5 bronze carillon partials with staggered exponential decay
      for (let i = 0; i < CARILLON_PARTIALS.length; i++) {
        const p = CARILLON_PARTIALS[i];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = i === 0 ? 'sine' : (i === 4 ? 'triangle' : 'sine');
        osc.frequency.setValueAtTime(freq * p.ratio, t0);

        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(p.amp, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + p.decay);

        osc.connect(g).connect(bellBus);
        osc.start(t0);
        osc.stop(t0 + p.decay + 0.05);
      }

      // Brief metallic clapper strike transient
      if (this._noiseBuf) {
        const clapper = this.ctx.createBufferSource();
        clapper.buffer = this._noiseBuf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(Math.min(4200, freq * 3.5), t0);
        bp.Q.value = 2.6;
        const cg = this.ctx.createGain();
        cg.gain.setValueAtTime(0.0001, t0);
        cg.gain.exponentialRampToValueAtTime(0.15, t0 + 0.004);
        cg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.045);

        clapper.connect(bp).connect(cg).connect(bellBus);
        clapper.start(t0, Math.random() * 1.5, 0.06);
      }
    }

    const namedTitle = CHIMES_TITLES.get(score);
    const resolvedTitle = namedTitle || (typeof titleHint === 'string' && titleHint) || 'McGraw Tower Chimes';
    if (isConcert || namedTitle || (typeof titleHint === 'string' && titleHint)) {
      const totalDur = Math.max(1.5, (cursor - now) + 2.6);
      this._chimesNowPlaying = {
        title: resolvedTitle,
        startedAt: typeof performance !== 'undefined' ? performance.now() : Date.now(),
        durationSec: totalDur,
        distanceM: Math.round(distM),
      };
    }

    return resolvedTitle;
  }

  _fadeBus(bus, now, sec) {
    if (!bus) return;
    try {
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), now);
      bus.gain.linearRampToValueAtTime(0, now + sec);
    } catch (_) {}
    setTimeout(() => { try { bus.disconnect(); } catch (_) {} }, sec * 1000 + 50);
  }

  _playBrassNote(freq, t0, dur, vol, dest) {
    const c = this.ctx;
    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t0);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.8;
    lp.frequency.setValueAtTime(freq * 1.4, t0);
    lp.frequency.exponentialRampToValueAtTime(freq * 4.5, t0 + 0.06);
    lp.frequency.exponentialRampToValueAtTime(freq * 2.8, t0 + Math.max(0.08, Math.min(dur, 0.24)));
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.025);
    g.gain.linearRampToValueAtTime(vol * 0.75, t0 + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.09);
    osc.connect(lp).connect(g).connect(dest);
    osc.start(t0);
    osc.stop(t0 + dur + 0.12);
    if (dur > 0.4) {
      const vib = c.createOscillator();
      vib.frequency.value = 5.5;
      const vg = c.createGain();
      vg.gain.setValueAtTime(0, t0);
      vg.gain.setValueAtTime(0, t0 + 0.2);
      vg.gain.linearRampToValueAtTime(4, t0 + 0.35);
      vib.connect(vg).connect(osc.detune);
      vib.start(t0);
      vib.stop(t0 + dur + 0.12);
    }
  }

  playFanfare(tier = 'silver', isNewBest = false) {
    if (!this._ensure()) return 0;
    const c = this.ctx;
    const now = c.currentTime;
    this._fadeBus(this._activeFanfareBus, now, 0.08);
    const bus = c.createGain();
    bus.gain.setValueAtTime(0.5, now);
    bus.connect(this.masterGain);
    if (this.chimeEchoIn) {
      const send = c.createGain();
      send.gain.value = 0.24;
      bus.connect(send).connect(this.chimeEchoIn);
    }
    this._activeFanfareBus = bus;
    this._lastFanfareTime = now;

    let t = now;
    const isGold = tier === 'gold';
    const isBronze = tier === 'bronze';
    const seq = isGold
      ? [[N.D4, 0.09], [N.D4, 0.09], [N.D4, 0.09], [N.G4, 0.16], [N.B4, 0.16]]
      : [[N.D4, isBronze ? 0.13 : 0.12], [N.G4, isBronze ? 0.13 : 0.12], [N.B4, isBronze ? 0.13 : 0.12]];
    for (const [f, d] of seq) {
      this._playBrassNote(f, t, d, 0.11, bus);
      t += d;
    }
    const chord = isGold ? [N.G4, N.B4, N.D5, N.G5] : (isBronze ? [N.G4, N.B4] : [N.G4, N.B4, N.D5]);
    const hold = isGold ? 0.85 : (isBronze ? 0.45 : 0.6);
    const cv = isGold ? 0.085 : (isBronze ? 0.1 : 0.095);
    for (const f of chord) this._playBrassNote(f, t, hold, cv, bus);

    if (isGold) {
      const timp = c.createOscillator();
      timp.frequency.setValueAtTime(98, t);
      timp.frequency.exponentialRampToValueAtTime(73, t + 0.35);
      const tg = c.createGain();
      tg.gain.setValueAtTime(0.0001, t);
      tg.gain.exponentialRampToValueAtTime(0.11, t + 0.015);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      timp.connect(tg).connect(bus);
      timp.start(t);
      timp.stop(t + 0.38);
      if (this._noiseBuf) {
        const sh = c.createBufferSource();
        sh.buffer = this._noiseBuf;
        const hp = c.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 6000;
        const sg = c.createGain();
        sg.gain.setValueAtTime(0.0001, t);
        sg.gain.exponentialRampToValueAtTime(0.025, t + 0.03);
        sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
        sh.connect(hp).connect(sg).connect(bus);
        sh.start(t, Math.random() * 1.4, 0.42);
      }
    }
    if (isNewBest) {
      // Personal best: quick high-register G-major sparkle over the held chord
      for (let i = 0; i < PB_ARPEGGIO.length; i++) {
        this._playSparkle(PB_ARPEGGIO[i], t + 0.1 + i * 0.075, i === PB_ARPEGGIO.length - 1 ? 0.55 : 0.24, 0.075, bus);
      }
    }
    return (t - now) + hold;
  }

  playMissionStart(kind = 'challenge') {
    if (!this._ensure()) return 0;
    const c = this.ctx;
    const now = c.currentTime;
    this._fadeBus(this._activeFanfareBus, now, 0.06);
    const bus = c.createGain();
    bus.gain.setValueAtTime(0.55, now);
    bus.connect(this.masterGain);
    if (this.chimeEchoIn) {
      const send = c.createGain();
      send.gain.value = 0.2;
      bus.connect(send).connect(this.chimeEchoIn);
    }
    this._activeFanfareBus = bus;
    this._lastFanfareTime = now;

    if (kind === 'heist') {
      // Darker stealthy descending pickup with muted triangle tick
      const seq = [[N.B4, 0.08], [N.G4, 0.08], [N.D4, 0.14]];
      let t = now;
      for (const [f, d] of seq) {
        this._playBrassNote(f, t, d, 0.09, bus);
        const tick = c.createOscillator();
        tick.type = 'triangle';
        tick.frequency.setValueAtTime(f * 1.5, t);
        const tg = c.createGain();
        tg.gain.setValueAtTime(0.0001, t);
        tg.gain.exponentialRampToValueAtTime(0.032, t + 0.004);
        tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.038);
        tick.connect(tg).connect(bus);
        tick.start(t);
        tick.stop(t + 0.045);
        t += d;
      }
      return (t - now) + 0.1;
    }

    if (kind === 'louies') {
      // Bright diner-bell service ding pair
      const dings = [1567.98, 2093.0];
      for (let i = 0; i < dings.length; i++) {
        const f = dings[i];
        const t0 = now + i * 0.11;
        const decay = i === 0 ? 0.28 : 0.42;
        const osc = c.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t0);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.075, t0 + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
        osc.connect(g).connect(bus);
        osc.start(t0);
        osc.stop(t0 + decay + 0.03);

        const over = c.createOscillator();
        over.type = 'sine';
        over.frequency.setValueAtTime(f * 2.756, t0);
        const og = c.createGain();
        og.gain.setValueAtTime(0.0001, t0);
        og.gain.exponentialRampToValueAtTime(0.025, t0 + 0.003);
        og.gain.exponentialRampToValueAtTime(0.0001, t0 + decay * 0.45);
        over.connect(og).connect(bus);
        over.start(t0);
        over.stop(t0 + decay * 0.48 + 0.02);
      }
      this._playBellStrike(N.G5);
      return 0.55;
    }

    // Default 'challenge': crisp rising 3-note brass pickup + soft bell strike + high-passed noise whoosh
    const seq = [N.D4, N.G4, N.D5];
    let t = now;
    for (let i = 0; i < seq.length; i++) {
      this._playBrassNote(seq[i], t, 0.07, 0.105, bus);
      t += 0.07;
    }
    this._playBellStrike(N.G5);
    if (this._noiseBuf) {
      const src = c.createBufferSource();
      src.buffer = this._noiseBuf;
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1800, now);
      hp.frequency.exponentialRampToValueAtTime(4200, now + 0.18);
      const wg = c.createGain();
      wg.gain.setValueAtTime(0.0001, now);
      wg.gain.exponentialRampToValueAtTime(0.034, now + 0.045);
      wg.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      src.connect(hp).connect(wg).connect(bus);
      src.start(now, Math.random() * 1.4, 0.21);
    }
    return (t - now) + 0.14;
  }

  playMissionCancel() {
    if (!this._ensure()) return 0;
    const c = this.ctx;
    const now = c.currentTime;
    this._fadeBus(this._activeFanfareBus, now, 0.06);
    const bus = c.createGain();
    bus.gain.setValueAtTime(0.5, now);
    bus.connect(this.masterGain);
    this._activeFanfareBus = bus;
    this._lastFanfareTime = now;

    const notes = [N.D5, N.A4];
    for (let i = 0; i < notes.length; i++) {
      const t0 = now + i * 0.11;
      const decay = i === 0 ? 0.16 : 0.26;
      const osc = c.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], t0);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1600;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.048, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
      osc.connect(lp).connect(g).connect(bus);
      osc.start(t0);
      osc.stop(t0 + decay + 0.03);
    }
    return 0.37;
  }

  playRecordChime(isImprovement = true) {
    if (!this._ensure()) return;
    const c = this.ctx;
    const now = c.currentTime;
    const notes = isImprovement
      ? [1567.98, 2093.0, 2637.02] // crisp high-register G6-C7-E7 bronze bell shimmer
      : [1318.51, 1567.98];        // gentle E6-G6 first-record bell accent
    const baseVol = isImprovement ? 0.055 : 0.042;
    for (let i = 0; i < notes.length; i++) {
      const f = notes[i];
      const t0 = now + i * 0.068;
      const decay = i === notes.length - 1 ? 0.58 : 0.36;

      // Primary bell fundamental
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t0);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(baseVol, t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
      osc.connect(g).connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + decay + 0.03);

      // Bronze bell overtone partial (~2.756x)
      const over = c.createOscillator();
      over.type = 'sine';
      over.frequency.setValueAtTime(f * 2.756, t0);
      const og = c.createGain();
      og.gain.setValueAtTime(0.0001, t0);
      og.gain.exponentialRampToValueAtTime(baseVol * 0.28, t0 + 0.004);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + decay * 0.42);
      over.connect(og).connect(this.masterGain);
      over.start(t0);
      over.stop(t0 + decay * 0.45 + 0.02);
    }
  }

  _playSparkle(freq, t0, decay, vol, dest) {
    const osc = this.ctx.createOscillator();
    osc.frequency.setValueAtTime(freq, t0);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
    osc.connect(g).connect(dest);
    osc.start(t0);
    osc.stop(t0 + decay + 0.02);
  }

  // 12 ms bright strike above the engine/jetpack band, with a short ringing partial
  _playBellStrike(freq) {
    const c = this.ctx;
    const now = c.currentTime;
    if (this._noiseBuf) {
      const src = c.createBufferSource();
      src.buffer = this._noiseBuf;
      const hp = c.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3200;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.11, now + 0.0015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);
      src.connect(hp).connect(g).connect(this.masterGain);
      src.start(now, Math.random() * 1.5, 0.02);
    }
    this._playSparkle(Math.min(4200, freq * 4), now, 0.14, 0.05, this.masterGain);
  }

  playCheckpoint(step = 1, aheadOfPar = null, isFinalApproach = false, totalSteps = null) {
    if (!this._ensure()) return;
    const safeStep = Number.isFinite(step) ? Math.max(1, Math.floor(step)) : 1;
    const f = CHECKPOINT_LADDER[Math.max(0, Math.min(CHECKPOINT_LADDER.length - 1, safeStep - 1))];
    const progress = (Number.isFinite(totalSteps) && totalSteps > 1)
      ? Math.max(0, Math.min(1, safeStep / totalSteps))
      : Math.max(0, Math.min(1, (safeStep - 1) / Math.max(1, CHECKPOINT_LADDER.length - 1)));
    const brightness = 0.78 + 0.34 * progress;
    const now = this.ctx.currentTime;
    const echoDest = this.chimeEchoIn || this.masterGain;

    this._playBellStrike(f);

    if (aheadOfPar === true) {
      // Bright G-major triad + major-9th shimmer for ahead-of-par pace
      this.playChimes([
        { freq: f, dur: 0.10, vel: 0.94 },
        { freq: f * 1.25, dur: 0.10, vel: 0.92 },
        { freq: f * 1.5, dur: 0.22, vel: 1.00 },
      ], 0.86);
      const maj9Vol = Math.min(0.055, 0.042 * brightness);
      this._playSparkle(Math.min(4800, f * 2.25), now + 0.20, isFinalApproach ? 0.56 : 0.38, maj9Vol, echoDest);
      this._playSparkle(Math.min(4800, f * 3.0), now + 0.25, 0.28, Math.min(0.036, 0.026 * brightness), this.masterGain);
    } else if (aheadOfPar === false) {
      // Encouraging warm suspended-4th-to-5th resolution when behind par
      this.playChimes([
        { freq: f, dur: 0.11, vel: 0.84 },
        { freq: f * (4 / 3), dur: 0.11, vel: 0.82 },
        { freq: f * 1.5, dur: 0.24, vel: 0.90 },
      ], 0.80);
    } else {
      this.playChimes([
        { freq: f, dur: 0.13, vel: 0.88 },
        { freq: f * 1.5, dur: 0.24, vel: 0.92 },
      ], 0.84);
    }

    // Soft octave-fifth bronze overtone bloom scaled by progression toward the finish gate
    const bloomVol = Math.min(0.038, 0.024 * brightness);
    this._playSparkle(Math.min(4200, f * 2.0), now + 0.06, 0.42, bloomVol, echoDest);
    this._playSparkle(Math.min(4600, f * 3.0), now + 0.11, 0.34, bloomVol * 0.65, echoDest);

    if (isFinalApproach) {
      // Resonant low-fifth bass anchor + crisp high bell shimmer announcing the final gate
      const bassFreqs = [f * 0.5, f * 0.75];
      for (let b = 0; b < bassFreqs.length; b++) {
        const bf = bassFreqs[b];
        if (!Number.isFinite(bf) || bf <= 20) continue;
        const osc = this.ctx.createOscillator();
        osc.type = b === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(bf, now);
        const g = this.ctx.createGain();
        const peak = b === 0 ? 0.052 : 0.032;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(peak, now + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
        osc.connect(g).connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.72);
      }
      const shimmerAt = now + (aheadOfPar === true ? 0.30 : 0.24);
      this._playSparkle(Math.min(4800, f * 2.25), shimmerAt, 0.62, 0.048, echoDest);
      this._playSparkle(Math.min(5200, f * 4.0), shimmerAt + 0.05, 0.44, 0.032, this.masterGain);
    }
  }

  _connectPanned(node, pan) {
    if (typeof this.ctx.createStereoPanner !== 'function') {
      node.connect(this.masterGain);
      return;
    }
    const panner = this.ctx.createStereoPanner();
    panner.pan.value = pan;
    node.connect(panner).connect(this.masterGain);
  }

  _playDistantBellToll(distM = 0) {
    if (!this._ensure()) return;
    const c = this.ctx;
    const now = c.currentTime;
    const d = Number.isFinite(distM) ? Math.max(0, distM) : 0;
    const distNorm = Math.min(1, d / 600);
    const cutoff = 2400 * Math.pow(700 / 2400, distNorm);
    const dryGainVal = 0.05 + (0.012 - 0.05) * distNorm;
    const baseFreq = Math.random() < 0.5 ? N.G4 : N.D4;

    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff, now);
    lp.Q.value = 0.7;

    const bellBus = c.createGain();
    bellBus.gain.setValueAtTime(dryGainVal, now);
    lp.connect(bellBus);
    bellBus.connect(this.masterGain);
    if (this.chimeEchoIn) {
      const send = c.createGain();
      send.gain.value = 0.6;
      bellBus.connect(send).connect(this.chimeEchoIn);
    }

    for (let i = 0; i < CARILLON_PARTIALS.length; i++) {
      const p = CARILLON_PARTIALS[i];
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * p.ratio, now);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, p.amp), now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
      osc.connect(g).connect(lp);
      osc.start(now);
      osc.stop(now + p.decay + 0.05);
    }

    // Sympathetic hum partial for long bronze resonance tail
    const hum = c.createOscillator();
    hum.type = 'sine';
    hum.frequency.setValueAtTime(baseFreq * 0.5, now);
    const hg = c.createGain();
    hg.gain.setValueAtTime(0.0001, now);
    hg.gain.exponentialRampToValueAtTime(0.06, now + 0.04);
    hg.gain.exponentialRampToValueAtTime(0.0001, now + 4.5);
    hum.connect(hg).connect(lp);
    hum.start(now);
    hum.stop(now + 4.55);
  }

  _playWindChime(level = 1) {
    if (!this._ensure()) return;
    const c = this.ctx;
    const now = c.currentTime;
    const lvl = Math.max(0, Math.min(1.2, Number.isFinite(level) ? level : 1));
    if (lvl <= 0.01) return;

    const pentatonic = [1046.5, 1174.7, 1318.5, 1568.0, 1760.0];
    const pingCount = 3 + Math.floor(Math.random() * 3); // 3-5 pings
    const voice = c.createGain();
    voice.gain.setValueAtTime(1.0, now);
    this._connectPanned(voice, Math.random() * 1.2 - 0.6);

    let offset = 0;
    for (let i = 0; i < pingCount; i++) {
      const t0 = now + offset;
      const freq = pentatonic[Math.floor(Math.random() * pentatonic.length)];
      const decay = 0.6 + Math.random() * 0.8;
      const peak = Math.max(0.0002, (0.010 + Math.random() * 0.012) * lvl);
      const osc = c.createOscillator();
      osc.type = Math.random() < 0.6 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
      osc.connect(g).connect(voice);
      osc.start(t0);
      osc.stop(t0 + decay + 0.04);
      offset += 0.08 + Math.random() * 0.22;
    }
  }

  _playBirdChirp(season = 'autumn', quadWeight = 0, level = 1, dawn = 0) {
    if (!this.ctx || !this.masterGain || !this.enabled || season === 'winter') return;
    const now = this.ctx.currentTime;
    const isSpring = season === 'spring';
    const isAutumn = season === 'autumn';
    const qw = Math.max(0, Math.min(1, quadWeight || 0));
    const baseFreq = isSpring
      ? (1950 + Math.random() * 680) * (1 + 0.08 * dawn)
      : (2150 + Math.random() * 950) * (1 + 0.1 * dawn);
    const baseVol = (0.011 + Math.random() * 0.006) * (isSpring ? 1.12 : (isAutumn ? 0.72 : 1.0));
    const vol = Math.max(0.0002, Math.min(0.022, baseVol * (1 + qw * 0.28) * Math.max(0, Math.min(1.35, level))));
    const voice = this.ctx.createGain();
    if (isSpring) {
      const warmthLp = this.ctx.createBiquadFilter();
      warmthLp.type = 'lowpass';
      warmthLp.frequency.value = 4200;
      warmthLp.Q.value = 0.7;
      voice.connect(warmthLp);
      this._connectPanned(warmthLp, Math.random() * 1.4 - 0.7);
    } else {
      this._connectPanned(voice, Math.random() * 1.4 - 0.7);
    }
    let notes = isSpring ? (Math.random() < 0.72 ? 3 : 2) : 2;
    if (qw > 0.2) {
      notes = Math.min(4, Math.max(2, notes + (Math.random() < qw ? 1 : 0)));
    }

    if (dawn > 0.2) notes += 1 + (Math.random() < dawn ? 1 : 0) + (Math.random() < dawn * 0.5 ? 1 : 0);

    const springSteps = [1.0, 1.125, 1.25, 1.189];
    for (let n = 0; n < notes; n++) {
      const t0 = now + n * (isSpring ? (0.112 + Math.random() * 0.042) : (0.105 + Math.random() * 0.045));
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      if (isSpring) {
        const stepRatio = springSteps[n % springSteps.length];
        const fStart = Math.min(2850, baseFreq * stepRatio);
        const fMid = Math.min(2900, fStart * (n % 2 === 0 ? 1.14 : 0.94));
        const fEnd = Math.max(1900, Math.min(2900, fStart * (n % 2 === 0 ? 1.06 : 1.08)));
        osc.frequency.setValueAtTime(fStart, t0);
        osc.frequency.exponentialRampToValueAtTime(fMid, t0 + 0.042);
        osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + 0.088);

        const fundVol = Math.max(0.0002, vol * 0.84);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(fundVol, t0 + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.098);

        osc.connect(g).connect(voice);
        osc.start(t0);
        osc.stop(t0 + 0.108);

        // Soft warm second-partial harmonic for melodic spring birdsong
        const hOsc = this.ctx.createOscillator();
        const hg = this.ctx.createGain();
        hOsc.type = 'sine';
        hOsc.frequency.setValueAtTime(fStart * 2.0, t0);
        hOsc.frequency.exponentialRampToValueAtTime(fMid * 2.0, t0 + 0.042);
        hOsc.frequency.exponentialRampToValueAtTime(fEnd * 2.0, t0 + 0.088);
        hg.gain.setValueAtTime(0.0001, t0);
        hg.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * 0.16), t0 + 0.02);
        hg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.082);
        hOsc.connect(hg).connect(voice);
        hOsc.start(t0);
        hOsc.stop(t0 + 0.092);
      } else {
        const fStart = baseFreq * (n === 0 ? 1.0 : (n === 1 ? 1.18 : (n === 2 ? 1.28 : 1.12)));
        const fEnd = fStart * (n === 0 ? 1.24 : (n === 1 ? 0.92 : (n === 2 ? 1.14 : 1.22)));
        osc.frequency.setValueAtTime(fStart, t0);
        osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + 0.075);

        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(vol, t0 + 0.016);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);

        osc.connect(g).connect(voice);
        osc.start(t0);
        osc.stop(t0 + 0.1);
      }
    }
  }

  _playCricketTrill(level = 1) {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const freq = 3850 + Math.random() * 420;
    const vol = Math.max(0.0002, 0.0085 * Math.max(0, Math.min(1, level)));
    const voice = this.ctx.createGain();
    this._connectPanned(voice, Math.random() * 1.6 - 0.8);
    const pulses = 3;
    for (let p = 0; p < pulses; p++) {
      const t0 = now + p * 0.055;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.038);
      osc.connect(g).connect(voice);
      osc.start(t0);
      osc.stop(t0 + 0.045);
    }
  }

  _playHawkCry(gainScale = 1) {
    const c = this.ctx;
    if (!c || c.state !== 'running' || !this.enabled || !this.masterGain) return;
    const now = c.currentTime;
    const pk = 0.02 * Math.max(0.05, Math.min(1.5, gainScale));
    const sweep = (p) => {
      p.setValueAtTime(2300, now);
      p.exponentialRampToValueAtTime(2900, now + 0.12);
      p.setValueAtTime(2900, now + 1.3);
      p.exponentialRampToValueAtTime(1700, now + 2.2);
    };
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1500;
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(pk, now + 0.04);
    env.gain.exponentialRampToValueAtTime(pk * 0.55, now + 1.95);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
    hp.connect(env).connect(this.masterGain);
    if (this.chimeEchoIn) env.connect(this.chimeEchoIn);

    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    sweep(osc.frequency);
    osc.connect(hp);
    osc.start(now);
    osc.stop(now + 2.26);

    const lfo = c.createOscillator();
    lfo.frequency.value = 28;
    const rg = c.createGain();
    rg.gain.value = 40;
    lfo.connect(rg).connect(osc.frequency);
    lfo.start(now);
    lfo.stop(now + 2.26);

    if (this._noiseBuf) {
      const src = c.createBufferSource();
      src.buffer = this._noiseBuf;
      src.loop = true;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 6;
      sweep(bp.frequency);
      const ng = c.createGain();
      ng.gain.value = 0.35;
      src.connect(bp).connect(ng).connect(hp);
      src.start(now, Math.random() * 1.2);
      src.stop(now + 2.26);
    }
  }

  playWingFlutter() {
    const c = this.ctx;
    if (!c || c.state !== 'running' || !this.enabled || !this.masterGain || !this._noiseBuf) return;
    const now = c.currentTime;
    if (now - this._lastWingFlutterTime < 0.5) return;
    this._lastWingFlutterTime = now;
    for (let i = 0, off = 0; i < 8; i++) {
      const t0 = now + off;
      off += 0.068 + i * 0.008;
      const src = c.createBufferSource();
      src.buffer = this._noiseBuf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1450 - i * 65 + (Math.random() - 0.5) * 140, t0);
      bp.Q.value = 1;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.03 * (1 - i / 8)), t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.035);
      src.connect(bp).connect(g).connect(this.masterGain);
      src.start(t0, Math.random() * 1.4, 0.045);
    }
  }

  // Nearest live TCAT bus: diesel hum + low-frequency engine rumble, Doppler and stop-arrival air brake (zero allocations unless braking)
  _updatePassingBus(playerPos, dt, now, drivingBus) {
    const buses = globalThis.__CORNELL_BUSES__;
    if (!this.passingBusGain || !buses) return;
    const muted = drivingBus || this._altAboveGround > 35 || !this.enabled;
    let nearest = -1;
    let minDist = 58;
    for (let i = 0; i < buses.length; i++) {
      const b = buses[i];
      const d = Math.hypot(playerPos.x - b.x, playerPos.y - b.y, playerPos.z - b.z);
      if (d < minDist) {
        minDist = d;
        nearest = i;
      }
      if (b.dwelling && !this._busWasDwelling[i] && !muted && d < 36) {
        this._playBusAirBrake(1 - d / 36);
      }
      this._busWasDwelling[i] = b.dwelling ? 1 : 0;
    }

    let weight = 0;
    let rumbleTarget = 0;
    if (nearest >= 0 && !muted) {
      const nearestBus = buses[nearest];
      const isDwelling = Boolean(nearestBus.dwelling);
      const speedNorm = Math.min(1, Math.max(0, (nearestBus.speed || 0) / 8.5));
      const prox = 1 - minDist / 58;
      weight = prox * prox * (0.55 + 0.45 * speedNorm);
      this._smoothParam(this.passingBusFilter.frequency, 90 + 120 * (0.35 * prox + 0.65 * speedNorm), now, 0.18);
      // Doppler from closing speed, exaggerated 3x so it reads on filtered noise
      let rate = 1;
      if (nearest === this._passingBusIdx && dt > 0.001) {
        const recede = Math.max(-14, Math.min(14, (minDist - this._passingBusDist) / dt));
        rate = 343 / (343 + recede * 3);
      }
      this._smoothParam(this.passingBusSrc.playbackRate, rate, now, 0.2);

      // Low-frequency diesel oscillator pair: drops smoothly to a ~38 Hz idle thrum when dwelling at a stop
      if (this.passingBusRumbleOsc && this.passingBusRumbleHarmOsc && this.passingBusRumbleFilter) {
        const rumbleFreq = isDwelling
          ? 38
          : Math.max(34, Math.min(76, (42 + 20 * speedNorm) * rate));
        const rumbleCutoff = isDwelling
          ? (115 + 25 * prox)
          : (120 + 45 * (0.4 * prox + 0.6 * speedNorm));
        const rumbleWeight = isDwelling
          ? prox * prox * 0.62
          : prox * prox * (0.48 + 0.52 * speedNorm);
        this._smoothParam(this.passingBusRumbleOsc.frequency, rumbleFreq, now, 0.18);
        this._smoothParam(this.passingBusRumbleHarmOsc.frequency, rumbleFreq * 2, now, 0.18);
        this._smoothParam(this.passingBusRumbleFilter.frequency, rumbleCutoff, now, 0.18);
        rumbleTarget = Math.min(0.024, 0.024 * rumbleWeight);
      }

      this._passingBusIdx = nearest;
      this._passingBusDist = minDist;
    } else {
      this._passingBusIdx = -1;
    }
    const target = Math.min(0.028, 0.028 * weight);
    if (target > 0 || this._lastPassingBusTarget > 0) {
      this._smoothParam(this.passingBusGain.gain, target, now, 0.2);
    }
    this._lastPassingBusTarget = target;
    if (this.passingBusRumbleGain && (rumbleTarget > 0 || this._lastPassingBusRumbleTarget > 0)) {
      this._smoothParam(this.passingBusRumbleGain.gain, rumbleTarget, now, 0.22);
    }
    this._lastPassingBusRumbleTarget = rumbleTarget;
    this._soundscapeState.weights.passingBus = weight;
  }

  _playPassingCyclistBell(prox) {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const p = Math.max(0.15, Math.min(1, Number.isFinite(prox) ? prox : 0.5));
    const peak = Math.min(0.055, 0.016 + 0.036 * p);
    const hitOffsets = [0, 0.115];
    for (let h = 0; h < hitOffsets.length; h++) {
      const t0 = now + hitOffsets[h];
      const strikeGain = h === 0 ? peak : peak * 0.82;

      const osc1 = this.ctx.createOscillator();
      const g1 = this.ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(2150, t0);
      g1.gain.setValueAtTime(0.0001, t0);
      g1.gain.exponentialRampToValueAtTime(strikeGain, t0 + 0.004);
      g1.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.36);
      osc1.connect(g1).connect(this.masterGain);
      osc1.start(t0);
      osc1.stop(t0 + 0.38);

      const osc2 = this.ctx.createOscillator();
      const g2 = this.ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(4320, t0);
      g2.gain.setValueAtTime(0.0001, t0);
      g2.gain.exponentialRampToValueAtTime(strikeGain * 0.38, t0 + 0.003);
      g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      osc2.connect(g2).connect(this.masterGain);
      osc2.start(t0);
      osc2.stop(t0 + 0.24);
    }
  }

  // Nearest approaching campus cyclist within 16 m triggers a gentle, anti-spam metallic bicycle bell
  _updatePassingCyclists(playerPos, _dt, now, inBikeMode) {
    const cyclists = globalThis.__CORNELL_CYCLISTS__;
    if (!cyclists || !cyclists.length || inBikeMode || this._altAboveGround >= 12) return;
    if (now - this._lastCyclistBellTime < 10.0) return;

    let nearest = -1;
    let minDist = 16.0;
    for (let i = 0; i < cyclists.length; i++) {
      if (i < this._cyclistBellCooldowns.length && now < this._cyclistBellCooldowns[i]) continue;
      const c = cyclists[i];
      if (!c || c.speed <= 2.2) continue;
      const dx = playerPos.x - c.x;
      const dy = playerPos.y - c.y;
      const dz = playerPos.z - c.z;
      const d = Math.hypot(dx, dy, dz);
      if (d >= minDist || d < 0.25) continue;
      const horiz = Math.hypot(dx, dz) || 1;
      const closing = (c.vx * dx + c.vz * dz) / horiz;
      if (closing > 1.2) {
        minDist = d;
        nearest = i;
      }
    }
    if (nearest >= 0) {
      const prox = Math.max(0, Math.min(1, 1 - minDist / 16.0));
      this._playPassingCyclistBell(prox);
      this._lastCyclistBellTime = now;
      if (nearest < this._cyclistBellCooldowns.length) {
        this._cyclistBellCooldowns[nearest] = now + 22.0;
      }
    }
  }

  updateAmbient(playerPos, dt) {
    const cornell = typeof window !== 'undefined' ? window.__CORNELL__ : null;
    if (cornell && !cornell.audio) cornell.audio = this;
    this._stepSeasonSmooth(cornell?.weather, dt);
    this._updateLifeWeights(cornell?.weather);
    if (!this.ctx || this.ctx.state !== 'running' || !this.enabled || !playerPos) return;

    // 0. Gentle Cayuga breeze, Beebe Lake wave phase & rain-patter gust modulation (zero node allocations)
    this._breezePhase += dt * (2 * Math.PI * 0.14);
    if (this._breezePhase > Math.PI * 200) this._breezePhase -= Math.PI * 200;
    this._lakeWavePhase += dt * (2 * Math.PI * 0.22);
    if (this._lakeWavePhase > Math.PI * 200) this._lakeWavePhase -= Math.PI * 200;
    this._lakeRipplePhase += dt * (2 * Math.PI * 0.37);
    if (this._lakeRipplePhase > Math.PI * 200) this._lakeRipplePhase -= Math.PI * 200;
    const nowCtx = this.ctx.currentTime;
    this._applyWindBus(nowCtx);
    if (this.rainPatterGain && this._rainLevel > 0.01) {
      const gustMod = 0.5 + 0.5 * Math.sin(this._breezePhase * 1.35 + 0.8);
      const patterTarget = Math.min(0.022, this._rainLevel * (0.014 + 0.007 * gustMod));
      this._smoothParam(this.rainPatterGain.gain, patterTarget, nowCtx, 0.22);
    }

    const season = this._getEffectiveSeason();

    // 1. Spatial soundscape zone weights (Fall Creek/Cascadilla Gorge, Beebe Lake, Collegetown, Arts/Ag Quads, Botanic Gardens)
    this._gorgeCheckAccum += dt;
    if (this._gorgeCheckAccum >= 0.12) {
      const zoneDt = Math.min(1.0, Math.max(0.01, this._gorgeCheckAccum));
      this._gorgeCheckAccum = 0;
      const zoneAlpha = 1 - Math.exp(-zoneDt / 0.65);
      const equalPower = (w) => Math.sin(Math.max(0, Math.min(1, w)) * Math.PI * 0.5);
      const groundY = cornell?.terrain?.getHeight
        ? cornell.terrain.getHeight(playerPos.x, playerPos.z)
        : playerPos.y;
      const altAboveGround = Math.max(0, playerPos.y - (groundY + 4));
      this._altAboveGround = altAboveGround;
      const zoneAltAtten = 1 / (1 + altAboveGround / 45);
      const ss = this._seasonSmooth;
      const eveningAmt = ss.eveningCalm;
      const nightAmt = this._nightness();
      const waterBright = ss.waterBright * (1 + 0.1 * nightAmt); // still night air carries more detail

      if (this.cricketBedGain) {
        const swell = 0.82 + 0.18 * Math.sin(this._breezePhase * 1.9 + 0.7);
        const cricketTarget = Math.min(
          CRICKET_BED_MAX,
          CRICKET_BED_MAX * this._soundscapeState.weights.crickets * zoneAltAtten * swell
        );
        this._lastCricketBedTarget = cricketTarget;
        this._smoothParam(this.cricketBedGain.gain, cricketTarget, nowCtx, 0.4);
        this._smoothParam(this.cricketBedFilter.frequency, 4100 + 140 * Math.sin(this._breezePhase * 0.8), nowCtx, 0.4);
      }

      // Compute raw Hermite-smoothstep (smooth01) distance falloffs for all 5 spatial zones
      let gorgeMinDist = Infinity;
      let rawGorgeWeight = 0;
      {
        const wf = cornell?.terrain?.waterfalls;
        const list = (wf && wf.length) ? wf : FALLBACK_WATERFALLS;
        let nearestY = playerPos.y;
        for (let i = 0; i < list.length; i++) {
          const w = list[i];
          const d = Math.hypot(playerPos.x - w.x, playerPos.z - w.z);
          if (d < gorgeMinDist) {
            gorgeMinDist = d;
            nearestY = w.y ?? playerPos.y;
          }
        }
        if (gorgeMinDist < 220) {
          const horiz = 1 - smooth01(0, 220, gorgeMinDist);
          const altAbove = Math.max(0, playerPos.y - (nearestY + 4));
          const altAtten = 1 / (1 + altAbove / 45);
          rawGorgeWeight = Math.min(1, horiz * altAtten);
        }
      }

      let lakeMinDist = Infinity;
      for (let i = 0; i < BEEBE_LAKE_ANCHORS.length; i++) {
        const d = Math.hypot(playerPos.x - BEEBE_LAKE_ANCHORS[i][0], playerPos.z - BEEBE_LAKE_ANCHORS[i][1]);
        if (d < lakeMinDist) lakeMinDist = d;
      }
      const rawLakeWeight = lakeMinDist < 230
        ? Math.min(1, (1 - smooth01(0, 230, lakeMinDist)) * zoneAltAtten * ss.waterLake)
        : 0;

      // Collegetown café / College Ave street hum (radius 235m, smooth continuous night curve)
      let townMinDist = Infinity;
      for (let i = 0; i < COLLEGETOWN_ANCHORS.length; i++) {
        const d = Math.hypot(playerPos.x - COLLEGETOWN_ANCHORS[i][0], playerPos.z - COLLEGETOWN_ANCHORS[i][1]);
        if (d < townMinDist) townMinDist = d;
      }
      const townNightCurve = 1.0 - 0.55 * nightAmt;
      const rawTownWeight = townMinDist < 235
        ? (1 - smooth01(0, 235, townMinDist)) * zoneAltAtten * townNightCurve
        : 0;

      // Arts, Ag, Engineering Quads & Libe Slope open-lawn proximity (radius 155m)
      let quadMinDist = Infinity;
      for (let i = 0; i < QUAD_ANCHORS.length; i++) {
        const d = Math.hypot(playerPos.x - QUAD_ANCHORS[i][0], playerPos.z - QUAD_ANCHORS[i][1]);
        if (d < quadMinDist) quadMinDist = d;
      }
      const rawQuadWeight = quadMinDist < 155
        ? (1 - smooth01(0, 155, quadMinDist)) * zoneAltAtten
        : 0;

      // Cornell Botanic Gardens & Beebe Meadow proximity (radius 165m)
      let gardenMinDist = Infinity;
      for (let i = 0; i < GARDEN_ANCHORS.length; i++) {
        const d = Math.hypot(playerPos.x - GARDEN_ANCHORS[i][0], playerPos.z - GARDEN_ANCHORS[i][1]);
        if (d < gardenMinDist) gardenMinDist = d;
      }
      const rawGardenWeight = gardenMinDist < 165
        ? (1 - smooth01(0, 165, gardenMinDist)) * zoneAltAtten
        : 0;

      // Exponentially damp preallocated per-zone weights so seams and altitude changes never step audibly
      const zs = this._zoneSmooth;
      zs.gorge += (rawGorgeWeight - zs.gorge) * zoneAlpha;
      zs.lake += (rawLakeWeight - zs.lake) * zoneAlpha;
      zs.collegetown += (rawTownWeight - zs.collegetown) * zoneAlpha;
      zs.quad += (rawQuadWeight - zs.quad) * zoneAlpha;
      zs.garden += (rawGardenWeight - zs.garden) * zoneAlpha;

      // Equal-power overlap normalization so overlapping zones (Beebe Lake + Gorge + Botanic Gardens) stay energy-balanced
      const energySq = zs.gorge * zs.gorge
        + zs.lake * zs.lake
        + zs.collegetown * zs.collegetown
        + zs.quad * zs.quad
        + zs.garden * zs.garden;
      const energyScale = energySq > 1 ? 1 / Math.sqrt(energySq) : 1;
      const gorgeWeight = zs.gorge * energyScale;
      const effectiveLakeWeight = zs.lake * energyScale;
      const townWeight = zs.collegetown * energyScale;
      const quadWeight = zs.quad * energyScale;
      const gardenWeight = zs.garden * energyScale;
      zs.campus = Math.max(0, 1 - Math.min(1, Math.sqrt(energySq)));

      // Gently duck base campus wind bed by summed spatial zone presence
      const zonePresence = Math.min(
        1,
        Math.sqrt(
          gorgeWeight * gorgeWeight
          + effectiveLakeWeight * effectiveLakeWeight
          + townWeight * townWeight
          + quadWeight * quadWeight * 0.35
          + gardenWeight * gardenWeight * 0.45
        )
      );
      this._zonePresenceDuck = 1 - 0.34 * zonePresence;

      const activeChimesInfo = this.getActiveChimesInfo();
      const chimeDist = playerPos
        ? Math.hypot((Number.isFinite(playerPos.x) ? playerPos.x : 0) - MCGRAW_TOWER_X, (Number.isFinite(playerPos.z) ? playerPos.z : 0) - MCGRAW_TOWER_Z)
        : (activeChimesInfo?.distanceM ?? 0);
      const chimeAudibility = activeChimesInfo
        ? Math.max(0.15, Math.min(1, 1 / (1 + Math.max(0, chimeDist - 55) / 165)))
        : 0;
      const chimesGorgeDuck = 1 - 0.28 * chimeAudibility;
      const gorgeFilterTrim = 1 - 0.22 * chimeAudibility;

      if (this.gorgeGain) {
        const gorgeCurve = equalPower(gorgeWeight);
        const targetGorge = Math.min(0.086, 0.075 * gorgeCurve * ss.waterGorge * chimesGorgeDuck);
        this._smoothParam(this.gorgeGain.gain, targetGorge, nowCtx, 0.35);
        if (this.gorgeFilter) {
          // Air absorption: crisp 1150 Hz spray within 35 m, muffled 420 Hz rumble by 180 m, trimmed gently when chimes ring
          const far = smooth01(35, 180, gorgeMinDist);
          this._smoothParam(this.gorgeFilter.frequency, 1150 * Math.pow(420 / 1150, far) * waterBright * gorgeFilterTrim, nowCtx, 0.35);
          if (this.gorgeBandpass) this._smoothParam(this.gorgeBandpass.frequency, 420 * waterBright, nowCtx, 0.35);
        }
      }

      // Beebe Lake shoreline lapping water: organic dual-wave swell (~0.22 Hz) + cross-ripple (~0.37 Hz) with asymmetric crest
      const swellPrimary = Math.sin(this._lakeWavePhase);
      const rippleSecondary = Math.sin(this._lakeRipplePhase + 1.15);
      const rawLakeWave = Math.max(0, Math.min(1, 0.5 + 0.5 * ((swellPrimary + 0.38 * rippleSecondary) / 1.38)));
      const lakeWave = Math.pow(rawLakeWave, 1.35);
      const rippleShimmer = 0.5 + 0.5 * rippleSecondary;
      if (this.lakeGain) {
        const targetLake = Math.min(0.044, 0.043 * effectiveLakeWeight * (0.62 + 0.38 * lakeWave));
        this._smoothParam(this.lakeGain.gain, targetLake, nowCtx, 0.30);
      }
      if (this.lakeFilter) {
        const lakeFreq = (265 + 195 * lakeWave + 32 * rippleShimmer) * waterBright; // gentle shore-wash brightness sweep
        if (this.lakeLowpass) {
          const lpFreq = (560 + 185 * lakeWave + 45 * rippleShimmer) * waterBright;
          this._smoothParam(this.lakeLowpass.frequency, lpFreq, nowCtx, 0.32);
        }
        this._smoothParam(this.lakeFilter.frequency, lakeFreq, nowCtx, 0.24);
      }

      if (this.townGain) {
        const townCurve = equalPower(townWeight);
        const targetTown = Math.min(0.026, 0.026 * townCurve);
        this._smoothParam(this.townGain.gain, targetTown, nowCtx, 0.35);
      }
      if (this.townFilter) {
        const townFreq = 280 + 180 * (0.5 + 0.5 * Math.sin(this._breezePhase * 0.65)); // warm 220-540 Hz hum
        this._smoothParam(this.townFilter.frequency, townFreq, nowCtx, 0.35);
      }

      // Spatial open-quad & Botanic Garden organic breeze swells (attenuated in winter, twilight calm, heavy rain & mute)
      if (this.quadBreezeGain) {
        const weatherType = cornell?.weather?.weather || 'clear';
        const rainAtten = weatherType === 'rain' ? 0.18 : Math.max(0.18, 1 - this._rainLevel * 2.2);
        const twilightCalm = 1 - 0.32 * eveningAmt;
        const openCurve = equalPower(Math.max(quadWeight, gardenWeight));
        const swellA = 0.5 + 0.5 * Math.sin(this._breezePhase * 0.52 + 0.9);
        const swellB = 0.5 + 0.5 * Math.sin(this._breezePhase * 1.13 + 2.1);
        const gust = 0.42 + 0.58 * swellA * (0.68 + 0.32 * swellB);
        const targetBreeze = this.enabled
          ? Math.min(0.010, 0.0092 * openCurve * ss.quadBreezeMult * twilightCalm * rainAtten * gust)
          : 0;
        this._lastQuadBreezeTarget = targetBreeze;
        this._smoothParam(this.quadBreezeGain.gain, targetBreeze, nowCtx, 0.45);
        if (this.quadBreezeFilter) {
          const breezeFreq = (460 + 320 * (0.5 * swellA + 0.5 * swellB)) * (1 - 0.14 * eveningAmt);
          this._smoothParam(this.quadBreezeFilter.frequency, breezeFreq, nowCtx, 0.4);
        }
      }

      // Subtle daytime distant student-chatter / campus-life murmur near Ho Plaza, Quads & Collegetown
      if (this.murmurGain) {
        const weatherType = cornell?.weather?.weather || 'clear';
        const isRainingNow = this._rainLevel >= 0.08 || weatherType === 'rain';
        const h = this._timeHours;
        const dayCurve = smooth01(7.0, 10.5, h) * (1 - smooth01(17.0, 20.8, h));
        let rawMurmurProx = 0;
        if (this.enabled && dayCurve > 0.001 && !isRainingNow) {
          for (let i = 0; i < CAMPUS_MURMUR_ANCHORS.length; i++) {
            const a = CAMPUS_MURMUR_ANCHORS[i];
            const d = Math.hypot(playerPos.x - a[0], playerPos.z - a[1]);
            if (d < 175) {
              const horiz = 1 - d / 175;
              const w = horiz * horiz * a[2];
              if (w > rawMurmurProx) rawMurmurProx = w;
            }
          }
        }
        zs.murmur += (rawMurmurProx - zs.murmur) * zoneAlpha;
        if (zs.murmur < 0.0005 && rawMurmurProx === 0) zs.murmur = 0;
        const murmurCurve = equalPower(zs.murmur);
        let targetMurmur = 0;
        if (this.enabled && murmurCurve > 0.0005) {
          const murmurEveningCalm = 1 - 0.35 * eveningAmt;
          const swell = 0.78 + 0.22 * Math.sin(this._breezePhase * 0.85 + 0.6);
          const chimesDuck = this.getActiveChimesInfo() ? 0.65 : 1.0;
          targetMurmur = Math.min(0.015, 0.014 * murmurCurve * zoneAltAtten * dayCurve * ss.murmurMult * murmurEveningCalm * swell * chimesDuck);
        }
        this._smoothParam(this.murmurGain.gain, targetMurmur, nowCtx, 0.42);
        if (this.murmurFilter) {
          const formantFreq = 660 + 175 * Math.sin(this._breezePhase * 0.9) + 55 * Math.sin(this._breezePhase * 1.7 + 0.5);
          this._smoothParam(this.murmurFilter.frequency, Math.max(450, Math.min(900, formantFreq)), nowCtx, 0.35);
        }
      }

      // Seasonal wind-in-leaves canopy rustle near tree canopies & campus quads
      if (this.leafRustleGain) {
        const weatherType = cornell?.weather?.weather || 'clear';
        const rainAtten = weatherType === 'rain' ? 0.12 : Math.max(0.12, 1 - this._rainLevel * 2.4);
        let canopyMinDist = Infinity;
        for (let i = 0; i < CANOPY_ANCHORS.length; i++) {
          const d = Math.hypot(playerPos.x - CANOPY_ANCHORS[i][0], playerPos.z - CANOPY_ANCHORS[i][1]);
          if (d < canopyMinDist) canopyMinDist = d;
        }
        let canopyWeight = 0;
        if (canopyMinDist < 175) {
          const horiz = 1 - canopyMinDist / 175;
          canopyWeight = horiz * horiz;
        }
        const canopyAltAtten = 1 / (1 + altAboveGround / 22);
        const gustNorm = 0.5 + 0.5 * Math.sin(this._breezePhase * 1.15 + 0.4) * (0.72 + 0.28 * Math.sin(this._breezePhase * 2.15 + 1.3));
        const breezeMult = 0.52 + 0.48 * gustNorm;
        const combinedProx = Math.max(quadWeight, canopyWeight * canopyAltAtten);
        const targetLeaf = Math.min(0.017, 0.0145 * combinedProx * ss.foliageWeight * breezeMult * rainAtten * canopyAltAtten);
        this._lastLeafRustleTarget = targetLeaf;
        this._smoothParam(this.leafRustleGain.gain, targetLeaf, nowCtx, 0.36);
        if (this.leafRustleFilter) {
          const eveningWarmth = 1 - 0.24 * eveningAmt;
          const leafFreq = (2100 + 1300 * gustNorm) * eveningWarmth; // warmer evening canopy register
          this._smoothParam(this.leafRustleFilter.frequency, leafFreq, nowCtx, 0.32);
        }
      }

      // Year-round evergreen pine-wind spatial whisper near pine groves & gorge rims (stays audible in winter)
      let pineMinDist = Infinity;
      for (let i = 0; i < PINE_GROVE_ANCHORS.length; i++) {
        const d = Math.hypot(playerPos.x - PINE_GROVE_ANCHORS[i][0], playerPos.z - PINE_GROVE_ANCHORS[i][1]);
        if (d < pineMinDist) pineMinDist = d;
      }
      const pineAltAtten = 1 / (1 + altAboveGround / 28);
      const rawPineWeight = pineMinDist < 165
        ? (1 - smooth01(0, 165, pineMinDist)) * pineAltAtten
        : 0;
      zs.pine += (rawPineWeight - zs.pine) * zoneAlpha;
      if (zs.pine < 0.0005 && rawPineWeight === 0) zs.pine = 0;
      if (this.pineWindGain) {
        const weatherType = cornell?.weather?.weather || 'clear';
        const rainAtten = weatherType === 'rain' ? 0.20 : Math.max(0.20, 1 - this._rainLevel * 2.1);
        const pineCurve = equalPower(zs.pine);
        const pineSwellA = 0.5 + 0.5 * Math.sin(this._breezePhase * 0.67 + 1.45);
        const pineSwellB = 0.5 + 0.5 * Math.sin(this._breezePhase * 1.41 + 3.05);
        const pineGust = 0.44 + 0.56 * pineSwellA * (0.64 + 0.36 * pineSwellB);
        const targetPine = this.enabled
          ? Math.min(0.014, 0.0132 * pineCurve * ss.pineWeight * rainAtten * pineGust)
          : 0;
        this._lastPineWindTarget = targetPine;
        this._smoothParam(this.pineWindGain.gain, targetPine, nowCtx, 0.42);
        if (this.pineWindFilter) {
          const pineEveningWarmth = 1 - 0.20 * eveningAmt;
          const pineFreq = (920 + 700 * (0.58 * pineSwellA + 0.42 * pineSwellB)) * pineEveningWarmth; // warmer evening evergreen sigh
          this._smoothParam(this.pineWindFilter.frequency, pineFreq, nowCtx, 0.38);
        }
      }

      // Acoustic character: warm stone-canyon slapback in gorges, street-canyon warmth in Collegetown, lush airy bloom in Botanic Gardens, crisp dry air on open quads
      const gorgeFactor = cornell?.weather?.getExposureState?.()?.gorgeFactor || 0;
      const gorgeAcoustics = Math.min(1, Math.max(gorgeWeight, gorgeFactor));
      const townAcoustics = Math.min(1, townWeight * (1 - gorgeAcoustics * 0.75));
      const gardenAcoustics = Math.min(1, gardenWeight * (1 - gorgeAcoustics));
      const quadAcoustics = Math.min(1, quadWeight * (1 - gorgeAcoustics) * (1 - gardenAcoustics * 0.7) * (1 - townAcoustics * 0.7));
      const echoWet = this.enabled ? Math.min(0.14, 0.13 * gorgeAcoustics) : 0;
      if (this.acousticLowShelf) {
        this._smoothParam(
          this.acousticLowShelf.gain,
          2.4 * gorgeAcoustics + 1.1 * townAcoustics - 1.0 * quadAcoustics + 0.8 * gardenAcoustics,
          nowCtx,
          0.45
        );
        this._smoothParam(
          this.acousticHighShelf.gain,
          -2.8 * gorgeAcoustics - 0.8 * townAcoustics + 1.8 * quadAcoustics + 1.5 * gardenAcoustics,
          nowCtx,
          0.45
        );
        this._smoothParam(this.gorgeEchoWet.gain, echoWet, nowCtx, 0.45);
      }

      const st = this._soundscapeState;
      st.acousticProfile = gorgeAcoustics > 0.35
        ? 'gorge'
        : (townAcoustics > 0.35
          ? 'collegetown'
          : (gardenAcoustics > 0.35 ? 'garden' : (quadAcoustics > 0.35 ? 'open-quad' : 'campus')));
      st.gorgeEchoWet = echoWet;
      st.chimesActive = Boolean(activeChimesInfo);
      st.chimesGorgeDuck = chimesGorgeDuck;
      st.weights.gorge = gorgeWeight;
      st.weights.lake = effectiveLakeWeight;
      st.weights.collegetown = townWeight;
      st.weights.quad = quadWeight;
      st.weights.garden = gardenWeight;
      st.weights.pine = zs.pine;
      st.enabled = this.enabled;
      st.season = season;

      // Hysteresis (+0.06) prevents activeZone telemetry from flickering along zone boundaries
      const ZONE_FLOOR = 0.12;
      const ZONE_HYST = 0.06;
      let bestZone = 'campus';
      let bestW = 0;
      if (gorgeWeight > bestW) { bestW = gorgeWeight; bestZone = 'gorge'; }
      if (effectiveLakeWeight > bestW) { bestW = effectiveLakeWeight; bestZone = 'lake'; }
      if (townWeight > bestW) { bestW = townWeight; bestZone = 'collegetown'; }
      if (quadWeight > bestW) { bestW = quadWeight; bestZone = 'quad'; }
      if (gardenWeight > bestW) { bestW = gardenWeight; bestZone = 'garden'; }

      const prevZone = st.activeZone || 'campus';
      if (prevZone === 'campus') {
        st.activeZone = bestW > ZONE_FLOOR ? bestZone : 'campus';
      } else {
        const prevW = prevZone === 'gorge' ? gorgeWeight
          : (prevZone === 'lake' ? effectiveLakeWeight
          : (prevZone === 'collegetown' ? townWeight
          : (prevZone === 'quad' ? quadWeight
          : (prevZone === 'garden' ? gardenWeight : 0))));
        if (bestZone !== prevZone && bestW > Math.max(ZONE_FLOOR, prevW + ZONE_HYST)) {
          st.activeZone = bestZone;
        } else if (prevW < ZONE_FLOOR - ZONE_HYST) {
          st.activeZone = bestW > ZONE_FLOOR ? bestZone : 'campus';
        }
      }
    }

    this._updatePassingBus(playerPos, dt, nowCtx, cornell?.player?.mode === 'tcat');
    this._updatePassingCyclists(playerPos, dt, nowCtx, cornell?.player?.mode === 'bike');
    this._updateChimesAcousticDistance(playerPos, nowCtx);

    // 2. Soft throttled campus ambient life (spring songbirds, Arts/Ag Quad & Botanic Garden chorus, sparser autumn birds, silent in winter)
    this._lifeTimer -= dt;
    if (this._lifeTimer <= 0) {
      const grounded = cornell?.player ? cornell.player.grounded : true;
      const weatherType = cornell?.weather?.weather || 'clear';
      const { birdChorus, crickets, quad, garden } = this._soundscapeState.weights;
      const total = weatherType === 'winter' ? 0 : birdChorus + crickets;
      const inGarden = grounded && birdChorus > 0.25 && garden > 0.25 && (season === 'spring' || season === 'summer' || season === 'autumn');
      const inLushQuad = grounded && birdChorus > 0.3 && quad > 0.2;
      const interval = inGarden
        ? (season === 'spring' ? (1.20 + Math.random() * 0.95) : (season === 'summer' ? (1.65 + Math.random() * 1.25) : (2.9 + Math.random() * 2.2)))
        : (inLushQuad
          ? (season === 'spring' ? (1.55 + Math.random() * 1.20) : (season === 'summer' ? (1.75 + Math.random() * 1.35) : (1.9 + Math.random() * 1.5)))
          : (season === 'spring'
            ? (2.5 + Math.random() * 2.3)
            : (season === 'summer' ? (3.1 + Math.random() * 2.6) : (season === 'autumn' ? (5.0 + Math.random() * 4.2) : (3.5 + Math.random() * 3.0)))));
      this._lifeTimer = interval / (1 + 0.7 * this._dawnChorus);
      if (grounded && total > 0.03) {
        // Dusk and dawn overlap: each voice is picked in proportion to its current weight
        if (Math.random() * total < crickets) this._playCricketTrill(crickets);
        else this._playBirdChirp(season, Math.max(quad, garden), birdChorus / DAY_BIRD_LEVEL, this._dawnChorus);
      }
    }

    // 2b. Red-tailed hawk calls near gorge, Arts Quad and Libe Slope soaring centers
    this._hawkTimer -= dt;
    if (this._hawkTimer <= 0) {
      this._hawkTimer = 35 + Math.random() * 40;
      const weatherType = cornell?.weather?.weather || 'clear';
      const isRaining = this._rainLevel >= 0.05 || weatherType === 'rain';
      const preset = cornell?.weather?.timePreset || 'sunset';
      if (preset !== 'night' && !isRaining) {
        let minDist = Infinity;
        for (let i = 0; i < HAWK_SOARING_CENTERS.length; i++) {
          const d = Math.hypot(playerPos.x - HAWK_SOARING_CENTERS[i][0], playerPos.z - HAWK_SOARING_CENTERS[i][1]);
          if (d < minDist) minDist = d;
        }
        if (minDist <= 320) {
          this._playHawkCry(1 / (1 + minDist / 90));
        }
      }
    }

    // 2c. Distant McGraw Tower resonant bell toll (ducked during active chimes/fanfare, heavy rain, or high flight)
    this._bellTollTimer -= dt;
    if (this._bellTollTimer <= 0) {
      this._bellTollTimer = 70 + Math.random() * 60;
      const weatherType = cornell?.weather?.weather || 'clear';
      const heavyRain = this._rainLevel >= 0.35 || weatherType === 'rain';
      const groundedOrLow = (cornell?.player ? cornell.player.grounded : true) || this._altAboveGround < 40;
      const noChimes = !this.getActiveChimesInfo();
      const noRecentFanfare = (nowCtx - this._lastFanfareTime) >= 6;
      if (noChimes && noRecentFanfare && !heavyRain && groundedOrLow) {
        const bdx = (Number.isFinite(playerPos.x) ? playerPos.x : 0) - MCGRAW_TOWER_X;
        const bdz = (Number.isFinite(playerPos.z) ? playerPos.z : 0) - MCGRAW_TOWER_Z;
        this._playDistantBellToll(Math.hypot(bdx, bdz));
      }
    }

    // 2d. Breezy Arts/Ag Quad & Botanic Gardens wind-chime clusters
    this._windChimeTimer -= dt;
    if (this._windChimeTimer <= 0) {
      const gustWave = 0.5 + 0.5 * Math.sin(this._breezePhase * 0.72 + 1.1);
      const windFactor = Math.min(1, Math.max(this._windInputLevel, gustWave * 0.8));
      this._windChimeTimer = (8 + Math.random() * 12) / (1 + 0.65 * windFactor);
      const { quad, garden } = this._soundscapeState.weights;
      const openWeight = Math.max(quad, garden);
      const notDeepNight = this._nightness() < 0.75;
      const noChimes = !this.getActiveChimesInfo();
      const noRecentFanfare = (nowCtx - this._lastFanfareTime) >= 6;
      if (openWeight > 0.25 && notDeepNight && noChimes && noRecentFanfare) {
        const seasonMult = season === 'winter' ? 0.5 : 1.0;
        const chimeLevel = Math.min(1, (0.45 + 0.55 * openWeight) * (0.7 + 0.45 * windFactor)) * seasonMult;
        this._playWindChime(chimeLevel);
      }
    }

    // 3. Top-of-hour McGraw Tower chimes
    this._ambientCheckAccum += dt;
    if (this._ambientCheckAccum < 1.0) return;
    this._ambientCheckAccum = 0;

    const now = new Date();
    if (now.getMinutes() === 0 && now.getSeconds() < 10) {
      const hourKey = now.getFullYear() * 1000000 + now.getMonth() * 10000 + now.getDate() * 100 + now.getHours();
      if (this._lastChimeHour !== hourKey) {
        this._lastChimeHour = hourKey;
        this.playChimes(undefined, 0.85);
      }
    }
  }

  classifySurface(x, z) {
    const px = Number.isFinite(x) ? x : 0;
    const pz = Number.isFinite(z) ? z : 0;
    const cornell = typeof window !== 'undefined' ? window.__CORNELL__ : null;
    const weatherType = cornell?.weather?.weather || 'clear';
    const season = this._getEffectiveSeason();
    const qx = Math.round(px * 2);
    const qz = Math.round(pz * 2);
    if (
      qx === this._surfCacheQX &&
      qz === this._surfCacheQZ &&
      season === this._surfCacheSeason &&
      weatherType === this._surfCacheWeather
    ) {
      return this._surfCacheResult;
    }

    let surface = 'grass';
    if (weatherType === 'winter' || season === 'winter') {
      surface = 'snow';
    } else {
      let matched = false;
      for (let i = 0; i < CAMPUS_BRIDGES.length; i++) {
        const b = CAMPUS_BRIDGES[i];
        if (Math.abs(px - b[0]) <= b[2] && Math.abs(pz - b[1]) <= b[3]) {
          surface = 'bridge';
          matched = true;
          break;
        }
      }
      if (!matched) {
        for (let i = 0; i < BLUESTONE_ZONES.length; i++) {
          const zBox = BLUESTONE_ZONES[i];
          if (px >= zBox[0] && px <= zBox[1] && pz >= zBox[2] && pz <= zBox[3]) {
            surface = 'bluestone';
            matched = true;
            break;
          }
        }
      }
      if (!matched) {
        for (let i = 0; i < BLUESTONE_SEGMENTS.length; i++) {
          const s = BLUESTONE_SEGMENTS[i];
          if (pointNearSegment2D(px, pz, s[0], s[1], s[2], s[3], s[4])) {
            surface = 'bluestone';
            matched = true;
            break;
          }
        }
      }
      if (!matched) {
        for (let i = 0; i < ROAD_SEGMENTS.length; i++) {
          const r = ROAD_SEGMENTS[i];
          if (pointNearSegment2D(px, pz, r[0], r[1], r[2], r[3], r[4])) {
            surface = 'road';
            break;
          }
        }
      }
    }

    this._surfCacheQX = qx;
    this._surfCacheQZ = qz;
    this._surfCacheSeason = season;
    this._surfCacheWeather = weatherType;
    this._surfCacheResult = surface;
    return surface;
  }

  playFootstep(isSprint = false, isFirstPerson = false) {
    const cornell = typeof window !== 'undefined' ? window.__CORNELL__ : null;
    const pPos = cornell?.player?.pos;
    const surface = this.classifySurface(pPos ? pPos.x : 0, pPos ? pPos.z : 0);
    this._soundscapeState.lastSurface = surface;

    if (!this.ctx || this.ctx.state !== 'running' || !this.enabled || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const parity = this._stepParity;
    this._stepParity = parity ^ 1;
    const parityMult = parity === 0 ? 1.06 : 0.94;
    const variance = parityMult * (0.95 + Math.random() * 0.10);
    const vol = isSprint ? 0.075 : 0.045;
    const weatherType = cornell?.weather?.weather || 'clear';
    const season = this._getEffectiveSeason();
    const isSnow = surface === 'snow';
    const isRain = !isSnow && (weatherType === 'rain' || this._rainLevel >= 0.15);
    const fpMult = isFirstPerson ? 1.10 : 1.0;

    // Surface-specific heel impact synthesis
    let heelVol = vol * fpMult;
    let heelStartHz = isSprint ? 120 : 102;
    let heelEndHz = isFirstPerson ? 48 : 52;
    let heelDur = 0.058;
    let heelType = 'sine';

    if (surface === 'snow') {
      heelVol *= 0.62;
      heelStartHz = (isSprint ? 96 : 84) * (isFirstPerson ? 0.95 : 1.0);
      heelEndHz = 42;
      heelDur = 0.068;
    } else if (surface === 'bridge') {
      heelVol *= 1.05;
      heelStartHz = (isSprint ? 168 : 148) * (isFirstPerson ? 0.96 : 1.0);
      heelEndHz = 88;
      heelDur = 0.088;
      heelType = 'triangle';
    } else if (surface === 'bluestone') {
      heelVol *= 0.96;
      heelStartHz = (isSprint ? 195 : 170) * (isFirstPerson ? 0.96 : 1.0);
      heelEndHz = 76;
      heelDur = 0.038;
    } else if (surface === 'road') {
      heelVol *= 1.0;
      heelStartHz = (isSprint ? 138 : 118) * (isFirstPerson ? 0.95 : 1.0);
      heelEndHz = 56;
      heelDur = 0.048;
    } else {
      // grass
      heelVol *= 0.78;
      heelStartHz = (isSprint ? 98 : 86) * (isFirstPerson ? 0.94 : 1.0);
      heelEndHz = 44;
      heelDur = 0.062;
    }
    if (isRain) heelVol *= 0.88;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = heelType;
    osc.frequency.setValueAtTime(heelStartHz * variance, now);
    osc.frequency.exponentialRampToValueAtTime(heelEndHz, now + heelDur * 0.9);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(heelVol, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + heelDur);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + heelDur + 0.008);

    // Hollow wooden deck resonance overtone for bridges
    if (surface === 'bridge') {
      const deckOsc = this.ctx.createOscillator();
      const deckG = this.ctx.createGain();
      deckOsc.type = 'sine';
      deckOsc.frequency.setValueAtTime((isSprint ? 295 : 265) * variance, now);
      deckOsc.frequency.exponentialRampToValueAtTime(170, now + 0.075);
      deckG.gain.setValueAtTime(0.0001, now);
      deckG.gain.exponentialRampToValueAtTime(vol * 0.42, now + 0.006);
      deckG.gain.exponentialRampToValueAtTime(0.0001, now + 0.082);
      deckOsc.connect(deckG).connect(this.masterGain);
      deckOsc.start(now);
      deckOsc.stop(now + 0.09);
    }

    // Surface-specific scuff / transient noise layer
    if (this._noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      const filt = this.ctx.createBiquadFilter();
      const ng = this.ctx.createGain();

      if (surface === 'snow') {
        const snowFp = isFirstPerson ? 1.12 : 1.0;
        // Layer 1: compressed snow-pack body burst (1980-2320 Hz)
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime((isSprint ? 2320 : 1980) * variance, now);
        filt.Q.value = 2.05;
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.exponentialRampToValueAtTime(vol * 0.80 * snowFp, now + 0.012);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.076);
        src.connect(filt).connect(ng).connect(this.masterGain);
        src.start(now, Math.random() * 1.5, 0.085);

        // Layer 2: crisp crystalline ice-grain crunch transient (3100-4400 Hz, 6-12 ms onset stagger)
        const iceT0 = now + 0.006 + Math.random() * 0.006;
        const iceSrc = this.ctx.createBufferSource();
        iceSrc.buffer = this._noiseBuf;
        const iceBp = this.ctx.createBiquadFilter();
        iceBp.type = 'bandpass';
        const iceBaseHz = (isSprint ? 3680 : 3400) + Math.random() * 440;
        const iceFreq = Math.max(3100, Math.min(4400, iceBaseHz * parityMult));
        iceBp.frequency.setValueAtTime(iceFreq, iceT0);
        iceBp.Q.value = 2.4;
        const iceG = this.ctx.createGain();
        iceG.gain.setValueAtTime(0.0001, iceT0);
        iceG.gain.exponentialRampToValueAtTime(vol * (isSprint ? 0.50 : 0.38) * snowFp, iceT0 + 0.005);
        iceG.gain.exponentialRampToValueAtTime(0.0001, iceT0 + (isSprint ? 0.044 : 0.038));
        iceSrc.connect(iceBp).connect(iceG).connect(this.masterGain);
        iceSrc.start(iceT0, Math.random() * 1.5, 0.052);
      } else if (surface === 'bridge') {
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime((isSprint ? 680 : 540) * variance, now);
        filt.Q.value = 1.65;
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.exponentialRampToValueAtTime(vol * 0.62, now + 0.007);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.062);
        src.connect(filt).connect(ng).connect(this.masterGain);
        src.start(now, Math.random() * 1.5, 0.07);
      } else if (surface === 'bluestone') {
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime((isSprint ? 1860 : 1580) * variance, now);
        filt.Q.value = 2.0;
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.exponentialRampToValueAtTime(vol * 0.74, now + 0.004);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);
        src.connect(filt).connect(ng).connect(this.masterGain);
        src.start(now, Math.random() * 1.5, 0.046);
      } else if (surface === 'road') {
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime((isSprint ? 1240 : 1040) * variance, now);
        filt.Q.value = 1.5;
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.exponentialRampToValueAtTime(vol * 0.68, now + 0.006);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
        src.connect(filt).connect(ng).connect(this.masterGain);
        src.start(now, Math.random() * 1.5, 0.056);
      } else {
        // grass soft turf brush
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime((isSprint ? 600 : 490) * variance, now);
        filt.Q.value = 0.85;
        ng.gain.setValueAtTime(0.0001, now);
        ng.gain.exponentialRampToValueAtTime(vol * 0.64, now + 0.01);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.062);
        src.connect(filt).connect(ng).connect(this.masterGain);
        src.start(now, Math.random() * 1.5, 0.07);
      }

      // Seasonal autumn leaf-crunch (dry) & damp-leaf squish (rain) layers
      if (season === 'autumn' && !isSnow) {
        const leafFp = isFirstPerson ? 1.12 : 1.0;
        const sprintLeafMult = isSprint ? 1.18 : 1.0;
        if (!isRain) {
          if (surface === 'grass') {
            // Stage 1: crisp stem-snap bandpass transient (1900-2550 Hz, Q=1.9, 32 ms)
            const snapSrc = this.ctx.createBufferSource();
            snapSrc.buffer = this._noiseBuf;
            const snapBp = this.ctx.createBiquadFilter();
            snapBp.type = 'bandpass';
            const snapBaseHz = (isSprint ? 2150 : 1960) + Math.random() * 340;
            snapBp.frequency.setValueAtTime(Math.max(1900, Math.min(2550, snapBaseHz * parityMult)), now);
            snapBp.Q.value = 1.9;
            const snapG = this.ctx.createGain();
            const snapPeak = Math.max(0.0002, Math.min(0.06, vol * 0.34 * sprintLeafMult * leafFp));
            snapG.gain.setValueAtTime(0.0001, now);
            snapG.gain.exponentialRampToValueAtTime(snapPeak, now + 0.004);
            snapG.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
            snapSrc.connect(snapBp).connect(snapG).connect(this.masterGain);
            snapSrc.start(now, Math.random() * 1.5, 0.04);

            // Stage 2: papery leaf-scatter shimmer (3500-4900 Hz, Q=2.3, staggered 7-13 ms, 42 ms)
            const leafT0 = now + 0.007 + Math.random() * 0.006;
            const leafSrc = this.ctx.createBufferSource();
            leafSrc.buffer = this._noiseBuf;
            const leafBp = this.ctx.createBiquadFilter();
            leafBp.type = 'bandpass';
            const leafBaseHz = (isSprint ? 4050 : 3700) + Math.random() * 720;
            leafBp.frequency.setValueAtTime(Math.max(3500, Math.min(4900, leafBaseHz * parityMult)), leafT0);
            leafBp.Q.value = 2.3;
            const lg = this.ctx.createGain();
            const leafPeak = Math.max(0.0002, Math.min(0.06, vol * 0.30 * sprintLeafMult * leafFp));
            lg.gain.setValueAtTime(0.0001, leafT0);
            lg.gain.exponentialRampToValueAtTime(leafPeak, leafT0 + 0.005);
            lg.gain.exponentialRampToValueAtTime(0.0001, leafT0 + 0.042);
            leafSrc.connect(leafBp).connect(lg).connect(this.masterGain);
            leafSrc.start(leafT0, Math.random() * 1.5, 0.05);
          } else if (surface === 'bluestone' || surface === 'road') {
            // Wind-blown scattered dry-leaf crackle on bluestone (~45%) and road (~25%)
            const surfaceLeafScale = surface === 'bluestone' ? 0.45 : 0.25;
            const scatterT0 = now + 0.005 + Math.random() * 0.005;
            const scatterSrc = this.ctx.createBufferSource();
            scatterSrc.buffer = this._noiseBuf;
            const scatterBp = this.ctx.createBiquadFilter();
            scatterBp.type = 'bandpass';
            const scatterBaseHz = (isSprint ? 3950 : 3650) + Math.random() * 750;
            scatterBp.frequency.setValueAtTime(Math.max(3500, Math.min(4900, scatterBaseHz * parityMult)), scatterT0);
            scatterBp.Q.value = 2.3;
            const sg = this.ctx.createGain();
            const scatterPeak = Math.max(0.0002, Math.min(0.04, vol * 0.30 * surfaceLeafScale * sprintLeafMult * leafFp));
            sg.gain.setValueAtTime(0.0001, scatterT0);
            sg.gain.exponentialRampToValueAtTime(scatterPeak, scatterT0 + 0.004);
            sg.gain.exponentialRampToValueAtTime(0.0001, scatterT0 + 0.036);
            scatterSrc.connect(scatterBp).connect(sg).connect(this.masterGain);
            scatterSrc.start(scatterT0, Math.random() * 1.5, 0.044);
          }
        } else if (surface === 'grass' || surface === 'bluestone') {
          // Damp-leaf squish bandpass (850-1350 Hz, Q=1.2) during autumn rain
          const squishScale = surface === 'grass' ? 1.0 : 0.65;
          const squishSrc = this.ctx.createBufferSource();
          squishSrc.buffer = this._noiseBuf;
          const squishBp = this.ctx.createBiquadFilter();
          squishBp.type = 'bandpass';
          const squishBaseHz = (isSprint ? 1080 : 940) + Math.random() * 240;
          squishBp.frequency.setValueAtTime(Math.max(850, Math.min(1350, squishBaseHz * parityMult)), now);
          squishBp.Q.value = 1.2;
          const sqg = this.ctx.createGain();
          const squishPeak = Math.max(0.0002, Math.min(0.04, vol * 0.26 * squishScale * leafFp));
          sqg.gain.setValueAtTime(0.0001, now);
          sqg.gain.exponentialRampToValueAtTime(squishPeak, now + 0.009);
          sqg.gain.exponentialRampToValueAtTime(0.0001, now + 0.056);
          squishSrc.connect(squishBp).connect(sqg).connect(this.masterGain);
          squishSrc.start(now, Math.random() * 1.5, 0.064);
        }
      }

      // Subtle wet rain-splash sheen on non-snow surfaces during rain
      if (isRain) {
        const wetSrc = this.ctx.createBufferSource();
        wetSrc.buffer = this._noiseBuf;
        const wetLp = this.ctx.createBiquadFilter();
        wetLp.type = 'lowpass';
        wetLp.frequency.setValueAtTime((isSprint ? 880 : 700) * variance, now);
        const wg = this.ctx.createGain();
        wg.gain.setValueAtTime(0.0001, now);
        wg.gain.exponentialRampToValueAtTime(vol * 0.34, now + 0.008);
        wg.gain.exponentialRampToValueAtTime(0.0001, now + 0.052);
        wetSrc.connect(wetLp).connect(wg).connect(this.masterGain);
        wetSrc.start(now, Math.random() * 1.5, 0.06);
      }

      // Soft low-level cloth/stride swoosh layer while sprinting
      if (isSprint) {
        const clothT0 = now + 0.012;
        const clothSrc = this.ctx.createBufferSource();
        clothSrc.buffer = this._noiseBuf;
        const clothBp = this.ctx.createBiquadFilter();
        clothBp.type = 'bandpass';
        clothBp.frequency.setValueAtTime((620 + Math.random() * 140) * parityMult, clothT0);
        clothBp.Q.value = 0.9;
        const cg = this.ctx.createGain();
        cg.gain.setValueAtTime(0.0001, clothT0);
        cg.gain.exponentialRampToValueAtTime(vol * 0.22, clothT0 + 0.014);
        cg.gain.exponentialRampToValueAtTime(0.0001, clothT0 + 0.064);
        clothSrc.connect(clothBp).connect(cg).connect(this.masterGain);
        clothSrc.start(clothT0, Math.random() * 1.4, 0.075);
      }
    }
  }

  playCameraSwitch(mode = 'follow') {
    if (!this.ctx || this.ctx.state !== 'running' || !this.enabled || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const pingFreq = mode === 'firstPerson' ? 980 : (mode === 'shoulder' ? 820 : 680);

    // Subtle high-Q lens/shutter sine ping (~45ms total, peak gain <= 0.035)
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pingFreq, now);
    osc.frequency.exponentialRampToValueAtTime(pingFreq * 1.08, now + 0.038);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.026, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.044);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.048);

    // Crisp micro shutter tick
    if (this._noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, now);
      bp.Q.value = 1.8;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.exponentialRampToValueAtTime(0.020, now + 0.003);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
      src.connect(bp).connect(ng).connect(this.masterGain);
      src.start(now, Math.random() * 1.5, 0.028);
    }
  }

  playEmote(name = 'wave') {
    if (!this._ensure() || !this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const notes = name === 'cheer'
      ? [N.G4, N.B4, N.D5, N.G5]
      : [N.G4, N.B4];
    const spacing = name === 'cheer' ? 0.075 : 0.115;
    const peakGain = name === 'cheer' ? 0.046 : 0.042;
    const decay = name === 'cheer' ? 0.26 : 0.24;

    for (let i = 0; i < notes.length; i++) {
      const t0 = now + i * spacing;
      const freq = notes[i];

      // Fundamental warm marimba sine
      const osc1 = this.ctx.createOscillator();
      const g1 = this.ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, t0);
      g1.gain.setValueAtTime(0.0001, t0);
      g1.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.01);
      g1.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
      osc1.connect(g1).connect(this.masterGain);
      osc1.start(t0);
      osc1.stop(t0 + decay + 0.03);

      // Gentle woody triangle overtone
      const osc2 = this.ctx.createOscillator();
      const g2 = this.ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, t0);
      g2.gain.setValueAtTime(0.0001, t0);
      g2.gain.exponentialRampToValueAtTime(peakGain * 0.22, t0 + 0.008);
      g2.gain.exponentialRampToValueAtTime(0.0001, t0 + decay * 0.45);
      osc2.connect(g2).connect(this.masterGain);
      osc2.start(t0);
      osc2.stop(t0 + decay * 0.5 + 0.02);
    }
  }

  playAirBrake() {
    if (!this.ctx || this.ctx.state !== 'running' || !this.enabled || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (now - this._lastAirBrakeTime < 0.45) return;
    this._lastAirBrakeTime = now;

    // 0.22s filtered bandpass retro-thrust puff (900 -> 380 Hz sweep)
    if (this._noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(900, now);
      bp.frequency.exponentialRampToValueAtTime(380, now + 0.21);
      bp.Q.value = 1.3;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.exponentialRampToValueAtTime(0.072, now + 0.018);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      src.connect(bp).connect(ng).connect(this.masterGain);
      src.start(now, Math.random() * 1.4, 0.24);
    }

    // Soft 90 -> 48 Hz retro-thrust thump
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.062, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.20);
  }

  // Soft pneumatic hiss as a nearby TCAT bus settles at its stop
  _playBusAirBrake(weight = 1) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.enabled || !this.masterGain || !this._noiseBuf) return;
    const now = this.ctx.currentTime;
    if (now - this._lastBusAirBrakeTime < 2.5) return;
    this._lastBusAirBrakeTime = now;
    const peak = Math.max(0.0002, 0.018 * Math.max(0, Math.min(1, weight)));
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 0.7;
    bp.frequency.setValueAtTime(2600, now);
    bp.frequency.exponentialRampToValueAtTime(1100, now + 0.6);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(peak, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    src.connect(bp).connect(g).connect(this.masterGain);
    src.start(now, Math.random() * 1.3, 0.68);
  }

  playJump(isJetpack = false) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.enabled) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isJetpack ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isJetpack ? 115 : 135, now);
    osc.frequency.exponentialRampToValueAtTime(isJetpack ? 320 : 245, now + (isJetpack ? 0.16 : 0.11));
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(isJetpack ? 0.095 : 0.065, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (isJetpack ? 0.19 : 0.13));
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.21);

    if (this._noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isJetpack ? 480 : 650, now);
      bp.frequency.exponentialRampToValueAtTime(isJetpack ? 1100 : 950, now + 0.14);
      bp.Q.value = 1.1;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.exponentialRampToValueAtTime(isJetpack ? 0.09 : 0.035, now + 0.015);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + (isJetpack ? 0.18 : 0.1));
      src.connect(bp).connect(ng).connect(this.masterGain);
      src.start(now, Math.random() * 1.4, 0.2);
    }
  }

  playLand(impactSpeed = 8) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.enabled) return;
    const now = this.ctx.currentTime;
    const intensity = Math.max(0.2, Math.min(1, Math.abs(impactSpeed) / 18));

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(108, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.11 * intensity, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);

    if (this._noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(520 + intensity * 380, now);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now);
      ng.gain.exponentialRampToValueAtTime(0.065 * intensity, now + 0.008);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      src.connect(lp).connect(ng).connect(this.masterGain);
      src.start(now, Math.random() * 1.5, 0.1);
    }
  }

  playHorn() {
    if (!this._ensure()) return;
    const now = this.ctx.currentTime;
    const mode = (typeof window !== 'undefined' && window.__CORNELL__?.player?.mode) || 'car';

    if (mode === 'bike') {
      // Bright metallic dual-ping bicycle bell
      for (let p = 0; p < 2; p++) {
        const t0 = now + p * 0.115;
        const freqs = [2093.0, 2637.02, 4186.0];
        const amps = [0.075, 0.032, 0.028];
        for (let i = 0; i < freqs.length; i++) {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freqs[i], t0);
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.exponentialRampToValueAtTime(amps[i], t0 + 0.004);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
          osc.connect(g).connect(this.masterGain);
          osc.start(t0);
          osc.stop(t0 + 0.36);
        }
      }
      return;
    }

    if (mode === 'tcat') {
      // Deep dual-tone transit bus air-horn (F#3 + Bb3 through warm lowpass)
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(920, now);
      lp.connect(this.masterGain);
      const freqs = [185.0, 233.08];
      for (let i = 0; i < freqs.length; i++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freqs[i], now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.075, now + 0.022);
        g.gain.setValueAtTime(0.07, now + 0.30);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
        osc.connect(g).connect(lp);
        osc.start(now);
        osc.stop(now + 0.48);
      }
      return;
    }

    if (mode === 'dragon') {
      // Crisp futuristic dual-harmonic Dragon Day Rocket Cycle pulse horn (A4 -> E5 through 2200 Hz resonant bandpass)
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200, now);
      bp.Q.value = 2.2;
      const bus = this.ctx.createGain();
      bus.gain.setValueAtTime(0.0001, now);
      bus.gain.exponentialRampToValueAtTime(0.062, now + 0.018);
      bus.gain.setValueAtTime(0.056, now + 0.16);
      bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      bp.connect(bus).connect(this.masterGain);

      const oscTri = this.ctx.createOscillator();
      oscTri.type = 'triangle';
      oscTri.frequency.setValueAtTime(N.A4, now);
      oscTri.frequency.exponentialRampToValueAtTime(N.E5, now + 0.14);
      oscTri.detune.setValueAtTime(7, now);
      oscTri.connect(bp);
      oscTri.start(now);
      oscTri.stop(now + 0.29);

      const oscSine = this.ctx.createOscillator();
      oscSine.type = 'sine';
      oscSine.frequency.setValueAtTime(N.A4 * 2, now);
      oscSine.frequency.exponentialRampToValueAtTime(N.E5 * 2, now + 0.14);
      oscSine.detune.setValueAtTime(-6, now);
      const sg = this.ctx.createGain();
      sg.gain.value = 0.65;
      oscSine.connect(sg).connect(bp);
      oscSine.start(now);
      oscSine.stop(now + 0.29);
      return;
    }

    // Sporty twin-tone Big Red Roadster horn (G4 + B4)
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1650, now);
    lp.connect(this.masterGain);
    const freqs = [392.0, 493.88];
    for (let i = 0; i < freqs.length; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freqs[i], now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.06, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      osc.connect(g).connect(lp);
      osc.start(now);
      osc.stop(now + 0.35);
    }
  }

  playPickup() {
    this.playChimes([523.25, 659.25, 783.99]);
  }
}
