/**
 * Vanguard Field v7.5 — Redesigned Tactical Maps (Daylight, Airtight Perimeter, 3-Lane CQB Flow)
 * Replaces the old cluttered geometry for:
 *   - de_fabrica (Refinería)
 *   - de_puerto  (Puerto)
 *   - de_neblina (Metro)
 *   - de_bunker  (Búnker)
 *
 * Playable bounds (-58.2 .. +58.2) and spawn points remain 100% synchronized with rust/vf-mp-core/src/maps.rs.
 * Primitive tuple format: [typeIdx(0=box,1=ramp,2=cyl), matIdx, px, py, pz, sx, sy, sz, rx, ry, rz, flags]
 * Flags: 1=solidCollider, 2=perimDecor, 4=walkable, 8=roof, 16=radar, 32=groundPlane
 */

function createMapBuilder(mats) {
  const matIndex = new Map();
  mats.forEach((m, i) => matIndex.set(m, i));
  const prims = [];

  const mIdx = (name) => {
    const i = matIndex.get(name);
    if (i === undefined) throw new Error(`Unknown material: ${name}`);
    return i;
  };

  function box(mat, px, py, pz, sx, sy, sz, flags = 17, ry = 0) {
    prims.push([0, mIdx(mat), px, py, pz, sx, sy, sz, 0, ry, 0, flags]);
  }

  function floor(mat, px, py, pz, sx, sy, sz) {
    prims.push([0, mIdx(mat), px, py, pz, sx, sy, sz, 0, 0, 0, 36]);
  }

  function groundDecor(mat, px, py, pz, sx, sy, sz) {
    prims.push([0, mIdx(mat), px, py, pz, sx, sy, sz, 0, 0, 0, 32]);
  }

  function ramp(mat, px, py, pz, sx, sy, sz, ry = 0) {
    prims.push([1, mIdx(mat), px, py, pz, sx, sy, sz, 0, ry, 0, 21]);
  }

  function cyl(mat, px, py, pz, rTop, rBot, h, flags = 17) {
    prims.push([2, mIdx(mat), px, py, pz, rTop, rBot, h, 0, 0, 0, flags]);
  }

  // Airtight 11m-tall fortified perimeter enclosure (inner face at +/-58.0, zero escape gaps)
  function addAirtightPerimeter(wallMat, trimMat, pillarMat, height = 11.0) {
    const halfH = height * 0.5;
    // 4 continuous solid walls (flags = 1 | 16 so bullets hit & spawn dust, player cannot escape)
    box(wallMat,   0, halfH, -59.0, 120.0, height, 2.0, 17);
    box(wallMat,   0, halfH,  59.0, 120.0, height, 2.0, 17);
    box(wallMat, -59.0, halfH, 0,   2.0, height, 120.0, 17);
    box(wallMat,  59.0, halfH, 0,   2.0, height, 120.0, 17);

    // Lower protective plinth & top parapet cornice
    box(trimMat,   0, 0.55, -57.85, 116.0, 1.1, 0.35, 16);
    box(trimMat,   0, 0.55,  57.85, 116.0, 1.1, 0.35, 16);
    box(trimMat, -57.85, 0.55, 0,   0.35, 1.1, 116.0, 16);
    box(trimMat,  57.85, 0.55, 0,   0.35, 1.1, 116.0, 16);

    box(trimMat,   0, height - 0.35, -57.75, 116.0, 0.7, 0.65, 8);
    box(trimMat,   0, height - 0.35,  57.75, 116.0, 0.7, 0.65, 8);
    box(trimMat, -57.75, height - 0.35, 0,   0.65, 0.7, 116.0, 8);
    box(trimMat,  57.75, height - 0.35, 0,   0.65, 0.7, 116.0, 8);

    // Structural perimeter buttress pillars every 19m for depth and readability
    for (const pos of [-38, -19, 0, 19, 38]) {
      box(pillarMat, pos, halfH, -57.7, 1.5, height + 0.4, 0.85, 17);
      box(pillarMat, pos, halfH,  57.7, 1.5, height + 0.4, 0.85, 17);
      box(pillarMat, -57.7, halfH, pos, 0.85, height + 0.4, 1.5, 17);
      box(pillarMat,  57.7, halfH, pos, 0.85, height + 0.4, 1.5, 17);
    }
  }

  // Helper: straight wall with a centered doorway opening (width gapW, lintel above doorH)
  function wallWithDoorX(mat, lintelMat, cx, z, totalW, h, thick, gapW, doorH = 3.2) {
    const segW = (totalW - gapW) * 0.5;
    if (segW > 0.2) {
      box(mat, cx - (gapW * 0.5 + segW * 0.5), h * 0.5, z, segW, h, thick, 17);
      box(mat, cx + (gapW * 0.5 + segW * 0.5), h * 0.5, z, segW, h, thick, 17);
    }
    const lintelH = h - doorH;
    if (lintelH > 0.2) {
      box(lintelMat || mat, cx, doorH + lintelH * 0.5, z, gapW + 0.4, lintelH, thick + 0.12, 25);
    }
  }

  function wallWithDoorZ(mat, lintelMat, x, cz, totalD, h, thick, gapW, doorH = 3.2) {
    const segD = (totalD - gapW) * 0.5;
    if (segD > 0.2) {
      box(mat, x, h * 0.5, cz - (gapW * 0.5 + segD * 0.5), thick, h, segD, 17);
      box(mat, x, h * 0.5, cz + (gapW * 0.5 + segD * 0.5), thick, h, segD, 17);
    }
    const lintelH = h - doorH;
    if (lintelH > 0.2) {
      box(lintelMat || mat, x, doorH + lintelH * 0.5, cz, thick + 0.12, lintelH, gapW + 0.4, 25);
    }
  }

  return { prims, box, floor, groundDecor, ramp, cyl, addAirtightPerimeter, wallWithDoorX, wallWithDoorZ };
}

