"""Animals, step 1: read the CC BY models, turn them to game axes (metres, z ahead, y up), thin them out, unwrap, carry skin weights over to one small skeleton.
Run: /home/user/assets/v/bin/python tools/animals_mesh.py  ->  /home/user/assets/animals/out/*.npz (then animals_paint.py, animals_clips.py, animals_pack.py)"""
import json, struct, sys, io, numpy as np, bpy, bmesh
from scipy.spatial import cKDTree
from PIL import Image
SRC, OUT = '/home/user/assets/animals/raw/', '/home/user/assets/animals/out/'
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
class Glb:
    def __init__(s, f):
        b = open(SRC + f + '.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.j = json.loads(b[20:20 + n]); s.b = b[28 + n:]
    def acc(s, i):
        a = s.j['accessors'][i]; v = s.j['bufferViews'][a['bufferView']]; t = np.dtype(CT[a['componentType']]); k = NC[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or k * t.itemsize; n = a['count']
        return np.lib.stride_tricks.as_strided(np.frombuffer(s.b, np.uint8, (n - 1) * st + k * t.itemsize, o), (n, k * t.itemsize), (st, 1)).copy().view(t).reshape(n, k)
    def img(s, i): v = s.j['bufferViews'][s.j['images'][i]['bufferView']]; o = v.get('byteOffset', 0); return Image.open(io.BytesIO(s.b[o:o + v['byteLength']]))
    def world(s):
        N = s.j['nodes']; W = {}
        def loc(n):
            if 'matrix' in n: return np.array(n['matrix']).reshape(4, 4).T
            m = np.eye(4); x, y, z, w = n.get('rotation', [0, 0, 0, 1]); m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(n.get('scale', [1, 1, 1])); m[:3, 3] = n.get('translation', [0, 0, 0]); return m
        def go(i, P): W[i] = P @ loc(N[i]); [go(c, W[i]) for c in N[i].get('children', [])]
        for r in s.j['scenes'][s.j.get('scene', 0)]['nodes']: go(r, np.eye(4))
        return W
def weld(P, tol=1e-6):
    q = np.round((P - P.min(0)) / tol).astype(np.int64); _, i, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); return i, inv.ravel()
def blender(P, F, UV=None):
    """mesh object from arrays; UV per vertex"""
    bpy.ops.wm.read_factory_settings(use_empty=True); m = bpy.data.meshes.new('m'); m.from_pydata(P.tolist(), [], F.tolist()); o = bpy.data.objects.new('m', m); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    if UV is not None:
        l = m.uv_layers.new(name='uv'); v = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', v); l.data.foreach_set('uv', UV[v].astype(np.float32).ravel())
    return o
def thin(o, ratio, weight=None):
    """collapse; weight (0..1 per vertex): where to keep more"""
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = ratio
    if weight is not None:
        g = o.vertex_groups.new(name='w'); [g.add([i], float(w), 'REPLACE') for i, w in enumerate(weight)]; d.vertex_group = 'w'; d.vertex_group_factor = 1; d.invert_vertex_group = True
    bpy.ops.object.modifier_apply(modifier='d')
def unwrap(o, ang=1.15):
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=ang, island_margin=.006, area_weight=.4, correct_aspect=True, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
def arrays(o):
    """split by uv: verts P, UV, faces, and index of the welded vertex; smooth normals of the welded mesh"""
    m = o.data; bm = bmesh.new(); bm.from_mesh(m); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(m); bm.free(); m.update()
    P = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', P); P = P.reshape(-1, 3); N = np.empty(len(P) * 3, np.float32); m.vertex_normals.foreach_get('vector', N); N = N.reshape(-1, 3)
    L = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', L); U = np.zeros(len(L) * 2, np.float32); m.uv_layers.active and m.uv_layers.active.data.foreach_get('uv', U); U = U.reshape(-1, 2)
    k = np.concatenate([L[:, None], np.round(U * 8192).astype(int)], 1); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); return P[L[i]], N[L[i]], U[i], inv.ravel().reshape(-1, 3), L[i]
def top4(W):
    J = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, J, 1); w[w < .03] = 0; w /= np.maximum(w.sum(1, keepdims=True), 1e-9); return J.astype(np.uint8), w
def carry(P, hiP, hiW, k=6):
    d, i = cKDTree(hiP).query(P, k=k); w = 1 / (d + 1e-5); w /= w.sum(1, keepdims=True); return (hiW[i] * w[..., None]).sum(1)

