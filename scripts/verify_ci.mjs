// Data and build gate. Usage: node scripts/verify_ci.mjs [--data-only | --build-only]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_ERRORS_PER_CHECK = 5;
const MAX_JS_CHUNK_BYTES = 900 * 1000;
const MAX_APP_ENTRY_JS_BYTES = 600 * 1000;
const MAX_TOTAL_JS_BYTES = 3500 * 1000;
const MAX_CSS_BYTES = 80 * 1000;
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

const LEGACY_REGION_POINT_LIGHT_CAPS = {
  'src/world/regions/centralCampus.js': 4,
  'src/world/regions/engQuad.js': 4,
  'src/world/regions/northCampus.js': 2,
  'src/world/regions/agQuadAthletics.js': 1,
};
const MAX_LEGACY_REGION_POINT_LIGHTS = 11;
const MAX_LEGACY_SECTOR_POINT_LIGHTS = 53;

const args = process.argv.slice(2);
const unknownArgs = args.filter((a) => a !== '--data-only' && a !== '--build-only');
if (unknownArgs.length || args.length > 1) {
  console.error('Usage: node scripts/verify_ci.mjs [--data-only | --build-only]');
  process.exit(1);
}

let failedChecks = 0;

function check(name, fn) {
  const errors = [];
  let detail = '';
  try {
    detail = fn((msg) => errors.push(msg)) || '';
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

function verifyCampus(campus) {
  check('USGS DEM integrity', (fail) => {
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

  check('buildings', (fail) => checkFeatures(campus, 'buildings', 700, 3, fail, (b, label) => {
    if (!Number.isFinite(b?.h) || b.h <= 0) fail(`${label}: h must be a finite number > 0 (got ${b?.h})`);
  }));
  check('roads', (fail) => checkFeatures(campus, 'roads', 1500, 2, fail));
  check('waters', (fail) => checkFeatures(campus, 'waters', 15, 2, fail));
  check('greens', (fail) => checkFeatures(campus, 'greens', 30, 3, fail));
  check('steps', (fail) => checkFeatures(campus, 'steps', 80, 2, fail));
}

function verifyData() {
  console.log('Data checks');
  let campus = null;

  check('cornell_campus.json structure', (fail) => {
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

  if (campus) verifyCampus(campus);

  check('building_catalog.json', (fail) => {
    const catalog = readJson('public/data/building_catalog.json');
    if (!isObject(catalog)) throw new Error('top level is not an object');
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

  check('source is subpath-safe', (fail) => {
    if (/fetch\(\s*['"`]\/data\//.test(readText('src/main.js'))) {
      fail("src/main.js fetches from root-absolute /data/; use './data/...'");
    }
    if (!/base:\s*['"]\.\/['"]/.test(readText('vite.config.js'))) {
      fail("vite.config.js must set base: './'");
    }
  });

  const srcJsFiles = walkJsFiles('src');

  check('no deprecated THREE.Clock', (fail) => {
    for (const rel of srcJsFiles) {
      const code = stripJsComments(readText(rel));
      const matches = code.match(/\bnew\s+(?:THREE\.)?Clock\b/g);
      if (matches) {
        fail(`${rel}: found ${matches.length} deprecated THREE.Clock instantiation(s)`);
      }
    }
    return `${srcJsFiles.length} src files scanned`;
  });

  check('dynamic light performance budget', (fail) => {
    let regionPointLights = 0;
    let sectorPointLights = 0;
    for (const rel of srcJsFiles) {
      const code = stripJsComments(readText(rel));
      const spotMatches = code.match(/\bnew\s+(?:THREE\.)?SpotLight\b/g);
      if (spotMatches) {
        fail(`${rel}: ${spotMatches.length} SpotLight(s) not allowed (limit: 0)`);
      }
      const pointMatches = code.match(/\bnew\s+(?:THREE\.)?PointLight\b/g);
      if (!pointMatches) continue;
      const count = pointMatches.length;
      if (rel.startsWith('src/world/sectors/')) {
        sectorPointLights += count;
      } else if (Object.prototype.hasOwnProperty.call(LEGACY_REGION_POINT_LIGHT_CAPS, rel)) {
        regionPointLights += count;
        const cap = LEGACY_REGION_POINT_LIGHT_CAPS[rel];
        if (count > cap) {
          fail(`${rel}: ${count} PointLight(s) exceeds legacy cap ${cap}`);
        }
      } else {
        fail(`${rel}: ${count} PointLight(s) not allowed (limit: 0)`);
      }
    }
    if (regionPointLights > MAX_LEGACY_REGION_POINT_LIGHTS) {
      fail(`src/world/regions/ total: ${regionPointLights} PointLight(s) exceeds cap ${MAX_LEGACY_REGION_POINT_LIGHTS}`);
    }
    if (sectorPointLights > MAX_LEGACY_SECTOR_POINT_LIGHTS) {
      fail(`src/world/sectors/ total: ${sectorPointLights} PointLight(s) exceeds cap ${MAX_LEGACY_SECTOR_POINT_LIGHTS}`);
    }
    return `0 SpotLights, 0 new PointLights (legacy: ${regionPointLights}/${MAX_LEGACY_REGION_POINT_LIGHTS} regions, ${sectorPointLights}/${MAX_LEGACY_SECTOR_POINT_LIGHTS} sectors)`;
  });
}

function requireNonEmptyFile(rel, fail) {
  const stat = fs.statSync(path.join(ROOT, rel), { throwIfNoEntry: false });
  if (!stat?.isFile()) fail(`${rel} is missing (run "npm run build")`);
  else if (stat.size === 0) fail(`${rel} is empty`);
}

function verifyBuild() {
  console.log('Build checks');

  check('dist/index.html asset paths', (fail) => {
    if (!fs.existsSync(path.join(ROOT, 'dist/index.html'))) {
      throw new Error('dist/index.html is missing (run "npm run build")');
    }
    const html = readText('dist/index.html');
    for (const [match] of html.matchAll(/(?:src|href)\s*=\s*["']\/assets\/[^"']*["']/g)) {
      fail(`root-absolute asset URL: ${match}`);
    }
    if (!/(?:src|href)\s*=\s*["']\.\/assets\//.test(html)) fail('no relative ./assets/ reference found');
  });

  check('dist/assets bundles', (fail) => {
    const dir = path.join(ROOT, 'dist/assets');
    if (!fs.existsSync(dir)) throw new Error('dist/assets is missing (run "npm run build")');
    const files = fs.readdirSync(dir);
    const js = files.filter((f) => f.endsWith('.js'));
    const css = files.filter((f) => f.endsWith('.css'));
    const hasAppEntry = js.some((f) => !f.startsWith('three-') && !f.startsWith('world-'));
    if (!hasAppEntry) fail('no application .js bundle');
    if (!js.some((f) => f.startsWith('three-'))) fail('no three-*.js vendor chunk');
    if (!js.some((f) => f.startsWith('world-regions-'))) fail('no world-regions-*.js chunk');
    const sectorChunks = js.filter((f) => f.startsWith('world-sectors-'));
    if (sectorChunks.length < 2) fail(`expected >= 2 world-sectors-*.js chunks, got ${sectorChunks.length}`);
    if (!css.length) fail('no .css bundle');
    for (const f of [...js, ...css]) requireNonEmptyFile(`dist/assets/${f}`, fail);
    let maxBytes = 0;
    let totalJsBytes = 0;
    for (const f of js) {
      const size = fs.statSync(path.join(dir, f)).size;
      totalJsBytes += size;
      if (size > maxBytes) maxBytes = size;
      if (size > MAX_JS_CHUNK_BYTES) {
        fail(`${f} is ${(size / 1000).toFixed(1)} kB (limit: ${MAX_JS_CHUNK_BYTES / 1000} kB)`);
      }
      const isAppEntry = !f.startsWith('three-') && !f.startsWith('world-');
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
    return `${js.length} js (max ${(maxBytes / 1000).toFixed(1)} kB, total ${(totalJsBytes / 1000).toFixed(1)} kB), ${css.length} css (total ${(totalCssBytes / 1000).toFixed(1)} kB)`;
  });

  check('dist/data files', (fail) => {
    requireNonEmptyFile('dist/data/cornell_campus.json', fail);
    requireNonEmptyFile('dist/data/building_catalog.json', fail);
  });
}

if (!args.includes('--build-only')) verifyData();
if (!args.includes('--data-only')) verifyBuild();

if (failedChecks) {
  console.error(`\nVerification failed: ${failedChecks} check(s)`);
  process.exit(1);
}
console.log('\nVerification passed');
