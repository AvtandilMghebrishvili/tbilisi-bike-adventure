# Shared parts for the shop pictures: open-licence models placed in small sets, Cycles on the CPU. See credits/shops.json.
import bpy, math, random, os, glob, numpy as np
from mathutils import Vector, Matrix, Euler
SRC = os.environ.get('SHOP_SRC', '/home/user/assets/shops/')
R = random.Random(5); LIB = {}; MAT = {}; LAYER = 'back'; ALL = []

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); LIB.clear(); MAT.clear(); ALL.clear()
    S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = int(os.environ.get('SPP', 24)); S.cycles.adaptive_threshold = .04; S.cycles.sample_clamp_indirect = 3; S.cycles.use_denoising = True; S.cycles.max_bounces = 5
    S.render.threads_mode = 'FIXED'; S.render.threads = 2; S.render.film_transparent = True; S.view_settings.view_transform = 'Standard'; S.render.use_persistent_data = True
    S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (1, .95, .88, 1); bg.inputs[1].default_value = .45; return S

def layer(n):
    global LAYER; LAYER = n

def link(o):
    bpy.context.scene.collection.objects.link(o); o['layer'] = LAYER; ALL.append(o); return o

def col(h): return tuple(((h >> s & 255) / 255) ** 2.2 for s in (16, 8, 0)) + (1,)

def mat(h, rough=.6, metal=0, emit=0, noise=0, tex=None, scale=1, trans=0):
    k = (h, rough, metal, emit, noise, tex, scale, trans)
    if k in MAT: return MAT[k]
    m = bpy.data.materials.new('m'); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links; b = N['Principled BSDF']; c = col(h)
    b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if trans: b.inputs['Transmission Weight'].default_value = trans
    if emit: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit
    if noise or tex:
        tc = N.new('ShaderNodeTexCoord'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scale,) * 3; L.new(tc.outputs['Object'], mp.inputs[0])
        if tex: t = N.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(SRC + tex, check_existing=True); t.projection = 'BOX'; t.projection_blend = .2
        else: t = N.new('ShaderNodeTexNoise'); t.inputs['Detail'].default_value = 4; t.inputs['Scale'].default_value = 1
        L.new(mp.outputs[0], t.inputs[0])
        if tex: mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[6].default_value = c; L.new(t.outputs[0], mx.inputs[7]); L.new(mx.outputs[2], b.inputs['Base Color'])
        else:
            rp = N.new('ShaderNodeValToRGB'); rp.color_ramp.elements[0].position = .3; rp.color_ramp.elements[1].position = .7; rp.color_ramp.elements[0].color = tuple(x * (1 - noise) for x in c[:3]) + (1,); rp.color_ramp.elements[1].color = tuple(min(1, x * (1 + noise)) for x in c[:3]) + (1,); L.new(t.outputs[0], rp.inputs[0]); L.new(rp.outputs[0], b.inputs['Base Color'])
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .25; bp.inputs['Distance'].default_value = .01; L.new(t.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    MAT[k] = m; return m
WOOD = lambda h=0xc9a47a, s=.8: mat(h, .45, tex='ac/Wood051/wood_n.jpg', scale=s)

def mesh(V, F, m, smooth=False, loc=(0, 0, 0), rot=(0, 0, 0), sc=1):
    d = bpy.data.meshes.new('x'); d.from_pydata(V, [], F); d.materials.append(m)
    if smooth: d.polygons.foreach_set('use_smooth', [True] * len(d.polygons))
    o = link(bpy.data.objects.new('x', d)); o.location = loc; o.rotation_euler = rot; o.scale = (sc,) * 3 if not isinstance(sc, tuple) else sc; return o

def box(x, y, z, w, d, h, m, rz=0, bev=0):   # x,y centre, z bottom
    a, b = w / 2, d / 2; V = [(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0), (-a, -b, h), (a, -b, h), (a, b, h), (-a, b, h)]
    o = mesh(V, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, loc=(x, y, z), rot=(0, 0, rz))
    if bev: q = o.modifiers.new('b', 'BEVEL'); q.width = bev; q.segments = 3
    return o

def lathe(P, m, loc=(0, 0, 0), n=20, rot=(0, 0, 0), sc=1):
    V = [(r * math.cos(i / n * 6.2832), r * math.sin(i / n * 6.2832), z) for r, z in P for i in range(n)]; F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(P) - 1) for i in range(n)]
    return mesh(V, F, m, True, loc, rot, sc)

