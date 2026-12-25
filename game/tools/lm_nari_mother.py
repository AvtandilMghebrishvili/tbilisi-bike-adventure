# Kartlis Deda, sculpted from smoothly joined distance shapes (dress, sleeves, veil, plaits, hands) with a MakeHuman (CC0) head.
# /home/user/assets/v/bin/python tools/lm_nari_mother.py   -> site/models/lm-nari-mother.glb   metres, y up, she looks along +z, her left hand is +x
import numpy as np, sys, os, subprocess
sys.path.insert(0, os.path.dirname(__file__)); OUT = '/home/user/biketbilisi/site/models/lm-nari-mother.glb'
R = float(os.environ.get('RES', .045)); lo = np.array([-3.4, -.1, -2.3]); hi = np.array([4.3, 16.9, 3.1])
nx, ny, nz = [int(np.ceil(v)) for v in (hi - lo) / R]; ax = [lo[i] + R * np.arange(n) for i, n in enumerate((nx, ny, nz))]
X, Y, Z = np.meshgrid(*[a.astype('f4') for a in ax], indexing='ij', copy=False, sparse=False)
smin = lambda a, b, k: (lambda h: b + (a - b) * h - k * h * (1 - h))(np.clip(.5 + .5 * (b - a) / k, 0, 1))
smax = lambda a, b, k: -smin(-a, -b, k)
st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def cap(a, b, r1, r2, k=(X, Y, Z), sq=1):
    a, b = np.array(a, 'f4'), np.array(b, 'f4'); d = b - a; t = np.clip(((k[0] - a[0]) * d[0] + (k[1] - a[1]) * d[1] + (k[2] - a[2]) * d[2]) / (d @ d), 0, 1)
    return np.sqrt((k[0] - a[0] - d[0] * t) ** 2 + (k[1] - a[1] - d[1] * t) ** 2 + ((k[2] - a[2] - d[2] * t) / sq) ** 2) - (r1 + (r2 - r1) * t)
def ell(c, r): q = np.sqrt(((X - c[0]) / r[0]) ** 2 + ((Y - c[1]) / r[1]) ** 2 + ((Z - c[2]) / r[2]) ** 2); return (q - 1) * min(r)
def box(c, r, rot=None, rd=.05):
    P = [X - c[0], Y - c[1], Z - c[2]]
    if rot is not None: P = [rot[0][i] * P[0] + rot[1][i] * P[1] + rot[2][i] * P[2] for i in range(3)]
    q = [np.abs(P[i]) - r[i] + rd for i in range(3)]; return np.sqrt(sum(np.maximum(v, 0) ** 2 for v in q)) + np.minimum(np.maximum(np.maximum(q[0], q[1]), q[2]), 0) - rd
def chain(P, r, n=24):
    P = np.array(P, float); t = np.linspace(0, len(P) - 1, n); i = np.minimum(t.astype(int), len(P) - 2); f = (t - i)[:, None]; g = lambda k: P[np.clip(k, 0, len(P) - 1)]
    c = .5 * (2 * g(i) + (g(i + 1) - g(i - 1)) * f + (2 * g(i - 1) - 5 * g(i) + 4 * g(i + 1) - g(i + 2)) * f ** 2 + (3 * g(i) - g(i - 1) - 3 * g(i + 1) + g(i + 2)) * f ** 3)
    return c, np.interp(t, np.linspace(0, len(P) - 1, len(r)), r)


