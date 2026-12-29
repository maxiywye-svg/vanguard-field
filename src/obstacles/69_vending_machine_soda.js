// 69_vending_machine_soda.js - Maquina Expendedora Blindada (Three.js r128)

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

function createBacklitFrontTexture(THREE) {
  return createCanvasTexture(THREE, 384, 512, (ctx, w, h) => {
    // Deep crimson-blue gradient backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#c72127');
    grad.addColorStop(0.45, '#9d141c');
    grad.addColorStop(0.65, '#193b6b');
    grad.addColorStop(1, '#0d2240');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Dynamic diagonal light streaks
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(0, 120);
    ctx.lineTo(w, 40);
    ctx.lineTo(w, 95);
    ctx.lineTo(0, 175);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255,220,160,0.15)';
    ctx.beginPath();
    ctx.moveTo(0, 310);
    ctx.lineTo(w, 220);
    ctx.lineTo(w, 270);
    ctx.lineTo(0, 360);
    ctx.closePath();
    ctx.fill();

    // Main title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 58px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FRIO', w / 2, 108);
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText('COLA', w / 2, 166);

    // Subtitle badge
    ctx.fillStyle = '#f2c138';
    ctx.fillRect(72, 204, w - 144, 34);
    ctx.fillStyle = '#181818';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('BEBIDAS HELADAS', w / 2, 222);

    // Stylized soda can graphic
    ctx.fillStyle = '#e53935';
    ctx.fillRect(148, 270, 88, 152);
    ctx.fillStyle = '#d0d7de';
    ctx.fillRect(146, 262, 92, 12);
    ctx.fillRect(146, 418, 92, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(160, 274, 16, 144);

    // Diagonal wave on can
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(148, 368);
    ctx.quadraticCurveTo(192, 326, 236, 352);
    ctx.stroke();

    // Bubbles
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    const bubbles = [
      [88, 310, 12],
      [112, 380, 8],
      [272, 300, 10],
      [294, 365, 14],
      [264, 410, 7]
    ];
    bubbles.forEach(([bx, by, br]) => {
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    });

    // Bottom price line
    ctx.fillStyle = '#e8f1fa';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('24 HS  |  DESDE $1.50', w / 2, 468);
  });
}

