export function createObstacle(THREE, options = {}) {
  const W = 1.4;
  const H = 1.35;
  const D = 1.2;

  const group = new THREE.Group();
  group.name = 'shipping_pallet_cargo';
  group.userData = {
    id: '19',
    slug: 'shipping_pallet_cargo',
    name: 'Palé de Carga con Cajas',
    category: 'Cajas y Suministros',
    coverType: 'mid',
    destructible: true,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function setShadows(obj) {
    obj.castShadow = true;
    obj.receiveShadow = true;
    return obj;
  }

  function makeTex(canvas) {
    const tex = new THREE.CanvasTexture(canvas);
    if (typeof THREE.sRGBEncoding !== 'undefined') {
      tex.encoding = THREE.sRGBEncoding;
    }
    return tex;
  }

  function createPalletWoodTex(seed) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#a48358';
    ctx.fillRect(0, 0, 256, 128);

    let s = seed;
    const rand = () => {
      s = (s * 48271) % 2147483647;
      return (s - 1) / 2147483646;
    };

    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = rand() > 0.45 ? '#7c5d37' : '#bfa074';
      ctx.globalAlpha = 0.1 + rand() * 0.16;
      ctx.fillRect(0, rand() * 128, 256, 1 + rand() * 3);
    }
    ctx.globalAlpha = 1;
    return makeTex(canvas);
  }

  function createCardboardTex(baseHex, labelTitle, code) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 384;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 384);

    // Subtle horizontal corrugation lines
    ctx.fillStyle = 'rgba(70, 48, 25, 0.08)';
    for (let y = 0; y < 384; y += 6) {
      ctx.fillRect(0, y, 512, 2);
    }

    // Packing tape band at top seam edge
    ctx.fillStyle = 'rgba(182, 152, 108, 0.48)';
    ctx.fillRect(0, 0, 512, 30);

    // Printed dark ink shipping mark
    ctx.fillStyle = 'rgba(30, 26, 22, 0.8)';
    ctx.font = 'bold 42px monospace';
    ctx.fillText(labelTitle, 38, 120);
    ctx.font = 'bold 22px monospace';
    ctx.fillText('REF: ' + code, 38, 162);

    // White shipping label with barcode
    ctx.fillStyle = '#ece9df';
    ctx.fillRect(310, 225, 164, 118);
    ctx.strokeStyle = '#33312e';
    ctx.lineWidth = 2;
    ctx.strokeRect(310, 225, 164, 118);
    ctx.fillStyle = '#181818';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('FREIGHT-ID', 322, 248);

    // Barcode stripes
    let bx = 322;
    const bars = [3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 1, 2, 2, 3, 1, 2, 1, 3, 2, 4, 1, 2];
    for (let i = 0; i < bars.length; i++) {
      if (i % 2 === 0) ctx.fillRect(bx, 262, bars[i] * 2.5, 58);
      bx += bars[i] * 2.6;
    }

    // Handling icons (Up arrows)
    ctx.fillStyle = 'rgba(30, 26, 22, 0.78)';
    for (const ax of [56, 100]) {
      ctx.beginPath();
      ctx.moveTo(ax, 250);
      ctx.lineTo(ax - 12, 272);
      ctx.lineTo(ax - 5, 272);
      ctx.lineTo(ax - 5, 304);
      ctx.lineTo(ax + 5, 304);
      ctx.lineTo(ax + 5, 272);
      ctx.lineTo(ax + 12, 272);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(42, 312, 72, 6);

    return makeTex(canvas);
  }

  const palletWoodMat = new THREE.MeshStandardMaterial({
    map: createPalletWoodTex(31),
    roughness: 0.91,
    metalness: 0.02
  });
  const palletBlockMat = new THREE.MeshStandardMaterial({
    map: createPalletWoodTex(77),
    roughness: 0.94,
    metalness: 0.02
  });
  const cardboardMatA = new THREE.MeshStandardMaterial({
    map: createCardboardTex('#b89462', 'IND-CARGO', 'PL-884-A'),
    roughness: 0.92,
    metalness: 0.02
  });
  const cardboardMatB = new THREE.MeshStandardMaterial({
    map: createCardboardTex('#ad8958', 'PARTS', 'PL-884-B'),
    roughness: 0.92,
    metalness: 0.02
  });
  const cardboardMatC = new THREE.MeshStandardMaterial({
    map: createCardboardTex('#be9a68', 'PRIORITY', 'PL-884-C'),
    roughness: 0.9,
    metalness: 0.02
  });
  const tapeMat = new THREE.MeshStandardMaterial({
    color: 0xc8a974,
    roughness: 0.48,
    metalness: 0.05
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: 0x16181a,
    roughness: 0.42,
    metalness: 0.18
  });
  const clipMat = new THREE.MeshStandardMaterial({
    color: 0x8f969c,
    roughness: 0.3,
    metalness: 0.9
  });
  const cornerProtMat = new THREE.MeshStandardMaterial({
    color: 0xd0d4d8,
    roughness: 0.65,
    metalness: 0.08
  });

  // ------------------------------------------------------------------
  // 1) Authentic Euro-pallet base (1.40 x 0.145 x 1.20) resting at Y=0
  // ------------------------------------------------------------------
  const bottomBoardH = 0.022;
  const blockH = 0.078;
  const stringerH = 0.022;
  const topBoardH = 0.023;
  const palletH = bottomBoardH + blockH + stringerH + topBoardH; // 0.145

  const runnerZ = [-D / 2 + 0.07, 0, D / 2 - 0.07];
  const blockX = [-W / 2 + 0.075, 0, W / 2 - 0.075];

  // 3 bottom runner boards along X
  const bottomGeo = new THREE.BoxGeometry(W, bottomBoardH, 0.14);
  for (const rz of runnerZ) {
    const b = setShadows(new THREE.Mesh(bottomGeo, palletWoodMat));
    b.position.set(0, bottomBoardH / 2, rz);
    group.add(b);
  }

  // 9 real solid wooden blocks (3x3 grid)
  const blockGeo = new THREE.BoxGeometry(0.15, blockH, 0.14);
  for (const bx of blockX) {
    for (const bz of runnerZ) {
      const blk = setShadows(new THREE.Mesh(blockGeo, palletBlockMat));
      blk.position.set(bx, bottomBoardH + blockH / 2, bz);
      group.add(blk);
    }
  }

  // 3 transverse stringer boards along Z
  const stringerGeo = new THREE.BoxGeometry(0.15, stringerH, D);
  for (const bx of blockX) {
    const str = setShadows(new THREE.Mesh(stringerGeo, palletWoodMat));
    str.position.set(bx, bottomBoardH + blockH + stringerH / 2, 0);
    group.add(str);
  }

  // 6 top deck slats along X with realistic gaps
  const numSlats = 6;
  const slatD = 0.145;
  const slatGap = (D - numSlats * slatD) / (numSlats - 1);
  const slatGeo = new THREE.BoxGeometry(W, topBoardH, slatD);
  for (let i = 0; i < numSlats; i++) {
    const sz = -D / 2 + slatD / 2 + i * (slatD + slatGap);
    const slat = setShadows(new THREE.Mesh(slatGeo, palletWoodMat));
    slat.position.set(0, palletH - topBoardH / 2, sz);
    group.add(slat);
  }

  // ------------------------------------------------------------------
  // 2) 3 Industrial Cargo Boxes resting on top of pallet (Y = 0.145 -> 1.35)
  // ------------------------------------------------------------------
  const lowerH = 0.62;
  const upperH = H - palletH - lowerH; // 0.585

  const box1W = 0.66;
  const box1D = 1.04;
  const box1X = -0.34;
  const box1 = setShadows(new THREE.Mesh(
    new THREE.BoxGeometry(box1W, lowerH, box1D),
    cardboardMatA
  ));
  box1.position.set(box1X, palletH + lowerH / 2, 0);
  group.add(box1);

  const box2W = 0.60;
  const box2D = 1.04;
  const box2X = 0.34;
  const box2 = setShadows(new THREE.Mesh(
    new THREE.BoxGeometry(box2W, lowerH, box2D),
    cardboardMatB
  ));
  box2.position.set(box2X, palletH + lowerH / 2, 0);
  group.add(box2);

  // Top spanning box
  const box3W = 1.24;
  const box3D = 0.98;
  const box3Y = palletH + lowerH + upperH / 2;
  const box3 = setShadows(new THREE.Mesh(
    new THREE.BoxGeometry(box3W, upperH, box3D),
    cardboardMatC
  ));
  box3.position.set(0, box3Y, 0);
  group.add(box3);

  // Packing tape strips on top box lid
  const topTape = setShadows(new THREE.Mesh(
    new THREE.BoxGeometry(box3W + 0.008, 0.006, 0.085),
    tapeMat
  ));
  topTape.position.set(0, H - 0.003, 0);
  group.add(topTape);

  // ------------------------------------------------------------------
  // 3) Reinforced plastic/cardboard L-shaped corner protectors
  // ------------------------------------------------------------------
  const protArm = 0.068;
  const protThick = 0.012;
  const lowerEdgeX = 0.67;
  const lowerEdgeZ = 0.52;

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      // Lower stack vertical corner protectors
      const lArmX = setShadows(new THREE.Mesh(
        new THREE.BoxGeometry(protArm, lowerH + 0.01, protThick),
        cornerProtMat
      ));
      lArmX.position.set(
        sx * (lowerEdgeX - protArm / 2 + 0.004),
        palletH + lowerH / 2,
        sz * (lowerEdgeZ + protThick / 2)
      );
      group.add(lArmX);

      const lArmZ = setShadows(new THREE.Mesh(
        new THREE.BoxGeometry(protThick, lowerH + 0.01, protArm),
        cornerProtMat
      ));
      lArmZ.position.set(
        sx * (lowerEdgeX + protThick / 2),
        palletH + lowerH / 2,
        sz * (lowerEdgeZ - protArm / 2 + 0.004)
      );
      group.add(lArmZ);

      // Upper box vertical corner protectors
      const uEdgeX = box3W / 2;
      const uEdgeZ = box3D / 2;
      const uArmX = setShadows(new THREE.Mesh(
        new THREE.BoxGeometry(protArm, upperH + 0.008, protThick),
        cornerProtMat
      ));
      uArmX.position.set(
        sx * (uEdgeX - protArm / 2 + 0.004),
        box3Y,
        sz * (uEdgeZ + protThick / 2)
      );
      group.add(uArmX);

      const uArmZ = setShadows(new THREE.Mesh(
        new THREE.BoxGeometry(protThick, upperH + 0.008, protArm),
        cornerProtMat
      ));
      uArmZ.position.set(
        sx * (uEdgeX + protThick / 2),
        box3Y,
        sz * (uEdgeZ - protArm / 2 + 0.004)
      );
      group.add(uArmZ);
    }
  }

  // ------------------------------------------------------------------
  // 4) Black strapping bands (zunchos negros) & crimped metal seals
  // ------------------------------------------------------------------
  const strapW = 0.024;
  const strapT = 0.007;

  // 2 vertical straps wrapping over top box, down front/back, around pallet
  for (const sx of [-0.36, 0.36]) {
    // Top segment
    const sTop = setShadows(new THREE.Mesh(
      new THREE.BoxGeometry(strapW, strapT, box3D + 0.03),
      strapMat
    ));
    sTop.position.set(sx, H + 0.002, 0);
    group.add(sTop);

    // Front & back vertical segments spanning upper + lower cargo
    for (const sz of [-1, 1]) {
      const sUpper = setShadows(new THREE.Mesh(
        new THREE.BoxGeometry(strapW, upperH + 0.012, strapT),
        strapMat
      ));
      sUpper.position.set(sx, box3Y, sz * (box3D / 2 + 0.014));
      group.add(sUpper);

      const sLower = setShadows(new THREE.Mesh(
        new THREE.BoxGeometry(strapW, lowerH + 0.02, strapT),
        strapMat
      ));
      sLower.position.set(sx, palletH + lowerH / 2, sz * (lowerEdgeZ + 0.014));
      group.add(sLower);
    }

    // Crimped metal seal clip on top
    const clip = setShadows(new THREE.Mesh(
      new THREE.BoxGeometry(strapW + 0.012, 0.014, 0.044),
      clipMat
    ));
    clip.position.set(sx, H + 0.005, 0.14);
    group.add(clip);
  }

  // Horizontal perimeter strap binding lower boxes together
  const hStrapY = palletH + lowerH * 0.52;
  for (const sz of [-1, 1]) {
    const hsFB = setShadows(new THREE.Mesh(
      new THREE.BoxGeometry(lowerEdgeX * 2 + 0.034, strapW, strapT),
      strapMat
    ));
    hsFB.position.set(0, hStrapY, sz * (lowerEdgeZ + 0.016));
    group.add(hsFB);
  }
  for (const sx of [-1, 1]) {
    const hsLR = setShadows(new THREE.Mesh(
      new THREE.BoxGeometry(strapT, strapW, lowerEdgeZ * 2 + 0.034),
      strapMat
    ));
    hsLR.position.set(sx * (lowerEdgeX + 0.016), hStrapY, 0);
    group.add(hsLR);
  }
  const frontClip = setShadows(new THREE.Mesh(
    new THREE.BoxGeometry(0.044, strapW + 0.01, 0.014),
    clipMat
  ));
  frontClip.position.set(0, hStrapY, lowerEdgeZ + 0.02);
  group.add(frontClip);

  return group;
}
