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

    // Camera orbit
    this.camYaw = this.yaw;
    this.camPitch = 0.28;
    this.camZoom = 1.0;
    this.dragging = false;
    this.lastMouse = { x: 0, y: 0 };

    // Input state
    this.keys = {};
    this._bindInput();

    // Build all 3D models
    this.root = new THREE.Group();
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

    // Optional carried pumpkin mount (for 1997 McGraw Tower Pumpkin Heist)
    this.carriedMount = new THREE.Group();
    this.carriedMount.position.set(0, 2.7, 0);
    this.root.add(this.carriedMount);

    // Jetpack smoke particles
    this.smokePool = [];
    this._initSmokePool();

    this.animTime = 0;
    this.setMode('walk');
  }

  _initSmokePool() {
    const geo = new THREE.SphereGeometry(0.32, 6, 6);
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? '#ff6a2b' : '#e6e6eb',
        transparent: true,
        opacity: 0,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.smokePool.push({ mesh, life: 0, vx: 0, vy: 0, vz: 0 });
    }
    this.smokeIdx = 0;
  }

  _spawnSmoke(origin, colorHex) {
    const p = this.smokePool[this.smokeIdx];
    this.smokeIdx = (this.smokeIdx + 1) % this.smokePool.length;
    p.mesh.position.copy(origin);
    p.mesh.position.x += (Math.random() - 0.5) * 0.4;
    p.mesh.position.z += (Math.random() - 0.5) * 0.4;
    p.mesh.material.color.set(colorHex);
    p.mesh.material.opacity = 0.72;
    p.mesh.scale.setScalar(0.6);
    p.mesh.visible = true;
    p.life = 0.55;
    p.vx = (Math.random() - 0.5) * 1.5;
    p.vy = -2.5 - Math.random() * 2.5;
    p.vz = (Math.random() - 0.5) * 1.5;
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

    if (mode === 'walk' || mode === 'jetpack') {
      this.models.bear.group.visible = true;
      if (this.models.bear.jetpackGroup) {
        this.models.bear.jetpackGroup.visible = true;
      }
      if (mode === 'jetpack' && this.grounded) {
        this.vy = 14;
        this.grounded = false;
      }
    } else if (this.models[mode]) {
      this.models[mode].group.visible = true;
    }

    if (mode !== 'jetpack') {
      this.audio.setJetpackThrust(0);
    }
  }

  teleport(x, z, yaw = 0) {
    const y = this.terrain.getHeight(x, z);
    this.pos.set(x, y + (this.mode === 'jetpack' ? 6 : 0.05), z);
    this.vel.set(0, 0, 0);
    this.vy = 0;
    this.yaw = yaw;
    this.camYaw = yaw;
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

      this.audio.setJetpackThrust(this.grounded && !jumpUp ? 0 : thrust);

      // Animate jetpack flames & smoke trail
      const bear = this.models.bear;
      const activeFlame = !this.grounded || jumpUp || Math.abs(forward) > 0.1;
      if (bear.flameL && bear.flameR) {
        bear.flameL.visible = activeFlame;
        bear.flameR.visible = activeFlame;
        const flick = (boost ? 1.45 : 1.0) * (0.85 + Math.sin(t * 48) * 0.25);
        bear.flameL.scale.set(1, flick, 1);
        bear.flameR.scale.set(1, flick, 1);
      }
      if (activeFlame && Math.random() < 0.65) {
        const backPos = this.pos.clone().add(new THREE.Vector3(Math.sin(this.yaw) * 0.65, 0.85, Math.cos(this.yaw) * 0.65));
        this._spawnSmoke(backPos, boost ? '#ff3b30' : '#f0b27a');
      }
      // Subtle forward pitch while flying
      this.root.rotation.x = -forward * (boost ? 0.34 : 0.22);
    } else {
      // Grounded walking / cycling / driving physics
      this.root.rotation.x *= 0.85;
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

      if (this.mode === 'dragon') {
        const dr = this.models.dragon;
        const on = Math.abs(this.speed) > 12;
        if (dr.flameL && dr.flameR) {
          dr.flameL.visible = on;
          dr.flameR.visible = on;
          dr.flameL.scale.set(1, boost ? 1.6 : 0.9, 1);
          dr.flameR.scale.set(1, boost ? 1.6 : 0.9, 1);
        }
        if (on && Math.random() < 0.5) {
          const backPos = this.pos.clone().add(new THREE.Vector3(Math.sin(this.yaw) * 1.5, 0.7, Math.cos(this.yaw) * 1.5));
          this._spawnSmoke(backPos, '#ef3340');
        }
      }
    }

    // Clamp to campus bounds
    this.pos.x = Math.max(this.terrain.xMin + 25, Math.min(this.terrain.xMax - 25, this.pos.x));
    this.pos.z = Math.max(this.terrain.zMin + 25, Math.min(this.terrain.zMax - 25, this.pos.z));

    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;

    // Animate limbs / wheels
    this.animTime += dt * (2 + Math.abs(this.speed) * 0.75);
    if (this.mode === 'walk' || this.mode === 'jetpack') {
      const b = this.models.bear;
      const swing = this.mode === 'walk' && this.grounded ? Math.min(1, Math.abs(this.speed) / 8) * 0.7 : 0.15;
      if (b.leftArm) b.leftArm.rotation.x = Math.sin(this.animTime) * swing;
      if (b.rightArm) b.rightArm.rotation.x = -Math.sin(this.animTime) * swing;
      if (b.leftLeg) b.leftLeg.rotation.x = -Math.sin(this.animTime) * swing;
      if (b.rightLeg) b.rightLeg.rotation.x = Math.sin(this.animTime) * swing;
    } else {
      const m = this.models[this.mode];
      if (m && m.wheels) {
        for (const w of m.wheels) w.rotation.x -= this.speed * dt * 1.6;
      }
    }

    // Update smoke pool
    for (const p of this.smokePool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
      } else {
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.scale.addScalar(dt * 1.8);
        p.mesh.material.opacity = (p.life / 0.55) * 0.65;
      }
    }

    // Smooth third-person follow camera
    const dist = cfg.camDist * this.camZoom;
    const horiz = Math.cos(this.camPitch) * dist;
    const vert = Math.sin(this.camPitch) * dist + cfg.camH * 0.45;
    const desiredCam = new THREE.Vector3(
      this.pos.x + Math.sin(this.camYaw) * horiz,
      this.pos.y + vert,
      this.pos.z + Math.cos(this.camYaw) * horiz
    );
    const camGround = this.terrain.getHeight(desiredCam.x, desiredCam.z) + 1.6;
    if (desiredCam.y < camGround) desiredCam.y = camGround;

    this.camera.position.lerp(desiredCam, Math.min(1, dt * 8.5));
    const lookTarget = new THREE.Vector3(this.pos.x, this.pos.y + 2.2, this.pos.z);
    this.camera.lookAt(lookTarget);
  }
}
