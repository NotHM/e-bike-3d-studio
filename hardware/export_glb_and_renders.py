"""
Headless Blender 5.3 script:
  1. Exports Y-up SI-meter GLBs to public/models/{aww,mt1,s7}/*.glb (each <= 10k tris, < 1.5 MB)
  2. Renders clean Cycles CPU studio hero PNGs to hardware/renders/*.png
Uses Blender 5.x-safe APIs (export_image_format="AUTO", no removed export_textures).
"""

from __future__ import annotations

import math
import os
import sys
from pathlib import Path

import bpy
from mathutils import Euler, Vector

ROOT = Path(__file__).resolve().parent.parent
PARTS = ROOT / "hardware" / "parts"
RENDERS = ROOT / "hardware" / "renders"
MODELS = ROOT / "public" / "models"
RENDERS.mkdir(parents=True, exist_ok=True)
for sub in ("aww", "mt1", "s7"):
    (MODELS / sub).mkdir(parents=True, exist_ok=True)


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_mat(name: str, rgba: tuple[float, float, float, float], metallic: float = 0.0, roughness: float = 0.35, emission: tuple[float, float, float, float] | None = None, emission_strength: float = 0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def import_stl(path: Path, name: str, mat, scale: float = 0.001, smooth: bool = True, max_tris: int = 5500):
    bpy.ops.wm.stl_import(filepath=str(path))
    obj = bpy.context.selected_objects[0]
    obj.name = name
    obj.scale = (scale, scale, scale)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)
    # Set crisp CAD shading: smooth fillets + sharp flat planes via EdgeSplit modifier
    for poly in obj.data.polygons:
        poly.use_smooth = smooth
    if smooth:
        es = obj.modifiers.new(name="EdgeSplit", type="EDGE_SPLIT")
        es.split_angle = math.radians(32.0)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=es.name)
    # Tri count & optional safe decimation
    tri_count = sum(max(0, len(p.vertices) - 2) for p in obj.data.polygons)
    if tri_count > max_tris:
        mod = obj.modifiers.new(name="Decimate", type="DECIMATE")
        mod.ratio = max(0.15, float(max_tris) / float(tri_count))
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    final_tris = sum(max(0, len(p.vertices) - 2) for p in obj.data.polygons)
    print(f"  imported {name}: {tri_count} -> {final_tris} tris")
    return obj


def export_glb(objs: list, out_path: Path) -> None:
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
    print(f"  exported GLB -> {out_path} ({out_path.stat().st_size/1024:.1f} KB)")


def configure_studio(res_x: int = 960, res_y: int = 640, samples: int = 24) -> None:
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
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
    scene.view_settings.exposure = -0.35
    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.30, 0.34, 0.40, 1.0)
    bg.inputs["Strength"].default_value = 0.45


def add_softbox_rig(center: tuple[float, float, float], radius: float) -> None:
    cx, cy, cz = center
    lights = [
        ("KeyLight", (cx + radius * 1.4, cy - radius * 1.5, cz + radius * 1.6), 34.0 * radius * radius, radius * 1.4, (1.0, 0.97, 0.93)),
        ("FillLight", (cx - radius * 1.6, cy - radius * 1.2, cz + radius * 0.9), 14.0 * radius * radius, radius * 1.6, (0.82, 0.90, 1.0)),
        ("RimLight", (cx - radius * 1.2, cy + radius * 1.6, cz + radius * 1.4), 26.0 * radius * radius, radius * 1.2, (1.0, 1.0, 1.0)),
    ]
    for name, loc, energy, size, col in lights:
        ldata = bpy.data.lights.new(name=name, type="AREA")
        ldata.energy = energy
        ldata.size = size
        ldata.color = col
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        bpy.context.collection.objects.link(lobj)
        lobj.location = loc
        direction = Vector(center) - lobj.location
        lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def add_floor(z_min: float) -> None:
    bpy.ops.mesh.primitive_plane_add(size=6.0, location=(0.0, 0.0, z_min - 0.002))
    fl = bpy.context.active_object
    fl.name = "StudioFloor"
    fl.data.materials.append(make_pbr_mat("FloorMat", (0.20, 0.23, 0.28, 1.0), metallic=0.05, roughness=0.48))


