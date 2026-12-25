# Grows the trees: space colonisation in a crown of the species' shape, pipe-model thickness, tubes for wood, twig cards for leaves.
# /home/user/assets/v/bin/python -I tools/green_trees.py -> site/models/tree-all.glb
import os, json, struct, zlib
import numpy as np
from scipy.spatial import cKDTree as KD
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../site/models/tree-all.glb')
U = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); UP = np.array([0, 1., 0])
CELL = {n: i for i, n in enumerate('plane planeG lime mulberry robinia oak fruit olive cypress pine box vine ivy grass reed bare mum fallen bush geran'.split())}
CLUS = {n: 32 + i for i, n in enumerate('plane planeG lime mulberry robinia oak fruit olive cypress pine bare bush'.split())}
def crown(R, sh, H, h0, rad, n):  # points in the crown; sh = (where it is widest 0..1, fullness below, fullness above)
    P = []; ph = R.uniform(0, 6.28, 9); f = 7.4 / rad ** .75
    while len(P) < n:
        t = R.random(); w, a, b = sh; r = (t / w) ** a if t < w else ((1 - t) / (1 - w)) ** b
        if R.random() > r * r: continue
        q = R.uniform(0, 6.2832); d = rad * r * R.random() ** .42; x, y, z = d * np.cos(q) * (1 + .16 * np.sin(q * 2 + sh[0] * 9)), h0 + (H - h0) * t, d * np.sin(q)
        # boughs, with air between them
        v = np.sin(x * f * .5 + ph[0] + 1.3 * np.sin(z * f * .4 + ph[1])) + np.sin(y * f * .62 + ph[2] + 1.1 * np.sin(x * f * .45 + ph[3])) + np.sin(z * f * .5 + ph[4] + 1.2 * np.sin(y * f * .5 + ph[5]))
        if rad > 1.2 and v < -.75 + .5 * (d / rad / max(r, .2)): continue
        P.append((x, y, z))
    return np.array(P)
def colonise(R, s):
    H, h0, step = s['H'], s['h0'], s.get('step', .26) * .8; A = crown(R, s['sh'], H, h0, s['rad'], int(s.get('att', 1500) * 1.8)); lean = R.normal(0, s.get('lean', .04), 2); N = [np.array([0., -.25, 0])]; par = [-1]
    fork = s.get('fork', h0 + (H - h0) * .3); d = U(np.array([lean[0], 1, lean[1]]))
    while N[-1][1] < fork: d = U(d + np.array([*R.normal(0, s.get('wob', .07), 1), .06, *R.normal(0, s.get('wob', .07), 1)])); N.append(N[-1] + d * step); par.append(len(N) - 2)
    kill, reach = s.get('kill', 2.0) * step, 9 * step; kids = np.zeros(20000, int); trop = s.get('trop', .12)
    for it in range(170):
        T = KD(np.array(N)); dist, ix = T.query(A); far = dist < (reach if it > 25 else 40); 
        if not far.any(): break
        D = np.zeros((len(N), 3)); np.add.at(D, ix[far], U(A[far] - np.array(N)[ix[far]])); g = np.unique(ix[far]); new = 0
        for i in g:
            if kids[i] > 2 or (N[i][1] < h0 * .82): continue
            v = U(U(D[i]) + UP * trop + R.normal(0, .16, 3)); q = N[i] + v * step
            if T.query(q)[0] < step * .45: continue
            N.append(q); par.append(i); kids[i] += 1; new += 1
        A = A[KD(np.array(N)).query(A)[0] > kill]
        if not new or len(A) < 4 or len(N) > 9000: break
    return np.array(N), np.array(par)
