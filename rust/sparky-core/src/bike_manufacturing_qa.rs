use serde::{Deserialize, Serialize};
use std::f64::consts::PI;

// =============================================================================
// 1. FRAME MANUFACTURING SHOP-FLOOR QA
// =============================================================================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FrameShopSpec {
    /// "welded_6061_t6" | "welded_4130_crmo" | "welded_ti" | "monocoque_carbon"
    pub construction: String,
    pub weld_process: String,
    pub butting_end_wall_mm: f64,
    pub butting_mid_wall_mm: f64,
    pub butt_length_mm: f64,
    /// Minimum local wall retention ratio after hydroforming (target >= 0.82)
    pub hydroform_min_ratio: f64,
    /// Tube miter fit-up gap before welding (mm, target <= 0.20 mm)
    pub miter_fitup_max_mm: f64,
    /// TIG internal argon back-purge shield active (mandatory on Ti & 4130)
    pub argon_back_purge: bool,
    /// Weld fillet leg size (mm, target >= 1.25 * butting_end_wall_mm)
    pub weld_fillet_leg_mm: f64,
    /// Post-weld T6 solution + artificial aging heat-treat performed (mandatory on 6061-T6)
    pub post_weld_t6_aged: bool,
    /// Composite laminate schedule string (e.g. "[0/+45/-45/90]s") for carbon monocoques
    #[serde(default)]
    pub layup_schedule: Option<String>,
    /// Silicone bladder compaction pressure (bar, target 6.0..=8.5 bar for carbon)
    #[serde(default)]
    pub bladder_compaction_bar: f64,
    /// Ultrasonic/micrograph laminate void fraction (%, target < 1.5%)
    #[serde(default)]
    pub max_void_pct: f64,
    /// Post-weld / post-cure BB & headtube reaming/facing parallelism (mm, target <= 0.05 mm)
    pub ream_face_parallelism_mm: f64,
    /// Rear dropout alignment parallelism (deg, target <= 0.25 deg)
    pub dropout_parallelism_deg: f64,
    /// Left/Right frame centerline symmetry runout (mm, target <= 0.40 mm)
    pub symmetry_tolerance_mm: f64,
    /// Universal Derailleur Hanger (UDH) / replaceable dropout standard
    pub udh_hanger: bool,
    /// Internal molded PTFE/EPS cable routing guide sleeves
    pub internal_guide_sleeves: bool,
    /// 0.15 mm E-glass galvanic isolation veil between alloy inserts & carbon laminate
    pub galvanic_eglass_veil: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FrameShopQaReport {
    pub construction: String,
    pub hydroform_pass: bool,
    pub miter_and_weld_pass: bool,
    pub carbon_compaction_pass: bool,
    pub alignment_and_facing_pass: bool,
    pub serviceability_score: u8,
    pub score: u8,
    pub advisories: Vec<String>,
    pub hard_defects: Vec<String>,
}

pub fn audit_frame_shop(spec: &FrameShopSpec) -> FrameShopQaReport {
    let mut advisories = Vec::new();
    let mut hard_defects = Vec::new();
    let mut score: i32 = 100;

    let is_carbon = spec.construction == "monocoque_carbon";
    let is_6061 = spec.construction == "welded_6061_t6";
    let is_ti = spec.construction == "welded_ti";
    let is_crmo = spec.construction == "welded_4130_crmo";

    let hydroform_pass = spec.hydroform_min_ratio >= 0.82;
    if !hydroform_pass {
        hard_defects.push(format!(
            "Hydroform wall thinning {:.2} < 0.82 minimum retention limit",
            spec.hydroform_min_ratio
        ));
        score -= 18;
    }

    let mut miter_and_weld_pass = true;
    let mut carbon_compaction_pass = true;

    if is_carbon {
        let has_layup = spec
            .layup_schedule
            .as_deref()
            .map(|s| !s.trim().is_empty())
            .unwrap_or(false);
        if !has_layup {
            hard_defects.push("Missing composite layup schedule (e.g. [0/+45/-45/90]s)".into());
            carbon_compaction_pass = false;
            score -= 15;
        }
        if spec.bladder_compaction_bar < 6.0 || spec.bladder_compaction_bar > 8.5 {
            hard_defects.push(format!(
                "Bladder compaction {:.1} bar outside 6.0–8.5 bar consolidation window",
                spec.bladder_compaction_bar
            ));
            carbon_compaction_pass = false;
            score -= 15;
        }
        if spec.max_void_pct >= 1.5 {
            hard_defects.push(format!(
                "Composite laminate void fraction {:.2}% >= 1.5% aerospace ceiling",
                spec.max_void_pct
            ));
            carbon_compaction_pass = false;
            score -= 18;
        }
        if !spec.galvanic_eglass_veil {
            hard_defects.push("Carbon frame lacks 0.15 mm E-glass galvanic isolation veil on alloy inserts".into());
            score -= 14;
        }
    } else {
        if spec.miter_fitup_max_mm > 0.20 {
            hard_defects.push(format!(
                "Tube miter gap {:.2} mm > 0.20 mm TIG fit-up limit",
                spec.miter_fitup_max_mm
            ));
            miter_and_weld_pass = false;
            score -= 14;
        }
        let min_leg = 1.25 * spec.butting_end_wall_mm.max(0.8);
        if spec.weld_fillet_leg_mm < min_leg {
            hard_defects.push(format!(
                "Weld fillet leg {:.2} mm < 1.25x end wall ({:.2} mm)",
                spec.weld_fillet_leg_mm, min_leg
            ));
            miter_and_weld_pass = false;
            score -= 14;
        }
        if (is_ti || is_crmo) && !spec.argon_back_purge {
            hard_defects.push("Missing internal argon back-purge shield for TIG root pass".into());
            miter_and_weld_pass = false;
            score -= 16;
        }
        if is_6061 && !spec.post_weld_t6_aged {
            hard_defects.push("6061-T6 welded frame missing post-weld T6 solution & aging heat-treat (severe HAZ knockdown)".into());
            miter_and_weld_pass = false;
            score -= 20;
        }
    }

    let mut alignment_and_facing_pass = true;
    if spec.ream_face_parallelism_mm > 0.05 {
        hard_defects.push(format!(
            "BB/HT ream & face parallelism {:.3} mm > 0.05 mm limit",
            spec.ream_face_parallelism_mm
        ));
        alignment_and_facing_pass = false;
        score -= 12;
    }
    if spec.dropout_parallelism_deg > 0.25 {
        hard_defects.push(format!(
            "Dropout parallelism {:.2} deg > 0.25 deg axle-bind limit",
            spec.dropout_parallelism_deg
        ));
        alignment_and_facing_pass = false;
        score -= 12;
    }
    if spec.symmetry_tolerance_mm > 0.40 {
        advisories.push(format!(
            "Frame L/R symmetry runout {:.2} mm > 0.40 mm jig target",
            spec.symmetry_tolerance_mm
        ));
        alignment_and_facing_pass = false;
        score -= 8;
    }

    let mut serviceability: u8 = 0;
    if spec.udh_hanger {
        serviceability += 35;
    } else {
        advisories.push("Non-UDH rear hanger reduces field serviceability".into());
        score -= 3;
    }
    if spec.internal_guide_sleeves {
        serviceability += 35;
    } else {
        advisories.push("No internal cable guide sleeves (hose rattle/routing risk)".into());
        score -= 3;
    }
    if spec.galvanic_eglass_veil || !is_carbon {
        serviceability += 30;
    }

    FrameShopQaReport {
        construction: spec.construction.clone(),
        hydroform_pass,
        miter_and_weld_pass,
        carbon_compaction_pass,
        alignment_and_facing_pass,
        serviceability_score: serviceability,
        score: score.clamp(0, 100) as u8,
        advisories,
        hard_defects,
    }
}

