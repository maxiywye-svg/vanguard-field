// Bateria de Archivadores Metalicos - Three.js r128 procedural module

function createPaintedSteelTexture(THREE, baseHex = '#6c757d') {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle powder-coated grain
  for (let i = 0; i < 1800; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(x, y, 2, 2);
  }

  return new THREE.CanvasTexture(canvas);
}

function createLabelTexture(THREE, codeText, subText) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#edeae0';
  ctx.fillRect(0, 0, 128, 48);

  // Top color accent strip
  ctx.fillStyle = '#3b4a59';
  ctx.fillRect(0, 0, 128, 10);

  ctx.fillStyle = '#1f2429';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(codeText, 64, 29);

  ctx.fillStyle = '#555d66';
  ctx.font = '10px sans-serif';
  ctx.fillText(subText, 64, 42);

  return new THREE.CanvasTexture(canvas);
}

function setShadowRecursive(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export function createObstacle(THREE, options = {}) {
  const W = 1.45;
  const H = 1.38;
  const D = 0.65;

  const group = new THREE.Group();
  group.name = 'steel_filing_cabinet_bank';
  group.userData = {
    id: '80',
    slug: 'steel_filing_cabinet_bank',
    name: 'Batería de Archivadores Metálicos',
    category: 'Oficina, Banco y Metro',
    coverType: 'mid',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  const tones = ['#737c84', '#6c757d', '#788189'];
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd5dbe0,
    metalness: 0.92,
    roughness: 0.22
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x2a2f35,
    metalness: 0.45,
    roughness: 0.58
  });

  const interiorMat = new THREE.MeshStandardMaterial({
    color: 0x3b4147,
    metalness: 0.4,
    roughness: 0.65
  });

  const folderMats = [
    new THREE.MeshStandardMaterial({ color: 0xd8c390, metalness: 0.02, roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: 0x5c80a6, metalness: 0.02, roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: 0x4f8a6e, metalness: 0.02, roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: 0xb8665a, metalness: 0.02, roughness: 0.85 })
  ];

  const cabCount = 3;
  const gap = 0.02;
  const cabW = (W - gap * (cabCount - 1)) / cabCount; // ~0.47
  const bodyD = 0.58; // Leaves slight front clearance for slightly open drawer/handles
  const plinthH = 0.06;
  const topThickness = 0.025;
  const bodyH = H - plinthH;
  const drawerCount = 4;
  const drawerAreaH = bodyH - topThickness - 0.04;
  const drawerGap = 0.015;
  const drawerH = (drawerAreaH - drawerGap * (drawerCount - 1)) / drawerCount;

  const bankOffsetZ = -0.03;

  const labelPrefixes = [
    ['A - C', 'CONTABILIDAD'],
    ['D - H', 'CREDITOS'],
    ['I - M', 'EXPEDIENTES']
  ];

  for (let c = 0; c < cabCount; c++) {
    const cx = -W / 2 + cabW / 2 + c * (cabW + gap);
    const cabGroup = new THREE.Group();
    cabGroup.position.set(cx, 0, bankOffsetZ);

    const bodyTex = createPaintedSteelTexture(THREE, tones[c % tones.length]);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: bodyTex,
      metalness: 0.58,
      roughness: 0.44
    });

    // Recessed plinth sitting squarely on Y=0
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(cabW - 0.02, plinthH, bodyD - 0.03),
      darkTrimMat
    );
    plinth.position.set(0, plinthH / 2, 0);
    cabGroup.add(plinth);

    // Outer shell (hollow-front feeling using solid core + side/top/back panels so open drawer works cleanly)
    const wallT = 0.018;
    const leftWall = new THREE.Mesh(
      new THREE.BoxGeometry(wallT, bodyH, bodyD),
      bodyMat
    );
    leftWall.position.set(-cabW / 2 + wallT / 2, plinthH + bodyH / 2, 0);
    cabGroup.add(leftWall);

    const rightWall = new THREE.Mesh(
      new THREE.BoxGeometry(wallT, bodyH, bodyD),
      bodyMat
    );
    rightWall.position.set(cabW / 2 - wallT / 2, plinthH + bodyH / 2, 0);
    cabGroup.add(rightWall);

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(cabW, bodyH, wallT),
      bodyMat
    );
    backWall.position.set(0, plinthH + bodyH / 2, -bodyD / 2 + wallT / 2);
    cabGroup.add(backWall);

    const topPlate = new THREE.Mesh(
      new THREE.BoxGeometry(cabW, topThickness, bodyD),
      bodyMat
    );
    topPlate.position.set(0, H - topThickness / 2, 0);
    cabGroup.add(topPlate);

    const bottomPlate = new THREE.Mesh(
      new THREE.BoxGeometry(cabW, wallT, bodyD),
      bodyMat
    );
    bottomPlate.position.set(0, plinthH + wallT / 2, 0);
    cabGroup.add(bottomPlate);

    // Inner dark backing core behind closed drawers
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(cabW - wallT * 2, bodyH - wallT - topThickness, bodyD - 0.14),
      interiorMat
    );
    core.position.set(0, plinthH + wallT + (bodyH - wallT - topThickness) / 2, -0.05);
    cabGroup.add(core);

    // Upper-right cylindrical key lock
    const lockRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.012, 12),
      chromeMat
    );
    lockRing.rotation.x = Math.PI / 2;
    lockRing.position.set(cabW / 2 - 0.055, H - 0.045, bodyD / 2 + 0.004);
    cabGroup.add(lockRing);

    const lockSlot = new THREE.Mesh(
      new THREE.BoxGeometry(0.004, 0.016, 0.005),
      darkTrimMat
    );
    lockSlot.position.set(cabW / 2 - 0.055, H - 0.045, bodyD / 2 + 0.01);
    cabGroup.add(lockSlot);

    // 4 drawers per cabinet
    for (let d = 0; d < drawerCount; d++) {
      const isAjar = c === 1 && d === 2; // Center cabinet, 3rd drawer from bottom (2nd from top)
      const pullOut = isAjar ? 0.16 : 0;

      const dy = plinthH + 0.02 + drawerH / 2 + d * (drawerH + drawerGap);
      const drawerGroup = new THREE.Group();
      drawerGroup.position.set(0, dy, bodyD / 2 + pullOut);

      // Drawer front panel
      const frontW = cabW - wallT * 2 - 0.008;
      const front = new THREE.Mesh(
        new THREE.BoxGeometry(frontW, drawerH, 0.022),
        bodyMat
      );
      drawerGroup.add(front);

      // Subtle dark recessed seam outline behind drawer face
      const seam = new THREE.Mesh(
        new THREE.BoxGeometry(frontW + 0.006, drawerH + 0.006, 0.01),
        darkTrimMat
      );
      seam.position.set(0, 0, -0.014);
      drawerGroup.add(seam);

      // Metallic bar handle (recessed style with curved brackets)
      const handleW = 0.13;
      const handleY = drawerH * 0.22;
      const handleBar = new THREE.Mesh(
        new THREE.BoxGeometry(handleW, 0.016, 0.014),
        chromeMat
      );
      handleBar.position.set(0, handleY, 0.024);
      drawerGroup.add(handleBar);

      const postGeom = new THREE.BoxGeometry(0.014, 0.016, 0.018);
      const postL = new THREE.Mesh(postGeom, chromeMat);
      postL.position.set(-handleW / 2 + 0.012, handleY, 0.014);
      drawerGroup.add(postL);
      const postR = new THREE.Mesh(postGeom, chromeMat);
      postR.position.set(handleW / 2 - 0.012, handleY, 0.014);
      drawerGroup.add(postR);

      // Label holder frame + CanvasTexture card
      const holderW = 0.11;
      const holderH = 0.044;
      const holderY = -drawerH * 0.16;
      const holderFrame = new THREE.Mesh(
        new THREE.BoxGeometry(holderW + 0.012, holderH + 0.01, 0.008),
        chromeMat
      );
      holderFrame.position.set(0, holderY, 0.012);
      drawerGroup.add(holderFrame);

      const labelTex = createLabelTexture(
        THREE,
        `${labelPrefixes[c][0]} ${drawerCount - d}`,
        labelPrefixes[c][1]
      );
      const labelMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: labelTex,
        metalness: 0.04,
        roughness: 0.72
      });
      const labelCard = new THREE.Mesh(
        new THREE.PlaneGeometry(holderW, holderH),
        labelMat
      );
      labelCard.position.set(0, holderY, 0.017);
      drawerGroup.add(labelCard);

      // Ajar drawer box sides and hanging manila folders
      if (isAjar) {
        const trayD = 0.24;
        const sideH = drawerH * 0.68;
        const trayW = frontW - 0.016;

        const sideL = new THREE.Mesh(
          new THREE.BoxGeometry(0.012, sideH, trayD),
          interiorMat
        );
        sideL.position.set(-trayW / 2 + 0.006, -drawerH / 2 + sideH / 2 + 0.01, -trayD / 2 - 0.005);
        drawerGroup.add(sideL);

        const sideR = new THREE.Mesh(
          new THREE.BoxGeometry(0.012, sideH, trayD),
          interiorMat
        );
        sideR.position.set(trayW / 2 - 0.006, -drawerH / 2 + sideH / 2 + 0.01, -trayD / 2 - 0.005);
        drawerGroup.add(sideR);

        const trayBottom = new THREE.Mesh(
          new THREE.BoxGeometry(trayW, 0.012, trayD),
          interiorMat
        );
        trayBottom.position.set(0, -drawerH / 2 + 0.015, -trayD / 2 - 0.005);
        drawerGroup.add(trayBottom);

        // Hanging folders peeking out
        for (let f = 0; f < 6; f++) {
          const fMat = folderMats[f % folderMats.length];
          const folder = new THREE.Mesh(
            new THREE.BoxGeometry(trayW - 0.04, sideH * 0.92, 0.014),
            fMat
          );
          folder.position.set(0, -drawerH / 2 + sideH * 0.56, -0.045 - f * 0.028);
          folder.rotation.x = -0.08;
          drawerGroup.add(folder);

          const tab = new THREE.Mesh(
            new THREE.BoxGeometry(0.065, 0.022, 0.016),
            fMat
          );
          tab.position.set(-0.09 + (f % 3) * 0.085, drawerH * 0.25, -0.048 - f * 0.028);
          drawerGroup.add(tab);
        }
      }

      cabGroup.add(drawerGroup);
    }

    group.add(cabGroup);
  }

  setShadowRecursive(group);
  return group;
}
