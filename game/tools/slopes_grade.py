"""Height along every street, bridge and underpass, solved together as one net.
Streets keep the hills and only lose their jitter. Where one passes over another there must be room between them: the upper one climbs on long
ramps, the lower one dips a little. Ramps that leave the land become part of the bridge (flag br), deep approaches to a tunnel an open cut (flag un)."""
import math, numpy as np, shapely, shapely.ops, collections, heapq
from shapely import STRtree
from scipy import sparse
from scipy.spatial import cKDTree
from scipy.sparse.linalg import splu
from land_relief import cg

GRADE = lambda c: 0 <= c <= 9 or c in (11, 13, 15)
STEEP = {14: .62, 15: .03, 16: .6}                       # steepest allowed on ramps: steps, rails, funicular; roads below
steep = lambda c: STEEP.get(c, .062 if c < 5 else .085 if c < 9 else .12)
layer = lambda e: e["lv"] if not e["br"] or e["lv"] > 0 else .5
struct = lambda e: e["br"] or e.get("un")

def room(over, under):
    """From road to road: free height plus the depth of the deck."""
    f = 5.2 if under["c"] < 8 else 4.2 if under["c"] == 8 else 6.4 if under["c"] == 15 else 2.7
    return f + (1.0 if over["c"] < 9 or over["c"] == 15 else .5)

