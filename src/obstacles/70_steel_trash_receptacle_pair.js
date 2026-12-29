// 70_steel_trash_receptacle_pair.js - Par de Papeleras Urbanas (Three.js r128)

function createCanvasTexture(THREE, width, height, drawFn) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawFn(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createPerforatedSteelTexture(THREE) {
  return createCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2d3238';
    ctx.fillRect(0, 0, w, h);

    // Grid of dark recessed perforations
    ctx.fillStyle = '#111417';
    const cols = 16;
    const rows = 14;
    const stepX = w / cols;
    const stepY = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = (c + 0.5) * stepX + (r % 2 === 0 ? 0 : stepX * 0.25);
        const cy = (r + 0.5) * stepY;
        ctx.beginPath();
        ctx.arc(cx % w, cy, 4.2, 0, Math.PI * 2);
        ctx.fill();

        // Subtle rim highlight
        ctx.strokeStyle = 'rgba(180,190,200,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx % w, cy, 4.6, Math.PI * 0.1, Math.PI * 0.85);
        ctx.stroke();
      }
    }
  });
}

function createLabelPlateTexture(THREE, label, accentColor) {
  return createCanvasTexture(THREE, 256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#1d2126';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accentColor;
    ctx.fillRect(0, 0, 26, h);
    ctx.fillRect(w - 26, 0, 26, h);
    ctx.fillStyle = '#f0f3f6';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2 + 1);
  });
}

