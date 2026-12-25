"""Things made here: quilting and folds pressed into a garment, patterns, scarf, rucksack straps, phone, broom"""
import numpy as np, json
import people_mh as M
from people_build import *
def noise3(P, f, seed=0):
    p = P * f + 57.3 + seed * 11.7; i = np.floor(p).astype(np.int64); u = p - i; u = u * u * (3 - 2 * u); r = 0
    for c in range(8):
        o = np.array([c & 1, c >> 1 & 1, c >> 2]); q = i + o; h = (q[..., 0] * 374761393 + q[..., 1] * 668265263 + q[..., 2] * 2147483647 + seed * 974711) & 0xffffffff; h = ((h ^ h >> 13) * 1274126177) & 0xffffffff; r = r + (h ^ h >> 16) / 4294967295 * np.prod(np.where(o, u, 1 - u), -1)
    return r * 2 - 1
def fbm(P, f, n=3, seed=0): return sum(noise3(P, f * 2 ** k, seed + k) * .5 ** k for k in range(n))
def texel(c, S, extra=None):
    """garment texture space -> rest position (dm) of every texel, coverage, and any extra per-vertex numbers"""
    A = np.concatenate([c['P']] + ([extra] if extra is not None else []), 1); T = np.zeros((S, S, A.shape[1])); m = np.zeros((S, S), bool); u = np.stack([c['U'][:, 0] * S - .5, (1 - c['U'][:, 1]) * S - .5], 1)
    for f in c['F']:
        a, b, d = u[f]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), d)).astype(int) - 1; x1, y1 = np.ceil(np.maximum(np.maximum(a, b), d)).astype(int) + 2; x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, S), min(y1, S); D = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])
        if x1 <= x0 or y1 <= y0 or abs(D) < 1e-9: continue
        X, Y = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1)); w1 = ((X - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (Y - a[1])) / D; w2 = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / D; w0 = 1 - w1 - w2; k = (w0 > -.06) & (w1 > -.06) & (w2 > -.06)
        T[Y[k], X[k]] = w0[k][:, None] * A[f[0]] + w1[k][:, None] * A[f[1]] + w2[k][:, None] * A[f[2]]; m[Y[k], X[k]] = True
    return T[..., :3], m, T[..., 3:]
def press(c, S, fn, amount=1., color=None, keep=1.):
    """fn(pos, extra) -> height in dm: goes into the normal picture and a little into the colour"""
    x = arm_len(c, *c['VJ']); P, m, E = texel(c, S, x); h = fn(P, E) * m; g = lambda a, ax: (np.roll(a, -1, ax) - np.roll(a, 1, ax)) / 2; mm = m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)
    sx = np.maximum(np.linalg.norm(g(P, 1), axis=-1), 1e-4); sy = np.maximum(np.linalg.norm(g(P, 0), axis=-1), 1e-4); nx = -g(h, 1) / sx * mm * amount; ny = g(h, 0) / sy * mm * amount
    if c['nrm'] is not None: a = np.asarray(c['nrm'].resize((S, S), Image.LANCZOS)).astype(float) / 127.5 - 1; z = np.maximum(a[..., 2], .2); nx = nx + a[..., 0] / z * keep; ny = ny + a[..., 1] / z * keep
    l = np.sqrt(nx ** 2 + ny ** 2 + 1); c['nrm'] = Image.fromarray(np.uint8(np.clip(np.stack([nx / l, ny / l, 1 / l], -1) * 127.5 + 127.5, 0, 255)))
    if color: t = np.asarray(c['tex'].resize((S, S), Image.LANCZOS)).astype(float) / 255; k = color(P, E, h); t[..., :3] = srgb(np.clip(lin(t[..., :3]) * k if k.ndim == 3 and k.shape[-1] == 1 else k, 0, 1)); c['tex'] = Image.fromarray(np.uint8(t * 255))
