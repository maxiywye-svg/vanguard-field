export function createObstacle(THREE, options = {}) {
  const W = 1.25;
  const H = 1.0;
  const D = 1.0;

  const group = new THREE.Group();
  group.name = 'wooden_supply_crate';
  group.userData = {
    id: '16',
    slug: 'wooden_supply_crate',
    name: 'Caja Militar de Madera',
    category: 'Cajas y Suministros',
    coverType: 'low',
    destructible: true,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function setShadows(obj) {
    obj.castShadow = true;
    obj.receiveShadow = true;
    return obj;
  }

  function configureTexture(canvas, repeatX = 1, repeatY = 1) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    if (repeatX > 1 || repeatY > 1) tex.repeat.set(repeatX, repeatY);
    if (typeof THREE.sRGBEncoding !== 'undefined') {
      tex.encoding = THREE.sRGBEncoding;
    }
    return tex;
  }

  function createWoodTexture(baseHex, grainHex, seed) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 128);

    let s = seed || 1;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };

    for (let i = 0; i < 90; i++) {
      const y = rand() * 128;
      const h = 1 + rand() * 2.5;
      ctx.fillStyle = grainHex;
      ctx.globalAlpha = 0.08 + rand() * 0.14;
      ctx.fillRect(0, y, 256, h);
    }

    for (let i = 0; i < 20; i++) {
      const x = rand() * 256;
      const y = rand() * 128;
      const w = 18 + rand() * 44;
      ctx.fillStyle = '#2a1d11';
      ctx.globalAlpha = 0.05 + rand() * 0.08;
      ctx.fillRect(x, y, w, 1.5);
    }

    // Subtle knot
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = '#3b2816';
    ctx.beginPath();
    ctx.ellipse(40 + rand() * 170, 24 + rand() * 80, 10, 4, 0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    return configureTexture(canvas, 1, 1);
  }

  function createStencilTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, 512, 256);

    // Subtle weathered ink border
    ctx.strokeStyle = 'rgba(28, 26, 22, 0.78)';
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, 472, 216);

    ctx.fillStyle = 'rgba(28, 26, 22, 0.84)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = 'bold 74px monospace';
    ctx.fillText('SUPPLY', 256, 86);

    ctx.fillStyle = 'rgba(138, 34, 24, 0.82)';
    ctx.font = 'bold 46px monospace';
    ctx.fillText('FRAGILE', 256, 152);

    ctx.fillStyle = 'rgba(28, 26, 22, 0.72)';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('LOT 409-M  //  HANDLE WITH CARE', 256, 202);

    // Up arrows on left and right
    const drawUpArrow = (cx) => {
      ctx.fillStyle = 'rgba(28, 26, 22, 0.78)';
      ctx.beginPath();
      ctx.moveTo(cx, 62);
      ctx.lineTo(cx - 18, 92);
      ctx.lineTo(cx - 7, 92);
      ctx.lineTo(cx - 7, 134);
      ctx.lineTo(cx + 7, 134);
      ctx.lineTo(cx + 7, 92);
      ctx.lineTo(cx + 18, 92);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(cx - 20, 142, 40, 8);
    };
    drawUpArrow(66);
    drawUpArrow(446);

    return configureTexture(canvas, 1, 1);
  }

  const woodTexLight = createWoodTexture('#9d774d', '#6e4e2d', 17);
  const woodTexDark = createWoodTexture('#88653f', '#593d20', 53);
  const frameTex = createWoodTexture('#785735', '#4c341a', 91);

  const plankMatA = new THREE.MeshStandardMaterial({
    map: woodTexLight,
    roughness: 0.88,
    metalness: 0.04
  });
  const plankMatB = new THREE.MeshStandardMaterial({
    map: woodTexDark,
    roughness: 0.9,
    metalness: 0.04
  });
  const frameMat = new THREE.MeshStandardMaterial({
    map: frameTex,
    roughness: 0.92,
    metalness: 0.03
  });
  const innerCoreMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a19,
    roughness: 0.96,
    metalness: 0.02
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x3e4245,
    roughness: 0.42,
    metalness: 0.82
  });
  const rivetMat = new THREE.MeshStandardMaterial({
    color: 0x5c6064,
    roughness: 0.35,
    metalness: 0.88
  });
  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0xb99c6b,
    roughness: 0.95,
    metalness: 0.0
  });
  const stencilMat = new THREE.MeshStandardMaterial({
    map: createStencilTexture(),
    transparent: true,
    depthWrite: false,
    roughness: 0.9,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1
  });

  // Dimensions breakdown
  const skidH = 0.06;
  const frameT = 0.035; // thickness of outer battens
  const frameW = 0.085; // face width of outer battens
  const plankT = 0.024;
  const coreW = W - frameT * 2;
  const coreH = H - skidH - frameT * 2;
  const coreD = D - frameT * 2;
  const bodyCenterY = skidH + frameT + coreH / 2;

  // Bottom wooden skids resting exactly at Y=0
  const skidGeo = new THREE.BoxGeometry(0.14, skidH, D - 0.06);
  for (const sx of [-W * 0.34, W * 0.34]) {
    const skid = setShadows(new THREE.Mesh(skidGeo, frameMat));
    skid.position.set(sx, skidH / 2, 0);
    group.add(skid);
  }

  // Solid recessed interior backing box (prevents light leaking through plank gaps)
  const coreGeo = new THREE.BoxGeometry(coreW - plankT * 1.4, coreH - plankT * 1.4, coreD - plankT * 1.4);
  const core = setShadows(new THREE.Mesh(coreGeo, innerCoreMat));
  core.position.set(0, bodyCenterY, 0);
  group.add(core);

  // Horizontal individual planks with narrow gaps
  const numSidePlanks = 6;
  const gap = 0.008;
  const plankH = (coreH - gap * (numSidePlanks - 1)) / numSidePlanks;

  // Front and back planks
  const fbPlankGeo = new THREE.BoxGeometry(coreW, plankH, plankT);
  for (let i = 0; i < numSidePlanks; i++) {
    const py = skidH + frameT + plankH / 2 + i * (plankH + gap);
    const mat = i % 2 === 0 ? plankMatA : plankMatB;

    const frontPlank = setShadows(new THREE.Mesh(fbPlankGeo, mat));
    frontPlank.position.set(0, py, coreD / 2 - plankT / 2);
    group.add(frontPlank);

    const backPlank = setShadows(new THREE.Mesh(fbPlankGeo, i % 2 === 0 ? plankMatB : plankMatA));
    backPlank.position.set(0, py, -coreD / 2 + plankT / 2);
    group.add(backPlank);
  }

  // Left and right planks
  const lrPlankGeo = new THREE.BoxGeometry(plankT, plankH, coreD - plankT * 2);
  for (let i = 0; i < numSidePlanks; i++) {
    const py = skidH + frameT + plankH / 2 + i * (plankH + gap);
    const mat = i % 2 === 0 ? plankMatB : plankMatA;

    const leftPlank = setShadows(new THREE.Mesh(lrPlankGeo, mat));
    leftPlank.position.set(-coreW / 2 + plankT / 2, py, 0);
    group.add(leftPlank);

    const rightPlank = setShadows(new THREE.Mesh(lrPlankGeo, i % 2 === 0 ? plankMatA : plankMatB));
    rightPlank.position.set(coreW / 2 - plankT / 2, py, 0);
    group.add(rightPlank);
  }

  // Top lid planks (running along X)
  const numTopPlanks = 5;
  const topPlankD = (coreD - gap * (numTopPlanks - 1)) / numTopPlanks;
  const topPlankGeo = new THREE.BoxGeometry(coreW, plankT, topPlankD);
  const topY = H - frameT - plankT / 2;
  for (let i = 0; i < numTopPlanks; i++) {
    const pz = -coreD / 2 + topPlankD / 2 + i * (topPlankD + gap);
    const topPlank = setShadows(new THREE.Mesh(topPlankGeo, i % 2 === 0 ? plankMatA : plankMatB));
    topPlank.position.set(0, topY, pz);
    group.add(topPlank);

    const botPlank = setShadows(new THREE.Mesh(topPlankGeo, plankMatB));
    botPlank.position.set(0, skidH + frameT + plankT / 2, pz);
    group.add(botPlank);
  }

  // Perimeter frame battens around front & back faces
  const fbTopBotGeo = new THREE.BoxGeometry(W, frameW, frameT);
  const fbSideGeo = new THREE.BoxGeometry(frameW, H - skidH - frameW * 2, frameT);
  for (const sz of [-1, 1]) {
    const zPos = sz * (D / 2 - frameT / 2);

    const topBar = setShadows(new THREE.Mesh(fbTopBotGeo, frameMat));
    topBar.position.set(0, H - frameW / 2, zPos);
    group.add(topBar);

    const botBar = setShadows(new THREE.Mesh(fbTopBotGeo, frameMat));
    botBar.position.set(0, skidH + frameW / 2, zPos);
    group.add(botBar);

    for (const sx of [-1, 1]) {
      const sideBar = setShadows(new THREE.Mesh(fbSideGeo, frameMat));
      sideBar.position.set(sx * (W / 2 - frameW / 2), skidH + (H - skidH) / 2, zPos);
      group.add(sideBar);
    }
  }

  // Perimeter frame battens around left & right faces
  const lrTopBotGeo = new THREE.BoxGeometry(frameT, frameW, D - frameT * 2);
  const lrSideGeo = new THREE.BoxGeometry(frameT, H - skidH - frameW * 2, frameW);
  for (const sx of [-1, 1]) {
    const xPos = sx * (W / 2 - frameT / 2);

    const topBar = setShadows(new THREE.Mesh(lrTopBotGeo, frameMat));
    topBar.position.set(xPos, H - frameW / 2, 0);
    group.add(topBar);

    const botBar = setShadows(new THREE.Mesh(lrTopBotGeo, frameMat));
    botBar.position.set(xPos, skidH + frameW / 2, 0);
    group.add(botBar);

    for (const sz of [-1, 1]) {
      const sideBar = setShadows(new THREE.Mesh(lrSideGeo, frameMat));
      sideBar.position.set(xPos, skidH + (H - skidH) / 2, sz * (D / 2 - frameW / 2));
      group.add(sideBar);
    }
  }

  // Top perimeter frame battens (raised slightly to meet H exactly)
  const lidBarFBGeo = new THREE.BoxGeometry(W - frameT * 2, frameT, frameW);
  const lidBarLRGeo = new THREE.BoxGeometry(frameW, frameT, D - frameW * 2);
  const lidBarY = H - frameT / 2;
  for (const sz of [-1, 1]) {
    const b = setShadows(new THREE.Mesh(lidBarFBGeo, frameMat));
    b.position.set(0, lidBarY, sz * (D / 2 - frameW / 2));
    group.add(b);
  }
  for (const sx of [-1, 1]) {
    const b = setShadows(new THREE.Mesh(lidBarLRGeo, frameMat));
    b.position.set(sx * (W / 2 - frameW / 2), lidBarY, 0);
    group.add(b);
  }

  // Diagonal cross-braces on front, back, left, and right
  const braceT = 0.022;
  const braceW = 0.07;

  const fbInnerW = W - frameW * 2;
  const fbInnerH = H - skidH - frameW * 2;
  const fbLen = Math.hypot(fbInnerW, fbInnerH) - 0.03;
  const fbAngle = Math.atan2(fbInnerH, fbInnerW);
  const fbBraceGeo = new THREE.BoxGeometry(fbLen, braceW, braceT);

  for (const sz of [-1, 1]) {
    const brace = setShadows(new THREE.Mesh(fbBraceGeo, frameMat));
    brace.position.set(0, bodyCenterY, sz * (D / 2 - frameT + braceT * 0.25));
    brace.rotation.z = sz > 0 ? fbAngle : -fbAngle;
    group.add(brace);
  }

  const lrInnerD = D - frameW * 2;
  const lrLen = Math.hypot(lrInnerD, fbInnerH) - 0.03;
  const lrAngle = Math.atan2(fbInnerH, lrInnerD);
  const lrBraceGeo = new THREE.BoxGeometry(braceT, braceW, lrLen);

  for (const sx of [-1, 1]) {
    const brace = setShadows(new THREE.Mesh(lrBraceGeo, frameMat));
    brace.position.set(sx * (W / 2 - frameT + braceT * 0.25), bodyCenterY, 0);
    brace.rotation.x = sx > 0 ? -lrAngle : lrAngle;
    group.add(brace);
  }

  // Metal corner brackets with rivets on all 8 corners
  const bracketLen = 0.13;
  const bracketArm = 0.042;
  const bracketT = 0.008;
  const rivetGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.008, 8);
  const plateXGeo = new THREE.BoxGeometry(bracketLen, bracketArm, bracketT);
  const plateZGeo = new THREE.BoxGeometry(bracketT, bracketArm, bracketLen);
  const plateYGeo = new THREE.BoxGeometry(bracketArm, bracketLen, bracketT);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const cy = sy > 0 ? H - bracketArm / 2 : skidH + bracketArm / 2;
        const cornerGroup = new THREE.Group();

        // Horizontal plate along X on front/back face
        const px = setShadows(new THREE.Mesh(plateXGeo, metalMat));
        px.position.set(
          sx * (W / 2 - bracketLen / 2 + 0.002),
          cy,
          sz * (D / 2 + bracketT / 2 - 0.001)
        );
        cornerGroup.add(px);

        // Rivets on X plate
        for (const rOff of [0.03, 0.095]) {
          const r = setShadows(new THREE.Mesh(rivetGeo, rivetMat));
          r.rotation.x = Math.PI / 2;
          r.position.set(
            sx * (W / 2 - rOff),
            cy,
            sz * (D / 2 + bracketT + 0.001)
          );
          cornerGroup.add(r);
        }

        // Horizontal plate along Z on left/right face
        const pz = setShadows(new THREE.Mesh(plateZGeo, metalMat));
        pz.position.set(
          sx * (W / 2 + bracketT / 2 - 0.001),
          cy,
          sz * (D / 2 - bracketLen / 2 + 0.002)
        );
        cornerGroup.add(pz);

        // Rivets on Z plate
        for (const rOff of [0.03, 0.095]) {
          const r = setShadows(new THREE.Mesh(rivetGeo, rivetMat));
          r.rotation.z = Math.PI / 2;
          r.position.set(
            sx * (W / 2 + bracketT + 0.001),
            cy,
            sz * (D / 2 - rOff)
          );
          cornerGroup.add(r);
        }

        // Vertical strap plate on front/back edge
        const py = setShadows(new THREE.Mesh(plateYGeo, metalMat));
        py.position.set(
          sx * (W / 2 - bracketArm / 2 + 0.002),
          sy > 0 ? H - bracketLen / 2 + 0.002 : skidH + bracketLen / 2 - 0.002,
          sz * (D / 2 + bracketT / 2 - 0.001)
        );
        cornerGroup.add(py);

        group.add(cornerGroup);
      }
    }
  }

  // Front metal lid clasps (2)
  const claspPlateGeo = new THREE.BoxGeometry(0.055, 0.085, 0.01);
  const claspLoopGeo = new THREE.BoxGeometry(0.032, 0.048, 0.016);
  for (const cx of [-0.3, 0.3]) {
    const plate = setShadows(new THREE.Mesh(claspPlateGeo, metalMat));
    plate.position.set(cx, H - 0.09, D / 2 + 0.006);
    group.add(plate);

    const loop = setShadows(new THREE.Mesh(claspLoopGeo, rivetMat));
    loop.position.set(cx, H - 0.075, D / 2 + 0.016);
    group.add(loop);
  }

  // Rope handles on left and right faces
  const eyePlateGeo = new THREE.BoxGeometry(0.012, 0.06, 0.05);
  const eyeRingGeo = new THREE.TorusGeometry(0.018, 0.005, 8, 16);
  for (const sx of [-1, 1]) {
    const xSurface = sx * (W / 2 + 0.002);
    const hy = skidH + (H - skidH) * 0.62;

    for (const hz of [-0.14, 0.14]) {
      const plate = setShadows(new THREE.Mesh(eyePlateGeo, metalMat));
      plate.position.set(xSurface + sx * 0.005, hy, hz);
      group.add(plate);

      const ring = setShadows(new THREE.Mesh(eyeRingGeo, rivetMat));
      ring.rotation.y = Math.PI / 2;
      ring.position.set(xSurface + sx * 0.018, hy, hz);
      group.add(ring);
    }

    const ropeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xSurface + sx * 0.02, hy, -0.14),
      new THREE.Vector3(xSurface + sx * 0.06, hy - 0.045, -0.07),
      new THREE.Vector3(xSurface + sx * 0.068, hy - 0.062, 0),
      new THREE.Vector3(xSurface + sx * 0.06, hy - 0.045, 0.07),
      new THREE.Vector3(xSurface + sx * 0.02, hy, 0.14)
    ]);
    const ropeGeo = new THREE.TubeGeometry(ropeCurve, 18, 0.013, 8, false);
    const rope = setShadows(new THREE.Mesh(ropeGeo, ropeMat));
    group.add(rope);
  }

  // Stencil decal planes on front and back
  const stencilGeo = new THREE.PlaneGeometry(0.76, 0.38);
  const frontStencil = new THREE.Mesh(stencilGeo, stencilMat);
  frontStencil.position.set(0, bodyCenterY, coreD / 2 + 0.004);
  frontStencil.castShadow = false;
  frontStencil.receiveShadow = true;
  group.add(frontStencil);

  const backStencil = new THREE.Mesh(stencilGeo, stencilMat);
  backStencil.position.set(0, bodyCenterY, -coreD / 2 - 0.004);
  backStencil.rotation.y = Math.PI;
  backStencil.castShadow = false;
  backStencil.receiveShadow = true;
  group.add(backStencil);

  // Subtle top stencil
  const topStencil = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.34), stencilMat);
  topStencil.position.set(0, H - frameT + 0.003, 0);
  topStencil.rotation.x = -Math.PI / 2;
  topStencil.castShadow = false;
  topStencil.receiveShadow = true;
  group.add(topStencil);

  return group;
}
