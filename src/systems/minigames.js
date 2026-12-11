import * as THREE from 'three';
import { CORNELL_EASTER_EGGS } from '../data/campusLore.js';

function createPumpkinMesh(scale = 1.0) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: '#ff6d00',
    emissive: '#ff4500',
    emissiveIntensity: 0.45,
    roughness: 0.55,
  });
  for (let i = 0; i < 6; i++) {
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 10), mat);
    lobe.scale.set(0.75, 0.9, 1.05);
    const ang = (i / 6) * Math.PI * 2;
    lobe.position.set(Math.cos(ang) * 0.28, 0, Math.sin(ang) * 0.28);
    g.add(lobe);
  }
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.14, 0.42, 6),
    new THREE.MeshStandardMaterial({ color: '#3b5926', roughness: 0.9 })
  );
  stem.position.y = 0.68;
  stem.rotation.z = 0.22;
  g.add(stem);
  g.scale.setScalar(scale);
  return g;
}

export class MinigameManager {
  constructor(scene, terrain, player, hud, audio, anchors) {
    this.scene = scene;
    this.terrain = terrain;
    this.player = player;
    this.hud = hud;
    this.audio = audio;
    this.anchors = anchors;

    this.foundEggs = new Set();
    this.eggBeacons = [];
    this._buildEasterEggs();

    // 1997 McGraw Tower Pumpkin Heist state
    this.heist = {
      active: false,
      carrying: false,
      completed: false,
      timer: 0,
      spotted: 0, // 0..100
      pickupPos: new THREE.Vector3(-56, terrain.getHeight(-56, 108) + 1.2, 108),
      targetPos: anchors.mcgrawSpire || new THREE.Vector3(-36.35, terrain.getHeight(-36.35, 47.79) + 53.0, 47.79),
      groundPumpkin: null,
      carriedPumpkin: null,
      plantedPumpkin: null,
      searchlights: [],
    };
    this._setupPumpkinHeistObjects();

    // Louie's Lunch Midnight Run state
    this.louiesRun = {
      active: false,
      timer: 0,
      targetPos: anchors.louiesLunch || new THREE.Vector3(248, terrain.getHeight(248, -515) + 1.5, -515),
    };
  }

