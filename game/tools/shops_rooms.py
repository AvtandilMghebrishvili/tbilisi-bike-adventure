# The rooms behind the shop windows. Each is a small furnished set, 5 m wide, 3 m high, 4 m deep, photographed flat from seven sides:
# back wall, two cut-out layers of furniture, both side walls, floor, ceiling. shops.js puts them back into depth.
# /home/user/assets/v/bin/python tools/shops_rooms.py [names]   →  site/tex/shop-room-<name>.webp
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shops_kit import *; import shops_kit as K
from PIL import Image
OUT = os.environ.get('OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../site/tex/'); W, H, D = 5, 3, 4; pi = math.pi

def shell(wall, floor, ceil=0xe9e4da, light=0xffd9ae, e=70, side=None):
    layer('floor'); box(W / 2, D / 2, -.1, W, D, .1, floor); layer('ceil'); box(W / 2, D / 2, H, W, D, .1, mat(ceil, .9)); layer('back'); box(W / 2, D + .05, 0, W, .1, H, wall)
    layer('left'); box(-.05, D / 2, 0, .1, D, H, side or wall); layer('right'); box(W + .05, D / 2, 0, .1, D, H, side or wall); lamp(W / 2, 2.2, H - .06, 3.6, e * 1.5, light, 2.6); lamp(W / 2, .3, 2.6, 4, e * .8, light, .5, (-.7, 0, 0))
    layer('back'); box(W / 2, D - .01, 0, W, .03, .1, mat(0x3a332c))
def shelves(x0, x1, zs, goods, m, back='back', y=3.8, dep=.34, frame=True):
    layer(back); [box((x0 + x1) / 2, y, z - .03, x1 - x0, dep, .03, m) for z in zs]
    if frame: [box(x, y, 0, .04, dep, zs[-1] + .34, m) for x in (x0, x1)]; box((x0 + x1) / 2, y, zs[-1] + .34, x1 - x0 + .04, dep, .04, m)
    for i, z in enumerate(zs): row(goods[i % len(goods)], x0 + .03, x1 - .03, y - .04, z, (zs[i + 1] - z if i + 1 < len(zs) else .36) - .05)
def sideshelves(side, y0, y1, zs, goods, m):   # shelves on a side wall: built along x, then turned
    n = len(K.ALL); x = 2.5; L = y1 - y0; shelves(0, L, zs, goods, m, side, 0, .3); T = Matrix.Translation((.16 if side == 'left' else W - .16, y0 if side == 'left' else y1, 0)) @ Matrix.Rotation(pi / 2 if side == 'left' else -pi / 2, 4, 'Z')
    bpy.context.view_layer.update()
    for o in K.ALL[n:]: o.matrix_world = T @ o.matrix_world
def counter(x0, x1, y, m, top, h=1.0, lay='mid', dep=.6): layer(lay); box((x0 + x1) / 2, y, 0, x1 - x0, dep, h - .04, m); box((x0 + x1) / 2, y, h - .04, x1 - x0 + .06, dep + .08, .04, top); [box(x0 + (i + .5) * (x1 - x0) / 4, y - dep / 2 - .008, .12, (x1 - x0) / 4 - .08, .02, h - .3, m) for i in range(4)]
def pendants(xs, y, z, kind='modern_ceiling_lamp_01', lay='near', e=26, c=0xffc98a):
    layer(lay)
    for x in xs:
        if kind == 'globe': ball(.11, mat(0xffe2b8, emit=5), (x, y, z)); tube([(x, y, z + .1), (x, y, H)], .006, mat(0x222222))
        elif kind == 'cone': lathe([(.03, .22), (.05, .16), (.19, 0), (.18, 0), (.04, .15)], mat(0x23282a, .4, .5), (x, y, z), 24); ball(.05, mat(0xffe2b8, emit=9), (x, y, z + .03)); tube([(x, y, z + .2), (x, y, H)], .006, mat(0x222222))
        else: put(kind, x, y, z, h=H - z)
        l = bpy.data.lights.new('p', 'POINT'); l.energy = e; l.color = col(c)[:3]; l.shadow_soft_size = .12; o = bpy.data.objects.new('p', l); bpy.context.scene.collection.objects.link(o); o.location = (x, y, z - .12)
