import * as THREE from 'three';
import {
  createTouchdownBear,
  createBikeModel,
  createCarModel,
  createTcatBusModel,
  createDragonRocketModel,
} from './models.js';

export const MODE_CONFIG = {
  walk:    { label: 'TOUCHDOWN', maxSpeed: 12, sprintSpeed: 20, accel: 48, turnSpeed: 2.8, camDist: 9.5, camH: 4.5 },
  jetpack: { label: 'JETPACK BEAR', maxSpeed: 34, sprintSpeed: 58, accel: 65, turnSpeed: 2.6, camDist: 13.5, camH: 5.5 },
  bike:    { label: 'CORNELL BIKE', maxSpeed: 26, sprintSpeed: 36, accel: 35, turnSpeed: 2.4, camDist: 10.5, camH: 4.6 },
  car:     { label: 'BIG RED ROADSTER', maxSpeed: 48, sprintSpeed: 68, accel: 42, turnSpeed: 2.1, camDist: 13.5, camH: 5.4 },
  tcat:    { label: 'TCAT ROUTE 30', maxSpeed: 36, sprintSpeed: 48, accel: 26, turnSpeed: 1.65, camDist: 18.0, camH: 7.5 },
  dragon:  { label: 'DRAGON ROCKET', maxSpeed: 64, sprintSpeed: 96, accel: 75, turnSpeed: 2.6, camDist: 14.5, camH: 5.8 },
};

const SLOPE_HALF_SPAN = {
  walk: 0.65,
  jetpack: 0.65,
  bike: 1.1,
  dragon: 1.1,
  car: 1.8,
  tcat: 3.1,
};

const FOV_BOOST_MAX = {
  walk: 3,
  bike: 6,
  tcat: 6,
  car: 9,
  jetpack: 10,
  dragon: 10,
};

const BASE_FOV = 58;
const PARTICLE_MAX = 120;

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

export class PlayerController {
  constructor(scene, camera, terrain, audio) {
    this.scene = scene;
    this.camera = camera;
    this.terrain = terrain;
    this.audio = audio;

    this.mode = 'walk';
    this.pos = new THREE.Vector3(14, terrain.getHeight(14, -115), -115);
    this.vel = new THREE.Vector3();
    this.yaw = Math.PI; // Facing south toward McGraw Tower & Arts Quad
    this.speed = 0;
    this.vy = 0;
    this.grounded = true;
    this.altitude = 0;

    // Camera orbit & dynamic feel state (pre-allocated for zero-GC updates)
    this.camYaw = this.yaw;
    this.camPitch = 0.28;
    this.camZoom = 1.0;
    this.dragging = false;
    this.lastMouse = { x: 0, y: 0 };
    this._desiredCam = new THREE.Vector3();
    this._lookTarget = new THREE.Vector3();
    this._smoothLookAt = new THREE.Vector3(this.pos.x, this.pos.y + 2.2, this.pos.z);
    this._camUp = new THREE.Vector3(0, 1, 0);
    this._camDip = 0;
    this._camDipVel = 0;
    this._camRoll = 0;

    // Slope, banking, suspension & squash-and-stretch state
    this._pitch = 0;
    this._roll = 0;
    this._slope = { pitch: 0, roll: 0 };
    this._prevSpeed = 0;
    this._squashY = 1;
    this._squashVel = 0;
    this._headYaw = 0;
    this._headPitch = 0;
    this._earBounce = 0;
    this._flameThrust = 0;
    this._exhaustToggle = 0;
    this._exhaustAccum = 0;
    this._dustCooldown = 0;

    // Input state
    this.keys = {};
    this._bindInput();

    // Build all 3D models
    this.root = new THREE.Group();
    this.root.rotation.order = 'YXZ';
    this.root.position.copy(this.pos);
    scene.add(this.root);

    this.models = {
      bear: createTouchdownBear(),
      bike: createBikeModel(),
      car: createCarModel(),
      tcat: createTcatBusModel(),
      dragon: createDragonRocketModel(),
    };

    for (const m of Object.values(this.models)) {
      m.group.visible = false;
      this.root.add(m.group);
    }
    this.models.bear.group.visible = true;

    // Enhance Touchdown Bear with ear references & Cornell knit scarf
    this._bearEars = [];
    this._scarfTail = null;
    this._scarfTailTip = null;
    this._enhanceTouchdownBear();

    // Cache default taillight emissiveIntensity for car & TCAT
    this._cacheTaillightDefaults(this.models.car);
    this._cacheTaillightDefaults(this.models.tcat);

    // Optional carried pumpkin mount (for 1997 McGraw Tower Pumpkin Heist)
    this.carriedMount = new THREE.Group();
    this.carriedMount.position.set(0, 2.7, 0);
    this.root.add(this.carriedMount);

    // Single-draw-call instanced particle system (replaces 28-mesh smokePool)
    this._pDummy = new THREE.Object3D();
    this._pColor = new THREE.Color();
    this._pSpawnPos = new THREE.Vector3();
    this._initParticles();

    this.animTime = 0;
    this.setMode('walk');
  }

