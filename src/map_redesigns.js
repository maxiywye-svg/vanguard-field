import * as THREE from 'three';

/**
 * Redesigned tactical 3D obstacle layouts for 4 maps using the new procedural obstacle packs.
 * Each entry: [moduleFile, x, z, rotY, scale]
 */
export const REDESIGNED_MAP_IDS = ['de_fabrica', 'de_puerto', 'de_neblina', 'de_bunker'];

export const MAP_REDESIGN_LAYOUTS = {
  de_fabrica: [
    ['25_horizontal_fuel_tank.js', -10, 26, Math.PI * 0.5, 1.05],
    ['24_propane_tank_cage.js', 12, 22, 0, 1.05],
    ['32_generator_mobile_unit.js', 0, -24, Math.PI * 0.5, 1.0],
    ['33_electrical_transformer_box.js', -18, -22, 0, 1.05],
    ['51_ibc_tank_1000l.js', 20, -22, Math.PI * 0.25, 1.05],
    ['52_warehouse_pallet_rack.js', -36, -18, 0, 1.0],
    ['58_heavy_steel_workbench.js', -34, 4, Math.PI * 0.5, 1.05],
    ['59_air_compressor_wheeled.js', 32, -26, -Math.PI * 0.35, 1.05],
    ['60_welding_cart_cylinders.js', 36, 12, Math.PI * 0.5, 1.05],
    ['30_scaffolding_cover_bay.js', 14, -4, Math.PI * 0.5, 1.0],
    ['31_cable_spool_giant.js', -14, -4, 0.4, 1.05],
    ['56_burn_barrel_stove.js', -24, 24, 0, 1.05],
    ['51_ibc_tank_1000l.js', 28, 28, 0, 1.05],
    ['33_electrical_transformer_box.js', 0, 10, Math.PI * 0.5, 1.0]
  ],
  de_puerto: [
    ['34_shipping_container_half.js', 28, -28, Math.PI * 0.5, 1.0],
    ['34_shipping_container_half.js', -28, 24, -Math.PI * 0.5, 1.0],
    ['72_container_corner_stack_frame.js', 36, 4, 0, 1.0],
    ['72_container_corner_stack_frame.js', -36, -24, Math.PI, 1.0],
    ['71_cast_iron_mooring_bollard.js', -12.5, -26, 0, 1.1],
    ['71_cast_iron_mooring_bollard.js', 12.5, -26, 0, 1.1],
    ['71_cast_iron_mooring_bollard.js', -12.5, 22, 0, 1.1],
    ['71_cast_iron_mooring_bollard.js', 12.5, 22, 0, 1.1],
    ['73_dock_rubber_fender_block.js', -14, -2, Math.PI * 0.5, 1.05],
    ['73_dock_rubber_fender_block.js', 14, -2, -Math.PI * 0.5, 1.05],
    ['74_fishing_crates_ice_stack.js', -26, -34, 0.3, 1.05],
    ['54_manual_pallet_jack.js', 24, 26, -0.4, 1.05],
    ['57_red_jerry_can_rack.js', -30, 8, Math.PI * 0.5, 1.05],
    ['39_tire_stack_barricade.js', 28, -4, 0.25, 1.05],
    ['39_tire_stack_barricade.js', -20, -16, -0.35, 1.05]
  ],
  de_neblina: [
    ['79_subway_turnstile_gate.js', -16, -36, 0, 1.05],
    ['79_subway_turnstile_gate.js', 16, 36, Math.PI, 1.05],
    ['63_ticket_pay_kiosk.js', -28, -32, Math.PI * 0.5, 1.05],
    ['63_ticket_pay_kiosk.js', 28, 32, -Math.PI * 0.5, 1.05],
    ['66_newspaper_vending_bank.js', 18, -24, 0, 1.05],
    ['69_vending_machine_soda.js', -18, 24, Math.PI, 1.05],
    ['67_concrete_street_bench.js', 26, -8, Math.PI * 0.5, 1.05],
    ['67_concrete_street_bench.js', -26, 8, -Math.PI * 0.5, 1.05],
    ['70_steel_trash_receptacle_pair.js', 10, -18, 0, 1.05],
    ['70_steel_trash_receptacle_pair.js', -10, 18, Math.PI, 1.05],
    ['26_road_construction_barrier.js', -34, -22, 0.3, 1.05],
    ['27_water_filled_barrier.js', 34, 20, -0.3, 1.05],
    ['27_water_filled_barrier.js', 8, 4, Math.PI * 0.5, 1.05],
    ['26_road_construction_barrier.js', -14, -4, -Math.PI * 0.5, 1.05]
  ],
  de_bunker: [
    ['37_blast_door_frame.js', 0, -28, 0, 1.0],
    ['37_blast_door_frame.js', 0, 28, Math.PI, 1.0],
    ['81_server_rack_open_frame.js', -30, -20, Math.PI * 0.5, 1.05],
    ['81_server_rack_open_frame.js', -30, -8, Math.PI * 0.5, 1.05],
    ['80_steel_filing_cabinet_bank.js', -24, 18, 0, 1.05],
    ['83_radar_tripod_dish.js', 28, -22, -Math.PI * 0.35, 1.05],
    ['84_field_radio_relay_case.js', 22, -26, 0.2, 1.05],
    ['46_hvac_rooftop_unit.js', 26, 22, Math.PI * 0.5, 1.0],
    ['01_jersey_barrier.js', -14, -18, 0.25, 1.05],
    ['01_jersey_barrier.js', 14, 18, -0.25, 1.05],
    ['06_sandbag_wall_straight.js', 16, -6, Math.PI * 0.5, 1.05],
    ['06_sandbag_wall_straight.js', -16, 6, -Math.PI * 0.5, 1.05],
    ['80_steel_filing_cabinet_bank.js', 32, 6, -Math.PI * 0.5, 1.05],
    ['84_field_radio_relay_case.js', -20, -28, -0.25, 1.05]
  ]
};

