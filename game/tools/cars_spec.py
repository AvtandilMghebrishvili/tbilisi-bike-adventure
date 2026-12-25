"""What each part of each source model is. A rule is (pattern on "object|material", class or class+texture size or function)."""
import numpy as np, math
A = lambda **k: k
CLASSES = dict(
    paint=A(kind=1, rgb=(1, 1, 1), r=.34), band=A(kind=6, rgb=(1, 1, 1), r=.34),
    trim=A(rgb=(.022, .022, .024), r=.62), gloss=A(rgb=(.008, .008, .009), r=.12), rubber=A(rgb=(.012, .012, .012), r=.85), under=A(rgb=(.02, .019, .018), r=.95), undertex=A(rgb=(.6, .6, .6), r=.9),
    chrome=A(rgb=(.72, .73, .74), r=.16, m=1), metal=A(rgb=(.42, .43, .44), r=.4, m=.9), grille=A(rgb=(.12, .12, .125), r=.35, m=.7),
    tyre=A(rgb=(.014, .0138, .0135), r=.92, turns=1), rim=A(rgb=(.46, .47, .48), r=.32, m=.75, turns=1), rimtex=A(rgb=(1, 1, 1), r=.42, m=.35, turns=1), wheeltex=A(rgb=(1, 1, 1), r=.5, m=.1, turns=1), rimdark=A(rgb=(.05, .05, .052), r=.45, m=.5, turns=1), disc=A(rgb=(.2, .19, .18), r=.5, m=.7),
    lamp=A(kind=2, rgb=(1, 1, 1), r=.2), white=A(kind=2, rgb=(.82, .83, .84), r=.14), red=A(kind=2, rgb=(.5, .012, .01), r=.12), amber=A(kind=2, rgb=(.85, .2, .015), r=.14),
    glass=A(rgb=(.018, .026, .024), r=.04, glass=.52), tint=A(rgb=(.008, .01, .011), r=.04, glass=.66), dark=A(rgb=(.012, .014, .016), r=.05), lens=A(rgb=(.8, .82, .84), r=.05, glass=.09), redlens=A(rgb=(.45, .01, .008), r=.06, glass=.22),
    inner=A(rgb=(.05, .049, .047), r=.85, inner=1), innerdark=A(rgb=(.02, .02, .021), r=.85, inner=1), innerlight=A(rgb=(.24, .22, .19), r=.9, inner=1), leather=A(rgb=(.16, .1, .06), r=.6, inner=1), innertex=A(rgb=(1, 1, 1), r=.8, inner=1), pole=A(kind=7, rgb=(.75, .42, .02), r=.4, inner=1), seat=A(kind=7, rgb=(.03, .06, .16), r=.85, inner=1),
    lit=A(kind=7, rgb=(.05, .049, .047), r=.85, inner=1), litroof=A(kind=7, rgb=(.4, .39, .36), r=.9, inner=1),
    plate=A(kind=4, rgb=(1, 1, 1), r=.4), display=A(kind=5, rgb=(.02, .02, .02), r=.3))
ones = lambda q: np.ones(len(q['p']), bool)

def sample(q):
    """Colour of the picture in the middle of every face"""
    from cars_build import base_image, pixels
    a = pixels(base_image(q['mat']), (1024, 1024)).astype(float); u = q['u'].mean(1); u = u - np.floor(u); return a[np.clip(((1 - u[:, 1]) * 1024).astype(int), 0, 1023), np.clip((u[:, 0] * 1024).astype(int), 0, 1023)]
def lamps(size, *where):
    """Body faces whose picture is lamp-coloured inside the given boxes (|x|0,|x|1,y0,y1,z0,z1) are lamps, the rest paint"""
    def f(q):
        c = q['p'].mean(1); m = np.zeros(len(c), bool)
        for x0, x1, y0, y1, z0, z1 in where: m |= (abs(c[:, 0]) > x0) & (abs(c[:, 0]) < x1) & (c[:, 1] > y0) & (c[:, 1] < y1) & (c[:, 2] > z0) & (c[:, 2] < z1)
        return [(m, f'lamp+{size}'), (~m, f'paint+{size}')]
    return f
def ramp(v, a, b): return np.clip((v - a) / (b - a), 0, 1)
hue = lambda i, j, k: lambda a: ramp(a[..., i] / (np.maximum(a[..., j], a[..., k]) + 8), 1.12, 1.4) * ramp(a[..., i], 38, 70)
worn = lambda a: ramp(a[..., 2] / (a[..., 0] + 1), 1.03, 1.12) * ramp(a[..., 2], 50, 80) * (1 - ramp(a[..., 2], 190, 215))
bright = lambda a: ramp(a.min(2), 120, 175)
def rearred(q): r = q['p'].mean(1)[:, 2] < 0; return [(r, 'redlens'), (~r, 'lens')]
RAZOR = [(r'wheel_wheel_rubber', 'tyre'), (r'wheel_(metal_dark|brakes)', 'disc'), (r'[BF][LR]_wheel_metal', 'rim'), (r'[BF][LR]_wheel_chrome', 'rim'), (r'[BF][LR]_wheel_black', 'rimdark'), (r'exterior_glass', 'glass'), (r'lights_glass_|lights_.*\|glass', rearred), (r'varnish', 'paint'), (r'blinker', 'amber'), (r'brakelights_red', 'red'), (r'lights_white|front_lamps', 'white'), (r'mirror_', 'chrome'), (r'lights_chrome', 'chrome'), (r'chrome', 'chrome'), (r'exterior_metal', 'metal'), (r'interior_metal', 'inner'), (r'lights_black|exterior_black|\|black', 'trim'), (r'leather', 'innerdark'), (r'panel|interior|driving', 'inner')]

