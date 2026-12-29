export function createObstacle(THREE, options = {}) {
  const W = 1.8;
  const H = 1.05;
  const D = 0.75;

  const group = new THREE.Group();
  group.name = 'dock_rubber_fender_block';
  group.userData = {
    id: '73',
    slug: 'dock_rubber_fender_block',
    name: 'Defensa Portuaria de Caucho',
    category: 'Puerto y Carga Marítima',
    coverType: 'low',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makeRubberTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#1f2124';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3500; i++) {
      const v = 22 + Math.floor(Math.random() * 24);
      ctx.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 2) + ',0.35)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
    }
    ctx.strokeStyle = 'rgba(65,68,72,0.22)';
    ctx.lineWidth = 3;
    for (let y = 16; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeGalvanizedTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#8b9299';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      const v = 115 + Math.floor(Math.random() * 55);
      ctx.fillStyle = 'rgba(' + v + ',' + (v + 3) + ',' + (v + 7) + ',0.28)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 14, 4 + Math.random() * 10);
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

  const rubberTex = options.noTextures ? null : makeRubberTexture();
  const galvTex = options.noTextures ? null : makeGalvanizedTexture();

  const rubberMat = new THREE.MeshStandardMaterial({
    color: rubberTex ? 0xffffff : 0x1e2022,
    map: rubberTex || null,
    roughness: 0.86,
    metalness: 0.08
  });

  const rubberScuffMat = new THREE.MeshStandardMaterial({
    color: 0x333538,
    roughness: 0.92,
    metalness: 0.05
  });

  const galvMat = new THREE.MeshStandardMaterial({
    color: galvTex ? 0xffffff : 0x8f969d,
    map: galvTex || null,
    roughness: 0.42,
    metalness: 0.84
  });

  const boltMat = new THREE.MeshStandardMaterial({
    color: 0x5d646b,
    roughness: 0.38,
    metalness: 0.9
  });

  const chainMat = new THREE.MeshStandardMaterial({
    color: 0x6f757b,
    roughness: 0.48,
    metalness: 0.88
  });

  // Base inferior de acero galvanizado apoyada exactamente en Y=0
  const baseH = 0.08;
  const basePlinth = addMesh(new THREE.BoxGeometry(W, baseH, D), galvMat);
  basePlinth.position.set(0, baseH / 2, 0);

  // Placa trasera vertical galvanizada de montaje
  const backPlateD = 0.07;
  const backPlateZ = -D / 2 + backPlateD / 2;
  const backPlate = addMesh(new THREE.BoxGeometry(W - 0.06, H - baseH, backPlateD), galvMat);
  backPlate.position.set(0, baseH + (H - baseH) / 2, backPlateZ);

  // Cartelas triangulares de soporte en los costados
  const gussetShape = new THREE.Shape();
  gussetShape.moveTo(0, 0);
  gussetShape.lineTo(0.28, 0);
  gussetShape.lineTo(0, 0.36);
  gussetShape.closePath();
  const gussetGeo = new THREE.ExtrudeGeometry(gussetShape, {
    depth: 0.035,
    bevelEnabled: false
  });
  gussetGeo.rotateY(-Math.PI / 2);

  const gLeft = addMesh(gussetGeo, galvMat);
  gLeft.position.set(-W / 2 + 0.14, baseH, backPlateZ + backPlateD / 2);
  const gRight = addMesh(gussetGeo, galvMat);
  gRight.position.set(W / 2 - 0.1, baseH, backPlateZ + backPlateD / 2);

  // Defensa arqueada de caucho negro pesado (perfil en arco / trapecio curvo extruido)
  const archShape = new THREE.Shape();
  const outerW = 1.48;
  const archH = 0.84;
  const legW = 0.28;

  archShape.moveTo(-outerW / 2, 0);
  archShape.lineTo(-outerW / 2 + legW, 0);
  archShape.lineTo(-outerW / 2 + legW + 0.12, archH * 0.62);
  archShape.quadraticCurveTo(0, archH * 0.86, outerW / 2 - legW - 0.12, archH * 0.62);
  archShape.lineTo(outerW / 2 - legW, 0);
  archShape.lineTo(outerW / 2, 0);
  archShape.lineTo(outerW / 2 - 0.08, archH * 0.68);
  archShape.quadraticCurveTo(0, archH * 1.18, -outerW / 2 + 0.08, archH * 0.68);
  archShape.closePath();

  const archDepth = 0.56;
  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: archDepth,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2
  });
  const archMesh = addMesh(archGeo, rubberMat);
  archMesh.position.set(0, baseH, backPlateZ + backPlateD / 2 + 0.02);

  // Bloque central de amortiguacion / almohadilla frontal de caucho
  const padGeo = new THREE.BoxGeometry(0.96, 0.34, 0.12);
  const pad = addMesh(padGeo, rubberScuffMat);
  pad.position.set(0, H - 0.26, D / 2 - 0.085);

  // Costillas laterales protectoras en el arco
  for (let i = -2; i <= 2; i++) {
    const rib = addMesh(new THREE.BoxGeometry(0.055, 0.28, 0.03), rubberMat);
    rib.position.set(i * 0.19, H - 0.26, D / 2 - 0.02);
  }

  // Bridas de acero para fijacion de las patas del caucho
  const flangeGeo = new THREE.BoxGeometry(0.32, 0.04, archDepth + 0.06);
  const flangeLeft = addMesh(flangeGeo, galvMat);
  flangeLeft.position.set(-outerW / 2 + legW / 2, baseH + 0.02, backPlateZ + backPlateD / 2 + archDepth / 2 + 0.02);
  const flangeRight = addMesh(flangeGeo, galvMat);
  flangeRight.position.set(outerW / 2 - legW / 2, baseH + 0.02, backPlateZ + backPlateD / 2 + archDepth / 2 + 0.02);

  // Pernos hexagonales en la placa trasera y base
  const hexBoltGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.04, 6);
  hexBoltGeo.rotateX(Math.PI / 2);
  const backBoltXs = [-0.74, -0.37, 0, 0.37, 0.74];
  const backBoltYs = [0.24, 0.92];
  for (let yi = 0; yi < backBoltYs.length; yi++) {
    for (let xi = 0; xi < backBoltXs.length; xi++) {
      const bolt = addMesh(hexBoltGeo, boltMat);
      bolt.position.set(backBoltXs[xi], backBoltYs[yi], backPlateZ + backPlateD / 2 + 0.012);
    }
  }

  const baseBoltGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.04, 6);
  const baseBoltCoords = [
    [-0.78, 0.22], [-0.46, 0.22], [0.46, 0.22], [0.78, 0.22],
    [-0.78, -0.14], [0.78, -0.14]
  ];
  for (let i = 0; i < baseBoltCoords.length; i++) {
    const b = addMesh(baseBoltGeo, boltMat);
    b.position.set(baseBoltCoords[i][0], baseH + 0.028, baseBoltCoords[i][1]);
  }

  // Cadenas galvanizadas de retencion a ambos lados
  const linkGeo = new THREE.TorusGeometry(0.036, 0.01, 6, 12);
  const shackleGeo = new THREE.TorusGeometry(0.045, 0.012, 6, 12);
  const sides = [-1, 1];
  for (let s = 0; s < sides.length; s++) {
    const dir = sides[s];
    const shackle = addMesh(shackleGeo, boltMat);
    shackle.position.set(dir * 0.78, 0.76, backPlateZ + backPlateD / 2 + 0.03);
    shackle.rotation.y = Math.PI / 2;

    const chainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(dir * 0.78, 0.73, backPlateZ + backPlateD / 2 + 0.04),
      new THREE.Vector3(dir * 0.74, 0.56, 0.05),
      new THREE.Vector3(dir * 0.64, 0.44, 0.19),
      new THREE.Vector3(dir * 0.52, 0.54, 0.28)
    ]);
    const linkCount = 9;
    for (let i = 0; i < linkCount; i++) {
      const t = i / (linkCount - 1);
      const pt = chainCurve.getPoint(t);
      const link = addMesh(linkGeo, chainMat);
      link.position.copy(pt);
      if (i % 2 === 0) {
        link.rotation.y = Math.PI / 2;
      } else {
        link.rotation.x = Math.PI / 6;
      }
    }
  }

  return group;
}
