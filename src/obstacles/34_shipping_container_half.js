export function createObstacle(THREE, options = {}) {
  const W = 2.6;
  const H = 2.2;
  const D = 1.8;

  const group = new THREE.Group();
  group.name = 'shipping_container_half';
  group.userData = {
    id: '34',
    slug: 'shipping_container_half',
    name: 'Medio Contenedor Marítimo',
    category: 'Contenedores y Muros',
    coverType: 'high',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makeSeededRandom(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function createWeatheredBlueTexture(seed, withStencil, stencilType) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const rand = makeSeededRandom(seed);

    ctx.fillStyle = '#244b6e';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 64; i++) {
      const x = i * 8;
      const shade = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
      ctx.fillStyle = shade;
      ctx.fillRect(x, 0, 8, 512);
    }

    for (let i = 0; i < 180; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const w = 2 + rand() * 14;
      const h = 1 + rand() * 5;
      ctx.fillStyle = rand() > 0.35 ? 'rgba(130,62,32,0.22)' : 'rgba(180,200,220,0.08)';
      ctx.fillRect(x, y, w, h);
    }

    const bottomGrad = ctx.createLinearGradient(0, 380, 0, 512);
    bottomGrad.addColorStop(0, 'rgba(110,48,24,0)');
    bottomGrad.addColorStop(1, 'rgba(105,44,20,0.68)');
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(0, 380, 512, 132);

    for (let i = 0; i < 26; i++) {
      const x = rand() * 512;
      const len = 30 + rand() * 150;
      const w = 2 + rand() * 10;
      const g = ctx.createLinearGradient(0, 0, 0, len);
      g.addColorStop(0, 'rgba(118,52,24,0.65)');
      g.addColorStop(1, 'rgba(118,52,24,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, w, len);
    }

    for (let i = 0; i < 24; i++) {
      const x = rand() * 512;
      const y = 320 + rand() * 190;
      const r = 6 + rand() * 26;
      const rg = ctx.createRadialGradient(x, y, 1, x, y, r);
      rg.addColorStop(0, 'rgba(122,48,22,0.55)');
      rg.addColorStop(1, 'rgba(122,48,22,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (withStencil && stencilType === 'door') {
      ctx.fillStyle = 'rgba(235, 238, 240, 0.88)';
      ctx.font = 'bold 42px monospace';
      ctx.fillText('MSCU', 58, 96);
      ctx.font = 'bold 34px monospace';
      ctx.fillText('482910  7', 58, 140);
      ctx.font = 'bold 28px monospace';
      ctx.fillText('22G1', 58, 182);

      ctx.strokeStyle = 'rgba(235,238,240,0.65)';
      ctx.lineWidth = 4;
      ctx.strokeRect(54, 198, 108, 38);
      ctx.font = 'bold 22px monospace';
      ctx.fillText('ic 87', 74, 224);

      ctx.font = 'bold 20px monospace';
      ctx.fillText('MAX GROSS', 58, 286);
      ctx.fillText('30,480 KG', 58, 312);
      ctx.fillText('TARE', 58, 352);
      ctx.fillText('2,230 KG', 58, 378);
      ctx.fillText('NET', 58, 418);
      ctx.fillText('28,250 KG', 58, 444);

      ctx.fillStyle = 'rgba(110,48,24,0.38)';
      ctx.fillRect(110, 122, 65, 9);
      ctx.fillRect(72, 300, 44, 6);
    }

    if (withStencil && stencilType === 'side') {
      ctx.fillStyle = 'rgba(235,238,240,0.82)';
      ctx.font = 'bold 58px monospace';
      ctx.fillText('MSCU', 36, 118);
      ctx.font = 'bold 40px monospace';
      ctx.fillText('482910', 36, 166);
      ctx.strokeStyle = 'rgba(235,238,240,0.6)';
      ctx.lineWidth = 4;
      ctx.strokeRect(36, 190, 130, 42);
      ctx.font = 'bold 26px monospace';
      ctx.fillText('22G1', 64, 220);

      ctx.fillStyle = 'rgba(218,165,32,0.82)';
      ctx.fillRect(390, 420, 74, 24);
      ctx.fillStyle = 'rgba(25,25,25,0.85)';
      ctx.fillRect(410, 420, 14, 24);
      ctx.fillRect(440, 420, 14, 24);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  function addMesh(geo, mat, x, y, z, rx, ry, rz) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) {
      m.rotation.set(rx || 0, ry || 0, rz || 0);
    }
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  }

  const bodyTex = createWeatheredBlueTexture(3401, false, '');
  const doorTex = createWeatheredBlueTexture(3402, true, 'door');
  const sideTex = createWeatheredBlueTexture(3403, true, 'side');

  const bodyMat = new THREE.MeshStandardMaterial({
    map: bodyTex,
    color: 0xffffff,
    metalness: 0.58,
    roughness: 0.62
  });

  const doorMat = new THREE.MeshStandardMaterial({
    map: doorTex,
    color: 0xffffff,
    metalness: 0.55,
    roughness: 0.64
  });

  const sideMat = new THREE.MeshStandardMaterial({
    map: sideTex,
    color: 0xffffff,
    metalness: 0.56,
    roughness: 0.63
  });

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1e3b56,
    metalness: 0.65,
    roughness: 0.55
  });

  const rustMat = new THREE.MeshStandardMaterial({
    color: 0x6b3520,
    metalness: 0.35,
    roughness: 0.88
  });

  const castingMat = new THREE.MeshStandardMaterial({
    color: 0x3b3835,
    metalness: 0.72,
    roughness: 0.58
  });

  const galvMat = new THREE.MeshStandardMaterial({
    color: 0x8f979e,
    metalness: 0.82,
    roughness: 0.34
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c1e,
    metalness: 0.05,
    roughness: 0.92
  });

  const darkHoleMat = new THREE.MeshStandardMaterial({
    color: 0x0d0f12,
    metalness: 0.1,
    roughness: 0.95
  });

  const cornerSize = 0.16;
  const railH = 0.13;
  const railW = 0.13;
  const halfW = W / 2;
  const halfD = D / 2;

  const coreW = W - 0.18;
  const coreH = H - 0.14;
  const coreD = D - 0.16;
  addMesh(new THREE.BoxGeometry(coreW, coreH, coreD), bodyMat, 0, H / 2, 0);

  const cxPositions = [-halfW + cornerSize / 2, halfW - cornerSize / 2];
  const cyPositions = [cornerSize / 2, H - cornerSize / 2];
  const czPositions = [-halfD + cornerSize / 2, halfD - cornerSize / 2];

  const castingGeo = new THREE.BoxGeometry(cornerSize, cornerSize, cornerSize);
  const slotFrontGeo = new THREE.BoxGeometry(0.068, 0.042, 0.012);
  const slotSideGeo = new THREE.BoxGeometry(0.012, 0.042, 0.068);
  const slotTopGeo = new THREE.BoxGeometry(0.068, 0.012, 0.044);

  for (let ix = 0; ix < 2; ix++) {
    for (let iy = 0; iy < 2; iy++) {
      for (let iz = 0; iz < 2; iz++) {
        const x = cxPositions[ix];
        const y = cyPositions[iy];
        const z = czPositions[iz];
        addMesh(castingGeo, castingMat, x, y, z);

        const fz = iz === 0 ? z - cornerSize / 2 + 0.002 : z + cornerSize / 2 - 0.002;
        addMesh(slotFrontGeo, darkHoleMat, x, y, fz);

        const sx = ix === 0 ? x - cornerSize / 2 + 0.002 : x + cornerSize / 2 - 0.002;
        addMesh(slotSideGeo, darkHoleMat, sx, y, z);

        if (iy === 1) {
          addMesh(slotTopGeo, darkHoleMat, x, y + cornerSize / 2 - 0.002, z);
        }
      }
    }
  }

  const postH = H - cornerSize * 2;
  const postGeo = new THREE.BoxGeometry(railW, postH, railW);
  for (let ix = 0; ix < 2; ix++) {
    for (let iz = 0; iz < 2; iz++) {
      const px = ix === 0 ? -halfW + railW / 2 : halfW - railW / 2;
      const pz = iz === 0 ? -halfD + railW / 2 : halfD - railW / 2;
      addMesh(postGeo, frameMat, px, H / 2, pz);
    }
  }

  const sideRailLen = D - cornerSize * 2;
  const sideRailGeo = new THREE.BoxGeometry(railW, railH, sideRailLen);
  for (let ix = 0; ix < 2; ix++) {
    const px = ix === 0 ? -halfW + railW / 2 : halfW - railW / 2;
    addMesh(sideRailGeo, rustMat, px, railH / 2, 0);
    addMesh(sideRailGeo, frameMat, px, H - railH / 2, 0);
  }

  const endRailLen = W - cornerSize * 2;
  const endRailGeo = new THREE.BoxGeometry(endRailLen, railH, railW);
  for (let iz = 0; iz < 2; iz++) {
    const pz = iz === 0 ? -halfD + railW / 2 : halfD - railW / 2;
    addMesh(endRailGeo, iz === 1 ? frameMat : rustMat, 0, railH / 2, pz);
    addMesh(endRailGeo, frameMat, 0, H - railH / 2, pz);
  }

  const ribCountSide = 9;
  const ribH = H - railH * 2 - 0.04;
  const ribSpacingSide = (D - cornerSize * 2 - 0.14) / (ribCountSide - 1);
  const ribGeoSide = new THREE.BoxGeometry(0.055, ribH, 0.088);
  const sidePanelGeo = new THREE.PlaneGeometry(D - railW * 2, ribH);

  addMesh(sidePanelGeo, sideMat, -halfW + 0.075, H / 2, 0, 0, -Math.PI / 2, 0);
  addMesh(sidePanelGeo, sideMat, halfW - 0.075, H / 2, 0, 0, Math.PI / 2, 0);

  for (let i = 0; i < ribCountSide; i++) {
    const rz = -((ribCountSide - 1) * ribSpacingSide) / 2 + i * ribSpacingSide;
    const mat = i === 2 ? rustMat : bodyMat;
    addMesh(ribGeoSide, mat, -halfW + 0.042, H / 2, rz);
    addMesh(ribGeoSide, mat, halfW - 0.042, H / 2, rz);
  }

  const ribCountRear = 12;
  const ribSpacingRear = (W - cornerSize * 2 - 0.16) / (ribCountRear - 1);
  const ribGeoRear = new THREE.BoxGeometry(0.092, ribH, 0.055);
  for (let i = 0; i < ribCountRear; i++) {
    const rx = -((ribCountRear - 1) * ribSpacingRear) / 2 + i * ribSpacingRear;
    addMesh(ribGeoRear, bodyMat, rx, H / 2, -halfD + 0.045);
  }

  const roofRibGeo = new THREE.BoxGeometry(W - railW * 2 - 0.04, 0.042, 0.09);
  for (let i = 0; i < ribCountSide; i++) {
    const rz = -((ribCountSide - 1) * ribSpacingSide) / 2 + i * ribSpacingSide;
    addMesh(roofRibGeo, i % 3 === 0 ? rustMat : bodyMat, 0, H - 0.05, rz);
  }

  const doorTotalW = W - railW * 2 - 0.06;
  const doorH = H - railH * 2 - 0.04;
  const leafW = doorTotalW / 2 - 0.015;
  const doorZ = halfD - 0.10;

  addMesh(new THREE.BoxGeometry(doorTotalW + 0.03, doorH + 0.03, 0.03), rubberMat, 0, H / 2, doorZ - 0.01);

  const leafGeo = new THREE.BoxGeometry(leafW, doorH, 0.045);
  addMesh(leafGeo, bodyMat, -(leafW / 2 + 0.012), H / 2, doorZ + 0.01);
  addMesh(leafGeo, doorMat, leafW / 2 + 0.012, H / 2, doorZ + 0.01);

  addMesh(new THREE.BoxGeometry(0.026, doorH, 0.056), rubberMat, 0, H / 2, doorZ + 0.012);

  const doorBarGeo = new THREE.BoxGeometry(leafW - 0.12, 0.045, 0.022);
  const barYs = [railH + 0.16, H / 2 - 0.18, H - railH - 0.16];
  for (let i = 0; i < barYs.length; i++) {
    addMesh(doorBarGeo, frameMat, -(leafW / 2 + 0.012), barYs[i], doorZ + 0.04);
    addMesh(doorBarGeo, frameMat, leafW / 2 + 0.012, barYs[i], doorZ + 0.04);
  }

  const hingeGeo = new THREE.BoxGeometry(0.11, 0.065, 0.042);
  const hingeYs = [0.36, 0.86, 1.36, 1.84];
  for (let i = 0; i < hingeYs.length; i++) {
    addMesh(hingeGeo, rustMat, -halfW + railW + 0.04, hingeYs[i], doorZ + 0.045);
    addMesh(hingeGeo, rustMat, halfW - railW - 0.04, hingeYs[i], doorZ + 0.045);
  }

  const lockRodX = [-0.24, 0.24];
  const lockRodH = doorH + 0.06;
  const rodGeo = new THREE.CylinderGeometry(0.018, 0.018, lockRodH, 10);
  const bracketGeo = new THREE.BoxGeometry(0.085, 0.048, 0.048);
  const camGeo = new THREE.BoxGeometry(0.065, 0.07, 0.06);
  const handleGeo = new THREE.BoxGeometry(0.24, 0.032, 0.022);
  const latchGeo = new THREE.BoxGeometry(0.055, 0.09, 0.04);

  const bracketYs = [0.38, 1.1, 1.82];
  for (let i = 0; i < lockRodX.length; i++) {
    const lx = lockRodX[i];
    const dir = i === 0 ? -1 : 1;
    const rodZ = doorZ + 0.072;

    addMesh(rodGeo, galvMat, lx, H / 2, rodZ);
    addMesh(camGeo, castingMat, lx, railH + 0.04, rodZ - 0.005);
    addMesh(camGeo, castingMat, lx, H - railH - 0.04, rodZ - 0.005);

    for (let j = 0; j < bracketYs.length; j++) {
      addMesh(bracketGeo, galvMat, lx, bracketYs[j], doorZ + 0.052);
    }

    addMesh(handleGeo, galvMat, lx + dir * 0.12, 0.92, rodZ + 0.022);
    addMesh(latchGeo, rustMat, lx + dir * 0.24, 0.92, doorZ + 0.05);
  }

  const ventW = 0.34;
  const ventH = 0.22;
  const ventY = H - railH - 0.24;
  const ventZ = 0.32;
  const ventFrameGeo = new THREE.BoxGeometry(0.042, ventH, ventW);
  const slatGeo = new THREE.BoxGeometry(0.036, 0.016, ventW - 0.04);

  for (let side = -1; side <= 1; side += 2) {
    const vx = side * (halfW - 0.022);
    addMesh(ventFrameGeo, castingMat, vx, ventY, ventZ);
    addMesh(new THREE.BoxGeometry(0.046, ventH - 0.04, ventW - 0.04), darkHoleMat, vx, ventY, ventZ);
    for (let s = 0; s < 5; s++) {
      const sy = ventY - 0.07 + s * 0.035;
      addMesh(slatGeo, galvMat, vx + side * 0.01, sy, ventZ, 0, 0, side * 0.45);
    }
  }

  const pocketGeo = new THREE.BoxGeometry(0.025, 0.075, 0.28);
  for (let side = -1; side <= 1; side += 2) {
    const px = side * (halfW - 0.008);
    addMesh(pocketGeo, darkHoleMat, px, 0.068, -0.34);
    addMesh(pocketGeo, darkHoleMat, px, 0.068, 0.34);
  }

  return group;
}
