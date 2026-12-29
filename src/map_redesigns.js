import * as THREE from 'three';

/**
 * Vanguard Field v7.5 — Curated, Architecturally Grounded 3D Obstacle Layouts
 * Each entry: [moduleFile, x, z, rotY, scale, surfaceType]
 * Every coordinate is matched to the v7.5 architectural floorplan in maps_redesign_v75.js:
 * - Zero overlap with walls, doorways, spawns, or bot navigation lanes
 * - Logical thematic grouping (tank farm, customs dock, subway concourse, server room, silo deck)
 * - Creates tense multi-angle CQB peek lines and flanking cover
 */
export const REDESIGNED_MAP_IDS = ['de_fabrica', 'de_puerto', 'de_neblina', 'de_bunker'];

export const MAP_REDESIGN_LAYOUTS = {
  // 1. REFINERÍA (de_fabrica)
  de_fabrica: [
    // Mid Boiler Yard — tactical cover breaking long lanes around the central boiler house
    ['32_generator_mobile_unit.js',          -5.5, -24.5, Math.PI * 0.5, 1.0,  'metal'],
    ['33_electrical_transformer_box.js',      6.5,  24.5, Math.PI * 0.5, 1.0,  'metal'],
    ['45_tactical_vehicle_wreck_chassis.js',  0.0, -17.5, Math.PI * 0.5, 0.95, 'metal'],
    ['01_jersey_barrier.js',                 -9.5,  14.5, 0.35,          1.0,  'concrete'],
    ['02_jersey_barrier_damaged.js',          9.5, -14.5, -0.35,         1.0,  'concrete'],
    ['31_cable_spool_giant.js',              14.5,   2.0, 0.4,           1.0,  'wood'],
    ['23_barrel_cluster_pallet.js',         -14.5,  -2.0, 0.25,          1.0,  'metal'],

    // West Lane: Site B — Tank Farm & Foundry
    ['25_horizontal_fuel_tank.js',          -36.0, -17.5, 0.0,           1.0,  'metal'],
    ['24_propane_tank_cage.js',             -28.5,  -8.0, Math.PI * 0.5, 1.0,  'metal'],
    ['51_ibc_tank_1000l.js',                -44.0,   1.0, 0.0,           1.0,  'metal'],
    ['57_red_jerry_can_rack.js',            -28.0, -30.5, 0.0,           1.0,  'metal'],
    ['56_burn_barrel_stove.js',             -42.0,  22.0, 0.0,           1.0,  'metal'],
    ['22_explosive_red_barrel.js',          -31.0,  15.5, 0.0,           1.0,  'metal'],
    ['01_jersey_barrier.js',                -30.0,  31.0, 0.2,           1.0,  'concrete'],

    // East Lane: Site A — Warehouse & Loading Dock
    ['52_warehouse_pallet_rack.js',          30.5, -19.5, 0.0,           1.0,  'metal'],
    ['58_heavy_steel_workbench.js',          30.5,   4.5, Math.PI * 0.5, 1.0,  'metal'],
    ['30_scaffolding_cover_bay.js',          28.0, -32.0, 0.0,           1.0,  'metal'],
    ['59_air_compressor_wheeled.js',         42.0,  22.0, -0.4,          1.0,  'metal'],
    ['60_welding_cart_cylinders.js',         28.5,  24.0, 0.5,           1.0,  'metal'],
    ['19_shipping_pallet_cargo.js',          40.0, -34.0, 0.0,           1.0,  'wood'],
    ['17_wooden_crate_stack.js',             48.0,  34.0, 0.15,          1.0,  'wood'],
    ['21_steel_oil_drum.js',                 42.0,  -1.5, 0.0,           1.0,  'metal']
  ],

  // 2. PUERTO (de_puerto)
  de_puerto: [
    // Canal Quay Edge — neatly aligned mooring bollards & rubber dock fenders
    ['71_cast_iron_mooring_bollard.js',     -10.5, -24.0, 0.0,           1.1,  'metal'],
    ['71_cast_iron_mooring_bollard.js',      10.5, -24.0, 0.0,           1.1,  'metal'],
    ['71_cast_iron_mooring_bollard.js',     -10.5,   1.0, 0.0,           1.1,  'metal'],
    ['71_cast_iron_mooring_bollard.js',      10.5,   1.0, 0.0,           1.1,  'metal'],
    ['71_cast_iron_mooring_bollard.js',     -10.5,  24.0, 0.0,           1.1,  'metal'],
    ['71_cast_iron_mooring_bollard.js',      10.5,  24.0, 0.0,           1.1,  'metal'],
    ['73_dock_rubber_fender_block.js',      -10.5, -17.5, Math.PI * 0.5, 1.0,  'concrete'],
    ['73_dock_rubber_fender_block.js',       10.5,  19.0, -Math.PI * 0.5,1.0,  'concrete'],

    // Bridge Cover — waist-high tactical cover on central bridges for tense crossings
    ['01_jersey_barrier.js',                 -2.2, -10.0, Math.PI * 0.5, 0.9,  'concrete'],
    ['08_hesco_bastion_single.js',            2.4,  12.0, 0.0,           0.9,  'sand'],
    ['39_tire_stack_barricade.js',           -2.0, -34.0, 0.2,           0.95, 'concrete'],
    ['39_tire_stack_barricade.js',            2.0,  36.0, -0.2,          0.95, 'concrete'],

    // East Quay: Site A — Container Maze & Cargo Yard
    ['34_shipping_container_half.js',        30.0, -26.0, 0.0,           1.0,  'metal'],
    ['72_container_corner_stack_frame.js',   48.0,  -4.0, Math.PI * 0.5, 1.0,  'metal'],
    ['54_manual_pallet_jack.js',             26.5,  -8.5, -0.35,         1.0,  'metal'],
    ['19_shipping_pallet_cargo.js',          33.0,   7.5, 0.15,          1.0,  'wood'],
    ['42_armored_checkpost_booth.js',        46.0, -22.0, -Math.PI * 0.5,1.0,  'concrete'],
    ['23_barrel_cluster_pallet.js',          28.0,  36.0, 0.0,           1.0,  'metal'],

    // West Quay: Site B — Customs Warehouse & Dock
    ['74_fishing_crates_ice_stack.js',      -28.5, -30.5, 0.2,           1.0,  'wood'],
    ['17_wooden_crate_stack.js',            -38.5, -20.5, 0.0,           1.0,  'wood'],
    ['57_red_jerry_can_rack.js',            -28.5,  -6.5, Math.PI * 0.5, 1.0,  'metal'],
    ['43_dumpster_metal_cover.js',          -49.0,  -2.0, Math.PI * 0.5, 1.0,  'metal'],
    ['61_parking_boom_gate.js',             -46.0,  16.0, 0.0,           1.0,  'metal'],
    ['34_shipping_container_half.js',       -18.5, -24.0, Math.PI * 0.5, 0.95, 'metal']
  ],

  // 3. METRO (de_neblina)
  de_neblina: [
    // North & South Entrance Turnstile Gates & Ticket Kiosks (Concourse security lines)
    ['79_subway_turnstile_gate.js',         -11.5, -38.0, 0.0,           1.0,  'metal'],
    ['79_subway_turnstile_gate.js',          11.5, -38.0, 0.0,           1.0,  'metal'],
    ['79_subway_turnstile_gate.js',         -11.5,  38.0, Math.PI,       1.0,  'metal'],
    ['79_subway_turnstile_gate.js',          11.5,  38.0, Math.PI,       1.0,  'metal'],
    ['63_ticket_pay_kiosk.js',              -24.0, -39.0, 0.0,           1.0,  'metal'],
    ['63_ticket_pay_kiosk.js',               24.0,  39.0, Math.PI,       1.0,  'metal'],

    // Commuter Platforms (West & East of the tracks)
    ['67_concrete_street_bench.js',         -12.5, -20.0, Math.PI * 0.5, 1.0,  'concrete'],
    ['67_concrete_street_bench.js',          12.5,  20.0, -Math.PI * 0.5,1.0,  'concrete'],
    ['69_vending_machine_soda.js',          -15.0,   6.0, Math.PI * 0.5, 1.0,  'metal'],
    ['69_vending_machine_soda.js',           15.0,  -8.0, -Math.PI * 0.5,1.0,  'metal'],
    ['66_newspaper_vending_bank.js',         13.0, -25.0, -Math.PI * 0.5,1.0,  'metal'],
    ['68_public_phone_pedestal.js',         -13.0,  25.0, Math.PI * 0.5, 1.0,  'metal'],
    ['70_steel_trash_receptacle_pair.js',   -11.0,  -6.5, 0.0,           1.0,  'metal'],
    ['70_steel_trash_receptacle_pair.js',    11.0,   6.5, Math.PI,       1.0,  'metal'],

    // Trackside Maintenance & Construction Chokepoints
    ['26_road_construction_barrier.js',       3.2,  -5.5, 0.25,          1.0,  'concrete'],
    ['27_water_filled_barrier.js',           -3.2,   5.5, -0.25,         1.0,  'concrete'],
    ['27_water_filled_barrier.js',           -3.5, -31.0, 0.0,           1.0,  'concrete'],
    ['26_road_construction_barrier.js',       3.5,  31.0, Math.PI,       1.0,  'concrete'],

    // Site B (West Ticket Hall) & Site A (East Commuter Plaza)
    ['82_bank_teller_counter_corner.js',    -41.5, -21.0, 0.0,           1.0,  'concrete'],
    ['43_dumpster_metal_cover.js',          -43.0,  20.0, 0.0,           1.0,  'metal'],
    ['50_ventilation_duct_elbow.js',        -26.0,  16.0, Math.PI * 0.5, 1.0,  'metal'],
    ['67_concrete_street_bench.js',          26.0,  -2.0, 0.0,           1.0,  'concrete'],
    ['66_newspaper_vending_bank.js',         42.0, -20.0, Math.PI,       1.0,  'metal'],
    ['43_dumpster_metal_cover.js',           43.0,  22.0, Math.PI,       1.0,  'metal']
  ],

  // 4. BÚNKER (de_bunker)
  de_bunker: [
    // Armored Checkpoints & Main Convoy Lanes
    ['37_blast_door_frame.js',                0.0, -31.0, 0.0,           1.0,  'metal'],
    ['37_blast_door_frame.js',                0.0,  31.0, Math.PI,       1.0,  'metal'],
    ['86_armored_gate_spike_barrier.js',    -13.5, -39.0, 0.0,           1.0,  'metal'],
    ['86_armored_gate_spike_barrier.js',     13.5,  39.0, Math.PI,       1.0,  'metal'],
    ['42_armored_checkpost_booth.js',        14.0, -39.5, 0.0,           1.0,  'concrete'],
    ['42_armored_checkpost_booth.js',       -14.0,  39.5, Math.PI,       1.0,  'concrete'],

    // Mid Command Courtyard — tactical sandbags, Hesco & jersey cover around the core
    ['07_sandbag_bunker_l.js',              -13.5,  -4.0, 0.0,           1.0,  'sand'],
    ['07_sandbag_bunker_l.js',               13.5,   4.0, Math.PI,       1.0,  'sand'],
    ['06_sandbag_wall_straight.js',           0.0, -18.5, 0.0,           1.0,  'sand'],
    ['06_sandbag_wall_straight.js',           0.0,  18.5, Math.PI,       1.0,  'sand'],
    ['01_jersey_barrier.js',                -10.5,  16.5, 0.35,          1.0,  'concrete'],
    ['01_jersey_barrier.js',                 10.5, -16.5, -0.35,         1.0,  'concrete'],
    ['18_metal_ammo_crate_large.js',         -5.0,  -5.0, 0.4,           1.0,  'metal'],
    ['18_metal_ammo_crate_large.js',          5.0,   5.0, -0.4,          1.0,  'metal'],

    // West Wing: Site B — Server & Comms Bunker
    ['81_server_rack_open_frame.js',        -43.5, -18.0, Math.PI * 0.5, 1.0,  'metal'],
    ['81_server_rack_open_frame.js',        -43.5,  -4.0, Math.PI * 0.5, 1.0,  'metal'],
    ['80_steel_filing_cabinet_bank.js',     -29.5, -22.0, 0.0,           1.0,  'metal'],
    ['80_steel_filing_cabinet_bank.js',     -29.5,   2.5, Math.PI,       1.0,  'metal'],
    ['84_field_radio_relay_case.js',        -37.0, -20.0, 0.0,           1.0,  'metal'],
    ['03_concrete_t_wall.js',               -38.0,  22.0, 0.0,           1.0,  'concrete'],

    // East Wing: Site A — Missile Silo Deck & Comms Yard
    ['83_radar_tripod_dish.js',              40.5, -22.5, -0.5,          1.0,  'metal'],
    ['84_field_radio_relay_case.js',         30.5, -22.5, 0.3,           1.0,  'metal'],
    ['46_hvac_rooftop_unit.js',              41.0,  21.0, Math.PI * 0.5, 1.0,  'metal'],
    ['50_ventilation_duct_elbow.js',         28.5,   3.5, 0.0,           1.0,  'metal'],
    ['08_hesco_bastion_single.js',           29.5, -10.0, Math.PI * 0.5, 1.0,  'sand'],
    ['03_concrete_t_wall.js',                38.0, -35.0, 0.0,           1.0,  'concrete']
  ]
};

