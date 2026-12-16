"""Bake static irradiance in Cycles. Run from the repository root after prepare-bake.mjs."""
import bpy
import json
import math
from pathlib import Path
from mathutils import Vector, Matrix

work = Path(".bake")
state = json.loads(Path("src/state-final.json").read_text())["sheetsById"]["Demo Sheet"]["staticOverrides"]["byObject"]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 32
scene.cycles.max_bounces = 2
scene.cycles.use_denoising = True
prefs = bpy.context.preferences.addons["cycles"].preferences
if "OPTIX" in {item[0] for item in prefs.get_device_types(bpy.context)}:
    prefs.compute_device_type = "OPTIX"
    prefs.refresh_devices()
    for device in prefs.devices:
        device.use = device.type == "OPTIX"
    if any(d.use for d in prefs.devices):
        scene.cycles.device = "GPU"
scene.world = bpy.data.worlds.new("Basement")
scene.world.color = (0.025, 0.032, 0.045)

# The web car faces +Z before positioning. Blender uses Z up.
bpy.ops.import_scene.gltf(filepath=str((work / "shadow.glb").resolve()))
for obj in list(scene.objects):
    if not obj.parent:
        obj.matrix_world = Matrix.Translation((-0.03, 0.03, 0.645)) @ Matrix.Rotation(0.82, 4, "Z") @ obj.matrix_world
    if obj.type == "MESH":
        mat = bpy.data.materials.get("occluder") or bpy.data.materials.new("occluder")
        mat.diffuse_color = (0.04, 0.04, 0.04, 1)
        obj.data.materials.append(mat)

def select(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

# Keep triangle order for the second UV set in the runtime GLB.
vertices, faces, lookup = [], [], {}
parts = json.loads((work / "room.json").read_text())[:2]
for part in parts:
    indices = []
    for index in part["indices"]:
        xyz = tuple(part["vertices"][index])
        if xyz not in lookup:
            lookup[xyz] = len(vertices)
            vertices.append(xyz)
        indices.append(lookup[xyz])
    faces.extend([indices[i:i+3] for i in range(0, len(indices), 3)])
mesh = bpy.data.meshes.new("walls")
mesh.from_pydata(vertices, [], faces)
room = bpy.data.objects.new("room", mesh)
scene.collection.objects.link(room)
select(room)
mesh.uv_layers.new()
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
print("packing", len(faces), flush=True)
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.006, margin_method="FRACTION")
bpy.ops.object.mode_set(mode="OBJECT")
uvs = [v for loop in mesh.uv_layers.active.data for v in (loop.uv.x, 1-loop.uv.y)]
(work / "room-uv.json").write_text(json.dumps(uvs))
# Face the diffuse receivers toward the interior, after recording original loop order.
for face in mesh.polygons:
    if face.normal.dot(Vector((0, 0, 2)) - face.center) < 0:
        face.flip()
mesh.update()

height = state["floor"]["position"]["y"]
bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 0, height))
floor = bpy.context.object
floor.scale = (state["floor"]["scale"]["x"], state["floor"]["scale"]["y"], 1)

def light(name, pos, energy, size, tint, kind="POINT"):
    data = bpy.data.lights.new(name, kind)
    data.energy, data.color = energy, tint
    if kind == "POINT":
        data.shadow_soft_size = size
    else:
        data.size = size
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = pos

for i in [2, 4, 7, 8, 9, 10]:
    key = "PointLight" + str(i)
    p = state[key]["position"]
    light(key, (p["x"], -p["z"], p["y"]-0.24), 145, 0.44, (1, 0.76, 0.51))
light("overhead", (0, 0, 4), 440, 4.0, (0.83, 0.9, 1.0), "AREA")
light("fill", (-2.5, -1, 3.5), 170, 3, (0.76, 0.87, 1), "AREA")

def bake(obj, name, size):
    select(obj)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    obj.data.materials.append(mat)
    nodes = mat.node_tree.nodes
    nodes.get("Principled BSDF").inputs["Base Color"].default_value = (0.28, 0.28, 0.28, 1)
    image = bpy.data.images.new(name, size, size, float_buffer=True)
    image.colorspace_settings.name = "Non-Color"
    slot = nodes.new("ShaderNodeTexImage")
    slot.image = image
    nodes.active = slot
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=5)
    import numpy as np
    rgba = np.empty(size*size*4, dtype=np.float32)
    image.pixels.foreach_get(rgba)
    rgb = rgba.reshape(size, size, 4)[::-1,:,:3]
    print(name, "percentiles", np.percentile(rgb, [10, 50, 90, 99, 100]), flush=True)
    # Store linear diffuse light in an sRGB texture for precision in dark areas.
    linear = np.clip(rgb / 2, 0, 1)
    srgb = np.where(linear < 0.0031308, 12.92*linear, 1.055*linear**(1/2.4)-0.055)
    np.rint(srgb*255).astype(np.uint8).tofile(work / (name + ".rgb"))

bake(floor, "ground", 1024)
bake(room, "walls", 1024)
