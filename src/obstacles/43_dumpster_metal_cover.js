export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  group.name = 'dumpster_metal_cover';

  const W = 2.0;
  const H = 1.35;
  const D = 1.2;

  group.userData = {
    id: '43',
    slug: 'dumpster_metal_cover',
    name: 'Contenedor Metálico de Basura',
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

  const metalBodyTex = makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2f5a41';
    ctx.fillRect(0, 0, w, h);
    // Subtle corrugated shading bands
    for (let x = 0; x < w; x += 32) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(x, 0, 10, h);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(x + 18, 0, 10, h);
    }
    // Lower dirt / rust wear
    const grad = ctx.createLinearGradient(0, h * 0.65, 0, h);
    grad.addColorStop(0, 'rgba(65,45,30,0)');
    grad.addColorStop(1, 'rgba(55,36,24,0.62)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, h * 0.65, w, h * 0.35);
    // Scratches and grime specks
    for (let i = 0; i < 1800; i++) {
      const px = (i * 113) % w;
      const py = (i * 67 + Math.floor(i / 25) * 17) % h;
      ctx.fillStyle = i % 5 === 0 ? 'rgba(130,90,55,0.28)' : 'rgba(25,35,28,0.25)';
      ctx.fillRect(px, py, 3, 2);
    }
    // Stencil mark
    ctx.fillStyle = 'rgba(232,226,204,0.68)';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('RESIDUOS', 26, 56);
    ctx.strokeStyle = 'rgba(232,226,204,0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 28, 152, 42);
  });

  const lidTex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1b1d20';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1200; i++) {
      const px = (i * 89) % w;
      const py = (i * 47 + Math.floor(i / 18) * 13) % h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(55,58,64,0.25)' : 'rgba(12,14,16,0.35)';
      ctx.fillRect(px, py, 2, 2);
    }
  });

  const bodyMat = new THREE.MeshStandardMaterial({
    color: options.bodyColor || 0xffffff,
    map: metalBodyTex || null,
    roughness: 0.62,
    metalness: 0.58
  });

  const greenSteelMat = new THREE.MeshStandardMaterial({
    color: options.bodyColor || 0x2d573e,
    roughness: 0.58,
    metalness: 0.62
  });

  const darkGreenMat = new THREE.MeshStandardMaterial({
    color: 0x22412e,
    roughness: 0.64,
    metalness: 0.56
  });

  const lidMat = new THREE.MeshStandardMaterial({
    color: 0x1e2024,
    map: lidTex || null,
    roughness: 0.72,
    metalness: 0.08
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x62686e,
    roughness: 0.38,
    metalness: 0.85
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x25292d,
    roughness: 0.48,
    metalness: 0.78
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x17181a,
    roughness: 0.9,
    metalness: 0.05
  });

  const warningMat = new THREE.MeshStandardMaterial({
    color: 0xd99b1e,
    roughness: 0.65,
    metalness: 0.15
  });

  // 1. 4 Swivel caster wheels grounded EXACTLY at Y = 0
  const wheelRadius = 0.075;
  const wheelPositions = [
    [-0.72, -0.39],
    [0.72, -0.39],
    [-0.72, 0.39],
    [0.72, 0.39]
  ];

  wheelPositions.forEach(([wx, wz], idx) => {
    const caster = new THREE.Group();
    caster.position.set(wx, 0, wz);
    caster.rotation.y = idx < 2 ? 0.18 : -0.12;
    group.add(caster);

    // Rubber tire (center at Y = wheelRadius -> bottom at Y = 0.0)
    addMesh(new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.048, 16), rubberMat, 0, wheelRadius, 0, Math.PI / 2, 0, 0, caster);
    // Steel rim hub
    addMesh(new THREE.CylinderGeometry(0.038, 0.038, 0.054, 12), steelMat, 0, wheelRadius, 0, Math.PI / 2, 0, 0, caster);
    // Axle bolt
    addMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.076, 8), darkSteelMat, 0, wheelRadius, 0, Math.PI / 2, 0, 0, caster);
    // U-fork arms
    addMesh(new THREE.BoxGeometry(0.036, 0.11, 0.01), darkSteelMat, 0, 0.12, -0.032, 0, 0, 0, caster);
    addMesh(new THREE.BoxGeometry(0.036, 0.11, 0.01), darkSteelMat, 0, 0.12, 0.032, 0, 0, 0, caster);
    // Swivel collar & top mounting plate
    addMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 12), steelMat, 0, 0.175, 0, 0, 0, 0, caster);
    addMesh(new THREE.BoxGeometry(0.11, 0.018, 0.11), darkSteelMat, 0, 0.194, 0, 0, 0, 0, caster);
  });

  // 2. Underbody steel chassis rails (Y = 0.203 to 0.25)
  addMesh(new THREE.BoxGeometry(1.68, 0.048, 0.96), darkGreenMat, 0, 0.226, 0);
  addMesh(new THREE.BoxGeometry(1.66, 0.035, 0.12), darkSteelMat, 0, 0.21, -0.39);
  addMesh(new THREE.BoxGeometry(1.66, 0.035, 0.12), darkSteelMat, 0, 0.21, 0.39);

  // 3. Tapered trapezoidal dumpster body (Y = 0.25 to 1.22, height 0.97)
  // Built via ExtrudeGeometry along X so side walls flare cleanly outward toward the top
  const shape = new THREE.Shape();
  const botHalfD = 0.46;
  const topHalfD = 0.56;
  const bodyBotY = 0.25;
  const bodyTopY = 1.22;
  shape.moveTo(-botHalfD, bodyBotY);
  shape.lineTo(botHalfD, bodyBotY);
  shape.lineTo(topHalfD, bodyTopY);
  shape.lineTo(-topHalfD, bodyTopY);
  shape.closePath();

  const bodyLen = 1.82;
  const extrudeGeom = new THREE.ExtrudeGeometry(shape, {
    depth: bodyLen,
    bevelEnabled: false
  });
  extrudeGeom.rotateY(Math.PI / 2);
  extrudeGeom.translate(-bodyLen / 2, 0, 0);
  addMesh(extrudeGeom, bodyMat, 0, 0, 0);

  // Corrugated vertical steel ribs on front & back angled walls
  const slopeAngle = Math.atan2(topHalfD - botHalfD, bodyTopY - bodyBotY);
  const ribLen = Math.hypot(topHalfD - botHalfD, bodyTopY - bodyBotY) - 0.08;
  const ribXPositions = [-0.72, -0.36, 0, 0.36, 0.72];

  ribXPositions.forEach((rx) => {
    // Front wall rib (+Z)
    addMesh(new THREE.BoxGeometry(0.05, ribLen, 0.032), greenSteelMat, rx, 0.735, 0.515, slopeAngle, 0, 0);
    // Back wall rib (-Z)
    addMesh(new THREE.BoxGeometry(0.05, ribLen, 0.032), greenSteelMat, rx, 0.735, -0.515, -slopeAngle, 0, 0);
  });

  // Horizontal reinforcing belt beams along front & back
  addMesh(new THREE.BoxGeometry(1.86, 0.06, 0.036), darkGreenMat, 0, 0.54, 0.505, slopeAngle, 0, 0);
  addMesh(new THREE.BoxGeometry(1.86, 0.06, 0.036), darkGreenMat, 0, 0.94, 0.546, slopeAngle, 0, 0);
  addMesh(new THREE.BoxGeometry(1.86, 0.06, 0.036), darkGreenMat, 0, 0.54, -0.505, -slopeAngle, 0, 0);
  addMesh(new THREE.BoxGeometry(1.86, 0.06, 0.036), darkGreenMat, 0, 0.94, -0.546, -slopeAngle, 0, 0);

  // Side vertical reinforcing ribs
  [-1, 1].forEach((side) => {
    [-0.24, 0.24].forEach((rz) => {
      addMesh(new THREE.BoxGeometry(0.032, 0.88, 0.055), greenSteelMat, side * 0.916, 0.72, rz);
    });
  });

  // Drain plug on lower front-right corner
  addMesh(new THREE.CylinderGeometry(0.024, 0.024, 0.04, 10), darkSteelMat, 0.78, 0.34, 0.485, Math.PI / 2, 0, 0);

  // Reflective corner warning strips on front
  addMesh(new THREE.BoxGeometry(0.14, 0.04, 0.015), warningMat, -0.82, 1.12, 0.562, slopeAngle, 0, 0);
  addMesh(new THREE.BoxGeometry(0.14, 0.04, 0.015), warningMat, 0.82, 1.12, 0.562, slopeAngle, 0, 0);

  // 4. Rolled steel top collar rim (Y = 1.22)
  addMesh(new THREE.BoxGeometry(1.9, 0.055, 0.065), darkGreenMat, 0, 1.22, 0.565);
  addMesh(new THREE.BoxGeometry(1.9, 0.055, 0.065), darkGreenMat, 0, 1.22, -0.565);
  addMesh(new THREE.BoxGeometry(0.065, 0.055, 1.18), darkGreenMat, -0.92, 1.22, 0);
  addMesh(new THREE.BoxGeometry(0.065, 0.055, 1.18), darkGreenMat, 0.92, 1.22, 0);

  // 5. Side forklift sleeves & tubular grab handles (reaches X = +-1.00 exactly!)
  [-1, 1].forEach((side) => {
    // Upper forklift pocket sleeve
    addMesh(new THREE.BoxGeometry(0.065, 0.14, 0.24), darkSteelMat, side * 0.945, 0.84, 0);
    // Lower pocket guide
    addMesh(new THREE.BoxGeometry(0.055, 0.09, 0.24), darkGreenMat, side * 0.94, 0.62, 0);
    // Heavy tubular side grab bar
    addMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 10), steelMat, side * 0.982, 1.04, 0, Math.PI / 2, 0, 0);
    addMesh(new THREE.BoxGeometry(0.06, 0.032, 0.035), darkSteelMat, side * 0.952, 1.04, -0.24);
    addMesh(new THREE.BoxGeometry(0.06, 0.032, 0.035), darkSteelMat, side * 0.952, 1.04, 0.24);
  });

  // 6. Double black molded plastic lids with rear hinges (top Y = 1.35)
  [-0.455, 0.455].forEach((lx) => {
    const lidGroup = new THREE.Group();
    lidGroup.position.set(lx, 1.248, 0);
    group.add(lidGroup);

    // Main lid slab
    addMesh(new THREE.BoxGeometry(0.87, 0.042, 1.16), lidMat, 0, 0.022, 0, 0, 0, 0, lidGroup);
    // Raised molded dome step
    addMesh(new THREE.BoxGeometry(0.76, 0.045, 0.98), lidMat, 0, 0.058, 0.01, 0, 0, 0, lidGroup);
    // Top stiffening ribs (peak at Y = 1.248 + 0.095 + 0.007 = 1.35)
    [-0.22, 0, 0.22].forEach((ribX) => {
      addMesh(new THREE.BoxGeometry(0.06, 0.022, 0.86), lidMat, ribX, 0.091, 0.01, 0, 0, 0, lidGroup);
    });
    // Front curved lip overhang
    addMesh(new THREE.BoxGeometry(0.87, 0.065, 0.035), lidMat, 0, -0.005, 0.582, 0, 0, 0, lidGroup);
    // Molded front lift handle recess bar
    addMesh(new THREE.BoxGeometry(0.24, 0.022, 0.055), darkSteelMat, 0, 0.025, 0.585, 0, 0, 0, lidGroup);
    // 3 Rear steel hinge barrels
    [-0.3, 0, 0.3].forEach((hx) => {
      addMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.08, 10), steelMat, hx, 0.01, -0.575, 0, 0, Math.PI / 2, lidGroup);
    });
  });

  // Rear continuous steel hinge rod
  addMesh(new THREE.CylinderGeometry(0.011, 0.011, 1.9, 8), darkSteelMat, 0, 1.258, -0.575, 0, 0, Math.PI / 2);

  return group;
}
