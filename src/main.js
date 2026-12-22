import * as THREE from 'three';
import './style.css';
import { CampusTerrain } from './world/terrain.js';
import { CampusBuilder } from './world/campusBuilder.js';
import { WeatherSystem } from './systems/weather.js';
import { AudioEngine } from './systems/audio.js';
import { PlayerController } from './entities/player.js';
import { MinigameManager } from './systems/minigames.js';
import { CampusHUD } from './ui/hud.js';

import { buildRegion as buildCentralCampus } from './world/regions/centralCampus.js';
import { buildRegion as buildNorthCampus } from './world/regions/northCampus.js';
import { buildRegion as buildEngQuad } from './world/regions/engQuad.js';
import { buildRegion as buildAgQuadAthletics } from './world/regions/agQuadAthletics.js';
import { buildRegion as buildWestCollegetown } from './world/regions/westCollegetown.js';
import { buildStreetscape } from './world/streetscape.js';
import { buildAllSectors, getSectorBuildingOverrides, updateSectorVisibility } from './world/sectors/index.js';
import { optimizeStaticGroup, freezeStaticTransforms, markAnimatedObjects } from './world/optimizer.js';

function makeSignTexture(text, bg = '#B31B1B', fg = '#FFFFFF', w = 512, h = 128) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  ctx.fillStyle = fg;
  ctx.font = `700 ${Math.round(h * 0.36)}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const QUALITY_PRESETS = {
  high: { dprCap: 1.75, cameraFar: 1450, shadowMoveDistSq: 4.0, sectorCullInterval: 6 },
  med: { dprCap: 1.25, cameraFar: 1400, shadowMoveDistSq: 4.0, sectorCullInterval: 6 },
  eco: { dprCap: 1.0, cameraFar: 1320, shadowMoveDistSq: 9.0, sectorCullInterval: 10 },
};

function normalizeQualityTier(tier) {
  if (typeof tier !== 'string') return null;
  const t = tier.trim().toLowerCase();
  if (t === 'high' || t === 'ultra') return 'high';
  if (t === 'med' || t === 'medium' || t === 'default') return 'med';
  if (t === 'eco' || t === 'low') return 'eco';
  return null;
}

function setBootProgress(pct, msg) {
  const bar = document.getElementById('boot-bar');
  const st = document.getElementById('boot-status');
  if (bar) bar.style.width = `${pct}%`;
  if (st) st.textContent = `${msg} ${pct}%`;
}

async function init() {
  setBootProgress(15, 'Loading 1:1 Cornell OSM, USGS elevation & 233-building catalog...');
  const [campusResp, catalogResp] = await Promise.all([
    fetch('./data/cornell_campus.json'),
    fetch('./data/building_catalog.json').catch(() => null),
  ]);
  if (!campusResp.ok) throw new Error(`Failed to load campus data (HTTP ${campusResp.status})`);
  const campusData = await campusResp.json();
  const buildingCatalog = (catalogResp && catalogResp.ok) ? await catalogResp.json() : {};
  const sectorOverrides = getSectorBuildingOverrides();
  for (const [bName, bSpec] of Object.entries(sectorOverrides)) {
    buildingCatalog[bName] = { ...(buildingCatalog[bName] || {}), ...bSpec };
  }

  let qualityTier = 'med';
  let activeQuality = QUALITY_PRESETS[qualityTier];

  setBootProgress(35, 'Sculpting Libe Slope, Fall Creek & Beebe Lake...');
  const canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, activeQuality.dprCap));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.4, activeQuality.cameraFar);

  const terrain = new CampusTerrain(campusData.terrain, campusData.waters);
  if (terrain.terrainMesh) terrain.terrainMesh.userData.noBatch = true;
  optimizeStaticGroup(terrain.group, { shadowRadiusThreshold: 9999, chunkSize: 320 });
  freezeStaticTransforms(terrain.group);
  scene.add(terrain.group);

  setBootProgress(58, 'Constructing 710 architectural Cornell buildings & 1,539 roads...');
  const campus = new CampusBuilder(campusData, terrain, buildingCatalog);
  optimizeStaticGroup(campus.group, { shadowRadiusThreshold: 8.5, chunkSize: 360 });
  freezeStaticTransforms(campus.group);
  scene.add(campus.group);

  const weather = new WeatherSystem(scene, terrain, campus);
  if (typeof weather.initEnvironment === 'function') weather.initEnvironment(renderer);
  const audio = new AudioEngine();

  setBootProgress(78, 'Assembling Cornell landmarks & Easter eggs...');
  const animatables = [];
  const anchors = {};
  const ctx = {
    scene,
    getHeight: (x, z) => terrain.getHeight(x, z),
    makeSignTexture,
    animatables,
    nightLights: weather.nightLights,
  };

  const builders = [
    buildCentralCampus,
    buildNorthCampus,
    buildEngQuad,
    buildAgQuadAthletics,
    buildWestCollegetown,
    buildStreetscape,
    buildAllSectors,
  ];
  const regionGroups = [];
  let streetscapeGroup = null;
  for (const fn of builders) {
    try {
      const res = fn(ctx);
      if (res?.group) {
        if (fn === buildStreetscape) {
          optimizeStaticGroup(res.group, { shadowRadiusThreshold: 5.5, chunkSize: 240 });
          freezeStaticTransforms(res.group);
          streetscapeGroup = res.group;
        } else if (fn !== buildAllSectors) {
          regionGroups.push(res.group);
        }
        if (!res.group.parent) scene.add(res.group);
      }
      if (res?.anchors) Object.assign(anchors, res.anchors);
    } catch (err) {
      console.error('Region build error:', err);
    }
  }
  // Automatically detect every animated mesh across all 5 landmark regions, then batch all static landmark geometry
  markAnimatedObjects(regionGroups, animatables);
  for (const rg of regionGroups) {
    optimizeStaticGroup(rg, { shadowRadiusThreshold: 5.5 });
    freezeStaticTransforms(rg);
  }
  weather.apply();

  setBootProgress(92, 'Waking Touchdown the Bear & Jetpack...');
  const player = new PlayerController(scene, camera, terrain, audio);

  let minigames = null;
  const hud = new CampusHUD({
    campusData,
    player,
    weather,
    audio,
    onStartPumpkin: () => minigames?.startPumpkinHeist(),
    onStartLouies: () => minigames?.startLouiesRun(),
  });

  minigames = new MinigameManager(scene, terrain, player, hud, audio, anchors);
  hud.setFoundEggsRef(minigames.foundEggs);

  const setQuality = (tier) => {
    const norm = normalizeQualityTier(tier);
    if (!norm) return qualityTier;
    qualityTier = norm;
    activeQuality = QUALITY_PRESETS[norm];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, activeQuality.dprCap));
    camera.far = activeQuality.cameraFar;
    camera.updateProjectionMatrix();
    if (typeof weather.setQualityTier === 'function') {
      weather.setQualityTier(norm);
    }
    renderer.shadowMap.needsUpdate = true;
    return qualityTier;
  };

  const getQuality = () => qualityTier;

  const getOptimizerSummary = () => {
    const groups = [terrain.group, campus.group, streetscapeGroup, ...regionGroups].filter(Boolean);
    const totals = { inputMeshes: 0, outputMeshes: 0, prunedShadowCasters: 0, shadowCasters: 0 };
    for (const g of groups) {
      const st = g.userData?.optimizerStats;
      if (!st) continue;
      totals.inputMeshes += st.inputMeshes || 0;
      totals.outputMeshes += st.outputMeshes || 0;
      totals.prunedShadowCasters += st.prunedShadowCasters || 0;
      totals.shadowCasters += st.shadowCasters || 0;
    }
    return totals;
  };

  // Expose debug & perf hook for inspection
  window.__CORNELL__ = {
    player,
    weather,
    minigames,
    hud,
    terrain,
    anchors,
    renderer,
    scene,
    ready: true,
    setQuality,
    getQuality,
    getStats: () => ({
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      quality: qualityTier,
      pixelRatio: renderer.getPixelRatio(),
      shadowMapSize: weather.sun?.shadow?.mapSize?.x || 0,
      optimizer: getOptimizerSummary(),
    }),
  };

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, activeQuality.dprCap));
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  setBootProgress(100, 'Far Above Cayuga\'s Waters!');
  setTimeout(() => {
    document.getElementById('boot')?.classList.add('hidden');
    hud.showBanner('ENTERING', 'CORNELL UNIVERSITY', 'Ithaca, New York · 1:1 Interactive 3D Campus', 4500);
  }, 320);

  let lastFrameMs = null;
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) lastFrameMs = null;
  });
  const perfInfo = { dt: 0, renderer };
  let elapsed = 0;
  let frameCount = 0;
  let lastShadowX = Infinity;
  let lastShadowZ = Infinity;
  let lastTimePreset = weather.timePreset;
  let lastWeather = weather.weather;
  updateSectorVisibility(player.pos);

  function animate() {
    requestAnimationFrame(animate);
    const nowMs = performance.now();
    const rawDt = lastFrameMs === null ? 0 : Math.max(0, (nowMs - lastFrameMs) / 1000);
    lastFrameMs = nowMs;
    const dt = Math.min(0.05, rawDt);
    elapsed += dt;
    frameCount++;

    player.update(dt, elapsed);
    weather.update(dt, player.pos, elapsed);
    minigames.update(dt, elapsed);

    // Spatial distance culling on all 55 batched sector groups (cadence scaled by quality tier)
    if (frameCount % activeQuality.sectorCullInterval === 0) {
      updateSectorVisibility(player.pos);
    }

    // Smart shadow-map updates: only re-rasterize shadows when player/sun moves or time/weather changes
    const dxS = player.pos.x - lastShadowX;
    const dzS = player.pos.z - lastShadowZ;
    if (
      dxS * dxS + dzS * dzS > activeQuality.shadowMoveDistSq ||
      weather.timePreset !== lastTimePreset ||
      weather.weather !== lastWeather ||
      frameCount <= 3
    ) {
      renderer.shadowMap.needsUpdate = true;
      lastShadowX = player.pos.x;
      lastShadowZ = player.pos.z;
      lastTimePreset = weather.timePreset;
      lastWeather = weather.weather;
    }

    const wState = weather.getState();
    for (let i = 0; i < animatables.length; i++) {
      const a = animatables[i];
      if (typeof a.update === 'function') a.update(elapsed, dt, wState);
    }

    // Unclamped frame delta so the telemetry badge can report real FPS below 20
    perfInfo.dt = rawDt;
    hud.update(camera, minigames.getActiveWaypoint(), perfInfo);
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}

init().catch((err) => {
  console.error('Cornell Simulator boot failed:', err);
  const st = document.getElementById('boot-status');
  if (st) st.textContent = `Error: ${err.message}`;
});