def side_windows(S, C):
    """Turns the delivery van into a minibus: glazing laid on the ray-cast body side, seals round it"""
    from cars_build import tree; from mathutils import Vector
    paint = np.array([g['kind'] == 1 for g in S.groups])[S.g]; T = tree(S.p[paint]); P, N, G = [], [], []
    def panel(zs, ys, side, off, cls):
        g = S.group(**(dict(C[cls]) | dict(rgb=tuple(C[cls]['rgb']), name=cls))); nz, ny = 9, 6; V = np.zeros((ny + 1, nz + 1, 3))
        for j in range(ny + 1):
            for i in range(nz + 1):
                y = ys[0] + (ys[1] - ys[0]) * j / ny
                if side == 0: x = zs[0] + (zs[1] - zs[0]) * i / nz; o, d = (x, y, -9), (0, 0, 1)
                else: z = zs[0] + (zs[1] - zs[0]) * i / nz; o, d = (side * 9, y, z), (-side, 0, 0)
                h = T.ray_cast(Vector(o), Vector(d), 9.5)[0]; V[j, i] = h if h is not None else np.nan
        ax = 2 if side == 0 else 0; sg = -1 if side == 0 else side; a = V[..., ax]; y = np.linspace(0, 1, ny + 1)
        for j in range(ny + 1): m = np.nanmax(a[j] * sg) if np.isfinite(a[j]).any() else np.nan; a[j] = m * sg     # ribs and shut lines go under the glass
        ok = np.isfinite(a[:, 0]); co = np.polyfit(y[ok], a[ok, 0], 2); fit = np.polyval(co, y); a[:] = (fit + sg * (np.nanmax((a[ok, 0] - fit[ok]) * sg) + off))[:, None]
        n = np.zeros(3); n[ax] = sg
        for j in range(ny):
            for i in range(nz):
                q = [V[j, i], V[j, i + 1], V[j + 1, i + 1], V[j + 1, i]]; q = q if np.cross(q[1] - q[0], q[2] - q[0]) @ n > 0 else q[::-1]
                if np.isfinite(q).all(): P.append([q[0], q[1], q[2]]); P.append([q[0], q[2], q[3]]); m = np.cross(q[1] - q[0], q[2] - q[0]); m /= np.linalg.norm(m); N.extend([[m] * 3] * 2); G.extend([g] * 2)
    for s in (1, -1):
        for z0, z1 in ((-.42, .62), (-1.42, -.5), (-2.3, -1.5)): panel((z0 - .025, z1 + .025), (1.3, 2.0), s, .006, 'rubber'); panel((z0, z1), (1.325, 1.975), s, .013, 'dark')
    for x0, x1 in ((.07, .74), (-.74, -.07)): panel((x0 - .02, x1 + .02), (1.33, 1.99), 0, .006, 'rubber'); panel((x0, x1), (1.35, 1.97), 0, .013, 'dark')
    S.p = np.concatenate([S.p, P]); S.n = np.concatenate([S.n, N]); S.u = np.concatenate([S.u, np.zeros((len(P), 3, 2))]); S.g = np.concatenate([S.g, G])
    # route number behind the windscreen, on the passenger side
    A = tree(S.p); c = [np.array(A.ray_cast(Vector((x, y, 9)), Vector((0, 0, -1)), 12)[0]) + [0, .003, .006] for x, y in ((-.92, 1.56), (-.22, 1.56), (-.92, 1.65))]; S.display = [(c[0], c[1] - c[0], c[2] - c[0])]

