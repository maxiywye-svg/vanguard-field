//! Server-authoritative movement, rate-limit, and weapon hit validation.

pub const WEAPON_COUNT: usize = 9;

#[derive(Clone, Copy, Debug)]
pub struct WeaponSpec {
    pub damage: u16,
    pub headshot_mul_x100: u16,
    pub min_fire_ms: u32,
    pub pellets: u8,
    pub max_range_m: f32,
}

/// Synchronized with `WEAPON_SPECS` in `src/weapons.js`.
/// 0: VX-47, 1: M8, 2: K9, 3: SR-90, 4: M249, 5: MK14, 6: Vector, 7: G18, 8: SCAR-H
pub const WEAPON_SPECS: [WeaponSpec; WEAPON_COUNT] = [
    WeaponSpec { damage: 26, headshot_mul_x100: 200, min_fire_ms: 85,  pellets: 1, max_range_m: 140.0 },
    WeaponSpec { damage: 16, headshot_mul_x100: 160, min_fire_ms: 600, pellets: 7, max_range_m: 42.0  },
    WeaponSpec { damage: 18, headshot_mul_x100: 185, min_fire_ms: 56,  pellets: 1, max_range_m: 90.0  },
    WeaponSpec { damage: 92, headshot_mul_x100: 215, min_fire_ms: 950, pellets: 1, max_range_m: 200.0 },
    WeaponSpec { damage: 24, headshot_mul_x100: 185, min_fire_ms: 72,  pellets: 1, max_range_m: 130.0 },
    WeaponSpec { damage: 54, headshot_mul_x100: 210, min_fire_ms: 200, pellets: 1, max_range_m: 170.0 },
    WeaponSpec { damage: 15, headshot_mul_x100: 175, min_fire_ms: 42,  pellets: 1, max_range_m: 75.0  },
    WeaponSpec { damage: 17, headshot_mul_x100: 190, min_fire_ms: 54,  pellets: 1, max_range_m: 70.0  },
    WeaponSpec { damage: 34, headshot_mul_x100: 205, min_fire_ms: 110, pellets: 1, max_range_m: 155.0 },
];

/// Token-bucket rate limit calibrated for Cloudflare Free Tier (15 Hz state + bursts).
pub const MAX_PKTS_PER_SEC: f32 = 24.0;
pub const MAX_BURST_TOKENS: f32 = 30.0;
/// Max horizontal speed covering sprint (9.0 m/s) and slide burst (10.6 m/s) with tiny margin.
pub const MAX_HORIZ_SPEED: f32 = 11.2;
/// Leaky burst budget (meters) to absorb mobile packet jitter without allowing sustained speed-hacks.
pub const MAX_BURST_BUDGET_M: f32 = 0.75;
pub const BURST_REFILL_M_PER_S: f32 = 1.2;
/// Extreme single-tick horizontal jump indicating teleport cheat.
pub const TELEPORT_DIST_M: f32 = 14.0;

/// Vertical / Fly-hack anti-cheat thresholds (calibrated to player.js: jump v0=6.9 m/s, g=22 m/s^2 -> max jump 1.08m, air ~0.63s).
pub const MAX_UPWARD_SPEED: f32 = 11.5;
pub const MAX_SINGLE_TICK_RISE_M: f32 = 1.35;
pub const MAX_AIR_CLIMB_M: f32 = 2.35;
pub const MAX_HOVER_AIR_MS: u16 = 2200;

/// Auto-ban strike thresholds and default ban duration (24 hours = 1440 minutes).
pub const BAN_DURATION_MIN: u16 = 1440;
pub const BAN_FLY_STRIKES: u8 = 6;
pub const BAN_SPEED_STRIKES: u8 = 10;
pub const BAN_BOUNDS_STRIKES: u8 = 8;
pub const BAN_COMBAT_STRIKES: u8 = 18;

#[derive(Clone, Copy, Debug)]
pub struct RateBucket {
    pub tokens: f32,
    pub last_ms: u32,
}

impl RateBucket {
    pub fn new(now_ms: u32) -> Self {
        Self { tokens: MAX_BURST_TOKENS, last_ms: now_ms }
    }

    pub fn allow(&mut self, now_ms: u32) -> bool {
        let elapsed_ms = now_ms.wrapping_sub(self.last_ms).min(5000);
        self.last_ms = now_ms;
        let refill = (elapsed_ms as f32 * 0.001) * MAX_PKTS_PER_SEC;
        self.tokens = (self.tokens + refill).min(MAX_BURST_TOKENS);
        if self.tokens >= 1.0 {
            self.tokens -= 1.0;
            true
        } else {
            false
        }
    }
}

pub fn get_weapon(weapon_id: u8) -> WeaponSpec {
    let idx = (weapon_id as usize).min(WEAPON_COUNT - 1);
    WEAPON_SPECS[idx]
}

/// Validate horizontal delta using a leaky burst budget.
/// Returns `(clamped_x, clamped_z, speed_clamped, is_teleport)`.
pub fn validate_movement(
    prev_x: f32,
    prev_z: f32,
    next_x: f32,
    next_z: f32,
    dt_ms: u32,
    burst_budget_m: &mut f32,
) -> (f32, f32, bool) {
    let (cx, cz, clamped, _) = validate_movement_ex(prev_x, prev_z, next_x, next_z, dt_ms, burst_budget_m);
    (cx, cz, clamped)
}

