// 67_concrete_street_bench.js - Banco Urbano de Concreto (Three.js r128)

function createCanvasTexture(THREE, width, height, drawFn) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawFn(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createConcreteTexture(THREE) {
  return createCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#929496';
    ctx.fillRect(0, 0, w, h);

    // Deterministic pseudo-random speckle for concrete aggregate
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 2200; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const r = 1 + rand() * 2.5;
      const shade = Math.floor(115 + rand() * 60);
      ctx.fillStyle = `rgba(${shade},${shade},${shade},0.35)`;
      ctx.fillRect(x, y, r, r);
    }

    // Subtle formwork seam lines
    ctx.strokeStyle = 'rgba(70,72,74,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();
  });
}

function createWoodSlatTexture(THREE) {
  return createCanvasTexture(THREE, 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#8b5d36';
    ctx.fillRect(0, 0, w, h);

    let seed = 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let y = 0; y < h; y += 3) {
      const delta = Math.floor((rand() - 0.5) * 32);
      const r = Math.min(255, Math.max(0, 132 + delta));
      const g = Math.min(255, Math.max(0, 88 + Math.floor(delta * 0.7)));
      const b = Math.min(255, Math.max(0, 50 + Math.floor(delta * 0.5)));
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(0, y, w, 3);
    }

    // Subtle wood knots
    ctx.strokeStyle = 'rgba(65,36,16,0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const kx = 60 + i * 115;
      const ky = 28 + (i % 2) * 58;
      ctx.beginPath();
      ctx.ellipse(kx, ky, 14, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
}

function applyShadows(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  const W = 2.10;
  const H = 0.82;
  const D = 0.68;

  group.name = 'concrete_street_bench';
  group.userData = {
    id: '67',
    slug: 'concrete_street_bench',
    name: 'Banco Urbano de Concreto',
    category: 'Mobiliario Urbano',
    coverType: 'low',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  const concreteTex = createConcreteTexture(THREE);
  const woodTex = createWoodSlatTexture(THREE);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: concreteTex ? 0xffffff : 0x909294,
    map: concreteTex || null,
    metalness: 0.04,
    roughness: 0.88
  });
  const concreteDarkMat = new THREE.MeshStandardMaterial({
    color: 0x6e7073,
    metalness: 0.06,
    roughness: 0.92
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: woodTex ? 0xffffff : 0x8d5e37,
    map: woodTex || null,
    metalness: 0.05,
    roughness: 0.66
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x2c3035,
    metalness: 0.82,
    roughness: 0.36
  });
  const boltMat = new THREE.MeshStandardMaterial({
    color: 0xaab0b6,
    metalness: 0.9,
    roughness: 0.25
  });

  // Brutalist beveled concrete leg profile (extruded along X)
  const legShape = new THREE.Shape();
  legShape.moveTo(-0.30, 0.0);
  legShape.lineTo(0.30, 0.0);
  legShape.lineTo(0.27, 0.42);
  legShape.lineTo(0.18, 0.46);
  legShape.lineTo(-0.18, 0.46);
  legShape.lineTo(-0.27, 0.42);
  legShape.closePath();

  const legWidth = 0.24;
  const legGeo = new THREE.ExtrudeGeometry(legShape, {
    depth: legWidth,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2
  });
  legGeo.translate(0, 0, -legWidth / 2);
  // Rotate so shape is in YZ plane and depth spans X
  legGeo.rotateY(Math.PI / 2);

  for (const lx of [-0.78, 0.78]) {
    const leg = new THREE.Mesh(legGeo, concreteMat);
    leg.position.set(lx, 0.018, -0.02);
    group.add(leg);

    // Recessed plinth shadow band at Y=0
    const footPad = new THREE.Mesh(
      new THREE.BoxGeometry(legWidth + 0.04, 0.036, 0.56),
      concreteDarkMat
    );
    footPad.position.set(lx, 0.018, -0.02);
    group.add(footPad);
  }

  // Central brutalist concrete beam connecting the two legs
  const mainBeam = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.14, 0.14, 0.46),
    concreteMat
  );
  mainBeam.position.set(0, 0.36, -0.02);
  group.add(mainBeam);

  // Lower concrete stretcher bar
  const lowerBeam = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 0.09, 0.22),
    concreteDarkMat
  );
  lowerBeam.position.set(0, 0.15, -0.04);
  group.add(lowerBeam);

  // Beveled concrete seat slab
  const slabShape = new THREE.Shape();
  slabShape.moveTo(-0.31, 0.0);
  slabShape.lineTo(0.31, 0.0);
  slabShape.lineTo(0.33, 0.035);
  slabShape.lineTo(0.31, 0.08);
  slabShape.lineTo(-0.31, 0.08);
  slabShape.lineTo(-0.33, 0.035);
  slabShape.closePath();

  const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
    depth: W - 0.04,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2
  });
  slabGeo.translate(0, 0, -(W - 0.04) / 2);
  slabGeo.rotateY(Math.PI / 2);

  const seatSlab = new THREE.Mesh(slabGeo, concreteMat);
  seatSlab.position.set(0, 0.41, 0.0);
  group.add(seatSlab);

  // Timber seat slats mounted on steel carrier rails
  const slatCount = 5;
  const slatW = W - 0.08;
  const slatH = 0.038;
  const slatD = 0.088;
  const slatGeo = new THREE.BoxGeometry(slatW, slatH, slatD);

  const zPositions = [-0.18, -0.075, 0.03, 0.135, 0.24];
  for (let i = 0; i < slatCount; i++) {
    const slat = new THREE.Mesh(slatGeo, woodMat);
    slat.position.set(0, 0.515, zPositions[i]);
    group.add(slat);

    // Carriage bolts per slat
    for (const bx of [-0.78, 0.0, 0.78]) {
      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.009, 0.009, 0.012, 8),
        boltMat
      );
      bolt.position.set(bx, 0.535, zPositions[i]);
      group.add(bolt);
    }
  }

  // Steel carrier ribs beneath the wooden seat slats
  for (const rx of [-0.78, 0.0, 0.78]) {
    const carrier = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.025, 0.54),
      steelMat
    );
    carrier.position.set(rx, 0.495, 0.03);
    group.add(carrier);
  }

  // Angled backrest support uprights (3 steel brackets)
  const backTilt = -0.22;
  for (const rx of [-0.78, 0.0, 0.78]) {
    const postGroup = new THREE.Group();
    postGroup.position.set(rx, 0.49, -0.23);
    postGroup.rotation.x = backTilt;

    const upright = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.34, 0.038),
      steelMat
    );
    upright.position.set(0, 0.16, 0);
    postGroup.add(upright);

    // Base flange on slab
    const flange = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.018, 0.08),
      steelMat
    );
    flange.position.set(0, 0.0, 0.01);
    postGroup.add(flange);

    group.add(postGroup);
  }

  // Backrest wooden slats
  const backGroup = new THREE.Group();
  backGroup.position.set(0, 0.49, -0.23);
  backGroup.rotation.x = backTilt;

  const backSlatGeo = new THREE.BoxGeometry(W - 0.08, 0.095, 0.036);
  for (const by of [0.16, 0.285]) {
    const bSlat = new THREE.Mesh(backSlatGeo, woodMat);
    bSlat.position.set(0, by, 0.028);
    backGroup.add(bSlat);

    for (const bx of [-0.78, 0.0, 0.78]) {
      const bBolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, 0.01, 8),
        boltMat
      );
      bBolt.rotation.x = Math.PI / 2;
      bBolt.position.set(bx, by, 0.048);
      backGroup.add(bBolt);
    }
  }
  group.add(backGroup);

  // Metal armrests (left, right, and optional center anti-sleep divider)
  const armPositions = options.noCenterArm ? [-0.94, 0.94] : [-0.94, 0.0, 0.94];
  armPositions.forEach((ax) => {
    const arm = new THREE.Group();
    arm.position.set(ax, 0.495, 0.04);

    // Horizontal top bar
    const topBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.028, 0.44),
      steelMat
    );
    topBar.position.set(0, 0.17, -0.02);
    arm.add(topBar);

    // Front vertical leg
    const frontLeg = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.17, 0.042),
      steelMat
    );
    frontLeg.position.set(0, 0.085, 0.175);
    arm.add(frontLeg);

    // Rear angled leg
    const rearLeg = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.18, 0.042),
      steelMat
    );
    rearLeg.position.set(0, 0.085, -0.205);
    rearLeg.rotation.x = -0.18;
    arm.add(rearLeg);

    // Mounting foot plate
    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(0.078, 0.014, 0.45),
      steelMat
    );
    plate.position.set(0, 0.007, -0.015);
    arm.add(plate);

    group.add(arm);
  });

  // Recessed side reveal strips on concrete legs for architectural relief
  for (const lx of [-0.905, 0.905]) {
    const reveal = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.24, 0.34),
      concreteDarkMat
    );
    reveal.position.set(lx, 0.22, -0.02);
    group.add(reveal);
  }

  applyShadows(group);
  return group;
}
