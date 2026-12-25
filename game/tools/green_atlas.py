# Twig cards, bark and fallen leaves from photographed leaves (ambientCG, Poly Haven, all CC0).
# /home/user/assets/v/bin/python -I tools/green_atlas.py  -> site/tex/leaf-{c,a,n,bark,barkn}.webp
import os, glob, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ni
SRC = '/home/user/assets/green/'; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../site/tex/')
R = np.random.default_rng(7); C = 512; SS = 2; S = C * SS
CELL = {n: i for i, n in enumerate('plane planeG lime mulberry robinia oak fruit olive cypress pine box vine ivy grass reed bare mum fallen bush geran'.split())}
CLUS = 'plane planeG lime mulberry robinia oak fruit olive cypress pine bare bush'.split()
# --- single leaves cut from their sheets, stem down
SPIN = {'LeafSet023': 90, 'LeafSet012': -90, 'LeafSet007': 90, 'LeafSet008': 90, 'LeafSet029': 90, 'LeafSet028': 90, 'LeafSet019': -90, 'LeafSet006': 90, 'LeafSet030': -90}
_c = {}
def leaves(s):
    if s in _c: return _c[s]
    c = np.asarray(Image.open(glob.glob(f'{SRC}ls/{s}/*_Color.jpg')[0]).convert('RGB')); a = np.asarray(Image.open(glob.glob(f'{SRC}ls/{s}/*_Opacity.jpg')[0]).convert('L'))
    m = ni.binary_closing(a > 90, iterations=3); lab, n = ni.label(m); L = []
    for sl in ni.find_objects(lab):
        if (sl[0].stop - sl[0].start) * (sl[1].stop - sl[1].start) < 3500: continue
        im = Image.fromarray(np.dstack([c[sl], a[sl]])).rotate(SPIN.get(s, 0), expand=True); b = im.getchannel('A').point(lambda v: 255 * (v > 90)).getbbox(); L.append(im.crop(b))
    _c[s] = L; return L
def tint(im, mul=(1, 1, 1), sat=1., val=1., to=None, k=0.):
    x = np.asarray(im).astype(np.float32); rgb = x[..., :3]; g = rgb.mean(-1, keepdims=True); rgb = g + (rgb - g) * sat
    if to is not None: lum = g / max(1, g[x[..., 3] > 128].mean()); rgb = rgb * (1 - k) + lum * np.array(to) * k
    return Image.fromarray(np.dstack([np.clip(rgb * np.array(mul) * val, 0, 255), x[..., 3]]).astype(np.uint8))