def arm_len(c, V, J):
    """per vertex: how much of an arm it is, and how far down the arm"""
    W = c['W']; o = np.zeros((len(W), 2))
    for s, a in (('l', 7), ('r', 11)):
        p, e, h = J[f'joint-{s}-shoulder'], J[f'joint-{s}-elbow'], J[f'joint-{s}-hand']; w = W[:, a:a + 3].sum(1); d1 = (e - p) / np.linalg.norm(e - p); d2 = (h - e) / np.linalg.norm(h - e); t1 = (c['P'] - p) @ d1; t2 = (c['P'] - e) @ d2; L = np.linalg.norm(e - p); lo = W[:, a + 1:a + 3].sum(1) / np.maximum(w, 1e-6); t = np.minimum(t1, L) * (1 - lo) + (L + np.maximum(t2, 0)) * lo; o[:, 0] += w; o[:, 1] += t * w
    o[:, 1] /= np.maximum(o[:, 0], 1e-6); return o
def tidynormal(c): return normals(c['P'], c['F'], c['src'])
def puffer(gap=.35, pitch=.95, S=1024, zip=True):
    """turns a plain pullover into a quilted down jacket"""
    def fn(c, V, J, cs):
        c['VJ'] = (V, J); x = arm_len(c, V, J); N = tidynormal(c); arm = x[:, 0] > .5
        q = lambda y, a, t: np.abs(np.sin(np.pi * np.where(a > .5, t * 1.12, y) / pitch)) ** .55
        yy = c['P'][:, 1]; lo, hi = yy.min(), yy.max(); k = np.clip((hi - .25 - yy) / .6, .12, 1) * np.where(arm, np.clip((5.6 - x[:, 1]) / .5, .25, 1), 1); hem = np.where(arm, 1, np.clip((yy - lo) / .5, .15, 1)); sc = min(1, (V[:13380, 1].max() - V[:13380, 1].min()) / 16.5) ** 1.3; c['P'] = c['P'] + N * sc * ((gap * (.45 + .75 * q(yy, x[:, 0], x[:, 1]))) * k * hem + .06)[:, None]
        def h(P, E):
            s = q(P[..., 1], E[..., 0], E[..., 1]); al = np.where(E[..., 0] > .5, E[..., 1], P[..., 1]); w = np.concatenate([P[..., :1] * 1., al[..., None] * .35, P[..., 2:]], -1); z = s * .2 + fbm(w, 2.6, 3, 5) * .1 * (1.25 - s) + fbm(P, 1.1, 2, 9) * .05
            if zip: d = np.abs(P[..., 0]); f = (P[..., 2] > .2) & (E[..., 0] < .4); z = np.where(f & (d < .16), .1 - .08 * (d < .05), z)
            return z
        def col(P, E, hh):
            s = q(P[..., 1], E[..., 0], E[..., 1]); b = .4 * (1 - .42 * (1 - s) ** 3) * (1 + .1 * fbm(P, 3, 2, 3)); 
            if zip: d = np.abs(P[..., 0]); f = (P[..., 2] > .2) & (E[..., 0] < .4); b = np.where(f & (d < .05), .1 + .25 * (np.sin(P[..., 1] * 120) > .2), np.where(f & (d < .16) & (d > .13), .2, b))
            return b[..., None].repeat(3, -1)
        c['nrm'] = None; press(c, S, h, 1.15, col); c['rough'] = .5; c['name'] = 'puffer'; c['gray'] = None
    return fn
def folds(amp=.12, f=.8, S=1024):
    """soft folds of worn cloth, denser at elbows and waist"""
    def fn(c, V, J, cs):
        c['VJ'] = (V, J)
        def h(P, E): t = E[..., 1]; el = np.exp(-((t - 2.6) / .7) ** 2) * (E[..., 0] > .5); q = np.stack([P[..., 0] * .8, P[..., 1] * 1.6 + P[..., 0] * .7, P[..., 2] * .8], -1); r = 1 - np.abs(noise3(q, f * 1.5, 4)); return amp * (r ** 3 * (.6 + 1.5 * el) + .3 * fbm(P, f * 2.4, 2, 8))
        press(c, S, h, 1.)
    return fn
