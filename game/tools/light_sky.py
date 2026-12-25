#!/usr/bin/env python3
"""Poly Haven .hdr skies -> site/tex/sky-<hour>.webp (upper half, sun taken out, gamma-coded) and the numbers sky.js needs.
Usage: light_sky.py <folder with *_puresky_4k.hdr>   (writes a JSON line per hour to stdout)"""
import sys, os, json, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
SRC = {'sunrise': 'qwantani_sunset', 'morning': 'rustig_koppie', 'midday': 'kloofendal_48d_partly_cloudy', 'afternoon': 'sunflowers',
       'late': 'kloppenheim_06', 'dusk': 'industrial_sunset_02', 'night': 'qwantani_moon_noon'}

# White balance that makes the clouds neutral, then how blue the blue may be; reference stills: zenith about (111,151,186)
GRADE = {'sunrise': ((1, 1, 1), 1.0), 'morning': ((1.05, 1, .92), .92), 'midday': ((1.02, 1, .93), 1.0), 'afternoon': ((1.02, .97, 1.07), 1.9),
         'late': ((1, 1, .96), 1.1), 'dusk': ((1.0, .96, 1.1), 1.3), 'night': ((.8, .95, 1.25), 1.15)}

def rgbe(path):  # upper half of a Radiance picture
    b = open(path, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); d = b[i:j].split(); h, w = int(d[1]), int(d[3]); p = j + 1
    out = np.empty((h // 2, 4, w), np.uint8)
    for y in range(h // 2):
        assert b[p] == 2 and b[p + 1] == 2; p += 4
        for c in range(4):
            x = 0; row = out[y, c]
            while x < w:
                n = b[p]; p += 1
                if n > 128: n -= 128; row[x:x + n] = b[p]; p += 1
                else: row[x:x + n] = np.frombuffer(b, np.uint8, n, p); p += n
                x += n
    e = np.ldexp(1.0, out[:, 3].astype(int) - 136)
    return np.stack([out[:, c] * e for c in range(3)], -1).astype(np.float32)

lum = lambda a: a @ np.array([.2126, .7152, .0722], np.float32)
def main(folder, only=None):
    root = os.path.join(os.path.dirname(__file__), '..', 'site', 'tex')
    for hour, name in SRC.items():
        if only and hour not in only: continue
        npy = os.path.join(folder, '..', 'npy', name + '.npy')
        if os.path.exists(npy): a = np.load(npy)
        else: a = rgbe(os.path.join(folder, name + '_puresky_4k.hdr')); np.save(npy, a)
        wb, sat = GRADE[hour]; a = a * np.array(wb, np.float32); l = lum(a)[..., None]; a = np.maximum(l + (a - l) * sat, l * .04)
        H, W, _ = a.shape; el = (H - np.arange(H) - .5) / H * np.pi / 2; az = (np.arange(W) + .5) / W * 2 * np.pi
        dw = (np.pi / 2 / H) * (2 * np.pi / W) * np.cos(el)[:, None]; L = lum(a)
        g = gaussian_filter(np.minimum(L, np.percentile(L, 99.99)), (6, 6), mode=('nearest', 'wrap')); y, x = np.unravel_index(g.argmax(), g.shape); se, sa = el[y], az[x]
        cosd = np.sin(el)[:, None] * np.sin(se) + np.cos(el)[:, None] * np.cos(se) * np.cos(az[None] - sa); ang = np.degrees(np.arccos(np.clip(cosd, -1, 1)))
        # The sun itself is a lamp in the game: inside 7 degrees lower the light to what the ring just outside has
        ring = np.median(a[(ang > 6) & (ang < 9)], 0); sun = (np.clip(a - ring, 0, None) * (ang < 5)[..., None] * dw[..., None]).sum((0, 1))
        k = np.clip((13 - ang) / 9, 0, 1)[..., None]; k = k * k * (3 - 2 * k); cap = np.median(a[(ang > 9) & (ang < 13)], 0) * 1.35; b = a * (1 - k) + np.minimum(a, cap) * k
        esky = (b * dw[..., None] * np.sin(el)[:, None, None]).sum((0, 1))
        band = b[(el > np.radians(2)) & (el < np.radians(7))].mean(0); c = np.cos(az - sa); away = band[c < -.3].mean(0); near = band[c > .75].mean(0)
        zen = np.median(b[el > np.radians(55)].reshape(-1, 3), 0)
        top = float(np.percentile(b, 99.95)); v = np.clip(b / top, 0, 1) ** (1 / 2.2) * 255
        v = v + (np.random.default_rng(1).random(v.shape) - .5) * .9        # hides steps in the smooth blue
        f = os.path.join(root, f'sky-{hour}.webp'); Image.fromarray(np.clip(v + .5, 0, 255).astype(np.uint8)).save(f, quality=90, method=6)
        r = lambda q: [round(float(t), 5) for t in q]
        print(json.dumps({hour: dict(src=name, el=round(float(np.degrees(se)), 2), u=round(float(sa / 2 / np.pi), 5), top=round(top, 4), esky=r(esky), esun=r(sun), away=r(away), near=r(near), zen=r(zen), kb=os.path.getsize(f) // 1024)}), flush=True)
if __name__ == '__main__': main(sys.argv[1], sys.argv[2:])
