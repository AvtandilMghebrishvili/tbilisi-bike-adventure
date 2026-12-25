# The reliefs of the Chronicle of Georgia, sculpted here as height fields (metres): five tall figures, five scenes, one capital.
# Writes tex/lm-chron-{a,n}.webp (1024², atlas) and work/panels.json (displaced, still dense panels for lm_chron_mesh.mjs).
# run: /home/user/assets/v/bin/python tools/lm_chron_relief.py
import numpy as np, json, os
from PIL import Image
from scipy.ndimage import gaussian_filter as G, map_coordinates
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); WORK = '/home/user/assets/icons'; W = 5.2; N = 512; S = N / W
rng = np.random.default_rng(7)
class Panel:
    def __init__(s, h):
        s.h = h; s.n = int(round(h * S)); s.Y, s.X = np.mgrid[0:s.n, 0:N]; s.X = (s.X + .5) / S - W / 2; s.Y = h - (s.Y + .5) / S; s.H = np.zeros((s.n, N))
    def add(s, z, k=.03):  # soft union, so that shapes grow out of each other like modelled clay
        a, b = s.H, z; m = np.clip(.5 + .5 * (a - b) / k, 0, 1); s.H = np.where(z > -.5, b * (1 - m) + a * m + k * m * (1 - m), a); return s
    def ell(s, x, y, rx, ry, d, base=0, rot=0, p=.5, k=.03):
        c, q = np.cos(rot), np.sin(rot); X = s.X - x; Y = s.Y - y; r = ((X * c + Y * q) / rx) ** 2 + ((-X * q + Y * c) / ry) ** 2
        return s.add(np.where(r < 1, base + d * np.clip(1 - r, 0, 1) ** p, -1), k)
    def cap(s, a, b, r1, r2, z1=.2, z2=None, flat=.9, k=.04):
        z2 = z1 if z2 is None else z2; dx, dy = b[0] - a[0], b[1] - a[1]; L = dx * dx + dy * dy + 1e-9; t = np.clip(((s.X - a[0]) * dx + (s.Y - a[1]) * dy) / L, 0, 1)
        d = np.hypot(s.X - a[0] - dx * t, s.Y - a[1] - dy * t); r = r1 + (r2 - r1) * t; q = d / r
        return s.add(np.where(q < 1, z1 + (z2 - z1) * t + r * flat * np.sqrt(np.clip(1 - q * q, 0, 1)), -1), k)
    def line(s, P, r, z, **k):
        for a, b in zip(P, P[1:]): s.cap(a, b, r, r, z, **k)
        return s
    def box(s, x0, y0, x1, y1, z, bev=.05):
        e = np.minimum(np.minimum(s.X - x0, x1 - s.X), np.minimum(s.Y - y0, y1 - s.Y)); return s.add(np.where(e > 0, z * np.clip(e / bev, 0, 1), -1), .01)
    def cut(s, mask, d): s.H = np.where(mask, np.maximum(s.H - d, 0), s.H); return s
def cross(p, x, y, h, z=.3, t=.09, vine=False):
    a = -.18 if vine else 0  # Saint Nino's cross: arms hang
    p.line([(x, y), (x, y + h)], t, z); p.line([(x - h * .3, y + h * (.68 + a * .4)), (x, y + h * .7), (x + h * .3, y + h * (.68 + a * .4))], t, z)
def robe(p, x, y, h, w0, w1, d, seed=0, waist=.0, lean=0, cloak=True, base=.05):
    # a long garment: hem at y, shoulders at y+h; folds fall from the shoulders and open at the hem
    v = (p.Y - y) / h; f = np.clip(v, 0, 1); w = w0 + (w1 - w0) * f ** .8 - waist * np.exp(-((f - .62) / .12) ** 2); cx = x + lean * f; u = (p.X - cx) / w; r = np.random.default_rng(seed)
    n = 5 + seed % 3; ph = r.random(4) * 6; q = u * n + .35 * np.sin(v * 5 + ph[0]) + .2 * np.sin(v * 11 + ph[1]); fold = np.abs(np.mod(q, 1) * 2 - 1) ** .75
    fine = np.abs(np.mod(q * 2.6 + ph[2], 1) * 2 - 1); body = d * np.clip(1 - np.abs(u) ** 2.4, 0, 1) ** .5
    amp = .16 * (1 - f * .75); z = base + body + (fold - .5) * amp + (fine - .5) * amp * .28
    top = np.clip((1 - v) / .06, 0, 1) ** .5; hem = np.clip(v / .012, 0, 1); z = np.where((np.abs(u) < 1) & (v > 0) & (v < 1), z * top * hem, -1); p.add(z, .02)
    if cloak:  # border of the mantle, an embroidered band down the front and at the hem
        for sx in (-1, 1): p.line([(cx - lean * .5 + sx * w1 * .45, y + h * .95), (cx - lean * .7 + sx * w0 * .33, y + h * .5), (x + sx * w0 * .42, y + h * .05)], .035, base + d * .98)
        b = (np.abs(v - .05) < .022) & (np.abs(u) < .97); p.H = np.where(b, p.H + .035 + .02 * np.sin(p.X * 34), p.H)
