import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const lambertCache = new WeakMap();
const bakedLambertCache = new Map();
const optimizerCachedMaterials = new WeakSet();
const shaderHookFnIds = new WeakMap();
let nextShaderHookFnId = 1;
const BASE_ON_BEFORE_COMPILE = THREE.Material.prototype.onBeforeCompile;
const BASE_PROGRAM_CACHE_KEY = THREE.Material.prototype.customProgramCacheKey;

function getShaderHookFnId(fn) {
  let id = shaderHookFnIds.get(fn);
  if (id === undefined) {
    id = nextShaderHookFnId++;
    shaderHookFnIds.set(fn, id);
  }
  return id;
}

function isMaterialProtectedFromDispose(mat) {
  if (!mat || !mat.isMaterial || typeof mat.dispose !== 'function') return true;
  if (optimizerCachedMaterials.has(mat)) return true;
  if (hasCustomShaderHook(mat)) return true;
  const ud = mat.userData;
  if (
    ud?.shared ||
    ud?.noDispose ||
    ud?.customShader ||
    ud?.nightEmitter ||
    ud?.keepShaderHook ||
    ud?.keepWetness ||
    ud?.keepPBR
  ) {
    return true;
  }
  return false;
}

function hasCustomShaderHook(mat) {
  if (!mat) return false;
  return Boolean(
    mat.isShaderMaterial ||
    mat.isRawShaderMaterial ||
    mat.uniforms ||
    mat.userData?.nightEmitter ||
    mat.userData?.keepWetness ||
    mat.userData?.keepShaderHook ||
    mat.userData?.customShader ||
    mat.userData?.shader ||
    mat.userData?.shaderUniforms ||
    mat.userData?.uniforms ||
    Object.prototype.hasOwnProperty.call(mat, 'onBeforeCompile') ||
    Object.prototype.hasOwnProperty.call(mat, 'customProgramCacheKey') ||
    (typeof mat.onBeforeCompile === 'function' && mat.onBeforeCompile !== BASE_ON_BEFORE_COMPILE) ||
    (typeof mat.customProgramCacheKey === 'function' && mat.customProgramCacheKey !== BASE_PROGRAM_CACHE_KEY)
  );
}

/**
 * Converts matte MeshStandardMaterial (stone, brick, concrete, wood, foliage, roofs)
 * to MeshLambertMaterial — visually indistinguishable for diffuse matte surfaces while
 * running ~3x faster in WebGL fragment shaders. Reflective glass & metal stay PBR!
 */
function toFastMaterial(mat) {
  if (!mat || !mat.isMeshStandardMaterial) return mat;
  if (mat.userData?.keepPBR || mat.userData?.noFastMatte || mat.toneMapped === false) return mat;
  if (hasCustomShaderHook(mat)) return mat;
  const emHex = mat.emissive ? mat.emissive.getHex() : 0;
  const emInt = mat.emissiveIntensity ?? 1;
  if (emHex !== 0 && emInt > 0.01) return mat;
  if (
    (mat.metalness ?? 0) > 0.15 ||
    (mat.roughness ?? 1) < 0.55 ||
    (mat.envMapIntensity ?? 1) > 1.05 ||
    mat.normalMap ||
    mat.roughnessMap ||
    mat.metalnessMap ||
    mat.envMap ||
    mat.bumpMap
  ) {
    return mat;
  }
  if (lambertCache.has(mat)) return lambertCache.get(mat);
  const lambert = new THREE.MeshLambertMaterial({
    name: mat.name ? `${mat.name} [fast-matte]` : 'fast-matte-lambert',
    color: mat.color ? mat.color.clone() : new THREE.Color(0xffffff),
    map: mat.map || null,
    alphaMap: mat.alphaMap || null,
    emissive: mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000),
    emissiveIntensity: mat.emissiveIntensity ?? 1,
    emissiveMap: mat.emissiveMap || null,
    transparent: Boolean(mat.transparent),
    opacity: mat.opacity ?? 1,
    alphaTest: mat.alphaTest ?? 0,
    blending: mat.blending ?? THREE.NormalBlending,
    side: mat.side ?? THREE.FrontSide,
    flatShading: Boolean(mat.flatShading),
    vertexColors: Boolean(mat.vertexColors),
    depthWrite: mat.depthWrite !== undefined ? mat.depthWrite : true,
    polygonOffset: Boolean(mat.polygonOffset),
    polygonOffsetFactor: mat.polygonOffsetFactor ?? 0,
    polygonOffsetUnits: mat.polygonOffsetUnits ?? 0,
    fog: mat.fog !== undefined ? mat.fog : true,
  });
  lambertCache.set(mat, lambert);
  optimizerCachedMaterials.add(lambert);
  return lambert;
}

