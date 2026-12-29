function createSeededRandom(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createConcreteTextures(THREE, seed) {
  if (typeof document === 'undefined') return { map: null, bumpMap: null };
  const rand = createSeededRandom(seed);
  const size = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  ctx.fillStyle = '#9a9c97';
  ctx.fillRect(0, 0, size, size);

  // Subtle formwork tonal patches
  for (let i = 0; i < 45; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 40 + rand() * 140;
    const h = 30 + rand() * 110;
    const v = 135 + Math.floor(rand() * 35);
    ctx.fillStyle = `rgba(${v}, ${v + 1}, ${v - 3}, 0.14)`;
    ctx.fillRect(x, y, w, h);
  }

  // Fine aggregate speckle
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.6 + rand() * 1.9;
    const shade = 95 + Math.floor(rand() * 90);
    ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade - 4}, ${0.18 + rand() * 0.25})`;
    ctx.fillRect(x, y, r, r);
  }

  // Air pockets / bug holes
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3.2;
    ctx.fillStyle = `rgba(62, 63, 60, ${0.22 + rand() * 0.3})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vertical weathering streaks near bottom/top
  for (let i = 0; i < 28; i++) {
    const x = rand() * size;
    const grad = ctx.createLinearGradient(0, size * 0.6, 0, size);
    grad.addColorStop(0, 'rgba(65, 62, 54, 0)');
    grad.addColorStop(1, `rgba(65, 62, 54, ${0.12 + rand() * 0.18})`);
    ctx.fillStyle = grad;
    ctx.fillRect(x, size * 0.6, 8 + rand() * 24, size * 0.4);
  }

  // Faint seam lines
  ctx.strokeStyle = 'rgba(70, 72, 68, 0.2)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.5);
  ctx.lineTo(size, size * 0.5);
  ctx.stroke();

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 5000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = 90 + Math.floor(rand() * 80);
    bCtx.fillStyle = `rgb(${v}, ${v}, ${v})`;
    bCtx.fillRect(x, y, 2, 2);
  }
  for (let i = 0; i < 140; i++) {
    const x = rand() * size;
    const y = rand() * size;
    bCtx.fillStyle = '#383838';
    bCtx.beginPath();
    bCtx.arc(x, y, 1 + rand() * 2.5, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.2, 1.0);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.2, 1.0);

  return { map, bumpMap };
}

function createHazardStripeTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 128);

  ctx.fillStyle = '#1d1e20';
  const stripeW = 32;
  for (let x = -128; x < 384; x += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + stripeW, 0);
    ctx.lineTo(x + stripeW + 128, 128);
    ctx.lineTo(x + 128, 128);
    ctx.closePath();
    ctx.fill();
  }

  // Slight scuffing on paint
  const rand = createSeededRandom(1019);
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = `rgba(180, 178, 165, ${0.08 + rand() * 0.12})`;
    ctx.fillRect(rand() * 256, rand() * 128, 2 + rand() * 5, 1 + rand() * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function enableShadows(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createObstacle(THREE, options = {}) {
  const W = 2.4;
  const H = 0.95;
  const D = 0.65;

  const group = new THREE.Group();
  group.name = 'jersey_barrier';
  group.userData = {
    id: '01',
    slug: 'jersey_barrier',
    name: 'Barrera Jersey de Hormigon',
    category: 'Barreras de Concreto',
    coverType: 'low',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  const { map: concreteMap, bumpMap: concreteBump } = createConcreteTextures(THREE, 1001);
  const hazardMap = createHazardStripeTexture(THREE);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: options.color !== undefined ? options.color : 0xb8bab4,
    map: concreteMap,
    bumpMap: concreteBump,
    bumpScale: 0.018,
    roughness: 0.92,
    metalness: 0.04
  });

  const darkRecessMat = new THREE.MeshStandardMaterial({
    color: 0x4b4d49,
    roughness: 0.96,
    metalness: 0.05
  });

  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: hazardMap,
    roughness: 0.42,
    metalness: 0.25
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x5c6268,
    roughness: 0.45,
    metalness: 0.85
  });

  const amberReflectorMat = new THREE.MeshStandardMaterial({
    color: 0xff8c1a,
    emissive: 0x3a1800,
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.2
  });

  // Jersey profile in XY (will rotate to run along X, depth along Z)
  const bevel = 0.015;
  const bevelThickness = 0.025;
  const halfBase = D / 2 - bevel;
  const halfToe = 0.215;
  const halfTop = 0.115 - bevel;
  const toeH = 0.12;
  const kneeH = 0.34;
  const topH = H - bevel;

  const shape = new THREE.Shape();
  shape.moveTo(-halfBase, bevel);
  shape.lineTo(halfBase, bevel);
  shape.lineTo(halfBase, toeH);
  shape.lineTo(halfToe, kneeH);
  shape.lineTo(halfTop, topH);
  shape.lineTo(-halfTop, topH);
  shape.lineTo(-halfToe, kneeH);
  shape.lineTo(-halfBase, toeH);
  shape.closePath();

  const extrudeLen = W - bevelThickness * 2;
  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeLen,
    bevelEnabled: true,
    bevelThickness: bevelThickness,
    bevelSize: bevel,
    bevelSegments: 2
  });
  bodyGeo.translate(0, 0, -extrudeLen / 2);
  bodyGeo.rotateY(Math.PI / 2);
  bodyGeo.computeBoundingBox();
  const bodyBox = bodyGeo.boundingBox;
  bodyGeo.translate(0, -bodyBox.min.y, 0);

  const bodyMesh = enableShadows(new THREE.Mesh(bodyGeo, concreteMat));
  bodyMesh.name = 'jersey_body';
  group.add(bodyMesh);

  // Bottom forklift / lifting notches (front & back pairs)
  const notchGeo = new THREE.BoxGeometry(0.28, 0.105, 0.045);
  const notchOffsetsX = [-0.62, 0.62];
  for (let i = 0; i < notchOffsetsX.length; i++) {
    const nx = notchOffsetsX[i];
    const nFront = enableShadows(new THREE.Mesh(notchGeo, darkRecessMat));
    nFront.position.set(nx, 0.055, D / 2 - 0.018);
    group.add(nFront);

    const nBack = enableShadows(new THREE.Mesh(notchGeo, darkRecessMat));
    nBack.position.set(nx, 0.055, -(D / 2 - 0.018));
    group.add(nBack);
  }

  // End vertical interlocking grooves
  const endGrooveGeo = new THREE.BoxGeometry(0.025, 0.56, 0.075);
  for (const side of [-1, 1]) {
    const groove = enableShadows(new THREE.Mesh(endGrooveGeo, darkRecessMat));
    groove.position.set(side * (W / 2 - 0.008), 0.44, 0);
    group.add(groove);
  }

  // Reflective yellow/black hazard bands near both ends (front & back faces + top)
  const bandPlateGeo = new THREE.BoxGeometry(0.32, 0.18, 0.016);
  const boltGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.016, 6);
  boltGeo.rotateX(Math.PI / 2);
  const endStripGeo = new THREE.BoxGeometry(0.016, 0.18, 0.25);

  const slopeAngle = Math.atan2(halfToe - halfTop, H - kneeH);
  const bandY = 0.72;
  const tSlope = (bandY - kneeH) / (H - kneeH);
  const bandZ = halfToe + (halfTop - halfToe) * tSlope + 0.012;

  for (const side of [-1, 1]) {
    const bx = side * (W / 2 - 0.19);
    for (const face of [-1, 1]) {
      const band = enableShadows(new THREE.Mesh(bandPlateGeo, hazardMat));
      band.position.set(bx, bandY, face * bandZ);
      band.rotation.x = face * (-slopeAngle);
      group.add(band);

      for (const bSide of [-1, 1]) {
        const bolt = enableShadows(new THREE.Mesh(boltGeo, steelMat));
        bolt.position.set(bx + bSide * 0.125, bandY + 0.055, face * (bandZ + 0.009));
        bolt.rotation.x = face * (-slopeAngle);
        group.add(bolt);

        const boltLow = enableShadows(new THREE.Mesh(boltGeo, steelMat));
        boltLow.position.set(bx + bSide * 0.125, bandY - 0.055, face * (bandZ + 0.009));
        boltLow.rotation.x = face * (-slopeAngle);
        group.add(boltLow);
      }
    }

    // End cap reflective band
    const endBand = enableShadows(new THREE.Mesh(endStripGeo, hazardMat));
    endBand.position.set(side * (W / 2 + 0.001), bandY, 0);
    group.add(endBand);
  }

  // Steel lifting eyes on top face inside recessed pockets
  const pocketGeo = new THREE.BoxGeometry(0.14, 0.02, 0.12);
  const plateGeo = new THREE.BoxGeometry(0.11, 0.014, 0.085);
  const ringGeo = new THREE.TorusGeometry(0.036, 0.009, 8, 16, Math.PI);
  const pinBoltGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.016, 6);

  for (const side of [-1, 1]) {
    const lx = side * 0.72;
    const pocket = enableShadows(new THREE.Mesh(pocketGeo, darkRecessMat));
    pocket.position.set(lx, H - 0.008, 0);
    group.add(pocket);

    const plate = enableShadows(new THREE.Mesh(plateGeo, steelMat));
    plate.position.set(lx, H - 0.002, 0);
    group.add(plate);

    const ring = enableShadows(new THREE.Mesh(ringGeo, steelMat));
    ring.position.set(lx, H + 0.003, 0);
    group.add(ring);

    for (const bx of [-0.038, 0.038]) {
      for (const bz of [-0.026, 0.026]) {
        const b = enableShadows(new THREE.Mesh(pinBoltGeo, steelMat));
        b.position.set(lx + bx, H + 0.005, bz);
        group.add(b);
      }
    }
  }

  // Center top amber reflector tabs
  const refHousingGeo = new THREE.BoxGeometry(0.14, 0.028, 0.055);
  const refLensGeo = new THREE.BoxGeometry(0.115, 0.018, 0.014);
  for (const rx of [-0.28, 0.28]) {
    const housing = enableShadows(new THREE.Mesh(refHousingGeo, steelMat));
    housing.position.set(rx, H + 0.01, 0);
    group.add(housing);

    for (const face of [-1, 1]) {
      const lens = enableShadows(new THREE.Mesh(refLensGeo, amberReflectorMat));
      lens.position.set(rx, H + 0.012, face * 0.026);
      group.add(lens);
    }
  }

  return group;
}
