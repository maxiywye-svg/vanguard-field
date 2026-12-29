export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  const W = 0.95;
  const H = 1.52;
  const D = 0.8;

  group.name = 'welding_cart_cylinders';
  group.userData = {
    id: '60',
    slug: 'welding_cart_cylinders',
    name: 'Carro de Soldadura Oxiacetilénica',
    category: 'Taller y Combustible',
    coverType: 'peek',
    destructible: true,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makeMesh(geom, mat) {
    const m = new THREE.Mesh(geom, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function createGaugeTexture(colorHex, angleDeg) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const cx = 64;
    const cy = 64;

    ctx.fillStyle = '#edeae0';
    ctx.beginPath();
    ctx.arc(cx, cy, 60, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i <= 8; i++) {
      const rad = ((135 + i * 33.75) * Math.PI) / 180;
      ctx.strokeStyle = '#202224';
      ctx.lineWidth = i % 2 === 0 ? 3.5 : 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * 38, cy + Math.sin(rad) * 38);
      ctx.lineTo(cx + Math.cos(rad) * 50, cy + Math.sin(rad) * 50);
      ctx.stroke();
    }

    const nRad = (angleDeg * Math.PI) / 180;
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(nRad) * 42, cy + Math.sin(nRad) * 42);
    ctx.stroke();

    ctx.fillStyle = '#1a1c1e';
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();

    return new THREE.CanvasTexture(canvas);
  }

  function createCylinderLabelTexture(bg, text) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = '#f4f0e6';
    ctx.fillRect(8, 12, 240, 72);
    ctx.fillStyle = '#1a1c1e';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 48);
    return new THREE.CanvasTexture(canvas);
  }

  const cartSteelMat = new THREE.MeshStandardMaterial({
    color: 0x2c3035,
    roughness: 0.62,
    metalness: 0.78
  });

  const o2GreenMat = new THREE.MeshStandardMaterial({
    color: 0x225c39,
    roughness: 0.36,
    metalness: 0.52
  });

  const acetMaroonMat = new THREE.MeshStandardMaterial({
    color: 0x6b1d26,
    roughness: 0.38,
    metalness: 0.48
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc2983b,
    roughness: 0.30,
    metalness: 0.90
  });

  const chainMat = new THREE.MeshStandardMaterial({
    color: 0x707780,
    roughness: 0.46,
    metalness: 0.86
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a1c,
    roughness: 0.92,
    metalness: 0.08
  });

  const hoseGreenMat = new THREE.MeshStandardMaterial({
    color: 0x246b3e,
    roughness: 0.78,
    metalness: 0.10
  });

  const hoseRedMat = new THREE.MeshStandardMaterial({
    color: 0x992622,
    roughness: 0.78,
    metalness: 0.10
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x8e959c,
    roughness: 0.38,
    metalness: 0.82
  });

  const gaugeGreenMat = new THREE.MeshStandardMaterial({
    map: createGaugeTexture('#225c39', 260),
    roughness: 0.25,
    metalness: 0.1
  });

  const gaugeMaroonMat = new THREE.MeshStandardMaterial({
    map: createGaugeTexture('#6b1d26', 235),
    roughness: 0.25,
    metalness: 0.1
  });

  const o2LabelMat = new THREE.MeshStandardMaterial({
    map: createCylinderLabelTexture('#225c39', 'OXIGENO'),
    roughness: 0.45,
    metalness: 0.15
  });

  const acLabelMat = new THREE.MeshStandardMaterial({
    map: createCylinderLabelTexture('#6b1d26', 'ACETILENO'),
    roughness: 0.45,
    metalness: 0.15
  });

  // Hand-truck cart base plate (resting just above wheel/foot clearance)
  const baseY = 0.05;
  const baseW = 0.76;
  const baseD = 0.38;
  const basePlate = makeMesh(new THREE.BoxGeometry(baseW, 0.025, baseD), cartSteelMat);
  basePlate.position.set(0, baseY + 0.0125, 0.04);
  group.add(basePlate);

  // Front raised lip preventing cylinders from sliding forward
  const frontLip = makeMesh(new THREE.BoxGeometry(baseW, 0.055, 0.022), cartSteelMat);
  frontLip.position.set(0, baseY + 0.038, 0.04 + baseD / 2 - 0.011);
  group.add(frontLip);

  // 2 front steel resting feet (grounded at Y=0)
  [-0.28, 0.28].forEach((fx) => {
    const foot = makeMesh(new THREE.BoxGeometry(0.05, baseY, 0.05), cartSteelMat);
    foot.position.set(fx, baseY / 2, 0.18);
    group.add(foot);
  });

  // 2 large rear rubber wheels on steel axle (grounded at Y=0)
  const wheelR = 0.15;
  const wheelW = 0.052;
  const axleZ = -0.17;
  const axle = makeMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.86, 10), cartSteelMat);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(0, wheelR, axleZ);
  group.add(axle);

  [-1, 1].forEach((sx) => {
    const wx = sx * 0.415;
    const tire = makeMesh(new THREE.CylinderGeometry(wheelR, wheelR, wheelW, 24), rubberMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, wheelR, axleZ);
    group.add(tire);

    const rim = makeMesh(new THREE.CylinderGeometry(wheelR * 0.56, wheelR * 0.56, wheelW + 0.008, 16), rimMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.set(wx, wheelR, axleZ);
    group.add(rim);

    const hub = makeMesh(new THREE.CylinderGeometry(0.022, 0.022, wheelW + 0.02, 10), cartSteelMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, wheelR, axleZ);
    group.add(hub);
  });

  // Vertical back frame rails & top angled push handle
  const railZ = -0.14;
  [-0.31, 0.31].forEach((rx) => {
    const post = makeMesh(new THREE.CylinderGeometry(0.018, 0.018, 1.06, 10), cartSteelMat);
    post.position.set(rx, baseY + 0.54, railZ);
    group.add(post);

    // Lower gusset bracket connecting axle to vertical rail
    const brace = makeMesh(new THREE.BoxGeometry(0.024, 0.14, 0.08), cartSteelMat);
    brace.position.set(rx, wheelR, railZ - 0.02);
    group.add(brace);
  });

  // Rear push handle loop
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.31, baseY + 1.06, railZ),
    new THREE.Vector3(-0.31, baseY + 1.24, railZ - 0.17),
    new THREE.Vector3(-0.22, baseY + 1.27, railZ - 0.21),
    new THREE.Vector3(0.22, baseY + 1.27, railZ - 0.21),
    new THREE.Vector3(0.31, baseY + 1.24, railZ - 0.17),
    new THREE.Vector3(0.31, baseY + 1.06, railZ)
  ]);
  const handleTube = makeMesh(new THREE.TubeGeometry(handleCurve, 24, 0.016, 10, false), cartSteelMat);
  group.add(handleTube);

  // Curved steel cradle bar wrapping halfway behind the tanks
  const cradleY = 0.84;
  const cradleBar = makeMesh(new THREE.BoxGeometry(0.68, 0.055, 0.03), cartSteelMat);
  cradleBar.position.set(0, cradleY, railZ + 0.02);
  group.add(cradleBar);

  // Helper to construct tall high-pressure gas cylinder with valve, regulator & dual gauges
  function buildGasCylinder(cfg) {
    const c = new THREE.Group();
    const r = cfg.radius;
    const cylH = cfg.bodyHeight;

    // Main cylinder tank
    const tank = makeMesh(new THREE.CylinderGeometry(r, r, cylH, 24), cfg.mat);
    tank.position.y = cylH / 2;
    c.add(tank);

    // Smooth dome shoulder
    const dome = makeMesh(
      new THREE.SphereGeometry(r, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      cfg.mat
    );
    dome.scale.y = 0.82;
    dome.position.y = cylH;
    c.add(dome);

    // Protective neck collar ring
    const collar = makeMesh(new THREE.CylinderGeometry(r * 0.36, r * 0.42, 0.055, 16), cfg.mat);
    collar.position.y = cylH + r * 0.72;
    c.add(collar);

    // Label band near upper chest
    const label = makeMesh(new THREE.PlaneGeometry(r * 1.45, 0.10), cfg.labelMat);
    label.position.set(0, cylH * 0.74, r + 0.005);
    c.add(label);

    // Brass valve stem & handwheel
    const valveBaseY = cylH + r * 0.72 + 0.03;
    const stem = makeMesh(new THREE.CylinderGeometry(0.018, 0.022, 0.11, 10), brassMat);
    stem.position.y = valveBaseY + 0.04;
    c.add(stem);

    const handWheel = makeMesh(new THREE.TorusGeometry(0.044, 0.009, 8, 18), cartSteelMat);
    handWheel.rotation.x = Math.PI / 2;
    handWheel.position.y = valveBaseY + 0.095;
    c.add(handWheel);

    // Regulator body jutting forward
    const regZ = 0.088;
    const regPipe = makeMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8), brassMat);
    regPipe.rotation.x = Math.PI / 2;
    regPipe.position.set(0, valveBaseY + 0.035, 0.045);
    c.add(regPipe);

    const regBody = makeMesh(new THREE.CylinderGeometry(0.042, 0.042, 0.042, 16), brassMat);
    regBody.rotation.x = Math.PI / 2;
    regBody.position.set(0, valveBaseY + 0.035, regZ);
    c.add(regBody);

    // T-handle adjuster
    const tStem = makeMesh(new THREE.CylinderGeometry(0.009, 0.009, 0.04, 8), brassMat);
    tStem.rotation.x = Math.PI / 2;
    tStem.position.set(0, valveBaseY + 0.035, regZ + 0.03);
    c.add(tStem);

    // 2 small pressure gauges angled up from regulator
    [-0.045, 0.045].forEach((gx) => {
      const gHousing = makeMesh(new THREE.CylinderGeometry(0.031, 0.031, 0.022, 16), brassMat);
      gHousing.rotation.x = Math.PI / 2;
      gHousing.position.set(gx, valveBaseY + 0.095, regZ);
      c.add(gHousing);

      const gDial = makeMesh(new THREE.CircleGeometry(0.027, 16), cfg.gaugeMat);
      gDial.position.set(gx, valveBaseY + 0.095, regZ + 0.012);
      c.add(gDial);
    });

    return c;
  }

  // Green Oxygen cylinder (taller & slightly slimmer, total height ~1.52m)
  const o2Cyl = buildGasCylinder({
    radius: 0.125,
    bodyHeight: 1.18,
    mat: o2GreenMat,
    labelMat: o2LabelMat,
    gaugeMat: gaugeGreenMat
  });
  o2Cyl.position.set(-0.155, baseY + 0.025, 0.045);
  group.add(o2Cyl);

  // Maroon Acetylene cylinder (slightly wider & shorter)
  const acCyl = buildGasCylinder({
    radius: 0.145,
    bodyHeight: 0.98,
    mat: acetMaroonMat,
    labelMat: acLabelMat,
    gaugeMat: gaugeMaroonMat
  });
  acCyl.position.set(0.165, baseY + 0.025, 0.045);
  group.add(acCyl);

  // Securing chain wrapping around both cylinders from left rail to right rail
  const chainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.31, cradleY, railZ + 0.02),
    new THREE.Vector3(-0.29, cradleY, 0.08),
    new THREE.Vector3(-0.16, cradleY, 0.195),
    new THREE.Vector3(0.0, cradleY, 0.185),
    new THREE.Vector3(0.165, cradleY, 0.212),
    new THREE.Vector3(0.31, cradleY, 0.09),
    new THREE.Vector3(0.31, cradleY, railZ + 0.02)
  ]);
  const chainPts = chainCurve.getPoints(26);
  for (let i = 0; i < chainPts.length - 1; i++) {
    const p0 = chainPts[i];
    const p1 = chainPts[i + 1];
    const mid = p0.clone().add(p1).multiplyScalar(0.5);
    const link = makeMesh(new THREE.TorusGeometry(0.014, 0.0042, 6, 10), chainMat);
    link.position.copy(mid);
    link.lookAt(p1);
    if (i % 2 === 1) link.rotateZ(Math.PI / 2);
    group.add(link);
  }

  // Side hose hook bracket + coiled twin green/red welding hoses
  const hookX = 0.34;
  const hookY = 1.02;
  const hookBar = makeMesh(new THREE.BoxGeometry(0.08, 0.018, 0.09), cartSteelMat);
  hookBar.position.set(hookX, hookY, railZ + 0.04);
  group.add(hookBar);

  for (let i = 0; i < 4; i++) {
    const coilR = 0.145 + (i % 2) * 0.014;
    const gCoil = makeMesh(new THREE.TorusGeometry(coilR, 0.01, 8, 22), hoseGreenMat);
    gCoil.rotation.y = Math.PI / 2 - 0.18;
    gCoil.position.set(hookX + 0.02 + i * 0.016, hookY - 0.135, railZ + 0.06);
    group.add(gCoil);

    const rCoil = makeMesh(new THREE.TorusGeometry(coilR - 0.016, 0.01, 8, 22), hoseRedMat);
    rCoil.rotation.y = Math.PI / 2 - 0.18;
    rCoil.position.set(hookX + 0.028 + i * 0.016, hookY - 0.142, railZ + 0.06);
    group.add(rCoil);
  }

  // Welding torch hung loosely on side hook
  const torchGrip = makeMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 10), brassMat);
  torchGrip.position.set(hookX + 0.09, hookY + 0.05, railZ + 0.10);
  torchGrip.rotation.z = -0.22;
  group.add(torchGrip);

  const torchTip = makeMesh(new THREE.CylinderGeometry(0.006, 0.009, 0.14, 8), brassMat);
  torchTip.position.set(hookX + 0.115, hookY + 0.18, railZ + 0.12);
  torchTip.rotation.set(0.3, 0, -0.35);
  group.add(torchTip);

  return group;
}
