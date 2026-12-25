# Packs the street's surfaces: python3 tools/road_tex.py <raw folder with x/ (ambientCG 1K-JPG) and ph/ (Poly Haven 1k)>
# road-l.jpg: 4x3 sheets of brightness over its own mean (sqrt(L/mean)/2); road-n.jpg: slope x, slope y, place on the layer's own colour axis.
# road.json: per layer mean colour and colour axis (linear). road-a.webp / road-an.jpg: decals (covers, grates, leaves, cracks, arrows).
import sys, os, json, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
R = sys.argv[1]; O = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../site/tex/"); S = 1024; rng = np.random.default_rng(7)
def im(p, mode="RGB", s=S): return np.asarray(Image.open(os.path.join(R, p)).convert(mode).resize((s, s), Image.LANCZOS), np.float32) / 255
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
def cg(n): return im(f"x/{n}/{n}_1K-JPG_Color.jpg"), im(f"x/{n}/{n}_1K-JPG_NormalGL.jpg"), (im(f"x/{n}/{n}_1K-JPG_AmbientOcclusion.jpg", "L") if os.path.exists(f"{R}/x/{n}/{n}_1K-JPG_AmbientOcclusion.jpg") else None)
def ph(n): return im(f"ph/{n}_Diffuse.jpg"), im(f"ph/{n}_nor_gl.jpg"), None
# name, source, flattening of large blotches (0..1), pull of the mean colour to a target (or None)
LAY = [("fresh", cg("Asphalt015"), 1, (.105, .108, .114)), ("worn", cg("Asphalt031"), .8, (.185, .183, .178)), ("cracked", ph("asphalt_02"), .5, (.15, .15, .148)), ("tiles", ph("concrete_pavement_02"), .4, (.33, .315, .295)),
       ("basalt", ph("granite_tile"), .5, (.17, .175, .18)), ("broken", ph("cracked_concrete"), .6, (.30, .285, .265)), ("cobble", ph("cobblestone_floor_08"), .5, (.235, .222, .205)), ("block", ph("concrete_tiles_02"), .5, (.26, .245, .23)),
       ("granite", cg("Granite002A"), 1, (.36, .35, .335)), ("grass", cg("Grass004"), .8, (.105, .135, .038)), ("soil", ph("gravel_ground_01"), .7, (.25, .205, .15)), ("gravel", ph("floor_pebbles_01"), .8, (.30, .275, .235))]