def whorls(R, s):  # pines: one straight stem, rings of limbs, side shoots
    N = [np.array([0., -.25, 0])]; par = [-1]; H = s['H']; st = .25; stem = []
    x = np.zeros(2); v = np.zeros(2)
    while N[-1][1] < H: v = v * .9 + R.normal(0, .006, 2); x = x + v; N.append(np.array([x[0], N[-1][1] + st, x[1]])); par.append(len(N) - 2)
    ns = len(N); y = s['h0']
    def limb(i, d, l, lev):
        n = max(2, int(l / st)); p = i
        for k in range(n):
            d = U(d + UP * (.05 if k > n * .5 else -.02) + R.normal(0, .07, 3)); N.append(N[p] + d * st); par.append(p); p = len(N) - 1
            if lev and k > n * .28 and R.random() < .85: sd = U(np.cross(d, UP)) * R.choice([-1, 1]); limb(p, U(d * .75 + sd * .8 + UP * .12), l * (1 - k / n) * .55 + .35, lev - 1)
    while y < H - .5:
        t = (y - s['h0']) / (H - s['h0']); L = s['rad'] * s['prof'](t); i = min(ns - 1, int((y + .25) / st)); a0 = R.uniform(0, 6.28); m = R.integers(4, 7)
        for k in range(m): a = a0 + k * 6.2832 / m + R.normal(0, .2); limb(i, U(np.array([np.cos(a), .1 + .75 * t, np.sin(a)])), L * R.uniform(.65, 1.1), 1 if L > .7 else 0)
        y += R.uniform(.45, .75)
    return np.array(N), np.array(par)
def wood(R, s, N, par):
    n = len(N); kids = [[] for _ in range(n)]; [kids[p].append(i) for i, p in enumerate(par) if p >= 0]
    for _ in range(2):
        M = N.copy()
        for i in range(1, n):
            if kids[i]: M[i] = N[i] * .5 + N[par[i]] * .25 + N[kids[i]].mean(0) * .25
        N = M
    e = s.get('pipe', 2.35); q = np.zeros(n); order = sorted(range(n), key=lambda i: -i)  # parents always come before children
    tips = np.zeros(n)
    for i in order: q[i] = q[i] or 1; tips[i] = tips[i] or 1; p = par[i]; q[p] += q[i] if p >= 0 else 0; tips[p] += tips[i] if p >= 0 and True else 0
    r = q ** (1 / e); r *= s['trunk'] / r[min(3, n - 1)]; r = np.maximum(r - r.min() * .82, .0035)
    C = []; todo = [(0, None)]
    while todo:
        i, start = todo.pop(); c = [i] if start is None else [start, i]
        while kids[i]: k = sorted(kids[i], key=lambda j: -r[j]); todo += [(j, i) for j in k[1:]]; i = k[0]; c.append(i)
        C.append(c)
    return N, r, C, tips
def thin(P, r, tol):  # drop points that change nothing visible
    keep = [0]; 
    for i in range(1, len(P) - 1):
        a, b = P[keep[-1]], P[i + 1]; d = np.linalg.norm(np.cross(P[i] - a, U(b - a))); 
        if d > tol or np.linalg.norm(P[i] - a) > 1.6 or r[keep[-1]] > r[i] * 1.5: keep.append(i)
    return keep + [len(P) - 1]