def table(x, y, chairs='WoodenChair', cloth=None, lay='near', set_=True):
    layer(lay); r = .38; m = WOOD(0x8a5f3c)
    if cloth: lathe([(0, .76), (r, .76), (r + .03, .5), (r + .06, .42)], mat(cloth, .9), (x, y, 0), 40); lathe([(.05, 0), (.05, .7)], mat(0x222222), (x, y, 0))
    else: lathe([(0, .74), (r, .74), (r, .77), (0, .77)], m, (x, y, 0), 40); lathe([(.24, 0), (.24, .02), (.03, .04), (.03, .74)], mat(0x1d1d1f, .4, .7), (x, y, 0))
    for s in (-1, 1): put('dining_chair_02', x + s * .62, y, 0, s * pi / 2 + R.uniform(-.2, .2), h=.92)
    if set_: put('tea_set_01', x - .12, y, .77, part=2); put('tea_set_01', x + .15, y - .05, .77, part=3); put('ceramic_vase_01', x, y + .1, .77, h=.14); [leaf(x + R.uniform(-.03, .03), y + .1, .88, .08) for _ in range(6)]; flower(x, y + .1, .97, 0xe9b6c0, .03)
def pictures(L, side='back'):
    layer(side)
    for n, x, z, h in L: s = put(n, x, D - .04, z, h=h); n[:4] == 'fanc' or n == 'wall_clock' or [box(x + dx * s.x, D - .06, z + h * (.16 + dz), s.x * w, .004, h * q, mat(c, .6, noise=.2, scale=8)) for dx, dz, w, q, c in ((0, 0, .72, .68, R.choice(SOFT)), (R.uniform(-.1, .1), .12, .34, .4, R.choice(BRIGHT)), (.05, .05, .5, .2, R.choice(SOFT)))]
def plant(x, y, h=1.3, lay='near', n='potted_plant_01'): layer(lay); put(n, x, y, 0, R.random() * 6, h=h)
def board(x, z, w, h, lay='back', y=3.96, c=0x23282a):   # a menu board with chalk lines
    layer(lay); box(x, y, z, w, .03, h, mat(c, .9)); [box(x, y - .017, z + s, w + .04, .03, .03, WOOD(0x8a5f3c)) for s in (-.02, h)]
    for i in range(int(h / .09) - 1): q = R.uniform(.3, .55) * w; box(x - w / 2 + .06 + q / 2, y - .017, z + h - .12 - i * .09, q, .002, .018, mat(0xe8e2d2)); box(x + w / 2 - .1, y - .017, z + h - .12 - i * .09, .09, .002, .018, mat(0xe8c980))
TILE = lambda a, s=3: mat(a, .3, tex=None, noise=.05, scale=s)

def restaurant():
    shell(mat(0xb98a5a, .9, noise=.12, scale=3), WOOD(0x9a6f48), light=0xffc88a, e=45); layer('back'); box(2.5, 3.95, 0, 5, .06, 1.0, WOOD(0x6d452b)); shelves(.4, 2.2, [1.5, 1.95], ['vase', 'bottle'], WOOD(0x6d452b), frame=False); pictures([('hanging_picture_frame_01', 2.9, 1.6, .5), ('fancy_picture_frame_01', 3.6, 1.55, .7), ('hanging_picture_frame_02', 4.4, 1.65, .5)])
    layer('left'); [box(0, y, 1.5, .04, .5, .6, WOOD(0x6d452b)) for y in (1.2, 2.6)]; layer('right'); [box(5, y, 1.5, .04, .6, .7, mat(0x7a2f2a, .9, noise=.3, scale=12)) for y in (1.4, 2.8)]
    counter(3.0, 4.7, 2.75, WOOD(0x6d452b), WOOD(0x9a6f48)); row('bottle', 3.7, 4.6, 2.7, 1.0, dep=1); put('CashRegister_01', 3.3, 2.75, 1.0, h=.36); table(1.2, 2.6, cloth=0xb5382c, lay='mid'); table(1.0, 1.2, cloth=0xb5382c); table(3.5, 1.3, cloth=0xb5382c); pendants([1.0, 2.4, 3.8], 1.3, 2.05, 'cone')
