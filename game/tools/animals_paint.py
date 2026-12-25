"""Animals, step 2: coats of the street dogs and cats painted in space (no seams), hair cards, eyes, the yellow ear tag.
Reads out/{dog,cat}.npz, writes out/{dog,cat}_coat<i>.png, out/{dog,cat}_parts.npz and out/hair.png"""
import sys, numpy as np
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt, map_coordinates, gaussian_filter
sys.path.insert(0, __file__.rsplit('/', 1)[0]); from animals_mesh import Glb, OUT, JI, carry, top4
S = 1024; R = np.random.default_rng(4); VOL = R.random((64, 64, 64)).astype(np.float32)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise(p, f): return map_coordinates(VOL, (p * f + 100).T, order=1, mode='grid-wrap')
def fbm(p, f, n=3): return sum(noise(p + i * 7.3, f * 2 ** i) / 2 ** i for i in range(n)) / sum(1 / 2 ** i for i in range(n))
def raster(U, F, A):
    """vertex values A over the unwrap; returns map and filled mask"""
    M = np.zeros((S, S, A.shape[1]), np.float32); K = np.zeros((S, S), bool)
    for f in F:
        a, b, c = U[f] * S; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int); X, Y = np.meshgrid(np.arange(max(x0, 0), min(x1 + 1, S)), np.arange(max(y0, 0), min(y1 + 1, S))); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9 or not X.size: continue
        px, py = X + .5 - a[0], Y + .5 - a[1]; v = (px * (c[1] - a[1]) - (c[0] - a[0]) * py) / d; w = ((b[0] - a[0]) * py - px * (b[1] - a[1])) / d; u = 1 - v - w; e = .7 / np.sqrt(abs(d)) + 1e-4; ok = (u > -e) & (v > -e) & (w > -e) & (~K[Y, X] | ((u >= 0) & (v >= 0) & (w >= 0))); M[Y[ok], X[ok]] = u[ok, None] * A[f[0]] + v[ok, None] * A[f[1]] + w[ok, None] * A[f[2]]; K[Y[ok], X[ok]] = True
    return M, K
def dense(D, im, n):
    """points all over the original with its picture's colours"""
    P, U, F = D['srcP'], D['srcU'], D['srcF']; a = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1); t = R.choice(len(F), n, p=a / a.sum()); b = R.dirichlet([1, 1, 1], n); p = (P[F[t]] * b[..., None]).sum(1); u = (U[F[t]] * b[..., None]).sum(1); X = np.clip((u * im.shape[1]).astype(int), 0, im.shape[1] - 1); return p, im[np.clip((u[:, 1] * im.shape[0]).astype(int), 0, im.shape[0] - 1), X[:, 0]]
def flow(P, N, W):
    """which way the hair lies: back and down on the body, down the legs, along the tail"""
    leg = W[:, [i for n, i in JI.items() if n[:3] in ('fl_', 'fr_', 'hl_', 'hr_')]].sum(1, keepdims=True); v = np.tile([0, -.45, -1.], (len(P), 1)) * (1 - leg) + np.array([0, -1., -.15]) * leg; v += .25 * np.stack([noise(P, 14), noise(P + 3, 14), noise(P + 5, 14)], 1) - .125; v -= N * (v * N).sum(1, keepdims=True); return v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-6)
def strands(P, V, f, L, n=9):
    """white noise smeared along the hair: strokes f per metre wide, L long"""
    o = 0
    for t in np.linspace(-1, 1, n): o = o + noise(P + V * (t * L), f) * (1 - .6 * abs(t))
    o = o - o.mean(); return o / o.std()
mix = lambda a, b, m: a * (1 - m[:, None]) + np.asarray(b) * m[:, None]
def out(name, i, K, C, gloss):
    I = np.zeros((S, S, 3), np.float32); I[K] = np.clip(C, 0, 1); j = distance_transform_edt(~K, return_distances=False, return_indices=True); I = I[j[0], j[1]]; G = np.full((S, S), 255, np.uint8); G[K] = np.where(gloss > .5, 128, 255); G = G[j[0], j[1]]; Image.fromarray(np.dstack([(I * 255).astype(np.uint8), G])).save(f'{OUT}{name}_coat{i}.png')
