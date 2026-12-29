export function createObstacle(THREE, options = {}) {
  const W = 1.2;
  const H = 1.18;
  const D = 1.0;

  const group = new THREE.Group();
  group.name = 'ibc_tank_1000l';
  group.userData = {
    id: '51',
    slug: 'ibc_tank_1000l',
    name: 'Tanque IBC de 1000L en Jaula',
    category: 'Almacén y Logística',
    coverType: 'low',
    destructible: true,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function addMesh(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  function createLabelTexture() {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 384;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#f2f0ea';
    ctx.fillRect(0, 0, 512, 384);

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 364);

    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(14, 14, 484, 72);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('IBC 1000L - UN31HA1', 256, 60);

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LIQUIDO INDUSTRIAL', 34, 134);

    ctx.font = '20px Arial, sans-serif';
    ctx.fillStyle = '#374151';
    ctx.fillText('CAPACIDAD: 1000 L / 264 GAL', 34, 174);
    ctx.fillText('LOTE: #2026-AR-051', 34, 206);
    ctx.fillText('PESO BRUTO: 1062 KG', 34, 238);
    ctx.fillText('HDPE - ALTA DENSIDAD', 34, 270);

    // GHS Diamond warning symbol
    ctx.save();
    ctx.translate(410, 198);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-48, -48, 96, 96);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 8;
    ctx.strokeRect(-48, -48, 96, 96);
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 46px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, 16);
    ctx.restore();

    // Barcode strip
    ctx.fillStyle = '#0f172a';
    const bars = [4, 2, 6, 2, 3, 5, 2, 4, 2, 6, 3, 2, 5, 2, 4, 3, 2, 6, 2, 3, 4, 2, 5, 3, 2, 4, 2, 6, 2, 3, 4, 2, 2, 5];
    let bx = 34;
    for (let i = 0; i < bars.length; i++) {
      if (i % 2 === 0) ctx.fillRect(bx, 298, bars[i] * 2.5, 48);
      bx += bars[i] * 2.5 + 3;
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  function createGalvanizedTexture() {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#b4bcc4';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 650; i++) {
      const v = 165 + Math.floor(Math.random() * 55);
      ctx.fillStyle = 'rgb(' + v + ',' + (v + 3) + ',' + (v + 7) + ')';
      const x = Math.random() * 128;
      const y = Math.random() * 128;
      const s = 2 + Math.random() * 8;
      ctx.fillRect(x, y, s, s * 0.6);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  const galvTex = createGalvanizedTexture();
  const galvMat = new THREE.MeshStandardMaterial({
    color: 0xc2c8ce,
    map: galvTex || null,
    metalness: 0.85,
    roughness: 0.34
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x3b424c,
    metalness: 0.78,
    roughness: 0.46
  });
  const hdpeMat = new THREE.MeshStandardMaterial({
    color: 0xe6eaf0,
    metalness: 0.04,
    roughness: 0.42,
    transparent: true,
    opacity: 0.84
  });
  const liquidMat = new THREE.MeshStandardMaterial({
    color: 0x2a7ab0,
    metalness: 0.08,
    roughness: 0.18,
    transparent: true,
    opacity: 0.76
  });
  const capRedMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    metalness: 0.08,
    roughness: 0.48
  });
  const valveWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.05,
    roughness: 0.45
  });
  const handleBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    metalness: 0.08,
    roughness: 0.42
  });
  const blackPlasticMat = new THREE.MeshStandardMaterial({
    color: 0x1f242b,
    metalness: 0.1,
    roughness: 0.68
  });

  // Pallet base (bottom at Y=0, top at Y=0.14)
  const palletH = 0.14;
  const deckH = 0.03;
  const blockH = palletH - deckH * 2;
  // Base skids (3 longitudinal runners along X)
  const skidZ = [-0.42, 0, 0.42];
  for (let i = 0; i < skidZ.length; i++) {
    addMesh(group, new THREE.BoxGeometry(W, deckH, 0.12), galvMat, 0, deckH / 2, skidZ[i]);
  }
  // Pallet corner and center feet/blocks
  const blockX = [-0.52, 0, 0.52];
  for (let xi = 0; xi < blockX.length; xi++) {
    for (let zi = 0; zi < skidZ.length; zi++) {
      const isCorner = xi !== 1 && zi !== 1;
      const mat = isCorner ? blackPlasticMat : darkMetalMat;
      addMesh(
        group,
        new THREE.BoxGeometry(0.13, blockH, 0.11),
        mat,
        blockX[xi],
        deckH + blockH / 2,
        skidZ[zi]
      );
    }
  }
  // Top deck tray
  addMesh(group, new THREE.BoxGeometry(W, deckH, D), galvMat, 0, palletH - deckH / 2, 0);
  // Metal lip around tray
  const lipH = 0.025;
  const lipT = 0.02;
  addMesh(group, new THREE.BoxGeometry(W, lipH, lipT), darkMetalMat, 0, palletH + lipH / 2, D / 2 - lipT / 2);
  addMesh(group, new THREE.BoxGeometry(W, lipH, lipT), darkMetalMat, 0, palletH + lipH / 2, -D / 2 + lipT / 2);
  addMesh(group, new THREE.BoxGeometry(lipT, lipH, D), darkMetalMat, W / 2 - lipT / 2, palletH + lipH / 2, 0);
  addMesh(group, new THREE.BoxGeometry(lipT, lipH, D), darkMetalMat, -W / 2 + lipT / 2, palletH + lipH / 2, 0);

  // Inner HDPE bladder tank
  const tankW = 1.1;
  const tankH = 0.96;
  const tankD = 0.9;
  const tankY = palletH + tankH / 2 + 0.01;
  addMesh(group, new THREE.BoxGeometry(tankW, tankH, tankD), hdpeMat, 0, tankY, 0);

  // Liquid fill inside bladder (~65% full)
  const fillLevel = options.fillLevel !== undefined ? Math.max(0.1, Math.min(0.9, options.fillLevel)) : 0.65;
  const liqH = tankH * fillLevel;
  addMesh(
    group,
    new THREE.BoxGeometry(tankW - 0.05, liqH, tankD - 0.05),
    liquidMat,
    0,
    palletH + 0.03 + liqH / 2,
    0
  );

  // Top molded recess & red screw cap
  const topY = palletH + 0.01 + tankH;
  addMesh(group, new THREE.CylinderGeometry(0.13, 0.14, 0.03, 20), hdpeMat, 0, topY + 0.015, 0);
  addMesh(group, new THREE.CylinderGeometry(0.095, 0.095, 0.05, 18), capRedMat, 0, topY + 0.04, 0);
  addMesh(group, new THREE.CylinderGeometry(0.045, 0.045, 0.06, 12), blackPlasticMat, 0.12, topY + 0.03, 0.08);
  // Graduation marks on front face of tank
  for (let i = 1; i <= 4; i++) {
    const my = palletH + 0.18 * i;
    addMesh(group, new THREE.BoxGeometry(0.08, 0.008, 0.008), darkMetalMat, 0.36, my, tankD / 2 + 0.003);
  }

  // Galvanized tubular steel cage
  const cageBottom = palletH + 0.01;
  const cageTop = H - 0.01;
  const cageH = cageTop - cageBottom;
  const cageW = W - 0.03;
  const cageD = D - 0.03;
  const tubeR = 0.013;

  // Vertical bars (front/back & left/right)
  const vxPositions = [-cageW / 2, -cageW * 0.25, 0, cageW * 0.25, cageW / 2];
  const vzPositions = [-cageD / 2, -cageD * 0.25, 0, cageD * 0.25, cageD / 2];
  const vGeo = new THREE.CylinderGeometry(tubeR, tubeR, cageH, 8);
  for (let i = 0; i < vxPositions.length; i++) {
    addMesh(group, vGeo, galvMat, vxPositions[i], cageBottom + cageH / 2, cageD / 2);
    addMesh(group, vGeo, galvMat, vxPositions[i], cageBottom + cageH / 2, -cageD / 2);
  }
  for (let i = 1; i < vzPositions.length - 1; i++) {
    addMesh(group, vGeo, galvMat, cageW / 2, cageBottom + cageH / 2, vzPositions[i]);
    addMesh(group, vGeo, galvMat, -cageW / 2, cageBottom + cageH / 2, vzPositions[i]);
  }

  // Horizontal rings around cage
  const hLevels = [cageBottom + 0.04, cageBottom + 0.28, cageBottom + 0.52, cageBottom + 0.76, cageTop];
  const hxGeo = new THREE.CylinderGeometry(tubeR, tubeR, cageW, 8);
  const hzGeo = new THREE.CylinderGeometry(tubeR, tubeR, cageD, 8);
  for (let i = 0; i < hLevels.length; i++) {
    const ly = hLevels[i];
    addMesh(group, hxGeo, galvMat, 0, ly, cageD / 2, 0, 0, Math.PI / 2);
    addMesh(group, hxGeo, galvMat, 0, ly, -cageD / 2, 0, 0, Math.PI / 2);
    addMesh(group, hzGeo, galvMat, cageW / 2, ly, 0, Math.PI / 2, 0, 0);
    addMesh(group, hzGeo, galvMat, -cageW / 2, ly, 0, Math.PI / 2, 0, 0);
  }

  // Top tie bars spanning across tank
  addMesh(group, hzGeo, galvMat, -0.24, cageTop, 0, Math.PI / 2, 0, 0);
  addMesh(group, hzGeo, galvMat, 0.24, cageTop, 0, Math.PI / 2, 0, 0);

  // Corner protectors at top
  const capGeo = new THREE.BoxGeometry(0.06, 0.05, 0.06);
  const corners = [
    [-cageW / 2, -cageD / 2],
    [cageW / 2, -cageD / 2],
    [-cageW / 2, cageD / 2],
    [cageW / 2, cageD / 2]
  ];
  for (let i = 0; i < corners.length; i++) {
    addMesh(group, capGeo, blackPlasticMat, corners[i][0], cageTop, corners[i][1]);
  }

  // Front identification label plate
  const labelTex = createLabelTexture();
  const labelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: labelTex || null,
    metalness: 0.08,
    roughness: 0.58
  });
  addMesh(group, new THREE.BoxGeometry(0.56, 0.42, 0.012), galvMat, 0, cageBottom + 0.64, cageD / 2 + 0.012);
  addMesh(group, new THREE.PlaneGeometry(0.52, 0.38), labelMat, 0, cageBottom + 0.64, cageD / 2 + 0.02);

  // Bottom discharge butterfly valve assembly (front face, slightly recessed)
  const valveZ = tankD / 2 + 0.015;
  const valveY = palletH + 0.11;
  addMesh(group, new THREE.CylinderGeometry(0.055, 0.065, 0.06, 16), valveWhiteMat, 0, valveY, valveZ, Math.PI / 2, 0, 0);
  addMesh(group, new THREE.CylinderGeometry(0.042, 0.042, 0.04, 14), capRedMat, 0, valveY, valveZ + 0.04, Math.PI / 2, 0, 0);
  // Valve handle lever
  addMesh(group, new THREE.BoxGeometry(0.024, 0.018, 0.08), handleBlueMat, 0, valveY + 0.06, valveZ + 0.015);
  addMesh(group, new THREE.BoxGeometry(0.11, 0.016, 0.022), handleBlueMat, 0.045, valveY + 0.065, valveZ + 0.045);

  return group;
}
