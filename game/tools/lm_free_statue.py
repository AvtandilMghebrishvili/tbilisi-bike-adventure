# St George for Freedom Square: v/bin/python lm_free_statue.py horse.glb out_dir
# Horse and rider come from the scan of a 19th century figurine (credits/lm_freedom.json); hat and base are cut off, hair, halo, cloak, lance and the dragon are modelled here.
import bpy, bmesh, sys, math, random
from mathutils import Vector as V, noise
src, out = sys.argv[1:3]; random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); bpy.context.view_layer.update()
P, F = [], []
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    b = len(P); P += [o.matrix_world @ v.co for v in o.data.vertices]; F += [[i + b for i in p.vertices] for p in o.data.polygons]
lo = V([min(p[i] for p in P) for i in range(3)]); hi = V([max(p[i] for p in P) for i in range(3)]); c = (lo + hi) / 2; c.z -= .30
P = [(p - c) * 8.4 for p in P]
hat = lambda p: abs(p.y) < .72 and -.38 < p.x < 1.3 and p.z > (4.95 if abs(p.x - .25) < .38 else 4.72)
keep = [not (p.z < -.02 or p.z < .22 and not (-.45 < p.x < .75 and abs(p.y) < .62) or hat(p)) for p in P]
F = [f for f in F if all(keep[i] for i in f)]
def add(vs, fs): b = len(P); P.extend(V(v) for v in vs); F.extend([[i + b for i in f] for f in fs])
def crom(pts, n):
    q = [pts[0]] + list(pts) + [pts[-1]]; r = []
    for i in range(1, len(q) - 2):
        for j in range(n):
            t = j / n; r.append([.5 * (2 * b + (c_ - a) * t + (2 * a - 5 * b + 4 * c_ - d) * t * t + (3 * b - a - 3 * c_ + d) * t ** 3) for a, b, c_, d in zip(*q[i - 1:i + 3])])
    return r + [list(q[-1])]
def tube(pts, n=8, s=14, flat=1):       # points x,y,z,r
    L = crom(pts, n); vs, fs = [], []; up = V((0, .3, 1)).normalized()
    for i, p in enumerate(L):
        a, b = V(L[max(0, i - 1)][:3]), V(L[min(len(L) - 1, i + 1)][:3]); d = (b - a).normalized(); x = d.cross(up).normalized() if abs(d.dot(up)) < .98 else V((1, 0, 0)); y = x.cross(d)
        for j in range(s): t = j / s * math.tau; vs.append(V(p[:3]) + (x * math.cos(t) + y * math.sin(t) * flat) * max(.012, p[3]))
        if i: fs += [[(i - 1) * s + j, (i - 1) * s + (j + 1) % s, i * s + (j + 1) % s, i * s + j] for j in range(s)]
    fs += [list(range(s))[::-1], [len(vs) - s + j for j in range(s)]]; add(vs, fs); return L
def ball(o, r, s=16):
    r = r if hasattr(r, '__len__') else (r, r, r); vs, fs = [], []
    for i in range(s + 1):
        for j in range(s * 2): a, t = i / s * math.pi, j / s * math.pi; vs.append((o[0] + r[0] * math.sin(a) * math.cos(t), o[1] + r[1] * math.sin(a) * math.sin(t), o[2] + r[2] * math.cos(a)))
    fs = [[i * 2 * s + j, i * 2 * s + (j + 1) % (2 * s), (i + 1) * 2 * s + (j + 1) % (2 * s), (i + 1) * 2 * s + j] for i in range(s) for j in range(2 * s)]; add(vs, fs)
def sheet(g, th):                        # closed thin body from a grid of points
    n, m = len(g), len(g[0]); vs = []
    for k in (1, -1):
        for i in range(n):
            for j in range(m):
                a = V(g[min(i + 1, n - 1)][j]) - V(g[max(i - 1, 0)][j]); b = V(g[i][min(j + 1, m - 1)]) - V(g[i][max(j - 1, 0)]); q = a.cross(b); q = q.normalized() if q.length > 1e-6 else V((0, 0, 1)); vs.append(V(g[i][j]) + q * th * k / 2)
    N = n * m; fs = [[i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j] for i in range(n - 1) for j in range(m - 1)]; fs += [[N + i for i in f[::-1]] for f in fs]
    R = [j for j in range(m)] + [i * m + m - 1 for i in range(1, n)] + [(n - 1) * m + j for j in range(m - 2, -1, -1)] + [i * m for i in range(n - 2, 0, -1)]; fs += [[R[i - 1], R[i], N + R[i], N + R[i - 1]] for i in range(len(R))]; add(vs, fs)
