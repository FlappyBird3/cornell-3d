import * as THREE from 'three';
import {
  CAMPUS_ZONES,
  TELEPORT_SPOTS,
  CORNELL_EASTER_EGGS,
  CAMPUS_CHAT_POOL,
} from '../data/campusLore.js';
import { MODE_CONFIG } from '../entities/player.js';

export class CampusHUD {
  constructor({ campusData, player, weather, audio, onStartPumpkin, onStartLouies }) {
    this.data = campusData;
    this.player = player;
    this.weather = weather;
    this.audio = audio;
    this.onStartPumpkin = onStartPumpkin;
    this.onStartLouies = onStartLouies;

    this.currentZoneId = null;
    this.bannerTimeout = null;
    this.chatIdx = 0;

    // Waypoint DOM elements
    this.waypointsLayer = document.getElementById('waypoints-layer');
    this.staticWaypoints = [
      { label: 'McGraw Tower · 173 ft', pos: new THREE.Vector3(-36.35, 34, 47.79) },
      { label: "Louie's Lunch · Since 1918", pos: new THREE.Vector3(248, 8, -515) },
      { label: 'Gates Hall · CIS', pos: new THREE.Vector3(289, 18, 335) },
      { label: 'Bradfield Weather Machine', pos: new THREE.Vector3(726, 46, 18) },
      { label: 'Schoellkopf Field', pos: new THREE.Vector3(505, 10, 431) },
      { label: 'Libe Slope Sunset', pos: new THREE.Vector3(-155, 4, 65) },
    ];
    this.wpPills = [];

    this._initMinimap();
    this._bindUI();
    this._startAmbientChat();
    this.updateEggCount(0, CORNELL_EASTER_EGGS.length);
  }