def head(p, x, y, r, z, beard=0, crown=None, halo=False, veil=False, hair=True, sx=0):
    if halo:
        d = np.hypot(p.X - x, p.Y - y); a = np.arctan2(p.Y - y, p.X - x); p.add(np.where(d < r * 2.05, z * .55 + .05 + .045 * (np.abs(d - r * 1.9) < r * .1) + .018 * np.sin(a * 24) * (d > r * 1.15), -1), .01)
    if veil: p.ell(x, y + r * .1, r * 1.35, r * 1.55, r * .75, z * .8); p.cap((x - r * .9, y), (x - r * 1.5, y - r * 3.2), r * .55, r * .75, z * .55); p.cap((x + r * .9, y), (x + r * 1.5, y - r * 3.2), r * .55, r * .75, z * .55)
    elif hair: p.ell(x, y + r * .15, r * 1.12, r * 1.28, r * .75, z)
    f = sx * r * .25; p.cap((x, y - r * 1.5), (x, y - r * .4), r * .45, r * .5, z * .7); p.ell(x + f, y, r * .84, r * 1.16, r * 1.05, z)
    p.cap((x + f * 1.4, y + r * .32), (x + f * 1.6, y - r * .2), r * .1, r * .19, z + r * .98, k=.02)                              # nose
    for q in (-1, 1):
        p.cap((x + f * 1.3 + q * r * .12, y + r * .42), (x + f + q * r * .62, y + r * .36), r * .13, r * .08, z + r * .86, z + r * .62, k=.02)  # brows
        ex, ey = x + f * 1.3 + q * r * .36, y + r * .17; g = np.exp(-(((p.X - ex) / (r * .2)) ** 2 + ((p.Y - ey) / (r * .13)) ** 2)); p.H -= g * r * .3; p.ell(ex, ey, r * .16, r * .09, r * .1, z + r * .68, k=.01)
        p.cap((x + f + q * r * .42, y - r * .25), (x + f + q * r * .3, y - r * .5), r * .2, r * .14, z + r * .62, k=.05)
    p.cap((x + f * 1.4 - r * .22, y - r * .5), (x + f * 1.4 + r * .22, y - r * .5), r * .08, r * .08, z + r * .92, k=.015)            # mouth
    if beard:
        b = beard; yy = p.Y - (y - r * .55); t = np.clip(-yy / (r * b), 0, 1); w = r * .78 * (1 - t ** 1.6 * .8); u = (p.X - x - f * .8) / w; z0 = z + r * .75 * np.sqrt(np.clip(1 - u * u, 0, 1)) + .035 * np.sin(p.X * 60 / (r + .35) + 4 * yy + 2 * np.sin(yy * 9)) * r * 2; p.add(np.where((np.abs(u) < 1) & (yy < 0) & (t < 1), z0, -1), .02)
    if crown is not None:
        cy = y + r * 1.02
        if crown == 'dome': p.ell(x, cy, r * 1.05, r * .95, r * 1.05, z); p.line([(x, cy + r * .9), (x, cy + r * 1.7)], r * .1, z + r * .3); p.line([(x - r * .3, cy + r * 1.4), (x + r * .3, cy + r * 1.4)], r * .09, z + r * .3)
        elif crown == 'mitre': p.ell(x, cy + r * .3, r * .95, r * 1.35, r * 1.0, z); p.line([(x, cy + r * .1), (x, cy + r * 1.1)], r * .08, z + r * .95); p.line([(x - r * .35, cy + r * .7), (x + r * .35, cy + r * .7)], r * .08, z + r * .95)
        elif crown == 'helm': p.cap((x, cy - r * .1), (x, cy + r * 1.3), r * 1.08, r * .1, z)
        else:
            for i in range(-2, 3): p.cap((x + i * r * .45, cy), (x + i * r * .56, cy + r * (.95 if i % 2 == 0 else .7)), r * .2, r * .1, z + r * (.85 - abs(i) * .18))
        p.line([(x - r * 1.02, cy - r * .12), (x + r * 1.02, cy - r * .12)], r * .17, z + r * .62)
        for i in range(-3, 4): p.ell(x + i * r * .3, cy - r * .12, r * .09, r * .09, r * .12, z + r * .75, k=.005)