# hair: skull, curls down to the shoulders; halo
ball((.27, 0, 4.90), (.29, .25, .27))
for i in range(22):
    t = math.radians(-125 + 250 * i / 21); x, y = .27 + .25 * math.cos(t), .23 * math.sin(t); k = .06 + .03 * random.random()
    tube([(x * .9 + .03, y * .8, 5.02, k), (x + .04 * math.cos(t), y * 1.18, 4.82, k * 1.1), (x + .10 * math.cos(t + .6), y * 1.32, 4.62, k), (x + .16 * math.cos(t), y * 1.45 + .03, 4.42, k * .6)], 5, 8)
tube([(.31 + .02 * math.sin(a / 24 * math.tau), .47 * math.cos(a / 24 * math.tau), 4.93 + .47 * math.sin(a / 24 * math.tau), .034) for a in range(25)], 2, 8)
# cloak blown back
g = []
for i in range(30):
    u = i / 29; r = []
    for j in range(25):
        v = j / 24 * 2 - 1; w = .36 + .62 * u ** .8; f = u * (.10 + .22 * u) * math.sin(v * 7.5 + u * 5 + .6); r.append((.46 + 2.35 * u + .12 * math.cos(v * 6) * u, v * w + .10 * math.sin(u * 6), 4.38 - .55 * u ** 1.5 * (1 - .35 * math.sin(u * 7)) - .28 * abs(v) * (1 - u * .5) + f - .5 * u * abs(v) ** 2))
    g.append(r)
sheet(g, .075)
# lance through the raised hand, down the dragon's throat
hand, tip = V((-.50, .985, 5.03)), V((-2.02, .62, .55)); d = (hand - tip).normalized(); q = hand + d * 1.75
tube([(*tip, .05), (*(tip.lerp(q, .33)), .052), (*(tip.lerp(q, .66)), .052), (*q, .045)], 4, 10); ball(q, .085, 8); e = hand - d * 3.3; tube([(*(tip + d * .75), .05), (*(tip + d * .55), .13), (*(tip + d * .2), .06), (*tip, .02)], 4, 8, .4)
tube([(*(q - d * .35), .05), (q.x + .5, q.y + .08, q.z - .42, .045), (q.x + 1.0, q.y - .06, q.z - .38, .02)], 5, 8, 3.2)
# dragon: a coil on the capital, neck bent up towards the lance
B = tube([(2.55, -.55, .95, .02), (2.35, -.95, .60, .07), (1.75, -1.1, .22, .14), (.95, -.95, .20, .22), (.2, -.75, .27, .31), (-.55, -.25, .40, .42), (-1.15, .35, .46, .44), (-1.85, .55, .42, .34), (-2.5, .20, .55, .25), (-2.75, -.30, 1.0, .21), (-2.45, -.35, 1.48, .20), (-2.15, .15, 1.42, .19)], 12, 18)
for i in range(6, len(B) - 8, 3):         # crest
    p, a = V(B[i][:3]), V(B[i + 1][:3]) - V(B[i - 1][:3]); a.normalize(); h = B[i][3]; up = V((0, 0, 1)) - a * a.z; up.normalize(); k = p + up * h * .8; tube([(*(k - a * .04), h * .34), (*(k + up * h * .5 - a * .03), h * .2), (*(k + up * h * .95 - a * .16), .012)], 3, 6)
H = V((-2.02, .40, 1.32)); ball(H, (.27, .25, .21), 10)
for z, s in ((.10, 1), (-.14, -1)): tube([(*(H + V((.05, .1, z * .6))), .17), (*(H + V((.12, .38, z + .02 * s))), .13), (*(H + V((.16, .68, z * 1.9))), .075), (*(H + V((.16, .84, z * 2.0 + .05 * s))), .03)], 4, 10, .7)
for s in (-1, 1):
    tube([(*(H + V((s * .15, -.05, .12))), .075), (*(H + V((s * .26, -.32, .32))), .055), (*(H + V((s * .24, -.55, .58))), .014)], 4, 8); ball(H + V((s * .17 + .04, .16, .15)), .06, 6)
