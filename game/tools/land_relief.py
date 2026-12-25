"""The relief: bare ground out of a radar height model, with cliffs, gorges, level streets and river banks put back.
Everything works on the 10 m grid that the game loads; heights in metres."""
import math, numpy as np, shapely
from PIL import Image, ImageDraw
from scipy import ndimage, sparse
from scipy.spatial import cKDTree

LON0, LAT0 = 44.8015, 41.6934; KX, KZ = 111320 * math.cos(math.radians(LAT0)), 111060.0
def utm(x, z):
    """Our metres to UTM zone 38 north."""
    a, f = 6378137.0, 1 / 298.257223563; n = f / (2 - f); A = a / (1 + n) * (1 + n * n / 4 + n ** 4 / 64); al = (n / 2 - 2 * n * n / 3 + 5 * n ** 3 / 16, 13 * n * n / 48 - 3 * n ** 3 / 5, 61 * n ** 3 / 240)
    lon = np.radians(LON0 + x / KX - 45); lat = np.radians(LAT0 - z / KZ); c = 2 * math.sqrt(n) / (1 + n); t = np.sinh(np.arctanh(np.sin(lat)) - c * np.arctanh(c * np.sin(lat))); xi = np.arctan2(t, np.cos(lon)); et = np.arctanh(np.sin(lon) / np.sqrt(1 + t * t))
    E, N = et.copy(), xi.copy()
    for j, q in enumerate(al, 1): E += q * np.cos(2 * j * xi) * np.sinh(2 * j * et); N += q * np.sin(2 * j * xi) * np.cosh(2 * j * et)
    return 5e5 + .9996 * A * E, .9996 * A * N