nm = lambda e: str(e["n"]); VERBOSE = False
def profiles(E, nodes, at, dry):
    """Sets e["Y"], heights at even steps along e. May split and re-flag edges in place. at(x, z) = the bare land, dry(x, z) = the lowest a quay may lie."""
    use = [e for e in E if not e["tu"] and (GRADE(e["c"]) or struct(e))]
    # stairs that climb to a footbridge belong to it
    foot = {n for e in E if e["br"] and e["c"] >= 9 and e["c"] != 15 for n in (e["a"], e["b"])}
    for e in E:
        if e["c"] == 14 and not e["br"] and not e["tu"] and (e["a"] in foot or e["b"] in foot): e["st"] = 1; use.append(e)
    node = {}; pts = []; n = 0; S = []
    for e in use:
        k = max(1, round(e["L"] / (4 if struct(e) else 8))); ls = shapely.LineString(e["P"]); a = shapely.get_coordinates(shapely.line_interpolate_point(ls, np.linspace(0, 1, k + 1), normalized=True)); ids = np.zeros(k + 1, int)
        for i, nd in [(0, e["a"]), *[(i, None) for i in range(1, k)], (k, e["b"])]:
            if nd is None or nd not in node: ids[i] = n; pts.append(a[i]); n += 1
            if nd is not None: ids[i] = node.setdefault(nd, ids[i])
        S.append((ids, e["L"] / k)); e["ids"], e["dl"] = S[-1]
    P = np.array(pts); land = at(P[:, 0], P[:, 1]); at_node = collections.defaultdict(list)
    for e in use: at_node[e["a"]].append((e, 0)); at_node[e["b"]].append((e, 1))
    dirs = lambda e, end: (lambda v: v / (np.hypot(*v) + 1e-9))((e["P"][-2] - e["P"][-1]) if end else (e["P"][1] - e["P"][0]))
    base = lambda c: ({15: 30.}.get(c, 40. if c < 5 else 12. if c < 8 else 4. if c != 14 else 1.)) ** .5

    # how far each point is, along the streets, from a place that needs to move
    def reach(seeds, lim, ok):
        D = {}; Q = [(d, i, nd) for i, (nd, d) in enumerate(seeds)]; heapq.heapify(Q); c = len(Q)
        while Q:
            d, _, nd = heapq.heappop(Q)
            if nd in D or d > lim: continue
            D[nd] = d
            for e, end in at_node[nd]:
                if ok(e): c += 1; heapq.heappush(Q, (d + e["L"], c, e["a"] if end else e["b"]))
        return D

    def rows(edges, stiff):
        """Second differences, honest about unequal steps."""
        R, C, V, m = [], [], [], 0
        def add(i, j, k, d1, d2, w):
            nonlocal m
            d1, d2 = max(d1, 2.), max(d2, 2.); q = 8. * math.sqrt((d1 + d2) / 16); R.extend([m] * 3); C.extend([i, j, k]); V.extend([w * q / d1, -w * q * (1 / d1 + 1 / d2), w * q / d2]); m += 1
        seen = set()
        for e in edges:
            w = base(e["c"]) * stiff(e); I = e["ids"]
            for q in range(1, len(I) - 1): add(I[q - 1], I[q], I[q + 1], e["dl"], e["dl"], w)
            for nd in (e["a"], e["b"]):
                if nd in seen: continue
                seen.add(nd); L = [(f, end, dirs(f, end)) for f, end in at_node[nd] if f["a"] != f["b"]]
                for i in range(len(L)):
                    for j in range(i):
                        if L[i][2] @ L[j][2] < -.8:
                            f, g = L[i][0], L[j][0]; add(f["ids"][-2 if L[i][1] else 1], node[nd], g["ids"][-2 if L[j][1] else 1], f["dl"], g["dl"], min(base(f["c"]) * stiff(f), base(g["c"]) * stiff(g)))
        return sparse.csr_matrix((V, (R, C)), (m, n))

    # 1. the streets by themselves
    grade = [e for e in use if not struct(e) and not e.get("st")]; A = rows(grade, lambda e: 1.); h = cg(A.T @ A + sparse.identity(n), land, land, 400); print("street profiles", n, "moved by", np.abs(h - land).mean().round(2), "max", np.abs(h - land).max().round(1))
    # 2. who passes over whom
    G = [shapely.LineString(e["P"]) for e in use]; T = STRtree(G); X = []; seen = set()
    for i, e in enumerate(use):
        if not struct(e): continue
        for j in T.query(G[i], "intersects"):
            f = use[j]; key = (min(i, j), max(i, j))
            if i == j or key in seen or {e["a"], e["b"]} & {f["a"], f["b"]}: continue
            seen.add(key); u, v = layer(e), layer(f)
            if u == v: continue
            o, l = (e, f) if u > v else (f, e)
            for p in shapely.get_parts(G[i].intersection(G[j])):
                p = p.representative_point(); w = []
                for q, g in ((o, G[i] if o is e else G[j]), (l, G[j] if o is e else G[i])): s = min(g.project(p) / q["dl"], len(q["ids"]) - 1.001); a = int(s); w.append((q["ids"][a], q["ids"][a + 1], s - a, q))
                X.append((w[0], w[1], room(o, l), (p.x, p.y)))
    val = lambda q, h: h[q[0]] * (1 - q[2]) + h[q[1]] * q[2]
    for e in use:
        if struct(e): h[e["ids"][1:-1]] = np.interp(np.arange(1, len(e["ids"]) - 1), [0, len(e["ids"]) - 1], h[[e["ids"][0], e["ids"][-1]]])
    lack = [x for x in X if val(x[0], h) - val(x[1], h) < x[2] - .3]; print("crossings", len(X), "too low", len(lack))
    # 3. room to move: far along the upper road, a little along the lower one
    up, dn = [], []
    chain = {}                                                    # bridges that hang together move together
    for (o, l, need, _) in lack:
        for q, L in ((o, up), (l, dn)):
            e = q[3]; L += [(e["a"], 0. if struct(e) else e["L"] * .5), (e["b"], 0. if struct(e) else e["L"] * .5)]
    up += [(nd, 0.) for e in use if e.get("un") for nd in (e["a"], e["b"])]
    DU = reach([(a, 0. if d == 0 else d) for a, d in up], 230, lambda e: e["c"] < 9 or e["c"] == 14 or struct(e)); DL = reach(dn, 230, lambda e: e["c"] < 9 or e["c"] == 15)
    # crossing a bridge costs no way at all
    free = [nd for nd in DU if any(struct(e) for e, _ in at_node[nd])]; DU = reach([(a, d) for a, d in up] + [(nd, 0.) for nd in free if DU[nd] == 0], 230, lambda e: e["c"] < 9 or struct(e))
    soft = np.ones(n); near = lambda e: min(DU.get(e["a"], 999), DU.get(e["b"], 999)); neard = lambda e: min(DL.get(e["a"], 999), DL.get(e["b"], 999)); ease = lambda t: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, t)))
    region = [e for e in use if struct(e) or e.get("st") or near(e) < 400 or neard(e) < 400]; reg = np.zeros(n, bool)
    for e in region:
        I = e["ids"]; reg[I] = True
        if struct(e) or e.get("st"): soft[I[1:-1]] = 1e-4; continue
        for D_, lo, R_ in ((DU, .003, 190), (DL, .02, 170)):
            a, b = D_.get(e["a"], 999), D_.get(e["b"], 999)
            for q, i in enumerate(I): d = min(a + q * e["dl"], b + e["L"] - q * e["dl"]); soft[i] = min(soft[i], lo + (1 - lo) * ease(d / R_))
    for nd, L in at_node.items():
        if all(struct(e) or e.get("st") for e, _ in L) and len(L) > 1: soft[node[nd]] = 1e-4
    around = {x for e in region for x in (e["a"], e["b"])}; edges = [e for e in use if e["a"] in around or e["b"] in around]
    lim_ = [e for e in region if struct(e) or e.get("st") or near(e) < 200 or neard(e) < 200]
    A = rows(edges, lambda e: 6. if struct(e) or near(e) < 200 and e["c"] < 5 else 2.5 if near(e) < 200 else 4. if neard(e) < 200 else 1.); free_ = np.nonzero(reg)[0]; fix = np.nonzero(~reg)[0]
    I1 = np.concatenate([e["ids"][:-1] for e in lim_]); I2 = np.concatenate([e["ids"][1:] for e in lim_]); DM = np.concatenate([np.full(len(e["ids"]) - 1, e["dl"]) for e in lim_]); SM = np.concatenate([np.full(len(e["ids"]) - 1, steep(e["c"]) * (1 if e["c"] == 14 or struct(e) or near(e) < 200 else 1.4)) for e in lim_])
    own = np.abs(land[I2] - land[I1]) / np.maximum(DM, 1); SM = np.maximum(SM, np.where(SM < .5, np.minimum(own * 1.0, .16), SM))          # a street that is steep by nature may stay so
    cover = [(i, land[i]) for e in use if e.get("un") for q, i in enumerate(e["ids"]) if min(q, len(e["ids"]) - 1 - q) * e["dl"] > 34]
    # carriageways that lie side by side, or part from each other at a fork, keep one height as long as they overlap
    GL = [shapely.LineString(e["P"]) for e in lim_]; TL = STRtree(GL); R, C, V = [], [], []; m = 0
    for i, e in enumerate(lim_):
        if e["c"] == 14: continue
        a = shapely.get_coordinates(shapely.line_interpolate_point(GL[i], np.linspace(0, 1, len(e["ids"])), normalized=True))
        for j in TL.query(GL[i], "dwithin", 16):
            f = lim_[j]; fork = bool({e["a"], e["b"]} & {f["a"], f["b"]}); W2 = (e["w"] + f["w"]) / 2 + (2 if e["c"] < 6 and f["c"] < 6 else 0)
            if i == j or f["c"] == 14 or not (fork or struct(e) and struct(f) and layer(e) == layer(f)): continue
            q = shapely.points(a); d = shapely.distance(q, GL[j]); t = np.minimum(shapely.line_locate_point(GL[j], q) / f["dl"], len(f["ids"]) - 1.001)
            for k in np.nonzero(d < W2)[0]:
                z = int(t[k]); u = t[k] - z; w = 14. * min(1, 1.6 * (1 - d[k] / W2)) if e["w"] > 5 else 6. * min(1, 1.6 * (1 - d[k] / W2)); R += [m] * 3; C += [e["ids"][k], f["ids"][z], f["ids"][z + 1]]; V += [w, -w * (1 - u), -w * u]; m += 1
    B = sparse.csr_matrix((V, (R, C)), (m, n)); print("side by side", m)
    M0 = (A.T @ A + B.T @ B + sparse.diags(soft)).tocsr(); r = soft * land - M0[:, fix] @ h[fix]; M0 = M0[free_][:, free_]; r = r[free_]
    # least squares with limits: room at crossings, slopes, cover over tunnels (splitting method; limits give way softly where they cannot all hold)
    D0 = dry(P[:, 0], P[:, 1]); wet = np.array(sorted({i for e in region if not struct(e) for i in e["ids"] if reg[i] and D0[i] > 0 and D0[i] > land[i] - 8}), int)
    nx, ns, nc, nw = len(X), len(I1), len(cover), len(wet); w_ = nx + ns + nc + np.arange(nw); k = np.arange(nx); a = 20 / DM; q = nx + np.arange(ns); c_ = nx + ns + np.arange(nc)
    o0, o1, of, l0, l1, lf = (np.array(v) for v in zip(*((o[0], o[1], o[2], l[0], l[1], l[2]) for o, l, _, _ in X))); need = np.array([x[2] for x in X])
    K = sparse.csr_matrix((np.concatenate([1 - of, of, lf - 1, -lf, a, -a, np.ones(nc + nw)]), (np.concatenate([k, k, k, k, q, q, c_, w_]), np.concatenate([o0, o1, l0, l1, I2, I1, [i for i, _ in cover], wet]).astype(int))), (nx + ns + nc + nw, n))
    lo = np.concatenate([need + .05, -SM * 20, np.full(nc, -1e9), D0[wet] + .1]); hi = np.concatenate([np.full(nx, 1e9), SM * 20, [y - 6.5 for _, y in cover], np.full(nw, 1e9)]); pw = np.concatenate([np.full(nx, 4000.), np.full(ns, 400.), np.full(nc, 30.), np.full(nw, 900.)])
    off = K[:, fix] @ h[fix]; K = K[:, free_]; lo -= off; hi -= off; rho = 3.; F = splu((M0 + rho * (K.T @ K)).tocsc()); z = K @ h[free_]; y = np.zeros(len(z)); x = h[free_]
    for it in range(1500):
        x0 = x; x = F.solve(r + K.T @ (rho * z - y)); p = K @ x + y / rho; z = p + (np.clip(p, lo, hi) - p) * pw / (pw + rho); y = rho * (p - z)
        if it % 25 == 24 and np.abs(x - x0).max() < 1e-4: break
    h[free_] = x; miss = max(0, (need - np.array([val(o, h) - val(l, h) for o, l, _, _ in X])).max())
    print("solved in", it + 1, "clearance missing at worst", round(miss, 2), "unknowns", len(free_)); left = sorted(((x[2] - (val(x[0], h) - val(x[1], h)), x) for x in X), key=lambda t: -t[0])
    for g, x in [q for q in left if q[1][0][3]["c"] < 9][:30]:
        if g > .5: print("  still short by %.1f of %.1f at (%d, %d): class %d over %d" % (g, x[2], *x[3], x[0][3]["c"], x[1][3]["c"]), nm(x[0][3]), x[0][3]["lv"], nm(x[1][3]), x[1][3]["lv"], round(x[0][3]["L"]), val(x[0], h).round(1), val(x[1], h).round(1), "land", np.round(float(at([x[3][0]], [x[3][1]])[0]), 1))
    dl = np.abs(h[I2] - h[I1]) / DM; print("slope on ramps: p50 %.3f p95 %.3f max %.3f" % (*np.percentile(dl, (50, 95)), dl[DM > 2].max()))

    # 4. what has left the land becomes structure
    for e in use: e["Y"] = h[e["ids"]].copy()
    news, cnt = [], collections.Counter(); at_un = {nd for e in use if e.get("un") for nd in (e["a"], e["b"])}
    # a street next to another at a very different height cannot be a slope of earth: it needs walls
    grd = [e for e in lim_ if not struct(e) and not e.get("st")]; Q_ = [shapely.get_coordinates(shapely.line_interpolate_point(shapely.LineString(e["P"]), np.linspace(0, 1, len(e["ids"])), normalized=True)) for e in grd]
    QP, QH, QW = np.concatenate(Q_), np.concatenate([e["Y"] for e in grd]), np.concatenate([np.full(len(e["ids"]), e["w"] / 2) for e in grd]); KT = cKDTree(QP)
    def walls(a, y, hw):
        out = np.zeros(len(a), int)
        for i, L in enumerate(KT.query_ball_point(a, 24)):
            L = np.array(L); d = np.maximum(np.hypot(*(QP[L] - a[i]).T) - .6 * (QW[L] + hw), 1.); q = (y[i] - QH[L]) / d; out[i] = (q > .30).any() - (q < -.30).any() * 2
        return out
    U = reach([(nd, 0.) for nd in at_un], 200, lambda e: e["c"] < 8)
    for e in lim_:
        if struct(e): continue
        if e.get("st"): e["br"] = True; e["ramp"] = 1; cnt["stairs"] += 1; continue
        if e["c"] >= 9 and near(e) > 60 or e["c"] in (12, 15): continue
        ls = shapely.LineString(e["P"]); k = max(2, round(e["L"] / 4)); t = np.linspace(0, 1, k + 1); a = shapely.get_coordinates(shapely.line_interpolate_point(ls, t, normalized=True)); y = np.interp(t * (len(e["Y"]) - 1), np.arange(len(e["Y"])), e["Y"]); g = y - at(a[:, 0], a[:, 1])
        if np.abs(g).max() < 1: continue
        wl = walls(a, y, e["w"] / 2); hi = (g > 1.0) & ((wl == 1) | (wl == -1) | (g > 3.5) | (e["c"] >= 9)) & (near(e) < 200); lo = (g < -1.0) & ((wl < 0) | (g < -3)) & (min(U.get(e["a"], 999), U.get(e["b"], 999)) < 200)
        for w, tag in ((hi, "br"), (lo, "un")):
            if not w.any(): continue
            i, j = np.nonzero(w)[0][[0, -1]]
            while i > 0 and abs(g[i]) > .7: i -= 1
            while j < k and abs(g[j]) > .7: j += 1
            i = 0 if i * e["L"] / k < 12 else i; j = k if (k - j) * e["L"] / k < 12 else j
            if (j - i) * e["L"] / k < 6: continue
            cnt[tag] += 1; parts = [(p, q, s) for p, q, s in ((0, i, 0), (i, j, 1), (j, k, 0)) if q > p]; ns = [e["a"]] + [None] * (len(parts) - 1) + [e["b"]]
            for q in range(1, len(parts)): c = a[parts[q][0]]; key = (round(c[0] * 5), round(c[1] * 5)); ns[q] = nodes.setdefault(key, len(nodes))
            for q, (p0, p1, s) in enumerate(parts):
                f = e if q == 0 else dict(e); g_ = shapely.ops.substring(ls, t[p0], t[p1], normalized=True); news.append(f) if q else None
                f.update(P=np.asarray(shapely.simplify(g_, .15).coords), L=g_.length, a=ns[q], b=ns[q + 1], Y=y[p0:p1 + 1].copy())
                if s: f[tag] = True; f["ramp"] = 1
            break
    E += news; print("ramps on structure", cnt["br"], "stairs", cnt["stairs"], "open cuts", cnt["un"])

