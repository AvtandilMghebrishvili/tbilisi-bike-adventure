"""Rock, dry slope and quay textures (Poly Haven, CC0) plus a seamless water surface made here.
usage: python land_tex.py /home/user/assets/land/tex [candidate ...]"""
import sys, os, io, json, urllib.request as u, numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../site/tex/"); RAW = sys.argv[1]; os.makedirs(RAW, exist_ok=True)
get = lambda q: u.urlopen(u.Request(q, headers={"User-Agent": "city-map-builder/1.0"}), timeout=120).read()
def fetch(a):
    f = None
    for m, key in (("d", "Diffuse"), ("n", "nor_gl")):
        p = f"{RAW}/{a}-{m}.jpg"
        if not os.path.exists(p): f = f or json.loads(get("https://api.polyhaven.com/files/" + a)); open(p, "wb").write(get(f[key]["1k"]["jpg"]["url"]))
if len(sys.argv) > 2: [fetch(a) for a in sys.argv[2:]]; sys.exit()
PICK = dict(rock="cliff_side", dry="aerial_grass_rock", quay="rough_block_wall", bank="dry_ground_rocks")
for k, a in PICK.items():
    fetch(a)
    for m in "d" if k == "dry" else "dn": Image.open(f"{RAW}/{a}-{m}.jpg").convert("RGB").resize((1024 if k == "rock" and m == "d" else 512,) * 2, Image.LANCZOS).save(f"{OUT}land-{k}-{m}.jpg", quality=84)
# Water: a sum of wind waves on a torus, so it repeats without a seam. Slopes in red and green, height in blue.
n = 512; f = np.fft.fftfreq(n, 1 / n); fx, fy = np.meshgrid(f, f); k = np.hypot(fx, fy); k[0, 0] = 1; r = np.random.default_rng(3); c = fx / k
amp = k ** -1.75 * np.exp(-(2.5 / k) ** 2) * np.exp(-(k / 110) ** 2) * (.35 + .65 * np.abs(c) ** 2); amp[0, 0] = 0
h = np.fft.ifft2(amp * np.exp(2j * np.pi * r.random((n, n)))).real; h /= h.std(); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)); gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)); s = 1 / (3.2 * gx.std())
Image.fromarray(np.clip(np.stack([gx * s, gy * s, h / 3.2], -1) * 127.5 + 127.5, 0, 255).astype("u1")).save(OUT + "land-water.jpg", quality=88, subsampling=0)
print({x: os.path.getsize(OUT + x) for x in os.listdir(OUT) if x.startswith("land-")})
