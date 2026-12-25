"""Builds the passers-by: MakeHuman bodies + community clothes (CC0 / CC BY) -> one atlas and one skinned mesh each.
   python people_build.py [id …]  -> $PEOPLE_ASSETS/out/<id>.{npz,_a.png,_n.png}; people_pack.py turns these into site/models/people*"""
import sys, os, json, glob, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import people_mh as M
from PIL import Image, ImageDraw, ImageFilter
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
Image.MAX_IMAGE_PIXELS = None
A = M.A; OUT = A + '/out/'; os.makedirs(OUT, exist_ok=True)
JOINTS = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'] + [b + s for s in ('_l', '_r') for b in ('clavicle', 'upperarm', 'lowerarm', 'hand')] + [b + s for s in ('_l', '_r') for b in ('thigh', 'calf', 'foot', 'ball')]
SKIN, HAIR, TOP, BOT, ACC, FIX = range(6)

_f = {}
def find(n):
    if not _f:
        for d in glob.glob(A + '/dl/sys/*/*/') + glob.glob(A + '/dl/packs/*/*/*/'): _f[os.path.basename(d[:-1])] = d
    return _f[n]
def mat(p):
    d = {}
    for l in open(p, errors='ignore'):
        t = l.strip().split(None, 1)
        if len(t) == 2 and t[0].endswith('Texture'): d[t[0]] = t[1].strip()
    D = os.path.dirname(p) + '/'; r = {}
    for k, v in d.items():
        q = D + os.path.basename(v)
        if not os.path.exists(q): m = [x for x in glob.glob(D + '*') if os.path.basename(x).lower() == os.path.basename(v).lower()]; q = m[0] if m else None
        if q: r[k] = q
    return r
def img(p, mode='RGBA', mx=2048):
    im = Image.open(p)
    if im.mode.startswith('I'): im = Image.fromarray((np.asarray(im) / 256).astype('uint8'))
    im = im.convert(mode)
    if max(im.size) > mx: im = im.resize((min(mx, im.width), min(mx, im.height)), Image.LANCZOS)
    return im
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)

# ---- skin weights: MakeHuman's game_engine rig merged to 22 joints; finger weights kept apart for closing the hand
_W = None
def weights():
    global _W
    if _W is None:
        w = json.load(open(M.MH + 'weights.game_engine.json'))['weights']; n = len(M.base()[0]); W = np.zeros((n, 22)); F = {}
        for b, L in w.items():
            if not L: continue
            i = np.array([x[0] for x in L]); v = np.array([x[1] for x in L]); k = b
            if b not in JOINTS:
                k = 'hand' + b[-2:] if any(b.startswith(f) for f in ('index', 'middle', 'ring', 'pinky', 'thumb')) else 'pelvis'
                if k != 'pelvis': F[b] = np.zeros(n); F[b][i] = v
            W[i, JOINTS.index(k)] += v
        s = W.sum(1, keepdims=True); W = np.divide(W, s, out=np.zeros_like(W), where=s > 0); _W = (W, F)
    return _W

def turn(P, c, ax, a):
    ax = ax / np.linalg.norm(ax); q = P - c; return c + q * math.cos(a) + np.cross(ax, q) * math.sin(a) + np.outer(q @ ax, ax) * (1 - math.cos(a))
def close_hands(V, J, amount):
    """a hand at rest (.45) or closed round a grip (1.1): fingers lie side by side, each bends towards the palm, the little one most"""
    _, F = weights(); V = V.copy(); u = lambda v: v / np.linalg.norm(v)
    for s, e in (('l', 1), ('r', -1)):
        j = lambda f, k: J[f'joint-{s}-finger-{f}-{k}']; along = u(j(3, 1) - J[f'joint-{s}-hand']); ac = j(5, 1) - j(2, 1); back = u(np.cross(along, ac)) * e; ax = u(np.cross(along, back)); mid = u(j(3, 3) - j(3, 1))
        for fi, name in enumerate(['thumb', 'index', 'middle', 'ring', 'pinky'], 1):
            pts = [j(fi, k).copy() for k in (1, 2, 3)]; w = [F[f'{name}_0{k}_{s}'] for k in (1, 2, 3)]
            if fi == 1:   # the thumb lies against the side of the hand, its tip a little inwards
                g = lambda k: np.clip(sum(w[k:]), 0, 1)[:, None]; d = u(pts[2] - pts[0]); want = u(along * .86 - ac / np.linalg.norm(ac) * .12 - back * (.34 + .5 * max(0, amount - .5))); q = np.cross(d, want); a = math.asin(min(1, np.linalg.norm(q)))
                V += (turn(V, pts[2], ax, -.35 * amount) - V) * g(2); V += (turn(V, pts[0], q, a * (.72 if amount < .8 else .85)) - V) * g(0); continue
            am = amount * (1 + .16 * (fi - 3)) if amount < .8 else amount * (1 + .03 * (fi - 3))
            for k in (2, 1, 0): V += (turn(V, pts[k], ax, -am * ((.55, 1.15, .75) if amount < .8 else (.95, 1.25, .8))[k]) - V) * np.clip(sum(w[k:]), 0, 1)[:, None]
            d = u(pts[2] - pts[0]); d = u(d - back * (d @ back)); m = u(mid - back * (mid @ back)); V += (turn(V, pts[0], back, math.asin(np.clip(np.cross(d, m) @ back, -1, 1)) * .8) - V) * np.clip(sum(w), 0, 1)[:, None]
    return V