def min_all(L): d = L[0]; [np.minimum(d, l, out=d) for l in L[1:]]; return d
# --- dress: ellipse whose half axes follow the height
hy = [-.2, 0, 2, 4.5, 7, 8.4, 9.3, 9.9, 10.5, 11.6, 12.6, 13.2, 13.65, 14.0, 14.6]
rx = [2.34, 2.32, 2.14, 1.98, 1.86, 1.74, 1.42, 1.22, 1.27, 1.46, 1.60, 1.60, 1.15, .58, .46]; rz = [1.92, 1.90, 1.70, 1.50, 1.36, 1.26, 1.06, .92, .95, 1.06, .98, .86, .70, .52, .46]
from scipy.interpolate import PchipInterpolator as Pc
yy = ax[1]; A, B = Pc(hy, rx)(np.clip(yy, -.2, 14.6)).astype('f4')[None, :, None], Pc(hy, rz)(np.clip(yy, -.2, 14.6)).astype('f4')[None, :, None]
th = np.arctan2(X / A, Z / B); dn = 1 - st(1.5, 9.4, Y)
fold = (.62 * np.cos(th * 15 + .7 * np.sin(th * 3) + .05 * Y) + .38 * np.cos(th * 26 + 1.3 + .8 * np.sin(2 * th))); front = np.exp(-(th / .33) ** 2)
q = np.sqrt((X / A) ** 2 + (Z / B) ** 2); D = (q - 1) * np.minimum(A, B) * .93 - (.03 + .135 * dn) * np.where(Y < 9.7, 1, 0) * st(0, .6, 9.7 - Y) * fold * (1 - front) - .05 * dn * front
D = np.maximum(D, Y - 14.6); D = np.maximum(D, -Y)
for s in (-1, 1): D = smin(D, ell((s * .62, 11.75, .72), (.60, .62, .52)), .32)      # bust
D = smin(D, cap((0, 13.7, -.06), (0, 14.9, .12), .50, .46), .22)
# bodice: placket and collar, belt with its two long ends
D = smin(D, box((0, 11.45, .99), (.26, 1.35, .09), rd=.08), .16); D = np.minimum(D, np.maximum(np.maximum(D - .11, np.abs(Y - 9.86) - .27), -(np.abs(Y - 9.86) - 9)))
for s in (-1, 1):
    zf = np.interp(yy, hy, rz).astype('f4')[None, :, None]; w = np.abs(X - s * (.30 + (9.6 - Y) * .02)) - .20; D = np.minimum(D, smax(smax(w, np.abs(Z - zf * np.sqrt(np.maximum(0, 1 - (X / A) ** 2)) - .06) - .10, .05), np.maximum(Y - 9.8, 2.6 - Y + .3 * np.abs(X - s * .34)), .05))
D = np.minimum(D, box((0, 9.86, 1.05), (.36, .33, .14), rd=.1))
# hem band
D = np.where(Y < .75, np.minimum(D, np.maximum(D - .05, Y - .62)), D)
# --- sleeves (kartuli kaba: fitted arm, long open oversleeve hanging from the elbow)
def arm(P, r): c, q = chain(P, r, 16); d = cap(c[0], c[1], q[0], q[1]); [np.copyto(d, smin(d, cap(c[i], c[i + 1], q[i], q[i + 1]), .10)) for i in range(1, 15)]; return d
RH, LH = np.array([-1.62, 8.95, 1.72]), np.array([2.42, 12.62, 1.95])
ra = arm([(-1.32, 13.02, -.02), (-1.86, 11.9, .0), (-2.2, 10.35, .30), (-2.05, 9.5, 1.05), tuple(RH + (-.10, .10, -.30))], [.56, .54, .50, .40, .27]); la = arm([(1.32, 13.02, -.02), (1.95, 12.1, .05), (2.5, 10.95, .62), (2.58, 11.7, 1.35), tuple(LH + (.04, -.42, -.12))], [.56, .54, .50, .40, .26])
wr = .035 * np.cos((X * .4 + Y + Z * .8) * 9 + 2 * np.sin(Y * 3)); ra += wr * .7; la += wr * .7
D = smin(D, ra, .22); D = smin(D, la, .22)
def hang(e, w, L, lean):  # the open sleeve: a thin folded sheet under the elbow
    t = (e[1] - Y) / L; cx = e[0] + lean * t; half = w * (1 - .15 * t); f = .07 * np.cos((Z - e[2]) * 11 + 2 * t); return smax(smax(np.abs(X - cx - f) - .13 * (1 - .3 * t), np.abs(Z - e[2] + .1) - half, .1), np.maximum(Y - e[1], e[1] - L - Y + .5 * np.abs(Z - e[2])), .08)
