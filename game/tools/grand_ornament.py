"""Ornament sheet for the grand houses: every relief is modelled in 3D (curves, leaves, scans), laid out on one plane and
photographed straight on with Cycles. Out: site/tex/grand-n.webp (normals), site/tex/grand-a.webp (R = ambient occlusion,
G = cut-out, B = height), and /home/user/assets/grand/height.npy for the kit's displaced parts.
Run: /home/user/assets/v/bin/python tools/grand_ornament.py [scale 1 = 2048] [samples]"""
import bpy, sys, os, json, numpy as np
from math import *
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = '/home/user/assets/grand/'; OUT = HERE + '/../site/tex/'
SC = float(sys.argv[1]) if len(sys.argv) > 1 else 1; SPP = int(sys.argv[2]) if len(sys.argv) > 2 else 32
rng = np.random.default_rng(7)
# name: x, y, w, h in pixels of a 2048 sheet (y from the top). The strips run round the whole sheet.
CELL = dict(rinceau=(0, 8, 2048, 160), chain=(0, 184, 2048, 160), vine=(0, 360, 2048, 160), eggs=(0, 536, 2048, 64), key=(0, 616, 2048, 80), beads=(0, 712, 2048, 48), swag=(0, 776, 2048, 192),
  capital=(4, 984, 504, 448), mask=(516, 984, 360, 448), shield=(884, 984, 392, 448), shell=(1284, 984, 496, 248), boss=(1284, 1240, 192, 192), rose=(1484, 1240, 192, 192), lion=(1684, 1240, 104, 104), star=(1684, 1352, 80, 80), atlas=(1796, 984, 248, 448),
  door1=(4, 1440, 250, 604), door2=(260, 1440, 250, 604), post1=(518, 1440, 116, 604), post2=(642, 1440, 116, 604), geocap=(768, 1440, 320, 288), frieze=(1096, 1440, 592, 288), cupid=(1696, 1440, 348, 288),
  iron1=(768, 1736, 512, 148), iron2=(768, 1892, 512, 152), fan=(1288, 1736, 392, 196), scroll=(1688, 1736, 196, 196), iron3=(1288, 1940, 392, 104), balus=(1688, 1940, 356, 104), star2=(1892, 1736, 152, 196))
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
V, Q, T, base = [], [], [], [0]
def put(v, q=None, t=None):
    V.append(np.asarray(v, float)); n = base[0]
    if q is not None and len(q): Q.append(np.asarray(q, int) + n)
    if t is not None and len(t): T.append(np.asarray(t, int) + n)
    base[0] += len(v)
def grid(P):          # P[i][j] -> xyz surface
    P = np.asarray(P, float); a, b = P.shape[:2]; i, j = np.meshgrid(np.arange(a - 1), np.arange(b - 1), indexing='ij'); k = (i * b + j).ravel(); put(P.reshape(-1, 3), np.stack([k, k + b, k + b + 1, k + 1], 1))