function canBakeColor(mat, geometry, obj) {
  if (!mat) return false;
  if (
    mat.toneMapped === false ||
    mat.userData?.keepPBR ||
    mat.userData?.keepWetness ||
    mat.userData?.keepShaderHook ||
    mat.userData?.customShader ||
    mat.userData?.nightEmitter ||
    obj?.userData?.keepPBR ||
    obj?.userData?.keepWetness ||
    obj?.userData?.keepShaderHook ||
    obj?.userData?.customShader ||
    obj?.userData?.nightEmitter
  ) return false;
  if (hasCustomShaderHook(mat)) return false;
  const isLambert = mat.isMeshLambertMaterial;
  const isStandard = mat.type === 'MeshStandardMaterial';
  if (!isLambert && !isStandard) return false;
  if (isStandard && (
    mat.normalMap ||
    mat.bumpMap ||
    mat.roughnessMap ||
    mat.metalnessMap ||
    mat.aoMap ||
    mat.lightMap ||
    mat.displacementMap ||
    mat.envMap
  )) {
    return false;
  }
  if (mat.userData?.noBake || obj?.userData?.noBake) return false;
  if (mat.map || mat.alphaMap || mat.emissiveMap) return false;
  if (mat.transparent) return false;
  if ((mat.alphaTest ?? 0) !== 0) return false;
  if (mat.wireframe) return false;
  if (mat.vertexColors) return false;
  if (geometry?.attributes?.color) return false;
  const c = mat.color;
  if (!c || c.r < 0 || c.r > 1 || c.g < 0 || c.g > 1 || c.b < 0 || c.b > 1) return false;
  const emHex = mat.emissive ? mat.emissive.getHex() : 0;
  const emInt = mat.emissiveIntensity ?? 1;
  if (emHex !== 0 && emInt > 0.01) return false;
  return true;
}

function getSharedBakedLambert(mat) {
  if (hasCustomShaderHook(mat)) return mat;
  const polyOffset = mat.polygonOffset ? 1 : 0;
  const keyParts = [
    mat.type,
    mat.side ?? THREE.FrontSide,
    mat.flatShading ? 1 : 0,
    mat.fog === false ? 0 : 1,
    mat.depthWrite === false ? 0 : 1,
    mat.blending ?? THREE.NormalBlending,
    polyOffset,
    polyOffset ? (mat.polygonOffsetFactor ?? 0) : 0,
    polyOffset ? (mat.polygonOffsetUnits ?? 0) : 0,
  ];
  if (mat.type === 'MeshStandardMaterial') {
    keyParts.push(
      (mat.roughness ?? 1).toFixed(1),
      (mat.metalness ?? 0).toFixed(1),
      (mat.envMapIntensity ?? 1).toFixed(2)
    );
  }
  const key = keyParts.join('|');
  let shared = bakedLambertCache.get(key);
  if (!shared) {
    shared = mat.clone();
    const baseType = mat.type === 'MeshStandardMaterial' ? 'baked-pbr' : 'baked-lambert';
    shared.name = mat.name ? `${baseType}:${mat.name}` : `${baseType}:${key}`;
    shared.color.setHex(0xffffff);
    shared.emissive.setHex(0x000000);
    shared.vertexColors = true;
    bakedLambertCache.set(key, shared);
    optimizerCachedMaterials.add(shared);
  }
  return shared;
}

function materialKey(mat, castShadow, receiveShadow) {
  const color = mat.color ? mat.color.getHexString() : 'none';
  const rawEmissive = mat.emissive ? mat.emissive.getHexString() : '000000';
  const rawEmInt = mat.emissiveIntensity !== undefined ? mat.emissiveIntensity : 0;
  const hasEmissive = rawEmissive !== '000000' && rawEmInt > 0.01;
  const emissive = hasEmissive ? rawEmissive : '000000';
  const emInt = hasEmissive ? rawEmInt.toFixed(2) : '0.00';
  const rough = mat.roughness !== undefined ? mat.roughness.toFixed(1) : '1';
  const metal = mat.metalness !== undefined ? mat.metalness.toFixed(1) : '0';
  const envInt = mat.envMapIntensity !== undefined ? mat.envMapIntensity.toFixed(2) : '1.00';
  const keepPbr = mat.userData?.keepPBR ? 1 : 0;
  const keepWet = mat.userData?.keepWetness ? 1 : 0;
  const keepHook = mat.userData?.keepShaderHook ? 1 : 0;
  const customShaderFlag = mat.userData?.customShader ? 1 : 0;
  const nightEm = mat.userData?.nightEmitter ? 1 : 0;
  const op = mat.opacity !== undefined ? mat.opacity.toFixed(2) : '1';
  const alphaTest = mat.alphaTest !== undefined ? mat.alphaTest.toFixed(2) : '0.00';
  const depthWrite = mat.depthWrite === false ? 0 : 1;
  const fog = mat.fog === false ? 0 : 1;
  const blending = mat.blending ?? THREE.NormalBlending;
  const polyOffset = mat.polygonOffset ? 1 : 0;
  const polyFactor = polyOffset ? (mat.polygonOffsetFactor ?? 0) : 0;
  const polyUnits = polyOffset ? (mat.polygonOffsetUnits ?? 0) : 0;
  const mapId = mat.map ? mat.map.uuid : 'nomap';
  const emMapId = mat.emissiveMap ? mat.emissiveMap.uuid : 'noemmap';
  const bumpId = mat.bumpMap ? mat.bumpMap.uuid : 'nobump';
  const normId = mat.normalMap ? mat.normalMap.uuid : 'nonorm';
  const roughId = mat.roughnessMap ? mat.roughnessMap.uuid : 'norough';
  const metalId = mat.metalnessMap ? mat.metalnessMap.uuid : 'nometal';
  const alphaId = mat.alphaMap ? mat.alphaMap.uuid : 'noalpha';
  const hasCustomCompile =
    typeof mat.onBeforeCompile === 'function' && mat.onBeforeCompile !== BASE_ON_BEFORE_COMPILE;
  const hasPerMatUniforms = Boolean(
    mat.uniforms || mat.userData?.uniforms || mat.userData?.shaderUniforms || mat.userData?.shader
  );
  let rawProgramCacheKey = '';
  if (typeof mat.customProgramCacheKey === 'function' && mat.customProgramCacheKey !== BASE_PROGRAM_CACHE_KEY) {
    try {
      const k = mat.customProgramCacheKey();
      if (k !== undefined && k !== null && String(k).length > 0) {
        rawProgramCacheKey = String(k);
      }
    } catch { /* fall back to uuid */ }
  } else if (typeof mat.customProgramCacheKey === 'string' && mat.customProgramCacheKey.length > 0) {
    rawProgramCacheKey = mat.customProgramCacheKey;
  }
  const shaderHook = rawProgramCacheKey
    ? `${rawProgramCacheKey}#fn${hasCustomCompile ? getShaderHookFnId(mat.onBeforeCompile) : 0}${hasPerMatUniforms ? `#${mat.uuid}` : ''}`
    : (hasCustomShaderHook(mat) ? mat.uuid : 'std');

  return [
    mat.type,
    color,
    emissive,
    emInt,
    rough,
    metal,
    envInt,
    keepPbr,
    keepWet,
    keepHook,
    customShaderFlag,
    nightEm,
    op,
    alphaTest,
    depthWrite,
    fog,
    blending,
    polyOffset,
    polyFactor,
    polyUnits,
    mat.transparent ? 1 : 0,
    mat.flatShading ? 1 : 0,
    mat.side ?? 0,
    mat.vertexColors ? 1 : 0,
    mat.toneMapped === false ? 0 : 1,
    mapId,
    emMapId,
    bumpId,
    normId,
    roughId,
    metalId,
    alphaId,
    shaderHook,
    castShadow ? 1 : 0,
    receiveShadow ? 1 : 0,
  ].join('|');
}

