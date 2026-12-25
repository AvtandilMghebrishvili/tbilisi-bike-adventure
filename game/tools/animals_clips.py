"""Animals, step 3: how dogs and cats move. Poses are written as body angles and places for the paws; the legs are solved from them (two bones and a hock).
Every clip becomes rows of 32 joints x 3 texels (rows of a 3x4 matrix, rest -> posed) -> out/{dog,cat}_clips.npz"""
import sys, numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0]); from animals_mesh import OUT, J, JI
PI = np.pi; sin, cos = np.sin, np.cos
def rot(p=0, y=0, r=0): # nose down, turn left, roll
    a, b, c = cos(p), sin(p), 0; X = np.array([[1, 0, 0], [0, a, -b], [0, b, a]]); a, b = cos(y), sin(y); Y = np.array([[a, 0, b], [0, 1, 0], [-b, 0, a]]); a, b = cos(r), sin(r); Z = np.array([[a, -b, 0], [b, a, 0], [0, 0, 1]]); return Y @ X @ Z
def about(R, c, t=(0, 0, 0)): M = np.eye(4); M[:3, :3] = R; M[:3, 3] = np.asarray(c) - R @ c + t; return M
unit = lambda v: v / max(np.linalg.norm(v), 1e-9)
def frame(d, side): d = unit(d); s = unit(side - d * (side @ d)); return np.stack([s, d, np.cross(s, d)], 1)
CH = [('waist', 'hip'), ('chest', 'waist'), ('neck', 'chest'), ('head', 'neck'), ('jaw', 'head'), ('earL', 'head'), ('earL2', 'earL'), ('earR', 'head'), ('earR2', 'earR'), ('tail1', 'hip'), ('tail2', 'tail1'), ('tail3', 'tail2'), ('tail4', 'tail3')]
class Rig:
    def __init__(s, rest): s.r = {n: rest[i].astype(float) for n, i in JI.items()}; s.k = s.r['fl_upper'][1] / .459
    def pose(s, ang={}, hip=(0, 0, 0), root=(0, 0, 0), paws={}, G=None):
        """ang: joint -> (pitch, yaw, roll); paws: leg -> dict(d = shift of the paw, f = angle of the last long bone, p = angle of the paw, out = knee outwards)"""
        r = s.r; M = {'hip': about(rot(*root), r['hip'], hip)}
        for c, p in CH: M[c] = M[p] @ about(rot(*ang.get(c, (0, 0, 0))), r[c])
        at = lambda m, p: m[:3, :3] @ p + m[:3, 3]; X = np.array([1., 0, 0])
        for l in ('fl', 'fr', 'hl', 'hr'):
            F = l[0] == 'f'; n = ['upper', 'fore', 'wrist', 'paw'] if F else ['thigh', 'shin', 'hock', 'paw']; a, b, c, d = [r[f'{l}_{q}'] for q in n]; q = paws.get(l, {}); T = d + np.asarray(q.get('d', (0, 0, 0))) if 'at' not in q else np.asarray(q['at'], float); par = M['chest' if F else 'hip']
            if F: bl = r[l + '_blade']; M[l + '_blade'] = par @ about(rot(np.clip(-(T[2] - at(par, d)[2]) * .55 / s.k, -.4, .4)), bl); par = M[l + '_blade']
            A = at(par, a); f = q.get('f', 0); C = T - rot(f) @ (d - c); l1, l2 = np.linalg.norm(b - a), np.linalg.norm(c - b); v = C - A; L = np.clip(np.linalg.norm(v), abs(l1 - l2) * 1.05, (l1 + l2) * .997); v = unit(v); C2 = A + v * L; T = T + (C2 - C); C = C2
            pole = np.array([q.get('out', .12 if F else .1) * (1 if l[1] == 'l' else -1), 0, -1. if F else 1.]); pole = unit(pole - v * (pole @ v)); x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); B = A + v * x + pole * np.sqrt(max(l1 * l1 - x * x, 0)); side = np.cross(v, pole) * (1 if F else -1)
            for nm, p0, p1, q0, q1 in ((n[0], a, b, A, B), (n[1], b, c, B, C), (n[2], c, d, C, T)): R = frame(q1 - q0, side) @ frame(p1 - p0, X).T; m = np.eye(4); m[:3, :3] = R; m[:3, 3] = q0 - R @ p0; M[f'{l}_{nm}'] = m
            y = np.arctan2(side[2], side[0]) * -.6; M[f'{l}_paw'] = about(rot(q.get('p', 0), y), d, T - d)
        out = np.stack([M[n] for n in J]); return out if G is None else G @ out
