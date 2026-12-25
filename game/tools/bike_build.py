# Builds the city bike of the game: run with Blender's Python, writes site/models/bike.glb.
# Bike space: metres, z forward, y up, x to the rider's left; wheels stand on y = 0. Own design, no real maker's marks.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bike_lib import *
SIL, DK, BK, RB, ST, ACC = 0xb4b8bb, 0x2a2c2e, 0x17181a, 0x141414, 0xc9cbcd, 0xa8202e
HB = A(0, 1.09, .30)      # middle of the handlebar
AX = unit(A(0, 1, -.36))  # steering axis, up and back
HD = A(0, .985, .338)     # a point on it
def on(t, x=0, f=0): return HD + AX * t + A(x, 0, 0) + unit(A(0, .36, 1)) * f
RF, RR, WR = A(0, .335, .62), A(0, .335, -.50), .335
BB = A(0, .30, -.03)
BAR = [HB + A(*p) for p in ((0, 0, .03), (.075, .004, .03), (.15, .022, .008), (.215, .033, -.028), (.285, .034, -.069), (.350, .029, -.107))]
BARS = [p * A(-1, 1, 1) for p in BAR[:0:-1]] + BAR

def bolt(m, c, d, r=.0045, h=.003, col=0x8b8e90, mat=DARK, s=10):  # button-head hex screw
    m.add(*turn([(r, 0), (r, h * .45), (r * .72, h), (r * .45, h), (r * .42, h * .35), (0, h * .35)], c, d, s, .6), col, mat)