def arm(p, a, b, c, r, z0, z1, z2, cuff=True):
    p.cap(a, b, r * 1.45, r * 1.25, z0, z1); p.cap(b, c, r * 1.3, r * .9, z1, z2)
    for A, B in ((a, b), (b, c)):  # the sleeve is gathered into rings of folds
        dx, dy = B[0] - A[0], B[1] - A[1]; L = np.hypot(dx, dy); t = ((p.X - A[0]) * dx + (p.Y - A[1]) * dy) / L; d = np.abs((p.X - A[0]) * dy - (p.Y - A[1]) * dx) / L; m = np.clip(1.15 - d / (r * 1.4), 0, 1) * np.clip(t / .15, 0, 1) * np.clip((L - t) / .15, 0, 1) * (p.H > z0 + r * .4)
        p.H += m * .05 * np.abs(np.sin(t * 9 + d * 7 + 1.5 * np.sin(t * 3))) - m * .025
    if cuff: p.cap(((b[0] * .25 + c[0] * .75), (b[1] * .25 + c[1] * .75)), ((b[0] * .15 + c[0] * .85), (b[1] * .15 + c[1] * .85)), r * 1.15, r * 1.15, z2)
    dx, dy = c[0] - b[0], c[1] - b[1]; l = np.hypot(dx, dy) + 1e-6; dx /= l; dy /= l; p.ell(c[0] + dx * r * .9, c[1] + dy * r * .9, r * .95, r * .75, r * .6, z2 + .04, np.arctan2(dy, dx))
    for i in (-1.5, -.5, .5, 1.5): o = i * r * .36; p.cap((c[0] + dx * r * 1.2 - dy * o, c[1] + dy * r * 1.2 + dx * o), (c[0] + dx * r * 2.3 - dy * o, c[1] + dy * r * 2.3 + dx * o), r * .2, r * .15, z2 + r * .35, k=.01)
def feet(p, x, y, s): [p.ell(x + q * .3 * s, y + .1 * s, .17 * s, .22 * s, .26 * s, .2) for q in (-1, 1)]
def frame(p, seed):  # rough casting of the ground: seams of the bronze sheets, hammer marks, plait border
    r = np.random.default_rng(seed); g = G(r.standard_normal(p.H.shape), 14) * 14; g2 = G(r.standard_normal(p.H.shape), 5) * 5; edge = np.minimum(p.X + W / 2, W / 2 - p.X); e2 = np.minimum(p.Y, p.h - p.Y)
    low = np.clip(1 - p.H / .15, 0, 1); p.H += low * (.022 * g + .012 * g2)
    for q in np.arange(1.3, p.h, 1.3): p.H -= .03 * np.exp(-((p.Y - q) / .012) ** 2) * (.25 + .75 * low)
    b = (edge > .07) & (edge < .33); pl = np.maximum(np.sin(p.Y * 11 + (edge - .2) * 14), np.sin(p.Y * 11 + 3.14 - (edge - .2) * 14)); p.H = np.where(b, np.maximum(p.H, .08 + .06 * np.clip(pl, 0, 1)), p.H)
    k = np.clip(edge / .06, 0, 1) * np.clip(e2 / .06, 0, 1); p.H = np.clip(p.H, 0, 1.6) * k; return p
