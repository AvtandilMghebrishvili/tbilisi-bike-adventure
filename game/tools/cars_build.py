"""Vehicles for site/js/cars.js: raw CC BY models -> site/models/car-*.glb
   /home/user/assets/v/bin/python tools/cars_build.py [name ...]     (raw files: /home/user/assets/cars/raw/<uid8>.glb)
Every source face gets a class (paint, glass, lamp, tyre ...); what nobody can see is dropped; badges and foreign plates go, an
invented Georgian plate comes; then three levels: near (+ clear glass), mid, far (a ray-cast loft). Vertex data:
 POSITION, NORMAL, TEXCOORD_0, _C = rgb + (roughness | glass alpha), _K = kind, wheel 0..4, metalness, ambient light
 kinds: 0 plain 1 paint 2 lamp 3 driver 4 plate 5 destination display 6 livery band 7 lit cabin 8 lit window seen from afar"""
import bpy, sys, re, json, struct, io, os, math, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import meshoptimizer as mo
import ctypes as ct
from meshoptimizer.simplifier import lib as _l   # the wheel forgets to say that the error is a float
_l.meshopt_simplifyWithAttributes.restype = ct.c_size_t
_l.meshopt_simplifyWithAttributes.argtypes = [ct.POINTER(ct.c_uint), ct.POINTER(ct.c_uint), ct.c_size_t, ct.POINTER(ct.c_float), ct.c_size_t, ct.c_size_t, ct.POINTER(ct.c_float), ct.c_size_t, ct.POINTER(ct.c_float), ct.c_size_t, ct.POINTER(ct.c_ubyte), ct.c_size_t, ct.c_float, ct.c_uint, ct.POINTER(ct.c_float)]
RAW, OUT = '/home/user/assets/cars/raw/', os.path.abspath(os.path.join(os.path.dirname(__file__), '../site/models/')) + '/'
PLAIN, PAINT, LAMP, DRIVER, PLATE, DISPLAY, BAND, CABIN, LIT = range(9)

def srgb(c): c = np.asarray(c, float); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def base_image(m):
    if not m or not m.node_tree: return None
    for b in m.node_tree.nodes:
        if b.type != 'BSDF_PRINCIPLED': continue
        st = [l.from_node for l in b.inputs['Base Color'].links]
        while st:
            n = st.pop()
            if n.type == 'TEX_IMAGE' and n.image: return n.image
            for i in n.inputs: st += [l.from_node for l in i.links]
def pixels(im, size):
    a = np.empty(im.size[0] * im.size[1] * 4, 'f'); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], 4)[::-1]
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).convert('RGB').resize(size, Image.LANCZOS)).astype('u1')

class Soup:
    """Triangles with everything per corner: p n uv (T,3,k), grp (T,) index into groups"""
    def __init__(s): s.p, s.n, s.u, s.g, s.groups, s.uvkeep = [], [], [], [], [], {}
    def group(s, **k):
        k = dict(kind=PLAIN, rgb=(.5, .5, .5), r=.6, m=0, wheel=0, cell=None, glass=0, inner=0, name='') | k; key = json.dumps(k, sort_keys=True)
        for i, g in enumerate(s.groups):
            if g['key'] == key: return i
        k['key'] = key; s.groups.append(k); return len(s.groups) - 1
    def add(s, p, n, u, g): s.p.append(np.asarray(p, float).reshape(-1, 3, 3)); s.n.append(np.asarray(n, float).reshape(-1, 3, 3)); s.u.append(np.asarray(u, float).reshape(-1, 3, 2)); s.g.append(np.broadcast_to(np.asarray(g), (len(s.p[-1]),)).astype(int))
    def done(s): s.p, s.n, s.u, s.g = map(np.concatenate, (s.p, s.n, s.u, s.g)); return s
    def keep(s, m): s.p, s.n, s.u, s.g = s.p[m], s.n[m], s.u[m], s.g[m]; return s

