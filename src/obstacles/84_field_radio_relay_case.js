export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  group.name = 'field_radio_relay_case';
  group.userData = {
    id: '84',
    slug: 'field_radio_relay_case',
    name: 'Estación de Radio de Campaña',
    category: 'Base y Comunicaciones',
    coverType: 'mid',
    destructible: true,
    dimensions: { width: 1.25, height: 1.42, depth: 0.85 },
    collider: { type: 'box', size: [1.25, 1.42, 0.85], offset: [0, 0.71, 0] }
  };

  function makeShadowMesh(geo, mat) {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function createRadioPanelTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // Matte military faceplate
    ctx.fillStyle = '#2d332d';
    ctx.fillRect(0, 0, 512, 256);

    // Outer engraved border
    ctx.strokeStyle = '#6c7568';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 492, 236);

    // Header bar
    ctx.fillStyle = '#3c453a';
    ctx.fillRect(18, 18, 476, 28);
    ctx.fillStyle = '#d9b23a';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('AN/TRC-84  FIELD RELAY STATION', 28, 38);
    ctx.fillStyle = '#9aa896';
    ctx.font = '13px monospace';
    ctx.fillText('24V DC  SECURE', 368, 38);

    // Analog frequency scale display
    ctx.fillStyle = '#141a15';
    ctx.fillRect(28, 60, 210, 62);
    ctx.strokeStyle = '#8b9984';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 60, 210, 62);

    ctx.strokeStyle = '#5cf084';
    ctx.lineWidth = 1.5;
    for (let x = 44; x <= 220; x += 16) {
      const h = (x - 44) % 32 === 0 ? 18 : 10;
      ctx.beginPath();
      ctx.moveTo(x, 114);
      ctx.lineTo(x, 114 - h);
      ctx.stroke();
    }
    ctx.fillStyle = '#6dff95';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('148.625 MHz', 46, 86);
    ctx.strokeStyle = '#ff4938';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(148, 92);
    ctx.lineTo(148, 118);
    ctx.stroke();

    // VU / Signal Strength analog meter
    ctx.fillStyle = '#d8d2b8';
    ctx.fillRect(262, 60, 128, 62);
    ctx.strokeStyle = '#1c1f1c';
    ctx.lineWidth = 3;
    ctx.strokeRect(262, 60, 128, 62);

    ctx.strokeStyle = '#262626';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(326, 116, 46, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    ctx.strokeStyle = '#b92c25';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(326, 116, 46, Math.PI * 1.62, Math.PI * 1.85);
    ctx.stroke();

    // Needle
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(326, 116);
    ctx.lineTo(352, 76);
    ctx.stroke();

    ctx.fillStyle = '#1e211e';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('SIG dB', 306, 114);

    // LED indicators block
    const ledColors = ['#3be06e', '#e5b82e', '#e03e36', '#3a8ae0'];
    const ledLabels = ['PWR', 'TX', 'ALM', 'ENC'];
    for (let i = 0; i < 4; i++) {
      const lx = 418 + (i % 2) * 44;
      const ly = 74 + Math.floor(i / 2) * 38;
      ctx.fillStyle = ledColors[i];
      ctx.beginPath();
      ctx.arc(lx, ly, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#151815';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#c4ccc0';
      ctx.font = '10px monospace';
      ctx.fillText(ledLabels[i], lx - 10, ly + 18);
    }

    // Speaker grille bottom-left
    ctx.fillStyle = '#191d19';
    ctx.fillRect(28, 146, 112, 82);
    ctx.strokeStyle = '#4e574c';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(28, 146, 112, 82);
    ctx.fillStyle = '#0c0e0c';
    for (let y = 158; y < 222; y += 12) {
      ctx.fillRect(38, y, 92, 5);
    }

    // Control dial calibration marks bottom-middle
    const dialX = [208, 286, 364];
    const dialNames = ['VOL', 'SQL', 'FREQ'];
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = '#8d998a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(dialX[i], 184, 26, Math.PI * 0.75, Math.PI * 2.25);
      ctx.stroke();
      ctx.fillStyle = '#d1d8cc';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(dialNames[i], dialX[i], 224);
    }

    // Jack labels bottom-right
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c7cfc2';
    ctx.font = '11px monospace';
    ctx.fillText('MIC', 420, 174);
    ctx.fillText('ANT', 420, 212);
    ctx.fillStyle = '#171917';
    ctx.beginPath();
    ctx.arc(466, 170, 9, 0, Math.PI * 2);
    ctx.arc(466, 208, 9, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  const caseMat = new THREE.MeshStandardMaterial({
    color: 0x454e39,
    roughness: 0.72,
    metalness: 0.16
  });
  const caseDarkMat = new THREE.MeshStandardMaterial({
    color: 0x2f3529,
    roughness: 0.76,
    metalness: 0.22
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x5c6266,
    roughness: 0.36,
    metalness: 0.84
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1b1d1f,
    roughness: 0.9,
    metalness: 0.05
  });
  const foamMat = new THREE.MeshStandardMaterial({
    color: 0x25282a,
    roughness: 0.95,
    metalness: 0.02
  });
  const panelMat = new THREE.MeshStandardMaterial({
    map: createRadioPanelTexture(),
    roughness: 0.52,
    metalness: 0.32
  });
  const knobMat = new THREE.MeshStandardMaterial({
    color: 0x222624,
    roughness: 0.55,
    metalness: 0.4
  });
  const tipRedMat = new THREE.MeshStandardMaterial({
    color: 0xb83227,
    roughness: 0.45,
    metalness: 0.2
  });

  // Lower trunk base dimensions (seated at Y=0)
  const baseW = 1.06;
  const baseH = 0.58;
  const baseD = 0.68;

  // Rubber skids touching Y=0
  const skidGeo = new THREE.BoxGeometry(0.11, 0.04, baseD - 0.06);
  const skidL = makeShadowMesh(skidGeo, rubberMat);
  skidL.position.set(-baseW / 2 + 0.12, 0.02, 0);
  group.add(skidL);

  const skidR = makeShadowMesh(skidGeo, rubberMat);
  skidR.position.set(baseW / 2 - 0.12, 0.02, 0);
  group.add(skidR);

  // Main trunk box
  const body = makeShadowMesh(new THREE.BoxGeometry(baseW, baseH, baseD), caseMat);
  body.position.set(0, 0.04 + baseH / 2, 0);
  group.add(body);

  // Structural corner bumpers & edge ribs
  const ribGeo = new THREE.BoxGeometry(0.06, baseH + 0.01, baseD + 0.02);
  for (let i = -1; i <= 1; i += 2) {
    const rib = makeShadowMesh(ribGeo, caseDarkMat);
    rib.position.set(i * (baseW / 2 - 0.03), 0.04 + baseH / 2, 0);
    group.add(rib);
  }
  const centerRib = makeShadowMesh(new THREE.BoxGeometry(baseW + 0.02, 0.045, baseD + 0.02), caseDarkMat);
  centerRib.position.set(0, 0.04 + baseH - 0.04, 0);
  group.add(centerRib);

  // Front reinforced steel draw latches
  const latchGeo = new THREE.BoxGeometry(0.06, 0.11, 0.028);
  for (let i = -1; i <= 1; i += 2) {
    const latch = makeShadowMesh(latchGeo, steelMat);
    latch.position.set(i * 0.32, 0.04 + baseH - 0.06, baseD / 2 + 0.014);
    group.add(latch);
  }

  // Heavy reinforced side handles
  for (let side = -1; side <= 1; side += 2) {
    const hPlate = makeShadowMesh(new THREE.BoxGeometry(0.03, 0.12, 0.24), steelMat);
    hPlate.position.set(side * (baseW / 2 + 0.015), 0.36, 0);
    group.add(hPlate);

    const hBar = makeShadowMesh(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 8), rubberMat);
    hBar.rotation.x = Math.PI / 2;
    hBar.position.set(side * (baseW / 2 + 0.055), 0.36, 0);
    group.add(hBar);

    const pinGeo = new THREE.BoxGeometry(0.045, 0.025, 0.025);
    const p1 = makeShadowMesh(pinGeo, steelMat);
    p1.position.set(side * (baseW / 2 + 0.032), 0.36, -0.09);
    const p2 = makeShadowMesh(pinGeo, steelMat);
    p2.position.set(side * (baseW / 2 + 0.032), 0.36, 0.09);
    group.add(p1, p2);
  }

  // Front top deck radio panel (recessed inside open trunk rim)
  const deckY = 0.04 + baseH + 0.005;
  const radioDeck = makeShadowMesh(new THREE.BoxGeometry(baseW - 0.08, 0.04, baseD - 0.08), caseDarkMat);
  radioDeck.position.set(0, deckY, 0);
  group.add(radioDeck);

  const panelPlane = makeShadowMesh(new THREE.PlaneGeometry(0.92, 0.46), panelMat);
  panelPlane.rotation.x = -Math.PI / 2;
  panelPlane.position.set(0, deckY + 0.022, 0.02);
  group.add(panelPlane);

  // 3D physical knobs matching CanvasTexture dial positions
  const knobPositions = [-0.08, 0.06, 0.2];
  for (let i = 0; i < knobPositions.length; i++) {
    const knob = makeShadowMesh(new THREE.CylinderGeometry(0.028, 0.032, 0.036, 12), knobMat);
    knob.position.set(knobPositions[i], deckY + 0.04, 0.12);
    group.add(knob);
  }

  // Handset cradle and receiver resting on left front edge
  const handsetBase = makeShadowMesh(new THREE.BoxGeometry(0.18, 0.05, 0.08), rubberMat);
  handsetBase.position.set(-0.28, deckY + 0.045, 0.22);
  group.add(handsetBase);

  const handsetGrip = makeShadowMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8), rubberMat);
  handsetGrip.rotation.z = Math.PI / 2;
  handsetGrip.position.set(-0.28, deckY + 0.075, 0.22);
  group.add(handsetGrip);

  // Hinged open lid angled upward at rear
  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 0.04 + baseH, -baseD / 2 + 0.01);
  lidGroup.rotation.x = -1.32; // propped open ~75 deg from horizontal

  const lidH = 0.11;
  const lidMesh = makeShadowMesh(new THREE.BoxGeometry(baseW, lidH, baseD), caseMat);
  lidMesh.position.set(0, lidH / 2, baseD / 2);
  lidGroup.add(lidMesh);

  const foamInsert = makeShadowMesh(new THREE.BoxGeometry(baseW - 0.1, 0.04, baseD - 0.1), foamMat);
  foamInsert.position.set(0, 0.01, baseD / 2);
  lidGroup.add(foamInsert);

  group.add(lidGroup);

  // Side support stay rods holding the open lid
  const upAxis = new THREE.Vector3(0, 1, 0);
  for (let side = -1; side <= 1; side += 2) {
    const p1 = new THREE.Vector3(side * (baseW / 2 - 0.03), deckY + 0.02, 0.04);
    const p2 = new THREE.Vector3(side * (baseW / 2 - 0.03), deckY + 0.34, -0.24);
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
    const stay = makeShadowMesh(new THREE.CylinderGeometry(0.009, 0.009, len, 6), steelMat);
    stay.position.copy(mid);
    stay.quaternion.setFromUnitVectors(upAxis, dir.normalize());
    group.add(stay);
  }

  // Tall whip antenna with spring base reaching ~1.42m height
  const antX = 0.44;
  const antZ = -0.18;
  const antMount = makeShadowMesh(new THREE.CylinderGeometry(0.032, 0.038, 0.07, 10), steelMat);
  antMount.position.set(antX, deckY + 0.055, antZ);
  group.add(antMount);

  const antSpring = makeShadowMesh(new THREE.CylinderGeometry(0.02, 0.022, 0.06, 8), rubberMat);
  antSpring.position.set(antX, deckY + 0.115, antZ);
  group.add(antSpring);

  const whipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(antX, deckY + 0.14, antZ),
    new THREE.Vector3(antX + 0.015, 0.98, antZ - 0.01),
    new THREE.Vector3(antX + 0.038, 1.24, antZ - 0.025),
    new THREE.Vector3(antX + 0.055, 1.4, antZ - 0.035)
  ]);
  const whipMesh = makeShadowMesh(new THREE.TubeGeometry(whipCurve, 14, 0.008, 6, false), steelMat);
  group.add(whipMesh);

  const whipTip = makeShadowMesh(new THREE.SphereGeometry(0.018, 8, 8), tipRedMat);
  whipTip.position.set(antX + 0.055, 1.402, antZ - 0.035);
  group.add(whipTip);

  return group;
}