def tubes(R, s, N, r, C, budget, rmin, tol, smax):
    V, Q, T, X, I = [], [], [], [], []; tri = 0; H = s['H']; bark = s['bark']; C = sorted(C, key=lambda c: -r[c[1 if len(c) > 1 else 0]] * len(c) ** .5)
    for c in C:
        c = [i for k, i in enumerate(c) if k < 2 or r[i] > rmin]
        if len(c) < 2 or r[c[1]] < rmin: continue
        P = N[c]; rr = r[c].copy(); main = c[0] == 0
        if not main: rr[0] = min(rr[0], rr[1] * 1.15)
        k = thin(P, rr, tol); P, rr = P[k], rr[k]; sd = int(np.clip(round(3 + rr[1] * s.get('sides', 52)), 3, smax)); rep = max(1, round(rr[1] * 6.283 / s.get('btile', .7)))
        if main and smax > 6:  # root flare: extra rings at the foot
            a, b = P[0], P[1]; f = np.array([0., .12, .3, .6]); L = np.linalg.norm(P[-1] - a); P = np.concatenate([[a + (P[np.searchsorted(P[:, 1], a[1] + g + .01)] - a) * 0 + UP * g + U(b - a) * [1, 0, 1] * g for g in f], P[P[:, 1] > .75]]); rr = np.concatenate([rr[0] * np.array([1.75, 1.4, 1.17, 1.05]), rr[len(rr) - (len(P) - 4):]]); rep = max(1, round(s['trunk'] * 6.283 / s.get('btile', .7)))
        if tri + 2 * sd * (len(P) - 1) > budget: continue
        tri += 2 * sd * (len(P) - 1); D = U(np.gradient(P, axis=0)); a = U(np.cross(D[0], [.3, .1, 1.])); L = 0; b0 = sum(len(v) for v in V); ph = R.uniform(0, 6.28, 3); fl = np.clip(1 - rr / .09, 0, 1)
        for j in range(len(P)):
            a = U(a - D[j] * (a @ D[j])); b = np.cross(D[j], a); L += np.linalg.norm(P[j] - P[j - 1]) if j else 0; t = np.arange(sd + 1) / sd * 6.2832; lump = 1 + (.07 * np.sin(2 * t + ph[0] + L * .6) + .05 * np.sin(3 * t + ph[1] - L * .9) + (.16 * np.sin(5 * t + ph[2]) if main and P[j][1] < .25 else 0) * 1.) * (rr[j] > .05)
            o = np.cos(t)[:, None] * a + np.sin(t)[:, None] * b; V.append(P[j] + o * (rr[j] * lump)[:, None]); Q.append(o); T.append(np.c_[t / 6.2832 * rep, np.full(sd + 1, L / s.get('btile', .7))]); X.append(np.tile([int(255 * min(1, P[j][1] / H) * (.25 + .75 * fl[j])), bark, 0, 255], (sd + 1, 1)))
        for j in range(len(P) - 1):
            for k in range(sd): q = b0 + j * (sd + 1) + k; I += [q, q + 1, q + sd + 1, q + 1, q + sd + 2, q + sd + 1]
    V, Q, T, X = map(np.concatenate, (V, Q, T, X)); return V, Q, T, X, np.array(I)
def cards(R, s, N, par, r, tips, num, size, cell, big, bias=.45):
    lim = 9 if big else 5; ok = np.where((tips <= lim) & (N[:, 1] > s['h0'] * .8))[0]; cen = N[ok].mean(0); w = 1 + 2.2 * (tips[ok] <= 3); w = w / w.sum(); ix = ok[R.choice(len(ok), num, p=w, replace=len(ok) < num)]
    if big:  # spread the few big ones evenly
        T = KD(N[ok]); ch = [ok[0]]; d = np.linalg.norm(N[ok] - N[ok[0]], axis=1)
        for _ in range(num - 1): j = int(np.argmax(d * R.uniform(.75, 1, len(ok)))); ch.append(ok[j]); d = np.minimum(d, np.linalg.norm(N[ok] - N[ok[j]], axis=1))
        ix = np.array(ch)
    p = N[ix] + R.normal(0, .05, (num, 3)); br = U(N[ix] - N[np.maximum(par[ix], 0)]); o = U((p - cen) * [1, .8, 1]); u = U(br * .55 + o * .5 + R.normal(0, .42, (num, 3)) + UP * s.get('lift', .1))
    n = U(o * .7 + UP * .55 + R.normal(0, bias, (num, 3))); w = U(np.cross(u, n)); n = np.cross(w, u); sz = size * R.uniform(.72, 1.12, num); p = p - u * sz[:, None] * (.3 if big else .12); c = p + u * sz[:, None] * .5
    T = KD(c); rr = s['rad'] * .42; cnt = np.array([len(T.query_ball_point(c[i] + U(o[i] + UP) * rr, rr)) for i in range(num)]); ao = np.clip(1.12 / (1 + .9 * cnt / max(1, np.percentile(cnt, 80))), .4, 1)
    ce = np.array([CELL[cell[k]] if not big else CLUS[cell[k]] for k in R.integers(0, len(cell), num)]); return p, w, u, n, sz, ce, ao, R.integers(0, 256, num)
