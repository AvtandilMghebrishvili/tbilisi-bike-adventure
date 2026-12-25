# King Vakhtang from Nik's scan (CC BY): two lighter versions. python lm_church_statue.py scan.glb outDir
import bpy, sys, math
from mathutils import Matrix, Vector
src, out = sys.argv[1:3]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
ms = [o for o in bpy.data.objects if o.type == 'MESH']
for o in ms: o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix()
bpy.ops.object.select_all(action='DESELECT')
for o in ms: o.select_set(True)
bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0015); bpy.ops.object.mode_set(mode='OBJECT')
# The picture: one 1024 sheet
img = [i for i in bpy.data.images if i.size[0] > 0]; print('images', [(i.name, i.size[0]) for i in img])
P = [v.co for v in o.data.vertices]; lo = [min(p[i] for p in P) for i in range(3)]; hi = [max(p[i] for p in P) for i in range(3)]; print('box', lo, hi)
# top of the plinth, seen from above, gives the direction: long side of the slab
import numpy as np
A = np.array([[p.x, p.y, p.z] for p in P]); z0 = lo[2]; s = A[(A[:, 2] < z0 + (hi[2] - z0) * .16)]
c = s[:, :2].mean(0); 
best = min(((np.ptp((s[:, :2] - c) @ [math.cos(a), math.sin(a)]) * np.ptp((s[:, :2] - c) @ [-math.sin(a), math.cos(a)]), a) for a in np.radians(np.arange(0, 180, .5))))[1]
u = (s[:, :2] - c) @ [math.cos(best), math.sin(best)]; v = (s[:, :2] - c) @ [-math.sin(best), math.cos(best)]
if np.ptp(v) > np.ptp(u): best += math.pi / 2
u = (s[:, :2] - c) @ [math.cos(best), math.sin(best)]; v = (s[:, :2] - c) @ [-math.sin(best), math.cos(best)]; mid = np.array([(u.max() + u.min()) / 2, (v.max() + v.min()) / 2]); print('angle', math.degrees(best), 'plinth', np.ptp(u), np.ptp(v))
o.data.transform(Matrix.Translation((-mid[0], -mid[1], -z0)) @ Matrix.Rotation(-best, 4, 'Z') @ Matrix.Translation((-c[0], -c[1], 0)))
def cut(o, n, name):
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = n / len(o.data.polygons); bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d'); o.name = name; o.data.name = name; print(name, len(o.data.polygons))
for sl in o.material_slots:
    b = sl.material.node_tree.nodes.get('Principled BSDF')
    for k in ('Normal', 'Metallic', 'Roughness'):
        for l in list(b.inputs[k].links): sl.material.node_tree.links.remove(l)
f = o.copy(); f.data = o.data.copy(); bpy.context.scene.collection.objects.link(f)
cut(o, 22000, 'king'); cut(f, 900, 'kingfar'); f.data.materials.clear()
for ob, n in ((o, 'lm-church-king'), (f, 'lm-church-kingfar')):
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.ops.export_scene.gltf(filepath=f'{out}/{n}.glb', use_selection=True, export_tangents=False, export_texcoords=ob is o, export_materials='EXPORT' if ob is o else 'NONE')
