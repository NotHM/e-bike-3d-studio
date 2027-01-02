use serde::{Deserialize, Serialize};

/// Statutory 3.0 ft minimum overtaking clearance in meters (3.0 * 0.3048 m).
pub const THREE_FT_CLEARANCE_M: f64 = 0.9144;
/// Half-pitch lateral spacing between the left & right 650 nm laser barrels in the pod (25 mm).
pub const POD_DIODE_HALF_PITCH_M: f64 = 0.025;
/// IEC 60825-1 Class 2/3R downward eye-safe visor cutoff angle (degrees below horizontal).
pub const EYE_SAFE_CUTOFF_ELEVATION_DEG: f64 = -15.0;
/// Maximum upward pitch angle before the laser safety interlock blanks both beams (degrees).
pub const MAX_SAFE_PITCH_DEG: f64 = 12.0;
/// Minimum 1S Li-ion pack voltage before brownout interlock blanks the laser boost stage (volts).
pub const MIN_LASER_BATTERY_V: f64 = 3.15;
/// Hard cutoff voltage below which all auxiliary LED channels shut down cleanly (volts).
pub const MIN_SYSTEM_BATTERY_V: f64 = 3.00;
/// Junction/MCPCB temperature threshold above which linear thermal foldback starts (deg C).
pub const THERMAL_DERATE_START_C: f64 = 75.0;
/// Temperature span over which PWM linearly folds back toward minimum safe duty (deg C).
pub const THERMAL_DERATE_SPAN_C: f64 = 40.0;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct LaserLaneOptics {
    pub mount_height_m: f64,
    pub is_trike: bool,
    pub half_track_m: f64,
    pub diode_half_pitch_m: f64,
    pub target_clearance_m: f64,
    pub lateral_offset_m: f64,
    pub tilt_angle_deg: f64,
    pub slant_range_m: f64,
    pub cutoff_elevation_deg: f64,
    pub detent_label: String,
}

fn round3(v: f64) -> f64 {
    (v * 1000.0).round() / 1000.0
}

fn round4(v: f64) -> f64 {
    (v * 10000.0).round() / 10000.0
}

/// Computes exact 3-ft (0.9144 m) laser safety-lane projection optics for a 2-wheeler or trike.
///
/// - On 2-wheel bikes (`is_trike == false`), lateral offset from centerline is `0.9144 m` (3.0 ft).
/// - On trikes (`is_trike == true`), `half_track_m` is added so the beam maintains a full 3.0 ft
///   buffer outside the widest wheel track (`T-Trike` detent).
/// - Beam tilt from vertical: `theta_pod = atan((lateral_offset_m - 0.025) / mount_height_m)`.
pub fn compute_laser_lane_optics(
    mount_height_m: f64,
    is_trike: bool,
    half_track_m: f64,
) -> LaserLaneOptics {
    let h = if mount_height_m.is_finite() {
        mount_height_m.clamp(0.25, 1.50)
    } else {
        0.75
    };
    let effective_half_track = if is_trike && half_track_m.is_finite() {
        half_track_m.clamp(0.0, 0.85)
    } else {
        0.0
    };

    let target_clearance_m = THREE_FT_CLEARANCE_M;
    let lateral_offset_m = target_clearance_m + effective_half_track;
    let horizontal_throw_m = (lateral_offset_m - POD_DIODE_HALF_PITCH_M).max(0.05);
    let tilt_angle_deg = (horizontal_throw_m / h).atan().to_degrees();
    let slant_range_m = (horizontal_throw_m * horizontal_throw_m + h * h).sqrt();

    let detent_label = if is_trike {
        "T-Trike".to_string()
    } else if h <= 0.525 {
        "45cm".to_string()
    } else if h <= 0.675 {
        "60cm".to_string()
    } else if h <= 0.825 {
        "75cm".to_string()
    } else {
        "90cm".to_string()
    };

    LaserLaneOptics {
        mount_height_m: round4(h),
        is_trike,
        half_track_m: round4(effective_half_track),
        diode_half_pitch_m: POD_DIODE_HALF_PITCH_M,
        target_clearance_m: round4(target_clearance_m),
        lateral_offset_m: round4(lateral_offset_m),
        tilt_angle_deg: round3(tilt_angle_deg),
        slant_range_m: round4(slant_range_m),
        cutoff_elevation_deg: EYE_SAFE_CUTOFF_ELEVATION_DEG,
        detent_label,
    }
}

fn default_true() -> bool {
    true
}

fn default_off() -> String {
    "off".to_string()
}

fn default_board_temp_c() -> f64 {
    40.0
}

