import * as THREE from 'three';
import {
  CAMPUS_ZONES,
  TELEPORT_SPOTS,
  CORNELL_EASTER_EGGS,
  CORNELL_CHALLENGES,
  CAMPUS_CHAT_POOL,
  PASSPORT_STAMPS,
  PHOTO_FILTERS,
} from '../data/campusLore.js';
import { MODE_CONFIG, BEAR_OUTFITS } from '../entities/player.js';

const DISCOVERED_KEY = 'cornell3d_discovered_zones_v1';
const PASSPORT_KEY = 'cornell3d_passport_stamps_v1';
const PHOTO_FILTER_KEY = 'cornell3d_photo_filter_v1';
const PHOTO_VIGNETTE_KEY = 'cornell3d_photo_vignette_v1';
const PHOTO_GRID_KEY = 'cornell3d_photo_grid_v1';
const TELEMETRY_KEY = 'cornell3d_telemetry_v1';
const QUALITY_KEY = 'cornell3d_quality_v1';
const POSTFX_KEY = 'cornell3d_postfx_v1';
const HINTS_DISMISSED_KEY = 'cornell3d_hints_dismissed_v1';
const VEHICLE_MODES = ['bike', 'car', 'tcat', 'dragon'];
const VALID_QUALITIES = new Set(['high', 'med', 'eco']);
const VALID_PHOTO_FILTERS = new Set(PHOTO_FILTERS.map((f) => f.id));

const CAMERA_MODE_LABELS = {
  follow: '3RD',
  shoulder: 'OTS',
  firstPerson: '1ST',
};

const SEASON_PRESETS = {
  spring: { weather: 'clear', hours: 9.5, desc: 'Ithaca Spring · Crisp morning over the quads' },
  summer: { weather: 'clear', hours: 13.25, desc: 'Ithaca Summer · Bright noon above Cayuga Lake' },
  autumn: { weather: 'clear', hours: 18.75, desc: 'Ithaca Autumn · Golden hour on Libe Slope' },
  winter: { weather: 'winter', hours: 16.5, desc: 'Ithaca Winter · Snowfall & crisp afternoon light' },
};

// Cornell McGraw Tower 21-bell carillon pitch table (G major)
const CHIME_N = {
  D4: 293.66, E4: 329.63, Fs4: 369.99, G4: 392.00,
  A4: 440.00, B4: 493.88, C5: 523.25, D5: 587.33,
  E5: 659.25, Fs5: 739.99, G5: 783.99,
};

const CHIMES_SONGS = {
  alma: {
    id: 'alma',
    label: 'Alma Mater',
    title: "Far Above Cayuga's Waters",
    notes: [
      { freq: CHIME_N.B4, dur: 0.62, vel: 1.0 },
      { freq: CHIME_N.B4, dur: 0.22, vel: 0.82 },
      { freq: CHIME_N.C5, dur: 0.42, vel: 0.92 },
      { freq: CHIME_N.D5, dur: 0.42, vel: 1.0 },
      { freq: CHIME_N.B4, dur: 0.62, vel: 0.95 },
      { freq: CHIME_N.A4, dur: 0.22, vel: 0.80 },
      { freq: CHIME_N.G4, dur: 0.82, vel: 0.96 },
      { freq: CHIME_N.A4, dur: 0.62, vel: 0.90 },
      { freq: CHIME_N.A4, dur: 0.22, vel: 0.78 },
      { freq: CHIME_N.B4, dur: 0.42, vel: 0.92 },
      { freq: CHIME_N.C5, dur: 0.42, vel: 0.96 },
      { freq: CHIME_N.B4, dur: 0.78, vel: 0.95 },
      { freq: CHIME_N.A4, dur: 0.78, vel: 0.86 },
      { freq: CHIME_N.B4, dur: 0.62, vel: 1.0 },
      { freq: CHIME_N.B4, dur: 0.22, vel: 0.84 },
      { freq: CHIME_N.C5, dur: 0.42, vel: 0.94 },
      { freq: CHIME_N.D5, dur: 0.42, vel: 1.04 },
      { freq: CHIME_N.E5, dur: 0.62, vel: 1.06 },
      { freq: CHIME_N.D5, dur: 0.22, vel: 0.88 },
      { freq: CHIME_N.C5, dur: 0.42, vel: 0.92 },
      { freq: CHIME_N.B4, dur: 0.42, vel: 0.90 },
      { freq: CHIME_N.A4, dur: 0.52, vel: 0.96 },
      { freq: CHIME_N.B4, dur: 0.28, vel: 0.88 },
      { freq: CHIME_N.A4, dur: 0.42, vel: 0.92 },
      { freq: CHIME_N.Fs4, dur: 0.42, vel: 0.88 },
      { freq: CHIME_N.G4, dur: 1.15, vel: 1.08 },
    ],
  },
  evening: {
    id: 'evening',
    label: 'Evening Song',
    title: 'Cornell Evening Song',
    notes: [
      { freq: CHIME_N.D4, dur: 0.44, vel: 0.82 },
      { freq: CHIME_N.G4, dur: 0.56, vel: 0.96 },
      { freq: CHIME_N.G4, dur: 0.26, vel: 0.82 },
      { freq: CHIME_N.G4, dur: 0.50, vel: 0.94 },
      { freq: CHIME_N.A4, dur: 0.44, vel: 0.92 },
      { freq: CHIME_N.B4, dur: 0.56, vel: 1.0 },
      { freq: CHIME_N.B4, dur: 0.26, vel: 0.84 },
      { freq: CHIME_N.B4, dur: 0.74, vel: 0.98 },
      { freq: CHIME_N.B4, dur: 0.38, vel: 0.90 },
      { freq: CHIME_N.A4, dur: 0.38, vel: 0.88 },
      { freq: CHIME_N.B4, dur: 0.38, vel: 0.92 },
      { freq: CHIME_N.C5, dur: 0.54, vel: 1.0 },
      { freq: CHIME_N.Fs4, dur: 0.48, vel: 0.86 },
      { freq: CHIME_N.A4, dur: 0.48, vel: 0.92 },
      { freq: CHIME_N.G4, dur: 0.92, vel: 1.02 },
      { freq: CHIME_N.D5, dur: 0.38, vel: 1.02 },
      { freq: CHIME_N.D5, dur: 0.38, vel: 0.92 },
      { freq: CHIME_N.B4, dur: 0.38, vel: 0.94 },
      { freq: CHIME_N.E5, dur: 0.68, vel: 1.05 },
      { freq: CHIME_N.D5, dur: 0.38, vel: 0.96 },
      { freq: CHIME_N.C5, dur: 0.38, vel: 0.92 },
      { freq: CHIME_N.B4, dur: 0.38, vel: 0.90 },
      { freq: CHIME_N.A4, dur: 0.42, vel: 0.88 },
      { freq: CHIME_N.G4, dur: 1.15, vel: 1.06 },
    ],
  },
  rag: {
    id: 'rag',
    label: 'Jennie McGraw Rag',
    title: 'Jennie McGraw Rag',
    notes: [
      { freq: CHIME_N.G5, dur: 0.28, vel: 1.0 },
      { freq: CHIME_N.Fs5, dur: 0.28, vel: 0.92 },
      { freq: CHIME_N.E5, dur: 0.28, vel: 0.95 },
      { freq: CHIME_N.D5, dur: 0.36, vel: 1.0 },
      { freq: CHIME_N.E5, dur: 0.22, vel: 0.88 },
      { freq: CHIME_N.D5, dur: 0.26, vel: 0.92 },
      { freq: CHIME_N.C5, dur: 0.26, vel: 0.90 },
      { freq: CHIME_N.B4, dur: 0.38, vel: 0.96 },
      { freq: CHIME_N.D5, dur: 0.24, vel: 0.96 },
      { freq: CHIME_N.B4, dur: 0.24, vel: 0.88 },
      { freq: CHIME_N.C5, dur: 0.24, vel: 0.92 },
      { freq: CHIME_N.A4, dur: 0.36, vel: 0.94 },
      { freq: CHIME_N.B4, dur: 0.24, vel: 0.90 },
      { freq: CHIME_N.G4, dur: 0.24, vel: 0.88 },
      { freq: CHIME_N.A4, dur: 0.24, vel: 0.86 },
      { freq: CHIME_N.D4, dur: 0.44, vel: 0.92 },
      { freq: CHIME_N.G4, dur: 0.24, vel: 0.94 },
      { freq: CHIME_N.B4, dur: 0.24, vel: 0.96 },
      { freq: CHIME_N.D5, dur: 0.24, vel: 1.0 },
      { freq: CHIME_N.G5, dur: 0.40, vel: 1.06 },
      { freq: CHIME_N.E5, dur: 0.24, vel: 0.94 },
      { freq: CHIME_N.D5, dur: 0.24, vel: 0.92 },
      { freq: CHIME_N.B4, dur: 0.28, vel: 0.94 },
      { freq: CHIME_N.A4, dur: 0.28, vel: 0.90 },
      { freq: CHIME_N.G4, dur: 0.95, vel: 1.08 },
    ],
  },
};
const MCGRAW_X = -36.35;
const MCGRAW_Z = 47.79;
const ARTS_QUAD_SPAWN = { x: 4, z: -68, yaw: 2.81, camPitch: 0.12 };
// DEM heights are stored relative to the Arts Quad; this restores metres above sea level
const TERRAIN_DATUM_MSL = 244;
const RAD2DEG = 180 / Math.PI;
// The strip shows 150 deg; the tape covers -90..450 deg so every heading has ticks on both sides
const COMPASS_SPAN = 150;
const COMPASS_TAPE_START = -90;
const COMPASS_TAPE_DEG = 540;
const COMPASS_PIP_LIMIT = 71;
const MINIMAP_SIZE = 158; // logical CSS px
const MINIMAP_SCALE = 0.206; // logical px per metre
const MINIMAP_CONE_HALF = 28 * (Math.PI / 180);
const MINIMAP_CARDINALS = [0, Math.PI / 2, Math.PI]; // E, S, W in canvas angles
const SEARCH_PAGE_STEP = 8;
const SEARCH_NATIVE_ENTER = '.search-chip, .search-region-chip, .search-clear, .search-reset-btn, .modal-close, #search-detail-tp';
const TOUR_AUTO_SECONDS = 10;
const DEFAULT_ZONE = { id: 'cornell', name: 'Cornell University', sub: 'Ithaca, New York · East Hill' };

const CAMPUS_PRECINCTS = [
  { name: 'Arts Quad', x: 10, z: -135, zoom: 2.1 },
  { name: 'Central / Ho Plaza', x: -55, z: 105, zoom: 2.2 },
  { name: 'Libe Slope', x: -160, z: 65, zoom: 2.1 },
  { name: 'West Campus', x: -295, z: -15, zoom: 1.9 },
  { name: 'Collegetown', x: -140, z: 635, zoom: 2.0 },
  { name: 'Eng Quad', x: 165, z: 375, zoom: 2.0 },
  { name: 'Ag Quad', x: 585, z: -65, zoom: 1.9 },
  { name: 'North Campus', x: 380, z: -620, zoom: 1.7 },
  { name: 'Beebe Lake & Botanic', x: 640, z: -400, zoom: 1.8 },
  { name: 'Athletics', x: 530, z: 360, zoom: 1.9 },
];

const CAMPUS_REGIONS = [
  { id: 'all', label: 'ALL', x: 210, z: -60, zoom: 1.05 },
  { id: 'central', label: 'CENTRAL', x: -15, z: -10, zoom: 1.85 },
  { id: 'eng', label: 'ENG', x: 310, z: 365, zoom: 1.85 },
  { id: 'ag', label: 'AG', x: 650, z: -165, zoom: 1.75 },
  { id: 'north', label: 'NORTH', x: 290, z: -575, zoom: 1.7 },
  { id: 'west', label: 'WEST', x: -295, z: -15, zoom: 1.9 },
  { id: 'collegetown', label: 'COLLEGETOWN', x: -145, z: 640, zoom: 2.0 },
];

const ZONE_TO_REGION = {
  mcgraw: 'central',
  'arts-quad': 'central',
  'ho-plaza': 'central',
  'libe-slope': 'central',
  'johnson-museum': 'central',
  'barton-hall': 'central',
  'eng-quad': 'eng',
  gates: 'eng',
  schoellkopf: 'eng',
  lynah: 'eng',
  'ag-quad': 'ag',
  bradfield: 'ag',
  'botanic-gardens': 'ag',
  'beebe-lake': 'ag',
  'north-campus': 'north',
  louies: 'north',
  'fall-creek': 'north',
  'west-campus': 'west',
  collegetown: 'collegetown',
};

const SEARCH_REGION_LABELS = {
  central: 'CENTRAL',
  eng: 'ENG',
  ag: 'AG',
  north: 'NORTH',
  west: 'WEST',
  collegetown: 'COLLEGETOWN',
};

function regionForZoneId(zoneId, x, z) {
  if (zoneId && ZONE_TO_REGION[zoneId]) return ZONE_TO_REGION[zoneId];
  if (Number.isFinite(x) && Number.isFinite(z)) {
    if (z > 490 && x < 180) return 'collegetown';
    if (x < -200 && z < 300 && z > -350) return 'west';
    if (z < -360 && x < 480) return 'north';
    if (x > 420 && z < 160) return 'ag';
    if (z > 220 && x >= 60) return 'eng';
  }
  return 'central';
}

const ACHIEVEMENT_BADGES = [
  { id: 'lore-hunter', title: 'Lore Hunter', hint: 'Find 10 Cornell Lore Eggs' },
  { id: 'lore-master', title: 'Lore Master', hint: 'Find all 28 Cornell Lore Eggs' },
  { id: 'pumpkin-legend', title: 'Pumpkin Legend', hint: 'Complete 1997 Pumpkin Heist' },
  { id: 'louies-regular', title: "Louie's Regular", hint: "Complete Louie's Midnight Run" },
  { id: 'par-master', title: 'Par Master', hint: 'Silver or Gold on 3+ Challenges' },
  { id: 'grand-champion', title: 'Grand Champion', hint: 'Complete all 8 Campus Challenges' },
];

const GUIDED_TOUR_STOPS = [
  {
    title: 'McGraw Tower',
    x: -55,
    z: 95,
    yaw: -0.38,
    pitch: 0.14,
    meta: 'Built 1891 · 173 ft · Central Campus',
    chimes: true,
    story: 'Home to the 21 Cornell Chimes played three times daily by student Chimesmasters from the 161-step belfry. Its spire was also the site of the legendary unsolved 1997 Halloween pumpkin prank.',
  },
  {
    title: 'Ho Plaza & Willard Straight Hall',
    x: -45,
    z: 138,
    yaw: 1.40,
    pitch: 0.20,
    meta: 'Opened 1925 · Student Union',
    story: "Central Campus's main pedestrian artery, framed by Willard Straight Hall—one of America's earliest collegiate student unions. Stop by Okenshields dining hall or the terrace steps between classes.",
  },
  {
    title: 'Libe Slope',
    x: -135,
    z: 65,
    yaw: Math.PI / 2,
    pitch: 0.22,
    meta: 'Slope Day Hill · West Overlook',
    story: "Cornell's famous steep hillside descending toward West Campus with sweeping views over Cayuga Lake. Iconic for golden-hour Finger Lakes sunsets and the annual Slope Day celebration.",
  },
  {
    title: 'Fall Creek Gorge',
    x: -25,
    z: -375,
    yaw: 0,
    pitch: 0.24,
    meta: 'Suspension Bridge · 138 ft Above Gorge',
    story: 'Glacial-carved Devonian shale gorge spanned by the swaying Suspension Bridge linking Central and North Campus. The dramatic cliffs and cascades below inspired the local motto "Ithaca is Gorges."',
  },
  {
    title: 'Gates Hall & Bowers CIS',
    x: 258,
    z: 372,
    yaw: -0.68,
    pitch: 0.22,
    meta: 'Morphosis 2014 · Leers Weinzapfel 2025',
    story: "Cornell's computing precinct pairing Gates Hall's canted steel mesh with the Ann S. Bowers CIS building. An elevated skybridge frames Bowers CIS Green at the heart of campus computing.",
  },
  {
    title: 'Schoellkopf Field',
    x: 505,
    z: 430,
    yaw: -0.85,
    pitch: 0.24,
    meta: 'Built 1915 · The Crescent',
    story: 'Hillside stadium whose signature Crescent grandstand has anchored Cornell athletics for over a century. It hosts Big Red Football, lacrosse, and Commencement each May.',
  },
  {
    title: 'Beebe Lake',
    x: 545,
    z: -345,
    yaw: -0.55,
    pitch: 0.22,
    meta: 'Sackett Footbridge 1929 · Botanic Trail',
    story: 'Serene glacial-fed reservoir along Fall Creek crossed by the stone Sackett Footbridge and ringed by a 1-mile woodland trail. Just beyond its eastern shore lie the Cornell Botanic Gardens.',
  },
  {
    title: 'Collegetown',
    x: -54,
    z: 636,
    yaw: 3.05,
    pitch: 0.22,
    meta: 'College Ave · Cascadilla Gorge',
    story: 'Bustling student neighborhood south of Cascadilla Gorge where College Avenue climbs into East Hill. Home to Collegetown Bagels (CTB), late-night eats, and generations of off-campus life.',
  },
];

function readStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage blocked or full: keep the in-memory state only
  }
}

function zoneAt(x, z) {
  let best = null;
  let bestDist = Infinity;
  for (const zone of CAMPUS_ZONES) {
    const d = Math.hypot(x - zone.x, z - zone.z);
    if (d < zone.r && d < bestDist) {
      bestDist = d;
      best = zone;
    }
  }
  return best;
}

function formatCount(n) {
  if (!Number.isFinite(n)) return '--';
  if (n >= 999500) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1000) return `${Math.round(n / 1000)}k`;
  return String(n);
}

const SEARCH_CATEGORIES = ['all', 'landmark', 'academic', 'dorm', 'historic', 'modern'];
const COMPASS_8 = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const CATALOG_FEATURES = [
  ['hasPortico', 'Portico'],
  ['hasButtresses', 'Buttresses'],
  ['hasChimneys', 'Chimneys'],
  ['hasDormers', 'Dormers'],
  ['hasCanopy', 'Canopy'],
  ['hasLouvers', 'Louvers'],
  ['hasSkylight', 'Skylight'],
];

function formatStyleLabel(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function polygonArea(pts) {
  if (!Array.isArray(pts) || pts.length < 3) return 0;
  let sum = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    sum += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
  }
  return Math.abs(sum) * 0.5;
}

function buildingRadius(b) {
  if (!b || !b.c) return 12;
  const cx = b.c[0];
  const cz = b.c[1];
  let maxR = 8;
  if (Array.isArray(b.p)) {
    for (let i = 0; i < b.p.length; i++) {
      const pt = b.p[i];
      if (!pt) continue;
      const d = Math.hypot(pt[0] - cx, pt[1] - cz);
      if (d > maxR) maxR = d;
    }
  }
  return Math.max(8, Math.min(48, maxR));
}

function subsequenceScore(text, query) {
  let qi = 0;
  let firstIdx = -1;
  let lastIdx = -1;
  let gaps = 0;
  let wordHits = 0;
  for (let i = 0; i < text.length && qi < query.length; i++) {
    if (text[i] === query[qi]) {
      if (firstIdx === -1) firstIdx = i;
      if (lastIdx !== -1 && i > lastIdx + 1) gaps += i - lastIdx - 1;
      if (i === 0 || text[i - 1] === ' ' || text[i - 1] === '-' || text[i - 1] === '/') {
        wordHits++;
      }
      lastIdx = i;
      qi++;
    }
  }
  if (qi < query.length) return 0;
  const span = lastIdx - firstIdx + 1;
  return Math.max(120, 300 + wordHits * 22 - gaps * 3 - span * 0.6 - firstIdx * 0.4);
}

export class CampusHUD {
  constructor({ campusData, player, weather, audio, onStartPumpkin, onStartLouies }) {
    this.data = campusData;
    this.player = player;
    this.weather = weather;
    this.audio = audio;
    this.onStartPumpkin = onStartPumpkin;
    this.onStartLouies = onStartLouies;

    this.currentZoneId = null;
    this.currentZoneName = 'Cornell University';
    this.bannerTimeout = null;
    this.chatIdx = 0;
    this.showWaypoints = true;
    this.photoMode = false;
    this.postcardFrame = true;
    this.photoFov = 58;
    this.photoExposure = 1.08;
    this._photoSavedFov = null;
    this._photoSavedExposure = null;
    this._photoExposureManual = false;
    this._lastCamera = null;
    this._lastRenderer = null;
    this._photoToastTimer = null;
    this._hintIdleTimer = null;
    this._hintStripHovered = false;
    this._hintStripFocused = false;
    this._lastZoneChatAt = 0;

    // Graphics Quality, Post-FX & McGraw Tower Chimes state
    const storedQuality = readStorage(QUALITY_KEY);
    this._storedQuality = VALID_QUALITIES.has(storedQuality) ? storedQuality : null;
    this.qualityTier = this._storedQuality || 'med';
    this._qualitySynced = false;
    const storedPostFx = readStorage(POSTFX_KEY);
    this.postFxEnabled = storedPostFx === null ? true : storedPostFx === '1';
    this._postFxSynced = false;
    this.selectedChimeId = 'alma';
    this._chimesToastTimer = null;
    this._chimesToastActive = false;
    this._chimesToastStartedAt = 0;
    this._chimesToastDuration = 7.5;
    this._lastAudioChimeStartedAt = 0;

    // Guided Campus Tour & Interactive Minimap state
    this.tourActive = false;
    this.tourIdx = 0;
    this.tourAuto = false;
    this.tourPaused = false;
    this._tourAutoElapsed = 0;
    this._tourTargetPitch = null;
    this._tourDots = [];
    this._miniHover = null;
    this._miniPulseAt = 0;

    // Full-screen Campus Map & Records modal state
    this._mapOpen = false;
    this._mapCacheCanvas = null;
    this._mapCenterX = 210;
    this._mapCenterZ = -60;
    this._mapZoom = 1.05;
    this._mapLayers = { regions: true, landmarks: true, challenges: true, lore: true, passport: true };
    this._mapRegion = 'all';
    this._mapDrag = null;
    this._mapHoverWorld = null;
    this._mapHoverLandmark = null;
    this._mapHoverPassport = null;
    this._recordsOpen = false;
    this._resetConfirmTimer = null;
    this._lastRecordsSyncAt = 0;

    // Pre-index all named OSM buildings for zero-raycast look-at nameplate & search directory
    const catLabels = {
      landmark: 'LANDMARK',
      academic: 'ACADEMIC',
      dorm: 'RESIDENCE',
      stone: 'HISTORIC',
      brick: 'HALL',
      modern: 'MODERN',
    };
    this.namedBuildings = [];
    this._allBuildingColliders = [];
    const byPrimary = new Map();
    for (const b of (this.data.buildings || [])) {
      if (!b || !b.c) continue;
      const radius = buildingRadius(b);
      this._allBuildingColliders.push({ cx: b.c[0], cz: b.c[1], radius });
      if (!b.n) continue;
      const parts = b.n.split(';').map((s) => s.trim()).filter(Boolean);
      const primary = parts[0];
      if (!primary) continue;
      const aliases = parts.slice(1);
      const styleKey = b.s || '';
      const category = catLabels[styleKey] || (styleKey ? String(styleKey).toUpperCase() : 'CAMPUS');
      const cx = b.c[0];
      const cz = b.c[1];
      this.namedBuildings.push({
        name: primary,
        cx,
        cz,
        h: b.h || 12,
        category,
      });

      const area = polygonArea(b.p);
      const prev = byPrimary.get(primary);
      if (!prev || area > prev._area || (area === prev._area && radius > prev.radius)) {
        const mergedAliases = prev
          ? [...new Set([...aliases, ...prev.aliases])]
          : aliases;
        const zone = zoneAt(cx, cz);
        const region = zone?.name || 'Cornell Campus';
        const filterCat = (styleKey === 'stone' || styleKey === 'brick')
          ? 'historic'
          : (SEARCH_CATEGORIES.includes(styleKey) ? styleKey : 'academic');
        const nameLower = primary.toLowerCase();
        const words = nameLower.split(/[^a-z0-9]+/).filter(Boolean);
        byPrimary.set(primary, {
          name: primary,
          rawName: b.n,
          aliases: mergedAliases,
          cx,
          cz,
          h: b.h || 12,
          radius,
          styleKey,
          filterCat,
          category,
          region,
          zoneId: zone?.id || 'cornell',
          regionGroup: regionForZoneId(zone?.id || 'cornell', cx, cz),
          nameLower,
          words,
          initials: words.map((w) => w[0]).join(''),
          aliasesLower: mergedAliases.map((a) => a.toLowerCase()),
          metaLower: `${region} ${category} ${filterCat} ${styleKey}`.toLowerCase(),
          notesLower: '',
          catalog: null,
          _area: area,
        });
      } else if (aliases.length) {
        for (const a of aliases) {
          if (!prev.aliases.includes(a)) {
            prev.aliases.push(a);
            prev.aliasesLower.push(a.toLowerCase());
          }
        }
      }
    }
    this.buildingIndex = [...byPrimary.values()].sort((a, b) => a.name.localeCompare(b.name));
    this._catalogPromise = null;
    this._catalogLoaded = false;
    this._searchOpen = false;
    this._searchCategory = 'all';
    this._searchRegion = 'all';
    this._searchMatches = [];
    this._searchActiveIdx = 0;
    this._camPos = new THREE.Vector3();
    this._camDir = new THREE.Vector3();
    this._toBldg = new THREE.Vector3();
    this._wpScratch = new THREE.Vector3();
    this._lookAtFrame = 0;
    this.currentLookAtBuilding = null;
    this._lastLookAtName = '';
    this._lastLookAtMeta = '';
    this._lookAtLostAt = 0;
    this._lookAtPill = document.getElementById('lookat-pill');
    this._lookAtNameEl = document.getElementById('lookat-name');
    this._lookAtMetaEl = document.getElementById('lookat-meta');

    this._cacheDom();
    this.discoveredZones = this._loadDiscoveredZones();
    this._discoveryTimer = null;
    this.passportStamps = this._loadPassportStamps();
    this._passportToastTimer = null;
    this._passportFrame = 0;
    this._passportInitialized = false;
    this._passportOpen = false;
    this._settingsOpen = false;
    this._regionEnterTimer = null;
    const savedPhotoFilter = readStorage(PHOTO_FILTER_KEY);
    this.photoFilter = VALID_PHOTO_FILTERS.has(savedPhotoFilter) ? savedPhotoFilter : 'natural';
    const savedPhotoVignette = readStorage(PHOTO_VIGNETTE_KEY);
    this.photoVignette = savedPhotoVignette === null ? true : savedPhotoVignette === '1';
    this.photoGrid = readStorage(PHOTO_GRID_KEY) === '1';
    this._photoUiHidden = false;
    this._photoHideHintTimer = null;
    this._mapHoverChallenge = null;
    this._mapHoverEgg = null;
    this._gpsX = NaN;
    this._gpsZ = NaN;
    this._initCompass();
    this._initTelemetry();
    this._updateRegionsPill();
    this._updatePassportPill();

    // Waypoint DOM elements
    this.waypointsLayer = document.getElementById('waypoints-layer');
    this.staticWaypoints = [
      { label: 'McGraw Tower · 173 ft', pos: new THREE.Vector3(-36.35, 34, 47.79) },
      { label: "Louie's Lunch · Since 1918", pos: new THREE.Vector3(248, 8, -515) },
      { label: 'Gates Hall · CIS', pos: new THREE.Vector3(289, 18, 335) },
      { label: 'Bradfield Weather Machine', pos: new THREE.Vector3(726, 46, 18) },
      { label: 'Schoellkopf Field', pos: new THREE.Vector3(505, 10, 431) },
      { label: 'Libe Slope Sunset', pos: new THREE.Vector3(-155, 4, 65) },
    ];
    this.wpPills = [];

    this._lastFlyoverActive = null;
    this._lastFlyoverChapterTitle = null;
    this._lastFlyoverProgress = null;
    this._defaultFlyoverText = this._el.flyoverText?.textContent || 'Cinematic Campus Reel';
    this._lastCamMode = null;
    this._lastEmoteActive = null;
    this._lastEmoteAvail = null;
    this._lastOutfit = null;
    this._ftVisible = null;
    this._ftBoosting = false;
    this._ftBraking = false;
    this._activeSeason = 'autumn';
    this._hintsDismissed = readStorage(HINTS_DISMISSED_KEY) === '1';
    this._bootReady = false;

    this._initMinimap();
    this._initCampusMap();
    this._initTourDots();
    this._bindUI();
    this._syncQuickHintsUI();
    this.setPhotoFilter(this.photoFilter, { persist: false });
    this.setPhotoVignette(this.photoVignette, { persist: false });
    this.setPhotoGrid(this.photoGrid, { persist: false });
    this._syncQualityUI(this.qualityTier);
    this._syncTimeOfDayUI(false);
    this._syncCameraModeUI();
    this._syncEmoteUI();
    this._syncOutfitUI();
    this._syncRecordsPill();
    this._startAmbientChat();
    this.updateEggCount(0, CORNELL_EASTER_EGGS.length);
  }

