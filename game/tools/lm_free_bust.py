# Pushkin's bust and the packing: v/bin/python lm_free_bust.py base.obj george.raw.glb out.glb   (base.obj: MakeHuman, CC0)
import bpy, bmesh, sys, math, random
obj, george, out = sys.argv[1:4]; random.seed(7); P, F, on = [], [], False
for l in open(obj):
    if l.startswith('v '): x, y, z = map(float, l.split()[1:4]); P.append((x, -z, y))
    elif l.startswith('g '): on = l.split()[1] == 'body'
    elif on and l.startswith('f '): F.append([int(t.split('/')[0]) - 1 for t in l.split()[1:]])
u = {i for f in F for i in f}; hi = max(P[i][2] for i in u); k = .098 * 1.25; print('top', hi)
P = [(x * k, y * k, (z - hi) * k) for x, y, z in P]; cut = -.33; keep = lambda p: p[2] > cut + .10 * math.cos(p[0] * 5) - .04 and abs(p[0]) < .20
F = [f for f in F if all(keep(P[i]) for i in f)]; eye = [p for i, p in enumerate(P) if i in u and p[2] > -.30]; cy = sum(p[1] for p in eye) / len(eye); front = min(p[1] for p in eye); print('head', cy, front)
def ball(o, r, s=7):
    b = len(P)
    for i in range(s + 1):
        for j in range(2 * s): a, t = i / s * math.pi, j / s * math.pi; P.append((o[0] + r[0] * math.sin(a) * math.cos(t), o[1] + r[1] * math.sin(a) * math.sin(t), o[2] + r[2] * math.cos(a)))
    F.extend([[b + i * 2 * s + j, b + i * 2 * s + (j + 1) % (2 * s), b + (i + 1) * 2 * s + (j + 1) % (2 * s), b + (i + 1) * 2 * s + j] for i in range(s) for j in range(2 * s)])
for i in range(330):                     # curls over the skull, whiskers down the cheeks
    a = random.uniform(-2.7, 2.7) + math.pi / 2; e = random.uniform(-.2, 1.5); x, y, z = .080 * math.cos(a) * math.cos(e), cy + .014 + .092 * math.sin(a) * math.cos(e), -.105 + .105 * math.sin(e)
    if y < cy - .02 and z < -.045: continue
    q = random.uniform(.011, .019); ball((x, y, z), (q, q, q * .8), 5)
for s in (-1, 1):
    for i in range(14): t = i / 13; ball((s * (.076 - .018 * t), cy - .012 - .03 * t + random.uniform(-.004, .004), -.13 - .085 * t), (.010, .013, .012), 5)
def skin(R, n=40, f=lambda t, z: 1):     # body of oval rings: z, half width, half depth, middle
    b = len(P)
    for z, w, d, m in R:
        for j in range(n): t = j / n * math.tau; g = f(t, z); P.append((w * math.cos(t) * g, cy + m + d * math.sin(t) * g, z))
    F.extend([[b + i * n + j, b + i * n + (j + 1) % n, b + (i + 1) * n + (j + 1) % n, b + (i + 1) * n + j] for i in range(len(R) - 1) for j in range(n)]); F.extend([[b + j for j in range(n)][::-1], [b + (len(R) - 1) * n + j for j in range(n)]])
fold = lambda t, z: 1 + .035 * math.sin(t * 9 + z * 14) * min(1, max(0, (-z - .42) * 9))
skin([(-.335, .085, .080, .035), (-.365, .125, .095, .04), (-.395, .185, .112, .045), (-.43, .225, .125, .045), (-.48, .240, .132, .04), (-.55, .225, .130, .035), (-.61, .185, .118, .035), (-.66, .13, .10, .035), (-.70, .085, .08, .035), (-.73, .08, .075, .035), (-.74, .12, .11, .035), (-.78, .125, .115, .035)], f=fold)
skin([(-.255, .060, .058, .03), (-.285, .064, .062, .025), (-.33, .070, .070, .02), (-.36, .085, .085, .02)])   # scarf wound round the neck
for s in (-1, 1):                         # turned-down collar
    for i in range(18): t = i / 17; ball((s * (.055 + .055 * math.sin(t * 2.6)), cy + .075 - .165 * t, -.315 - .16 * t * t), (.022, .020, .032), 6)
me = bpy.data.meshes.new('pushkin'); bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('pushkin'); lo = min(p[2] for f in F for p in (P[i] for i in f)); me.from_pydata([(x, y - cy, z - lo) for x, y, z in P], [], F)
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=400); bm.to_mesh(me); bm.free()
o = bpy.data.objects.new('pushkin_', me); bpy.context.collection.objects.link(o); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .007; s = o.modifiers.new('s', 'SMOOTH'); s.factor = .4; s.iterations = 2; d = o.modifiers.new('d', 'DECIMATE'); d.ratio = 1
bpy.context.view_layer.update(); n = len(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.polygons); d.ratio = min(1, 3000 / (2 * n)); bpy.context.view_layer.update(); m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); o = bpy.data.objects.new('pushkin', m); bpy.context.collection.objects.link(o); [setattr(p, 'use_smooth', True) for p in m.polygons]
print(len(m.polygons), o.dimensions); bpy.ops.import_scene.gltf(filepath=george); g = [x for x in bpy.data.objects if x.type == 'MESH' and x != o][0]; g.name = 'george'
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_materials='NONE', export_texcoords=False, export_yup=True)
