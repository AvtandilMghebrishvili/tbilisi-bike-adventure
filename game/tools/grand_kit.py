"""The parts the grand houses are put together from: mouldings, window heads, capitals, balconies, portals, domes.
Every corner gets its shade (ambient occlusion) by casting rays against the part itself and the wall behind it.
Local frame: x along the wall, y up, z out of the wall (wall face at z = 0). Out: site/models/grand-kit.glb
Run: /home/user/assets/v/bin/python tools/grand_kit.py   (after grand_ornament.py + grand_sheet.py)"""
import os, sys, json, struct, numpy as np
from math import *
import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
sys.argv = sys.argv[:1]; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from grand_ornament import CELL
H = np.load('/home/user/assets/grand/height.npy'); HS = H.shape[0] / 2048
WALL, IRON, WOOD, GLASS, GILT, ROOF, GLOW, ORN, DOOR, CUT, ICUT, RED = 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11
PARTS = {}
def uvc(c, u=0, v=0, du=1, dv=1): x, y, w, h = CELL[c]; return (x + u * w) / 2048, 1 - (y + h - v * h) / 2048
class M:
    def __init__(s, ang=40): s.F = []; s.ang = ang; s.mat = WALL; s.tint = 1.; s.floor = None
    def __bool__(s): return False      # so that `a or b or c` runs every piece
    def m(s, mat, tint=1.): s.mat = mat; s.tint = tint; return s
    def face(s, pts, uv=None, n=None): s.F.append((np.array(pts, float), uv, s.mat, s.tint, n)); return s
    def box(s, x0, x1, y0, y1, z0, z1, skip='b', bev=0):
        if bev:
            b = bev; s.face([(x0 + b, y0 + b, z1), (x1 - b, y0 + b, z1), (x1 - b, y1 - b, z1), (x0 + b, y1 - b, z1)]); z2 = z1 - b
            for p, q, P, Q in (((x0, y0), (x1, y0), (x0 + b, y0 + b), (x1 - b, y0 + b)), ((x1, y0), (x1, y1), (x1 - b, y0 + b), (x1 - b, y1 - b)), ((x1, y1), (x0, y1), (x1 - b, y1 - b), (x0 + b, y1 - b)), ((x0, y1), (x0, y0), (x0 + b, y1 - b), (x0 + b, y0 + b))): s.face([(*p, z2), (*q, z2), (*Q, z1), (*P, z1)])
            s.box(x0, x1, y0, y1, z0, z2, skip + 'f'); return s
        if 'f' not in skip: s.face([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)])
        if 'b' not in skip: s.face([(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)])
        if 'l' not in skip: s.face([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)])
        if 'r' not in skip: s.face([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)])
        if 't' not in skip: s.face([(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)])
        if 'd' not in skip: s.face([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)])
        return s
    def run(s, prof, x0, x1, ret=True):   # moulding: profile (y, z) from bottom to top, along x; ret: carries round both ends to the wall
        for (y0, z0), (y1, z1) in zip(prof, prof[1:]):
            a = (lambda z: z) if ret else (lambda z: 0); s.face([(x0 - a(z0), y0, z0), (x1 + a(z0), y0, z0), (x1 + a(z1), y1, z1), (x0 - a(z1), y1, z1)])
            if ret and (z0 > 0 or z1 > 0): s.face([(x0 - z0, y0, 0), (x0 - z0, y0, z0), (x0 - z1, y1, z1), (x0 - z1, y1, 0)]); s.face([(x1 + z0, y0, z0), (x1 + z0, y0, 0), (x1 + z1, y1, 0), (x1 + z1, y1, z1)])
        if not ret: s.face([(x0, y, z) for y, z in prof]); s.face([(x1, y, z) for y, z in prof][::-1])
        return s
    def path(s, prof, P, closed=False, ends=True):   # moulding along a path in the wall plane; profile (outward offset, z); outward = left of travel
        P = np.array(P, float); n = len(P); d = np.diff(P, axis=0, append=P[:1] if closed else P[-1:]); 
        if not closed: d[-1] = d[-2]
        d /= np.linalg.norm(d, axis=1, keepdims=True); L = np.stack([-d[:, 1], d[:, 0]], 1); Lp = np.roll(L, 1, 0)
        if not closed: Lp[0] = L[0]
        mit = (L + Lp); mit /= (1 + (L * Lp).sum(1))[:, None]; pt = lambda i, k: (*(P[i % n] + mit[i % n] * prof[k][0]), prof[k][1])
        for i in range(n if closed else n - 1):
            for k in range(len(prof) - 1): s.face([pt(i, k), pt(i, k + 1), pt(i + 1, k + 1), pt(i + 1, k)][::-1])
        if ends and not closed: s.face([pt(0, k) for k in range(len(prof))]); s.face([pt(n - 1, k) for k in range(len(prof))][::-1])
        return s
    def lathe(s, prof, n=8, x=0, z=0, a0=0, a1=2 * pi, y=0, sq=None):   # profile (r, y)
        A = np.linspace(a0, a1, n + 1); f = (lambda a: 1 / cos((a + pi / sq) % (2 * pi / sq) - pi / sq)) if sq else (lambda a: 1)
        for (r0, y0), (r1, y1) in zip(prof, prof[1:]):
            for a, b in zip(A, A[1:]):
                q = [(x + r0 * sin(a) * f(a), y + y0, z + r0 * cos(a) * f(a)), (x + r0 * sin(b) * f(b), y + y0, z + r0 * cos(b) * f(b)), (x + r1 * sin(b) * f(b), y + y1, z + r1 * cos(b) * f(b)), (x + r1 * sin(a) * f(a), y + y1, z + r1 * cos(a) * f(a))]
                if r0 < 1e-5: q = q[1:]
                elif r1 < 1e-5: q = q[:3]
                s.face(q)
        return s
    def orn(s, c, x0, x1, y0, y1, z=.0, u=(0, 1), v=(0, 1), mat=ORN, pts=None):   # flat piece of the ornament sheet
        a, b = uvc(c, u[0], v[0]), uvc(c, u[1], v[1]); k = s.mat; s.mat = mat; s.face(pts or [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(a[0], a[1]), (b[0], a[1]), (b[0], b[1]), (a[0], b[1])]); s.mat = k; return s
    def relief(s, c, x0, x1, y0, y1, z0, depth, nx, ny, rot=0, mat=CUT, th=.02, u=(0, 1), v=(0, 1), cz=0, tint=None):   # ornament with its true depth
        X, Y, W, HH = CELL[c]; g = np.zeros((ny + 1, nx + 1)); xs = X + W * (u[0] + (u[1] - u[0]) * np.linspace(0, 1, nx + 1)); ys = Y + HH * (1 - (v[0] + (v[1] - v[0]) * np.linspace(0, 1, ny + 1))); r = .5 * W * (u[1] - u[0]) / nx
        for j in range(ny + 1):
            for i in range(nx + 1): a, b = int(max(Y, ys[j] - r) * HS), int(min(Y + HH, ys[j] + r) * HS); e, f = int(max(X, xs[i] - r) * HS), int(min(X + W, xs[i] + r) * HS); w = H[a:max(b, a + 1), e:max(f, e + 1)]; g[j, i] = np.percentile(w, 70)
        k = (x1 - x0) / (W * (u[1] - u[0]) / 100) * depth; c0, s0 = cos(rot), sin(rot); P = lambda i, j: ((lambda x, z: (x * c0 + z * s0, y0 + (y1 - y0) * j / ny, cz + z * c0 - x * s0))(x0 + (x1 - x0) * i / nx, z0 + g[j, i] * k)); t = lambda i, j: uvc(c, u[0] + (u[1] - u[0]) * i / nx, v[0] + (v[1] - v[0]) * j / ny); o = s.mat, s.tint; s.mat = mat; s.tint = tint or s.tint
        for j in range(ny):
            for i in range(nx):
                x_, y_ = int(X + W * (u[0] + (u[1] - u[0]) * i / nx)), int(Y + HH * (1 - (v[0] + (v[1] - v[0]) * (j + 1) / ny))); w = H[int(y_ * HS):int((y_ + HH * (v[1] - v[0]) / ny) * HS) + 1, int(x_ * HS):int((x_ + W * (u[1] - u[0]) / nx) * HS) + 1]
                if w.max() > th: s.face([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], [t(i, j), t(i + 1, j), t(i + 1, j + 1), t(i, j + 1)], (s0, 0, c0))
        s.mat, s.tint = o; return s
    def tube(s, P, r, n=5):
        P = [np.array(p, float) for p in P]; R = []
        for i, p in enumerate(P): d = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; d /= np.linalg.norm(d); a = np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (1, 0, 0)); a /= np.linalg.norm(a); b = np.cross(d, a); R.append([p + r * (cos(t) * a + sin(t) * b) for t in np.arange(n) * 2 * pi / n])
        for A, B in zip(R, R[1:]):
            for k in range(n): s.face([A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]])
        return s
    def add(s, o, dx=0, dy=0, dz=0, k=1, ry=0, sx=1):
        c, q = cos(ry), sin(ry)
        for p, uv, m, t, n in o.F:
            r = np.array(p) * [k * abs(sx), k, k]; r = np.stack([r[:, 0] * c + r[:, 2] * q, r[:, 1], r[:, 2] * c - r[:, 0] * q], 1) + (dx, dy, dz); n2 = None if n is None else (n[0] * c + n[2] * q, n[1], n[2] * c - n[0] * q)
            s.F.append((r, uv, m, t, n2))
        return s
    def out(s, name, wall=True, rays=56, reach=.9):
        tris, vs, key = [], [], {}; fn = []
        for p, uv, m, t, n in s.F:
            a = np.zeros(3)
            for i in range(1, len(p) - 1): a += np.cross(p[i] - p[0], p[i + 1] - p[0])
            fn.append(a)
        near = {}
        for f, (p, *_ ) in enumerate(s.F):
            for q in p: near.setdefault(tuple(np.round(q, 4)), []).append(f)
        cosA = cos(radians(s.ang)); unit = [a / (np.linalg.norm(a) + 1e-12) for a in fn]
        for f, (p, uv, m, t, n) in enumerate(s.F):
            if np.linalg.norm(fn[f]) < 1e-9: continue
            idx = []
            for j, q in enumerate(p):
                k = tuple(np.round(q, 4)); N = np.array(n, float) if n is not None else sum(fn[g] for g in near[k] if unit[g] @ unit[f] > cosA and s.F[g][2] == m)
                N = N / np.linalg.norm(N); u = uv[j] if uv else None; ax = 3 if uv else int(np.argmax(np.abs(unit[f]) * [1, 1, 1.001])); ax = {0: 1, 1: 2, 2: 0, 3: 3}[ax]; kk = (k, tuple(np.round(N, 2)), m, ax, round(t, 3), u and tuple(np.round(u, 5)))
                if kk not in key: key[kk] = len(vs); vs.append((q, N, u or (0, 0), m, ax, t, unit[f]))
                idx.append(key[kk])
            for i in range(1, len(idx) - 1): tris.append((idx[0], idx[i], idx[i + 1]))
        # shade
        P = np.array([v[0] for v in vs]); lo, hi = P.min(0) - 3, P.max(0) + 3; bv = [Vector(v[0]) for v in vs]; bt = [t for t in tris]
        if wall: o = len(bv); bv += [Vector((lo[0], lo[1], -.002)), Vector((hi[0], lo[1], -.002)), Vector((hi[0], hi[1], -.002)), Vector((lo[0], hi[1], -.002))]; bt += [(o, o + 1, o + 2), (o, o + 2, o + 3)]
        if s.floor is not None: o = len(bv); y = s.floor; bv += [Vector((lo[0], y, lo[2])), Vector((hi[0], y, lo[2])), Vector((hi[0], y, hi[2])), Vector((lo[0], y, hi[2]))]; bt += [(o, o + 2, o + 1), (o, o + 3, o + 2)]
        T = BVHTree.FromPolygons(bv, bt, epsilon=0); g = (1 + sqrt(5)) / 2; col = []
        for q, N, u, m, ax, t, fu in vs:
            if m in (CUT, ICUT, GLOW, IRON): col.append(1.); continue
            a = np.cross(N, (0, 1, 0) if abs(N[1]) < .9 else (1, 0, 0)); a /= np.linalg.norm(a); b = np.cross(N, a); hit = 0; o = Vector(q + fu * .004 + N * .004)
            for i in range(rays): r2 = (i + .5) / rays; r = sqrt(r2); ph = 2 * pi * i / g; d = Vector(a * r * cos(ph) + b * r * sin(ph) + N * sqrt(1 - r2)); h = T.ray_cast(o, d, reach); hit += (1 - h[3] / reach) ** .7 if h[0] is not None else 0
            col.append(1 - hit / rays)
        PARTS[name] = (P.astype('f4'), np.array([v[1] for v in vs], 'f4'), np.array([v[2] for v in vs], 'f4'), np.array([[c * 255, v[3], v[4], min(255, v[5] * 128)] for c, v in zip(col, vs)]).round().astype('u1'), np.array(tris, 'u2'))