  _cacheDom() {
    const byId = (id) => document.getElementById(id);
    this._el = {
      locCard: byId('loc-card'),
      campusChat: byId('campus-chat'),
      locTitle: byId('loc-title'),
      locSub: byId('loc-sub'),
      locTime: byId('loc-time'),
      locGps: byId('loc-gps'),
      envPill: byId('loc-env-pill'),
      regionsPill: byId('loc-regions-pill'),
      recordsPill: byId('loc-records-pill'),
      passportPill: byId('loc-passport-pill'),
      passportToast: byId('passport-toast'),
      passportToastCode: byId('passport-toast-code'),
      passportToastKicker: byId('passport-toast-kicker'),
      passportToastTitle: byId('passport-toast-title'),
      passportToastSub: byId('passport-toast-sub'),
      passportToastFill: byId('passport-toast-fill'),
      passportModal: byId('passport-modal'),
      passportClose: byId('passport-close'),
      passportProgressLabel: byId('passport-progress-label'),
      passportProgressFill: byId('passport-progress-fill'),
      passportGrid: byId('passport-grid'),
      exportPassportBtn: byId('btn-export-passport'),
      todSlider: byId('tod-slider'),
      todReadout: byId('tod-readout'),
      mapModal: byId('teleport-modal'),
      mapViewport: byId('campus-map-viewport'),
      mapCanvas: byId('campus-map-canvas'),
      mapHover: byId('campus-map-hover'),
      mapTip: byId('campus-map-tip'),
      mapTipKicker: byId('campus-map-tip')?.querySelector('.map-pin-tip-kicker') || null,
      mapTipTitle: byId('campus-map-tip')?.querySelector('.map-pin-tip-title') || null,
      mapTipMeta: byId('campus-map-tip')?.querySelector('.map-pin-tip-meta') || null,
      mapDiscLabel: byId('map-discovery-label'),
      mapDiscFill: byId('map-discovery-fill'),
      mapPassportLabel: byId('map-passport-label'),
      mapPassportFill: byId('map-passport-fill'),
      mapNextStampBtn: byId('btn-map-next-stamp'),
      mapOpenPassportBtn: byId('btn-map-open-passport'),
      mapRegionFilters: byId('map-region-filters'),
      mapTpCount: byId('map-tp-count'),
      mapPrecincts: byId('map-precincts'),
      recordsModal: byId('records-modal'),
      recordsClose: byId('records-close'),
      recordsKpis: byId('records-kpis'),
      recordsBadges: byId('records-badges'),
      recordsSignature: byId('records-signature'),
      recordsChallenges: byId('records-challenges'),
      resetProgressBtn: byId('btn-reset-progress'),
      missionCard: byId('mission-card'),
      missionKicker: byId('mission-kicker'),
      missionBig: byId('mission-big').firstChild,
      missionUnit: byId('mission-unit'),
      missionSub: byId('mission-sub'),
      alertWrap: byId('alert-bar-wrap'),
      alertBar: byId('alert-bar'),
      compassTape: byId('compass-tape'),
      compassHeading: byId('compass-heading'),
      pipMcgraw: byId('compass-pip-mcgraw'),
      pipMission: byId('compass-pip-mission'),
      minimapN: byId('minimap-n'),
      minimapHint: byId('minimap-hint'),
      tourBtn: byId('btn-tour'),
      photoBtn: byId('btn-photo'),
      postFxBtn: byId('btn-postfx'),
      postFxPill: byId('postfx-pill'),
      photoPostFxBtn: byId('btn-photo-postfx'),
      photoVignetteBtn: byId('btn-photo-vignette'),
      photoGridBtn: byId('btn-photo-grid'),
      photoBar: byId('photo-bar'),
      photoStatusPill: byId('photo-status-pill'),
      photoStFilter: byId('photo-st-filter'),
      photoStFov: byId('photo-st-fov'),
      photoStExp: byId('photo-st-exp'),
      photoToast: byId('photo-toast'),
      photoHideUiBtn: byId('btn-photo-hide-ui'),
      photoHideHint: byId('photo-hide-hint'),
      photoFov: byId('photo-fov'),
      photoFovVal: byId('photo-fov-val'),
      photoExposure: byId('photo-exposure'),
      photoExposureVal: byId('photo-exposure-val'),
      photoResetBtn: byId('btn-photo-reset'),
      flyoverBtn: byId('btn-flyover'),
      flyoverMenuBtn: byId('btn-flyover-menu'),
      flyoverPill: byId('flyover-pill'),
      flyoverText: byId('flyover-pill')?.querySelector('.flyover-text') || null,
      flyoverExitBtn: byId('btn-flyover-exit'),
      quickControls: byId('quick-controls'),
      camModeBtn: byId('btn-camera-mode'),
      camModeVal: byId('cam-mode-val'),
      emoteWaveBtn: byId('btn-emote-wave'),
      emoteCheerBtn: byId('btn-emote-cheer'),
      outfitQuickBtn: byId('btn-outfit-quick'),
      outfitModeVal: byId('outfit-mode-val'),
      helpQuickBtn: byId('btn-help-quick'),
      quickHintStrip: byId('quick-hint-strip'),
      hintDismissBtn: byId('btn-hint-dismiss'),
      quickHintsBtn: byId('btn-quick-hints'),
      helpHintsBtn: byId('btn-help-hints'),
      interactPrompt: byId('interact-prompt'),
      tourCard: byId('tour-card'),
      tourStep: byId('tour-step'),
      tourDots: byId('tour-dots'),
      tourTitle: byId('tour-title'),
      tourMeta: byId('tour-meta'),
      tourStory: byId('tour-story'),
      tourProgressFill: byId('tour-progress-fill'),
      tourAutoBtn: byId('btn-tour-auto'),
      toast: byId('discovery-toast'),
      toastTitle: byId('discovery-title'),
      toastSub: byId('discovery-sub'),
      toastFill: byId('discovery-fill'),
      telBadge: byId('telemetry-badge'),
      telBtn: byId('btn-telemetry'),
      telQuality: byId('tel-quality'),
      telPostFx: byId('tel-postfx'),
      telFps: byId('tel-fps'),
      telMs: byId('tel-ms'),
      telDraws: byId('tel-draws'),
      telTris: byId('tel-tris'),
      telAgl: byId('tel-agl'),
      telMsl: byId('tel-msl'),
      ftPill: byId('flight-telemetry-pill'),
      ftMode: byId('ft-mode'),
      ftMph: byId('ft-mph'),
      ftBarFill: byId('ft-bar-fill'),
      ftAlt: byId('ft-alt'),
      ftAux: byId('ft-aux'),
      ftGearLbl: byId('ft-gear-lbl'),
      ftGear: byId('ft-gear'),
      chimesStatus: byId('chimes-now-playing'),
      chimesToast: byId('chimes-toast'),
      chimesToastTitle: byId('chimes-toast-title'),
      chimesToastSub: byId('chimes-toast-sub'),
      chimesToastFill: byId('chimes-toast-fill'),
      settingsBtn: byId('btn-settings'),
      settingsDrawer: byId('settings-drawer'),
      settingsWrap: byId('settings-wrap'),
      returnArtsQuadBtn: byId('btn-return-arts-quad'),
      searchBtn: byId('btn-search'),
      searchMenuBtn: byId('btn-search-menu'),
      searchModal: byId('search-modal'),
      searchTitle: byId('search-modal-title'),
      searchCount: byId('search-count'),
      searchClose: byId('search-close'),
      searchInput: byId('building-search-input'),
      searchClear: byId('building-search-clear'),
      searchFilters: byId('search-filters'),
      searchRegionFilters: byId('search-region-filters'),
      searchResults: byId('search-results'),
      searchDetail: byId('search-detail'),
    };
    this._textCache = {};
    this._styleCache = {};
  }

  _setText(key, value) {
    if (this._textCache[key] === value) return;
    this._textCache[key] = value;
    this._el[key].textContent = value;
  }

  _setStyle(key, prop, value) {
    const cached = this._styleCache[key] || (this._styleCache[key] = {});
    if (cached[prop] === value) return;
    cached[prop] = value;
    this._el[key].style[prop] = value;
  }

  _setButtonLabel(btn, text) {
    if (!btn) return;
    const lbl = btn.querySelector('.set-action-label');
    (lbl || btn).textContent = text;
  }

  _setSettingsOpen(open) {
    const next = Boolean(open);
    const { settingsDrawer, settingsBtn } = this._el;
    this._settingsOpen = next;
    if (!next) this._blurInsideModal(settingsDrawer);
    if (next) this._clearPassportToast();
    if (settingsDrawer) {
      settingsDrawer.classList.toggle('open', next);
      settingsDrawer.setAttribute('aria-hidden', String(!next));
      settingsDrawer.inert = !next;
    }
    settingsBtn?.classList.toggle('open', next);
    settingsBtn?.setAttribute('aria-expanded', String(next));
    document.body.classList.toggle('settings-open', next);
    this._syncHudAnchors();
  }

  _initCompass() {
    const labels = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    const frag = document.createDocumentFragment();
    for (let deg = COMPASS_TAPE_START; deg <= COMPASS_TAPE_START + COMPASS_TAPE_DEG; deg += 15) {
      const label = labels[(deg + 360) % 360];
      const tick = document.createElement('span');
      tick.className = `compass-tick${label ? ' major' : ''}${label === 'N' ? ' north' : ''}`;
      tick.style.left = `${((deg - COMPASS_TAPE_START) / COMPASS_TAPE_DEG) * 100}%`;
      if (label) tick.dataset.label = label;
      frag.appendChild(tick);
    }
    this._el.compassTape.style.width = `${(COMPASS_TAPE_DEG / COMPASS_SPAN) * 100}%`;
    this._el.compassTape.appendChild(frag);
    this._lastHeading = NaN;
    this._lastCamYaw = NaN;
  }

  _updateCompass(camera, activeMissionWp) {
    camera.getWorldDirection(this._camDir);
    const heading = (Math.atan2(this._camDir.x, -this._camDir.z) * RAD2DEG + 360) % 360;
    if (!(Math.abs(heading - this._lastHeading) < 0.02)) {
      this._lastHeading = heading;
      const pct = ((heading - COMPASS_TAPE_START) / COMPASS_TAPE_DEG) * 100;
      this._el.compassTape.style.transform = `translate3d(${-pct.toFixed(3)}%, 0, 0)`;
      const deg = Math.round(heading) % 360;
      const cardinal = COMPASS_8[Math.round(deg / 45) % 8];
      this._setText('compassHeading', `${cardinal} ${String(deg).padStart(3, '0')}°`);
    }

    this._placePip('pipMcgraw', camera, heading, MCGRAW_X, MCGRAW_Z);
    if (activeMissionWp) {
      this._placePip('pipMission', camera, heading, activeMissionWp.pos.x, activeMissionWp.pos.z);
    }
    this._setStyle('pipMission', 'display', activeMissionWp ? '' : 'none');

    const yaw = this.player.camYaw;
    if (yaw !== this._lastCamYaw) {
      this._lastCamYaw = yaw;
      const a = yaw.toFixed(4);
      this._el.minimapN.style.transform =
        `translate(-50%, -50%) rotate(${a}rad) translateY(calc(-1 * var(--minimap-n-r))) rotate(${-a}rad)`;
    }
  }

  _placePip(key, camera, heading, x, z) {
    const bearing = Math.atan2(x - camera.position.x, camera.position.z - z) * RAD2DEG;
    const rel = ((bearing - heading + 540) % 360) - 180;
    const shown = Math.max(-COMPASS_PIP_LIMIT, Math.min(COMPASS_PIP_LIMIT, rel));
    this._setStyle(key, 'transform', `translate3d(${((shown / COMPASS_SPAN) * 100).toFixed(2)}%, 0, 0)`);
    this._setStyle(key, 'opacity', shown === rel ? '1' : '0.6');
  }

  _loadDiscoveredZones() {
    try {
      const ids = JSON.parse(readStorage(DISCOVERED_KEY) || '[]');
      return new Set(CAMPUS_ZONES.filter((z) => ids.includes(z.id)).map((z) => z.id));
    } catch {
      return new Set();
    }
  }

  _discoverZone(zone, silent) {
    if (zone.id === DEFAULT_ZONE.id || this.discoveredZones.has(zone.id)) return;
    this.discoveredZones.add(zone.id);
    writeStorage(DISCOVERED_KEY, JSON.stringify([...this.discoveredZones]));
    this._updateRegionsPill();
    this._syncTeleportBadges();
    if (!silent) this._showDiscoveryToast(zone);
  }

  _updateRegionsPill() {
    const found = this.discoveredZones.size;
    const total = CAMPUS_ZONES.length;
    const text = `REGIONS ${found}/${total}`;
    this._setText('regionsPill', text);
    this._el.regionsPill?.setAttribute('data-tooltip', `Campus Map · ${found}/${total} Regions (M)`);
    this._el.regionsPill?.setAttribute('aria-label', `Regions discovered ${found} of ${total} — open Campus Map (M)`);
    if (this._el.mapDiscLabel) this._setText('mapDiscLabel', text);
    if (this._el.mapDiscFill) {
      this._setStyle('mapDiscFill', 'transform', `scaleX(${(found / Math.max(1, total)).toFixed(4)})`);
    }
  }

  _clearHeldMovementKeys() {
    const keys = this.player?.keys;
    if (!keys) return;
    for (const k of Object.keys(keys)) keys[k] = false;
  }

  _focusModalClose(modal) {
    modal?.querySelector('.modal-close')?.focus({ preventScroll: true });
  }

  _getActiveModal() {
    if (this._searchOpen && this._el.searchModal) return this._el.searchModal;
    if (this._mapOpen && this._el.mapModal) return this._el.mapModal;
    if (this._recordsOpen && this._el.recordsModal) return this._el.recordsModal;
    if (this._passportOpen && this._el.passportModal) return this._el.passportModal;
    const eggs = document.getElementById('eggs-modal');
    if (eggs && eggs.style.display && eggs.style.display !== 'none') return eggs;
    const help = document.getElementById('help-modal');
    if (help && help.style.display && help.style.display !== 'none') return help;
    return null;
  }

  _getModalFocusables(modal) {
    if (!modal) return [];
    const nodes = modal.querySelectorAll(
      'button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    const out = [];
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (el.hidden || el.getAttribute('aria-hidden') === 'true' || el.closest('[inert]')) continue;
      const style = window.getComputedStyle ? window.getComputedStyle(el) : null;
      if (style && (style.display === 'none' || style.visibility === 'hidden')) continue;
      if (typeof el.getBoundingClientRect === 'function') {
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
      }
      out.push(el);
    }
    return out;
  }

  _trapModalTab(e, modal) {
    if (e.key !== 'Tab' || e.metaKey || e.ctrlKey || e.altKey || !modal) return false;
    const focusables = this._getModalFocusables(modal);
    if (!focusables.length) {
      e.preventDefault();
      return true;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (!modal.contains(active)) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus({ preventScroll: true });
      return true;
    }
    if (e.shiftKey) {
      if (active === first || active === modal) {
        e.preventDefault();
        last.focus({ preventScroll: true });
        return true;
      }
    } else if (active === last) {
      e.preventDefault();
      first.focus({ preventScroll: true });
      return true;
    }
    return false;
  }

  _captureModalReturnFocus(modal, trigger = null) {
    if (this._modalReturnFocus && this._modalReturnFocus.isConnected && !this._modalReturnFocus.closest?.('.modal-backdrop')) {
      return;
    }
    const candidate = trigger || document.activeElement;
    if (
      candidate &&
      candidate !== document.body &&
      candidate !== document.documentElement &&
      candidate.isConnected &&
      (!modal || !modal.contains(candidate)) &&
      !candidate.closest?.('.modal-backdrop')
    ) {
      this._modalReturnFocus = candidate;
    } else {
      this._modalReturnFocus = null;
    }
  }

  _restoreModalFocus() {
    const ret = this._modalReturnFocus;
    this._modalReturnFocus = null;
    if (
      !ret ||
      !ret.isConnected ||
      ret === document.body ||
      ret.disabled ||
      ret.hidden ||
      ret.closest?.('[inert]') ||
      ret.closest?.('[aria-hidden="true"]') ||
      typeof ret.focus !== 'function'
    ) {
      return;
    }
    if (typeof ret.getBoundingClientRect === 'function') {
      const r = ret.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
    }
    ret.focus({ preventScroll: true });
  }

  _blurInsideModal(modal) {
    if (
      modal &&
      document.activeElement &&
      modal.contains(document.activeElement) &&
      typeof document.activeElement.blur === 'function'
    ) {
      document.activeElement.blur();
    }
  }

  _hasOpenModalOrSettings() {
    if (this._settingsOpen) return true;
    return Boolean(this._getActiveModal());
  }

  _closeAllModals(except = null) {
    const restore = except === null;
    this._setSettingsOpen(false);
    if (except !== 'search') this.closeSearchPalette({ restoreFocus: false });
    if (except !== 'map') this.closeCampusMap({ restoreFocus: false });
    if (except !== 'records') this.closeRecordsModal({ restoreFocus: false });
    if (except !== 'passport') this.closePassportModal({ restoreFocus: false });
    if (except !== 'eggs') this.closeEggsModal({ restoreFocus: false });
    if (except !== 'help') {
      const m = document.getElementById('help-modal');
      if (m && m.style.display === 'flex') {
        this._toggleHelpModal(false, null, { restoreFocus: false });
      } else if (m) {
        this._blurInsideModal(m);
        m.style.display = 'none';
      }
    }
    if (restore) this._restoreModalFocus();
  }

