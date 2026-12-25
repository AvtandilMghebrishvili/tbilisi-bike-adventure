# Carved Georgian ornament drawn from scratch: height -> slope (r,g) and shade (b). python lm_church_tex.py site/tex
# Rows from the top (v): 0 braid, 1 vine, 2 little arches, 3 rope; below: two square fields, knotted diaper and bossed cross.
import sys, numpy as np
from PIL import Image
S = 1024; H = np.zeros((S, S)); y, x = np.mgrid[0:S, 0:S].astype(float)
def band(d, w): return np.sqrt(np.clip(1 - (d / w) ** 2, 0, 1))          # round moulding of half width w
def smooth(a, b, t): t = np.clip((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
R = 128
# 0: braid of three strands, over and under
Y, X = y[:R] - 64, x[:R]; P = 128.
best = np.zeros_like(X)
for i in range(3):
    ph = X / P * 2 * np.pi + i * 2 * np.pi / 3; c = 36 * np.sin(ph); sl = 36 * 2 * np.pi / P * np.cos(ph); d = np.abs(Y - c) / np.sqrt(1 + sl ** 2); up = .5 + .32 * np.cos(2 * ph + .5)
    h = np.where(d < 15, band(d, 15) * .55 + up * .45 - .16 * np.exp(-(d / 3.) ** 2), 0); best = np.maximum(best, h)
rim = np.maximum(band(Y + 58, 6), band(Y - 58, 6)) * .9; H[:R] = np.maximum(best, rim)
# 1: vine: wave with a curl and a three-lobed leaf in every bay
P = 256.; Y = y[R:2 * R] - R - 64; X = x[R:2 * R]; ph = X / P * 2 * np.pi; c = 30 * np.sin(ph); sl = 30 * 2 * np.pi / P * np.cos(ph)
h = band((Y - c) / np.sqrt(1 + sl ** 2), 9) * .8
for k in range(9):
    s = 1 if k % 2 else -1; cx = (k * .5 + .25 - .5) * P + P * .5 * 0; cx = (k - .5) * P / 2; cy = -s * -14 * (1 if 1 else 1)
    dx, dy = X - cx, Y - cy * 1.
    r = np.hypot(dx, dy); a = np.arctan2(dy, dx) + (0 if s > 0 else np.pi)
    ring = band(r - 33, 6) * .75 * (np.cos(a * .5 + 1.2) > -.55); leaf = np.clip(1 - r / (13 + 11 * np.abs(np.cos(a * 1.5))), 0, 1) ** .5 * (.95 - .35 * np.exp(-((np.abs(np.sin(a * 1.5)) * r) / 2.4) ** 2)); h = np.maximum(h, np.maximum(ring, leaf))
H[R:2 * R] = np.maximum(h, np.maximum(band(Y + 58, 5), band(Y - 58, 5)) * .85)
# 2: row of small hanging arches
P = 128.; Y = y[2 * R:3 * R] - 2 * R; X = (x[2 * R:3 * R] % P) - 64; r = np.hypot(X, Y - 74); arch = np.where(Y < 74, band(r - 46, 12), np.where(np.abs(np.abs(X) - 46) < 12, band(np.abs(X) - 46, 12), 0)); arch = np.where(Y > 112, 0, arch)
solid = np.where((Y < 74) & (r > 46) | (Y < 26), .62, 0); H[2 * R:3 * R] = np.maximum(np.maximum(arch, solid), band(Y - 8, 9))
drop = np.hypot(np.abs(X) - 46, (Y - 114) * 1.1); H[2 * R:3 * R] = np.maximum(H[2 * R:3 * R], band(drop, 12))
# 3: rope
Y = y[3 * R:4 * R] - 3 * R - 64; X = x[3 * R:4 * R]; rr = band(Y, 54); t = (X + Y * .9 + 14 * np.sin(Y / 54 * 1.5)) % 64 - 32; H[3 * R:4 * R] = rr * (.35 + .65 * band(t, 31))
# fields 512 x 512: a knot of circles and squares; a cross on a boss
def strands(ds, w): 
    o = np.zeros_like(ds[0])
    for i, d in enumerate(ds): o = np.maximum(o, band(d, w) * (.75 + .25 * (i % 2)) - .15 * np.exp(-(d / (w * .2)) ** 2) * (np.abs(d) < w))
    return o
X, Y = x[512:, :512], y[512:, :512] - 512; q = 128; u, v = (X % q) - 64, (Y % q) - 64
ds = [np.hypot(u, v) - 46, np.hypot(np.abs(u) - 64, np.abs(v) - 64) - 46, (np.abs(u) + np.abs(v)) / 1.414 - 45.3, np.abs(np.abs(u) - np.abs(v)) / 1.414 - 0]
H[512:, :512] = np.maximum(strands(ds, 8.5), np.clip(1 - np.hypot(u, v) / 13, 0, 1) ** .5)
X, Y = x[512:, 512:] - 768, y[512:, 512:] - 768; r = np.hypot(X, Y); a = np.arctan2(Y, X)
disc = band(r - 236, 14); sl = band((a * 9 / np.pi * 2 + r / 26) % 2 - 1, .9) * smooth(190, 196, r) * smooth(222, 216, r) * .8
inner = band(r - 176, 9)
arm = np.minimum(np.abs(X), np.abs(Y)); lim = np.maximum(np.abs(X), np.abs(Y)); w = 17 + 20 * smooth(60, 160, lim)
cr = np.where((arm < w) & (lim < 160), .55 + .45 * smooth(0, 9, w - arm) - .3 * np.exp(-((arm - w * .5) / 4.) ** 2), 0); field = strands([np.hypot((X % 64) - 32, (Y % 64) - 32) - 26], 6) * .45 * (r < 168)
H[512:, 512:] = np.where(r < 250, np.maximum.reduce([disc, sl, inner, cr, field]), 0)
# slope and shade; rows wrap in x only
def blur(a, n):
    for _ in range(3):
        for ax in (0, 1): a = sum(np.roll(a, k, ax) for k in range(-n, n + 1)) / (2 * n + 1)
    return a
h = blur(H, 1) * 15; dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2
n = 1 / np.sqrt(1 + dx ** 2 + dy ** 2); ao = np.clip(.62 + (H - blur(H, 9)) * .75, 0, 1) * np.clip(.35 + H * .9, 0, 1) ** .5
im = np.stack([.5 - dx * n / 2, .5 + dy * n / 2, np.clip(ao * 1.12, 0, 1)], -1)
I = Image.fromarray((im * 255).round().astype('uint8')); I.resize((512, 512), Image.LANCZOS).save(sys.argv[1] + '/lm-church-orn.webp', quality=88, method=6)
Image.fromarray((np.clip(ao, 0, 1) * 255).astype('uint8')).save('/tmp/churches/o/ao.png')
