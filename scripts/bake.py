"""Bake static irradiance in Cycles. Run from the repository root after prepare-bake.mjs."""
import bpy
import json
from pathlib import Path
from mathutils import Vector, Matrix

work = Path(".bake")
state = json.loads(Path("src/state-final.json").read_text())["sheetsById"]["Demo Sheet"]["staticOverrides"]["byObject"]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 96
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
        obj.matrix_world = Matrix.Translation((0, 0, -0.006)) @ Matrix.Rotation(0.78, 4, "Z") @ obj.matrix_world
    if obj.type == "MESH":
        mat = bpy.data.materials.get("occluder") or bpy.data.materials.new("occluder")
        mat.diffuse_color = (0.04, 0.04, 0.04, 1)
        obj.data.materials.append(mat)

def select(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

height = state["floor"]["position"]["y"]
bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 0, height))
floor = bpy.context.object
floor.scale = (9, 9, 1)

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


light("overhead", (0, 0, 4), 360, 4, (0.86, 0.93, 1), "AREA")
light("fill", (3, -2, 3.5), 170, 3, (0.76, 0.87, 1), "AREA")
light("window", (3.5, 7, 3.5), 700, 4, (1, 0.76, 0.48), "AREA")
# The rear clerestory and its steel mullions cast the same pattern as the haze.
def block(x,z,w,h):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,8,z))
    bpy.context.object.scale=(w,0.065,h)
block(-14,4,30,14)
block(21,4,30,14)
block(3.5,1.225,5,2.45)
block(3.5,9.45,5,10)
for i in range(1,10):
    block(1+i*.5,3.45,.035 if i!=5 else .12,2)
for i in range(1,4):
    block(3.5,2.45+i*.5,5,.04)
bpy.ops.object.light_add(type='SUN')
sun = bpy.context.object
sun.rotation_euler=Vector((-.43,-1,-.45)).to_track_quat('-Z','Y').to_euler()
sun.data.energy=12
sun.data.angle=.012
sun.data.color=(1,.71,.43)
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
    linear = np.clip(rgb / 8, 0, 1)
    srgb = np.where(linear < 0.0031308, 12.92*linear, 1.055*linear**(1/2.4)-0.055)
    np.rint(srgb*255).astype(np.uint8).tofile(work / (name + ".rgb"))

bake(floor, "ground", 2048)
