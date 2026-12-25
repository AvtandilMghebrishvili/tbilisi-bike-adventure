# Packs the pictures of green_bake.mjs: colour bleeds into the empty parts, transparency separate. -> site/tex/leaf-f{c,a,n}.webp
import sys, os, numpy as np
from scipy import ndimage as ni
from PIL import Image
I = sys.argv[1] if len(sys.argv) > 1 else '/tmp/greenbake'; O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../site/tex/leaf-f'); L = lambda k: np.asarray(Image.open(f'{I}/{k}.png').convert('RGB')).astype(np.float32)
a = L('a')[..., :1] / 255; P = 128; H, W = a.shape[:2]
def fill(c, w):
    lev = [(c * w, w)]
    while lev[-1][0].shape[0] > 1: p, q = lev[-1]; h, k = p.shape[0] // 2, p.shape[1] // 2; lev.append((p.reshape(h, 2, k, 2, -1).mean((1, 3)), q.reshape(h, 2, k, 2, -1).mean((1, 3))))
    o = lev[-1][0] / np.maximum(lev[-1][1], 1e-6)
    for p, q in lev[-2::-1]: o = o.repeat(2, 0).repeat(2, 1); o = np.where(q > .03, p / np.maximum(q, 1e-6), o)
    return o
for k in 'cn':
    c = L(k); o = c.copy()
    for y in range(0, H, P):
        for x in range(0, W, P):
            s = np.s_[y:y + P, x:x + P]; q, w = c[s], a[s]
            # boughs and gaps must still read when the tree is thirty pixels high: push light and dark apart around the local mean
            g = lambda v, r: ni.gaussian_filter(v, (r, r, 0)); m = g(q * w, 7) / np.maximum(g(w, 7), .02); f = g(q * w, 1.3) / np.maximum(g(w, 1.3), .02); o[s] = np.clip(fill(m + (q - f) * .8 + (f - m) * (2.6 if k == 'c' else 1.9), w), 0, 255)
    im = Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)); im = im if k == 'c' else im.resize((W // 2, H // 2), Image.LANCZOS); im.save(O + k + '.webp', quality=76 if k == 'c' else 68, method=6)
a = np.clip(a * 1.04, 0, 1); a[::P] = a[P - 1::P] = 0; a[:, ::P] = a[:, P - 1::P] = 0; Image.fromarray((a[..., 0] * 255).astype(np.uint8)).save(O + 'a.webp', quality=70, method=6)
print(W, H, [(k, os.path.getsize(O + k + '.webp') // 1024) for k in 'can'])
