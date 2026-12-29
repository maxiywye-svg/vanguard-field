export function createObstacle(THREE, options = {}) {
  const W = 1.55;
  const H = 1.15;
  const D = 1.1;

  const group = new THREE.Group();
  group.name = 'fishing_crates_ice_stack';
  group.userData = {
    id: '74',
    slug: 'fishing_crates_ice_stack',
    name: 'Pila de Cajas Plásticas Portuarias',
    category: 'Puerto y Carga Marítima',
    coverType: 'low',
    destructible: true,
    dimensions: { width: W, height: H, depth: D },
    collider: { type: 'box', size: [W, H, D], offset: [0, H / 2, 0] }
  };

  function makeCrateMat(hexColor) {
    return new THREE.MeshStandardMaterial({
      color: hexColor,
      roughness: 0.46,
      metalness: 0.06
    });
  }

  const blueMat = makeCrateMat(0x1f6aa5);
  const grayMat = makeCrateMat(0x7c858c);
  const orangeMat = makeCrateMat(0xd9661f);
  const slotMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e22,
    roughness: 0.92,
    metalness: 0.02
  });
  const iceMat = new THREE.MeshStandardMaterial({
    color: 0xd8ecf5,
    roughness: 0.24,
    metalness: 0.05
  });

  function createPlasticCrate(cw, ch, cd, mat, withIce) {
    const crate = new THREE.Group();
    const wallT = 0.032;
    const baseT = 0.035;

    function addPart(geo, m, x, y, z) {
      const mesh = new THREE.Mesh(geo, m);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      crate.add(mesh);
      return mesh;
    }

    // Base
    addPart(new THREE.BoxGeometry(cw, baseT, cd), mat, 0, baseT / 2, 0);

    // Paredes
    const innerH = ch - baseT;
    const wallY = baseT + innerH / 2;
    addPart(new THREE.BoxGeometry(cw, innerH, wallT), mat, 0, wallY, cd / 2 - wallT / 2);
    addPart(new THREE.BoxGeometry(cw, innerH, wallT), mat, 0, wallY, -cd / 2 + wallT / 2);
    addPart(new THREE.BoxGeometry(wallT, innerH, cd - wallT * 2), mat, -cw / 2 + wallT / 2, wallY, 0);
    addPart(new THREE.BoxGeometry(wallT, innerH, cd - wallT * 2), mat, cw / 2 - wallT / 2, wallY, 0);

    // Labio superior perimetral reforzado
    const rimH = 0.042;
    const rimW = 0.048;
    const rimY = ch - rimH / 2;
    addPart(new THREE.BoxGeometry(cw + 0.018, rimH, rimW), mat, 0, rimY, cd / 2 - rimW / 2 + 0.008);
    addPart(new THREE.BoxGeometry(cw + 0.018, rimH, rimW), mat, 0, rimY, -cd / 2 + rimW / 2 - 0.008);
    addPart(new THREE.BoxGeometry(rimW, rimH, cd + 0.018), mat, -cw / 2 + rimW / 2 - 0.008, rimY, 0);
    addPart(new THREE.BoxGeometry(rimW, rimH, cd + 0.018), mat, cw / 2 - rimW / 2 + 0.008, rimY, 0);

    // Nervaduras verticales exteriores (largo)
    const ribGeoFront = new THREE.BoxGeometry(0.022, ch - rimH - 0.01, 0.018);
    const ribCountX = 5;
    for (let i = 0; i < ribCountX; i++) {
      const rx = -cw / 2 + 0.08 + ((cw - 0.16) / (ribCountX - 1)) * i;
      addPart(ribGeoFront, mat, rx, (ch - rimH) / 2, cd / 2 + 0.005);
      addPart(ribGeoFront, mat, rx, (ch - rimH) / 2, -cd / 2 - 0.005);
    }

    // Nervaduras verticales exteriores (corto)
    const ribGeoSide = new THREE.BoxGeometry(0.018, ch - rimH - 0.01, 0.022);
    const ribZ = [-cd * 0.28, cd * 0.28];
    for (let i = 0; i < ribZ.length; i++) {
      addPart(ribGeoSide, mat, -cw / 2 - 0.005, (ch - rimH) / 2, ribZ[i]);
      addPart(ribGeoSide, mat, cw / 2 + 0.005, (ch - rimH) / 2, ribZ[i]);
    }

    // Asas recortadas simuladas en ambos costados cortos
    const handleGeo = new THREE.BoxGeometry(0.016, 0.068, 0.16);
    addPart(handleGeo, slotMat, -cw / 2 + 0.002, ch - 0.11, 0);
    addPart(handleGeo, slotMat, cw / 2 - 0.002, ch - 0.11, 0);

    // Ranuras de drenaje inferiores
    const drainGeo = new THREE.BoxGeometry(0.075, 0.022, 0.014);
    const drainXs = [-cw * 0.26, 0, cw * 0.26];
    for (let i = 0; i < drainXs.length; i++) {
      addPart(drainGeo, slotMat, drainXs[i], 0.055, cd / 2 + 0.002);
      addPart(drainGeo, slotMat, drainXs[i], 0.055, -cd / 2 - 0.002);
    }

    // Hielo picado en las cajas superiores
    if (withIce) {
      const iceGeo = new THREE.DodecahedronGeometry(0.11, 1);
      iceGeo.scale(1.8, 0.55, 1.3);
      addPart(iceGeo, iceMat, -0.08, ch - 0.04, 0.03);
      const iceGeo2 = new THREE.DodecahedronGeometry(0.08, 1);
      iceGeo2.scale(1.4, 0.48, 1.1);
      addPart(iceGeo2, iceMat, 0.12, ch - 0.035, -0.06);
    }

    return crate;
  }

  const cw = 0.72;
  const ch = 0.37;
  const cd = 0.5;

  // Exactamente 6 cajones plasticos apilados (3 en base, 2 en nivel medio, 1 en nivel superior)
  const placements = [
    // Nivel 0 (base en Y=0)
    { x: -0.39, y: 0, z: -0.27, rotY: 0.03, mat: blueMat, ice: false },
    { x: 0.38, y: 0, z: -0.24, rotY: -0.04, mat: grayMat, ice: false },
    { x: -0.04, y: 0, z: 0.28, rotY: 0.06, mat: orangeMat, ice: false },
    // Nivel 1
    { x: -0.37, y: ch, z: -0.25, rotY: -0.05, mat: orangeMat, ice: false },
    { x: 0.36, y: ch, z: -0.21, rotY: 0.08, mat: blueMat, ice: true },
    // Nivel 2 (tope total <= 1.15m)
    { x: -0.34, y: ch * 2, z: -0.22, rotY: 0.09, mat: grayMat, ice: true }
  ];

  for (let i = 0; i < placements.length; i++) {
    const p = placements[i];
    const crate = createPlasticCrate(cw, ch, cd, p.mat, p.ice);
    crate.position.set(p.x, p.y, p.z);
    crate.rotation.y = p.rotY;
    group.add(crate);
  }

  return group;
}
