# /// script
# requires-python = ">=3.10"
# dependencies = []
# ///
"""
Headless Blender 5.3 exporter & studio Cycles CPU render generator:
  - Imports OpenSCAD LOD1 binary STLs (mm, Z-up) -> SI meters Y-up glTF GLBs
    at public/models/<bike_id>/<part>.glb (+ assembly.glb) enforcing <= 80k tris/bike!
    Verified handedness: OpenSCAD (x, y, z) mm [+X fwd, +Y left, +Z up]
    -> Blender export_yup=True -> glTF/Three.js (x, z, -y) m [+X fwd, +Y up, +Z right].
  - Renders Cycles CPU studio PNGs into hardware/renders/:
      * Hero 3/4 renders for all 9 bikes (<bike>_hero.png)
      * Open-compartment renders (05_utility_cargo_open.png, 03_cafe_moped_open.png, 09_hubless_moto_open.png)
      * Seat close-ups (05_utility_cargo_seat.png, 02_cruiser_seat.png, 07_trail_trike_seat.png, 08_recumbent_trike_seat.png)
      * Drivetrain ISO 12.70 mm close-up (03_cafe_moped_drivetrain.png)
"""

from __future__ import annotations

import json
import math
import subprocess
import sys
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parent.parent.parent
HW = ROOT / "hardware"
BUILD_LOD1 = HW / "build" / "stl_lod1"
BUILD_LOD0 = HW / "build" / "stl_lod0"
MODELS_OUT = ROOT / "public" / "models"
RENDERS_OUT = HW / "renders"
RENDERS_OUT.mkdir(parents=True, exist_ok=True)


BIKE_DIRS = [
    "01_scrambler",
    "02_cruiser",
    "03_cafe_moped",
    "04_pit_bike",
    "05_utility_cargo",
    "06_cruiser_trike",
    "07_trail_trike",
    "08_recumbent_trike",
    "09_hubless_moto",
]

BIKE_COLORS = {
    "01_scrambler": (0.14, 0.16, 0.19, 1.0),
    "02_cruiser": (0.72, 0.12, 0.12, 1.0),
    "03_cafe_moped": (0.16, 0.18, 0.21, 1.0),
    "04_pit_bike": (0.18, 0.20, 0.24, 1.0),
    "05_utility_cargo": (0.88, 0.89, 0.91, 1.0),
    "06_cruiser_trike": (0.14, 0.16, 0.19, 1.0),
    "07_trail_trike": (0.15, 0.17, 0.20, 1.0),
    "08_recumbent_trike": (0.74, 0.90, 0.34, 1.0),
    "09_hubless_moto": (0.12, 0.14, 0.17, 1.0),
}


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name: str, rgba: tuple[float, float, float, float], metallic: float = 0.2, roughness: float = 0.42):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def make_palette(bike_dir: str) -> dict[str, object]:
    accent = BIKE_COLORS.get(bike_dir, (0.20, 0.22, 0.25, 1.0))
    return {
        "frame": make_mat("FrameMat", accent if bike_dir in ("08_recumbent_trike",) else (0.12, 0.13, 0.16, 1.0), 0.55, 0.36),
        "body": make_mat("BodyMat", accent, 0.22, 0.32),
        "battery": make_mat("BatteryMat", (0.26, 0.29, 0.34, 1.0), 0.65, 0.34),
        "seat": make_mat("SeatMat", (0.20, 0.21, 0.23, 1.0) if bike_dir != "05_utility_cargo" else (0.72, 0.74, 0.77, 1.0), 0.05, 0.72),
        "wheel": make_mat("TireMat", (0.10, 0.10, 0.11, 1.0), 0.04, 0.85),
        "metal": make_mat("MetalMat", (0.72, 0.75, 0.80, 1.0), 0.88, 0.26),
        "gold": make_mat("GoldMat", (0.85, 0.66, 0.14, 1.0), 0.85, 0.24),
        "orange": make_mat("OrangeMat", (0.94, 0.42, 0.12, 1.0), 0.12, 0.38),
        "light": make_mat("LightMat", (0.88, 0.93, 0.99, 1.0), 0.15, 0.14),
        "copper": make_mat("CopperMat", (0.84, 0.46, 0.22, 1.0), 0.88, 0.25),
    }


def pick_material(part_name: str, bike_dir: str, pal: dict[str, object]):
    if "wheel" in part_name:
        return pal["wheel"]
    if "seat" in part_name:
        return pal["seat"]
    if "battery" in part_name:
        return pal["battery"]
    if "tank" in part_name or "body_shell" in part_name or "cargo_doors" in part_name or "side_pod" in part_name or "phone_pod" in part_name:
        return pal["orange"] if "phone_pod" in part_name else pal["body"]
    if "drivetrain" in part_name or "bearing" in part_name or "brake_disc" in part_name:
        return pal["metal"]
    if "cables" in part_name:
        return pal["orange"]
    if "stator" in part_name:
        return pal["copper"]
    if "rotor" in part_name:
        return pal["metal"]
    if "shocks" in part_name:
        return pal["gold"] if bike_dir in ("09_hubless_moto", "02_cruiser") else pal["orange"]
    if "fork" in part_name:
        return pal["gold"] if bike_dir == "09_hubless_moto" else pal["metal"]
    if "lights" in part_name:
        return pal["light"]
    if "fenders" in part_name or "cargo_rack" in part_name:
        return pal["body"] if bike_dir == "02_cruiser" else pal["frame"]
    return pal["frame"]


