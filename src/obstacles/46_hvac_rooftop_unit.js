/**
 * 46_hvac_rooftop_unit.js
 * Unidad HVAC de Azotea (~2.1 x 1.45 x 1.35 m)
 * Compatible estricto con Three.js r128.
 */

function createCanvasTexture(THREE, width, height, drawFn, repeatX = 1, repeatY = 1) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawFn(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.encoding = THREE.sRGBEncoding;
  texture.needsUpdate = true;
  return texture;
}

function setShadow(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeRoundedPanel(THREE, w, h, d, r, mat) {
  const hw = w / 2 - r;
  const hh = h / 2 - r;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -h / 2);
  shape.lineTo(hw, -h / 2);
  shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -hh);
  shape.lineTo(w / 2, hh);
  shape.quadraticCurveTo(w / 2, h / 2, hw, h / 2);
  shape.lineTo(-hw, h / 2);
  shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, hh);
  shape.lineTo(-w / 2, -hh);
  shape.quadraticCurveTo(-w / 2, -h / 2, -hw, -h / 2);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.005, d - r * 0.4),
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: Math.min(0.012, r * 0.35),
    bevelThickness: Math.min(0.012, r * 0.35)
  });
  geo.center();
  return setShadow(new THREE.Mesh(geo, mat));
}