def gait(rig, n, speed, dur, duty, ph, lift, bob, extra, curl=1.):
    a = speed * dur * duty / 2; P = []
    for i in range(n):
        t = i / n; paws = {}
        for l in ('fl', 'fr', 'hl', 'hr'):
            u = (t + ph[l]) % 1; F = l[0] == 'f'
            if u < duty: q = u / duty; z = a * (1 - 2 * q); y = 0; f = (q - .5) * (.55 if F else .8); p = max(0, q - .8) * 2.2
            else: q = (u - duty) / (1 - duty); e = q * q * (3 - 2 * q); z = a * (2 * e - 1); y = lift * sin(PI * q ** .8) * (1 if F else .8); f = (.275 if F else .4) * (1 - 2 * q) + sin(PI * min(1, q * 1.25)) * (1.05 if F else .55) * curl; p = .45 * (1 - q) + sin(PI * q) * .8 * curl
            x = rig.r[l + '_paw'][0]; paws[l] = dict(d=(-x * .3, y, z + (0 if F else .02 * rig.k)), f=f, p=p)
        g = extra(t); P.append(rig.pose(paws=paws, hip=g.get('hip', (0, 0, 0)) + np.array([0, bob * cos(4 * PI * t) - bob, 0]), root=g.get('root', (0, 0, 0)), ang=g['ang']))
    return np.array(P)
