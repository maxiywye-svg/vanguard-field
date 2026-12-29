export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  const W = 1.1;
  const H = 0.88;
  const D = 0.55;

  group.name = 'red_jerry_can_rack';
  group.userData = {
    id: '57',
    slug: 'red_jerry_can_rack',
    name: 'Estante de Bidones Jerry Can',
    category: 'Taller y Combustible',
    coverType: 'low',
    destructible: true,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makeMesh(geom, mat) {
    const m = new THREE.Mesh(geom, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function createFuelLabelTexture(text) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#9e1c16';
    ctx.fillRect(0, 0, 256, 128);

    // Worn yellow hazard stripe
    ctx.fillStyle = '#d4a017';
    ctx.fillRect(10, 14, 236, 14);
    ctx.fillRect(10, 100, 236, 14);

    ctx.fillStyle = '#f2e8d5';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 64);

    return new THREE.CanvasTexture(canvas);
  }

  const rackSteelMat = new THREE.MeshStandardMaterial({
    color: 0x303438,
    roughness: 0.62,
    metalness: 0.78
  });

  const weldMat = new THREE.MeshStandardMaterial({
    color: 0x202225,
    roughness: 0.75,
    metalness: 0.7
  });

  const canRedMat = new THREE.MeshStandardMaterial({
    color: 0xa61d17,
    roughness: 0.42,
    metalness: 0.38
  });

  const canDarkRedMat = new THREE.MeshStandardMaterial({
    color: 0x7e1410,
    roughness: 0.5,
    metalness: 0.42
  });

  const capMetalMat = new THREE.MeshStandardMaterial({
    color: 0x5c6268,
    roughness: 0.38,
    metalness: 0.85
  });

  const gasketMat = new THREE.MeshStandardMaterial({
    color: 0x1e1e1e,
    roughness: 0.9,
    metalness: 0.1
  });

  const labelMat = new THREE.MeshStandardMaterial({
    map: createFuelLabelTexture('NAFTA 20L'),
    roughness: 0.55,
    metalness: 0.25
  });

  const dangerYellowMat = new THREE.MeshStandardMaterial({
    color: 0xd19c17,
    roughness: 0.52,
    metalness: 0.2
  });

  // Low welded steel rack frame
  const rackW = 1.06;
  const rackD = 0.50;
  const trayY = 0.11;
  const sideH = 0.40;
  const tube = 0.032;

  // 4 corner posts (resting on Y=0 with foot plates)
  const footGeom = new THREE.BoxGeometry(0.068, 0.014, 0.068);
  const postGeom = new THREE.BoxGeometry(tube, sideH, tube);
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      const px = sx * (rackW / 2 - tube / 2);
      const pz = sz * (rackD / 2 - tube / 2);

      const foot = makeMesh(footGeom, weldMat);
      foot.position.set(px, 0.007, pz);
      group.add(foot);

      const post = makeMesh(postGeom, rackSteelMat);
      post.position.set(px, sideH / 2 + 0.01, pz);
      group.add(post);
    });
  });

  // Tray deck rails & slatted bottom support
  const frontRail = makeMesh(new THREE.BoxGeometry(rackW, 0.035, tube), rackSteelMat);
  frontRail.position.set(0, trayY, rackD / 2 - tube / 2);
  group.add(frontRail);

  const backRail = makeMesh(new THREE.BoxGeometry(rackW, 0.035, tube), rackSteelMat);
  backRail.position.set(0, trayY, -rackD / 2 + tube / 2);
  group.add(backRail);

  [-1, 1].forEach((sx) => {
    const endRail = makeMesh(new THREE.BoxGeometry(tube, 0.035, rackD - tube * 2), rackSteelMat);
    endRail.position.set(sx * (rackW / 2 - tube / 2), trayY, 0);
    group.add(endRail);
  });

  // Deck slats
  for (let i = -3; i <= 3; i++) {
    const slat = makeMesh(new THREE.BoxGeometry(0.09, 0.016, rackD - 0.04), weldMat);
    slat.position.set(i * 0.135, trayY + 0.006, 0);
    group.add(slat);
  }

  // Containment lip bar around upper side of rack
  const guardY = trayY + 0.25;
  const frontGuard = makeMesh(new THREE.BoxGeometry(rackW, 0.026, 0.022), dangerYellowMat);
  frontGuard.position.set(0, guardY, rackD / 2 - tube / 2);
  group.add(frontGuard);

  const backGuard = makeMesh(new THREE.BoxGeometry(rackW, 0.026, 0.022), rackSteelMat);
  backGuard.position.set(0, guardY, -rackD / 2 + tube / 2);
  group.add(backGuard);

  [-1, 1].forEach((sx) => {
    const sideGuard = makeMesh(new THREE.BoxGeometry(0.022, 0.026, rackD - tube * 2), rackSteelMat);
    sideGuard.position.set(sx * (rackW / 2 - tube / 2), guardY, 0);
    group.add(sideGuard);
  });

  // Internal dividers separating the 3 jerry cans
  [-0.172, 0.172].forEach((dx) => {
    const divBar = makeMesh(new THREE.BoxGeometry(0.018, 0.24, rackD - tube * 2), rackSteelMat);
    divBar.position.set(dx, trayY + 0.13, 0);
    group.add(divBar);
  });

  // Locking retention bar with clasp on front
  const lockRod = makeMesh(new THREE.CylinderGeometry(0.009, 0.009, rackW + 0.02, 10), capMetalMat);
  lockRod.rotation.z = Math.PI / 2;
  lockRod.position.set(0, guardY + 0.055, rackD / 2 - 0.018);
  group.add(lockRod);

  // Classic 20L steel jerry can builder
  function createJerryCan(withLabel) {
    const can = new THREE.Group();
    const cW = 0.22;
    const cH = 0.62;
    const cD = 0.36;

    // Main stamped body (slightly beveled visual via layered core + rim)
    const body = makeMesh(new THREE.BoxGeometry(cW, cH, cD), canRedMat);
    body.position.y = cH / 2;
    can.add(body);

    // Recessed perimeter seam flange
    const seam = makeMesh(new THREE.BoxGeometry(cW * 0.12, cH + 0.012, cD + 0.012), canDarkRedMat);
    seam.position.y = cH / 2;
    can.add(seam);

    // Classic X-stamped side reinforcement ribs
    [-1, 1].forEach((sx) => {
      const ribLen = 0.26;
      const r1 = makeMesh(new THREE.BoxGeometry(0.016, 0.028, ribLen), canDarkRedMat);
      r1.position.set(sx * (cW / 2 + 0.004), cH * 0.48, 0);
      r1.rotation.x = 0.78;
      can.add(r1);

      const r2 = makeMesh(new THREE.BoxGeometry(0.016, 0.028, ribLen), canDarkRedMat);
      r2.position.set(sx * (cW / 2 + 0.004), cH * 0.48, 0);
      r2.rotation.x = -0.78;
      can.add(r2);

      // Recessed outer frame box on side
      const topRib = makeMesh(new THREE.BoxGeometry(0.012, 0.018, cD * 0.72), canDarkRedMat);
      topRib.position.set(sx * (cW / 2 + 0.003), cH * 0.80, 0);
      can.add(topRib);

      const botRib = makeMesh(new THREE.BoxGeometry(0.012, 0.018, cD * 0.72), canDarkRedMat);
      botRib.position.set(sx * (cW / 2 + 0.003), cH * 0.16, 0);
      can.add(botRib);
    });

    if (withLabel) {
      const label = makeMesh(new THREE.PlaneGeometry(0.18, 0.09), labelMat);
      label.position.set(0, cH * 0.56, cD / 2 + 0.007);
      can.add(label);
    }

    // Triple-bar handle on top rear of the can
    const handleY = cH + 0.068;
    const handleLen = 0.21;
    const barZOffsets = [-0.048, 0, 0.048];
    barZOffsets.forEach((xOff) => {
      const bar = makeMesh(
        new THREE.CylinderGeometry(0.013, 0.013, handleLen, 10),
        xOff === 0 ? canDarkRedMat : canRedMat
      );
      bar.rotation.x = Math.PI / 2;
      bar.position.set(xOff, handleY, -0.048);
      can.add(bar);
    });

    // Front & rear riser pillars for the triple handle
    [-0.14, 0.044].forEach((zOff) => {
      [-0.048, 0, 0.048].forEach((xOff) => {
        const riser = makeMesh(new THREE.BoxGeometry(0.022, 0.08, 0.026), canRedMat);
        riser.position.set(xOff, cH + 0.036, zOff);
        can.add(riser);
      });
    });

    // Spout neck, flip cap & locking pin at front top corner
    const neck = makeMesh(new THREE.CylinderGeometry(0.036, 0.042, 0.068, 14), canDarkRedMat);
    neck.position.set(0, cH + 0.034, 0.125);
    neck.rotation.x = 0.34;
    can.add(neck);

    const gasket = makeMesh(new THREE.CylinderGeometry(0.039, 0.039, 0.012, 14), gasketMat);
    gasket.position.set(0, cH + 0.062, 0.136);
    gasket.rotation.x = 0.34;
    can.add(gasket);

    const cap = makeMesh(new THREE.CylinderGeometry(0.042, 0.042, 0.022, 14), capMetalMat);
    cap.position.set(0, cH + 0.075, 0.141);
    cap.rotation.x = 0.34;
    can.add(cap);

    const latch = makeMesh(new THREE.BoxGeometry(0.022, 0.065, 0.016), capMetalMat);
    latch.position.set(0, cH + 0.056, 0.172);
    latch.rotation.x = 0.34;
    can.add(latch);

    // Subtle breather nub
    const vent = makeMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.022, 8), capMetalMat);
    vent.position.set(0.058, cH + 0.011, 0.095);
    can.add(vent);

    return can;
  }

  // Place 3 jerry cans inside the rack tray
  const canPositions = [
    { x: -0.34, rotY: 0.04, label: true },
    { x: 0.0, rotY: -0.02, label: false },
    { x: 0.34, rotY: 0.03, label: true }
  ];
  const deckTopY = trayY + 0.014;
  canPositions.forEach((cfg) => {
    const can = createJerryCan(cfg.label);
    can.position.set(cfg.x, deckTopY, 0);
    can.rotation.y = cfg.rotY;
    group.add(can);
  });

  // Grounded drip pan inset under the deck slats
  const dripPan = makeMesh(new THREE.BoxGeometry(rackW - 0.1, 0.015, rackD - 0.09), weldMat);
  dripPan.position.set(0, trayY - 0.018, 0);
  group.add(dripPan);

  return group;
}
