"""Makes the tiling layers of the street kit: site/tex/street-{a,b,c}.webp, 16 squares of 512 stacked downwards.
a = colour (neutral, so that vertex colour paints it), b = normal x, normal y, roughness, c = how much paint applies, cut-out, spare.
Input: ambientCG CC0 materials in <src>/<Name>/{Color,NormalGL,Roughness}.jpg"""
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC = sys.argv[1]; OUT = sys.argv[2]; S = 512; rng = np.random.default_rng(3)
def im(n, k, rgb=True): return np.asarray(Image.open(f'{SRC}/{n}/{k}.jpg').convert('RGB' if rgb else 'L').resize((S, S), Image.LANCZOS), np.float32) / 255
def blur(a, r): # wraps round, so layers stay seamless
    F = np.fft.fft2(a, axes=(0, 1)); f = np.fft.fftfreq(S); g = np.exp(-2 * (np.pi * r) ** 2 * (f[:, None] ** 2 + f[None] ** 2)); return np.fft.ifft2(F * (g[..., None] if a.ndim == 3 else g), axes=(0, 1)).real.astype(np.float32)
def noise(r):
    n = blur(rng.standard_normal((S, S)).astype(np.float32), r); return (n - n.min()) / (n.max() - n.min())
def smooth(a, lo, hi): t = np.clip((a - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t)
A = np.ones((16, S, S, 3), np.float32); B = np.ones((16, S, S, 3), np.float32) * [.5, .5, .5]; C = np.ones((16, S, S, 3), np.float32)
def put(i, col, nor, rough, tint=None, cut=None):
    A[i] = np.clip(col, 0, 1); B[i, ..., :2] = nor[..., :2]; B[i, ..., 2] = np.clip(rough, .04, 1); C[i, ..., 0] = 1 if tint is None else tint; C[i, ..., 1] = 1 if cut is None else cut
def grey(n, mean=.8, k=1.): # keeps the material's own light and dark, drops its hue
    l = im(n, 'Color') @ [.3, .59, .11]; return np.clip(1 + (l / l.mean() - 1) * k, 0, 1.3)[..., None] * [mean] * np.ones(3)
flat = np.ones((S, S, 3), np.float32) * .5
stain = lambda k: 1 - k * .7 * smooth(noise(34), .3, .9)[..., None] - k * .35 * smooth(noise(3), .45, .9)[..., None]
streak = blur(rng.standard_normal((1, S)).repeat(S, 0).astype(np.float32), 1.2); streak = (streak - streak.min()) / np.ptp(streak); runs = smooth(streak, .6, .95) * noise(40)
# 0 painted metal, rain-streaked
put(0, grey('Paint001', .86, .7) * stain(.2) * (1 - .22 * runs[..., None]), im('Paint001', 'NormalGL'), .42 + .25 * noise(9))
# 1 chipped paint over rust
c = im('PaintedMetal006', 'Color'); r = smooth(c[..., 0] - c[..., 1], -.08, .06); g = np.ones((S, S, 3)) * .82 * (1 + (c[..., 1:2] / max(c[..., 1][r < .1].mean(), .1) - 1) * .5); m = r * smooth(noise(14), .5, .68); c = c * [.62, .72, .8]
put(1, g * (1 - m[..., None]) * stain(.2) + c * m[..., None], im('PaintedMetal006', 'NormalGL') * m[..., None] + flat * (1 - m[..., None]), .45 + .45 * m, 1 - m)
put(2, grey('CorrugatedSteel005', .74, .6), im('CorrugatedSteel005', 'NormalGL'), .38 + .2 * noise(12))
put(3, grey('Concrete034', .78, 1.) * stain(.16), im('Concrete034', 'NormalGL'), .88)
put(4, grey('Granite002A', .72, .55), im('Granite002A', 'NormalGL') * .5 + .25, .55 + .2 * noise(20))
put(5, grey('Wood051', .72, 1.6) * stain(.12), im('Wood051', 'NormalGL'), .62 + .15 * noise(14))
put(6, grey('Plastic010', .84, 1.) * stain(.22) * (1 - .15 * runs[..., None]), im('Plastic010', 'NormalGL'), .5 + .2 * noise(6))
put(7, grey('Metal046A', .8, .9) * stain(.15), im('PaintedPlaster017', 'NormalGL') * .8 + .1, .5 + .22 * noise(7))
put(8, im('Cardboard002', 'Color'), im('Cardboard002', 'NormalGL'), .92, 0.)
put(9, im('Bricks076A', 'Color') * 1.25, im('Bricks076A', 'NormalGL'), .9, .35)
# 10 box leaves, 13 flowers: sprays drawn out of real leaves
leaf = Image.open(f'{SRC}/LeafSet005/Color.jpg').convert('RGB'); lm = Image.open(f'{SRC}/LeafSet005/Opacity.jpg').convert('L'); w = leaf.width
one = leaf.crop((int(w * .45), int(w * .08), int(w * .67), int(w * .74))); om = lm.crop((int(w * .45), int(w * .08), int(w * .67), int(w * .74))).filter(ImageFilter.MinFilter(3))
def spray(n, size, seed, flowers=0):
    R = np.random.default_rng(seed); cv = Image.new('RGB', (S, S), (38, 58, 26)); mk = Image.new('L', (S, S), 0); tn = Image.new('L', (S, S), 0); order = []
    for k in range(n):
        a = R.uniform(0, 6.283); d = 200 * np.sqrt(R.uniform(0, 1)); order.append((256 + np.cos(a) * d, 256 + np.sin(a) * d, a, k / n))
    for x, y, a, q in order:
        s = int(size * R.uniform(.7, 1.2)); l = one.resize((s // 3, s)); o = om.resize((s // 3, s)); ang = R.uniform(0, 360); l = l.rotate(ang, expand=True); o = o.rotate(ang, expand=True)
        b = (.38 + .75 * q) * R.uniform(.85, 1.15); l = Image.fromarray(np.uint8(np.clip(np.asarray(l) * [b * 1.05, b, b * .8], 0, 255))); p = (int(x - l.width / 2), int(y - l.height / 2)); cv.paste(l, p, o); mk.paste(255, p, o.point(lambda v: 255 if v > 90 else 0))
    if flowers:
        d = ImageDraw.Draw(cv); dm = ImageDraw.Draw(mk); dt = ImageDraw.Draw(tn)
        for k in range(flowers):
            a = R.uniform(0, 6.283); q = 205 * np.sqrt(R.uniform(0, 1)); x = 256 + np.cos(a) * q; y = 256 + np.sin(a) * q; r = R.uniform(15, 24); t0 = R.uniform(0, 1)
            for j in range(6):
                t = t0 + j * 1.0472; px = x + np.cos(t) * r * .62; py = y + np.sin(t) * r * .62; e = r * .5; v = int(R.uniform(185, 250)); bb = (px - e, py - e, px + e, py + e); d.ellipse(bb, fill=(v, v, v), outline=(150, 150, 150)); dm.ellipse(bb, fill=255); dt.ellipse(bb, fill=255)
            e = r * .28; d.ellipse((x - e, y - e, x + e, y + e), fill=(214, 160, 40)); dt.ellipse((x - e, y - e, x + e, y + e), fill=0)
    return [np.asarray(q, np.float32) / 255 for q in (cv, mk, tn)]
a, m, t = spray(420, 92, 1); put(10, a * 1.15, flat, .7, .25, m)
a, m, t = spray(230, 80, 2, 70); put(13, a * 1.1, flat, .75, t, m)
put(11, grey('Rubber004', .55, 1.), im('Rubber004', 'NormalGL'), .85)
put(12, im('Ground048', 'Color') * .8, im('Ground048', 'NormalGL'), .97, 0.)
# 14 signal lens: LED dots behind clear plastic, one lens fills the square
y, x = np.mgrid[0:S, 0:S].astype(np.float32); q = 512 / 26; ox = (np.floor(y / q) % 2) * q / 2; dx = ((x + ox) % q) - q / 2; dy = (y % q) - q / 2; dot = np.exp(-(dx * dx + dy * dy) / (q * .27) ** 2); put(14, np.repeat((.42 + .58 * dot)[..., None], 3, 2), np.stack([.5 - dx / q * .5, .5 + dy / q * .5, dx], 2), .25)
# 15 green builder's netting
f = np.minimum(np.abs(((x + 4) % 16) - 4), np.abs(((y + 4) % 16) - 4)); put(15, np.ones((S, S, 3)) * .8 * stain(.25), flat, .9, 1., np.maximum(np.where(f < 2.6, 1., 0.), 0))
os.makedirs(OUT, exist_ok=True)
for k, M, ql in (('a', A, 86), ('b', B, 84), ('c', C, 80)):
    p = f'{OUT}/street-{k}.webp'; Image.fromarray(np.uint8(np.clip(M, 0, 1).reshape(16 * S, S, 3) * 255 + .5)).save(p, quality=ql, method=5); print(p, os.path.getsize(p) // 1024, 'KB')
Image.fromarray(np.uint8(A.reshape(2, 8, S, S, 3).transpose(0, 2, 1, 3, 4).reshape(2 * S, 8 * S, 3) * 255)).resize((1600, 400)).save('/tmp/street_layers.jpg')
