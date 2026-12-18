"""
Blender 3.6 / 4.x high-poly organic asset generator for realistic Counter-Strike 1.6.
Uses Subdivision Surface (SUBSURF), tapered cylinders, UV spheres, and smooth shading —
zero blocky Minecraft cubes!

Run on macOS:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python blender/build_cs16_assets.py
"""
import os
import math
import bpy

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_mat(name, base_color, metallic=0.0, roughness=0.55, emission=None, coat=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if coat > 0 and "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if emission is not None:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = 5.0
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission, 1.0)
    return mat


def set_smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


def add_sculpted_box(name, size, loc, rot=(0, 0, 0), mat=None, subsurf=2):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if subsurf > 0:
        mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
        mod.levels = subsurf
        mod.render_levels = subsurf
        bpy.ops.object.modifier_apply(modifier=mod.name)
    set_smooth(obj)
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_machined_part(name, size, loc, rot=(0, 0, 0), mat=None, bevel=0.005):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = bevel
    mod.segments = 3
    bpy.ops.object.modifier_apply(modifier=mod.name)
    set_smooth(obj)
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_tapered_limb(name, r1, r2, depth, loc, rot=(0, 0, 0), mat=None, verts=24):
    bpy.ops.mesh.primitive_cone_add(
        vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot
    )
    obj = bpy.context.active_object
    obj.name = name
    set_smooth(obj)
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_sphere(name, radius, loc, scale=(1, 1, 1), mat=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    set_smooth(obj)
    if mat:
        obj.data.materials.append(mat)
    return obj


def add_cyl(name, radius, depth, loc, rot=(0, 0, 0), mat=None, verts=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    set_smooth(obj)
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
    print(f"[CS1.6 Blender HD] Exported {path}")


def common_weapon_mats():
    return {
        "dark_steel": make_pbr_mat("DarkSteel", (0.09, 0.10, 0.115), metallic=0.92, roughness=0.28),
        "gunmetal": make_pbr_mat("GunMetal", (0.20, 0.22, 0.25), metallic=0.88, roughness=0.32),
        "chrome": make_pbr_mat("Chrome", (0.76, 0.79, 0.82), metallic=0.98, roughness=0.14),
        "wood": make_pbr_mat("AKWood", (0.38, 0.16, 0.055), metallic=0.0, roughness=0.38, coat=0.35),
        "polymer": make_pbr_mat("Polymer", (0.075, 0.08, 0.085), metallic=0.05, roughness=0.58),
        "olive": make_pbr_mat("AWPOlive", (0.16, 0.24, 0.12), metallic=0.05, roughness=0.52),
        "lens": make_pbr_mat("Lens", (0.04, 0.16, 0.28), metallic=0.3, roughness=0.05, coat=0.9),
        "sleeve": make_pbr_mat("Sleeve", (0.15, 0.18, 0.14), metallic=0.0, roughness=0.88),
        "glove": make_pbr_mat("Glove", (0.07, 0.075, 0.07), metallic=0.0, roughness=0.68),
        "skin": make_pbr_mat("Skin", (0.62, 0.43, 0.32), metallic=0.0, roughness=0.62),
        "led": make_pbr_mat("C4LED", (0.95, 0.08, 0.06), metallic=0.0, roughness=0.2, emission=(1.0, 0.08, 0.05)),
    }


def add_fp_arms(mats, two_hand=True):
    # Realistic cylindrical tapered forearm + sculpted tactical glove + articulated thumb/fingers
    add_tapered_limb("ForearmR", 0.048, 0.036, 0.36, (0.235, 0.15, -0.255), rot=(1.42, 0.0, 0.16), mat=mats["sleeve"])
    add_sphere("WristR", 0.036, (0.205, 0.32, -0.22), scale=(1.0, 1.2, 0.9), mat=mats["glove"])
    add_sculpted_box("PalmR", (0.068, 0.095, 0.062), (0.20, 0.36, -0.215), mat=mats["glove"], subsurf=2)
    add_tapered_limb("ThumbR", 0.013, 0.010, 0.06, (0.165, 0.38, -0.185), rot=(1.2, 0.3, 0.5), mat=mats["skin"])
    if two_hand:
        add_tapered_limb("ForearmL", 0.046, 0.035, 0.34, (0.04, 0.48, -0.28), rot=(1.28, 0.0, -0.58), mat=mats["sleeve"])
        add_sculpted_box("PalmL", (0.072, 0.095, 0.056), (0.185, 0.72, -0.21), mat=mats["glove"], subsurf=2)


def build_ak47():
    clear_scene()
    m = common_weapon_mats()
    add_fp_arms(m, True)
    add_machined_part("Receiver", (0.048, 0.34, 0.068), (0.20, 0.48, -0.165), mat=m["dark_steel"], bevel=0.006)
    add_cyl("DustCover", 0.025, 0.28, (0.20, 0.47, -0.128), rot=(math.pi / 2, 0, 0), mat=m["gunmetal"])
    add_sculpted_box("Stock", (0.042, 0.24, 0.088), (0.20, 0.23, -0.188), rot=(-0.12, 0, 0), mat=m["wood"], subsurf=2)
    add_sculpted_box("Grip", (0.034, 0.056, 0.12), (0.20, 0.38, -0.235), rot=(0.32, 0, 0), mat=m["wood"], subsurf=2)
    add_sculpted_box("HandguardLow", (0.052, 0.23, 0.054), (0.20, 0.74, -0.172), mat=m["wood"], subsurf=2)
    add_cyl("HandguardTop", 0.021, 0.19, (0.20, 0.74, -0.134), rot=(math.pi / 2, 0, 0), mat=m["wood"])
    add_cyl("Barrel", 0.011, 0.36, (0.20, 0.97, -0.155), rot=(math.pi / 2, 0, 0), mat=m["dark_steel"])
    add_cyl("GasTube", 0.009, 0.20, (0.20, 0.88, -0.130), rot=(math.pi / 2, 0, 0), mat=m["gunmetal"])
    add_cyl("MuzzleBrake", 0.015, 0.045, (0.20, 1.15, -0.155), rot=(math.pi / 2, 0, 0), mat=m["gunmetal"])
    add_machined_part("FrontSight", (0.012, 0.026, 0.056), (0.20, 1.09, -0.126), mat=m["dark_steel"], bevel=0.002)
    add_machined_part("MagTop", (0.028, 0.066, 0.11), (0.20, 0.57, -0.245), rot=(0.24, 0, 0), mat=m["wood"], bevel=0.006)
    add_machined_part("MagBot", (0.026, 0.064, 0.115), (0.20, 0.61, -0.338), rot=(0.48, 0, 0), mat=m["wood"], bevel=0.006)
    export_glb("ak47.glb")


def build_m4a1():
    clear_scene()
    m = common_weapon_mats()
    add_fp_arms(m, True)
    add_machined_part("Receiver", (0.050, 0.32, 0.072), (0.20, 0.47, -0.165), mat=m["dark_steel"], bevel=0.006)
    add_machined_part("CarryHandle", (0.028, 0.18, 0.038), (0.20, 0.46, -0.108), mat=m["gunmetal"], bevel=0.004)
    add_sculpted_box("Grip", (0.034, 0.054, 0.115), (0.20, 0.38, -0.235), rot=(0.28, 0, 0), mat=m["polymer"], subsurf=2)
    add_cyl("Handguard", 0.030, 0.25, (0.20, 0.73, -0.158), rot=(math.pi / 2, 0, 0), mat=m["polymer"])
    add_cyl("Barrel", 0.011, 0.28, (0.20, 0.95, -0.158), rot=(math.pi / 2, 0, 0), mat=m["dark_steel"])
    add_machined_part("FrontSight", (0.012, 0.030, 0.060), (0.20, 0.90, -0.126), mat=m["dark_steel"], bevel=0.002)
    add_machined_part("Mag", (0.026, 0.060, 0.16), (0.20, 0.56, -0.265), rot=(0.15, 0, 0), mat=m["gunmetal"], bevel=0.004)
    export_glb("m4a1.glb")


def build_awp():
    clear_scene()
    m = common_weapon_mats()
    add_fp_arms(m, True)
    add_sculpted_box("Chassis", (0.058, 0.54, 0.084), (0.20, 0.52, -0.175), mat=m["olive"], subsurf=2)
    add_machined_part("Receiver", (0.044, 0.28, 0.050), (0.20, 0.54, -0.132), mat=m["dark_steel"], bevel=0.005)
    add_cyl("Barrel", 0.014, 0.56, (0.20, 0.97, -0.145), rot=(math.pi / 2, 0, 0), mat=m["dark_steel"])
    add_machined_part("MuzzleBrake", (0.032, 0.065, 0.032), (0.20, 1.25, -0.145), mat=m["gunmetal"], bevel=0.004)
    add_cyl("ScopeTube", 0.021, 0.30, (0.20, 0.52, -0.075), rot=(math.pi / 2, 0, 0), mat=m["dark_steel"])
    add_cyl("ScopeFront", 0.029, 0.075, (0.20, 0.66, -0.075), rot=(math.pi / 2, 0, 0), mat=m["gunmetal"])
    add_cyl("ScopeLens", 0.024, 0.01, (0.20, 0.698, -0.075), rot=(math.pi / 2, 0, 0), mat=m["lens"])
    add_cyl("BoltHandle", 0.008, 0.055, (0.245, 0.44, -0.135), rot=(0, math.pi / 2, 0), mat=m["chrome"])
    add_sphere("BoltKnob", 0.014, (0.275, 0.44, -0.135), mat=m["chrome"])
    export_glb("awp.glb")


def build_deagle():
    clear_scene()
    m = common_weapon_mats()
    add_fp_arms(m, False)
    add_machined_part("Slide", (0.040, 0.27, 0.052), (0.20, 0.48, -0.155), mat=m["chrome"], bevel=0.006)
    add_machined_part("BarrelShroud", (0.034, 0.14, 0.044), (0.20, 0.58, -0.152), mat=m["chrome"], bevel=0.005)
    add_sculpted_box("Grip", (0.036, 0.062, 0.115), (0.20, 0.39, -0.22), rot=(0.24, 0, 0), mat=m["polymer"], subsurf=2)
    export_glb("deagle.glb")


def build_pistol(name, slide_color):
    clear_scene()
    m = common_weapon_mats()
    slide_mat = m["dark_steel"] if slide_color == "dark" else m["gunmetal"]
    add_fp_arms(m, False)
    add_machined_part("Slide", (0.036, 0.22, 0.044), (0.20, 0.46, -0.158), mat=slide_mat, bevel=0.005)
    add_sculpted_box("Grip", (0.033, 0.054, 0.105), (0.20, 0.38, -0.218), rot=(0.22, 0, 0), mat=m["polymer"], subsurf=2)
    export_glb(f"{name}.glb")


def build_mp5():
    clear_scene()
    m = common_weapon_mats()
    add_fp_arms(m, True)
    add_machined_part("Body", (0.046, 0.34, 0.068), (0.20, 0.48, -0.165), mat=m["dark_steel"], bevel=0.006)
    add_cyl("Handguard", 0.027, 0.18, (0.20, 0.67, -0.165), rot=(math.pi / 2, 0, 0), mat=m["polymer"])
    add_cyl("Barrel", 0.011, 0.14, (0.20, 0.78, -0.160), rot=(math.pi / 2, 0, 0), mat=m["gunmetal"])
    add_machined_part("Mag", (0.022, 0.042, 0.165), (0.20, 0.55, -0.265), rot=(0.26, 0, 0), mat=m["dark_steel"], bevel=0.004)
    export_glb("mp5.glb")


def build_knife():
    clear_scene()
    m = common_weapon_mats()
    add_fp_arms(m, False)
    add_cyl("Handle", 0.016, 0.12, (0.20, 0.38, -0.195), rot=(math.pi / 2, 0, 0), mat=m["polymer"])
    add_machined_part("Guard", (0.044, 0.014, 0.044), (0.20, 0.44, -0.195), mat=m["dark_steel"], bevel=0.003)
    add_machined_part("Blade", (0.007, 0.24, 0.036), (0.19, 0.56, -0.182), rot=(0, 0, 0.16), mat=m["chrome"], bevel=0.002)
    export_glb("knife.glb")


def build_c4():
    clear_scene()
    m = common_weapon_mats()
    add_fp_arms(m, False)
    add_machined_part("Explosive", (0.16, 0.12, 0.09), (0.14, 0.46, -0.20), mat=m["olive"], bevel=0.008)
    add_machined_part("Keypad", (0.09, 0.07, 0.018), (0.14, 0.46, -0.15), mat=m["gunmetal"], bevel=0.003)
    add_sphere("LED", 0.011, (0.17, 0.48, -0.142), mat=m["led"])
    export_glb("c4.glb")


def build_soldier(team):
    clear_scene()
    is_ct = team == "CT"
    uniform = make_pbr_mat("Uniform", (0.12, 0.18, 0.28) if is_ct else (0.37, 0.32, 0.22), 0.0, 0.88)
    vest = make_pbr_mat("Vest", (0.08, 0.11, 0.16) if is_ct else (0.20, 0.17, 0.12), 0.05, 0.72)
    boot = make_pbr_mat("Boot", (0.06, 0.06, 0.06), 0.05, 0.55)
    helmet = make_pbr_mat("Helmet", (0.10, 0.14, 0.22) if is_ct else (0.12, 0.10, 0.09), 0.12, 0.42)
    visor = make_pbr_mat("Visor", (0.12, 0.34, 0.52) if is_ct else (0.60, 0.42, 0.30), 0.5, 0.12, coat=0.8)
    rifle = make_pbr_mat("Rifle", (0.10, 0.11, 0.12), 0.90, 0.30)

    # Organic sculpted combat boots + calves + knees + thighs (no Minecraft boxes!)
    for side in (-1, 1):
        x = side * 0.135
        add_sculpted_box(f"Boot_{side}", (0.13, 0.25, 0.14), (x, 0.03, 0.07), mat=boot, subsurf=2)
        add_tapered_limb(f"Calf_{side}", 0.068, 0.082, 0.38, (x, 0.0, 0.30), mat=uniform)
        add_sphere(f"Knee_{side}", 0.078, (x, 0.02, 0.49), scale=(1.0, 1.1, 1.0), mat=vest)
        add_tapered_limb(f"Thigh_{side}", 0.082, 0.102, 0.38, (x, 0.0, 0.67), mat=uniform)

    # Pelvis & sculpted Kevlar tactical torso + shoulder pauldrons + backpack
    add_sphere("Pelvis", 0.19, (0.0, 0.0, 0.84), scale=(1.25, 0.78, 0.68), mat=uniform)
    add_sculpted_box("Torso", (0.44, 0.28, 0.54), (0.0, 0.0, 1.12), mat=vest, subsurf=2)
    add_sculpted_box("Backpack", (0.30, 0.15, 0.36), (0.0, -0.19, 1.15), mat=vest, subsurf=2)
    for side in (-1, 1):
        add_sphere(f"Shoulder_{side}", 0.105, (side * 0.26, 0.0, 1.32), mat=uniform)
        add_tapered_limb(f"UpperArm_{side}", 0.062, 0.075, 0.28, (side * 0.29, 0.06, 1.18), rot=(0.42, 0, side * 0.15), mat=uniform)
        add_tapered_limb(f"Forearm_{side}", 0.050, 0.062, 0.26, (side * 0.24, 0.22, 1.07), rot=(1.15, 0, -side * 0.25), mat=uniform)

    # Neck + anatomical sculpted Head + rounded ballistic helmet + curved visor/goggles
    add_cyl("Neck", 0.062, 0.12, (0.0, 0.0, 1.42), mat=helmet)
    add_sphere("Head_Skull", 0.135, (0.0, 0.0, 1.56), scale=(0.94, 1.05, 1.12), mat=helmet)
    add_sphere("Head_Helmet", 0.158, (0.0, -0.01, 1.62), scale=(1.02, 1.12, 0.72), mat=helmet)
    add_sphere("Head_Visor", 0.118, (0.0, 0.075, 1.56), scale=(1.05, 0.78, 0.44), mat=visor)

    # Detailed cylindrical rifle held across chest
    add_machined_part("RifleBody", (0.052, 0.46, 0.082), (0.14, 0.38, 1.08), mat=rifle, bevel=0.008)
    add_cyl("RifleBarrel", 0.014, 0.40, (0.14, 0.72, 1.09), rot=(math.pi / 2, 0, 0), mat=rifle)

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
    print("[CS1.6 Blender HD] All 11 sculpted PBR .glb models generated!")