def comp(name, V, F, FT, U, W, tex, nrm, region, rough, scale=1., alpha=False, gray=None, two=False):
    """verts split at texture seams"""
    key = {}; idx = []; vi = []; ti = []
    for f, t in zip(F, FT):
        q = []
        for a, b in zip(f, t):
            k = (a, b)
            if k not in key: key[k] = len(vi); vi.append(a); ti.append(b)
            q.append(key[k])
        for k in range(1, len(q) - 1): idx.append((q[0], q[k], q[k + 1]))
    return dict(name=name, P=V[vi], src=np.array(vi), U=np.array(U)[ti], W=W[vi], F=np.array(idx), tex=tex, nrm=nrm, region=region, rough=rough, scale=scale, alpha=alpha, gray=gray, two=two)

def item(name, V, region, rough=.8, tex=None, nrm=None, path=None, **k):
    """a MakeHuman asset fitted on body verts V (metres*10)"""
    d = path or find(name); c = M.mhclo(glob.glob(d + '*.mhclo')[0]) if path is None or os.path.isdir(d) else M.mhclo(d)
    P = M.fit(c, V); _, U, F, G = M.obj(c['obj']); FT = [t for _, t in F]; F = [f for f, _ in F]
    W = (weights()[0][c['i']] * np.abs(c['w'])[..., None]).sum(1); s = W.sum(1, keepdims=True); W = np.divide(W, s, out=np.zeros_like(W), where=s > 1e-6)
    m = mat(c['mat']) if c['mat'] and os.path.exists(c['mat']) else mat(glob.glob(d + '*.mhmat')[0])
    t = tex if tex is not None else m.get('diffuseTexture'); n = nrm or m.get('normalmapTexture')
    q = comp(name, P, F, FT, U, W, img(t) if isinstance(t, str) else t, img(n, 'RGB') if n else None, region, rough, **k); q['del'] = c['del']; return q

def bvh(cs):
    P, F, o, own = [], [], 0, []
    for i, c in enumerate(cs): P += [tuple(p) for p in c['P']]; F += [tuple(int(x) + o for x in f) for f in c['F']]; own += [i] * len(c['F']); o += len(c['P'])
    return BVHTree.FromPolygons(P, F), own
def normals(P, F, src=None):
    n = np.zeros_like(P); a = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    if src is not None: s = np.zeros((src.max() + 1, 3)); [np.add.at(s, src[F[:, k]], a) for k in range(3)]; n = s[src]
    else: [np.add.at(n, F[:, k], a) for k in range(3)]
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
def push(top, under, gap):
    """lifts cloth out of what lies beneath it"""
    T, _ = bvh(under); src = top['src']; P = top['P']; done = {}
    for i in range(len(P)):
        s = src[i]
        if s in done: P[i] = done[s]; continue
        p = Vector(P[i]); co, n, _, d = T.find_nearest(p, .8)
        if co is not None:
            k = (p - co).dot(n)
            if k < gap and d < .6: p = p + n * (gap - k)
        P[i] = p; done[s] = P[i].copy()
rng = np.random.default_rng(3)
def dirs(n):
    i = np.arange(n) + .5; z = np.sqrt(1 - i / n); a = i * 2.399963; r = np.sqrt(1 - z * z); return np.stack([r * np.cos(a), r * np.sin(a), z], 1)
def frame(n):
    a = np.array([1., 0, 0]) if abs(n[0]) < .8 else np.array([0, 1., 0]); t = np.cross(a, n); t /= np.linalg.norm(t); return np.stack([t, np.cross(n, t), n])