def wine():
    shell(mat(0x8c5f45, .95, tex='../../biketbilisi/site/tex/brick-d.jpg', scale=.6), WOOD(0x7a5236), 0x4a3a2e, 0xffbf80, 48); m = WOOD(0x59381f); shelves(.3, 4.7, [.35, .75, 1.15, 1.55, 1.95, 2.35], ['bottle'], m); sideshelves('left', .5, 3.4, [.5, .95, 1.4, 1.85], ['bottle'], m); layer('right'); box(4.98, 2, 0, .06, 4, 1, m)
    counter(2.6, 4.6, 2.6, m, WOOD(0x9a6f48), 1.05); row('bottle', 2.8, 3.5, 2.55, 1.05, dep=1); put('jug_01', 4.2, 2.6, 1.05, h=.25); layer('near'); [put('wine_barrel_01', x, 1.35, 0, h=.9) for x in (.7, 1.45)]; row('bottle', .5, 1.6, 1.3, .9, dep=1)
    for x in (3.6, 4.4): lathe([(.05, 0), (.22, .25), (.3, .55), (.24, .85), (.12, 1.0), (.14, 1.06)], mat(0xa8623f, .85, noise=.2, scale=6), (x, 1.4, 0), 32)
    pendants([1.1, 2.5, 3.9], 1.7, 2.15, 'cone')
def cafe():
    shell(mat(0x6f7f74, .9, noise=.06), WOOD(0xb98a5e), light=0xffd2a0, e=60, side=mat(0xe8e0d0, .9)); layer('back'); box(2.5, 3.96, 0, 5, .04, 1.15, mat(0xf0ece2, .3)); shelves(2.7, 4.7, [1.45, 1.85], ['tea', 'tonic'], WOOD(), frame=False); board(.9, 1.35, .9, 1.1); board(1.95, 1.35, .9, 1.1)
    m = mat(0x2f4a42, .6); counter(.5, 4.0, 2.65, m, WOOD(0xc9a47a)); row('croissant', .7, 1.5, 2.6, 1.06); row('cake', 1.5, 2.3, 2.6, 1.02); box(1.45, 2.6, 1.0, 1.7, .4, .02, mat(0xe0e0e0, .3)); box(2.95, 2.7, 1, .7, .45, .42, mat(0xc4c8ca, .25, .9), bev=.03); [lathe([(.03, 0), (.04, .08)], mat(0xf4f0e8), (2.7 + i * .09, 2.65, 1.42)) for i in range(6)]
    table(1.0, 1.25, lay='near'); table(3.4, 1.35, lay='near'); plant(4.65, 1.1, 1.5); pendants([1.0, 2.2, 3.4], 1.9, 2.1, 'globe')
def salon():
    shell(mat(0xe6d6cf, .85), mat(0xcfc8bf, .25, noise=.08, scale=2), light=0xfff0dc, e=85); layer('back')
    for x in (.9, 2.5, 4.1): box(x, 3.97, .95, .8, .03, 1.35, mat(0xdfe6ea, .04, 1)); box(x, 3.985, .92, .86, .02, 1.41, mat(0xb58b4a, .3, .8)); box(x, 3.85, .8, 1.1, .3, .05, WOOD()); row('tonic', x - .4, x + .4, 3.8, .85)
    layer('mid'); [put('BarberShopChair_01', x, 2.8, 0, pi + .3, h=1.25) for x in (.9, 2.5, 4.1)]; sideshelves('left', .8, 2.6, [.6, 1.0, 1.4, 1.8], ['tonic'], mat(0xf4f0ea)); layer('right'); box(4.98, 2, 1, .03, 1.2, .9, mat(0xe0567e, .8))
    counter(3.3, 4.6, 1.4, mat(0xf0e6e0, .4), mat(0xd9b3b0, .3), 1.05, 'near'); row('tonic', 3.5, 4.1, 1.4, 1.05); plant(.45, 1.2, 1.35); put('modern_arm_chair_01', 1.4, 1.4, 0, pi - .4, h=.85); pendants([.9, 2.5, 4.1], 2.6, 2.3, 'globe')
