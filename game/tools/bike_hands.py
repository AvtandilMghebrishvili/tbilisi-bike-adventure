# Gloved hand for the cockpit. Source: "Leather driving gloves - 3D Scan" by Eve Bat Studios (CC BY 4.0), kept in /home/user/assets/bike.
# The scan of an open glove gets joints, closes round a bar (dual quaternion skin), and is baked down to a light mesh with its own colour and relief. Bare wrist and jacket sleeve are made here (sleeve: cloth simulation).
import sys, os, io, subprocess; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bike_lib import *
from bike_build import BAR
from scipy.sparse import coo_matrix
from scipy.spatial.transform import Rotation as Rot
SRC, UN = '/home/user/assets/bike/e47dd2b1.glb', .026  # one unit of the scan in metres
# joints of the open hand in the scan's main axes (x to the fingertips, y to the little finger, z out of the palm)
J = dict(index=[[.6, -1.1, -.2], [2.17, -1.26, -.74], [3.18, -1.34, -1.1], [4.15, -1.35, -1.45]], middle=[[.7, -.15, -.7], [2.54, .11, -.48], [3.63, .4, -.24], [4.6, .55, 0]], ring=[[.3, .8, -.9], [1.99, 1.04, -.18], [2.73, 1.39, .42], [3.4, 1.5, .95]], pinky=[[-.3, 1.5, -1], [.89, 1.6, -.33], [1.18, 1.92, .52], [1.1, 2.2, 1.4]], thumb=[[-2, -.6, .5], [-.35, -.86, 1.18], [1.01, -.82, 1.2], [2.1, -.8, 1.4]])
J = {k: np.array(v) for k, v in J.items()}
AX_, C0 = unit(A(-.24, 1, -.13)), A(1.02, -1.1, .78)  # the bar in the same space

def load():
    bpy.ops.import_scene.gltf(filepath=SRC); ms = [o for o in bpy.data.objects if o.type == 'MESH']
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.join(); o = bpy.context.object; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply()
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = .22; bpy.ops.object.modifier_apply(modifier='d')
    for q in list(bpy.data.objects):
        if q != o: bpy.data.objects.remove(q)
    P, F = rd(o.data); c = P.mean(0); _, _, vt = np.linalg.svd(P - c, full_matrices=False)
    if np.linalg.det(vt) < 0: vt[2] *= -1
    return o, (P - c) @ vt.T, F