  _bindUI() {
    // Weather buttons
    document.querySelectorAll('[data-weather]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = btn.dataset.weather;
        this.weather.setWeather(w);
        this.audio.setRainLevel(w === 'rain' ? 1 : 0);
        document.querySelectorAll('[data-weather]').forEach((b) => b.classList.toggle('active', b === btn));
        const msg = w === 'rain' ? 'Bradfield Weather Machine set to ITHACA RAIN'
          : w === 'winter' ? 'Bradfield Weather Machine set to ITHACA WINTER SNOW'
          : 'Clear skies over Cayuga Lake';
        this.addChat('WEATHER', msg, true);
      });
    });

    // Time buttons
    document.querySelectorAll('[data-time]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tm = btn.dataset.time;
        this.weather.setTimePreset(tm);
        document.querySelectorAll('[data-time]').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    // Dock mode slots
    document.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = btn.dataset.mode;
        this.player.setMode(m);
        this.syncModeUI(m);
      });
    });

    // Pumpkin heist button
    document.getElementById('btn-pumpkin')?.addEventListener('click', () => {
      if (this.onStartPumpkin) this.onStartPumpkin();
    });

    // Top-right Settings drawer toggle
    const settingsBtn = document.getElementById('btn-settings');
    const settingsDrawer = document.getElementById('settings-drawer');
    settingsBtn?.addEventListener('click', () => {
      const open = settingsDrawer.style.display === 'none';
      settingsDrawer.style.display = open ? 'block' : 'none';
      settingsBtn.classList.toggle('open', open);
    });

    // Sound toggle
    const soundBtn = document.getElementById('btn-sound');
    soundBtn?.addEventListener('click', () => {
      const on = this.audio.toggle();
      soundBtn.textContent = on ? 'Sound Effects: ON' : 'Sound Effects: OFF';
    });

    // Ring McGraw Chimes & Louie's Run buttons inside Settings
    document.getElementById('btn-ring-chimes')?.addEventListener('click', () => {
      this.audio.playChimes();
    });
    document.getElementById('btn-louies-run')?.addEventListener('click', () => {
      settingsDrawer.style.display = 'none';
      settingsBtn.classList.remove('open');
      if (this.onStartLouies) this.onStartLouies();
    });

    // Fast-travel modal
    const tpModal = document.getElementById('teleport-modal');
    const tpGrid = document.getElementById('teleport-grid');
    TELEPORT_SPOTS.forEach((spot) => {
      const b = document.createElement('button');
      b.className = 'tp-btn';
      b.innerHTML = `<div class="tp-name">${spot.name}</div><div class="tp-desc">${spot.desc}</div>`;
      b.addEventListener('click', () => {
        this.player.teleport(spot.x, spot.z, spot.yaw);
        tpModal.style.display = 'none';
      });
      tpGrid.appendChild(b);
    });
    document.getElementById('btn-teleport')?.addEventListener('click', () => {
      tpModal.style.display = 'flex';
    });
    document.getElementById('teleport-close')?.addEventListener('click', () => {
      tpModal.style.display = 'none';
    });

    // Lore / Easter Eggs modal
    const eggsModal = document.getElementById('eggs-modal');
    document.getElementById('btn-eggs')?.addEventListener('click', () => {
      this._renderEggsModal();
      eggsModal.style.display = 'flex';
    });
    document.getElementById('eggs-close')?.addEventListener('click', () => {
      eggsModal.style.display = 'none';
    });

    // Help modal
    const helpModal = document.getElementById('help-modal');
    document.getElementById('btn-help')?.addEventListener('click', () => {
      helpModal.style.display = 'flex';
    });
    document.getElementById('help-close')?.addEventListener('click', () => {
      helpModal.style.display = 'none';
    });

    // Close modals on backdrop click
    [tpModal, eggsModal, helpModal].forEach((m) => {
      m?.addEventListener('click', (e) => { if (e.target === m) m.style.display = 'none'; });
    });

    // Interactive Campus Chat input
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    chatForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const txt = chatInput.value.trim();
      if (!txt) return;
      this.addChat('touchdown_bear', txt);
      chatInput.value = '';
      chatInput.blur();
    });

    // Global hotkeys
    window.addEventListener('keydown', (e) => {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      const modeKeys = { Digit1: 'walk', Digit2: 'jetpack', Digit3: 'bike', Digit4: 'car', Digit5: 'tcat', Digit6: 'dragon' };
      if (modeKeys[e.code]) {
        this.player.setMode(modeKeys[e.code]);
        this.syncModeUI(modeKeys[e.code]);
      } else if (e.code === 'KeyP') {
        if (this.onStartPumpkin) this.onStartPumpkin();
      } else if (e.code === 'KeyL') {
        if (this.onStartLouies) this.onStartLouies();
      } else if (e.code === 'KeyR') {
        const order = ['clear', 'rain', 'winter'];
        const next = order[(order.indexOf(this.weather.weather) + 1) % order.length];
        document.querySelector(`[data-weather="${next}"]`)?.click();
      } else if (e.code === 'KeyT') {
        const order = ['day', 'sunset', 'night'];
        const next = order[(order.indexOf(this.weather.timePreset) + 1) % order.length];
        document.querySelector(`[data-time="${next}"]`)?.click();
      } else if (e.code === 'KeyM') {
        tpModal.style.display = tpModal.style.display === 'flex' ? 'none' : 'flex';
      } else if (e.code === 'KeyH') {
        if (this.player.mode === 'car' || this.player.mode === 'tcat') this.audio.playHorn();
        else this.audio.playChimes();
      } else if (e.code === 'Escape') {
        tpModal.style.display = 'none';
        eggsModal.style.display = 'none';
        helpModal.style.display = 'none';
      }
    });
  }

  setFoundEggsRef(setRef) {
    this.foundEggsRef = setRef;
  }

  _renderEggsModal() {
    const list = document.getElementById('eggs-list');
    list.innerHTML = '';
    const found = this.foundEggsRef || new Set();
    for (const egg of CORNELL_EASTER_EGGS) {
      const isFound = found.has(egg.id);
      const row = document.createElement('div');
      row.className = `egg-item${isFound ? ' found' : ''}`;
      row.innerHTML = `
        <div>
          <div class="egg-title">${isFound ? '✓ ' : '○ '}${egg.title}</div>
          <div class="egg-lore">${egg.lore}</div>
        </div>
        <button class="egg-tp">GO</button>
      `;
      row.querySelector('.egg-tp').addEventListener('click', () => {
        this.player.teleport(egg.x, egg.z + 8, 0);
        document.getElementById('eggs-modal').style.display = 'none';
      });
      list.appendChild(row);
    }
  }

  syncModeUI(mode) {
    document.querySelectorAll('[data-mode]').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === mode);
    });
    const lbl = document.getElementById('mode-label');
    if (lbl) lbl.textContent = MODE_CONFIG[mode]?.label || mode.toUpperCase();
  }

  updateEggCount(found, total) {
    const el = document.getElementById('egg-counter');
    if (el) el.textContent = `${found}/${total}`;
  }

  showBanner(pill, title, sub, durationMs = 4200) {
    const el = document.getElementById('center-banner');
    document.getElementById('banner-pill').textContent = pill;
    document.getElementById('banner-title').textContent = title;
    document.getElementById('banner-sub').textContent = sub;
    el.classList.add('show');
    clearTimeout(this.bannerTimeout);
    this.bannerTimeout = setTimeout(() => el.classList.remove('show'), durationMs);
  }

  addChat(author, text, isSystem = false) {
    const box = document.getElementById('chat-messages');
    const div = document.createElement('div');
    div.className = `chat-msg${isSystem ? ' system' : ''}`;
    div.innerHTML = `<span class="chat-author">${author}</span>${text}`;
    box.appendChild(div);
    while (box.children.length > 5) box.removeChild(box.firstChild);
  }

  _startAmbientChat() {
    this.addChat('CORNELL', 'Welcome to Cornell 3D! Press [2] for Jetpack Bear or [P] for 1997 Pumpkin Heist.', true);
    setTimeout(() => {
      const m = CAMPUS_CHAT_POOL[0];
      this.addChat(m.user, m.text);
    }, 2800);

    setInterval(() => {
      this.chatIdx = (this.chatIdx + 1) % CAMPUS_CHAT_POOL.length;
      const m = CAMPUS_CHAT_POOL[this.chatIdx];
      this.addChat(m.user, m.text);
      const online = document.getElementById('chat-online');
      if (online) online.textContent = String(11 + ((this.chatIdx * 3) % 14));
    }, 11500);
  }

  updateMissionCard(info) {
    const kicker = document.getElementById('mission-kicker');
    const big = document.getElementById('mission-big');
    const sub = document.getElementById('mission-sub');
    const barWrap = document.getElementById('alert-bar-wrap');
    const bar = document.getElementById('alert-bar');

    if (info.active) {
      kicker.textContent = info.kicker;
      big.innerHTML = `${info.big} <span class="mission-unit">${info.unit || ''}</span>`;
      sub.textContent = info.sub;
      barWrap.style.display = info.alertPct > 0 ? 'block' : 'none';
      bar.style.width = `${Math.min(100, info.alertPct || 0)}%`;
    } else {
      const mph = Math.round(Math.abs(this.player.speed) * 2.237);
      const alt = Math.round(this.player.altitude);
      kicker.textContent = MODE_CONFIG[this.player.mode]?.label || 'BIG RED TELEMETRY';
      big.innerHTML = `${mph} mph <span class="mission-unit">· ALT ${alt}m</span>`;
      sub.textContent = this.player.mode === 'jetpack'
        ? 'SPACE ascend · C descend · SHIFT boost'
        : 'Switch modes below or open Settings above';
      barWrap.style.display = 'none';
    }
  }

  _initMinimap() {
    this.miniCanvas = document.getElementById('minimap');
    this.miniCtx = this.miniCanvas.getContext('2d');
  }

  _drawMinimap(activeMissionWp) {
    const ctx = this.miniCtx;
    const w = this.miniCanvas.width;
    const h = this.miniCanvas.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = w * 0.46;

    ctx.clearRect(0, 0, w, h);
    ctx.save();

    // Hexagonal clip (matching GT Simulator's signature hex minimap in Cornell Red/Black/White)
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      const px = cx + r * Math.cos(a);
      const py = cy + r * Math.sin(a);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = '#0c0d11';
    ctx.fill();
    ctx.clip();

    // Rotate map around player heading
    const scale = 0.24; // pixels per meter
    const px0 = this.player.pos.x;
    const pz0 = this.player.pos.z;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.player.camYaw);

    // Draw Beebe Lake / waters
    ctx.fillStyle = '#183f5e';
    for (const wt of this.data.waters) {
      if (!wt.poly || wt.p.length < 3) continue;
      ctx.beginPath();
      wt.p.forEach(([x, z], idx) => {
        const sx = (x - px0) * scale;
        const sy = (z - pz0) * scale;
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();
      ctx.fill();
    }

    // Draw roads
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const rd of this.data.roads) {
      if (rd.k !== 'road') continue;
      for (let i = 0; i < rd.p.length; i++) {
        const sx = (rd.p[i][0] - px0) * scale;
        const sy = (rd.p[i][1] - pz0) * scale;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
    }
    ctx.stroke();

    // Draw buildings
    ctx.fillStyle = 'rgba(179, 27, 27, 0.52)';
    for (const b of this.data.buildings) {
      const bx = (b.c[0] - px0) * scale;
      const bz = (b.c[1] - pz0) * scale;
      if (Math.abs(bx) > r + 15 || Math.abs(bz) > r + 15) continue;
      ctx.fillRect(bx - 2.5, bz - 2.5, 5, 5);
    }

    // Active mission beacon
    if (activeMissionWp) {
      const mx = (activeMissionWp.pos.x - px0) * scale;
      const mz = (activeMissionWp.pos.z - pz0) * scale;
      ctx.fillStyle = '#ff9900';
      ctx.beginPath();
      ctx.arc(mx, mz, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Center player triangle (crisp white with red stroke)
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ef3340';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 7);
    ctx.lineTo(cx - 5, cy + 6);
    ctx.lineTo(cx, cy + 3);
    ctx.lineTo(cx + 5, cy + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Outer hex border in Cornell Red & White
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      const px = cx + r * Math.cos(a);
      const py = cy + r * Math.sin(a);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = '#B31B1B';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  _updateWaypoints(camera, activeMissionWp) {
    const list = activeMissionWp
      ? [activeMissionWp, ...this.staticWaypoints.slice(0, 3)]
      : this.staticWaypoints.slice(0, 4);

    while (this.wpPills.length < list.length) {
      const div = document.createElement('div');
      div.className = 'wp-pill';
      this.waypointsLayer.appendChild(div);
      this.wpPills.push(div);
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    const tmp = new THREE.Vector3();

    this.wpPills.forEach((pill, i) => {
      const item = list[i];
      if (!item) {
        pill.style.display = 'none';
        return;
      }
      const dist = Math.round(this.player.pos.distanceTo(item.pos));
      if (!item.mission && (dist < 28 || dist > 620)) {
        pill.style.display = 'none';
        return;
      }
      tmp.copy(item.pos).project(camera);
      if (tmp.z > 1) {
        pill.style.display = 'none';
        return;
      }
      const sx = (tmp.x * 0.5 + 0.5) * w;
      const sy = (-tmp.y * 0.5 + 0.5) * h;
      if (sx < 60 || sx > w - 60 || sy < 70 || sy > h - 100) {
        pill.style.display = 'none';
        return;
      }
      pill.style.display = 'flex';
      pill.className = `wp-pill${item.mission ? ' mission' : ''}`;
      pill.style.left = `${sx}px`;
      pill.style.top = `${sy}px`;
      pill.innerHTML = `<span>${item.label}</span><span class="wp-dist">${dist} m</span>`;
    });
  }

  update(camera, activeMissionWp) {
    const pos = this.player.pos;
    const orig = this.data.origin;

    // Live GPS coordinates
    const lat = orig.lat - pos.z / orig.mPerLat;
    const lon = orig.lon + pos.x / orig.mPerLon;
    document.getElementById('loc-gps').textContent = `${lat.toFixed(5)}° N  ${Math.abs(lon).toFixed(5)}° W`;
    document.getElementById('loc-time').textContent = this.weather.getState().clock;

    // Zone detection
    let bestZone = null;
    let bestDist = Infinity;
    for (const z of CAMPUS_ZONES) {
      const d = Math.hypot(pos.x - z.x, pos.z - z.z);
      if (d < z.r && d < bestDist) {
        bestDist = d;
        bestZone = z;
      }
    }
    const zone = bestZone || { id: 'cornell', name: 'Cornell University', sub: 'Ithaca, New York · East Hill' };
    if (zone.id !== this.currentZoneId) {
      this.currentZoneId = zone.id;
      document.getElementById('loc-title').textContent = zone.name;
      document.getElementById('loc-sub').textContent = zone.sub;
      this.showBanner('ENTERING', zone.name.toUpperCase(), zone.sub, 3000);
    }

    this._drawMinimap(activeMissionWp);
    this._updateWaypoints(camera, activeMissionWp);
  }
}
