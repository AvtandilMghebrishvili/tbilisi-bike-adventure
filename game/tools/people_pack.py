"""out/<id>.npz + atlases -> site/models/people.bin (all geometry, three levels sharing one vertex list) and people_<id>_{a,n}.webp"""
import sys, os, json, struct, subprocess, tempfile, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
A = os.environ.get('PEOPLE_ASSETS', '/home/user/assets/people'); OUT = A + '/out/'; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); DST = os.environ.get('PEOPLE_DST', ROOT + '/site/models/')
JS = r'''
import fs from 'fs'; import { MeshoptSimplifier as S } from 'MESHOPT'; await S.ready; S.useExperimentalFeatures = true;
const dir = process.argv[2], J = JSON.parse(fs.readFileSync(dir + '/in.json')), rd = (f, C) => { const b = fs.readFileSync(dir + '/' + f); return new C(b.buffer, b.byteOffset, b.length / C.BYTES_PER_ELEMENT); };
const P = rd('p', Float32Array), At = rd('a', Float32Array); const out = [];
for (const c of J.parts) { const I = rd('i' + c.i, Uint32Array); const L = [];
  J.targets.forEach((_, l) => { const n = Math.min(I.length, c.t[l] * 3); let r = I; if (n < 3) r = new Uint32Array(); else if (n < I.length) { const w = [.5, .5, .5, c.uv, c.uv]; const go = (e, fl) => S.simplifyWithAttributes(I, P, 3, At, 5, w, null, n, e, fl)[0];
    for (const e of [.004, .008, .015, .03, .06, .12, 1]) { r = go(e, l ? ['Permissive'] : []); if (r.length <= n * 1.12) break; } if (!l && r.length > n * 1.3) r = go(1, ['Permissive']); if (n > 11 && (l ? r.length > n * 1.5 || r.length < n * .5 : r.length < n * .3)) { let b = null; for (const e of [.05, .1, .2, .4, 1]) { const q = S.simplifySloppy(I, P, 3, null, n, e)[0]; if (q.length >= n * .35) b = q; if (q.length <= n * 1.2 && b) break; } if (!b) { const k = Math.ceil(I.length / n); b = []; for (let i = 0; i + 2 < I.length; i += 3 * k) b.push(I[i], I[i + 1], I[i + 2]); } r = b; } } L.push([...r]); }); out.push(L); }
fs.writeFileSync(dir + '/out.json', JSON.stringify(out));
'''.replace('MESHOPT', ROOT + '/node_modules/meshoptimizer/index.js' if os.path.exists(ROOT + '/node_modules/meshoptimizer/index.js') else ROOT + '/node_modules/meshoptimizer/meshopt_simplifier.js')

def share(names, size, area, bias):
    """splits a triangle budget by surface, faces and hands first"""
    w = np.sqrt(area) * bias; return w
