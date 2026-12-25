"""Garments made for other bodies -> ours: find the arm pose and size they were made for, bind to a neutral body in that pose, carry over to any body"""
import numpy as np, json
import people_mh as M
from people_build import *
from scipy.spatial import cKDTree
def rot(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def spread(V, J, th, bend=0.):
    """body with its arms straight, th below the horizontal -> 4x4 per joint (rest -> that pose)"""
    X = np.tile(np.eye(4), (22, 1, 1))
    for s, g in (('l', 1), ('r', -1)):
        a, b, c = J[f'joint-{s}-shoulder'], J[f'joint-{s}-elbow'], J[f'joint-{s}-hand']; d = np.array([g * math.cos(th), -math.sin(th), 0]); R1 = rot(b - a, d); R2 = rot(c - b, d + [0, 0, bend]); e = a + R1 @ (b - a); k = JOINTS.index('upperarm_' + s)
        X[k][:3, :3] = R1; X[k][:3, 3] = a - R1 @ a
        for q in (k + 1, k + 2): X[q][:3, :3] = R2; X[q][:3, 3] = e - R2 @ b
    return X
def lbs(X, W, P): T = np.einsum('ij,jkl->ikl', W, X); return np.einsum('ikl,il->ik', T[:, :3, :3], P) + T[:, :3, 3], T
_R = {}
def ref(sex):
    if sex not in _R: V = M.shape(gender=sex, age=.5, prop=.6); _R[sex] = (V, M.joints(V))
    return _R[sex]
def smooth(x, E, n, k=.5):
    a, b = E[:, 0], E[:, 1]; deg = np.bincount(np.r_[a, b], minlength=len(x))[:, None]
    for _ in range(n): s = np.zeros_like(x); np.add.at(s, a, x[b]); np.add.at(s, b, x[a]); x = x + (s / np.maximum(deg, 1) - x) * k
    return x
def sleeves(cs, J):
    """scanned sleeves were straight, arms are not: every ring of the sleeve moves so that the arm runs through its middle"""
    for s, a in (('l', 7), ('r', 11)):
        p, e, h = (J[f'joint-{s}-{k}'] for k in ('shoulder', 'elbow', 'hand')); u = (e - p) / np.linalg.norm(e - p); v = (h - e) / np.linalg.norm(h - e); la = np.linalg.norm(e - p); lb = np.linalg.norm(h - e)
        def at(P):
            t = np.where((P - e) @ (u + v) < 0, la + np.minimum((P - e) @ u, 0), la + np.maximum((P - e) @ v, 0)); return t, np.where((t < la)[:, None], p + np.outer(t, u), e + np.outer(t - la, v))
        big = max(cs, key=lambda c: len(c['P'])); m = big['W'][:, a:a + 3].sum(1) > .6; P = big['P'][m]
        if len(P) < 60: continue
        t, ax = at(P); d = P - ax; b = np.arange(la * .3, la + lb + .8, .25); o = []; ok = []
        for x in b:
            q = d[np.abs(t - x) < .3]; ok.append(len(q) > 8); o.append((np.percentile(q, 4, 0) + np.percentile(q, 96, 0)) / 2 if len(q) > 8 else [0, 0, 0])
        ok = np.array(ok); o = np.array(o, float)[ok]; b = b[ok]
        for _ in range(3): o[1:-1] = (o[:-2] + o[1:-1] * 2 + o[2:]) / 4
        print('  sleeve', s, 'was off by', np.round(np.linalg.norm(o, axis=1), 2).tolist())
        for c in cs:
            t, _ = at(c['P']); w = c['W'][:, a:a + 3].sum(1); k = np.clip((t - la * .55) / (la * .6), 0, 1); k = k * k * (3 - 2 * k) * np.clip(w * 2 - .6, 0, 1); c['P'] = c['P'] - np.stack([np.interp(t, b, o[:, i]) for i in range(3)], 1) * k[:, None]
def garment(name, V, region, sex=1, parts=None, scale=1., ty=0, tz=0, wide=1., th=None, gray=1, rough=.8, metal=(), adj=None, reach=.6, size=1., drop=(), arm=1., split=None):
    """-> list of parts, fitted on body V. ty/tz/wide in decimetres / factors after the automatic fit; reach = how far past the wrist the cuffs go"""
    z = np.load(A + f'/obj/{name}.npz'); R, J = ref(sex); W = weights()[0][:13380]; n = int(z['n']); Pa = [z[f'P{i}'] for i in range(n)]; keep = [i for i in range(n) if i not in drop]
    A0 = np.concatenate([Pa[i][np.unique(z[f'F{i}'])] for i in keep]); xm = np.percentile(np.abs(A0[:, 0]), 99.6); cx = (A0[:, 0].max() + A0[:, 0].min()) / 2; A0 = A0 - [cx, 0, 0]
    sl = A0[(np.abs(A0[:, 0]) > .6 * xm) & (np.abs(A0[:, 0]) < .93 * xm)]
    if th is None:
        b = np.linspace(.6, .93, 9) * xm; mid = [[(x0 + x1) / 2, (q[:, 1].max() + q[:, 1].min()) / 2] for x0, x1 in zip(b, b[1:]) for q in [sl[(np.abs(sl[:, 0]) >= x0) & (np.abs(sl[:, 0]) < x1)]] if len(q) > 3]; k, c = np.polyfit(*np.array(mid).T, 1); th = -math.atan(k)
    else: k = -math.tan(th); c = np.mean(sl[:, 1] - k * np.abs(sl[:, 0]))
    a, e, h = J['joint-l-shoulder'], J['joint-l-elbow'], J['joint-l-hand']; L = np.linalg.norm(e - a) + np.linalg.norm(h - e) + reach; s = (a[0] + L * math.cos(th)) / xm * scale; y0 = a[1] - (k * a[0] + c * s); X = spread(R, J, th); B, _ = lbs(X, W, R[:13380])
    ch = A0[(np.abs(A0[:, 0]) < .25 * xm)]; yb = a[1] - 1.5; zg = ch[np.abs(ch[:, 1] * s + y0 - yb) < .6][:, 2] * s; bz = B[(np.abs(B[:, 0]) < 1.2) & (np.abs(B[:, 1] - yb) < .6)][:, 2]; z0 = (bz.max() + bz.min()) / 2 - (zg.max() + zg.min()) / 2
    print(name, 'arm', round(math.degrees(th)), 'scale', round(s, 3), 'dy', round(y0, 2)); use = np.where(W[:, [JOINTS.index('head')]].sum(1) < .5)[0]; T = cKDTree(B[use]); out = []
    for i in keep:
        P, F, Lp, U = Pa[i], z[f'F{i}'], z[f'L{i}'], z[f'U{i}']; P = (P - [cx, 0, 0]) * s * [wide, 1, 1] + [0, y0 + ty, z0 + tz]
        if size != 1: mid = np.array([0, a[1], 0]); P = (P - mid) * [1, size, 1] + mid
        q, inv = np.unique(np.round(P, 4), axis=0, return_inverse=True); inv = inv.ravel(); f = inv[F]; f0 = f; good = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); F, Lp, f = F[good], Lp[good], f[good]; E = np.unique(np.sort(np.concatenate([f[:, :2], f[:, 1:], f[:, ::2]]), 1), axis=0)
        d, idx = T.query(q, 20); idx = use[idx]; w = np.exp(-(d ** 2 - d[:, :1] ** 2) / (2 * .35 ** 2)); w /= w.sum(1, keepdims=True); Wg = np.einsum('ij,ijk->ik', w, W[idx]); Wg = smooth(Wg, E, 6); Wg /= Wg.sum(1, keepdims=True); _, Tm = lbs(X, Wg, q); r = np.linalg.solve(Tm[:, :3, :3], (q - Tm[:, :3, 3])[..., None])[..., 0]
        dv = np.einsum('ij,ijk->ik', w, (V[:13380] - R[:13380])[idx]); r = r + smooth(dv, E, 25)
        # linings go: of two sheets back to back the one that faces the body is never needed
        T3 = BVHTree.FromPolygons([tuple(x) for x in r], [tuple(int(y) for y in x) for x in f]); mc = r[f].mean(1); nn = np.cross(r[f[:, 1]] - r[f[:, 0]], r[f[:, 2]] - r[f[:, 0]]); nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); near = V[:13380][T2.query(mc)[1]] if (T2 := cKDTree(V[:13380])) else 0; inw = np.einsum('ij,ij->i', nn, mc - near) < 0; kp = np.ones(len(f), bool)
        for m in np.where(inw)[0]:
            h = T3.ray_cast(Vector(mc[m] - nn[m] * .004), Vector(-nn[m]), .45)
            if h[0] is not None and not inw[h[2]] and np.dot(np.array(h[1]), nn[m]) < -.3: kp[m] = False
        if i not in metal: f, Lp = f[kp], Lp[kp]
        uv = [tuple(np.round(U[l], 5)) for l in Lp.ravel()]; key = {}; vi = []; ui = []; nf = np.zeros(Lp.size, int)
        for m, (v, u) in enumerate(zip(f.ravel(), uv)):
            if (v, u) not in key: key[v, u] = len(vi); vi.append(v); ui.append(u)
            nf[m] = key[v, u]
        vi = np.array(vi); D = A + f'/obj/{name}/'; g = tuple(parts[i] if parts else (0, 2)); t = img(D + f'Image_{g[0]}.png'); nm = img(D + f'Image_{g[1]}.png', 'RGB')
        out.append(dict(name=f'{name}{i}', P=r[vi], src=vi, U=np.array(ui), W=Wg[vi], F=nf.reshape(-1, 3), tex=t, nrm=nm, region=FIX if i in metal else (split or {}).get(i, region), rough=.35 if i in metal else rough, scale=1., alpha=False, gray=None if i in metal else gray, two=False, dele=set()))
    sleeves(out, M.joints(V))
    # parts that share a picture become one
    res = []
    for c in out:
        m = [x for x in res if x['region'] == c['region'] and parts is None]
        if m: x = m[0]; o, so = len(x['P']), x['src'].max() + 1; x['F'] = np.concatenate([x['F'], c['F'] + o]); x['src'] = np.concatenate([x['src'], c['src'] + so]); [x.__setitem__(k, np.concatenate([x[k], c[k]])) for k in ('P', 'U', 'W')]
        else: res.append(c)
    if adj: [adj(c) for c in res]
    return res
