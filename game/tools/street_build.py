"""Builds site/models/street-kit.glb and the atlas site/tex/street-atlas{,-n}.webp.
  <blender python> tools/street_build.py <raw models dir> <signs.png> <signs.json> [names…]
Raw models: Poly Haven (CC0) and scans from Objaverse (CC BY), see credits/street.json."""
import sys, os, json, math, numpy as np; from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from street_kit import *; import street_scan as S
RAW, SP, SJ = sys.argv[1:4]; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); Item.CELL = {k: [v[0] + 2048, *v[1:]] for k, v in json.load(open(SJ)).items()}
import street_items as It
AW, AH = 4096, 2048; col = Image.new('RGB', (AW, AH), (128, 128, 128)); nr = np.zeros((AH, AW, 3), np.uint8); nr[:] = (128, 128, 150); col.paste(Image.open(SP), (2048, 0)); nr[:, 2048:, 2] = 120
sg = json.load(open(SJ)); 
OUT, META = {}, {}
def finish(name, item):
    for sk in ('kit', 'pic', 'gl'):
        m = getattr(item, sk).out()
        if not m: continue
        P, I = m['P'], m['I']; g = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); ok = np.linalg.norm(g, axis=1) > 1e-10; I, g = I[ok], g[ok]; bad = (g * m['N'][I].sum(1)).sum(1) < 0; I[bad] = I[bad][:, ::-1]; m['I'] = I; OUT[f'{name}.{sk}'] = m
    ms = [OUT[f'{name}.{s}'] for s in ('kit', 'pic', 'gl') if f'{name}.{s}' in OUT]; A = np.concatenate([m['P'] for m in ms]); META[name] = dict(r=round(float(np.hypot(A[:, 0], A[:, 2]).max()), 2), h=round(float(A[:, 1].max()), 2), t=int(sum(len(m['I']) for m in ms)))
def shade(name): # soft contact shadow into the vertex colour's alpha
    from mathutils.bvhtree import BVHTree; from mathutils import Vector
    ms = [OUT[f'{name}.{s}'] for s in ('kit', 'pic') if f'{name}.{s}' in OUT]; V, F, o = [], [], 0
    for m in ms: k = m['F'][m['I'][:, 0], 0]; use = ~np.isin(k, (10, 13, 15)) | (np.arange(len(m['I'])) % 3 == 0); V.append(m['P']); F.append(m['I'][use] + o); o += len(m['P'])
    V, F = np.concatenate(V), np.concatenate(F); t = BVHTree.FromPolygons(V.tolist(), F.tolist()); n = 40; i = np.arange(n) + .5; ph = np.arccos(1 - i / n * .98); th = i * 2.39996; H = np.stack([np.sin(ph) * np.cos(th), np.cos(ph), np.sin(ph) * np.sin(th)], 1); wall = name in WALL
    for m in ms:
        for j, (p, nn) in enumerate(zip(m['P'], m['N'])):
            a = np.cross(nn, [0, 0, 1.] if abs(nn[1]) > .9 else [0, 1., 0]); a /= np.linalg.norm(a) + 1e-9; b = np.cross(a, nn); s = 0; q = p + nn * .004
            for h in H:
                d = a * h[0] + nn * h[1] + b * h[2]; r = t.ray_cast(Vector(q), Vector(d), .7); l = r[3] if r[0] is not None else 9
                if d[1] < 0 and not wall: l = min(l, max(q[1], 0) / -d[1] + .02)
                if d[2] < 0 and wall: l = min(l, max(q[2], 0) / -d[2] + .02)
                s += min(1, l / .7) ** .6
            m['C'][j, 3] = max(.22, min(1, s / n * 1.15))
WALL = {'gasbox', 'gaspipe', 'cameraW', 'lampW', 'wallA', 'wallB', 'wallD', 'wallE'}
slots = {}
def stamp(pic, x, y, w, h, tone=1.):
    c = np.clip(pic['col'].astype(np.float32) * tone, 0, 255); col.paste(Image.fromarray(np.uint8(c)), (x, y))
    if pic['nor'] is not None: nr[y:y + h, x:x + w, :2] = pic['nor'][..., :2]
    nr[y:y + h, x:x + w, 2] = pic['rough'] if pic['rough'] is not None else 215
def scan(name, file, cell, size, tris, fix=None, glow=None, tone=1., pick=None, sharp=50):
    obs = S.load(f'{RAW}/{file}'); obs = [o for o in obs if not pick or pick(o)]; key = file
    pics = {}
    for o in obs: pics.setdefault(o.material_slots[0].material.name, o)
    k = Item(); first = True; Ps = []
    for mi, (mn, o0) in enumerate(pics.items()):
        if glow and glow in mn.lower(): pass
        x, y = cell; x += mi * size[0]
        if (key, mi) not in slots: stamp(S.picture(o0, size), x, y, *size, tone); slots[(key, mi)] = (x, y)
        else: x, y = slots[(key, mi)]
        Ps.append((mn, x, y))
    byname = {}
    for o in obs: byname.setdefault(o.material_slots[0].material.name, []).append(o.name)
    for mn, x, y in Ps:
        o = S.join([S.bpy.data.objects[n] for n in byname[mn]]); 
        if fix: fix(o, mn)
        if len(o.material_slots) > 1: S.only(o, mn)
        S.thin(o, tris if not isinstance(tris, dict) else tris.get(mn, 200)); P, N, U, I = S.arrays(o, sharp); U = U % 1.00001; lit = 255 if glow and glow in mn.lower() else 0; k.pic.add(P, N, np.stack([(x + 1 + U[:, 0] * (size[0] - 2)) / AW, (y + 1 + (1 - U[:, 1]) * (size[1] - 2)) / AH], 1), [1, 1, 1, 1], [0, lit, 0, 0], I)
    print(name, 'scan', len(k.pic.I) and sum(len(i) for i in k.pic.I), [p[0] for p in Ps], flush=True); return k
