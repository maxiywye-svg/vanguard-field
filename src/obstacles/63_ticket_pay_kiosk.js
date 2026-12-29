export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  group.name = 'ticket_pay_kiosk';

  const W = 0.75;
  const H = 1.75;
  const D = 0.65;

  group.userData = {
    id: '63',
    slug: 'ticket_pay_kiosk',
    name: 'Tótem de Pago de Parking',
    category: 'Control Vial y Parking',
    coverType: 'high',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makeCanvasTexture(w, h, drawFn) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(canvas);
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
    color: 0x676b70,
    roughness: 0.9,
    metalness: 0.05
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x262d36,
    roughness: 0.42,
    metalness: 0.72
  });
  const panelSteelMat = new THREE.MeshStandardMaterial({
    color: 0x3b4654,
    roughness: 0.36,
    metalness: 0.68
  });
  const blueTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1659a8,
    roughness: 0.35,
    metalness: 0.4
  });
  const yellowArcMat = new THREE.MeshStandardMaterial({
    color: 0xe8b416,
    roughness: 0.38,
    metalness: 0.35
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd2d9,
    roughness: 0.25,
    metalness: 0.9
  });
  const darkSlotMat = new THREE.MeshStandardMaterial({
    color: 0x111317,
    roughness: 0.75,
    metalness: 0.4
  });
  const greenLedMat = new THREE.MeshStandardMaterial({
    color: 0x25e862,
    emissive: 0x14b848,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.1
  });
  const blueLedMat = new THREE.MeshStandardMaterial({
    color: 0x33aaff,
    emissive: 0x1188ee,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.1
  });

  // Illuminated screen CanvasTexture
  const screenTex = makeCanvasTexture(256, 192, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0a294d');
    grad.addColorStop(1, '#061529');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#1b85f3';
    ctx.fillRect(0, 0, w, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAGO AUTOMATICO', w / 2, 24);

    ctx.fillStyle = '#8ad3ff';
    ctx.font = '15px sans-serif';
    ctx.fillText('INSERTE SU TICKET', w / 2, 66);

    ctx.fillStyle = '#0e3c6b';
    ctx.fillRect(28, 82, w - 56, 56);
    ctx.strokeStyle = '#38b6ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 82, w - 56, 56);

    ctx.fillStyle = '#3ff28c';
    ctx.font = 'bold 30px monospace';
    ctx.fillText('$1.200', w / 2, 120);

    ctx.fillStyle = '#e5eef7';
    ctx.font = '13px sans-serif';
    ctx.fillText('TARJETA / NFC / EFECTIVO', w / 2, 166);
  });

  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissiveMap: screenTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.85,
    roughness: 0.16,
    metalness: 0.1
  });

  // Top header sign CanvasTexture
  const headerTex = makeCanvasTexture(256, 80, (ctx, w, h) => {
    ctx.fillStyle = '#0d47a1';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('P  CAJA', w / 2, 52);
    ctx.strokeStyle = '#ffd000';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  });
  const headerMat = new THREE.MeshStandardMaterial({
    map: headerTex,
    emissiveMap: headerTex,
    emissive: 0x3377cc,
    emissiveIntensity: 0.5,
    roughness: 0.3,
    metalness: 0.2
  });

  // Concrete plinth base (grounded at Y=0)
  addMesh(new THREE.BoxGeometry(0.72, 0.08, 0.62), concreteMat, [0, 0.04, 0]);
  // Dark armored steel skirt
  addMesh(new THREE.BoxGeometry(0.56, 0.14, 0.44), darkSlotMat, [0, 0.15, -0.02]);

  // Main kiosk body
  addMesh(new THREE.BoxGeometry(0.52, 1.38, 0.40), chassisMat, [0, 0.91, -0.02]);
  // Side blue accent stripes
  addMesh(new THREE.BoxGeometry(0.018, 1.32, 0.34), blueTrimMat, [-0.264, 0.91, -0.02]);
  addMesh(new THREE.BoxGeometry(0.018, 1.32, 0.34), blueTrimMat, [0.264, 0.91, -0.02]);

  // Front armored fascia plate
  addMesh(new THREE.BoxGeometry(0.46, 1.18, 0.028), panelSteelMat, [0, 0.90, 0.188]);

  // Illuminated top header & angled weather hood (reaches H=1.75)
  addMesh(new THREE.BoxGeometry(0.58, 0.13, 0.50), chassisMat, [0, 1.665, 0.03]);
  addMesh(new THREE.BoxGeometry(0.50, 0.10, 0.016), headerMat, [0, 1.665, 0.284]);
  addMesh(new THREE.BoxGeometry(0.46, 0.018, 0.02), blueLedMat, [0, 1.60, 0.24]);
  addMesh(new THREE.BoxGeometry(0.56, 0.04, 0.52), blueTrimMat, [0, 1.73, 0.02]);

  // Display bezel & glowing screen
  addMesh(new THREE.BoxGeometry(0.36, 0.28, 0.028), darkSlotMat, [0, 1.29, 0.205]);
  addMesh(new THREE.PlaneGeometry(0.31, 0.23), screenMat, [0, 1.29, 0.221]);

  // Sloped keypad & NFC shelf
  addMesh(new THREE.BoxGeometry(0.44, 0.075, 0.11), chassisMat, [0, 1.07, 0.22], [0.22, 0, 0]);
  // Metallic keypad grid (3x4 buttons)
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      addMesh(
        new THREE.BoxGeometry(0.026, 0.016, 0.014),
        chromeMat,
        [-0.12 + c * 0.034, 1.052 + r * 0.020, 0.278 - r * 0.004],
        [0.22, 0, 0]
      );
    }
  }
  // NFC contactless pad with glowing LED indicator
  addMesh(new THREE.BoxGeometry(0.11, 0.068, 0.016), darkSlotMat, [0.11, 1.075, 0.278], [0.22, 0, 0]);
  addMesh(new THREE.BoxGeometry(0.07, 0.010, 0.018), blueLedMat, [0.11, 1.10, 0.274], [0.22, 0, 0]);

  // Card reader slot with green LED bezel
  addMesh(new THREE.BoxGeometry(0.13, 0.055, 0.03), darkSlotMat, [0.10, 0.90, 0.208]);
  addMesh(new THREE.BoxGeometry(0.095, 0.010, 0.034), greenLedMat, [0.10, 0.90, 0.212]);

  // Ticket insertion slot
  addMesh(new THREE.BoxGeometry(0.13, 0.05, 0.03), darkSlotMat, [-0.10, 0.90, 0.208]);
  addMesh(new THREE.BoxGeometry(0.09, 0.009, 0.034), blueLedMat, [-0.10, 0.905, 0.212]);

  // Receipt dispenser & coin/change return tray
  addMesh(new THREE.BoxGeometry(0.11, 0.036, 0.025), darkSlotMat, [-0.10, 0.72, 0.206]);
  addMesh(new THREE.BoxGeometry(0.15, 0.14, 0.045), darkSlotMat, [0.09, 0.65, 0.212]);
  addMesh(new THREE.BoxGeometry(0.13, 0.02, 0.048), chromeMat, [0.09, 0.70, 0.22], [0.25, 0, 0]);

  // Lower vault door with lock
  addMesh(new THREE.BoxGeometry(0.38, 0.28, 0.016), chassisMat, [0, 0.42, 0.20]);
  addMesh(new THREE.CylinderGeometry(0.016, 0.016, 0.022, 10), chromeMat, [0.13, 0.42, 0.212], [Math.PI / 2, 0, 0]);

  // Rear ventilation louvers
  for (let i = 0; i < 6; i++) {
    addMesh(new THREE.BoxGeometry(0.34, 0.014, 0.018), darkSlotMat, [0, 0.65 + i * 0.045, -0.222]);
  }

  // Two curved protective yellow steel U-bar crash arcs flanking left & right sides
  const arcGeo = new THREE.TorusGeometry(0.18, 0.024, 10, 18, Math.PI);
  for (const sx of [-0.34, 0.34]) {
    // Vertical legs
    addMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.36, 10), yellowArcMat, [sx, 0.26, -0.18]);
    addMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.36, 10), yellowArcMat, [sx, 0.26, 0.18]);
    // Top curved rail connecting front and rear legs
    addMesh(arcGeo, yellowArcMat, [sx, 0.44, 0], [0, Math.PI / 2, 0]);
    // Foot flanges
    addMesh(new THREE.CylinderGeometry(0.046, 0.046, 0.016, 10), darkSlotMat, [sx, 0.088, -0.18]);
    addMesh(new THREE.CylinderGeometry(0.046, 0.046, 0.016, 10), darkSlotMat, [sx, 0.088, 0.18]);
  }

  return group;
}
