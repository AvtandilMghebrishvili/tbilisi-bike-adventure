"""Turn Overture/OSM + terrain tiles into the compact world files the game loads."""
import os, io, math, zlib, json, struct, hashlib, collections, urllib.request, concurrent.futures as cf
import numpy as np, shapely, shapely.ops, pyarrow.parquet as pq
from shapely import STRtree
from PIL import Image, ImageDraw
from scipy import ndimage, sparse
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from land_relief import Relief, utm
import slopes_grade as grade
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); D = R + "/data/"; O = os.environ.get("OUT", R + "/site/data/")
LON0, LAT0 = 44.8015, 41.6934
KX = 111320 * math.cos(math.radians(LAT0)); KZ = 111060.0
X0, Z0, CELL, NX, NZ = -11600, -15000, 10, 2301, 2081     # terrain grid, metres
X1, Z1 = X0 + (NX - 1) * CELL, Z0 + (NZ - 1) * CELL
rng = np.random.default_rng(7)
def proj(a): return np.stack([(a[:, 0] - LON0) * KX, (LAT0 - a[:, 1]) * KZ], 1)
def geo(col): return shapely.transform(shapely.from_wkb(col), proj)
def read(n, cols): return pq.read_table(D + n + ".parquet", columns=cols).to_pydict()
def name(n):
    if not n: return None, None
    return n["primary"], dict(n["common"] or []).get("en")
def save(n, *parts):
    b = b"".join(p.tobytes() if hasattr(p, "tobytes") else p for p in parts)
    z = zlib.compress(b, 9); open(O + n, "wb").write(z); print(n, len(b), "->", len(z), flush=True)

# ---------- terrain ----------
def tile(z, x, y):
    p = f"{D}terr_{z}_{x}_{y}.png"
    if not os.path.exists(p):
        with urllib.request.urlopen(f"https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png", timeout=60) as r: open(p, "wb").write(r.read())
    a = np.asarray(Image.open(p).convert("RGB")).astype(float); return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
