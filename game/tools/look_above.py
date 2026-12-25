"""Clear sunny light for the pictures from above (after land_above.py): towns stay pale and warm, slopes and woods are open green, small things get crisper.
python3 tools/look_above.py rawDir   reads rawDir/above0.webp and outer0.webp (what land_above.py wrote), writes site/data/."""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../site/data/"); smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
for f, q, crisp in (("above", 78, .5), ("outer", 80, .2)):
    a = np.asarray(Image.open(f"{sys.argv[1]}/{f}0.webp").convert("RGB")).astype("f4"); l = a @ np.array([.3, .59, .11], "f4")
    g = smooth(2, 16, a[..., 1] - np.maximum(a[..., 0], a[..., 2]))[..., None]; wat = smooth(-2, 10, a[..., 2] - a[..., 0])[..., None]          # how green, how much water
    d = (a - l[..., None]); town = l[..., None] * 1.0 + d * 1.05; wood = l[..., None] * 1.22 + d * 1.25
    town *= np.array([1.02, 1.0, 1.0], "f4"); wood *= np.array([.96, 1.03, .92], "f4"); o = town * (1 - g) + wood * g
    up = 18 * np.clip(1 - l / 95, 0, 1) ** 1.5; o += up[..., None] * np.array([.8, 1, .85], "f4")                                        # shade under the crowns is not black
    o += ((l - ndimage.gaussian_filter(l, 1.6)) * crisp + (l - ndimage.gaussian_filter(l, 14)) * .18)[..., None]; o = o * (1 - wat) + (a * np.array([.82, .98, 1.02], "f4")) * wat
    Image.fromarray(np.clip(o, 0, 255).astype("u1")).save(O + f + ".webp", quality=q, method=6); print(f, a.mean((0, 1)).round(), o.mean((0, 1)).round(), os.path.getsize(O + f + ".webp"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import above_split; above_split.split()