def weave(S=1024):
    """brushed cotton: fine knit, pilling, worn paler where it rubs"""
    def fn(c, V, J, cs):
        c['VJ'] = (V, J)
        def col(P, E, h): return (1 + .16 * noise3(P, 34, 6) + .12 * fbm(P, 2.2, 3, 2) + .10 * noise3(P * [1, .4, 1], 60, 1))[..., None]
        press(c, S, lambda P, E: .0035 * np.sin((P[..., 0] * 1.0 + P[..., 2] * .8) * 95) + .006 * noise3(P, 30, 7), 1., col)
    return fn
def leather(S=1024):
    def fn(c, V, J, cs):
        c['VJ'] = (V, J); press(c, S, lambda P, E: .05 * (1 - np.abs(noise3(P * [1, 1.8, 1], 1.7, 2))) ** 3 + .006 * noise3(P, 22, 6), 1.)
    return fn
def plaid(A, B, C, step=1.15, S=1024):
    """tartan woven from three colours (linear rgb), square to the cloth"""
    A, B, C = map(np.array, (A, B, C))
    def fn(c, V, J, cs):
        c['VJ'] = (V, J)
        def col(P, E, h):
            arm = E[..., 0] > .5; y = np.where(arm, E[..., 1], P[..., 1]); ang = np.where(P[..., 2] > 0, P[..., 0], -P[..., 0] + 3 * step); x = np.where(arm, P[..., 2] * 1.4 + P[..., 1] * .5, ang); band = lambda t: np.stack([((t / step) % 1 < .5) * 1., np.abs((t / step) % 1 - .25) < .035, np.abs((t / step) % 1 - .75) < .02], -1).astype(float); a, b = band(x), band(y); mix = lambda q: (q[..., :1] * A + (1 - q[..., :1]) * B) * (1 - q[..., 1:2]) * (1 - q[..., 2:3]) + (q[..., 1:2] + q[..., 2:3]) * C; return (mix(a) + mix(b)) / 2 * (1 + .12 * noise3(P, 30, 1))[..., None]
        press(c, S, lambda P, E: .05 * fbm(P, 1.1, 2, 3), 1., col); c['gray'] = None
    return fn
def paint(fnc, S=1024):
    def fn(c, V, J, cs): c['VJ'] = (V, J); press(c, S, lambda P, E: P[..., 0] * 0, 1., fnc); c['gray'] = None
    return fn
def flat(v=.4):
    """drops prints and labels: plain cloth, only the light and dark of its folds kept"""
    def fn(c, V, J, cs): a = np.asarray(c['tex']).astype(float) / 255; l = lin(a[..., :3]).mean(-1); q = used(c); mu = np.median(l[q]); a[..., :3] = srgb(np.clip(v * np.clip(l / max(mu, .01), .55, 1.35), 0, 1))[..., None]; c['tex'] = Image.fromarray(np.uint8(a * 255)); c['gray'] = None
    return fn
def inflate(d, ylo=None):
    def fn(c, V, J, cs): c['P'] = c['P'] + tidynormal(c) * d
    return fn
def chain(*f):
    def fn(*a): [g(*a) for g in f]
    return fn

def sheet(name, G, W, region, tex, nrm=None, rough=.9, closed=False, gray=None, uvs=(1, 1)):
    """grid of points (n,m,3) -> part"""
    n, m = G.shape[:2]; F = []; idx = lambda i, j: i * m + j; U = np.stack(np.meshgrid(np.linspace(0, 1, m) * uvs[0], np.linspace(0, 1, n) * uvs[1]), -1).reshape(-1, 2)
    for i in range(n - 1):
        for j in range(m - 1): F += [[idx(i, j), idx(i, j + 1), idx(i + 1, j + 1)], [idx(i, j), idx(i + 1, j + 1), idx(i + 1, j)]]
    src = np.arange(n * m)
    if closed: src = (np.arange(n)[:, None] * m + np.arange(m) % (m - 1)).ravel()
    P = G.reshape(-1, 3); P = P[src]; return dict(name=name, P=P, src=src, U=U, W=W[src] if W.ndim == 2 else np.tile(W, (n * m, 1)), F=np.array(F), tex=tex, nrm=nrm, region=region, rough=rough, scale=1., alpha=False, gray=gray, two=False)
