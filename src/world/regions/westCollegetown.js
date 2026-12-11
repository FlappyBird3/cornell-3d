import * as THREE from 'three';

export function buildRegion(ctx) {
  const group = new THREE.Group();
  group.name = 'west-campus-collegetown';
  const anchors = {};

  const redMat = new THREE.MeshStandardMaterial({ color: '#B31B1B', roughness: 0.45, metalness: 0.15 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#141519', roughness: 0.65, metalness: 0.35 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f2f2f5', roughness: 0.55 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#8f8b82', roughness: 0.88 });
  const gothicStoneMat = new THREE.MeshStandardMaterial({ color: '#9c968a', roughness: 0.85 });
  const brickMat = new THREE.MeshStandardMaterial({ color: '#8d352e', roughness: 0.82 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.9 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#adb4bf', roughness: 0.35, metalness: 0.72 });

  // 1. LIBE SLOPE & SLOPE DAY FESTIVAL STAGE (x = -215, z = 85)
  {
    const sx = -215;
    const sz = 85;
    const sy = ctx.getHeight(sx, sz);
    const stage = new THREE.Group();
    stage.position.set(sx, sy, sz);
    stage.rotation.y = Math.PI / 2; // Face uphill toward Libe Slope!

    // Stage deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(20, 4.5, 11), darkMat);
    deck.position.y = -0.5;
    deck.castShadow = true;
    deck.receiveShadow = true;
    stage.add(deck);

    // Truss towers & header beam
    for (const tx of [-9.2, 9.2]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.9, 10.5, 0.9), metalMat);
      col.position.set(tx, 6.8, -3.5);
      col.castShadow = true;
      stage.add(col);
      // Speaker stacks
      const spk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5.2, 1.8), darkMat);
      spk.position.set(tx * 1.14, 4.3, -1.5);
      stage.add(spk);
      const redTrim = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.4, 1.9), redMat);
      redTrim.position.set(tx * 1.14, 6.9, -1.5);
      stage.add(redTrim);
    }

    const headerTex = ctx.makeSignTexture('SLOPE DAY · CORNELL', '#B31B1B', '#FFFFFF', 512, 110);
    const header = new THREE.Mesh(
      new THREE.BoxGeometry(19.6, 2.6, 1.0),
      new THREE.MeshStandardMaterial({ map: headerTex, emissive: '#b31b1b', emissiveIntensity: 0.55 })
    );
    header.position.set(0, 11.4, -3.5);
    stage.add(header);

    // Animated stage spotlight globes
    const lights = [];
    for (let i = 0; i < 5; i++) {
      const lm = new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? '#ef3340' : '#ffffff',
        emissive: i % 2 === 0 ? '#ef3340' : '#ffffff',
        emissiveIntensity: 0.9,
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), lm);
      bulb.position.set(-6 + i * 3, 9.8, -3.0);
      stage.add(bulb);
      lights.push(lm);
    }

    const stageLight = new THREE.PointLight('#ff3b30', 0, 55);
    stageLight.position.set(sx + 4, sy + 9, sz);
    stageLight.userData.nightIntensity = 22;
    ctx.nightLights.push(stageLight);
    group.add(stageLight);

    ctx.animatables.push({
      update(t) {
        lights.forEach((m, i) => {
          m.emissiveIntensity = 0.5 + 0.5 * Math.sin(t * 4.5 + i * 1.2);
        });
      },
    });
    group.add(stage);

    // Sunset viewing benches along top rim of Libe Slope
    for (let i = 0; i < 5; i++) {
      const bx = -112;
      const bz = 48 + i * 12;
      const by = ctx.getHeight(bx, bz);
      const bench = new THREE.Group();
      bench.position.set(bx, by, bz);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 3.2), woodMat);
      seat.position.y = 0.55;
      bench.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 3.2), woodMat);
      back.position.set(0.32, 0.85, 0);
      bench.add(back);
      for (const lz of [-1.2, 1.2]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.55, 0.14), darkMat);
        leg.position.set(0, 0.27, lz);
        bench.add(leg);
      }
      group.add(bench);
    }

    anchors.libeSlope = new THREE.Vector3(-155, ctx.getHeight(-155, 65) + 1.5, 65);
  }

  // 2. BAKER FLAGPOLE (x = -265, z = -35)
  {
    const fx = -265;
    const fz = -35;
    const fy = ctx.getHeight(fx, fz);
    const poleGroup = new THREE.Group();
    poleGroup.position.set(fx, fy, fz);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.0, 2.4, 8), stoneMat);
    base.position.y = 0.2;
    poleGroup.add(base);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 22, 10), whiteMat);
    mast.position.y = 11.5;
    mast.castShadow = true;
    poleGroup.add(mast);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 10), new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.7, roughness: 0.3 }));
    finial.position.y = 22.7;
    poleGroup.add(finial);

    const flagTex = ctx.makeSignTexture('CORNELL', '#B31B1B', '#FFFFFF', 256, 128);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 2.6, 6, 1),
      new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide })
    );
    flag.position.set(2.3, 20.5, 0);
    poleGroup.add(flag);

    ctx.animatables.push({
      update(t) {
        flag.rotation.y = Math.sin(t * 2.4) * 0.22;
      },
    });
    group.add(poleGroup);
  }

  // 3. BAKER TOWER & WAR MEMORIAL ARCH (x = -288, z = -101.3)
  {
    const bx = -288;
    const bz = -101.3;
    const by = ctx.getHeight(bx, bz);
    const baker = new THREE.Group();
    baker.position.set(bx, by, bz);

    const tower = new THREE.Mesh(new THREE.BoxGeometry(14, 29, 14), gothicStoneMat);
    tower.position.y = 12.5;
    tower.castShadow = true;
    tower.receiveShadow = true;
    baker.add(tower);

    // Corner Gothic turrets & battlements
    for (const cx of [-6.8, 6.8]) {
      for (const cz of [-6.8, 6.8]) {
        const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 32, 8), gothicStoneMat);
        turret.position.set(cx, 14, cz);
        baker.add(turret);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(1.9, 3.8, 8), darkMat);
        cap.position.set(cx, 31.8, cz);
        baker.add(cap);
      }
    }

    // War Memorial Archway connecting east/south
    const archBridge = new THREE.Mesh(new THREE.BoxGeometry(24, 5.5, 6), gothicStoneMat);
    archBridge.position.set(14, 10.5, 14);
    baker.add(archBridge);
    for (const px of [4, 24]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(4.5, 14, 6.5), gothicStoneMat);
      pier.position.set(px, 5, 14);
      baker.add(pier);
    }

    group.add(baker);
  }

  // 4. HOT TRUCK LEGACY TRIBUTE (x = -315, z = 115, West Campus)
  {
    const hx = -315;
    const hz = 115;
    const hy = ctx.getHeight(hx, hz);
    const truck = new THREE.Group();
    truck.position.set(hx, hy, hz);
    truck.rotation.y = 0.4;

    const body = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.7, 2.5), metalMat);
    body.position.y = 1.85;
    body.castShadow = true;
    truck.add(body);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.55, 2.56), redMat);
    stripe.position.y = 1.4;
    truck.add(stripe);

    const signTex = ctx.makeSignTexture('HOT TRUCK · PMP', '#111111', '#EF3340', 512, 96);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.9, 0.25),
      new THREE.MeshStandardMaterial({ map: signTex, emissive: '#b31b1b', emissiveIntensity: 0.45 })
    );
    sign.position.set(0, 3.6, 0);
    truck.add(sign);

    for (const wx of [-2.0, 2.0]) {
      for (const wz of [-1.25, 1.25]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.35, 12), darkMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.48, wz);
        truck.add(wheel);
      }
    }
    group.add(truck);
  }

  // 5. CASCADILLA GORGE & COLLEGE AVE BRIDGE (x = -115, z = 560)
  {
    const gx = -115;
    const gz = 560;
    const gy = ctx.getHeight(gx, gz);
    const gorge = new THREE.Group();
    gorge.position.set(gx, gy, gz);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(12, 1.6, 36), stoneMat);
    deck.position.y = 1.2;
    deck.castShadow = true;
    deck.receiveShadow = true;
    gorge.add(deck);

    // Stone arch underneath
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 10.5, 16, 1, false, 0, Math.PI), stoneMat);
    arch.rotation.z = Math.PI / 2;
    arch.rotation.y = Math.PI / 2;
    arch.position.set(0, -10, 0);
    gorge.add(arch);

    // Period bridge lamps
    for (const lz of [-12, 0, 12]) {
      for (const lx of [-5.4, 5.4]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 3.6, 6), darkMat);
        post.position.set(lx, 3.6, lz);
        gorge.add(post);
        const globe = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 8, 8),
          new THREE.MeshStandardMaterial({ color: '#ffefc2', emissive: '#ffcf70', emissiveIntensity: 0.9 })
        );
        globe.position.set(lx, 5.5, lz);
        gorge.add(globe);
      }
    }

    // Animated Cascadilla Gorge Waterfall below bridge
    const fallsMat = new THREE.MeshStandardMaterial({
      color: '#a8dcff',
      emissive: '#3876a3',
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.78,
    });
    const falls = new THREE.Mesh(new THREE.PlaneGeometry(10, 14), fallsMat);
    falls.position.set(-14, -6, 0);
    falls.rotation.y = Math.PI / 2;
    gorge.add(falls);

    ctx.animatables.push({
      update(t) {
        fallsMat.opacity = 0.65 + Math.sin(t * 6) * 0.14;
      },
    });
    group.add(gorge);
  }

  // 6. COLLEGETOWN & COLLEGETOWN BAGELS (CTB) (x = -140, z = 665)
  {
    const cx = -140;
    const cz = 665;
    const cy = ctx.getHeight(cx, cz);
    const ctb = new THREE.Group();
    ctb.position.set(cx, cy, cz);

    const bldg = new THREE.Mesh(new THREE.BoxGeometry(16, 10, 14), brickMat);
    bldg.position.y = 3.5;
    bldg.castShadow = true;
    bldg.receiveShadow = true;
    ctb.add(bldg);

    const signTex = ctx.makeSignTexture('CTB · COLLEGETOWN BAGELS', '#0B0B0D', '#FFFFFF', 512, 96);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(13.5, 2.2, 0.4),
      new THREE.MeshStandardMaterial({ map: signTex, emissive: '#ef3340', emissiveIntensity: 0.5 })
    );
    sign.position.set(0, 7.6, -7.2);
    ctb.add(sign);

    // Patio umbrellas in Cornell Red & Black
    for (let i = 0; i < 4; i++) {
      const ux = -5.5 + i * 3.6;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6), darkMat);
      pole.position.set(ux, 1.4, -10.2);
      ctb.add(pole);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.5, 0.7, 8), i % 2 === 0 ? redMat : darkMat);
      canopy.position.set(ux, 2.9, -10.2);
      ctb.add(canopy);
    }

    const ctbLight = new THREE.PointLight('#ffbb66', 0, 42);
    ctbLight.position.set(cx, cy + 6.5, cz - 10);
    ctbLight.userData.nightIntensity = 18;
    ctx.nightLights.push(ctbLight);
    group.add(ctbLight);

    group.add(ctb);
    anchors.collegetown = new THREE.Vector3(cx, cy + 1.5, cz);
  }

  return { group, anchors };
}
