export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  const W = 0.62;
  const H = 0.92;
  const D = 0.62;

  group.name = 'steel_oil_drum';
  group.userData = {
    id: '21',
    slug: 'steel_oil_drum',
    name: 'Bidon Metalico de Aceite',
    category: 'Barriles y Tanques',
    coverType: 'low',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  const bodyColor = options.color !== undefined ? options.color : 0x2f5d7c;
  const trimColor = 0x3b4248;

  function makeDrumLabelTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#e6e2d3';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top and bottom industrial stripes
    ctx.fillStyle = '#1f445c';
    ctx.fillRect(0, 0, canvas.width, 30);
    ctx.fillRect(0, canvas.height - 30, canvas.width, 30);

    ctx.fillStyle = '#c88a1e';
    ctx.fillRect(0, 30, canvas.width, 12);
    ctx.fillRect(0, canvas.height - 42, canvas.width, 12);

    // Subtle grime lines
    for (let i = 0; i < 120; i++) {
      const gx = Math.random() * canvas.width;
      const gy = Math.random() * canvas.height;
      const gw = 10 + Math.random() * 60;
      const gh = 1 + Math.random() * 3;
      ctx.fillStyle = `rgba(40, 35, 28, ${0.03 + Math.random() * 0.06})`;
      ctx.fillRect(gx, gy, gw, gh);
    }

    // Two opposing label panels around the drum
    const centers = [256, 768];
    for (const cx of centers) {
      ctx.fillStyle = '#18242c';
      ctx.textAlign = 'center';
      ctx.font = 'bold 40px sans-serif';
      ctx.fillText('ACEITE HIDRAULICO', cx, 108);

      ctx.fillStyle = '#b5451b';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText('ISO VG 46  -  200 L', cx, 152);

      ctx.fillStyle = '#2d3338';
      ctx.font = 'bold 20px monospace';
      ctx.fillText('LOTE: HD-4609  |  PESO NETO: 174 KG', cx, 192);

      // Small industrial box mark
      ctx.strokeStyle = '#1f445c';
      ctx.lineWidth = 4;
      ctx.strokeRect(cx - 210, 62, 420, 142);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  function makeBrushedMetalTexture(baseHex, streakAlpha) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    const c = new THREE.Color(baseHex);
    ctx.fillStyle = `rgb(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)})`;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle paint wear & oil stains
    for (let i = 0; i < 350; i++) {
      const y = Math.random() * 512;
      const h = 1 + Math.random() * 4;
      const shade = Math.random() > 0.5 ? 255 : 0;
      ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, ${Math.random() * streakAlpha})`;
      ctx.fillRect(0, y, 512, h);
    }
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 6 + Math.random() * 28;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(35, 24, 15, 0.14)');
      grad.addColorStop(1, 'rgba(35, 24, 15, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  const bodyMat = new THREE.MeshStandardMaterial({
    map: makeBrushedMetalTexture(bodyColor, 0.04),
    metalness: 0.72,
    roughness: 0.42
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    metalness: 0.82,
    roughness: 0.36
  });

  const bungMat = new THREE.MeshStandardMaterial({
    color: 0xa8adb2,
    metalness: 0.9,
    roughness: 0.28
  });

  const labelMat = new THREE.MeshStandardMaterial({
    map: makeDrumLabelTexture(),
    metalness: 0.15,
    roughness: 0.62
  });

  const gasketMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a1d,
    metalness: 0.05,
    roughness: 0.88
  });

  // Lathe profile for a realistic 200L steel drum with bottom chime,
  // 2 rolling hoops/ribs, and top chime with recessed deck.
  const pts = [
    new THREE.Vector2(0.0, 0.022),
    new THREE.Vector2(0.275, 0.022),
    new THREE.Vector2(0.288, 0.008),
    new THREE.Vector2(0.296, 0.0),
    new THREE.Vector2(0.305, 0.006),
    new THREE.Vector2(0.305, 0.026),
    new THREE.Vector2(0.292, 0.038),
    new THREE.Vector2(0.292, 0.275),
    // Lower rolling hoop
    new THREE.Vector2(0.302, 0.29),
    new THREE.Vector2(0.31, 0.31),
    new THREE.Vector2(0.302, 0.33),
    new THREE.Vector2(0.292, 0.345),
    // Center band
    new THREE.Vector2(0.292, 0.565),
    // Upper rolling hoop
    new THREE.Vector2(0.302, 0.58),
    new THREE.Vector2(0.31, 0.60),
    new THREE.Vector2(0.302, 0.62),
    new THREE.Vector2(0.292, 0.635),
    // Upper shell
    new THREE.Vector2(0.292, 0.885),
    // Top chime
    new THREE.Vector2(0.306, 0.896),
    new THREE.Vector2(0.306, 0.914),
    new THREE.Vector2(0.296, 0.92),
    new THREE.Vector2(0.284, 0.912),
    new THREE.Vector2(0.276, 0.882),
    new THREE.Vector2(0.0, 0.882)
  ];

  const drumGeo = new THREE.LatheGeometry(pts, 40);
  const drumMesh = new THREE.Mesh(drumGeo, bodyMat);
  group.add(drumMesh);

  // Subtle dark chime wear rings
  const topChime = new THREE.Mesh(new THREE.TorusGeometry(0.297, 0.011, 10, 40), rimMat);
  topChime.rotation.x = Math.PI / 2;
  topChime.position.y = 0.908;
  group.add(topChime);

  const bottomChime = new THREE.Mesh(new THREE.TorusGeometry(0.297, 0.011, 10, 40), rimMat);
  bottomChime.rotation.x = Math.PI / 2;
  bottomChime.position.y = 0.012;
  group.add(bottomChime);

  // Industrial CanvasTexture label band between rolling hoops
  const labelGeo = new THREE.CylinderGeometry(0.2935, 0.2935, 0.19, 40, 1, true);
  const labelMesh = new THREE.Mesh(labelGeo, labelMat);
  labelMesh.position.y = 0.455;
  group.add(labelMesh);

  // Threaded 2-inch main bung plug
  const mainBungGroup = new THREE.Group();
  mainBungGroup.position.set(0.145, 0.882, 0.05);

  const mainCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.014, 20), rimMat);
  mainCollar.position.y = 0.007;
  mainBungGroup.add(mainCollar);

  const mainGasket = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.004, 20), gasketMat);
  mainGasket.position.y = 0.016;
  mainBungGroup.add(mainGasket);

  const mainCap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 6), bungMat);
  mainCap.position.y = 0.024;
  mainBungGroup.add(mainCap);

  const mainBar = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.008, 0.008), rimMat);
  mainBar.position.y = 0.033;
  mainBungGroup.add(mainBar);

  group.add(mainBungGroup);

  // Threaded 3/4-inch vent bung plug
  const ventBungGroup = new THREE.Group();
  ventBungGroup.position.set(-0.155, 0.882, -0.05);

  const ventCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.012, 16), rimMat);
  ventCollar.position.y = 0.006;
  ventBungGroup.add(ventCollar);

  const ventCap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.014, 6), bungMat);
  ventCap.position.y = 0.019;
  ventBungGroup.add(ventCap);

  group.add(ventBungGroup);

  // Small oil residue puddle ring around main bung
  const stainMat = new THREE.MeshStandardMaterial({
    color: 0x1b1610,
    metalness: 0.4,
    roughness: 0.25
  });
  const stain = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.002, 18), stainMat);
  stain.position.set(0.145, 0.883, 0.05);
  group.add(stain);

  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return group;
}
