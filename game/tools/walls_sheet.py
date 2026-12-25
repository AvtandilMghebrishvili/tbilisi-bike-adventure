# Joins the twelve room pictures into site/tex/wall-rooms.webp (called by walls_rooms.py; also runs alone)
import subprocess, sys, os
CODE = '''
from PIL import Image; import numpy as np, sys
from scipy.ndimage import distance_transform_edt
from scipy.ndimage import gaussian_filter, zoom
S = np.zeros((1024, 1024, 4), np.uint8); rng = np.random.default_rng(5)
# bottom row: spray-can scrawls, mask only (the shader gives the colour)
def scrawl(i):
    m = np.zeros((512, 512), np.float32); yy, xx = np.mgrid[0:512, 0:512]; n = 3 + i % 3; x0 = 60
    for k in range(n):
        t = np.linspace(0, 1, 260); w = 380 / n; a, b, c, d = rng.uniform(.5, 1, 4); f = rng.integers(1, 4); x = x0 + w * (k + t * .95 + .32 * a * np.sin(2 * np.pi * (t * f + b))); y = 256 + 95 * c * np.cos(2 * np.pi * (t * (1 + k % 2) + d)) - 50 * (t - .5) * (-1) ** k; r = 6 + 3 * np.sin(t * 9 + k)
        for u, v, q in zip(x, y, r):
            u0, u1, v0, v1 = int(max(u - 16, 0)), int(min(u + 16, 512)), int(max(v - 16, 0)), int(min(v + 16, 512))
            if u1 > u0 and v1 > v0: D = np.hypot(xx[v0:v1, u0:u1] - u, yy[v0:v1, u0:u1] - v); m[v0:v1, u0:u1] = np.maximum(m[v0:v1, u0:u1], np.clip((q - D) / 3 + .5, 0, 1))
        if k % 2: # a drip
            q = int(rng.integers(0, 260)); v = int(y[q]); m[v:min(v + 90, 500), int(np.clip(x[q], 2, 508)):int(np.clip(x[q], 2, 508)) + 4] = .8
    m = np.maximum(m, gaussian_filter(m, 9) * .35); return (np.clip(m, 0, 1) * 255).reshape(256, 2, 256, 2).mean((1, 3)).astype(np.uint8)
for i in range(4): S[768:, i * 256:i * 256 + 256, :3] = 255; S[768:, i * 256:i * 256 + 256, 3] = scrawl(i)
for i in range(12):
    a = np.asarray(Image.open(f"/tmp/walls/r{i}.png").convert("RGBA")).copy(); j = distance_transform_edt(a[..., 3] < 128, return_distances=False, return_indices=True); a[..., :3] = np.where(a[..., 3:] < 128, a[j[0], j[1], :3], a[..., :3]); S[i // 4 * 256:i // 4 * 256 + 256, i % 4 * 256:i % 4 * 256 + 256] = a
Image.fromarray(S).save(sys.argv[1], quality=84, method=6, exact=True); b = Image.new("RGB", (1024, 1024), (150, 160, 170)); m = Image.fromarray(S); b.paste(m, (0, 0), m); b.save("/tmp/walls/sheet.jpg")
'''
subprocess.run(["python3", "-c", CODE, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../site/tex/wall-rooms.webp")], check=True, cwd="/tmp")
