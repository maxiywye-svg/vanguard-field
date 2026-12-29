function createCanvasTexture(THREE, width, height, drawFn) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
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

export function createObstacle(THREE, options = {}) {
  const W = 1.5;
  const H = 1.75;
  const D = 1.15;

  const group = new THREE.Group();
  group.name = 'electrical_transformer_box';
  group.userData = {
    id: '33',
    slug: 'electrical_transformer_box',
    name: 'Gabinete Transformador Urbano',
    category: 'Estructuras Industriales',
    coverType: 'mid',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  // Textura procedural para base de concreto
  const concreteTex = createCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#9b9e9c';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      const shade = 120 + ((i * 53) % 70);
      ctx.fillStyle = `rgba(${shade},${shade},${shade - 2},0.28)`;
      const px = (i * 97) % w;
      const py = (i * 41) % h;
      ctx.fillRect(px, py, 2 + (i % 3), 2 + (i % 2));
    }
    ctx.strokeStyle = 'rgba(60,62,60,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, w - 4, h - 4);
  });

  // Textura procedural para cartel amarillo de alta tensión
  const warningTex = createCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#e8be20';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#181818';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    ctx.beginPath();
    ctx.moveTo(w / 2, 34);
    ctx.lineTo(w - 50, 152);
    ctx.lineTo(50, 152);
    ctx.closePath();
    ctx.fillStyle = '#f2ca2a';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#181818';
    ctx.stroke();

    ctx.fillStyle = '#181818';
    ctx.beginPath();
    ctx.moveTo(w / 2 + 8, 66);
    ctx.lineTo(w / 2 - 16, 108);
    ctx.lineTo(w / 2 + 2, 108);
    ctx.lineTo(w / 2 - 10, 140);
    ctx.lineTo(w / 2 + 18, 98);
    ctx.lineTo(w / 2, 98);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#181818';
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('PELIGRO', w / 2, 198);
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('ALTA TENSION', w / 2, 228);
  });

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xa5a8a6,
    map: concreteTex || null,
    metalness: 0.04,
    roughness: 0.94
  });

  const cabinetGreenMat = new THREE.MeshStandardMaterial({
    color: 0x355744,
    metalness: 0.56,
    roughness: 0.44
  });

  const cabinetDarkMat = new THREE.MeshStandardMaterial({
    color: 0x26382e,
    metalness: 0.62,
    roughness: 0.52
  });

  const finMat = new THREE.MeshStandardMaterial({
    color: 0x2d4a3a,
    metalness: 0.64,
    roughness: 0.48
  });

  const hardwareMat = new THREE.MeshStandardMaterial({
    color: 0x7b838a,
    metalness: 0.85,
    roughness: 0.32
  });

  const warningMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: warningTex || null,
    metalness: 0.14,
    roughness: 0.55
  });

  const baseH = 0.22;
  const baseW = 1.48;
  const baseD = 1.12;
  const baseGeo = new THREE.BoxGeometry(baseW, baseH, baseD);
  addShadowMesh(group, baseGeo, concreteMat, 0, baseH / 2, 0);

  const capGeo = new THREE.BoxGeometry(baseW - 0.06, 0.04, baseD - 0.06);
  addShadowMesh(group, capGeo, concreteMat, 0, baseH + 0.02, 0);

  const anchorGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.025, 6);
  const ax = 0.64;
  const az = 0.46;
  [[-ax, -az], [ax, -az], [-ax, az], [ax, az]].forEach(([x, z]) => {
    addShadowMesh(group, anchorGeo, hardwareMat, x, baseH + 0.048, z);
  });

  const plinthY = baseH + 0.04;
  const plinthH = 0.09;
  const bodyW = 1.24;
  const bodyD = 0.86;
  const plinthGeo = new THREE.BoxGeometry(bodyW + 0.04, plinthH, bodyD + 0.04);
  addShadowMesh(group, plinthGeo, cabinetDarkMat, 0, plinthY + plinthH / 2, 0);

  const bodyBottomY = plinthY + plinthH;
  const bodyH = 1.28;
  const bodyMidY = bodyBottomY + bodyH / 2;
  const bodyGeo = new THREE.BoxGeometry(bodyW, bodyH, bodyD);
  addShadowMesh(group, bodyGeo, cabinetGreenMat, 0, bodyMidY, 0);

  const roofY = bodyBottomY + bodyH;
  const roofGeo = new THREE.BoxGeometry(bodyW + 0.14, 0.09, bodyD + 0.14);
  addShadowMesh(group, roofGeo, cabinetDarkMat, 0, roofY + 0.045, 0);
  const crownGeo = new THREE.BoxGeometry(bodyW + 0.08, 0.03, bodyD + 0.08);
  addShadowMesh(group, crownGeo, cabinetGreenMat, 0, roofY + 0.105, 0);

  const finH = 1.04;
  const finThick = 0.018;
  const finDepth = 0.12;
  const finY = bodyMidY - 0.02;

  const sideFinGeo = new THREE.BoxGeometry(finDepth, finH, finThick);
  const sideFinCount = 8;
  for (let i = 0; i < sideFinCount; i++) {
    const fz = -bodyD / 2 + 0.08 + i * ((bodyD - 0.16) / (sideFinCount - 1));
    addShadowMesh(group, sideFinGeo, finMat, bodyW / 2 + finDepth / 2 - 0.005, finY, fz);
    addShadowMesh(group, sideFinGeo, finMat, -bodyW / 2 - finDepth / 2 + 0.005, finY, fz);
  }

  const sideHeaderGeo = new THREE.BoxGeometry(finDepth * 0.65, 0.045, bodyD - 0.12);
  addShadowMesh(group, sideHeaderGeo, cabinetDarkMat, bodyW / 2 + 0.035, finY + finH / 2 - 0.08, 0);
  addShadowMesh(group, sideHeaderGeo, cabinetDarkMat, bodyW / 2 + 0.035, finY - finH / 2 + 0.08, 0);
  addShadowMesh(group, sideHeaderGeo, cabinetDarkMat, -bodyW / 2 - 0.035, finY + finH / 2 - 0.08, 0);
  addShadowMesh(group, sideHeaderGeo, cabinetDarkMat, -bodyW / 2 - 0.035, finY - finH / 2 + 0.08, 0);

  const backFinGeo = new THREE.BoxGeometry(finThick, finH, finDepth);
  const backFinCount = 11;
  for (let i = 0; i < backFinCount; i++) {
    const fx = -bodyW / 2 + 0.09 + i * ((bodyW - 0.18) / (backFinCount - 1));
    addShadowMesh(group, backFinGeo, finMat, fx, finY, -bodyD / 2 - finDepth / 2 + 0.005);
  }

  const backHeaderGeo = new THREE.BoxGeometry(bodyW - 0.14, 0.045, finDepth * 0.65);
  addShadowMesh(group, backHeaderGeo, cabinetDarkMat, 0, finY + finH / 2 - 0.08, -bodyD / 2 - 0.035);
  addShadowMesh(group, backHeaderGeo, cabinetDarkMat, 0, finY - finH / 2 + 0.08, -bodyD / 2 - 0.035);

  const frontZ = bodyD / 2;
  const doorW = bodyW / 2 - 0.045;
  const doorH = bodyH - 0.12;
  const doorGeo = new THREE.BoxGeometry(doorW, doorH, 0.028);

  const leftDoorX = -doorW / 2 - 0.012;
  const rightDoorX = doorW / 2 + 0.012;
  addShadowMesh(group, doorGeo, cabinetGreenMat, leftDoorX, bodyMidY, frontZ + 0.012);
  addShadowMesh(group, doorGeo, cabinetGreenMat, rightDoorX, bodyMidY, frontZ + 0.012);

  const seamGeo = new THREE.BoxGeometry(0.022, doorH + 0.02, 0.032);
  addShadowMesh(group, seamGeo, cabinetDarkMat, 0, bodyMidY, frontZ + 0.011);

  const hingeGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.085, 8);
  [-0.38, 0.0, 0.38].forEach((hy) => {
    addShadowMesh(group, hingeGeo, hardwareMat, -bodyW / 2 + 0.028, bodyMidY + hy, frontZ + 0.026);
    addShadowMesh(group, hingeGeo, hardwareMat, bodyW / 2 - 0.028, bodyMidY + hy, frontZ + 0.026);
  });

  const handleBaseGeo = new THREE.CylinderGeometry(0.026, 0.028, 0.016, 12);
  const handleShaftGeo = new THREE.BoxGeometry(0.022, 0.022, 0.04);
  const handleArmGeo = new THREE.BoxGeometry(0.11, 0.022, 0.02);

  [-1, 1].forEach((side) => {
    const hx = side * 0.095;
    const hy = bodyMidY - 0.02;
    addShadowMesh(group, handleBaseGeo, hardwareMat, hx, hy, frontZ + 0.03, Math.PI / 2, 0, 0);
    addShadowMesh(group, handleShaftGeo, hardwareMat, hx, hy, frontZ + 0.046);
    addShadowMesh(group, handleArmGeo, hardwareMat, hx + side * 0.045, hy, frontZ + 0.062);
  });

  const signGeo = new THREE.BoxGeometry(0.29, 0.29, 0.008);
  addShadowMesh(group, signGeo, warningMat, leftDoorX, bodyMidY + 0.24, frontZ + 0.03);

  const gaugeRingGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.022, 16);
  const gaugeFaceGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.025, 16);
  const gaugeFaceMat = new THREE.MeshStandardMaterial({
    color: 0xd4dbdf,
    metalness: 0.35,
    roughness: 0.28
  });
  addShadowMesh(group, gaugeRingGeo, cabinetDarkMat, rightDoorX, bodyMidY + 0.28, frontZ + 0.028, Math.PI / 2, 0, 0);
  addShadowMesh(group, gaugeFaceGeo, gaugeFaceMat, rightDoorX, bodyMidY + 0.28, frontZ + 0.03, Math.PI / 2, 0, 0);

  const lugGeo = new THREE.BoxGeometry(0.06, 0.08, 0.026);
  addShadowMesh(group, lugGeo, cabinetDarkMat, bodyW / 2 + 0.02, roofY - 0.06, frontZ - 0.08);
  addShadowMesh(group, lugGeo, cabinetDarkMat, -bodyW / 2 - 0.02, roofY - 0.06, frontZ - 0.08);

  return group;
}