def under(E, H, X0, Z0, C):
    """No earth may stand through a bridge: dig it away where no street needs it."""
    S = [shapely.LineString(e["P"]) for e in E if not struct(e) and not e["tu"] and GRADE(e["c"]) and e["c"] < 9]; W = np.array([e["w"] / 2 for e in E if not struct(e) and not e["tu"] and GRADE(e["c"]) and e["c"] < 9]); T = STRtree(S); n = 0
    for e in E:
        if not e["br"] or e["c"] in (14, 16): continue
        ls = shapely.LineString(e["P"]); hw = e["w"] / 2 + (2.2 if e["c"] < 6 else .6); x0, z0, x1, z1 = ls.bounds; r = hw + 9; I, J = np.meshgrid(np.arange(math.ceil((x0 - r - X0) / C), int((x1 + r - X0) / C) + 1), np.arange(math.ceil((z0 - r - Z0) / C), int((z1 + r - Z0) / C) + 1)); I, J = I.ravel(), J.ravel(); p = shapely.points(X0 + I * C, Z0 + J * C); q = shapely.distance(p, ls) < r; I, J, p = I[q], J[q], p[q]
        if not len(I): continue
        s = shapely.line_locate_point(ls, p); y = np.interp(s / max(e["L"], .1) * (len(e["Y"]) - 1), np.arange(len(e["Y"])), e["Y"]) - .7; m = H[J, I] > y
        for i, j, a, v in zip(I[m], J[m], p[m], y[m]):
            if any(S[k].distance(a) < W[k] + 9 for k in T.query(a, "dwithin", 20)): continue
            H[j, i] = v; n += 1
    print("dug out under bridges", n)