D = smin(D, hang((-2.2, 10.4, .25), .50, 3.3, .02), .12); D = smin(D, hang((2.5, 11.0, .5), .50, 3.5, -.02), .12)
for e, h in (((-2.05, 9.5, 1.05), RH + (-.10, .10, -.30)), ((2.58, 11.7, 1.35), LH + (.04, -.42, -.12))): e, h = np.array(e), np.array(h); D = np.minimum(D, cap(e + (h - e) * .72, e + (h - e) * .84, .40, .39))  # cuffs
# --- plaits from the temples to the waist
for s in (-1, 1):
    c, qr = chain([(s * .86, 14.9, .42), (s * .92, 14.0, .62), (s * .84, 12.8, 1.20), (s * .82, 11.6, 1.42), (s * .74, 10.6, 1.18), (s * .74, 9.2, 1.40)], [.20, .21, .20, .19, .17, .10], 40)
    for i in range(39): b = .82 + .24 * abs(np.sin(i * .95)); o = .06 * (1 if i % 2 else -1); D = np.minimum(D, cap(c[i] + (o, 0, 0), c[i + 1] + (o, 0, 0), qr[i] * b, qr[i] * b))
# --- veil: a hood round the back of the head that falls over the shoulders to the hips, and the band of the headdress
hc = (0, 15.42, .10); hood = np.abs(ell((0, 15.50, .02), (1.02, 1.28, 1.10))) - .07; hood = np.maximum(hood, Z - .22 - .25 * (Y - 15.4)); hood = np.maximum(hood, 14.4 - Y)
vy = [7.0, 9.5, 11.5, 12.8, 13.6, 14.4, 15.2]; vx = Pc(vy, [1.52, 1.50, 1.62, 1.66, 1.36, 1.06, 1.0])(np.clip(yy, 7, 15.2)).astype('f4')[None, :, None]; vz = Pc(vy, [1.52, 1.34, 1.30, 1.16, 1.06, 1.06, 1.08])(np.clip(yy, 7, 15.2)).astype('f4')[None, :, None]
a2 = np.arctan2(X / vx, -Z / vz); v = np.abs((np.sqrt((X / vx) ** 2 + (Z / vz) ** 2) - 1) * 1.05 - .07 * np.cos(a2 * 9 + .4 * np.sin(Y)) * (1 - st(11, 14.5, Y)) ) - .085
veil = np.maximum(np.maximum(v, np.abs(a2) - 1.42 + .10 * np.cos(Y * 1.2)), np.maximum(Y - 15.3, 7.2 - Y + .25 * np.cos(a2 * 9))); D = smin(D, np.minimum(hood, veil), .07)
bq = (np.sqrt((X / .93) ** 2 + ((Z - .10) / 1.05) ** 2) - 1) * .93; yb = Y - 16.08 + .10 * (Z - .12); D = np.minimum(D, smax(np.abs(bq) - .09, np.abs(yb) - .27, .05)); D = np.minimum(D, np.maximum(np.maximum(bq, yb - .30), -yb - .1)); D = np.minimum(D, np.maximum(ell((0, 16.22, .08), (.95, .52, 1.06)), 16.1 - Y))
hair = np.maximum(ell((0, 15.55, .06), (.83, .80, .97)), np.minimum(15.93 - .62 * np.abs(X) ** 1.4 + .02 * np.cos(X * 60) - Y, Z - .05)); D = np.minimum(D, np.maximum(hair, 14.9 - Y))
# --- right hand closed on the hilt
u = np.array([4.55, -.62, -.12]); u /= np.linalg.norm(u); w = np.array([0, 0, 1.]); w -= u * (w @ u); w /= np.linalg.norm(w); vv = np.cross(w, u); Q = np.array([u, vv, w])
at = lambda c, a, b, d: c + u * a + vv * b + w * d
H = ell(at(RH, 0, .02, -.16), (.36, .30, .24)); H = smin(H, cap(at(RH, -.30, .08, -.22), at(RH, .28, .10, -.20), .20, .20), .1)
for i in range(4):
    a = -.29 + i * .19; P = [at(RH, a, .22, -.12), at(RH, a, .27, .10), at(RH, a, .08, .25), at(RH, a, -.14, .20), at(RH, a, -.20, .02)]; H = smin(H, min_all([cap(P[j], P[j + 1], .105 - .008 * j, .10 - .008 * j) for j in range(4)]), .035)
