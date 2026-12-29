export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  group.name = 'sandbag_bunker_l';

  const W = 2.2;
  const H = 1.15;
  const D = 2.0;

  group.userData = {
    id: '07',
    slug: 'sandbag_bunker_l',
    name: 'Puesto en L de Sacos',
    category: 'Defensas Militares',
    coverType: 'mid',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  let seed = (options.seed !== undefined ? options.seed : 702) >>> 0;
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

    ctx.fillStyle = '#978566';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 4) {
      const s = Math.floor((rand() - 0.5) * 20);
      ctx.fillStyle = `rgb(${148 + s}, ${130 + s}, ${100 + s})`;
      ctx.fillRect(0, y, size, 2);
      const bv = 110 + Math.floor(rand() * 38);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(0, y, size, 2);
    }
    for (let x = 0; x < size; x += 4) {
      const s = Math.floor((rand() - 0.5) * 20);
      ctx.fillStyle = `rgba(${134 + s}, ${118 + s}, ${88 + s}, 0.56)`;
      ctx.fillRect(x, 0, 2, size);
      const bv = 92 + Math.floor(rand() * 44);
      bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.55)`;
      bCtx.fillRect(x, 0, 2, size);
    }
    for (let i = 0; i < 36; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const r = 12 + rand() * 32;
      const grad = ctx.createRadialGradient(px, py, 2, px, py, r);
      grad.addColorStop(0, rand() > 0.3 ? 'rgba(65, 56, 42, 0.25)' : 'rgba(190, 175, 142, 0.16)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(px - r, py - r, r * 2, r * 2);
    }

    const colorTex = new THREE.CanvasTexture(colorCanvas);
    colorTex.wrapS = THREE.RepeatWrapping;
    colorTex.wrapT = THREE.RepeatWrapping;
    colorTex.repeat.set(1.4, 1.0);

    const bumpTex = new THREE.CanvasTexture(bumpCanvas);
    bumpTex.wrapS = THREE.RepeatWrapping;
    bumpTex.wrapT = THREE.RepeatWrapping;
    bumpTex.repeat.set(1.4, 1.0);

    return { colorTex, bumpTex };
  }

  function makeWoodTexture() {
    const w = 128;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#6d5037';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 2) {
      const n = Math.floor(Math.sin(x * 0.3) * 14 + (rand() - 0.5) * 16);
      ctx.fillStyle = `rgb(${106 + n}, ${78 + Math.floor(n * 0.7)}, ${52 + Math.floor(n * 0.5)})`;
      ctx.fillRect(x, 0, 2, h);
    }
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = 'rgba(38, 25, 14, 0.24)';
      ctx.fillRect(rand() * w, rand() * h, 1.5, 18 + rand() * 65);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createBagGeometry(len, h, dep, variant) {
    const geo = new THREE.BoxGeometry(len, h, dep, 9, 5, 5);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const nx = v.x / (len * 0.5);
      const ny = v.y / (h * 0.5);
      const nz = v.z / (dep * 0.5);

      const endPinch = Math.max(0.32, 1.0 - Math.pow(Math.abs(nx), 2.3) * 0.62);
      const sidePinch = Math.max(0.46, 1.0 - Math.pow(Math.abs(nz), 2.5) * 0.38);
      const belly = Math.cos(nx * Math.PI * 0.44) * Math.cos(nz * Math.PI * 0.42);

      let y = v.y * endPinch * sidePinch;
      if (ny < 0) y *= 0.88;
      else y += belly * h * 0.1;

      const z = v.z * (0.94 + Math.cos(nx * Math.PI * 0.46) * 0.11) * (1.0 - Math.abs(ny) * 0.13);
      const x = v.x * (0.97 + (1.0 - ny * ny) * 0.04);
      const ripple = Math.sin(nx * 4.8 + variant * 2.1) * 0.007;

      pos.setXYZ(i, x, y + ripple, z);
    }

    geo.computeVertexNormals();
    return geo;
  }

  const { colorTex: burlapTex, bumpTex: burlapBump } = makeBurlapTextures();
  const woodTex = makeWoodTexture();

  const bagMats = [
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: burlapTex, bumpMap: burlapBump, bumpScale: 0.017, roughness: 0.94, metalness: 0.02 }),
    new THREE.MeshStandardMaterial({ color: 0xd8cab0, map: burlapTex, bumpMap: burlapBump, bumpScale: 0.017, roughness: 0.95, metalness: 0.02 }),
    new THREE.MeshStandardMaterial({ color: 0xbfb092, map: burlapTex, bumpMap: burlapBump, bumpScale: 0.02, roughness: 0.97, metalness: 0.02 })
  ];

  const woodMat = new THREE.MeshStandardMaterial({ color: 0xd1b596, map: woodTex, roughness: 0.88, metalness: 0.04 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x9b8064, map: woodTex, roughness: 0.91, metalness: 0.04 });
  const ammoMat = new THREE.MeshStandardMaterial({ color: 0x4b5539, roughness: 0.62, metalness: 0.35 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x8a724f, roughness: 0.93, metalness: 0.02 });
  const dirtMat = new THREE.MeshStandardMaterial({ color: 0x6a5c47, roughness: 0.98, metalness: 0.01 });

  const bagGeos = [
    createBagGeometry(0.52, 0.205, 0.31, 0),
    createBagGeometry(0.50, 0.205, 0.30, 1),
    createBagGeometry(0.53, 0.20, 0.32, 2)
  ];

  const courses = 6;
  const courseH = 0.186;
  const armAZ = -0.78;
  const armBX = -0.84;

  function placeBag(x, y, z, rotY, row, scaleX, scaleZ) {
    const geo = bagGeos[Math.floor(rand() * bagGeos.length)];
    const mat = bagMats[row === 0 ? 2 : Math.floor(rand() * bagMats.length)];
    const mesh = setShadow(new THREE.Mesh(geo, mat));
    mesh.position.set(x + (rand() - 0.5) * 0.018, y + (rand() - 0.5) * 0.008, z + (rand() - 0.5) * 0.018);
    mesh.rotation.set(
      (rand() - 0.5) * 0.045,
      rotY + (rand() - 0.5) * 0.065,
      (rand() - 0.5) * 0.04
    );
    mesh.scale.set(
      scaleX * (0.98 + (rand() - 0.5) * 0.05),
      0.97 + (rand() - 0.5) * 0.05,
      scaleZ * (0.98 + (rand() - 0.5) * 0.05)
    );
    group.add(mesh);
  }

  for (let row = 0; row < courses; row++) {
    const y = 0.095 + row * courseH;
    const isEven = row % 2 === 0;
    const doubleWall = row < 3;
    const zThickness = doubleWall ? 1.0 : 1.25;

    const armAXStart = isEven ? -0.80 : -0.54;
    const armAXEnd = 0.86;
    const armACount = isEven ? 4 : 3;
    for (let i = 0; i < armACount; i++) {
      const t = armACount > 1 ? i / (armACount - 1) : 0;
      const bx = armAXStart + t * (armAXEnd - armAXStart);
      if (doubleWall) {
        placeBag(bx, y, armAZ - 0.13, 0, row, 1.04, 0.94);
        placeBag(bx, y, armAZ + 0.13, 0, row, 1.04, 0.94);
      } else {
        placeBag(bx, y, armAZ, 0, row, 1.04, zThickness);
      }
    }

    const armBZStart = isEven ? -0.34 : -0.60;
    const armBZEnd = 0.78;
    const armBCount = isEven ? 3 : 4;
    for (let i = 0; i < armBCount; i++) {
      const t = armBCount > 1 ? i / (armBCount - 1) : 0;
      const bz = armBZStart + t * (armBZEnd - armBZStart);
      if (doubleWall) {
        placeBag(armBX - 0.13, y, bz, Math.PI * 0.5, row, 0.98, 0.94);
        placeBag(armBX + 0.13, y, bz, Math.PI * 0.5, row, 0.98, 0.94);
      } else {
        placeBag(armBX, y, bz, Math.PI * 0.5, row, 0.98, zThickness);
      }
    }
  }

  const postPositions = [
    { x: -0.56, z: -0.50, h: 1.14 },
    { x: 0.25, z: -0.50, h: 1.12 },
    { x: 1.04, z: -0.58, h: 1.10 },
    { x: -0.56, z: 0.18, h: 1.12 },
    { x: -0.64, z: 0.94, h: 1.10 }
  ];
  const postGeo = new THREE.BoxGeometry(0.085, 1, 0.085);

  for (let i = 0; i < postPositions.length; i++) {
    const p = postPositions[i];
    const post = setShadow(new THREE.Mesh(postGeo, woodMat));
    post.scale.y = p.h;
    post.position.set(p.x, p.h * 0.5, p.z);
    group.add(post);

    const cap = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.025, 0.098), darkWoodMat));
    cap.position.set(p.x, p.h + 0.01, p.z);
    group.add(cap);
  }

  const railA = setShadow(new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.055, 0.06), darkWoodMat));
  railA.position.set(0.24, 0.96, -0.50);
  group.add(railA);

  const railB = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 1.48), darkWoodMat));
  railB.position.set(-0.56, 0.96, 0.22);
  group.add(railB);

  const braceGeo = new THREE.BoxGeometry(0.048, 0.42, 0.048);
  const brace1 = setShadow(new THREE.Mesh(braceGeo, darkWoodMat));
  brace1.position.set(0.25, 0.20, -0.35);
  brace1.rotation.x = 0.65;
  group.add(brace1);

  const brace2 = setShadow(new THREE.Mesh(braceGeo, darkWoodMat));
  brace2.position.set(-0.41, 0.20, 0.18);
  brace2.rotation.z = -0.65;
  group.add(brace2);

  const shelfGroup = new THREE.Group();
  const shelfTopY = 0.38;
  const shelfW = 0.92;
  const shelfD = 0.40;
  const shelfX = 0.14;
  const shelfZ = -0.22;

  for (let s = 0; s < 3; s++) {
    const plank = setShadow(new THREE.Mesh(new THREE.BoxGeometry(shelfW, 0.032, 0.118), woodMat));
    plank.position.set(shelfX, shelfTopY, shelfZ - 0.13 + s * 0.13);
    shelfGroup.add(plank);
  }
  const legGeo = new THREE.BoxGeometry(0.048, shelfTopY - 0.016, 0.048);
  const legOffsets = [
    [-shelfW * 0.43, -shelfD * 0.38],
    [shelfW * 0.43, -shelfD * 0.38],
    [-shelfW * 0.43, shelfD * 0.38],
    [shelfW * 0.43, shelfD * 0.38]
  ];
  for (let i = 0; i < legOffsets.length; i++) {
    const leg = setShadow(new THREE.Mesh(legGeo, darkWoodMat));
    leg.position.set(shelfX + legOffsets[i][0], (shelfTopY - 0.016) * 0.5, shelfZ + legOffsets[i][1]);
    shelfGroup.add(leg);
  }
  const stretcher = setShadow(new THREE.Mesh(new THREE.BoxGeometry(shelfW * 0.88, 0.035, 0.04), darkWoodMat));
  stretcher.position.set(shelfX, 0.12, shelfZ);
  shelfGroup.add(stretcher);

  const crate1 = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.18, 0.16), ammoMat));
  crate1.position.set(shelfX - 0.18, shelfTopY + 0.016 + 0.09, shelfZ - 0.02);
  crate1.rotation.y = 0.08;
  shelfGroup.add(crate1);

  const crate2 = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.15), ammoMat));
  crate2.position.set(shelfX + 0.22, shelfTopY + 0.016 + 0.075, shelfZ + 0.03);
  crate2.rotation.y = -0.14;
  shelfGroup.add(crate2);

  group.add(shelfGroup);

  const bindPositions = [
    new THREE.Vector3(1.04, 0.62, -0.58),
    new THREE.Vector3(-0.64, 0.62, 0.94),
    new THREE.Vector3(-0.56, 0.68, -0.50)
  ];
  for (let i = 0; i < bindPositions.length; i++) {
    const knot = setShadow(new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.008, 6, 12), ropeMat));
    knot.rotation.x = Math.PI * 0.5;
    knot.position.copy(bindPositions[i]);
    group.add(knot);
  }

  const skirtA = setShadow(new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.04, 0.60), dirtMat));
  skirtA.position.set(0, 0.02, armAZ + 0.04);
  group.add(skirtA);

  const skirtB = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.04, 1.72), dirtMat));
  skirtB.position.set(armBX + 0.04, 0.02, 0.08);
  group.add(skirtB);

  const box = new THREE.Box3().setFromObject(group);
  group.position.y -= box.min.y;

  return group;
}