def ball(r, m, loc, sc=(1, 1, 1), rot=(0, 0, 0), bump=0):
    k = ('ball', bump)
    if k not in LIB:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4); o = bpy.context.object; d = o.data; d.polygons.foreach_set('use_smooth', [True] * len(d.polygons)); bpy.data.objects.remove(o)
        if bump:
            from mathutils import noise
            for v in d.vertices: v.co *= 1 + bump * noise.noise(v.co * 2.2)
        LIB[k] = d
    d = LIB[k]; kk = (k, m.name)
    if kk not in LIB: e = d.copy(); e.materials.clear(); e.materials.append(m); LIB[kk] = e
    o = link(bpy.data.objects.new('b', LIB[kk])); o.location = loc; o.scale = tuple(r * s for s in sc); o.rotation_euler = rot; return o

# A model from disk as mesh parts, each standing on z=0 with its middle over the origin. whole=True keeps all in one.
def lib(name, whole=True):
    k = (name, whole)
    if k in LIB: return LIB[k]
    f = SRC + (f'ob/{name[3:]}.glb' if name.startswith('ob/') else f'ph/{name}/{name}.gltf'); before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f); bpy.context.view_layer.update()
    new = [o for o in bpy.data.objects if o not in before]; parts = [(o.data, o.matrix_world.copy()) for o in new if o.type == 'MESH' and not o.name.lower().startswith('icosphere')]
    def norm(ps):
        lo, hi = np.full(3, 1e9), np.full(3, -1e9)
        for d, M in ps: a = np.empty(len(d.vertices) * 3, 'f'); d.vertices.foreach_get('co', a); m = np.array(M); b = a.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]; lo = np.minimum(lo, b.min(0)); hi = np.maximum(hi, b.max(0))
        lo, hi = Vector(lo.tolist()), Vector(hi.tolist()); T = Matrix.Translation((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)); return [(d, T @ M) for d, M in ps], hi - lo
    LIB[k] = [norm(parts)] if whole else sorted([norm([p]) for p in parts], key=lambda q: -q[1].z)
    for o in new: bpy.data.objects.remove(o)
    return LIB[k]

def put(name, x, y, z=0, rz=0, h=None, s=1, part=None, rot=None):   # h = wanted height
    L = lib(name, part is None); ps, size = L[0 if part is None else part % len(L)]; s = h / size.z if h else s
    M = Matrix.LocRotScale(Vector((x, y, z)), Euler(rot or (0, 0, rz)), Vector((s, s, s)))
    for d, m in ps: o = link(bpy.data.objects.new(name, d)); o.matrix_world = M @ m
    return size * s

def lamp(x, y, z, w, e, c=0xffd7a8, d=None, rot=(0, 0, 0)):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size = w; l.size_y = d or w; l.energy = e; l.color = col(c)[:3]; o = bpy.data.objects.new('l', l); bpy.context.scene.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = rot; o.visible_camera = False; return o