def bars(hi):
    m = Mesh(); S, n = (16, 72) if hi else (8, 24)
    P, N, F = tube(BARS, .0111, S, n); m.add(P, N, F, ST, STEEL)
    # moulded housing round the middle: arms, hood for the display, collar that sinks onto the stem
    up = unit(A(0, .74, -.67)); R = np.stack([A(1, 0, 0), np.cross(up, A(1, 0, 0)), up], 1)  # columns: across, down the face, out of the face
    c = HB + A(0, .012, .022); mid = curve(BARS, 200)[0]; mid = mid[np.abs(mid[:, 0]) < .098]; mid = mid[np.linspace(0, len(mid) - 1, 9).astype(int)]; body = su(.022, box(c, (.064, .049, .017), .012, R), path(mid, [.0150, .0168, .021, .0235, .021, .0168, .0150], n=16), su(.02, box(c - up * .026, (.044, .036, .02), .014, R), cap(on(.085), on(-.005), .029, .0335)))
    face = c + up * .017; cut = [box(face, (.0505, .0365, .0022), .001, R)] + [cyl(face + R @ A(x, y, -.0035), face + R @ A(x, y, .01), .0036, .0005) for x in (-.057, .057) for y in (-.042, .042)]
    body = sub(body, *cut); body = sub(body, *[box(HB + A(s * .084, .008, .026), (.0008, .03, .03), .0004) for s in (-1, 1)], k=.001)
    m.add(*solid(body, HB + A(-.165, -.15, -.07), HB + A(.165, .085, .12), .0021 if hi else .005, 9000 if hi else 900), DK, PLASTIC)
    g = face - up * .0012; k = len(R)
    q = [g + R @ A(x, y, 0) for x, y in ((-.0495, -.0355), (.0495, -.0355), (.0495, .0355), (-.0495, .0355))]; m.add(q, [up] * 4, [[0, 2, 1], [0, 3, 2]] if np.cross(q[1] - q[0], q[2] - q[0]) @ up < 0 else [[0, 1, 2], [0, 2, 3]], 0x07090a, GLASS)
    if hi:
        for x in (-.057, .057):
            for y in (-.042, .042): bolt(m, face + R @ A(x, y, -.0032), up, .0033, .0026, 0x9a9c9e)
        for x in (-.05, .05): m.add(*tube([c + R @ A(x, -.047, .0), c + R @ A(x, -.056, .012), c + R @ A(x, -.053, .022)], .0032, 8, 6), BK, PLASTIC); m.add(*turn([(.0001, .0045), (.003, .0035), (.0042, 0), (.003, -.0035), (.0001, -.0045)], c + R @ A(x, -.053, .023), A(0, 1, 0), 10, -1), BK, RUBBER)
    q, T = curve(BAR, 60); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; at = lambda d: (A(*[np.interp(d, L, q[:, i]) for i in range(3)]), unit(A(*[np.interp(d, L, T[:, i]) for i in range(3)])))
    for s in (-1, 1):
        w = Mesh(); a, b = at(.232), at(L[-1] - .001)
        # rubber grip with ribs, flange and end cap
        pts = [at(d)[0] for d in np.linspace(.232, L[-1] - .003, 9)]; rr = []
        for i in range(49): t = i / 48; rr.append(.0162 + (.0008 if hi and i % 2 else 0) + .0012 * np.sin(t * 3.14))
        w.add(*tube(pts, rr, S + 4 if hi else 8, 48 if hi else 6), 0x1c1c1d, RUBBER)
        w.add(*turn([(.0111, -.004), (.0195, -.004), (.021, -.002), (.021, .002), (.0195, .004), (.0165, .004)], a[0], a[1], 24 if hi else 10), 0x202122, PLASTIC)
        w.add(*turn([(.017, -.006), (.0195, -.004), (.0198, .004), (.016, .0085), (.008, .0105), (0, .011)], b[0], b[1], 24 if hi else 10, .3), 0x2b2d2f, PLASTIC)
        # two clamps with lugs and screws: shifter ring and brake
        for d0, wd, r in ((.158, .0085, .0185), (.186, .0105, .0195), (.211, .008, .018)):
            if s < 0 and d0 == .158 and not hi: continue
            p, t = at(d0); w.add(*turn([(.0112, -wd), (r - .0015, -wd), (r, -wd + .0015), (r, wd - .0015), (r - .0015, wd), (.0112, wd)], p, t, 24 if hi else 8), 0x222426, PLASTIC)
            if hi:
                side = unit(np.cross(t, A(0, 1, 0))); lug = unit(A(0, 1, 0) * .55 - side * .85); lug = unit(lug - t * (lug @ t)); Rl = np.stack([t, np.cross(lug, t), lug], 1); w.add(*rbox(p + lug * (r + .002), (wd * .8, .0085, .0055), .002, Rl), 0x26282a, PLASTIC)
                w.add(*rbox(p + lug * (r + .0035), (wd * .82, .0009, .0056), .0003, Rl), 0x0a0a0a, RUBBER); bolt(w, p + lug * (r + .0074), lug, .0042, .0032, 0xa8abad, STEEL)
        # brake lever: pivot body, flat blade that follows the grip two fingers ahead of it
        p, t = at(.186); fwd = unit(A(0, -.42, 1)); w.add(*solid(su(.008, cap(p, p + fwd * .030, .0105, .009), box(p + fwd * .034 + t * .006, (.013, .0075, .011), .004)), p - .035, p + A(.05, .035, .07), .0022 if hi else .006, 1500 if hi else 90), 0x232527, PLASTIC)
        bl = [p + fwd * .036 + t * .01, p + fwd * .047 + t * .045, p + fwd * .043 + t * .095, p + fwd * .041 + t * .135, p + fwd * .047 + t * .152]; w.add(*tube(bl, [.0062, .0068, .006, .0058, .0068], 12 if hi else 6, 26 if hi else 6, (.62, 1.25)), 0x2e3032, DARK)
        if hi: bolt(w, p + fwd * .034 + A(0, .0078, 0) + t * .008, A(0, 1, 0), .0052, .003, 0xa8abad, STEEL); w.add(*turn([(.004, 0), (.0052, .001), (.0052, .011), (.0035, .014)], p + fwd * .03 - t * .012, -t, 10), 0x9b9ea0, STEEL)
        # cables: out of the lever, a loop ahead of the housing, down into the frame
        j = p + fwd * .03 - t * .02; hd = on(-.06, s * .022, .045)
        w.add(*tube([j, j - t * .035 + A(0, .012, .025), A(.085, 1.128, .405), A(.045, 1.10, .418), A(.03, 1.03, .405), A(.026, .955, .40)], .0026, 8 if hi else 4, 44 if hi else 8, caps=False), 0x121314, CORD)
        p2, t2 = at(.158); w.add(*tube([p2 + fwd * .017, p2 + fwd * .03 - t2 * .03 + A(0, .008, 0), A(.09, 1.112, .388), A(.05, 1.075, .40), A(.022, 1.0, .395)], .0021, 8 if hi else 4, 40 if hi else 8, caps=False), 0x1a1b1c, CORD)
        m.join(w, flip=s < 0)
    if hi: # small bell, brass, left hand side
        p, t = at(.123); p = p * A(1, 1, 1); d = unit(A(.05, .93, -.33)); m.add(*turn([(.0112, -.006), (.0142, -.006), (.0148, -.004), (.0148, .004), (.0142, .006), (.0112, .006)], p, t, 20), 0x1c1d1e, PLASTIC); m.add(*tube([p + d * .012, p + d * .026], .006, 10, 2), 0x1c1d1e, PLASTIC)
        c0 = p + d * .0215; dome = [(.0245, 0), (.0262, .0006), (.0264, .0022), (.0252, .0035), (.0247, .0075)] + [(.0247 * np.cos(a), .0075 + .0165 * np.sin(a)) for a in np.linspace(.12, 1.42, 9)] + [(.0035, .0242), (.0032, .0262), (0, .0268)]; m.add(*turn(dome, c0, d, 36, .2), 0xc9973a, BRASS); m.add(*turn([(.0245, 0), (.023, .004), (.012, .014), (0, .016)], c0, d, 24, -1), 0x5a4015, BRASS)
        l = unit(np.cross(d, t)); m.add(*tube([p + d * .017, p + d * .016 - l * .02 + t * .008, p + d * .02 - l * .034 + t * .012], [.0028, .0024, .0042], 8, 8, (1.4, .7)), 0x2a2b2c, PLASTIC)
    else: p, t = at(.123); m.add(*turn([(.026, .02), (.022, .033), (0, .044)], p, A(0, 1, -.2), 10, -1), 0xc9973a, BRASS)
    # stem collar, headset rings
    for t0, r, c1, mt in ((-.012, .0352, 0x3a3c3e, PLASTIC), (-.026, .0362, 0x9da0a2, STEEL)): m.add(*turn([(.02, -.006), (r - .002, -.006), (r, -.004), (r, .004), (r - .002, .006), (.02, .006)], on(t0), AX, 32 if hi else 12), c1, mt)
    return m