def cabin(x, z0, z1, sill, roof, rz, seats=0, dash=None):
    """Floor, door cards and headlining; also seats and a dashboard where the model came empty"""
    def f(S, C):
        P, G = [], []; g = {n: S.group(**(dict(C[n]) | dict(rgb=tuple(C[n]['rgb']), name=n))) for n in ('innerdark', 'inner', 'innerlight')}
        def quad(q, n, cls): q = np.array(q, float); q = q if np.cross(q[1] - q[0], q[2] - q[0]) @ n > 0 else q[::-1]; P.extend([q[[0, 1, 2]], q[[0, 2, 3]]]); G.extend([g[cls]] * 2)
        def box(c, s, cls, lean=0):
            c, h = np.array(c, float), np.array(s, float) / 2; a, b = math.cos(lean), math.sin(lean); R = np.array([[1, 0, 0], [0, a, b], [0, -b, a]])
            for k in range(3):
                for d in (-1, 1): e = np.eye(3); u, v = e[(k + 1) % 3] * h, e[(k + 2) % 3] * h; quad([c + R @ (e[k] * d * h + u * i + v * j) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))], R @ e[k] * d, cls)
        y = .34; quad([[-x, y, z0], [x, y, z0], [x, y, z1], [-x, y, z1]], [0, 1, 0], 'innerdark'); w = x * .84; quad([[-w, roof, rz[0]], [w, roof, rz[0]], [w, roof, rz[1]], [-w, roof, rz[1]]], [0, -1, 0], 'innerlight')
        for s in (1, -1): quad([[s * x, y, z0], [s * x, y, z1], [s * (x - .03), sill, z1 - .1], [s * (x - .03), sill, z0]], [-s, 0, 0], 'inner')
        if seats:
            for a in (-.36, .36): box((a, .5, .1), (.5, .16, .52), 'inner', -.12); box((a, .82, -.24), (.5, .62, .12), 'inner', -.22); box((a, 1.17, -.32), (.26, .16, .08), 'inner', -.15)
            box((0, .5, -.85), (1.26, .18, .5), 'inner', -.1); box((0, .8, -1.14), (1.26, .6, .12), 'inner', -.3)
            for a in (-.36, .36): box((a, 1.1, -1.22), (.24, .13, .07), 'inner', -.2)
        if dash: box((0, dash[1] - .13, dash[0]), (2 * x - .04, .26, .4), 'innerdark'); box((.36, dash[1] + .03, dash[0] - .12), (.36, .08, .2), 'innerdark'); [box((.36 + .17 * math.sin(t), dash[1] - .02 + .16 * math.cos(t), dash[0] - .33 + .06 * math.cos(t)), (.1, .03, .03), 'innerdark') if abs(math.sin(t)) < .5 else box((.36 + .17 * math.sin(t), dash[1] - .02 + .16 * math.cos(t), dash[0] - .33 + .06 * math.cos(t)), (.03, .1, .03), 'innerdark') for t in np.arange(12) * math.pi / 6]
        P = np.array(P); N = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); N /= np.linalg.norm(N, axis=1, keepdims=True); S.p = np.concatenate([S.p, P]); S.n = np.concatenate([S.n, np.repeat(N[:, None], 3, 1)]); S.u = np.concatenate([S.u, np.zeros((len(P), 3, 2))]); S.g = np.concatenate([S.g, G])
    return f
def seams(*lines):
    """Door gaps and mouldings for bodies modelled without: strips laid on the side. line: (class, width, [(z, y), ...])"""
    def f(S, C):
        from cars_build import tree; from mathutils import Vector
        T = tree(S.p[np.array([g['kind'] == 1 or g['name'] in ('glass', 'dark') for g in S.groups])[S.g]]); P, G = [], []
        for cls, w, pts in lines:
            g = S.group(**(dict(C[cls]) | dict(rgb=tuple(C[cls]['rgb']), name=cls))); q = [np.array(pts[0], float)]
            for a, b in zip(pts, pts[1:]): a, b = np.array(a, float), np.array(b, float); n = max(1, int(np.linalg.norm(b - a) / .09)); q += [a + (b - a) * i / n for i in range(1, n + 1)]
            q = np.array(q); t = np.gradient(q, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); m = np.stack([-t[:, 1], t[:, 0]], 1) * w / 2
            for s in (1, -1):
                hit = lambda v: T.ray_cast(Vector((s * 4, v[1], v[0])), Vector((-s, 0, 0)), 5)[0]; E = [[hit(a) for a in q + k * m] for k in (-1, 1)]
                for i in range(len(q) - 1):
                    c = [E[0][i], E[0][i + 1], E[1][i + 1], E[1][i]]
                    if any(h is None for h in c): continue
                    c = np.array(c) + [s * .003, 0, 0]; c = c if np.cross(c[1] - c[0], c[2] - c[0])[0] * s > 0 else c[::-1]; P += [c[[0, 1, 2]], c[[0, 2, 3]]]; G += [g, g]
        P = np.array(P); N = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; S.p = np.concatenate([S.p, P]); S.n = np.concatenate([S.n, np.repeat(N[:, None], 3, 1)]); S.u = np.concatenate([S.u, np.zeros((len(P), 3, 2))]); S.g = np.concatenate([S.g, G])
    return f
def both(*f): return lambda S, C: [g(S, C) for g in f]

def leaf(q):
    c, p = q['c'], q['p'].mean(1); L = c.max(1); red = (c[:, 0] > .3) & (c[:, 0] > c[:, 1] * 1.7); r = [np.hypot(p[:, 1] - .32, p[:, 2] - z) for z in LEAFZ]; w = (np.minimum(*r) < .325) & (abs(p[:, 0]) > .6)
    wb = w & (np.minimum(*r) > .215); lit = L > .3
    head = ~w & ~lit & ~red & (abs(p[:, 0]) > .5) & (p[:, 1] > .66) & (p[:, 1] < .9) & (p[:, 2] > 1.5) & (p[:, 2] < 2.05); lit = lit | head; red = red & (p[:, 2] < 0)
    return [(head, 'white'), (wb, 'tyre'), (w & ~wb & lit, 'rim'), (w & ~wb & ~lit, 'rimdark'), (~w & red, 'red'), (~w & ~red & lit & ~head, 'paint'), (~w & ~red & ~lit & (p[:, 1] > .8), 'dark'), (~w & ~red & ~lit & (p[:, 1] <= .8), 'trim')]
LEAFZ = (1.34, -1.36)
def w124_head(q): x = abs(q['p'].mean(1)[:, 0]); m = x > .74; return [(m, 'amber'), (~m, 'white')]
def w124_tail(q): c = q['p'].mean(1); lo = c[:, 1] < np.percentile(q['p'][..., 1], 42); out = abs(c[:, 0]) > .62; return [(~lo, 'red'), (lo & out, 'amber'), (lo & ~out, 'white')]