def quat(w, u, n):  # card axes -> quaternion
    m = np.stack([w, u, n], -1); t = 1 + m[:, 0, 0] + m[:, 1, 1] + m[:, 2, 2]; from scipy.spatial.transform import Rotation as Ro; return Ro.from_matrix(m).as_quat()
SP = {}
def sp(name, seed, near, mid, **k): SP[name] = dict(k, seed=seed, near=near, mid=mid)
# near = (wood triangles, cards, card size, cells), mid = same for the middle distance
PL, PG = ['plane', 'plane', 'planeG'], ['planeG', 'planeG', 'plane']
sp('plane', 11, (4375, 1750, .92, PL), (230, 300, 2.3, PL), H=15, h0=3.6, rad=5.2, sh=(.42, .55, .6), trunk=.3, bark=0, fork=5.2, att=1300, step=.34, wob=.05, leafr=.024, btile=1.5)
sp('plane2', 24, (4375, 1500, .92, PG), (230, 270, 2.3, PG), H=13.5, h0=3.3, rad=5.4, sh=(.5, .5, .5), trunk=.27, bark=0, fork=3.9, att=1300, step=.33, wob=.08, leafr=.024, btile=1.5)
sp('lime', 31, (3500, 1750, .72, ['lime']), (180, 300, 1.95, ['lime']), H=12, h0=2.5, rad=3.7, sh=(.3, .5, .75), trunk=.2, bark=1, fork=6.5, att=1300, step=.28, wob=.045, leafr=.018, btile=.9)
sp('mulberry', 45, (3375, 1700, .66, ['mulberry']), (180, 270, 1.8, ['mulberry']), H=7.2, h0=2.0, rad=3.7, sh=(.45, .45, .5), trunk=.19, bark=4, fork=2.1, att=1200, step=.23, trop=.02, wob=.12, leafr=.017, btile=.9)
sp('robinia', 52, (4125, 1250, .84, ['robinia']), (220, 200, 2.1, ['robinia']), H=13, h0=4.2, rad=3.9, sh=(.55, .6, .55), trunk=.2, bark=1, fork=5.2, att=1000, step=.32, wob=.07, lean=.08, leafr=.02, btile=.8)
sp('oak', 63, (3750, 1700, .78, ['oak']), (190, 300, 2.1, ['oak']), H=10.5, h0=2.2, rad=4.0, sh=(.45, .5, .5), trunk=.22, bark=4, fork=3.6, att=1300, step=.28, wob=.07, leafr=.019, btile=.9)
sp('oak2', 71, (3750, 1450, .72, ['oak', 'mulberry']), (190, 260, 2.0, ['oak', 'oak', 'mulberry']), H=12, h0=3.4, rad=3.1, sh=(.5, .55, .6), trunk=.17, bark=1, fork=6, att=1200, step=.28, wob=.06, lean=.07, leafr=.018, btile=.9)
sp('fruit', 84, (3125, 1350, .52, ['fruit']), (160, 210, 1.35, ['fruit']), H=4.6, h0=1.2, rad=2.3, sh=(.5, .45, .5), trunk=.1, bark=5, fork=1.3, att=900, step=.16, wob=.12, leafr=.014, btile=.5)
sp('olive', 95, (3375, 1650, .55, ['olive']), (170, 250, 1.6, ['olive']), H=5.8, h0=1.3, rad=2.9, sh=(.5, .45, .5), trunk=.15, bark=4, fork=1.4, att=1000, step=.19, wob=.2, lean=.18, trop=0, leafr=.015, btile=.6)
sp('bare', 102, (6200, 1100, .8, ['bare']), (420, 190, 2.0, ['bare']), H=12.5, h0=3.2, rad=4.2, sh=(.45, .5, .6), trunk=.22, bark=1, fork=4.8, att=1300, step=.28, wob=.09, leafr=.02, btile=.9)
sp('sapling', 113, (1100, 520, .5, ['lime', 'plane']), (130, 80, 1.15, ['lime']), H=4.6, h0=1.9, rad=1.05, sh=(.4, .5, .7), trunk=.036, bark=5, fork=3.4, att=260, step=.17, wob=.03, leafr=.012, sides=120, btile=.4, stakes=1)
PINE = lambda t: (1 - t) ** .75 * (1 - np.exp(-(t + .12) * 9)) + .08
sp('pine', 121, (3600, 2600, .62, ['pine']), (230, 320, 1.6, ['pine']), H=12, h0=2.6, rad=3.0, prof=PINE, trunk=.2, bark=2, leafr=.022, pipe=2.3, btile=.9, grow='w', lift=.45)
sp('pine2', 137, (3300, 2300, .62, ['pine']), (230, 290, 1.6, ['pine']), H=9.5, h0=3.0, rad=3.4, prof=lambda t: (1 - t * t) ** .5 * (.45 + .55 * min(1, t * 4)), trunk=.18, bark=2, leafr=.022, pipe=2.3, btile=.9, grow='w', lift=.45)
sp('cypress', 141, (300, 2500, .95, ['cypress']), (60, 330, 1.75, ['cypress']), H=12, h0=.3, rad=.95, trunk=.15, bark=3, grow='c', btile=.7)
def cyp(R, s, num, size, big):
    t = np.sort(R.random(num)) ** .92; y = .2 + t * (s['H'] - size * .75); pr = np.minimum(1, (t * 9 + .35)) ** .5 * (1 - t ** 2.6) ** .7 * s['rad'] + .06; a = R.uniform(0, 6.2832, num); f = np.sqrt(R.uniform(.12, 1, num)); lob = 1 + .16 * np.sin(a * 3 + y * 1.1) + .1 * np.sin(a * 5 - y * 2.3)
    o = np.stack([np.cos(a), a * 0, np.sin(a)], -1); p = o * (pr * lob * f * (.72 if big else .8))[:, None] + UP * y[:, None]; u = U(UP + o * .22 + R.normal(0, .13, (num, 3))); n = U(o + R.normal(0, .45, (num, 3))); w = U(np.cross(u, n)); n = np.cross(w, u)
    return p, w, u, n, size * R.uniform(.7, 1.1, num) * (1 - .35 * t), np.full(num, CLUS['cypress'] if big else CELL['cypress']), np.clip(.34 + .7 * f ** 2.2, .3, 1), R.integers(0, 256, num)