const _moduleCache = new Map();
const _prototypeCache = new Map();

async function _loadObstacleModule(file) {
  if (_moduleCache.has(file)) return _moduleCache.get(file);
  const p = import(`./obstacles/${file}`).catch(() => null);
  _moduleCache.set(file, p);
  return p;
}

function _getOptimizedPrototype(file, factory, isLowEnd) {
  const key = `${file}_${isLowEnd ? 'low' : 'std'}`;
  if (_prototypeCache.has(key)) return _prototypeCache.get(key);
  let proto = null;
  try {
    proto = factory(THREE);
  } catch (_) {
    return null;
  }
  if (!proto) return null;

  // Mobile / Low-end GPU optimization: strip heavy bumpMaps and disable anisotropy on shared materials
  if (isLowEnd) {
    proto.traverse((child) => {
      if (child && child.isMesh && child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (let i = 0; i < mats.length; i++) {
          const m = mats[i];
          if (m && m.bumpMap) {
            m.bumpMap = null;
            m.needsUpdate = true;
          }
          if (m && m.map) {
            m.map.anisotropy = 1;
          }
        }
      }
    });
  }
  _prototypeCache.set(key, proto);
  return proto;
}

  const _matIds = new WeakMap();
  let _nextMatId = 1;
  function _getMatId(mat) {
    let id = _matIds.get(mat);
    if (!id) {
      id = _nextMatId++;
      _matIds.set(mat, id);
    }
    return id;
  }

  /**
   * Lazily hydrates tactical 3D obstacles for redesigned maps using shared prototypes,
   * batch-merges static child meshes by (material, surfaceType) to cut draw calls by ~90%,
   * and registers exact world-space colliders, walkable tops, radar footprints, and surface tags.
   */
  export function hydrateRedesignedMapObstacles({
  mapId,
  mapGroup,
  touchFlag,
  getGroundHeight,
  solidBoxes,
  walkableFloors = null,
  wallMeshes,
  mergedGeos = null,
  radarPrims = null,
  addBoxToGrid,
  addFloorToGrid = null,
  syncWasmSolidBoxes,
  avoidPoints = [],
  isDisposed = () => false,
  onHydrated = null
}) {
  const layout = MAP_REDESIGN_LAYOUTS[mapId];
  if (!layout || !layout.length) return Promise.resolve(0);

  const isLowEnd = Boolean(touchFlag || window.__VF_LOW_END__);
  const uniqueFiles = Array.from(new Set(layout.map((entry) => entry[0])));
  return Promise.all(uniqueFiles.map((f) => _loadObstacleModule(f))).then((mods) => {
    if (isDisposed()) return 0;
    const modMap = new Map();
    uniqueFiles.forEach((f, i) => {
      if (mods[i] && typeof mods[i].createObstacle === 'function') {
        modMap.set(f, mods[i].createObstacle);
      }
    });

    let placed = 0;
    const tmpBox = new THREE.Box3();
    const tmpPos = new THREE.Vector3();
    const tmpNrm = new THREE.Vector3();
    const nrmMat = new THREE.Matrix3();
    // Batch buckets: key -> { mat, surfaceType, hasUv, pos: [], nrm: [], uv: [] }
    const batchBuckets = new Map();

    for (let i = 0; i < layout.length; i++) {
      const [file, x, z, rotY, scale = 1.0, surfaceType = 'concrete'] = layout[i];
      const factory = modMap.get(file);
      if (!factory) continue;

      // Never place an obstacle too close to a spawn point
      let tooClose = false;
      for (let a = 0; a < avoidPoints.length; a++) {
        const pt = avoidPoints[a];
        const dx = pt.x - x;
        const dz = pt.z - z;
        if (dx * dx + dz * dz < 14.0) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const proto = _getOptimizedPrototype(file, factory, isLowEnd);
      if (!proto) continue;

      const obj = proto.clone(true);
      const gy = getGroundHeight(x, z, 4.5);
      obj.position.set(x, gy, z);
      obj.rotation.y = rotY || 0;
      if (scale && scale !== 1.0) obj.scale.setScalar(scale);
      obj.updateMatrixWorld(true);

      tmpBox.setFromObject(obj);
      if (tmpBox.isEmpty()) continue;

      // Skip if this obstacle would overlap a tall existing wall at chest height
      const cx = (tmpBox.min.x + tmpBox.max.x) * 0.5;
      const cz = (tmpBox.min.z + tmpBox.max.z) * 0.5;
      const halfW = Math.max(0.22, (tmpBox.max.x - tmpBox.min.x) * 0.44);
      const halfD = Math.max(0.22, (tmpBox.max.z - tmpBox.min.z) * 0.44);
      let overlapsWall = false;
      for (let b = 0; b < solidBoxes.length; b++) {
        const sb = solidBoxes[b];
        if (sb.maxY < gy + 0.5 || sb.minY > gy + 2.4) continue;
        if (cx + halfW > sb.minX + 0.22 && cx - halfW < sb.maxX - 0.22 &&
            cz + halfD > sb.minZ + 0.22 && cz - halfD < sb.maxZ - 0.22) {
          overlapsWall = true;
          break;
        }
      }
      if (overlapsWall) continue;

      // Extract & batch all static child meshes by (material, surfaceType)
      const fallbackChildren = [];
      obj.traverse((child) => {
        if (!child || !child.isMesh) return;
        const geo = child.geometry;
        const mat = child.material;
        const canMerge = Boolean(
          geo && mat && !Array.isArray(mat) &&
          !child.isInstancedMesh && !child.isSkinnedMesh &&
          geo.attributes && geo.attributes.position &&
          !geo.attributes.color
        );
        if (!canMerge) {
          fallbackChildren.push(child);
          return;
        }
        const posAttr = geo.attributes.position;
        const nrmAttr = geo.attributes.normal;
        const uvAttr = geo.attributes.uv;
        const idxAttr = geo.index;
        const hasUv = Boolean(uvAttr);
        const key = `${_getMatId(mat)}_${surfaceType}_${hasUv ? 1 : 0}`;
        let bucket = batchBuckets.get(key);
        if (!bucket) {
          bucket = { mat, surfaceType, hasUv, pos: [], nrm: [], uv: [] };
          batchBuckets.set(key, bucket);
        }

        const mw = child.matrixWorld;
        nrmMat.getNormalMatrix(mw);
        const bPos = bucket.pos;
        const bNrm = bucket.nrm;
        const bUv = bucket.uv;
        const vertCount = idxAttr ? idxAttr.count : posAttr.count;
        for (let v = 0; v < vertCount; v++) {
          const vi = idxAttr ? idxAttr.getX(v) : v;
          tmpPos.fromBufferAttribute(posAttr, vi).applyMatrix4(mw);
          bPos.push(tmpPos.x, tmpPos.y, tmpPos.z);
          if (nrmAttr) {
            tmpNrm.fromBufferAttribute(nrmAttr, vi).applyMatrix3(nrmMat).normalize();
            bNrm.push(tmpNrm.x, tmpNrm.y, tmpNrm.z);
          } else {
            bNrm.push(0, 1, 0);
          }
          if (hasUv) {
            bUv.push(uvAttr.getX(vi), uvAttr.getY(vi));
          }
        }
      });

      // Keep any non-standard meshes intact as fallback
      for (let f = 0; f < fallbackChildren.length; f++) {
        const fc = fallbackChildren[f];
        fc.castShadow = !isLowEnd;
        fc.receiveShadow = true;
        fc.userData = fc.userData || {};
        fc.userData.impactSurface = surfaceType;
        fc.matrixAutoUpdate = false;
        fc.updateMatrix();
        mapGroup.attach ? mapGroup.attach(fc) : mapGroup.add(fc);
        wallMeshes.push(fc);
      }

      const colliderBox = {
        minX: tmpBox.min.x,
        maxX: tmpBox.max.x,
        minY: tmpBox.min.y,
        maxY: tmpBox.max.y,
        minZ: tmpBox.min.z,
        maxZ: tmpBox.max.z,
        isRamp: false
      };
      solidBoxes.push(colliderBox);
      if (typeof addBoxToGrid === 'function') addBoxToGrid(colliderBox);

      // Register walkable top on low/medium cover
      const h = tmpBox.max.y - tmpBox.min.y;
      if (walkableFloors && h > 0.25 && h <= 1.85) {
        const wf = {
          minX: tmpBox.min.x,
          maxX: tmpBox.max.x,
          minZ: tmpBox.min.z,
          maxZ: tmpBox.max.z,
          topY: tmpBox.max.y,
          botY: tmpBox.min.y
        };
        walkableFloors.push(wf);
        if (typeof addFloorToGrid === 'function') addFloorToGrid(wf);
      }

      // Register on tactical radar minimap
      if (radarPrims) {
        radarPrims.push({
          x: cx,
          z: cz,
          w: tmpBox.max.x - tmpBox.min.x,
          d: tmpBox.max.z - tmpBox.min.z,
          h,
          y: (tmpBox.min.y + tmpBox.max.y) * 0.5,
          m: surfaceType === 'metal' ? 'steel_dark' : 'concrete'
        });
      }

      placed++;
    }

    // Build 1 static merged mesh per (material, surfaceType) bucket!
    batchBuckets.forEach((b) => {
      if (b.pos.length === 0) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nrm, 3));
      if (b.hasUv && b.uv.length > 0) {
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      }
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      if (mergedGeos) mergedGeos.push(geo);

      const mesh = new THREE.Mesh(geo, b.mat);
      mesh.castShadow = !isLowEnd;
      mesh.receiveShadow = true;
      mesh.frustumCulled = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      mesh.userData = { impactSurface: b.surfaceType };
      mapGroup.add(mesh);
      wallMeshes.push(mesh);
    });

    if (placed > 0 && typeof syncWasmSolidBoxes === 'function') {
      syncWasmSolidBoxes(solidBoxes);
    }
    if (placed > 0 && typeof onHydrated === 'function') {
      onHydrated(placed);
    }
    return placed;
  });
}