function flipNonIndexedWinding(geom) {
  const pos = geom.attributes.position;
  if (!pos || pos.count < 3) return;
  const triVertCount = pos.count - (pos.count % 3);
  const attrNames = Object.keys(geom.attributes);

  for (const name of attrNames) {
    const attr = geom.attributes[name];
    if (!attr || !attr.array) continue;
    const itemSize = attr.itemSize;
    const arr = attr.array;
    for (let i = 0; i < triVertCount; i += 3) {
      const i1 = (i + 1) * itemSize;
      const i2 = (i + 2) * itemSize;
      for (let k = 0; k < itemSize; k++) {
        const tmp = arr[i1 + k];
        arr[i1 + k] = arr[i2 + k];
        arr[i2 + k] = tmp;
      }
    }
    attr.needsUpdate = true;
  }
}

function normalizeGeometry(geom, matrixWorld, needsUV = true, preserveCustomAttrs = false) {
  const g = geom.index ? geom.toNonIndexed() : geom.clone();
  try {
    return normalizeClonedGeometry(g, matrixWorld, needsUV, preserveCustomAttrs);
  } catch (err) {
    g.dispose();
    throw err;
  }
}

function normalizeClonedGeometry(g, matrixWorld, needsUV, preserveCustomAttrs = false) {
  const isMirrored = matrixWorld.determinant() < 0;
  g.applyMatrix4(matrixWorld);

  if (!preserveCustomAttrs) {
    for (const attr of Object.keys(g.attributes)) {
      if (attr !== 'position' && attr !== 'normal' && attr !== 'uv' && attr !== 'color') {
        g.deleteAttribute(attr);
      }
    }
  }

  if (!needsUV && g.attributes.uv) {
    g.deleteAttribute('uv');
  }

  if (isMirrored) {
    flipNonIndexedWinding(g);
  }

  if (!g.attributes.normal) {
    g.computeVertexNormals();
  }

  if (needsUV && !g.attributes.uv) {
    const count = g.attributes.position.count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }

  const normalAttr = g.attributes.normal;
  if (normalAttr && normalAttr.array instanceof Float32Array) {
    const src = normalAttr.array;
    const packed = new Int16Array(src.length);
    for (let i = 0; i < src.length; i++) {
      const v = src[i];
      const clamped = v < -1 ? -1 : (v > 1 ? 1 : v);
      packed[i] = Math.round(clamped * 32767);
    }
    g.setAttribute('normal', new THREE.BufferAttribute(packed, 3, true));
  }

  return g;
}

function isDynamicObject(obj) {
  if (!obj) return false;
  if (obj.userData?.dynamic || obj.userData?.nightEmitter) return true;
  const mat = obj.material;
  if (mat) {
    if (Array.isArray(mat)) {
      for (let i = 0; i < mat.length; i++) {
        if (mat[i]?.userData?.nightEmitter) return true;
      }
    } else if (mat.userData?.nightEmitter) {
      return true;
    }
  }
  return false;
}

function hasDynamicAncestor(obj, stopAt) {
  let cur = obj;
  while (cur && cur !== stopAt) {
    if (isDynamicObject(cur)) return true;
    cur = cur.parent;
  }
  return isDynamicObject(stopAt);
}

function isEffectivelyVisible(obj, stopAt) {
  let cur = obj;
  while (cur && cur !== stopAt) {
    if (cur.visible === false) return false;
    cur = cur.parent;
  }
  return true;
}

/**
 * Automatically detects every Object3D whose transform is modified by any
 * procedural animatable callback (across both daytime clear and nighttime rain
 * states) and tags it (and its descendants) as dynamic so static batching
 * never freezes animations.
 */