def tuck(cs):
    """what is worn beneath goes beneath: inner cloth and skin near an outer garment moves a finger's breadth inside it"""
    for k, q in enumerate(cs):
        n = q['name']; hat = n in HATS; shoe = any(w in n for w in ('shoe', 'boot', 'flat', 'sneak')) and not hat; loose = q['region'] == BOT and 'tight' not in n
        if q['alpha'] or len(q['F']) < 150 or not (hat or shoe or q['region'] in (TOP, BOT) or n.startswith(('mindfront_knitted_sw', 'elvs_male_shirt', 'janexx'))): continue
        T, _ = bvh([q])
        for c in cs:
            i = next(a for a, x in enumerate(cs) if x is c); m = c['name']; foot = any(w in m for w in ('shoe', 'boot'))
            if c is q or m in ('eyes', 'phone', 'broom', 'strap') or 'eyebrow' in m or 'bag' in m: continue
            if hat != (c['region'] == HAIR): continue
            if shoe and not (m == 'skin' or ('female' in n and 'tight' in m)): continue
            if not hat and not shoe and i > k and not (loose and foot): continue
            P = c['P']; N = normals(P, c['F'], c['src']); W = c['W']; done = {}
            if shoe and m == 'skin':   # a foot inside a shoe is not needed at all
                low = P[:, 1] < q['P'][:, 1].max() + .1; gone = np.zeros(len(P), bool)
                for i in np.flatnonzero(low):
                    co, nn, _, d = T.find_nearest(Vector(P[i]), .7)
                    if co is not None: v = Vector(P[i]) - co; gone[i] = v.dot(nn) < .06 * max(1, d / .1)
                c['F'] = c['F'][~gone[c['F']].all(1)]; continue
            for i in range(len(P)):
                s = c['src'][i]
                if s in done: P[i] = done[s]; continue
                p = Vector(P[i])
                if m == 'skin' and (W[i, 4] * .6 + W[i, 5] > .3 or W[i, 7:10].sum() + W[i, 11:14].sum() > .3): done[s] = P[i].copy(); continue   # arms: see wrists()
                co, nn, _, d = T.find_nearest(p, 1.3 if hat else .8)
                if co is not None:
                    f = nn.dot(Vector(N[i])); nn = -nn if f < 0 else nn; deep = q['region'] == TOP and (c['region'] == BOT or m.startswith(INNER)) or n.startswith(INNER) and c['region'] == BOT; 
                    if deep: nn = nn if nn.dot(co - Vector((0, co.y, .1))) > 0 else -nn
                    g = (p - co).dot(nn)
                    if deep:
                        if g > -.34 and d < .75 and (d < .04 or abs(g) / d > (.55 if c['region'] == BOT else .66)): p = co - nn * .34
                        P[i] = p; done[s] = P[i].copy(); continue
                    if g > (-.14 if m == 'skin' or hat else -.22) and (d < .04 or abs(g) / d > .75) and (hat or abs(f) > .45): p = co - nn * (.15 if m == 'skin' or hat else .24)
                P[i] = p; done[s] = P[i].copy()
def skirt(cs, V, J):
    """one bell of cloth: both legs move it a little everywhere instead of tearing it down the middle; no legs above the hem"""
    for c in cs:
        if not c['name'].startswith('elvs_gored'): continue
        P = c['P']; top = P[:, 1].max(); lo = P[:, 1].min(); k = np.clip((top - .6 - P[:, 1]) / 3.2, 0, 1); k = k * k * (3 - 2 * k) * .72; r = np.clip(P[:, 0] / 3.4 + .5, 0, 1); r = r * r * (3 - 2 * r); W = np.zeros_like(c['W']); W[:, 0] = 1 - k; low = np.clip((J['joint-l-knee'][1] + .3 - P[:, 1]) / 1.6, 0, 1) * .5; W[:, 14] = k * r * (1 - low); W[:, 15] = k * r * low; W[:, 18] = k * (1 - r) * (1 - low); W[:, 19] = k * (1 - r) * low; up = np.clip((P[:, 1] - top + 1.0) / 1.0, 0, 1)[:, None]; c['W'] = c['W'] * up + W * (1 - up)
        for q in cs:
            if q['region'] in (SKIN, FIX) and q is not c and 'eyes' != q['name'] and 'bag' not in q['name']: y = q['P'][q['F']][:, :, 1].min(1); leg = q['W'][q['F']][:, :, 14:].sum(2).mean(1) > .5; q['F'] = q['F'][~(leg & (y > lo + (1.9 if q['region'] == SKIN else 1.1)))]
def lift(cs, J):
    """long hair lies on the coat, not in it"""
    on = [c for c in cs if c['region'] == TOP or c['name'].startswith('scarf')]
    for c in cs:
        if c['region'] == HAIR and 'eyebrow' not in c['name'] and on: o = c['P'].copy(); sc = any(q['name'].startswith('scarf') for q in on); push(c, on, .24 if sc else .10); m = o[:, 1] > J['joint-neck'][1] + (1.7 if sc else .9); c['P'][m] = o[m]
INNER = ('mindfront_knitted_sw', 'elvs_male_shirt', 'janexx')
HATS = ('mindfront_knitted_hat_01', 'elvs_male_flat_cap1', 'fedora01', 'elvs_charity_veil1')
def crop(d):
    """a jacket that ends d below the hip joint, with a straight hem"""
    def f(c, V, J, cs): y = J['joint-pelvis'][1] - d; arm = c['W'][:, 6:14].sum(1) > .5; c['F'] = c['F'][((c['P'][:, 1] > y) | arm)[c['F']].any(1)]; c['P'][:, 1] = np.where(arm, c['P'][:, 1], np.maximum(c['P'][:, 1], y))
    return f
def trunk(cs):
    """no belly under the clothes, and what shows between trouser leg and shoe is a sock"""
    if not any(c['region'] == BOT for c in cs) or not any(c['region'] == TOP for c in cs): return
    k = cs[0]; w = k['W'][k['F']].mean(1); k['F'] = k['F'][w[:, :3].sum(1) < .55]; w = k['W'][k['F']].mean(1); leg = w[:, [14, 15, 16, 17, 18, 19, 20, 21]].sum(1) > .5
    if leg.any(): q = {a: (b.copy() if isinstance(b, np.ndarray) else b) for a, b in k.items()}; q.update(name='sock', F=k['F'][leg], tex=Image.new('RGBA', k['tex'].size, (30, 30, 33, 255)), nrm=None, region=FIX, rough=.95, scale=.12, gray=None); k['F'] = k['F'][~leg]; cs.append(q)
