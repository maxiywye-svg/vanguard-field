export function createObstacle(THREE, options = {}) {
  const group = new THREE.Group();
  group.name = 'hesco_bastion_single';

  const W = 1.2;
  const H = 1.35;
  const D = 1.2;

  group.userData = {
    id: '08',
    slug: 'hesco_bastion_single',
    name: 'Bastión Hesco Individual',
    category: 'Defensas Militares',
    coverType: 'mid',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  let seed = (options.seed !== undefined ? options.seed : 803) >>> 0;
  function rand() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function setShadow(obj) {
    obj.castShadow = true;
    obj.receiveShadow = true;
    return obj;
  }

  function makeWireMeshTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, size, size);

    const cells = 8;
    const step = size / cells;

    for (let i = 0; i <= cells; i++) {
      const p = i * step;

      ctx.fillStyle = '#aeb4b8';
      ctx.fillRect(p - 3, 0, 6, size);
      ctx.fillStyle = '#d3d9dd';
      ctx.fillRect(p - 1, 0, 2, size);

      ctx.fillStyle = '#a0a6aa';
      ctx.fillRect(0, p - 3, size, 6);
      ctx.fillStyle = '#c9cfd3';
      ctx.fillRect(0, p - 1, size, 2);
    }

    for (let y = 0; y <= cells; y++) {
      for (let x = 0; x <= cells; x++) {
        ctx.fillStyle = '#73797d';
        ctx.fillRect(x * step - 4, y * step - 4, 8, 8);
        ctx.fillStyle = '#bcc2c7';
        ctx.fillRect(x * step - 2, y * step - 2, 4, 4);
      }
    }

    for (let i = 0; i < 45; i++) {
      const rx = Math.floor(rand() * (cells + 1)) * step;
      const ry = rand() * size;
      ctx.fillStyle = 'rgba(130, 82, 48, 0.35)';
      ctx.fillRect(rx - 2, ry, 4, 5 + rand() * 8);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 1);
    return tex;
  }

  function makeGeotextileTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#c8b693');
    grad.addColorStop(0.55, '#b6a17e');
    grad.addColorStop(1, '#847459');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    for (let x = 0; x < size; x += 2) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,248,230,0.06)' : 'rgba(65,55,40,0.07)';
      ctx.fillRect(x, 0, 1, size);
    }
    for (let y = 0; y < size; y += 3) {
      ctx.fillStyle = 'rgba(70,60,44,0.06)';
      ctx.fillRect(0, y, size, 1);
    }

    const step = size / 8;
    ctx.strokeStyle = 'rgba(60, 50, 36, 0.28)';
    ctx.lineWidth = 4;
    for (let i = 1; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(i * step, 0);
      ctx.lineTo(i * step, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i * step);
      ctx.lineTo(size, i * step);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeGravelTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#99896c';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 950; i++) {
      const px = rand() * size;
      const py = rand() * size;
      const r = 1.5 + rand() * 4.5;
      const tone = Math.floor(110 + rand() * 88);
      const warm = Math.floor((rand() - 0.3) * 20);
      ctx.fillStyle = `rgb(${tone + warm}, ${tone + Math.floor(warm * 0.45)}, ${tone - 14})`;
      ctx.beginPath();
      ctx.ellipse(px, py, r, r * (0.65 + rand() * 0.35), rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  const wireTex = makeWireMeshTexture();
  const geoTex = makeGeotextileTexture();
  const gravelTex = makeGravelTexture();

  const meshMat = new THREE.MeshStandardMaterial({
    color: 0xd0d4d8,
    map: wireTex,
    alphaTest: 0.45,
    side: THREE.DoubleSide,
    metalness: 0.78,
    roughness: 0.38
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x9aa2a8,
    metalness: 0.82,
    roughness: 0.35
  });

  const linerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: geoTex,
    roughness: 0.94,
    metalness: 0.02
  });

  const gravelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: gravelTex,
    bumpMap: gravelTex,
    bumpScale: 0.022,
    roughness: 0.96,
    metalness: 0.03
  });

  const bodyH = 1.18;
  const bodyW = 1.14;
  const bodyD = 1.14;

  const linerGeo = new THREE.BoxGeometry(bodyW - 0.02, bodyH, bodyD - 0.02, 8, 8, 8);
  const lPos = linerGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const x = lPos.getX(i);
    const y = lPos.getY(i);
    const z = lPos.getZ(i);
    const ny = y / (bodyH * 0.5);
    const nx = x / (bodyW * 0.5);
    const nz = z / (bodyD * 0.5);
    const bulge = (1.0 - ny * ny) * 0.034;
    const edgeFactorX = Math.max(0, 1.0 - nz * nz);
    const edgeFactorZ = Math.max(0, 1.0 - nx * nx);
    lPos.setXYZ(
      i,
      x + Math.sign(x) * bulge * edgeFactorX * (Math.abs(nx) > 0.7 ? 1 : 0),
      y,
      z + Math.sign(z) * bulge * edgeFactorZ * (Math.abs(nz) > 0.7 ? 1 : 0)
    );
  }
  linerGeo.computeVertexNormals();
  const liner = setShadow(new THREE.Mesh(linerGeo, linerMat));
  liner.position.y = bodyH * 0.5;
  group.add(liner);

  const panelGeo = new THREE.PlaneGeometry(bodyW + 0.025, bodyH + 0.015, 6, 6);
  const pPos = panelGeo.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const x = pPos.getX(i);
    const y = pPos.getY(i);
    const bow = Math.cos((x / (bodyW * 0.55)) * Math.PI * 0.5) * Math.cos((y / (bodyH * 0.55)) * Math.PI * 0.5) * 0.022;
    pPos.setZ(i, bow);
  }
  panelGeo.computeVertexNormals();

  const sideDefs = [
    { pos: [0, bodyH * 0.5, bodyD * 0.5 + 0.01], rotY: 0 },
    { pos: [0, bodyH * 0.5, -(bodyD * 0.5 + 0.01)], rotY: Math.PI },
    { pos: [bodyW * 0.5 + 0.01, bodyH * 0.5, 0], rotY: Math.PI * 0.5 },
    { pos: [-(bodyW * 0.5 + 0.01), bodyH * 0.5, 0], rotY: -Math.PI * 0.5 }
  ];
  for (let i = 0; i < sideDefs.length; i++) {
    const sd = sideDefs[i];
    const panel = setShadow(new THREE.Mesh(panelGeo, meshMat));
    panel.position.set(sd.pos[0], sd.pos[1], sd.pos[2]);
    panel.rotation.y = sd.rotY;
    group.add(panel);
  }

  const cornerX = bodyW * 0.5 + 0.012;
  const cornerZ = bodyD * 0.5 + 0.012;
  const corners = [
    [-cornerX, -cornerZ],
    [cornerX, -cornerZ],
    [cornerX, cornerZ],
    [-cornerX, cornerZ]
  ];
  const rodGeo = new THREE.CylinderGeometry(0.012, 0.012, bodyH + 0.02, 8);
  const clipRingGeo = new THREE.TorusGeometry(0.024, 0.005, 6, 10);

  for (let c = 0; c < corners.length; c++) {
    const [cx, cz] = corners[c];
    const rod = setShadow(new THREE.Mesh(rodGeo, steelMat));
    rod.position.set(cx, bodyH * 0.5 + 0.01, cz);
    group.add(rod);

    for (let k = 0; k < 10; k++) {
      const clip = setShadow(new THREE.Mesh(clipRingGeo, steelMat));
      clip.position.set(cx, 0.08 + k * 0.112, cz);
      clip.rotation.x = Math.PI * 0.42;
      clip.rotation.y = (c * Math.PI * 0.5) + 0.78;
      group.add(clip);
    }
  }

  const rimYLevels = [0.02, bodyH + 0.005];
  const barLongGeo = new THREE.CylinderGeometry(0.008, 0.008, bodyW + 0.03, 6);
  for (let r = 0; r < rimYLevels.length; r++) {
    const ry = rimYLevels[r];
    [-1, 1].forEach((sgn) => {
      const barX = setShadow(new THREE.Mesh(barLongGeo, steelMat));
      barX.rotation.z = Math.PI * 0.5;
      barX.position.set(0, ry, sgn * cornerZ);
      group.add(barX);

      const barZ = setShadow(new THREE.Mesh(barLongGeo, steelMat));
      barZ.rotation.x = Math.PI * 0.5;
      barZ.position.set(sgn * cornerX, ry, 0);
      group.add(barZ);
    });
  }

  const moundGeo = new THREE.PlaneGeometry(bodyW - 0.01, bodyD - 0.01, 12, 12);
  moundGeo.rotateX(-Math.PI * 0.5);
  const mPos = moundGeo.attributes.position;
  for (let i = 0; i < mPos.count; i++) {
    const mx = mPos.getX(i);
    const mz = mPos.getZ(i);
    const nx = mx / (bodyW * 0.5);
    const nz = mz / (bodyD * 0.5);
    const dome = Math.max(0, Math.cos(nx * Math.PI * 0.5) * Math.cos(nz * Math.PI * 0.5));
    const noise = (Math.sin(mx * 9.3 + mz * 7.1) + Math.cos(mx * 5.2 - mz * 11.4)) * 0.014;
    mPos.setY(i, Math.pow(dome, 0.72) * 0.165 + noise * dome);
  }
  moundGeo.computeVertexNormals();
  const mound = setShadow(new THREE.Mesh(moundGeo, gravelMat));
  mound.position.y = bodyH - 0.005;
  group.add(mound);

  const rockGeo = new THREE.DodecahedronGeometry(0.032, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8f836e, roughness: 0.95, metalness: 0.04 });
  for (let i = 0; i < 18; i++) {
    const rx = (rand() - 0.5) * (bodyW * 0.78);
    const rz = (rand() - 0.5) * (bodyD * 0.78);
    const dome = Math.max(0, Math.cos((rx / (bodyW * 0.5)) * Math.PI * 0.5) * Math.cos((rz / (bodyD * 0.5)) * Math.PI * 0.5));
    const rock = setShadow(new THREE.Mesh(rockGeo, rockMat));
    const s = 0.65 + rand() * 0.9;
    rock.scale.set(s * 1.15, s * 0.55, s * 0.95);
    rock.position.set(rx, bodyH + Math.pow(dome, 0.72) * 0.158, rz);
    rock.rotation.set(rand() * 3.14, rand() * 3.14, rand() * 3.14);
    group.add(rock);
  }

  const box = new THREE.Box3().setFromObject(group);
  group.position.y -= box.min.y;

  return group;
}
