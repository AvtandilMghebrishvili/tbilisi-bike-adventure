# Tools for the bike models: solid shapes from distance fields, swept tubes, turned parts, soft shadows baked into the corners, and a small GLB writer.
import sys, json, struct, numpy as np
sys.path.append('/home/user/assets/bike/py')
from skimage import measure
from scipy import ndimage
import bpy
A = lambda *v: np.array(v, float)
unit = lambda v: v / np.linalg.norm(v)
# material numbers, read again by the shader in site/js/bike.js
SILVER, STEEL, PLASTIC, RUBBER, BRASS, GLASS, LAMP, TAIL, REFLEX, SADDLE, DARK, ACCENT, CORD = range(13)

class Mesh:
    def __init__(s): s.P, s.N, s.C, s.M, s.F, s.n = [], [], [], [], [], 0
    def add(s, P, N, F, col, mat):
        P, N, F = np.asarray(P, float), np.asarray(N, float), np.asarray(F, int)
        if not len(P): return s
        s.P.append(P); s.N.append(N); s.F.append(F + s.n); s.C.append(np.tile(lin(col), (len(P), 1))); s.M.append(np.full(len(P), mat)); s.n += len(P); return s
    def join(s, o, R=None, t=None, flip=False):
        P, N, C, M, F = o.get()
        if R is not None: P, N = P @ R.T, N @ R.T
        if t is not None: P = P + t
        if flip: P, N, F = P * A(-1, 1, 1), N * A(-1, 1, 1), F[:, ::-1]
        s.P.append(P); s.N.append(N); s.C.append(C); s.M.append(M); s.F.append(F + s.n); s.n += len(P); return s
    def get(s): return np.concatenate(s.P), np.concatenate(s.N), np.concatenate(s.C), np.concatenate(s.M), np.concatenate(s.F)
    def tris(s): return sum(len(f) for f in s.F)

def lin(h):
    c = np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255; return np.where(c < .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

# ---- distance fields: functions of an (n,3) array
def cap(a, b, r, r2=None):
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = d @ d; r2 = r if r2 is None else r2
    def f(p): q = p - a; t = np.clip(q @ d / L, 0, 1); return np.linalg.norm(q - t[:, None] * d, axis=1) - (r + (r2 - r) * t)
    return f
def cyl(a, b, r, e=.002):  # flat ends, edge radius e
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); d = (b - a) / L
    def f(p): q = p - a; t = q @ d; w = np.linalg.norm(q - t[:, None] * d, axis=1) - r + e; h = np.abs(t - L / 2) - L / 2 + e; return np.minimum(np.maximum(w, h), 0) + np.hypot(np.maximum(w, 0), np.maximum(h, 0)) - e
    return f
def path(pts, rs, sq=(1, 1, 1), n=40):  # a smooth curve with a radius along it; sq stretches the space (flat or tall sections)
    Q, _ = curve(pts, n); R = np.interp(np.linspace(0, 1, n + 1), np.linspace(0, 1, len(rs)), rs); S = np.array(sq, float); fs = [cap(Q[i] * S, Q[i + 1] * S, R[i], R[i + 1]) for i in range(n)]
    return lambda p: np.min([f(p * S) for f in fs], axis=0) / S.max()
def box(c, h, e=.004, R=None):
    c, h = np.array(c, float), np.array(h, float) - e
    def f(p): q = p - c; q = q @ R if R is not None else q; d = np.abs(q) - h; return np.linalg.norm(np.maximum(d, 0), axis=1) + np.minimum(d.max(1), 0) - e
    return f
def ell(c, r):
    c, r = np.array(c, float), np.array(r, float)
    def f(p): q = p - c; k = np.linalg.norm(q / r, axis=1); return k * (k - 1) / np.maximum(np.linalg.norm(q / r ** 2, axis=1), 1e-6)
    return f
def su(k, *fs):  # smooth union
    def f(p):
        d = fs[0](p)
        for g in fs[1:]: e = g(p); h = np.clip(.5 + .5 * (e - d) / k, 0, 1); d = e + (d - e) * h - k * h * (1 - h)
        return d
    return f
