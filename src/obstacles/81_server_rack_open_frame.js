// Rack de Servidores 42U - Three.js r128 procedural module

function createPerforatedMetalTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#181c22';
  ctx.fillRect(0, 0, 128, 256);

  // Subtle metallic grid of perforation dots
  for (let y = 4; y < 256; y += 8) {
    for (let x = 4; x < 128; x += 8) {
      const offsetX = ((y / 8) % 2) * 4;
      ctx.fillStyle = '#090b0e';
      ctx.beginPath();
      ctx.arc((x + offsetX) % 128, y, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 6);
  return tex;
}

function createServerFrontTexture(THREE, seed = 0, type = 'server') {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = type === 'switch' ? 64 : 128;
  const ctx = canvas.getContext('2d');

  const h = canvas.height;
  ctx.fillStyle = type === 'ups' ? '#121519' : '#1b2028';
  ctx.fillRect(0, 0, 512, h);

  // Bezel border
  ctx.strokeStyle = '#333b46';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, h - 4);

  // Mounting ears on left and right
  ctx.fillStyle = '#252b34';
  ctx.fillRect(0, 0, 22, h);
  ctx.fillRect(490, 0, 22, h);
  ctx.fillStyle = '#8b95a5';
  ctx.fillRect(8, 12, 6, 8);
  ctx.fillRect(8, h - 20, 6, 8);
  ctx.fillRect(498, 12, 6, 8);
  ctx.fillRect(498, h - 20, 6, 8);

  if (type === 'switch') {
    // 24 Ethernet ports in 2 rows
    for (let i = 0; i < 16; i++) {
      const px = 42 + i * 24;
      ctx.fillStyle = '#090c10';
      ctx.fillRect(px, 14, 18, 16);
      ctx.fillRect(px, 34, 18, 16);

      // Tiny link LEDs
      const ledOn = ((i + seed * 3) % 3) !== 0;
      ctx.fillStyle = ledOn ? (i % 5 === 0 ? '#f59e0b' : '#22c55e') : '#1f2937';
      ctx.fillRect(px + 2, 10, 4, 3);
      ctx.fillStyle = ((i + seed) % 2 === 0) ? '#22c55e' : '#38bdf8';
      ctx.fillRect(px + 10, 10, 4, 3);
    }
    // SFP uplink ports
    for (let u = 0; u < 4; u++) {
      const ux = 434 + u * 13;
      ctx.fillStyle = '#0c1015';
      ctx.fillRect(ux, 20, 10, 24);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(ux + 2, 14, 6, 4);
    }
  } else if (type === 'ups') {
    // Left LCD status panel
    ctx.fillStyle = '#0c2330';
    ctx.fillRect(42, 24, 96, 80);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 24, 96, 80);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('100%', 66, 62);
    ctx.fillStyle = '#22c55e';
    ctx.font = '12px monospace';
    ctx.fillText('ONLINE', 64, 86);

    // Ventilation louvers
    ctx.fillStyle = '#0a0c10';
    for (let vx = 160; vx < 476; vx += 14) {
      ctx.fillRect(vx, 22, 8, h - 44);
    }
  } else {
    // Storage bays with perforated grills and status LEDs
    const bayCount = 8;
    const bayW = 50;
    for (let b = 0; b < bayCount; b++) {
      const bx = 36 + b * (bayW + 5);
      ctx.fillStyle = '#14181f';
      ctx.fillRect(bx, 18, bayW, h - 36);
      ctx.strokeStyle = '#2d3540';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, 18, bayW, h - 36);

      // Drive vent slots
      ctx.fillStyle = '#090b0f';
      for (let sy = 30; sy < h - 34; sy += 10) {
        ctx.fillRect(bx + 6, sy, bayW - 18, 5);
      }

      // Latch accent
      ctx.fillStyle = '#475569';
      ctx.fillRect(bx + bayW - 10, 28, 6, h - 56);

      // Status LEDs per bay
      const statusRoll = (b * 7 + seed * 11) % 10;
      ctx.fillStyle = statusRoll === 0 ? '#ef4444' : statusRoll < 3 ? '#f59e0b' : '#22c55e';
      ctx.fillRect(bx + bayW - 9, 22, 5, 4);
      ctx.fillStyle = (b + seed) % 2 === 0 ? '#38bdf8' : '#10b981';
      ctx.fillRect(bx + bayW - 9, h - 26, 5, 4);
    }
  }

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
  const W = 0.85;
  const H = 2.05;
  const D = 0.95;

  const group = new THREE.Group();
  group.name = 'server_rack_open_frame';
  group.userData = {
    id: '81',
    slug: 'server_rack_open_frame',
    name: 'Rack de Servidores 42U',
    category: 'Oficina, Banco y Metro',
    coverType: 'high',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  const perfTex = createPerforatedMetalTexture(THREE);

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1b2026,
    metalness: 0.78,
    roughness: 0.42
  });

  const perfMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: perfTex,
    metalness: 0.72,
    roughness: 0.5
  });

  const railMat = new THREE.MeshStandardMaterial({
    color: 0x3b424c,
    metalness: 0.85,
    roughness: 0.35
  });

  const cableColors = [0x2563eb, 0xd97706, 0x059669, 0x475569];
  const cableMats = cableColors.map(
    (col) => new THREE.MeshStandardMaterial({ color: col, metalness: 0.08, roughness: 0.72 })
  );

  const footH = 0.05;
  const trayH = 0.08;
  const cabinetH = H - footH - trayH; // 1.92
  const cabinetW = W - 0.04;
  const cabinetD = D - 0.06;

  // 4 leveling feet / casters resting on Y=0
  const footGeom = new THREE.CylinderGeometry(0.032, 0.038, footH, 12);
  const footPositions = [
    [-cabinetW / 2 + 0.06, -cabinetD / 2 + 0.06],
    [cabinetW / 2 - 0.06, -cabinetD / 2 + 0.06],
    [-cabinetW / 2 + 0.06, cabinetD / 2 - 0.06],
    [cabinetW / 2 - 0.06, cabinetD / 2 - 0.06]
  ];
  for (let i = 0; i < footPositions.length; i++) {
    const foot = new THREE.Mesh(footGeom, railMat);
    foot.position.set(footPositions[i][0], footH / 2, footPositions[i][1]);
    group.add(foot);
  }

  // Bottom and top frame bases
  const bottomFrame = new THREE.Mesh(
    new THREE.BoxGeometry(cabinetW, 0.05, cabinetD),
    frameMat
  );
  bottomFrame.position.set(0, footH + 0.025, 0);
  group.add(bottomFrame);

  const topFrame = new THREE.Mesh(
    new THREE.BoxGeometry(cabinetW, 0.05, cabinetD),
    frameMat
  );
  topFrame.position.set(0, footH + cabinetH - 0.025, 0);
  group.add(topFrame);

  // 4 corner structural posts
  const postSize = 0.055;
  const postGeom = new THREE.BoxGeometry(postSize, cabinetH, postSize);
  const postCoords = [
    [-cabinetW / 2 + postSize / 2, -cabinetD / 2 + postSize / 2],
    [cabinetW / 2 - postSize / 2, -cabinetD / 2 + postSize / 2],
    [-cabinetW / 2 + postSize / 2, cabinetD / 2 - postSize / 2],
    [cabinetW / 2 - postSize / 2, cabinetD / 2 - postSize / 2]
  ];
  for (let i = 0; i < postCoords.length; i++) {
    const post = new THREE.Mesh(postGeom, frameMat);
    post.position.set(postCoords[i][0], footH + cabinetH / 2, postCoords[i][1]);
    group.add(post);
  }

  // Perforated side panels and rear door panel
  const sidePanelGeom = new THREE.BoxGeometry(0.018, cabinetH - 0.12, cabinetD - 0.14);
  const leftPanel = new THREE.Mesh(sidePanelGeom, perfMat);
  leftPanel.position.set(-cabinetW / 2 + 0.012, footH + cabinetH / 2, 0);
  group.add(leftPanel);

  const rightPanel = new THREE.Mesh(sidePanelGeom, perfMat);
  rightPanel.position.set(cabinetW / 2 - 0.012, footH + cabinetH / 2, 0);
  group.add(rightPanel);

  const rearPanel = new THREE.Mesh(
    new THREE.BoxGeometry(cabinetW - 0.1, cabinetH - 0.1, 0.02),
    perfMat
  );
  rearPanel.position.set(0, footH + cabinetH / 2, -cabinetD / 2 + 0.02);
  group.add(rearPanel);

  // Interior vertical mounting rails
  const mountW = 0.66;
  const railGeom = new THREE.BoxGeometry(0.025, cabinetH - 0.1, 0.03);
  const innerRailL = new THREE.Mesh(railGeom, railMat);
  innerRailL.position.set(-mountW / 2 - 0.015, footH + cabinetH / 2, cabinetD / 2 - 0.09);
  group.add(innerRailL);

  const innerRailR = new THREE.Mesh(railGeom, railMat);
  innerRailR.position.set(mountW / 2 + 0.015, footH + cabinetH / 2, cabinetD / 2 - 0.09);
  group.add(innerRailR);

  // Stacked server units with CanvasTexture fronts & LEDs
  const unitSpecs = [
    { h: 0.24, type: 'ups' },
    { h: 0.16, type: 'server' },
    { h: 0.16, type: 'server' },
    { h: 0.11, type: 'server' },
    { h: 0.06, type: 'switch' },
    { h: 0.06, type: 'switch' },
    { h: 0.16, type: 'server' },
    { h: 0.12, type: 'server' },
    { h: 0.06, type: 'switch' },
    { h: 0.16, type: 'server' },
    { h: 0.16, type: 'server' },
    { h: 0.06, type: 'switch' },
    { h: 0.11, type: 'server' }
  ];

  const unitD = cabinetD - 0.2;
  let currentY = footH + 0.075;
  for (let u = 0; u < unitSpecs.length; u++) {
    const spec = unitSpecs[u];
    const frontTex = createServerFrontTexture(THREE, u + 1, spec.type);
    const frontMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: frontTex,
      emissive: 0xffffff,
      emissiveMap: frontTex,
      emissiveIntensity: 0.35,
      metalness: 0.55,
      roughness: 0.38
    });

    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(mountW, spec.h - 0.008, unitD),
      frameMat
    );
    chassis.position.set(0, currentY + spec.h / 2, -0.02);
    group.add(chassis);

    const bezel = new THREE.Mesh(
      new THREE.PlaneGeometry(mountW - 0.004, spec.h - 0.01),
      frontMat
    );
    bezel.position.set(0, currentY + spec.h / 2, -0.02 + unitD / 2 + 0.002);
    group.add(bezel);

    currentY += spec.h + 0.006;
  }

  // Vertical cable management bundles running along left inner corner
  for (let b = 0; b < 4; b++) {
    const cable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, cabinetH - 0.18, 8),
      cableMats[b % cableMats.length]
    );
    cable.position.set(
      mountW / 2 + 0.035 + (b % 2) * 0.018,
      footH + cabinetH / 2,
      cabinetD / 2 - 0.08 - Math.floor(b / 2) * 0.02
    );
    group.add(cable);
  }

  // Top overhead cable ladder tray
  const trayBaseY = footH + cabinetH;
  const sideRailGeom = new THREE.BoxGeometry(0.025, trayH, cabinetD + 0.04);
  const trayL = new THREE.Mesh(sideRailGeom, railMat);
  trayL.position.set(-0.24, trayBaseY + trayH / 2, 0);
  group.add(trayL);

  const trayR = new THREE.Mesh(sideRailGeom, railMat);
  trayR.position.set(0.24, trayBaseY + trayH / 2, 0);
  group.add(trayR);

  // Rungs across top cable tray
  const rungGeom = new THREE.BoxGeometry(0.48, 0.018, 0.025);
  for (let z = -cabinetD / 2 + 0.08; z <= cabinetD / 2 - 0.08; z += 0.18) {
    const rung = new THREE.Mesh(rungGeom, railMat);
    rung.position.set(0, trayBaseY + 0.018, z);
    group.add(rung);
  }

  // Trunk cable bundle lying in the top ladder tray
  for (let i = 0; i < 3; i++) {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, cabinetD + 0.02, 8),
      cableMats[i]
    );
    trunk.rotation.x = Math.PI / 2;
    trunk.position.set(-0.08 + i * 0.06, trayBaseY + 0.044, 0);
    group.add(trunk);
  }

  setShadowRecursive(group);
  return group;
}
