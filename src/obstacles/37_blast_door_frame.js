export function createObstacle(THREE, options = {}) {
  const W = 2.4;
  const H = 2.35;
  const D = 0.9;

  const group = new THREE.Group();
  group.name = 'blast_door_frame';
  group.userData = {
    id: '37',
    slug: 'blast_door_frame',
    name: 'Marco de Compuerta Blindada',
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

  function createSteelTexture(seed, baseHex, addStencil) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const rand = makeSeededRandom(seed);

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 240; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const w = 10 + rand() * 70;
      const h = 1 + rand() * 4;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.07)';
      ctx.fillRect(x, y, w, h);
    }

    const bot = ctx.createLinearGradient(0, 390, 0, 512);
    bot.addColorStop(0, 'rgba(0,0,0,0)');
    bot.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = bot;
    ctx.fillRect(0, 390, 512, 122);

    for (let i = 0; i < 90; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      ctx.fillStyle = 'rgba(120,66,34,0.18)';
      ctx.fillRect(x, y, 2 + rand() * 8, 2 + rand() * 6);
    }

    if (addStencil) {
      ctx.fillStyle = 'rgba(235, 224, 185, 0.78)';
      ctx.font = 'bold 54px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('B-04', 256, 118);

      ctx.font = 'bold 20px monospace';
      ctx.fillText('ACCESO BLINDADO', 256, 152);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  function createHazardStripeTexture(repeatX) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#d4a017';
    ctx.fillRect(0, 0, 256, 64);

    ctx.fillStyle = '#1b1d1f';
    for (let x = -64; x < 320; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 64);
      ctx.lineTo(x + 32, 64);
      ctx.lineTo(x + 64, 0);
      ctx.lineTo(x + 32, 0);
      ctx.closePath();
      ctx.fill();
    }

    const rand = makeSeededRandom(3799);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = 'rgba(40,36,30,0.28)';
      ctx.fillRect(rand() * 256, rand() * 64, 3 + rand() * 8, 1 + rand() * 3);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(repeatX || 1, 1);
    tex.needsUpdate = true;
    return tex;
  }

  function createMesh(geo, mat, parent, x, y, z, rx, ry, rz) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) {
      m.rotation.set(rx || 0, ry || 0, rz || 0);
    }
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  const frameMat = new THREE.MeshStandardMaterial({
    map: createSteelTexture(3701, '#434a52', false),
    metalness: 0.72,
    roughness: 0.52
  });

  const doorMat = new THREE.MeshStandardMaterial({
    map: createSteelTexture(3702, '#505860', true),
    metalness: 0.76,
    roughness: 0.46
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x262a2e,
    metalness: 0.78,
    roughness: 0.48
  });

  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x9b2c24,
    metalness: 0.48,
    roughness: 0.45
  });

  const boltMat = new THREE.MeshStandardMaterial({
    color: 0x767f87,
    metalness: 0.85,
    roughness: 0.34
  });

  const hazardWideMat = new THREE.MeshStandardMaterial({
    map: createHazardStripeTexture(4),
    metalness: 0.22,
    roughness: 0.65
  });

  const hazardJambMat = new THREE.MeshStandardMaterial({
    map: createHazardStripeTexture(1),
    metalness: 0.22,
    roughness: 0.65
  });

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x162229,
    metalness: 0.35,
    roughness: 0.22
  });

  const jambW = 0.42;
  const lintelH = 0.44;
  const thresholdH = 0.09;
  const frameD = 0.56;
  const halfW = W / 2;

  createMesh(new THREE.BoxGeometry(W, thresholdH, D - 0.08), darkSteelMat, group, 0, thresholdH / 2, 0);

  const ribGeo = new THREE.BoxGeometry(W - 0.24, 0.014, 0.032);
  for (let z = -0.32; z <= 0.32; z += 0.09) {
    createMesh(ribGeo, boltMat, group, 0, thresholdH + 0.007, z);
  }

  const jambH = H - thresholdH;
  const jambGeo = new THREE.BoxGeometry(jambW, jambH, frameD);
  const leftJambX = -halfW + jambW / 2;
  const rightJambX = halfW - jambW / 2;
  createMesh(jambGeo, frameMat, group, leftJambX, thresholdH + jambH / 2, 0);
  createMesh(jambGeo, frameMat, group, rightJambX, thresholdH + jambH / 2, 0);

  createMesh(new THREE.BoxGeometry(W, lintelH, frameD + 0.08), frameMat, group, 0, H - lintelH / 2, 0);

  const lintelStripeGeo = new THREE.BoxGeometry(W - 0.08, 0.13, 0.02);
  createMesh(lintelStripeGeo, hazardWideMat, group, 0, H - lintelH + 0.09, (frameD + 0.08) / 2 + 0.008);
  createMesh(lintelStripeGeo, hazardWideMat, group, 0, H - lintelH + 0.09, -(frameD + 0.08) / 2 - 0.008);

  const jambStripeGeo = new THREE.BoxGeometry(jambW - 0.08, 0.22, 0.018);
  createMesh(jambStripeGeo, hazardJambMat, group, leftJambX, 0.24, frameD / 2 + 0.008);
  createMesh(jambStripeGeo, hazardJambMat, group, rightJambX, 0.24, frameD / 2 + 0.008);

  const gussetShape = new THREE.Shape();
  gussetShape.moveTo(0, 0);
  gussetShape.lineTo(0.24, 0);
  gussetShape.lineTo(0, 0.28);
  gussetShape.closePath();

  const gussetGeo = new THREE.ExtrudeGeometry(gussetShape, {
    depth: 0.048,
    bevelEnabled: false
  });
  gussetGeo.translate(0, 0, -0.024);

  const openingHalfW = halfW - jambW;
  const innerTopY = H - lintelH;

  for (let side = -1; side <= 1; side += 2) {
    for (let zSide = -1; zSide <= 1; zSide += 2) {
      const gz = zSide * (frameD / 2 - 0.045);
      const gx = side * openingHalfW;
      const rotZ = side === -1 ? -Math.PI / 2 : Math.PI;
      createMesh(gussetGeo, darkSteelMat, group, gx, innerTopY, gz, 0, 0, rotZ);
    }
  }

  const baseGussetShape = new THREE.Shape();
  baseGussetShape.moveTo(0, 0);
  baseGussetShape.lineTo(0.16, 0);
  baseGussetShape.lineTo(0, 0.28);
  baseGussetShape.closePath();
  const baseGussetGeo = new THREE.ExtrudeGeometry(baseGussetShape, {
    depth: 0.045,
    bevelEnabled: false
  });
  baseGussetGeo.translate(0, 0, -0.0225);

  for (let side = -1; side <= 1; side += 2) {
    for (let zSide = -1; zSide <= 1; zSide += 2) {
      const gx = side * (halfW - 0.19);
      const gz = zSide * (frameD / 2 - 0.005);
      const ry = zSide === 1 ? -Math.PI / 2 : Math.PI / 2;
      createMesh(baseGussetGeo, darkSteelMat, group, gx, thresholdH, gz, 0, ry, 0);
    }
  }

  const boltGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.032, 6);
  const boltYs = [0.48, 0.88, 1.28, 1.68];
  for (let i = 0; i < boltYs.length; i++) {
    createMesh(boltGeo, boltMat, group, leftJambX - 0.12, boltYs[i], frameD / 2 + 0.01, Math.PI / 2, 0, 0);
    createMesh(boltGeo, boltMat, group, rightJambX + 0.12, boltYs[i], frameD / 2 + 0.01, Math.PI / 2, 0, 0);
    createMesh(boltGeo, boltMat, group, leftJambX - 0.12, boltYs[i], -frameD / 2 - 0.01, Math.PI / 2, 0, 0);
    createMesh(boltGeo, boltMat, group, rightJambX + 0.12, boltYs[i], -frameD / 2 - 0.01, Math.PI / 2, 0, 0);
  }

  const hingePivot = new THREE.Group();
  hingePivot.position.set(-openingHalfW, 0, -0.18);
  hingePivot.rotation.y = -0.34;
  group.add(hingePivot);

  const barrelGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.16, 12);
  const hingeYs = [0.44, 1.0, 1.56];
  for (let i = 0; i < hingeYs.length; i++) {
    createMesh(barrelGeo, darkSteelMat, group, -openingHalfW + 0.01, hingeYs[i], -0.18);
  }

  const doorW = openingHalfW * 2 - 0.03;
  const doorH = innerTopY - thresholdH - 0.02;
  const doorThick = 0.14;
  const doorCenterX = doorW / 2 + 0.015;
  const doorCenterY = thresholdH + 0.01 + doorH / 2;

  createMesh(new THREE.BoxGeometry(doorW, doorH, doorThick), doorMat, hingePivot, doorCenterX, doorCenterY, 0);

  const rimThick = 0.085;
  createMesh(new THREE.BoxGeometry(doorW, rimThick, 0.025), darkSteelMat, hingePivot, doorCenterX, doorCenterY + doorH / 2 - rimThick / 2, doorThick / 2 + 0.012);
  createMesh(new THREE.BoxGeometry(doorW, rimThick, 0.025), darkSteelMat, hingePivot, doorCenterX, doorCenterY - doorH / 2 + rimThick / 2, doorThick / 2 + 0.012);
  createMesh(new THREE.BoxGeometry(rimThick, doorH, 0.025), darkSteelMat, hingePivot, doorCenterX - doorW / 2 + rimThick / 2, doorCenterY, doorThick / 2 + 0.012);
  createMesh(new THREE.BoxGeometry(rimThick, doorH, 0.025), darkSteelMat, hingePivot, doorCenterX + doorW / 2 - rimThick / 2, doorCenterY, doorThick / 2 + 0.012);

  createMesh(new THREE.BoxGeometry(0.46, 0.14, 0.036), darkSteelMat, hingePivot, doorCenterX, doorCenterY + 0.42, doorThick / 2 + 0.016);
  createMesh(new THREE.BoxGeometry(0.36, 0.072, 0.02), glassMat, hingePivot, doorCenterX, doorCenterY + 0.42, doorThick / 2 + 0.028);

  const edgeBoltGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.09, 10);
  const edgeBoltYs = [0.46, 1.0, 1.54];
  for (let i = 0; i < edgeBoltYs.length; i++) {
    createMesh(edgeBoltGeo, boltMat, hingePivot, doorW + 0.04, edgeBoltYs[i], 0, 0, 0, Math.PI / 2);
  }

  const wheelX = doorCenterX + 0.08;
  const wheelY = doorCenterY - 0.12;
  const wheelZ = doorThick / 2 + 0.10;

  createMesh(new THREE.CylinderGeometry(0.085, 0.10, 0.04, 14), darkSteelMat, hingePivot, wheelX, wheelY, doorThick / 2 + 0.02, Math.PI / 2, 0, 0);
  createMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.10, 12), boltMat, hingePivot, wheelX, wheelY, doorThick / 2 + 0.06, Math.PI / 2, 0, 0);

  createMesh(new THREE.TorusGeometry(0.24, 0.026, 10, 24), wheelMat, hingePivot, wheelX, wheelY, wheelZ);
  createMesh(new THREE.CylinderGeometry(0.06, 0.06, 0.042, 14), wheelMat, hingePivot, wheelX, wheelY, wheelZ, Math.PI / 2, 0, 0);

  const spokeGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.44, 8);
  for (let i = 0; i < 3; i++) {
    createMesh(spokeGeo, wheelMat, hingePivot, wheelX, wheelY, wheelZ, 0, 0, (i * Math.PI) / 3);
  }

  const rodGeoV = new THREE.CylinderGeometry(0.014, 0.014, 1.38, 8);
  const rodGeoH = new THREE.CylinderGeometry(0.014, 0.014, 1.12, 8);
  createMesh(rodGeoV, boltMat, hingePivot, wheelX, wheelY, doorThick / 2 + 0.032);
  createMesh(rodGeoH, boltMat, hingePivot, wheelX, wheelY, doorThick / 2 + 0.032, 0, 0, Math.PI / 2);

  createMesh(new THREE.BoxGeometry(0.18, 0.10, 0.08), darkSteelMat, group, rightJambX - 0.12, H - 0.12, (frameD + 0.08) / 2 + 0.04);
  createMesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 12), wheelMat, group, rightJambX - 0.12, H - 0.12, (frameD + 0.08) / 2 + 0.082, Math.PI / 2, 0, 0);

  return group;
}