def bare(c, J):
    """a jumper worn under a coat has no sleeves and no back: nobody sees them, and they would come through"""
    c['F'] = c['F'][~((c['P'][c['F']][:, :, 1].max(1) < J['joint-neck'][1] - .5) & (c['P'][c['F']][:, :, 2].mean(1) < J['joint-neck'][2] + .1))]
    c['F'] = c['F'][c['W'][c['F']][:, :, [7, 8, 9, 11, 12, 13]].sum(2).mean(1) < .25]
def wrists(cs, J):
    """arms get thinner inside the sleeve and end a hand's breadth above the cuff"""
    skin = cs[0]; tops = [c for c in cs if c['region'] == TOP and not c['alpha']]
    if not tops: return
    for s, a in (('l', 7), ('r', 11)):
        e, h = J[f'joint-{s}-elbow'], J[f'joint-{s}-hand']; d = (h - e) / np.linalg.norm(h - e); ts = []
        for c in tops: m = c['W'][:, a + 1:a + 3].sum(1) > .6; ts += list((c['P'][m] - e) @ d)
        if len(ts) < 20: continue
        cuff = np.percentile(ts, 97); P = skin['P']; m = skin['W'][:, a:a + 3].sum(1) > .5; t = (P - e) @ d; k = np.clip((cuff + .05 - t) / .45, 0, 1); k = k * k * (3 - 2 * k) * m; ax = e + np.outer(t, d); P[:] = P + (ax - P) * (.3 * k)[:, None]
        up = m & (t < cuff - 1.0); skin['F'] = skin['F'][~up[skin['F']].all(1)]
def scalp(cs):
    """hair does not begin at a line: the skin darkens towards it, in short strokes"""
    import people_extra as X; from scipy.spatial import cKDTree
    hair = [c for c in cs if c['region'] == HAIR and 'eyebrow' not in c['name'] and len(c['F'])]; k = cs[0]
    if not hair: return
    H = np.concatenate([np.concatenate([c['P'][c['F']].mean(1), c['P'][np.unique(c['F'])]]) for c in hair]); f = k['F']; head = dict(k, F=f[(k['W'][f][:, :, 5].mean(1) > .5)]); S = 1024; P, m, _ = X.texel(head, S); q = np.flatnonzero(m.ravel()); p = P.reshape(-1, 3)[q]; d = cKDTree(H).query(p, distance_upper_bound=.5)[0]; d = np.where(np.isfinite(d), d, .5)
    n = X.noise3(p * [1, .22, 1], 16, 3) * .5 + X.noise3(p * [1, .3, 1], 34, 5) * .5; v = np.clip(1 - (d + n * .13) / .27, 0, 1); M = np.zeros(S * S); M[q] = v * v * (3 - 2 * v) * .52; im = k['tex']; M = np.asarray(Image.fromarray(np.uint8(M.reshape(S, S) * 255)).resize(im.size, Image.BILINEAR)) / 255.; a = np.asarray(im).astype(float) / 255; a[..., :3] = srgb(np.clip(lin(a[..., :3]) * (1 - M[..., None] * [.80, .86, .90]), 0, 1)); k['tex'] = Image.fromarray(np.uint8(a * 255))
def drape(cs, J):
    """shoulder caps stay with the collar bone, so that hanging arms do not square the shoulders"""
    for c in cs:
        for s, a in (('l', 7), ('r', 11)):
            p, e = J[f'joint-{s}-shoulder'], J[f'joint-{s}-elbow']; d = (e - p) / np.linalg.norm(e - p); L = np.linalg.norm(e - p); t = np.clip(((c['P'] - p) @ d / L + .3) / .6, 0, 1); r = t * t * (3 - 2 * t); m = c['W'][:, a] * (1 - r); c['W'][:, a] -= m; c['W'][:, a - 1] += m
def thin(c, n):
    """hair cards by the thousand: fewer, with their texture kept"""
    if len(c['F']) <= n: return
    m = bpy.data.meshes.new('h'); u, inv = np.unique(c['src'], return_inverse=True); f = inv[c['F']]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); f = f[ok]; F = c['F'][ok]; _, first = np.unique(c['src'], return_index=True); m.from_pydata(c['P'][first].tolist(), [], f.tolist())
    if len(m.polygons) != len(f): return
    m.uv_layers.new().data.foreach_set('uv', c['U'][F].ravel()); o = bpy.data.objects.new('h', m); bpy.context.collection.objects.link(o); g = o.modifiers.new('d', 'DECIMATE'); g.ratio = n / len(f); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); P = np.array([v.co for v in e.vertices]); uv = np.array([d.uv for d in e.uv_layers[0].data]); key = {}; vi = []; ui = []; nf = []
    for t in e.loop_triangles:
        for l, v in zip(t.loops, t.vertices):
            k = (v, round(uv[l][0], 4), round(uv[l][1], 4))
            if k not in key: key[k] = len(vi); vi.append(v); ui.append(uv[l])
            nf.append(key[k])
    from scipy.spatial import cKDTree
    vi = np.array(vi); W = c['W'][first][cKDTree(c['P'][first]).query(P)[1]]; c.update(P=P[vi], U=np.array(ui), src=vi, W=W[vi], F=np.array(nf).reshape(-1, 3))