uni = lambda *fs: lambda p: np.min([f(p) for f in fs], axis=0)
def sub(f, *gs, k=.0015): return lambda p: smax(f(p), -uni(*gs)(p), k)
def smax(a, b, k): h = np.clip(.5 - .5 * (b - a) / k, 0, 1); return b + (a - b) * h + k * h * (1 - h)
def solid(f, lo, hi, step, tris):  # surface of a field, thinned to about `tris`, normals from the field itself
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / step).astype(int) + 1; g = np.stack(np.meshgrid(*[lo[i] + np.arange(n[i]) * step for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
    V = np.concatenate([f(g[i:i + 400000]) for i in range(0, len(g), 400000)]).reshape(n); P, F, _, _ = measure.marching_cubes(V, 0); P = P * step + lo; F = F[:, ::-1]
    # projected onto the true surface, thinned, projected again
    def grad(P, h=step * .5): return np.stack([f(P + h * e) - f(P - h * e) for e in np.eye(3)], 1) / (2 * h)
    def proj(P):
        for _ in range(2): G = grad(P); P = P - f(P)[:, None] * G / np.maximum((G * G).sum(1), .2)[:, None]
        return P
    P = proj(P)
    if len(F) > tris: P, F = thin(P, F, tris); P = proj(P)
    N = grad(P); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-9)[:, None]; a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]
    if (np.cross(b - a, c - a) * N[F[:, 0]]).sum() < 0: F = F[:, ::-1]
    return P, N, F
def obj(P, F, name='m'):
    me = bpy.data.meshes.new(name); me.from_pydata(P.tolist(), [], F.tolist()); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def rd(me):
    P = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', P); me.calc_loop_triangles(); F = np.zeros(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', F); return P.reshape(-1, 3), F.reshape(-1, 3)
def thin(P, F, tris):
    o = obj(P, F); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(F); r = rd(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()); bpy.data.objects.remove(o); return r

# ---- swept and turned parts
def curve(pts, n):
    p = np.array(pts, float)
    if len(p) == 2: q = p[0] + (p[1] - p[0]) * np.linspace(0, 1, n + 1)[:, None]
    else:
        e = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); d = []
        for i in range(1, len(p)):
            a, b, c, f = e[i - 1:i + 3]; t = np.linspace(0, 1, 24, endpoint=False)[:, None]; d.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - f) * t ** 2 + (3 * b - a - 3 * c + f) * t ** 3))
        d = np.vstack(d + [p[-1:]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(d, axis=0), axis=1))]; q = np.stack([np.interp(np.linspace(0, s[-1], n + 1), s, d[:, k]) for k in range(3)], 1)
    T = np.gradient(q, axis=0); return q, T / np.linalg.norm(T, axis=1)[:, None]
def tube(pts, r, s=10, n=20, sq=(1, 1), ref=(0, 1, 0), caps=True):  # r: number or list; sq: width and height of the section
    q, T = curve(pts, n); R = np.full(n + 1, r, float) if np.isscalar(r) else np.interp(np.linspace(0, 1, n + 1), np.linspace(0, 1, len(r)), r); u = np.array(ref, float); P, N, F = [], [], []; th = np.arange(s) / s * 2 * np.pi
    for i in range(n + 1):
        u = unit(u - T[i] * (u @ T[i])); v = np.cross(T[i], u); c, w = np.cos(th)[:, None], np.sin(th)[:, None]; P.append(q[i] + R[i] * (v * c * sq[0] + u * w * sq[1])); m = v * c / sq[0] + u * w / sq[1]; N.append(m / np.linalg.norm(m, axis=1)[:, None])
        if i < n:
            for j in range(s): a, b = i * s + j, i * s + (j + 1) % s; F += [[a, b, a + s], [b, b + s, a + s]]
    P, N = np.vstack(P), np.vstack(N)
    if caps:
        for i, sg in ((0, -1), (n, 1)): k = len(P); P = np.vstack([P, P[i * s:i * s + s], q[i:i + 1]]); N = np.vstack([N, np.tile(T[i] * sg, (s + 1, 1))]); F += [[k + s, k + j, k + (j + 1) % s][::sg] for j in range(s)]
    return P, N, np.array(F)[:, ::-1]