class Relief:
    def __init__(s, X0, Z0, C, NX, NZ, mos, PY, PX):
        s.X0, s.Z0, s.C, s.NX, s.NZ = X0, Z0, C, NX, NZ
        s.raw = ndimage.map_coordinates(ndimage.gaussian_filter(ndimage.median_filter(mos, 3), .6), [PY, PX], order=2, mode="nearest").astype("f4")
        s.H = s.raw.copy()
    def at(s, x, z, G=None):
        return ndimage.map_coordinates(s.H if G is None else G, [(np.asarray(z) - s.Z0) / s.C, (np.asarray(x) - s.X0) / s.C], order=1, mode="nearest")
    def mask(s, polys, k=1):
        """Share of each cell covered by the polygons (drawn k times finer)."""
        im = Image.new("L", (s.NX * k, s.NZ * k)); d = ImageDraw.Draw(im); c = s.C / k; f = lambda r: [((x - s.X0) / c + (k - 1) / 2, (z - s.Z0) / c + (k - 1) / 2) for x, z in r.coords]
        for g in polys:
            for p in shapely.get_parts(g):
                if p.geom_type != "Polygon" or p.is_empty: continue
                d.polygon(f(p.exterior), fill=1)
                for h in p.interiors: d.polygon(f(h), fill=0)
        a = np.asarray(im).astype("f4"); return a.reshape(s.NZ, k, s.NX, k).mean((1, 3)) if k > 1 else a
    def ring(s, x, z, r):
        """Cells within r of points: rows, columns, nearest point, distance."""
        m = np.zeros((s.NZ, s.NX), bool); i = np.round((x - s.X0) / s.C).astype(int); j = np.round((z - s.Z0) / s.C).astype(int); ok = (i >= 0) & (j >= 0) & (i < s.NX) & (j < s.NZ); m[j[ok], i[ok]] = True
        n = int(r / s.C) + 1; J, I = np.nonzero(ndimage.binary_dilation(m, ndimage.generate_binary_structure(2, 2), iterations=n))
        d, k = cKDTree(np.c_[x, z]).query(np.c_[s.X0 + I * s.C, s.Z0 + J * s.C], distance_upper_bound=r); q = np.isfinite(d); return J[q], I[q], k[q], d[q]

    def bare(s, houses, woods):
        """Radar sees roofs and treetops. Where houses stand close, trust the gaps between them; on open slopes keep every fold."""
        b = s.mask(houses, 2); w = np.clip(1 - b * 1.6, .03, 1) * (1 - .5 * s.mask(woods)); built = np.clip(ndimage.gaussian_filter(b, 3.5) / .16, 0, 1)
        base = ndimage.gaussian_filter(s.H, 9); r = s.H - base; g = lambda q, k: ndimage.gaussian_filter(q * w, k) / ndimage.gaussian_filter(w, k)
        town = g(r, 3.2)
        for k in (3.2, 2.2): town = town + g(r - town, k)          # smoothing flattens short steep streets by a tenth: give back what it took
        town = base + town; open_ = base + g(r, .75); s.H = open_ + (town - open_) * built; s.built = built

    def cliffs(s, lines):
        """Map cliffs have their low side on the right. Gather each fall, smeared over 60 m by the radar, into about 8 m."""
        X, Z, U, V, K = [], [], [], [], []
        for n, g in enumerate(lines):
            L = g.length
            if L < 12: continue
            t = np.arange(0, L, 4.); a = shapely.get_coordinates(shapely.line_interpolate_point(g, t)); b = shapely.get_coordinates(shapely.line_interpolate_point(g, np.minimum(L, t + 6))); c = shapely.get_coordinates(shapely.line_interpolate_point(g, np.maximum(0, t - 6))); d = b - c; d /= np.hypot(*d.T)[:, None] + 1e-9
            X += [a[:, 0]]; Z += [a[:, 1]]; U += [-d[:, 1]]; V += [d[:, 0]]; K += [np.full(len(t), n)]
        X, Z, U, V, K = map(np.concatenate, (X, Z, U, V, K)); hi = np.max([s.at(X - U * q, Z - V * q) for q in (8, 16, 24)], 0); lo = np.min([s.at(X + U * q, Z + V * q) for q in (8, 16, 24)], 0)
        o = np.maximum(0, 5 - (hi - lo)) / 2; hi += o; lo -= o
        for n in np.unique(K):
            q = K == n
            if q.sum() > 3: hi[q] = ndimage.gaussian_filter1d(hi[q], 3); lo[q] = ndimage.gaussian_filter1d(lo[q], 3)
        J, I, k, d = s.ring(X, Z, 26); x = s.X0 + I * s.C - X[k]; z = s.Z0 + J * s.C - Z[k]; e = x * U[k] + z * V[k]; f = np.clip((e + 1) / 9, 0, 1); f = f * f * (3 - 2 * f); w = np.clip((26 - d) / 12, 0, 1)
        t = hi[k] + (lo[k] - hi[k]) * f; s.H[J, I] += (t - s.H[J, I]) * w; print("cliffs", len(lines), "mean fall", (hi - lo).mean().round(1), "largest", (hi - lo).max().round(1))

    def gorges(s, lines, falls):
        """Streams run downhill in a notch; a named fall is a real step in the bed. lines: (line, wall slope, how much deeper than the radar says)."""
        out = []
        for g, k, deep in lines:
            if g.length < 30: continue
            t = np.arange(0, g.length, 6.); a = shapely.get_coordinates(shapely.line_interpolate_point(g, t)); r = np.min([s.at(a[:, 0] + dx, a[:, 1] + dz) for dx in (-12, 0, 12) for dz in (-12, 0, 12)], 0)
            bed = np.minimum.accumulate(ndimage.gaussian_filter1d(r, 2)); bed = ndimage.gaussian_filter1d(bed, 3) - 1.2 - deep * np.clip(np.minimum(t, g.length - t) / 60, 0, 1)
            for x, z, fall in falls:
                d = np.hypot(a[:, 0] - x, a[:, 1] - z); i = int(d.argmin())
                if d[i] < 9 and 2 < i < len(t) - 3: up = bed[max(0, i - 3)]; bed[i + 1:] = np.minimum(bed[i + 1:], up - fall); bed[max(0, i - 25):i + 1] = np.maximum(bed[max(0, i - 25):i + 1], up - .02 * np.arange(min(i, 25) + 1)); out.append((x, z, up, bed[i + 1]))
            J, I, q, d = s.ring(a[:, 0], a[:, 1], 40); s.H[J, I] = np.minimum(s.H[J, I], bed[q] + np.maximum(0, d - 3) * k + np.maximum(0, d - 22) ** 2 * .15)
        return out

    def level(s, E, base):
        """The land follows the streets (heights e["Y"] from slopes_grade.py), level from kerb to kerb. Houses get a nearly flat floor."""
        C, NX, NZ = s.C, s.NX, s.NZ; spans = []; ends = {n for e in E if e["br"] or e.get("un") for n in (e["a"], e["b"])}
        for e in E:
            if e["br"] or e["tu"] or e.get("un") or "Y" not in e: continue
            a = shapely.get_coordinates(shapely.line_interpolate_point(shapely.LineString(e["P"]), np.linspace(0, 1, len(e["Y"])), normalized=True)); spans.append((a, e))
        # rows on the grid: points across every street should have the height of its middle line
        X, Z, T, W = [], [], [], []
        for a, e in spans:
            Y = e["Y"]; k = max(1, round(e["L"] / 5)); f = np.linspace(0, len(Y) - 1, k + 1); i = np.minimum(f.astype(int), len(Y) - 2); f = f - i; hh = Y[i] * (1 - f) + Y[i + 1] * f; p = a[i] * (1 - f)[:, None] + a[i + 1] * f[:, None]; d = a[i + 1] - a[i]; d = d / (np.hypot(*d.T)[:, None] + 1e-9)
            o = e["w"] / 2 + (3.4 if e["c"] < 6 else 1.6 if e["c"] < 10 else .6); w = 1. if e["c"] < 6 or e["c"] == 15 else .7 if e["c"] < 8 else .4 if e["c"] < 10 else .12
            for c in (-1, -.5, 0, .5, 1) if o > 7 else (-1, 0, 1): X.append(p[:, 0] - d[:, 1] * o * c); Z.append(p[:, 1] + d[:, 0] * o * c); T.append(hh); ww = np.full(k + 1, w); t = np.linspace(0, e["L"], k + 1); ww[((t < 9) & (e["a"] in ends)) | ((t > e["L"] - 9) & (e["b"] in ends))] = 6.; W.append(ww)
        X, Z, T, W = map(np.concatenate, (X, Z, T, W)); G = s.weights(X, Z); rows = [sparse.diags(W) @ G]; rhs = [W * (T - G @ s.H.ravel())]
        # houses: the corners agree with their mean
        if len(base):
            Q = np.array(base); B = [s.weights(Q[:, i, 0], Q[:, i, 1]) for i in range(4)]; mean = (B[0] + B[1] + B[2] + B[3]) * .25
            for b in B: q = (b - mean) * .4; rows.append(q); rhs.append(-(q @ s.H.ravel()))
        A = sparse.vstack(rows).tocsr(); b = np.concatenate(rhs); N = NX * NZ
        e = np.ones(N); r = e.copy(); r[NX - 1::NX] = 0; dx = sparse.diags([-r, r[:-1]], [0, 1], (N, N)); dz = sparse.diags([-e, e[:N - NX]], [0, NX], (N, N)).tolil(copy=False).tocsr()[:N - NX]
        M = (A.T @ A + .12 * (dx.T @ dx) + .12 * (dz.T @ dz) + .006 * sparse.identity(N)).tocsr(); d = cg(M, A.T @ b, np.zeros(N), 160).reshape(NZ, NX); s.H = s.H + d
        t = np.abs(s.weights(X, Z) @ s.H.ravel() - T)[W > .6]; print("streets levelled: ground moved", np.abs(d).mean().round(2), "error across a street: mean", t.mean().round(3), "p99", np.percentile(t, 99).round(2))
    def weights(s, x, z):
        """Rows that read the grid at points, with the same split of a cell into two triangles as W.h in world.js."""
        u = np.clip((x - s.X0) / s.C, 0, s.NX - 1.001); v = np.clip((z - s.Z0) / s.C, 0, s.NZ - 1.001); i, j = u.astype(int), v.astype(int); u, v = u - i, v - j; k = j * s.NX + i; a = u + v < 1; n = len(x); r = np.arange(n)
        c0 = np.where(a, k, k + s.NX + 1); w0 = np.where(a, 1 - u - v, u + v - 1); w1 = np.where(a, u, 1 - v); w2 = np.where(a, v, 1 - u)
        return sparse.csr_matrix((np.r_[w0, w1, w2], (np.r_[r, r, r], np.r_[c0, k + 1, k + s.NX])), (n, s.NX * s.NZ))

    def river(s, polys, RP, lev, wall):
        """Bank height reaches about 20 m into the river (the game cuts the land along the bank line and puts a wall there); beyond lies the bed."""
        m = s.mask(polys) > .5; J, I = np.nonzero(ndimage.binary_dilation(m, iterations=6)); _, k = cKDTree(RP).query(np.c_[s.X0 + I * s.C, s.Z0 + J * s.C]); L = np.zeros_like(s.H); L[J, I] = lev[k]; w = np.zeros_like(s.H); w[J, I] = wall[k]
        d, (a, b) = ndimage.distance_transform_edt(m, return_indices=True); s.riverlev = L; near = np.zeros_like(m); near[J, I] = True; near &= ~m
        s.floor = np.where(near, L + 1.6 + 2.9 * w, -999.); s.H[near] = np.maximum(s.H[near], s.floor[near]); low = m & (L > 0); ext = s.H[a, b]
        bank = low & (d <= 2.3); s.H[bank] = np.maximum(ext[bank], L[bank] + 1.4); s.H[low & (d > 2.3)] = L[low & (d > 2.3)] - 3.5; return m
    def lake(s, p, l):
        m = s.mask([p]) > .5
        if not m.any(): return
        J, I = np.nonzero(m); a, b, c, d = max(0, J.min() - 8), J.max() + 9, max(0, I.min() - 8), I.max() + 9; m = m[a:b, c:d]; h = s.H[a:b, c:d]; i = ndimage.distance_transform_edt(m); o = ndimage.distance_transform_edt(~m)
        h[m] = np.minimum(h[m], l - .5 - np.minimum(6, i[m] * .5)); q = (~m) & (o < 7); h[q] = np.maximum(h[q], l + .25 + .1 * o[q])

def cg(M, b, x, n):
    """Conjugate gradients with the diagonal as a guess of the inverse."""
    M = M.tocsr(); q = 1 / M.diagonal(); r = b - M @ x; z = q * r; p = z.copy(); rz = r @ z; e = rz
    for _ in range(n):
        y = M @ p; a = rz / (p @ y); x = x + a * p; r -= a * y; z = q * r; t = r @ z
        if t < e * 1e-10: break
        p = z + t / rz * p; rz = t
    return x
