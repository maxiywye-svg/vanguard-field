// Mostrador Blindado en Esquina - Three.js r128 procedural module

function createMarbleTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Warm off-white marble base
  ctx.fillStyle = '#e8e5de';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle soft cloudy patches
  for (let i = 0; i < 18; i++) {
    const x = (i * 61) % 256;
    const y = (i * 89) % 256;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, 46);
    grad.addColorStop(0, 'rgba(205, 198, 188, 0.25)');
    grad.addColorStop(1, 'rgba(232, 229, 222, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }

  // Diagonal veining
  ctx.strokeStyle = 'rgba(130, 128, 124, 0.28)';
  for (let v = 0; v < 9; v++) {
    ctx.lineWidth = v % 3 === 0 ? 2.2 : 1.1;
    ctx.beginPath();
    let vx = (v * 33) % 256;
    ctx.moveTo(vx, 0);
    for (let vy = 0; vy <= 256; vy += 32) {
      vx += Math.sin(vy * 0.04 + v) * 14 + 6;
      ctx.lineTo(vx % 256, vy);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function createOakWoodTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#7c5333';
  ctx.fillRect(0, 0, 256, 256);

  // Fine vertical oak grain
  for (let x = 0; x < 256; x += 2) {
    const wave = Math.sin(x * 0.23) * 12 + ((x * 17) % 15) - 7;
    const r = Math.min(255, Math.max(0, 124 + Math.floor(wave)));
    const g = Math.min(255, Math.max(0, 83 + Math.floor(wave * 0.72)));
    const b = Math.min(255, Math.max(0, 51 + Math.floor(wave * 0.5)));
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.55)`;
    ctx.fillRect(x, 0, 2, 256);
  }

  // Plank divider lines
  ctx.fillStyle = 'rgba(40, 24, 12, 0.35)';
  for (let px = 64; px < 256; px += 64) {
    ctx.fillRect(px, 0, 2, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function setShadowRecursive(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export function createObstacle(THREE, options = {}) {
  const W = 2.0;
  const H = 1.32;
  const D = 1.1;

  const group = new THREE.Group();
  group.name = 'bank_teller_counter_corner';
  group.userData = {
    id: '82',
    slug: 'bank_teller_counter_corner',
    name: 'Mostrador Blindado en Esquina',
    category: 'Oficina, Banco y Metro',
    coverType: 'mid',
    destructible: false,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  const marbleTex = createMarbleTexture(THREE);
  const oakTex = createOakWoodTexture(THREE);

  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: marbleTex,
    metalness: 0.08,
    roughness: 0.22
  });

  const oakMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: oakTex,
    metalness: 0.05,
    roughness: 0.58
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xb08448,
    metalness: 0.88,
    roughness: 0.28
  });

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xbec5cc,
    metalness: 0.92,
    roughness: 0.24
  });

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xbfdce2,
    metalness: 0.15,
    roughness: 0.08,
    transparent: true,
    opacity: 0.42
  });

  const darkAccentMat = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    metalness: 0.45,
    roughness: 0.52
  });

  const plinthH = 0.1;
  const bodyH = 0.82; // Top of body at 0.92
  const slabH = 0.055; // Top of marble slab at 0.975
  const glassH = H - (plinthH + bodyH + slabH); // ~0.345 low armored glass shield

  // Main front wing along X (depth 0.52 at +Z edge)
  const mainD = 0.52;
  const mainZ = D / 2 - mainD / 2; // +0.29

  // Return wing on the right side (+X) extending back to -Z
  const wingW = 0.56;
  const wingD = D - mainD; // 0.58
  const wingX = W / 2 - wingW / 2; // +0.72
  const wingZ = -D / 2 + wingD / 2; // -0.26

  // 1. Bronze kickplate plinth on Y=0
  const mainPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.04, plinthH, mainD - 0.04),
    bronzeMat
  );
  mainPlinth.position.set(0, plinthH / 2, mainZ);
  group.add(mainPlinth);

  const wingPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(wingW - 0.04, plinthH, wingD),
    bronzeMat
  );
  wingPlinth.position.set(wingX, plinthH / 2, wingZ);
  group.add(wingPlinth);

  // 2. Oak paneled counter body
  const mainBody = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.02, bodyH, mainD - 0.02),
    oakMat
  );
  mainBody.position.set(0, plinthH + bodyH / 2, mainZ);
  group.add(mainBody);

  const wingBody = new THREE.Mesh(
    new THREE.BoxGeometry(wingW - 0.02, bodyH, wingD),
    oakMat
  );
  wingBody.position.set(wingX, plinthH + bodyH / 2, wingZ);
  group.add(wingBody);

  // Decorative recessed marble front inlay panel on customer side (+Z)
  const inlay = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.24, bodyH - 0.22, 0.02),
    marbleMat
  );
  inlay.position.set(0, plinthH + bodyH / 2, D / 2 - 0.008);
  group.add(inlay);

  // Bronze horizontal reveal strips framing the marble inlay
  const trimGeom = new THREE.BoxGeometry(W - 0.16, 0.024, 0.028);
  const trimTop = new THREE.Mesh(trimGeom, bronzeMat);
  trimTop.position.set(0, plinthH + bodyH - 0.095, D / 2 - 0.004);
  group.add(trimTop);

  const trimBot = new THREE.Mesh(trimGeom, bronzeMat);
  trimBot.position.set(0, plinthH + 0.095, D / 2 - 0.004);
  group.add(trimBot);

  // Vertical bronze dividers along the oak front
  const divGeom = new THREE.BoxGeometry(0.026, bodyH - 0.21, 0.03);
  for (let i = -1; i <= 1; i++) {
    const div = new THREE.Mesh(divGeom, bronzeMat);
    div.position.set(i * 0.52, plinthH + bodyH / 2, D / 2 - 0.004);
    group.add(div);
  }

  // Right outer marble inlay panel on wing
  const wingInlay = new THREE.Mesh(
    new THREE.BoxGeometry(0.02, bodyH - 0.22, wingD - 0.16),
    marbleMat
  );
  wingInlay.position.set(W / 2 - 0.008, plinthH + bodyH / 2, wingZ);
  group.add(wingInlay);

  // 3. Marble countertop slabs (L-shape flush corner)
  const slabY = plinthH + bodyH + slabH / 2;
  const mainSlab = new THREE.Mesh(
    new THREE.BoxGeometry(W, slabH, mainD),
    marbleMat
  );
  mainSlab.position.set(0, slabY, mainZ);
  group.add(mainSlab);

  const wingSlab = new THREE.Mesh(
    new THREE.BoxGeometry(wingW, slabH, wingD),
    marbleMat
  );
  wingSlab.position.set(wingX, slabY, wingZ);
  group.add(wingSlab);

  // Lower teller writing desk on the back (-Z) inner side of main wing
  const deskSlab = new THREE.Mesh(
    new THREE.BoxGeometry(W - wingW - 0.06, 0.035, 0.24),
    oakMat
  );
  deskSlab.position.set(-wingW / 2 + 0.02, 0.72, mainZ - mainD / 2 - 0.11);
  group.add(deskSlab);

  // 4. Stainless steel deal tray recessed on front teller window
  const trayBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.014, 0.26),
    steelMat
  );
  trayBase.position.set(-0.22, plinthH + bodyH + slabH + 0.004, mainZ + 0.08);
  group.add(trayBase);

  const trayDip = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.006, 0.18),
    darkAccentMat
  );
  trayDip.position.set(-0.22, plinthH + bodyH + slabH + 0.01, mainZ + 0.08);
  group.add(trayDip);

  // 5. Low armored glass security screen & bronze stanchion posts
  const glassBaseY = plinthH + bodyH + slabH;
  const glassZ = mainZ + 0.08;
  const glassT = 0.022;

  const frontGlass = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.12, glassH - 0.02, glassT),
    glassMat
  );
  frontGlass.position.set(0, glassBaseY + (glassH - 0.02) / 2, glassZ);
  group.add(frontGlass);

  // Top bronze rail capping the front glass
  const topRail = new THREE.Mesh(
    new THREE.BoxGeometry(W - 0.08, 0.024, 0.038),
    bronzeMat
  );
  topRail.position.set(0, H - 0.012, glassZ);
  group.add(topRail);

  // Vertical bronze stanchions supporting the armored glass
  const stanchionGeom = new THREE.BoxGeometry(0.042, glassH, 0.042);
  const stanchionX = [-W / 2 + 0.06, -0.45, 0.02, 0.48, W / 2 - 0.06];
  for (let s = 0; s < stanchionX.length; s++) {
    const post = new THREE.Mesh(stanchionGeom, bronzeMat);
    post.position.set(stanchionX[s], glassBaseY + glassH / 2, glassZ);
    group.add(post);
  }

  // Acoustic circular speak-through grille mounted on the glass
  const grilleRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.03, 18),
    bronzeMat
  );
  grilleRing.rotation.x = Math.PI / 2;
  grilleRing.position.set(-0.22, glassBaseY + 0.17, glassZ);
  group.add(grilleRing);

  const grilleInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.032, 16),
    steelMat
  );
  grilleInner.rotation.x = Math.PI / 2;
  grilleInner.position.set(-0.22, glassBaseY + 0.17, glassZ);
  group.add(grilleInner);

  // Return side low glass panel along the corner wing
  const sideGlassLen = wingD + 0.18;
  const sideGlass = new THREE.Mesh(
    new THREE.BoxGeometry(glassT, glassH - 0.02, sideGlassLen),
    glassMat
  );
  sideGlass.position.set(W / 2 - 0.06, glassBaseY + (glassH - 0.02) / 2, -D / 2 + sideGlassLen / 2 + 0.02);
  group.add(sideGlass);

  const sideTopRail = new THREE.Mesh(
    new THREE.BoxGeometry(0.038, 0.024, sideGlassLen + 0.04),
    bronzeMat
  );
  sideTopRail.position.set(W / 2 - 0.06, H - 0.012, -D / 2 + sideGlassLen / 2 + 0.02);
  group.add(sideTopRail);

  const sideEndPost = new THREE.Mesh(stanchionGeom, bronzeMat);
  sideEndPost.position.set(W / 2 - 0.06, glassBaseY + glassH / 2, -D / 2 + 0.04);
  group.add(sideEndPost);

  setShadowRecursive(group);
  return group;
}