def frame(d, ref=(0, 1, 0)):  # rotation whose z column is d
    d = unit(np.array(d, float)); x = np.cross(ref, d); x = unit(x if np.linalg.norm(x) > 1e-3 else np.cross((1, 0, 0), d)); return np.stack([x, np.cross(d, x), d], 1)
def turn(prof, c, d, s=16, sharp=.5, a0=0, a1=2 * np.pi):  # profile of (radius, height) turned around axis d through c; corners sharper than `sharp` get a hard edge
    pr = np.array(prof, float); R = frame(d); full = abs(a1 - a0 - 2 * np.pi) < 1e-6; th = a0 + (a1 - a0) * np.arange(s + 1) / s; P, N, F, k = [], [], [], 0; t = np.diff(pr, axis=0); nn = np.stack([t[:, 1], -t[:, 0]], 1); nn /= np.maximum(np.linalg.norm(nn, axis=1), 1e-12)[:, None]
    for i in range(len(t)):
        a = nn[i - 1] if i and nn[i - 1] @ nn[i] > sharp else nn[i]; b = nn[i + 1] if i + 1 < len(t) and nn[i + 1] @ nn[i] > sharp else nn[i]
        for (rr, z), m in ((pr[i], unit(a + nn[i])), (pr[i + 1], unit(b + nn[i]))):
            P.append(np.stack([np.cos(th) * rr, np.sin(th) * rr, np.full(s + 1, z)], 1)); N.append(np.stack([np.cos(th) * m[0], np.sin(th) * m[0], np.full(s + 1, m[1])], 1))
        for j in range(s):
            q = k + j; w = q + s + 1
            if pr[i][0] > 1e-7: F.append([q, q + 1, w])
            if pr[i + 1][0] > 1e-7: F.append([q + 1, w + 1, w])
        k += 2 * (s + 1)
    P, N = np.vstack(P) @ R.T + np.array(c, float), np.vstack(N) @ R.T; return P, N, np.array(F)
def rbox(c, h, e=.002, R=None):  # a box with one chamfer, 44 triangles
    c, h = np.array(c, float), np.array(h, float); P, N, F = [], [], []; e = min(e, h.min() * .9)
    def quad(p, n):
        k = len(P); P.extend(p); N.extend([n] * len(p)); f = [[k, k + 1, k + 2], [k, k + 2, k + 3]][:len(p) - 2]
        if np.cross(p[1] - p[0], p[2] - p[0]) @ n < 0: f = [q[::-1] for q in f]
        F.extend(f)
    I = np.eye(3)
    for a in range(3):
        b, d = (a + 1) % 3, (a + 2) % 3
        for s in (-1, 1):
            quad([I[a] * s * h[a] + I[b] * x * (h[b] - e) + I[d] * y * (h[d] - e) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], I[a] * s)
            for t in (-1, 1): n = unit(I[a] * s + I[b] * t); quad([I[a] * s * h[a] + I[b] * t * (h[b] - e) + I[d] * (h[d] - e), I[a] * s * (h[a] - e) + I[b] * t * h[b] + I[d] * (h[d] - e), I[a] * s * (h[a] - e) + I[b] * t * h[b] - I[d] * (h[d] - e), I[a] * s * h[a] + I[b] * t * (h[b] - e) - I[d] * (h[d] - e)], n)
    for x in (-1, 1):
        for y in (-1, 1):
            for z in (-1, 1): s = A(x, y, z); quad([s * (h - e) + s * I[a] * e for a in range(3)], unit(s))
    P, N = np.array(P), np.array(N)
    if R is not None: P, N = P @ R.T, N @ R.T
    return P + c, N, np.array(F)

# ---- soft shadow in the corners, by Cycles, kept as a number per vertex
def occlusion(meshes, dist=.12, samples=48, blockers=()):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2
    if not sc.world: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = dist; os = []
    for P, N, F in meshes:
        o = obj(P, F); me = o.data; me.shade_smooth(); me.normals_split_custom_set_from_vertices(N.tolist()); at = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = at; m = bpy.data.materials.new('m'); me.materials.append(m); os.append(o)
    ex = [obj(P, F, 'b') for P, F in blockers]; out = []
    for o in os:
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); c = np.zeros(len(o.data.vertices) * 4, np.float32); o.data.color_attributes['ao'].data.foreach_get('color', c); out.append(c.reshape(-1, 4)[:, 0])
    for o in os + ex: bpy.data.objects.remove(o)
    return out