def clothes():
    shell(mat(0xf0ebe2, .9), WOOD(0xd0b08a), light=0xfff0da, e=95); shelves(.3, 1.6, [.5, .95, 1.4, 1.85], ['fold'], WOOD()); rail_(3.3); sideshelves('left', .6, 3.2, [.4, .85, 1.3, 1.75], ['fold', 'bag', 'shoe', 'fold'], WOOD())
    layer('right'); n = len(K.ALL); rail(1.5, 0, 1.75, 2.6, 26); bpy.context.view_layer.update(); T = Matrix.Translation((4.72, 3.6, 0)) @ Matrix.Rotation(-pi / 2, 4, 'Z')
    for o in K.ALL[n:]: o.matrix_world = T @ o.matrix_world
    layer('mid'); rail(1.5, 2.6, 1.45, 1.6, 17); [box(x, 2.6, 0, .03, .4, .03, mat(0x222222)) or tube([(x, 2.6, 0), (x, 2.6, 1.45)], .012, mat(0x2a2b2d, .35, .8)) for x in (.7, 2.3)]; counter(3.2, 4.4, 2.8, mat(0xf5f1ea, .5), WOOD(), .95); put('classic_laptop', 3.8, 2.8, .95, h=.25)
    layer('near'); box(2.6, 1.3, .7, 1.5, .7, .05, WOOD()); [box(x, 1.3, 0, .05, .6, .7, mat(0x2a2b2d, .4, .7)) for x in (1.95, 3.25)]; row('fold', 1.95, 3.25, 1.3, .75); pendants([1.2, 2.6, 4.0], 1.4, 2.35, 'cone', e=12)
def rail_(x): layer('back'); rail(x, 3.72, 1.95, 2.6, 24); box(x, 3.85, 2.2, 2.8, .3, .04, WOOD()); row('bag', x - 1.2, x + 1.2, 3.8, 2.24)
def office():
    shell(mat(0xd9dcd8, .9), mat(0x9a958c, .35, noise=.1, scale=1.5), light=0xfff2e2, e=85); pictures([('hanging_picture_frame_03', 1.0, 1.5, .7), ('hanging_picture_frame_01', 1.8, 1.55, .55), ('wall_clock', 4.3, 2.0, .4)]); layer('back'); box(3.0, 3.97, 0, .95, .04, 2.1, WOOD(0x8a5f3c)); box(3.38, 3.93, 1.0, .03, .06, .14, mat(0xb58b4a, .3, .9)); layer('left'); [box(0, y, 1.2, .03, .7, 1.0, mat(c, .6)) for y, c in ((1.2, 0x2b5c8f), (2.4, 0xe5d9bd))]; layer('right'); box(4.98, 2.2, 0, .3, 2, 1.9, WOOD(0xb98a5e))
    counter(.6, 3.2, 2.7, WOOD(0xb98a5e), mat(0xe8e6e0, .3), 1.08); put('classic_laptop', 1.4, 2.65, 1.08, pi, h=.25); put('desk_lamp_arm_01', 2.6, 2.7, 1.08, .6, h=.45); row('book', 1.8, 2.1, 2.7, 1.08); put('modern_arm_chair_01', 4.2, 2.6, 0, -.5, h=.9)
    layer('near'); [put('modern_arm_chair_01', x, 1.35, 0, a, h=.88) for x, a in ((.8, 2.6), (3.2, 3.6))]; put('side_table_01', 2.0, 1.4, 0, h=.5); row('face', 1.85, 2.15, 1.4, .5); plant(4.5, 1.2, 1.55); pendants([1.2, 2.5, 3.8], 2.2, 2.4, 'globe', e=8)