function applyShadows(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  const W = 1.50;
  const H = 1.02;
  const D = 0.65;

  group.name = 'steel_trash_receptacle_pair';
  group.userData = {
    id: '70',
    slug: 'steel_trash_receptacle_pair',
    name: 'Par de Papeleras Urbanas',
    category: 'Mobiliario Urbano',
    coverType: 'low',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  const perfTex = createPerforatedSteelTexture(THREE);

  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x262b30,
    metalness: 0.78,
    roughness: 0.42
  });
  const perfSteelMat = new THREE.MeshStandardMaterial({
    color: perfTex ? 0xffffff : 0x2f343a,
    map: perfTex || null,
    metalness: 0.74,
    roughness: 0.46
  });
  const innerLinerMat = new THREE.MeshStandardMaterial({
    color: 0x14171a,
    metalness: 0.25,
    roughness: 0.78
  });
  const trimSteelMat = new THREE.MeshStandardMaterial({
    color: 0x9aa3ad,
    metalness: 0.88,
    roughness: 0.28
  });

  // Anchored steel base plinth connecting both receptacles
  const plinthH = 0.045;
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.04, plinthH, D - 0.06),
    darkSteelMat
  );
  plinth.position.set(0, plinthH / 2, 0);
  group.add(plinth);

  // Corner anchor bolts on plinth
  const boltGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.018, 6);
  for (const bx of [-0.66, 0.0, 0.66]) {
    for (const bz of [-0.24, 0.24]) {
      const bolt = new THREE.Mesh(boltGeo, trimSteelMat);
      bolt.position.set(bx, plinthH + 0.008, bz);
      group.add(bolt);
    }
  }

  // Central connecting steel yoke bar
  const centerBridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.06, 0.14),
    darkSteelMat
  );
  centerBridge.position.set(0, 0.46, 0);
  group.add(centerBridge);

  const bins = [
    { x: -0.39, label: 'RESIDUOS', accent: '#6c757d' },
    { x: 0.39, label: 'RECICLAR', accent: '#2f9e44' }
  ];

  bins.forEach((cfg) => {
    const bin = new THREE.Group();
    bin.position.set(cfg.x, 0, 0);

    // Circular pedestal foot ring
    const footRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.255, 0.275, 0.055, 24),
      darkSteelMat
    );
    footRing.position.set(0, plinthH + 0.0275, 0);
    bin.add(footRing);

    // Main perforated cylindrical body
    const bodyH = 0.64;
    const bodyBaseY = plinthH + 0.055;
    const bodyCenterY = bodyBaseY + bodyH / 2;
    const outerRadius = 0.265;

    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(outerRadius, outerRadius - 0.01, bodyH, 24),
      perfSteelMat
    );
    shell.position.set(0, bodyCenterY, 0);
    bin.add(shell);

    // Vertical structural steel ribs around cylinder
    const ribCount = 8;
    const ribGeo = new THREE.BoxGeometry(0.018, bodyH + 0.01, 0.022);
    for (let i = 0; i < ribCount; i++) {
      const angle = (i / ribCount) * Math.PI * 2;
      const rib = new THREE.Mesh(ribGeo, darkSteelMat);
      rib.position.set(
        Math.cos(angle) * (outerRadius + 0.002),
        bodyCenterY,
        Math.sin(angle) * (outerRadius + 0.002)
      );
      rib.rotation.y = -angle;
      bin.add(rib);
    }

    // Reinforcing horizontal steel bands
    for (const by of [bodyBaseY + 0.03, bodyBaseY + bodyH - 0.03]) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(outerRadius + 0.004, 0.015, 8, 28),
        darkSteelMat
      );
      band.rotation.x = Math.PI / 2;
      band.position.set(0, by, 0);
      bin.add(band);
    }

    // Accent collar stripe identifying waste stream
    const accentMat = new THREE.MeshStandardMaterial({
      color: cfg.accent,
      metalness: 0.45,
      roughness: 0.38
    });
    const accentBand = new THREE.Mesh(
      new THREE.CylinderGeometry(outerRadius + 0.008, outerRadius + 0.008, 0.032, 24),
      accentMat
    );
    accentBand.position.set(0, bodyBaseY + bodyH - 0.09, 0);
    bin.add(accentBand);

    // Inner dark liner drum top opening
    const liner = new THREE.Mesh(
      new THREE.CylinderGeometry(outerRadius - 0.035, outerRadius - 0.035, 0.06, 20),
      innerLinerMat
    );
    liner.position.set(0, bodyBaseY + bodyH + 0.01, 0);
    bin.add(liner);

    // 4 short support posts holding up the protective dome hood
    const postH = 0.145;
    const postBaseY = bodyBaseY + bodyH;
    const postGeo = new THREE.CylinderGeometry(0.013, 0.013, postH, 8);
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const post = new THREE.Mesh(postGeo, darkSteelMat);
      post.position.set(
        Math.cos(angle) * (outerRadius - 0.02),
        postBaseY + postH / 2,
        Math.sin(angle) * (outerRadius - 0.02)
      );
      bin.add(post);
    }

    // Dome hood rim collar
    const hoodY = postBaseY + postH;
    const hoodRim = new THREE.Mesh(
      new THREE.TorusGeometry(outerRadius + 0.015, 0.016, 8, 28),
      darkSteelMat
    );
    hoodRim.rotation.x = Math.PI / 2;
    hoodRim.position.set(0, hoodY, 0);
    bin.add(hoodRim);

    // Protective upper dome cap (reaching Y=1.02)
    const domeGeo = new THREE.SphereGeometry(
      outerRadius + 0.018,
      24,
      12,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.48
    );
    domeGeo.scale(1, 0.48, 1);
    const dome = new THREE.Mesh(domeGeo, darkSteelMat);
    dome.position.set(0, hoodY - 0.005, 0);
    bin.add(dome);

    // Small finial knob at apex of dome
    const finial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.036, 0.022, 12),
      trimSteelMat
    );
    finial.position.set(0, hoodY + 0.125, 0);
    bin.add(finial);

    // Front identification plaque with CanvasTexture
    const labelTex = createLabelPlateTexture(THREE, cfg.label, cfg.accent);
    const labelMat = new THREE.MeshStandardMaterial({
      color: labelTex ? 0xffffff : cfg.accent,
      map: labelTex || null,
      metalness: 0.4,
      roughness: 0.36
    });
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.068, 0.018),
      labelMat
    );
    plaque.position.set(0, bodyBaseY + bodyH - 0.18, outerRadius + 0.008);
    bin.add(plaque);

    // Small stainless side lock latch
    const latch = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.06, 0.03),
      trimSteelMat
    );
    latch.position.set(outerRadius + 0.006, bodyBaseY + bodyH - 0.15, 0);
    bin.add(latch);

    group.add(bin);
  });

  // Subtle ground guide rail behind pair
  if (options.includeBackRail !== false) {
    const backRail = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.12, 0.038, 0.038),
      darkSteelMat
    );
    backRail.position.set(0, 0.24, -0.27);
    group.add(backRail);
  }

  applyShadows(group);
  return group;
}