const _moduleCache = new Map();

async function _loadObstacleModule(file) {
  if (_moduleCache.has(file)) return _moduleCache.get(file);
  const p = import(`./obstacles/${file}`).catch(() => null);
  _moduleCache.set(file, p);
  return p;
}

/**
 * Lazily hydrates tactical 3D obstacles for redesigned maps and registers their exact colliders.
 */
export function hydrateRedesignedMapObstacles({
  mapId,
  mapGroup,
  touchFlag,
  getGroundHeight,
  solidBoxes,
  wallMeshes,
  addBoxToGrid,
  syncWasmSolidBoxes,
  avoidPoints = [],
  isDisposed = () => false
}) {
  const layout = MAP_REDESIGN_LAYOUTS[mapId];
  if (!layout || !layout.length) return Promise.resolve(0);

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
    for (let i = 0; i < layout.length; i++) {
      const [file, x, z, rotY, scale = 1.0] = layout[i];
      const factory = modMap.get(file);
      if (!factory) continue;

      // Never place an obstacle too close to a spawn point
      let tooClose = false;
      for (let a = 0; a < avoidPoints.length; a++) {
        const pt = avoidPoints[a];
        const dx = pt.x - x;
        const dz = pt.z - z;
        if (dx * dx + dz * dz < 18.0) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      let obj = null;
      try {
        obj = factory(THREE);
      } catch (_) {
        continue;
      }
      if (!obj) continue;

      const gy = getGroundHeight(x, z, 4.5);
      obj.position.set(x, gy, z);
      obj.rotation.y = rotY || 0;
      if (scale && scale !== 1.0) obj.scale.setScalar(scale);

      // Mobile GPU optimization: disable shadow casting on touch devices
      obj.traverse((child) => {
        if (child && child.isMesh) {
          child.castShadow = !touchFlag;
          child.receiveShadow = true;
        }
      });

      obj.updateMatrixWorld(true);
      tmpBox.setFromObject(obj);
      if (tmpBox.isEmpty()) continue;

      // Skip if this obstacle would overlap a tall existing wall at chest height
      const cx = (tmpBox.min.x + tmpBox.max.x) * 0.5;
      const cz = (tmpBox.min.z + tmpBox.max.z) * 0.5;
      const halfW = Math.max(0.25, (tmpBox.max.x - tmpBox.min.x) * 0.45);
      const halfD = Math.max(0.25, (tmpBox.max.z - tmpBox.min.z) * 0.45);
      let overlapsWall = false;
      for (let b = 0; b < solidBoxes.length; b++) {
        const sb = solidBoxes[b];
        if (sb.maxY < gy + 0.5 || sb.minY > gy + 2.4) continue;
        if (cx + halfW > sb.minX + 0.25 && cx - halfW < sb.maxX - 0.25 &&
            cz + halfD > sb.minZ + 0.25 && cz - halfD < sb.maxZ - 0.25) {
          overlapsWall = true;
          break;
        }
      }
      if (overlapsWall) continue;

      mapGroup.add(obj);
      wallMeshes.push(obj);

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
      placed++;
    }

    if (placed > 0 && typeof syncWasmSolidBoxes === 'function') {
      syncWasmSolidBoxes(solidBoxes);
    }
    return placed;
  });
}
