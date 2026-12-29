export function createObstacle(THREE, options = {}) {
  const W = 2.0;
  const H = 1.15;
  const D = 0.9;

  const group = new THREE.Group();
  group.name = 'tire_stack_barricade';
  group.userData = {
    id: '39',
    slug: 'tire_stack_barricade',
    name: 'Barricada de Neumáticos Apilados',
    category: 'Entrenamiento y Parkour',
    coverType: 'low',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function createRubberTexture() {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#242629';
    ctx.fillRect(0, 0, 256, 128);

    for (let i = 0; i < 64; i++) {
      const x = i * 4;
      ctx.fillStyle = i % 2 === 0 ? '#1d1f22' : '#303338';
      ctx.globalAlpha = 0.35;
      ctx.fillRect(x, 0, 2, 128);
    }
    ctx.globalAlpha = 0.16;
    for (let i = 0; i < 55; i++) {
      ctx.fillStyle = '#5a534a';
      ctx.fillRect((i * 43) % 256, (i * 19) % 128, 10 + (i % 12), 4);
    }
    ctx.globalAlpha = 1.0;

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createWoodTexture() {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#7c5836';
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 48; i++) {
      const x = (i / 48) * 128;
      ctx.strokeStyle = i % 2 === 0 ? '#4e331b' : '#966e46';
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + Math.sin(i) * 3, 256);
      ctx.stroke();
    }
    ctx.globalAlpha = 1.0;
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  const rubberTex = createRubberTexture();
  const woodTex = createWoodTexture();

  const rubberMat = new THREE.MeshStandardMaterial({
    color: options.tireColor || 0x26282b,
    map: rubberTex,
    roughness: 0.92,
    metalness: 0.05
  });

  const treadLugMat = new THREE.MeshStandardMaterial({
    color: 0x1c1e21,
    roughness: 0.95,
    metalness: 0.04
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x7b5634,
    map: woodTex,
    roughness: 0.86,
    metalness: 0.03
  });

  const steelStrapMat = new THREE.MeshStandardMaterial({
    color: 0x5c636b,
    roughness: 0.42,
    metalness: 0.82
  });

  const steelDarkMat = new THREE.MeshStandardMaterial({
    color: 0x353a40,
    roughness: 0.52,
    metalness: 0.78
  });

  const boltMat = new THREE.MeshStandardMaterial({
    color: 0x868d96,
    roughness: 0.34,
    metalness: 0.9
  });

  function enableShadow(mesh) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  const tireMajorR = 0.255;
  const tireTubeR = 0.128;
  const tireHeight = tireTubeR * 2;
  const tireBaseGeo = new THREE.TorusGeometry(tireMajorR, tireTubeR, 14, 28);
  tireBaseGeo.rotateX(Math.PI / 2);

  const beadRingGeo = new THREE.TorusGeometry(tireMajorR - tireTubeR * 0.58, 0.022, 8, 24);
  beadRingGeo.rotateX(Math.PI / 2);

  const lugGeo = new THREE.BoxGeometry(0.058, 0.115, 0.032);
  const sideShoulderLugGeo = new THREE.BoxGeometry(0.044, 0.068, 0.022);

  function buildTire(withSideLugs) {
    const tGroup = new THREE.Group();

    const body = enableShadow(new THREE.Mesh(tireBaseGeo, rubberMat));
    tGroup.add(body);

    for (let s = -1; s <= 1; s += 2) {
      const bead = enableShadow(new THREE.Mesh(beadRingGeo, treadLugMat));
      bead.position.y = s * (tireTubeR * 0.62);
      tGroup.add(bead);
    }

    const lugCount = 18;
    const outerR = tireMajorR + tireTubeR - 0.008;
    for (let i = 0; i < lugCount; i++) {
      const angle = (i / lugCount) * Math.PI * 2;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      const lug = enableShadow(new THREE.Mesh(lugGeo, treadLugMat));
      lug.position.set(cosA * outerR, (i % 2 === 0 ? 0.025 : -0.025), sinA * outerR);
      lug.rotation.y = -angle + Math.PI / 2;
      tGroup.add(lug);

      if (withSideLugs && i % 2 === 0) {
        for (let s = -1; s <= 1; s += 2) {
          const sLug = enableShadow(new THREE.Mesh(sideShoulderLugGeo, treadLugMat));
          sLug.position.set(
            cosA * (outerR - 0.015),
            s * 0.088,
            sinA * (outerR - 0.015)
          );
          sLug.rotation.y = -angle + Math.PI / 2;
          sLug.rotation.x = s * 0.45;
          tGroup.add(sLug);
        }
      }
    }

    return tGroup;
  }

  // Ground anchor steel tie beam connecting the two vertical wooden posts at Y=0
  const tieBeamGeo = new THREE.BoxGeometry(1.38, 0.024, 0.16);
  const tieBeam = enableShadow(new THREE.Mesh(tieBeamGeo, steelDarkMat));
  tieBeam.position.set(0, 0.012, -0.04);
  group.add(tieBeam);

  // Two vertical tire stacks anchored with wooden posts through their centers
  const stackConfigs = [
    {
      x: -0.53,
      z: -0.04,
      count: 4,
      offsets: [
        [0.0, 0.0, 0.12],
        [0.018, -0.012, 0.55],
        [-0.014, 0.016, 1.02],
        [0.008, -0.008, 1.48]
      ]
    },
    {
      x: 0.53,
      z: -0.04,
      count: 4,
      offsets: [
        [0.0, 0.0, 0.25],
        [-0.016, 0.014, 0.72],
        [0.015, -0.01, 1.24],
        [-0.008, 0.006, 1.65]
      ]
    }
  ];

  const postGeo = new THREE.CylinderGeometry(0.068, 0.072, H - 0.02, 10);
  const collarGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.04, 12);
  const boltGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.018, 6);

  for (let s = 0; s < stackConfigs.length; s++) {
    const cfg = stackConfigs[s];

    const collar = enableShadow(new THREE.Mesh(collarGeo, steelDarkMat));
    collar.position.set(cfg.x, 0.02, cfg.z);
    group.add(collar);

    const post = enableShadow(new THREE.Mesh(postGeo, woodMat));
    post.position.set(cfg.x, (H - 0.02) / 2, cfg.z);
    group.add(post);

    const topCap = enableShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.076, 0.026, 10), steelDarkMat));
    topCap.position.set(cfg.x, H - 0.013, cfg.z);
    group.add(topCap);

    for (let t = 0; t < cfg.count; t++) {
      const off = cfg.offsets[t];
      const tire = buildTire(true);
      tire.position.set(
        cfg.x + off[0],
        tireTubeR + t * (tireHeight - 0.006),
        cfg.z + off[1]
      );
      tire.rotation.y = off[2];
      group.add(tire);
    }

    const stackBandHeights = [0.24, 0.74];
    for (let b = 0; b < stackBandHeights.length; b++) {
      const bandGeo = new THREE.TorusGeometry(tireMajorR + tireTubeR + 0.012, 0.01, 6, 32);
      bandGeo.rotateX(Math.PI / 2);
      const band = enableShadow(new THREE.Mesh(bandGeo, steelStrapMat));
      band.position.set(cfg.x, stackBandHeights[b], cfg.z);
      band.scale.set(1, 2.2, 1);
      group.add(band);

      const buckle = enableShadow(new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.044, 0.022), steelDarkMat));
      buckle.position.set(cfg.x, stackBandHeights[b], cfg.z + tireMajorR + tireTubeR + 0.016);
      group.add(buckle);

      for (let bx = -1; bx <= 1; bx += 2) {
        const bolt = enableShadow(new THREE.Mesh(boltGeo, boltMat));
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(cfg.x + bx * 0.015, stackBandHeights[b], cfg.z + tireMajorR + tireTubeR + 0.028);
        group.add(bolt);
      }
    }
  }

  // Long horizontal steel strap linking both stacks together at mid-height
  const linkStrapHeights = [0.42, 0.84];
  const strapDepth = 0.014;
  const strapWidth = 1.9;
  const strapFaceZ = tireMajorR + tireTubeR - 0.045;
  for (let i = 0; i < linkStrapHeights.length; i++) {
    const sy = linkStrapHeights[i];
    for (let side = -1; side <= 1; side += 2) {
      const strap = enableShadow(new THREE.Mesh(new THREE.BoxGeometry(strapWidth, 0.042, strapDepth), steelStrapMat));
      strap.position.set(0, sy, -0.04 + side * strapFaceZ);
      group.add(strap);

      const clamp = enableShadow(new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.056, 0.024), steelDarkMat));
      clamp.position.set(0, sy, -0.04 + side * (strapFaceZ + 0.008));
      group.add(clamp);

      for (let bx = -1; bx <= 1; bx += 2) {
        const bolt = enableShadow(new THREE.Mesh(boltGeo, boltMat));
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(bx * 0.032, sy, -0.04 + side * (strapFaceZ + 0.022));
        group.add(bolt);
      }
    }
  }

  // Side vertical end straps wrapping the outer sides of the perimeter loop
  const sideSpanZ = strapFaceZ * 2;
  for (let s = -1; s <= 1; s += 2) {
    for (let i = 0; i < linkStrapHeights.length; i++) {
      const sideStrap = enableShadow(new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.042, sideSpanZ), steelStrapMat));
      sideStrap.position.set(s * (strapWidth / 2), linkStrapHeights[i], -0.04);
      group.add(sideStrap);
    }
  }

  // Single tilted/leaning tire wedged against the center-front gap between the two stacks
  const leaningTire = buildTire(true);
  const outerTireR = tireMajorR + tireTubeR;
  const leanTilt = 1.08;
  const leanCenterY = outerTireR * Math.sin(leanTilt) + tireTubeR * Math.abs(Math.cos(leanTilt)) - 0.02;
  leaningTire.position.set(0.0, leanCenterY, 0.25);
  leaningTire.rotation.set(leanTilt, 0.08, 0.0);
  group.add(leaningTire);

  // Diagonal wooden chock wedge under the leaning tire base so it sits solidly grounded
  const chockGeo = new THREE.BoxGeometry(0.32, 0.055, 0.08);
  const chock = enableShadow(new THREE.Mesh(chockGeo, woodMat));
  chock.position.set(0, 0.0275, 0.41);
  group.add(chock);

  return group;
}
