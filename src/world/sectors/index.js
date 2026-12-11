import * as THREE from 'three';
import { optimizeStaticGroup } from '../optimizer.js';

// Auto-loads every additive sector module (sector_01_*.js ... sector_sv_*.js)
// batches each sector's static meshes by material, and distance-culls distant sectors.
const sectorModules = import.meta.glob('./sector_*.js', { eager: true });

const sectorEntries = [];
const CULL_DISTANCE = 180; // meters beyond sector radius — zero visible pop-in at street level

export function getSectorBuildingOverrides() {
  const merged = {};
  for (const mod of Object.values(sectorModules)) {
    if (mod && mod.BUILDING_OVERRIDES && typeof mod.BUILDING_OVERRIDES === 'object') {
      for (const [name, spec] of Object.entries(mod.BUILDING_OVERRIDES)) {
        merged[name] = { ...(merged[name] || {}), ...spec };
      }
    }
  }
  return merged;
}

export function buildAllSectors(ctx) {
  const root = new THREE.Group();
  root.name = 'cornellSectors';
  const anchors = {};
  sectorEntries.length = 0;

  const box = new THREE.Box3();
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();

  for (const [path, mod] of Object.entries(sectorModules)) {
    if (typeof mod?.buildSector !== 'function') continue;
    try {
      const res = mod.buildSector(ctx);
      if (res?.group) {
        // Static batching + strip per-sector point lights (eliminates 110-light PBR fragment shader loop!)
        optimizeStaticGroup(res.group, { shadowRadiusThreshold: 5.5, stripLights: true });

        box.setFromObject(res.group);
        if (!box.isEmpty()) {
          box.getCenter(center);
          box.getSize(size);
          const radius = Math.hypot(size.x, size.z) * 0.5;
          sectorEntries.push({
            group: res.group,
            cx: center.x,
            cz: center.z,
            maxDistSq: (CULL_DISTANCE + radius) ** 2,
          });
        }
        root.add(res.group);
      }
      if (res?.anchors) Object.assign(anchors, res.anchors);
    } catch (err) {
      console.error(`Sector build error (${path}):`, err);
    }
  }
  return { group: root, anchors };
}

export function updateSectorVisibility(playerPos) {
  const px = playerPos.x;
  const pz = playerPos.z;
  for (let i = 0; i < sectorEntries.length; i++) {
    const e = sectorEntries[i];
    const dx = px - e.cx;
    const dz = pz - e.cz;
    e.group.visible = (dx * dx + dz * dz) <= e.maxDistSq;
  }
}
