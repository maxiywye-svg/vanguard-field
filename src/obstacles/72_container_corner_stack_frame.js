export function createObstacle(THREE, options = {}) {
  const W = 2.2;
  const H = 1.55;
  const D = 1.2;

  const group = new THREE.Group();
  group.name = 'container_corner_stack_frame';
  group.userData = {
    id: '72',
    slug: 'container_corner_stack_frame',
    name: 'Bastidor de Contenedor Flat-Rack',
    category: 'Puerto y Carga Marítima',
    coverType: 'mid',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makeHazardTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#d3a21a';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#1b1d20';
    for (let x = -64; x < 320; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 64);
      ctx.lineTo(x + 24, 64);
      ctx.lineTo(x + 56, 0);
      ctx.lineTo(x + 32, 0);
      ctx.closePath();
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(3, 1);
    return tex;
  }

  function makeWoodDeckTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#6c5844';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      const shade = (Math.random() - 0.5) * 18;
      ctx.fillStyle = 'rgb(' + (108 + shade) + ',' + (88 + shade * 0.8) + ',' + (68 + shade * 0.6) + ')';
      ctx.fillRect(0, y, 256, 30);
      ctx.fillStyle = 'rgba(30,22,15,0.45)';
      ctx.fillRect(0, y + 30, 256, 2);
    }
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = 'rgba(40,30,20,0.16)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 18 + Math.random() * 20, 1);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function addMesh(geometry, material) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  const hazardTex = options.noTextures ? null : makeHazardTexture();
  const woodTex = options.noTextures ? null : makeWoodDeckTexture();

  const blueSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1d4f7a,
    roughness: 0.48,
    metalness: 0.68
  });

  const darkBlueSteelMat = new THREE.MeshStandardMaterial({
    color: 0x143857,
    roughness: 0.56,
    metalness: 0.72
  });

  const cornerCastingMat = new THREE.MeshStandardMaterial({
    color: 0x3b4248,
    roughness: 0.45,
    metalness: 0.85
  });

  const cavityMat = new THREE.MeshStandardMaterial({
    color: 0x0d1013,
    roughness: 0.9,
    metalness: 0.2
  });

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x9aa2a8,
    roughness: 0.35,
    metalness: 0.9
  });

  const woodDeckMat = new THREE.MeshStandardMaterial({
    color: woodTex ? 0xffffff : 0x6c5844,
    map: woodTex || null,
    roughness: 0.9,
    metalness: 0.05
  });

  const hazardMat = new THREE.MeshStandardMaterial({
    color: hazardTex ? 0xffffff : 0xd3a21a,
    map: hazardTex || null,
    roughness: 0.65,
    metalness: 0.12
  });

  const deckH = 0.24;
  const cornerSize = 0.18;
  const wallDepth = 0.18;
  const wallZ = -D / 2 + wallDepth / 2;

  // Esquineros ISO fundidos (4 inferiores en la base + 2 superiores en cabecera)
  function createCornerCasting(x, y, z) {
    const casting = new THREE.Group();
    casting.position.set(x, y, z);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(cornerSize, cornerSize, cornerSize),
      cornerCastingMat
    );
    body.castShadow = true;
    body.receiveShadow = true;
    casting.add(body);

    const holeFront = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.05, 0.02),
      cavityMat
    );
    holeFront.position.set(0, 0, z >= 0 ? cornerSize / 2 - 0.005 : -cornerSize / 2 + 0.005);
    casting.add(holeFront);

    const holeSide = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.05, 0.085),
      cavityMat
    );
    holeSide.position.set(x >= 0 ? cornerSize / 2 - 0.005 : -cornerSize / 2 + 0.005, 0, 0);
    casting.add(holeSide);

    const holeTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.02, 0.095),
      cavityMat
    );
    holeTop.position.set(0, cornerSize / 2 - 0.005, 0);
    casting.add(holeTop);

    group.add(casting);
  }

  // 4 esquineros inferiores apoyados exactamente en Y=0
  createCornerCasting(-W / 2 + cornerSize / 2, cornerSize / 2, -D / 2 + cornerSize / 2);
  createCornerCasting(W / 2 - cornerSize / 2, cornerSize / 2, -D / 2 + cornerSize / 2);
  createCornerCasting(-W / 2 + cornerSize / 2, cornerSize / 2, D / 2 - cornerSize / 2);
  createCornerCasting(W / 2 - cornerSize / 2, cornerSize / 2, D / 2 - cornerSize / 2);

  // 2 esquineros superiores en la cabecera trasera
  createCornerCasting(-W / 2 + cornerSize / 2, H - cornerSize / 2, -D / 2 + cornerSize / 2);
  createCornerCasting(W / 2 - cornerSize / 2, H - cornerSize / 2, -D / 2 + cornerSize / 2);

  // Vigas laterales longitudinales de acero
  const sideBeamGeo = new THREE.BoxGeometry(0.14, deckH, D - cornerSize * 2);
  const leftBeam = addMesh(sideBeamGeo, blueSteelMat);
  leftBeam.position.set(-W / 2 + 0.07, deckH / 2, 0);
  const rightBeam = addMesh(sideBeamGeo, blueSteelMat);
  rightBeam.position.set(W / 2 - 0.07, deckH / 2, 0);

  // Larguero frontal con huecos para horquilla de montacargas
  const frontBeam = addMesh(new THREE.BoxGeometry(W - cornerSize * 2, deckH, 0.14), blueSteelMat);
  frontBeam.position.set(0, deckH / 2, D / 2 - 0.07);

  // Larguero trasero
  const rearBeam = addMesh(new THREE.BoxGeometry(W - cornerSize * 2, deckH, 0.14), blueSteelMat);
  rearBeam.position.set(0, deckH / 2, -D / 2 + 0.07);

  // Huecos de horquilla simulados (2 cavidades frontales + marcos)
  const pocketOffsets = [-0.48, 0.48];
  for (let i = 0; i < pocketOffsets.length; i++) {
    const px = pocketOffsets[i];
    const pocket = addMesh(new THREE.BoxGeometry(0.32, 0.11, 0.03), cavityMat);
    pocket.position.set(px, 0.1, D / 2 - 0.005);
    const pocketRear = addMesh(new THREE.BoxGeometry(0.32, 0.11, 0.03), cavityMat);
    pocketRear.position.set(px, 0.1, -D / 2 + 0.005);

    const frameTop = addMesh(new THREE.BoxGeometry(0.36, 0.025, 0.045), darkBlueSteelMat);
    frameTop.position.set(px, 0.165, D / 2 - 0.008);
    const frameBot = addMesh(new THREE.BoxGeometry(0.36, 0.025, 0.045), darkBlueSteelMat);
    frameBot.position.set(px, 0.035, D / 2 - 0.008);
  }

  // Plataforma interior de madera industrial
  const deck = addMesh(new THREE.BoxGeometry(W - 0.28, 0.08, D - 0.28), woodDeckMat);
  deck.position.set(0, deckH - 0.045, 0);

  // Travesanos inferiores visibles
  for (let i = -2; i <= 2; i++) {
    const rib = addMesh(new THREE.BoxGeometry(0.08, 0.1, D - 0.26), darkBlueSteelMat);
    rib.position.set(i * 0.38, 0.09, 0);
  }

  // Franja de precaucion en larguero frontal
  const stripe = addMesh(new THREE.BoxGeometry(W - cornerSize * 2 - 0.04, 0.04, 0.015), hazardMat);
  stripe.position.set(0, deckH - 0.03, D / 2 + 0.002);

  // Postes verticales de la cabecera ISO
  const postH = H - cornerSize * 2;
  const postGeo = new THREE.BoxGeometry(0.16, postH, wallDepth);
  const leftPost = addMesh(postGeo, blueSteelMat);
  leftPost.position.set(-W / 2 + 0.09, cornerSize + postH / 2, wallZ);
  const rightPost = addMesh(postGeo, blueSteelMat);
  rightPost.position.set(W / 2 - 0.09, cornerSize + postH / 2, wallZ);

  // Viga superior de la cabecera
  const topRail = addMesh(new THREE.BoxGeometry(W - cornerSize * 2, 0.16, wallDepth), blueSteelMat);
  topRail.position.set(0, H - 0.09, wallZ);

  // Panel corrugado de la cabecera
  const panelBack = addMesh(new THREE.BoxGeometry(W - 0.34, H - deckH - 0.18, 0.05), darkBlueSteelMat);
  panelBack.position.set(0, deckH + (H - deckH - 0.18) / 2, wallZ);

  const ribCount = 9;
  const usableW = W - 0.44;
  for (let i = 0; i < ribCount; i++) {
    const rx = -usableW / 2 + (usableW / (ribCount - 1)) * i;
    const rib = addMesh(new THREE.BoxGeometry(0.085, H - deckH - 0.24, 0.11), blueSteelMat);
    rib.position.set(rx, deckH + (H - deckH - 0.24) / 2 + 0.02, wallZ);
  }

  // Cartelas diagonales de refuerzo lateral (aportan volumen mid-cover)
  const braceLen = 0.62;
  const braceGeo = new THREE.BoxGeometry(0.075, braceLen, 0.075);
  const leftBrace = addMesh(braceGeo, darkBlueSteelMat);
  leftBrace.position.set(-W / 2 + 0.09, deckH + 0.22, -D / 2 + 0.34);
  leftBrace.rotation.x = Math.PI / 4;

  const rightBrace = addMesh(braceGeo, darkBlueSteelMat);
  rightBrace.position.set(W / 2 - 0.09, deckH + 0.22, -D / 2 + 0.34);
  rightBrace.rotation.x = Math.PI / 4;

  // Anillas de trinca (lashing D-rings) a lo largo de los bordes
  const ringGeo = new THREE.TorusGeometry(0.042, 0.011, 8, 16);
  const anchorGeo = new THREE.BoxGeometry(0.06, 0.04, 0.035);
  const ringX = [-0.72, -0.24, 0.24, 0.72];
  for (let i = 0; i < ringX.length; i++) {
    const anchorF = addMesh(anchorGeo, cornerCastingMat);
    anchorF.position.set(ringX[i], deckH + 0.01, D / 2 - 0.11);
    const ringF = addMesh(ringGeo, ringMat);
    ringF.position.set(ringX[i], deckH + 0.025, D / 2 - 0.09);
    ringF.rotation.x = Math.PI / 3;
  }

  // Anillas en postes verticales
  const postRingY = [0.55, 0.95, 1.25];
  for (let i = 0; i < postRingY.length; i++) {
    const y = postRingY[i];
    const rLeft = addMesh(ringGeo, ringMat);
    rLeft.position.set(-W / 2 + 0.09, y, wallZ + wallDepth / 2 + 0.015);
    rLeft.rotation.x = Math.PI / 2;

    const rRight = addMesh(ringGeo, ringMat);
    rRight.position.set(W / 2 - 0.09, y, wallZ + wallDepth / 2 + 0.015);
    rRight.rotation.x = Math.PI / 2;
  }

  return group;
}