def near_weights(P, V, k=12):
    from scipy.spatial import cKDTree
    d, i = cKDTree(V[:13380]).query(P, k); w = 1 / (d + .3) ** 2; w /= w.sum(1, keepdims=True); return np.einsum('ij,ijk->ik', w, weights()[0][:13380][i])
def knit(S=256, warp=.5):
    y, x = np.mgrid[0:S, 0:S] / S; r = np.abs(np.sin(x * np.pi * 14)); q = np.abs(np.sin((y * 40 + r * .7) * np.pi)); h = r ** .5 * (.6 + .4 * q); c = srgb(.4 * (.55 + .6 * h)); gx = np.gradient(h, axis=1) * 9; gy = np.gradient(h, axis=0) * 5; l = np.sqrt(gx ** 2 + gy ** 2 + 1); return Image.fromarray(np.uint8(np.clip(np.stack([c] * 3 + [np.ones_like(c)], -1), 0, 1) * 255)), Image.fromarray(np.uint8(np.stack([-gx / l, gy / l, 1 / l], -1) * 127.5 + 127.5))
def scarf(cs, V, J, region=ACC, r=.42, drop=0., tail=True):
    """wool scarf wound round the neck, one end hanging in front"""
    nk = J['joint-neck']; hd = J['joint-head']; c0 = nk * .62 + hd * .38 + [0, -.1 + drop, .06]; tex, nm = knit(); out = []
    for k, (rad, h, th) in enumerate([(.86, -.16, r), (.8, .3, r * .85)]):
        n, m = 41, 11; G = np.zeros((n, m, 3))
        for i in range(n):
            a = i / (n - 1) * TAU + k * 1.3; ce = c0 + np.array([math.sin(a) * rad, h + .2 * math.cos(a + math.pi) - .05 * math.sin(3 * a + k), math.cos(a) * rad * 1.02 + .05]); o = np.array([math.sin(a), 0, math.cos(a)])
            for j in range(m): b = j / (m - 1) * TAU; w = 1 + .13 * math.sin(a * 5 + b * 2 + k) + .07 * math.sin(a * 9 - b * 3); G[i, j] = ce + (o * math.cos(b) * .62 + np.array([0, 1, 0]) * math.sin(b) * 1.0) * th * w
        W = np.zeros(22); W[JOINTS.index('neck_01')] = .5; W[JOINTS.index('spine_03')] = .5; out.append(sheet(f'scarf{k}', G, W, region, tex, nm, .95, True, uvs=(1, 4)))
    if tail:
        from people_build import bvh; T, _ = bvh([q for q in cs if q['region'] in (TOP, SKIN, BOT) and not q['alpha']]); n, m = 13, 7; G = np.zeros((n, m, 3))
        for i in range(n):
            y = c0[1] - .2 - i / (n - 1) * 3.3
            for j in range(m): x = -.42 + (j / (m - 1) - .5) * .95; p = T.ray_cast(Vector((x, y, 6)), Vector((0, 0, -1)))[0]; G[i, j] = [x, y, max(p[2] if p else 0, c0[2] + .62 - i * .03) + .16 + .07 * math.sin(j * 1.9 + i * .3)]
        for _ in range(2): G[1:-1, :, 2] = (G[:-2, :, 2] + G[1:-1, :, 2] * 2 + G[2:, :, 2]) / 4
        q = sheet('scarft', G, np.zeros(22), region, tex, nm, .95, uvs=(1, 2)); q['W'] = near_weights(q['P'], V); q['W'][:, 7:14] = 0; q['W'] /= q['W'].sum(1, keepdims=True); q['F'] = np.concatenate([q['F'][:, ::-1]]); out.append(q)
    for q in out: s = np.einsum('ij,ij->i', normals(q['P'], q['F'], q['src']), q['P'] - (c0 if q['name'] != 'scarft' else [0, 0, -50])).mean(); q['F'] = q['F'] if s > 0 else q['F'][:, ::-1]
    cs += out
