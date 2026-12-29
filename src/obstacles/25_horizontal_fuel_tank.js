export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  const W = 2.5;
  const H = 1.65;
  const D = 1.25;

  group.name = 'horizontal_fuel_tank';
  group.userData = {
    id: '25',
    slug: 'horizontal_fuel_tank',
    name: 'Tanque Horizontal de Combustible',
    category: 'Barriles y Tanques',
    coverType: 'mid',
    destructible: true,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makePressureGaugeTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#f2efe6';
    ctx.beginPath();
    ctx.arc(128, 128, 122, 0, Math.PI * 2);
    ctx.fill();

    // Outer bezel ring
    ctx.strokeStyle = '#1f2326';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.stroke();

    // Green safe arc & red danger arc
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#2e7d32';
    ctx.beginPath();
    ctx.arc(128, 128, 92, Math.PI * 0.75, Math.PI * 1.65);
    ctx.stroke();

    ctx.strokeStyle = '#c62828';
    ctx.beginPath();
    ctx.arc(128, 128, 92, Math.PI * 1.65, Math.PI * 2.25);
    ctx.stroke();

    // Tick marks
    const tickCount = 24;
    for (let i = 0; i <= tickCount; i++) {
      const a = Math.PI * 0.75 + (i / tickCount) * (Math.PI * 1.5);
      const isMajor = i % 4 === 0;
      const rIn = isMajor ? 74 : 84;
      const rOut = 102;
      ctx.strokeStyle = '#1b1d20';
      ctx.lineWidth = isMajor ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * rIn, 128 + Math.sin(a) * rIn);
      ctx.lineTo(128 + Math.cos(a) * rOut, 128 + Math.sin(a) * rOut);
      ctx.stroke();
    }

    // Labels
    ctx.fillStyle = '#1f2326';
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('BAR', 128, 168);
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('0', 76, 188);
    ctx.fillText('6', 128, 66);
    ctx.fillText('12', 180, 188);

    // Needle pointing near 5 bar
    const needleAngle = Math.PI * 1.42;
    ctx.strokeStyle = '#b71c1c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(128 - Math.cos(needleAngle) * 18, 128 - Math.sin(needleAngle) * 18);
    ctx.lineTo(128 + Math.cos(needleAngle) * 86, 128 + Math.sin(needleAngle) * 86);
    ctx.stroke();

    // Center cap
    ctx.fillStyle = '#1f2326';
    ctx.beginPath();
    ctx.arc(128, 128, 12, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function makeTankPlacardTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#d9a41a';
    ctx.fillRect(0, 0, 512, 192);

    ctx.strokeStyle = '#1c1d20';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 176);

    ctx.fillStyle = '#1a1a1d';
    ctx.textAlign = 'center';
    ctx.font = 'bold 48px sans-serif';
    ctx.fillText('DIESEL', 256, 78);

    ctx.fillStyle = '#8f1b16';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('COMBUSTIBLE INFLAMABLE', 256, 126);

    ctx.fillStyle = '#1a1a1d';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('CAPACIDAD: 2200 L  |  UN 1202', 256, 162);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  const tankMat = new THREE.MeshStandardMaterial({
    color: 0xd0d4d8,
    metalness: 0.58,
    roughness: 0.36
  });

  const weldMat = new THREE.MeshStandardMaterial({
    color: 0x5c6268,
    metalness: 0.8,
    roughness: 0.48
  });

  const cradleMat = new THREE.MeshStandardMaterial({
    color: 0x2f353b,
    metalness: 0.78,
    roughness: 0.46
  });

  const boltMat = new THREE.MeshStandardMaterial({
    color: 0x9aa2aa,
    metalness: 0.9,
    roughness: 0.28
  });

  const pipeMat = new THREE.MeshStandardMaterial({
    color: 0x4b5157,
    metalness: 0.84,
    roughness: 0.38
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc29839,
    metalness: 0.9,
    roughness: 0.26
  });

  const valveWheelMat = new THREE.MeshStandardMaterial({
    color: 0xa6211c,
    metalness: 0.32,
    roughness: 0.5
  });

  const placardMat = new THREE.MeshStandardMaterial({
    map: makeTankPlacardTexture(),
    metalness: 0.14,
    roughness: 0.56
  });

  const gaugeFaceMat = new THREE.MeshStandardMaterial({
    map: makePressureGaugeTexture(),
    metalness: 0.05,
    roughness: 0.25
  });

  const tankRadius = 0.54;
  const tankCenterY = 0.90;
  const straightHalf = 0.86;
  const capDepth = 0.30;

  // Horizontal cylindrical tank with domed end-caps via LatheGeometry
  const lathePts = [];
  const capSteps = 12;

  // Left domed cap (y from -straightHalf-capDepth to -straightHalf)
  for (let i = 0; i <= capSteps; i++) {
    const t = i / capSteps;
    const angle = (t * Math.PI) / 2;
    const r = Math.sin(angle) * tankRadius;
    const y = -straightHalf - Math.cos(angle) * capDepth;
    lathePts.push(new THREE.Vector2(r, y));
  }

  // Right domed cap (y from +straightHalf to +straightHalf+capDepth)
  for (let i = 0; i <= capSteps; i++) {
    const t = i / capSteps;
    const angle = (t * Math.PI) / 2;
    const r = Math.cos(angle) * tankRadius;
    const y = straightHalf + Math.sin(angle) * capDepth;
    lathePts.push(new THREE.Vector2(r, y));
  }

  const tankGeo = new THREE.LatheGeometry(lathePts, 44);
  tankGeo.rotateZ(-Math.PI / 2); // Align axis along X

  const tankMesh = new THREE.Mesh(tankGeo, tankMat);
  tankMesh.position.y = tankCenterY;
  group.add(tankMesh);

  // Circumferential weld seams & reinforcing rings
  for (const wx of [-straightHalf, -0.30, 0.30, straightHalf]) {
    const seam = new THREE.Mesh(new THREE.TorusGeometry(tankRadius + 0.004, 0.012, 8, 44), weldMat);
    seam.rotation.y = Math.PI / 2;
    seam.position.set(wx, tankCenterY, 0);
    group.add(seam);
  }

  // Side hazard placards (both sides)
  for (const side of [-1, 1]) {
    const placard = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.25, 0.012), placardMat);
    placard.position.set(-0.08, tankCenterY + 0.02, side * (tankRadius + 0.006));
    if (side === -1) placard.rotation.y = Math.PI;
    group.add(placard);
  }

  // Two bolted steel saddle cradles resting strictly at Y=0
  function createSaddleCradle(posX) {
    const cradleGroup = new THREE.Group();
    cradleGroup.position.x = posX;

    // Wide flanged baseplate
    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.036, 1.18), cradleMat);
    basePlate.position.y = 0.018;
    cradleGroup.add(basePlate);

    // 4 anchor bolts on baseplate
    for (const bx of [-0.11, 0.11]) {
      for (const bz of [-0.50, 0.50]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.028, 6), boltMat);
        bolt.position.set(bx, 0.048, bz);
        cradleGroup.add(bolt);
      }
    }

    // Concave saddle web shape matching tankRadius centered at y = tankCenterY
    const saddleHalfW = 0.48;
    const contactAngle = Math.asin(saddleHalfW / tankRadius);
    const shape = new THREE.Shape();
    shape.moveTo(-saddleHalfW, 0.036);
    shape.lineTo(saddleHalfW, 0.036);
    shape.lineTo(saddleHalfW, tankCenterY - Math.cos(contactAngle) * tankRadius);

    const arcSteps = 20;
    for (let i = 0; i <= arcSteps; i++) {
      const t = i / arcSteps;
      const a = contactAngle - t * (contactAngle * 2);
      const sx = Math.sin(a) * tankRadius;
      const sy = tankCenterY - Math.cos(a) * tankRadius;
      shape.lineTo(sx, sy);
    }
    shape.closePath();

    const webThickness = 0.04;
    const webGeo = new THREE.ExtrudeGeometry(shape, { depth: webThickness, bevelEnabled: false });
    webGeo.rotateY(Math.PI / 2);

    // Two parallel vertical saddle webs
    for (const wx of [-0.11, 0.11]) {
      const web = new THREE.Mesh(webGeo, cradleMat);
      web.position.x = wx - webThickness / 2;
      cradleGroup.add(web);
    }

    // Center tie plates between the two webs
    for (const tz of [-0.36, 0, 0.36]) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.24, 0.028), cradleMat);
      tie.position.set(0, 0.18, tz);
      cradleGroup.add(tie);
    }

    return cradleGroup;
  }

  group.add(createSaddleCradle(-0.62));
  group.add(createSaddleCradle(0.62));

  // Top manway hatch assembly
  const hatchGroup = new THREE.Group();
  hatchGroup.position.set(-0.22, tankCenterY + tankRadius - 0.04, 0);

  const hatchNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.21, 0.12, 24), weldMat);
  hatchNeck.position.y = 0.06;
  hatchGroup.add(hatchNeck);

  const hatchFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.024, 24), cradleMat);
  hatchFlange.position.y = 0.12;
  hatchGroup.add(hatchFlange);

  const hatchLid = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.235, 0.024, 24), tankMat);
  hatchLid.position.y = 0.144;
  hatchGroup.add(hatchLid);

  // 12 perimeter bolts around hatch lid
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.022, 6), boltMat);
    hb.position.set(Math.cos(a) * 0.215, 0.158, Math.sin(a) * 0.215);
    hatchGroup.add(hb);
  }

  // Top grab handle
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.008, 8, 16, Math.PI), cradleMat);
  handle.position.y = 0.156;
  hatchGroup.add(handle);

  group.add(hatchGroup);

  // Vent / breather pipe reaching exactly Y = 1.65m
  const ventGroup = new THREE.Group();
  ventGroup.position.set(0.32, tankCenterY + tankRadius - 0.03, 0);

  const ventPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 12), pipeMat);
  ventPipe.position.y = 0.11;
  ventGroup.add(ventPipe);

  const ventCap = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.026, 16), weldMat);
  ventCap.position.y = 0.227;
  ventGroup.add(ventCap);

  group.add(ventGroup);

  // Two lifting lugs welded along top ridge
  for (const lx of [-0.72, 0.72]) {
    const lug = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.024), weldMat);
    lug.position.set(lx, tankCenterY + tankRadius + 0.02, 0);
    group.add(lug);

    const lugHole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.028, 12), cradleMat);
    lugHole.rotation.x = Math.PI / 2;
    lugHole.position.set(lx, tankCenterY + tankRadius + 0.036, 0);
    group.add(lugHole);
  }

  // Pressure gauge with CanvasTexture dial facing front (+Z)
  const gaugeGroup = new THREE.Group();
  gaugeGroup.position.set(0.58, tankCenterY + 0.34, 0.38);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 10), brassMat);
  stem.rotation.x = Math.PI / 4;
  stem.position.set(0, -0.04, -0.04);
  gaugeGroup.add(stem);

  const gaugeBody = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.042, 24), brassMat);
  gaugeBody.rotation.x = Math.PI / 2;
  gaugeGroup.add(gaugeBody);

  const gaugeFace = new THREE.Mesh(new THREE.CircleGeometry(0.072, 24), gaugeFaceMat);
  gaugeFace.position.z = 0.022;
  gaugeGroup.add(gaugeFace);

  group.add(gaugeGroup);

  // Discharge pipe with brass gate valve & red handwheel on right end-cap
  const pipeGroup = new THREE.Group();
  pipeGroup.position.set(straightHalf + capDepth - 0.05, tankCenterY - 0.22, 0);

  const outFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.026, 16), weldMat);
  outFlange.rotation.z = Math.PI / 2;
  pipeGroup.add(outFlange);

  const outPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.14, 14), pipeMat);
  outPipe.rotation.z = Math.PI / 2;
  outPipe.position.x = 0.07;
  pipeGroup.add(outPipe);

  // Valve body
  const valveBody = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.09, 0.09), brassMat);
  valveBody.position.x = 0.14;
  pipeGroup.add(valveBody);

  const bonnet = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.09, 12), brassMat);
  bonnet.position.set(0.14, 0.08, 0);
  pipeGroup.add(bonnet);

  const vStem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.06, 10), boltMat);
  vStem.position.set(0.14, 0.14, 0);
  pipeGroup.add(vStem);

  // Red cast-iron gate valve handwheel
  const vWheel = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.01, 8, 20), valveWheelMat);
  vWheel.rotation.x = Math.PI / 2;
  vWheel.position.set(0.14, 0.165, 0);
  pipeGroup.add(vWheel);

  for (let s = 0; s < 4; s++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.008, 0.012), valveWheelMat);
    spoke.position.set(0.14, 0.165, 0);
    spoke.rotation.y = (s * Math.PI) / 4;
    pipeGroup.add(spoke);
  }

  // Downward spout after valve
  const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), pipeMat);
  elbow.position.set(0.205, 0, 0);
  pipeGroup.add(elbow);

  const dropPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.18, 12), pipeMat);
  dropPipe.position.set(0.205, -0.09, 0);
  pipeGroup.add(dropPipe);

  const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.025, 12), brassMat);
  endCap.position.set(0.205, -0.185, 0);
  pipeGroup.add(endCap);

  group.add(pipeGroup);

  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return group;
}
