"""Open-licence garments (Sketchfab, CC BY) -> npz in MakeHuman space (y up, facing +z): verts, uv, faces, pictures by material"""
import bpy, sys, os, numpy as np
A = os.environ.get('PEOPLE_ASSETS', '/home/user/assets/people') + '/obj/'
def load(n):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=A + n + '.glb'); out = []
    for o in bpy.context.scene.objects:
        if o.type != 'MESH': continue
        m = o.data; m.calc_loop_triangles(); M = np.array(o.matrix_world); P = np.array([v.co for v in m.vertices]) @ M[:3, :3].T + M[:3, 3]; P = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1)
        L = np.array([t.loops for t in m.loop_triangles]); F = np.array([t.vertices for t in m.loop_triangles]); U = np.array([d.uv for d in m.uv_layers.active.data]) if m.uv_layers else np.zeros((len(m.loops), 2)); mi = np.array([t.material_index for t in m.loop_triangles])
        for k in np.unique(mi):
            mt = m.materials[k] if len(m.materials) else None; tex = {}
            if mt and mt.node_tree:
                for ln in mt.node_tree.links:
                    s, to = ln.from_node, ln.to_socket.name
                    if s.type == 'TEX_IMAGE' and s.image: tex[ln.to_node.type + ':' + to] = s.image.name
                    elif s.type in ('SEPARATE_COLOR', 'SEPRGB', 'MIX', 'MIX_RGB'): tex.setdefault('via:' + to, s.type)
            out.append((o.name, mt.name if mt else '', P, U, F[mi == k], L[mi == k], tex))
    return out
if __name__ == '__main__':
    for n in sys.argv[1:]:
        T = load(n); os.makedirs(A + n, exist_ok=True); d = {}
        for im in bpy.data.images:
            if im.size[0]: im.filepath_raw = A + n + '/' + im.name.replace('/', '_') + '.png'; im.file_format = 'PNG'; im.save()
        for i, (o, m, P, U, F, L, t) in enumerate(T): d.update({f'P{i}': P, f'U{i}': U, f'F{i}': F, f'L{i}': L}); print(n, i, o[:24], m[:24], len(F), P[np.unique(F)].min(0).round(2), P[np.unique(F)].max(0).round(2), t)
        np.savez(A + n + '.npz', n=len(T), **d)
