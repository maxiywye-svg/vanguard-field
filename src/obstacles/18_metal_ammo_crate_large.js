export function createObstacle(THREE, options = {}) {
  const W = 1.35;
  const H = 0.75;
  const D = 0.65;

  const group = new THREE.Group();
  group.name = 'metal_ammo_crate_large';
  group.userData = {
    id: '18',
    slug: 'metal_ammo_crate_large',
    name: 'Cajón Metálico de Munición',
    category: 'Cajas y Suministros',
    coverType: 'low',
    destructible: false,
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

  function createOliveSteelTexture(baseHex, seed) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    let s = seed;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    // Subtle painted noise & wear patches
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = rand() > 0.5 ? '#2f3521' : '#5e6844';
      ctx.globalAlpha = 0.04 + rand() * 0.08;
      ctx.fillRect(rand() * 256, rand() * 256, 4 + rand() * 14, 2 + rand() * 8);
    }
    // Fine edge scratches
    for (let i = 0; i < 35; i++) {
      ctx.fillStyle = '#8b9088';
      ctx.globalAlpha = 0.14;
      ctx.fillRect(rand() * 256, rand() * 256, 8 + rand() * 22, 1);
    }
    ctx.globalAlpha = 1;
    return makeTex(canvas);
  }

  function createYellowStencil() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(235, 194, 48, 0.92)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 58px monospace';
    ctx.fillText('7.62MM NATO', 256, 60);
    ctx.font = 'bold 34px monospace';
    ctx.fillText('1000 RDS  //  LINKED M80', 256, 118);
    ctx.font = 'bold 24px monospace';
    ctx.fillText('LOT LC-2026-418C', 256, 160);
    return makeTex(canvas);
  }

  function createWarningTopStencil() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = 'rgba(235, 194, 48, 0.85)';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, 488, 104);
    ctx.fillStyle = 'rgba(235, 194, 48, 0.88)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 40px monospace';
    ctx.fillText('AMMUNITION  //  EXPLOSIVE', 256, 66);
    return makeTex(canvas);
  }

  const oliveMat = new THREE.MeshStandardMaterial({
    map: createOliveSteelTexture('#4a5435', 19),
    roughness: 0.56,
    metalness: 0.62
  });
  const oliveDarkMat = new THREE.MeshStandardMaterial({
    map: createOliveSteelTexture('#394129', 47),
    roughness: 0.62,
    metalness: 0.68
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1b1c1d,
    roughness: 0.9,
    metalness: 0.05
  });
  const latchSteelMat = new THREE.MeshStandardMaterial({
    color: 0x727875,
    roughness: 0.34,
    metalness: 0.88
  });
  const frontStencilMat = new THREE.MeshStandardMaterial({
    map: createYellowStencil(),
    transparent: true,
    depthWrite: false,
    roughness: 0.65,
    metalness: 0.2,
    polygonOffset: true,
    polygonOffsetFactor: -1
  });
  const topStencilMat = new THREE.MeshStandardMaterial({
    map: createWarningTopStencil(),
    transparent: true,
    depthWrite: false,
    roughness: 0.65,
    metalness: 0.2,
    polygonOffset: true,
    polygonOffsetFactor: -1
  });

  // Base dimensions breakdown
  const footH = 0.04;
  const bodyW = W - 0.08;
  const bodyD = D - 0.06;
  const lidH = 0.11;
  const gasketH = 0.014;
  const bodyH = H - footH - lidH - gasketH;
  const bodyCenterY = footH + bodyH / 2;

  // Bottom stamped steel runner channels resting at Y=0
  const footGeo = new THREE.BoxGeometry(0.11, footH, bodyD - 0.04);
  for (const fx of [-bodyW * 0.38, 0, bodyW * 0.38]) {
    const foot = setShadows(new THREE.Mesh(footGeo, oliveDarkMat));
    foot.position.set(fx, footH / 2, 0);
    group.add(foot);
  }

  // Main chest body
  const body = setShadows(new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyD), oliveMat));
  body.position.set(0, bodyCenterY, 0);
  group.add(body);

  // Stamped vertical stiffening ribs on front & back walls
  const ribW = 0.055;
  const ribH = bodyH - 0.12;
  const ribD = 0.014;
  const ribGeo = new THREE.BoxGeometry(ribW, ribH, ribD);
  const ribPositions = [-0.46, -0.23, 0, 0.23, 0.46];
  for (const sz of [-1, 1]) {
    for (const rx of ribPositions) {
      if (sz > 0 && Math.abs(rx) < 0.26) continue; // keep front stencil area readable
      const rib = setShadows(new THREE.Mesh(ribGeo, oliveDarkMat));
      rib.position.set(rx, bodyCenterY - 0.01, sz * (bodyD / 2 + ribD / 2 - 0.002));
      group.add(rib);
    }
  }

  // Side recessed reinforcement frames
  const sideRibGeo = new THREE.BoxGeometry(0.012, ribH, 0.06);
  for (const sx of [-1, 1]) {
    for (const rz of [-0.16, 0.16]) {
      const sr = setShadows(new THREE.Mesh(sideRibGeo, oliveDarkMat));
      sr.position.set(sx * (bodyW / 2 + 0.005), bodyCenterY - 0.01, rz);
      group.add(sr);
    }
  }

  // Top rolled rim collar on chest
  const rimH = 0.028;
  const rim = setShadows(new THREE.Mesh(
    new THREE.BoxGeometry(bodyW + 0.024, rimH, bodyD + 0.024),
    oliveDarkMat
  ));
  rim.position.set(0, footH + bodyH - rimH / 2, 0);
  group.add(rim);

  // Rubber sealing gasket between chest and lid
  const gasket = setShadows(new THREE.Mesh(
    new THREE.BoxGeometry(bodyW + 0.016, gasketH, bodyD + 0.016),
    rubberMat
  ));
  gasket.position.set(0, footH + bodyH + gasketH / 2, 0);
  group.add(gasket);

  // Overhanging ribbed lid
  const lidBaseY = footH + bodyH + gasketH;
  const lidW = W - 0.02;
  const lidD = D - 0.02;
  const lidMainH = lidH - 0.022;
  const lid = setShadows(new THREE.Mesh(
    new THREE.BoxGeometry(lidW, lidMainH, lidD),
    oliveMat
  ));
  lid.position.set(0, lidBaseY + lidMainH / 2, 0);
  group.add(lid);

  // Stamped longitudinal reinforcement ribs on top of lid (reach exact H)
  const topRibH = 0.022;
  const topRibGeo = new THREE.BoxGeometry(lidW - 0.12, topRibH, 0.048);
  for (const rz of [-0.21, -0.07, 0.07, 0.21]) {
    const tr = setShadows(new THREE.Mesh(topRibGeo, oliveDarkMat));
    tr.position.set(0, lidBaseY + lidMainH + topRibH / 2, rz);
    group.add(tr);
  }

  // Corner bumper guards around the body
  const cornerGuardGeo = new THREE.BoxGeometry(0.06, bodyH + 0.01, 0.06);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cg = setShadows(new THREE.Mesh(cornerGuardGeo, oliveDarkMat));
      cg.position.set(sx * (bodyW / 2 - 0.016), bodyCenterY, sz * (bodyD / 2 - 0.016));
      group.add(cg);
    }
  }

  // Rear hinge barrels (3)
  const hingeBarrelGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.12, 10);
  for (const hx of [-0.42, 0, 0.42]) {
    const hinge = setShadows(new THREE.Mesh(hingeBarrelGeo, latchSteelMat));
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(hx, lidBaseY, -bodyD / 2 - 0.016);
    group.add(hinge);
  }

  // Double heavy-duty toggle latches on front face
  for (const lx of [-0.36, 0.36]) {
    const latchGroup = new THREE.Group();
    latchGroup.position.set(lx, lidBaseY - 0.02, bodyD / 2 + 0.012);

    // Upper catch hooked to lid
    const upperCatch = setShadows(new THREE.Mesh(
      new THREE.BoxGeometry(0.088, 0.042, 0.02),
      latchSteelMat
    ));
    upperCatch.position.set(0, 0.055, 0.006);
    latchGroup.add(upperCatch);

    // Backing plate on body
    const basePlate = setShadows(new THREE.Mesh(
      new THREE.BoxGeometry(0.092, 0.16, 0.012),
      oliveDarkMat
    ));
    basePlate.position.set(0, -0.05, -0.002);
    latchGroup.add(basePlate);

    // Hinged toggle lever arm
    const lever = setShadows(new THREE.Mesh(
      new THREE.BoxGeometry(0.072, 0.125, 0.018),
      latchSteelMat
    ));
    lever.position.set(0, -0.04, 0.018);
    lever.rotation.x = 0.1;
    latchGroup.add(lever);

    // Bottom curled pull tab
    const pullTab = setShadows(new THREE.Mesh(
      new THREE.BoxGeometry(0.074, 0.022, 0.036),
      latchSteelMat
    ));
    pullTab.position.set(0, -0.105, 0.028);
    latchGroup.add(pullTab);

    // Wire bail rods
    const bailGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.09, 6);
    for (const bx of [-0.026, 0.026]) {
      const bail = setShadows(new THREE.Mesh(bailGeo, latchSteelMat));
      bail.position.set(bx, 0.02, 0.018);
      latchGroup.add(bail);
    }

    // Padlock hasp eyelet
    const padlockLoop = setShadows(new THREE.Mesh(
      new THREE.TorusGeometry(0.014, 0.004, 6, 12),
      latchSteelMat
    ));
    padlockLoop.position.set(0, -0.135, 0.018);
    padlockLoop.rotation.y = Math.PI / 2;
    latchGroup.add(padlockLoop);

    group.add(latchGroup);
  }

  // Folding side carry bars (left and right ends)
  const barBracketGeo = new THREE.BoxGeometry(0.018, 0.075, 0.05);
  const barGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.36, 10);
  const sideArmGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.075, 8);
  for (const sx of [-1, 1]) {
    const endX = sx * (bodyW / 2 + 0.008);
    const barY = footH + bodyH * 0.68;

    for (const bz of [-0.17, 0.17]) {
      const brk = setShadows(new THREE.Mesh(barBracketGeo, latchSteelMat));
      brk.position.set(endX, barY, bz);
      group.add(brk);

      const arm = setShadows(new THREE.Mesh(sideArmGeo, latchSteelMat));
      arm.rotation.z = Math.PI / 2;
      arm.position.set(endX + sx * 0.032, barY - 0.028, bz);
      arm.rotation.y = sx * 0.15;
      group.add(arm);
    }

    const bar = setShadows(new THREE.Mesh(barGeo, rubberMat));
    bar.rotation.x = Math.PI / 2;
    bar.position.set(endX + sx * 0.068, barY - 0.032, 0);
    group.add(bar);
  }

  // Yellow military stencils
  const frontStencil = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.2), frontStencilMat);
  frontStencil.position.set(0, bodyCenterY, bodyD / 2 + 0.004);
  frontStencil.castShadow = false;
  frontStencil.receiveShadow = true;
  group.add(frontStencil);

  const backStencil = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.2), frontStencilMat);
  backStencil.position.set(0, bodyCenterY, -bodyD / 2 - 0.004);
  backStencil.rotation.y = Math.PI;
  backStencil.castShadow = false;
  backStencil.receiveShadow = true;
  group.add(backStencil);

  const topStencil = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.18), topStencilMat);
  topStencil.position.set(0, lidBaseY + lidMainH + topRibH + 0.002, 0);
  topStencil.rotation.x = -Math.PI / 2;
  topStencil.castShadow = false;
  topStencil.receiveShadow = true;
  group.add(topStencil);

  return group;
}