BRIGHT = [0xb5382c, 0xd98a2b, 0x2f6e4f, 0x2b5c8f, 0x7a3a5c, 0xe5d9bd, 0xd9b13b, 0x5c8a86, 0x8c5a3a, 0xf0ebe0, 0x34383f, 0xc76a4a]
SOFT = [0x3a4a5c, 0x7a2f2a, 0xc9b79a, 0x55604a, 0xe6dfd2, 0x2a2a2c, 0x8c6b52, 0x6d7f8f, 0xb98a5a, 0x5a3f55, 0x9aa58c, 0xd0c4b0]
# Fill a shelf from x0 to x1 with one kind of goods
def row(kind, x0, x1, y, z, room=.3, dep=2):
    x = x0 + .02
    while x < x1 - .03:
        if kind == 'bottle': put('wine_bottles_01', x + .04, y, z, R.uniform(-.3, .3), part=R.randrange(4)); (dep > 1) and put('wine_bottles_01', x + .04, y + .1, z, 0, part=R.randrange(4)); x += .092
        elif kind == 'book': w = R.uniform(.018, .05); h = R.uniform(.6, .92) * min(room, .3); o = box(x + w / 2, y + .1 - h * .33, z, w * .94, h * .68, h, mat(R.choice(BRIGHT + SOFT), .7), bev=.002); (w > .032) and box(x + w / 2, y + .1 - h * .67 - .001, z + h * .7, w * .7, .002, h * .12, mat(0xe8d9a8, .6)); x += w + (.0 if R.random() < .93 else .08)
        elif kind == 'oldbook': put('book_encyclopedia_set_01', x + .27, y, z); x += .56
        elif kind == 'face': w = R.uniform(.13, .18); h = w * 1.42; c = R.choice(BRIGHT); box(x + w / 2, y, z, w, .025, h, mat(c, .5)).rotation_euler[0] = -.12; box(x + w / 2, y - .016, z + h * .62, w * .7, .002, h * .16, mat(0xf4eedf)).rotation_euler[0] = -.12; box(x + w / 2, y - .014, z + h * .2, w * .5, .002, h * .3, mat(R.choice(BRIGHT))).rotation_euler[0] = -.12; x += w + .03
        elif kind == 'box': w = R.uniform(.07, .16); h = min(room, R.uniform(.1, .24)); c = R.choice(BRIGHT); n = R.randint(1, 3); q = R.choice(BRIGHT)
        elif kind == 'med': w = R.uniform(.05, .12); h = min(room, R.uniform(.05, .13)); c = 0xf3f3ef; n = R.randint(1, 4); q = R.choice([0x2b6fb0, 0x2f9a6a, 0xc9483c, 0x6a55a8, 0xe09a35])
        elif kind == 'can': put('russian_food_cans_01', x + .04, y, z, part=R.randrange(3), rz=R.uniform(-.2, .2)); x += .1
        elif kind == 'food': put('long_life_food', x + .05, y, z, part=R.randrange(3), rz=R.uniform(-.2, .2)); x += .11
        elif kind == 'clean': put(R.choice(['all_purpose_cleaner', 'bleach_bottle']), x + .07, y, z, h=min(room, .29)); x += .15
        elif kind == 'paint': put('spray_paint_bottles', x + .04, y, z, part=R.randrange(2), h=min(room, .22)); x += .08
        elif kind == 'tin': r = .085; lathe([(0, 0), (r, 0), (r, .18), (0, .18)], mat(0xc9ccd0, .3, .8), (x + r, y, z)); lathe([(r + .002, .03), (r + .002, .15)], mat(R.choice(BRIGHT), .5), (x + r, y, z)); x += r * 2 + .02
        elif kind == 'bread': s = put('ob/f9b22b6e76', x + .13, y, z, R.uniform(1.2, 1.9), h=.12); x += .27
        elif kind == 'shoti': shoti(x + .1, y, z, R.uniform(-.2, .2)); x += .19
        elif kind == 'bun': put('hamburger_buns', x + .06, y, z, part=R.randrange(3), rz=R.random() * 6); x += .115
        elif kind == 'croissant': put('croissant', x + .1, y, z, R.uniform(-.3, .3)); put('croissant', x + .1, y, z + .055, R.uniform(-.3, .3)) if R.random() < .5 else 0; x += .19
        elif kind == 'cake': put(R.choice(['carrot_cake', 'strawberry_chocolate_cake']), x + .13, y, z, R.random() * 6); x += .29
        elif kind == 'vase': n = R.choice(['ceramic_vase_01', 'ceramic_vase_02', 'ceramic_vase_03', 'ceramic_vase_04', 'antique_ceramic_vase_01', 'brass_vase_01', 'jug_01']); s = put(n, x + .1, y, z, R.random(), h=min(room, R.uniform(.16, .3))); x += .23
        elif kind == 'tea': put('tea_set_01', x + .1, y, z, part=R.randrange(len(lib('tea_set_01', False)))); x += .2
        elif kind == 'plant': put(R.choice(['potted_plant_02', 'potted_plant_04', 'potted_plant_04']), x + .1, y, z, R.random() * 6, h=min(room, R.uniform(.24, .34))); x += .25
        elif kind == 'tonic': r = R.uniform(.02, .032); h = min(room, R.uniform(.12, .22)); c = R.choice([0xf0ece4, 0x2a2a2c, 0xd9b3b0, 0xc9a35a, 0x86a59a, 0x5a3f55]); lathe([(0, 0), (r, 0), (r, h * .75), (r * .5, h * .8), (r * .5, h), (0, h)], mat(c, .25), (x + r, y, z)); x += r * 2.5
        elif kind == 'fold':
            zz = z
            for i in range(R.randint(2, 5)): t = R.uniform(.03, .05); zz + t < z + room and box(x + .14, y, zz, .25 + R.uniform(-.01, .01), .28, t * .92, mat(R.choice(SOFT), .9, noise=.12, scale=30), bev=.015); zz += t
            x += .31
        elif kind == 'shoe': shoe(x + .13, y, z); x += .28
        elif kind == 'phone': box(x + .05, y, z + .01, .075, .008, .15, mat(0x101114, .15), bev=.003).rotation_euler[0] = -.25; box(x + .05, y - .006, z + .02, .066, .002, .13, mat(R.choice([0x35557a, 0x8a5a3a, 0x54607a, 0x3a6a5c]), .2, emit=.6)).rotation_euler[0] = -.25; box(x + .05, y + .03, z, .05, .05, .02, mat(0xe8e8e8)); x += .12
        elif kind == 'gear': n, h = R.choice([('boombox', .2), ('Camera_01', .14), ('classic_laptop', .24), ('gamepad', .08), ('vintage_radio_transceiver', .25)]); s = put(n, x + .2, y, z, h=min(room, h)); x += s.x + .05 if s.x < .6 else .5
        elif kind == 'tool': n, h = R.choice([('metal_toolbox', .22), ('Drill_01', .2), ('oil_tin', .2), ('medical_box', .1), ('wooden_bucket_01', .24)]); s = put(n, x + .18, y, z, h=min(room, h)); x += min(s.x, .5) + .06
        elif kind == 'bag': bag(x + .17, y, z, R.choice(SOFT)); x += .36
        if kind in ('box', 'med'):
            for i in range(n):
                if (i + 1) * h < room: box(x + w / 2, y, z + i * h, w * .96, .1, h * .97, mat(c, .45)); box(x + w / 2, y - .051, z + i * h + h * .55, w * .8, .002, h * .25, mat(q, .4)); box(x + w / 2, y - .051, z + i * h + h * .2, w * .5, .002, h * .1, mat(0x555555 if kind == 'med' else 0xf4eedf, .4))
            x += w + .008