export function markAnimatedObjects(roots, animatables) {
  if (!animatables || animatables.length === 0) return;
  const snapshots = new Map();

  for (const root of roots) {
    if (!root) continue;
    root.traverse((obj) => {
      snapshots.set(obj, {
        px: obj.position.x, py: obj.position.y, pz: obj.position.z,
        rx: obj.rotation.x, ry: obj.rotation.y, rz: obj.rotation.z,
        sx: obj.scale.x, sy: obj.scale.y, sz: obj.scale.z,
        vis: obj.visible,
      });
    });
  }

  const probeStates = [
    { isNight: false, weather: 'clear', timePreset: 'day', timeHours: 14.5, timeOfDay: 14.5 / 24 },
    { isNight: true, weather: 'rain', timePreset: 'night', timeHours: 22.5, timeOfDay: 22.5 / 24 },
    { isNight: false, weather: 'winter', timePreset: 'day', timeHours: 11.0, timeOfDay: 11.0 / 24 },
  ];

  const dynamicSet = new Set();

  for (const probeState of probeStates) {
    for (const a of animatables) {
      if (typeof a?.update === 'function') {
        try { a.update(1.73, 0.032, probeState); } catch { /* ignore */ }
      }
    }

    for (const [obj, s] of snapshots.entries()) {
      const changed =
        Math.abs(obj.position.x - s.px) > 1e-6 ||
        Math.abs(obj.position.y - s.py) > 1e-6 ||
        Math.abs(obj.position.z - s.pz) > 1e-6 ||
        Math.abs(obj.rotation.x - s.rx) > 1e-6 ||
        Math.abs(obj.rotation.y - s.ry) > 1e-6 ||
        Math.abs(obj.rotation.z - s.rz) > 1e-6 ||
        Math.abs(obj.scale.x - s.sx) > 1e-6 ||
        Math.abs(obj.scale.y - s.sy) > 1e-6 ||
        Math.abs(obj.scale.z - s.sz) > 1e-6 ||
        obj.visible !== s.vis;

      if (changed) dynamicSet.add(obj);

      obj.position.set(s.px, s.py, s.pz);
      obj.rotation.set(s.rx, s.ry, s.rz);
      obj.scale.set(s.sx, s.sy, s.sz);
      obj.visible = s.vis;
    }
  }

  for (const obj of dynamicSet) {
    obj.traverse((ch) => { ch.userData.dynamic = true; });
  }
}

/**
 * Collapses static child meshes inside a group into material-batched merged meshes,
 * converts matte diffuse PBR materials to fast Lambert shaders, and optionally
 * partitions dense materials into spatial grid chunks for tight frustum culling.
 */
