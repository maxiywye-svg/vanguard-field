export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  const W = 1.25;
  const H = 1.08;
  const D = 0.62;

  group.name = 'air_compressor_wheeled';
  group.userData = {
    id: '59',
    slug: 'air_compressor_wheeled',
    name: 'Compresor de Aire Industrial',
    category: 'Taller y Combustible',
    coverType: 'low',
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

  function createGaugeTexture(title, needleAngleDeg, redStartDeg) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const cx = 128;
    const cy = 128;

    // White dial face
    ctx.fillStyle = '#ece9df';
    ctx.beginPath();
    ctx.arc(cx, cy, 122, 0, Math.PI * 2);
    ctx.fill();

    // Outer border
    ctx.strokeStyle = '#1e2124';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cy, 118, 0, Math.PI * 2);
    ctx.stroke();

    // Red danger arc
    ctx.strokeStyle = '#c42b23';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, 94, (redStartDeg * Math.PI) / 180, (45 * Math.PI) / 180);
    ctx.stroke();

    // Dial ticks
    for (let i = 0; i <= 12; i++) {
      const deg = 135 + i * 22.5;
      const rad = (deg * Math.PI) / 180;
      const rIn = i % 2 === 0 ? 78 : 88;
      const rOut = 104;
      ctx.strokeStyle = '#1c1e20';
      ctx.lineWidth = i % 2 === 0 ? 5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * rIn, cy + Math.sin(rad) * rIn);
      ctx.lineTo(cx + Math.cos(rad) * rOut, cy + Math.sin(rad) * rOut);
      ctx.stroke();
    }

    ctx.fillStyle = '#222629';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, cx, cy + 56);

    // Needle
    const nRad = (needleAngleDeg * Math.PI) / 180;
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(nRad) * 20, cy - Math.sin(nRad) * 20);
    ctx.lineTo(cx + Math.cos(nRad) * 86, cy + Math.sin(nRad) * 86);
    ctx.stroke();

    ctx.fillStyle = '#1a1c1e';
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();

    return new THREE.CanvasTexture(canvas);
  }

  function createTankWarningTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#174f8a';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#d9a41a';
    ctx.fillRect(10, 18, 236, 92);
    ctx.fillStyle = '#1a1c1e';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('150 PSI', 128, 60);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('AIRE COMPRIMIDO', 128, 92);
    return new THREE.CanvasTexture(canvas);
  }

  const tankBlueMat = new THREE.MeshStandardMaterial({
    color: 0x17528f,
    roughness: 0.34,
    metalness: 0.56
  });

  const tankLabelMat = new THREE.MeshStandardMaterial({
    map: createTankWarningTexture(),
    roughness: 0.42,
    metalness: 0.3
  });

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x262a2e,
    roughness: 0.62,
    metalness: 0.78
  });

  const aluMat = new THREE.MeshStandardMaterial({
    color: 0x8e959c,
    roughness: 0.38,
    metalness: 0.85
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc2983b,
    roughness: 0.32,
    metalness: 0.88
  });

  const redKnobMat = new THREE.MeshStandardMaterial({
    color: 0xb8241b,
    roughness: 0.42,
    metalness: 0.25
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a1c,
    roughness: 0.92,
    metalness: 0.08
  });

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xb5693c,
    roughness: 0.36,
    metalness: 0.86
  });

  const gauge1Mat = new THREE.MeshStandardMaterial({
    map: createGaugeTexture('TANK', 275, -25),
    roughness: 0.25,
    metalness: 0.1
  });

  const gauge2Mat = new THREE.MeshStandardMaterial({
    map: createGaugeTexture('OUT', 230, -20),
    roughness: 0.25,
    metalness: 0.1
  });

  // Main horizontal pressure tank (radius 0.20, centered around x=-0.04, y=0.38)
  const tankR = 0.20;
  const tankLen = 0.74;
  const tankY = 0.38;
  const tankX = -0.05;

  const tankBody = makeMesh(new THREE.CylinderGeometry(tankR, tankR, tankLen, 28), tankBlueMat);
  tankBody.rotation.z = Math.PI / 2;
  tankBody.position.set(tankX, tankY, 0);
  group.add(tankBody);

  // Hemispherical tank end caps
  [-1, 1].forEach((sx) => {
    const cap = makeMesh(
      new THREE.SphereGeometry(tankR, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      tankBlueMat
    );
    cap.rotation.z = sx === 1 ? -Math.PI / 2 : Math.PI / 2;
    cap.position.set(tankX + sx * (tankLen / 2), tankY, 0);
    group.add(cap);
  });

  // Tank warning badge on front curved face
  const badge = makeMesh(new THREE.PlaneGeometry(0.28, 0.14), tankLabelMat);
  badge.position.set(tankX, tankY + 0.02, tankR + 0.004);
  group.add(badge);

  // Bottom drain valve
  const drain = makeMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 8), brassMat);
  drain.position.set(tankX, tankY - tankR - 0.02, 0);
  group.add(drain);

  // 2 Rear rubber wheels with steel hubcaps & axle (grounded at Y=0)
  const wheelR = 0.135;
  const wheelW = 0.058;
  const axleX = tankX - 0.29;
  const axle = makeMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.56, 10), ironMat);
  axle.rotation.x = Math.PI / 2;
  axle.position.set(axleX, wheelR, 0);
  group.add(axle);

  // Axle bracket legs from tank bottom to axle
  [-0.14, 0.14].forEach((zOff) => {
    const brk = makeMesh(new THREE.BoxGeometry(0.06, 0.11, 0.03), ironMat);
    brk.position.set(axleX, wheelR + 0.055, zOff);
    group.add(brk);
  });

  [-1, 1].forEach((sz) => {
    const wPos = sz * 0.265;
    const tire = makeMesh(new THREE.CylinderGeometry(wheelR, wheelR, wheelW, 24), rubberMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(axleX, wheelR, wPos);
    group.add(tire);

    const rim = makeMesh(new THREE.CylinderGeometry(wheelR * 0.58, wheelR * 0.58, wheelW + 0.008, 16), aluMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(axleX, wheelR, wPos);
    group.add(rim);

    const hub = makeMesh(new THREE.CylinderGeometry(0.022, 0.022, wheelW + 0.02, 10), ironMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(axleX, wheelR, wPos);
    group.add(hub);
  });

  // 2 Front rubber isolator feet (grounded at Y=0)
  const frontFootX = tankX + 0.26;
  [-0.125, 0.125].forEach((zOff) => {
    const pad = makeMesh(new THREE.CylinderGeometry(0.042, 0.046, 0.045, 14), rubberMat);
    pad.position.set(frontFootX, 0.0225, zOff);
    group.add(pad);

    const strut = makeMesh(new THREE.BoxGeometry(0.048, 0.175, 0.038), ironMat);
    strut.position.set(frontFootX, 0.125, zOff);
    group.add(strut);
  });

  // Top welded mounting saddle plate
  const deckY = tankY + tankR + 0.015;
  const deckPlate = makeMesh(new THREE.BoxGeometry(0.68, 0.022, 0.34), tankBlueMat);
  deckPlate.position.set(tankX, deckY, 0);
  group.add(deckPlate);

  // Electric drive motor (right side of deck)
  const motorR = 0.115;
  const motor = makeMesh(new THREE.CylinderGeometry(motorR, motorR, 0.26, 20), ironMat);
  motor.rotation.z = Math.PI / 2;
  motor.position.set(tankX + 0.17, deckY + motorR + 0.01, -0.02);
  group.add(motor);

  const motorCap = makeMesh(new THREE.BoxGeometry(0.09, 0.055, 0.08), ironMat);
  motorCap.position.set(tankX + 0.17, deckY + motorR * 2 + 0.028, -0.02);
  group.add(motorCap);

  // V-twin finned compressor pump head (left/center of deck)
  const crankCase = makeMesh(new THREE.BoxGeometry(0.22, 0.17, 0.18), aluMat);
  crankCase.position.set(tankX - 0.14, deckY + 0.095, 0.0);
  group.add(crankCase);

  [-0.36, 0.36].forEach((tilt) => {
    const cyl = new THREE.Group();
    const core = makeMesh(new THREE.CylinderGeometry(0.056, 0.056, 0.17, 14), aluMat);
    core.position.y = 0.085;
    cyl.add(core);

    // Cooling fins
    for (let f = 0; f < 5; f++) {
      const fin = makeMesh(new THREE.BoxGeometry(0.145, 0.01, 0.145), ironMat);
      fin.position.y = 0.03 + f * 0.03;
      cyl.add(fin);
    }

    const headCap = makeMesh(new THREE.BoxGeometry(0.135, 0.038, 0.135), aluMat);
    headCap.position.y = 0.185;
    cyl.add(headCap);

    // Air intake filter canister
    const filter = makeMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.038, 12), rubberMat);
    filter.position.set(0, 0.22, 0.02);
    cyl.add(filter);

    cyl.position.set(tankX - 0.14 + Math.sin(tilt) * 0.04, deckY + 0.14, 0);
    cyl.rotation.z = -tilt;
    group.add(cyl);
  });

  // Belt guard cage on rear side linking motor & pump flywheel
  const beltGuard = makeMesh(new THREE.BoxGeometry(0.46, 0.23, 0.06), ironMat);
  beltGuard.position.set(tankX + 0.02, deckY + 0.135, -0.145);
  group.add(beltGuard);

  // Curved copper discharge line from pump head down into tank check valve
  const pipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(tankX - 0.06, deckY + 0.24, 0.05),
    new THREE.Vector3(tankX + 0.02, deckY + 0.22, 0.14),
    new THREE.Vector3(tankX + 0.04, deckY + 0.06, 0.14),
    new THREE.Vector3(tankX + 0.04, tankY + tankR - 0.01, 0.08)
  ]);
  const dischargePipe = makeMesh(new THREE.TubeGeometry(pipeCurve, 16, 0.01, 8, false), copperMat);
  group.add(dischargePipe);

  // Pressure switch box & dual CanvasTexture pressure gauges on right-front
  const manifoldX = tankX + 0.31;
  const switchBox = makeMesh(new THREE.BoxGeometry(0.11, 0.11, 0.095), ironMat);
  switchBox.position.set(manifoldX, deckY + 0.20, 0.11);
  group.add(switchBox);

  const switchPipe = makeMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.20, 10), brassMat);
  switchPipe.position.set(manifoldX, deckY + 0.075, 0.11);
  group.add(switchPipe);

  // Regulator red T-knob
  const regKnob = makeMesh(new THREE.CylinderGeometry(0.028, 0.022, 0.042, 12), redKnobMat);
  regKnob.position.set(manifoldX + 0.01, deckY + 0.275, 0.11);
  group.add(regKnob);

  // 2 round gauges with CanvasTexture dials
  function buildGauge(texMat, x, y, z) {
    const g = new THREE.Group();
    const housing = makeMesh(new THREE.CylinderGeometry(0.046, 0.046, 0.028, 18), brassMat);
    housing.rotation.x = Math.PI / 2;
    g.add(housing);

    const dial = makeMesh(new THREE.CircleGeometry(0.041, 20), texMat);
    dial.position.z = 0.015;
    g.add(dial);

    g.position.set(x, y, z);
    return g;
  }

  group.add(buildGauge(gauge1Mat, manifoldX - 0.068, deckY + 0.21, 0.165));
  group.add(buildGauge(gauge2Mat, manifoldX + 0.062, deckY + 0.21, 0.165));

  // Brass quick-connect air outlet coupler
  const coupler = makeMesh(new THREE.CylinderGeometry(0.015, 0.018, 0.055, 10), brassMat);
  coupler.rotation.z = Math.PI / 2;
  coupler.position.set(manifoldX + 0.08, deckY + 0.14, 0.11);
  group.add(coupler);

  // Tubular push handle on right/front end (keeps total width <= 1.25m, height <= 1.08m)
  const hX0 = tankX + tankLen / 2 + 0.08;
  const hX1 = tankX + tankLen / 2 + 0.23;
  const hY = 0.78;
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(hX0, tankY + 0.05, -0.14),
    new THREE.Vector3(hX1, hY - 0.06, -0.14),
    new THREE.Vector3(hX1 + 0.03, hY, -0.10),
    new THREE.Vector3(hX1 + 0.03, hY, 0.10),
    new THREE.Vector3(hX1, hY - 0.06, 0.14),
    new THREE.Vector3(hX0, tankY + 0.05, 0.14)
  ]);
  const handleBar = makeMesh(new THREE.TubeGeometry(handleCurve, 24, 0.016, 10, false), ironMat);
  group.add(handleBar);

  // Rubber grip sleeve on handle crossbar
  const grip = makeMesh(new THREE.CylinderGeometry(0.021, 0.021, 0.19, 12), rubberMat);
  grip.rotation.x = Math.PI / 2;
  grip.position.set(hX1 + 0.03, hY, 0);
  group.add(grip);

  return group;
}