def shoti(x, y, z, a=0, flat=False):   # the long pointed loaf from a clay oven
    k = 'shoti'
    if k not in LIB:
        from mathutils import noise
        V = []; F = []; n = 34; q = 14
        for i in range(n + 1):
            t = i / n * 2 - 1; w = .085 * max(.02, (1 - abs(t) ** 2.2)) ** .75; c = t * t * .07
            for j in range(q): b = j / q * 6.2832; f = 1 + .12 * noise.noise(Vector((t * 5, b, 1))); V.append((w * math.cos(b) * f + c, t * .21, max(0, .022 + .026 * math.sin(b) * f * (1 - .5 * abs(t)))))
        for i in range(n):
            for j in range(q): F.append((i * q + j, i * q + (j + 1) % q, (i + 1) * q + (j + 1) % q, (i + 1) * q + j))
        d = bpy.data.meshes.new('shoti'); d.from_pydata(V, [], F); d.polygons.foreach_set('use_smooth', [True] * len(F)); d.materials.append(mat(0xc98a45, .7, noise=.45, scale=14)); LIB[k] = d
    o = link(bpy.data.objects.new('s', LIB[k])); o.location = (x, y, z); o.rotation_euler = (0, 0, a) if not flat else (math.pi / 2 - .15, 0, a); return o

