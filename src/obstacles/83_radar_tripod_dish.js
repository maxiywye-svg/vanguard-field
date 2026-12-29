export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  group.name = 'radar_tripod_dish';
  group.userData = {
    id: '83',
    slug: 'radar_tripod_dish',
    name: 'Antena Parabólica Táctica',
    category: 'Base y Comunicaciones',
    coverType: 'peek',
    destructible: true,
    dimensions: { width: 1.45, height: 2.15, depth: 1.45 },
    collider: { type: 'box', size: [1.45, 2.15, 1.45], offset: [0, 1.075, 0] }
  };

  function makeShadowMesh(geo, mat) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function createDishTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#5c664a';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(40, 46, 32, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(205, 198, 170, 0.25)';
    ctx.fillRect(18, 18, 220, 6);
    ctx.fillRect(18, 232, 220, 6);

    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255,255,255,0.06)');
    grad.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  function createBoxLabelTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#3b4231';
    ctx.fillRect(0, 0, 256, 128);

    ctx.fillStyle = '#d4a62a';
    ctx.fillRect(16, 16, 224, 24);
    ctx.fillStyle = '#1d1f1b';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('RF-SAT UNIT 83', 128, 34);

    ctx.fillStyle = '#1f231e';
    ctx.fillRect(24, 56, 84, 50);
    ctx.strokeStyle = '#6f7862';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 56, 84, 50);

    ctx.fillStyle = '#38d36f';
    ctx.beginPath();
    ctx.arc(48, 81, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e0b12b';
    ctx.beginPath();
    ctx.arc(82, 81, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#9aa38c';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('PWR  SYNC', 32, 100);
    ctx.fillText('14.2 GHz', 132, 74);
    ctx.fillText('TX/RX LOCK', 132, 96);

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  const oliveMat = new THREE.MeshStandardMaterial({
    color: 0x4f5a3e,
    roughness: 0.68,
    metalness: 0.25
  });
  const oliveDarkMat = new THREE.MeshStandardMaterial({
    color: 0x39412d,
    roughness: 0.62,
    metalness: 0.35
  });
  const dishMat = new THREE.MeshStandardMaterial({
    color: 0x626c50,
    map: createDishTexture(),
    roughness: 0.56,
    metalness: 0.38,
    side: THREE.DoubleSide
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x565d62,
    roughness: 0.38,
    metalness: 0.82
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1e2022,
    roughness: 0.9,
    metalness: 0.05
  });
  const boxFrontMat = new THREE.MeshStandardMaterial({
    map: createBoxLabelTexture(),
    roughness: 0.58,
    metalness: 0.3
  });
  const lnbTipMat = new THREE.MeshStandardMaterial({
    color: 0xc2c6be,
    roughness: 0.45,
    metalness: 0.2
  });

  // Central tripod hub and mast
  const hubY = 0.88;
  const hub = makeShadowMesh(new THREE.CylinderGeometry(0.11, 0.13, 0.12, 10), oliveDarkMat);
  hub.position.set(0, hubY, 0);
  group.add(hub);

  const lowerMast = makeShadowMesh(new THREE.CylinderGeometry(0.042, 0.048, 0.98, 12), steelMat);
  lowerMast.position.set(0, 0.72, 0);
  group.add(lowerMast);

  const collarMid = makeShadowMesh(new THREE.CylinderGeometry(0.058, 0.058, 0.07, 12), oliveDarkMat);
  collarMid.position.set(0, 1.18, 0);
  group.add(collarMid);

  const upperMast = makeShadowMesh(new THREE.CylinderGeometry(0.032, 0.036, 0.42, 12), oliveMat);
  upperMast.position.set(0, 1.36, 0);
  group.add(upperMast);

  // Lower spreader ring
  const spreaderY = 0.38;
  const spreaderHub = makeShadowMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 10), oliveDarkMat);
  spreaderHub.position.set(0, spreaderY, 0);
  group.add(spreaderHub);

  // 3 folding tripod legs resting exactly at Y=0
  const footRadius = 0.62;
  const footHeight = 0.035;
  const legAngles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
  const legStartVec = new THREE.Vector3();
  const legEndVec = new THREE.Vector3();
  const upAxis = new THREE.Vector3(0, 1, 0);

  function addRod(p1, p2, rTop, rBot, mat) {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
    const mesh = makeShadowMesh(new THREE.CylinderGeometry(rTop, rBot, len, 8), mat);
    mesh.position.copy(mid);
    mesh.quaternion.setFromUnitVectors(upAxis, dir.normalize());
    group.add(mesh);
    return mesh;
  }

  for (let i = 0; i < 3; i++) {
    const a = legAngles[i] + Math.PI / 6;
    const fx = Math.cos(a) * footRadius;
    const fz = Math.sin(a) * footRadius;

    // Ground foot pad seated exactly at Y=0
    const footPad = makeShadowMesh(new THREE.CylinderGeometry(0.055, 0.075, footHeight, 8), rubberMat);
    footPad.position.set(fx, footHeight / 2, fz);
    group.add(footPad);

    const ankle = makeShadowMesh(new THREE.BoxGeometry(0.06, 0.04, 0.06), steelMat);
    ankle.position.set(fx, footHeight + 0.015, fz);
    group.add(ankle);

    // Main leg from hub to foot
    legStartVec.set(Math.cos(a) * 0.095, hubY - 0.02, Math.sin(a) * 0.095);
    legEndVec.set(fx, footHeight + 0.02, fz);
    addRod(legStartVec, legEndVec, 0.026, 0.022, oliveMat);

    // Folding locking sleeve halfway down
    const sleevePos = new THREE.Vector3().lerpVectors(legStartVec, legEndVec, 0.56);
    const sleeveDir = new THREE.Vector3().subVectors(legEndVec, legStartVec).normalize();
    const sleeve = makeShadowMesh(new THREE.CylinderGeometry(0.033, 0.033, 0.08, 8), oliveDarkMat);
    sleeve.position.copy(sleevePos);
    sleeve.quaternion.setFromUnitVectors(upAxis, sleeveDir);
    group.add(sleeve);

    // Diagonal spreader strut
    const strutStart = new THREE.Vector3(Math.cos(a) * 0.065, spreaderY, Math.sin(a) * 0.065);
    addRod(strutStart, sleevePos, 0.013, 0.013, steelMat);
  }

  // Cable / RF control box resting between legs on ground (Y=0)
  const boxGroup = new THREE.Group();
  boxGroup.position.set(0.18, 0, -0.2);
  boxGroup.rotation.y = -0.35;

  const boxBody = makeShadowMesh(new THREE.BoxGeometry(0.32, 0.22, 0.24), oliveDarkMat);
  boxBody.position.set(0, 0.125, 0);
  boxGroup.add(boxBody);

  // Rubber feet on box bottom resting at Y=0
  const boxFootGeo = new THREE.BoxGeometry(0.045, 0.018, 0.045);
  const footOffsets = [
    [-0.12, 0.009, -0.08],
    [0.12, 0.009, -0.08],
    [-0.12, 0.009, 0.08],
    [0.12, 0.009, 0.08]
  ];
  for (let i = 0; i < footOffsets.length; i++) {
    const bf = makeShadowMesh(boxFootGeo, rubberMat);
    bf.position.set(footOffsets[i][0], footOffsets[i][1], footOffsets[i][2]);
    boxGroup.add(bf);
  }

  const boxFace = makeShadowMesh(new THREE.PlaneGeometry(0.28, 0.18), boxFrontMat);
  boxFace.position.set(0, 0.125, 0.121);
  boxGroup.add(boxFace);

  const boxHandle = makeShadowMesh(new THREE.BoxGeometry(0.14, 0.02, 0.025), steelMat);
  boxHandle.position.set(0, 0.245, 0);
  boxGroup.add(boxHandle);

  group.add(boxGroup);

  // Gimbal / Azimuth-Elevation mount at top of mast
  const mountY = 1.54;
  const azBase = makeShadowMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12), oliveDarkMat);
  azBase.position.set(0, mountY, 0);
  group.add(azBase);

  const yokeBar = makeShadowMesh(new THREE.BoxGeometry(0.22, 0.05, 0.08), steelMat);
  yokeBar.position.set(0, mountY + 0.055, 0);
  group.add(yokeBar);

  const sideArmGeo = new THREE.BoxGeometry(0.03, 0.18, 0.07);
  const armL = makeShadowMesh(sideArmGeo, steelMat);
  armL.position.set(-0.095, mountY + 0.12, 0);
  group.add(armL);

  const armR = makeShadowMesh(sideArmGeo, steelMat);
  armR.position.set(0.095, mountY + 0.12, 0);
  group.add(armR);

  const handWheel = makeShadowMesh(new THREE.TorusGeometry(0.055, 0.01, 8, 14), rubberMat);
  handWheel.rotation.y = Math.PI / 2;
  handWheel.position.set(0.135, mountY + 0.14, 0);
  group.add(handWheel);

  // Parabolic Dish Assembly (LatheGeometry) tilted upward
  const dishPivot = new THREE.Group();
  dishPivot.position.set(0, mountY + 0.14, 0);
  dishPivot.rotation.x = -0.36; // tilted ~21 deg upward

  // Build parabolic profile for LatheGeometry (opens toward +Y before rotating to +Z)
  const dishRadius = 0.56;
  const dishDepth = 0.22;
  const lathePoints = [];
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const r = t * dishRadius;
    const y = t * t * dishDepth;
    lathePoints.push(new THREE.Vector2(Math.max(r, 0.004), y));
  }
  const dishGeo = new THREE.LatheGeometry(lathePoints, 28);
  const dishMesh = makeShadowMesh(dishGeo, dishMat);
  dishMesh.rotation.x = Math.PI / 2; // open toward +Z
  dishMesh.position.z = 0.06;
  dishPivot.add(dishMesh);

  // Rolled rim stiffening ring
  const rim = makeShadowMesh(new THREE.TorusGeometry(dishRadius, 0.018, 8, 28), oliveDarkMat);
  rim.position.z = 0.06 + dishDepth;
  dishPivot.add(rim);

  // Rear mounting hub & stiffening flange
  const rearFlange = makeShadowMesh(new THREE.CylinderGeometry(0.14, 0.16, 0.09, 14), oliveDarkMat);
  rearFlange.rotation.x = Math.PI / 2;
  rearFlange.position.z = 0.03;
  dishPivot.add(rearFlange);

  const rearRibGeo = new THREE.BoxGeometry(0.025, 0.54, 0.03);
  for (let i = 0; i < 4; i++) {
    const rib = makeShadowMesh(rearRibGeo, oliveDarkMat);
    rib.rotation.z = (i * Math.PI) / 4;
    rib.position.z = 0.045;
    dishPivot.add(rib);
  }

  // LNB Receiver & 3 feed support struts
  const lnbZ = 0.56;
  const lnbHead = makeShadowMesh(new THREE.CylinderGeometry(0.042, 0.032, 0.13, 12), oliveDarkMat);
  lnbHead.rotation.x = Math.PI / 2;
  lnbHead.position.set(0, 0, lnbZ);
  dishPivot.add(lnbHead);

  const lnbCap = makeShadowMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 12), lnbTipMat);
  lnbCap.rotation.x = Math.PI / 2;
  lnbCap.position.set(0, 0, lnbZ - 0.065);
  dishPivot.add(lnbCap);

  const lnbBox = makeShadowMesh(new THREE.BoxGeometry(0.055, 0.075, 0.05), steelMat);
  lnbBox.position.set(0, -0.055, lnbZ + 0.02);
  dishPivot.add(lnbBox);

  const strutAngles = [Math.PI / 2, (7 * Math.PI) / 6, (11 * Math.PI) / 6];
  for (let i = 0; i < 3; i++) {
    const sa = strutAngles[i];
    const startPt = new THREE.Vector3(
      Math.cos(sa) * (dishRadius * 0.92),
      Math.sin(sa) * (dishRadius * 0.92),
      0.06 + dishDepth * 0.85
    );
    const endPt = new THREE.Vector3(
      Math.cos(sa) * 0.03,
      Math.sin(sa) * 0.03,
      lnbZ
    );
    const dir = new THREE.Vector3().subVectors(endPt, startPt);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(startPt, endPt).multiplyScalar(0.5);
    const sMesh = makeShadowMesh(new THREE.CylinderGeometry(0.008, 0.008, len, 6), steelMat);
    sMesh.position.copy(mid);
    sMesh.quaternion.setFromUnitVectors(upAxis, dir.normalize());
    dishPivot.add(sMesh);
  }

  group.add(dishPivot);

  // Coaxial cable from dish rear down mast into cable box
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, mountY + 0.08, -0.04),
    new THREE.Vector3(0.06, 1.32, -0.07),
    new THREE.Vector3(0.07, 0.88, -0.08),
    new THREE.Vector3(0.14, 0.45, -0.14),
    new THREE.Vector3(0.16, 0.22, -0.18)
  ]);
  const cableMesh = makeShadowMesh(new THREE.TubeGeometry(cableCurve, 18, 0.011, 6, false), rubberMat);
  group.add(cableMesh);

  return group;
}