L = Image.new("L", (4 * S, 3 * S)); N = Image.new("RGB", (4 * S, 3 * S)); meta = []
for i, (n, (c, nm, ao), flat, want) in enumerate(LAY):
    c = lin(c); y = c @ [.2126, .7152, .0722]; low = nd.gaussian_filter(y, 110, mode="wrap"); y2 = y * (y.mean() / low) ** flat
    if ao is not None: y2 = y2 * ao ** .8
    if n == "granite": y2 = y2.mean() + (y2 - y2.mean()) * .45
    if n == "grass": y2 = y2.mean() + (y2 - y2.mean()) * 1.25
    y2 = np.clip(y2, 1e-4, None); rel = y2 / y2.mean()
    ch = c / np.maximum(y, .004)[..., None]; ch = np.clip(ch, 0, 4); mch = ch.reshape(-1, 3).mean(0); d = (ch - mch).reshape(-1, 3); w, v = np.linalg.eigh(np.cov(d[::7].T)); ax = v[:, 2]; t = d @ ax; sd = t.std(); t = np.clip(t / (3 * sd), -1, 1).reshape(S, S)
    col = np.array(want) * (.35 * mch / (mch @ [.2126, .7152, .0722]) * (np.array(want) @ [.2126, .7152, .0722]) / np.array(want) + .65)
    meta.append(dict(n=n, c=[round(float(x), 4) for x in col], a=[round(float(x), 4) for x in ax * 3 * sd * (np.array(want) @ [.2126, .7152, .0722])]))
    at = (i % 4 * S, i // 4 * S); L.paste(Image.fromarray((np.clip(np.sqrt(rel) / 2, 0, 1) * 255).astype(np.uint8)), at)
    N.paste(Image.fromarray((np.dstack([nm[..., 0], nm[..., 1], t * .5 + .5]).clip(0, 1) * 255).astype(np.uint8)), at); print(n, meta[-1], round(float(rel.std()), 3))
L.save(O + "road-l.jpg", quality=80, optimize=True); N.save(O + "road-n.jpg", quality=75, subsampling=0, optimize=True)

# ---- decals. 2048 x 2048, cells named with their place (x, y, w, h) in pixels
A = np.zeros((2048, 2048, 4), np.float32); H = np.zeros((2048, 2048), np.float32); B = np.zeros((2048, 2048, 2), np.float32); cells = {}
def noise(h, w, s, seed=0): r = np.random.default_rng(seed).standard_normal((h, w)); g = nd.gaussian_filter(r, s, mode="wrap"); return (g - g.min()) / (g.max() - g.min())
def put(name, x, y, rgba, h=None, nm=None):
    a, b = rgba.shape[:2]; A[y:y + a, x:x + b] = rgba; cells[name] = [x, y, b, a]
    if h is not None: gy, gx = np.gradient(h); B[y:y + a, x:x + b] = np.dstack([-gx, gy])
    if nm is not None: B[y:y + a, x:x + b] = nm
yy, xx = np.mgrid[0:512, 0:512]; X = (xx - 255.5) / 256; Y = (yy - 255.5) / 256; rr = np.hypot(X, Y); th = np.arctan2(Y, X)
iron = lin(im("x/ManholeCover009/ManholeCover009_1K-JPG_Color.jpg", s=512)); rust = noise(512, 512, 14, 3)[..., None] * .7 + noise(512, 512, 2, 4)[..., None] * .3
metal = np.array([.05, .049, .048]) * (1 - rust) * 1.5 + np.array([.09, .055, .036]) * rust * 1.1
def cover(name, x, y, h, ring=.86, worn=.35):
    edge = 1 - nd.gaussian_filter(((rr > ring - .012) & (rr < ring + .012)).astype(np.float32), 1.4) * 1.5; hh = nd.gaussian_filter(h, 1.2); ao = np.clip(.35 + .9 * hh, .3, 1.15); top = np.clip(hh - .75, 0, 1) * 4
    c = metal * ao[..., None] * np.clip(edge, .15, 1)[..., None]; c = c + np.array([.16, .155, .15]) * (top * worn * (.4 + .6 * noise(512, 512, 5, 9)))[..., None]
    a = np.clip((.985 - rr) * 60, 0, 1); put(name, x, y, np.dstack([np.clip(srgb(c), 0, 1), a]), hh * 9)
f = 22  # waffle of raised squares
h1 = np.where(rr < .84, ((np.abs((X * f + 100) % 2 - 1) < .62) & (np.abs((Y * f + 100) % 2 - 1) < .62)).astype(np.float32) * .9 + .1, .95); h1 = np.where((rr > .84) & (rr < .875), 0, h1); h1 = np.where((np.abs(np.abs(X) - .55) < .06) & (np.abs(Y) < .025), 0, h1); cover("cover1", 0, 0, h1)
h2 = np.where(rr < .84, (np.abs((rr * 14) % 2 - 1) < .55) * .9 + .1, .95); h2 = np.where((np.abs(np.sin(th * 6)) < .06 / np.maximum(rr, .05) * .5) & (rr < .84), 1, h2); h2 = np.where((rr > .84) & (rr < .875), 0, h2); h2 = np.where(rr < .12, 1, h2); cover("cover2", 512, 0, h2)
# a scan with a concrete heart, and a rusty one with its casting marks smoothed away
for n, x, src in (("cover3", 1024, "ManholeCover003"), ("cover4", 1536, "ManholeCover005")):
    p = f"x/{src}/{src}_1K-JPG_"; c = lin(im(p + "Color.jpg", s=512)); g = c @ [.2126, .7152, .0722]; c = g[..., None] * .6 * np.array([1, .93, .86]) * .75 + c * .25; nm = im(p + "NormalGL.jpg", s=512); put(n, x, 0, np.dstack([srgb(c), im(p + "Opacity.jpg", "L", 512)]), nm=(nm[..., :2] - .5) * 3)
# drain grate 512 x 320
gh = np.ones((320, 512), np.float32); u, v = np.meshgrid(np.linspace(-1, 1, 512), np.linspace(-1, 1, 320)); bars = (np.abs((u * 8.5 + 100.5) % 1 - .5) < .27) & (np.abs(v) < .78) & (np.abs(u) < .9) & (np.abs(v) > .05); gh[bars] = 0; gh = nd.gaussian_filter(gh, 1.1)
c = metal[:320] * (.1 + .95 * gh)[..., None] + np.array([.1, .1, .1]) * (np.clip(gh - .8, 0, 1) * 2 * noise(320, 512, 6, 5))[..., None]; put("drain", 0, 512, np.dstack([np.clip(srgb(c), 0, 1), np.ones((320, 512))]), gh * 10)
# leaves: plane and hornbeam, turned to autumn, strewn
def leafset(n, boxes):
    c = Image.open(f"{R}/x/{n}/{n}_1K-JPG_Color.jpg").convert("RGB"); o = Image.open(f"{R}/x/{n}/{n}_1K-JPG_Opacity.jpg").convert("L"); c.putalpha(o); return [c.crop(b) for b in boxes]
leaves = leafset("LeafSet010", [(60, 30, 480, 480), (570, 30, 930, 480), (60, 500, 480, 1000), (600, 500, 930, 1000)]) + leafset("LeafSet014", [(70, 30, 330, 500), (400, 20, 700, 500), (740, 30, 1000, 500)])
TINT = [(.55, .36, .07), (.62, .45, .10), (.42, .2, .06), (.3, .17, .08), (.5, .27, .05), (.24, .15, .09), (.6, .5, .2)]
def strew(w, h, pts, seed):
    r = np.random.default_rng(seed); out = Image.new("RGBA", (w, h)); sh = Image.new("L", (w, h))
    for x, y, s in pts:
        l = leaves[r.integers(len(leaves))]; k = s / max(l.size); l = l.resize((max(3, int(l.width * k)), max(3, int(l.height * k * r.uniform(.55, 1)))), Image.LANCZOS).rotate(r.uniform(0, 360), expand=True, resample=Image.BICUBIC)
        a = np.asarray(l, np.float32) / 255; g = lin(a[..., :3]) @ [.2126, .7152, .0722]; m = g[a[..., 3] > .5].mean() if (a[..., 3] > .5).any() else 1; c = np.array(TINT[r.integers(len(TINT))]) * r.uniform(.6, 1.15); q = np.clip(srgb(c * (g / m)[..., None]), 0, 1); l = Image.fromarray((np.dstack([q, a[..., 3]]) * 255).astype(np.uint8)); p = (int(x - l.width / 2), int(y - l.height / 2))
        sh.paste(170, (p[0] + 2, p[1] + 3), l.getchannel("A")); out.alpha_composite(Image.new("RGBA", l.size), (max(0, p[0]), max(0, p[1]))) if False else None; t = Image.new("RGBA", (w, h)); t.paste(l, p); out = Image.alpha_composite(out, t)
    s = Image.fromarray(np.zeros((h, w, 3), np.uint8)).convert("RGBA"); s.putalpha(sh.filter(ImageFilter.GaussianBlur(2.5))); return np.asarray(Image.alpha_composite(s, out), np.float32) / 255
def strip(n, seed): r = np.random.default_rng(seed); return [(r.uniform(40, 984), 292 - abs(r.normal(0, 1)) * 85, r.uniform(38, 66)) for _ in range(n)]
put("leaf1", 512, 512, strew(1024, 320, strip(120, 1), 1)); put("leaf2", 0, 832, strew(1024, 320, strip(48, 2), 2))
r = np.random.default_rng(5); put("leaf3", 1536, 512, strew(512, 512, [(256 + r.normal(0, 95), 256 + r.normal(0, 95), r.uniform(34, 60)) for _ in range(34)], 3))
# crocodile cracks fading out at the rim, 512
o = 1 - im("x/Asphalt012/Asphalt012_1K-JPG_Opacity.jpg", "L", 512); rim = np.clip((.95 - rr - noise(512, 512, 30, 8) * .5) * 4, 0, 1); a = np.clip(nd.gaussian_filter(o, .8) * 1.6, 0, 1) * rim; put("croc", 1024, 832, np.dstack([np.full((512, 512, 3), .13), np.maximum(a * .9, rim * .16)]), -nd.gaussian_filter(o, 1.2) * rim * 6)
# oil 512
n1 = noise(512, 512, 26, 11); n2 = noise(512, 512, 5, 12); a = np.clip((.8 - rr) * 1.6 + (n1 - .5) * 1.5, 0, 1) ** 1.5 * (.55 + .45 * n2); put("oil", 1536, 1024, np.dstack([np.full((512, 512, 3), .07), a * .62]))
# tar seam: poured line with ragged sides, 1024 x 64, runs on
t = np.arange(1024) / 1024 * 2 * np.pi; mid = 32 + 7 * np.sin(2 * t + 1) + 5 * np.sin(5 * t) + 3 * np.sin(11 * t + 2); wd = 7 + 2.2 * np.sin(7 * t + 1) + 1.6 * np.sin(17 * t); yv = np.arange(64)[:, None]; a = np.clip((wd - np.abs(yv - mid)) * .6, 0, 1); put("tar", 0, 1152, np.dstack([np.full((64, 1024, 3), .12), a * .92]), a * 3)
# painted signs in white: arrows, bicycle, A for buses, and a plain block for lines
def shape(name, x, y, w, h, fn):
    k = 4; i = Image.new("L", (w * k, h * k)); d = ImageDraw.Draw(i); fn(d, lambda *p: [(a * w * k, b * h * k) for a, b in p], w * k, h * k); a = np.asarray(i.resize((w, h), Image.LANCZOS), np.float32) / 255; put(name, x, y, np.dstack([np.ones((h, w, 3)), a]))
def straight(d, P, w, h): d.polygon(P((.5, .02), (.78, .36), (.58, .36), (.58, .98), (.42, .98), (.42, .36), (.22, .36)), fill=255)
def left(d, P, w, h): d.polygon(P((.58, .98), (.74, .98), (.74, .38), (.42, .22), (.42, .08), (.04, .26), (.42, .5), (.42, .36), (.58, .46)), fill=255)
def right(d, P, w, h): d.polygon(P((.42, .98), (.26, .98), (.26, .38), (.58, .22), (.58, .08), (.96, .26), (.58, .5), (.58, .36), (.42, .46)), fill=255)
def sright(d, P, w, h): straight(d, lambda *p: P(*[(a - .16, b) for a, b in p]), w, h); d.polygon(P((.42, .84), (.42, .72), (.70, .56), (.70, .44), (.98, .6), (.70, .8), (.70, .68)), fill=255)
def bike(d, P, w, h):
    W = int(w * .035)
    for cx in (.24, .76): d.ellipse([cx * w - .2 * w, .66 * h - .2 * w, cx * w + .2 * w, .66 * h + .2 * w], outline=255, width=W)
    for q in [((.24, .66), (.38, .42), (.66, .42), (.76, .66)), ((.38, .42), (.5, .66), (.24, .66)), ((.5, .66), (.66, .42), (.62, .3), (.74, .3)), ((.38, .42), (.35, .34)), ((.28, .34), (.43, .34))]: d.line(P(*q), fill=255, width=W, joint="curve")
def bus(d, P, w, h): d.line(P((.12, .97), (.5, .04), (.88, .97)), fill=255, width=int(w * .15), joint="curve"); d.line(P((.26, .68), (.74, .68)), fill=255, width=int(w * .13))
for i, (n, fn) in enumerate((("straight", straight), ("left", left), ("right", right), ("sright", sright), ("bus", bus))): shape(n, i * 200, 1344, 192, 704, fn)
shape("bike", 1024, 1352, 384, 384, bike); put("solid", 1440, 1552, np.ones((64, 64, 4))); put("dot", 1520, 1552, np.dstack([np.ones((64, 64, 3)), np.ones((64, 64))]))
# tactile slab, 256: raised domes
g = np.zeros((256, 256), np.float32); q = np.mgrid[0:256, 0:256]; g = np.clip(1 - np.hypot((q[0] + .5) % 42.667 - 21.333, (q[1] + .5) % 42.667 - 21.333) / 13, 0, 1) ** .5; j = np.minimum(np.minimum(q[0], 255 - q[0]), np.minimum(q[1], 255 - q[1])) < 3; c = lin(np.array([.79, .66, .33])) * (.72 + .4 * g + .3 * noise(256, 256, 8, 3))[..., None]; c[j] *= .35; put("tact", 1440, 1640, np.dstack([srgb(c).clip(0, 1), np.ones((256, 256))]), g * 7)
# bleed colour outward so that mips stay clean
a = A[..., 3]; idx = nd.distance_transform_edt(a < .02, return_distances=False, return_indices=True); rgb = A[..., :3][idx[0], idx[1]]; A[..., :3] = rgb
Image.fromarray((A.clip(0, 1) * 255).astype(np.uint8), "RGBA").save(O + "road-a.webp", quality=84, method=6, exact=True)
B = np.clip(B * .5 + .5, 0, 1); Image.fromarray((np.dstack([B, np.full(B.shape[:2], 1.)]) * 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(O + "road-an.jpg", quality=84, subsampling=0)
json.dump(dict(layers=meta, cells=cells), open(O + "road.json", "w"), separators=(",", ":"))
for f in ("road-l.jpg", "road-n.jpg", "road-a.webp", "road-an.jpg", "road.json"): print(f, os.path.getsize(O + f) // 1024, "KB")