def aim_camera(loc: tuple[float, float, float], target: tuple[float, float, float], lens: float = 42.0) -> None:
    cdata = bpy.data.cameras.new("Camera")
    cdata.lens = lens
    cobj = bpy.data.objects.new("Camera", cdata)
    bpy.context.collection.objects.link(cobj)
    cobj.location = loc
    direction = Vector(target) - cobj.location
    cobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cobj


def render_png(out_path: Path) -> None:
    bpy.context.scene.render.filepath = str(out_path)
    bpy.ops.render.render(write_still=True)
    print(f"  rendered PNG -> {out_path}")


def build_aww() -> None:
    print("=== AWW Monocoque ===")
    clear_scene()
    m_white = make_pbr_mat("SatinFairingWhite", (0.94, 0.945, 0.955, 1.0), metallic=0.02, roughness=0.26)
    m_coral = make_pbr_mat("CoralTray", (0.92, 0.34, 0.25, 1.0), metallic=0.0, roughness=0.40)

    arch = import_stl(PARTS / "aww_monocoque_arch.stl", "aww_monocoque_arch", m_white, max_tris=6800)
    tray = import_stl(PARTS / "aww_coral_tray.stl", "aww_coral_tray", m_coral, smooth=False, max_tris=1400)
    lid = import_stl(PARTS / "aww_hatch_lid.stl", "aww_hatch_lid", m_white, max_tris=1400)
    export_glb([arch, tray, lid], MODELS / "aww" / "aww_body_shell.glb")

    configure_studio(samples=20)
    add_floor(0.30)
    add_softbox_rig((0.08, 0.0, 0.65), 0.72)
    aim_camera((0.88, -0.92, 0.96), (0.08, 0.0, 0.66), lens=44.0)
    render_png(RENDERS / "aww_monocoque_hero.png")


def build_mt1() -> None:
    print("=== MT1 Battery & Slotted Truss ===")
    clear_scene()
    m_gun = make_pbr_mat("AnodizedGunmetal", (0.045, 0.052, 0.065, 1.0), metallic=0.38, roughness=0.46)
    m_billet = make_pbr_mat("CncBillet", (0.58, 0.62, 0.67, 1.0), metallic=0.72, roughness=0.30)
    m_rgb = make_pbr_mat("RgbLightPipe", (0.18, 0.92, 1.0, 1.0), metallic=0.0, roughness=0.18, emission=(0.15, 0.85, 1.0, 1.0), emission_strength=4.0)

    case = import_stl(PARTS / "mt1_battery_case.stl", "mt1_battery_case", m_gun, max_tris=5500)
    cradle = import_stl(PARTS / "mt1_battery_cradle.stl", "mt1_battery_cradle", m_billet, smooth=False, max_tris=1500)
    p_l = import_stl(PARTS / "mt1_rgb_pipe_L.stl", "mt1_rgb_pipe_L", m_rgb, smooth=True, max_tris=800)
    p_r = import_stl(PARTS / "mt1_rgb_pipe_R.stl", "mt1_rgb_pipe_R", m_rgb, smooth=True, max_tris=800)
    export_glb([case, cradle, p_l, p_r], MODELS / "mt1" / "mt1_battery.glb")

    # Hero render includes MT1 slotted rear truss plate positioned clearly beside battery
    truss = import_stl(PARTS / "mt1_rear_truss_plate.stl", "mt1_rear_truss_plate", m_gun, smooth=False, max_tris=2000)
    truss.rotation_euler = Euler((math.radians(90), math.radians(-16), 0.0), "XYZ")
    truss.location = (-0.08, 0.0, 0.62)

    configure_studio(samples=20)
    add_floor(0.28)
    add_softbox_rig((0.12, 0.0, 0.54), 0.58)
    aim_camera((0.76, -0.70, 0.72), (0.08, 0.0, 0.55), lens=48.0)
    render_png(RENDERS / "mt1_battery_truss_hero.png")


