export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  const W = 0.62;
  const H = 0.92;
  const D = 0.62;

  group.name = 'explosive_red_barrel';
  group.userData = {
    id: '22',
    slug: 'explosive_red_barrel',
    name: 'Barril Inflamable Rojo',
    category: 'Barriles y Tanques',
    coverType: 'low',
    destructible: true,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makeWeatheredRedTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#8b1e1a';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle darkened vertical grime streaks
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * 512;
      const w = 2 + Math.random() * 6;
      ctx.fillStyle = `rgba(28, 12, 10, ${0.04 + Math.random() * 0.09})`;
      ctx.fillRect(x, 0, w, 512);
    }

    // Scuffs and rust speckles
    for (let i = 0; i < 240; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 1 + Math.random() * 6;
      ctx.fillStyle = Math.random() > 0.4 ? 'rgba(42, 22, 14, 0.22)' : 'rgba(135, 68, 28, 0.2)';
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

  function makeHazardBandTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // Industrial yellow band
    ctx.fillStyle = '#d9a51c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Diagonal black/yellow hazard borders
    ctx.fillStyle = '#1d1d20';
    ctx.fillRect(0, 0, canvas.width, 28);
    ctx.fillRect(0, canvas.height - 28, canvas.width, 28);

    ctx.fillStyle = '#d9a51c';
    for (let x = -32; x < canvas.width + 64; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 22, 0);
      ctx.lineTo(x + 4, 28);
      ctx.lineTo(x - 18, 28);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x, canvas.height - 28);
      ctx.lineTo(x + 22, canvas.height - 28);
      ctx.lineTo(x + 4, canvas.height);
      ctx.lineTo(x - 18, canvas.height);
      ctx.closePath();
      ctx.fill();
    }

    function drawFlameIcon(cx, cy, scale) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      // Diamond hazard border
      ctx.fillStyle = '#c8241d';
      ctx.strokeStyle = '#1a1a1c';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.lineTo(68, 0);
      ctx.lineTo(0, 68);
      ctx.lineTo(-68, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner flame silhouette (black + yellow highlight)
      ctx.fillStyle = '#161618';
      ctx.beginPath();
      ctx.moveTo(0, -44);
      ctx.bezierCurveTo(18, -22, 32, -8, 28, 16);
      ctx.bezierCurveTo(25, 32, 12, 42, 0, 42);
      ctx.bezierCurveTo(-12, 42, -25, 32, -28, 16);
      ctx.bezierCurveTo(-32, -6, -18, -18, -10, -24);
      ctx.bezierCurveTo(-12, -10, -4, -4, 0, -44);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f2c12e';
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.bezierCurveTo(9, -2, 15, 6, 13, 20);
      ctx.bezierCurveTo(11, 28, 6, 33, 0, 33);
      ctx.bezierCurveTo(-6, 33, -11, 28, -13, 20);
      ctx.bezierCurveTo(-15, 8, -7, 0, 0, -16);
      ctx.closePath();
      ctx.fill();

      // Base line under flame
      ctx.fillRect(-20, 42, 40, 6);
      ctx.restore();
    }

    const centers = [256, 768];
    for (const cx of centers) {
      drawFlameIcon(cx - 115, 128, 0.92);

      ctx.fillStyle = '#19191b';
      ctx.textAlign = 'left';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText('INFLAMABLE', cx - 32, 118);

      ctx.fillStyle = '#7e1714';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('PELIGRO  -  UN 1203', cx - 30, 156);

      ctx.fillStyle = '#19191b';
      ctx.font = 'bold 20px monospace';
      ctx.fillText('CLASE 3  EXPLOSIVO', cx - 30, 186);
    }

    // Light weathering on yellow band
    for (let i = 0; i < 140; i++) {
      ctx.fillStyle = `rgba(30, 22, 12, ${0.04 + Math.random() * 0.08})`;
      ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 4 + Math.random() * 24, 2 + Math.random() * 4);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  }

  const redBodyMat = new THREE.MeshStandardMaterial({
    map: makeWeatheredRedTexture(),
    metalness: 0.62,
    roughness: 0.48
  });

  const darkRimMat = new THREE.MeshStandardMaterial({
    color: 0x202226,
    metalness: 0.85,
    roughness: 0.4
  });

  const hazardBandMat = new THREE.MeshStandardMaterial({
    map: makeHazardBandTexture(),
    metalness: 0.25,
    roughness: 0.56
  });

  const capMetalMat = new THREE.MeshStandardMaterial({
    color: 0x62666b,
    metalness: 0.88,
    roughness: 0.32
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb5913c,
    metalness: 0.86,
    roughness: 0.32
  });

  // Lathe profile for classic FPS explosive drum
  const pts = [
    new THREE.Vector2(0.0, 0.02),
    new THREE.Vector2(0.275, 0.02),
    new THREE.Vector2(0.295, 0.0),
    new THREE.Vector2(0.308, 0.008),
    new THREE.Vector2(0.308, 0.03),
    new THREE.Vector2(0.293, 0.042),
    new THREE.Vector2(0.293, 0.272),
    new THREE.Vector2(0.303, 0.287),
    new THREE.Vector2(0.31, 0.306),
    new THREE.Vector2(0.303, 0.325),
    new THREE.Vector2(0.293, 0.34),
    new THREE.Vector2(0.293, 0.57),
    new THREE.Vector2(0.303, 0.585),
    new THREE.Vector2(0.31, 0.604),
    new THREE.Vector2(0.303, 0.623),
    new THREE.Vector2(0.293, 0.638),
    new THREE.Vector2(0.293, 0.882),
    new THREE.Vector2(0.308, 0.896),
    new THREE.Vector2(0.308, 0.914),
    new THREE.Vector2(0.296, 0.92),
    new THREE.Vector2(0.282, 0.912),
    new THREE.Vector2(0.274, 0.886),
    new THREE.Vector2(0.0, 0.886)
  ];

  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), redBodyMat);
  group.add(body);

  // Dark reinforced chimes (top & bottom rims)
  const chimeTop = new THREE.Mesh(new THREE.TorusGeometry(0.299, 0.012, 10, 40), darkRimMat);
  chimeTop.rotation.x = Math.PI / 2;
  chimeTop.position.y = 0.908;
  group.add(chimeTop);

  const chimeBot = new THREE.Mesh(new THREE.TorusGeometry(0.299, 0.012, 10, 40), darkRimMat);
  chimeBot.rotation.x = Math.PI / 2;
  chimeBot.position.y = 0.013;
  group.add(chimeBot);

  // Reinforced hoop dark accent strips
  for (const ry of [0.306, 0.604]) {
    const hoopRing = new THREE.Mesh(new THREE.TorusGeometry(0.304, 0.008, 8, 40), darkRimMat);
    hoopRing.rotation.x = Math.PI / 2;
    hoopRing.position.y = ry;
    group.add(hoopRing);
  }

  // Yellow hazard band with flame icon
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.295, 0.295, 0.21, 40, 1, true), hazardBandMat);
  band.position.y = 0.455;
  group.add(band);

  // Reinforced stamped top lid ribs
  for (let i = 0; i < 4; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.008, 0.018), darkRimMat);
    rib.position.y = 0.889;
    rib.rotation.y = (i * Math.PI) / 4;
    group.add(rib);
  }

  // Lock-ring clamp bolt on top rim
  const clampLug = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.044), capMetalMat);
  clampLug.position.set(0.312, 0.906, 0);
  group.add(clampLug);

  const clampBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.056, 8), brassMat);
  clampBolt.rotation.x = Math.PI / 2;
  clampBolt.position.set(0.318, 0.906, 0);
  group.add(clampBolt);

  // Main brass fuel bung & secondary steel vent bung
  const mainBung = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.018, 12), brassMat);
  mainBung.position.set(0.14, 0.895, 0.06);
  group.add(mainBung);

  const mainPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 6), darkRimMat);
  mainPlug.position.set(0.14, 0.908, 0.06);
  group.add(mainPlug);

  const ventBung = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.016, 10), capMetalMat);
  ventBung.position.set(-0.14, 0.894, -0.06);
  group.add(ventBung);

  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return group;
}