def cards(D, n, dens, length, width, tex):
    """hair cards: root, direction, hair length; tex = (points, uv) to find the coat's colour at the root"""
    P, N, W = D['hiP'], D['hiN'], D['hiW']; i = R.choice(len(P), n, replace=False, p=dens / dens.sum()); p, nn = P[i], N[i]; w = W[i]; V = flow(p, nn, w); lift = .3 + .25 * R.random(n); d = V + nn * lift[:, None]; d /= np.linalg.norm(d, axis=1, keepdims=True); s = np.cross(nn, V); s += nn * R.normal(0, .35, n)[:, None]; s /= np.linalg.norm(s, axis=1, keepdims=True); l = length[i] * (.75 + .5 * R.random(n)); wd = width * (.7 + .6 * R.random(n)); root = p - nn * .004 - d * (l * .2)[:, None]
    q = np.stack([root - s * wd[:, None] / 2, root + s * wd[:, None] / 2, root + s * wd[:, None] * .4 + d * l[:, None], root - s * wd[:, None] * .4 + d * l[:, None]], 1).reshape(-1, 3); col = R.integers(0, 4, n); flip = R.random(n) < .5; u0, u1 = (col + flip) / 4, (col + 1 - flip) / 4; cu = np.stack([np.stack([u0, np.zeros(n)], 1), np.stack([u1, np.zeros(n)], 1), np.stack([u1, np.ones(n)], 1), np.stack([u0, np.ones(n)], 1)], 1).reshape(-1, 2)
    uv = tex[1][cKDTree(tex[0]).query(p)[1]]; r = lambda a: np.repeat(a, 4, 0); F = (np.arange(n)[:, None, None] * 4 + np.array([[0, 1, 2], [0, 2, 3]])).reshape(-1, 3); Jx, Wx = top4(W[i]); return dict(P=q, N=r(nn), U=r(uv), Q=cu, J=r(Jx), W=r(Wx), F=F)
def ball(c, r, ax, joint, n=8, m=4):
    """a cap of a ball looking along ax; Q = place on the eye, -1..1"""
    ax = ax / np.linalg.norm(ax); u = np.cross([0, 1, 0], ax); u /= np.linalg.norm(u); v = np.cross(ax, u); P, N, Q = [], [], []
    for i in range(m + 1):
        a = i / m * 1.45
        for k in range(n): t = k / n * 2 * np.pi; d = ax * np.cos(a) + (u * np.cos(t) + v * np.sin(t)) * np.sin(a); N.append(d); P.append(c + d * r); Q.append([np.cos(t) * np.sin(a), np.sin(t) * np.sin(a)])
    F = [[i * n + k, (i + 1) * n + k, (i + 1) * n + (k + 1) % n] for i in range(m) for k in range(n)] + [[i * n + k, (i + 1) * n + (k + 1) % n, i * n + (k + 1) % n] for i in range(1, m) for k in range(n)]; z = len(P); return dict(P=np.array(P), N=np.array(N), U=np.zeros((z, 2)), Q=np.array(Q) * .5 + .5, J=np.tile([JI[joint], 0, 0, 0], (z, 1)).astype(np.uint8), W=np.tile([1., 0, 0, 0], (z, 1)), F=np.array(F))
def join(L):
    o = 0; r = {k: [] for k in 'PNUQJWFK'}
    for kind, d in L:
        for k in 'PNUQJW': r[k].append(d[k])
        r['F'].append(d['F'] + o); r['K'].append(np.full(len(d['P']), kind)); o += len(d['P'])
    return {k: np.concatenate(v) for k, v in r.items()}
