"""
Blender 3.6 / 4.x headless asset generator for Counter-Strike 1.6 (de_dust2).
Run on macOS:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python blender/build_cs16_assets.py

Generates PBR .glb models in public/models/ with proper scale, bevels, smooth shading,
and named hitbox meshes ('Head' / 'Body') for accurate headshot detection.
"""
import os
import math
import bpy
from mathutils import Vector

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_mat(name, base_color, metallic=0.0, roughness=0.6, emission=None):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = 4.0
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission, 1.0)
    return mat


def add_box(name, size, loc, rot=(0, 0, 0), mat=None, bevel=0.004):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        mod = obj.modifiers.new(name="Bevel", type="BEVEL")
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_cyl(name, radius, depth, loc, rot=(0, 0, 0), mat=None, verts=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    for p in obj.data.polygons:
        p.use_smooth = True
    if mat:
        obj.data.materials.append(mat)
    return obj


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
    )
    print(f"[CS1.6 Blender] Exported {path}")


def add_fp_arms(mats):
    # Classic CS 1.6 right forearm + fingerless tactical glove (pointing -Y in Blender -> -Z in glTF Y-up)
    add_box("Sleeve", (0.082, 0.32, 0.082), (0.23, 0.16, -0.25), rot=(-0.15, 0.0, 0.16), mat=mats["sleeve"], bevel=0.012)
    add_box("GloveR", (0.072, 0.095, 0.072), (0.20, 0.34, -0.21), rot=(0.0, 0.0, 0.08), mat=mats["glove"], bevel=0.01)
    add_box("ThumbR", (0.024, 0.055, 0.024), (0.16, 0.37, -0.18), rot=(0.2, 0.0, 0.3), mat=mats["skin"], bevel=0.005)


def common_weapon_mats():
    return {
        "dark_steel": make_pbr_mat("DarkSteel", (0.11, 0.12, 0.14), metallic=0.88, roughness=0.34),
        "gunmetal": make_pbr_mat("GunMetal", (0.22, 0.24, 0.27), metallic=0.85, roughness=0.38),
        "chrome": make_pbr_mat("Chrome", (0.68, 0.71, 0.74), metallic=0.95, roughness=0.18),
        "wood": make_pbr_mat("AKWood", (0.42, 0.19, 0.07), metallic=0.0, roughness=0.45),
        "polymer": make_pbr_mat("Polymer", (0.09, 0.095, 0.10), metallic=0.05, roughness=0.62),
        "olive": make_pbr_mat("AWPOlive", (0.18, 0.27, 0.14), metallic=0.05, roughness=0.55),
        "lens": make_pbr_mat("Lens", (0.05, 0.14, 0.24), metallic=0.2, roughness=0.08),
        "sleeve": make_pbr_mat("Sleeve", (0.17, 0.20, 0.16), metallic=0.0, roughness=0.85),
        "glove": make_pbr_mat("Glove", (0.08, 0.085, 0.08), metallic=0.0, roughness=0.72),
        "skin": make_pbr_mat("Skin", (0.64, 0.45, 0.34), metallic=0.0, roughness=0.65),
        "led": make_pbr_mat("C4LED", (0.95, 0.08, 0.06), metallic=0.0, roughness=0.2, emission=(1.0, 0.08, 0.05)),
    }