# ---- profiles, (y, z) from bottom to top -----------------------------------------------------------------
ARCH = [(0, 0), (0, .06), (.08, .06), (.10, .10), (.18, .10), (.18, 0)]      # architrave round an opening (outward, z)
ARCHL = [(0, 0), (0, .07), (.15, .07), (.15, 0)]
HOOD = [(0, 0), (0, .06), (.05, .12), (.10, .14), (.11, .22), (.17, .23), (.235, .28), (.24, 0)]
WW, HH = .6, 1.18
def opening(arch, ww=WW, hh=HH, n=8):
    P = [(ww, -hh)]
    if arch: P += [(ww * cos(a), hh - arch + arch * sin(a)) for a in np.linspace(0, pi, n + 1)]
    else: P += [(ww, hh), (-ww, hh)]
    return [(-x, y) for x, y in P + [(-ww, -hh)]][::-1][::-1]
def scroll(m, w, h, d, x=0, y=0, lo=0):        # S-shaped bracket: top at y, depth d at the top, small curl at the foot
    p = [(0, d), (-.10 * h, d), (-.36 * h, d * .80), (-.62 * h, d * .36), (-.88 * h, d * .34), (-h, 0)] if lo else [(0, d), (-.10 * h, d), (-.22 * h, d * .97), (-.36 * h, d * .80), (-.50 * h, d * .52), (-.64 * h, d * .36), (-.80 * h, d * .36), (-.93 * h, d * .28), (-h, d * .12), (-h, 0)]; p = [(y + a, z) for a, z in p][::-1]
    for (y0, z0), (y1, z1) in zip(p, p[1:]): m.face([(x - w / 2, y0, z0), (x + w / 2, y0, z0), (x + w / 2, y1, z1), (x - w / 2, y1, z1)])
    for sx in (-1, 1): m.face(([(x + sx * w / 2, y, 0)] + [(x + sx * w / 2, a, z) for a, z in p])[::-sx])
    return m
BAL = [(.075, 0), (.075, .05), (.045, .08), (.05, .11), (.092, .22), (.08, .31), (.038, .43), (.045, .46), (.038, .48), (.062, .52), (.075, .53), (.075, .58)]