def maps(D):
    W = np.zeros((len(D['P0']), 32), np.float32); np.put_along_axis(W, D['J0'].astype(int), D['W0'].astype(np.float32), 1); A = np.concatenate([D['P0'], D['N0'], W], 1); M, K = raster(D['U0'], D['F0'], A); Y, X = np.nonzero(K); Q = M[K]; N = Q[:, 3:6] / np.linalg.norm(Q[:, 3:6], axis=1, keepdims=True); return K, Q[:, :3], N, Q[:, 6:], np.stack([(X + .5) / S, (Y + .5) / S], 1)
part = lambda W, *n: W[:, [JI[x] for x in n]].sum(1)
def dog():
    D = dict(np.load(OUT + 'dog.npz')); im = np.asarray(Glb('c421cc55').img(0).convert('RGB'), np.float32) / 255; dp, dc = dense(D, im, 700000); K, P, N, W, uv = maps(D); q = cKDTree(dp).query(P, k=5, workers=2)[1]; scan = np.median(dc[q], 1); lum = scan.mean(1); x, y, z = P.T; ax = abs(x)
    V = flow(P, N, W); fine = strands(P, V, 520, .009, 11); long = strands(P, V, 260, .016, 11); clump = strands(P, V, 60, .03); head, ears, tail = part(W, 'head', 'jaw'), part(W, 'earL', 'earL2', 'earR', 'earR2'), part(W, 'tail1', 'tail2', 'tail3', 'tail4'); paw = sm(.13, .05, y + (noise(P, 30) - .5) * .05)
    face = head * sm(.36, .40, z); nose_c = np.array([-.013, .578, .533]); E = [] # the scanned head looks a little to its right
    for e, q in zip(D['eyes'], (1, -1)): # out of the socket of the rig, forward and to the side, up to the skin
        d = np.array([.62 * q, .06, .78]); d /= np.linalg.norm(d); r = P - e; t = r @ d; b = (np.linalg.norm(r - t[:, None] * d, axis=1) < .006) & (t > 0) & (t < .05); E.append(P[b][np.argmax(t[b])])
    E = np.array(E); D['eyes'] = E; print('nose', nose_c, 'eyes', E)
    nose = sm(.024, .018, np.linalg.norm((P - nose_c) * [1, 1.1, .9], axis=1)); mouth = face * sm(.16, .06, lum) * sm(.63, .60, y); inside = face * sm(.12, .2, scan[:, 0] - scan[:, 1]) * sm(.588, .572, y) * sm(.478, .492, z) * sm(.034, .026, ax)
    eye = np.min([np.linalg.norm(P - e, axis=1) for e in D['eyes']], 0); rim = sm(.0185, .0125, eye); shade = 1 + fine * .085 + long * .06 + clump * .03; under = sm(.3, -.5, N[:, 1]) * (1 - paw); belly = sm(.40, .33, y) * sm(-.02, -.5, N[:, 1]) * (1 - part(W, 'fl_fore', 'fr_fore', 'hl_shin', 'hr_shin', 'hl_hock', 'hr_hock')); chest = sm(.12, .2, z) * sm(.2, .7, N[:, 2]) * sm(.52, .44, y) * sm(.075, .045, ax + (noise(P, 25) - .5) * .05); blaze = head * sm(.017, .009, ax + (noise(P, 40) - .5) * .012) * sm(.1, .4, N[:, 1] + N[:, 2] * .5); muz = face * sm(.45, .485, z); back = sm(.40, .50, y + (noise(P, 16) - .5) * .09) * (1 - head) * sm(-.3, .5, N[:, 1] + .35); inner = ears * sm(.1, .6, N[:, 2]); sock = sm(.60, .50, noise(P, 9))
    big = fbm(P * [1, 1, .8] + 2.1, 7, 2); L = []
    def done(C, dark=.03, s=1.): # what every dog has: nose, eye rims, lips, tongue, dirt on the feet
        C = C * (1 + (shade - 1) * s)[:, None]; C = mix(C, C * [.72, .66, .58], paw * .45 * sm(.03, .0, y)); C = mix(C, [.045, .035, .032], np.maximum(rim * .92, mouth * .85)); C = mix(C, [.55, .22, .22], inside * .9); C = mix(C, [.03, .028, .03], nose); L.append(C)
    done(np.clip(scan * 1.12 * [1.04, 1, .95] + .012, 0, 1)) # the scanned dog's own black and tan
    C = np.tile([.60, .435, .27], (len(P), 1)); C = mix(C, [.76, .64, .49], np.clip(belly + under * .45 + chest * .8 + paw * .4, 0, 1)); C = mix(C, [.44, .295, .18], np.clip(back * .5 + sm(.05, .3, tail) * .25, 0, 1)); C = mix(C, [.24, .17, .125], np.clip(muz * .75 + ears * .65, 0, 1)); C = mix(C, [.50, .37, .3], inner * .5); done(C) # yellow, dark muzzle
    spots = np.maximum(sm(.525, .555, big), np.maximum(ears, head * sm(.018, .034, ax + (noise(P, 30) - .5) * .02) * sm(.46, .42, z))); C = np.tile([.80, .765, .70], (len(P), 1)); C = mix(C, [.70, .64, .56], under * .5); C = mix(C, [.50, .31, .175], spots); C = mix(C, [.42, .25, .14], spots * back * .5); done(C) # white with ginger patches
    C = np.tile([.072, .062, .056], (len(P), 1)); C = mix(C, [.13, .098, .075], np.clip(under * .6 + clump * .12, 0, 1)); C = mix(C, [.78, .75, .70], np.clip(chest + sm(.085, .05, y + (noise(P, 40) - .5) * .05) + sm(.93, .99, part(W, 'tail4')) * sm(.4, .6, noise(P, 20)), 0, 1)); done(C, s=2.6) # black, white shirt and socks
    band = sm(-.2, .9, fine * .5 + long * .8); C = np.tile([.40, .35, .295], (len(P), 1)); C = mix(C, [.20, .175, .155], np.clip(back * .85 + ears * .5 + tail * .45, 0, 1) * (.45 + .55 * band)); C = mix(C, [.70, .65, .575], np.clip(belly + under * .7 + chest + paw * .6 + muz * .5 + face * sm(.03, .045, ax) * .4, 0, 1)); done(C, s=1.35) # wolf grey
    st = sm(-.2, 1.1, np.sin((z + (noise(P, 13) - .5) * .20 + y * .3) * 230) * noise(P, 21) * 1.5 + (noise(P, 85) - .5) * 1.9 + long * .25); C = mix(np.tile([.30, .20, .125], (len(P), 1)), [.115, .085, .065], st * .75 * (1 - head * .6)); wh = np.clip(chest + blaze + muz * sm(.03, .02, ax) + sm(.17, .13, y + (noise(P, 22) - .5) * .09) + belly + sm(.02, .06, z - .21) * sm(.27, .31, z + 0) * 0, 0, 1); C = mix(C, [.80, .76, .70], wh); C = mix(C, [.13, .09, .07], ears * .6); done(C) # brindle and white
    for i, C in enumerate(L): out('dog', i, K, C, np.maximum(nose, inside))
    H = D['hiW']; hp = D['hiP']; hd, er, tl = part(H, 'head', 'jaw'), part(H, 'earL', 'earL2', 'earR', 'earR2'), part(H, 'tail1', 'tail2', 'tail3', 'tail4'); feet = part(H, 'fl_paw', 'fr_paw', 'hl_paw', 'hr_paw', 'fl_wrist', 'fr_wrist', 'hl_hock', 'hr_hock', 'fl_fore', 'fr_fore'); nz = D['hiN']; nk = part(H, 'neck', 'chest') * sm(.1, .25, hp[:, 2]); dens = (.55 + 1.3 * tl + 1. * nk + .8 * sm(-.2, -.8, nz[:, 1]) - .35 * er) * (1 - .97 * hd * sm(.37, .41, hp[:, 2])) * (1 - .82 * feet); ln = .030 + .016 * nk + .022 * tl + .012 * sm(-.3, -.9, nz[:, 1]) - .014 * er - .012 * hd - .010 * feet
    parts = [(1, cards(D, 1180, dens, np.maximum(ln, .012), .026, (P, uv)))]
    for e, s in zip(D['eyes'], (1, -1)):
        near = np.linalg.norm(hp - e, axis=1) < .013; n = nz[near].mean(0) if near.any() else np.array([s, 0, 1.]); n = n / np.linalg.norm(n); c = hp[near][np.argsort(-(hp[near] @ n))[:40]].mean(0) if near.any() else e; c = e + n * ((c - e) @ n); parts.append((2, ball(c - n * .0062, .0094, n, 'head')))
    # the tag: a yellow plate hanging on the left ear, front and back
    t = part(H, 'earL', 'earL2') > .8; ep, en = hp[t], nz[t]; f = en[:, 2] > .5; c = ep[f][np.argmin(np.linalg.norm(ep[f] - (ep[f].mean(0) + [.004, .002, 0]), axis=1))]; n = en[np.linalg.norm(ep - c, axis=1) < .012]; n = n[n[:, 2] > 0].mean(0); n /= np.linalg.norm(n); u = np.cross([0, 1, 0], n); u /= np.linalg.norm(u); v = np.cross(n, u); c = c + n * .004; G = []
    pl = [(-.013, -.030), (.013, -.030), (.016, -.004), (.006, .008), (-.006, .008), (-.016, -.004)]; p0 = [c + u * a + v * b + n * .003 for a, b in pl]; p1 = [c + u * a + v * b - n * .001 for a, b in pl]; Pp = np.array(p0 + p1); Fp = np.array([[0, i, i + 1] for i in range(1, 5)] + [[6, 6 + i + 1, 6 + i] for i in range(1, 5)]); Np = np.array([n] * 6 + [-n] * 6); Qp = np.array(pl * 2) * 25 + .5; parts.append((3, dict(P=Pp, N=Np, U=np.zeros((12, 2)), Q=np.clip(Qp, 0, 1), J=np.tile([JI['earL'], 0, 0, 0], (12, 1)).astype(np.uint8), W=np.tile([1., 0, 0, 0], (12, 1)), F=Fp))); print('tag', c, n)
    np.savez_compressed(OUT + 'dog_parts.npz', **join(parts))
