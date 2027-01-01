use serde::{Deserialize, Serialize};
use sparky_core::generative_mesh::TriMesh;
use sparky_core::mass_properties::get_material;
use sparky_core::structural_dsm::{
    solve_frame_structure, FrameStructuralReport, FrameStructureSpecInput, StructuralLoadCase,
};
use std::collections::{HashMap, HashSet, VecDeque};
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SolidFeaDeckReport {
    pub part_id: String,
    pub source_stl: String,
    pub inp_file: String,
    pub material_id: String,
    pub gmsh_binary: String,
    pub gmsh_version: String,
    pub ccx_installed: bool,
    pub status: String,
    pub total_nodes: usize,
    pub c3d10_elements: usize,
    pub fixed_nodes: usize,
    pub loaded_nodes: usize,
    pub applied_load_n: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ccx_returncode: Option<i32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BikeFeaArtifact {
    pub schema_version: String,
    pub model_id: String,
    pub rider_mass_kg: f64,
    pub worst_min_fos: f64,
    pub worst_peak_von_mises_mpa: f64,
    pub worst_load_case: String,
    pub all_iso4210_pass: bool,
    pub load_cases: Vec<FrameStructuralReport>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub solid_fea: Option<SolidFeaDeckReport>,
}

/// Solves all 4 ISO 4210 / EN 15194 structural load cases (or a single named load case)
/// using `sparky_core::structural_dsm::solve_frame_structure`.
pub fn run_dsm_load_cases(
    spec: &FrameStructureSpecInput,
    load_case_filter: &str,
    rider_mass_kg: f64,
) -> BikeFeaArtifact {
    let cases = if load_case_filter == "all" {
        vec![
            StructuralLoadCase::IsoVertical,
            StructuralLoadCase::Bump25g,
            StructuralLoadCase::Brake10g,
            StructuralLoadCase::MotorTorque,
        ]
    } else {
        vec![StructuralLoadCase::from_str_case(load_case_filter)]
    };

    let reports: Vec<FrameStructuralReport> = cases
        .into_iter()
        .map(|lc| solve_frame_structure(spec, lc, rider_mass_kg))
        .collect();

    let mut worst_fos = 99.9f64;
    let mut worst_vm = 0.0f64;
    let mut worst_case = String::from("iso_vertical");
    let mut all_pass = true;

    for r in &reports {
        if r.min_fos < worst_fos {
            worst_fos = r.min_fos;
            worst_case = r.load_case.clone();
        }
        if r.peak_von_mises_mpa > worst_vm {
            worst_vm = r.peak_von_mises_mpa;
        }
        if !r.iso4210_pass {
            all_pass = false;
        }
    }

    BikeFeaArtifact {
        schema_version: "1.0.0".into(),
        model_id: spec.model_id.clone(),
        rider_mass_kg,
        worst_min_fos: (worst_fos * 100.0).round() / 100.0,
        worst_peak_von_mises_mpa: (worst_vm * 100.0).round() / 100.0,
        worst_load_case: worst_case,
        all_iso4210_pass: all_pass,
        load_cases: reports,
        solid_fea: None,
    }
}

pub fn find_gmsh_binary() -> Option<(PathBuf, String)> {
    let candidates = [
        PathBuf::from("/opt/homebrew/bin/gmsh"),
        PathBuf::from("/usr/local/bin/gmsh"),
        PathBuf::from("/usr/bin/gmsh"),
        PathBuf::from("gmsh"),
    ];
    for c in candidates {
        if let Ok(out) = Command::new(&c).arg("--version").output() {
            if out.status.success() {
                let ver = String::from_utf8_lossy(&out.stdout)
                    .trim()
                    .to_string();
                let ver = if ver.is_empty() {
                    String::from_utf8_lossy(&out.stderr).trim().to_string()
                } else {
                    ver
                };
                return Some((c, ver));
            }
        }
    }
    None
}

pub fn find_ccx_binary() -> Option<PathBuf> {
    let candidates = [
        PathBuf::from("/opt/homebrew/bin/ccx"),
        PathBuf::from("/usr/local/bin/ccx"),
        PathBuf::from("/usr/bin/ccx"),
        PathBuf::from("ccx"),
    ];
    for c in candidates {
        if Command::new(&c).arg("-v").output().is_ok() {
            return Some(c);
        }
    }
    None
}

/// Extracts the largest connected watertight triangle shell from a potentially multi-body STL
/// so Gmsh 3D Delaunay volume meshing always receives a clean closed single-volume shell.
fn extract_largest_closed_component(mesh: &TriMesh) -> TriMesh {
    let n_t = mesh.indices.len();
    if n_t == 0 {
        return mesh.clone();
    }

    let mut edge_to_tris: HashMap<(u32, u32), Vec<usize>> = HashMap::new();
    for (ti, tri) in mesh.indices.iter().enumerate() {
        for (u, v) in [(tri[0], tri[1]), (tri[1], tri[2]), (tri[2], tri[0])] {
            let key = if u < v { (u, v) } else { (v, u) };
            edge_to_tris.entry(key).or_default().push(ti);
        }
    }

    let mut visited = vec![false; n_t];
    let mut best_comp: Vec<usize> = Vec::new();
    let mut best_watertight_comp: Vec<usize> = Vec::new();

    for start in 0..n_t {
        if visited[start] {
            continue;
        }
        let mut comp = Vec::new();
        let mut q = VecDeque::new();
        visited[start] = true;
        q.push_back(start);

        while let Some(ti) = q.pop_front() {
            comp.push(ti);
            let tri = mesh.indices[ti];
            for (u, v) in [(tri[0], tri[1]), (tri[1], tri[2]), (tri[2], tri[0])] {
                let key = if u < v { (u, v) } else { (v, u) };
                if let Some(adj) = edge_to_tris.get(&key) {
                    for &nb in adj {
                        if !visited[nb] {
                            visited[nb] = true;
                            q.push_back(nb);
                        }
                    }
                }
            }
        }

        if comp.len() > best_comp.len() {
            best_comp = comp.clone();
        }
        let sub = build_submesh(mesh, &comp);
        if sub.check_watertight().watertight && comp.len() > best_watertight_comp.len() {
            best_watertight_comp = comp;
        }
    }

    let chosen = if !best_watertight_comp.is_empty() {
        best_watertight_comp
    } else {
        best_comp
    };
    build_submesh(mesh, &chosen)
}

fn build_submesh(mesh: &TriMesh, tri_idxs: &[usize]) -> TriMesh {
    let mut remap: HashMap<u32, u32> = HashMap::new();
    let mut verts = Vec::new();
    let mut tris = Vec::with_capacity(tri_idxs.len());

    for &ti in tri_idxs {
        let t = mesh.indices[ti];
        let mut nt = [0u32; 3];
        for k in 0..3 {
            let old = t[k];
            let next = *remap.entry(old).or_insert_with(|| {
                let id = verts.len() as u32;
                verts.push(mesh.vertices[old as usize]);
                id
            });
            nt[k] = next;
        }
        tris.push(nt);
    }
    TriMesh::new(verts, tris)
}

/// Generates a real quadratic 10-node tetrahedral `C3D10` solid mesh via Gmsh and assembles
/// a complete CalculiX `.inp` static analysis deck in `hardware/fea/generated/`.
/// Runs `ccx` ONLY if installed & requested; otherwise honestly reports `mesh_and_deck_ready_ccx_not_installed`.
pub fn generate_gmsh_c3d10_deck(
    repo_root: &Path,
    bike_dir_name: &str,
    part_id: &str,
    stl_path: &Path,
    material_id: &str,
    run_ccx: bool,
) -> Result<SolidFeaDeckReport, String> {
    let Some((gmsh_bin, gmsh_ver)) = find_gmsh_binary() else {
        return Err("gmsh binary not found on host".into());
    };

    let raw_bytes = fs::read(stl_path)
        .map_err(|e| format!("Failed reading STL {}: {}", stl_path.display(), e))?;
    let mut mesh = TriMesh::from_stl_bytes(&raw_bytes)?;
    mesh.weld_vertices(1e-4);
    let single_shell = extract_largest_closed_component(&mesh);
    if single_shell.indices.len() < 4 {
        return Err(format!("STL {} has insufficient facets for 3D meshing", stl_path.display()));
    }

    // Compute bounding box span to choose well-conditioned Gmsh characteristic length
    let mut min_p = [f32::INFINITY; 3];
    let mut max_p = [f32::NEG_INFINITY; 3];
    for v in &single_shell.vertices {
        for k in 0..3 {
            min_p[k] = min_p[k].min(v[k]);
            max_p[k] = max_p[k].max(v[k]);
        }
    }
    let diag = ((max_p[0] - min_p[0]).powi(2)
        + (max_p[1] - min_p[1]).powi(2)
        + (max_p[2] - min_p[2]).powi(2))
    .sqrt()
    .max(20.0);
    // Target compact, accurate ~600–2,500 C3D10 elements so committed .inp decks stay crisp!
    let cl_max = (diag / 9.0).clamp(12.0, 48.0);
    let cl_min = (cl_max * 0.35).clamp(4.0, 18.0);

    let out_dir = repo_root.join("hardware").join("fea").join("generated");
    fs::create_dir_all(&out_dir)
        .map_err(|e| format!("Failed creating {}: {}", out_dir.display(), e))?;

    let stem = format!("{}_{}_c3d10", bike_dir_name, part_id);
    let tmp_dir = std::env::temp_dir().join(format!("sparky_gmsh_{}", stem));
    fs::create_dir_all(&tmp_dir)
        .map_err(|e| format!("Failed creating temp dir: {}", e))?;

    let tmp_stl = tmp_dir.join("shell.stl");
    fs::write(&tmp_stl, single_shell.to_binary_stl())
        .map_err(|e| format!("Failed writing temp STL: {}", e))?;

    let tmp_geo = tmp_dir.join("mesh.geo");
    let raw_inp = tmp_dir.join("raw_mesh.inp");
    let geo_src = format!(
        "Merge \"{}\";\n\
         Surface Loop(1) = {{1}};\n\
         Volume(1) = {{1}};\n\
         Mesh.AngleToleranceFacetOverlap = 0.0001;\n\
         Mesh.Algorithm3D = 1;\n\
         Mesh.ElementOrder = 2;\n\
         Mesh.CharacteristicLengthMin = {:.3};\n\
         Mesh.CharacteristicLengthMax = {:.3};\n\
         Mesh.Optimize = 1;\n\
         Mesh.SaveAll = 0;\n\
         Physical Volume(\"EALL\") = {{1}};\n",
        tmp_stl.to_string_lossy().replace('\\', "/"),
        cl_min,
        cl_max
    );
    fs::write(&tmp_geo, geo_src).map_err(|e| format!("Failed writing .geo: {}", e))?;

    let gmsh_out = Command::new(&gmsh_bin)
        .arg(&tmp_geo)
        .arg("-3")
        .arg("-order")
        .arg("2")
        .arg("-format")
        .arg("inp")
        .arg("-o")
        .arg(&raw_inp)
        .output()
        .map_err(|e| format!("Failed executing gmsh: {}", e))?;

    if !gmsh_out.status.success() || !raw_inp.is_file() {
        let log = format!(
            "{}\n{}",
            String::from_utf8_lossy(&gmsh_out.stdout),
            String::from_utf8_lossy(&gmsh_out.stderr)
        );
        let _ = fs::remove_dir_all(&tmp_dir);
        return Err(format!("Gmsh 3D C3D10 meshing failed for {}: {}", part_id, log));
    }

    let raw_text = fs::read_to_string(&raw_inp)
        .map_err(|e| format!("Failed reading raw Gmsh .inp: {}", e))?;
    let _ = fs::remove_dir_all(&tmp_dir);

    let (clean_mesh_text, nodes, c3d10_count) = parse_and_filter_c3d10_inp(&raw_text)?;
    if c3d10_count == 0 || nodes.is_empty() {
        return Err(format!(
            "Gmsh produced 0 C3D10 volume elements for {} (surface may not be closed)",
            part_id
        ));
    }

    // Select NFIX (lowest 8% along longest axis) & NLOAD (highest 8% along longest axis)
    let spans = [
        max_p[0] - min_p[0],
        max_p[1] - min_p[1],
        max_p[2] - min_p[2],
    ];
    let axis = if spans[0] >= spans[1] && spans[0] >= spans[2] {
        0
    } else if spans[1] >= spans[2] {
        1
    } else {
        2
    };
    let mut axis_min = f64::INFINITY;
    let mut axis_max = f64::NEG_INFINITY;
    for &(_, coords) in &nodes {
        axis_min = axis_min.min(coords[axis]);
        axis_max = axis_max.max(coords[axis]);
    }
    let span = (axis_max - axis_min).max(1.0);
    let fix_thresh = axis_min + span * 0.08;
    let load_thresh = axis_max - span * 0.08;

    let mut nfix: Vec<usize> = nodes
        .iter()
        .filter(|(_, c)| c[axis] <= fix_thresh)
        .map(|(id, _)| *id)
        .collect();
    let mut nload: Vec<usize> = nodes
        .iter()
        .filter(|(_, c)| c[axis] >= load_thresh)
        .map(|(id, _)| *id)
        .collect();

    // Ensure non-empty distinct node sets even on sparse meshes
    let fix_set: HashSet<usize> = nfix.iter().copied().collect();
    nload.retain(|id| !fix_set.contains(id));
    if nfix.is_empty() {
        nfix.push(nodes[0].0);
    }
    if nload.is_empty() {
        nload.push(nodes[nodes.len() - 1].0);
    }

    let mat = get_material(material_id);
    let e_mpa = mat.youngs_modulus_gpa * 1000.0;
    let rho_tonne_mm3 = mat.density_kg_m3 * 1e-12;
    let mat_name = mat.id.to_uppercase();
    let total_load_n = -1200.0f64;
    let load_per_node = total_load_n / (nload.len() as f64);

    let mut deck = String::with_capacity(clean_mesh_text.len() + 4096);
    deck.push_str(&format!(
        "*HEADING\n\
         Sparky v4 Real Gmsh C3D10 Linear-Static Deck: {} / {} ({})\n\
         ** Units: mm, N, MPa, tonne (density = tonne/mm^3)\n\
         ** Generated by sparky-cad-cli + Gmsh {}\n",
        bike_dir_name, part_id, mat.id, gmsh_ver
    ));
    deck.push_str(&clean_mesh_text);

    deck.push_str("*NSET, NSET=NFIX\n");
    write_node_list(&mut deck, &nfix);
    deck.push_str("*NSET, NSET=NLOAD\n");
    write_node_list(&mut deck, &nload);

    deck.push_str(&format!(
        "*MATERIAL, NAME={mat_name}\n\
         *ELASTIC\n\
         {e_mpa:.1}, {nu:.3}\n\
         *DENSITY\n\
         {rho:.4e}\n\
         *SOLID SECTION, ELSET=EALL, MATERIAL={mat_name}\n\
         *STEP\n\
         *STATIC\n\
         *BOUNDARY\n\
         NFIX, 1, 3, 0.0\n\
         *CLOAD\n",
        mat_name = mat_name,
        e_mpa = e_mpa,
        nu = mat.poisson,
        rho = rho_tonne_mm3
    ));
    for &nid in &nload {
        deck.push_str(&format!("{}, 3, {:.6}\n", nid, load_per_node));
    }
    deck.push_str(
        "*NODE PRINT, NSET=NFIX, TOTALS=ONLY\n\
         RF\n\
         *NODE FILE\n\
         U\n\
         *EL FILE\n\
         S\n\
         *END STEP\n",
    );

    let final_inp = out_dir.join(format!("{}.inp", stem));
    fs::write(&final_inp, deck)
        .map_err(|e| format!("Failed writing CalculiX deck {}: {}", final_inp.display(), e))?;

    let ccx_bin = find_ccx_binary();
    let ccx_installed = ccx_bin.is_some();
    let mut ccx_rc: Option<i32> = None;
    let status = if run_ccx {
        if let Some(bin) = ccx_bin {
            let run = Command::new(bin)
                .arg("-i")
                .arg(&stem)
                .current_dir(&out_dir)
                .output()
                .map_err(|e| format!("Failed running ccx: {}", e))?;
            ccx_rc = run.status.code();
            if run.status.success() {
                "solved_with_ccx".to_string()
            } else {
                "ccx_failed".to_string()
            }
        } else {
            "mesh_and_deck_ready_ccx_not_installed".to_string()
        }
    } else if ccx_installed {
        "mesh_and_deck_ready".to_string()
    } else {
        "mesh_and_deck_ready_ccx_not_installed".to_string()
    };

    let rel_stl = stl_path
        .strip_prefix(repo_root)
        .unwrap_or(stl_path)
        .to_string_lossy()
        .replace('\\', "/");
    let rel_inp = final_inp
        .strip_prefix(repo_root)
        .unwrap_or(&final_inp)
        .to_string_lossy()
        .replace('\\', "/");

    Ok(SolidFeaDeckReport {
        part_id: part_id.to_string(),
        source_stl: rel_stl,
        inp_file: rel_inp,
        material_id: mat.id.to_string(),
        gmsh_binary: gmsh_bin.to_string_lossy().to_string(),
        gmsh_version: gmsh_ver,
        ccx_installed,
        status,
        total_nodes: nodes.len(),
        c3d10_elements: c3d10_count,
        fixed_nodes: nfix.len(),
        loaded_nodes: nload.len(),
        applied_load_n: total_load_n.abs(),
        ccx_returncode: ccx_rc,
    })
}

fn parse_and_filter_c3d10_inp(
    raw: &str,
) -> Result<(String, Vec<(usize, [f64; 3])>, usize), String> {
    let mut out = String::with_capacity(raw.len());
    let mut nodes: Vec<(usize, [f64; 3])> = Vec::new();
    let mut c3d10_elements = 0usize;

    enum Section {
        Other,
        Node,
        C3d10,
        Skip,
    }
    let mut sec = Section::Other;

    for line in raw.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        if trimmed.starts_with('*') {
            let up = trimmed.to_uppercase();
            if up.starts_with("*HEADING") {
                sec = Section::Skip;
            } else if up.starts_with("*NODE") {
                sec = Section::Node;
                out.push_str("*NODE\n");
            } else if up.starts_with("*ELEMENT") {
                let compact = up.replace(' ', "");
                if compact.contains("TYPE=C3D10") {
                    sec = Section::C3d10;
                    out.push_str("*ELEMENT, TYPE=C3D10, ELSET=EALL\n");
                } else {
                    sec = Section::Skip;
                }
            } else if up.starts_with("*ELSET") || up.starts_with("*NSET") {
                sec = Section::Skip;
            } else {
                sec = Section::Other;
            }
            continue;
        }

        match sec {
            Section::Node => {
                let parts: Vec<&str> = trimmed.split(',').collect();
                if parts.len() >= 4 {
                    if let (Ok(id), Ok(x), Ok(y), Ok(z)) = (
                        parts[0].trim().parse::<usize>(),
                        parts[1].trim().parse::<f64>(),
                        parts[2].trim().parse::<f64>(),
                        parts[3].trim().parse::<f64>(),
                    ) {
                        nodes.push((id, [x, y, z]));
                        out.push_str(trimmed);
                        out.push('\n');
                    }
                }
            }
            Section::C3d10 => {
                // Gmsh wraps 10-node C3D10 elements over 1 or 2 lines (first line ends with ',')
                if !trimmed.starts_with(' ') && trimmed.contains(',') {
                    // Count only element header lines (a 10-node element starts with eid + 10 nodes;
                    // Gmsh typically writes all 11 integers on 1 line, or 9+2 across 2 lines).
                    let nums: Vec<&str> = trimmed
                        .split(',')
                        .map(|s| s.trim())
                        .filter(|s| !s.is_empty())
                        .collect();
                    if nums.len() >= 8 {
                        c3d10_elements += 1;
                    }
                }
                out.push_str(trimmed);
                out.push('\n');
            }
            Section::Skip | Section::Other => {}
        }
    }

    Ok((out, nodes, c3d10_elements))
}

fn write_node_list(out: &mut String, ids: &[usize]) {
    for chunk in ids.chunks(10) {
        for (i, id) in chunk.iter().enumerate() {
            if i > 0 {
                out.push_str(", ");
            }
            out.push_str(&id.to_string());
        }
        out.push('\n');
    }
}
