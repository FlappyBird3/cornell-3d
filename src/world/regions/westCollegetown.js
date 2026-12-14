import * as THREE from 'three';

/**
 * CORNELL 3D — West Campus, Libe Slope, Collegetown & Cascadilla Gorge Region
 * Coordinates in meters relative to Arts Quad origin (lat 42.4480, lon -76.4846).
 * +X = East, -Z = North, +Y = Up.
 */

function makeLlenrocGothicTexture(cols = 3, rows = 4) {
  const W = 512;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');

  // Coursed Ithaca Llenroc bluestone / warm sandstone masonry
  g.fillStyle = '#7e786c';
  g.fillRect(0, 0, W, H);
  const tones = ['#777268', '#868075', '#6e6a61', '#8e8679', '#7b7467', '#67645c'];
  for (let y = 0; y < H; y += 14) {
    const rowIdx = (y / 14) | 0;
    const off = (rowIdx % 2) * 20;
    for (let x = -24; x < W + 24; x += 42) {
      const bw = 38 + (((x * 7 + y * 13) & 7) - 3);
      g.fillStyle = tones[Math.abs((x * 3 + y * 5) | 0) % tones.length];
      g.fillRect(x + off + 1, y + 1, bw, 12);
    }
    g.fillStyle = 'rgba(215, 208, 195, 0.22)';
    g.fillRect(0, y, W, 1);
  }

  // Indiana limestone horizontal stringcourses + Collegiate Gothic leaded lancet windows
  const cellW = W / cols;
  const cellH = H / rows;
  for (let r = 0; r < rows; r++) {
    const y0 = r * cellH;
    g.fillStyle = '#cfc7b8';
    g.fillRect(0, y0, W, 7);
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(0, y0 + 7, W, 3);

    for (let col = 0; col < cols; col++) {
      const cx = (col + 0.5) * cellW;
      const winW = cellW * 0.48;
      const winH = cellH * 0.62;
      const wx = cx - winW * 0.5;
      const wy = y0 + cellH * 0.22;

      // Limestone pointed-arch surround
      g.fillStyle = '#d3cbbd';
      g.beginPath();
      g.moveTo(wx - 7, wy + winH + 6);
      g.lineTo(wx - 7, wy + winW * 0.35);
      g.quadraticCurveTo(wx - 7, wy - 8, cx, wy - 12);
      g.quadraticCurveTo(wx + winW + 7, wy - 8, wx + winW + 7, wy + winW * 0.35);
      g.lineTo(wx + winW + 7, wy + winH + 6);
      g.closePath();
      g.fill();

      // Glazed lancet pane (warm interior glow on alternating rooms)
      const warm = ((r * 5 + col * 3) % 3) !== 0;
      const grad = g.createLinearGradient(wx, wy, wx, wy + winH);
      if (warm) {
        grad.addColorStop(0, '#4c463b');
        grad.addColorStop(0.55, '#a88a56');
        grad.addColorStop(1, '#d8b46c');
      } else {
        grad.addColorStop(0, '#233240');
        grad.addColorStop(1, '#3b5166');
      }
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(wx, wy + winH);
      g.lineTo(wx, wy + winW * 0.35);
      g.quadraticCurveTo(wx, wy, cx, wy - 5);
      g.quadraticCurveTo(wx + winW, wy, wx + winW, wy + winW * 0.35);
      g.lineTo(wx + winW, wy + winH);
      g.closePath();
      g.fill();

      // Stone central mullion & leaded transoms
      g.fillStyle = '#c8bfb0';
      g.fillRect(cx - 2, wy - 4, 4, winH + 4);
      g.fillStyle = '#22262b';
      for (let t = 1; t <= 3; t++) {
        g.fillRect(wx, wy + (winH * t) / 4, winW, 2);
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeBrickStorefrontTexture() {
  const W = 512;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');

  // Warm Ithaca Collegetown red-brown brick
  g.fillStyle = '#7e372c';
  g.fillRect(0, 0, W, H);
  const bTones = ['#7c3429', '#8b3e30', '#6f2e24', '#944536'];
  for (let y = 0; y < H; y += 10) {
    const off = ((y / 10) & 1) * 14;
    for (let x = -16; x < W + 16; x += 28) {
      g.fillStyle = bTones[Math.abs((x * 3 + y * 7) | 0) % bTones.length];
      g.fillRect(x + off + 1, y + 1, 25, 8);
    }
    g.fillStyle = 'rgba(225, 214, 198, 0.16)';
    g.fillRect(0, y, W, 1);
  }

  // Limestone upper cornice & mid-floor stringcourse
  g.fillStyle = '#d8d0c2';
  g.fillRect(0, 0, W, 18);
  g.fillStyle = '#b9b0a1';
  g.fillRect(0, 18, W, 5);
  g.fillStyle = '#d4ccbe';
  g.fillRect(0, 245, W, 14);

  // Upper floor Collegetown apartment sash windows (4 bays)
  for (let i = 0; i < 4; i++) {
    const wx = 32 + i * 120;
    const wy = 56;
    const ww = 72;
    const wh = 132;
    g.fillStyle = '#d9d1c3';
    g.fillRect(wx - 6, wy - 10, ww + 12, 12); // lintel
    g.fillRect(wx - 6, wy + wh, ww + 12, 9); // sill
    g.fillStyle = '#1b2128';
    g.fillRect(wx - 3, wy - 2, ww + 6, wh + 4);
    const grad = g.createLinearGradient(wx, wy, wx, wy + wh);
    grad.addColorStop(0, i % 2 === 0 ? '#5c4a32' : '#263847');
    grad.addColorStop(1, i % 2 === 0 ? '#e3bd74' : '#405d75');
    g.fillStyle = grad;
    g.fillRect(wx, wy, ww, wh);
    g.fillStyle = '#e7e4dc';
    g.fillRect(wx, wy + wh * 0.48, ww, 4);
    g.fillRect(wx + ww * 0.48, wy, 3, wh);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildRegion(ctx) {
  const group = new THREE.Group();
  group.name = 'west-campus-collegetown';
  const anchors = {};
  const getH = (x, z) => ctx.getHeight(x, z);

  // Shared Cornell architectural material palette (reused across meshes for optimal batching)
  const mat = {
    carnelian: new THREE.MeshStandardMaterial({ color: '#B31B1B', roughness: 0.46, metalness: 0.12 }),
    carnelianDark: new THREE.MeshStandardMaterial({ color: '#7d1313', roughness: 0.56, metalness: 0.1 }),
    darkMetal: new THREE.MeshStandardMaterial({ color: '#1b1e24', roughness: 0.48, metalness: 0.55 }),
    charcoal: new THREE.MeshStandardMaterial({ color: '#262930', roughness: 0.72, metalness: 0.2 }),
    white: new THREE.MeshStandardMaterial({ color: '#f2f1ed', roughness: 0.52 }),
    limestone: new THREE.MeshStandardMaterial({ color: '#cfc7b8', roughness: 0.78 }),
    vermontMarble: new THREE.MeshStandardMaterial({ color: '#e4e2dc', roughness: 0.56 }),
    medinaStone: new THREE.MeshStandardMaterial({ color: '#c5b296', roughness: 0.8 }),
    stirlingTeal: new THREE.MeshStandardMaterial({ color: '#2e7d6b', roughness: 0.44, metalness: 0.42 }),
    warmGold: new THREE.MeshStandardMaterial({ color: '#e2b640', roughness: 0.65 }),
    bluestone: new THREE.MeshStandardMaterial({ color: '#6b7075', roughness: 0.86 }),
    llenroc: new THREE.MeshStandardMaterial({ color: '#868074', roughness: 0.88 }),
    shale: new THREE.MeshStandardMaterial({ color: '#4d5054', roughness: 0.92 }),
    brick: new THREE.MeshStandardMaterial({ color: '#84392e', roughness: 0.84 }),
    slateRoof: new THREE.MeshStandardMaterial({ color: '#333a44', roughness: 0.68, metalness: 0.14 }),
    wood: new THREE.MeshStandardMaterial({ color: '#614127', roughness: 0.85 }),
    walnut: new THREE.MeshStandardMaterial({ color: '#3c2718', roughness: 0.8 }),
    bronze: new THREE.MeshStandardMaterial({ color: '#8a6b38', roughness: 0.38, metalness: 0.68 }),
    gold: new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.28, metalness: 0.75 }),
    steel: new THREE.MeshStandardMaterial({ color: '#adb4bf', roughness: 0.32, metalness: 0.76 }),
    concrete: new THREE.MeshStandardMaterial({ color: '#bcbab2', roughness: 0.86 }),
    pineLight: new THREE.MeshStandardMaterial({ color: '#2b5938', roughness: 0.88 }),
    pineDark: new THREE.MeshStandardMaterial({ color: '#1d4029', roughness: 0.9 }),
    boxwood: new THREE.MeshStandardMaterial({ color: '#346338', roughness: 0.88 }),
    glassDark: new THREE.MeshStandardMaterial({ color: '#294052', roughness: 0.18, metalness: 0.42 }),
    warmGlow: new THREE.MeshStandardMaterial({
      color: '#ffe4a8',
      emissive: '#ffb84d',
      emissiveIntensity: 0.85,
      roughness: 0.25,
    }),
    lampGlobe: new THREE.MeshStandardMaterial({
      color: '#fff6de',
      emissive: '#ffd27a',
      emissiveIntensity: 1.05,
      roughness: 0.2,
    }),
  };

  const gothicFacadeMat = new THREE.MeshStandardMaterial({
    map: makeLlenrocGothicTexture(3, 5),
    roughness: 0.86,
  });
  const brickStoreMat = new THREE.MeshStandardMaterial({
    map: makeBrickStorefrontTexture(),
    roughness: 0.84,
  });

  // Reusable grounded helpers (all sink foundations/trunks into sloped terrain so zero corners float)
  function addEvergreenPine(parent, x, z, height = 11.5, radius = 2.8) {
    const y = getH(x, z);
    const tree = new THREE.Group();
    tree.position.set(x, y, z);

    const trunkH = height * 0.34 + 2.2;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.08, radius * 0.15, trunkH, 7),
      mat.walnut
    );
    trunk.position.y = trunkH * 0.5 - 2.2;
    trunk.castShadow = true;
    tree.add(trunk);

    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const r = radius * (1.0 - t * 0.56);
      const h = height * (0.34 - t * 0.04);
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(r, h, 8),
        i % 2 === 0 ? mat.pineDark : mat.pineLight
      );
      cone.position.y = height * (0.24 + t * 0.52);
      cone.rotation.y = i * 0.65;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tree.add(cone);
    }
    parent.add(tree);
  }

  function addCampusLamppost(parent, x, z, height = 3.9, worldGrounded = true) {
    const lamp = new THREE.Group();
    lamp.position.set(x, worldGrounded ? getH(x, z) : 0, z);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.4, 8), mat.darkMetal);
    plinth.position.y = -0.3;
    lamp.add(plinth);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, height, 8), mat.darkMetal);
    shaft.position.y = height * 0.5;
    shaft.castShadow = true;
    lamp.add(shaft);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.2, 8), mat.darkMetal);
    collar.position.y = height;
    lamp.add(collar);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), mat.lampGlobe);
    globe.position.y = height + 0.28;
    lamp.add(globe);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.22, 8), mat.darkMetal);
    cap.position.y = height + 0.56;
    lamp.add(cap);

    parent.add(lamp);
  }

  function addCampusBench(parent, x, z, rotY = 0, withPad = true) {
    const y = getH(x, z);
    const bench = new THREE.Group();
    bench.position.set(x, y, z);
    bench.rotation.y = rotY;

    if (withPad) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 3.6), mat.bluestone);
      pad.position.y = -0.68;
      pad.receiveShadow = true;
      bench.add(pad);
    }

    // Slatted hardwood seat & contoured backrest
    for (const sx of [-0.18, 0.0, 0.18]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.06, 2.8), mat.wood);
      slat.position.set(sx, 0.48, 0);
      slat.castShadow = true;
      bench.add(slat);
    }
    for (const by of [0.72, 0.92]) {
      const backSlat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 2.8), mat.wood);
      backSlat.position.set(0.28, by, 0);
      backSlat.rotation.z = -0.14;
      backSlat.castShadow = true;
      bench.add(backSlat);
    }
    // Cast-iron legs & curved armrests
    for (const lz of [-1.15, 0, 1.15]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 0.08), mat.darkMetal);
      leg.position.set(0.02, 0.24, lz);
      bench.add(leg);
      if (lz !== 0) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.08), mat.darkMetal);
        arm.position.set(0.04, 0.68, lz);
        bench.add(arm);
      }
    }
    parent.add(bench);
  }

  function addBikeRack(parent, x, z, rotY = 0, loops = 3) {
    const rack = new THREE.Group();
    rack.position.set(x, getH(x, z), z);
    rack.rotation.y = rotY;

    const padW = loops * 0.85 + 0.8;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(padW, 1.2, 1.4), mat.concrete);
    pad.position.y = -0.58;
    pad.receiveShadow = true;
    rack.add(pad);

    for (let i = 0; i < loops; i++) {
      const lx = -((loops - 1) * 0.425) + i * 0.85;
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.032, 6, 12, Math.PI),
        mat.darkMetal
      );
      arch.position.set(lx, 0.56, 0);
      arch.rotation.y = Math.PI / 2;
      rack.add(arch);
      for (const lz of [-0.32, 0.32]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.58, 6), mat.darkMetal);
        post.position.set(lx, 0.28, lz);
        rack.add(post);
      }
    }
    parent.add(rack);
  }

  function addStonePlanter(parent, x, z, rotY = 0) {
    const p = new THREE.Group();
    p.position.set(x, getH(x, z), z);
    p.rotation.y = rotY;

    const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.6, 1.5), mat.limestone);
    box.position.y = -0.15;
    box.castShadow = true;
    box.receiveShadow = true;
    p.add(box);

    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 1.66), mat.limestone);
    rim.position.y = 0.68;
    p.add(rim);

    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 1), mat.boxwood);
    shrub.scale.set(1.15, 0.82, 1.15);
    shrub.position.y = 0.96;
    shrub.castShadow = true;
    p.add(shrub);

    parent.add(p);
  }

  function addCornellSign(parent, x, z, rotY, label) {
    const s = new THREE.Group();
    s.position.set(x, getH(x, z), z);
    s.rotation.y = rotY;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.6, 0.6), mat.limestone);
    plinth.position.y = -0.4;
    s.add(plinth);

    for (const px of [-1.15, 1.15]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.55, 0.18), mat.walnut);
      post.position.set(px, 1.05, 0);
      post.castShadow = true;
      s.add(post);
    }

    const tex = ctx.makeSignTexture(label, '#2c1e14', '#f4efe4', 512, 110);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.72, 0.12),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })
    );
    board.position.set(0, 1.32, 0);
    board.castShadow = true;
    s.add(board);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.24), mat.limestone);
    cap.position.set(0, 1.74, 0);
    s.add(cap);

    parent.add(s);
  }

  // =========================================================================
  // 1. LIBE SLOPE, SLOPE DAY FESTIVAL STAGE & RIM OVERLOOK
  // =========================================================================
  {
    const sx = -215;
    const sz = 85;
    const sy = getH(sx, sz);
    const stage = new THREE.Group();
    stage.position.set(sx, sy, sz);
    stage.rotation.y = Math.PI / 2; // Faces uphill east toward Libe Slope

    // Deeply grounded stage foundation skirt (sunk 3.5m so downhill edge never floats on Libe Slope)
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(21.4, 5.2, 12.2), mat.charcoal);
    skirt.position.y = -1.6;
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    stage.add(skirt);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(21.8, 0.45, 12.6), mat.darkMetal);
    deck.position.y = 1.15;
    deck.castShadow = true;
    deck.receiveShadow = true;
    stage.add(deck);

    // Stage apron edge trim in Carnelian Red
    const apronTrim = new THREE.Mesh(new THREE.BoxGeometry(21.9, 0.28, 0.22), mat.carnelian);
    apronTrim.position.set(0, 1.05, 6.32);
    stage.add(apronTrim);

    // Grounded front access stairs (east side facing Libe Slope) + black metal handrails
    for (let st = 0; st < 3; st++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.36, 0.55), mat.bluestone);
      step.position.set(7.6, 0.25 + st * 0.32, 7.6 - st * 0.48);
      stage.add(step);
    }
    for (const hx of [5.95, 9.25]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.75), mat.darkMetal);
      rail.position.set(hx, 1.38, 7.15);
      rail.rotation.x = 0.55;
      stage.add(rail);
    }

    // Back acoustic backdrop wall + pitched black festival canopy roof
    const backdrop = new THREE.Mesh(new THREE.BoxGeometry(19.2, 8.8, 0.35), mat.charcoal);
    backdrop.position.set(0, 5.7, -5.6);
    backdrop.castShadow = true;
    stage.add(backdrop);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(21.6, 0.42, 12.4), mat.darkMetal);
    canopy.position.set(0, 11.4, -0.2);
    canopy.rotation.x = -0.06;
    canopy.castShadow = true;
    stage.add(canopy);

    // Four aluminum truss towers + diagonal cross-braces + dual speaker stacks
    for (const tx of [-9.8, 9.8]) {
      for (const tz of [-5.2, 4.8]) {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.75, 10.4, 0.75), mat.steel);
        col.position.set(tx, 6.4, tz);
        col.castShadow = true;
        stage.add(col);
      }
      const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 10.4), mat.steel);
      sideBeam.position.set(tx, 11.0, -0.2);
      stage.add(sideBeam);

      // Line-array speaker wing
      const spk = new THREE.Mesh(new THREE.BoxGeometry(2.1, 5.4, 1.7), mat.charcoal);
      spk.position.set(tx * 1.15, 5.4, 3.6);
      spk.castShadow = true;
      stage.add(spk);
      const redBand = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.38, 1.78), mat.carnelian);
      redBand.position.set(tx * 1.15, 8.1, 3.6);
      stage.add(redBand);
    }

    // Stage floor monitor wedges
    for (const mx of [-5.5, -1.8, 1.8, 5.5]) {
      const mon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.72), mat.darkMetal);
      mon.position.set(mx, 1.56, 4.8);
      mon.rotation.x = -0.35;
      stage.add(mon);
    }

    // Backlit proscenium header banner
    const headerTex = ctx.makeSignTexture('SLOPE DAY · CORNELL', '#B31B1B', '#FFFFFF', 512, 110);
    const header = new THREE.Mesh(
      new THREE.BoxGeometry(20.4, 2.4, 0.6),
      new THREE.MeshStandardMaterial({ map: headerTex, emissive: '#b31b1b', emissiveIntensity: 0.48 })
    );
    header.position.set(0, 11.8, 4.95);
    stage.add(header);

    // Animated emissive stage wash globes (no dynamic PointLight for crisp performance)
    const lights = [];
    for (let i = 0; i < 7; i++) {
      const isRed = i % 2 === 0;
      const lm = new THREE.MeshStandardMaterial({
        color: isRed ? '#ef3340' : '#fff5df',
        emissive: isRed ? '#ef3340' : '#ffcf70',
        emissiveIntensity: 0.9,
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 8), lm);
      bulb.position.set(-7.2 + i * 2.4, 10.35, 4.9);
      stage.add(bulb);
      lights.push(lm);
    }

    ctx.animatables.push({
      update(t) {
        lights.forEach((m, i) => {
          m.emissiveIntensity = 0.55 + 0.45 * Math.sin(t * 4.2 + i * 1.15);
        });
      },
    });
    group.add(stage);

    // Evergreen White Pines & Norway Spruces framing the north & south flanks of Libe Slope
    // (Leaves the central sweeping hillside vista toward Cayuga Lake & West Campus open)
    const slopePines = [
      // North flank (z = 12..36)
      [-132, 16, 13.5, 3.2],
      [-148, 22, 12.0, 2.9],
      [-166, 14, 14.5, 3.4],
      [-186, 26, 11.5, 2.7],
      [-205, 18, 13.0, 3.0],
      [-224, 30, 12.5, 2.9],
      // South flank (z = 112..148)
      [-128, 118, 13.0, 3.1],
      [-144, 128, 14.0, 3.3],
      [-162, 116, 11.8, 2.8],
      [-178, 134, 13.2, 3.1],
      [-196, 122, 12.4, 2.9],
      [-214, 138, 14.2, 3.3],
      // Rim accent pines framing the overlook
      [-116, 36, 12.5, 2.9],
      [-116, 108, 13.0, 3.0],
    ];
    for (const [px, pz, ph, pr] of slopePines) {
      addEvergreenPine(group, px, pz, ph, pr);
    }

    // Libe Slope Rim Sunset Overlook (x = -112, z = 48..96): grounded benches, lamps, sign
    for (let i = 0; i < 5; i++) {
      addCampusBench(group, -112, 48 + i * 12, 0, true);
    }
    for (const lz of [42, 72, 102]) {
      addCampusLamppost(group, -111.2, lz, 3.8, true);
    }
    addCornellSign(group, -111.5, 38.5, Math.PI / 2, 'LIBE SLOPE · OVERLOOK');

    anchors.libeSlope = new THREE.Vector3(-155, getH(-155, 65) + 1.5, 65);
  }

  // =========================================================================
  // 2. BAKER FLAGPOLE MEMORIAL PLAZA (x = -265, z = -35)
  //    Radius kept <= 3.1m so plaza stays clear of Founders Hall (x_max = -268.9)
  // =========================================================================
  {
    const fx = -265;
    const fz = -35;
    const fy = getH(fx, fz);
    const poleGroup = new THREE.Group();
    poleGroup.position.set(fx, fy, fz);

    // Circular bluestone plaza & 2 stepped Indiana limestone plinth tiers (sunk 1.4m into slope)
    const apron = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.25, 1.5, 16), mat.bluestone);
    apron.position.y = -0.68;
    apron.receiveShadow = true;
    poleGroup.add(apron);

    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.35, 0.34, 8), mat.limestone);
    step1.position.y = 0.24;
    step1.castShadow = true;
    step1.receiveShadow = true;
    poleGroup.add(step1);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.65, 1.45, 8), mat.llenroc);
    base.position.y = 1.12;
    base.castShadow = true;
    poleGroup.add(base);

    const baseCap = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 0.2, 8), mat.limestone);
    baseCap.position.y = 1.92;
    poleGroup.add(baseCap);

    // Bronze dedication plaque facing east toward West Ave
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.85), mat.bronze);
    plaque.position.set(1.52, 1.15, 0);
    poleGroup.add(plaque);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.23, 21.5, 10), mat.white);
    mast.position.y = 12.6;
    mast.castShadow = true;
    poleGroup.add(mast);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 10), mat.gold);
    finial.position.y = 23.5;
    poleGroup.add(finial);

    const flagTex = ctx.makeSignTexture('CORNELL', '#B31B1B', '#FFFFFF', 256, 128);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 2.6, 6, 1),
      new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide })
    );
    flag.position.set(2.3, 21.4, 0);
    poleGroup.add(flag);

    ctx.animatables.push({
      update(t) {
        flag.rotation.y = Math.sin(t * 2.4) * 0.22;
      },
    });
    group.add(poleGroup);
  }

  // =========================================================================
  // 3. BAKER TOWER & CORNELL WAR MEMORIAL CLOISTER ARCHWAY (x = -288, z = -101.3)
  //    Core 14x29x14 shaft stays strictly inside sector_sv_039's N/W/E cladding (±0.28m)
  //    while enriching the south face, turrets, and rebuilding the War Memorial Arch!
  // =========================================================================
  {
    const bx = -288;
    const bz = -101.3;
    const by = getH(bx, bz);
    const baker = new THREE.Group();
    baker.position.set(bx, by, bz);

    // Core Collegiate Gothic tower with Llenroc masonry + leaded lancet window texture
    const tower = new THREE.Mesh(new THREE.BoxGeometry(14, 29, 14), gothicFacadeMat);
    tower.position.y = 12.5;
    tower.castShadow = true;
    tower.receiveShadow = true;
    baker.add(tower);

    // South-face crenellated Gothic parapet battlements + limestone stringcourses
    // (North/West/East faces are clad by sector_sv_039; south face z=+7.0 is ours to detail!)
    for (const sy of [8.5, 17.5, 26.8]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(14.3, 0.42, 0.35), mat.limestone);
      band.position.set(0, sy, 7.05);
      baker.add(band);
    }
    for (let mx = -6.0; mx <= 6.0; mx += 2.4) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.8, 0.85), mat.llenroc);
      merlon.position.set(mx, 27.6, 6.85);
      baker.add(merlon);
      const mCap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.98), mat.limestone);
      mCap.position.set(mx, 28.6, 6.85);
      baker.add(mCap);
    }

    // Four octagonal Gothic corner turrets with limestone stringcourses & steep slate spires
    for (const cx of [-6.8, 6.8]) {
      for (const cz of [-6.8, 6.8]) {
        const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.72, 32, 8), mat.llenroc);
        turret.position.set(cx, 14, cz);
        turret.castShadow = true;
        baker.add(turret);

        for (const ringY of [10, 20, 29.6]) {
          const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.36, 8), mat.limestone);
          ring.position.set(cx, ringY, cz);
          baker.add(ring);
        }

        const spire = new THREE.Mesh(new THREE.ConeGeometry(1.85, 4.4, 8), mat.slateRoof);
        spire.position.set(cx, 32.1, cz);
        spire.castShadow = true;
        baker.add(spire);

        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), mat.bronze);
        finial.position.set(cx, 34.4, cz);
        baker.add(finial);
      }
    }

    // WAR MEMORIAL CLOISTER ARCHWAY (connecting east/south along z = +14 local)
    // Authentic Collegiate Gothic triple-bay cloister arcade with pointed arches & battlements
    const archGroup = new THREE.Group();
    archGroup.position.set(14, 0, 14);
    baker.add(archGroup);

    // Upper Llenroc spandrel wall & moulded Indiana limestone cornice (clean masonry, no squished windows)
    const upperWall = new THREE.Mesh(new THREE.BoxGeometry(24.6, 4.2, 5.8), mat.llenroc);
    upperWall.position.set(0, 11.4, 0);
    upperWall.castShadow = true;
    upperWall.receiveShadow = true;
    archGroup.add(upperWall);

    // Recessed limestone Gothic blind-tracery frieze panels flanking the War Memorial tablet
    for (const fx of [-8.4, -6.2, 6.2, 8.4]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.25), mat.limestone);
      panel.position.set(fx, 11.4, 2.92);
      archGroup.add(panel);
      const recess = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.8, 0.12), mat.shale);
      recess.position.set(fx, 11.4, 3.0);
      archGroup.add(recess);
    }

    for (const cy of [9.25, 13.55]) {
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(25.2, 0.42, 6.3), mat.limestone);
      cornice.position.set(0, cy, 0);
      archGroup.add(cornice);
    }

    // Crenellated Gothic battlements along top of War Memorial arcade
    for (let mx = -11.4; mx <= 11.5; mx += 2.28) {
      for (const mz of [-2.65, 2.65]) {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.35, 0.65), mat.llenroc);
        merlon.position.set(mx, 14.4, mz);
        archGroup.add(merlon);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.18, 0.78), mat.limestone);
        cap.position.set(mx, 15.16, mz);
        archGroup.add(cap);
      }
    }

    // Four grounded Llenroc piers with stepped Gothic buttresses (sunk 4m below local y=0)
    const pierXs = [-10.6, -4.0, 4.0, 10.6];
    for (let i = 0; i < pierXs.length; i++) {
      const px = pierXs[i];
      const isOuter = i === 0 || i === pierXs.length - 1;
      const pw = isOuter ? 3.4 : 2.1;
      const pier = new THREE.Mesh(new THREE.BoxGeometry(pw, 13.6, 6.0), mat.llenroc);
      pier.position.set(px, 2.7, 0);
      pier.castShadow = true;
      pier.receiveShadow = true;
      archGroup.add(pier);

      // Stepped Gothic buttresses on north & south faces of each pier
      for (const bzSide of [-3.35, 3.35]) {
        const buttLow = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.62, 7.6, 0.9), mat.llenroc);
        buttLow.position.set(px, 0.6, bzSide);
        archGroup.add(buttLow);
        const weather = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.68, 0.3, 1.05), mat.limestone);
        weather.position.set(px, 4.5, bzSide);
        archGroup.add(weather);
        const buttHi = new THREE.Mesh(new THREE.BoxGeometry(pw * 0.48, 5.2, 0.6), mat.llenroc);
        buttHi.position.set(px, 7.2, bzSide * 0.92);
        archGroup.add(buttHi);
      }

      // Limestone pier impost capital
      const cap = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.32, 0.38, 6.35), mat.limestone);
      cap.position.set(px, 6.1, 0);
      archGroup.add(cap);
    }

    // Three Gothic limestone arch rings + hanging bronze cloister lanterns
    const bays = [
      { cx: -7.3, r: 2.35 },
      { cx: 0.0, r: 3.15 }, // wide central War Memorial passage
      { cx: 7.3, r: 2.35 },
    ];
    for (const bay of bays) {
      for (const az of [-2.95, 2.95]) {
        const archRing = new THREE.Mesh(
          new THREE.TorusGeometry(bay.r, 0.32, 8, 16, Math.PI),
          mat.limestone
        );
        archRing.position.set(bay.cx, 6.1, az);
        archGroup.add(archRing);
      }
      // Hanging emissive Gothic bronze lantern inside each bay
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 5), mat.darkMetal);
      chain.position.set(bay.cx, 8.6, 0);
      archGroup.add(chain);
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.5, 6), mat.lampGlobe);
      lantern.position.set(bay.cx, 7.75, 0);
      archGroup.add(lantern);
    }

    // WWI War Memorial bronze inscription tablet centered above the main arch
    const wmTex = ctx.makeSignTexture('CORNELL WAR MEMORIAL · 1917–1918', '#2a241b', '#e6d3a3', 512, 88);
    const wmPlaque = new THREE.Mesh(
      new THREE.BoxGeometry(8.4, 1.3, 0.22),
      new THREE.MeshStandardMaterial({ map: wmTex, roughness: 0.45, metalness: 0.35 })
    );
    wmPlaque.position.set(0, 11.4, 2.98);
    archGroup.add(wmPlaque);

    // Bluestone passage paving & entry steps under the central War Memorial arch
    const passagePad = new THREE.Mesh(new THREE.BoxGeometry(24.0, 2.8, 7.4), mat.bluestone);
    passagePad.position.set(0, -1.55, 0);
    passagePad.receiveShadow = true;
    archGroup.add(passagePad);

    group.add(baker);
  }

  // =========================================================================
  // 4. WEST CAMPUS HOUSES ENTRANCE PLAZAS & STREETSCAPE
  //    (Alice Cook, Carl Becker, Flora Rose, Hans Bethe, William Keeton, Noyes)
  //    All coordinates verified 100% clear of OSM building footprints!
  // =========================================================================
  {
    const westHouses = [
      { name: 'ALICE COOK HOUSE', x: -372, z: -98, rotY: Math.PI / 2 },
      { name: 'CARL BECKER HOUSE', x: -352, z: -32, rotY: Math.PI / 2 },
      { name: 'FLORA ROSE HOUSE', x: -304, z: 12, rotY: Math.PI / 2 },
      { name: 'HANS BETHE HOUSE', x: -325, z: 148, rotY: 0 },
      { name: 'WILLIAM KEETON HOUSE', x: -356, z: 136, rotY: Math.PI / 2 },
      { name: 'NOYES COMMUNITY CENTER', x: -308, z: 175, rotY: -Math.PI / 2 },
    ];

    for (const h of westHouses) {
      const hy = getH(h.x, h.z);
      const plaza = new THREE.Group();
      plaza.position.set(h.x, hy, h.z);
      plaza.rotation.y = h.rotY;

      // Grounded bluestone entrance stoop + 3 granite steps + black steel handrails
      const landing = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.2, 3.0), mat.bluestone);
      landing.position.set(0, -0.82, -0.4);
      landing.receiveShadow = true;
      plaza.add(landing);

      for (let st = 0; st < 3; st++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.24, 0.42), mat.limestone);
        step.position.set(0, 0.24 - st * 0.14, 1.25 + st * 0.4);
        step.receiveShadow = true;
        plaza.add(step);
      }
      for (const rx of [-1.85, 1.85]) {
        for (const rz of [1.15, 2.25]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.92, 6), mat.darkMetal);
          post.position.set(rx, 0.48, rz);
          plaza.add(post);
        }
        const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.22), mat.darkMetal);
        handrail.position.set(rx, 0.94, 1.7);
        handrail.rotation.x = 0.24;
        plaza.add(handrail);
      }

      group.add(plaza);

      // Compute world-offset positions for sign, bike rack, bench, planters, and lamp
      const cosR = Math.cos(h.rotY);
      const sinR = Math.sin(h.rotY);
      const toWorld = (lx, lz) => [h.x + lx * cosR + lz * sinR, h.z - lx * sinR + lz * cosR];

      const [sx, sz] = toWorld(-3.2, 2.6);
      addCornellSign(group, sx, sz, h.rotY, h.name);

      const [bx, bz] = toWorld(3.4, 2.4);
      addBikeRack(group, bx, bz, h.rotY, 3);

      const [px1, pz1] = toWorld(-2.4, 0.8);
      const [px2, pz2] = toWorld(2.4, 0.8);
      addStonePlanter(group, px1, pz1, h.rotY);
      addStonePlanter(group, px2, pz2, h.rotY);

      const [lx, lz] = toWorld(3.0, -1.2);
      addCampusLamppost(group, lx, lz, 3.8, true);
    }
  }

  // =========================================================================
  // 5. HOT TRUCK LEGACY TRIBUTE (x = -310, z = 146, West Campus Open Plaza)
  //    Clear of Hans Bethe House, Bethe stoop/bike rack, and West Campus roadway!
  // =========================================================================
  {
    const hx = -310;
    const hz = 146;
    const hy = getH(hx, hz);
    const truck = new THREE.Group();
    truck.position.set(hx, hy, hz);
    truck.rotation.y = 0.25;

    // Grounded concrete pad so all 4 wheels sit flush with zero floating
    const pad = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.4, 5.2), mat.concrete);
    pad.position.y = -0.68;
    pad.receiveShadow = true;
    truck.add(pad);

    // Main stainless step-van body + front cab nose
    const body = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.65, 2.45), mat.steel);
    body.position.set(-0.6, 1.82, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    truck.add(body);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.1, 2.32), mat.steel);
    cab.position.set(2.85, 1.55, 0);
    cab.castShadow = true;
    truck.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 2.02), mat.glassDark);
    windshield.position.set(3.7, 1.98, 0);
    windshield.rotation.z = -0.18;
    truck.add(windshield);

    // Iconic Carnelian Red racing stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(7.35, 0.48, 2.52), mat.carnelian);
    stripe.position.set(0.08, 1.32, 0);
    truck.add(stripe);

    // Warm glowing serving window + propped-open Carnelian awning + stainless counter shelf
    const serveWin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 0.16), mat.warmGlow);
    serveWin.position.set(-0.5, 2.05, 1.2);
    truck.add(serveWin);

    const awning = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 1.05), mat.carnelian);
    awning.position.set(-0.5, 2.75, 1.68);
    awning.rotation.x = 0.36;
    truck.add(awning);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.1, 0.42), mat.steel);
    counter.position.set(-0.5, 1.48, 1.42);
    truck.add(counter);

    // Headlights (emissive warm)
    for (const lz of [-0.82, 0.82]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 8), mat.lampGlobe);
      hl.rotation.z = Math.PI / 2;
      hl.position.set(3.74, 1.05, lz);
      truck.add(hl);
    }

    // Rooftop illuminated marquee sign
    const signTex = ctx.makeSignTexture('HOT TRUCK · PMP · MBC', '#111111', '#EF3340', 512, 96);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.92, 0.28),
      new THREE.MeshStandardMaterial({ map: signTex, emissive: '#b31b1b', emissiveIntensity: 0.48 })
    );
    sign.position.set(-0.5, 3.62, 0);
    truck.add(sign);

    // Wheels with silver hubcaps
    for (const wx of [-2.3, 2.35]) {
      for (const wz of [-1.24, 1.24]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.34, 12), mat.charcoal);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.48, wz);
        truck.add(wheel);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 10), mat.steel);
        hub.rotation.x = Math.PI / 2;
        hub.position.set(wx, 0.48, wz);
        truck.add(hub);
      }
    }

    group.add(truck);
    addCampusBench(group, hx - 1.2, hz + 4.4, Math.PI / 2, true);
  }

  // =========================================================================
  // 6. CASCADILLA GORGE STONE ARCH FOOTBRIDGE & WATERFALL (x = -115, z = 550)
  //    Properly spans gorge rims with deep shale abutments & animated waterfall!
  // =========================================================================
  {
    const gx = -115;
    const gz = 550;
    const hNorth = getH(gx, gz - 16);
    const hSouth = getH(gx, gz + 16);
    const deckY = Math.max(hNorth, hSouth) - 0.5;
    const gorgeBottom = getH(gx, gz - 5);

    const gorge = new THREE.Group();
    gorge.position.set(gx, deckY, gz);

    // Bluestone roadway/footbridge deck spanning 34m across Cascadilla Gorge
    const deck = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.4, 34), mat.bluestone);
    deck.position.y = -0.2;
    deck.castShadow = true;
    deck.receiveShadow = true;
    gorge.add(deck);

    // Deep Ithaca shale abutments sunk 18m into both gorge walls (zero floating)
    for (const az of [-15.2, 15.2]) {
      const abut = new THREE.Mesh(new THREE.BoxGeometry(9.4, 22, 5.2), mat.shale);
      abut.position.set(0, -11.2, az);
      abut.castShadow = true;
      abut.receiveShadow = true;
      gorge.add(abut);

      // Stepped Llenroc stone gateway piers & limestone caps framing both bridge approaches
      const dir = az > 0 ? 1 : -1;
      for (const px of [-4.22, 4.22]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.55, 1.18), mat.llenroc);
        pier.position.set(px, 0.85, az + dir * 2.1);
        pier.castShadow = true;
        gorge.add(pier);
        const pCap = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.24, 1.38), mat.limestone);
        pCap.position.set(px, 2.22, az + dir * 2.1);
        gorge.add(pCap);
      }
    }

    // Open hollow stone arch ribs spanning between gorge abutments (clear sightline through arch to waterfall)
    for (const ribX of [-3.4, 0, 3.4]) {
      const archRib = new THREE.Mesh(
        new THREE.TorusGeometry(11.6, 0.85, 8, 22, Math.PI),
        mat.llenroc
      );
      archRib.rotation.y = Math.PI / 2;
      archRib.position.set(ribX, -12.4, 0);
      archRib.castShadow = true;
      gorge.add(archRib);
    }

    // Spandrel stone haunch walls anchoring arch shoulders to the bridge deck
    for (const sz of [-12.2, 12.2]) {
      const haunch = new THREE.Mesh(new THREE.BoxGeometry(8.2, 5.6, 5.4), mat.llenroc);
      haunch.position.set(0, -3.5, sz);
      haunch.castShadow = true;
      gorge.add(haunch);
    }

    for (const rx of [-4.22, 4.22]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(11.8, 0.42, 8, 22, Math.PI),
        mat.limestone
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.set(rx, -12.4, 0);
      gorge.add(ring);

      // Llenroc stone parapet walls with Indiana limestone coping & iron top rail
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.15, 34.4), mat.llenroc);
      parapet.position.set(rx, 1.05, 0);
      parapet.castShadow = true;
      gorge.add(parapet);

      const coping = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.18, 34.8), mat.limestone);
      coping.position.set(rx, 1.68, 0);
      gorge.add(coping);

      const ironRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 34.4), mat.darkMetal);
      ironRail.position.set(rx, 2.08, 0);
      gorge.add(ironRail);
    }

    // Six historic Cornell bridge parapet globe lamps (emissive, zero PointLight)
    for (const lz of [-11, 0, 11]) {
      for (const lx of [-4.22, 4.22]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 2.6, 7), mat.darkMetal);
        post.position.set(lx, 3.0, lz);
        gorge.add(post);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), mat.lampGlobe);
        globe.position.set(lx, 4.42, lz);
        gorge.add(globe);
      }
    }

    // Multi-tiered Animated Cascadilla Gorge Waterfall & Plunge Pool below the bridge
    const fallsMat = new THREE.MeshStandardMaterial({
      color: '#bfe8ff',
      emissive: '#428ab8',
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    });
    const foamMat = new THREE.MeshStandardMaterial({
      color: '#f2fbff',
      emissive: '#89c9e8',
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.78,
    });
    const poolMat = new THREE.MeshStandardMaterial({
      color: '#256c85',
      roughness: 0.2,
      metalness: 0.25,
      transparent: true,
      opacity: 0.88,
    });

    const fallBaseLocalY = gorgeBottom - deckY;
    const fallsMain = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 13.5), fallsMat);
    fallsMain.position.set(-10.5, fallBaseLocalY + 6.5, -4);
    fallsMain.rotation.y = Math.PI / 2;
    gorge.add(fallsMain);

    const fallsTier = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 7.5), fallsMat);
    fallsTier.position.set(-14.2, fallBaseLocalY + 3.2, -3.5);
    fallsTier.rotation.y = Math.PI / 2;
    gorge.add(fallsTier);

    const pool = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 8.2, 0.5, 16), poolMat);
    pool.position.set(-12.5, fallBaseLocalY + 0.1, -4);
    gorge.add(pool);

    const foam = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 5.2, 0.35, 14), foamMat);
    foam.position.set(-11.8, fallBaseLocalY + 0.32, -4);
    gorge.add(foam);

    ctx.animatables.push({
      update(t) {
        fallsMat.opacity = 0.7 + Math.sin(t * 5.8) * 0.12;
        foamMat.opacity = 0.62 + Math.cos(t * 4.6) * 0.16;
      },
    });
    group.add(gorge);

    // Eastern Hemlock conifers framing Cascadilla Gorge rims
    for (const [hx2, hz2, hh] of [
      [-126, 534, 12.5],
      [-104, 535, 13.2],
      [-128, 566, 11.8],
      [-103, 568, 12.8],
    ]) {
      addEvergreenPine(group, hx2, hz2, hh, 2.7);
    }
    // North gorge overlook trailhead sign & viewing bench
    addCornellSign(group, gx + 7.2, gz - 19.2, 0.15, 'CASCADILLA GORGE · FOOTBRIDGE');
    addCampusBench(group, gx - 7.8, gz - 19.5, -Math.PI / 2, true);
  }

  // =========================================================================
  // 7. COLLEGETOWN & COLLEGETOWN BAGELS (CTB) (x = -108, z = 663)
  //    Relocated cleanly out of Dryden Rd Garage onto open flat Collegetown lot
  //    beside Sheldon Court & Schwartz Center (zero building collisions!)
  // =========================================================================
  {
    const cx = -108;
    const cz = 663;
    const cy = getH(cx, cz);
    const ctb = new THREE.Group();
    ctb.position.set(cx, cy, cz);

    // Deep grounded foundation plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(15.6, 2.4, 12.8), mat.bluestone);
    plinth.position.y = -0.9;
    plinth.receiveShadow = true;
    ctb.add(plinth);

    // Two-story Ithaca brick Collegetown storefront building
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(15.2, 9.6, 12.4), brickStoreMat);
    bldg.position.y = 5.1;
    bldg.castShadow = true;
    bldg.receiveShadow = true;
    ctb.add(bldg);

    // Moulded Indiana limestone parapet cornice & flat gravel roof cap
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(15.9, 0.55, 13.1), mat.limestone);
    cornice.position.y = 10.1;
    cornice.castShadow = true;
    ctb.add(cornice);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.28, 12.0), mat.charcoal);
    roof.position.y = 10.4;
    ctb.add(roof);

    // Ground-floor storefront on north face (z = -6.2, facing outdoor patio & Schwartz Plaza)
    // Recessed entry door with 2 granite steps + black metal handrails
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.2, 0.45), mat.darkMetal);
    doorFrame.position.set(0, 1.9, -6.18);
    ctb.add(doorFrame);
    const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.75, 0.14), mat.warmGlow);
    doorGlass.position.set(0, 1.85, -6.08);
    ctb.add(doorGlass);

    for (let st = 0; st < 2; st++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 0.44), mat.limestone);
      step.position.set(0, 0.34 - st * 0.18, -6.62 - st * 0.44);
      ctb.add(step);
    }
    for (const rx of [-1.52, 1.52]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.05), mat.darkMetal);
      rail.position.set(rx, 1.02, -6.85);
      rail.rotation.x = -0.25;
      ctb.add(rail);
    }

    // Large warm-lit mullioned cafe display windows flanking the entrance
    for (const wx of [-4.4, 4.4]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.8, 0.28), mat.darkMetal);
      frame.position.set(wx, 2.05, -6.22);
      ctb.add(frame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.4, 0.12), mat.warmGlow);
      pane.position.set(wx, 2.05, -6.3);
      ctb.add(pane);
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.45, 0.16), mat.darkMetal);
      mullion.position.set(wx, 2.05, -6.32);
      ctb.add(mullion);
    }

    // Striped Carnelian-red & black sloped storefront awning
    const awning = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.16, 2.1), mat.carnelian);
    awning.position.set(0, 3.85, -7.15);
    awning.rotation.x = 0.28;
    awning.castShadow = true;
    ctb.add(awning);

    const valance = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.36, 0.08), mat.darkMetal);
    valance.position.set(0, 3.42, -8.14);
    ctb.add(valance);

    // Iconic illuminated CTB fascia sign above the awning
    const signTex = ctx.makeSignTexture('CTB · COLLEGETOWN BAGELS', '#0B0B0D', '#FFFFFF', 512, 96);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(13.6, 1.65, 0.35),
      new THREE.MeshStandardMaterial({ map: signTex, emissive: '#ef3340', emissiveIntensity: 0.42 })
    );
    sign.position.set(0, 5.15, -6.38);
    ctb.add(sign);

    // Bluestone-paved outdoor patio (north of storefront, z = -6.2..-13.2)
    const patio = new THREE.Mesh(new THREE.BoxGeometry(16.0, 1.4, 7.2), mat.bluestone);
    patio.position.set(0, -0.68, -9.8);
    patio.receiveShadow = true;
    ctb.add(patio);

    // Low wrought-iron patio perimeter rail
    for (const px of [-7.8, 7.8]) {
      const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.9, 6.8), mat.darkMetal);
      sideRail.position.set(px, 0.48, -9.8);
      ctb.add(sideRail);
    }

    // 4 Outdoor bistro tables with chairs & Cornell Red/Black octagonal patio umbrellas
    for (let i = 0; i < 4; i++) {
      const ux = -5.4 + i * 3.6;
      const uz = -10.4;

      // Cafe table pedestal & round top
      const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.08, 8), mat.darkMetal);
      tBase.position.set(ux, 0.06, uz);
      ctb.add(tBase);
      const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.07, 12), mat.wood);
      tTop.position.set(ux, 0.78, uz);
      tTop.castShadow = true;
      ctb.add(tTop);

      // Two bistro chairs flanking each table
      for (const chZ of [-0.95, 0.95]) {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.46), mat.darkMetal);
        seat.position.set(ux, 0.46, uz + chZ);
        ctb.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.06), mat.darkMetal);
        back.position.set(ux, 0.68, uz + chZ + (chZ > 0 ? 0.2 : -0.2));
        ctb.add(back);
      }

      // Patio umbrella
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.75, 6), mat.darkMetal);
      pole.position.set(ux, 1.4, uz);
      ctb.add(pole);
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(1.48, 0.62, 8),
        i % 2 === 0 ? mat.carnelian : mat.charcoal
      );
      canopy.position.set(ux, 2.86, uz);
      canopy.castShadow = true;
      ctb.add(canopy);
    }

    group.add(ctb);

    // Collegetown streetscape around CTB patio: brick/stone planters, bike racks, globe lamps
    addStonePlanter(group, cx - 7.4, cz - 13.4, 0);
    addStonePlanter(group, cx + 7.4, cz - 13.4, 0);
    addBikeRack(group, cx + 9.8, cz - 8.5, Math.PI / 2, 3);
    addCampusLamppost(group, cx - 8.4, cz - 13.8, 3.9, true);
    addCampusLamppost(group, cx + 8.4, cz - 13.8, 3.9, true);

    // College Ave & Dryden Rd Collegetown sidewalk streetscape (verified clear of all footprints)
    addCornellSign(group, -106.0, 673.6, 0, 'COLLEGETOWN · DRYDEN & COLLEGE');
    addCampusBench(group, -95.2, 673.5, Math.PI / 2, true);
    addBikeRack(group, -100.8, 673.6, 0, 3);
    addCampusLamppost(group, -91.5, 673.8, 3.9, true);
    addCampusBench(group, -58.2, 648.0, 0, true);
    addCampusLamppost(group, -58.0, 654.5, 3.9, true);
    addBikeRack(group, -58.4, 681.5, Math.PI / 2, 3);
    addStonePlanter(group, -58.4, 675.2, 0);

    anchors.collegetown = new THREE.Vector3(cx, cy + 1.5, cz - 10);
  }

  // =========================================================================
  // 8. MYRON TAYLOR HALL (CORNELL LAW SCHOOL) — GOTHIC BELL TOWER,
  //    CRENELLATED PURCELL COURTYARD & HUGHES HALL ENTRANCE
  // =========================================================================
  {
    const mtCorners = [
      [-69.2, 426.0], [-66.4, 450.2], [-70.4, 491.3],
      [-123.0, 493.6], [-127.7, 445.5], [-99.0, 450.3],
    ];
    let mtMaxH = -Infinity;
    for (const [px, pz] of mtCorners) mtMaxH = Math.max(mtMaxH, getH(px, pz));
    const mtEaveY = mtMaxH + 4 * 3.65; // matches campusBuilder 4-story Myron Taylor Hall

    // 8a. Iconic Collegiate Gothic Bell Tower ("Peace Tower") rising above Myron Taylor Hall
    const tx = -98.5;
    const tz = 466.5;
    const towerBaseY = mtMaxH - 2.0;
    const towerH = (mtEaveY - towerBaseY) + 18.5; // rises ~18.5m above eave (~33m total)
    const bellTower = new THREE.Group();
    bellTower.position.set(tx, towerBaseY, tz);

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(10.0, towerH, 10.0), gothicFacadeMat);
    shaft.position.y = towerH * 0.5;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    bellTower.add(shaft);

    // Four stepped Collegiate Gothic corner buttresses with Indiana limestone weatherings
    for (const bx of [-5.05, 5.05]) {
      for (const bz of [-5.05, 5.05]) {
        const butt = new THREE.Mesh(new THREE.BoxGeometry(1.45, towerH - 1.2, 1.45), mat.llenroc);
        butt.position.set(bx, (towerH - 1.2) * 0.5, bz);
        butt.castShadow = true;
        bellTower.add(butt);

        for (const wy of [towerH - 12.5, towerH - 6.5, towerH - 1.2]) {
          const wCap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.34, 1.7), mat.limestone);
          wCap.position.set(bx, wy, bz);
          bellTower.add(wCap);
        }

        // Tall Gothic corner pinnacle spire + bronze finial
        const pin = new THREE.Mesh(new THREE.ConeGeometry(0.72, 3.8, 4), mat.limestone);
        pin.rotation.y = Math.PI / 4;
        pin.position.set(bx, towerH + 2.8, bz);
        pin.castShadow = true;
        bellTower.add(pin);

        const fin = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), mat.bronze);
        fin.position.set(bx, towerH + 4.85, bz);
        bellTower.add(fin);
      }
    }

    // Horizontal Indiana limestone stringcourses & belfry cornice
    for (const sy of [towerH - 12.2, towerH - 6.2, towerH - 0.15]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.44, 10.7), mat.limestone);
      band.position.y = sy;
      bellTower.add(band);
    }

    // Paired recessed Gothic belfry lancet openings on all 4 faces
    const belfryY = towerH - 3.6;
    for (let side = 0; side < 4; side++) {
      const face = new THREE.Group();
      face.rotation.y = (side * Math.PI) / 2;
      for (const lx of [-1.85, 1.85]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 5.2, 0.32), mat.limestone);
        frame.position.set(lx, belfryY, 5.06);
        face.add(frame);

        const louver = new THREE.Mesh(new THREE.BoxGeometry(1.55, 4.5, 0.24), mat.charcoal);
        louver.position.set(lx, belfryY - 0.1, 5.14);
        face.add(louver);

        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.5, 0.28), mat.limestone);
        mullion.position.set(lx, belfryY - 0.1, 5.18);
        face.add(mullion);

        const glow = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 0.12), mat.warmGlow);
        glow.position.set(lx, belfryY + 1.25, 5.22);
        face.add(glow);
      }
      bellTower.add(face);
    }

    // Crenellated Gothic parapet battlements + recessed slate pyramidal cap
    for (let side = 0; side < 4; side++) {
      const batt = new THREE.Group();
      batt.rotation.y = (side * Math.PI) / 2;
      for (let mx = -3.4; mx <= 3.5; mx += 1.7) {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.55, 0.72), mat.llenroc);
        merlon.position.set(mx, towerH + 0.8, 4.72);
        batt.add(merlon);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 0.86), mat.limestone);
        cap.position.set(mx, towerH + 1.65, 4.72);
        batt.add(cap);
      }
      bellTower.add(batt);
    }
    const roofCap = new THREE.Mesh(new THREE.ConeGeometry(6.2, 4.2, 4), mat.slateRoof);
    roofCap.rotation.y = Math.PI / 4;
    roofCap.position.y = towerH + 2.1;
    bellTower.add(roofCap);

    group.add(bellTower);

    // 8b. Crenellated Law School Courtyard & Gothic Entry Archway (x = -112, z = 499, clear of footprints)
    const cyX = -112;
    const cyZ = 499;
    const cyY = getH(cyX, cyZ);
    const courtyard = new THREE.Group();
    courtyard.position.set(cyX, cyY, cyZ);

    // Grounded bluestone terrace pad
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(22.0, 2.8, 9.6), mat.bluestone);
    terrace.position.y = -1.25;
    terrace.receiveShadow = true;
    courtyard.add(terrace);

    // Low crenellated Llenroc courtyard wall along south rim flanking central Gothic gateway
    for (const wx of [-6.8, 6.8]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.45, 0.72), mat.llenroc);
      wall.position.set(wx, 0.72, 4.35);
      wall.castShadow = true;
      courtyard.add(wall);
      const cope = new THREE.Mesh(new THREE.BoxGeometry(7.85, 0.2, 0.88), mat.limestone);
      cope.position.set(wx, 1.52, 4.35);
      courtyard.add(cope);
      for (const mx of [-2.4, 0, 2.4]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.68), mat.llenroc);
        m.position.set(wx + mx, 1.85, 4.35);
        courtyard.add(m);
      }
    }

    // Central Gothic limestone courtyard entry piers, arch ring & hanging lantern
    for (const px of [-2.55, 2.55]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.3, 4.2, 1.3), mat.llenroc);
      pier.position.set(px, 2.1, 4.35);
      pier.castShadow = true;
      courtyard.add(pier);
      const pCap = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.26, 1.52), mat.limestone);
      pCap.position.set(px, 4.32, 4.35);
      courtyard.add(pCap);
    }
    const archRing = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.24, 8, 16, Math.PI), mat.limestone);
    archRing.position.set(0, 3.35, 4.35);
    courtyard.add(archRing);
    const archLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.42, 6), mat.lampGlobe);
    archLantern.position.set(0, 4.45, 4.35);
    courtyard.add(archLantern);

    // 3 Granite entry steps + black steel handrails leading out of courtyard south toward gorge walk
    for (let st = 0; st < 3; st++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.24, 0.44), mat.limestone);
      step.position.set(0, 0.22 - st * 0.16, 4.95 + st * 0.44);
      step.receiveShadow = true;
      courtyard.add(step);
    }
    for (const rx of [-1.85, 1.85]) {
      for (const rz of [4.85, 6.05]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.92, 6), mat.darkMetal);
        post.position.set(rx, 0.45, rz);
        courtyard.add(post);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.32), mat.darkMetal);
      rail.position.set(rx, 0.92, 5.45);
      rail.rotation.x = 0.28;
      courtyard.add(rail);
    }

    group.add(courtyard);

    // Courtyard benches, planters, bike rack, lamps & Cornell Law monument sign
    addCornellSign(group, cyX + 5.6, cyZ + 6.2, 0, 'CORNELL LAW · MYRON TAYLOR HALL');
    addCampusBench(group, cyX - 5.5, cyZ + 0.5, Math.PI / 2, false);
    addCampusBench(group, cyX + 5.5, cyZ + 0.5, Math.PI / 2, false);
    addStonePlanter(group, cyX - 3.6, cyZ + 5.4, 0);
    addStonePlanter(group, cyX + 3.6, cyZ + 5.4, 0);
    addBikeRack(group, cyX - 8.2, cyZ + 4.2, 0, 3);
    addCampusLamppost(group, cyX - 9.8, cyZ + 4.4, 3.8, true);
    addCampusLamppost(group, cyX + 9.8, cyZ + 4.4, 3.8, true);

    // 8c. Hughes Hall South-West Entrance Plaza (x = -153, z = 491.5, clear of Hughes footprint)
    const huX = -153;
    const huZ = 491.5;
    const huGroup = new THREE.Group();
    huGroup.position.set(huX, getH(huX, huZ), huZ);
    const huPad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.2, 3.4), mat.bluestone);
    huPad.position.set(0, -0.9, -0.4);
    huPad.receiveShadow = true;
    huGroup.add(huPad);
    for (let st = 0; st < 3; st++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.24, 0.42), mat.limestone);
      step.position.set(0, 0.22 - st * 0.14, 1.2 + st * 0.42);
      huGroup.add(step);
    }
    for (const rx of [-1.85, 1.85]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.25), mat.darkMetal);
      rail.position.set(rx, 0.92, 1.68);
      rail.rotation.x = 0.24;
      huGroup.add(rail);
    }
    group.add(huGroup);
    addCornellSign(group, huX - 4.4, huZ + 2.4, 0, 'HUGHES HALL · CORNELL LAW');
    addBikeRack(group, huX + 4.4, huZ + 2.2, 0, 3);
    addCampusLamppost(group, huX + 3.2, huZ - 0.6, 3.8, true);

    anchors.myronTaylor = new THREE.Vector3(cyX, cyY + 1.5, cyZ + 6);
  }

  // =========================================================================
  // 9. SCHWARTZ CENTER FOR THE PERFORMING ARTS — VERMONT MARBLE PILASTERS,
  //    TEAL-GREEN OPEN-TRUSS LOGGIA PAVILION, CORNELL-RED BANNERS & PLAZA
  // =========================================================================
  {
    const swCorners = [
      [-70.2, 589.7], [-147.2, 592.0], [-136.3, 637.5], [-102.5, 643.7],
    ];
    let swMaxH = -Infinity;
    for (const [px, pz] of swCorners) swMaxH = Math.max(swMaxH, getH(px, pz));
    const swEaveY = swMaxH + 4 * 3.65; // matches campusBuilder 4-story Schwartz Center

    // Exact north facade line: (-70.2, 589.7) -> (-147.2, 592.0)
    const wallZ = (x) => 589.7 + ((-70.2 - x) / 77.0) * 2.3;
    const swRotY = Math.atan2(2.3, 77.0); // aligns cleanly parallel to north marble wall

    // 9a. Vermont marble architectural pilasters & open-joint cornice band proud of north facade
    const swGroup = new THREE.Group();
    swGroup.position.set(-108.7, swMaxH, 590.85);
    swGroup.rotation.y = swRotY;

    const wallH = swEaveY - swMaxH;
    // Upper Vermont marble cornice fascia & dark teal accent reveal
    const marbleCornice = new THREE.Mesh(new THREE.BoxGeometry(76.4, 0.78, 0.55), mat.vermontMarble);
    marbleCornice.position.set(0, wallH - 0.35, -0.32);
    marbleCornice.castShadow = true;
    swGroup.add(marbleCornice);

    const tealReveal = new THREE.Mesh(new THREE.BoxGeometry(76.2, 0.24, 0.44), mat.stirlingTeal);
    tealReveal.position.set(0, wallH - 0.92, -0.28);
    swGroup.add(tealReveal);

    // Mid-height Vermont marble stringcourse
    const midBand = new THREE.Mesh(new THREE.BoxGeometry(76.2, 0.36, 0.42), mat.vermontMarble);
    midBand.position.set(0, wallH * 0.52, -0.26);
    swGroup.add(midBand);

    // Classical bay pilasters along north gorge facade
    for (let lx = -35.0; lx <= 35.1; lx += 8.75) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.92, wallH + 1.4, 0.46), mat.vermontMarble);
      pil.position.set(lx, wallH * 0.5 - 0.7, -0.26);
      pil.castShadow = true;
      swGroup.add(pil);
    }

    // 6 Tall vertical Cornell-Red Performing Arts theater banners on black steel brackets
    for (const bx of [-30.6, -21.8, -13.1, 13.1, 21.8, 30.6]) {
      const banner = new THREE.Mesh(new THREE.BoxGeometry(1.45, 5.6, 0.12), mat.carnelian);
      banner.position.set(bx, wallH * 0.62, -0.78);
      banner.castShadow = true;
      swGroup.add(banner);
      const goldStripe = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.26, 0.14), mat.warmGold);
      goldStripe.position.set(bx, wallH * 0.62 - 2.35, -0.78);
      swGroup.add(goldStripe);
      for (const by of [wallH * 0.62 + 2.85, wallH * 0.62 - 2.85]) {
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.09, 0.72), mat.darkMetal);
        bracket.position.set(bx, by, -0.45);
        swGroup.add(bracket);
      }
    }
    group.add(swGroup);

    // 9b. Stirling Teal-Green Open-Truss Loggia Pavilion on east-center gorge approach
    //     (x = -88..-72, clear of center entry, existing west portico & Eissner Pavilion)
    const logX = -81.0;
    const logZ = wallZ(logX) - 3.4;
    const logY = getH(logX, logZ);
    const loggia = new THREE.Group();
    loggia.position.set(logX, logY, logZ);
    loggia.rotation.y = swRotY;

    // Grounded bluestone promenade terrace under the loggia
    const logPad = new THREE.Mesh(new THREE.BoxGeometry(15.2, 2.2, 5.8), mat.bluestone);
    logPad.position.y = -0.95;
    logPad.receiveShadow = true;
    loggia.add(logPad);

    // 4 Vermont marble columns supporting the teal open-truss steel canopy
    for (let cx = -6.3; cx <= 6.4; cx += 4.2) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 6.2, 10), mat.vermontMarble);
      col.position.set(cx, 3.1, -2.0);
      col.castShadow = true;
      loggia.add(col);
      const colCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.92), mat.vermontMarble);
      colCap.position.set(cx, 6.25, -2.0);
      loggia.add(colCap);
    }

    // Teal-green steel roof fascia, open rafters & soffit downlights
    const tealFascia = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.54, 4.8), mat.stirlingTeal);
    tealFascia.position.set(0, 6.62, -0.2);
    tealFascia.castShadow = true;
    loggia.add(tealFascia);

    for (let rx = -6.3; rx <= 6.4; rx += 2.1) {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 5.0), mat.stirlingTeal);
      rafter.position.set(rx, 6.28, -0.2);
      loggia.add(rafter);
    }
    for (const lx of [-4.2, 0, 4.2]) {
      const downlight = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 8), mat.lampGlobe);
      downlight.position.set(lx, 6.3, -0.5);
      loggia.add(downlight);
    }
    group.add(loggia);

    // 9c. Schwartz Gorge-Side Performing Arts Plaza: cafe tables with Cornell-red & gold umbrellas,
    //     monument sign, benches, stone planters, bike rack & globe lamp posts
    const plazaUmbrellas = [
      [-131, 584.5, true],
      [-122, 584.2, false],
      [-84, 583.8, true],
      [-78, 583.6, false],
    ];
    for (const [ux, uz, isRed] of plazaUmbrellas) {
      const uy = getH(ux, uz);
      const uGroup = new THREE.Group();
      uGroup.position.set(ux, uy, uz);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.75, 1.2, 10), mat.bluestone);
      pad.position.y = -0.56;
      pad.receiveShadow = true;
      uGroup.add(pad);
      const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.07, 10), mat.wood);
      tTop.position.y = 0.76;
      uGroup.add(tTop);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.65, 6), mat.darkMetal);
      pole.position.y = 1.35;
      uGroup.add(pole);
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(1.42, 0.58, 8),
        isRed ? mat.carnelian : mat.warmGold
      );
      canopy.position.y = 2.78;
      canopy.castShadow = true;
      uGroup.add(canopy);
      group.add(uGroup);
    }

    addCornellSign(group, -101.5, 582.5, 0.03, 'SCHWARTZ CENTER · PERFORMING ARTS');
    addStonePlanter(group, -110.5, 583.2, 0);
    addStonePlanter(group, -92.5, 582.8, 0);
    addCampusBench(group, -114.5, 583.0, Math.PI / 2, true);
    addBikeRack(group, -88.5, 583.2, 0, 3);
    addCampusLamppost(group, -135.5, 583.8, 3.9, true);
    addCampusLamppost(group, -75.2, 582.4, 3.9, true);
  }

  // =========================================================================
  // 10. CASCADILLA HALL (1866 HISTORIC SECOND EMPIRE STONE RESIDENCE HALL)
  //     Double-tier slate Mansard crown, arched dormers, Medina sandstone
  //     corner quoins & projecting two-story oriel bay window
  // =========================================================================
  {
    const chCorners = [
      [-208.9, 630.2], [-153.1, 628.5], [-154.0, 599.5], [-209.8, 601.3],
    ];
    let chMaxH = -Infinity;
    for (const [px, pz] of chCorners) chMaxH = Math.max(chMaxH, getH(px, pz));
    const chWallH = 5 * 3.65; // matches campusBuilder 5-story Cascadilla Hall (18.25m)
    const chEaveY = chMaxH + chWallH;
    const chRotY = Math.atan2(1.8, 55.8); // exact OSM footprint orientation

    const casca = new THREE.Group();
    casca.position.set(-181.45, chMaxH, 614.875);
    casca.rotation.y = chRotY;

    const W = 55.8;
    const D = 29.0;

    // 10a. Projecting Medina sandstone bracketed eave cornice
    const eaveCornice = new THREE.Mesh(new THREE.BoxGeometry(W + 1.3, 0.68, D + 1.3), mat.medinaStone);
    eaveCornice.position.y = chWallH + 0.1;
    eaveCornice.castShadow = true;
    casca.add(eaveCornice);

    // 10b. Medina sandstone alternating corner quoins on all 4 historic corners
    for (const qx of [-W * 0.5, W * 0.5]) {
      for (const qz of [-D * 0.5, D * 0.5]) {
        const sx = qx > 0 ? 1 : -1;
        const sz = qz > 0 ? 1 : -1;
        for (let qy = 1.0; qy < chWallH - 0.6; qy += 1.45) {
          const isWide = (((qy / 1.45) | 0) % 2) === 0;
          const q = new THREE.Mesh(
            new THREE.BoxGeometry(isWide ? 1.15 : 0.72, 0.88, isWide ? 0.72 : 1.15),
            mat.medinaStone
          );
          q.position.set(qx + sx * 0.08, qy, qz + sz * 0.08);
          casca.add(q);
        }
      }
    }

    // 10c. Second Empire double-tier slate Mansard crown & wrought-iron crest rail
    //      Sits cleanly above campusBuilder's lower mansard skirt (ridgeH ~3.6m)
    const upperMansard = new THREE.Mesh(new THREE.BoxGeometry(W * 0.79, 2.35, D * 0.79), mat.slateRoof);
    upperMansard.position.y = chWallH + 4.05;
    upperMansard.castShadow = true;
    casca.add(upperMansard);

    const upperCornice = new THREE.Mesh(new THREE.BoxGeometry(W * 0.81, 0.28, D * 0.81), mat.medinaStone);
    upperCornice.position.y = chWallH + 5.32;
    casca.add(upperCornice);

    // Victorian wrought-iron roof cresting rails along north & south upper mansard edges
    for (const cz of [-D * 0.39, D * 0.39]) {
      const crest = new THREE.Mesh(new THREE.BoxGeometry(W * 0.78, 0.55, 0.08), mat.darkMetal);
      crest.position.set(0, chWallH + 5.72, cz);
      casca.add(crest);
    }

    // 10 Second Empire arched dormer windows (5 north gorge face, 5 south Collegetown face)
    for (const side of [-1, 1]) {
      for (let i = -2; i <= 2; i++) {
        const dx = i * 9.8;
        const dz = side * (D * 0.44);
        const dormer = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.55, 1.95), mat.slateRoof);
        dormer.position.set(dx, chWallH + 1.85, dz);
        dormer.castShadow = true;
        casca.add(dormer);

        const dTrim = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.28, 2.1), mat.medinaStone);
        dTrim.position.set(dx, chWallH + 3.22, dz);
        casca.add(dTrim);

        const dGlass = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.75, 0.12), mat.warmGlow);
        dGlass.position.set(dx, chWallH + 1.82, dz + side * 0.98);
        casca.add(dGlass);
      }

      // Signature two-story projecting stone oriel bay window above the SOUTH entrance
      // (historically added to Cascadilla Hall's south facade; keeps north sign 100% clear)
      if (side === 1) {
        const oriel = new THREE.Mesh(new THREE.BoxGeometry(4.8, 6.8, 1.65), mat.medinaStone);
        oriel.position.set(0, chWallH * 0.62, side * (D * 0.5 + 0.68));
        oriel.castShadow = true;
        casca.add(oriel);
        const orielGlass = new THREE.Mesh(new THREE.BoxGeometry(3.8, 5.4, 0.14), mat.warmGlow);
        orielGlass.position.set(0, chWallH * 0.62, side * (D * 0.5 + 1.52));
        casca.add(orielGlass);
        const orielMullion = new THREE.Mesh(new THREE.BoxGeometry(0.18, 5.5, 0.2), mat.medinaStone);
        orielMullion.position.set(0, chWallH * 0.62, side * (D * 0.5 + 1.55));
        casca.add(orielMullion);
        const orielCap = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.45, 1.95), mat.slateRoof);
        orielCap.position.set(0, chWallH * 0.62 + 3.6, side * (D * 0.5 + 0.72));
        casca.add(orielCap);
      }
    }

    group.add(casca);

    // South Collegetown approach planters, bench & lamp (north lawn handled by sector_sv_060)
    addStonePlanter(group, -184.5, 632.2, chRotY);
    addStonePlanter(group, -178.5, 632.0, chRotY);
    addCampusBench(group, -172.0, 632.4, Math.PI / 2, true);
    addCampusLamppost(group, -188.0, 632.8, 3.9, true);
  }

  // =========================================================================
  // 11. FALL CREEK / CORNELL SUSPENSION BRIDGE APPROACH OVERLOOKS
  //     South approach (-120.8, -404) & North approach (-119.8, -495)
  // =========================================================================
  {
    const approaches = [
      { x: -120.8, z: -404.0, rotY: 0, label: 'FALL CREEK · SUSPENSION BRIDGE' },
      { x: -119.8, z: -495.0, rotY: Math.PI, label: 'CORNELL HEIGHTS · FALL CREEK' },
    ];
    for (const ap of approaches) {
      const ay = getH(ap.x, ap.z);
      const apGroup = new THREE.Group();
      apGroup.position.set(ap.x, ay, ap.z);
      apGroup.rotation.y = ap.rotY;

      // Grounded bluestone overlook apron
      const apron = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.2, 4.6), mat.bluestone);
      apron.position.y = -0.95;
      apron.receiveShadow = true;
      apGroup.add(apron);

      // Paired Llenroc stone gateway piers with Indiana limestone caps & globe lanterns
      for (const px of [-2.85, 2.85]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.4, 1.15), mat.llenroc);
        pier.position.set(px, 1.2, -1.5);
        pier.castShadow = true;
        apGroup.add(pier);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.22, 1.35), mat.limestone);
        cap.position.set(px, 2.5, -1.5);
        apGroup.add(cap);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), mat.lampGlobe);
        globe.position.set(px, 2.86, -1.5);
        apGroup.add(globe);
      }

      // Black steel gorge rim safety railing flanking the approach
      for (const sx of [-3.4, 3.4]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 4.2), mat.darkMetal);
        rail.position.set(sx, 1.12, 0.4);
        apGroup.add(rail);
        for (const sz of [-1.2, 0.4, 2.0]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.15, 6), mat.darkMetal);
          post.position.set(sx, 0.56, sz);
          apGroup.add(post);
        }
      }

      group.add(apGroup);

      const dir = ap.rotY === 0 ? 1 : -1;
      addCornellSign(group, ap.x + 4.8 * dir, ap.z + 1.2 * dir, ap.rotY, ap.label);
      addCampusBench(group, ap.x - 5.2 * dir, ap.z + 1.0 * dir, ap.rotY + Math.PI / 2, true);
      if (ap.rotY === 0) {
        addBikeRack(group, ap.x + 5.2, ap.z + 4.4, 0, 3);
      }
    }
  }

  return { group, anchors };
}