mat = lambda n: lambda o: o.material_slots[0].material.name == n
def place(s=1, turn=0, x0=0, foot=True): # metres, stands on the ground, middle at 0
    def f(o, mn):
        V = S.verts(o) * s; c, q = math.cos(turn), math.sin(turn); V = np.stack([V[:, 0] * c + V[:, 2] * q, V[:, 1], -V[:, 0] * q + V[:, 2] * c], 1); a, b = V.min(0), V.max(0); S.setv(o, V - [(a[0] + b[0]) / 2, a[1] if foot else 0, (a[2] + b[2]) / 2])
    return f
def glass(k, y0, y1, z, r0, r1): # the lamp's own glass, lit from inside
    k.push(0, 0, z, math.pi / 4).m(6, 0xffe9c4, 0, 1, 1).lathe([(r0, y0), (r1, y1)], 4).pop(); return k
def offwall(s, dz, dy, least=260, box=None): # keeps what hangs on a wall, leaves out the wall and the pavement
    def f(o, mn):
        V = S.verts(o) * s; d = o.data; n = np.empty(len(d.polygons) * 3, np.float32); d.polygons.foreach_get('normal', n); n = n.reshape(-1, 3); a = np.empty(len(d.polygons), np.float32); d.polygons.foreach_get('area', a); c = np.empty(len(d.polygons) * 3, np.float32); d.polygons.foreach_get('center', c); c = c.reshape(-1, 3) * s
        w = n[:, 2] > .85; h, e = np.histogram(c[w, 2], 60, weights=a[w]); zw = e[np.argmax(h > h.max() * .3)] + (e[1] - e[0]) / 2; w = n[:, 1] > .85; h, e = np.histogram(c[w, 1], 60, weights=a[w]); yg = e[np.argmax(h > h.max() * .3)] + (e[1] - e[0]) / 2
        V -= [(V[:, 0].min() + V[:, 0].max()) / 2, yg, zw]; S.setv(o, V); keep = (V[:, 2] > dz) & (V[:, 1] > dy)
        if box: keep &= (V[:, 0] > box[0]) & (V[:, 0] < box[2]) & (V[:, 1] > box[1]) & (V[:, 1] < box[3])
        S.drop(o, keep); S.unpave(o, .35); S.islands(o, least); V = S.verts(o); V[:, 2] -= dz * .85; S.setv(o, V); print('   wall', zw, 'ground', yg, V.min(0).round(2), V.max(0).round(2))
    return f
want = sys.argv[4:]; g = lambda n: f'{n}/{n}.gltf'
SC = dict(
    wallA=lambda: scan('wallA', '1d7c31e997.glb', (0, 0), (768, 768), 3000, offwall(.27, .035, .04)), wallB=lambda: scan('wallB', 'c6bf065ea0.glb', (768, 0), (768, 768), 3000, offwall(.093, .035, .04)),
    wallD=lambda: scan('wallD', '743dc17a9b.glb', (640, 768), (640, 640), 900, offwall(.24, .04, .03, box=(-.42, 0, 9, 9))), wallE=lambda: scan('wallE', 'd318d1765d.glb', (1280, 768), (640, 640), 2400, offwall(.125, .035, .04)),
    lampO=lambda: glass(scan('lampO', g('street_lamp_01'), (1536, 0), (256, 512), 560, place(1.12)), 3.53, 3.92, 0, .13, .255), lampW=lambda: glass(scan('lampW', g('street_lamp_02'), (1536, 512), (256, 256), 460, None), .56, .91, .613, .115, .225),
    boxU=lambda: scan('boxU', g('utility_box_01'), (0, 1408), (384, 384), 700, place(1)), boxV=lambda: scan('boxV', g('utility_box_02'), (384, 1408), (384, 384), 800, place(1)),
    bag=lambda: scan('bag', g('trashbag'), (768, 1408), (256, 256), 420, place(1.2), sharp=180), carton=lambda: scan('carton', g('cardboard_box_01'), (1024, 1408), (256, 256), 260, place(1)),
    hydrant=lambda: scan('hydrant', g('fire_hydrant'), (1280, 1408), (384, 384), 900, place(1), pick=mat('fire_hydrant_aged')), barrier=lambda: scan('barrier', g('concrete_road_barrier_02'), (1664, 1408), (384, 384), 320, place(1)),
    bins=lambda: scan('bins', g('metal_trash_can'), (256, 1792), (256, 256), 700, place(1), pick=mat('metal_trash_can')))
if __name__ == '__main__':
    for n, f in SC.items():
        if want and n not in want: continue
        finish(n, f())
    for n, f in It.D.items():
        if want and n not in want: continue
        finish(n, f())
    for n in META:
        if not n.endswith('_lo') and not n.startswith('wall'): shade(n) # scans bring their own shade
    os.makedirs(ROOT + '/site/models', exist_ok=True); p = ROOT + '/site/models/street-kit.glb'; write_glb(p, OUT, dict(meta=META)); print(os.path.getsize(p) // 1024, 'KB', sum(m['t'] for m in META.values()), 'triangles'); print(META)
    q = ROOT + '/site/tex/street-atlas'; col.save(q + '.webp', quality=84, method=5); Image.fromarray(nr).resize((AW // 2, AH // 2), Image.LANCZOS).save(q + '-n.webp', quality=82, method=5); print(os.path.getsize(q + '.webp') // 1024, os.path.getsize(q + '-n.webp') // 1024, 'KB'); col.resize((2048, 1024)).save('/tmp/atlas.jpg')