def pose(P, F):
    e1 = unit(A(1, 0, 0) - AX_ * AX_[0]); e2 = np.cross(AX_, e1); e2 = e2 if e2[2] > 0 else -e2; bar = lambda y: C0 + AX_ * ((y - C0[1]) / AX_[1]); T = {}
    for k, tip, rho in (('index', -1.22, 1.10), ('middle', -.32, 1.10), ('ring', .58, 1.08), ('pinky', 1.38, 1.03)):  # each finger walks round the bar on a circle
        B = J[k]; L = np.linalg.norm(np.diff(B, axis=0), axis=1); y = np.linspace(B[0][1], tip, 4); q = B[0] - bar(y[0]); r = np.hypot(q @ e1, q @ e2); a = np.arctan2(q @ e2, q @ e1); O = [B[0]]
        for i in range(3): R = rho - (.03 if i == 2 else 0); a += np.arccos(np.clip((r * r + R * R - L[i] ** 2) / (2 * r * R), -1, 1)); r = R; O.append(bar(y[i + 1]) + R * (np.cos(a) * e1 + np.sin(a) * e2))
        T[k] = np.array(O)
    B = J['thumb']; G = [B[0] + [.1, 0, .1], A(-.45, -1, 1.55), A(.8, -1.25, 1.92), A(1.78, -1.3, 1.45)]; O = [G[0]]
    for i in range(3): O.append(O[-1] + unit(G[i + 1] - O[-1]) * np.linalg.norm(B[i + 1] - B[i]))
    T['thumb'] = np.array(O)
    def arc(a, b): a, b = unit(a), unit(b); v = np.cross(a, b); K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + a @ b)
    def dq(R, t): x, y, z, w = q = Rot.from_matrix(R).as_quat(); a, b, c = t; return np.r_[q, .5 * A(a * w + b * z - c * y, -a * z + b * w + c * x, a * y - b * x + c * w, -a * x - b * y - c * z)]
    Q = [dq(np.eye(3), A(0, 0, 0))]
    for k in J:
        R = np.eye(3); p = Q[0]
        for i in range(3): R = arc(R @ (J[k][i + 1] - J[k][i]), T[k][i + 1] - T[k][i]) @ R; q = dq(R, T[k][i] - R @ J[k][i]); q = -q if q[:4] @ p[:4] < 0 else q; Q.append(q); p = q
    Q = np.array(Q); n = len(P); W = np.zeros((n, len(Q))); D, S = [], []
    for k in J:
        best, s = np.full(n, 9.), np.zeros(n)
        for i in range(3): a, d = J[k][i], J[k][i + 1] - J[k][i]; u = (P - a) @ d / (d @ d); t = np.clip(u, 0, 1); q = np.linalg.norm(P - a - t[:, None] * d, axis=1); m = q < best; best = np.where(m, q, best); s = np.where(m, i + (u if i == 0 else t), s)
        D.append(best); S.append(s)
    own = np.argmin(D, 0); sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
    for d, k in enumerate(J): m = own == d; s = S[d]; w = .5 if k == 'thumb' else .3; a, b, c = sm((s + w * .6) / (1.6 * w)), sm((s - .78) / .44), sm((s - 1.75) / .5); j = 1 + d * 3; W[m, 0] = (1 - a)[m]; W[m, j] = (a * (1 - b))[m]; W[m, j + 1] = (a * b * (1 - c))[m]; W[m, j + 2] = (a * b * c)[m]
    e = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); M = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), shape=(n, n)).tocsr(); M.data[:] = 1; dg = np.asarray(M.sum(1)).ravel()[:, None]
    for _ in range(45): W = .5 * W + .5 * (M @ W) / dg
    B = (W / W.sum(1)[:, None]) @ Q; B /= np.linalg.norm(B[:, :4], axis=1)[:, None]; r, w, d, dw = B[:, :3], B[:, 3:4], B[:, 4:7], B[:, 7:]
    return P + 2 * np.cross(r, np.cross(r, P) + w * P) + 2 * (w * d - dw * r + np.cross(r, d))

def fit():  # glove space -> right half of the bars in bike space
    q, _ = curve(BAR, 80); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; at = lambda d: A(*[np.interp(d, L, q[:, i]) for i in range(3)]) * A(-1, 1, 1)
    c = at(.318); y = unit(at(.36) - at(.276)); elbow = A(-.405, 1.045, -.10); x = -unit(elbow - c); x = unit(x - y * (x @ y)); z = np.cross(x, y); G = AX_; gx = unit(A(1, 0, 0) - G * G[0]); gz = np.cross(gx, G); R = np.stack([x, y, z], 1) @ np.stack([gx, G, gz], 1).T
    return R, c - R @ (C0 + G * ((.12 - C0[1]) / G[1])) * UN, elbow

def sleeve(p0, p1, up):
    R = frame(p1 - p0, up); f = '/home/user/assets/bike/sleeve.npz'  # the slow part is kept beside the other raw material
    if not os.path.exists(f): P, T = sleeve_(p0, p1, up); np.savez(f, P=(P - p0) @ R, T=T)
    z = np.load(f); return z['P'] @ R.T + p0, z['T']
