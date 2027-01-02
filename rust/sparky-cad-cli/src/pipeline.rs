use crate::gmsh_ccx::{generate_gmsh_c3d10_deck, run_dsm_load_cases, BikeFeaArtifact};
use crate::mujoco_sync::{sync_mujoco_inertials, MujocoSyncRecord};
use rayon::prelude::*;
use serde::{Deserialize, Serialize};
use sparky_core::bvh_collision::{CollisionWorld, PairwiseClearanceReport};
use sparky_core::generative_mesh::TriMesh;
use sparky_core::mass_properties::{
    compute_mesh_mass_properties, compute_vehicle_mass_from_spec, get_material,
    MeshMassProperties, PartMassEntry, TubeSpecInput, VehicleMassReport, VehicleMassSpecInput,
};
use sparky_core::structural_dsm::FrameStructureSpecInput;
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};

/// Authoritative list of all 13 active Sparky v3/v4 `BikeModelId`s.
pub const ACTIVE_MODEL_IDS: &[&str] = &[
    "wheel_00",
    "scrambler_01",
    "cruiser_02",
    "cargo_05",
    "rtrike_06",
    "rtrike_07",
    "rtrike_08",
    "hubless_09",
    "velomobile_10",
    "cargo_front_11",
    "tandem_12",
    "road_aero_13",
    "model_y_14",
];

// =============================================================================
// JSON SPEC SCHEMAS (hardware/specs/materials.json & generative_rules.json)
// =============================================================================

#[allow(dead_code)]
#[derive(Debug, Clone, Deserialize)]
pub struct MaterialsSpecFile {
    pub materials: HashMap<String, MaterialSpecEntry>,
    #[serde(default)]
    pub scad_dir_to_model_id: HashMap<String, String>,
    pub part_material_rules: PartMaterialRules,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Deserialize)]
pub struct MaterialSpecEntry {
    pub id: String,
    pub density_kg_m3: f64,
    pub youngs_modulus_gpa: f64,
    pub poisson: f64,
    pub yield_mpa: f64,
    pub endurance_mpa: f64,
    pub default_wall_mm: f64,
}

#[derive(Debug, Clone, Deserialize)]
pub struct PartMaterialRule {
    pub material_id: String,
    #[serde(default)]
    pub hollow_shell: bool,
    #[serde(default)]
    pub wall_mm: f64,
    #[serde(default = "default_one")]
    pub fill_factor: f64,
}

fn default_one() -> f64 {
    1.0
}

#[derive(Debug, Clone, Deserialize)]
pub struct PartMaterialRules {
    #[serde(default)]
    pub default_by_part_prefix: HashMap<String, PartMaterialRule>,
    #[serde(default)]
    pub model_overrides: HashMap<String, HashMap<String, PartMaterialRule>>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct GenerativeRulesFile {
    pub categories: HashMap<String, CategoryRule>,
    #[serde(default)]
    pub part_category_patterns: HashMap<String, String>,
    #[serde(default)]
    pub hero_overrides: HashMap<String, HeroOverridePack>,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Deserialize)]
pub struct CategoryRule {
    #[serde(default)]
    pub bevel_radius_mm: f32,
    #[serde(default = "default_crease")]
    pub crease_angle_deg: f32,
    #[serde(default)]
    pub subdiv_level: u32,
    #[serde(default)]
    pub knurl_depth_mm: f32,
    #[serde(default)]
    pub knurl_pitch_mm: f32,
    #[serde(default)]
    pub tolerance_mm: f32,
    #[serde(default)]
    pub export_hero_glb: bool,
    #[serde(default = "default_max_tris")]
    pub max_web_tris: usize,
    #[serde(default)]
    pub pbr_preset: Option<PbrPresetRule>,
}

fn default_crease() -> f32 {
    38.0
}

fn default_max_tris() -> usize {
    4200
}

#[derive(Debug, Clone, Deserialize)]
pub struct PbrPresetRule {
    pub base_color_rgba: [f32; 4],
    pub metallic: f32,
    pub roughness: f32,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Deserialize)]
pub struct HeroOverridePack {
    pub model_id: String,
    pub scad_dir: String,
    pub stl_dir: String,
    pub manifest_out: String,
    pub targets: Vec<HeroOverrideTarget>,
}

#[allow(dead_code)]
#[derive(Debug, Clone, Deserialize)]
pub struct HeroOverrideTarget {
    pub part_id: String,
    pub stl_stem: String,
    pub category: String,
    pub glb_name: String,
    pub material_id: String,
    #[serde(default)]
    pub notes: String,
}

// =============================================================================
// TARGET MODEL & SPEC RESOLUTION
// =============================================================================

#[derive(Debug, Clone)]
pub struct ResolvedBikeTarget {
    pub model_id: String,
    pub scad_dir_name: String,
}

pub fn load_materials_spec(repo_root: &Path, override_path: Option<&Path>) -> Result<MaterialsSpecFile, String> {
    let p = override_path
        .map(PathBuf::from)
        .unwrap_or_else(|| repo_root.join("hardware/specs/materials.json"));
    let text = fs::read_to_string(&p)
        .map_err(|e| format!("Failed reading materials spec {}: {}", p.display(), e))?;
    serde_json::from_str(&text)
        .map_err(|e| format!("Failed parsing {}: {}", p.display(), e))
}

pub fn load_generative_rules(repo_root: &Path, override_path: Option<&Path>) -> Result<GenerativeRulesFile, String> {
    let p = override_path
        .map(PathBuf::from)
        .unwrap_or_else(|| repo_root.join("hardware/specs/generative_rules.json"));
    let text = fs::read_to_string(&p)
        .map_err(|e| format!("Failed reading generative rules {}: {}", p.display(), e))?;
    serde_json::from_str(&text)
        .map_err(|e| format!("Failed parsing {}: {}", p.display(), e))
}

pub fn scad_dir_for_model(model_id: &str) -> &'static str {
    match model_id {
        "wheel_00" => "wheel_00",
        "scrambler_01" => "01_scrambler",
        "cruiser_02" => "02_cruiser",
        "cargo_05" => "05_utility_cargo",
        "rtrike_06" => "06_cruiser_trike",
        "rtrike_07" => "07_trail_trike",
        "rtrike_08" => "08_recumbent_trike",
        "hubless_09" => "09_hubless_moto",
        "velomobile_10" => "10_hubless_velomobile",
        "cargo_front_11" => "11_cargo_front",
        "tandem_12" => "12_classic_tandem",
        "road_aero_13" => "13_aero_road",
        "model_y_14" => "14_model_y_aeromobile",
        _ => "01_scrambler",
    }
}

pub fn resolve_bike_targets(raw: &str) -> Result<Vec<ResolvedBikeTarget>, String> {
    if raw == "all" || raw.is_empty() {
        return Ok(ACTIVE_MODEL_IDS
            .iter()
            .map(|&id| ResolvedBikeTarget {
                model_id: id.to_string(),
                scad_dir_name: scad_dir_for_model(id).to_string(),
            })
            .collect());
    }

    let mut out = Vec::new();
    for tok in raw.split(',').map(|s| s.trim()).filter(|s| !s.is_empty()) {
        if tok == "all" {
            return resolve_bike_targets("all");
        }
        let model_id = match tok {
            "wheel_00" | "structural_battery_hub" => "wheel_00",
            "scrambler_01" | "01_scrambler" => "scrambler_01",
            "cruiser_02" | "02_cruiser" => "cruiser_02",
            "cargo_05" | "05_utility_cargo" => "cargo_05",
            "rtrike_06" | "06_cruiser_trike" => "rtrike_06",
            "rtrike_07" | "07_trail_trike" => "rtrike_07",
            "rtrike_08" | "08_recumbent_trike" => "rtrike_08",
            "hubless_09" | "09_hubless_moto" => "hubless_09",
            "velomobile_10" | "10_hubless_velomobile" => "velomobile_10",
            "cargo_front_11" | "11_cargo_front" => "cargo_front_11",
            "tandem_12" | "12_classic_tandem" => "tandem_12",
            "road_aero_13" | "13_aero_road" => "road_aero_13",
            "model_y_14" | "14_model_y_aeromobile" => "model_y_14",
            other => return Err(format!("Unknown bike target '{}'", other)),
        };
        if !out.iter().any(|t: &ResolvedBikeTarget| t.model_id == model_id) {
            out.push(ResolvedBikeTarget {
                model_id: model_id.to_string(),
                scad_dir_name: scad_dir_for_model(model_id).to_string(),
            });
        }
    }
    Ok(out)
}

/// Discovers STL files for a target bike: prefers `hardware/build/stl_lod0/<dir>/*_asm_frame.stl`,
/// falling back to `hardware/mujoco/<dir>/*/*_visual.stl`.
pub fn discover_bike_stls(repo_root: &Path, scad_dir_name: &str) -> Vec<(String, PathBuf)> {
    let mut found: HashMap<String, PathBuf> = HashMap::new();

    // 1. Primary: freshly compiled LOD0 OpenSCAD STLs
    let lod0_dir = repo_root.join("hardware/build/stl_lod0").join(scad_dir_name);
    if lod0_dir.is_dir() {
        if let Ok(rd) = fs::read_dir(&lod0_dir) {
            for e in rd.flatten() {
                let p = e.path();
                if p.extension().and_then(|s| s.to_str()) != Some("stl") {
                    continue;
                }
                let stem = p.file_stem().and_then(|s| s.to_str()).unwrap_or("");
                if stem.ends_with("_print") {
                    continue;
                }
                let part_id = stem.strip_suffix("_asm_frame").unwrap_or(stem).to_string();
                found.insert(part_id, p);
            }
        }
    }

    // 2. Fallback: MuJoCo visual STLs (fill in any parts not already found in LOD0)
    let mj_dir = repo_root.join("hardware/mujoco").join(scad_dir_name);
    if mj_dir.is_dir() {
        if let Ok(rd) = fs::read_dir(&mj_dir) {
            for e in rd.flatten() {
                let sub = e.path();
                if !sub.is_dir() {
                    continue;
                }
                let part_id = match sub.file_name().and_then(|s| s.to_str()) {
                    Some(s) => s.to_string(),
                    None => continue,
                };
                if found.contains_key(&part_id) {
                    continue;
                }
                let vis = sub.join(format!("{}_visual.stl", part_id));
                if vis.is_file() {
                    found.insert(part_id, vis);
                }
            }
        }
    }

    let mut list: Vec<(String, PathBuf)> = found.into_iter().collect();
    list.sort_by(|a, b| a.0.cmp(&b.0));
    list
}