H = 10.4
def king():
    p = Panel(H); feet(p, 0, .35, 1.5); robe(p, 0, .5, 7.0, 1.7, 1.25, .42, 3); robe(p, 0, 1.2, 6.2, 1.05, .8, .55, 5, cloak=False); p.line([(-.62, 5.2), (.62, 5.2)], .12, .58)
    for i in range(12): p.ell(0, 1.6 + i * .3, .11, .11, .1, .62, k=.01)
    arm(p, (-1.2, 7.0), (-1.75, 5.6), (-.75, 5.9), .27, .3, .4, .62); arm(p, (1.2, 7.0), (1.7, 5.4), (1.2, 6.9), .27, .3, .42, .62)
    # model of a church on his hand
    x, y = -.95, 6.3; p.box(x - .55, y, x + .55, y + .75, .72); p.add(np.where((np.abs(p.X - x) < .6 - (p.Y - y - .75) * 1.5) & (p.Y > y + .75) & (p.Y < y + 1.15), .7, -1), .01); p.cap((x, y + .9), (x, y + 1.45), .2, .2, .62); p.cap((x, y + 1.45), (x, y + 1.95), .24, .02, .62); p.cut((np.abs(p.X - x) < .1) & (p.Y > y + .05) & (p.Y < y + .5), .14)
    p.line([(1.25, .4), (1.25, 9.3)], .075, .62); cross(p, 1.25, 8.6, 1.3, .62, .07)
    head(p, .05, 8.35, .62, .38, beard=1.9, crown='tines'); return p
def queen():
    p = Panel(H); feet(p, 0, .3, 1.3); robe(p, 0, .45, 7.1, 1.75, 1.0, .5, 8, waist=.3); p.line([(-.62, 5.0), (0, 4.8), (.62, 5.0)], .1, .62); p.line([(0, 4.8), (.05, 2.2)], .13, .6)
    robe(p, -1.35, .6, 6.8, .55, .4, .35, 2, cloak=False); robe(p, 1.35, .6, 6.8, .55, .4, .35, 4, cloak=False)
    arm(p, (-.95, 6.95), (-1.35, 5.5), (-.25, 5.9), .23, .32, .45, .68); arm(p, (.95, 6.95), (1.4, 5.5), (.35, 6.2), .23, .32, .45, .68)
    for i in range(9): p.ell(-.5 + i * .125, 6.95 - .25 * np.sin(i / 8 * 3.14), .07, .07, .08, .62, k=.01)
    p.box(-.35, 5.95, .5, 6.65, .8); p.line([(.07, 6.02), (.07, 6.58)], .03, .82); head(p, 0, 8.35, .58, .4, crown='tines', veil=True); return p
def warrior():
    p = Panel(H); robe(p, 0, 2.6, 5.0, 1.35, 1.2, .46, 6, cloak=False)
    for q in (-1, 1): p.cap((q * .5, 3.0), (q * .62, .6), .42, .3, .3); p.ell(q * .68, .5, .28, .32, .34, .26); p.line([(q * .3, 1.9), (q * .92, 1.9)], .06, .5)
    m = (p.Y > 4.6) & (p.Y < 7.3) & (np.abs(p.X) < 1.25) & (p.H > .2); p.H = np.where(m, p.H + .035 * np.sin(p.X * 26 + 1.57 * np.floor(p.Y * 7)) * np.sin(p.Y * 22), p.H)  # scales of mail
    robe(p, 1.2, .5, 7.0, .85, .5, .26, 7); p.line([(-1.1, 4.7), (1.1, 4.7)], .15, .6)
    p.ell(-1.35, 3.6, .82, 1.5, .3, .5); p.ell(-1.35, 3.6, .22, .26, .26, .72); d = ((p.X + 1.35) / .82) ** 2 + ((p.Y - 3.6) / 1.5) ** 2; p.H = np.where((d > .72) & (d < .93), p.H + .07, p.H); cross(p, -1.35, 2.7, 1.9, .72, .055)
    arm(p, (-1.15, 7.05), (-1.8, 5.8), (-1.5, 4.7), .3, .3, .42, .55); arm(p, (1.15, 7.05), (1.85, 5.7), (.8, 5.35), .3, .3, .42, .66)
    p.line([(.75, 5.75), (.75, 1.0)], .13, .66); p.line([(.35, 5.25), (1.15, 5.25)], .08, .72); p.ell(.75, 5.95, .15, .15, .16, .66); head(p, 0, 8.4, .6, .4, beard=1.2, crown='helm'); return p