fn default_battery_v() -> f64 {
    3.7
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LightingControllerInput {
    #[serde(default = "default_true")]
    pub lights_enabled: bool,
    /// `"off"` | `"left"` | `"right"` | `"hazard"`
    #[serde(default = "default_off")]
    pub turn_mode: String,
    /// Longitudinal deceleration in g (positive = braking)
    #[serde(default)]
    pub decel_g: f64,
    /// Pitch angle in degrees (positive = nose-up climb / wheelie)
    #[serde(default)]
    pub pitch_deg: f64,
    /// Monotonic firmware clock in seconds
    #[serde(default)]
    pub elapsed_sec: f64,
    /// True = 2 Hz visibility pulse mode, False = steady continuous safety lane
    #[serde(default)]
    pub laser_pulse_mode: bool,
    /// LED MCPCB / driver board temperature in deg C
    #[serde(default = "default_board_temp_c")]
    pub board_temp_c: f64,
    /// 1S 21700 seatpost battery pack voltage (nominal 3.7 V, range 3.0..4.2 V)
    #[serde(default = "default_battery_v")]
    pub battery_v: f64,
}

impl Default for LightingControllerInput {
    fn default() -> Self {
        Self {
            lights_enabled: true,
            turn_mode: "off".to_string(),
            decel_g: 0.0,
            pitch_deg: 0.0,
            elapsed_sec: 0.0,
            laser_pulse_mode: false,
            board_temp_c: 40.0,
            battery_v: 3.7,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct LightingControllerOutput {
    pub headlight_drl_pwm: f32,
    pub tail_brake_pwm: f32,
    pub turn_left_zones: [f32; 3],
    pub turn_right_zones: [f32; 3],
    pub laser_lane_pwm: f32,
    pub thermal_derate_factor: f32,
    pub laser_safety_interlock_tripped: bool,
}

/// Computes linear junction-temperature thermal foldback factor (1.0 <= 75 deg C, linear down to 0.25).
pub fn compute_thermal_derate_factor(board_temp_c: f64) -> f32 {
    if !board_temp_c.is_finite() {
        return 0.25;
    }
    if board_temp_c <= THERMAL_DERATE_START_C {
        1.0
    } else {
        let ratio = 1.0 - (board_temp_c - THERMAL_DERATE_START_C) / THERMAL_DERATE_SPAN_C;
        ratio.clamp(0.25, 1.0) as f32
    }
}

/// Evaluates a single 1.5 Hz sequential inner-to-outer 3-zone amber sweep envelope.
fn sequential_turn_sweep(elapsed_sec: f64) -> [f32; 3] {
    let t = if elapsed_sec.is_finite() {
        elapsed_sec.max(0.0)
    } else {
        0.0
    };
    let phase = (t * 1.5).rem_euclid(1.0);
    // Clean dark reset window [0.72, 1.00) so sequential sweeps read crisply from 100 m away
    if phase >= 0.72 {
        return [0.0, 0.0, 0.0];
    }

    let zone_level = |start: f64| -> f32 {
        if phase < start {
            0.0
        } else if phase < start + 0.06 {
            ((phase - start) / 0.06) as f32
        } else if phase <= 0.64 {
            1.0
        } else {
            ((0.72 - phase) / 0.08).clamp(0.0, 1.0) as f32
        }
    };

    [zone_level(0.00), zone_level(0.18), zone_level(0.36)]
}

fn round3_f32(v: f32) -> f32 {
    (v.clamp(0.0, 1.0) * 1000.0).round() / 1000.0
}

/// Deterministic real-time firmware tick for the embedded LED + 3-ft laser safety controller.
pub fn step_lighting_controller(input: &LightingControllerInput) -> LightingControllerOutput {
    let thermal_derate_factor = compute_thermal_derate_factor(input.board_temp_c);
    let pitch_ok = input.pitch_deg.is_finite() && input.pitch_deg <= MAX_SAFE_PITCH_DEG;
    let batt_laser_ok = input.battery_v.is_finite() && input.battery_v >= MIN_LASER_BATTERY_V;
    let batt_sys_ok = input.battery_v.is_finite() && input.battery_v >= MIN_SYSTEM_BATTERY_V;

    let laser_safety_interlock_tripped = !pitch_ok || !batt_laser_ok;

    if !batt_sys_ok {
        return LightingControllerOutput {
            headlight_drl_pwm: 0.0,
            tail_brake_pwm: 0.0,
            turn_left_zones: [0.0, 0.0, 0.0],
            turn_right_zones: [0.0, 0.0, 0.0],
            laser_lane_pwm: 0.0,
            thermal_derate_factor: round3_f32(thermal_derate_factor),
            laser_safety_interlock_tripped: true,
        };
    }

    let elapsed = if input.elapsed_sec.is_finite() {
        input.elapsed_sec.max(0.0)
    } else {
        0.0
    };
    let decel = if input.decel_g.is_finite() {
        input.decel_g.max(0.0)
    } else {
        0.0
    };

    // 1. White DRL headlight channel
    let headlight_drl_pwm = if input.lights_enabled {
        0.85 * thermal_derate_factor
    } else {
        0.0
    };

    // 2. Red tail + MEMS accelerometer brake flare (>= 0.25g -> 0.95, >= 0.55g -> 4 Hz emergency strobe)
    let tail_base = if decel >= 0.55 {
        let strobe_phase = (elapsed * 4.0).rem_euclid(1.0);
        if strobe_phase < 0.5 {
            1.0
        } else {
            0.20
        }
    } else if decel >= 0.25 {
        0.95
    } else if input.lights_enabled {
        0.28
    } else {
        0.0
    };
    let tail_brake_pwm = tail_base * thermal_derate_factor;

    // 3. 3-zone 1.5 Hz sequential amber turn signals (inner -> outer sweep)
    let sweep = sequential_turn_sweep(elapsed);
    let mode = input.turn_mode.trim().to_ascii_lowercase();
    let scaled_sweep = [
        round3_f32(sweep[0] * thermal_derate_factor),
        round3_f32(sweep[1] * thermal_derate_factor),
        round3_f32(sweep[2] * thermal_derate_factor),
    ];
    let (turn_left_zones, turn_right_zones) = match mode.as_str() {
        "left" => (scaled_sweep, [0.0, 0.0, 0.0]),
        "right" => ([0.0, 0.0, 0.0], scaled_sweep),
        "hazard" => (scaled_sweep, scaled_sweep),
        _ => ([0.0, 0.0, 0.0], [0.0, 0.0, 0.0]),
    };

    // 4. Dual 650 nm 3-ft laser lane PWM with mandatory IEC 60825-1 pitch & voltage interlock
    let laser_lane_pwm = if !input.lights_enabled || laser_safety_interlock_tripped {
        0.0
    } else if input.laser_pulse_mode {
        let pulse_phase = (elapsed * 2.0).rem_euclid(1.0);
        let duty = if pulse_phase < 0.60 { 1.0 } else { 0.25 };
        duty * thermal_derate_factor
    } else {
        thermal_derate_factor
    };

    LightingControllerOutput {
        headlight_drl_pwm: round3_f32(headlight_drl_pwm),
        tail_brake_pwm: round3_f32(tail_brake_pwm),
        turn_left_zones,
        turn_right_zones,
        laser_lane_pwm: round3_f32(laser_lane_pwm),
        thermal_derate_factor: round3_f32(thermal_derate_factor),
        laser_safety_interlock_tripped,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn road_bike_mount_height_792mm_gives_exact_48_3_deg_tilt_and_3ft_lane() {
        let opt = compute_laser_lane_optics(0.792, false, 0.0);
        assert!((opt.target_clearance_m - 0.9144).abs() < 1e-4);
        assert!((opt.lateral_offset_m - 0.9144).abs() < 1e-4);
        assert!(
            (opt.tilt_angle_deg - 48.314).abs() < 0.05,
            "Expected theta_pod ~ 48.3 deg for h=0.792m, got {:.3}",
            opt.tilt_angle_deg
        );
        assert!((opt.slant_range_m - 1.1909).abs() < 0.002);
        assert_eq!(opt.cutoff_elevation_deg, -15.0);
        assert_eq!(opt.detent_label, "75cm");
    }

    #[test]
    fn trike_t_detent_adds_half_track_offset_for_full_3ft_outer_clearance() {
        let opt_bike = compute_laser_lane_optics(0.60, false, 0.0);
        let opt_trike = compute_laser_lane_optics(0.60, true, 0.39);
        assert_eq!(opt_bike.detent_label, "60cm");
        assert_eq!(opt_trike.detent_label, "T-Trike");
        assert!((opt_trike.lateral_offset_m - (0.9144 + 0.39)).abs() < 1e-4);
        assert!(opt_trike.tilt_angle_deg > opt_bike.tilt_angle_deg + 8.0);
        assert!(opt_trike.slant_range_m > opt_bike.slant_range_m);
    }

    #[test]
    fn iec_60825_pitch_and_brownout_interlock_blanks_lasers_immediately() {
        let normal = step_lighting_controller(&LightingControllerInput {
            lights_enabled: true,
            pitch_deg: 5.0,
            battery_v: 3.7,
            ..Default::default()
        });
        assert!(!normal.laser_safety_interlock_tripped);
        assert!((normal.laser_lane_pwm - 1.0).abs() < 1e-3);

        // +15 deg wheelie/climb must immediately trip IEC 60825-1 pitch interlock & blank lasers
        let wheelie = step_lighting_controller(&LightingControllerInput {
            lights_enabled: true,
            pitch_deg: 15.0,
            battery_v: 3.7,
            ..Default::default()
        });
        assert!(wheelie.laser_safety_interlock_tripped);
        assert_eq!(wheelie.laser_lane_pwm, 0.0);
        assert!(wheelie.headlight_drl_pwm > 0.8);

        // Low battery (< 3.15 V) must also blank lasers cleanly
        let brownout = step_lighting_controller(&LightingControllerInput {
            lights_enabled: true,
            pitch_deg: 0.0,
            battery_v: 3.08,
            ..Default::default()
        });
        assert!(brownout.laser_safety_interlock_tripped);
        assert_eq!(brownout.laser_lane_pwm, 0.0);
    }

    #[test]
    fn mems_brake_flare_and_4hz_emergency_strobe_respond_to_decel_g() {
        let cruise = step_lighting_controller(&LightingControllerInput {
            lights_enabled: true,
            decel_g: 0.05,
            ..Default::default()
        });
        assert!((cruise.tail_brake_pwm - 0.28).abs() < 1e-3);

        let brake = step_lighting_controller(&LightingControllerInput {
            lights_enabled: true,
            decel_g: 0.35,
            ..Default::default()
        });
        assert!((brake.tail_brake_pwm - 0.95).abs() < 1e-3);

        // 4 Hz emergency strobe (period 0.25 s): high during first half (0.05 s), low during second half (0.18 s)
        let strobe_hi = step_lighting_controller(&LightingControllerInput {
            lights_enabled: true,
            decel_g: 0.72,
            elapsed_sec: 0.05,
            ..Default::default()
        });
        let strobe_lo = step_lighting_controller(&LightingControllerInput {
            lights_enabled: true,
            decel_g: 0.72,
            elapsed_sec: 0.18,
            ..Default::default()
        });
        assert!((strobe_hi.tail_brake_pwm - 1.0).abs() < 1e-3);
        assert!((strobe_lo.tail_brake_pwm - 0.20).abs() < 1e-3);
    }

    #[test]
    fn sequential_3_zone_turn_signal_sweeps_inner_to_outer_at_1_5hz() {
        // 1.5 Hz -> period = 0.6667 s
        let s1 = step_lighting_controller(&LightingControllerInput {
            turn_mode: "left".into(),
            elapsed_sec: 0.067, // phase ~ 0.10: only zone 0 active
            ..Default::default()
        });
        assert!(s1.turn_left_zones[0] > 0.95);
        assert_eq!(s1.turn_left_zones[1], 0.0);
        assert_eq!(s1.turn_left_zones[2], 0.0);
        assert_eq!(s1.turn_right_zones, [0.0, 0.0, 0.0]);

        let s2 = step_lighting_controller(&LightingControllerInput {
            turn_mode: "left".into(),
            elapsed_sec: 0.20, // phase = 0.30: zones 0 & 1 active
            ..Default::default()
        });
        assert!(s2.turn_left_zones[0] > 0.95);
        assert!(s2.turn_left_zones[1] > 0.95);
        assert_eq!(s2.turn_left_zones[2], 0.0);

        let s3 = step_lighting_controller(&LightingControllerInput {
            turn_mode: "hazard".into(),
            elapsed_sec: 0.34, // phase = 0.51: all 3 zones active on both sides
            ..Default::default()
        });
        assert_eq!(s3.turn_left_zones, [1.0, 1.0, 1.0]);
        assert_eq!(s3.turn_right_zones, [1.0, 1.0, 1.0]);

        let s_gap = step_lighting_controller(&LightingControllerInput {
            turn_mode: "right".into(),
            elapsed_sec: 0.56, // phase = 0.84: dark reset gap
            ..Default::default()
        });
        assert_eq!(s_gap.turn_right_zones, [0.0, 0.0, 0.0]);
    }

    #[test]
    fn thermal_derating_linearly_reduces_pwm_above_75c_junction_temp() {
        let cool = step_lighting_controller(&LightingControllerInput {
            lights_enabled: true,
            board_temp_c: 60.0,
            ..Default::default()
        });
        let warm = step_lighting_controller(&LightingControllerInput {
            lights_enabled: true,
            board_temp_c: 95.0,
            ..Default::default()
        });
        let hot = step_lighting_controller(&LightingControllerInput {
            lights_enabled: true,
            board_temp_c: 115.0,
            ..Default::default()
        });

        assert_eq!(cool.thermal_derate_factor, 1.0);
        assert!((warm.thermal_derate_factor - 0.5).abs() < 1e-3);
        assert!((hot.thermal_derate_factor - 0.25).abs() < 1e-3);
        assert!(warm.laser_lane_pwm < cool.laser_lane_pwm);
        assert!((warm.headlight_drl_pwm - 0.85 * 0.5).abs() < 1e-2);
    }
}
