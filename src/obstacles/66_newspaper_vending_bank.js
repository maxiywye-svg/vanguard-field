// 66_newspaper_vending_bank.js - Bateria de Expendedoras Urbanas (Three.js r128)

function createCanvasTexture(THREE, width, height, drawFn) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawFn(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createNewspaperFrontTexture(THREE, cfg) {
  return createCanvasTexture(THREE, 256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#e7e2d5';
    ctx.fillRect(0, 0, w, h);

    // Subtle paper grain lines
    ctx.fillStyle = 'rgba(0,0,0,0.03)';
    for (let y = 0; y < h; y += 6) {
      ctx.fillRect(0, y, w, 1);
    }

    // Masthead banner
    ctx.fillStyle = cfg.bannerBg;
    ctx.fillRect(8, 8, w - 16, 48);
    ctx.fillStyle = '#f8f8f5';
    ctx.font = 'bold 26px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.masthead, w / 2, 33);

    // Date bar
    ctx.fillStyle = '#222222';
    ctx.fillRect(8, 60, w - 16, 16);
    ctx.fillStyle = '#dddddd';
    ctx.font = '10px sans-serif';
    ctx.fillText(cfg.dateText, w / 2, 68);

    // Main headline
    ctx.fillStyle = '#181818';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(cfg.headline1, 14, 102);
    ctx.fillText(cfg.headline2, 14, 126);

    // Feature photo placeholder
    ctx.fillStyle = cfg.photoBg;
    ctx.fillRect(14, 142, 132, 92);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(22, 152, 116, 26);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(14, 212, 132, 22);

    // Simulated text columns
    ctx.fillStyle = '#3c3c3c';
    for (let i = 0; i < 10; i++) {
      const y = 148 + i * 9;
      ctx.fillRect(156, y, 84 - (i % 3) * 10, 4);
    }
    for (let i = 0; i < 6; i++) {
      const y = 250 + i * 10;
      ctx.fillRect(14, y, 108 - (i % 2) * 14, 4);
      ctx.fillRect(136, y, 104 - (i % 3) * 8, 4);
    }

    // Price stamp
    ctx.fillStyle = cfg.bannerBg;
    ctx.fillRect(w - 58, 60, 50, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(cfg.price, w - 33, 68);
  });
}

function createHeaderTexture(THREE, cfg) {
  return createCanvasTexture(THREE, 256, 80, (ctx, w, h) => {
    ctx.fillStyle = cfg.headerBg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = cfg.headerText;
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.label, w / 2, h / 2 - 6);
    ctx.font = 'bold 12px monospace';
    ctx.fillText(cfg.subLabel, w / 2, h - 18);
  });
}

