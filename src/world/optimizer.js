import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const lambertCache = new WeakMap();

/**
 * Converts matte MeshStandardMaterial (stone, brick, concrete, wood, foliage, roofs)
 * to MeshLambertMaterial — visually indistinguishable for diffuse matte surfaces while
 * running ~3x faster in WebGL fragment shaders. Reflective glass & metal stay PBR!
 */
function toFastMaterial(mat) {
  if (!mat || !mat.isMeshStandardMaterial) return mat;
  if (
    (mat.metalness ?? 0) > 0.15 ||
    (mat.roughness ?? 1) < 0.55 ||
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
    color: mat.color ? mat.color.clone() : new THREE.Color(0xffffff),
    map: mat.map || null,
    emissive: mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000),
    emissiveIntensity: mat.emissiveIntensity ?? 1,
    emissiveMap: mat.emissiveMap || null,
    transparent: Boolean(mat.transparent),
    opacity: mat.opacity ?? 1,
    alphaTest: mat.alphaTest ?? 0,
    side: mat.side ?? THREE.FrontSide,
    flatShading: Boolean(mat.flatShading),
    vertexColors: Boolean(mat.vertexColors),
    depthWrite: mat.depthWrite !== undefined ? mat.depthWrite : true,
    polygonOffset: Boolean(mat.polygonOffset),
    polygonOffsetFactor: mat.polygonOffsetFactor ?? 0,
    polygonOffsetUnits: mat.polygonOffsetUnits ?? 0,
  });
  lambertCache.set(mat, lambert);
  return lambert;
}

function materialKey(mat, castShadow, receiveShadow) {
  const color = mat.color ? mat.color.getHexString() : 'none';
  const emissive = mat.emissive ? mat.emissive.getHexString() : '000000';
  const emInt = mat.emissiveIntensity !== undefined ? mat.emissiveIntensity.toFixed(1) : '0';
  const rough = mat.roughness !== undefined ? mat.roughness.toFixed(1) : '1';
  const metal = mat.metalness !== undefined ? mat.metalness.toFixed(1) : '0';
  const op = mat.opacity !== undefined ? mat.opacity.toFixed(2) : '1';
  const mapId = mat.map ? mat.map.uuid : 'nomap';
  const emMapId = mat.emissiveMap ? mat.emissiveMap.uuid : 'noemmap';
  const bumpId = mat.bumpMap ? mat.bumpMap.uuid : 'nobump';

  return [
    mat.type,
    color,
    emissive,
    emInt,
    rough,
    metal,
    op,
    mat.transparent ? 1 : 0,
    mat.flatShading ? 1 : 0,
    mat.side ?? 0,
    mat.vertexColors ? 1 : 0,
    mapId,
    emMapId,
    bumpId,
    castShadow ? 1 : 0,
    receiveShadow ? 1 : 0,
  ].join('|');
}

function normalizeGeometry(geom, matrixWorld) {
  const g = geom.index ? geom.toNonIndexed() : geom.clone();
  g.applyMatrix4(matrixWorld);

  for (const attr of Object.keys(g.attributes)) {
    if (attr !== 'position' && attr !== 'normal' && attr !== 'uv' && attr !== 'color') {
      g.deleteAttribute(attr);
    }
  }

  if (!g.attributes.normal) {
    g.computeVertexNormals();
  }

  if (!g.attributes.uv) {
    const count = g.attributes.position.count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }

  return g;
}

function hasDynamicAncestor(obj, stopAt) {
  let cur = obj;
  while (cur && cur !== stopAt) {
    if (cur.userData?.dynamic) return true;
    cur = cur.parent;
  }
  return Boolean(stopAt?.userData?.dynamic);
}

/**
 * Automatically detects every Object3D whose transform is modified by any
 * procedural animatable callback and tags it (and its descendants) as dynamic
 * so static batching never freezes animations.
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
      });
    });
  }

  const probeState = { isNight: false, weather: 'clear', timeOfDay: 14.5 };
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
      Math.abs(obj.scale.z - s.sz) > 1e-6;

    if (changed) {
      obj.traverse((ch) => { ch.userData.dynamic = true; });
    }
    obj.position.set(s.px, s.py, s.pz);
    obj.rotation.set(s.rx, s.ry, s.rz);
    obj.scale.set(s.sx, s.sy, s.sz);
  }
}

/**
 * Collapses static child meshes inside a group into material-batched merged meshes,
 * converts matte diffuse PBR materials to fast Lambert shaders, and optionally
 * partitions dense materials into spatial grid chunks for tight frustum culling.
 */
