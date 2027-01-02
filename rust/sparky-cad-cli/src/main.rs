mod gmsh_ccx;
mod mujoco_sync;
mod pipeline;
mod qa;

use crate::gmsh_ccx::BikeFeaArtifact;
use crate::pipeline::{
    emit_generated_physics_ts, load_generative_rules, load_materials_spec, resolve_bike_targets,
    run_enrich, run_fea_for_bike, run_mass_for_bike, run_verify, PhysicsArtifactFile,
};
use crate::qa::run_qa_command;
use std::collections::HashMap;
use std::env;
use std::path::{Path, PathBuf};
use std::process::ExitCode;

#[derive(Debug, Default)]
struct CliOpts {
    bike: String,
    export_glb: bool,
    tolerance_mm: Option<f32>,
    rules_path: Option<PathBuf>,
    materials_path: Option<PathBuf>,
    sweep: bool,
    precision_mm: f32,
    sync_mujoco: bool,
    emit_ts: bool,
    ts_out: Option<PathBuf>,
    load_case: String,
    run_gmsh: bool,
    run_ccx: bool,
    strict: bool,
}

fn find_repo_root() -> PathBuf {
    let mut dir = env::current_dir().unwrap_or_else(|_| PathBuf::from("."));
    for _ in 0..5 {
        if dir.join("hardware/specs/materials.json").is_file() {
            return dir;
        }
        if let Some(parent) = dir.parent() {
            dir = parent.to_path_buf();
        } else {
            break;
        }
    }
    env::current_dir().unwrap_or_else(|_| PathBuf::from("."))
}

fn parse_flags(args: &[String]) -> Result<CliOpts, String> {
    let mut opts = CliOpts {
        bike: "all".into(),
        precision_mm: 0.05,
        load_case: "all".into(),
        ..Default::default()
    };

    let mut i = 0;
    while i < args.len() {
        let a = args[i].as_str();
        match a {
            "--bike" => {
                i += 1;
                opts.bike = args.get(i).ok_or("--bike requires a value")?.clone();
            }
            "--glb" => opts.export_glb = true,
            "--tolerance-mm" => {
                i += 1;
                let v = args.get(i).ok_or("--tolerance-mm requires a float")?;
                opts.tolerance_mm = Some(
                    v.parse::<f32>()
                        .map_err(|_| format!("Invalid --tolerance-mm '{}'", v))?,
                );
            }
            "--rules" => {
                i += 1;
                opts.rules_path = Some(PathBuf::from(args.get(i).ok_or("--rules requires a path")?));
            }
            "--materials" => {
                i += 1;
                opts.materials_path =
                    Some(PathBuf::from(args.get(i).ok_or("--materials requires a path")?));
            }
            "--sweep" => opts.sweep = true,
            "--precision-mm" => {
                i += 1;
                let v = args.get(i).ok_or("--precision-mm requires a float")?;
                opts.precision_mm = v
                    .parse::<f32>()
                    .map_err(|_| format!("Invalid --precision-mm '{}'", v))?;
            }
            "--sync-mujoco" => opts.sync_mujoco = true,
            "--emit-ts" => opts.emit_ts = true,
            "--ts-out" => {
                i += 1;
                opts.ts_out = Some(PathBuf::from(args.get(i).ok_or("--ts-out requires a path")?));
                opts.emit_ts = true;
            }
            "--load-case" => {
                i += 1;
                opts.load_case = args.get(i).ok_or("--load-case requires a value")?.clone();
            }
            "--run-gmsh" => opts.run_gmsh = true,
            "--run-ccx" => opts.run_ccx = true,
            "--strict" => opts.strict = true,
            "-h" | "--help" => {
                print_usage();
                std::process::exit(0);
            }
            other => {
                return Err(format!("Unrecognized flag '{}'", other));
            }
        }
        i += 1;
    }
    Ok(opts)
}

fn print_usage() {
    println!(
        "sparky-cad 0.5.0 — Native Multi-Threaded Rust CAD, FEA & Cross-Discipline QA CLI\n\
         Usage:\n\
         \x20 sparky-cad enrich   --bike <id|all> [--glb] [--tolerance-mm 0.15] [--rules <path>]\n\
         \x20 sparky-cad verify   --bike <id|all> [--sweep] [--precision-mm 0.05]\n\
         \x20 sparky-cad mass     --bike <id|all> [--sync-mujoco] [--emit-ts] [--ts-out <path>]\n\
         \x20 sparky-cad fea      --bike <id|all> [--load-case all] [--run-gmsh] [--run-ccx]\n\
         \x20 sparky-cad qa       --bike <id|all> [--strict]\n\
         \x20 sparky-cad pipeline --bike <id|all> [--glb] [--sync-mujoco] [--run-gmsh] [--run-ccx] [--strict]"
    );
}

