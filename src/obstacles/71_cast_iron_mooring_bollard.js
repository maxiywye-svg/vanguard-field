export function createObstacle(THREE, options = {}) {
  const W = 1.2;
  const H = 0.88;
  const D = 0.95;

  const group = new THREE.Group();
  group.name = 'cast_iron_mooring_bollard';
  group.userData = {
    id: '71',
    slug: 'cast_iron_mooring_bollard',
    name: 'Bita Portuaria de Hierro',
    category: 'Puerto y Carga Marítima',
    coverType: 'low',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makeConcreteTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#8b8d8e';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const v = 110 + Math.floor(Math.random() * 55);
      ctx.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 2) + ',0.35)';
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.strokeStyle = 'rgba(55,58,56,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, 248, 248);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeRopeTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#9c835d';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#6f5939';
    ctx.lineWidth = 5;
    for (let i = -128; i < 256; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 128);
      ctx.stroke();
    }
    ctx.strokeStyle = '#b99f76';
    ctx.lineWidth = 2;
    for (let i = -128; i < 256; i += 14) {
      ctx.beginPath();
      ctx.moveTo(i + 5, 0);
      ctx.lineTo(i + 133, 128);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 1);
    return tex;
  }

  function addMesh(geometry, material) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  const concreteTex = options.noTextures ? null : makeConcreteTexture();
  const ropeTex = options.noTextures ? null : makeRopeTexture();

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x909293,
    map: concreteTex || null,
    roughness: 0.92,
    metalness: 0.04
  });

  const castIronMat = new THREE.MeshStandardMaterial({
    color: 0x26292c,
    roughness: 0.62,
    metalness: 0.82
  });

  const rustAccentMat = new THREE.MeshStandardMaterial({
    color: 0x4f3526,
    roughness: 0.85,
    metalness: 0.38
  });

  const boltMat = new THREE.MeshStandardMaterial({
    color: 0x4a4e52,
    roughness: 0.48,
    metalness: 0.88
  });

  const ropeMat = new THREE.MeshStandardMaterial({
    color: ropeTex ? 0xffffff : 0x9c835d,
    map: ropeTex || null,
    roughness: 0.94,
    metalness: 0.02
  });

  const warningMat = new THREE.MeshStandardMaterial({
    color: 0xc99c22,
    roughness: 0.72,
    metalness: 0.1
  });

  // Losa de concreto del muelle (base apoyada en Y=0)
  const slabHeight = 0.18;
  const slab = addMesh(new THREE.BoxGeometry(W, slabHeight, D), concreteMat);
  slab.position.set(0, slabHeight / 2, 0);

  // Franja amarilla de seguridad en el borde frontal
  const stripe = addMesh(new THREE.BoxGeometry(W - 0.08, 0.025, 0.08), warningMat);
  stripe.position.set(0, slabHeight - 0.008, D / 2 - 0.07);

  // Placa base de hierro fundido con bisel
  const plateShape = new THREE.Shape();
  const pw = 0.98 / 2;
  const pd = 0.62 / 2;
  const cr = 0.14;
  plateShape.moveTo(-pw + cr, -pd);
  plateShape.lineTo(pw - cr, -pd);
  plateShape.quadraticCurveTo(pw, -pd, pw, -pd + cr);
  plateShape.lineTo(pw, pd - cr);
  plateShape.quadraticCurveTo(pw, pd, pw - cr, pd);
  plateShape.lineTo(-pw + cr, pd);
  plateShape.quadraticCurveTo(-pw, pd, -pw, pd - cr);
  plateShape.lineTo(-pw, -pd + cr);
  plateShape.quadraticCurveTo(-pw, -pd, -pw + cr, -pd);

  const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2
  });
  plateGeo.rotateX(-Math.PI / 2);
  const basePlate = addMesh(plateGeo, castIronMat);
  basePlate.position.set(0, slabHeight, 0);

  // Collar inferior oxidado leve
  const collar = addMesh(new THREE.BoxGeometry(0.82, 0.03, 0.44), rustAccentMat);
  collar.position.set(0, slabHeight + 0.09, 0);

  // Pernos hexagonales de anclaje
  const boltGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.045, 6);
  const washerGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.012, 12);
  const boltPositions = [
    [-0.39, -0.21], [0, -0.22], [0.39, -0.21],
    [-0.39, 0.21], [0, 0.22], [0.39, 0.21]
  ];
  for (let i = 0; i < boltPositions.length; i++) {
    const bx = boltPositions[i][0];
    const bz = boltPositions[i][1];
    const washer = addMesh(washerGeo, rustAccentMat);
    washer.position.set(bx, slabHeight + 0.095, bz);
    const bolt = addMesh(boltGeo, boltMat);
    bolt.position.set(bx, slabHeight + 0.12, bz);
  }

  // Perfil de cada bita (LatheGeometry)
  const bollardProfile = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.165, 0.06),
    new THREE.Vector2(0.132, 0.18),
    new THREE.Vector2(0.125, 0.34),
    new THREE.Vector2(0.138, 0.43),
    new THREE.Vector2(0.175, 0.5),
    new THREE.Vector2(0.188, 0.555),
    new THREE.Vector2(0.165, 0.59),
    new THREE.Vector2(0.11, 0.61),
    new THREE.Vector2(0.001, 0.615)
  ];
  const bollardGeo = new THREE.LatheGeometry(bollardProfile, 20);
  const postBaseY = slabHeight + 0.08;
  const postOffsets = [-0.26, 0.26];

  for (let i = 0; i < postOffsets.length; i++) {
    const post = addMesh(bollardGeo, castIronMat);
    post.position.set(postOffsets[i], postBaseY, 0);
  }

  // Nervio central de union entre ambas bitas
  const bridge = addMesh(new THREE.BoxGeometry(0.46, 0.16, 0.16), castIronMat);
  bridge.position.set(0, postBaseY + 0.08, 0);

  // Pasador/cuerno transversal sutil en la parte alta
  const hornGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.38, 10);
  hornGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < postOffsets.length; i++) {
    const horn = addMesh(hornGeo, castIronMat);
    horn.position.set(postOffsets[i], postBaseY + 0.47, 0);
  }

  // Cuerda gruesa enrollada en forma de ocho alrededor de la doble bita
  const figureEightPoints = [];
  const loops = 3;
  const segsPerLoop = 28;
  for (let l = 0; l < loops; l++) {
    const yBase = postBaseY + 0.17 + l * 0.068;
    for (let s = 0; s < segsPerLoop; s++) {
      const t = (s / segsPerLoop) * Math.PI * 2;
      const x = Math.sin(t) * 0.43;
      const z = Math.sin(t) * Math.cos(t) * 0.28 + Math.cos(t) * 0.085;
      const y = yBase + Math.sin(t * 2) * 0.008;
      figureEightPoints.push(new THREE.Vector3(x, y, z));
    }
  }
  const coilCurve = new THREE.CatmullRomCurve3(figureEightPoints, true);
  const coilGeo = new THREE.TubeGeometry(coilCurve, 120, 0.036, 10, true);
  addMesh(coilGeo, ropeMat);

  // Cabo suelto de la cuerda descansando sobre la losa
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.36, postBaseY + 0.18, 0.14),
    new THREE.Vector3(0.42, slabHeight + 0.12, 0.26),
    new THREE.Vector3(0.34, slabHeight + 0.04, 0.36),
    new THREE.Vector3(0.16, slabHeight + 0.036, 0.38),
    new THREE.Vector3(-0.08, slabHeight + 0.036, 0.34)
  ]);
  const tailGeo = new THREE.TubeGeometry(tailCurve, 28, 0.034, 8, false);
  addMesh(tailGeo, ropeMat);

  return group;
}
