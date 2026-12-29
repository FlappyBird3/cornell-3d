import * as THREE from 'three';

const PALETTE = {
  carnelian: 0xb31b1b,
  carnelianDark: 0x861111,
  carnelianBright: 0xd92626,
  jetBlack: 0x111111,
  charcoal: 0x22242a,
  white: 0xffffff,
  offWhite: 0xf2f2f2,
  chrome: 0xd8dde3,
  gunmetal: 0x3b3f47,
  glass: 0x101822,
  bearBrown: 0x6b3e26,
  bearTan: 0xc99a6b,
  emerald: 0x0f8b4c,
  emeraldGlow: 0x1ce076,
  amber: 0xffb000,
};

function makeCanvasTexture(width, height, drawFn, { linear = false, repeatX = 1, repeatY = 1 } = {}) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawFn(ctx, width, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  if (linear) {
    if ('NoColorSpace' in THREE) {
      tex.colorSpace = THREE.NoColorSpace;
    }
  } else if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

let _cachedTreadTex;
function getTireTreadTexture() {
  if (_cachedTreadTex !== undefined) return _cachedTreadTex;
  _cachedTreadTex = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    // Circumferential grooves (along X = u = phi) & diagonal chevron lugs
    ctx.fillStyle = '#2a2a2a';
    ctx.fillRect(0, Math.round(h * 0.34), w, 6);
    ctx.fillRect(0, Math.round(h * 0.62), w, 6);
    ctx.strokeStyle = '#d4d4d4';
    ctx.lineWidth = 7;
    for (let x = -w; x < w * 2; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, h * 0.14);
      ctx.lineTo(x + 14, h * 0.34);
      ctx.moveTo(x + 14, h * 0.66);
      ctx.lineTo(x, h * 0.86);
      ctx.stroke();
    }
  }, { linear: true, repeatX: 12, repeatY: 1 });
  return _cachedTreadTex;
}

let _cachedLeatherTex;
function getLeatherBumpTexture() {
  if (_cachedLeatherTex !== undefined) return _cachedLeatherTex;
  _cachedLeatherTex = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#787878';
    ctx.fillRect(0, 0, w, h);
    // Fine leather grain pebbles
    for (let y = 0; y < h; y += 4) {
      for (let x = 0; x < w; x += 4) {
        const v = 104 + ((x * 37 + y * 73) % 44);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 3, 3);
      }
    }
    // Subtle diamond stitch seams
    ctx.strokeStyle = '#383838';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    for (let i = -h; i < w + h; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + h, h);
      ctx.moveTo(i + h, 0);
      ctx.lineTo(i, h);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }, { linear: true, repeatX: 2, repeatY: 2 });
  return _cachedLeatherTex;
}

let _cachedGaugeTex;
function getGaugeDialTexture() {
  if (_cachedGaugeTex !== undefined) return _cachedGaugeTex;
  _cachedGaugeTex = makeCanvasTexture(128, 128, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#0c1016';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e8dec6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.44, Math.PI * 0.78, Math.PI * 2.22);
    ctx.stroke();
    // Redline arc
    ctx.strokeStyle = '#ff3824';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.42, Math.PI * 1.92, Math.PI * 2.22);
    ctx.stroke();
    // Radial gauge ticks
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.78 + (i / 10) * Math.PI * 1.44;
      const major = (i % 2) === 0;
      const r0 = w * (major ? 0.30 : 0.35);
      const r1 = w * 0.43;
      ctx.strokeStyle = i >= 8 ? '#ff5533' : '#fff2d2';
      ctx.lineWidth = major ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.fillStyle = '#c8c0b0';
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
  });
  return _cachedGaugeTex;
}

let _cachedFurTex;
function getFurBumpTexture() {
  if (_cachedFurTex !== undefined) return _cachedFurTex;
  _cachedFurTex = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#909090';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 640; i++) {
      const x = (i * 53) % w;
      const y = (i * 97) % h;
      const v = 96 + ((i * 29) % 88);
      ctx.strokeStyle = `rgb(${v},${v},${v})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + ((i % 3) - 1) * 2, y + 6);
      ctx.stroke();
    }
  }, { linear: true, repeatX: 3, repeatY: 3 });
  return _cachedFurTex;
}

let _cachedFurRoughTex;
function getFurRoughnessTexture() {
  if (_cachedFurRoughTex !== undefined) return _cachedFurRoughTex;
  _cachedFurRoughTex = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = 'rgb(240,240,240)';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 640; i++) {
      const x = (i * 53) % w;
      const y = (i * 97) % h;
      const v = 228 + ((i * 19) % 23);
      ctx.strokeStyle = `rgb(${v},${v},${v})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + ((i % 3) - 1) * 2, y + 6);
      ctx.stroke();
    }
  }, { linear: true, repeatX: 3, repeatY: 3 });
  return _cachedFurRoughTex;
}

let _cachedKnitTex;
function getKnitRibTexture() {
  if (_cachedKnitTex !== undefined) return _cachedKnitTex;
  _cachedKnitTex = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      ctx.fillStyle = '#a8a8a8';
      ctx.fillRect(x, 0, 3, h);
      ctx.fillStyle = '#585858';
      ctx.fillRect(x + 4, 0, 2, h);
    }
    ctx.strokeStyle = '#969696';
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }, { linear: true, repeatX: 4, repeatY: 4 });
  return _cachedKnitTex;
}

let _cachedBrushedTex;
function getBrushedMetalTexture() {
  if (_cachedBrushedTex !== undefined) return _cachedBrushedTex;
  _cachedBrushedTex = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const v = 104 + ((y * 47) % 52);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, w, 1.5);
    }
  }, { linear: true, repeatX: 2, repeatY: 2 });
  return _cachedBrushedTex;
}

