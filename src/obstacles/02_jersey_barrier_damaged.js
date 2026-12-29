function createSeededRandom(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createDamagedConcreteTexture(THREE, seed) {
  if (typeof document === 'undefined') return { map: null, bumpMap: null };
  const rand = createSeededRandom(seed);
  const size = 512;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#8e9089';
  ctx.fillRect(0, 0, size, size);

  // Grime patches
  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = 105 + Math.floor(rand() * 48);
    ctx.fillStyle = `rgba(${v}, ${v - 2}, ${v - 8}, 0.2)`;
    ctx.fillRect(x, y, 30 + rand() * 120, 20 + rand() * 90);
  }

  // Coarse grain
  for (let i = 0; i < 4800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 0.7 + rand() * 2.2;
    const shade = 75 + Math.floor(rand() * 95);
    ctx.fillStyle = `rgba(${shade}, ${shade - 1}, ${shade - 5}, ${0.22 + rand() * 0.25})`;
    ctx.fillRect(x, y, r, r);
  }

  // Jagged branching cracks
  function drawCrack(startX, startY, angle, length, width) {
    let x = startX;
    let y = startY;
    let a = angle;
    ctx.strokeStyle = 'rgba(28, 28, 26, 0.85)';
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const steps = Math.max(4, Math.floor(length / 16));
    for (let i = 0; i < steps; i++) {
      a += (rand() - 0.5) * 0.7;
      x += Math.cos(a) * (12 + rand() * 10);
      y += Math.sin(a) * (12 + rand() * 10);
      ctx.lineTo(x, y);
      if (width > 1.2 && rand() < 0.28) {
        drawCrack(x, y, a + (rand() < 0.5 ? 0.65 : -0.65), length * 0.45, width * 0.55);
      }
    }
    ctx.stroke();
  }

  drawCrack(360, 20, 1.85, 220, 2.8);
  drawCrack(150, 90, 1.25, 160, 2.0);
  drawCrack(290, 310, -1.9, 140, 1.8);

  // Rust drip stains near right broken corner
  for (let i = 0; i < 12; i++) {
    const rx = 340 + rand() * 150;
    const ry = rand() * 160;
    const grad = ctx.createLinearGradient(0, ry, 0, ry + 130);
    grad.addColorStop(0, 'rgba(122, 62, 30, 0.42)');
    grad.addColorStop(1, 'rgba(122, 62, 30, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(rx, ry, 6 + rand() * 12, 130);
  }

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 5000; i++) {
    const v = 70 + Math.floor(rand() * 110);
    bCtx.fillStyle = `rgb(${v}, ${v}, ${v})`;
    bCtx.fillRect(rand() * size, rand() * size, 2, 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

function createWornHazardTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ca9a12';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#202123';
  for (let x = -128; x < 384; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x + 160, 128);
    ctx.lineTo(x + 128, 128);
    ctx.closePath();
    ctx.fill();
  }
  const rand = createSeededRandom(2042);
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = `rgba(130, 128, 120, ${0.15 + rand() * 0.28})`;
    ctx.fillRect(rand() * 256, rand() * 128, 2 + rand() * 9, 1 + rand() * 4);
  }
  return new THREE.CanvasTexture(canvas);
}