def cat():
    D = dict(np.load(OUT + 'cat.npz')); g = Glb('0ab14bf9'); im = np.asarray(g.img(1).convert('RGB'), np.float32) / 255; dp, dc = dense(D, im, 700000); K, P, N, W, uv = maps(D); src = dc[cKDTree(dp).query(P, k=4, workers=2)[1]].mean(1); x, y, z = P.T; ax = abs(x); eyes = np.array([[q * .0222, .3664, .2185, .0125] for q in (1, -1)]) # in the two sockets of the scan; the file's own balls float before them
    V = flow(P, N, W); fine = strands(P, V, 520, .007); long = strands(P, V, 200, .013); sh = 1 + fine * .09 + long * .07; head, tail = part(W, 'head'), part(W, 'tail1', 'tail2', 'tail3', 'tail4'); lum = src.mean(1); sat = src.max(1) - src.min(1); red = sm(.10, .24, sat); eye = np.min([np.linalg.norm(P - e[:3], axis=1) / max(e[3], .008) for e in eyes], 0); rim = sm(1.45, 1.1, eye); zt = P[head > .5][:, 2].max(); ny = P[(P[:, 2] > zt - .006)][:, 1].mean(); nose = sm(.0095, .006, np.linalg.norm(P - [0, ny + .002, zt - .002], axis=1)); paw = sm(.05, .02, y); L = []
    def done(C, pink=(.62, .36, .34), s=1.): C = C * (1 + (sh - 1) * s)[:, None]; C = mix(C, [.06, .05, .045], rim * .9); L.append(mix(C, pink, nose))
    stripe = sm(-.1, .75, np.sin((z * .9 + y * .35 * np.sign(z + .1) + (noise(P, 16) - .5) * .05) * 190) + (noise(P, 70) - .5) * 1.2) * (1 - head) + head * sm(.2, .8, np.sin(ax * 260 + y * 60)) * sm(.33, .37, y); under = np.clip(sm(-.1, -.7, N[:, 1]) + sm(.21, .16, y) * sm(.05, .3, N[:, 2]), 0, 1); tl = tail * sm(-.1, .5, np.sin(z * 150 + y * 80)); stripe = np.maximum(stripe * (1 - tail), tl)
    done(np.clip(src * [1.02, .97, .9], 0, 1)) # ginger and white, as he was photographed
    grey = lum[:, None] * np.array([.92, .86, .78]) * .95; C = np.where(red[:, None] > .5, grey, src * [.97, .95, .91]); C = mix(C, [.13, .115, .10], red * stripe * .8); done(C) # grey tabby, white below
    C = mix(np.clip(src * [.97, .95, .91], 0, 1), [.045, .042, .045], sm(.35, .6, red)); done(C, (.12, .08, .08), 1.5) # black and white
    C = mix(np.tile([.42, .345, .26], (len(P), 1)), [.64, .56, .46], under); C = mix(C, [.115, .09, .07], stripe * .85 * (1 - under * .7)); C = mix(C, [.12, .10, .08], sm(.022, .012, ax) * sm(.5, .9, N[:, 1]) * (1 - head) * .8); C = mix(C, [.72, .67, .6], head * sm(zt - .03, zt - .015, z) * sm(ny + .012, ny, y)); done(C) # plain tabby
    for i, C in enumerate(L): out('cat', i, K, C, nose)
    H, hp, nz = D['hiW'], D['hiP'], D['hiN']; hd, tl = part(H, 'head'), part(H, 'tail1', 'tail2', 'tail3', 'tail4'); dens = (.6 + 1.6 * tl + .6 * sm(-.2, -.8, nz[:, 1])) * (1 - .96 * hd * sm(.2, .23, hp[:, 2])) * sm(.05, .12, hp[:, 1] + tl); parts = [(1, cards(D, 700, dens, .014 + .009 * tl, .011, (P, uv)))]
    for e, s in zip(eyes, (1, -1)): parts.append((2, ball(e[:3], e[3], np.array([.5 * s, .05, 1.]), 'head', 10, 4)))
    np.savez_compressed(OUT + 'cat_parts.npz', **join(parts))
def hair():
    """four tufts, root at the top row: white strands on nothing"""
    A = np.zeros((256, 512), np.float32)
    for c in range(4):
        for _ in range(95):
            x0 = R.normal(.5, .19); l = R.uniform(.45, .98) * (1 - 1.1 * abs(x0 - .5)); b = R.normal(0, .12) + (x0 - .5) * .35; t = np.linspace(0, 1, 260); X = (x0 + b * t ** 1.7) * 128; Y = t * l * 255; w = 1.25 * (1 - t) ** .6 + .25
            for k in range(-2, 3): xi = np.floor(X).astype(int) + k; ok = (xi >= 1) & (xi < 127); v = np.clip(w - abs(X - xi - .5) + .5, 0, 1); np.maximum.at(A, (Y[ok].astype(int), c * 128 + xi[ok]), v[ok])
    Image.fromarray((np.clip(A, 0, 1) * 255).astype(np.uint8)).save(OUT + 'hair.png')
if __name__ == '__main__':
    for f in sys.argv[1:] or ['dog', 'cat', 'hair']: globals()[f]()