# ---- the shared skeleton: 32 joints
J = ['hip', 'waist', 'chest', 'neck', 'head', 'jaw', 'earL', 'earL2', 'earR', 'earR2', 'tail1', 'tail2', 'tail3', 'tail4'] + [a + b for a in ('fl_', 'fr_') for b in ('blade', 'upper', 'fore', 'wrist', 'paw')] + [a + b for a in ('hl_', 'hr_') for b in ('thigh', 'shin', 'hock', 'paw')]
JI = {n: i for i, n in enumerate(J)}
def dogjoint(n):
    n = n.rsplit('_', 1)[0]; s = 'l' if '.L' in n else 'r'
    T = {'spine.004': 'hip', 'spine.005': 'hip', 'spine.006': 'waist', 'spine.007': 'waist', 'spine.008': 'chest', 'spine.009': 'neck', 'spine.010': 'neck', 'spine.011': 'neck', 'spine.003': 'tail1', 'spine.002': 'tail2', 'spine.001': 'tail3', 'spine': 'tail4', 'ear.L': 'earL', 'ear.L.001': 'earL', 'ear.L.004': 'earL', 'ear.L.002': 'earL2', 'ear.L.003': 'earL2', 'ear.R': 'earR', 'ear.R.001': 'earR', 'ear.R.004': 'earR', 'ear.R.002': 'earR2', 'ear.R.003': 'earR2', 'jaw': 'jaw', 'chin': 'jaw', 'chin.001': 'jaw'}
    if n in T: return T[n]
    if n.startswith('lip.B'): return 'jaw'
    if n.startswith('breast'): return 'chest'
    if n.startswith('pelvis'): return 'hip'
    if n.startswith('shoulder'): return f'f{s}_blade'
    if n.startswith('front_thigh'): return f'f{s}_upper'
    if n.startswith('front_shin'): return f'f{s}_fore'
    if n.startswith('front_foot'): return f'f{s}_wrist'
    if n.startswith(('front_toe', 'f_')): return f'f{s}_paw'
    if n.startswith('thigh'): return f'h{s}_thigh'
    if n.startswith('shin'): return f'h{s}_shin'
    if n.startswith('foot'): return f'h{s}_hock'
    if n.startswith(('toe', 'r_')): return f'h{s}_paw'
    return 'head'
