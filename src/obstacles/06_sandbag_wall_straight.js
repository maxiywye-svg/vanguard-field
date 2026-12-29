export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  group.name = 'sandbag_wall_straight';

  const W = 2.4;
  const H = 1.0;
  const D = 0.65;

  group.userData = {
    id: '06',
    slug: 'sandbag_wall_straight',
    name: 'Muro Recto de Sacos de Arena',
    category: 'Defensas Militares',
    coverType: 'low',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  let seed = (options.seed !== undefined ? options.seed : 601) >>> 0;
  function rand() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function setShadow(obj) {
    obj.castShadow = true;
    obj.receiveShadow = true;
    return obj;
  }

  function makeBurlapTextures() {
    const size = 256;
    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = size;
    colorCanvas.height = size;
    const ctx = colorCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');

    ctx.fillStyle = '#9c8b6d';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 4) {
      const shade = Math.floor((rand() - 0.5) * 18);
      ctx.fillStyle = `rgb(${152 + shade}, ${134 + shade}, ${104 + shade})`;
      ctx.fillRect(0, y, size, 2);
      const bVal = 115 + Math.floor(rand() * 35);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(0, y, size, 2);
    }
    for (let x = 0; x < size; x += 4) {
      const shade = Math.floor((rand() - 0.5) * 18);
      ctx.fillStyle = `rgba(${138 + shade}, ${122 + shade}, ${92 + shade}, 0.58)`;
      ctx.fillRect(x, 0, 2, size);
      const bVal = 95 + Math.floor(rand() * 45);
      bCtx.fillStyle = `rgba(${bVal},${bVal},${bVal},0.55)`;
      bCtx.fillRect(x, 0, 2, size);
    }

    for (let i = 0; i < 42; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const r = 10 + rand() * 34;
      const grad = ctx.createRadialGradient(px, py, 2, px, py, r);
      const dark = rand() > 0.35;
      grad.addColorStop(0, dark ? 'rgba(72, 62, 46, 0.24)' : 'rgba(195, 180, 148, 0.16)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(px - r, py - r, r * 2, r * 2);
    }

    ctx.strokeStyle = 'rgba(74, 62, 46, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(0, size * 0.5);
    ctx.lineTo(size, size * 0.5);
    ctx.stroke();
    ctx.setLineDash([]);

    const colorTex = new THREE.CanvasTexture(colorCanvas);
    colorTex.wrapS = THREE.RepeatWrapping;
    colorTex.wrapT = THREE.RepeatWrapping;
    colorTex.repeat.set(1.5, 1.0);

    const bumpTex = new THREE.CanvasTexture(bumpCanvas);
    bumpTex.wrapS = THREE.RepeatWrapping;
    bumpTex.wrapT = THREE.RepeatWrapping;
    bumpTex.repeat.set(1.5, 1.0);

    return { colorTex, bumpTex };
  }

  function makeWoodTexture() {
    const w = 128;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#6f5136';
    ctx.fillRect(0, 0, w, h);

    for (let x = 0; x < w; x += 2) {
      const n = Math.floor(Math.sin(x * 0.27) * 14 + (rand() - 0.5) * 18);
      ctx.fillStyle = `rgb(${108 + n}, ${78 + Math.floor(n * 0.72)}, ${52 + Math.floor(n * 0.5)})`;
      ctx.fillRect(x, 0, 2, h);
    }
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = 'rgba(42, 28, 16, 0.22)';
      ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 20 + rand() * 70);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createPillowBagGeometry(length, height, depth, variant) {
    const geo = new THREE.BoxGeometry(length, height, depth, 10, 6, 6);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const nx = v.x / (length * 0.5);
      const ny = v.y / (height * 0.5);
      const nz = v.z / (depth * 0.5);

      const endPinch = Math.max(0.28, 1.0 - Math.pow(Math.abs(nx), 2.4) * 0.68);
      const sidePinch = Math.max(0.42, 1.0 - Math.pow(Math.abs(nz), 2.6) * 0.42);
      const belly = Math.cos(nx * Math.PI * 0.45) * Math.cos(nz * Math.PI * 0.42);

      let y = v.y * endPinch * sidePinch;
      if (ny < 0) {
        y *= 0.88;
      } else {
        y += belly * height * 0.11;
      }

      const seamFactor = 1.0 - Math.abs(ny) * 0.14;
      const z = v.z * (0.94 + Math.cos(nx * Math.PI * 0.48) * 0.12) * seamFactor;

      const crease = Math.sin(nx * 5.2 + variant * 1.9) * Math.cos(nz * 3.1 + variant) * 0.008;
      const x = v.x * (0.96 + (1.0 - ny * ny) * 0.05);

      pos.setXYZ(i, x, y + crease, z);
    }

    geo.computeVertexNormals();
    return geo;
  }

  const { colorTex: burlapTex, bumpTex: burlapBump } = makeBurlapTextures();
  const woodTex = makeWoodTexture();

  const bagMaterials = [
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: burlapTex,
      bumpMap: burlapBump,
      bumpScale: 0.018,
      roughness: 0.94,
      metalness: 0.02
    }),
    new THREE.MeshStandardMaterial({
      color: 0xd9cbb0,
      map: burlapTex,
      bumpMap: burlapBump,
      bumpScale: 0.018,
      roughness: 0.96,
      metalness: 0.02
    }),
    new THREE.MeshStandardMaterial({
      color: 0xc2b294,
      map: burlapTex,
      bumpMap: burlapBump,
      bumpScale: 0.02,
      roughness: 0.97,
      metalness: 0.02
    })
  ];

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xd2b89a,
    map: woodTex,
    roughness: 0.88,
    metalness: 0.04
  });

  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0x8b7350,
    roughness: 0.92,
    metalness: 0.02
  });

  const dirtMat = new THREE.MeshStandardMaterial({
    color: 0x6f614a,
    roughness: 0.98,
    metalness: 0.01
  });

  const bagVariants = [
    createPillowBagGeometry(0.56, 0.215, 0.30, 0),
    createPillowBagGeometry(0.55, 0.215, 0.295, 1),
    createPillowBagGeometry(0.57, 0.21, 0.305, 2),
    createPillowBagGeometry(0.54, 0.22, 0.29, 3)
  ];
  const halfBagGeo = createPillowBagGeometry(0.30, 0.215, 0.295, 4);

  const courses = 5;
  const courseHeight = 0.194;
  const wallLength = 2.32;

  for (let row = 0; row < courses; row++) {
    const yBase = 0.098 + row * courseHeight;
    const isStaggered = row % 2 === 1;
    const zOffsetPair = Math.max(0.115, 0.148 - row * 0.008);
    const zRows = row < 3 ? [-zOffsetPair, zOffsetPair] : [0];

    for (let rIdx = 0; rIdx < zRows.length; rIdx++) {
      const zCenter = zRows[rIdx];

      if (zRows.length === 1) {
        const cols = 4;
        const span = wallLength - 0.12;
        for (let col = 0; col < cols; col++) {
          const t = cols > 1 ? col / (cols - 1) - 0.5 : 0;
          const x = t * span + (rand() - 0.5) * 0.025;
          const geo = bagVariants[Math.floor(rand() * bagVariants.length)];
          const mat = bagMaterials[row === 0 ? 2 : Math.floor(rand() * 2)];
          const mesh = setShadow(new THREE.Mesh(geo, mat));
          mesh.scale.set(
            1.02 + (rand() - 0.5) * 0.06,
            0.96 + (rand() - 0.5) * 0.06,
            1.28 + (rand() - 0.5) * 0.08
          );
          mesh.position.set(x, yBase + (rand() - 0.5) * 0.01, zCenter + (rand() - 0.5) * 0.018);
          mesh.rotation.set(
            (rand() - 0.5) * 0.06,
            (rand() - 0.5) * 0.09,
            (rand() - 0.5) * 0.05
          );
          group.add(mesh);
        }
      } else if (!isStaggered) {
        const cols = 4;
        const step = 0.56;
        const startX = -((cols - 1) * step) * 0.5;
        for (let col = 0; col < cols; col++) {
          const geo = bagVariants[Math.floor(rand() * bagVariants.length)];
          const mat = bagMaterials[row === 0 ? 2 : Math.floor(rand() * bagMaterials.length)];
          const mesh = setShadow(new THREE.Mesh(geo, mat));
          mesh.scale.set(
            0.98 + (rand() - 0.5) * 0.06,
            0.97 + (rand() - 0.5) * 0.06,
            0.98 + (rand() - 0.5) * 0.07
          );
          mesh.position.set(
            startX + col * step + (rand() - 0.5) * 0.022,
            yBase + (rand() - 0.5) * 0.01,
            zCenter + (rand() - 0.5) * 0.016
          );
          mesh.rotation.set(
            (rand() - 0.5) * 0.05,
            (rand() - 0.5) * 0.08,
            (rand() - 0.5) * 0.045
          );
          group.add(mesh);
        }
      } else {
        const positions = [
          { x: -0.97, half: true },
          { x: -0.55, half: false },
          { x: 0.0, half: false },
          { x: 0.55, half: false },
          { x: 0.97, half: true }
        ];
        for (let i = 0; i < positions.length; i++) {
          const p = positions[i];
          const geo = p.half ? halfBagGeo : bagVariants[Math.floor(rand() * bagVariants.length)];
          const mat = bagMaterials[Math.floor(rand() * bagMaterials.length)];
          const mesh = setShadow(new THREE.Mesh(geo, mat));
          mesh.scale.set(
            0.99 + (rand() - 0.5) * 0.05,
            0.97 + (rand() - 0.5) * 0.06,
            0.99 + (rand() - 0.5) * 0.06
          );
          mesh.position.set(
            p.x + (rand() - 0.5) * 0.018,
            yBase + (rand() - 0.5) * 0.008,
            zCenter + (rand() - 0.5) * 0.015
          );
          mesh.rotation.set(
            (rand() - 0.5) * 0.05,
            (rand() - 0.5) * 0.07,
            (rand() - 0.5) * 0.04
          );
          group.add(mesh);
        }
      }
    }
  }

  const stakePositions = [-0.95, -0.32, 0.32, 0.95];
  const stakeHeight = 0.96;
  const stakeGeo = new THREE.CylinderGeometry(0.028, 0.033, stakeHeight, 7);
  const stakeCapGeo = new THREE.ConeGeometry(0.029, 0.065, 7);

  for (let i = 0; i < stakePositions.length; i++) {
    const sx = stakePositions[i];
    const stakeGroup = new THREE.Group();
    const shaft = setShadow(new THREE.Mesh(stakeGeo, woodMat));
    shaft.position.y = stakeHeight * 0.5;
    stakeGroup.add(shaft);

    const cap = setShadow(new THREE.Mesh(stakeCapGeo, woodMat));
    cap.position.y = stakeHeight + 0.032;
    stakeGroup.add(cap);

    stakeGroup.position.set(sx, 0, -0.285);
    stakeGroup.rotation.x = 0.045 + (rand() - 0.5) * 0.025;
    stakeGroup.rotation.z = (rand() - 0.5) * 0.035;
    group.add(stakeGroup);
  }

  const ropeYLevels = [0.36, 0.68];
  for (let l = 0; l < ropeYLevels.length; l++) {
    const ry = ropeYLevels[l];
    const pts = [];
    for (let i = 0; i < stakePositions.length; i++) {
      const sx = stakePositions[i];
      const sag = i < stakePositions.length - 1 ? 0.018 : 0;
      pts.push(new THREE.Vector3(sx, ry, -0.312));
      if (i < stakePositions.length - 1) {
        const midX = (sx + stakePositions[i + 1]) * 0.5;
        pts.push(new THREE.Vector3(midX, ry - sag, -0.295));
      }
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.0085, 6, false);
    const ropeMesh = setShadow(new THREE.Mesh(tubeGeo, ropeMat));
    group.add(ropeMesh);

    for (let i = 0; i < stakePositions.length; i++) {
      const knotGeo = new THREE.TorusGeometry(0.034, 0.0075, 6, 12);
      const knot = setShadow(new THREE.Mesh(knotGeo, ropeMat));
      knot.rotation.x = Math.PI * 0.5 + (rand() - 0.5) * 0.14;
      knot.position.set(stakePositions[i], ry, -0.27 + ry * 0.045);
      group.add(knot);
    }
  }

  [-1, 1].forEach((side) => {
    const xPos = side * 1.13;
    const pts = [
      new THREE.Vector3(side * 0.95, 0.58, -0.28),
      new THREE.Vector3(xPos + side * 0.04, 0.58, -0.14),
      new THREE.Vector3(xPos + side * 0.05, 0.56, 0.0),
      new THREE.Vector3(xPos + side * 0.02, 0.55, 0.18),
      new THREE.Vector3(side * 0.94, 0.55, 0.25)
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const tie = setShadow(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.0075, 6, false), ropeMat));
    group.add(tie);
  });

  const dirtSkirtGeo = new THREE.BoxGeometry(2.34, 0.045, 0.62, 12, 1, 4);
  const dPos = dirtSkirtGeo.attributes.position;
  for (let i = 0; i < dPos.count; i++) {
    const dx = dPos.getX(i);
    const dy = dPos.getY(i);
    const dz = dPos.getZ(i);
    if (dy > 0) {
      dPos.setY(i, dy * (0.45 + Math.abs(Math.sin(dx * 4.5 + dz * 5.0)) * 0.55));
    }
  }
  dirtSkirtGeo.computeVertexNormals();
  const dirtSkirt = setShadow(new THREE.Mesh(dirtSkirtGeo, dirtMat));
  dirtSkirt.position.set(0, 0.022, 0);
  group.add(dirtSkirt);

  const box = new THREE.Box3().setFromObject(group);
  group.position.y -= box.min.y;

  return group;
}