def front(hi):  # what turns with the bars below them: basket, lamp, fork, mudguard
    m = Mesh(); s0 = 1 if hi else 0
    # basket: a tapered tray of dark plastic with slots, a rolled rim and three elastic cords
    c = A(0, .955, .50); H = .088
    def tray(p, g):
        q = p - c; t = np.clip((q[:, 1] + H) / (2 * H), 0, 1); hx, hz = .118 + .058 * t - g, .072 + .040 * t - g; back = np.where(q[:, 2] < 0, .022 * t, 0); d = np.stack([np.abs(q[:, 0]) - hx + .03, np.abs(q[:, 2] - .012 * t) - hz + back + .03], 1); w = np.linalg.norm(np.maximum(d, 0), axis=1) + np.minimum(d.max(1), 0) - .03; return w * .93
    def shell(p):
        q = p - c; o = tray(p, 0); i = tray(p, .0045); y = q[:, 1]; d = smax(np.maximum(o, np.abs(y) - H), -np.maximum(i, -(y + H - .005)), .002)
        a = np.abs((q[:, 0] + .5) % .026 - .013); b = np.abs((q[:, 2] + .5) % .026 - .013); k = np.abs(q[:, 2]) > np.abs(q[:, 0]) * .62; slot = np.where(k, a, b); band = np.abs(np.abs(y - .004) - .034) - .026; s = np.maximum(slot - .0062, band); s = np.maximum(s, np.where(k, np.abs(q[:, 0]) - .108, np.abs(q[:, 2]) - .066)); front = (q[:, 2] > 0) & k; s = np.where(front, .02, s)
        fl = np.maximum(np.maximum(np.abs((q[:, 0] + .5) % .03 - .015) - .0075, np.abs(q[:, 2]) - .05), np.abs(y + H) - .02); return smax(smax(d, -s, .0015), -fl, .0015)
    m.add(*solid(shell, c - A(.19, H + .012, .13), c + A(.19, H + .012, .14), .0026 if hi else .0055, 9000 if hi else 1300), 0x232527, PLASTIC)
    th = np.linspace(0, 2 * np.pi, 41 if hi else 17)[:-1]; pw = lambda v, e: np.sign(v) * np.abs(v) ** e; rim = [c + A(.176 * pw(np.cos(a), .45), H + .001 + .010 * (np.sin(a) < 0), .012 + (.112 if np.sin(a) > 0 else .092) * pw(np.sin(a), .45)) for a in th]; rim.append(rim[0]); m.add(*tube(rim, .0062, 10 if hi else 5, 110 if hi else 28, caps=False), 0x1b1c1e, PLASTIC)
    for x in ((-.075, 0, .075) if hi else (0,)):
        for w in (-.009, .009): m.add(*tube([c + A(x + w, H + .006, -.086), c + A(x + w * .8, H + .013, -.03), c + A(x + w * .8, H + .011, .06), c + A(x + w, H + .003, .126), c + A(x + w, H - .02, .131)], .0033, 8, 14, caps=False), 0x0e0f10, CORD)
        if hi: m.add(*rbox(c + A(x, H + .005, -.088), (.016, .006, .006), .002), 0x2e3032, PLASTIC)
    # bracket and lamp under the basket's nose
    m.add(*solid(su(.02, box(A(0, .862, .47), (.045, .009, .075), .006), cap(on(-.09, 0, .03), A(0, .862, .44), .024, .018)), A(-.07, .82, .34), A(.07, .95, .57), .004 if hi else .007, 1600 if hi else 160), 0x26282a, PLASTIC)
    L = A(0, .885, .592); d = unit(A(0, -.10, 1)); m.add(*turn([(.0, -.05), (.022, -.045), (.034, -.02), (.037, .004), (.037, .010), (.033, .012)], L, d, 28 if hi else 12, .2), 0x1b1c1d, PLASTIC); m.add(*turn([(.024, .0125), (.016, .0155), (0, .017)], L, d, 24 if hi else 12, -1), 0xfff3da, LAMP); m.add(*turn([(.034, .010), (.029, .0145), (.024, .012)], L, d, 24 if hi else 12, -1), 0xd0d4d6, STEEL)
    # fork: crown and two tapered legs curving to the axle
    for s in (-1, 1): m.add(*tube([on(-.235, s * .012), on(-.262, s * .047), on(-.32, s * .057), on(-.50, s * .058), RF + A(s * .058, .06, -.026), RF + A(s * .058, 0, 0)], [.021, .02, .0185, .0155, .0125, .0125], 14 if hi else 8, 30 if hi else 10, (.8, 1.15), (0, 0, 1)), SIL, SILVER); m.add(*turn([(0, -.012), (.011, -.010), (.013, 0), (.013, .008), (.0085, .011), (.0085, .016), (0, .016)], RF + A(s * .066, 0, 0), A(s, 0, 0), 12 if hi else 6), 0x8f9294, DARK)
    m.add(*cylm(on(-.20), on(-.262), .026, 24 if hi else 10), SIL, SILVER)
    fender(m, RF, .356, 60, 208, .031, SIL, hi, SILVER)
    for s in (-1, 1): m.add(*tube([RF + A(s * .062, .012, 0), RF + A(s * .05, -.02, -.10), RF + A(s * .036, .352 * np.sin(np.radians(192)), .352 * np.cos(np.radians(192)))], .0024, 5, 8), 0x6f7274, DARK)
    return m