def cull(cs):
    """faces nobody can ever see: nearly all of the view from them is blocked by a garment close by"""
    op = [c for c in cs if not c['alpha']]; D = dirs(36)
    for k, c in enumerate(cs):
        if c['name'] in ('eyes', 'phone', 'broom') or c['region'] == TOP: continue
        o = [q for q in op if q is not c and (c['region'] != HAIR or q['name'] in HATS) and q['name'] != 'phone']
        if not o: continue
        T, _ = bvh(o); P, F = c['P'], c['F']; m = P[F].mean(1); n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); keep = np.ones(len(F), bool); far = 2.6 if c['name'] == 'skin' else 1.2; lim = (.17 if c['region'] == BOT else .1) * D[:, 2].sum()
        for i in range(len(F)):
            if not np.isfinite(n[i]).all() or not n[i].any(): keep[i] = False; continue
            R3 = [Vector(r) for r in D @ frame(n[i])]
            for q in [m[i]] + ([m[i] * .2 + v * .8 for v in P[F[i]]] if c['region'] == BOT or c['name'].startswith(INNER) else []):   # big faces: their corners count too
                s = Vector(q + n[i] * .01); w = 0
                for r, z in zip(R3, D[:, 2]):
                    if T.ray_cast(s, r, far)[0] is None:
                        w += z
                        if w > lim: break
                keep[i] = w > lim
                if keep[i]: break
        c['F'] = F[keep]
def occl(cs):
    T, _ = bvh(cs); D = dirs(28)
    for c in cs:
        N = c['N']; seen = {}; ao = np.ones(len(c['P']))
        for i in range(len(ao)):
            s = c['src'][i]
            if s in seen: ao[i] = seen[s]; continue
            n = N[i]; o = Vector(c['P'][i] + n * .06); h = 0.
            for r in D @ frame(n):
                d = T.ray_cast(o, Vector(r), 3.5)[3]
                if d is not None: h += 1 - d / 3.5
            ao[i] = seen[s] = 1 - h / len(D)
        c['ao'] = ao
def tidy(c):
    u = np.unique(c['F']); m = np.full(len(c['P']), -1); m[u] = np.arange(len(u))
    for k in ('P', 'U', 'W', 'src', 'N', 'ao'):
        if k in c: c[k] = c[k][u]
    c['F'] = m[c['F']]

def islands(c):
    """groups of faces sharing texture space -> list of (face idx, uv box)"""
    n = len(c['P']); p = np.arange(n)
    def r(x):
        while p[x] != x: p[x] = p[p[x]]; x = p[x]
        return x
    for f in c['F']: a, b, d = r(f[0]), r(f[1]), r(f[2]); p[b] = a; p[d] = a
    g = np.array([r(f[0]) for f in c['F']]); B = {}
    for k in np.unique(g): u = c['U'][np.unique(c['F'][g == k])]; B[k] = [u.min(0), u.max(0), np.where(g == k)[0]]
    L = list(B.values()); go = True
    if c['region'] == HAIR or c['alpha'] or len(L) > 60: return [[c['U'].min(0), c['U'].max(0), np.arange(len(c['F']))]]
    while go:
        go = False
        for i in range(len(L)):
            for j in range(i + 1, len(L)):
                lo = np.maximum(L[i][0], L[j][0]); hi = np.minimum(L[i][1], L[j][1]); x = np.prod(np.maximum(hi - lo, 0)); s = min(np.prod(L[i][1] - L[i][0]), np.prod(L[j][1] - L[j][0]))
                if x > .25 * s: L[i] = [np.minimum(L[i][0], L[j][0]), np.maximum(L[i][1], L[j][1]), np.concatenate([L[i][2], L[j][2]])]; L.pop(j); go = True; break
            if go: break
    return L

def pack(sz, S):
    """skyline packing of (w,h) -> positions or None"""
    sky = [(0, 0, S)]; pos = [None] * len(sz)
    for i in sorted(range(len(sz)), key=lambda i: -sz[i][1]):
        w, h = sz[i]; best = None
        for k in range(len(sky)):
            x = sky[k][0]
            if x + w > S: break
            y = 0; j = k
            while j < len(sky) and sky[j][0] < x + w: y = max(y, sky[j][1]); j += 1
            if y + h <= S and (best is None or (y, x) < best): best = (y, x)
        if best is None: return None
        y, x = best; pos[i] = (x, y); n = []
        for a, b, l in sky:
            if a + l <= x or a >= x + w: n.append((a, b, l)); continue
            if a < x: n.append((a, b, x - a))
            if a + l > x + w: n.append((x + w, b, a + l - x - w))
        n.append((x, y + h, w)); sky = sorted(n)
    return pos

