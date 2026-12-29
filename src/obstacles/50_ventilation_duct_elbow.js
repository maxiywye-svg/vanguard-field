/**
 * 50_ventilation_duct_elbow.js
 * Ducto de Ventilación en Codo (~2.3 x 1.2 x 1.1 m)
 * Compatible estricto con Three.js r128.
 */

function createCanvasTexture(THREE, width, height, drawFn, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawFn(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.encoding = THREE.sRGBEncoding;
  texture.needsUpdate = true;
  return texture;
}

function setShadow(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createObstacle(THREE, options = {}) {
  const W = 2.3;
  const H = 1.2;
  const D = 1.1;

  const group = new THREE.Group();
  group.name = 'ventilation_duct_elbow';
  group.userData = {
    id: '50',
    slug: 'ventilation_duct_elbow',
    name: 'Ducto de Ventilación en Codo',
    category: 'Azotea y HVAC',
    coverType: 'low',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  // Textura procedural de chapa galvanizada con patron de pliegue en X
  const galvTex = createCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#aeb6bd';
    ctx.fillRect(0, 0, w, h);
    // Spangle metalico suave
    for (let i = 0; i < 2400; i++) {
      const v = 160 + Math.floor(Math.random() * 34);
      ctx.fillStyle = `rgba(${v},${v + 4},${v + 8},0.65)`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 4, 4);
    }
    // Nervaduras en cruz de refuerzo tipicas de ductos HVAC
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, h);
    ctx.moveTo(w, 0);
    ctx.lineTo(0, h);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(60,68,76,0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.lineTo(w, h + 3);
    ctx.moveTo(w, 3);
    ctx.lineTo(0, h + 3);
    ctx.stroke();
  }, 1, 1);

  // Materiales
  const matDuct = new THREE.MeshStandardMaterial({
    color: 0xbec6cc,
    map: galvTex || null,
    metalness: 0.72,
    roughness: 0.42
  });
  const matFlange = new THREE.MeshStandardMaterial({
    color: 0x5c656e,
    metalness: 0.8,
    roughness: 0.44
  });
  const matSupport = new THREE.MeshStandardMaterial({
    color: 0x3b4147,
    metalness: 0.74,
    roughness: 0.52
  });
  const matRubber = new THREE.MeshStandardMaterial({
    color: 0x202224,
    metalness: 0.08,
    roughness: 0.9
  });
  const matInterior = new THREE.MeshStandardMaterial({
    color: 0x1e2226,
    metalness: 0.25,
    roughness: 0.88
  });

  // Medidas internas del ducto rectangular
  const ductH = 0.68;
  const ductD = 0.78;
  const ductCenterY = 0.36 + ductH / 2; // apoyado sobre soportes de 0.36 m

  // Helper para crear una brida atornillada rectangular
  const makeFlange = (fh, fd) => {
    const fGroup = new THREE.Group();
    const lip = 0.055;
    const thick = 0.04;

    // 4 tiras del marco de brida
    const topBar = setShadow(new THREE.Mesh(new THREE.BoxGeometry(thick, lip, fd + lip * 2), matFlange));
    topBar.position.y = fh / 2 + lip / 2 - 0.005;
    fGroup.add(topBar);

    const botBar = topBar.clone();
    botBar.position.y = -fh / 2 - lip / 2 + 0.005;
    fGroup.add(botBar);

    const sideBarGeo = new THREE.BoxGeometry(thick, fh, lip);
    [-fd / 2 - lip / 2 + 0.005, fd / 2 + lip / 2 - 0.005].forEach((sz) => {
      const sb = setShadow(new THREE.Mesh(sideBarGeo, matFlange));
      sb.position.z = sz;
      fGroup.add(sb);
    });

    // Tornillos de la brida
    const boltGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.06, 6);
    boltGeo.rotateZ(Math.PI / 2);
    [-fh / 2 - 0.025, fh / 2 + 0.025].forEach((by) => {
      [-fd / 2 + 0.06, 0, fd / 2 - 0.06].forEach((bz) => {
        const bolt = setShadow(new THREE.Mesh(boltGeo, matSupport));
        bolt.position.set(0, by, bz);
        fGroup.add(bolt);
      });
    });
    return fGroup;
  };

  // 1) Tramo horizontal principal (X: -1.12 -> +0.42)
  const hLen = 1.54;
  const hCenterX = -0.35;
  const hSeg = setShadow(new THREE.Mesh(new THREE.BoxGeometry(hLen, ductH, ductD), matDuct));
  hSeg.position.set(hCenterX, ductCenterY, 0);
  group.add(hSeg);

  // Boca oscura en el extremo izquierdo
  const mouthLeft = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.03, ductH - 0.08, ductD - 0.08), matInterior));
  mouthLeft.position.set(-1.115, ductCenterY, 0);
  group.add(mouthLeft);

  // Bridas en el tramo horizontal
  [-1.1, -0.35, 0.4].forEach((fx) => {
    const fl = makeFlange(ductH, ductD);
    fl.position.set(fx, ductCenterY, 0);
    group.add(fl);
  });

  // 2) Codo en angulo de 90 grados (X: +0.42 -> +1.12, girando hacia +Y)
  const elbowShape = new THREE.Shape();
  // Perfil lateral en L redondeado
  elbowShape.moveTo(0.42, ductCenterY - ductH / 2);
  elbowShape.lineTo(1.12, ductCenterY - ductH / 2);
  elbowShape.quadraticCurveTo(1.14, ductCenterY - ductH / 2, 1.14, ductCenterY - ductH / 2 + 0.04);
  elbowShape.lineTo(1.14, H - 0.06);
  elbowShape.lineTo(0.42, H - 0.06);
  elbowShape.lineTo(0.42, ductCenterY + ductH / 2);
  elbowShape.closePath();

  const elbowGeo = new THREE.ExtrudeGeometry(elbowShape, {
    depth: ductD,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.012,
    bevelThickness: 0.012
  });
  elbowGeo.translate(0, 0, -ductD / 2);
  const elbowMesh = setShadow(new THREE.Mesh(elbowGeo, matDuct));
  group.add(elbowMesh);

  // Rejilla / boca superior del codo vertical (Y = H)
  const topFlange = makeFlange(0.72, ductD);
  topFlange.rotation.z = Math.PI / 2;
  topFlange.position.set(0.78, H - 0.04, 0);
  group.add(topFlange);

  const topMouth = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, ductD - 0.1), matInterior));
  topMouth.position.set(0.78, H - 0.025, 0);
  group.add(topMouth);

  // Lamas protectoras en la boca superior
  for (let i = -2; i <= 2; i++) {
    const slat = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.024, ductD - 0.1), matFlange));
    slat.position.set(0.78 + i * 0.11, H - 0.008, 0);
    slat.rotation.z = 0.45;
    group.add(slat);
  }

  // 3) Soportes metalicos de azotea con patines y almohadillas (Y: 0 -> 0.36)
  const buildSupport = (sx) => {
    const sGroup = new THREE.Group();
    const legH = ductCenterY - ductH / 2; // 0.36m
    const baseSpan = D - 0.08;

    // Patin inferior sobre zapatas de goma en Y=0
    const padGeo = new THREE.BoxGeometry(0.14, 0.03, 0.16);
    [-baseSpan / 2 + 0.08, baseSpan / 2 - 0.08].forEach((pz) => {
      const pad = setShadow(new THREE.Mesh(padGeo, matRubber));
      pad.position.set(sx, 0.015, pz);
      sGroup.add(pad);
    });

    const baseRail = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.055, baseSpan), matSupport));
    baseRail.position.set(sx, 0.055, 0);
    sGroup.add(baseRail);

    // Columnas verticales que abrazan el conducto
    [-ductD / 2 - 0.03, ductD / 2 + 0.03].forEach((lz) => {
      const leg = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.055, legH + 0.16, 0.055), matSupport));
      leg.position.set(sx, (legH + 0.16) / 2 + 0.04, lz);
      sGroup.add(leg);
    });

    // Travesano superior de apoyo del ducto
    const saddle = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, ductD + 0.12), matSupport));
    saddle.position.set(sx, legH - 0.022, 0);
    sGroup.add(saddle);

    return sGroup;
  };

  group.add(buildSupport(-0.78));
  group.add(buildSupport(0.05));
  group.add(buildSupport(0.84));

  // Refuerzo longitudinal entre soportes
  [-ductD / 2 - 0.03, ductD / 2 + 0.03].forEach((bz) => {
    const tie = setShadow(new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.035, 0.035), matSupport));
    tie.position.set(0.03, 0.18, bz);
    group.add(tie);
  });

  if (options && typeof options.rotationY === 'number') {
    group.rotation.y = options.rotationY;
  }

  return group;
}