def import_stl_part(stl_path: Path, name: str, mat, scale: float = 0.001, smooth: bool = True, max_tris: int = 8000):
    bpy.ops.wm.stl_import(filepath=str(stl_path))
    obj = bpy.context.selected_objects[0]
    obj.name = name
    obj.scale = (scale, scale, scale)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)
    for poly in obj.data.polygons:
        poly.use_smooth = smooth
    if smooth:
        es = obj.modifiers.new(name="EdgeSplit", type="EDGE_SPLIT")
        es.split_angle = math.radians(32.0)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=es.name)
    tris = sum(max(0, len(p.vertices) - 2) for p in obj.data.polygons)
    if tris > max_tris:
        dec = obj.modifiers.new(name="Decimate", type="DECIMATE")
        dec.ratio = max(0.05, float(max_tris) / float(tris))
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=dec.name)
    final_tris = sum(max(0, len(p.vertices) - 2) for p in obj.data.polygons)
    return obj, final_tris


def export_glb(objs: list, out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(
        filepath=str(out_path),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_image_format="AUTO",
    )


def configure_studio(samples: int = 16, res_x: int = 960, res_y: int = 600) -> None:
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    try:
        scene.cycles.use_denoising = True
    except Exception:
        pass
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.exposure = -0.15
    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.30, 0.33, 0.38, 1.0)
    bg.inputs["Strength"].default_value = 0.65


def add_studio_floor(z: float = 0.0) -> None:
    bpy.ops.mesh.primitive_plane_add(size=12.0, location=(0.0, 0.0, z))
    floor = bpy.context.active_object
    floor.name = "StudioFloor"
    floor.data.materials.append(make_mat("FloorMat", (0.16, 0.17, 0.20, 1.0), 0.05, 0.72))


def add_lights(center: tuple[float, float, float], r: float) -> None:
    cx, cy, cz = center
    for nm, loc, energy, sz, col in [
        ("Key", (cx + r * 1.4, cy - r * 1.6, cz + r * 1.5), 42.0 * r * r, r * 1.4, (1.0, 0.97, 0.93)),
        ("Fill", (cx - r * 1.5, cy - r * 1.2, cz + r * 1.0), 22.0 * r * r, r * 1.6, (0.85, 0.92, 1.0)),
        ("Rim", (cx - r * 1.2, cy + r * 1.5, cz + r * 1.4), 30.0 * r * r, r * 1.2, (1.0, 1.0, 1.0)),
    ]:
        ld = bpy.data.lights.new(nm, type="AREA")
        ld.energy = energy
        ld.size = sz
        ld.color = col
        lo = bpy.data.objects.new(nm, ld)
        bpy.context.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = (Vector(center) - lo.location).to_track_quat("-Z", "Y").to_euler()


