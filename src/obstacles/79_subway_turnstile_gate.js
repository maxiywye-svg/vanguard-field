// Molinete de Acceso de Metro - Three.js r128 procedural module

function createBrushedSteelTexture(THREE, width = 256, height = 256) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#c2c7cc';
  ctx.fillRect(0, 0, width, height);

  // Fine horizontal brushed lines
  for (let y = 0; y < height; y++) {
    const shade = 175 + Math.floor(Math.sin(y * 1.7) * 14 + ((y * 37) % 19) - 9);
    ctx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 5}, 0.45)`;
    ctx.fillRect(0, y, width, 1);
  }
  for (let i = 0; i < 420; i++) {
    const y = (i * 19) % height;
    const x = (i * 73) % width;
    const len = 30 + (i % 80);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(60,70,80,0.10)';
    ctx.fillRect(x, y, len, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1);
  return tex;
}

function createLedIndicatorTexture(THREE, allowed = true) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#11151a';
  ctx.fillRect(0, 0, 128, 128);

  // Outer bezel ring
  ctx.strokeStyle = '#303841';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 120, 120);

  if (allowed) {
    // Green glowing downward/forward arrow
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#19e67a';
    ctx.beginPath();
    ctx.moveTo(64, 24);
    ctx.lineTo(98, 66);
    ctx.lineTo(78, 66);
    ctx.lineTo(78, 102);
    ctx.lineTo(50, 102);
    ctx.lineTo(50, 66);
    ctx.lineTo(30, 66);
    ctx.closePath();
    ctx.fill();
  } else {
    // Red glowing cross
    ctx.shadowColor = '#ff3344';
    ctx.shadowBlur = 16;
    ctx.strokeStyle = '#ff3b4e';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(32, 32);
    ctx.lineTo(96, 96);
    ctx.moveTo(96, 32);
    ctx.lineTo(32, 96);
    ctx.stroke();
  }

  return new THREE.CanvasTexture(canvas);
}

function createCardReaderTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#171c22';
  ctx.fillRect(0, 0, 128, 192);

  // Screen frame
  ctx.fillStyle = '#252c36';
  ctx.fillRect(10, 10, 108, 172);

  // Contactless icon area
  ctx.fillStyle = '#0e2433';
  ctx.fillRect(18, 22, 92, 94);

  // Contactless wave arcs
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  for (let r = 14; r <= 34; r += 10) {
    ctx.beginPath();
    ctx.arc(54, 69, r, -0.7, 0.7);
    ctx.stroke();
  }

  // Card outline
  ctx.strokeStyle = '#7dd3fc';
  ctx.lineWidth = 3;
  ctx.strokeRect(32, 54, 20, 30);

  // Status bar
  ctx.fillStyle = '#10b981';
  ctx.fillRect(22, 130, 84, 14);
  ctx.fillStyle = '#0b1922';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TAP CARD', 64, 141);

  // QR window
  ctx.fillStyle = '#0f1318';
  ctx.fillRect(36, 152, 56, 22);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 152, 56, 22);

  return new THREE.CanvasTexture(canvas);
}

function setShadowRecursive(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export function createObstacle(THREE, options = {}) {
  const W = 1.8;
  const H = 1.05;
  const D = 1.35;

  const group = new THREE.Group();
  group.name = 'subway_turnstile_gate';
  group.userData = {
    id: '79',
    slug: 'subway_turnstile_gate',
    name: 'Molinete de Acceso de Metro',
    category: 'Oficina, Banco y Metro',
    coverType: 'low',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  const brushedTex = createBrushedSteelTexture(THREE);
  const greenLedTex = createLedIndicatorTexture(THREE, true);
  const redLedTex = createLedIndicatorTexture(THREE, false);
  const readerTex = createCardReaderTexture(THREE);

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xc8cdd2,
    map: brushedTex,
    metalness: 0.88,
    roughness: 0.28
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe6eaee,
    metalness: 0.96,
    roughness: 0.14
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x262c33,
    metalness: 0.65,
    roughness: 0.48
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x191d22,
    metalness: 0.08,
    roughness: 0.86
  });

  const yellowAccentMat = new THREE.MeshStandardMaterial({
    color: 0xe2a829,
    metalness: 0.25,
    roughness: 0.45
  });

  const readerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: readerTex,
    emissive: 0x104060,
    emissiveMap: readerTex,
    emissiveIntensity: 0.65,
    metalness: 0.2,
    roughness: 0.25
  });

  const greenLedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: greenLedTex,
    emissive: 0x12d870,
    emissiveMap: greenLedTex,
    emissiveIntensity: 0.9,
    metalness: 0.1,
    roughness: 0.25
  });

  const redLedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: redLedTex,
    emissive: 0xe82a3d,
    emissiveMap: redLedTex,
    emissiveIntensity: 0.9,
    metalness: 0.1,
    roughness: 0.25
  });

  // Base floor plate connecting both modules cleanly on Y=0
  const floorPlate = new THREE.Mesh(
    new THREE.BoxGeometry(W, 0.02, D),
    darkMetalMat
  );
  floorPlate.position.set(0, 0.01, 0);
  group.add(floorPlate);

  // Subtle lane floor guide strips
  const laneOffsetsX = [-0.28, 0.28];
  const stripGeom = new THREE.BoxGeometry(0.05, 0.004, D - 0.14);
  for (let i = 0; i < laneOffsetsX.length; i++) {
    const strip = new THREE.Mesh(stripGeom, yellowAccentMat);
    strip.position.set(laneOffsetsX[i], 0.022, 0);
    group.add(strip);
  }

  // Two parallel turnstile cabinet modules
  const cabW = 0.28;
  const cabD = 1.24;
  const bodyH = 0.94;
  const plinthH = 0.06;
  const cabPositionsX = [-0.72, 0.72];

  const createCabinetModule = (xPos, isAllowedLane, armDirection) => {
    const cab = new THREE.Group();
    cab.position.set(xPos, 0.02, 0);

    // Dark recessed plinth
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(cabW - 0.03, plinthH, cabD - 0.06),
      rubberMat
    );
    plinth.position.set(0, plinthH / 2, 0);
    cab.add(plinth);

    // Main brushed steel body
    const mainBody = new THREE.Mesh(
      new THREE.BoxGeometry(cabW, bodyH - plinthH, cabD - 0.18),
      steelMat
    );
    mainBody.position.set(0, plinthH + (bodyH - plinthH) / 2, 0);
    cab.add(mainBody);

    // Rounded vertical front & back end caps
    const capRadius = cabW / 2;
    const capCylGeom = new THREE.CylinderGeometry(capRadius, capRadius, bodyH - plinthH, 16);
    const frontCap = new THREE.Mesh(capCylGeom, steelMat);
    frontCap.position.set(0, plinthH + (bodyH - plinthH) / 2, (cabD - 0.18) / 2);
    cab.add(frontCap);

    const backCap = new THREE.Mesh(capCylGeom, steelMat);
    backCap.position.set(0, plinthH + (bodyH - plinthH) / 2, -(cabD - 0.18) / 2);
    cab.add(backCap);

    // Top deck plate with bevel-like rim
    const topDeck = new THREE.Mesh(
      new THREE.BoxGeometry(cabW + 0.02, 0.04, cabD - 0.16),
      darkMetalMat
    );
    topDeck.position.set(0, bodyH + 0.02, 0);
    cab.add(topDeck);

    const topCapCylGeom = new THREE.CylinderGeometry(capRadius + 0.01, capRadius + 0.01, 0.04, 16);
    const topFront = new THREE.Mesh(topCapCylGeom, darkMetalMat);
    topFront.position.set(0, bodyH + 0.02, (cabD - 0.16) / 2);
    cab.add(topFront);

    const topBack = new THREE.Mesh(topCapCylGeom, darkMetalMat);
    topBack.position.set(0, bodyH + 0.02, -(cabD - 0.16) / 2);
    cab.add(topBack);

    // Side recessed trim panel
    const trimGeom = new THREE.BoxGeometry(0.015, 0.56, cabD - 0.34);
    const trimL = new THREE.Mesh(trimGeom, darkMetalMat);
    trimL.position.set(-cabW / 2 - 0.002, 0.52, 0);
    cab.add(trimL);
    const trimR = new THREE.Mesh(trimGeom, darkMetalMat);
    trimR.position.set(cabW / 2 + 0.002, 0.52, 0);
    cab.add(trimR);

    // Inclined card/QR reader console on the entry (front +Z) side
    const readerHousing = new THREE.Group();
    readerHousing.position.set(0, bodyH + 0.045, 0.34);
    readerHousing.rotation.x = 0.42;

    const consoleBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.06, 0.24),
      darkMetalMat
    );
    consoleBox.position.set(0, 0.015, 0);
    readerHousing.add(consoleBox);

    const readerFace = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.008, 0.2),
      readerMat
    );
    readerFace.position.set(0, 0.046, 0);
    readerHousing.add(readerFace);
    cab.add(readerHousing);

    // LED status indicators on front (+Z) and back (-Z) end caps
    const ledHousingGeom = new THREE.BoxGeometry(0.16, 0.16, 0.04);
    const ledFaceGeom = new THREE.PlaneGeometry(0.13, 0.13);

    const frontLedHousing = new THREE.Mesh(ledHousingGeom, darkMetalMat);
    frontLedHousing.position.set(0, 0.66, cabD / 2 - 0.02);
    cab.add(frontLedHousing);

    const frontLedFace = new THREE.Mesh(ledFaceGeom, isAllowedLane ? greenLedMat : redLedMat);
    frontLedFace.position.set(0, 0.66, cabD / 2 + 0.002);
    cab.add(frontLedFace);

    const backLedHousing = new THREE.Mesh(ledHousingGeom, darkMetalMat);
    backLedHousing.position.set(0, 0.66, -cabD / 2 + 0.02);
    cab.add(backLedHousing);

    const backLedFace = new THREE.Mesh(ledFaceGeom, isAllowedLane ? redLedMat : greenLedMat);
    backLedFace.position.set(0, 0.66, -cabD / 2 - 0.002);
    backLedFace.rotation.y = Math.PI;
    cab.add(backLedFace);

    // Small yellow bumper band near bottom
    const bumper = new THREE.Mesh(
      new THREE.BoxGeometry(cabW + 0.012, 0.035, cabD - 0.22),
      yellowAccentMat
    );
    bumper.position.set(0, 0.13, 0);
    cab.add(bumper);

    // Tripod arm mechanism on the inner side facing the aisle
    const hubGroup = new THREE.Group();
    hubGroup.position.set(armDirection * (cabW / 2 + 0.015), 0.78, 0);
    // Tilt hub shaft slightly downward outward like real subway tripod gates
    hubGroup.rotation.z = -armDirection * 0.48;

    const hubCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.095, 0.08, 16),
      darkMetalMat
    );
    hubCollar.rotation.z = Math.PI / 2;
    hubCollar.position.set(armDirection * 0.03, 0, 0);
    hubGroup.add(hubCollar);

    const hubCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.068, 0.06, 16),
      chromeMat
    );
    hubCap.rotation.z = Math.PI / 2;
    hubCap.position.set(armDirection * 0.075, 0, 0);
    hubGroup.add(hubCap);

    // Three chrome tripod arms spaced 120 degrees apart
    const armLen = 0.56;
    const armGeom = new THREE.CylinderGeometry(0.018, 0.018, armLen, 12);
    const tipGeom = new THREE.SphereGeometry(0.02, 10, 10);

    for (let a = 0; a < 3; a++) {
      const armPivot = new THREE.Group();
      armPivot.position.set(armDirection * 0.08, 0, 0);
      armPivot.rotation.x = (a * Math.PI * 2) / 3 + 0.35;

      // Angle arm out from hub perpendicular to tilted axis
      const arm = new THREE.Mesh(armGeom, chromeMat);
      arm.rotation.z = -armDirection * (Math.PI / 2 - 0.12);
      arm.position.set(armDirection * (armLen / 2), 0.035, 0);
      armPivot.add(arm);

      const tip = new THREE.Mesh(tipGeom, rubberMat);
      tip.position.set(armDirection * armLen, 0.07, 0);
      armPivot.add(tip);

      hubGroup.add(armPivot);
    }

    cab.add(hubGroup);
    return cab;
  };

  // Left module faces right (+1), right module faces left (-1)
  group.add(createCabinetModule(cabPositionsX[0], true, 1));
  group.add(createCabinetModule(cabPositionsX[1], false, -1));

  // Low central slim divider bollard to frame the dual-module entry
  const midPost = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.88, 0.18),
    steelMat
  );
  midPost.position.set(0, 0.02 + 0.44, 0.5);
  group.add(midPost);

  const midCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.05, 0.2),
    darkMetalMat
  );
  midCap.position.set(0, 0.02 + 0.905, 0.5);
  group.add(midCap);

  // Subtle side barrier bar between modules on the center post
  const badge = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.16, 0.015),
    yellowAccentMat
  );
  badge.position.set(0, 0.66, 0.592);
  group.add(badge);

  setShadowRecursive(group);
  return group;
}