class Glb:
    def __init__(s): s.b = b''; s.j = dict(asset=dict(version='2.0', generator='green_trees'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], buffers=[{}])
    def acc(s, a, t, norm=False, tgt=34962):
        ct = {'int8': 5120, 'uint8': 5121, 'int16': 5122, 'uint16': 5123, 'float32': 5126}[a.dtype.name]; b = a.tobytes(); s.b += b'\0' * (-len(s.b) % 4); d = dict(buffer=0, byteOffset=len(s.b), byteLength=len(b)); w = a.itemsize * (a.shape[1] if a.ndim > 1 else 1)
        if tgt: d['target'] = tgt
        s.j['bufferViews'].append(d); s.b += b; q = dict(bufferView=len(s.j['bufferViews']) - 1, componentType=ct, count=len(a), type=t)
        if norm: q['normalized'] = True
        if t == 'VEC3': q['min'], q['max'] = a.min(0).tolist(), a.max(0).tolist()
        s.j['accessors'].append(q); return len(s.j['accessors']) - 1
    def mesh(s, name, prim, extras): s.j['meshes'].append(dict(name=name, primitives=[prim], extras=extras)); s.j['nodes'].append(dict(name=name, mesh=len(s.j['meshes']) - 1)); s.j['scenes'][0]['nodes'].append(len(s.j['nodes']) - 1)
    def save(s, f): s.b += b'\0' * (-len(s.b) % 4); s.j['buffers'][0]['byteLength'] = len(s.b); j = json.dumps(s.j, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(s.b)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(s.b), 0x004E4942) + s.b)
