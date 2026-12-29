// Data and build gate. Usage: node scripts/verify_ci.mjs [--data-only | --build-only]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_ERRORS_PER_CHECK = 5;
const MAX_JS_CHUNK_BYTES = 900 * 1000;
const MAX_NON_THREE_JS_CHUNK_BYTES = 280 * 1000;
const MAX_APP_ENTRY_JS_BYTES = 100 * 1000;
const MAX_TOTAL_JS_BYTES = 3800 * 1000;
const MAX_CSS_BYTES = 96 * 1000;
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

const args = process.argv.slice(2);
const unknownArgs = args.filter((a) => a !== '--data-only' && a !== '--build-only');
if (unknownArgs.length || args.length > 1) {
  console.error('Usage: node scripts/verify_ci.mjs [--data-only | --build-only]');
  process.exit(1);
}

let failedChecks = 0;

async function check(name, fn) {
  const errors = [];
  let detail = '';
  try {
    detail = (await fn((msg) => errors.push(msg))) || '';
  } catch (err) {
    errors.push(err.message);
  }
  if (!errors.length) {
    console.log(`  PASS  ${name}${detail ? ` (${detail})` : ''}`);
    return;
  }
  failedChecks++;
  console.error(`  FAIL  ${name}`);
  for (const msg of errors.slice(0, MAX_ERRORS_PER_CHECK)) console.error(`        - ${msg}`);
  if (errors.length > MAX_ERRORS_PER_CHECK) {
    console.error(`        - ...and ${errors.length - MAX_ERRORS_PER_CHECK} more`);
  }
}

const readText = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function walkJsFiles(relDir) {
  const results = [];
  const stack = [relDir];
  while (stack.length) {
    const cur = stack.pop();
    const abs = path.join(ROOT, cur);
    for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
      const nextRel = `${cur}/${entry.name}`;
      if (entry.isDirectory()) {
        stack.push(nextRel);
      } else if (entry.isFile() && entry.name.endsWith('.js')) {
        results.push(nextRel);
      }
    }
  }
  return results.sort();
}

function stripJsComments(src) {
  return src.replace(
    /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
    (match) => (match.startsWith('/') ? '' : match)
  );
}

const MATERIAL_SCALARS = ['opacity', 'roughness', 'metalness', 'emissiveIntensity', 'envMapIntensity', 'alphaTest'];
const MATERIAL_COLORS = ['color', 'emissive'];
const VECTOR_KEYS = ['x', 'y', 'z', 'w'];
const COLOR_KEYS = ['r', 'g', 'b'];

function firstNonFinite(arr, len = arr.length) {
  for (let i = 0; i < len; i++) if (!Number.isFinite(arr[i])) return i;
  return -1;
}

const isFiniteColor = (c) => !!c && Number.isFinite(c.r) && Number.isFinite(c.g) && Number.isFinite(c.b);
const isFiniteVec3 = (v) => !!v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);

// Returns the path of the first non-finite number inside a uniform value, or null when clean.
function findNonFinite(value, label) {
  if (typeof value === 'number') return Number.isFinite(value) ? null : `${label} = ${value}`;
  if (!value || typeof value !== 'object' || value.isTexture) return null;
  if (ArrayBuffer.isView(value)) {
    if (value instanceof DataView) return null;
    const i = firstNonFinite(value);
    return i < 0 ? null : `${label}[${i}] = ${value[i]}`;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const bad = findNonFinite(value[i], `${label}[${i}]`);
      if (bad) return bad;
    }
    return null;
  }
  if (value.isMatrix3 || value.isMatrix4) return findNonFinite(value.elements, `${label}.elements`);
  let keys = null;
  if (value.isColor) keys = COLOR_KEYS;
  else if (value.isVector2) keys = VECTOR_KEYS.slice(0, 2);
  else if (value.isVector3) keys = VECTOR_KEYS.slice(0, 3);
  else if (value.isVector4 || value.isQuaternion) keys = VECTOR_KEYS;
  else if (Object.getPrototypeOf(value) === Object.prototype) keys = Object.keys(value);
  if (!keys) return null;
  for (const key of keys) {
    const bad = findNonFinite(value[key], `${label}.${key}`);
    if (bad) return bad;
  }
  return null;
}

function auditUniforms(uniforms, ownerLabel, phase, fail) {
  let count = 0;
  for (const name of Object.keys(uniforms || {})) {
    count++;
    const bad = findNonFinite(uniforms[name]?.value, name);
    if (bad) fail(`non-finite uniform ${bad} on ${ownerLabel} (${phase})`);
  }
  return count;
}