SHOES = {'ob/191bd8c107': 1, 'ob/1ed333dc22': 1, 'ob/27abe84ed8': 0, 'ob/31ed3740f4': 1, 'ob/6ba3edebfa': 0, 'ob/6d656faa5a': 1, 'ob/c890b4ec89': 1, 'ob/e98b7daf67': 0}
def shoe(x, y, z, a=None):
    n = R.choice(list(SHOES)); lw = lib(n)[0][1]; s = .26 / max(lw.x, lw.y); put(n, x, y, z, (math.pi / 2 if SHOES[n] else 0) + (R.uniform(-.25, .25) if a is None else a), s=s)

def bag(x, y, z, c):
    m = mat(c, .45, noise=.15, scale=25); box(x, y, z, .28, .1, .2, m, bev=.03); V = [(x + math.cos(i / 16 * math.pi) * .08, y, z + .19 + math.sin(i / 16 * math.pi) * .12) for i in range(17)]; tube(V, .008, m)

def tube(P, r, m):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; s = c.splines.new('POLY'); s.points.add(len(P) - 1)
    for i, p in enumerate(P): s.points[i].co = (*p, 1)
    c.materials.append(m); return link(bpy.data.objects.new('t', c))

# A garment on a hanger, seen from the front (w wide in x); rz turns it side on for a rail
def garment(x, y, ztop, c, rz=0, L=.8, w=.44, kind=0):
    from mathutils import noise
    V = []; F = []; nx, nz = 18, 22; sd = R.random() * 90
    for s in (-1, 1):
        for j in range(nz + 1):
            v = j / nz
            for i in range(nx + 1):
                u = i / nx * 2 - 1; hw = w / 2 * (1 - .1 * math.sin(min(1, v * 1.6) * 3.14) + (.35 * v if kind == 1 else .04 * v)); z = -v * L - .1 * abs(u) ** 1.6 * (1 - v) ; th = .03 * (1 - u * u) ** .5 + .004; f = .02 * v * math.sin(u * 11 + sd) + .012 * noise.noise(Vector((u * 4, v * 5, sd)))
                V.append((u * hw, s * th + f, z))
    m = (nx + 1) * (nz + 1)
    for s in (0, 1):
        for j in range(nz):
            for i in range(nx): a = s * m + j * (nx + 1) + i; F.append((a, a + 1, a + nx + 2, a + nx + 1) if s == 0 else (a, a + nx + 1, a + nx + 2, a + 1))
    M = mat(c, .9, noise=.14, scale=9); o = mesh(V, F, M, True, (x, y, ztop), (0, 0, rz))
    if kind != 1:
        for s in (-1, 1): q = lathe([(.075, 0), (.06, -.25), (.048, -.52), (.0, -.52)], M, (x + math.cos(rz) * s * (w / 2 - .035), y + math.sin(rz) * s * (w / 2 - .035), ztop - .1), 12, (0, -s * .13 * abs(math.cos(rz)), rz))
    tube([(x - .12 * math.cos(rz), y - .12 * math.sin(rz), ztop + .0), (x, y, ztop + .05), (x, y, ztop + .1)], .004, mat(0xbfc3c6, .3, .9))

def rail(x, y, z, w, n, along=True, L=(.7, 1.05)):
    tube([(x - w / 2, y, z), (x + w / 2, y, z)], .012, mat(0x2a2b2d, .35, .8))
    for i in range(n): garment(x - w / 2 + (i + .5) * w / n, y, z - .09, R.choice(SOFT), math.pi / 2 + R.uniform(-.12, .12), R.uniform(*L), kind=R.randrange(2))

