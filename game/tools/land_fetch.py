"""Raw pictures for the land: Sentinel-2 L2A, open data on AWS. Kept outside the repo.
(The finer Copernicus DEM GLO-30 has no public tile for N41 E044, so heights stay with the AWS terrain tiles.)
usage: python land_fetch.py /home/user/assets/land   (needs rasterio)"""
import sys, os, io, json, urllib.request, numpy as np, rasterio
from rasterio.windows import from_bounds
class Web(io.RawIOBase):
    """A remote file read in 1 MB pieces, so only the wanted part of each picture travels (and Python's own TLS settings apply)."""
    def __init__(s, u): s.u, s.p, s.c = u, 0, {}; s.n = int(urllib.request.urlopen(urllib.request.Request(u, method="HEAD")).headers["content-length"])
    def readable(s): return True
    def seekable(s): return True
    def tell(s): return s.p
    def seek(s, o, w=0): s.p = o + (0, s.p, s.n)[w]; return s.p
    def piece(s, i):
        if i not in s.c:
            r = urllib.request.Request(s.u, headers={"Range": f"bytes={i << 20}-{min(s.n, (i + 1) << 20) - 1}"}); s.c[i] = urllib.request.urlopen(r, timeout=120).read()
        return s.c[i]
    def read(s, n=-1):
        e = s.n if n is None or n < 0 else min(s.n, s.p + n); o = b""
        while s.p < e: i = s.p >> 20; b = s.piece(i)[s.p - (i << 20):e - (i << 20)]; o += b; s.p += len(b)
        return o
OUT = sys.argv[1]; LON, LAT = 44.8015, 41.6934
S2 = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/38/T/"
# one clear day in each season: early June (green), early October (dry grass, clear air)
DAYS = {"jun": "2022/6/S2A_38T%s_20220605_0_L2A", "oct": "2023/10/S2A_38T%s_20231008_0_L2A"}
# --- pictures: the town at 10 m, its surroundings from the overviews
E0, N0, E1, N1 = 471000, 4602500, 498000, 4633500          # UTM 38N, a little wider than the map
for d, p in DAYS.items():
    q = S2 + "%s/" + p + "/"
    for b in ("B02", "B03", "B04", "B08"):
        f = f"{OUT}/s2_{d}_{b}.npy"
        if os.path.exists(f): continue
        with rasterio.open(Web(q % ("MM", "MM") + b + ".tif")) as r:
            w = from_bounds(E0, N0, E1, N1, r.transform); a = r.read(1, window=w); np.save(f, a); print(d, b, a.shape, r.crs, np.percentile(a, [1, 50, 99]))
    j = json.loads(urllib.request.urlopen(q % ("MM", "MM") + (p % "MM").split("/")[-1] + ".json").read())["properties"]; json.dump(j, open(f"{OUT}/s2_{d}.json", "w")); print({k: v for k, v in j.items() if "sun" in k or "boa" in k or "baseline" in k})
for sq in ("MM", "NM", "ML", "NL"):
    for b in ("B02", "B03", "B04"):
        f = f"{OUT}/wide_{sq}_{b}.npy"
        if os.path.exists(f): continue
        try:
            with rasterio.open(Web(S2 + sq + "/" + DAYS["oct"] % sq + "/" + b + ".tif")) as r:
                a = r.read(1, out_shape=(1098, 1098)); np.save(f, a); print(sq, b, r.transform.c, r.transform.f, (a == 0).mean())
        except Exception as e: print(sq, "missing", str(e)[:120])
