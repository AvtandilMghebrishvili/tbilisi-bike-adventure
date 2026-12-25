"""Animals, step 4: birds. Thins the CC BY models, lays spread wings flat so that the shader can beat them, repaints hooded crow and magpie by place on the body -> out/birds.npz, out/bird_<layer>.png"""
import sys, numpy as np, bpy
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
sys.path.insert(0, __file__.rsplit('/', 1)[0]); from animals_mesh import Glb, OUT, thin
import animals_paint as AP; sm = AP.sm; out = {}; LAY = ['pigeonF', 'gullF', 'crowF', 'pigeonG', 'crowG', 'magpieG', 'magpieF']
def load(f):
    g = Glb(f); W = g.world(); L = []; o = 0
    for i, n in enumerate(g.j['nodes']):
        if 'mesh' not in n: continue
        for p in g.j['meshes'][n['mesh']]['primitives']: a = p['attributes']; M = W[i]; P = g.acc(a['POSITION']) @ M[:3, :3].T + M[:3, 3]; N = g.acc(a['NORMAL']) @ M[:3, :3].T; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); F = g.acc(p['indices']).reshape(-1, 3).astype(int) + o; o += len(P); L.append((P, N, g.acc(a['TEXCOORD_0']) % 1, F, np.full(len(P), p['material'])))
    r = [np.concatenate(q) for q in zip(*L)]; P, N, U, F, K = r; fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); bad = (fn * N[F].mean(1)).sum(1) < 0; F[bad] = F[bad][:, ::-1]; return g, P, N, U, F, K
def low(P, N, U, F, n, wing, keep=None):
    """collapse with seams closed; top and underside of a wing stay two sheets, each seen from its own side"""
    k = np.concatenate([np.round(P / np.ptp(P) * 40000), np.where(wing, np.sign(N[:, 1]), 0)[:, None]], 1).astype(int); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); G = inv[F]; ok = (G[:, 0] != G[:, 1]) & (G[:, 1] != G[:, 2]) & (G[:, 0] != G[:, 2]); G, Fu = G[ok], F[ok]; bpy.ops.wm.read_factory_settings(use_empty=True); m = bpy.data.meshes.new('m'); m.from_pydata(P[i].tolist(), [], G.tolist()); uv = m.uv_layers.new(name='uv')
    if len(m.polygons) == len(G): uv.data.foreach_set('uv', U[Fu].astype(np.float32).ravel())
    o = bpy.data.objects.new('m', m); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True); src = m.copy(); r = n / len(G)
    if r < 1:
        for _ in range(5):
            o.data = src.copy(); o.modifiers.clear(); o.vertex_groups.clear(); thin(o, min(r, 1), None if keep is None else keep[i]); q = len(o.data.polygons)
            if q <= n * 1.01: break
            r *= n / q * .99
    m = o.data; L = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', L); V = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', V); V = V.reshape(-1, 3); T = np.empty(len(L) * 2, np.float32); m.uv_layers.active.data.foreach_get('uv', T); T = T.reshape(-1, 2); kk = np.concatenate([L[:, None], np.round(T * 4096).astype(int)], 1); _, a, b = np.unique(kk, axis=0, return_index=True, return_inverse=True); Fx = b.ravel().reshape(-1, 3); Px = V[L[a]]; fn = np.cross(Px[Fx[:, 1]] - Px[Fx[:, 0]], Px[Fx[:, 2]] - Px[Fx[:, 0]]); nn = np.zeros((len(V), 3)); [np.add.at(nn, L[a][Fx[:, q]], fn) for q in range(3)]; nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-12); return Px, nn[L[a]], T[a], Fx
def picture(g, i, fill=(.4, .4, .4)):
    im = g.img(i).convert('RGBA').resize((1024, 1024)); A = np.asarray(im, np.float32) / 255; return A[..., :3], A[..., 3]