# ---- GLB with small numbers: positions 16 bit in the node's box, normals 8 bit, colours 8 bit (alpha = material number / 15)
class Glb:
    def __init__(s): s.b, s.j = b'', dict(asset=dict(version='2.0', generator='bike_lib'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], images=[], textures=[], samplers=[dict()])
    def view(s, raw, stride=None, target=None):
        s.b += b'\0' * (-len(s.b) % 4); v = dict(buffer=0, byteOffset=len(s.b), byteLength=len(raw)); s.b += raw
        if stride: v['byteStride'] = stride
        if target: v['target'] = target
        s.j['bufferViews'].append(v); return len(s.j['bufferViews']) - 1
    def acc(s, a, ct, ty, norm=False, stride=None, mm=False, target=34962):
        d = dict(bufferView=s.view(a.tobytes(), stride, target), componentType=ct, count=len(a), type=ty)
        if norm: d['normalized'] = True
        if mm: d['min'], d['max'] = a[:, :3].min(0).tolist(), a[:, :3].max(0).tolist()
        s.j['accessors'].append(d); return len(s.j['accessors']) - 1
    def image(s, raw, mime='image/webp'):
        s.j['images'].append(dict(bufferView=s.view(raw), mimeType=mime)); i = len(s.j['images']) - 1; s.j['textures'].append(dict(sampler=0, extensions=dict(EXT_texture_webp=dict(source=i))) if 'webp' in mime else dict(sampler=0, source=i))
        if 'webp' in mime and 'EXT_texture_webp' not in s.j['extensionsUsed']: s.j['extensionsUsed'].append('EXT_texture_webp'); s.j['extensionsRequired'].append('EXT_texture_webp')
        return i
    def mat(s, **k): s.j['materials'].append(k); return len(s.j['materials']) - 1
    def mesh(s, name, P, N, F, col=None, uv=None, mat=0, at=(0, 0, 0)):
        lo, hi = P.min(0), P.max(0); c, k = (lo + hi) / 2, max((hi - lo).max() / 2, 1e-6); q = np.zeros((len(P), 4), np.int16); q[:, :3] = np.round((P - c) / k * 32767); n = np.zeros((len(P), 4), np.int8); n[:, :3] = np.round(np.clip(N, -1, 1) * 127)
        at_ = dict(POSITION=s.acc(q, 5122, 'VEC3', True, 8, True), NORMAL=s.acc(n, 5120, 'VEC3', True, 4))
        if col is not None: at_['COLOR_0'] = s.acc(np.round(np.clip(col, 0, 1) * 255).astype(np.uint8), 5121, 'VEC4', True, 4)
        if uv is not None: at_['TEXCOORD_0'] = s.acc(np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16), 5123, 'VEC2', True, 4)
        ix = F.ravel().astype(np.uint16 if len(P) < 65536 else np.uint32); s.j['meshes'].append(dict(name=name, primitives=[dict(attributes=at_, indices=s.acc(ix, 5123 if len(P) < 65536 else 5125, 'SCALAR', target=34963), material=mat)]))
        s.j['nodes'].append(dict(name=name, mesh=len(s.j['meshes']) - 1, translation=(c + np.array(at)).tolist(), scale=[float(k)] * 3)); s.j['scenes'][0]['nodes'].append(len(s.j['nodes']) - 1)
    def save(s, f):
        j = {k: v for k, v in s.j.items() if v != []}; s.b += b'\0' * (-len(s.b) % 4); j['buffers'] = [dict(byteLength=len(s.b))]; t = json.dumps(j, separators=(',', ':'), default=float).encode(); t += b' ' * (-len(t) % 4); open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(s.b)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(s.b), b'BIN\0') + s.b); print(f, 28 + len(t) + len(s.b), 'bytes')
def pack(m, ao, floor=.25):  # colour × shadow, alpha = material number
    P, N, C, M, F = m.get(); a = floor + (1 - floor) * np.clip(ao, 0, 1) ** 1.1; return P, N, F, np.concatenate([np.sqrt(np.clip(C * a[:, None], 0, 1)), (M / 15)[:, None]], 1)