class Cell:
    def __init__(s, n=S): s.n = n; s.c = np.zeros((n, n, 3), np.float32); s.a = np.zeros((n, n), np.float32); s.t = np.zeros((n, n, 2), np.float32)
    # stick a picture with its foot at (x,y), pointing along ang (0 = up, clockwise), l pixels long, squeezed to w of its width
    def put(s, im, x, y, ang, l, w=1., val=1., tilt=None, nrm=None):
        k = l / im.height; W, H = max(2, round(im.width * k * w)), max(2, round(l)); q = np.asarray(im.resize((W, H), Image.LANCZOS)).astype(np.float32)
        t = np.radians(ang); ca, sa = np.cos(t), np.sin(t); r = int(np.hypot(W, H)) + 2; x0, x1, y0, y1 = max(0, int(x - r)), min(s.n, int(x + r)), max(0, int(y - r)), min(s.n, int(y + r))
        if x1 <= x0 or y1 <= y0: return
        Y, X = np.mgrid[y0:y1, x0:x1].astype(np.float32); dx, dy = X - x, Y - y; u = dx * ca + dy * sa + W / 2; v = H + (-dx * sa + dy * ca)
        g = [ni.map_coordinates(q[..., i], [v, u], order=1, mode='constant') for i in range(4)]; a = np.clip(g[3] / 255, 0, 1); a = np.clip((a - .25) * 2, 0, 1)
        e = np.clip(g[3], 1, 255) / 255; tl = R.normal(0, .28, 2) if tilt is None else tilt; f = np.sign(u - W / 2) * np.clip(np.abs(u - W / 2) / (W * .12), 0, 1) * .33 if im.width > 12 else np.clip((u - W / 2) / W * 1.6, -.8, .8)
        sl = np.s_[y0:y1, x0:x1]
        if nrm is None: N = np.dstack([f * ca + tl[0], -f * sa * -1 * -1 + tl[1]])
        else: nq = np.asarray(nrm); N = np.dstack([ni.map_coordinates(ni.zoom(nq[..., i], (H / nq.shape[0], W / nq.shape[1]), order=1), [v, u], order=1) for i in range(2)]); N = np.dstack([N[..., 0] * ca + N[..., 1] * sa, -N[..., 0] * sa + N[..., 1] * ca])
        # a soft shadow of this leaf on what lies below it
        sh = ni.gaussian_filter(a, 5) * .34; s.c[sl] *= 1 - sh[..., None]
        for i in range(3): s.c[sl][..., i] = s.c[sl][..., i] * (1 - a) + g[i] * val * a
        s.t[sl] = s.t[sl] * (1 - a[..., None]) + N * a[..., None]; s.a[sl] = np.maximum(s.a[sl], a)
    def stick(s, P, r0, r1, col=(92, 74, 56)):
        P = np.array(P, np.float32)
        for i in range(len(P) - 1):
            n = max(2, int(np.hypot(*(P[i + 1] - P[i])) / 2)); 
            for j in range(n):
                t = (i + j / n) / (len(P) - 1); p = P[i] + (P[i + 1] - P[i]) * j / n; r = max(1., r0 + (r1 - r0) * t); x0, x1, y0, y1 = int(p[0] - r - 2), int(p[0] + r + 3), int(p[1] - r - 2), int(p[1] + r + 3)
                if x0 < 0 or y0 < 0 or x1 >= s.n or y1 >= s.n: continue
                Y, X = np.mgrid[y0:y1, x0:x1]; d = np.hypot(X - p[0], Y - p[1]); a = np.clip(r - d + .5, 0, 1); sh = 1 - .35 * np.clip((X - p[0]) / r, -1, 1)
                for k in range(3): s.c[y0:y1, x0:x1, k] = s.c[y0:y1, x0:x1, k] * (1 - a) + col[k] * sh * a
                s.a[y0:y1, x0:x1] = np.maximum(s.a[y0:y1, x0:x1], a)
    def pil(s): return Image.fromarray(np.dstack([np.clip(s.c, 0, 255), s.a * 255]).astype(np.uint8))
def curve(x, y, ang, l, bend, n=14):
    P = [(x, y)]; a = np.radians(ang)
    for i in range(n): x += np.sin(a) * l / n; y -= np.cos(a) * l / n; a += np.radians(bend) / n; P.append((x, y))
    return P
ang_at = lambda P, i: np.degrees(np.arctan2(P[min(i + 1, len(P) - 1)][0] - P[max(i - 1, 0)][0], -(P[min(i + 1, len(P) - 1)][1] - P[max(i - 1, 0)][1])))
def twig(pick, leaf, nmain, side, col=(96, 78, 58), sidel=.42, spread=58, squeeze=(.55, 1), droop=0, full=.86):
    c = Cell(); M = curve(S / 2, S - 6, R.uniform(-5, 5), S * full - leaf * .75, R.uniform(-16, 16)); lay = []; sticks = [(M, 7, 3)]
    for i in range(side):
        k = int(len(M) * (.22 + .55 * i / max(1, side - 1))); sg = -1 if i % 2 else 1; sticks.append((curve(*M[k], ang_at(M, k) + sg * R.uniform(38, 58), S * sidel * R.uniform(.75, 1.05), -sg * R.uniform(5, 30)), 4, 2))
    for P, _, _ in sticks:
        n = nmain if P is M else max(3, int(nmain * .62))
        for i in range(n):
            t = .16 + .84 * i / (n - 1); k = min(len(P) - 1, int(t * (len(P) - 1) + .5)); sg = -1 if i % 2 else 1; end = i == n - 1
            lay.append((R.random(), *P[k], ang_at(P, k) + (0 if end else sg * R.uniform(spread * .5, spread * 1.25)) + R.normal(0, 7) + droop, leaf * R.uniform(.72, 1.08)))
    lay.sort(); half = len(lay) * .45
    for i, (z, x, y, a, l) in enumerate(lay):
        if i == int(half): [c.stick(P, r0, r1, col) for P, r0, r1 in sticks]
        c.put(pick(), x, y, a, l, R.uniform(*squeeze), .62 + .38 * z)
    return c
