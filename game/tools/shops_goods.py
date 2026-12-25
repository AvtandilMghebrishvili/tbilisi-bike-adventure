# What stands in the windows and on the pavement: display strips, dressed figures, plants, flower buckets, crates seen from above.
# /home/user/assets/v/bin/python tools/shops_goods.py [cells]   →  site/tex/shop-goods.webp   (cells are kept in /tmp/shops_cells)
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shops_kit import *; import shops_kit as K
from mathutils import noise
from PIL import Image
OUT = os.environ.get('OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../site/tex/'); TMP = '/tmp/shops_cells/'; os.makedirs(TMP, exist_ok=True); pi = math.pi

def light(): lamp(0, -1.2, 2.2, 2.4, 105, 0xfff2e0, 1, (-.5, 0, 0)); lamp(-2, -1.5, 1, 1.5, 34, 0xe4eeff, 1.5, (-1, 0, -.9)); lamp(1.8, .8, 1.8, 1, 30, 0xffe0b8, 1, (.6, 0, 1))
# ---- strips 1.6 × .8 m
def step(z, y, w=1.56, c=0xc9a47a): box(0, y, 0, w, .16, z, WOOD(c))
def bottles(): step(.18, .2, c=0x7a5236); row('bottle', -.76, .76, .16, .18, dep=1); row('bottle', -.72, .72, 0, 0, dep=1); lathe([(.02, 0), (.09, .1), (.12, .2), (.09, .32), (.05, .38), (.055, .4)], mat(0xa8623f, .85, noise=.2, scale=9), (-.45, -.16, 0), 32); put('wooden_crate_01', .4, -.2, 0, h=.16); row('bottle', .22, .58, -.2, .06, dep=1)
def bread():
    step(.2, .22); row('bread', -.76, .1, .2, .2); [shoti(.2 + i * .15, .2, .2, .1) for i in range(4)]
    for x in (-.5, .05, .58): put('wicker_basket_01', x, -.05, 0, h=.13); [put('ob/f9b22b6e76', x + (j - 1) * .11, -.05, .07 + j % 2 * .04, 1.3 + R.random() * .5, h=.1) if x else 0 for j in range(3)]; [put('croissant', x + (j % 3 - 1) * .1, -.05, .1 + j // 3 * .05, R.uniform(-.4, .4)) for j in range(6)] if x == .05 else 0
def cakes():
    for x, z, n in ((-.6, .26, 'strawberry_chocolate_cake'), (-.22, .12, 'carrot_cake'), (.18, .3, 'strawberry_chocolate_cake'), (.58, .14, 'carrot_cake')): lathe([(0, 0), (.09, 0), (.02, .03), (.02, z - .02), (.15, z - .01), (.155, z)], mat(0xf4efe6, .25), (x, .05, 0), 36); lathe([(0, z), (.155, z)], mat(0xf4efe6, .25), (x, .05, 0), 36); put(n, x, .05, z, x * 5)
    row('bun', -.42, .02, -.2, 0); row('croissant', .3, .75, -.2, 0); put('tea_set_01', -.65, -.2, 0, part=0)
def bookstrip(): step(.26, .24, c=0x7a5236); row('book', -.76, -.1, .2, .26); put('book_encyclopedia_set_01', .42, .2, .26); row('face', -.74, .78, .02, 0); [box(.2 + i * .3, -.18, j * .03, .2, .14, .028, mat(R.choice(BRIGHT)), R.uniform(-.1, .1)) for i in range(2) for j in range(4)]
def shoes():
    step(.3, .22, c=0xe8e2d6); step(.15, .02, c=0xe8e2d6); [(shoe(x - .07, y, z, .35), shoe(x + .05, y + .1, z, .5)) for z, y, xs in ((.3, .2, (-.6, -.2, .2, .6)), (.15, 0, (-.42, 0, .42)), (0, -.2, (-.6, -.2, .22, .62))) for x in xs]
def gear(): step(.24, .22, c=0xf0f0f0); put('television_02', -.42, .2, .24, h=.42); put('boombox', .25, .2, .24, h=.22); put('classic_laptop', -.5, -.1, 0, h=.26); put('Camera_01', .02, -.1, 0, h=.13); put('gamepad', .3, -.15, 0, h=.07); put('vintage_radio_transceiver', .62, .2, .24, h=.22, part=0); row('phone', .42, .78, -.05, 0); row('phone', -.2, .2, .1, 0)
def groceries(): step(.24, .22); row('food', -.76, -.2, .2, .24); row('can', -.18, .4, .2, .24); row('clean', .42, .78, .2, .24); row('box', -.76, .1, .02, 0, .22); [put('food_apple_01', .25 + i % 4 * .085, -.1 + i // 4 * .085, 0, i, h=.075) for i in range(8)]; [put('bananas', .66, -.05, 0, .5, h=.1)]; row('can', -.7, .1, -.2, 0)
def meds(): step(.28, .22, c=0xffffff); row('med', -.76, .78, .2, .28, .3); row('med', -.76, -.1, 0, 0, .22); row('tonic', 0, .75, 0, 0, .22); [ball(.035, mat(0x1f9a5c, .4), (-.6 + i * .3, -.2, .035)) for i in range(0)]
def tools(): step(.26, .22, c=0x9aa0a4); row('tool', -.76, .2, .2, .26, .3); row('paint', .22, .78, .2, .26, .24); row('tin', -.76, -.1, 0, 0); put('Drill_01', .1, -.05, 0, h=.2); put('metal_toolbox', .5, -.05, 0, h=.2); put('handsaw_wood', -.4, -.2, 0)
def gifts(): step(.26, .22); [put(n, x, .2, .26, h=h) for n, x, h in (('ceramic_vase_03', -.62, .3), ('brass_pot_01', -.3, .2), ('antique_ceramic_vase_01', .02, .36), ('ceramic_vase_04', .34, .26), ('brass_vase_01', .62, .32))]; [put(n, x, -.05, 0, h=h) for n, x, h in (('jug_01', -.55, .24), ('ceramic_vase_02', -.25, .2), ('tea_set_01', .2, .14), ('wicker_basket_01', .6, .12))]
def tonics(): step(.3, .22, c=0xf4efe8); step(.14, .04, c=0xf4efe8); row('tonic', -.76, .78, .2, .3, .24); row('tonic', -.76, .78, .02, .14, .24); row('tonic', -.7, .3, -.16, 0, .24); put('potted_plant_04', .55, -.16, 0, h=.24)
def bags(): step(.28, .22, c=0xe8e2d6); [bag(x, .2, .28, c) for x, c in ((-.56, 0x7a2f2a), (-.15, 0xc9a35a), (.25, 0x2f4a42), (.62, 0x2a2a2c))]; [bag(x, -.05, 0, c) for x, c in ((-.35, 0x8c6b52), (.45, 0x55604a))]; shoe(.02, -.1, 0, .3); shoe(.12, .0, 0, .4); row('fold', -.8, -.5, -.05, 0)
# ---- dressed figures, 1 × 2 m
def figure(name, H, layers, skirt=None, turn=0, c0=0xe9e4dc):
    k = lib(name)[0]; s = H / k[1].z; cs = []; V = []; F = []; N = []
    for d, M in k[0]:
        b = len(V); V += [(M @ v.co) * s for v in d.vertices]; nm = M.to_3x3().inverted().transposed(); N += [(nm @ v.normal).normalized() for v in d.vertices]; F += [tuple(b + i for i in p.vertices) for p in d.polygons]
    cov = [any(z0 + .03 < v.z < z1 - .03 and abs(v.x) < xm - .03 for z0, z1, off, c, xm in layers) for v in V]; mesh([tuple(v) for v in V], [f for f in F if not all(cov[i] for i in f)], mat(c0, .35), True, rot=(0, 0, turn))
    for z0, z1, off, c, xm in layers:
        ok = [z0 < v.z < z1 and abs(v.x) < xm for v in V]; P = [tuple(v + n * (off * (1 + .7 * noise.noise(v * 9)) + .008 * math.sin(v.z * 40 + 6 * v.x))) for v, n in zip(V, N)]; ff = [f for f in F if (any if name == M1 else all)(ok[i] for i in f)]
        o = mesh(P, ff, mat(c, .9, noise=.12, scale=22), True, rot=(0, 0, turn)); q = o.modifiers.new('w', 'WELD'); q.merge_threshold = .002; q = o.modifiers.new('m', 'SMOOTH'); q.iterations = 14; q.factor = .5; q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .012; q.offset = 1; q = o.modifiers.new('u', 'SUBSURF'); q.levels = q.render_levels = 1
    if skirt:
        z1, z0, r1, r0, c = skirt; n = 72; P = [((r1 + (r0 - r1) * t ** .8) * (1 + .07 * t * math.sin(i / n * 6.2832 * 11 + t)) * math.cos(i / n * 6.2832), .72 * (r1 + (r0 - r1) * t ** .8) * (1 + .09 * t * math.sin(i / n * 6.2832 * 11 + t)) * math.sin(i / n * 6.2832), z1 + (z0 - z1) * t) for t in [j / 14 for j in range(15)] for i in range(n)]
        o = mesh(P, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(14) for i in range(n)], mat(c, .9, noise=.12, scale=22), True, rot=(0, 0, turn)); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .006
    lathe([(0, 0), (.17, 0), (.17, .012), (0, .015)], mat(0x9a9da0, .3, .9), n=40)
F1, M1 = 'ob/b7c03b34f4', 'ob/41e10234ae'
def dress(): figure(F1, 1.56, [(.86, 1.46, .016, 0xb5382c, .165)], (1.0, .5, .165, .34, 0xb5382c), .2)
def coat(): figure(F1, 1.56, [(.9, 1.47, .03, 0xb59a72, 9), (.06, .8, .01, 0x2a2a2c, .3)], (1.0, .55, .2, .27, 0xb59a72), -.25)
def suit(): figure(M1, 1.82, [(.84, 1.52, .022, 0x2b3444, 9), (.08, .98, .02, 0x2b3444, .3)], None, .2)
def casual(): figure(M1, 1.82, [(.9, 1.5, .024, 0x4f6b5a, 9), (.08, .98, .018, 0x6d7f8f, .3)], None, -.25)
def railfront(): rail(0, 0, 1.42, 1.5, 19, L=(.75, 1.1)); [tube([(x, 0, 0), (x, 0, 1.42)], .014, mat(0x2a2b2d, .35, .8)) for x in (-.75, .75)]; [tube([(x, -.25, .01), (x, .25, .01)], .014, mat(0x2a2b2d, .35, .8)) for x in (-.75, .75)]
def tree(): put('potted_plant_01', 0, 0, h=1.55)
def tree2(): put('potted_plant_02', 0, 0, .0, 1, h=.95)
def b1(): bunch(0, 0, 0, .2, 1.0, [0xc22f3f, 0xa8202f], 40, .045)
def b2(): bunch(0, 0, 0, .2, 1.0, [0xf3efe2, 0xe9b6c0], 40, .045)
def b3(): bunch(0, 0, 0, .2, 1.0, [0xe8b830, 0xd96a34], 40, .05)
def b4(): bunch(0, 0, 0, .2, 1.0, FLOWERS, 44, .045)
def churchkhela():
    for i in range(6):
        x = -.2 + i * .08; c = [0x5a2222, 0x8c5a2a, 0x6b2f1c, 0xa87a3a, 0x4a1c22, 0x7a4524][i]; n = 60; P = [((.022 + .004 * math.sin(j * 1.05 + i) + .003 * math.sin(j * 2.3 + i * 2)) * math.sin(min(1, j / 5, (n - j) / 5) * pi / 2), .62 - j / n * .5) for j in range(n + 1)]
        lathe(P[::-1], mat(c, .5, noise=.35, scale=20), (x, R.uniform(-.02, .02), 0), 14); tube([(x, 0, .6), (x, 0, .72)], .003, mat(0xe8dcc0))
    tube([(-.27, 0, .72), (.27, 0, .72)], .012, WOOD(0x7a5236))
def tonewindow(): [box(0, .1, z - .02, 1.3, .3, .02, WOOD(0x9a6f48)) for z in (.02, .5)]; [shoti(-.55 + i * .1, .06, .24 + z, R.uniform(-.1, .1), True) for i in range(12) for z in (0, .48)]
def hangbag(): tube([(-.3, 0, .74), (.3, 0, .74)], .008, mat(0x2a2b2d, .35, .8)); [(bag(x, 0, z, c)) for x, z, c in ((-.17, .4, 0x7a2f2a), (.17, .42, 0xc9a35a), (0, .05, 0x2f4a42))]
# ---- crates seen from above, .6 × .45 m
def heap(f, d, n=2):
    box(0, 0, -.02, .7, .55, .02, mat(0x4a3a28)); 
    for q in range(n):
        y = -.3
        j = 0
        while y < .32:
            x = -.38 + (j % 2) * d / 2 + q * d * .5
            while x < .38: f(x + R.uniform(-.1, .1) * d, y + q * d * .4 + R.uniform(-.1, .1) * d, q * d * .62 + d * .3); x += d
            y += d * .87; j += 1
rnd = lambda: (R.random() * 6, R.random() * 6, R.random() * 6)
def tomato(x, y, z): ball(.036, mat(R.choice([0xc42a1a, 0xd13a20, 0xb8241a]), .22), (x, y, z), (1, 1, .82), (R.uniform(-.5, .5), R.uniform(-.5, .5), 0), .06); [leaf(x, y, z + .028, .02, 0x4a7a30) for _ in range(4)]
def cuke(x, y, z): ball(.02, mat(R.choice([0x2f5a26, 0x3d6b2c]), .4, noise=.35, scale=30), (x, y, z), (4.4, 1, 1), (0, 0, R.uniform(-.25, .25)), .08)
def egg(x, y, z): ball(.035, mat(0x35183a, .4), (x, y, z), (2.6, 1, 1), (0, R.uniform(-.1, .1), R.uniform(-.3, .3)), .08); ball(.018, mat(0x4a6b30, .6), (x + .085, y, z), (1.2, 1, 1))
def pot(x, y, z): ball(.034, mat(R.choice([0xb08a58, 0x9c7848, 0xc09a66]), .85, noise=.3, scale=30), (x, y, z), (1.35, 1, .9), rnd(), .25)
def pep(x, y, z): c = R.choice([0xc4261a, 0xd98a1e, 0x4f8a2c, 0xc4261a]); ball(.042, mat(c, .2), (x, y, z), (1.25, .95, .9), rnd(), .3)
def grape(x, y, z): [ball(.0135, mat(R.choice([0x3a1a35, 0x4a2244, 0x2a1530]), .3), (x + R.gauss(0, .022), y + R.gauss(0, .03), z + R.uniform(0, .03))) for _ in range(16)]
def herb(x, y, z): [leaf(x + R.gauss(0, .02), y + R.gauss(0, .02), z, R.uniform(.03, .06), R.choice([0x3f7a2c, 0x2f6426, 0x5a9438])) for _ in range(14)]
def nut(x, y, z): ball(.018, mat(R.choice([0xa87a4a, 0x94683c]), .8, noise=.4, scale=60), (x, y, z), (1.15, 1, 1), rnd(), .3)
def model(n, h): return lambda x, y, z: put(n, x, y, z - h * .4, h=h, rot=(R.uniform(-.5, .5), R.uniform(-.5, .5), R.random() * 6))
HEAPS = [('tomato', tomato, .068, 2), ('cucumber', cuke, .042, 2), ('apple', model('food_apple_01', .075), .078, 2), ('lime', model('food_lime_01', .05), .042, 2), ('mandarin', model('ob/63e3afa5aa', .055), .066, 2), ('lemon', model('lemon', .055), .046, 2), ('potato', pot, .07, 2), ('eggplant', egg, .075, 2),
         ('onion', model('yellow_onion', .06), .05, 2), ('pomegranate', model('food_pomegranate_01', .085), .09, 2), ('pepper', pep, .08, 2), ('grape', grape, .08, 1), ('herb', herb, .06, 1), ('pear', model('food_pears_asian_01', .075), .078, 2), ('walnut', nut, .036, 2), ('avocado', model('food_avocado_01', .06), .05, 2)]
CELLS = [(f, (i % 4 * 512, i // 4 * 256, 512, 256), (1.6, .8), 14) for i, f in enumerate((bottles, bread, cakes, bookstrip, shoes, gear, groceries, meds, tools, gifts, tonics, bags))]
CELLS += [(f, (i * 256, 768, 256, 512), (1, 2), 0) for i, f in enumerate((dress, coat, suit, casual))] + [(railfront, (1024, 768, 512, 512), (1.6, 1.6), 4), (tree, (1536, 768, 256, 512), (.8, 1.6), 4), (tree2, (1792, 768, 256, 512), (.8, 1.6), 4)]
CELLS += [(f, (i * 256, 1280, 256, 384), (.6, .9), 18) for i, f in enumerate((b1, b2, b3, b4))] + [(churchkhela, (1024, 1280, 256, 384), (.52, .78), 0), (tonewindow, (1280, 1280, 512, 384), (1.28, .96), 0), (hangbag, (1792, 1280, 256, 384), (.6, .9), 0)]
if __name__ == '__main__':
    pick = sys.argv[1:]; K.R.seed(3)
    for f, (x, y, w, h), (sx, sy), tilt in CELLS:
        if (pick and f.__name__ not in pick): continue
        t = time.time(); K.R.seed(w + x + y); reset(); light(); f(); a = tilt * pi / 180; camera((0, -5 * math.cos(a), sy / 2 * math.cos(a) + 5 * math.sin(a) - .005), (pi / 2 - a, 0, 0), sx, sy, w, h); shoot(TMP + f.__name__ + '.png'); print('CELL', f.__name__, round(time.time() - t), flush=True)
    for n, f, d, k in HEAPS:
        if (pick and n not in pick): continue
        t = time.time(); K.R.seed(7); reset(); lamp(-.8, -.5, 1.6, 1.5, 26, 0xfff2e0, 1.5, (-.3, -.45, 0)); bpy.context.scene.render.film_transparent = False; heap(f, d, k); camera((0, 0, 3), (0, 0, 0), .6, .45, 256, 192); shoot(TMP + n + '.png'); print('CELL', n, round(time.time() - t), flush=True)
    S = Image.new('RGBA', (2048, 2048))
    P = [(f.__name__, c) for f, c, _, _ in CELLS] + [(q[0], (i % 8 * 256, 1664 + i // 8 * 192, 256, 192)) for i, q in enumerate(HEAPS)]
    for n, (x, y, w, h) in P:
        if os.path.exists(TMP + n + '.png'): S.paste(Image.open(TMP + n + '.png').convert('RGBA').resize((w, h)), (x, y))
    S.save(OUT + 'shop-goods.webp', quality=86, alpha_quality=88, method=6); print('GOODS', os.path.getsize(OUT + 'shop-goods.webp') // 1000, 'kB')