G = Glb()
for name, s in SP.items():
    R = np.random.default_rng(s['seed']); g = s.get('grow')
    if g == 'c': y = np.arange(0, s['H'] * .9, .3) - .25; N = np.stack([np.sin(y) * .03, y, np.cos(y * .7) * .03], -1); par = np.arange(len(N)) - 1; r = s['trunk'] * (1 - np.arange(len(N)) / len(N)) + .01; C = [list(range(len(N)))]; tips = r
    else: N, par = whorls(R, s) if g == 'w' else colonise(R, s); N, r, C, tips = wood(R, s, N, par)
    rec = {}; print(name, len(N), r[:4].round(3), np.percentile(r, [10, 50, 90]).round(4))
    for lod, (nt, nc, sz, ce) in (('near', s['near']), ('mid', s['mid']), ('dark', (90, max(60, s['mid'][1] * 2 // 5), s['mid'][2] * 1.12, s['mid'][3]))):
        V, Q, T, X, I = tubes(R, s, N, r, C, nt, .007 if lod == 'near' else .02, .02 if lod == 'near' else .12, 12 if lod == 'near' else 5 if lod == 'mid' else 3)
        if s.get('stakes'):
            for sx in (-.32, .32):  # two round stakes and their ties
                for a, b, rr in (((sx, -.2, 0), (sx, 1.75, 0), .028), ((sx, 1.55, 0), (0, 1.5, 0), .012)):
                    a, b = np.array(a), np.array(b); d = U(b - a); u = U(np.cross(d, [.2, .1, 1])); v = np.cross(d, u); k = 6 if lod == 'near' else 3; t = np.arange(k + 1) / k * 6.2832; o = np.cos(t)[:, None] * u + np.sin(t)[:, None] * v; b0 = len(V)
                    V = np.concatenate([V, a + o * rr, b + o * rr]); Q = np.concatenate([Q, o, o]); T = np.concatenate([T, np.c_[t / 6.28 * .3, t * 0], np.c_[t / 6.28 * .3, t * 0 + 2.4]]); X = np.concatenate([X, np.tile([0, 5, 0, 255], (2 * k + 2, 1))]); I = np.concatenate([I, np.array([[b0 + i, b0 + i + 1, b0 + k + 1 + i, b0 + i + 1, b0 + k + 2 + i, b0 + k + 1 + i] for i in range(k)]).ravel()])
        p, w, u, n, size, ce, ao, rnd = cyp(R, s, nc, sz, lod != 'near') if g == 'c' else cards(R, s, N, par, r, tips, nc, sz, ce, lod != 'near')
        M = float(max(np.abs(V).max(), np.abs(p).max()) * 1.001); i16 = lambda v: np.round(v * 32767).astype(np.int16); ex = dict(m=M, H=s['H'], c=[float(v) for v in np.r_[p.mean(0)]], s=float(size.max()))
        G.mesh(f'{name}_{lod}_w', dict(attributes=dict(POSITION=G.acc(i16(V / M), 'VEC3', True), NORMAL=G.acc(np.round(Q * 127).astype(np.int8), 'VEC3', True), TEXCOORD_0=G.acc(i16(T / 64), 'VEC2', True), _X=G.acc(X.astype(np.uint8), 'VEC4', False)), indices=G.acc(I.astype(np.uint16), 'SCALAR', tgt=34963)), ex)
        G.mesh(f'{name}_{lod}_l', dict(mode=0, attributes=dict(POSITION=G.acc(i16(p / M), 'VEC3', True), _Q=G.acc(i16(quat(w, u, n)), 'VEC4', True), _S=G.acc(np.stack([size / size.max() * 255, ce, ao * 255, rnd], -1).astype(np.uint8), 'VEC4', False))), ex); rec[lod] = len(I) // 3 + nc * 2
    print(name, len(N), 'nodes', rec, 'trunk r', r[min(3, len(r) - 1)].round(3), 'top', N[:, 1].max().round(1))
G.save(OUT); print(os.path.getsize(OUT) // 1024, 'KB')
