"""Turns the photographed ornament sheet (sheet.exr) into the two pictures the game loads. Run after grand_ornament.py."""
import struct, zlib, os, sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
RAW = '/home/user/assets/grand/'; OUT = os.path.dirname(os.path.abspath(__file__)) + '/../site/tex/'
def exr(f):       # multi-part, ZIP, 32-bit float: one part per render pass
    b = open(f, 'rb').read(); o = 8; parts = []; out = {}; i4 = lambda o, n=1: struct.unpack(f'<{n}i', b[o:o + 4 * n])
    def s(o): e = b.index(b'\0', o); return b[o:e].decode(), e + 1
    while b[o]:
        P = dict(ch=[]); parts.append(P)
        while b[o]:
            n, o = s(o); t, o = s(o); z, = i4(o); o += 4
            if n == 'channels':
                q = o
                while b[q]: c, q = s(q); assert i4(q)[0] == 2; P['ch'].append(c); q += 16
            if n == 'dataWindow': x0, y0, x1, y1 = i4(o, 4); w, h = x1 - x0 + 1, y1 - y0 + 1
            if n == 'compression': assert b[o] == 3
            o += z
        o += 1
    o += 1; nb = (h + 15) // 16; off = struct.unpack(f'<{nb * len(parts)}Q', b[o:o + 8 * nb * len(parts)])
    for P in parts: P['im'] = np.empty((h, len(P['ch']), w), 'f4')
    for p in off:
        k, y, z = i4(p, 3); P = parts[k]; n = min(16, h - y); raw = b[p + 12:p + 12 + z]; size = n * len(P['ch']) * w * 4
        if z < size: d = np.frombuffer(zlib.decompress(raw), 'u1').astype('i4'); d[1:] -= 128; d = (np.cumsum(d) & 255).astype('u1'); m = (size + 1) // 2; r = np.empty(size, 'u1'); r[0::2] = d[:m]; r[1::2] = d[m:]; raw = r.tobytes()
        P['im'][y:y + n] = np.frombuffer(raw, '<f4').reshape(n, len(P['ch']), w)
    return {c: P['im'][:, i] for P in parts for i, c in enumerate(P['ch'])}
E_ = exr(RAW + 'sheet.exr'); g = lambda p: next(v for k, v in E_.items() if k.endswith(p)); N = np.stack([g('Normal.X'), g('Normal.Y'), g('Normal.Z')], 2); H = g('Position.Z'); ao = np.clip(g('Combined.R'), 0, 1)
N[..., 2] = np.maximum(N[..., 2], .12); N /= np.linalg.norm(N, axis=2, keepdims=True); px = H.shape[0] / 2048
sm = gaussian_filter(ao, 2 * px); e = np.abs(sm - ao); ao = np.where(e < .12, gaussian_filter(ao, .8), ao)      # takes the grain out of the shade, keeps the edges
cut = np.clip((H - .012) * 40, 0, 1); cut = np.maximum(cut, 0)
Image.fromarray(np.uint8(np.clip(N * .5 + .5, 0, 1) * 255 + .5)).save(OUT + 'grand-n.webp', quality=88, method=6); hh = np.clip(H / 2.5, 0, 1) ** .5
Image.fromarray(np.uint8(np.stack([ao, cut, hh], 2) * 255 + .5)).save(OUT + 'grand-a.webp', quality=80, method=6); np.save(RAW + 'height.npy', H.astype('f4'))
print({f: os.path.getsize(OUT + f) for f in ('grand-n.webp', 'grand-a.webp')}); L = np.array([-.5, .6, .62]); s = np.clip(N @ L, 0, 1) * ao * .75 + ao * .3; Image.fromarray(np.uint8(np.clip(s, 0, 1) ** .8 * 255)).save('/tmp/grand/sheet.png'); Image.fromarray(np.uint8(cut * 255)).save('/tmp/grand/cut.png')