export function optimizeStaticGroup(
  rootGroup,
  {
    shadowRadiusThreshold = 4.0,
    minShadowHeight = 0.45,
    pruneTransparentShadows = true,
    chunkSize = 0,
    stripLights = false,
    fastMatte = true,
  } = {}
) {
  rootGroup.updateMatrixWorld(true);

  let strippedLights = 0;
  if (stripLights) {
    const lightsToRemove = [];
    rootGroup.traverse((obj) => {
      if (obj.isPointLight || obj.isSpotLight || obj.isRectAreaLight) {
        lightsToRemove.push(obj);
      }
    });
    for (const l of lightsToRemove) {
      if (l.parent) {
        l.parent.remove(l);
        strippedLights++;
      }
    }
  }

  const candidates = [];
  const matCounts = new Map();
  const matBounds = new Map();
  const replacedMaterials = new Set();
  const inputMatUsage = new Map();
  const countInputMat = (m) => {
    if (!m) return;
    if (Array.isArray(m)) {
      for (let i = 0; i < m.length; i++) {
        if (m[i]) inputMatUsage.set(m[i], (inputMatUsage.get(m[i]) || 0) + 1);
      }
    } else {
      inputMatUsage.set(m, (inputMatUsage.get(m) || 0) + 1);
    }
  };
  const disposeUnsharedReplacedMaterials = () => {
    if (replacedMaterials.size === 0) return 0;
    const retainedMats = new Set();
    rootGroup.traverse((obj) => {
      if (!obj.material) return;
      if (Array.isArray(obj.material)) {
        for (let i = 0; i < obj.material.length; i++) {
          if (obj.material[i]) retainedMats.add(obj.material[i]);
        }
      } else {
        retainedMats.add(obj.material);
      }
    });
    const disposedMats = new Set();
    for (const mat of replacedMaterials) {
      if (!mat || retainedMats.has(mat) || disposedMats.has(mat)) continue;
      if (isMaterialProtectedFromDispose(mat)) continue;
      if ((inputMatUsage.get(mat) || 0) !== 1) continue;
      try {
        const cachedFast = lambertCache.get(mat);
        mat.dispose();
        lambertCache.delete(mat);
        disposedMats.add(mat);
        if (cachedFast && cachedFast !== mat && !retainedMats.has(cachedFast) && !disposedMats.has(cachedFast)) {
          try {
            cachedFast.dispose();
            optimizerCachedMaterials.delete(cachedFast);
            disposedMats.add(cachedFast);
          } catch { /* ignore */ }
        }
      } catch { /* ignore */ }
    }
    return disposedMats.size;
  };
  const tmpScale = new THREE.Vector3();
  const tmpCenter = new THREE.Vector3();
  const tmpBox = new THREE.Box3();
  const tmpSize = new THREE.Vector3();
  let prunedShadowCasters = 0;
  let instancedShadowCasters = 0;
  let fastMatteConverted = 0;
  let instancedMeshes = 0;
  let chunksCreated = 0;
  let hiddenSkipped = 0;
  let colorBaked = 0;
  let customShaderPreserved = 0;

  rootGroup.traverse((obj) => {
    if (obj.isInstancedMesh) {
      countInputMat(obj.material);
      instancedMeshes++;
      if (obj.castShadow && !obj.userData?.forceCastShadow && obj.geometry) {
        if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
        obj.getWorldScale(tmpScale);
        const maxScale = Math.max(Math.abs(tmpScale.x), Math.abs(tmpScale.y), Math.abs(tmpScale.z));
        const baseRadius = (obj.geometry.boundingSphere?.radius || 0) * maxScale;
        if (baseRadius < 0.55) {
          obj.castShadow = false;
          prunedShadowCasters++;
        }
      }
      if (obj.castShadow) instancedShadowCasters++;

      const isDynamic = hasDynamicAncestor(obj, rootGroup);
      if (isDynamic) {
        if (!obj.userData?.allowDynamicCull) {
          obj.frustumCulled = false;
        }
      } else {
        if (obj.count > 0) {
          try {
            obj.computeBoundingSphere();
            obj.computeBoundingBox();
          } catch { /* ignore */ }
        }
        if (
          obj.material &&
          !Array.isArray(obj.material) &&
          (hasCustomShaderHook(obj.material) || obj.userData?.keepShaderHook || obj.userData?.customShader)
        ) {
          customShaderPreserved++;
        } else if (
          fastMatte &&
          obj.material &&
          !Array.isArray(obj.material) &&
          obj.material.isMeshStandardMaterial &&
          !obj.userData?.keepPBR &&
          !obj.userData?.keepWetness &&
          !obj.userData?.keepShaderHook &&
          !obj.userData?.customShader
        ) {
          const emHex = obj.material.emissive ? obj.material.emissive.getHex() : 0;
          const emInt = obj.material.emissiveIntensity ?? 1;
          if (emHex === 0 || emInt <= 0.01) {
            const fast = toFastMaterial(obj.material);
            if (fast !== obj.material) {
              replacedMaterials.add(obj.material);
              obj.material = fast;
              fastMatteConverted++;
            }
          }
        }
      }
      return;
    }

    if (!obj.isMesh || obj.isSkinnedMesh) return;
    countInputMat(obj.material);
    if (hasDynamicAncestor(obj, rootGroup)) return;
    if (Array.isArray(obj.material) || !obj.geometry || !obj.material) return;
    if (obj.userData?.noBatch) return;
    if (!isEffectivelyVisible(obj, rootGroup)) {
      hiddenSkipped++;
      return;
    }

    if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
    if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
    obj.getWorldScale(tmpScale);
    const rawMaxScale = Math.max(Math.abs(tmpScale.x), Math.abs(tmpScale.y), Math.abs(tmpScale.z));
    const maxScale = Number.isFinite(rawMaxScale) ? rawMaxScale : 1;
    const rawRadius = obj.geometry.boundingSphere?.radius;
    const worldRadius = (Number.isFinite(rawRadius) && rawRadius > 0 ? rawRadius : 1) * maxScale;

    let worldHeight = worldRadius * 2;
    let worldFootprint = worldRadius * 2;
    if (obj.geometry.boundingBox && !obj.geometry.boundingBox.isEmpty()) {
      tmpBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
      tmpBox.getSize(tmpSize);
      if (Number.isFinite(tmpSize.y)) worldHeight = tmpSize.y;
      if (Number.isFinite(tmpSize.x) && Number.isFinite(tmpSize.z)) {
        worldFootprint = Math.max(tmpSize.x, tmpSize.z);
      }
    }

    const preserveShader =
      hasCustomShaderHook(obj.material) ||
      Boolean(obj.userData?.keepShaderHook) ||
      Boolean(obj.userData?.customShader);
    if (preserveShader) {
      customShaderPreserved++;
    }
    const origMat = obj.material;
    let mat = (fastMatte && !preserveShader && !obj.userData?.keepPBR && !obj.userData?.keepWetness)
      ? toFastMaterial(origMat)
      : origMat;
    const wasConverted = mat !== origMat;
    if (wasConverted) {
      replacedMaterials.add(origMat);
      fastMatteConverted++;
    }
    let bakeColor = null;
    if (!preserveShader && canBakeColor(mat, obj.geometry, obj)) {
      bakeColor = mat.color;
      const baked = getSharedBakedLambert(mat);
      if (baked !== mat) {
        replacedMaterials.add(mat);
        mat = baked;
      }
      colorBaked++;
    }
    const origCastShadow = Boolean(obj.castShadow);
    let castShadow = false;
    if (origCastShadow) {
      if (obj.userData?.forceCastShadow) {
        castShadow = true;
      } else {
        const tooSmall = worldRadius < shadowRadiusThreshold;
        const tooFlat = worldHeight < minShadowHeight;
        const tooTranslucent =
          pruneTransparentShadows && Boolean(mat.transparent) && (mat.opacity ?? 1) < 0.55;
        const isTallVerticalFeature = worldHeight >= 2.4 && worldRadius >= 1.4;
        castShadow = !tooFlat && !tooTranslucent && (!tooSmall || isTallVerticalFeature);
        if (!castShadow) prunedShadowCasters++;
      }
    }
    const receiveShadow = Boolean(obj.receiveShadow);
    const renderOrder = obj.renderOrder;
    const colorAttr = obj.geometry.attributes.color;
    const vcTag = bakeColor ? 'bake|' : colorAttr ? `vc${colorAttr.itemSize}|` : 'vc0|';
    const matIdTag = bakeColor ? `${mat.uuid}|` : '';
    let customAttrTag = '';
    if (preserveShader) {
      const extraAttrs = [];
      for (const attrName of Object.keys(obj.geometry.attributes)) {
        if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv' && attrName !== 'color') {
          const a = obj.geometry.attributes[attrName];
          extraAttrs.push(`${attrName}:${a?.itemSize ?? 0}`);
        }
      }
      if (extraAttrs.length > 0) {
        extraAttrs.sort();
        customAttrTag = `ca[${extraAttrs.join(',')}]|`;
      }
    }
    const baseKey = `ro${renderOrder}|${vcTag}${customAttrTag}${matIdTag}${materialKey(mat, castShadow, receiveShadow)}`;

    tmpCenter.copy(obj.geometry.boundingSphere.center).applyMatrix4(obj.matrixWorld);
    const cx = Number.isFinite(tmpCenter.x) ? tmpCenter.x : 0;
    const cz = Number.isFinite(tmpCenter.z) ? tmpCenter.z : 0;

    matCounts.set(baseKey, (matCounts.get(baseKey) || 0) + 1);
    let b = matBounds.get(baseKey);
    if (!b) {
      b = { minX: cx, maxX: cx, minZ: cz, maxZ: cz };
      matBounds.set(baseKey, b);
    } else {
      if (cx < b.minX) b.minX = cx;
      if (cx > b.maxX) b.maxX = cx;
      if (cz < b.minZ) b.minZ = cz;
      if (cz > b.maxZ) b.maxZ = cz;
    }

    candidates.push({
      obj,
      mat,
      preserveShader,
      castShadow,
      receiveShadow,
      renderOrder,
      bakeColor,
      baseKey,
      cx,
      cz,
      worldHeight,
      worldFootprint,
    });
  });

  if (candidates.length === 0) {
    const materialsDisposed = disposeUnsharedReplacedMaterials();
    rootGroup.userData.optimizerStats = {
      inputMeshes: 0,
      outputMeshes: 0,
      prunedShadowCasters,
      shadowCasters: instancedShadowCasters,
      fastMatteConverted,
      instancedMeshes,
      chunksCreated: 0,
      strippedLights,
      hiddenSkipped,
      colorBaked,
      geometriesDisposed: 0,
      materialsDisposed,
      customShaderPreserved,
      mergedBuckets: 0,
      fallbackUnmerged: 0,
      estimatedVertexBytes: 0,
      drawCallReduction: 0,
      totalTriangles: 0,
      shadowTriangles: 0,
      spatialChunkCount: 0,
    };
    return rootGroup;
  }

  const buckets = new Map();
  const toRemove = [];

  for (const c of candidates) {
    let chunkKey = '';
    const count = matCounts.get(c.baseKey) || 0;
    let effectiveChunkSize = 0;
    const b = matBounds.get(c.baseKey);
    const span = b ? Math.max(b.maxX - b.minX, b.maxZ - b.minZ) : 0;

    if (chunkSize > 0 && count >= 6) {
      if (span > chunkSize * 0.85) {
        effectiveChunkSize = chunkSize;
      }
    } else if (chunkSize === 0 && count >= 8) {
      if (span > 280) {
        effectiveChunkSize = 200;
      }
    }

    if (effectiveChunkSize === 0 && count >= 2) {
      const wideSpanThreshold = Math.max(chunkSize || 240, 240) * 1.25;
      if (span > wideSpanThreshold) {
        effectiveChunkSize = chunkSize > 0 ? chunkSize : 200;
      }
    }

    if (effectiveChunkSize > 0) {
      const gx = Math.floor(c.cx / effectiveChunkSize);
      const gz = Math.floor(c.cz / effectiveChunkSize);
      chunkKey = `${gx},${gz}|`;
    }

    const key = chunkKey + c.baseKey;
    let bucket = buckets.get(key);
    if (!bucket) {
      if (chunkKey) chunksCreated++;
      bucket = {
        material: c.mat,
        castShadow: c.castShadow,
        receiveShadow: c.receiveShadow,
        renderOrder: c.renderOrder,
        isSpatialChunk: Boolean(chunkKey),
        geoms: [],
      };
      buckets.set(key, bucket);
    }

    const needsUV = Boolean(
      c.mat.map ||
      c.mat.alphaMap ||
      c.mat.emissiveMap ||
      c.mat.bumpMap ||
      c.mat.normalMap ||
      c.mat.roughnessMap ||
      c.mat.metalnessMap ||
      hasCustomShaderHook(c.mat) ||
      c.obj.userData?.keepShaderHook ||
      c.obj.userData?.customShader
    );

    let norm = null;
    try {
      norm = normalizeGeometry(c.obj.geometry, c.obj.matrixWorld, needsUV, c.preserveShader);
      if (c.bakeColor) {
        const count = norm.attributes.position.count;
        const colors = new Uint8Array(count * 3);
        const r = Math.max(0, Math.min(255, Math.round(c.bakeColor.r * 255)));
        const g = Math.max(0, Math.min(255, Math.round(c.bakeColor.g * 255)));
        const b = Math.max(0, Math.min(255, Math.round(c.bakeColor.b * 255)));
        for (let i = 0; i < colors.length; i += 3) {
          colors[i] = r;
          colors[i + 1] = g;
          colors[i + 2] = b;
        }
        norm.setAttribute('color', new THREE.BufferAttribute(colors, 3, true));
      }
      bucket.geoms.push(norm);
      if (c.mat !== bucket.material) replacedMaterials.add(c.mat);
      if (c.obj.material !== bucket.material) replacedMaterials.add(c.obj.material);
      toRemove.push(c.obj);
    } catch {
      // keep original mesh if geometry can't be normalized
      norm?.dispose();
    }
  }

  for (const mesh of toRemove) {
    if (mesh.parent) mesh.parent.remove(mesh);
  }

  const retainedGeoms = new Set();
  rootGroup.traverse((obj) => {
    if (obj.geometry) retainedGeoms.add(obj.geometry);
  });
  const disposedGeoms = new Set();
  for (const mesh of toRemove) {
    const g = mesh.geometry;
    if (g && !retainedGeoms.has(g) && !disposedGeoms.has(g) && !g.userData?.shared) {
      try {
        g.dispose();
        disposedGeoms.add(g);
      } catch { /* ignore */ }
    }
  }
  const geometriesDisposed = disposedGeoms.size;

  const pruneEmpty = (node) => {
    for (let i = node.children.length - 1; i >= 0; i--) {
      const ch = node.children[i];
      if (ch.isGroup && !ch.userData?.dynamic) {
        pruneEmpty(ch);
        if (ch.children.length === 0) node.remove(ch);
      }
    }
  };
  pruneEmpty(rootGroup);

  rootGroup.position.set(0, 0, 0);
  rootGroup.rotation.set(0, 0, 0);
  rootGroup.scale.set(1, 1, 1);
  rootGroup.updateMatrix();
  rootGroup.updateMatrixWorld(true);

  let outputMeshes = 0;
  let outputShadowCasters = instancedShadowCasters;
  let mergedBuckets = 0;
  let fallbackUnmerged = 0;
  let estimatedVertexBytes = 0;
  let totalTriangles = 0;
  let shadowTriangles = 0;
  let spatialChunkCount = 0;

  const addStaticMesh = (geom, bucket) => {
    geom.computeBoundingSphere();
    geom.computeBoundingBox();

    const tris = geom.index
      ? Math.floor(geom.index.count / 3)
      : (geom.attributes?.position ? Math.floor(geom.attributes.position.count / 3) : 0);
    totalTriangles += tris;
    if (bucket.castShadow) shadowTriangles += tris;
    if (bucket.isSpatialChunk) spatialChunkCount++;

    if (geom.attributes) {
      for (const attr of Object.values(geom.attributes)) {
        if (attr?.array?.byteLength) {
          estimatedVertexBytes += attr.array.byteLength;
        }
      }
    }
    if (geom.index?.array?.byteLength) {
      estimatedVertexBytes += geom.index.array.byteLength;
    }

    const mesh = new THREE.Mesh(geom, bucket.material);
    mesh.castShadow = bucket.castShadow;
    mesh.receiveShadow = bucket.receiveShadow;
    mesh.renderOrder = bucket.renderOrder;
    mesh.frustumCulled = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    rootGroup.add(mesh);
    mesh.updateMatrixWorld(true);
    mesh.matrixWorldAutoUpdate = false;
    outputMeshes++;
    if (mesh.castShadow) outputShadowCasters++;
  };

  for (const bucket of buckets.values()) {
    if (bucket.geoms.length === 0) continue;
    let merged = null;
    try {
      merged = bucket.geoms.length === 1
        ? bucket.geoms[0]
        : mergeGeometries(bucket.geoms, false);
    } catch {
      merged = null;
    }

    if (merged) {
      if (bucket.geoms.length > 1) {
        for (const g of bucket.geoms) g.dispose();
      }
      bucket.geoms.length = 0;
      mergedBuckets++;
      addStaticMesh(merged, bucket);
    } else {
      // Safe fallback: never silently drop meshes if mergeGeometries fails
      fallbackUnmerged++;
      for (const g of bucket.geoms) {
        addStaticMesh(g, bucket);
      }
      bucket.geoms.length = 0;
    }
  }

  const drawCallReduction = Math.max(0, candidates.length - outputMeshes);
  const materialsDisposed = disposeUnsharedReplacedMaterials();

  rootGroup.userData.optimizerStats = {
    inputMeshes: candidates.length,
    outputMeshes,
    prunedShadowCasters,
    shadowCasters: outputShadowCasters,
    fastMatteConverted,
    instancedMeshes,
    chunksCreated,
    strippedLights,
    hiddenSkipped,
    colorBaked,
    geometriesDisposed,
    materialsDisposed,
    customShaderPreserved,
    mergedBuckets,
    fallbackUnmerged,
    estimatedVertexBytes,
    drawCallReduction,
    totalTriangles,
    shadowTriangles,
    spatialChunkCount,
  };

  return rootGroup;
}

