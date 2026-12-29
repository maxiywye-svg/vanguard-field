// 68_public_phone_pedestal.js - Cabina Telefonica Urbana (Three.js r128)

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

function createHeaderSignTexture(THREE) {
  return createCanvasTexture(THREE, 256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#0e4c8a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e7f2ff';
    ctx.fillRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#0e4c8a';
    ctx.fillRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TELEFONO', w / 2, h / 2 + 1);
  });
}

function createKeypadTexture(THREE) {
  return createCanvasTexture(THREE, 256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#cfd6dd';
    ctx.fillRect(0, 0, w, h);

    // LCD screen
    ctx.fillStyle = '#1d3228';
    ctx.fillRect(28, 22, w - 56, 56);
    ctx.fillStyle = '#8ef0b2';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TARJETA / MONEDA', w / 2, 55);

    // Instruction header
    ctx.fillStyle = '#143c66';
    ctx.fillRect(28, 92, w - 56, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('MARCAR 911 EMERGENCIAS', w / 2, 110);

    // Numeric keypad grid
    const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    const startX = 48;
    const startY = 136;
    const btnW = 46;
    const btnH = 34;
    const gapX = 12;
    const gapY = 10;

    labels.forEach((lbl, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const bx = startX + col * (btnW + gapX);
      const by = startY + row * (btnH + gapY);
      ctx.fillStyle = '#262b30';
      ctx.fillRect(bx, by, btnW, btnH);
      ctx.strokeStyle = '#9aa3ac';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, btnW, btnH);
      ctx.fillStyle = '#f5f7fa';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(lbl, bx + btnW / 2, by + btnH / 2 + 6);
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
  const W = 0.95;
  const H = 2.15;
  const D = 0.95;

  group.name = 'public_phone_pedestal';
  group.userData = {
    id: '68',
    slug: 'public_phone_pedestal',
    name: 'Cabina Telefonica Urbana',
    category: 'Mobiliario Urbano',
    coverType: 'high',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  const blueSteelMat = new THREE.MeshStandardMaterial({
    color: 0x16538e,
    metalness: 0.62,
    roughness: 0.34
  });
  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: 0xb4bdc6,
    metalness: 0.86,
    roughness: 0.28
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x262b31,
    metalness: 0.74,
    roughness: 0.44
  });
  const acrylicMat = new THREE.MeshStandardMaterial({
    color: 0xbcdcf2,
    metalness: 0.12,
    roughness: 0.14,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide
  });
  const lightHoodMat = new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    emissive: 0xbfe3ff,
    emissiveIntensity: 0.85,
    metalness: 0.1,
    roughness: 0.2
  });
  const handsetMat = new THREE.MeshStandardMaterial({
    color: 0x1c1f24,
    metalness: 0.28,
    roughness: 0.48
  });

  // Heavy circular/square anchored base plate
  const basePlate = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.18, 0.045, D - 0.18),
    darkSteelMat
  );
  basePlate.position.set(0, 0.0225, 0);
  group.add(basePlate);

  // Corner anchor bolts on base plate
  const boltGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.02, 6);
  for (const bx of [-0.32, 0.32]) {
    for (const bz of [-0.32, 0.32]) {
      const bolt = new THREE.Mesh(boltGeo, brushedSteelMat);
      bolt.position.set(bx, 0.052, bz);
      group.add(bolt);
    }
  }

  // Central structural pedestal column (slightly offset toward back)
  const columnZ = -0.14;
  const column = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.135, 1.92, 16),
    blueSteelMat
  );
  column.position.set(0, 1.005, columnZ);
  group.add(column);

  // Steel collar rings along the pedestal column
  for (const ry of [0.16, 0.90, 1.76]) {
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.055, 16),
      brushedSteelMat
    );
    collar.position.set(0, ry, columnZ);
    group.add(collar);
  }

  // Back mounting spine panel
  const spine = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 1.18, 0.12),
    darkSteelMat
  );
  spine.position.set(0, 1.32, -0.04);
  group.add(spine);

  // Curved acrylic side shields (Left & Right quarter-cylinders)
  const shieldRadius = 0.44;
  const shieldHeight = 1.08;
  const shieldY = 1.36;

  const rightShieldGeo = new THREE.CylinderGeometry(
    shieldRadius,
    shieldRadius,
    shieldHeight,
    18,
    1,
    true,
    0,
    Math.PI * 0.62
  );
  const rightShield = new THREE.Mesh(rightShieldGeo, acrylicMat);
  rightShield.position.set(0, shieldY, 0.02);
  rightShield.rotation.y = Math.PI * 0.12;
  group.add(rightShield);

  const leftShieldGeo = new THREE.CylinderGeometry(
    shieldRadius,
    shieldRadius,
    shieldHeight,
    18,
    1,
    true,
    Math.PI * 1.38,
    Math.PI * 0.62
  );
  const leftShield = new THREE.Mesh(leftShieldGeo, acrylicMat);
  leftShield.position.set(0, shieldY, 0.02);
  leftShield.rotation.y = -Math.PI * 0.12;
  group.add(leftShield);

  // Upper & lower curved frame arcs holding the acrylic shields
  const arcGeo = new THREE.TorusGeometry(shieldRadius, 0.022, 8, 24, Math.PI * 1.18);
  for (const ay of [shieldY - shieldHeight / 2, shieldY + shieldHeight / 2]) {
    const arc = new THREE.Mesh(arcGeo, blueSteelMat);
    arc.rotation.x = Math.PI / 2;
    arc.rotation.z = Math.PI * 0.91;
    arc.position.set(0, ay, 0.02);
    group.add(arc);
  }

  // Side vertical frame mullions
  const mullionGeo = new THREE.CylinderGeometry(0.018, 0.018, shieldHeight + 0.04, 10);
  for (const mx of [-0.41, 0.41]) {
    const mullion = new THREE.Mesh(mullionGeo, brushedSteelMat);
    mullion.position.set(mx, shieldY, 0.16);
    group.add(mullion);
  }

  // Illuminated top hood canopy
  const hoodBase = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.06, 0.18, D - 0.06),
    blueSteelMat
  );
  hoodBase.position.set(0, 1.98, 0);
  group.add(hoodBase);

  // Sloped top roof cap reaching Y=2.15
  const roofCap = new THREE.Mesh(
    new THREE.BoxGeometry(W, 0.08, D),
    brushedSteelMat
  );
  roofCap.position.set(0, 2.11, 0);
  group.add(roofCap);

  // Glowing underside diffuser light
  const diffuser = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.03, 0.56),
    lightHoodMat
  );
  diffuser.position.set(0, 1.88, 0.04);
  group.add(diffuser);

  // Illuminated "TELEFONO" signs on all 4 sides of hood
  const signTex = createHeaderSignTexture(THREE);
  const signMat = new THREE.MeshStandardMaterial({
    color: signTex ? 0xffffff : 0x0e4c8a,
    map: signTex || null,
    emissive: 0x2b6cb0,
    emissiveIntensity: 0.35,
    metalness: 0.15,
    roughness: 0.3
  });
  const signGeo = new THREE.PlaneGeometry(0.76, 0.13);
  const signOffsets = [
    { x: 0, z: D / 2 - 0.028, ry: 0 },
    { x: 0, z: -(D / 2 - 0.028), ry: Math.PI },
    { x: W / 2 - 0.028, z: 0, ry: Math.PI / 2 },
    { x: -(W / 2 - 0.028), z: 0, ry: -Math.PI / 2 }
  ];
  signOffsets.forEach((s) => {
    const sign = new THREE.Mesh(signGeo, signMat);
    sign.position.set(s.x, 1.98, s.z);
    sign.rotation.y = s.ry;
    group.add(sign);
  });

  // Interior telephone console box
  const consoleBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.52, 0.16),
    brushedSteelMat
  );
  consoleBox.position.set(0, 1.28, 0.08);
  group.add(consoleBox);

  // Keypad & LCD CanvasTexture faceplate
  const keypadTex = createKeypadTexture(THREE);
  const keypadMat = new THREE.MeshStandardMaterial({
    color: keypadTex ? 0xffffff : 0xcfd6dd,
    map: keypadTex || null,
    metalness: 0.4,
    roughness: 0.35
  });
  const faceplate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.44),
    keypadMat
  );
  faceplate.position.set(0.02, 1.28, 0.162);
  group.add(faceplate);

  // Coin/Card slot bezel on right edge of console
  const coinSlot = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.12, 0.03),
    darkSteelMat
  );
  coinSlot.position.set(0.16, 1.38, 0.165);
  group.add(coinSlot);

  // Handset cradle on left side of console
  const cradle = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.12, 0.06),
    darkSteelMat
  );
  cradle.position.set(-0.16, 1.34, 0.175);
  group.add(cradle);

  // Handset receiver
  const handsetBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.042, 0.22, 0.035),
    handsetMat
  );
  handsetBar.position.set(-0.16, 1.33, 0.215);
  group.add(handsetBar);
  for (const hy of [1.425, 1.235]) {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.028, 0.035, 10),
      handsetMat
    );
    cup.rotation.x = Math.PI / 2;
    cup.position.set(-0.16, hy, 0.20);
    group.add(cup);
  }

  // Armored flexible cord (curved tube)
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.16, 1.22, 0.21),
    new THREE.Vector3(-0.19, 1.05, 0.25),
    new THREE.Vector3(-0.14, 0.94, 0.20),
    new THREE.Vector3(-0.10, 1.03, 0.14)
  ]);
  const cordGeo = new THREE.TubeGeometry(cordCurve, 14, 0.008, 6, false);
  const cord = new THREE.Mesh(cordGeo, brushedSteelMat);
  group.add(cord);

  // Small metal writing shelf beneath the phone console
  const shelf = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.028, 0.26),
    brushedSteelMat
  );
  shelf.position.set(0, 0.92, 0.16);
  group.add(shelf);

  // Shelf support brackets
  const bracketGeo = new THREE.BoxGeometry(0.03, 0.10, 0.18);
  for (const bx of [-0.18, 0.18]) {
    const br = new THREE.Mesh(bracketGeo, darkSteelMat);
    br.position.set(bx, 0.86, 0.11);
    group.add(br);
  }

  // Directory tray on lower shelf side
  if (options.includeTray !== false) {
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.08, 0.16),
      blueSteelMat
    );
    tray.position.set(0.12, 0.85, 0.12);
    group.add(tray);
  }

  applyShadows(group);
  return group;
}
