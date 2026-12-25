# The rider: MakeHuman man (CC0) in hoodie, jeans and trainers, built with the passers-by tools and saved as one skinned mesh on the 22 joints of notes/moves.md.
import sys, os, io; os.environ.setdefault('OPENBLAS_NUM_THREADS', '2'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import people_build as B
from people_build import *
B.OUT = '/home/user/assets/bike/out/'; os.makedirs(B.OUT, exist_ok=True)
from bike_lib import Glb, thin
import numpy as np
import people_extra as X
if '-pack' not in sys.argv:
    B.body('rider', skin='young_caucasian_male', b=dict(gender=1, age=.56, muscle=.58, weight=.46, height=.5, extra={'nose/nose-hump-incr': .35}), hands=1.12, mood='calm', brow='eyebrow007', S=2048,
        items=[('punkduck_male_classic_jeans', BOT, dict(rough=.85, gray=1)), ('elvs_hooded_sweat_jacket1', TOP, dict(rough=.95, over=.10, fn=X.chain(X.flat(), X.folds(.13, 1.0, 2048), X.weave(2048)))), ('culturalibre_sneakers', FIX, dict(rough=.6)), ('short02', HAIR, dict(rough=.55, alpha=True, gray=.8, scale=1.2))])
z = np.load(B.OUT + 'rider.npz'); P, N, U, W, ao, R, F, K = (z[k] for k in ('P', 'N', 'U', 'W', 'ao', 'R', 'F', 'K')); names = [str(n) for n in z['names']]
a = np.asarray(Image.open(B.OUT + 'rider_a.png')).astype(float) / 255; n = np.asarray(Image.open(B.OUT + 'rider_n.png')); S = 1024
# grey cloth gets its colours here: region by region over the atlas
reg = np.zeros(a.shape[:2], np.uint8) + 255
from PIL import ImageDraw
im = Image.fromarray(reg); d = ImageDraw.Draw(im); sz = a.shape[0]
for f in F: d.polygon([tuple(U[i] * sz) for i in f], fill=int(R[f[0]]), outline=int(R[f[0]]))
reg = np.asarray(im); from scipy import ndimage
idx = ndimage.distance_transform_edt(reg == 255, return_distances=False, return_indices=True); reg = reg[idx[0], idx[1]]
tint = {TOP: (0x4b, 0x4f, 0x55), BOT: (0x48, 0x62, 0x88), HAIR: (0x2c, 0x1d, 0x13)}; rgb = lin(a[..., :3])
for k, c in tint.items(): m = reg == k; rgb[m] *= lin(np.array(c) / 255) / (.4 if k != HAIR else .3)
a[..., :3] = srgb(np.clip(rgb, 0, 1)); hair = np.isin(R[F[:, 0]], [HAIR])
def webp(a, q, s): b = io.BytesIO(); Image.fromarray(a).resize((s, s), Image.LANCZOS).save(b, 'WEBP', quality=q, method=6); return b.getvalue()
g = Glb(); A8 = (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8); i0 = g.image(webp(A8, 86, 2048)); nz = np.sqrt(np.clip(1 - ((n[..., :2] / 127.5 - 1) ** 2).sum(-1), 0, 1)); nn = n.copy(); nn[..., 2] = (nz * 127.5 + 127.5).astype(np.uint8); i1 = g.image(webp(nn[..., :3], 88, 1024)); orm = np.stack([n[..., 2] * 0 + 255, n[..., 2], n[..., 2] * 0], -1).astype(np.uint8); i2 = g.image(webp(orm, 80, 512))
kw = dict(normalTexture=dict(index=i1)); pb = lambda: dict(baseColorTexture=dict(index=i0), metallicRoughnessTexture=dict(index=i2), metallicFactor=0, roughnessFactor=1)
m0 = g.mat(name='rider', pbrMetallicRoughness=pb(), **kw); m1 = g.mat(name='riderHair', pbrMetallicRoughness=pb(), alphaMode='MASK', alphaCutoff=.45, doubleSided=True, **kw)
from scipy.spatial import cKDTree
BODY = dict(gender=1, age=.56, muscle=.58, weight=.46, height=.5, extra={**B.MAN, 'nose/nose-hump-incr': .35}); J = B.M.joints(B.M.shape(**BODY)); u = lambda v: v / np.linalg.norm(v)
j = lambda n: J['joint-l-' + n]; f1, f4 = j('finger-2-1'), j('finger-5-1'); fd = u((f1 + f4) / 2 - j('hand')); ac = u(f4 - f1); pn = u(np.cross(fd, ac)); ac = np.cross(pn, fd); hand = dict(finger=fd.round(4).tolist(), little=ac.round(4).tolist(), back=pn.round(4).tolist()); print(hand)  # frame of the left hand at rest
k0 = 1.78 / P[:, 1].max(); P = P * k0; rest = z['rest'] * k0
def light(P, F, U, tris):  # thinned with its texture places kept: welds the seams, collapses edges, splits again
    q, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); inv = inv.ravel(); f = inv[F]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); F, f = F[ok], f[ok]
    me = bpy.data.meshes.new('l'); me.from_pydata(q.tolist(), [], f.tolist()); uv = me.uv_layers.new(name='u'); L = np.zeros(len(me.loops), int); assert len(L) == f.size; uv.data.foreach_set('uv', U[F.ravel()].ravel()); o = bpy.data.objects.new('l', me); bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / len(f)); m.use_symmetry = False; me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles()
    p = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', p); p = p.reshape(-1, 3); vi = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); u = np.zeros(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2); t = np.zeros(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', t)
    n = np.zeros_like(p); tv = vi[t].reshape(-1, 3); c = np.cross(p[tv[:, 1]] - p[tv[:, 0]], p[tv[:, 2]] - p[tv[:, 0]]); [np.add.at(n, tv[:, i], c) for i in range(3)]; n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
    _, fi, iv = np.unique(np.concatenate([vi[:, None], np.round(u * 65535).astype(int)], 1), axis=0, return_index=True, return_inverse=True); return p[vi[fi]], n[vi[fi]], u[fi], iv.ravel()[t].reshape(-1, 3)