def build_s7_and_t73() -> None:
    print("=== S7 Phone Pod GLB + S7/T73 Upgrade Kit Hero ===")
    clear_scene()
    m_pod = make_pbr_mat("LightGrayShell", (0.70, 0.73, 0.77, 1.0), metallic=0.10, roughness=0.40)
    m_orange = make_pbr_mat("SafetyOrange", (0.95, 0.36, 0.08, 1.0), metallic=0.05, roughness=0.36)
    m_gun = make_pbr_mat("GunmetalClamp", (0.20, 0.22, 0.25, 1.0), metallic=0.55, roughness=0.36)

    rail_slope = math.atan2(0.19, 0.81)  # +0.230417 rad in Three.js Z

    pod = import_stl(PARTS / "s7_pod_body.stl", "s7_pod_body", m_pod, max_tris=4000)
    cradle = import_stl(PARTS / "s7_phone_cradle_visor.stl", "s7_phone_cradle_visor", m_orange, smooth=False, max_tris=3500)

    # Align S7 pod assembly to buildS7Moped.ts world coordinates:
    # Local pod frame Z_up shifted -0.040 m, rotated around Blender Y by -rail_slope (maps to Three.js +Z!),
    # then placed at (0.168, 0.0, 0.914) in Blender Z-up -> exported Y-up glTF (0.168, 0.914, 0.0)!
    parent = bpy.data.objects.new("s7_phone_pod_root", None)
    bpy.context.collection.objects.link(parent)
    for o in (pod, cradle):
        o.location = (0.0, 0.0, -0.040)
        o.parent = parent
    parent.location = (0.168, 0.0, 0.914)
    parent.rotation_euler = Euler((0.0, -rail_slope, 0.0), "XYZ")
    bpy.context.view_layer.update()

    # Export world-baked S7 phone pod GLB
    export_glb([parent, pod, cradle], MODELS / "s7" / "s7_phone_pod.glb")

    # Re-center for clean tabletop hero render alongside T73 retention bracket + clamp + keeper + coupon
    clear_scene()
    m_pod = make_pbr_mat("LightGrayShell", (0.76, 0.78, 0.81, 1.0), metallic=0.05, roughness=0.40)
    m_orange = make_pbr_mat("SafetyOrange", (0.95, 0.36, 0.08, 1.0), metallic=0.0, roughness=0.35)
    m_dark = make_pbr_mat("AnodizedGray", (0.28, 0.31, 0.36, 1.0), metallic=0.2, roughness=0.42)

    p_body = import_stl(PARTS / "s7_pod_body.stl", "s7_pod_body", m_pod, smooth=True)
    p_cradle = import_stl(PARTS / "s7_phone_cradle_visor.stl", "s7_phone_cradle_visor", m_orange, smooth=False)
    p_clamp = import_stl(PARTS / "s7_rail_clamp.stl", "s7_rail_clamp", m_dark, smooth=False)
    p_clamp.location = (-0.19, -0.10, 0.0)
    p_clip = import_stl(PARTS / "s7_keeper_clip.stl", "s7_keeper_clip", m_orange, smooth=False)
    p_clip.location = (-0.12, -0.12, 0.0)
    p_t73 = import_stl(PARTS / "t73_battery_retention_bracket.stl", "t73_battery_retention_bracket", m_pod, smooth=False)
    p_t73.location = (0.19, -0.02, 0.0)
    p_coupon = import_stl(PARTS / "test_coupon.stl", "test_coupon", m_orange, smooth=False)
    p_coupon.location = (0.04, -0.14, 0.0)

    configure_studio(samples=20)
    add_floor(0.0)
    add_softbox_rig((0.02, -0.03, 0.06), 0.38)
    aim_camera((0.36, -0.52, 0.34), (0.02, -0.02, 0.05), lens=46.0)
    render_png(RENDERS / "s7_t73_upgrade_hero.png")


if __name__ == "__main__":
    build_aww()
    build_mt1()
    build_s7_and_t73()
    print("=== DONE BLENDER EXPORTS & RENDERS ===")