TAU = math.tau
def rucksack(cs, V, J, size=.62, tint=ACC):
    f = A + '/obj/rucksack.npz'
    if not os.path.exists(f):
        import bpy, bmesh; z = np.load(A + '/obj/backpack.npz'); me = bpy.data.meshes.new('r'); P = np.concatenate([z[f'P{i}'] for i in range(3)]); o = np.cumsum([0] + [len(z[f'P{i}']) for i in range(3)]); F = np.concatenate([z[f'F{i}'] + o[i] for i in range(3)]); lo = np.concatenate([z[f'U{i}'][z[f'L{i}']] for i in range(3)]).reshape(-1, 2)
        me.from_pydata(P.tolist(), [], F.tolist()); u = me.uv_layers.new(); u.data.foreach_set('uv', lo.ravel()); ob = bpy.data.objects.new('r', me); bpy.context.collection.objects.link(ob); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co[1] < 1.105], context='VERTS'); bm.to_mesh(me); md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = 2600 / len(me.polygons); e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles()
        np.savez(f, P=np.array([v.co for v in e.vertices]), F=np.array([t.vertices for t in e.loop_triangles]), L=np.array([[e.uv_layers[0].data[l].uv for l in t.loops] for t in e.loop_triangles]))
    z = np.load(f); P, F, L = z['P'], z['F'], z['L']; c = (P.max(0) + P.min(0)) / 2; P = P - c; a = math.radians(-90 + 17); P = P @ np.array([[math.cos(a), 0, -math.sin(a)], [0, 1, 0], [math.sin(a), 0, math.cos(a)]]).T; P = P * 10 * size; body = [q for q in cs if q['region'] in (TOP, SKIN) and not q['alpha']]; T, _ = bvh(body); sh = J['joint-l-shoulder'][1]; cy = sh - P[:, 1].max() + .15
    back = min((T.ray_cast(Vector((x, y, -8)), Vector((0, 0, 1)))[0] or Vector((0, 0, 0)))[2] for x in (-.5, 0, .5) for y in (sh - .6, sh - 1.5, sh - 2.5)); P = P + [0, cy, back - np.percentile(P[:, 2], 93) + .1]
    U = L.reshape(-1, 2); W = np.zeros(22); W[2] = .35; W[3] = .65; key = {}; vi = []; ui = []; nf = []
    for v, u in zip(F.ravel(), U):
        k = (v, round(u[0], 4), round(u[1], 4))
        if k not in key: key[k] = len(vi); vi.append(v); ui.append(u)
        nf.append(key[k])
    vi = np.array(vi); cs.append(dict(name='rucksack', P=P[vi], src=vi, U=np.array(ui), W=np.tile(W, (len(vi), 1)), F=np.array(nf).reshape(-1, 3), tex=img(A + '/obj/backpack/Image_0.png'), nrm=img(A + '/obj/backpack/Image_2.png', 'RGB'), region=tint, rough=.85, scale=.8, alpha=False, gray=.7, two=False))
    y, x = np.mgrid[0:64, 0:64] / 64; web = Image.fromarray(np.uint8(np.stack([srgb(.4 * (.8 + .25 * np.sin(x * 60) * np.sin(y * 60)) * np.where(np.abs(x - .5) > .4, .7, 1))] * 3 + [np.ones_like(x)], -1) * 255))
    B = []; o = 0   # shoulder straps laid on the coat: up from the pack, over the shoulder, down the chest, back under the arm to its foot
    cloth = [q for q in body if q['region'] == TOP] or body; P0 = np.concatenate([q['P'] for q in cloth]); F0 = []
    for q in cloth: f = q['F']; F0.append(f[q['W'][f][:, :, [7, 8, 9, 11, 12, 13]].sum(2).min(1) < .6] + o); o += len(q['P'])
    trunk = BVHTree.FromPolygons([tuple(p) for p in P0], [tuple(int(v) for v in f) for f in np.concatenate(F0)]); bz = back - .1
    for g in (1, -1):
        key = np.array([[.62, sh - .55, bz - .1], [.78, sh + .15, bz + .45], [.92, sh + .55, .0], [1.0, sh - .1, 1.1], [1.02, sh - 1.1, 1.6], [1.3, sh - 1.9, 1.7], [2.0, sh - 2.7, 1.1], [2.2, sh - 3.2, 0], [1.6, sh - 3.5, bz + .1], [.8, sh - 3.7, bz - .1]]) * [g, 1, 1]
        t = np.linspace(0, len(key) - 1, 34); from scipy.interpolate import CubicSpline; C = CubicSpline(np.arange(len(key)), key)(t); N = np.zeros_like(C)
        for it in range(3):
            for i, p in enumerate(C):
                co, nn, _, _ = trunk.find_nearest(Vector(p)); co, nn = np.array(co), np.array(nn); v = p - co; nn = -nn if nn @ (co - [0, co[1], .1]) < 0 else nn; N[i] = nn; C[i] = co + nn * .13
            C[1:-1] = (C[:-2] + C[1:-1] * 2 + C[2:]) / 4
        for _ in range(2): N[1:-1] = (N[:-2] + N[1:-1] * 2 + N[2:]) / 4
        T_ = np.gradient(C, axis=0); T_ /= np.linalg.norm(T_, axis=1)[:, None]; N -= T_ * (N * T_).sum(1)[:, None]; N /= np.linalg.norm(N, axis=1)[:, None]; S_ = np.cross(T_, N); wd = np.where(t < 4.9, .22, .11)[:, None]; G = np.stack([C - S_ * wd - N * .10, C - S_ * wd + N * .02, C + N * .05, C + S_ * wd + N * .02, C + S_ * wd - N * .10], 1)
        q = sheet('strap', G, np.zeros(22), tint, web, None, .8, uvs=(1, 7)); w = near_weights(q['P'], V); w[:, [6, 10]] += w[:, [7, 11]] + w[:, [8, 12]] + w[:, [9, 13]]; w[:, [7, 8, 9, 11, 12, 13]] = 0; w[:, [2, 3]] += .25; q['W'] = w / w.sum(1, keepdims=True); s = (normals(q['P'], q['F'], q['src']) * np.repeat(N, 5, 0)).sum(1).mean(); q['F'] = q['F'] if s > 0 else q['F'][:, ::-1]; cs.append(q)