function readJson(rel) {
  try {
    return JSON.parse(readText(rel));
  } catch (err) {
    throw new Error(`${rel}: ${err.message}`);
  }
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isFinitePair = (pt) => Array.isArray(pt) && pt.length === 2 && pt.every(Number.isFinite);
const isNonEmptyString = (v) => typeof v === 'string' && v.trim() !== '';

function checkFeatures(campus, key, minCount, minPoints, fail, extra) {
  const items = campus[key];
  if (!Array.isArray(items)) {
    fail(`${key} is not an array`);
    return '';
  }
  if (items.length < minCount) fail(`${key}: expected >= ${minCount} entries, got ${items.length}`);
  items.forEach((item, i) => {
    const label = `${key}[${i}]${item?.n ? ` "${item.n}"` : ''}`;
    if (!Array.isArray(item?.p) || item.p.length < minPoints) {
      fail(`${label}: p needs >= ${minPoints} points`);
    } else if (!item.p.every(isFinitePair)) {
      fail(`${label}: p contains a non-finite or malformed [x, z] pair`);
    }
    extra?.(item, label);
  });
  return `${items.length} entries`;
}

async function verifyCampus(campus) {
  await check('USGS DEM integrity', (fail) => {
    const t = campus.terrain;
    if (!isObject(t)) throw new Error('terrain is missing');
    if (t.rows !== 384) fail(`terrain.rows: expected 384, got ${t.rows}`);
    if (t.cols !== 384) fail(`terrain.cols: expected 384, got ${t.cols}`);
    for (const axis of ['x', 'z']) {
      const lo = t[`${axis}_min`];
      const hi = t[`${axis}_max`];
      if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo >= hi) {
        fail(`terrain ${axis} bounds invalid: min=${lo}, max=${hi}`);
      }
    }
    if (!Array.isArray(t.heights)) throw new Error('terrain.heights is not an array');
    if (t.heights.length !== 147456) fail(`terrain.heights: expected 147456 values, got ${t.heights.length}`);
    let min = Infinity;
    let max = -Infinity;
    t.heights.forEach((h, i) => {
      if (!Number.isFinite(h)) {
        fail(`terrain.heights[${i}] is not finite (${h})`);
        return;
      }
      if (h < min) min = h;
      if (h > max) max = h;
    });
    if (!(min >= -200 && max <= 200)) fail(`elevation range ${min}..${max} m is outside -200..200 m`);
    return `${t.heights.length} heights, ${min}..${max} m`;
  });

  await check('buildings', (fail) => checkFeatures(campus, 'buildings', 700, 3, fail, (b, label) => {
    if (!Number.isFinite(b?.h) || b.h <= 0) fail(`${label}: h must be a finite number > 0 (got ${b?.h})`);
  }));
  await check('roads', (fail) => checkFeatures(campus, 'roads', 1500, 2, fail));
  await check('waters', (fail) => checkFeatures(campus, 'waters', 15, 2, fail));
  await check('greens', (fail) => checkFeatures(campus, 'greens', 30, 3, fail));
  await check('steps', (fail) => checkFeatures(campus, 'steps', 80, 2, fail));
}

function createFake2DContext() {
  const state = {};
  const noop = () => {};
  return new Proxy(state, {
    get(target, prop) {
      if (prop in target) return target[prop];
      if (
        prop === 'createLinearGradient' ||
        prop === 'createRadialGradient' ||
        prop === 'createConicGradient'
      ) {
        return () => ({ addColorStop() {} });
      }
      if (prop === 'measureText') {
        return (text = '') => ({ width: String(text).length * 8 });
      }
      if (prop === 'createImageData') {
        return (w = 1, h = 1) => {
          const W = Math.max(1, Math.round(typeof w === 'object' ? (w?.width || 1) : w));
          const H = Math.max(1, Math.round(typeof w === 'object' ? (w?.height || 1) : h));
          return { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) };
        };
      }
      if (prop === 'getImageData') {
        return (_x = 0, _y = 0, w = 1, h = 1) => {
          const W = Math.max(1, Math.round(w));
          const H = Math.max(1, Math.round(h));
          return { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) };
        };
      }
      if (prop === 'createPattern') {
        return () => ({ setTransform() {} });
      }
      return noop;
    },
    set(target, prop, value) {
      target[prop] = value;
      return true;
    },
  });
}

function createFakeCanvas() {
  const ctx = createFake2DContext();
  return {
    width: 256,
    height: 256,
    style: {},
    getContext: () => ctx,
    addEventListener: () => {},
    removeEventListener: () => {},
    toDataURL: () => '',
    getBoundingClientRect: () => ({ width: 256, height: 256, top: 0, left: 0 }),
  };
}

