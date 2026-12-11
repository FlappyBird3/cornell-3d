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

function makeCanvasTexture(width, height, drawFn) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawFn(ctx, width, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  if ('SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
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

  const tireMat = new THREE.MeshStandardMaterial({
    color: tireColor,
    roughness: 0.88,
    metalness: 0.08,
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
        roughness: 0.25,
        metalness: 0.85,
      });

  const hubMat = new THREE.MeshStandardMaterial({
    color: hubColor,
    roughness: 0.35,
    metalness: 0.65,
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

  // Automotive / Bus / Rocket Cycle wheel
  const tireCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 24),
    tireMat
  );
  tireCyl.rotation.z = Math.PI / 2;
  wheel.add(tireCyl);

  const rimRadius = radius * 0.64;
  const rimCore = new THREE.Mesh(
    new THREE.CylinderGeometry(rimRadius, rimRadius, width + 0.014, 20),
    neonRim
      ? new THREE.MeshStandardMaterial({
          color: PALETTE.jetBlack,
          roughness: 0.4,
          metalness: 0.7,
        })
      : rimMat
  );
  rimCore.rotation.z = Math.PI / 2;
  wheel.add(rimCore);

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

  for (const layer of layers) {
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
    flame.add(cone);
  }

  return flame;
}

/**
 * 1. Touchdown the Bear
 * Total standing height ~2.10m, feet resting at y = 0, facing -Z.
 */
export function createTouchdownBear() {
  const group = new THREE.Group();
  group.name = 'TouchdownBear';

  const redHoodieMat = new THREE.MeshStandardMaterial({
    color: PALETTE.carnelian,
    roughness: 0.78,
    metalness: 0.05,
  });
  const redRibMat = new THREE.MeshStandardMaterial({
    color: PALETTE.carnelianDark,
    roughness: 0.85,
    metalness: 0.05,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: PALETTE.white,
    roughness: 0.55,
    metalness: 0.05,
  });
  const joggerMat = new THREE.MeshStandardMaterial({
    color: PALETTE.charcoal,
    roughness: 0.88,
    metalness: 0.04,
  });
  const blackMat = new THREE.MeshStandardMaterial({
    color: PALETTE.jetBlack,
    roughness: 0.45,
    metalness: 0.15,
  });
  const furMat = new THREE.MeshStandardMaterial({
    color: PALETTE.bearBrown,
    roughness: 0.85,
    metalness: 0.02,
  });
  const tanFurMat = new THREE.MeshStandardMaterial({
    color: PALETTE.bearTan,
    roughness: 0.82,
    metalness: 0.02,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: PALETTE.chrome,
    roughness: 0.25,
    metalness: 0.85,
  });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: PALETTE.gunmetal,
    roughness: 0.35,
    metalness: 0.78,
  });

  // --- LEGS (hip pivot at y = 0.80, soles rest at y = 0.00) ---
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

    // Lower charcoal jogger calf
    const calf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.092, 0.068, 0.30, 14),
      joggerMat
    );
    calf.position.y = -0.49;
    leg.add(calf);

    // Black ribbed ankle cuff
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.068, 0.06, 12),
      blackMat
    );
    cuff.position.y = -0.64;
    leg.add(cuff);

    // Red & White Sneaker (bottom of sole at local y = -0.80 => world y = 0)
    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.165, 0.045, 0.31),
      whiteMat
    );
    sole.position.set(0, -0.7775, -0.045);
    leg.add(sole);

    const upper = new THREE.Mesh(
      new THREE.BoxGeometry(0.155, 0.095, 0.27),
      redHoodieMat
    );
    upper.position.set(0, -0.71, -0.035);
    leg.add(upper);

    const toeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.078, 12, 10),
      whiteMat
    );
    toeCap.scale.set(0.98, 0.62, 0.95);
    toeCap.position.set(0, -0.715, -0.155);
    leg.add(toeCap);

    const tongue = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.03, 0.09),
      whiteMat
    );
    tongue.position.set(0, -0.655, -0.075);
    tongue.rotation.x = 0.25;
    leg.add(tongue);

    // Side sneaker stripes
    for (const s of [-1, 1]) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.008, 0.035, 0.14),
        whiteMat
      );
      stripe.position.set(s * 0.08, -0.71, -0.03);
      leg.add(stripe);
    }

    return leg;
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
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

  // --- ARMS (shoulder pivots at y = 1.38) ---
  function buildArm(sideSign) {
    const arm = new THREE.Group();
    arm.position.set(sideSign * 0.35, 1.38, 0);

    const shoulderBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 12, 10),
      redHoodieMat
    );
    arm.add(shoulderBall);

    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.075, 0.44, 12),
      redHoodieMat
    );
    sleeve.position.y = -0.22;
    arm.add(sleeve);

    const wristCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.074, 0.068, 0.06, 12),
      redRibMat
    );
    wristCuff.position.y = -0.45;
    arm.add(wristCuff);

    // Bear paw
    const paw = new THREE.Mesh(
      new THREE.SphereGeometry(0.082, 12, 10),
      furMat
    );
    paw.scale.set(0.92, 1.05, 0.86);
    paw.position.y = -0.54;
    arm.add(paw);

    const pawPad = new THREE.Mesh(
      new THREE.SphereGeometry(0.044, 10, 8),
      tanFurMat
    );
    pawPad.scale.set(0.8, 1.0, 0.4);
    pawPad.position.set(-sideSign * 0.035, -0.54, -0.04);
    arm.add(pawPad);

    return arm;
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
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

  // Round bear ears with tan inner ears (top at 1.48 + 0.525 + 0.095 = 2.10m)
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 14, 12),
      furMat
    );
    ear.scale.set(1.0, 1.0, 0.58);
    ear.position.set(s * 0.22, 0.525, 0.01);
    head.add(ear);

    const innerEar = new THREE.Mesh(
      new THREE.SphereGeometry(0.056, 12, 10),
      tanFurMat
    );
    innerEar.scale.set(1.0, 1.0, 0.45);
    innerEar.position.set(s * 0.22, 0.525, -0.036);
    head.add(innerEar);
  }

  // Lighter tan muzzle facing -Z
  const muzzle = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 16, 12),
    tanFurMat
  );
  muzzle.scale.set(1.12, 0.85, 0.92);
  muzzle.position.set(0, 0.22, -0.225);
  head.add(muzzle);

  // Glossy black button nose
  const noseMat = new THREE.MeshStandardMaterial({
    color: PALETTE.jetBlack,
    roughness: 0.18,
    metalness: 0.25,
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
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.034, 12, 10),
      noseMat
    );
    eye.position.set(s * 0.105, 0.34, -0.232);
    head.add(eye);

    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 8, 8),
      whiteMat
    );
    glint.position.set(s * 0.095, 0.352, -0.26);
    head.add(glint);

    const brow = new THREE.Mesh(
      new THREE.BoxGeometry(0.068, 0.018, 0.02),
      furMat
    );
    brow.position.set(s * 0.105, 0.40, -0.23);
    brow.rotation.z = -s * 0.14;
    head.add(brow);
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
  const jpStatusCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12),
    jpGlowMat
  );
  jpStatusCore.rotation.x = Math.PI / 2;
  jpStatusCore.position.set(0, 0.04, 0.062);
  jetpackGroup.add(jpStatusCore);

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
  const flames = [];
  for (const s of [-1, 1]) {
    const cx = s * 0.145;

    const canister = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.088, 0.44, 16),
      silverMat
    );
    canister.position.set(cx, 0.02, 0.03);
    jetpackGroup.add(canister);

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

    // Tapered thruster nozzle
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.086, 0.14, 14),
      gunmetalMat
    );
    nozzle.position.set(cx, -0.26, 0.03);
    jetpackGroup.add(nozzle);

    const nozzleRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.082, 0.012, 8, 16),
      blackMat
    );
    nozzleRim.rotation.x = Math.PI / 2;
    nozzleRim.position.set(cx, -0.33, 0.03);
    jetpackGroup.add(nozzleRim);

    // Plasma flame cone (initially hidden, scaled dynamically when flying)
    const flame = createFlameCone({ radius: 0.072, height: 0.56 });
    flame.position.set(cx, -0.33, 0.03);
    flame.visible = false;
    jetpackGroup.add(flame);
    flames.push(flame);
  }

  const [flameL, flameR] = flames;

  enableShadows(group);

  return {
    group,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    jetpackGroup,
    flameL,
    flameR,
  };
}