BALL = [(.05, 0), (.09, .22), (.038, .44), (.075, .58)]
# ---- windows ---------------------------------------------------------------------------------------------
for nm, ar in (('frame0', 0), ('frame5', .5), ('frame2', .25)): M().path(ARCH, opening(ar)).out(nm)
M().path(ARCHL, opening(0)).out('frameL')
e = .10; P = [(-WW, -HH), (-WW, HH), (WW, HH), (WW, -HH)]; m = M().path(ARCH, P)      # shouldered
[m.box(s * (WW + .18) - (0 if s > 0 else e), s * (WW + .18) + (e if s > 0 else 0), HH - .22, HH + .18, 0, .11, 'b') for s in (-1, 1)]; m.out('frameE')
m = M().run([(-HH - .10, 0), (-HH - .10, .12), (-HH - .04, .20), (-HH, .20), (-HH + .02, 0)], -WW - .16, WW + .16); [m.box(s * (WW - .02) - .07, s * (WW - .02) + .07, -HH - .30, -HH - .10, 0, .10, 'bt') for s in (-1, 1)]; m.out('sill')
M().run([(-HH - .09, 0), (-HH - .09, .16), (-HH, .17), (-HH + .02, 0)], -WW - .16, WW + .16, False).out('sillL')
T0 = HH + .18
def consoles(m, y): [scroll(m, .13, .42, .20, s * (WW + .13), y, 1) for s in (-1, 1)]
def head(kind):
    m = M(); y = T0 + .20; m.run([(T0, 0), (T0, .06), (y, .06)], -WW - .12, WW + .12); m.orn('rinceau', -WW - .10, WW + .10, T0 + .015, y - .005, .066, (0, .5), (.03, .97)); m.run([(y + a, z) for a, z in HOOD], -WW - .14, WW + .14); consoles(m, y); yy = y + .235
    if kind == 'T': X = WW + .41; A = [(-X, yy), (0, yy + .40), (X, yy)]; m.path([(0, 0), (0, .17), (.06, .19), (.075, .25), (.12, .27), (.13, 0)][::1], A[::1] if 1 else 0); m.F = [f for f in m.F]; m.face([(-X, yy, .06), (X, yy, .06), (0, yy + .40, .06)]); m.relief('shell', -.24, .24, yy + .02, yy + .26, .06, .5, 4, 2)
    if kind == 'S': X = WW + .41; R = 1.55; h0 = sqrt(R * R - X * X); A = [(R * sin(a), yy + R * cos(a) - h0) for a in np.linspace(-asin(X / R), asin(X / R), 8)]; m.path([(0, 0), (0, .17), (.06, .19), (.075, .25), (.12, .27), (.13, 0)], A); [m.face([(a[0], a[1], .06), (a[0], yy, .06), (b[0], yy, .06), (b[0], b[1], .06)]) for a, b in zip(A, A[1:])]; m.relief('shield', -.17, .17, yy - .10, yy + .30, .06, .45, 4, 4)
    return m
head('F').out('headF'); head('T').out('headT'); head('S').out('headS')
m = M(); [m.face([(a, HH - .02, .16), (b, HH - .02, .16), (b * 1.45, HH + .42, .20), (a * 1.45, HH + .42, .20)]) or m.face([(b, HH - .02, 0), (b * 1.45, HH + .42, 0), (b * 1.45, HH + .42, .20), (b, HH - .02, .16)]) or m.face([(a, HH - .02, .16), (a * 1.45, HH + .42, .20), (a * 1.45, HH + .42, 0), (a, HH - .02, 0)]) for a, b in ((-.11, .11),)]; m.face([(-.11, HH - .02, 0), (.11, HH - .02, 0), (.11, HH - .02, .16), (-.11, HH - .02, .16)]); m.run([(HH + .42, 0), (HH + .42, .22), (HH + .45, .26), (HH + .50, .26), (HH + .52, 0)], -.13, .13, False)
m.out('key')
M().relief('mask', -.25, .25, HH - .06, HH + .55, .05, .7, 6, 8).out('keyM'); M().run([(HH + .55, 0), (HH + .55, .3), (HH + .58, .34), (HH + .63, .34), (HH + .65, 0)], -.3, .3, False).relief('lion', -.17, .17, HH + .1, HH + .5, .06, .8, 4, 5).box(-.2, .2, HH + .06, HH + .55, 0, .08, 'b', .02).out('keyL')
m = M(); m.run([(HH + .50 + a * .8, z * .8) for a, z in HOOD], -WW - .16, WW + .16); m.orn('swag', -WW - .05, WW + .05, HH + .13, HH + .52, .05, (1 / 12 + 1 / 6, 1 / 12 + 2 / 6), (0, 1), CUT); m.out('headG')     # garland under a small shelf
M().path([(0, 0), (.02, .06), (.06, .05), (.06, 0)][1:], [(-WW - .08, -HH - .74), (-WW - .08, -HH - .16), (WW + .08, -HH - .16), (WW + .08, -HH - .74)], True).orn('rinceau', -WW - .02, WW + .02, -HH - .62, -HH - .28, .02, (0, .20)).out('apron')
M().path([(0, 0), (.02, .06), (.06, .05), (.06, 0)][1:], [(-WW - .08, -HH - .74), (-WW - .08, -HH - .16), (WW + .08, -HH - .16), (WW + .08, -HH - .74)], True).orn('chain', -WW - .03, WW + .03, -HH - .64, -HH - .26, .02, (0, .214)).out('apronG')
m = M(50); m.box(-WW - .16, WW + .16, -HH - .80, -HH - .70, 0, .15); [m.lathe([(r * .95, y - HH - .70) for r, y in BAL], 6, x, .06, -pi * .62, pi * .62) for x in np.linspace(-WW - .02, WW + .02, 6)]; m.out('apronB')

# ---- pilasters and columns; shafts one metre long, stretched in the game -----------------------------------
m = M(); m.run([(0, 0), (0, .20), (.14, .20), (.15, .17), (.20, .17), (.22, .13), (.27, .13), (.30, .11), (.30, 0)], -.26, .26); m.floor = 0; m.out('pilBase')
m = M(); X = np.linspace(-.24, .24, 6); m.box(-.26, .26, 0, 1, 0, .11, 'btdf')
for a, b in zip(X, X[1:]): c = (b - a) * .18; [m.face([(p, 0, z0), (q, 0, z1), (q, 1, z1), (p, 1, z0)]) for p, q, z0, z1 in ((a, a + c, .11, .11), (a + c, a + c * 1.6, .11, .075), (a + c * 1.6, b - c * 1.6, .075, .075), (b - c * 1.6, b - c, .075, .11), (b - c, b, .11, .11))]
m.face([(-.26, 0, .11), (-.24, 0, .11), (-.24, 1, .11), (-.26, 1, .11)]); m.face([(.24, 0, .11), (.26, 0, .11), (.26, 1, .11), (.24, 1, .11)]); m.out('pilShaft')
M().box(-.26, .26, 0, 1, 0, .11, 'btd').out('pilPlain')
m = M(); m.box(-.26, .26, -.02, .78, 0, .10, 'btd'); m.relief('capital', -.40, .40, 0, .70, .08, .42, 7, 7); m.run([(.70, 0), (.70, .27), (.74, .30), (.80, .30), (.80, 0)], -.12, .12); m.out('capCor')
m = M(); m.box(-.26, .26, -.02, .6, 0, .10, 'btd'); m.relief('geocap', -.36, .36, 0, .62, .05, .5, 6, 6); m.run([(.60, 0), (.60, .20), (.64, .24), (.72, .24), (.72, 0)], -.16, .16); m.out('capGeo')
M().run([(0, .11), (.02, .14), (.05, .14), (.06, .12), (.20, .12), (.24, .17), (.28, .19), (.30, .22), (.36, .22), (.36, 0)], -.26, .26).out('capTus')
def ring(m, y, z, r, k=1): return m
m = M(50); m.floor = 0; m.box(-.36, .36, 0, .14, -.36, .36, ''); m.lathe([(.34, .14), (.36, .18), (.34, .23), (.29, .25), (.29, .28), (.31, .31), (.29, .34), (.255, .36)], 14); m.out('colBase', False)
m = M(50); m.lathe([(.255, 0), (.25, .35), (.215, 1)], 14); m.out('colShaft', False)
m = M(50); m.lathe([(.215, 0), (.24, .02), (.24, .05), (.215, .06), (.215, .5)], 14); [m.relief('capital', -.36, .36, .06, .66, .13, .42, 9, 8, r) for r in (0, pi / 2, -pi / 2)]; m.box(-.33, .33, .64, .76, -.33, .33, ''); m.out('colCap', False)
m = M(50); m.lathe([(.115, 0), (.13, .02), (.13, .06), (.10, .09), (.095, .55), (.085, 1.05), (.11, 1.07), (.11, 1.10), (.09, 1.12), (.13, 1.26), (.15, 1.28)], 8); m.box(-.17, .17, 1.28, 1.36, -.17, .17, ''); m.out('colS', False)       # slim column of a loggia