def sweep(p, w, prof='round', h=None):   # ribbon along points p (x,y,z), half width w (number or per point); profile across
    p = np.asarray(p, float); d = np.gradient(p[:, :2], axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; n = np.stack([-d[:, 1], d[:, 0]], 1); w = np.broadcast_to(w, len(p)); hh = np.broadcast_to(w if h is None else h, len(p))
    s, z = {'round': (np.cos(np.linspace(pi, 0, 9)), np.sin(np.linspace(pi, 0, 9))), 'flat': ([-1, -1, -.8, .8, 1, 1], [-1, .7, 1, 1, .7, -1]),
      # three cords side by side, the mark of Georgian carving
      'cords': (np.linspace(-1, 1, 25), .35 + .65 * np.abs(np.sin(np.linspace(0, 3 * pi, 25)))), 'gutter': ([-1, -1, -.75, -.5, 0, .5, .75, 1, 1], [-1, .8, 1, .7, .25, .7, 1, .8, -1])}[prof]
    s, z = np.array(s), np.array(z)
    if prof == 'cords': z[0] = z[-1] = -1
    grid(np.stack([p[:, None, 0] + n[:, None, 0] * s * w[:, None], p[:, None, 1] + n[:, None, 1] * s * w[:, None], p[:, None, 2] + z * hh[:, None]], 2))
def ball(x, y, z, rx, ry=None, rz=None, a=0, n=12):
    ry = ry or rx; rz = rz or min(rx, ry); u, v = np.meshgrid(np.linspace(0, 2 * pi, n + 1), np.linspace(0, pi / 2, n // 2 + 1), indexing='ij'); X, Y = rx * np.cos(u) * np.cos(v), ry * np.sin(u) * np.cos(v); grid(np.stack([x + X * cos(a) - Y * sin(a), y + X * sin(a) + Y * cos(a), z + rz * np.sin(v)], 2))
def leaf(x, y, a, L, w, z=0, lobes=4, curl=.5, lift=.25, bend=0):   # acanthus: lobed edge, deep midrib, tip curling out
    s = np.linspace(0, 1, 40); t = np.linspace(-1, 1, 21); S, U = np.meshgrid(s, t, indexing='ij'); env = np.sin(pi * np.clip(S * .92 + .06, 0, 1)) ** .7 * (1 - .35 * S); lob = .72 + .28 * np.abs(np.sin(S * pi * lobes + .4))
    W = w * env * lob; X = L * S + W * np.abs(U) * .35; Yy = W * U; Z = z + lift * L * (np.sin(S * pi * .5) * .6 + curl * np.clip(S - .62, 0, 1) ** 1.2 * 2) - .22 * W * U ** 2 + .10 * W * np.cos(np.abs(U) * pi * 3 + S * pi * lobes) - .16 * w * np.exp(-(U * 7) ** 2) * (1 - S)
    A = a + bend * S; cx = np.cumsum(np.cos(a + bend * s)) * L / 40; cy = np.cumsum(np.sin(a + bend * s)) * L / 40; dx = X - L * S; Px = x + cx[:, None] + np.cos(A) * dx - np.sin(A) * Yy; Py = y + cy[:, None] + np.sin(A) * dx + np.cos(A) * Yy; Z[:, 0] = Z[:, -1] = z - .3 * w; grid(np.stack([Px, Py, Z], 2))
def spiral(x, y, r0, a0, turns, r1=.12, sgn=1, z=0, dz=0, n=70): t = np.linspace(0, 1, n); r = r0 * (1 - t) ** .9 + r1 * r0 * t; a = a0 + sgn * t * turns * 2 * pi; return np.stack([x + r * np.cos(a), y + r * np.sin(a), z + dz * t], 1)
def box(x, y, w, h, z, bev=.03):   # raised panel, centre and half sizes
    P = [(x - w, y - h, -.2), (x + w, y - h, -.2), (x + w, y + h, -.2), (x - w, y + h, -.2)]; P += [(p[0], p[1], z - bev) for p in P[:4]] + [(x + sx * (w - bev), y + sy * (h - bev), z) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = [(i, (i + 1) % 4, (i + 1) % 4 + 4, i + 4) for i in range(4)] + [(i + 4, (i + 1) % 4 + 4, (i + 1) % 4 + 8, i + 8) for i in range(4)] + [(8, 9, 10, 11)]; put(P, f)
def frame(x, y, w, h, r, z=0, prof='round'):   # moulding round a rectangle
    for a, b in (((x - w, y - h), (x + w, y - h)), ((x + w, y - h), (x + w, y + h)), ((x + w, y + h), (x - w, y + h)), ((x - w, y + h), (x - w, y - h))): a, b = np.array(a), np.array(b); d = (b - a) / np.linalg.norm(b - a) * r; p = np.linspace(a - d, b + d, 4); sweep(np.c_[p, np.full(4, z)], r, prof)
def arc(x, y, r, a0, a1, z=0, n=40): t = np.linspace(a0, a1, n); return np.stack([x + r * np.cos(t), y + r * np.sin(t), np.full(n, z)], 1)
def rosette(x, y, r, n=8, z=0, rings=2):
    for k in range(rings, 0, -1):
        R = r * k / rings
        for i in range(n): leaf(x, y, (i + .5 * (k % 2)) / n * 2 * pi, R, R * 2.2 / n, z + (rings - k) * r * .12, 2, .6, .22)
    ball(x, y, z + r * .15, r * .17); 
    for i in range(7): ball(x + r * .12 * cos(i * .9), y + r * .12 * sin(i * .9), z + r * .25, r * .05, n=6)
def grapes(x, y, r, a=0):   # always hanging
    for i in range(6):
        for j in range(6 - i): ball(x + (j - (5 - i) / 2) * .30 * r, y + (.75 - i * .30) * r, .04, r * .19, n=8)
def vineleaf(x, y, a, r):
    for k, (da, l) in enumerate(((0, 1), (.95, .8), (-.95, .8), (1.9, .55), (-1.9, .55))): leaf(x, y, a + da, r * l, r * .34, .02, 3, .4, .16)
def scan(f, turn, cell, crop=None, depth=1.0, clip=None, pad=1.0):   # a real carving, seen from the front
    x0, y0, w, h = cell; before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=RAW + f); new = [o for o in bpy.data.objects if o not in before]; VV, TT, o0 = [], [], 0
    for ob in new:
        if ob.type != 'MESH': continue
        m = ob.data; m.calc_loop_triangles(); v = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', v); M = np.array(ob.matrix_world); v = v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]; t = np.empty(len(m.loop_triangles) * 3, int); m.loop_triangles.foreach_get('vertices', t); VV.append(v); TT.append(t.reshape(-1, 3) + o0); o0 += len(v)
    for ob in new: bpy.data.objects.remove(ob)
    v, t = np.concatenate(VV), np.concatenate(TT); v = v - v.mean(0)
    if turn is None: a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; n = np.cross(b - a, c - a); turn = -atan2(n[:, 0].sum(), -n[:, 1].sum())
    c, s = cos(turn), sin(turn); v = np.stack([c * v[:, 0] - s * v[:, 1], s * v[:, 0] + c * v[:, 1], v[:, 2]], 1); p = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1); lo, hi = p.min(0), p.max(0)
    if crop: lo[:2], hi[:2] = lo[:2] + (hi - lo)[:2] * crop[:2], lo[:2] + (hi - lo)[:2] * crop[2:]
    k = min(w / (hi[0] - lo[0]), h / (hi[1] - lo[1])) * pad if pad else 1; kx, ky = (w / (hi[0] - lo[0]), h / (hi[1] - lo[1])) if pad == 0 else (k, k); mid = (lo + hi) / 2; q = (p - mid) * [kx, ky, min(kx, ky) * depth]; q[:, 2] -= np.percentile(q[t.ravel(), 2], 3) if clip is None else -clip
    keep = (np.abs(q[t][:, :, 0]).max(1) < w / 2) & (np.abs(q[t][:, :, 1]).max(1) < h / 2); t = t[keep]; q[:, 0] += x0 + w / 2; q[:, 1] += y0 + h / 2; put(q, t=t)

def build():
    U = 100.   # pixels per unit
    C = {k: (c[0] / U, (2048 - c[1] - c[3]) / U, c[2] / U, c[3] / U) for k, c in CELL.items()}; W = 20.48
    def rep(fn, n):        # fn(i, x) for one period, repeated once beyond both ends so the strip closes
        for i in range(-1, n + 1): s = rng.bit_generator.state; fn(i, W * i / n)
    x, y, w, h = C['rinceau']; m = y + h / 2; P = W / 16
    def f(i, x):
        g = 1 if i % 2 else -1; a = np.linspace(0, 1, 40); sweep(np.stack([x + P * a, m - g * .52 * np.cos(pi * a), .05 + 0 * a], 1), .055, 'gutter', .09); sweep(spiral(x + P * .52, m + g * .05, .46, -g * pi / 2 - .5, 1.6, .16, g, .04), np.linspace(.06, .03, 70), 'gutter', .1); rosette(x + P * .52, m + g * .05, .21, 6, .05, 1)
        for k in range(5): t = k / 5; leaf(x + P * (.5 + .44 * cos(-g * pi / 2 - .4 + g * t * 4.6)), m + g * .05 + .44 * sin(-g * pi / 2 - .4 + g * t * 4.6), -g * pi / 2 - .4 + g * t * 4.6 + g * .9, .36, .13, .03, 3, .5, .3, g * .9)
        leaf(x, m + g * .5, -g * .5, .55, .16, .03, 4, .5, .25, -g * .9); leaf(x, m + g * .5, pi + g * .5, .5, .15, .03, 4, .5, .25, g * .9)
    rep(f, 16)
    x, y, w, h = C['chain']; m = y + h / 2; P = W / 14     # interlaced circles and a running plait, three cords wide
    def f(i, x):
        for j in (0, 1):
            t = np.linspace(-.02, 1.02, 60); s = 1 if j else -1; sweep(np.stack([x + P * t, m + s * .56 * np.cos(2 * pi * t), .10 + s * .055 * np.sin(4 * pi * t)], 1), .1, 'cords', .075)
        t = np.linspace(0, 2 * pi, 80); sweep(np.stack([x + P / 2 + .47 * np.cos(t), m + .47 * np.sin(t), .10 + .055 * np.sin(4 * t + pi / 2)], 1), .085, 'cords', .07); ball(x + P / 2, m, .0, .15, .15, .13); ball(x + P, m, 0, .12, .12, .1)
        for s in (-1, 1): ball(x, m + s * .1, 0, .09, .06, .08); leaf(x + P / 2, m + s * .75, -s * pi / 2, .2, .1, .02, 1)
    rep(f, 14); [sweep([(-.5, y + s, 0.02), (10, y + s, .02), (21, y + s, .02)], .045) for s in (.05, h - .05)]
    x, y, w, h = C['vine']; m = y + h / 2; P = W / 12
    def f(i, x):
        g = 1 if i % 2 else -1; t = np.linspace(0, 1, 40); sweep(np.stack([x + P * t, m - g * .46 * np.cos(pi * t), .06 + 0 * t], 1), .075, 'cords', .06); sweep(spiral(x + P * .5, m - g * .1, .34, g * pi / 2, .9, .3, -g, .03), .035)
        (vineleaf(x + P * .5, m + g * .12, g * pi / 2, .46) if i % 4 < 2 else grapes(x + P * .5, m + (.05 if g > 0 else -.22), .62)); leaf(x + P * .02, m + g * .3, g * 1.2, .34, .13, .02, 2); ball(x + P * .28, m + g * .5, 0, .08); ball(x + P * .75, m + g * .5, 0, .08)
    rep(f, 12); [sweep([(-.5, y + s, 0.02), (10, y + s, .02), (21, y + s, .02)], .045) for s in (.05, h - .05)]
    x, y, w, h = C['eggs']
    def f(i, x): c = x + W / 80; ball(c, y + .28, .0, .15, .24, .2); sweep(arc(c, y + .33, .205, -pi * 1.02, .02, .03, 24), .035); sweep([(x, y + .02, .05), (x, y + .3, .05), (x, y + .62, .05)], [.012, .035, .03])
    rep(f, 40); sweep([(-.5, y + .6, .06), (10, y + .6, .06), (21, y + .6, .06)], .05)
    x, y, w, h = C['key']; P = W / 20; k = P / 10
    def f(i, x):
        pts = [(0, 1), (0, 7), (8, 7), (8, 2.6), (4, 2.6), (4, 4.8), (2, 4.8), (2, 1) if 0 else (2, 4.8)]; pts = [(0, 1), (8, 1), (8, 7), (2.4, 7), (2.4, 3), (5.2, 3), (5.2, 5)]
        for z, (a, b) in enumerate(zip(pts, pts[1:])): d = np.array(b, float) - a; d /= np.linalg.norm(d); a2, b2 = np.array(a) - d * .7, np.array(b) + d * .7; sweep([(x + p[0] * k + .1, y + p[1] * h / 8.3, .03 + z * .004) for p in (a2, (a2 + b2) / 2, b2)], .062, 'flat', .07)
        sweep([(x + 7.4 * k + .1, y + h / 8.3, .026), (x + 9 * k + .1, y + h / 8.3, .026), (x + 10.6 * k + .1, y + h / 8.3, .026)], .062, 'flat', .07)
    rep(f, 20)
    x, y, w, h = C['beads']
    def f(i, x): ball(x + .11, y + .24, 0, .115, .15, .13); ball(x + .285, y + .24, 0, .035, .13, .09); ball(x + .36, y + .24, 0, .035, .13, .09)
    rep(f, 50)
    x, y, w, h = C['swag']; P = W / 6
    def f(i, x):
        t = np.linspace(0, 1, 26)
        for k, a in enumerate(t):     # fruit and leaves hanging in a curve
            px, py = x + .25 + (P - .5) * a, y + 1.55 - 1.2 * sin(pi * a) ** .85; r = .13 + .16 * sin(pi * a)
            for j in range(5): q = rng.uniform(-1, 1, 2); ball(px + q[0] * r * .7, py + q[1] * r, .02 + r * .5 * (1 - abs(q[1])), .06 + .05 * rng.random(), n=8)
            if k % 2 == 0:
                for s in (-1, 1): leaf(px, py, atan2(-1.2 * pi * cos(pi * a), P - .5) + s * 1.2, .13 + r * .8, .09, .03, 2, .5, .3)
        rosette(x, y + 1.58, .24, 7, .06, 2)
        for s in (-1, 1): t = np.linspace(0, 1, 30); sweep(np.stack([x + s * (.08 + .16 * t + .06 * np.sin(t * 9)), y + 1.4 - 1.15 * t, .04 + .02 * np.sin(t * 9)], 1), .06 + .05 * t, 'gutter', .05)
    rep(f, 6)
    x, y, w, h = C['shield']; m = x + w / 2; u, v = np.meshgrid(np.linspace(0, 2 * pi, 60), np.linspace(0, 1, 16), indexing='ij'); R = 1.0 + .10 * np.cos(2 * u); grid(np.stack([m + .92 * v * R * np.cos(u), y + 2.25 + 1.28 * v * R * np.sin(u), .42 * np.sqrt(1 - .96 * v ** 2)], 2)); t = np.linspace(0, 2 * pi, 90); sweep(np.stack([m + 1.02 * (1 + .1 * np.cos(2 * t)) * np.cos(t), y + 2.25 + 1.4 * (1 + .1 * np.cos(2 * t)) * np.sin(t), .1 + 0 * t], 1), .1, 'gutter', .16)
    for s in (-1, 1):
        S = lambda pts, *a: sweep(np.array(pts) * [s, 1, 1] + [m, 0, 0], *a)
        S(spiral(1.1, y + 3.72, .42, -2.6, 1.5, .15, 1, .12), np.linspace(.13, .07, 70), 'gutter', .16); S(spiral(1.22, y + .85, .40, 2.6, 1.5, .15, -1, .12), np.linspace(.13, .07, 70), 'gutter', .16); S(np.stack([1.3 + .18 * np.sin(np.linspace(0, pi, 30)), np.linspace(y + 1.2, y + 3.4, 30), .08 + 0 * np.linspace(0, 1, 30)], 1), .09, 'gutter', .13)
        for a, px, py, l in ((.6, 1.35, 3.1, .5), (-.5, 1.4, 2.2, .5), (-.9, 1.3, 1.5, .5), (1.9, .55, 3.9, .5), (-1.9, .6, .62, .5), (-1.2, .3, .7, .62)): leaf(m + s * px, y + py, a if s > 0 else pi - a, l, .2, .04, 3, .5, .3)
    leaf(m, y + 3.55, pi / 2, .8, .36, .1, 4, .6, .3); ball(m, y + 3.62, .15, .16); leaf(m, y + .85, -pi / 2, .75, .3, .08, 4, .6, .3); sweep([(m, y + 1.6, .42), (m, y + 2.3, .5), (m, y + 3.0, .38)], .07, 'flat', .07); sweep([(m - .42, y + 2.5, .36), (m, y + 2.56, .5), (m + .42, y + 2.5, .36)], .07, 'flat', .07)
    x, y, w, h = C['shell']; m = x + w / 2; u, v = np.meshgrid(np.linspace(0, pi, 181), np.linspace(.12, 1, 30), indexing='ij'); f = np.abs(np.sin(u * 11 / 2 * 1.0)); grid(np.stack([m + 2.2 * v * np.cos(u) * (.94 + .06 * f), y + 2.2 * v * np.sin(u) * (.94 + .06 * f), .02 + .22 * f * v ** .6 + .25 * (v ** 2)], 2)); sweep(arc(m, y, 2.36, 0, pi, .05, 80), .1, 'gutter', .2); ball(m, y + .1, .1, .33, .3, .25)
    for s in (-1, 1): sweep(spiral(m + s * .5, y + .24, .24, 0 if s < 0 else pi, 1.3, .2, -s, .2), .06, 'gutter', .1)
    x, y, w, h = C['boss']; mx, my = x + w / 2, y + h / 2; t = np.linspace(0, 2 * pi, 240)      # Georgian boss: a six-fold knot in a ring
    for k in range(2): sweep(np.stack([mx + (.5 + .19 * np.cos(3 * t + k * pi)) * np.cos(t), my + (.5 + .19 * np.cos(3 * t + k * pi)) * np.sin(t), .14 + .05 * np.sin(6 * t + k * pi)], 1), .075, 'cords', .07)
    sweep(arc(mx, my, .84, 0, 2 * pi + .1, .05, 90), .09, 'cords', .1); rosette(mx, my, .26, 6, .05, 1); [ball(mx + .69 * cos(a), my + .69 * sin(a), 0, .05) for a in np.arange(24) * pi / 12]
    x, y, w, h = C['rose']; rosette(x + w / 2, y + h / 2, .9, 8, .03, 3)
    x, y, w, h = C['star']; rosette(x + w / 2, y + h / 2, .37, 4, .02, 2)
    x, y, w, h = C['star2']; mx, my = x + w / 2, y + h / 2       # Bolnisi cross on a slab
    for k in range(4):
        a = k * pi / 2; P2 = [(-.07, .1), (-.26, .62), (0, .56), (.26, .62), (.07, .1)]; L = 1.2 if k == 1 or k == 3 else 1; pts = [(mx + (px * cos(a) - py * L * sin(a)), my + (px * sin(a) + py * L * cos(a))) for px, py in P2]; put([(p[0], p[1], .16) for p in pts] + [(p[0], p[1], -.1) for p in pts], [(0, 1, 2, 2), (0, 2, 3, 4)] if 0 else None, [(0, 2, 1), (0, 3, 2), (0, 4, 3)] + [(i, (i + 1) % 5, i + 5) for i in range(5)] + [((i + 1) % 5, (i + 1) % 5 + 5, i + 5) for i in range(5)])
    ball(mx, my, .1, .15); frame(mx, my, .68, .9, .06, .02)
    x, y, w, h = C['balus']; P = w / 7; pr = np.array([(.42, 0), (.42, .1), (.26, .14), (.3, .2), (.5, .38), (.44, .52), (.21, .72), (.26, .76), (.2, .8), (.36, .88), (.42, .92), (.42, 1)])      # a run of balusters, cut out
    for i in range(7): a = np.linspace(0, pi, 13); t = np.linspace(0, 1, 60); r = np.interp(t, pr[:, 1], pr[:, 0]) * P * .82; grid(np.stack([x + (i + .5) * P - r[:, None] * np.cos(a), np.repeat((y + t * h)[:, None], 13, 1), r[:, None] * np.sin(a)], 2)[:, ::-1])
    for name, vineish in (('post1', 0), ('post2', 1)):        # carved uprights beside Georgian doors
        x, y, w, h = C[name]; m = x + w / 2; frame(m, y + h / 2, w / 2 - .06, h / 2 - .06, .05, .02); n = 5; P = (h - .3) / n
        for i in range(n):
            y0 = y + .15 + P * i; t = np.linspace(-.01, 1.01, 50)
            if vineish: g = 1 if i % 2 else -1; sweep(np.stack([m - g * .3 * np.cos(pi * t), y0 + P * t, .06 + 0 * t], 1), .06, 'cords', .06); (vineleaf(m + g * .1, y0 + P * .5, 0 if g > 0 else pi, .36) if i % 2 else grapes(m - .05, y0 + P * .62, .5)); leaf(m - g * .28, y0 + .1, pi / 2 + g * .5, .35, .11, .02, 2)
            else: [sweep(np.stack([m + s * .33 * np.cos(2 * pi * t), y0 + P * t, .10 + s * .05 * np.sin(4 * pi * t)], 1), .085, 'cords', .07) for s in (-1, 1)]; ball(m, y0 + P / 2, 0, .12, .16, .13); ball(m, y0, 0, .08, .1, .1)
    x, y, w, h = C['geocap']; m = x + w / 2           # Georgian capital: basket of plait, corner scrolls, abacus
    u, v = np.meshgrid(np.linspace(-1, 1, 30), np.linspace(0, 1, 20), indexing='ij'); hw = .95 + .5 * v ** 2; grid(np.stack([m + hw * u, y + .1 + 2.1 * v, .02 + .25 * v ** 1.5 + .12 * (1 - u ** 2)], 2)); box(m, y + 2.6, 1.52, .22, .55, .06); box(m, y + 2.28, 1.42, .1, .42, .04); sweep([(m - .98, y + .1, .1), (m, y + .1, .14), (m + .98, y + .1, .1)], .1)
    for k in range(3):
        t = np.linspace(0, 1, 60); s = k * 2 * pi / 3; sweep(np.stack([m - .95 + 1.9 * t, y + .72 + .34 * np.sin(3 * pi * t + s), .24 + .04 * np.sin(6 * pi * t + 2 * s)], 1), .085, 'cords', .08)
    for s in (-1, 1): sweep(spiral(m + s * 1.02, y + 1.72, .36, -pi / 2, 1.5, .15, s, .34), np.linspace(.12, .06, 70), 'cords', .1); leaf(m + s * .15, y + 1.25, pi / 2 - s * .5, .8, .24, .22, 3, .6, .25); leaf(m + s * .55, y + 1.2, pi / 2 - s * .25, .45, .16, .2, 3)
    grapes(m, y + 2.1, .7)
    for name, k in (('door1', 0), ('door2', 1)):      # one leaf of a tall timber door
        x, y, w, h = C[name]; m = x + w / 2; box(m, y + h / 2, w / 2, h / 2, .1, .01)
        if k == 0:
            for a, b in ((.75, .5), (2.35, .85), (4.75, 1.2)): frame(m, y + a, .88, b, .07, .1, 'gutter'); box(m, y + a, .66, b - .22, .2, .08)
            rosette(m, y + .75, .3, 8, .18, 1); rosette(m, y + 4.75, .42, 8, .18, 2); [leaf(m, y + 4.75 + s * .42, s * pi / 2, .5, .18, .18, 3) for s in (-1, 1)]; [leaf(m, y + 2.35, a, .45, .16, .18, 3) for a in np.arange(4) * pi / 2]; box(m, y + 3.38, 1.05, .07, .2, .03); [ball(m - .8 + .2 * i, y + 3.38, .17, .05, n=8) for i in range(9)]
        else:
            t = np.linspace(-1, 1, 7); frame(m, y + 1.2, .92, .95, .06, .1, 'gutter'); [box(m, y + 1.2, r, r * .95, .14 + .05 * i, .05) for i, r in enumerate((.72, .52, .3))]; frame(m, y + 4.15, .92, 1.6, .06, .1, 'gutter')
            for i in range(6): a = pi / 6 * i + pi / 12; sweep([(m, y + 3.2, .12), (m + .42 * cos(a), y + 3.2 + .5 * sin(a), .16), (m + .84 * cos(a), y + 3.2 + 1.0 * sin(a), .12)], [.03, .07, .1], 'gutter', .06)
            sweep(arc(m, y + 3.2, .86, 0, pi, .12, 30), .06); rosette(m, y + 4.9, .4, 8, .15, 2); box(m, y + 2.75, .86, .2, .2, .06); box(m, y + 2.4, 1.1, .07, .22, .03)
    # wrought iron: round bars and scrolls, cut out
    def bar(a, b, r): a, b = np.array(a, float), np.array(b, float); sweep(np.c_[np.linspace(a, b, 4), [.05] * 4], r)
    x, y, w, h = C['iron1']; bar((x, y + .06), (x + w, y + .06), .04); bar((x, y + h - .05), (x + w, y + h - .05), .05); bar((x, y + h - .3), (x + w, y + h - .3), .022)
    for i in range(9): bar((x + i * w / 8, y), (x + i * w / 8, y + h), .028 if i % 8 else .05)
    for i in range(8):
        c = x + (i + .5) * w / 8
        for s in (-1, 1): sweep(spiral(c + s * .145, y + .88, .13, pi / 2, 1.1, .3, -s), .024); sweep(spiral(c + s * .145, y + .36, .13, -pi / 2, 1.1, .3, s), .024); ball(c, y + h - .175, .02, .05)
        ball(c, y + .62, .03, .06, .1); bar((c, y + .5), (c, y + .75), .02)
    x, y, w, h = C['iron2']; bar((x, y + .06), (x + w, y + .06), .04); bar((x, y + h - .05), (x + w, y + h - .05), .05); bar((x, y + .26), (x + w, y + .26), .02); bar((x, y + h - .24), (x + w, y + h - .24), .02)
    for i in range(29): (i % 7 in (2, 3, 4, 5)) or bar((x + i * w / 28, y), (x + i * w / 28, y + h), .02)
    for i in range(4):
        c = x + (i * 7 + 3.5) * w / 28; my = y + h / 2; sweep(arc(c, my, .3, 0, 2 * pi + .1, .05, 50), .028); rosette(c, my, .17, 6, .03, 1)
        for s in (-1, 1):
            for g in (-1, 1): sweep(spiral(c + s * .42, my + g * .28, .13, pi if s > 0 else 0, 1.1, .3, s * g), .022)
    x, y, w, h = C['iron3']; bar((x, y + .05), (x + w, y + .05), .035); bar((x, y + h - .05), (x + w, y + h - .05), .045)
    for i in range(7):
        c = x + (i + .5) * w / 7
        for k in (0, 1): t = np.linspace(0, 1, 40); sweep(np.stack([c - w / 14 + w / 7 * t, y + h / 2 + (1 - 2 * k) * .36 * np.cos(pi * t), .05 + 0 * t], 1), .025)
        bar((c - w / 14, y), (c - w / 14, y + h), .022); ball(c, y + h / 2, .02, .07)
    x, y, w, h = C['fan']; m = x + w / 2; sweep(arc(m, y, 1.88, 0, pi, .05, 80), .07); sweep(arc(m, y, 1.1, 0, pi, .05, 60), .035); sweep(arc(m, y, .42, 0, pi, .05, 40), .035); bar((x, y + .05), (x + w, y + .05), .05)
    for i in range(1, 8): a = pi * i / 8; bar((m + .42 * cos(a), y + .42 * sin(a)), (m + 1.86 * cos(a), y + 1.86 * sin(a)), .028)
    for i in range(8): a = pi * (i + .5) / 8; ball(m + 1.45 * cos(a), y + 1.45 * sin(a), .03, .08); [sweep(spiral(m + 1.52 * cos(a + s * .11), y + 1.52 * sin(a + s * .11), .13, a, 1.1, .3, s), .022) for s in (-1, 1)]
    x, y, w, h = C['scroll']; bar((x + .05, y), (x + .05, y + h), .05); bar((x, y + h - .05), (x + w, y + h - .05), .05); t = np.linspace(0, pi / 2, 40); sweep(np.stack([x + 1.85 - 1.8 * np.cos(t) if 0 else x + .08 + 1.75 * np.sin(t), y + .1 + 1.75 * (1 - np.cos(t)), .05 + 0 * t], 1), .045); sweep(spiral(x + .62, y + 1.35, .5, -pi / 2, 1.7, .15, 1), .035); sweep(spiral(x + 1.3, y + 1.62, .22, pi, 1.4, .2, -1), .028); leaf(x + .5, y + .5, .5, .5, .14, .03, 3)
    # scans of real carvings (CC BY, see credits/grand.json)
    cx, cy, cw, ch = C['capital']; put([(cx + cw * a, cy + ch * b, 1.0) for a, b in ((.17, .02), (.83, .02), (.80, .55), (.94, .95), (.06, .95), (.20, .55))], t=[(0, 1, 2), (0, 2, 5), (5, 2, 3), (5, 3, 4)]); scan('3f5afc.glb', 0, C['capital'], (0, .23, 1, 1), 1, clip=-.2, pad=0); scan('bc2dda.glb', None, C['mask'], (.26, .06, .80, .93), 1); scan('bebf13.glb', pi, C['lion'], None, .8); scan('7ff49d.glb', 0, C['atlas'], (.12, .02, .95, .99), .9)
    scan('0c0861.glb', 0, C['frieze'], (.012, .03, .988, .97), 1.2, pad=0); scan('1edac3.glb', 0, C['cupid'], (.025, .03, .975, .97), 1, pad=0)

if __name__ == '__main__':
    build(); vv = np.concatenate(V); qq = np.concatenate(Q); tt = np.concatenate(T); nv = len(vv); print('verts', nv, 'quads', len(qq), 'tris', len(tt))
    me = bpy.data.meshes.new('o'); nl = len(qq) * 4 + len(tt) * 3; me.vertices.add(nv); me.vertices.foreach_set('co', vv.ravel()); me.loops.add(nl); me.loops.foreach_set('vertex_index', np.concatenate([qq.ravel(), tt.ravel()]).astype('i')); me.polygons.add(len(qq) + len(tt)); me.polygons.foreach_set('loop_start', np.concatenate([np.arange(len(qq)) * 4, len(qq) * 4 + np.arange(len(tt)) * 3]).astype('i')); me.polygons.foreach_set('use_smooth', np.ones(len(qq) + len(tt), bool)); me.update(calc_edges=True); me.validate()
    ob = bpy.data.objects.new('o', me); S = bpy.context.scene; S.collection.objects.link(ob); me.set_sharp_from_angle(angle=.9)
    bpy.ops.mesh.primitive_plane_add(size=60, location=(10.24, 10.24, 0)); cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 20.48; cam.clip_end = 100; co = bpy.data.objects.new('c', cam); co.location = (10.24, 10.24, 40); S.collection.objects.link(co); S.camera = co
    mat = bpy.data.materials.new('m'); mat.use_nodes = True; mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (1, 1, 1, 1); mat.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1; mat.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
    for o in S.objects:
        if o.type == 'MESH': o.data.materials.append(mat)
    wd = bpy.data.worlds.new('w'); S.world = wd; wd.use_nodes = True; wd.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)
    S.render.engine = 'CYCLES'; c = S.cycles; c.device = 'CPU'; c.samples = SPP; c.max_bounces = 0; c.use_adaptive_sampling = False; c.pixel_filter_type = 'BLACKMAN_HARRIS'; c.use_denoising = False; S.render.threads_mode = 'FIXED'; S.render.threads = 2; S.view_settings.view_transform = 'Raw' if 'Raw' in [i.identifier for i in S.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
    vl = S.view_layers[0]; vl.use_pass_normal = True; vl.use_pass_position = True; S.render.resolution_x = S.render.resolution_y = int(2048 * SC); S.render.resolution_percentage = 100; S.render.image_settings.media_type = 'MULTI_LAYER_IMAGE'; S.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; S.render.image_settings.color_depth = '32'; S.render.image_settings.exr_codec = 'ZIP'; S.render.filepath = RAW + 'sheet.exr'; bpy.ops.render.render(write_still=True); print('rendered')