def pack(id, budgets):
    z = np.load(OUT + id + '.npz'); P = z['P'].astype('f4'); N = z['N'].astype('f4'); U = z['U'].astype('f4'); F = z['F']; K = z['K']; names = [str(n) for n in z['names']]; reg = z['R'].copy(); e = np.unique(F[K == names.index('eyes')]); reg[e] = 7; ey = P[e]; sk = np.unique(F[K == names.index('skin')])
    # lids: the eyeball itself is painted shut from above, in the colour of the skin over it (see people.js)
    c = np.array([abs(ey[:, 0]).mean(), (ey[:, 1].max() + ey[:, 1].min()) / 2, ey[:, 2].max()]); d = np.linalg.norm((P[sk] - c - [0, .013, 0]) * [1, 1, .5], axis=1); im = np.asarray(Image.open(f'{OUT}{id}_a.png').convert('RGB')) / 255.; u = U[sk[np.argsort(d)[:12]]]; q = im[np.clip((u[:, 1] * im.shape[0]).astype(int), 0, im.shape[0] - 1), np.clip((u[:, 0] * im.shape[1]).astype(int), 0, im.shape[1] - 1)]; eye = [round(float(x), 5) for x in [c[1], *(np.median(q, 0) ** 2.2)]]; print(id, 'eye', eye)
    ar = []; n0 = []; B = []
    for i, n in enumerate(names):
        f = F[K == i]; ar.append(np.linalg.norm(np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]]), axis=1).sum() / 2); n0.append(len(f)); R = int(z['R'][f[0, 0]])
        big = len(f) > 300 or R in (2, 4) or n in ('strap', 'phone'); B.append([1 if n == 'phone' else 3 * (l < 1) + 1 * (l == 1) for l in range(3)] if not big and R != 1 and 'eye' not in n else [{'skin': 2.8, 'eyes': 1.2}.get(n, .9 if 'eyebrow' in n or 'lash' in n else 2.2 if R == 1 else .75 if 'shoe' in n or 'sneak' in n or 'boot' in n else 1.5 if R == 2 else 1.4 if n.startswith(('mindfront_knitted_sw', 'janexx')) else 1), {'skin': 1.5, 'eyes': 0}.get(n, 0 if 'eyebrow' in n or 'lash' in n else 1.3 if R == 1 else .8 if 'shoe' in n else 1.1), {'skin': .9, 'eyes': 0}.get(n, 0 if 'eyebrow' in n or 'lash' in n else .9 if R == 1 else 1)][:3])
    for i, n in enumerate(names):   # far away only the silhouette counts
        if n.startswith(('mindfront_knitted_sweater', 'elvs_male_shirt', 'phone')) and int(z['R'][F[K == i][0, 0]]) != 1 and int(z['R'][F[K == i][0, 0]]) != 2: B[i][2] = 0
        if n == 'skin': B[i][2] = 1.5
    ar = np.array(ar); n0 = np.array(n0); B = np.array(B); T = []
    for l, b in enumerate(budgets):
        w = np.sqrt(np.maximum(ar, .012 if l == 0 else 0)) * B[:, l]; t = np.zeros(len(ar)); left = b; open_ = w > 0
        for _ in range(8):   # small parts keep all they have, the rest goes to the others
            q = np.where(open_, w, 0); q = left * q / max(q.sum(), 1e-9); full = open_ & (q >= n0)
            if not full.any(): t = np.where(open_, q, t); break
            t[full] = n0[full]; left -= n0[full].sum(); open_ &= ~full
        T.append(t.astype(int))
    with tempfile.TemporaryDirectory() as d:
        P.tofile(d + '/p'); np.concatenate([N, U], 1).astype('f4').tofile(d + '/a'); open(d + '/s.mjs', 'w').write(JS)
        for i in range(len(names)): F[K == i].astype('u4').tofile(f'{d}/i{i}')
        json.dump(dict(targets=list(budgets), parts=[dict(i=i, t=[int(T[l][i]) for l in range(len(budgets))], uv=1.) for i in range(len(names))]), open(d + '/in.json', 'w')); subprocess.run(['node', d + '/s.mjs', d], check=True); o = json.load(open(d + '/out.json'))
    L = [np.concatenate([np.array(p[l], int) for p in o]) for l in range(len(budgets))]
    order = np.unique(np.concatenate(L), return_index=True); used = order[0][np.argsort(order[1])]; m = np.full(len(P), -1); m[used] = np.arange(len(used)); L = [m[x] for x in L]
    P, N, U, W, ao, R = P[used], N[used], U[used], z['W'][used], z['ao'][used], reg[used]
    lo, hi = P.min(0), P.max(0); s = (hi - lo).max(); q = np.zeros((len(P), 4), 'u2'); q[:, :3] = np.round((P - lo) / s * 65535); q[:, 3] = R
    nn = np.zeros((len(P), 4), 'i1'); nn[:, :3] = np.round(N * 127); nn[:, 3] = np.round(np.clip(ao, 0, 1) * 127); uu = np.round(np.clip(U, 0, 1) * 65535).astype('u2')
    j = np.argsort(-W, axis=1)[:, :4]; w = np.take_along_axis(W, j, 1); w /= w.sum(1, keepdims=True); wi = np.floor(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(1)
    bufs = [q.tobytes(), nn.tobytes(), uu.tobytes(), j.astype('u1').tobytes(), wi.astype('u1').tobytes()] + [x.astype('u2').tobytes() for x in L]
    print(id, 'verts', len(P), 'tris', [len(x) // 3 for x in L], {n: [len(p[l]) // 3 for l in range(len(budgets))] for n, p in zip(names, o)}, 'uv', round(sum(map(len, bufs)) / 1024), 'KB'); return dict(id=id, eye=eye, n=len(P), lo=[float(x) for x in lo], s=float(s), idx=[len(x) for x in L], rest=[[round(float(v), 4) for v in p] for p in z['rest']], h=float(hi[1])), bufs

if __name__ == '__main__':
    import people_cast as C
    ids = [k for k in C.CAST if os.path.exists(OUT + k + '.npz') and k in (sys.argv[1:] or C.CAST)]; H = []; blob = b''; tot = 0
    for k in ids:
        h, b = pack(k, C.CAST[k].get('tris', (8300, 1700, 250))); h['at'] = len(blob)
        for x in b: blob += x + b'\0' * (-len(x) % 4)
        h.update({x: v for x, v in C.CAST[k].items() if x not in ('make', 'tris')}); H.append(h)
        for t, q in (('a', 82), ('n', 78)):
            f = f'{DST}people_{k}_{t}.webp'
            if not os.path.exists(f) or os.path.getmtime(f) < os.path.getmtime(f'{OUT}{k}_{t}.png'): Image.open(f'{OUT}{k}_{t}.png').save(f, quality=q, method=6, alpha_quality=70, exact=True)
            tot += os.path.getsize(f)
    J = json.dumps(H, separators=(',', ':'), ensure_ascii=False).encode(); J += b' ' * (-len(J) % 4); open(DST + 'people.bin', 'wb').write(struct.pack('<I', len(J)) + J + blob); print('bin MB', round((len(blob) + len(J)) / 1e6, 2), 'textures MB', round(tot / 1e6, 2))