def sleeve_(p0, p1, up):  # a tube of cloth pushed together until it creases, by Blender's cloth solver
    ax = unit(p1 - p0); L = np.linalg.norm(p1 - p0); R = frame(ax, up); nu, nv = 72, 84; rest = L * 1.5; V, F = [], []
    rd_ = lambda t: np.interp(t, [0, .06, .3, 1], [.0355, .0385, .050, .064])
    for i in range(nv + 1):
        t = i / nv
        for j in range(nu): a = j / nu * 2 * np.pi; w = 1 + .02 * np.sin(a * 3 + i * .21) + .012 * np.sin(a * 5 - i * .4); V.append(p0 + R @ A(np.cos(a) * rd_(t) * w * 1.04, np.sin(a) * rd_(t) * w * .96, t * rest))
    F = [[i * nu + j, i * nu + (j + 1) % nu, (i + 1) * nu + (j + 1) % nu, (i + 1) * nu + j] for i in range(nv) for j in range(nu)]
    o = obj(np.array(V), np.zeros((0, 3), int)); me = o.data; me.clear_geometry(); me.from_pydata([v.tolist() for v in V], [], F); me.update()
    vg = o.vertex_groups.new(name='pin'); vg.add(list(range(nu * 2)), 1, 'REPLACE'); vg.add(list(range(nv * nu, (nv + 1) * nu)), 1, 'REPLACE')
    o.shape_key_add(name='a'); k = o.shape_key_add(name='b')
    for i in range(nv + 1):
        for j in range(nu): v = A(*V[i * nu + j]); t = i / nv; k.data[i * nu + j].co = (v - ax * t * (rest - L)).tolist()
    sc = bpy.context.scene; sc.frame_start, sc.frame_end = 1, 60; k.value = 0; k.keyframe_insert('value', frame=1); k.value = 1; k.keyframe_insert('value', frame=42)
    m = o.modifiers.new('c', 'CLOTH'); s = m.settings; s.vertex_group_mass = 'pin'; s.quality = 8; s.mass = .35; s.tension_stiffness = s.compression_stiffness = 22; s.shear_stiffness = 10; s.bending_stiffness = .35; s.air_damping = 2; m.collision_settings.use_collision = True; m.collision_settings.distance_min = .003; m.collision_settings.use_self_collision = True; m.collision_settings.self_distance_min = .0025; sc.gravity = (0, -4, 0)  # y is up here
    a, b, c = tube([p0 - ax * .02, p0 + (p1 - p0) * .5, p1 + ax * .05], [.029, .037, .046], 24, 16); arm = obj(a, c, 'arm'); arm.modifiers.new('x', 'COLLISION'); arm.collision.thickness_outer = .003
    for f in range(1, 61): sc.frame_set(f)
    P, T = rd(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()); bpy.data.objects.remove(o); bpy.data.objects.remove(arm); return P, T

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); hi, P, F = load(); P = pose(P, F); R, t, elbow = fit(); P = P @ R.T * UN + t; hi.data.vertices.foreach_set('co', P.ravel()); hi.data.update(); hi.data.shade_smooth()
    for m in hi.data.materials: m.use_backface_culling = False
    g2b = lambda *v: R @ A(*v) * UN + t; arm0, cuff, wrist = g2b(-1.9, -.05, -.05), g2b(-3.0, -.05, -.10), g2b(-4.1, -.05, -.10); d = unit(elbow + A(-.03, -.03, -.03) - wrist); palmup = R @ A(0, 0, -1)
    # bare forearm, a little flat at the wrist, the wrist bone showing
    pts = [arm0, cuff, wrist, wrist + d * .05, wrist + d * .072, wrist + d * .095]; Pa, Na, Fa = tube(pts, [.021, .0235, .0262, .0288, .0295, .0265], 28, 28, (1.13, .90), palmup); out = R @ A(0, 1, 0); b = wrist + d * .012 + palmup * .017 + out * .017; k = np.exp(-((Pa - b) ** 2).sum(1) / .011 ** 2); Pa = Pa + Na * (k * .0032)[:, None]
    Ps, Fs = sleeve(wrist + d * .062, wrist + d * .354, palmup); print('sleeve', len(Fs), Ps.min(0), Ps.max(0)); ho = obj(Ps, Fs); mo = ho.modifiers.new('s', 'SOLIDIFY'); mo.thickness = .0022; mo.offset = -1; Ps, Fs = rd(ho.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()); bpy.data.objects.remove(ho); Ps, Fs = thin(Ps, Fs, 5200)
    def normals(P, F): n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); N = np.zeros_like(P); [np.add.at(N, F[:, i], n) for i in range(3)]; return N / np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
    Ns = normals(Ps, Fs)
    # light glove: thinned, new unwrapping, colour + relief + corner shadow baked from the scan
    lo = hi.copy(); lo.data = hi.data.copy(); bpy.context.scene.collection.objects.link(lo); m = lo.modifiers.new('d', 'DECIMATE'); m.ratio = 7600 / len(F); bpy.ops.object.select_all(action='DESELECT'); lo.select_set(True); bpy.context.view_layer.objects.active = lo; bpy.ops.object.modifier_apply(modifier='d')
    while lo.data.uv_layers: lo.data.uv_layers.remove(lo.data.uv_layers[0])
    lo.data.uv_layers.new(name='u'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.25, island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT'); lo.data.materials.clear(); mt = bpy.data.materials.new('lo'); mt.use_nodes = True; lo.data.materials.append(mt)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = .05; ex = [obj(Pa, Fa), obj(Ps, Fs)]; q = curve(BAR, 40)[0] * A(-1, 1, 1); a, b, c = tube(q, .0165, 16, 40); ex.append(obj(a, c)); X = {}
    for kind, nm in (('DIFFUSE', 'col'), ('NORMAL', 'nor'), ('AO', 'ao')):
        im = bpy.data.images.new(nm, 1024, 1024, float_buffer=True); im.colorspace_settings.name = 'sRGB' if nm == 'col' else 'Non-Color'; nd = mt.node_tree.nodes.new('ShaderNodeTexImage'); nd.image = im; mt.node_tree.nodes.active = nd; bpy.ops.object.select_all(action='DESELECT'); hi.select_set(kind != 'AO'); lo.select_set(True); bpy.context.view_layer.objects.active = lo; hi.hide_render = kind == 'AO'
        bpy.ops.object.bake(type=kind, pass_filter={'COLOR'} if kind == 'DIFFUSE' else set(), use_selected_to_active=kind != 'AO', cage_extrusion=.004, max_ray_distance=.012, margin=8); v = np.zeros(1024 * 1024 * 4, np.float32); im.pixels.foreach_get(v); X[nm] = v.reshape(1024, 1024, 4)[::-1, :, :3]
    from PIL import Image
    print({k: (v.min(), v.mean(), v.max()) for k, v in X.items()}); sr = lambda v: np.where(v < .0031308, v * 12.92, 1.055 * np.clip(v, 0, 1) ** (1 / 2.4) - .055)
    col = X['col']; lum = col @ A(.3, .59, .11); lum = lum / np.median(lum[lum > .02]); lum = np.clip(lum, .25, 2.2) ** 1.45; ao = .3 + .7 * np.clip(X['ao'][:, :, 0], 0, 1); tint = lin(0x3a2b1f); C = np.clip(tint * (lum * ao)[:, :, None] * 1.0, 0, 1); C = sr(C)  # grey leather dyed brown, light and dark of the scan kept
    def webp(a, q): b = io.BytesIO(); Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(b, 'WEBP', quality=q, method=6); return b.getvalue()
    g = Glb(); i0, i1 = g.image(webp(C, 88)), g.image(webp(X['nor'], 90)); mg = g.mat(name='glove', pbrMetallicRoughness=dict(baseColorTexture=dict(index=i0), metallicFactor=0, roughnessFactor=.62), normalTexture=dict(index=i1), doubleSided=True); mb = g.mat(name='bike', pbrMetallicRoughness=dict(metallicFactor=0))
    me = lo.data; me.calc_loop_triangles(); nl = len(me.loops); vi = np.zeros(nl, int); me.loops.foreach_get('vertex_index', vi); uv = np.zeros(nl * 2); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); lt = np.zeros(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', lt); Pl, Fl = rd(me); Nl = normals(Pl, Fl)
    key = np.concatenate([vi[:, None], np.round(uv * 65535).astype(int)], 1); _, fi, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); uv[:, 1] = 1 - uv[:, 1]; g.mesh('glove', Pl[vi[fi]], Nl[vi[fi]], inv[lt].reshape(-1, 3), uv=uv[fi], mat=mg)
    # shadows on wrist and sleeve
    a1, a2 = occlusion([(Pa, Na, Fa), (Ps, Ns, Fs)], .06, 48, [(Pl, Fl)]); redd = np.clip(1 - ((Pa - wrist - d * .02) ** 2).sum(1) ** .5 / .12, 0, 1)[:, None]
    for nm, p, n, f, c, mi, ao in (('wrist', Pa, Na, Fa, lin(0xc99a7e) * (1 - .25 * redd * A(0, .55, .6)), 14, a1), ('sleeve', Ps, Ns, Fs, np.tile(lin(0x2b2e33), (len(Ps), 1)), 13, a2)): a = .22 + .78 * np.clip(ao, 0, 1); g.mesh(nm, p, n, f, np.concatenate([np.sqrt(c * a[:, None]), np.full((len(p), 1), mi / 15)], 1), mat=mb); print(nm, len(f))
    print('glove', len(Fl)); g.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../site/models/hands.glb'))
