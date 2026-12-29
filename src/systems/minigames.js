import * as THREE from 'three';
import { CORNELL_EASTER_EGGS, CORNELL_CHALLENGES } from '../data/campusLore.js';

const BEACON_CULL_DIST_SQ = 380 * 380;
const CHECKPOINT_CROWN_Y = 44;
const CHALLENGE_BESTS_STORAGE_KEY = 'cornell3d_challenge_bests_v1';
const FOUND_EGGS_STORAGE_KEY = 'cornell3d_found_eggs_v1';
const HEIST_BEST_STORAGE_KEY = 'cornell3d_heist_best_v1';
const LOUIES_BEST_STORAGE_KEY = 'cornell3d_louies_best_v1';

const MEDAL_LABELS = { gold: 'GOLD MEDAL', silver: 'SILVER MEDAL', bronze: 'BRONZE MEDAL' };
const MEDAL_COLORS = { gold: '#f2c14e', silver: '#d7dde5', bronze: '#c98246' };
const CONFETTI_CAP = 160;
const CONFETTI_SEASON_ACCENTS = {
  spring: ['#f5b8c8', '#7bc47f'],
  autumn: ['#f2c14e', '#d97236'],
  winter: ['#bfe4ff', '#e4edf5'],
};
const BURST_POOL_SIZE = 10;
const FINAL_GATE_COLOR = '#f2c14e';
const PACE_COLORS = { ahead: '#3ee88a', neutral: '#fff3d1', behind: '#ff7b54' };

// Static quad study-group table & bench footprints ([x, z, clearanceRadius]) kept clear of beacons & trigger pads
const STUDY_PROP_EXCLUSIONS = [
  // Ho Plaza study tables
  [-22, 146, 2.8], [-38, 134, 2.8], [-38, 154, 2.8], [-28, 166, 2.8],
  // Arts Quad study tables & benches
  [44, -108, 2.8], [44, -130, 2.8], [-18, -120, 2.8],
  [-24, -152, 2.2], [-24, -126, 2.2], [-24, -74, 2.2], [52, -178, 2.2], [52, -126, 2.2], [52, -74, 2.2],
  // Engineering Quad study tables & benches (plus table near Gates Hall beacon)
  [125, 360, 2.8], [135, 378, 2.8], [245, 355, 2.8], [258, 342, 2.8],
  [97, 340, 2.2], [131, 340, 2.2], [201, 339, 2.2], [233, 340, 2.2],
  // Ag Quad study tables & benches
  [540, -52, 2.8], [585, -80, 2.8], [500, -78, 2.8],
  [510, -90, 2.2], [544, -90, 2.2], [578, -90, 2.2], [612, -90, 2.2],
  // West Campus Libe Slope overlook bench vignettes
  [-120, 26, 2.2], [-120, 82, 2.2],
  // Seasonal vignettes (coordinates match streetscape.js): spring hammocks on Arts Quad & Ag Quad
  [-10, -76, 2.8], [34, -134, 2.8], [514, -80, 2.8], [618, -78, 2.8],
  // Autumn Homecoming banner frame & pennant light posts on Ho Plaza and Arts Quad
  [-44, 72, 2.6],
  [-45, 87, 0.6], [-45, 109, 0.6], [-45, 131, 0.6], [-45, 153, 0.6], [-12, 87, 0.6], [-12, 153, 0.6],
  [-28, -152, 0.6], [-28, -100, 0.6], [-28, -74, 0.6], [56, -178, 0.6], [56, -100, 0.6], [56, -74, 0.6],
  // Winter steam-tunnel grates (Ho Plaza, Uris/Olin terrace, Engineering Quad)
  [-19, 72, 1.4], [-46, 183, 1.4], [-50, 54, 1.4], [-12, 22, 1.4], [94, 364, 1.4],
];

const BADGE_LABELS = {
  'lore-hunter': 'Lore Hunter',
  'lore-master': 'Lore Master',
  'pumpkin-legend': 'Pumpkin Legend',
  'louies-regular': "Louie's Regular",
  'par-master': 'Par Master',
  'grand-champion': 'Grand Champion',
};

// Storage access itself can throw (blocked cookies, private mode), so every call is guarded
function readStorage(key) {
  try {
    const raw = window.localStorage?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage?.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function clearStorage(key) {
  try {
    window.localStorage?.removeItem(key);
  } catch {
    // Ignore private-mode errors
  }
}

function toValidTime(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

function getMedal(elapsedSec, parSec) {
  if (toValidTime(elapsedSec) === null) return null;
  if (elapsedSec <= parSec * 0.8) return 'gold';
  return elapsedSec <= parSec ? 'silver' : 'bronze';
}

function createVerticalFadeTexture() {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.22)');
    grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.72)');
    grad.addColorStop(0.92, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createRadialGlowTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const half = size * 0.5;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (x + 0.5 - half) / half;
        const dy = (y + 0.5 - half) / half;
        const r = Math.min(1, Math.sqrt(dx * dx + dy * dy));
        const falloff = Math.pow(1 - r, 3);
        const idx = (y * size + x) * 4;
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = Math.round(falloff * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDashedRingTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const half = size * 0.5;
    const segments = 12;
    const step = (Math.PI * 2) / segments;
    const arcLen = step * 0.58;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.lineWidth = half * 0.26;
    ctx.lineCap = 'butt';
    for (let i = 0; i < segments; i++) {
      const a0 = i * step;
      ctx.beginPath();
      ctx.arc(half, half, half * 0.9, a0, a0 + arcLen);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createPumpkinMesh(scale = 1.0) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: '#ff6d00',
    emissive: '#ff4500',
    emissiveIntensity: 0.45,
    roughness: 0.55,
  });
  const lobeGeo = new THREE.SphereGeometry(0.65, 10, 10);
  for (let i = 0; i < 6; i++) {
    const lobe = new THREE.Mesh(lobeGeo, mat);
    lobe.scale.set(0.75, 0.9, 1.05);
    const ang = (i / 6) * Math.PI * 2;
    lobe.position.set(Math.cos(ang) * 0.28, 0, Math.sin(ang) * 0.28);
    g.add(lobe);
  }
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.14, 0.42, 6),
    new THREE.MeshStandardMaterial({ color: '#3b5926', roughness: 0.9 })
  );
  stem.position.y = 0.68;
  stem.rotation.z = 0.22;
  g.add(stem);
  g.scale.setScalar(scale);
  return g;
}

export class MinigameManager {
  constructor(scene, terrain, player, hud, audio, anchors) {
    this.scene = scene;
    this.terrain = terrain;
    this.player = player;
    this.hud = hud;
    this.audio = audio;
    this.anchors = anchors || {};

    // Pre-allocated scratch vectors to prevent per-frame GC allocations
    this._slDir = new THREE.Vector3();
    this._slToPlayer = new THREE.Vector3();
    this._slPerp = new THREE.Vector3();
    this._guideDelta = new THREE.Vector3();
    this._guideYaw = 0;
    this._guidePitch = 0;
    this._guideRoll = 0;
    this._guideInitialized = false;

    // Shared procedural VFX textures (zero PointLights)
    this._beamTex = createVerticalFadeTexture();
    this._glowTex = createRadialGlowTexture();
    this._reticleTex = createDashedRingTexture();

    // Precomputed OSM building polygon AABBs for deterministic waypoint/chevron grounding
    this._buildingPolys = this._buildBuildingFootprints();

    this.foundEggs = this._loadFoundEggs();
    this.eggBeacons = [];
    this._buildEasterEggs();
    this._setupBurstPool();
    this._setupConfetti();

    // 1997 McGraw Tower Pumpkin Heist state
    this.heist = {
      active: false,
      carrying: false,
      completed: false,
      bestSec: null,
      timer: 0,
      spotted: 0, // 0..100
      pickupPos: new THREE.Vector3(-56, terrain.getHeight(-56, 108) + 1.2, 108),
      targetPos: this.anchors.mcgrawSpire || new THREE.Vector3(-36.35, terrain.getHeight(-36.35, 47.79) + 53.0, 47.79),
      groundPumpkin: null,
      carriedPumpkin: null,
      plantedPumpkin: null,
      searchlights: [],
    };
    this._setupPumpkinHeistObjects();

    // Louie's Lunch Midnight Run state
    this.louiesRun = {
      active: false,
      timer: 0,
      bestSec: toValidTime(readStorage(LOUIES_BEST_STORAGE_KEY)),
      targetPos: this.anchors.louiesLunch || new THREE.Vector3(248, terrain.getHeight(248, -515) + 1.5, -515),
    };

    // Reusable glowing 3D objective beacon for Pumpkin Heist & Louie's Run
    this._objectiveBeacon = this._createObjectiveBeacon();
    this.scene.add(this._objectiveBeacon.group);

    // Data-driven Cornell Campus Challenges (timed checkpoint runs)
    this.challengeBestTimes = this._loadChallengeBests();
    this.challenge = {
      active: false,
      config: null,
      checkpointIdx: 0,
      checkpoints: [],
      timer: 0,
      cooldownUntil: 0,
      targetText: '',
    };
    this._lastTime = 0;
    this.challengePads = [];
    this._buildChallengeVisuals();
    this._buildGuideArrow();
    this._buildNextSightline();
    this._buildChimesPad();
    this._restoreProgress();
  }

  _loadFoundEggs() {
    const saved = readStorage(FOUND_EGGS_STORAGE_KEY);
    if (!Array.isArray(saved)) return new Set();
    const validIds = new Set(CORNELL_EASTER_EGGS.map((egg) => egg.id));
    return new Set(saved.filter((id) => validIds.has(id)));
  }

  _loadChallengeBests() {
    const saved = readStorage(CHALLENGE_BESTS_STORAGE_KEY);
    if (!saved || typeof saved !== 'object') return {};
    return Object.fromEntries(
      Object.entries(saved).filter(([, sec]) => toValidTime(sec) !== null)
    );
  }

  _saveChallengeBests() {
    writeStorage(CHALLENGE_BESTS_STORAGE_KEY, this.challengeBestTimes);
  }

  _restoreProgress() {
    for (const b of this.eggBeacons) {
      if (this.foundEggs.has(b.egg.id)) b.group.visible = false;
    }
    this.hud.updateEggCount(this.foundEggs.size, CORNELL_EASTER_EGGS.length);

    const savedHeist = readStorage(HEIST_BEST_STORAGE_KEY);
    if (savedHeist?.completed === true) {
      this.heist.completed = true;
      this.heist.bestSec = toValidTime(savedHeist.bestSec);
      this.heist.plantedPumpkin.visible = true;
    }
    this._syncHeistStatus();
    this._syncPadVisuals();
    this._announcedBadges = new Set(this._getBadges());
  }

  _syncHeistStatus() {
    const el = document.getElementById('pumpkin-status');
    if (!el) return;
    if (!this.heist.completed) el.textContent = 'HEIST';
    else el.textContent = this.heist.bestSec !== null ? `${this.heist.bestSec.toFixed(1)}s` : 'DONE';
  }

  _getBadges() {
    const badges = [];
    const eggs = this.foundEggs.size;
    if (eggs >= 10) badges.push('lore-hunter');
    if (eggs >= CORNELL_EASTER_EGGS.length) badges.push('lore-master');
    if (this.heist.completed) badges.push('pumpkin-legend');
    if (this.louiesRun.bestSec !== null) badges.push('louies-regular');

    let completed = 0;
    let atPar = 0;
    for (const ch of CORNELL_CHALLENGES) {
      const medal = getMedal(this.challengeBestTimes[ch.id], ch.parSec);
      if (medal) completed++;
      if (medal === 'gold' || medal === 'silver') atPar++;
    }
    if (atPar >= 3) badges.push('par-master');
    if (completed >= CORNELL_CHALLENGES.length) badges.push('grand-champion');
    return badges;
  }

