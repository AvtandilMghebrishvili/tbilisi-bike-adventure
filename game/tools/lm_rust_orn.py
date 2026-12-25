# Carved ornament for the Rustaveli landmarks: eight bands, each repeats along x. r,g slope, b shade in the hollows, a = how much of the ground colour shows.
# python3 tools/lm_rust_orn.py  ->  site/tex/lm-rust-orn.webp
import numpy as np, math, os
from PIL import Image, ImageDraw, ImageFilter
S, R, K = 1024, 128, 4   # K: drawn four times larger
W, H = S * K, R * K
def band(draw):
    im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
    def line(P, w, v=255):   # drawn three times so that the ends meet
        for o in (-W, 0, W):
            Q = [(x * K + o, y * K) for x, y in P]; d.line(Q, fill=v, width=int(w * K), joint='curve')
            for x, y in (Q[0], Q[-1]): d.ellipse([x - w * K / 2, y - w * K / 2, x + w * K / 2, y + w * K / 2], fill=v)
    def poly(P, v=255):
        for o in (-W, 0, W): d.polygon([(x * K + o, y * K) for x, y in P], fill=v)
    def disc(x, y, r, v=255):
        for o in (-W, 0, W): d.ellipse([(x - r) * K + o, (y - r) * K, (x + r) * K + o, (y + r) * K], fill=v)
    draw(line, poly, disc); return im
def spiral(cx, cy, r, a0, turns, s, n=60): return [(cx + math.cos(a0 + s * t * turns * 6.283 / n) * r * (1 - .86 * t / n), cy + math.sin(a0 + s * t * turns * 6.283 / n) * r * (1 - .86 * t / n)) for t in range(n + 1)]
def leaf(cx, cy, a, l, w): return [(cx + math.cos(a) * l * t - math.sin(a) * w * math.sin(t * math.pi) * q, cy + math.sin(a) * l * t + math.cos(a) * w * math.sin(t * math.pi) * q) for q, T in ((1, np.linspace(0, 1, 9)), (-1, np.linspace(1, 0, 9))) for t in T]
def edge(line, y0=5, y1=123, w=5): line([(0, y0), (S, y0)], w); line([(0, y1), (S, y1)], w)
def scroll(line, poly, disc):      # 0: running vine of the opera's frieze
    edge(line); n = 8; p = S / n
    for i in range(n):
        s = 1 if i % 2 else -1; cx = (i + .5) * p; cy = 64
        line(spiral(cx, cy, 44, -s * 1.57, 1.5, s), 8); disc(cx, cy, 8)
        for a in range(7): t = a / 7 * 6.283; poly(leaf(cx + math.cos(t) * 22, cy + math.sin(t) * 22, t + s * .9, 20, 5))
        x = i * p; line([(x - 34, 64 - s * 36), (x, 64), (x + 34, 64 + s * 36)], 8); poly(leaf(x, 64, 1.57, 46, 9)); poly(leaf(x, 64, -1.57, 46, 9)); disc(x, 64, 11)
def fringe(line, poly, disc):      # 1: stepped white stucco with hanging points over the windows
    poly([(0, 6), (S, 6), (S, 52), (0, 52)]); n = 16; p = S / n
    for i in range(n):
        x = i * p; poly([(x + 6, 50), (x + p - 6, 50), (x + p - 6, 74), (x + p - 14, 74), (x + p - 14, 92), (x + p - 22, 92), (x + p - 22, 110), (x + p / 2 + 5, 110), (x + p / 2, 122), (x + p / 2 - 5, 110), (x + 22, 110), (x + 22, 92), (x + 14, 92), (x + 14, 74), (x + 6, 74)])
        poly([(x + p / 2 - 8, 86), (x + p / 2 - 8, 60), (x + p / 2, 44), (x + p / 2 + 8, 60), (x + p / 2 + 8, 86)], 0); poly([(x - 7, 30), (x, 18), (x + 7, 30), (x, 42)], 0); line([(x, 14), (x + p / 2, 14)], 3, 90)
def lace(line, poly, disc):        # 2: dense arabesque for spandrels
    n = 8; p = S / n
    for i in range(n):
        for j, y in enumerate((32, 96)):
            cx = (i + .5 * j) * p
            for s in (-1, 1): line(spiral(cx + s * 27, y, 25, 1.57 - s * 1.57, 1.35, s), 6)
            for a in range(4): poly(leaf(cx, y, a * 1.571 + .785, 30, 7))
            disc(cx, y, 9); line([(cx - 64, y), (cx + 64, y)], 4); line([(cx, y - 32), (cx, y + 32)], 4); disc(cx + 64, y, 7)
def braid(line, poly, disc):       # 3: Georgian three-strand interlace
    edge(line, 7, 121, 6); n = 12; p = S / n; gap = 0
    for ph in range(3):
        P = [(x, 64 + 38 * math.sin((x / p + ph / 1.5) * math.pi)) for x in np.arange(0, S + 1, 4)]
        line(P, 17, 0); line(P, 13, 200); line(P, 3, 90)
    for i in range(n * 2):         # over and under
        ph = i % 3; x0 = (i + .5) * p / 2; P = [(x, 64 + 38 * math.sin((x / p + ph / 1.5) * math.pi)) for x in np.arange(x0 - 16, x0 + 17, 2)]; line(P, 17, 0); line(P, 13, 255); line(P, 3, 120)
    for i in range(n): disc((i + .5) * p, 18, 5); disc(i * p, 110, 5)