def cylm(a, b, r, s): L = np.linalg.norm(np.array(b) - a); return turn([(0, 0), (r - .002, 0), (r, .002), (r, L - .002), (r - .002, L), (0, L)], a, np.array(b) - a, s)
def fender(m, c, r, a0, a1, w, col, hi, mat, n=None):  # U-shaped strip over a wheel, angles in degrees from straight ahead, both faces
    n = n or (44 if hi else 14); pr = [(w * np.sin(t), r + .013 * np.cos(t * .5) ** 6 * 1.0 - .016 * (1 - np.cos(t)) ) for t in np.linspace(-1.75, 1.75, 11 if hi else 7)]; P, N, F = [], [], []; k = len(pr); pr = np.array(pr); tn = np.gradient(pr, axis=0); nn = np.stack([-tn[:, 1], tn[:, 0]], 1); nn /= np.linalg.norm(nn, axis=1)[:, None]
    if nn[k // 2][1] < 0: nn = -nn
    for i in range(n + 1):
        a = np.radians(a0 + (a1 - a0) * i / n); u = A(0, np.sin(a), np.cos(a))
        for (x, q), (nx, nr) in zip(pr, nn): P.append(c + A(x, 0, 0) + u * q); N.append(A(nx, 0, 0) + u * nr)
    for i in range(n):
        for j in range(k - 1): q = i * k + j; F += [[q, q + 1, q + k], [q + 1, q + k + 1, q + k]]
    P, N, F = np.array(P), np.array(N), np.array(F); f = F[0]
    if np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]) @ N[f[0]] < 0: F = F[:, ::-1]
    m.add(P, N, F, col, mat); m.add(P - N * .0012, -N, F[:, ::-1], 0x3a3c3e, PLASTIC)

