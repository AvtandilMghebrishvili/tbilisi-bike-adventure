# Draws the trim sheet for old Tbilisi houses: every part is drawn as cut and carved relief, then dressed in real paint, wood, rust and plaster scans (ambientCG CC0).
# python3 tools/old_atlas.py /home/user/assets/old/src site/tex [previewDir]   →  old-c.webp (colour, alpha: 1 solid, .75 glass, 0 hole) + old-d.jpg (normal x, normal y, share that takes the house's paint)
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf, zoom
SRC, OUT = sys.argv[1], sys.argv[2]; W, H, S = 2048, 3072, 2
rng = np.random.default_rng(7); random.seed(7)
load = lambda p, n=1024: np.asarray(Image.open(f'{SRC}/{p}').convert('RGB').resize((n, n)), np.float32) / 255
def full(a, w, h, ox=0, oy=0): return np.take(np.take(a, (np.arange(h) + oy) % a.shape[0], 0), (np.arange(w) + ox) % a.shape[1], 1)
lum = lambda a: a @ np.array([.3, .59, .11], np.float32)
wood, plank, stucco, rust = load('Wood066/Wood066_1K-JPG_Color.jpg'), load('Planks023A/Planks023A_1K-JPG_Color.jpg'), load('Plaster003/Plaster003_1K-JPG_Color.jpg'), load('Rust004/Rust004_1K-JPG_Color.jpg')
p2, p4, pm = load('PaintedWood002/PaintedWood002_1K-JPG_Color.jpg'), load('PaintedWood004/PaintedWood004_1K-JPG_Color.jpg'), load('PaintedMetal009/PaintedMetal009_1K-JPG_Color.jpg')
# how much paint is left: the scans are green or yellow paint over brown wood
left2, left4, leftm = np.clip((p2[..., 1] - p2[..., 0]) * 2.6, 0, 1), np.clip((p4[..., 1] - p4[..., 2]) * 2.4 - .35, 0, 1), np.clip((pm[..., 1] - pm[..., 2]) * 3 - .2, 0, 1)
def noise(w, h, s, sx=None): n = gf(rng.standard_normal((h, w)).astype(np.float32), (s, sx or s), mode='wrap'); return n / n.std()

class Cell:
    """One picture of the sheet: h height in pixels, a cut-out, m material (0 painted wood, 1 painted iron, 2 stucco, 3 bare wood, 4 own colour), g glass, c own colour."""
    def __init__(s, w, h, mat=0, solid=True, along='x'):
        s.w, s.hh, s.W, s.H = w, h, w * S, h * S; s.h = np.zeros((s.H, s.W), np.float32); s.a = np.full((s.H, s.W), 1. if solid else 0., np.float32); s.m = np.full((s.H, s.W), mat, np.uint8); s.g = np.zeros((s.H, s.W), bool); s.c = np.zeros((s.H, s.W, 3), np.float32); s.wear = 1.; s.along = along
    def mask(s, f):
        im = Image.new('L', (s.W, s.H)); f(ImageDraw.Draw(im)); return np.asarray(im) > 127
    def put(s, M, d=4, b=3, base=None, solid=True, mat=None, round_=True):
        """Lay a piece of thickness d with an edge rounded over b pixels on what is there."""
        if not M.any(): return M
        P = np.pad(M, 1); t = np.clip(edt(P)[1:-1, 1:-1] / S / b, 0, 1); p = np.sqrt(1 - (1 - t) ** 2) if round_ else t
        v = (s.h if base is None else base) + d * p; s.h = np.where(M, v, s.h).astype(np.float32)
        if solid: s.a[M] = 1; s.g[M] = False
        if mat is not None: s.m[M] = mat
        return M
    def hole(s, M): s.a[M] = 0; return M
    def glass(s, M, col, d=-6): s.h[M] = d; s.g[M] = True; s.a[M] = 1; s.c[M] = col
    def paint(s, M, col): s.m[M] = 4; s.c[M] = col
    # shapes, all in cell pixels
    def rect(s, x0, y0, x1, y1): return s.mask(lambda d: d.rectangle([x0 * S, y0 * S, x1 * S - 1, y1 * S - 1], fill=255))
    def disc(s, x, y, r, ry=None): ry = ry or r; return s.mask(lambda d: d.ellipse([(x - r) * S, (y - ry) * S, (x + r) * S, (y + ry) * S], fill=255))
    def poly(s, *L): return s.mask(lambda d: [d.polygon([(x * S, y * S) for x, y in P], fill=255) for P in L])
    def line(s, w, *L):
        def f(d):
            for P in L:
                q = [(x * S, y * S) for x, y in P]; d.line(q, fill=255, width=max(1, round(w * S)), joint='curve')
                for x, y in (q[0], q[-1]): d.ellipse([x - w * S / 2, y - w * S / 2, x + w * S / 2, y + w * S / 2], fill=255)
        return s.mask(f)
    def ring(s, x, y, r, w): return s.disc(x, y, r) & ~s.disc(x, y, r - w)
