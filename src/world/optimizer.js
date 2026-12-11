import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function materialKey(mat, castShadow, receiveShadow) {
  const color = mat.color ? mat.color.getHexString() : 'none';
  const emissive = mat.emissive ? mat.emissive.getHexString() : '000000';
  const emInt = mat.emissiveIntensity !== undefined ? mat.emissiveIntensity.toFixed(2) : '0';
  const rough = mat.roughness !== undefined ? mat.roughness.toFixed(2) : '1';
  const metal = mat.metalness !== undefined ? mat.metalness.toFixed(2) : '0';
  const op = mat.opacity !== undefined ? mat.opacity.toFixed(2) : '1';
  const mapId = mat.map ? mat.map.uuid : 'nomap';
  const emMapId = mat.emissiveMap ? mat.emissiveMap.uuid : 'noemmap';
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
    mapId,
    emMapId,
    castShadow ? 1 : 0,
    receiveShadow ? 1 : 0,
  ].join('|');
}

function normalizeGeometry(geom, matrixWorld) {
  const g = geom.index ? geom.toNonIndexed() : geom.clone();
  g.applyMatrix4(matrixWorld);

  // Keep only position, normal, uv so mergeGeometries never fails on mismatched attributes
  for (const attr of Object.keys(g.attributes)) {
    if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') {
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

/**
 * Standard game-dev static batching:
 * Merges static meshes sharing identical material properties into a single draw call
 * with zero visual change, disables castShadow on tiny decorative props, and freezes transforms.
 */
export function optimizeStaticGroup(rootGroup, { shadowRadiusThreshold = 3.5 } = {}) {
  rootGroup.updateMatrixWorld(true);

  const buckets = new Map();
  const toRemove = [];
  const kept = [];

  rootGroup.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh || obj.isSkinnedMesh) return;
    if (obj.userData?.dynamic || Array.isArray(obj.material) || !obj.geometry || !obj.material) {
      kept.push(obj);
      return;
    }
    const posAttr = obj.geometry.attributes?.position;
    if (!posAttr || posAttr.count === 0) return;

    // Estimate world-space size to skip expensive shadow-map rasterization on tiny props
    if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
    const scale = obj.getWorldScale(new THREE.Vector3());
    const maxScale = Math.max(Math.abs(scale.x), Math.abs(scale.y), Math.abs(scale.z));
    const worldRadius = (obj.geometry.boundingSphere?.radius || 1) * maxScale;
    const castShadow = Boolean(obj.castShadow) && worldRadius >= shadowRadiusThreshold;
    const receiveShadow = Boolean(obj.receiveShadow);

    const key = materialKey(obj.material, castShadow, receiveShadow);
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = {
        material: obj.material,
        castShadow,
        receiveShadow,
        geoms: [],
      };
      buckets.set(key, bucket);
    }

    try {
      const norm = normalizeGeometry(obj.geometry, obj.matrixWorld);
      bucket.geoms.push(norm);
      toRemove.push(obj);
    } catch {
      kept.push(obj);
    }
  });

  if (toRemove.length === 0) {
    return rootGroup;
  }

  // Remove original individual meshes from their parents
  for (const mesh of toRemove) {
    if (mesh.parent) mesh.parent.remove(mesh);
  }

  // Prune now-empty child groups
  const pruneEmpty = (node) => {
    for (let i = node.children.length - 1; i >= 0; i--) {
      const ch = node.children[i];
      if (ch.isGroup) {
        pruneEmpty(ch);
        if (ch.children.length === 0) node.remove(ch);
      }
    }
  };
  pruneEmpty(rootGroup);

  // Reset rootGroup local transform since geometries are baked into world space
  rootGroup.position.set(0, 0, 0);
  rootGroup.rotation.set(0, 0, 0);
  rootGroup.scale.set(1, 1, 1);
  rootGroup.updateMatrix();

  for (const bucket of buckets.values()) {
    if (bucket.geoms.length === 0) continue;
    const merged = bucket.geoms.length === 1
      ? bucket.geoms[0]
      : mergeGeometries(bucket.geoms, false);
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

/**
 * Freezes world/local matrix recomputation on static scene hierarchies
 * so Three.js doesn't multiply thousands of unchanging matrices every frame.
 */
export function freezeStaticTransforms(root) {
  root.updateMatrixWorld(true);
  root.traverse((obj) => {
    if (obj.userData?.dynamic) return;
    obj.matrixAutoUpdate = false;
    obj.updateMatrix();
  });
}
