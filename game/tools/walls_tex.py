# Wall and roof materials: python3 tools/walls_tex.py  -> site/tex/wall-<layer>.webp (colour) and wall-<layer>-n.webp
# (grey sheet: normal x | normal y on top, shade | roughness at half size below). Raw downloads stay in /home/user/assets/walls.
import json, urllib.request as u, os, io, zipfile, numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
from scipy.ndimage import gaussian_filter
RAW = "/home/user/assets/walls/raw/"; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../site/tex/"); os.makedirs(RAW, exist_ok=True); N = 1024
# layer: source, evening-out strength, quality of colour and relief
L = dict(plaster=("painted_plaster_wall", .8, 80, 70), brick=("medieval_red_brick", .7, 74, 62), concrete=("concrete_wall_006", .75, 78, 70), ashlar=("sandstone_blocks_08", .6, 78, 70), tiles=("clay_roof_tiles_03", .7, 74, 62), tin=("corrugated_iron_02", .8, 78, 70),
  peeling=("damaged_plaster", .55, 76, 64), thinbrick=("church_bricks_03", .7, 70, 58), tuff=("sandstone_blocks_05", .65, 74, 62), eclar=("stone_tile_wall", .6, 76, 66), ceramic=("rectangular_facade_tiles", .8, 78, 68), rough=("white_stucco_02", .8, 74, 60), whitebrick=("brick_wall_13", .8, 74, 62), wood=("weathered_plank_siding", .6, 76, 66), bitumen=("bitumen", .3, 76, 66), gravel=("Gravel023", .8, 70, 56))
def get(url, f):
    f = RAW + f
    if not os.path.exists(f) or not os.path.getsize(f): b = u.urlopen(u.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=180).read(); open(f, "wb").write(b)
    return open(f, "rb").read()
def maps(a):
    if a[0].isupper():
        z = zipfile.ZipFile(io.BytesIO(get(f"https://ambientcg.com/get?file={a}_1K-JPG.zip", a + ".zip"))); p = {k: next((n for n in z.namelist() if k in n and n.endswith(".jpg")), None) for k in ("Color", "NormalGL", "AmbientOcclusion", "Roughness")}
        return [Image.open(io.BytesIO(z.read(n))) if n else None for n in p.values()]
    f = json.loads(get("https://api.polyhaven.com/files/" + a, a + ".json")); r = []
    for k in ("Diffuse", "nor_gl", "AO", "Rough"): r.append(Image.open(io.BytesIO(get(f[k]["1k"]["jpg"]["url"], f"{a}_{k}.jpg"))) if k in f else None)
    return r
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055)
arr = lambda im, m="RGB", s=N: np.asarray(im.convert(m).resize((s, s), Image.LANCZOS), np.float32) / 255
with ThreadPoolExecutor(6) as P: M = dict(zip(L, P.map(lambda v: maps(v[0]), L.values())))
own, tot = {}, 0
for k, (a, ev, qd, qn) in L.items():
    d, n, o, r = M[k]; c = lin(arr(d)); nn = arr(n)[..., :2]
    if k == "eclar":   # sawn slabs with the pores of Eclar stone
        p = M["rough"]; q = lin(arr(p[0])).mean(2); q = np.roll(q / gaussian_filter(q, 60, mode="wrap"), 300, 0); c = c * np.clip(q[..., None], .3, 1.3) ** 1.6; nn = np.clip(nn + (np.roll(arr(p[1])[..., :2], 300, 0) - .5) * .8, 0, 1)
    lum = c.mean(2); low = gaussian_filter(lum, N / 7, mode="wrap"); c = c / (1 + ev * (low / lum.mean() - 1))[..., None]
    m = c.reshape(-1, 3).mean(0); own[k] = [round(float(x), 3) for x in m]; c = np.clip(c / m * .4, 0, 1)      # every layer: mean .4 in each channel, so wall colour × layer / .4 is even
    im = Image.fromarray((srgb(c)[::-1] * 255 + .5).astype(np.uint8)); im.save(OUT + f"wall-{k}.webp", quality=qd, method=6)
    S = np.zeros((N * 3 // 2, N * 2), np.float32); S[:N, :N] = nn[::-1, :, 0]; S[:N, N:] = nn[::-1, :, 1]; S[N:, :N // 2] = arr(o, "L", N // 2)[::-1] if o else 1; S[N:, N // 2:N] = arr(r, "L", N // 2)[::-1] if r else .9
    S = S[:, :]; Image.fromarray((S * 255 + .5).astype(np.uint8)).save(OUT + f"wall-{k}-n.webp", quality=qn, method=6); b = [os.path.getsize(OUT + f"wall-{k}{e}.webp") for e in ("", "-n")]; tot += sum(b)
    print(k, a, own[k], [x // 1024 for x in b], "clip", round(float((c >= 1).mean()), 4), "rough", round(float(S[N:, N // 2:N].mean()), 2), flush=True)
print("total MB", tot / 1e6); print("OWN", json.dumps(list(own.values())))