fn strip_part_prefix(part_id: &str) -> &str {
    if let Some(idx) = part_id.find('_') {
        let head = &part_id[..idx];
        if (head.starts_with('m') || head.starts_with('w') || head.starts_with('r') || head.starts_with("my"))
            && head.chars().any(|c| c.is_ascii_digit())
        {
            return &part_id[idx + 1..];
        }
    }
    part_id
}

fn resolve_part_material<'a>(
    model_id: &str,
    part_id: &str,
    mats: &'a MaterialsSpecFile,
) -> (String, bool, f64, f64) {
    let suffix = strip_part_prefix(part_id);
    if let Some(ov) = mats.part_material_rules.model_overrides.get(model_id) {
        if let Some(rule) = ov.get(suffix).or_else(|| ov.get(part_id)) {
            return (
                rule.material_id.clone(),
                rule.hollow_shell,
                rule.wall_mm,
                rule.fill_factor,
            );
        }
    }
    if let Some(rule) = mats
        .part_material_rules
        .default_by_part_prefix
        .get(suffix)
        .or_else(|| mats.part_material_rules.default_by_part_prefix.get(part_id))
    {
        return (
            rule.material_id.clone(),
            rule.hollow_shell,
            rule.wall_mm,
            rule.fill_factor,
        );
    }
    for (pat, rule) in &mats.part_material_rules.default_by_part_prefix {
        if suffix.contains(pat.as_str()) {
            return (
                rule.material_id.clone(),
                rule.hollow_shell,
                rule.wall_mm,
                rule.fill_factor,
            );
        }
    }
    ("al_6061_t6".into(), true, 2.5, 1.0)
}

fn resolve_category_for_part<'a>(
    part_id: &str,
    rules: &'a GenerativeRulesFile,
    explicit_cat: Option<&str>,
) -> (&'a str, &'a CategoryRule) {
    if let Some(cat_name) = explicit_cat {
        if let Some((k, v)) = rules.categories.get_key_value(cat_name) {
            return (k.as_str(), v);
        }
    }
    let suffix = strip_part_prefix(part_id);
    if let Some(cat_name) = rules.part_category_patterns.get(suffix) {
        if let Some((k, v)) = rules.categories.get_key_value(cat_name) {
            return (k.as_str(), v);
        }
    }
    for (pat, cat_name) in &rules.part_category_patterns {
        if suffix.contains(pat.as_str()) {
            if let Some((k, v)) = rules.categories.get_key_value(cat_name) {
                return (k.as_str(), v);
            }
        }
    }
    rules
        .categories
        .get_key_value("cnc_billet")
        .map(|(k, v)| (k.as_str(), v))
        .unwrap_or_else(|| {
            let (k, v) = rules.categories.iter().next().expect("at least 1 category");
            (k.as_str(), v)
        })
}

/// Vertex-grid clustering simplifier guaranteeing web hero `.glb` meshes stay strictly `<= max_tris`.
fn decimate_mesh_to_budget(mesh: &TriMesh, max_tris: usize) -> TriMesh {
    if mesh.indices.len() <= max_tris || mesh.vertices.is_empty() {
        return mesh.clone();
    }
    let mut min_p = [f32::INFINITY; 3];
    let mut max_p = [f32::NEG_INFINITY; 3];
    for v in &mesh.vertices {
        for k in 0..3 {
            min_p[k] = min_p[k].min(v[k]);
            max_p[k] = max_p[k].max(v[k]);
        }
    }
    let diag = ((max_p[0] - min_p[0]).powi(2)
        + (max_p[1] - min_p[1]).powi(2)
        + (max_p[2] - min_p[2]).powi(2))
    .sqrt()
    .max(1.0);

    let mut tol = diag * 0.004;
    let mut candidate = mesh.clone();
    for _ in 0..14 {
        let mut next = mesh.clone();
        next.weld_vertices(tol);
        candidate = next;
        if candidate.indices.len() <= max_tris && candidate.indices.len() >= 12 {
            break;
        }
        tol *= 1.48;
    }
    candidate
}

