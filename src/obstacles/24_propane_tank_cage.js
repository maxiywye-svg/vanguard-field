export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  const W = 1.1;
  const H = 1.45;
  const D = 1.1;

  group.name = 'propane_tank_cage';
  group.userData = {
    id: '24',
    slug: 'propane_tank_cage',
    name: 'Jaula de Cilindros de Gas',
    category: 'Barriles y Tanques',
    coverType: 'mid',
    destructible: true,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makeWarningSignTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#e8e4da';
    ctx.fillRect(0, 0, 512, 192);

    ctx.fillStyle = '#c4241b';
    ctx.fillRect(10, 10, 492, 66);

    ctx.strokeStyle = '#1d1d20';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 176);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText('PELIGRO', 256, 60);

    ctx.fillStyle = '#1a1a1d';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('GAS PROPANO - GLP', 256, 118);

    ctx.fillStyle = '#b5451b';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('ALTAMENTE INFLAMABLE  NO FUMAR', 256, 158);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  const cageMat = new THREE.MeshStandardMaterial({
    color: 0x3b4046,
    metalness: 0.78,
    roughness: 0.44
  });

  const meshBarMat = new THREE.MeshStandardMaterial({
    color: 0x495057,
    metalness: 0.75,
    roughness: 0.48
  });

  const floorPlateMat = new THREE.MeshStandardMaterial({
    color: 0x2c3035,
    metalness: 0.8,
    roughness: 0.54
  });

  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x31363c,
    metalness: 0.74,
    roughness: 0.46
  });

  const signMat = new THREE.MeshStandardMaterial({
    map: makeWarningSignTexture(),
    metalness: 0.1,
    roughness: 0.58
  });

  const tankMat = new THREE.MeshStandardMaterial({
    color: 0xc9d0d6,
    metalness: 0.45,
    roughness: 0.38
  });

  const tankAccentMat = new THREE.MeshStandardMaterial({
    color: 0x2a6091,
    metalness: 0.35,
    roughness: 0.48
  });

  const tankRingMat = new THREE.MeshStandardMaterial({
    color: 0x525860,
    metalness: 0.72,
    roughness: 0.5
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc49c3d,
    metalness: 0.9,
    roughness: 0.26
  });

  const valveWheelMat = new THREE.MeshStandardMaterial({
    color: 0x8f221e,
    metalness: 0.3,
    roughness: 0.52
  });

  const padlockSteelMat = new THREE.MeshStandardMaterial({
    color: 0xb5bcc4,
    metalness: 0.92,
    roughness: 0.24
  });

  const halfW = 0.52;
  const halfD = 0.52;
  const baseH = 0.045;
  const cageTopY = 1.42;

  // Steel floor tray resting at Y=0
  const floorTray = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.04, baseH, halfD * 2 + 0.04), floorPlateMat);
  floorTray.position.y = baseH / 2;
  group.add(floorTray);

  // Corner L-section angle-iron posts
  const postH = cageTopY - baseH;
  const postW = 0.05;
  const postT = 0.009;
  const corners = [
    [-halfW, -halfD, 1, 1],
    [halfW, -halfD, -1, 1],
    [-halfW, halfD, 1, -1],
    [halfW, halfD, -1, -1]
  ];
  for (const [cx, cz, sx, sz] of corners) {
    const flangeX = new THREE.Mesh(new THREE.BoxGeometry(postW, postH, postT), cageMat);
    flangeX.position.set(cx + sx * (postW / 2 - postT / 2), baseH + postH / 2, cz);
    group.add(flangeX);

    const flangeZ = new THREE.Mesh(new THREE.BoxGeometry(postT, postH, postW), cageMat);
    flangeZ.position.set(cx, baseH + postH / 2, cz + sz * (postW / 2 - postT / 2));
    group.add(flangeZ);
  }

  // Horizontal perimeter frame rails (bottom, mid, top)
  const railHeights = [baseH + 0.025, 0.72, cageTopY - 0.025];
  for (const ry of railHeights) {
    // Back rail
    const backRail = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.032, 0.028), cageMat);
    backRail.position.set(0, ry, -halfD);
    group.add(backRail);

    // Side rails
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.032, halfD * 2), cageMat);
    leftRail.position.set(-halfW, ry, 0);
    group.add(leftRail);

    const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.032, halfD * 2), cageMat);
    rightRail.position.set(halfW, ry, 0);
    group.add(rightRail);
  }

  // Front top and bottom fixed headers
  const frontBot = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.032, 0.028), cageMat);
  frontBot.position.set(0, baseH + 0.025, halfD);
  group.add(frontBot);

  const frontTop = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.032, 0.028), cageMat);
  frontTop.position.set(0, cageTopY - 0.025, halfD);
  group.add(frontTop);

  // Wire mesh bars on back and sides
  const barCount = 7;
  const barSpan = halfW * 2 - 0.14;
  for (let i = 0; i < barCount; i++) {
    const offset = -barSpan / 2 + (i / (barCount - 1)) * barSpan;
    const backBar = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, postH - 0.04, 6), meshBarMat);
    backBar.position.set(offset, baseH + postH / 2, -halfD);
    group.add(backBar);

    const leftBar = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, postH - 0.04, 6), meshBarMat);
    leftBar.position.set(-halfW, baseH + postH / 2, offset);
    group.add(leftBar);

    const rightBar = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, postH - 0.04, 6), meshBarMat);
    rightBar.position.set(halfW, baseH + postH / 2, offset);
    group.add(rightBar);
  }

  // Additional horizontal mesh wires
  for (const hy of [0.38, 1.06]) {
    const hwBack = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 - 0.02, 0.01, 0.01), meshBarMat);
    hwBack.position.set(0, hy, -halfD);
    group.add(hwBack);

    const hwLeft = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, halfD * 2 - 0.02), meshBarMat);
    hwLeft.position.set(-halfW, hy, 0);
    group.add(hwLeft);

    const hwRight = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, halfD * 2 - 0.02), meshBarMat);
    hwRight.position.set(halfW, hy, 0);
    group.add(hwRight);
  }

  // Front hinged mesh door
  const doorGroup = new THREE.Group();
  const doorW = halfW * 2 - 0.08;
  const doorH = postH - 0.09;
  const doorY = baseH + postH / 2;
  doorGroup.position.set(0, doorY, halfD + 0.006);

  // Door outer frame
  const dTop = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.028, 0.024), cageMat);
  dTop.position.y = doorH / 2 - 0.014;
  doorGroup.add(dTop);

  const dBot = new THREE.Mesh(new THREE.BoxGeometry(doorW, 0.028, 0.024), cageMat);
  dBot.position.y = -doorH / 2 + 0.014;
  doorGroup.add(dBot);

  const dLeft = new THREE.Mesh(new THREE.BoxGeometry(0.028, doorH, 0.024), cageMat);
  dLeft.position.x = -doorW / 2 + 0.014;
  doorGroup.add(dLeft);

  const dRight = new THREE.Mesh(new THREE.BoxGeometry(0.028, doorH, 0.024), cageMat);
  dRight.position.x = doorW / 2 - 0.014;
  doorGroup.add(dRight);

  const dMid = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.02, 0.02, 0.016), cageMat);
  doorGroup.add(dMid);

  // Vertical and horizontal mesh rods on door
  for (let i = 0; i < 6; i++) {
    const x = -doorW / 2 + 0.14 + (i / 5) * (doorW - 0.28);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, doorH - 0.04, 6), meshBarMat);
    rod.position.set(x, 0, 0);
    doorGroup.add(rod);
  }
  for (const wy of [-0.32, 0.32]) {
    const hRod = new THREE.Mesh(new THREE.BoxGeometry(doorW - 0.04, 0.008, 0.008), meshBarMat);
    hRod.position.set(0, wy, 0);
    doorGroup.add(hRod);
  }

  // Two hinges on left edge
  for (const hy of [-0.38, 0.38]) {
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 10), cageMat);
    hinge.position.set(-doorW / 2, hy, 0.012);
    doorGroup.add(hinge);
  }

  // Hasp latch & brass padlock on right edge
  const hasp = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.036, 0.018), cageMat);
  hasp.position.set(doorW / 2 - 0.015, 0.02, 0.016);
  doorGroup.add(hasp);

  const padlockBody = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.052, 0.022), brassMat);
  padlockBody.position.set(doorW / 2 - 0.015, -0.028, 0.03);
  doorGroup.add(padlockBody);

  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0045, 8, 16, Math.PI), padlockSteelMat);
  shackle.position.set(doorW / 2 - 0.015, -0.002, 0.03);
  doorGroup.add(shackle);

  // Warning sign plate mounted on front upper door
  const signPlate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.21, 0.01), signMat);
  signPlate.position.set(0, 0.29, 0.018);
  doorGroup.add(signPlate);

  group.add(doorGroup);

  // Solid top roof plate (height reaches 1.45m)
  const roof = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.06, 0.03, halfD * 2 + 0.06), roofMat);
  roof.position.y = cageTopY + 0.015;
  group.add(roof);

  // 4 Vertical propane cylinders inside cage
  const tankPts = [
    new THREE.Vector2(0.0, 0.04),
    new THREE.Vector2(0.11, 0.04),
    new THREE.Vector2(0.155, 0.065),
    new THREE.Vector2(0.188, 0.12),
    new THREE.Vector2(0.195, 0.18),
    new THREE.Vector2(0.195, 0.78),
    new THREE.Vector2(0.188, 0.86),
    new THREE.Vector2(0.155, 0.93),
    new THREE.Vector2(0.095, 0.975),
    new THREE.Vector2(0.04, 0.99),
    new THREE.Vector2(0.04, 1.02),
    new THREE.Vector2(0.0, 1.02)
  ];
  const tankBodyGeo = new THREE.LatheGeometry(tankPts, 28);
  const footRingGeo = new THREE.CylinderGeometry(0.152, 0.158, 0.06, 24, 1, true);
  const collarGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.17, 20, 1, true);
  const bandGeo = new THREE.CylinderGeometry(0.197, 0.197, 0.10, 28, 1, true);

  const tankPositions = [
    [-0.24, -0.24],
    [0.24, -0.24],
    [-0.24, 0.24],
    [0.24, 0.24]
  ];

  for (let i = 0; i < tankPositions.length; i++) {
    const [tx, tz] = tankPositions[i];
    const tg = new THREE.Group();
    tg.position.set(tx, baseH, tz);
    tg.rotation.y = i * 1.1;

    const foot = new THREE.Mesh(footRingGeo, tankRingMat);
    foot.position.y = 0.03;
    tg.add(foot);

    const body = new THREE.Mesh(tankBodyGeo, tankMat);
    tg.add(body);

    const band = new THREE.Mesh(bandGeo, tankAccentMat);
    band.position.y = 0.56;
    tg.add(band);

    // Protective collar shroud with rolled top rim
    const collar = new THREE.Mesh(collarGeo, tankRingMat);
    collar.position.y = 1.03;
    tg.add(collar);

    const collarRim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.01, 8, 24), tankRingMat);
    collarRim.rotation.x = Math.PI / 2;
    collarRim.position.y = 1.115;
    tg.add(collarRim);

    // Brass OPD valve body
    const valveStem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.08, 12), brassMat);
    valveStem.position.y = 1.04;
    tg.add(valveStem);

    const valveHex = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.028, 6), brassMat);
    valveHex.position.y = 1.055;
    tg.add(valveHex);

    // Brass side outlet nozzle
    const outlet = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.055, 10), brassMat);
    outlet.rotation.z = Math.PI / 2;
    outlet.position.set(0.036, 1.055, 0);
    tg.add(outlet);

    // Red handwheel
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 8, 16), valveWheelMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.y = 1.10;
    tg.add(wheel);

    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.007, 0.01), valveWheelMat);
      spoke.position.y = 1.10;
      spoke.rotation.y = (s * Math.PI) / 3;
      tg.add(spoke);
    }

    const capNut = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.018, 8), brassMat);
    capNut.position.y = 1.104;
    tg.add(capNut);

    group.add(tg);
  }

  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return group;
}