def hardware():
    shell(mat(0xcfc9bc, .9), mat(0x8c8a84, .6, noise=.15), light=0xf4f6ff, e=95); m = mat(0x9aa0a4, .4, .5); shelves(.2, 4.8, [.3, .75, 1.2, 1.65, 2.1], ['tin', 'tool', 'box', 'paint', 'tin'], m); sideshelves('left', .5, 3.4, [.35, .8, 1.25, 1.7], ['tool', 'clean', 'tin'], m); sideshelves('right', .5, 3.4, [.35, .8, 1.25, 1.7], ['box', 'tin', 'tool'], m)
    counter(2.9, 4.6, 2.7, mat(0xc98a2b, .6), WOOD()); put('CashRegister_01', 4.1, 2.7, 1, h=.36); row('paint', 3.0, 3.7, 2.7, 1.0); layer('mid'); put('ladder_sectioned_01', 1.0, 2.7, 0, .2, h=1.9); put('metal_tool_chest', 2.0, 2.6, 0, h=.9)
    layer('near'); [put('cement_bag', .8, 1.4, z, .1 * i, h=.15) for i, z in enumerate((0, .15, .3))]; [put('old_tyre', 3.7, 1.4, i * .2, h=.2) for i in range(4)]; put('wooden_bucket_01', 1.6, 1.3, 0, h=.35); [box(2.3 + i * .22, 1.5, 0, .2, .06, 1.3, WOOD(R.choice([0xd0b08a, 0x9a6f48]))) for i in range(3)]
def grocery():
    shell(mat(0xe9e6dc, .9), mat(0xb9b4a8, .3, noise=.08, scale=2), light=0xfff4e4, e=105); m = mat(0xeeeeea, .5); shelves(.2, 3.2, [.25, .65, 1.05, 1.45, 1.85], ['can', 'food', 'box', 'box', 'clean'], m); layer('back'); box(4.05, 3.75, 0, 1.4, .5, 2.15, mat(0xc4c8ca, .3, .6)); box(4.05, 3.49, .15, 1.28, .02, 1.85, mat(0xdff0ff, .2, emit=.7)); [row('tonic', 3.45, 4.65, 3.46, z, .24) for z in (.2, .55, .9, 1.25, 1.6)]
    sideshelves('left', .4, 3.4, [.3, .7, 1.1, 1.5, 1.9], ['box', 'can', 'food'], m); sideshelves('right', .4, 3.4, [.3, .7, 1.1, 1.5, 1.9], ['box', 'bottle', 'box'], m)
    shelves(.6, 2.6, [.2, .55, .9], ['box', 'can', 'food'], m, 'mid', 2.6, .4, False); layer('mid'); [box(x, 2.6, 0, .04, .4, 1.25, m) for x in (.6, 2.6)]; counter(3.2, 4.7, 2.6, mat(0x2f6e4f, .5), mat(0xd9d6cc, .3)); put('CashRegister_01', 3.6, 2.6, 1, h=.36)
    layer('near')
    for i, (n, h) in enumerate((('food_apple_01', .075), ('ob/63e3afa5aa', .065), ('food_pears_asian_01', .08), ('lemon', .06))): x = .7 + i * .62; put('wooden_crate_01', x, 1.35, .25, h=.3); box(x, 1.35, 0, .5, .4, .25, WOOD()); [put(n, x + (a - 1.5) * .11, 1.2 + b * .1, .5 + R.uniform(0, .04), R.random() * 6, h=h) for a in range(4) for b in range(3)]
def flowers():
    shell(mat(0xdfe3d6, .9), mat(0xa8a294, .5, noise=.12), light=0xfff0da, e=90); shelves(.3, 4.7, [.55, 1.05, 1.55, 2.0], ['plant', 'vase', 'plant', 'vase'], WOOD(), frame=False); sideshelves('left', .6, 3.2, [.6, 1.1, 1.6], ['plant', 'vase'], WOOD())
    layer('right'); [bunch(4.8, y, 0, .17, .85, [c], 20) for y, c in ((.8, 0xe8b830), (1.4, 0xc22f3f), (2.0, 0xf3efe2), (2.6, 0x9a5bb0))]; layer('mid'); [bunch(.6 + i * .5, 2.6, 0, .18, .95, [FLOWERS[i], FLOWERS[(i * 3 + 1) % 7]], 24) for i in range(5)]; counter(3.3, 4.5, 2.7, WOOD(0x9a6f48), WOOD()); bunch(3.9, 2.7, 1, .12, .5, FLOWERS, 20)
    layer('near'); [bunch(x, 1.3, 0, .2, 1.0, c, 30) for x, c in ((.6, [0xc22f3f]), (1.2, [0xe9b6c0, 0xf3efe2]), (3.6, [0xe8b830, 0xd96a34]), (4.2, FLOWERS))]; plant(2.2, 1.3, 1.5); pendants([1.2, 3.6], 1.9, 2.2, 'cone', e=14)