def saint():
    p = Panel(H); feet(p, 0, .3, 1.3); robe(p, 0, .45, 7.1, 1.55, 1.15, .45, 9); robe(p, .3, 1.5, 5.6, .95, .9, .56, 4, lean=-.5, cloak=False)
    arm(p, (-1.1, 7.0), (-1.55, 5.7), (-1.05, 7.15), .25, .32, .45, .68); arm(p, (1.1, 7.0), (1.5, 5.4), (.5, 5.6), .25, .32, .45, .64)
    p.box(.0, 5.5, 1.0, 6.75, .74); p.line([(.5, 5.65), (.5, 6.6)], .05, .78); p.line([(.2, 6.25), (.8, 6.25)], .05, .78); head(p, 0, 8.4, .6, .36, beard=2.4, halo=True); return p
def nino():
    p = Panel(H); feet(p, 0, .3, 1.2); robe(p, 0, .45, 7.0, 1.8, 1.0, .46, 11); robe(p, 0, .8, 6.4, .8, .7, .58, 12, cloak=False); arm(p, (-1.0, 6.9), (-1.45, 5.3), (-.35, 5.6), .23, .32, .45, .68); arm(p, (1.0, 6.9), (1.45, 5.5), (.35, 6.0), .23, .32, .45, .68)
    cross(p, 0, 4.9, 2.5, .82, .09, vine=True); head(p, 0, 8.45, .56, .36, veil=True, halo=True); return p
def small(p, x, y, h, seed, **k):  # a figure in a crowd
    r = h * .085; robe(p, x, y, h * .78, h * .17, h * .115, .22 + .05 * (seed % 2), seed, base=k.pop('base', .08), cloak=False); a = k.pop('arms', None)
    if a: [p.cap((x + q * h * .1, y + h * .7), a[i], h * .045, h * .03, .36, .42) for i, q in enumerate((-1, 1)) if a[i]]
    head(p, x, y + h * .88, r, k.pop('z', .24), **k)
S5 = 5.2
def nativity():
    p = Panel(S5); d = np.hypot(p.X, (p.Y - 1.6) * .8); p.add(np.where((d > 2.05) & (d < 2.25) & (p.Y > 1.2), .22, -1), .02); small(p, 0, .5, 3.4, 5, veil=True, halo=True, arms=[(-.1, 2.2), (.35, 2.2)]); p.ell(.15, 2.35, .5, .24, .3, .4, .25); head(p, .5, 2.62, .17, .52, halo=True)
    for q in (-1, 1): small(p, q * 1.35, .45, 2.7, 3 + q, beard=1.6 if q > 0 else 0, halo=q < 0, arms=[(q * .8, 1.9), (q * .75, 1.8)], sx=-q); w = p; w.cap((q * 1.9, 4.6), (q * .8, 4.3), .2, .12, .28); head(p, q * .75, 4.42, .19, .3, halo=True); [w.cap((q * 1.1, 4.4), (q * (1.5 + i * .22), 4.95 - i * .22), .1, .05, .25) for i in range(4)]
    return p
def crucifixion():
    p = Panel(S5); p.box(-.13, .3, .13, 4.95, .3); p.box(-1.75, 3.75, 1.75, 4.0, .3); p.cap((0, 3.5), (.05, 2.4), .32, .24, .32); p.cap((0, 2.5), (.05, 1.2), .24, .13, .34); p.cap((-.05, 2.5), (-.1, 1.2), .2, .12, .34); robe(p, 0, 2.05, .6, .34, .3, .4, 5, cloak=False)
    for q in (-1, 1): p.cap((q * .25, 3.62), (q * 1.5, 3.86), .13, .09, .4); p.ell(q * 1.6, 3.88, .13, .1, .12, .4)
    head(p, .06, 3.98, .22, .4, beard=1.2, halo=True, sx=1); small(p, -1.5, .4, 2.9, 4, veil=True, halo=True, arms=[(-1.2, 2.3), (-1.1, 2.4)], sx=1); small(p, 1.5, .4, 2.9, 7, halo=True, arms=[(1.2, 2.3), (1.15, 2.1)], sx=-1); p.ell(0, .35, .35, .3, .2, .1); return p
def supper():
    p = Panel(S5)
    for i, x in enumerate((-1.95, -1.3, -.68, .68, 1.3, 1.95)): small(p, x, 1.9, 2.3 + .15 * (i % 2), i, beard=1.4 if i % 2 else .9, halo=True, sx=np.sign(-x))
    small(p, 0, 1.8, 2.9, 5, beard=1.6, halo=True, arms=[(-.7, 2.35), (.7, 2.35)]); p.box(-2.15, 1.75, 2.15, 2.1, .52); robe(p, 0, .35, 1.45, 2.1, 2.1, .3, 9, cloak=False)
    for x in (-1.6, -.9, -.2, .5, 1.2, 1.8): p.ell(x, 2.18, .16, .09, .14, .5)
    p.cap((.2, 2.1), (.2, 2.45), .08, .12, .52); return p