W = lambda t, k=1, p=0: sin(2 * PI * (t * k + p))
def dog():
    r = Rig(np.load(OUT + 'dog.npz')['rest']); C = {}; add = lambda n, dur, P, speed=0, loop=True: C.update({n: dict(dur=dur, P=np.array(P), speed=speed, loop=loop)}); T = lambda n: np.arange(n) / n
    ears = lambda t, b=0: {'earL': (b + .10 * max(0, W(t, 1, .1)) ** 8, 0, 0), 'earR': (b + .18 * max(0, W(t, 1, .6)) ** 10, 0, 0)}
    stand = {l: dict(d=(0, 0, 0)) for l in ('fl', 'fr', 'hl', 'hr')}; stand['hl'] = dict(d=(0, 0, -.05), f=-.08)
    add('stand', 5., [r.pose({**ears(t), 'chest': (.006 * W(t, 2), 0, 0), 'neck': (.05 + .03 * W(t), .22 * W(t), 0), 'head': (.02 + .03 * W(t, 2), .16 * W(t, 1, -.06), .04 * W(t)), 'tail1': (.05, .14 * W(t, 2), 0), 'tail2': (.05, .16 * W(t, 2, -.08), 0), 'tail3': (.05, .1 * W(t, 2, -.15), 0)}, (0, -.006 + .003 * W(t, 2), 0), paws=stand) for t in T(26)])
    wag = lambda t, a, k, up: {'tail1': (up, a * W(t, k), 0), 'tail2': (up * .5, a * .8 * W(t, k, -.10), 0), 'tail3': (up * .2, a * .7 * W(t, k, -.2), 0), 'tail4': (0, a * .6 * W(t, k, -.3), 0)}
    add('wag', 1., [r.pose({**ears(t, .25), **wag(t, .55, 2, .75), 'waist': (0, -.05 * W(t, 2), 0), 'neck': (-.12, .05 * W(t, 2, .2), 0), 'head': (.08 + .02 * W(t, 4), 0, .05 * W(t)), 'jaw': (.20 + .06 * W(t, 4), 0, 0)}, (.012 * W(t, 2), -.008, 0), (0, .07 * W(t, 2), 0), stand) for t in T(24)])
    def bk(t): b = max(0, sin(2 * PI * min(1, (t % .5) / .22) / 2)) if t % .5 < .22 else 0; return b
    add('bark', 1.1, [r.pose({**wag(t, .2, 2, .85), 'earL': (.2, 0, 0), 'earR': (.2, 0, 0), 'chest': (-.05 * bk(t), 0, 0), 'neck': (-.18 + .16 * bk(t), 0, 0), 'head': (.10 - .26 * bk(t), 0, 0), 'jaw': (.05 + .5 * bk(t), 0, 0)}, (0, -.02 + .012 * bk(t), .02 * bk(t)), (.03 - .05 * bk(t), 0, 0), stand) for t in T(26)])
    sitp = lambda b=0: dict(fl=dict(at=(.062, .037, .085), f=-.1), fr=dict(at=(-.060, .037, .095), f=-.1), hl=dict(at=(.115, .04, -.13), f=-1.15, p=0, out=.45), hr=dict(at=(-.115, .04, -.115), f=-1.15, p=0, out=.45))
    sr, sh = (-.74, 0, 0), (0, -.325, -.10); tailsit = {'tail1': (.62, .3, 0), 'tail2': (.62, .35, 0), 'tail3': (.12, .35, 0), 'tail4': (.0, .3, 0)}
    add('sit', 5., [r.pose({**ears(t), **tailsit, 'waist': (-.05, 0, 0), 'chest': (.12 + .008 * W(t, 3), 0, 0), 'neck': (.20 + .03 * W(t), .30 * W(t), 0), 'head': (.40 + .03 * W(t, 2), .25 * W(t, 1, -.05), .06 * W(t))}, sh, sr, sitp()) for t in T(26)])
    add('sitpant', 1.2, [r.pose({**ears(t, .15), **tailsit, 'tail1': (.62, .3 + .25 * W(t, 2), 0), 'tail2': (.62, .3 + .2 * W(t, 2, -.1), 0), 'waist': (-.05, 0, 0), 'chest': (.12 + .012 * W(t, 4), 0, 0), 'neck': (.12, 0, 0), 'head': (.40 + .015 * W(t, 4), 0, .05), 'jaw': (.22 + .05 * W(t, 4), 0, 0)}, sh, sr, sitp()) for t in T(22)])
    # scratching behind the ear with a hind foot
    def scr(t): p = sitp(); p['hl'] = dict(at=(.12, .36 + .03 * W(t, 5), .20 + .035 * W(t, 5, .25)), f=-1.9 + .25 * W(t, 5), p=.9, out=1.2); return p
    add('scratch', 1.2, [r.pose({**tailsit, 'waist': (-.05, .12, .05), 'chest': (.16, .22, .08), 'neck': (.35, .45, .1), 'head': (.35, .30, .42 + .05 * W(t, 5)), 'jaw': (.1, 0, 0), 'earL': (.3, 0, 0)}, sh, (-.70, 0, -.10), scr(t)) for t in T(30)])
    def sph(t=0): return dict(fl=dict(at=(.085, .032, .40), f=-1.25, p=0, out=.35), fr=dict(at=(-.080, .032, .37), f=-1.25, p=0, out=.35), hl=dict(at=(.165, .04, -.13), f=-1.2, p=0, out=.7), hr=dict(at=(-.165, .04, -.11), f=-1.2, p=0, out=.7))
    ss, sq = (0, -.335, -.03), (.055, 0, 0); tl = {'tail1': (.80, .25, 0), 'tail2': (.52, .4, 0), 'tail3': (-.02, .4, 0), 'tail4': (.02, .3, 0)}
    add('down', 5., [r.pose({**ears(t), **tl, 'chest': (.01 * W(t, 4), 0, 0), 'neck': (-.18 + .03 * W(t), .35 * W(t), 0), 'head': (.22 + .02 * W(t, 2), .22 * W(t, 1, -.05), .05 * W(t)), 'jaw': (.12 + .03 * W(t, 20), 0, 0)}, ss, sq, sph()) for t in T(40)])
    add('nap', 4., [r.pose({'earL': (.35 + .3 * max(0, W(t)) ** 20, 0, 0), 'earR': (.35, 0, 0), **tl, 'chest': (.10 + .012 * W(t), 0, 0), 'neck': (.52 + .012 * W(t), .22, 0), 'head': (-.42, .16, .10)}, ss, sq, sph()) for t in T(16)])
    # flat on the side in the sun: posed upright, then laid over
    G = np.eye(4); G[:3, :3] = rot(0, 0, PI / 2 + .04); G[:3, 3] = [.35, .118, 0]
    side = lambda t: dict(fl=dict(d=(-.045, .02, .10), f=.35, p=.55), fr=dict(d=(.02, .035, .16), f=.15, p=.45), hl=dict(d=(-.05, .03, .02), f=.15, p=.55), hr=dict(d=(.01, .04, .11), f=-.1, p=.5))
    add('lie', 4.5, [r.pose({'earL': (.25 * max(0, W(t, 1, .2)) ** 24, 0, 0), 'waist': (.02, 0, 0), 'chest': (.03 + .012 * W(t, 2), .012 * W(t, 2), 0), 'neck': (.12, .17, 0), 'head': (.10, .10, .04), 'tail1': (.1, .16 + .10 * max(0, W(t, 1, .55)) ** 6, 0), 'tail2': (.15, .10 + .22 * max(0, W(t, 1, .5)) ** 6, 0), 'tail3': (.12, .04 + .25 * max(0, W(t, 1, .46)) ** 6, 0)}, paws=side(t), G=G @ about(rot(0, 0, .012 * W(t, 2)), r.r['hip'])) for t in T(22)])
    tr = lambda t, up, a=.10: {'tail1': (up, a * W(t), 0), 'tail2': (up * .5, a * W(t, 1, -.12), 0), 'tail3': (up * .4, a * W(t, 1, -.24), 0)}
    dg = dict(hl=0, fr=.02, hr=.5, fl=.52)
    walk = lambda hd: lambda t: dict(root=(0, .035 * W(t), .025 * W(t, 1, .25)), ang={**tr(t, .35), 'waist': (0, -.05 * W(t), 0), 'chest': (0, -.03 * W(t), -.02 * W(t, 1, .25)), 'neck': (.10 + .035 * W(t, 2) + hd, .02 * W(t), 0), 'head': (.02 - .03 * W(t, 2) + hd * .15, 0, 0), 'earL': (.05 * W(t, 2), 0, 0), 'earR': (.05 * W(t, 2), 0, 0)})
    ph = dict(hl=0, fl=.76, hr=.5, fr=.26); add('walk', .86, gait(r, 22, 1.0, .86, .60, ph, .055, .007, walk(0)), 1.0)
    add('sniff', 1.05, gait(r, 22, .55, 1.05, .64, ph, .04, .006, walk(.62)), .55)
    add('trot', .54, gait(r, 18, 2.3, .54, .40, dg, .085, .018, lambda t: dict(root=(.01 * W(t, 2), .02 * W(t), 0), ang={**tr(t, .55, .07), 'waist': (.012 * W(t, 2), -.03 * W(t), 0), 'neck': (.06 + .03 * W(t, 2), 0, 0), 'head': (.03 - .03 * W(t, 2), 0, 0), 'jaw': (.14, 0, 0), 'earL': (.09 * W(t, 2, .3), 0, 0), 'earR': (.09 * W(t, 2, .3), 0, 0)})), 2.3)
    add('run', .42, gait(r, 16, 5.2, .42, .235, dict(hl=0, hr=.09, fl=.50, fr=.40), .13, .0, lambda t: dict(hip=np.array([0, .035 * W(t, 1, .55) - .02, 0]), root=(.16 * W(t, 1, .30), 0, 0), ang={**tr(t, .5, .05), 'waist': (.17 * W(t, 1, .05), 0, 0), 'chest': (.12 * W(t, 1, .05), 0, 0), 'neck': (.22 - .16 * W(t, 1, .25), 0, 0), 'head': (.02 - .10 * W(t, 1, .30), 0, 0), 'jaw': (.20, 0, 0), 'earL': (.35 + .15 * W(t), 0, 0), 'earR': (.35 + .15 * W(t), 0, 0)}), .8), 5.2)
    save('dog', C)