export function createObstacle(THREE, options = {}) {
  const W = 2.1;
  const H = 1.45;
  const D = 1.35;

  const group = new THREE.Group();
  group.name = 'hvac_rooftop_unit';
  group.userData = {
    id: '46',
    slug: 'hvac_rooftop_unit',
    name: 'Unidad HVAC de Azotea',
    category: 'Azotea y HVAC',
    coverType: 'mid',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  // Texturas procedurales
  const bodyTex = createCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#aeb5ba';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3200; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const v = 158 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgb(${v},${v + 3},${v + 6})`;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.strokeStyle = 'rgba(70,76,82,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    // Suciedad inferior
    const grad = ctx.createLinearGradient(0, h * 0.72, 0, h);
    grad.addColorStop(0, 'rgba(65,60,55,0)');
    grad.addColorStop(1, 'rgba(58,52,46,0.38)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
  });

  const labelTex = createCanvasTexture(THREE, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#252a30';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d49d29';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#e6b83f';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HVAC - RTU 04', w / 2, 46);
    ctx.fillStyle = '#d6dce2';
    ctx.font = '16px sans-serif';
    ctx.fillText('460V 3-PH  60Hz', w / 2, 76);
    ctx.fillStyle = '#e35d3b';
    ctx.fillText('PRECAUCION: ASPAS', w / 2, 104);
  });

  const louverTex = createCanvasTexture(THREE, 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#1c2024';
    ctx.fillRect(0, 0, w, h);
    for (let y = 6; y < h; y += 12) {
      ctx.fillStyle = '#535b63';
      ctx.fillRect(0, y, w, 4);
      ctx.fillStyle = '#2e343a';
      ctx.fillRect(0, y + 4, w, 3);
    }
  }, 2, 2);

  // Materiales
  const matSkid = new THREE.MeshStandardMaterial({
    color: 0x3b4046,
    metalness: 0.72,
    roughness: 0.56
  });
  const matCabinet = new THREE.MeshStandardMaterial({
    color: 0xc2c8cc,
    map: bodyTex || null,
    metalness: 0.35,
    roughness: 0.62
  });
  const matCabinetDark = new THREE.MeshStandardMaterial({
    color: 0x6f777f,
    metalness: 0.48,
    roughness: 0.52
  });
  const matTrim = new THREE.MeshStandardMaterial({
    color: 0x4b525a,
    metalness: 0.68,
    roughness: 0.44
  });
  const matLouverBg = new THREE.MeshStandardMaterial({
    color: 0x20252a,
    map: louverTex || null,
    metalness: 0.3,
    roughness: 0.8
  });
  const matCopper = new THREE.MeshStandardMaterial({
    color: 0xb86f43,
    metalness: 0.88,
    roughness: 0.28
  });
  const matBrass = new THREE.MeshStandardMaterial({
    color: 0xc7a04a,
    metalness: 0.85,
    roughness: 0.32
  });
  const matRubber = new THREE.MeshStandardMaterial({
    color: 0x222426,
    metalness: 0.08,
    roughness: 0.9
  });
  const matFanBlade = new THREE.MeshStandardMaterial({
    color: 0x2a2f35,
    metalness: 0.55,
    roughness: 0.45
  });
  const matLabel = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: labelTex || null,
    metalness: 0.2,
    roughness: 0.55
  });

  // 1) Base de patines de acero (Y: 0 -> 0.14)
  const skidH = 0.14;
  const skidGeo = new THREE.BoxGeometry(W, skidH - 0.02, 0.12);
  [-D / 2 + 0.11, D / 2 - 0.11].forEach((zPos) => {
    const skid = setShadow(new THREE.Mesh(skidGeo, matSkid));
    skid.position.set(0, skidH / 2 + 0.01, zPos);
    group.add(skid);

    // Zapatas de goma antivibracion en contacto exacto con Y=0
    [-W / 2 + 0.2, 0, W / 2 - 0.2].forEach((xPos) => {
      const pad = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.16), matRubber));
      pad.position.set(xPos, 0.01, zPos);
      group.add(pad);
    });
  });

  // Travesanos de la base
  [-W / 2 + 0.14, -0.35, 0.35, W / 2 - 0.14].forEach((xPos) => {
    const cross = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, D - 0.18), matSkid));
    cross.position.set(xPos, 0.075, 0);
    group.add(cross);
  });

  // 2) Chasis principal biselado (Y: 0.14 -> 1.18)
  const bodyH = 1.04;
  const bodyW = W - 0.08;
  const bodyD = D - 0.08;
  const bodyY = skidH + bodyH / 2;

  const mainBody = makeRoundedPanel(THREE, bodyW, bodyH, bodyD, 0.035, matCabinet);
  mainBody.position.set(0, bodyY, 0);
  group.add(mainBody);

  // Tapa superior perimetral saliente
  const topLip = setShadow(new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.06, 0.045, bodyD + 0.06), matCabinetDark));
  topLip.position.set(0, skidH + bodyH + 0.02, 0);
  group.add(topLip);

  // Cantoneras verticales
  const cornerGeo = new THREE.BoxGeometry(0.055, bodyH + 0.01, 0.055);
  [-bodyW / 2, bodyW / 2].forEach((x) => {
    [-bodyD / 2, bodyD / 2].forEach((z) => {
      const post = setShadow(new THREE.Mesh(cornerGeo, matTrim));
      post.position.set(x, bodyY, z);
      group.add(post);
    });
  });

  // 3) Paneles de acceso frontales y traseros
  const frontPanelGeo = [0.64, 0.72, 0.52];
  const panelXs = [-0.62, 0.09, 0.74];
  panelXs.forEach((px, idx) => {
    const pw = frontPanelGeo[idx];
    const panel = makeRoundedPanel(THREE, pw, bodyH - 0.16, 0.025, 0.015, matCabinet);
    panel.position.set(px, bodyY, bodyD / 2 + 0.012);
    group.add(panel);

    // Manijas y cierres de panel
    const handle = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.09, 0.025), matTrim));
    handle.position.set(px + pw / 2 - 0.06, bodyY, bodyD / 2 + 0.032);
    group.add(handle);

    // Tornillos de esquina del panel
    [-pw / 2 + 0.035, pw / 2 - 0.035].forEach((bx) => {
      [-bodyH / 2 + 0.12, bodyH / 2 - 0.12].forEach((by) => {
        const bolt = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 6), matTrim));
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(px + bx, bodyY + by, bodyD / 2 + 0.028);
        group.add(bolt);
      });
    });
  });

  // Etiqueta tecnica en panel central
  const labelPlate = setShadow(new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.19), matLabel));
  labelPlate.position.set(0.09, bodyY + 0.2, bodyD / 2 + 0.029);
  group.add(labelPlate);

  // 4) Rejillas louver frontales (seccion izquierda) y laterales
  const buildLouver = (lw, lh, count) => {
    const lGroup = new THREE.Group();
    const bg = setShadow(new THREE.Mesh(new THREE.BoxGeometry(lw, lh, 0.02), matLouverBg));
    lGroup.add(bg);

    // Marco
    const frameH = setShadow(new THREE.Mesh(new THREE.BoxGeometry(lw + 0.04, 0.028, 0.04), matTrim));
    frameH.position.y = lh / 2 + 0.01;
    lGroup.add(frameH);
    const frameB = frameH.clone();
    frameB.position.y = -lh / 2 - 0.01;
    lGroup.add(frameB);

    const frameVGeo = new THREE.BoxGeometry(0.028, lh + 0.04, 0.04);
    [-lw / 2 - 0.01, lw / 2 + 0.01].forEach((fx) => {
      const fv = setShadow(new THREE.Mesh(frameVGeo, matTrim));
      fv.position.x = fx;
      lGroup.add(fv);
    });

    // Lamas inclinadas
    const step = (lh - 0.06) / Math.max(1, count - 1);
    const slatGeo = new THREE.BoxGeometry(lw - 0.02, 0.014, 0.048);
    for (let i = 0; i < count; i++) {
      const slat = setShadow(new THREE.Mesh(slatGeo, matCabinetDark));
      slat.position.set(0, -lh / 2 + 0.03 + i * step, 0.012);
      slat.rotation.x = 0.52;
      lGroup.add(slat);
    }
    return lGroup;
  };

  const frontLouver = buildLouver(0.5, 0.68, 9);
  frontLouver.position.set(-0.62, bodyY, bodyD / 2 + 0.024);
  group.add(frontLouver);

  const backLouver = buildLouver(0.95, 0.68, 9);
  backLouver.rotation.y = Math.PI;
  backLouver.position.set(-0.35, bodyY, -bodyD / 2 - 0.02);
  group.add(backLouver);

  const leftLouver = buildLouver(0.88, 0.72, 10);
  leftLouver.rotation.y = -Math.PI / 2;
  leftLouver.position.set(-bodyW / 2 - 0.018, bodyY, 0);
  group.add(leftLouver);

  // 5) Tobera circular superior con ventilador y guarda (Y: 1.22 -> 1.45)
  const shroudBaseY = skidH + bodyH + 0.04;
  const shroudH = 0.23;
  const shroudR = 0.42;

  const shroudGroup = new THREE.Group();
  shroudGroup.position.set(-0.38, shroudBaseY, 0);

  // Collar exterior del ventilador
  const shroudOuter = setShadow(new THREE.Mesh(
    new THREE.CylinderGeometry(shroudR + 0.04, shroudR + 0.07, shroudH, 24, 1, true),
    matCabinetDark
  ));
  shroudOuter.position.y = shroudH / 2;
  shroudGroup.add(shroudOuter);

  // Aro superior grueso
  const shroudRim = setShadow(new THREE.Mesh(
    new THREE.TorusGeometry(shroudR + 0.04, 0.026, 8, 28),
    matTrim
  ));
  shroudRim.rotation.x = Math.PI / 2;
  shroudRim.position.y = shroudH - 0.02;
  shroudGroup.add(shroudRim);

  // Pozo oscuro interior
  const fanWell = setShadow(new THREE.Mesh(
    new THREE.CylinderGeometry(shroudR + 0.03, shroudR + 0.03, 0.03, 24),
    matRubber
  ));
  fanWell.position.y = 0.015;
  shroudGroup.add(fanWell);

  // Eje y motor central
  const hub = setShadow(new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.095, 0.14, 16),
    matTrim
  ));
  hub.position.y = 0.09;
  shroudGroup.add(hub);

  // 5 aspas del ventilador
  const bladeGeo = new THREE.BoxGeometry(0.32, 0.014, 0.11);
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.rotation.y = angle;
    const blade = setShadow(new THREE.Mesh(bladeGeo, matFanBlade));
    blade.position.set(0.22, 0.12, 0);
    blade.rotation.x = 0.34;
    pivot.add(blade);
    shroudGroup.add(pivot);
  }

  // Rejilla circular protectora superior
  [0.14, 0.25, 0.36].forEach((rr) => {
    const ring = setShadow(new THREE.Mesh(new THREE.TorusGeometry(rr, 0.008, 6, 24), matTrim));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = shroudH - 0.01;
    shroudGroup.add(ring);
  });
  for (let i = 0; i < 4; i++) {
    const spoke = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, (shroudR + 0.04) * 2, 6), matTrim));
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = (i * Math.PI) / 4;
    spoke.position.y = shroudH - 0.01;
    shroudGroup.add(spoke);
  }
  group.add(shroudGroup);

  // Segunda tapa de servicio / escotilla en la derecha del techo
  const hatch = makeRoundedPanel(THREE, 0.68, 0.04, 0.86, 0.02, matCabinet);
  hatch.position.set(0.56, shroudBaseY + 0.02, 0);
  group.add(hatch);

  // 6) Canos de cobre, valvula y caja electrica en lateral derecho
  const pipePath1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(bodyW / 2 - 0.02, 0.92, -0.26),
    new THREE.Vector3(bodyW / 2 + 0.09, 0.92, -0.26),
    new THREE.Vector3(bodyW / 2 + 0.09, 0.36, -0.26),
    new THREE.Vector3(bodyW / 2 + 0.02, 0.36, -0.26)
  ]);
  const pipe1 = setShadow(new THREE.Mesh(new THREE.TubeGeometry(pipePath1, 16, 0.022, 8, false), matCopper));
  group.add(pipe1);

  const pipePath2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(bodyW / 2 - 0.02, 0.84, -0.15),
    new THREE.Vector3(bodyW / 2 + 0.065, 0.84, -0.15),
    new THREE.Vector3(bodyW / 2 + 0.065, 0.44, -0.15),
    new THREE.Vector3(bodyW / 2 + 0.02, 0.44, -0.15)
  ]);
  const pipe2 = setShadow(new THREE.Mesh(new THREE.TubeGeometry(pipePath2, 16, 0.015, 8, false), matCopper));
  group.add(pipe2);

  // Valvula de bronce y manometro
  const valveBody = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.07, 10), matBrass));
  valveBody.position.set(bodyW / 2 + 0.09, 0.64, -0.26);
  group.add(valveBody);

  const valveWheel = setShadow(new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.008, 6, 12), matTrim));
  valveWheel.rotation.y = Math.PI / 2;
  valveWheel.position.set(bodyW / 2 + 0.13, 0.64, -0.26);
  group.add(valveWheel);

  // Caja de desconexion electrica lateral
  const elecBox = makeRoundedPanel(THREE, 0.09, 0.32, 0.24, 0.012, matCabinetDark);
  elecBox.position.set(bodyW / 2 + 0.04, 0.72, 0.28);
  group.add(elecBox);

  const switchLever = setShadow(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.09, 0.02), new THREE.MeshStandardMaterial({
    color: 0xc93b2b,
    metalness: 0.2,
    roughness: 0.5
  })));
  switchLever.position.set(bodyW / 2 + 0.09, 0.74, 0.31);
  switchLever.rotation.x = 0.25;
  group.add(switchLever);

  // Conducto electrico inferior
  const conduit = setShadow(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 8), matTrim));
  conduit.position.set(bodyW / 2 + 0.045, 0.34, 0.28);
  group.add(conduit);

  if (options && typeof options.rotationY === 'number') {
    group.rotation.y = options.rotationY;
  }

  return group;
}