def fill(a, m):
    """spreads colours into empty texels so that mipmaps stay clean"""
    L = [(a * m[..., None], m)]
    while L[-1][0].shape[0] > 1: x, w = L[-1]; f = lambda q: (q[0::2, 0::2] + q[1::2, 0::2] + q[0::2, 1::2] + q[1::2, 1::2]) / 4; L.append((f(x), f(w)))
    c = L[-1][0] / np.maximum(L[-1][1][..., None], 1e-6)
    for x, w in L[-2::-1]: c = c.repeat(2, 0).repeat(2, 1); k = np.clip(w, 0, 1)[..., None]; c = np.where(k > 1e-3, x / np.maximum(w[..., None], 1e-6), c)
    return c

def atlas(cs, S, name):
    R = []
    for c in cs:
        w = np.linalg.norm(np.cross(c['P'][c['F'][:, 1]] - c['P'][c['F'][:, 0]], c['P'][c['F'][:, 2]] - c['P'][c['F'][:, 0]]), axis=1) / 2
        e = c['U'][c['F']]; ua = np.abs(np.cross(np.c_[e[:, 1] - e[:, 0], np.zeros(len(e))], np.c_[e[:, 2] - e[:, 0], np.zeros(len(e))])[:, 2]) / 2
        for lo, hi, fi in islands(c): den = math.sqrt(w[fi].sum() / max(ua[fi].sum(), 1e-9)) / 10 * c['scale'] * (2.6 if c['name'] == 'skin' and lo[0] > .6 and lo[1] > .1 else 1); R.append([c, lo, hi, fi, (hi - lo) * den])
    lo, hi = 50, 6000
    for _ in range(18):
        k = (lo + hi) / 2; sz = [(max(4, math.ceil(r[4][0] * k)) + 8, max(4, math.ceil(r[4][1] * k)) + 8) for r in R]; q = pack(sz, S)
        if q: lo = k; best = (q, sz)
        else: hi = k
    q, sz = best; print(name, 'texels a metre', round(lo), 'islands', len(R)); col = np.zeros((S, S, 4)); nr = np.zeros((S, S, 3)); nr[..., :2] = .5; nr[..., 2] = .85; m = np.zeros((S, S)); am = np.zeros((S, S))
    for (c, lo, hi, fi, _), (x, y), (w, h) in zip(R, q, sz):
        iw, ih = w - 8, h - 8; T = c['tex']; sx, sy = (hi - lo)[0] / iw, (hi - lo)[1] / ih; W, H = T.size
        box = ((lo[0] - 4 * sx) * W, (1 - hi[1] - 4 * sy) * H, (hi[0] + 4 * sx) * W, (1 - lo[1] + 4 * sy) * H)
        def cut(im, box):
            b = [math.floor(box[0]), math.floor(box[1]), math.ceil(box[2]), math.ceil(box[3])]; a = np.asarray(im); yy = np.clip(np.arange(b[1], b[3]), 0, None); xx = np.arange(b[0], b[2])
            inside = b[0] >= 0 and b[1] >= 0 and b[2] <= im.width and b[3] <= im.height
            yy = np.clip(yy, 0, im.height - 1) if ih and (hi[1] <= 1.001 and lo[1] >= -.001) else np.arange(b[1], b[3]) % im.height; xx = np.clip(xx, 0, im.width - 1) if hi[0] <= 1.001 and lo[0] >= -.001 else xx % im.width
            cr = Image.fromarray(a[yy[:, None], xx[None]]); return cr.resize((w, h), Image.LANCZOS, box=(box[0] - b[0], box[1] - b[1], box[2] - b[0], box[3] - b[1])) if max(cr.size) else cr
        t = np.asarray(cut(T, box)).astype(float) / 255; col[y:y + h, x:x + w] = t if c['alpha'] else np.concatenate([t[..., :3], np.ones((h, w, 1))], 2)
        if c['alpha']: m[y:y + h, x:x + w] = t[..., 3] > .15; am[y:y + h, x:x + w] = 1
        else:
            mk = Image.new('L', (w, h)); dr = ImageDraw.Draw(mk); uvp = np.stack([(c['U'][:, 0] - lo[0]) / sx + 4, (hi[1] - c['U'][:, 1]) / sy + 4], 1)
            for f in c['F'][fi]: dr.polygon([tuple(uvp[v]) for v in f], fill=255, outline=255)
            m[y:y + h, x:x + w] = np.asarray(mk.filter(ImageFilter.MaxFilter(3))) > 0
        r = c['rough']; rr = r if np.isscalar(r) else None; lum = t[..., :3].mean(-1)
        if c['nrm'] is not None: f = c['nrm']; nb = tuple(v * s for v, s in zip(box, (f.width / W, f.height / H) * 2)); t2 = np.asarray(cut(f, nb)).astype(float) / 255; nr[y:y + h, x:x + w, :2] = t2[..., :2]
        nr[y:y + h, x:x + w, 2] = np.clip(rr + (lum - lum.mean()) * .15, .05, 1)
        v = np.unique(c['F'][fi]); uv = c.setdefault('A', np.zeros((len(c['P']), 2))); uv[v, 0] = (x + 4 + (c['U'][v, 0] - lo[0]) / sx) / S; uv[v, 1] = (y + 4 + (hi[1] - c['U'][v, 1]) / sy) / S
    a = col[..., 3:]; rgb = fill(col[..., :3], m); nr = fill(nr, m); a = np.where(am[..., None] > 0, a, 1)
    Image.fromarray((np.clip(np.concatenate([rgb, a], 2), 0, 1) * 255 + .5).astype('uint8')).save(OUT + name + '_a.png'); Image.fromarray((np.clip(nr, 0, 1) * 255 + .5).astype('uint8')).save(OUT + name + '_n.png')