  _enhanceTouchdownBear() {
    const bear = this.models.bear;
    if (!bear || !bear.head || !bear.group) return;

    // Collect left & right ear meshes (outer + inner ears sit at y = 0.525 > 0.45)
    for (const child of bear.head.children) {
      if (child.position.y > 0.45) {
        this._bearEars.push({
          mesh: child,
          baseY: child.position.y,
          baseZ: child.position.z,
          baseScaleY: child.scale.y,
          side: child.position.x < 0 ? -1 : 1,
        });
      }
    }

    // Lightweight Cornell Carnelian-and-White striped knit scarf (zero shadow cost)
    const redKnitMat = new THREE.MeshStandardMaterial({
      color: 0xb31b1b,
      roughness: 0.92,
      metalness: 0.02,
    });
    const whiteKnitMat = new THREE.MeshStandardMaterial({
      color: 0xf7f7f5,
      roughness: 0.9,
      metalness: 0.02,
    });

    const scarfGroup = new THREE.Group();
    scarfGroup.name = 'TouchdownScarf';
    scarfGroup.position.set(0, 1.46, 0);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.195, 0.042, 8, 18),
      redKnitMat
    );
    collar.rotation.x = Math.PI / 2 + 0.14;
    collar.position.set(0, 0.01, -0.01);
    collar.castShadow = false;
    collar.receiveShadow = false;
    scarfGroup.add(collar);

    // Crisp white knit accent bands on the collar
    for (const angle of [-0.55, 0.55]) {
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.075, 0.06),
        whiteKnitMat
      );
      band.position.set(Math.sin(angle) * 0.19, 0.0, -Math.cos(angle) * 0.19);
      band.rotation.y = -angle;
      band.castShadow = false;
      band.receiveShadow = false;
      scarfGroup.add(band);
    }

    // Fluttering rear scarf tail hanging over the back shoulder (+Z is rear)
    const scarfTail = new THREE.Group();
    scarfTail.position.set(0.085, -0.01, 0.17);

    const segGeo = new THREE.BoxGeometry(0.088, 0.125, 0.026);
    const seg1 = new THREE.Mesh(segGeo, redKnitMat);
    seg1.position.set(0, -0.065, 0);
    seg1.castShadow = false;
    seg1.receiveShadow = false;
    scarfTail.add(seg1);

    const seg2 = new THREE.Mesh(segGeo, whiteKnitMat);
    seg2.position.set(0, -0.185, 0.004);
    seg2.castShadow = false;
    seg2.receiveShadow = false;
    scarfTail.add(seg2);

    // Articulated lower tail tip for smooth wind ripple
    const scarfTailTip = new THREE.Group();
    scarfTailTip.position.set(0, -0.245, 0.006);

    const seg3 = new THREE.Mesh(segGeo, redKnitMat);
    seg3.position.set(0, -0.065, 0);
    seg3.castShadow = false;
    seg3.receiveShadow = false;
    scarfTailTip.add(seg3);

    const fringe = new THREE.Mesh(
      new THREE.BoxGeometry(0.086, 0.045, 0.022),
      whiteKnitMat
    );
    fringe.position.set(0, -0.145, 0);
    fringe.castShadow = false;
    fringe.receiveShadow = false;
    scarfTailTip.add(fringe);

    scarfTail.add(scarfTailTip);
    scarfGroup.add(scarfTail);
    bear.group.add(scarfGroup);

    this._scarfTail = scarfTail;
    this._scarfTailTip = scarfTailTip;
  }

  _cacheTaillightDefaults(model) {
    if (!model || !model.taillights) return;
    for (const tl of model.taillights) {
      if (tl.material && tl.material.userData._baseEmissive === undefined) {
        tl.material.userData._baseEmissive = tl.material.emissiveIntensity ?? 1.0;
      }
    }
  }

  _setTaillightBrake(model, braking) {
    if (!model || !model.taillights) return;
    for (const tl of model.taillights) {
      if (!tl.material) continue;
      const base = tl.material.userData._baseEmissive ?? 1.0;
      tl.material.emissiveIntensity = braking ? Math.max(base * 2.4, 3.2) : base;
    }
  }

  _initParticles() {
    const geo = new THREE.SphereGeometry(0.28, 6, 5);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, PARTICLE_MAX);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.count = 0;

    // Seed instanceColor buffer once so setColorAt never lazily allocates during gameplay
    this._pColor.setRGB(1, 1, 1);
    for (let i = 0; i < PARTICLE_MAX; i++) {
      mesh.setColorAt(i, this._pColor);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    this.scene.add(mesh);

    this._particles = {
      mesh,
      activeCount: 0,
      px: new Float32Array(PARTICLE_MAX),
      py: new Float32Array(PARTICLE_MAX),
      pz: new Float32Array(PARTICLE_MAX),
      vx: new Float32Array(PARTICLE_MAX),
      vy: new Float32Array(PARTICLE_MAX),
      vz: new Float32Array(PARTICLE_MAX),
      age: new Float32Array(PARTICLE_MAX),
      life: new Float32Array(PARTICLE_MAX),
      baseScale: new Float32Array(PARTICLE_MAX),
      growRate: new Float32Array(PARTICLE_MAX),
      r0: new Float32Array(PARTICLE_MAX),
      g0: new Float32Array(PARTICLE_MAX),
      b0: new Float32Array(PARTICLE_MAX),
      r1: new Float32Array(PARTICLE_MAX),
      g1: new Float32Array(PARTICLE_MAX),
      b1: new Float32Array(PARTICLE_MAX),
    };
  }

  _spawnParticle(x, y, z, vx, vy, vz, life, baseScale, growRate, r0, g0, b0, r1, g1, b1) {
    const p = this._particles;
    let idx = p.activeCount;
    if (idx >= PARTICLE_MAX) {
      // Recycle slot 0 when saturated
      idx = 0;
    } else {
      p.activeCount = idx + 1;
    }
    p.px[idx] = x;
    p.py[idx] = y;
    p.pz[idx] = z;
    p.vx[idx] = vx;
    p.vy[idx] = vy;
    p.vz[idx] = vz;
    p.age[idx] = 0;
    p.life[idx] = life;
    p.baseScale[idx] = baseScale;
    p.growRate[idx] = growRate;
    p.r0[idx] = r0;
    p.g0[idx] = g0;
    p.b0[idx] = b0;
    p.r1[idx] = r1;
    p.g1[idx] = g1;
    p.b1[idx] = b1;
  }

  _spawnDualExhaust(localX, localY, localZ, backSpeed, downSpeed, boost) {
    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);
    const backX = sinY;
    const backZ = cosY;

    for (let s = -1; s <= 1; s += 2) {
      const lx = s * localX;
      const wx = this.pos.x + lx * cosY + localZ * sinY;
      const wy = this.pos.y + localY;
      const wz = this.pos.z - lx * sinY + localZ * cosY;

      const isEmber = ((this._exhaustToggle++ & 1) === 0);
      const jitterX = (Math.random() - 0.5) * 0.9;
      const jitterZ = (Math.random() - 0.5) * 0.9;

      if (isEmber) {
        // Hot glowing ember (#fff2b2 -> #ff3b30)
        this._spawnParticle(
          wx + (Math.random() - 0.5) * 0.08,
          wy + (Math.random() - 0.5) * 0.06,
          wz + (Math.random() - 0.5) * 0.08,
          backX * backSpeed * 1.15 + jitterX,
          downSpeed * (boost ? 1.3 : 1.0) - Math.random() * 1.4,
          backZ * backSpeed * 1.15 + jitterZ,
          0.26 + Math.random() * 0.14,
          boost ? 0.42 : 0.34,
          -0.55,
          1.0, 0.95, 0.70,
          1.0, 0.23, 0.19
        );
      } else {
        // Expanding billowy exhaust smoke (#f0b27a -> #d8dde6)
        this._spawnParticle(
          wx + (Math.random() - 0.5) * 0.14,
          wy + (Math.random() - 0.5) * 0.08,
          wz + (Math.random() - 0.5) * 0.14,
          backX * backSpeed * 0.75 + jitterX * 1.2,
          downSpeed * 0.75 - Math.random() * 1.2,
          backZ * backSpeed * 0.75 + jitterZ * 1.2,
          0.48 + Math.random() * 0.22,
          0.42,
          boost ? 2.15 : 1.7,
          0.94, 0.70, 0.48,
          0.85, 0.87, 0.90
        );
      }
    }
  }

  _spawnDustBurst(x, y, z, count = 7, radialSpeed = 2.4) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const spd = radialSpeed * (0.65 + Math.random() * 0.55);
      this._spawnParticle(
        x + Math.cos(ang) * 0.22,
        y + 0.12 + Math.random() * 0.1,
        z + Math.sin(ang) * 0.22,
        Math.cos(ang) * spd,
        0.9 + Math.random() * 1.1,
        Math.sin(ang) * spd,
        0.38 + Math.random() * 0.18,
        0.34,
        1.35,
        0.91, 0.89, 0.86,
        0.80, 0.84, 0.88
      );
    }
  }

  _updateParticles(dt) {
    const p = this._particles;
    const mesh = p.mesh;
    const dummy = this._pDummy;
    const color = this._pColor;

    let i = 0;
    while (i < p.activeCount) {
      const nextAge = p.age[i] + dt;
      const life = p.life[i];
      if (nextAge >= life) {
        const last = p.activeCount - 1;
        if (i !== last) {
          p.px[i] = p.px[last];
          p.py[i] = p.py[last];
          p.pz[i] = p.pz[last];
          p.vx[i] = p.vx[last];
          p.vy[i] = p.vy[last];
          p.vz[i] = p.vz[last];
          p.age[i] = p.age[last];
          p.life[i] = p.life[last];
          p.baseScale[i] = p.baseScale[last];
          p.growRate[i] = p.growRate[last];
          p.r0[i] = p.r0[last];
          p.g0[i] = p.g0[last];
          p.b0[i] = p.b0[last];
          p.r1[i] = p.r1[last];
          p.g1[i] = p.g1[last];
          p.b1[i] = p.b1[last];
        }
        p.activeCount = last;
        continue;
      }

      p.age[i] = nextAge;
      const drag = Math.max(0, 1 - dt * 1.4);
      p.vx[i] *= drag;
      p.vz[i] *= drag;
      p.px[i] += p.vx[i] * dt;
      p.py[i] += p.vy[i] * dt;
      p.pz[i] += p.vz[i] * dt;

      const u = nextAge / life;
      // Smooth fade-out taper in final 30% of lifetime
      const fade = u > 0.7 ? Math.max(0, (1 - u) / 0.3) : 1;
      const s = Math.max(0.02, (p.baseScale[i] + p.growRate[i] * nextAge) * fade);

      dummy.position.set(p.px[i], p.py[i], p.pz[i]);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      color.setRGB(
        p.r0[i] + (p.r1[i] - p.r0[i]) * u,
        p.g0[i] + (p.g1[i] - p.g0[i]) * u,
        p.b0[i] + (p.b1[i] - p.b0[i]) * u
      );
      mesh.setColorAt(i, color);
      i++;
    }

    mesh.count = p.activeCount;
    if (p.activeCount > 0) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  _sampleTerrainSlope(x, z, yaw, halfSpan) {
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    const hF = this.terrain.getHeight(x + fwdX * halfSpan, z + fwdZ * halfSpan);
    const hB = this.terrain.getHeight(x - fwdX * halfSpan, z - fwdZ * halfSpan);
    const hR = this.terrain.getHeight(x + rightX * halfSpan, z + rightZ * halfSpan);
    const hL = this.terrain.getHeight(x - rightX * halfSpan, z - rightZ * halfSpan);

    const span2 = halfSpan * 2;
    this._slope.pitch = clamp(Math.atan2(hF - hB, span2), -0.38, 0.38);
    this._slope.roll = clamp(Math.atan2(hR - hL, span2), -0.28, 0.28);
  }

  _bindInput() {
    window.addEventListener('keydown', (e) => {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      this.keys[e.code] = true;
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    const canvas = document.getElementById('c');
    canvas.addEventListener('mousedown', (e) => {
      this.dragging = true;
      this.lastMouse.x = e.clientX;
      this.lastMouse.y = e.clientY;
    });
    window.addEventListener('mouseup', () => { this.dragging = false; });
    window.addEventListener('mousemove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastMouse.x;
      const dy = e.clientY - this.lastMouse.y;
      this.lastMouse.x = e.clientX;
      this.lastMouse.y = e.clientY;
      this.camYaw -= dx * 0.006;
      this.camPitch = Math.max(-0.1, Math.min(1.15, this.camPitch + dy * 0.005));
    });
    canvas.addEventListener('wheel', (e) => {
      this.camZoom = Math.max(0.55, Math.min(2.2, this.camZoom + e.deltaY * 0.0008));
    }, { passive: true });
  }

  setMode(mode) {
    if (!MODE_CONFIG[mode]) return;
    this.mode = mode;
    for (const m of Object.values(this.models)) m.group.visible = false;

    // Reset brake lights on mode switch
    this._setTaillightBrake(this.models.car, false);
    this._setTaillightBrake(this.models.tcat, false);

    if (mode === 'walk' || mode === 'jetpack') {
      this.models.bear.group.visible = true;
      if (this.models.bear.jetpackGroup) {
        this.models.bear.jetpackGroup.visible = true;
      }
      if (mode === 'jetpack' && this.grounded) {
        this.vy = 14;
        this.grounded = false;
        this._squashY = 1.16;
        this._squashVel = 1.2;
        this._earBounce = 1.0;
        this._spawnDustBurst(this.pos.x, this.pos.y, this.pos.z, 8, 3.0);
        this.audio.playJump?.(true);
      }
    } else if (this.models[mode]) {
      this.models[mode].group.visible = true;
    }

    if (mode !== 'jetpack') {
      this.audio.setJetpackThrust(0, false);
    }
  }

  teleport(x, z, yaw = 0) {
    const y = this.terrain.getHeight(x, z);
    this.pos.set(x, y + (this.mode === 'jetpack' ? 6 : 0.05), z);
    this.vel.set(0, 0, 0);
    this.speed = 0;
    this._prevSpeed = 0;
    this.vy = 0;
    this.yaw = yaw;
    this.camYaw = yaw;
    this._pitch = 0;
    this._roll = 0;
    this._camDip = 0;
    this._camDipVel = 0;
    this._camRoll = 0;
    this._smoothLookAt.set(this.pos.x, this.pos.y + 2.2, this.pos.z);
  }

  _updateBearAnimation(dt, t, forward, turn, boost) {
    const b = this.models.bear;
    const damp8 = 1 - Math.exp(-8 * dt);
    const damp10 = 1 - Math.exp(-10 * dt);
    const absSpd = Math.abs(this.speed);
    const walkNorm = clamp(absSpd / 12, 0, 1.5);
    const isFlying = this.mode === 'jetpack' && !this.grounded;
    const isWalking = this.grounded && absSpd > 0.35;

    // 1. Damped squash-and-stretch spring on bear.group.scale
    const springF = (1 - this._squashY) * 120 - this._squashVel * 14;
    this._squashVel += springF * dt;
    this._squashY = clamp(this._squashY + this._squashVel * dt, 0.72, 1.24);
    const invXZ = 1 / Math.sqrt(this._squashY);
    b.group.scale.set(invXZ, this._squashY, invXZ);

    // 2. Vertical bob (idle breathing vs stride bounce vs hover) & torso roll
    let targetBobY = 0;
    let targetBearRoll = 0;
    if (isFlying) {
      targetBobY = Math.sin(t * 5.2) * 0.04;
      targetBearRoll = 0;
    } else if (isWalking) {
      const bounceAmp = (boost ? 0.11 : 0.07) * Math.min(1, walkNorm);
      targetBobY = Math.abs(Math.sin(this.animTime)) * bounceAmp;
      targetBearRoll = Math.sin(this.animTime) * 0.045 * Math.min(1, walkNorm) + turn * 0.11 * Math.min(1, walkNorm);
    } else if (this.grounded) {
      // Idle breathing bob
      targetBobY = Math.sin(t * 2.4) * 0.025;
      targetBearRoll = Math.sin(t * 1.2) * 0.015;
    }
    b.group.position.y += (targetBobY - b.group.position.y) * damp10;
    b.group.rotation.z += (targetBearRoll - b.group.rotation.z) * damp8;

    // 3. Limbs: jetpack superhero stabilizing pose vs lively stride vs airborne jump
    if (isFlying) {
      const hoverFlutter = Math.sin(t * 8.5) * 0.06;
      const armSweep = 0.45 + Math.abs(forward) * (boost ? 0.22 : 0.12);
      if (b.leftArm) {
        b.leftArm.rotation.x += (armSweep + hoverFlutter - b.leftArm.rotation.x) * damp8;
        b.leftArm.rotation.z += (-0.32 - Math.abs(forward) * 0.08 - b.leftArm.rotation.z) * damp8;
      }
      if (b.rightArm) {
        b.rightArm.rotation.x += (armSweep - hoverFlutter - b.rightArm.rotation.x) * damp8;
        b.rightArm.rotation.z += (0.32 + Math.abs(forward) * 0.08 - b.rightArm.rotation.z) * damp8;
      }
      if (b.leftLeg) {
        b.leftLeg.rotation.x += (0.28 + Math.sin(t * 6.5) * 0.08 - b.leftLeg.rotation.x) * damp8;
      }
      if (b.rightLeg) {
        b.rightLeg.rotation.x += (0.24 - Math.sin(t * 6.5) * 0.08 - b.rightLeg.rotation.x) * damp8;
      }
    } else if (!this.grounded) {
      // Walk jump pose
      if (b.leftArm) {
        b.leftArm.rotation.x += (-0.45 - b.leftArm.rotation.x) * damp8;
        b.leftArm.rotation.z += (-0.22 - b.leftArm.rotation.z) * damp8;
      }
      if (b.rightArm) {
        b.rightArm.rotation.x += (-0.45 - b.rightArm.rotation.x) * damp8;
        b.rightArm.rotation.z += (0.22 - b.rightArm.rotation.z) * damp8;
      }
      if (b.leftLeg) b.leftLeg.rotation.x += (0.35 - b.leftLeg.rotation.x) * damp8;
      if (b.rightLeg) b.rightLeg.rotation.x += (-0.28 - b.rightLeg.rotation.x) * damp8;
    } else {
      // Grounded walk / sprint / idle
      const swing = Math.min(1, absSpd / 8) * (boost ? 0.92 : 0.72);
      const s = Math.sin(this.animTime);
      const idleArm = isWalking ? 0 : Math.sin(t * 2.4) * 0.03;
      const flare = isWalking ? 0.08 + (boost ? 0.06 : 0) : 0.04;
      if (b.leftArm) {
        b.leftArm.rotation.x = s * swing + idleArm;
        b.leftArm.rotation.z += (-flare - b.leftArm.rotation.z) * damp8;
      }
      if (b.rightArm) {
        b.rightArm.rotation.x = -s * swing + idleArm;
        b.rightArm.rotation.z += (flare - b.rightArm.rotation.z) * damp8;
      }
      if (b.leftLeg) b.leftLeg.rotation.x = -s * swing;
      if (b.rightLeg) b.rightLeg.rotation.x = s * swing;
    }

    // 4. Expressive head look-into-turn & pitch
    if (b.head) {
      const idleHeadYaw = (!isWalking && !isFlying) ? Math.sin(t * 1.15) * 0.08 : 0;
      const targetHeadYaw = turn * 0.35 + idleHeadYaw;
      let targetHeadPitch = 0;
      if (isFlying) {
        targetHeadPitch = clamp(this.vy * 0.015, -0.22, 0.28);
      } else if (isWalking) {
        targetHeadPitch = -Math.abs(Math.sin(this.animTime)) * 0.05;
      } else {
        targetHeadPitch = Math.sin(t * 2.4 - 0.5) * 0.025;
      }
      this._headYaw += (targetHeadYaw - this._headYaw) * damp8;
      this._headPitch += (targetHeadPitch - this._headPitch) * damp8;
      b.head.rotation.y = this._headYaw;
      b.head.rotation.x = this._headPitch;
    }

    // 5. Ear perk & wiggle
    this._earBounce *= Math.exp(-7 * dt);
    const sprintPerk = (isWalking && boost) ? 0.06 : 0;
    const idleWiggle = (!isWalking && !isFlying) ? Math.max(0, Math.sin(t * 3.1) - 0.82) * 0.14 : 0;
    for (let i = 0; i < this._bearEars.length; i++) {
      const e = this._bearEars[i];
      const sideWave = Math.sin(t * 11 + e.side * 1.2) * (isWalking ? 0.012 : 0.004);
      const perk = this._earBounce * 0.03 + sprintPerk * 0.25 + (e.side > 0 ? idleWiggle * 0.15 : 0);
      e.mesh.position.y = e.baseY + perk + sideWave;
      e.mesh.scale.y = e.baseScaleY * (1 + this._earBounce * 0.14 + sprintPerk);
    }

    // 6. Fluttering Cornell scarf tail
    if (this._scarfTail && this._scarfTailTip) {
      const windStrength = clamp((absSpd + (isFlying ? 18 : 0)) / 36, 0, 1.35);
      const rippleFreq = 6 + windStrength * 14;
      const baseLift = 0.14 + windStrength * 0.92;
      const wave1 = Math.sin(t * rippleFreq) * (0.04 + windStrength * 0.16);
      const wave2 = Math.sin(t * rippleFreq - 1.3) * (0.06 + windStrength * 0.24);
      this._scarfTail.rotation.x += (baseLift + wave1 - this._scarfTail.rotation.x) * damp10;
      this._scarfTail.rotation.z += (-turn * 0.28 + Math.cos(t * (rippleFreq * 0.7)) * 0.08 * windStrength - this._scarfTail.rotation.z) * damp8;
      this._scarfTailTip.rotation.x = wave2 + windStrength * 0.18;
    }
  }

  update(dt, t) {
    const cfg = MODE_CONFIG[this.mode];
    const forward = (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) - (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0);
    const turn = (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0) - (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0);
    const boost = !!(this.keys.ShiftLeft || this.keys.ShiftRight);
    const jumpUp = !!this.keys.Space;
    const descend = !!(this.keys.KeyC || this.keys.ControlLeft);

    if (this.keys.KeyQ) this.camYaw += 1.9 * dt;
    if (this.keys.KeyE) this.camYaw -= 1.9 * dt;

    const maxSpd = boost ? cfg.sprintSpeed : cfg.maxSpeed;
    const wasGrounded = this.grounded;
    const prevVy = this.vy;
    this._prevSpeed = this.speed;
    this._dustCooldown = Math.max(0, this._dustCooldown - dt);

    if (this.mode === 'jetpack') {
      // Free 3D jetpack flight!
      this.yaw += turn * cfg.turnSpeed * dt;
      if (!this.dragging) {
        // Gently align camera behind flying bear
        const diff = Math.atan2(Math.sin(this.yaw - this.camYaw), Math.cos(this.yaw - this.camYaw));
        this.camYaw += diff * Math.min(1, dt * 3.2);
      }
      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);

      const targetVx = fwdX * forward * maxSpd;
      const targetVz = fwdZ * forward * maxSpd;
      this.vel.x += (targetVx - this.vel.x) * Math.min(1, dt * 5.0);
      this.vel.z += (targetVz - this.vel.z) * Math.min(1, dt * 5.0);

      let targetVy = -1.2; // gentle hover sink unless Space held
      let thrust = 0.35;
      if (jumpUp) {
        targetVy = boost ? 28 : 18;
        thrust = 1.0;
      } else if (descend) {
        targetVy = -20;
        thrust = 0.1;
      } else if (Math.abs(forward) > 0.1) {
        targetVy = 0.2;
        thrust = boost ? 0.95 : 0.65;
      }
      this.vy += (targetVy - this.vy) * Math.min(1, dt * 5.5);

      this.pos.x += this.vel.x * dt;
      this.pos.z += this.vel.z * dt;
      this.pos.y += this.vy * dt;

      const groundY = this.terrain.getHeight(this.pos.x, this.pos.z);
      if (this.pos.y < groundY) {
        this.pos.y = groundY;
        this.vy = 0;
        this.grounded = true;
      } else {
        this.grounded = false;
      }
      this.pos.y = Math.min(groundY + 140, this.pos.y);
      this.altitude = Math.max(0, this.pos.y - groundY);
      this.speed = Math.hypot(this.vel.x, this.vel.z);

      const activeThrust = this.grounded && !jumpUp ? 0 : thrust;
      this.audio.setJetpackThrust(activeThrust, boost);

      // Smooth thrust ramp + dynamic dual-nozzle flames & instanced exhaust
      const bear = this.models.bear;
      const activeFlame = !this.grounded || jumpUp || Math.abs(forward) > 0.1;
      const targetFlame = activeFlame ? (boost ? 1.55 : 0.85 + thrust * 0.45) : 0;
      this._flameThrust += (targetFlame - this._flameThrust) * (1 - Math.exp(-14 * dt));

      if (bear.flameL && bear.flameR) {
        const show = this._flameThrust > 0.08;
        bear.flameL.visible = show;
        bear.flameR.visible = show;
        if (show) {
          const flickL = 0.86 + Math.sin(t * 48) * 0.16 + Math.sin(t * 79 + 0.7) * 0.09;
          const flickR = 0.86 + Math.sin(t * 51 + 1.4) * 0.16 + Math.sin(t * 83) * 0.09;
          const diffL = 1 - turn * 0.16;
          const diffR = 1 + turn * 0.16;
          const radScale = boost ? 1.18 : 1.0;
          bear.flameL.scale.set(radScale, this._flameThrust * flickL * diffL, radScale);
          bear.flameR.scale.set(radScale, this._flameThrust * flickR * diffR, radScale);
        }
      }

      if (activeFlame) {
        this._exhaustAccum += dt * (boost ? 34 : 22);
        while (this._exhaustAccum >= 1) {
          this._exhaustAccum -= 1;
          this._spawnDualExhaust(0.145, 0.82, 0.34, 2.2 + this.speed * 0.12, -3.4, boost);
        }
      } else {
        this._exhaustAccum = 0;
      }

      // Dynamic flight pitch & banking roll (or grounded slope alignment)
      const orientDamp = 1 - Math.exp(-7.5 * dt);
      if (this.grounded) {
        this._sampleTerrainSlope(this.pos.x, this.pos.z, this.yaw, SLOPE_HALF_SPAN.jetpack);
        this._pitch += (this._slope.pitch * 0.45 - this._pitch) * orientDamp;
        this._roll += (this._slope.roll * 0.35 - this._roll) * orientDamp;
      } else {
        const targetPitch = -forward * (boost ? 0.34 : 0.22) + clamp(this.vy * 0.011, -0.16, 0.22);
        const targetRoll = clamp(turn * 0.38, -0.38, 0.38);
        this._pitch += (targetPitch - this._pitch) * orientDamp;
        this._roll += (targetRoll - this._roll) * orientDamp;
      }
    } else {
      // Grounded walking / cycling / driving physics
      const turnFactor = this.mode === 'walk' ? 1 : (Math.abs(this.speed) > 0.5 ? Math.sign(this.speed) : 1);
      this.yaw += turn * cfg.turnSpeed * dt * turnFactor;

      if (!this.dragging && Math.abs(forward) > 0.05) {
        const diff = Math.atan2(Math.sin(this.yaw - this.camYaw), Math.cos(this.yaw - this.camYaw));
        this.camYaw += diff * Math.min(1, dt * 3.5);
      }

      const targetSpeed = forward * maxSpd;
      const rate = Math.abs(targetSpeed) > Math.abs(this.speed) ? cfg.accel : cfg.accel * 1.45;
      const dv = targetSpeed - this.speed;
      this.speed += Math.sign(dv) * Math.min(Math.abs(dv), rate * dt);

      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);
      this.pos.x += fwdX * this.speed * dt;
      this.pos.z += fwdZ * this.speed * dt;

      const groundY = this.terrain.getHeight(this.pos.x, this.pos.z);
      if (jumpUp && this.grounded && (this.mode === 'walk' || this.mode === 'bike' || this.mode === 'dragon')) {
        this.vy = this.mode === 'dragon' ? 18 : 10.5;
        this.grounded = false;
        this._squashY = 1.16;
        this._squashVel = 1.25;
        this._earBounce = 1.0;
        this._spawnDustBurst(this.pos.x, groundY, this.pos.z, 7, 2.5);
        this.audio.playJump?.(false);
      }

      if (!this.grounded || this.pos.y > groundY + 0.05) {
        this.vy -= 28 * dt;
        this.pos.y += this.vy * dt;
        if (this.pos.y <= groundY) {
          this.pos.y = groundY;
          this.vy = 0;
          this.grounded = true;
        }
      } else {
        this.pos.y = groundY;
        this.vy = 0;
        this.grounded = true;
      }
      this.altitude = Math.max(0, this.pos.y - groundY);

      const bear = this.models.bear;
      if (bear.flameL) bear.flameL.visible = false;
      if (bear.flameR) bear.flameR.visible = false;

      // Terrain slope alignment + suspension squat/dive + vehicle banking
      const normSpd = clamp(Math.abs(this.speed) / cfg.sprintSpeed, 0, 1);
      const accelRate = (this.speed - this._prevSpeed) / Math.max(dt, 0.001);
      const orientDamp = 1 - Math.exp(-9.0 * dt);

      if (this.grounded) {
        this._sampleTerrainSlope(this.pos.x, this.pos.z, this.yaw, SLOPE_HALF_SPAN[this.mode] || 1.0);
        let slopePitchWeight = 1.0;
        let slopeRollWeight = 1.0;
        let accelPitch = 0;
        let bankRoll = 0;

        if (this.mode === 'walk') {
          slopePitchWeight = 0.45;
          slopeRollWeight = 0.35;
        } else if (this.mode === 'bike') {
          accelPitch = clamp(accelRate * 0.0022, -0.08, 0.08);
          bankRoll = turn * normSpd * 0.26;
        } else if (this.mode === 'dragon') {
          accelPitch = clamp(accelRate * 0.002, -0.1, 0.1);
          bankRoll = turn * normSpd * 0.34;
        } else if (this.mode === 'car') {
          accelPitch = clamp(accelRate * 0.0016, -0.07, 0.06);
          bankRoll = -turn * normSpd * 0.085; // outward suspension body roll
        } else if (this.mode === 'tcat') {
          accelPitch = clamp(accelRate * 0.0014, -0.05, 0.05);
          bankRoll = -turn * normSpd * 0.065; // outward transit bus body roll
        }

        const targetPitch = clamp(this._slope.pitch * slopePitchWeight + accelPitch, -0.42, 0.42);
        const targetRoll = clamp(this._slope.roll * slopeRollWeight + bankRoll, -0.42, 0.42);
        this._pitch += (targetPitch - this._pitch) * orientDamp;
        this._roll += (targetRoll - this._roll) * orientDamp;
      } else {
        const airPitch = clamp(this.vy * 0.015, -0.26, 0.26);
        const airRoll = (this.mode === 'bike' || this.mode === 'dragon') ? turn * 0.22 : 0;
        this._pitch += (airPitch - this._pitch) * (1 - Math.exp(-5.5 * dt));
        this._roll += (airRoll - this._roll) * (1 - Math.exp(-5.5 * dt));
      }

      // Reactive brake lights for car & TCAT
      if (this.mode === 'car' || this.mode === 'tcat') {
        const braking = forward < 0 || (accelRate < -9 && Math.abs(this.speed) > 1.5);
        this._setTaillightBrake(this.models[this.mode], braking);
      }

      // High-speed turning / sprinting dust puffs
      if (this.grounded && this._dustCooldown <= 0) {
        const isHardTurn = Math.abs(turn) > 0.5 && normSpd > 0.55;
        const isSprintDust = this.mode === 'walk' && boost && normSpd > 0.75;
        if (isHardTurn || isSprintDust) {
          this._dustCooldown = isSprintDust ? 0.28 : 0.16;
          this._spawnDustBurst(this.pos.x, groundY, this.pos.z, isSprintDust ? 3 : 5, 1.8);
        }
      }

      // Dragon Rocket dynamic twin afterburners & instanced exhaust
      if (this.mode === 'dragon') {
        const dr = this.models.dragon;
        const on = Math.abs(this.speed) > 12;
        const targetFlame = on ? (boost ? 1.65 : 0.95) : 0;
        this._flameThrust += (targetFlame - this._flameThrust) * (1 - Math.exp(-12 * dt));
        if (dr.flameL && dr.flameR) {
          const show = this._flameThrust > 0.08;
          dr.flameL.visible = show;
          dr.flameR.visible = show;
          if (show) {
            const flickL = 0.88 + Math.sin(t * 54) * 0.15 + Math.sin(t * 87) * 0.08;
            const flickR = 0.88 + Math.sin(t * 57 + 1.1) * 0.15 + Math.sin(t * 91) * 0.08;
            const diffL = 1 - turn * 0.14;
            const diffR = 1 + turn * 0.14;
            dr.flameL.scale.set(boost ? 1.15 : 1, this._flameThrust * flickL * diffL, boost ? 1.15 : 1);
            dr.flameR.scale.set(boost ? 1.15 : 1, this._flameThrust * flickR * diffR, boost ? 1.15 : 1);
          }
        }
        if (on) {
          this._exhaustAccum += dt * (boost ? 32 : 18);
          while (this._exhaustAccum >= 1) {
            this._exhaustAccum -= 1;
            this._spawnDualExhaust(0.22, 0.62, 1.38, 4.5 + Math.abs(this.speed) * 0.15, 0.25, boost);
          }
        } else {
          this._exhaustAccum = 0;
        }
      }
    }

    // Detect landing impact (squash, dust burst, camera dip, landing audio)
    if (!wasGrounded && this.grounded && prevVy < -3.0) {
      const impact = Math.abs(prevVy);
      this._squashY = Math.max(0.76, 1 - Math.min(0.22, impact * 0.012));
      this._squashVel = -1.4;
      this._earBounce = Math.min(1, impact * 0.08);
      this._camDipVel += Math.min(4.2, impact * 0.2);
      if (prevVy < -5.0) {
        this._spawnDustBurst(this.pos.x, this.pos.y, this.pos.z, 7, 2.8);
      }
      this.audio.playLand?.(impact);
    }

    // Clamp to campus bounds
    this.pos.x = Math.max(this.terrain.xMin + 25, Math.min(this.terrain.xMax - 25, this.pos.x));
    this.pos.z = Math.max(this.terrain.zMin + 25, Math.min(this.terrain.zMax - 25, this.pos.z));

    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
    this.root.rotation.x = this._pitch;
    this.root.rotation.z = this._roll;

    // Animate limbs / wheels & footstep stride audio
    const prevAnimTime = this.animTime;
    this.animTime += dt * (2 + Math.abs(this.speed) * 0.75);
    if (this.mode === 'walk' || this.mode === 'jetpack') {
      this._updateBearAnimation(dt, t, forward, turn, boost);
      if (this.mode === 'walk' && this.grounded && Math.abs(this.speed) > 1.5) {
        if (Math.floor(prevAnimTime / Math.PI) !== Math.floor(this.animTime / Math.PI)) {
          this.audio.playFootstep?.(boost);
        }
      }
    } else {
      const m = this.models[this.mode];
      if (m && m.wheels) {
        for (const w of m.wheels) w.rotation.x -= this.speed * dt * 1.6;
      }
    }

    // Continuous wind-rush & ambient top-of-hour McGraw Tower chimes
    const speedForWind = clamp((Math.abs(this.speed) - 14) / 68, 0, 1);
    const altForWind = clamp(this.altitude / 70, 0, 0.75);
    this.audio.setWindLevel?.(clamp(speedForWind * 0.85 + altForWind * 0.55, 0, 1));
    this.audio.updateAmbient?.(this.pos, dt);

    // Update single-draw-call instanced particle system
    this._updateParticles(dt);

    // Speed-reactive zero-GC third-person follow camera
    const speedNorm = clamp(Math.abs(this.speed) / cfg.sprintSpeed, 0, 1);
    const fovAdd = (FOV_BOOST_MAX[this.mode] || 3) * speedNorm
      + ((this.mode === 'jetpack' || this.mode === 'dragon') && boost ? 3 * Math.max(0.35, speedNorm) : 0);
    const targetFov = BASE_FOV + fovAdd;
    const nextFov = this.camera.fov + (targetFov - this.camera.fov) * (1 - Math.exp(-5.5 * dt));
    if (Math.abs(nextFov - this.camera.fov) > 0.01) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    // Damped vertical landing-impact camera dip spring
    const dipForce = -this._camDip * 90 - this._camDipVel * 12;
    this._camDipVel += dipForce * dt;
    this._camDip = clamp(this._camDip + this._camDipVel * dt, -0.1, 0.75);

    const pullback = 1 + speedNorm * (boost ? 0.16 : 0.08);
    const dist = cfg.camDist * this.camZoom * pullback;
    const horiz = Math.cos(this.camPitch) * dist;
    const vert = Math.sin(this.camPitch) * dist + cfg.camH * 0.45;

    this._desiredCam.set(
      this.pos.x + Math.sin(this.camYaw) * horiz,
      this.pos.y + vert - this._camDip * 0.5,
      this.pos.z + Math.cos(this.camYaw) * horiz
    );
    const camGround = this.terrain.getHeight(this._desiredCam.x, this._desiredCam.z) + 1.6;
    if (this._desiredCam.y < camGround) this._desiredCam.y = camGround;

    this.camera.position.lerp(this._desiredCam, 1 - Math.exp(-8.5 * dt));

    // Smooth velocity look-ahead target
    const leadFwdX = -Math.sin(this.yaw);
    const leadFwdZ = -Math.cos(this.yaw);
    const leadDist = speedNorm * ((this.mode === 'jetpack' || this.mode === 'dragon') ? 3.2 : 1.7);
    const leadY = this.mode === 'jetpack' ? clamp(this.vy * 0.075, -1.2, 1.4) : 0;
    this._lookTarget.set(
      this.pos.x + leadFwdX * leadDist,
      this.pos.y + 2.2 + leadY - this._camDip,
      this.pos.z + leadFwdZ * leadDist
    );
    this._smoothLookAt.lerp(this._lookTarget, 1 - Math.exp(-10.5 * dt));

    // Subtle banking tilt in jetpack / dragon / bike turns, zeroed in walk/idle
    const canBankCam = this.mode === 'jetpack' || this.mode === 'dragon' || this.mode === 'bike';
    const targetCamRoll = canBankCam
      ? clamp(-turn * (0.3 + speedNorm * 0.7) * 0.045, -0.045, 0.045)
      : 0;
    this._camRoll += (targetCamRoll - this._camRoll) * (1 - Math.exp(-6.0 * dt));

    this.camera.lookAt(this._smoothLookAt);
    if (Math.abs(this._camRoll) > 0.0002) {
      this.camera.rotateZ(this._camRoll);
    }
  }
}