function createCornellCTexture({
  bgColor = 'transparent',
  fgColor = '#FFFFFF',
  outlineColor = null,
  ringColor = null,
  size = 256,
} = {}) {
  return makeCanvasTexture(size, size, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    if (bgColor && bgColor !== 'transparent') {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);
    }
    if (ringColor) {
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = w * 0.055;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w * 0.43, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(w * 0.66)}px Georgia, "Times New Roman", serif`;
    if (outlineColor) {
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = w * 0.045;
      ctx.lineJoin = 'round';
      ctx.strokeText('C', w / 2, h * 0.53);
    }
    ctx.fillStyle = fgColor;
    ctx.fillText('C', w / 2, h * 0.53);
    ctx.restore();
  });
}

function createTcatMarqueeTexture(text = '30 CORNELL · COMMONS') {
  return makeCanvasTexture(512, 96, (ctx, w, h) => {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#222226';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);

    // Subtle LED matrix grid
    ctx.fillStyle = '#181410';
    for (let y = 6; y < h - 6; y += 6) {
      for (let x = 6; x < w - 6; x += 6) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    ctx.save();
    ctx.shadowColor = '#ff9d00';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ffc13b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 36px "Courier New", monospace';
    ctx.fillText(text, w / 2, h / 2 + 2);
    ctx.restore();
  });
}

function createTcatSideBadgeTexture() {
  return makeCanvasTexture(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#B31B1B';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, 10);
    ctx.fillRect(0, h - 10, w, 10);

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '900 52px Arial, Helvetica, sans-serif';
    ctx.fillText('TCAT', 26, h * 0.48);

    ctx.fillStyle = '#111111';
    ctx.fillRect(190, 22, 102, h - 44);
    ctx.fillStyle = '#FFB000';
    ctx.textAlign = 'center';
    ctx.font = '900 50px "Courier New", monospace';
    ctx.fillText('30', 241, h * 0.52);

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.font = '700 30px Arial, Helvetica, sans-serif';
    ctx.fillText('CORNELL', 312, h * 0.5);
  });
}

function createPlateTexture(text = 'BIG RED') {
  return makeCanvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#B31B1B';
    ctx.fillRect(0, 0, w, 24);
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 16px Arial, sans-serif';
    ctx.fillText('ITHACA · NY', w / 2, 13);

    ctx.fillStyle = '#111111';
    ctx.font = '900 44px Arial, Helvetica, sans-serif';
    ctx.fillText(text, w / 2, h * 0.62);
  });
}

function createDragonCrestTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);

    // Shield background
    ctx.beginPath();
    ctx.moveTo(w * 0.16, h * 0.12);
    ctx.lineTo(w * 0.84, h * 0.12);
    ctx.lineTo(w * 0.84, h * 0.56);
    ctx.quadraticCurveTo(w * 0.84, h * 0.82, w * 0.5, h * 0.92);
    ctx.quadraticCurveTo(w * 0.16, h * 0.82, w * 0.16, h * 0.56);
    ctx.closePath();
    ctx.fillStyle = '#111111';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#B31B1B';
    ctx.stroke();

    // Stylized emerald dragon silhouette
    ctx.save();
    ctx.fillStyle = '#1CE076';
    ctx.beginPath();
    ctx.moveTo(w * 0.28, h * 0.68);
    ctx.quadraticCurveTo(w * 0.25, h * 0.36, w * 0.52, h * 0.28);
    ctx.lineTo(w * 0.72, h * 0.22);
    ctx.lineTo(w * 0.64, h * 0.38);
    ctx.lineTo(w * 0.74, h * 0.44);
    ctx.lineTo(w * 0.56, h * 0.52);
    ctx.quadraticCurveTo(w * 0.68, h * 0.68, w * 0.48, h * 0.78);
    ctx.quadraticCurveTo(w * 0.36, h * 0.76, w * 0.28, h * 0.68);
    ctx.closePath();
    ctx.fill();

    // Glowing red eye
    ctx.fillStyle = '#FF2A2A';
    ctx.beginPath();
    ctx.arc(w * 0.56, h * 0.34, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function enableShadows(root) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      if (obj.userData && obj.userData.noShadow) {
        obj.castShadow = false;
        obj.receiveShadow = false;
      } else {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    }
  });
}

function wrapChassisBody(group, wheels, staticGroundNodes = []) {
  const staticSet = new Set(wheels);
  for (const node of staticGroundNodes) staticSet.add(node);
  const bodyGroup = new THREE.Group();
  bodyGroup.name = `${group.name || 'Vehicle'}Body`;
  const toMove = [];
  for (const child of group.children) {
    if (!staticSet.has(child)) toMove.push(child);
  }
  for (const child of toMove) {
    bodyGroup.add(child);
  }
  group.add(bodyGroup);
  return bodyGroup;
}

let _cachedContactShadowTex;
function getContactShadowTexture() {
  if (_cachedContactShadowTex !== undefined) return _cachedContactShadowTex;
  _cachedContactShadowTex = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const grad = ctx.createRadialGradient(cx, cy, w * 0.04, cx, cy, w * 0.5);
    grad.addColorStop(0.0, 'rgba(6, 8, 12, 0.70)');
    grad.addColorStop(0.42, 'rgba(8, 10, 14, 0.42)');
    grad.addColorStop(0.75, 'rgba(10, 12, 16, 0.14)');
    grad.addColorStop(1.0, 'rgba(10, 12, 16, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
  return _cachedContactShadowTex;
}

let _cachedContactShadowMat;
function getContactShadowMaterial() {
  if (_cachedContactShadowMat) return _cachedContactShadowMat;
  const tex = getContactShadowTexture();
  _cachedContactShadowMat = new THREE.MeshBasicMaterial({
    color: tex ? 0xffffff : 0x0a0c10,
    ...(tex ? { map: tex } : { opacity: 0.30 }),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  return _cachedContactShadowMat;
}

let _cachedContactShadowGeo;
function addContactShadowPlane(group, staticGroundNodes, x, z, width, length, y = 0.016) {
  if (!_cachedContactShadowGeo) {
    _cachedContactShadowGeo = new THREE.PlaneGeometry(1, 1);
  }
  const mesh = new THREE.Mesh(_cachedContactShadowGeo, getContactShadowMaterial());
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.scale.set(width, length, 1);
  mesh.renderOrder = 1;
  mesh.userData.noShadow = true;
  group.add(mesh);
  staticGroundNodes.push(mesh);
  return mesh;
}

function createTube(p1, p2, radius, material, radialSegments = 10) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const geom = new THREE.CylinderGeometry(radius, radius, len, radialSegments);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

/**
 * Creates a wheel group with axle along X so rotating `wheel.rotation.x`
 * rolls the wheel cleanly along the Z axis (forward is -Z).
 */
function createWheel({
  radius = 0.38,
  width = 0.24,
  tireColor = PALETTE.jetBlack,
  rimColor = PALETTE.chrome,
  hubColor = PALETTE.carnelian,
  spokeCount = 6,
  whitewall = false,
  neonRim = false,
  bicycle = false,
} = {}) {
  const wheel = new THREE.Group();

  const treadTex = bicycle ? null : getTireTreadTexture();
  const tireMat = new THREE.MeshStandardMaterial({
    color: tireColor,
    roughness: 0.92,
    metalness: 0.04,
    ...(treadTex ? { bumpMap: treadTex, bumpScale: 0.020 } : {}),
  });

  const sidewallMat = bicycle
    ? null
    : new THREE.MeshStandardMaterial({
        color: tireColor,
        roughness: 0.54,
        metalness: 0.10,
        envMapIntensity: 0.95,
      });

  const machinedLipMat = new THREE.MeshStandardMaterial({
    color: neonRim ? 0xcfd6df : 0xe4e9f0,
    roughness: 0.18,
    metalness: 0.94,
    envMapIntensity: 1.35,
  });

  const rimMat = neonRim
    ? new THREE.MeshStandardMaterial({
        color: PALETTE.carnelianBright,
        emissive: 0xff1e1e,
        emissiveIntensity: 1.7,
        roughness: 0.2,
        metalness: 0.5,
      })
    : new THREE.MeshStandardMaterial({
        color: rimColor,
        roughness: 0.22,
        metalness: 0.88,
        envMapIntensity: 1.25,
      });

  const hubMat = new THREE.MeshStandardMaterial({
    color: hubColor,
    roughness: 0.32,
    metalness: 0.68,
    envMapIntensity: 1.15,
  });

  if (bicycle) {
    const tubeR = width * 0.5;
    const tire = new THREE.Mesh(
      new THREE.TorusGeometry(radius - tubeR, tubeR, 12, 28),
      tireMat
    );
    tire.rotation.y = Math.PI / 2;
    wheel.add(tire);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(radius - tubeR * 1.9, tubeR * 0.45, 10, 28),
      rimMat
    );
    rim.rotation.y = Math.PI / 2;
    wheel.add(rim);

    // Machined alloy brake-track rim lip separating tire bead from painted rim
    const bikeLip = new THREE.Mesh(
      new THREE.TorusGeometry(radius - tubeR * 1.52, tubeR * 0.18, 8, 28),
      machinedLipMat
    );
    bikeLip.rotation.y = Math.PI / 2;
    bikeLip.userData.noShadow = true;
    wheel.add(bikeLip);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, width * 1.5, 12),
      hubMat
    );
    hub.rotation.z = Math.PI / 2;
    wheel.add(hub);

    const spokeMat = new THREE.MeshStandardMaterial({
      color: PALETTE.chrome,
      roughness: 0.3,
      metalness: 0.85,
    });
    const spokeLen = (radius - tubeR * 2) * 2;
    for (let i = 0; i < spokeCount; i++) {
      const spoke = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.006, spokeLen, 6),
        spokeMat
      );
      spoke.rotation.x = (i * Math.PI) / spokeCount;
      wheel.add(spoke);
    }
    return wheel;
  }

  // Automotive / Bus / Rocket Cycle wheel with bevelled tire shoulder & brake disc
  const rimRadius = radius * 0.64;
  const halfW = width * 0.5;
  const bevelW = halfW * 0.78;
  const shoulderR = radius * 0.935;
  const tireProfile = [
    new THREE.Vector2(rimRadius * 0.98, -halfW),
    new THREE.Vector2(shoulderR, -halfW),
    new THREE.Vector2(radius, -bevelW),
    new THREE.Vector2(radius, bevelW),
    new THREE.Vector2(shoulderR, halfW),
    new THREE.Vector2(rimRadius * 0.98, halfW),
  ];
  const tireMesh = new THREE.Mesh(
    new THREE.LatheGeometry(tireProfile, 28),
    tireMat
  );
  tireMesh.rotation.z = Math.PI / 2;
  wheel.add(tireMesh);

  // Satin-rubber sidewall contrast rings + machined alloy rim-lip torus separating tire bead from barrel
  const sidewallGeo = new THREE.RingGeometry(rimRadius * 1.01, shoulderR * 0.985, 28);
  const lipRadius = neonRim ? rimRadius * 0.955 : rimRadius * 0.995;
  const lipTube = Math.max(0.011, radius * 0.030);
  const lipGeo = new THREE.TorusGeometry(lipRadius, lipTube, 10, 28);
  for (const side of [-1, 1]) {
    const sidewall = new THREE.Mesh(sidewallGeo, sidewallMat);
    sidewall.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    sidewall.position.x = side * (halfW + 0.0016);
    sidewall.userData.noShadow = true;
    wheel.add(sidewall);

    const rimLip = new THREE.Mesh(lipGeo, machinedLipMat);
    rimLip.rotation.y = Math.PI / 2;
    rimLip.position.x = side * (halfW * 0.94);
    rimLip.userData.noShadow = true;
    wheel.add(rimLip);
  }

  // Open rim barrel + recessed inner drum so the brake disc & stationary caliper show between spokes
  const barrelMat = neonRim
    ? new THREE.MeshStandardMaterial({
        color: PALETTE.jetBlack,
        roughness: 0.4,
        metalness: 0.7,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshStandardMaterial({
        color: rimColor,
        roughness: 0.25,
        metalness: 0.85,
        side: THREE.DoubleSide,
      });
  const rimBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(rimRadius, rimRadius, width * 0.96, 20, 1, true),
    barrelMat
  );
  rimBarrel.rotation.z = Math.PI / 2;
  wheel.add(rimBarrel);

  // Ventilated steel brake disc (spins with wheel; caliper is mounted stationary in player.js)
  const discMat = new THREE.MeshStandardMaterial({
    color: 0xbcc3cc,
    roughness: 0.30,
    metalness: 0.88,
  });
  const brakeDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(rimRadius * 0.78, rimRadius * 0.78, 0.024, 20),
    discMat
  );
  brakeDisc.rotation.z = Math.PI / 2;
  brakeDisc.userData.noShadow = true;
  wheel.add(brakeDisc);

  if (whitewall) {
    const wwMat = new THREE.MeshStandardMaterial({
      color: PALETTE.white,
      roughness: 0.65,
      metalness: 0.05,
    });
    for (const side of [-1, 1]) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(rimRadius * 1.03, radius * 0.84, 24),
        wwMat
      );
      ring.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      ring.position.x = side * (width / 2 + 0.004);
      wheel.add(ring);
    }
  }

  if (neonRim) {
    for (const side of [-1, 1]) {
      const glowRing = new THREE.Mesh(
        new THREE.TorusGeometry(rimRadius * 1.04, 0.024, 10, 28),
        rimMat
      );
      glowRing.rotation.y = Math.PI / 2;
      glowRing.position.x = side * (width / 2 + 0.005);
      wheel.add(glowRing);
    }
  }

  // Spokes on both faces for clear spin visibility
  const spokeMat = new THREE.MeshStandardMaterial({
    color: neonRim ? PALETTE.gunmetal : PALETTE.chrome,
    roughness: 0.25,
    metalness: 0.85,
  });
  for (let i = 0; i < spokeCount; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.024, rimRadius * 1.75, 0.032),
      spokeMat
    );
    spoke.rotation.x = (i * Math.PI) / spokeCount;
    wheel.add(spoke);
  }

  const hubCap = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.04, 14),
    hubMat
  );
  hubCap.rotation.z = Math.PI / 2;
  wheel.add(hubCap);

  // Recessed lug-nut ring on both hub faces
  const lugRecessMat = new THREE.MeshStandardMaterial({
    color: 0x1e2228,
    roughness: 0.44,
    metalness: 0.72,
  });
  const lugRecessGeo = new THREE.RingGeometry(radius * 0.225, radius * 0.34, 18);
  const lugGeo = new THREE.CylinderGeometry(radius * 0.026, radius * 0.026, 0.022, 6);
  const lugCount = Math.min(Math.max(spokeCount, 5), 6);
  const lugOrbit = radius * 0.285;
  for (const side of [-1, 1]) {
    const recess = new THREE.Mesh(lugRecessGeo, lugRecessMat);
    recess.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    recess.position.x = side * (halfW + 0.013);
    recess.userData.noShadow = true;
    wheel.add(recess);

    for (let li = 0; li < lugCount; li++) {
      const ang = (li / lugCount) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, machinedLipMat);
      lug.rotation.z = Math.PI / 2;
      lug.position.set(
        side * (halfW + 0.017),
        Math.sin(ang) * lugOrbit,
        Math.cos(ang) * lugOrbit
      );
      lug.userData.noShadow = true;
      wheel.add(lug);
    }
  }

  return wheel;
}

/**
 * Creates a layered glowing plasma flame cone pointing along local -Y
 * with base at y = 0 so scaling `flame.scale.y` stretches cleanly from nozzle.
 */
function createFlameCone({
  radius = 0.075,
  height = 0.58,
  outerColor = 0xff3300,
  midColor = 0xff9900,
  coreColor = 0xfff8dc,
} = {}) {
  const flame = new THREE.Group();

  const layers = [
    { r: radius, h: height, color: outerColor, opacity: 0.55 },
    { r: radius * 0.68, h: height * 0.78, color: midColor, opacity: 0.78 },
    { r: radius * 0.38, h: height * 0.52, color: coreColor, opacity: 0.95 },
  ];

  const layerNames = ['outer', 'mid', 'core'];
  const layerRefs = {};
  const baseOpacities = {};

  for (let i = 0; i < layers.length; i++) {
    const layer = layers[i];
    const geom = new THREE.ConeGeometry(layer.r, layer.h, 14, 1, true);
    // Flip cone so apex points to -Y and base rests at y = 0
    geom.rotateX(Math.PI);
    geom.translate(0, -layer.h / 2, 0);

    const mat = new THREE.MeshBasicMaterial({
      color: layer.color,
      transparent: true,
      opacity: layer.opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const cone = new THREE.Mesh(geom, mat);
    cone.userData.noShadow = true;
    cone.userData.baseOpacity = layer.opacity;
    flame.add(cone);

    const key = layerNames[i];
    layerRefs[key] = cone;
    baseOpacities[key] = layer.opacity;
  }

  flame.userData.layers = layerRefs;
  flame.userData.baseOpacities = baseOpacities;

  return flame;
}

/**
 * 1. Touchdown the Bear
 * Total standing height ~2.10m, feet resting at y = 0, facing -Z.
 */
export function createTouchdownBear() {
  const group = new THREE.Group();
  group.name = 'TouchdownBear';

  const furTex = getFurBumpTexture();
  const furRoughTex = getFurRoughnessTexture();
  const knitTex = getKnitRibTexture();
  const brushedTex = getBrushedMetalTexture();

  const redHoodieMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.carnelian,
    roughness: 0.80,
    metalness: 0.02,
    envMapIntensity: 0.62,
    sheen: 0.42,
    sheenRoughness: 0.78,
    sheenColor: 0xffd6d6,
    ...(knitTex ? { bumpMap: knitTex, bumpScale: 0.013 } : {}),
  });
  const redRibMat = new THREE.MeshStandardMaterial({
    color: PALETTE.carnelianDark,
    roughness: 0.90,
    metalness: 0.02,
    envMapIntensity: 0.50,
    ...(knitTex ? { bumpMap: knitTex, bumpScale: 0.020 } : {}),
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: PALETTE.white,
    roughness: 0.55,
    metalness: 0.05,
  });
  const joggerMat = new THREE.MeshStandardMaterial({
    color: PALETTE.charcoal,
    roughness: 0.88,
    metalness: 0.03,
    envMapIntensity: 0.52,
    ...(knitTex ? { bumpMap: knitTex, bumpScale: 0.008 } : {}),
  });
  const blackMat = new THREE.MeshStandardMaterial({
    color: PALETTE.jetBlack,
    roughness: 0.45,
    metalness: 0.15,
  });
  const furMat = new THREE.MeshStandardMaterial({
    color: PALETTE.bearBrown,
    roughness: furRoughTex ? 0.98 : 0.94,
    metalness: 0.0,
    envMapIntensity: 0.45,
    ...(furTex ? { bumpMap: furTex, bumpScale: 0.018 } : {}),
    ...(furRoughTex ? { roughnessMap: furRoughTex } : {}),
  });
  const tanFurMat = new THREE.MeshStandardMaterial({
    color: PALETTE.bearTan,
    roughness: furRoughTex ? 0.94 : 0.90,
    metalness: 0.0,
    envMapIntensity: 0.48,
    ...(furTex ? { bumpMap: furTex, bumpScale: 0.014 } : {}),
    ...(furRoughTex ? { roughnessMap: furRoughTex } : {}),
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: PALETTE.chrome,
    roughness: 0.28,
    metalness: 0.85,
    ...(brushedTex ? { roughnessMap: brushedTex, bumpMap: brushedTex, bumpScale: 0.005 } : {}),
  });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: PALETTE.gunmetal,
    roughness: 0.36,
    metalness: 0.78,
    ...(brushedTex ? { roughnessMap: brushedTex, bumpMap: brushedTex, bumpScale: 0.006 } : {}),
  });
  const snowFrostMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    roughness: 0.92,
    metalness: 0.02,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const snowFrostMeshes = [];
  const addSnowFrost = (parent, geom, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geom, snowFrostMat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    if (sx !== 1 || sy !== 1 || sz !== 1) m.scale.set(sx, sy, sz);
    m.userData.noShadow = true;
    m.userData.isSnowFrost = true;
    m.visible = false;
    parent.add(m);
    snowFrostMeshes.push(m);
    return m;
  };

  // --- LEGS (hip pivot at y = 0.80, knee pivot at local y = -0.34, soles rest at y = 0.00) ---
  function buildLeg(sideSign) {
    const leg = new THREE.Group();
    leg.position.set(sideSign * 0.16, 0.80, 0);

    // Upper charcoal jogger thigh
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.095, 0.38, 14),
      joggerMat
    );
    thigh.position.y = -0.18;
    leg.add(thigh);

    // Articulated knee sub-pivot
    const knee = new THREE.Group();
    knee.position.set(0, -0.34, 0);
    leg.add(knee);

    const kneeJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.094, 12, 10),
      joggerMat
    );
    knee.add(kneeJoint);

    // Lower charcoal jogger calf (shifted +0.34 relative to knee)
    const calf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.092, 0.068, 0.30, 14),
      joggerMat
    );
    calf.position.y = -0.15;
    knee.add(calf);

    // Black ribbed ankle cuff
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.068, 0.06, 12),
      blackMat
    );
    cuff.position.y = -0.30;
    knee.add(cuff);

    // Ankle sub-pivot lets the sneaker tilt with the local step grade
    const foot = new THREE.Group();
    foot.position.set(0, -0.34, 0);
    knee.add(foot);

    // Red & White Sneaker (bottom of sole at knee-local y = -0.46 => world y = 0)
    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.165, 0.045, 0.31),
      whiteMat
    );
    sole.position.set(0, -0.0975, -0.045);
    foot.add(sole);

    const upper = new THREE.Mesh(
      new THREE.BoxGeometry(0.155, 0.095, 0.27),
      redHoodieMat
    );
    upper.position.set(0, -0.03, -0.035);
    foot.add(upper);

    const toeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.078, 12, 10),
      whiteMat
    );
    toeCap.scale.set(0.98, 0.62, 0.95);
    toeCap.position.set(0, -0.035, -0.155);
    foot.add(toeCap);

    const tongue = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.03, 0.09),
      whiteMat
    );
    tongue.position.set(0, 0.025, -0.075);
    tongue.rotation.x = 0.25;
    foot.add(tongue);

    // Side sneaker stripes
    for (const s of [-1, 1]) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.008, 0.035, 0.14),
        whiteMat
      );
      stripe.position.set(s * 0.08, -0.03, -0.03);
      foot.add(stripe);
    }

    foot.userData.anklePivot = {
      side: sideSign,
      baseY: foot.position.y,
      maxYaw: 0.28,
    };

    return { leg, knee, foot };
  }

  const leftLegRig = buildLeg(-1);
  const rightLegRig = buildLeg(1);
  const leftLeg = leftLegRig.leg;
  const rightLeg = rightLegRig.leg;
  const leftKnee = leftLegRig.knee;
  const rightKnee = rightLegRig.knee;
  const leftFoot = leftLegRig.foot;
  const rightFoot = rightLegRig.foot;
  group.add(leftLeg, rightLeg);

  // --- TORSO: Carnelian Red Cornell Hoodie (y = 0.80 .. 1.48) ---
  const torso = new THREE.Group();
  torso.position.set(0, 1.13, 0);
  group.add(torso);

  // Pelvis / jogger waist bridge
  const hips = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.14, 0.30),
    joggerMat
  );
  hips.position.y = -0.34;
  torso.add(hips);

  // Ribbed hoodie hem
  const hem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.24, 0.09, 18),
    redRibMat
  );
  hem.scale.set(1.08, 1, 0.84);
  hem.position.y = -0.25;
  torso.add(hem);

  // Main hoodie body
  const hoodieBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.27, 0.54, 18),
    redHoodieMat
  );
  hoodieBody.scale.set(1.12, 1, 0.86);
  hoodieBody.position.y = 0.05;
  torso.add(hoodieBody);

  // Rounded shoulder cap
  const shoulders = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 12),
    redHoodieMat
  );
  shoulders.scale.set(1.15, 0.52, 0.84);
  shoulders.position.y = 0.27;
  torso.add(shoulders);

  // Winter snow-dusting cap over shoulders & upper collar/hood rim
  addSnowFrost(
    torso,
    new THREE.SphereGeometry(0.286, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.43),
    0, 0.276, 0,
    0, 0, 0,
    1.15, 0.52, 0.84
  );
  addSnowFrost(
    torso,
    new THREE.TorusGeometry(0.184, 0.026, 8, 18, Math.PI * 1.15),
    0, 0.365, 0.055,
    Math.PI / 2 + 0.16, 0, -Math.PI * 0.075
  );

  // Front kangaroo pocket
  const pocket = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.16, 0.06),
    redRibMat
  );
  pocket.position.set(0, -0.10, -0.215);
  torso.add(pocket);

  // Crisp white 'C' emblem on chest & back
  const cTex = createCornellCTexture({
    bgColor: 'transparent',
    fgColor: '#FFFFFF',
    outlineColor: '#861111',
  });
  const cEmblemMat = new THREE.MeshStandardMaterial({
    map: cTex,
    transparent: true,
    roughness: 0.6,
    metalness: 0.05,
    alphaTest: 0.15,
  });

  const chestBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), cEmblemMat);
  chestBadge.position.set(0, 0.11, -0.236);
  chestBadge.rotation.y = Math.PI; // face -Z
  torso.add(chestBadge);

  const backBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), cEmblemMat);
  backBadge.position.set(0, 0.10, 0.236);
  torso.add(backBadge);

  // White hoodie drawstrings hanging down the front
  for (const s of [-1, 1]) {
    const string = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8),
      whiteMat
    );
    string.position.set(s * 0.055, 0.18, -0.235);
    string.rotation.z = s * 0.06;
    torso.add(string);

    const aglet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.028, 8),
      silverMat
    );
    aglet.position.set(s * 0.062, 0.065, -0.235);
    torso.add(aglet);
  }

  // Puffy red hood resting behind the neck
  const hoodCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.068, 12, 22),
    redHoodieMat
  );
  hoodCollar.rotation.x = Math.PI / 2 + 0.18;
  hoodCollar.position.set(0, 0.34, 0.03);
  torso.add(hoodCollar);

  const hoodPouch = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 14, 12),
    redHoodieMat
  );
  hoodPouch.scale.set(1.18, 0.72, 0.92);
  hoodPouch.position.set(0, 0.30, 0.19);
  torso.add(hoodPouch);

  const hoodLining = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 10),
    whiteMat
  );
  hoodLining.scale.set(1.05, 0.45, 0.65);
  hoodLining.position.set(0, 0.35, 0.16);
  torso.add(hoodLining);

  // --- ARMS (shoulder pivots at y = 1.38, elbow pivots at local y = -0.22) ---
  function buildArm(sideSign) {
    const arm = new THREE.Group();
    arm.position.set(sideSign * 0.35, 1.38, 0);

    const shoulderBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 12, 10),
      redHoodieMat
    );
    arm.add(shoulderBall);

    // Winter snow-frost cap on each arm shoulder ball
    addSnowFrost(
      arm,
      new THREE.SphereGeometry(0.111, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.45),
      0, 0.008, 0
    );

    const upperSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.085, 0.22, 12),
      redHoodieMat
    );
    upperSleeve.position.y = -0.11;
    arm.add(upperSleeve);

    // Articulated elbow sub-pivot
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.22, 0);
    arm.add(elbow);

    const elbowJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.084, 10, 8),
      redHoodieMat
    );
    elbow.add(elbowJoint);

    const lowerSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.075, 0.22, 12),
      redHoodieMat
    );
    lowerSleeve.position.y = -0.11;
    elbow.add(lowerSleeve);

    const wristCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.074, 0.068, 0.06, 12),
      redRibMat
    );
    wristCuff.position.y = -0.23;
    elbow.add(wristCuff);

    // Bear paw
    const paw = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 12, 10),
      furMat
    );
    paw.scale.set(0.92, 1.05, 0.86);
    paw.position.y = -0.32;
    elbow.add(paw);

    const pawPad = new THREE.Mesh(
      new THREE.SphereGeometry(0.044, 10, 8),
      tanFurMat
    );
    pawPad.scale.set(0.8, 1.0, 0.4);
    pawPad.position.set(-sideSign * 0.035, -0.32, -0.04);
    elbow.add(pawPad);

    return { arm, elbow };
  }

  const leftArmRig = buildArm(-1);
  const rightArmRig = buildArm(1);
  const leftArm = leftArmRig.arm;
  const rightArm = rightArmRig.arm;
  const leftElbow = leftArmRig.elbow;
  const rightElbow = rightArmRig.elbow;
  group.add(leftArm, rightArm);

  // --- HEAD (neck pivot at y = 1.48, top of ears at y ~ 2.10m) ---
  const head = new THREE.Group();
  head.position.set(0, 1.48, 0);
  group.add(head);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.12, 12),
    furMat
  );
  neck.position.y = 0.05;
  head.add(neck);

  const cranium = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 20, 16),
    furMat
  );
  cranium.scale.set(1.06, 0.98, 0.96);
  cranium.position.y = 0.29;
  head.add(cranium);

  // Round bear ears with tan inner ears wrapped in base pivot groups (top at 1.48 + 0.525 + 0.095 = 2.10m)
  let leftEar = null;
  let rightEar = null;
  for (const s of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.name = s < 0 ? 'LeftEarPivot' : 'RightEarPivot';
    earPivot.position.set(s * 0.20, 0.49, 0.01);

    const ear = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 14, 12),
      furMat
    );
    ear.scale.set(1.0, 1.0, 0.58);
    ear.position.set(s * 0.02, 0.035, 0);
    earPivot.add(ear);

    // Winter snow-frost crown on top of each bear ear
    addSnowFrost(
      earPivot,
      new THREE.SphereGeometry(0.099, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.42),
      s * 0.02, 0.041, 0,
      0, 0, 0,
      1.0, 1.0, 0.58
    );

    const innerEar = new THREE.Mesh(
      new THREE.SphereGeometry(0.056, 12, 10),
      tanFurMat
    );
    innerEar.scale.set(1.0, 1.0, 0.45);
    innerEar.position.set(s * 0.02, 0.035, -0.046);
    earPivot.add(innerEar);

    head.add(earPivot);
    if (s < 0) leftEar = earPivot;
    else rightEar = earPivot;
  }

  // Lighter tan muzzle facing -Z
  const muzzle = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 16, 12),
    tanFurMat
  );
  muzzle.scale.set(1.12, 0.85, 0.92);
  muzzle.position.set(0, 0.22, -0.225);
  head.add(muzzle);

  // Glossy clearcoat black button nose & eyes
  const noseMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.jetBlack,
    roughness: 0.14,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 14, 12),
    noseMat
  );
  nose.scale.set(1.22, 0.86, 0.85);
  nose.position.set(0, 0.265, -0.325);
  head.add(nose);

  // Friendly smile accent
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.042, 0.008, 8, 14, Math.PI),
    blackMat
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.20, -0.32);
  head.add(smile);

  // Expressive eyes with crisp white catchlights
  const eyes = [];
  const brows = [];
  for (const s of [-1, 1]) {
    // Eye + glint share a pivot at the eye centre so blinks squash both together
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(s * 0.105, 0.34, -0.232);
    head.add(eyeGroup);
    eyes.push(eyeGroup);

    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.034, 12, 10),
      noseMat
    );
    eyeGroup.add(eye);

    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 8, 8),
      whiteMat
    );
    glint.position.set(s * -0.01, 0.012, -0.028);
    eyeGroup.add(glint);

    const brow = new THREE.Mesh(
      new THREE.BoxGeometry(0.068, 0.018, 0.02),
      furMat
    );
    brow.position.set(s * 0.105, 0.40, -0.23);
    brow.rotation.z = -s * 0.14;
    head.add(brow);
    brows.push(brow);
  }

  // --- INTERACTIVE JETPACK strapped to Touchdown's back ---
  const jetpackGroup = new THREE.Group();
  jetpackGroup.name = 'TouchdownJetpack';
  jetpackGroup.position.set(0, 1.15, 0.29);
  group.add(jetpackGroup);

  // Central chassis bridge
  const jpCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.34, 0.12),
    blackMat
  );
  jetpackGroup.add(jpCore);

  const jpGlowMat = new THREE.MeshStandardMaterial({
    color: PALETTE.carnelianBright,
    emissive: 0xff2222,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.3,
  });
  jpGlowMat.userData._baseEmissive = jpGlowMat.emissiveIntensity;
  const jpStatusCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12),
    jpGlowMat
  );
  jpStatusCore.rotation.x = Math.PI / 2;
  jpStatusCore.position.set(0, 0.04, 0.062);
  jpStatusCore.userData.noShadow = true;
  jetpackGroup.add(jpStatusCore);

  // 3-segment fuel/thrust status LED bar above jpStatusCore (emerald, amber, carnelian)
  const jpLedBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.145, 0.032, 0.018),
    gunmetalMat
  );
  jpLedBezel.position.set(0, 0.098, 0.062);
  jetpackGroup.add(jpLedBezel);

  const jpLedColors = [0x1ce076, 0xffb000, 0xff2b2b];
  const jpLeds = [];
  for (let i = 0; i < jpLedColors.length; i++) {
    const ledMat = new THREE.MeshStandardMaterial({
      color: jpLedColors[i],
      emissive: jpLedColors[i],
      emissiveIntensity: 1.5,
      roughness: 0.2,
      metalness: 0.2,
    });
    ledMat.userData._baseEmissive = 1.5;
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.016, 0.012), ledMat);
    led.position.set((i - 1) * 0.044, 0.098, 0.069);
    led.userData.noShadow = true;
    jetpackGroup.add(led);
    jpLeds.push(led);
  }

  // Twin circular pressure-gauge dials near the top of the chassis bridge
  const gaugeDialMat = new THREE.MeshStandardMaterial({
    color: PALETTE.offWhite,
    roughness: 0.35,
    metalness: 0.05,
  });
  const gaugeNeedleMat = new THREE.MeshStandardMaterial({
    color: PALETTE.carnelianBright,
    emissive: 0xff2b2b,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const jpNeedles = [];
  for (const s of [-1, 1]) {
    const bezel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.016, 12),
      gunmetalMat
    );
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(s * 0.054, 0.142, 0.062);
    jetpackGroup.add(bezel);

    const dialFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.02, 12),
      gaugeDialMat
    );
    dialFace.position.set(s * 0.054, 0.142, 0.071);
    dialFace.userData.noShadow = true;
    jetpackGroup.add(dialFace);

    const needlePivot = new THREE.Group();
    needlePivot.position.set(s * 0.054, 0.142, 0.073);
    needlePivot.rotation.z = s * -0.55;
    const needle = new THREE.Mesh(
      new THREE.BoxGeometry(0.004, 0.016, 0.003),
      gaugeNeedleMat
    );
    needle.position.set(0, 0.006, 0);
    needle.userData.noShadow = true;
    needlePivot.add(needle);
    jetpackGroup.add(needlePivot);
    jpNeedles.push(needlePivot);
  }

  // Recessed chassis side air-intake slats & mini Cornell 'C' plate on jpCore
  const jpCrestTex = createCornellCTexture({
    bgColor: '#B31B1B',
    fgColor: '#FFFFFF',
    ringColor: '#FFFFFF',
    size: 128,
  });
  const jpCrestPlate = new THREE.Mesh(
    new THREE.CircleGeometry(0.036, 16),
    new THREE.MeshStandardMaterial({
      map: jpCrestTex,
      roughness: 0.35,
      metalness: 0.15,
    })
  );
  jpCrestPlate.position.set(0, -0.055, 0.064);
  jetpackGroup.add(jpCrestPlate);

  for (const s of [-1, 1]) {
    const intakeRecess = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.13, 0.065),
      blackMat
    );
    intakeRecess.position.set(s * 0.119, -0.05, 0.01);
    jetpackGroup.add(intakeRecess);

    for (let k = 0; k < 4; k++) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(0.016, 0.012, 0.058),
        gunmetalMat
      );
      slat.position.set(s * 0.123, -0.095 + k * 0.03, 0.01);
      slat.rotation.z = s * 0.25;
      jetpackGroup.add(slat);
    }

    // Rear lower cooling vent slats flanking the 'C' plate
    for (let k = 0; k < 3; k++) {
      const backSlat = new THREE.Mesh(
        new THREE.BoxGeometry(0.034, 0.009, 0.01),
        gunmetalMat
      );
      backSlat.position.set(s * 0.072, -0.115 + k * 0.022, 0.062);
      backSlat.rotation.x = 0.28;
      jetpackGroup.add(backSlat);
    }
  }

  // Black harness straps wrapping over shoulders & waist
  for (const s of [-1, 1]) {
    const strapTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.04, 0.44),
      blackMat
    );
    strapTop.position.set(s * 0.16, 0.25, -0.21);
    jetpackGroup.add(strapTop);

    const strapFront = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.46, 0.03),
      blackMat
    );
    strapFront.position.set(s * 0.16, 0.03, -0.44);
    jetpackGroup.add(strapFront);
  }

  const waistBelt = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.055, 0.46),
    blackMat
  );
  waistBelt.position.set(0, -0.18, -0.22);
  jetpackGroup.add(waistBelt);

  // Twin brushed-silver / black fuel canisters with Carnelian Red racing stripes
  const nozzleThroatMat = new THREE.MeshStandardMaterial({
    color: 0xff8c3a,
    emissive: 0xff6a1a,
    emissiveIntensity: 1.5,
    roughness: 0.25,
    metalness: 0.3,
  });

  // Crossover chrome fuel manifold bridge linking both canister manifolds
  jetpackGroup.add(
    createTube(
      new THREE.Vector3(-0.088, 0.355, 0.03),
      new THREE.Vector3(0.088, 0.355, 0.03),
      0.011,
      silverMat,
      8
    )
  );

  const flames = [];
  const nozzles = [];
  const NOZZLE_PIVOT_Y = -0.2;
  for (const s of [-1, 1]) {
    const cx = s * 0.145;

    const canister = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.088, 0.44, 16),
      silverMat
    );
    canister.position.set(cx, 0.02, 0.03);
    jetpackGroup.add(canister);

    // Upper & lower dark gunmetal clamp rings around each canister
    for (const cy of [0.185, -0.135]) {
      const clampRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.091, 0.011, 8, 18),
        gunmetalMat
      );
      clampRing.rotation.x = Math.PI / 2;
      clampRing.position.set(cx, cy, 0.03);
      jetpackGroup.add(clampRing);

      const clampBridge = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.022, 0.03),
        gunmetalMat
      );
      clampBridge.position.set(s * 0.098, cy, 0.025);
      jetpackGroup.add(clampBridge);
    }

    const topDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 14, 10),
      blackMat
    );
    topDome.position.set(cx, 0.24, 0.03);
    jetpackGroup.add(topDome);

    const valve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.032, 0.05, 10),
      gunmetalMat
    );
    valve.position.set(cx, 0.34, 0.03);
    jetpackGroup.add(valve);

    // Brushed-chrome fuel manifold tubes from canister valve to central chassis bridge
    const valveTop = new THREE.Vector3(cx, 0.355, 0.03);
    const manifoldElbow = new THREE.Vector3(s * 0.088, 0.355, 0.03);
    const bridgePort = new THREE.Vector3(s * 0.072, 0.168, 0.032);
    jetpackGroup.add(createTube(valveTop, manifoldElbow, 0.012, silverMat, 8));
    jetpackGroup.add(createTube(manifoldElbow, bridgePort, 0.012, silverMat, 8));

    const elbowJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.016, 8, 8),
      gunmetalMat
    );
    elbowJoint.position.copy(manifoldElbow);
    jetpackGroup.add(elbowJoint);

    // Carnelian Red racing stripe & white trim ring
    const redBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.092, 0.092, 0.11, 16),
      redHoodieMat
    );
    redBand.position.set(cx, 0.04, 0.03);
    jetpackGroup.add(redBand);

    const whiteBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.093, 0.093, 0.026, 16),
      whiteMat
    );
    whiteBand.position.set(cx, 0.11, 0.03);
    jetpackGroup.add(whiteBand);

    // Stepped thruster nozzle heat-shield collar
    const nozzleCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.078, 0.068, 0.046, 14),
      blackMat
    );
    nozzleCollar.position.set(cx, -0.195, 0.03);
    jetpackGroup.add(nozzleCollar);

    // Gimbal pivot carrying the nozzle, vanes, rim, throat & flame
    const nozzlePivot = new THREE.Group();
    nozzlePivot.position.set(cx, NOZZLE_PIVOT_Y, 0.03);
    jetpackGroup.add(nozzlePivot);
    nozzles.push(nozzlePivot);

    // Tapered thruster nozzle
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.086, 0.14, 14),
      gunmetalMat
    );
    nozzle.position.set(0, -0.26 - NOZZLE_PIVOT_Y, 0);
    nozzlePivot.add(nozzle);

    // 4 radial thruster cooling vanes per nozzle
    for (let v = 0; v < 4; v++) {
      const ang = (v * Math.PI) / 2 + Math.PI / 4;
      const vane = new THREE.Mesh(
        new THREE.BoxGeometry(0.011, 0.105, 0.03),
        gunmetalMat
      );
      vane.position.set(
        Math.cos(ang) * 0.076,
        -0.265 - NOZZLE_PIVOT_Y,
        Math.sin(ang) * 0.076
      );
      vane.rotation.y = -ang + Math.PI / 2;
      nozzlePivot.add(vane);
    }

    const nozzleRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.082, 0.012, 8, 16),
      blackMat
    );
    nozzleRim.rotation.x = Math.PI / 2;
    nozzleRim.position.set(0, -0.33 - NOZZLE_PIVOT_Y, 0);
    nozzlePivot.add(nozzleRim);

    // Warm-amber emissive inner nozzle throat ring
    const nozzleThroat = new THREE.Mesh(
      new THREE.TorusGeometry(0.056, 0.009, 8, 16),
      nozzleThroatMat
    );
    nozzleThroat.rotation.x = Math.PI / 2;
    nozzleThroat.position.set(0, -0.322 - NOZZLE_PIVOT_Y, 0);
    nozzleThroat.userData.noShadow = true;
    nozzlePivot.add(nozzleThroat);

    // Plasma flame cone (initially hidden, scaled dynamically when flying)
    const flame = createFlameCone({ radius: 0.072, height: 0.56 });
    flame.position.set(0, -0.33 - NOZZLE_PIVOT_Y, 0);
    flame.visible = false;
    nozzlePivot.add(flame);
    flames.push(flame);
  }

  const [flameL, flameR] = flames;
  const [nozzleL, nozzleR] = nozzles;

  enableShadows(group);

  return {
    group,
    torso,
    head,
    leftEar,
    rightEar,
    leftArm,
    rightArm,
    leftElbow,
    rightElbow,
    leftLeg,
    rightLeg,
    leftKnee,
    rightKnee,
    leftFoot,
    rightFoot,
    eyes,
    brows,
    jetpackGroup,
    jpHoverLed: jpStatusCore,
    jpLeds,
    jpNeedle: jpNeedles[0],
    jpNeedles,
    nozzleL,
    nozzleR,
    flameL,
    flameR,
    materials: {
      fur: furMat,
      tanFur: tanFurMat,
      nozzleThroat: nozzleThroatMat,
    },
    snowFrostMat,
    snowFrostMeshes,
  };
}

/**
 * 2. Cornell Commuter Bicycle
 * Facing -Z, resting cleanly at y = 0.
 */
export function createBikeModel() {
  const group = new THREE.Group();
  group.name = 'CornellBike';

  const frameRedMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.carnelian,
    roughness: 0.22,
    metalness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.32,
  });
  const brushedAlloyMat = new THREE.MeshStandardMaterial({
    color: 0xd0d7e0,
    roughness: 0.24,
    metalness: 0.90,
    envMapIntensity: 1.26,
  });
  const darkAnodizedMat = new THREE.MeshStandardMaterial({
    color: 0x1e232b,
    roughness: 0.34,
    metalness: 0.78,
    envMapIntensity: 1.15,
  });
  const matteBlackMat = new THREE.MeshStandardMaterial({
    color: PALETTE.jetBlack,
    roughness: 0.65,
    metalness: 0.25,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: PALETTE.chrome,
    roughness: 0.2,
    metalness: 0.9,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: PALETTE.white,
    roughness: 0.45,
    metalness: 0.1,
  });

  const wheelRadius = 0.36;
  const frontZ = -0.58;
  const rearZ = 0.58;

  const wF = createWheel({
    radius: wheelRadius,
    width: 0.055,
    rimColor: PALETTE.carnelian,
    hubColor: PALETTE.jetBlack,
    spokeCount: 8,
    bicycle: true,
  });
  wF.position.set(0, wheelRadius, frontZ);
  group.add(wF);

  const wR = createWheel({
    radius: wheelRadius,
    width: 0.055,
    rimColor: PALETTE.carnelian,
    hubColor: PALETTE.jetBlack,
    spokeCount: 8,
    bicycle: true,
  });
  wR.position.set(0, wheelRadius, rearZ);
  group.add(wR);

  // Key frame joints
  const bb = new THREE.Vector3(0, 0.34, 0.08);
  const seatCluster = new THREE.Vector3(0, 0.84, 0.22);
  const headTop = new THREE.Vector3(0, 0.88, -0.40);
  const headBot = new THREE.Vector3(0, 0.72, -0.44);
  const rearAxle = new THREE.Vector3(0, wheelRadius, rearZ);
  const frontAxle = new THREE.Vector3(0, wheelRadius, frontZ);

  // Carnelian Red tubular frame
  group.add(createTube(bb, seatCluster, 0.022, frameRedMat));
  group.add(createTube(bb, headBot, 0.024, frameRedMat));
  group.add(createTube(seatCluster, headTop, 0.020, frameRedMat));
  group.add(createTube(headBot, headTop, 0.025, frameRedMat));

  // Dedicated head-tube steering assembly (fork, stem, handlebars, grips, headlight, front fender, brake levers)
  const steerPivot = new THREE.Vector3(0, 0.80, -0.42);
  const steerGroup = new THREE.Group();
  steerGroup.name = 'CornellBikeSteer';
  steerGroup.position.copy(steerPivot);
  group.add(steerGroup);

  // Rear stays (left & right) & front fork blades inside steerGroup
  for (const s of [-1, 1]) {
    const axleSide = new THREE.Vector3(s * 0.055, rearAxle.y, rearAxle.z);
    group.add(createTube(bb, axleSide, 0.013, frameRedMat));
    group.add(createTube(seatCluster, axleSide, 0.013, frameRedMat));

    // Matte black front fork blades
    const forkTop = new THREE.Vector3(s * 0.032, headBot.y - steerPivot.y, headBot.z - steerPivot.z);
    const forkEnd = new THREE.Vector3(s * 0.05, frontAxle.y - steerPivot.y, frontAxle.z - steerPivot.z);
    steerGroup.add(createTube(forkTop, forkEnd, 0.015, matteBlackMat));
  }

  // Crankset, chainring, pedals
  const chainring = new THREE.Mesh(
    new THREE.CylinderGeometry(0.10, 0.10, 0.018, 18),
    matteBlackMat
  );
  chainring.rotation.z = Math.PI / 2;
  chainring.position.set(0.055, bb.y, bb.z);
  group.add(chainring);

  for (const s of [-1, 1]) {
    const crank = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.15, 0.024),
      chromeMat
    );
    crank.position.set(s * 0.08, bb.y + s * 0.06, bb.z);
    group.add(crank);

    const pedal = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.022, 0.065),
      matteBlackMat
    );
    pedal.position.set(s * 0.125, bb.y + s * 0.13, bb.z);
    group.add(pedal);
  }

  // Stem & commuter handlebars (pivoted inside steerGroup)
  const stemTop = new THREE.Vector3(0, 1.02, -0.37);
  const headTopLocal = headTop.clone().sub(steerPivot);
  const stemTopLocal = stemTop.clone().sub(steerPivot);
  steerGroup.add(createTube(headTopLocal, stemTopLocal, 0.018, matteBlackMat));

  const bar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.56, 10),
    matteBlackMat
  );
  bar.rotation.z = Math.PI / 2;
  bar.position.copy(stemTopLocal);
  steerGroup.add(bar);

  for (const s of [-1, 1]) {
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019, 0.019, 0.12, 10),
      frameRedMat
    );
    grip.rotation.z = Math.PI / 2;
    grip.position.set(s * 0.25, stemTopLocal.y, stemTopLocal.z);
    steerGroup.add(grip);
  }

  // Front glowing headlight
  const hlHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.036, 0.08, 12),
    chromeMat
  );
  hlHousing.rotation.x = Math.PI / 2;
  hlHousing.position.set(0, 0.94 - steerPivot.y, -0.45 - steerPivot.z);
  steerGroup.add(hlHousing);

  const bikeHlMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e2,
    emissive: 0xffe6a8,
    emissiveIntensity: 1.65,
    roughness: 0.07,
    metalness: 0.16,
    envMapIntensity: 1.75,
  });
  bikeHlMat.userData._baseEmissive = bikeHlMat.emissiveIntensity;
  const hlLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.038, 0.012, 12),
    bikeHlMat
  );
  hlLens.rotation.x = Math.PI / 2;
  hlLens.position.set(0, 0.94 - steerPivot.y, -0.492 - steerPivot.z);
  hlLens.userData.noShadow = true;
  steerGroup.add(hlLens);

  const bikeDrlMat = new THREE.MeshStandardMaterial({
    color: 0xf2f8ff,
    emissive: 0xdcf0ff,
    emissiveIntensity: 1.2,
    roughness: 0.07,
    metalness: 0.16,
    envMapIntensity: 1.65,
  });
  bikeDrlMat.userData._baseEmissive = bikeDrlMat.emissiveIntensity;
  const bikeDrlRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.039, 0.004, 6, 16),
    bikeDrlMat
  );
  bikeDrlRing.position.set(0, 0.94 - steerPivot.y, -0.496 - steerPivot.z);
  bikeDrlRing.userData.noShadow = true;
  steerGroup.add(bikeDrlRing);

  // Seatpost, saddle & compact Cornell seat mount
  const seatTop = new THREE.Vector3(0, 0.99, 0.26);
  group.add(createTube(seatCluster, seatTop, 0.016, chromeMat));

  const saddle = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.048, 0.26),
    matteBlackMat
  );
  saddle.position.set(0, 1.01, 0.27);
  group.add(saddle);

  // Seat mount bracket with red/white Cornell 'C' rear plate
  const rearRack = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.02, 0.34),
    matteBlackMat
  );
  rearRack.position.set(0, 0.78, 0.56);
  group.add(rearRack);

  const bikeReflectorMat = new THREE.MeshStandardMaterial({
    color: 0xcc1616,
    emissive: 0xff1e1e,
    emissiveIntensity: 1.25,
    roughness: 0.08,
    metalness: 0.15,
    envMapIntensity: 1.60,
  });
  bikeReflectorMat.userData._baseEmissive = bikeReflectorMat.emissiveIntensity;
  const reflector = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.032, 0.02),
    bikeReflectorMat
  );
  reflector.position.set(0, 0.78, 0.74);
  reflector.userData.noShadow = true;
  group.add(reflector);

  // Tiny Cornell 'C' head-tube crest badge
  const badgeTex = createCornellCTexture({
    bgColor: '#B31B1B',
    fgColor: '#FFFFFF',
    ringColor: '#FFFFFF',
    size: 128,
  });
  const headBadge = new THREE.Mesh(
    new THREE.CircleGeometry(0.042, 16),
    new THREE.MeshStandardMaterial({
      map: badgeTex,
      roughness: 0.35,
      metalness: 0.2,
    })
  );
  headBadge.position.set(0, 0.81, -0.448);
  headBadge.rotation.y = Math.PI;
  group.add(headBadge);

  // White Cornell stripe on down tube
  const frameAccent = new THREE.Mesh(
    new THREE.BoxGeometry(0.054, 0.04, 0.04),
    whiteMat
  );
  frameAccent.position.set(0, 0.56, -0.20);
  group.add(frameAccent);

  // Curved matte-black front & rear mudguard fenders (partial TorusGeometry)
  const frontFender = new THREE.Mesh(
    new THREE.TorusGeometry(wheelRadius + 0.024, 0.019, 8, 18, Math.PI * 0.58),
    matteBlackMat
  );
  frontFender.rotation.y = Math.PI / 2;
  frontFender.rotation.z = -0.18;
  frontFender.scale.set(1, 1, 1.35);
  frontFender.position.set(0, wheelRadius - steerPivot.y, frontZ - steerPivot.z);
  steerGroup.add(frontFender);

  const rearFender = new THREE.Mesh(
    new THREE.TorusGeometry(wheelRadius + 0.024, 0.019, 8, 20, Math.PI * 0.82),
    matteBlackMat
  );
  rearFender.rotation.y = Math.PI / 2;
  rearFender.rotation.z = 0.22;
  rearFender.scale.set(1, 1, 1.35);
  rearFender.position.set(0, wheelRadius, rearZ);
  group.add(rearFender);

  // Handlebar brake levers
  for (const s of [-1, 1]) {
    const brakeClamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.026, 0.028),
      matteBlackMat
    );
    brakeClamp.position.set(s * 0.175, stemTopLocal.y - 0.004, stemTopLocal.z - 0.012);
    steerGroup.add(brakeClamp);

    const brakeLever = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.01, 0.014),
      chromeMat
    );
    brakeLever.position.set(s * 0.215, stemTopLocal.y - 0.014, stemTopLocal.z - 0.036);
    brakeLever.rotation.y = s * 0.24;
    steerGroup.add(brakeLever);
  }

  // Down-tube water-bottle cage holding a white Cornell water bottle
  const bottleGroup = new THREE.Group();
  bottleGroup.position.set(0, 0.535, -0.11);
  bottleGroup.rotation.x = 0.94;
  group.add(bottleGroup);

  const bottleCageBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.15, 0.012),
    matteBlackMat
  );
  bottleCageBase.position.set(0, 0, -0.028);
  bottleGroup.add(bottleCageBase);

  for (const cy of [-0.04, 0.035]) {
    const cageRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.036, 0.004, 6, 12),
      matteBlackMat
    );
    cageRing.rotation.x = Math.PI / 2;
    cageRing.position.set(0, cy, 0.012);
    bottleGroup.add(cageRing);
  }

  const bottleBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.165, 12),
    whiteMat
  );
  bottleBody.position.set(0, 0.008, 0.012);
  bottleGroup.add(bottleBody);

  const bottleStripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.033, 0.033, 0.038, 12),
    frameRedMat
  );
  bottleStripe.position.set(0, 0.01, 0.012);
  bottleGroup.add(bottleStripe);

  const bottleCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.028, 0.028, 10),
    frameRedMat
  );
  bottleCap.position.set(0, 0.102, 0.012);
  bottleGroup.add(bottleCap);

  // Chain guard strip from chainring to rear axle
  group.add(
    createTube(
      new THREE.Vector3(0.064, bb.y + 0.045, bb.z + 0.02),
      new THREE.Vector3(0.062, rearAxle.y + 0.025, rearAxle.z - 0.02),
      0.018,
      matteBlackMat,
      8
    )
  );

  // Tucked rear kickstand on left chainstay
  group.add(
    createTube(
      new THREE.Vector3(-0.045, bb.y - 0.01, bb.z + 0.15),
      new THREE.Vector3(-0.075, 0.21, rearZ - 0.08),
      0.009,
      matteBlackMat,
      6
    )
  );

  // Machined dark-anodized BB shell collar, brushed headset cups & rear wheel-arch lip trim
  const bbShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.030, 0.030, 0.082, 14),
    darkAnodizedMat
  );
  bbShell.rotation.z = Math.PI / 2;
  bbShell.position.copy(bb);
  bbShell.userData.noShadow = true;
  group.add(bbShell);

  const headsetCupGeo = new THREE.TorusGeometry(0.028, 0.006, 8, 16);
  for (const pt of [headTop, headBot]) {
    const cup = new THREE.Mesh(headsetCupGeo, brushedAlloyMat);
    cup.rotation.x = Math.PI / 2;
    cup.position.copy(pt);
    cup.userData.noShadow = true;
    group.add(cup);
  }

  const rearArchLip = new THREE.Mesh(
    new THREE.TorusGeometry(wheelRadius + 0.028, 0.007, 8, 18, Math.PI * 0.56),
    brushedAlloyMat
  );
  rearArchLip.rotation.y = Math.PI / 2;
  rearArchLip.rotation.z = Math.PI * 0.22;
  rearArchLip.position.set(0, wheelRadius, rearZ);
  rearArchLip.userData.noShadow = true;
  group.add(rearArchLip);

  // Telescopic front fork stanchions & dust wiper seals inside steerGroup (0 PointLights)
  const bikeSuspUnits = [];
  const stanchionGeo = new THREE.CylinderGeometry(0.017, 0.017, 0.145, 10);
  const wiperGeo = new THREE.CylinderGeometry(0.021, 0.020, 0.024, 10);
  const forkDx = (frontAxle.z - headBot.z);
  const forkDy = (headBot.y - frontAxle.y);
  const forkTiltX = Math.atan2(forkDx, forkDy);
  for (const s of [-1, 1]) {
    const stanchionGroup = new THREE.Group();
    const midY = (headBot.y * 0.68 + frontAxle.y * 0.32) - steerPivot.y;
    const midZ = (headBot.z * 0.68 + frontAxle.z * 0.32) - steerPivot.z;
    stanchionGroup.position.set(s * 0.038, midY, midZ);
    stanchionGroup.rotation.x = -forkTiltX;
    const tube = new THREE.Mesh(stanchionGeo, brushedAlloyMat);
    tube.userData.noShadow = true;
    stanchionGroup.add(tube);
    const wiper = new THREE.Mesh(wiperGeo, darkAnodizedMat);
    wiper.position.y = -0.068;
    wiper.userData.noShadow = true;
    stanchionGroup.add(wiper);
    steerGroup.add(stanchionGroup);
    bikeSuspUnits.push({ mesh: stanchionGroup, zSign: -1, xSign: s, gain: 2.0 });
  }

  const bikeStaticGround = [];
  addContactShadowPlane(group, bikeStaticGround, 0, frontZ, 0.24, 0.44, 0.016);
  addContactShadowPlane(group, bikeStaticGround, 0, rearZ, 0.24, 0.44, 0.016);
  addContactShadowPlane(group, bikeStaticGround, 0, 0.0, 0.52, 1.55, 0.014);

  const bikeWheels = [wF, wR];
  const bodyGroup = wrapChassisBody(group, bikeWheels, bikeStaticGround);
  enableShadows(group);

  return {
    group,
    bodyGroup,
    steerGroup,
    wheels: bikeWheels,
    suspUnits: bikeSuspUnits,
    headlights: [hlLens],
    drlLights: [bikeDrlRing],
    taillights: [reflector],
    wheelbase: { halfTrack: 0.35, frontZ: 0.58, rearZ: 0.58 },
  };
}

/**
 * 3. Big Red Roadster (Cornell vintage-modern convertible roadster)
 * Facing -Z, resting cleanly at y = 0.
 */
export function createCarModel() {
  const group = new THREE.Group();
  group.name = 'BigRedRoadster';

  const leatherTex = getLeatherBumpTexture();
  const bodyRedMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.carnelian,
    roughness: 0.19,
    metalness: 0.26,
    clearcoat: 1.0,
    clearcoatRoughness: 0.055,
    envMapIntensity: 1.38,
  });
  const brushedTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd2d8e0,
    roughness: 0.24,
    metalness: 0.90,
    envMapIntensity: 1.28,
  });
  const anodizedTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1d2128,
    roughness: 0.34,
    metalness: 0.76,
    envMapIntensity: 1.15,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: PALETTE.white,
    roughness: 0.3,
    metalness: 0.18,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x161619,
    roughness: 0.76,
    metalness: 0.08,
    ...(leatherTex ? { bumpMap: leatherTex, bumpScale: 0.012 } : {}),
  });
  const blackMat = new THREE.MeshStandardMaterial({
    color: PALETTE.jetBlack,
    roughness: 0.55,
    metalness: 0.25,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: PALETTE.chrome,
    roughness: 0.14,
    metalness: 0.94,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x9ec5e8,
    transparent: true,
    opacity: 0.36,
    roughness: 0.08,
    metalness: 0.3,
  });

  // --- WHEELS (radius 0.38m, axles at y = 0.38) ---
  const wheelRadius = 0.38;
  const wheelSpecs = [
    [-0.90, wheelRadius, -1.32],
    [0.90, wheelRadius, -1.32],
    [-0.90, wheelRadius, 1.28],
    [0.90, wheelRadius, 1.28],
  ];
  const wheels = wheelSpecs.map(([x, y, z]) => {
    const w = createWheel({
      radius: wheelRadius,
      width: 0.24,
      rimColor: PALETTE.chrome,
      hubColor: PALETTE.carnelian,
      spokeCount: 6,
      whitewall: true,
    });
    w.position.set(x, y, z);
    group.add(w);
    return w;
  });

  // --- CHASSIS & SCULPTED BODY ---
  const underbody = new THREE.Mesh(
    new THREE.BoxGeometry(1.66, 0.22, 3.92),
    blackMat
  );
  underbody.position.set(0, 0.34, 0.0);
  group.add(underbody);

  // Long vintage-modern nose / hood
  const hood = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.52, 1.62),
    bodyRedMat
  );
  hood.position.set(0, 0.72, -1.14);
  group.add(hood);

  // Hood top cowl slight taper
  const hoodTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.12, 1.56),
    bodyRedMat
  );
  hoodTop.position.set(0, 1.00, -1.12);
  group.add(hoodTop);

  // Side body panels framing the open cockpit
  for (const s of [-1, 1]) {
    const sideDoor = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.54, 1.48),
      bodyRedMat
    );
    sideDoor.position.set(s * 0.75, 0.72, 0.32);
    group.add(sideDoor);

    // Chrome side trim molding
    const sideTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.045, 3.35),
      chromeMat
    );
    sideTrim.position.set(s * 0.855, 0.76, -0.04);
    group.add(sideTrim);

    // Running board
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.07, 1.72),
      blackMat
    );
    board.position.set(s * 0.88, 0.32, 0.0);
    group.add(board);

    // Curved front & rear fenders
    const frontFender = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.34, 0.96),
      bodyRedMat
    );
    frontFender.position.set(s * 0.82, 0.74, -1.32);
    group.add(frontFender);

    const rearFender = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.36, 1.02),
      bodyRedMat
    );
    rearFender.position.set(s * 0.82, 0.76, 1.28);
    group.add(rearFender);

    // Sculpted dark wheel-well arch moldings + recessed matte-charcoal inner liners & rear mudflaps
    const carWellLinerMat = new THREE.MeshStandardMaterial({
      color: 0x141518,
      roughness: 0.92,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const carWellBackingGeo = new THREE.CircleGeometry(wheelRadius + 0.055, 16, 0, Math.PI);
    for (const wz of [-1.32, 1.28]) {
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(wheelRadius + 0.065, 0.026, 8, 18, Math.PI),
        blackMat
      );
      arch.rotation.y = Math.PI / 2;
      arch.position.set(s * 0.96, wheelRadius + 0.015, wz);
      group.add(arch);

      const liner = new THREE.Mesh(
        new THREE.CylinderGeometry(wheelRadius + 0.055, wheelRadius + 0.055, 0.28, 14, 1, true, 0, Math.PI),
        carWellLinerMat
      );
      liner.rotation.z = Math.PI / 2;
      liner.position.set(s * 0.84, wheelRadius + 0.015, wz);
      liner.userData.noShadow = true;
      group.add(liner);

      const wellBacking = new THREE.Mesh(carWellBackingGeo, carWellLinerMat);
      wellBacking.rotation.y = Math.PI / 2;
      wellBacking.position.set(s * 0.70, wheelRadius + 0.015, wz);
      wellBacking.userData.noShadow = true;
      group.add(wellBacking);
    }

    // Subtle rear rubber mudflap behind rear wheel
    const rearMudflap = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.22, 0.024),
      carWellLinerMat
    );
    rearMudflap.position.set(s * 0.89, 0.20, 1.72);
    rearMudflap.rotation.x = 0.08;
    rearMudflap.userData.noShadow = true;
    group.add(rearMudflap);

    // Chrome side-view wing mirrors mounted on both doors
    const mirrorStalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.015, 0.09, 8),
      chromeMat
    );
    mirrorStalk.position.set(s * 0.84, 1.01, -0.20);
    mirrorStalk.rotation.z = -s * 0.38;
    group.add(mirrorStalk);

    const mirrorPod = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 8),
      chromeMat
    );
    mirrorPod.scale.set(1.15, 0.75, 1.45);
    mirrorPod.position.set(s * 0.905, 1.055, -0.20);
    group.add(mirrorPod);

    // Chrome door handles
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.032, 0.16),
      chromeMat
    );
    handle.position.set(s * 0.855, 0.88, 0.44);
    group.add(handle);
  }

  // Chrome hood spear ornament
  const hoodOrnamentBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.034, 0.055, 0.12),
    chromeMat
  );
  hoodOrnamentBase.position.set(0, 1.095, -1.78);
  group.add(hoodOrnamentBase);

  const hoodSpear = new THREE.Mesh(
    new THREE.ConeGeometry(0.024, 0.24, 8),
    chromeMat
  );
  hoodSpear.rotation.x = -Math.PI / 2;
  hoodSpear.position.set(0, 1.115, -1.86);
  group.add(hoodSpear);

  // Rear deck / trunk
  const rearDeck = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.56, 1.02),
    bodyRedMat
  );
  rearDeck.position.set(0, 0.74, 1.46);
  group.add(rearDeck);

  // Crisp white racing stripe down hood & rear deck
  const hoodStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.018, 1.58),
    whiteMat
  );
  hoodStripe.position.set(0, 1.066, -1.12);
  group.add(hoodStripe);

  const rearStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.018, 0.96),
    whiteMat
  );
  rearStripe.position.set(0, 1.026, 1.48);
  group.add(rearStripe);

  // Chrome radiator grille
  const grilleFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.54, 0.08),
    chromeMat
  );
  grilleFrame.position.set(0, 0.72, -1.97);
  group.add(grilleFrame);

  const grilleCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.44, 0.09),
    blackMat
  );
  grilleCore.position.set(0, 0.72, -1.975);
  group.add(grilleCore);

  for (let i = -3; i <= 3; i++) {
    const slat = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.44, 0.10),
      chromeMat
    );
    slat.position.set(i * 0.11, 0.72, -1.98);
    group.add(slat);
  }

  // Chrome front & rear bumpers
  const frontBumper = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 0.12, 0.14),
    chromeMat
  );
  frontBumper.position.set(0, 0.42, -2.06);
  group.add(frontBumper);

  const rearBumper = new THREE.Mesh(
    new THREE.BoxGeometry(1.88, 0.12, 0.14),
    chromeMat
  );
  rearBumper.position.set(0, 0.42, 2.04);
  group.add(rearBumper);

  // Dark-steel underbody twin-muffler box + dual rolled chrome exhaust tips with recessed inner bores
  const mufflerSteelMat = new THREE.MeshStandardMaterial({
    color: 0x262930,
    roughness: 0.52,
    metalness: 0.72,
  });
  const boreBlackMat = new THREE.MeshStandardMaterial({
    color: 0x090a0c,
    roughness: 0.95,
    metalness: 0.08,
  });
  const mufflerBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.13, 0.44),
    mufflerSteelMat
  );
  mufflerBox.position.set(0, 0.29, 1.66);
  mufflerBox.userData.noShadow = true;
  group.add(mufflerBox);

  for (const s of [-1, 1]) {
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.28, 10),
      chromeMat
    );
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(s * 0.52, 0.30, 2.02);
    group.add(pipe);

    const lipTorus = new THREE.Mesh(
      new THREE.TorusGeometry(0.044, 0.008, 8, 16),
      chromeMat
    );
    lipTorus.position.set(s * 0.52, 0.30, 2.212);
    lipTorus.userData.noShadow = true;
    group.add(lipTorus);

    const boreDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.036, 12),
      boreBlackMat
    );
    boreDisc.position.set(s * 0.52, 0.30, 2.218);
    boreDisc.userData.noShadow = true;
    group.add(boreDisc);
  }

  // --- BLACK LEATHER CONVERTIBLE INTERIOR ---
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.10, 1.44),
    leatherMat
  );
  floor.position.set(0, 0.48, 0.32);
  group.add(floor);

  const dash = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.26, 0.28),
    leatherMat
  );
  dash.position.set(0, 0.90, -0.32);
  group.add(dash);

  // Twin dashboard speedometer dials with emissive tick texture & glowing needles
  const gaugeTex = getGaugeDialTexture();
  const dialFaceMat = new THREE.MeshStandardMaterial({
    color: gaugeTex ? 0xffffff : 0x0e1218,
    roughness: 0.38,
    metalness: 0.18,
    ...(gaugeTex ? {
      map: gaugeTex,
      emissive: 0xffdfaa,
      emissiveMap: gaugeTex,
      emissiveIntensity: 0.65,
    } : {}),
  });
  const dialNeedleMat = new THREE.MeshStandardMaterial({
    color: 0xff5a2a,
    emissive: 0xff4518,
    emissiveIntensity: 1.1,
    roughness: 0.25,
  });
  for (const dx of [-0.44, -0.28]) {
    const bezel = new THREE.Mesh(
      new THREE.TorusGeometry(0.062, 0.009, 8, 16),
      chromeMat
    );
    bezel.position.set(dx, 0.93, -0.175);
    bezel.userData.noShadow = true;
    group.add(bezel);

    const face = new THREE.Mesh(
      new THREE.CircleGeometry(0.058, 16),
      dialFaceMat
    );
    face.position.set(dx, 0.93, -0.176);
    face.userData.noShadow = true;
    group.add(face);

    const needle = new THREE.Mesh(
      new THREE.BoxGeometry(0.007, 0.044, 0.004),
      dialNeedleMat
    );
    needle.position.set(dx + 0.01, 0.94, -0.172);
    needle.rotation.z = dx < -0.35 ? -0.55 : 0.45;
    needle.userData.noShadow = true;
    group.add(needle);
  }

  // Dual leather seats
  for (const s of [-1, 1]) {
    const seatBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.14, 0.54),
      leatherMat
    );
    seatBase.position.set(s * 0.36, 0.58, 0.38);
    group.add(seatBase);

    const seatBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.56, 0.14),
      leatherMat
    );
    seatBack.position.set(s * 0.36, 0.88, 0.62);
    seatBack.rotation.x = -0.18;
    group.add(seatBack);

    const headrest = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.15, 0.10),
      bodyRedMat
    );
    headrest.position.set(s * 0.36, 1.20, 0.68);
    group.add(headrest);
  }

  // Steering wheel (driver side -X)
  const steeringCol = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.38, 10),
    blackMat
  );
  steeringCol.rotation.x = Math.PI / 2 + 0.38;
  steeringCol.position.set(-0.36, 0.96, -0.14);
  group.add(steeringCol);

  const steeringWheel = new THREE.Group();
  steeringWheel.name = 'CarSteeringWheel';
  steeringWheel.rotation.x = -0.38;
  steeringWheel.position.set(-0.36, 1.03, 0.02);
  const steeringRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.022, 10, 20),
    leatherMat
  );
  steeringWheel.add(steeringRim);
  const steeringHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.046, 0.036, 10),
    chromeMat
  );
  steeringHub.rotation.x = Math.PI / 2;
  steeringHub.userData.noShadow = true;
  steeringWheel.add(steeringHub);
  const spokeGeo = new THREE.BoxGeometry(0.022, 0.14, 0.014);
  for (let si = 0; si < 3; si++) {
    const ang = (si * Math.PI * 2) / 3 + Math.PI / 6;
    const spoke = new THREE.Mesh(spokeGeo, chromeMat);
    spoke.position.set(Math.cos(ang) * 0.08, Math.sin(ang) * 0.08, 0);
    spoke.rotation.z = ang - Math.PI / 2;
    spoke.userData.noShadow = true;
    steeringWheel.add(spoke);
  }
  group.add(steeringWheel);

  // Center console gear shifter (boot, chrome stalk & Carnelian shift knob)
  const shifterBoot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.056, 0.08, 10),
    leatherMat
  );
  shifterBoot.position.set(0.0, 0.57, -0.02);
  shifterBoot.userData.noShadow = true;
  group.add(shifterBoot);

  const shifterStalk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.010, 0.012, 0.19, 8),
    chromeMat
  );
  shifterStalk.position.set(0.0, 0.68, -0.01);
  shifterStalk.rotation.x = 0.14;
  shifterStalk.userData.noShadow = true;
  group.add(shifterStalk);

  const shifterKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 10, 8),
    bodyRedMat
  );
  shifterKnob.position.set(0.0, 0.78, 0.005);
  shifterKnob.userData.noShadow = true;
  group.add(shifterKnob);

  // Driver footwell pedals (clutch, brake, accelerator)
  const pedalGeo = new THREE.BoxGeometry(0.055, 0.095, 0.016);
  for (const px of [-0.47, -0.36, -0.25]) {
    const pedal = new THREE.Mesh(pedalGeo, chromeMat);
    pedal.position.set(px, 0.58, -0.23);
    pedal.rotation.x = -0.35;
    pedal.userData.noShadow = true;
    group.add(pedal);
  }

  // Folded crisp-white convertible soft-top boot
  const softTopBoot = new THREE.Mesh(
    new THREE.BoxGeometry(1.44, 0.18, 0.34),
    whiteMat
  );
  softTopBoot.position.set(0, 1.06, 0.94);
  group.add(softTopBoot);

  // --- CHROME WINDSHIELD FRAME & TINTED GLASS ---
  const wsGroup = new THREE.Group();
  wsGroup.position.set(0, 1.04, -0.44);
  wsGroup.rotation.x = -0.34;
  group.add(wsGroup);

  const wsGlass = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.44, 0.03), glassMat);
  wsGlass.position.y = 0.22;
  wsGroup.add(wsGlass);

  const wsTopBar = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.05, 0.055), chromeMat);
  wsTopBar.position.y = 0.45;
  wsGroup.add(wsTopBar);

  for (const s of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 0.055), chromeMat);
    pillar.position.set(s * 0.70, 0.22, 0);
    wsGroup.add(pillar);
  }

  // --- REAR SPARE TIRE WITH CRISP WHITE 'C' CREST ---
  const spareGroup = new THREE.Group();
  spareGroup.position.set(0, 0.80, 2.04);
  group.add(spareGroup);

  const spareTire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.18, 22),
    blackMat
  );
  spareTire.rotation.x = Math.PI / 2;
  spareGroup.add(spareTire);

  const spareCover = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.195, 22),
    bodyRedMat
  );
  spareCover.rotation.x = Math.PI / 2;
  spareGroup.add(spareCover);

  const crestTex = createCornellCTexture({
    bgColor: '#B31B1B',
    fgColor: '#FFFFFF',
    ringColor: '#FFFFFF',
    size: 256,
  });
  const crestDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.29, 24),
    new THREE.MeshStandardMaterial({
      map: crestTex,
      roughness: 0.3,
      metalness: 0.15,
    })
  );
  crestDisc.position.z = 0.102;
  spareGroup.add(crestDisc);

  // 'BIG RED' rear license plate
  const plateTex = createPlateTexture('BIG RED');
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.18),
    new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.4 })
  );
  plate.position.set(0, 0.42, 2.115);
  group.add(plate);

  // --- BRIGHT GLOWING HEADLIGHTS, DRL BROWS, TAILLIGHTS & AMBER SIDE MARKERS ---
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xfff9e8,
    emissive: 0xffeac0,
    emissiveIntensity: 1.95,
    roughness: 0.06,
    metalness: 0.18,
    envMapIntensity: 1.85,
  });
  hlMat.userData._baseEmissive = hlMat.emissiveIntensity;
  const drlMat = new THREE.MeshStandardMaterial({
    color: 0xf2f8ff,
    emissive: 0xdcf0ff,
    emissiveIntensity: 1.35,
    roughness: 0.07,
    metalness: 0.16,
    envMapIntensity: 1.70,
  });
  drlMat.userData._baseEmissive = drlMat.emissiveIntensity;
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xd91818,
    emissive: 0xff1a16,
    emissiveIntensity: 1.65,
    roughness: 0.08,
    metalness: 0.15,
    envMapIntensity: 1.65,
  });
  tlMat.userData._baseEmissive = tlMat.emissiveIntensity;
  const brakeCoreMat = new THREE.MeshStandardMaterial({
    color: 0xff261a,
    emissive: 0xff1a12,
    emissiveIntensity: 1.85,
    roughness: 0.06,
    metalness: 0.16,
    envMapIntensity: 1.80,
  });
  brakeCoreMat.userData._baseEmissive = brakeCoreMat.emissiveIntensity;
  const amberSideMarkerMat = new THREE.MeshStandardMaterial({
    color: 0xffa61a,
    emissive: 0xff9810,
    emissiveIntensity: 1.25,
    roughness: 0.16,
    metalness: 0.08,
  });
  amberSideMarkerMat.userData._baseEmissive = amberSideMarkerMat.emissiveIntensity;

  const headlights = [];
  const drlLights = [];
  const taillights = [];
  const markers = [];
  const reverseLights = [];
  const reverseMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fa,
    emissive: 0xffffff,
    emissiveIntensity: 0.06,
    roughness: 0.12,
  });
  reverseMat.userData._baseEmissive = reverseMat.emissiveIntensity;

  for (const s of [-1, 1]) {
    const pod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.115, 0.24, 16),
      chromeMat
    );
    pod.rotation.x = Math.PI / 2;
    pod.position.set(s * 0.72, 0.88, -1.86);
    group.add(pod);

    const hl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.118, 0.118, 0.03, 16),
      hlMat
    );
    hl.rotation.x = Math.PI / 2;
    hl.position.set(s * 0.72, 0.88, -1.985);
    hl.userData.noShadow = true;
    group.add(hl);
    headlights.push(hl);

    // Slender cool-white DRL brow strip integrated along upper headlamp housing (0 dynamic lights)
    const drlBrow = new THREE.Mesh(
      new THREE.TorusGeometry(0.124, 0.011, 6, 14, Math.PI * 0.78),
      drlMat
    );
    drlBrow.position.set(s * 0.72, 0.882, -1.988);
    drlBrow.rotation.z = Math.PI * 0.11;
    drlBrow.userData.noShadow = true;
    group.add(drlBrow);
    drlLights.push(drlBrow);

    const tlHousing = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.13, 0.06),
      chromeMat
    );
    tlHousing.position.set(s * 0.72, 0.78, 1.98);
    group.add(tlHousing);

    const tl = new THREE.Mesh(
      new THREE.BoxGeometry(0.23, 0.088, 0.04),
      tlMat
    );
    tl.position.set(s * 0.72, 0.78, 2.005);
    tl.userData.noShadow = true;
    group.add(tl);
    taillights.push(tl);

    // Crisp inner brake-optic core inside each rear taillight lens
    const tlCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 0.044, 0.016),
      brakeCoreMat
    );
    tlCore.position.set(s * 0.72, 0.78, 2.022);
    tlCore.userData.noShadow = true;
    group.add(tlCore);
    taillights.push(tlCore);

    const revHousing = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.10, 0.06), chromeMat);
    revHousing.position.set(s * 0.49, 0.78, 1.98);
    revHousing.userData.noShadow = true;
    group.add(revHousing);

    const rev = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.066, 0.04), reverseMat);
    rev.position.set(s * 0.49, 0.78, 2.005);
    rev.userData.noShadow = true;
    group.add(rev);
    reverseLights.push(rev);

    // Flush amber front fender side markers (0 dynamic lights)
    const sideMarker = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.036, 0.11),
      amberSideMarkerMat
    );
    sideMarker.position.set(s * 0.982, 0.72, -1.68);
    sideMarker.userData.noShadow = true;
    group.add(sideMarker);
    markers.push(sideMarker);
  }

  // Sleek center high-mount stop lamp (CHMSL) strip along rear deck edge (0 dynamic lights)
  const chmslMat = new THREE.MeshStandardMaterial({
    color: 0xb81414,
    emissive: 0xff1c16,
    emissiveIntensity: 0.48,
    roughness: 0.08,
    metalness: 0.15,
    envMapIntensity: 1.60,
  });
  chmslMat.userData._baseEmissive = chmslMat.emissiveIntensity;
  const chmslBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.044, 0.045),
    blackMat
  );
  chmslBezel.position.set(0, 1.032, 1.955);
  chmslBezel.userData.noShadow = true;
  group.add(chmslBezel);

  const chmslStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.026, 0.024),
    chmslMat
  );
  chmslStrip.position.set(0, 1.032, 1.974);
  chmslStrip.userData.noShadow = true;
  group.add(chmslStrip);
  taillights.push(chmslStrip);

  const chmslCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.013, 0.012),
    brakeCoreMat
  );
  chmslCore.position.set(0, 1.032, 1.985);
  chmslCore.userData.noShadow = true;
  group.add(chmslCore);
  taillights.push(chmslCore);

  // Dark-anodized & brushed-metal front splitter, rocker sills, and wheel-arch lip flares
  const frontSplitter = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.032, 0.24),
    anodizedTrimMat
  );
  frontSplitter.position.set(0, 0.245, -2.01);
  frontSplitter.userData.noShadow = true;
  group.add(frontSplitter);

  const frontSplitterLip = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.016, 0.032),
    brushedTrimMat
  );
  frontSplitterLip.position.set(0, 0.248, -2.125);
  frontSplitterLip.userData.noShadow = true;
  group.add(frontSplitterLip);

  const carArchGeo = new THREE.TorusGeometry(wheelRadius + 0.055, 0.018, 8, 20, Math.PI);
  for (const s of [-1, 1]) {
    const rockerSill = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.068, 1.62),
      anodizedTrimMat
    );
    rockerSill.position.set(s * 0.845, 0.255, -0.02);
    rockerSill.userData.noShadow = true;
    group.add(rockerSill);

    const rockerAccent = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.024, 1.56),
      brushedTrimMat
    );
    rockerAccent.position.set(s * 0.872, 0.272, -0.02);
    rockerAccent.userData.noShadow = true;
    group.add(rockerAccent);

    for (const wz of [-1.32, 1.28]) {
      const archLip = new THREE.Mesh(carArchGeo, brushedTrimMat);
      archLip.rotation.y = Math.PI / 2;
      archLip.position.set(s * 0.855, wheelRadius + 0.015, wz);
      archLip.userData.noShadow = true;
      group.add(archLip);
    }
  }

  // Lightweight shared-material coilover struts inside all 4 wheel wells (0 PointLights)
  const carSuspUnits = [];
  const carDamperGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.30, 8);
  const carCollarGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.036, 10);
  const carCoilGeo = new THREE.TorusGeometry(0.044, 0.009, 6, 12);
  for (const s of [-1, 1]) {
    for (const wz of [-1.32, 1.28]) {
      const strut = new THREE.Group();
      strut.position.set(s * 0.72, wheelRadius + 0.19, wz);
      strut.rotation.z = s * 0.12;
      const damper = new THREE.Mesh(carDamperGeo, brushedTrimMat);
      damper.userData.noShadow = true;
      strut.add(damper);
      const collar = new THREE.Mesh(carCollarGeo, anodizedTrimMat);
      collar.position.y = 0.12;
      collar.userData.noShadow = true;
      strut.add(collar);
      for (let ci = -1; ci <= 1; ci++) {
        const coil = new THREE.Mesh(carCoilGeo, bodyRedMat);
        coil.rotation.x = Math.PI / 2;
        coil.position.y = ci * 0.055;
        coil.userData.noShadow = true;
        strut.add(coil);
      }
      group.add(strut);
      carSuspUnits.push({ mesh: strut, zSign: wz < 0 ? -1 : 1, xSign: s, gain: 2.4 });
    }
  }

  const carStaticGround = [];
  for (const [wx, , wz] of wheelSpecs) {
    addContactShadowPlane(group, carStaticGround, wx, wz, 0.44, 0.72, 0.016);
  }
  addContactShadowPlane(group, carStaticGround, 0, -0.02, 2.05, 4.15, 0.014);

  const bodyGroup = wrapChassisBody(group, wheels, carStaticGround);
  enableShadows(group);

  return {
    group,
    bodyGroup,
    steeringWheel,
    wheels,
    suspUnits: carSuspUnits,
    headlights,
    drlLights,
    taillights,
    markers,
    reverseLights,
    wheelbase: { halfTrack: 0.90, frontZ: 1.32, rearZ: 1.28 },
  };
}

/**
 * 4. TCAT Route 30 Transit Bus
 * Iconic Ithaca campus bus: white & jet-black body, Carnelian Red stripe,
 * panoramic tinted windows, glowing amber LED marquee "30 CORNELL · COMMONS".
 * Facing -Z, resting cleanly at y = 0.
 */
export function createTcatBusModel() {
  const group = new THREE.Group();
  group.name = 'TCATBus';

  const whiteBodyMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.white,
    roughness: 0.28,
    metalness: 0.12,
    clearcoat: 0.62,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.22,
  });
  const blackMat = new THREE.MeshStandardMaterial({
    color: PALETTE.jetBlack,
    roughness: 0.65,
    metalness: 0.18,
  });
  const redStripeMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.carnelian,
    roughness: 0.24,
    metalness: 0.20,
    clearcoat: 0.72,
    clearcoatRoughness: 0.10,
    envMapIntensity: 1.28,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: PALETTE.glass,
    roughness: 0.1,
    metalness: 0.62,
  });
  const windshieldMat = new THREE.MeshPhysicalMaterial({
    color: 0x162432,
    transparent: true,
    opacity: 0.42,
    roughness: 0.08,
    metalness: 0.25,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.35,
  });
  const brushedBusTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd4dae2,
    roughness: 0.26,
    metalness: 0.88,
    envMapIntensity: 1.22,
  });
  const anodizedBusTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1c2026,
    roughness: 0.36,
    metalness: 0.72,
    envMapIntensity: 1.12,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: PALETTE.chrome,
    roughness: 0.25,
    metalness: 0.85,
  });
  const roofPodMat = new THREE.MeshStandardMaterial({
    color: 0xe6e8ec,
    roughness: 0.5,
    metalness: 0.15,
  });

  // --- 4 HEAVY-DUTY BUS WHEELS (radius 0.52m, axles at y = 0.52) ---
  const wheelRadius = 0.52;
  const wheelCoords = [
    [-1.20, wheelRadius, -2.75],
    [1.20, wheelRadius, -2.75],
    [-1.20, wheelRadius, 2.55],
    [1.20, wheelRadius, 2.55],
  ];
  const wheels = wheelCoords.map(([x, y, z]) => {
    const w = createWheel({
      radius: wheelRadius,
      width: 0.34,
      rimColor: PALETTE.chrome,
      hubColor: PALETTE.jetBlack,
      spokeCount: 5,
    });
    w.position.set(x, y, z);
    group.add(w);
    return w;
  });

  // --- MAIN BUS BODY ---
  // Jet-black lower skirt
  const lowerSkirt = new THREE.Mesh(
    new THREE.BoxGeometry(2.50, 0.56, 8.70),
    blackMat
  );
  lowerSkirt.position.set(0, 0.72, 0);
  group.add(lowerSkirt);

  // Crisp white upper hull split at z = -3.38 to open a recessed driver cab behind the windshield
  const upperBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.52, 2.02, 7.76),
    whiteBodyMat
  );
  upperBody.position.set(0, 2.00, 0.50);
  group.add(upperBody);

  const frontNoseLower = new THREE.Mesh(
    new THREE.BoxGeometry(2.52, 0.36, 1.00),
    whiteBodyMat
  );
  frontNoseLower.position.set(0, 1.17, -3.88);
  group.add(frontNoseLower);

  const frontHeader = new THREE.Mesh(
    new THREE.BoxGeometry(2.52, 0.51, 1.00),
    whiteBodyMat
  );
  frontHeader.position.set(0, 2.755, -3.88);
  group.add(frontHeader);

  for (const s of [-1, 1]) {
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.18, 1.00),
      whiteBodyMat
    );
    pillar.position.set(s * 1.19, 1.92, -3.88);
    group.add(pillar);
  }

  // Visible driver cab interior: dark backdrop, dashboard, driver seat, steering wheel & fare box
  const cabBack = new THREE.Mesh(
    new THREE.BoxGeometry(2.26, 1.16, 0.06),
    blackMat
  );
  cabBack.position.set(0, 1.92, -3.41);
  cabBack.userData.noShadow = true;
  group.add(cabBack);

  const cabDash = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.24, 0.34),
    blackMat
  );
  cabDash.position.set(-0.50, 1.46, -4.18);
  cabDash.userData.noShadow = true;
  group.add(cabDash);

  const seatMat = new THREE.MeshStandardMaterial({
    color: 0x262930,
    roughness: 0.85,
    metalness: 0.05,
  });
  const driverSeatBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.14, 0.48),
    seatMat
  );
  driverSeatBase.position.set(-0.58, 1.56, -3.68);
  driverSeatBase.userData.noShadow = true;
  group.add(driverSeatBase);

  const driverSeatBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.50, 0.68, 0.14),
    seatMat
  );
  driverSeatBack.position.set(-0.58, 1.96, -3.50);
  driverSeatBack.rotation.x = -0.10;
  driverSeatBack.userData.noShadow = true;
  group.add(driverSeatBack);

  const busSteerCol = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.036, 0.44, 8),
    blackMat
  );
  busSteerCol.position.set(-0.58, 1.62, -4.08);
  busSteerCol.rotation.x = -0.45;
  busSteerCol.userData.noShadow = true;
  group.add(busSteerCol);

  const steeringWheel = new THREE.Group();
  steeringWheel.name = 'TcatSteeringWheel';
  steeringWheel.position.set(-0.58, 1.82, -3.98);
  steeringWheel.rotation.x = Math.PI / 2 - 0.45;
  const busSteerWheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.024, 8, 18),
    blackMat
  );
  busSteerWheel.userData.noShadow = true;
  steeringWheel.add(busSteerWheel);
  const busSteerHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.056, 0.04, 8),
    blackMat
  );
  busSteerHub.rotation.x = Math.PI / 2;
  busSteerHub.userData.noShadow = true;
  steeringWheel.add(busSteerHub);
  const busSpokeGeo = new THREE.BoxGeometry(0.028, 0.18, 0.016);
  for (let si = 0; si < 3; si++) {
    const ang = (si * Math.PI * 2) / 3 + Math.PI / 6;
    const spoke = new THREE.Mesh(busSpokeGeo, blackMat);
    spoke.position.set(Math.cos(ang) * 0.10, Math.sin(ang) * 0.10, 0);
    spoke.rotation.z = ang - Math.PI / 2;
    spoke.userData.noShadow = true;
    steeringWheel.add(spoke);
  }
  group.add(steeringWheel);

  // Curbside transit fare box
  const fareBoxBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.62, 0.28),
    blackMat
  );
  fareBoxBody.position.set(0.38, 1.66, -4.00);
  fareBoxBody.userData.noShadow = true;
  group.add(fareBoxBody);

  const fareBoxTop = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.08, 0.30),
    chromeMat
  );
  fareBoxTop.position.set(0.38, 1.99, -4.00);
  fareBoxTop.userData.noShadow = true;
  group.add(fareBoxTop);

  const fareBoxLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.04, 0.02),
    new THREE.MeshStandardMaterial({
      color: 0x38e078,
      emissive: 0x20d864,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    })
  );
  fareBoxLed.position.set(0.38, 1.94, -4.15);
  fareBoxLed.userData.noShadow = true;
  group.add(fareBoxLed);

  // Rounded roof cap
  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(2.38, 0.14, 8.54),
    whiteBodyMat
  );
  roofCap.position.set(0, 3.06, 0);
  group.add(roofCap);

  // Roof HVAC unit pods
  const acUnit = new THREE.Mesh(
    new THREE.BoxGeometry(1.64, 0.24, 2.40),
    roofPodMat
  );
  acUnit.position.set(0, 3.22, 0.55);
  group.add(acUnit);

  const acFront = new THREE.Mesh(
    new THREE.BoxGeometry(1.20, 0.16, 1.10),
    roofPodMat
  );
  acFront.position.set(0, 3.18, -2.10);
  group.add(acFront);

  // Roof safety hatches + twin radio whip antennas
  for (const hz of [-0.88, 2.55]) {
    const hatchFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.06, 0.72),
      blackMat
    );
    hatchFrame.position.set(0, 3.14, hz);
    group.add(hatchFrame);

    const hatchLid = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.045, 0.64),
      roofPodMat
    );
    hatchLid.position.set(0, 3.175, hz);
    group.add(hatchLid);
  }

  for (const s of [-1, 1]) {
    const antBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.036, 0.06, 8),
      blackMat
    );
    antBase.position.set(s * 0.72, 3.14, -3.45);
    group.add(antBase);

    const antWhip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.011, 0.72, 6),
      blackMat
    );
    antWhip.position.set(s * 0.72, 3.48, -3.36);
    antWhip.rotation.x = 0.24;
    group.add(antWhip);
  }

  // Matte-black wheel-well arch skirts, recessed charcoal inner liners & heavy rear rubber mudflaps
  const tcatWellLinerMat = new THREE.MeshStandardMaterial({
    color: 0x131417,
    roughness: 0.93,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const mudflapReflectorMat = new THREE.MeshStandardMaterial({
    color: 0xe6ecf4,
    emissive: 0x8ea4be,
    emissiveIntensity: 0.28,
    roughness: 0.28,
    metalness: 0.65,
  });
  const tcatWellBackingGeo = new THREE.CircleGeometry(wheelRadius + 0.055, 16, 0, Math.PI);
  for (const s of [-1, 1]) {
    for (const wz of [-2.75, 2.55]) {
      const skirtArch = new THREE.Mesh(
        new THREE.TorusGeometry(wheelRadius + 0.085, 0.048, 8, 18, Math.PI),
        blackMat
      );
      skirtArch.rotation.y = Math.PI / 2;
      skirtArch.position.set(s * 1.245, wheelRadius + 0.02, wz);
      group.add(skirtArch);

      const wellLiner = new THREE.Mesh(
        new THREE.CylinderGeometry(wheelRadius + 0.068, wheelRadius + 0.068, 0.38, 14, 1, true, 0, Math.PI),
        tcatWellLinerMat
      );
      wellLiner.rotation.z = Math.PI / 2;
      wellLiner.position.set(s * 1.12, wheelRadius + 0.02, wz);
      wellLiner.userData.noShadow = true;
      group.add(wellLiner);

      const wellBacking = new THREE.Mesh(tcatWellBackingGeo, tcatWellLinerMat);
      wellBacking.rotation.y = Math.PI / 2;
      wellBacking.position.set(s * 0.93, wheelRadius + 0.02, wz);
      wellBacking.userData.noShadow = true;
      group.add(wellBacking);
    }

    // Heavy black rubber rear splash mudflap with subtle silver reflective strip
    const mudflap = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.38, 0.032),
      tcatWellLinerMat
    );
    mudflap.position.set(s * 1.16, 0.25, 3.16);
    mudflap.rotation.x = 0.06;
    mudflap.userData.noShadow = true;
    group.add(mudflap);

    const reflectorBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.042, 0.012),
      mudflapReflectorMat
    );
    reflectorBar.position.set(s * 1.16, 0.14, 3.182);
    reflectorBar.rotation.x = 0.06;
    reflectorBar.userData.noShadow = true;
    group.add(reflectorBar);
  }

  // Rear-left underbody diesel tailpipe with brushed heat-shield collar & dark recessed bore
  const dieselPipeMat = new THREE.MeshStandardMaterial({
    color: 0x363a42,
    roughness: 0.46,
    metalness: 0.78,
  });
  const dieselBoreMat = new THREE.MeshStandardMaterial({
    color: 0x090a0c,
    roughness: 0.95,
    metalness: 0.08,
  });
  const dieselPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.056, 0.48, 12),
    dieselPipeMat
  );
  dieselPipe.rotation.x = Math.PI / 2;
  dieselPipe.position.set(-0.82, 0.34, 4.26);
  dieselPipe.userData.noShadow = true;
  group.add(dieselPipe);

  const dieselCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, 0.18, 12),
    chromeMat
  );
  dieselCollar.rotation.x = Math.PI / 2;
  dieselCollar.position.set(-0.82, 0.34, 4.30);
  dieselCollar.userData.noShadow = true;
  group.add(dieselCollar);

  const dieselLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.052, 0.008, 8, 14),
    chromeMat
  );
  dieselLip.position.set(-0.82, 0.34, 4.50);
  dieselLip.userData.noShadow = true;
  group.add(dieselLip);

  const dieselBore = new THREE.Mesh(
    new THREE.CircleGeometry(0.044, 12),
    dieselBoreMat
  );
  dieselBore.position.set(-0.82, 0.34, 4.505);
  dieselBore.userData.noShadow = true;
  group.add(dieselBore);

  // Carnelian Red Cornell transit stripe wrapping sides & rear
  const sideStripe = new THREE.Mesh(
    new THREE.BoxGeometry(2.56, 0.34, 8.78),
    redStripeMat
  );
  sideStripe.position.set(0, 1.16, 0);
  group.add(sideStripe);

  // Side TCAT Route 30 Cornell graphic panels
  const sideBadgeTex = createTcatSideBadgeTexture();
  const sideBadgeMat = new THREE.MeshStandardMaterial({
    map: sideBadgeTex,
    roughness: 0.35,
    metalness: 0.1,
  });
  for (const s of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.54), sideBadgeMat);
    panel.position.set(s * 1.288, 1.20, 0.1);
    panel.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(panel);
  }

  // --- PANORAMIC DARK-TINTED PASSENGER WINDOWS ---
  // Black window-band surround along both sides
  const windowBand = new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 1.06, 7.60),
    blackMat
  );
  windowBand.position.set(0, 2.10, 0.20);
  group.add(windowBand);

  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const zPos = -2.45 + i * 1.40;
      const pane = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.92, 1.24),
        windowMat
      );
      pane.position.set(s * 1.275, 2.10, zPos);
      group.add(pane);
    }
  }

  // Curbside (+X) folding passenger doors near front & middle
  for (const doorZ of [-3.58, 0.52]) {
    const doorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 1.98, 0.94),
      blackMat
    );
    doorFrame.position.set(1.268, 1.56, doorZ);
    group.add(doorFrame);

    const doorGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 1.46, 0.78),
      windowMat
    );
    doorGlass.position.set(1.274, 1.72, doorZ);
    group.add(doorGlass);
  }

  // Curbside (+X) glowing amber route-number '30' LED strip above front door (flush at x <= 1.275)
  const curbsideRouteTex = createTcatMarqueeTexture('30');
  const curbsideRouteBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.24, 0.62),
    blackMat
  );
  curbsideRouteBezel.position.set(1.264, 2.74, -3.58);
  group.add(curbsideRouteBezel);

  const curbsideRouteScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.18),
    new THREE.MeshStandardMaterial({
      map: curbsideRouteTex,
      emissive: 0xffa800,
      emissiveMap: curbsideRouteTex,
      emissiveIntensity: 1.45,
      roughness: 0.2,
    })
  );
  curbsideRouteScreen.position.set(1.274, 2.74, -3.58);
  curbsideRouteScreen.rotation.y = Math.PI / 2;
  curbsideRouteScreen.userData.noShadow = true;
  group.add(curbsideRouteScreen);

  // Wide wrap-around front windshield (tinted transparent glass showing driver cab)
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(2.26, 1.18, 0.04),
    windshieldMat
  );
  windshield.position.set(0, 1.92, -4.38);
  windshield.userData.noShadow = true;
  group.add(windshield);

  // Front windshield visor brow
  const visorBrow = new THREE.Mesh(
    new THREE.BoxGeometry(2.38, 0.075, 0.20),
    blackMat
  );
  visorBrow.position.set(0, 2.51, -4.45);
  visorBrow.rotation.x = 0.20;
  group.add(visorBrow);

  // Twin windshield wipers
  for (const s of [-1, 1]) {
    const wiper = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.03, 0.03),
      blackMat
    );
    wiper.position.set(s * 0.42, 1.42, -4.42);
    wiper.rotation.z = s * 0.22;
    group.add(wiper);

    // Side wing mirrors on arms
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.04), blackMat);
    arm.position.set(s * 1.38, 2.28, -4.20);
    group.add(arm);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.14), blackMat);
    mirror.position.set(s * 1.50, 2.16, -4.22);
    group.add(mirror);
  }

  // --- GLOWING AMBER LED FRONT DESTINATION MARQUEE ---
  const marqueeTex = createTcatMarqueeTexture('30 CORNELL · COMMONS');
  const marqueeFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.14, 0.42, 0.06),
    blackMat
  );
  marqueeFrame.position.set(0, 2.74, -4.385);
  group.add(marqueeFrame);

  const marqueeScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(2.02, 0.34),
    new THREE.MeshStandardMaterial({
      map: marqueeTex,
      emissive: 0xffa800,
      emissiveMap: marqueeTex,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  marqueeScreen.position.set(0, 2.74, -4.42);
  marqueeScreen.rotation.y = Math.PI; // face -Z
  group.add(marqueeScreen);

  // Rear window & Cornell 'C' emblem
  const rearWindow = new THREE.Mesh(
    new THREE.BoxGeometry(2.08, 0.82, 0.05),
    windowMat
  );
  rearWindow.position.set(0, 2.26, 4.38);
  group.add(rearWindow);

  const rearCTex = createCornellCTexture({
    bgColor: '#B31B1B',
    fgColor: '#FFFFFF',
    ringColor: '#FFFFFF',
    size: 128,
  });
  const rearCrest = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 20),
    new THREE.MeshStandardMaterial({ map: rearCTex, roughness: 0.35 })
  );
  rearCrest.position.set(0, 1.38, 4.40);
  group.add(rearCrest);

  // Heavy-duty matte-black front & rear bumpers + folded front bike rack
  const frontBumper = new THREE.Mesh(
    new THREE.BoxGeometry(2.58, 0.28, 0.22),
    blackMat
  );
  frontBumper.position.set(0, 0.56, -4.44);
  group.add(frontBumper);

  const bikeRackBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.06, 0.08),
    chromeMat
  );
  bikeRackBar.position.set(0, 0.72, -4.54);
  group.add(bikeRackBar);

  const rearBumper = new THREE.Mesh(
    new THREE.BoxGeometry(2.58, 0.28, 0.22),
    blackMat
  );
  rearBumper.position.set(0, 0.56, 4.44);
  group.add(rearBumper);

  // --- GLOWING HEADLIGHTS, TAILLIGHTS & AMBER MARKERS ---
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: 0xffebb8,
    emissiveIntensity: 1.9,
    roughness: 0.07,
    metalness: 0.16,
    envMapIntensity: 1.75,
  });
  hlMat.userData._baseEmissive = hlMat.emissiveIntensity;
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xd91818,
    emissive: 0xff1a16,
    emissiveIntensity: 1.65,
    roughness: 0.08,
    metalness: 0.15,
    envMapIntensity: 1.65,
  });
  tlMat.userData._baseEmissive = tlMat.emissiveIntensity;
  const brakeCoreMat = new THREE.MeshStandardMaterial({
    color: 0xff261a,
    emissive: 0xff1a12,
    emissiveIntensity: 1.85,
    roughness: 0.06,
    metalness: 0.16,
    envMapIntensity: 1.80,
  });
  brakeCoreMat.userData._baseEmissive = brakeCoreMat.emissiveIntensity;
  const amberMarkerMat = new THREE.MeshStandardMaterial({
    color: 0xffaa18,
    emissive: 0xff9810,
    emissiveIntensity: 1.28,
    roughness: 0.18,
    metalness: 0.06,
  });
  amberMarkerMat.userData._baseEmissive = amberMarkerMat.emissiveIntensity;

  const headlights = [];
  const taillights = [];
  const markers = [];
  const reverseLights = [];
  const reverseMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fa,
    emissive: 0xffffff,
    emissiveIntensity: 0.06,
    roughness: 0.12,
  });
  reverseMat.userData._baseEmissive = reverseMat.emissiveIntensity;

  for (const s of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.05), hlMat);
    hl.position.set(s * 0.92, 0.90, -4.395);
    group.add(hl);
    headlights.push(hl);

    const turnSig = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.12, 0.05),
      amberMarkerMat
    );
    turnSig.position.set(s * 1.16, 0.90, -4.395);
    group.add(turnSig);
    markers.push(turnSig);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.05), tlMat);
    tl.position.set(s * 1.02, 1.06, 4.395);
    group.add(tl);
    taillights.push(tl);

    // Recessed inner brake-optic core inside each rear taillight lens
    const tlCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.28, 0.016),
      brakeCoreMat
    );
    tlCore.position.set(s * 1.02, 1.06, 4.416);
    tlCore.userData.noShadow = true;
    group.add(tlCore);
    taillights.push(tlCore);

    const rev = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.05), reverseMat);
    rev.position.set(s * 0.79, 0.93, 4.395);
    rev.userData.noShadow = true;
    group.add(rev);
    reverseLights.push(rev);
  }

  // Upper rear high-mount brake-bar accents above rear window (0 dynamic lights)
  const upperBrakeMat = new THREE.MeshStandardMaterial({
    color: 0xb81414,
    emissive: 0xff1c16,
    emissiveIntensity: 0.5,
    roughness: 0.08,
    metalness: 0.15,
    envMapIntensity: 1.60,
  });
  upperBrakeMat.userData._baseEmissive = upperBrakeMat.emissiveIntensity;
  const chmslHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.072, 0.04),
    blackMat
  );
  chmslHousing.position.set(0, 2.86, 4.385);
  chmslHousing.userData.noShadow = true;
  group.add(chmslHousing);

  const chmslBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.60, 0.044, 0.03),
    upperBrakeMat
  );
  chmslBar.position.set(0, 2.86, 4.402);
  chmslBar.userData.noShadow = true;
  group.add(chmslBar);
  taillights.push(chmslBar);

  const chmslCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.022, 0.014),
    brakeCoreMat
  );
  chmslCore.position.set(0, 2.86, 4.414);
  chmslCore.userData.noShadow = true;
  group.add(chmslCore);
  taillights.push(chmslCore);

  for (const s of [-1, 1]) {
    const cornerHousing = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.14, 0.04),
      blackMat
    );
    cornerHousing.position.set(s * 1.02, 2.84, 4.385);
    cornerHousing.userData.noShadow = true;
    group.add(cornerHousing);

    const cornerBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.095, 0.03),
      upperBrakeMat
    );
    cornerBar.position.set(s * 1.02, 2.84, 4.402);
    cornerBar.userData.noShadow = true;
    group.add(cornerBar);
    taillights.push(cornerBar);
  }

  // Amber roof clearance markers
  for (let i = -2; i <= 2; i++) {
    const marker = new THREE.Mesh(
      new THREE.BoxGeometry(0.10, 0.055, 0.05),
      amberMarkerMat
    );
    marker.position.set(i * 0.48, 3.04, -4.32);
    marker.userData.noShadow = true;
    group.add(marker);
    markers.push(marker);
  }

  // Amber roof-edge & side clearance marker capsules along bus flanks (0 dynamic lights)
  const roofSideCapGeo = new THREE.CapsuleGeometry(0.022, 0.085, 4, 8);
  const lowerSideCapGeo = new THREE.CapsuleGeometry(0.020, 0.095, 4, 8);
  for (const s of [-1, 1]) {
    for (const mz of [-3.4, 0.0, 3.4]) {
      const roofSideMarker = new THREE.Mesh(roofSideCapGeo, amberMarkerMat);
      roofSideMarker.rotation.x = Math.PI / 2;
      roofSideMarker.position.set(s * 1.288, 2.98, mz);
      roofSideMarker.userData.noShadow = true;
      group.add(roofSideMarker);
      markers.push(roofSideMarker);
    }
    const rearRoofMarker = new THREE.Mesh(roofSideCapGeo, amberMarkerMat);
    rearRoofMarker.rotation.z = Math.PI / 2;
    rearRoofMarker.position.set(s * 1.12, 3.04, 4.35);
    rearRoofMarker.userData.noShadow = true;
    group.add(rearRoofMarker);
    markers.push(rearRoofMarker);

    for (const mz of [-3.2, 0.0, 3.2]) {
      const sideMarker = new THREE.Mesh(lowerSideCapGeo, amberMarkerMat);
      sideMarker.rotation.x = Math.PI / 2;
      sideMarker.position.set(s * 1.284, 0.62, mz);
      sideMarker.userData.noShadow = true;
      group.add(sideMarker);
      markers.push(sideMarker);
    }
  }

  // Brushed-metal rocker sill rub-rails, front lower valance splitter & dark-anodized wheel-arch eyebrows
  const busValance = new THREE.Mesh(
    new THREE.BoxGeometry(2.44, 0.06, 0.16),
    anodizedBusTrimMat
  );
  busValance.position.set(0, 0.46, -4.36);
  busValance.userData.noShadow = true;
  group.add(busValance);

  const busValanceLip = new THREE.Mesh(
    new THREE.BoxGeometry(2.36, 0.022, 0.03),
    brushedBusTrimMat
  );
  busValanceLip.position.set(0, 0.465, -4.445);
  busValanceLip.userData.noShadow = true;
  group.add(busValanceLip);

  const busArchGeo = new THREE.TorusGeometry(wheelRadius + 0.065, 0.024, 8, 20, Math.PI);
  for (const s of [-1, 1]) {
    const sillRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.034, 0.052, 3.85),
      brushedBusTrimMat
    );
    sillRail.position.set(s * 1.262, 0.50, -0.10);
    sillRail.userData.noShadow = true;
    group.add(sillRail);

    for (const wz of [-2.75, 2.55]) {
      const busArch = new THREE.Mesh(busArchGeo, anodizedBusTrimMat);
      busArch.rotation.y = Math.PI / 2;
      busArch.position.set(s * 1.255, wheelRadius + 0.025, wz);
      busArch.userData.noShadow = true;
      group.add(busArch);
    }
  }

  // Heavy-duty air-ride bellows stacks above all 4 bus wheel axles (shared materials, 0 PointLights)
  const busSuspUnits = [];
  const bellowsRingGeo = new THREE.TorusGeometry(0.105, 0.036, 8, 14);
  const bellowsCapGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.024, 12);
  for (const s of [-1, 1]) {
    for (const wz of [-2.75, 2.55]) {
      const airBag = new THREE.Group();
      airBag.position.set(s * 0.94, wheelRadius + 0.34, wz);
      for (const by of [-0.042, 0.042]) {
        const ring = new THREE.Mesh(bellowsRingGeo, blackMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = by;
        ring.userData.noShadow = true;
        airBag.add(ring);
      }
      for (const cy of [-0.088, 0.088]) {
        const cap = new THREE.Mesh(bellowsCapGeo, brushedBusTrimMat);
        cap.position.y = cy;
        cap.userData.noShadow = true;
        airBag.add(cap);
      }
      group.add(airBag);
      busSuspUnits.push({ mesh: airBag, zSign: wz < 0 ? -1 : 1, xSign: s, gain: 1.9 });
    }
  }

  const tcatStaticGround = [];
  for (const [wx, , wz] of wheelCoords) {
    addContactShadowPlane(group, tcatStaticGround, wx, wz, 0.58, 0.98, 0.016);
  }
  addContactShadowPlane(group, tcatStaticGround, 0, -0.05, 2.85, 8.95, 0.014);

  const bodyGroup = wrapChassisBody(group, wheels, tcatStaticGround);
  enableShadows(group);

  return {
    group,
    bodyGroup,
    steeringWheel,
    wheels,
    suspUnits: busSuspUnits,
    headlights,
    taillights,
    markers,
    reverseLights,
    wheelbase: { halfTrack: 1.20, frontZ: 2.75, rearZ: 2.55 },
  };
}

/**
 * 5. Dragon Day Rocket Cycle
 * Sleek jet-black & Carnelian Red sci-fi rocket bike with sculpted
 * emerald-and-red Dragon Day crest fairing, glowing red neon wheel rims,
 * and twin rear rocket afterburner cones.
 * Facing -Z, resting cleanly at y = 0.
 */
export function createDragonRocketModel() {
  const group = new THREE.Group();
  group.name = 'DragonRocket';

  const jetBlackMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.jetBlack,
    roughness: 0.19,
    metalness: 0.58,
    clearcoat: 1.0,
    clearcoatRoughness: 0.065,
    envMapIntensity: 1.38,
  });
  const carnelianMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.carnelian,
    roughness: 0.19,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.38,
  });
  const brushedTitaniumMat = new THREE.MeshStandardMaterial({
    color: 0xc8d1dc,
    roughness: 0.22,
    metalness: 0.92,
    envMapIntensity: 1.32,
  });
  const darkAnodizedMat = new THREE.MeshStandardMaterial({
    color: 0x1b2028,
    roughness: 0.30,
    metalness: 0.82,
    envMapIntensity: 1.20,
  });
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: PALETTE.emerald,
    roughness: 0.26,
    metalness: 0.48,
  });
  const emeraldGlowMat = new THREE.MeshStandardMaterial({
    color: PALETTE.emeraldGlow,
    emissive: PALETTE.emeraldGlow,
    emissiveIntensity: 1.8,
    roughness: 0.07,
    metalness: 0.18,
    envMapIntensity: 1.80,
  });
  emeraldGlowMat.userData._baseEmissive = emeraldGlowMat.emissiveIntensity;
  const redNeonMat = new THREE.MeshStandardMaterial({
    color: 0xff2b2b,
    emissive: 0xff1e1e,
    emissiveIntensity: 1.9,
    roughness: 0.15,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0xd91818,
    emissive: 0xff1a16,
    emissiveIntensity: 1.65,
    roughness: 0.07,
    metalness: 0.16,
    envMapIntensity: 1.70,
  });
  brakeMat.userData._baseEmissive = brakeMat.emissiveIntensity;
  const brakeCoreMat = new THREE.MeshStandardMaterial({
    color: 0xff261a,
    emissive: 0xff1a12,
    emissiveIntensity: 1.85,
    roughness: 0.06,
    metalness: 0.17,
    envMapIntensity: 1.85,
  });
  brakeCoreMat.userData._baseEmissive = brakeCoreMat.emissiveIntensity;
  const headlights = [];
  const taillights = [];
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: PALETTE.gunmetal,
    roughness: 0.3,
    metalness: 0.85,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x3b0707,
    emissive: 0x550808,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.78,
    roughness: 0.1,
    metalness: 0.6,
  });

  // --- GLOWING NEON-RIMMED WHEELS (radius 0.42m, axles at y = 0.42) ---
  const wheelRadius = 0.42;
  const wF = createWheel({
    radius: wheelRadius,
    width: 0.22,
    hubColor: PALETTE.carnelianBright,
    spokeCount: 5,
    neonRim: true,
  });
  wF.position.set(0, wheelRadius, -0.92);
  group.add(wF);

  const wR = createWheel({
    radius: wheelRadius,
    width: 0.28,
    hubColor: PALETTE.carnelianBright,
    spokeCount: 5,
    neonRim: true,
  });
  wR.position.set(0, wheelRadius, 0.86);
  group.add(wR);

  // --- SLEEK SCI-FI FUSELAGE ---
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.34, 1.72),
    jetBlackMat
  );
  chassis.position.set(0, 0.56, -0.02);
  group.add(chassis);

  // Upper Carnelian Red spine cowling
  const upperSpine = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.22, 1.32),
    carnelianMat
  );
  upperSpine.position.set(0, 0.80, -0.18);
  group.add(upperSpine);

  // Angular side intake cowls + glowing red energy strips
  for (const s of [-1, 1]) {
    const cowl = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.26, 1.38),
      jetBlackMat
    );
    cowl.position.set(s * 0.28, 0.62, -0.12);
    cowl.rotation.z = s * 0.18;
    group.add(cowl);

    const neonStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.04, 1.24),
      redNeonMat
    );
    neonStrip.position.set(s * 0.355, 0.64, -0.10);
    group.add(neonStrip);

    // Front swing-fork arms
    const forkArm = createTube(
      new THREE.Vector3(s * 0.16, 0.86, -0.58),
      new THREE.Vector3(s * 0.14, wheelRadius, -0.92),
      0.032,
      gunmetalMat
    );
    group.add(forkArm);

    // Rear swing-arm
    const rearArm = createTube(
      new THREE.Vector3(s * 0.18, 0.52, 0.35),
      new THREE.Vector3(s * 0.18, wheelRadius, 0.86),
      0.032,
      gunmetalMat
    );
    group.add(rearArm);
  }

  // --- SCULPTED EMERALD-AND-RED DRAGON DAY CREST FAIRING ---
  const fairingGroup = new THREE.Group();
  fairingGroup.position.set(0, 0.82, -0.98);
  group.add(fairingGroup);

  // Swept nose cone (emerald core + Carnelian Red outer blades)
  const noseCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.72, 6),
    emeraldMat
  );
  noseCone.rotation.x = -Math.PI / 2 - 0.14;
  noseCone.scale.set(1.05, 1.0, 0.72);
  noseCone.position.set(0, 0.02, -0.14);
  fairingGroup.add(noseCone);

  // Swept Carnelian Red aero wings flanking the nose
  for (const s of [-1, 1]) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.24, 0.68),
      carnelianMat
    );
    blade.position.set(s * 0.22, 0.0, 0.04);
    blade.rotation.y = s * 0.22;
    blade.rotation.z = -s * 0.26;
    fairingGroup.add(blade);

    // Glowing emerald dragon-eye headlights
    const dragonEye = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.045, 0.05),
      emeraldGlowMat
    );
    dragonEye.position.set(s * 0.13, 0.06, -0.34);
    dragonEye.rotation.z = s * 0.28;
    dragonEye.rotation.y = -s * 0.25;
    dragonEye.userData.noShadow = true;
    fairingGroup.add(dragonEye);
    headlights.push(dragonEye);
  }

  // Dorsal emerald dragon-crest fins along the fairing spine
  for (let i = 0; i < 3; i++) {
    const fin = new THREE.Mesh(
      new THREE.ConeGeometry(0.048, 0.18 - i * 0.02, 4),
      i === 1 ? carnelianMat : emeraldGlowMat
    );
    fin.position.set(0, 0.18 + i * 0.04, -0.16 + i * 0.15);
    fin.rotation.x = 0.45;
    fairingGroup.add(fin);
  }

  // Dragon Day crest emblems on both side fairings
  const dragonTex = createDragonCrestTexture();
  const dragonCrestMat = new THREE.MeshStandardMaterial({
    map: dragonTex,
    transparent: true,
    alphaTest: 0.15,
    roughness: 0.3,
    metalness: 0.2,
  });
  for (const s of [-1, 1]) {
    const emblem = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.30), dragonCrestMat);
    emblem.position.set(s * 0.365, 0.68, -0.46);
    emblem.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(emblem);
  }

  // Holographic windscreen visor, clip-on handlebars, HUD dash console & saddle
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.22, 0.42),
    visorMat
  );
  visor.position.set(0, 1.02, -0.62);
  visor.rotation.x = -0.58;
  group.add(visor);

  // Angled handlebar HUD dash console with subtle emerald telemetry bar
  const hudDash = new THREE.Group();
  hudDash.position.set(0, 0.96, -0.45);
  hudDash.rotation.x = -0.55;
  group.add(hudDash);

  const hudHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.095, 0.036),
    gunmetalMat
  );
  hudDash.add(hudHousing);

  const hudScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 0.065),
    new THREE.MeshStandardMaterial({
      color: 0x091612,
      roughness: 0.2,
      metalness: 0.4,
    })
  );
  hudScreen.position.z = 0.019;
  hudScreen.userData.noShadow = true;
  hudDash.add(hudScreen);

  const hudTelemetryBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.145, 0.016, 0.005),
    new THREE.MeshStandardMaterial({
      color: 0x16b860,
      emissive: 0x16b860,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    })
  );
  hudTelemetryBar.position.set(0, 0.008, 0.021);
  hudTelemetryBar.userData.noShadow = true;
  hudDash.add(hudTelemetryBar);

  for (const s of [-1, 1]) {
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8),
      gunmetalMat
    );
    handle.rotation.z = Math.PI / 2 - s * 0.18;
    handle.position.set(s * 0.26, 0.96, -0.42);
    group.add(handle);

    // Side footpegs
    const peg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8),
      gunmetalMat
    );
    peg.rotation.z = Math.PI / 2;
    peg.position.set(s * 0.30, 0.43, 0.18);
    group.add(peg);

    const pegGrip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.08, 8),
      jetBlackMat
    );
    pegGrip.rotation.z = Math.PI / 2;
    pegGrip.position.set(s * 0.34, 0.43, 0.18);
    group.add(pegGrip);
  }

  // Braided chrome coolant tubes linking upper spine to rear thruster pods + rear aero diffuser strakes
  const chromeCoolantMat = new THREE.MeshStandardMaterial({
    color: PALETTE.chrome,
    roughness: 0.22,
    metalness: 0.9,
  });
  for (const s of [-1, 1]) {
    group.add(
      createTube(
        new THREE.Vector3(s * 0.16, 0.80, 0.34),
        new THREE.Vector3(s * 0.22, 0.67, 0.72),
        0.016,
        chromeCoolantMat,
        8
      )
    );

    const diffuserStrake = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.16, 0.52),
      gunmetalMat
    );
    diffuserStrake.position.set(s * 0.21, 0.28, 0.98);
    diffuserStrake.rotation.x = 0.16;
    group.add(diffuserStrake);
  }

  const saddle = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.10, 0.56),
    jetBlackMat
  );
  saddle.position.set(0, 0.88, 0.24);
  group.add(saddle);

  const tailCowling = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.18, 0.54),
    carnelianMat
  );
  tailCowling.position.set(0, 0.82, 0.82);
  tailCowling.rotation.x = 0.14;
  group.add(tailCowling);

  // Dedicated rear brake-light optic bar & recessed inner core (decoupled from wheel redNeonMat)
  const tailBrakeBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.30, 0.064, 0.036),
    darkAnodizedMat
  );
  tailBrakeBezel.position.set(0, 0.855, 1.088);
  tailBrakeBezel.rotation.x = 0.14;
  tailBrakeBezel.userData.noShadow = true;
  group.add(tailBrakeBezel);

  const rearBrakeOptic = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.044, 0.026),
    brakeMat
  );
  rearBrakeOptic.position.set(0, 0.855, 1.102);
  rearBrakeOptic.rotation.x = 0.14;
  rearBrakeOptic.userData.noShadow = true;
  group.add(rearBrakeOptic);
  taillights.push(rearBrakeOptic);

  const rearBrakeCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.020, 0.014),
    brakeCoreMat
  );
  rearBrakeCore.position.set(0, 0.855, 1.112);
  rearBrakeCore.rotation.x = 0.14;
  rearBrakeCore.userData.noShadow = true;
  group.add(rearBrakeCore);
  taillights.push(rearBrakeCore);

  // Dark matte-charcoal inner rear fender shroud liner over rear wheel
  const rearShroudMat = new THREE.MeshStandardMaterial({
    color: 0x141518,
    roughness: 0.92,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const rearFenderLiner = new THREE.Mesh(
    new THREE.CylinderGeometry(wheelRadius + 0.052, wheelRadius + 0.052, 0.32, 14, 1, true, 0, Math.PI * 0.82),
    rearShroudMat
  );
  rearFenderLiner.rotation.z = Math.PI / 2;
  rearFenderLiner.rotation.x = 0.12;
  rearFenderLiner.position.set(0, wheelRadius + 0.02, 0.86);
  rearFenderLiner.userData.noShadow = true;
  group.add(rearFenderLiner);

  // --- TWIN REAR ROCKET AFTERBURNERS ---
  const gunmetalDoubleMat = new THREE.MeshStandardMaterial({
    color: PALETTE.gunmetal,
    roughness: 0.32,
    metalness: 0.85,
    side: THREE.DoubleSide,
  });
  const flames = [];
  for (const s of [-1, 1]) {
    const tx = s * 0.22;

    const thrusterBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.10, 0.115, 0.52, 16),
      gunmetalMat
    );
    thrusterBody.rotation.x = Math.PI / 2;
    thrusterBody.position.set(tx, 0.62, 0.94);
    group.add(thrusterBody);

    // Gunmetal exhaust heat-shield collar ring + stepped shroud sleeve
    const heatShieldRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.118, 0.015, 8, 18),
      gunmetalMat
    );
    heatShieldRing.position.set(tx, 0.62, 1.15);
    heatShieldRing.userData.noShadow = true;
    group.add(heatShieldRing);

    const heatShieldCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.124, 0.124, 0.075, 16, 1, true),
      gunmetalDoubleMat
    );
    heatShieldCollar.rotation.x = Math.PI / 2;
    heatShieldCollar.position.set(tx, 0.62, 1.21);
    heatShieldCollar.userData.noShadow = true;
    group.add(heatShieldCollar);

    const thrusterBell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.095, 0.18, 16),
      jetBlackMat
    );
    thrusterBell.rotation.x = Math.PI / 2;
    thrusterBell.position.set(tx, 0.62, 1.24);
    group.add(thrusterBell);

    const innerGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.016, 8, 16),
      redNeonMat
    );
    innerGlowRing.position.set(tx, 0.62, 1.33);
    group.add(innerGlowRing);

    // Afterburner plasma flame cone pointing rearward (+Z).
    // Rotated -PI/2 around X so local -Y maps to +Z (scale.y stretches rearward).
    const flame = createFlameCone({
      radius: 0.095,
      height: 0.82,
      outerColor: 0xff2200,
      midColor: 0xff8800,
      coreColor: 0xffffff,
    });
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(tx, 0.62, 1.33);
    group.add(flame);
    flames.push(flame);
  }

  const [flameL, flameR] = flames;

  // Brushed-titanium & dark-anodized chin splitter, lower belly rocker rails & wheel-arch hugger lips
  const chinSplitter = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.026, 0.26),
    darkAnodizedMat
  );
  chinSplitter.position.set(0, 0.38, -0.96);
  chinSplitter.userData.noShadow = true;
  group.add(chinSplitter);

  const chinLip = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.014, 0.028),
    brushedTitaniumMat
  );
  chinLip.position.set(0, 0.385, -1.085);
  chinLip.userData.noShadow = true;
  group.add(chinLip);

  for (const s of [-1, 1]) {
    const bellyRail = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.036, 1.28),
      brushedTitaniumMat
    );
    bellyRail.position.set(s * 0.242, 0.41, -0.02);
    bellyRail.userData.noShadow = true;
    group.add(bellyRail);
  }

  const dragonArchGeo = new THREE.TorusGeometry(wheelRadius + 0.048, 0.016, 8, 20, Math.PI * 0.62);
  const dragonShroudMat = new THREE.MeshStandardMaterial({
    color: 0x121418,
    roughness: 0.86,
    metalness: 0.14,
  });
  const dragonShroudCrownGeo = new THREE.TorusGeometry(wheelRadius + 0.052, 0.026, 10, 22, Math.PI * 0.68);
  const dragonShroudCheekGeo = new THREE.TorusGeometry(wheelRadius + 0.044, 0.014, 8, 18, Math.PI * 0.74);
  const dragonHuggerSpecs = [
    [-0.92, 4.4, 0.118],
    [0.86, 5.6, 0.148],
  ];
  for (const [wz, crownScaleZ, cheekX] of dragonHuggerSpecs) {
    const hugger = new THREE.Mesh(dragonArchGeo, darkAnodizedMat);
    hugger.rotation.y = Math.PI / 2;
    hugger.rotation.z = Math.PI * 0.19;
    hugger.position.set(0, wheelRadius + 0.01, wz);
    hugger.userData.noShadow = true;
    group.add(hugger);

    const shroudCrown = new THREE.Mesh(dragonShroudCrownGeo, dragonShroudMat);
    shroudCrown.rotation.y = Math.PI / 2;
    shroudCrown.rotation.z = Math.PI * 0.16;
    shroudCrown.scale.set(1, 1, crownScaleZ);
    shroudCrown.position.set(0, wheelRadius + 0.014, wz);
    shroudCrown.userData.noShadow = true;
    group.add(shroudCrown);

    for (const s of [-1, 1]) {
      const shroudCheek = new THREE.Mesh(dragonShroudCheekGeo, dragonShroudMat);
      shroudCheek.rotation.y = Math.PI / 2;
      shroudCheek.rotation.z = Math.PI * 0.13;
      shroudCheek.position.set(s * cheekX, wheelRadius + 0.01, wz);
      shroudCheek.userData.noShadow = true;
      group.add(shroudCheek);
    }
  }

  // Front & rear performance coilover struts (shared brushed-titanium + carnelian coil rings, 0 PointLights)
  const dragonSuspUnits = [];
  const drDamperGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.28, 8);
  const drCoilGeo = new THREE.TorusGeometry(0.036, 0.008, 6, 12);
  const drStrutSpecs = [
    [-0.145, 0.62, -0.82, 0.24, -1, -1],
    [0.145,  0.62, -0.82, 0.24, -1,  1],
    [-0.165, 0.58,  0.68, -0.30, 1, -1],
    [0.165,  0.58,  0.68, -0.30, 1,  1],
  ];
  for (const [sx, sy, sz, tiltX, zSign, xSign] of drStrutSpecs) {
    const strut = new THREE.Group();
    strut.position.set(sx, sy, sz);
    strut.rotation.x = tiltX;
    const rod = new THREE.Mesh(drDamperGeo, brushedTitaniumMat);
    rod.userData.noShadow = true;
    strut.add(rod);
    for (let ci = -1; ci <= 1; ci++) {
      const coil = new THREE.Mesh(drCoilGeo, carnelianMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.y = ci * 0.048;
      coil.userData.noShadow = true;
      strut.add(coil);
    }
    group.add(strut);
    dragonSuspUnits.push({ mesh: strut, zSign, xSign, gain: 2.3 });
  }

  const dragonStaticGround = [];
  addContactShadowPlane(group, dragonStaticGround, 0, -0.92, 0.42, 0.76, 0.016);
  addContactShadowPlane(group, dragonStaticGround, 0, 0.86, 0.48, 0.80, 0.016);
  addContactShadowPlane(group, dragonStaticGround, 0, -0.03, 0.88, 2.45, 0.014);

  const dragonWheels = [wF, wR];
  const bodyGroup = wrapChassisBody(group, dragonWheels, dragonStaticGround);
  enableShadows(group);

  return {
    group,
    bodyGroup,
    wheels: dragonWheels,
    suspUnits: dragonSuspUnits,
    headlights,
    taillights,
    wheelbase: { halfTrack: 0.42, frontZ: 0.92, rearZ: 0.86 },
    flameL,
    flameR,
  };
}