def used(c):
    W, H = c['tex'].size; mk = Image.new('L', (W, H)); dr = ImageDraw.Draw(mk); u = np.stack([(c['U'][:, 0] % 1.00001) * W, (1 - c['U'][:, 1] % 1.00001) * H], 1)
    for f in c['F']: dr.polygon([tuple(u[v]) for v in f], fill=255)
    return np.asarray(mk) > 0

def grey(im, mean=.4, contrast=1., mask=None):
    """cloth texture without its own colour, so that a tint can be laid over it"""
    a = np.asarray(im).astype(float) / 255; l = lin(a[..., :3]) @ np.array([.2126, .7152, .0722]); w = a[..., 3] > .5; w = w & mask if mask is not None and (w & mask).any() else w; mu = max(l[w].mean(), .004) if w.any() else .1; l = mean * np.exp(contrast * np.log(np.maximum(l, .002) / mu) * 1.); l *= mean / (l[w].mean() if w.any() else mean); a[..., :3] = srgb(np.clip(l, 0, 1))[..., None]; return Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))

def finish(id, cs, J, S=1024):
    for c in cs:
        if c['gray'] is not None: c['tex'] = grey(c['tex'], contrast=c['gray'], mask=used(c))
        if c.get('tone') is not None: a = np.asarray(c['tex']).astype(float) / 255; t = c['tone']; a[..., :3] = srgb(np.clip(lin(a[..., :3]) / .4 * lin(np.array([t >> 16, t >> 8 & 255, t & 255]) / 255), 0, 1)); c['tex'] = Image.fromarray(np.uint8(a * 255))
    skirt(cs, None, J); lift(cs, J); tuck(cs); wrists(cs, J); drape(cs, J); cull(cs); trunk(cs); scalp(cs); [thin(c, 1500) for c in cs if c['region'] == HAIR and 'eyebrow' not in c['name'] and 'curly' not in c['name']]
    [c.__setitem__('N', normals(c['P'], c['F'], c['src'])) for c in cs]; [tidy(c) for c in cs]; cs = [c for c in cs if len(c['F'])]; occl(cs); atlas(cs, S, id)
    P = np.concatenate([c['P'] for c in cs]) / 10; fl = min(c['P'][:, 1].min() for c in cs if c['name'] not in ('broom', 'phone')) / 10; P[:, 1] -= fl; o = np.cumsum([0] + [len(c['P']) for c in cs]); r = json.load(open(M.MH + 'rig.game_engine.json')); rest = []
    for j in JOINTS: p = J[r[j]['head']['cube_name']] / 10 - [0, fl, 0]; p = p * [0 if j[-2:] not in ('_l', '_r') else 1, 1, 1]; rest.append(p)
    np.savez(OUT + id + '.npz', P=P, N=np.concatenate([c['N'] for c in cs]), U=np.concatenate([c['A'] for c in cs]), W=np.concatenate([c['W'] for c in cs]), ao=np.concatenate([c['ao'] for c in cs]), R=np.concatenate([np.full(len(c['P']), c['region']) for c in cs]), F=np.concatenate([c['F'] + a for c, a in zip(cs, o)]), K=np.concatenate([np.full(len(c['F']), i) for i, c in enumerate(cs)]), names=np.array([c['name'] for c in cs]), rest=np.array(rest), two=np.array([c['two'] for c in cs]))
    print(id, 'verts', len(P), 'tris', sum(len(c['F']) for c in cs), {c['name']: len(c['F']) for c in cs}, 'height', round(P[:, 1].max(), 3))

# recorded with MakeHuman's heroic man in mind; people in the street have narrower shoulders
MAN = {'torso/torso-vshape-decr': .55, 'torso/torso-scale-horiz-decr': .35, 'torso/torso-muscle-dorsi-decr': .4, 'armslegs/l-upperarm-shoulder-muscle-decr': .7, 'armslegs/r-upperarm-shoulder-muscle-decr': .7, 'armslegs/l-upperarm-muscle-decr': .3, 'armslegs/r-upperarm-muscle-decr': .3}
def _mood(**k):
    o = {}
    for n, v in k.items():
        n = n.replace('_', '-'); o.update({f'expression/units/caucasian/{x}': v for x in ([n] if n.startswith('mouth') or n.startswith('nose') else [n.replace('-', f'-{s}-', 1) if n.startswith('eye-') else n.replace('eyebrows-', f'eyebrows-{s}-') for s in ('left', 'right')])})
    return o
