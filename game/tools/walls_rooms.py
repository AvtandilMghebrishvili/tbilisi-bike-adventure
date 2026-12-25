# Furniture seen through windows: /home/user/assets/v/bin/python tools/walls_rooms.py -> site/tex/wall-rooms.webp
# 4×3 cells of 256 px with see-through ground, front views of Poly Haven models (CC0). Rows 1-2: back walls of rooms (2.8 m wide), row 3: things on the sill and lamps.
import bpy, json, os, urllib.request as u, math
from mathutils import Vector
RAW = "/home/user/assets/walls/models/"; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../site/tex/wall-rooms.webp")
def get(url, f):
    if not os.path.exists(f): os.makedirs(os.path.dirname(f), exist_ok=True); open(f, "wb").write(u.urlopen(u.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=180).read())
    return f
def model(n):
    j = json.loads(open(get("https://api.polyhaven.com/files/" + n, RAW + n + "/files.json")).read())["gltf"]["1k"]["gltf"]
    for p, i in j["include"].items(): get(i["url"], RAW + n + "/" + p)
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=get(j["url"], RAW + n + "/m.gltf")); new = [o for o in bpy.data.objects if o not in old]; bpy.context.view_layer.update()
    P = [o.matrix_world @ Vector(c) for o in new if o.type == "MESH" for c in o.bound_box]; lo = Vector(map(min, zip(*P))); hi = Vector(map(max, zip(*P))); return new, lo, hi
# cell: [(model, x, height above floor or None to stand, wanted height m or 0, turn degrees)]
CELLS = [
  [("wooden_bookshelf_worn", -.55, 0, 2, 0), ("book_encyclopedia_set_01", -0.85, 1.6, 0.22, 0),("book_encyclopedia_set_01", -0.35, 1.6, 0.2, 0),("book_encyclopedia_set_01", -0.75, 1.225, 0.2, 0),("book_encyclopedia_set_01", -0.35, 1.225, 0.22, 0),("book_encyclopedia_set_01", -0.85, 0.925, 0.2, 0),("brass_vase_01", -0.3, 0.925, 0.2, 0),("book_encyclopedia_set_01", -0.6, 0.635, 0.2, 0),("book_encyclopedia_set_01", -0.85, 0.35, 0.2, 0),("book_encyclopedia_set_01", -0.35, 0.35, 0.2, 0), ("potted_plant_04", .85, 0, 1.0, 0)], [("sofa_02", 0, 0, .85, 0), ("hanging_picture_frame_01", -.35, 1.45, .55, 0), ("hanging_picture_frame_02", .45, 1.5, .5, 0)],
  [("vintage_cabinet_01", -.5, 0, 1.9, 0), ("Television_01", .8, .75, .5, 0), ("side_table_01", .8, 0, .72, 0)], [("round_wooden_table_01", 0, 0, .78, 0), ("dining_chair_02", -.85, 0, .95, 60), ("dining_chair_02", .85, 0, .95, -60), ("fancy_picture_frame_01", 0, 1.35, .75, 0)],
  [("painted_wooden_cabinet", .5, 0, 1.8, 0), ("mid_century_lounge_chair", -.7, 0, .85, 25)], [("pachira_aquatica_01", -.75, 0, 1.9, 0), ("ArmChair_01", .5, 0, 1.05, -20)],
  [("metal_office_desk", -.35, 0, .78, 0), ("steel_frame_shelves_01", .9, 0, 2, 0), ("desk_lamp_arm_01", -.7, .78, .45, 0)], [("ClassicConsole_01", 0, 0, .85, 0), ("ornate_mirror_01", 0, 1.15, 1.05, 0), ("brass_vase_01", -.45, .85, .35, 0)],
  [("potted_plant_01", 0, 0, 1, 0)], [("potted_plant_02", 0, 0, 1, 0)], [("Chandelier_03", 0, 0, 1, 0)], [("modern_ceiling_lamp_01", 0, 0, 1, 0)]]
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = "CYCLES"; S.cycles.samples = 48; S.cycles.use_denoising = False; S.render.film_transparent = True; S.render.threads_mode = "FIXED"; S.render.threads = 2; S.render.resolution_x = S.render.resolution_y = 256
S.view_settings.view_transform = "Standard"; W = bpy.data.worlds.new("w"); S.world = W; W.use_nodes = True; W.node_tree.nodes["Background"].inputs[0].default_value = (1, .95, .88, 1); W.node_tree.nodes["Background"].inputs[1].default_value = .7
l = bpy.data.objects.new("l", bpy.data.lights.new("l", "AREA")); l.data.energy = 90; l.data.size = 1.5; l.location = (.4, -1.6, 2.6); S.collection.objects.link(l); l.rotation_euler = (.5, 0, .2)
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); cam.data.type = "ORTHO"; S.collection.objects.link(cam); S.camera = cam; cam.rotation_euler = (math.pi / 2, 0, 0)
os.makedirs("/tmp/walls", exist_ok=True)
for i, C in enumerate(CELLS):
    made = []
    for n, x, y, h, a in C:
        o, lo, hi = model(n); e = bpy.data.objects.new("e", None); S.collection.objects.link(e); s = h / (hi.z - lo.z); 
        for q in o:
            if q.parent is None: q.parent = e
        r = math.radians(a); c = (lo + hi) / 2; cx = (c.x * math.cos(r) - c.y * math.sin(r)) * s; cy = (c.x * math.sin(r) + c.y * math.cos(r)) * s
        e.scale = (s,) * 3; e.rotation_euler = (0, 0, r); e.location = (x - cx, -cy, y - lo.z * s); made += o + [e]
    w = 2.8 if i < 8 else 1.1; cam.data.ortho_scale = w; cam.location = (0, -8, w / 2 if i < 8 else .52); S.render.filepath = f"/tmp/walls/r{i}.png"; bpy.ops.render.render(write_still=True)
    for o in made: bpy.data.objects.remove(o, do_unlink=True)
# The sheet: row 0 of the file is the top; colour bleeds under see-through pixels so edges stay clean
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "walls_sheet.py")).read())