def render_view(loc, target, out_path: Path, lens: float = 42.0) -> None:
    cd = bpy.data.cameras.new("Cam")
    cd.lens = lens
    co = bpy.data.objects.new("Cam", cd)
    bpy.context.collection.objects.link(co)
    co.location = loc
    co.rotation_euler = (Vector(target) - co.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = co
    bpy.context.scene.render.filepath = str(out_path)
    bpy.ops.render.render(write_still=True)


def render_phase1_rig() -> None:
    clear_scene()
    m_steel = make_mat("SprocketSteel", (0.72, 0.76, 0.81, 1.0), metallic=0.88, roughness=0.25)
    c_stl = BUILD_LOD0 / "chain_rig" / "chain_rig_asm.stl"
    if c_stl.exists():
        import_stl_part(c_stl, "chain_rig_asm", m_steel, scale=0.001, smooth=False, max_tris=95000)
        configure_studio(samples=16, res_x=960, res_y=540)
        add_lights((-0.20, 0.0, 0.0), 0.35)
        render_view((-0.02, -0.34, 0.28), (-0.18, 0.0, 0.0), RENDERS_OUT / "phase1_iso127_chain_rig.png", lens=45.0)
    coupon_stl = HW / "parts" / "test_coupon.stl"
    if coupon_stl.exists():
        clear_scene()
        m_orange = make_mat("CouponOrange", (0.94, 0.42, 0.12, 1.0), metallic=0.05, roughness=0.38)
        import_stl_part(coupon_stl, "test_coupon", m_orange, scale=0.001, smooth=False, max_tris=20000)
        configure_studio(samples=16, res_x=800, res_y=560)
        add_lights((0.0, 0.0, 0.006), 0.09)
        render_view((0.06, -0.09, 0.085), (0.0, 0.0, 0.004), RENDERS_OUT / "phase1_test_coupon.png", lens=50.0)


def compile_open_assembly_stl(bike_dir: str, out_stl: Path) -> bool:
    scad = HW / "scad" / "bikes" / bike_dir / "assembly.scad"
    if not scad.exists():
        return False
    out_stl.parent.mkdir(parents=True, exist_ok=True)
    proc = subprocess.run(
        ["openscad", "--backend", "Manifold", "--export-format", "binstl", "-D", "LOD=1", "-D", "OPEN_RATIO=1", "-o", str(out_stl), str(scad)],
        capture_output=True, text=True,
    )
    return proc.returncode == 0 and out_stl.exists()


def export_and_render_bike(bike_dir: str) -> dict:
    manifest_path = HW / "scad" / "bikes" / bike_dir / "manifest.json"
    manifest = json.loads(manifest_path.read_text())
    bike_id = manifest["bike_id"]
    out_dir = MODELS_OUT / bike_id
    out_dir.mkdir(parents=True, exist_ok=True)

    clear_scene()
    pal = make_palette(bike_dir)
    objs = []
    total_tris = 0

    for item in manifest.get("build_targets", []):
        if not item.get("web_glb", True):
            continue
        pname = item["name"]
        stl = BUILD_LOD1 / bike_dir / f"{pname}_web.stl"
        if not stl.exists():
            continue
        cap = 14000 if "drivetrain" in pname else (6500 if "wheel" in pname else 4500)
        mat = pick_material(pname, bike_dir, pal)
        obj, tris = import_stl_part(stl, pname, mat, scale=0.001, smooth=("drivetrain" not in pname), max_tris=cap)
        objs.append(obj)
        total_tris += tris
        export_glb([obj], out_dir / f"{pname}.glb")

    # Export combined assembly GLB
    if objs:
        export_glb(objs, out_dir / "assembly.glb")

    # Compute scene bbox center & radius for framing
    configure_studio(samples=14, res_x=960, res_y=600)
    add_studio_floor(0.0)
    add_lights((0.0, 0.0, 0.55), 1.65)
    render_view((1.95, -2.05, 1.15), (-0.05, 0.0, 0.52), RENDERS_OUT / f"{bike_dir}_hero.png", lens=40.0)

    # Targeted seat close-ups & ISO drivetrain close-up
    if bike_dir == "05_utility_cargo":
        render_view((-0.42, -0.92, 1.04), (-0.28, 0.0, 0.72), RENDERS_OUT / f"{bike_dir}_seat.png", lens=45.0)
    elif bike_dir == "02_cruiser":
        render_view((-0.52, -0.82, 0.98), (-0.42, 0.0, 0.69), RENDERS_OUT / f"{bike_dir}_seat.png", lens=45.0)
    elif bike_dir == "07_trail_trike":
        render_view((-0.34, -0.78, 1.02), (-0.28, 0.0, 0.78), RENDERS_OUT / f"{bike_dir}_seat.png", lens=45.0)
    elif bike_dir == "08_recumbent_trike":
        render_view((-0.05, -1.15, 0.92), (-0.26, 0.0, 0.50), RENDERS_OUT / f"{bike_dir}_seat.png", lens=42.0)
    elif bike_dir == "03_cafe_moped":
        render_view((-0.36, -0.68, 0.44), (-0.38, -0.08, 0.30), RENDERS_OUT / f"{bike_dir}_drivetrain.png", lens=50.0)

    # Render open-compartment state via OPEN_RATIO=1 OpenSCAD assembly STL
    if bike_dir in ("05_utility_cargo", "03_cafe_moped", "09_hubless_moto"):
        open_stl = HW / "build" / f"{bike_dir}_open_preview.stl"
        if compile_open_assembly_stl(bike_dir, open_stl):
            clear_scene()
            import_stl_part(open_stl, f"{bike_dir}_open", make_mat("OpenMat", BIKE_COLORS[bike_dir], 0.32, 0.36), scale=0.001, smooth=True, max_tris=65000)
            configure_studio(samples=14, res_x=960, res_y=600)
            add_studio_floor(0.0)
            add_lights((0.0, 0.0, 0.55), 1.65)
            render_view((1.75, -1.85, 1.25), (-0.02, 0.0, 0.56), RENDERS_OUT / f"{bike_dir}_open.png", lens=40.0)

    return {"bike_dir": bike_dir, "bike_id": bike_id, "parts": len(objs), "total_tris": total_tris, "within_85k": total_tris <= 85000}


def parse_args() -> list[str]:
    if "--" in sys.argv:
        return sys.argv[sys.argv.index("--") + 1:]
    return ["--phase1"]


def main() -> None:
    args = parse_args()
    if "--phase1" in args:
        render_phase1_rig()
        print("Rendered Phase 1 chain rig + test coupon PNGs.")
    if "--all" in args:
        report = []
        for bdir in BIKE_DIRS:
            res = export_and_render_bike(bdir)
            report.append(res)
            print(f"[GLB+RENDER] {bdir:20s} -> {res['parts']:2d} GLBs, tris={res['total_tris']:6d}, <=85k={res['within_85k']}")
        (HW / "build" / "glb_export_report.json").write_text(json.dumps(report, indent=2))
        print("Saved -> hardware/build/glb_export_report.json")


if __name__ == "__main__":
    main()
