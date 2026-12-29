export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  const W = 0.68;
  const H = 0.96;
  const D = 0.68;

  group.name = 'burn_barrel_stove';
  group.userData = {
    id: '56',
    slug: 'burn_barrel_stove',
    name: 'Barril Quemador de Chapa',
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

  function createRustedBarrelTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#141210');
    grad.addColorStop(0.16, '#261e1a');
    grad.addColorStop(0.38, '#5b331f');
    grad.addColorStop(0.65, '#4c2c1d');
    grad.addColorStop(0.88, '#382219');
    grad.addColorStop(1.0, '#221712');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle heat scorch & rust patches
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 240; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const r = 6 + rand() * 28;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const isSoot = y < 140 || rand() < 0.25;
      if (isSoot) {
        g.addColorStop(0, 'rgba(18, 16, 15, 0.45)');
        g.addColorStop(1, 'rgba(18, 16, 15, 0)');
      } else {
        const rustTone = rand() < 0.5 ? '138, 62, 26' : '96, 48, 28';
        g.addColorStop(0, `rgba(${rustTone}, 0.35)`);
        g.addColorStop(1, `rgba(${rustTone}, 0)`);
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Vertical soot streaks
    for (let i = 0; i < 40; i++) {
      const x = rand() * 512;
      const w = 2 + rand() * 8;
      const h = 40 + rand() * 140;
      ctx.fillStyle = `rgba(14, 12, 11, ${0.12 + rand() * 0.22})`;
      ctx.fillRect(x, 0, w, h);
    }

    // Faint blue/grey peeling paint remnant around mid band
    ctx.fillStyle = 'rgba(62, 74, 82, 0.22)';
    for (let i = 0; i < 36; i++) {
      const x = rand() * 512;
      const y = 180 + rand() * 210;
      const w = 14 + rand() * 44;
      const h = 8 + rand() * 22;
      ctx.fillRect(x, y, w, h);
    }

    // Staggered punched vent holes (dark interior backing in alpha cutout)
    ctx.globalCompositeOperation = 'destination-out';
    const holeRows = [370, 415, 455, 290, 235];
    holeRows.forEach((rowY, rIdx) => {
      const count = rIdx < 3 ? 12 : 8;
      const offset = (rIdx % 2) * (512 / (count * 2));
      for (let i = 0; i < count; i++) {
        const cx = (i * (512 / count) + offset) % 512;
        const rx = rIdx < 3 ? 8 : 6.5;
        ctx.beginPath();
        ctx.arc(cx, rowY, rx, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.globalCompositeOperation = 'source-over';

    // Scorched dark rim around punched holes
    holeRows.forEach((rowY, rIdx) => {
      const count = rIdx < 3 ? 12 : 8;
      const offset = (rIdx % 2) * (512 / (count * 2));
      for (let i = 0; i < count; i++) {
        const cx = (i * (512 / count) + offset) % 512;
        const rx = rIdx < 3 ? 9.5 : 8;
        ctx.strokeStyle = 'rgba(18, 12, 10, 0.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, rowY, rx, 0, Math.PI * 2);
        ctx.stroke();
      }
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }

  function createAshTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 0, 256, 256);

    let seed = 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 600; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const r = 1 + rand() * 5;
      const v = Math.floor(24 + rand() * 48);
      ctx.fillStyle = `rgb(${v + 4}, ${v}, ${v - 2})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return new THREE.CanvasTexture(canvas);
  }

  const barrelTex = createRustedBarrelTexture();
  const ashTex = createAshTexture();

  const barrelMat = new THREE.MeshStandardMaterial({
    map: barrelTex,
    roughness: 0.86,
    metalness: 0.52,
    alphaTest: 0.45,
    side: THREE.DoubleSide
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x261d18,
    roughness: 0.84,
    metalness: 0.65
  });

  const sootMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1a1715,
    roughness: 0.9,
    metalness: 0.55
  });

  const rustBandMat = new THREE.MeshStandardMaterial({
    color: 0x4f2c1b,
    roughness: 0.88,
    metalness: 0.58
  });

  const grateMat = new THREE.MeshStandardMaterial({
    color: 0x2c2724,
    roughness: 0.82,
    metalness: 0.72
  });

  const ashMat = new THREE.MeshStandardMaterial({
    map: ashTex,
    roughness: 0.98,
    metalness: 0.05
  });

  const coalMat = new THREE.MeshStandardMaterial({
    color: 0x1e1917,
    roughness: 0.94,
    metalness: 0.12
  });

  const emberMat = new THREE.MeshStandardMaterial({
    color: 0x3b180c,
    emissive: 0xd9480f,
    emissiveIntensity: 0.95,
    roughness: 0.8,
    metalness: 0.08
  });

  const radius = 0.295;
  const barrelH = 0.88;
  const legH = 0.055;

  // 4 short welded angle/block feet raising the barrel slightly for airflow
  const footGeom = new THREE.BoxGeometry(0.06, legH, 0.045);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const foot = makeMesh(footGeom, sootMetalMat);
    foot.position.set(
      Math.cos(a) * (radius - 0.04),
      legH / 2,
      Math.sin(a) * (radius - 0.04)
    );
    foot.rotation.y = -a + Math.PI / 2;
    group.add(foot);
  }

  // Main perforated open-top barrel shell
  const shell = makeMesh(
    new THREE.CylinderGeometry(radius, radius * 0.985, barrelH, 32, 1, true),
    barrelMat
  );
  shell.position.y = legH + barrelH / 2;
  group.add(shell);

  // Dark bottom base plate inside the barrel
  const bottomPlate = makeMesh(
    new THREE.CylinderGeometry(radius * 0.98, radius * 0.98, 0.02, 24),
    sootMetalMat
  );
  bottomPlate.position.y = legH + 0.01;
  group.add(bottomPlate);

  // Structural rolling ribs around barrel body
  const ribHeights = [legH + 0.015, legH + 0.30, legH + 0.60, legH + barrelH - 0.01];
  ribHeights.forEach((ry, idx) => {
    const isTop = idx === ribHeights.length - 1;
    const tubeR = isTop ? 0.018 : 0.013;
    const rib = makeMesh(
      new THREE.TorusGeometry(radius + (isTop ? 0.004 : 0.006), tubeR, 10, 36),
      isTop ? rimMat : rustBandMat
    );
    rib.rotation.x = Math.PI / 2;
    rib.position.y = ry;
    group.add(rib);
  });

  // Lower ash bed
  const ashBed = makeMesh(
    new THREE.CylinderGeometry(radius * 0.95, radius * 0.95, 0.14, 24),
    ashMat
  );
  ashBed.position.y = legH + 0.09;
  group.add(ashBed);

  // Interior iron grate (resting on inner brackets around y=0.66)
  const grateY = legH + 0.60;
  const grateRing = makeMesh(
    new THREE.TorusGeometry(radius * 0.87, 0.011, 8, 24),
    grateMat
  );
  grateRing.rotation.x = Math.PI / 2;
  grateRing.position.y = grateY;
  group.add(grateRing);

  for (let i = -3; i <= 3; i++) {
    const offset = i * 0.068;
    const barLen = Math.sqrt(Math.max(0.01, (radius * 0.89) ** 2 - offset ** 2)) * 2;
    const bar = makeMesh(
      new THREE.BoxGeometry(barLen, 0.012, 0.012),
      grateMat
    );
    bar.position.set(0, grateY, offset);
    group.add(bar);
  }
  const crossBar = makeMesh(
    new THREE.BoxGeometry(0.014, 0.014, radius * 1.76),
    grateMat
  );
  crossBar.position.set(0, grateY - 0.01, 0);
  group.add(crossBar);

  // Upper ember & charcoal bed resting on top of grate
  const topAshBed = makeMesh(
    new THREE.CylinderGeometry(radius * 0.85, radius * 0.88, 0.07, 20),
    ashMat
  );
  topAshBed.position.y = grateY + 0.04;
  group.add(topAshBed);

  // Coals and subtle glowing embers clustered on top
  const coalGeom = new THREE.DodecahedronGeometry(0.042, 0);
  const emberGeom = new THREE.DodecahedronGeometry(0.032, 0);
  let seed = 9001;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 24; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * (radius * 0.72);
    const isEmber = i < 9;
    const chunk = makeMesh(isEmber ? emberGeom : coalGeom, isEmber ? emberMat : coalMat);
    const sx = 0.7 + rand() * 0.85;
    const sy = 0.45 + rand() * 0.45;
    const sz = 0.7 + rand() * 0.8;
    chunk.scale.set(sx, sy, sz);
    chunk.position.set(
      Math.cos(ang) * dist,
      grateY + 0.08 + rand() * 0.045,
      Math.sin(ang) * dist
    );
    chunk.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    group.add(chunk);
  }

  // Two small charred wood scraps poking slightly inside the top rim
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x241a14,
    roughness: 0.96,
    metalness: 0.04
  });
  const scrap1 = makeMesh(new THREE.BoxGeometry(0.32, 0.04, 0.06), woodMat);
  scrap1.position.set(-0.04, grateY + 0.14, 0.02);
  scrap1.rotation.set(0.18, 0.4, 0.48);
  group.add(scrap1);

  const scrap2 = makeMesh(new THREE.BoxGeometry(0.28, 0.035, 0.05), woodMat);
  scrap2.position.set(0.06, grateY + 0.13, -0.05);
  scrap2.rotation.set(-0.22, -0.8, -0.44);
  group.add(scrap2);

  // Welded rebar carrying handles on opposite sides near upper third
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c25,
    roughness: 0.78,
    metalness: 0.68
  });
  [-1, 1].forEach((side) => {
    const hGroup = new THREE.Group();
    const bar = makeMesh(new THREE.CylinderGeometry(0.008, 0.008, 0.15, 8), handleMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.x = side * (radius + 0.036);
    hGroup.add(bar);

    [-0.068, 0.068].forEach((zOff) => {
      const post = makeMesh(new THREE.CylinderGeometry(0.007, 0.007, 0.04, 8), handleMat);
      post.rotation.z = Math.PI / 2;
      post.position.set(side * (radius + 0.018), 0, zOff);
      hGroup.add(post);
    });
    hGroup.position.y = legH + 0.67;
    group.add(hGroup);
  });

  // Subtle rim scorch brackets (reaches height ~0.96)
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.3;
    const lug = makeMesh(new THREE.BoxGeometry(0.04, 0.025, 0.015), rimMat);
    lug.position.set(Math.cos(a) * radius, legH + barrelH + 0.012, Math.sin(a) * radius);
    lug.rotation.y = -a + Math.PI / 2;
    group.add(lug);
  }

  return group;
}
