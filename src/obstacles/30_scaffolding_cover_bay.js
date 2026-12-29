function createCanvasTexture(THREE, width, height, drawFn, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function addShadowMesh(parent, geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addTubeBetween(THREE, parent, p1, p2, radius, material, radialSegments = 10) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  if (len < 0.0001) return null;
  const geo = new THREE.CylinderGeometry(radius, radius, len, radialSegments);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.addVectors(p1, p2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function createObstacle(THREE, options = {}) {
  const W = 2.2;
  const H = 2.2;
  const D = 1.1;

  const group = new THREE.Group();
  group.name = 'scaffolding_cover_bay';
  group.userData = {
    id: '30',
    slug: 'scaffolding_cover_bay',
    name: 'Módulo de Andamio Tubular',
    category: 'Estructuras Industriales',
    coverType: 'peek',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  // Textura procedural para plataforma metálica perforada
  const deckTex = createCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#5f676e';
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(0, (i * 19) % h, w, 4);
    }

    const cols = 12;
    const rows = 12;
    const stepX = w / cols;
    const stepY = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = (c + 0.5) * stepX;
        const cy = (r + 0.5) * stepY;
        ctx.fillStyle = '#7e878f';
        ctx.beginPath();
        ctx.arc(cx, cy, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#202428';
        ctx.beginPath();
        ctx.arc(cx, cy, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.strokeStyle = '#31363b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();
  }, 3, 2);

  // Textura procedural para zócalo amarillo con desgaste y franjas de precaución
  const toeTex = createCanvasTexture(THREE, 256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#d4a11c';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#2b2d30';
    for (let x = -64; x < w + 64; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 14, 0);
      ctx.lineTo(x - 6, h);
      ctx.lineTo(x - 20, h);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#dfb024';
    ctx.fillRect(0, 10, w, h - 20);
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(60,45,20,0.22)' : 'rgba(255,240,180,0.12)';
      const rx = (i * 73) % w;
      const ry = 8 + ((i * 29) % (h - 16));
      ctx.fillRect(rx, ry, 5 + (i % 7), 2);
    }
  }, 2, 1);

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xaab2ba,
    metalness: 0.78,
    roughness: 0.36
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x454c54,
    metalness: 0.72,
    roughness: 0.48
  });

  const clampMat = new THREE.MeshStandardMaterial({
    color: 0x626b73,
    metalness: 0.82,
    roughness: 0.38
  });

  const braceMat = new THREE.MeshStandardMaterial({
    color: 0x8f98a1,
    metalness: 0.75,
    roughness: 0.42
  });

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x8f979e,
    map: deckTex || null,
    metalness: 0.74,
    roughness: 0.46
  });

  const toeBoardMat = new THREE.MeshStandardMaterial({
    color: 0xe3b425,
    map: toeTex || null,
    metalness: 0.25,
    roughness: 0.62
  });

  const halfW = W / 2;
  const halfD = D / 2;
  const postInsetX = 0.08;
  const postInsetZ = 0.08;
  const px = halfW - postInsetX;
  const pz = halfD - postInsetZ;
  const postR = 0.026;
  const braceR = 0.015;
  const railR = 0.020;

  const basePlateH = 0.018;
  const basePlateW = 0.16;
  const screwCollarH = 0.07;
  const postBottomY = basePlateH;
  const postTopY = H - 0.02;
  const postLen = postTopY - postBottomY;

  const corners = [
    [-px, -pz],
    [px, -pz],
    [-px, pz],
    [px, pz]
  ];

  const basePlateGeo = new THREE.BoxGeometry(basePlateW, basePlateH, basePlateW);
  const boltGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.014, 6);
  const screwGeo = new THREE.CylinderGeometry(0.032, 0.036, screwCollarH, 10);
  const postGeo = new THREE.CylinderGeometry(postR, postR, postLen, 12);
  const capGeo = new THREE.CylinderGeometry(0.030, 0.030, 0.02, 12);
  const flangeRingGeo = new THREE.CylinderGeometry(0.046, 0.046, 0.016, 12);

  const deckY = 1.05;
  const railLowY = 0.18;
  const railMidY = 1.56;
  const railTopY = 2.02;
  const ringHeights = [railLowY, deckY - 0.02, railMidY, railTopY];

  corners.forEach(([x, z]) => {
    addShadowMesh(group, basePlateGeo, darkSteelMat, x, basePlateH / 2, z);

    const bo = 0.056;
    [[-bo, -bo], [bo, -bo], [-bo, bo], [bo, bo]].forEach(([bx, bz]) => {
      addShadowMesh(group, boltGeo, clampMat, x + bx, basePlateH + 0.007, z + bz);
    });

    addShadowMesh(group, screwGeo, darkSteelMat, x, basePlateH + screwCollarH / 2, z);
    addShadowMesh(group, postGeo, steelMat, x, postBottomY + postLen / 2, z);

    ringHeights.forEach((ry) => {
      addShadowMesh(group, flangeRingGeo, clampMat, x, ry, z);
    });

    addShadowMesh(group, capGeo, darkSteelMat, x, postTopY + 0.01, z);
  });

  const longRailHeights = [railLowY, deckY - 0.02, railTopY];
  longRailHeights.forEach((ry) => {
    addTubeBetween(
      THREE, group,
      new THREE.Vector3(-px, ry, -pz),
      new THREE.Vector3(px, ry, -pz),
      railR, steelMat
    );
    addTubeBetween(
      THREE, group,
      new THREE.Vector3(-px, ry, pz),
      new THREE.Vector3(px, ry, pz),
      railR, steelMat
    );
  });

  addTubeBetween(
    THREE, group,
    new THREE.Vector3(-px, railMidY, -pz),
    new THREE.Vector3(px, railMidY, -pz),
    railR * 0.88, steelMat
  );

  const sideRailHeights = [railLowY, deckY - 0.02, railMidY, railTopY];
  sideRailHeights.forEach((ry) => {
    addTubeBetween(
      THREE, group,
      new THREE.Vector3(-px, ry, -pz),
      new THREE.Vector3(-px, ry, pz),
      railR, steelMat
    );
    addTubeBetween(
      THREE, group,
      new THREE.Vector3(px, ry, -pz),
      new THREE.Vector3(px, ry, pz),
      railR, steelMat
    );
  });

  const clampBoxGeo = new THREE.BoxGeometry(0.056, 0.056, 0.056);
  const backZ = -pz - 0.032;
  addTubeBetween(
    THREE, group,
    new THREE.Vector3(-px, railLowY, backZ),
    new THREE.Vector3(px, deckY - 0.02, backZ),
    braceR, braceMat
  );
  addTubeBetween(
    THREE, group,
    new THREE.Vector3(px, railLowY, backZ),
    new THREE.Vector3(-px, deckY - 0.02, backZ),
    braceR, braceMat
  );
  addTubeBetween(
    THREE, group,
    new THREE.Vector3(-px, deckY - 0.02, backZ),
    new THREE.Vector3(px, railTopY, backZ),
    braceR, braceMat
  );
  addTubeBetween(
    THREE, group,
    new THREE.Vector3(px, deckY - 0.02, backZ),
    new THREE.Vector3(-px, railTopY, backZ),
    braceR, braceMat
  );

  addShadowMesh(group, clampBoxGeo, clampMat, 0, (railLowY + deckY - 0.02) / 2, backZ);
  addShadowMesh(group, clampBoxGeo, clampMat, 0, (deckY - 0.02 + railTopY) / 2, backZ);

  const leftX = -px - 0.03;
  addTubeBetween(
    THREE, group,
    new THREE.Vector3(leftX, railLowY, -pz),
    new THREE.Vector3(leftX, deckY - 0.02, pz),
    braceR, braceMat
  );
  addTubeBetween(
    THREE, group,
    new THREE.Vector3(leftX, railLowY, pz),
    new THREE.Vector3(leftX, deckY - 0.02, -pz),
    braceR, braceMat
  );
  addShadowMesh(group, clampBoxGeo, clampMat, leftX, (railLowY + deckY - 0.02) / 2, 0);

  const deckW = px * 2 - 0.04;
  const deckD = pz * 2 - 0.04;
  const deckThick = 0.042;
  const deckGeo = new THREE.BoxGeometry(deckW, deckThick, deckD);
  addShadowMesh(group, deckGeo, deckMat, 0, deckY, 0);

  const beamGeo = new THREE.BoxGeometry(deckW, 0.048, 0.032);
  addShadowMesh(group, beamGeo, darkSteelMat, 0, deckY - deckThick / 2 - 0.018, -0.26);
  addShadowMesh(group, beamGeo, darkSteelMat, 0, deckY - deckThick / 2 - 0.018, 0.0);
  addShadowMesh(group, beamGeo, darkSteelMat, 0, deckY - deckThick / 2 - 0.018, 0.26);

  const toeH = 0.14;
  const toeThick = 0.024;
  const toeY = deckY + deckThick / 2 + toeH / 2;
  const frontToeGeo = new THREE.BoxGeometry(deckW, toeH, toeThick);
  const sideToeGeo = new THREE.BoxGeometry(toeThick, toeH, deckD);

  addShadowMesh(group, frontToeGeo, toeBoardMat, 0, toeY, deckD / 2 - toeThick / 2);
  addShadowMesh(group, frontToeGeo, toeBoardMat, 0, toeY, -deckD / 2 + toeThick / 2);
  addShadowMesh(group, sideToeGeo, toeBoardMat, -deckW / 2 + toeThick / 2, toeY, 0);

  const ladderX = px - 0.06;
  const ladderZ1 = -0.22;
  const ladderZ2 = 0.22;
  const ladderBottomY = 0.02;
  const ladderTopY = 2.08;
  const ladderRailLen = ladderTopY - ladderBottomY;
  const ladderRailGeo = new THREE.CylinderGeometry(0.016, 0.016, ladderRailLen, 8);
  const ladderMidY = (ladderBottomY + ladderTopY) / 2;

  addShadowMesh(group, ladderRailGeo, darkSteelMat, ladderX, ladderMidY, ladderZ1);
  addShadowMesh(group, ladderRailGeo, darkSteelMat, ladderX, ladderMidY, ladderZ2);

  const bracketGeo = new THREE.BoxGeometry(0.08, 0.032, 0.032);
  [railLowY, deckY, railTopY].forEach((by) => {
    addShadowMesh(group, bracketGeo, clampMat, ladderX + 0.03, by, ladderZ1);
    addShadowMesh(group, bracketGeo, clampMat, ladderX + 0.03, by, ladderZ2);
  });

  const rungCount = 8;
  const rungGeo = new THREE.CylinderGeometry(0.012, 0.012, ladderZ2 - ladderZ1, 8);
  for (let i = 0; i < rungCount; i++) {
    const ry = 0.24 + i * 0.25;
    addShadowMesh(group, rungGeo, steelMat, ladderX, ry, 0, Math.PI / 2, 0, 0);
  }

  return group;
}