function enableShadows(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function groundObjectY(obj) {
  obj.updateMatrixWorld(true);
  const geo = obj.geometry;
  geo.computeBoundingBox();
  const minY = geo.boundingBox.min.y * obj.scale.y;
  obj.position.y -= minY;
}

export function createObstacle(THREE, options = {}) {
  const W = 2.4;
  const H = 0.95;
  const D = 0.65;

  const group = new THREE.Group();
  group.name = 'jersey_barrier_damaged';
  group.userData = {
    id: '02',
    slug: 'jersey_barrier_damaged',
    name: 'Barrera Jersey Agrietada',
    category: 'Barreras de Concreto',
    coverType: 'low',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  const rand = createSeededRandom(2026);
  const { map: concreteMap, bumpMap: concreteBump } = createDamagedConcreteTexture(THREE, 2002);
  const hazardMap = createWornHazardTexture(THREE);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: options.color !== undefined ? options.color : 0xadaf9e,
    map: concreteMap,
    bumpMap: concreteBump,
    bumpScale: 0.028,
    roughness: 0.95,
    metalness: 0.03
  });

  const exposedCoreMat = new THREE.MeshStandardMaterial({
    color: 0x67655e,
    bumpMap: concreteBump,
    bumpScale: 0.045,
    roughness: 0.98,
    metalness: 0.02
  });

  const rustRebarMat = new THREE.MeshStandardMaterial({
    color: 0x7b3d20,
    roughness: 0.78,
    metalness: 0.58
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x52575b,
    roughness: 0.55,
    metalness: 0.78
  });

  const darkCrackMat = new THREE.MeshStandardMaterial({
    color: 0x262624,
    roughness: 1.0,
    metalness: 0.0
  });

  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: hazardMap,
    roughness: 0.58,
    metalness: 0.18
  });

  // Main intact lower-left to mid section using beveled Jersey profile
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

  const intactLen = 1.68;
  const intactGeo = new THREE.ExtrudeGeometry(shape, {
    depth: intactLen,
    bevelEnabled: true,
    bevelThickness: bevelThickness,
    bevelSize: bevel,
    bevelSegments: 2
  });
  intactGeo.rotateY(Math.PI / 2);
  intactGeo.computeBoundingBox();
  intactGeo.translate(
    -W / 2 - intactGeo.boundingBox.min.x,
    -intactGeo.boundingBox.min.y,
    0
  );
  group.add(enableShadows(new THREE.Mesh(intactGeo, concreteMat)));

  // Damaged right base stub (broken upper corner)
  const stubShape = new THREE.Shape();
  stubShape.moveTo(-halfBase, bevel);
  stubShape.lineTo(halfBase, bevel);
  stubShape.lineTo(halfBase, toeH);
  stubShape.lineTo(halfToe, kneeH);
  stubShape.lineTo(0.15, 0.56);
  stubShape.lineTo(-0.08, 0.48);
  stubShape.lineTo(-0.18, 0.62);
  stubShape.lineTo(-halfToe, kneeH);
  stubShape.lineTo(-halfBase, toeH);
  stubShape.closePath();

  const stubLen = 0.64;
  const stubGeo = new THREE.ExtrudeGeometry(stubShape, {
    depth: stubLen,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.01,
    bevelSegments: 1
  });
  stubGeo.rotateY(Math.PI / 2);
  stubGeo.computeBoundingBox();
  stubGeo.translate(
    -W / 2 + intactLen + 0.01 - stubGeo.boundingBox.min.x,
    -stubGeo.boundingBox.min.y,
    0
  );
  group.add(enableShadows(new THREE.Mesh(stubGeo, concreteMat)));

  // Fractured exposed inner core along broken slope
  const coreGeo = new THREE.DodecahedronGeometry(0.14, 0);
  const corePositions = [
    [0.54, 0.68, 0.02, 1.3, 1.0, 0.9],
    [0.64, 0.58, -0.04, 1.5, 0.8, 1.0],
    [0.78, 0.50, 0.03, 1.4, 0.7, 0.95],
    [0.95, 0.44, -0.02, 1.2, 0.65, 1.1]
  ];
  for (let i = 0; i < corePositions.length; i++) {
    const [cx, cy, cz, sx, sy, sz] = corePositions[i];
    const chunk = enableShadows(new THREE.Mesh(coreGeo, exposedCoreMat));
    chunk.position.set(cx, cy, cz);
    chunk.scale.set(sx, sy, sz);
    chunk.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    group.add(chunk);
  }

  // Exposed rusted rebar rods sticking out of fractured zone
  const rebarCurves = [
    [
      new THREE.Vector3(0.45, 0.82, 0.05),
      new THREE.Vector3(0.72, 0.80, 0.08),
      new THREE.Vector3(0.95, 0.71, 0.12)
    ],
    [
      new THREE.Vector3(0.48, 0.74, -0.06),
      new THREE.Vector3(0.78, 0.72, -0.04),
      new THREE.Vector3(1.06, 0.62, -0.09)
    ],
    [
      new THREE.Vector3(0.55, 0.62, 0.06),
      new THREE.Vector3(0.86, 0.58, 0.10),
      new THREE.Vector3(1.12, 0.49, 0.07)
    ],
    [
      new THREE.Vector3(0.62, 0.52, -0.05),
      new THREE.Vector3(0.92, 0.47, -0.08),
      new THREE.Vector3(1.15, 0.36, -0.14)
    ]
  ];

  for (let i = 0; i < rebarCurves.length; i++) {
    const curve = new THREE.CatmullRomCurve3(rebarCurves[i]);
    const barGeo = new THREE.TubeGeometry(curve, 12, 0.011, 6, false);
    group.add(enableShadows(new THREE.Mesh(barGeo, rustRebarMat)));
  }

  // Vertical bent stirrup bar
  const stirrupCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.72, 0.35, 0.09),
    new THREE.Vector3(0.74, 0.74, 0.09),
    new THREE.Vector3(0.78, 0.76, -0.07),
    new THREE.Vector3(0.74, 0.35, -0.08)
  ]);
  group.add(
    enableShadows(new THREE.Mesh(new THREE.TubeGeometry(stirrupCurve, 14, 0.008, 6, false), rustRebarMat))
  );

  // Structural crack wedges on intact side
  const crackGeo = new THREE.BoxGeometry(0.016, 0.38, 0.012);
  for (const face of [-1, 1]) {
    const c1 = enableShadows(new THREE.Mesh(crackGeo, darkCrackMat));
    c1.position.set(0.24, 0.68, face * 0.165);
    c1.rotation.z = 0.28;
    c1.rotation.x = face * -0.15;
    group.add(c1);

    const c2 = enableShadows(new THREE.Mesh(crackGeo, darkCrackMat));
    c2.scale.set(0.8, 0.65, 1);
    c2.position.set(-0.35, 0.56, face * 0.18);
    c2.rotation.z = -0.35;
    c2.rotation.x = face * -0.15;
    group.add(c2);
  }

  // Bottom forklift notches
  const notchGeo = new THREE.BoxGeometry(0.28, 0.105, 0.045);
  for (const nx of [-0.62, 0.62]) {
    for (const face of [-1, 1]) {
      const notch = enableShadows(new THREE.Mesh(notchGeo, darkCrackMat));
      notch.position.set(nx, 0.055, face * (D / 2 - 0.018));
      group.add(notch);
    }
  }

  // Hazard stripe band on intact left end
  const bandGeo = new THREE.BoxGeometry(0.32, 0.18, 0.016);
  const slopeAngle = Math.atan2(halfToe - halfTop, H - kneeH);
  for (const face of [-1, 1]) {
    const band = enableShadows(new THREE.Mesh(bandGeo, hazardMat));
    band.position.set(-W / 2 + 0.19, 0.72, face * 0.16);
    band.rotation.x = face * (-slopeAngle);
    group.add(band);
  }

  // Intact lifting ring on left side
  const ringGeo = new THREE.TorusGeometry(0.036, 0.009, 8, 16, Math.PI);
  const plateGeo = new THREE.BoxGeometry(0.11, 0.014, 0.085);
  const leftPlate = enableShadows(new THREE.Mesh(plateGeo, steelMat));
  leftPlate.position.set(-0.72, H - 0.002, 0);
  group.add(leftPlate);
  const leftRing = enableShadows(new THREE.Mesh(ringGeo, steelMat));
  leftRing.position.set(-0.72, H + 0.003, 0);
  group.add(leftRing);

  // Loose concrete rubble chunks grounded cleanly on Y = 0
  const rubbleSpecs = [
    [0.98, 0.28, 0.085, 1.3, 0.55, 1.0],
    [1.14, 0.14, 0.068, 1.1, 0.62, 0.9],
    [0.86, -0.27, 0.075, 1.25, 0.5, 1.05],
    [1.12, -0.20, 0.055, 1.0, 0.6, 0.85],
    [0.72, 0.29, 0.048, 1.1, 0.55, 0.95],
    [1.04, 0.02, 0.042, 1.2, 0.52, 0.85],
    [0.64, -0.29, 0.038, 1.0, 0.58, 1.0]
  ];

  for (let i = 0; i < rubbleSpecs.length; i++) {
    const [rx, rz, radius, sx, sy, sz] = rubbleSpecs[i];
    const rGeo = new THREE.DodecahedronGeometry(radius, 0);
    const mat = i % 2 === 0 ? concreteMat : exposedCoreMat;
    const rubble = enableShadows(new THREE.Mesh(rGeo, mat));
    rubble.scale.set(sx, sy, sz);
    rubble.rotation.set(rand() * 1.2, rand() * Math.PI * 2, rand() * 0.8);
    rubble.position.set(rx, 0, rz);
    groundObjectY(rubble);
    group.add(rubble);
  }

  return group;
}
