function createSeededRandom(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createWallConcreteTextures(THREE, seed) {
  if (typeof document === 'undefined') return { map: null, bumpMap: null };
  const rand = createSeededRandom(seed);
  const size = 512;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#9b9a92';
  ctx.fillRect(0, 0, size, size);

  // Horizontal poured concrete lift lines
  for (let y = 128; y < size; y += 128) {
    ctx.fillStyle = 'rgba(62, 60, 56, 0.22)';
    ctx.fillRect(0, y - 2, size, 4);
  }

  // Subtle vertical grime streaks
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const w = 10 + rand() * 34;
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, `rgba(60, 58, 52, ${0.14 + rand() * 0.14})`);
    grad.addColorStop(0.55, 'rgba(60, 58, 52, 0.03)');
    grad.addColorStop(1, `rgba(55, 52, 44, ${0.18 + rand() * 0.18})`);
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, w, size);
  }

  // Aggregate noise
  for (let i = 0; i < 4500; i++) {
    const shade = 92 + Math.floor(rand() * 88);
    ctx.fillStyle = `rgba(${shade}, ${shade - 1}, ${shade - 5}, ${0.18 + rand() * 0.2})`;
    ctx.fillRect(rand() * size, rand() * size, 1.5, 1.5);
  }

  // Air holes
  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = `rgba(55, 54, 50, ${0.2 + rand() * 0.3})`;
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 1 + rand() * 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 4800; i++) {
    const v = 85 + Math.floor(rand() * 85);
    bCtx.fillStyle = `rgb(${v}, ${v}, ${v})`;
    bCtx.fillRect(rand() * size, rand() * size, 2, 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

function createStencilTexture(THREE, labelText) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 512, 256);

  // Subtle stencil frame
  ctx.strokeStyle = 'rgba(28, 30, 32, 0.72)';
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, 464, 208);

  // Hazard corner bar
  ctx.fillStyle = 'rgba(204, 152, 24, 0.82)';
  ctx.fillRect(36, 36, 440, 26);

  // Main stencil ID
  ctx.fillStyle = 'rgba(25, 27, 29, 0.84)';
  ctx.font = 'bold 124px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, 256, 146);

  // Tiny subtitle
  ctx.font = 'bold 20px monospace';
  ctx.fillStyle = 'rgba(40, 42, 44, 0.75)';
  ctx.fillText('BLAST WALL // SEC-03', 256, 208);

  // Stencil chipping / distressing
  const rand = createSeededRandom(3033);
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = `rgba(0,0,0,${0.18 + rand() * 0.45})`;
    ctx.fillRect(rand() * 512, rand() * 256, 2 + rand() * 6, 1 + rand() * 4);
  }
  ctx.globalCompositeOperation = 'source-over';

  return new THREE.CanvasTexture(canvas);
}

