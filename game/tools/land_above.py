"""The town and its surroundings from above: Sentinel-2 light (June greens, October clarity), freed of its own shadows,
sharpened with what the map knows (woods, fields, pitches, rails, streets by class), and a coarse ring of land beyond the map."""
import os, math, json, pickle, zlib, struct, urllib.request, concurrent.futures as cf, numpy as np, shapely
from PIL import Image, ImageDraw
from scipy import ndimage
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); D = R + "/data/"; O = R + "/site/data/"; S2 = os.environ.get("LAND_RAW", "/home/user/assets/land") + "/"
K = pickle.load(open(D + "land_ctx.pkl", "rb")); H = K["H"]; X0, Z0, CELL, NX, NZ = K["grid"]; LON0, LAT0, KX, KZ = K["LON0"], K["LAT0"], K["KX"], K["KZ"]; X1, Z1 = X0 + (NX - 1) * CELL, Z0 + (NZ - 1) * CELL
rng = np.random.default_rng(11); G = lambda a, s: ndimage.gaussian_filter(a, s)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
from land_relief import utm
W = 4096; S = (X1 - X0) / W; HH = round((Z1 - Z0) / S)
xs = X0 + (np.arange(W) + .5) * S; zs = Z0 + (np.arange(HH) + .5) * S; xx, zz = np.meshgrid(xs, zs)
E, N = utm(xx, zz); r, c = (4633500 - N) / 10 - .5, (E - 471000) / 10 - .5; del E, N
def band(d, b, o=3): return ndimage.map_coordinates(np.load(f"{S2}s2_{d}_{b}.npy").astype("f4"), [r, c], order=o, mode="nearest") / 1e4
j_, o_ = ({b: band(d, b) for b in ("B02", "B03", "B04", "B08")} for d in ("jun", "oct"))
h = ndimage.map_coordinates(H, [(zz - Z0) / CELL, (xx - X0) / CELL], order=1); hs = G(h, 3); gz, gx = np.gradient(hs, S); nl = np.sqrt(1 + gx * gx + gz * gz)
def flat(d, az, el):
    """Take the hour of the photograph out: divide by how directly the sun struck each slope."""
    az, el = math.radians(az), math.radians(el); L = (math.sin(az) * math.cos(el), math.sin(el), -math.cos(az) * math.cos(el)); i = np.clip((-gx * L[0] + L[1] - gz * L[2]) / nl, .05, 1); f = (L[1] + .25) / (i + .25); return {k: np.clip(v, .004, 1) * np.clip(f, .6, 1.7) for k, v in d.items()}
sj, so = (json.load(open(f"{S2}s2_{d}.json")) for d in ("jun", "oct")); J = flat(j_, sj["view:sun_azimuth"], sj["view:sun_elevation"]); Oc = flat(o_, so["view:sun_azimuth"], so["view:sun_elevation"])
rgb = lambda d: np.stack([d["B04"], d["B03"], d["B02"]], -1); a = rgb(J) * .55 + rgb(Oc) * .45; ndvi = (J["B08"] - J["B04"]) / (J["B08"] + J["B04"] + 1e-6)
print("light", np.percentile(a, [1, 50, 99], axis=(0, 1)).round(3).tolist(), flush=True)
a = np.maximum(a - np.array([0, .003, .004]), .002)                                      # the last of the haze is blue
lum = a.mean(-1, keepdims=True); a = lum + (a - lum) * 1.12; a = np.clip(a, 0, None)
det = lum[..., 0] - G(lum[..., 0], 2.2); a *= np.clip(1 + .85 * det / (G(lum[..., 0], 2.2) + .02), .55, 1.7)[..., None]           # the lens softened it; bring edges back
a = a * 1.75; a = a / (1 + np.maximum(0, a - .35) * .9); img = np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-6) ** (1 / 2.4) - .055) * 255
del j_, o_, r, c