def dog():
    g = Glb('c421cc55'); s = g.j['skins'][0]; ib = g.acc(s['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float); C = [np.linalg.inv(m)[:3, 3] for m in ib]; names = [g.j['nodes'][k].get('name', '') for k in s['joints']]; im = np.asarray(g.img(0).convert('RGB'), np.float32) / 255
    Ps, Fs, Cs, Ws, Us, o = [], [], [], [], [], 0; mp = np.array([JI[dogjoint(n)] for n in names])
    for m in g.j['meshes']:
        for p in m['primitives']:
            a = p['attributes']; P = g.acc(a['POSITION']); uv = g.acc(a['TEXCOORD_0']); X = np.clip((uv * [1024, 1024]).astype(int), 0, 1023); W = np.zeros((len(P), 32), np.float32); j4 = g.acc(a['JOINTS_0']); w4 = g.acc(a['WEIGHTS_0'])
            for q in range(4): np.add.at(W, (np.arange(len(P)), mp[j4[:, q]]), w4[:, q])
            Us.append(uv); Ps.append(P); Cs.append(im[X[:, 1], X[:, 0]]); Ws.append(W); Fs.append(g.acc(p['indices']).reshape(-1, 3).astype(int) + o); o += len(P)
    P, F, Co, W = np.concatenate(Ps), np.concatenate(Fs), np.concatenate(Cs), np.concatenate(Ws); S = 1.42; zc = -.0725; y0 = P[:, 1].min()
    turn = lambda q: np.stack([-(q[..., 2] - zc), q[..., 1] - y0, q[..., 0]], -1) * S
    P = turn(P); R = {}
    for n, c in zip(names, C):
        k = dogjoint(n)
        if k not in R: R[k] = turn(np.array(c))
    byname = {n.rsplit('_', 1)[0]: turn(np.array(c)) for n, c in zip(names, C)}; R['head'] = byname['spine.011'] + [0, 0, .01]; R['jaw'] = byname['jaw']; R['earL'] = byname['ear.L']; R['earR'] = byname['ear.R']; R['earL2'] = byname['ear.L.001']; R['earR2'] = byname['ear.R.001']; R['waist'] = byname['spine.006']; R['hip'] = byname['spine.004']; R['neck'] = byname['spine.009']
    for a in 'LR': R[f'f{a.lower()}_paw'] = byname['front_toe.' + a]; R[f'h{a.lower()}_paw'] = byname['toe.' + a]
    src = dict(srcP=P, srcU=np.concatenate(Us), srcF=F.copy(), eyes=np.array([byname['eye.L'], byname['eye.R']])); i, inv = weld(P, 1e-5); hiP, hiC, hiW = P[i], Co[i], W[i]; F = inv[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; W = hiW / np.maximum(hiW.sum(1, keepdims=True), 1e-9)
    print('dog hi', len(hiP), len(F), 'size', hiP.min(0), hiP.max(0)); [print(k, np.round(v, 3)) for k, v in R.items()]
    fn = np.cross(hiP[F[:, 1]] - hiP[F[:, 0]], hiP[F[:, 2]] - hiP[F[:, 0]]); hiN = np.zeros_like(hiP); [np.add.at(hiN, F[:, q], fn) for q in range(3)]; hiN /= np.maximum(np.linalg.norm(hiN, axis=1, keepdims=True), 1e-12)
    keep = np.clip(W[:, [JI['head'], JI['jaw'], JI['earL'], JI['earR'], JI['earL2'], JI['earR2']]].sum(1) * .8 + W[:, [JI[x] for x in ('fl_paw', 'fr_paw', 'hl_paw', 'hr_paw')]].sum(1) * .35, 0, 1)
    pack('dog', hiP, hiN, hiC, W, F, keep, [3300, 900, 230], np.array([R[k] for k in J]), extra=src)
def pack(name, hiP, hiN, hiC, hiW, F, keep, targets, rest, uv=None, extra=None):
    D = dict(hiP=hiP, hiN=hiN, hiC=hiC, rest=rest, hiW=hiW); prev = None
    for l, t in enumerate(targets):
        if l == 0: o = blender(hiP, F, uv)
        else: # further ones start from the last, so that they share its unwrap
            o = blender(*prev); 
        n = len(o.data.polygons)
        if t < n: # weights bend the result: search for the ratio that gives t
            src = o.data.copy(); r = t / n
            for _ in range(4):
                o.data = src.copy(); o.modifiers.clear(); o.vertex_groups.clear(); kk = keep if l == 0 else carry(np.array([v.co for v in src.vertices]), hiP, keep[:, None])[:, 0] * (.6 if l == 1 else .2); thin(o, r, kk); m = len(o.data.polygons); print(name, l, 'ratio', round(r, 5), '->', m)
                if abs(m - t) < t * .04: break
                r *= t / m
        if l == 0 and uv is None: unwrap(o)
        P, N, U, Fl, w = arrays(o); prev = (P, Fl, U); Jx, Wx = top4(carry(P, hiP, hiW)); _, i = cKDTree(hiP).query(P); N2 = .5 * N + .5 * hiN[i]; N2 /= np.linalg.norm(N2, axis=1, keepdims=True)
        D.update({f'P{l}': P, f'N{l}': N2, f'U{l}': U, f'F{l}': Fl, f'J{l}': Jx, f'W{l}': Wx, f'V{l}': w}); print(name, 'lod', l, len(P), 'verts', len(Fl), 'tris')
    np.savez_compressed(OUT + name + '.npz', **D, **(extra or {}))
def cat():
    g = Glb('0ab14bf9'); N = g.j['nodes']; base = None; Q = []
    for n in N:
        if 'mesh' not in n: continue
        s = g.j['skins'][n['skin']]; ib = g.acc(s['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float); base = ib if base is None else base; M = np.linalg.inv(base[1]) @ ib[1]; p = g.j['meshes'][n['mesh']]['primitives'][0]; a = p['attributes']; P = g.acc(a['POSITION']).astype(float); P = (P @ M[:3, :3].T) + M[:3, 3]; Q.append((g.j['materials'][p['material']]['name'], P, g.acc(a['TEXCOORD_0']), g.acc(a['JOINTS_0']), g.acc(a['WEIGHTS_0']), g.acc(p['indices']).reshape(-1, 3).astype(int)))
    C = np.array([np.linalg.inv(m)[:3, 3] for m in base]); kid = {1: 2, 2: 3, 3: 4, 4: 5, 7: 8, 8: 9, 9: 10, 12: 13, 13: 14, 14: 15, 17: 18, 18: 19, 19: 20, 20: 21, 21: 22, 24: 25, 25: 26, 26: 27, 29: 30, 30: 31, 31: 32}
    # the body mesh lost its own transform in the file: find it again from where each joint's skin lies
    for q, (nm, P, U, j4, w4, F) in enumerate(Q):
        if 'frip' not in nm: continue
        A, B = [], []
        for a_, b_ in kid.items():
            w = (w4 * (j4 == a_)).sum(1); A.append((P * w[:, None]).sum(0) / w.sum()); B.append((C[a_] + C[b_]) / 2)
        A, B = np.array(A), np.array(B); a0, b0 = A.mean(0), B.mean(0); u, sv, vt = np.linalg.svd((B - b0).T @ (A - a0)); D = np.diag([1, 1, np.sign(np.linalg.det(u @ vt))]); Rm = u @ D @ vt; k = (sv * np.diag(D)).sum() / ((A - a0) ** 2).sum(); fit = (A - a0) @ Rm.T * k + b0; print('fit', k, 'left over', np.abs(fit - B).max(0)); Q[q] = (nm, (P - a0) @ Rm.T * k + b0, U, j4, w4, F)
    f = C[5] - C[1]; f[1] = 0; f /= np.linalg.norm(f); mid = (C[12] + C[7]) / 2; y0 = [q for q in Q if 'frip' in q[0]][0][1][:, 1].min(); S = .27 / (C[3][1] - y0); side = np.cross(f, [0, 1, 0]) # right hand
    turn = lambda q: np.stack([-((q - mid) @ side), q[..., 1] - y0, (q - mid) @ f + 1.], -1) * S
    ids = {1: 'hip', 2: 'waist', 3: 'chest', 4: 'neck', 5: 'head', 17: 'tail1', 18: 'tail2', 19: 'tail2', 20: 'tail3', 21: 'tail3', 22: 'tail4'}; R = {}
    for base_i, b in [(7, 'f'), (12, 'f'), (24, 'h'), (29, 'h')]:
        s = 'l' if turn(C[base_i])[0] > 0 else 'r'
        for q, w in enumerate(('upper', 'fore', 'wrist', 'paw') if b == 'f' else ('thigh', 'shin', 'hock', 'paw')): ids[base_i + q] = f'{b}{s}_{w}'
    for i, k in ids.items():
        if k not in R: R[k] = turn(C[i])
    for s in 'lr': R[f'f{s}_blade'] = R[f'f{s}_upper'] + [0, .015, -.005]
    for k in ('jaw', 'earL', 'earR', 'earL2', 'earR2'): R[k] = R['head']
    [print(k, np.round(R[k], 3)) for k in J]; mp = np.zeros(34, int)
    for i, k in ids.items(): mp[i] = JI[k]
    for i in (6, 11, 16, 23, 28, 33): mp[i] = mp[i - 1]
    Ps, Us, Fs, Ws, Ks, o = [], [], [], [], [], 0
    for nm, P, U, j4, w4, F in Q:
        if nm == 'whiskers': continue
        W = np.zeros((len(P), 32), np.float32); [np.add.at(W, (np.arange(len(P)), mp[j4[:, q]]), w4[:, q]) for q in range(4)]; e = 'eye' in nm; Ps.append(turn(P)); Us.append(U); Fs.append(F + o); Ws.append(W); Ks.append(np.full(len(P), e)); o += len(P); print(nm, turn(P).min(0), turn(P).max(0))
    P, U, F, W, K = map(np.concatenate, (Ps, Us, Fs, Ws, Ks)); W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    # the eyes are spheres of their own: left out here, animals_paint.py sets new ones into the sockets
    b = ~K; ix = np.cumsum(b) - 1; F = ix[F[b[F].all(1)]]; P, U, W = P[b], U[b], W[b]; v = P[F]; F = F if (v[:, 0] * np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0])).sum() > 0 else F[:, ::-1]; fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); i, inv = weld(P, 1e-5); Nn = np.zeros((len(i), 3)); [np.add.at(Nn, inv[F[:, q]], fn) for q in range(3)]; Nn /= np.maximum(np.linalg.norm(Nn, axis=1, keepdims=True), 1e-12)
    im = np.asarray(g.img(1).convert('RGB'), np.float32) / 255; X = np.clip((U * 1024).astype(int), 0, 1023); Co = im[X[:, 1], X[:, 0]]
    # welded geometry with a fresh unwrap for the painter
    Fw = inv[F]; Fw = Fw[(Fw[:, 0] != Fw[:, 1]) & (Fw[:, 1] != Fw[:, 2]) & (Fw[:, 0] != Fw[:, 2])]; keep = np.clip(W[i][:, JI['head']], 0, 1) * .8; pack('cat', P[i], Nn, Co[i], W[i], Fw, keep, [3000, 800, 200], np.array([R[k] for k in J]), extra=dict(srcP=P, srcU=U, srcF=F))
if __name__ == '__main__':
    for f in sys.argv[1:] or ['dog', 'cat']: globals()[f]()
