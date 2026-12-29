export function createObstacle(THREE, options = {}) {
  const W = 1.65;
  const H = 1.25;
  const D = 0.75;

  const group = new THREE.Group();
  group.name = 'manual_pallet_jack';
  group.userData = {
    id: '54',
    slug: 'manual_pallet_jack',
    name: 'Transpaleta Manual con Carga',
    category: 'Almacén y Logística',
    coverType: 'low',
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

  function createCrateTexture() {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#c5955d';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(80,50,20,0.08)' : 'rgba(255,235,200,0.06)';
      ctx.fillRect(0, y, 256, 2);
    }
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(28, 34, 120, 64);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 16px Arial, sans-serif';
    ctx.fillText('PALLET #54', 38, 60);
    ctx.font = '12px Arial, sans-serif';
    ctx.fillText('MASS: 420 KG', 38, 82);
    return new THREE.CanvasTexture(canvas);
  }

  function createHazardStripeTexture() {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#111827';
    for (let x = -64; x < 320; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 64);
      ctx.lineTo(x + 24, 64);
      ctx.lineTo(x + 56, 0);
      ctx.lineTo(x + 32, 0);
      ctx.closePath();
      ctx.fill();
    }
    return new THREE.CanvasTexture(canvas);
  }

  const yellowPaintMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    metalness: 0.48,
    roughness: 0.36
  });
  const blackSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1f2937,
    metalness: 0.78,
    roughness: 0.44
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.94,
    roughness: 0.16
  });
  const polyWheelMat = new THREE.MeshStandardMaterial({
    color: 0xc2410c,
    metalness: 0.08,
    roughness: 0.56
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    metalness: 0.04,
    roughness: 0.88
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xb68651,
    metalness: 0.04,
    roughness: 0.88
  });
  const crateMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createCrateTexture() || null,
    metalness: 0.04,
    roughness: 0.84
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.35,
    roughness: 0.42
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createHazardStripeTexture() || null,
    metalness: 0.25,
    roughness: 0.5
  });

  // Oriented along X axis: forks extend toward +X, hydraulic pump & handle at -X
  const forkLen = 1.15;
  const forkW = 0.16;
  const forkH = 0.055;
  const forkZ = 0.2;
  const forkBaseY = 0.085;
  const forkCenterX = 0.22;

  // Dual steel forks
  addMesh(group, new THREE.BoxGeometry(forkLen, forkH, forkW), yellowPaintMat, forkCenterX, forkBaseY + forkH / 2, -forkZ);
  addMesh(group, new THREE.BoxGeometry(forkLen, forkH, forkW), yellowPaintMat, forkCenterX, forkBaseY + forkH / 2, forkZ);

  // Tapered fork tips
  const tipGeo = new THREE.BoxGeometry(0.11, forkH * 0.62, forkW - 0.01);
  addMesh(group, tipGeo, yellowPaintMat, forkCenterX + forkLen / 2 + 0.04, forkBaseY + forkH * 0.31, -forkZ, 0, 0, -0.18);
  addMesh(group, tipGeo, yellowPaintMat, forkCenterX + forkLen / 2 + 0.04, forkBaseY + forkH * 0.31, forkZ, 0, 0, -0.18);

  // Front tandem load rollers (resting on Y=0, radius 0.042)
  const loadWheelR = 0.042;
  const loadWheelGeo = new THREE.CylinderGeometry(loadWheelR, loadWheelR, 0.068, 16);
  const wheelXs = [forkCenterX + 0.36, forkCenterX + 0.47];
  for (let wi = 0; wi < wheelXs.length; wi++) {
    addMesh(group, loadWheelGeo, polyWheelMat, wheelXs[wi], loadWheelR, -forkZ, Math.PI / 2, 0, 0);
    addMesh(group, loadWheelGeo, polyWheelMat, wheelXs[wi], loadWheelR, forkZ, Math.PI / 2, 0, 0);
  }

  // Fork bridge / backrest frame (connecting forks at -X end)
  const backX = -0.37;
  addMesh(group, new THREE.BoxGeometry(0.08, 0.36, 0.62), yellowPaintMat, backX, forkBaseY + 0.18, 0);
  addMesh(group, new THREE.PlaneGeometry(0.54, 0.08), hazardMat, backX + 0.042, forkBaseY + 0.28, 0, 0, Math.PI / 2, 0);

  // Hydraulic pump housing and chrome ram piston
  const pumpX = -0.52;
  addMesh(group, new THREE.BoxGeometry(0.24, 0.22, 0.26), blackSteelMat, pumpX, 0.27, 0);
  addMesh(group, new THREE.CylinderGeometry(0.048, 0.056, 0.24, 16), blackSteelMat, pumpX, 0.36, 0);
  addMesh(group, new THREE.CylinderGeometry(0.026, 0.026, 0.26, 14), chromeMat, pumpX, 0.48, 0);
  addMesh(group, new THREE.CylinderGeometry(0.04, 0.04, 0.05, 12), yellowPaintMat, pumpX, 0.56, 0);

  // Rear dual steering wheels (resting on Y=0, radius 0.09)
  const steerR = 0.09;
  const steerGeo = new THREE.CylinderGeometry(steerR, steerR, 0.052, 20);
  const hubGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.056, 12);
  addMesh(group, steerGeo, rubberMat, pumpX - 0.04, steerR, -0.1);
  addMesh(group, hubGeo, yellowPaintMat, pumpX - 0.04, steerR, -0.1);
  addMesh(group, steerGeo, rubberMat, pumpX - 0.04, steerR, 0.1);
  addMesh(group, hubGeo, yellowPaintMat, pumpX - 0.04, steerR, 0.1);
  // Axle
  addMesh(group, new THREE.CylinderGeometry(0.018, 0.018, 0.28, 10), chromeMat, pumpX - 0.04, steerR, 0, Math.PI / 2, 0, 0);

  // Articulated tiller arm & ergonomic loop handle (tilted toward -X)
  const pivotX = pumpX - 0.06;
  const pivotY = 0.24;
  const armGroup = new THREE.Group();
  armGroup.position.set(pivotX, pivotY, 0);
  armGroup.rotation.z = 0.24; // Slight natural resting tilt
  group.add(armGroup);

  addMesh(armGroup, new THREE.BoxGeometry(0.065, 0.72, 0.06), yellowPaintMat, 0, 0.36, 0);
  // Triangular D-handle loop at top
  addMesh(armGroup, new THREE.CylinderGeometry(0.016, 0.016, 0.24, 10), blackSteelMat, 0, 0.72, 0, Math.PI / 2, 0, 0);
  addMesh(armGroup, new THREE.BoxGeometry(0.032, 0.18, 0.032), blackSteelMat, 0, 0.81, -0.11);
  addMesh(armGroup, new THREE.BoxGeometry(0.032, 0.18, 0.032), blackSteelMat, 0, 0.81, 0.11);
  addMesh(armGroup, new THREE.CylinderGeometry(0.02, 0.02, 0.26, 12), rubberMat, 0, 0.9, 0, Math.PI / 2, 0, 0);
  // Release lever inside handle
  addMesh(armGroup, new THREE.BoxGeometry(0.018, 0.014, 0.14), chromeMat, 0.03, 0.84, 0);

  // Wooden pallet sitting on the forks
  const palletY = forkBaseY + forkH;
  const palLen = 0.96;
  const palWid = 0.7;
  const palH = 0.12;
  const palX = forkCenterX + 0.02;
  // Pallet stringers & boards
  addMesh(group, new THREE.BoxGeometry(palLen, 0.022, palWid), woodMat, palX, palletY + palH - 0.011, 0);
  addMesh(group, new THREE.BoxGeometry(palLen, 0.022, 0.12), woodMat, palX, palletY + 0.011, -0.27);
  addMesh(group, new THREE.BoxGeometry(palLen, 0.022, 0.12), woodMat, palX, palletY + 0.011, 0.27);
  addMesh(group, new THREE.BoxGeometry(0.11, palH - 0.044, 0.12), woodMat, palX - 0.39, palletY + palH / 2, -0.27);
  addMesh(group, new THREE.BoxGeometry(0.11, palH - 0.044, 0.12), woodMat, palX + 0.39, palletY + palH / 2, -0.27);
  addMesh(group, new THREE.BoxGeometry(0.11, palH - 0.044, 0.12), woodMat, palX - 0.39, palletY + palH / 2, 0.27);
  addMesh(group, new THREE.BoxGeometry(0.11, palH - 0.044, 0.12), woodMat, palX + 0.39, palletY + palH / 2, 0.27);

  // Strapped shipping cargo box on top of pallet (top at ~1.06m, handle peaks at ~1.25m)
  const cargoY = palletY + palH;
  const cargoLen = 0.86;
  const cargoH = 0.74;
  const cargoW = 0.62;
  addMesh(group, new THREE.BoxGeometry(cargoLen, cargoH, cargoW), crateMat, palX, cargoY + cargoH / 2, 0);

  // Two tensioned black strapping bands wrapping crate and pallet
  const strapXs = [palX - 0.24, palX + 0.24];
  for (let i = 0; i < strapXs.length; i++) {
    const sx = strapXs[i];
    addMesh(group, new THREE.BoxGeometry(0.026, cargoH + 0.012, cargoW + 0.016), strapMat, sx, cargoY + cargoH / 2, 0);
    // Steel crimp buckle on top
    addMesh(group, new THREE.BoxGeometry(0.036, 0.016, 0.045), chromeMat, sx, cargoY + cargoH + 0.01, 0);
  }

  return group;
}