// ============================================================================
// 1. REFINERÍA (de_fabrica) — Industrial Daylight Refinery Compound
// ============================================================================
function buildRefineria() {
  const mats = [
    'asphalt', 'concrete', 'concrete_dark', 'red_brick', 'steel_dark',
    'steel_blue', 'corrugated_iron', 'hazard_stripe', 'metal_rust',
    'metal_yellow', 'metal_red', 'wood_crate', 'wood_plank',
    'site_a_decal', 'site_b_decal', 'sign_a', 'sign_b'
  ];
  const b = createMapBuilder(mats);

  // --- FLOOR ZONES (Clean multi-zone industrial floor) ---
  b.floor('asphalt', 0, -0.5, 0, 120, 1.0, 120);
  // Concrete industrial aprons for Site B (West), Site A (East), and Spawn Pads
  b.floor('concrete', -39, 0.02, -4, 30, 0.04, 52);
  b.floor('concrete',  39, 0.02, -4, 30, 0.04, 52);
  b.floor('concrete',   0, 0.02, -46, 36, 0.04, 18);
  b.floor('concrete',   0, 0.02,  46, 36, 0.04, 18);
  b.floor('concrete_dark', 0, 0.02, 0, 26, 0.04, 34);
  // Yellow/black industrial safety walkways
  b.groundDecor('hazard_stripe', -23.5, 0.03, -4, 0.9, 0.04, 52);
  b.groundDecor('hazard_stripe',  23.5, 0.03, -4, 0.9, 0.04, 52);
  b.groundDecor('hazard_stripe',   0, 0.03, -36.5, 36, 0.04, 0.8);
  b.groundDecor('hazard_stripe',   0, 0.03,  36.5, 36, 0.04, 0.8);
  // Site decals
  b.groundDecor('site_a_decal', 39, 0.05, -8, 6.4, 0.04, 6.4);
  b.groundDecor('site_b_decal', -39, 0.05, -8, 6.4, 0.04, 6.4);

  // --- AIRTIGHT PERIMETER (Zero escape routes) ---
  b.addAirtightPerimeter('concrete', 'steel_dark', 'concrete_dark', 11.0);
  // Background skyline industrial chimneys (purely decorative outside walls)
  b.cyl('concrete_dark', -74, 18, -72, 2.2, 3.0, 36, 2);
  b.cyl('metal_red',     -74, 32, -72, 2.4, 2.5, 3.5, 2);
  b.cyl('concrete_dark',  74, 20, -76, 2.4, 3.2, 40, 2);
  b.cyl('metal_red',      74, 35, -76, 2.6, 2.7, 3.5, 2);
  b.cyl('steel_blue',    -76,  8,  24, 7.5, 7.5, 16, 2);
  b.cyl('metal_rust',     76,  8,  28, 7.0, 7.0, 16, 2);

  // --- SPAWN SHIELD WALLS (3 clean tactical exits from both CT and T spawns) ---
  // CT Spawn (North, Z = -46) shield at Z = -34
  b.box('red_brick', 0, 2.4, -34, 16.0, 4.8, 1.4, 17);
  b.box('steel_dark', 0, 4.95, -34, 16.6, 0.35, 1.7, 25);
  b.box('concrete', -22, 2.2, -39, 1.4, 4.4, 12.0, 17);
  b.box('concrete',  22, 2.2, -39, 1.4, 4.4, 12.0, 17);

  // T Spawn (South, Z = +47) shield at Z = +35
  b.box('red_brick', 0, 2.4, 35, 16.0, 4.8, 1.4, 17);
  b.box('steel_dark', 0, 4.95, 35, 16.6, 0.35, 1.7, 25);
  b.box('concrete', -22, 2.2, 40, 1.4, 4.4, 12.0, 17);
  b.box('concrete',  22, 2.2, 40, 1.4, 4.4, 12.0, 17);

  // --- CENTER MID: BOILER HOUSE (4-way CQB cross-hub + staggered cover walls) ---
  // Outer walls of central boiler house (X: -8..+8, Z: -9..+9) with wide 4.4m doorways on all 4 sides
  b.wallWithDoorX('red_brick', 'steel_dark', 0, -9, 16, 4.8, 1.1, 4.8, 3.3);
  b.wallWithDoorX('red_brick', 'steel_dark', 0,  9, 16, 4.8, 1.1, 4.8, 3.3);
  b.wallWithDoorZ('red_brick', 'steel_dark', -8, 0, 18, 4.8, 1.1, 4.8, 3.3);
  b.wallWithDoorZ('red_brick', 'steel_dark',  8, 0, 18, 4.8, 1.1, 4.8, 3.3);
  // Central interior pillar (breaks direct north-south/east-west sightlines inside Mid!)
  b.box('concrete_dark', 0, 2.4, 0, 3.2, 4.8, 3.2, 17);
  // Staggered Mid-North and Mid-South flank baffles
  b.box('concrete', -13, 1.8, -21, 7.5, 3.6, 1.2, 17);
  b.box('concrete',  13, 1.8,  21, 7.5, 3.6, 1.2, 17);
  b.box('corrugated_iron',  13, 1.6, -21, 1.2, 3.2, 7.0, 17);
  b.box('corrugated_iron', -13, 1.6,  21, 1.2, 3.2, 7.0, 17);

  // --- WEST LANE: SITE B — TANK FARM & FOUNDRY (X: -56..-22) ---
  // Dividing wall between Mid and Site B with 3 wide tactical connectors
  b.box('concrete', -22, 2.4, -22, 1.3, 4.8, 10.0, 17);
  b.box('concrete', -22, 2.4,  -1, 1.3, 4.8, 12.0, 17);
  b.box('concrete', -22, 2.4,  20, 1.3, 4.8, 10.0, 17);
  // Site B interior L-walls & sightline breakers
  b.box('red_brick', -38, 2.2, -24, 14.0, 4.4, 1.2, 17);
  b.box('red_brick', -46, 2.2, -14, 1.2, 4.4, 12.0, 17);
  b.box('concrete_dark', -34, 1.5, 6, 10.0, 3.0, 1.2, 17);
  b.box('steel_blue', -48, 2.2, 14, 10.0, 4.4, 1.2, 17);
  // Industrial storage silo pair in NW corner (grounded, solid cover)
  b.cyl('steel_blue', -50, 3.2, -44, 3.2, 3.2, 6.4, 17);
  b.cyl('metal_rust', -42, 2.8, -48, 2.6, 2.6, 5.6, 17);

  // --- EAST LANE: SITE A — WAREHOUSE & LOADING DOCK (X: +22..+56) ---
  // Dividing wall between Mid and Site A with 3 wide tactical connectors
  b.box('concrete', 22, 2.4, -22, 1.3, 4.8, 10.0, 17);
  b.box('concrete', 22, 2.4,  -1, 1.3, 4.8, 12.0, 17);
  b.box('concrete', 22, 2.4,  20, 1.3, 4.8, 10.0, 17);
  // Raised concrete loading dock on East edge (walkable elevation + ramp!)
  b.box('concrete_dark', 50, 0.65, -8, 11.0, 1.3, 18.0, 21);
  b.ramp('concrete', 50, 0.65, 4.5, 5.5, 1.3, 7.0, 0);
  b.ramp('concrete', 50, 0.65, -20.5, 5.5, 1.3, 7.0, Math.PI);
  // Waist-high parapet on loading dock edge
  b.box('steel_dark', 44.8, 1.75, -12.5, 0.5, 0.9, 6.0, 17);
  b.box('steel_dark', 44.8, 1.75,  -3.5, 0.5, 0.9, 6.0, 17);
  // Site A warehouse partitions
  b.box('corrugated_iron', 35, 2.2, -26, 12.0, 4.4, 1.2, 17);
  b.box('corrugated_iron', 34, 2.2,  14, 12.0, 4.4, 1.2, 17);
  b.box('concrete', 36, 1.4, -8, 1.2, 2.8, 7.0, 17);
  // Site A & B signs
  b.box('sign_a', 21.2, 2.6, -1, 0.2, 1.8, 1.8, 0);
  b.box('sign_b', -21.2, 2.6, -1, 0.2, 1.8, 1.8, 0);

  // --- NAV GRAPH (Verified unobstructed 3-lane + connectors) ---
  const navDefs = [
    [0, -46, 'CT', 'ct_center'],         // 0
    [-14, -46, 'CT', 'ct_west'],         // 1
    [14, -46, 'CT', 'ct_east'],          // 2
    [0, 47, 'T', 't_center'],            // 3
    [-14, 47, 'T', 't_west'],            // 4
    [14, 47, 'T', 't_east'],             // 5
    [-15, -34, 'MID', 'mid_nw'],         // 6
    [15, -34, 'MID', 'mid_ne'],          // 7
    [0, -24, 'MID', 'mid_n'],            // 8
    [0, -13, 'MID', 'boiler_n'],         // 9
    [-14, -10, 'MID', 'mid_w_n'],        // 10
    [14, -10, 'MID', 'mid_e_n'],         // 11
    [-14, 10, 'MID', 'mid_w_s'],         // 12
    [14, 10, 'MID', 'mid_e_s'],          // 13
    [0, 13, 'MID', 'boiler_s'],          // 14
    [0, 24, 'MID', 'mid_s'],             // 15
    [-15, 35, 'MID', 'mid_sw'],          // 16
    [15, 35, 'MID', 'mid_se'],           // 17
    [-32, -34, 'B', 'b_north'],          // 18
    [-32, -13, 'B', 'b_site_n'],         // 19
    [-39, -6, 'B', 'b_site_c'],          // 20
    [-28, 10, 'B', 'b_south_conn'],      // 21
    [-36, 26, 'B', 'b_south'],           // 22
    [32, -34, 'A', 'a_north'],           // 23
    [29, -13, 'A', 'a_site_n'],          // 24
    [40, -8, 'A', 'a_site_c'],           // 25
    [29, 10, 'A', 'a_south_conn'],       // 26
    [36, 28, 'A', 'a_south']             // 27
  ];
  const navEdges = [
    [0,1],[0,2],[1,6],[2,7],[6,8],[7,8],[8,9],[9,10],[9,11],
    [10,12],[11,13],[12,14],[13,14],[14,15],[15,16],[15,17],[16,4],[17,5],[3,4],[3,5],
    [1,18],[6,18],[18,19],[10,19],[19,20],[20,21],[12,21],[21,22],[22,16],[22,4],
    [2,23],[7,23],[23,24],[11,24],[24,25],[25,26],[13,26],[26,27],[27,17],[27,5]
  ];

  return {
    id: 'de_fabrica',
    title: 'Refinería',
    shortLabel: 'Refinería',
    subtitle: 'Complejo Industrial Diurno v7.5',
    theme: 'dusk',
    bounds: 58.2,
    minX: -58.2,
    maxX: 58.2,
    minZ: -58.2,
    maxZ: 58.2,
    mats,
    callouts: [
      ['BASE NORTE CT', 0, -46],
      ['BASE SUR T', 0, 47],
      ['CALDERA CENTRAL', 0, 0],
      ['SITE A - MUELLE DE CARGA', 40, -8],
      ['SITE B - TANQUES Y FUNDICIÓN', -39, -8]
    ],
    radarMarkers: { A: [40, -8], B: [-39, -8], T: [0, 47], CT: [0, -46] },
    allySpawns: [
      [-4.5, -45, Math.PI], [-2.0, -47, Math.PI], [0.0, -45, Math.PI],
      [2.5, -47, Math.PI], [5.0, -45, Math.PI]
    ],
    enemySpawns: [
      [-5.0, 46, 0], [-2.5, 48, 0], [0.0, 46, 0],
      [2.5, 48, 0], [5.0, 46, 0]
    ],
    ffaSafeSpawns: [
      [-4.5, -45, Math.PI], [5.0, -45, Math.PI], [-5.0, 46, 0], [5.0, 46, 0],
      [-32, -34, 0], [32, -34, 0], [-36, 26, Math.PI], [36, 28, Math.PI]
    ],
    playerStartSpawn: [0, 42, 0],
    pickups: [
      ['medkit', -12, -44], ['ammo', 12, -44],
      ['medkit', 12, 44],   ['ammo', -12, 44],
      ['medkit', -39, -12], ['ammo', 41, -12],
      ['medkit', 0, -24],   ['ammo', 0, 24]
    ],
    navDefs,
    navEdges,
    prims: b.prims
  };
}