def build_ak47():
    clear_scene()
    m = common_weapon_mats()
    add_fp_arms(m)
    # Note: In Blender +Y maps to -Z (forward) in glTF Y-up export
    add_box("Receiver", (0.054, 0.34, 0.074), (0.20, 0.48, -0.165), mat=m["dark_steel"], bevel=0.005)
    add_box("DustCover", (0.048, 0.28, 0.026), (0.20, 0.46, -0.122), mat=m["gunmetal"], bevel=0.006)
    add_box("Stock", (0.044, 0.22, 0.082), (0.20, 0.24, -0.185), rot=(-0.12, 0, 0), mat=m["wood"], bevel=0.008)
    add_box("PistolGrip", (0.036, 0.058, 0.115), (0.20, 0.38, -0.235), rot=(0.32, 0, 0), mat=m["wood"], bevel=0.006)
    add_box("HandguardLow", (0.052, 0.22, 0.054), (0.20, 0.74, -0.172), mat=m["wood"], bevel=0.008)
    add_box("HandguardTop", (0.044, 0.19, 0.036), (0.20, 0.74, -0.132), mat=m["wood"], bevel=0.008)
    add_cyl("Barrel", 0.012, 0.34, (0.20, 0.96, -0.155), rot=(math.pi / 2, 0, 0), mat=m["dark_steel"])
    add_cyl("GasTube", 0.010, 0.18, (0.20, 0.87, -0.130), rot=(math.pi / 2, 0, 0), mat=m["gunmetal"])
    add_box("FrontSight", (0.012, 0.028, 0.055), (0.20, 1.07, -0.125), mat=m["dark_steel"], bevel=0.002)
    # Iconic banana magazine (2 angled segments)
    add_box("MagTop", (0.032, 0.068, 0.11), (0.20, 0.57, -0.245), rot=(0.24, 0, 0), mat=m["wood"], bevel=0.005)
    add_box("MagBot", (0.030, 0.066, 0.11), (0.20, 0.61, -0.335), rot=(0.48, 0, 0), mat=m["wood"], bevel=0.005)
    # Support left hand under handguard
    add_box("GloveL", (0.070, 0.095, 0.065), (0.185, 0.72, -0.215), rot=(0, 0, -0.2), mat=m["glove"], bevel=0.01)
    export_glb("ak47.glb")


def build_m4a1():
    clear_scene()
    m = common_weapon_mats()
    add_fp_arms(m)
    add_box("Receiver", (0.056, 0.32, 0.078), (0.20, 0.47, -0.165), mat=m["dark_steel"], bevel=0.005)
    add_box("CarryHandle", (0.032, 0.18, 0.042), (0.20, 0.46, -0.105), mat=m["gunmetal"], bevel=0.004)
    add_box("PistolGrip", (0.036, 0.055, 0.11), (0.20, 0.38, -0.235), rot=(0.28, 0, 0), mat=m["polymer"], bevel=0.006)
    add_cyl("Handguard", 0.032, 0.25, (0.20, 0.73, -0.158), rot=(math.pi / 2, 0, 0), mat=m["polymer"])
    add_cyl("Barrel", 0.012, 0.26, (0.20, 0.94, -0.158), rot=(math.pi / 2, 0, 0), mat=m["dark_steel"])
    add_box("FrontSight", (0.012, 0.032, 0.062), (0.20, 0.90, -0.125), mat=m["dark_steel"], bevel=0.002)
    add_box("Mag", (0.030, 0.062, 0.16), (0.20, 0.56, -0.265), rot=(0.15, 0, 0), mat=m["gunmetal"], bevel=0.004)
    add_box("GloveL", (0.070, 0.095, 0.065), (0.185, 0.72, -0.21), mat=m["glove"], bevel=0.01)
    export_glb("m4a1.glb")