/**
 * 2. Cornell Commuter Bicycle
 * Facing -Z, resting cleanly at y = 0.
 */
export function createBikeModel() {
  const group = new THREE.Group();
  group.name = 'CornellBike';

  const frameRedMat = new THREE.MeshStandardMaterial({
    color: PALETTE.carnelian,
    roughness: 0.28,
    metalness: 0.55,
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

  // Rear stays (left & right)
  for (const s of [-1, 1]) {
    const axleSide = new THREE.Vector3(s * 0.055, rearAxle.y, rearAxle.z);
    group.add(createTube(bb, axleSide, 0.013, frameRedMat));
    group.add(createTube(seatCluster, axleSide, 0.013, frameRedMat));

    // Matte black front fork blades
    const forkTop = new THREE.Vector3(s * 0.032, headBot.y, headBot.z);
    const forkEnd = new THREE.Vector3(s * 0.05, frontAxle.y, frontAxle.z);
    group.add(createTube(forkTop, forkEnd, 0.015, matteBlackMat));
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

  // Stem & commuter handlebars
  const stemTop = new THREE.Vector3(0, 1.02, -0.37);
  group.add(createTube(headTop, stemTop, 0.018, matteBlackMat));

  const bar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.56, 10),
    matteBlackMat
  );
  bar.rotation.z = Math.PI / 2;
  bar.position.copy(stemTop);
  group.add(bar);

  for (const s of [-1, 1]) {
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019, 0.019, 0.12, 10),
      frameRedMat
    );
    grip.rotation.z = Math.PI / 2;
    grip.position.set(s * 0.25, stemTop.y, stemTop.z);
    group.add(grip);
  }

  // Front glowing headlight
  const hlHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.036, 0.08, 12),
    chromeMat
  );
  hlHousing.rotation.x = Math.PI / 2;
  hlHousing.position.set(0, 0.94, -0.45);
  group.add(hlHousing);

  const hlLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.038, 0.012, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfff7dc,
      emissive: 0xffe4a0,
      emissiveIntensity: 1.8,
      roughness: 0.15,
    })
  );
  hlLens.rotation.x = Math.PI / 2;
  hlLens.position.set(0, 0.94, -0.492);
  group.add(hlLens);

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

  const reflector = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.032, 0.02),
    new THREE.MeshStandardMaterial({
      color: PALETTE.carnelianBright,
      emissive: 0xff1e1e,
      emissiveIntensity: 1.3,
      roughness: 0.2,
    })
  );
  reflector.position.set(0, 0.78, 0.74);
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

  enableShadows(group);

  return {
    group,
    wheels: [wF, wR],
  };
}