// ============================================================================
// 2. PUERTO (de_puerto) — Daylight Tactical Container Port & Dry-Dock
// ============================================================================
function buildPuerto() {
  const mats = [
    'concrete', 'concrete_dark', 'asphalt', 'water_turquoise', 'hazard_stripe',
    'wood_plank', 'steel_dark', 'steel_blue', 'red_brick', 'corrugated_iron',
    'container_red', 'container_blue', 'container_green', 'container_orange',
    'container_yellow', 'metal_yellow', 'site_a_decal', 'site_b_decal'
  ];
  const b = createMapBuilder(mats);

  // --- FLOOR ZONES (Two quays + central canal with 4 wide tactical bridges) ---
  b.floor('concrete', -34, -0.5, 0, 52, 1.0, 120);
  b.floor('concrete',  34, -0.5, 0, 52, 1.0, 120);
  // Central recessed water canal (players cannot fall in — fenced between bridges!)
  b.groundDecor('water_turquoise', 0, -1.1, 0, 18, 1.0, 120);
  // Asphalt truck lanes along outer flanks
  b.floor('asphalt', -46, 0.02, 0, 14, 0.04, 112);
  b.floor('asphalt',  46, 0.02, 0, 14, 0.04, 112);
  // Concrete customs floor on West Site B
  b.floor('concrete_dark', -34, 0.02, -14, 22, 0.04, 28);
  // Hazard stripes along quay edges
  b.groundDecor('hazard_stripe', -8.4, 0.04, 0, 0.8, 0.06, 116);
  b.groundDecor('hazard_stripe',  8.4, 0.04, 0, 0.8, 0.06, 116);
  // Site decals
  b.groundDecor('site_a_decal',  33, 0.05, -10, 6.2, 0.04, 6.2);
  b.groundDecor('site_b_decal', -33, 0.05, -14, 6.2, 0.04, 6.2);

  // --- 4 WIDE FORTIFIED BRIDGES ACROSS CANAL (Z = -34, -10, +12, +36) ---
  for (const bz of [-34, -10, 12, 36]) {
    b.box('wood_plank', 0, 0.12, bz, 18.4, 0.24, 7.6, 21);
    b.box('steel_dark', 0, 0.72, bz - 3.7, 17.8, 0.95, 0.28, 17);
    b.box('steel_dark', 0, 0.72, bz + 3.7, 17.8, 0.95, 0.28, 17);
  }

  // --- SOLID CANAL SAFETY BARRIERS BETWEEN BRIDGES (Prevents falling into water!) ---
  const canalSegments = [
    [-58, -37.8], [-30.2, -13.8], [-6.2, 8.2], [15.8, 32.2], [39.8, 58]
  ];
  for (const [z0, z1] of canalSegments) {
    const cz = (z0 + z1) * 0.5;
    const len = z1 - z0;
    b.box('concrete_dark', -8.8, 0.75, cz, 0.65, 1.5, len, 17);
    b.box('concrete_dark',  8.8, 0.75, cz, 0.65, 1.5, len, 17);
    b.box('metal_yellow',  -8.8, 1.55, cz, 0.72, 0.18, len, 16);
    b.box('metal_yellow',   8.8, 1.55, cz, 0.72, 0.18, len, 16);
  }

  // --- AIRTIGHT PERIMETER ---
  b.addAirtightPerimeter('concrete', 'steel_blue', 'concrete_dark', 11.0);

  // --- HELPER: Shipping Container (7.2 x 2.7 x 2.6m) ---
  function container(mat, x, y, z, rotY = 0) {
    b.box(mat, x, y + 1.35, z, 7.2, 2.7, 2.6, 17, rotY);
    b.box('steel_dark', x, y + 2.74, z, 7.3, 0.14, 2.7, 25, rotY);
  }

  // --- SPAWN FORTIFICATIONS ---
  // CT Spawn (East North: 22, -38) — cover screen at Z = -28 & X = 34
  b.box('concrete', 22, 2.0, -28, 11.0, 4.0, 1.2, 17);
  b.box('steel_blue', 22, 2.2, -50, 12.0, 4.4, 5.5, 17);
  // T Spawn (West South: -22, +38) — cover screen at Z = +28 & brick depot behind
  b.box('concrete', -22, 2.0, 28, 11.0, 4.0, 1.2, 17);
  b.box('red_brick', -22, 2.2, 50, 12.0, 4.4, 5.5, 17);

  // --- EAST QUAY: SITE A — SHIPPING CONTAINER MAZE (Tactical CQB alleys!) ---
  // Row 1 (North-East): creates tight flanking lanes around Site A
  container('container_red',    22, 0, -18, 0);
  container('container_blue',   22, 2.8, -18, 0); // 2-tier stack blocks long cross-map sniping
  container('container_orange', 40, 0, -22, Math.PI * 0.5);
  container('container_green',  40, 0,  -4, Math.PI * 0.5);
  container('container_yellow', 24, 0,   2, 0);
  container('container_blue',   36, 0,  16, 0);
  container('container_red',    36, 2.8, 16, 0);
  container('container_orange', 20, 0,  26, Math.PI * 0.5);
  container('container_green',  44, 0,  32, 0);
  container('container_yellow', 48, 0, -38, Math.PI * 0.5);

  // --- WEST QUAY: SITE B — CUSTOMS WAREHOUSE & CARGO YARD ---
  // Customs Warehouse around (-34, -14) with 4 open doorways for flanking
  b.wallWithDoorX('red_brick', 'steel_dark', -34, -26, 20, 4.6, 1.1, 5.2, 3.3);
  b.wallWithDoorX('red_brick', 'steel_dark', -34,  -2, 20, 4.6, 1.1, 5.2, 3.3);
  b.wallWithDoorZ('red_brick', 'steel_dark', -24, -14, 24, 4.6, 1.1, 5.2, 3.3);
  b.wallWithDoorZ('red_brick', 'steel_dark', -44, -14, 24, 4.6, 1.1, 5.2, 3.3);
  // Central warehouse pillar so inside Site B has tense corner fights
  b.box('concrete_dark', -34, 2.3, -14, 2.8, 4.6, 2.8, 17);

  // West Cargo Yard containers (North & South of warehouse)
  container('container_blue',   -22, 0, -38, 0);
  container('container_orange', -42, 0, -40, Math.PI * 0.5);
  container('container_green',  -18, 0,  10, Math.PI * 0.5);
  container('container_red',    -36, 0,  12, 0);
  container('container_yellow', -36, 2.8, 12, 0);
  container('container_blue',   -46, 0,  28, Math.PI * 0.5);

  // --- NAV GRAPH (4 bridges + East/West container alleys) ---
  const navDefs = [
    [22, -38, 'CT', 'ct_center'],       // 0
    [13, -34, 'CT', 'ct_bridge_n'],     // 1
    [34, -34, 'A', 'a_ne'],             // 2
    [-22, 38, 'T', 't_center'],         // 3
    [-13, 36, 'T', 't_bridge_s'],       // 4
    [-36, 36, 'B', 'b_sw'],             // 5
    [0, -34, 'MID', 'bridge_n'],        // 6
    [-13, -34, 'B', 'b_bridge_n'],      // 7
    [-32, -34, 'B', 'b_nw'],            // 8
    [0, -10, 'MID', 'bridge_m1'],       // 9
    [14, -10, 'A', 'a_bridge_m1'],      // 10
    [-14, -10, 'B', 'b_bridge_m1'],     // 11
    [31, -10, 'A', 'a_site'],           // 12
    [48, -12, 'A', 'a_east_flank'],     // 13
    [-30, -18, 'B', 'b_site_n'],        // 14
    [-38, -10, 'B', 'b_site_s'],        // 15
    [-50, -14, 'B', 'b_west_flank'],    // 16
    [0, 12, 'MID', 'bridge_m2'],        // 17
    [14, 12, 'A', 'a_bridge_m2'],       // 18
    [-13, 12, 'B', 'b_bridge_m2'],      // 19
    [28, 26, 'A', 'a_south'],           // 20
    [48, 16, 'A', 'a_se_flank'],        // 21
    [-28, 20, 'B', 'b_south_mid'],      // 22
    [0, 36, 'MID', 'bridge_s'],         // 23
    [14, 36, 'A', 'a_bridge_s'],        // 24
    [34, 44, 'A', 'a_se']               // 25
  ];
  const navEdges = [
    [0,1],[0,2],[1,6],[6,7],[7,8],[8,14],[8,16],
    [2,12],[2,13],[10,9],[9,11],[10,12],[12,13],[13,21],
    [11,14],[11,15],[14,15],[15,16],[16,5],
    [10,18],[18,17],[17,19],[19,11],[19,22],[22,5],[22,3],[22,4],
    [18,20],[20,21],[20,24],[24,23],[23,4],[4,3],[3,5],[20,25],[24,25],[21,25],[1,10]
  ];

  return {
    id: 'de_puerto',
    title: 'Puerto',
    shortLabel: 'Puerto',
    subtitle: 'Terminal de Contenedores Diurna v7.5',
    theme: 'noon',
    bounds: 58.2,
    minX: -58.2,
    maxX: 58.2,
    minZ: -58.2,
    maxZ: 58.2,
    mats,
    callouts: [
      ['MUELLE CT', 22, -38],
      ['MUELLE T', -22, 38],
      ['SITE A - LABERINTO CONTENEDORES', 33, -10],
      ['SITE B - ADUANA PORTUARIA', -34, -14],
      ['PUENTES DEL CANAL', 0, 1]
    ],
    radarMarkers: { A: [33, -10], B: [-34, -14], T: [-22, 38], CT: [22, -38] },
    allySpawns: [
      [22, -38, Math.PI], [19, -39.5, Math.PI], [25, -39.5, Math.PI],
      [19, -36, Math.PI], [25, -36, Math.PI], [22, -41.2, Math.PI]
    ],
    enemySpawns: [
      [-22, 38, 0], [-25, 39.5, 0], [-19, 39.5, 0],
      [-25, 36, 0], [-19, 36, 0], [-22, 41.2, 0]
    ],
    ffaSafeSpawns: [
      [22, -38, Math.PI], [-22, 38, 0], [34, -34, Math.PI], [-32, -34, 0],
      [48, -12, -1.57], [-50, -14, 1.57], [34, 44, Math.PI], [-36, 36, 0]
    ],
    playerStartSpawn: [-22, 34, 0],
    pickups: [
      ['medkit', 14, -36], ['ammo', 30, -36],
      ['medkit', -14, 36], ['ammo', -30, 36],
      ['medkit', -32, -18], ['ammo', 32, -10],
      ['medkit', 0, -10],   ['ammo', 0, 12]
    ],
    navDefs,
    navEdges,
    prims: b.prims
  };
}