def books():
    shell(mat(0x4a5a50, .9), WOOD(0x9a6f48), light=0xffd2a0, e=75); m = WOOD(0x7a5236); shelves(.2, 4.8, [.12, .5, .88, 1.26, 1.64, 2.02, 2.4], ['book', 'book', 'oldbook', 'book', 'face', 'book', 'book'], m, dep=.3); sideshelves('left', .3, 3.5, [.15, .53, .91, 1.29, 1.67, 2.05], ['book'], m); sideshelves('right', .3, 3.5, [.15, .53, .91, 1.29, 1.67, 2.05], ['book', 'book', 'face'], m)
    layer('mid'); box(1.6, 2.6, 0, 2.0, .8, .75, m); row('face', .7, 2.5, 2.35, .75); row('face', .7, 2.5, 2.6, .85); counter(3.4, 4.5, 2.8, m, WOOD()); row('book', 3.5, 3.9, 2.8, 1.0); put('modern_arm_chair_01', 3.9, 1.5, 0, 2.6, h=.9)
    layer('near'); box(1.7, 1.3, 0, 1.7, .6, .7, WOOD(0xb98a5e)); [box(1.0 + i * .23, 1.3, .7 + j * .035, .18, .25, .033, mat(R.choice(BRIGHT), .6), R.uniform(-.1, .1)) for i in range(7) for j in range(R.randint(1, 6))]; plant(4.6, 1.2, 1.3); pendants([1.7, 3.9], 1.8, 2.15, 'cone')
def electronics():
    shell(mat(0xe4e8ec, .8), mat(0x6f7378, .3, noise=.06), light=0xeef4ff, e=100); m = mat(0xf4f5f6, .4); shelves(.3, 3.0, [.5, .95, 1.4, 1.85], ['gear', 'box', 'gear', 'box'], m); layer('back'); [box(4.0, 3.96, z, 1.3, .05, .74, mat(0x101114, .2)) or box(4.0, 3.93, z + .03, 1.24, .01, .68, mat(c, .3, emit=1.2, noise=.5, scale=2)) for z, c in ((.7, 0x3a7bd5), (1.55, 0xd57a3a))]
    sideshelves('left', .6, 3.2, [.6, 1.05, 1.5, 1.95], ['phone', 'box'], m); sideshelves('right', .6, 3.2, [.6, 1.05, 1.5], ['gear', 'box'], m); counter(.8, 3.0, 2.6, m, mat(0xdfe8ee, .1), .95); row('phone', .9, 2.9, 2.5, .95); counter(3.5, 4.6, 2.8, mat(0x2b5c8f, .5), m); put('classic_laptop', 4.0, 2.8, 1, h=.26)
    counter(1.4, 3.6, 1.35, m, mat(0xdfe8ee, .1), .9, 'near'); row('phone', 1.5, 3.5, 1.2, .9); row('gear', 1.6, 3.4, 1.45, .9)
def pharmacy():
    shell(mat(0xeef2ee, .8), mat(0xd9d9d2, .25, noise=.05), light=0xf6fbff, e=115); m = mat(0xffffff, .4); shelves(.2, 4.8, [.75, 1.05, 1.35, 1.65, 1.95, 2.25], ['med', 'tonic', 'med'], m); layer('back'); box(2.5, 3.72, 0, 4.6, .42, .7, m); box(2.5, 3.6, 2.62, 4.6, .06, .26, mat(0x1f9a5c, .4)); sideshelves('left', .5, 3.3, [.4, .8, 1.2, 1.6, 2.0], ['tonic', 'med'], m); sideshelves('right', .5, 3.3, [.4, .8, 1.2, 1.6, 2.0], ['med', 'tonic'], m)
    counter(.8, 4.2, 2.65, m, mat(0xdff0ea, .2), 1.02); layer('mid'); box(2.5, 2.33, .5, 3.4, .02, .3, mat(0x1f9a5c, .4)); row('med', 1.0, 1.9, 2.6, 1.02, .2); put('classic_laptop', 2.6, 2.65, 1.02, pi, h=.25); row('tonic', 3.1, 3.9, 2.6, 1.02); layer('near'); box(.8, 1.3, 0, .6, .4, 1.4, m); [row('tonic', .55, 1.05, 1.08, z, .24) for z in (.2, .5, .8, 1.1)]; [box(.8, 1.1, z - .02, .56, .1, .02, m) for z in (.2, .5, .8, 1.1)]; plant(4.5, 1.2, 1.3)
