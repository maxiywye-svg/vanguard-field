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
  const W = 2.1;
  const H = 1.35;
  const D = 1.0;

  const group = new THREE.Group();
  group.name = 'generator_mobile_unit';
  group.userData = {
    id: '32',
    slug: 'generator_mobile_unit',
    name: 'Generador Eléctrico Industrial',
    category: 'Estructuras Industriales',
    coverType: 'mid',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  // Textura procedural para tablero de control
  const panelTex = createCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1f2328';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#555d66';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    ctx.fillStyle = '#18382c';
    ctx.fillRect(24, 24, 130, 56);
    ctx.strokeStyle = '#4f6d61';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 24, 130, 56);
    ctx.fillStyle = '#6dffb3';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('400V 50Hz', 34, 48);
    ctx.font = '14px monospace';
    ctx.fillText('RUN  1500RPM', 34, 70);

    const gauges = [
      { cx: 52, cy: 132, val: -0.6 },
      { cx: 122, cy: 132, val: 0.3 },
      { cx: 192, cy: 132, val: -0.2 }
    ];
    gauges.forEach((g) => {
      ctx.fillStyle = '#e5e9ed';
      ctx.beginPath();
      ctx.arc(g.cx, g.cy, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.strokeStyle = '#c42b2b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(g.cx, g.cy);
      ctx.lineTo(g.cx + Math.cos(g.val - Math.PI / 2) * 18, g.cy + Math.sin(g.val - Math.PI / 2) * 18);
      ctx.stroke();
    });

    const leds = [
      { x: 182, y: 38, col: '#22e068' },
      { x: 206, y: 38, col: '#f0b829' },
      { x: 230, y: 38, col: '#d93232' }
    ];
    leds.forEach((l) => {
      ctx.fillStyle = l.col;
      ctx.beginPath();
      ctx.arc(l.x, l.y, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#2d333b';
    ctx.fillRect(24, 180, 208, 48);
    ctx.fillStyle = '#c7cbd1';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('START   STOP   RESET', 36, 210);
  });

  // Textura procedural para franja lateral de advertencia
  const stripeTex = createCanvasTexture(THREE, 256, 48, (ctx, w, h) => {
    ctx.fillStyle = '#e0aa1d';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#22262b';
    for (let x = -48; x < w + 48; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 22, 0);
      ctx.lineTo(x + 2, h);
      ctx.lineTo(x - 20, h);
      ctx.closePath();
      ctx.fill();
    }
  });

  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xe0a519,
    metalness: 0.34,
    roughness: 0.44
  });

  const greyBodyMat = new THREE.MeshStandardMaterial({
    color: 0x4b535c,
    metalness: 0.58,
    roughness: 0.48
  });

  const skidMat = new THREE.MeshStandardMaterial({
    color: 0x262a2e,
    metalness: 0.72,
    roughness: 0.56
  });

  const exhaustMat = new THREE.MeshStandardMaterial({
    color: 0x62666b,
    metalness: 0.84,
    roughness: 0.42
  });

  const louverBackingMat = new THREE.MeshStandardMaterial({
    color: 0x16191c,
    metalness: 0.3,
    roughness: 0.85
  });

  const panelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: panelTex || null,
    metalness: 0.25,
    roughness: 0.5
  });

  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: stripeTex || null,
    metalness: 0.15,
    roughness: 0.65
  });

  const redStopMat = new THREE.MeshStandardMaterial({
    color: 0xcc2222,
    metalness: 0.2,
    roughness: 0.38
  });

  const skidH = 0.11;
  const skidW = 2.04;
  const skidRailD = 0.14;
  const skidRailZ = 0.39;
  const skidGeo = new THREE.BoxGeometry(skidW, skidH, skidRailD);
  addShadowMesh(group, skidGeo, skidMat, 0, skidH / 2, skidRailZ);
  addShadowMesh(group, skidGeo, skidMat, 0, skidH / 2, -skidRailZ);

  const tipGeo = new THREE.BoxGeometry(0.11, skidH * 0.72, skidRailD * 0.96);
  [-1, 1].forEach((side) => {
    addShadowMesh(group, tipGeo, skidMat, side * (skidW / 2 - 0.02), skidH * 0.55, skidRailZ, 0, 0, side * 0.38);
    addShadowMesh(group, tipGeo, skidMat, side * (skidW / 2 - 0.02), skidH * 0.55, -skidRailZ, 0, 0, side * 0.38);
  });

  const baseDeckY = skidH;
  const tankH = 0.13;
  const tankGeo = new THREE.BoxGeometry(1.92, tankH, 0.92);
  addShadowMesh(group, tankGeo, greyBodyMat, 0, baseDeckY + tankH / 2, 0);

  const forkPocketGeo = new THREE.BoxGeometry(0.18, 0.065, 0.94);
  addShadowMesh(group, forkPocketGeo, louverBackingMat, -0.44, baseDeckY + 0.055, 0);
  addShadowMesh(group, forkPocketGeo, louverBackingMat, 0.44, baseDeckY + 0.055, 0);

  const fillerGeo = new THREE.CylinderGeometry(0.036, 0.04, 0.06, 12);
  addShadowMesh(group, fillerGeo, exhaustMat, 0.76, baseDeckY + tankH + 0.02, 0.42, Math.PI / 4, 0, 0);

  const bodyBottomY = baseDeckY + tankH;
  const bodyH = 0.80;
  const bodyW = 1.90;
  const bodyD = 0.90;
  const bodyMidY = bodyBottomY + bodyH / 2;

  const bodyGeo = new THREE.BoxGeometry(bodyW, bodyH, bodyD);
  addShadowMesh(group, bodyGeo, yellowMat, 0, bodyMidY, 0);

  const skirtGeo = new THREE.BoxGeometry(bodyW + 0.02, 0.14, bodyD + 0.02);
  addShadowMesh(group, skirtGeo, greyBodyMat, 0, bodyBottomY + 0.07, 0);

  const stripeGeo = new THREE.BoxGeometry(bodyW + 0.022, 0.055, 0.01);
  addShadowMesh(group, stripeGeo, stripeMat, 0, bodyBottomY + 0.16, bodyD / 2 + 0.006);
  addShadowMesh(group, stripeGeo, stripeMat, 0, bodyBottomY + 0.16, -bodyD / 2 - 0.006);

  const roofY = bodyBottomY + bodyH;
  const roofGeo = new THREE.BoxGeometry(bodyW + 0.08, 0.065, bodyD + 0.08);
  addShadowMesh(group, roofGeo, greyBodyMat, 0, roofY + 0.032, 0);

  const cornerPostGeo = new THREE.BoxGeometry(0.06, bodyH + 0.02, 0.06);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    addShadowMesh(group, cornerPostGeo, greyBodyMat, sx * (bodyW / 2 - 0.01), bodyMidY, sz * (bodyD / 2 - 0.01));
  });

  const lugGeo = new THREE.TorusGeometry(0.048, 0.012, 8, 16);
  addShadowMesh(group, lugGeo, skidMat, -0.52, roofY + 0.095, 0);

  const mufflerR = 0.095;
  const mufflerLen = 0.56;
  const mufflerY = roofY + 0.065 + mufflerR;
  const mufflerGeo = new THREE.CylinderGeometry(mufflerR, mufflerR, mufflerLen, 16);
  addShadowMesh(group, mufflerGeo, exhaustMat, 0.34, mufflerY, -0.10, 0, 0, Math.PI / 2);

  const strapGeo = new THREE.BoxGeometry(0.04, mufflerR * 1.4, 0.22);
  addShadowMesh(group, strapGeo, skidMat, 0.18, roofY + 0.11, -0.10);
  addShadowMesh(group, strapGeo, skidMat, 0.50, roofY + 0.11, -0.10);

  const pipeGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.16, 12);
  const pipeTopY = mufflerY + 0.09;
  addShadowMesh(group, pipeGeo, exhaustMat, 0.66, pipeTopY, -0.10);
  const capGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.012, 12);
  addShadowMesh(group, capGeo, skidMat, 0.66, pipeTopY + 0.088, -0.10, 0, 0, -0.25);

  function addLouverVent(x, y, z, width, height, normalZ) {
    const backGeo = new THREE.BoxGeometry(width, height, 0.018);
    addShadowMesh(group, backGeo, louverBackingMat, x, y, z);
    const slats = 6;
    const slatH = 0.016;
    const slatGeo = new THREE.BoxGeometry(width - 0.03, slatH, 0.034);
    for (let i = 0; i < slats; i++) {
      const sy = y - height / 2 + 0.045 + i * ((height - 0.09) / (slats - 1));
      addShadowMesh(group, slatGeo, greyBodyMat, x, sy, z + normalZ * 0.012, normalZ * 0.42, 0, 0);
    }
  }

  addLouverVent(0.56, bodyMidY + 0.06, bodyD / 2 + 0.005, 0.56, 0.42, 1);
  addLouverVent(0.0, bodyMidY + 0.05, -bodyD / 2 - 0.005, 1.38, 0.46, -1);

  const endVentGeo = new THREE.BoxGeometry(0.02, 0.48, 0.58);
  addShadowMesh(group, endVentGeo, louverBackingMat, bodyW / 2 + 0.005, bodyMidY + 0.04, 0);
  const endSlatGeo = new THREE.BoxGeometry(0.034, 0.018, 0.54);
  for (let i = 0; i < 7; i++) {
    const sy = bodyMidY - 0.16 + i * 0.066;
    addShadowMesh(group, endSlatGeo, greyBodyMat, bodyW / 2 + 0.014, sy, 0, 0, 0, -0.4);
  }

  const doorW = 0.62;
  const doorH = 0.58;
  const doorX = -0.08;
  const doorY = bodyMidY + 0.05;
  const doorZ = bodyD / 2 + 0.009;
  const doorFrameGeo = new THREE.BoxGeometry(doorW + 0.03, doorH + 0.03, 0.016);
  const doorGeo = new THREE.BoxGeometry(doorW, doorH, 0.018);
  addShadowMesh(group, doorFrameGeo, greyBodyMat, doorX, doorY, doorZ - 0.003);
  addShadowMesh(group, doorGeo, yellowMat, doorX, doorY, doorZ + 0.004);

  const hingeGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.075, 8);
  addShadowMesh(group, hingeGeo, skidMat, doorX - doorW / 2, doorY + 0.18, doorZ + 0.016);
  addShadowMesh(group, hingeGeo, skidMat, doorX - doorW / 2, doorY - 0.18, doorZ + 0.016);

  const handleBackGeo = new THREE.BoxGeometry(0.06, 0.09, 0.014);
  const handleGripGeo = new THREE.BoxGeometry(0.018, 0.065, 0.022);
  addShadowMesh(group, handleBackGeo, skidMat, doorX + doorW / 2 - 0.08, doorY - 0.02, doorZ + 0.014);
  addShadowMesh(group, handleGripGeo, exhaustMat, doorX + doorW / 2 - 0.08, doorY - 0.02, doorZ + 0.026);

  const ctrlX = -0.66;
  const ctrlY = bodyMidY + 0.10;
  const ctrlZ = bodyD / 2 + 0.018;
  const ctrlBoxGeo = new THREE.BoxGeometry(0.42, 0.42, 0.036);
  const ctrlFaceGeo = new THREE.PlaneGeometry(0.38, 0.38);
  addShadowMesh(group, ctrlBoxGeo, greyBodyMat, ctrlX, ctrlY, ctrlZ);
  addShadowMesh(group, ctrlFaceGeo, panelMat, ctrlX, ctrlY, ctrlZ + 0.019);

  const stopBtnGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.028, 12);
  addShadowMesh(group, stopBtnGeo, redStopMat, ctrlX + 0.12, ctrlY - 0.12, ctrlZ + 0.028, Math.PI / 2, 0, 0);

  return group;
}