// =============================================================================
// 2. COCKPIT (STEM & HANDLEBAR) MANUFACTURING QA
// =============================================================================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CockpitShopSpec {
    /// "cold_forged_3d" | "cnc_billet_5axis" | "monocoque_carbon" | "underseat_linkage" | "none"
    pub stem_process: String,
    pub is_carbon_bar: bool,
    pub faceplate_flatness_mm: f64,
    pub bolt_torque_nm: f64,
    pub min_bend_radius_mm: f64,
    pub bar_od_mm: f64,
    pub steerer_relief_slot: bool,
    pub steerer_chamfer_mm: f64,
    /// "tap_and_ultrasonic" | "dye_penetrant" | "none"
    pub ndt_screening: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CockpitShopQaReport {
    pub stem_process: String,
    pub grain_flow_continuity_score: u8,
    pub bend_radius_ratio: f64,
    pub bend_radius_pass: bool,
    pub faceplate_and_torque_pass: bool,
    pub steerer_relief_pass: bool,
    pub ndt_pass: bool,
    pub score: u8,
    pub advisories: Vec<String>,
    pub hard_defects: Vec<String>,
}

pub fn audit_cockpit_shop(spec: &CockpitShopSpec) -> CockpitShopQaReport {
    if spec.stem_process == "none" {
        return CockpitShopQaReport {
            stem_process: "none".into(),
            grain_flow_continuity_score: 100,
            bend_radius_ratio: 0.0,
            bend_radius_pass: true,
            faceplate_and_torque_pass: true,
            steerer_relief_pass: true,
            ndt_pass: true,
            score: 100,
            advisories: vec![],
            hard_defects: vec![],
        };
    }

    let mut advisories = Vec::new();
    let mut hard_defects = Vec::new();
    let mut score: i32 = 100;

    let grain_flow_continuity_score: u8 = match spec.stem_process.as_str() {
        "cold_forged_3d" => 96,
        "monocoque_carbon" => 92,
        "underseat_linkage" => 88,
        "cnc_billet_5axis" => 84,
        _ => 75,
    };

    let mut faceplate_and_torque_pass = true;
    if spec.faceplate_flatness_mm > 0.05 {
        hard_defects.push(format!(
            "4-bolt faceplate flatness {:.3} mm > 0.05 mm carbon clamp pinch limit",
            spec.faceplate_flatness_mm
        ));
        faceplate_and_torque_pass = false;
        score -= 16;
    }
    if spec.bolt_torque_nm < 4.5 || spec.bolt_torque_nm > 6.5 {
        advisories.push(format!(
            "Stem bolt torque {:.1} N*m outside standard 5.0–6.0 N*m window",
            spec.bolt_torque_nm
        ));
        faceplate_and_torque_pass = false;
        score -= 8;
    }

    // Handlebar bend-radius kink prevention (R / OD >= 2.2 carbon, >= 1.8 alloy)
    let bend_radius_ratio = spec.min_bend_radius_mm / spec.bar_od_mm.max(1.0);
    let min_ratio = if spec.is_carbon_bar { 2.2 } else { 1.8 };
    let bend_radius_pass = bend_radius_ratio >= min_ratio;
    if !bend_radius_pass {
        hard_defects.push(format!(
            "Handlebar bend ratio R/OD = {:.2} < {:.1} ({} kink/buckling failure risk)",
            bend_radius_ratio,
            min_ratio,
            if spec.is_carbon_bar { "carbon" } else { "alloy" }
        ));
        score -= 24;
    }

    let is_uss = spec.stem_process == "underseat_linkage";
    let steerer_relief_pass =
        is_uss || (spec.steerer_relief_slot && spec.steerer_chamfer_mm >= 0.45);
    if !steerer_relief_pass {
        hard_defects.push(format!(
            "Steerer clamp missing relief slot or 0.5 mm x 45 deg anti-scoring chamfer (got {:.2} mm)",
            spec.steerer_chamfer_mm
        ));
        score -= 15;
    }

    let ndt_pass = if spec.is_carbon_bar || spec.stem_process == "monocoque_carbon" {
        spec.ndt_screening == "tap_and_ultrasonic"
    } else {
        spec.ndt_screening != "none"
    };
    if !ndt_pass {
        if spec.is_carbon_bar {
            hard_defects.push(
                "Carbon cockpit requires acoustic tap-test + ultrasonic CT NDT screening".into(),
            );
            score -= 16;
        } else {
            advisories.push("Add dye-penetrant NDT screening on alloy stem clamp welds/forgings".into());
            score -= 4;
        }
    }

    CockpitShopQaReport {
        stem_process: spec.stem_process.clone(),
        grain_flow_continuity_score,
        bend_radius_ratio: round3(bend_radius_ratio),
        bend_radius_pass,
        faceplate_and_torque_pass,
        steerer_relief_pass,
        ndt_pass,
        score: score.clamp(0, 100) as u8,
        advisories,
        hard_defects,
    }
}