H = smin(H, min_all([cap(at(RH, .30, .14, -.18), at(RH, .40, .16, .08), .11, .10), cap(at(RH, .40, .16, .08), at(RH, .30, .02, .27), .10, .085)]), .04); D = smin(D, H, .04)
S = cap(at(RH, -.62, 0, .02), at(RH, .50, 0, .02), .095, .095); S = np.minimum(S, cap(at(RH, -.72, 0, .02), at(RH, -.70, 0, .02), .18, .18)); S = np.minimum(S, box(at(RH, .56, 0, .02), (.075, .62, .13), Q, .05))
c = at(RH, .56, 0, .02); P = [X - c[0], Y - c[1], Z - c[2]]; du, dv, dw = [Q[i][0] * P[0] + Q[i][1] * P[1] + Q[i][2] * P[2] for i in range(3)]; LB = 5.1
bw = .36 * (1 - .22 * np.clip(du / LB, 0, 1)); bw = np.minimum(bw, np.maximum(0, (LB - du) * .62)); S = np.minimum(S, np.maximum(np.maximum((np.abs(dw) / .10 + np.abs(dv) / np.maximum(bw, .01) - 1) * .08, -du), du - LB)); D = np.minimum(D, S)
# --- left hand under the bowl
H = ell(LH + (0, -.05, 0), (.33, .15, .38)); H = smin(H, cap(LH + (.03, -.36, -.12), LH + (0, -.08, -.05), .22, .20), .14)
for i in range(4): a = -.24 + i * .16; H = smin(H, min_all([cap(LH + (a, -.02, .25), LH + (a * 1.25, .06, .60), .10, .095), cap(LH + (a * 1.25, .06, .60), LH + (a * 1.35, .28, .84), .095, .08)]), .04)
H = smin(H, min_all([cap(LH + (-.28, -.03, -.05), LH + (-.56, .08, .18), .115, .10), cap(LH + (-.56, .08, .18), LH + (-.70, .32, .28), .10, .08)]), .05); D = smin(D, H, .05)
C = LH + (0, .93, .16); rr = np.sqrt((X - C[0]) ** 2 + (Z - C[2]) ** 2); sp = np.sqrt(rr ** 2 + ((Y - C[1]) * 1.12) ** 2) - .84; bowl = np.maximum(np.abs(sp) - .055, Y - C[1]); bowl = np.minimum(bowl, np.sqrt((rr - .84) ** 2 + (Y - C[1]) ** 2) - .085); bowl = np.minimum(bowl, np.maximum(sp, Y - C[1] + .18)); bowl = np.minimum(bowl, np.maximum(rr - .34, np.abs(Y - C[1] + .78) - .07)); D = np.minimum(D, bowl)
D = D.astype('f4')
# --- surface nets
def nets(D):
    s = D < 0; c = np.zeros((nx - 1, ny - 1, nz - 1), 'i1'); O = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; sl = lambda o: tuple(slice(q, n - 1 + q) for q, n in zip(o, D.shape))
    for o in O: c += s[sl(o)]
    I = np.argwhere((c > 0) & (c < 8)); idx = -np.ones(c.shape, 'i4'); idx[tuple(I.T)] = np.arange(len(I)); v = np.array([D[tuple((I + o).T)] for o in O]).T; acc = np.zeros((len(I), 3)); cnt = np.zeros(len(I))
    for a in range(8):
        for b in range(a + 1, 8):
            d = np.subtract(O[b], O[a])
            if np.abs(d).sum() != 1: continue
            va, vb = v[:, a], v[:, b]; m = (va < 0) != (vb < 0); t = np.where(m, va / np.where(m, va - vb, 1), 0); acc += np.where(m[:, None], np.array(O[a]) + t[:, None] * d, 0); cnt += m
    V = lo + R * (I + acc / cnt[:, None]); F = []
    for a in range(3):
        b, e = (a + 1) % 3, (a + 2) % 3; n = [slice(1, m - 1) for m in D.shape]; n[a] = slice(0, D.shape[a] - 1); p = [slice(1, m - 1) for m in D.shape]; p[a] = slice(1, D.shape[a]); A_, B_ = s[tuple(n)], s[tuple(p)]
        for sg in (0, 1):
            q = np.argwhere(A_ & ~B_ if sg == 0 else ~A_ & B_); q[:, b] += 1; q[:, e] += 1
            def g(x, y): r = q.copy(); r[:, b] -= x; r[:, e] -= y; return idx[tuple(r.T)]
            f = np.stack([g(1, 1), g(0, 1), g(0, 0), g(1, 0)], 1); F.append(f if sg == 0 else f[:, ::-1])
    return V, np.concatenate(F)