  // Announces badges earned since the last call in chat; returns a suffix for the result banner
  _announceNewBadges() {
    const fresh = this._getBadges().filter((id) => !this._announcedBadges.has(id));
    if (fresh.length === 0) return '';
    const labels = fresh.map((id) => BADGE_LABELS[id]);
    fresh.forEach((id, i) => {
      this._announcedBadges.add(id);
      this.hud.addChat('BADGE', `Cornell badge unlocked: ${labels[i]}!`, true);
    });
    return ` · BADGE UNLOCKED: ${labels.join(', ')}`;
  }

  resetProgress() {
    this.cancelActiveMission();
    [
      CHALLENGE_BESTS_STORAGE_KEY,
      FOUND_EGGS_STORAGE_KEY,
      HEIST_BEST_STORAGE_KEY,
      LOUIES_BEST_STORAGE_KEY,
    ].forEach(clearStorage);

    // The HUD holds a live reference to foundEggs, so clear it in place
    this.foundEggs.clear();
    this.challengeBestTimes = {};
    this.heist.completed = false;
    this.heist.bestSec = null;
    this.heist.plantedPumpkin.visible = false;
    this.louiesRun.bestSec = null;
    this._announcedBadges.clear();
    if (this._confettiMesh) this._confettiMesh.visible = false;
    this._confettiActive = false;

    this.hud.updateEggCount(0, CORNELL_EASTER_EGGS.length);
    this._syncHeistStatus();
    this._syncPadVisuals();
    this.hud.addChat('SYSTEM', 'Campus progress reset. Every medal, badge and lore spot is up for grabs again!', true);
  }

  _buildBuildingFootprints() {
    const out = [];
    const buildings = this.hud?.data?.buildings;
    if (!Array.isArray(buildings)) return out;
    for (let i = 0; i < buildings.length; i++) {
      const pts = buildings[i]?.p;
      if (!Array.isArray(pts) || pts.length < 3) continue;
      let minX = Infinity;
      let maxX = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (let j = 0; j < pts.length; j++) {
        const px = pts[j][0];
        const pz = pts[j][1];
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (pz < minZ) minZ = pz;
        if (pz > maxZ) maxZ = pz;
      }
      out.push({ pts, minX, maxX, minZ, maxZ });
    }
    return out;
  }