def build_awp():
    clear_scene()
    m = common_weapon_mats()
    add_fp_arms(m)
    add_box("Chassis", (0.058, 0.52, 0.082), (0.20, 0.52, -0.175), mat=m["olive"], bevel=0.008)
    add_box("Receiver", (0.048, 0.28, 0.055), (0.20, 0.54, -0.132), mat=m["dark_steel"], bevel=0.004)
    add_cyl("Barrel", 0.015, 0.54, (0.20, 0.96, -0.145), rot=(math.pi / 2, 0, 0), mat=m["dark_steel"])
    add_box("MuzzleBrake", (0.034, 0.065, 0.034), (0.20, 1.24, -0.145), mat=m["gunmetal"], bevel=0.004)
    add_cyl("ScopeTube", 0.022, 0.30, (0.20, 0.52, -0.075), rot=(math.pi / 2, 0, 0), mat=m["dark_steel"])
    add_cyl("ScopeFront", 0.030, 0.07, (0.20, 0.66, -0.075), rot=(math.pi / 2, 0, 0), mat=m["gunmetal"])
    add_cyl("ScopeLens", 0.025, 0.01, (0.20, 0.695, -0.075), rot=(math.pi / 2, 0, 0), mat=m["lens"])
    add_cyl("BoltHandle", 0.009, 0.055, (0.245, 0.44, -0.135), rot=(0, math.pi / 2, 0), mat=m["chrome"])
    export_glb("awp.glb")


def build_deagle():
    clear_scene()
    m = common_weapon_mats()
    add_fp_arms(m)
    add_box("Slide", (0.044, 0.27, 0.056), (0.20, 0.48, -0.155), mat=m["chrome"], bevel=0.005)
    add_box("BarrelShroud", (0.036, 0.14, 0.046), (0.20, 0.58, -0.152), mat=m["chrome"], bevel=0.004)
    add_box("Grip", (0.038, 0.062, 0.115), (0.20, 0.39, -0.22), rot=(0.24, 0, 0), mat=m["polymer"], bevel=0.006)
    export_glb("deagle.glb")


def build_pistol(name, slide_color):
    clear_scene()
    m = common_weapon_mats()
    slide_mat = m["dark_steel"] if slide_color == "dark" else m["gunmetal"]
    add_fp_arms(m)
    add_box("Slide", (0.038, 0.22, 0.046), (0.20, 0.46, -0.158), mat=slide_mat, bevel=0.004)
    add_box("Grip", (0.034, 0.055, 0.105), (0.20, 0.38, -0.218), rot=(0.22, 0, 0), mat=m["polymer"], bevel=0.005)
    export_glb(f"{name}.glb")


def build_mp5():
    clear_scene()
    m = common_weapon_mats()
    add_fp_arms(m)
    add_box("Body", (0.050, 0.34, 0.072), (0.20, 0.48, -0.165), mat=m["dark_steel"], bevel=0.005)
    add_cyl("Handguard", 0.028, 0.18, (0.20, 0.67, -0.165), rot=(math.pi / 2, 0, 0), mat=m["polymer"])
    add_cyl("Barrel", 0.012, 0.14, (0.20, 0.78, -0.160), rot=(math.pi / 2, 0, 0), mat=m["gunmetal"])
    add_box("Mag", (0.024, 0.042, 0.165), (0.20, 0.55, -0.265), rot=(0.26, 0, 0), mat=m["dark_steel"], bevel=0.003)
    export_glb("mp5.glb")


def build_knife():
    clear_scene()
    m = common_weapon_mats()
    add_fp_arms(m)
    add_cyl("Handle", 0.017, 0.12, (0.20, 0.38, -0.195), rot=(math.pi / 2, 0, 0), mat=m["polymer"])
    add_box("Guard", (0.046, 0.014, 0.046), (0.20, 0.44, -0.195), mat=m["dark_steel"], bevel=0.002)
    add_box("Blade", (0.008, 0.24, 0.038), (0.19, 0.56, -0.182), rot=(0, 0, 0.16), mat=m["chrome"], bevel=0.002)
    export_glb("knife.glb")


def build_c4():
    clear_scene()
    m = common_weapon_mats()
    add_fp_arms(m)
    add_box("Explosive", (0.16, 0.12, 0.09), (0.14, 0.46, -0.20), mat=m["olive"], bevel=0.006)
    add_box("Keypad", (0.09, 0.07, 0.018), (0.14, 0.46, -0.15), mat=m["gunmetal"], bevel=0.002)
    add_box("LED", (0.018, 0.018, 0.018), (0.17, 0.48, -0.142), mat=m["led"], bevel=0.002)
    export_glb("c4.glb")