fn run_command(subcmd: &str, opts: &CliOpts, repo_root: &Path) -> Result<(), String> {
    if subcmd == "qa" {
        run_qa_command(repo_root, &opts.bike, opts.strict)?;
        return Ok(());
    }

    let targets = resolve_bike_targets(&opts.bike)?;
    let mats = load_materials_spec(repo_root, opts.materials_path.as_deref())?;
    let rules = load_generative_rules(repo_root, opts.rules_path.as_deref())?;

    match subcmd {
        "enrich" => {
            for t in &targets {
                let sum = run_enrich(repo_root, t, &rules, opts.export_glb, opts.tolerance_mm)?;
                println!(
                    "[enrich] {:14} stls={} hero_glbs={} ({:.1} KB, max_tris={})",
                    sum.model_id,
                    sum.stl_enriched_count,
                    sum.hero_glb_count,
                    sum.hero_glb_total_bytes as f64 / 1024.0,
                    sum.max_hero_tris
                );
            }
        }
        "verify" => {
            for t in &targets {
                let rep = run_verify(repo_root, t, opts.sweep, opts.precision_mm)?;
                println!(
                    "[verify] {:14} parts={} watertight={}/{} contacts={} sweeps={}",
                    rep.model_id,
                    rep.parts_audited,
                    rep.watertight_parts,
                    rep.parts_audited,
                    rep.pairwise_contacts.len(),
                    rep.sweep_checks.len()
                );
            }
        }
        "mass" => {
            let mut phys_map: HashMap<String, PhysicsArtifactFile> = HashMap::new();
            for t in &targets {
                let art = run_mass_for_bike(repo_root, t, &mats, opts.sync_mujoco)?;
                println!(
                    "[mass]   {:14} mass={:.2} kg cog=[{:.3},{:.3},{:.3}] split={:.1}/{:.1}% stls={} mj_sync={} src={}",
                    art.model_id,
                    art.vehicle_report.total_mass_kg,
                    art.vehicle_report.cog_world[0],
                    art.vehicle_report.cog_world[1],
                    art.vehicle_report.cog_world[2],
                    art.vehicle_report.front_weight_pct,
                    art.vehicle_report.rear_weight_pct,
                    art.stl_parts_integrated,
                    art.mujoco_synced.len(),
                    art.source
                );
                phys_map.insert(art.model_id.clone(), art);
            }
            if opts.emit_ts {
                let out = emit_generated_physics_ts(
                    repo_root,
                    opts.ts_out.as_deref(),
                    &mats,
                    &phys_map,
                    &HashMap::new(),
                )?;
                println!("[mass]   emitted {}", out.display());
            }
        }
        "fea" => {
            for t in &targets {
                let art = run_fea_for_bike(
                    repo_root,
                    t,
                    &mats,
                    &opts.load_case,
                    opts.run_gmsh,
                    opts.run_ccx,
                )?;
                let solid_str = art
                    .solid_fea
                    .as_ref()
                    .map(|s| {
                        format!(
                            " solid={}({} C3D10, {} nodes, {})",
                            s.part_id, s.c3d10_elements, s.total_nodes, s.status
                        )
                    })
                    .unwrap_or_default();
                println!(
                    "[fea]    {:14} worst_fos={:.2} peak={:.1} MPa ({}) pass={}{}",
                    art.model_id,
                    art.worst_min_fos,
                    art.worst_peak_von_mises_mpa,
                    art.worst_load_case,
                    art.all_iso4210_pass,
                    solid_str
                );
            }
        }
        "pipeline" => {
            let mut phys_map: HashMap<String, PhysicsArtifactFile> = HashMap::new();
            let mut fea_map: HashMap<String, BikeFeaArtifact> = HashMap::new();
            for t in &targets {
                let en = run_enrich(repo_root, t, &rules, true, opts.tolerance_mm)?;
                let vf = run_verify(repo_root, t, true, opts.precision_mm)?;
                let ms = run_mass_for_bike(repo_root, t, &mats, opts.sync_mujoco)?;
                let fa = run_fea_for_bike(
                    repo_root,
                    t,
                    &mats,
                    &opts.load_case,
                    true,
                    opts.run_ccx,
                )?;

                let solid_info = fa
                    .solid_fea
                    .as_ref()
                    .map(|s| format!(" gmsh={}({})", s.c3d10_elements, s.status))
                    .unwrap_or_default();
                println!(
                    "[pipeline] {:13} enrich={}/{}glb({:.1}KB) verify={}/{}wt mass={:.2}kg({}) fos={:.2} peak={:.1}MPa{}",
                    t.model_id,
                    en.stl_enriched_count,
                    en.hero_glb_count,
                    en.hero_glb_total_bytes as f64 / 1024.0,
                    vf.watertight_parts,
                    vf.parts_audited,
                    ms.vehicle_report.total_mass_kg,
                    ms.source,
                    fa.worst_min_fos,
                    fa.worst_peak_von_mises_mpa,
                    solid_info
                );
                phys_map.insert(t.model_id.clone(), ms);
                fea_map.insert(t.model_id.clone(), fa);
            }
            let ts_path = emit_generated_physics_ts(
                repo_root,
                opts.ts_out.as_deref(),
                &mats,
                &phys_map,
                &fea_map,
            )?;
            println!("[pipeline] emitted {}", ts_path.display());
            run_qa_command(repo_root, &opts.bike, opts.strict)?;
        }
        other => {
            return Err(format!("Unknown subcommand '{}'. Run --help for usage.", other));
        }
    }
    Ok(())
}

fn main() -> ExitCode {
    let args: Vec<String> = env::args().skip(1).collect();
    if args.is_empty() || args[0] == "-h" || args[0] == "--help" {
        print_usage();
        return ExitCode::SUCCESS;
    }

    let subcmd = args[0].as_str();
    let opts = match parse_flags(&args[1..]) {
        Ok(o) => o,
        Err(e) => {
            eprintln!("ERROR: {}", e);
            return ExitCode::from(2);
        }
    };

    let repo_root = find_repo_root();
    match run_command(subcmd, &opts, &repo_root) {
        Ok(()) => ExitCode::SUCCESS,
        Err(e) => {
            eprintln!("ERROR: {}", e);
            ExitCode::from(1)
        }
    }
}
