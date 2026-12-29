export function createObstacle(THREE, options = {}) {
  const W = 2.2;
  const H = 2.2;
  const D = 0.85;

  const group = new THREE.Group();
  group.name = 'warehouse_pallet_rack';
  group.userData = {
    id: '52',
    slug: 'warehouse_pallet_rack',
    name: 'Estantería Industrial de Almacén',
    category: 'Almacén y Logística',
    coverType: 'peek',
    destructible: false,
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

  function createWoodTexture() {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#b98b56';
    ctx.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 2) {
      const shade = Math.floor(Math.sin(y * 0.23) * 14 + (Math.random() - 0.5) * 12);
      ctx.fillStyle = 'rgb(' + (182 + shade) + ',' + (136 + shade) + ',' + (84 + shade) + ')';
      ctx.fillRect(0, y, 256, 2);
    }
    ctx.strokeStyle = 'rgba(70,42,18,0.45)';
    ctx.lineWidth = 2;
    for (let py = 32; py < 128; py += 32) {
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(256, py);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createCardboardTexture(labelText) {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#c49664';
    ctx.fillRect(0, 0, 256, 192);
    for (let y = 0; y < 192; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(90,60,30,0.08)' : 'rgba(255,230,190,0.06)';
      ctx.fillRect(0, y, 256, 2);
    }
    ctx.fillStyle = '#d4b37f';
    ctx.fillRect(0, 82, 256, 28);
    ctx.fillStyle = '#2b241d';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labelText, 128, 52);
    ctx.strokeStyle = '#2b241d';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 124, 92, 48);
    ctx.font = '14px Arial, sans-serif';
    ctx.fillText('FRAGILE', 64, 153);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  function createSafetySignTexture() {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 10;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CARGA MAX', 128, 52);
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.fillText('1500 KG / NIVEL', 128, 96);
    return new THREE.CanvasTexture(canvas);
  }

  const blueSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1d4e89,
    metalness: 0.72,
    roughness: 0.38
  });
  const orangeBeamMat = new THREE.MeshStandardMaterial({
    color: 0xe6651c,
    metalness: 0.58,
    roughness: 0.42
  });
  const footPlateMat = new THREE.MeshStandardMaterial({
    color: 0x374151,
    metalness: 0.85,
    roughness: 0.4
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xc29560,
    map: createWoodTexture() || null,
    metalness: 0.04,
    roughness: 0.86
  });
  const boxMatA = new THREE.MeshStandardMaterial({
    color: 0xc99c6b,
    map: createCardboardTexture('REF-A204') || null,
    metalness: 0.03,
    roughness: 0.88
  });
  const boxMatB = new THREE.MeshStandardMaterial({
    color: 0xb88b59,
    map: createCardboardTexture('LOG-B88') || null,
    metalness: 0.03,
    roughness: 0.9
  });
  const boxMatDark = new THREE.MeshStandardMaterial({
    color: 0xa47849,
    metalness: 0.03,
    roughness: 0.92
  });
  const plasticCrateMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    metalness: 0.08,
    roughness: 0.5
  });
  const signMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createSafetySignTexture() || null,
    metalness: 0.1,
    roughness: 0.5
  });

  const postW = 0.07;
  const postD = 0.07;
  const halfX = W / 2 - postW / 2;
  const halfZ = D / 2 - postD / 2;

  // 4 Vertical upright posts + bolted baseplates
  const postPositions = [
    [-halfX, -halfZ],
    [-halfX, halfZ],
    [halfX, -halfZ],
    [halfX, halfZ]
  ];
  const postGeo = new THREE.BoxGeometry(postW, H, postD);
  const footGeo = new THREE.BoxGeometry(0.13, 0.018, 0.13);
  const boltGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.025, 6);
  for (let i = 0; i < postPositions.length; i++) {
    const px = postPositions[i][0];
    const pz = postPositions[i][1];
    addMesh(group, footGeo, footPlateMat, px, 0.009, pz);
    addMesh(group, boltGeo, footPlateMat, px - 0.04, 0.02, pz - 0.04);
    addMesh(group, boltGeo, footPlateMat, px + 0.04, 0.02, pz + 0.04);
    addMesh(group, postGeo, blueSteelMat, px, H / 2, pz);
  }

  // Diagonal and horizontal side bracing on left and right frames
  const braceSpanZ = halfZ * 2;
  const braceStepY = 0.52;
  const diagLen = Math.sqrt(braceSpanZ * braceSpanZ + braceStepY * braceStepY);
  const diagAngle = Math.atan2(braceStepY, braceSpanZ);
  const braceHorizGeo = new THREE.BoxGeometry(0.024, 0.024, braceSpanZ);
  const braceDiagGeo = new THREE.BoxGeometry(0.022, 0.022, diagLen);

  const sidesX = [-halfX, halfX];
  for (let s = 0; s < sidesX.length; s++) {
    const sx = sidesX[s];
    for (let lvl = 0; lvl < 4; lvl++) {
      const y0 = 0.14 + lvl * braceStepY;
      addMesh(group, braceHorizGeo, blueSteelMat, sx, y0, 0);
      const sign = lvl % 2 === 0 ? 1 : -1;
      addMesh(group, braceDiagGeo, blueSteelMat, sx, y0 + braceStepY / 2, 0, sign * diagAngle, 0, 0);
    }
    addMesh(group, braceHorizGeo, blueSteelMat, sx, H - 0.08, 0);
  }

  // Orange horizontal load beams & wooden decking (3 shelf levels)
  const beamH = 0.085;
  const beamD = 0.055;
  const beamSpanX = W - postW * 2;
  const beamGeo = new THREE.BoxGeometry(beamSpanX, beamH, beamD);
  const shelfLevels = [0.22, 1.05, 1.88];
  const slatCount = 6;
  const slatW = (beamSpanX - 0.08) / slatCount - 0.015;
  const slatGeo = new THREE.BoxGeometry(slatW, 0.032, D - 0.08);
  const crossSupportGeo = new THREE.BoxGeometry(0.035, 0.035, D - beamD * 2);

  for (let l = 0; l < shelfLevels.length; l++) {
    const ly = shelfLevels[l];
    addMesh(group, beamGeo, orangeBeamMat, 0, ly, halfZ);
    addMesh(group, beamGeo, orangeBeamMat, 0, ly, -halfZ);

    // Steel cross support bars under deck
    for (let cx = -0.68; cx <= 0.68; cx += 0.68) {
      addMesh(group, crossSupportGeo, footPlateMat, cx, ly, 0);
    }

    // Wooden deck planks
    const deckY = ly + beamH / 2 + 0.016;
    for (let si = 0; si < slatCount; si++) {
      const sx = -beamSpanX / 2 + 0.04 + slatW / 2 + si * (slatW + 0.015);
      addMesh(group, slatGeo, woodMat, sx, deckY, 0);
    }
  }

  // Safety load capacity sign mounted on front-right upright
  addMesh(group, new THREE.PlaneGeometry(0.28, 0.14), signMat, halfX - 0.24, 1.48, halfZ + 0.037);

  // Helper to place a wooden pallet on a shelf
  function addShelfPallet(px, py, pz, pw, pd) {
    const ph = 0.09;
    addMesh(group, new THREE.BoxGeometry(pw, 0.018, pd), woodMat, px, py + ph - 0.009, pz);
    addMesh(group, new THREE.BoxGeometry(pw, 0.018, pd * 0.25), woodMat, px, py + 0.009, pz - pd * 0.35);
    addMesh(group, new THREE.BoxGeometry(pw, 0.018, pd * 0.25), woodMat, px, py + 0.009, pz + pd * 0.35);
    addMesh(group, new THREE.BoxGeometry(pw * 0.2, 0.054, pd * 0.8), woodMat, px - pw * 0.36, py + 0.045, pz);
    addMesh(group, new THREE.BoxGeometry(pw * 0.2, 0.054, pd * 0.8), woodMat, px + pw * 0.36, py + 0.045, pz);
    return py + ph;
  }

  // Cargo Level 1 (bottom shelf)
  const deck1 = shelfLevels[0] + beamH / 2 + 0.032;
  const p1Top = addShelfPallet(-0.52, deck1, 0, 0.86, 0.72);
  addMesh(group, new THREE.BoxGeometry(0.42, 0.34, 0.36), boxMatA, -0.7, p1Top + 0.17, 0.12);
  addMesh(group, new THREE.BoxGeometry(0.38, 0.3, 0.34), boxMatB, -0.32, p1Top + 0.15, -0.08);
  addMesh(group, new THREE.BoxGeometry(0.44, 0.28, 0.32), boxMatDark, -0.56, p1Top + 0.14, -0.18);
  addMesh(group, new THREE.BoxGeometry(0.36, 0.26, 0.32), boxMatA, -0.5, p1Top + 0.44, -0.02, 0, 0.12, 0);

  // Blue plastic storage bins on right side of Level 1
  addMesh(group, new THREE.BoxGeometry(0.48, 0.28, 0.56), plasticCrateMat, 0.45, deck1 + 0.14, 0.02);
  addMesh(group, new THREE.BoxGeometry(0.48, 0.28, 0.56), plasticCrateMat, 0.45, deck1 + 0.42, -0.02);

  // Cargo Level 2 (middle shelf — kept sparse in center for peek sightlines)
  const deck2 = shelfLevels[1] + beamH / 2 + 0.032;
  addMesh(group, new THREE.BoxGeometry(0.48, 0.38, 0.46), boxMatB, -0.68, deck2 + 0.19, 0.02, 0, -0.08, 0);
  addMesh(group, new THREE.BoxGeometry(0.34, 0.24, 0.32), boxMatA, -0.64, deck2 + 0.5, -0.02, 0, 0.14, 0);
  addMesh(group, new THREE.BoxGeometry(0.52, 0.36, 0.44), boxMatA, 0.62, deck2 + 0.18, -0.04, 0, 0.06, 0);

  // Cargo Level 3 (top shelf — small partial boxes so rack stays readable)
  const deck3 = shelfLevels[2] + beamH / 2 + 0.032;
  addMesh(group, new THREE.BoxGeometry(0.46, 0.24, 0.42), boxMatDark, -0.58, deck3 + 0.12, 0);
  addMesh(group, new THREE.BoxGeometry(0.42, 0.22, 0.38), boxMatB, 0.28, deck3 + 0.11, 0.04, 0, -0.1, 0);

  return group;
}