V, F = nets(D); print('net', V.shape, F.shape, 'top', V[:, 1].max())
def shade(P, N):  # corner shade from the same field
    a = np.zeros(len(P))
    for h, w in ((.10, .8), (.25, .6), (.55, .4), (1.1, .25)):
        q = np.clip(((P + N * h - lo) / R).round().astype(int), 0, np.array(D.shape) - 1); a += w * np.clip(1 - D[tuple(q.T)] / h, 0, 1)
    return np.clip(1 - a * .55, .18, 1)
# --- head
import people_mh as mh
B_ = mh.shape(gender=.12, age=.56, muscle=.62, weight=.52, height=.6, race=(0, .1, .9)); B_ = B_[0] if isinstance(B_, tuple) else B_; _, _, FF, G = mh.base()
keep = [f[0] for f, g in zip(FF, G) if g in ('body', 'helper-l-eye', 'helper-r-eye')]; top = B_[np.unique([i for f, g in zip(FF, G) if g == 'body' for i in f[0]])][:, 1].max(); chin = top - 2.28
hf = [f for f in keep if B_[f][:, 1].min() > chin - .75 and np.abs(B_[f][:, 0]).max() < 1.05]; ids = np.unique(np.concatenate([np.array(f) for f in hf])); mp = {i: k for k, i in enumerate(ids)}; HV = B_[ids]; HF = [[mp[i] for i in f] for f in hf]
k = 1.98 / 2.28; fc = HV[HV[:, 1] > chin]; HV = (HV - [0, chin, (fc[:, 2].min() + fc[:, 2].max()) / 2]) * k + [0, 14.32, .20]
import bpy
def mesh(name, V, F, tris, sub=0):
    bpy.ops.wm.read_factory_settings(use_empty=True) if not bpy.data.scenes else None
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(v) for v in V], [], [list(map(int, f)) for f in F]); m.update(); o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = sub; bpy.ops.object.modifier_apply(modifier='s')
    else: s = o.modifiers.new('s', 'SMOOTH'); s.iterations = 2; s.factor = .4; bpy.ops.object.modifier_apply(modifier='s')
    if tris: n = sum(len(p.vertices) - 2 for p in o.data.polygons); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, tris / n); bpy.ops.object.modifier_apply(modifier='d')
    o.data.shade_smooth(); return o
bpy.ops.wm.read_factory_settings(use_empty=True)
def paint(o, base=None):
    m = o.data; n = len(m.vertices); P = np.empty(n * 3); m.vertices.foreach_get('co', P); P = P.reshape(-1, 3); N = np.array([v.normal for v in m.vertices]); a = shade(P, N) if base is None else base(P, N)
    c = m.color_attributes.new('Color', 'BYTE_COLOR', 'POINT'); c.data.foreach_set('color_srgb', np.stack([a, a, a, np.ones(n)], 1).ravel()); m.color_attributes.active_color = c
NT = int(os.environ.get('TRIS', 30000)); body = mesh('body', V, F, NT); paint(body); hd = mesh('head', HV, HF, 7000, 1); paint(hd, lambda P, N: np.clip(shade(P + N * .02, N) * .5 + .5, .3, 1)); far = mesh('far', V, F, 1700); paint(far); fh = mesh('farhead', HV, HF, 400); paint(fh, lambda P, N: np.ones(len(P)))
for o in bpy.data.objects: print(o.name, len(o.data.polygons), len(o.data.vertices))
for out, names in ((OUT, ('body', 'head')), (OUT.replace('.glb', '-far.glb'), ('far', 'farhead'))):
    for o in bpy.data.objects: o.select_set(o.name in names)
    t = '/tmp/lm_nari/raw.glb'; bpy.ops.export_scene.gltf(filepath=t, use_selection=True, export_yup=False, export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_normals=True)
    subprocess.run(['npx', 'gltf-transform', 'quantize', t, out, '--quantize-position', '14', '--quantize-normal', '8'], cwd='/home/user/biketbilisi', capture_output=True); print(out, os.path.getsize(out))