# ---- cornice pieces -----------------------------------------------------------------------------------------
M().box(-.07, .07, -.13, 0, 0, .12, 'bt').out('dentil')
m = M(); scroll(m, .15, .20, .40, 0, 0, 1); m.out('modil')
m = M(); scroll(m, .20, .62, .62); m.box(-.14, .14, 0, .06, 0, .68, 'bt'); m.relief('lion', -.09, .09, -.50, -.27, .19, .6, 3, 4); m.out('console')
M().relief('rose', -.22, .22, -.22, .22, .0, .8, 5, 5).out('rose'); M().box(-.36, .36, -.36, .36, 0, .05, 'b', .02).relief('boss', -.31, .31, -.31, .31, .05, .5, 4, 4).out('boss')
m = M(); m.box(-.62, .62, -.40, .40, 0, .05, 'b', .02); m.orn('cupid', -.55, .55, -.35, .35, .055); m.out('panelC'); m = M(); m.box(-1.0, 1.0, -.52, .52, 0, .05, 'b', .02); m.orn('frieze', -.94, .94, -.46, .46, .055); m.out('panelF')
M().relief('shield', -.55, .55, -.62, .62, .02, .8, 9, 10).out('shield')
M(50).box(-.20, .20, 0, .16, -.20, .20, '').lathe([(.10, .16), (.07, .22), (.09, .28), (.22, .42), (.27, .60), (.24, .74), (.20, .78), (.23, .82), (.12, .90), (.05, .96), (.06, 1.02), (0, 1.08)], 10).out('urn', False)
M(20).box(-.24, .24, 0, .30, -.24, .24, '', 0).lathe([(.20, .30), (.20, .38), (.15, .42), (.075, 1.55), (0, 1.72)], 4, 0, 0, pi / 4, 2 * pi + pi / 4, 0).out('obelisk', False)
M(50).lathe([(r, y) for r, y in BAL], 6).out('baluster', False)
m = M(); m.box(-3, 3, 0, 1.5, -.45, -.449, 'flrtd') if 0 else None; X = 3.0; m.face([(-X, 0, .04), (X, 0, .04), (0, 1.45, .04)]); m.face([(X, 0, -.5), (-X, 0, -.5), (0, 1.45, -.5)]); m.run([(a - .26, z * 1.3) for a, z in HOOD], -X - .02, X + .02); m.path([(0, -.5), (0, .22), (.08, .25), (.10, .34), (.17, .38), (.20, .42), (.26, .42), (.27, .3), (.27, -.5)], [(-X - .35, -.03), (0, 1.52), (X + .35, -.03)])
[m.box(s * (.45 + .42 * i) - .07, s * (.45 + .42 * i) + .07, 1.52 - (.45 + .42 * i) * .463 - .20, 1.52 - (.45 + .42 * i) * .463 - .02, .04, .20, 'bt') for s in (-1, 1) for i in range(6)]; m.relief('shield', -.42, .42, .10, 1.05, .04, .7, 7, 8); [m.orn('swag', 0, 0, 0, 0, 0, (1 / 12, 3 / 12), (0, 1), CUT, [(s * 1.0 - .55, .12, .06), (s * 1.0 + .55, .12, .06), (s * 1.0 + .55, .62, .06), (s * 1.0 - .55, .62, .06)]) for s in (-1, 1)]; m.out('gable')
m = M(); m.orn('balus', -1, 1, 0, .58, .06, mat=CUT); m.face([(1, 0, -.06), (-1, 0, -.06), (-1, .58, -.06), (1, .58, -.06)], [uvc('balus', 1, 0), uvc('balus', 0, 0), uvc('balus', 0, 1), uvc('balus', 1, 1)]); m.F[-1] = (*m.F[-1][:2], CUT, 1., None); m.out('balus', False)
m = M(50); R = .19; A = [(R * cos(a), -.30 + R * sin(a)) for a in np.linspace(0, pi, 5)]; [m.face([(b[0], b[1], .24), (a[0], a[1], .24), (a[0], 0, .24), (b[0], 0, .24)]) or m.face([(a[0], a[1], 0), (a[0], a[1], .24), (b[0], b[1], .24), (b[0], b[1], 0)]) for a, b in zip(A, A[1:])]; [m.box(*sorted((s * R, s * .26)), -.34, 0, 0, .24, 'bt' + ('r' if s > 0 else 'l')) for s in (-1, 1)]; [m.face([(x0, -.56, .02), (x1, -.56, .02), (x1, -.34, .24), (x0, -.34, .24)]) for x0, x1 in ((-.26, -R), (R, .26))]; m.out('arcature')
# ---- balconies ----------------------------------------------------------------------------------------------
B2 = 1.18; D = .95
def slab(m, y=0, w=B2, d=D): p = [(y - .20, d - .16), (y - .15, d - .13), (y - .13, d - .05), (y - .08, d - .04), (y - .06, d), (y, d)]; [m.face([(-w - (z0 - d), y0, 0) if 0 else (-w + (d - z0), y0, z0), (w - (d - z0), y0, z0), (w - (d - z1), y1, z1), (-w + (d - z1), y1, z1)]) or m.face([(-w + d - z0, y0, 0), (-w + d - z0, y0, z0), (-w + d - z1, y1, z1), (-w + d - z1, y1, 0)]) or m.face([(w - d + z0, y0, z0), (w - d + z0, y0, 0), (w - d + z1, y1, 0), (w - d + z1, y1, z1)]) for (y0, z0), (y1, z1) in zip(p, p[1:])]; m.face([(-w, y, d), (w, y, d), (w, y, 0), (-w, y, 0)]); m.face([(-w + .16, y - .2, 0), (w - .16, y - .2, 0), (w - .16, y - .2, d - .16), (-w + .16, y - .2, d - .16)])
m = M(50); slab(m); [scroll(m, .20, .62, .72, s * (B2 - .32), -.20) for s in (-1, 1)]; w, d = B2 - .10, D - .10
m.box(-w - .07, w + .07, 0, .09, d - .07, d + .07, 'd'); m.box(-w - .08, w + .08, .68, .80, d - .08, d + .08, ''); [m.box(s * w - .09, s * w + .09, 0, .84, d - .09, d + .09, 'd') or m.box(s * w - .07, s * w + .07, 0, .09, 0, d - .09, 'dfb') or m.box(s * w - .08, s * w + .08, .68, .80, 0, d - .09, 'fb') for s in (-1, 1)]
[m.lathe([(r, y * 1.02 + .09) for r, y in BALL], 5, x, d) for x in np.linspace(-w + .25, w - .25, 7)]; [m.lathe([(r, y * 1.02 + .09) for r, y in BALL], 5, s * w, z) for s in (-1, 1) for z in (.2, .5)]; m.out('balS')
def ironbal(cell, belly=0, br=1):
    m = M(50); y0 = 0; m.box(-B2, B2, -.10, 0, 0, D - .06, 'b'); m.run([(-.12, 0), (-.12, D - .05), (-.09, D - .02), (-.03, D - .02), (-.02, D - .05), (0, D - .06)], -B2 + D - .06, B2 - D + .06) if 0 else None; w, d = B2 - .04, D - .10; h = 1.0; ys = np.linspace(0, 1, 5 if belly else 2); off = lambda t: belly * sin(pi * min(1, t * 1.25)) ** 1.0 * (1 if t < .8 else 0)
    for t0, t1 in zip(ys, ys[1:]):
        a, b = off(t0), off(t1); y0, y1 = .05 + t0 * (h - .05), .05 + t1 * (h - .05)
        for sgn in (1,): m.orn(cell, 0, 0, 0, 0, 0, (0, 1 if cell != 'iron3' else 1), (t0, t1), ICUT, [(-w - a, y0, d + a), (w + a, y0, d + a), (w + b, y1, d + b), (-w - b, y1, d + b)])
        m.orn(cell, 0, 0, 0, 0, 0, (0, .375 if cell == 'iron1' else .25), (t0, t1), ICUT, [(-w - a, y0, 0), (-w - a, y0, d + a), (-w - b, y1, d + b), (-w - b, y1, 0)]); m.orn(cell, 0, 0, 0, 0, 0, (0, .375 if cell == 'iron1' else .25), (t0, t1), ICUT, [(w + a, y0, d + a), (w + a, y0, 0), (w + b, y1, 0), (w + b, y1, d + b)])
    m.m(IRON); m.box(-w - .03, w + .03, h, h + .035, d - .03, d + .03, ''); [m.box(s * w - .03, s * w + .03, h, h + .035, 0, d - .03, 'fb') or m.box(s * w - .018, s * w + .018, 0, h, d - .018, d + .018, 'td') or m.lathe([(.02, h + .03), (.045, h + .08), (0, h + .13)], 6, s * w, d) for s in (-1, 1)]
    if br: [m.orn('scroll', 0, 0, 0, 0, 0, (0, 1), (0, 1), ICUT, [(s * (B2 - .3), -.80, 0), (s * (B2 - .3), -.80, .78), (s * (B2 - .3), -.10, .78), (s * (B2 - .3), -.10, 0)]) for s in (-1, 1)]
    else: m.m(WALL); [scroll(m, .16, .45, .6, s * (B2 - .32), -.10) for s in (-1, 1)]
    return m