# what a face says when nothing much is happening
MOOD = dict(calm=_mood(mouth_corner_puller=.12, eyebrows_inner_up=.08), smile=_mood(mouth_corner_puller=.42, mouth_elevation=.10, eye_slit=.16, eyebrows_extern_up=.12), warm=_mood(mouth_corner_puller=.26, mouth_part_later=.10, eye_slit=.08), talk=_mood(mouth_open=.10, mouth_part_later=.18, mouth_corner_puller=.16, eyebrows_extern_up=.2), frown=_mood(eyebrows_down=.38, mouth_compression=.22, eye_slit=.12), tired=_mood(eyebrows_inner_up=.3, eye_slit=.22, mouth_depression=.10), curious=_mood(eyebrows_extern_up=.35, eyebrows_inner_up=.2, mouth_corner_puller=.1))
def under(V, cs, BF, BG):
    return [dict(P=V[:13380], F=np.array([t for f, g in zip(BF, BG) if g == 'body' for t in ([f[0][0], f[0][1], f[0][2]], [f[0][0], f[0][2], f[0][3 % len(f[0])]])]))] + [q for q in cs if not q['alpha'] and q['region'] != HAIR]

def X_phone(cs, V, J):
    import people_extra as X; X.phone(cs, V, J)

def body(id, skin, b, items, hands=.45, eyes='brown', brow=None, S=1024, hook=None, skin_tone=None, cm=None, mood=None):
    """b = sliders for M.shape; items = [(name, region, options)] from the skin outwards"""
    b = dict(b); b['extra'] = {**(MAN if b['gender'] > .5 and b['age'] > .3 else {}), **b.get('extra', {}), **MOOD[mood or 'calm']}; V = M.shape(**b); y = V[:13380, 1]; V *= (cm or 164 + 12 * b['gender']) / 10 / (y.max() - y.min()); J = M.joints(V); V = close_hands(V, J, hands); BV, BU, BF, BG = M.base(); cs = []; dele = set()
    for it in items:
        n, rg, o = it[0], it[1], dict(it[2]) if len(it) > 2 else {}; over = o.pop('over', None); keep = o.pop('keep', False); fn = o.pop('fn', None); tone = o.pop('tone', None)
        if n.startswith('@'):
            import people_fit as Fi
            new = Fi.garment(n[1:], V, rg, **o)
            for c in new:
                if fn and c['region'] != FIX: fn(c, V, J, cs)
            if over: bd = under(V, cs, BF, BG); [push(c, bd, over) for c in new]
            cs += new; continue
        c = item(n, V, rg, **o); c['tone'] = tone
        if fn: fn(c, V, J, cs)
        if over:
            push(c, under(V, cs, BF, BG), over)
        if not keep: dele |= c['del']
        if n.startswith(INNER) and rg == ACC and any(q[1] == TOP for q in items): bare(c, J)
        cs.append(c)
    UA = np.array(BU)
    def inner(t): u, v = UA[t].mean(0); return (u < .16 and .53 < v < .65) or (.75 < u < .935 and v < .148)   # mouth and eye sockets
    ff = [(f, t) for (f, t), g in zip(BF, BG) if g == 'body' and not all(i in dele for i in f) and not inner(t)]
    sk = img(glob.glob(find(skin) + '*.mhmat')[0] and mat(glob.glob(find(skin) + '*.mhmat')[0])['diffuseTexture'])
    if skin_tone is not None: a = np.asarray(sk).astype(float) / 255; a[..., :3] = srgb(np.clip(lin(a[..., :3]) * skin_tone, 0, 1)); sk = Image.fromarray((a * 255).astype('uint8'))
    c = comp('skin', V, [f for f, _ in ff], [t for _, t in ff], BU, weights()[0], sk, None, SKIN, .52); cs.insert(0, c)
    e = item('low-poly', V, FIX, .12, tex=find('materials') + eyes + '_eye.png', path=A + '/dl/sys/eyes/low-poly/', scale=1.6); e['name'] = 'eyes'; cs.append(e)
    if brow:
        e = item(brow, V, HAIR, .8, alpha=True, scale=2.5, gray=.3); a = np.asarray(e['tex']).astype(float); a[..., 3] = np.clip(a[..., 3] * 2.1, 0, 255); e['tex'] = Image.fromarray(a.astype('uint8')); cs.append(e)
    for h in hook or []: h(cs, V, J)
    X_phone(cs, V, J)
    finish(id, cs, J, S)

if __name__ == '__main__':
    import people_cast as C
    ids = sys.argv[1:] or list(C.CAST)
    if len(ids) > 1:   # one process each, two at a time
        import subprocess; run = []
        while ids or run:
            while ids and len(run) < 1: run.append(subprocess.Popen([sys.executable, '-W', 'ignore', __file__, ids.pop(0)]))
            run[0].wait(); run = [r for r in run if r.poll() is None]
    else: body(ids[0], **C.CAST[ids[0]]['make'])