function createButtonStripTexture(THREE) {
  return createCanvasTexture(THREE, 128, 384, (ctx, w, h) => {
    ctx.fillStyle = '#1b1f24';
    ctx.fillRect(0, 0, w, h);

    const flavors = [
      { bg: '#c92a2a', txt: 'COLA' },
      { bg: '#1971c2', txt: 'AGUA' },
      { bg: '#e67700', txt: 'NARANJA' },
      { bg: '#2b8a3e', txt: 'LIMA' },
      { bg: '#5f3dc4', txt: 'UVA' },
      { bg: '#862e9c', txt: 'TONICA' }
    ];

    flavors.forEach((fl, i) => {
      const y = 14 + i * 60;
      ctx.fillStyle = fl.bg;
      ctx.fillRect(10, y, w - 20, 44);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(10, y, w - 20, 44);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fl.txt, w / 2, y + 22);
    });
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
  const W = 1.05;
  const H = 1.88;
  const D = 0.82;

  group.name = 'vending_machine_soda';
  group.userData = {
    id: '69',
    slug: 'vending_machine_soda',
    name: 'Maquina Expendedora Blindada',
    category: 'Mobiliario Urbano',
    coverType: 'high',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  const armorSteelMat = new THREE.MeshStandardMaterial({
    color: 0x33383e,
    metalness: 0.78,
    roughness: 0.42
  });
  const cabinetRedMat = new THREE.MeshStandardMaterial({
    color: 0xa61f24,
    metalness: 0.46,
    roughness: 0.36
  });
  const trimSteelMat = new THREE.MeshStandardMaterial({
    color: 0xb7bec6,
    metalness: 0.88,
    roughness: 0.25
  });
  const darkRecessMat = new THREE.MeshStandardMaterial({
    color: 0x121518,
    metalness: 0.55,
    roughness: 0.68
  });
  const lcdMat = new THREE.MeshStandardMaterial({
    color: 0x12261e,
    emissive: 0x4ae08b,
    emissiveIntensity: 0.75,
    metalness: 0.1,
    roughness: 0.25
  });

  // Heavy leveling feet (4 corners, exact Y=0 contact)
  const footH = 0.05;
  const footGeo = new THREE.CylinderGeometry(0.055, 0.065, footH, 10);
  for (const fx of [-0.42, 0.42]) {
    for (const fz of [-0.31, 0.31]) {
      const foot = new THREE.Mesh(footGeo, armorSteelMat);
      foot.position.set(fx, footH / 2, fz);
      group.add(foot);
    }
  }

  // Main reinforced cabinet body
  const bodyH = H - footH;
  const bodyCenterY = footH + bodyH / 2;
  const cabinet = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.04, bodyH, D - 0.06),
    cabinetRedMat
  );
  cabinet.position.set(0, bodyCenterY, -0.02);
  group.add(cabinet);

  // Armored corner vertical angle-iron guards
  const guardGeo = new THREE.BoxGeometry(0.048, bodyH + 0.01, 0.048);
  for (const gx of [-W / 2 + 0.022, W / 2 - 0.022]) {
    for (const gz of [-D / 2 + 0.022, D / 2 - 0.032]) {
      const guard = new THREE.Mesh(guardGeo, armorSteelMat);
      guard.position.set(gx, bodyCenterY, gz);
      group.add(guard);
    }
  }

  // Top & bottom horizontal armor bumper bars
  const topTrim = new THREE.Mesh(
    new THREE.BoxGeometry(W, 0.055, D - 0.02),
    armorSteelMat
  );
  topTrim.position.set(0, H - 0.0275, -0.01);
  group.add(topTrim);

  const botTrim = new THREE.Mesh(
    new THREE.BoxGeometry(W, 0.06, D - 0.02),
    armorSteelMat
  );
  botTrim.position.set(0, footH + 0.03, -0.01);
  group.add(botTrim);

  // Illuminated CanvasTexture main front panel (left-center)
  const frontTex = createBacklitFrontTexture(THREE);
  const frontPanelMat = new THREE.MeshStandardMaterial({
    color: frontTex ? 0xffffff : 0xc72127,
    map: frontTex || null,
    emissive: 0x6b181d,
    emissiveIntensity: 0.35,
    metalness: 0.12,
    roughness: 0.24
  });

  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 1.18, 0.045),
    trimSteelMat
  );
  bezel.position.set(-0.14, 1.17, D / 2 - 0.032);
  group.add(bezel);

  const backlitPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.63, 1.12),
    frontPanelMat
  );
  backlitPanel.position.set(-0.14, 1.17, D / 2 - 0.008);
  group.add(backlitPanel);

  // Right-side selection & payment control column
  const ctrlX = 0.345;
  const ctrlPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 1.46, 0.05),
    armorSteelMat
  );
  ctrlPlate.position.set(ctrlX, 1.03, D / 2 - 0.032);
  group.add(ctrlPlate);

  // Digital price / status LCD
  const lcd = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.06, 0.016),
    lcdMat
  );
  lcd.position.set(ctrlX, 1.66, D / 2 - 0.002);
  group.add(lcd);

  // Bill acceptor slot
  const billBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.075, 0.025),
    darkRecessMat
  );
  billBezel.position.set(ctrlX, 1.54, D / 2 + 0.002);
  group.add(billBezel);

  // Coin slot + return lever
  const coinPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.10, 0.11, 0.02),
    trimSteelMat
  );
  coinPanel.position.set(ctrlX, 1.41, D / 2 - 0.001);
  group.add(coinPanel);
  const coinSlot = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.035, 0.016),
    darkRecessMat
  );
  coinSlot.position.set(ctrlX - 0.018, 1.425, D / 2 + 0.01);
  group.add(coinSlot);

  // Selection buttons column with CanvasTexture + 3D raised push buttons
  const stripTex = createButtonStripTexture(THREE);
  const stripMat = new THREE.MeshStandardMaterial({
    color: stripTex ? 0xffffff : 0x22262b,
    map: stripTex || null,
    emissive: 0x222222,
    emissiveIntensity: 0.28,
    metalness: 0.2,
    roughness: 0.35
  });
  const buttonStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.16, 0.56),
    stripMat
  );
  buttonStrip.position.set(ctrlX - 0.025, 1.02, D / 2 - 0.004);
  group.add(buttonStrip);

  // Physical raised selection buttons next to labels
  const btnGeo = new THREE.BoxGeometry(0.036, 0.048, 0.026);
  for (let i = 0; i < 6; i++) {
    const btn = new THREE.Mesh(btnGeo, trimSteelMat);
    btn.position.set(ctrlX + 0.075, 1.24 - i * 0.088, D / 2 + 0.005);
    group.add(btn);
  }

  // Coin return cup lower right
  const coinCup = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.085, 0.03),
    darkRecessMat
  );
  coinCup.position.set(ctrlX, 0.62, D / 2 - 0.002);
  group.add(coinCup);

  // Armored lower dispenser flap / delivery bin
  const binFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.28, 0.06),
    armorSteelMat
  );
  binFrame.position.set(-0.14, 0.38, D / 2 - 0.025);
  group.add(binFrame);

  const binCavity = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.20, 0.05),
    darkRecessMat
  );
  binCavity.position.set(-0.14, 0.38, D / 2 - 0.015);
  group.add(binCavity);

  // Hinged push flap inside cavity
  const flap = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.14, 0.018),
    trimSteelMat
  );
  flap.position.set(-0.14, 0.40, D / 2 + 0.008);
  flap.rotation.x = 0.18;
  group.add(flap);

  // Heavy security padlock hasp bar on right door seam
  const lockBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.30, 0.038),
    trimSteelMat
  );
  lockBar.position.set(0.195, 1.04, D / 2 + 0.004);
  group.add(lockBar);

  // Rear cooling ventilation grille slats
  const grilleRecess = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.56, 0.025),
    darkRecessMat
  );
  grilleRecess.position.set(0, 0.46, -D / 2 + 0.012);
  group.add(grilleRecess);

  const louverGeo = new THREE.BoxGeometry(0.72, 0.018, 0.03);
  for (let i = 0; i < 10; i++) {
    const louver = new THREE.Mesh(louverGeo, armorSteelMat);
    louver.position.set(0, 0.24 + i * 0.048, -D / 2 + 0.002);
    louver.rotation.x = 0.35;
    group.add(louver);
  }

  // Side intake louver vents
  const sideLouverGeo = new THREE.BoxGeometry(0.02, 0.016, 0.36);
  for (const sx of [-W / 2 + 0.016, W / 2 - 0.016]) {
    for (let i = 0; i < 5; i++) {
      const sLouver = new THREE.Mesh(sideLouverGeo, armorSteelMat);
      sLouver.position.set(sx, 0.26 + i * 0.045, -0.10);
      group.add(sLouver);
    }
  }

  // Side armor reinforcement plates with bolts
  if (options.heavyArmor !== false) {
    for (const sx of [-W / 2 + 0.012, W / 2 - 0.012]) {
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.016, 0.90, 0.56),
        armorSteelMat
      );
      plate.position.set(sx, 1.15, -0.02);
      group.add(plate);
    }
  }

  applyShadows(group);
  return group;
}