pub fn validate_movement_ex(
    prev_x: f32,
    prev_z: f32,
    next_x: f32,
    next_z: f32,
    dt_ms: u32,
    burst_budget_m: &mut f32,
) -> (f32, f32, bool, bool) {
    let dt_s = (dt_ms.clamp(16, 400) as f32) * 0.001;
    // Refill burst budget slowly while player moves normally
    *burst_budget_m = (*burst_budget_m + BURST_REFILL_M_PER_S * dt_s).clamp(0.0, MAX_BURST_BUDGET_M);

    let dx = next_x - prev_x;
    let dz = next_z - prev_z;
    let dist = (dx * dx + dz * dz).sqrt();
    let base_max = MAX_HORIZ_SPEED * dt_s;

    if dist <= base_max {
        return (next_x, next_z, false, false);
    }

    let excess = dist - base_max;
    if excess <= *burst_budget_m {
        *burst_budget_m -= excess;
        return (next_x, next_z, false, false);
    }

    let is_teleport = dist >= TELEPORT_DIST_M;
    // Clamp to base_max + remaining burst budget and drain budget to 0
    let allowed = base_max + *burst_budget_m;
    *burst_budget_m = 0.0;
    let safe_dist = dist.max(0.001);
    let scale = allowed / safe_dist;
    (prev_x + dx * scale, prev_z + dz * scale, true, is_teleport)
}

/// Validate vertical motion to catch fly-hacks, super-jumps, air-hovering, and elevator/noclip rises.
/// Returns `fly_strike_delta` (0 when movement is physically valid).
pub fn validate_vertical(
    prev_y: f32,
    raw_y: f32,
    horiz_dist: f32,
    dt_ms: u32,
    is_airborne: bool,
    y_clamped: bool,
    air_time_ms: &mut u16,
    climb_accum_m: &mut f32,
) -> u8 {
    let mut strikes: u8 = 0;
    let dt_clamped = dt_ms.clamp(16, 400);
    let dt_s = (dt_clamped as f32) * 0.001;
    let dy = raw_y - prev_y;
    let vy = dy / dt_s;

    // 1. Exceeded map ceiling or sank under the floor
    if y_clamped {
        strikes = strikes.saturating_add(3);
    }

    // 2. Impossible vertical impulse / super-jump / upward teleport
    if dy > MAX_SINGLE_TICK_RISE_M || (dy > 0.95 && vy > MAX_UPWARD_SPEED) {
        strikes = strikes.saturating_add(3);
    }

    // 3. Airborne flight / air-hover / continuous airborne climb
    if is_airborne {
        *air_time_ms = air_time_ms.saturating_add(dt_clamped as u16);
        if dy > 0.0 {
            *climb_accum_m += dy;
        }
        if *climb_accum_m > MAX_AIR_CLIMB_M {
            strikes = strikes.saturating_add(3);
        }
        if *air_time_ms > MAX_HOVER_AIR_MS && vy > -1.5 {
            strikes = strikes.saturating_add(2);
        }
    } else {
        // Spoofed grounded flag while levitating straight up (cannot climb a ramp without moving horizontally)
        if dy > 0.35 && horiz_dist < 0.18 {
            strikes = strikes.saturating_add(2);
        }
        *air_time_ms = 0;
        *climb_accum_m = 0.0;
    }

    strikes
}

/// Compute authoritative damage (ignoring any client-claimed damage values).
/// Returns `Some(damage)` when fire rate and distance pass server validation.
pub fn validate_hit(
    weapon_id: u8,
    is_headshot: bool,
    claimed_dist_m: f32,
    server_dist_m: f32,
    since_last_shot_ms: u32,
    shotgun_hit_count: u8,
) -> Option<u16> {
    let spec = get_weapon(weapon_id);
    // Allow 15% jitter tolerance for mobile networks
    let min_ms = (spec.min_fire_ms as f32 * 0.85) as u32;
    if spec.pellets == 1 && since_last_shot_ms < min_ms {
        return None;
    }
    if server_dist_m > spec.max_range_m + 3.0 {
        return None;
    }
    if (claimed_dist_m - server_dist_m).abs() > 8.5 {
        return None;
    }
    // Shotgun can land multiple pellets inside one burst window up to spec.pellets
    if spec.pellets > 1 && shotgun_hit_count >= spec.pellets {
        return None;
    }

    let mut dmg = spec.damage as f32;
    // Gentle distance falloff for long shots (except sniper SR-90)
    if weapon_id != 3 && server_dist_m > 38.0 {
        let factor = (1.0 - (server_dist_m - 38.0) / (spec.max_range_m * 1.4)).max(0.55);
        dmg *= factor;
    }
    if is_headshot {
        dmg *= (spec.headshot_mul_x100 as f32) * 0.01;
    }
    Some(dmg.round().clamp(1.0, 220.0) as u16)
}