def frame_(hi):
    m = Mesh(); e = lambda y, z, x=0: A(x, y, z)
    # one-piece aluminium body: head tube, deep curved down tube, bottom bracket, seat tube
    down = [e(.872, .378), e(.79, .392), e(.655, .362), e(.50, .268), e(.375, .135), e(.305, .0), e(.30, -.05)]
    body = su(.028, cap(on(-.034), on(-.195), .0335, .0335), path(down, [.026, .034, .040, .0415, .041, .044, .042], (1.32, 1, 1), 26), cap(e(.30, -.04), e(.735, -.182), .031, .0205), box(BB, (.036, .046, .052), .022), path([e(.31, -.09, .0), e(.318, -.16, .035), e(.332, -.30, .066), e(.335, -.47, .068)], [.030, .021, .016, .015], n=12), path([e(.31, -.09, .0), e(.318, -.16, -.035), e(.332, -.30, -.066), e(.335, -.47, -.068)], [.030, .021, .016, .015], n=12))
    body = sub(body, cyl(on(-.02), on(-.31), .017, .001), box(e(.50, .268), (.0004, 1, 1), .0001) if 0 else cyl(e(.30, -.03, .05), e(.30, -.03, .034), .019, .001), k=.002)
    m.add(*solid(body, (-.095, .235, -.505), (.095, .985, .45), .0042 if hi else .0065, 5500 if hi else 1700), SIL, SILVER)
    # seat clamp, post, saddle on springs
    a, b = e(.735, -.182), e(.900, -.236); u = unit(b - a); m.add(*cylm(a - u * .01, b, .0142, 20 if hi else 8), ST, STEEL); m.add(*turn([(.0145, -.016), (.0225, -.016), (.024, -.013), (.024, .010), (.022, .013), (.0145, .013)], a, u, 24 if hi else 10), 0x27292b, PLASTIC); m.add(*tube([a + A(0, 0, -.022), a + A(.018, .002, -.034), a + A(.055, .008, -.03)], [.006, .0055, .004], 8, 8, (1.3, .7)), 0x9b9ea0, STEEL)
    sd = e(.960, -.254); sad = su(.05, ell(sd + A(.048, 0, -.055), (.062, .034, .075)), ell(sd + A(-.048, 0, -.055), (.062, .034, .075)), path([sd + A(0, .004, -.06), sd + A(0, .008, .04), sd + A(0, .002, .150)], [.038, .029, .018], (1, 1.15, 1), 12)); sad2 = lambda p: smax(sad(p), -(p[:, 1] - sd[1] + .018), .008)
    cut = sub(sad2, cap(sd + A(0, .052, -.09), sd + A(0, .049, .05), .016, .012), k=.012); m.add(*solid(cut, sd - A(.125, .05, .15), sd + A(.125, .06, .185), .0035 if hi else .007, 1700 if hi else 360), 0x1d1c1c, SADDLE)
    if hi:
        for s in (-1, 1): m.add(*tube([sd + A(s * .012, -.024, .13), sd + A(s * .024, -.042, .03), sd + A(s * .024, -.046, -.03), sd + A(s * .05, -.03, -.095)], .0036, 6, 14), 0x303234, DARK); h = [sd + A(s * .05 + .013 * np.cos(t), -.062 + .034 * t / 25, -.075 + .013 * np.sin(t)) for t in np.linspace(0, 25, 60)]; m.add(*tube(h, .0024, 4, 56), 0x55585a, DARK)
        m.add(*rbox(b + A(0, -.004, 0), (.03, .012, .028), .004), 0x2a2c2e, PLASTIC)
    # rear mudguard with a dark skirt over the upper wheel, red stripe, the city's name
    fender(m, RR, .357, 12, 205, .040, SIL, hi, SILVER, 56 if hi else 20)
    for s in (-1, 1):
        k = 48 if hi else 16; a = np.radians(np.linspace(20, 178, k + 1)); x = s * .0445; ri = lambda q: .225 + .05 * np.abs(np.cos(q)) ** 3
        for r0, r1, col, mt, o in ((None, .322, 0x2c2e31, PLASTIC, 0), (.322, .331, ACC, ACCENT, .0006), (.331, .352, SIL, SILVER, 0)):
            P = [RR + A(x + s * o, np.sin(q) * r, np.cos(q) * r) for q in a for r in ((ri(q) if r0 is None else r0), r1)]; F = [f for i in range(k) for f in ([2 * i, 2 * i + 1, 2 * i + 2], [2 * i + 1, 2 * i + 3, 2 * i + 2])]; P, F = np.array(P), np.array(F)
            if np.cross(P[F[0][1]] - P[F[0][0]], P[F[0][2]] - P[F[0][0]])[0] * s < 0: F = F[:, ::-1]
            m.add(P, np.tile(A(s, 0, 0), (len(P), 1)), F, col, mt); m.add(P - A(s * .002, 0, 0), np.tile(A(-s, 0, 0), (len(P), 1)), F[:, ::-1], 0x1c1d1e, PLASTIC)
        if hi:
            for i in range(9): q = np.radians(118 + i * 5.6); u = A(0, np.sin(q), np.cos(q)); v = A(0, np.cos(q), -np.sin(q)); m.add(*rbox(RR + A(x + s * .0006, 0, 0) + u * .277, (.0012, .026, .0028), .0006, np.stack([A(1, 0, 0), u, v], 1)), 0x0d0e0f, RUBBER)
            text(m, 'თბილისი', RR + A(x + s * .0012, .262, 0), s, .034, 0xe6e8e8, ACCENT)
        for t0 in (128, 172): q = np.radians(t0); m.add(*tube([RR + A(s * .07, .0, 0), RR + A(s * .062, np.sin(q) * .20, np.cos(q) * .20), RR + A(s * .046, np.sin(q) * .335, np.cos(q) * .335)], .003, 5, 6), 0x6f7274, DARK)
    # rear lamp on the tail, reflector under it, number-less plate
    q = np.radians(168); u = A(0, np.sin(q), np.cos(q)); L = RR + u * .374; m.add(*rbox(L, (.024, .034, .011), .005, np.stack([A(1, 0, 0), np.cross(u, A(1, 0, 0)), u], 1)), 0x202224, PLASTIC); m.add(*rbox(L + u * .009 + np.cross(u, A(1, 0, 0)) * -.006, (.019, .023, .006), .004, np.stack([A(1, 0, 0), np.cross(u, A(1, 0, 0)), u], 1)), 0xd01018, TAIL)
    # chain case on the right, cover on the left, hub nuts, kickstand
    cs = su(.02, cap(e(.30, -.03, -.078), e(.335, -.50, -.078), .062, .046), cap(e(.30, -.03, -.078), e(.30, -.031, -.078), .072)); m.add(*solid(lambda p: smax(cs(p), np.abs(p[:, 0] + .078) - .0115, .008), (-.1, .20, -.57), (-.055, .40, .07), .0045 if hi else .008, 1500 if hi else 200), 0x26282b, PLASTIC)
    if hi:
        for z in (-.12, -.22, -.32): m.add(*rbox(e(.318 - z * -.02, z, -.0898), (.0008, .003, .036), .0004), 0x101112, RUBBER)
        for z, y in ((-.40, .335), (.02, .30)): bolt(m, e(y, z, -.0892), A(-1, 0, 0), .005, .003)
    for s in (-1, 1): m.add(*turn([(0, 0), (.013, 0), (.013, .008), (.009, .011), (.009, .019), (0, .019)], RR + A(.074 if s > 0 else -.088, 0, 0), A(s, 0, 0), 12 if hi else 6), 0x9b9ea0, STEEL)
    m.add(*tube([e(.262, -.10, .03), e(.235, -.16, .055), e(.215, -.30, .072), e(.205, -.36, .075)], [.011, .0095, .008, .009], 8, 10, (1, .8)), 0x3a3c3e, DARK); m.add(*rbox(e(.262, -.095, .02), (.022, .012, .025), .004), 0x3a3c3e, DARK)
    # red strip and name on the down tube are kept to the skirt; a small lock pin socket sits on the head
    return m