def bakery():
    shell(mat(0xe6cfa8, .9, noise=.05), mat(0xb08a68, .5, noise=.1), light=0xffd2a0, e=80, side=mat(0xf0e4cc, .9)); m = WOOD(0xb98a5e); shelves(.3, 3.4, [1.05, 1.45, 1.85], ['bread', 'shoti', 'bread'], m)
    layer('back'); lathe([(.62, 0), (.66, .5), (.58, .85), (.34, 1.0), (.3, 1.02), (.28, .9)], mat(0xa8734f, .95, noise=.25, scale=5), (4.1, 3.35, 0), 40); ball(.27, mat(0xff7a2a, emit=2.5), (4.1, 3.35, .82)); box(4.1, 3.9, 1.35, 1.3, .12, .9, mat(0xa3563c, .9, noise=.2, scale=8)); layer('left'); box(0, 2, 0, .05, 4, 1.1, mat(0xf4efe4, .3)); layer('right'); box(5, 2, 0, .05, 4, 1.1, mat(0xf4efe4, .3))
    counter(.5, 3.3, 2.65, m, WOOD(0xd0b08a)); row('croissant', .7, 1.7, 2.6, 1.0); row('bun', 1.8, 2.5, 2.6, 1.0); row('cake', 2.5, 3.2, 2.65, 1.0); layer('near'); box(2.0, 1.35, 0, 2.2, .5, .8, m)
    for i, x in enumerate((1.2, 1.75, 2.3, 2.85)): put('wicker_basket_01', x, 1.35, .8, h=.13); [(shoti(x + (j - 1) * .1, 1.35, .9 + j % 2 * .03, R.uniform(-.2, .2)) if i % 2 else put('ob/f9b22b6e76', x + (j - 1) * .12, 1.35, .88, 1.4 + R.random() * .4, h=.1)) for j in range(3)]
    pendants([1.2, 2.6], 1.8, 2.15, 'cone')

ROOMS = [restaurant, wine, cafe, salon, clothes, office, hardware, grocery, flowers, books, electronics, pharmacy, bakery]
CELLS = dict(back=(0, 0, 640, 384), near=(640, 0, 640, 384), mid=(0, 384, 640, 384), left=(640, 384, 320, 384), right=(960, 384, 320, 384), floor=(0, 768, 640, 192), ceil=(640, 768, 640, 192))
if __name__ == '__main__':
    pick = sys.argv[1:]
    for i, f in enumerate(ROOMS):
        if pick and f.__name__ not in pick: continue
        t = time.time(); K.R.seed(i + 11); reset(); f(); print('built', f.__name__, len(K.ALL), round(time.time() - t), flush=True); sheet = Image.new('RGBA', (1280, 960))
        for n, (x, y, w, h) in CELLS.items():
            for o in K.ALL: o.visible_camera = o['layer'] == n
            cam = dict(back=((2.5, .01, 1.5), (pi / 2, 0, 0), W, H), near=((2.5, .01, 1.5), (pi / 2, 0, 0), W, H), mid=((2.5, .01, 1.5), (pi / 2, 0, 0), W, H), left=((4.2, 2, 1.5), (pi / 2, 0, pi / 2), D, H), right=((.8, 2, 1.5), (pi / 2, 0, -pi / 2), D, H), floor=((2.5, 2, 2.9), (0, 0, 0), W, D), ceil=((2.5, 2, .1), (pi, 0, 0), W, D))[n]
            camera(*cam, w, h); p = f'/tmp/shops_{f.__name__}_{n}.png'; shoot(p); im = Image.open(p).convert('RGBA').resize((w, h)); os.remove(p); sheet.paste(im, (x, y)); print(n, round(time.time() - t), flush=True)
        sheet.save(OUT + f'shop-room-{f.__name__}.webp', quality=82, alpha_quality=85, method=6); print('ROOM', f.__name__, round(time.time() - t), 's', os.path.getsize(OUT + f'shop-room-{f.__name__}.webp') // 1000, 'kB', flush=True)