  _syncTimeOfDayUI(fromSlider = false) {
    const state = this.weather.getState();
    const hours = typeof this.weather.getTimeOfDay === 'function' ? this.weather.getTimeOfDay() : 18.75;
    const label = typeof this.weather.getTimeLabel === 'function'
      ? this.weather.getTimeLabel()
      : (state.timePreset || 'sunset').toUpperCase();

    if (!fromSlider && this._el.todSlider) {
      this._el.todSlider.value = hours.toFixed(2);
    }
    if (this._el.todReadout) {
      this._setText('todReadout', `${state.clock} · ${label}`);
    }
    document.querySelectorAll('[data-time]').forEach((b) => {
      const active = b.dataset.time === state.timePreset;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('[data-tod-hour]').forEach((b) => {
      const h = parseFloat(b.dataset.todHour);
      b.classList.toggle('active', Number.isFinite(h) && Math.abs(hours - h) < 0.35);
    });
    this._setText('locTime', state.clock);
    this._updateEnvPill();
  }

  _showDiscoveryToast(zone) {
    if (this.photoMode) return;
    const { toast, toastFill } = this._el;
    const found = this.discoveredZones.size;
    const total = CAMPUS_ZONES.length;
    this._setText('toastTitle', zone.name);
    this._setText('toastSub', `${found}/${total} CORNELL REGIONS`);
    toastFill.style.transition = 'none';
    toastFill.style.transform = `scaleX(${(found - 1) / total})`;
    void toastFill.offsetWidth;
    toastFill.style.transition = '';
    toastFill.style.transform = `scaleX(${found / total})`;
    toast.classList.add('show');
    clearTimeout(this._discoveryTimer);
    this._discoveryTimer = setTimeout(() => toast.classList.remove('show'), 3600);
  }

  _syncTeleportBadges() {
    for (const { btn, zoneId } of this._teleportSpots || []) {
      btn.classList.toggle('discovered', this.discoveredZones.has(zoneId));
    }
  }

  _initTelemetry() {
    this._perfMs = 0;
    this._telemetryAt = 0;
    this._lastTelPostFxActive = null;
    this.setTelemetry(readStorage(TELEMETRY_KEY) === '1', false);

    // Cards grow dynamically with alert bars and wrapped text, so sibling panels track their bottom edges
    if (typeof ResizeObserver !== 'undefined') {
      const { missionCard, telBadge, chimesToast, locCard, campusChat } = this._el;
      if (missionCard && (telBadge || chimesToast)) {
        new ResizeObserver(() => this._syncHudAnchors()).observe(missionCard);
      }
      if (telBadge && chimesToast) {
        new ResizeObserver(() => this._syncHudAnchors()).observe(telBadge);
      }
      if (locCard && campusChat) {
        new ResizeObserver(() => this._syncHudAnchors()).observe(locCard);
      }
      const { tourCard, photoBar, photoToast } = this._el;
      if (tourCard) new ResizeObserver(() => this._syncTourAnchor()).observe(tourCard);
      if (photoBar && photoToast) {
        new ResizeObserver(() => {
          if (photoBar.offsetHeight > 0) {
            photoToast.style.setProperty('--photo-bar-h', `${photoBar.offsetHeight}px`);
          }
        }).observe(photoBar);
      }
    }
    this._syncHudAnchors();
    const onViewportResize = () => {
      this._syncHudAnchors();
      this._syncTourAnchor();
    };
    window.addEventListener('resize', onViewportResize);
    window.addEventListener('orientationchange', onViewportResize);
  }

  _syncTourAnchor() {
    const card = this._el.tourCard;
    if (!card || card.offsetHeight === 0) return;
    const top = Math.ceil(window.innerHeight - card.getBoundingClientRect().top);
    document.body.style.setProperty('--tour-top', `${top}px`);
  }

  _syncHudAnchors() {
    const { missionCard, telBadge, chimesToast, locCard, campusChat, flyoverPill } = this._el;
    if (missionCard && missionCard.offsetHeight > 0) {
      const mBottom = `${Math.ceil(missionCard.getBoundingClientRect().bottom)}px`;
      document.body.style.setProperty('--mission-bottom', mBottom);
      if (telBadge) telBadge.style.setProperty('--mission-bottom', mBottom);
      if (chimesToast) chimesToast.style.setProperty('--mission-bottom', mBottom);
    }
    if (telBadge && telBadge.offsetHeight > 0) {
      const tBottom = `${Math.ceil(telBadge.getBoundingClientRect().bottom)}px`;
      document.body.style.setProperty('--telemetry-bottom', tBottom);
      chimesToast?.style.setProperty('--telemetry-bottom', tBottom);
    }
    if (locCard && locCard.offsetHeight > 0) {
      const lBottom = `${Math.ceil(locCard.getBoundingClientRect().bottom)}px`;
      document.body.style.setProperty('--loc-bottom', lBottom);
      campusChat?.style.setProperty('--loc-bottom', lBottom);
      chimesToast?.style.setProperty('--loc-bottom', lBottom);
      flyoverPill?.style.setProperty('--loc-bottom', lBottom);
    }
  }

  _syncChimesAnchor() {
    this._syncHudAnchors();
  }

  setTelemetry(on, persist = true) {
    this.showTelemetry = on;
    this._perfMs = 0;
    this._telemetryAt = 0;
    this._el.telBadge.style.display = on ? '' : 'none';
    document.body.classList.toggle('telemetry-open', Boolean(on));
    this._syncHudAnchors();
    this._setButtonLabel(this._el.telBtn, on ? 'Telemetry: ON' : 'Telemetry: OFF');
    this._el.telBtn.setAttribute('aria-pressed', String(on));
    if (persist) writeStorage(TELEMETRY_KEY, on ? '1' : '0');
  }

  _syncQualityUI(tier) {
    const norm = VALID_QUALITIES.has(tier) ? tier : 'med';
    this.qualityTier = norm;
    document.querySelectorAll('[data-quality]').forEach((b) => {
      const active = b.dataset.quality === norm;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    if (this._el.telQuality) {
      this._setText('telQuality', norm.toUpperCase());
      this._el.telQuality.classList.toggle('tier-high', norm === 'high');
      this._el.telQuality.classList.toggle('tier-med', norm === 'med');
      this._el.telQuality.classList.toggle('tier-eco', norm === 'eco');
    }
    this._syncPostFxUI();
  }

  _syncPostFxUI(runtimeActive = null) {
    if (this._postFxSynced && typeof window.__CORNELL__?.isPostFxEnabled === 'function') {
      this.postFxEnabled = Boolean(window.__CORNELL__.isPostFxEnabled());
    }
    const isEco = this.qualityTier === 'eco';
    const effectiveOn = typeof runtimeActive === 'boolean'
      ? (!isEco && runtimeActive)
      : (!isEco && this.postFxEnabled);
    this._lastTelPostFxActive = effectiveOn;
    const ecoTitle = this.postFxEnabled
      ? 'Disabled in ECO quality (saved: ON — switch to MED/HIGH to restore)'
      : 'Disabled in ECO quality (saved: OFF)';

    const btn = this._el.postFxBtn;
    if (btn) {
      this._setButtonLabel(
        btn,
        isEco
          ? 'Bloom / Post-FX: ECO OFF'
          : (this.postFxEnabled ? 'Bloom / Post-FX: ON' : 'Bloom / Post-FX: OFF')
      );
      if (this._el.postFxPill) {
        this._setText('postFxPill', isEco ? 'ECO' : (this.postFxEnabled ? 'HDR' : 'OFF'));
      }
      btn.classList.toggle('active', effectiveOn);
      btn.classList.toggle('eco-override', isEco);
      btn.setAttribute('aria-pressed', String(effectiveOn));
      btn.title = isEco ? ecoTitle : 'Toggle HDR Bloom & Post-FX';
    }

    const telFx = this._el.telPostFx;
    if (telFx) {
      const fxLabel = isEco ? 'ECO OFF' : (effectiveOn ? 'HDR' : 'FX OFF');
      this._setText('telPostFx', fxLabel);
      telFx.classList.toggle('fx-on', effectiveOn);
      telFx.classList.toggle('fx-off', !isEco && !effectiveOn);
      telFx.classList.toggle('fx-eco', isEco);
    }

    const photoBtn = this._el.photoPostFxBtn;
    if (photoBtn) {
      photoBtn.textContent = isEco
        ? 'BLOOM: ECO OFF'
        : (this.postFxEnabled ? 'BLOOM: ON' : 'BLOOM: OFF');
      photoBtn.classList.toggle('active', effectiveOn);
      photoBtn.classList.toggle('eco-override', isEco);
      photoBtn.setAttribute('aria-pressed', String(effectiveOn));
      photoBtn.title = isEco ? ecoTitle : 'Toggle HDR Bloom & Post-FX';
    }
  }

  setPostFx(enabled, { persist = true, announce = true } = {}) {
    const next = Boolean(enabled);
    this.postFxEnabled = next;
    if (typeof window.__CORNELL__?.setPostFxEnabled === 'function') {
      window.__CORNELL__.setPostFxEnabled(next);
      this._postFxSynced = true;
    }
    this._syncPostFxUI();
    if (persist) writeStorage(POSTFX_KEY, next ? '1' : '0');
    if (announce) {
      const msg = this.qualityTier === 'eco'
        ? `Bloom / Post-FX preference saved as ${next ? 'ON' : 'OFF'} (overridden OFF in ECO quality).`
        : `HDR Bloom / Post-FX ${next ? 'enabled' : 'disabled'}.`;
      this.addChat('GRAPHICS', msg, true);
    }
    return next;
  }

  _handlePostFxToggle(fromPhotoBar = false) {
    if (this.qualityTier === 'eco') {
      const note = 'Bloom is disabled in ECO quality — switch to MED or HIGH to enable.';
      if (fromPhotoBar) {
        const toast = document.getElementById('photo-toast');
        if (toast) {
          toast.textContent = 'BLOOM: ECO OFF — SWITCH TO MED OR HIGH';
          toast.classList.add('show');
          clearTimeout(this._photoToastTimer);
          this._photoToastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
        }
      } else {
        this.addChat('GRAPHICS', note, true);
      }
      this._syncPostFxUI();
      return;
    }
    this.setPostFx(!this.postFxEnabled, { persist: true, announce: !fromPhotoBar });
  }

  setQualityPreset(tier, { persist = true, announce = true } = {}) {
    const norm = VALID_QUALITIES.has(tier) ? tier : null;
    if (!norm) return this.qualityTier;
    const applied = window.__CORNELL__?.setQuality?.(norm) || norm;
    this._syncQualityUI(applied);
    if (persist) writeStorage(QUALITY_KEY, applied);
    if (announce) {
      const labels = {
        high: 'HIGH (full resolution & draw distance)',
        med: 'MED (balanced campus performance)',
        eco: 'ECO (lighter pixel ratio & weather)',
      };
      this.addChat('GRAPHICS', `Quality preset set to ${labels[applied] || applied.toUpperCase()}.`, true);
    }
    return applied;
  }

  _syncChimesUI(id) {
    const song = CHIMES_SONGS[id] || CHIMES_SONGS.alma;
    this.selectedChimeId = song.id;
    document.querySelectorAll('[data-chime]').forEach((b) => {
      const active = b.dataset.chime === song.id;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    if (this._el.chimesStatus) {
      this._setText('chimesStatus', `${song.label} · Press H to ring`);
    }
  }

  _chimesDurationSec(song) {
    if (!song || !Array.isArray(song.notes) || song.notes.length === 0) return 7.5;
    let total = 0;
    for (let i = 0; i < song.notes.length; i++) {
      total += Number(song.notes[i]?.dur) || 0.35;
    }
    return Math.max(5.5, Math.min(16, total + 1.0));
  }

  _formatChimesSub(subText) {
    if (subText) return subText;
    const pos = this.player?.pos;
    if (pos && Number.isFinite(pos.x) && Number.isFinite(pos.z)) {
      const dist = Math.round(Math.hypot(pos.x - MCGRAW_X, pos.z - MCGRAW_Z));
      if (dist >= 35) return `McGraw Tower · ${dist} m · 21-Bell Carillon`;
    }
    return 'McGraw Tower · 21-Bell Carillon';
  }

  showChimesToast(title, durationSec = 7.5, subText) {
    const toast = this._el.chimesToast;
    if (!toast) return;
    this._syncChimesAnchor();
    const dur = (Number.isFinite(durationSec) && durationSec > 0.5) ? durationSec : 7.5;
    this._setText('chimesToastTitle', title || "Far Above Cayuga's Waters");
    this._setText('chimesToastSub', this._formatChimesSub(subText));
    if (this._el.chimesToastFill) {
      this._setStyle('chimesToastFill', 'transform', 'scaleX(0)');
    }
    this._chimesToastActive = true;
    this._chimesToastStartedAt = performance.now();
    this._chimesToastDuration = dur;
    toast.classList.add('show');
    clearTimeout(this._chimesToastTimer);
    this._chimesToastTimer = setTimeout(() => this.hideChimesToast(), Math.round(dur * 1000));
  }

  hideChimesToast() {
    clearTimeout(this._chimesToastTimer);
    this._chimesToastTimer = null;
    this._chimesToastActive = false;
    this._el.chimesToast?.classList.remove('show');
  }

  playSelectedChimes(id = this.selectedChimeId, { announce = false } = {}) {
    const song = CHIMES_SONGS[id] || CHIMES_SONGS.alma;
    this._syncChimesUI(song.id);
    this.audio?.playChimes?.(song.notes);
    const activeInfo = this.audio?.getActiveChimesInfo?.();
    if (activeInfo?.startedAt) {
      this._lastAudioChimeStartedAt = activeInfo.startedAt;
    }
    this.showChimesToast(song.title, this._chimesDurationSec(song));
    if (announce) {
      this.addChat('CHIMES', `McGraw Tower ringing: ${song.title}.`, true);
    }
  }

  _updateTelemetry(perf) {
    if (!this.showTelemetry) return;
    // Gaps over 2 s are a backgrounded tab, not a slow frame
    if (perf && Number.isFinite(perf.dt) && perf.dt > 0 && perf.dt < 2) {
      const ms = perf.dt * 1000;
      const nextMs = Number.isFinite(this._perfMs) && this._perfMs > 0
        ? this._perfMs + (ms - this._perfMs) * (1 - Math.exp(-perf.dt * 3))
        : ms;
      if (Number.isFinite(nextMs) && nextMs > 0) this._perfMs = nextMs;
    }
    const now = performance.now();
    if (now - this._telemetryAt < 250) return;
    this._telemetryAt = now;

    if (Number.isFinite(this._perfMs) && this._perfMs > 0) {
      const fps = Math.round(1000 / this._perfMs);
      if (Number.isFinite(fps)) {
        this._setText('telFps', String(fps));
        this._setText('telMs', `${this._perfMs.toFixed(1)} ms`);
        this._setStyle('telFps', 'color', fps >= 50 ? '#6ee7b7' : fps >= 30 ? '#fbbf24' : 'var(--red-bright)');
      }
    }
    const render = perf?.renderer?.info?.render;
    if (render) {
      if (Number.isFinite(render.calls)) {
        this._setText('telDraws', String(Math.max(0, Math.round(render.calls))));
      }
      if (Number.isFinite(render.triangles)) {
        this._setText('telTris', formatCount(Math.max(0, Math.round(render.triangles))));
      }
    }
    const pos = this.player?.pos;
    const ground = pos && Number.isFinite(pos.x) && Number.isFinite(pos.z)
      ? this.player.terrain?.getHeight?.(pos.x, pos.z)
      : NaN;
    const agl = Number.isFinite(this.player?.altitude) ? Math.round(this.player.altitude) : 0;
    this._setText('telAgl', `${agl} m`);
    this._setText('telMsl', Number.isFinite(ground) ? `${Math.round(TERRAIN_DATUM_MSL + ground)} m MSL` : '-- m MSL');

    const liveFx = typeof window.__CORNELL__?.isPostFxActive === 'function'
      ? Boolean(window.__CORNELL__.isPostFxActive())
      : (typeof window.__CORNELL__?.isPostFxEnabled === 'function'
        ? (this.qualityTier !== 'eco' && Boolean(window.__CORNELL__.isPostFxEnabled()))
        : null);
    if (typeof liveFx === 'boolean' && liveFx !== this._lastTelPostFxActive) {
      this._syncPostFxUI(liveFx);
    }
  }

  returnToArtsQuad() {
    this._stopFlyoverIfActive();
    if (this.tourActive) this.stopTour();
    this._setSettingsOpen(false);
    this.player.teleport(ARTS_QUAD_SPAWN.x, ARTS_QUAD_SPAWN.z, ARTS_QUAD_SPAWN.yaw);
    this.player.camPitch = ARTS_QUAD_SPAWN.camPitch;
    this._miniPulseAt = performance.now();
    this.addChat('NAV', 'Returned to Arts Quad spawn.', true);
    this._el.returnArtsQuadBtn?.blur();
  }

  _bindUI() {
    // Weather buttons
    const initialWeather = this.weather?.weather || 'clear';
    document.querySelectorAll('[data-weather]').forEach((btn) => {
      const initialActive = btn.dataset.weather === initialWeather;
      btn.classList.toggle('active', initialActive);
      btn.setAttribute('aria-pressed', String(initialActive));
      btn.addEventListener('click', () => {
        const w = btn.dataset.weather;
        this.weather.setWeather(w);
        this.audio.setRainLevel(w === 'rain' ? 1 : 0);
        document.querySelectorAll('[data-weather]').forEach((b) => {
          const active = b.dataset.weather === w;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        if (w === 'winter') {
          this._activeSeason = 'winter';
        } else if (w === 'rain' || this._activeSeason === 'winter') {
          this._activeSeason = null;
        }
        document.querySelectorAll('[data-season]').forEach((b) => {
          const active = b.dataset.season === this._activeSeason;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        this._updateEnvPill();
        const msg = w === 'rain' ? 'Bradfield Weather Machine set to ITHACA RAIN'
          : w === 'winter' ? 'Bradfield Weather Machine set to ITHACA WINTER SNOW'
          : 'Clear skies over Cayuga Lake';
        this.addChat('WEATHER', msg, true);
        btn.blur();
        if (this.photoMode) {
          this._syncPhotoMoodExposure();
          const toastLbl = w === 'rain' ? 'Ithaca Rain' : w === 'winter' ? 'Winter Snow' : 'Clear Skies';
          this._showPhotoToast(`Mood: ${toastLbl}`);
        }
      });
    });

    // Ithaca Season quick-preset buttons
    document.querySelectorAll('[data-season]').forEach((btn) => {
      const initialActive = btn.dataset.season === this._activeSeason;
      btn.classList.toggle('active', initialActive);
      btn.setAttribute('aria-pressed', String(initialActive));
      btn.addEventListener('click', () => {
        this.applySeasonPreset(btn.dataset.season);
        btn.blur();
      });
    });

    // Camera Mode & Bear Emote controls (floating quick-controls + Settings drawer)
    this._el.camModeBtn?.addEventListener('click', () => {
      this.player.cycleCameraMode?.();
      this._syncCameraModeUI();
      this._el.camModeBtn.blur();
    });
    document.querySelectorAll('[data-camera-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.player.setCameraMode?.(btn.dataset.cameraMode);
        this._syncCameraModeUI();
        btn.blur();
      });
    });
    this._el.emoteWaveBtn?.addEventListener('click', () => {
      this.player.triggerEmote?.('wave');
      this._syncEmoteUI();
      this._el.emoteWaveBtn.blur();
    });
    this._el.emoteCheerBtn?.addEventListener('click', () => {
      this.player.triggerEmote?.('cheer');
      this._syncEmoteUI();
      this._el.emoteCheerBtn.blur();
    });
    this._el.outfitQuickBtn?.addEventListener('click', () => {
      const next = this.player.cycleOutfit?.();
      if (next) {
        this._syncOutfitUI();
        this._announceOutfit(next);
      }
      this._el.outfitQuickBtn.blur();
    });
    this._el.helpQuickBtn?.addEventListener('click', () => {
      this._toggleHelpModal(undefined, this._el.helpQuickBtn);
    });
    document.querySelectorAll('.hint-chip[data-hint-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.hintAction;
        if (action === 'jetpack') {
          this.player.setMode('jetpack');
          this.syncModeUI('jetpack');
        } else if (action === 'vehicles') {
          const curIdx = VEHICLE_MODES.indexOf(this.player.mode);
          const nextMode = VEHICLE_MODES[(curIdx + 1) % VEHICLE_MODES.length];
          this.player.setMode(nextMode);
          this.syncModeUI(nextMode);
        } else if (action === 'map') {
          this.openCampusMap();
        } else if (action === 'search') {
          this.openSearchPalette();
        } else if (action === 'flyover') {
          this._setSettingsOpen(false);
          this._closeAllModals();
          window.__CORNELL__?.toggleFlyover?.();
          this._syncFlyoverUI(window.__CORNELL__?.isFlyoverActive?.());
        } else if (action === 'outfit') {
          const next = this.player.cycleOutfit?.();
          if (next) {
            this._syncOutfitUI();
            this._announceOutfit(next);
          }
        } else if (action === 'photo') {
          this.togglePhotoMode(true);
        } else if (action === 'help') {
          this._toggleHelpModal(true);
        }
        btn.blur();
      });
    });
    this._el.hintDismissBtn?.addEventListener('click', () => {
      this.setQuickHintsVisible(false);
      this._el.hintDismissBtn.blur();
    });
    this._el.quickHintsBtn?.addEventListener('click', () => {
      this.setQuickHintsVisible(this._hintsDismissed);
      this._el.quickHintsBtn.blur();
    });
    this._el.helpHintsBtn?.addEventListener('click', () => {
      this.setQuickHintsVisible(this._hintsDismissed);
      this._el.helpHintsBtn.blur();
    });
    const hintStrip = this._el.quickHintStrip;
    if (hintStrip) {
      hintStrip.addEventListener('pointerenter', () => {
        this._hintStripHovered = true;
        this._wakeQuickHints({ restartTimer: false });
      });
      hintStrip.addEventListener('pointerleave', () => {
        this._hintStripHovered = false;
        this._wakeQuickHints({ restartTimer: true });
      });
      hintStrip.addEventListener('focusin', () => {
        this._hintStripFocused = true;
        this._wakeQuickHints({ restartTimer: false });
      });
      hintStrip.addEventListener('focusout', (e) => {
        if (!hintStrip.contains(e.relatedTarget)) {
          this._hintStripFocused = false;
          this._wakeQuickHints({ restartTimer: true });
        }
      });
    }
    document.getElementById('ui')?.addEventListener('click', (e) => {
      if (e.target?.closest?.('button')) {
        this._wakeQuickHints({ restartTimer: true });
      }
    });
    document.querySelectorAll('[data-emote]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.player.triggerEmote?.(btn.dataset.emote);
        this._syncEmoteUI();
        btn.blur();
      });
    });
    document.querySelectorAll('[data-outfit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.outfit;
        const prev = this.player?.outfit;
        if (this.player.setOutfit?.(id)) {
          this._syncOutfitUI();
          if (prev !== id) this._announceOutfit(id);
        }
        btn.blur();
      });
    });

    // Time preset buttons & continuous 24-hour Time-of-Day scrubber
    document.querySelectorAll('[data-time]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tm = btn.dataset.time;
        this.weather.setTimePreset(tm);
        this._syncTimeOfDayUI(false);
        btn.blur();
        if (this.photoMode) {
          this._syncPhotoMoodExposure();
          const toastLbl = tm === 'day' ? 'Daytime' : tm === 'night' ? 'Night Sky' : 'Golden Hour';
          this._showPhotoToast(`Mood: ${toastLbl}`);
        }
      });
    });
    if (this._el.todSlider) {
      this._el.todSlider.addEventListener('input', () => {
        const val = parseFloat(this._el.todSlider.value);
        if (!Number.isFinite(val)) return;
        if (typeof this.weather.setTimeOfDay === 'function') {
          this.weather.setTimeOfDay(val, { finalizeEnv: false });
        }
        this._syncTimeOfDayUI(true);
      });
      this._el.todSlider.addEventListener('change', () => {
        const val = parseFloat(this._el.todSlider.value);
        if (!Number.isFinite(val)) return;
        if (typeof this.weather.setTimeOfDay === 'function') {
          this.weather.setTimeOfDay(val, { finalizeEnv: true });
        }
        this._syncTimeOfDayUI(false);
      });
    }
    document.querySelectorAll('[data-tod-hour]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const h = parseFloat(btn.dataset.todHour);
        if (!Number.isFinite(h)) return;
        if (typeof this.weather.setTimeOfDay === 'function') {
          this.weather.setTimeOfDay(h, { finalizeEnv: true });
        }
        this._syncTimeOfDayUI(false);
        btn.blur();
      });
    });

    // Graphics Quality preset buttons & Bloom / Post-FX toggle
    this._syncQualityUI(this.qualityTier);
    document.querySelectorAll('[data-quality]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tier = btn.dataset.quality;
        this.setQualityPreset(tier, { persist: true, announce: true });
        btn.blur();
      });
    });
    this._el.postFxBtn?.addEventListener('click', () => {
      this._handlePostFxToggle(false);
      this._el.postFxBtn.blur();
    });

    // McGraw Tower Chimes song selector buttons
    this._syncChimesUI(this.selectedChimeId);
    document.querySelectorAll('[data-chime]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.chime;
        if (!CHIMES_SONGS[id]) return;
        this.playSelectedChimes(id, { announce: true });
        btn.blur();
      });
    });

    // Dock mode slots
    document.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = btn.dataset.mode;
        this.player.setMode(m);
        this.syncModeUI(m);
        btn.blur();
      });
    });

    // Pumpkin heist button
    const pumpkinBtn = document.getElementById('btn-pumpkin');
    pumpkinBtn?.addEventListener('click', () => {
      if (this.tourActive) this.stopTour();
      if (this.onStartPumpkin) this.onStartPumpkin();
      pumpkinBtn.blur();
    });

    // Guided Campus Tour buttons
    const tourBtn = document.getElementById('btn-tour');
    tourBtn?.setAttribute('aria-pressed', String(this.tourActive));
    tourBtn?.addEventListener('click', () => {
      if (this.tourActive) this.stopTour();
      else this.startTour(0);
      tourBtn.blur();
    });
    this._el.searchBtn?.setAttribute('aria-pressed', String(this._searchOpen));
    this._syncTourAutoUI();
    const tourMenuBtn = document.getElementById('btn-tour-menu');
    tourMenuBtn?.addEventListener('click', () => {
      this.startTour(0);
      tourMenuBtn.blur();
    });
    document.getElementById('btn-tour-close')?.addEventListener('click', (e) => {
      this.stopTour();
      e.currentTarget?.blur?.();
    });
    document.getElementById('btn-tour-exit')?.addEventListener('click', (e) => {
      this.stopTour();
      e.currentTarget?.blur?.();
    });
    document.getElementById('btn-tour-prev')?.addEventListener('click', (e) => {
      this.prevTourStop();
      e.currentTarget?.blur?.();
    });
    document.getElementById('btn-tour-next')?.addEventListener('click', (e) => {
      this.nextTourStop();
      e.currentTarget?.blur?.();
    });
    document.getElementById('btn-tour-auto')?.addEventListener('click', (e) => {
      this.toggleTourPause();
      e.currentTarget?.blur?.();
    });
    this._el.tourCard?.addEventListener('keydown', (e) => {
      if (!this.tourActive || this.photoMode) return;
      if (e.code === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        if (this.player?.keys) this.player.keys.ArrowLeft = false;
        this.prevTourStop();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        if (this.player?.keys) this.player.keys.ArrowRight = false;
        this.nextTourStop();
      }
    });

    // Cinematic Flyover Reel toggle & exit buttons
    this._el.flyoverBtn?.addEventListener('click', () => {
      this._setSettingsOpen(false);
      window.__CORNELL__?.toggleFlyover?.();
      this._syncFlyoverUI(window.__CORNELL__?.isFlyoverActive?.());
      this._el.flyoverBtn.blur();
    });
    this._el.flyoverMenuBtn?.addEventListener('click', () => {
      this._setSettingsOpen(false);
      window.__CORNELL__?.toggleFlyover?.();
      this._syncFlyoverUI(window.__CORNELL__?.isFlyoverActive?.());
      this._el.flyoverMenuBtn.blur();
    });
    this._el.flyoverExitBtn?.addEventListener('click', () => {
      window.__CORNELL__?.stopFlyover?.();
      this._syncFlyoverUI(window.__CORNELL__?.isFlyoverActive?.());
      this._el.flyoverExitBtn.blur();
    });

    // Top-right Settings drawer toggle
    const { settingsBtn, settingsWrap } = this._el;
    settingsBtn.addEventListener('click', () => {
      this._setSettingsOpen(!this._settingsOpen);
      settingsBtn.blur();
    });
    document.addEventListener('pointerdown', (e) => {
      if (this._settingsOpen && !settingsWrap.contains(e.target)) {
        this._setSettingsOpen(false);
      }
    });

    // Telemetry badge toggle
    this._el.telBtn.addEventListener('click', () => {
      this.setTelemetry(!this.showTelemetry);
      this._el.telBtn.blur();
    });

    // Sound toggle
    const soundBtn = document.getElementById('btn-sound');
    if (soundBtn) {
      const soundOn = this.audio?.enabled !== false;
      soundBtn.classList.toggle('active', soundOn);
      soundBtn.setAttribute('aria-pressed', String(soundOn));
    }
    soundBtn?.addEventListener('click', () => {
      const on = this.audio.toggle();
      this._setButtonLabel(soundBtn, on ? 'Sound Effects: ON' : 'Sound Effects: OFF');
      soundBtn.classList.toggle('active', on);
      soundBtn.setAttribute('aria-pressed', String(on));
      soundBtn.blur();
    });

    // Waypoints toggle
    const wpBtn = document.getElementById('btn-waypoints');
    if (wpBtn) {
      wpBtn.classList.toggle('active', this.showWaypoints);
      wpBtn.setAttribute('aria-pressed', String(this.showWaypoints));
    }
    wpBtn?.addEventListener('click', () => {
      this.showWaypoints = !this.showWaypoints;
      this._setButtonLabel(wpBtn, this.showWaypoints ? 'Waypoints: ON' : 'Waypoints: OFF');
      wpBtn.classList.toggle('active', this.showWaypoints);
      wpBtn.setAttribute('aria-pressed', String(this.showWaypoints));
      if (this.waypointsLayer) {
        this.waypointsLayer.style.display = this.showWaypoints ? '' : 'none';
      }
      wpBtn.blur();
    });

    // Campus Chat collapse/expand toggle
    const chatBox = document.getElementById('campus-chat');
    const chatToggle = document.getElementById('btn-chat-toggle');
    chatToggle?.addEventListener('click', () => {
      const collapsed = chatBox.classList.toggle('collapsed');
      chatToggle.textContent = collapsed ? '▸' : '▾';
      chatToggle.setAttribute('aria-expanded', String(!collapsed));
    });

    // Photo Mode buttons
    const photoBtn = document.getElementById('btn-photo');
    photoBtn?.addEventListener('click', () => {
      this.togglePhotoMode();
      photoBtn.blur();
    });
    const photoMenuBtn = document.getElementById('btn-photo-menu');
    photoMenuBtn?.addEventListener('click', () => {
      this.togglePhotoMode(true);
      photoMenuBtn.blur();
    });
    document.getElementById('btn-snap-photo')?.addEventListener('click', () => {
      this.capturePostcard();
    });
    const photoFrameBtn = document.getElementById('btn-photo-frame');
    if (photoFrameBtn) {
      photoFrameBtn.classList.toggle('active', this.postcardFrame);
      photoFrameBtn.setAttribute('aria-pressed', String(this.postcardFrame));
    }
    photoFrameBtn?.addEventListener('click', () => {
      this.postcardFrame = !this.postcardFrame;
      photoFrameBtn.textContent = this.postcardFrame ? 'POSTCARD: ON' : 'POSTCARD: OFF';
      photoFrameBtn.classList.toggle('active', this.postcardFrame);
      photoFrameBtn.setAttribute('aria-pressed', String(this.postcardFrame));
    });
    this._el.photoVignetteBtn?.addEventListener('click', () => {
      this.setPhotoVignette(!this.photoVignette);
    });
    this._el.photoGridBtn?.addEventListener('click', () => {
      this.setPhotoGrid(!this.photoGrid);
    });
    this._el.photoPostFxBtn?.addEventListener('click', () => {
      this._handlePostFxToggle(true);
    });
    this._el.photoHideUiBtn?.addEventListener('click', () => {
      this.setPhotoUiHidden(!this._photoUiHidden);
      this._el.photoHideUiBtn.blur();
    });
    window.addEventListener('mousemove', (e) => {
      if (this.photoMode && this._photoUiHidden && e.clientY >= window.innerHeight * 0.82) {
        this._showPhotoHideHint(1500);
      }
    }, { passive: true });
    document.getElementById('btn-exit-photo')?.addEventListener('click', () => {
      this.togglePhotoMode(false);
    });
    document.querySelectorAll('[data-photo-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setPhotoFilter(btn.dataset.photoFilter);
        btn.blur();
      });
    });
    this._el.photoFov?.addEventListener('input', () => {
      const val = parseFloat(this._el.photoFov.value);
      if (!Number.isFinite(val)) return;
      this.photoFov = Math.max(32, Math.min(82, Math.round(val)));
      this._syncPhotoSlidersUI();
      if (this.photoMode) {
        this._applyPhotoCameraSettings(this._lastCamera, this._lastRenderer || window.__CORNELL__?.renderer);
      }
    });
    this._el.photoExposure?.addEventListener('input', () => {
      const val = parseFloat(this._el.photoExposure.value);
      if (!Number.isFinite(val)) return;
      this._photoExposureManual = true;
      this.photoExposure = Math.max(0.65, Math.min(1.55, Number(val.toFixed(2))));
      this._syncPhotoSlidersUI();
      if (this.photoMode) {
        this._applyPhotoCameraSettings(this._lastCamera, this._lastRenderer || window.__CORNELL__?.renderer);
      }
    });
    this._el.photoResetBtn?.addEventListener('click', () => {
      this._resetPhotoControls();
      this._el.photoResetBtn.blur();
    });

    // Return to Arts Quad spawn, Ring McGraw Chimes & Louie's Run buttons inside Settings
    this._el.returnArtsQuadBtn?.addEventListener('click', () => this.returnToArtsQuad());
    document.getElementById('btn-ring-chimes')?.addEventListener('click', () => {
      this.playSelectedChimes(this.selectedChimeId, { announce: false });
    });
    document.getElementById('btn-louies-run')?.addEventListener('click', () => {
      this._setSettingsOpen(false);
      if (this.tourActive) this.stopTour();
      if (this.onStartLouies) this.onStartLouies();
    });

    // Full-Screen Interactive Campus Map / Fast-Travel modal
    const tpModal = document.getElementById('teleport-modal');
    const tpGrid = document.getElementById('teleport-grid');
    this._teleportSpots = [];
    TELEPORT_SPOTS.forEach((spot) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tp-btn';
      b.innerHTML = `<div class="tp-name">${spot.name}<span class="tp-check" title="Region discovered">✓</span></div><div class="tp-desc">${spot.desc}</div>`;
      b.addEventListener('click', () => {
        this._stopFlyoverIfActive();
        if (this.tourActive) this.stopTour();
        this.player.teleport(spot.x, spot.z, spot.yaw);
        this._miniPulseAt = performance.now();
        this.closeCampusMap();
      });
      tpGrid.appendChild(b);
      const zoneId = zoneAt(spot.x, spot.z)?.id || 'cornell';
      this._teleportSpots.push({ btn: b, zoneId, regionGroup: regionForZoneId(zoneId, spot.x, spot.z) });
    });
    this._setMapRegion(this._mapRegion, { pan: false });
    document.getElementById('btn-teleport')?.addEventListener('click', () => this.openCampusMap());
    this._el.regionsPill.addEventListener('click', () => {
      this.openCampusMap(this._el.regionsPill);
    });
    document.getElementById('teleport-close')?.addEventListener('click', () => this.closeCampusMap());

    // Challenge Records, Medals & Badges modal
    this._el.recordsPill?.addEventListener('click', () => {
      this.openRecordsModal(this._el.recordsPill);
    });
    document.getElementById('btn-records-menu')?.addEventListener('click', () => this.openRecordsModal());

    // Cornell Campus Passport Stamp Book modal
    this._el.passportPill?.addEventListener('click', () => {
      this.openPassportModal(this._el.passportPill);
    });
    document.getElementById('btn-passport-menu')?.addEventListener('click', () => this.openPassportModal());
    this._el.passportClose?.addEventListener('click', () => this.closePassportModal());
    this._el.passportModal?.addEventListener('click', (e) => {
      if (e.target === this._el.passportModal) this.closePassportModal();
    });
    this._el.exportPassportBtn?.addEventListener('click', () => this.exportPassportCard());
    this._el.recordsClose?.addEventListener('click', () => this.closeRecordsModal());
    this._el.recordsModal?.addEventListener('click', (e) => {
      if (e.target === this._el.recordsModal) this.closeRecordsModal();
    });
    this._el.resetProgressBtn?.addEventListener('click', () => {
      const btn = this._el.resetProgressBtn;
      if (!btn.classList.contains('confirming')) {
        btn.classList.add('confirming');
        btn.textContent = 'CONFIRM RESET?';
        clearTimeout(this._resetConfirmTimer);
        this._resetConfirmTimer = setTimeout(() => {
          btn.classList.remove('confirming');
          btn.textContent = 'RESET PROGRESS';
        }, 4000);
        return;
      }
      clearTimeout(this._resetConfirmTimer);
      btn.classList.remove('confirming');
      btn.textContent = 'RESET PROGRESS';
      window.__CORNELL__?.minigames?.resetProgress?.();
      this._resetPassportStamps();
      this._syncRecordsPill();
      this._renderRecordsModal();
      this.addChat('RECORDS', 'All challenge bests, medals, badges, lore, and Passport stamps reset.', true);
    });

    // Lore / Easter Eggs modal
    const eggsModal = document.getElementById('eggs-modal');
    const eggsBtn = document.getElementById('btn-eggs');
    eggsBtn?.addEventListener('click', () => {
      this.openEggsModal(eggsBtn);
    });
    document.getElementById('eggs-close')?.addEventListener('click', () => {
      this.closeEggsModal();
    });

    // Help modal
    const helpModal = document.getElementById('help-modal');
    const helpBtn = document.getElementById('btn-help');
    helpBtn?.addEventListener('click', () => {
      this._toggleHelpModal(true);
    });
    document.getElementById('help-close')?.addEventListener('click', () => {
      this._toggleHelpModal(false);
    });

    // Close modals on backdrop click
    tpModal?.addEventListener('click', (e) => { if (e.target === tpModal) this.closeCampusMap(); });
    eggsModal?.addEventListener('click', (e) => {
      if (e.target === eggsModal) this.closeEggsModal();
    });
    helpModal?.addEventListener('click', (e) => {
      if (e.target === helpModal) this._toggleHelpModal(false);
    });

    // Interactive Campus Chat input
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    chatInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        chatInput.blur();
      }
    });
    chatForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const txt = chatInput.value.trim();
      if (!txt) return;
      this.addChat('touchdown_bear', txt);
      chatInput.value = '';
      chatInput.blur();
    });

    // Building Search Command Palette triggers & local keyboard navigation
    this._bindSearchPalette();

    // Capture-phase Tour keyboard guards so Space / Left / Right never leak into player movement
    window.addEventListener('keydown', (e) => {
      if (!this.tourActive || this.photoMode || e.metaKey || e.ctrlKey || e.altKey) return;
      const activeEl = document.activeElement;
      const tag = activeEl?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space' && !this._hasOpenModalOrSettings()) {
        if (tag === 'BUTTON') return;
        e.preventDefault();
        e.stopPropagation();
        if (this.player?.keys) this.player.keys.Space = false;
        if (!e.repeat) this.toggleTourPause();
      }
    }, true);

    // Global hotkeys
    window.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (this._searchOpen) this.closeSearchPalette();
        else this.openSearchPalette();
        return;
      }
      if (e.code === 'Escape' && this.photoMode) {
        e.preventDefault();
        this.togglePhotoMode(false);
        return;
      }
      if (this._searchOpen) {
        this._handleSearchKey(e);
        return;
      }
      const activeModal = this._getActiveModal();
      if (activeModal) {
        if (e.key === 'Tab') {
          this._trapModalTab(e, activeModal);
          return;
        }
        if (e.key === 'Escape' || e.code === 'Escape') {
          e.preventDefault();
          this._closeAllModals();
          return;
        }
      }
      if (this.photoMode && e.code === 'Digit0' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const el = document.activeElement;
        // A focused FOV/Exposure slider is not text entry, so 0 still resets from there
        if (el?.tagName !== 'INPUT' || el.type === 'range') {
          e.preventDefault();
          if (!e.repeat) this._resetPhotoControls();
          return;
        }
      }
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      // Leave browser shortcuts (Cmd/Ctrl+R, F, P, T, L, M...) alone
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!this.photoMode && (
        e.key === '/' || e.key === '?' ||
        /^(Digit[1-6]|Key[FGHJKLMOPRTUVY]|Backquote)$/.test(e.code)
      )) {
        this._wakeQuickHints({ restartTimer: true });
      }
      if (e.key === '/' && !this.photoMode) {
        e.preventDefault();
        this.openSearchPalette();
        return;
      }
      if (this.photoMode && (e.code === 'Enter' || e.code === 'Space')) {
        if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
        e.preventDefault();
        this.capturePostcard();
        return;
      }
      const modeKeys = { Digit1: 'walk', Digit2: 'jetpack', Digit3: 'bike', Digit4: 'car', Digit5: 'tcat', Digit6: 'dragon' };
      if (modeKeys[e.code]) {
        this.player.setMode(modeKeys[e.code]);
        this.syncModeUI(modeKeys[e.code]);
      } else if (e.code === 'KeyF' || (e.code === 'KeyP' && e.shiftKey)) {
        e.preventDefault();
        this.togglePhotoMode();
      } else if (e.code === 'KeyG') {
        if (!e.repeat) {
          if (this.tourActive) this.stopTour();
          else this.startTour(0);
        }
      } else if (e.code === 'BracketLeft') {
        if (this.tourActive) {
          e.preventDefault();
          e.stopPropagation();
          this.prevTourStop();
        } else if (this.photoMode) {
          e.preventDefault();
          this._cyclePhotoFilter(-1);
        }
      } else if (e.code === 'BracketRight') {
        if (this.tourActive) {
          e.preventDefault();
          e.stopPropagation();
          this.nextTourStop();
        } else if (this.photoMode) {
          e.preventDefault();
          this._cyclePhotoFilter(1);
        }
      } else if (e.code === 'KeyP') {
        if (this.tourActive) this.stopTour();
        if (this.onStartPumpkin) this.onStartPumpkin();
      } else if (e.code === 'KeyL') {
        if (this.tourActive) this.stopTour();
        if (this.onStartLouies) this.onStartLouies();
      } else if (e.code === 'KeyR') {
        const order = ['clear', 'rain', 'winter'];
        const next = order[(order.indexOf(this.weather.weather) + 1) % order.length];
        document.querySelector(`[data-weather="${next}"]`)?.click();
      } else if (e.code === 'KeyT') {
        const order = ['day', 'sunset', 'night'];
        const next = order[(order.indexOf(this.weather.timePreset) + 1) % order.length];
        document.querySelector(`[data-time="${next}"]`)?.click();
      } else if (e.code === 'KeyM') {
        if (!e.repeat) {
          if (this._mapOpen) this.closeCampusMap();
          else this.openCampusMap();
        }
      } else if (e.code === 'KeyJ') {
        if (!e.repeat) {
          if (this._recordsOpen) this.closeRecordsModal();
          else this.openRecordsModal();
        }
      } else if (e.code === 'KeyK') {
        if (!e.repeat) {
          if (this._passportOpen) this.closePassportModal();
          else this.openPassportModal();
        }
      } else if (e.code === 'KeyU') {
        if (!e.repeat && !this.photoMode) {
          const next = this.player.cycleOutfit?.();
          if (next) {
            this._syncOutfitUI();
            this._announceOutfit(next);
          }
        }
      } else if (e.code === 'KeyI' || e.code === 'Backquote') {
        if (!e.repeat) this.setTelemetry(!this.showTelemetry);
      } else if (e.key === '?') {
        if (!e.repeat) {
          this._toggleHelpModal();
        }
      } else if (e.code === 'KeyH') {
        if (this.photoMode) {
          if (!e.repeat) {
            e.preventDefault();
            this.setPhotoUiHidden(!this._photoUiHidden);
          }
        } else if (this.player.mode === 'car' || this.player.mode === 'tcat' || this.player.mode === 'bike') {
          this.audio.playHorn();
        } else {
          this.playSelectedChimes(this.selectedChimeId, { announce: false });
        }
      } else if (e.code === 'Escape') {
        if (this.photoMode) {
          this.togglePhotoMode(false);
        } else if (this._hasOpenModalOrSettings()) {
          this._closeAllModals();
        } else if (this.tourActive) {
          this.stopTour();
        } else if (window.__CORNELL__?.isFlyoverActive?.()) {
          window.__CORNELL__.stopFlyover?.();
          this._syncFlyoverUI(false);
        }
      }
    });
  }

  _bindSearchPalette() {
    const {
      searchBtn,
      searchMenuBtn,
      searchModal,
      searchTitle,
      searchClose,
      searchInput,
      searchClear,
      searchFilters,
      searchRegionFilters,
    } = this._el;
    if (!searchModal || !searchInput) return;

    if (searchTitle) {
      searchTitle.textContent = `CORNELL BUILDING DIRECTORY · ${this.buildingIndex.length} BUILDINGS`;
    }

    searchBtn?.addEventListener('click', () => {
      if (this._searchOpen) this.closeSearchPalette();
      else this.openSearchPalette(searchBtn);
    });
    searchMenuBtn?.addEventListener('click', () => {
      searchMenuBtn.blur();
      this.openSearchPalette();
    });
    searchClose?.addEventListener('click', () => {
      this.closeSearchPalette();
    });
    searchModal.addEventListener('click', (e) => {
      if (e.target === searchModal) this.closeSearchPalette();
    });

    searchClear?.addEventListener('click', () => {
      searchInput.value = '';
      this._searchActiveIdx = 0;
      this._renderSearchResults();
      searchInput.focus();
    });

    searchInput.addEventListener('input', () => {
      this._searchActiveIdx = 0;
      this._renderSearchResults();
    });

    searchFilters?.querySelectorAll('.search-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const cat = chip.dataset.searchCat || 'all';
        this._setSearchCategory(cat);
        searchInput.focus();
      });
    });

    searchRegionFilters?.querySelectorAll('.search-region-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const reg = chip.dataset.searchRegion || 'all';
        this._setSearchRegion(reg);
        searchInput.focus();
      });
    });

    // Focusable so clicks on empty modal areas keep key events inside the dialog
    searchModal.tabIndex = -1;
    searchModal.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') return;
      e.stopPropagation();
      this._handleSearchKey(e);
    });
  }

  _handleSearchKey(e) {
    if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
    const { searchInput } = this._el;
    const inInput = e.target === searchInput;
    switch (e.key) {
      case 'Escape':
        this.closeSearchPalette();
        break;
      case 'ArrowDown':
        this._moveSearchSelection(1);
        break;
      case 'ArrowUp':
        this._moveSearchSelection(-1);
        break;
      case 'PageDown':
        this._moveSearchSelection(SEARCH_PAGE_STEP, false);
        break;
      case 'PageUp':
        this._moveSearchSelection(-SEARCH_PAGE_STEP, false);
        break;
      case 'Home':
      case 'End':
        // Shift+Home/End keeps its native text selection
        if (inInput && e.shiftKey) return;
        this._setSearchSelection(e.key === 'Home' ? 0 : this._searchMatches.length - 1);
        break;
      case 'Enter': {
        if (e.target?.closest?.(SEARCH_NATIVE_ENTER)) return;
        const active = this._searchMatches[this._searchActiveIdx];
        if (active && !e.repeat) this.teleportToBuilding(active);
        break;
      }
      case 'Tab': {
        if (inInput) {
          const len = SEARCH_CATEGORIES.length;
          const idx = SEARCH_CATEGORIES.indexOf(this._searchCategory);
          this._setSearchCategory(SEARCH_CATEGORIES[(idx + (e.shiftKey ? -1 : 1) + len) % len]);
          break;
        }
        this._trapModalTab(e, this._el.searchModal);
        return;
      }
      default:
        return;
    }
    e.preventDefault();
  }

  _setSearchCategory(cat) {
    this._searchCategory = SEARCH_CATEGORIES.includes(cat) ? cat : 'all';
    this._searchActiveIdx = 0;
    this._el.searchFilters?.querySelectorAll('.search-chip').forEach((chip) => {
      const active = chip.dataset.searchCat === this._searchCategory;
      chip.classList.toggle('active', active);
      chip.setAttribute('aria-selected', String(active));
    });
    this._renderSearchResults();
  }

  _setSearchRegion(region) {
    const valid = CAMPUS_REGIONS.some((r) => r.id === region);
    this._searchRegion = valid ? region : 'all';
    this._searchActiveIdx = 0;
    this._el.searchRegionFilters?.querySelectorAll('.search-region-chip').forEach((chip) => {
      const active = chip.dataset.searchRegion === this._searchRegion;
      chip.classList.toggle('active', active);
      chip.setAttribute('aria-selected', String(active));
    });
    this._renderSearchResults();
  }

  _ensureBuildingCatalog() {
    if (this._catalogLoaded || this._catalogPromise) return this._catalogPromise;
    this._catalogPromise = fetch('./data/building_catalog.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((catalog) => {
        if (!catalog || typeof catalog !== 'object') return;
        for (const entry of this.buildingIndex) {
          const spec = catalog[entry.rawName] || catalog[entry.name];
          if (!spec) continue;
          entry.catalog = {
            stories: Number.isFinite(spec.stories) ? spec.stories : null,
            notes: typeof spec.notes === 'string' ? spec.notes : '',
            wallColor: typeof spec.wallColor === 'string' ? spec.wallColor : '',
            roofColor: typeof spec.roofColor === 'string' ? spec.roofColor : '',
            trimColor: typeof spec.trimColor === 'string' ? spec.trimColor : '',
            roofStyle: typeof spec.roofStyle === 'string' ? spec.roofStyle : '',
            windowStyle: typeof spec.windowStyle === 'string' ? spec.windowStyle : '',
            hasPortico: !!spec.hasPortico,
            hasButtresses: !!spec.hasButtresses,
            hasChimneys: !!spec.hasChimneys,
            hasDormers: !!spec.hasDormers,
            hasCanopy: !!spec.hasCanopy,
            hasLouvers: !!spec.hasLouvers,
            hasSkylight: !!spec.hasSkylight,
          };
          const feats = CATALOG_FEATURES
            .filter(([k]) => entry.catalog[k])
            .map(([, label]) => label)
            .join(' ');
          entry.notesLower = `${entry.catalog.notes} ${formatStyleLabel(entry.catalog.roofStyle)} ${formatStyleLabel(entry.catalog.windowStyle)} ${feats}`.toLowerCase();
        }
        this._catalogLoaded = true;
        if (this._searchOpen) {
          this._renderSearchResults();
        }
      })
      .catch(() => {
        // Degrade gracefully when catalog cannot be fetched
        this._catalogPromise = null;
      });
    return this._catalogPromise;
  }

  _scoreBuilding(entry, query) {
    const q = query.trim().toLowerCase();
    if (!q) return 1;

    if (entry.nameLower === q) return 1000;
    if (entry.nameLower.startsWith(q)) return 900 - (entry.nameLower.length - q.length) * 0.1;

    for (let i = 0; i < entry.words.length; i++) {
      if (entry.words[i].startsWith(q)) return 780 - i * 4;
    }

    for (let i = 0; i < entry.aliasesLower.length; i++) {
      const a = entry.aliasesLower[i];
      if (a === q) return 760;
      if (a.startsWith(q)) return 720;
    }

    const namePos = entry.nameLower.indexOf(q);
    if (namePos !== -1) return 620 - namePos * 0.5;

    for (let i = 0; i < entry.aliasesLower.length; i++) {
      const pos = entry.aliasesLower[i].indexOf(q);
      if (pos !== -1) return 580 - pos * 0.5;
    }

    if (entry.metaLower.includes(q)) return 440;
    if (entry.notesLower && entry.notesLower.includes(q)) return 410;

    // Multi-word AND match across name, aliases, region, category, and notes
    const tokens = q.split(/\s+/).filter(Boolean);
    if (tokens.length > 1) {
      const hay = `${entry.nameLower} ${entry.aliasesLower.join(' ')} ${entry.metaLower} ${entry.notesLower}`;
      if (tokens.every((t) => hay.includes(t))) return 380;
    }

    // Word-initials match (e.g. "wsh" -> Willard Straight Hall)
    if (q.length >= 2 && entry.initials && entry.initials.startsWith(q)) {
      return 350 - (entry.initials.length - q.length) * 2;
    }

    // Ordered subsequence fuzzy match
    const nameSub = subsequenceScore(entry.nameLower, q);
    if (nameSub > 0) return nameSub;

    for (let i = 0; i < entry.aliasesLower.length; i++) {
      const aSub = subsequenceScore(entry.aliasesLower[i], q);
      if (aSub > 0) return aSub * 0.85;
    }

    const regSub = subsequenceScore(entry.region.toLowerCase(), q);
    if (regSub > 0) return regSub * 0.72;

    return 0;
  }

  openSearchPalette(trigger = null) {
    if (this.photoMode) return;
    const { searchModal, searchBtn, searchInput } = this._el;
    if (!searchModal || !searchInput) return;

    this._captureModalReturnFocus(searchModal, trigger);
    this._closeAllModals('search');
    this._clearHeldMovementKeys();

    this._searchOpen = true;
    searchModal.style.display = 'flex';
    searchBtn?.classList.add('active');
    searchBtn?.setAttribute('aria-pressed', 'true');
    this._searchActiveIdx = 0;
    this._ensureBuildingCatalog();
    this._renderSearchResults();
    searchInput.focus();
    searchInput.select();
  }

  closeSearchPalette({ restoreFocus = true } = {}) {
    if (!this._searchOpen && this._el.searchModal?.style.display === 'none') return;
    this._searchOpen = false;
    if (this._el.searchModal) this._el.searchModal.style.display = 'none';
    this._el.searchBtn?.classList.remove('active');
    this._el.searchBtn?.setAttribute('aria-pressed', 'false');
    this._syncSearchAria();
    this._el.searchInput?.blur();
    this._blurInsideModal(this._el.searchModal);
    if (restoreFocus) this._restoreModalFocus();
  }

  _moveSearchSelection(delta, wrap = true) {
    const len = this._searchMatches.length;
    if (!len) return;
    const next = this._searchActiveIdx + delta;
    this._setSearchSelection(wrap ? (next + len) % len : Math.max(0, Math.min(len - 1, next)));
  }

  _setSearchSelection(idx, { scroll = true } = {}) {
    const entry = this._searchMatches[idx];
    const rows = this._el.searchResults?.children;
    if (!entry || !rows) return;
    const prevRow = rows[this._searchActiveIdx];
    const row = rows[idx];
    const rowHadFocus = Boolean(document.activeElement?.classList?.contains('search-row'));
    prevRow?.classList.remove('active');
    prevRow?.setAttribute('aria-selected', 'false');
    this._searchActiveIdx = idx;
    row?.classList.add('active');
    row?.setAttribute('aria-selected', 'true');
    if (scroll) {
      if (rowHadFocus) row?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: 'nearest' });
    }
    this._syncSearchAria();
    this._renderSearchDetail(entry);
  }

  _syncSearchAria() {
    const input = this._el.searchInput;
    if (!input) return;
    const hasOptions = this._searchOpen && this._searchMatches.length > 0;
    input.setAttribute('aria-expanded', String(hasOptions));
    if (hasOptions) input.setAttribute('aria-activedescendant', `search-opt-${this._searchActiveIdx}`);
    else input.removeAttribute('aria-activedescendant');
  }

  // Rebuilding a panel destroys its focused child, so hand focus back to the search field
  _clearSearchPanel(panel) {
    if (this._searchOpen && panel.contains(document.activeElement)) {
      this._el.searchInput?.focus({ preventScroll: true });
    }
    panel.textContent = '';
  }

  _appendHighlighted(parent, text, query) {
    const q = query.trim();
    if (!q || !text) {
      parent.textContent = text || '';
      return;
    }
    const lower = text.toLowerCase();
    const tokens = [...new Set(q.toLowerCase().split(/\s+/).filter(Boolean))]
      .sort((a, b) => b.length - a.length);
    const ranges = [];
    for (let t = 0; t < tokens.length; t++) {
      const tok = tokens[t];
      let from = 0;
      while (from < lower.length) {
        const idx = lower.indexOf(tok, from);
        if (idx === -1) break;
        ranges.push([idx, idx + tok.length]);
        from = idx + tok.length;
      }
    }
    if (!ranges.length) {
      parent.textContent = text;
      return;
    }
    ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    const merged = [ranges[0]];
    for (let i = 1; i < ranges.length; i++) {
      const cur = ranges[i];
      const prev = merged[merged.length - 1];
      if (cur[0] <= prev[1]) {
        if (cur[1] > prev[1]) prev[1] = cur[1];
      } else {
        merged.push(cur);
      }
    }
    let pos = 0;
    for (let i = 0; i < merged.length; i++) {
      const [start, end] = merged[i];
      if (start > pos) parent.appendChild(document.createTextNode(text.slice(pos, start)));
      const mark = document.createElement('mark');
      mark.textContent = text.slice(start, end);
      parent.appendChild(mark);
      pos = end;
    }
    if (pos < text.length) {
      parent.appendChild(document.createTextNode(text.slice(pos)));
    }
  }

  _renderSearchResults() {
    const { searchInput, searchClear, searchResults, searchCount } = this._el;
    if (!searchResults || !searchInput) return;

    const query = searchInput.value || '';
    if (searchClear) {
      searchClear.style.display = query.length ? 'inline-flex' : 'none';
    }

    const px = this.player?.pos?.x || 0;
    const pz = this.player?.pos?.z || 0;
    const cat = this._searchCategory;
    const reg = this._searchRegion;
    const scored = [];

    for (let i = 0; i < this.buildingIndex.length; i++) {
      const entry = this.buildingIndex[i];
      if (cat !== 'all' && entry.filterCat !== cat) continue;
      if (reg !== 'all' && entry.regionGroup !== reg) continue;
      const score = this._scoreBuilding(entry, query);
      if (score <= 0) continue;
      const dist = Math.hypot(entry.cx - px, entry.cz - pz);
      scored.push({ entry, score, dist });
    }

    if (query.trim()) {
      scored.sort((a, b) => (b.score - a.score) || (a.dist - b.dist));
    } else {
      scored.sort((a, b) => a.dist - b.dist);
    }

    this._searchMatches = scored.map((s) => s.entry);
    if (this._searchActiveIdx >= this._searchMatches.length) {
      this._searchActiveIdx = 0;
    }

    if (searchCount) {
      searchCount.textContent = `${this._searchMatches.length} / ${this.buildingIndex.length}`;
    }

    this._syncSearchAria();
    this._clearSearchPanel(searchResults);
    if (!scored.length) {
      const empty = document.createElement('div');
      empty.className = 'search-empty';
      const msg = document.createElement('div');
      msg.textContent = 'No Cornell buildings match your search. Try another name, alias, region, or press Tab to switch category.';
      empty.appendChild(msg);
      if (query.trim() || this._searchCategory !== 'all' || this._searchRegion !== 'all') {
        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'search-reset-btn';
        resetBtn.textContent = 'Reset filters';
        resetBtn.addEventListener('click', () => {
          searchInput.value = '';
          this._searchCategory = 'all';
          this._searchRegion = 'all';
          this._searchActiveIdx = 0;
          this._el.searchFilters?.querySelectorAll('.search-chip').forEach((chip) => {
            const active = chip.dataset.searchCat === 'all';
            chip.classList.toggle('active', active);
            chip.setAttribute('aria-selected', String(active));
          });
          this._el.searchRegionFilters?.querySelectorAll('.search-region-chip').forEach((chip) => {
            const active = chip.dataset.searchRegion === 'all';
            chip.classList.toggle('active', active);
            chip.setAttribute('aria-selected', String(active));
          });
          this._renderSearchResults();
          searchInput.focus();
        });
        empty.appendChild(resetBtn);
      }
      searchResults.appendChild(empty);
      this._renderSearchDetail(null);
      return;
    }

    const frag = document.createDocumentFragment();
    for (let i = 0; i < scored.length; i++) {
      const { entry, dist } = scored[i];
      const row = document.createElement('button');
      row.type = 'button';
      row.className = `search-row${i === this._searchActiveIdx ? ' active' : ''}`;
      row.id = `search-opt-${i}`;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', String(i === this._searchActiveIdx));

      const top = document.createElement('div');
      top.className = 'search-row-top';
      const nameEl = document.createElement('span');
      nameEl.className = 'search-row-name';
      this._appendHighlighted(nameEl, entry.name, query);
      const rightEl = document.createElement('span');
      rightEl.className = 'search-row-right';
      const distEl = document.createElement('span');
      distEl.className = 'search-row-dist';
      distEl.textContent = `${Math.round(dist)} m`;
      const enterEl = document.createElement('kbd');
      enterEl.className = 'search-row-enter';
      enterEl.setAttribute('aria-hidden', 'true');
      enterEl.textContent = 'ENTER';
      rightEl.appendChild(distEl);
      rightEl.appendChild(enterEl);
      top.appendChild(nameEl);
      top.appendChild(rightEl);

      const meta = document.createElement('div');
      meta.className = 'search-row-meta';
      const catEl = document.createElement('span');
      catEl.className = 'search-row-cat';
      catEl.textContent = entry.category;
      const regBadge = document.createElement('span');
      const regKey = entry.regionGroup || 'central';
      regBadge.className = 'search-row-region-badge';
      regBadge.dataset.region = regKey;
      regBadge.textContent = SEARCH_REGION_LABELS[regKey] || 'CENTRAL';
      const regEl = document.createElement('span');
      regEl.className = 'search-row-region';
      const regText = entry.aliases.length
        ? `${entry.region} · ${entry.aliases.join(', ')}`
        : entry.region;
      this._appendHighlighted(regEl, regText, query);
      meta.appendChild(catEl);
      meta.appendChild(regBadge);
      meta.appendChild(regEl);

      row.appendChild(top);
      row.appendChild(meta);

      // Require real pointer motion: keyboard scrolling slides rows under a resting cursor
      row.addEventListener('mousemove', (e) => {
        if (this._searchActiveIdx === i || (!e.movementX && !e.movementY)) return;
        this._setSearchSelection(i, { scroll: false });
      });
      row.addEventListener('focus', () => {
        if (this._searchActiveIdx !== i) this._setSearchSelection(i, { scroll: false });
      });
      row.addEventListener('click', () => {
        this.teleportToBuilding(entry);
      });

      frag.appendChild(row);
    }
    searchResults.appendChild(frag);
    searchResults.scrollTop = 0;
    if (this._searchActiveIdx > 0) {
      searchResults.children[this._searchActiveIdx]?.scrollIntoView({ block: 'nearest' });
    }
    this._renderSearchDetail(this._searchMatches[this._searchActiveIdx] || null);
  }

  _renderSearchDetail(entry) {
    const panel = this._el.searchDetail;
    if (!panel) return;
    this._clearSearchPanel(panel);

    if (!entry) {
      const empty = document.createElement('div');
      empty.className = 'search-empty';
      empty.textContent = 'Select a Cornell building to inspect its architectural profile and teleport to its front grounds.';
      panel.appendChild(empty);
      return;
    }

    const px = this.player?.pos?.x || 0;
    const pz = this.player?.pos?.z || 0;
    const dx = entry.cx - px;
    const dz = entry.cz - pz;
    const dist = Math.round(Math.hypot(dx, dz));
    const deg = ((Math.atan2(dx, -dz) * RAD2DEG) + 360) % 360;
    const bearing = COMPASS_8[Math.round(deg / 45) % 8];

    const kicker = document.createElement('div');
    kicker.className = 'sd-kicker';
    kicker.textContent = `${entry.category} · ${entry.region.toUpperCase()}`;
    panel.appendChild(kicker);

    const title = document.createElement('div');
    title.className = 'sd-title';
    title.textContent = entry.name;
    panel.appendChild(title);

    if (entry.aliases.length) {
      const alias = document.createElement('div');
      alias.className = 'sd-alias';
      alias.textContent = `Also known as: ${entry.aliases.join(' · ')}`;
      panel.appendChild(alias);
    }

    const meta = document.createElement('div');
    meta.className = 'sd-meta';
    const addPill = (text, accent = false) => {
      const span = document.createElement('span');
      span.className = `sd-pill${accent ? ' accent' : ''}`;
      span.textContent = text;
      meta.appendChild(span);
    };
    addPill(`${dist} m ${bearing}`, true);

    const cat = entry.catalog;
    if (cat?.stories) {
      addPill(`${cat.stories} ${cat.stories === 1 ? 'Story' : 'Stories'} · ~${Math.round(entry.h)} m`);
    } else {
      addPill(`~${Math.round(entry.h)} m Tall`);
    }
    if (cat?.roofStyle) addPill(`Roof: ${formatStyleLabel(cat.roofStyle)}`);
    if (cat?.windowStyle) addPill(`Windows: ${formatStyleLabel(cat.windowStyle)}`);
    panel.appendChild(meta);

    if (cat) {
      const swatches = [
        ['Wall', cat.wallColor],
        ['Roof', cat.roofColor],
        ['Trim', cat.trimColor],
      ].filter(([, hex]) => /^#[0-9a-f]{6}$/i.test(hex));
      if (swatches.length) {
        const swWrap = document.createElement('div');
        const lbl = document.createElement('div');
        lbl.className = 'sd-sec-lbl';
        lbl.textContent = 'MATERIAL PALETTE';
        swWrap.appendChild(lbl);
        const list = document.createElement('div');
        list.className = 'sd-swatches';
        for (const [name, hex] of swatches) {
          const item = document.createElement('span');
          item.className = 'sd-swatch';
          const dot = document.createElement('span');
          dot.className = 'swatch-dot';
          dot.style.backgroundColor = hex;
          item.appendChild(dot);
          item.appendChild(document.createTextNode(`${name} ${hex.toUpperCase()}`));
          list.appendChild(item);
        }
        swWrap.appendChild(list);
        panel.appendChild(swWrap);
      }

      const activeFeatures = CATALOG_FEATURES.filter(([k]) => cat[k]).map(([, label]) => label);
      if (activeFeatures.length) {
        const featWrap = document.createElement('div');
        const lbl = document.createElement('div');
        lbl.className = 'sd-sec-lbl';
        lbl.textContent = 'ARCHITECTURAL FEATURES';
        featWrap.appendChild(lbl);
        const fList = document.createElement('div');
        fList.className = 'sd-features';
        for (const f of activeFeatures) {
          const chip = document.createElement('span');
          chip.className = 'sd-pill';
          chip.textContent = f;
          fList.appendChild(chip);
        }
        featWrap.appendChild(fList);
        panel.appendChild(featWrap);
      }

      if (cat.notes) {
        const notes = document.createElement('div');
        notes.className = 'sd-notes';
        notes.textContent = cat.notes;
        panel.appendChild(notes);
      }
    } else {
      const notes = document.createElement('div');
      notes.className = 'sd-notes';
      notes.textContent = `${entry.region} · Footprint radius ~${Math.round(entry.radius)} m.`;
      panel.appendChild(notes);
    }

    const tpBtn = document.createElement('button');
    tpBtn.type = 'button';
    tpBtn.id = 'search-detail-tp';
    tpBtn.textContent = `TELEPORT TO ${entry.name.toUpperCase()}`;
    tpBtn.addEventListener('click', () => this.teleportToBuilding(entry));
    panel.appendChild(tpBtn);
  }

  _computeBuildingFrontSpot(entry) {
    const d = entry.radius + 14;
    const t = this.player?.terrain;
    const xMin = Number.isFinite(t?.xMin) ? t.xMin + 25 : -1175;
    const xMax = Number.isFinite(t?.xMax) ? t.xMax - 25 : 1175;
    const zMin = Number.isFinite(t?.zMin) ? t.zMin + 25 : -1175;
    const zMax = Number.isFinite(t?.zMax) ? t.zMax - 25 : 1175;

    // Collect nearby road points once for the 8 radial candidates
    const roadPts = [];
    const searchR = d + 85;
    const roads = this.data?.roads || [];
    for (let i = 0; i < roads.length; i++) {
      const pts = roads[i]?.p;
      if (!pts) continue;
      for (let j = 0; j < pts.length; j++) {
        const rx = pts[j][0];
        const rz = pts[j][1];
        if (Math.abs(rx - entry.cx) <= searchR && Math.abs(rz - entry.cz) <= searchR) {
          roadPts.push(pts[j]);
        }
      }
    }

    const px = this.player?.pos?.x ?? entry.cx;
    const pz = this.player?.pos?.z ?? (entry.cz + d);
    const colliders = this._allBuildingColliders || [];

    let best = null;
    for (let k = 0; k < 8; k++) {
      const angle = (Math.PI / 4) * k;
      const tx = Math.max(xMin, Math.min(xMax, entry.cx + Math.cos(angle) * d));
      const tz = Math.max(zMin, Math.min(zMax, entry.cz + Math.sin(angle) * d));

      let blocked = false;
      for (let i = 0; i < colliders.length; i++) {
        const other = colliders[i];
        if (Math.abs(other.cx - entry.cx) < 0.01 && Math.abs(other.cz - entry.cz) < 0.01) continue;
        const dx = tx - other.cx;
        const dz = tz - other.cz;
        const minClear = other.radius + 3;
        if (dx * dx + dz * dz < minClear * minClear) {
          blocked = true;
          break;
        }
      }

      let roadDist = Infinity;
      for (let i = 0; i < roadPts.length; i++) {
        const rd = Math.hypot(tx - roadPts[i][0], tz - roadPts[i][1]);
        if (rd < roadDist) roadDist = rd;
      }

      const approachDist = Math.hypot(tx - px, tz - pz);
      const hasRoad = roadDist < 80;
      const score = (blocked ? 1e6 : 0) + (hasRoad ? roadDist : 500 + approachDist * 0.25);

      if (!best || score < best.score) {
        best = { x: tx, z: tz, score };
      }
    }

    const tx = best ? best.x : entry.cx;
    const tz = best ? best.z : entry.cz + d;
    const yaw = Math.atan2(tx - entry.cx, tz - entry.cz);
    return { x: tx, z: tz, yaw };
  }

  teleportToBuilding(entry) {
    if (!entry) return;
    const spot = this._computeBuildingFrontSpot(entry);
    const dist = Math.round(Math.hypot(spot.x - this.player.pos.x, spot.z - this.player.pos.z));
    this.closeSearchPalette();
    this._stopFlyoverIfActive();
    if (this.tourActive) this.stopTour();
    this.player.camPitch = 0.24;
    this.player.teleport(spot.x, spot.z, spot.yaw);
    this._miniPulseAt = performance.now();
    this.showBanner('TELEPORTED', entry.name.toUpperCase(), `${entry.region} · ${entry.category}`, 3200);
    this.addChat('DIRECTORY', `Teleported to ${entry.name} (${entry.region}, ${dist} m).`, true);
  }

  setFoundEggsRef(setRef) {
    this.foundEggsRef = setRef;
  }

  _renderEggsModal() {
    const list = document.getElementById('eggs-list');
    list.innerHTML = '';
    const found = this.foundEggsRef || new Set();
    for (const egg of CORNELL_EASTER_EGGS) {
      const isFound = found.has(egg.id);
      const row = document.createElement('div');
      row.className = `egg-item${isFound ? ' found' : ''}`;
      row.innerHTML = `
        <div>
          <div class="egg-title">${isFound ? '✓ ' : '○ '}${egg.title}</div>
          <div class="egg-lore">${egg.lore}</div>
        </div>
        <button class="egg-tp">GO</button>
      `;
      row.querySelector('.egg-tp').addEventListener('click', () => {
        this._stopFlyoverIfActive();
        if (this.tourActive) this.stopTour();
        this.player.teleport(egg.x, egg.z + 8, 0);
        this.closeEggsModal();
      });
      list.appendChild(row);
    }
  }

  onBootReady() {
    this._bootReady = true;
    this._syncQuickHintsUI();
    if (!this._postFxSynced && typeof window.__CORNELL__?.setPostFxEnabled === 'function') {
      this._postFxSynced = true;
      window.__CORNELL__.setPostFxEnabled(this.postFxEnabled);
    }
    this._syncPostFxUI();
  }

  setQuickHintsVisible(visible, { persist = true } = {}) {
    this._hintsDismissed = !visible;
    if (persist) writeStorage(HINTS_DISMISSED_KEY, this._hintsDismissed ? '1' : '0');
    this._syncQuickHintsUI();
  }

  _syncQuickHintsUI() {
    const enabled = !this._hintsDismissed;
    const show = this._bootReady && enabled;
    if (this._el.quickHintStrip) {
      this._el.quickHintStrip.classList.toggle('visible', show);
      this._el.quickHintStrip.setAttribute('aria-hidden', String(!show));
      if ('inert' in this._el.quickHintStrip) {
        this._el.quickHintStrip.inert = !show;
      }
    }
    if (this._el.quickHintsBtn) {
      this._setButtonLabel(this._el.quickHintsBtn, enabled ? 'Quick Hints: ON' : 'Quick Hints: OFF');
      this._el.quickHintsBtn.classList.toggle('active', enabled);
      this._el.quickHintsBtn.setAttribute('aria-pressed', String(enabled));
    }
    if (this._el.helpHintsBtn) {
      this._el.helpHintsBtn.textContent = enabled ? 'Hide Quick Hints' : 'Show Quick Hints';
      this._el.helpHintsBtn.setAttribute('aria-pressed', String(enabled));
    }
    if (show && !this.photoMode) {
      this._wakeQuickHints({ restartTimer: true });
    } else {
      this._el.quickHintStrip?.classList.remove('idle-dim');
      this._clearHintIdleTimer();
    }
  }

  _clearHintIdleTimer() {
    if (this._hintIdleTimer !== null) {
      clearTimeout(this._hintIdleTimer);
      this._hintIdleTimer = null;
    }
  }

  _canRunHintIdleTimer() {
    return Boolean(
      this._bootReady &&
      !this._hintsDismissed &&
      !this.photoMode &&
      this._el.quickHintStrip &&
      !this._hintStripHovered &&
      !this._hintStripFocused
    );
  }

  _wakeQuickHints({ restartTimer = true } = {}) {
    this._el.quickHintStrip?.classList.remove('idle-dim');
    this._clearHintIdleTimer();
    if (restartTimer && this._canRunHintIdleTimer()) {
      this._hintIdleTimer = setTimeout(() => {
        this._hintIdleTimer = null;
        if (this._canRunHintIdleTimer()) {
          this._el.quickHintStrip?.classList.add('idle-dim');
        }
      }, 7000);
    }
  }

  openEggsModal(trigger = null) {
    const eggsModal = document.getElementById('eggs-modal');
    if (this.photoMode || !eggsModal) return;
    this._captureModalReturnFocus(eggsModal, trigger);
    this._closeAllModals('eggs');
    this._clearHeldMovementKeys();
    this._renderEggsModal();
    eggsModal.style.display = 'flex';
    this._focusModalClose(eggsModal);
  }

  closeEggsModal({ restoreFocus = true } = {}) {
    const eggsModal = document.getElementById('eggs-modal');
    if (!eggsModal || eggsModal.style.display === 'none') return;
    this._blurInsideModal(eggsModal);
    eggsModal.style.display = 'none';
    if (restoreFocus) this._restoreModalFocus();
  }

  _toggleHelpModal(force, trigger = null, { restoreFocus = true } = {}) {
    const helpModal = document.getElementById('help-modal');
    if (!helpModal) return;
    const isOpen = helpModal.style.display === 'flex';
    const next = typeof force === 'boolean' ? force : !isOpen;
    if (!next) {
      this._blurInsideModal(helpModal);
      helpModal.style.display = 'none';
      if (restoreFocus) this._restoreModalFocus();
      return;
    }
    if (this.photoMode) return;
    this._captureModalReturnFocus(helpModal, trigger);
    this._closeAllModals('help');
    this._clearHeldMovementKeys();
    helpModal.style.display = 'flex';
    this._focusModalClose(helpModal);
  }

  syncModeUI(mode) {
    document.querySelectorAll('[data-mode]').forEach((b) => {
      const active = b.dataset.mode === mode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    const lbl = document.getElementById('mode-label');
    if (lbl) lbl.textContent = MODE_CONFIG[mode]?.label || mode.toUpperCase();
    this._syncEmoteUI();
  }

  _stopFlyoverIfActive() {
    window.__CORNELL__?.stopFlyover?.();
    this._syncFlyoverUI(false);
  }

  _syncFlyoverUI(active) {
    const isOn = Boolean(active);
    if (this._lastFlyoverActive === isOn) return;
    this._lastFlyoverActive = isOn;
    document.body.classList.toggle('flyover-active', isOn);
    if (this._el.flyoverBtn) {
      this._el.flyoverBtn.classList.toggle('active', isOn);
      this._el.flyoverBtn.setAttribute('aria-pressed', String(isOn));
    }
    if (this._el.flyoverMenuBtn) {
      this._el.flyoverMenuBtn.classList.toggle('active', isOn);
      this._el.flyoverMenuBtn.setAttribute('aria-pressed', String(isOn));
    }
    if (this._el.flyoverPill) {
      this._el.flyoverPill.classList.toggle('visible', isOn);
      if (!isOn) {
        if (this._lastFlyoverProgress !== '0') {
          this._lastFlyoverProgress = '0';
          this._el.flyoverPill.style.setProperty('--flyover-progress', '0');
        }
        if (this._el.flyoverText && this._lastFlyoverChapterTitle !== '') {
          this._lastFlyoverChapterTitle = '';
          this._el.flyoverText.textContent = this._defaultFlyoverText;
        }
      }
    }
  }

  _syncCameraModeUI() {
    const mode = this.player?.cameraMode || 'follow';
    if (this._lastCamMode === mode) return;
    this._lastCamMode = mode;
    const shortLabel = CAMERA_MODE_LABELS[mode] || '3RD';
    if (this._el.camModeVal) {
      this._setText('camModeVal', shortLabel);
    }
    document.querySelectorAll('[data-camera-mode]').forEach((btn) => {
      const active = btn.dataset.cameraMode === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  _syncEmoteUI() {
    const mode = this.player?.mode || 'walk';
    const avail = mode === 'walk' || mode === 'jetpack';
    const activeEmote = avail ? (this.player?._emote?.active || null) : null;

    if (this._lastEmoteAvail !== avail) {
      this._lastEmoteAvail = avail;
      const toggleAvail = (btn) => {
        if (!btn) return;
        btn.disabled = !avail;
        btn.classList.toggle('disabled', !avail);
        btn.setAttribute('aria-disabled', String(!avail));
      };
      toggleAvail(this._el.emoteWaveBtn);
      toggleAvail(this._el.emoteCheerBtn);
      document.querySelectorAll('[data-emote]').forEach(toggleAvail);
    }

    if (this._lastEmoteActive !== activeEmote) {
      this._lastEmoteActive = activeEmote;
      if (this._el.emoteWaveBtn) {
        this._el.emoteWaveBtn.classList.toggle('active', activeEmote === 'wave');
      }
      if (this._el.emoteCheerBtn) {
        this._el.emoteCheerBtn.classList.toggle('active', activeEmote === 'cheer');
      }
      document.querySelectorAll('[data-emote]').forEach((btn) => {
        btn.classList.toggle('active', activeEmote === btn.dataset.emote);
      });
    }
  }

  _syncOutfitUI() {
    const outfit = this.player?.outfit || 'hoodie';
    if (this._lastOutfit === outfit) return;
    this._lastOutfit = outfit;
    const shortLabel = BEAR_OUTFITS[outfit]?.shortLabel || outfit.toUpperCase();
    if (this._el.outfitModeVal) {
      this._setText('outfitModeVal', shortLabel);
    }
    document.querySelectorAll('[data-outfit]').forEach((btn) => {
      const active = btn.dataset.outfit === outfit;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  _announceOutfit(id) {
    const meta = BEAR_OUTFITS[id];
    if (!meta) return;
    this.showBanner('WARDROBE', meta.label, meta.sub, 1600);
    this.addChat('WARDROBE', `Touchdown is now wearing ${meta.label}.`, true);
  }

  _updateFlightTelemetry(flyoverActive) {
    const pill = this._el.ftPill;
    if (!pill || !this.player?.getTelemetrySnapshot) return;
    const snap = this.player.getTelemetrySnapshot();
    const show = Boolean(snap.active && !this.photoMode && !this.tourActive && !flyoverActive);

    if (this._ftVisible !== show) {
      this._ftVisible = show;
      pill.classList.toggle('visible', show);
      document.body.classList.toggle('flight-hud-active', show);
    }
    if (!show) return;

    this._setText('ftMode', snap.modeLabel);
    this._setText('ftMph', String(snap.mph));
    this._setStyle('ftBarFill', 'transform', `scaleX(${snap.speedNorm.toFixed(3)})`);
    this._setText('ftAlt', String(snap.altitude));

    if (snap.mode === 'jetpack') {
      const vyText = snap.vy > 0
        ? `▲ ${snap.vy} m/s`
        : (snap.vy < 0 ? `▼ ${Math.abs(snap.vy)} m/s` : 'LEVEL 0 m/s');
      this._setText('ftAux', vyText);
      this._setText('ftGearLbl', 'STATE');
      this._setText('ftGear', snap.flightState);
    } else {
      const gradeText = snap.gradePct > 0
        ? `+${snap.gradePct}% GRADE`
        : `${snap.gradePct}% GRADE`;
      this._setText('ftAux', gradeText);
      this._setText('ftGearLbl', 'GEAR');
      this._setText('ftGear', snap.gear);
    }

    const isBoost = Boolean(snap.boost);
    const isBrake = Boolean(snap.airBrake || snap.braking);
    if (this._ftBoosting !== isBoost) {
      this._ftBoosting = isBoost;
      pill.classList.toggle('boosting', isBoost);
    }
    if (this._ftBraking !== isBrake) {
      this._ftBraking = isBrake;
      pill.classList.toggle('braking', isBrake);
    }
  }

  applySeasonPreset(season) {
    const preset = SEASON_PRESETS[season];
    if (!preset) return;
    this._activeSeason = season;
    this.weather.setSeason?.(season);
    this.weather.setWeather(preset.weather);
    if (typeof this.weather.setTimeOfDay === 'function') {
      this.weather.setTimeOfDay(preset.hours, { finalizeEnv: true });
    }
    this.audio.setRainLevel(0);
    document.querySelectorAll('[data-season]').forEach((b) => {
      const active = b.dataset.season === season;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('[data-weather]').forEach((b) => {
      const active = b.dataset.weather === preset.weather;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    this._syncTimeOfDayUI(false);
    this._updateEnvPill();
    this.addChat('SEASON', preset.desc, true);
    if (this.photoMode) {
      this._syncPhotoMoodExposure();
      const toastLbl = season.charAt(0).toUpperCase() + season.slice(1);
      this._showPhotoToast(`Mood: ${toastLbl}`);
    }
  }

  updateEggCount(found, total) {
    const el = document.getElementById('egg-counter');
    if (el) el.textContent = `${found}/${total}`;
  }

  showBanner(pill, title, sub, durationMs = 4200) {
    if (this.photoMode) return;
    const el = document.getElementById('center-banner');
    document.getElementById('banner-pill').textContent = pill;
    document.getElementById('banner-title').textContent = title;
    document.getElementById('banner-sub').textContent = sub;
    el.classList.add('show');
    clearTimeout(this.bannerTimeout);
    this.bannerTimeout = setTimeout(() => el.classList.remove('show'), durationMs);
  }

  addChat(author, text, isSystem = false) {
    const box = document.getElementById('chat-messages');
    const div = document.createElement('div');
    div.className = `chat-msg${isSystem ? ' system' : ''}`;
    div.innerHTML = `<span class="chat-author">${author}</span>${text}`;
    box.appendChild(div);
    while (box.children.length > 5) box.removeChild(box.firstChild);
  }

  _startAmbientChat() {
    this.addChat('CORNELL', 'Welcome to Cornell 3D! Press [2] for Jetpack Bear or [P] for 1997 Pumpkin Heist.', true);
    setTimeout(() => {
      const m = CAMPUS_CHAT_POOL[0];
      this.addChat(m.user, m.text);
    }, 2800);

    setInterval(() => {
      this.chatIdx = (this.chatIdx + 1) % CAMPUS_CHAT_POOL.length;
      const m = CAMPUS_CHAT_POOL[this.chatIdx];
      this.addChat(m.user, m.text);
      const online = document.getElementById('chat-online');
      if (online) online.textContent = String(11 + ((this.chatIdx * 3) % 14));
    }, 11500);
  }

  updateMissionCard(info) {
    if (info.active) {
      this._setText('missionKicker', info.kicker);
      this._setText('missionBig', `${info.big} `);
      this._setText('missionUnit', info.unit || '');
      this._setText('missionSub', info.sub);
      this._setStyle('alertWrap', 'display', info.alertPct > 0 ? 'block' : 'none');
      this._setStyle('alertBar', 'width', `${Math.min(100, info.alertPct || 0).toFixed(1)}%`);
    } else {
      const mph = Math.round(Math.abs(this.player.speed) * 2.237);
      const alt = Math.round(this.player.altitude);
      this._setText('missionKicker', MODE_CONFIG[this.player.mode]?.label || 'BIG RED TELEMETRY');
      this._setText('missionBig', `${mph} mph `);
      this._setText('missionUnit', `· ALT ${alt}m`);
      this._setText('missionSub', this.player.mode === 'jetpack'
        ? 'SPACE ascend · C descend · SHIFT boost'
        : '1-6 Modes · M Map · / Search · ? Help');
      this._setStyle('alertWrap', 'display', 'none');
    }
  }

  _initTourDots() {
    const wrap = this._el.tourDots;
    if (!wrap) return;
    wrap.innerHTML = '';
    this._tourDots = [];
    GUIDED_TOUR_STOPS.forEach((stop, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'tour-dot';
      dot.title = `${i + 1}. ${stop.title}`;
      dot.setAttribute('aria-label', `Stop ${i + 1}: ${stop.title}`);
      dot.addEventListener('click', () => this.goToTourStop(i));
      wrap.appendChild(dot);
      this._tourDots.push(dot);
    });
  }

  _syncTourAutoUI() {
    const paused = Boolean(this.tourPaused || !this.tourAuto);
    if (this._el.tourAutoBtn) {
      this._setText('tourAutoBtn', paused ? '▶ RESUME' : '⏸ PAUSE');
      this._el.tourAutoBtn.classList.toggle('active', !paused);
      this._el.tourAutoBtn.classList.toggle('paused', paused);
      this._el.tourAutoBtn.setAttribute('aria-pressed', String(paused));
      this._el.tourAutoBtn.setAttribute('aria-label', paused ? 'Resume Guided Tour' : 'Pause Guided Tour');
    }
    this._el.tourCard?.classList.toggle('paused', this.tourActive && paused);
    this._el.tourProgressFill?.classList.toggle('paused', this.tourActive && paused);
    if (!this.tourActive && this._el.tourProgressFill) {
      this._setStyle('tourProgressFill', 'transform', 'scaleX(0)');
    }
  }

  startTour(idx = 0) {
    this._stopFlyoverIfActive();
    this._closeAllModals();
    this.tourActive = true;
    this.tourAuto = true;
    this.tourPaused = false;
    this._tourAutoElapsed = 0;
    document.body.classList.add('tour-active');
    this._el.tourBtn?.classList.add('active');
    this._el.tourBtn?.setAttribute('aria-pressed', 'true');
    if (this._el.tourCard) this._el.tourCard.style.display = 'block';
    this._syncTourAutoUI();
    this.goToTourStop(idx);
  }

  goToTourStop(idx) {
    const total = GUIDED_TOUR_STOPS.length;
    const next = ((idx % total) + total) % total;
    this.tourIdx = next;
    this._tourAutoElapsed = 0;
    const stop = GUIDED_TOUR_STOPS[next];
    this.player.camZoom = 1.0;
    this.player.teleport(stop.x, stop.z, stop.yaw);
    this._tourTargetPitch = stop.pitch;
    if (stop.chimes && this.audio?.playChimes) {
      const rawTitle = this.audio.playChimes();
      const activeInfo = this.audio?.getActiveChimesInfo?.();
      if (activeInfo?.startedAt) {
        this._lastAudioChimeStartedAt = activeInfo.startedAt;
      }
      const titleMap = {
        'Alma Mater': "Far Above Cayuga's Waters",
        'Evening Song': 'Cornell Evening Song',
        'Jennie McGraw Rag': 'Jennie McGraw Rag',
      };
      const displayTitle = activeInfo?.title || titleMap[rawTitle] || rawTitle || "Far Above Cayuga's Waters";
      const dur = (Number.isFinite(activeInfo?.duration) && activeInfo.duration > 0.5)
        ? activeInfo.duration
        : ((Number.isFinite(activeInfo?.durationSec) && activeInfo.durationSec > 0.5) ? activeInfo.durationSec : 9.5);
      this.showChimesToast(displayTitle, dur, 'McGraw Tower · 21-Bell Carillon');
    }
    this._setText('tourStep', `STOP ${next + 1} / ${total}`);
    this._setText('tourTitle', stop.title);
    this._setText('tourMeta', stop.meta);
    this._setText('tourStory', stop.story);
    this._tourDots.forEach((dot, i) => {
      dot.classList.toggle('active', i === next);
      dot.setAttribute('aria-current', i === next ? 'step' : 'false');
    });
    if (this._el.tourProgressFill) {
      this._setStyle('tourProgressFill', 'transform', 'scaleX(0)');
    }
    this._syncTourAnchor();
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => this._syncTourAnchor());
    }
  }

  nextTourStop() {
    if (!this.tourActive) this.startTour(0);
    else this.goToTourStop(this.tourIdx + 1);
  }

  prevTourStop() {
    if (!this.tourActive) this.startTour(GUIDED_TOUR_STOPS.length - 1);
    else this.goToTourStop(this.tourIdx - 1);
  }

  stopTour() {
    if (!this.tourActive) return;
    this._blurInsideModal(this._el.tourCard);
    this.tourActive = false;
    this.tourAuto = false;
    this.tourPaused = false;
    this._tourAutoElapsed = 0;
    this._tourTargetPitch = null;
    document.body.classList.remove('tour-active');
    document.body.style.removeProperty('--tour-top');
    this._el.tourBtn?.classList.remove('active');
    this._el.tourBtn?.setAttribute('aria-pressed', 'false');
    if (this._el.tourCard) this._el.tourCard.style.display = 'none';
    this._syncTourAutoUI();
    this._syncHudAnchors();
  }

  toggleTourPause() {
    if (!this.tourActive) return;
    this.tourPaused = !this.tourPaused;
    this.tourAuto = !this.tourPaused;
    this._syncTourAutoUI();
  }

  toggleTourAuto() {
    this.toggleTourPause();
  }

  _minimapClientToWorld(clientX, clientY) {
    const canvas = this.miniCanvas;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const w = MINIMAP_SIZE;
    const h = MINIMAP_SIZE;
    const mx = ((clientX - rect.left) / rect.width) * w;
    const my = ((clientY - rect.top) / rect.height) * h;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = w * 0.46;
    const dx = mx - cx;
    const dy = my - cy;
    const sqrt3 = Math.sqrt(3);
    if (
      Math.abs(dx) > r * sqrt3 * 0.5 ||
      Math.abs(dy) > r ||
      Math.abs(dx) * sqrt3 + Math.abs(dy) > r * sqrt3
    ) {
      return null;
    }
    const yaw = this.player.camYaw;
    const c = Math.cos(-yaw);
    const s = Math.sin(-yaw);
    const rx = dx * c - dy * s;
    const ry = dx * s + dy * c;
    let worldX = this.player.pos.x + rx / MINIMAP_SCALE;
    let worldZ = this.player.pos.z + ry / MINIMAP_SCALE;
    const t = this.player.terrain;
    if (t && Number.isFinite(t.xMin) && Number.isFinite(t.xMax)) {
      worldX = Math.max(t.xMin + 25, Math.min(t.xMax - 25, worldX));
    }
    if (t && Number.isFinite(t.zMin) && Number.isFinite(t.zMax)) {
      worldZ = Math.max(t.zMin + 25, Math.min(t.zMax - 25, worldZ));
    }
    const dist = Math.hypot(worldX - this.player.pos.x, worldZ - this.player.pos.z);
    return { mx, my, worldX, worldZ, dist };
  }

  _initMinimap() {
    this.miniCanvas = document.getElementById('minimap');
    this.miniCtx = this.miniCanvas.getContext('2d');
    const stopProp = (e) => e.stopPropagation();
    this.miniCanvas.addEventListener('pointerdown', stopProp);
    this.miniCanvas.addEventListener('mousedown', stopProp);
    this.miniCanvas.addEventListener('pointermove', (e) => {
      const pt = this._minimapClientToWorld(e.clientX, e.clientY);
      if (pt) {
        const z = zoneAt(pt.worldX, pt.worldZ);
        const label = z ? z.name.toUpperCase() : 'CORNELL CAMPUS';
        this._miniHover = { ...pt, label };
        if (this._el.minimapHint) {
          this._setText('minimapHint', `${label} · ${Math.round(pt.dist)}m`);
        }
      } else {
        this._miniHover = null;
        if (this._el.minimapHint) {
          this._setText('minimapHint', 'CLICK MAP TO TELEPORT');
        }
      }
    });
    this.miniCanvas.addEventListener('pointerleave', () => {
      this._miniHover = null;
      if (this._el.minimapHint) {
        this._setText('minimapHint', 'CLICK MAP TO TELEPORT');
      }
    });
    this.miniCanvas.addEventListener('click', (e) => {
      e.stopPropagation();
      const pt = this._minimapClientToWorld(e.clientX, e.clientY);
      if (!pt) return;
      this._stopFlyoverIfActive();
      if (this.tourActive) this.stopTour();
      this.player.teleport(pt.worldX, pt.worldZ, this.player.camYaw);
      this._miniPulseAt = performance.now();
      const z = zoneAt(pt.worldX, pt.worldZ);
      const dest = z ? z.name : 'Campus';
      this.addChat('MAP', `Teleported to ${dest} (${Math.round(pt.dist)} m).`, true);
    });
  }

  _ensureMinimapResolution() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = Math.round(MINIMAP_SIZE * dpr);
    if (this.miniCanvas.width !== px) this.miniCanvas.width = px;
    if (this.miniCanvas.height !== px) this.miniCanvas.height = px;
    this.miniCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _traceMinimapHex(ctx, cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      const px = cx + r * Math.cos(a);
      const py = cy + r * Math.sin(a);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  _drawMinimapHeading(ctx, cx, cy, r) {
    if (!this._miniConeGrad) {
      this._miniConeGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r * 0.86);
      this._miniConeGrad.addColorStop(0, 'rgba(229, 37, 43, 0.22)');
      this._miniConeGrad.addColorStop(1, 'rgba(229, 37, 43, 0)');
    }
    ctx.fillStyle = this._miniConeGrad;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r * 0.86, -Math.PI / 2 - MINIMAP_CONE_HALF, -Math.PI / 2 + MINIMAP_CONE_HALF);
    ctx.closePath();
    ctx.fill();

    // E/S/W ticks slide along the hex rim as the map turns; #minimap-n marks north
    const sector = Math.PI / 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const base of MINIMAP_CARDINALS) {
      const a = base + this.player.camYaw;
      const offset = (((a + Math.PI / 2) % sector) + sector) % sector - sector / 2;
      const rim = (r * Math.cos(sector / 2)) / Math.cos(offset);
      const c = Math.cos(a);
      const s = Math.sin(a);
      ctx.moveTo(cx + c * (rim - 9), cy + s * (rim - 9));
      ctx.lineTo(cx + c * (rim - 4), cy + s * (rim - 4));
    }
    ctx.stroke();
  }

  _drawMinimap(activeMissionWp) {
    this._ensureMinimapResolution();
    const ctx = this.miniCtx;
    const w = MINIMAP_SIZE;
    const h = MINIMAP_SIZE;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = w * 0.46;

    ctx.clearRect(0, 0, w, h);
    ctx.save();

    // Hexagonal clip (matching GT Simulator's signature hex minimap in Cornell Red/Black/White)
    this._traceMinimapHex(ctx, cx, cy, r);
    ctx.fillStyle = '#0c0d11';
    ctx.fill();
    ctx.clip();

    // Rotate map around player heading
    const scale = MINIMAP_SCALE; // pixels per meter
    const px0 = this.player.pos.x;
    const pz0 = this.player.pos.z;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.player.camYaw);

    // Draw Beebe Lake / waters
    ctx.fillStyle = '#183f5e';
    for (const wt of this.data.waters) {
      if (!wt.poly || wt.p.length < 3) continue;
      ctx.beginPath();
      wt.p.forEach(([x, z], idx) => {
        const sx = (x - px0) * scale;
        const sy = (z - pz0) * scale;
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();
      ctx.fill();
    }

    // Draw roads
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const rd of this.data.roads) {
      if (rd.k !== 'road') continue;
      for (let i = 0; i < rd.p.length; i++) {
        const sx = (rd.p[i][0] - px0) * scale;
        const sy = (rd.p[i][1] - pz0) * scale;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
    }
    ctx.stroke();

    // Draw buildings
    ctx.fillStyle = 'rgba(179, 27, 27, 0.52)';
    for (const b of this.data.buildings) {
      const bx = (b.c[0] - px0) * scale;
      const bz = (b.c[1] - pz0) * scale;
      if (Math.abs(bx) > r + 15 || Math.abs(bz) > r + 15) continue;
      ctx.fillRect(bx - 2.15, bz - 2.15, 4.3, 4.3);
    }

    // Guided tour stops & route line
    if (this.tourActive) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      GUIDED_TOUR_STOPS.forEach((stop, i) => {
        const sx = (stop.x - px0) * scale;
        const sy = (stop.z - pz0) * scale;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      GUIDED_TOUR_STOPS.forEach((stop, i) => {
        const sx = (stop.x - px0) * scale;
        const sy = (stop.z - pz0) * scale;
        if (Math.abs(sx) > r + 18 || Math.abs(sy) > r + 18) return;
        const isCurrent = i === this.tourIdx;
        if (isCurrent) {
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(sx, sy, 6.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#E5252B';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(sx, sy, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      });
      ctx.restore();
    }

    // Active mission beacon
    if (activeMissionWp) {
      const mx = (activeMissionWp.pos.x - px0) * scale;
      const mz = (activeMissionWp.pos.z - pz0) * scale;
      ctx.fillStyle = '#ff9900';
      ctx.beginPath();
      ctx.arc(mx, mz, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    this._drawMinimapHeading(ctx, cx, cy, r);

    // Teleport arrival pulse ring (500 ms)
    if (this._miniPulseAt) {
      const elapsed = performance.now() - this._miniPulseAt;
      if (elapsed < 500) {
        const t = elapsed / 500;
        ctx.save();
        ctx.strokeStyle = `rgba(229, 37, 43, ${(1 - t).toFixed(3)})`;
        ctx.lineWidth = 2.4 * (1 - t * 0.5);
        ctx.beginPath();
        ctx.arc(cx, cy, 6 + t * 36, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        this._miniPulseAt = 0;
      }
    }

    // Hover crosshair reticle
    if (this._miniHover) {
      const { mx, my } = this._miniHover;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mx - 7, my);
      ctx.lineTo(mx - 2.5, my);
      ctx.moveTo(mx + 2.5, my);
      ctx.lineTo(mx + 7, my);
      ctx.moveTo(mx, my - 7);
      ctx.lineTo(mx, my - 2.5);
      ctx.moveTo(mx, my + 2.5);
      ctx.lineTo(mx, my + 7);
      ctx.stroke();
      ctx.strokeStyle = '#E5252B';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Center player triangle (crisp white with red stroke)
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ef3340';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx - 5, cy + 6);
    ctx.lineTo(cx, cy + 3);
    ctx.lineTo(cx + 5, cy + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Outer hex border in Cornell Red & White
    this._traceMinimapHex(ctx, cx, cy, r);
    ctx.strokeStyle = '#B31B1B';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    this._traceMinimapHex(ctx, cx, cy, r - 2.1);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  _updateEnvPill() {
    const tLabel = typeof this.weather.getTimeLabel === 'function'
      ? this.weather.getTimeLabel()
      : (this.weather.timePreset || 'sunset').toUpperCase();
    const wRaw = this.weather.weather || 'clear';
    const wLabel = wRaw === 'winter' ? 'SNOW' : wRaw.toUpperCase();
    const text = `${tLabel} · ${wLabel}`;
    this._setText('envPill', text);
  }

  setPhotoFilter(id, { persist = true } = {}) {
    const next = VALID_PHOTO_FILTERS.has(id) ? id : 'natural';
    this.photoFilter = next;
    document.body.dataset.photoFilter = next;
    document.querySelectorAll('[data-photo-filter]').forEach((btn) => {
      const active = btn.dataset.photoFilter === next;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    this._syncPhotoResetUI();
    this._syncPhotoStatusPill();
    if (persist) writeStorage(PHOTO_FILTER_KEY, next);
  }

  _cyclePhotoFilter(delta) {
    const idx = PHOTO_FILTERS.findIndex((f) => f.id === this.photoFilter);
    const cur = idx >= 0 ? idx : 0;
    const next = PHOTO_FILTERS[(cur + delta + PHOTO_FILTERS.length) % PHOTO_FILTERS.length];
    if (next) this.setPhotoFilter(next.id);
  }

  setPhotoVignette(enabled, { persist = true } = {}) {
    const next = Boolean(enabled);
    this.photoVignette = next;
    document.body.dataset.photoVignette = next ? 'on' : 'off';
    this._syncPhotoVignetteUI();
    this._syncPhotoResetUI();
    if (persist) writeStorage(PHOTO_VIGNETTE_KEY, next ? '1' : '0');
    return next;
  }

  _syncPhotoVignetteUI() {
    const btn = this._el.photoVignetteBtn;
    if (!btn) return;
    btn.textContent = this.photoVignette ? 'VIGNETTE: ON' : 'VIGNETTE: OFF';
    btn.classList.toggle('active', this.photoVignette);
    btn.setAttribute('aria-pressed', String(this.photoVignette));
  }

  setPhotoGrid(enabled, { persist = true } = {}) {
    const next = Boolean(enabled);
    this.photoGrid = next;
    this._syncPhotoGridUI();
    this._syncPhotoResetUI();
    if (persist) writeStorage(PHOTO_GRID_KEY, next ? '1' : '0');
    return next;
  }

  _syncPhotoGridUI() {
    document.body.dataset.photoGrid = this.photoGrid ? 'on' : 'off';
    const btn = this._el.photoGridBtn;
    if (!btn) return;
    btn.textContent = this.photoGrid ? 'GRID: ON' : 'GRID: OFF';
    btn.classList.toggle('active', this.photoGrid);
    btn.setAttribute('aria-pressed', String(this.photoGrid));
  }

  _syncPhotoSlidersUI() {
    const fov = Math.max(32, Math.min(82, Math.round(Number.isFinite(this.photoFov) ? this.photoFov : 58)));
    const exp = Math.max(0.65, Math.min(1.55, Number.isFinite(this.photoExposure) ? this.photoExposure : 1.08));
    if (this._el.photoFov) this._el.photoFov.value = String(fov);
    if (this._el.photoFovVal) this._el.photoFovVal.textContent = `${fov}°`;
    if (this._el.photoExposure) this._el.photoExposure.value = exp.toFixed(2);
    if (this._el.photoExposureVal) this._el.photoExposureVal.textContent = exp.toFixed(2);
    this._syncPhotoResetUI();
    this._syncPhotoStatusPill();
  }

  _syncPhotoStatusPill() {
    const filterObj = PHOTO_FILTERS.find((f) => f.id === this.photoFilter) || PHOTO_FILTERS[0];
    const fov = Math.max(32, Math.min(82, Math.round(Number.isFinite(this.photoFov) ? this.photoFov : 58)));
    const exp = Math.max(0.65, Math.min(1.55, Number.isFinite(this.photoExposure) ? this.photoExposure : 1.08));
    if (this._el.photoStFilter) this._el.photoStFilter.textContent = filterObj?.shortLabel || 'NATURAL';
    if (this._el.photoStFov) this._el.photoStFov.textContent = `FOV ${fov}°`;
    if (this._el.photoStExp) this._el.photoStExp.textContent = `EXP ${exp.toFixed(2)}`;
  }

  _applyPhotoCameraSettings(camera, renderer) {
    if (camera && Number.isFinite(this.photoFov)) {
      if (Math.abs((camera.fov ?? 0) - this.photoFov) > 0.01) {
        camera.fov = this.photoFov;
        camera.updateProjectionMatrix?.();
      }
    }
    if (renderer && Number.isFinite(this.photoExposure)) {
      renderer.toneMappingExposure = this.photoExposure;
    }
  }

  _photoDefaultFov() {
    const fov = Number.isFinite(this._photoSavedFov) ? this._photoSavedFov : 58;
    return Math.max(32, Math.min(82, Math.round(fov)));
  }

  _photoDefaultExposure() {
    const weatherExp = this.weather?.getExposureState?.()?.current;
    const exp = Number.isFinite(this._photoSavedExposure)
      ? this._photoSavedExposure
      : (Number.isFinite(weatherExp) ? weatherExp : 1.08);
    return Math.max(0.65, Math.min(1.55, Number(exp.toFixed(2))));
  }

  _isPhotoDirty() {
    return (
      this.photoFilter !== 'natural' ||
      !this.photoVignette ||
      this.photoGrid ||
      Math.abs(this.photoFov - this._photoDefaultFov()) > 0.01 ||
      Math.abs(this.photoExposure - this._photoDefaultExposure()) > 0.001
    );
  }

  _syncPhotoResetUI() {
    const btn = this._el?.photoResetBtn;
    if (!btn) return;
    const dirty = this._isPhotoDirty();
    btn.classList.toggle('is-dirty', dirty);
    btn.setAttribute('aria-disabled', String(!dirty));
  }

  _showPhotoToast(text, durationMs = 1600) {
    const toast = document.getElementById('photo-toast');
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(this._photoToastTimer);
    this._photoToastTimer = setTimeout(() => toast.classList.remove('show'), durationMs);
  }

  _syncPhotoMoodExposure() {
    if (!this.photoMode) return;
    const renderer = this._lastRenderer || window.__CORNELL__?.renderer;
    const weatherExp = this.weather?.getExposureState?.()?.current;
    const nextExp = Number.isFinite(weatherExp)
      ? weatherExp
      : (Number.isFinite(renderer?.toneMappingExposure) ? renderer.toneMappingExposure : null);
    if (Number.isFinite(nextExp)) {
      this._photoSavedExposure = nextExp;
      if (!this._photoExposureManual) {
        this.photoExposure = Math.max(0.65, Math.min(1.55, Number(nextExp.toFixed(2))));
        this._applyPhotoCameraSettings(this._lastCamera, renderer);
      }
    }
    this._syncPhotoSlidersUI();
  }

  _resetPhotoControls() {
    this._photoExposureManual = false;
    this.photoFov = this._photoDefaultFov();
    this.photoExposure = this._photoDefaultExposure();
    this.setPhotoFilter('natural');
    this.setPhotoVignette(true);
    this.setPhotoGrid(false);
    this._syncPhotoSlidersUI();
    if (!this.photoMode) return;
    this._applyPhotoCameraSettings(this._lastCamera, this._lastRenderer || window.__CORNELL__?.renderer);
    this._showPhotoToast('Photo controls reset', 1600);
  }

  _resetPhotoSliders() {
    this._resetPhotoControls();
  }

  _clearPhotoHideHint() {
    if (this._photoHideHintTimer) {
      clearTimeout(this._photoHideHintTimer);
      this._photoHideHintTimer = null;
    }
    this._el.photoHideHint?.classList.remove('show');
  }

  _showPhotoHideHint(durationMs = 2200) {
    const el = this._el.photoHideHint;
    if (!el || !this.photoMode || !this._photoUiHidden) return;
    el.textContent = 'UI HIDDEN · PRESS H TO SHOW · ESC EXIT';
    el.classList.add('show');
    if (this._photoHideHintTimer) clearTimeout(this._photoHideHintTimer);
    this._photoHideHintTimer = setTimeout(() => {
      this._photoHideHintTimer = null;
      el.classList.remove('show');
    }, durationMs);
  }

  setPhotoUiHidden(hidden) {
    const next = Boolean(hidden) && this.photoMode;
    this._photoUiHidden = next;
    document.body.classList.toggle('photo-ui-hidden', next);
    const bar = this._el.photoBar || document.getElementById('photo-bar');
    if (bar) {
      const barHidden = !this.photoMode || next;
      if (barHidden) this._blurInsideModal(bar);
      bar.setAttribute('aria-hidden', String(barHidden));
      bar.inert = barHidden;
    }
    if (this._el.photoHideUiBtn) {
      this._el.photoHideUiBtn.classList.toggle('active', next);
      this._el.photoHideUiBtn.setAttribute('aria-pressed', String(next));
    }
    if (next) {
      this._showPhotoHideHint(2200);
    } else {
      this._clearPhotoHideHint();
    }
  }

  togglePhotoMode(force) {
    const wasPhoto = this.photoMode;
    const next = typeof force === 'boolean' ? force : !this.photoMode;
    this.photoMode = next;
    document.body.classList.toggle('photo-mode', next);
    this.setPhotoUiHidden(false);
    if (this._el.photoBtn) {
      this._el.photoBtn.classList.toggle('active', next);
      this._el.photoBtn.setAttribute('aria-pressed', String(next));
    }
    const bar = this._el.photoBar || document.getElementById('photo-bar');
    if (bar) {
      bar.setAttribute('aria-hidden', String(!next));
      bar.inert = !next;
    }
    const camera = this._lastCamera;
    const renderer = this._lastRenderer || window.__CORNELL__?.renderer;
    if (next) {
      if (!wasPhoto) {
        this._photoExposureManual = false;
        this._photoSavedFov = Number.isFinite(camera?.fov) ? camera.fov : 58;
        const weatherExp = this.weather?.getExposureState?.()?.current;
        const currentExp = Number.isFinite(renderer?.toneMappingExposure)
          ? renderer.toneMappingExposure
          : (Number.isFinite(weatherExp) ? weatherExp : 1.08);
        this._photoSavedExposure = currentExp;
        this.photoFov = Math.max(32, Math.min(82, Math.round(this._photoSavedFov)));
        this.photoExposure = Math.max(0.65, Math.min(1.55, Number(currentExp.toFixed(2))));
      }
      this._syncPhotoSlidersUI();
      this._el.quickHintStrip?.classList.remove('idle-dim');
      this._clearHintIdleTimer();
      document.body.dataset.photoFilter = this.photoFilter || 'natural';
      document.body.dataset.photoVignette = this.photoVignette ? 'on' : 'off';
      this._syncPhotoVignetteUI();
      this._syncPhotoGridUI();
      this._syncPostFxUI();
      this._closeAllModals();
      this._el.toast?.classList.remove('show');
      this._clearPassportToast();
      document.getElementById('center-banner')?.classList.remove('show');
      if (this._el.interactPrompt) this._el.interactPrompt.style.display = 'none';
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
    } else if (wasPhoto) {
      if (camera && Number.isFinite(this._photoSavedFov)) {
        if (Math.abs((camera.fov ?? 0) - this._photoSavedFov) > 0.001) {
          camera.fov = this._photoSavedFov;
          camera.updateProjectionMatrix?.();
        }
      }
      if (renderer) {
        const fallbackExp = this.weather?.getExposureState?.()?.current;
        const restoreExp = Number.isFinite(this._photoSavedExposure)
          ? this._photoSavedExposure
          : (Number.isFinite(fallbackExp) ? fallbackExp : 1.08);
        renderer.toneMappingExposure = restoreExp;
      }
      this._photoSavedFov = null;
      this._photoSavedExposure = null;
      this._photoExposureManual = false;
      clearTimeout(this._photoFlashTimer);
      clearTimeout(this._photoPulseTimer);
      clearTimeout(this._photoSnapTimer);
      document.getElementById('photo-flash')?.classList.remove('flash');
      document.body.classList.remove('photo-shutter-pulse');
      const snapBtn = document.getElementById('btn-snap-photo');
      if (snapBtn) {
        snapBtn.classList.remove('snapped');
        const snapLbl = snapBtn.querySelector('span');
        if (snapLbl) snapLbl.textContent = 'SNAP PNG';
      }
      this._wakeQuickHints({ restartTimer: true });
    }
  }

  capturePostcard() {
    this._clearPhotoHideHint();
    document.body.classList.add('photo-capturing');
    try {
      this._renderPostcard();
    } finally {
      document.body.classList.remove('photo-capturing');
    }
  }

  _renderPostcard() {
    const cornell = window.__CORNELL__;
    const renderer = cornell?.renderer;
    const scene = cornell?.scene;
    const camera = this._lastCamera;
    if (!renderer || !scene || !camera) return;

    if (this.photoMode) {
      this._applyPhotoCameraSettings(camera, renderer);
    }

    // Synchronously render a fresh frame immediately before reading the WebGL buffer
    renderer.render(scene, camera);
    const srcCanvas = renderer.domElement;
    const w = srcCanvas.width;
    const h = srcCanvas.height;
    if (!w || !h) return;

    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const ctx = out.getContext('2d');
    const activeFilterId = VALID_PHOTO_FILTERS.has(this.photoFilter) ? this.photoFilter : 'natural';
    const preset = PHOTO_FILTERS.find((f) => f.id === activeFilterId) || PHOTO_FILTERS[0];

    if (activeFilterId === 'natural') {
      ctx.drawImage(srcCanvas, 0, 0);
    } else if (activeFilterId === 'golden' || activeFilterId === 'vintage-bw') {
      ctx.filter = preset.cssFilter;
      ctx.drawImage(srcCanvas, 0, 0);
      ctx.filter = 'none';
    } else if (activeFilterId === 'big-red') {
      ctx.drawImage(srcCanvas, 0, 0);
      const imgData = ctx.getImageData(0, 0, w, h);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];
        const redness = Math.max(0, Math.min(1, (2.6 * r - 1.4 * g - 1.2 * b) / 255 - 0.18));
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const hcLum = Math.max(0, Math.min(255, (lum - 128) * 1.12 + 128));
        const br = Math.min(255, lum + (r - lum) * 1.45);
        const bg = Math.max(0, Math.min(255, lum + (g - lum) * 1.45));
        const bb = Math.max(0, Math.min(255, lum + (b - lum) * 1.45));
        const inv = 1 - redness;
        d[i] = hcLum * inv + br * redness;
        d[i + 1] = hcLum * inv + bg * redness;
        d[i + 2] = hcLum * inv + bb * redness;
      }
      ctx.putImageData(imgData, 0, 0);
    }

    ctx.filter = 'none';

    if (this.photoVignette) {
      const innerR = Math.min(w, h) * (activeFilterId === 'natural' ? 0.38 : activeFilterId === 'big-red' ? 0.35 : 0.33);
      const outerR = Math.hypot(w, h) * 0.56;
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, innerR, w * 0.5, h * 0.5, outerR);
      if (activeFilterId === 'golden') {
        vig.addColorStop(0, 'rgba(255, 210, 130, 0.03)');
        vig.addColorStop(0.68, 'rgba(28, 14, 3, 0.16)');
        vig.addColorStop(1, 'rgba(36, 18, 4, 0.48)');
      } else if (activeFilterId === 'vintage-bw') {
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(0.65, 'rgba(0, 0, 0, 0.22)');
        vig.addColorStop(1, 'rgba(0, 0, 0, 0.58)');
      } else if (activeFilterId === 'big-red') {
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(0.68, 'rgba(22, 2, 4, 0.18)');
        vig.addColorStop(1, 'rgba(28, 2, 4, 0.50)');
      } else {
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(0.7, 'rgba(4, 2, 6, 0.12)');
        vig.addColorStop(1, 'rgba(5, 0, 4, 0.40)');
      }
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    if (this.postcardFrame) {
      const barH = Math.max(72, Math.min(128, Math.round(h * 0.11)));
      const y0 = h - barH;
      const grad = ctx.createLinearGradient(0, y0, 0, h);
      grad.addColorStop(0, 'rgba(9, 9, 11, 0)');
      grad.addColorStop(0.32, 'rgba(9, 9, 11, 0.72)');
      grad.addColorStop(1, 'rgba(9, 9, 11, 0.92)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y0, w, barH);

      // 2px Cornell Carnelian accent line
      const padX = Math.max(20, Math.round(w * 0.025));
      const lineY = y0 + Math.round(barH * 0.34);
      ctx.fillStyle = '#E5252B';
      ctx.fillRect(padX, lineY, w - padX * 2, 2);

      const fontSize = Math.max(13, Math.min(22, Math.round(w * 0.0135)));
      const textY = lineY + Math.round((h - lineY) * 0.56);
      ctx.textBaseline = 'middle';

      const gpsText = document.getElementById('loc-gps')?.textContent?.replace(/\s+/g, ' ').trim() || '42.44800° N 76.48460° W';
      const clockText = document.getElementById('loc-time')?.textContent?.trim() || this.weather.getState().clock;
      const stampCount = this._getPassportCount();
      const rightParts = [gpsText, clockText];
      if (activeFilterId !== 'natural') rightParts.push(preset.shortLabel);
      rightParts.push(`PASSPORT ${stampCount}/${PASSPORT_STAMPS.length}`);
      const rightCaption = rightParts.join(' · ');
      ctx.font = `500 ${Math.max(11, Math.round(fontSize * 0.86))}px "JetBrains Mono", ui-monospace, monospace`;
      const rightW = ctx.measureText(rightCaption).width;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.textAlign = 'right';
      ctx.fillText(rightCaption, w - padX, textY);

      ctx.font = `700 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
      let leftCaption = `CORNELL UNIVERSITY · ${this.currentZoneName}`;
      if (this.currentLookAtBuilding?.name) {
        leftCaption += ` · ${this.currentLookAtBuilding.name}`;
      }
      const maxLeftW = Math.max(120, w - padX * 2 - rightW - 24);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.fillText(leftCaption, padX, textY, maxLeftW);
    }

    const now = new Date();
    const pad2 = (n) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}-${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`;
    const zoneSlug = (this.currentZoneId || 'campus').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    const filterPart = activeFilterId !== 'natural' ? `-${activeFilterId}` : '';
    const filename = `cornell-3d-${zoneSlug}${filterPart}-${stamp}.png`;

    const dataUrl = out.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    // Shutter flash, corner-bracket pulse, SNAP PNG confirmation & toast
    const flash = document.getElementById('photo-flash');
    if (flash) {
      clearTimeout(this._photoFlashTimer);
      flash.classList.remove('flash');
      void flash.offsetWidth;
      flash.classList.add('flash');
      this._photoFlashTimer = setTimeout(() => flash.classList.remove('flash'), 280);
    }
    clearTimeout(this._photoPulseTimer);
    document.body.classList.remove('photo-shutter-pulse');
    void document.body.offsetWidth;
    document.body.classList.add('photo-shutter-pulse');
    this._photoPulseTimer = setTimeout(() => document.body.classList.remove('photo-shutter-pulse'), 240);
    const snapBtn = document.getElementById('btn-snap-photo');
    if (snapBtn) {
      clearTimeout(this._photoSnapTimer);
      snapBtn.classList.add('snapped');
      const snapLbl = snapBtn.querySelector('span');
      if (snapLbl) snapLbl.textContent = 'SAVED';
      this._photoSnapTimer = setTimeout(() => {
        snapBtn.classList.remove('snapped');
        if (snapLbl) snapLbl.textContent = 'SNAP PNG';
      }, 650);
    }
    const toast = document.getElementById('photo-toast');
    if (toast) {
      toast.textContent = `SAVED ${filename}`;
      toast.classList.add('show');
      clearTimeout(this._photoToastTimer);
      this._photoToastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
    }
  }

  _updateLookAt(camera) {
    if (!this._lookAtPill || !this.namedBuildings.length) return;
    camera.getWorldPosition(this._camPos);
    camera.getWorldDirection(this._camDir);

    const cx0 = this._camPos.x;
    const cy0 = this._camPos.y;
    const cz0 = this._camPos.z;
    const dx0 = this._camDir.x;
    const dy0 = this._camDir.y;
    const dz0 = this._camDir.z;

    let best = null;
    let bestDist = 0;
    let bestScore = Infinity;

    for (let i = 0; i < this.namedBuildings.length; i++) {
      const b = this.namedBuildings[i];
      const dx = b.cx - cx0;
      const dz = b.cz - cz0;
      const hDistSq = dx * dx + dz * dz;
      if (hDistSq < 100 || hDistSq > 67600) continue;

      const targetY = cy0 * 0.25 + b.h * 0.45;
      const dy = targetY - cy0;
      this._toBldg.set(dx, dy, dz).normalize();
      const dot = this._toBldg.x * dx0 + this._toBldg.y * dy0 + this._toBldg.z * dz0;
      if (dot < 0.90) continue;

      const dist = Math.sqrt(hDistSq);
      const score = (1 - dot) * 180 + dist * 0.35;
      if (score < bestScore) {
        bestScore = score;
        best = b;
        bestDist = dist;
      }
    }

    const now = performance.now();
    if (best) {
      this._lookAtLostAt = 0;
      this.currentLookAtBuilding = best;
      const roundedDist = Math.round(bestDist);
      const meta = `${roundedDist} m · ${best.category}`;
      if (best.name !== this._lastLookAtName) {
        this._lastLookAtName = best.name;
        this._lookAtNameEl.textContent = best.name;
      }
      if (meta !== this._lastLookAtMeta) {
        this._lastLookAtMeta = meta;
        this._lookAtMetaEl.textContent = meta;
      }
      if (!this._lookAtPill.classList.contains('visible')) {
        this._lookAtPill.classList.add('visible');
      }
    } else if (this.currentLookAtBuilding) {
      if (!this._lookAtLostAt) {
        this._lookAtLostAt = now;
      } else if (now - this._lookAtLostAt >= 350) {
        this.currentLookAtBuilding = null;
        this._lookAtLostAt = 0;
        this._lookAtPill.classList.remove('visible');
      }
    }
  }

  _postZoneChat(zoneId) {
    const now = Date.now();
    if (now - this._lastZoneChatAt < 25000) return;
    const zoneChatMap = {
      bradfield: [0],
      'eng-quad': [1],
      gates: [1],
      'libe-slope': [2, 9],
      mcgraw: [3, 11],
      collegetown: [4],
      'arts-quad': [5, 8],
      lynah: [6],
      louies: [7],
      'north-campus': [7],
      'ho-plaza': [10],
    };
    const indices = zoneChatMap[zoneId];
    if (!indices || !indices.length) return;
    const idx = indices[Math.floor(Math.random() * indices.length)];
    const m = CAMPUS_CHAT_POOL[idx];
    if (!m) return;
    this._lastZoneChatAt = now;
    this.addChat(m.user, m.text);
  }

  _updateWaypoints(camera, activeMissionWp) {
    if (!this.showWaypoints || this.photoMode) return;
    const list = activeMissionWp
      ? [activeMissionWp, ...this.staticWaypoints.slice(0, 3)]
      : this.staticWaypoints.slice(0, 4);

    while (this.wpPills.length < list.length) {
      const div = document.createElement('div');
      div.className = 'wp-pill';
      this.waypointsLayer.appendChild(div);
      this.wpPills.push(div);
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    const tmp = this._wpScratch;

    this.wpPills.forEach((pill, i) => {
      const item = list[i];
      if (!item) {
        pill.style.display = 'none';
        return;
      }
      const dist = Math.round(this.player.pos.distanceTo(item.pos));
      if (!item.mission && (dist < 28 || dist > 620)) {
        pill.style.display = 'none';
        return;
      }
      tmp.copy(item.pos).project(camera);
      if (tmp.z > 1) {
        pill.style.display = 'none';
        return;
      }
      const sx = (tmp.x * 0.5 + 0.5) * w;
      const sy = (-tmp.y * 0.5 + 0.5) * h;
      if (sx < 60 || sx > w - 60 || sy < 70 || sy > h - 100) {
        pill.style.display = 'none';
        return;
      }
      pill.style.display = 'flex';
      pill.style.left = `${sx}px`;
      pill.style.top = `${sy}px`;
      if (pill._label !== item.label || pill._dist !== dist) {
        pill._label = item.label;
        pill._dist = dist;
        pill.className = `wp-pill${item.mission ? ' mission' : ''}`;
        pill.innerHTML = `<span>${item.label}</span><span class="wp-dist">${dist} m</span>`;
      }
    });
  }

  update(camera, activeMissionWp, perf) {
    this._lastCamera = camera;
    if (perf?.renderer) this._lastRenderer = perf.renderer;
    if (this.photoMode) {
      this._applyPhotoCameraSettings(camera, perf?.renderer || window.__CORNELL__?.renderer);
    }
    if (!this._qualitySynced && window.__CORNELL__?.setQuality) {
      this._qualitySynced = true;
      if (this._storedQuality) {
        this.setQualityPreset(this._storedQuality, { persist: false, announce: false });
      } else {
        const current = window.__CORNELL__.getQuality?.() || 'med';
        this._syncQualityUI(current);
      }
    }
    if (!this._postFxSynced && typeof window.__CORNELL__?.setPostFxEnabled === 'function') {
      this._postFxSynced = true;
      window.__CORNELL__.setPostFxEnabled(this.postFxEnabled);
      this._syncPostFxUI();
    }
    const dt = (perf && perf.dt > 0 && perf.dt < 0.25) ? perf.dt : 0.016;
    const pos = this.player.pos;
    const orig = this.data.origin;

    // Guided Campus Tour panoramic drift, pitch easing & auto-advance
    if (this.tourActive) {
      if (this.player.dragging) {
        this._tourTargetPitch = null;
      } else if (this._tourTargetPitch !== null) {
        const diff = this._tourTargetPitch - this.player.camPitch;
        if (Math.abs(diff) < 0.002) {
          this.player.camPitch = this._tourTargetPitch;
          this._tourTargetPitch = null;
        } else {
          this.player.camPitch += diff * (1 - Math.exp(-6 * dt));
        }
      }
      const k = this.player.keys || {};
      const moving = !!(
        k.KeyW || k.KeyA || k.KeyS || k.KeyD ||
        k.ArrowUp || k.ArrowDown || k.ArrowLeft || k.ArrowRight
      );
      if (!this.tourPaused && !this.player.dragging && !moving) {
        this.player.camYaw += dt * 0.11;
      }
      if (this.tourAuto && !this.tourPaused && !this.photoMode) {
        this._tourAutoElapsed += dt;
        const ratio = Math.min(1, this._tourAutoElapsed / TOUR_AUTO_SECONDS);
        if (this._el.tourProgressFill) {
          this._setStyle('tourProgressFill', 'transform', `scaleX(${ratio.toFixed(4)})`);
        }
        if (this._tourAutoElapsed >= TOUR_AUTO_SECONDS) {
          this.nextTourStop();
        }
      }
    }

    // Live McGraw Chimes Now-Playing badge polling (zero-alloc) & progress bar
    const chimeInfo = this.audio?.getActiveChimesInfo?.();
    if (chimeInfo && chimeInfo.startedAt && chimeInfo.startedAt !== this._lastAudioChimeStartedAt) {
      this._lastAudioChimeStartedAt = chimeInfo.startedAt;
      const dur = (Number.isFinite(chimeInfo.duration) && chimeInfo.duration > 0.5)
        ? chimeInfo.duration
        : ((Number.isFinite(chimeInfo.durationSec) && chimeInfo.durationSec > 0.5) ? chimeInfo.durationSec : 8.5);
      const sub = chimeInfo.subText || (chimeInfo.source === 'hourly' ? 'McGraw Tower · Top-of-Hour Carillon' : undefined);
      this.showChimesToast(chimeInfo.title || "Far Above Cayuga's Waters", dur, sub);
    }
    if (this._chimesToastActive && this._el.chimesToastFill) {
      const ratio = Math.min(1, Math.max(0, (performance.now() - this._chimesToastStartedAt) / (this._chimesToastDuration * 1000)));
      this._setStyle('chimesToastFill', 'transform', `scaleX(${ratio.toFixed(4)})`);
    }

    // Live GPS coordinates
    if (pos.x !== this._gpsX || pos.z !== this._gpsZ) {
      this._gpsX = pos.x;
      this._gpsZ = pos.z;
      const lat = orig.lat - pos.z / orig.mPerLat;
      const lon = orig.lon + pos.x / orig.mPerLon;
      this._setText('locGps', `${lat.toFixed(5)}° N  ${Math.abs(lon).toFixed(5)}° W`);
    }
    this._setText('locTime', this.weather.getState().clock);
    this._updateEnvPill();

    // Zone detection
    const zone = zoneAt(pos.x, pos.z) || DEFAULT_ZONE;
    if (zone.id !== this.currentZoneId) {
      const prevZoneId = this.currentZoneId;
      this.currentZoneId = zone.id;
      this.currentZoneName = zone.name;
      this._setText('locTitle', zone.name);
      this._setText('locSub', zone.sub);
      this.showBanner('ENTERING', zone.name.toUpperCase(), zone.sub, 3000);
      if (prevZoneId !== null) {
        this._postZoneChat(zone.id);
        const locCard = this._el.locCard;
        if (locCard) {
          locCard.classList.remove('region-entering');
          void locCard.offsetWidth;
          locCard.classList.add('region-entering');
          clearTimeout(this._regionEnterTimer);
          this._regionEnterTimer = setTimeout(() => {
            this._regionEnterTimer = null;
            locCard.classList.remove('region-entering');
          }, 1100);
        }
      }
      // The spawn zone is recorded without a toast so it doesn't compete with the boot banner
      this._discoverZone(zone, prevZoneId === null);
    }

    if ((this._lookAtFrame++ % 3) === 0) {
      this._updateLookAt(camera);
    }

    if (!this._passportInitialized || (this._passportFrame++ % 6) === 0) {
      this._checkPassportProximity(pos);
    }

    const flyoverActive = Boolean(window.__CORNELL__?.isFlyoverActive?.());
    this._syncFlyoverUI(flyoverActive);
    if (flyoverActive) {
      const fState = window.__CORNELL__?.getFlyoverState?.();
      if (fState) {
        const title = fState.chapterTitle || '';
        if (this._el.flyoverText && title !== this._lastFlyoverChapterTitle) {
          this._lastFlyoverChapterTitle = title;
          this._el.flyoverText.textContent = title || this._defaultFlyoverText;
        }
        const progStr = Number.isFinite(fState.progress)
          ? Math.max(0, Math.min(1, fState.progress)).toFixed(3)
          : '0.000';
        if (this._el.flyoverPill && progStr !== this._lastFlyoverProgress) {
          this._lastFlyoverProgress = progStr;
          this._el.flyoverPill.style.setProperty('--flyover-progress', progStr);
        }
      }
    }
    this._syncCameraModeUI();
    this._syncEmoteUI();
    this._syncOutfitUI();
    this._updateFlightTelemetry(flyoverActive);

    this._updateCompass(camera, activeMissionWp);
    this._updateTelemetry(perf);
    this._drawMinimap(activeMissionWp);
    if (this._mapOpen) {
      this._drawCampusMap(activeMissionWp);
    }
    const nowMs = performance.now();
    if (nowMs - this._lastRecordsSyncAt >= 1000) {
      this._lastRecordsSyncAt = nowMs;
      this._syncRecordsPill();
    }
    this._updateWaypoints(camera, activeMissionWp);
  }

  _initCampusMap() {
    const canvas = this._el.mapCanvas;
    const viewport = this._el.mapViewport;
    if (!canvas || !viewport) return;
    this._mapCtx = canvas.getContext('2d');
    this._mapLandmarks = this.buildingIndex.filter((b) => b.styleKey === 'landmark');

    // Populate 10 core campus precinct quick-pan/jump pills
    if (this._el.mapPrecincts) {
      this._el.mapPrecincts.textContent = '';
      for (const pr of CAMPUS_PRECINCTS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'map-precinct-btn';
        btn.textContent = pr.name;
        btn.title = `Focus ${pr.name} on map`;
        btn.addEventListener('click', () => {
          this._mapCenterX = pr.x;
          this._mapCenterZ = pr.z;
          this._mapZoom = pr.zoom;
        });
        this._el.mapPrecincts.appendChild(btn);
      }
    }

    // 7-Region filter pills
    this._el.mapRegionFilters?.querySelectorAll('.map-region-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        this._setMapRegion(pill.dataset.mapRegion || 'all', { pan: true });
      });
    });

    // Passport sidebar quick actions
    this._el.mapNextStampBtn?.addEventListener('click', () => {
      const px = this.player?.pos?.x || 0;
      const pz = this.player?.pos?.z || 0;
      let best = null;
      let bestDist = Infinity;
      for (const s of PASSPORT_STAMPS) {
        if (this.passportStamps?.[s.id]) continue;
        const d = Math.hypot(s.x - px, s.z - pz);
        if (d < bestDist) {
          bestDist = d;
          best = s;
        }
      }
      if (!best) {
        this._syncMapPassportCard();
        return;
      }
      if (!this._mapLayers.passport) {
        this._mapLayers.passport = true;
        const chip = document.querySelector('[data-map-layer="passport"]');
        if (chip) {
          chip.classList.add('active');
          chip.setAttribute('aria-pressed', 'true');
        }
        this._syncMapLegend();
      }
      const stampRegion = regionForZoneId(zoneAt(best.x, best.z)?.id, best.x, best.z);
      if (this._mapRegion !== 'all' && this._mapRegion !== stampRegion) {
        this._setMapRegion('all', { pan: false });
      }
      this._mapCenterX = best.x;
      this._mapCenterZ = best.z;
      this._mapZoom = 2.1;
      this._mapHoverPassport = best;
      if (this._el.mapHover) {
        this._setText('mapHover', `PASSPORT ${best.code} · ${best.name} (UNSTAMPED) · ${Math.round(bestDist)} m · Click to teleport`);
      }
      this._drawCampusMap(null);
    });

    this._el.mapOpenPassportBtn?.addEventListener('click', () => {
      this.openPassportModal();
    });

    this._syncMapPassportCard();

    // Layer toggle chips & legend items
    const toggleMapLayer = (layer) => {
      if (!(layer in this._mapLayers)) return;
      this._mapLayers[layer] = !this._mapLayers[layer];
      const chip = document.querySelector(`[data-map-layer="${layer}"]`);
      if (chip) {
        chip.classList.toggle('active', this._mapLayers[layer]);
        chip.setAttribute('aria-pressed', String(this._mapLayers[layer]));
      }
      if (layer === 'passport' && !this._mapLayers.passport) {
        this._mapHoverPassport = null;
      } else if (layer === 'landmarks' && !this._mapLayers.landmarks) {
        this._mapHoverLandmark = null;
      } else if (layer === 'challenges' && !this._mapLayers.challenges) {
        this._mapHoverChallenge = null;
      } else if (layer === 'lore' && !this._mapLayers.lore) {
        this._mapHoverEgg = null;
      }
      this._syncMapLegend();
      this._hideCampusMapTip();
      this._drawCampusMap(null);
    };
    document.querySelectorAll('[data-map-layer]').forEach((chip) => {
      chip.addEventListener('click', () => toggleMapLayer(chip.dataset.mapLayer));
    });
    document.querySelectorAll('#campus-map-legend [data-legend-layer]').forEach((item) => {
      item.addEventListener('click', () => toggleMapLayer(item.dataset.legendLayer));
    });
    this._syncMapLegend();

    // Zoom & view controls
    document.getElementById('map-zoom-in')?.addEventListener('click', () => {
      this._mapZoom = Math.min(4.5, this._mapZoom * 1.28);
    });
    document.getElementById('map-zoom-out')?.addEventListener('click', () => {
      this._mapZoom = Math.max(0.85, this._mapZoom / 1.28);
    });
    document.getElementById('map-reset')?.addEventListener('click', () => {
      this._setMapRegion('all', { pan: true });
    });
    document.getElementById('map-center-me')?.addEventListener('click', () => {
      this._mapCenterX = this.player.pos.x;
      this._mapCenterZ = this.player.pos.z;
      this._mapZoom = Math.max(1.8, this._mapZoom);
    });

    // Wheel zoom around cursor
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this._hideCampusMapTip();
      const before = this._mapClientToWorld(e.clientX, e.clientY);
      if (!before) return;
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      const nextZoom = Math.max(0.85, Math.min(4.5, this._mapZoom * factor));
      if (nextZoom === this._mapZoom) return;
      this._mapZoom = nextZoom;
      const after = this._mapClientToWorld(e.clientX, e.clientY);
      if (after) {
        this._mapCenterX += before.worldX - after.worldX;
        this._mapCenterZ += before.worldZ - after.worldZ;
      }
    }, { passive: false });

    // Drag-to-pan & click-anywhere teleport
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this._hideCampusMapTip();
      canvas.setPointerCapture?.(e.pointerId);
      this._mapDrag = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        moved: 0,
      };
      viewport.classList.add('dragging');
    });

    canvas.addEventListener('pointermove', (e) => {
      if (this._mapDrag && this._mapDrag.pointerId === e.pointerId) {
        const dx = e.clientX - this._mapDrag.lastX;
        const dy = e.clientY - this._mapDrag.lastY;
        this._mapDrag.lastX = e.clientX;
        this._mapDrag.lastY = e.clientY;
        this._mapDrag.moved += Math.hypot(dx, dy);
        const scale = this._getMapPixelsPerMeter();
        if (scale > 0) {
          this._mapCenterX -= dx / scale;
          this._mapCenterZ -= dy / scale;
        }
        return;
      }
      this._updateCampusMapHover(e.clientX, e.clientY);
    });

    const endDrag = (e) => {
      if (!this._mapDrag || this._mapDrag.pointerId !== e.pointerId) return;
      const moved = this._mapDrag.moved;
      this._mapDrag = null;
      viewport.classList.remove('dragging');
      canvas.releasePointerCapture?.(e.pointerId);
      const tapTol = e.pointerType === 'touch' ? 10 : 5;
      if (moved <= tapTol) {
        this._handleCampusMapClick(e.clientX, e.clientY);
      }
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('pointerleave', () => {
      this._mapHoverWorld = null;
      this._mapHoverLandmark = null;
      this._mapHoverPassport = null;
      this._mapHoverChallenge = null;
      this._mapHoverEgg = null;
      this._hideCampusMapTip();
      if (this._el.mapHover) {
        this._setText('mapHover', 'Click anywhere to teleport · Drag to pan · Scroll to zoom');
      }
    });
  }

  _hideCampusMapTip() {
    const tip = this._el?.mapTip;
    if (!tip) return;
    tip.classList.remove('show');
    tip.setAttribute('aria-hidden', 'true');
  }

  _showCampusMapTip(sx, sy, rectW, rectH, kicker, title, meta) {
    const tip = this._el?.mapTip;
    if (!tip) return;
    if (this._el.mapTipKicker) this._el.mapTipKicker.textContent = kicker || '';
    if (this._el.mapTipTitle) this._el.mapTipTitle.textContent = title || '';
    if (this._el.mapTipMeta) this._el.mapTipMeta.textContent = meta || '';
    tip.classList.add('show');
    tip.setAttribute('aria-hidden', 'false');
    const tipW = tip.offsetWidth || 180;
    const tipH = tip.offsetHeight || 52;
    const pad = 8;
    const gap = 14;
    let left = sx + gap;
    let top = sy - tipH - gap;
    if (left + tipW > rectW - pad) left = sx - tipW - gap;
    if (top < pad) top = sy + gap;
    left = Math.max(pad, Math.min(rectW - tipW - pad, left));
    top = Math.max(pad, Math.min(rectH - tipH - pad, top));
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
  }

  _setMapRegion(regionId, { pan = true } = {}) {
    const region = CAMPUS_REGIONS.find((r) => r.id === regionId) || CAMPUS_REGIONS[0];
    this._mapRegion = region.id;
    this._mapHoverLandmark = null;
    this._mapHoverPassport = null;
    this._mapHoverChallenge = null;
    this._mapHoverEgg = null;
    this._hideCampusMapTip();
    this._el.mapRegionFilters?.querySelectorAll('.map-region-pill').forEach((pill) => {
      const active = pill.dataset.mapRegion === this._mapRegion;
      pill.classList.toggle('active', active);
      pill.setAttribute('aria-pressed', String(active));
    });
    let visible = 0;
    const total = this._teleportSpots?.length || 0;
    if (this._teleportSpots) {
      for (let i = 0; i < this._teleportSpots.length; i++) {
        const entry = this._teleportSpots[i];
        const show = this._mapRegion === 'all' || entry.regionGroup === this._mapRegion;
        entry.btn.style.display = show ? '' : 'none';
        if (show) visible++;
      }
    }
    if (this._el.mapTpCount) {
      this._setText('mapTpCount', `${visible} / ${total}`);
    }
    if (pan) {
      this._mapCenterX = region.x;
      this._mapCenterZ = region.z;
      this._mapZoom = region.zoom;
    }
    if (this._mapOpen) {
      this._drawCampusMap(null);
    }
  }

  _syncMapPassportCard() {
    const count = this._getPassportCount();
    const total = PASSPORT_STAMPS.length;
    if (this._el?.mapPassportLabel) {
      this._setText('mapPassportLabel', `PASSPORT ${count}/${total}`);
    }
    if (this._el?.mapPassportFill) {
      this._el.mapPassportFill.style.transform = `scaleX(${total ? count / total : 0})`;
    }
    if (this._el?.mapNextStampBtn) {
      const done = count >= total;
      this._el.mapNextStampBtn.disabled = done;
      this._el.mapNextStampBtn.textContent = done ? `ALL ${total} STAMPED` : 'NEXT UNSTAMPED';
    }
  }

  _getMapWorldBounds() {
    const t = this.data?.terrain;
    const xMin = Number.isFinite(t?.x_min) ? t.x_min : -1200;
    const xMax = Number.isFinite(t?.x_max) ? t.x_max : 1200;
    const zMin = Number.isFinite(t?.z_min) ? t.z_min : -1200;
    const zMax = Number.isFinite(t?.z_max) ? t.z_max : 1200;
    return { xMin, xMax, zMin, zMax };
  }

  _getMapPixelsPerMeter() {
    const canvas = this._el.mapCanvas;
    if (!canvas) return 0.5;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || 600;
    const h = rect.height || 500;
    return (Math.min(w, h) / 1680) * this._mapZoom;
  }

  _mapClientToWorld(clientX, clientY) {
    const canvas = this._el.mapCanvas;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const scale = this._getMapPixelsPerMeter();
    const worldX = this._mapCenterX + (sx - rect.width * 0.5) / scale;
    const worldZ = this._mapCenterZ + (sy - rect.height * 0.5) / scale;
    return { sx, sy, worldX, worldZ, rectW: rect.width, rectH: rect.height };
  }

  _findPassportNearClient(sx, sy, rectW, rectH) {
    if (!this._mapLayers.passport) return null;
    const activeRegion = this._mapRegion || 'all';
    const scale = this._getMapPixelsPerMeter();
    const cx = rectW * 0.5;
    const cy = rectH * 0.5;
    let best = null;
    let bestD = 18;
    for (let i = 0; i < PASSPORT_STAMPS.length; i++) {
      const s = PASSPORT_STAMPS[i];
      if (activeRegion !== 'all' && regionForZoneId(zoneAt(s.x, s.z)?.id, s.x, s.z) !== activeRegion) continue;
      const lx = cx + (s.x - this._mapCenterX) * scale;
      const ly = cy + (s.z - this._mapCenterZ) * scale;
      const d = Math.hypot(lx - sx, ly - sy);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  _findLandmarkNearClient(sx, sy, rectW, rectH) {
    if (!this._mapLayers.landmarks || !this._mapLandmarks?.length) return null;
    const activeRegion = this._mapRegion || 'all';
    const scale = this._getMapPixelsPerMeter();
    const cx = rectW * 0.5;
    const cy = rectH * 0.5;
    let best = null;
    let bestD = 16;
    for (let i = 0; i < this._mapLandmarks.length; i++) {
      const lm = this._mapLandmarks[i];
      if (activeRegion !== 'all' && lm.regionGroup !== activeRegion) continue;
      const lx = cx + (lm.cx - this._mapCenterX) * scale;
      const ly = cy + (lm.cz - this._mapCenterZ) * scale;
      const d = Math.hypot(lx - sx, ly - sy);
      if (d < bestD) {
        bestD = d;
        best = lm;
      }
    }
    return best;
  }

  _findChallengeNearClient(sx, sy, rectW, rectH) {
    if (!this._mapLayers.challenges) return null;
    const activeRegion = this._mapRegion || 'all';
    const scale = this._getMapPixelsPerMeter();
    const cx = rectW * 0.5;
    const cy = rectH * 0.5;
    let best = null;
    let bestD = 9.5;
    for (let i = 0; i < CORNELL_CHALLENGES.length; i++) {
      const ch = CORNELL_CHALLENGES[i];
      const cp0 = ch.checkpoints?.[0];
      if (!cp0) continue;
      if (activeRegion !== 'all' && regionForZoneId(zoneAt(cp0.x, cp0.z)?.id, cp0.x, cp0.z) !== activeRegion) continue;
      const lx = cx + (cp0.x - this._mapCenterX) * scale;
      const ly = cy + (cp0.z - this._mapCenterZ) * scale;
      const d = Math.hypot(lx - sx, ly - sy);
      if (d < bestD) {
        bestD = d;
        best = ch;
      }
    }
    return best;
  }

  _findLoreEggNearClient(sx, sy, rectW, rectH) {
    if (!this._mapLayers.lore) return null;
    const activeRegion = this._mapRegion || 'all';
    const scale = this._getMapPixelsPerMeter();
    const cx = rectW * 0.5;
    const cy = rectH * 0.5;
    let best = null;
    let bestD = 7.5;
    for (let i = 0; i < CORNELL_EASTER_EGGS.length; i++) {
      const egg = CORNELL_EASTER_EGGS[i];
      if (activeRegion !== 'all' && regionForZoneId(zoneAt(egg.x, egg.z)?.id, egg.x, egg.z) !== activeRegion) continue;
      const lx = cx + (egg.x - this._mapCenterX) * scale;
      const ly = cy + (egg.z - this._mapCenterZ) * scale;
      const d = Math.hypot(lx - sx, ly - sy);
      if (d < bestD) {
        bestD = d;
        best = egg;
      }
    }
    return best;
  }

  _updateCampusMapHover(clientX, clientY) {
    const pt = this._mapClientToWorld(clientX, clientY);
    if (!pt) return;
    this._mapHoverWorld = { x: pt.worldX, z: pt.worldZ };
    const hitPass = this._findPassportNearClient(pt.sx, pt.sy, pt.rectW, pt.rectH);
    this._mapHoverPassport = hitPass;
    if (hitPass) {
      this._mapHoverLandmark = null;
      this._mapHoverChallenge = null;
      this._mapHoverEgg = null;
      const status = this.passportStamps?.[hitPass.id] ? 'STAMPED' : 'UNSTAMPED';
      const playerDist = Math.round(Math.hypot(hitPass.x - this.player.pos.x, hitPass.z - this.player.pos.z));
      this._showCampusMapTip(
        pt.sx, pt.sy, pt.rectW, pt.rectH,
        `PASSPORT · ${hitPass.code}`,
        hitPass.name,
        `${status} · ${playerDist} m · Click to teleport`
      );
      if (this._el.mapHover) {
        this._setText('mapHover', `PASSPORT ${hitPass.code} · ${hitPass.name} (${status}) · ${playerDist} m · Click to teleport`);
      }
      return;
    }

    const hitLm = this._findLandmarkNearClient(pt.sx, pt.sy, pt.rectW, pt.rectH);
    this._mapHoverLandmark = hitLm;
    if (hitLm) {
      this._mapHoverChallenge = null;
      this._mapHoverEgg = null;
      const playerDist = Math.round(Math.hypot(hitLm.cx - this.player.pos.x, hitLm.cz - this.player.pos.z));
      const zone = zoneAt(hitLm.cx, hitLm.cz);
      const regionName = zone ? zone.name : (hitLm.region || 'Cornell Campus');
      this._showCampusMapTip(
        pt.sx, pt.sy, pt.rectW, pt.rectH,
        `LANDMARK · ${regionName}`,
        hitLm.name,
        `${playerDist} m · Click to teleport`
      );
      if (this._el.mapHover) {
        this._setText('mapHover', `${regionName} · Near ${hitLm.name} · ${playerDist} m away · Click to teleport to ${hitLm.name}`);
      }
      return;
    }

    const hitCh = this._findChallengeNearClient(pt.sx, pt.sy, pt.rectW, pt.rectH);
    this._mapHoverChallenge = hitCh;
    if (hitCh) {
      this._mapHoverEgg = null;
      const cp0 = hitCh.checkpoints[0];
      const stats = window.__CORNELL__?.minigames?.getChallengeStats?.();
      const chStat = stats?.challenges?.find((c) => c.id === hitCh.id) || null;
      const medalLabel = chStat?.medal ? chStat.medal.toUpperCase() : 'OPEN';
      const bestText = Number.isFinite(chStat?.bestSec) ? `BEST ${chStat.bestSec.toFixed(1)}s` : 'NO TIME';
      const playerDist = Math.round(Math.hypot(cp0.x - this.player.pos.x, cp0.z - this.player.pos.z));
      this._showCampusMapTip(
        pt.sx, pt.sy, pt.rectW, pt.rectH,
        `CHALLENGE · ${medalLabel}`,
        hitCh.title,
        `PAR ${hitCh.parSec}s · ${bestText} · ${playerDist} m · Click to teleport`
      );
      if (this._el.mapHover) {
        this._setText('mapHover', `CHALLENGE · ${hitCh.title} (PAR ${hitCh.parSec}s · ${medalLabel}) · ${playerDist} m · Click to teleport`);
      }
      return;
    }

    const hitEgg = this._findLoreEggNearClient(pt.sx, pt.sy, pt.rectW, pt.rectH);
    this._mapHoverEgg = hitEgg;
    if (hitEgg) {
      const found = Boolean(this.foundEggsRef?.has(hitEgg.id));
      const status = found ? 'FOUND' : 'UNDISCOVERED';
      const title = found ? hitEgg.title : '???';
      const playerDist = Math.round(Math.hypot(hitEgg.x - this.player.pos.x, hitEgg.z - this.player.pos.z));
      this._showCampusMapTip(
        pt.sx, pt.sy, pt.rectW, pt.rectH,
        `LORE · ${status}`,
        title,
        `${playerDist} m · ${found ? 'Discovered Easter Egg' : 'Explore nearby to discover'}`
      );
      if (this._el.mapHover) {
        this._setText('mapHover', `LORE · ${title} (${status}) · ${playerDist} m · Click to teleport`);
      }
      return;
    }

    this._hideCampusMapTip();

    const zone = zoneAt(pt.worldX, pt.worldZ);
    const regionName = zone ? zone.name : 'Cornell Campus';
    let nearest = null;
    let nearestD = 95;
    for (let i = 0; i < this.buildingIndex.length; i++) {
      const b = this.buildingIndex[i];
      const d = Math.hypot(b.cx - pt.worldX, b.cz - pt.worldZ);
      if (d < nearestD) {
        nearestD = d;
        nearest = b;
      }
    }
    const playerDist = Math.round(Math.hypot(pt.worldX - this.player.pos.x, pt.worldZ - this.player.pos.z));
    const bldgText = nearest ? ` · Near ${nearest.name}` : '';
    if (this._el.mapHover) {
      this._setText('mapHover', `${regionName}${bldgText} · ${playerDist} m away · Click to teleport`);
    }
  }

  _handleCampusMapClick(clientX, clientY) {
    const pt = this._mapClientToWorld(clientX, clientY);
    if (!pt) return;
    this._stopFlyoverIfActive();
    if (this.tourActive) this.stopTour();

    const hitPass = this._findPassportNearClient(pt.sx, pt.sy, pt.rectW, pt.rectH);
    if (hitPass) {
      const dist = Math.round(Math.hypot(hitPass.tx - this.player.pos.x, hitPass.tz - this.player.pos.z));
      this.player.camPitch = 0.24;
      this.player.teleport(hitPass.tx, hitPass.tz, hitPass.yaw);
      this._miniPulseAt = performance.now();
      this.closeCampusMap();
      this.addChat('PASSPORT', `Teleported to ${hitPass.code} · ${hitPass.name} (${dist} m).`, true);
      return;
    }

    const hitLm = this._findLandmarkNearClient(pt.sx, pt.sy, pt.rectW, pt.rectH);
    if (hitLm) {
      const spot = this._computeBuildingFrontSpot(hitLm);
      const dist = Math.round(Math.hypot(spot.x - this.player.pos.x, spot.z - this.player.pos.z));
      this.player.camPitch = 0.24;
      this.player.teleport(spot.x, spot.z, spot.yaw);
      this._miniPulseAt = performance.now();
      this.closeCampusMap();
      this.addChat('MAP', `Teleported to ${hitLm.name} (${hitLm.region}, ${dist} m).`, true);
      return;
    }

    const hitCh = this._findChallengeNearClient(pt.sx, pt.sy, pt.rectW, pt.rectH);
    if (hitCh?.checkpoints?.[0]) {
      const cp0 = hitCh.checkpoints[0];
      const tx = cp0.x + 3.5;
      const tz = cp0.z + 3.5;
      const dist = Math.round(Math.hypot(tx - this.player.pos.x, tz - this.player.pos.z));
      this.player.camPitch = 0.24;
      this.player.teleport(tx, tz, this.player.camYaw);
      this._miniPulseAt = performance.now();
      this.closeCampusMap();
      this.addChat('CHALLENGE', `Teleported to ${hitCh.title} start pad (${dist} m).`, true);
      return;
    }

    const t = this.player?.terrain;
    const xMin = Number.isFinite(t?.xMin) ? t.xMin + 25 : -1175;
    const xMax = Number.isFinite(t?.xMax) ? t.xMax - 25 : 1175;
    const zMin = Number.isFinite(t?.zMin) ? t.zMin + 25 : -1175;
    const zMax = Number.isFinite(t?.zMax) ? t.zMax - 25 : 1175;
    const wx = Math.max(xMin, Math.min(xMax, pt.worldX));
    const wz = Math.max(zMin, Math.min(zMax, pt.worldZ));
    const dist = Math.round(Math.hypot(wx - this.player.pos.x, wz - this.player.pos.z));
    this.player.teleport(wx, wz, this.player.camYaw);
    this._miniPulseAt = performance.now();
    this.closeCampusMap();
    const z = zoneAt(wx, wz);
    this.addChat('MAP', `Teleported to ${z ? z.name : 'Cornell Campus'} (${dist} m).`, true);
  }

  _buildCampusMapCache() {
    if (this._mapCacheCanvas) return this._mapCacheCanvas;
    const size = 2048;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const { xMin, xMax, zMin, zMax } = this._getMapWorldBounds();
    const spanX = Math.max(1, xMax - xMin);
    const spanZ = Math.max(1, zMax - zMin);
    const tx = (x) => ((x - xMin) / spanX) * size;
    const tz = (z) => ((z - zMin) / spanZ) * size;

    ctx.fillStyle = '#07090e';
    ctx.fillRect(0, 0, size, size);

    // Subtle topographic 200m grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = Math.ceil(xMin / 200) * 200; x <= xMax; x += 200) {
      const gx = tx(x);
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, size);
    }
    for (let z = Math.ceil(zMin / 200) * 200; z <= zMax; z += 200) {
      const gy = tz(z);
      ctx.moveTo(0, gy);
      ctx.lineTo(size, gy);
    }
    ctx.stroke();

    // 41 OSM campus greens / quads
    ctx.fillStyle = 'rgba(34, 92, 52, 0.36)';
    ctx.strokeStyle = 'rgba(72, 152, 96, 0.48)';
    ctx.lineWidth = 1.2;
    for (const gr of (this.data.greens || [])) {
      if (!Array.isArray(gr?.p) || gr.p.length < 3) continue;
      ctx.beginPath();
      for (let i = 0; i < gr.p.length; i++) {
        const px = tx(gr.p[i][0]);
        const py = tz(gr.p[i][1]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 20 OSM waters (Beebe Lake polygons + Fall Creek / Cascadilla Creek polylines)
    for (const wt of (this.data.waters || [])) {
      if (!Array.isArray(wt?.p) || wt.p.length < 2) continue;
      ctx.beginPath();
      for (let i = 0; i < wt.p.length; i++) {
        const px = tx(wt.p[i][0]);
        const py = tz(wt.p[i][1]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      if (wt.poly && wt.p.length >= 3) {
        ctx.closePath();
        ctx.fillStyle = 'rgba(26, 86, 134, 0.72)';
        ctx.strokeStyle = '#3b9ad9';
        ctx.lineWidth = 1.6;
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(46, 128, 184, 0.78)';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    }

    // 1539 OSM roads & footpaths
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    for (const rd of (this.data.roads || [])) {
      if (!rd || rd.k === 'road' || !Array.isArray(rd.p) || rd.p.length < 2) continue;
      for (let i = 0; i < rd.p.length; i++) {
        const px = tx(rd.p[i][0]);
        const py = tz(rd.p[i][1]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (const rd of (this.data.roads || [])) {
      if (!rd || rd.k !== 'road' || !Array.isArray(rd.p) || rd.p.length < 2) continue;
      for (let i = 0; i < rd.p.length; i++) {
        const px = tx(rd.p[i][0]);
        const py = tz(rd.p[i][1]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    }
    ctx.stroke();

    // 710 OSM building footprints (landmarks accented in Cornell Red #E5252B)
    for (const b of (this.data.buildings || [])) {
      if (!Array.isArray(b?.p) || b.p.length < 3) continue;
      const isLandmark = b.s === 'landmark';
      ctx.beginPath();
      for (let i = 0; i < b.p.length; i++) {
        const px = tx(b.p[i][0]);
        const py = tz(b.p[i][1]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = isLandmark ? 'rgba(229, 37, 43, 0.68)' : 'rgba(216, 222, 234, 0.34)';
      ctx.strokeStyle = isLandmark ? '#E5252B' : 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = isLandmark ? 1.8 : 0.9;
      ctx.fill();
      ctx.stroke();
    }

    this._mapCacheCanvas = c;
    return c;
  }

  _syncMapLegend() {
    document.querySelectorAll('#campus-map-legend [data-legend-layer]').forEach((el) => {
      const on = Boolean(this._mapLayers?.[el.dataset.legendLayer]);
      el.classList.toggle('is-off', !on);
      el.setAttribute('aria-pressed', String(on));
    });
  }

  openCampusMap(trigger = null) {
    if (this.photoMode || !this._el.mapModal) return;
    if (this.tourActive) this.stopTour();
    this._captureModalReturnFocus(this._el.mapModal, trigger);
    this._closeAllModals('map');
    this._clearHeldMovementKeys();
    this._syncTeleportBadges();
    this._updateRegionsPill();
    this._syncMapPassportCard();
    this._syncMapLegend();
    this._setMapRegion(this._mapRegion, { pan: false });
    this._buildCampusMapCache();
    this._mapOpen = true;
    this._el.mapModal.style.display = 'flex';
    this._drawCampusMap(null);
    this._focusModalClose(this._el.mapModal);
  }

  closeCampusMap({ restoreFocus = true } = {}) {
    if (!this._mapOpen && this._el.mapModal?.style.display === 'none') return;
    this._mapOpen = false;
    this._mapDrag = null;
    this._mapHoverWorld = null;
    this._mapHoverLandmark = null;
    this._mapHoverPassport = null;
    this._mapHoverChallenge = null;
    this._mapHoverEgg = null;
    this._hideCampusMapTip();
    this._el.mapViewport?.classList.remove('dragging');
    this._blurInsideModal(this._el.mapModal);
    if (this._el.mapModal) this._el.mapModal.style.display = 'none';
    if (restoreFocus) this._restoreModalFocus();
  }

  _drawCampusMap(activeMissionWp) {
    const canvas = this._el.mapCanvas;
    const ctx = this._mapCtx;
    if (!canvas || !ctx) return;

    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(1, Math.round(rect.width));
    const cssH = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#07090e';
    ctx.fillRect(0, 0, cssW, cssH);

    const scale = (Math.min(cssW, cssH) / 1680) * this._mapZoom;
    const cx = cssW * 0.5;
    const cy = cssH * 0.5;
    const toScreenX = (wx) => cx + (wx - this._mapCenterX) * scale;
    const toScreenY = (wz) => cy + (wz - this._mapCenterZ) * scale;

    // Blit pre-rendered static OSM vector layers in a single GPU draw
    const cache = this._buildCampusMapCache();
    const { xMin, xMax, zMin, zMax } = this._getMapWorldBounds();
    const dx = toScreenX(xMin);
    const dy = toScreenY(zMin);
    const dw = (xMax - xMin) * scale;
    const dh = (zMax - zMin) * scale;
    ctx.drawImage(cache, dx, dy, dw, dh);

    const activeRegion = this._mapRegion || 'all';

    // Layer: Regions
    if (this._mapLayers.regions) {
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const z of CAMPUS_ZONES) {
        const sx = toScreenX(z.x);
        const sy = toScreenY(z.z);
        const sr = z.r * scale;
        if (sx + sr < -40 || sx - sr > cssW + 40 || sy + sr < -40 || sy - sr > cssH + 40) continue;
        const disc = this.discoveredZones.has(z.id);
        const inRegion = activeRegion === 'all' || regionForZoneId(z.id, z.x, z.z) === activeRegion;
        ctx.save();
        ctx.globalAlpha = inRegion ? 1 : 0.22;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fillStyle = disc ? 'rgba(179, 27, 27, 0.11)' : 'rgba(255, 255, 255, 0.03)';
        ctx.fill();
        ctx.strokeStyle = disc ? 'rgba(229, 37, 43, 0.55)' : 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = disc ? 1.2 : 0.9;
        ctx.stroke();

        const label = disc ? `✓ ${z.name}` : z.name;
        ctx.fillStyle = 'rgba(7, 9, 14, 0.78)';
        const tw = ctx.measureText(label).width + 8;
        ctx.fillRect(sx - tw * 0.5, sy - 7, tw, 14);
        ctx.fillStyle = disc ? '#ffffff' : 'rgba(255, 255, 255, 0.7)';
        ctx.fillText(label, sx, sy);
        ctx.restore();
      }
    }

    // Layer: Lore Easter Eggs
    if (this._mapLayers.lore) {
      const foundSet = this.foundEggsRef || new Set();
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.005);
      for (const egg of CORNELL_EASTER_EGGS) {
        const sx = toScreenX(egg.x);
        const sy = toScreenY(egg.z);
        if (sx < -10 || sx > cssW + 10 || sy < -10 || sy > cssH + 10) continue;
        const found = foundSet.has(egg.id);
        const hovered = this._mapHoverEgg === egg;
        const inRegion = activeRegion === 'all' || regionForZoneId(zoneAt(egg.x, egg.z)?.id, egg.x, egg.z) === activeRegion;
        ctx.save();
        ctx.globalAlpha = (hovered || inRegion) ? 1 : 0.22;
        if (hovered) {
          ctx.beginPath();
          ctx.arc(sx, sy, 7.5, 0, Math.PI * 2);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(sx, sy, 9.2, 0, Math.PI * 2);
          ctx.strokeStyle = '#E5252B';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(sx, sy, hovered ? 4.8 : (found ? 3 : 3.5 + pulse * 1.2), 0, Math.PI * 2);
        ctx.fillStyle = found ? 'rgba(110, 231, 183, 0.65)' : '#fbbf24';
        ctx.fill();
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Layer: Challenges start pads (colored by Gold/Silver/Bronze/Open medal)
    if (this._mapLayers.challenges) {
      const stats = window.__CORNELL__?.minigames?.getChallengeStats?.();
      const medalById = new Map((stats?.challenges || []).map((c) => [c.id, c.medal]));
      const medalColors = { gold: '#f5c542', silver: '#cbd5e1', bronze: '#cd7f32' };
      for (const ch of CORNELL_CHALLENGES) {
        const cp0 = ch.checkpoints?.[0];
        if (!cp0) continue;
        const sx = toScreenX(cp0.x);
        const sy = toScreenY(cp0.z);
        if (sx < -16 || sx > cssW + 16 || sy < -16 || sy > cssH + 16) continue;
        const col = medalColors[medalById.get(ch.id)] || '#38bdf8';
        const hovered = this._mapHoverChallenge === ch;
        const inRegion = activeRegion === 'all' || regionForZoneId(zoneAt(cp0.x, cp0.z)?.id, cp0.x, cp0.z) === activeRegion;
        ctx.save();
        ctx.globalAlpha = (hovered || inRegion) ? 1 : 0.22;
        if (hovered) {
          ctx.beginPath();
          ctx.arc(sx, sy, 9.2, 0, Math.PI * 2);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(sx, sy, 11.2, 0, Math.PI * 2);
          ctx.strokeStyle = '#E5252B';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
        ctx.fillStyle = col;
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sx, sy, hovered ? 6.8 : 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#09090b';
        ctx.font = '800 8px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', sx, sy + 0.5);
        ctx.restore();
      }
    }

    // Layer: Major Landmark pins
    if (this._mapLayers.landmarks && this._mapLandmarks?.length) {
      ctx.font = '600 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (const lm of this._mapLandmarks) {
        const sx = toScreenX(lm.cx);
        const sy = toScreenY(lm.cz);
        if (sx < -16 || sx > cssW + 16 || sy < -16 || sy > cssH + 16) continue;
        const hovered = this._mapHoverLandmark === lm;
        const inRegion = activeRegion === 'all' || lm.regionGroup === activeRegion;
        const r = hovered ? 6 : 4.2;
        ctx.save();
        ctx.globalAlpha = (hovered || inRegion) ? 1 : 0.22;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = hovered ? '#ffffff' : '#E5252B';
        ctx.strokeStyle = hovered ? '#E5252B' : '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.strokeRect(-r, -r, r * 2, r * 2);
        ctx.restore();
        if (hovered || this._mapZoom >= 1.55) {
          ctx.fillStyle = 'rgba(7, 9, 14, 0.82)';
          const tw = ctx.measureText(lm.name).width + 8;
          ctx.fillRect(sx + 8, sy - 7, tw, 14);
          ctx.fillStyle = hovered ? '#ffffff' : 'rgba(255, 255, 255, 0.88)';
          ctx.fillText(lm.name, sx + 12, sy);
        }
        ctx.restore();
      }
    }

    // Layer: Cornell Campus Passport Stamps (12 iconic landmarks)
    if (this._mapLayers.passport) {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.0055);
      for (const s of PASSPORT_STAMPS) {
        const sx = toScreenX(s.x);
        const sy = toScreenY(s.z);
        if (sx < -24 || sx > cssW + 24 || sy < -24 || sy > cssH + 24) continue;
        const stamped = Boolean(this.passportStamps?.[s.id]);
        const hovered = this._mapHoverPassport === s;
        const inRegion = activeRegion === 'all' || regionForZoneId(zoneAt(s.x, s.z)?.id, s.x, s.z) === activeRegion;
        ctx.save();
        ctx.globalAlpha = (hovered || inRegion) ? 1 : 0.22;

        if (stamped) {
          const r = hovered ? 8.5 : 6.8;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fillStyle = '#B31B1B';
          ctx.fill();
          ctx.strokeStyle = hovered ? '#ffffff' : '#E5252B';
          ctx.lineWidth = hovered ? 2 : 1.5;
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✓', sx, sy + 0.5);
        } else {
          const ringR = (hovered ? 10 : 7.5) + pulse * 2.2;
          ctx.beginPath();
          ctx.setLineDash([3, 2.5]);
          ctx.arc(sx, sy, ringR, 0, Math.PI * 2);
          ctx.strokeStyle = hovered ? '#fde68a' : '#fbbf24';
          ctx.lineWidth = hovered ? 2 : 1.6;
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.beginPath();
          ctx.arc(sx, sy, hovered ? 4.2 : 3.2, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.strokeStyle = '#09090b';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        if (hovered || this._mapZoom >= 1.35) {
          const pill = stamped ? `✓ ${s.code} · ${s.name}` : `${s.code} · ${s.name}`;
          ctx.font = '700 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          const tw = ctx.measureText(pill).width + 10;
          ctx.fillStyle = stamped ? 'rgba(120, 18, 22, 0.9)' : 'rgba(9, 9, 13, 0.88)';
          ctx.fillRect(sx + 10, sy - 7.5, tw, 15);
          ctx.strokeStyle = stamped ? 'rgba(229, 37, 43, 0.7)' : 'rgba(251, 191, 36, 0.65)';
          ctx.lineWidth = 1;
          ctx.strokeRect(sx + 10, sy - 7.5, tw, 15);
          ctx.fillStyle = stamped ? '#ffffff' : '#fde68a';
          ctx.fillText(pill, sx + 15, sy);
        }
        ctx.restore();
      }
    }

    // Active mission objective marker
    if (activeMissionWp) {
      const mx = toScreenX(activeMissionWp.pos.x);
      const my = toScreenY(activeMissionWp.pos.z);
      ctx.beginPath();
      ctx.arc(mx, my, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#ff9900';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Live pulsing player marker + heading cone
    const px = toScreenX(this.player.pos.x);
    const py = toScreenY(this.player.pos.z);
    const tPulse = (performance.now() % 1400) / 1400;
    const headingAngle = (this._camDir.x || this._camDir.z)
      ? Math.atan2(this._camDir.z, this._camDir.x)
      : (-this.player.camYaw - Math.PI * 0.5);

    // Heading cone
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(headingAngle);
    const coneGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 34);
    coneGrad.addColorStop(0, 'rgba(229, 37, 43, 0.55)');
    coneGrad.addColorStop(1, 'rgba(229, 37, 43, 0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 34, -0.45, 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Expanding pulse ring
    ctx.beginPath();
    ctx.arc(px, py, 6 + tPulse * 18, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(229, 37, 43, ${(1 - tPulse).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Crisp white/Cornell Red player dot
    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#E5252B';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Hover crosshair
    if (this._mapHoverWorld) {
      const hx = toScreenX(this._mapHoverWorld.x);
      const hy = toScreenY(this._mapHoverWorld.z);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx - 8, hy);
      ctx.lineTo(hx + 8, hy);
      ctx.moveTo(hx, hy - 8);
      ctx.lineTo(hx, hy + 8);
      ctx.stroke();
    }

    ctx.restore();
  }

  _syncRecordsPill() {
    if (!this._el.recordsPill) return;
    const stats = window.__CORNELL__?.minigames?.getChallengeStats?.();
    const completed = stats ? stats.completedCount : 0;
    const total = stats ? stats.totalChallenges : CORNELL_CHALLENGES.length;
    this._setText('recordsPill', `MEDALS ${completed}/${total}`);
    this._el.recordsPill.setAttribute('data-tooltip', `Records & Badges · ${completed}/${total} Medals (J)`);
    this._el.recordsPill.setAttribute('aria-label', `Challenge medals ${completed} of ${total} — open Records (J)`);
  }

  openRecordsModal(trigger = null) {
    if (this.photoMode || !this._el.recordsModal) return;
    this._captureModalReturnFocus(this._el.recordsModal, trigger);
    this._closeAllModals('records');
    this._clearHeldMovementKeys();
    this._recordsOpen = true;
    this._renderRecordsModal();
    this._el.recordsModal.style.display = 'flex';
    this._focusModalClose(this._el.recordsModal);
  }

  closeRecordsModal({ restoreFocus = true } = {}) {
    if (!this._recordsOpen && this._el.recordsModal?.style.display === 'none') return;
    this._recordsOpen = false;
    clearTimeout(this._resetConfirmTimer);
    if (this._el.resetProgressBtn) {
      this._el.resetProgressBtn.classList.remove('confirming');
      this._el.resetProgressBtn.textContent = 'RESET PROGRESS';
    }
    this._blurInsideModal(this._el.recordsModal);
    if (this._el.recordsModal) this._el.recordsModal.style.display = 'none';
    if (restoreFocus) this._restoreModalFocus();
  }

  _renderRecordsModal() {
    const minigames = window.__CORNELL__?.minigames;
    const stats = minigames?.getChallengeStats?.() || {
      completedCount: 0,
      totalChallenges: CORNELL_CHALLENGES.length,
      goldCount: 0,
      badges: [],
      heistBestSec: null,
      louiesBestSec: null,
      foundEggsCount: this.foundEggsRef?.size || 0,
      totalEggs: CORNELL_EASTER_EGGS.length,
      challenges: CORNELL_CHALLENGES.map((ch) => ({
        id: ch.id, title: ch.title, parSec: ch.parSec, bestSec: null, completed: false, medal: null,
      })),
    };
    this._syncRecordsPill();

    // 1. Summary KPI Strip
    if (this._el.recordsKpis) {
      const kpis = [
        ['CHALLENGES', `${stats.completedCount}/${stats.totalChallenges}`],
        ['GOLD MEDALS', `${stats.goldCount}`],
        ['BADGES', `${stats.badges.length}/${ACHIEVEMENT_BADGES.length}`],
        ['LORE EGGS', `${stats.foundEggsCount}/${stats.totalEggs}`],
        ['REGIONS', `${this.discoveredZones.size}/${CAMPUS_ZONES.length}`],
      ];
      this._el.recordsKpis.textContent = '';
      for (const [lbl, val] of kpis) {
        const card = document.createElement('div');
        card.className = 'kpi-card';
        card.innerHTML = `<div class="kpi-lbl">${lbl}</div><div class="kpi-val">${val}</div>`;
        this._el.recordsKpis.appendChild(card);
      }
    }

    // 2. 6 Achievement Badges Grid
    if (this._el.recordsBadges) {
      const unlockedSet = new Set(stats.badges || []);
      this._el.recordsBadges.textContent = '';
      for (const badge of ACHIEVEMENT_BADGES) {
        const unlocked = unlockedSet.has(badge.id);
        const card = document.createElement('div');
        card.className = `badge-card${unlocked ? ' unlocked' : ''}`;
        card.innerHTML = `
          <div class="badge-title"><span>${badge.title}</span><span>${unlocked ? '✓' : '○'}</span></div>
          <div class="badge-desc">${unlocked ? 'UNLOCKED' : badge.hint}</div>
        `;
        this._el.recordsBadges.appendChild(card);
      }
    }

    // 3. Signature Runs (1997 Pumpkin Heist & Louie's Lunch Midnight Run)
    if (this._el.recordsSignature) {
      this._el.recordsSignature.textContent = '';
      const sigs = [
        {
          title: '1997 McGraw Tower Pumpkin Heist',
          pb: stats.heistBestSec !== null ? `PB ${stats.heistBestSec.toFixed(1)}s` : 'Not yet completed',
          onStart: () => {
            this.closeRecordsModal();
            if (this.tourActive) this.stopTour();
            if (this.onStartPumpkin) this.onStartPumpkin();
          },
        },
        {
          title: "Louie's Lunch Midnight Run",
          pb: stats.louiesBestSec !== null ? `PB ${stats.louiesBestSec.toFixed(1)}s` : 'Not yet completed',
          onStart: () => {
            this.closeRecordsModal();
            if (this.tourActive) this.stopTour();
            if (this.onStartLouies) this.onStartLouies();
          },
        },
      ];
      for (const sig of sigs) {
        const card = document.createElement('div');
        card.className = 'sig-card';
        const left = document.createElement('div');
        left.innerHTML = `<div class="sig-title">${sig.title}</div><div class="sig-meta">${sig.pb}</div>`;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chal-start-btn';
        btn.textContent = 'START';
        btn.addEventListener('click', sig.onStart);
        card.appendChild(left);
        card.appendChild(btn);
        this._el.recordsSignature.appendChild(card);
      }
    }

    // 4. All 8 CORNELL_CHALLENGES rows
    if (this._el.recordsChallenges) {
      this._el.recordsChallenges.textContent = '';
      for (const item of stats.challenges) {
        const cfg = CORNELL_CHALLENGES.find((c) => c.id === item.id);
        const row = document.createElement('div');
        row.className = 'chal-row';
        const medal = item.medal || 'open';
        const medalLabel = item.medal ? item.medal.toUpperCase() : 'OPEN';
        const bestText = item.bestSec !== null ? `${item.bestSec.toFixed(1)}s` : '--';

        const titleEl = document.createElement('div');
        titleEl.className = 'chal-title';
        titleEl.textContent = item.title;

        const parEl = document.createElement('div');
        parEl.className = 'chal-par';
        parEl.textContent = `Par ${item.parSec}s`;

        const bestEl = document.createElement('div');
        bestEl.className = 'chal-best';
        bestEl.innerHTML = `Best: <strong>${bestText}</strong>`;

        const pillEl = document.createElement('span');
        pillEl.className = `medal-pill medal-${medal}`;
        pillEl.textContent = medalLabel;

        const startBtn = document.createElement('button');
        startBtn.type = 'button';
        startBtn.className = 'chal-start-btn';
        startBtn.textContent = 'START';
        startBtn.addEventListener('click', () => {
          this.closeRecordsModal();
          this._stopFlyoverIfActive();
          if (this.tourActive) this.stopTour();
          const cp0 = cfg?.checkpoints?.[0];
          if (cp0) {
            this.player.teleport(cp0.x, cp0.z, 0);
            this._miniPulseAt = performance.now();
          }
          window.__CORNELL__?.minigames?.startChallenge?.(item.id);
        });

        row.appendChild(titleEl);
        row.appendChild(parEl);
        row.appendChild(bestEl);
        row.appendChild(pillEl);
        row.appendChild(startBtn);
        this._el.recordsChallenges.appendChild(row);
      }
    }
  }

  _loadPassportStamps() {
    const validIds = new Set(PASSPORT_STAMPS.map((s) => s.id));
    const map = {};
    try {
      const parsed = JSON.parse(readStorage(PASSPORT_KEY) || '{}');
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        for (const [id, date] of Object.entries(parsed)) {
          if (validIds.has(id) && typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
            map[id] = date;
          }
        }
      }
    } catch {
      // Ignore corrupt storage
    }
    return map;
  }

  _savePassportStamps() {
    writeStorage(PASSPORT_KEY, JSON.stringify(this.passportStamps));
  }

  _resetPassportStamps() {
    this.passportStamps = {};
    try {
      window.localStorage.removeItem(PASSPORT_KEY);
    } catch {
      writeStorage(PASSPORT_KEY, '{}');
    }
    this._updatePassportPill();
    this._syncMapPassportCard();
    if (this._passportOpen) this._renderPassportModal();
  }

  _getPassportCount() {
    return Object.keys(this.passportStamps || {}).length;
  }

  _updatePassportPill() {
    if (!this._el?.passportPill) return;
    const count = this._getPassportCount();
    const total = PASSPORT_STAMPS.length;
    this._setText('passportPill', `PASSPORT ${count}/${total}`);
    this._el.passportPill.setAttribute('data-tooltip', `Campus Passport · ${count}/${total} Stamps (K)`);
    this._el.passportPill.setAttribute('aria-label', `Campus Passport ${count} of ${total} stamps — open Stamp Book (K)`);
  }

  _checkPassportProximity(pos) {
    const silent = !this._passportInitialized;
    this._passportInitialized = true;
    for (let i = 0; i < PASSPORT_STAMPS.length; i++) {
      const s = PASSPORT_STAMPS[i];
      if (this.passportStamps[s.id]) continue;
      if (Math.hypot(pos.x - s.x, pos.z - s.z) < s.r) {
        this._stampLandmark(s, silent);
      }
    }
  }

  _stampLandmark(stamp, silent = false) {
    if (this.passportStamps[stamp.id]) return;
    const now = new Date();
    const pad2 = (n) => String(n).padStart(2, '0');
    this.passportStamps[stamp.id] = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
    this._savePassportStamps();
    this._updatePassportPill();
    this._syncMapPassportCard();
    if (this._passportOpen) this._renderPassportModal();
    if (silent) return;

    this.audio?.playPickup?.();
    const count = this._getPassportCount();
    if (count >= PASSPORT_STAMPS.length) {
      this.audio?.playChimes?.([523.25, 659.25, 783.99, 1046.5]);
      this.addChat('PASSPORT', `All ${PASSPORT_STAMPS.length}/${PASSPORT_STAMPS.length} Cornell Campus Passport landmarks stamped! Open Passport (K) to export your keepsake.`, true);
    }
    this._showPassportToast(stamp);
  }

  _clearPassportToast() {
    clearTimeout(this._passportToastTimer);
    this._passportToastTimer = null;
    this._el?.passportToast?.classList.remove('show', 'milestone', 'complete');
  }

  _showPassportToast(stamp) {
    if (this.photoMode || document.body.classList.contains('settings-open') || !this._el?.passportToast) return;
    const count = this._getPassportCount();
    const total = PASSPORT_STAMPS.length;
    const isComplete = count >= total;
    const isMilestone = !isComplete && (count === 4 || count === 8);
    const { passportToast, passportToastFill } = this._el;
    this._setText('passportToastCode', stamp.code);
    this._setText(
      'passportToastKicker',
      isComplete
        ? `PASSPORT COMPLETE · ${count}/${total}`
        : (isMilestone ? `MILESTONE · ${count}/${total} STAMPS` : 'PASSPORT STAMPED')
    );
    this._setText('passportToastTitle', stamp.name);
    this._setText(
      'passportToastSub',
      isComplete
        ? `ALL ${total} LANDMARKS STAMPED · KEEPSAKE READY`
        : `${count}/${total} CAMPUS STAMPS · ${stamp.precinct.toUpperCase()}`
    );
    if (passportToastFill) {
      passportToastFill.style.transition = 'none';
      passportToastFill.style.transform = `scaleX(${Math.max(0, (count - 1) / total)})`;
      void passportToastFill.offsetWidth;
      passportToastFill.style.transition = '';
      passportToastFill.style.transform = `scaleX(${count / total})`;
    }
    passportToast.classList.remove('show', 'milestone', 'complete');
    passportToast.classList.toggle('milestone', isMilestone);
    passportToast.classList.toggle('complete', isComplete);
    void passportToast.offsetWidth;
    passportToast.classList.add('show');
    clearTimeout(this._passportToastTimer);
    const durationMs = isComplete ? 5400 : (isMilestone ? 4600 : 4000);
    this._passportToastTimer = setTimeout(() => {
      passportToast.classList.remove('show');
      this._passportToastTimer = null;
    }, durationMs);
  }

  openPassportModal(trigger = null) {
    if (this.photoMode || !this._el?.passportModal) return;
    this._captureModalReturnFocus(this._el.passportModal, trigger);
    this._closeAllModals('passport');
    this._clearHeldMovementKeys();
    this._passportOpen = true;
    this._renderPassportModal();
    this._el.passportModal.style.display = 'flex';
    this._focusModalClose(this._el.passportModal);
  }

  closePassportModal({ restoreFocus = true } = {}) {
    if (!this._passportOpen && this._el?.passportModal?.style.display === 'none') return;
    this._passportOpen = false;
    this._blurInsideModal(this._el?.passportModal);
    if (this._el?.passportModal) this._el.passportModal.style.display = 'none';
    if (restoreFocus) this._restoreModalFocus();
  }

  _renderPassportModal() {
    const count = this._getPassportCount();
    const total = PASSPORT_STAMPS.length;
    this._updatePassportPill();
    if (this._el.passportProgressLabel) {
      this._setText('passportProgressLabel', `${count} / ${total} LANDMARKS STAMPED`);
    }
    if (this._el.passportProgressFill) {
      this._el.passportProgressFill.style.width = `${((count / total) * 100).toFixed(1)}%`;
    }
    const grid = this._el.passportGrid;
    if (!grid) return;
    const pos = this.player?.pos || { x: 0, z: 0 };
    grid.textContent = '';

    for (const s of PASSPORT_STAMPS) {
      const date = this.passportStamps[s.id] || null;
      const dist = Math.round(Math.hypot(pos.x - s.x, pos.z - s.z));
      const card = document.createElement('div');
      card.className = `passport-card${date ? ' stamped' : ''}`;

      const top = document.createElement('div');
      top.className = 'passport-card-top';
      const codeEl = document.createElement('span');
      codeEl.className = 'passport-code';
      codeEl.textContent = s.code;
      const distEl = document.createElement('span');
      distEl.className = 'passport-dist';
      distEl.textContent = `${dist} m`;
      top.appendChild(codeEl);
      top.appendChild(distEl);

      const nameEl = document.createElement('div');
      nameEl.className = 'passport-name';
      nameEl.textContent = s.name;

      const metaEl = document.createElement('div');
      metaEl.className = 'passport-meta';
      metaEl.textContent = `${s.precinct} · Est. ${s.year}`;

      const bot = document.createElement('div');
      bot.className = 'passport-card-bot';

      if (date) {
        const left = document.createElement('div');
        const dateEl = document.createElement('div');
        dateEl.className = 'passport-date';
        dateEl.textContent = date;
        const tpBtn = document.createElement('button');
        tpBtn.type = 'button';
        tpBtn.className = 'passport-tp-btn';
        tpBtn.style.marginTop = '5px';
        tpBtn.textContent = 'TELEPORT';
        tpBtn.addEventListener('click', () => {
          this._stopFlyoverIfActive();
          if (this.tourActive) this.stopTour();
          this.player.teleport(s.tx, s.tz, s.yaw);
          this._miniPulseAt = performance.now();
          this.closePassportModal();
        });
        left.appendChild(dateEl);
        left.appendChild(tpBtn);

        const seal = document.createElement('div');
        seal.className = 'passport-seal';
        seal.innerHTML = `<span class="passport-seal-code">${s.code}</span><span class="passport-seal-tag">VERIFIED</span>`;
        bot.appendChild(left);
        bot.appendChild(seal);
      } else {
        const statusEl = document.createElement('span');
        statusEl.className = 'passport-meta';
        statusEl.textContent = 'UNSTAMPED';
        const tpBtn = document.createElement('button');
        tpBtn.type = 'button';
        tpBtn.className = 'passport-tp-btn';
        tpBtn.textContent = 'TELEPORT';
        tpBtn.addEventListener('click', () => {
          this._stopFlyoverIfActive();
          if (this.tourActive) this.stopTour();
          this.player.teleport(s.tx, s.tz, s.yaw);
          this._miniPulseAt = performance.now();
          this.closePassportModal();
        });
        bot.appendChild(statusEl);
        bot.appendChild(tpBtn);
      }

      card.appendChild(top);
      card.appendChild(nameEl);
      card.appendChild(metaEl);
      card.appendChild(bot);
      grid.appendChild(card);
    }
  }

  exportPassportCard() {
    const W = 1200;
    const H = 760;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    const count = this._getPassportCount();
    const total = PASSPORT_STAMPS.length;

    // Dark archival Cornell background
    ctx.fillStyle = '#09090B';
    ctx.fillRect(0, 0, W, H);
    const bgGlow = ctx.createRadialGradient(W * 0.5, 90, 40, W * 0.5, 160, 680);
    bgGlow.addColorStop(0, 'rgba(179, 27, 27, 0.22)');
    bgGlow.addColorStop(1, 'rgba(9, 9, 11, 0)');
    ctx.fillStyle = bgGlow;
    ctx.fillRect(0, 0, W, H);

    // Outer archival border & Carnelian header accent
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, W - 40, H - 40);
    ctx.fillStyle = '#E5252B';
    ctx.fillRect(20, 20, W - 40, 4);

    // Header
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#E5252B';
    ctx.font = '700 13px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('CORNELL UNIVERSITY · ITHACA, NEW YORK', 48, 62);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 30px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText('CAMPUS PASSPORT STAMP BOOK', 48, 98);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 26px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`${count} / ${total}`, W - 48, 86);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.font = '600 11px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText('LANDMARKS VERIFIED', W - 48, 106);

    // Progress bar
    const barX = 48;
    const barY = 122;
    const barW = W - 96;
    const barH = 8;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(barX, barY, barW, barH);
    const progGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    progGrad.addColorStop(0, '#B31B1B');
    progGrad.addColorStop(1, '#E5252B');
    ctx.fillStyle = progGrad;
    ctx.fillRect(barX, barY, Math.round(barW * (count / total)), barH);

    // 4x3 grid of 12 stamp cards
    const cols = 4;
    const rows = 3;
    const gapX = 18;
    const gapY = 18;
    const gridX = 48;
    const gridY = 152;
    const cardW = Math.floor((W - 96 - gapX * (cols - 1)) / cols);
    const cardH = Math.floor((H - 224 - gapY * (rows - 1)) / rows);

    for (let i = 0; i < PASSPORT_STAMPS.length; i++) {
      const s = PASSPORT_STAMPS[i];
      const date = this.passportStamps[s.id] || null;
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = gridX + col * (cardW + gapX);
      const y = gridY + row * (cardH + gapY);

      if (date) {
        const cg = ctx.createLinearGradient(x, y, x + cardW, y + cardH);
        cg.addColorStop(0, 'rgba(179, 27, 27, 0.20)');
        cg.addColorStop(1, 'rgba(16, 16, 20, 0.94)');
        ctx.fillStyle = cg;
        ctx.fillRect(x, y, cardW, cardH);
        ctx.strokeStyle = 'rgba(229, 37, 43, 0.56)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([]);
        ctx.strokeRect(x, y, cardW, cardH);
        ctx.fillStyle = '#E5252B';
        ctx.fillRect(x, y, cardW, 3);
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.fillRect(x, y, cardW, cardH);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 1.25;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(x, y, cardW, cardH);
        ctx.setLineDash([]);
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = date ? '#E5252B' : 'rgba(255, 255, 255, 0.45)';
      ctx.font = '700 11px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(s.code, x + 14, y + 26);

      ctx.fillStyle = date ? '#FFFFFF' : 'rgba(255, 255, 255, 0.56)';
      ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(s.name, x + 14, y + 52, cardW - 28);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
      ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(`${s.precinct} · ${s.year}`, x + 14, y + 73, cardW - 28);

      if (date) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
        ctx.font = '600 11px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(`STAMPED ${date}`, x + 14, y + cardH - 18);

        // Rotated Cornell Red circular stamp seal
        ctx.save();
        ctx.translate(x + cardW - 44, y + cardH - 42);
        ctx.rotate(-0.19);
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(179, 27, 27, 0.24)';
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = '#E5252B';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 2]);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 10px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(s.code, 0, -4);
        ctx.fillStyle = '#E5252B';
        ctx.font = '700 7.5px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText('VERIFIED', 0, 8);
        ctx.restore();
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
        ctx.font = '600 11px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText('UNSTAMPED SLOT', x + 14, y + cardH - 18);
      }
    }

    // Footer
    const now = new Date();
    const pad2 = (n) => String(n).padStart(2, '0');
    const today = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
    ctx.font = '500 12px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText('42.4480° N · 76.4846° W · FAR ABOVE CAYUGA\'S WATERS', 48, H - 36);
    ctx.textAlign = 'right';
    ctx.fillText(`ISSUED ${today} · CORNELL SIMULATOR`, W - 48, H - 36);

    const filename = `cornell-campus-passport-${count}of${total}.png`;
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}