def mix(*W):  # (set, weight, tint kwargs)
    w = np.array([q[1] for q in W], float); w /= w.sum()
    def f():
        s, _, k = W[R.choice(len(W), p=w)]; L = leaves(s); k = dict(k); k['val'] = k.get('val', 1) * R.uniform(.86, 1.1); return tint(L[R.integers(len(L))], **k)
    return f
GOLD, OCH, OLV = (205, 160, 38), (170, 112, 40), (128, 134, 48)
cells = {}
cells['plane'] = twig(mix(('LeafSet010', 5, dict(val=.8, sat=.85)), ('LeafSet010', 3, dict(to=(150, 148, 52), k=.6)), ('LeafSet010', 2, dict(to=GOLD, k=.65)), ('LeafSet021', 1, dict(val=.9))), 270, 11, 5, spread=62)
cells['planeG'] = twig(mix(('LeafSet021', 3, dict(val=.95)), ('LeafSet010', 3, dict(to=GOLD, k=.75)), ('LeafSet010', 2, dict(to=(176, 118, 44), k=.8)), ('LeafSet010', 2, dict(to=OLV, k=.6))), 270, 10, 5, spread=64)
cells['lime'] = twig(mix(('LeafSet023', 4, dict(val=.72, sat=.8)), ('LeafSet023', 3, dict(to=(178, 158, 44), k=.7)), ('LeafSet023', 2, dict(to=GOLD, k=.8))), 195, 14, 6)
cells['mulberry'] = twig(mix(('Leaf001', 4, dict(val=.7, sat=.85)), ('LeafSet014', 2, dict(val=.75)), ('LeafSet007', 2, dict(val=.85, sat=.8)), ('Leaf001', 2, dict(to=(190, 170, 50), k=.7))), 210, 13, 5)
cells['oak'] = twig(mix(('LeafSet016', 4, dict(val=.62, sat=.85)), ('LeafSet016', 3, dict(to=(150, 124, 48), k=.7)), ('LeafSet012', 3, dict(val=.95)), ('LeafSet016', 1, dict(to=OCH, k=.8))), 185, 14, 6)
cells['fruit'] = twig(mix(('LeafSet001', 4, dict(val=.95)), ('LeafSet014', 2, dict(val=.7)), ('LeafSet008', 3, {}), ('LeafSet007', 1, dict(val=.85, sat=.8)), ('LeafSet011', 1, dict(mul=(1.15, .9, .8)))), 145, 15, 7)
cells['olive'] = twig(mix(('LeafSet013', 5, dict(sat=.35, val=1.05, mul=(.98, 1, .92))), ('LeafSet013', 1, dict(to=(170, 160, 100), k=.6))), 170, 20, 6, col=(120, 108, 92), spread=44, squeeze=(.5, .85))
cells['bush'] = twig(mix(('LeafSet024', 5, dict(val=.85, sat=.8)), ('LeafSet024', 2, dict(to=(150, 140, 50), k=.6)), ('LeafSet022', 1, dict(val=.7))), 135, 14, 7)
def robinia():
    lf = leaves('LeafSet018') ; c = Cell(); M = curve(S / 2, S - 6, 3, S * .62, -14); c.stick(M, 6, 3)
    fr = [(M[int(2 + i * 1.7)], ang_at(M, int(2 + i * 1.7)) + (0 if i == 7 else (-1 if i % 2 else 1) * R.uniform(48, 80)), S * R.uniform(.36, .46)) for i in range(7)] + [(M[-1], ang_at(M, 13), S * .36)]
    for z, ((x, y), a, l) in enumerate(fr):
        P = curve(x, y, a, l, R.uniform(-25, 25), 16); T = [dict(val=.62, sat=.8), dict(val=.62, sat=.8), dict(to=(196, 172, 58), k=.75), dict(to=(150, 152, 56), k=.6)][R.integers(4)]; c.stick(P, 3, 1.4, (120, 116, 60))
        for i in range(2, 17):
            for sg in ((-1, 1) if i < 16 else (0,)): c.put(tint(lf[R.integers(len(lf))], **T), *P[i], ang_at(P, i) + sg * R.uniform(62, 82), 66 * R.uniform(.85, 1.1), R.uniform(.5, .8), R.uniform(.75, 1))
    return c