/**
 * 3. Big Red Roadster (Cornell vintage-modern convertible roadster)
 * Facing -Z, resting cleanly at y = 0.
 */
export function createCarModel() {
  const group = new THREE.Group();
  group.name = 'BigRedRoadster';

  const bodyRedMat = new THREE.MeshStandardMaterial({
    color: PALETTE.carnelian,
    roughness: 0.22,
    metalness: 0.52,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: PALETTE.white,
    roughness: 0.3,
    metalness: 0.18,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x161619,
    roughness: 0.78,
    metalness: 0.08,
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
  }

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

  // Dual chrome exhaust tips
  for (const s of [-1, 1]) {
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.24, 10),
      chromeMat
    );
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(s * 0.52, 0.30, 2.04);
    group.add(pipe);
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

  const steeringWheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.022, 10, 20),
    leatherMat
  );
  steeringWheel.rotation.x = -0.38;
  steeringWheel.position.set(-0.36, 1.03, 0.02);
  group.add(steeringWheel);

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

  // --- BRIGHT GLOWING HEADLIGHTS & TAILLIGHTS ---
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e0,
    emissive: 0xffe8a6,
    emissiveIntensity: 2.2,
    roughness: 0.1,
    metalness: 0.1,
  });
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: 0xff1111,
    emissiveIntensity: 2.0,
    roughness: 0.15,
    metalness: 0.1,
  });

  const headlights = [];
  const taillights = [];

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
    group.add(hl);
    headlights.push(hl);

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
    group.add(tl);
    taillights.push(tl);
  }

  enableShadows(group);

  return {
    group,
    wheels,
    headlights,
    taillights,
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

  const whiteBodyMat = new THREE.MeshStandardMaterial({
    color: PALETTE.white,
    roughness: 0.35,
    metalness: 0.12,
  });
  const blackMat = new THREE.MeshStandardMaterial({
    color: PALETTE.jetBlack,
    roughness: 0.65,
    metalness: 0.18,
  });
  const redStripeMat = new THREE.MeshStandardMaterial({
    color: PALETTE.carnelian,
    roughness: 0.32,
    metalness: 0.22,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: PALETTE.glass,
    roughness: 0.1,
    metalness: 0.62,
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

  // Crisp white upper hull
  const upperBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.52, 2.02, 8.76),
    whiteBodyMat
  );
  upperBody.position.set(0, 2.00, 0);
  group.add(upperBody);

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

  // Wide wrap-around front windshield
  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(2.26, 1.18, 0.06),
    windowMat
  );
  windshield.position.set(0, 1.92, -4.38);
  group.add(windshield);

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

  // --- GLOWING HEADLIGHTS & TAILLIGHTS ---
  const hlMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e2,
    emissive: 0xffe6a3,
    emissiveIntensity: 2.1,
    roughness: 0.12,
  });
  const tlMat = new THREE.MeshStandardMaterial({
    color: 0xff1e1e,
    emissive: 0xff1111,
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });
  const amberMarkerMat = new THREE.MeshStandardMaterial({
    color: PALETTE.amber,
    emissive: PALETTE.amber,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  const headlights = [];
  const taillights = [];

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

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.05), tlMat);
    tl.position.set(s * 1.02, 1.06, 4.395);
    group.add(tl);
    taillights.push(tl);
  }

  // Amber roof clearance markers
  for (let i = -2; i <= 2; i++) {
    const marker = new THREE.Mesh(
      new THREE.BoxGeometry(0.10, 0.055, 0.05),
      amberMarkerMat
    );
    marker.position.set(i * 0.48, 3.04, -4.32);
    group.add(marker);
  }

  enableShadows(group);

  return {
    group,
    wheels,
    headlights,
    taillights,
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

  const jetBlackMat = new THREE.MeshStandardMaterial({
    color: PALETTE.jetBlack,
    roughness: 0.24,
    metalness: 0.72,
  });
  const carnelianMat = new THREE.MeshStandardMaterial({
    color: PALETTE.carnelian,
    roughness: 0.22,
    metalness: 0.58,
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
    roughness: 0.15,
  });
  const redNeonMat = new THREE.MeshStandardMaterial({
    color: 0xff2b2b,
    emissive: 0xff1e1e,
    emissiveIntensity: 1.9,
    roughness: 0.15,
  });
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
    fairingGroup.add(dragonEye);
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

  // Holographic windscreen visor, clip-on handlebars & saddle
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.22, 0.42),
    visorMat
  );
  visor.position.set(0, 1.02, -0.62);
  visor.rotation.x = -0.58;
  group.add(visor);

  for (const s of [-1, 1]) {
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8),
      gunmetalMat
    );
    handle.rotation.z = Math.PI / 2 - s * 0.18;
    handle.position.set(s * 0.26, 0.96, -0.42);
    group.add(handle);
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

  // --- TWIN REAR ROCKET AFTERBURNERS ---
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

  enableShadows(group);

  return {
    group,
    wheels: [wF, wR],
    flameL,
    flameR,
  };
}