// ============================================================================
// 3. METRO (de_neblina) — Daylight Open-Air Transit Hub & Train Yard
// ============================================================================
function buildMetro() {
  const mats = [
    'metro_tile', 'concrete_metro', 'concrete', 'concrete_dark', 'asphalt_dark',
    'metal_yellow', 'steel_bright', 'steel_dark', 'steel_blue', 'glass_tint',
    'container_blue', 'container_orange', 'red_brick', 'hazard_stripe',
    'site_a_decal', 'site_b_decal', 'sign_a', 'sign_b'
  ];
  const b = createMapBuilder(mats);

  // --- FLOOR ZONES (Clean sunlit station tiles + central rail corridor) ---
  b.floor('metro_tile', 0, -0.5, 0, 120, 1.0, 120);
  // Central recessed trackbed (flat walkable asphalt with steel rails)
  b.floor('asphalt_dark', 0, 0.02, 0, 14, 0.04, 114);
  // Yellow tactile platform edges
  b.groundDecor('metal_yellow', -7.4, 0.05, 0, 0.8, 0.06, 114);
  b.groundDecor('metal_yellow',  7.4, 0.05, 0, 0.8, 0.06, 114);
  // 4 steel rail lines
  for (const rx of [-4.4, -2.0, 2.0, 4.4]) {
    b.groundDecor('steel_bright', rx, 0.06, 0, 0.16, 0.08, 112);
  }
  // North & South concrete plazas
  b.floor('concrete', 0, 0.03, -49, 44, 0.05, 16);
  b.floor('concrete', 0, 0.03,  49, 44, 0.05, 16);
  // Site A (East Platform) & Site B (West Ticket Hall) floor pads
  b.floor('concrete_metro',  35, 0.03, -10, 24, 0.05, 32);
  b.floor('concrete_dark',  -35, 0.03, -10, 24, 0.05, 32);
  b.groundDecor('site_a_decal',  35, 0.07, -10, 6.2, 0.04, 6.2);
  b.groundDecor('site_b_decal', -35, 0.07, -10, 6.2, 0.04, 6.2);

  // --- AIRTIGHT PERIMETER ---
  b.addAirtightPerimeter('concrete_metro', 'steel_blue', 'concrete_dark', 11.0);

  // --- HELPER: Parked Metro Train Car (3.1m wide, 3.2m tall, 14m long) ---
  function trainCar(cx, cz, stripeMat) {
    b.box('steel_dark', cx, 0.35, cz, 2.8, 0.7, 13.8, 17);
    b.box('concrete_metro', cx, 1.85, cz, 3.1, 2.3, 14.0, 17);
    b.box(stripeMat, cx, 1.45, cz, 3.18, 0.38, 14.04, 16);
    b.box('glass_tint', cx, 2.35, cz, 3.14, 0.75, 11.6, 17);
    b.box('steel_dark', cx, 3.12, cz, 2.85, 0.28, 13.6, 25);
  }

  // Two staggered metro cars on opposite tracks — creates tense cross-track flanks!
  trainCar(-3.2, -16, 'steel_blue');
  trainCar( 3.2,  16, 'container_orange');
  // Central concrete cross-track median cover at Z = 0
  b.box('concrete', 0, 1.15, 0, 2.4, 2.3, 4.6, 17);

  // --- NORTH & SOUTH TICKET CONCOURSE BAFFLES (Spawn safety + 3 exits) ---
  b.box('concrete_metro', 0, 2.3, -38, 15.0, 4.6, 1.3, 17);
  b.box('steel_blue',     0, 4.75, -38, 15.6, 0.35, 1.6, 25);
  b.box('concrete_metro', 0, 2.3,  38, 15.0, 4.6, 1.3, 17);
  b.box('steel_blue',     0, 4.75,  38, 15.6, 0.35, 1.6, 25);

  // --- PLATFORM COLONNADES & DIVIDING WALLS (Break sightlines, create peek angles) ---
  // West Platform Arcade Divider (X = -17) with 3 wide openings
  b.box('concrete_metro', -17, 2.3, -26, 1.2, 4.6, 11.0, 17);
  b.box('concrete_metro', -17, 2.3,  -2, 1.2, 4.6, 11.0, 17);
  b.box('concrete_metro', -17, 2.3,  22, 1.2, 4.6, 11.0, 17);
  // East Platform Arcade Divider (X = +17) with 3 wide openings
  b.box('concrete_metro',  17, 2.3, -26, 1.2, 4.6, 11.0, 17);
  b.box('concrete_metro',  17, 2.3,  -2, 1.2, 4.6, 11.0, 17);
  b.box('concrete_metro',  17, 2.3,  22, 1.2, 4.6, 11.0, 17);

  // West Wing — Site B (Maintenance & Ticket Hall)
  b.box('red_brick', -35, 2.2, -28, 16.0, 4.4, 1.2, 17);
  b.box('concrete',  -35, 2.2,   8, 16.0, 4.4, 1.2, 17);
  b.box('concrete_dark', -47, 2.2, -10, 1.2, 4.4, 14.0, 17);
  // Station support pillars in Site B
  b.box('steel_blue', -30, 2.3, -10, 1.8, 4.6, 1.8, 17);
  b.box('steel_blue', -40, 2.3, -10, 1.8, 4.6, 1.8, 17);

  // East Wing — Site A (Commuter Plaza & Concourse)
  b.box('concrete',  35, 2.2, -28, 16.0, 4.4, 1.2, 17);
  b.box('concrete',  35, 2.2,   8, 16.0, 4.4, 1.2, 17);
  b.box('steel_blue', 47, 2.2, -10, 1.2, 4.4, 14.0, 17);
  // Central kiosk island in Site A (walkable around all 4 sides!)
  b.box('concrete_metro', 35, 1.6, -10, 4.8, 3.2, 4.8, 17);

  // Signs
  b.box('sign_a',  16.3, 2.6, -2, 0.2, 1.8, 1.8, 0);
  b.box('sign_b', -16.3, 2.6, -2, 0.2, 1.8, 1.8, 0);

  // --- NAV GRAPH ---
  const navDefs = [
    [0, -50, 'CT', 'ct_center'],       // 0
    [-14, -46, 'CT', 'ct_west'],       // 1
    [14, -46, 'CT', 'ct_east'],        // 2
    [0, 50, 'T', 't_center'],          // 3
    [-14, 46, 'T', 't_west'],          // 4
    [14, 46, 'T', 't_east'],           // 5
    [-11, -34, 'MID', 'plat_nw'],      // 6
    [11, -34, 'MID', 'plat_ne'],       // 7
    [4, -18, 'MID', 'track_n'],        // 8
    [-11, -13, 'MID', 'plat_w_n'],     // 9
    [11, -13, 'MID', 'plat_e_n'],      // 10
    [-4, 0, 'MID', 'cross_w'],         // 11
    [4, 0, 'MID', 'cross_e'],          // 12
    [-11, 10, 'MID', 'plat_w_s'],      // 13
    [11, 10, 'MID', 'plat_e_s'],       // 14
    [-4, 18, 'MID', 'track_s'],        // 15
    [-11, 34, 'MID', 'plat_sw'],       // 16
    [11, 34, 'MID', 'plat_se'],        // 17
    [-34, -38, 'B', 'b_north'],        // 18
    [-25, -14, 'B', 'b_site_e'],       // 19
    [-35, -18, 'B', 'b_site_n'],       // 20
    [-35, -2, 'B', 'b_site_s'],        // 21
    [-28, 22, 'B', 'b_south'],         // 22
    [34, -38, 'A', 'a_north'],         // 23
    [25, -14, 'A', 'a_site_w'],        // 24
    [35, -18, 'A', 'a_site_n'],        // 25
    [35, -2, 'A', 'a_site_s'],         // 26
    [28, 22, 'A', 'a_south']           // 27
  ];
  const navEdges = [
    [0,1],[0,2],[1,6],[2,7],[6,9],[7,10],[7,8],[8,10],[8,12],[9,11],[10,12],
    [11,13],[12,14],[11,15],[15,13],[13,16],[14,17],[16,4],[17,5],[3,4],[3,5],
    [1,18],[18,20],[9,19],[19,20],[19,21],[20,21],[13,22],[21,22],[22,16],[22,4],
    [2,23],[23,25],[10,24],[24,25],[24,26],[25,26],[14,27],[26,27],[27,17],[27,5]
  ];

  return {
    id: 'de_neblina',
    title: 'Metro',
    shortLabel: 'Metro',
    subtitle: 'Estación de Metro Diurna v7.5',
    theme: 'metro',
    bounds: 58.2,
    minX: -58.2,
    maxX: 58.2,
    minZ: -58.2,
    maxZ: 58.2,
    mats,
    callouts: [
      ['ACCESO NORTE CT', 0, -50],
      ['ACCESO SUR T', 0, 50],
      ['VÍAS CENTRALES', 0, 0],
      ['SITE A - ANDÉN ESTE', 35, -10],
      ['SITE B - BOLETERÍA OESTE', -35, -10]
    ],
    radarMarkers: { A: [35, -10], B: [-35, -10], T: [0, 50], CT: [0, -50] },
    allySpawns: [
      [0, -50, Math.PI], [-3, -51.5, Math.PI], [3, -51.5, Math.PI],
      [-3, -48, Math.PI], [3, -48, Math.PI], [0, -53.2, Math.PI]
    ],
    enemySpawns: [
      [0, 50, 0], [-3, 51.5, 0], [3, 51.5, 0],
      [-3, 48, 0], [3, 48, 0], [0, 53.2, 0]
    ],
    ffaSafeSpawns: [
      [0, -50, Math.PI], [0, 50, 0], [-34, -38, 0], [34, -38, 0],
      [-28, 22, Math.PI], [28, 22, Math.PI], [-11, -13, 1.57], [11, 10, -1.57]
    ],
    playerStartSpawn: [0, 46, 0],
    pickups: [
      ['medkit', -10, -47], ['ammo', 10, -47],
      ['medkit', 10, 47],   ['ammo', -10, 47],
      ['medkit', -35, -18], ['ammo', 35, -18],
      ['medkit', -11, 0],   ['ammo', 11, 0]
    ],
    navDefs,
    navEdges,
    prims: b.prims
  };
}