def load(spec):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=RAW + spec['uid'] + '.glb')
    parts = []
    for o in bpy.data.objects:
        if o.type != 'MESH': continue
        me = o.data
        if spec.get('smooth'):
            import bmesh
            bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=spec.get('weld', 1e-4)); bm.to_mesh(me); bm.free()
            for n in ('custom_normal',):
                if n in me.attributes: me.attributes.remove(me.attributes[n])
            me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(spec['smooth']))
        me.calc_loop_triangles(); nl = len(me.loops); T = len(me.loop_triangles)
        if not T: continue
        lt = np.empty(T * 3, 'i'); me.loop_triangles.foreach_get('loops', lt); lv = np.empty(nl, 'i'); me.loops.foreach_get('vertex_index', lv); mi = np.empty(T, 'i'); me.loop_triangles.foreach_get('material_index', mi)
        co = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); nn = np.empty(nl * 3, 'f'); me.corner_normals.foreach_get('vector', nn); nn = nn.reshape(-1, 3)
        M = np.array(o.matrix_world); N = np.linalg.inv(M[:3, :3]).T; p = co[lv[lt]] @ M[:3, :3].T + M[:3, 3]; n = nn[lt] @ N.T; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        if np.linalg.det(M[:3, :3]) < 0: p = p.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3); n = n.reshape(-1, 3, 3)[:, ::-1].reshape(-1, 3); lt = lt.reshape(-1, 3)[:, ::-1].reshape(-1)
        u = np.zeros((nl, 2), 'f')
        if me.uv_layers: a = np.empty(nl * 2, 'f'); me.uv_layers[0].uv.foreach_get('vector', a); u = a.reshape(-1, 2)
        c = None
        if me.color_attributes:
            ca = me.color_attributes[0]; a = np.empty(len(ca.data) * 4, 'f'); ca.data.foreach_get('color', a); a = a.reshape(-1, 4); c = a[lt] if ca.domain == 'CORNER' else a[lv[lt]]; c = c.reshape(-1, 3, 4)[:, :, :3].mean(1)
        p = np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1); n = np.stack([n[:, 0], n[:, 2], -n[:, 1]], 1)   # y up
        f = spec['fwd']; rot = {'-y': lambda v: v, '+y': lambda v: v * [-1, 1, -1], '+x': lambda v: np.stack([-v[:, 2], v[:, 1], v[:, 0]], 1), '-x': lambda v: np.stack([v[:, 2], v[:, 1], -v[:, 0]], 1)}[f]
        for k in range(max(1, len(me.materials))):
            q = mi == k
            if q.any(): m = me.materials[k] if me.materials else None; e = np.repeat(q, 3); parts.append(dict(tag=f"{o.name}|{m.name if m else ''}", mat=m, p=rot(p[e]).reshape(-1, 3, 3), n=rot(n[e]).reshape(-1, 3, 3), u=u[lt[e]].reshape(-1, 3, 2), c=c[q] if c is not None else None))
    parts = [q for q in parts if not re.search(spec.get('drop', '^$'), q['tag'], re.I)]
    P = np.concatenate([q['p'].reshape(-1, 3) for q in parts]); lo, hi = P.min(0), P.max(0); k = spec['L'] / (hi[2] - lo[2])
    # wheels from the tyres' own boxes: front left, front right, rear left, rear right
    def norm(p): return (p - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * k * [spec.get('sx', 1), spec.get('sy', 1), 1]
    if 'tyre' in spec:
        t = np.concatenate([norm(q['p']) for q in parts if re.search(spec['tyre'], q['tag'], re.I)]); c = t.mean(1); spec['wheels'] = []; e = 0
        for sz in (1, -1):
            for sx in (1, -1): b = t[(c[:, 0] * sx > 0) & (c[:, 2] * sz > 0)].reshape(-1, 3); l, h = b.min(0), b.max(0); spec['wheels'].append(tuple(round(float(v), 3) for v in ((l[0] + h[0]) / 2, (l[2] + h[2]) / 2, (h[1] - l[1]) / 2))); e = max(e, (h[0] - l[0]) / 2)
        spec.setdefault('tw', round(float(e) + .02, 3))
    for q in parts: q['p'] = (q['p'] - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * k * [spec.get('sx', 1), spec.get('sy', 1), 1]
    return parts

def badges(spec, parts):
    """Loose pieces of the named parts that lie inside a box (x0,x1,y0,y1,z0,z1)"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    for q in parts:
        B = [b[1:] for b in spec.get('badge', ()) if re.search(b[0], q['tag'], re.I)]
        if not B: continue
        _, i = np.unique(np.round(q['p'].reshape(-1, 3) * 3000).astype(int), axis=0, return_inverse=True); i = i.reshape(-1, 3); l = connected_components(coo_matrix((np.ones(len(i) * 2), (np.r_[i[:, 0], i[:, 1]], np.r_[i[:, 1], i[:, 2]])), (i.max() + 1,) * 2))[1][i[:, 0]]; k = np.ones(len(i), bool)
        for c in np.unique(l):
            v = q['p'][l == c].reshape(-1, 3); lo, hi = v.min(0), v.max(0)
            if any((lo > np.array(b[::2])).all() and (hi < np.array(b[1::2])).all() for b in B): k[l == c] = False
        for a in ('p', 'n', 'u', 'c'): q[a] = q[a][k] if q[a] is not None else None
    return [q for q in parts if len(q['p'])]

def classify(spec, parts):
    S, cells = Soup(), {}
    for q in parts:
        for rx, act in spec['rules']:
            if not re.search(rx, q['tag'], re.I): continue
            sel = act(q) if callable(act) else [(np.ones(len(q['p']), bool), act)]
            for m, a in sel:
                if a is None or not m.any(): continue
                name, tex = (a.split('+') + [None])[:2]; c = dict(CLASSES[name]); cell = None; u = q['u'][m].copy()
                if tex is not None:
                    im = base_image(q['mat']); raw = tex.endswith('!'); cell = im.name + '!' * raw; cells.setdefault(cell, dict(im=im, size=int(tex.strip('!') or 256), mask=None if raw else spec.get('mask', {}).get(q['mat'].name), wipe=spec.get('wipe', ()))); u -= np.floor(u.mean(1, keepdims=True)); u = np.clip(u, 0, 1); u[..., 1] = 1 - u[..., 1]
                    c['rgb'] = spec.get('gain', {}).get(q['mat'].name, (1, 1, 1))
                else: u[:] = 0     # no seams where there is no picture
                p = q['p'][m]; w = np.zeros(len(p), int)
                if not c.get('fixed'):
                    ctr = p.mean(1)
                    for i, (x, z, r) in enumerate(spec['wheels']):
                        d = np.hypot(p[..., 1] - spec.get('ry', r), p[..., 2] - z).max(1); w[(d < r * 1.02) & (abs(ctr[:, 0] - x) < spec.get('tw', .16))] = i + 1
                    if not c.get('turns') and not re.search(spec.get('wheelpart', '^$'), q['tag'], re.I): w[:] = 0
                for i in np.unique(w): e = w == i; S.add(p[e], q['n'][m][e], u[e], S.group(kind=c.get('kind', 0), rgb=tuple(c['rgb']), r=c['r'], m=c.get('m', 0), wheel=int(i), cell=cell, glass=c.get('glass', 0), inner=c.get('inner', 0), name=name))
            break
        else: print('   no rule for', q['tag'])
    return S.done(), cells

def crumbs(S, d):
    """Loose pieces smaller than d go (bolts, diodes, clips); inside the car already below 4 d"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    _, i = np.unique(np.round(S.p.reshape(-1, 3) * 3000).astype(int), axis=0, return_inverse=True); i = i.reshape(-1, 3); l = connected_components(coo_matrix((np.ones(len(i) * 2), (np.r_[i[:, 0], i[:, 1]], np.r_[i[:, 1], i[:, 2]])), (i.max() + 1,) * 2))[1][i[:, 0]]; n = l.max() + 1; lo, hi = np.full((n, 3), 9.), np.full((n, 3), -9.); f = np.repeat(l, 3); np.minimum.at(lo, f, S.p.reshape(-1, 3)); np.maximum.at(hi, f, S.p.reshape(-1, 3)); s = np.linalg.norm(hi - lo, axis=1)[l]; m = np.where(np.array([g['inner'] or g['name'] in ('under', 'disc') for g in S.groups])[S.g], 4 * d, d); print('   pieces', n, 'crumbs', (s < m).sum()); return S.keep(s >= m)
def tree(P): v = P.reshape(-1, 3); return BVHTree.FromPolygons(v.tolist(), np.arange(len(v)).reshape(-1, 3).tolist())
LOOSE = dict(under=10, undertex=8, disc=10, paint=.4, glass=.4, gloss=.7, redlens=2, lamp=1.5)     # how much error each class may show
RNG = np.random.default_rng(3)
def onewheel(S, spec):
    """The front left wheel serves four times"""
    w = np.array([g['wheel'] for g in S.groups])[S.g]; b = w == 1; W = spec['wheels']; P, N, U, G = [S.p[w < 2]], [S.n[w < 2]], [S.u[w < 2]], [S.g[w < 2]]; c = np.array([W[0][0], W[0][2], W[0][1]])
    for i in (1, 2, 3):
        t = np.array([1, 1, 1]) if W[i][0] > 0 else np.array([-1, 1, -1]); d = np.array([W[i][0], W[0][2], W[i][1]]); P.append((S.p[b] - c) * t + d); N.append(S.n[b] * t); U.append(S.u[b]); G.append(np.array([S.group(**{k: v for k, v in S.groups[g].items() if k != 'key'} | dict(wheel=i + 1)) for g in S.g[b]]))
    S.p, S.n, S.u, S.g = map(np.concatenate, (P, N, U, G)); return S
def visible(S):
    """Faces somebody standing outside can see, through the windows too"""
    clear = np.array([bool(g['glass']) for g in S.groups])[S.g]; T = tree(S.p[~clear]); keep = clear.copy(); C = S.p.mean(1); N = np.cross(S.p[:, 1] - S.p[:, 0], S.p[:, 2] - S.p[:, 0]); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    az = RNG.random(48) * 6.2832; el = np.radians(RNG.random(48) * 62 - 9); D = np.stack([np.cos(el) * np.cos(az), np.sin(el), np.cos(el) * np.sin(az)], 1)
    for i in np.flatnonzero(~clear):
        c, n = C[i], N[i]
        for d in D:
            s = 1 if d @ n > 0 else -1
            if abs(d @ n) < .08: continue
            if T.ray_cast(Vector(c + n * s * .002), Vector(d), 9)[0] is None: keep[i] = True; break
    # their neighbours too, so that no pinholes open
    key = np.round(S.p.reshape(-1, 3) * 500).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1, 3); vis = np.zeros(inv.max() + 1, bool); vis[inv[keep]] = True
    return S.keep(keep | (vis[inv].sum(1) >= 2))

def index(p, n, u, weld=False):
    f = np.concatenate([np.round(p.reshape(-1, 3) * (700 if weld else 4000)), np.round(n.reshape(-1, 3) * (0 if weld else 40)), np.round(u.reshape(-1, 2) * 2048)], 1).astype(np.int32); _, i, inv = np.unique(f, axis=0, return_index=True, return_inverse=True)
    return p.reshape(-1, 3)[i], n.reshape(-1, 3)[i], u.reshape(-1, 2)[i], inv.reshape(-1).astype(np.uint32)

def creases(p, u, ix, ang=38):
    """Normals again after a rough simplification: smooth inside a crease angle, split across it"""
    t = p[ix.reshape(-1, 3)].astype(float); fn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]); l = np.linalg.norm(fn, axis=1); k = l > 1e-10; ix, fn, l = ix.reshape(-1, 3)[k], fn[k], l[k]; un = fn / l[:, None]; at = [[] for _ in p]; c = math.cos(math.radians(ang))
    for f, tri in enumerate(ix):
        for v in tri: at[v].append(f)
    n = np.zeros((len(ix), 3, 3))
    for f, tri in enumerate(ix):
        for j, v in enumerate(tri): a = np.array(at[v]); m = fn[a[un[a] @ un[f] > c]].sum(0); n[f, j] = m / (np.linalg.norm(m) + 1e-12)
    return index(p[ix], n, u[ix])