export function freezeStaticTransforms(root) {
  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    if (hasDynamicAncestor(obj, root) || obj.userData?.dynamic) return;
    if (obj.isInstancedMesh && obj.frustumCulled !== false) {
      if (!obj.boundingSphere) {
        try { obj.computeBoundingSphere(); } catch { /* ignore */ }
      }
      if (!obj.boundingBox) {
        try { obj.computeBoundingBox(); } catch { /* ignore */ }
      }
    } else if (obj.isMesh && obj.geometry) {
      if (!obj.geometry.boundingSphere) {
        try { obj.geometry.computeBoundingSphere(); } catch { /* ignore */ }
      }
      if (!obj.geometry.boundingBox) {
        try { obj.geometry.computeBoundingBox(); } catch { /* ignore */ }
      }
    }
    obj.matrixAutoUpdate = false;
    obj.updateMatrix();
    obj.matrixWorldAutoUpdate = false;
  });
}

/**
 * Zero-allocation runtime distance culler for batched static non-shadow-casting
 * detail chunks. Uses flat Float32Array sphere buffers and +/- hysteresis to
 * avoid popping while never hiding terrain, skyline, or shadow-casting landmarks.
 */
export function createDistanceCuller(
  groups,
  { maxChunkRadius = 95, baseCullDist = 420, hysteresis = 18 } = {}
) {
  const safeMaxRadius = Number.isFinite(maxChunkRadius) && maxChunkRadius > 0 ? maxChunkRadius : 95;
  const safeBaseDist = Number.isFinite(baseCullDist) && baseCullDist > 0 ? baseCullDist : 420;
  const safeHysteresis = Number.isFinite(hysteresis) && hysteresis >= 0 ? hysteresis : 18;
  const entries = [];
  const tmpCenter = new THREE.Vector3();
  const tmpScale = new THREE.Vector3();

  if (Array.isArray(groups)) {
    for (let gIdx = 0; gIdx < groups.length; gIdx++) {
      const root = groups[gIdx];
      if (!root) continue;
      root.updateMatrixWorld(true);
      root.traverse((obj) => {
        if (!obj.isMesh || obj.isInstancedMesh || obj.isSkinnedMesh) return;
        if (obj.castShadow) return;
        if (obj.userData?.noBatch || obj.userData?.noDistanceCull || obj.userData?.dynamic) return;
        if (hasDynamicAncestor(obj, root)) return;
        const geom = obj.geometry;
        if (!geom) return;
        if (!geom.boundingSphere) {
          try { geom.computeBoundingSphere(); } catch { return; }
        }
        const bs = geom.boundingSphere;
        if (!bs || !Number.isFinite(bs.radius)) return;
        obj.getWorldScale(tmpScale);
        const maxScale = Math.max(Math.abs(tmpScale.x), Math.abs(tmpScale.y), Math.abs(tmpScale.z));
        const radius = bs.radius * maxScale;
        if (!Number.isFinite(radius) || radius <= 0 || radius > safeMaxRadius) return;
        tmpCenter.copy(bs.center).applyMatrix4(obj.matrixWorld);
        if (!Number.isFinite(tmpCenter.x) || !Number.isFinite(tmpCenter.y) || !Number.isFinite(tmpCenter.z)) return;
        const tris = geom.index
          ? Math.floor(geom.index.count / 3)
          : (geom.attributes?.position ? Math.floor(geom.attributes.position.count / 3) : 0);
        entries.push({
          mesh: obj,
          cx: tmpCenter.x,
          cy: tmpCenter.y,
          cz: tmpCenter.z,
          radius,
          triangles: tris,
        });
      });
    }
  }

  const count = entries.length;
  const cx = new Float32Array(count);
  const cy = new Float32Array(count);
  const cz = new Float32Array(count);
  const radii = new Float32Array(count);
  const triangles = new Float32Array(count);
  const meshes = new Array(count);

  for (let i = 0; i < count; i++) {
    const e = entries[i];
    cx[i] = e.cx;
    cy[i] = e.cy;
    cz[i] = e.cz;
    radii[i] = e.radius;
    triangles[i] = e.triangles;
    meshes[i] = e.mesh;
  }

  const stats = {
    trackedChunks: count,
    visibleChunks: count,
    culledChunks: 0,
    culledTriangles: 0,
  };

  let lastAx = NaN;
  let lastAy = NaN;
  let lastAz = NaN;
  let lastScale = NaN;

  const update = (anchorPos, distScale = 1) => {
    if (!anchorPos || count === 0) return stats;
    const ax = anchorPos.x;
    const ay = anchorPos.y;
    const az = anchorPos.z;
    if (!Number.isFinite(ax) || !Number.isFinite(ay) || !Number.isFinite(az)) return stats;
    const scale = Number.isFinite(distScale) && distScale > 0 ? distScale : 1;
    if (scale === lastScale) {
      const mdx = ax - lastAx;
      const mdy = ay - lastAy;
      const mdz = az - lastAz;
      if (mdx * mdx + mdy * mdy + mdz * mdz < 0.25) {
        return stats;
      }
    }
    lastAx = ax;
    lastAy = ay;
    lastAz = az;
    lastScale = scale;
    const scaledDist = safeBaseDist * scale;
    const showBase = Math.max(0, scaledDist - safeHysteresis);
    const hideBase = scaledDist + safeHysteresis;

    let visibleChunks = 0;
    let culledChunks = 0;
    let culledTriangles = 0;

    for (let i = 0; i < count; i++) {
      const dx = cx[i] - ax;
      const dy = cy[i] - ay;
      const dz = cz[i] - az;
      const distSq = dx * dx + dy * dy + dz * dz;
      const r = radii[i];
      const mesh = meshes[i];
      if (mesh.visible) {
        const hideThresh = hideBase + r;
        if (distSq > hideThresh * hideThresh) {
          mesh.visible = false;
        }
      } else {
        const showThresh = showBase + r;
        if (distSq < showThresh * showThresh) {
          mesh.visible = true;
        }
      }
      if (mesh.visible) {
        visibleChunks++;
      } else {
        culledChunks++;
        culledTriangles += triangles[i];
      }
    }

    stats.trackedChunks = count;
    stats.visibleChunks = visibleChunks;
    stats.culledChunks = culledChunks;
    stats.culledTriangles = culledTriangles;
    return stats;
  };

  const getStats = () => stats;

  return { update, getStats };
}
