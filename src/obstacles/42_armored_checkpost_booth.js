export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  group.name = 'armored_checkpost_booth';

  const W = 1.6;
  const H = 2.35;
  const D = 1.6;

  group.userData = {
    id: '42',
    slug: 'armored_checkpost_booth',
    name: 'Garita de Control Blindada',
    category: 'Props Urbanos Tácticos',
    coverType: 'high',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makeCanvasTexture(width, height, drawFn, repeatX = 1, repeatY = 1) {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, width, height);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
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

  const concreteTex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#7f8387';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4500; i++) {
      const px = (i * 73) % w;
      const py = (i * 137 + Math.floor(i / 20) * 19) % h;
      const v = 100 + ((i * 29) % 52);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
      ctx.fillRect(px, py, 2, 2);
    }
    ctx.fillStyle = 'rgba(40,42,45,0.28)';
    ctx.fillRect(0, h - 28, w, 28);
  });

  const hazardTex = makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#d9a426';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#202226';
    for (let x = -h; x < w + h; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + 18, h);
      ctx.lineTo(x + 18 + h * 0.7, 0);
      ctx.lineTo(x + h * 0.7, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, 0, w, 8);
    ctx.fillRect(0, h - 8, w, 8);
  });

  const armorTex = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#4e565d';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) {
      const px = (i * 97) % w;
      const py = (i * 53 + Math.floor(i / 17) * 31) % h;
      const shade = 68 + ((i * 17) % 28);
      ctx.fillStyle = `rgba(${shade},${shade + 5},${shade + 9},0.45)`;
      ctx.fillRect(px, py, 2, 2);
    }
    ctx.strokeStyle = 'rgba(30,34,38,0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = 'rgba(30,34,38,0.45)';
    for (let p = 20; p <= w - 20; p += 36) {
      ctx.beginPath(); ctx.arc(p, 18, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(p, h - 18, 3, 0, Math.PI * 2); ctx.fill();
    }
  });

  const signTex = makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#252a2f';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c89b2a';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#e5e7ea';
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CTRL-04', w / 2, h / 2 + 2);
  });

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x85898d,
    map: concreteTex || null,
    roughness: 0.92,
    metalness: 0.04
  });

  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: hazardTex || null,
    roughness: 0.72,
    metalness: 0.12
  });

  const armorMat = new THREE.MeshStandardMaterial({
    color: options.bodyColor || 0x555e66,
    map: armorTex || null,
    roughness: 0.56,
    metalness: 0.55
  });

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x262b30,
    roughness: 0.48,
    metalness: 0.76
  });

  const trimSteelMat = new THREE.MeshStandardMaterial({
    color: 0x3b4248,
    roughness: 0.44,
    metalness: 0.72
  });

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1e3848,
    roughness: 0.12,
    metalness: 0.85,
    transparent: true,
    opacity: 0.74
  });

  const interiorMat = new THREE.MeshStandardMaterial({
    color: 0x2b3035,
    roughness: 0.82,
    metalness: 0.18
  });

  const signMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: signTex || null,
    roughness: 0.55,
    metalness: 0.35
  });

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xffa018,
    emissive: 0xff7b00,
    emissiveIntensity: 0.9,
    roughness: 0.22,
    metalness: 0.15,
    transparent: true,
    opacity: 0.92
  });

  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xdcebf5,
    emissive: 0xaad6f0,
    emissiveIntensity: 0.65,
    roughness: 0.3,
    metalness: 0.1
  });

  // 1. Concrete plinth base (grounded exactly at Y=0)
  addMesh(new THREE.BoxGeometry(1.6, 0.14, 1.6), concreteMat, 0, 0.07, 0);
  // Subtle stepped concrete pad
  addMesh(new THREE.BoxGeometry(1.5, 0.04, 1.5), concreteMat, 0, 0.16, 0);
  // Hazard stripe band wrapped around plinth sides
  addMesh(new THREE.BoxGeometry(1.608, 0.055, 1.608), hazardMat, 0, 0.095, 0);
  // Corner anchor plates bolted to plinth
  const cornerOffsets = [
    [-0.68, -0.68], [0.68, -0.68], [-0.68, 0.68], [0.68, 0.68]
  ];
  cornerOffsets.forEach(([cx, cz]) => {
    addMesh(new THREE.BoxGeometry(0.16, 0.025, 0.16), darkSteelMat, cx, 0.1925, cz);
  });

  // 2. Interior floor & tactical desk console
  addMesh(new THREE.BoxGeometry(1.22, 0.03, 1.22), interiorMat, 0, 0.195, 0);
  addMesh(new THREE.BoxGeometry(1.16, 0.04, 0.34), trimSteelMat, 0, 1.0, 0.42);
  addMesh(new THREE.BoxGeometry(0.28, 0.14, 0.16), darkSteelMat, -0.26, 1.08, 0.42, -0.25, 0, 0);
  addMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12), interiorMat, 0.18, 0.62, -0.1);
  addMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), darkSteelMat, 0.18, 0.41, -0.1);

  // 3. Lower armored walls (Y = 0.18 to 1.10, height 0.92)
  const wallH = 0.92;
  const wallY = 0.18 + wallH / 2;
  const wallT = 0.09;
  // Front wall (+Z)
  addMesh(new THREE.BoxGeometry(1.38, wallH, wallT), armorMat, 0, wallY, 0.645);
  // Back wall (-Z)
  addMesh(new THREE.BoxGeometry(1.38, wallH, wallT), armorMat, 0, wallY, -0.645);
  // Left wall (-X)
  addMesh(new THREE.BoxGeometry(wallT, wallH, 1.2), armorMat, -0.645, wallY, 0);
  // Right wall (+X)
  addMesh(new THREE.BoxGeometry(wallT, wallH, 1.2), armorMat, 0.645, wallY, 0);

  // Extra ballistic lower skirt plates
  addMesh(new THREE.BoxGeometry(1.24, 0.36, 0.03), trimSteelMat, 0, 0.4, 0.705);
  addMesh(new THREE.BoxGeometry(0.03, 0.36, 1.18), trimSteelMat, -0.705, 0.4, 0);
  addMesh(new THREE.BoxGeometry(0.03, 0.36, 1.18), trimSteelMat, 0.705, 0.4, 0);

  // Heavy corner armor pilasters spanning full booth wall height (Y = 0.18 to 1.98)
  const pilasterH = 1.8;
  const pilasterY = 0.18 + pilasterH / 2;
  cornerOffsets.forEach(([cx, cz]) => {
    const sx = cx > 0 ? 0.665 : -0.665;
    const sz = cz > 0 ? 0.665 : -0.665;
    addMesh(new THREE.BoxGeometry(0.13, pilasterH, 0.13), darkSteelMat, sx, pilasterY, sz);
  });

  // 4. Rear armored service door (-Z face)
  addMesh(new THREE.BoxGeometry(0.74, 1.72, 0.04), darkSteelMat, 0, 1.04, -0.705);
  addMesh(new THREE.BoxGeometry(0.64, 1.64, 0.035), armorMat, 0, 1.04, -0.715);
  // Door recessed frame & handle
  addMesh(new THREE.BoxGeometry(0.05, 0.14, 0.05), trimSteelMat, 0.23, 1.02, -0.74);
  addMesh(new THREE.BoxGeometry(0.12, 0.025, 0.03), darkSteelMat, 0.2, 1.02, -0.76);
  // Door hinges
  [-0.31, -0.31].forEach((hx, idx) => {
    addMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.09, 8), darkSteelMat, hx, idx === 0 ? 0.56 : 1.48, -0.73);
  });
  // Door armor viewport slit
  addMesh(new THREE.BoxGeometry(0.32, 0.18, 0.03), darkSteelMat, 0, 1.5, -0.735);
  addMesh(new THREE.BoxGeometry(0.26, 0.12, 0.02), glassMat, 0, 1.5, -0.742);
  // Keypad box beside door
  addMesh(new THREE.BoxGeometry(0.09, 0.14, 0.035), darkSteelMat, 0.44, 1.18, -0.705);

  // 5. Window sill ledge (Y = 1.10)
  addMesh(new THREE.BoxGeometry(1.48, 0.05, 1.48), trimSteelMat, 0, 1.1, 0);
  // Front pass-through document tray ledge
  addMesh(new THREE.BoxGeometry(0.62, 0.035, 0.18), darkSteelMat, 0, 1.12, 0.78);
  addMesh(new THREE.BoxGeometry(0.04, 0.12, 0.12), trimSteelMat, -0.24, 1.05, 0.74, 0.35, 0, 0);
  addMesh(new THREE.BoxGeometry(0.04, 0.12, 0.12), trimSteelMat, 0.24, 1.05, 0.74, 0.35, 0, 0);

  // 6. Perimeter tinted armored glass band (Y = 1.125 to 1.72, height 0.595)
  const glassH = 0.595;
  const glassY = 1.125 + glassH / 2;
  // Front glass
  addMesh(new THREE.BoxGeometry(1.22, glassH, 0.04), glassMat, 0, glassY, 0.65);
  // Left glass
  addMesh(new THREE.BoxGeometry(0.04, glassH, 1.22), glassMat, -0.65, glassY, 0);
  // Right glass
  addMesh(new THREE.BoxGeometry(0.04, glassH, 1.22), glassMat, 0.65, glassY, 0);
  // Back flank glass panels around door
  addMesh(new THREE.BoxGeometry(0.24, glassH, 0.04), glassMat, -0.49, glassY, -0.65);
  addMesh(new THREE.BoxGeometry(0.24, glassH, 0.04), glassMat, 0.49, glassY, -0.65);

  // Window mullions / armored framing bars
  addMesh(new THREE.BoxGeometry(0.045, glassH, 0.065), darkSteelMat, -0.32, glassY, 0.655);
  addMesh(new THREE.BoxGeometry(0.045, glassH, 0.065), darkSteelMat, 0.32, glassY, 0.655);
  addMesh(new THREE.BoxGeometry(0.065, glassH, 0.045), darkSteelMat, -0.655, glassY, 0);
  addMesh(new THREE.BoxGeometry(0.065, glassH, 0.045), darkSteelMat, 0.655, glassY, 0);

  // Front intercom speaker grille & sliding shutter slot
  addMesh(new THREE.BoxGeometry(0.56, 0.11, 0.055), darkSteelMat, 0, 1.2, 0.66);
  addMesh(new THREE.BoxGeometry(0.14, 0.14, 0.04), darkSteelMat, 0.45, 1.28, 0.68);

  // 7. Upper armored fascia band (Y = 1.72 to 1.98, height 0.26)
  addMesh(new THREE.BoxGeometry(1.44, 0.26, 1.44), armorMat, 0, 1.85, 0);
  // Bottom header trim ring
  addMesh(new THREE.BoxGeometry(1.48, 0.035, 1.48), darkSteelMat, 0, 1.72, 0);
  // Front stencil plate CTRL-04
  addMesh(new THREE.BoxGeometry(0.68, 0.17, 0.03), signMat, 0, 1.85, 0.725);
  // Side ventilation louver panels
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 3; i++) {
      addMesh(new THREE.BoxGeometry(0.025, 0.025, 0.42), darkSteelMat, side * 0.725, 1.8 + i * 0.05, 0);
    }
  });

  // 8. Sloped metallic visor roof (Y = 1.98 to 2.08)
  const roofGroup = new THREE.Group();
  roofGroup.position.set(0, 2.02, 0.02);
  roofGroup.rotation.x = 0.03;
  group.add(roofGroup);

  addMesh(new THREE.BoxGeometry(1.6, 0.075, 1.56), trimSteelMat, 0, 0, 0, 0, 0, 0, roofGroup);
  // Roof raised center armor cap
  addMesh(new THREE.BoxGeometry(1.36, 0.035, 1.32), darkSteelMat, 0, 0.055, -0.02, 0, 0, 0, roofGroup);
  // Front rain visor drip edge
  addMesh(new THREE.BoxGeometry(1.6, 0.05, 0.045), darkSteelMat, 0, -0.03, 0.76, 0.35, 0, 0, roofGroup);
  // Underside recessed LED strip on front overhang
  addMesh(new THREE.BoxGeometry(0.64, 0.018, 0.05), ledMat, 0, -0.04, 0.66, 0, 0, 0, roofGroup);

  // 9. Roof amber beacon with protective cage (max Y ~ 2.22)
  addMesh(new THREE.CylinderGeometry(0.08, 0.095, 0.045, 14), darkSteelMat, 0, 2.11, 0.42);
  addMesh(new THREE.CylinderGeometry(0.062, 0.068, 0.085, 14), beaconMat, 0, 2.165, 0.42);
  addMesh(new THREE.SphereGeometry(0.062, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), beaconMat, 0, 2.205, 0.42);
  // Protective wire cage rings
  addMesh(new THREE.TorusGeometry(0.08, 0.008, 6, 16), darkSteelMat, 0, 2.175, 0.42, Math.PI / 2, 0, 0);
  addMesh(new THREE.TorusGeometry(0.072, 0.007, 6, 16), darkSteelMat, 0, 2.22, 0.42, Math.PI / 2, 0, 0);

  // 10. Roof HVAC / comms junction box & tactical whip antenna (exact top at Y = 2.35)
  addMesh(new THREE.BoxGeometry(0.38, 0.1, 0.34), armorMat, -0.32, 2.12, -0.26);
  addMesh(new THREE.BoxGeometry(0.32, 0.03, 0.28), darkSteelMat, -0.32, 2.175, -0.26);

  // Antenna mount on rear-right corner
  addMesh(new THREE.CylinderGeometry(0.035, 0.045, 0.05, 10), darkSteelMat, 0.54, 2.09, -0.5);
  // Antenna whip mast: base at 2.11, height 0.24 -> exact top at 2.35
  addMesh(new THREE.CylinderGeometry(0.006, 0.012, 0.23, 8), darkSteelMat, 0.54, 2.225, -0.5);
  addMesh(new THREE.SphereGeometry(0.012, 8, 8), darkSteelMat, 0.54, 2.338, -0.5);

  return group;
}