# ---------- what the map knows, drawn finer than the satellite sees ----------
Q = 2; px = lambda q: [((x - X0) / S * Q, (z - Z0) / S * Q) for x, z in q.coords]
def cover(polys):
    im = Image.new("L", (W * Q, HH * Q)); d = ImageDraw.Draw(im)
    for g in polys:
        for p in shapely.get_parts(g):
            if p.geom_type != "Polygon": continue
            d.polygon(px(p.exterior), fill=255)
            for q in p.interiors: d.polygon(px(q), fill=0)
    return np.asarray(im.resize((W, HH), Image.BOX)).astype("f4") / 255
def lay(m, col, k=1., keep=0.):
    """Paint through a mask; keep = how much of the satellite's own light and dark stays."""
    global img; col = np.array(col, "f4"); l = img.mean(-1, keepdims=True) / 110; img = img + (col * (1 - keep + keep * np.clip(l, .55, 1.6)) - img) * (m * k)[..., None]
fine = G(rng.standard_normal(h.shape).astype("f4"), .7); fine /= fine.std(); mid = G(rng.standard_normal(h.shape).astype("f4"), 2.2); mid /= mid.std()
use, land = K["use"], K["land"]; pick = lambda L, *n: [g for s, c, g in L if s in n or c in n]
wood = cover(pick(land, "forest")); shr = cover(pick(land, "shrub")); green = np.clip((ndvi - .45) / .25, 0, 1)
lay(wood, (66, 80, 44), .45, .8); t = np.clip(wood * .9 + shr * .45 + green * .35, 0, 1); img *= (1 + t * (fine * .17 + mid * .06))[..., None]             # crowns and the gaps between them
rock = cover(pick(land, "rock")); lay(rock, (150, 138, 118), .35, 1); steep = smooth(.75, 1.4, np.hypot(gx, gz)); lay(steep, (139, 126, 105), .5, .9); img *= (1 + steep * mid * .10)[..., None]
# farmland: every field its own tone, furrows along its long side
for s, c, g in use:
    if c not in ("farmland", "orchard", "vineyard", "allotments", "meadow", "farmyard"): continue
    for p in shapely.get_parts(g):
        if p.geom_type != "Polygon" or p.area < 1500: continue
        x0, z0, x1, z1 = p.bounds; i0, i1, k0, k1 = int((x0 - X0) / S) - 1, int((x1 - X0) / S) + 2, int((z0 - Z0) / S) - 1, int((z1 - Z0) / S) + 2
        if i0 < 0 or k0 < 0 or i1 > W or k1 > HH: continue
        im = Image.new("L", (i1 - i0, k1 - k0)); ImageDraw.Draw(im).polygon([((x - X0) / S - i0, (z - Z0) / S - k0) for x, z in p.exterior.coords], fill=1); m = np.asarray(im).astype("f4"); q = shapely.get_coordinates(shapely.minimum_rotated_rectangle(p))
        if len(q) < 5: continue
        u, v = q[1] - q[0], q[2] - q[1]; u = u if u @ u > v @ v else v; u = u / np.hypot(*u); A = xx[k0:k1, i0:i1] * -u[1] + zz[k0:k1, i0:i1] * u[0]; row = np.sin(A * 2 * math.pi / (13 if c in ("orchard", "vineyard") else 23)) * (.09 if c in ("orchard", "vineyard") else .045)
        img[k0:k1, i0:i1] *= (1 + m * (row + rng.uniform(-.07, .07)))[..., None] * (1 + m[..., None] * rng.uniform(-.03, .03, 3))