// ============================================================================
// 4. BÚNKER (de_bunker) — Daylight Fortified Military Command & Silo Compound
// ============================================================================
function buildBunker() {
  const mats = [
    'concrete', 'concrete_metro', 'concrete_dark', 'asphalt', 'steel_dark',
    'steel_blue', 'steel_bright', 'hazard_stripe', 'metal_olive', 'metal_yellow',
    'metal_red', 'wood_crate', 'site_a_decal', 'site_b_decal', 'sign_a', 'sign_b'
  ];
  const b = createMapBuilder(mats);

  // --- FLOOR ZONES (Clean sunlit military concrete courtyard + tactical lanes) ---
  b.floor('concrete', 0, -0.5, 0, 120, 1.0, 120);
  // Dark armored convoy lanes forming a tactical cross
  b.floor('asphalt', 0, 0.02, 0, 11, 0.04, 112);
  b.floor('asphalt', 0, 0.02, -10, 106, 0.04, 10);
  // Server Wing floor (West Site B)
  b.floor('concrete_dark', -37, 0.03, -10, 26, 0.05, 32);
  // Missile Silo Deck (East Site A) with recessed circular hazard hatch
  b.floor('concrete_metro', 37, 0.03, -10, 26, 0.05, 32);
  b.cyl('hazard_stripe', 37, 0.06, -10, 6.2, 6.2, 0.08, 32);
  b.cyl('steel_dark',    37, 0.09, -10, 5.2, 5.2, 0.08, 32);
  // Site decals
  b.groundDecor('site_a_decal',  37, 0.14, -10, 5.8, 0.04, 5.8);
  b.groundDecor('site_b_decal', -37, 0.07, -10, 5.8, 0.04, 5.8);

  // --- AIRTIGHT PERIMETER (Fortified blast wall compound) ---
  b.addAirtightPerimeter('concrete_metro', 'steel_dark', 'concrete_dark', 11.5);

  // --- NORTH & SOUTH ARMORED CHECKPOINTS (Spawn protection + 3 exits) ---
  b.box('concrete_dark', 0, 2.4, -39, 16.0, 4.8, 1.5, 17);
  b.box('hazard_stripe', 0, 0.45, -38.15, 16.0, 0.9, 0.25, 16);
  b.box('concrete_dark', 0, 2.4,  39, 16.0, 4.8, 1.5, 17);
  b.box('hazard_stripe', 0, 0.45,  38.15, 16.0, 0.9, 0.25, 16);

  // --- CENTER COMMAND CORE (4-way reinforced bunker with diagonal cover & flanking doors) ---
  b.wallWithDoorX('concrete_metro', 'steel_dark', 0, -10, 18, 4.6, 1.2, 5.0, 3.3);
  b.wallWithDoorX('concrete_metro', 'steel_dark', 0,  10, 18, 4.6, 1.2, 5.0, 3.3);
  b.wallWithDoorZ('concrete_metro', 'steel_dark', -9, 0, 20, 4.6, 1.2, 5.0, 3.3);
  b.wallWithDoorZ('concrete_metro', 'steel_dark',  9, 0, 20, 4.6, 1.2, 5.0, 3.3);
  // Central armored reactor/command column (breaks direct sightline through center)
  b.cyl('steel_blue',    0, 2.4, 0, 2.2, 2.4, 4.8, 17);
  b.cyl('hazard_stripe', 0, 0.6, 0, 2.5, 2.5, 0.5, 16);

  // Mid flank blast shields (create tense peek angles north & south of core)
  b.box('concrete_dark', -15, 1.9, -23, 8.5, 3.8, 1.3, 17);
  b.box('concrete_dark',  15, 1.9,  23, 8.5, 3.8, 1.3, 17);
  b.box('metal_olive',    15, 1.8, -23, 1.3, 3.6, 8.0, 17);
  b.box('metal_olive',   -15, 1.8,  23, 1.3, 3.6, 8.0, 17);

  // --- WEST WING: SITE B — SERVER & COMMS BUNKER ---
  b.box('concrete_metro', -22, 2.4, -24, 1.3, 4.8, 10.0, 17);
  b.box('concrete_metro', -22, 2.4,  -1, 1.3, 4.8, 11.0, 17);
  b.box('concrete_metro', -22, 2.4,  21, 1.3, 4.8, 10.0, 17);
  b.box('concrete_dark',  -37, 2.3, -27, 18.0, 4.6, 1.2, 17);
  b.box('concrete_dark',  -37, 2.3,   8, 18.0, 4.6, 1.2, 17);
  b.box('steel_dark',     -49, 2.3, -10, 1.2, 4.6, 14.0, 17);
  // Waist-high tactical desk/divider inside server room
  b.box('steel_blue', -37, 0.75, -10, 7.0, 1.5, 1.2, 17);

  // --- EAST WING: SITE A — MISSILE SILO DECK ---
  b.box('concrete_metro', 22, 2.4, -24, 1.3, 4.8, 10.0, 17);
  b.box('concrete_metro', 22, 2.4,  -1, 1.3, 4.8, 11.0, 17);
  b.box('concrete_metro', 22, 2.4,  21, 1.3, 4.8, 10.0, 17);
  // Raised bunker overlook on East edge with dual ramps
  b.box('concrete_dark', 50, 0.75, -10, 10.0, 1.5, 18.0, 21);
  b.ramp('concrete', 50, 0.75,  2.5, 5.2, 1.5, 7.0, 0);
  b.ramp('concrete', 50, 0.75, -22.5, 5.2, 1.5, 7.0, Math.PI);
  b.box('metal_olive', 45.3, 1.9, -14.5, 0.5, 0.9, 5.5, 17);
  b.box('metal_olive', 45.3, 1.9,  -5.5, 0.5, 0.9, 5.5, 17);
  // Silo perimeter blast walls
  b.box('concrete_dark', 35, 2.2, -28, 14.0, 4.4, 1.2, 17);
  b.box('concrete_dark', 35, 2.2,  11, 14.0, 4.4, 1.2, 17);

  // Signs
  b.box('sign_a',  21.2, 2.6, -1, 0.2, 1.8, 1.8, 0);
  b.box('sign_b', -21.2, 2.6, -1, 0.2, 1.8, 1.8, 0);

  // --- NAV GRAPH ---
  const navDefs = [
    [0, -50, 'CT', 'ct_center'],       // 0
    [-14, -46, 'CT', 'ct_west'],       // 1
    [14, -46, 'CT', 'ct_east'],        // 2
    [0, 50, 'T', 't_center'],          // 3
    [-14, 46, 'T', 't_west'],          // 4
    [14, 46, 'T', 't_east'],           // 5
    [-14, -34, 'MID', 'mid_nw'],       // 6
    [14, -34, 'MID', 'mid_ne'],        // 7
    [0, -24, 'MID', 'mid_n'],          // 8
    [0, -14, 'MID', 'core_n'],         // 9
    [-14, -10, 'MID', 'mid_w_n'],      // 10
    [14, -10, 'MID', 'mid_e_n'],       // 11
    [-14, 10, 'MID', 'mid_w_s'],       // 12
    [14, 10, 'MID', 'mid_e_s'],        // 13
    [0, 14, 'MID', 'core_s'],          // 14
    [0, 24, 'MID', 'mid_s'],           // 15
    [-14, 34, 'MID', 'mid_sw'],        // 16
    [14, 34, 'MID', 'mid_se'],         // 17
    [-34, -38, 'B', 'b_north'],        // 18
    [-30, -14, 'B', 'b_site_n'],       // 19
    [-37, -3, 'B', 'b_site_s'],        // 20
    [-32, 24, 'B', 'b_south'],         // 21
    [34, -38, 'A', 'a_north'],         // 22
    [30, -14, 'A', 'a_site_n'],        // 23
    [37, 0, 'A', 'a_site_s'],          // 24
    [32, 26, 'A', 'a_south']           // 25
  ];
  const navEdges = [
    [0,1],[0,2],[1,6],[2,7],[6,8],[7,8],[8,9],[9,10],[9,11],
    [10,12],[11,13],[12,14],[13,14],[14,15],[15,16],[15,17],[16,4],[17,5],[3,4],[3,5],
    [1,18],[6,18],[18,19],[10,19],[19,20],[12,20],[20,21],[21,16],[21,4],
    [2,22],[7,22],[22,23],[11,23],[23,24],[13,24],[24,25],[25,17],[25,5]
  ];

  return {
    id: 'de_bunker',
    title: 'Búnker',
    shortLabel: 'Búnker',
    subtitle: 'Complejo Blindado Diurno v7.5',
    theme: 'bunker',
    bounds: 58.2,
    minX: -58.2,
    maxX: 58.2,
    minZ: -58.2,
    maxZ: 58.2,
    mats,
    callouts: [
      ['CONTROL NORTE CT', 0, -50],
      ['CONTROL SUR T', 0, 50],
      ['NÚCLEO DE COMANDO', 0, 0],
      ['SITE A - SILO DE MISIL', 37, -10],
      ['SITE B - SALA DE SERVIDORES', -37, -10]
    ],
    radarMarkers: { A: [37, -10], B: [-37, -10], T: [0, 50], CT: [0, -50] },
    allySpawns: [
      [0, -50, Math.PI], [-3, -51.5, Math.PI], [3, -51.5, Math.PI],
      [-3, -48, Math.PI], [3, -48, Math.PI], [0, -53.2, Math.PI]
    ],
    enemySpawns: [
      [0, 50, 0], [-3, 51.5, 0], [3, 51.5, 0],
      [-3, 48, 0], [3, 48, 0], [0, 53.2, 0]
    ],
    ffaSafeSpawns: [
      [0, -50, Math.PI], [0, 50, 0], [-34, -38, 0], [34, -38, 0],
      [-32, 24, Math.PI], [32, 26, Math.PI], [-14, -10, 1.57], [14, 10, -1.57]
    ],
    playerStartSpawn: [0, 46, 0],
    pickups: [
      ['medkit', -10, -47], ['ammo', 10, -47],
      ['medkit', 10, 47],   ['ammo', -10, 47],
      ['medkit', -37, -18], ['ammo', 37, -18],
      ['medkit', 0, -24],   ['ammo', 0, 24]
    ],
    navDefs,
    navEdges,
    prims: b.prims
  };
}

export const MAPS_REDESIGN_V75 = {
  de_fabrica: buildRefineria(),
  de_puerto: buildPuerto(),
  de_neblina: buildMetro(),
  de_bunker: buildBunker()
};