ironbal('iron1').out('balI1'); ironbal('iron2', .16, 0).out('balI2'); ironbal('iron3', 0, 0).out('balI3')
m = M(50); w = WW + .1; m.orn('iron1', 0, 0, 0, 0, 0, (0, .5), (0, 1), ICUT, [(-w, -HH + .02, .22), (w, -HH + .02, .22), (w, -HH + .72, .22), (-w, -HH + .72, .22)]); m.m(IRON); m.box(-w, w, -HH + .72, -HH + .75, .20, .24, ''); [m.orn('iron1', 0, 0, 0, 0, 0, (0, .125), (0, 1), ICUT, [(s * w, -HH + .02, 0), (s * w, -HH + .02, .22), (s * w, -HH + .72, .22), (s * w, -HH + .72, 0)]) or m.box(s * w - .015, s * w + .015, -HH + .72, -HH + .75, 0, .2, 'fb') for s in (-1, 1)]; m.out('french')   # railing right before the window
# ---- loggia bay: slab, arch on slim columns; width 3 between column axes, stretched in the game
L2 = 1.5; Z = .95; m = M(50); m.floor = None; m.box(-L2, L2, -.24, 0, 0, Z + .16, 'blr'); m.box(-L2, L2, -.32, -.24, 0, Z + .08, 'blrt'); R = L2 - .17; yc = 2.02; A = [(R * cos(a), yc + R * .72 * sin(a)) for a in np.linspace(0, pi, 13)]; top = 3.25
for z, sg in ((Z + .10, 1), (Z - .12, -1)): [m.face([(a[0], a[1], z), (a[0], top, z), (b[0], top, z), (b[0], b[1], z)][::-sg] if 0 else [(b[0], b[1], z), (a[0], a[1], z), (a[0], top, z), (b[0], top, z)][::sg]) for a, b in zip(A, A[1:])]; [m.face([(s * R, yc - 0, z), (s * L2, yc, z), (s * L2, top, z), (s * R, top, z)][::int(s * sg)]) for s in (-1, 1)]
[m.face([(a[0], a[1], Z - .12), (a[0], a[1], Z + .10), (b[0], b[1], Z + .10), (b[0], b[1], Z - .12)]) for a, b in zip(A, A[1:])]; m.path([(0, Z + .10), (0, Z + .16), (.10, Z + .16), (.13, Z + .10)], A[::-1]); m.box(-L2, L2, top, top + .10, 0, Z + .14, 'blr'); m.run([(top + .10 + a, z + Z - .02) for a, z in HOOD], -L2, L2, False); m.face([(-L2, top, 0), (L2, top, 0), (L2, top, Z), (-L2, top, Z)]) if 0 else None
m.face([(-L2, top + .33, Z - .02), (L2, top + .33, Z - .02), (L2, top + .33, 0), (-L2, top + .33, 0)]); m.box(-L2, L2, 0, .08, Z - .07, Z + .07, 'dlr'); m.box(-L2, L2, .68, .79, Z - .07, Z + .07, 'lr'); [m.lathe([(r, y * 1.02 + .08) for r, y in BALL], 5, x, Z) for x in np.linspace(-L2 + .36, L2 - .36, 7)]; scroll(m, .24, .55, .85, -L2, -.32); scroll(m, .24, .55, .85, L2, -.32); m.orn('boss', -.15, .15, 3.0, 3.22, Z + .165) if 0 else None; m.out('logBay')
m = M(50); m.box(-.15, .15, 0, .80, Z - .15, Z + .15, 'd'); m.add(M(50).lathe([(.115, 0), (.13, .02), (.13, .06), (.10, .09), (.092, .5), (.082, .92), (.11, .94), (.11, .97), (.09, .99), (.14, 1.12)], 8), 0, .80, Z); m.box(-.17, .17, 1.92, 2.02, Z - .15, Z + .13, ''); m.out('logCol')
m = M(50); zc, zr = Z * .46, Z * .46 - .02; A = [(zc + zr * cos(a), 2.02 + .62 * sin(a)) for a in np.linspace(0, pi, 7)]
for a, b in zip(A, A[1:]): [m.face([(x, a[1], a[0]), (x, b[1], b[0]), (x, 3.25, b[0]), (x, 3.25, a[0])][::-g]) for x, g in ((-.10, 1), (.10, -1))]; m.face([(-.10, a[1], a[0]), (.10, a[1], a[0]), (.10, b[1], b[0]), (-.10, b[1], b[0])])
m.box(-.09, .09, .68, .79, 0, Z, 'b'); m.box(-.09, .09, 0, .08, 0, Z, 'bd'); [m.lathe([(r, y * 1.02 + .08) for r, y in BALL], 5, 0, z) for z in (.25, .6)]; m.out('logSide')
# ---- portals: opening 1.7 wide, 2.9 high, foot at y = 0 -----------------------------------------------------
def doors(m, z=.05, h=2.9, w=.85, tint=.42, fan=1):
    y1 = h - (.62 if fan else 0); m.m(WOOD, tint); m.box(-w, w, 0, h, 0, z - .03, 'bd'); m.tint = tint
    for s, c in ((-1, 0), (1, 1)): x0, x1 = (-w + .02, -.012) if s < 0 else (.012, w - .02); m.box(x0, x1, .03, y1 - .03, 0, z, 'b'); m.orn('door1' if fan else 'door2', x0, x1, .03, y1 - .03, z + .002, (0, 1) if s < 0 else (1, 0), (0, 1), DOOR)
    m.box(-.035, .035, .05, y1 - .05, z, z + .03, 'bd'); m.m(GILT, .9); [m.tube([(s * .10, 1.0, z), (s * .10, 1.02, z + .07), (s * .10, 1.30, z + .07), (s * .10, 1.32, z)], .013, 5) for s in (-1, 1)]
    if fan: m.m(GLASS); m.face([(-w + .06, y1 + .04, z - .01), (w - .06, y1 + .04, z - .01), (w - .06, h - .05, z - .01), (-w + .06, h - .05, z - .01)]); m.orn('iron3', -w + .06, w - .06, y1 + .04, h - .05, z + .012, (0, .72), (0, 1), ICUT)
    m.m(WALL)