def rider():
    p = Panel(S5); p.cap((-1.0, 2.35), (.75, 2.45), .58, .5, .2); p.cap((.75, 2.7), (1.35, 3.75), .42, .25, .26); p.cap((1.3, 3.85), (1.85, 3.3), .24, .13, .3); p.ell(1.18, 4.05, .07, .16, .15, .4)
    for a, b, c in (((-1.2, 2.1), (-1.5, 1.3), (-1.25, .5)), ((-.9, 2.1), (-.75, 1.2), (-.95, .5)), ((.8, 2.1), (1.45, 1.75), (1.35, 1.05)), ((.6, 2.1), (.75, 1.2), (.6, .55))): p.cap(a, b, .27, .15, .22); p.cap(b, c, .14, .1, .24); p.ell(c[0] + .05, c[1] - .05, .15, .12, .14, .22)
    p.line([(-1.5, 2.6), (-1.95, 2.3), (-1.9, 1.4)], .14, .2); [p.cap((.85 + i * .1, 2.95 + i * .22), (.5 + i * .1, 2.75 + i * .22), .1, .05, .42) for i in range(5)]
    p.cap((-.1, 2.75), (0, 3.65), .34, .38, .4); p.cap((.05, 2.8), (.45, 2.0), .22, .15, .5); p.cap((.45, 2.0), (.3, 1.4), .15, .11, .5); robe(p, -.75, 2.4, 1.5, .75, .3, .3, 6, lean=.5); p.cap((.2, 3.6), (.8, 3.3), .14, .1, .55); head(p, .05, 4.2, .27, .42, halo=True, sx=1)
    p.line([(-.6, 4.55), (1.75, .75)], .045, .62); p.line([(2.0, .5), (1.5, .8), (1.0, .45), (.3, .55), (-.2, .35)], .17, .22); p.ell(1.85, .85, .28, .2, .25, .3, .5); return p
def boat():  # the sea, a ship with sails and the people who came
    p = Panel(S5); u = p.X / 2.0; hull = np.where((p.Y < 1.9 + .55 * u * u) & (p.Y > .75 + .9 * u * u) & (np.abs(u) < 1), .42 - .1 * u * u + .03 * np.sin(p.Y * 30), -1); p.add(hull, .02); p.cap((0, 1.8), (0, 4.9), .08, .06, .3)
    s = np.where((p.Y > 3.1) & (p.Y < 4.6) & (np.abs(p.X) < 1.1 + .15 * np.sin((p.Y - 3.1) * 2)), .3 + .16 * np.cos(p.X * 1.4) + .03 * np.sin(p.X * 14), -1); p.add(s, .02); cross(p, 0, 3.25, 1.2, .46, .06)
    for i, x in enumerate((-1.45, -.9, -.35, .3, .85, 1.4)): small(p, x, 1.55, 1.7, i, beard=1.3 * (i % 2), halo=i in (2, 3))
    p.H = np.where(p.Y < 1.0, np.maximum(p.H, .16 + .07 * np.sin(p.X * 5 + 3 * np.sin(p.Y * 6)) + .03 * np.sin(p.Y * 40 + 5 * np.sin(p.X * 3))), p.H); return p
