import * as THREE from 'three';

// Auto-loads every additive sector module (sector_01_*.js ... sector_20_*.js)
// so 20 parallel Street View modeling agents never conflict on shared files.
const sectorModules = import.meta.glob('./sector_*.js', { eager: true });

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

  for (const [path, mod] of Object.entries(sectorModules)) {
    if (typeof mod?.buildSector !== 'function') continue;
    try {
      const res = mod.buildSector(ctx);
      if (res?.group) root.add(res.group);
      if (res?.anchors) Object.assign(anchors, res.anchors);
    } catch (err) {
      console.error(`Sector build error (${path}):`, err);
    }
  }
  return { group: root, anchors };
}
