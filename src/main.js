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
import { optimizeStaticGroup, freezeStaticTransforms } from './world/optimizer.js';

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

function setBootProgress(pct, msg) {
  const bar = document.getElementById('boot-bar');
  const st = document.getElementById('boot-status');
  if (bar) bar.style.width = `${pct}%`;
  if (st) st.textContent = `${msg} ${pct}%`;
}

async function init() {
  setBootProgress(15, 'Loading 1:1 Cornell OSM, USGS elevation & 233-building catalog...');
  const [campusResp, catalogResp] = await Promise.all([
    fetch('/data/cornell_campus.json'),
    fetch('/data/building_catalog.json').catch(() => null),
  ]);
  const campusData = await campusResp.json();
  const buildingCatalog = (catalogResp && catalogResp.ok) ? await catalogResp.json() : {};
  const sectorOverrides = getSectorBuildingOverrides();
  for (const [bName, bSpec] of Object.entries(sectorOverrides)) {
    buildingCatalog[bName] = { ...(buildingCatalog[bName] || {}), ...bSpec };
  }

  setBootProgress(35, 'Sculpting Libe Slope, Fall Creek & Beebe Lake...');
  const canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.4, 2000);

  const terrain = new CampusTerrain(campusData.terrain, campusData.waters);
  freezeStaticTransforms(terrain.group);
  scene.add(terrain.group);

  setBootProgress(58, 'Constructing 710 architectural Cornell buildings & 1,539 roads...');
  const campus = new CampusBuilder(campusData, terrain, buildingCatalog);
  freezeStaticTransforms(campus.group);
  scene.add(campus.group);

  const weather = new WeatherSystem(scene, terrain, campus);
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
  for (const fn of builders) {
    try {
      const res = fn(ctx);
      if (res?.group) {
        if (fn === buildStreetscape) {
          optimizeStaticGroup(res.group, { shadowRadiusThreshold: 4.0 });
        }
        if (!res.group.parent) scene.add(res.group);
      }
      if (res?.anchors) Object.assign(anchors, res.anchors);
    } catch (err) {
      console.error('Region build error:', err);
    }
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

  // Expose debug hook for testing/inspection
  window.__CORNELL__ = { player, weather, minigames, hud, terrain, anchors };

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  setBootProgress(100, 'Far Above Cayuga\'s Waters!');
  setTimeout(() => {
    document.getElementById('boot')?.classList.add('hidden');
    hud.showBanner('ENTERING', 'CORNELL UNIVERSITY', 'Ithaca, New York · 1:1 Interactive 3D Campus', 4500);
  }, 320);

  const clock = new THREE.Clock();
  let elapsed = 0;
  let frameCount = 0;
  let lastShadowX = Infinity;
  let lastShadowZ = Infinity;
  let lastTimePreset = weather.timePreset;
  updateSectorVisibility(player.pos);

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    elapsed += dt;
    frameCount++;

    player.update(dt, elapsed);
    weather.update(dt, player.pos, elapsed);
    minigames.update(dt, elapsed);

    // Spatial distance culling on all 55 batched sector groups (throttled every 6 frames)
    if (frameCount % 6 === 0) {
      updateSectorVisibility(player.pos);
    }

    // Smart shadow-map updates: only re-rasterize shadows when player/sun actually moves or time changes
    const dxS = player.pos.x - lastShadowX;
    const dzS = player.pos.z - lastShadowZ;
    if (dxS * dxS + dzS * dzS > 0.36 || weather.timePreset !== lastTimePreset || frameCount <= 3) {
      renderer.shadowMap.needsUpdate = true;
      lastShadowX = player.pos.x;
      lastShadowZ = player.pos.z;
      lastTimePreset = weather.timePreset;
    }

    const wState = weather.getState();
    for (let i = 0; i < animatables.length; i++) {
      const a = animatables[i];
      if (typeof a.update === 'function') a.update(elapsed, dt, wState);
    }

    hud.update(camera, minigames.getActiveWaypoint());
    renderer.render(scene, camera);
  }

  animate();
}

init().catch((err) => {
  console.error('Cornell Simulator boot failed:', err);
  const st = document.getElementById('boot-status');
  if (st) st.textContent = `Error: ${err.message}`;
});
