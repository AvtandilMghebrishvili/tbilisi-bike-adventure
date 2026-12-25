# Rubble wall of Narikala: Poly Haven "old_stone_wall" (CC0), warmed; and the majolica sheet of the Orbeliani bath, drawn here.
# python3 tools/lm_nari_tex.py  (sources in /home/user/assets/lm_nari/t)
import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter
S = '/home/user/assets/lm_nari/t/'; O = '/home/user/biketbilisi/site/tex/'
d = np.asarray(Image.open(S + 'old_stone_wall.jpg').convert('RGB')).astype(float) / 255
low = np.asarray(Image.fromarray((d * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(160))).astype(float) / 255
d = d / low * low.mean((0, 1)); m = d.mean(2, keepdims=True); d = m + (d - m) * 1.25; d = d * np.array([.60, .52, .42]) / d.mean((0, 1))   # yellow-brown stone of the hill
Image.fromarray((np.clip(d, 0, 1) * 255).astype('uint8')).save(O + 'lm-nari-d.webp', quality=80)
n = np.asarray(Image.open(S + 'r_nor_gl.jpg').convert('RGB')).copy(); arm = np.asarray(Image.open(S + 'r_arm.jpg').convert('RGB')); n[..., 2] = arm[..., 0]
Image.fromarray(n).save(O + 'lm-nari-n.webp', quality=78)
# --- majolica: 1024 sheet. 0-511 x 0-511 field of eight-pointed stars; right: arabesque panel; below: friezes
W = 2048; im = Image.new('RGB', (W, W), (24, 120, 140)); D = ImageDraw.Draw(im); rng = np.random.default_rng(4)
TQ, DB, LB, WH, YE, GR = (38, 158, 168), (22, 52, 120), (108, 190, 206), (232, 230, 214), (222, 172, 62), (46, 120, 88)
def star(x, y, r, c, k=8, q=.55, rot=0): D.polygon([(x + math.cos(rot + i * math.pi / k) * (r if i % 2 == 0 else r * q), y + math.sin(rot + i * math.pi / k) * (r if i % 2 == 0 else r * q)) for i in range(2 * k)], fill=c)
def flower(x, y, r, a, b, k=6):
    for i in range(k): t = i * 2 * math.pi / k; X, Y = x + math.cos(t) * r * .6, y + math.sin(t) * r * .6; D.ellipse([X - r * .36, Y - r * .36, X + r * .36, Y + r * .36], fill=a)
    D.ellipse([x - r * .3, y - r * .3, x + r * .3, y + r * .3], fill=b)
for j in range(8):  # field, 128 px tile
    for i in range(8):
        x, y = i * 128 + 64, j * 128 + 64; D.rectangle([x - 64, y - 64, x + 64, y + 64], fill=TQ if (i + j) % 2 else (30, 140, 158)); star(x, y, 60, DB); star(x, y, 50, WH); star(x, y, 42, TQ if (i + j) % 2 else DB); flower(x, y, 24, YE if (i + j) % 2 else LB, DB if (i + j) % 2 else YE)
        for a, b in ((-64, -64), (64, -64), (-64, 64), (64, 64)): star(x + a, y + b, 22, YE, 4, .5, math.pi / 4)
# arabesque panel on dark blue, symmetric
P = Image.new('RGB', (1024, 1024), DB); D2 = D; D = ImageDraw.Draw(P)
def spiral(x, y, r, s, t0, turns=1.6, w=9):
    p = [(x + math.cos(t0 + s * t) * r * (1 - t / (turns * 6.3) * .85), y + math.sin(t0 + s * t) * r * (1 - t / (turns * 6.3) * .85)) for t in np.linspace(0, turns * 6.3, 60)]; D.line(p, fill=LB, width=w, joint='curve')
    for k in range(4, 60, 7): X, Y = p[k]; a = math.atan2(p[k][1] - p[k - 1][1], p[k][0] - p[k - 1][0]) + s * 1.1; D.polygon([(X, Y), (X + math.cos(a - .5) * r * .22, Y + math.sin(a - .5) * r * .22), (X + math.cos(a) * r * .42, Y + math.sin(a) * r * .42), (X + math.cos(a + .5) * r * .22, Y + math.sin(a + .5) * r * .22)], fill=(GR, TQ, WH)[k % 3])
    flower(*p[-1], r * .32, WH, YE, 8)
for y in range(0, 1024, 256):
    for s in (1, -1):
        cx = 256
        for ox in (0, 512): spiral(ox + cx + s * 118, y + 128, 96, s, math.pi / 2 if s > 0 else math.pi / 2)
    for ox in (0, 512): flower(ox + 256, y + 20, 44, YE, WH, 8); flower(ox + 256, y + 128, 30, WH, YE); flower(ox, y + 128, 40, TQ, YE, 8); flower(ox + 512, y + 128, 40, TQ, YE, 8)
im.paste(P, (1024, 0)); D = D2
# friezes: 1024..1279 broad band with medallions, 1280..1407 narrow, 1408..1535 plait, 1536.. plain glazed turquoise tiles
D.rectangle([0, 1024, W, 1279], fill=WH)
for i in range(16): x = i * 128 + 64; star(x, 1152, 62, TQ if i % 2 else DB, 8, .78); star(x, 1152, 44, WH, 8, .7); flower(x, 1152, 30, DB if i % 2 else TQ, YE)
for y in (1024, 1264): D.rectangle([0, y, W, y + 15], fill=DB)
D.rectangle([0, 1280, W, 1407], fill=DB)
for i in range(32): x = i * 64 + 32; D.polygon([(x - 30, 1400), (x, 1290), (x + 30, 1400)], fill=TQ if i % 2 else YE); D.polygon([(x - 14, 1400), (x, 1340), (x + 14, 1400)], fill=WH)
D.rectangle([0, 1408, W, 1535], fill=TQ)
for ph, c in ((0, WH), (math.pi, YE)): D.line([(x, 1472 + math.sin(x / 2048 * 2 * math.pi * 12 + ph) * 40) for x in range(0, W + 1, 4)], fill=c, width=18, joint='curve')
D.rectangle([0, 1536, W, W], fill=TQ)
for j in range(8):
    for i in range(32): v = rng.normal(1, .06); D.rectangle([i * 64, 1536 + j * 64, i * 64 + 63, 1536 + j * 64 + 63], fill=tuple(int(min(255, c * v)) for c in TQ))
a = np.asarray(im).astype(float); a *= rng.normal(1, .035, (W // 64, W // 64, 1)).repeat(64, 0).repeat(64, 1)  # each tile its own firing
g = np.ones((W, W)); g[::64] = g[1::64] = .72; g[:, ::64] = g[:, 1::64] = .72; a *= g[..., None]; a *= (1 + .05 * np.asarray(Image.fromarray((rng.random((128, 128)) * 255).astype('uint8')).resize((W, W), 3)).astype(float)[..., None] / 255)
im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')).resize((1024, 1024), Image.LANCZOS); im.save(O + 'lm-baths-tile.webp', quality=84); im.save('/tmp/lm_nari/tile.png')