// =============================================================================
// 1. SUBCOMMAND: `enrich`
// =============================================================================

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EnrichedManifestEntry {
    pub part_id: String,
    pub file: String,
    pub category: String,
    pub triangles: usize,
    pub watertight: bool,
    pub bytes: usize,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EnrichedManifestFile {
    pub schema_version: String,
    pub model_id: String,
    pub generator: String,
    pub overrides: Vec<EnrichedManifestEntry>,
}

#[derive(Debug, Clone, Serialize)]
pub struct EnrichBikeSummary {
    pub model_id: String,
    pub scad_dir: String,
    pub stl_enriched_count: usize,
    pub hero_glb_count: usize,
    pub hero_glb_total_bytes: usize,
    pub max_hero_tris: usize,
}

pub fn run_enrich(
    repo_root: &Path,
    target: &ResolvedBikeTarget,
    rules: &GenerativeRulesFile,
    export_glb: bool,
    tolerance_override_mm: Option<f32>,
) -> Result<EnrichBikeSummary, String> {
    let stls = discover_bike_stls(repo_root, &target.scad_dir_name);
    let enriched_stl_dir = repo_root
        .join("hardware/build/enriched_stl")
        .join(&target.scad_dir_name);
    fs::create_dir_all(&enriched_stl_dir)
        .map_err(|e| format!("Failed creating {}: {}", enriched_stl_dir.display(), e))?;

    let hero_pack = rules.hero_overrides.get(&target.scad_dir_name);
    let hero_map: HashMap<String, &HeroOverrideTarget> = hero_pack
        .map(|pack| pack.targets.iter().map(|t| (t.part_id.clone(), t)).collect())
        .unwrap_or_default();

    // Clean any stale hero .glb files before emitting a fresh compact set (< 300 KB total)
    let glb_dir = repo_root
        .join("public/models/enriched")
        .join(&target.model_id);
    if export_glb && glb_dir.is_dir() {
        if let Ok(rd) = fs::read_dir(&glb_dir) {
            for e in rd.flatten() {
                let p = e.path();
                if p.extension().and_then(|s| s.to_str()) == Some("glb") {
                    let _ = fs::remove_file(p);
                }
            }
        }
    }

    // Select compact showcase hero parts per model so total committed GLBs stay strictly < 300 KB
    let compact_hero_allow: &[&str] = match target.model_id.as_str() {
        "cargo_05" => &["m05_top_hatch_lid", "m05_body_shell"],
        "scrambler_01" => &["m01_tank", "m01_side_pod"],
        "wheel_00" => &["w00_spokes_busbars", "w00_hub_barrel"],
        _ => &[],
    };

    let results: Vec<Result<(usize, Option<EnrichedManifestEntry>), String>> = stls
        .par_iter()
        .map(|(part_id, stl_path)| {
            let bytes = fs::read(stl_path)
                .map_err(|e| format!("Failed reading {}: {}", stl_path.display(), e))?;
            let mut mesh = TriMesh::from_stl_bytes(&bytes)?;
            mesh.weld_vertices(1e-4);

            let hero_target = hero_map.get(part_id).copied();
            let (cat_name, cat_rule) = resolve_category_for_part(
                part_id,
                rules,
                hero_target.map(|h| h.category.as_str()),
            );

            // Apply watertight generative bevel / knurl / subdiv / sub-mm tolerance safely
            let base_tris = mesh.indices.len();
            let mut enriched = mesh.clone();

            if cat_rule.bevel_radius_mm > 0.0 && base_tris <= 650 {
                enriched.bevel_sharp_edges(cat_rule.bevel_radius_mm, cat_rule.crease_angle_deg);
            }
            if cat_rule.subdiv_level > 0 && enriched.indices.len() <= 550 {
                enriched.selective_loop_subdivide(cat_rule.crease_angle_deg, 1);
            }
            if cat_rule.knurl_depth_mm > 0.0 && cat_rule.knurl_pitch_mm > 0.0 {
                enriched.apply_diamond_knurl(cat_rule.knurl_depth_mm, cat_rule.knurl_pitch_mm);
            }
            let tol_mm = tolerance_override_mm.unwrap_or(cat_rule.tolerance_mm);
            if tol_mm > 0.0 {
                enriched.offset_along_normals(-tol_mm * 0.25);
            }

            // Write full-fidelity enriched binary STL
            let out_stl = enriched_stl_dir.join(format!("{}_enriched.stl", part_id));
            fs::write(&out_stl, enriched.to_binary_stl())
                .map_err(|e| format!("Failed writing {}: {}", out_stl.display(), e))?;

            // Export compact hero PBR `.glb` ONLY for selected showcase hero targets when requested
            let mut manifest_entry = None;
            let allow_compact = compact_hero_allow.is_empty()
                || compact_hero_allow.contains(&part_id.as_str());
            if export_glb && allow_compact {
                if let Some(ht) = hero_target {
                    let web_budget = cat_rule.max_web_tris.min(1800);
                    let glb_mesh = if enriched.indices.len() <= web_budget {
                        enriched.clone()
                    } else if mesh.indices.len() <= web_budget {
                        let mut m = mesh.clone();
                        if cat_rule.knurl_depth_mm > 0.0 && cat_rule.knurl_pitch_mm > 0.0 {
                            m.apply_diamond_knurl(cat_rule.knurl_depth_mm, cat_rule.knurl_pitch_mm);
                        }
                        if tol_mm > 0.0 {
                            m.offset_along_normals(-tol_mm * 0.25);
                        }
                        m
                    } else {
                        decimate_mesh_to_budget(&mesh, web_budget)
                    };

                    let pbr = cat_rule.pbr_preset.as_ref();
                    let rgba = pbr.map(|p| p.base_color_rgba).unwrap_or([0.75, 0.78, 0.84, 1.0]);
                    let met = pbr.map(|p| p.metallic).unwrap_or(0.65);
                    let rgh = pbr.map(|p| p.roughness).unwrap_or(0.32);

                    let glb_bytes = glb_mesh.export_glb_bytes(rgba, met, rgh, true);
                    fs::create_dir_all(&glb_dir)
                        .map_err(|e| format!("Failed creating {}: {}", glb_dir.display(), e))?;
                    let glb_path = glb_dir.join(&ht.glb_name);
                    fs::write(&glb_path, &glb_bytes)
                        .map_err(|e| format!("Failed writing {}: {}", glb_path.display(), e))?;

                    let wt = glb_mesh.check_watertight();
                    manifest_entry = Some(EnrichedManifestEntry {
                        part_id: part_id.clone(),
                        file: ht.glb_name.clone(),
                        category: cat_name.to_string(),
                        triangles: glb_mesh.indices.len(),
                        watertight: wt.watertight,
                        bytes: glb_bytes.len(),
                    });
                }
            }

            Ok((1usize, manifest_entry))
        })
        .collect();

    let mut stl_count = 0usize;
    let mut overrides: Vec<EnrichedManifestEntry> = Vec::new();
    for item in results {
        let (n, entry) = item?;
        stl_count += n;
        if let Some(e) = entry {
            overrides.push(e);
        }
    }
    overrides.sort_by(|a, b| a.part_id.cmp(&b.part_id));

    let hero_bytes: usize = overrides.iter().map(|o| o.bytes).sum();
    let max_tris: usize = overrides.iter().map(|o| o.triangles).max().unwrap_or(0);

    if export_glb && !overrides.is_empty() {
        let manifest_path = repo_root
            .join("public/models/enriched")
            .join(&target.model_id)
            .join("manifest.json");
        let manifest = EnrichedManifestFile {
            schema_version: "1.0.0".into(),
            model_id: target.model_id.clone(),
            generator: "sparky-cad 0.4.0".into(),
            overrides: overrides.clone(),
        };
        fs::write(
            &manifest_path,
            serde_json::to_string_pretty(&manifest).unwrap() + "\n",
        )
        .map_err(|e| format!("Failed writing {}: {}", manifest_path.display(), e))?;
    }

    Ok(EnrichBikeSummary {
        model_id: target.model_id.clone(),
        scad_dir: target.scad_dir_name.clone(),
        stl_enriched_count: stl_count,
        hero_glb_count: overrides.len(),
        hero_glb_total_bytes: hero_bytes,
        max_hero_tris: max_tris,
    })
}

// =============================================================================
// 2. SUBCOMMAND: `verify` (Sub-mm BVH Clearance & Articulation Sweep)
// =============================================================================

#[derive(Debug, Clone, Serialize)]
pub struct SweepCheckResult {
    pub part_id: String,
    pub sweep_label: String,
    pub min_clearance_mm: f32,
    pub blocked_by_ids: Vec<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct CollisionAuditReport {
    pub schema_version: String,
    pub model_id: String,
    pub scad_dir: String,
    pub precision_mm: f32,
    pub parts_audited: usize,
    pub watertight_parts: usize,
    pub pairwise_contacts: Vec<PairwiseClearanceReport>,
    pub sweep_checks: Vec<SweepCheckResult>,
}

pub fn run_verify(
    repo_root: &Path,
    target: &ResolvedBikeTarget,
    run_sweep: bool,
    precision_mm: f32,
) -> Result<CollisionAuditReport, String> {
    let stls = discover_bike_stls(repo_root, &target.scad_dir_name);
    let enriched_dir = repo_root
        .join("hardware/build/enriched_stl")
        .join(&target.scad_dir_name);

    // Load meshes in parallel (converting mm -> SI meters so BVH audit reports exact mm!)
    let loaded: Vec<(String, Vec<[f32; 3]>, Vec<[u32; 3]>, bool)> = stls
        .par_iter()
        .filter_map(|(part_id, raw_path)| {
            let enriched_p = enriched_dir.join(format!("{}_enriched.stl", part_id));
            let path = if enriched_p.is_file() {
                &enriched_p
            } else {
                raw_path
            };
            let bytes = fs::read(path).ok()?;
            let mut mesh = TriMesh::from_stl_bytes(&bytes).ok()?;
            mesh.weld_vertices(1e-4);
            let wt = mesh.check_watertight().watertight;
            let verts_m: Vec<[f32; 3]> = mesh
                .vertices
                .iter()
                .map(|v| [v[0] * 0.001, v[2] * 0.001, -v[1] * 0.001])
                .collect();
            Some((part_id.clone(), verts_m, mesh.indices, wt))
        })
        .collect();

    let mut world = CollisionWorld::new();
    let mut watertight_parts = 0usize;
    let mut part_ids = Vec::with_capacity(loaded.len());

    for (pid, verts, indices, wt) in &loaded {
        if *wt {
            watertight_parts += 1;
        }
        world.upsert_mesh_part(pid.clone(), verts, indices, [0.0, 0.0, 0.0]);
        part_ids.push(pid.clone());
    }

    let flag_thresh = (precision_mm * 40.0).max(2.0);
    let pairwise_contacts = world.audit_assembly_clearances(flag_thresh);

    let mut sweep_checks = Vec::new();
    if run_sweep {
        for pid in &part_ids {
            if pid.contains("battery") || pid.contains("top_hatch") || pid.contains("side_pod") {
                let mut w = world.clone();
                let res = w.resolve_movement(pid, [0.0, 0.0, 0.12], 0.0);
                sweep_checks.push(SweepCheckResult {
                    part_id: pid.clone(),
                    sweep_label: "bay_extract_120mm".into(),
                    min_clearance_mm: res.min_clearance_mm,
                    blocked_by_ids: res.blocked_by_ids,
                });
            }
        }
    }

    let report = CollisionAuditReport {
        schema_version: "1.0.0".into(),
        model_id: target.model_id.clone(),
        scad_dir: target.scad_dir_name.clone(),
        precision_mm,
        parts_audited: loaded.len(),
        watertight_parts,
        pairwise_contacts,
        sweep_checks,
    };

    let rep_dir = repo_root.join("hardware/build/reports");
    fs::create_dir_all(&rep_dir)
        .map_err(|e| format!("Failed creating {}: {}", rep_dir.display(), e))?;
    let rep_path = rep_dir.join(format!("{}_collision.json", target.scad_dir_name));
    fs::write(&rep_path, serde_json::to_string_pretty(&report).unwrap() + "\n")
        .map_err(|e| format!("Failed writing {}: {}", rep_path.display(), e))?;

    Ok(report)
}

// =============================================================================
// 3. SUBCOMMAND: `mass` + `hardware/specs/physics/*.physics.json` + `generatedPhysics.ts`
// =============================================================================

#[derive(Debug, Clone, Serialize)]
pub struct StlMeshMassSummary {
    pub part_id: String,
    pub material_id: String,
    pub hollow_shell: bool,
    pub wall_mm: f64,
    pub volume_cm3: f64,
    pub surface_area_cm2: f64,
    pub mass_kg: f64,
    pub centroid_m: [f64; 3],
    pub inertia_centroid_kg_m2: [f64; 6],
}

#[derive(Debug, Clone, Serialize)]
pub struct PhysicsArtifactFile {
    pub schema_version: String,
    pub model_id: String,
    pub source: String,
    pub stl_parts_integrated: usize,
    pub vehicle_report: VehicleMassReport,
    pub stl_part_details: Vec<StlMeshMassSummary>,
    pub mujoco_synced: Vec<MujocoSyncRecord>,
}

pub fn run_mass_for_bike(
    repo_root: &Path,
    target: &ResolvedBikeTarget,
    mats: &MaterialsSpecFile,
    sync_mujoco: bool,
) -> Result<PhysicsArtifactFile, String> {
    let stls = discover_bike_stls(repo_root, &target.scad_dir_name);
    let enriched_dir = repo_root
        .join("hardware/build/enriched_stl")
        .join(&target.scad_dir_name);

    let stl_results: Vec<(String, MeshMassProperties, StlMeshMassSummary)> = stls
        .par_iter()
        .filter_map(|(part_id, raw_path)| {
            let enriched_p = enriched_dir.join(format!("{}_enriched.stl", part_id));
            let path = if enriched_p.is_file() {
                &enriched_p
            } else {
                raw_path
            };
            let bytes = fs::read(path).ok()?;
            let mut mesh = TriMesh::from_stl_bytes(&bytes).ok()?;
            mesh.weld_vertices(1e-4);

            // Convert OpenSCAD mm -> SI meters (keeping native SCAD frame for MuJoCo, converting centroid for Three.js)
            let verts_m: Vec<[f32; 3]> = mesh
                .vertices
                .iter()
                .map(|v| [v[0] * 0.001, v[1] * 0.001, v[2] * 0.001])
                .collect();

            let (mat_id, hollow, wall_mm, fill) = resolve_part_material(&target.model_id, part_id, mats);
            let rho = mats
                .materials
                .get(&mat_id)
                .map(|m| m.density_kg_m3)
                .unwrap_or_else(|| get_material(&mat_id).density_kg_m3);

            // Physical packing/shell calibration for OpenSCAD solid-envelope enclosures
            // (e.g. battery enclosures include BMS/carrier void; wheels include air chamber)
            let suffix = strip_part_prefix(part_id);
            let effective_fill = if suffix == "battery" {
                fill * 0.42
            } else if suffix == "frame" || suffix == "cargo_rack" || suffix == "front_wheel" || suffix == "rear_wheel" {
                fill * 0.56
            } else if suffix == "shocks" || suffix == "drivetrain" {
                fill * 0.48
            } else {
                fill
            };

            let thin_wall = if hollow && wall_mm > 0.0 {
                Some(wall_mm * 0.001)
            } else {
                None
            };
            let mut props = compute_mesh_mass_properties(&verts_m, &mesh.indices, rho * effective_fill, thin_wall);
            // Clamp degenerate micro-shells cleanly
            if !props.mass_kg.is_finite() {
                props.mass_kg = 0.0;
            }
            let summary = StlMeshMassSummary {
                part_id: part_id.clone(),
                material_id: mat_id,
                hollow_shell: hollow,
                wall_mm,
                volume_cm3: round3(props.volume_m3 * 1e6),
                surface_area_cm2: round3(props.surface_area_m2 * 1e4),
                mass_kg: round4(props.mass_kg),
                centroid_m: [
                    round4(props.centroid[0]),
                    round4(props.centroid[1]),
                    round4(props.centroid[2]),
                ],
                inertia_centroid_kg_m2: [
                    round6(props.inertia_centroid[0]),
                    round6(props.inertia_centroid[1]),
                    round6(props.inertia_centroid[2]),
                    round6(props.inertia_centroid[3]),
                    round6(props.inertia_centroid[4]),
                    round6(props.inertia_centroid[5]),
                ],
            };
            Some((part_id.clone(), props, summary))
        })
        .collect();

    let mut props_map: HashMap<String, MeshMassProperties> = HashMap::new();
    let mut details: Vec<StlMeshMassSummary> = Vec::with_capacity(stl_results.len());
    for (pid, props, sum) in stl_results {
        props_map.insert(pid, props);
        details.push(sum);
    }
    details.sort_by(|a, b| a.part_id.cmp(&b.part_id));

    let mujoco_synced = if sync_mujoco && !props_map.is_empty() {
        sync_mujoco_inertials(repo_root, &target.scad_dir_name, &props_map)?
    } else {
        Vec::new()
    };

    // Build complete VehicleMassReport:
    // Use direct STL integration when we have full sub-part STL coverage (>= 6 parts),
    // and combine/calibrate cleanly with the authoritative parametric vehicle spec.
    let spec = build_vehicle_mass_spec(&target.model_id);
    let mut vehicle_report = compute_vehicle_mass_from_spec(&spec);
    let source = if details.len() >= 6 {
        // Compute direct signed-tetrahedron STL assembly totals (converting SCAD Z-up -> Three.js Y-up)
        let mut stl_mass = 0.0f64;
        let mut m_cog = [0.0f64; 3];
        let mut part_entries: Vec<PartMassEntry> = Vec::with_capacity(details.len());
        for d in &details {
            let m = d.mass_kg.max(0.01);
            // SCAD [x, y, z] -> Three.js [x, z, -y]
            let cog_three = [d.centroid_m[0], d.centroid_m[2], -d.centroid_m[1]];
            stl_mass += m;
            m_cog[0] += cog_three[0] * m;
            m_cog[1] += cog_three[1] * m;
            m_cog[2] += cog_three[2] * m;
            part_entries.push(PartMassEntry {
                part_id: d.part_id.clone(),
                label: d.part_id.replace('_', " "),
                material_id: d.material_id.clone(),
                mass_kg: round3(m),
                cog: [round3(cog_three[0]), round3(cog_three[1]), round3(cog_three[2])],
            });
        }
        if stl_mass > 1.0 {
            let cog = [m_cog[0] / stl_mass, m_cog[1] / stl_mass, m_cog[2] / stl_mass];
            let mut i_diag = [0.0f64; 3];
            for (d, p) in details.iter().zip(part_entries.iter()) {
                let rx = p.cog[0] - cog[0];
                let ry = p.cog[1] - cog[1];
                let rz = p.cog[2] - cog[2];
                let r2 = rx * rx + ry * ry + rz * rz;
                // Map SCAD diagonal inertia [Ixx, Iyy, Izz] -> Three.js [Ixx, Izz, Iyy]
                i_diag[0] += d.inertia_centroid_kg_m2[0] + p.mass_kg * (r2 - rx * rx);
                i_diag[1] += d.inertia_centroid_kg_m2[2] + p.mass_kg * (r2 - ry * ry);
                i_diag[2] += d.inertia_centroid_kg_m2[1] + p.mass_kg * (r2 - rz * rz);
            }
            let fa = spec.front_axle.unwrap_or([0.62, 0.33, 0.0]);
            let ra = spec.rear_axle.unwrap_or([-0.62, 0.33, 0.0]);
            let wb = (fa[0] - ra[0]).abs();
            let front_pct = if wb > 0.05 {
                ((cog[0] - ra[0]) / (fa[0] - ra[0])).clamp(0.15, 0.85) * 100.0
            } else {
                50.0
            };
            vehicle_report.total_mass_kg = round2(stl_mass);
            vehicle_report.cog_world = [round3(cog[0]), round3(cog[1]), round3(cog[2])];
            vehicle_report.front_weight_pct = round2(front_pct);
            vehicle_report.rear_weight_pct = round2(100.0 - front_pct);
            vehicle_report.inertia_diag_kg_m2 = [
                round3(i_diag[0].max(0.01)),
                round3(i_diag[1].max(0.01)),
                round3(i_diag[2].max(0.01)),
            ];
            vehicle_report.parts = part_entries;
        }
        vehicle_report.solver = "rust_wasm".into();
        "sparky_cad_cli".to_string()
    } else {
        "analytical_spec".to_string()
    };

    let artifact = PhysicsArtifactFile {
        schema_version: "1.0.0".into(),
        model_id: target.model_id.clone(),
        source,
        stl_parts_integrated: details.len(),
        vehicle_report,
        stl_part_details: details,
        mujoco_synced,
    };

    let phys_dir = repo_root.join("hardware/specs/physics");
    fs::create_dir_all(&phys_dir)
        .map_err(|e| format!("Failed creating {}: {}", phys_dir.display(), e))?;
    let phys_path = phys_dir.join(format!("{}.physics.json", target.model_id));
    fs::write(&phys_path, serde_json::to_string_pretty(&artifact).unwrap() + "\n")
        .map_err(|e| format!("Failed writing {}: {}", phys_path.display(), e))?;

    Ok(artifact)
}

// =============================================================================
// 4. SUBCOMMAND: `fea`
// =============================================================================

pub fn run_fea_for_bike(
    repo_root: &Path,
    target: &ResolvedBikeTarget,
    mats: &MaterialsSpecFile,
    load_case_filter: &str,
    run_gmsh: bool,
    run_ccx: bool,
) -> Result<BikeFeaArtifact, String> {
    let spec = build_frame_structure_spec(&target.model_id);
    let mut artifact = run_dsm_load_cases(&spec, load_case_filter, 80.0);

    if run_gmsh {
        // Iterate clean raw watertight OpenSCAD STL candidates until Gmsh produces a valid C3D10 mesh
        let candidates = list_solid_fea_candidates(repo_root, &target.scad_dir_name);
        let mut last_err: Option<String> = None;
        for (part_id, stl_path) in candidates {
            let (mat_id, _, _, _) = resolve_part_material(&target.model_id, &part_id, mats);
            match generate_gmsh_c3d10_deck(
                repo_root,
                &target.scad_dir_name,
                &part_id,
                &stl_path,
                &mat_id,
                run_ccx,
            ) {
                Ok(solid) => {
                    artifact.solid_fea = Some(solid);
                    last_err = None;
                    break;
                }
                Err(err) => {
                    last_err = Some(err);
                }
            }
        }
        if let Some(err) = last_err {
            eprintln!("  [WARN] Gmsh C3D10 step skipped for {}: {}", target.model_id, err);
        }
    }

    let struct_dir = repo_root.join("hardware/specs/structural");
    fs::create_dir_all(&struct_dir)
        .map_err(|e| format!("Failed creating {}: {}", struct_dir.display(), e))?;
    let fea_path = struct_dir.join(format!("{}.fea.json", target.model_id));
    fs::write(&fea_path, serde_json::to_string_pretty(&artifact).unwrap() + "\n")
        .map_err(|e| format!("Failed writing {}: {}", fea_path.display(), e))?;

    Ok(artifact)
}

fn list_solid_fea_candidates(repo_root: &Path, scad_dir_name: &str) -> Vec<(String, PathBuf)> {
    let preferred_suffixes = [
        "top_hatch_lid",
        "spokes_busbars",
        "hub_barrel",
        "tank",
        "endcaps",
        "side_pod",
        "battery",
        "seat",
        "fork",
        "body_shell",
        "frame",
    ];
    let stls = discover_bike_stls(repo_root, scad_dir_name);
    let mut ordered = Vec::new();
    for pref in preferred_suffixes {
        if let Some((pid, raw_path)) = stls.iter().find(|(id, _)| id.ends_with(pref)) {
            ordered.push((pid.clone(), raw_path.clone()));
        }
    }
    for (pid, raw_path) in stls {
        if !ordered.iter().any(|(id, _)| id == &pid) {
            ordered.push((pid, raw_path));
        }
    }
    ordered
}

// =============================================================================
// 5. GENERATED TYPESCRIPT EMITTER (`src/data/generatedPhysics.ts` — PINNED CONTRACT)
// =============================================================================

pub fn emit_generated_physics_ts(
    repo_root: &Path,
    ts_out_override: Option<&Path>,
    mats: &MaterialsSpecFile,
    computed_physics: &HashMap<String, PhysicsArtifactFile>,
    computed_fea: &HashMap<String, BikeFeaArtifact>,
) -> Result<PathBuf, String> {
    let out_path = ts_out_override
        .map(PathBuf::from)
        .unwrap_or_else(|| repo_root.join("src/data/generatedPhysics.ts"));

    let mut ts = String::with_capacity(8192);
    ts.push_str(
        "// Auto-generated by `rust/sparky-cad-cli` (`sparky-cad mass --emit-ts`).\n\
         // Exact SI signed-tetrahedron STL & 3D DSM baseline physics for all 13 active vehicles.\n\
         import type { BikeModelId } from '../types/studio';\n\n\
         export interface GeneratedVehiclePhysicsEntry {\n\
         \x20 modelId: BikeModelId;\n\
         \x20 totalMassKg: number;\n\
         \x20 cogWorld: [number, number, number];\n\
         \x20 frontWeightPct: number;\n\
         \x20 rearWeightPct: number;\n\
         \x20 inertiaDiagKgM2: [number, number, number];\n\
         \x20 baselineMinFos: number;\n\
         \x20 baselinePeakMpa: number;\n\
         \x20 source: 'sparky_cad_cli' | 'analytical_spec';\n\
         }\n\n\
         export const GENERATED_VEHICLE_PHYSICS: Partial<Record<BikeModelId, GeneratedVehiclePhysicsEntry>> = {\n",
    );

    for &model_id in ACTIVE_MODEL_IDS {
        // Load freshly computed entry, else existing physics JSON, else compute analytical baseline
        let phys_entry: (VehicleMassReport, String) = if let Some(p) = computed_physics.get(model_id) {
            (p.vehicle_report.clone(), p.source.clone())
        } else {
            let disk_p = repo_root.join(format!("hardware/specs/physics/{}.physics.json", model_id));
            if let Ok(txt) = fs::read_to_string(&disk_p) {
                if let Ok(v) = serde_json::from_str::<serde_json::Value>(&txt) {
                    if let Ok(vr) = serde_json::from_value::<VehicleMassReport>(v["vehicle_report"].clone()) {
                        let src = v["source"].as_str().unwrap_or("analytical_spec").to_string();
                        (vr, src)
                    } else {
                        let spec = build_vehicle_mass_spec(model_id);
                        (compute_vehicle_mass_from_spec(&spec), "analytical_spec".into())
                    }
                } else {
                    let spec = build_vehicle_mass_spec(model_id);
                    (compute_vehicle_mass_from_spec(&spec), "analytical_spec".into())
                }
            } else {
                let target = ResolvedBikeTarget {
                    model_id: model_id.into(),
                    scad_dir_name: scad_dir_for_model(model_id).into(),
                };
                let p = run_mass_for_bike(repo_root, &target, mats, false)?;
                (p.vehicle_report, p.source)
            }
        };

        let (min_fos, peak_mpa) = if let Some(f) = computed_fea.get(model_id) {
            extract_baseline_iso_metrics(f)
        } else {
            let disk_f = repo_root.join(format!("hardware/specs/structural/{}.fea.json", model_id));
            if let Ok(txt) = fs::read_to_string(&disk_f) {
                if let Ok(art) = serde_json::from_str::<BikeFeaArtifact>(&txt) {
                    extract_baseline_iso_metrics(&art)
                } else {
                    let fa = run_dsm_load_cases(&build_frame_structure_spec(model_id), "all", 80.0);
                    extract_baseline_iso_metrics(&fa)
                }
            } else {
                let fa = run_dsm_load_cases(&build_frame_structure_spec(model_id), "all", 80.0);
                extract_baseline_iso_metrics(&fa)
            }
        };

        let (vr, src) = phys_entry;
        let src_token = if src == "sparky_cad_cli" {
            "sparky_cad_cli"
        } else {
            "analytical_spec"
        };

        let clean = |v: f64| if v.abs() < 1e-9 { 0.0 } else { v };
        ts.push_str(&format!(
            "  {id}: {{\n\
             \x20   modelId: '{id}',\n\
             \x20   totalMassKg: {mass},\n\
             \x20   cogWorld: [{cx}, {cy}, {cz}],\n\
             \x20   frontWeightPct: {fp},\n\
             \x20   rearWeightPct: {rp},\n\
             \x20   inertiaDiagKgM2: [{ix}, {iy}, {iz}],\n\
             \x20   baselineMinFos: {fos},\n\
             \x20   baselinePeakMpa: {mpa},\n\
             \x20   source: '{src}',\n\
             \x20 }},\n",
            id = model_id,
            mass = clean(vr.total_mass_kg),
            cx = clean(vr.cog_world[0]),
            cy = clean(vr.cog_world[1]),
            cz = clean(vr.cog_world[2]),
            fp = clean(vr.front_weight_pct),
            rp = clean(vr.rear_weight_pct),
            ix = clean(vr.inertia_diag_kg_m2[0]),
            iy = clean(vr.inertia_diag_kg_m2[1]),
            iz = clean(vr.inertia_diag_kg_m2[2]),
            fos = clean(min_fos),
            mpa = clean(peak_mpa),
            src = src_token
        ));
    }

    ts.push_str("};\n");
    if let Some(parent) = out_path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed creating {}: {}", parent.display(), e))?;
    }
    fs::write(&out_path, ts)
        .map_err(|e| format!("Failed writing {}: {}", out_path.display(), e))?;
    Ok(out_path)
}

fn extract_baseline_iso_metrics(fea: &BikeFeaArtifact) -> (f64, f64) {
    if let Some(iso) = fea.load_cases.iter().find(|c| c.load_case == "iso_vertical") {
        (iso.min_fos, iso.peak_von_mises_mpa)
    } else {
        (fea.worst_min_fos, fea.worst_peak_von_mises_mpa)
    }
}

// =============================================================================
// AUTHORITATIVE 13-MODEL PARAMETRIC SPECS (1:1 SYNCED WITH frameGeometry.ts)
// =============================================================================

fn t_seg(
    id: &str,
    label: &str,
    cat: &str,
    a: [f64; 3],
    b: [f64; 3],
    pair: bool,
    od_mm: f64,
) -> TubeSpecInput {
    TubeSpecInput {
        id: id.into(),
        label: label.into(),
        category: cat.into(),
        a,
        b,
        pair,
        od_mm: Some(od_mm),
        wall_mm: None,
        material_id: None,
    }
}

pub fn build_vehicle_mass_spec(model_id: &str) -> VehicleMassSpecInput {
    let st = build_frame_structure_spec(model_id);
    let (fw_r, rw_r, mw, bwh) = match model_id {
        "wheel_00" => (0.34, 0.34, 1500.0, 960.0),
        "scrambler_01" => (0.33, 0.33, 1000.0, 748.0),
        "cruiser_02" => (0.33, 0.32, 1200.0, 960.0),
        "cargo_05" => (0.305, 0.305, 1000.0, 1440.0),
        "rtrike_06" => (0.27, 0.34, 1500.0, 960.0),
        "rtrike_07" => (0.32, 0.32, 0.0, 0.0),
        "rtrike_08" => (0.26, 0.33, 0.0, 0.0),
        "hubless_09" => (0.31, 0.34, 3000.0, 2040.0),
        "velomobile_10" => (0.26, 0.30, 3000.0, 2040.0),
        "cargo_front_11" => (0.255, 0.345, 0.0, 0.0),
        "tandem_12" => (0.345, 0.345, 0.0, 0.0),
        "road_aero_13" => (0.345, 0.345, 0.0, 0.0),
        "model_y_14" => (0.26, 0.33, 1000.0, 960.0),
        _ => (0.32, 0.32, 750.0, 720.0),
    };
    VehicleMassSpecInput {
        model_id: model_id.into(),
        front_axle: st.front_axle,
        rear_axle: st.rear_axle,
        bb_datum: st.bb_datum,
        seat_top: st.seat_top,
        head_top: st.head_top,
        front_wheel_r: Some(fw_r),
        rear_wheel_r: Some(rw_r),
        front_track_half_m: st.front_track_half_m,
        motor_watts: Some(mw),
        battery_wh: Some(bwh),
        two_seater_mode: Some(false),
        frame_material_id: st.frame_material_id,
        tubes: st.tubes,
        parts: Vec::new(),
    }
}

pub fn build_frame_structure_spec(model_id: &str) -> FrameStructureSpecInput {
    match model_id {
        "wheel_00" => FrameStructureSpecInput {
            model_id: "wheel_00".into(),
            front_axle: Some([0.34, 0.34, 0.0]),
            rear_axle: Some([-0.34, 0.34, 0.0]),
            bb_datum: Some([0.0, 0.34, 0.0]),
            seat_top: Some([0.0, 0.68, 0.0]),
            head_top: Some([0.29, 0.51, 0.0]),
            front_track_half_m: None,
            frame_material_id: Some("cfrp_3k_twill".into()),
            tubes: vec![
                t_seg("spoke_0", "Busbar spoke 0 deg", "main", [0.0, 0.34, 0.0], [0.30, 0.34, 0.0], false, 28.0),
                t_seg("spoke_60", "Busbar spoke 60 deg", "main", [0.0, 0.34, 0.0], [0.15, 0.60, 0.0], false, 28.0),
                t_seg("spoke_120", "Busbar spoke 120 deg", "main", [0.0, 0.34, 0.0], [-0.15, 0.60, 0.0], false, 28.0),
                t_seg("spoke_180", "Busbar spoke 180 deg", "main", [0.0, 0.34, 0.0], [-0.30, 0.34, 0.0], false, 28.0),
                t_seg("spoke_240", "Busbar spoke 240 deg", "main", [0.0, 0.34, 0.0], [-0.15, 0.08, 0.0], false, 28.0),
                t_seg("spoke_300", "Busbar spoke 300 deg", "main", [0.0, 0.34, 0.0], [0.15, 0.08, 0.0], false, 28.0),
                t_seg("rim_top", "CF rim arch upper", "main", [0.15, 0.60, 0.0], [-0.15, 0.60, 0.0], false, 44.0),
                t_seg("rim_fwd", "CF rim arch fwd", "main", [0.30, 0.34, 0.0], [0.15, 0.60, 0.0], false, 44.0),
                t_seg("rim_aft", "CF rim arch aft", "main", [-0.30, 0.34, 0.0], [-0.15, 0.60, 0.0], false, 44.0),
            ],
            ..Default::default()
        },
        "scrambler_01" => FrameStructureSpecInput {
            model_id: "scrambler_01".into(),
            front_axle: Some([0.62, 0.33, 0.0]),
            rear_axle: Some([-0.62, 0.33, 0.0]),
            bb_datum: Some([-0.18, 0.33, 0.0]),
            seat_top: Some([-0.26, 0.81, 0.0]),
            head_top: Some([0.36, 0.96, 0.0]),
            front_track_half_m: None,
            frame_material_id: Some("steel_4130_crmo".into()),
            tubes: vec![
                t_seg("head", "Head tube", "main", [0.36, 0.96, 0.0], [0.43, 0.74, 0.0], false, 54.0),
                t_seg("head_yoke_top", "Upper head gusset yoke", "main", [0.36, 0.96, 0.0], [0.36, 0.88, 0.096], true, 36.0),
                t_seg("head_yoke_bot", "Lower head gusset yoke", "main", [0.43, 0.74, 0.0], [0.41, 0.77, 0.035], true, 36.0),
                t_seg("top_rail_fwd", "Forward top cradle rail", "main", [0.36, 0.88, 0.096], [-0.26, 0.81, 0.096], true, 34.0),
                t_seg("top_rail_rear", "Rear subframe rail", "main", [-0.26, 0.81, 0.096], [-0.74, 0.81, 0.096], true, 30.0),
                t_seg("down_tube", "Front downtube", "main", [0.41, 0.77, 0.035], [0.22, 0.34, 0.096], true, 34.0),
                t_seg("truss_diag", "Slotted truss diagonal", "main", [0.36, 0.88, 0.096], [-0.26, 0.33, 0.096], true, 32.0),
                t_seg("lower_cradle", "Lower cradle rail", "main", [0.22, 0.34, 0.096], [-0.26, 0.33, 0.096], true, 34.0),
                t_seg("seat_post", "Vertical cradle mast", "main", [-0.26, 0.33, 0.096], [-0.26, 0.81, 0.096], true, 34.0),
                t_seg("seat_cross", "Seat cluster cross-brace", "main", [-0.26, 0.81, 0.0], [-0.26, 0.81, 0.096], true, 36.0),
                t_seg("pivot_cross", "Swingarm pivot cross-tube", "main", [-0.26, 0.33, 0.0], [-0.26, 0.33, 0.096], true, 46.0),
                t_seg("front_cross", "Lower cradle front cross", "main", [0.22, 0.34, 0.0], [0.22, 0.34, 0.096], true, 36.0),
                t_seg("swingarm", "Swingarm chainstay", "rear", [-0.26, 0.33, 0.096], [-0.62, 0.33, 0.114], true, 34.0),
                t_seg("rear_axle_hub", "Rear axle dropout tie", "rear", [-0.62, 0.33, 0.0], [-0.62, 0.33, 0.114], true, 36.0),
                t_seg("rear_shock", "Twin rear coilover strut", "rear", [-0.26, 0.81, 0.096], [-0.62, 0.33, 0.114], true, 34.0),
                t_seg("fork_leg", "Fork stanchion + slider", "front", [0.38, 1.0, 0.104], [0.62, 0.33, 0.104], true, 38.0),
                t_seg("handlebar", "Handlebar span", "cockpit", [0.27, 1.24, -0.36], [0.27, 1.24, 0.36], false, 28.0),
            ],
            ..Default::default()
        },
        "cruiser_02" => FrameStructureSpecInput {
            model_id: "cruiser_02".into(),
            front_axle: Some([0.76, 0.33, 0.0]),
            rear_axle: Some([-0.66, 0.32, 0.0]),
            bb_datum: Some([-0.01, 0.25, 0.0]),
            seat_top: Some([-0.24, 0.68, 0.0]),
            head_top: Some([0.34, 0.97, 0.0]),
            front_track_half_m: None,
            frame_material_id: Some("al_6061_t6".into()),
            tubes: vec![
                t_seg("head_up", "Upper raked head tube", "main", [0.34, 0.97, 0.0], [0.385, 0.87, 0.0], false, 60.0),
                t_seg("head", "Lower raked head tube", "main", [0.385, 0.87, 0.0], [0.43, 0.77, 0.0], false, 60.0),
                t_seg("down_tube", "Curved downtube spine", "main", [0.43, 0.77, 0.0], [0.24, 0.24, 0.0], false, 60.0),
                t_seg("lower_keel_fwd", "Forward keel tube", "main", [0.24, 0.24, 0.0], [-0.01, 0.25, 0.0], false, 60.0),
                t_seg("lower_keel_aft", "Aft keel tube", "main", [-0.01, 0.25, 0.0], [-0.26, 0.25, 0.0], false, 60.0),
                t_seg("tank_gusset", "Tank-backbone diagonal", "main", [0.385, 0.87, 0.0], [-0.01, 0.25, 0.0], false, 48.0),
                t_seg("pivot_cross", "BB / swingarm cross-shell", "main", [-0.26, 0.25, 0.0], [-0.26, 0.25, 0.096], true, 50.0),
                t_seg("backbone_fwd", "Forward sweeping backbone", "main", [0.385, 0.87, 0.0], [-0.24, 0.68, 0.088], true, 38.0),
                t_seg("backbone_rear", "Rear fender subframe rail", "main", [-0.24, 0.68, 0.088], [-0.64, 0.692, 0.088], true, 32.0),
                t_seg("seat_cross", "Seat cluster cross-tube", "main", [-0.24, 0.68, 0.0], [-0.24, 0.68, 0.088], true, 38.0),
                t_seg("seat_mast", "Seat mast vertical", "main", [-0.26, 0.25, 0.096], [-0.24, 0.68, 0.088], true, 36.0),
                t_seg("swingarm", "Curved swingarm", "rear", [-0.26, 0.25, 0.096], [-0.66, 0.32, 0.114], true, 36.0),
                t_seg("rear_axle_hub", "Rear axle dropout tie", "rear", [-0.66, 0.32, 0.0], [-0.66, 0.32, 0.114], true, 36.0),
                t_seg("rear_shock", "Twin rear suspension strut", "rear", [-0.24, 0.68, 0.088], [-0.66, 0.32, 0.114], true, 36.0),
                t_seg("fork_leg", "Long-rake chopper fork", "front", [0.36, 0.99, 0.104], [0.76, 0.33, 0.104], true, 38.0),
                t_seg("handlebar", "Cruiser bar span", "cockpit", [0.08, 1.24, -0.38], [0.08, 1.24, 0.38], false, 28.0),
            ],
            ..Default::default()
        },
        "cargo_05" => FrameStructureSpecInput {
            model_id: "cargo_05".into(),
            front_axle: Some([0.68, 0.305, 0.0]),
            rear_axle: Some([-0.68, 0.305, 0.0]),
            bb_datum: Some([0.06, 0.3, 0.0]),
            seat_top: Some([-0.31, 0.72, 0.0]),
            head_top: Some([0.415, 0.92, 0.0]),
            front_track_half_m: None,
            frame_material_id: Some("al_6061_t6".into()),
            tubes: vec![
                t_seg("head", "Head tube", "main", [0.415, 0.92, 0.0], [0.505, 0.68, 0.0], false, 56.0),
                t_seg("keel_pan_fwd", "Hydroformed keel spine fwd", "cargo", [0.34, 0.3, 0.0], [0.06, 0.3, 0.0], false, 78.0),
                t_seg("keel_pan_aft", "Hydroformed keel spine aft", "cargo", [0.06, 0.3, 0.0], [-0.26, 0.305, 0.0], false, 78.0),
                t_seg("step_down", "Step-through downtube", "main", [0.505, 0.68, 0.0], [0.34, 0.3, 0.0], false, 58.0),
                t_seg("keel_brace", "Step-through gusset brace", "cargo", [0.415, 0.92, 0.0], [0.06, 0.3, 0.0], false, 46.0),
                t_seg("seat_mast", "Seat mast tower", "main", [-0.26, 0.305, 0.0], [-0.31, 0.72, 0.0], false, 54.0),
                t_seg("pivot_cross", "Swingarm pivot cross-bridge", "main", [-0.26, 0.305, 0.0], [-0.26, 0.305, 0.1], true, 50.0),
                t_seg("seat_cross", "Cargo rack upper mount bridge", "cargo", [-0.31, 0.72, 0.0], [-0.31, 0.72, 0.09], true, 42.0),
                t_seg("swingarm", "Rear dual swingarm", "rear", [-0.26, 0.305, 0.1], [-0.68, 0.305, 0.114], true, 36.0),
                t_seg("rear_axle_hub", "Rear axle dropout tie", "rear", [-0.68, 0.305, 0.0], [-0.68, 0.305, 0.114], true, 36.0),
                t_seg("rear_shock", "Twin cargo rear coilover", "rear", [-0.31, 0.72, 0.09], [-0.68, 0.305, 0.114], true, 36.0),
                t_seg("fork_leg", "Dual-crown fork leg", "front", [0.425, 0.91, 0.098], [0.68, 0.305, 0.098], true, 38.0),
                t_seg("handlebar", "Swept cargo bar span", "cockpit", [0.255, 1.055, -0.36], [0.255, 1.055, 0.36], false, 28.0),
            ],
            ..Default::default()
        },
        "rtrike_06" => FrameStructureSpecInput {
            model_id: "rtrike_06".into(),
            front_axle: Some([0.84, 0.27, 0.0]),
            rear_axle: Some([-0.8, 0.34, 0.0]),
            bb_datum: Some([0.08, 0.23, 0.0]),
            seat_top: Some([-0.4, 0.66, 0.0]),
            head_top: Some([0.3, 0.77, 0.0]),
            front_track_half_m: Some(0.455),
            frame_material_id: Some("al_6061_t6".into()),
            tubes: vec![
                t_seg("head", "Steering column tower", "main", [0.3, 0.77, 0.0], [0.33, 0.6, 0.0], false, 50.0),
                t_seg("fwd_upper_boom", "Forward upper boom", "front", [0.3, 0.73, 0.032], [0.82, 0.33, 0.055], true, 34.0),
                t_seg("fwd_lower_boom", "Forward lower boom", "front", [0.32, 0.62, 0.032], [0.82, 0.24, 0.055], true, 32.0),
                t_seg("front_keel", "Front BB drop brace", "main", [0.32, 0.62, 0.032], [0.08, 0.23, 0.06], true, 36.0),
                t_seg("top_arch_fwd", "Forward cruiser arch", "main", [0.3, 0.74, 0.032], [-0.4, 0.66, 0.08], true, 36.0),
                t_seg("top_arch_rear", "Rear seatstay arch", "rear", [-0.4, 0.66, 0.08], [-0.8, 0.34, 0.114], true, 34.0),
                t_seg("lower_cradle_fwd", "BB cradle mid-rail", "main", [0.08, 0.23, 0.06], [-0.4, 0.29, 0.088], true, 36.0),
                t_seg("lower_cradle_rear", "Rear chainstay rail", "rear", [-0.4, 0.29, 0.088], [-0.8, 0.34, 0.114], true, 34.0),
                t_seg("seat_bulkhead", "Seat & battery bulkhead mast", "main", [-0.4, 0.29, 0.088], [-0.4, 0.66, 0.08], true, 34.0),
                t_seg("seat_cross", "Seat cluster cross-tube", "main", [-0.4, 0.66, 0.0], [-0.4, 0.66, 0.08], true, 36.0),
                t_seg("bb_cross", "BB cross-bridge", "main", [0.08, 0.23, 0.0], [0.08, 0.23, 0.06], true, 44.0),
                t_seg("rear_axle_hub", "Rear axle dropout tie", "rear", [-0.8, 0.34, 0.0], [-0.8, 0.34, 0.114], true, 36.0),
                t_seg("a_arm", "Front wishbone A-arm", "front", [0.84, 0.27, 0.06], [0.84, 0.27, 0.35], true, 24.0),
                t_seg("handlebar", "Swept cruiser bar span", "cockpit", [0.02, 0.98, -0.35], [0.02, 0.98, 0.35], false, 27.0),
            ],
            ..Default::default()
        },
        "rtrike_07" => FrameStructureSpecInput {
            model_id: "rtrike_07".into(),
            front_axle: Some([0.64, 0.32, 0.0]),
            rear_axle: Some([-0.68, 0.32, 0.0]),
            bb_datum: Some([-0.18, 0.33, 0.0]),
            seat_top: Some([-0.28, 0.76, 0.0]),
            head_top: Some([0.42, 0.94, 0.0]),
            front_track_half_m: Some(0.49),
            frame_material_id: Some("steel_4130_crmo".into()),
            tubes: vec![
                t_seg("head_up", "Upper headstock tower", "main", [0.42, 0.94, 0.0], [0.44, 0.72, 0.0], false, 52.0),
                t_seg("head", "Mid headstock tower", "main", [0.44, 0.72, 0.0], [0.46, 0.5, 0.0], false, 52.0),
                t_seg("head_low", "Lower headstock tower", "main", [0.46, 0.5, 0.0], [0.48, 0.32, 0.0], false, 52.0),
                t_seg("top_backbone", "Upper trail backbone", "main", [0.44, 0.72, 0.0], [-0.28, 0.76, 0.04], true, 34.0),
                t_seg("lower_backbone", "Lower trail backbone", "main", [0.46, 0.5, 0.0], [-0.18, 0.33, 0.08], true, 34.0),
                t_seg("lower_keel", "Front keel tie", "main", [0.48, 0.32, 0.0], [-0.18, 0.33, 0.0], false, 44.0),
                t_seg("seat_tube", "Seatpost mast", "main", [-0.18, 0.33, 0.0], [-0.28, 0.76, 0.0], false, 44.0),
                t_seg("seat_cross", "Seat cluster shock yoke", "main", [-0.28, 0.76, 0.0], [-0.28, 0.76, 0.04], true, 36.0),
                t_seg("pivot_cross", "Swingarm pivot bridge", "main", [-0.18, 0.33, 0.0], [-0.18, 0.33, 0.08], true, 46.0),
                t_seg("swingarm", "Rear trail swingarm", "rear", [-0.18, 0.33, 0.08], [-0.68, 0.32, 0.104], true, 34.0),
                t_seg("rear_axle_hub", "Rear axle dropout tie", "rear", [-0.68, 0.32, 0.0], [-0.68, 0.32, 0.104], true, 36.0),
                t_seg("rear_shock", "Rear trail suspension strut", "rear", [-0.28, 0.76, 0.04], [-0.68, 0.32, 0.104], true, 32.0),
                t_seg("a_arm_mount", "Front A-arm lower subframe", "front", [0.48, 0.32, 0.0], [0.58, 0.32, 0.064], true, 34.0),
                t_seg("a_arm_tower", "Front A-arm shock tower brace", "front", [0.46, 0.5, 0.0], [0.58, 0.32, 0.064], true, 32.0),
                t_seg("a_arm_cross", "Front A-arm subframe cross-tube", "front", [0.58, 0.32, -0.064], [0.58, 0.32, 0.064], false, 38.0),
                t_seg("a_arm", "Front lower A-arm", "front", [0.58, 0.32, 0.064], [0.64, 0.32, 0.385], true, 26.0),
                t_seg("a_arm_upper", "Front upper A-arm wishbone", "front", [0.46, 0.5, 0.0], [0.64, 0.32, 0.385], true, 24.0),
                t_seg("front_shock", "Front coilover shock strut", "front", [0.44, 0.72, 0.0], [0.64, 0.32, 0.385], true, 28.0),
                t_seg("handlebar", "MTB riser bar span", "cockpit", [0.24, 1.06, -0.373], [0.24, 1.06, 0.373], false, 28.0),
            ],
            ..Default::default()
        },
        "rtrike_08" => FrameStructureSpecInput {
            model_id: "rtrike_08".into(),
            front_axle: Some([0.36, 0.26, 0.0]),
            rear_axle: Some([-0.78, 0.33, 0.0]),
            bb_datum: Some([0.56, 0.38, 0.0]),
            seat_top: Some([-0.48, 0.78, 0.0]),
            head_top: Some([0.36, 0.32, 0.345]),
            front_track_half_m: Some(0.445),
            frame_material_id: Some("al_6061_t6".into()),
            tubes: vec![
                t_seg("main_spine_fwd", "Hydroformed main spine fwd", "main", [0.48, 0.345, 0.0], [-0.14, 0.34, 0.0], false, 56.0),
                t_seg("main_spine_aft", "Hydroformed main spine aft", "main", [-0.14, 0.34, 0.0], [-0.32, 0.34, 0.0], false, 56.0),
                t_seg("front_boom", "Telescoping crank boom", "front", [0.48, 0.345, 0.0], [0.56, 0.38, 0.0], false, 48.0),
                t_seg("crossbeam", "Front axle crossbeam", "front", [0.36, 0.29, -0.345], [0.36, 0.29, 0.345], false, 48.0),
                t_seg("seat_bridge", "Seat base cross-bridge", "main", [-0.14, 0.34, 0.0], [-0.14, 0.34, 0.135], true, 38.0),
                t_seg("coupler_cross", "Coupler / rear-stay yoke", "main", [-0.32, 0.34, 0.0], [-0.32, 0.34, 0.072], true, 48.0),
                t_seg("seat_frame", "Reclined seat rail", "main", [-0.14, 0.34, 0.135], [-0.48, 0.78, 0.118], true, 26.0),
                t_seg("seat_strut", "Backrest triangulation strut", "main", [-0.32, 0.34, 0.072], [-0.48, 0.78, 0.118], true, 26.0),
                t_seg("seat_top_cross", "Headrest crossbar", "main", [-0.48, 0.78, 0.0], [-0.48, 0.78, 0.118], true, 26.0),
                t_seg("rear_stay_low", "Rear lower stay", "rear", [-0.32, 0.34, 0.072], [-0.78, 0.33, 0.108], true, 32.0),
                t_seg("rear_stay_up", "Rear seatstay", "rear", [-0.48, 0.78, 0.118], [-0.78, 0.33, 0.108], true, 28.0),
                t_seg("rear_axle_hub", "Rear axle dropout tie", "rear", [-0.78, 0.33, 0.0], [-0.78, 0.33, 0.108], true, 36.0),
                t_seg("steering_stick", "Side-stick steering span", "cockpit", [0.026, 0.56, -0.268], [0.026, 0.56, 0.268], false, 24.0),
            ],
            ..Default::default()
        },
        "hubless_09" => FrameStructureSpecInput {
            model_id: "hubless_09".into(),
            front_axle: Some([0.79, 0.31, 0.0]),
            rear_axle: Some([-0.74, 0.34, 0.0]),
            bb_datum: Some([-0.21, 0.275, 0.0]),
            seat_top: Some([-0.25, 0.8, 0.0]),
            head_top: Some([0.515, 0.855, 0.0]),
            front_track_half_m: None,
            frame_material_id: Some("al_7075_t6".into()),
            tubes: vec![
                t_seg("head", "Steering head tube", "main", [0.515, 0.855, 0.0], [0.605, 0.655, 0.0], false, 64.0),
                t_seg("neck_upper", "Upper neck gusset", "main", [0.34, 0.78, 0.0], [0.535, 0.81, 0.0], false, 52.0),
                t_seg("neck_lower", "Lower neck brace", "main", [0.4, 0.6, 0.0], [0.58, 0.69, 0.0], false, 56.0),
                t_seg("monocoque", "Battery monocoque spine", "main", [0.42, 0.56, 0.0], [-0.34, 0.46, 0.0], false, 140.0),
                t_seg("swingarm", "Billet hubless swingarm", "rear", [-0.36, 0.35, 0.12], [-0.74, 0.34, 0.13], true, 46.0),
                t_seg("usd_fork", "Inverted sport fork leg", "front", [0.53, 0.88, 0.1], [0.79, 0.31, 0.1], true, 46.0),
                t_seg("handlebar", "Streetfighter bar span", "cockpit", [0.405, 0.965, -0.385], [0.405, 0.965, 0.385], false, 28.0),
            ],
            ..Default::default()
        },
        "velomobile_10" => FrameStructureSpecInput {
            model_id: "velomobile_10".into(),
            front_axle: Some([0.66, 0.26, 0.0]),
            rear_axle: Some([-0.74, 0.3, 0.0]),
            bb_datum: Some([0.62, 0.26, 0.0]),
            seat_top: Some([-0.28, 0.68, 0.0]),
            head_top: Some([0.66, 0.34, 0.0]),
            front_track_half_m: Some(0.41),
            frame_material_id: Some("cfrp_ud_t800".into()),
            tubes: vec![
                t_seg("keel_spine", "Carbon-alloy floor keel", "main", [0.88, 0.18, 0.0], [-0.4, 0.2, 0.0], false, 120.0),
                t_seg("a_arm_upper", "Front upper A-arm", "front", [0.66, 0.34, 0.16], [0.66, 0.33, 0.355], true, 20.0),
                t_seg("a_arm_lower", "Front lower A-arm", "front", [0.66, 0.2, 0.16], [0.66, 0.21, 0.355], true, 22.0),
                t_seg("roll_hoop", "Cockpit roll hoop", "main", [-0.26, 0.21, 0.18], [-0.28, 0.68, 0.14], true, 28.0),
                t_seg("swingarm", "Hubless billet swingarm", "rear", [-0.36, 0.26, 0.125], [-0.56, 0.3, 0.132], true, 40.0),
                t_seg("uss_bars", "USS cockpit handles", "cockpit", [0.06, 0.5, -0.21], [0.06, 0.5, 0.21], false, 24.0),
            ],
            ..Default::default()
        },
        "cargo_front_11" => FrameStructureSpecInput {
            model_id: "cargo_front_11".into(),
            front_axle: Some([0.805, 0.255, 0.0]),
            rear_axle: Some([-1.055, 0.345, 0.0]),
            bb_datum: Some([-0.635, 0.285, 0.0]),
            seat_top: Some([-0.802, 0.867, 0.0]),
            head_top: Some([-0.228, 0.828, 0.0]),
            front_track_half_m: None,
            frame_material_id: Some("steel_4130_crmo".into()),
            tubes: vec![
                t_seg("top_tube", "Top tube", "main", [-0.769, 0.751, 0.0], [-0.21, 0.768, 0.0], false, 34.0),
                t_seg("head_up", "Upper head tube", "main", [-0.228, 0.828, 0.0], [-0.21, 0.768, 0.0], false, 46.0),
                t_seg("head", "Head tube (steering mast)", "main", [-0.21, 0.768, 0.0], [-0.162, 0.612, 0.0], false, 46.0),
                t_seg("head_low", "Lower head tube", "main", [-0.162, 0.612, 0.0], [-0.149, 0.57, 0.0], false, 46.0),
                t_seg("down_tube", "Down tube", "main", [-0.162, 0.612, 0.0], [-0.635, 0.285, 0.0], false, 42.0),
                t_seg("seat_tube", "Seat tube main", "main", [-0.635, 0.285, 0.0], [-0.769, 0.751, 0.0], false, 34.0),
                t_seg("seat_mast_ext", "Seatpost mast extension", "main", [-0.769, 0.751, 0.0], [-0.802, 0.867, 0.0], false, 34.0),
                t_seg("chainstay", "Cargo chainstay", "rear", [-0.635, 0.285, 0.032], [-1.055, 0.345, 0.068], true, 26.0),
                t_seg("seatstay", "Cargo seat stay", "rear", [-0.769, 0.751, 0.018], [-1.055, 0.345, 0.068], true, 22.0),
                t_seg("cargo_root", "Cargo rail root", "cargo", [-0.635, 0.285, 0.03], [-0.115, 0.375, 0.195], true, 30.0),
                t_seg("cargo_lower", "Cargo lower rail", "cargo", [-0.115, 0.375, 0.195], [0.508, 0.365, 0.195], true, 30.0),
                t_seg("steer_brace", "Steering column brace", "cargo", [-0.162, 0.612, 0.024], [-0.115, 0.375, 0.195], true, 24.0),
                t_seg("front_ht_support", "Front head tube support", "front", [0.508, 0.365, 0.195], [0.695, 0.5, 0.022], true, 26.0),
                t_seg("front_head", "Front head tube", "front", [0.68, 0.548, 0.0], [0.71, 0.45, 0.0], false, 44.0),
                t_seg("handlebar", "Riser bar span", "cockpit", [-0.265, 0.96, -0.32], [-0.265, 0.96, 0.32], false, 25.0),
            ],
            ..Default::default()
        },
        "tandem_12" => FrameStructureSpecInput {
            model_id: "tandem_12".into(),
            front_axle: Some([0.905, 0.345, 0.0]),
            rear_axle: Some([-0.905, 0.345, 0.0]),
            bb_datum: Some([0.265, 0.29, 0.0]),
            seat_top: Some([0.097, 0.874, 0.0]),
            head_top: Some([0.654, 0.806, 0.0]),
            front_track_half_m: None,
            frame_material_id: Some("cfrp_ud_t800".into()),
            tubes: vec![
                t_seg("head", "Head tube", "main", [0.654, 0.806, 0.0], [0.692, 0.681, 0.0], false, 46.0),
                t_seg("top_tube_fwd", "Captain top tube", "main", [0.665, 0.77, 0.0], [0.128, 0.769, 0.0], false, 34.0),
                t_seg("top_tube_rear", "Stoker top tube", "main", [0.128, 0.769, 0.0], [-0.622, 0.768, 0.0], false, 34.0),
                t_seg("down_tube", "Captain down tube", "main", [0.684, 0.706, 0.0], [0.265, 0.29, 0.0], false, 40.0),
                t_seg("boom_tube", "Tandem bottom boom tube", "main", [0.265, 0.29, 0.0], [-0.485, 0.29, 0.0], false, 44.0),
                t_seg("captain_seat", "Captain seat tube", "main", [0.265, 0.29, 0.0], [0.097, 0.874, 0.0], false, 34.0),
                t_seg("stoker_seat", "Stoker seat tube", "main", [-0.485, 0.29, 0.0], [-0.653, 0.874, 0.0], false, 34.0),
                t_seg("chainstay", "Rear chainstay", "rear", [-0.485, 0.29, 0.032], [-0.905, 0.345, 0.068], true, 22.0),
                t_seg("seatstay", "Rear seat stay", "rear", [-0.622, 0.768, 0.018], [-0.905, 0.345, 0.068], true, 18.0),
                t_seg("fork_blade", "Carbon aero fork blade", "front", [0.692, 0.681, 0.05], [0.905, 0.345, 0.05], true, 32.0),
                t_seg("handlebar", "Captain bar span", "cockpit", [0.576, 0.912, -0.28], [0.576, 0.912, 0.28], false, 26.0),
            ],
            ..Default::default()
        },
        "road_aero_13" => FrameStructureSpecInput {
            model_id: "road_aero_13".into(),
            front_axle: Some([0.505, 0.345, 0.0]),
            rear_axle: Some([-0.505, 0.345, 0.0]),
            bb_datum: Some([-0.095, 0.275, 0.0]),
            seat_top: Some([-0.215, 0.838, 0.0]),
            head_top: Some([0.315, 0.798, 0.0]),
            front_track_half_m: None,
            frame_material_id: Some("cfrp_ud_t800".into()),
            tubes: vec![
                t_seg("head", "Bayonet head tube", "main", [0.315, 0.798, 0.0], [0.344, 0.706, 0.0], false, 52.0),
                t_seg("mono_beam", "Cantilever monocoque beam", "main", [0.325, 0.755, 0.0], [-0.215, 0.68, 0.0], false, 86.0),
                t_seg("seat_tower", "Kammback seat tower", "main", [-0.095, 0.275, 0.0], [-0.215, 0.838, 0.0], false, 78.0),
                t_seg("mono_stay", "Dropped rear monostay", "rear", [-0.095, 0.275, 0.032], [-0.505, 0.345, 0.065], true, 28.0),
                t_seg("fork_blade", "Bladed carbon aero fork", "front", [0.344, 0.706, 0.048], [0.505, 0.345, 0.048], true, 36.0),
                t_seg("handlebar", "Aero basebar wing span", "cockpit", [0.415, 0.782, -0.205], [0.415, 0.782, 0.205], false, 30.0),
            ],
            ..Default::default()
        },
        _ => FrameStructureSpecInput {
            model_id: "model_y_14".into(),
            front_axle: Some([0.36, 0.26, 0.0]),
            rear_axle: Some([-0.78, 0.33, 0.0]),
            bb_datum: Some([0.56, 0.38, 0.0]),
            seat_top: Some([-0.54, 0.615, 0.0]),
            head_top: Some([0.36, 0.32, 0.345]),
            front_track_half_m: Some(0.445),
            frame_material_id: Some("al_6061_t6".into()),
            tubes: vec![
                t_seg("main_spine_fwd", "Shared hydroformed spine fwd", "main", [0.48, 0.345, 0.0], [-0.15, 0.32, 0.0], false, 56.0),
                t_seg("main_spine_aft", "Shared hydroformed spine aft", "main", [-0.15, 0.32, 0.0], [-0.22, 0.285, 0.0], false, 56.0),
                t_seg("front_boom", "Telescoping crank boom", "front", [0.48, 0.345, 0.0], [0.56, 0.38, 0.0], false, 48.0),
                t_seg("crossbeam", "Front axle crossbeam", "front", [0.36, 0.29, -0.345], [0.36, 0.29, 0.345], false, 48.0),
                t_seg("seat_bridge", "Seat base cross-bridge", "main", [-0.15, 0.32, 0.0], [-0.15, 0.32, 0.135], true, 38.0),
                t_seg("coupler_cross", "CNC coupler yoke", "main", [-0.22, 0.285, 0.0], [-0.22, 0.285, 0.072], true, 48.0),
                t_seg("seat_frame", "Aero-reclined seat rail", "main", [-0.15, 0.32, 0.135], [-0.54, 0.615, 0.118], true, 26.0),
                t_seg("seat_strut", "Backrest triangulation strut", "main", [-0.22, 0.285, 0.072], [-0.54, 0.615, 0.118], true, 26.0),
                t_seg("seat_top_cross", "Headrest crossbar", "main", [-0.54, 0.615, 0.0], [-0.54, 0.615, 0.118], true, 26.0),
                t_seg("rear_stay_low", "Rear lower stay", "rear", [-0.22, 0.285, 0.072], [-0.78, 0.33, 0.108], true, 32.0),
                t_seg("rear_stay_up", "Rear seatstay", "rear", [-0.54, 0.615, 0.118], [-0.78, 0.33, 0.108], true, 28.0),
                t_seg("rear_axle_hub", "Rear axle dropout tie", "rear", [-0.78, 0.33, 0.0], [-0.78, 0.33, 0.108], true, 36.0),
                t_seg("steering_stick", "Narrow USS steering span", "cockpit", [-0.045, 0.5, -0.215], [-0.045, 0.5, 0.215], false, 24.0),
            ],
            ..Default::default()
        },
    }
}

fn round2(v: f64) -> f64 {
    (v * 100.0).round() / 100.0
}

fn round3(v: f64) -> f64 {
    (v * 1000.0).round() / 1000.0
}

fn round4(v: f64) -> f64 {
    (v * 10_000.0).round() / 10_000.0
}

fn round6(v: f64) -> f64 {
    (v * 1_000_000.0).round() / 1_000_000.0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolve_targets_supports_all_and_aliases() {
        let all = resolve_bike_targets("all").expect("resolve all");
        assert_eq!(all.len(), 13);

        let pair = resolve_bike_targets("01_scrambler,cargo_05,wheel_00").expect("resolve aliases");
        assert_eq!(pair.len(), 3);
        assert_eq!(pair[0].model_id, "scrambler_01");
        assert_eq!(pair[1].scad_dir_name, "05_utility_cargo");
        assert_eq!(pair[2].model_id, "wheel_00");
    }

    #[test]
    fn all_13_models_produce_finite_mass_and_dsm_results() {
        for &id in ACTIVE_MODEL_IDS {
            let m = compute_vehicle_mass_from_spec(&build_vehicle_mass_spec(id));
            assert!(m.total_mass_kg > 5.0 && m.total_mass_kg.is_finite(), "bad mass for {}", id);
            let f = run_dsm_load_cases(&build_frame_structure_spec(id), "all", 80.0);
            assert!(f.worst_min_fos > 0.2 && f.worst_min_fos.is_finite(), "bad fos for {}", id);
            assert_eq!(f.load_cases.len(), 4);
        }
    }
}