def flower(x, y, z, c, r=.035, tilt=None):
    k = ('fl', c, r)
    if k not in LIB:
        V = []; F = []
        for q in range(4):
            rr = r * (1 - q * .22); n = 7 - q
            for i in range(n):
                a = (i + q * .5) / n * 6.2832; b = len(V); up = .15 + q * .34
                for t, wd, h in ((.1, .15, 0), (.6, .55, .5), (1, .42, .8)):
                    for s in (-1, 0, 1): V.append(((math.cos(a) * t + -math.sin(a) * s * wd) * rr, (math.sin(a) * t + math.cos(a) * s * wd) * rr, h * up * r * 1.7 - (s * s) * .0 + q * .004))
                for j in range(2):
                    for s in (0, 1): e = b + j * 3 + s; F.append((e, e + 1, e + 4, e + 3))
        d = bpy.data.meshes.new('fl'); d.from_pydata(V, [], F); d.polygons.foreach_set('use_smooth', [True] * len(F)); d.materials.append(mat(c, .6, noise=.25, scale=40)); LIB[k] = d
    o = link(bpy.data.objects.new('f', LIB[k])); o.location = (x, y, z); o.rotation_euler = tilt or (R.uniform(-.5, .9), R.uniform(-.6, .6), R.random() * 6)

def leaf(x, y, z, s, c=0x3f6b34):
    m = mat(c, .55, noise=.3, scale=12); mesh([(0, 0, 0), (.25, 0, .35), (0, .06, .5), (-.25, 0, .35), (0, 0, 1)], [(0, 1, 2), (0, 2, 3), (1, 4, 2), (2, 4, 3)], m, True, (x, y, z), (R.uniform(-1, 1), R.uniform(-1, 1), R.random() * 6), s)

FLOWERS = [0xc22f3f, 0xe9b6c0, 0xf3efe2, 0xe8b830, 0xd96a34, 0x9a5bb0, 0xe0567e]
def bunch(x, y, z, r, h, cols, n=26, fr=.036, pot=True):   # flowers in a bucket
    if pot: lathe([(0, 0), (r * .72, 0), (r, h * .42), (r * 1.04, h * .42), (r * .9, h * .4)], mat(R.choice([0x8d959a, 0x55605a, 0xb7bcbf]), .4, .6), (x, y, z), 24)
    b = z + (h * .42 if pot else 0)
    for i in range(n * 3): a = R.random() * 6.28; q = R.random() ** .5 * r * 1.15; leaf(x + math.cos(a) * q, y + math.sin(a) * q, b + R.uniform(0, h * .32), R.uniform(.05, .11), R.choice([0x3f6b34, 0x547f3c, 0x2e5530]))
    for i in range(n): a = i * 2.4; q = ((i + .5) / n) ** .5 * r * 1.25; flower(x + math.cos(a) * q, y + math.sin(a) * q, b + h * .5 * (1 - (q / r / 1.25) ** 2 * .45) + R.uniform(-.02, .02), R.choice(cols), fr)

def camera(loc, rot, sx, sy, px, py, clip=(.01, 50)):
    S = bpy.context.scene; c = S.camera
    if not c: c = S.camera = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); S.collection.objects.link(c)
    c.data.type = 'ORTHO'; c.data.ortho_scale = max(sx, sy); c.data.clip_start, c.data.clip_end = clip; c.location = loc; c.rotation_euler = rot
    # Stretch pixels where the cell has another shape than the thing
    S.render.resolution_x, S.render.resolution_y = px, py; S.render.resolution_percentage = int(os.environ.get('PCT', 100)); a = (sx / px) / (sy / py); S.render.pixel_aspect_x, S.render.pixel_aspect_y = (a, 1) if a >= 1 else (1, 1 / a)
def shoot(f): S = bpy.context.scene; S.render.filepath = f; bpy.ops.render.render(write_still=True)