  _buildEasterEggs() {
    const gemGeo = new THREE.OctahedronGeometry(0.95, 0);
    const ringGeo = new THREE.RingGeometry(1.15, 1.45, 20);
    ringGeo.rotateX(-Math.PI / 2);

    for (const egg of CORNELL_EASTER_EGGS) {
      const y = this.terrain.getHeight(egg.x, egg.z);
      const group = new THREE.Group();
      group.position.set(egg.x, y + 1.6, egg.z);

      const mat = new THREE.MeshStandardMaterial({
        color: '#ef3340',
        emissive: '#b31b1b',
        emissiveIntensity: 0.75,
        roughness: 0.25,
        metalness: 0.3,
      });
      const gem = new THREE.Mesh(gemGeo, mat);
      group.add(gem);

      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
      );
      ring.position.y = -1.45;
      group.add(ring);

      this.scene.add(group);
      this.eggBeacons.push({ egg, group, gem, baseY: y + 1.6 });
    }
  }

  _setupPumpkinHeistObjects() {
    this.heist.groundPumpkin = createPumpkinMesh(1.45);
    this.heist.groundPumpkin.position.copy(this.heist.pickupPos);
    this.heist.groundPumpkin.visible = false;
    this.scene.add(this.heist.groundPumpkin);

    this.heist.carriedPumpkin = createPumpkinMesh(0.95);
    this.heist.carriedPumpkin.visible = false;
    this.player.carriedMount.add(this.heist.carriedPumpkin);

    this.heist.plantedPumpkin = createPumpkinMesh(2.35);
    this.heist.plantedPumpkin.position.copy(this.heist.targetPos);
    this.heist.plantedPumpkin.visible = false;
    this.scene.add(this.heist.plantedPumpkin);

    // 3 volumetric CUPD searchlight cones sweeping around McGraw Tower
    const coneGeo = new THREE.ConeGeometry(9.5, 65, 16, 1, true);
    coneGeo.translate(0, -32.5, 0);
    const coneMat = new THREE.MeshBasicMaterial({
      color: '#fff4c2',
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const basePositions = [
      [-65, 58],
      [-8, 35],
      [-45, 12],
    ];
    basePositions.forEach(([bx, bz], i) => {
      const by = this.terrain.getHeight(bx, bz) + 0.5;
      const pivot = new THREE.Group();
      pivot.position.set(bx, by, bz);
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.rotation.x = Math.PI; // point upward
      pivot.add(cone);
      pivot.visible = false;
      this.scene.add(pivot);
      this.heist.searchlights.push({ pivot, phase: i * 2.1, basePos: new THREE.Vector3(bx, by, bz) });
    });
  }

  startPumpkinHeist() {
    this.louiesRun.active = false;
    this.heist.active = true;
    this.heist.carrying = false;
    this.heist.timer = 0;
    this.heist.spotted = 0;
    this.heist.groundPumpkin.visible = true;
    this.heist.carriedPumpkin.visible = false;
    this.heist.searchlights.forEach((s) => { s.pivot.visible = true; });

    this.hud.showBanner('1997 PRANK', 'PLANT THE PUMPKIN', 'Grab the pumpkin on Ho Plaza, then Jetpack it to McGraw Tower spire!');
    this.hud.addChat('SYSTEM', '1997 McGraw Tower Pumpkin Heist started! Dodge the CUPD searchlights!', true);
    this.audio.playChimes([392, 440, 523.25]);
  }

  startLouiesRun() {
    this.heist.active = false;
    this.heist.searchlights.forEach((s) => { s.pivot.visible = false; });
    this.louiesRun.active = true;
    this.louiesRun.timer = 0;
    this.hud.showBanner('MIDNIGHT RUN', "LOUIE'S LUNCH", 'Race to Wait & Thurston across from Risley Hall before 3 AM!');
    this.hud.addChat('SYSTEM', "Louie's Lunch Midnight Run active — Cajun fries await on North Campus!", true);
    this.audio.playPickup();
  }

  getActiveWaypoint() {
    if (this.heist.active) {
      if (!this.heist.carrying) {
        return { label: 'Grab Pumpkin · Ho Plaza', pos: this.heist.pickupPos, mission: true };
      }
      return { label: 'Plant Pumpkin · McGraw Spire', pos: this.heist.targetPos, mission: true };
    }
    if (this.louiesRun.active) {
      return { label: "Louie's Lunch · Wait & Thurston", pos: this.louiesRun.targetPos, mission: true };
    }
    return null;
  }

  update(dt, t) {
    const pPos = this.player.pos;

    // Animate & check Easter Egg collectibles
    for (const b of this.eggBeacons) {
      if (this.foundEggs.has(b.egg.id)) continue;
      b.gem.rotation.y = t * 1.8;
      b.group.position.y = b.baseY + Math.sin(t * 2.6) * 0.35;
      if (pPos.distanceTo(b.group.position) < 4.5) {
        this.foundEggs.add(b.egg.id);
        b.group.visible = false;
        this.audio.playPickup();
        this.hud.showBanner('CORNELL LORE FOUND', b.egg.title.toUpperCase(), b.egg.lore);
        this.hud.addChat('LORE', `Discovered: ${b.egg.title} (${this.foundEggs.size}/${CORNELL_EASTER_EGGS.length})`, true);
        this.hud.updateEggCount(this.foundEggs.size, CORNELL_EASTER_EGGS.length);
      }
    }

    // Update 1997 McGraw Tower Pumpkin Heist
    if (this.heist.active) {
      this.heist.timer += dt;

      if (!this.heist.carrying) {
        this.heist.groundPumpkin.rotation.y = t * 1.6;
        this.heist.groundPumpkin.position.y = this.heist.pickupPos.y + Math.sin(t * 3) * 0.3;
        if (pPos.distanceTo(this.heist.pickupPos) < 5.5) {
          this.heist.carrying = true;
          this.heist.groundPumpkin.visible = false;
          this.heist.carriedPumpkin.visible = true;
          // Auto-switch to Jetpack Bear so the player can soar straight up McGraw Tower!
          if (this.player.mode !== 'jetpack') {
            this.player.setMode('jetpack');
            this.hud.syncModeUI('jetpack');
          }
          this.hud.showBanner('THE PUMPKIN IS YOURS', 'FLY TO MCGRAW SPIRE', 'Jetpack to the top of McGraw Tower! Stay out of the searchlights.');
          this.audio.playChimes([440, 554.37, 659.25]);
        }
      } else {
        this.heist.carriedPumpkin.rotation.y = t * 2.5;
        // Sweep searchlights & check detection
        let inBeam = false;
        for (const sl of this.heist.searchlights) {
          const swingX = Math.sin(t * 0.85 + sl.phase) * 0.45;
          const swingZ = Math.cos(t * 0.7 + sl.phase) * 0.45;
          sl.pivot.rotation.set(swingX, 0, swingZ);

          // Approximate beam direction
          const dir = new THREE.Vector3(0, 1, 0).applyEuler(sl.pivot.rotation).normalize();
          const toPlayer = pPos.clone().sub(sl.basePos);
          const proj = toPlayer.dot(dir);
          if (proj > 4 && proj < 62) {
            const perp = toPlayer.sub(dir.multiplyScalar(proj)).length();
            if (perp < 6.5) inBeam = true;
          }
        }

        if (inBeam) {
          this.heist.spotted = Math.min(100, this.heist.spotted + dt * 42);
        } else {
          this.heist.spotted = Math.max(0, this.heist.spotted - dt * 20);
        }

        if (this.heist.spotted >= 100) {
          this.heist.carrying = false;
          this.heist.spotted = 0;
          this.heist.groundPumpkin.visible = true;
          this.heist.carriedPumpkin.visible = false;
          this.hud.showBanner('BUSTED BY CUPD', 'PUMPKIN DROPPED', 'Head back to Ho Plaza and try again!');
          this.audio.playHorn();
        }

        // Check if player reached McGraw Tower Spire!
        if (pPos.distanceTo(this.heist.targetPos) < 8.0) {
          this.heist.active = false;
          this.heist.carrying = false;
          this.heist.completed = true;
          this.heist.carriedPumpkin.visible = false;
          this.heist.plantedPumpkin.visible = true;
          this.heist.searchlights.forEach((s) => { s.pivot.visible = false; });

          const secs = this.heist.timer.toFixed(1);
          this.hud.showBanner('LEGENDARY PRANK COMPLETE', `PLANTED IN ${secs}s`, 'The 1997 Pumpkin now crowns McGraw Tower! Go Big Red!');
          this.hud.addChat('SYSTEM', `PUMPKIN PLANTED ON MCGRAW TOWER in ${secs}s! Cornell Daily Sun is writing a front-page story!`, true);
          this.audio.playChimes([392, 440, 493.88, 523.25, 587.33, 659.25, 783.99]);
          const st = document.getElementById('pumpkin-status');
          if (st) st.textContent = `${secs}s`;
        }
      }

      this.hud.updateMissionCard({
        active: true,
        kicker: 'PLANT THE PUMPKIN',
        big: `${this.heist.timer.toFixed(1)}s`,
        unit: this.heist.carrying ? '· FLY TO SPIRE' : '· GRAB ON HO PLAZA',
        sub: this.heist.spotted > 8 ? 'Spotted! Keep moving!' : 'Stay out of CUPD searchlights',
        alertPct: this.heist.spotted,
      });
    } else if (this.louiesRun.active) {
      this.louiesRun.timer += dt;
      const dist = Math.round(pPos.distanceTo(this.louiesRun.targetPos));
      if (dist < 10) {
        this.louiesRun.active = false;
        const secs = this.louiesRun.timer.toFixed(1);
        this.hud.showBanner("LOUIE'S LUNCH", `ORDER UP IN ${secs}s`, 'Cajun fries & milkshake secured before 3 AM!');
        this.hud.addChat('LOUIES', `Fresh Cajun fries & chicken parm sub served in ${secs}s!`, true);
        this.audio.playPickup();
      } else {
        this.hud.updateMissionCard({
          active: true,
          kicker: "LOUIE'S MIDNIGHT RUN",
          big: `${this.louiesRun.timer.toFixed(1)}s`,
          unit: `· ${dist}m LEFT`,
          sub: 'Race to Wait & Thurston (Risley Hall)',
          alertPct: 0,
        });
      }
    } else {
      this.hud.updateMissionCard({ active: false });
    }
  }
}