  _pointInPolygon(x, z, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0];
      const zi = pts[i][1];
      const xj = pts[j][0];
      const zj = pts[j][1];
      if (((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi) + xi)) {
        inside = !inside;
      }
    }
    return inside;
  }

  _nearestBoundaryPoint(x, z, pts) {
    let bestD2 = Infinity;
    let bestX = x;
    let bestZ = z;
    let bestEx = 1;
    let bestEz = 0;
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const ax = pts[i][0];
      const az = pts[i][1];
      const bx = pts[(i + 1) % n][0];
      const bz = pts[(i + 1) % n][1];
      const ex = bx - ax;
      const ez = bz - az;
      const len2 = ex * ex + ez * ez;
      if (len2 < 1e-8) continue;
      let t = ((x - ax) * ex + (z - az) * ez) / len2;
      if (t < 0) t = 0;
      else if (t > 1) t = 1;
      const qx = ax + ex * t;
      const qz = az + ez * t;
      const dx = x - qx;
      const dz = z - qz;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestX = qx;
        bestZ = qz;
        bestEx = ex;
        bestEz = ez;
      }
    }
    return { qx: bestX, qz: bestZ, dist: Math.sqrt(bestD2), ex: bestEx, ez: bestEz };
  }

  _isPointInsideBuilding(x, z, margin = 0) {
    const polys = this._buildingPolys;
    if (!polys || polys.length === 0) return false;
    for (let i = 0; i < polys.length; i++) {
      const b = polys[i];
      if (x < b.minX - margin || x > b.maxX + margin || z < b.minZ - margin || z > b.maxZ + margin) {
        continue;
      }
      if (this._pointInPolygon(x, z, b.pts)) return true;
      if (margin > 0) {
        const hit = this._nearestBoundaryPoint(x, z, b.pts);
        if (hit.dist < margin) return true;
      }
    }
    return false;
  }

  _resolveWaypointPos(x, z, yOffset = 0) {
    let rx = x;
    let rz = z;
    let bridgeY = null;

    // Bridge-deck & dry-shore overrides for Fall Creek / Beebe Lake waypoints
    if (Math.hypot(rx - (-25), rz - (-435)) <= 8 && this.anchors.suspensionBridge) {
      bridgeY = this.anchors.suspensionBridge.y - 2.5;
    } else if (Math.hypot(rx - 195, rz - (-425)) <= 8 && this.anchors.thurstonBridge) {
      bridgeY = this.anchors.thurstonBridge.y - 2.0;
    } else if (Math.hypot(rx - 575, rz - (-410)) <= 8 && this.anchors.sackettBridge) {
      bridgeY = this.anchors.sackettBridge.y - 2.0;
    } else if (Math.hypot(rx - 801, rz - (-385)) <= 4) {
      // Shift submerged botanic-gardens egg onto dry south-east shore
      rx = 801;
      rz = -360;
    }

    const isGround = !yOffset || yOffset <= 4;
    if (isGround && bridgeY === null && this._buildingPolys && this._buildingPolys.length > 0) {
      const CLEAR_MARGIN = 2.0;
      const PUSH_OUT = 3.0;
      for (let pass = 0; pass < 3; pass++) {
        let moved = false;
        for (let i = 0; i < this._buildingPolys.length; i++) {
          const b = this._buildingPolys[i];
          if (
            rx < b.minX - CLEAR_MARGIN || rx > b.maxX + CLEAR_MARGIN ||
            rz < b.minZ - CLEAR_MARGIN || rz > b.maxZ + CLEAR_MARGIN
          ) {
            continue;
          }
          const inside = this._pointInPolygon(rx, rz, b.pts);
          const hit = this._nearestBoundaryPoint(rx, rz, b.pts);
          if (!inside && hit.dist >= CLEAR_MARGIN) continue;

          let nx = 0;
          let nz = 0;
          if (hit.dist > 1e-4) {
            if (inside) {
              nx = (hit.qx - rx) / hit.dist;
              nz = (hit.qz - rz) / hit.dist;
            } else {
              nx = (rx - hit.qx) / hit.dist;
              nz = (rz - hit.qz) / hit.dist;
            }
          } else {
            const elen = Math.hypot(hit.ex, hit.ez) || 1;
            nx = hit.ez / elen;
            nz = -hit.ex / elen;
          }

          let candX = hit.qx + nx * PUSH_OUT;
          let candZ = hit.qz + nz * PUSH_OUT;
          if (this._pointInPolygon(candX, candZ, b.pts)) {
            candX = hit.qx - nx * PUSH_OUT;
            candZ = hit.qz - nz * PUSH_OUT;
          }
          rx = candX;
          rz = candZ;
          moved = true;
        }
        if (!moved) break;
      }
    }

    // Guard ground beacons, Chimes pad & challenge trigger rings against quad study-group bench/table props
    if (isGround && bridgeY === null) {
      const PAD_CLEAR = 2.2;
      for (let pass = 0; pass < 2; pass++) {
        let shifted = false;
        for (let i = 0; i < STUDY_PROP_EXCLUSIONS.length; i++) {
          const [px, pz, pr] = STUDY_PROP_EXCLUSIONS[i];
          const minSep = pr + PAD_CLEAR;
          const dx = rx - px;
          const dz = rz - pz;
          const dist = Math.hypot(dx, dz);
          if (dist >= minSep) continue;
          const baseAng = dist > 1e-4 ? Math.atan2(dz, dx) : 0;
          const pushDist = minSep + 0.35;
          let placed = false;
          for (let k = 0; k < 8; k++) {
            const ang = baseAng + k * (Math.PI * 0.25);
            const candX = px + Math.cos(ang) * pushDist;
            const candZ = pz + Math.sin(ang) * pushDist;
            if (!this._isPointInsideBuilding(candX, candZ, 1.5)) {
              rx = candX;
              rz = candZ;
              shifted = true;
              placed = true;
              break;
            }
          }
          if (!placed) {
            rx = px + Math.cos(baseAng) * pushDist;
            rz = pz + Math.sin(baseAng) * pushDist;
            shifted = true;
          }
        }
        if (!shifted) break;
      }
    }

    const baseY = bridgeY !== null ? bridgeY : this.terrain.getHeight(rx, rz);
    return { x: rx, y: baseY + (yOffset || 0), z: rz };
  }

  _buildEasterEggs() {
    // Shared geometries across all collectibles (zero PointLights)
    const gemGeo = new THREE.OctahedronGeometry(0.95, 0);
    const collarGeo = new THREE.TorusGeometry(1.18, 0.065, 6, 4);
    const innerRingGeo = new THREE.RingGeometry(1.12, 1.46, 24);
    innerRingGeo.rotateX(-Math.PI / 2);
    const outerRingGeo = new THREE.RingGeometry(1.62, 2.08, 28);
    outerRingGeo.rotateX(-Math.PI / 2);
    const beamGeo = new THREE.CylinderGeometry(0.32, 0.72, 11.5, 12, 1, true);
    beamGeo.translate(0, 5.75, 0);

    // Strictly shared Cornell Red / Obsidian Black / Crisp White materials
    const gemMat = new THREE.MeshStandardMaterial({
      color: '#B31B1B',
      emissive: '#8f1414',
      emissiveIntensity: 0.78,
      roughness: 0.24,
      metalness: 0.35,
    });
    const collarMat = new THREE.MeshStandardMaterial({
      color: '#14161a',
      roughness: 0.35,
      metalness: 0.5,
    });
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: '#B31B1B',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#B31B1B',
      map: this._beamTex,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glowMat = new THREE.SpriteMaterial({
      color: '#ff5a5f',
      map: this._glowTex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    CORNELL_EASTER_EGGS.forEach((egg, i) => {
      const resolved = this._resolveWaypointPos(egg.x, egg.z, 0);
      const groundY = resolved.y;
      const group = new THREE.Group();
      group.position.set(resolved.x, groundY, resolved.z);

      const gem = new THREE.Mesh(gemGeo, gemMat);
      gem.position.y = 1.65;
      group.add(gem);

      const collar = new THREE.Mesh(collarGeo, collarMat);
      collar.position.y = 1.65;
      collar.rotation.x = 0.58;
      collar.rotation.z = 0.32;
      group.add(collar);

      const glow = new THREE.Sprite(glowMat);
      glow.position.y = 1.65;
      glow.scale.set(3.2, 3.2, 1);
      group.add(glow);

      const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
      innerRing.position.y = 0.14;
      group.add(innerRing);

      const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
      outerRing.position.y = 0.11;
      group.add(outerRing);

      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.y = 0.08;
      group.add(beam);

      this.scene.add(group);
      this.eggBeacons.push({
        egg,
        group,
        gem,
        collar,
        glow,
        innerRing,
        outerRing,
        beam,
        phase: i * 0.7,
        spinAngle: i * 0.7,
        pulsePhase: i * 0.7,
        worldX: resolved.x,
        worldY: groundY + 1.65,
        worldZ: resolved.z,
      });
    });
  }

  _buildChimesPad() {
    const resolved = this._resolveWaypointPos(-22, 48, 0);
    const x = resolved.x;
    const z = resolved.z;
    const y = resolved.y;
    const group = new THREE.Group();
    group.position.set(x, y + 0.09, z);

    const whiteGeo = new THREE.RingGeometry(1.3, 1.78, 28);
    whiteGeo.rotateX(-Math.PI / 2);
    const blackGeo = new THREE.RingGeometry(1.88, 2.28, 28);
    blackGeo.rotateX(-Math.PI / 2);
    const redGeo = new THREE.RingGeometry(2.42, 2.98, 32);
    redGeo.rotateX(-Math.PI / 2);

    const inner = new THREE.Mesh(
      whiteGeo,
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      })
    );
    inner.position.y = 0.04;
    group.add(inner);

    const blackRing = new THREE.Mesh(
      blackGeo,
      new THREE.MeshBasicMaterial({
        color: '#14161a',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
      })
    );
    blackRing.position.y = 0.02;
    group.add(blackRing);

    const outer = new THREE.Mesh(
      redGeo,
      new THREE.MeshBasicMaterial({
        color: '#B31B1B',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    group.add(outer);

    // 3 pre-allocated concentric chime resonance rings animated while a carillon concert is active (0 PointLights, zero-GC)
    const resGeo = new THREE.RingGeometry(1.12, 1.38, 32);
    resGeo.rotateX(-Math.PI / 2);
    const resonanceRings = [];
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i === 1 ? '#fff1c1' : '#ffd97d',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(resGeo, mat);
      mesh.position.y = 0.06;
      mesh.visible = false;
      group.add(mesh);
      resonanceRings.push({ mesh, mat });
    }

    this.scene.add(group);
    this._chimesPad = {
      group,
      inner,
      blackRing,
      outer,
      resonanceRings,
      resonanceBlend: 0,
      x,
      y,
      z,
      cooldownUntil: -Infinity,
    };
  }

  _setupBurstPool() {
    const burstGeo = new THREE.RingGeometry(0.9, 1.55, 28);
    burstGeo.rotateX(-Math.PI / 2);
    this._burstPool = [];
    this._cpPulsePhase = 0;
    this._cpRingPhase = 0;
    this._cpReticlePhase = 0;
    for (let i = 0; i < BURST_POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#ffffff',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(burstGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this._burstPool.push({ mesh, mat, age: 0, delay: 0, duration: 0.6, scale: 1, baseY: 0, rise: 0, active: false });
    }
  }

  _triggerBurst(x, y, z, colorHex = '#ff4d5a', scale = 1, duration = 0.6, delay = 0, rise = 0) {
    // Reuse a free ring, else the one closest to finishing
    let slot = this._burstPool[0];
    for (const b of this._burstPool) {
      if (!b.active) { slot = b; break; }
      if (b.age / b.duration > slot.age / slot.duration) slot = b;
    }
    slot.active = true;
    slot.age = 0;
    slot.delay = delay > 0 ? delay : 0;
    slot.duration = duration;
    slot.scale = scale;
    slot.baseY = y + 0.25;
    slot.rise = rise > 0 ? rise : 0;
    slot.mat.color.set(colorHex);
    slot.mat.opacity = 0.92;
    slot.mesh.position.set(x, slot.baseY, z);
    slot.mesh.scale.setScalar(scale);
    slot.mesh.visible = slot.delay === 0;
  }

  _triggerCheckpointBurst(pos, aheadOfPar) {
    const color = aheadOfPar === null ? PACE_COLORS.neutral : (aheadOfPar ? PACE_COLORS.ahead : PACE_COLORS.behind);
    this._triggerBurst(pos.x, pos.y + 0.12, pos.z, aheadOfPar ? FINAL_GATE_COLOR : color, 0.75, 0.32);
    this._triggerBurst(pos.x, pos.y, pos.z, color, 1.7, 0.75);
  }

  _triggerFinishBurst(pos, medal, isImprovement = false, isNewBest = isImprovement) {
    const color = MEDAL_COLORS[medal];
    this._triggerBurst(pos.x, pos.y + 0.5, pos.z, '#ffffff', 0.72, 0.3, 0);
    this._triggerBurst(pos.x, pos.y + 0.25, pos.z, color, 1.3, 0.68, 0.06);
    this._triggerBurst(pos.x, pos.y, pos.z, color, 2.15, 1.05, 0.14);
    if (isNewBest) {
      // Rising golden PB crown ring on first record or personal best improvement
      this._triggerBurst(pos.x, pos.y + 0.65, pos.z, '#ffd700', 2.7, 1.25, 0.22, 0.95);
    }
    if (isImprovement) {
      // Extra high gold shimmer halo when beating a prior personal best
      this._triggerBurst(pos.x, pos.y + 1.15, pos.z, '#fff0a0', 3.2, 1.45, 0.36, 1.35);
    }
  }

  _updateBursts(dt) {
    for (const slot of this._burstPool) {
      if (!slot.active) continue;
      if (slot.delay > 0) {
        slot.delay -= dt;
        if (slot.delay > 0) continue;
        slot.age = -slot.delay;
        slot.delay = 0;
        slot.mesh.visible = true;
      } else {
        slot.age += dt;
      }
      const p = slot.age / slot.duration;
      if (p >= 1) {
        slot.active = false;
        slot.mesh.visible = false;
        continue;
      }
      const easeOut = 1 - Math.pow(1 - p, 2);
      slot.mesh.scale.setScalar(slot.scale * (1 + easeOut * 4.2));
      if (slot.rise > 0) {
        slot.mesh.position.y = slot.baseY + easeOut * slot.rise;
      }
      slot.mat.opacity = (1 - p) * 0.9;
    }
  }

  _setupConfetti() {
    const mesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.24, 0.13),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
      CONFETTI_CAP
    );
    mesh.name = 'VictoryConfetti';
    mesh.frustumCulled = mesh.castShadow = mesh.receiveShadow = mesh.visible = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const col = new THREE.Color('#ffffff');
    for (let i = 0; i < CONFETTI_CAP; i++) mesh.setColorAt(i, col);
    mesh.instanceColor.needsUpdate = true;
    this.scene.add(mesh);
    this._confettiMesh = mesh;
    this._cfD = new THREE.Object3D();
    this._cfC = col;
    this._confettiActive = false;
    this._cfN = this._cfT = 0;
    this._cfP = new Float32Array(CONFETTI_CAP * 3);
    this._cfV = new Float32Array(CONFETTI_CAP * 3);
    this._cfR = new Float32Array(CONFETTI_CAP * 3);
    this._cfS = new Float32Array(CONFETTI_CAP * 2);
    this._cfL = new Float32Array(CONFETTI_CAP);
    this._cfPh = new Float32Array(CONFETTI_CAP);
  }

  _triggerConfetti(x, y, z, tier = 'silver', extraGold = false) {
    const mesh = this._confettiMesh;
    if (!mesh) return;
    const red = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const baseN = red ? 30 : (tier === 'gold' ? 160 : (tier === 'bronze' ? 70 : 110));
    const n = extraGold ? Math.min(CONFETTI_CAP, red ? 45 : baseN + 40) : baseN;
    const col = this._cfC, d = this._cfD;
    const season = typeof window !== 'undefined' ? window.__CORNELL__?.weather?.season : null;
    const accents = CONFETTI_SEASON_ACCENTS[season] || CONFETTI_SEASON_ACCENTS.autumn;
    const whiteEnd = extraGold ? 0.56 : (tier === 'gold' ? 0.68 : 0.76);
    for (let i = 0; i < n; i++) {
      const i3 = i * 3, i2 = i * 2;
      const px = x + ((i & 1) ? 1.6 : -1.6) + (Math.random() - 0.5) * 0.4;
      const py = y + 1.2 + Math.random() * 0.3;
      const pz = z + (Math.random() - 0.5) * 0.4;
      const th = Math.random() * 6.283, ph = Math.random() * 0.61, sp = 7 + Math.random() * 6, spS = Math.sin(ph) * sp;
      this._cfP[i3] = px; this._cfP[i3 + 1] = py; this._cfP[i3 + 2] = pz;
      this._cfV[i3] = Math.cos(th) * spS; this._cfV[i3 + 1] = Math.cos(ph) * sp; this._cfV[i3 + 2] = Math.sin(th) * spS;
      this._cfR[i3] = Math.random() * 6.28; this._cfR[i3 + 1] = Math.random() * 6.28; this._cfR[i3 + 2] = Math.random() * 6.28;
      this._cfS[i2] = (Math.random() - 0.5) * 14; this._cfS[i2 + 1] = (Math.random() - 0.5) * 14;
      this._cfL[i] = 3.0 + Math.random() * 1.2;
      this._cfPh[i] = Math.random() * 6.28;
      const r = i / n;
      const accentCol = extraGold
        ? ((i % 3) !== 0 ? ((i & 1) ? '#ffd700' : '#ffdf6b') : accents[(i >> 1) & 1])
        : accents[(i >> 1) & 1];
      mesh.setColorAt(i, col.set(r < 0.42 ? '#B31B1B' : (r < whiteEnd ? '#ffffff' : accentCol)));
      d.position.set(px, py, pz);
      d.rotation.set(this._cfR[i3], this._cfR[i3 + 1], this._cfR[i3 + 2]);
      d.scale.setScalar(1);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    }
    mesh.count = n;
    mesh.visible = mesh.instanceColor.needsUpdate = mesh.instanceMatrix.needsUpdate = this._confettiActive = true;
    this._cfN = n;
    this._cfT = 0;
  }

  _updateConfetti(dt) {
    const mesh = this._confettiMesh;
    if (!this._confettiActive || !mesh?.visible) return;
    const sdt = Math.min(dt || 0, 0.1), age = (this._cfT += sdt), d = this._cfD;
    const dH = Math.exp(-3.2 * sdt), dV = Math.exp(-2.2 * sdt);
    let alive = 0;
    for (let i = 0; i < this._cfN; i++) {
      let life = this._cfL[i] - sdt;
      this._cfL[i] = life;
      if (life <= 0) {
        d.scale.setScalar(0); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
        continue;
      }
      alive++;
      const i3 = i * 3, i2 = i * 2, ph = this._cfPh[i];
      let vx = this._cfV[i3] * dH, vy = this._cfV[i3 + 1] - 9 * sdt, vz = this._cfV[i3 + 2] * dH;
      vy = vy < -1.8 ? vy + (-1.8 - vy) * Math.min(1, sdt * 6) : vy * dV;
      let px = this._cfP[i3] + (vx + Math.sin(age * 3.8 + ph) * 0.85) * sdt;
      let py = this._cfP[i3 + 1] + vy * sdt;
      let pz = this._cfP[i3 + 2] + (vz + Math.cos(age * 3.1 + ph) * 0.85) * sdt;
      const gy = this.terrain.getHeight(px, pz);
      if (py - gy < 3 && py < gy + 0.05) { py = gy + 0.05; vy = 0; vx *= 0.5; vz *= 0.5; }
      this._cfP[i3] = px; this._cfP[i3 + 1] = py; this._cfP[i3 + 2] = pz;
      this._cfV[i3] = vx; this._cfV[i3 + 1] = vy; this._cfV[i3 + 2] = vz;
      this._cfR[i3] += this._cfS[i2] * sdt; this._cfR[i3 + 1] += this._cfS[i2 + 1] * sdt;
      d.position.set(px, py, pz);
      d.rotation.set(this._cfR[i3], this._cfR[i3 + 1], this._cfR[i3 + 2]);
      d.scale.setScalar(life < 0.5 ? life * 2 : 1);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (!alive) mesh.visible = this._confettiActive = false;
  }

  _createObjectiveBeacon() {
    const group = new THREE.Group();
    group.visible = false;

    const innerGeo = new THREE.RingGeometry(2.1, 2.75, 32);
    innerGeo.rotateX(-Math.PI / 2);
    const outerGeo = new THREE.RingGeometry(3.1, 3.85, 32);
    outerGeo.rotateX(-Math.PI / 2);
    const pillarGeo = new THREE.CylinderGeometry(0.65, 1.35, 36, 16, 1, true);
    pillarGeo.translate(0, 18, 0);

    const innerRing = new THREE.Mesh(
      innerGeo,
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      })
    );
    innerRing.position.y = 0.16;
    group.add(innerRing);

    const outerRing = new THREE.Mesh(
      outerGeo,
      new THREE.MeshBasicMaterial({
        color: '#ef3340',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    outerRing.position.y = 0.12;
    group.add(outerRing);

    const pillar = new THREE.Mesh(
      pillarGeo,
      new THREE.MeshBasicMaterial({
        color: '#ef3340',
        map: this._beamTex,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    group.add(pillar);

    const crownGeo = new THREE.OctahedronGeometry(1.55, 0);
    crownGeo.scale(1, 1.55, 1);
    const crown = new THREE.Mesh(
      crownGeo,
      new THREE.MeshBasicMaterial({
        color: '#ef3340',
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        fog: false,
      })
    );
    crown.position.y = 38;
    group.add(crown);

    const pulseRingGeo = new THREE.RingGeometry(2.7, 3.4, 32);
    pulseRingGeo.rotateX(-Math.PI / 2);
    const pulseRing = new THREE.Mesh(
      pulseRingGeo,
      new THREE.MeshBasicMaterial({
        color: '#ef3340',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    pulseRing.position.y = 0.2;
    group.add(pulseRing);

    const aerialGateGeo = new THREE.TorusGeometry(4.2, 0.22, 10, 32);
    const aerialGate = new THREE.Mesh(
      aerialGateGeo,
      new THREE.MeshBasicMaterial({
        color: '#ef3340',
        transparent: true,
        opacity: 0.86,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    aerialGate.position.y = 0.9;
    aerialGate.visible = false;
    group.add(aerialGate);

    return { group, innerRing, outerRing, pillar, crown, pulseRing, aerialGate, tintHex: '#ef3340' };
  }

  _buildChallengeVisuals() {
    // Shared start-pad geometries & materials (Cornell Red & Gold, zero PointLights)
    const padOuterGeo = new THREE.RingGeometry(2.3, 3.05, 32);
    padOuterGeo.rotateX(-Math.PI / 2);
    const padInnerGeo = new THREE.RingGeometry(1.35, 1.9, 28);
    padInnerGeo.rotateX(-Math.PI / 2);
    const padBeamGeo = new THREE.CylinderGeometry(0.45, 0.95, 13, 12, 1, true);
    padBeamGeo.translate(0, 6.5, 0);

    const padRedMat = new THREE.MeshBasicMaterial({
      color: '#ef3340',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const padGoldMat = new THREE.MeshBasicMaterial({
      color: '#ffd166',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const padBeamMat = new THREE.MeshBasicMaterial({
      color: '#ffb703',
      map: this._beamTex,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const recolor = (mat, color) => {
      const m = mat.clone();
      m.color.set(color);
      return m;
    };
    const padDoneMat = recolor(padRedMat, '#22c55e');
    const padDoneBeamMat = recolor(padBeamMat, '#22c55e');
    this._padMaterials = {
      open: { outer: padRedMat, inner: padGoldMat, beam: padBeamMat },
      completed: { outer: padDoneMat, inner: padDoneMat, beam: padDoneBeamMat },
      gold: {
        outer: padGoldMat,
        inner: recolor(padGoldMat, '#ffffff'),
        beam: recolor(padBeamMat, '#ffd166'),
      },
    };

    CORNELL_CHALLENGES.forEach((ch, i) => {
      const start = ch.checkpoints[0];
      if (!start) return;
      const resolved = this._resolveWaypointPos(start.x, start.z, start.yOffset || 0);
      const groundY = resolved.y;
      const group = new THREE.Group();
      group.position.set(resolved.x, groundY + 0.08, resolved.z);

      const outer = new THREE.Mesh(padOuterGeo, padRedMat);
      group.add(outer);

      const inner = new THREE.Mesh(padInnerGeo, padGoldMat);
      inner.position.y = 0.04;
      group.add(inner);

      const beam = new THREE.Mesh(padBeamGeo, padBeamMat);
      group.add(beam);

      this.scene.add(group);
      this.challengePads.push({
        challenge: ch,
        group,
        outer,
        inner,
        beam,
        phase: i * 1.1,
        x: resolved.x,
        y: groundY,
        z: resolved.z,
      });
    });

    // Active checkpoint beacon (Cornell Gold & White pulsing ring + tall beam)
    const cpGroup = new THREE.Group();
    cpGroup.visible = false;

    // Grounded dark contrast halo ring so gold/white rings stay legible over bright snow and limestone
    const cpHaloGeo = new THREE.RingGeometry(2.45, 4.85, 36);
    cpHaloGeo.rotateX(-Math.PI / 2);
    const cpHalo = new THREE.Mesh(
      cpHaloGeo,
      new THREE.MeshBasicMaterial({
        color: '#0d1016',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    cpHalo.position.y = 0.08;
    cpGroup.add(cpHalo);

    const cpInnerGeo = new THREE.RingGeometry(2.6, 3.3, 32);
    cpInnerGeo.rotateX(-Math.PI / 2);
    const cpOuterGeo = new THREE.RingGeometry(3.8, 4.7, 36);
    cpOuterGeo.rotateX(-Math.PI / 2);
    const cpReticleGeo = new THREE.RingGeometry(2.05, 2.55, 36);
    cpReticleGeo.rotateX(-Math.PI / 2);
    const cpBeamGeo = new THREE.CylinderGeometry(0.85, 1.65, 42, 16, 1, true);
    cpBeamGeo.translate(0, 21, 0);

    const cpInner = new THREE.Mesh(
      cpInnerGeo,
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    cpInner.position.y = 0.16;
    cpGroup.add(cpInner);

    // Counter-rotating dashed inner reticle ring that tightens & accelerates with proximity
    const cpReticleRing = new THREE.Mesh(
      cpReticleGeo,
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        map: this._reticleTex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      })
    );
    cpReticleRing.position.y = 0.18;
    cpGroup.add(cpReticleRing);

    const cpOuter = new THREE.Mesh(
      cpOuterGeo,
      new THREE.MeshBasicMaterial({
        color: '#ffd166',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    cpOuter.position.y = 0.12;
    cpGroup.add(cpOuter);

    const cpBeam = new THREE.Mesh(
      cpBeamGeo,
      new THREE.MeshBasicMaterial({
        color: '#ffb703',
        map: this._beamTex,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    cpGroup.add(cpBeam);

    // Floating diamond crown above the beam top: readable over rooftops and during jetpack climbs
    const cpCrownGeo = new THREE.OctahedronGeometry(1.7, 0);
    cpCrownGeo.scale(1, 1.55, 1);
    const cpCrown = new THREE.Mesh(
      cpCrownGeo,
      new THREE.MeshBasicMaterial({
        color: '#ffd166',
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
        fog: false,
      })
    );
    cpCrown.position.y = CHECKPOINT_CROWN_Y;
    cpGroup.add(cpCrown);

    // Rising/expanding pulse ring for clear ground & mid-range readability
    const cpPulseGeo = new THREE.RingGeometry(3.4, 4.15, 36);
    cpPulseGeo.rotateX(-Math.PI / 2);
    const cpPulseRing = new THREE.Mesh(
      cpPulseGeo,
      new THREE.MeshBasicMaterial({
        color: '#ffd166',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    cpPulseRing.position.y = 0.2;
    cpGroup.add(cpPulseRing);

    // Vertical aerial fly-through hoop for elevated checkpoints (e.g., McGraw Belfry Spire)
    const cpAerialGateGeo = new THREE.TorusGeometry(4.2, 0.22, 10, 32);
    const cpAerialGate = new THREE.Mesh(
      cpAerialGateGeo,
      new THREE.MeshBasicMaterial({
        color: '#ffd166',
        transparent: true,
        opacity: 0.86,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    // Crisp inner white accent torus rim so elevated hoops stand out against bright sky and sunset bloom
    const cpAerialRimGeo = new THREE.TorusGeometry(3.88, 0.085, 8, 32);
    const cpAerialRim = new THREE.Mesh(
      cpAerialRimGeo,
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        fog: false,
      })
    );
    cpAerialGate.add(cpAerialRim);
    cpAerialGate.visible = false;
    cpGroup.add(cpAerialGate);

    this.scene.add(cpGroup);
    this._checkpointBeacon = {
      group: cpGroup,
      halo: cpHalo,
      inner: cpInner,
      reticleRing: cpReticleRing,
      outer: cpOuter,
      beam: cpBeam,
      crown: cpCrown,
      pulseRing: cpPulseRing,
      aerialGate: cpAerialGate,
      aerialRim: cpAerialRim,
    };

    // Subtle preview ring for the upcoming checkpoint
    const previewGeo = new THREE.RingGeometry(2.2, 2.9, 28);
    previewGeo.rotateX(-Math.PI / 2);
    const previewRing = new THREE.Mesh(
      previewGeo,
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    previewRing.visible = false;
    this.scene.add(previewRing);
    this._previewRing = previewRing;
  }

  _buildGuideArrow() {
    const group = new THREE.Group();
    group.rotation.order = 'YXZ';
    group.visible = false;

    const outerShape = new THREE.Shape();
    outerShape.moveTo(0, 0.95);
    outerShape.lineTo(0.72, -0.45);
    outerShape.lineTo(0.44, -0.45);
    outerShape.lineTo(0, 0.30);
    outerShape.lineTo(-0.44, -0.45);
    outerShape.lineTo(-0.72, -0.45);
    outerShape.closePath();

    const outerGeo = new THREE.ExtrudeGeometry(outerShape, { depth: 0.16, bevelEnabled: false });
    outerGeo.translate(0, 0, -0.08);
    outerGeo.rotateX(Math.PI / 2);

    const innerShape = new THREE.Shape();
    innerShape.moveTo(0, 0.68);
    innerShape.lineTo(0.42, -0.30);
    innerShape.lineTo(0.24, -0.30);
    innerShape.lineTo(0, 0.14);
    innerShape.lineTo(-0.24, -0.30);
    innerShape.lineTo(-0.42, -0.30);
    innerShape.closePath();

    const innerGeo = new THREE.ExtrudeGeometry(innerShape, { depth: 0.18, bevelEnabled: false });
    innerGeo.translate(0, 0, -0.09);
    innerGeo.rotateX(Math.PI / 2);

    const outerMat = new THREE.MeshBasicMaterial({
      color: '#ffd166',
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const innerMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      fog: false,
    });

    const outer = new THREE.Mesh(outerGeo, outerMat);
    const inner = new THREE.Mesh(innerGeo, innerMat);
    group.add(outer, inner);
    this.scene.add(group);
    this._guideArrow = { group, outer, inner, outerMat, tintHex: '#ffd166' };
    this._guidePopTimer = 0;
  }

  _buildNextSightline() {
    const group = new THREE.Group();
    group.visible = false;

    const shape = new THREE.Shape();
    shape.moveTo(0, 1.35);
    shape.lineTo(1.15, -0.55);
    shape.lineTo(0.68, -0.55);
    shape.lineTo(0, 0.55);
    shape.lineTo(-0.68, -0.55);
    shape.lineTo(-1.15, -0.55);
    shape.closePath();

    const chevronGeo = new THREE.ShapeGeometry(shape);
    chevronGeo.rotateX(Math.PI / 2);

    const chevrons = [];
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#ffd166',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(chevronGeo, mat);
      group.add(mesh);
      chevrons.push({ mesh, mat });
    }
    this.scene.add(group);
    this._nextSightline = { group, chevrons };
  }

  _syncPadVisuals() {
    for (const pad of this.challengePads) {
      const medal = getMedal(this.challengeBestTimes[pad.challenge.id], pad.challenge.parSec);
      const state = medal === 'gold' ? 'gold' : (medal ? 'completed' : 'open');
      const mats = this._padMaterials[state];
      pad.outer.material = mats.outer;
      pad.inner.material = mats.inner;
      pad.beam.material = mats.beam;
    }
  }

  _setupPumpkinHeistObjects() {
    this.heist.groundPumpkin = createPumpkinMesh(1.45);
    this.heist.groundPumpkin.position.copy(this.heist.pickupPos);
    this.heist.groundPumpkin.visible = false;
    this.scene.add(this.heist.groundPumpkin);

    this.heist.carriedPumpkin = createPumpkinMesh(0.95);
    this.heist.carriedPumpkin.visible = false;
    this.player.carriedMount.add(this.heist.carriedPumpkin);

    this.heist.plantedPumpkin = createPumpkinMesh(2.35);
    this.heist.plantedPumpkin.position.copy(this.heist.targetPos);
    this.heist.plantedPumpkin.visible = false;
    this.scene.add(this.heist.plantedPumpkin);

    // 3 volumetric CUPD searchlight cones sweeping around McGraw Tower
    const coneGeo = new THREE.ConeGeometry(9.5, 65, 16, 1, true);
    coneGeo.translate(0, -32.5, 0);
    const coneMat = new THREE.MeshBasicMaterial({
      color: '#fff4c2',
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const basePositions = [
      [-65, 58],
      [-18, 56],
      [-48, 72],
    ];
    basePositions.forEach(([bx, bz], i) => {
      const by = this.terrain.getHeight(bx, bz) + 0.5;
      const pivot = new THREE.Group();
      pivot.position.set(bx, by, bz);
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.rotation.x = Math.PI; // point upward
      pivot.add(cone);
      pivot.visible = false;
      this.scene.add(pivot);
      this.heist.searchlights.push({ pivot, phase: i * 2.1, basePos: new THREE.Vector3(bx, by, bz) });
    });
  }

  _deactivateAllMissions({ setCooldown = false } = {}) {
    this.heist.active = false;
    this.heist.carrying = false;
    this.heist.spotted = 0;
    this.heist.groundPumpkin.visible = false;
    this.heist.carriedPumpkin.visible = false;
    this.heist.searchlights.forEach((s) => { s.pivot.visible = false; });

    this.louiesRun.active = false;

    this.challenge.active = false;
    this.challenge.config = null;
    this.challenge.checkpoints = [];
    this.challenge.checkpointIdx = 0;
    if (setCooldown) {
      this.challenge.cooldownUntil = this._lastTime + 6.0;
    }

    this._objectiveBeacon.group.visible = false;
    if (this._objectiveBeacon.aerialGate) this._objectiveBeacon.aerialGate.visible = false;
    this._checkpointBeacon.group.visible = false;
    this._previewRing.visible = false;
    if (this._guideArrow) this._guideArrow.group.visible = false;
    if (this._nextSightline) this._nextSightline.group.visible = false;
    this._guideInitialized = false;
    this._guidePopTimer = 0;
  }

  cancelActiveMission() {
    const hadActive = this.heist.active || this.louiesRun.active || this.challenge.active;
    this._deactivateAllMissions({ setCooldown: true });
    this.hud.updateMissionCard({ active: false });
    if (hadActive) {
      this.audio.playMissionCancel?.();
      this.hud.addChat('SYSTEM', 'Active campus mission cancelled.', true);
    }
    return hadActive;
  }

  startPumpkinHeist() {
    this._deactivateAllMissions();
    this.heist.active = true;
    this.heist.carrying = false;
    this.heist.timer = 0;
    this.heist.spotted = 0;
    this.heist.groundPumpkin.visible = true;
    this.heist.carriedPumpkin.visible = false;
    this.heist.searchlights.forEach((s) => { s.pivot.visible = true; });

    const pPos = this.player.pos;
    this._triggerBurst(pPos.x, pPos.y, pPos.z, '#ff6d00', 0.95, 0.48, 0);
    this._triggerBurst(pPos.x, pPos.y + 0.15, pPos.z, '#ffffff', 1.3, 0.62, 0.07);
    this._triggerBurst(pPos.x, pPos.y + 0.3, pPos.z, '#ff9e00', 1.65, 0.78, 0.14);

    this.hud.showBanner('1997 PRANK', 'PLANT THE PUMPKIN', 'Grab the pumpkin on Ho Plaza, then Jetpack it to McGraw Tower spire!');
    this.hud.addChat('SYSTEM', '1997 McGraw Tower Pumpkin Heist started! Dodge the CUPD searchlights!', true);
    if (this.audio.playMissionStart) this.audio.playMissionStart('heist');
    else this.audio.playChimes([392, 440, 523.25], 0.72);
  }

  startLouiesRun() {
    this._deactivateAllMissions();
    this.louiesRun.active = true;
    this.louiesRun.timer = 0;
    const pPos = this.player.pos;
    this._triggerBurst(pPos.x, pPos.y, pPos.z, '#ef3340', 0.95, 0.48, 0);
    this._triggerBurst(pPos.x, pPos.y + 0.15, pPos.z, '#ffffff', 1.3, 0.62, 0.07);
    this._triggerBurst(pPos.x, pPos.y + 0.3, pPos.z, '#B31B1B', 1.65, 0.78, 0.14);
    this.hud.showBanner('MIDNIGHT RUN', "LOUIE'S LUNCH", 'Race to Wait & Thurston across from Risley Hall before 3 AM!');
    this.hud.addChat('SYSTEM', "Louie's Lunch Midnight Run active — Cajun fries await on North Campus!", true);
    if (this.audio.playMissionStart) this.audio.playMissionStart('louies');
    else this.audio.playPickup();
  }

  startChallenge(id, { fromPad = false } = {}) {
    const cfg = CORNELL_CHALLENGES.find((c) => c.id === id);
    if (!cfg) return false;

    this._deactivateAllMissions();

    const resolvedCheckpoints = cfg.checkpoints.map((cp) => {
      const resolved = this._resolveWaypointPos(cp.x, cp.z, cp.yOffset || 0);
      return {
        label: cp.label,
        pos: new THREE.Vector3(resolved.x, resolved.y, resolved.z),
        radius: cp.radius || 11,
        isAerial: Boolean(cp.yOffset && cp.yOffset > 4),
        parShare: 0,
      };
    });

    // Fraction of the route covered at each checkpoint, used for proportional par splits
    let routeLen = 0;
    for (let i = 1; i < resolvedCheckpoints.length; i++) {
      routeLen += resolvedCheckpoints[i].pos.distanceTo(resolvedCheckpoints[i - 1].pos);
      resolvedCheckpoints[i].parShare = routeLen;
    }
    if (routeLen > 0) {
      resolvedCheckpoints.forEach((cp) => { cp.parShare /= routeLen; });
    }

    this.challenge.active = true;
    this.challenge.config = cfg;
    this.challenge.checkpoints = resolvedCheckpoints;
    this.challenge.timer = 0;
    const best = this.challengeBestTimes[cfg.id];
    const pbText = best !== undefined ? ` · PB ${best.toFixed(1)}s` : '';
    this.challenge.targetText = cfg.alertMode === 'melt' ? pbText : ` (Par ${cfg.parSec}s${pbText})`;

    // If triggered directly on the start pad (or already standing at checkpoint 0), advance immediately to checkpoint 1
    const pPos = this.player.pos;
    const cp0 = resolvedCheckpoints[0];
    const alreadyAtStart = fromPad || (cp0 && pPos.distanceTo(cp0.pos) <= cp0.radius);
    this.challenge.checkpointIdx = alreadyAtStart && resolvedCheckpoints.length > 1 ? 1 : 0;

    if (cfg.autoJetpack && this.player.mode !== 'jetpack') {
      this.player.setMode('jetpack');
      this.hud.syncModeUI('jetpack');
    }

    if (cp0) {
      this._triggerBurst(cp0.pos.x, cp0.pos.y, cp0.pos.z, '#ffd166', 1.0, 0.5, 0);
      this._triggerBurst(cp0.pos.x, cp0.pos.y + 0.15, cp0.pos.z, '#ffffff', 1.35, 0.65, 0.08);
      this._triggerBurst(cp0.pos.x, cp0.pos.y + 0.3, cp0.pos.z, '#B31B1B', 1.7, 0.8, 0.16);
    }

    this._syncChallengeBeacons();
    this.hud.showBanner('CORNELL CHALLENGE', cfg.title.toUpperCase(), cfg.shortDesc);
    this.hud.addChat(cfg.chatTag || 'CHALLENGE', `${cfg.title} started! Par time: ${cfg.parSec}s.`, true);
    if (this.audio.playMissionStart) this.audio.playMissionStart('challenge');
    else this.audio.playPickup();
    return true;
  }

  getChallengeStats() {
    const challenges = CORNELL_CHALLENGES.map((ch) => ({
      id: ch.id,
      title: ch.title,
      parSec: ch.parSec,
      bestSec: this.challengeBestTimes[ch.id] ?? null,
      completed: this.challengeBestTimes[ch.id] !== undefined,
      medal: getMedal(this.challengeBestTimes[ch.id], ch.parSec),
    }));
    return {
      activeId: this.challenge.active ? this.challenge.config?.id : null,
      completedCount: challenges.filter((c) => c.completed).length,
      totalChallenges: challenges.length,
      bestTimes: { ...this.challengeBestTimes },
      challenges,
      goldCount: challenges.filter((c) => c.medal === 'gold').length,
      badges: this._getBadges(),
      heistBestSec: this.heist.bestSec,
      louiesBestSec: this.louiesRun.bestSec,
      foundEggsCount: this.foundEggs.size,
      totalEggs: CORNELL_EASTER_EGGS.length,
    };
  }

  _formatBestDelta(prevBest, elapsed) {
    if (prevBest === null || prevBest === undefined) {
      return { label: 'FIRST RECORD!', isNewBest: true, isImprovement: false, delta: 0 };
    }
    if (elapsed < prevBest) {
      const diff = prevBest - elapsed;
      return { label: `NEW BEST! (-${diff.toFixed(1)}s)`, isNewBest: true, isImprovement: true, delta: -diff };
    }
    const diff = elapsed - prevBest;
    return { label: `BEST ${prevBest.toFixed(1)}s (+${diff.toFixed(1)}s)`, isNewBest: false, isImprovement: false, delta: diff };
  }

  _pbBannerKicker(baseKicker, pb) {
    if (pb.isImprovement) {
      return `${baseKicker} · NEW PERSONAL BEST (-${Math.abs(pb.delta).toFixed(1)}s)`;
    }
    if (pb.isNewBest) {
      return `${baseKicker} · FIRST RECORD SET`;
    }
    return baseKicker;
  }

  _recordBest(run, elapsed) {
    const res = this._formatBestDelta(run.bestSec, elapsed);
    if (res.isNewBest) {
      // A zero-length run would be rejected on reload, so floor at the display precision
      run.bestSec = Math.max(0.1, elapsed);
    }
    return res;
  }

  _announceSplit(cp, idx, total) {
    const { timer, config } = this.challenge;
    let pace = '';
    if (cp.parShare > 0) {
      const delta = config.parSec * cp.parShare - timer;
      pace = ` (${Math.abs(delta).toFixed(1)}s ${delta >= 0 ? 'ahead of' : 'behind'} par)`;
    }
    this.hud.addChat(config.chatTag || 'CHALLENGE', `Split ${idx}/${total}: ${timer.toFixed(1)}s${pace}`, true);
  }

  _syncChallengeBeacons() {
    if (!this.challenge.active) {
      this._checkpointBeacon.group.visible = false;
      this._previewRing.visible = false;
      if (this._nextSightline) this._nextSightline.group.visible = false;
      return;
    }
    const cps = this.challenge.checkpoints;
    const cur = cps[this.challenge.checkpointIdx];
    const isFinal = this.challenge.checkpointIdx === cps.length - 1;
    if (cur) {
      const cp = this._checkpointBeacon;
      const tintHex = isFinal ? FINAL_GATE_COLOR : '#ffd166';
      const beamHex = isFinal ? FINAL_GATE_COLOR : '#ffb703';
      cp.inner.material.color.set(isFinal ? FINAL_GATE_COLOR : '#ffffff');
      cp.reticleRing.material.color.set(isFinal ? FINAL_GATE_COLOR : '#ffffff');
      cp.outer.material.color.set(tintHex);
      cp.beam.material.color.set(beamHex);
      cp.crown.material.color.set(tintHex);
      cp.pulseRing.material.color.set(tintHex);
      cp.aerialGate.material.color.set(tintHex);
      cp.aerialGate.visible = Boolean(cur.isAerial);
      cp.group.position.copy(cur.pos);
      cp.group.visible = true;
    } else {
      this._checkpointBeacon.group.visible = false;
    }

    const next = cps[this.challenge.checkpointIdx + 1];
    if (next) {
      this._previewRing.position.set(next.pos.x, next.pos.y + 0.14, next.pos.z);
      this._previewRing.visible = true;
    } else {
      this._previewRing.visible = false;
    }

    if (this._nextSightline) {
      if (cur && next) {
        const dx = next.pos.x - cur.pos.x;
        const dz = next.pos.z - cur.pos.z;
        const horizDist = Math.hypot(dx, dz);
        if (horizDist > 0.5) {
          const ux = dx / horizDist;
          const uz = dz / horizDist;
          const yaw = Math.atan2(ux, uz);
          const nextIsFinal = (this.challenge.checkpointIdx + 1) === cps.length - 1;
          const sightColor = nextIsFinal ? FINAL_GATE_COLOR : '#ffd166';
          const isAerialLink = cur.isAerial || next.isAerial;
          for (let i = 0; i < this._nextSightline.chevrons.length; i++) {
            const dist = 6 + i * 4;
            const cx = cur.pos.x + ux * dist;
            const cz = cur.pos.z + uz * dist;
            const ch = this._nextSightline.chevrons[i];
            if (!isAerialLink && this._isPointInsideBuilding(cx, cz)) {
              ch.mesh.visible = false;
              continue;
            }
            const cy = isAerialLink
              ? cur.pos.y + (next.pos.y - cur.pos.y) * Math.min(1, dist / horizDist)
              : this.terrain.getHeight(cx, cz) + 0.25;
            ch.mesh.visible = true;
            ch.mesh.position.set(cx, cy, cz);
            ch.mesh.rotation.set(0, yaw, 0);
            ch.mat.color.set(sightColor);
          }
          this._nextSightline.group.visible = true;
        } else {
          this._nextSightline.group.visible = false;
        }
      } else {
        this._nextSightline.group.visible = false;
      }
    }
  }

  getActiveWaypoint() {
    if (this.heist.active) {
      if (!this.heist.carrying) {
        return { label: 'Grab Pumpkin · Ho Plaza', pos: this.heist.pickupPos, mission: true };
      }
      return { label: 'Plant Pumpkin · McGraw Spire', pos: this.heist.targetPos, mission: true };
    }
    if (this.louiesRun.active) {
      return { label: "Louie's Lunch · Wait & Thurston", pos: this.louiesRun.targetPos, mission: true };
    }
    if (this.challenge.active) {
      const cp = this.challenge.checkpoints[this.challenge.checkpointIdx];
      if (cp) {
        return { label: cp.label, pos: cp.pos, mission: true };
      }
    }
    return null;
  }

  _positionObjectiveBeacon(targetPos, t, tintHex = '#ef3340', showAerialGate = false) {
    const ob = this._objectiveBeacon;
    if (ob.tintHex !== tintHex) {
      ob.tintHex = tintHex;
      ob.outerRing.material.color.set(tintHex);
      ob.pillar.material.color.set(tintHex);
      ob.crown.material.color.set(tintHex);
      ob.pulseRing.material.color.set(tintHex);
      if (ob.aerialGate) ob.aerialGate.material.color.set(tintHex);
    }
    ob.group.visible = true;
    ob.group.position.set(targetPos.x, targetPos.y - 0.9, targetPos.z);
    const pulse = 1 + Math.sin(t * 4.0) * 0.16;
    ob.outerRing.scale.setScalar(pulse);
    ob.innerRing.rotation.z = t * 0.8;
    ob.pillar.rotation.y = -t * 0.5;
    ob.crown.rotation.y = t * 1.25;
    ob.crown.position.y = 38 + Math.sin(t * 2.2) * 0.6;
    const u = (t * 0.9) % 1;
    ob.pulseRing.scale.setScalar(0.85 + u * 0.80);
    ob.pulseRing.position.y = 0.2 + u * 4.3;
    ob.pulseRing.material.opacity = (1 - u) * 0.74;
    if (ob.aerialGate) {
      ob.aerialGate.visible = Boolean(showAerialGate);
      if (ob.aerialGate.visible) {
        const dx = this.player.pos.x - targetPos.x;
        const dz = this.player.pos.z - targetPos.z;
        ob.aerialGate.rotation.y = Math.atan2(dx, dz);
        ob.aerialGate.scale.setScalar(1 + Math.sin(t * 3.2) * 0.04);
      }
    }
  }

  _updateGuideArrow(dt, t) {
    if (!this._guideArrow) return;
    const wp = this.getActiveWaypoint();
    if (!wp || !wp.pos) {
      this._guideArrow.group.visible = false;
      this._guideInitialized = false;
      return;
    }
    const pPos = this.player.pos;
    this._guideDelta.copy(wp.pos).sub(pPos);
    const distSq = this._guideDelta.lengthSq();
    if (distSq <= 144) {
      this._guideArrow.group.visible = false;
      this._guideInitialized = false;
      return;
    }

    let tintHex = '#ffd166';
    if (this.heist.active) {
      tintHex = '#ff6d00';
    } else if (this.louiesRun.active) {
      tintHex = '#ef3340';
    } else if (this.challenge.active) {
      const isFinal = this.challenge.checkpointIdx === this.challenge.checkpoints.length - 1;
      tintHex = isFinal ? FINAL_GATE_COLOR : '#ffd166';
    }
    if (this._guideArrow.tintHex !== tintHex) {
      this._guideArrow.tintHex = tintHex;
      this._guideArrow.outerMat.color.set(tintHex);
    }

    const bob = Math.sin(t * 3.4) * 0.14;
    if (this.player.cameraMode === 'firstPerson') {
      const cy = this.player.camYaw;
      this._guideArrow.group.position.set(
        pPos.x - Math.sin(cy) * 2.8,
        pPos.y + 2.4 + bob,
        pPos.z - Math.cos(cy) * 2.8
      );
    } else {
      this._guideArrow.group.position.set(pPos.x, pPos.y + 3.4 + bob, pPos.z);
    }

    this._guideDelta.copy(wp.pos).sub(this._guideArrow.group.position);
    const horiz = Math.hypot(this._guideDelta.x, this._guideDelta.z);
    const targetYaw = Math.atan2(this._guideDelta.x, this._guideDelta.z);
    const rawPitch = -Math.atan2(this._guideDelta.y, Math.max(0.001, horiz));
    const targetPitch = rawPitch < -0.85 ? -0.85 : (rawPitch > 0.85 ? 0.85 : rawPitch);

    if (!this._guideInitialized) {
      this._guideYaw = targetYaw;
      this._guidePitch = targetPitch;
      this._guideRoll = 0;
      this._guideInitialized = true;
    } else {
      const alpha = 1 - Math.exp(-10 * dt);
      const rollAlpha = 1 - Math.exp(-8 * dt);
      const dYaw = Math.atan2(Math.sin(targetYaw - this._guideYaw), Math.cos(targetYaw - this._guideYaw));
      this._guideYaw += dYaw * alpha;
      this._guidePitch += (targetPitch - this._guidePitch) * alpha;
      const targetRoll = Math.max(-0.38, Math.min(0.38, -dYaw * 0.85));
      this._guideRoll += (targetRoll - this._guideRoll) * rollAlpha;
    }

    const dist = Math.sqrt(distSq);
    const prox = Math.max(0, Math.min(1, 1 - (dist - 12) / 55));
    let popBoost = 0;
    if (this._guidePopTimer > 0) {
      this._guidePopTimer = Math.max(0, this._guidePopTimer - dt);
      const u = this._guidePopTimer / 0.3;
      popBoost = 0.35 * u * u;
    }
    const pulseScale = (1 + prox * (0.14 + Math.sin(t * 7.5) * 0.08)) * (1 + popBoost);
    this._guideArrow.group.scale.setScalar(pulseScale);
    this._guideArrow.group.rotation.set(this._guidePitch, this._guideYaw, this._guideRoll);
    this._guideArrow.group.visible = true;
  }

  update(dt, t) {
    this._lastTime = t;
    const pPos = this.player.pos;

    // Update pooled pickup/checkpoint burst rings & victory confetti
    this._updateBursts(dt);
    this._updateConfetti(dt);

    const anyMissionActive = this.heist.active || this.louiesRun.active || this.challenge.active;

    // Animate, distance-cull & check Easter Egg collectibles
    for (const b of this.eggBeacons) {
      if (this.foundEggs.has(b.egg.id)) continue;

      const dx = pPos.x - b.worldX;
      const dz = pPos.z - b.worldZ;
      const distSq = dx * dx + dz * dz;
      const inRange = distSq <= BEACON_CULL_DIST_SQ;
      b.group.visible = inRange;
      if (!inRange) continue;

      const prox = (!anyMissionActive && distSq < 676) ? (1 - Math.sqrt(distSq) / 26) : 0;
      const phase = b.phase;
      b.spinAngle += dt * (1.85 + prox * 2.65);
      b.pulsePhase += dt * (3.2 + prox * 4.2);

      const bob = Math.sin(t * 2.6 + phase) * (0.34 + prox * 0.10);
      b.gem.position.y = 1.65 + bob;
      b.gem.rotation.y = b.spinAngle;
      if (b.collar) {
        b.collar.position.y = 1.65 + bob;
        b.collar.rotation.y = -b.spinAngle * 0.78;
      }
      b.glow.position.y = 1.65 + bob;
      const glowScale = 3.2 + prox * 1.0;
      b.glow.scale.set(glowScale, glowScale, 1);

      const pulse = 1 + Math.sin(b.pulsePhase) * (0.18 + prox * 0.16);
      b.outerRing.scale.setScalar(pulse);
      b.innerRing.rotation.z = b.spinAngle * 0.38;
      b.beam.rotation.y = -t * 0.4 + phase;

      const dy = pPos.y - b.worldY;
      if (distSq + dy * dy < 4.5 * 4.5) {
        this.foundEggs.add(b.egg.id);
        writeStorage(FOUND_EGGS_STORAGE_KEY, [...this.foundEggs]);
        b.group.visible = false;
        this._triggerBurst(b.worldX, b.worldY - 1.65, b.worldZ, '#B31B1B');
        const activeChimes = this.audio?.getActiveChimesInfo?.();
        const canFireLoreAudio = t - (this._lastLoreAudioTime ?? -Infinity) >= 0.35;
        if (Array.isArray(b.egg.chimes) && b.egg.chimes.length > 0 && this.audio?.playChimes) {
          if (!activeChimes && canFireLoreAudio) {
            this._lastLoreAudioTime = t;
            this.audio.playChimes(b.egg.chimes, 0.78, 0, b.egg.title || 'Cornell Chimes');
          } else if (canFireLoreAudio) {
            this._lastLoreAudioTime = t;
            this.audio?.playPickup?.();
          }
          if (this._chimesPad) {
            const chimeHold = Math.max(8.0, (this.audio?.getActiveChimesInfo?.()?.remainingSec || 0) + 1.5);
            this._chimesPad.cooldownUntil = Math.max(this._chimesPad.cooldownUntil, t + chimeHold);
          }
        } else if (canFireLoreAudio) {
          this._lastLoreAudioTime = t;
          this.audio?.playPickup?.();
        }
        this.hud.addChat('LORE', `Discovered: ${b.egg.title} (${this.foundEggs.size}/${CORNELL_EASTER_EGGS.length})`, true);
        const badgeNote = this._announceNewBadges();
        this.hud.showBanner('CORNELL LORE FOUND', b.egg.title.toUpperCase(), `${b.egg.lore}${badgeNote}`);
        this.hud.updateEggCount(this.foundEggs.size, CORNELL_EASTER_EGGS.length);
      }
    }

    // Interactive McGraw Chimes Concert Pad at (-22, 48)
    if (this._chimesPad) {
      const cp = this._chimesPad;
      const dx = pPos.x - cp.x;
      const dz = pPos.z - cp.z;
      const distSq = dx * dx + dz * dz;
      const visible = !anyMissionActive && distSq <= BEACON_CULL_DIST_SQ;
      cp.group.visible = visible;
      if (visible) {
        let activeChimes = this.audio?.getActiveChimesInfo?.();
        const onCooldown = t < cp.cooldownUntil && !activeChimes;
        const pulseSpeed = activeChimes ? 4.4 : (onCooldown ? 1.8 : 3.1);
        const pulseAmp = activeChimes ? 0.18 : (onCooldown ? 0.06 : 0.14);
        const pulse = 1 + Math.sin(t * pulseSpeed) * pulseAmp;
        cp.outer.scale.setScalar(pulse);
        cp.outer.material.opacity = activeChimes ? 0.86 : (onCooldown ? 0.34 : 0.68);
        cp.inner.rotation.z = t * (activeChimes ? 1.25 : 0.8);
        cp.blackRing.rotation.z = -t * (activeChimes ? 0.78 : 0.5);

        const loreAudioClear = t >= (this._lastLoreAudioTime ?? -Infinity) + 1.2;
        if (t >= cp.cooldownUntil && loreAudioClear && distSq < 4.5 * 4.5 && Math.abs(pPos.y - cp.y) < 8 && !activeChimes) {
          const returnedTitle = this.audio?.playChimes?.(undefined, 0.82);
          const startedInfo = this.audio?.getActiveChimesInfo?.();
          activeChimes = startedInfo;
          const songTitle = startedInfo?.title || returnedTitle || 'Cornell Chimes';
          const concertLock = startedInfo ? Math.max(25.0, startedInfo.durationSec + 2.0) : 25.0;
          cp.cooldownUntil = t + concertLock;
          this._triggerBurst(cp.x, cp.y, cp.z, '#ffffff');
          this.hud.addChat('CHIMES', `McGraw Tower Chimes live concert: "${songTitle}" ringing across campus!`, true);
          this.hud.showBanner('MCGRAW TOWER CHIMES', songTitle.toUpperCase(), '21 bronze bells ringing across Cayuga Lake');
        }

        // Synchronized concentric chime resonance rings during active carillon concerts, fading smoothly on cooldown
        const resTarget = activeChimes ? 1 : 0;
        const resAlpha = dt > 0 ? (1 - Math.exp(-3.2 * Math.min(dt, 0.1))) : 1;
        cp.resonanceBlend += (resTarget - cp.resonanceBlend) * resAlpha;
        if (cp.resonanceBlend < 0.004 && resTarget === 0) cp.resonanceBlend = 0;

        const resTime = activeChimes ? activeChimes.elapsedSec : t;
        const rings = cp.resonanceRings;
        if (rings) {
          const showRes = cp.resonanceBlend > 0.004;
          for (let r = 0; r < rings.length; r++) {
            const ring = rings[r];
            ring.mesh.visible = showRes;
            if (!showRes) {
              ring.mat.opacity = 0;
              continue;
            }
            const phase = (((resTime * 0.48) + r / rings.length) % 1 + 1) % 1;
            const expand = 1.0 + phase * 2.85;
            ring.mesh.scale.setScalar(expand);
            ring.mesh.position.y = 0.06 + phase * 0.44;
            ring.mat.opacity = Math.sin(phase * Math.PI) * 0.56 * cp.resonanceBlend;
          }
        }
      }
    }
    const canTriggerPad = !anyMissionActive && t >= this.challenge.cooldownUntil;
    for (const pad of this.challengePads) {
      if (anyMissionActive) {
        pad.group.visible = false;
        continue;
      }
      const dx = pPos.x - pad.x;
      const dz = pPos.z - pad.z;
      const distSq = dx * dx + dz * dz;
      const visible = distSq <= BEACON_CULL_DIST_SQ;
      pad.group.visible = visible;
      if (!visible) continue;

      const pulse = 1 + Math.sin(t * 3.0 + pad.phase) * 0.14;
      pad.outer.scale.setScalar(pulse);
      pad.inner.rotation.z = t * 0.9 + pad.phase;
      pad.beam.rotation.y = -t * 0.45 + pad.phase;

      if (canTriggerPad && distSq < 6.5 * 6.5 && Math.abs(pPos.y - pad.y) < 12) {
        this.startChallenge(pad.challenge.id, { fromPad: true });
        break;
      }
    }

    // Update 1997 McGraw Tower Pumpkin Heist
    if (this.heist.active) {
      this.heist.timer += dt;

      if (!this.heist.carrying) {
        this._positionObjectiveBeacon(this.heist.pickupPos, t, '#ff6d00', false);
        this.heist.groundPumpkin.rotation.y = t * 1.6;
        this.heist.groundPumpkin.position.y = this.heist.pickupPos.y + Math.sin(t * 3) * 0.3;
        if (pPos.distanceTo(this.heist.pickupPos) < 5.5) {
          this.heist.carrying = true;
          this.heist.groundPumpkin.visible = false;
          this.heist.carriedPumpkin.visible = true;
          this._triggerBurst(this.heist.pickupPos.x, this.heist.pickupPos.y - 1.1, this.heist.pickupPos.z, '#ff6d00');
          // Auto-switch to Jetpack Bear so the player can soar straight up McGraw Tower!
          if (this.player.mode !== 'jetpack') {
            this.player.setMode('jetpack');
            this.hud.syncModeUI('jetpack');
          }
          this.hud.showBanner('THE PUMPKIN IS YOURS', 'FLY TO MCGRAW SPIRE', 'Jetpack to the top of McGraw Tower! Stay out of the searchlights.');
          this.audio.playChimes([440, 554.37, 659.25], 0.75);
        }
      } else {
        this._positionObjectiveBeacon(this.heist.targetPos, t, '#ff6d00', true);
        this.heist.carriedPumpkin.rotation.y = t * 2.5;
        // Sweep searchlights & check detection (zero per-frame Vector3 allocations)
        let inBeam = false;
        for (const sl of this.heist.searchlights) {
          const swingX = Math.sin(t * 0.85 + sl.phase) * 0.45;
          const swingZ = Math.cos(t * 0.7 + sl.phase) * 0.45;
          sl.pivot.rotation.set(swingX, 0, swingZ);

          this._slDir.set(0, 1, 0).applyEuler(sl.pivot.rotation).normalize();
          this._slToPlayer.copy(pPos).sub(sl.basePos);
          const proj = this._slToPlayer.dot(this._slDir);
          if (proj > 4 && proj < 62) {
            this._slPerp.copy(this._slToPlayer).addScaledVector(this._slDir, -proj);
            if (this._slPerp.lengthSq() < 6.5 * 6.5) inBeam = true;
          }
        }

        if (inBeam) {
          this.heist.spotted = Math.min(100, this.heist.spotted + dt * 42);
        } else {
          this.heist.spotted = Math.max(0, this.heist.spotted - dt * 20);
        }

        if (this.heist.spotted >= 100) {
          this.heist.carrying = false;
          this.heist.spotted = 0;
          this.heist.groundPumpkin.visible = true;
          this.heist.carriedPumpkin.visible = false;
          this.hud.showBanner('BUSTED BY CUPD', 'PUMPKIN DROPPED', 'Head back to Ho Plaza and try again!');
          this.audio.playHorn();
        }

        // Check if player reached McGraw Tower Spire!
        if (pPos.distanceTo(this.heist.targetPos) < 8.0) {
          this.heist.active = false;
          this.heist.carrying = false;
          this.heist.completed = true;
          this.heist.carriedPumpkin.visible = false;
          this.heist.plantedPumpkin.visible = true;
          this.heist.searchlights.forEach((s) => { s.pivot.visible = false; });
          this._objectiveBeacon.group.visible = false;
          this._triggerBurst(this.heist.targetPos.x, this.heist.targetPos.y, this.heist.targetPos.z, '#ff6d00');
          const secs = this.heist.timer.toFixed(1);
          const pb = this._recordBest(this.heist, Number(secs));
          this._triggerFinishBurst(pPos, 'gold', pb.isImprovement, pb.isNewBest);
          this._triggerConfetti(pPos.x, pPos.y, pPos.z, 'gold', pb.isImprovement);
          writeStorage(HEIST_BEST_STORAGE_KEY, { completed: true, bestSec: this.heist.bestSec });
          this.hud.addChat('SYSTEM', `PUMPKIN PLANTED ON MCGRAW TOWER in ${secs}s (${pb.label})! Cornell Daily Sun is writing a front-page story!`, true);
          const badgeNote = this._announceNewBadges();
          this.hud.showBanner(
            this._pbBannerKicker('LEGENDARY PRANK COMPLETE', pb),
            `PLANTED IN ${secs}s`,
            `The 1997 Pumpkin now crowns McGraw Tower! Go Big Red!${pb.isNewBest ? '' : ` [${pb.label}]`}${badgeNote}`
          );
          const lead = this.audio.playFanfare?.('gold', pb.isNewBest) || 0;
          if (pb.isNewBest) this.audio.playRecordChime?.(pb.isImprovement);
          this.audio.playChimes([392, 440, 493.88, 523.25, 587.33, 659.25, 783.99], 0.76, lead * 0.85, 'McGraw Tower Victory Chimes');
          if (this._chimesPad) {
            this._chimesPad.cooldownUntil = Math.max(this._chimesPad.cooldownUntil, t + 10.0);
          }
          this._syncHeistStatus();
        }
      }

      if (this.heist.active) {
        const goalPos = this.heist.carrying ? this.heist.targetPos : this.heist.pickupPos;
        const dist = Math.round(Math.hypot(pPos.x - goalPos.x, pPos.z - goalPos.z));
        const climb = Math.round(goalPos.y - pPos.y);
        const unitText = (this.heist.carrying && climb > 6)
          ? `· ${dist}m · +${climb}m UP`
          : `· ${dist}m LEFT`;
        this.hud.updateMissionCard({
          active: true,
          kicker: 'PLANT THE PUMPKIN',
          big: `${this.heist.timer.toFixed(1)}s`,
          unit: unitText,
          sub: this.heist.spotted > 8 ? 'Spotted! Keep moving!' : (this.heist.carrying ? 'Fly to McGraw Spire · Dodge searchlights' : 'Grab the pumpkin on Ho Plaza'),
          alertPct: this.heist.spotted,
        });
      } else {
        this.hud.updateMissionCard({ active: false });
      }
    } else if (this.louiesRun.active) {
      this.louiesRun.timer += dt;
      this._positionObjectiveBeacon(this.louiesRun.targetPos, t, '#ef3340', false);
      const dist = Math.round(pPos.distanceTo(this.louiesRun.targetPos));
      if (dist < 10) {
        this.louiesRun.active = false;
        this._objectiveBeacon.group.visible = false;
        this._triggerBurst(this.louiesRun.targetPos.x, this.louiesRun.targetPos.y - 1.2, this.louiesRun.targetPos.z, '#ef3340');
        const secs = this.louiesRun.timer.toFixed(1);
        const pb = this._recordBest(this.louiesRun, Number(secs));
        const tier = pb.isNewBest ? 'gold' : 'silver';
        this._triggerFinishBurst(pPos, tier, pb.isImprovement, pb.isNewBest);
        this._triggerConfetti(pPos.x, pPos.y, pPos.z, tier, pb.isImprovement);
        writeStorage(LOUIES_BEST_STORAGE_KEY, this.louiesRun.bestSec);
        this.hud.addChat('LOUIES', `Fresh Cajun fries & chicken parm sub served in ${secs}s (${pb.label})!`, true);
        const badgeNote = this._announceNewBadges();
        this.hud.showBanner(
          this._pbBannerKicker("LOUIE'S LUNCH", pb),
          `ORDER UP IN ${secs}s`,
          `Cajun fries & milkshake secured before 3 AM!${pb.isNewBest ? '' : ` [${pb.label}]`}${badgeNote}`
        );
        this.audio.playFanfare?.(tier, pb.isNewBest);
        if (pb.isNewBest) this.audio.playRecordChime?.(pb.isImprovement);
        this.hud.updateMissionCard({ active: false });
      } else {
        this.hud.updateMissionCard({
          active: true,
          kicker: "LOUIE'S MIDNIGHT RUN",
          big: `${this.louiesRun.timer.toFixed(1)}s`,
          unit: `· ${dist}m LEFT`,
          sub: 'Race to Wait & Thurston (Risley Hall)',
          alertPct: 0,
        });
      }
    } else if (this.challenge.active) {
      this._objectiveBeacon.group.visible = false;
      this.challenge.timer += dt;
      const cfg = this.challenge.config;
      const cps = this.challenge.checkpoints;
      const cur = cps[this.challenge.checkpointIdx];

      if (cur) {
        const dx = pPos.x - cur.pos.x;
        const dz = pPos.z - cur.pos.z;
        const horizDist = Math.hypot(dx, dz);
        const fullDist = pPos.distanceTo(cur.pos);
        const hitDist = cur.isAerial ? fullDist : horizDist;

        // Animate active checkpoint, proximity surge, rising pulse ring, aerial gate & next sightline
        const isFinalGate = this.challenge.checkpointIdx === cps.length - 1;
        const lockRange = isFinalGate ? 35 : 32;
        const prox = hitDist < lockRange ? (1 - hitDist / lockRange) : 0;
        // Accumulated phases keep the pulse & reticle smooth even while rates change with distance
        this._cpPulsePhase = (this._cpPulsePhase + dt * (4.2 + prox * (isFinalGate ? 8 : 3.8))) % (Math.PI * 2);
        this._cpRingPhase = (this._cpRingPhase + dt * (0.9 + prox * (isFinalGate ? 1.1 : 0.45))) % 1;
        this._cpReticlePhase = (this._cpReticlePhase + dt * (1.35 + prox * (isFinalGate ? 4.2 : 2.6))) % (Math.PI * 2);
        const beat = Math.sin(this._cpPulsePhase);
        const pulse = 1 + beat * (0.16 + prox * 0.08);
        const cp = this._checkpointBeacon;
        cp.outer.scale.setScalar(pulse);
        cp.outer.material.opacity = 0.72 + prox * 0.20;
        cp.inner.rotation.z = t * 1.1;
        cp.reticleRing.rotation.y = -this._cpReticlePhase;
        cp.reticleRing.scale.setScalar(1.06 - prox * 0.24);
        cp.reticleRing.material.opacity = 0.62 + prox * 0.34;
        cp.beam.rotation.y = -t * 0.6;
        cp.crown.rotation.y = t * 1.2;
        cp.crown.position.y = CHECKPOINT_CROWN_Y + Math.sin(t * 2.2) * 0.6;

        cp.crown.scale.setScalar(isFinalGate ? 1.4 + beat * (0.1 + prox * 0.12) : 1);
        cp.crown.material.opacity = isFinalGate ? 0.9 + beat * 0.1 : 0.82;
        cp.beam.material.opacity = isFinalGate ? 0.6 + beat * 0.08 + prox * 0.15 : 0.45;

        const u = this._cpRingPhase;
        const fadeIn = u < 0.12 ? (u / 0.12) : 1;
        const smoothIn = fadeIn * fadeIn * (3 - 2 * fadeIn);
        cp.pulseRing.scale.setScalar(0.85 + u * 0.80);
        cp.pulseRing.position.y = 0.2 + u * 4.3;
        cp.pulseRing.material.opacity = smoothIn * (1 - u) * (0.72 + prox * 0.20);

        if (cp.aerialGate.visible) {
          cp.aerialGate.rotation.y = Math.atan2(dx, dz);
          cp.aerialGate.scale.setScalar(1 + Math.sin(t * 3.2) * 0.04);
        }

        if (this._previewRing.visible) {
          this._previewRing.rotation.z = -t * 0.5;
        }
        if (this._nextSightline && this._nextSightline.group.visible) {
          for (let i = 0; i < this._nextSightline.chevrons.length; i++) {
            const ch = this._nextSightline.chevrons[i];
            const wave = 0.5 + 0.5 * Math.sin(t * 5.2 - i * 1.15);
            ch.mat.opacity = 0.18 + wave * 0.68;
            const s = 0.92 + wave * 0.16;
            ch.mesh.scale.set(s, 1, s);
          }
        }

        if (hitDist < cur.radius && (!cur.isAerial || Math.abs(pPos.y - cur.pos.y) < cur.radius + 4)) {
          const aheadOfPar = cur.parShare > 0 ? (this.challenge.timer <= cfg.parSec * cur.parShare) : null;
          this._triggerCheckpointBurst(cur.pos, aheadOfPar);
          this._guidePopTimer = 0.3;
          this.challenge.checkpointIdx++;

          if (this.challenge.checkpointIdx >= cps.length) {
            // Challenge completed!
            const elapsed = Number(this.challenge.timer.toFixed(1));
            const prevBest = this.challengeBestTimes[cfg.id];
            const pb = this._formatBestDelta(prevBest, elapsed);
            if (pb.isNewBest) {
              this.challengeBestTimes[cfg.id] = Math.max(0.1, elapsed);
              this._saveChallengeBests();
            }
            this._syncPadVisuals();
            const medal = getMedal(elapsed, cfg.parSec) || 'bronze';
            const medalNote = MEDAL_LABELS[medal];
            const beatPar = elapsed <= cfg.parSec;
            const parNote = beatPar ? `PAR ${cfg.parSec}s BEATEN` : `PAR ${cfg.parSec}s`;
            const pbNote = ` · ${pb.label}`;

            this._triggerBurst(pPos.x, pPos.y + 0.6, pPos.z, '#ffffff', 2.2, 0.12);
            this._triggerFinishBurst(pPos, medal, pb.isImprovement, pb.isNewBest);
            this._triggerConfetti(pPos.x, pPos.y, pPos.z, medal, pb.isImprovement);
            this._deactivateAllMissions({ setCooldown: true });
            this.hud.updateMissionCard({ active: false });
            this.hud.addChat(
              cfg.chatTag || 'CHALLENGE',
              `${cfg.title} finished in ${elapsed.toFixed(1)}s (${medalNote} · ${parNote}${pbNote})!`,
              true
            );
            const badgeNote = this._announceNewBadges();
            this.hud.showBanner(
              this._pbBannerKicker(`${cfg.kicker} COMPLETE`, pb),
              `${cfg.victoryTitle} (${elapsed.toFixed(1)}s)`,
              `${cfg.victoryLore} [${medalNote} · ${parNote}${pb.isNewBest ? '' : pbNote}]${badgeNote}`,
              5200
            );
            const lead = this.audio.playFanfare?.(medal, pb.isNewBest) || 0;
            if (pb.isNewBest) this.audio.playRecordChime?.(pb.isImprovement);
            this.audio.playChimes(cfg.chimes || [392, 440, 523.25, 659.25], 0.76, lead * 0.85, cfg.victoryTitle || 'Cornell Chimes');
            if (this._chimesPad) {
              this._chimesPad.cooldownUntil = Math.max(this._chimesPad.cooldownUntil, t + 10.0);
            }
            return;
          }

          this._announceSplit(cur, this.challenge.checkpointIdx, cps.length);

          // Advance to next checkpoint
          this._syncChallengeBeacons();
          this.audio.playCheckpoint?.(this.challenge.checkpointIdx, aheadOfPar, this.challenge.checkpointIdx === cps.length - 1, cps.length);
          const nextCp = cps[this.challenge.checkpointIdx];
          if (cfg.autoJetpack && nextCp?.isAerial && this.player.mode !== 'jetpack') {
            this.player.setMode('jetpack');
            this.hud.syncModeUI('jetpack');
          }
        }

        const activeCp = cps[this.challenge.checkpointIdx];
        const done = this.challenge.checkpointIdx;
        const total = cps.length;
        const remainingDist = activeCp
          ? Math.round(activeCp.isAerial ? pPos.distanceTo(activeCp.pos) : Math.hypot(pPos.x - activeCp.pos.x, pPos.z - activeCp.pos.z))
          : 0;
        const alertPct = Math.min(100, (this.challenge.timer / cfg.parSec) * 100);
        const dy = activeCp ? (activeCp.pos.y - pPos.y) : 0;
        const climbCue = (activeCp?.isAerial && dy > 6) ? ` · ↑ +${Math.round(dy)}m` : '';
        let paceCue = '';
        if (done > 0 && activeCp) {
          const prevCp = cps[done - 1];
          const segLen = prevCp ? Math.max(1, prevCp.pos.distanceTo(activeCp.pos)) : 1;
          const segFrac = prevCp ? Math.max(0, Math.min(1, 1 - remainingDist / segLen)) : 0;
          const liveShare = prevCp
            ? prevCp.parShare + (activeCp.parShare - prevCp.parShare) * segFrac
            : activeCp.parShare;
          if (liveShare > 0.02) {
            const parDelta = cfg.parSec * liveShare - this.challenge.timer;
            const absDelta = Math.abs(parDelta).toFixed(1);
            paceCue = ` · ${absDelta}s ${parDelta >= 0 ? 'ahead' : 'behind'} par`;
          }
        }
        const subText = cfg.alertMode === 'melt'
          ? (alertPct >= 100
              ? `Cone melted! Still reach ${activeCp?.label || 'Ho Plaza'}${climbCue}`
              : `Cone melt: ${Math.round(alertPct)}% · Next: ${activeCp?.label || ''}${this.challenge.targetText}${climbCue}${paceCue}`)
          : `Next: ${activeCp?.label || ''}${this.challenge.targetText}${climbCue}${paceCue}`;

        this.hud.updateMissionCard({
          active: true,
          kicker: cfg.kicker,
          big: `${this.challenge.timer.toFixed(1)}s`,
          unit: `· ${done}/${total} · ${remainingDist}m LEFT`,
          sub: subText,
          alertPct,
        });
      }
    } else {
      this._objectiveBeacon.group.visible = false;
      this._checkpointBeacon.group.visible = false;
      this._previewRing.visible = false;
      if (this._nextSightline) this._nextSightline.group.visible = false;
      this.hud.updateMissionCard({ active: false });
    }

    this._updateGuideArrow(dt, t);
  }
}