cells['robinia'] = robinia()
def cypress():
    L = leaves('LeafSet019'); c = Cell()
    for i in range(11): t = i / 10; c.put(tint(L[R.integers(len(L))], sat=.72, val=R.uniform(.5, .74), mul=(1.12, 1, .8)), S / 2 + R.normal(0, 24), S * (.98 - .5 * t), (-1 if i % 2 else 1) * (34 * (1 - t * .75)) + R.normal(0, 7), S * R.uniform(.38, .52), R.uniform(.75, 1))
    return c
cells['cypress'] = cypress()
def pine():  # long paired needles in tufts on a scaly shoot, coloured from a photographed grass blade
    b = leaves('Foliage001'); c = Cell(); M = curve(S / 2, S - 6, 0, S * .60, 10); Q = [(M, 9, 6)] + [(curve(*M[k], sg * 44, S * .3, -sg * 20), 6, 4) for k, sg in ((5, 1), (7, -1))]; J = []
    for P, r0, r1 in Q:
        n = 150 if P is M else 80
        for i in range(n): t = R.beta(1.6, 1); k = int(t * 14); J.append((R.random(), P[k], ang_at(P, k) + R.normal(0, 1) * (22 + 40 * (1 - t)) + R.choice([-1, 1]) * 20, S * R.uniform(.24, .37)))
    J.sort()
    for i, (z, p, a, l) in enumerate(J):
        if i == len(J) // 3: [c.stick(P, r0, r1, (104, 78, 54)) for P, r0, r1 in Q]
        q = b[R.integers(4)]; c.put(tint(q, sat=.72, val=(.5 + .5 * z) * 1.12, mul=(1.06, 1.0, .74)).resize((7, 200)), *p, a, l, .75 * 5 / (7 * l / 200))
    return c
cells['pine'] = pine()
def box():
    L = leaves('LeafSet002'); c = Cell()
    for i in range(26): z = R.random(); t = R.random(); c.put(tint(L[R.integers(len(L))], sat=.85, val=.45 + .5 * i / 26), S * (.5 + .36 * R.uniform(-1, 1) * (.35 + t)), S * (1.0 - .62 * t), R.normal(0, 26), S * R.uniform(.24, .36), R.uniform(.75, 1))
    return c
cells['box'] = box()
cells['vine'] = twig(mix(('LeafSet025', 4, dict(val=.8, sat=.8)), ('LeafSet010', 2, dict(to=(170, 150, 50), k=.7)), ('LeafSet027', 3, dict(mul=(1, .8, .8))), ('LeafSet025', 2, dict(to=(150, 62, 40), k=.75))), 250, 9, 5, col=(104, 78, 54), spread=75)
def ivy():
    c = Cell(); f = mix(('LeafSet017', 6, dict(val=.78)), ('LeafSet029', 3, dict(val=.6, sat=.8)), ('LeafSet029', 1, dict(to=(170, 66, 40), k=.6)))
    for k in range(5): P = curve(S * (.14 + .18 * k), S - 4, R.normal(0, 10), S * .85, R.normal(0, 24)); c.stick(P, 3, 2, (100, 84, 66))
    for i in range(120): t = i / 120; r = R.uniform(0, 1); x, y = S * R.uniform(.1, .9), S * R.uniform(.12, .97); c.put(f(), x, y, R.normal(0, 40), 130 * R.uniform(.6, 1.1), R.uniform(.65, 1), .55 + .45 * t)
    return c
cells['ivy'] = ivy()
def grass():
    c = Cell(); B = leaves('Foliage001') ; D = leaves('Foliage003')
    for i in range(64):
        z = i / 64; a = R.normal(0, 17); q = B[R.integers(len(B))]; dry = R.random() < .32; T = dict(to=(178, 158, 96), k=.8) if dry else dict(val=.85, sat=.75, mul=(1.1, 1, .8)); c.put(tint(q, **T), S * (.5 + R.normal(0, .1)), S - 2, a, S * R.uniform(.45, .93), R.uniform(.22, .42), .5 + .5 * z)
    for i in range(5): c.put(tint(D[R.integers(len(D))], to=(186, 166, 112), k=.6), S * (.5 + R.normal(0, .1)), S - 2, R.normal(0, 12), S * R.uniform(.75, .95), 1)
    return c