function enableShadows(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createObstacle(THREE, options = {}) {
  const W = 1.8;
  const H = 2.4;
  const D = 1.1;

  const group = new THREE.Group();
  group.name = 'concrete_t_wall';
  group.userData = {
    id: '03',
    slug: 'concrete_t_wall',
    name: 'Muro T Blast Wall',
    category: 'Barreras de Concreto',
    coverType: 'high',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  const { map: concreteMap, bumpMap: concreteBump } = createWallConcreteTextures(THREE, 3003);
  const stencilLabel = options.stencilText || 'T-03';
  const stencilMap = createStencilTexture(THREE, stencilLabel);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: options.color !== undefined ? options.color : 0xb3b1a8,
    map: concreteMap,
    bumpMap: concreteBump,
    bumpScale: 0.02,
    roughness: 0.93,
    metalness: 0.03
  });

  const darkRecessMat = new THREE.MeshStandardMaterial({
    color: 0x3f403c,
    roughness: 0.96,
    metalness: 0.05
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x565c62,
    roughness: 0.44,
    metalness: 0.86
  });

  const stencilMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: stencilMap,
    transparent: true,
    roughness: 0.9,
    metalness: 0.05,
    depthWrite: false
  });

  // Inverted T cross-section extruded along X
  const bevel = 0.015;
  const bevelThickness = 0.022;
  const halfFoot = D / 2 - bevel;
  const footEdgeH = 0.19;
  const haunchH = 0.38;
  const stemBaseHalf = 0.19;
  const stemTopHalf = 0.12 - bevel;
  const topH = H - bevel;

  const shape = new THREE.Shape();
  shape.moveTo(-halfFoot, bevel);
  shape.lineTo(halfFoot, bevel);
  shape.lineTo(halfFoot, footEdgeH);
  shape.lineTo(stemBaseHalf, haunchH);
  shape.lineTo(stemTopHalf, topH);
  shape.lineTo(-stemTopHalf, topH);
  shape.lineTo(-stemBaseHalf, haunchH);
  shape.lineTo(-halfFoot, footEdgeH);
  shape.closePath();

  const extrudeLen = W - bevelThickness * 2;
  const bodyGeo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeLen,
    bevelEnabled: true,
    bevelThickness: bevelThickness,
    bevelSize: bevel,
    bevelSegments: 2
  });
  bodyGeo.translate(0, 0, -extrudeLen / 2);
  bodyGeo.rotateY(Math.PI / 2);
  bodyGeo.computeBoundingBox();
  bodyGeo.translate(0, -bodyGeo.boundingBox.min.y, 0);

  const wallMesh = enableShadows(new THREE.Mesh(bodyGeo, concreteMat));
  wallMesh.name = 't_wall_body';
  group.add(wallMesh);

  // Triangular reinforcement buttress ribs on front and back
  const ribShape = new THREE.Shape();
  ribShape.moveTo(0, 0);
  ribShape.lineTo(0.32, 0);
  ribShape.lineTo(0.0, 0.72);
  ribShape.closePath();

  const ribThickness = 0.095;
  const ribGeo = new THREE.ExtrudeGeometry(ribShape, {
    depth: ribThickness,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 1
  });
  ribGeo.translate(0, 0, -ribThickness / 2);

  const ribPositionsX = [-0.62, 0, 0.62];
  for (let i = 0; i < ribPositionsX.length; i++) {
    const rx = ribPositionsX[i];

    const ribFront = enableShadows(new THREE.Mesh(ribGeo, concreteMat));
    ribFront.rotation.y = -Math.PI / 2;
    ribFront.position.set(rx, 0.19, 0.18);
    group.add(ribFront);

    const ribBack = enableShadows(new THREE.Mesh(ribGeo, concreteMat));
    ribBack.rotation.y = Math.PI / 2;
    ribBack.position.set(rx, 0.19, -0.18);
    group.add(ribBack);
  }

  // Formwork tie-holes grid on front and back wall stem
  const tieHoleGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.018, 10);
  tieHoleGeo.rotateX(Math.PI / 2);
  const holeCols = [-0.58, 0, 0.58];
  const holeRows = [0.95, 1.5, 2.02];

  for (let r = 0; r < holeRows.length; r++) {
    const hy = holeRows[r];
    const t = (hy - haunchH) / (H - haunchH);
    const hz = stemBaseHalf + (stemTopHalf + bevel - stemBaseHalf) * t;
    for (let c = 0; c < holeCols.length; c++) {
      const hx = holeCols[c];
      for (const face of [-1, 1]) {
        const hole = enableShadows(new THREE.Mesh(tieHoleGeo, darkRecessMat));
        hole.position.set(hx, hy, face * (hz + 0.004));
        group.add(hole);
      }
    }
  }

  // Stencil ID decal plates on front and back
  const wallSlopeAngle = Math.atan2(stemBaseHalf - (stemTopHalf + bevel), H - haunchH);
  const decalY = 1.72;
  const decalT = (decalY - haunchH) / (H - haunchH);
  const decalZ = stemBaseHalf + (stemTopHalf + bevel - stemBaseHalf) * decalT + 0.018;
  const decalGeo = new THREE.PlaneGeometry(0.86, 0.43);

  for (const face of [-1, 1]) {
    const decal = enableShadows(new THREE.Mesh(decalGeo, stencilMat));
    decal.position.set(0, decalY, face * decalZ);
    decal.rotation.y = face === 1 ? 0 : Math.PI;
    decal.rotation.x = face * (-wallSlopeAngle);
    group.add(decal);
  }

  // Top steel lifting lugs / eyes
  const basePlateGeo = new THREE.BoxGeometry(0.16, 0.018, 0.14);
  const lugGeo = new THREE.BoxGeometry(0.022, 0.09, 0.09);
  const ringGeo = new THREE.TorusGeometry(0.042, 0.011, 8, 16, Math.PI);
  const boltGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.022, 6);

  for (const lx of [-0.55, 0.55]) {
    const plate = enableShadows(new THREE.Mesh(basePlateGeo, steelMat));
    plate.position.set(lx, H + 0.004, 0);
    group.add(plate);

    const lug = enableShadows(new THREE.Mesh(lugGeo, steelMat));
    lug.position.set(lx, H + 0.052, 0);
    group.add(lug);

    const ring = enableShadows(new THREE.Mesh(ringGeo, steelMat));
    ring.position.set(lx, H + 0.012, 0);
    ring.rotation.y = Math.PI / 2;
    group.add(ring);

    for (const bx of [-0.055, 0.055]) {
      for (const bz of [-0.045, 0.045]) {
        const bolt = enableShadows(new THREE.Mesh(boltGeo, steelMat));
        bolt.position.set(lx + bx, H + 0.014, bz);
        group.add(bolt);
      }
    }
  }

  // Base flange anchor plates with bolts along outer foot edge
  const footPlateGeo = new THREE.BoxGeometry(0.14, 0.016, 0.12);
  for (const ax of [-0.62, 0.62]) {
    for (const face of [-1, 1]) {
      const fp = enableShadows(new THREE.Mesh(footPlateGeo, steelMat));
      fp.position.set(ax, 0.195, face * (halfFoot - 0.07));
      fp.rotation.x = face * 0.48;
      group.add(fp);

      const ab = enableShadows(new THREE.Mesh(boltGeo, steelMat));
      ab.position.set(ax, 0.205, face * (halfFoot - 0.07));
      ab.rotation.x = face * 0.48;
      group.add(ab);
    }
  }

  return group;
}
