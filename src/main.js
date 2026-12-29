import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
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
import { optimizeStaticGroup, freezeStaticTransforms, markAnimatedObjects, createDistanceCuller } from './world/optimizer.js';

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
  high: { dprCap: 1.75, dprMin: 1.0, cameraFar: 1450, shadowMoveDistSq: 4.0, sectorCullInterval: 6, postFx: true, bloomScale: 1.0, bloomResScale: 0.75, detailCullScale: 1.2, msaaSamples: 4 },
  med: { dprCap: 1.25, dprMin: 0.85, cameraFar: 1400, shadowMoveDistSq: 4.0, sectorCullInterval: 6, postFx: true, bloomScale: 0.78, bloomResScale: 0.50, detailCullScale: 1.0, msaaSamples: 0 },
  eco: { dprCap: 1.0, dprMin: 0.75, cameraFar: 1320, shadowMoveDistSq: 9.0, sectorCullInterval: 10, postFx: false, bloomScale: 0.0, bloomResScale: 0.0, detailCullScale: 0.72, msaaSamples: 0 },
};

// Adaptive DPR sweep guard: transient cull/draw-call bursts during fast camera turns must not count as sustained load
const SWEEP_ENTER_RAD_PER_SEC = 1.3;
const SWEEP_EXIT_RAD_PER_SEC = 0.7;
const SWEEP_SETTLE_MS = 520;
const SWEEP_HIGH_FRAME_WEIGHT = 0.25; // damped, not paused, so real load is still caught if the camera never rests
const SWEEP_EMA_MAX_RISE_MS = 10;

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

  const quantizeDpr = (v) => Math.round(v * 100) / 100;
  const getDprMax = () => quantizeDpr(Math.min(window.devicePixelRatio || 1, activeQuality.dprCap));
  const getDprMin = () => quantizeDpr(Math.min(activeQuality.dprMin, getDprMax()));
  let adaptiveDprEnabled = true;
  let adaptiveDpr = getDprMax();
  let adaptiveDprEmaMs = 0;
  let adaptiveDprHighFrames = 0;
  let adaptiveDprLowFrames = 0;
  let adaptiveDprLastChangeMs = -Infinity;
  let adaptiveDprAdjustments = 0;
  const prevCamQuat = new THREE.Quaternion();
  let prevCamQuatValid = false;
  let prevCamIntervalMs = 0;
  let cameraSweeping = false;
  let cameraSweepRadPerSec = 0;
  let cameraSweepHoldUntilMs = -Infinity;
  let cameraSweepHoldActive = false;
  let cameraSweepHoldCount = 0;

  setBootProgress(35, 'Sculpting Libe Slope, Fall Creek & Beebe Lake...');
  const canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(adaptiveDpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.info.autoReset = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.4, activeQuality.cameraFar);

  const terrain = new CampusTerrain(campusData.terrain, campusData.waters);
  if (terrain.terrainMesh) terrain.terrainMesh.userData.noBatch = true;
  optimizeStaticGroup(terrain.group, { shadowRadiusThreshold: 9999, chunkSize: 320 });
  freezeStaticTransforms(terrain.group);
  scene.add(terrain.group);

  setBootProgress(58, 'Constructing 710 architectural Cornell buildings & 1,539 roads...');
  const campus = new CampusBuilder(campusData, terrain, buildingCatalog);
  if (campus._detailMats?.roofFlash) campus._detailMats.roofFlash.userData.noBake = true;
  optimizeStaticGroup(campus.group, { shadowRadiusThreshold: 8.5, chunkSize: 360 });
  freezeStaticTransforms(campus.group);
  scene.add(campus.group);

  const weather = new WeatherSystem(scene, terrain, campus);
  if (typeof weather.initEnvironment === 'function') weather.initEnvironment(renderer);
  // Release GPU objects while their own context is current; deleting them after restore is a GL error
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    weather.releaseEnvironment();
    disposePostFx();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    weather.rebuildEnvironment();
    renderer.shadowMap.needsUpdate = true;
    syncPostFx();
  });

  // HDR post-processing: RenderPass (linear) -> UnrealBloomPass -> OutputPass (ACES + sRGB, applied once).
  // renderer.toneMapping stays on so direct renderer.render() calls (eco tier, Photo Mode) are tonemapped too.
  let composer = null;
  let bloomPass = null;
  let outputPass = null;
  let postFxTarget = null;
  let postFxSamples = -1;
  let postFxEnabled = true;
  const postFxSize = new THREE.Vector2();

  const isPostFxActive = () => postFxEnabled && activeQuality.postFx && composer !== null;

  const createPostFxTarget = (width, height, samples) => {
    const gl = renderer.getContext();
    const attempts = [
      { type: THREE.HalfFloatType, samples },
      { type: THREE.HalfFloatType, samples: 0 },
      { type: THREE.UnsignedByteType, samples: 0 },
    ];
    for (const options of attempts) {
      const target = new THREE.WebGLRenderTarget(width, height, options);
      target.texture.name = 'PostFx.hdr';
      renderer.setRenderTarget(target);
      const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      renderer.setRenderTarget(null);
      if (complete) return target;
      target.dispose();
    }
    return null;
  };

  const disposePostFx = () => {
    if (composer) {
      for (let i = 0; i < composer.passes.length; i++) {
        const pass = composer.passes[i];
        if (pass && pass !== bloomPass && pass !== outputPass && typeof pass.dispose === 'function') {
          pass.dispose();
        }
      }
      composer.dispose();
    }
    bloomPass?.materialHighPassFilter?.dispose(); // not covered by UnrealBloomPass.dispose()
    bloomPass?.dispose();
    outputPass?.dispose();
    postFxTarget?.dispose();
    composer = null;
    bloomPass = null;
    outputPass = null;
    postFxTarget = null;
    postFxSamples = -1;
  };

  const resizePostFx = () => {
    if (!composer) return;
    const dpr = renderer.getPixelRatio();
    renderer.getSize(postFxSize);
    const { x: width, y: height } = postFxSize;
    composer.setPixelRatio(dpr);
    composer.setSize(width, height);
    const resScale = activeQuality.bloomResScale > 0 ? activeQuality.bloomResScale : 1.0;
    const bloomW = Math.max(32, Math.floor(width * dpr * resScale));
    const bloomH = Math.max(32, Math.floor(height * dpr * resScale));
    bloomPass.setSize(bloomW, bloomH);
    bloomPass.resolution.set(bloomW, bloomH);
  };

  const createPostFxPipeline = () => {
    renderer.getSize(postFxSize);
    const width = Math.max(1, postFxSize.x);
    const height = Math.max(1, postFxSize.y);
    postFxTarget = createPostFxTarget(width, height, activeQuality.msaaSamples);
    if (!postFxTarget) return;
    postFxSamples = activeQuality.msaaSamples;
    composer = new EffectComposer(renderer, postFxTarget);
    bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.18, 0.42, 0.94);
    if (postFxTarget.texture.type !== THREE.HalfFloatType) {
      for (const rt of [bloomPass.renderTargetBright, ...bloomPass.renderTargetsHorizontal, ...bloomPass.renderTargetsVertical]) {
        rt.texture.type = postFxTarget.texture.type;
      }
    }
    // Bloom only the energy above the threshold with a smooth quadratic soft-knee ramp (avoids harsh sky/horizon clipping);
    // the !(peak > ...) check and clamp(c, 0.0, 8.0) stop NaN/Inf pixels from blurring across the screen.
    bloomPass.materialHighPassFilter.fragmentShader = `
      uniform sampler2D tDiffuse;
      uniform float luminosityThreshold;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        float peak = max(c.r, max(c.g, c.b));
        const float knee = 0.08;
        float threshold = max(luminosityThreshold, 0.0);
        if (!(peak > max(threshold - knee, 0.0))) {
          gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
          return;
        }
        c = clamp(c, 0.0, 8.0);
        float v = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float soft = clamp(v - threshold + knee, 0.0, 2.0 * knee);
        soft = (soft * soft) / (4.0 * knee + 1e-4);
        float contrib = max(soft, v - threshold);
        gl_FragColor = vec4(c * (contrib / max(v, 1e-4)), 1.0);
      }
    `;
    outputPass = new OutputPass();
    outputPass.needsSwap = false; // final pass: keeps the composer's second buffer from ever being allocated
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(bloomPass);
    composer.addPass(outputPass);
    resizePostFx();
  };

  // Bring the pipeline in line with the active tier, toggle, viewport and DPR
  const syncPostFx = () => {
    if (renderer.getContext().isContextLost()) return; // rebuilt on webglcontextrestored
    if (!postFxEnabled || !activeQuality.postFx) {
      disposePostFx();
    } else if (!composer || postFxSamples !== activeQuality.msaaSamples) {
      disposePostFx();
      createPostFxPipeline();
    } else {
      resizePostFx();
    }
  };

  const setPostFxEnabled = (enabled) => {
    postFxEnabled = Boolean(enabled);
    syncPostFx();
    return postFxEnabled;
  };
  const isPostFxEnabled = () => postFxEnabled;

  window.addEventListener('pagehide', disposePostFx);
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) syncPostFx();
  });
  syncPostFx();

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

  const runtimeErrors = [];
  const builders = [
    ['centralCampus', buildCentralCampus],
    ['northCampus', buildNorthCampus],
    ['engQuad', buildEngQuad],
    ['agQuadAthletics', buildAgQuadAthletics],
    ['westCollegetown', buildWestCollegetown],
    ['streetscape', buildStreetscape],
    ['sectors', buildAllSectors],
  ];
  const regionGroups = [];
  let streetscapeGroup = null;
  for (const [regionName, fn] of builders) {
    try {
      const res = fn(ctx);
      if (res?.group) {
        if (fn === buildStreetscape) {
          weather._syncNightEmitters?.();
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
      console.error(`Region build error (${regionName}):`, err);
      runtimeErrors.push({ region: regionName, message: err?.message || String(err) });
    }
  }
  // Automatically detect every animated mesh across all 5 landmark regions, then batch all static landmark geometry
  weather._syncNightEmitters?.();
  markAnimatedObjects(regionGroups, animatables);
  for (const rg of regionGroups) {
    optimizeStaticGroup(rg, { shadowRadiusThreshold: 5.5 });
    freezeStaticTransforms(rg);
  }
  const distanceCuller = createDistanceCuller([streetscapeGroup, ...regionGroups]);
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

  const applyAdaptiveDpr = (nextDpr, countAdjustment = false) => {
    const maxDpr = getDprMax();
    const minDpr = getDprMin();
    const clamped = quantizeDpr(THREE.MathUtils.clamp(nextDpr, minDpr, maxDpr));
    adaptiveDpr = clamped;
    if (Math.abs(renderer.getPixelRatio() - clamped) > 0.001) {
      renderer.setPixelRatio(clamped);
      resizePostFx();
      if (countAdjustment) adaptiveDprAdjustments++;
      return true;
    }
    return false;
  };

  const resetCameraSweep = () => {
    prevCamQuatValid = false;
    prevCamIntervalMs = 0;
    cameraSweeping = false;
    cameraSweepRadPerSec = 0;
    cameraSweepHoldUntilMs = -Infinity;
    cameraSweepHoldActive = false;
  };

  // Runs before the camera moves this frame, so the measured turn is the one rendered during rawFrameMs.
  // That turn was simulated with the previous frame's interval, hence prevCamIntervalMs.
  const updateCameraSweep = (nowMs, rawFrameMs) => {
    const q = camera.quaternion;
    const intervalMs = prevCamIntervalMs;
    prevCamIntervalMs = rawFrameMs;
    if (prevCamQuatValid && intervalMs > 0) {
      const angle = 2 * Math.acos(Math.min(1, Math.abs(prevCamQuat.dot(q))));
      cameraSweepRadPerSec = Number.isFinite(angle) ? angle / (Math.max(intervalMs, 4) / 1000) : 0;
      cameraSweeping = cameraSweepRadPerSec > (cameraSweeping ? SWEEP_EXIT_RAD_PER_SEC : SWEEP_ENTER_RAD_PER_SEC);
      if (cameraSweeping) cameraSweepHoldUntilMs = nowMs + SWEEP_SETTLE_MS;
    }
    prevCamQuat.copy(q);
    prevCamQuatValid = true;
    const holdActive = nowMs < cameraSweepHoldUntilMs;
    if (holdActive && !cameraSweepHoldActive) cameraSweepHoldCount++;
    cameraSweepHoldActive = holdActive;
  };

  const resetAdaptiveDpr = () => {
    adaptiveDpr = getDprMax();
    adaptiveDprEmaMs = 0;
    adaptiveDprHighFrames = 0;
    adaptiveDprLowFrames = 0;
    adaptiveDprLastChangeMs = -Infinity;
    resetCameraSweep();
  };

  const setAdaptiveDprEnabled = (enabled) => {
    adaptiveDprEnabled = Boolean(enabled);
    adaptiveDprHighFrames = 0;
    adaptiveDprLowFrames = 0;
    if (!adaptiveDprEnabled) {
      applyAdaptiveDpr(getDprMax(), false);
    }
    return adaptiveDprEnabled;
  };

  const setQuality = (tier) => {
    const norm = normalizeQualityTier(tier);
    if (!norm) return qualityTier;
    qualityTier = norm;
    activeQuality = QUALITY_PRESETS[norm];
    resetAdaptiveDpr();
    renderer.setPixelRatio(adaptiveDpr);
    syncPostFx();
    camera.far = activeQuality.cameraFar;
    camera.updateProjectionMatrix();
    if (typeof weather.setQualityTier === 'function') {
      weather.setQualityTier(norm);
    }
    distanceCuller.update(flyoverActive ? flyoverAnchorPos : player.pos, activeQuality.detailCullScale);
    renderer.shadowMap.needsUpdate = true;
    return qualityTier;
  };

  const getQuality = () => qualityTier;

  const getOptimizerSummary = () => {
    const groups = [terrain.group, campus.group, streetscapeGroup, ...regionGroups].filter(Boolean);
    const totals = {
      inputMeshes: 0,
      outputMeshes: 0,
      prunedShadowCasters: 0,
      shadowCasters: 0,
      fastMatteConverted: 0,
      instancedMeshes: 0,
      chunksCreated: 0,
      strippedLights: 0,
      hiddenSkipped: 0,
      colorBaked: 0,
      geometriesDisposed: 0,
      materialsDisposed: 0,
      customShaderPreserved: 0,
      mergedBuckets: 0,
      fallbackUnmerged: 0,
      estimatedVertexBytes: 0,
      estimatedVertexKB: 0,
      drawCallReduction: 0,
      totalTriangles: 0,
      shadowTriangles: 0,
      spatialChunkCount: 0,
    };
    for (const g of groups) {
      const st = g.userData?.optimizerStats;
      if (!st) continue;
      totals.inputMeshes += st.inputMeshes || 0;
      totals.outputMeshes += st.outputMeshes || 0;
      totals.prunedShadowCasters += st.prunedShadowCasters || 0;
      totals.shadowCasters += st.shadowCasters || 0;
      totals.fastMatteConverted += st.fastMatteConverted || 0;
      totals.instancedMeshes += st.instancedMeshes || 0;
      totals.chunksCreated += st.chunksCreated || 0;
      totals.strippedLights += st.strippedLights || 0;
      totals.hiddenSkipped += st.hiddenSkipped ?? 0;
      totals.colorBaked += st.colorBaked ?? 0;
      totals.geometriesDisposed += st.geometriesDisposed ?? 0;
      totals.materialsDisposed += st.materialsDisposed ?? 0;
      totals.customShaderPreserved += st.customShaderPreserved ?? 0;
      totals.mergedBuckets += st.mergedBuckets ?? 0;
      totals.fallbackUnmerged += st.fallbackUnmerged ?? 0;
      totals.estimatedVertexBytes += st.estimatedVertexBytes ?? 0;
      totals.drawCallReduction += st.drawCallReduction ?? 0;
      totals.totalTriangles += st.totalTriangles ?? 0;
      totals.shadowTriangles += st.shadowTriangles ?? 0;
      totals.spatialChunkCount += st.spatialChunkCount ?? 0;
    }
    totals.estimatedVertexKB = Math.round((totals.estimatedVertexBytes / 1024) * 10) / 10;
    return totals;
  };

  // Cinematic Reel Flyover Mode (zero-GC closed dual-spline tour across 9 Cornell chapters)
  const flyoverPt = (x, yOff, z) => new THREE.Vector3(x, terrain.getHeight(x, z) + yOff, z);
  const flyoverCamCurve = new THREE.CatmullRomCurve3(
    [
      flyoverPt(-88, 62, 145),   // 1. McGraw Tower & Ho Plaza
      flyoverPt(-245, 58, 95),   // 2. Libe Slope & Cayuga Overlook
      flyoverPt(-215, 62, -210), // 3. Johnson Museum & West Ridge
      flyoverPt(-105, 62, -455), // 4. Fall Creek Gorge & Suspension Bridge
      flyoverPt(455, 56, -460),  // 5. Beebe Lake & Sackett Footbridge
      flyoverPt(650, 58, -155),  // 6. Ag Quad & Mann Library
      flyoverPt(595, 64, 515),   // 7. Schoellkopf Field
      flyoverPt(305, 58, 490),   // 8. Gates Hall & Bowers CIS
      flyoverPt(105, 58, -145),  // 9. Arts Quad & Stone Row
    ],
    true,
    'centripetal'
  );
  const flyoverLookCurve = new THREE.CatmullRomCurve3(
    [
      flyoverPt(-36.35, 34, 47.79),
      flyoverPt(-135, 8, 65),
      flyoverPt(-105, 18, -285),
      flyoverPt(-25, 10, -415),
      flyoverPt(565, 4, -395),
      flyoverPt(545, 10, -75),
      flyoverPt(505, 14, 430),
      flyoverPt(270, 14, 375),
      flyoverPt(15, 12, -135),
    ],
    true,
    'centripetal'
  );
  const FLYOVER_CHAPTERS = [
    { startT: 0.0, title: 'MCGRAW TOWER & HO PLAZA', sub: 'Central Campus · Chimes & Clocktower' },
    { startT: 0.047, title: 'LIBE SLOPE & CAYUGA OVERLOOK', sub: 'West Campus · Ithaca Valley Panorama' },
    { startT: 0.130, title: 'JOHNSON MUSEUM & WEST RIDGE', sub: 'Arts Overlook · Cayuga Lake Ridge' },
    { startT: 0.205, title: 'FALL CREEK GORGE', sub: 'Suspension Bridge & Cascading Falls' },
    { startT: 0.358, title: 'BEEBE LAKE & SACKETT FOOTBRIDGE', sub: 'North Campus · Glacial Lake & Trails' },
    { startT: 0.458, title: 'AG QUAD & MANN LIBRARY', sub: 'CALS · Historic Agricultural Quadrangle' },
    { startT: 0.641, title: 'SCHOELLKOPF FIELD', sub: 'Athletics · The Crescent Stadium' },
    { startT: 0.724, title: 'GATES HALL & BOWERS CIS', sub: 'Computing Precinct · Skybridge & Green' },
    { startT: 0.904, title: 'ARTS QUAD & STONE ROW', sub: 'Historic Core · Morrill, McGraw & White' },
  ];
  const FLYOVER_LOOP_SECS = 72;
  const FLYOVER_EASE_SECS = 1.2;

  // Precomputed OSM building AABBs + roof topY for zero-GC flyover clearance enforcement
  const flyoverBuildingBounds = [];
  for (const b of (campusData.buildings || [])) {
    const pts = b.p;
    if (!Array.isArray(pts) || pts.length < 3) continue;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    let maxGroundY = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      const px = pts[i][0];
      const pz = pts[i][1];
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (pz < minZ) minZ = pz;
      if (pz > maxZ) maxZ = pz;
      const gy = terrain.getHeight(px, pz);
      if (gy > maxGroundY) maxGroundY = gy;
    }
    if (Array.isArray(b.c) && b.c.length >= 2) {
      const cgy = terrain.getHeight(b.c[0], b.c[1]);
      if (cgy > maxGroundY) maxGroundY = cgy;
    }
    flyoverBuildingBounds.push({
      minX,
      maxX,
      minZ,
      maxZ,
      topY: maxGroundY + (b.h || 10),
    });
  }

  let flyoverActive = false;
  let flyoverElapsed = 0;
  let flyoverEase = 0;
  let flyoverBank = 0;
  let flyoverClearanceLift = 0;
  let flyoverChapterIdx = -1;

  const flyoverState = {
    active: false,
    progress: 0,
    chapterIndex: -1,
    chapterTitle: '',
  };

  const flyoverAnchorPos = new THREE.Vector3();
  const flyoverCamPos = new THREE.Vector3();
  const flyoverLookPos = new THREE.Vector3();
  const flyoverTangent = new THREE.Vector3();
  const flyoverNextTangent = new THREE.Vector3();
  const flyoverTangentSample = new THREE.Vector3();
  const flyoverStartPos = new THREE.Vector3();
  const flyoverStartQuat = new THREE.Quaternion();
  const flyoverTargetQuat = new THREE.Quaternion();
  const flyoverBankQuat = new THREE.Quaternion();
  const flyoverLookMat = new THREE.Matrix4();
  const flyoverUp = new THREE.Vector3(0, 1, 0);
  const flyoverZAxis = new THREE.Vector3(0, 0, 1);

  const startFlyover = () => {
    if (flyoverActive) return true;
    if (hud.tourActive && typeof hud.stopTour === 'function') hud.stopTour();
    hud._closeAllModals?.();
    flyoverActive = true;
    flyoverElapsed = 0;
    flyoverEase = 0;
    flyoverBank = 0;
    flyoverClearanceLift = 0;
    flyoverChapterIdx = -1;
    flyoverStartPos.copy(camera.position);
    flyoverStartQuat.copy(camera.quaternion);
    flyoverAnchorPos.set(
      camera.position.x,
      terrain.getHeight(camera.position.x, camera.position.z),
      camera.position.z
    );
    updateSectorVisibility(flyoverAnchorPos);
    distanceCuller.update(flyoverAnchorPos, activeQuality.detailCullScale);
    renderer.shadowMap.needsUpdate = true;
    return true;
  };

  const stopFlyover = () => {
    if (!flyoverActive) return false;
    flyoverActive = false;
    flyoverClearanceLift = 0;
    audio.setWindLevel(0);
    camera.fov = 58;
    camera.updateProjectionMatrix();
    player._snapCamera?.();
    updateSectorVisibility(player.pos);
    distanceCuller.update(player.pos, activeQuality.detailCullScale);
    renderer.shadowMap.needsUpdate = true;
    lastShadowX = Infinity;
    lastShadowY = Infinity;
    lastShadowZ = Infinity;
    return false;
  };

  const toggleFlyover = () => (flyoverActive ? stopFlyover() : startFlyover());
  const isFlyoverActive = () => flyoverActive;
  const getFlyoverState = () => {
    flyoverState.active = flyoverActive;
    flyoverState.progress = flyoverActive ? (flyoverElapsed / FLYOVER_LOOP_SECS) % 1 : 0;
    flyoverState.chapterIndex = flyoverChapterIdx;
    flyoverState.chapterTitle = flyoverChapterIdx >= 0 ? FLYOVER_CHAPTERS[flyoverChapterIdx].title : '';
    return flyoverState;
  };

  // Curve.getTangentAt() allocates two sample points per call; same central difference with scratch vectors
  const flyoverTangentAt = (u, out) => {
    const paramT = flyoverCamCurve.getUtoTmapping(u);
    flyoverCamCurve.getPoint(Math.max(0, paramT - 0.0001), flyoverTangentSample);
    flyoverCamCurve.getPoint(Math.min(1, paramT + 0.0001), out);
    return out.sub(flyoverTangentSample).normalize();
  };

  const updateFlyover = (dt) => {
    flyoverElapsed += dt;
    const u = (flyoverElapsed / FLYOVER_LOOP_SECS) % 1;
    const paramT = flyoverCamCurve.getUtoTmapping(u);
    flyoverCamCurve.getPoint(paramT, flyoverCamPos);
    flyoverLookCurve.getPoint(paramT, flyoverLookPos);

    let nearbyBuildingTopY = -Infinity;
    const cx = flyoverCamPos.x;
    const cz = flyoverCamPos.z;
    for (let i = 0; i < flyoverBuildingBounds.length; i++) {
      const b = flyoverBuildingBounds[i];
      if (cx >= b.minX - 10 && cx <= b.maxX + 10 && cz >= b.minZ - 10 && cz <= b.maxZ + 10) {
        if (b.topY > nearbyBuildingTopY) nearbyBuildingTopY = b.topY;
      }
    }
    const minCamY = Math.max(terrain.getHeight(cx, cz) + 18, nearbyBuildingTopY + 10);
    const targetLift = Math.max(0, minCamY - flyoverCamPos.y);
    const liftRate = targetLift > flyoverClearanceLift ? 10.0 : 3.5;
    flyoverClearanceLift += (targetLift - flyoverClearanceLift) * (1 - Math.exp(-liftRate * dt));
    if (flyoverCamPos.y + flyoverClearanceLift < minCamY) {
      flyoverClearanceLift = minCamY - flyoverCamPos.y;
    }
    flyoverCamPos.y += flyoverClearanceLift;

    flyoverTangentAt(u, flyoverTangent);
    flyoverTangentAt((u + 0.012) % 1, flyoverNextTangent);
    const turnCross = flyoverTangent.x * flyoverNextTangent.z - flyoverTangent.z * flyoverNextTangent.x;
    const targetBank = THREE.MathUtils.clamp(-turnCross * 0.9, -0.06, 0.06);
    flyoverBank += (targetBank - flyoverBank) * (1 - Math.exp(-4.0 * dt));

    flyoverLookMat.lookAt(flyoverCamPos, flyoverLookPos, flyoverUp);
    flyoverTargetQuat.setFromRotationMatrix(flyoverLookMat);
    flyoverBankQuat.setFromAxisAngle(flyoverZAxis, flyoverBank);
    flyoverTargetQuat.multiply(flyoverBankQuat);

    if (flyoverEase < FLYOVER_EASE_SECS) {
      flyoverEase = Math.min(FLYOVER_EASE_SECS, flyoverEase + dt);
      const k = flyoverEase / FLYOVER_EASE_SECS;
      const ease = k * k * (3 - 2 * k);
      camera.position.lerpVectors(flyoverStartPos, flyoverCamPos, ease);
      camera.quaternion.slerpQuaternions(flyoverStartQuat, flyoverTargetQuat, ease);
    } else {
      camera.position.copy(flyoverCamPos);
      camera.quaternion.copy(flyoverTargetQuat);
    }

    const nextFov = camera.fov + (52 - camera.fov) * (1 - Math.exp(-3.5 * dt));
    if (Math.abs(nextFov - camera.fov) > 0.01) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }

    let chapterIdx = 0;
    for (let i = FLYOVER_CHAPTERS.length - 1; i >= 0; i--) {
      if (u >= FLYOVER_CHAPTERS[i].startT) {
        chapterIdx = i;
        break;
      }
    }
    if (chapterIdx !== flyoverChapterIdx) {
      flyoverChapterIdx = chapterIdx;
      const ch = FLYOVER_CHAPTERS[chapterIdx];
      hud.showBanner('FLYOVER REEL', ch.title, ch.sub, 3400);
    }

    flyoverAnchorPos.set(
      camera.position.x,
      terrain.getHeight(camera.position.x, camera.position.z),
      camera.position.z
    );
  };

  const FLYOVER_CANCEL_KEYS = new Set([
    'Escape', 'KeyW', 'KeyA', 'KeyS', 'KeyD',
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
  ]);
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'KeyO') {
      if (hud.photoMode) return;
      e.preventDefault();
      if (!flyoverActive) hud._closeAllModals?.();
      toggleFlyover();
    } else if (flyoverActive && FLYOVER_CANCEL_KEYS.has(e.code)) {
      stopFlyover();
    }
  });
  canvas.addEventListener('mousedown', () => {
    if (flyoverActive) stopFlyover();
  });
  canvas.addEventListener('wheel', () => {
    if (flyoverActive) stopFlyover();
  }, { passive: true });

  const FRAME_PACING_WINDOW = 120;
  const frameMsRing = new Float32Array(FRAME_PACING_WINDOW);
  const frameMsScratch = new Float32Array(FRAME_PACING_WINDOW);
  let frameMsWriteIdx = 0;
  let frameMsCount = 0;
  let frameHitchCount = 0;
  const getFramePacingStats = () => {
    const maxDpr = getDprMax();
    const minDpr = getDprMin();
    const adaptiveDprStats = {
      enabled: adaptiveDprEnabled,
      current: quantizeDpr(renderer.getPixelRatio()),
      min: minDpr,
      max: maxDpr,
      emaFrameMs: Number(adaptiveDprEmaMs.toFixed(2)),
      adjustments: adaptiveDprAdjustments,
      sweepHoldActive: cameraSweepHoldActive,
      sweepHoldCount: cameraSweepHoldCount,
      cameraDegPerSec: Number(THREE.MathUtils.radToDeg(cameraSweepRadPerSec).toFixed(1)),
    };
    if (frameMsCount === 0) {
      return { avgFrameMs: 0, p95FrameMs: 0, hitchCount: frameHitchCount, adaptiveDpr: adaptiveDprStats };
    }
    let sum = 0;
    for (let i = 0; i < frameMsCount; i++) {
      const v = frameMsRing[i];
      frameMsScratch[i] = v;
      sum += v;
    }
    const view = frameMsScratch.subarray(0, frameMsCount);
    view.sort();
    const p95Idx = Math.min(frameMsCount - 1, Math.floor((frameMsCount - 1) * 0.95));
    return {
      avgFrameMs: Number((sum / frameMsCount).toFixed(2)),
      p95FrameMs: Number(view[p95Idx].toFixed(2)),
      hitchCount: frameHitchCount,
      adaptiveDpr: adaptiveDprStats,
    };
  };

  const getDebugStats = () => {
    const expState = weather.getExposureState?.() || {
      current: renderer.toneMappingExposure,
      target: renderer.toneMappingExposure,
      gorgeFactor: 0,
    };
    const shadowStats = weather.getShadowStats?.() || {
      mapSize: weather.sun?.shadow?.mapSize?.x || 0,
      frustumHalf: 0,
      texelSize: 0,
      bias: weather.sun?.shadow?.bias || 0,
      normalBias: weather.sun?.shadow?.normalBias || 0,
      radius: weather.sun?.shadow?.radius || 0,
    };
    const atmo = weather.getAtmosphereTelemetry?.() || {
      weather: weather.weather,
      season: weather.season,
      timeHours: weather.timeHours,
      timeLabel: weather.getTimeLabel?.() || '',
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
    const duskEmissiveCurve = weather.getState().duskEmissiveCurve;
    return {
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      quality: qualityTier,
      postFxActive: isPostFxActive(),
      pixelRatio: renderer.getPixelRatio(),
      shadowMapSize: weather.sun?.shadow?.mapSize?.x || 0,
      exposure: {
        current: expState.current,
        target: expState.target,
        gorgeFactor: expState.gorgeFactor,
      },
      postFx: {
        active: isPostFxActive(),
        enabled: postFxEnabled,
        msaaSamples: postFxTarget ? postFxSamples : 0,
        hdrHalfFloat: Boolean(postFxTarget && postFxTarget.texture.type === THREE.HalfFloatType),
        bloomStrength: bloomPass ? bloomPass.strength : 0,
        bloomRadius: bloomPass ? bloomPass.radius : 0,
        bloomThreshold: bloomPass ? bloomPass.threshold : 0,
      },
      shadow: {
        mapSize: shadowStats.mapSize,
        frustumHalf: shadowStats.frustumHalf,
        texelSize: shadowStats.texelSize,
        bias: shadowStats.bias,
        normalBias: shadowStats.normalBias,
        radius: shadowStats.radius,
      },
      atmosphere: {
        weather: atmo.weather,
        season: atmo.season,
        timeHours: Number.isFinite(atmo.timeHours) ? atmo.timeHours : 0,
        timeLabel: atmo.timeLabel,
        rainWetness: Number.isFinite(atmo.rainWetness) ? atmo.rainWetness : 0,
        sunShaftStrength: Number.isFinite(atmo.sunShaftStrength) ? atmo.sunShaftStrength : 0,
        rainbowStrength: Number.isFinite(atmo.rainbowStrength) ? atmo.rainbowStrength : 0,
        solarHaloStrength: Number.isFinite(atmo.solarHaloStrength) ? atmo.solarHaloStrength : 0,
        groundBounceWarmth: Number.isFinite(atmo.groundBounceWarmth) ? atmo.groundBounceWarmth : 0,
        lightningStrength: Number.isFinite(atmo.lightningStrength) ? atmo.lightningStrength : 0,
        cloudDapple: Number.isFinite(atmo.cloudDapple) ? atmo.cloudDapple : 1.0,
        valleyMistOpacity: Number.isFinite(atmo.valleyMistOpacity) ? atmo.valleyMistOpacity : 0,
        fogAltitudeScale: Number.isFinite(atmo.fogAltitudeScale) ? atmo.fogAltitudeScale : 1.0,
        weatherTransition: Number.isFinite(atmo.weatherTransition) ? atmo.weatherTransition : 0,
        stormCloudDarkening: Number.isFinite(atmo.stormCloudDarkening) ? atmo.stormCloudDarkening : 0,
        moonRimGlow: Number.isFinite(atmo.moonRimGlow) ? atmo.moonRimGlow : 0,
        moonHorizonGlow: Number.isFinite(atmo.moonHorizonGlow) ? atmo.moonHorizonGlow : 0,
        ridgeAlpenglow: Number.isFinite(atmo.ridgeAlpenglow) ? atmo.ridgeAlpenglow : 0,
        duskEmissiveCurve: Number.isFinite(duskEmissiveCurve) ? duskEmissiveCurve : 0,
      },
      framePacing: getFramePacingStats(),
      optimizer: getOptimizerSummary(),
      distanceCulling: distanceCuller.getStats(),
      runtimeErrors,
    };
  };

  // Expose debug & perf hook for inspection
  window.__CORNELL__ = {
    player,
    weather,
    audio,
    minigames,
    hud,
    terrain,
    anchors,
    renderer,
    scene,
    ready: true,
    setQuality,
    getQuality,
    setPostFxEnabled,
    isPostFxEnabled,
    setAdaptiveDprEnabled,
    getSoundscape: () => audio.getSoundscapeState?.() ?? null,
    toggleFlyover,
    startFlyover,
    stopFlyover,
    isFlyoverActive,
    getFlyoverState,
    getStats: getDebugStats,
    getDebugStats,
  };

  const viewportSize = new THREE.Vector2();
  let resizePending = false;
  const applyViewportSize = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    if (width <= 0 || height <= 0) return;
    const maxDpr = getDprMax();
    const minDpr = getDprMin();
    const dpr = adaptiveDprEnabled
      ? quantizeDpr(THREE.MathUtils.clamp(adaptiveDpr, minDpr, maxDpr))
      : maxDpr;
    adaptiveDpr = dpr;
    renderer.getSize(viewportSize);
    const sizeChanged = viewportSize.x !== width || viewportSize.y !== height;
    const dprChanged = Math.abs(renderer.getPixelRatio() - dpr) > 0.001;
    if (!sizeChanged && !dprChanged) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (dprChanged) renderer.setPixelRatio(dpr);
    if (sizeChanged) renderer.setSize(width, height);
    resizePostFx();
  };

  window.addEventListener('resize', () => {
    resizePending = true;
  });

  setBootProgress(100, 'Far Above Cayuga\'s Waters!');
  setTimeout(() => {
    document.getElementById('boot')?.classList.add('hidden');
    hud.onBootReady?.();
    hud.showBanner('ENTERING', 'CORNELL UNIVERSITY', 'Ithaca, New York · 1:1 Interactive 3D Campus', 4500);
  }, 320);

  let lastFrameMs = null;
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      lastFrameMs = null;
      adaptiveDprHighFrames = 0;
      adaptiveDprLowFrames = 0;
      resetCameraSweep();
    }
  });
  const perfInfo = { dt: 0, renderer };
  let elapsed = 0;
  let frameCount = 0;
  let lastShadowX = Infinity;
  let lastShadowY = Infinity;
  let lastShadowZ = Infinity;
  let lastTimePreset = weather.timePreset;
  let lastTimeHours = weather.timeHours;
  let lastWeather = weather.weather;
  let lastSeason = weather.season;
  let lastQualityTier = qualityTier;
  let sectorCullPending = false;
  const weatherUpdateOpts = { deferEnvFinalize: false };
  const brokenAnimatables = new Set();
  updateSectorVisibility(player.pos);
  distanceCuller.update(player.pos, activeQuality.detailCullScale);

  function animate() {
    requestAnimationFrame(animate);
    if (resizePending) {
      resizePending = false;
      applyViewportSize();
    }
    const nowMs = performance.now();
    const hadPrevFrame = lastFrameMs !== null;
    const rawFrameMs = hadPrevFrame ? Math.max(0, nowMs - lastFrameMs) : 0;
    lastFrameMs = nowMs;
    const isTabResumeSpike = hadPrevFrame && rawFrameMs > 1000;
    const rawDt = isTabResumeSpike ? (1 / 60) : (rawFrameMs / 1000);
    const dt = Math.min(0.05, rawDt);
    if (hadPrevFrame && !isTabResumeSpike && rawFrameMs > 0) {
      frameMsRing[frameMsWriteIdx] = rawFrameMs;
      frameMsWriteIdx = (frameMsWriteIdx + 1) % FRAME_PACING_WINDOW;
      if (frameMsCount < FRAME_PACING_WINDOW) frameMsCount++;
      if (rawFrameMs > 50) frameHitchCount++;
    }
    elapsed += dt;
    frameCount++;

    if (isTabResumeSpike) resetCameraSweep();
    else updateCameraSweep(nowMs, rawFrameMs);

    if (hadPrevFrame && !isTabResumeSpike && rawFrameMs > 0 && frameCount > 30) {
      const sampleMs = cameraSweepHoldActive && adaptiveDprEmaMs > 0
        ? Math.min(rawFrameMs, adaptiveDprEmaMs + SWEEP_EMA_MAX_RISE_MS)
        : rawFrameMs;
      adaptiveDprEmaMs = adaptiveDprEmaMs === 0
        ? sampleMs
        : adaptiveDprEmaMs + (sampleMs - adaptiveDprEmaMs) * 0.12;
      if (adaptiveDprEnabled) {
        if (adaptiveDprEmaMs > 21.5) {
          adaptiveDprHighFrames += cameraSweepHoldActive ? SWEEP_HIGH_FRAME_WEIGHT : 1;
          adaptiveDprLowFrames = 0;
          if (adaptiveDprHighFrames >= 45 && (nowMs - adaptiveDprLastChangeMs) >= 2000) {
            if (applyAdaptiveDpr(adaptiveDpr - 0.10, true)) {
              adaptiveDprLastChangeMs = nowMs;
            }
            adaptiveDprHighFrames = 0;
          }
        } else if (adaptiveDprEmaMs < 14.5) {
          adaptiveDprLowFrames++;
          adaptiveDprHighFrames = 0;
          // Step-ups resize the render targets, so wait for the turn to settle
          if (!cameraSweepHoldActive && adaptiveDprLowFrames >= 120 && (nowMs - adaptiveDprLastChangeMs) >= 3000) {
            if (applyAdaptiveDpr(adaptiveDpr + 0.05, true)) {
              adaptiveDprLastChangeMs = nowMs;
            }
            adaptiveDprLowFrames = 0;
          }
        } else {
          adaptiveDprHighFrames = 0;
          adaptiveDprLowFrames = 0;
        }
      }
    }

    let activeAnchor = player.pos;
    if (flyoverActive) {
      updateFlyover(dt);
      activeAnchor = flyoverAnchorPos;
      audio.updateAmbient(flyoverAnchorPos, dt);
      audio.setWindLevel(0.28);
    } else {
      player.update(dt, elapsed);
    }

    // Stagger non-urgent heavy work (PMREM finalize, sector culling, shadow-map re-raster) across frames
    // Discrete preset/season/tier changes force a shadow update once; continuous weather crossfade weights do not.
    const isTimeScrubbing = Math.abs(weather.timeHours - lastTimeHours) > 0.02;
    const isWeatherCrossfading = Boolean(weather.isWeatherTransitioning?.());
    const discreteStateChanged =
      (!isTimeScrubbing && weather.timePreset !== lastTimePreset) ||
      weather.weather !== lastWeather ||
      weather.season !== lastSeason ||
      qualityTier !== lastQualityTier;
    const shadowUrgent = discreteStateChanged || frameCount <= 3;
    const pmremDue = Boolean(weather.hasPendingEnvUpdate?.());
    const deferPmrem = pmremDue && shadowUrgent && Boolean(scene.environment);
    weatherUpdateOpts.deferEnvFinalize = deferPmrem;
    weather.update(dt, activeAnchor, elapsed, weatherUpdateOpts);
    let heavyWorkDone = pmremDue && !deferPmrem;

    minigames.update(dt, elapsed);

    // Spatial distance culling on all 55 batched sector groups (cadence scaled by quality tier)
    const sectorScheduled = frameCount % activeQuality.sectorCullInterval === 0;
    if (sectorScheduled || sectorCullPending) {
      if (heavyWorkDone && !shadowUrgent) {
        sectorCullPending = true;
      } else {
        updateSectorVisibility(activeAnchor);
        distanceCuller.update(activeAnchor, activeQuality.detailCullScale);
        sectorCullPending = false;
        heavyWorkDone = true;
      }
    }

    // Smart shadow-map updates: re-rasterize shadows in lockstep with snapped light-target steps or discrete state changes
    const shadowTarget = weather.sun.target.position;
    const txS = shadowTarget.x;
    const tyS = shadowTarget.y;
    const tzS = shadowTarget.z;
    const dxS = txS - lastShadowX;
    const dyS = tyS - lastShadowY;
    const dzS = tzS - lastShadowZ;
    const distSqS = dxS * dxS + dyS * dyS + dzS * dzS;
    const shadowMoveDue =
      distSqS > activeQuality.shadowMoveDistSq ||
      isTimeScrubbing ||
      (!isWeatherCrossfading && weather.timePreset !== lastTimePreset);
    const shadowForceNow = shadowUrgent || (!heavyWorkDone && distSqS > activeQuality.shadowMoveDistSq * 4.0);
    if (shadowForceNow || (shadowMoveDue && !heavyWorkDone)) {
      renderer.shadowMap.needsUpdate = true;
      lastShadowX = txS;
      lastShadowY = tyS;
      lastShadowZ = tzS;
      lastTimePreset = weather.timePreset;
      lastTimeHours = weather.timeHours;
      lastWeather = weather.weather;
      lastSeason = weather.season;
      lastQualityTier = qualityTier;
    }

    const wState = weather.getState();
    for (let i = 0; i < animatables.length; i++) {
      const a = animatables[i];
      if (!a || brokenAnimatables.has(a) || typeof a.update !== 'function') continue;
      try {
        a.update(elapsed, dt, wState);
      } catch (err) {
        brokenAnimatables.add(a);
        const label = a.name || `animatable[${i}]`;
        console.error(`Animatable update error (${label}):`, err);
        runtimeErrors.push({ region: label, message: err?.message || String(err) });
      }
    }

    // Unclamped frame delta so the telemetry badge can report real FPS below 20
    perfInfo.dt = rawDt;
    hud.update(camera, minigames.getActiveWaypoint(), perfInfo);
    renderer.info.reset();
    if (isPostFxActive()) {
      const profile = weather.getPostFxProfile?.();
      if (profile) {
        const expState = weather.getExposureState?.();
        const gorgeFactor = expState && Number.isFinite(expState.gorgeFactor) ? expState.gorgeFactor : 0;
        const nextStrength = Number.isFinite(profile.bloomStrength)
          ? Math.max(0, Math.min(0.5, profile.bloomStrength * activeQuality.bloomScale))
          : bloomPass.strength;
        const nextRadius = Number.isFinite(profile.bloomRadius) ? profile.bloomRadius : bloomPass.radius;
        const nextThreshold = Number.isFinite(profile.bloomThreshold)
          ? Math.max(0.5, Math.min(1.40, profile.bloomThreshold + gorgeFactor * 0.05))
          : bloomPass.threshold;
        if (Math.abs(bloomPass.strength - nextStrength) >= 1e-4) bloomPass.strength = nextStrength;
        if (Math.abs(bloomPass.radius - nextRadius) >= 1e-4) bloomPass.radius = nextRadius;
        if (Math.abs(bloomPass.threshold - nextThreshold) >= 1e-4) bloomPass.threshold = nextThreshold;
      }
      composer.render(dt);
    } else {
      renderer.render(scene, camera);
    }
  }

  requestAnimationFrame(animate);
}

init().catch((err) => {
  console.error('Cornell Simulator boot failed:', err);
  const st = document.getElementById('boot-status');
  if (st) st.textContent = `Error: ${err.message}`;
});