export function optimizeStaticGroup(
  rootGroup,
  { shadowRadiusThreshold = 4.0, chunkSize = 0, stripLights = false, fastMatte = true } = {}
) {
  rootGroup.updateMatrixWorld(true);

  if (stripLights) {
    const lightsToRemove = [];
    rootGroup.traverse((obj) => {
      if (obj.isPointLight || obj.isSpotLight) {
        lightsToRemove.push(obj);
      }
    });
    for (const l of lightsToRemove) {
      if (l.parent) l.parent.remove(l);
    }
  }

  const candidates = [];
  const matCounts = new Map();
  const tmpScale = new THREE.Vector3();
  const tmpCenter = new THREE.Vector3();

  rootGroup.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh || obj.isSkinnedMesh) return;
    if (hasDynamicAncestor(obj, rootGroup)) return;
    if (Array.isArray(obj.material) || !obj.geometry || !obj.material) return;
    if (obj.userData?.noBatch) return;

    if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
    obj.getWorldScale(tmpScale);
    const maxScale = Math.max(Math.abs(tmpScale.x), Math.abs(tmpScale.y), Math.abs(tmpScale.z));
    const worldRadius = (obj.geometry.boundingSphere?.radius || 1) * maxScale;
    const castShadow = Boolean(obj.castShadow) && worldRadius >= shadowRadiusThreshold;
    const receiveShadow = Boolean(obj.receiveShadow);
    const mat = fastMatte ? toFastMaterial(obj.material) : obj.material;
    const hasVertexColor = Boolean(obj.geometry.attributes.color);
    const baseKey = (hasVertexColor ? 'vc1|' : 'vc0|') + materialKey(mat, castShadow, receiveShadow);

    matCounts.set(baseKey, (matCounts.get(baseKey) || 0) + 1);
    candidates.push({ obj, mat, castShadow, receiveShadow, baseKey });
  });

  if (candidates.length === 0) {
    return rootGroup;
  }

  const buckets = new Map();
  const toRemove = [];

  for (const c of candidates) {
    let chunkKey = '';
    // Only spatially chunk materials shared across >= 6 meshes (avoids multiplying unique sign textures)
    if (chunkSize > 0 && (matCounts.get(c.baseKey) || 0) >= 6) {
      tmpCenter.copy(c.obj.geometry.boundingSphere.center).applyMatrix4(c.obj.matrixWorld);
      const cx = Math.floor(tmpCenter.x / chunkSize);
      const cz = Math.floor(tmpCenter.z / chunkSize);
      chunkKey = `${cx},${cz}|`;
    }

    const key = chunkKey + c.baseKey;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material: c.mat,
        castShadow: c.castShadow,
        receiveShadow: c.receiveShadow,
        geoms: [],
      };
      buckets.set(key, bucket);
    }

    try {
      const norm = normalizeGeometry(c.obj.geometry, c.obj.matrixWorld);
      bucket.geoms.push(norm);
      toRemove.push(c.obj);
    } catch {
      // keep original mesh if geometry can't be normalized
    }
  }

  for (const mesh of toRemove) {
    if (mesh.parent) mesh.parent.remove(mesh);
  }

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

  for (const bucket of buckets.values()) {
    if (bucket.geoms.length === 0) continue;
    let merged;
    try {
      merged = bucket.geoms.length === 1
        ? bucket.geoms[0]
        : mergeGeometries(bucket.geoms, false);
    } catch {
      merged = null;
    }

    if (bucket.geoms.length > 1) {
      for (const g of bucket.geoms) g.dispose();
    }

    if (!merged) continue;
    merged.computeBoundingSphere();
    merged.computeBoundingBox();

    const mesh = new THREE.Mesh(merged, bucket.material);
    mesh.castShadow = bucket.castShadow;
    mesh.receiveShadow = bucket.receiveShadow;
    mesh.frustumCulled = true;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    rootGroup.add(mesh);
  }

  return rootGroup;
}

export function freezeStaticTransforms(root) {
  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    if (hasDynamicAncestor(obj, root)) return;
    obj.matrixAutoUpdate = false;
    obj.updateMatrix();
  });
}
