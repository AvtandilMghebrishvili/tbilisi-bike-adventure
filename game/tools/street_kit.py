"""Small modelling kit for the street models: parts with rounded edges, metres, y up, +z looks at the road.
Three skins an item: kit (tiling layers, painted by vertex colour), pic (the atlas), gl (glass)."""
import numpy as np, math, json, struct
def mat4(x=0, y=0, z=0, ry=0, rx=0, rz=0, s=1):
    cy, sy, cx, sx, cz, sz = math.cos(ry), math.sin(ry), math.cos(rx), math.sin(rx), math.cos(rz), math.sin(rz)
    R = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]); m = np.eye(4); m[:3, :3] = R * s; m[:3, 3] = x, y, z; return m
def rgb(h): return [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]
class Skin:
    def __init__(s): s.P, s.N, s.U, s.C, s.F, s.I, s.n = [], [], [], [], [], [], 0
    def add(s, P, N, U, C, F, I):
        n = len(P); s.P.append(np.asarray(P, float)); s.N.append(np.asarray(N, float)); s.U.append(np.asarray(U, float)); s.C.append(np.broadcast_to(C, (n, 4)).copy()); s.F.append(np.broadcast_to(F, (n, 4)).copy()); s.I.append(np.asarray(I, int).reshape(-1, 3) + s.n); s.n += n
    def out(s): return None if not s.n else dict(P=np.concatenate(s.P), N=np.concatenate(s.N), U=np.concatenate(s.U), C=np.concatenate(s.C), F=np.concatenate(s.F), I=np.concatenate(s.I))