def acanthus(line, poly, disc):    # 4: leaves of a bell capital
    poly([(0, 4), (S, 4), (S, 18), (0, 18)]); poly([(0, 116), (S, 116), (S, 124), (0, 124)]); n = 16; p = S / n
    for i in range(n):
        for off, top, w, v in ((.5, 26, 26, 150), (0, 50, 26, 255)):
            x = (i + off) * p; P = [(x - w * .35, 116)] + [(x - w * (.5 + .5 * math.sin(t * 2.6)) * (1 - .25 * (k % 2)), 116 - (116 - top) * t) for k, t in enumerate(np.linspace(.1, .92, 9))] + [(x, top - 5)]
            poly(P + [(2 * x - a, b) for a, b in P[::-1]], v); line([(x, 114), (x, top)], 3, 60)
            for q in (.25, .5, .72): y = 116 - (116 - top) * q; line([(x, y + 12), (x - w * .7, y - 4)], 2.4, 90); line([(x, y + 12), (x + w * .7, y - 4)], 2.4, 90)
def eggs(line, poly, disc):        # 5: dentils above, eggs below
    n = 32; p = S / n; poly([(0, 2), (S, 2), (S, 12), (0, 12)]); line([(0, 60), (S, 60)], 7)
    for i in range(n): x = i * p; poly([(x + 5, 12), (x + p - 5, 12), (x + p - 5, 48), (x + 5, 48)])
    for i in range(n // 2):
        x = (i + .5) * p * 2; line([(x + 26 * math.cos(t), 74 + 34 * math.sin(t)) for t in np.linspace(0, 3.1416, 14)], 4, 180); poly([(x + 17 * math.cos(t), 76 + 25 * math.sin(t)) for t in np.linspace(-1.2, 4.34, 24)]); poly(leaf(x + p, 66, 1.57, 48, 5))
    line([(0, 122), (S, 122)], 8)
def zigzag(line, poly, disc):      # 6: diamonds between ropes, as on the Academy's column bases
    n = 10; p = S / n
    for y in (10, 118):
        line([(0, y), (S, y)], 14, 150)
        for i in range(64): line([(i * 16, y + 6), (i * 16 + 9, y - 6)], 6)
    for i in range(n):
        x = i * p; line([(x, 30), (x + p / 2, 98), (x + p, 30)], 9); line([(x, 98), (x + p / 2, 30), (x + p, 98)], 9, 210); poly([(x + p / 2 - 12, 40), (x + p / 2 + 12, 40), (x + p / 2, 56)]); poly([(x + p / 2 - 12, 88), (x + p / 2 + 12, 88), (x + p / 2, 72)]); disc(x, 64, 9)
def scales(line, poly, disc): pass
def finish(im, blur=1.5, z=5.):
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(1.2 * K)).resize((S, R), Image.LANCZOS), np.float32) / 255; b = np.asarray(im.resize((S, R), Image.LANCZOS), np.float32) / 255
    h = .6 * a + .4 * np.asarray(Image.fromarray((b * 255).astype('u1')).filter(ImageFilter.GaussianBlur(blur)), np.float32) / 255
    return h, b
rng = np.random.default_rng(4); out = np.zeros((S, S, 4), np.float32)
def put(j, h, b, z, ground):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * z; gy = np.zeros_like(h); gy[1:-1] = (h[:-2] - h[2:]) * z   # y up
    wide = np.asarray(Image.fromarray((np.tile(h, (1, 3)) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(5)), np.float32)[:, S:2 * S] / 255
    l = np.sqrt(gx ** 2 + gy ** 2 + 1); o = out[j * R:(j + 1) * R]; o[..., 0] = -gx / l * .5 + .5; o[..., 1] = -gy / l * .5 + .5; o[..., 2] = np.clip(.42 + .58 * h + (h - wide) * .55, .1, 1); o[..., 3] = 1 - ground * (1 - np.clip(b * 1.6, 0, 1))
for j, (f, g) in enumerate([(scroll, .75), (fringe, .9), (lace, .7), (braid, .35), (acanthus, .3), (eggs, .25), (zigzag, .3)]): put(j, *finish(band(f)), 4.2, g)
# 7: diagonal metal shingles, 16 across, overlapping downwards
y, x = np.mgrid[0:R, 0:S].astype(np.float32); u = x / 32; v = y / 32; p, q = u + v, u - v; fp, fq = p % 1, q % 1; d = np.minimum(fp, 1 - fq); h = np.clip(np.minimum(np.minimum(fp, fq), np.minimum(1 - fp, 1 - fq)) * 9, 0, 1) * .5 + (fp + 1 - fq) * .32
tone = rng.random((64, 64))[(np.floor(p).astype(int) % 32), (np.floor(q).astype(int) % 32)]; put(7, h, h * 0 + 1, 2.0, 0); out[7 * R:, :, 2] *= .78 + .22 * tone
im = Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype('u1'), 'RGBA'); d = os.path.join(os.path.dirname(__file__), '../site/tex/lm-rust-orn.webp'); im.save(d, quality=86, method=6, exact=True); print(os.path.getsize(d))
g = Image.fromarray((np.clip(out[..., 2] * .8 + (out[..., 0] - .5) * .5 - (out[..., 1] - .5) * -.5, 0, 1) * 255).astype('u1')); g.save('/tmp/lm_rustaveli/orn.jpg')