def build_soldier(team):
    clear_scene()
    is_ct = team == "CT"
    uniform = make_pbr_mat("Uniform", (0.14, 0.20, 0.30) if is_ct else (0.39, 0.34, 0.23), 0.0, 0.85)
    vest = make_pbr_mat("Vest", (0.09, 0.12, 0.18) if is_ct else (0.22, 0.19, 0.14), 0.05, 0.72)
    boot = make_pbr_mat("Boot", (0.07, 0.07, 0.07), 0.05, 0.6)
    helmet = make_pbr_mat("Helmet", (0.11, 0.16, 0.24) if is_ct else (0.14, 0.12, 0.10), 0.1, 0.45)
    visor = make_pbr_mat("Visor", (0.16, 0.36, 0.52) if is_ct else (0.62, 0.44, 0.32), 0.4, 0.15)
    rifle = make_pbr_mat("Rifle", (0.11, 0.12, 0.13), 0.85, 0.35)

    # Boots & legs (standing on Z=0 in Blender -> Y=0 in glTF)
    add_box("BootL", (0.15, 0.24, 0.16), (-0.14, -0.02, 0.08), mat=boot, bevel=0.02)
    add_box("BootR", (0.15, 0.24, 0.16), (0.14, -0.02, 0.08), mat=boot, bevel=0.02)
    add_box("LegL", (0.18, 0.20, 0.64), (-0.14, 0.0, 0.46), mat=uniform, bevel=0.025)
    add_box("LegR", (0.18, 0.20, 0.64), (0.14, 0.0, 0.46), mat=uniform, bevel=0.025)
    # Torso, Kevlar Vest, Pouches & Backpack
    add_box("Torso", (0.48, 0.28, 0.58), (0.0, 0.0, 1.05), mat=vest, bevel=0.03)
    add_box("PouchL", (0.12, 0.07, 0.16), (-0.12, 0.16, 0.94), mat=uniform, bevel=0.01)
    add_box("PouchR", (0.12, 0.07, 0.16), (0.12, 0.16, 0.94), mat=uniform, bevel=0.01)
    add_box("Backpack", (0.34, 0.15, 0.38), (0.0, -0.20, 1.08), mat=vest, bevel=0.02)
    # Arms holding rifle
    add_box("ArmL", (0.14, 0.16, 0.50), (-0.31, 0.08, 1.06), rot=(0.45, 0, -0.12), mat=uniform, bevel=0.02)
    add_box("ArmR", (0.14, 0.16, 0.50), (0.31, 0.12, 1.06), rot=(0.65, 0, 0.1), mat=uniform, bevel=0.02)
    # Head + Helmet/Balaclava + Visor/Goggles (named 'Head*' for exact headshot raycast!)
    add_box("Head_Core", (0.26, 0.26, 0.28), (0.0, 0.0, 1.54), mat=helmet, bevel=0.045)
    add_box("Head_Helmet", (0.31, 0.32, 0.18), (0.0, -0.01, 1.62), mat=helmet, bevel=0.05)
    add_box("Head_Visor", (0.22, 0.06, 0.10), (0.0, 0.14, 1.54), mat=visor, bevel=0.015)
    # Rifle prop
    add_box("RifleBody", (0.07, 0.72, 0.10), (0.22, 0.42, 1.08), mat=rifle, bevel=0.008)

    export_glb("ct_soldier.glb" if is_ct else "t_soldier.glb")


if __name__ == "__main__":
    build_ak47()
    build_m4a1()
    build_awp()
    build_deagle()
    build_pistol("usp", "dark")
    build_pistol("glock", "gunmetal")
    build_mp5()
    build_knife()
    build_c4()
    build_soldier("CT")
    build_soldier("T")
    print("[CS1.6 Blender] All 11 CS 1.6 PBR .glb assets generated successfully!")