function applyShadows(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  const W = 1.65;
  const H = 1.18;
  const D = 0.58;

  group.name = 'newspaper_vending_bank';
  group.userData = {
    id: '66',
    slug: 'newspaper_vending_bank',
    name: 'Bateria de Expendedoras Urbanas',
    category: 'Mobiliario Urbano',
    coverType: 'low',
    destructible: true,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  // Shared materials
  const baseSteelMat = new THREE.MeshStandardMaterial({
    color: 0x262a2f,
    metalness: 0.72,
    roughness: 0.45
  });
  const trimSteelMat = new THREE.MeshStandardMaterial({
    color: 0xb9c0c7,
    metalness: 0.85,
    roughness: 0.28
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xd8e8ee,
    metalness: 0.15,
    roughness: 0.12,
    transparent: true,
    opacity: 0.34
  });
  const darkSlotMat = new THREE.MeshStandardMaterial({
    color: 0x111316,
    metalness: 0.5,
    roughness: 0.7
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1b1c1e,
    metalness: 0.05,
    roughness: 0.88
  });
  const paperStackMat = new THREE.MeshStandardMaterial({
    color: 0xded9cb,
    metalness: 0.0,
    roughness: 0.92
  });

  // Ground anchoring steel plinth & rubber pads
  const plinthH = 0.06;
  const plinthGeo = new THREE.BoxGeometry(W - 0.04, plinthH, D - 0.04);
  const plinth = new THREE.Mesh(plinthGeo, baseSteelMat);
  plinth.position.set(0, plinthH / 2 + 0.01, 0);
  group.add(plinth);

  const footGeo = new THREE.BoxGeometry(0.12, 0.01, D - 0.06);
  for (let i = -1; i <= 1; i++) {
    const foot = new THREE.Mesh(footGeo, rubberMat);
    foot.position.set(i * 0.62, 0.005, 0);
    group.add(foot);
  }

  // Anchor bolts on front and back of plinth
  const boltGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.016, 6);
  for (const bx of [-0.72, -0.24, 0.24, 0.72]) {
    for (const bz of [-0.24, 0.24]) {
      const bolt = new THREE.Mesh(boltGeo, trimSteelMat);
      bolt.position.set(bx, 0.072, bz);
      group.add(bolt);
    }
  }

  const unitConfigs = [
    {
      x: -0.52,
      bodyColor: 0xb62b2b,
      masthead: 'EL DIARIO',
      dateText: 'EDICION URBANA  |  ANO XLII',
      headline1: 'NUEVO PLAN DE',
      headline2: 'MOVILIDAD CENTRAL',
      bannerBg: '#9f1d1d',
      photoBg: '#4c5e6c',
      price: '$1.50',
      headerBg: '#8e1b1b',
      headerText: '#f6f2e9',
      label: 'DIARIO',
      subLabel: 'MONEDA $1.50'
    },
    {
      x: 0.0,
      bodyColor: 0x20548f,
      masthead: 'LA PRENSA',
      dateText: 'SECCION CIUDAD  |  NO. 8412',
      headline1: 'REAPERTURA DEL',
      headline2: 'PUERTO INDUSTRIAL',
      bannerBg: '#163f6f',
      photoBg: '#5a6b59',
      price: '$1.00',
      headerBg: '#173e6c',
      headerText: '#eef4fa',
      label: 'PRENSA',
      subLabel: 'MONEDA $1.00'
    },
    {
      x: 0.52,
      bodyColor: 0xc9961a,
      masthead: 'SEMANARIO',
      dateText: 'CULTURA Y OFICIO  |  EXTRA',
      headline1: 'MERCADO NOCTURNO',
      headline2: 'EN PLAZA NORTE',
      bannerBg: '#946b0c',
      photoBg: '#6c5346',
      price: '$2.00',
      headerBg: '#a47710',
      headerText: '#1a1a1a',
      label: 'EXTRA',
      subLabel: 'MONEDA $2.00'
    }
  ];

  const unitW = 0.50;
  const unitBodyH = 0.90;
  const unitD = 0.48;
  const pedestalH = 0.14;
  const pedestalY = 0.07 + pedestalH / 2;
  const bodyBaseY = 0.07 + pedestalH;
  const bodyCenterY = bodyBaseY + unitBodyH / 2;

  unitConfigs.forEach((cfg) => {
    const unit = new THREE.Group();
    unit.position.set(cfg.x, 0, 0);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: cfg.bodyColor,
      metalness: 0.48,
      roughness: 0.36
    });
    const darkBodyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.bodyColor).multiplyScalar(0.65),
      metalness: 0.52,
      roughness: 0.42
    });

    // Lower stand column
    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(unitW - 0.10, pedestalH, unitD - 0.12),
      darkBodyMat
    );
    stand.position.set(0, pedestalY, -0.01);
    unit.add(stand);

    // Main cabinet box (slightly narrower so units have visible seam)
    const cabinet = new THREE.Mesh(
      new THREE.BoxGeometry(unitW, unitBodyH, unitD - 0.04),
      bodyMat
    );
    cabinet.position.set(0, bodyCenterY, -0.02);
    unit.add(cabinet);

    // Top overhanging rain cap
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(unitW + 0.02, 0.055, unitD + 0.02),
      darkBodyMat
    );
    cap.position.set(0, bodyBaseY + unitBodyH + 0.0275, 0.01);
    unit.add(cap);

    // Front header placard with CanvasTexture
    const headerTex = createHeaderTexture(THREE, cfg);
    const headerMat = new THREE.MeshStandardMaterial({
      color: headerTex ? 0xffffff : cfg.headerBg,
      map: headerTex || null,
      metalness: 0.25,
      roughness: 0.42
    });
    const headerPlate = new THREE.Mesh(
      new THREE.BoxGeometry(unitW - 0.04, 0.14, 0.03),
      headerMat
    );
    headerPlate.position.set(0, bodyBaseY + unitBodyH - 0.09, unitD / 2 - 0.025);
    unit.add(headerPlate);

    // Slanted coin mechanism box on top-right of unit
    const coinBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.16, 0.075),
      trimSteelMat
    );
    coinBox.position.set(unitW / 2 - 0.085, bodyBaseY + unitBodyH - 0.26, unitD / 2 + 0.005);
    unit.add(coinBox);

    // Coin slot recess
    const coinSlot = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.042, 0.015),
      darkSlotMat
    );
    coinSlot.position.set(unitW / 2 - 0.085, bodyBaseY + unitBodyH - 0.23, unitD / 2 + 0.042);
    unit.add(coinSlot);

    // Coin return lever & tray
    const returnTray = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.036, 0.02),
      darkSlotMat
    );
    returnTray.position.set(unitW / 2 - 0.085, bodyBaseY + unitBodyH - 0.305, unitD / 2 + 0.04);
    unit.add(returnTray);

    // Display window frame
    const frameW = unitW - 0.06;
    const frameH = 0.46;
    const frameY = bodyBaseY + 0.38;
    const frameZ = unitD / 2 - 0.01;

    const frameOuter = new THREE.Mesh(
      new THREE.BoxGeometry(frameW, frameH, 0.035),
      trimSteelMat
    );
    frameOuter.position.set(0, frameY, frameZ);
    unit.add(frameOuter);

    // Dark recess inside display
    const recess = new THREE.Mesh(
      new THREE.BoxGeometry(frameW - 0.05, frameH - 0.05, 0.028),
      darkSlotMat
    );
    recess.position.set(0, frameY, frameZ + 0.005);
    unit.add(recess);

    // Stack of newspapers behind glass
    const paperStack = new THREE.Mesh(
      new THREE.BoxGeometry(frameW - 0.09, frameH - 0.11, 0.04),
      paperStackMat
    );
    paperStack.position.set(0, frameY - 0.01, frameZ + 0.002);
    unit.add(paperStack);

    // Front newspaper sheet with CanvasTexture
    const frontTex = createNewspaperFrontTexture(THREE, cfg);
    const frontMat = new THREE.MeshStandardMaterial({
      color: frontTex ? 0xffffff : 0xe7e2d5,
      map: frontTex || null,
      metalness: 0.0,
      roughness: 0.85
    });
    const frontSheet = new THREE.Mesh(
      new THREE.PlaneGeometry(frameW - 0.085, frameH - 0.095),
      frontMat
    );
    frontSheet.position.set(0, frameY, frameZ + 0.024);
    unit.add(frontSheet);

    // Translucent acrylic door pane
    const glassPane = new THREE.Mesh(
      new THREE.PlaneGeometry(frameW - 0.05, frameH - 0.05),
      glassMat
    );
    glassPane.position.set(0, frameY, frameZ + 0.032);
    unit.add(glassPane);

    // Pull door handle bar
    const handleBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.24, 10),
      trimSteelMat
    );
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(0, bodyBaseY + 0.59, frameZ + 0.045);
    unit.add(handleBar);

    const handleBracketGeo = new THREE.BoxGeometry(0.018, 0.018, 0.035);
    for (const hx of [-0.10, 0.10]) {
      const br = new THREE.Mesh(handleBracketGeo, baseSteelMat);
      br.position.set(hx, bodyBaseY + 0.59, frameZ + 0.03);
      unit.add(br);
    }

    // Side hinge pins on left of window
    const hingeGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.045, 8);
    for (const hy of [frameY - 0.14, frameY + 0.14]) {
      const hinge = new THREE.Mesh(hingeGeo, baseSteelMat);
      hinge.position.set(-frameW / 2 + 0.01, hy, frameZ + 0.018);
      unit.add(hinge);
    }

    // Lower service kick-plate
    const kickPlate = new THREE.Mesh(
      new THREE.BoxGeometry(unitW - 0.06, 0.11, 0.02),
      darkBodyMat
    );
    kickPlate.position.set(0, bodyBaseY + 0.08, unitD / 2 - 0.022);
    unit.add(kickPlate);

    group.add(unit);
  });

  // Top tie-bar uniting all 3 dispensers
  const tieBar = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.02, 0.032, 0.06),
    baseSteelMat
  );
  tieBar.position.set(0, bodyBaseY + unitBodyH + 0.065, -0.02);
  group.add(tieBar);

  // Rear bracing straps connecting the 3 units
  for (const ry of [0.35, 0.85]) {
    const brace = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.08, 0.035, 0.02),
      baseSteelMat
    );
    brace.position.set(0, ry, -unitD / 2 - 0.01);
    group.add(brace);
  }

  // Side protective bumper rails
  for (const sx of [-W / 2 + 0.018, W / 2 - 0.018]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.62, 0.04),
      baseSteelMat
    );
    rail.position.set(sx, bodyBaseY + 0.44, 0.0);
    group.add(rail);
  }

  // Small lock plate on each side
  if (options.includeDecals !== false) {
    const sideBadge = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.08, 0.14),
      trimSteelMat
    );
    sideBadge.position.set(W / 2 - 0.055, bodyBaseY + 0.72, 0.0);
    group.add(sideBadge);
  }

  applyShadows(group);
  return group;
}
