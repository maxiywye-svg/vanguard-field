export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  group.name = 'water_filled_barrier';

  const W = 1.8;
  const H = 0.9;
  const D = 0.55;

  group.userData = {
    id: '27',
    slug: 'water_filled_barrier',
    name: 'Barrera Vial de Polietileno',
    category: 'Vialidad y Tráfico',
    coverType: 'low',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makeShadow(mesh) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function createPlasticTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle blow-molded polyethylene pebble roughness pattern
    for (let i = 0; i < 1800; i++) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      const shade = 110 + ((i * 29) % 36);
      ctx.fillStyle = 'rgb(' + shade + ',' + shade + ',' + shade + ')';
      ctx.fillRect(x, y, 2, 2);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return tex;
  }

  function createReflectiveBandTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#f2f4f6';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#dc3618';
    const w = 44;
    for (let x = -96; x < canvas.width + 96; x += w * 2) {
      ctx.beginPath();
      ctx.moveTo(x, canvas.height);
      ctx.lineTo(x + w, canvas.height);
      ctx.lineTo(x + w + 52, 0);
      ctx.lineTo(x + 52, 0);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  const plasticRoughTex = createPlasticTexture();
  const reflectiveTex = createReflectiveBandTexture();

  const isWhiteVariant = options.variant === 'white';
  const mainColor = isWhiteVariant ? 0xecedee : 0xe44a14;
  const accentColor = isWhiteVariant ? 0xe44a14 : 0xecedee;

  const matMainPlastic = new THREE.MeshStandardMaterial({
    color: mainColor,
    roughness: 0.56,
    metalness: 0.02,
    bumpMap: plasticRoughTex,
    bumpScale: 0.0025
  });

  const matAccentPlastic = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.52,
    metalness: 0.02
  });

  const matDarkPlastic = new THREE.MeshStandardMaterial({
    color: 0x1e2024,
    roughness: 0.68,
    metalness: 0.08
  });

  const matCavity = new THREE.MeshStandardMaterial({
    color: 0x121316,
    roughness: 0.92,
    metalness: 0.05
  });

  const matGalv = new THREE.MeshStandardMaterial({
    color: 0x9aa3ab,
    roughness: 0.35,
    metalness: 0.86
  });

  const matReflective = new THREE.MeshStandardMaterial({
    map: reflectiveTex,
    roughness: 0.28,
    metalness: 0.22
  });

  // Ergonomic New Jersey cross-section shape (X=depth along Z after rotation, Y=height)
  const bodyLength = 1.62;
  const shape = new THREE.Shape();
  shape.moveTo(-0.275, 0.0);
  shape.lineTo(0.275, 0.0);
  shape.lineTo(0.275, 0.11);
  shape.quadraticCurveTo(0.255, 0.20, 0.175, 0.32);
  shape.quadraticCurveTo(0.115, 0.44, 0.092, 0.66);
  shape.lineTo(0.082, 0.83);
  shape.quadraticCurveTo(0.075, 0.86, 0.045, 0.86);
  shape.lineTo(-0.045, 0.86);
  shape.quadraticCurveTo(-0.075, 0.86, -0.082, 0.83);
  shape.lineTo(-0.092, 0.66);
  shape.quadraticCurveTo(-0.115, 0.44, -0.175, 0.32);
  shape.quadraticCurveTo(-0.255, 0.20, -0.275, 0.11);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: bodyLength,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 10
  });

  // Center extrusion along Z, rotate so extrusion axis aligns with X
  extrudeGeo.translate(0, 0, -bodyLength / 2);
  extrudeGeo.rotateY(Math.PI / 2);
  // Lift slightly so bevel bottom sits accurately on Y=0
  extrudeGeo.computeBoundingBox();
  const yOffset = -extrudeGeo.boundingBox.min.y;
  extrudeGeo.translate(0, yOffset, 0);

  const bodyMesh = makeShadow(new THREE.Mesh(extrudeGeo, matMainPlastic));
  group.add(bodyMesh);

  // Subtle center accent band collar (alternating red/orange & white look)
  const centerBandShape = new THREE.Shape();
  centerBandShape.moveTo(-0.272, 0.02);
  centerBandShape.lineTo(0.272, 0.02);
  centerBandShape.lineTo(0.272, 0.115);
  centerBandShape.quadraticCurveTo(0.25, 0.205, 0.172, 0.325);
  centerBandShape.quadraticCurveTo(0.114, 0.445, 0.092, 0.66);
  centerBandShape.lineTo(0.082, 0.83);
  centerBandShape.quadraticCurveTo(0.075, 0.86, 0.045, 0.86);
  centerBandShape.lineTo(-0.045, 0.86);
  centerBandShape.quadraticCurveTo(-0.075, 0.86, -0.082, 0.83);
  centerBandShape.lineTo(-0.092, 0.66);
  centerBandShape.quadraticCurveTo(-0.114, 0.445, -0.172, 0.325);
  centerBandShape.quadraticCurveTo(-0.25, 0.205, -0.272, 0.115);
  centerBandShape.closePath();

  const bandGeo = new THREE.ExtrudeGeometry(centerBandShape, {
    depth: 0.28,
    bevelEnabled: false,
    curveSegments: 8
  });
  bandGeo.translate(0, 0, -0.14);
  bandGeo.rotateY(Math.PI / 2);
  bandGeo.translate(0, yOffset, 0);
  bandGeo.scale(1, 1.002, 1.022);
  const centerBand = makeShadow(new THREE.Mesh(bandGeo, matAccentPlastic));
  group.add(centerBand);

  // Structural vertical stiffening ribs on both faces
  const ribPositionsX = [-0.52, 0.52];
  for (let i = 0; i < ribPositionsX.length; i++) {
    const rx = ribPositionsX[i];
    for (let s = -1; s <= 1; s += 2) {
      const rib = makeShadow(new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.36, 0.022), matMainPlastic));
      rib.position.set(rx, 0.56, s * 0.105);
      rib.rotation.x = s * -0.12;
      group.add(rib);
    }
  }

  // Two forklift tine pass-through recesses at base
  const forkPositionsX = [-0.36, 0.36];
  const forkLipGeo = new THREE.BoxGeometry(0.24, 0.095, 0.032);
  const forkTunnelGeo = new THREE.BoxGeometry(0.20, 0.068, 0.562);

  for (let i = 0; i < forkPositionsX.length; i++) {
    const fx = forkPositionsX[i];
    const tunnel = makeShadow(new THREE.Mesh(forkTunnelGeo, matCavity));
    tunnel.position.set(fx, 0.056, 0);
    group.add(tunnel);

    for (let s = -1; s <= 1; s += 2) {
      const lipTop = makeShadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.018, 0.026), matMainPlastic));
      lipTop.position.set(fx, 0.098, s * 0.278);
      group.add(lipTop);

      const frame = makeShadow(new THREE.Mesh(forkLipGeo, matMainPlastic));
      frame.position.set(fx, 0.056, s * 0.268);
      group.add(frame);
    }
  }

  // Top reflective hazard tape strips on both sides
  const tapeGeo = new THREE.BoxGeometry(0.62, 0.105, 0.008);
  for (let s = -1; s <= 1; s += 2) {
    const tapeL = makeShadow(new THREE.Mesh(tapeGeo, matReflective));
    tapeL.position.set(-0.44, 0.725, s * 0.096);
    tapeL.rotation.x = s * -0.09;
    group.add(tapeL);

    const tapeR = makeShadow(new THREE.Mesh(tapeGeo, matReflective));
    tapeR.position.set(0.44, 0.725, s * 0.096);
    tapeR.rotation.x = s * -0.09;
    group.add(tapeR);
  }

  // Two top water fill caps with threaded collars (top reaches Y = 0.90)
  const capPositionsX = [-0.46, 0.46];
  const collarGeo = new THREE.CylinderGeometry(0.052, 0.058, 0.018, 16);
  const capGeo = new THREE.CylinderGeometry(0.048, 0.05, 0.026, 12);
  const capRidgeGeo = new THREE.BoxGeometry(0.094, 0.012, 0.014);

  for (let i = 0; i < capPositionsX.length; i++) {
    const cx = capPositionsX[i];
    const collar = makeShadow(new THREE.Mesh(collarGeo, matMainPlastic));
    collar.position.set(cx, 0.862, 0);
    group.add(collar);

    const cap = makeShadow(new THREE.Mesh(capGeo, matDarkPlastic));
    cap.position.set(cx, 0.884, 0);
    group.add(cap);

    const ridge = makeShadow(new THREE.Mesh(capRidgeGeo, matDarkPlastic));
    ridge.position.set(cx, 0.894, 0);
    ridge.rotation.y = i === 0 ? 0.35 : -0.45;
    group.add(ridge);
  }

  // Bottom drain plug on -X face
  const drainCollar = makeShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.024, 12), matDarkPlastic));
  drainCollar.rotation.z = Math.PI / 2;
  drainCollar.position.set(-bodyLength / 2 - 0.018, 0.14, 0.11);
  group.add(drainCollar);

  const drainHex = makeShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.018, 6), matGalv));
  drainHex.rotation.z = Math.PI / 2;
  drainHex.position.set(-bodyLength / 2 - 0.032, 0.14, 0.11);
  group.add(drainHex);

  // Side interlocking knuckle couplers + galvanized locking pin (total width <= 1.80m)
  const knuckleGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.11, 14);
  const knuckleHoleGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.114, 10);

  // +X male knuckles
  const maleYs = [0.28, 0.56];
  for (let i = 0; i < maleYs.length; i++) {
    const k = makeShadow(new THREE.Mesh(knuckleGeo, matMainPlastic));
    k.position.set(bodyLength / 2 + 0.042, maleYs[i], 0);
    group.add(k);

    const hole = makeShadow(new THREE.Mesh(knuckleHoleGeo, matCavity));
    hole.position.set(bodyLength / 2 + 0.042, maleYs[i], 0);
    group.add(hole);
  }

  // Galvanized steel locking pin seated inside +X knuckles
  const lockPin = makeShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.48, 10), matGalv));
  lockPin.position.set(bodyLength / 2 + 0.042, 0.44, 0);
  group.add(lockPin);

  const pinHead = makeShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.016, 8), matGalv));
  pinHead.position.set(bodyLength / 2 + 0.042, 0.684, 0);
  group.add(pinHead);

  // -X female knuckle
  const femaleKnuckle = makeShadow(new THREE.Mesh(knuckleGeo, matMainPlastic));
  femaleKnuckle.position.set(-bodyLength / 2 - 0.042, 0.42, 0);
  group.add(femaleKnuckle);

  const femaleHole = makeShadow(new THREE.Mesh(knuckleHoleGeo, matCavity));
  femaleHole.position.set(-bodyLength / 2 - 0.042, 0.42, 0);
  group.add(femaleHole);

  // Recessed molded corner lifting lugs
  for (let s = -1; s <= 1; s += 2) {
    const lug = makeShadow(new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.06, 0.08), matDarkPlastic));
    lug.position.set(s * (bodyLength / 2 + 0.008), 0.72, 0);
    group.add(lug);
  }

  return group;
}
