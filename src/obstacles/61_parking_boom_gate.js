export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  group.name = 'parking_boom_gate';

  const W = 2.6;
  const H = 1.12;
  const D = 0.55;

  group.userData = {
    id: '61',
    slug: 'parking_boom_gate',
    name: 'Barrera Automática de Estacionamiento',
    category: 'Control Vial y Parking',
    coverType: 'peek',
    destructible: true,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makeCanvasTexture(w, h, drawFn, repeatX = 1, repeatY = 1) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.needsUpdate = true;
    return tex;
  }

  function addMesh(geo, mat, pos, rot, parent = group) {
    const mesh = new THREE.Mesh(geo, mat);
    if (pos) mesh.position.set(pos[0], pos[1], pos[2]);
    if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // Materials
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x6f7378,
    roughness: 0.9,
    metalness: 0.05
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    roughness: 0.45,
    metalness: 0.78
  });
  const orangeSteelMat = new THREE.MeshStandardMaterial({
    color: 0xd95f18,
    roughness: 0.36,
    metalness: 0.38
  });
  const brushedAlumMat = new THREE.MeshStandardMaterial({
    color: 0xbfc5cc,
    roughness: 0.32,
    metalness: 0.85
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c1f,
    roughness: 0.88,
    metalness: 0.04
  });
  const amberLedMat = new THREE.MeshStandardMaterial({
    color: 0xffaa00,
    emissive: 0xff7700,
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.1
  });
  const redLedMat = new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: 0xdd1111,
    emissiveIntensity: 1.2,
    roughness: 0.25,
    metalness: 0.05
  });
  const greenLedMat = new THREE.MeshStandardMaterial({
    color: 0x22ee55,
    emissive: 0x11aa33,
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.05
  });

  // Canvas textures
  const boomStripeTex = makeCanvasTexture(512, 64, (ctx, w, h) => {
    ctx.fillStyle = '#f2f4f7';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#cf1f1f';
    const stripeW = 42;
    for (let x = -h; x < w + h; x += stripeW * 2) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + stripeW, h);
      ctx.lineTo(x + stripeW + h * 0.7, 0);
      ctx.lineTo(x + h * 0.7, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(0, 0, w, 8);
    ctx.fillRect(0, h - 8, w, 8);
  }, 1, 1);

  const plateTex = makeCanvasTexture(256, 192, (ctx, w, h) => {
    ctx.fillStyle = '#1e2228';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#f4a21d';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#f4a21d';
    ctx.fillRect(14, 14, w - 28, 42);
    ctx.fillStyle = '#111418';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CONTROL VIAL', w / 2, 44);
    ctx.fillStyle = '#e8ecf0';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('BARRERA G-61', w / 2, 95);
    ctx.fillStyle = '#cfd6de';
    ctx.font = '16px sans-serif';
    ctx.fillText('ALTO / ESPERE SENAL', w / 2, 130);
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(46, 146, 72, 18);
    ctx.fillStyle = '#34c759';
    ctx.fillRect(138, 146, 72, 18);
  });

  const boomArmMat = new THREE.MeshStandardMaterial({
    map: boomStripeTex,
    roughness: 0.34,
    metalness: 0.15
  });
  const plateMat = new THREE.MeshStandardMaterial({
    map: plateTex,
    roughness: 0.4,
    metalness: 0.25
  });

  const pedX = -1.0;

  // Concrete plinth base (grounded at Y=0)
  addMesh(new THREE.BoxGeometry(0.56, 0.08, 0.50), concreteMat, [pedX, 0.04, 0]);
  // Steel mounting collar
  addMesh(new THREE.BoxGeometry(0.46, 0.03, 0.42), darkSteelMat, [pedX, 0.095, 0]);

  // 4 anchor bolts
  const boltGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.025, 6);
  const boltOffsets = [
    [-0.19, -0.17],
    [0.19, -0.17],
    [-0.19, 0.17],
    [0.19, 0.17]
  ];
  for (const [bx, bz] of boltOffsets) {
    addMesh(boltGeo, brushedAlumMat, [pedX + bx, 0.115, bz]);
  }

  // Main orange pedestal cabinet
  addMesh(new THREE.BoxGeometry(0.38, 0.86, 0.34), orangeSteelMat, [pedX, 0.54, 0]);
  // Dark corner trim bevel rails
  for (const sx of [-0.185, 0.185]) {
    for (const sz of [-0.165, 0.165]) {
      addMesh(new THREE.BoxGeometry(0.025, 0.86, 0.025), darkSteelMat, [pedX + sx, 0.54, sz]);
    }
  }
  // Top stepped cap
  addMesh(new THREE.BoxGeometry(0.42, 0.045, 0.38), darkSteelMat, [pedX, 0.992, 0]);

  // Front service door recess + handle
  addMesh(new THREE.BoxGeometry(0.28, 0.48, 0.016), darkSteelMat, [pedX, 0.42, 0.172]);
  addMesh(new THREE.BoxGeometry(0.25, 0.44, 0.014), orangeSteelMat, [pedX, 0.42, 0.178]);
  addMesh(new THREE.BoxGeometry(0.02, 0.075, 0.02), brushedAlumMat, [pedX + 0.09, 0.42, 0.192]);
  addMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.018, 10), brushedAlumMat, [pedX + 0.09, 0.47, 0.188], [Math.PI / 2, 0, 0]);

  // Vent louvers on front lower door
  for (let i = 0; i < 4; i++) {
    addMesh(new THREE.BoxGeometry(0.18, 0.012, 0.012), darkSteelMat, [pedX, 0.25 + i * 0.028, 0.188]);
  }

  // Identification / instruction plate on front and back upper cabinet
  addMesh(new THREE.BoxGeometry(0.27, 0.20, 0.012), plateMat, [pedX, 0.80, 0.174]);
  addMesh(new THREE.BoxGeometry(0.27, 0.20, 0.012), plateMat, [pedX, 0.80, -0.174]);

  // LED status bar on front upper bezel
  addMesh(new THREE.BoxGeometry(0.11, 0.022, 0.014), redLedMat, [pedX - 0.06, 0.93, 0.174]);
  addMesh(new THREE.BoxGeometry(0.11, 0.022, 0.014), greenLedMat, [pedX + 0.06, 0.93, 0.174]);

  // Top amber flashing beacon
  addMesh(new THREE.CylinderGeometry(0.055, 0.065, 0.035, 16), darkSteelMat, [pedX, 1.032, 0]);
  addMesh(new THREE.CylinderGeometry(0.045, 0.05, 0.065, 16), amberLedMat, [pedX, 1.08, 0]);
  addMesh(new THREE.SphereGeometry(0.045, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), amberLedMat, [pedX, 1.11, 0]);

  // Pivot gearbox housing on front/right face
  const pivotY = 0.84;
  const pivotZ = 0.21;
  addMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 16), darkSteelMat, [pedX, pivotY, pivotZ - 0.02], [Math.PI / 2, 0, 0]);
  addMesh(new THREE.BoxGeometry(0.24, 0.14, 0.05), darkSteelMat, [pedX + 0.05, pivotY, pivotZ + 0.01]);
  addMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), brushedAlumMat, [pedX, pivotY, pivotZ + 0.04], [Math.PI / 2, 0, 0]);

  // Boom arm group (slightly angled up if option given, default closed/horizontal)
  const armLength = 2.40;
  const armStartX = pedX - 0.12;
  const armCenterX = armStartX + armLength / 2;

  // Main boom beam
  addMesh(new THREE.BoxGeometry(armLength, 0.09, 0.048), boomArmMat, [armCenterX, pivotY, pivotZ + 0.02]);
  // Top and bottom aluminum rails
  addMesh(new THREE.BoxGeometry(armLength, 0.014, 0.054), brushedAlumMat, [armCenterX, pivotY + 0.048, pivotZ + 0.02]);
  // Bottom rubber safety edge
  addMesh(new THREE.BoxGeometry(armLength, 0.022, 0.054), rubberMat, [armCenterX, pivotY - 0.052, pivotZ + 0.02]);
  // End cap bumper
  addMesh(new THREE.BoxGeometry(0.045, 0.115, 0.062), rubberMat, [armStartX + armLength, pivotY - 0.002, pivotZ + 0.02]);
  // Counterweight clamp behind pivot
  addMesh(new THREE.BoxGeometry(0.16, 0.13, 0.068), orangeSteelMat, [pedX - 0.18, pivotY, pivotZ + 0.02]);

  // Integrated red LED warning lights along the bottom edge of the boom arm
  for (let i = 0; i < 6; i++) {
    const lx = pedX + 0.25 + i * 0.36;
    addMesh(new THREE.BoxGeometry(0.085, 0.012, 0.058), redLedMat, [lx, pivotY - 0.036, pivotZ + 0.02]);
  }

  return group;
}
