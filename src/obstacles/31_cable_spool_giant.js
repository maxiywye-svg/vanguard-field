function createCanvasTexture(THREE, width, height, drawFn) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function addShadowMesh(parent, geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function createObstacle(THREE, options = {}) {
  const W = 1.4;
  const H = 1.45;
  const D = 1.0;

  const group = new THREE.Group();
  group.name = 'cable_spool_giant';
  group.userData = {
    id: '31',
    slug: 'cable_spool_giant',
    name: 'Bobina Gigante de Cable',
    category: 'Estructuras Industriales',
    coverType: 'mid',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  // Textura procedural para pestañas circulares de madera industrial
  const woodFlangeTex = createCanvasTexture(THREE, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#9f7848';
    ctx.fillRect(0, 0, w, h);

    const planks = 9;
    const ph = h / planks;
    for (let i = 0; i < planks; i++) {
      const shade = ((i * 37) % 24) - 12;
      const r = 160 + shade;
      const g = 120 + Math.round(shade * 0.8);
      const b = 72 + Math.round(shade * 0.55);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(0, i * ph, w, ph);

      for (let v = 0; v < 26; v++) {
        ctx.fillStyle = v % 2 === 0 ? 'rgba(65,42,18,0.12)' : 'rgba(220,185,130,0.09)';
        const vy = i * ph + ((v * 11) % ph);
        ctx.fillRect(0, vy, w, 1.5);
      }

      ctx.fillStyle = 'rgba(42,27,12,0.58)';
      ctx.fillRect(0, i * ph, w, 3);
    }

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.fillStyle = 'rgba(28,28,28,0.72)';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('15 kV - AC', 0, -135);
    ctx.font = 'bold 20px monospace';
    ctx.fillText('PESO 840 KG', 0, 150);
    ctx.restore();
  });

  // Textura procedural para cable negro acorazado enrollado
  const cableTex = createCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#181a1d';
    ctx.fillRect(0, 0, w, h);
    const lines = 28;
    const step = w / lines;
    for (let i = 0; i < lines; i++) {
      const x = i * step;
      const grad = ctx.createLinearGradient(x, 0, x + step, 0);
      grad.addColorStop(0.0, '#0c0d0f');
      grad.addColorStop(0.35, '#2b2f35');
      grad.addColorStop(0.55, '#3b4048');
      grad.addColorStop(0.85, '#191b1f');
      grad.addColorStop(1.0, '#0c0d0f');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, step, h);
    }
  });

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xb08a5a,
    map: woodFlangeTex || null,
    metalness: 0.04,
    roughness: 0.88
  });

  const chockWoodMat = new THREE.MeshStandardMaterial({
    color: 0x87643b,
    metalness: 0.03,
    roughness: 0.92
  });

  const steelBandMat = new THREE.MeshStandardMaterial({
    color: 0x5d646b,
    metalness: 0.8,
    roughness: 0.38
  });

  const boltMat = new THREE.MeshStandardMaterial({
    color: 0x8c939a,
    metalness: 0.88,
    roughness: 0.3
  });

  const cableMat = new THREE.MeshStandardMaterial({
    color: 0x202328,
    map: cableTex || null,
    metalness: 0.22,
    roughness: 0.56
  });

  const darkCoreMat = new THREE.MeshStandardMaterial({
    color: 0x17191c,
    metalness: 0.3,
    roughness: 0.7
  });

  const flangeR = 0.70;
  const flangeThick = 0.088;
  const spoolDepth = 0.92;
  const centerY = flangeR;
  const flangeZOffset = spoolDepth / 2 - flangeThick / 2;

  const flangeGeo = new THREE.CylinderGeometry(flangeR, flangeR, flangeThick, 32);
  addShadowMesh(group, flangeGeo, woodMat, 0, centerY, flangeZOffset, Math.PI / 2, 0, 0);
  addShadowMesh(group, flangeGeo, woodMat, 0, centerY, -flangeZOffset, Math.PI / 2, 0, 0);

  const rimGeo = new THREE.CylinderGeometry(flangeR + 0.004, flangeR + 0.004, flangeThick * 0.92, 32, 1, true);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x4f555c,
    metalness: 0.82,
    roughness: 0.4,
    side: THREE.DoubleSide
  });
  addShadowMesh(group, rimGeo, rimMat, 0, centerY, flangeZOffset, Math.PI / 2, 0, 0);
  addShadowMesh(group, rimGeo, rimMat, 0, centerY, -flangeZOffset, Math.PI / 2, 0, 0);

  const coreLen = spoolDepth - flangeThick * 2 + 0.01;
  const coreR = 0.56;
  const coreGeo = new THREE.CylinderGeometry(coreR, coreR, coreLen, 28);
  addShadowMesh(group, coreGeo, cableMat, 0, centerY, 0, Math.PI / 2, 0, 0);

  const strandR = 0.022;
  const torusGeo = new THREE.TorusGeometry(coreR + 0.004, strandR, 8, 28);
  const strands = 14;
  for (let i = 0; i < strands; i++) {
    const t = i / (strands - 1);
    const z = (t - 0.5) * (coreLen - strandR * 2.2);
    addShadowMesh(group, torusGeo, cableMat, 0, centerY, z);
  }

  const hubPlateGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.024, 16);
  const axleCollarGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.056, 16);
  const boreHoleGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.064, 16);
  const washerGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.008, 10);
  const hexBoltGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.022, 6);

  [-1, 1].forEach((side) => {
    const outerZ = side * (spoolDepth / 2);

    addShadowMesh(group, hubPlateGeo, steelBandMat, 0, centerY, outerZ + side * 0.01, Math.PI / 2, 0, 0);
    addShadowMesh(group, axleCollarGeo, steelBandMat, 0, centerY, outerZ + side * 0.022, Math.PI / 2, 0, 0);
    addShadowMesh(group, boreHoleGeo, darkCoreMat, 0, centerY, outerZ + side * 0.025, Math.PI / 2, 0, 0);

    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const bx = Math.cos(ang) * 0.125;
      const by = centerY + Math.sin(ang) * 0.125;
      addShadowMesh(group, washerGeo, steelBandMat, bx, by, outerZ + side * 0.024, Math.PI / 2, 0, 0);
      addShadowMesh(group, hexBoltGeo, boltMat, bx, by, outerZ + side * 0.032, Math.PI / 2, 0, 0);
    }

    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const bx = Math.cos(ang) * 0.44;
      const by = centerY + Math.sin(ang) * 0.44;
      addShadowMesh(group, washerGeo, steelBandMat, bx, by, outerZ + side * 0.004, Math.PI / 2, 0, 0);
      addShadowMesh(group, hexBoltGeo, boltMat, bx, by, outerZ + side * 0.013, Math.PI / 2, 0, 0);
    }
  });

  const tailGeo = new THREE.CylinderGeometry(0.020, 0.020, 0.42, 8);
  addShadowMesh(group, tailGeo, cableMat, 0.34, 0.16, spoolDepth / 2 - 0.18, Math.PI / 3.2, 0, -0.35);

  const strapGeo = new THREE.BoxGeometry(0.06, 0.024, 0.018);
  addShadowMesh(group, strapGeo, steelBandMat, 0.27, 0.25, spoolDepth / 2 + 0.006, 0, 0, -0.35);

  const chockShape = new THREE.Shape();
  chockShape.moveTo(0, 0);
  chockShape.lineTo(0.24, 0);
  chockShape.lineTo(0.24, 0.18);
  chockShape.lineTo(0.03, 0.045);
  chockShape.lineTo(0, 0.018);
  chockShape.closePath();

  const chockGeo = new THREE.ExtrudeGeometry(chockShape, {
    depth: 0.96,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2
  });
  chockGeo.translate(0, 0, -0.48);

  const leftChock = addShadowMesh(group, chockGeo, chockWoodMat, -0.69, 0, 0);
  leftChock.position.y = 0;

  const rightChock = addShadowMesh(group, chockGeo, chockWoodMat, 0.69, 0, 0, 0, Math.PI, 0);
  rightChock.position.y = 0;

  return group;
}
