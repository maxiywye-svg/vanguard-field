export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  group.name = 'road_construction_barrier';

  const W = 2.0;
  const H = 1.15;
  const D = 0.7;

  group.userData = {
    id: '26',
    slug: 'road_construction_barrier',
    name: 'Barrera Vial Tipo A',
    category: 'Vialidad y Tráfico',
    coverType: 'low',
    destructible: true,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makeShadow(mesh) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // Procedural reflective orange/white hazard stripe texture for wooden planks
  function createStripeTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#e8eaed';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Diagonal orange reflective stripes
    ctx.fillStyle = '#e8580c';
    const stripeWidth = 54;
    const period = stripeWidth * 2;
    for (let x = -canvas.height - period; x < canvas.width + period; x += period) {
      ctx.beginPath();
      ctx.moveTo(x, canvas.height);
      ctx.lineTo(x + stripeWidth, canvas.height);
      ctx.lineTo(x + stripeWidth + canvas.height * 0.78, 0);
      ctx.lineTo(x + canvas.height * 0.78, 0);
      ctx.closePath();
      ctx.fill();
    }

    // Subtle reflective micro-grid sheen
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }

    // Subtle wood grain and edge wear
    for (let i = 0; i < 45; i++) {
      const y = (i * 19) % canvas.height;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(60,40,20,0.06)' : 'rgba(255,255,255,0.05)';
      ctx.fillRect(0, y, canvas.width, 1 + (i % 2));
    }

    // Slight scuff marks along plank edges
    ctx.fillStyle = 'rgba(42,35,28,0.22)';
    ctx.fillRect(0, 0, canvas.width, 5);
    ctx.fillRect(0, canvas.height - 5, canvas.width, 5);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(1, 1);
    tex.anisotropy = 4;
    return tex;
  }

  function createWoodTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#8b633c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < 64; i++) {
      const y = (i * 7) % canvas.height;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(52,32,14,0.22)' : 'rgba(176,132,84,0.16)';
      ctx.fillRect(0, y, canvas.width, 2);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 2;
    return tex;
  }

  const stripeTex = createStripeTexture();
  const woodTex = createWoodTexture();

  const matPlankFace = new THREE.MeshStandardMaterial({
    map: stripeTex,
    roughness: 0.42,
    metalness: 0.14
  });

  const matWoodEdge = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.88,
    metalness: 0.02
  });

  const plankMaterials = [
    matWoodEdge,
    matWoodEdge,
    matWoodEdge,
    matWoodEdge,
    matPlankFace,
    matPlankFace
  ];

  const matSteel = new THREE.MeshStandardMaterial({
    color: 0x5c646c,
    roughness: 0.44,
    metalness: 0.84
  });

  const matGalv = new THREE.MeshStandardMaterial({
    color: 0x9aa2aa,
    roughness: 0.34,
    metalness: 0.88
  });

  const matRubber = new THREE.MeshStandardMaterial({
    color: 0x1d1f22,
    roughness: 0.92,
    metalness: 0.05
  });

  const matBeaconBody = new THREE.MeshStandardMaterial({
    color: 0x222528,
    roughness: 0.72,
    metalness: 0.15
  });

  const amberActive = options.lightOn !== false;
  const matAmberLens = new THREE.MeshStandardMaterial({
    color: 0xffa010,
    emissive: 0xff7b00,
    emissiveIntensity: amberActive ? 0.6 : 0.08,
    roughness: 0.18,
    metalness: 0.05,
    transparent: true,
    opacity: 0.86
  });

  const matBulb = new THREE.MeshStandardMaterial({
    color: 0xfff0b0,
    emissive: 0xffb320,
    emissiveIntensity: amberActive ? 0.9 : 0.0,
    roughness: 0.25,
    metalness: 0.1
  });

  // Geometry constants for A-frame legs
  const legPositionsX = [-0.78, 0.78];
  const legThickness = 0.036;
  const footHeight = 0.026;
  const apexY = 0.96;
  const footZ = 0.305;
  const topZ = 0.048;
  const dz = footZ - topZ;
  const dy = apexY - footHeight;
  const legLength = Math.sqrt(dz * dz + dy * dy);
  const tiltAngle = Math.atan2(dz, dy);

  // Build left and right folding metal A-frames
  const legGeo = new THREE.BoxGeometry(legThickness, legLength, legThickness);
  const footGeo = new THREE.BoxGeometry(0.068, footHeight, 0.088);
  const footCollarGeo = new THREE.BoxGeometry(0.052, 0.018, 0.062);
  const hingeGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.054, 12);
  const boltGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.014, 6);
  const washerGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.005, 10);

  for (let i = 0; i < legPositionsX.length; i++) {
    const lx = legPositionsX[i];
    const sideGroup = new THREE.Group();
    sideGroup.position.x = lx;

    // Front and rear angled legs
    for (let s = -1; s <= 1; s += 2) {
      const leg = makeShadow(new THREE.Mesh(legGeo, matSteel));
      leg.position.set(0, footHeight + dy / 2, s * (topZ + dz / 2));
      leg.rotation.x = -s * tiltAngle;
      sideGroup.add(leg);

      // Rubber foot resting flat on Y=0
      const foot = makeShadow(new THREE.Mesh(footGeo, matRubber));
      foot.position.set(0, footHeight / 2, s * footZ);
      sideGroup.add(foot);

      const collar = makeShadow(new THREE.Mesh(footCollarGeo, matGalv));
      collar.position.set(0, footHeight + 0.009, s * (footZ - 0.004));
      sideGroup.add(collar);
    }

    // Apex hinge cap and pivot bolt
    const hinge = makeShadow(new THREE.Mesh(hingeGeo, matSteel));
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(0, apexY, 0);
    sideGroup.add(hinge);

    const hingePlateGeo = new THREE.BoxGeometry(0.058, 0.095, 0.13);
    const hingePlate = makeShadow(new THREE.Mesh(hingePlateGeo, matSteel));
    hingePlate.position.set(0, apexY - 0.025, 0);
    sideGroup.add(hingePlate);

    for (let s = -1; s <= 1; s += 2) {
      const hBolt = makeShadow(new THREE.Mesh(boltGeo, matGalv));
      hBolt.rotation.z = Math.PI / 2;
      hBolt.position.set(s * 0.032, apexY - 0.008, 0);
      sideGroup.add(hBolt);
    }

    // Folding horizontal spreader bar connecting front and rear legs
    const spreaderY = 0.29;
    const tSpread = (spreaderY - footHeight) / dy;
    const spreadHalfZ = footZ - tSpread * dz;
    const spreaderGeo = new THREE.BoxGeometry(0.024, 0.022, spreadHalfZ * 2);
    const spreader = makeShadow(new THREE.Mesh(spreaderGeo, matGalv));
    spreader.position.set(lx < 0 ? 0.026 : -0.026, spreaderY, 0);
    sideGroup.add(spreader);

    // Spreader hinge pin at center
    const pin = makeShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.036, 8), matSteel));
    pin.rotation.z = Math.PI / 2;
    pin.position.set(lx < 0 ? 0.026 : -0.026, spreaderY, 0);
    sideGroup.add(pin);

    // Spreader end rivets
    for (let s = -1; s <= 1; s += 2) {
      const rivet = makeShadow(new THREE.Mesh(boltGeo, matGalv));
      rivet.rotation.z = Math.PI / 2;
      rivet.position.set(lx < 0 ? 0.036 : -0.036, spreaderY, s * (spreadHalfZ - 0.01));
      sideGroup.add(rivet);
    }

    group.add(sideGroup);
  }

  // Helper to compute leg outer Z at a given Y
  function outerZAtY(y) {
    const t = (y - footHeight) / dy;
    return footZ - t * dz + legThickness / 2;
  }

  // Double horizontal wooden planks on front and rear sides
  const plankDefs = [
    { y: 0.77, h: 0.21, d: 0.032 },
    { y: 0.45, h: 0.19, d: 0.032 }
  ];

  const bracketGeo = new THREE.BoxGeometry(0.056, 0.038, 0.052);

  for (let p = 0; p < plankDefs.length; p++) {
    const pd = plankDefs[p];
    const pGeo = new THREE.BoxGeometry(W, pd.h, pd.d);
    const faceZ = outerZAtY(pd.y) + pd.d / 2;

    for (let s = -1; s <= 1; s += 2) {
      const plank = makeShadow(new THREE.Mesh(pGeo, plankMaterials));
      plank.position.set(0, pd.y, s * faceZ);
      plank.rotation.x = -s * (tiltAngle * 0.92);
      group.add(plank);

      // Hardware brackets and carriage bolts at both A-frame intersections
      for (let i = 0; i < legPositionsX.length; i++) {
        const lx = legPositionsX[i];

        // U-clamp collar behind plank
        const bracket = makeShadow(new THREE.Mesh(bracketGeo, matSteel));
        bracket.position.set(lx, pd.y, s * (outerZAtY(pd.y) - 0.008));
        bracket.rotation.x = -s * tiltAngle;
        group.add(bracket);

        // Two vertical bolts per plank-leg joint
        for (let by = -1; by <= 1; by += 2) {
          const boltY = pd.y + by * (pd.h * 0.28);
          const bZ = outerZAtY(boltY) + pd.d + 0.005;

          const washer = makeShadow(new THREE.Mesh(washerGeo, matGalv));
          washer.rotation.x = Math.PI / 2;
          washer.position.set(lx, boltY, s * (bZ - 0.004));
          group.add(washer);

          const bolt = makeShadow(new THREE.Mesh(boltGeo, matGalv));
          bolt.rotation.x = Math.PI / 2;
          bolt.position.set(lx, boltY, s * bZ);
          group.add(bolt);
        }
      }
    }
  }

  // Top amber warning beacon mounted centrally on a steel bridge bar
  const topBridgeY = apexY - 0.005;
  const bridge = makeShadow(new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.028, 0.044), matSteel));
  bridge.position.set(0, topBridgeY, 0);
  group.add(bridge);

  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(0, topBridgeY + 0.014, 0);

  // Steel mounting strap
  const mountBase = makeShadow(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.09), matGalv));
  mountBase.position.y = 0.009;
  beaconGroup.add(mountBase);

  // Battery casing
  const body = makeShadow(new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.078, 0.088), matBeaconBody));
  body.position.y = 0.056;
  beaconGroup.add(body);

  // Rubber weather gasket ring
  const gasket = makeShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.054, 0.012, 18), matRubber));
  gasket.position.y = 0.101;
  beaconGroup.add(gasket);

  // Internal reflector filament core
  const bulb = makeShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.044, 12), matBulb));
  bulb.position.y = 0.128;
  beaconGroup.add(bulb);

  // Translucent amber Fresnel lens dome (top reaches exactly y = 1.15)
  const lensGeo = new THREE.CylinderGeometry(0.046, 0.049, 0.064, 18);
  const lens = makeShadow(new THREE.Mesh(lensGeo, matAmberLens));
  lens.position.y = 0.138;
  beaconGroup.add(lens);

  const lensCap = makeShadow(
    new THREE.Mesh(new THREE.SphereGeometry(0.046, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), matAmberLens)
  );
  lensCap.scale.set(1, 0.24, 1);
  lensCap.position.y = 0.17;
  beaconGroup.add(lensCap);

  // Molded Fresnel rib rings around lens
  const ribGeo = new THREE.TorusGeometry(0.048, 0.003, 6, 18);
  for (let r = 0; r < 3; r++) {
    const rib = makeShadow(new THREE.Mesh(ribGeo, matAmberLens));
    rib.rotation.x = Math.PI / 2;
    rib.position.y = 0.12 + r * 0.018;
    beaconGroup.add(rib);
  }

  // Side switch button on beacon body
  const sw = makeShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 8), matGalv));
  sw.rotation.z = Math.PI / 2;
  sw.position.set(0.056, 0.055, 0);
  beaconGroup.add(sw);

  group.add(beaconGroup);

  return group;
}
