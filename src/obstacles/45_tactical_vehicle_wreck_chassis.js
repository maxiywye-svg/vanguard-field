export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  group.name = 'tactical_vehicle_wreck_chassis';

  const W = 2.6;
  const H = 1.45;
  const D = 1.65;

  group.userData = {
    id: '45',
    slug: 'tactical_vehicle_wreck_chassis',
    name: 'Chasis Blindado de Cobertura',
    category: 'Props Urbanos Tácticos',
    coverType: 'mid',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makeCanvasTexture(width, height, drawFn) {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, width, height);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  function addMesh(geometry, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, parent = group) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  const hullTex = makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#565947';
    ctx.fillRect(0, 0, w, h);
    // Worn paint mottling
    for (let i = 0; i < 3200; i++) {
      const px = (i * 97) % w;
      const py = (i * 61 + Math.floor(i / 22) * 19) % h;
      ctx.fillStyle = i % 4 === 0 ? 'rgba(92,62,40,0.34)' : 'rgba(38,40,32,0.3)';
      ctx.fillRect(px, py, 3, 2);
    }
    // Scorch / rust streaks
    const grad = ctx.createRadialGradient(w * 0.65, h * 0.35, 10, w * 0.65, h * 0.35, 130);
    grad.addColorStop(0, 'rgba(32,26,22,0.52)');
    grad.addColorStop(1, 'rgba(32,26,22,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Tactical ID stencil
    ctx.fillStyle = 'rgba(225,220,198,0.62)';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('TAC-07', 24, 52);
  });

  const crackedGlassTex = makeCanvasTexture(256, 128, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#2a414c');
    grad.addColorStop(1, '#14232a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Dust rim
    ctx.fillStyle = 'rgba(130,122,108,0.28)';
    ctx.fillRect(0, h - 20, w, 20);
    // Bullet impact spiderwebs
    const impacts = [
      { x: 76, y: 54, r: 46 },
      { x: 184, y: 68, r: 38 }
    ];
    impacts.forEach((imp) => {
      ctx.strokeStyle = 'rgba(220,235,242,0.85)';
      ctx.lineWidth = 1.6;
      for (let a = 0; a < 10; a++) {
        const ang = (a / 10) * Math.PI * 2 + (a % 2) * 0.14;
        ctx.beginPath();
        ctx.moveTo(imp.x, imp.y);
        ctx.lineTo(imp.x + Math.cos(ang) * imp.r, imp.y + Math.sin(ang) * imp.r);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(205,222,232,0.55)';
      ctx.lineWidth = 1.1;
      [0.3, 0.58, 0.85].forEach((s) => {
        ctx.beginPath();
        ctx.arc(imp.x, imp.y, imp.r * s, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.fillStyle = 'rgba(235,245,250,0.92)';
      ctx.beginPath();
      ctx.arc(imp.x, imp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  const hullMat = new THREE.MeshStandardMaterial({
    color: options.bodyColor || 0xffffff,
    map: hullTex || null,
    roughness: 0.72,
    metalness: 0.45
  });

  const armorMat = new THREE.MeshStandardMaterial({
    color: options.bodyColor || 0x4f5341,
    roughness: 0.68,
    metalness: 0.5
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x222529,
    roughness: 0.52,
    metalness: 0.78
  });

  const rustSteelMat = new THREE.MeshStandardMaterial({
    color: 0x4b382c,
    roughness: 0.82,
    metalness: 0.52
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x191a1c,
    roughness: 0.92,
    metalness: 0.04
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x3b3f36,
    roughness: 0.58,
    metalness: 0.68
  });

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: crackedGlassTex || null,
    roughness: 0.16,
    metalness: 0.78
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xc2c6be,
    roughness: 0.25,
    metalness: 0.4
  });

  const shackleMat = new THREE.MeshStandardMaterial({
    color: 0x8d2b24,
    roughness: 0.64,
    metalness: 0.48
  });

  // Vehicle faces +X. Total X span: -1.30 to +1.30 (2.60m), Z span: -0.825 to +0.825 (1.65m), Y: 0 to 1.45m.

  // 1. Heavy-duty off-road tactical wheels (grounded EXACTLY at Y = 0)
  const wheelR = 0.37;
  const wheelWidth = 0.22;
  const wheelCoords = [
    [0.6, -0.715],
    [0.6, 0.715],
    [-0.78, -0.715],
    [-0.78, 0.715]
  ];

  wheelCoords.forEach(([wx, wz]) => {
    const wheel = new THREE.Group();
    wheel.position.set(wx, wheelR, wz);
    group.add(wheel);

    // Main rubber tire
    addMesh(new THREE.CylinderGeometry(wheelR, wheelR, wheelWidth, 24), tireMat, 0, 0, 0, Math.PI / 2, 0, 0, wheel);
    // Sidewall rounded torus bevels
    const zSign = wz > 0 ? 1 : -1;
    addMesh(new THREE.TorusGeometry(wheelR - 0.055, 0.055, 10, 24), tireMat, 0, 0, zSign * (wheelWidth / 2 - 0.03), 0, 0, 0, wheel);
    // Chunky tread lugs around tire perimeter
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      addMesh(
        new THREE.BoxGeometry(0.06, 0.025, wheelWidth + 0.008),
        tireMat,
        Math.cos(ang) * (wheelR - 0.005),
        Math.sin(ang) * (wheelR - 0.005),
        0,
        0,
        0,
        ang + Math.PI / 2,
        wheel
      );
    }
    // Deep-dish armored steel rim
    addMesh(new THREE.CylinderGeometry(0.215, 0.215, wheelWidth + 0.014, 16), rimMat, 0, 0, 0, Math.PI / 2, 0, 0, wheel);
    // Center armored hub
    addMesh(new THREE.CylinderGeometry(0.085, 0.098, 0.075, 10), darkSteelMat, 0, 0, zSign * (wheelWidth / 2 + 0.018), Math.PI / 2, 0, 0, wheel);
    // Lug nuts ring
    for (let b = 0; b < 8; b++) {
      const ang = (b / 8) * Math.PI * 2;
      addMesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.03, 6),
        darkSteelMat,
        Math.cos(ang) * 0.14,
        Math.sin(ang) * 0.14,
        zSign * (wheelWidth / 2 + 0.012),
        Math.PI / 2,
        0,
        0,
        wheel
      );
    }
  });

  // 2. Ladder chassis frame rails, axles & underbody skid plate
  addMesh(new THREE.BoxGeometry(2.38, 0.13, 0.11), darkSteelMat, -0.02, 0.38, -0.44);
  addMesh(new THREE.BoxGeometry(2.38, 0.13, 0.11), darkSteelMat, -0.02, 0.38, 0.44);
  // Axle housings & differential pumpkins
  [0.6, -0.78].forEach((ax) => {
    addMesh(new THREE.CylinderGeometry(0.055, 0.055, 1.38, 12), rustSteelMat, ax, wheelR, 0, Math.PI / 2, 0, 0);
    addMesh(new THREE.SphereGeometry(0.11, 10, 10), rustSteelMat, ax, wheelR, 0.06);
  });
  // Floor tub / armored underbelly
  addMesh(new THREE.BoxGeometry(2.14, 0.08, 1.06), darkSteelMat, -0.06, 0.46, 0);
  // Angled front skid plate
  addMesh(new THREE.BoxGeometry(0.46, 0.04, 0.96), rustSteelMat, 0.96, 0.39, 0, 0, 0, 0.42);

  // 3. Heavy armored front bumper & tubular bull bar (mataburros) extending to X = +1.30
  addMesh(new THREE.BoxGeometry(0.18, 0.22, 1.62), darkSteelMat, 1.08, 0.56, 0);
  // Bumper chamfered side wings
  addMesh(new THREE.BoxGeometry(0.16, 0.18, 0.26), darkSteelMat, 1.02, 0.55, -0.68, 0, 0.28, 0);
  addMesh(new THREE.BoxGeometry(0.16, 0.18, 0.26), darkSteelMat, 1.02, 0.55, 0.68, 0, -0.28, 0);
  // Tow shackles
  [-0.38, 0.38].forEach((sz) => {
    addMesh(new THREE.TorusGeometry(0.042, 0.014, 8, 12), shackleMat, 1.19, 0.54, sz, 0, Math.PI / 2, 0);
  });

  // Tubular bull bar (mataburros)
  [-0.34, 0.34].forEach((bz) => {
    // Lower vertical riser
    addMesh(new THREE.CylinderGeometry(0.028, 0.028, 0.36, 10), darkSteelMat, 1.24, 0.72, bz, 0, 0, 0.18);
    // Upper angled brush guard tube
    addMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.3, 10), darkSteelMat, 1.18, 0.98, bz, 0, 0, 0.52);
  });
  // Horizontal bull bar cross tubes
  addMesh(new THREE.CylinderGeometry(0.028, 0.028, 0.74, 10), darkSteelMat, 1.272, 0.88, 0, Math.PI / 2, 0, 0);
  addMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.68, 10), darkSteelMat, 1.22, 0.66, 0, Math.PI / 2, 0, 0);
  addMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.74, 10), darkSteelMat, 1.14, 1.08, 0, Math.PI / 2, 0, 0);
  // Side headlight brush hoops
  [-0.56, 0.56].forEach((hz) => {
    addMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.44, 8), darkSteelMat, 1.16, 0.85, hz, Math.PI / 2, 0, 0);
    addMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 8), darkSteelMat, 1.12, 0.74, hz * 1.28);
  });

  // 4. Hood, radiator grille & armored front fenders (X = +0.16 to +1.06)
  // Engine core box
  addMesh(new THREE.BoxGeometry(0.88, 0.48, 1.06), hullMat, 0.6, 0.74, 0);
  // Sloped top armored hood plate
  addMesh(new THREE.BoxGeometry(0.92, 0.08, 1.14), hullMat, 0.59, 0.99, 0, 0, 0, -0.1);
  // Raised center hood power bulge
  addMesh(new THREE.BoxGeometry(0.66, 0.055, 0.52), armorMat, 0.54, 1.045, 0, 0, 0, -0.1);
  // Side cooling louver vents
  [-1, 1].forEach((side) => {
    for (let v = 0; v < 4; v++) {
      addMesh(new THREE.BoxGeometry(0.07, 0.18, 0.03), darkSteelMat, 0.42 + v * 0.11, 0.84, side * 0.55);
    }
  });

  // Front radiator grille frame & vertical slats
  addMesh(new THREE.BoxGeometry(0.06, 0.34, 0.82), darkSteelMat, 1.03, 0.82, 0);
  for (let s = -3; s <= 3; s++) {
    addMesh(new THREE.BoxGeometry(0.05, 0.28, 0.035), armorMat, 1.06, 0.82, s * 0.1);
  }
  // Armored headlight bezels
  [-0.56, 0.56].forEach((lz, i) => {
    addMesh(new THREE.BoxGeometry(0.07, 0.16, 0.22), darkSteelMat, 1.02, 0.82, lz);
    addMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 12), i === 0 ? headlightMat : rustSteelMat, 1.055, 0.82, lz, 0, 0, Math.PI / 2);
  });

  // Flared wheel-arch fenders (front & rear)
  [-1, 1].forEach((side) => {
    addMesh(new THREE.BoxGeometry(0.68, 0.07, 0.3), armorMat, 0.6, 0.85, side * 0.675);
    addMesh(new THREE.BoxGeometry(0.24, 0.06, 0.28), armorMat, 0.92, 0.77, side * 0.665, 0, 0, -0.58);
    addMesh(new THREE.BoxGeometry(0.24, 0.06, 0.28), armorMat, 0.28, 0.77, side * 0.665, 0, 0, 0.58);
    // Rear mudguard flares
    addMesh(new THREE.BoxGeometry(0.68, 0.07, 0.3), armorMat, -0.78, 0.85, side * 0.675);
  });

  // 5. Low-profile armored cab (X = -0.78 to +0.20, Y = 0.50 to 1.45)
  // Lower cab body
  addMesh(new THREE.BoxGeometry(0.98, 0.54, 1.38), hullMat, -0.3, 0.76, 0);
  // Side armored doors & recessed handles
  [-1, 1].forEach((side) => {
    addMesh(new THREE.BoxGeometry(0.76, 0.48, 0.04), armorMat, -0.26, 0.77, side * 0.7);
    addMesh(new THREE.BoxGeometry(0.11, 0.03, 0.04), darkSteelMat, -0.52, 0.92, side * 0.73);
    // Side armored vision slit frame & glass
    addMesh(new THREE.BoxGeometry(0.46, 0.21, 0.045), darkSteelMat, -0.24, 1.18, side * 0.67);
    addMesh(new THREE.BoxGeometry(0.38, 0.14, 0.05), glassMat, -0.24, 1.18, side * 0.67);
  });

  // Upper cab greenhouse structure
  addMesh(new THREE.BoxGeometry(0.76, 0.36, 1.28), armorMat, -0.36, 1.21, 0);
  // Sloped armored split windshield with bullet cracks
  addMesh(new THREE.BoxGeometry(0.08, 0.39, 1.26), darkSteelMat, 0.08, 1.2, 0, 0, 0, 0.36);
  // Left & right cracked ballistic windshield panes
  addMesh(new THREE.BoxGeometry(0.04, 0.29, 0.52), glassMat, 0.115, 1.2, -0.29, 0, 0, 0.36);
  addMesh(new THREE.BoxGeometry(0.04, 0.29, 0.52), glassMat, 0.115, 1.2, 0.29, 0, 0, 0.36);
  // Heavy steel center mullion
  addMesh(new THREE.BoxGeometry(0.095, 0.35, 0.075), darkSteelMat, 0.105, 1.2, 0, 0, 0, 0.36);

  // Armored roof plate & hatch (exact peak at Y = 1.45)
  addMesh(new THREE.BoxGeometry(0.84, 0.06, 1.32), armorMat, -0.34, 1.4, 0);
  // Roof turret/escape hatch ring (top = 1.45)
  addMesh(new THREE.CylinderGeometry(0.28, 0.3, 0.04, 16), darkSteelMat, -0.34, 1.43, 0);

  // 6. Stubbed armored rear bulkhead & flatbed deck (X = -1.30 to -0.78)
  addMesh(new THREE.BoxGeometry(0.52, 0.12, 1.34), rustSteelMat, -1.04, 0.52, 0);
  // Side low armored cargo walls
  addMesh(new THREE.BoxGeometry(0.52, 0.36, 0.06), hullMat, -1.04, 0.72, -0.64);
  addMesh(new THREE.BoxGeometry(0.52, 0.36, 0.06), hullMat, -1.04, 0.72, 0.64);
  // Rear tailgate bumper strip reaching X = -1.30
  addMesh(new THREE.BoxGeometry(0.06, 0.16, 1.38), darkSteelMat, -1.27, 0.54, 0);
  // Exhaust pipe stub along right rear flank
  addMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.62, 10), rustSteelMat, -0.72, 1.06, 0.735);
  // Jerrycan mounted on left rear bed
  addMesh(new THREE.BoxGeometry(0.18, 0.32, 0.28), shackleMat, -1.04, 0.74, -0.44);

  return group;
}