m = M(); m.floor = 0; doors(m); m.path(ARCH, [(-.85, 0), (-.85, 2.9), (.85, 2.9), (.85, 0)]); [m.box(s * 1.24 - .20, s * 1.24 + .20, 0, .5, 0, .26, 'bd', .02) or m.box(s * 1.24 - .17, s * 1.24 + .17, .5, 2.85, 0, .20, 'btd') or m.orn('post2', s * 1.24 - .13, s * 1.24 + .13, .58, 1.95, .205) or scroll(m, .26, .62, .42, s * 1.24, 3.28) for s in (-1, 1)]; m.box(-1.44, 1.44, 3.08, 3.36, 0, .22, 'bt'); m.orn('rinceau', -1.05, 1.05, 3.10, 3.34, .226, (0, .55)); m.run([(3.36 + a * 1.5, z * 1.7) for a, z in HOOD], -1.40, 1.40); m.relief('shield', -.42, .42, 3.42, 4.36, .10, .8, 8, 9); m.out('portalA')
m = M(50); m.floor = 0; doors(m, tint=.36); m.path(ARCH, [(-.85, 0), (-.85, 2.9), (.85, 2.9), (.85, 0)])
for s in (-1, 1): m.box(s * 1.35 - .27, s * 1.35 + .27, 0, .55, 0, .72, 'bd', .03); m.lathe([(.22, .55), (.22, .62), (.185, .68), (.18, 1.4), (.155, 3.0), (.18, 3.02), (.18, 3.05)], 12, s * 1.35, .42); m.relief('geocap', -.21 + s * 1.35, .21 + s * 1.35, 3.05, 3.42, .50, .4, 6, 5); m.box(s * 1.35 - .2, s * 1.35 + .2, 3.05, 3.42, 0, .52, 'btd'); m.box(s * 1.35 - .2, s * 1.35 + .2, .55, 3.05, 0, .12, 'btd')
m.box(-1.62, 1.62, 3.42, 3.76, 0, .66, 'b'); m.orn('chain', -1.55, 1.55, 3.45, 3.73, .665, (0, .5)); m.run([(3.76 + a * 1.4, z * 1.2 + (.62 if a > 0 or z > 0 else 0)) for a, z in HOOD[1:-1]] + [(3.76 + .24 * 1.4, 0)], -.98, .98); y = 4.09; X = 1.88; [m.path([(0, 0), (0, .80), (.09, .84), (.11, .95), (.18, .97), (.19, 0)], [(-X, y), (0, y + .72), (X, y)])]; m.face([(-X, y, .62), (X, y, .62), (0, y + .72, .62)]); m.relief('shell', -.5, .5, y + .03, y + .52, .62, .5, 8, 4); m.out('portalB')
m = M(); m.floor = 0; doors(m, h=2.9, fan=0, tint=.33); [m.box(s * 1.06 - .19, s * 1.06 + .19, 0, 3.0, 0, .16, 'bd') or m.orn('post1', s * 1.06 - .17, s * 1.06 + .17, .35, 1.9, .165) or m.orn('post1', s * 1.06 - .17, s * 1.06 + .17, 1.9, 2.98, .165, (0, 1), (0, .7)) for s in (-1, 1)]; R0, R1 = .87, 1.25; A = np.linspace(pi, 0, 13); m.box(-1.32, 1.32, 2.96, 3.10, 0, .20, 'b')
for i, (a, b) in enumerate(zip(A, A[1:])): q = [(R0 * cos(a), 3.1 + R0 * sin(a), .14), (R0 * cos(b), 3.1 + R0 * sin(b), .14), (R1 * cos(b), 3.1 + R1 * sin(b), .14), (R1 * cos(a), 3.1 + R1 * sin(a), .14)]; m.orn('chain', 0, 0, 0, 0, 0, (i * .0357, (i + 1) * .0357), (0, 1), ORN, q)
m.path([(0, 0), (0, .2), (.09, .22), (.12, .17), (.12, 0)], [(R1 * cos(a), 3.1 + R1 * sin(a)) for a in A]); m.path([(0, .14), (0, .02)], [(R0 * cos(a), 3.1 + R0 * sin(a)) for a in A], ends=False) if 0 else None; m.relief('shell', -.86, .86, 3.10, 3.95, .02, .35, 9, 5); m.out('portalG')
m = M(50); m.floor = 0; doors(m, tint=.4); m.path(ARCH, [(-.85, 0), (-.85, 2.9), (.85, 2.9), (.85, 0)])     # two bearded giants carry the balcony over the door
for s in (-1, 1): m.box(s * 1.34 - .32, s * 1.34 + .32, 0, 1.15, 0, .46, 'bd', .03); m.box(s * 1.34 - .32, s * 1.34 + .32, 1.15, 3.12, 0, .10, 'btd'); m.relief('atlas', s * 1.34 - .5, s * 1.34 + .5, 1.12, 3.12, .08, .62, 9, 15); m.box(s * 1.34 - .36, s * 1.34 + .36, 3.08, 3.24, 0, .62, 'b', .02)
m.box(-1.75, 1.75, 3.24, 3.52, 0, .62, 'b'); m.orn('vine', -1.7, 1.7, 3.26, 3.50, .625, (0, .7)); m.run([(3.52 + a, z * 1.1 + .6) for a, z in HOOD[1:-1]] + [(3.75, 0)], -1.12, 1.12); m.relief('mask', -.24, .24, 2.88, 3.45, .10, .7, 7, 9); m.out('portalC')
m = M(); [m.box(-1.35 - .3 * i, 1.35 + .3 * i, -.16 * (i + 1), -.16 * i, 0, .45 + .32 * i, 'b') for i in range(5)]; m.out('steps')
# ---- small things on walls ---------------------------------------------------------------------------------
m = M(50).m(IRON); m.box(-.05, .05, -.12, .12, 0, .03, 'b'); m.tube([(0, -.05, .02), (0, .0, .18), (0, .16, .30), (0, .22, .34)], .014); m.lathe([(0, -.24), (.05, -.22), (.075, -.16)], 6, 0, .34); [m.tube([(.075 * sin(a), -.16, .34 + .075 * cos(a)), (.10 * sin(a), .10, .34 + .10 * cos(a))], .007, 3) for a in np.arange(6) * pi / 3]; m.lathe([(.13, .10), (.12, .13), (.05, .20), (.02, .22), (.025, .25), (0, .28)], 6, 0, .34); m.m(GLOW); m.lathe([(.07, -.16), (.092, .10)], 6, 0, .34); m.out('lamp')
m = M(50).m(IRON, 1.5); m.lathe([(.055, 0), (.055, 1)], 6, 0, .10); m.out('pipe'); m = M(50).m(IRON, 1.5); m.lathe([(.055, 0), (.13, .16), (.13, .34)], 6, 0, .12); m.tube([(0, .3, .12), (0, .42, .3)], .05, 6); m.out('hopper')
m = M(50).m(IRON, 2.2); m.tube([(0, -.3, .02), (0, 0, .22)], .03, 6) if 0 else None; m.tube([(0, 0, .02), (0, 2.6, 1.25)], .028, 6); m.m(GILT); m.lathe([(0, 0), (.05, .04), (0, .12)], 6, 0, 1.25, y=2.58); F = lambda u, v: (.06 * sin(u * 7) * u + 0, 2.45 - 1.15 * v - .10 * u * u - .22 * u, 1.18 - .53 * v + 0) if 0 else None
def cloth(u, v): return np.array((u * 1.55, 2.50 - v * 1.0 - .26 * u ** 1.3 + .02 * sin(u * 9), 1.2 - .46 * v + .11 * sin(u * 6.5 + v) * (.3 + u)))
def flagcol(u, v):
    if abs(u - .5) < .07 or abs(v - .5) < .10: return RED
    a, b = abs(abs(u - .5) - .285), abs(abs(v - .5) - .30); return RED if (a < .028 and b < .125) or (b < .042 and a < .083) else WALL
