use serde::{Deserialize, Serialize};
use sparky_core::mass_properties::MeshMassProperties;
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};

/// Legacy retired MuJoCo directories that MUST remain 100% untouched.
const PROTECTED_LEGACY_DIRS: &[&str] = &["03_cafe_moped", "04_pit_bike"];

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MujocoSyncRecord {
    pub xml_path: String,
    pub part_id: String,
    pub mass_kg: f64,
    pub pos_m: [f64; 3],
    pub fullinertia: [f64; 6],
    pub updated: bool,
}

/// Synchronizes exact signed-tetrahedron `<inertial .../>` tags into MuJoCo MJCF XML files
/// under `hardware/mujoco/<scad_dir>/`, strictly skipping protected legacy directories.
pub fn sync_mujoco_inertials(
    repo_root: &Path,
    scad_dir_name: &str,
    part_props: &HashMap<String, MeshMassProperties>,
) -> Result<Vec<MujocoSyncRecord>, String> {
    if PROTECTED_LEGACY_DIRS.contains(&scad_dir_name) {
        return Ok(Vec::new());
    }

    let mj_bike_dir = repo_root.join("hardware").join("mujoco").join(scad_dir_name);
    if !mj_bike_dir.is_dir() {
        return Ok(Vec::new());
    }

    let mut records = Vec::new();
    let entries = fs::read_dir(&mj_bike_dir)
        .map_err(|e| format!("Failed reading {}: {}", mj_bike_dir.display(), e))?;

    for entry in entries.flatten() {
        let part_dir = entry.path();
        if !part_dir.is_dir() {
            continue;
        }
        let part_name = match part_dir.file_name().and_then(|s| s.to_str()) {
            Some(s) => s.to_string(),
            None => continue,
        };
        let Some(props) = part_props.get(&part_name) else {
            continue;
        };
        if props.mass_kg <= 1e-6 {
            continue;
        }

        // Locate <part_name>.xml or model.xml inside part_dir
        let xml_path = find_part_xml(&part_dir, &part_name);
        let Some(xml_file) = xml_path else {
            continue;
        };

        let xml_src = fs::read_to_string(&xml_file)
            .map_err(|e| format!("Failed reading {}: {}", xml_file.display(), e))?;
        let (next_xml, changed) = upsert_inertial_tag(&xml_src, &part_name, props);
        if changed {
            fs::write(&xml_file, next_xml)
                .map_err(|e| format!("Failed writing {}: {}", xml_file.display(), e))?;
        }

        let rel = xml_file
            .strip_prefix(repo_root)
            .unwrap_or(&xml_file)
            .to_string_lossy()
            .replace('\\', "/");
        records.push(MujocoSyncRecord {
            xml_path: rel,
            part_id: part_name,
            mass_kg: round6(props.mass_kg),
            pos_m: [
                round6(props.centroid[0]),
                round6(props.centroid[1]),
                round6(props.centroid[2]),
            ],
            fullinertia: [
                round8(props.inertia_centroid[0].max(1e-7)),
                round8(props.inertia_centroid[1].max(1e-7)),
                round8(props.inertia_centroid[2].max(1e-7)),
                round8(props.inertia_centroid[3]),
                round8(props.inertia_centroid[4]),
                round8(props.inertia_centroid[5]),
            ],
            updated: changed,
        });
    }

    records.sort_by(|a, b| a.part_id.cmp(&b.part_id));
    Ok(records)
}

fn find_part_xml(part_dir: &Path, part_name: &str) -> Option<PathBuf> {
    let named = part_dir.join(format!("{}.xml", part_name));
    if named.is_file() {
        return Some(named);
    }
    let generic = part_dir.join("model.xml");
    if generic.is_file() {
        return Some(generic);
    }
    None
}

/// Inserts or replaces an `<inertial .../>` line directly inside `<body ... name="part_name">`.
pub fn upsert_inertial_tag(
    xml: &str,
    part_name: &str,
    props: &MeshMassProperties,
) -> (String, bool) {
    let mass = props.mass_kg.max(1e-5);
    let ixx = props.inertia_centroid[0].max(1e-7);
    let iyy = props.inertia_centroid[1].max(1e-7);
    let izz = props.inertia_centroid[2].max(1e-7);
    let ixy = props.inertia_centroid[3];
    let ixz = props.inertia_centroid[4];
    let iyz = props.inertia_centroid[5];

    let tag = format!(
        "      <inertial pos=\"{:.6} {:.6} {:.6}\" mass=\"{:.6}\" fullinertia=\"{:.8} {:.8} {:.8} {:.8} {:.8} {:.8}\" />",
        props.centroid[0],
        props.centroid[1],
        props.centroid[2],
        mass,
        ixx,
        iyy,
        izz,
        ixy,
        ixz,
        iyz
    );

    let body_needle = format!("name=\"{}\"", part_name);
    let mut out_lines: Vec<String> = Vec::new();
    let lines: Vec<&str> = xml.lines().collect();
    let mut inside_target_body = false;
    let mut replaced_existing = false;
    let mut inserted = false;

    for (idx, line) in lines.iter().enumerate() {
        let trimmed = line.trim();
        if trimmed.starts_with("<body") && trimmed.contains(&body_needle) {
            inside_target_body = true;
            out_lines.push((*line).to_string());
            // Check if the immediately following line is already an <inertial tag
            let next_is_inertial = lines
                .get(idx + 1)
                .map(|l| l.trim().starts_with("<inertial"))
                .unwrap_or(false);
            if !next_is_inertial {
                out_lines.push(tag.clone());
                inserted = true;
            }
            continue;
        }

        if inside_target_body && trimmed.starts_with("<inertial") {
            out_lines.push(tag.clone());
            replaced_existing = true;
            continue;
        }

        if inside_target_body && trimmed.starts_with("</body>") {
            inside_target_body = false;
        }
        out_lines.push((*line).to_string());
    }

    let mut result = out_lines.join("\n");
    if xml.ends_with('\n') {
        result.push('\n');
    }
    let changed = (inserted || replaced_existing) && result != xml;
    (result, changed)
}

fn round6(v: f64) -> f64 {
    (v * 1_000_000.0).round() / 1_000_000.0
}

fn round8(v: f64) -> f64 {
    (v * 100_000_000.0).round() / 100_000_000.0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mujoco_inertial_insert_and_idempotent_update() {
        let sample_xml = "<mujoco model=\"m05_body_shell\">\n  <worldbody>\n    <body pos=\"0 0 0\" name=\"m05_body_shell\">\n      <geom type=\"mesh\" name=\"vis\" />\n    </body>\n  </worldbody>\n</mujoco>\n";
        let props = MeshMassProperties {
            volume_m3: 0.0002,
            surface_area_m2: 0.08,
            mass_kg: 0.248,
            centroid: [0.012, -0.002, 0.045],
            inertia_centroid: [0.0012, 0.0024, 0.0031, 0.0, 0.0, 0.0],
        };

        let (once, ch1) = upsert_inertial_tag(sample_xml, "m05_body_shell", &props);
        assert!(ch1);
        assert!(once.contains("<inertial pos=\"0.012000 -0.002000 0.045000\" mass=\"0.248000\""));

        let (twice, ch2) = upsert_inertial_tag(&once, "m05_body_shell", &props);
        assert!(!ch2);
        assert_eq!(once, twice);
    }
}