def solid(name, boxes, W, region, rough, color):
    """little rigid things from boxes (centre, half sizes, axes)"""
    P, F, U = [], [], []; cor = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]); fc = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]; cols = []
    for (c, h, X, col) in boxes:
        q = np.array(c) + (cor * np.array(h)) @ np.array(X)
        for f in fc: o = len(P); P += [q[k] for k in f]; F += [[o, o + 1, o + 2], [o, o + 2, o + 3]]; U += [[(len(cols) + .5) / len(boxes), .5]] * 4
        cols.append(col)
    P = np.array(P); t = Image.new('RGBA', (len(cols) * 8, 8)); [t.paste(tuple(int(v) for v in k) + (255,), (i * 8, 0, i * 8 + 8, 8)) for i, k in enumerate(cols)]
    U = np.array(U) + np.tile([[-.2 / len(cols), -.2], [.2 / len(cols), -.2], [.2 / len(cols), .2], [-.2 / len(cols), .2]], (len(U) // 4, 1)); return dict(name=name, P=P, src=np.arange(len(P)), U=U, W=np.tile(W, (len(P), 1)), F=np.array(F), tex=t, nrm=None, region=region, rough=rough, scale=.6, alpha=False, gray=None, two=False)
PHONE = 6
def hand(J, s='r'):
    """palm frame at rest: centre, along the fingers, across the palm, out of the palm"""
    h = J[f'joint-{s}-hand']; m = J[f'joint-{s}-finger-3-1']; i, p = J[f'joint-{s}-finger-2-1'], J[f'joint-{s}-finger-5-1']; f = (m - h) / np.linalg.norm(m - h); ac = i - p; ac -= f * (ac @ f); ac /= np.linalg.norm(ac); n = np.cross(f, ac) * (1 if s == 'l' else -1); th = J[f'joint-{s}-finger-1-3'] - m; return (h * .25 + m * .75), f, ac, n if n @ th > 0 else -n
def phone(cs, V, J):
    c, f, ac, n = hand(J); W = np.zeros(22); W[JOINTS.index('hand_r')] = 1; X = np.array([ac, f, n]); c = c + n * .33 + f * .35; cs.append(solid('phone', [(c, [.36, .74, .04], X, (18, 18, 20)), (c + n * .042, [.33, .70, .004], X, (150, 175, 205))], W, PHONE, .25, None))
def broom(cs, V, J):
    """besom held in both hands, set by the mean of the sweeping movement"""
    R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/site/models/'; j = json.load(open(R + 'moves.json')); D = np.fromfile(R + 'moves.bin', 'i2').reshape(-1, 91) * 1e-4; c = j['clips']['sweep']; par = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20]; r = json.load(open(M.MH + 'rig.game_engine.json')); rest = np.array([J[r[k]['head']['cube_name']] for k in JOINTS]); dirs_ = []; ce = []
    def qm(q): x, y, z, w = q / np.linalg.norm(q); return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    pr, *_ = hand(J, 'r'); pl, *_ = hand(J, 'l'); low = []
    for f in range(c['o'], c['o'] + c['n'], 3):
        Rw = []; Pw = []
        for k in range(22): q = qm(D[f, 3 + k * 4:7 + k * 4]); Rw.append(q if k == 0 else Rw[par[k]] @ q); Pw.append(D[f, :3] * 10 if k == 0 else Pw[par[k]] + Rw[par[k]] @ (rest[k] - rest[par[k]]))
        a, b = JOINTS.index('hand_r'), JOINTS.index('hand_l'); A1 = Pw[a] + Rw[a] @ (pr - rest[a]); B1 = Pw[b] + Rw[b] @ (pl - rest[b]); d = (A1 - B1) if A1[1] < B1[1] else (B1 - A1); d /= np.linalg.norm(d); dirs_.append(Rw[a].T @ d); low.append((A1[1] - 0) / max(-d[1], .2)); up = A1[1] > B1[1]
    d = np.mean(dirs_, 0); d /= np.linalg.norm(d); L = float(np.clip(np.mean(low), 7, 13)); x = np.cross(d, [1, 0, 0]); x /= np.linalg.norm(x); y = np.cross(d, x); W = np.zeros(22); W[JOINTS.index('hand_r')] = 1; X = np.array([x, y, d]); B = [(pr + d * (L / 2 - 3), [.13, .13, L / 2 + 1.2], X, (150, 116, 72))]
    for k in range(14): a = k / 14 * TAU; o = x * math.cos(a) + y * math.sin(a) * .5; e = d + o * .16; e /= np.linalg.norm(e); u = np.cross(e, x); u /= np.linalg.norm(u); B.append((pr + d * (L - 2.6) + o * .32, [.12, .12, 1.7], np.array([np.cross(u, e), u, e]), (118 + k % 3 * 12, 92 + k % 4 * 8, 50)))
    cs.append(solid('broom', B, W, FIX, .9, None))
def hivis(c, V, J, cs):
    """orange working jacket: zip, seams, two silver bands round the body and one round each sleeve"""
    c['VJ'] = (V, J); y1 = J['joint-spine-2'][1] + 1.2; band = lambda P, E: np.where(E[..., 0] > .5, np.abs(E[..., 1] - 3.6) < .24, (np.abs(P[..., 1] - y1) < .25) | (np.abs(P[..., 1] - y1 + 1.3) < .25))
    def col(P, E, h): b = band(P, E); z = (np.abs(P[..., 0]) < .05) & (P[..., 2] > .2) & (E[..., 0] < .4); return (np.where(b, .62, np.where(z, .12, .4)) * (1 + .08 * fbm(P, 3, 2, 3)))[..., None].repeat(3, -1)
    def h(P, E): r = 1 - np.abs(noise3(P * [.8, 1.5, .8], 1.3, 4)); return .13 * r ** 3 + .05 * fbm(P, 2, 2, 8) + .02 * band(P, E)
    c['nrm'] = None; press(c, 1024, h, 1., col); c['gray'] = None; c['name'] = 'hivis'
