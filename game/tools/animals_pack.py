"""Animals, step 5: everything into site/models/animal-kit.bin (header + arrays) and animal-*.webp"""
import json, struct, sys, numpy as np
from PIL import Image
sys.path.insert(0, __file__.rsplit('/', 1)[0]); from animals_mesh import OUT
SITE = '/home/user/biketbilisi/site/models/'; body = bytearray(); H = {}
def put(a): global body; o = len(body); b = a.tobytes(); body += b + b'\0' * (-len(b) % 4); return [o, a.size]
def geo(P, N, U, F, K, Q=None, J=None, W=None):
    lo, s = P.min(0), np.ptp(P, 0).max(); g = dict(n=len(P), lo=[float(x) for x in lo], s=float(s)); q = np.zeros((len(P), 4), np.uint16); q[:, :3] = np.round((P - lo) / s * 65535); q[:, 3] = K[:, 0] if J is not None else np.round(np.clip(K[:, 0], 0, 1) * 65535); g['P'] = put(q); n = np.zeros((len(P), 4), np.int8); n[:, :3] = np.round(N * 127); n[:, 3] = 0 if J is not None else np.round(K[:, 1]) * 127; g['N'] = put(n); g['U'] = put(np.round(np.clip(U, 0, 1) * 65535).astype(np.uint16))
    if Q is not None: g['Q'] = put(np.round(np.clip(Q, 0, 1) * 255).astype(np.uint8).reshape(-1, 2).repeat(1, 0))
    if J is not None: w = np.round(W * 255).astype(int); w[np.arange(len(w)), w.argmax(1)] += 255 - w.sum(1); g['J'] = put(J.astype(np.uint8)); g['W'] = put(w.astype(np.uint8))
    g['F'] = put(F.astype(np.uint16)); g['tri'] = len(F); return g
for a, coats in (('dog', 6), ('cat', 4)):
    D, X, C = (dict(np.load(OUT + a + x + '.npz')) for x in ('', '_parts', '_clips')); L = []
    for l in range(3):
        n = len(D[f'P{l}']); A = [D[f'P{l}'], D[f'N{l}'], D[f'U{l}'], D[f'F{l}'], np.zeros((n, 1)), np.zeros((n, 2)), D[f'J{l}'], D[f'W{l}']]
        if l < 2: # near: hair, eyes and tag; middle: the tag and the eyes only
            k = X['K']; use = np.ones(len(k), bool) if l == 0 else k > 1; mp = np.cumsum(use) - 1; F = X['F'][use[X['F']].all(1)]; F = mp[F] + n; A = [np.concatenate(q) for q in ((A[0], X['P'][use]), (A[1], X['N'][use]), (A[2], X['U'][use]), (A[3], F), (A[4], k[use][:, None]), (A[5], X['Q'][use]), (A[6], X['J'][use]), (A[7], X['W'][use]))]
        L.append(geo(*A)); print(a, l, L[-1]['n'], L[-1]['tri'])
    R = {}; y = 0; M = []
    for k, c in C.items(): n, d, v, lp = k.split('|'); R[n] = dict(y=y, n=len(c), dur=float(d), speed=float(v), loop=int(lp)); y += len(c); M.append(c)
    H[a] = dict(lod=L, clips=R, rows=y, m=put(np.concatenate(M).astype(np.float16)), neck=[float(x) for x in D['rest'][3]], coats=coats)
    for i in range(coats): Image.open(f'{OUT}{a}_coat{i}.png').resize((768, 768), Image.LANCZOS).save(f'{SITE}animal-{a}{i}.webp', quality=80, method=6)
B = dict(np.load(OUT + 'birds.npz')); LAY = ['pigeonF', 'gullF', 'crowF', 'pigeonG', 'crowG', 'magpieG', 'magpieF']; H['birds'] = {}
for i, n in enumerate(LAY):
    for k in (n, n + 'Far'): H['birds'][k] = dict(geo(*[B[f'{k}_{q}'] for q in range(5)]), layer=i, h=[float(x) for x in B[n + 'H_0']]); print(k, H['birds'][k]['tri'])
S = Image.new('RGB', (512, 512 * len(LAY))); [S.paste(Image.open(f'{OUT}bird_{n}.png').convert('RGB'), (0, 512 * i)) for i, n in enumerate(LAY)]; S.save(SITE + 'animal-birds.webp', quality=82, method=6); Image.open(OUT + 'hair.png').resize((256, 128), Image.LANCZOS).save(SITE + 'animal-hair.webp', quality=70)
h = json.dumps(H, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(SITE + 'animal-kit.bin', 'wb').write(struct.pack('<I', len(h)) + h + bytes(body)); print('kit', len(body) // 1024, 'KB')