def text(m, s, c, side, size, col, mat):
    f = None
    for q in ('/usr/share/fonts/truetype/noto/NotoSansGeorgian-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        if os.path.exists(q): f = bpy.data.fonts.load(q); break
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = size; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.resolution_u = 2
    if f: cu.font = f
    o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o); P, F = rd(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()); bpy.data.objects.remove(o)
    X = P[:, 0]; Y = P[:, 1]; w = c[2] - .0; Q = np.stack([np.full(len(P), c[0]), c[1] + Y, c[2] + (X if side < 0 else -X) * (1 if side < 0 else 1)], 1)
    if side < 0: Q[:, 2] = c[2] + X
    a, b, d = Q[F[:, 0]], Q[F[:, 1]], Q[F[:, 2]]; bad = np.cross(b - a, d - a)[:, 0] * side < 0; F = np.where(bad[:, None], F[:, ::-1], F); m.add(Q, np.tile(A(side, 0, 0), (len(Q), 1)), F, col, mat)

def wheel(hi, motor):
    m = Mesh(); S = 56 if hi else 24; R = WR; ty = [(R - .040, -.013), (R - .034, -.0205), (R - .022, -.0238), (R - .010, -.0205), (R - .003, -.012), (R, 0), (R - .003, .012), (R - .010, .0205), (R - .022, .0238), (R - .034, .0205), (R - .040, .013)]
    if not hi: ty = ty[::2] if len(ty) % 2 else ty
    m.add(*turn(ty, (0, 0, 0), (1, 0, 0), S, -1), RB, RUBBER)
    if hi:  # tread blocks
        for i in range(112):
            a = i / 112 * 2 * np.pi; u = A(0, np.sin(a), np.cos(a)); v = A(0, np.cos(a), -np.sin(a)); x = (-.0115, .0115)[i % 2]; tl = unit(u + A(x * 28, 0, 0) * .5); m.add(*quad(u * (R - .0012) + A(x, 0, 0), tl, v, .0062, .0072), 0x1e1e1e, RUBBER)
        for x in (-.0243, .0243): m.add(*turn([(R - .0285, x - .0002 * np.sign(x)), (R - .0225, x + .0004 * np.sign(x))] if x > 0 else [(R - .0225, x - .0004), (R - .0285, x + .0002)], (0, 0, 0), (1, 0, 0), S), 0xb9bab4, REFLEX)
    rim = [(R - .057, -.004), (R - .055, -.009), (R - .047, -.0125), (R - .036, -.0135), (R - .036, .0135), (R - .047, .0125), (R - .055, .009), (R - .057, .004), (R - .057, -.004)]; m.add(*turn(rim, (0, 0, 0), (1, 0, 0), S, .55), 0x1b1c1e, DARK)
    hub = [(0, -.052), (.012, -.052), (.012, -.044), (.074, -.036), (.083, -.028), (.083, .028), (.074, .036), (.012, .044), (.012, .052), (0, .052)] if motor else [(0, -.05), (.010, -.05), (.012, -.042), (.036, -.036), (.040, -.030), (.040, .030), (.036, .036), (.012, .042), (.010, .05), (0, .05)]
    m.add(*turn(hub, (0, 0, 0), (1, 0, 0), 28 if hi else 12, .75), 0x1d1f21 if motor else 0x34373a, DARK); hr = .080 if motor else .037
    n = 32 if hi else 16
    for i in range(n):
        a = i / n * 2 * np.pi; s = 1 if i % 2 else -1; b = a + (.42 if i % 4 < 2 else -.42) * (1.0 if not motor else 1.3); p = A(s * .027, np.sin(b) * hr, np.cos(b) * hr); q = A(s * .003, np.sin(a) * (R - .056), np.cos(a) * (R - .056)); m.add(*tube([p, q], .00115 if hi else .0018, 4 if hi else 3, 1, caps=False), 0xc4c7c9, STEEL)
        if hi: m.add(*tube([q, q + (p - q) * .055], .0021, 5, 1), 0xd8dadb, STEEL)
    for a in ((.6, .6 + np.pi) if hi else (.6,)):
        u = A(0, np.sin(a), np.cos(a)); m.add(*rbox(u * (R - .125), (.0045, .036, .012), .003, np.stack([A(1, 0, 0), u, np.cross(A(1, 0, 0), u)], 1)), 0xd86a10, REFLEX)
    if hi: a = 2.6; u = A(0, np.sin(a), np.cos(a)); m.add(*tube([u * (R - .058), u * (R - .092)], .003, 6, 2), 0x101010, RUBBER)
    return m