U = sorted({0, .132, .187, .243, .298, .43, .57, .702, .757, .813, .868, 1}); Vv = sorted({0, .075, .158, .242, .325, .4, .6, .675, .758, .842, .925, 1})
for a, b in zip(U, U[1:]):
    for c, d in zip(Vv, Vv[1:]): m.m(flagcol((a + b) / 2, (c + d) / 2), 1.99); q = [cloth(a, d), cloth(b, d), cloth(b, c), cloth(a, c)]; m.face(q)
m.out('flag', False)
# ---- corner towers and domes: radius 1 ---------------------------------------------------------------------
def rib_dome(m, prof, n, y, mat, tint):
    m.m(mat, tint); m.lathe(prof, n * 2, 0, 0, y=y)
    for i in range(n): a = 2 * pi * i / n; m.tube([((r + .01) * sin(a), y + yy, (r + .01) * cos(a)) for r, yy in prof], .035, 3)
    return m
def drum(m, n, y0, y1, r, win=1, col=1):
    s = 2 * r * tan(pi / n) / 2
    for i in range(n):
        f = M(); f.box(-s, s, y0, y1, 0, r, 'lrbtd' if 0 else 'blrtd'); hw = s * .42; yb, yt = y0 + (y1 - y0) * .16, y0 + (y1 - y0) * .62
        if win: f.m(GLASS); P = [(-hw, yb), (hw, yb)] + [(hw * cos(a), yt + hw * sin(a)) for a in np.linspace(0, pi, 7)]; f.face([(x, y, r + .012) for x, y in P]); f.m(WALL); f.path([(0, r + .01), (0, r + .06), (s * .22, r + .06), (s * .22, r)], [(-hw, yb)] + [(-hw * cos(a), yt + hw * sin(a)) for a in np.linspace(0, pi, 7)] + [(hw, yb)]); f.box(-hw * 1.4, hw * 1.4, yb - .07, yb, r, r + .09, 'b')
        if col: f.lathe([(.075, y0), (.075, y0 + .08), (.05, y0 + .12), (.048, y1 - .14), (.08, y1 - .06), (.08, y1)], 6, s, r - .01, -pi / 2, pi / 2)
        m.add(f, ry=2 * pi * i / n)
