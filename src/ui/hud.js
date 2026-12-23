import * as THREE from 'three';
import {
  CAMPUS_ZONES,
  TELEPORT_SPOTS,
  CORNELL_EASTER_EGGS,
  CAMPUS_CHAT_POOL,
} from '../data/campusLore.js';
import { MODE_CONFIG } from '../entities/player.js';

const DISCOVERED_KEY = 'cornell3d_discovered_zones_v1';
const TELEMETRY_KEY = 'cornell3d_telemetry_v1';
const QUALITY_KEY = 'cornell3d_quality_v1';
const VALID_QUALITIES = new Set(['high', 'med', 'eco']);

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
// DEM heights are stored relative to the Arts Quad; this restores metres above sea level
const TERRAIN_DATUM_MSL = 244;
const RAD2DEG = 180 / Math.PI;
// The strip shows 150 deg; the tape covers -90..450 deg so every heading has ticks on both sides
const COMPASS_SPAN = 150;
const COMPASS_TAPE_START = -90;
const COMPASS_TAPE_DEG = 540;
const COMPASS_PIP_LIMIT = 71;
const MINIMAP_SCALE = 0.24;
const TOUR_AUTO_SECONDS = 10;
const DEFAULT_ZONE = { id: 'cornell', name: 'Cornell University', sub: 'Ithaca, New York · East Hill' };