lay(cover(pick(use, "park", "golf_course", "grass", "garden") + pick(land, "grass")), (106, 116, 66), .22, .9)
lay(cover(pick(use, "cemetery", "grave_yard")), (104, 108, 82), .3, .9)
lay(cover(pick(use, "railway")), (118, 108, 98), .7, .5)
hard = lambda m: smooth(.25, .75, m)
for s, c, g in use:                                                          # pitches: green, clay or blue courts, each with its lines
    if c not in ("pitch", "track"): continue
    for p in shapely.get_parts(g):
        if p.geom_type != "Polygon": continue
        x0, z0, x1, z1 = p.bounds; i0, i1, k0, k1 = int((x0 - X0) / S) - 2, int((x1 - X0) / S) + 3, int((z0 - Z0) / S) - 2, int((z1 - Z0) / S) + 3
        if i0 < 0 or k0 < 0 or i1 > W or k1 > HH or p.area > 4e4: continue
        q = 8; im = Image.new("L", ((i1 - i0) * q, (k1 - k0) * q)); d = ImageDraw.Draw(im); P = [((x - X0) / S * q - i0 * q, (z - Z0) / S * q - k0 * q) for x, z in p.exterior.coords]; d.polygon(P, fill=255); m = np.asarray(im.resize((i1 - i0, k1 - k0), Image.BOX)).astype("f4") / 255
        big = p.area > 2500; col = (154, 88, 62) if c == "track" else (86, 122, 58) if big else [(78, 118, 66), (150, 86, 62), (74, 104, 128), (112, 116, 108)][int(rng.integers(0, 4))]; ln = Image.new("L", im.size); ImageDraw.Draw(ln).line(P, fill=255, width=6); l = np.asarray(ln.resize((i1 - i0, k1 - k0), Image.BOX)).astype("f4") / 255
        b = img[k0:k1, i0:i1]; b += (np.array(col) - b) * m[..., None] * .85; b += (np.array((214, 214, 206)) - b) * (l * (.5 if big else .3))[..., None]
# streets by class: dark carriageway with pale edges, tracks as pale earth, rails on ballast
E = K["E"]
def lines(sel, w, only=lambda e: True):
    im = Image.new("L", (W * Q, HH * Q)); d = ImageDraw.Draw(im)
    for e in E:
        if e["tu"] or not sel(e) or not only(e): continue
        d.line([((x - X0) / S * Q, (z - Z0) / S * Q) for x, z in e["P"]], fill=255, width=max(1, round(w(e) / S * Q)), joint="curve")
    return np.asarray(im.resize((W, HH), Image.BOX)).astype("f4") / 255
lay(lines(lambda e: e["c"] in (12, 13), lambda e: 2.8), (176, 160, 130), .6); lay(lines(lambda e: e["c"] in (10, 11, 14), lambda e: 2.8), (160, 152, 140), .4)
lay(lines(lambda e: e["c"] == 15, lambda e: 5.6), (112, 102, 94), .8); lay(lines(lambda e: e["c"] == 15, lambda e: 2.8), (82, 76, 74), .4)
lay(lines(lambda e: e["c"] in (5, 6, 7, 8, 9), lambda e: e["w"] + 3), (146, 141, 132), .45); lay(lines(lambda e: e["c"] in (5, 6, 7, 8), lambda e: e["w"]), (101, 100, 99), .8); lay(lines(lambda e: e["c"] == 9, lambda e: e["w"]), (162, 154, 141), .7)
lay(lines(lambda e: e["c"] < 5, lambda e: e["w"] + 6), (150, 146, 138), .7); lay(lines(lambda e: e["c"] < 5, lambda e: e["w"]), (84, 84, 86), .92)
# under the 3D houses: yard earth, so no smeared roofs show around the walls
roofs = cover(K["houses"]); lay(np.clip(G(roofs, 1.2) * 1.3, 0, 1), (120, 113, 101), .55, .6)
img *= (1 + fine * .035)[..., None]
wat = cover([p for p, *_ in K["waterpolys"]]); riv = cover([p for p, i, _ in K["waterpolys"] if i]); lay(hard(wat), (58, 78, 78), 1); lay(hard(riv), (86, 90, 66), 1)
Image.fromarray(np.clip(img, 0, 255).astype("u1")).save(O + "above.webp", quality=int(os.environ.get("Q", 84)), method=6); print("above.webp", os.path.getsize(O + "above.webp"), flush=True)