def quad(c, n, v, a, b): w = np.cross(n, v); P = [c - w * a - v * b, c + w * a - v * b, c + w * a + v * b, c - w * a + v * b]; F = [[0, 1, 2], [0, 2, 3]]; F = F if np.cross(P[1] - P[0], P[2] - P[0]) @ n > 0 else [f[::-1] for f in F]; return np.array(P), np.array([n] * 4), np.array(F)

def crank(hi):  # turns about BB; arm of the left pedal points up at angle 0
    m = Mesh(); m.add(*turn([(0, -.099), (.012, -.099), (.015, -.096), (.015, .096), (.012, .099), (0, .099)], (0, 0, 0), (1, 0, 0), 14 if hi else 6), 0x2a2c2e, DARK)
    for s in (-1, 1): m.add(*tube([A(s * .097, 0, 0), A(s * .099, s * .06, 0), A(s * .103, s * .168, 0)], [.0165, .0115, .0125], 10 if hi else 6, 8 if hi else 2, (.55, 1.1), (0, 0, 1)), 0x4a4d50, DARK)
    return m
def pedal(hi):  # x outwards from its axle end
    m = Mesh(); m.add(*rbox((.052, 0, 0), (.044, .011, .040), .005), 0x1b1c1d, RUBBER); m.add(*tube([A(0, 0, 0), A(.012, 0, 0)], .007, 8, 1), 0x85888a, STEEL)
    for z in (-1, 1): m.add(*rbox((.052, 0, z * .0405), (.026, .0068, .0016), .001), 0xe07818, REFLEX)
    if hi:
        for i in range(6): m.add(*rbox((.018 + i * .0136, 0, 0), (.0022, .0135, .035), .001), 0x232425, RUBBER)
    return m

