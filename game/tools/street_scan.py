"""Loads scanned models, turns and crops them, thins them out (Blender) and packs their pictures in the left half of the atlas."""
import bpy, numpy as np, os, math
from mathutils import Matrix
def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=path); obs = [o for o in bpy.context.scene.objects if o.type == 'MESH']; return obs
def picture(ob, size): # base colour, normal and roughness of an object's first material, squared to `size`
    from PIL import Image
    out = {}; m = ob.material_slots[0].material; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    def src(sock, seen=0):
        if not sock.is_linked: return None
        n = sock.links[0].from_node; ch = sock.links[0].from_socket.name
        if n.type == 'TEX_IMAGE': return n.image, None
        for i in n.inputs:
            r = src(i, seen + 1) if i.is_linked else None
            if r: return r[0], ch
    for k, s in (('col', 'Base Color'), ('nor', 'Normal'), ('rough', 'Roughness')):
        r = src(b.inputs[s])
        if not r: out[k] = None; continue
        im = r[0]; w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = np.uint8(np.clip(a.reshape(h, w, 4)[::-1], 0, 1) * 255); im2 = Image.fromarray(a[..., :3])
        if k == 'rough': im2 = Image.fromarray(a[..., 1])
        out[k] = np.asarray(im2.resize((size[0], size[1]), Image.LANCZOS))
    if out['col'] is None: out['col'] = np.uint8(np.ones((size[1], size[0], 3)) * np.array(b.inputs['Base Color'].default_value[:3]) ** .4545 * 255)
    return out
def join(obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; M = o.matrix_world.copy(); o.parent = None; o.data.transform(Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1))) @ M); o.matrix_world = Matrix(); return o # back to y up
def verts(o): a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def setv(o, V): o.data.vertices.foreach_set('co', np.asarray(V, np.float32).reshape(-1)); o.data.update()
def drop(o, keep): # remove vertices where keep is False
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[v for v in b.verts if not keep[v.index]], context='VERTS'); b.to_mesh(o.data); b.free(); o.data.update()
def islands(o, least): # throw away crumbs of fewer than `least` faces
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); seen = set(); bad = []
    for v in b.verts:
        if v.index in seen: continue
        st, g = [v], [v]; seen.add(v.index)
        while st:
            q = st.pop()
            for e in q.link_edges:
                w = e.other_vert(q)
                if w.index not in seen: seen.add(w.index); st.append(w); g.append(w)
        if len(g) < least: bad += g
    bmesh.ops.delete(b, geom=bad, context='VERTS'); b.to_mesh(o.data); b.free(); o.data.update()
def thin(o, tris):
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.triangulate(b, faces=b.faces); b.to_mesh(o.data); n = len(b.faces); b.free()
    if n > tris:
        bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier=m.name)
def arrays(o, sharp=None): # split by corner normal and uv, welded again
    d = o.data; d.calc_loop_triangles(); L = np.empty(len(d.loop_triangles) * 3, np.int32); d.loop_triangles.foreach_get('loops', L); vi = np.empty(len(d.loops), np.int32); d.loops.foreach_get('vertex_index', vi); uv = np.empty(len(d.loops) * 2, np.float32); d.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    if sharp: d.polygons.foreach_set('use_smooth', [True] * len(d.polygons)); d.set_sharp_from_angle(angle=math.radians(sharp))
    N = np.empty(len(d.loops) * 3, np.float32); d.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3); V = verts(o); R = np.c_[V[vi[L]], np.round(N[L], 2), np.round(uv[L], 5)]; U, inv = np.unique(np.round(R, 5), axis=0, return_inverse=True); return U[:, :3], U[:, 3:6], U[:, 6:8], inv.reshape(-1, 3)
def only(o, name): # faces of one material
    import bmesh
    k = [i for i, m in enumerate(o.material_slots) if m.material.name == name]; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[f for f in b.faces if f.material_index not in k], context='FACES'); b.to_mesh(o.data); b.free(); o.data.update()
def unpave(o, h): # the scanned pavement: low faces that look up
    import bmesh
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[f for f in b.faces if f.normal.y > .6 and max(v.co.y for v in f.verts) < h], context='FACES'); b.to_mesh(o.data); b.free(); o.data.update()