m = M(50); drum(m, 8, 0, 1.35, .95); m.m(WALL); m.lathe([(.98, 1.33), (1.0, 1.38), (1.0, 1.44), (1.12, 1.50), (1.14, 1.57), (0.9, 1.60)], 16); rib_dome(m, [(.98, 0), (1.0, .18), (.95, .42), (.82, .70), (.60, .93), (.34, 1.08), (.20, 1.16)], 8, 1.58, ROOF, 1); m.m(WALL); m.lathe([(.22, 2.70), (.20, 2.74), (.17, 2.76), (.17, 3.05), (.24, 3.08), (.24, 3.12)], 8); m.m(ROOF); m.lathe([(.23, 3.12), (.19, 3.24), (.06, 3.42), (.03, 3.80)], 8); m.m(GILT); m.lathe([(0, 3.76), (.06, 3.82), (0, 3.90)], 6); m.tube([(0, 3.88, 0), (0, 4.3, 0)], .012, 4); m.out('domeR', False)
m = M(30); m.box(-1, 1, 0, .25, -1, 1, ''); m.box(-.86, .86, .25, 1.7, -.86, .86, 'fblrt' if 0 else ''); m.box(-1.04, 1.04, 1.7, 1.9, -1.04, 1.04, '')
for i in range(4): f = M(); f.m(GLASS); f.face([(-.32, .45, .87), (.32, .45, .87)] + [(.32 * cos(a), 1.15 + .32 * sin(a), .87) for a in np.linspace(0, pi, 7)]); f.m(WALL); f.path([(0, .86), (0, .95), (.13, .95), (.13, .86)], [(-.32, .45)] + [(-.32 * cos(a), 1.15 + .32 * sin(a)) for a in np.linspace(0, pi, 7)] + [(.32, .45)]); [f.box(s * .70 - .1, s * .70 + .1, .25, 1.7, .86, .93, 'btd') for s in (-1, 1)]; m.add(f, ry=i * pi / 2)
for i in range(4): m.add(M(20).box(-.09, .09, 0, .12, -.09, .09, 'd').lathe([(.09, .12), (.04, .5), (0, .58)], 4, a0=pi / 4, a1=2 * pi + pi / 4), .9 * (1 if i % 2 else -1), 1.9, .9 * (1 if i < 2 else -1))
drum(m, 8, 1.9, 2.7, .62); m.m(WALL); m.lathe([(.66, 2.68), (.76, 2.74), (.78, 2.82), (.6, 2.84)], 8, a0=pi / 8, a1=2 * pi + pi / 8); m.m(ROOF); m.lathe([(.62, 2.82), (.40, 3.0), (.26, 3.3), (.14, 4.1), (.04, 5.2)], 8, a0=pi / 8, a1=2 * pi + pi / 8); m.m(GILT); m.lathe([(0, 5.1), (.08, 5.2), (0, 5.32)], 6); [m.box(-.02 - w_, .02 + w_, 5.3 + a, 5.3 + b, -.02, .02, '') for a, b, w_ in ((0, .4, 0), (.18, .22, .11))]; m.out('spire', False)
# ---- churches ------------------------------------------------------------------------------------------------
m = M(50); drum(m, 12, 0, 1.75, .96); m.m(WALL); m.lathe([(1.0, 1.70), (1.0, 1.76), (1.06, 1.80), (1.10, 1.90), (1.12, 1.96), (.95, 1.97)], 24); n = 12
for i in range(n): f = M(); s = 2 * tan(pi / n) / 2; f.orn('chain', -s, s, 1.52, 1.68, .985, (i / 14, (i + 1) / 14)); m.add(f, ry=2 * pi * i / n)
m.ang = 25; m.m(ROOF); m.lathe([(1.14, 1.95), (.06, 3.75)], 12, a0=pi / 12, a1=2 * pi + pi / 12); [m.tube([(1.17 * sin(a), 1.96, 1.17 * cos(a)), (.06 * sin(a), 3.76, .06 * cos(a))], .022, 3) for a in np.arange(12) * pi / 6 + pi / 12]
m.m(WALL); m.lathe([(.08, 3.70), (.10, 3.76), (.05, 3.82)], 8); m.m(GILT); m.lathe([(0, 3.80), (.07, 3.87), (0, 3.94)], 8); m.box(-.016, .016, 3.9, 4.42, -.012, .012, ''); m.box(-.12, .12, 4.18, 4.215, -.012, .012, ''); m.out('chDome', False)
CW, CH = .24, 1.5
m = M(); hw = .24; A = [(-hw * cos(a), 1.5 - .22 + .22 * sin(a)) for a in np.linspace(0, pi, 9)]; P = [(-hw, -1.5)] + A + [(hw, -1.5)]; m.path([(0, 0), (0, .06), (.05, .09), (.08, .06)], P, ends=False); m.path([(.30, .06), (.33, .10), (.38, .10), (.40, 0)], P); 
for a, b, s in ((-1.5, 1.28, -1), (-1.5, 1.28, 1)): x0 = hw + .08; m.orn('post1', *((x0, x0 + .22) if s > 0 else (-x0 - .22, -x0)), a, b, .06, (0, 1), (0, 1))
AA = np.linspace(pi, 0, 9)
for i, (a, b) in enumerate(zip(AA, AA[1:])): f = lambda r, t: (r * cos(t) , 1.28 + (r - .02) * sin(t), .06); m.orn('chain', 0, 0, 0, 0, 0, (i / 28, (i + 1) / 28), (0, 1), ORN, [f(.32, a), f(.32, b), f(.54, b), f(.54, a)])
m.box(-.72, .72, -1.72, -1.52, 0, .16, 'b', .03); m.relief('star2', -.2, .2, 1.98, 2.5, .02, .6, 3, 4); m.out('chWin')
m = M(50); m.lathe([(.06, 0), (.06, 1)], 6, -.075, .02, -pi / 2, pi / 2); m.lathe([(.06, 0), (.06, 1)], 6, .075, .02, -pi / 2, pi / 2); m.box(-.16, .16, 0, 1, 0, .035, 'btd'); m.out('chCol')
M(50).box(-.20, .20, 0, .12, 0, .14, 'b', .02).lathe([(.10, .12), (.10, .17), (.07, .22)], 6, -.075, .02, -pi / 2, pi / 2).lathe([(.10, .12), (.10, .17), (.07, .22)], 6, .075, .02, -pi / 2, pi / 2).out('chBase')
M(50).lathe([(.06, 0), (.09, .06), (.07, .10), (.11, .20)], 6, -.085, .02, -pi / 2, pi / 2).lathe([(.06, 0), (.09, .06), (.07, .10), (.11, .20)], 6, .085, .02, -pi / 2, pi / 2).box(-.22, .22, .20, .30, 0, .17, 'b').out('chCap')
A = [(-cos(a), sin(a)) for a in np.linspace(0, pi, 15)]; M(50).path([(-.09, 0), (-.09, .035), (-.07, .07), (-.02, .085), (.0, .05), (.02, .085), (.07, .07), (.09, .035), (.09, 0)], A).out('chArch')
m = M(50); m.floor = 0; m.m(WOOD, .30); m.box(-.7, .7, 0, 2.6, 0, .03, 'bd'); [m.orn('door2', *((-.68, -.01) if s < 0 else (.01, .68)), .03, 2.4, .035, (0, 1) if s < 0 else (1, 0), (0, 1), DOOR) for s in (-1, 1)]; m.m(WALL); [m.box(s * .93 - .23, s * .93 + .23, 0, 2.45, 0, .14, 'bd') or m.orn('post1', s * .93 - .19, s * .93 + .19, .3, 2.40, .145) or m.lathe([(.12, 0), (.12, .2), (.08, .28), (.075, 2.2), (.12, 2.35), (.13, 2.5)], 7, s * 1.28, .06, -pi * .6, pi * .6) for s in (-1, 1)]; m.box(-1.45, 1.45, 2.5, 2.66, 0, .24, 'b', .02); AA = np.linspace(pi, 0, 13)
for i, (a, b) in enumerate(zip(AA, AA[1:])): f = lambda r, t: (r * cos(t), 2.66 + r * sin(t), .13); m.orn('vine', 0, 0, 0, 0, 0, (i / 30, (i + 1) / 30), (0, 1), ORN, [f(.80, a), f(.80, b), f(1.18, b), f(1.18, a)])
m.path([(0, 0), (0, .20), (.10, .24), (.16, .18), (.16, 0)], [(1.18 * cos(a), 2.66 + 1.18 * sin(a)) for a in AA]); m.face([(.8 * cos(a), 2.66 + .8 * sin(a), .02) for a in AA][::-1]); m.relief('star2', -.36, .36, 2.70, 3.40, .02, .5, 4, 5); m.out('chPortal')
m = M(); m.box(-.12, .12, -.9, .9, 0, .10, 'b', .02); [m.box(s * .33 - .21, s * .33 + .21, .22, .46, 0, .10, 'b', .02) for s in (-1, 1)]; m.relief('boss', -.26, .26, .08, .60, .08, .6, 4, 4); m.path([(0, 0), (0, .05), (.05, .07), (.08, .04), (.08, 0)], [(-.66, -1.02), (-.66, 1.02), (.66, 1.02), (.66, -1.02)], True); m.out('chCross')
m = M(); [m.box(-.62 + s * .0, .62, 0, .12, -.62, .62, '') for s in (1,)]; [m.add(M(50).lathe([(.10, 0), (.10, .08), (.075, .12), (.07, 1.1), (.11, 1.22), (.11, 1.3)], 7), a * .48, .12, b * .48) for a in (-1, 1) for b in (-1, 1)]
for i in range(4): f = M(); A = [(.40 * cos(a), 1.42 + .34 * sin(a)) for a in np.linspace(0, pi, 9)]; [f.face([(b[0], b[1], .58), (a[0], a[1], .58), (a[0], 1.95, .58), (b[0], 1.95, .58)]) or f.face([(b[0], b[1], .40), (b[0], b[1], .58), (a[0], a[1], .58), (a[0], a[1], .40)]) for a, b in zip(A, A[1:])]; [f.box(*sorted((s * .40, s * .58)), 1.42, 1.95, .40, .58, 'lr' if 0 else '') for s in (-1, 1)]; m.add(f, ry=i * pi / 2)
m.run([(1.93, .0), (1.93, .60), (2.02, .70), (2.06, .70)], -.0, .0) if 0 else m.box(-.68, .68, 1.93, 2.05, -.68, .68, ''); m.m(ROOF); m.lathe([(.98, 2.05), (0, 3.1)], 4, a0=pi / 4, a1=2 * pi + pi / 4); m.m(GILT, .7); m.lathe([(.24, 1.02), (.21, 1.08), (.15, 1.3), (.07, 1.42), (0, 1.45)], 10); m.m(GILT); m.box(-.014, .014, 3.05, 3.55, -.01, .01, ''); m.box(-.10, .10, 3.35, 3.38, -.01, .01, ''); m.out('chBell', False)

# ---- one file for all ---------------------------------------------------------------------------------------
buf, views, acc, meshes, nodes = b'', [], [], [], []
def put(a, tp, ct, tgt, mm=0, norm=False):
    global buf; b = a.tobytes(); b += b'\0' * (-len(b) % 4); views.append(dict(buffer=0, byteOffset=len(buf), byteLength=len(b), target=tgt)); buf += b; d = dict(bufferView=len(views) - 1, componentType=ct, count=a.shape[0] if tp != 'SCALAR' else a.size, type=tp)
    if mm: d['min'], d['max'] = a.min(0).tolist(), a.max(0).tolist()
    acc.append(d); return len(acc) - 1
tot = 0
for k, (P, N, UV, C, I) in PARTS.items(): meshes.append(dict(name=k, primitives=[dict(attributes=dict(POSITION=put(P, 'VEC3', 5126, 34962, 1), NORMAL=put(N, 'VEC3', 5126, 34962), TEXCOORD_0=put(UV, 'VEC2', 5126, 34962), _PART=put(C, 'VEC4', 5121, 34962)), indices=put(I.ravel(), 'SCALAR', 5123, 34963))])); nodes.append(dict(name=k, mesh=len(meshes) - 1)); tot += len(I); print(k, len(P), 'v', len(I), 't', P.min(0).round(2), P.max(0).round(2), 'ao', round(C[:, 0].mean() / 255, 2))
js = json.dumps(dict(asset=dict(version='2.0', generator='grand_kit.py'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(buf))])).encode(); js += b' ' * (-len(js) % 4)
f = HERE + '/../site/models/grand-kit.glb'; open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(buf)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(buf), b'BIN\0') + buf); print(len(PARTS), 'parts', tot, 'tris', os.path.getsize(f) // 1024, 'kB')
