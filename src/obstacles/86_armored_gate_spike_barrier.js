export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  group.name = 'armored_gate_spike_barrier';
  group.userData = {
    id: '86',
    slug: 'armored_gate_spike_barrier',
    name: 'Barrera Retráctil con Púas',
    category: 'Base y Comunicaciones',
    coverType: 'low',
    destructible: false,
    dimensions: { width: 2.2, height: 0.95, depth: 0.75 },
    collider: { type: 'box', size: [2.2, 0.95, 0.75], offset: [0, 0.475, 0] }
  };

  function makeShadowMesh(geo, mat) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function createHazardStripeTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#d4a31c';
    ctx.fillRect(0, 0, 512, 128);

    ctx.fillStyle = '#1b1d1e';
    const stripeW = 36;
    for (let x = -128; x < 640; x += stripeW * 2) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + stripeW, 0);
      ctx.lineTo(x + stripeW - 128, 128);
      ctx.lineTo(x - 128, 128);
      ctx.closePath();
      ctx.fill();
    }

    // Light metallic edge wear
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, 0, 512, 8);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, 120, 512, 8);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  const hazardMat = new THREE.MeshStandardMaterial({
    map: createHazardStripeTexture(),
    roughness: 0.56,
    metalness: 0.42
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x26292c,
    roughness: 0.52,
    metalness: 0.78
  });
  const spikeSteelMat = new THREE.MeshStandardMaterial({
    color: 0x9aa3ab,
    roughness: 0.24,
    metalness: 0.94
  });
  const boxBodyMat = new THREE.MeshStandardMaterial({
    color: 0xd09e18,
    roughness: 0.54,
    metalness: 0.35
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xd92b21,
    emissive: 0x7a120c,
    emissiveIntensity: 0.7,
    roughness: 0.2,
    metalness: 0.1
  });

  // Main low wedge housing (left side of 2.2m span, right end has actuator box)
  const beamW = 1.72;
  const beamX = -0.22;
  const baseH = 0.16;
  const baseD = 0.68;

  // Center steel trough resting on Y=0
  const trough = makeShadowMesh(new THREE.BoxGeometry(beamW, baseH, 0.32), darkSteelMat);
  trough.position.set(beamX, baseH / 2, 0);
  group.add(trough);

  // Sloped front and back hazard-striped steel ramps
  const rampShape = new THREE.Shape();
  rampShape.moveTo(0, 0);
  rampShape.lineTo(0.22, 0);
  rampShape.lineTo(0.22, baseH);
  rampShape.lineTo(0, 0.03);
  rampShape.closePath();

  const rampGeo = new THREE.ExtrudeGeometry(rampShape, {
    depth: beamW,
    bevelEnabled: false
  });
  rampGeo.center();

  const frontRamp = makeShadowMesh(rampGeo, hazardMat);
  frontRamp.rotation.y = Math.PI / 2;
  frontRamp.position.set(beamX, baseH / 2, 0.27);
  group.add(frontRamp);

  const backRamp = makeShadowMesh(rampGeo.clone(), hazardMat);
  backRamp.rotation.y = -Math.PI / 2;
  backRamp.position.set(beamX, baseH / 2, -0.27);
  group.add(backRamp);

  // Anchor bolt heads along front & rear plates
  const boltGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.022, 6);
  for (let i = 0; i < 6; i++) {
    const bx = beamX - beamW / 2 + 0.14 + i * ((beamW - 0.28) / 5);
    const bf = makeShadowMesh(boltGeo, darkSteelMat);
    bf.position.set(bx, 0.045, 0.34);
    const bb = makeShadowMesh(boltGeo, darkSteelMat);
    bb.position.set(bx, 0.045, -0.34);
    group.add(bf, bb);
  }

  // Steel axle rod supporting retractable spikes
  const axle = makeShadowMesh(new THREE.CylinderGeometry(0.028, 0.028, beamW + 0.08, 10), darkSteelMat);
  axle.rotation.z = Math.PI / 2;
  axle.position.set(beamX + 0.04, baseH + 0.01, 0);
  group.add(axle);

  // Row of sharp triangular steel spike teeth
  const toothShape = new THREE.Shape();
  toothShape.moveTo(-0.08, 0);
  toothShape.lineTo(0.08, 0);
  toothShape.lineTo(0.015, 0.3);
  toothShape.lineTo(-0.015, 0.3);
  toothShape.closePath();

  const toothGeo = new THREE.ExtrudeGeometry(toothShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1
  });
  toothGeo.translate(0, 0, -0.016);

  const spikeCount = 9;
  for (let i = 0; i < spikeCount; i++) {
    const sx = beamX - beamW / 2 + 0.12 + i * ((beamW - 0.24) / (spikeCount - 1));
    const tooth = makeShadowMesh(toothGeo, spikeSteelMat);
    tooth.rotation.y = Math.PI / 2;
    tooth.position.set(sx, baseH - 0.01, 0);
    tooth.rotation.x = 0.06; // subtle aggressive forward lean
    group.add(tooth);
  }

  // Side actuator control housing box (right end, reaching ~0.95m height with beacon)
  const boxX = 0.86;
  const boxW = 0.44;
  const boxH = 0.78;
  const boxD = 0.56;

  const basePlinth = makeShadowMesh(new THREE.BoxGeometry(boxW + 0.04, 0.06, boxD + 0.04), darkSteelMat);
  basePlinth.position.set(boxX, 0.03, 0);
  group.add(basePlinth);

  const actuatorBody = makeShadowMesh(new THREE.BoxGeometry(boxW, boxH, boxD), boxBodyMat);
  actuatorBody.position.set(boxX, 0.06 + boxH / 2, 0);
  group.add(actuatorBody);

  // Hazard stripe band wrapped across top front of control box
  const band = makeShadowMesh(new THREE.BoxGeometry(boxW + 0.014, 0.13, boxD + 0.014), hazardMat);
  band.position.set(boxX, 0.68, 0);
  group.add(band);

  // Front armored service hatch
  const hatch = makeShadowMesh(new THREE.BoxGeometry(0.28, 0.36, 0.024), darkSteelMat);
  hatch.position.set(boxX, 0.35, boxD / 2 + 0.012);
  group.add(hatch);

  const eStop = makeShadowMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 12), beaconMat);
  eStop.rotation.x = Math.PI / 2;
  eStop.position.set(boxX, 0.44, boxD / 2 + 0.032);
  group.add(eStop);

  // Top warning beacon dome (peak ~0.95m)
  const beaconBase = makeShadowMesh(new THREE.CylinderGeometry(0.068, 0.075, 0.035, 12), darkSteelMat);
  beaconBase.position.set(boxX, 0.858, 0);
  group.add(beaconBase);

  const beaconDome = makeShadowMesh(new THREE.CylinderGeometry(0.052, 0.058, 0.075, 12), beaconMat);
  beaconDome.position.set(boxX, 0.912, 0);
  group.add(beaconDome);

  // End bumper gusset on left end of wedge
  const leftCap = makeShadowMesh(new THREE.BoxGeometry(0.05, 0.24, baseD * 0.78), darkSteelMat);
  leftCap.position.set(beamX - beamW / 2 - 0.02, 0.12, 0);
  group.add(leftCap);

  return group;
}