def simplify(S, target, weight, rough=False):
    """One geometric error for the whole car, found by bisection; weight(group) loosens or drops a group"""
    G = []
    for g in np.unique(S.g):
        w = weight(S.groups[g])
        if not w: continue
        m = S.g == g; p, n, u, ix = index(S.p[m], S.n[m], S.u[m], rough); G.append((g, w, p.astype('f'), n.astype('f'), u.astype('f'), ix))
    def run(e):
        out, tot = [], 0
        for g, w, p, n, u, ix in G:
            a = np.concatenate([n, u], 1).astype('f').copy(); d = np.empty(len(ix), 'u4'); ew = e * w; tw = 4. if S.groups[g]['cell'] else 0.
            k = mo.simplify_with_attributes(d, ix, p, a, np.array([.1 * ew ** .5 * (.4 if rough else 1)] * 3 + [tw * .3 * ew ** .5] * 2, 'f'), target_index_count=0, target_error=float(ew), options=mo.SIMPLIFY_ERROR_ABSOLUTE | mo.SIMPLIFY_PRUNE)
            out.append((g, p, n, u, d[:k].copy())); tot += k // 3
        return out, tot
    out, tot = run(1e-5)
    if tot > target:
        lo, hi = 1e-5, .3
        for _ in range(14):
            e = math.sqrt(lo * hi); o, t = run(e)
            if t > target: lo = e
            else: hi = e; out, tot = o, t
        print(f'   {target}: {tot} triangles at {hi * 1000:.1f} mm')
        if os.environ.get('WHY'): [print('     ', S.groups[g]['name'], S.groups[g]['wheel'], len(d) // 3, 'of', next(len(q[5]) // 3 for q in G if q[0] == g), 'vertices', len(p)) for g, p, n, u, d in out]
    if rough: out = [(o[0], *creases(o[1], o[3], o[4])) if not S.groups[o[0]]['kind'] in (PLATE, DISPLAY) else o for o in out if len(o[4])]; out = [(g, *(a.astype('f') for a in q[:3]), q[3]) for g, *q in out]
    return out

def flatten(S, cells):
    """Pictures cut into hundreds of islands cannot be simplified: from afar every face gets one plain colour instead"""
    for g in np.unique(S.g):
        G = S.groups[g]
        if not G['cell'] or G['kind'] != PAINT: continue
        c = cells[G['cell']]; m = np.flatnonzero(S.g == g); a = pixels(c['im'], (512, 512)).astype(float); w = c['mask'](a) if c['mask'] else np.zeros(a.shape[:2]); q = S.u[m].mean(1); i = np.clip((q * 512).astype(int), 0, 511); col = a[i[:, 1], i[:, 0]]; paint = w[i[:, 1], i[:, 0]] > .4
        lv = np.array([18, 60, 215])[np.abs(col.mean(1)[:, None] - [18, 60, 215]).argmin(1)]
        for k, cls in ((None, 'paint'), (18, 'gloss'), (60, 'trim'), (215, 'chrome')): e = paint if k is None else ~paint & (lv == k); d = CLASSES[cls]; S.g[m[e]] = S.group(kind=d.get('kind', 0), rgb=tuple(d['rgb']), r=d['r'], m=d.get('m', 0), name=cls)
        S.u[m] = 0

def ambient(p, n, T, reach=.55, k=20):
    d = RNG.normal(size=(k, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); o = np.ones(len(p))
    for i in range(len(p)):
        h = 0
        for q in d:
            v = q + n[i]; l = np.linalg.norm(v)
            if l < 1e-3: continue
            v = v / l; a = p[i] + n[i] * .012 + v * .01; hit = T.ray_cast(Vector(a), Vector(v), reach)[3]
            if hit is not None: h += 1 - hit / reach * .6
            elif v[1] < 0 and a[1] / -v[1] < 1.2: h += .55 * (1 - a[1] / -v[1] / 1.2)
        o[i] = 1 - h / k
    return np.clip(o * 1.12, .12, 1)

def pack(S, out, rect, T=None, opaque_glass=False, ao=True):
    V = dict(p=[], n=[], u=[], c=[], k=[]); I = []; b = 0
    for g, p, n, u, ix in out:
        G = S.groups[g]; use, inv = np.unique(ix, return_inverse=True); p, n, u = p[use], n[use], u[use]
        if not len(use): continue
        x0, y0, w, h = rect[G['cell'] or (None if G['kind'] in (PAINT, BAND) else '')]; u = np.stack([x0 + u[:, 0] * w, y0 + u[:, 1] * h], 1) if G['cell'] or G['kind'] in (PLATE, DISPLAY) else np.tile([x0 + w / 2, y0 + h / 2], (len(p), 1))
        if G['kind'] in (PLATE, DISPLAY): u = out_uv(p, S.uvkeep[g])
        rgb, r = G['rgb'], G['r']
        if opaque_glass and G['glass']: rgb, r = ((.012, .015, .017), .06) if G['glass'] > .3 else ((.75, .78, .8), .12)
        V['p'].append(p); V['n'].append(n); V['u'].append(u); V['c'].append(np.tile([*rgb, G['glass'] if G['glass'] and not opaque_glass else r], (len(p), 1)))
        a = np.ones(len(p)) if not ao or G['wheel'] else ambient(p, n, T); a = a if G['kind'] != PAINT else np.clip(a * .8 + .22, 0, 1)
        if G['wheel']: a[:] = .85
        if G['inner']: a = a * .6
        V['k'].append(np.stack([np.full(len(p), LIT if opaque_glass and G['name'] == 'tint' else G['kind']), np.full(len(p), G['wheel']), np.full(len(p), round(G['m'] * 255)), np.round(a * 255)], 1)); I.append(inv + b); b += len(p)
    return {k: np.concatenate(v) for k, v in V.items()} | {'i': np.concatenate(I)}
def out_uv(p, f): (o, dx, dy) = f; q = p - o; return np.stack([q @ dx / (dx @ dx), q @ dy / (dy @ dy)], 1)

def far(S, spec):
    """At a hundred metres: a loft whose stations and colours are read off the car by rays"""
    g = S.groups
    if 'make' in spec: m = np.array([G['name'] != 'trim' for G in g])[S.g]; S.p, S.g = S.p[m], S.g[m]     # louvres would turn whole panels black
    L, H = spec['L'], S.p[..., 1].max(); T = tree(S.p); w0 = max(abs(x) for x, _, _ in spec['wheels']) + spec.get('tw', .16) * .5; z = np.linspace(-1, 1, 15); z = np.sign(z) * (1 - (1 - abs(z)) ** 1.25) * (L / 2 - .03); rows, F = [], []
    def look(o, d, l=9): h = T.ray_cast(Vector(o), Vector(d), l); return (np.array(h[0]), S.g[h[2]]) if h[0] is not None else (None, None)
    for q in z:
        top = max([h[0][1] for x in ((1.0,) if spec.get('boxy') else (0, .25, .5)) if (h := look((x, 9, q), (0, -1, 0)))[0] is not None and h[0][1] > .3] or [.5]); r = []; bot = max(.18, min(.4, .24))
        for f in (0, .28, .55, .78, .95):
            y = bot + (top - bot) * f; xs = [h[0][0] for h in (look((4, y, q), (-1, 0, 0)),) if h[0] is not None and h[0][0] > 0]; r.append((min(xs[0], w0 + .06) if xs else .3, y))
        r.append((r[-1][0] - .06 if spec.get('boxy') else min(r[-1][0], .3), top)); rows.append([(x, y, q) for x, y in r])
    R = np.array(rows); V = dict(p=[], n=[], u=[], c=[], k=[]); I = []; ctr = np.array([0, H * .45, 0])
    def quad(P, hit=None, col=None):
        P = np.array(P); n = np.cross(P[1] - P[0], P[2] - P[0]) + np.cross(P[2] - P[0], P[3] - P[0]); l = np.linalg.norm(n)
        if l < 1e-6: return
        n /= l; c = P.mean(0); out = np.array([np.sign(c[0]) if abs(n[0]) > .6 else 0, 1 if abs(n[1]) > .6 else 0, np.sign(c[2]) if abs(n[2]) > .6 else 0], float)
        if n @ (c - ctr) < 0: P = P[::-1]; n = -n
        G = dict(kind=0, rgb=(.02, .02, .02), r=.8, m=0) if col is None else col
        if col is None:
            h = look(c + n * .6, -n, 1.6)[1]
            if h is not None: G = g[h]; G = G if not G['glass'] else dict(kind=LIT if G['name'] == 'tint' else 0, rgb=(.015, .018, .02), r=.08, m=0) if G['glass'] > .3 else dict(kind=2, rgb=(.8, .8, .78), r=.2, m=0)
            if G.get('cell') and G['kind'] != PAINT: G = G | dict(rgb=spec.get('cellrgb', (.05, .05, .05)) if G['kind'] != LAMP else (.7, .03, .02) if c[2] < 0 else (.8, .8, .78))
        b = sum(map(len, V['p'])); V['p'].append(P); V['n'].append(np.tile(n, (4, 1))); V['u'].append(np.tile(S.white[G['kind'] in (PAINT, BAND)], (4, 1))); V['c'].append(np.tile([*G['rgb'], G['r']], (4, 1))); V['k'].append(np.tile([G['kind'] if G['kind'] in (1, 2, 6, 8) else 0, 0, round(G['m'] * 255), 225], (4, 1))); I.extend([b, b + 1, b + 2, b, b + 2, b + 3])
    for s in (1, -1):
        A = R * [s, 1, 1]
        for i in range(len(R) - 1):
            for j in range(5): quad([A[i, j], A[i + 1, j], A[i + 1, j + 1], A[i, j + 1]])
        for i in (0, len(R) - 1):
            for j in range(5): quad([A[i, j], A[i, j] * [0, 1, 1], A[i, j + 1] * [0, 1, 1], A[i, j + 1]])
        for x, zz, r in spec['wheels']:
            if x * s > 0:
                a = np.arange(8) / 8 * 6.2832; P = np.stack([np.full(8, s * (w0 + .075)), r + np.sin(a) * r, zz + np.cos(a) * r], 1)
                for t, k, c in ((1, .0, (.012, .012, .012)), (.62, .012, (.3, .3, .31))):
                    Q = (P - [0, r, zz]) * [1, t, t] + [s * k, r, zz]
                    for a in (0, 2, 4): quad([Q[0], Q[a + 1], Q[a + 2], Q[(a + 3) % 8]] if a else [Q[0], Q[1], Q[2], Q[3]], col=dict(kind=0, rgb=c, r=.8, m=0))
    # the two centre rows of the roof share their middle, so close the strip between left and right
    for i in range(len(R) - 1): a, b = R[i, 5], R[i + 1, 5]; quad([a, b, b * [-1, 1, 1], a * [-1, 1, 1]])
    V = {k: np.concatenate(v) for k, v in V.items()}; _, inv = np.unique(np.round(V['p'] * 500).astype(int), axis=0, return_inverse=True); inv = inv.reshape(-1); n = V['n'].copy()
    for a in range(inv.max() + 1): m = np.flatnonzero(inv == a); w = V['n'][m]; s = ((w @ w.T > .45)[..., None] * w[None]).sum(1); n[m] = s / np.linalg.norm(s, axis=1, keepdims=True)     # rounded shading: flat panels would mirror the whole sky
    return V | {'n': n, 'i': np.array(I)}

def atlas(cells):
    items = sorted(cells.items(), key=lambda c: -c[1]['size']); W = max([512] + [c['size'] for _, c in items]); x = y = row = 0; pos = {}
    for n, c in items + [(None, dict(size=16)), ('', dict(size=16))]:
        s = c['size']
        if x + s > W: x, y, row = 0, y + row, 0
        pos[n] = (x, y, s); x += s; row = max(row, s)
    H = y + row; H = 2 ** math.ceil(math.log2(H))
    if not cells: W, H = 32, 16
    A = np.full((H, W, 4), 255, 'u1')
    for n, c in cells.items():
        px, py, s = pos[n]; a = pixels(c['im'], (s, s)); m = c['mask']; 
        for x0, y0, x1, y1, col in c['wipe']: a = a.copy(); a[int(y0 * s):int(y1 * s), int(x0 * s):int(x1 * s)] = col
        A[py:py + s, px:px + s, :3] = a
        if m:   # paint in the picture becomes neutral, marked in the alpha channel, and takes the car's own colour
            q = m(a.astype(float)); l = a.max(2).astype(float); ref = np.median(l[q > .5]); t = np.clip(l / ref, 0, 1.12)[..., None] * 225; k = q[..., None]; A[py:py + s, px:px + s, :3] = np.clip(a * (1 - k) + t * k, 0, 255); A[py:py + s, px:px + s, 3] = np.round(255 - q * 155)
    x, y, s = pos[None]; A[y:y + s, x:x + s] = (255, 255, 255, 100)     # '' is plain white, None is white that takes the paint
    b = io.BytesIO(); Image.fromarray(A, 'RGBA').save(b, 'WEBP', quality=82, exact=True, alpha_quality=90, method=6)
    return b.getvalue(), {n: ((px + .5) / W, (py + .5) / H, (s - 1) / W, (s - 1) / H) for n, (px, py, s) in pos.items()}

def write(name, meshes, img, extras):
    buf, views, acc, nodes, ms = bytearray(), [], [], [], []
    def view(a, target=None, stride=None):
        while len(buf) % 4: buf.append(0)
        v = dict(buffer=0, byteOffset=len(buf), byteLength=len(a)) | ({'target': target} if target else {}) | ({'byteStride': stride} if stride else {}); buf.extend(a); views.append(v); return len(views) - 1
    def accs(a, ct, ty, norm=False, target=34962, stride=None, mm=False): acc.append(dict(bufferView=view(a.tobytes(), target, stride), componentType=ct, count=len(a), type=ty) | ({'normalized': True} if norm else {}) | (dict(min=a[:, :3].min(0).tolist(), max=a[:, :3].max(0).tolist()) if mm else {})); return len(acc) - 1
    for n, m in meshes.items():
        # order for the vertex cache and for reading
        ix = m['i'].astype('u4'); d = np.empty_like(ix); mo.optimize_vertex_cache(d, ix, len(ix), len(m['p'])); order = np.unique(d, return_index=True); rank = order[0][np.argsort(order[1])]; mp = np.empty(len(m['p']), 'i'); mp[rank] = np.arange(len(rank)); ix = mp[d]; m = {k: v[rank] for k, v in m.items() if k != 'i'}
        p = np.concatenate([np.round(m['p'] * 4000), np.zeros((len(m['p']), 1))], 1).astype('i2'); nn = np.concatenate([np.round(m['n'] * 127), np.zeros((len(p), 1))], 1).astype('i1')
        c = m['c'].copy(); c[:, :3] = np.clip(c[:, :3], 0, 1) ** (1 / 2.2)
        at = dict(POSITION=accs(p, 5122, 'VEC3', stride=8, mm=True), NORMAL=accs(nn, 5120, 'VEC3', True, stride=4), TEXCOORD_0=accs(np.round(np.clip(m['u'], 0, 1) * 65535).astype('u2'), 5123, 'VEC2', True), _C=accs(np.round(np.clip(c, 0, 1) * 255).astype('u1'), 5121, 'VEC4', True), _K=accs(np.clip(m['k'], 0, 255).astype('u1'), 5121, 'VEC4'))
        ms.append(dict(name=n, primitives=[dict(attributes=at, indices=accs(ix.astype('u2') if len(p) < 65536 else ix.astype('u4'), 5123 if len(p) < 65536 else 5125, 'SCALAR', target=34963), material=0)])); nodes.append(dict(name=n, mesh=len(ms) - 1, scale=[1 / 4000] * 3))
    iv = view(img); J = dict(asset=dict(version='2.0', generator='cars_build.py', extras=extras), extensionsUsed=['KHR_mesh_quantization', 'EXT_texture_webp'], extensionsRequired=['KHR_mesh_quantization', 'EXT_texture_webp'], scene=0, scenes=[dict(nodes=list(range(len(nodes))), extras=extras)], nodes=nodes, meshes=ms, materials=[dict(name='car', pbrMetallicRoughness=dict(baseColorTexture=dict(index=0)))], textures=[dict(extensions=dict(EXT_texture_webp=dict(source=0)))], images=[dict(bufferView=iv, mimeType='image/webp')], accessors=acc, bufferViews=views)
    while len(buf) % 4: buf.append(0)
    J['buffers'] = [dict(byteLength=len(buf))]; j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(OUT + f'car-{name}.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(buf)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(buf), 0x004E4942) + bytes(buf)); return 28 + len(j) + len(buf)

def plates(S, spec):
    """Georgian format plates, a thin dark frame behind, laid on whatever the ray finds"""
    T = tree(S.p); P, N, U, G = [S.p], [S.n], [S.u], [S.g]
    for s, y in ((1, spec['plate'][0]), (-1, spec['plate'][1])):
        px = 0; hits = [T.ray_cast(Vector((x, y + dy, s * 9)), Vector((0, 0, -s)), 12)[0] for x in (-.24, -.12, 0, .12, .24) for dy in (-.05, .05)]; zz = max([h[2] * s for h in hits if h] or [spec['L'] / 2]) + .012
        for w, h, d, cls in ((.535, .128, .0, 'trim'), (.52, .112, .006, 'plate')):
            z = s * (zz + d); a = np.array([[s * -w / 2, y - h / 2, z], [s * w / 2, y - h / 2, z], [s * w / 2, y + h / 2, z], [s * -w / 2, y + h / 2, z]]); c = dict(CLASSES[cls]); g = S.group(kind=c.get('kind', 0), rgb=tuple(c['rgb']), r=c['r'], name=f'{cls}{s}')
            S.uvkeep[g] = (a[0], a[1] - a[0], a[3] - a[0]); P.append(a[[0, 1, 2, 0, 2, 3]].reshape(2, 3, 3)); N.append(np.tile([0, 0, s], (2, 3, 1)).astype(float)); U.append(np.array([[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]], float).reshape(2, 3, 2)); G.append(np.full(2, g))
    for i, (o, dx, dy) in enumerate(spec.get('display', ()) or getattr(S, 'display', ())):
        o, dx, dy = map(np.array, (o, dx, dy)); a = np.array([o, o + dx, o + dx + dy, o + dy]); g = S.group(kind=DISPLAY, rgb=(1, 1, 1), r=.3, name=f'display{i}'); n = np.cross(dx, dy); n = n / np.linalg.norm(n)
        S.uvkeep[g] = (o, dx, dy); P.append(a[[0, 1, 2, 0, 2, 3]].reshape(2, 3, 3)); N.append(np.tile(n, (2, 3, 1))); U.append(np.array([[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]], float).reshape(2, 3, 2)); G.append(np.full(2, g))
    S.p, S.n, S.u, S.g = map(np.concatenate, (P, N, U, G)); return S

def driver(S, at):
    """Head, shoulders, arms on the wheel: a shape behind the glass; the shader hides it in parked cars"""
    import bmesh; x, y, z = at
    def part(c, r, seg=8, rgb=(.03, .03, .035), rot=None):
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=6, radius=1); bmesh.ops.triangulate(bm, faces=bm.faces); q = np.array([[v.co[:] for v in f.verts] for f in bm.faces]); bm.free(); q = q[:, :, [0, 2, 1]][:, ::-1]; n = q / np.array(r); n /= np.linalg.norm(n, axis=2, keepdims=True); q = q * r
        if rot: c1, s1 = math.cos(rot), math.sin(rot); R = np.array([[1, 0, 0], [0, c1, -s1], [0, s1, c1]]); q, n = q @ R.T, n @ R.T
        S.p = np.concatenate([S.p, q + c]); S.n = np.concatenate([S.n, n]); S.u = np.concatenate([S.u, np.zeros((len(q), 3, 2))]); S.g = np.concatenate([S.g, np.full(len(q), S.group(kind=DRIVER, rgb=rgb, r=.8, name='driver', inner=1))])
    part((x, y, z), (.075, .11, .095), 10, (.42, .24, .16)); part((x, y + .045, z - .018), (.084, .088, .1), 10, (.015, .011, .009)); part((x, y - .34, z - .03), (.21, .27, .12), 10)
    for s in (-1, 1): part((x + s * .19, y - .33, z + .13), (.05, .055, .19), 6, rot=.35); part((x + s * .15, y - .31, z + .35), (.035, .035, .12), 6, (.42, .24, .16))

def build(name, near=13800, mid=2900):
    spec = CARS[name]; print('==', name)
    if 'make' in spec: S, cells = spec['make'](Soup, spec), {}
    else: S, cells = classify(spec, badges(spec, load(spec))); S = onewheel(S, spec) if spec.get('onewheel') else S; n0 = len(S.p); S = crumbs(S, spec['crumbs']) if 'crumbs' in spec else S; S = visible(S); print('   seen', len(S.p), 'of', n0)
    if spec.get('edit'): spec['edit'](S, CLASSES)
    if 'driver' in spec: driver(S, spec['driver'])
    S = plates(S, spec); img, rect = atlas(cells); S.white = [(x + w / 2, y + h / 2) for x, y, w, h in (rect[''], rect[None])]; T = tree(S.p[~np.array([bool(g['glass']) for g in S.groups])[S.g]])
    fix = lambda G: G['name'].startswith(('plate', 'trim1', 'trim-1')) or G['kind'] == DRIVER
    if spec.get('rough'):     # a scan: first thin it out as it is, then again with fresh normals
        N = Soup(); N.groups = S.groups; [N.add(p[ix], n[ix], u[ix], g) for g, p, n, u, ix in simplify(S, 50000, lambda G: 1)]; N.uvkeep = S.uvkeep; N.white = S.white; S = N.done()
    A = simplify(S, near, lambda G: .02 if fix(G) or G['kind'] == DISPLAY else LOOSE.get(G['name'], 4 if G['inner'] else 1.2 if G['wheel'] else 1), bool(spec.get('rough')))
    glass = lambda o: bool(S.groups[o[0]]['glass'])
    N = Soup(); N.groups = S.groups     # the middle level starts from the near one
    for g, p, n, u, ix in A: N.add(p[ix], n[ix], u[ix], g)
    if spec.get('flat'): N.done(); flatten(N, cells); N.p, N.n, N.u, N.g = [N.p], [N.n], [N.u], [N.g]
    M = simplify(N.done(), mid, lambda G: 0 if G['inner'] or G['kind'] == DRIVER or .001 < G['glass'] < .3 and G['name'] == 'inner' else .02 if fix(G) or G['kind'] == DISPLAY else .8 if G['wheel'] else 6 if G['name'] in ('under', 'disc') else .7 if G['kind'] == PAINT else 1, True)
    ms = {'near': pack(S, [o for o in A if not glass(o)], rect, T), **({'glass': pack(S, [o for o in A if glass(o)], rect, T, ao=False)} if any(map(glass, A)) else {})}
    ms['mid'] = pack(S, M, rect, T, True); ms['far'] = far(S, spec); lamps = np.array([G['kind'] == LAMP or 0 < G['glass'] < .3 for G in S.groups])[S.g]; c = S.p.mean(1); ex = dict(L=spec['L'], W=round(float(np.percentile(S.p[..., 0], 99.5)) * 2, 2), H=round(float(S.p[..., 1].max()), 2), wheels=[[x, spec.get('ry', r), z] for x, z, r in spec['wheels']])
    for k, m in (('head', c[:, 2] > spec['L'] * .3), ('tail', c[:, 2] < -spec['L'] * .3)):
        q = lamps & m & (c[:, 0] > .25) & (c[:, 1] > .45) & (c[:, 1] < 1.25); a = np.linalg.norm(np.cross(S.p[q, 1] - S.p[q, 0], S.p[q, 2] - S.p[q, 0]), axis=1); ex[k] = [round(float(v), 3) for v in spec.get(k, (c[q] * a[:, None]).sum(0) / a.sum() + [0, 0, .05 if k == 'head' else -.05] if q.any() else [.6, .7, spec['L'] / 2 * (1 if k == 'head' else -1)])]
    b = write(name, ms, img, ex); print('  ', {k: len(v['i']) // 3 for k, v in ms.items()}, 'atlas', len(img) // 1024, 'KB, file', b // 1024, 'KB', ex)

if __name__ == '__main__':
    sys.modules['cars_build'] = sys.modules['__main__']
    from cars_spec import CLASSES, CARS
    for n in sys.argv[1:] or CARS: build(n)
