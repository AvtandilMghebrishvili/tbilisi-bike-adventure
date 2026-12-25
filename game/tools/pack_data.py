"""Packs record files so that they deflate better, without losing a bit: site/models/people.bin, site/data/{buildings,roads,ground,trees}.bin.
python3 tools/pack_data.py people|buildings|roads|ground|trees …   site/js/unpack.js undoes it; a packed file is left alone. Also whole models: python3 tools/pack_data.py car-leaf.glb Run after the tool that makes the file."""
import sys, zlib, struct, json, os, numpy as np
S = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../site/'); MAGIC = 0x314c4f43
def deflate(b, l=9): c = zlib.compressobj(l, zlib.DEFLATED, 15, 9); return c.compress(b) + c.flush()
def column(raw, at, stride, w, n):
    ix = at + stride * np.arange(n); v = sum(raw[ix + k].astype('i8') << (8 * k) for k in range(w)); best = None; m = 1 << (8 * w)
    for lag in (0, 1, 2, 3, 4):
        if n <= lag: continue
        if lag: d = v.copy(); d[lag:] -= v[:-lag]; d = (d + m // 2) % m - m // 2; z = ((d << 1) ^ (d >> 63)) % m
        else: z = v
        b = b''.join(((z >> (8 * k)) & 255).astype('u1').tobytes() for k in range(w)); c = len(zlib.compress(b, 6))
        if best is None or c < best[0]: best = (c, lag, b)
    return best
def pack(raw, cols):  # cols: at, stride, bytes, count
    a = np.frombuffer(raw, 'u1'); H, B, done = [], [], np.zeros(len(raw), bool)
    for at, st, w, n in cols: _, lag, b = column(a, at, st, w, n); H.append([at, st, w, n, lag]); B.append(b); [done.__setitem__(at + st * np.arange(n) + k, True) for k in range(w)]
    left = np.flatnonzero(~done)  # whatever no column covers (padding, headers) goes plain
    if len(left): cut = np.flatnonzero(np.diff(left) > 1) + 1; [(H.append([int(r[0]), 1, 1, len(r), 0]), B.append(a[r].tobytes())) for r in np.split(left, cut) if a[r].any()]
    h = json.dumps(dict(size=len(raw), cols=H), separators=(',', ':')).encode(); return struct.pack('<II', MAGIC, len(h)) + h + b''.join(B)
def unpack(b):
    l = struct.unpack_from('<I', b, 4)[0]; H = json.loads(b[8:8 + l]); I = np.frombuffer(b, 'u1', offset=8 + l); O = np.zeros(H['size'], 'u1'); p = 0
    for at, st, w, n, lag in H['cols']:
        z = sum(I[p + k * n:p + k * n + n].astype('i8') << (8 * k) for k in range(w)); p += n * w
        if lag:
            z = (z >> 1) ^ -(z & 1)
            for j in range(lag): z[j::lag] = np.cumsum(z[j::lag])
        for k in range(w): O[at + st * np.arange(n) + k] = (z >> (8 * k)) & 255
    return O.tobytes()
def rows(at, n, fields): st = sum(fields); o = at; c = []; [c.append((o + sum(fields[:i]), st, w, n)) for i, w in enumerate(fields)]; return c, at + st * n
def buildings(b): n, TX, TZ, _ = struct.unpack_from('<4i', b); c, o = rows(16 + TX * TZ * 2, n, (4, 4, 2, 2, 2, 2, 2, 1, 1, 2, 1, 1, 4, 4, 2)); return [(16, 2, 2, TX * TZ)] + c + rows(o, (len(b) - o) // 4, (2, 2))[0]
def roads(b): n, = struct.unpack_from('<i', b); c, o = rows(8, n, (4, 4, 4, 4, 2, 1, 1, 1, 1, 2, 2)); return c + rows(o, (len(b) - o) // 4, (2, 2))[0]
def ground(b):
    n, = struct.unpack_from('<i', b); o = 4
    for _ in range(n): o += 2 + 2 * b[o + 1]
    return rows(o, (len(b) - o) // 8, (4, 4))[0]
def trees(b): n, = struct.unpack_from('<i', b); t = (len(b) - 4 - 5 * n) // 2; o = 4 + 2 * t; return [(4, 2, 2, t), (o, 2, 2, n), (o + 2 * n, 2, 2, n), (o + 4 * n, 1, 1, n)]
def people(b):
    l, = struct.unpack_from('<I', b); c = []; up = lambda x: -(-x // 4) * 4
    for h in json.loads(b[4:4 + l]):
        o = 4 + l + h['at']; n = h['n']
        for f in ((2,) * 4, (1,) * 4, (2,) * 2, (1,) * 4, (1,) * 4): c += rows(o, n, f)[0]; o += up(sum(f) * n)
        for k in h['idx']: c.append((o, 2, 2, k)); o += up(2 * k)
    return c
def glb(b):  # every accessor column by column; pictures and the header stay as they are
    l, = struct.unpack_from('<I', b, 12); j = json.loads(b[20:20 + l]); o = 28 + l; c = []; seen = set()
    for a in j['accessors']:
        if 'bufferView' not in a: continue
        v = j['bufferViews'][a['bufferView']]; w = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}[a['componentType']]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; at = o + v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride', w * n)
        if at not in seen: seen.add(at); c += [(at + k * w, st, w, a['count']) for k in range(n)]
    return c
# models: "name.glb" becomes name.bin beside it and goes away; "name.bin" gives the .glb back
for name in [a for a in sys.argv[1:] if '.' in a]:
    p = S + 'models/' + name; q = p[:-3] + ('bin' if p.endswith('glb') else 'glb'); f = open(p, 'rb').read()
    if p.endswith('glb'): g = pack(f, glb(f)); assert unpack(g) == f; g = deflate(g)
    else: g = unpack(zlib.decompress(f))
    open(q, 'wb').write(g); os.remove(p); print(name, len(f), '->', len(g))
for name in [a for a in sys.argv[1:] if '.' not in a]:
    p = S + ('models/' if name == 'people' else 'data/') + name + '.bin'; f = open(p, 'rb').read(); raw = f if name == 'people' and f[0] != 0x78 else zlib.decompress(f)
    if struct.unpack_from('<I', raw)[0] == MAGIC: print(name, 'is packed already'); continue
    q = pack(raw, globals()[name](raw)); assert unpack(q) == raw, name; c = deflate(q); print(name, len(f), '->', len(c)); out = os.environ.get('OUT'); open(f'{out}/{name}.bin' if out else p, 'wb').write(c)
