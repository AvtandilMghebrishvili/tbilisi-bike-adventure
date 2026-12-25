# The bronze of Shota Rustaveli, modelled as a distance field (smooth unions, folds), turned into a mesh and thinned out.
# /home/user/assets/v/bin/python tools/lm_rust_poet.py -> site/models/lm-rust-poet.bin   (y up, 4.7 m tall, faces +z)
import numpy as np, bpy, os
s = .0175; X = np.arange(-1.35, 1.35, s, 'f4'); Y = np.arange(-.06, 4.95, s, 'f4'); Z = np.arange(-1.0, 1.05, s, 'f4'); x, y, z = np.meshgrid(X, Y, Z, indexing='ij')
smin = lambda a, b, k: np.minimum(a, b) - np.maximum(k - np.abs(a - b), 0) ** 2 / (4 * k); smax = lambda a, b, k: -smin(-a, -b, k)
def cap(a, b, ra, rb=None):
    rb = ra if rb is None else rb; a = np.array(a, 'f4'); d = np.array(b, 'f4') - a; t = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d @ d), 0, 1); return np.sqrt((x - a[0] - d[0] * t) ** 2 + (y - a[1] - d[1] * t) ** 2 + (z - a[2] - d[2] * t) ** 2) - (ra + (rb - ra) * t), t