class Item:
    CELL = {}
    def __init__(s): s.kit, s.pic, s.gl = Skin(), Skin(), Skin(); s.T = [np.eye(4)]; s.m(0, 0x888888)
    # layer, paint, metalness, metres a texture square covers, glow at night (0..1), signal code
    def m(s, layer, hx=0xffffff, metal=0., scale=1., glow=0., sig=0): s.L, s.col, s.fx, s.sc = layer, rgb(hx) + [1], [layer, glow * 255, sig, metal * 255], scale; return s
    def push(self, *a, **k): self.T.append(self.T[-1] @ mat4(*a, **k)); return self
    def pop(s): s.T.pop(); return s
    def put(s, P, N, U, I, skin=None, col=None, fx=None):
        M = s.T[-1]; P = np.asarray(P, float) @ M[:3, :3].T + M[:3, 3]; N = np.asarray(N, float) @ M[:3, :3].T; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; (skin or s.kit).add(P, N, U, col or s.col, fx or s.fx, I); return s
    def box(s, w, h, d, x=0, y=0, z=0, c=.008, ry=0, rx=0, rz=0, taper=1., grain=0):
        """rounded box; taper = bottom size against the top; c = 0 gives a plain box; grain 1: the wood runs along x, else upright"""
        s.push(x, y, z, ry, rx, rz); H = np.array([w, h, d]) / 2; c = min(c, *(H * .49)); P, N, U, I = [], [], [], []; idx = {}
        for a in range(3):
            for g in (-1, 1):
                b, e = (a + 1) % 3, (a + 2) % 3; o = len(P)
                for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    v = np.zeros(3); v[a] = g * H[a]; v[b] = p * (H[b] - c); v[e] = q * (H[e] - c); n = np.zeros(3); n[a] = g; k = [0, 0, 0]; k[a] = g; k[b] = p; k[e] = q; idx[(a, *k)] = len(P); uv = {0: (v[2], v[1]), 1: (v[0], v[2]), 2: (v[0], v[1])}[a]; P.append(v); N.append(n); U.append((uv[0] / s.sc, uv[1] / s.sc))
                I += [(o, o + 1, o + 2), (o, o + 2, o + 3)] if g > 0 else [(o, o + 2, o + 1), (o, o + 3, o + 2)]
        def tri(*q): # keep each face looking outwards
            A, B, C = (P[i] for i in q); n = np.cross(B - A, C - A); I.append(q if n @ (A + B + C) > 0 else (q[0], q[2], q[1]))
        if c > 0:
            for a in range(3):
                b, e = (a + 1) % 3, (a + 2) % 3
                for p in (-1, 1):
                    for q in (-1, 1):
                        k = [0, 0, 0]; k[b] = p; k[e] = q; k0, k1 = list(k), list(k); k0[a] = -1; k1[a] = 1; i = [idx[(b, *k0)], idx[(b, *k1)], idx[(e, *k1)], idx[(e, *k0)]]; tri(i[0], i[1], i[2]); tri(i[0], i[2], i[3])
            for k in ((i, j, l) for i in (-1, 1) for j in (-1, 1) for l in (-1, 1)): tri(idx[(0, *k)], idx[(1, *k)], idx[(2, *k)])
        P = np.array(P)
        if taper != 1: f = taper + (1 - taper) * (P[:, 1] / h + .5); P[:, 0] *= f; P[:, 2] *= f
        U = np.array(U) + s.kit.n * .137 % 1
        if s.L == 5 and not grain: U = U[:, ::-1]
        s.put(P, N, U, I); return s.pop()
    def lathe(s, prof, seg=12, x=0, y=0, z=0, crease=40, a0=0, a1=2 * math.pi, flute=0, rx=0, rz=0, ry=0, uvs=None):
        s.push(x, y, z, ry, rx, rz); pr = np.array(prof, float); d = np.diff(pr, axis=0); fn = np.stack([d[:, 1], -d[:, 0]], 1); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-9; rows = []; L = np.r_[0, np.cumsum(np.linalg.norm(d, axis=1))]
        for i in range(len(pr)): # split rows where the outline turns sharply
            a, b = fn[max(i - 1, 0)], fn[min(i, len(fn) - 1)]
            if 0 < i < len(pr) - 1 and a @ b < math.cos(math.radians(crease)): rows += [(pr[i], a, L[i], 1), (pr[i], b, L[i], 0)]
            else: n = a + b; rows.append((pr[i], n / (np.linalg.norm(n) + 1e-9), L[i], 0))
        t = np.linspace(a0, a1, seg + 1); R0 = max(pr[:, 0].max(), .01); rep = max(1, round((a1 - a0) * R0 / s.sc)) if uvs is None else uvs; P, N, U, I = [], [], [], []
        for (p, n, l, _) in rows: r = p[0] * (1 - flute * (np.arange(seg + 1) % 2)); P.append(np.stack([np.sin(t) * r, np.full(seg + 1, p[1]), np.cos(t) * r], 1)); N.append(np.stack([np.sin(t) * n[0], np.full(seg + 1, n[1]), np.cos(t) * n[0]], 1)); U.append(np.stack([t / (2 * math.pi) * rep, np.full(seg + 1, l / s.sc)], 1))
        for i in range(len(rows) - 1):
            if rows[i][3]: continue
            for j in range(seg):
                a, b = i * (seg + 1) + j, (i + 1) * (seg + 1) + j
                if rows[i][0][0] > 1e-5: I.append((a, a + 1, b + 1))
                if rows[i + 1][0][0] > 1e-5: I.append((a, b + 1, b))
        s.put(np.concatenate(P), np.concatenate(N), np.concatenate(U), I); return s.pop()
    def cyl(s, p0, p1, r0, r1=None, seg=8, caps=True):
        p0, p1 = np.array(p0, float), np.array(p1, float); d = p1 - p0; l = np.linalg.norm(d); d /= l; r1 = r0 if r1 is None else r1; up = np.array([0, 0, 1.]) if abs(d[1]) > .99 else np.array([0, 1., 0]); a = np.cross(up, d); a /= np.linalg.norm(a); b = np.cross(d, a); M = np.eye(4); M[:3, 0], M[:3, 1], M[:3, 2], M[:3, 3] = a, d, b, p0; s.T.append(s.T[-1] @ M)
        s.lathe(([(0, 0)] if caps else []) + [(r0, 0), (r1, l)] + ([(0, l)] if caps else []), seg); return s.pop()
    def tube(s, pts, r, seg=6, div=4, closed=False):
        p = np.array(pts, float); n = len(p); Q = []
        for i in range(n if closed else n - 1):
            a, b, c, d = (p[(i + k) % n] if closed else p[min(max(i + k, 0), n - 1)] for k in (-1, 0, 1, 2))
            for j in range(div): t = j / div; Q.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        if not closed: Q.append(p[-1])
        Q = np.array(Q); m = len(Q); T = np.roll(Q, -1, 0) - np.roll(Q, 1, 0) if closed else np.gradient(Q, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); u = np.cross(T[0], [0, 1, 0]); u = np.cross(T[0], [1, 0, 0]) if np.linalg.norm(u) < .1 else u; rr = np.interp(np.linspace(0, 1, m), np.linspace(0, 1, len(np.atleast_1d(r))), np.atleast_1d(r)); P, N, U, I = [], [], [], []; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; t = np.linspace(0, 2 * math.pi, seg + 1); K = m + (1 if closed else 0)
        for i in range(K):
            k = i % m; u = u - T[k] * (u @ T[k]); u /= np.linalg.norm(u); v = np.cross(T[k], u); n_ = np.cos(t)[:, None] * u + np.sin(t)[:, None] * v; P.append(Q[k] + n_ * rr[k]); N.append(n_); U.append(np.stack([t / 6.283 * max(1, round(6.283 * rr[k] / s.sc)), np.full(seg + 1, (L[k] if i < m else L[-1]) / s.sc)], 1))
            if i < K - 1: a = i * (seg + 1) + np.arange(seg); b = a + seg + 1; I += list(zip(a, a + 1, b + 1)) + list(zip(a, b + 1, b))
        return s.put(np.concatenate(P), np.concatenate(N), np.concatenate(U), [(a, c, b) for a, b, c in I] if False else I)
    def plate(s, pts, th, x=0, y=0, z=0, ry=0, rx=0, rz=0, pic=None, back=True):
        """flat outline (counter-clockwise, in x y) with a thickness; the front shows atlas cell `pic`, whose square covers [-w/2,w/2]"""
        s.push(x, y, z, ry, rx, rz); p = np.array(pts, float); n = len(p); f = [(0, i, i + 1) for i in range(1, n - 1)]; q = np.c_[p, np.full(n, th / 2)]
        if pic: s.face(q, pic, f)
        else: s.put(q, [[0, 0, 1]] * n, p / s.sc, f)
        if back: s.put(np.c_[p, np.full(n, -th / 2)], [[0, 0, -1]] * n, p / s.sc, [(a, c, b) for a, b, c in f])
        for i in range(n):
            a, b = p[i], p[(i + 1) % n]; e = b - a; m = np.array([e[1], -e[0], 0]) / (np.linalg.norm(e) + 1e-9); s.put([[*a, th / 2], [*b, th / 2], [*b, -th / 2], [*a, -th / 2]], [m] * 4, [[0, 0], [1, 0], [1, .05], [0, .05]], [(0, 2, 1), (0, 3, 2)])
        return s.pop()
    def face(s, P, cell, I, hx=0xffffff, glow=None, sig=None):
        P = np.array(P, float); x, y, w, h = s.CELL[cell]; a, b = P[:, :2].min(0), P[:, :2].max(0); t = (P[:, :2] - a) / (b - a); U = np.stack([(x + t[:, 0] * w) / 4096, (y + (1 - t[:, 1]) * h) / 2048], 1); return s.put(P, [[0, 0, 1]] * len(P), U, I, s.pic, rgb(hx) + [1], [0, s.fx[1] if glow is None else glow * 255, s.fx[2] if sig is None else sig, 0])
    def show(s, cell, w, h, x=0, y=0, z=0, ry=0, rx=0, rz=0, hx=0xffffff, glow=0, sig=0): s.push(x, y, z, ry, rx, rz); s.face([[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]], cell, [(0, 1, 2), (0, 2, 3)], hx, glow, sig); return s.pop()
    def wrap(s, cell, r, h, seg, y=0): # a poster round a drum
        x0, y0, w, H = s.CELL[cell]; P, N, U, I = [], [], [], []
        R = (0, .06, .2, .8, .94, 1); m = len(R) # rows, so that the shade of rim and roof stays at the ends
        for i in range(seg + 1):
            t = i / seg; a = t * 2 * math.pi
            for q in R: P.append([math.sin(a) * r, y + h * q, math.cos(a) * r]); N.append([math.sin(a), 0, math.cos(a)]); U.append([(x0 + t * w) / 4096, (y0 + H * (1 - q)) / 2048])
        for i in range(seg):
            for j in range(m - 1): a = m * i + j; I += [(a, a + m, a + m + 1), (a, a + m + 1, a + 1)]
        return s.put(P, N, U, I, s.pic, [1, 1, 1, 1], [0, 0, 0, 0])
    def pane(s, w, h, x=0, y=0, z=0, ry=0, rx=0, hx=0xbfd4d6): s.push(x, y, z, ry, rx); s.put([[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0]], [[0, 0, 1]] * 4, [[0, 0], [w, 0], [w, h], [0, h]], [(0, 1, 2), (0, 2, 3)], s.gl, rgb(hx) + [1], [0, 0, 0, 0]); return s.pop()
    def bush(s, r, h, n, y=0, layer=10, hx=0xffffff, seed=1, w=1.1): # crossed sprays on a dome
        R = np.random.default_rng(seed); s.m(layer, hx)
        for i in range(n):
            a = i * 2.39996; q = math.sqrt((i + .5) / n); ph = q * 1.45; p = np.array([math.sin(a) * math.sin(ph) * r, y + math.cos(ph) * h, math.cos(a) * math.sin(ph) * r]); nn = np.array([math.sin(a) * math.sin(ph), math.cos(ph) + .25, math.cos(a) * math.sin(ph)]); nn /= np.linalg.norm(nn); u = np.cross([0, 1, 0], nn); u = np.array([1., 0, 0]) if np.linalg.norm(u) < .05 else u / np.linalg.norm(u); v = np.cross(nn, u); t = R.uniform(-.5, .5); u, v = u * math.cos(t) + v * math.sin(t), v * math.cos(t) - u * math.sin(t); e = r * w * R.uniform(.8, 1.1); c = p - nn * r * .12
            Q = [c - u * e * .5 - v * e * .5, c + u * e * .5 - v * e * .5, c + u * e * .5 + v * e * .5, c - u * e * .5 + v * e * .5]; N = [nn + (x - c) / e * 1.1 for x in Q]; s.put(Q, N, [[0, 1], [1, 1], [1, 0], [0, 0]], [(0, 1, 2), (0, 2, 3)], None, [*(np.array(s.col[:3]) * R.uniform(.8, 1.05)), 1])
        return s