def glue(E, NP, look):
    """After the land is final: deck ends lie exactly on it, the difference dies out along the first metres."""
    D = collections.defaultdict(list)
    for e in E:
        for n in (e["a"], e["b"]): D[n].append(e)
    far = []; fixed = {n for n, L in D.items() if any(not struct(e) and not e["tu"] and GRADE(e["c"]) for e in L) or len(L) == 1}; bad = []
    for e in E:
        if not struct(e): continue
        if "Y" not in e: a, b = look(NP[[e["a"], e["b"]], 0], NP[[e["a"], e["b"]], 1]); e["Y"] = np.linspace(a, b, max(2, round(e["L"] / 4) + 1))
        Y = e["Y"]; s = np.linspace(0, e["L"], len(Y)); lift = np.full(len(Y), .12); R = 24.
        for n, d in ((e["a"], s), (e["b"], e["L"] - s)):
            if n in fixed: i = 0 if n == e["a"] else -1; q = float(look(NP[n:n + 1, 0], NP[n:n + 1, 1])[0]) - Y[i]; bad.append(abs(q)); far.append((abs(q), q, nm(e), e["c"], e["lv"], bool(e.get("un")), round(e["L"]), *e["P"][i].round())); t = np.clip(d / min(max(R, abs(q) * 25), e["L"]), 0, 1); Y = Y + q * (1 - t) ** 2 * (1 + 2 * t); lift = np.minimum(lift, .02 + d * .025)
        e["Y"] = Y; e["lift"] = lift
    print("deck ends glued: mean gap %.2f p95 %.2f max %.2f" % (np.mean(bad), np.percentile(bad, 95), np.max(bad)))
    if VERBOSE:
        for f in [f for f in sorted(far, key=lambda f: -f[0]) if f[3] < 9][:40]: print("  ", *f[1:])