def dockpost():  # stand for one parked bike: a slanted post with a slot for the front wheel, on a steel plate; origin = where the parked bike stands
    m = Mesh(); z = 1.06; tilt = lambda p: np.stack([p[:, 0], p[:, 1], p[:, 2] - .10 * (p[:, 1] - .4) * .55], 1); b = box((0, .42, z), (.105, .42, .15), .05); cutw = box((0, .30, z - .19), (.034, .40, .14), .012)
    m.add(*solid(lambda p: smax(smax(b(tilt(p)), -cutw(p), .006), -(np.abs(np.abs(p[:, 0]) - .1045) - .002 + np.maximum(np.abs(p[:, 1] - .46) - .26, 0) + np.maximum(np.abs(p[:, 2] - z - .03) - .07, 0)) * .7, .002), (-.13, -.02, .82), (.13, .88, 1.28), .012, 900), 0x55595d, PLASTIC)
    m.add(*rbox((0, .012, 1.02), (.37, .012, .24), .004), 0x3b3e41, DARK)
    for x in (-.33, .33):
        for q in (.82, 1.22): m.add(*turn([(.016, 0), (.016, .006), (.010, .010), (0, .010)], (x, .024, q), (0, 1, 0), 6), 0x7c8083, DARK)
    c = A(0, .795, 1.045); n = unit(A(0, .86, -.5)); m.add(*rbox(c + n * .03, (.060, .085, .003), .002, np.stack([A(1, 0, 0), np.cross(n, A(1, 0, 0)), n], 1)), 0x101214, GLASS); m.add(*rbox(c + n * .034 + np.cross(n, A(1, 0, 0)) * -.05, (.03, .004, .001), .0005, np.stack([A(1, 0, 0), np.cross(n, A(1, 0, 0)), n], 1)), 0x40d070, REFLEX)
    for s in (-1, 1): m.add(*rbox((s * .1062, .46, z + .012), (.0008, .22, .012), .0004), ACC, ACCENT)
    return m
def whole(sets):
    m = Mesh()
    for n, (q, at) in sets.items(): m.join(q, t=at)
    for s in (-1, 1): m.join(pedal(0), None if s > 0 else np.diag([-1., 1, -1]), BB + A(s * .103, s * .168, 0))
    return m
def far(m, tris):  # one light mesh for bikes seen from across the street
    from scipy.spatial import cKDTree
    P, N, C, M, F = m.get(); o = Mesh(); w = 0
    for k in np.unique(M):
        f = F[M[F[:, 0]] == k]; u = np.unique(f); q = np.full(len(P), -1); q[u] = np.arange(len(u)); p, t = thin(P[u], q[f], max(70, tris * len(f) // len(F))); j = u[cKDTree(P[u]).query(p)[1]]; o.P.append(p); o.N.append(N[j]); o.C.append(C[j]); o.M.append(M[j]); o.F.append(t + o.n); o.n += len(p)
    return o

def farwheel():
    m = Mesh(); R = WR; m.add(*turn([(R - .04, -.018), (R - .012, -.02), (R, 0), (R - .012, .02), (R - .04, .018)], (0, 0, 0), (1, 0, 0), 20, -1), RB, RUBBER); m.add(*turn([(R - .04, .012), (R - .058, 0), (R - .04, -.012)], (0, 0, 0), (1, 0, 0), 20, -1), 0x1b1c1e, DARK); m.add(*turn([(0, -.04), (.06, -.03), (.06, .03), (0, .04)], (0, 0, 0), (1, 0, 0), 8), 0x1d1f21, DARK)
    for i in range(10): a = i / 10 * 2 * np.pi; m.add(*tube([(0, 0, 0), (0, np.sin(a) * (R - .05), np.cos(a) * (R - .05))], .0022, 3, 1, caps=False), 0xa8abad, STEEL)
    return m

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); g = Glb(); mt = g.mat(name='bike', pbrMetallicRoughness=dict(baseColorFactor=[1, 1, 1, 1], roughnessFactor=.5, metallicFactor=0)); tot = {}
    def put(sets, tag):  # sets: name -> (Mesh, where it stands); shadows are worked out with everything in place, then parts are saved round their own axle
        names = list(sets); ao = occlusion([(sets[n][0].get()[0] + sets[n][1], sets[n][0].get()[1], sets[n][0].get()[4]) for n in names])
        for n, a in zip(names, ao): P, N, F, C = pack(sets[n][0], a); g.mesh(n + tag, P, N, F, C, mat=mt); tot[n + tag] = len(F)
    O = A(0, 0, 0); ped = lambda hi, s: (pedal(hi), O)
    def parts(hi, bh): return dict(bars=(bars(bh), O), front=(front(hi), O), frame=(frame_(hi), O), wheelF=(wheel(hi, False), RF), wheelR=(wheel(hi, True), RR), crank=(crank(hi), BB))
    H = parts(1, 1); put(H, 'H'); p = pedal(1); put(dict(pedal=(p, O)), 'H')
    M = parts(0, 0); put(M, 'L'); put(dict(pedal=(pedal(0), O)), 'L')
    d = whole(M); put(dict(parked=(d, O), far=(far(whole({k: v for k, v in M.items() if 'wheel' not in k}), 1900).join(farwheel(), t=RF).join(farwheel(), t=RR), O), dock=(dockpost(), O)), ''); g.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../site/models/bike.glb')); print(tot, sum(v for k, v in tot.items() if k[-1] == 'H'), sum(v for k, v in tot.items() if k[-1] == 'L'))