WANT = dict(skin=6400, punkduck_male_classic_jeans=2700, elvs_hooded_sweat_jacket1=5600, culturalibre_sneakers=2200)
for nm, is_h, mt in (('body', False, m0), ('hair', True, m1)):
    acc = [[], [], [], [], [], []]; o = 0
    for i, c in enumerate(names):
        if c == 'phone': continue
        f = F[K == i]
        if 'jeans' in c: hem = P[np.unique(F[K == names.index('elvs_hooded_sweat_jacket1')]), 1].min(); f = f[P[f, 1].mean(1) < hem + .055]
        if not len(f) or (R[f[0, 0]] == HAIR) != is_h: continue
        if c in WANT: p, n, u, t = light(P, f, U, WANT[c]); src = np.unique(f); j = src[cKDTree(P[src]).query(p)[1]]
        else: j = np.unique(f); q = np.full(len(P), -1); q[j] = np.arange(len(j)); p, n, u, t = P[j], N[j], U[j], q[f]
        for l, v in zip(acc, (p, n, u, t + o, W[j], ao[j])): l.append(v)
        o += len(p)
    p, n, u, f, w, ac = (np.concatenate(l) for l in acc); g.mesh(nm, p, n, f, uv=u, mat=mt); o = np.argsort(-w, 1)[:, :4]; v = np.take_along_axis(w, o, 1); v /= v.sum(1)[:, None]; at = g.j['meshes'][-1]['primitives'][0]['attributes']
    v8 = np.round(v * 255).astype(int); v8[:, 0] += 255 - v8.sum(1); at['JOINTS_0'] = g.acc(o.astype(np.uint8), 5121, 'VEC4', False, 4); at['WEIGHTS_0'] = g.acc(v8.astype(np.uint8), 5121, 'VEC4', True, 4); c = (.35 + .65 * np.clip(ac, 0, 1))[:, None] * np.where((w[:, 9] + w[:, 13] > .5)[:, None], [.10, .115, .10], [1, 1, 1]); at['COLOR_0'] = g.acc(np.round(np.concatenate([c, c[:, :1] * 0 + 1], 1) * 255).astype(np.uint8), 5121, 'VEC4', True, 4); print(nm, len(f))
g.j['scenes'][0]['extras'] = dict(rest=rest.round(4).tolist(), hand=hand); g.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../site/models/bike_rider.glb'))