def ell(c, r): q = np.sqrt(((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / r[1]) ** 2 + ((z - c[2]) / r[2]) ** 2); return (q - 1) * min(r)
cur = lambda P: [np.interp(y, [p[0] for p in P], [p[i] for p in P]).astype('f4') for i in range(1, len(P[0]))]
def body(P, folds=None, dep=None):
    cx, cz, a, b = cur(P); u, v = (x - cx) / a, (z - cz) / b; q = np.sqrt(u * u + v * v); f = (q - 1) * np.minimum(a, b)
    if folds: th = np.arctan2(u, v); f = f + folds(th, q)
    return f
sharp = lambda w: (1 - np.abs(np.sin(w))) ** 1.6      # narrow ridges, wide hollows
low = np.clip((2.75 - y) / 2.6, 0, 1)
wob = .22 * np.sin(y * 1.7) + .12 * np.sin(y * 3.9 + 1)
robe = body([(0, .02, .04, .66, .54), (.5, .02, .03, .60, .49), (1.5, .03, .02, .53, .42), (2.35, .03, 0, .47, .34), (2.6, .02, 0, .455, .32), (3.0, 0, .02, .53, .37), (3.4, 0, 0, .56, .34), (3.62, 0, -.02, .42, .26), (3.75, 0, -.02, .2, .19)], lambda t, q: -.085 * low ** .8 * (sharp(t * 4.5 + wob) - .4) - .03 * low * sharp(t * 10.5 + 1 - wob * 2))
robe = smax(smax(robe, -y, .02), y - 3.78, .03)
bone = np.abs(np.sin(6.5 * (y + .55 * np.abs(x)) + 2 * x)) # drag folds above the belt
robe = robe + .012 * np.clip((y - 2.6) * 3, 0, 1) * np.clip((3.4 - y) * 3, 0, 1) * bone
belt = np.maximum(body([(2, .03, 0, .50, .37), (3, .03, 0, .50, .37)]), np.abs(y - 2.52 - .04 * np.sin(x * 3)) - .055); f = smin(robe, belt, .015); f = smin(f, ell((.05, 2.51, .37), (.085, .085, .05)), .01)
f = smin(f, cap((.16, 2.48, .36), (.20, 1.75, .44), .035, .05)[0], .03)         # hanging end of the belt
# cloak: over the shoulders and down the back, open in front
cl = body([(0, 0, -.16, .90, .60), (.8, 0, -.15, .84, .56), (2, 0, -.11, .75, .48), (2.9, 0, -.07, .69, .42), (3.35, 0, -.05, .63, .37), (3.6, 0, -.04, .47, .30), (3.78, 0, -.04, .27, .23)], lambda t, q: -.085 * low ** .7 * (sharp(t * 5 + .7 + wob * 1.4) - .4) - .025 * sharp(t * 12 + wob * 3) * low)
cl = smax(smax(cl, -y, .02), y - 3.76, .03); half = np.interp(y, [0, 1, 2.4, 3.3, 3.75], [.56, .52, .42, .27, .12]).astype('f4') + .03 * np.sin(y * 5); gap = np.maximum(np.abs(x - .02) - half, -(z - .02)); cl = smax(cl, -gap, .05); f = smin(f, cl, .035)
f = smin(f, np.maximum(body([(3.4, 0, -.03, .60, .385), (3.62, 0, -.03, .47, .31), (3.82, 0, -.04, .23, .215)]), np.abs(y - 3.62 - .10 * (z < 0)) - .16) - .01 * np.sin(np.arctan2(x, z) * 40) * .5, .03)  # fur collar
# arms: the right holds the book at the breast, the left rests on the cloak
def sleeve(a, b, ra, rb, n, ph): d, t = cap(a, b, ra, rb); return d - .030 * (sharp(t * n * .62 + ph + 5 * x + 2 * z) - .35) * np.clip(np.sin(np.pi * t), 0, 1) ** .5
R = smin(sleeve((-.55, 3.38, -.02), (-.80, 2.66, .06), .20, .19, 16, 0), sleeve((-.80, 2.66, .06), (-.30, 2.80, .50), .19, .135, 15, 1), .07); Lf = smin(sleeve((.55, 3.38, -.02), (.82, 2.62, -.02), .20, .19, 16, 2), sleeve((.82, 2.62, -.02), (.62, 2.02, .36), .19, .145, 15, 0), .07)
f = smin(f, R, .06); f = smin(f, Lf, .06)
f = smin(f, cap((-.33, 2.79, .47), (-.27, 2.81, .52), .15, .15)[0], .02); f = smin(f, cap((.635, 2.06, .33), (.61, 1.98, .38), .155, .155)[0], .02)
def box(c, h, a, r): X_, Z_ = x - c[0], z - c[2]; u = X_ * np.cos(a) - (y - c[1]) * np.sin(a); v = X_ * np.sin(a) + (y - c[1]) * np.cos(a); q = [np.abs(u) - h[0], np.abs(v) - h[1], np.abs(Z_) - h[2]]; return np.sqrt(sum(np.maximum(k, 0) ** 2 for k in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - r
book = np.minimum(box((-.02, 2.93, .50), (.20, .27, .012), .16, .012), np.minimum(box((-.02, 2.93, .56), (.20, .27, .012), .16, .012), box((-.03, 2.93, .53), (.18, .25, .03), .16, .004))); f = np.minimum(f, book)
palm = ell((-.17, 2.84, .60), (.12, .095, .055)); f = smin(f, palm, .03)
for i in range(4): f = smin(f, cap((-.12, 2.90 - i * .05, .60), (.03 - .015 * abs(i - 1), 2.93 - i * .055, .605), .029, .023)[0], .012)
f = smin(f, cap((-.18, 2.90, .60), (-.12, 3.02, .59), .032, .025)[0], .02)
f = smin(f, ell((.595, 1.90, .42), (.085, .125, .07)), .03)
for i in range(4): f = smin(f, cap((.545 + i * .035, 1.83, .45), (.53 + i * .034, 1.68, .44), .025, .02)[0], .01)
f = smin(f, cap((.53, 1.93, .46), (.49, 1.80, .49), .028, .022)[0], .015)
for m in (-1, 1): f = smin(f, ell((m * .2 + .02, .05, .60), (.12, .10, .24)), .03)   # boots under the hem
f = smin(f, np.maximum(np.maximum(np.abs(x) - 1.0, np.abs(z + .02) - .9), np.abs(y + .01) - .045), .01)
# head
hx, hy, hz = .02, 4.16, .06; k = 1.12; E = lambda c, r: ell((hx + c[0] * k, hy + c[1] * k, hz + c[2] * k), tuple(q * k for q in r)); C = lambda a, b, r, q=None: cap((hx + a[0] * k, hy + a[1] * k, hz + a[2] * k), (hx + b[0] * k, hy + b[1] * k, hz + b[2] * k), r * k, (q or r) * k)[0]
f = smin(f, C((0, -.42, -.05), (0, -.10, -.02), .125, .115), .05)
h = smin(E((0, .06, -.01), (.185, .215, .225)), E((0, -.10, .05), (.145, .17, .16)), .06)
for m in (-1, 1): h = smin(h, E((m * .09, -.035, .125), (.055, .045, .045)), .04)       # cheek bones
for m in (-1, 1): h = smax(h, -E((m * .076, .035, .222), (.052, .030, .040)), .025); h = smin(h, E((m * .076, .030, .176), (.036, .026, .030)), .008); h = smin(h, C((m * .076 - .036, .036, .196), (m * .076 + .036, .036, .186), .0075), .006); h = smin(h, C((m * .03, .078, .206), (m * .125, .083, .165), .020, .012), .022)
h = smin(h, C((0, .055, .200), (0, -.050, .262), .019, .028), .020)
for m in (-1, 1): h = smin(h, E((m * .025, -.057, .232), (.020, .017, .022)), .012); h = smin(h, C((m * .012, -.100, .222), (m * .10, -.128, .172), .021, .010), .014); h = smin(h, E((m * .188, -.01, -.01), (.022, .05, .035)), .015)
h = smin(h, C((-.038, -.128, .205), (.038, -.128, .205), .014), .008)
bd = smin(E((0, -.215, .130), (.135, .130, .105)), C((0, -.24, .165), (0, -.43, .165), .095, .030), .06); bd = smin(bd, smin(E((-.12, -.11, .07), (.055, .13, .10)), E((.12, -.11, .07), (.055, .13, .10)), .01), .04)
bd = bd - .008 * np.sin(x * 130 + 5 * np.sin(y * 15)); h = smin(h, bd, .012)
hair = E((0, -.10, -.13), (.195, .30, .135)) - .008 * np.sin(np.arctan2(x - hx, z - hz) * 26 + y * 9); h = smin(h, hair, .02)
rr = np.sqrt((x - hx) ** 2 + ((z - hz + .01) / 1.12) ** 2); brim = np.sqrt((rr - .20 * k) ** 2 + ((y - hy - .135 * k + .10 * (z - hz)) / 1.35) ** 2) - .044 * k - .006 * np.sin(np.arctan2(x, z) * 34 + y * 60)
crown = np.maximum((rr - np.interp(y, [hy + .1, hy + .24, hy + .38, hy + .50, hy + .58], [.215, .205, .165, .095, .001]).astype('f4')) * .85, hy + .1 - y) ; h = smin(np.minimum(h, crown) if 0 else smin(h, crown, .01), brim, .015)
f = smin(f, h, .02)
# surface nets
g = f; nx, ny, nz = g.shape; ins = g < 0; O = [(i, j, l) for i in (0, 1) for j in (0, 1) for l in (0, 1)]; sl = lambda o: tuple(slice(q, n - 1 + q) for q, n in zip(o, g.shape))
cnt = sum(ins[sl(o)].astype('i1') for o in O); act = (cnt > 0) & (cnt < 8); idx = np.full(act.shape, -1, 'i4'); A = np.argwhere(act); idx[act] = np.arange(len(A)); P = np.zeros((len(A), 3)); W = np.zeros(len(A)); V = [g[tuple((A + o).T)] for o in O]
for a, o in enumerate(O):
    for b, q in enumerate(O):
        if b > a and sum(abs(i - j) for i, j in zip(o, q)) == 1: e = (V[a] < 0) != (V[b] < 0); t = V[a][e] / (V[a][e] - V[b][e]); P[e] += np.array(o) + (np.array(q) - np.array(o)) * t[:, None]; W[e] += 1
P = (A + P / W[:, None]) * s + [X[0], Y[0], Z[0]]; F = []
for ax in range(3):
    u, v = [(1, 2), (2, 0), (0, 1)][ax]; o = [slice(None)] * 3; o[ax] = slice(0, -1); q = [slice(None)] * 3; q[ax] = slice(1, None); a, b = ins[tuple(o)], ins[tuple(q)]
    for flip, m in ((0, a & ~b), (1, ~a & b)):
        c = np.argwhere(m); c = c[(c[:, u] > 0) & (c[:, v] > 0) & (c[:, u] < g.shape[u] - 1) & (c[:, v] < g.shape[v] - 1)]; e = np.eye(3, dtype=int); K = [idx[tuple((c - d).T)] for d in (e[u] + e[v], e[v], 0 * e[u], e[u])]; Q = np.stack(K, 1); F.append(Q[:, ::-1] if flip else Q)
F = np.concatenate(F); print(len(P), len(F))
bpy.ops.wm.read_factory_settings(use_empty=True); M = bpy.data.meshes.new('poet'); M.from_pydata([(p[0], -p[2], p[1]) for p in P], [], F.tolist()); M.update(); ob = bpy.data.objects.new('poet', M); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
for t in M.polygons: t.use_smooth = True
tm = ob.modifiers.new('t', 'TRIANGULATE'); bpy.ops.object.modifier_apply(modifier='t'); d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = 17000 / (2 * len(F)); bpy.ops.object.modifier_apply(modifier='d'); print('triangles', len(M.polygons))
# plain file: 16-bit places and 16-bit indices, the page works out normals (two counts, then places in 1/6000 m)
import struct
v = np.array([p.co for p in M.vertices]); v = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1); t = np.array([p.vertices for p in M.polygons if len(p.vertices) == 3], 'u2')
with open(os.path.join(os.path.dirname(__file__), '../site/models/lm-rust-poet.bin'), 'wb') as h: h.write(struct.pack('<II', len(v), len(t))); h.write((v * 6000).round().astype('<i2').tobytes()); h.write(t.astype('<u2').tobytes())
print('verts', len(v), 'tris', len(t))