def save(n, C, A=None, tone=1.):
    """grow the colours over the edges of the islands, keep the feather tips cut out"""
    C = np.clip(C * tone, 0, 1)
    if A is not None: j = distance_transform_edt(A < .5, return_distances=False, return_indices=True); C = C[j[0], j[1]]
    Image.fromarray((C * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(f'{OUT}bird_{n}.png')
def place(P, U, F): AP.S = 1024; M, K = AP.raster(U, F, P.astype(np.float32)); j = distance_transform_edt(~K, return_distances=False, return_indices=True); return M[j[0], j[1]]
def flat(P, N, h, y0, ang, lo=.012):
    """rotate the wings about the shoulder until they lie level"""
    P, N = P.copy(), N.copy(); s = np.sign(P[:, 0]); w = np.clip((abs(P[:, 0]) - h + lo) / lo / 2, 0, 1) * (P[:, 1] > y0 - .03); a = -ang * w; dx, dy = abs(P[:, 0]) - h, P[:, 1] - y0; c, q = np.cos(a), np.sin(a); P[:, 0] = np.where(w > 0, s * (h + dx * c - dy * q), P[:, 0]); P[:, 1] = np.where(w > 0, y0 + dx * q + dy * c, P[:, 1]); nx = N[:, 0] * s; N[:, 0], N[:, 1] = s * (nx * c - N[:, 1] * q), nx * q + N[:, 1] * c; return P, N, w
def far(P, U, w, h, n0):
    """a spindle, a tail and two-jointed wings in some 30 triangles, coloured by the same picture"""
    V, T, F, K = [], [], [], []; body = w < .1; tr = cKDTree(P); wg = w > .9
    def v(p, k): i = tr.query(p)[1]; V.append(p); T.append(U[i]); K.append(k); return len(V) - 1
    B = P[body]; z0, z1 = B[:, 2].min(), B[:, 2].max(); L = z1 - z0; nose = v(np.array([0, B[B[:, 2] > z1 - .01 * L][:, 1].mean(), z1]), 0)
    def ring(z): S = B[abs(B[:, 2] - z) < .06 * L]; S = S[S[:, 1] > np.percentile(S[:, 1], 12)]; y0, y1, x = S[:, 1].min(), S[:, 1].max(), min(abs(S[:, 0]).max(), h * 1.6); return [v(np.array(q), 0) for q in ([0, y1, z], [x, (y0 + y1) / 2, z], [0, y0, z], [-x, (y0 + y1) / 2, z])]
    a, b = ring(z0 + .72 * L), ring(z0 + .36 * L); t = B[B[:, 2] < z0 + .04 * L]; ty = t[:, 1].mean(); tx = max(abs(t[:, 0]).max(), .1 * L); tl = [v(np.array([tx * .9, ty, z0]), 0), v(np.array([-tx * .9, ty, z0]), 0)]
    for i in range(4): j = (i + 1) % 4; F += [[nose, a[i], a[j]], [a[i], b[i], b[j]], [a[i], b[j], a[j]]]
    F += [[b[0], tl[0], tl[1]], [b[0], b[1], tl[0]], [b[0], tl[1], b[3]], [b[2], tl[1], tl[0]], [b[2], tl[0], b[1]], [b[2], b[3], tl[1]]]
    X = abs(P[wg][:, 0]); sp = X.max()
    for s in (1, -1):
        st = []
        for u in (h * .6, h + (sp - h) * .45, sp * .985):
            S = P[wg & (np.sign(P[:, 0]) == s) & (abs(abs(P[:, 0]) - max(u, h * 1.1)) < sp * .05)]; m = u > sp * .9; zl, zt = S[:, 2].max(), S[:, 2].min(); y = np.median(S[:, 1]); zm = (zl + zt) / 2; zl, zt = (zm + .02 * sp, zm - .02 * sp) if m else (zl, zt); st.append([np.array([s * u, y, zl]), np.array([s * u, y, zt])])
        for up in (1, -1):
            q = [[v(p + [0, .004 * up * L, 0], 1) for p in e] for e in st]
            for i in (0, 1): f = [[q[i][0], q[i][1], q[i + 1][1]], [q[i][0], q[i + 1][1], q[i + 1][0]]]; F += [x if s * up > 0 else x[::-1] for x in f]
    V, F = np.array(V), np.array(F); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); c = V[F].mean(1) - [0, B[:, 1].mean(), 0]; body_f = np.array(K)[F].max(1) == 0; flip = body_f & ((fn * (c * [1, 1, .05])).sum(1) < 0); F[flip] = F[flip][:, ::-1]; fn[flip] *= -1
    wf = ~body_f; N = np.zeros_like(V); [np.add.at(N, F[:, q], fn) for q in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); return V, N, np.array(T), F, np.array(K, float)
def flyer(name, f, S, h, y0, ang, n, wrist, tex=0, paint=None, legs=.075, shape=None):
    g, P, N, U, F, K = load(f); C, A = picture(g, tex); q = C[np.clip((U[:, 1] * 1023).astype(int), 0, 1023), np.clip((U[:, 0] * 1023).astype(int), 0, 1023)]; legv = (P[:, 1] < legs) & (abs(P[:, 0]) < .06) & (P[:, 2] < .05) & (q[:, 0] > 1.22 * q[:, 1])
    P0 = P.copy(); P, N, w = flat(P, N, h, y0, ang); P[:, 1] -= y0; b = (w < .1) & ~legv; e = P[b][:, 1:]; e = e - e.mean(0); vv = np.linalg.eigh(e.T @ e)[1][:, 1]; vv = vv * np.sign(vv[1]); tilt = np.arctan2(vv[0], vv[1]) * .62; print(name, 'legs', legv.sum(), 'body tilt', tilt.round(3)); c, s = np.cos(tilt * (1 - w)), np.sin(tilt * (1 - w)); y, z = P[:, 1].copy(), P[:, 2].copy(); P[:, 1] = y * c - z * s; P[:, 2] = y * s + z * c; y, z = N[:, 1].copy(), N[:, 2].copy(); N[:, 1] = y * c - z * s; N[:, 2] = y * s + z * c
    if shape: P = shape(P, w)
    keepF = ~legv[F].any(1); F = F[keepF]; u = np.unique(F); mp = np.zeros(len(P), int); mp[u] = np.arange(len(u)); P, N, U, w, P0 = P[u], N[u], U[u], w[u], P0[u]; F = mp[F]; P = P * S; save(name, paint(C, place(P0, U, F), A) if paint else C, A); Q = low(P, N, U, F, n, w > .5); kw = np.clip((abs(Q[0][:, 0]) - h * S * .8) / (h * S * .4), 0, 1) * (cKDTree(P).query(Q[0])[1] >= 0); wn = w[cKDTree(P).query(Q[0])[1]]; fr = far(P, U, w, h * S, n)
    out[name] = (Q[0], Q[1], Q[2], Q[3], np.stack([np.minimum(wn, 1), 0 * wn], 1)); out[name + 'Far'] = (*fr[:4], np.stack([fr[4], 0 * fr[4]], 1)); sp = abs(P[:, 0]).max(); out[name + 'H'] = [h * S, h * S + (sp - h * S) * wrist, sp]; print(name, len(Q[3]), 'far', len(fr[3]), 'span', 2 * sp, 'length', np.ptp(P[:, 2]))
def walker(name, f, S, n, feet, hip, headz, tex, paint=None, shape=None, eyes=None, pitch=0):
    g, P, N, U, F, K = load(f); C, A = picture(g, tex); P = P.astype(float)
    if eyes is not None: # small parts with a picture of their own take one dark spot of the main picture
        e = K == eyes[0]; U = U.copy(); U[e] = np.array(eyes[1]) + (U[e] - .5) * .02
    P0 = P.copy(); P[:, 1] -= feet; lg = feet_mask(P, hip)
    if pitch: c, s = np.cos(pitch), np.sin(pitch); z, y = P[:, 2].copy(), P[:, 1] - hip[0]; P[:, 1] = np.where(lg, P[:, 1], hip[0] + y * c - z * s); P[:, 2] = np.where(lg, z, y * s + z * c)
    if shape: P = shape(P)
    P *= S; save(name, paint(C, place(P0, U, F), A) if paint else C, A if A.min() < .5 else None); Q = low(P, N, U, F, n, np.zeros(len(P), bool), sm(headz * S * .8, headz * S * 1.2, P[:, 2]) * .6 + lg * .3); lg2 = feet_mask(Q[0] / S, hip); hd = sm(headz * S * .55, headz * S * 1.25, Q[0][:, 2] + (Q[0][:, 1] - hip[0] * S) * .5) * ~lg2
    out[name] = (Q[0], Q[1], Q[2], Q[3], np.stack([hd, np.where(lg2, np.sign(Q[0][:, 0]), 0)], 1)); Z = low(P, N, U, F, 130, np.zeros(len(P), bool), np.full(len(P), .5) - lg * .4); l3 = feet_mask(Z[0] / S, hip); out[name + 'Far'] = (*Z, np.stack([sm(headz * S * .55, headz * S * 1.25, Z[0][:, 2] + (Z[0][:, 1] - hip[0] * S) * .5) * ~l3, np.where(l3, np.sign(Z[0][:, 0]), 0)], 1)); out[name + 'H'] = [hip[0] * S, hip[1] * S, 0]; print(name, len(Q[3]), 'size', np.ptp(Q[0], axis=0).round(3), 'lowest', Q[0][:, 1].min().round(3), 'legs', lg2.sum())
feet_mask = lambda P, hip: (P[:, 1] < hip[0]) & (abs(P[:, 2] - hip[1]) < hip[2])
def crowpaint(C, X, A):
    l = C.mean(2, keepdims=True); l = l / max(l[A > .5].mean(), .01); x, y, z = X[..., 0], X[..., 1], X[..., 2]; black = np.array([.052, .052, .062]) * (.55 + .5 * l); grey = np.array([.50, .485, .465]) * (.55 + .45 * np.clip(l, 0, 1.6)); w = (abs(x) > .045) | (z < -.062) | (z > .062) | ((z > .035) & (y < .125)); return np.where(w[..., None], black, grey)
def crowG(C, X, A):
    l = C.mean(2, keepdims=True); l = np.clip(l / np.median(l), .3, 2.2); x, y, z = X[..., 0], X[..., 1], X[..., 2]; v, u = np.mgrid[0:1024, 0:1024] / 1024; wing = (u < .63) & (v < .66); nz = AP.fbm(X.reshape(-1, 3), 9, 2).reshape(x.shape); grey = np.where(wing, (z > .22 + .5 * (abs(x) - .12) + (nz - .5) * .15) & (z < .52), True) & (z < .50 + (nz - .5) * .1) & (y > -.36) & ~((z > .34) & (y < .14) & (abs(x) < .13)) & (z > -.55); b = np.array([.055, .055, .066]) * (.4 + .6 * l); g = np.array([.50, .485, .465]) * (.62 + .38 * l); return np.where(grey[..., None], g, b)
def magpie(C, X, A):
    l = C.mean(2, keepdims=True); l = np.clip(l / np.median(l[A > .5] if A.min() < .5 else l), .4, 1.7); x, y, z = X[..., 0], X[..., 1], X[..., 2]; belly = (y < .088) & (y > .035) & (z > -.055) & (z < .030); scap = (abs(x) > .024) & (y > .085) & (y < .122) & (z > -.012) & (z < .030); b = np.array([.045, .047, .058]) * l; wing = (z < -.01) & ~belly; b = np.where((wing & (z > -.09))[..., None], np.array([.04, .075, .16]) * l, b); b = np.where((z < -.09)[..., None], np.array([.03, .075, .07]) * l, b); return np.where((belly | scap)[..., None], np.array([.80, .79, .76]) * (.7 + .3 * l), b)
def magF(C, X, A):
    l = C.mean(2, keepdims=True); l = l / max(l[A > .5].mean(), .01); x, y, z = abs(X[..., 0]), X[..., 1], X[..., 2]; b = np.array([.05, .055, .075]) * (.5 + .5 * l); white = ((x > .165) & (z > -.05) & (z < .035)) | ((x < .06) & (x > .03) & (z > .0)) | ((x < .045) & (y < .10) & (z < .05) & (z > -.06)); return np.where(white[..., None], np.array([.80, .79, .77]) * (.6 + .35 * l), b)
flyer('pigeonF', '8cdbd889', 1.12, .024, .135, .60, 780, .46)
flyer('gullF', '4eb62e5c', 2.45, .022, .128, .70, 780, .44)
flyer('crowF', '8cdbd889', 1.55, .024, .135, .60, 780, .46, paint=crowpaint, shape=lambda P, w: P * np.where(P[:, 2:] > .07, [1, 1, 1.12], [1, 1, 1]) * np.where(w[:, None] > .5, [1.06, 1, 1.12], [1.0, 1, 1]))
flyer('magpieF', '8cdbd889', .95, .024, .135, .60, 700, .46, paint=magF, shape=lambda P, w: np.where(w[:, None] > .5, P * [.95, 1, 1], np.stack([P[:, 0], P[:, 1], np.where(P[:, 2] < -.05, -.05 + (P[:, 2] + .05) * 2.9, P[:, 2])], 1)))
g, P, *_ = load('901d1a2e'); zz = P[:, 2]; print('feet', P[(zz > -2)][:, 1].min())
walker('pigeonG', '901d1a2e', .0232, 790, P[zz > -2][:, 1].min(), (3.0, .2, 3.0), 3.4, 1, eyes=(0, (.5, .03)), pitch=.22, paint=lambda C, X, A: (C * .55 + C.mean(2, keepdims=True) * .45) * .86)
walker('crowG', '45a169ef', .235, 790, -.606, (.33, .25, .45), .45, 0, paint=crowG, shape=lambda P: np.where((P[:, 2] > .40)[:, None], np.array([0, P[(P[:, 2] > .36) & (P[:, 2] < .46)][:, 1].mean(), .40]) + (P - [0, P[(P[:, 2] > .36) & (P[:, 2] < .46)][:, 1].mean(), .40]) * np.stack([np.interp(P[:, 2], [.40, .52], [1, .84])] * 2 + [np.full(len(P), .86)], 1), P))
walker('magpieG', '6233ad12', 1.12, 790, 0., (.05, .02, .05), .045, 0, paint=magpie, shape=lambda P: np.stack([P[:, 0], P[:, 1] + np.where(P[:, 2] < -.06, (-.06 - P[:, 2]) * .35, 0), np.where(P[:, 2] < -.06, -.06 + (P[:, 2] + .06) * 1.75, P[:, 2])], 1))
np.savez_compressed(OUT + 'birds.npz', **{f'{k}_{i}': np.asarray(a) for k, v in out.items() for i, a in enumerate(v if isinstance(v, tuple) else (v,))})