def bus(Soup, spec):
    """Twelve-metre low-floor city bus, drawn from its own plan outline: position = outline(s) drawn in by the height profile"""
    S = Soup(); L, W, R, RB = 12.0, 2.55, .34, .16; hw, hl = W / 2, L / 2; GR = {}
    def g(cls):
        if cls not in GR: c = dict(CLASSES[cls]); c.pop('turns', 0); GR[cls] = S.group(**(c | dict(rgb=tuple(c['rgb']), name=cls)))
        return GR[cls]
    def inset(y): return .0 if y < 1.0 else .045 * (y - 1) if y < 2.62 else .073 + .2 * (1 - math.sqrt(max(0, 1 - ((y - 2.62) / .33) ** 2)))
    def sidept(side, z, y): x = hw - inset(y); return np.array([side * x, y, z])
    def frontpt(end, x, y):   # rounded corners and a gently bowed face
        r = R if end > 0 else RB; i = inset(y); w = hw - i; bow = .05 * (1 - (x / hw) ** 2) if end > 0 else .015 * (1 - (x / hw) ** 2); lean = .1 * max(0, (y - 1.05)) ** 1.3 * .6 if end > 0 else 0; ax = min(abs(x), w); d = max(0, ax - (w - r)); return np.array([math.copysign(ax, x), y, end * (hl - .05 - lean - (r - math.sqrt(max(0, r * r - d * d))) + bow)])
    def quad(P, cls, want, uv=None):
        P = np.array(P); n = np.cross(P[1] - P[0], P[2] - P[0]) + np.cross(P[2] - P[0], P[3] - P[0]); l = np.linalg.norm(n)
        if l < 1e-9: return
        if n @ want < 0: P = P[::-1]; n = -n
        S.add(P[[0, 1, 2, 0, 2, 3]], np.tile(n / l, (6, 1)), np.zeros((6, 2)), g(cls))
    def smooth(fn, us, ys, cls, off, want):
        def nrm(u, y): e = 1e-3; a = fn(u + e, y) - fn(u - e, y); b = fn(u, y + e) - fn(u, y - e); n = np.cross(a, b); n = n / (np.linalg.norm(n) + 1e-12); return n if n @ want(u) > 0 else -n
        P = [[fn(u, y) + nrm(u, y) * off for u in us] for y in ys]; N = [[nrm(u, y) for u in us] for y in ys]
        for j in range(len(ys) - 1):
            for i in range(len(us) - 1):
                k = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]; p = np.array([P[a][b] for a, b in k]); n = np.array([N[a][b] for a, b in k])
                if np.cross(p[1] - p[0], p[2] - p[0]) @ n[0] < 0: p, n = p[::-1], n[::-1]
                S.add(p[[0, 1, 2, 0, 2, 3]], n[[0, 1, 2, 0, 2, 3]], np.zeros((6, 2)), g(cls))
    def box(c, s, cls):
        c, s = np.array(c, float), np.array(s, float) / 2
        for a in range(3):
            for d in (-1, 1): n = np.zeros(3); n[a] = d; b, e = [(1, 2), (2, 0), (0, 1)][a]; q = []; [q.append([(c + n * s + np.eye(3)[b] * s * i + np.eye(3)[e] * s * j)][0]) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; quad(q, cls, n)
    ar = .6; wz = [z for _, z, _ in spec['wheels'][::2]]
    arch = lambda z: max([.31] + [.48 + math.sqrt(max(0, ar * ar - (z - c) ** 2)) for c in wz if abs(z - c) < ar])
    doors = [(3.98, 5.22), (-.62, .74), (-4.55, -3.35)]
    roofy = [2.62, 2.72, 2.8, 2.87, 2.92, 2.945]
    for side in (1, -1):
        D = doors if side < 0 else []; fr, rr = hl - .05 - R, hl - .05 - RB
        zs = sorted({-rr, fr, *[z for d in D for z in d], *[c + ar * math.cos(a) for c in wz for a in np.linspace(0, math.pi, 17)], *np.arange(-5, 5.4, 1.0)})
        def body(z0, z1, y0, y1, cls, off=0, n=1): smooth(lambda u, y: sidept(side, u, y), np.linspace(z0, z1, n + 1), np.linspace(y0, y1, 3 if y1 < 1.3 else 5), cls, off, lambda u: np.array([side, 0, 0]))
        for z0, z1 in zip(zs, zs[1:]):
            if z1 - z0 < 1e-6: continue
            m = (z0 + z1) / 2; d = next((d for d in D if d[0] < m < d[1]), None)
            if not d:
                a0, a1 = arch(z0 + 1e-7), arch(z1 - 1e-7); lo = [np.array([side * hw, a0, z0]), np.array([side * hw, a1, z1])]; quad([lo[0], lo[1], [side * hw, 1.16, z1], [side * hw, 1.16, z0]], 'paint', np.array([side, 0, 0]))
                if a0 > .35 or a1 > .35: quad([lo[0], lo[1], lo[1] - [side * .5, 0, 0], lo[0] - [side * .5, 0, 0]], 'under', np.array([0, -1, 0])); quad([lo[0] + [side * .006, 0, 0], lo[1] + [side * .006, 0, 0], lo[1] + [side * .006, .035, 0], lo[0] + [side * .006, .035, 0]], 'rubber', np.array([side, 0, 0]))
                else: quad([lo[0] + [side * .008, .0, 0], lo[1] + [side * .008, 0, 0], lo[1] + [side * .008, .09, 0], lo[0] + [side * .008, .09, 0]], 'trim', np.array([side, 0, 0]))
            smooth(lambda u, y: sidept(side, u, y), [z0, z1], roofy, 'paint', 0, lambda u: np.array([side, .2, 0]))
        body(-rr, fr, 2.46, 2.62, 'gloss', 0, 10)
        # windows: one dark band, panes 2 cm behind it
        edges = [-rr + .1, -4.7, -3.2, -1.95, -.72, .84, 2.15, 3.45, 3.86] if side < 0 else [-rr + .1, -4.45, -3.1, -1.75, -.4, .95, 2.3, 3.55]
        spans = [(a, b) for a, b in zip(edges, edges[1:]) if not any(d[0] - .01 < (a + b) / 2 < d[1] + .01 for d in D)]
        if side > 0: spans += [(3.62, 5.25)]
        cover = sorted([(d[0], d[1]) for d in D]); cur = -rr
        for a, b in cover + [(fr, fr)]:
            z = cur; 
            for p, q in sorted(x for x in spans if cur - .01 <= x[0] and x[1] <= a + .01) + [(a, a)]:
                q0, q1 = p + .035, q - .035
                if p - z > -.03: body(z, min(q0, a), 1.16, 2.46, 'gloss')
                if q > p: lowy = 1.0 if (p, q) == (3.62, 5.25) else 1.16; body(q0, q1, 1.16, 1.215, 'gloss'); body(q0, q1, 2.42, 2.46, 'gloss'); body(q0, q1, 1.215, 2.42, 'tint' if q1 < 3.6 else 'glass', -.012); (q1 - q0 > .9 and q1 < 3.6) and body(q0, q1, 2.13, 2.15, 'gloss', -.006); z = q1
            cur = b
        for d0, d1 in D:   # two leaves each: rubber edge, black frame, tall pane, handrail
            body(d0, d1, .31, 2.46, 'gloss', -.045); m = (d0 + d1) / 2
            for a, b in ((d0 + .02, m - .012), (m + .012, d1 - .02)): body(a, b, .36, 2.42, 'rubber', -.03); body(a + .05, b - .05, .46, 2.34, 'dark', -.024); box((side * (hw - .012), 1.3, (b - .09) if a < m - .1 else (a + .09)), (.025, .9, .025), 'pole')
            for z in (d0, d1): quad([[side * hw, .31, z], [side * hw, 2.46, z], [side * (hw - .1), 2.46, z], [side * (hw - .05), .31, z]], 'rubber', np.array([0, 0, 1 if z == d0 else -1]))
    # the two ends
    def ends(end, cells):
        r = R if end > 0 else RB; xs0 = [hw - r + r * math.sin(a) for a in np.linspace(0, math.pi / 2, 8)]; grid = sorted({*xs0, *[-x for x in xs0], *np.linspace(-(hw - r), hw - r, 7)})
        for y0, y1, x0, x1, cls, off in cells:
            us = sorted({x0, x1, *[x for x in grid if x0 < x < x1]}); ys = np.array([0, *[]]) if 0 else (np.array(roofy) if y0 >= 2.62 else np.linspace(y0, y1, max(2, int((y1 - y0) / .22) + 1)))
            def fn(u, y):   # by angle in the corners, so that they stay round
                return frontpt(end, u, y)
            smooth(lambda u, y: fn(max(-hw + 1e-4, min(hw - 1e-4, u)), y), us, ys, cls, off, lambda u: np.array([u * .3, .1, end]))
    e = hw
    ends(1, [(.3, .42, -e, e, 'trim', .004), (.42, .62, -e, e, 'paint', 0), (.62, .84, -.72, .72, 'gloss', 0), (.62, .84, .72, 1.0, 'white', -.01), (.62, .84, -1.0, -.72, 'white', -.01), (.62, .84, 1.0, 1.17, 'amber', -.01), (.62, .84, -1.17, -1.0, 'amber', -.01), (.62, .84, 1.17, e, 'paint', 0), (.62, .84, -e, -1.17, 'paint', 0), (.84, 1.12, -e, e, 'paint', 0), (1.12, 1.18, -e, e, 'gloss', 0), (1.18, 2.4, -e, -1.24, 'gloss', 0), (1.18, 2.4, 1.24, e, 'gloss', 0), (1.18, 2.4, -1.24, 1.24, 'glass', -.004), (2.4, 2.62, -e, e, 'gloss', 0), (2.62, 2.945, -e, e, 'paint', 0)])
    ends(-1, [(.3, .5, -e, e, 'trim', .01), (.5, .72, -e, e, 'paint', 0), *[(a, b, s * 1.02 if s > 0 else -e + .04, e - .04 if s > 0 else -1.02, c, -.004) for a, b, c in ((.72, .98, 'red'), (.98, 1.12, 'amber'), (1.12, 1.24, 'white'), (1.24, 1.46, 'red')) for s in (1, -1)], (.72, 1.46, -1.02, 1.02, 'paint', 0), (.72, 1.46, e - .04, e, 'paint', 0), (.72, 1.46, -e, -e + .04, 'paint', 0), (1.46, 1.56, -e, e, 'paint', 0), (1.56, 2.36, -1.08, 1.08, 'dark', 0), (1.56, 2.36, 1.08, e, 'gloss', 0), (1.56, 2.36, -e, -1.08, 'gloss', 0), (2.36, 2.62, -e, e, 'paint', 0), (2.62, 2.945, -e, e, 'paint', 0)])
    for y in np.arange(.8, 1.3, .07): box((0, y, -hl + .028), (1.5, .022, .02), 'trim')                    # engine louvres
    box((0, 2.5, -hl + .05), (.36, .035, .05), 'red')
    # roof, air conditioning, floor, inside
    y = 2.945; q = hw - inset(y); rim = [frontpt(1, x, y) for x in np.linspace(q, -q, 11)] + [frontpt(-1, x, y) for x in np.linspace(-q, q, 11)]; mid = np.array([0, y, 0]); [quad([mid, a, (a + b) / 2, b], 'paint', np.array([0, 1, 0])) for a, b in zip(rim, rim[1:] + rim[:1])]
    for z, l, h in ((2.4, 2.2, .24), (-2.2, 3.0, .3), (-4.7, 1.4, .2)):
        for k, (w, yy) in enumerate(((1.75, .0), (1.6, h))): 0
        b = [(-.9, 0), (-.8, h), (.8, h), (.9, 0)]
        for (x0, a), (x1, c) in zip(b, b[1:]): quad([[x0, y + a, z - l / 2], [x1, y + c, z - l / 2], [x1, y + c, z + l / 2], [x0, y + a, z + l / 2]], 'paint', np.array([(x0 + x1), 1 if a == c else .2, 0]))
        for s in (-1, 1): quad([[x, y + a, z + s * l / 2] for x, a in b], 'paint', np.array([0, 0, s]))
        for i in range(int(l / .5)): box((0, y + h + .004, z - l / 2 + .25 + i * .5), (1.2, .012, .3), 'trim')
    quad([[-1.2, .33, -5.8], [1.2, .33, -5.8], [1.2, .33, 5.7], [-1.2, .33, 5.7]], 'under', np.array([0, -1, 0])); quad([[-1.2, .38, -5.8], [1.2, .38, -5.8], [1.2, .38, 5.7], [-1.2, .38, 5.7]], 'lit', np.array([0, 1, 0])); quad([[-1.15, 2.44, -5.8], [1.15, 2.44, -5.8], [1.15, 2.44, 5.5], [-1.15, 2.44, 5.5]], 'litroof', np.array([0, -1, 0]))
    for z in np.arange(-5.0, 3.2, .82):
        for x in (-.93, -.5, .5, .93):
            if x < 0 and any(d[0] - .3 < z < d[1] + .3 for d in doors): continue
            yb = .8 if abs(z - wz[1]) > .9 else 1.0; box((x, yb, z), (.42, .07, .42), 'seat'); box((x, yb + .36, z - .2), (.42, .66, .06), 'seat')
    for z in (3.0, 1.0, -1.0, -3.0, -4.8):
        for x in (.27, -.27): box((x, 1.42, z), (.035, 2.05, .035), 'pole')
    box((.55, 1.6, 3.55), (1.2, 1.6, .04), 'lit'); box((.3, .98, 5.2), (2.0, .4, .5), 'innerdark'); box((.62, .95, 4.1), (.5, .5, .5), 'innerdark'); box((.62, 1.45, 3.88), (.46, .7, .1), 'innerdark')
    for s in (1, -1): box((s * 1.36, 2.02, 5.86), (.2, .42, .1), 'gloss'); box((s * 1.36, 2.02, 5.805), (.17, .38, .012), 'chrome'); box((s * 1.27, 2.28, 5.8), (.3, .05, .06), 'trim')
    for s in (1, -1): box((s * .42, 1.25, 5.99), (.03, .8, .02), 'rubber')
    # wheels: tyre and steel disc turned on a lathe
    def lathe(prof, c, side, cls, wheel, seg=30):
        a = np.linspace(0, 2 * math.pi, seg + 1); k = dict(CLASSES[cls]); k.pop('turns', 0); gi = S.group(**(k | dict(rgb=tuple(k['rgb']), name=cls, wheel=wheel)))
        t = np.array([[q[0] - p[0], q[1] - p[1]] for p, q in zip(prof, prof[1:])]); nn = np.stack([t[:, 1], -t[:, 0]], 1); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9
        for (r0, x0), (r1, x1), (nr, nx) in zip(prof, prof[1:], nn):
            for i in range(seg):
                f = lambda r, x, b: np.array([side * x, r * math.sin(b), r * math.cos(b)]) + c; P = [f(r0, x0, a[i]), f(r0, x0, a[i + 1]), f(r1, x1, a[i + 1]), f(r1, x1, a[i])]; n = [np.array([side * nx * -1, -nr * math.sin(b), -nr * math.cos(b)]) for b in (a[i], a[i + 1], a[i + 1], a[i])]
                if np.cross(P[1] - P[0], P[2] - P[0]) @ n[0] < 0 and np.linalg.norm(np.cross(P[1] - P[0], P[2] - P[0])) > 1e-9: P, n = P[::-1], n[::-1]
                P, n = np.array(P), np.array(n); S.add(P[[0, 1, 2, 0, 2, 3]], n[[0, 1, 2, 0, 2, 3]], np.zeros((6, 2)), gi)
    for i, (x, z, r) in enumerate(spec['wheels']):
        s = 1 if x > 0 else -1; c = np.array([x, r, z]); front = z > 0; lathe([(r * .62, .13), (r * .66, .145), (r * .9, .15), (r * .97, .13), (r, .09), (r, -.12)], c, s, 'tyre', i + 1)
        lathe([(0, .16), (.09, .16), (.1, .14), (.13, .135), (.15, .1), (r * .55, .11), (r * .6, .14), (r * .63, .14)] if front else [(0, .13), (.13, .13), (.15, .02), (r * .5, -.02), (r * .56, .02), (r * .6, .13), (r * .63, .135)], c, s, 'rim', i + 1)
        for k in range(10): b = k / 10 * 6.2832; q = c + [s * (.118 if front else -.0), .17 * math.sin(b), .17 * math.cos(b)]; n0 = len(S.g); box(q, (.03, .03, .03), 'metal')
    return S.done()

W = lambda x, zf, zr, r: [(x, zf, r), (-x, zf, r), (x, zr, r), (-x, zr, r)]
CARS = dict(
    saab=A(uid='4db0bcbc', fwd='-y', L=4.8, tyre='M_Wheel_Tire', drop=r'Logo|Number|Spring|Wheel_Axis|Inner_Down|Light_Side_Turn_M_Lights_I', plate=(.5, .85), driver=(.37, 1.17, -.38), wheelpart='Wheel_Rim', rules=[('Wheel_Tire', 'tyre'), (r'Brakes_Box|Brakes_Path', 'disc'), ('M_Wheel_Chrome', 'rimtex+256'), ('M_Wheel_Black', 'under'), (r'Body_Roof_M_Plastic', 'innerlight'), (r'\|M_Body', 'paint'), (r'Handle.*M_Plastic', 'paint'), ('M_Plastic', 'trim'), ('M_Chrome|M_Mirror', 'chrome'), ('Lights_Inside', 'lamp+512'), ('Light_Back.*Lights_Out', 'lens'), ('Lights_Out', 'lens'), ('M_Glass', 'glass'), ('M_Lattice', 'grille'), ('Gray', 'inner'), ('Dark', 'innerdark'), ('Interr?ior_Light', 'innerlight'), ('Black|Rubber', 'rubber'), ('Bottom', 'under')]),
    w212=A(crumbs=.04, badge=[('chrome|plastic', -.12, .12, .5, .74, 2.33, 2.45), ('chrome', -.06, .06, .9, 1.02, -2.4, -2.3)], uid='119c5e10', onewheel=1, fwd='+y', L=4.87, tyre='mat_tires', edit=cabin(.7, -1.4, .95, .9, 1.36, (-1.0, .35)), drop=r'salon|Door.*(inside|leather)|Gauge|Pedal|Hood_mat_chrome|rubber.*Rubber', plate=(.47, .82), driver=(.37, 1.15, -.28), rules=[('mat_tires', 'tyre'), ('mat_wheels', 'rim'), ('mat_brakes', 'disc'), ('mat_body', 'paint'), ('mat_bottom', 'under'), ('mat_chrome', 'chrome'), ('mat_glass', 'glass'), ('mat_lights_glass2', 'redlens'), ('mat_lights_glass', 'lens'), ('mat_lights', 'lamp+256'), ('leather', 'leather'), ('inside|salon', 'inner'), ('plastic', 'trim'), ('rubber', 'rubber')]),
    w124=A(edit=both(seams(('rubber', .009, [(.78, .92), (.8, .6), (.76, .36), (-.24, .36), (-.31, .6), (-.32, .93)]), ('trim', .05, [(1.08, .6), (-.74, .6)]), ('chrome', .025, [(-.1, .8), (-.24, .8)])), cabin(.66, -1.5, .95, .86, 1.27, (-.8, .05), 1, (.82, .92))), uid='4b468dbe', fwd='-y', L=4.74, tyre=r'\|Tire', drop=r'Emblems|\|Logo|Caliper|Suspension', plate=(.42, .78), driver=(.37, 1.1, -.3), rules=[(r'\|Tire', 'tyre'), (r'Rims|Rim_Outter|Bolts', 'rim'), ('Rotor', 'disc'), ('Grill', 'chrome+256'), ('Headlight_Glass', w124_head), (r'Material\.002', w124_tail), ('Bumpers', 'trim'), ('Windshield', 'glass'), ('CarPaint', 'paint'), ('Exhaust', 'metal'), ('Under', 'under'), ('', 'trim')]),
    sedan=A(uid='7fd6e157', fwd='-x', L=4.62, tyre='solar_tier', plate=(.42, .78), driver=(.37, 1.13, -.22), rules=[('solar_tier', 'tyre'), ('wheels_solar_bottom', 'rim'), ('solar_body', 'paint'), ('stoplight.*solar_glass', 'redlens'), ('stoplight.*solar_bottom', 'trim'), ('headlight.*solar_glass', 'lens'), ('solar_glass_rim', 'gloss'), ('solar_glass', 'glass'), ('solar_headlights', 'lamp+512'), ('07', 'grille'), ('headlight.*solar_bottom', 'grille'), ('solar_bottom', lambda q: [(m := (q['p'].mean(1)[:, 2] < -1.6) & (q['p'].mean(1)[:, 1] > .85), 'paint'), (~m, 'trim')]), ('void', 'innerdark')]),
    leaf=A(rough=1, edit=seams(('rubber', .009, [(.83, .84), (.86, .6), (.8, .36), (-1 + .28, .36)]), ('rubber', .009, [(-.42, .92), (-.4, .36)]), ('rubber', .009, [(-1.02, .98), (-.94, .7), (-.74, .5), (-.72, .36)]), ('gloss', .03, [(-.2, .84), (-.36, .84)]), ('gloss', .03, [(-.78, .87), (-.94, .87)])), uid='424e21ec', fwd='+x', L=4.46, smooth=32, weld=2e-3, wheels=W(.76, LEAFZ[0], LEAFZ[1], .32), tw=.17, plate=(.46, .8), rules=[('', leaf)]),
    hatch=A(uid='055ff8a2', fwd='-x', L=4.06, tyre='wheel_.*MODERN', sx=1.02, plate=(.38, .8), driver=(.36, 1.18, -.12), mask={'MODERNHATCH_body': bright}, rules=[('wheel_', 'wheeltex+1024'), ('headlights_GLASS', 'lens'), ('GLASS', 'glass'), ('headlights', 'lamp+1024'), ('INTERIOR', 'innertex+256'), ('body', lamps(1024, (.45, .9, .72, 1.12, -2.1, -1.6)))]),
    logan=A(uid='e4f9463f', fwd='-y', L=4.25, tyre='Shin|Koles|Tire|Rezina|Pokr', drop=r'Lable|Nomer|Antana|Znak|Logo|emblem', plate=(.5, .86), driver=(.35, 1.16, -.28), mask={'Kuzov1': hue(0, 1, 2)}, rules=[('Shin|Koles|Rezina|Pokr', 'tyre'), ('Disk|Bolt', 'rimtex+1024'), ('Fara_1', 'lens'), (r'\|glass', 'glass'), ('Fara', 'lamp+1024'), ('Fonar|Povorot', 'lamp+512!'), ('Kuzov1', 'paint+1024'), ('Salon_|Rul|Torped|Kresl|Sid', 'innertex+512'), ('Podveska', 'undertex+512')]),
    tucson=A(badge=[('chrome|black', -.1, .1, .74, .85, 2.1, 2.25), ('varnish', -.07, .07, 1.06, 1.14, -2.3, -2.2), ('chrome', -.1, .1, 1.04, 1.15, -2.3, -2.2)], uid='7674a3bd', fwd='-y', L=4.48, tyre='wheel_rubber', plate=(.46, .74), driver=(.38, 1.3, -.2), rules=RAZOR),
    duster=A(badge=[('chrome|black', -.08, .08, .76, .89, 2.04, 2.15), ('chrome|black', -.08, .08, 1.05, 1.16, -2.1, -2.05)], uid='30bc2e09', fwd='-y', L=4.32, tyre='wheel_rubber', plate=(.5, .88), driver=(.36, 1.32, -.12), rules=RAZOR),
    vaz=A(flat=1, uid='ba563a31', fwd='-y', L=4.12, tyre=r'\|Wheel', plate=(.42, .62), driver=(.34, 1.14, -.3), wipe=[(x / 1024, y / 1024, (x + 38) / 1024, (y + 180) / 1024, (36, 36, 36)) for x, y in ((167, 497), (467, 490))], mask={'Body': worn}, rules=[(r'\|Wheel', 'tyre'), ('cap wheel', 'rimtex+256'), ('light_Glass', 'white'), ('Glass', 'glass'), ('Body', lamps(1024, (.45, .9, .55, 1, -2.1, -1.9)))]),
    van=A(boxy=1, badge=[('chrome', -.08, .08, .85, 1, 2.6, 2.7), ('chrome|black', .1, .6, .95, 1.4, -2.7, -2.5)], uid='8a651ad1', fwd='-y', L=5.41, tyre='wheel_rubber', plate=(.5, .62), driver=(.52, 1.72, 1.12), rules=RAZOR),
    mini=A(boxy=1, badge=[('chrome', -.08, .08, .85, 1, 2.6, 2.7), ('chrome|black', .1, .6, .95, 1.4, -2.7, -2.5)], uid='8a651ad1', fwd='-y', L=5.41, tyre='wheel_rubber', plate=(.5, .62), driver=(.52, 1.72, 1.12), rules=RAZOR, edit=side_windows),
    truck=A(boxy=1, uid='3be03b6a', fwd='-x', L=6.1, tyre=r'\|TIRE', plate=(.52, .62), driver=(.5, 1.62, 1.9), rules=[('TIRE', 'tyre'), (r'\|material', 'rim'), ('BODY', 'paint'), ('METALL', 'metal'), ('PLASTIC', 'trim'), (r'LIGHTS_GLASS', 'lens'), ('LIGHT', 'lamp+256'), ('GLASS', 'glass'), ('BOTTOM', 'under'), ('VOID|07', 'innerdark')]),
    bus=A(boxy=1, make=bus, L=12.0, display=[((-.85, 2.41, 5.925), (1.7, 0, 0), (0, .205, -.012)), ((-1.222, 2.48, 2.75), (0, 0, 1.05), (0, .125, 0))], wheels=W(1.06, 3.3, -2.75, .48), tw=.2, plate=(.52, .6), driver=(.62, 1.75, 4.25)))