// =============================================================================
// 3. WHEEL, SPOKE GEOMETRY, DISH EQUILIBRIUM & ISO 286 BEARING PRELOAD QA
// =============================================================================

/// Exact 3D trigonometric bicycle spoke length solver:
///   alpha = 2 * pi * crosses / (spoke_count / 2)
///   L = sqrt(R_rim^2 + R_flange^2 - 2*R_rim*R_flange*cos(alpha) + offset^2) - spoke_hole_diam/2
pub fn compute_spoke_length_mm(
    erd_mm: f64,
    flange_diam_mm: f64,
    flange_offset_mm: f64,
    spoke_count: u32,
    crosses: f64,
    spoke_hole_diam_mm: f64,
) -> f64 {
    if spoke_count < 4 || erd_mm <= 10.0 {
        return 0.0;
    }
    let r_rim = erd_mm * 0.5;
    let r_flange = flange_diam_mm * 0.5;
    let spokes_per_flange = (spoke_count as f64) * 0.5;
    let alpha = 2.0 * PI * crosses / spokes_per_flange.max(1.0);
    let len_sq = r_rim * r_rim + r_flange * r_flange
        - 2.0 * r_rim * r_flange * alpha.cos()
        + flange_offset_mm * flange_offset_mm;
    (len_sq.max(0.0).sqrt() - spoke_hole_diam_mm * 0.5).max(0.0)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Iso286BearingFitReport {
    pub nominal_diam_mm: f64,
    pub fit_class: String,
    pub bore_tol_min_um: f64,
    pub bore_tol_max_um: f64,
    pub shaft_tol_min_um: f64,
    pub shaft_tol_max_um: f64,
    /// Positive = guaranteed interference; negative = clearance (um)
    pub min_interference_um: f64,
    /// Maximum interference press condition (um)
    pub max_interference_um: f64,
    pub brinelling_risk: bool,
    pub play_risk: bool,
    pub pass: bool,
}

/// Real ISO 286-2 tolerance band lookup for cartridge bearing housing/shaft press fits (H7/k6, H7/j6, H7/g6, H7/m6, H7/p6).
pub fn compute_iso286_bearing_fit(nominal_diam_mm: f64, fit_class: &str) -> Iso286BearingFitReport {
    let d = nominal_diam_mm.max(6.0);
    // Band index: 0:(<=18), 1:(18..=30), 2:(30..=50), 3:(50..=80), 4:(80..=120), 5:(120..=180), 6:(180..=250), 7:(>250)
    let band = if d <= 18.0 {
        0
    } else if d <= 30.0 {
        1
    } else if d <= 50.0 {
        2
    } else if d <= 80.0 {
        3
    } else if d <= 120.0 {
        4
    } else if d <= 180.0 {
        5
    } else if d <= 250.0 {
        6
    } else {
        7
    };

    // Standard H7 bore upper deviation (um)
    let h7_upper = [18.0, 21.0, 25.0, 30.0, 35.0, 40.0, 46.0, 52.0][band];
    let (bore_min, bore_max) = (0.0, h7_upper);

    // Standard ISO 286-2 shaft deviations (um)
    let (shaft_min, shaft_max) = match fit_class {
        "H7/k6" => [
            (1.0, 12.0),
            (2.0, 15.0),
            (2.0, 18.0),
            (2.0, 21.0),
            (3.0, 25.0),
            (3.0, 28.0),
            (4.0, 33.0),
            (4.0, 36.0),
        ][band],
        "H7/j6" => [
            (-3.0, 8.0),
            (-4.0, 9.0),
            (-5.0, 11.0),
            (-7.0, 12.0),
            (-9.0, 13.0),
            (-11.0, 14.0),
            (-14.0, 15.0),
            (-16.0, 16.0),
        ][band],
        "H7/g6" => [
            (-17.0, -6.0),
            (-20.0, -7.0),
            (-25.0, -9.0),
            (-29.0, -10.0),
            (-34.0, -12.0),
            (-39.0, -14.0),
            (-44.0, -15.0),
            (-49.0, -17.0),
        ][band],
        "H7/m6" => [
            (7.0, 18.0),
            (8.0, 21.0),
            (9.0, 25.0),
            (11.0, 30.0),
            (13.0, 35.0),
            (15.0, 40.0),
            (17.0, 46.0),
            (20.0, 52.0),
        ][band],
        "H7/p6" => [
            (18.0, 29.0),
            (22.0, 35.0),
            (26.0, 42.0),
            (32.0, 51.0),
            (37.0, 59.0),
            (43.0, 68.0),
            (50.0, 79.0),
            (56.0, 88.0),
        ][band],
        _ => [
            (2.0, 15.0),
            (2.0, 15.0),
            (2.0, 18.0),
            (2.0, 21.0),
            (3.0, 25.0),
            (3.0, 28.0),
            (4.0, 33.0),
            (4.0, 36.0),
        ][band],
    };

    let min_interference_um = shaft_min - bore_max;
    let max_interference_um = shaft_max - bore_min;
    // Cartridge bearing raceway radial crush limit (~30 um on standard hubs, 45 um on large >180mm slewing rings)
    let brinell_limit = if d > 180.0 { 45.0 } else { 30.0 };
    let play_limit = if d > 180.0 {
        -75.0
    } else if d > 80.0 {
        -52.0
    } else {
        -36.0
    };

    let brinelling_risk = max_interference_um > brinell_limit;
    let play_risk = min_interference_um < play_limit;

    Iso286BearingFitReport {
        nominal_diam_mm: d,
        fit_class: fit_class.into(),
        bore_tol_min_um: bore_min,
        bore_tol_max_um: bore_max,
        shaft_tol_min_um: shaft_min,
        shaft_tol_max_um: shaft_max,
        min_interference_um: round2(min_interference_um),
        max_interference_um: round2(max_interference_um),
        brinelling_risk,
        play_risk,
        pass: !brinelling_risk && !play_risk,
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WheelShopSpec {
    /// "welded_machined" | "sleeved_bonded" | "pinned" | "monocoque_carbon" | "hubless_slew_ring"
    pub rim_joint: String,
    pub bead_seat_runout_mm: f64,
    pub erd_mm: f64,
    pub erd_tolerance_mm: f64,
    pub spoke_count: u32,
    pub crosses: f64,
    pub hub_flange_diam_ds_mm: f64,
    pub hub_flange_diam_nds_mm: f64,
    pub flange_offset_ds_mm: f64,
    pub flange_offset_nds_mm: f64,
    pub spoke_hole_diam_mm: f64,
    pub flange_thickness_mm: f64,
    pub flange_concentricity_tir_mm: f64,
    pub bearing_nominal_od_mm: f64,
    pub bearing_fit_class: String,
    pub target_ds_tension_n: f64,
    pub tension_balance_pct: f64,
    pub stress_relieved: bool,
    pub lateral_true_max_mm: f64,
    pub radial_true_max_mm: f64,
    /// "butted_20_18_20" | "butted_20_15_20" | "heavy_cargo_23_20" | "straight_20" | "hubless_direct_drive"
    pub spoke_profile: String,
    pub rolled_threads: bool,
    pub j_bend_inner_r_mm: f64,
    /// "brass_nickel" | "alloy_7075" | "none"
    pub nipple_alloy: String,
    pub thread_engagement_mm: f64,
    pub spoke_prep_lock: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WheelShopQaReport {
    pub rim_joint: String,
    pub spoke_length_ds_mm: f64,
    pub spoke_length_nds_mm: f64,
    pub ds_bracing_angle_deg: f64,
    pub nds_bracing_angle_deg: f64,
    pub nds_to_ds_tension_ratio: f64,
    pub ds_tension_n: f64,
    pub nds_tension_n: f64,
    pub thread_fatigue_multiplier: f64,
    pub j_bend_seat_pass: bool,
    pub bearing_fit: Iso286BearingFitReport,
    pub rim_and_true_pass: bool,
    pub score: u8,
    pub advisories: Vec<String>,
    pub hard_defects: Vec<String>,
}

pub fn audit_wheel_shop(spec: &WheelShopSpec) -> WheelShopQaReport {
    let mut advisories = Vec::new();
    let mut hard_defects = Vec::new();
    let mut score: i32 = 100;

    let is_spoked = spec.spoke_count >= 4
        && spec.spoke_profile != "hubless_direct_drive"
        && spec.rim_joint != "hubless_slew_ring"
        && spec.rim_joint != "hubless_ring";

    let spoke_length_ds_mm = if is_spoked {
        compute_spoke_length_mm(
            spec.erd_mm,
            spec.hub_flange_diam_ds_mm,
            spec.flange_offset_ds_mm,
            spec.spoke_count,
            spec.crosses,
            spec.spoke_hole_diam_mm,
        )
    } else {
        0.0
    };
    let spoke_length_nds_mm = if is_spoked {
        compute_spoke_length_mm(
            spec.erd_mm,
            spec.hub_flange_diam_nds_mm,
            spec.flange_offset_nds_mm,
            spec.spoke_count,
            spec.crosses,
            spec.spoke_hole_diam_mm,
        )
    } else {
        0.0
    };

    // Exact static wheel dish equilibrium: T_ds * sin(theta_ds) = T_nds * sin(theta_nds)
    let (ds_angle_rad, nds_angle_rad, nds_to_ds_ratio) = if is_spoked {
        let r_rim = spec.erd_mm * 0.5;
        let h_ds = (r_rim - spec.hub_flange_diam_ds_mm * 0.5).max(1.0);
        let h_nds = (r_rim - spec.hub_flange_diam_nds_mm * 0.5).max(1.0);
        let th_ds = spec.flange_offset_ds_mm.abs().atan2(h_ds);
        let th_nds = spec.flange_offset_nds_mm.abs().atan2(h_nds);
        let ratio = if th_nds.sin() > 1e-6 {
            th_ds.sin() / th_nds.sin()
        } else {
            1.0
        };
        (th_ds, th_nds, ratio)
    } else {
        (0.0, 0.0, 1.0)
    };

    let ds_tension_n = if is_spoked { spec.target_ds_tension_n } else { 0.0 };
    let nds_tension_n = ds_tension_n * nds_to_ds_ratio;

    let mut rim_and_true_pass = true;
    if spec.bead_seat_runout_mm > 0.30 {
        hard_defects.push(format!(
            "Rim bead-seat runout {:.2} mm > 0.30 mm tubeless safety limit",
            spec.bead_seat_runout_mm
        ));
        rim_and_true_pass = false;
        score -= 14;
    }
    if spec.erd_tolerance_mm > 0.40 {
        hard_defects.push(format!(
            "Rim ERD tolerance {:.2} mm > 0.40 mm spoke-thread-engagement limit",
            spec.erd_tolerance_mm
        ));
        rim_and_true_pass = false;
        score -= 10;
    }
    if spec.lateral_true_max_mm > 0.30 || spec.radial_true_max_mm > 0.40 {
        hard_defects.push(format!(
            "Wheel true tolerance {:.2}/{:.2} mm exceeds 0.30/0.40 mm spec",
            spec.lateral_true_max_mm, spec.radial_true_max_mm
        ));
        rim_and_true_pass = false;
        score -= 12;
    }
    if spec.flange_concentricity_tir_mm > 0.03 {
        hard_defects.push(format!(
            "Hub flange-to-bearing TIR {:.3} mm > 0.030 mm precision limit",
            spec.flange_concentricity_tir_mm
        ));
        score -= 14;
    }

    let bearing_fit = compute_iso286_bearing_fit(spec.bearing_nominal_od_mm, &spec.bearing_fit_class);
    if !bearing_fit.pass {
        if bearing_fit.brinelling_risk {
            hard_defects.push(format!(
                "ISO 286 {} bearing max interference {:.1} um causes raceway brinelling",
                bearing_fit.fit_class, bearing_fit.max_interference_um
            ));
        }
        if bearing_fit.play_risk {
            hard_defects.push(format!(
                "ISO 286 {} bearing clearance {:.1} um causes bearing seat fretting/play",
                bearing_fit.fit_class, bearing_fit.min_interference_um
            ));
        }
        score -= 16;
    }

    let thread_fatigue_multiplier = if spec.rolled_threads { 1.35 } else { 1.0 };
    let mut j_bend_seat_pass = true;

    if is_spoked {
        if spec.tension_balance_pct > 5.0 {
            advisories.push(format!(
                "Spoke tension scatter {:.1}% > 5.0% wheelbuilder balance target",
                spec.tension_balance_pct
            ));
            score -= 6;
        }
        if !spec.stress_relieved {
            advisories.push("Wheel not stress-relieved after truing (initial tension drop risk)".into());
            score -= 6;
        }
        if !spec.rolled_threads {
            advisories.push("Cut spoke threads instead of rolled threads (-35% thread-root fatigue life)".into());
            score -= 8;
        }
        j_bend_seat_pass = (spec.flange_thickness_mm - spec.j_bend_inner_r_mm).abs() <= 0.60;
        if !j_bend_seat_pass {
            hard_defects.push(format!(
                "Spoke J-bend elbow radius {:.2} mm mismatches hub flange thickness {:.2} mm (>0.6 mm play/bind)",
                spec.j_bend_inner_r_mm, spec.flange_thickness_mm
            ));
            score -= 12;
        }
        if spec.thread_engagement_mm < 7.5 {
            hard_defects.push(format!(
                "Nipple thread engagement {:.1} mm < 7.5 mm minimum full-head depth",
                spec.thread_engagement_mm
            ));
            score -= 12;
        }
        if !spec.spoke_prep_lock {
            advisories.push("No spoke-prep / threadlock retention compound specified".into());
            score -= 3;
        }
        if nds_to_ds_ratio < 0.48 {
            advisories.push(format!(
                "Aggressive wheel dish ratio (NDS/DS = {:.2}); consider asymmetric rim offset",
                nds_to_ds_ratio
            ));
            score -= 4;
        }
    }

    WheelShopQaReport {
        rim_joint: spec.rim_joint.clone(),
        spoke_length_ds_mm: round2(spoke_length_ds_mm),
        spoke_length_nds_mm: round2(spoke_length_nds_mm),
        ds_bracing_angle_deg: round2(ds_angle_rad.to_degrees()),
        nds_bracing_angle_deg: round2(nds_angle_rad.to_degrees()),
        nds_to_ds_tension_ratio: round3(nds_to_ds_ratio),
        ds_tension_n: round2(ds_tension_n),
        nds_tension_n: round2(nds_tension_n),
        thread_fatigue_multiplier,
        j_bend_seat_pass,
        bearing_fit,
        rim_and_true_pass,
        score: score.clamp(0, 100) as u8,
        advisories,
        hard_defects,
    }
}

// =============================================================================
// 4. CROSS-DISCIPLINE TOLERANCE STACK-UP & DETERMINISTIC BOM SHA-256 STAMP
// =============================================================================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ToleranceStackupReport {
    pub chain_name: String,
    pub component_count: usize,
    pub rss_mm: f64,
    pub worst_case_mm: f64,
    pub allowable_mm: f64,
    pub rss_pass: bool,
    pub worst_case_pass: bool,
}

/// Computes statistical Root-Sum-Square (RSS) and absolute Worst-Case dimensional tolerance stack-up.
pub fn compute_tolerance_stackup(
    chain_name: &str,
    tolerances_mm: &[f64],
    allowable_mm: f64,
) -> ToleranceStackupReport {
    let worst_case_mm: f64 = tolerances_mm.iter().map(|t| t.abs()).sum();
    let rss_mm: f64 = tolerances_mm.iter().map(|t| t * t).sum::<f64>().sqrt();
    let allow = allowable_mm.max(0.01);
    ToleranceStackupReport {
        chain_name: chain_name.into(),
        component_count: tolerances_mm.len(),
        rss_mm: round3(rss_mm),
        worst_case_mm: round3(worst_case_mm),
        allowable_mm: round3(allow),
        rss_pass: rss_mm <= allow,
        worst_case_pass: worst_case_mm <= allow * 1.5,
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BomRevisionStamp {
    pub bom_rev: String,
    pub spec_sha256_short: String,
}

/// Pure-Rust FIPS 180-4 SHA-256 digest (zero external dependencies, WASM-safe).
fn sha256_hex_short(input: &[u8]) -> String {
    const K: [u32; 64] = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];
    let mut h: [u32; 8] = [
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ];

    let bit_len = (input.len() as u64).wrapping_mul(8);
    let mut msg = input.to_vec();
    msg.push(0x80);
    while (msg.len() % 64) != 56 {
        msg.push(0);
    }
    msg.extend_from_slice(&bit_len.to_be_bytes());

    for chunk in msg.chunks_exact(64) {
        let mut w = [0u32; 64];
        for i in 0..16 {
            w[i] = u32::from_be_bytes([
                chunk[i * 4],
                chunk[i * 4 + 1],
                chunk[i * 4 + 2],
                chunk[i * 4 + 3],
            ]);
        }
        for i in 16..64 {
            let s0 = w[i - 15].rotate_right(7) ^ w[i - 15].rotate_right(18) ^ (w[i - 15] >> 3);
            let s1 = w[i - 2].rotate_right(17) ^ w[i - 2].rotate_right(19) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16]
                .wrapping_add(s0)
                .wrapping_add(w[i - 7])
                .wrapping_add(s1);
        }
        let [mut a, mut b, mut c, mut d, mut e, mut f, mut g, mut hh] = h;
        for i in 0..64 {
            let s1 = e.rotate_right(6) ^ e.rotate_right(11) ^ e.rotate_right(25);
            let ch = (e & f) ^ ((!e) & g);
            let t1 = hh
                .wrapping_add(s1)
                .wrapping_add(ch)
                .wrapping_add(K[i])
                .wrapping_add(w[i]);
            let s0 = a.rotate_right(2) ^ a.rotate_right(13) ^ a.rotate_right(22);
            let maj = (a & b) ^ (a & c) ^ (b & c);
            let t2 = s0.wrapping_add(maj);

            hh = g;
            g = f;
            f = e;
            e = d.wrapping_add(t1);
            d = c;
            c = b;
            b = a;
            a = t1.wrapping_add(t2);
        }
        h[0] = h[0].wrapping_add(a);
        h[1] = h[1].wrapping_add(b);
        h[2] = h[2].wrapping_add(c);
        h[3] = h[3].wrapping_add(d);
        h[4] = h[4].wrapping_add(e);
        h[5] = h[5].wrapping_add(f);
        h[6] = h[6].wrapping_add(g);
        h[7] = h[7].wrapping_add(hh);
    }

    format!("{:08x}{:04x}", h[0], (h[1] >> 16) & 0xffff)
}

// =============================================================================
// 5. TOP-LEVEL VEHICLE MANUFACTURING QA AUDITOR
// =============================================================================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BikeManufacturingSpec {
    pub model_id: String,
    pub bom_rev: String,
    pub frame: FrameShopSpec,
    pub cockpit: CockpitShopSpec,
    pub wheel: WheelShopSpec,
    #[serde(default)]
    pub axle_rotor_caliper_tolerances_mm: Vec<f64>,
    #[serde(default)]
    pub bb_crank_chainline_tolerances_mm: Vec<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BikeManufacturingQaReport {
    pub model_id: String,
    pub bom_stamp: BomRevisionStamp,
    pub frame: FrameShopQaReport,
    pub cockpit: CockpitShopQaReport,
    pub wheel: WheelShopQaReport,
    pub axle_rotor_stackup: ToleranceStackupReport,
    pub bb_chainline_stackup: ToleranceStackupReport,
    pub bike_eng_score: u8,
    pub grade: String,
    pub pass: bool,
    pub advisories: Vec<String>,
    pub hard_defects: Vec<String>,
}

pub fn audit_bike_manufacturing(spec: &BikeManufacturingSpec) -> BikeManufacturingQaReport {
    let frame = audit_frame_shop(&spec.frame);
    let cockpit = audit_cockpit_shop(&spec.cockpit);
    let wheel = audit_wheel_shop(&spec.wheel);

    let axle_tols = if spec.axle_rotor_caliper_tolerances_mm.is_empty() {
        vec![0.08, 0.05, 0.06, 0.10]
    } else {
        spec.axle_rotor_caliper_tolerances_mm.clone()
    };
    let bb_tols = if spec.bb_crank_chainline_tolerances_mm.is_empty() {
        vec![0.10, 0.08, 0.12, 0.10]
    } else {
        spec.bb_crank_chainline_tolerances_mm.clone()
    };

    let axle_rotor_stackup = compute_tolerance_stackup("axle_hub_rotor_caliper", &axle_tols, 0.35);
    let bb_chainline_stackup = compute_tolerance_stackup("bb_crank_chainline", &bb_tols, 0.50);

    let mut advisories = Vec::new();
    let mut hard_defects = Vec::new();
    advisories.extend(frame.advisories.iter().cloned());
    advisories.extend(cockpit.advisories.iter().cloned());
    advisories.extend(wheel.advisories.iter().cloned());
    hard_defects.extend(frame.hard_defects.iter().cloned());
    hard_defects.extend(cockpit.hard_defects.iter().cloned());
    hard_defects.extend(wheel.hard_defects.iter().cloned());

    let mut stackup_score: f64 = 100.0;
    if !axle_rotor_stackup.rss_pass {
        hard_defects.push(format!(
            "Axle-hub-rotor-caliper RSS stack-up {:.3} mm > {:.2} mm rubbing limit",
            axle_rotor_stackup.rss_mm, axle_rotor_stackup.allowable_mm
        ));
        stackup_score -= 35.0;
    }
    if !bb_chainline_stackup.rss_pass {
        advisories.push(format!(
            "BB-crank-chainline RSS stack-up {:.3} mm > {:.2} mm target",
            bb_chainline_stackup.rss_mm, bb_chainline_stackup.allowable_mm
        ));
        stackup_score -= 20.0;
    }

    let weighted = 0.40 * (frame.score as f64)
        + 0.20 * (cockpit.score as f64)
        + 0.30 * (wheel.score as f64)
        + 0.10 * stackup_score.max(0.0);
    let bike_eng_score = weighted.round().clamp(0.0, 100.0) as u8;

    let grade = if bike_eng_score >= 95 && hard_defects.is_empty() {
        "A+"
    } else if bike_eng_score >= 88 && hard_defects.is_empty() {
        "A"
    } else if bike_eng_score >= 75 {
        "B"
    } else {
        "C"
    }
    .to_string();

    let canonical = serde_json::to_vec(spec).unwrap_or_else(|_| spec.model_id.as_bytes().to_vec());
    let bom_stamp = BomRevisionStamp {
        bom_rev: spec.bom_rev.clone(),
        spec_sha256_short: sha256_hex_short(&canonical),
    };

    let pass = hard_defects.is_empty() && bike_eng_score >= 80;

    BikeManufacturingQaReport {
        model_id: spec.model_id.clone(),
        bom_stamp,
        frame,
        cockpit,
        wheel,
        axle_rotor_stackup,
        bb_chainline_stackup,
        bike_eng_score,
        grade,
        pass,
        advisories,
        hard_defects,
    }
}

fn round2(v: f64) -> f64 {
    (v * 100.0).round() / 100.0
}

fn round3(v: f64) -> f64 {
    (v * 1000.0).round() / 1000.0
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_road_spec() -> BikeManufacturingSpec {
        BikeManufacturingSpec {
            model_id: "road_aero_13".into(),
            bom_rev: "SPARKY-V5.0-ROAD13".into(),
            frame: FrameShopSpec {
                construction: "monocoque_carbon".into(),
                weld_process: "carbon_monocoque_bladder".into(),
                butting_end_wall_mm: 5.2,
                butting_mid_wall_mm: 2.2,
                butt_length_mm: 80.0,
                hydroform_min_ratio: 1.0,
                miter_fitup_max_mm: 0.0,
                argon_back_purge: false,
                weld_fillet_leg_mm: 0.0,
                post_weld_t6_aged: false,
                layup_schedule: Some("[0/+45/-45/90]s".into()),
                bladder_compaction_bar: 7.2,
                max_void_pct: 0.9,
                ream_face_parallelism_mm: 0.03,
                dropout_parallelism_deg: 0.15,
                symmetry_tolerance_mm: 0.25,
                udh_hanger: true,
                internal_guide_sleeves: true,
                galvanic_eglass_veil: true,
            },
            cockpit: CockpitShopSpec {
                stem_process: "monocoque_carbon".into(),
                is_carbon_bar: true,
                faceplate_flatness_mm: 0.03,
                bolt_torque_nm: 5.5,
                min_bend_radius_mm: 58.0,
                bar_od_mm: 22.2,
                steerer_relief_slot: true,
                steerer_chamfer_mm: 0.5,
                ndt_screening: "tap_and_ultrasonic".into(),
            },
            wheel: WheelShopSpec {
                rim_joint: "monocoque_carbon".into(),
                bead_seat_runout_mm: 0.18,
                erd_mm: 600.0,
                erd_tolerance_mm: 0.25,
                spoke_count: 32,
                crosses: 3.0,
                hub_flange_diam_ds_mm: 45.0,
                hub_flange_diam_nds_mm: 45.0,
                flange_offset_ds_mm: 18.0,
                flange_offset_nds_mm: 34.0,
                spoke_hole_diam_mm: 2.6,
                flange_thickness_mm: 3.2,
                flange_concentricity_tir_mm: 0.02,
                bearing_nominal_od_mm: 28.0,
                bearing_fit_class: "H7/k6".into(),
                target_ds_tension_n: 1150.0,
                tension_balance_pct: 3.2,
                stress_relieved: true,
                lateral_true_max_mm: 0.20,
                radial_true_max_mm: 0.25,
                spoke_profile: "butted_20_15_20".into(),
                rolled_threads: true,
                j_bend_inner_r_mm: 3.0,
                nipple_alloy: "brass_nickel".into(),
                thread_engagement_mm: 9.0,
                spoke_prep_lock: true,
            },
            axle_rotor_caliper_tolerances_mm: vec![0.08, 0.05, 0.06, 0.10],
            bb_crank_chainline_tolerances_mm: vec![0.10, 0.08, 0.12, 0.10],
        }
    }

    #[test]
    fn exact_3d_spoke_length_for_700c_32h_3cross_wheel() {
        // Classic 700c wheel: ERD 600mm, 45mm flange, 20mm offset, 32H 3-cross, 2.6mm hole -> 291.51 mm
        let len = compute_spoke_length_mm(600.0, 45.0, 20.0, 32, 3.0, 2.6);
        assert!(
            (291.0..=295.0).contains(&len),
            "Expected 700c 32H 3x spoke length in 291..=295 mm, got {:.2} mm",
            len
        );
        assert!((len - 291.51).abs() < 0.1, "Expected 291.51 mm, got {:.2} mm", len);

        // Radial lacing (0-cross) must be noticeably shorter than 3-cross
        let radial = compute_spoke_length_mm(600.0, 45.0, 20.0, 32, 0.0, 2.6);
        assert!(radial < len - 10.0);
    }

    #[test]
    fn wheel_dish_equilibrium_matches_exact_sin_ratio() {
        let spec = sample_road_spec();
        let rep = audit_wheel_shop(&spec.wheel);

        // DS offset 18 mm vs NDS offset 34 mm -> DS angle steeper? No, smaller offset = smaller angle from vertical!
        // Static equilibrium: T_ds * sin(theta_ds) = T_nds * sin(theta_nds) => T_nds / T_ds = sin(theta_ds) / sin(theta_nds)
        assert!(rep.ds_bracing_angle_deg < rep.nds_bracing_angle_deg);
        let expected_ratio = rep.ds_bracing_angle_deg.to_radians().sin()
            / rep.nds_bracing_angle_deg.to_radians().sin();
        assert!(
            (rep.nds_to_ds_tension_ratio - expected_ratio).abs() < 0.005,
            "Ratio mismatch: got {}, expected {}",
            rep.nds_to_ds_tension_ratio,
            expected_ratio
        );
        assert!(rep.nds_tension_n < rep.ds_tension_n);
        assert!((rep.nds_tension_n - rep.ds_tension_n * rep.nds_to_ds_tension_ratio).abs() < 0.5);
    }

    #[test]
    fn iso286_h7_k6_interference_bounds_and_brinelling_detection() {
        // 28 mm cartridge bearing (6902 / 6001) in H7/k6: H7 = [0,+21], k6 = [+2,+15] -> min -19 um, max +15 um
        let k6 = compute_iso286_bearing_fit(28.0, "H7/k6");
        assert_eq!(k6.bore_tol_max_um, 21.0);
        assert_eq!(k6.shaft_tol_min_um, 2.0);
        assert_eq!(k6.shaft_tol_max_um, 15.0);
        assert!((k6.min_interference_um - (-19.0)).abs() < 1e-6);
        assert!((k6.max_interference_um - 15.0).abs() < 1e-6);
        assert!(!k6.brinelling_risk && !k6.play_risk && k6.pass);

        // H7/p6 heavy interference on 42 mm bearing -> max interference 42 um > 30 um -> brinelling risk!
        let p6 = compute_iso286_bearing_fit(42.0, "H7/p6");
        assert!(p6.brinelling_risk && !p6.pass);

        // 300 mm hubless slewing ring in H7/j6: H7 = [0,+52], j6 = [-16,+16] -> min -68 um, max +16 um -> passes
        let slew = compute_iso286_bearing_fit(300.0, "H7/j6");
        assert_eq!(slew.bore_tol_max_um, 52.0);
        assert_eq!(slew.shaft_tol_min_um, -16.0);
        assert_eq!(slew.shaft_tol_max_um, 16.0);
        assert!(!slew.brinelling_risk && !slew.play_risk && slew.pass);
    }

    #[test]
    fn carbon_handlebar_bend_radius_kink_is_rejected() {
        let mut cockpit = sample_road_spec().cockpit;
        // 42 mm / 22.2 mm = 1.89 < 2.2 carbon minimum -> must hard-fail!
        cockpit.min_bend_radius_mm = 42.0;
        let bad = audit_cockpit_shop(&cockpit);
        assert!(!bad.bend_radius_pass);
        assert!(bad.hard_defects.iter().any(|d| d.contains("kink")));

        // Same 1.89 ratio on an alloy bar (>= 1.8) passes bend radius check!
        cockpit.is_carbon_bar = false;
        cockpit.stem_process = "cold_forged_3d".into();
        cockpit.ndt_screening = "dye_penetrant".into();
        let ok_alloy = audit_cockpit_shop(&cockpit);
        assert!(ok_alloy.bend_radius_pass);
    }

    #[test]
    fn rss_and_worst_case_bore_stackup_plus_full_vehicle_audit() {
        let chain = [0.08, 0.05, 0.06, 0.10];
        let stack = compute_tolerance_stackup("axle_hub_rotor_caliper", &chain, 0.35);
        let expected_wc = 0.08 + 0.05 + 0.06 + 0.10;
        let expected_rss = (0.08_f64.powi(2) + 0.05_f64.powi(2) + 0.06_f64.powi(2) + 0.10_f64.powi(2)).sqrt();
        assert!((stack.worst_case_mm - expected_wc).abs() < 1e-3);
        assert!((stack.rss_mm - expected_rss).abs() < 1e-3);
        assert!(stack.rss_mm < stack.worst_case_mm);
        assert!(stack.rss_pass && stack.worst_case_pass);

        // Full top-level vehicle manufacturing QA audit produces deterministic SHA-256 stamp & Grade A+
        let spec = sample_road_spec();
        let rep1 = audit_bike_manufacturing(&spec);
        let rep2 = audit_bike_manufacturing(&spec);
        assert!(rep1.pass);
        assert_eq!(rep1.grade, "A+");
        assert_eq!(rep1.bom_stamp.spec_sha256_short.len(), 12);
        assert_eq!(rep1.bom_stamp.spec_sha256_short, rep2.bom_stamp.spec_sha256_short);
    }
}
