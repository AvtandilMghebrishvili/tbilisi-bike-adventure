"""MakeHuman body data (CC0) in numpy: shapes a body from sliders, fits .mhclo clothes and hair to it."""
import json, os, re, subprocess, numpy as np
A = os.environ.get('PEOPLE_ASSETS', '/home/user/assets/people'); MH = A + '/dl/mh/'; RAW = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/'

def obj(path):
    """verts, uvs, faces[(vi, ti)] by group, material order kept"""
    V, U, F, G = [], [], [], []; g = ''
    for l in open(path, errors='ignore'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): U.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '): g = l.split()[1] if len(l.split()) > 1 else ''
        elif l.startswith('f '):
            p = [q.split('/') for q in l.split()[1:]]; F.append(([int(q[0]) - 1 for q in p], [int(q[1]) - 1 if len(q) > 1 and q[1] else 0 for q in p])); G.append(g)
    return np.array(V), np.array(U or [[0, 0]]), F, G

def target(name):
    """name relative to data/targets without .target -> (idx, delta) or None"""
    f = MH + 'targets/' + name + '.target'; c = f + '.npz'
    if os.path.exists(c): z = np.load(c); return z['i'], z['d']
    if os.path.exists(f + '.none'): return None
    os.makedirs(os.path.dirname(f), exist_ok=True); r = subprocess.run(['curl', '-s', '--retry', '3', '-w', '%{http_code}', '-o', f, RAW + 'targets/' + name + '.target'], capture_output=True, text=True).stdout
    if r != '200': os.path.exists(f) and os.remove(f); open(f + '.none', 'w'); return None
    L = [l.split() for l in open(f) if l.strip() and l[0] != '#']; i = np.array([int(l[0]) for l in L], int); d = np.array([[float(x) for x in l[1:4]] for l in L], float).reshape(-1, 3); np.savez(c, i=i, d=d); os.remove(f); return i, d

BASE = None
def base():
    global BASE
    if BASE is None: BASE = obj(MH + 'base.obj')
    return BASE

def shape(gender=.5, age=.5, muscle=.5, weight=.5, height=.5, prop=.7, cup=.5, firm=.5, race=(0, 0, 1), extra={}):
    """gender 0 woman..1 man, age 0 baby .19 child .5 young 1 old; race = african, asian, caucasian. Returns verts in decimetres."""
    V = base()[0].copy(); missing = []
    def add(n, w):
        if abs(w) < 1e-4: return
        t = target(n)
        if t is None: missing.append(n); return
        V[t[0]] += t[1] * w
    G = {'female': 1 - gender, 'male': gender}
    if age < .1875: k = age / .1875; AG = {'baby': 1 - k, 'child': k}
    elif age < .5: k = (age - .1875) / .3125; AG = {'child': 1 - k, 'young': k}
    else: k = (age - .5) * 2; AG = {'young': 1 - k, 'old': k}
    tri = lambda x, a, b, c: {a: max(0, 1 - 2 * x), b: 1 - abs(2 * x - 1), c: max(0, 2 * x - 1)}
    M = tri(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle'); Wt = tri(weight, 'minweight', 'averageweight', 'maxweight')
    H = {'minheight': max(0, 1 - 2 * height), 'maxheight': max(0, 2 * height - 1)}; P = {'uncommonproportions': max(0, 1 - 2 * prop), 'idealproportions': max(0, 2 * prop - 1)}
    s = sum(race); R = dict(zip(('african', 'asian', 'caucasian'), [r / s for r in race])); C = tri(cup, 'mincup', 'averagecup', 'maxcup'); Fi = tri(firm, 'minfirmness', 'averagefirmness', 'maxfirmness')
    for g, gw in G.items():
        for a, aw in AG.items():
            w = gw * aw
            if w < 1e-4: continue
            for r, rw in R.items(): add(f'macrodetails/{r}-{g}-{a}', w * rw)
            for m, mw in M.items():
                for q, qw in Wt.items():
                    x = w * mw * qw
                    if x < 1e-4: continue
                    add(f'macrodetails/universal-{g}-{a}-{m}-{q}', x)
                    for h, hw in H.items(): add(f'macrodetails/height/{g}-{a}-{m}-{q}-{h}', x * hw)
                    for p, pw in P.items(): add(f'macrodetails/proportions/{g}-{a}-{m}-{q}-{p}', x * pw)
                    if g == 'female' and a != 'baby':
                        for c, cw in C.items():
                            for f, fw in Fi.items():
                                if c == 'averagecup' and f == 'averagefirmness': continue
                                add(f'breast/{g}-{a}-{m}-{q}-{c}-{f}', x * cw * fw)
    for n, w in extra.items(): add(n, w)
    if missing: print('missing targets', sorted(set(missing))[:8], len(missing))
    return V

def joints(V):
    """joint cubes of the helper mesh -> centre"""
    _, _, F, G = base(); J = {}
    for (f, _), g in zip(F, G):
        if g.startswith('joint-'): J.setdefault(g, set()).update(f)
    return {k: V[list(v)].mean(0) for k, v in J.items()}

def mhclo(path):
    """-> dict(obj, ref idx (n,3), weights, offsets, scales, delete set, mat, zdepth)"""
    d = {'w': [], 'i': [], 'o': [], 'del': set(), 'sc': {}, 'mat': None, 'obj': None, 'name': os.path.basename(path)[:-6]}; mode = ''
    for l in open(path, errors='ignore'):
        t = l.split()
        if not t or t[0][0] == '#': continue
        k = t[0]
        if k in ('x_scale', 'y_scale', 'z_scale'): d['sc'][k[0]] = (int(t[1]), int(t[2]), float(t[3]))
        elif k == 'obj_file': d['obj'] = os.path.join(os.path.dirname(path), ' '.join(t[1:]))
        elif k == 'material': d['mat'] = os.path.join(os.path.dirname(path), ' '.join(t[1:]))
        elif k == 'z_depth': d['z'] = float(t[1])
        elif k == 'verts': mode = 'v'
        elif k == 'weights': mode = 'x'
        elif k == 'delete_verts': mode = 'd'
        elif mode == 'v' and re.match(r'^-?\d', k):
            if len(t) == 1: d['i'].append([int(k)] * 3); d['w'].append([1, 0, 0]); d['o'].append([0, 0, 0])
            else: d['i'].append([int(x) for x in t[:3]]); d['w'].append([float(x) for x in t[3:6]]); d['o'].append([float(x) for x in t[6:9]] if len(t) >= 9 else [0, 0, 0])
        elif mode == 'd':
            q = l.replace('-', ' - ').split(); n = 0
            while n < len(q):
                if n + 2 < len(q) and q[n + 1] == '-': d['del'].update(range(int(q[n]), int(q[n + 2]) + 1)); n += 3
                else: d['del'].add(int(q[n])); n += 1
        elif not re.match(r'^-?\d', k): mode = '' if mode != 'x' else mode
    for k in 'iwo': d[k] = np.array(d[k])
    return d

def fit(c, V):
    s = np.ones(3)
    for a, (p, q, l) in c['sc'].items(): k = 'xyz'.index(a); s[k] = abs(V[p][k] - V[q][k]) / l
    return (V[c['i']] * c['w'][..., None]).sum(1) + c['o'] * s