for i in range(4): tube([(*(H + V((.02 + .07 * i, .5 + .05 * i, .07))), .03), (*(H + V((.02 + .07 * i, .5 + .05 * i, -.05))), .012)], 2, 5)
def wing(root, tips, bones):              # bat wing: skin between fingers
    r = V(root); L = [crom([(*r,), tuple(b), tuple(t)], 7) for b, t in zip(bones, tips)]; g = []
    for k in range(len(L) - 1):
        for j in range(6 if k < len(L) - 2 else 7): t = j / 6; sag = math.sin(t * math.pi) * .16; g.append([V(a).lerp(V(b), t) + (r - V(a)) * sag * (i / 14) ** 1.5 + V((0, 0, -.12)) * math.sin(t * math.pi) * i / 14 for i, (a, b) in enumerate(zip(L[k], L[k + 1]))])
    sheet(g, .055)
    for b, t in zip(bones, tips): tube([(*r, .085), (*b, .06), (*t, .02)], 7, 8)
wing((-.75, -.45, .7), [(-1.9, -1.75, 2.15), (-.95, -2.15, 1.75), (.0, -2.05, 1.15), (.55, -1.55, .55)], [(-1.1, -1.15, 1.75), (-.85, -1.25, 1.35), (-.35, -1.25, 1.0), (.0, -1.0, .6)])
wing((-.75, .55, .75), [(-.2, 1.95, 1.75), (.55, 1.95, 1.35), (1.15, 1.6, .85), (1.2, 1.0, .35)], [(-.55, 1.3, 1.5), (-.05, 1.25, 1.15), (.35, 1.1, .8), (.3, .85, .45)])
for x, y, s in ((-1.3, .2, 1), (-.4, -.6, -1), (-1.6, .9, 1)):  # claws
    a = V((x, y, .35)); f = a + V((-.45, s * .55, -.27)); tube([(*a, .2), (*(a + V((-.12, s * .42, .12))), .14), (*f, .09)], 4, 10)
    for k in (-1, 0, 1): tube([(*f, .07), (*(f + V((-.16, k * .13 + s * .05, .03))), .05), (*(f + V((-.30, k * .19 + s * .05, -.05))), .012)], 3, 6)
# rock under it all, a little rough
vs, fs = [], []; n, m = 14, 56
for i in range(n + 1):
    for j in range(m): r = i / n; t = j / m * math.tau; h = .16 * (1 - r ** 5) + .10 * noise.noise((math.cos(t) * r * 3, math.sin(t) * r * 3, 1)) * (1 - r ** 4); vs.append((2.0 * r * math.cos(t) - .05, 1.55 * r * math.sin(t), h - .08))
fs = [[i * m + j, (i + 1) * m + j, (i + 1) * m + (j + 1) % m, i * m + (j + 1) % m] for i in range(n) for j in range(m)]; b = len(vs); vs += [(2.0 * math.cos(j / m * math.tau) - .05, 1.55 * math.sin(j / m * math.tau), -.3) for j in range(m)]; fs += [[n * m + j, b + j, b + (j + 1) % m, n * m + (j + 1) % m] for j in range(m)] + [[b + j for j in range(m)][::-1]]; add(vs, fs)
me = bpy.data.meshes.new('george'); me.from_pydata(P, [], F); me.update(); bpy.ops.wm.read_factory_settings(use_empty=True) if 0 else None
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
ob = bpy.data.objects.new('george', me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=400); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
r = ob.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .026; r.use_smooth_shade = True
s = ob.modifiers.new('s', 'CORRECTIVE_SMOOTH') if 0 else ob.modifiers.new('s', 'SMOOTH'); s.factor = .35; s.iterations = 2
base = len(P); dg = bpy.context.evaluated_depsgraph_get()
def bake(name, tris):
    ob.modifiers.new('d', 'DECIMATE').ratio = 1; bpy.context.view_layer.update(); e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); n = len(e.data.loop_triangles) or sum(len(p.vertices) - 2 for p in e.data.polygons); ob.modifiers['d'].ratio = min(1, tris / n); bpy.context.view_layer.update()
    e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = bpy.data.meshes.new_from_object(e); m.materials.clear(); m.name = name; ob.modifiers.remove(ob.modifiers['d'])
    q = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(q); [setattr(p, 'use_smooth', True) for p in m.polygons]; print(name, len(m.polygons)); return q
for name, t, f in (('george', 21000, 'lm-free-george.raw.glb'), ('george_far', 1500, 'lm-free-far.raw.glb')):
    q = bake(name, t); bpy.ops.object.select_all(action='DESELECT'); q.select_set(True); bpy.ops.export_scene.gltf(filepath=f'{out}/{f}', export_format='GLB', use_selection=True, export_materials='NONE', export_texcoords=False, export_yup=True)
