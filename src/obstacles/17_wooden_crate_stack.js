export function createObstacle(THREE, options = {}) {
  const W = 2.1;
  const H = 1.65;
  const D = 1.3;

  const group = new THREE.Group();
  group.name = 'wooden_crate_stack';
  group.userData = {
    id: '17',
    slug: 'wooden_crate_stack',
    name: 'Pila de Cajas Tácticas',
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

  function makeCanvasTex(canvas) {
    const tex = new THREE.CanvasTexture(canvas);
    if (typeof THREE.sRGBEncoding !== 'undefined') {
      tex.encoding = THREE.sRGBEncoding;
    }
    return tex;
  }

  function createWoodTex(baseHex, darkHex, seed) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 128);

    let s = seed;
    const rand = () => {
      s = (s * 48271) % 2147483647;
      return (s - 1) / 2147483646;
    };

    for (let i = 0; i < 85; i++) {
      ctx.fillStyle = darkHex;
      ctx.globalAlpha = 0.08 + rand() * 0.14;
      ctx.fillRect(0, rand() * 128, 256, 1 + rand() * 2.5);
    }
    ctx.globalAlpha = 1;
    return makeCanvasTex(canvas);
  }

  function createStencil(line1, line2, color) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.strokeRect(18, 18, 476, 156);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 62px monospace';
    ctx.fillText(line1, 256, 76);
    ctx.font = 'bold 34px monospace';
    ctx.fillText(line2, 256, 134);
    return makeCanvasTex(canvas);
  }

  const woodA = new THREE.MeshStandardMaterial({
    map: createWoodTex('#9b784e', '#634729', 11),
    roughness: 0.89,
    metalness: 0.04
  });
  const woodB = new THREE.MeshStandardMaterial({
    map: createWoodTex('#84623d', '#4f361c', 29),
    roughness: 0.91,
    metalness: 0.04
  });
  const woodOlive = new THREE.MeshStandardMaterial({
    map: createWoodTex('#5f6544', '#3d422a', 71),
    roughness: 0.86,
    metalness: 0.05
  });
  const frameDark = new THREE.MeshStandardMaterial({
    color: 0x5c4228,
    roughness: 0.92,
    metalness: 0.03
  });
  const coreDark = new THREE.MeshStandardMaterial({
    color: 0x2d2013,
    roughness: 0.97,
    metalness: 0.02
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x3b3f42,
    roughness: 0.4,
    metalness: 0.84
  });
  const buckleMat = new THREE.MeshStandardMaterial({
    color: 0x8b9094,
    roughness: 0.32,
    metalness: 0.9
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: 0x4b4632,
    roughness: 0.95,
    metalness: 0.02
  });
  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0xb59868,
    roughness: 0.96,
    metalness: 0.0
  });

  function buildWoodenCrate(cw, ch, cd, matA, matB, frameMat, hasDiagonal, stencilText1, stencilText2, stencilColor) {
    const crate = new THREE.Group();
    const skidH = ch >= 0.7 ? 0.05 : 0.0;
    const frameT = Math.min(0.032, cw * 0.035);
    const frameW = Math.min(0.075, ch * 0.14);
    const plankT = 0.02;
    const innerW = cw - frameT * 2;
    const innerH = ch - skidH - frameT * 2;
    const innerD = cd - frameT * 2;
    const midY = skidH + frameT + innerH / 2;

    if (skidH > 0) {
      const skidGeo = new THREE.BoxGeometry(0.13, skidH, cd - 0.06);
      for (const sx of [-cw * 0.35, cw * 0.35]) {
        const s = setShadows(new THREE.Mesh(skidGeo, frameMat));
        s.position.set(sx, skidH / 2, 0);
        crate.add(s);
      }
    }

    const core = setShadows(new THREE.Mesh(
      new THREE.BoxGeometry(innerW - plankT, innerH - plankT, innerD - plankT),
      coreDark
    ));
    core.position.set(0, midY, 0);
    crate.add(core);

    const rows = ch >= 0.7 ? 5 : 4;
    const gap = 0.007;
    const pH = (innerH - gap * (rows - 1)) / rows;
    const fbGeo = new THREE.BoxGeometry(innerW, pH, plankT);
    const lrGeo = new THREE.BoxGeometry(plankT, pH, innerD - plankT * 2);

    for (let i = 0; i < rows; i++) {
      const py = skidH + frameT + pH / 2 + i * (pH + gap);
      const m = i % 2 === 0 ? matA : matB;

      const f = setShadows(new THREE.Mesh(fbGeo, m));
      f.position.set(0, py, innerD / 2 - plankT / 2);
      crate.add(f);

      const b = setShadows(new THREE.Mesh(fbGeo, i % 2 === 0 ? matB : matA));
      b.position.set(0, py, -innerD / 2 + plankT / 2);
      crate.add(b);

      const l = setShadows(new THREE.Mesh(lrGeo, m));
      l.position.set(-innerW / 2 + plankT / 2, py, 0);
      crate.add(l);

      const r = setShadows(new THREE.Mesh(lrGeo, i % 2 === 0 ? matB : matA));
      r.position.set(innerW / 2 - plankT / 2, py, 0);
      crate.add(r);
    }

    // Top deck planks
    const topRows = 4;
    const topPD = (innerD - gap * (topRows - 1)) / topRows;
    const topGeo = new THREE.BoxGeometry(innerW, plankT, topPD);
    for (let i = 0; i < topRows; i++) {
      const pz = -innerD / 2 + topPD / 2 + i * (topPD + gap);
      const tp = setShadows(new THREE.Mesh(topGeo, i % 2 === 0 ? matA : matB));
      tp.position.set(0, ch - frameT - plankT / 2, pz);
      crate.add(tp);
    }

    // Perimeter frames (front & back)
    const fbTB = new THREE.BoxGeometry(cw, frameW, frameT);
    const fbLR = new THREE.BoxGeometry(frameW, ch - skidH - frameW * 2, frameT);
    for (const sz of [-1, 1]) {
      const z = sz * (cd / 2 - frameT / 2);
      const t = setShadows(new THREE.Mesh(fbTB, frameMat));
      t.position.set(0, ch - frameW / 2, z);
      crate.add(t);
      const bt = setShadows(new THREE.Mesh(fbTB, frameMat));
      bt.position.set(0, skidH + frameW / 2, z);
      crate.add(bt);
      for (const sx of [-1, 1]) {
        const s = setShadows(new THREE.Mesh(fbLR, frameMat));
        s.position.set(sx * (cw / 2 - frameW / 2), skidH + (ch - skidH) / 2, z);
        crate.add(s);
      }
    }

    // Perimeter frames (left & right)
    const lrTB = new THREE.BoxGeometry(frameT, frameW, cd - frameT * 2);
    const lrLR = new THREE.BoxGeometry(frameT, ch - skidH - frameW * 2, frameW);
    for (const sx of [-1, 1]) {
      const x = sx * (cw / 2 - frameT / 2);
      const t = setShadows(new THREE.Mesh(lrTB, frameMat));
      t.position.set(x, ch - frameW / 2, 0);
      crate.add(t);
      const bt = setShadows(new THREE.Mesh(lrTB, frameMat));
      bt.position.set(x, skidH + frameW / 2, 0);
      crate.add(bt);
      for (const sz of [-1, 1]) {
        const s = setShadows(new THREE.Mesh(lrLR, frameMat));
        s.position.set(x, skidH + (ch - skidH) / 2, sz * (cd / 2 - frameW / 2));
        crate.add(s);
      }
    }

    // Top rim frame
    const topBarFB = new THREE.BoxGeometry(cw - frameT * 2, frameT, frameW);
    const topBarLR = new THREE.BoxGeometry(frameW, frameT, cd - frameW * 2);
    for (const sz of [-1, 1]) {
      const b = setShadows(new THREE.Mesh(topBarFB, frameMat));
      b.position.set(0, ch - frameT / 2, sz * (cd / 2 - frameW / 2));
      crate.add(b);
    }
    for (const sx of [-1, 1]) {
      const b = setShadows(new THREE.Mesh(topBarLR, frameMat));
      b.position.set(sx * (cw / 2 - frameW / 2), ch - frameT / 2, 0);
      crate.add(b);
    }

    // Optional diagonal cross-braces
    if (hasDiagonal) {
      const diagW = cw - frameW * 2;
      const diagH = ch - skidH - frameW * 2;
      const len = Math.hypot(diagW, diagH) - 0.03;
      const ang = Math.atan2(diagH, diagW);
      const dGeo = new THREE.BoxGeometry(len, 0.06, 0.018);
      for (const sz of [-1, 1]) {
        const dMesh = setShadows(new THREE.Mesh(dGeo, frameMat));
        dMesh.position.set(0, midY, sz * (cd / 2 - frameT + 0.005));
        dMesh.rotation.z = sz > 0 ? ang : -ang;
        crate.add(dMesh);
      }
    }

    // Corner metal brackets with rivets
    const brkGeoX = new THREE.BoxGeometry(0.1, 0.032, 0.006);
    const brkGeoZ = new THREE.BoxGeometry(0.006, 0.032, 0.1);
    const rivGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.006, 6);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        for (const sy of [-1, 1]) {
          const cy = sy > 0 ? ch - 0.022 : skidH + 0.022;
          const px = setShadows(new THREE.Mesh(brkGeoX, metalMat));
          px.position.set(sx * (cw / 2 - 0.05), cy, sz * (cd / 2 + 0.003));
          crate.add(px);
          const pz = setShadows(new THREE.Mesh(brkGeoZ, metalMat));
          pz.position.set(sx * (cw / 2 + 0.003), cy, sz * (cd / 2 - 0.05));
          crate.add(pz);
          const r = setShadows(new THREE.Mesh(rivGeo, buckleMat));
          r.rotation.x = Math.PI / 2;
          r.position.set(sx * (cw / 2 - 0.03), cy, sz * (cd / 2 + 0.006));
          crate.add(r);
        }
      }
    }

    // Stencil
    if (stencilText1) {
      const sMat = new THREE.MeshStandardMaterial({
        map: createStencil(stencilText1, stencilText2, stencilColor),
        transparent: true,
        depthWrite: false,
        roughness: 0.9,
        polygonOffset: true,
        polygonOffsetFactor: -1
      });
      const frontS = new THREE.Mesh(new THREE.PlaneGeometry(cw * 0.56, ch * 0.34), sMat);
      frontS.position.set(0, midY, innerD / 2 + 0.004);
      frontS.castShadow = false;
      frontS.receiveShadow = true;
      crate.add(frontS);
    }

    return crate;
  }

  // 1) Wide base crate (resting at Y=0)
  const baseH = 0.78;
  const baseCrate = buildWoodenCrate(
    1.98, baseH, 1.18,
    woodA, woodB, frameDark,
    true, 'CARGO', 'HEAVY // 320 KG', 'rgba(28, 24, 18, 0.84)'
  );
  // Rope handles on base crate sides
  for (const sx of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 1.0, baseH * 0.62, -0.13),
      new THREE.Vector3(sx * 1.055, baseH * 0.55, 0),
      new THREE.Vector3(sx * 1.0, baseH * 0.62, 0.13)
    ]);
    const rope = setShadows(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.012, 6, false), ropeMat));
    baseCrate.add(rope);
  }
  group.add(baseCrate);

  // 2) Medium tactical crate on top, rotated 12 degrees around Y
  const medH = 0.56;
  const medCrate = buildWoodenCrate(
    1.16, medH, 0.86,
    woodOlive, woodB, frameDark,
    false, 'TACTICAL', 'UNIT 12-B', 'rgba(224, 210, 140, 0.86)'
  );
  medCrate.position.set(-0.22, baseH, -0.04);
  medCrate.rotation.y = THREE.MathUtils.degToRad(12);
  group.add(medCrate);

  // 3) Small ammo box resting on top of the medium crate (total H = 0.78 + 0.56 + 0.31 = 1.65)
  const smallW = 0.62;
  const smallH = 0.31;
  const smallD = 0.36;
  const ammoGroup = new THREE.Group();
  ammoGroup.position.set(-0.18, baseH + medH, 0.02);
  ammoGroup.rotation.y = THREE.MathUtils.degToRad(-6);

  const ammoBody = setShadows(new THREE.Mesh(
    new THREE.BoxGeometry(smallW, smallH - 0.045, smallD),
    woodOlive
  ));
  ammoBody.position.y = (smallH - 0.045) / 2;
  ammoGroup.add(ammoBody);

  const ammoLid = setShadows(new THREE.Mesh(
    new THREE.BoxGeometry(smallW + 0.022, 0.05, smallD + 0.022),
    woodOlive
  ));
  ammoLid.position.y = smallH - 0.025;
  ammoGroup.add(ammoLid);

  // Strap wrapping around the small ammo box
  const strapThick = 0.008;
  const strapW = 0.048;
  for (const sx of [-0.16, 0.16]) {
    const sTop = setShadows(new THREE.Mesh(new THREE.BoxGeometry(strapW, strapThick, smallD + 0.036), strapMat));
    sTop.position.set(sx, smallH + strapThick / 2, 0);
    ammoGroup.add(sTop);

    for (const sz of [-1, 1]) {
      const sSide = setShadows(new THREE.Mesh(new THREE.BoxGeometry(strapW, smallH, strapThick), strapMat));
      sSide.position.set(sx, smallH / 2, sz * (smallD / 2 + 0.015));
      ammoGroup.add(sSide);
    }

    // Metal buckle & latch on front
    const buckle = setShadows(new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.042, 0.016), buckleMat));
    buckle.position.set(sx, smallH * 0.56, smallD / 2 + 0.022);
    ammoGroup.add(buckle);

    const latchBase = setShadows(new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.072, 0.014), metalMat));
    latchBase.position.set(sx, smallH - 0.06, smallD / 2 + 0.018);
    ammoGroup.add(latchBase);
  }

  // Carry handle on top of small ammo crate
  const hBracketGeo = new THREE.BoxGeometry(0.03, 0.012, 0.04);
  for (const sx of [-0.11, 0.11]) {
    const hb = setShadows(new THREE.Mesh(hBracketGeo, metalMat));
    hb.position.set(sx, smallH + 0.006, 0);
    ammoGroup.add(hb);
  }
  const handleBar = setShadows(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.22, 8), buckleMat));
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, smallH + 0.022, 0);
  ammoGroup.add(handleBar);

  // Stencil on small ammo box front
  const ammoStencil = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.11),
    new THREE.MeshStandardMaterial({
      map: createStencil('5.56 MM', 'AMMO // 840 RDS', 'rgba(242, 208, 72, 0.9)'),
      transparent: true,
      depthWrite: false,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -1
    })
  );
  ammoStencil.position.set(0, smallH * 0.44, smallD / 2 + 0.004);
  ammoStencil.castShadow = false;
  ammoStencil.receiveShadow = true;
  ammoGroup.add(ammoStencil);

  group.add(ammoGroup);

  return group;
}