async function verifyData() {
  console.log('Data checks');
  let campus = null;

  await check('cornell_campus.json structure', (fail) => {
    const parsed = readJson('public/data/cornell_campus.json');
    if (!isObject(parsed)) throw new Error('top level is not an object');
    campus = parsed;
    for (const key of ['origin', 'terrain', 'buildings', 'roads', 'waters', 'greens', 'steps']) {
      if (!(key in campus)) fail(`missing top-level key "${key}"`);
    }
    for (const key of ['lat', 'lon', 'mPerLat', 'mPerLon']) {
      if (!Number.isFinite(campus.origin?.[key])) fail(`origin.${key} is not a finite number`);
    }
  });

  if (campus) await verifyCampus(campus);

  let buildingCatalogRaw = null;
  await check('building_catalog.json', (fail) => {
    const catalog = readJson('public/data/building_catalog.json');
    if (!isObject(catalog)) throw new Error('top level is not an object');
    buildingCatalogRaw = catalog;
    const entries = Object.entries(catalog);
    if (entries.length < 230) fail(`expected >= 230 entries, got ${entries.length}`);
    for (const [name, spec] of entries) {
      for (const key of ['wallColor', 'roofColor']) {
        if (typeof spec?.[key] !== 'string' || !HEX_COLOR.test(spec[key])) {
          fail(`"${name}": ${key} must be #RRGGBB (got ${spec?.[key]})`);
        }
      }
      if (!Number.isFinite(spec?.stories) || spec.stories <= 0) {
        fail(`"${name}": stories must be a finite number > 0 (got ${spec?.stories})`);
      }
      for (const key of ['roofStyle', 'windowStyle']) {
        if (!isNonEmptyString(spec?.[key])) fail(`"${name}": ${key} is empty or missing`);
      }
    }
    return `${entries.length} entries`;
  });

  const srcJsFiles = walkJsFiles('src');

  await check('source is subpath-safe', (fail) => {
    for (const rel of srcJsFiles) {
      const code = stripJsComments(readText(rel));
      if (/\bfetch\(\s*['"`]\/(?:data|assets)\//.test(code)) {
        fail(`${rel} fetches from root-absolute /data/ or /assets/; use './data/...' or './assets/...'`);
      }
    }
    if (!/base:\s*['"]\.\/['"]/.test(readText('vite.config.js'))) {
      fail("vite.config.js must set base: './'");
    }
    return `${srcJsFiles.length} src files scanned`;
  });

  await check('no deprecated Three.js APIs or debugger statements', (fail) => {
    const bannedPatterns = [
      { label: 'deprecated THREE.Clock', re: /\bnew\s+(?:THREE\.)?Clock\b/g },
      { label: 'removed THREE.Geometry', re: /\bTHREE\.Geometry\b/g },
      { label: 'removed THREE.Face3', re: /\bTHREE\.Face3\b/g },
      { label: 'removed sRGBEncoding', re: /\bsRGBEncoding\b/g },
      { label: 'removed LinearEncoding', re: /\bLinearEncoding\b/g },
      { label: 'removed outputEncoding', re: /\boutputEncoding\b/g },
      { label: 'removed useLegacyLights', re: /\buseLegacyLights\b/g },
      { label: 'stray debugger statement', re: /\bdebugger\b/g },
    ];
    for (const rel of srcJsFiles) {
      const code = stripJsComments(readText(rel));
      for (const { label, re } of bannedPatterns) {
        const matches = code.match(re);
        if (matches) {
          fail(`${rel}: found ${matches.length} ${label} occurrence(s)`);
        }
      }
    }
    return `${srcJsFiles.length} src files scanned`;
  });

  await check('dynamic light performance budget', (fail) => {
    for (const rel of srcJsFiles) {
      const code = stripJsComments(readText(rel));
      const spotMatches = code.match(/\bnew\s+(?:THREE\.)?SpotLight\b/g);
      if (spotMatches) {
        fail(`${rel}: ${spotMatches.length} SpotLight(s) not allowed (limit: 0)`);
      }
      const rectMatches = code.match(/\bnew\s+(?:THREE\.)?RectAreaLight\b/g);
      if (rectMatches) {
        fail(`${rel}: ${rectMatches.length} RectAreaLight(s) not allowed (limit: 0)`);
      }
      const pointMatches = code.match(/\bnew\s+(?:THREE\.)?PointLight\b/g);
      if (pointMatches) {
        fail(`${rel}: ${pointMatches.length} PointLight(s) not allowed (limit: 0)`);
      }
    }
    return '0 SpotLights, 0 RectAreaLights, 0 PointLights campus-wide';
  });

  await check('world builds and transitions headlessly', async (fail) => {
    const prevDocument = globalThis.document;
    const prevWindow = globalThis.window;
    const prevWarn = console.warn;
    const prevError = console.error;
    const hasPrevDoc = Object.prototype.hasOwnProperty.call(globalThis, 'document');
    const hasPrevWin = Object.prototype.hasOwnProperty.call(globalThis, 'window');
    const consoleIssues = [];
    let server = null;

    try {
      const fakeDoc = {
        createElement: () => createFakeCanvas(),
        createElementNS: () => createFakeCanvas(),
        getElementById: () => null,
        addEventListener: () => {},
        removeEventListener: () => {},
      };
      globalThis.document = fakeDoc;
      globalThis.window = {
        devicePixelRatio: 1,
        innerWidth: 1280,
        innerHeight: 720,
        document: fakeDoc,
        addEventListener: () => {},
        removeEventListener: () => {},
      };
      console.warn = (...a) => consoleIssues.push(`console.warn: ${a.map(String).join(' ')}`);
      console.error = (...a) => consoleIssues.push(`console.error: ${a.map(String).join(' ')}`);

      const { createServer } = await import('vite');
      server = await createServer({
        root: ROOT,
        appType: 'custom',
        server: { middlewareMode: true, hmr: false, watch: null },
        optimizeDeps: { noDiscovery: true, include: [] },
        logLevel: 'error',
      });

      const THREE = await import('three');
      const [
        { CampusTerrain },
        { CampusBuilder },
        { WeatherSystem },
        { buildRegion: buildCentralCampus },
        { buildRegion: buildNorthCampus },
        { buildRegion: buildEngQuad },
        { buildRegion: buildAgQuadAthletics },
        { buildRegion: buildWestCollegetown },
        { buildStreetscape },
        { buildAllSectors, getSectorBuildingOverrides },
        { optimizeStaticGroup, freezeStaticTransforms, markAnimatedObjects },
      ] = await Promise.all([
        server.ssrLoadModule('/src/world/terrain.js'),
        server.ssrLoadModule('/src/world/campusBuilder.js'),
        server.ssrLoadModule('/src/systems/weather.js'),
        server.ssrLoadModule('/src/world/regions/centralCampus.js'),
        server.ssrLoadModule('/src/world/regions/northCampus.js'),
        server.ssrLoadModule('/src/world/regions/engQuad.js'),
        server.ssrLoadModule('/src/world/regions/agQuadAthletics.js'),
        server.ssrLoadModule('/src/world/regions/westCollegetown.js'),
        server.ssrLoadModule('/src/world/streetscape.js'),
        server.ssrLoadModule('/src/world/sectors/index.js'),
        server.ssrLoadModule('/src/world/optimizer.js'),
      ]);

      const campusData = campus || readJson('public/data/cornell_campus.json');
      const buildingCatalog = { ...(buildingCatalogRaw || readJson('public/data/building_catalog.json')) };
      const sectorOverrides = getSectorBuildingOverrides();
      for (const [bName, bSpec] of Object.entries(sectorOverrides)) {
        buildingCatalog[bName] = { ...(buildingCatalog[bName] || {}), ...bSpec };
      }

      const scene = new THREE.Scene();
      const terrain = new CampusTerrain(campusData.terrain, campusData.waters);
      if (terrain.terrainMesh) terrain.terrainMesh.userData.noBatch = true;
      optimizeStaticGroup(terrain.group, { shadowRadiusThreshold: 9999, chunkSize: 320 });
      freezeStaticTransforms(terrain.group);
      scene.add(terrain.group);

      const campusBuilder = new CampusBuilder(campusData, terrain, buildingCatalog);
      if (campusBuilder._detailMats?.roofFlash) campusBuilder._detailMats.roofFlash.userData.noBake = true;
      optimizeStaticGroup(campusBuilder.group, { shadowRadiusThreshold: 8.5, chunkSize: 360 });
      freezeStaticTransforms(campusBuilder.group);
      scene.add(campusBuilder.group);

      const weather = new WeatherSystem(scene, terrain, campusBuilder);

      const makeSignTexture = (text, bg = '#B31B1B', fg = '#FFFFFF', w = 512, h = 128) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const c2d = c.getContext('2d');
        c2d.fillStyle = bg;
        c2d.fillRect(0, 0, w, h);
        c2d.fillStyle = fg;
        c2d.fillText(text, w / 2, h / 2);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      };

      const animatables = [];
      const ctx = {
        scene,
        getHeight: (x, z) => terrain.getHeight(x, z),
        makeSignTexture,
        animatables,
        nightLights: weather.nightLights,
      };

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
      for (const [name, fn] of builders) {
        try {
          const res = fn(ctx);
          if (res?.group) {
            if (fn === buildStreetscape) {
              optimizeStaticGroup(res.group, { shadowRadiusThreshold: 5.5, chunkSize: 240 });
              freezeStaticTransforms(res.group);
            } else if (fn !== buildAllSectors) {
              regionGroups.push(res.group);
            }
            if (!res.group.parent) scene.add(res.group);
          }
        } catch (err) {
          fail(`${name}: ${err?.message || String(err)}`);
        }
      }

      markAnimatedObjects(regionGroups, animatables);
      for (const rg of regionGroups) {
        optimizeStaticGroup(rg, { shadowRadiusThreshold: 5.5 });
        freezeStaticTransforms(rg);
      }
      weather.apply();

      // onBeforeCompile never runs without WebGL, so patched-material uniforms are read from their owners.
      const uniformBags = [];
      for (const [ownerName, owner] of [['weather', weather], ['terrain', terrain], ['campusBuilder', campusBuilder]]) {
        for (const key of Object.keys(owner)) {
          if (/uniforms$/i.test(key) && owner[key]) uniformBags.push([`${ownerName}.${key}`, owner, key]);
        }
      }
      const auditUniformBags = (phase) => {
        let count = 0;
        for (const [label, owner, key] of uniformBags) count += auditUniforms(owner[key], label, phase, fail);
        return count;
      };

      const auditSceneFiniteness = (phase, checkGeometries) => {
        scene.updateMatrixWorld(true);
        let objects = 0;
        let instances = 0;
        let geometries = 0;
        let uniforms = auditUniformBags(phase);
        const checkedMats = new Set();
        const auditMaterialAndUniforms = (mat, ownerLabel) => {
          if (!mat || checkedMats.has(mat)) return;
          checkedMats.add(mat);
          const label = `${mat.type} "${mat.name || 'unnamed'}" of ${ownerLabel}`;
          uniforms += auditUniforms(mat.uniforms, label, phase, fail);
          const patched = mat.userData?.shader?.uniforms;
          if (patched && patched !== mat.uniforms) uniforms += auditUniforms(patched, label, phase, fail);
          for (const key of MATERIAL_SCALARS) {
            if (mat[key] !== undefined && mat[key] !== null && !Number.isFinite(mat[key])) {
              fail(`non-finite material ${key} (${mat[key]}) on ${label} (${phase})`);
            }
          }
          for (const key of MATERIAL_COLORS) {
            if (mat[key]?.isColor && !isFiniteColor(mat[key])) fail(`non-finite material ${key} on ${label} (${phase})`);
          }
        };
        const checkedGeos = checkGeometries ? new Set() : null;
        scene.traverse((obj) => {
          objects++;
          const label = `${obj.type} "${obj.name || 'unnamed'}"`;
          const p = obj.position;
          const s = obj.scale;
          const q = obj.quaternion;
          const r = obj.rotation;
          const local = obj.matrix?.elements;
          const m = obj.matrixWorld?.elements;
          if (
            !Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z) ||
            !Number.isFinite(s.x) || !Number.isFinite(s.y) || !Number.isFinite(s.z) ||
            !Number.isFinite(q.x) || !Number.isFinite(q.y) || !Number.isFinite(q.z) || !Number.isFinite(q.w) ||
            !Number.isFinite(r.x) || !Number.isFinite(r.y) || !Number.isFinite(r.z)
          ) {
            fail(`non-finite local transform on ${obj.type} "${obj.name || 'unnamed'}" (${phase})`);
          } else {
            const badLocal = local ? firstNonFinite(local) : -1;
            const badWorld = m ? firstNonFinite(m) : -1;
            if (badLocal >= 0) fail(`non-finite matrix[${badLocal}] on ${label} (${phase})`);
            else if (badWorld >= 0) fail(`non-finite matrixWorld[${badWorld}] on ${label} (${phase})`);
          }
          if (Array.isArray(obj.material)) {
            for (const mat of obj.material) auditMaterialAndUniforms(mat, label);
          } else {
            auditMaterialAndUniforms(obj.material, label);
          }
          if (obj.isInstancedMesh && obj.instanceMatrix?.array) {
            const arr = obj.instanceMatrix.array;
            const count = Math.min(obj.count, Math.floor(arr.length / 16));
            instances += count;
            const badMatrix = firstNonFinite(arr, count * 16);
            if (badMatrix >= 0) {
              fail(`non-finite instanceMatrix on ${label} at instance ${Math.floor(badMatrix / 16)} (${phase})`);
            }
            const colors = obj.instanceColor?.array;
            const badColor = colors ? firstNonFinite(colors, Math.min(count * 3, colors.length)) : -1;
            if (badColor >= 0) {
              fail(`non-finite instanceColor on ${label} at instance ${Math.floor(badColor / 3)} (${phase})`);
            }
          }
          if (checkGeometries && (obj.isMesh || obj.isLine || obj.isPoints) && obj.geometry?.attributes?.position?.array) {
            const geo = obj.geometry;
            if (!checkedGeos.has(geo)) {
              checkedGeos.add(geo);
              geometries++;
              for (const attrName of ['position', 'normal', 'uv', 'color']) {
                const attr = geo.attributes[attrName];
                if (!attr?.array) continue;
                const bad = firstNonFinite(attr.array);
                if (bad >= 0) {
                  const stride = attr.data?.stride || attr.itemSize || 3;
                  fail(`non-finite ${attrName} attribute on ${label} at vertex ${Math.floor(bad / stride)} (${phase})`);
                }
              }
            }
          }
        });
        return { objects, instances, geometries, materials: checkedMats.size, uniforms };
      };

      const initialAudit = auditSceneFiniteness('post-build', true);

      const weatherShaderMats = new Set();
      for (const root of Object.values(weather)) {
        if (!root?.isObject3D || root === scene) continue;
        root.traverse((obj) => {
          for (const mat of [obj.material].flat()) if (mat?.isShaderMaterial) weatherShaderMats.add(mat);
        });
      }
      if (!weatherShaderMats.size) fail('no weather ShaderMaterials found to audit');

      const assertTelemetryNum = (obj, getter, field, pred, tag) => {
        const v = obj?.[field];
        if (!Number.isFinite(v) || (pred && !pred(v))) {
          fail(`${getter}.${field} invalid (${v}) at ${tag}`);
        }
      };

      const qualities = ['high', 'med', 'eco'];
      const weathers = ['clear', 'rain', 'winter'];
      const seasons = ['spring', 'autumn', 'winter'];
      const hours = [0, 5.5, 13.25, 18.75, 22.5];
      const playerPos = new THREE.Vector3(0, terrain.getHeight(0, 0) + 1.7, 0);
      const UNIT_RANGE_ATMO_FIELDS = [
        'rainbowStrength',
        'solarHaloStrength',
        'groundBounceWarmth',
        'lightningStrength',
        'weatherTransition',
        'stormCloudDarkening',
        'moonRimGlow',
        'ridgeAlpenglow',
      ];
      let expRef = null;
      let shRef = null;
      let atmoRef = null;
      let postFxRef = null;
      let atmoFieldCount = 0;
      let stateCount = 0;
      let elapsed = 0;
      for (const q of qualities) {
        weather.setQualityTier(q);
        for (const w of weathers) {
          for (const s of seasons) {
            weather.setWeather(w);
            weather.setSeason(s);
            for (const h of hours) {
              stateCount++;
              elapsed += 0.05;
              const tag = `${q}/${w}/${s}/${h}h`;
              try {
                weather.setTimeOfDay(h);
                weather.update(0.016, playerPos, elapsed);
              } catch (err) {
                fail(`weather (${tag}): ${err?.message || String(err)}`);
                continue;
              }
              const sp = weather.sun?.position;
              if (
                !Number.isFinite(weather.sun?.intensity) ||
                !Number.isFinite(weather.hemi?.intensity) ||
                !Number.isFinite(scene.fog?.density) ||
                !Number.isFinite(weather.sun?.shadow?.bias) ||
                !sp ||
                !Number.isFinite(sp.x) ||
                !Number.isFinite(sp.y) ||
                !Number.isFinite(sp.z)
              ) {
                fail(`non-finite lighting value at ${tag}`);
              }

              if (!isFiniteVec3(weather.sun?.target?.position)) fail(`non-finite sun.target.position at ${tag}`);
              for (const [name, color] of [
                ['sun.color', weather.sun?.color],
                ['hemi.color', weather.hemi?.color],
                ['hemi.groundColor', weather.hemi?.groundColor],
                ['fog.color', scene.fog?.color],
              ]) {
                if (!isFiniteColor(color)) fail(`non-finite ${name} at ${tag}`);
              }
              for (const mat of weatherShaderMats) {
                auditUniforms(mat.uniforms, `weather ShaderMaterial "${mat.name || 'unnamed'}"`, tag, fail);
              }
              auditUniformBags(tag);

              const exp = weather.getExposureState();
              if (expRef === null) expRef = exp;
              else if (exp !== expRef) fail(`getExposureState() allocated a new object at ${tag}`);
              assertTelemetryNum(exp, 'getExposureState()', 'current', (v) => v > 0 && v < 5, tag);
              assertTelemetryNum(exp, 'getExposureState()', 'target', (v) => v > 0 && v < 5, tag);
              assertTelemetryNum(exp, 'getExposureState()', 'gorgeFactor', (v) => v >= 0 && v <= 1, tag);

              const sh = weather.getShadowStats();
              if (shRef === null) shRef = sh;
              else if (sh !== shRef) fail(`getShadowStats() allocated a new object at ${tag}`);
              assertTelemetryNum(sh, 'getShadowStats()', 'mapSize', (v) => v > 0, tag);
              assertTelemetryNum(sh, 'getShadowStats()', 'frustumHalf', (v) => v > 0, tag);
              assertTelemetryNum(sh, 'getShadowStats()', 'texelSize', (v) => v > 0, tag);
              assertTelemetryNum(sh, 'getShadowStats()', 'bias', null, tag);
              assertTelemetryNum(sh, 'getShadowStats()', 'normalBias', null, tag);
              assertTelemetryNum(sh, 'getShadowStats()', 'radius', (v) => v >= 0, tag);

              const atmo = weather.getAtmosphereTelemetry();
              if (atmoRef === null) atmoRef = atmo;
              else if (atmo !== atmoRef) fail(`getAtmosphereTelemetry() allocated a new object at ${tag}`);
              if (!isObject(atmo)) {
                fail(`getAtmosphereTelemetry() did not return an object at ${tag}`);
              } else {
                const expectedWeather = w === 'winter' && s !== 'winter' ? 'clear' : w;
                if (atmo.weather !== expectedWeather) {
                  fail(`getAtmosphereTelemetry().weather expected "${expectedWeather}", got "${atmo.weather}" at ${tag}`);
                }
                if (atmo.season !== s) {
                  fail(`getAtmosphereTelemetry().season expected "${s}", got "${atmo.season}" at ${tag}`);
                }
                if (!isNonEmptyString(atmo.timeLabel)) {
                  fail(`getAtmosphereTelemetry().timeLabel invalid (${atmo.timeLabel}) at ${tag}`);
                }
                assertTelemetryNum(atmo, 'getAtmosphereTelemetry()', 'timeHours', (v) => v >= 0 && v <= 24, tag);
                assertTelemetryNum(atmo, 'getAtmosphereTelemetry()', 'rainWetness', (v) => v >= 0 && v <= 1, tag);
                assertTelemetryNum(atmo, 'getAtmosphereTelemetry()', 'sunShaftStrength', (v) => v >= 0, tag);
                assertTelemetryNum(atmo, 'getAtmosphereTelemetry()', 'cloudDapple', (v) => v > 0, tag);
                assertTelemetryNum(atmo, 'getAtmosphereTelemetry()', 'valleyMistOpacity', (v) => v >= 0, tag);
                assertTelemetryNum(atmo, 'getAtmosphereTelemetry()', 'fogAltitudeScale', (v) => v > 0, tag);
                for (const field of UNIT_RANGE_ATMO_FIELDS) {
                  assertTelemetryNum(atmo, 'getAtmosphereTelemetry()', field, (v) => v >= 0 && v <= 1, tag);
                }
                const atmoEntries = Object.entries(atmo);
                if (atmoEntries.length > atmoFieldCount) atmoFieldCount = atmoEntries.length;
                for (const [k, v] of atmoEntries) {
                  if (v === null || v === undefined) {
                    fail(`getAtmosphereTelemetry().${k} is ${v} at ${tag}`);
                  } else if (typeof v === 'number' && !Number.isFinite(v)) {
                    fail(`getAtmosphereTelemetry().${k} non-finite (${v}) at ${tag}`);
                  }
                }
              }

              const postFx = weather.getPostFxProfile();
              if (postFxRef === null) postFxRef = postFx;
              else if (postFx !== postFxRef) fail(`getPostFxProfile() allocated a new object at ${tag}`);
              assertTelemetryNum(postFx, 'getPostFxProfile()', 'bloomStrength', (v) => v >= 0, tag);
              assertTelemetryNum(postFx, 'getPostFxProfile()', 'bloomRadius', (v) => v >= 0, tag);
              assertTelemetryNum(postFx, 'getPostFxProfile()', 'bloomThreshold', (v) => v >= 0, tag);

              const wState = weather.getState();
              for (let i = 0; i < animatables.length; i++) {
                const a = animatables[i];
                if (typeof a?.update !== 'function') continue;
                try {
                  a.update(elapsed, 0.016, wState);
                } catch (err) {
                  fail(`animatable[${i}] (${tag}): ${err?.message || String(err)}`);
                }
              }
            }
          }
        }
      }

      const finalAudit = auditSceneFiniteness('post-sweep', false);
      if (finalAudit.objects > initialAudit.objects) {
        fail(`post-sweep object leak: ${finalAudit.objects} > post-build ${initialAudit.objects}`);
      }
      if (finalAudit.materials > initialAudit.materials) {
        fail(`post-sweep material leak: ${finalAudit.materials} > post-build ${initialAudit.materials}`);
      }
      if (finalAudit.uniforms > initialAudit.uniforms) {
        fail(`post-sweep uniform leak: ${finalAudit.uniforms} > post-build ${initialAudit.uniforms}`);
      }

      let hemiCount = 0;
      let dirCount = 0;
      let bannedLightCount = 0;
      scene.traverse((obj) => {
        if (obj.isPointLight || obj.isSpotLight || obj.isRectAreaLight) {
          bannedLightCount++;
          fail(`disallowed light in scene: ${obj.type} (${obj.name || 'unnamed'})`);
        } else if (obj.isHemisphereLight) {
          hemiCount++;
        } else if (obj.isDirectionalLight) {
          dirCount++;
        }
      });
      if (hemiCount !== 1) fail(`expected 1 HemisphereLight, got ${hemiCount}`);
      if (dirCount !== 1) fail(`expected 1 DirectionalLight, got ${dirCount}`);

      for (const issue of consoleIssues) fail(issue);

      return `${stateCount} states swept, ${atmoFieldCount} atmosphere telemetry fields, ${finalAudit.objects} objects / ${finalAudit.instances} instances / ${initialAudit.geometries} geometries audited, post-build ${initialAudit.materials} materials / ${initialAudit.uniforms} uniforms, post-sweep ${finalAudit.materials} materials / ${finalAudit.uniforms} uniforms, ${weatherShaderMats.size} weather shaders checked per state, 0 Point/Spot/RectArea lights`;
    } finally {
      if (server) await server.close();
      console.warn = prevWarn;
      console.error = prevError;
      if (hasPrevDoc) globalThis.document = prevDocument;
      else delete globalThis.document;
      if (hasPrevWin) globalThis.window = prevWindow;
      else delete globalThis.window;
    }
  });
}

function requireNonEmptyFile(rel, fail) {
  const stat = fs.statSync(path.join(ROOT, rel), { throwIfNoEntry: false });
  if (!stat?.isFile()) fail(`${rel} is missing (run "npm run build")`);
  else if (stat.size === 0) fail(`${rel} is empty`);
}

async function verifyBuild() {
  console.log('Build checks');

  await check('dist/index.html asset paths', (fail) => {
    if (!fs.existsSync(path.join(ROOT, 'dist/index.html'))) {
      throw new Error('dist/index.html is missing (run "npm run build")');
    }
    const html = readText('dist/index.html');
    for (const [match] of html.matchAll(/(?:src|href)\s*=\s*["']\/assets\/[^"']*["']/g)) {
      fail(`root-absolute asset URL: ${match}`);
    }
    for (const [match] of html.matchAll(/(?:src|href)\s*=\s*["']\/data\/[^"']*["']|['"`]\/data\/[^'"`]*['"`]/g)) {
      fail(`root-absolute /data/ reference: ${match}`);
    }
    const assetRefs = [...html.matchAll(/(?:src|href)\s*=\s*["']\.\/(assets\/[^"'?#]+)["']/g)];
    if (!assetRefs.length) fail('no relative ./assets/ reference found');
    for (const [, relAsset] of assetRefs) {
      requireNonEmptyFile(`dist/${relAsset}`, fail);
    }
    const linkTags = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]);
    for (const file of ['cornell_campus.json', 'building_catalog.json']) {
      const hrefRe = new RegExp(`\\bhref\\s*=\\s*["']\\./data/${file.replace('.', '\\.')}["']`);
      const hasPreload = linkTags.some(
        (tag) =>
          /\brel\s*=\s*["']preload["']/i.test(tag) &&
          /\bas\s*=\s*["']fetch["']/i.test(tag) &&
          hrefRe.test(tag)
      );
      if (!hasPreload) {
        fail(`missing fetch preload link for ./data/${file}`);
      }
    }
    return `${assetRefs.length} asset link(s) and 2 data preload(s) verified`;
  });

  await check('dist/assets bundles', (fail) => {
    const dir = path.join(ROOT, 'dist/assets');
    if (!fs.existsSync(dir)) throw new Error('dist/assets is missing (run "npm run build")');
    const files = fs.readdirSync(dir);
    const js = files.filter((f) => f.endsWith('.js'));
    const css = files.filter((f) => f.endsWith('.css'));
    const hasAppEntry = js.some((f) => f.startsWith('index-'));
    if (!hasAppEntry) fail('no index-*.js application entry bundle');
    if (!js.some((f) => f.startsWith('three-'))) fail('no three-*.js vendor chunk');
    const regionChunks = js.filter((f) => f.startsWith('world-regions-'));
    if (regionChunks.length < 5) fail(`expected >= 5 world-regions-*.js chunks, got ${regionChunks.length}`);
    const sectorChunks = js.filter((f) => f.startsWith('world-sectors-'));
    if (sectorChunks.length < 4) fail(`expected >= 4 world-sectors-*.js chunks, got ${sectorChunks.length}`);
    for (const prefix of [
      'app-ui-',
      'app-weather-',
      'app-systems-',
      'app-entities-',
      'world-terrain-',
      'world-campus-',
      'world-streetscape-',
      'world-regions-central-',
      'world-regions-north-',
      'world-regions-ag-',
      'world-regions-west-',
      'world-regions-eng-',
    ]) {
      if (!js.some((f) => f.startsWith(prefix))) fail(`no ${prefix}*.js chunk`);
    }
    if (!css.length) fail('no .css bundle');
    for (const f of [...js, ...css]) requireNonEmptyFile(`dist/assets/${f}`, fail);
    let maxBytes = 0;
    let maxNonThreeBytes = 0;
    let maxNonThreeName = 'none';
    let totalJsBytes = 0;
    for (const f of js) {
      const size = fs.statSync(path.join(dir, f)).size;
      totalJsBytes += size;
      if (size > maxBytes) maxBytes = size;
      if (size > MAX_JS_CHUNK_BYTES) {
        fail(`${f} is ${(size / 1000).toFixed(1)} kB (limit: ${MAX_JS_CHUNK_BYTES / 1000} kB)`);
      }
      if (!f.startsWith('three-')) {
        if (size > maxNonThreeBytes) {
          maxNonThreeBytes = size;
          maxNonThreeName = f;
        }
        if (size > MAX_NON_THREE_JS_CHUNK_BYTES) {
          fail(`${f} is ${(size / 1000).toFixed(1)} kB (non-three limit: ${MAX_NON_THREE_JS_CHUNK_BYTES / 1000} kB)`);
        }
      }
      const isAppEntry = f.startsWith('index-');
      if (isAppEntry && size > MAX_APP_ENTRY_JS_BYTES) {
        fail(`app entry ${f} is ${(size / 1000).toFixed(1)} kB (limit: ${MAX_APP_ENTRY_JS_BYTES / 1000} kB)`);
      }
    }
    if (totalJsBytes > MAX_TOTAL_JS_BYTES) {
      fail(`total JS is ${(totalJsBytes / 1000).toFixed(1)} kB (limit: ${MAX_TOTAL_JS_BYTES / 1000} kB)`);
    }
    let totalCssBytes = 0;
    for (const f of css) {
      totalCssBytes += fs.statSync(path.join(dir, f)).size;
    }
    if (totalCssBytes > MAX_CSS_BYTES) {
      fail(`total CSS is ${(totalCssBytes / 1000).toFixed(1)} kB (limit: ${MAX_CSS_BYTES / 1000} kB)`);
    }
    return `${js.length} js (max ${(maxBytes / 1000).toFixed(1)} kB, max non-three ${maxNonThreeName} ${(maxNonThreeBytes / 1000).toFixed(1)} kB, total ${(totalJsBytes / 1000).toFixed(1)} kB), ${css.length} css (total ${(totalCssBytes / 1000).toFixed(1)} kB)`;
  });

  await check('dist/data files', (fail) => {
    for (const name of ['cornell_campus.json', 'building_catalog.json']) {
      const distRel = `dist/data/${name}`;
      const pubRel = `public/data/${name}`;
      requireNonEmptyFile(distRel, fail);
      const distStat = fs.statSync(path.join(ROOT, distRel), { throwIfNoEntry: false });
      const pubStat = fs.statSync(path.join(ROOT, pubRel), { throwIfNoEntry: false });
      if (distStat?.isFile() && pubStat?.isFile() && distStat.size !== pubStat.size) {
        fail(`${distRel} size (${distStat.size} B) differs from ${pubRel} (${pubStat.size} B)`);
      }
    }
    return '2 data files match public/data/ byte size';
  });
}

if (!args.includes('--build-only')) await verifyData();
if (!args.includes('--data-only')) await verifyBuild();

if (failedChecks) {
  console.error(`\nVerification failed: ${failedChecks} check(s)`);
  process.exit(1);
}
console.log('\nVerification passed');