def capital():  # big cast block: vine scroll, crosses, heads of apostles
    p = Panel(S5); p.add(np.full(p.H.shape, .1)); e = np.minimum(p.Y, S5 - p.Y); p.H = np.where((e > .12) & (e < .3), .3, p.H); p.H = np.where((e > .42) & (e < .5), .22, p.H)
    for x in (-1.75, -.6, .6, 1.75):
        d = np.hypot(p.X - x, p.Y - 3.55); p.add(np.where((d < .52) & (d > .44), .3, -1), .01); head(p, x, 3.5, .24, .16, beard=1.2, halo=False)
    for i in range(-3, 4):
        x = i * .72; p.line([(x - .3, 1.0), (x - .05, 1.5), (x, 2.0), (x + .22, 2.45)], .06, .2); [p.ell(x + .12 * a - .02 * b, 1.75 - .16 * b, .09, .09, .13, .18, k=.01) for b in range(4) for a in range(-(3 - b) // 2, (4 - b) // 2 + 1)]; p.ell(x + .2, 2.35, .2, .14, .12, .16, .6)
    return p
ATLAS = [('king', king, 0, 0), ('queen', queen, 0, 1), ('warrior', warrior, 1, 0), ('saint', saint, 1, 1), ('nino', nino, 2, 0), ('nativity', nativity, 2, 2), ('crucifixion', crucifixion, 2, 3), ('supper', supper, 3, 0), ('rider', rider, 3, 1), ('boat', boat, 3, 2), ('capital', capital, 3, 3)]
A = np.zeros((2048, 2048, 3)); NM = np.zeros((2048, 2048, 3)); out = {}; prev = np.zeros((2048, 2048))
for i, (name, f, cx, cy) in enumerate(ATLAS):
    p = frame(f(), i); h = p.H; n, m = h.shape; s = G(h, .8); gy, gx = np.gradient(s * S); nz = 1 / np.sqrt(1 + gx * gx * .8 + gy * gy * .8); nx, ny = -gx * .9 * nz, gy * .9 * nz
    ao = np.clip(1 - 1.9 * np.clip(G(h, 9) - h, 0, 1) - 1.5 * np.clip(G(h, 26) - h, 0, 1), .22, 1); r = np.random.default_rng(i + 50); ns = G(r.standard_normal(h.shape), 5) * 8; ns2 = G(r.standard_normal(h.shape), (40, 3)) * 16  # runs of rain
    hi = np.clip((h - G(h, 12)) * 5 + .35, 0, 1); bronze = np.array([.105, .088, .068]); worn = np.array([.25, .175, .10]); green = np.array([.135, .19, .165])
    g = np.clip(.45 + .28 * ns + .5 * ns2 - hi * .5, 0, .85)[..., None]; c = bronze * (1 - hi[..., None]) + worn * hi[..., None]; c = c * (1 - g) + green * g; c *= ao[..., None] * (1 + .12 * ns[..., None])
    x0, y0 = cx * 512, cy * (1024 if n > 600 else 512); A[y0:y0 + n, x0:x0 + 512] = c; NM[y0:y0 + n, x0:x0 + 512] = np.stack([nx, ny, nz], -1); prev[y0:y0 + n, x0:x0 + 512] = h
    q = 8 if n > 600 else 8; ys = np.linspace(0, n - 1, n // q + 1); xs = np.linspace(0, m - 1, m // q + 1); gz = map_coordinates(G(h, 2.5), np.meshgrid(ys, xs, indexing='ij'), order=1); gz[0] = gz[-1] = 0; gz[:, 0] = gz[:, -1] = 0
    ga = map_coordinates(ao, np.meshgrid(ys, xs, indexing='ij'), order=1); out[name] = dict(h=p.h, nx=len(xs), ny=len(ys), z=[round(float(v), 3) for v in gz.ravel()], uv=[x0 / 2048, y0 / 2048, 512 / 2048, n / 2048])
half = lambda a: a.reshape(1024, 2, 1024, 2, -1).mean((1, 3)); srgb = lambda c: np.where(c < .0031308, c * 12.92, 1.055 * np.clip(c, 1e-6, 1) ** (1 / 2.4) - .055)
a = Image.fromarray((np.clip(srgb(half(A)), 0, 1) * 255 + .5).astype(np.uint8)); a.save(ROOT + '/site/tex/lm-chron-a.webp', quality=78, method=6)
n = half(NM); n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9; nm = Image.fromarray((np.clip(n * .5 + .5, 0, 1) * 255 + .5).astype(np.uint8)); nm.save(ROOT + '/site/tex/lm-chron-n.webp', quality=80, method=6)
json.dump(out, open(WORK + '/panels.json', 'w'))
L = np.array([-.5, .6, .62]); L /= np.linalg.norm(L); sh = np.clip((n * L).sum(-1), 0, 1); im = np.clip(srgb(half(A) * 0 + .4) * (.25 + .9 * sh[..., None]), 0, 1); Image.fromarray((im * 255).astype(np.uint8)).save('/tmp/icons/relief.png')
print({k: (v['nx'], v['ny'], max(v['z'])) for k, v in out.items()}, os.path.getsize(ROOT + '/site/tex/lm-chron-a.webp'), os.path.getsize(ROOT + '/site/tex/lm-chron-n.webp'))