def arc(x, y, r, a0, a1, n=28, ry=None): return [(x + r * math.cos(a0 + (a1 - a0) * i / n), y + (ry or r) * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
def spiral(x, y, r0, r1, a0, turns, n=60): return [(x + (r0 + (r1 - r0) * i / n) * math.cos(a0 + turns * 2 * math.pi * i / n), y + (r0 + (r1 - r0) * i / n) * math.sin(a0 + turns * 2 * math.pi * i / n)) for i in range(n + 1)]
def smooth(P, n=10):
    """Catmull-Rom through the points"""
    o = []; Q = [P[0]] + list(P) + [P[-1]]
    for i in range(1, len(Q) - 2):
        a, b, c, d = map(np.array, Q[i - 1:i + 3])
        for k in range(n): t = k / n; o.append(tuple(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return o + [P[-1]]
def vase(x, prof, y0, y1):
    """A sawn or turned outline: half widths down the height"""
    P = smooth([(w, y0 + (y1 - y0) * t) for t, w in prof], 8); return [(x + w, y) for w, y in P] + [(x - w, y) for w, y in reversed(P)]
def petals(c, x, y, r, n, a0=0, w=.34):
    return c.poly(*[[(x + math.cos(a) * r * t + math.cos(a + 1.571) * r * w * math.sin(math.pi * t) ** .8 * sg, y + math.sin(a) * r * t + math.sin(a + 1.571) * r * w * math.sin(math.pi * t) ** .8 * sg) for sg, T_ in ((1, np.linspace(.12, 1, 12)), (-1, np.linspace(1, .12, 12))) for t in T_] for a in (a0 + 2 * math.pi * k / n for k in range(n))])
def rosette(c, x, y, r, n=8, d=4, base=None):
    c.put(c.disc(x, y, r), d, 3, base); c.put(petals(c, x, y, r * .86, n), d * .8, r * .16); c.put(c.disc(x, y, r * .2), d, r * .2)
def borjgali(c, x, y, r, d=4):
    """The Georgian sun with bent rays"""
    c.put(c.ring(x, y, r, r * .12), d, 3); L = []
    for k in range(7): a = 2 * math.pi * k / 7; L.append([(x + math.cos(a + t * .9) * r * (.12 + .72 * t), y + math.sin(a + t * .9) * r * (.12 + .72 * t)) for t in np.linspace(0, 1, 10)])
    c.put(c.line(r * .13, *L), d, 2.5); c.put(c.disc(x, y, r * .17), d * 1.3, r * .16)
def panel(c, x0, y0, x1, y1, d=6, fr=9):
    """Sunk field with a raised, bevelled middle: a joiner's door panel"""
    c.h[c.rect(x0, y0, x1, y1)] -= d; M = c.rect(x0 + 2, y0 + 2, x1 - 2, y1 - 2) & ~c.rect(x0 + 6, y0 + 6, x1 - 6, y1 - 6); c.put(M, d * .7, 2); c.put(c.rect(x0 + 6 + 3, y0 + 9, x1 - 9, y1 - 9), d * .9, fr, round_=False)

sheet = {k: np.zeros((H, W) + ((3,) if k in 'cn' else ()), np.float32) for k in 'cantg'}
def bake(c, x, y, up=1.):
    """Relief → normals, corner shade, then real materials with paint gone from the edges."""
    f = lambda A: A.reshape(c.hh, S, c.w, S).mean((1, 3)) if A.ndim == 2 else A.reshape(c.hh, S, c.w, S, 3).mean((1, 3))
    h = gf(c.h, .8) / 1.; a = f(c.a); g = f(c.g.astype(np.float32)); wide = c.w == W; md = 'wrap' if wide else 'nearest'
    # cut edges fall away, so light catches the rim of the fretwork
    if (c.a < .5).any(): h = h + 2.2 * np.sqrt(np.clip(edt(c.a > .5) / S / 2.6, 0, 1))
    hh = f(h); gx, gy = np.gradient(hh, axis=1), np.gradient(hh, axis=0)
    if wide: gx = (np.roll(hh, -1, 1) - np.roll(hh, 1, 1)) / 2
    w, H_ = c.w, c.hh; ox, oy = (x * 3 + y * 5) % 1024, (y * 7 + x) % 1024; m = c.m.reshape(H_, S, w, S)[:, 0, :, 0]
    sh = np.clip(1 - .085 * np.clip(gf(hh, 5, mode=md) - hh, 0, 9) - .05 * np.clip(gf(hh, 14, mode=md) - hh, 0, 9), .32, 1); rim = np.clip((hh - gf(hh, 2.2, mode=md)) * .9, 0, 1)
    if (c.a < .5).any(): sh *= .78 + .22 * np.clip(gf(a, 7, mode=md) * 1.7 - .35, 0, 1)
    T = lambda t: full(t, w, H_, ox, oy) if c.along == 'x' else np.swapaxes(full(t, H_, w, ox, oy), 0, 1)
    n1, n4, n2, n3 = noise(w, H_, 2), noise(w, H_, 9), noise(w, H_, 26), noise(w, H_, 1.1, 18) if c.along == 'x' else noise(w, H_, 18, 1.1)
    grain = lum(T(wood)); grain = np.clip((grain / gf(grain, 20) - 1), -1, 1)
    # painted wood
    pl = T(p2 if (x // 1024 + y // 384) % 2 else p4); left = T(left2 if (x // 1024 + y // 384) % 2 else left4); pg = lum(pl); pg = pg / gf(pg, 24)
    P = np.clip((left * 1.1 + .45 - rim * 1.7 * np.clip(n4 * .75 + n1 * .35 - .15, 0, 2) * c.wear + n2 * .10 - .25 * c.wear) * 2.4, 0, 1); P = np.clip(P * 1.5 - .1, 0, 1)
    bare = T(plank) * np.array([1.5, 1.36, 1.2]) * (1 + grain[..., None] * .8); body = np.clip(.80 * (1 + (pg - 1) * .45 + grain * .20 + n3 * .018) * (1 + n2 * .035), 0, 1)
    col = np.where(P[..., None] > 0, body[..., None] * P[..., None] + bare * (1 - P[..., None]), bare); tint = P.copy(); rel = P * .9 + pg * .6 + grain * 1.3
    # bare weathered timber
    M = m == 3; col[M] = (T(plank) * np.array([1.25, 1.12, .98]) * (1 + grain[..., None] * .5))[M]; tint[M] = .0
    # iron: paint over rust
    L = full(leftm, w, H_, ox, oy); I = np.clip(L * .5 + .76 - rim * .16 - np.clip(-n2, 0, 2) * .22 + n1 * .05, 0, 1); I = np.clip(I * 2.2 - .75, 0, 1); M = m == 1
    ic = (.72 + .05 * n2 + .03 * n1)[..., None] * I[..., None] + full(rust, w, H_, ox, oy) * np.array([1.5, 1.3, 1.1]) * (1 - I[..., None]); col[M] = ic[M]; tint[M] = I[M]; rel = np.where(M, I * .8 + n1 * .12, rel)
    # stucco and stone
    st = full(stucco, w, H_, ox, oy); sl = lum(st); M = m == 2; sc = np.clip(.80 * (sl / gf(sl, 30)) ** .55 * (1 + n2 * .05 + n1 * .008), 0, 1)[..., None] * np.array([1., .985, .955]); col[M] = sc[M]; tint[M] = 1; rel = np.where(M, gf(sl, .7) * 3.5, rel)
    M = m == 4; own = f(c.c) if M.any() or g.any() else None
    if own is not None: col[M] = (own * (1 + n1 * .02 + n2 * .03)[..., None])[M]; tint[M] = 0; rel = np.where(M, n1 * .05, rel)
    # grime gathers in the corners, streaks run down
    col = col * sh[..., None] * (1 - np.clip(1 - sh, 0, .5)[..., None] * np.array([0, .10, .22]))
    G = g > .3
    if G.any(): col[G] = own[G]; tint[G] = 0; rel = np.where(G, 0, rel)
    gx2, gy2 = np.gradient(gf(rel, .6), axis=1), np.gradient(gf(rel, .6), axis=0); k = .62 * up; nx, ny = -(gx * k + gx2 * .9), (gy * k + gy2 * .9); nx[G] = ny[G] = 0; q = np.sqrt(nx * nx + ny * ny + 1)
    s_ = (slice(y, y + H_), slice(x, x + w)); sheet['c'][s_] = np.clip(col, 0, 1); sheet['n'][s_ + (0,)] = nx / q * .5 + .5; sheet['n'][s_ + (1,)] = ny / q * .5 + .5; sheet['n'][s_ + (2,)] = tint; sheet['a'][s_] = np.where(G & (a > .5), .75, a)

# ---------- railings, 0.85 m tall ----------
def rail_sawn():
    c = Cell(1024, 384, solid=False, along='y'); A = [(0, 27), (.05, 27), (.09, 16), (.16, 11), (.24, 21), (.36, 27), (.47, 18), (.53, 12), (.59, 18), (.70, 27), (.80, 21), (.88, 12), (.93, 24), (1, 27)]; B = [(0, 24), (.10, 24), (.2, 13), (.33, 10), (.5, 25), (.67, 10), (.8, 13), (.9, 24), (1, 24)]
    for i in range(16):
        x = 32 + i * 64; c.put(c.poly(vase(x, A if i % 2 else B, 2, 382)), 6, 4, 0)
        if i % 2: c.hole(c.disc(x, 122, 8, 11)); c.hole(c.poly([(x, 292), (x + 12, 268), (x + 9, 256), (x + 3, 255), (x, 262), (x - 3, 255), (x - 9, 256), (x - 12, 268)])); c.put(c.line(2, [(x, 150), (x, 188)]), -2.4, 1)
        else: c.hole(c.poly([(x, 164), (x + 11, 192), (x, 220), (x - 11, 192)])); c.hole(c.disc(x, 52, 6)); c.hole(c.disc(x, 332, 6))
    c.put(c.rect(0, 0, 1024, 20), 5, 4, 5); c.put(c.rect(0, 356, 1024, 384), 5, 4, 5); return c
def rail_lattice():
    c = Cell(1024, 384, solid=False); up = [[(x, 384), (x + 384, 0)] for x in range(-384, 1024, 64)]; dn = [[(x, 0), (x + 384, 384)] for x in range(-384, 1024, 64)]
    c.put(c.line(15, *up), 4, 3, 0); c.put(c.line(15, *dn), 4, 3, 4)
    for i in range(16):
        for j in range(5):
            x, y = i * 64 + 32 * (j % 2), 64 + 64 * j
            if (i + j) % 2 == 0: rosette(c, x, y, 17, 6, 3, 7)
            else: c.put(c.poly([(x, y - 13), (x + 13, y), (x, y + 13), (x - 13, y)]), 3, 5, 7)
    for x in range(0, 1025, 256): c.put(c.rect(x - 13, 0, x + 13, 384), 6, 4, 8); [rosette(c, x, y, 11, 8, 3) for y in (60, 192, 324)]
    c.put(c.rect(0, 0, 1024, 24), 6, 4, 8); c.put(c.rect(0, 356, 1024, 384), 6, 4, 8); return c
def rail_arches():
    c = Cell(1024, 384, solid=False, along='y')
    for i in range(17): c.put(c.rect(i * 64 - 9, 118, i * 64 + 9, 262), 5, 4, 0)
    for i in range(-1, 18): c.put(c.ring(i * 64, 118, 73, 14) & c.rect(0, 0, 1024, 118), 5, 4, 2 + i % 2 * 2)
    for i in range(16): rosette(c, 32 + i * 64, 156, 13, 6, 3, 4); c.put(c.rect(i * 64 + 9, 152, i * 64 + 20, 160) | c.rect(i * 64 + 44, 152, i * 64 + 55, 160), 3, 2, 2)
    c.put(c.rect(0, 256, 1024, 384), 5, 4, 3)
    for i in range(8):
        x = 64 + i * 128; c.hole(petals(c, x, 312, 40, 8, .39, .22)); c.put(c.ring(x, 312, 52, 7), 3, 2); c.put(c.disc(x, 312, 9), 5, 8)
        for sy in (276, 348): c.hole(c.disc(i * 128, sy, 9)); 
        c.hole(c.poly([(i * 128, 292), (i * 128 + 10, 312), (i * 128, 332), (i * 128 - 10, 312)]))
    c.put(c.rect(0, 0, 1024, 20), 5, 4, 7); c.put(c.rect(0, 246, 1024, 262), 5, 4, 7); c.put(c.rect(0, 364, 1024, 384), 5, 4, 7); return c
def rail_iron():
    c = Cell(1024, 384, 1, solid=False)
    for i in range(4):
        X = i * 256
        for x in (0, 256): c.put(c.rect(X + x - 6, 0, X + x + 6, 384), 6, 5, 0)
        for x in (54, 202): c.put(c.rect(X + x - 3.5, 40, X + x + 3.5, 384), 4, 3, 0); c.put(c.disc(X + x, 210, 9), 5, 8); c.put(c.disc(X + x, 226, 6), 4, 6); c.put(c.disc(X + x, 194, 6), 4, 6)
        for sg in (-1, 1):   # a lyre of scrolls with an art-nouveau whip
            m = X + 128; c.put(c.line(7, [(m + sg * px, py) for px, py in smooth([(4, 372), (30, 350), (52, 300), (44, 244), (18, 206), (10, 166), (30, 128), (54, 112)], 10)]), 5, 3.5, 0)
            c.put(c.line(6.5, spiral(m + sg * 37, 122, 24, 4, 0 if sg > 0 else math.pi, 1.6 * -sg)), 5, 3, 0); c.put(c.line(6, spiral(m + sg * 27, 318, 25, 4, math.pi / 2, 1.5 * sg)), 5, 3, 0)
            c.put(c.line(5, [(m + sg * px, py) for px, py in smooth([(10, 166), (24, 190), (46, 196), (62, 178)], 8)]), 4, 2.5, 0); c.put(petals(c, m + sg * 63, 176, 14, 3, 1.5), 4, 4)
            c.put(c.line(5.5, spiral(X + (22 if sg < 0 else 234), 300, 19, 4, -math.pi / 2, 1.4 * sg)), 4, 3, 0); c.put(c.line(5.5, spiral(X + (22 if sg < 0 else 234), 110, 19, 4, math.pi / 2, 1.4 * -sg)), 4, 3, 0)
        rosette(c, X + 128, 232, 21, 8, 5, 3); c.put(petals(c, X + 128, 84, 32, 5, -math.pi / 2 - .0, .26), 4, 5); c.put(c.disc(X + 128, 86, 7), 5, 6)
        for k in range(8): c.put(c.ring(X + 16 + k * 32, 24, 14, 4.5), 4, 2.2, 0)
    c.put(c.rect(0, 0, 1024, 9), 6, 4, 2); c.put(c.rect(0, 38, 1024, 46), 6, 4, 2); c.put(c.rect(0, 372, 1024, 384), 6, 4, 2); return c

# ---------- lace under the eaves ----------
def lace_arch():
    """One bay: a flat arch from post to post, pierced all over, with a hanging drop in the middle"""
    c = Cell(1024, 256, solid=False); N = 90; f = lambda x: 236 - 190 * math.sin(math.pi * min(1, max(0, x / 1024))) ** .42 + 26 * math.exp(-((x - 512) / 38) ** 2)
    c.put(c.poly([(0, 0)] + [(1024 * i / N, f(1024 * i / N)) for i in range(N + 1)] + [(1024, 0)]), 5, 4, 0)
    for i in range(34):   # scalloped hem that follows the arch
        x = 16 + i * 31.0; y = f(x); c.put(c.disc(x, y, 17), 5, 5, 1); c.hole(c.disc(x, y + 2, 6))
    H_ = np.zeros_like(c.a, bool)
    for sg in (0, 1):
        X = lambda v: 1024 - v if sg else v
        for (x, y, r) in ((58, 62, 38), (142, 46, 26), (52, 146, 25), (206, 40, 17), (110, 112, 15), (258, 38, 13)):
            H_ |= petals(c, X(x), y, r, 6 if r > 20 else 4, .3, .36)
        for (x, y) in ((98, 92), (100, 22), (176, 74), (176, 18), (22, 106), (90, 172), (20, 186), (232, 58), (232, 20), (292, 30), (322, 28), (352, 27), (382, 26), (412, 25), (442, 25)): H_ |= c.disc(X(x), y, 6.5)
        for (x, y) in ((307, 27), (337, 27), (367, 26), (397, 26), (427, 25)): H_ |= c.poly([(X(x), y - 9), (X(x + 5), y), (X(x), y + 9), (X(x - 5), y)])
        H_ |= c.poly([(X(28), 214), (X(40), 192), (X(34), 180), (X(22), 196)])
    c.hole(H_); borjgali(c, 512, 46, 34, 5); c.put(c.poly(vase(512, [(0, 9), (.25, 15), (.45, 6), (.7, 13), (1, 1)], 92, 150)), 7, 8, 0); c.put(c.rect(0, 0, 1024, 11), 6, 4, 5); return c
def lace_small():
    c = Cell(1024, 256, solid=False)
    for i in range(8):
        X = i * 128; c.put(c.rect(X, 0, X + 128, 118), 5, 4, 0); c.put(c.poly([(X, 90), (X, 214), (X + 9, 224), (X + 20, 206), (X + 26, 168), (X + 44, 140), (X + 52, 118), (X + 64, 108), (X + 76, 118), (X + 84, 140), (X + 102, 168), (X + 108, 206), (X + 119, 224), (X + 128, 214), (X + 128, 90)]), 5, 4, 0)
        c.put(c.disc(X, 226, 13) , 6, 9, 0); c.put(c.disc(X + 128, 226, 13), 6, 9, 0); c.put(c.poly([(X - 6, 236), (X, 254), (X + 6, 236)], [(X + 122, 236), (X + 128, 254), (X + 134, 236)]), 4, 4, 0)
    H_ = np.zeros_like(c.a, bool)
    for i in range(9):
        X = i * 128; H_ |= petals(c, X + 64, 58, 34, 8, .39, .24) | c.disc(X, 34, 8) | c.disc(X, 150, 7) | c.disc(X, 176, 5)
        for sg in (-1, 1): H_ |= c.poly([(X + sg * 8, 66), (X + sg * 22, 84), (X + sg * 14, 126), (X + sg * 5, 104)]) | c.disc(X + 64 + sg * 36, 104, 6) | c.disc(X + 64 + sg * 34, 20, 5)
    c.hole(H_)
    for i in range(8): c.put(c.ring(i * 128 + 64, 58, 44, 6), 3, 2.5); c.put(c.disc(i * 128 + 64, 58, 8), 5, 7)
    c.put(c.rect(0, 0, 1024, 12), 6, 4, 5); return c
def hem():
    c = Cell(2048, 128, solid=False, along='y')
    for i in range(32):
        x = 32 + i * 64; c.put(c.poly([(x - 31, 0), (x + 31, 0), (x + 31, 58), (x + 24, 84), (x + 10, 96), (x, 122), (x - 10, 96), (x - 24, 84), (x - 31, 58)]), 5, 4, 0); c.hole(c.disc(x, 66, 9)); c.hole(c.disc(x - 13, 48, 6)); c.hole(c.disc(x + 13, 48, 6)); c.hole(c.poly([(x, 80), (x + 5, 92), (x, 104), (x - 5, 92)]))
    c.put(c.rect(0, 0, 2048, 24), 5, 4, 3); return c

# ---------- strips that run on for ever ----------
def beam():
    c = Cell(2048, 64); c.put(c.rect(0, 2, 2048, 15), 5, 6); c.put(c.rect(0, 18, 2048, 23), 3, 2.5); c.put(c.rect(0, 47, 2048, 62), 6, 7)
    for i in range(64): c.put(c.poly([(i * 32 + 4, 26), (i * 32 + 28, 26), (i * 32 + 16, 44)]), 3, 3)
    return c
def boards(n=4, hh=128, mat=0):
    c = Cell(2048, hh, mat); k = hh / n
    for i in range(n): c.put(c.rect(0, i * k + 1, 2048, (i + 1) * k - 1), 4, 2.5)
    for i in range(n):
        for x in rng.integers(30, 2000, 5): c.put(c.disc(int(x), (i + .5) * k, 2.4), -2, 1.4)
    c.wear = .8; return c
def frieze():
    c = Cell(2048, 128, 2); c.put(c.rect(0, 0, 2048, 16), 6, 8); c.put(c.rect(0, 20, 2048, 26), 4, 3); c.put(c.rect(0, 108, 2048, 126), 7, 9)
    for i in range(16):
        X = i * 128; rosette(c, X + 64, 66, 27, 8, 6); c.put(c.ring(X + 64, 66, 35, 5), 4, 2.5)
        for sg in (-1, 1): c.put(c.line(6, [(X + 64 + sg * a, 66 + b) for a, b in smooth([(36, 0), (46, -18), (58, -20), (64, -4)], 8)], [(X + 64 + sg * a, 66 + b) for a, b in smooth([(36, 0), (46, 18), (58, 20), (64, 4)], 8)]), 5, 3); 
        c.put(c.disc(X, 66, 9) | c.disc(X + 128, 66, 9), 6, 8)
    return c
def tin():
    c = Cell(2048, 64, 1); x = np.arange(c.W) / S; c.h += (3.5 * np.sin(x * 2 * np.pi / 32))[None].astype(np.float32); return c

# ---------- doors, 1.25 × 2.8 m ----------
def door_wood():
    c = Cell(400, 896, along='y'); c.put(c.rect(0, 0, 26, 896) | c.rect(374, 0, 400, 896) | c.rect(0, 0, 400, 26) | c.rect(0, 232, 400, 262), 10, 7)
    # fanlight
    fan = c.rect(34, 34, 366, 226); c.glass(fan, (.075, .085, .09)); hub = (200, 226)
    for r, w in ((196, 8), (112, 8), (44, 44)): c.put(c.ring(*hub, r, w) & c.rect(26, 26, 374, 232), 6, 4, 0)
    c.put(c.line(8, *[[(200 + math.cos(a) * 40, 226 - math.sin(a) * 40), (200 + math.cos(a) * 230, 226 - math.sin(a) * 230)] for a in np.linspace(0, math.pi, 8)[1:-1]]) & fan, 6, 4, 0)
    for k, a in enumerate(np.linspace(0, math.pi, 8)[:-1]): pass
    for sg in (0, 1):
        x0, x1 = (30, 198) if not sg else (202, 370); c.h[c.rect(x0, 262, x1, 896)] -= 3; c.put(c.rect(x0, 264, x1, 894), 4, 4)
        g = c.rect(x0 + 26, 300, x1 - 26, 520); c.glass(g, (.06, .07, .075)); c.put(c.rect(x0 + 18, 292, x1 - 18, 528) & ~g, 5, 4)
        m = (x0 + x1) / 2; L = [[(m, 300), (m, 520)]]
        for q in (-1, 1): L += [spiral(m + q * 26, 360, 24, 5, math.pi if q > 0 else 0, 1.5 * q), spiral(m + q * 26, 456, 24, 5, math.pi if q > 0 else 0, -1.5 * q), [(m + q * 2, 408), (m + q * 50, 408)]]
        c.put(c.line(6, *L) & g, 5, 3, 0, mat=1); c.put(c.disc(m, 408, 11) , 6, 8, 0, mat=1)
        panel(c, x0 + 18, 552, x1 - 18, 704, 7, 12); rosette(c, m, 628, 34, 12, 6); panel(c, x0 + 18, 722, x1 - 18, 850, 7, 14); c.put(c.poly([(m, 740), (m + 34, 786), (m, 832), (m - 34, 786)]), 6, 12)
    c.put(c.rect(188, 264, 212, 896), 8, 7); [c.put(c.disc(200, y, 9), 5, 8) for y in (290, 600, 860)]; c.put(c.poly(vase(200, [(0, 7), (.3, 12), (.6, 7), (1, 10)], 236, 262)), 6, 6)
    h = c.rect(222, 566, 234, 622); c.put(h, 4, 4); c.paint(h, (.42, .33, .16)); k = c.disc(228, 580, 9); c.put(k, 9, 8); c.paint(k, (.55, .43, .2)); return c
def door_iron():
    c = Cell(400, 896, 1); c.put(c.rect(0, 0, 400, 896) & ~c.rect(20, 20, 380, 896), 9, 5); tr = c.rect(28, 30, 372, 196); c.glass(tr, (.065, .075, .08)); c.put(c.rect(20, 198, 380, 220), 7, 4)
    L = [[(x, 30), (x, 196)] for x in (74, 326)]
    for sg in (-1, 1): L += [spiral(200 + sg * 60, 118, 46, 6, 0 if sg > 0 else math.pi, 2 * -sg), smooth([(200, 190), (200 + sg * 12, 130), (200 + sg * 30, 70), (200 + sg * 70, 40)], 8)]
    c.put(c.line(7, *L) & tr, 6, 3.5, 0); c.put(petals(c, 200, 110, 34, 6), 5, 5, 0)
    for x0, x1 in ((24, 238), (242, 376)):
        c.put(c.rect(x0, 224, x1, 892), 3, 3); m = (x0 + x1) / 2; w = (x1 - x0) / 2 - 22; g = c.rect(m - w, 256, m + w, 560); c.glass(g, (.055, .06, .066)); c.put(c.rect(m - w - 8, 248, m + w + 8, 568) & ~g, 4, 3)
        n = 5 if w > 60 else 3; c.put(c.line(7, *[[(m - w + 2 * w * (k + .5) / n, 256), (m - w + 2 * w * (k + .5) / n, 560)] for k in range(n)]) & g, 5, 3.5, 0); c.put(c.line(6, *[spiral(m + sg * w * .45, y, w * .36, 4, 0, 1.6 * sg) for sg in (-1, 1) for y in (330, 486)]) & g, 5, 3, 0); c.put(c.disc(m, 408, 15), 6, 9, 0)
        c.put(c.rect(m - w, 600, m + w, 850) & ~c.rect(m - w + 7, 607, m + w - 7, 843), 4, 3); c.put(c.poly([(m, 640), (m + w * .6, 725), (m, 810), (m - w * .6, 725)]), 4, 8)
        for y in (585, 868): [c.put(c.disc(m - w + 2 * w * k / 5, y, 3.4), 3, 3) for k in range(6)]
    h = c.rect(206, 580, 218, 664); c.put(h, 9, 5); c.paint(h, (.5, .5, .48)); p = c.rect(330, 300, 362, 372); return c

# ---------- window walls of a glazed gallery, 0.7 × 1.75 m ----------
RED, BLU, YEL, GRN, VIO = (.52, .045, .04), (.045, .13, .42), (.72, .43, .06), (.05, .30, .12), (.26, .07, .30)
def sash(kind):
    c = Cell(256, 640, along='y'); c.put(c.rect(0, 0, 256, 640), 4, 4); fr = 18; x0, x1 = fr, 256 - fr; top = 200 if kind != 2 else 120
    pale = lambda: tuple(np.array((.10, .115, .12)) * random.uniform(.6, 1.5))
    P = []; cols = 2 if kind != 1 else 3; rows = 3
    for i in range(cols):
        for j in range(rows): w = (x1 - x0) / cols; h_ = (626 - top) / rows; P.append((c.rect(x0 + i * w + 5, top + j * h_ + 5, x0 + (i + 1) * w - 5, top + (j + 1) * h_ - 5), pale()))
    if kind == 0:     # diamond of coloured glass
        cx, cy = 128, 104; R = c.rect(x0 + 4, 16, x1 - 4, top - 8); D = c.poly([(cx, 20), (x1 - 8, cy), (cx, top - 14), (x0 + 8, cy)]); X = np.arange(c.W)[None] / S; Y = np.arange(c.H)[:, None] / S; l = X < cx; u = Y < cy
        bars = c.line(8, [(cx, 20), (x1 - 8, cy), (cx, top - 14), (x0 + 8, cy), (cx, 20)], [(cx, 16), (cx, top - 8)], [(x0 + 4, cy), (x1 - 4, cy)])
        for q, a, b in ((l & u, RED, YEL), (~l & u, BLU, GRN), (l & ~u, BLU, GRN), (~l & ~u, RED, YEL)): P += [(R & D & q & ~bars, a), (R & ~D & q & ~bars, b)]
    elif kind == 1:   # fan of coloured glass
        R = c.rect(x0 + 4, 14, x1 - 4, top - 6); hub = (128, top - 6); Rr = 106; X = np.arange(c.W)[None] / S - hub[0]; Y = hub[1] - np.arange(c.H)[:, None] / S; an = np.arctan2(Y, X); r = np.hypot(X, Y); bars = c.line(7, *[[(128 + math.cos(a) * 34, hub[1] - math.sin(a) * 34), (128 + math.cos(a) * Rr, hub[1] - math.sin(a) * Rr)] for a in np.linspace(0, math.pi, 7)[1:-1]]) | c.ring(*hub, Rr + 3, 8) | c.ring(*hub, 40, 8)
        for k, col in enumerate((RED, YEL, BLU, GRN, YEL, RED)): P.append((R & (r > 34) & (r < Rr) & (an >= k * math.pi / 6) & (an < (k + 1) * math.pi / 6) & ~bars, col))
        P += [(R & (r <= 34) & ~bars, YEL), (R & (r > Rr + 3) & (X < 0), VIO), (R & (r > Rr + 3) & (X >= 0), GRN)]
    else:
        for i, col in enumerate((GRN, YEL, RED, BLU)): w = (x1 - x0) / 4; P.append((c.rect(x0 + i * w + 4, 16, x0 + (i + 1) * w - 4, 62), col)); P.append((c.rect(x0 + i * w + 4, 70, x0 + (i + 1) * w - 4, 114), pale()))
    A = np.zeros_like(c.g); 
    for M, col in P: A |= M
    c.h = np.where(A, 0, 4 * np.sqrt(np.clip(1 - (1 - np.clip(edt(np.pad(~A, 1))[1:-1, 1:-1] / S / 4, 0, 1)) ** 2, 0, 1))).astype(np.float32)
    for M, col in P:
        c.glass(M, col, -5)
        if max(col) < .25 and kind != 1:   # lace curtain hanging behind plain panes
            ys, xs = np.nonzero(M); q = np.zeros_like(M); q[ys, xs] = True; f = .5 + .5 * np.sin(xs / S * .55 + np.sin(ys / S * .02) * 2); c.c[ys, xs] = c.c[ys, xs] + (np.array((.16, .15, .13)) * (.35 + .65 * f)[:, None]) * (1 if kind == 0 else .45)
    return c

def shutter():
    c = Cell(160, 480, along='y'); c.put(c.rect(0, 0, 160, 480), 4, 4); 
    for y0, y1 in ((18, 226), (246, 462)):
        c.h[c.rect(18, y0, 142, y1)] = -4; n = int((y1 - y0) // 13)
        for k in range(n): M = c.rect(18, y0 + k * 13, 142, y0 + k * 13 + 12); Y = np.arange(c.H)[:, None] / S; c.h = np.where(M, -3 + (Y - y0 - k * 13) * .55, c.h).astype(np.float32)
    for y in (60, 420): h = c.rect(0, y - 5, 40, y + 5); c.put(h, 3, 2, mat=1)
    return c
def grille():
    c = Cell(320, 480, 1, solid=False); c.put(c.rect(0, 0, 320, 480) & ~c.rect(8, 8, 312, 472), 5, 4, 0); L = [[(x, 4), (x, 476)] for x in range(40, 320, 40)] ; c.put(c.line(6.5, *L), 5, 3.2, 0)
    c.put(c.line(6, [(4, 150), (316, 150)], [(4, 330), (316, 330)]), 5, 3, 3)
    for x in range(40, 320, 80): c.put(c.line(5, spiral(x + 20, 186, 17, 4, math.pi, 1.4), spiral(x + 20, 294, 17, 4, math.pi, -1.4), spiral(x - 20, 186, 17, 4, 0, -1.4), spiral(x - 20, 294, 17, 4, 0, 1.4)), 4, 2.5, 0); 
    for x in range(40, 320, 80): c.put(c.disc(x, 240, 11), 6, 8, 0)
    return c
def plates():
    c = Cell(480, 160, 4); c.c[:] = (.05, .13, .36); f = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
    for i, n in enumerate((3, 7, 12, 18, 24, 31, 46, 5)):
        x, y = i % 4 * 120, i // 4 * 80; c.put(c.rect(x + 1, y + 1, x + 119, y + 79), 3, 4); M = c.rect(x + 5, y + 5, x + 115, y + 75) & ~c.rect(x + 8, y + 8, x + 112, y + 72); c.c[M] = .82
        im = Image.new('L', (c.W, c.H)); ImageDraw.Draw(im).text(((x + 60) * S, (y + 41) * S), str(n), fill=255, anchor='mm', font=ImageFont.truetype(f, 46 * S)); T = np.asarray(im) > 127; c.put(T, 1.2, 1.5); c.c[T] = .86
        for q in (12, 108): k = c.disc(x + q, y + 40, 3); c.put(k, 1.5, 2); c.c[k] = (.4, .36, .3)
    for x in (34, 150, 262, 390, 468): M = c.disc(x, 6 + x % 60, 7) & c.disc(x + 3, 9 + x % 60, 8); c.c[M] = (.27, .13, .07)
    return c
def meter():
    """Gas meter box: steel case with a window, dial and lock"""
    c = Cell(208, 256, 4); c.c[:] = (.62, .60, .55); c.put(c.rect(2, 2, 206, 254), 6, 6); M = c.rect(14, 14, 194, 242); c.put(M & ~c.rect(16, 16, 192, 240), -3, 1); g = c.rect(44, 40, 164, 112); c.put(c.rect(38, 34, 170, 118), 3, 3); c.glass(g, (.10, .11, .11), 2); f = c.rect(60, 62, 148, 84); c.a[f] = 1; c.g[f] = False; c.c[f] = (.75, .75, .72)
    for k in range(6): r = c.rect(64 + k * 14, 65, 75 + k * 14, 81); c.c[r] = (.06, .06, .06) if k < 4 else (.55, .06, .05)
    for y in (150, 162, 174, 186): c.put(c.rect(60, y, 148, y + 5), -3, 2)
    k = c.disc(178, 138, 7); c.put(k, 4, 5); c.c[k] = (.3, .3, .3); w = c.poly([(28, 226), (44, 198), (60, 226)]); c.c[w] = (.82, .62, .06); return c
def laundry():
    c = Cell(1040, 256, 4, solid=False, along='y'); X = np.arange(c.W)[None] / S; Y = np.arange(c.H)[:, None] / S
    fold = lambda x, w, k: 5 * np.sin((X - x) / w * k + 1.2 * np.sin(Y / 70)) * np.clip(Y / 90, .25, 1) + 2 * np.sin((X - x) / w * k * 2.3 + Y / 60)
    def hang(P, x, w, cols, k=14): M = c.poly(P); c.put(M, 2, 2, 0); c.h = np.where(M, c.h + fold(x, w, k), c.h).astype(np.float32); c.c[M] = cols(M) if callable(cols) else cols; return M
    s = lambda x: [(x + a, b) for a, b in ((62, 6), (84, 14), (124, 14), (146, 6), (204, 44), (182, 92), (160, 78), (162, 236), (46, 236), (48, 78), (26, 92), (4, 44))]
    hang(s(0), 0, 208, (.62, .60, .56)); M = hang(s(208), 208, 208, (.10, .17, .30)); c.c[M & ((Y % 44) < 14)] = (.62, .62, .60)
    M = hang([(424, 4), (616, 4), (614, 246), (426, 250)], 416, 208, (.66, .30, .26), 17); c.c[M & (((X - 416) % 38) < 5)] = (.72, .62, .52); c.c[M & (((Y) % 38) < 5)] = (.70, .55, .46)
    P = [(660, 4), (796, 4), (806, 248), (744, 250), (728, 100), (714, 250), (650, 248)]; hang(P, 624, 208, (.12, .15, .21), 18)
    hang([(836, 4), (1036, 4), (1034, 200), (838, 204)], 832, 208, (.70, .69, .64), 15); c.c[c.rect(836, 170, 1036, 176) | c.rect(836, 180, 1036, 188)] = (.18, .34, .45)
    for x in (66, 142, 274, 350, 430, 520, 610, 666, 790, 842, 936, 1030): k = c.rect(x - 3, 0, x + 3, 16); c.put(k, 4, 3); c.c[k] = (.55, .38, .2)
    return c
def ac():
    c = Cell(384, 256, 4); c.c[:] = (.70, .69, .65); c.put(c.rect(1, 1, 383, 255), 5, 6); M = c.disc(142, 128, 108); c.put(M, -7, 3); c.c[M] = (.10, .10, .10)
    for k in range(5): a = k * 1.2566; c.put(c.poly([(142 + 20 * math.cos(a), 128 + 20 * math.sin(a)), (142 + 98 * math.cos(a - .1), 128 + 98 * math.sin(a - .1)), (142 + 98 * math.cos(a + .7), 128 + 98 * math.sin(a + .7)), (142 + 24 * math.cos(a + 1), 128 + 24 * math.sin(a + 1))]), 3, 4); 
    for r in range(16, 108, 12): k = c.ring(142, 128, r, 2.6); c.put(k, 5, 1.5, -2); c.c[k] = (.55, .55, .52)
    k = c.line(3, *[[(142 + 14 * math.cos(a), 128 + 14 * math.sin(a)), (142 + 106 * math.cos(a), 128 + 106 * math.sin(a))] for a in np.linspace(0, 2 * math.pi, 13)[:-1]]); c.put(k, 5, 1.5, -2); c.c[k] = (.55, .55, .52); k = c.disc(142, 128, 18); c.put(k, 5, 6, -1); c.c[k] = (.62, .62, .58)
    for y in range(24, 236, 13): c.put(c.rect(272, y, 366, y + 6), -4, 2)
    Y = np.arange(c.H)[:, None, None] / S; c.c *= 1 - .22 * np.clip((Y - 170) / 90, 0, 1) * np.array([.3, .6, 1]); return c
def dish():
    c = Cell(256, 256, 4, solid=False); M = c.disc(128, 128, 126); c.a[M] = 1; c.c[:] = (.60, .59, .56); X = np.arange(c.W)[None] / S - 128; Y = np.arange(c.H)[:, None] / S - 128; c.h = (-(1 - (X * X + Y * Y) / 126 ** 2) * 16).astype(np.float32); c.put(c.ring(128, 128, 126, 5), 3, 2)
    for (x, y, r) in ((60, 180, 16), (180, 200, 22), (128, 226, 14), (90, 60, 8)): k = c.disc(x, y, r) & (gf(rng.standard_normal((c.H, c.W)), 4) > .02); c.c[k] = (.34, .20, .12)
    for (x, y) in ((116, 128), (140, 128), (128, 116), (128, 140)): k = c.disc(x, y, 3); c.put(k, 2, 2); c.c[k] = (.3, .3, .3)
    return c

# ---------- leaves: vine shapes cut out of a real leaf scan ----------
leafC = load('LeafSet022/LeafSet022_1K-JPG_Color.jpg')
def vine_leaf(r, sh, turn, tone):
    """A five-lobed grape leaf seen from in front, as (colour, mask, relief)"""
    n = int(r * 2.3) | 1; Z = 3; im = Image.new('L', (n * Z, n * Z)); d = ImageDraw.Draw(im); ct = n * Z / 2; P = []
    for i in range(140):
        a = 2 * math.pi * i / 140; b = (a - math.pi / 2 + math.pi) % (2 * math.pi) - math.pi; q = .79 + .125 * math.cos(5 * b) + .07 * math.cos(b) ; q *= 1 - .55 * math.exp(-((abs(b) - math.pi) / .22) ** 2); q *= 1 + .045 * math.sin(a * 32); P.append((ct + q * r * Z * math.cos(a + turn), ct + q * r * Z * math.sin(a + turn)))
    d.polygon(P, fill=255); v = Image.new('L', im.size); dv = ImageDraw.Draw(v)
    for k in (-2, -1, 0, 1, 2): a = math.pi / 2 + k * 1.2566 * .93 + turn; dv.line([(ct, ct), (ct + math.cos(a) * r * .8 * Z, ct + math.sin(a) * r * .8 * Z)], fill=255, width=max(2, int(r * .05 * Z)))
    M = np.asarray(im.resize((n, n), Image.LANCZOS), np.float32) / 255; V = np.asarray(v.resize((n, n), Image.LANCZOS), np.float32) / 255; yy, xx = np.mgrid[:n, :n]; u = (xx - n / 2) / r; w = (yy - n / 2) / r
    t = leafC[int(130 + sh * 60):int(130 + sh * 60) + 120, 430:590]; t = np.asarray(Image.fromarray((t * 255).astype(np.uint8)).resize((n, n)), np.float32) / 255; t = t / t.mean((0, 1)) ; C = np.clip(np.array(tone) * (.6 + .4 * t) * (1 - .18 * (u + w))[..., None] * (1 + V[..., None] * .45), 0, 1)
    an = np.arctan2(w, u) - turn; hgt = -(u * u + w * w) * r * .07 + u * r * rng.normal(0, .12) + w * r * rng.normal(.05, .1) - V * 1.3 + np.abs(np.sin((an - math.pi / 2) * 2.5)) * r * .045; return C, M, hgt
def foliage(w, h, n, rad, dens, edge=0, tones=((.17, .27, .06), (.22, .33, .08), (.13, .21, .05), (.27, .33, .10), (.19, .30, .09), (.35, .33, .11))):
    """Leaves laid over one another from the back to the front"""
    c = Cell(w, h, 4, solid=False); C = np.zeros((h, w, 3), np.float32); A = np.zeros((h, w), np.float32); Z = np.zeros((h, w), np.float32)
    for i in range(n):
        x, y = rng.uniform(0, w), rng.uniform(0, h)
        if rng.uniform() > dens(x / w, y / h): continue
        t = i / n; r = rng.uniform(*rad) * (.75 + .3 * t); tone = np.array(tones[rng.integers(len(tones))]) * (.42 + .75 * t); L, M, Hh = vine_leaf(r, rng.uniform(), rng.normal(0, .6), tone); k = M.shape[0]; x0, y0 = int(x - k / 2), int(y - k / 2); a0, b0, a1, b1 = max(0, x0), max(0, y0), min(w, x0 + k), min(h, y0 + k)
        if a1 <= a0 or b1 <= b0: continue
        sl = (slice(b0, b1), slice(a0, a1)); q = (slice(b0 - y0, b1 - y0), slice(a0 - x0, a1 - x0)); m = M[q]
        # every leaf throws a little shade on those behind it
        shd = gf(np.pad(M, 0), 2.5)[q]; C[sl] *= (1 - .45 * shd * (1 - m))[..., None]; C[sl] = C[sl] * (1 - m[..., None]) + L[q] * m[..., None]; A[sl] = np.maximum(A[sl], m); Z[sl] = np.where(m > .5, Hh[q] + t * 6, Z[sl])
    up = lambda q: np.repeat(np.repeat(q, S, 0), S, 1); c.c = up(C).copy(); c.a = up(A).copy(); c.h = up(gf(Z, .7)).copy(); return c
def flowers():
    t = ((.16, .27, .07), (.12, .20, .05), (.20, .30, .09)); c = foliage(320, 320, 260, (13, 21), lambda x, y: 1 if (x - .5) ** 2 / .2 + (y - .62) ** 2 / .14 < 1 else 0, tones=t)
    for i in range(46):
        x, y = rng.normal(160, 62), rng.normal(150, 48)
        if ((x - 160) / 140) ** 2 + ((y - 170) / 118) ** 2 > 1: continue
        col = ((.62, .05, .06), (.70, .12, .16), (.72, .30, .40))[i % 3]
        for k in range(7): u, v = x + rng.normal(0, 7), y + rng.normal(0, 6); M = petals(c, u, v, 7.5, 5, rng.uniform(0, 2), .55); c.a[M] = 1; c.c[M] = np.array(col) * rng.uniform(.7, 1.15); c.h[M] = 12 + k
    return c
def swatches():
    c = Cell(128, 320, 4); X = np.arange(c.W)[None] / S; c.c[:] = (.045, .045, .048)
    for i, col in enumerate(((.045, .045, .048), (.70, .52, .06), (.42, .21, .12), (.55, .55, .52))): c.c[(np.arange(c.H) // S // 80) == i] = col      # black cable, gas pipe yellow, clay pot, zinc
    return c

LAYOUT = [(rail_sawn, 0, 0), (rail_lattice, 1024, 0), (rail_arches, 0, 384), (rail_iron, 1024, 384), (lace_arch, 0, 768), (lace_small, 1024, 768), (hem, 0, 1024), (beam, 0, 1152), (lambda: Cell(2048, 64), 0, 1216), (boards, 0, 1280), (lambda: Cell(2048, 64, 3), 0, 1408), (lambda: Cell(2048, 64, 1), 0, 1472), (lambda: Cell(2048, 128, 2), 0, 1536), (frieze, 0, 1664), (tin, 0, 1792),
    (door_wood, 0, 1856), (door_iron, 400, 1856), (lambda: sash(0), 800, 1856), (lambda: sash(1), 1056, 1856), (lambda: sash(2), 1312, 1856), (shutter, 1568, 1856), (grille, 1728, 1856), (plates, 1568, 2336), (laundry, 800, 2496), (meter, 1840, 2496),
    (lambda: foliage(640, 320, 760, (15, 24), lambda x, y: 1.15 - ((abs(x - .5) / (.40 + .035 * math.sin(y * 23))) ** 3 + (abs(y - .5 - .06 * math.sin(x * 9)) / (.30 + .09 * math.sin(x * 21 + 1) + .05 * math.sin(x * 47))) ** 2.4) ** 1.5 * .9), 0, 2752), (lambda: foliage(320, 320, 300, (14, 23), lambda x, y: 1 if abs(x - .5 - .05 * math.sin(y * 9)) < .36 * max(0, .92 - y) ** .6 * (1 + .3 * math.sin(y * 17)) and y > .09 else 0), 640, 2752), (flowers, 960, 2752), (ac, 1280, 2752), (dish, 1664, 2752), (swatches, 1920, 2752)]
for f, x, y in LAYOUT: bake(f(), x, y); print('.', end='', flush=True)
# colour runs on under the holes, so far away no dark fringe shows
C, A = sheet['c'], sheet['a']; k = A > .5
for s in (3, 9, 30): b = gf(k.astype(np.float32), s); e = np.stack([gf(C[..., i] * k, s) for i in range(3)], -1) / np.maximum(b, 1e-4)[..., None]; fill = (~k) & (b > .02) & (C.sum(-1) >= 0); C[fill] = e[fill]
rgba = np.dstack([C, A]); Image.fromarray((np.clip(rgba, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/old-c.webp', quality=82, alpha_quality=100, exact=True, method=6)
Image.fromarray((np.clip(sheet['n'], 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/old-d.jpg', quality=72, subsampling=0)
if len(sys.argv) > 3: bg = np.array([.35, .45, .6]); a = (A > .4)[..., None]; Image.fromarray((np.clip(C * a + bg * (1 - a), 0, 1) * 255).astype(np.uint8)).save(sys.argv[3] + '/old_c.png'); Image.fromarray((np.clip(sheet['n'], 0, 1) * 255).astype(np.uint8)).save(sys.argv[3] + '/old_n.png')