def cat():
    r = Rig(np.load(OUT + 'cat.npz')['rest']); C = {}; add = lambda n, dur, P, speed=0, loop=True: C.update({n: dict(dur=dur, P=np.array(P), speed=speed, loop=loop)}); T = lambda n: np.arange(n) / n; q = r.r
    up = lambda t, a=.95: {'tail1': (a, .08 * W(t), 0), 'tail2': (.45, .10 * W(t, 1, -.1), 0), 'tail3': (.40, .14 * W(t, 1, -.2), 0), 'tail4': (-.55, .22 * W(t, 1, -.3), 0)}
    add('stand', 4., [r.pose({**up(t, .3), 'chest': (.008 * W(t, 2), 0, 0), 'neck': (.03 * W(t), .25 * W(t), 0), 'head': (.05, .25 * W(t, 1, -.05), 0)}) for t in T(22)])
    rr, h = (-.62, 0, 0), (0, -.158, .045); ty = q['fl_paw'][1]; z0 = q['hip'][2]
    sp = lambda: dict(fl=dict(at=(.018, ty, z0 + .295), f=-.05), fr=dict(at=(-.018, ty, z0 + .305), f=-.05), hl=dict(at=(.062, ty, z0 + .085), f=-1.3, out=.35), hr=dict(at=(-.062, ty, z0 + .09), f=-1.3, out=.35))
    curl = lambda t: {'tail1': (.20, .95, 0), 'tail2': (.15, .85, 0), 'tail3': (.0, .95, 0), 'tail4': (-.05, .75 + .25 * W(t, 2), 0)}
    body = lambda t: {'waist': (.10, 0, 0), 'chest': (.22 + .008 * W(t, 3), 0, 0)}
    add('sit', 5., [r.pose({**curl(t), **body(t), 'neck': (.18, .30 * W(t), 0), 'head': (.16 + .03 * W(t, 2), .35 * W(t, 1, -.04), .05 * W(t))}, h, rr, sp()) for t in T(26)])
    def gp(t): p = sp(); u = max(0, W(t, 1)) ** .5; p['fr'] = dict(at=(-.022, .215 + .02 * W(t, 4), z0 + .385), f=.55, p=.9, out=.4); return p
    add('groom', 1.6, [r.pose({**curl(t), **body(t), 'neck': (.40 + .05 * W(t, 4), -.05, 0), 'head': (.40 + .12 * W(t, 4, .1), -.06, -.12)}, h, rr, gp(t)) for t in T(28)])
    lp = lambda: dict(fl=dict(at=(.026, ty, q['fl_upper'][2] + .065), f=-1.2, out=.3), fr=dict(at=(-.026, ty, q['fl_upper'][2] + .07), f=-1.2, out=.3), hl=dict(at=(.060, ty, z0 + .10), f=-1.35, out=.5), hr=dict(at=(-.060, ty, z0 + .105), f=-1.35, out=.5))
    lo = {'tail1': (.12, .75, 0), 'tail2': (.25, .8, 0), 'tail3': (.05, .8, 0), 'tail4': (-.05, .6, 0)}
    add('loaf', 5., [r.pose({**lo, 'chest': (.01 * W(t, 3), 0, 0), 'neck': (-.25, .18 * W(t), 0), 'head': (.38 + .02 * W(t, 2), .20 * W(t, 1, -.05), 0)}, (0, -.158, .02), (.03, 0, 0), lp()) for t in T(22)])
    add('nap', 4., [r.pose({**lo, 'waist': (.05, .22, 0), 'chest': (.10 + .015 * W(t), .30, 0), 'neck': (.35, .35, 0), 'head': (.10, .35, .18)}, (0, -.150, .02), (.03, 0, 0), lp()) for t in T(14)])
    ph = dict(hl=0, fl=.76, hr=.5, fr=.26); add('walk', .72, gait(r, 20, .7, .72, .62, ph, .035, .004, lambda t: dict(root=(0, .05 * W(t), .03 * W(t, 1, .25)), ang={**up(t), 'waist': (0, -.07 * W(t), 0), 'chest': (.02, -.04 * W(t), 0), 'neck': (.14, .03 * W(t), 0), 'head': (.02 + .02 * W(t, 2), 0, 0)})), .7)
    add('run', .36, gait(r, 14, 3.4, .36, .26, dict(hl=0, hr=.08, fl=.50, fr=.42), .07, .0, lambda t: dict(hip=np.array([0, .02 * W(t, 1, .55) - .015, 0]), root=(.18 * W(t, 1, .30), 0, 0), ang={'tail1': (.15, 0, 0), 'tail2': (.35, 0, 0), 'waist': (.26 * W(t, 1, .05), 0, 0), 'chest': (.18 * W(t, 1, .05), 0, 0), 'neck': (.25 - .2 * W(t, 1, .25), 0, 0), 'head': (-.02, 0, 0)}), .8), 3.4)
    save('cat', C)
def save(n, C): np.savez_compressed(OUT + n + '_clips.npz', **{f'{k}|{c["dur"]}|{c["speed"]}|{int(c["loop"])}': c['P'][:, :, :3].astype(np.float32) for k, c in C.items()}); print(n, {k: len(c['P']) for k, c in C.items()}, sum(len(c['P']) for c in C.values()), 'rows')
if __name__ == '__main__':
    for f in sys.argv[1:] or ['dog', 'cat']: globals()[f]()