def write_glb(path, items, extras):
    B = bytearray(); V, A, Ms = [], [], []
    def acc(a, ct, ty, norm=False, tgt=34962, mm=False):
        while len(B) % 4: B.append(0)
        o = len(B); B.extend(a.tobytes()); V.append(dict(buffer=0, byteOffset=o, byteLength=a.nbytes, target=tgt)); d = dict(bufferView=len(V) - 1, componentType=ct, count=len(a) if a.ndim > 1 else a.size, type=ty)
        if norm: d['normalized'] = True
        if mm: d['min'] = [float(v) for v in a.min(0)]; d['max'] = [float(v) for v in a.max(0)]
        A.append(d); return len(A) - 1
    for name, m in items.items():
        n4 = np.zeros((len(m['P']), 4), np.int8); n4[:, :3] = np.round(np.clip(m['N'], -1, 1) * 127); assert len(m['P']) < 65536, name
        # normals as float keep the file valid; quantised below by the loader
        at = dict(POSITION=acc(m['P'].astype('<f4'), 5126, 'VEC3', mm=True), NORMAL=acc(n4, 5120, 'VEC3', True), TEXCOORD_0=acc(m['U'].astype('<f4'), 5126, 'VEC2'), COLOR_0=acc(np.uint8(np.clip(m['C'], 0, 1) * 255 + .5), 5121, 'VEC4', True), _FX=acc(np.uint8(np.clip(m['F'], 0, 255) + .5), 5121, 'VEC4'))
        V[A[at['NORMAL']]['bufferView']]['byteStride'] = 4; Ms.append(dict(name=name, primitives=[dict(attributes=at, indices=acc(m['I'].astype('<u2').reshape(-1), 5123, 'SCALAR', tgt=34963))]))
    while len(B) % 4: B.append(0)
    g = dict(asset=dict(version='2.0', generator='street kit'), extensionsUsed=['KHR_mesh_quantization'], extensionsRequired=['KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=list(range(len(Ms))))], nodes=[dict(mesh=i, name=m['name']) for i, m in enumerate(Ms)], meshes=Ms, accessors=A, bufferViews=V, buffers=[dict(byteLength=len(B))], extras=extras); j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + B)