cells['grass'] = grass()
def reed():
    c = Cell(); B = leaves('Foliage001'); H = leaves('Foliage002')
    for i in range(13):
        x = S * R.uniform(.25, .75); P = curve(x, S - 2, R.normal(0, 4), S * R.uniform(.55, .72), R.normal(0, 10)); c.stick(P, 4, 2.5, (150, 138, 88)); v = R.uniform(.75, 1)
        for k in range(3, 13, 2): c.put(tint(B[R.integers(4)], to=(172, 156, 84), k=R.uniform(.35, .8)), *P[k], (-1) ** (k // 2) * R.uniform(18, 48), S * R.uniform(.2, .34), .7, v)
        c.put(tint(H[R.integers(len(H))], sat=.8, val=1.05), *P[-1], ang_at(P, 13) + R.normal(0, 5), S * R.uniform(.24, .32), 1.5, v)
    return c
cells['reed'] = reed()
def bare():
    c = Cell(); 
    def go(x, y, a, l, r, d):
        P = curve(x, y, a, l, R.normal(0, 22)); c.stick(P, r, max(1.2, r * .5), (88, 62, 42))
        if d: [go(*P[k], ang_at(P, k) + sg * R.uniform(24, 52), l * R.uniform(.42, .62), r * .55, d - 1) for k, sg in ((3, 1), (5, -1), (8, 1), (10, -1), (12, 1))]
        elif R.random() < .3: c.put(PB(), *P[-1], ang_at(P, 13) + R.normal(0, 40), 110, .7, .9)
    PB = mix(('LeafSet021', 1, dict(to=GOLD, k=.5)), ('LeafSet030', 1, {})); go(S / 2, S - 4, 0, S * .74, 8, 2); return c
cells['bare'] = bare()
def flowers(col, leaf, n, size):
    c = Cell(); f = mix((leaf, 1, dict(val=.62, sat=.8))); p = leaves('LeafSet018')[1]
    for i in range(120): t = R.random() ** .5 * .43; a = R.uniform(0, 6.283); c.put(f(), S * .5 + S * t * np.cos(a), S * .56 + S * t * np.sin(a) * .95, np.degrees(np.arctan2(np.cos(a), -np.sin(a))) + R.normal(0, 40), 120, .8, .4 + .6 * i / 120)
    for i in range(n):
        t = R.random() ** .5 * .41; a = R.uniform(0, 6.283); x, y = S * .5 + S * t * np.cos(a), S * .52 + S * t * np.sin(a) * .92; T = tint(p, to=col[R.integers(len(col))], k=.95); z = R.uniform(.8, 1.05); off = R.uniform(0, 60)
        for ring, (m, k) in enumerate(((13, 1), (10, .7), (6, .42))): [c.put(T, x, y, off + ring * 11 + j * 360 / m, size * k, .75, z * (.8 + .1 * ring), (.5 * np.sin(np.radians(off + j * 360 / m)), -.5 * np.cos(np.radians(off + j * 360 / m)))) for j in range(m)]
    return c
cells['mum'] = flowers([(232, 184, 30), (238, 198, 52), (214, 156, 22)], 'LeafSet025', 95, 46)
cells['geran'] = flowers([(190, 34, 40), (206, 58, 82), (176, 26, 34)], 'LeafSet025', 34, 40)
def fallen():
    c = Cell(); f = mix(('LeafSet021', 3, {}), ('LeafSet027', 3, dict(sat=.85)), ('LeafSet010', 2, dict(to=GOLD, k=.8)), ('LeafSet010', 2, dict(to=(142, 96, 52), k=.85)), ('LeafSet007', 2, dict(sat=.85)), ('LeafSet008', 2, {}), ('LeafSet012', 2, {}), ('LeafSet023', 2, dict(to=(190, 156, 50), k=.8))); q = S // 4
    for i in range(16):
        im = f(); k = min(1, (q - 20) / (im.width / im.height * (q - 20))); l = (q - 20) * k; c.put(im, (i % 4 + .5) * q, (i // 4 + .5) * q + l / 2, 0, l)
    return c
cells['fallen'] = fallen()
# --- whole branch ends for the middle distance, made of the same twigs
def cluster(n):
    t = cells[n]; im = t.pil().resize((C, C), Image.LANCZOS); N = np.dstack([ni.zoom(t.t[..., i], .25, order=1) for i in range(2)]); c = Cell(C); con = n in ('cypress', 'pine'); M = curve(C / 2, C - 2, 0, C * .62, 8)
    if not con: c.stick(M, 5, 2.5)
    J = [(R.random(), M[k], sg * a + R.normal(0, 8)) for k, sg, a in ((2, 1, 62), (3, -1, 60), (5, 1, 52), (6, -1, 55), (8, 1, 45), (9, -1, 42), (11, 1, 30), (12, -1, 26), (13, 1, 4), (7, 1, 14), (4, -1, 18))]; J.sort()
    for z, p, a in J: c.put(im if R.random() < .5 else im.transpose(Image.FLIP_LEFT_RIGHT), *p, a, C * R.uniform(.34, .42), 1, .66 + .36 * z, nrm=N)
    return c
def fill(c, a):  # colour bleeds outward so small mips keep leaf colour, not black
    w = a[..., None]; lev = [(c * w, w)]
    while lev[-1][0].shape[0] > 1: p, q = lev[-1]; h, k = p.shape[0] // 2, p.shape[1] // 2; lev.append((p.reshape(h, 2, k, 2, -1).mean((1, 3)), q.reshape(h, 2, k, 2, -1).mean((1, 3))))
    o = lev[-1][0] / np.maximum(lev[-1][1], 1e-6)
    for p, q in lev[-2::-1]: o = o.repeat(2, 0).repeat(2, 1); o = np.where(q > .02, p / np.maximum(q, 1e-6), o)
    return o
W, H = 2048, 3072; Co, Al, No = np.zeros((H, W, 3), np.float32), np.zeros((H, W), np.float32), np.full((H, W, 3), 128, np.float32)
def place(cell, x, y, sz):
    f = cell.n // sz; ds = lambda v: v.reshape(sz, f, sz, f, -1).mean((1, 3)); a = ds(cell.a)[..., 0]; w = cell.a[..., None]; c = ds(cell.c) if f == 1 else ds(cell.c * 1.); m = a[..., None]
    pre = np.where(cell.a[..., None] > 0, cell.c, 0); al = ds((cell.c.sum(-1, keepdims=True) > 0).astype(np.float32)); c = ds(pre) / np.maximum(al, 1e-4)
    b = 3; a[:, :b] = a[:, -b:] = 0; a[:b] = 0
    Co[y:y + sz, x:x + sz] = fill(c, a); Al[y:y + sz, x:x + sz] = a; t = ds(cell.t) / np.maximum(m, .05) * (m > .05); No[y:y + sz, x:x + sz, :2] = np.clip(128 + 127 * t[..., :2], 0, 255)
for n, i in CELL.items(): place(cells[n], i % 4 * C, i // 4 * C, C)
for i, n in enumerate(CLUS): place(cluster(n), i % 8 * 256, 5 * C + i // 8 * 256, 256)
img = lambda x: Image.fromarray(np.clip(x, 0, 255).astype(np.uint8))
# late sun wants clear greens and golds
g = Co.mean(-1, keepdims=True); Co = np.clip((g + (Co - g) * 1.12) * 1.12, 0, 255)
img(Co).save(OUT + 'leaf-c.webp', quality=80, method=6); img(Al * 255).save(OUT + 'leaf-a.webp', quality=72, method=6); img(No).resize((1024, 1536), Image.LANCZOS).save(OUT + 'leaf-n.webp', quality=70, method=6)
# --- six barks one above the other
B = [('japanese_sycamore', 1, .95), ('bark_brown_02', .45, 1.0), ('pine_bark', .85, 1.05), ('chinese_cedar_bark', .6, 1.15), ('bark_platanus', .6, 1.25), ('sakura_bark', .7, .85)]; bc, bn = [], []
for k, sat, val in B:
    d, n = (Image.open(f'{SRC}bark/{k}-{m}.jpg').convert('RGB') for m in 'dn')
    if d.height > d.width: d, n = (q.crop((0, 0, q.width, q.width)) for q in (d, n))
    x = np.asarray(d.resize((512, 512), Image.LANCZOS)).astype(np.float32); g = x.mean(-1, keepdims=True); bc.append((g + (x - g) * sat) * val); bn.append(np.asarray(n.resize((256, 256), Image.LANCZOS)).astype(np.float32))
img(np.concatenate(bc)).save(OUT + 'leaf-bark.webp', quality=78, method=6); img(np.concatenate(bn)).save(OUT + 'leaf-barkn.webp', quality=80, method=6)
if len(sys.argv) > 1: bg = np.full((H, W, 3), 150.); img(bg * (1 - Al[..., None]) + Co * Al[..., None]).resize((1024, 1536)).save(sys.argv[1])
for f in sorted(glob.glob(OUT + 'leaf-*')): print(os.path.basename(f), os.path.getsize(f) // 1024, 'KB')