# ---------- the land beyond ----------
B, C2 = 36000, 160; n = 2 * B // C2 + 1; cx, cz = (X0 + X1) // 2, (Z0 + Z1) // 2; ox = cx - B + np.arange(n) * C2; oz = cz - B + np.arange(n) * C2; z = 11; m2 = 2 ** z * 256
mx = (LON0 + ox / KX + 180) / 360 * m2; my = (1 - np.arcsinh(np.tan(np.radians(LAT0 - oz / KZ))) / math.pi) / 2 * m2; t0, t1, u0, u1 = int(mx[0] // 256), int(mx[-1] // 256), int(my[0] // 256), int(my[-1] // 256)
def tile(t):
    p = f"{D}terr_{z}_{t[0]}_{t[1]}.png"
    if not os.path.exists(p): open(p, "wb").write(urllib.request.urlopen(f"https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{t[0]}/{t[1]}.png", timeout=60).read())
    a = np.asarray(Image.open(p).convert("RGB")).astype(float); return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
with cf.ThreadPoolExecutor(6) as ex: T = list(ex.map(tile, [(x, y) for y in range(u0, u1 + 1) for x in range(t0, t1 + 1)]))
w = t1 - t0 + 1; mos = G(np.vstack([np.hstack(T[r * w:(r + 1) * w]) for r in range(u1 - u0 + 1)]), .8); OH = ndimage.map_coordinates(mos, np.meshgrid(my - u0 * 256 - .5, mx - t0 * 256 - .5, indexing="ij"), order=1)
q = np.round(OH).astype(np.int32); dl = np.diff(np.diff(q, axis=1, prepend=0), axis=0, prepend=0).astype("<i2"); zg = ((dl >> 15) ^ (dl << 1)).astype("<u2"); b = zlib.compress(struct.pack("<iiiii", int(ox[0]), int(oz[0]), C2, n, n) + (zg & 255).astype("u1").tobytes() + (zg >> 8).astype("u1").tobytes(), 9); open(O + "outer.bin", "wb").write(b)
M = 1024; sx, sz = np.meshgrid(cx - B + (np.arange(M) + .5) * 2 * B / M, cz - B + (np.arange(M) + .5) * 2 * B / M); EE, NN = utm(sx, sz); out = np.zeros((M, M, 3), "f4"); have = np.zeros((M, M), bool)
for sq, e0, n0 in (("MM", 399960, 4700040), ("NM", 499980, 4700040), ("ML", 399960, 4600020), ("NL", 499980, 4600020)):
    L = [np.load(f"{S2}wide_{sq}_{b}.npy").astype("f4") for b in ("B04", "B03", "B02")]; r, c = (n0 - NN) / 100 - .5, (EE - e0) / 100 - .5; ok = (r >= 0) & (c >= 0) & (r < 1097) & (c < 1097) & ~have; v = np.stack([ndimage.map_coordinates(l, [r[ok], c[ok]], order=1) for l in L], -1) / 1e4; ok2 = v.min(-1) > .0005; I = np.nonzero(ok); out[I[0][ok2], I[1][ok2]] = v[ok2]; have[I[0][ok2], I[1][ok2]] = True
o = np.maximum(out - np.array([0, .003, .004]), .002); l = o.mean(-1, keepdims=True); o = l + (o - l) * 1.08; o = o * 1.75; o = o / (1 + np.maximum(0, o - .35) * .9); o = np.where(o <= .0031308, o * 12.92, 1.055 * np.maximum(o, 1e-6) ** (1 / 2.4) - .055) * 255
# same tone as the town picture where both exist
small = np.asarray(Image.fromarray(np.clip(img, 0, 255).astype("u1")).resize((round(W * S / (2 * B / M)), round(HH * S / (2 * B / M))), Image.BOX)).astype("f4"); i0, k0 = round((X0 - cx + B) / (2 * B / M)), round((Z0 - cz + B) / (2 * B / M)); part = o[k0:k0 + small.shape[0], i0:i0 + small.shape[1]]
mu, sd, mt, st = part.mean((0, 1)), part.std((0, 1)), small.mean((0, 1)), small.std((0, 1)); print("tones", mu.round(), mt.round(), sd.round(), st.round(), "missing", (~have).mean().round(3)); o = np.where(have[..., None], (o - mu) * np.clip(st / sd, .7, 1.3) + mt, mt)
Image.fromarray(np.clip(o, 0, 255).astype("u1")).save(O + "outer.webp", quality=80, method=6); print("outer", len(b), os.path.getsize(O + "outer.webp"), OH.min().round(), OH.max().round()); print("data total", sum(os.path.getsize(O + f) for f in os.listdir(O)) / 1e6)