const GUIDED_TOUR_STOPS = [
  {
    title: 'McGraw Tower',
    x: -55,
    z: 95,
    yaw: 0.35,
    pitch: 0.24,
    meta: 'Built 1891 · 173 ft · Central Campus',
    chimes: true,
    story: 'Home to the 21 Cornell Chimes played three times daily by student Chimesmasters from the 161-step belfry. Its spire was also the site of the legendary unsolved 1997 Halloween pumpkin prank.',
  },
  {
    title: 'Ho Plaza & Willard Straight Hall',
    x: -60,
    z: 122,
    yaw: 0.65,
    pitch: 0.26,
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
    z: -415,
    yaw: 0,
    pitch: 0.26,
    meta: 'Suspension Bridge · 138 ft Above Gorge',
    story: 'Glacial-carved Devonian shale gorge spanned by the swaying Suspension Bridge linking Central and North Campus. The dramatic cliffs and cascades below inspired the local motto "Ithaca is Gorges."',
  },
  {
    title: 'Gates Hall & Bowers CIS',
    x: 270,
    z: 375,
    yaw: -1.05,
    pitch: 0.26,
    meta: 'Morphosis 2014 · Leers Weinzapfel 2025',
    story: "Cornell's computing precinct pairing Gates Hall's canted steel mesh with the Ann S. Bowers CIS building. An elevated skybridge frames Bowers CIS Green at the heart of campus computing.",
  },
  {
    title: 'Schoellkopf Field',
    x: 505,
    z: 430,
    yaw: 0,
    pitch: 0.28,
    meta: 'Built 1915 · The Crescent',
    story: 'Hillside stadium whose signature Crescent grandstand has anchored Cornell athletics for over a century. It hosts Big Red Football, lacrosse, and Commencement each May.',
  },
  {
    title: 'Beebe Lake',
    x: 575,
    z: -395,
    yaw: -0.5,
    pitch: 0.24,
    meta: 'Sackett Footbridge 1929 · Botanic Trail',
    story: 'Serene glacial-fed reservoir along Fall Creek crossed by the stone Sackett Footbridge and ringed by a 1-mile woodland trail. Just beyond its eastern shore lie the Cornell Botanic Gardens.',
  },
  {
    title: 'Collegetown',
    x: -135,
    z: 635,
    yaw: Math.PI,
    pitch: 0.26,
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
    this._lastCamera = null;
    this._photoToastTimer = null;
    this._lastZoneChatAt = 0;

    // Graphics Quality & McGraw Tower Chimes state
    const storedQuality = readStorage(QUALITY_KEY);
    this._storedQuality = VALID_QUALITIES.has(storedQuality) ? storedQuality : null;
    this.qualityTier = this._storedQuality || 'med';
    this._qualitySynced = false;
    this.selectedChimeId = 'alma';

    // Guided Campus Tour & Interactive Minimap state
    this.tourActive = false;
    this.tourIdx = 0;
    this.tourAuto = false;
    this._tourAutoElapsed = 0;
    this._tourTargetPitch = null;
    this._tourDots = [];
    this._miniHover = null;
    this._miniPulseAt = 0;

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
    this._gpsX = NaN;
    this._gpsZ = NaN;
    this._initCompass();
    this._initTelemetry();
    this._updateRegionsPill();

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

    this._initMinimap();
    this._initTourDots();
    this._bindUI();
    this._updateEnvPill();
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
      telFps: byId('tel-fps'),
      telMs: byId('tel-ms'),
      telDraws: byId('tel-draws'),
      telTris: byId('tel-tris'),
      telAgl: byId('tel-agl'),
      telMsl: byId('tel-msl'),
      chimesStatus: byId('chimes-now-playing'),
      settingsBtn: byId('btn-settings'),
      settingsDrawer: byId('settings-drawer'),
      settingsWrap: byId('settings-wrap'),
      searchBtn: byId('btn-search'),
      searchMenuBtn: byId('btn-search-menu'),
      searchModal: byId('search-modal'),
      searchTitle: byId('search-modal-title'),
      searchCount: byId('search-count'),
      searchClose: byId('search-close'),
      searchInput: byId('building-search-input'),
      searchClear: byId('building-search-clear'),
      searchFilters: byId('search-filters'),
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
    const { settingsDrawer, settingsBtn } = this._el;
    settingsDrawer.style.display = open ? 'block' : 'none';
    settingsBtn.classList.toggle('open', open);
    settingsBtn.setAttribute('aria-expanded', String(open));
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
      this._setText('compassHeading', `${String(Math.round(heading) % 360).padStart(3, '0')}°`);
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
    this._setText('regionsPill', `REGIONS ${this.discoveredZones.size}/${CAMPUS_ZONES.length}`);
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
    this.setTelemetry(readStorage(TELEMETRY_KEY) === '1', false);

    // Cards grow dynamically with alert bars and wrapped text, so sibling panels track their bottom edges
    if (typeof ResizeObserver !== 'undefined') {
      const { missionCard, telBadge, locCard, campusChat } = this._el;
      if (missionCard && telBadge) {
        new ResizeObserver(() => {
          telBadge.style.setProperty('--mission-bottom', `${missionCard.offsetTop + missionCard.offsetHeight}px`);
        }).observe(missionCard);
      }
      if (locCard && campusChat) {
        new ResizeObserver(() => {
          campusChat.style.setProperty('--loc-bottom', `${locCard.offsetTop + locCard.offsetHeight}px`);
        }).observe(locCard);
      }
    }
  }

  setTelemetry(on, persist = true) {
    this.showTelemetry = on;
    this._perfMs = 0;
    this._telemetryAt = 0;
    this._el.telBadge.style.display = on ? '' : 'none';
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
    }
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

  playSelectedChimes(id = this.selectedChimeId, { announce = false } = {}) {
    const song = CHIMES_SONGS[id] || CHIMES_SONGS.alma;
    this._syncChimesUI(song.id);
    this.audio?.playChimes?.(song.notes);
    if (announce) {
      this.addChat('CHIMES', `McGraw Tower ringing: ${song.title}.`, true);
    }
  }

  _updateTelemetry(perf) {
    if (!this.showTelemetry) return;
    // Gaps over 2 s are a backgrounded tab, not a slow frame
    if (perf && perf.dt > 0 && perf.dt < 2) {
      const ms = perf.dt * 1000;
      this._perfMs = this._perfMs ? this._perfMs + (ms - this._perfMs) * (1 - Math.exp(-perf.dt * 3)) : ms;
    }
    const now = performance.now();
    if (now - this._telemetryAt < 250) return;
    this._telemetryAt = now;

    if (this._perfMs) {
      const fps = Math.round(1000 / this._perfMs);
      this._setText('telFps', String(fps));
      this._setText('telMs', `${this._perfMs.toFixed(1)} ms`);
      this._setStyle('telFps', 'color', fps >= 50 ? '#6ee7b7' : fps >= 30 ? '#fbbf24' : 'var(--red-bright)');
    }
    const render = perf?.renderer?.info.render;
    if (render) {
      this._setText('telDraws', String(render.calls));
      this._setText('telTris', formatCount(render.triangles));
    }
    const pos = this.player.pos;
    const ground = this.player.terrain.getHeight(pos.x, pos.z);
    this._setText('telAgl', `${Math.round(this.player.altitude)} m`);
    this._setText('telMsl', `${Math.round(TERRAIN_DATUM_MSL + ground)} m MSL`);
  }

  _bindUI() {
    // Weather buttons
    document.querySelectorAll('[data-weather]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = btn.dataset.weather;
        this.weather.setWeather(w);
        this.audio.setRainLevel(w === 'rain' ? 1 : 0);
        document.querySelectorAll('[data-weather]').forEach((b) => b.classList.toggle('active', b === btn));
        this._updateEnvPill();
        const msg = w === 'rain' ? 'Bradfield Weather Machine set to ITHACA RAIN'
          : w === 'winter' ? 'Bradfield Weather Machine set to ITHACA WINTER SNOW'
          : 'Clear skies over Cayuga Lake';
        this.addChat('WEATHER', msg, true);
      });
    });

    // Time buttons
    document.querySelectorAll('[data-time]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tm = btn.dataset.time;
        this.weather.setTimePreset(tm);
        document.querySelectorAll('[data-time]').forEach((b) => b.classList.toggle('active', b === btn));
        this._updateEnvPill();
      });
    });

    // Graphics Quality preset buttons
    this._syncQualityUI(this.qualityTier);
    document.querySelectorAll('[data-quality]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tier = btn.dataset.quality;
        this.setQualityPreset(tier, { persist: true, announce: true });
        btn.blur();
      });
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
      });
    });

    // Pumpkin heist button
    document.getElementById('btn-pumpkin')?.addEventListener('click', () => {
      if (this.tourActive) this.stopTour();
      if (this.onStartPumpkin) this.onStartPumpkin();
    });

    // Guided Campus Tour buttons
    document.getElementById('btn-tour')?.addEventListener('click', () => {
      if (this.tourActive) this.stopTour();
      else this.startTour(0);
    });
    document.getElementById('btn-tour-menu')?.addEventListener('click', () => {
      this.startTour(0);
    });
    document.getElementById('btn-tour-close')?.addEventListener('click', () => {
      this.stopTour();
    });
    document.getElementById('btn-tour-exit')?.addEventListener('click', () => {
      this.stopTour();
    });
    document.getElementById('btn-tour-prev')?.addEventListener('click', () => {
      this.prevTourStop();
    });
    document.getElementById('btn-tour-next')?.addEventListener('click', () => {
      this.nextTourStop();
    });
    document.getElementById('btn-tour-auto')?.addEventListener('click', () => {
      this.toggleTourAuto();
    });

    // Top-right Settings drawer toggle
    const { settingsBtn, settingsDrawer, settingsWrap } = this._el;
    settingsBtn.addEventListener('click', () => {
      this._setSettingsOpen(settingsDrawer.style.display === 'none');
    });
    document.addEventListener('pointerdown', (e) => {
      if (settingsDrawer.style.display !== 'none' && !settingsWrap.contains(e.target)) {
        this._setSettingsOpen(false);
      }
    });

    // Telemetry badge toggle
    this._el.telBtn.addEventListener('click', () => this.setTelemetry(!this.showTelemetry));

    // Sound toggle
    const soundBtn = document.getElementById('btn-sound');
    soundBtn?.addEventListener('click', () => {
      const on = this.audio.toggle();
      this._setButtonLabel(soundBtn, on ? 'Sound Effects: ON' : 'Sound Effects: OFF');
    });

    // Waypoints toggle
    const wpBtn = document.getElementById('btn-waypoints');
    wpBtn?.addEventListener('click', () => {
      this.showWaypoints = !this.showWaypoints;
      this._setButtonLabel(wpBtn, this.showWaypoints ? 'Waypoints: ON' : 'Waypoints: OFF');
      if (this.waypointsLayer) {
        this.waypointsLayer.style.display = this.showWaypoints ? '' : 'none';
      }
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
    document.getElementById('btn-photo')?.addEventListener('click', () => {
      this.togglePhotoMode();
    });
    document.getElementById('btn-photo-menu')?.addEventListener('click', () => {
      this.togglePhotoMode(true);
    });
    document.getElementById('btn-snap-photo')?.addEventListener('click', () => {
      this.capturePostcard();
    });
    const photoFrameBtn = document.getElementById('btn-photo-frame');
    photoFrameBtn?.addEventListener('click', () => {
      this.postcardFrame = !this.postcardFrame;
      photoFrameBtn.textContent = this.postcardFrame ? 'POSTCARD: ON' : 'POSTCARD: OFF';
    });
    document.getElementById('btn-exit-photo')?.addEventListener('click', () => {
      this.togglePhotoMode(false);
    });

    // Ring McGraw Chimes & Louie's Run buttons inside Settings
    document.getElementById('btn-ring-chimes')?.addEventListener('click', () => {
      this.playSelectedChimes(this.selectedChimeId, { announce: false });
    });
    document.getElementById('btn-louies-run')?.addEventListener('click', () => {
      this._setSettingsOpen(false);
      if (this.tourActive) this.stopTour();
      if (this.onStartLouies) this.onStartLouies();
    });

    // Fast-travel modal
    const tpModal = document.getElementById('teleport-modal');
    const tpGrid = document.getElementById('teleport-grid');
    const openTeleport = () => {
      if (this.tourActive) this.stopTour();
      this._syncTeleportBadges();
      tpModal.style.display = 'flex';
    };
    this._teleportSpots = [];
    TELEPORT_SPOTS.forEach((spot) => {
      const b = document.createElement('button');
      b.className = 'tp-btn';
      b.innerHTML = `<div class="tp-name">${spot.name}<span class="tp-check" title="Region discovered">✓</span></div><div class="tp-desc">${spot.desc}</div>`;
      b.addEventListener('click', () => {
        if (this.tourActive) this.stopTour();
        this.player.teleport(spot.x, spot.z, spot.yaw);
        tpModal.style.display = 'none';
      });
      tpGrid.appendChild(b);
      this._teleportSpots.push({ btn: b, zoneId: zoneAt(spot.x, spot.z)?.id });
    });
    document.getElementById('btn-teleport')?.addEventListener('click', openTeleport);
    this._el.regionsPill.addEventListener('click', () => {
      // Drop focus so Space (jump) doesn't re-open the map
      this._el.regionsPill.blur();
      openTeleport();
    });
    document.getElementById('teleport-close')?.addEventListener('click', () => {
      tpModal.style.display = 'none';
    });

    // Lore / Easter Eggs modal
    const eggsModal = document.getElementById('eggs-modal');
    document.getElementById('btn-eggs')?.addEventListener('click', () => {
      this._renderEggsModal();
      eggsModal.style.display = 'flex';
    });
    document.getElementById('eggs-close')?.addEventListener('click', () => {
      eggsModal.style.display = 'none';
    });

    // Help modal
    const helpModal = document.getElementById('help-modal');
    document.getElementById('btn-help')?.addEventListener('click', () => {
      helpModal.style.display = 'flex';
    });
    document.getElementById('help-close')?.addEventListener('click', () => {
      helpModal.style.display = 'none';
    });

    // Close modals on backdrop click
    [tpModal, eggsModal, helpModal].forEach((m) => {
      m?.addEventListener('click', (e) => { if (e.target === m) m.style.display = 'none'; });
    });

    // Interactive Campus Chat input
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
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

    // Global hotkeys
    window.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (this._searchOpen) this.closeSearchPalette();
        else this.openSearchPalette();
        return;
      }
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      // Leave browser shortcuts (Cmd/Ctrl+R, F, P, T, L, M...) alone
      if (e.metaKey || e.ctrlKey || e.altKey) return;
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
          this.prevTourStop();
        }
      } else if (e.code === 'BracketRight') {
        if (this.tourActive) {
          e.preventDefault();
          this.nextTourStop();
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
        if (tpModal.style.display === 'flex') tpModal.style.display = 'none';
        else openTeleport();
      } else if (e.code === 'KeyI' || e.code === 'Backquote') {
        if (!e.repeat) this.setTelemetry(!this.showTelemetry);
      } else if (e.key === '?') {
        if (!e.repeat) helpModal.style.display = helpModal.style.display === 'flex' ? 'none' : 'flex';
      } else if (e.code === 'KeyH') {
        if (this.player.mode === 'car' || this.player.mode === 'tcat' || this.player.mode === 'bike') {
          this.audio.playHorn();
        } else {
          this.playSelectedChimes(this.selectedChimeId, { announce: false });
        }
      } else if (e.code === 'Escape') {
        if (this._searchOpen) {
          this.closeSearchPalette();
        } else if (this.photoMode) {
          this.togglePhotoMode(false);
        } else if (this.tourActive) {
          this.stopTour();
        }
        this._setSettingsOpen(false);
        tpModal.style.display = 'none';
        eggsModal.style.display = 'none';
        helpModal.style.display = 'none';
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
    } = this._el;
    if (!searchModal || !searchInput) return;

    if (searchTitle) {
      searchTitle.textContent = `CORNELL BUILDING DIRECTORY · ${this.buildingIndex.length} BUILDINGS`;
    }

    searchBtn?.addEventListener('click', () => {
      if (this._searchOpen) this.closeSearchPalette();
      else this.openSearchPalette();
    });
    searchMenuBtn?.addEventListener('click', () => {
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

    const handlePaletteKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.closeSearchPalette();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        this._moveSearchSelection(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this._moveSearchSelection(-1);
      } else if (e.key === 'Enter') {
        if (document.activeElement?.id === 'search-detail-tp') return;
        e.preventDefault();
        const active = this._searchMatches[this._searchActiveIdx];
        if (active) this.teleportToBuilding(active);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const idx = SEARCH_CATEGORIES.indexOf(this._searchCategory);
        const dir = e.shiftKey ? -1 : 1;
        const nextIdx = (idx + dir + SEARCH_CATEGORIES.length) % SEARCH_CATEGORIES.length;
        this._setSearchCategory(SEARCH_CATEGORIES[nextIdx]);
        searchInput.focus();
      }
    };

    searchInput.addEventListener('keydown', handlePaletteKey);
    searchModal.addEventListener('keydown', (e) => {
      if (e.target === searchInput) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        this.closeSearchPalette();
      }
    });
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

  openSearchPalette() {
    if (this.photoMode) return;
    const { searchModal, searchBtn, searchInput } = this._el;
    if (!searchModal || !searchInput) return;

    this._setSettingsOpen(false);
    for (const id of ['teleport-modal', 'eggs-modal', 'help-modal']) {
      const m = document.getElementById(id);
      if (m) m.style.display = 'none';
    }

    // Halt any held movement keys immediately so WASD never sticks while typing
    const keys = this.player?.keys;
    if (keys) {
      for (const k of Object.keys(keys)) keys[k] = false;
    }

    this._searchOpen = true;
    searchModal.style.display = 'flex';
    searchBtn?.classList.add('active');
    this._ensureBuildingCatalog();
    this._renderSearchResults();
    searchInput.focus();
    searchInput.select();
  }

  closeSearchPalette() {
    if (!this._searchOpen && this._el.searchModal?.style.display === 'none') return;
    this._searchOpen = false;
    if (this._el.searchModal) this._el.searchModal.style.display = 'none';
    this._el.searchBtn?.classList.remove('active');
    this._el.searchInput?.blur();
    if (
      document.activeElement &&
      this._el.searchModal?.contains(document.activeElement) &&
      typeof document.activeElement.blur === 'function'
    ) {
      document.activeElement.blur();
    }
  }

  _moveSearchSelection(delta) {
    const len = this._searchMatches.length;
    if (!len) return;
    this._searchActiveIdx = (this._searchActiveIdx + delta + len) % len;
    const rows = this._el.searchResults?.children;
    if (rows) {
      for (let i = 0; i < rows.length; i++) {
        const active = i === this._searchActiveIdx;
        rows[i].classList.toggle('active', active);
        rows[i].setAttribute('aria-selected', String(active));
        if (active) rows[i].scrollIntoView({ block: 'nearest' });
      }
    }
    this._renderSearchDetail(this._searchMatches[this._searchActiveIdx]);
  }

  _appendHighlighted(parent, text, query) {
    const q = query.trim();
    if (!q) {
      parent.textContent = text;
      return;
    }
    const lower = text.toLowerCase();
    const qLower = q.toLowerCase();
    const idx = lower.indexOf(qLower);
    if (idx === -1) {
      parent.textContent = text;
      return;
    }
    if (idx > 0) parent.appendChild(document.createTextNode(text.slice(0, idx)));
    const mark = document.createElement('mark');
    mark.textContent = text.slice(idx, idx + q.length);
    parent.appendChild(mark);
    if (idx + q.length < text.length) {
      parent.appendChild(document.createTextNode(text.slice(idx + q.length)));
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
    const scored = [];

    for (let i = 0; i < this.buildingIndex.length; i++) {
      const entry = this.buildingIndex[i];
      if (cat !== 'all' && entry.filterCat !== cat) continue;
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

    searchResults.textContent = '';
    if (!scored.length) {
      const empty = document.createElement('div');
      empty.className = 'search-empty';
      empty.textContent = 'No Cornell buildings match your search. Try another name, alias, region, or press Tab to switch category.';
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
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', String(i === this._searchActiveIdx));

      const top = document.createElement('div');
      top.className = 'search-row-top';
      const nameEl = document.createElement('span');
      nameEl.className = 'search-row-name';
      this._appendHighlighted(nameEl, entry.name, query);
      const distEl = document.createElement('span');
      distEl.className = 'search-row-dist';
      distEl.textContent = `${Math.round(dist)} m`;
      top.appendChild(nameEl);
      top.appendChild(distEl);

      const meta = document.createElement('div');
      meta.className = 'search-row-meta';
      const catEl = document.createElement('span');
      catEl.className = 'search-row-cat';
      catEl.textContent = entry.category;
      const regEl = document.createElement('span');
      regEl.className = 'search-row-region';
      regEl.textContent = entry.aliases.length
        ? `${entry.region} · ${entry.aliases.join(', ')}`
        : entry.region;
      meta.appendChild(catEl);
      meta.appendChild(regEl);

      row.appendChild(top);
      row.appendChild(meta);

      row.addEventListener('mouseenter', () => {
        if (this._searchActiveIdx === i) return;
        const prevRow = searchResults.children[this._searchActiveIdx];
        if (prevRow) {
          prevRow.classList.remove('active');
          prevRow.setAttribute('aria-selected', 'false');
        }
        this._searchActiveIdx = i;
        row.classList.add('active');
        row.setAttribute('aria-selected', 'true');
        this._renderSearchDetail(entry);
      });
      row.addEventListener('click', () => {
        this.teleportToBuilding(entry);
      });

      frag.appendChild(row);
    }
    searchResults.appendChild(frag);
    this._renderSearchDetail(this._searchMatches[this._searchActiveIdx] || null);
  }

  _renderSearchDetail(entry) {
    const panel = this._el.searchDetail;
    if (!panel) return;
    panel.textContent = '';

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
        if (this.tourActive) this.stopTour();
        this.player.teleport(egg.x, egg.z + 8, 0);
        document.getElementById('eggs-modal').style.display = 'none';
      });
      list.appendChild(row);
    }
  }

  syncModeUI(mode) {
    document.querySelectorAll('[data-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === mode);
    });
    const lbl = document.getElementById('mode-label');
    if (lbl) lbl.textContent = MODE_CONFIG[mode]?.label || mode.toUpperCase();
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
        : 'Switch modes below or open Settings above');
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
    if (this._el.tourAutoBtn) {
      this._setText('tourAutoBtn', this.tourAuto ? 'AUTO: ON' : 'AUTO: OFF');
      this._el.tourAutoBtn.classList.toggle('active', this.tourAuto);
    }
    if (!this.tourAuto && this._el.tourProgressFill) {
      this._setStyle('tourProgressFill', 'transform', 'scaleX(0)');
    }
  }

  startTour(idx = 0) {
    this.closeSearchPalette();
    this._setSettingsOpen(false);
    for (const id of ['teleport-modal', 'eggs-modal', 'help-modal']) {
      const m = document.getElementById(id);
      if (m) m.style.display = 'none';
    }
    this.tourActive = true;
    this._tourAutoElapsed = 0;
    document.body.classList.add('tour-active');
    this._el.tourBtn?.classList.add('active');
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
    this.player.teleport(stop.x, stop.z, stop.yaw);
    this._tourTargetPitch = stop.pitch;
    if (stop.chimes && this.audio?.playChimes) {
      this.audio.playChimes();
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
    this.tourActive = false;
    this.tourAuto = false;
    this._tourAutoElapsed = 0;
    this._tourTargetPitch = null;
    document.body.classList.remove('tour-active');
    this._el.tourBtn?.classList.remove('active');
    if (this._el.tourCard) this._el.tourCard.style.display = 'none';
    this._syncTourAutoUI();
  }

  toggleTourAuto() {
    this.tourAuto = !this.tourAuto;
    this._tourAutoElapsed = 0;
    this._syncTourAutoUI();
  }

  _minimapClientToWorld(clientX, clientY) {
    const canvas = this.miniCanvas;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const w = canvas.width;
    const h = canvas.height;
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
      if (this.tourActive) this.stopTour();
      this.player.teleport(pt.worldX, pt.worldZ, this.player.camYaw);
      this._miniPulseAt = performance.now();
      const z = zoneAt(pt.worldX, pt.worldZ);
      const dest = z ? z.name : 'Campus';
      this.addChat('MAP', `Teleported to ${dest} (${Math.round(pt.dist)} m).`, true);
    });
  }

  _drawMinimap(activeMissionWp) {
    const ctx = this.miniCtx;
    const w = this.miniCanvas.width;
    const h = this.miniCanvas.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = w * 0.46;

    ctx.clearRect(0, 0, w, h);
    ctx.save();

    // Hexagonal clip (matching GT Simulator's signature hex minimap in Cornell Red/Black/White)
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      const px = cx + r * Math.cos(a);
      const py = cy + r * Math.sin(a);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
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
      ctx.fillRect(bx - 2.5, bz - 2.5, 5, 5);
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
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      const px = cx + r * Math.cos(a);
      const py = cy + r * Math.sin(a);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = '#B31B1B';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  _updateEnvPill() {
    const tLabel = (this.weather.timePreset || 'sunset').toUpperCase();
    const wRaw = this.weather.weather || 'clear';
    const wLabel = wRaw === 'winter' ? 'SNOW' : wRaw.toUpperCase();
    const text = `${tLabel} · ${wLabel}`;
    this._setText('envPill', text);
  }

  togglePhotoMode(force) {
    const next = typeof force === 'boolean' ? force : !this.photoMode;
    this.photoMode = next;
    document.body.classList.toggle('photo-mode', next);
    const bar = document.getElementById('photo-bar');
    if (bar) bar.style.display = next ? 'flex' : 'none';
    if (next) {
      this.closeSearchPalette();
      this._setSettingsOpen(false);
      for (const id of ['teleport-modal', 'eggs-modal', 'help-modal']) {
        const m = document.getElementById(id);
        if (m) m.style.display = 'none';
      }
      this._el.toast?.classList.remove('show');
      document.getElementById('center-banner')?.classList.remove('show');
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
    }
  }

  capturePostcard() {
    const cornell = window.__CORNELL__;
    const renderer = cornell?.renderer;
    const scene = cornell?.scene;
    const camera = this._lastCamera;
    if (!renderer || !scene || !camera) return;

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
    ctx.drawImage(srcCanvas, 0, 0);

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
      const rightCaption = `${gpsText} · ${clockText}`;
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
    const filename = `cornell-3d-${zoneSlug}-${stamp}.png`;

    const dataUrl = out.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    // Shutter flash & toast confirmation
    const flash = document.getElementById('photo-flash');
    if (flash) {
      flash.classList.remove('flash');
      void flash.offsetWidth;
      flash.classList.add('flash');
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
    if (!this._qualitySynced && window.__CORNELL__?.setQuality) {
      this._qualitySynced = true;
      if (this._storedQuality) {
        this.setQualityPreset(this._storedQuality, { persist: false, announce: false });
      } else {
        const current = window.__CORNELL__.getQuality?.() || 'med';
        this._syncQualityUI(current);
      }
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
      if (!this.player.dragging && !moving) {
        this.player.camYaw += dt * 0.11;
      }
      if (this.tourAuto && !this.photoMode) {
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
      }
      // The spawn zone is recorded without a toast so it doesn't compete with the boot banner
      this._discoverZone(zone, prevZoneId === null);
    }

    if ((this._lookAtFrame++ % 3) === 0) {
      this._updateLookAt(camera);
    }

    this._updateCompass(camera, activeMissionWp);
    this._updateTelemetry(perf);
    this._drawMinimap(activeMissionWp);
    this._updateWaypoints(camera, activeMissionWp);
  }
}