Z = 13; n2 = 2 ** Z
def merc(lon, lat): return (lon + 180) / 360 * n2 * 256, (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n2 * 256
gx = X0 + np.arange(NX) * CELL; gz = Z0 + np.arange(NZ) * CELL
px, _ = merc(LON0 + gx / KX, 0); _, py = merc(0, LAT0 - gz / KZ)
tx0, tx1, ty0, ty1 = int(px.min() // 256), int(px.max() // 256) + 0, int(py.min() // 256), int(py.max() // 256)
with cf.ThreadPoolExecutor(6) as ex:
    T = list(ex.map(lambda t: tile(Z, *t), [(x, y) for y in range(ty0, ty1 + 1) for x in range(tx0, tx1 + 1)]))
w = tx1 - tx0 + 1
mos = np.vstack([np.hstack(T[r * w:(r + 1) * w]) for r in range(ty1 - ty0 + 1)])
PY, PX = np.meshgrid(py - ty0 * 256 - .5, px - tx0 * 256 - .5, indexing="ij")
rl = Relief(X0, Z0, CELL, NX, NZ, mos, PY, PX); H = rl.H; print("terrain", H.min(), H.max())
def hat(x, z, G=None): return ndimage.map_coordinates(H if G is None else G, [(np.asarray(z) - Z0) / CELL, (np.asarray(x) - X0) / CELL], order=1, mode="nearest")
def mask(polys, s=CELL):
    im = Image.new("L", (int((X1 - X0) / s) + 1, int((Z1 - Z0) / s) + 1)); d = ImageDraw.Draw(im)
    for g in polys:
        for p in shapely.get_parts(g):
            if p.geom_type != "Polygon": continue
            d.polygon([((x - X0) / s, (z - Z0) / s) for x, z in p.exterior.coords], fill=1)
            for h in p.interiors: d.polygon([((x - X0) / s, (z - Z0) / s) for x, z in h.coords], fill=0)
    return np.asarray(im).astype(bool)

# ---------- roads ----------
CLS = ["motorway", "trunk", "primary", "secondary", "tertiary", "residential", "unclassified", "living_street", "service", "pedestrian", "cycleway", "footway", "path", "track", "steps", "rail", "funicular"]
WID = dict(motorway=15, trunk=15, primary=14, secondary=11, tertiary=9, residential=6.4, unclassified=6.5, living_street=5.5, service=4, pedestrian=6, cycleway=2.2, footway=2.4, path=1.5, track=3, steps=2.4, rail=3, funicular=3)
s = read("segment", ["subtype", "class", "names", "connectors", "road_flags", "rail_flags", "level_rules", "access_restrictions", "width_rules", "geometry"])
G = geo(s["geometry"]); names = {}; NM = []
def nid(n):
    a, e = name(n)
    if not a: return 0
    if a not in names: names[a] = len(NM) + 1; NM.append([a, e or a])
    return names[a]
nodes = {}; E = []
def node(p):
    k = (round(p[0] * 5), round(p[1] * 5))
    return nodes.setdefault(k, len(nodes))
for i, g in enumerate(G):
    c = s["class"][i]
    if s["subtype"][i] == "rail": c = {"standard_gauge": "rail", "narrow_gauge": "rail", "funicular": "funicular"}.get(c)
    if c == "bridleway": c = "path"
    if c not in WID or g.length < 1: continue
    ow = any(r["access_type"] == "denied" and (r["when"] or {}).get("heading") == "backward" for r in s["access_restrictions"][i] or [])
    wd = WID[c]
    if ow: wd *= {"primary": .72, "secondary": .75, "trunk": .75, "tertiary": .8, "residential": .85}.get(c, 1)
    for r in s["width_rules"][i] or []:
        if r["between"] is None and 1 < r["value"] < 30: wd = r["value"]
    fl = [(tuple(f["between"] or (0, 1)), f["values"]) for f in (s["road_flags"][i] or s["rail_flags"][i] or [])]
    cuts = {0., 1.} | {float(k["at"]) for k in s["connectors"][i] or []} | {float(x) for b, v in fl for x in b if "is_bridge" in v or "is_tunnel" in v}
    cuts = sorted(cuts); L = g.length
    for a, b in zip(cuts, cuts[1:]):
        if (b - a) * L < .4: continue
        m = (a + b) / 2; br = tu = False
        for (p, q), v in fl:
            if p <= m <= q: br |= "is_bridge" in v; tu |= "is_tunnel" in v
        lv = next((r["value"] for r in s["level_rules"][i] or [] if r["between"] is None or r["between"][0] <= m <= r["between"][1]), 0)
        q = shapely.simplify(shapely.ops.substring(g, a, b, normalized=True), .25)
        P = np.asarray(q.coords)
        if len(P) < 2 or not (X0 + 20 < P[:, 0].min() and P[:, 0].max() < X1 - 20 and Z0 + 20 < P[:, 1].min() and P[:, 1].max() < Z1 - 20): continue
        E.append(dict(c=CLS.index(c), w=wd, n=nid(s["names"][i]), br=br, tu=tu, ow=ow, P=P, a=node(P[0]), b=node(P[-1]), L=q.length, lv=lv))
NP = np.array(list(nodes)) / 5.
print("edges", len(E), "nodes", len(nodes), "names", len(NM), "bridges", sum(e["br"] for e in E), flush=True)

# ---------- relief: bare ground, cliffs, gorges ----------
ld = read("land", ["subtype", "class", "names", "geometry"]); DG = geo(ld["geometry"])
b = read("building", ["names", "height", "min_height", "num_floors", "subtype", "class", "facade_color", "facade_material", "roof_shape", "roof_color", "has_parts", "is_underground", "geometry"])
houses = b; BG = geo(b["geometry"]); area = shapely.area(BG); cen = shapely.centroid(BG); C = np.stack([shapely.get_x(cen), shapely.get_y(cen)], 1)
wt = read("water", ["subtype", "class", "names", "geometry"]); WG = geo(wt["geometry"])
rl.bare(BG, [g for i, g in enumerate(DG) if ld["subtype"][i] == "forest" and g.geom_type.endswith("Polygon")])
rl.cliffs([p for i, g in enumerate(DG) if ld["class"][i] == "cliff" for p in shapely.get_parts(g) if p.geom_type == "LineString"])
falls = [(g.x, g.y, 19 if name(wt["names"][i])[0] else 3.5) for i, g in enumerate(WG) if wt["class"][i] == "waterfall" and g.geom_type == "Point"]
# Leghvtakhevi behind the baths and the Vere are true canyons; the rest are gullies
streams = [(p, 2.6, 5) if (name(wt["names"][i])[0] or "").startswith(("ლეღვთახევი", "წავკის")) else (p, 1.1, 1.5) if name(wt["names"][i])[0] else (p, .7, .6) for i, g in enumerate(WG) if wt["class"][i] == "stream" for p in shapely.get_parts(g) if p.geom_type == "LineString"]
print("falls", [tuple(round(float(v)) for v in f) for f in rl.gorges(streams, falls) if math.hypot(f[0] - 624, f[1] - 732) < 40]); H = rl.H

# ---------- water ----------
kura = [g for i, g in enumerate(WG) if g.geom_type.endswith("Polygon") and wt["subtype"][i] in ("river", "water", "canal") and g.area > 3000 and (wt["class"][i] == "river" or wt["subtype"][i] == "river")]
lines = [(g, name(wt["names"][i])) for i, g in enumerate(WG) if g.geom_type.endswith("LineString") and wt["class"][i] == "river"]
print("river names", collections.Counter(n[1] for g, n in lines).most_common(6))
main = [g for g, n in lines if n[0] and ("მტკვარი" in n[0] or (n[1] or "").startswith(("Kura", "Mtkvari")))]
pts = np.concatenate([np.array([p.coords[0] for p in shapely.get_parts(shapely.line_interpolate_point(g, np.arange(0, g.length, 40)))]) for m in main for g in shapely.get_parts(m)])
pts = pts[(pts[:, 0] > X0) & (pts[:, 0] < X1) & (pts[:, 1] > Z0) & (pts[:, 1] < Z1)]
order = np.argsort(pts[:, 1] - .25 * pts[:, 0] * 0)          # runs north to south-east
# order along the stream by walking to the nearest neighbour from the northernmost point
left = set(range(len(pts))); cur = int(np.argmin(pts[:, 1])); walk = [cur]; left.discard(cur); 
while left:
    l = np.fromiter(left, int); d = np.hypot(*(pts[l] - pts[cur]).T); j = int(np.argmin(d))
    if d[j] > 900: break
    cur = int(l[j]); walk.append(cur); left.discard(cur)
RP = pts[walk]; raw = ndimage.minimum_filter1d(hat(RP[:, 0], RP[:, 1], ndimage.gaussian_filter(rl.raw, 1.6)), 9)
lev = np.minimum.accumulate(ndimage.gaussian_filter1d(raw, 12)); lev = ndimage.gaussian_filter1d(lev, 8)
print("river", len(RP), lev[0], lev[-1]); RT = cKDTree(RP)
riv = [g for g in kura if g.distance(shapely.MultiPoint(RP)) < 60]
lakes = [g for i, g in enumerate(WG) if g.geom_type.endswith("Polygon") and wt["class"][i] not in ("swimming_pool", "river", "ditch", "drain", "shoal", "waterfall") and not any(g is k for k in riv)]
# streets that the map draws straight across the river are bridges; quays that touch it push the bank out a little
RU = shapely.union_all(riv).buffer(0); shapely.prepare(RU); quay = []
for e in E:
    ls = shapely.LineString(e["P"])
    if e["br"] or e["tu"] or not RU.intersects(ls): continue
    l = RU.intersection(ls).length
    if l > 25 and not RU.contains(shapely.Point(e["P"][0])) and not RU.contains(shapely.Point(e["P"][-1])): e["br"] = True
    elif e["c"] < 10: quay.append(ls.buffer(e["w"] / 2 + 2.5))
riv = [shapely.difference(g, shapely.union_all(quay)) for g in riv] if quay else riv; riv = [p for g in riv for p in shapely.get_parts(g) if p.geom_type == "Polygon" and p.area > 400]; print("quays", len(quay), "river parts", len(riv))
walled = ndimage.gaussian_filter1d(((RP[:, 1] > -6100) & (RP[:, 1] < 2600)).astype(float), 4)         # stone quays from Didube to Ortachala
# Metekhi stands on a rock with the river at its foot
pl = shapely.Polygon([(770, 336), (845, 322), (885, 330), (940, 372), (960, 385), (960, 470), (764, 440), (758, 358)]); m = rl.mask([pl], 3); m = ndimage.gaussian_filter(m, .5); H += (np.maximum(H, lev[RT.query((800, 400))[1]] + 19) - H) * np.clip(m * 1.3, 0, 1)
rl.H = H; rl.river(riv, RP, lev, walled); bank = rl.H.copy()
sz = (area > 30) & (area < 2600) & (C[:, 0] > X0 + 80) & (C[:, 0] < X1 - 80) & (C[:, 1] > Z0 + 80) & (C[:, 1] < Z1 - 80) & np.array([not u for u in houses["is_underground"]])
rect = shapely.get_coordinates(shapely.minimum_rotated_rectangle(BG[sz])); sizes = shapely.get_num_coordinates(shapely.minimum_rotated_rectangle(BG[sz])); assert (sizes == 5).all(); 
# passages under the streets that people drive through; the old Sololaki tunnel is closed
for e in E:
    if e["tu"] and e["lv"] < 0 and e["c"] < 8 and "Alley" not in (NM[e["n"] - 1][1] if e["n"] else ""): e["tu"] = False; e["un"] = True
grade.profiles(E, nodes, rl.at, lambda x, z: rl.at(x, z, rl.floor)); NP = np.array(list(nodes)) / 5.
rl.level(E, rect.reshape(-1, 5, 2)[:, :4])
rl.river(riv, RP, lev, walled); H = rl.H; grade.under(E, H, X0, Z0, CELL)
waterpolys = []
for g in riv:
    for p in shapely.get_parts(shapely.simplify(g, 1.0)):
        if p.geom_type == "Polygon": waterpolys.append((p, 1, None))
for g in lakes:
    for p in shapely.get_parts(shapely.simplify(g, .7)):
        if p.geom_type != "Polygon" or p.area < 25: continue
        c = np.asarray(p.exterior.coords); l = float(np.percentile(hat(c[:, 0], c[:, 1]), 15)); waterpolys.append((p, 0, l))
        if p.area > 400: rl.lake(p, l)
G10 = np.round(H * 10).astype(np.int32)
dl = np.diff(np.diff(G10, axis=1, prepend=0), axis=0, prepend=0).astype("<i2"); zz = ((dl >> 15) ^ (dl << 1)).astype("<u2")          # guess from left + up - corner; small steps, low bytes first
save("terrain.bin", struct.pack("<iiiii", X0, Z0, CELL, NX, NZ), (zz & 255).astype("u1"), (zz >> 8).astype("u1"))

# ---------- bridge decks ----------
def look(x, z, G=None): return rl.weights(np.asarray(x, float), np.asarray(z, float)) @ (G10 / 10.).ravel()
grade.glue(E, NP, look)

# ---------- write roads ----------
hd, pt, yy = [], [], []
for e in E:
    P = np.round(e["P"] * 10).astype(int); q = np.diff(P, axis=0)
    while len(P) > 255: P = P[::2]
    P = np.asarray(P); q = np.clip(np.diff(P, axis=0), -32767, 32767)
    st = bool(e["br"] or e.get("un")); Y = e["Y"] + e["lift"] if st else np.zeros(2); fl = st * 1 | e["tu"] * 2 | e["ow"] * 4 | bool(e.get("un")) * 8 | bool(e.get("ramp")) * 16
    if st:                                   # heights at even steps, centimetres above or below the first
        Y = Y if len(Y) < 251 else np.interp(np.linspace(0, len(Y) - 1, 250), np.arange(len(Y)), Y); y0 = round(Y[0] * 10); yy.append(struct.pack("<B", len(Y)) + np.clip(np.round(Y * 100 - y0 * 10), -32767, 32767).astype("<i2").tobytes())
    hd.append(struct.pack("<iiiiHBBBBhh", e["a"], e["b"], int(P[0, 0]), int(P[0, 1]), e["n"], e["c"], min(255, round(e["w"] * 10)), fl, len(P), round(Y[0] * 10), round(Y[-1] * 10))); pt.append(q.astype("<i2"))
save("roads.bin", struct.pack("<ii", len(E), len(nodes)), *hd, *pt, *yy)
if os.environ.get("ONLY") == "relief": import pickle; pickle.dump(dict(E=E, NP=NP, NM=NM, H=H), open("/tmp/slopes/e.pkl", "wb")); sys.exit()

# ---------- buildings ----------
b = houses
fl = np.array([f or (h / 3.2 if h and h > 2 else 0) for f, h in zip(b["num_floors"], b["height"])], float)
kn = np.nonzero(fl > 0)[0]; kt = cKDTree(np.c_[C[kn], np.log(area[kn] + 1) * 130])
dd, kk = kt.query(np.c_[C, np.log(area + 1) * 130], k=5)
OLD = shapely.Polygon([(-900, -900), (-350, -950), (450, -350), (900, 250), (1500, 0), (1750, 500), (1200, 950), (500, 900), (-350, 700), (-1000, 100)])
MID = shapely.Point(-300, -1000).buffer(2600)
RUST = shapely.LineString([(-20, -60), (-330, -420), (-480, -870), (-800, -1180), (-1500, -1700), (-2200, -1900)]).buffer(75)
AGM = shapely.LineString([(430, -1150), (0, -1700), (-500, -2200), (-1100, -2700), (-1500, -3000)]).buffer(60)
oldm, midm = shapely.contains(OLD, cen), shapely.contains(MID, cen); rust = shapely.contains(RUST, cen) | shapely.contains(AGM, cen)
hexc = lambda c: int(c[1:7], 16) if c and c.startswith("#") and len(c) == 7 else -1
HANDMADE = {"წმინდა სამების საკათედრო ტაძარი", "მშვიდობის ხიდი", "თავისუფლების მონუმენტი", "მეტეხის ეკლესია", "გაბრიაძის საათის კოშკი", "იუსტიციის სახლი", "საქართველოს პარლამენტი", "სიონის ღვთისმშობლის მიძინების ტაძარი", "ქაშვეთის წმინდა გიორგის სახელობის ტაძარი", "ანჩისხატის ღვთისმშობლის ტაძრადმიყვანების ეკლესია", "Radisson Blu Iveria Hotel", "შოთა რუსთაველის მემორიალი"}
# kinds: 0 private house, 1 old town, 2 grand avenue, 3 soviet block, 4 modern glass, 5 shed/garage, 6 church, 7 civic/shop, 8 landmark (drawn by hand)
recs = []; stats = collections.Counter(); churches = []; marks = []
parts = read("building_part", ["height", "min_height", "num_floors", "facade_color", "roof_color", "is_underground", "geometry"]); PG = geo(parts["geometry"])
PT = STRtree(PG); 
def emit(g, h, mh, kind, col, rcol, seed):
    for p in shapely.get_parts(g):
        if p.geom_type != "Polygon" or p.area < 8: continue
        q = shapely.simplify(p, .35); P = np.asarray(q.exterior.coords)[:-1]
        if len(P) < 3: continue
        if len(P) > 120: P = np.asarray(shapely.simplify(p, 1.5).exterior.coords)[:-1][:250]
        if shapely.is_ccw(shapely.LinearRing(P)): P = P[::-1]
        r = shapely.minimum_rotated_rectangle(q); Q = np.asarray(r.exterior.coords)
        if len(Q) < 5: continue
        u = Q[1] - Q[0]; v = Q[2] - Q[1]; c = Q[:4].mean(0)
        recs.append((c, np.hypot(*u), np.hypot(*v), math.atan2(u[1], u[0]), h, mh, kind, col, rcol, seed, P, p.area / max(r.area, 1)))
for i, g in enumerate(BG):
    if b["is_underground"][i] or not (X0 + 60 < C[i, 0] < X1 - 60 and Z0 + 60 < C[i, 1] < Z1 - 60) or area[i] < 9: continue
    c, st, nm = b["class"][i], b["subtype"][i], name(b["names"][i]); f = fl[i]; A = area[i]; seed = int(rng.integers(0, 65535))
    if c in ("bridge_structure", "greenhouse") and c == "greenhouse" and A < 60: continue
    known = f > 0
    if not known:
        ok = dd[i] < 330; v = fl[kn[kk[i]]][ok]
        if A < 45 or c in ("garage", "garages", "shed", "hut", "kiosk", "service", "greenhouse", "roof", "carport"): f = 1
        elif c in ("house", "detached"): f = 2
        elif len(v): f = float(np.median(v))
        else: f = 1.6 if A < 160 else 2 if A < 420 else 3 if A < 1200 else 2
    if c in ("church", "cathedral", "chapel", "monastery") or st == "religious": kind = 6
    elif nm[0] in HANDMADE: kind = 8
    elif c in ("garage", "garages", "shed", "hut", "industrial", "warehouse", "greenhouse", "service", "roof", "carport", "hangar") or A < 32: kind = 5
    elif b["facade_material"][i] == "glass" or f >= 17 or (c in ("commercial", "office", "hotel") and f >= 9): kind = 4
    elif rust[i] and f >= 2: kind = 2
    elif oldm[i] and f <= 5: kind = 1
    elif f >= 4.5: kind = 3 if not (midm[i] and f <= 6 and seed % 3) else 2
    elif st in ("commercial", "education", "civic", "medical", "entertainment") or A > 900: kind = 7
    elif midm[i] and f <= 4 and A > 110: kind = 1
    else: kind = 0
    if nm[0] in HANDMADE: kind = 8
    h = b["height"][i] if b["height"][i] and b["height"][i] > 2.5 else {0: 3.0, 1: 3.5, 2: 4.1, 3: 3.0, 4: 3.6, 5: 2.9, 6: 9, 7: 3.6, 8: 3.5}[kind] * max(1, f) + (.8 if kind in (1, 2, 7) else .4)
    if kind == 6: h = float(np.clip(math.sqrt(A) * .75, 5, 24)) if not b["height"][i] else b["height"][i]
    if nm[0] and kind in (6, 8): marks.append([nm[0], nm[1] or nm[0], round(float(C[i, 0]), 1), round(float(C[i, 1]), 1), kind, round(A)])
    stats[kind] += 1
    if kind == 8: h = 6
    col, rc = hexc(b["facade_color"][i]), hexc(b["roof_color"][i])
    if b["has_parts"][i] and kind not in (8, 6):
        js = [j for j in PT.query(g, "intersects") if PG[j].area > 8 and PG[j].intersection(g).area > .6 * PG[j].area and not parts["is_underground"][j]]
        if js and shapely.union_all([PG[j] for j in js]).area > .7 * A:
            for j in js:
                ph = parts["height"][j] or (parts["num_floors"][j] or f) * 3.3; emit(PG[j], ph, min(parts["min_height"][j] or 0, ph - .5), kind, hexc(parts["facade_color"][j]) if parts["facade_color"][j] else col, hexc(parts["roof_color"][j]) if parts["roof_color"][j] else rc, seed)
            continue
    emit(g, h, b["min_height"][i] or 0, kind, col, rc, seed)
print("kinds", stats, "records", len(recs))
TS = 200; TX, TZ = math.ceil((X1 - X0) / TS), math.ceil((Z1 - Z0) / TS)
tid = np.array([int((r[0][1] - Z0) // TS) * TX + int((r[0][0] - X0) // TS) for r in recs]); od = np.argsort(tid, kind="stable")
hd, vp = [], []
for k in od:
    c, w_, d_, a, h, mh, kind, col, rc, seed, P, fill = recs[k]
    hd.append(struct.pack("<iiHHhHHBBHBBiiH", round(c[0] * 10), round(c[1] * 10), min(65535, round(w_ * 10)), min(65535, round(d_ * 10)), round(a * 10000), max(0, min(65535, round(h * 10))), max(0, round(mh * 10)), kind, len(P), seed, round(fill * 200), 0, col, rc, 0))
    vp.append(np.clip(np.round((P - c) * 20), -32767, 32767).astype("<i2"))
cnt = np.bincount(tid, minlength=TX * TZ).astype("<u2")
save("buildings.bin", struct.pack("<iiii", len(recs), TX, TZ, TS), cnt, *hd, *vp)

# ---------- ground polygons ----------
gp = []   # (polygon, kind) 1 grass/park 2 wood 3 plaza 4 pitch 5 water 6 bare/construction 7 cemetery 8 pool
lu = read("land_use", ["subtype", "class", "names", "geometry"]); LG = geo(lu["geometry"])
for i, g in enumerate(LG):
    if not g.geom_type.endswith("Polygon"): continue
    k = {"park": 1, "horticulture": 1, "managed": 1, "golf": 1, "pedestrian": 3, "construction": 6, "cemetery": 7}.get(lu["subtype"][i]) or {"pitch": 4, "track": 4, "playground": 6, "theme_park": 1, "brownfield": 6, "farmland": 1, "plaza": 3, "zoo": 1}.get(lu["class"][i])
    if k: gp.append((g, k))
for i, g in enumerate(DG):
    if g.geom_type.endswith("Polygon"):
        k = {"forest": 2, "grass": 1, "shrub": 1, "wetland": 1, "rock": 6, "sand": 6}.get(ld["subtype"][i])
        if k: gp.append((g, k))
for i, g in enumerate(WG):
    if g.geom_type.endswith("Polygon") and wt["class"][i] in ("swimming_pool", "reflecting_pool", "fountain"): gp.append((g, 8))
gp.sort(key=lambda t: (t[1] in (3, 4, 6, 8), -t[0].area)); hd, vp = [], []; big = []
for g, k in gp:
    for p in shapely.get_parts(shapely.make_valid(shapely.simplify(g, .8))):
        if p.geom_type != "Polygon" or p.area < 12: continue
        big.append((p, k)); rings = [p.exterior, *[r for r in p.interiors if shapely.Polygon(r).area > 20]]
        P = [np.round(np.asarray(r.coords)[:-1] * 5).astype("<i4") for r in rings]
        hd.append(struct.pack("<BB", k, min(255, len(P))) + b"".join(struct.pack("<H", len(q)) for q in P[:255])); vp += P[:255]
save("ground.bin", struct.pack("<i", len(hd)), *hd, *vp)
W = []
for p, isr, l in waterpolys:
    rs = [np.asarray(r.coords)[:-1] for r in [p.exterior, *p.interiors]]
    o = []
    for q in rs:
        if isr: _, k = RT.query(q); lv = lev[k]
        else: lv = np.full(len(q), l)
        o.append([[round(float(x), 1), round(float(z), 1), round(float(y), 2)] for (x, z), y in zip(q, lv)])
    W.append(dict(r=isr, p=o))
json.dump(W, open(O + "water.json", "w"), separators=(",", ":"))

# ---------- trees ----------
RT_ = STRtree([shapely.LineString(e["P"]) for e in E]); RW = np.array([e["w"] / 2 for e in E]); BT = STRtree(BG)
tr = []
for i, g in enumerate(DG):
    if ld["class"][i] == "tree" and g.geom_type == "Point": tr.append((g.x, g.y, 0))
    elif ld["class"][i] == "tree_row" and g.geom_type.endswith("LineString"):
        tr += [(p.x, p.y, 0) for p in shapely.get_parts(shapely.line_interpolate_point(g, np.arange(2, g.length, 8.)))]
nosm = len(tr)
def scatter(g, per, kind, cap):
    n = int(min(cap, g.area / per)); x0, y0, x1, y1 = g.bounds
    if n < 1: return []
    m = int(n * min(8, (x1 - x0) * (y1 - y0) / g.area)) + 4; p = rng.uniform((x0, y0), (x1, y1), (m, 2)); p = p[shapely.contains_xy(g, p[:, 0], p[:, 1])][:n]
    return [(x, y, kind) for x, y in p]
core = shapely.Point(-800, -1200).buffer(5200)
for p, k in big:
    ctr = p.distance(shapely.Point(-300, -500)); den = 1 if ctr < 3500 else 2.2 if ctr < 7000 else 5
    if k == 2: tr += scatter(p, 95 * den, 1 if rng.random() < .55 else 2, 9000)
    elif k == 7: tr += scatter(p, 260 * den, 2, 1500)
    elif k == 1 and p.area < 4e5: tr += scatter(p, 230 * den, 0, 1500)
# The slopes over the town are real forest: plant wherever the satellite saw thick green in June
raw_ = os.environ.get("LAND_RAW", "/home/user/assets/land") + "/s2_jun_"; r2 = np.random.default_rng(5)
if os.path.exists(raw_ + "B08.npy"):
    nir, red = (np.load(raw_ + q + ".npy").astype("f4") for q in ("B08", "B04")); vi = (nir - red) / (nir + red + 1)
    p = r2.uniform((-3600, -1500), (900, 1900), (150000, 2)); E_, N_ = utm(p[:, 0], p[:, 1]); v = vi[np.clip(((4633500 - N_) / 10).astype(int), 0, 3099), np.clip(((E_ - 471000) / 10).astype(int), 0, 2699)]
    near = 1 - np.clip((np.hypot(p[:, 0] + 1500, p[:, 1] + 50) - 900) / 2200, 0, .8); keep = (v > .66) & (rl.at(p[:, 0], p[:, 1], rl.built) < .35) & (r2.random(len(p)) < near)
    tr += [(x, y, 2 if q < .3 else 1) for (x, y), q in zip(p[keep], r2.random(keep.sum()))]; print("slope forest", int(keep.sum()))
st0 = len(tr)
for e in E:
    if e["br"] or e["tu"] or not (2 <= e["c"] <= 5): continue
    ls = shapely.LineString(e["P"])
    if e["c"] == 5 and (rng.random() < .55 or not ls.intersects(core)): continue
    off = e["w"] / 2 + 1.3
    for side in (-1, 1):
        if rng.random() < .18: continue
        ds = np.arange(5 + rng.random() * 5, e["L"] - 5, 8.5 if e["c"] < 5 else 12)
        if not len(ds): continue
        a = shapely.get_coordinates(shapely.line_interpolate_point(ls, ds)); q = shapely.get_coordinates(shapely.line_interpolate_point(ls, ds + .5)); t = q - a; t /= np.hypot(*t.T)[:, None] + 1e-9
        p = a + np.stack([-t[:, 1], t[:, 0]], 1) * off * side; tr += [(x, y, 0) for x, y in p[rng.random(len(p)) < .8]]
TR = np.array(tr); P = shapely.points(TR[:, :2])
bad = np.zeros(len(TR), bool); q = BT.query(P, "dwithin", distance=1.2); bad[q[0]] = True
q = RT_.query(P, "dwithin", distance=8); dd_ = shapely.distance(P[q[0]], RT_.geometries[q[1]]); cl = np.array([e["c"] for e in E]); m = (dd_ < RW[q[1]] + .55) & (cl[q[1]] != 14); bad[q[0][m]] = True
wm = STRtree([p for p, *_ in waterpolys]); bad[wm.query(P, "intersects")[0]] = True
TR = TR[~bad]; TR = TR[(TR[:, 0] > X0 + 10) & (TR[:, 0] < X1 - 10) & (TR[:, 1] > Z0 + 10) & (TR[:, 1] < Z1 - 10)]
print("trees", nosm, st0, len(TR)); tt = ((TR[:, 1] - Z0) // TS * TX + (TR[:, 0] - X0) // TS).astype(int); o = np.argsort(tt, kind="stable"); TR = TR[o]
save("trees.bin", struct.pack("<i", len(TR)), np.bincount(tt, minlength=TX * TZ).astype("<u2"), np.round((TR[:, 0] - X0) * 2).astype("<u2"), np.round((TR[:, 1] - Z0) * 2).astype("<u2"), TR[:, 2].astype("u1"))

# ---------- points ----------
inf = read("infrastructure", ["subtype", "class", "names", "geometry"]); IG = geo(inf["geometry"]); pts = collections.defaultdict(list)
for i, g in enumerate(IG):
    c = inf["class"][i]
    if g.geom_type == "Point" and c in ("crossing", "traffic_signals", "bench", "bus_stop", "waste_basket", "waste_disposal", "drinking_water", "subway_station", "artwork", "bollard", "bicycle_parking", "fountain"):
        e = [round(g.x, 1), round(g.y, 1)]
        if c in ("bus_stop", "subway_station"): e.append(nid(inf["names"][i]))
        pts[c].append(e)
pl = read("place", ["names", "basic_category", "confidence", "geometry"]); LGp = geo(pl["geometry"]); shops = []
TRADE = dict(restaurant=1, casual_eatery=1, bar=2, cafe=3, personal_or_beauty_service=4, fashion_and_apparel_store=5, hotel=6, lodging=6, hardware_home_and_garden_store=7, food_and_beverage_store=8, dental_clinic=9, hospital=9, flowers_and_gifts_store=10, electronics_store=11, financial_service=12, shopping=5, pharmacy=13, bakery=14, grocery_store=8, convenience_store=8, automotive_service=15)
for c, g, q in zip(pl["basic_category"], LGp, pl["confidence"]):
    t = TRADE.get(c)
    if t and (q or 0) > .4: shops.append((round(g.x * 1), round(g.y * 1), t))
json.dump(dict(names=NM, points=pts, shops=sorted(set(shops)), marks=marks, river=[[round(float(x)), round(float(z)), round(float(l), 1)] for (x, z), l in zip(RP, lev)]), open(O + "city.json", "w"), ensure_ascii=False, separators=(",", ":"))
print({k: len(v) for k, v in pts.items()}, "shops", len(shops), len(marks))

# ---------- picture of the city from above ----------
import pickle; pickle.dump(dict(H=H, E=E, big=big, waterpolys=waterpolys, use=[(lu["subtype"][i], lu["class"][i], g) for i, g in enumerate(LG)], land=[(ld["subtype"][i], ld["class"][i], g) for i, g in enumerate(DG)], houses=BG, grid=(X0, Z0, CELL, NX, NZ), LON0=LON0, LAT0=LAT0, KX=KX, KZ=KZ), open(D + "land_ctx.pkl", "wb"))
# a fresh process, so this one's memory is free again
sys.stdout.flush(); f = os.path.join(os.path.dirname(os.path.abspath(__file__)), "land_above.py"); os.execv(sys.executable, [sys.executable, f])
