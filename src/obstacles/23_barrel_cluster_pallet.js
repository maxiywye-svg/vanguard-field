export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  const W = 1.4;
  const H = 1.08;
  const D = 1.3;

  group.name = 'barrel_cluster_pallet';
  group.userData = {
    id: '23',
    slug: 'barrel_cluster_pallet',
    name: 'Grupo de 3 Barriles en Pale',
    category: 'Barriles y Tanques',
    coverType: 'low',
    destructible: true,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makeWoodTexture(seedOffset) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = seedOffset % 2 === 0 ? '#8c6b45' : '#7d5f3c';
    ctx.fillRect(0, 0, 512, 128);

    for (let i = 0; i < 65; i++) {
      const y = (i / 65) * 128;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(54, 37, 20, 0.14)' : 'rgba(182, 148, 102, 0.09)';
      ctx.fillRect(0, y, 512, 1 + Math.random() * 2.5);
    }

    // Subtle knot
    const kx = 120 + ((seedOffset * 97) % 280);
    const ky = 30 + ((seedOffset * 31) % 68);
    const grad = ctx.createRadialGradient(kx, ky, 2, kx, ky, 18);
    grad.addColorStop(0, 'rgba(46, 30, 14, 0.45)');
    grad.addColorStop(1, 'rgba(46, 30, 14, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(kx, ky, 18, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  function makeDangerStripeTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#d9a41a';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#1b1b1e';
    ctx.fillRect(0, 0, 512, 18);
    ctx.fillRect(0, 110, 512, 18);

    ctx.textAlign = 'center';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('PELIGRO  INFLAMABLE', 128, 76);
    ctx.fillText('PELIGRO  INFLAMABLE', 384, 76);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  const woodMatA = new THREE.MeshStandardMaterial({
    map: makeWoodTexture(1),
    metalness: 0.04,
    roughness: 0.86
  });

  const woodMatB = new THREE.MeshStandardMaterial({
    map: makeWoodTexture(2),
    metalness: 0.04,
    roughness: 0.88
  });

  const nailMat = new THREE.MeshStandardMaterial({
    color: 0x3b3e42,
    metalness: 0.82,
    roughness: 0.45
  });

  const strapMat = new THREE.MeshStandardMaterial({
    color: 0x2c3036,
    metalness: 0.88,
    roughness: 0.34
  });

  const buckleMat = new THREE.MeshStandardMaterial({
    color: 0xb0b6bd,
    metalness: 0.92,
    roughness: 0.24
  });

  // Pallet dimensions: 1.36 x 0.16 x 1.26 m, bottom strictly at Y=0
  const palletW = 1.36;
  const palletD = 1.26;
  const botBoardH = 0.025;
  const stringerH = 0.11;
  const topBoardH = 0.025;
  const palletTopY = botBoardH + stringerH + topBoardH; // 0.16m

  // Bottom deck boards (3 running along X)
  for (const bz of [-0.52, 0, 0.52]) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(palletW, botBoardH, 0.15), woodMatB);
    board.position.set(0, botBoardH / 2, bz);
    group.add(board);
  }

  // 3 longitudinal stringers (running along Z)
  for (const sx of [-0.58, 0, 0.58]) {
    const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.11, stringerH, palletD), woodMatA);
    stringer.position.set(sx, botBoardH + stringerH / 2, 0);
    group.add(stringer);
  }

  // 7 top deck slats (running along X)
  const slatCount = 7;
  const slatDepth = 0.14;
  const zSpan = palletD - slatDepth;
  for (let i = 0; i < slatCount; i++) {
    const sz = -zSpan / 2 + (i / (slatCount - 1)) * zSpan;
    const mat = i % 2 === 0 ? woodMatA : woodMatB;
    const slat = new THREE.Mesh(new THREE.BoxGeometry(palletW, topBoardH, slatDepth), mat);
    slat.position.set(0, palletTopY - topBoardH / 2, sz);
    group.add(slat);

    // Small nail heads over each stringer
    for (const sx of [-0.58, 0, 0.58]) {
      const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 8), nailMat);
      nail.position.set(sx + (i % 2 === 0 ? -0.02 : 0.02), palletTopY + 0.001, sz);
      group.add(nail);
    }
  }

  // Shared drum geometry via LatheGeometry (radius ~0.295, height 0.92m -> top at 1.08m)
  const drumPts = [
    new THREE.Vector2(0.0, 0.018),
    new THREE.Vector2(0.268, 0.018),
    new THREE.Vector2(0.285, 0.0),
    new THREE.Vector2(0.298, 0.006),
    new THREE.Vector2(0.298, 0.028),
    new THREE.Vector2(0.284, 0.04),
    new THREE.Vector2(0.284, 0.275),
    new THREE.Vector2(0.293, 0.29),
    new THREE.Vector2(0.30, 0.308),
    new THREE.Vector2(0.293, 0.326),
    new THREE.Vector2(0.284, 0.34),
    new THREE.Vector2(0.284, 0.57),
    new THREE.Vector2(0.293, 0.585),
    new THREE.Vector2(0.30, 0.603),
    new THREE.Vector2(0.293, 0.621),
    new THREE.Vector2(0.284, 0.635),
    new THREE.Vector2(0.284, 0.885),
    new THREE.Vector2(0.298, 0.898),
    new THREE.Vector2(0.298, 0.914),
    new THREE.Vector2(0.288, 0.92),
    new THREE.Vector2(0.275, 0.912),
    new THREE.Vector2(0.268, 0.885),
    new THREE.Vector2(0.0, 0.885)
  ];
  const sharedDrumGeo = new THREE.LatheGeometry(drumPts, 36);
  const sharedChimeGeo = new THREE.TorusGeometry(0.29, 0.01, 8, 36);
  const sharedBandGeo = new THREE.CylinderGeometry(0.286, 0.286, 0.16, 36, 1, true);
  const dangerMat = new THREE.MeshStandardMaterial({
    map: makeDangerStripeTexture(),
    metalness: 0.2,
    roughness: 0.55
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    metalness: 0.82,
    roughness: 0.38
  });

  const bungMat = new THREE.MeshStandardMaterial({
    color: 0xaab0b6,
    metalness: 0.9,
    roughness: 0.28
  });

  const drumSpecs = [
    { x: -0.315, z: 0.22, color: 0x235280, band: false, rotY: 0.3 }, // Industrial blue
    { x: 0.315, z: 0.22, color: 0x4b5a36, band: false, rotY: -0.7 }, // Olive green
    { x: 0.0, z: -0.315, color: 0x99221d, band: true, rotY: 0.0 }    // Safety red
  ];

  for (const spec of drumSpecs) {
    const dg = new THREE.Group();
    dg.position.set(spec.x, palletTopY, spec.z);
    dg.rotation.y = spec.rotY;

    const dMat = new THREE.MeshStandardMaterial({
      color: spec.color,
      metalness: 0.65,
      roughness: 0.44
    });

    const dMesh = new THREE.Mesh(sharedDrumGeo, dMat);
    dg.add(dMesh);

    const topChime = new THREE.Mesh(sharedChimeGeo, rimMat);
    topChime.rotation.x = Math.PI / 2;
    topChime.position.y = 0.909;
    dg.add(topChime);

    const botChime = new THREE.Mesh(sharedChimeGeo, rimMat);
    botChime.rotation.x = Math.PI / 2;
    botChime.position.y = 0.011;
    dg.add(botChime);

    if (spec.band) {
      const bandMesh = new THREE.Mesh(sharedBandGeo, dangerMat);
      bandMesh.position.y = 0.455;
      dg.add(bandMesh);
    }

    // Two top bungs
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.018, 8), bungMat);
    b1.position.set(0.13, 0.894, 0.04);
    dg.add(b1);

    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.016, 8), rimMat);
    b2.position.set(-0.13, 0.893, -0.05);
    dg.add(b2);

    group.add(dg);
  }

  // Metallic tension strap wrapping tightly around the 3 barrels
  const strapY = palletTopY + 0.46; // 0.62m
  const strapH = 0.048;
  const strapR = 0.296;
  const centers = [
    new THREE.Vector2(-0.315, 0.22),
    new THREE.Vector2(0.315, 0.22),
    new THREE.Vector2(0.0, -0.315)
  ];

  // Build rounded-triangle outer path from the 3 drum centers
  const outerShape = new THREE.Shape();
  const innerHole = new THREE.Path();
  const samples = 12;

  function buildOffsetTriangle(radius) {
    const pts2 = [];
    for (let i = 0; i < 3; i++) {
      const c = centers[i];
      const next = centers[(i + 1) % 3];
      const prev = centers[(i + 2) % 3];

      // Outward normals of adjacent edges
      const ePrev = new THREE.Vector2().subVectors(c, prev).normalize();
      const nPrev = new THREE.Vector2(ePrev.y, -ePrev.x);
      const eNext = new THREE.Vector2().subVectors(next, c).normalize();
      const nNext = new THREE.Vector2(eNext.y, -eNext.x);

      let aStart = Math.atan2(nPrev.y, nPrev.x);
      let aEnd = Math.atan2(nNext.y, nNext.x);
      while (aEnd < aStart) aEnd += Math.PI * 2;
      if (aEnd - aStart > Math.PI) {
        const tmp = aStart;
        aStart = aEnd;
        aEnd = tmp + Math.PI * 2;
      }

      for (let s = 0; s <= samples; s++) {
        const t = s / samples;
        const a = aStart + (aEnd - aStart) * t;
        pts2.push(new THREE.Vector2(c.x + Math.cos(a) * radius, c.y + Math.sin(a) * radius));
      }
    }
    return pts2;
  }

  // Note: ExtrudeGeometry extrudes along +Z, and we rotate X by +PI/2 so shape Y maps to world Z
  const outerPts = buildOffsetTriangle(strapR + 0.008);
  const innerPts = buildOffsetTriangle(strapR - 0.002);

  outerShape.moveTo(outerPts[0].x, outerPts[0].y);
  for (let i = 1; i < outerPts.length; i++) outerShape.lineTo(outerPts[i].x, outerPts[i].y);
  outerShape.closePath();

  innerHole.moveTo(innerPts[0].x, innerPts[0].y);
  for (let i = 1; i < innerPts.length; i++) innerHole.lineTo(innerPts[i].x, innerPts[i].y);
  innerHole.closePath();
  outerShape.holes.push(innerHole);

  const strapGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: strapH,
    bevelEnabled: false,
    curveSegments: 16
  });
  strapGeo.rotateX(Math.PI / 2);

  const strapMesh = new THREE.Mesh(strapGeo, strapMat);
  strapMesh.position.y = strapY + strapH / 2;
  group.add(strapMesh);

  // Metal ratchet / tension buckle on front face between blue and olive drums
  const buckleGroup = new THREE.Group();
  buckleGroup.position.set(0, strapY, 0.22 + strapR + 0.015);

  const bPlate = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.068, 0.018), buckleMat);
  buckleGroup.add(bPlate);

  const bLever = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.016, 0.042), buckleMat);
  bLever.position.set(0.015, 0.02, 0.016);
  bLever.rotation.x = -0.35;
  buckleGroup.add(bLever);

  const bPin = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.082, 8), rimMat);
  bPin.rotation.z = Math.PI / 2;
  bPin.position.set(0, 0, 0.012);
  buckleGroup.add(bPin);

  group.add(buckleGroup);

  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return group;
}
