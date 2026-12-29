export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  const W = 2.0;
  const H = 1.05;
  const D = 0.85;

  group.name = 'heavy_steel_workbench';
  group.userData = {
    id: '58',
    slug: 'heavy_steel_workbench',
    name: 'Banco de Trabajo Pesado',
    category: 'Taller y Combustible',
    coverType: 'low',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makeMesh(geom, mat) {
    const m = new THREE.Mesh(geom, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function createButcherBlockTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#8b6239';
    ctx.fillRect(0, 0, 512, 256);

    const strips = 12;
    const stripH = 256 / strips;
    let seed = 777;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let s = 0; s < strips; s++) {
      const y = s * stripH;
      const baseR = 122 + Math.floor((rand() - 0.5) * 34);
      const baseG = 86 + Math.floor((rand() - 0.5) * 26);
      const baseB = 52 + Math.floor((rand() - 0.5) * 18);
      ctx.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`;
      ctx.fillRect(0, y, 512, stripH);

      // Grain lines
      for (let g = 0; g < 16; g++) {
        ctx.fillStyle = `rgba(48, 30, 14, ${0.08 + rand() * 0.14})`;
        ctx.fillRect(0, y + rand() * stripH, 512, 1 + rand() * 1.5);
      }

      // Seam line
      ctx.fillStyle = 'rgba(35, 22, 10, 0.35)';
      ctx.fillRect(0, y, 512, 1.5);
    }

    // Subtle oil stains & workshop wear marks
    for (let i = 0; i < 18; i++) {
      const x = rand() * 512;
      const y = rand() * 256;
      const r = 10 + rand() * 32;
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, 'rgba(38, 28, 18, 0.25)');
      grad.addColorStop(1, 'rgba(38, 28, 18, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    return new THREE.CanvasTexture(canvas);
  }

  function createPegboardTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#3a3f45';
    ctx.fillRect(0, 0, 512, 128);

    // Subtle vertical metal ribbing
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let x = 0; x < 512; x += 64) {
      ctx.fillRect(x, 0, 2, 128);
    }

    // Peg holes grid
    ctx.fillStyle = '#181a1d';
    for (let x = 16; x < 512; x += 16) {
      for (let y = 16; y < 128; y += 16) {
        ctx.beginPath();
        ctx.arc(x, y, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return new THREE.CanvasTexture(canvas);
  }

  const woodMat = new THREE.MeshStandardMaterial({
    map: createButcherBlockTexture(),
    roughness: 0.72,
    metalness: 0.06
  });

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x2e343a,
    roughness: 0.56,
    metalness: 0.78
  });

  const shelfMat = new THREE.MeshStandardMaterial({
    color: 0x3b4148,
    roughness: 0.65,
    metalness: 0.72
  });

  const pegMat = new THREE.MeshStandardMaterial({
    map: createPegboardTexture(),
    roughness: 0.62,
    metalness: 0.65
  });

  const viseBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d4f82,
    roughness: 0.44,
    metalness: 0.68
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xbac0c6,
    roughness: 0.25,
    metalness: 0.92
  });

  const drawerRedMat = new THREE.MeshStandardMaterial({
    color: 0x99261d,
    roughness: 0.46,
    metalness: 0.55
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1c1c1e,
    roughness: 0.92,
    metalness: 0.08
  });

  const topY = 0.84;
  const topThick = 0.065;
  const legW = 0.07;
  const frameW = 1.88;
  const frameD = 0.74;

  // Heavy butcher-block tabletop
  const tabletop = makeMesh(new THREE.BoxGeometry(2.0, topThick, 0.84), woodMat);
  tabletop.position.set(0, topY - topThick / 2, 0);
  group.add(tabletop);

  // Protective steel front/side edge angle trim on tabletop
  const frontEdge = makeMesh(new THREE.BoxGeometry(2.008, 0.028, 0.012), frameMat);
  frontEdge.position.set(0, topY - topThick + 0.014, 0.422);
  group.add(frontEdge);

  // 4 heavy steel box-tube legs with leveling feet
  const legH = topY - topThick - 0.02;
  const footPlateGeom = new THREE.BoxGeometry(0.11, 0.02, 0.11);
  const legGeom = new THREE.BoxGeometry(legW, legH, legW);
  [-1, 1].forEach((sx) => {
    [-1, 1].forEach((sz) => {
      const lx = sx * (frameW / 2 - legW / 2);
      const lz = sz * (frameD / 2 - legW / 2);

      const foot = makeMesh(footPlateGeom, rubberMat);
      foot.position.set(lx, 0.01, lz);
      group.add(foot);

      const leg = makeMesh(legGeom, frameMat);
      leg.position.set(lx, 0.02 + legH / 2, lz);
      group.add(leg);
    });
  });

  // Upper apron rails under tabletop
  const apronY = topY - topThick - 0.045;
  const frontApron = makeMesh(new THREE.BoxGeometry(frameW - legW * 2, 0.08, 0.036), frameMat);
  frontApron.position.set(0, apronY, frameD / 2 - 0.022);
  group.add(frontApron);

  const backApron = makeMesh(new THREE.BoxGeometry(frameW - legW * 2, 0.08, 0.036), frameMat);
  backApron.position.set(0, apronY, -frameD / 2 + 0.022);
  group.add(backApron);

  [-1, 1].forEach((sx) => {
    const sideApron = makeMesh(new THREE.BoxGeometry(0.036, 0.08, frameD - legW * 2), frameMat);
    sideApron.position.set(sx * (frameW / 2 - 0.022), apronY, 0);
    group.add(sideApron);
  });

  // Lower steel storage shelf with side ribs
  const shelfY = 0.22;
  const lowerShelf = makeMesh(new THREE.BoxGeometry(frameW - 0.04, 0.03, frameD - 0.04), shelfMat);
  lowerShelf.position.set(0, shelfY, 0);
  group.add(lowerShelf);

  const shelfBackLip = makeMesh(new THREE.BoxGeometry(frameW - 0.04, 0.055, 0.018), frameMat);
  shelfBackLip.position.set(0, shelfY + 0.035, -frameD / 2 + 0.024);
  group.add(shelfBackLip);

  // Under-bench steel tool drawer on right side
  const drawerW = 0.54;
  const drawerH = 0.14;
  const drawerD = 0.56;
  const drawerHousing = makeMesh(new THREE.BoxGeometry(drawerW, drawerH, drawerD), frameMat);
  drawerHousing.position.set(0.55, topY - topThick - drawerH / 2 - 0.005, 0.06);
  group.add(drawerHousing);

  const drawerFront = makeMesh(new THREE.BoxGeometry(drawerW - 0.03, drawerH - 0.025, 0.02), drawerRedMat);
  drawerFront.position.set(0.55, topY - topThick - drawerH / 2 - 0.005, 0.06 + drawerD / 2 + 0.008);
  group.add(drawerFront);

  const drawerPull = makeMesh(new THREE.BoxGeometry(0.20, 0.018, 0.025), chromeMat);
  drawerPull.position.set(0.55, topY - topThick - drawerH / 2 - 0.005, 0.06 + drawerD / 2 + 0.028);
  group.add(drawerPull);

  // Low rear tool pegboard (keeps overall height at ~1.05m for low cover)
  const pegH = 0.21;
  const pegPanel = makeMesh(new THREE.BoxGeometry(1.94, pegH, 0.022), pegMat);
  pegPanel.position.set(0, topY + pegH / 2, -0.39);
  group.add(pegPanel);

  // Pegboard outer rim frame
  const pegTopBar = makeMesh(new THREE.BoxGeometry(1.96, 0.022, 0.03), frameMat);
  pegTopBar.position.set(0, topY + pegH, -0.39);
  group.add(pegTopBar);

  [-1, 1].forEach((sx) => {
    const pegPost = makeMesh(new THREE.BoxGeometry(0.026, pegH + 0.02, 0.032), frameMat);
    pegPost.position.set(sx * 0.975, topY + pegH / 2, -0.39);
    group.add(pegPost);
  });

  // Hanging tools on the low pegboard (wrenches + screwdriver)
  const wrenchSpecs = [
    { x: -0.56, len: 0.145, w: 0.016 },
    { x: -0.49, len: 0.125, w: 0.014 },
    { x: -0.42, len: 0.105, w: 0.012 }
  ];
  wrenchSpecs.forEach((ws) => {
    const shaft = makeMesh(new THREE.BoxGeometry(ws.w, ws.len, 0.008), chromeMat);
    shaft.position.set(ws.x, topY + pegH - 0.045 - ws.len / 2, -0.37);
    group.add(shaft);

    const head = makeMesh(new THREE.CylinderGeometry(ws.w * 1.15, ws.w * 1.15, 0.009, 10), chromeMat);
    head.rotation.x = Math.PI / 2;
    head.position.set(ws.x, topY + pegH - 0.045, -0.37);
    group.add(head);
  });

  // Bolted blue cast-iron bench vise on front-left corner
  const vise = new THREE.Group();
  const baseFlange = makeMesh(new THREE.CylinderGeometry(0.095, 0.105, 0.026, 16), viseBlueMat);
  baseFlange.position.y = 0.013;
  vise.add(baseFlange);

  // Mounting bolts
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.4;
    const bolt = makeMesh(new THREE.CylinderGeometry(0.011, 0.011, 0.014, 6), chromeMat);
    bolt.position.set(Math.cos(a) * 0.075, 0.032, Math.sin(a) * 0.075);
    vise.add(bolt);
  }

  // Fixed rear jaw + anvil horn
  const rearTower = makeMesh(new THREE.BoxGeometry(0.11, 0.125, 0.12), viseBlueMat);
  rearTower.position.set(0, 0.088, -0.02);
  vise.add(rearTower);

  const rearJaw = makeMesh(new THREE.BoxGeometry(0.145, 0.055, 0.03), chromeMat);
  rearJaw.position.set(0, 0.132, 0.038);
  vise.add(rearJaw);

  // Movable front jaw + slide bar
  const slideBar = makeMesh(new THREE.BoxGeometry(0.056, 0.045, 0.16), viseBlueMat);
  slideBar.position.set(0, 0.068, 0.06);
  vise.add(slideBar);

  const frontTower = makeMesh(new THREE.BoxGeometry(0.115, 0.115, 0.048), viseBlueMat);
  frontTower.position.set(0, 0.095, 0.125);
  vise.add(frontTower);

  const frontJaw = makeMesh(new THREE.BoxGeometry(0.145, 0.055, 0.028), chromeMat);
  frontJaw.position.set(0, 0.132, 0.105);
  vise.add(frontJaw);

  // Lead screw & T-handle bar
  const screwKnob = makeMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 12), chromeMat);
  screwKnob.rotation.x = Math.PI / 2;
  screwKnob.position.set(0, 0.076, 0.168);
  vise.add(screwKnob);

  const tBar = makeMesh(new THREE.CylinderGeometry(0.009, 0.009, 0.19, 10), chromeMat);
  tBar.rotation.z = Math.PI / 2 + 0.35;
  tBar.position.set(0, 0.076, 0.185);
  vise.add(tBar);

  vise.position.set(-0.74, topY, 0.24);
  group.add(vise);

  // Small metal oil can & red toolbox resting on lower shelf
  const toolBox = makeMesh(new THREE.BoxGeometry(0.42, 0.19, 0.22), drawerRedMat);
  toolBox.position.set(-0.48, shelfY + 0.015 + 0.095, 0.04);
  group.add(toolBox);

  const tbHandle = makeMesh(new THREE.BoxGeometry(0.18, 0.016, 0.02), chromeMat);
  tbHandle.position.set(-0.48, shelfY + 0.015 + 0.205, 0.04);
  group.add(tbHandle);

  const hammerHandle = makeMesh(new THREE.CylinderGeometry(0.012, 0.014, 0.30, 8), woodMat);
  hammerHandle.rotation.set(0, 0.45, Math.PI / 2);
  hammerHandle.position.set(0.28, topY + 0.014, 0.05);
  group.add(hammerHandle);

  const hammerHead = makeMesh(new THREE.BoxGeometry(0.095, 0.032, 0.032), frameMat);
  hammerHead.position.set(0.41, topY + 0.016, -0.015);
  hammerHead.rotation.y = 0.45;
  group.add(hammerHead);

  return group;
}
