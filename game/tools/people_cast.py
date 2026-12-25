"""Who walks the streets: body sliders, skin, hair and clothes of each person, and the colours they come in.
make = what people_build.body() needs; the rest travels to the game: looks = [hair, top, bottom, accent], walk = movement, rare = how common, fix/small = size, stoop = bent head."""
from people_build import *
import people_extra as X
def Hr(**k): return dict(dict(rough=.55, alpha=True, gray=.8, scale=1.25), **k)
def ex(d, side='both'):
    """'nose-hump-incr' style names -> target files; eye/ear/cheek ones for both sides"""
    o = {}
    for k, v in d.items():
        g = k.split('-')[0]
        if g in ('eye', 'ear', 'cheek'): f = {'eye': 'eyes', 'ear': 'ears', 'cheek': 'cheek'}[g]; [o.__setitem__(f'{f}/{s}-{k}', v) for s in 'lr']
        else: o[f'{g}/{k}'] = v
    return o
OX = ('mindfront_shoes_oxford_male', FIX, dict(rough=.4)); BOOT = ('punkduck_female_half-boots', FIX, dict(rough=.45, over=.05)); RUN = ('punkduck_running_shoes_01', FIX, dict(rough=.7)); SNK = ('punkduck_comfortable_sneakers', FIX, dict(rough=.7))
TJ = ('punkduck_female_tight_jeans', BOT, dict(gray=1, rough=.85)); CJ = ('punkduck_male_classic_jeans', BOT, dict(gray=1, rough=.85)); T2 = ('mindfront_male_trousers_2', BOT, dict(gray=1, rough=.85)); WP = ('toigo_wool_pants', BOT, dict(gray=1, rough=.9)); SW = ('mindfront_knitted_sweater_01', ACC, dict(gray=.7, over=.03, rough=.95))
def shorter(c, V, J, cs):
    """a cardigan that ends below the hips"""
    c['F'] = c['F'][(c['P'][c['F']][:, :, 1] > J['joint-pelvis'][1] - 1.6).any(1)]
def intohood(c, V, J, cs):
    """long hair that goes down into the hood"""
    c['F'] = c['F'][c['P'][c['F']][:, :, 1].min(1) > J['joint-neck'][1] - .1]
def longer(c, V, J, cs):
    """a skirt down to the ankles"""
    y = c['P'][:, 1]; a, b = y.max(), y.min(); f = V[:13380, 1].min(); c['P'][:, 1] = a - (a - y) * (a - f - 1.1) / (a - b)
DENIM, INK, BLACK, KHAKI, GREYJ = 0x34476a, 0x1f2738, 0x17171a, 0x7b6d50, 0x4a4d52
CAST = {
 # young woman, belted navy overcoat over a high collar, bun
 'coat_w': dict(walk='walk_woman', rare=1.1, looks=[[0x2b1f18, 0x1d2536, 0x17171a, 0xb8ab94], [0x392518, 0x7a3a2a, 0x23262e, 0xd8d0c0], [0x231b16, 0x2e4a3c, 0x17171a, 0x8a8f96], [0x492f1d, 0xa88a5c, 0x2a3040, 0x3a3634]],
   make=dict(mood='calm', cm=168, skin='young_caucasian_female', b=dict(gender=0, age=.5, weight=.42, height=.58, extra=ex({'nose-hump-incr': .35, 'nose-scale-vert-incr': .25, 'mouth-lowerlip-volume-incr': .4, 'head-oval': .5})), brow='eyebrow006', items=[TJ, BOOT, SW, ('@overcoat', TOP, dict(sex=0, over=.05, wide=.91)), ('rehmanpolanski_hair_bun_brown', HAIR, Hr())])),
 # woman of fifty, long camel coat, bob, bag across
 'tan_w': dict(walk='walk_woman', looks=[[0x3a2318, 0xa98a5e, 0x17171a, 0x5a1f22], [0x5a2a1a, 0x5b1f27, 0x1b1c20, 0x2a2a2c], [0x291f1a, 0x23262c, 0x17171a, 0x8c8478], [0x6a5a48, 0x6e7680, 0x23262e, 0xb4a48c]],
   make=dict(mood='warm', cm=162, skin='middleage_caucasian_female', b=dict(gender=0, age=.68, weight=.62, height=.45, extra=ex({'nose-hump-incr': .5, 'nose-volume-incr': .3, 'head-round': .4, 'cheek-volume-incr': .3})), brow='eyebrow002', items=[TJ, BOOT, SW, ('@tancoat', TOP, dict(sex=0, over=.05, wide=.93, parts=[(3, 5), (0, 2)], metal=(0,), drop=(0,))), ('toigo_inverted_bob', HAIR, Hr(gray=.6)), ('punkduck_handbag01', FIX, dict(over=.22, rough=.5))])),
 # young man, open peacoat over a roll-neck
 'pea_m': dict(walk='walk_relaxed', looks=[[0x261c15, 0x6e5a3e, 0x1c1d22, 0x1b1b1d], [0x302117, 0x23272f, 0x2b3a55, 0x8a8478], [0x1e1814, 0x3c4046, 0x17171a, 0x5a2020]],
   make=dict(mood='calm', cm=181, skin='young_caucasian_male', b=dict(gender=1, age=.56, muscle=.5, weight=.45, height=.46, extra=ex({'nose-hump-incr': .8, 'nose-scale-vert-incr': .4, 'chin-prominent-incr': .3, 'eyebrows-trans-down': .3})), brow='eyebrow010', items=[WP, OX, SW, ('@peacoat', TOP, dict(over=.05, wide=.9, parts=[(6, 8), (3, 5), (0, 2)], metal=(0,), drop=(1,))), ('short02', HAIR, Hr())])),
 # young man in a plain zip jacket and jeans
 'bomb_m': dict(walk='walk_relaxed', rare=1.2, looks=[[0x231b16, 0x2d3a2c, DENIM, 0], [0x2b1e15, 0x17181b, INK, 0], [0x39261a, 0x7a4a22, GREYJ, 0], [0x1f1915, 0x22304a, BLACK, 0], [0x291d18, 0x5c1e20, DENIM, 0]],
   make=dict(mood='warm', cm=177, skin='young_caucasian_male2', b=dict(gender=1, age=.47, muscle=.55, weight=.5, height=.47, extra=ex({'nose-hump-incr': .5, 'nose-width2-incr': .3, 'head-square': .4, 'mouth-scale-horiz-incr': .3})), brow='eyebrow007', items=[CJ, RUN, ('@bomber', TOP, dict(over=.05, wide=.86, reach=1.05, fn=crop(-.2))), ('short01', HAIR, Hr())])),
 # man of sixty, flat cap and leather jacket
 'cap_m': dict(walk='walk_old', rare=1.1, looks=[[0x8a8682, 0x17130f, 0x24262b, 0x2a2b2e], [0x55504c, 0x2e1c12, 0x3a3632, 0x4a4238], [0xa8a4a0, 0x1c1c1e, 0x2f343c, 0x5c5548]],
   make=dict(mood='frown', cm=171, skin='old_caucasian_male', b=dict(gender=1, age=.8, muscle=.45, weight=.66, height=.45, extra=ex({'nose-hump-incr': 1., 'nose-scale-vert-incr': .6, 'nose-volume-incr': .4, 'ear-scale-incr': .3})), brow='eyebrow011', items=[T2, OX, SW, ('@leather', TOP, dict(over=.05, wide=.91, parts=[(6, 8), (3, 5), (0, 2), (3, 5), (0, 2)], metal=(0, 1, 3), drop=(2,), reach=1., rough=.42, gray=.6, fn=crop(-.4))), ('short02', HAIR, Hr()), ('elvs_male_flat_cap1', ACC, dict(gray=.7))])),
 # old man, long dark coat, hat, white beard
 'frock_m': dict(walk='walk_old', rare=.7, stoop=.16, looks=[[0xb8b4ae, 0x23252a, 0x1c1d20, 0x3a3a3c], [0x9a958e, 0x4a4036, 0x2b2c30, 0x5a5046]],
   make=dict(mood='tired', cm=174, skin='jartur69_old_slavic_male_with_genitals_and_beard', b=dict(gender=1, age=.9, muscle=.35, weight=.5, height=.52, extra=ex({'nose-hump-incr': .7, 'nose-scale-vert-incr': .5})), brow='eyebrow011', items=[T2, OX, SW, ('@frock', TOP, dict(over=.05, wide=.91, gray=.35, rough=.9)), ('short04', HAIR, Hr()), ('fedora01', ACC, dict(gray=.5))])),
 # student with a rucksack, hoodie and jeans
 'student_m': dict(walk='walk_relaxed', looks=[[0x291d15, 0x3a4a63, INK, 0x6a5232], [0x3b271a, 0x7d7f82, DENIM, 0x23252a], [0x211a15, 0x6b2424, BLACK, 0x3c4a34], [0x49311e, 0x2c2d30, GREYJ, 0x7a3a22]],
   make=dict(mood='curious', cm=182, skin='toigo_light_skin_male_freckles', b=dict(gender=1, age=.44, muscle=.42, weight=.38, height=.5, extra=ex({'nose-hump-incr': .4, 'head-oval': .5, 'eye-scale-incr': .2})), brow='eyebrow008', items=[CJ, SNK, SW, ('elvs_hooded_sweat_jacket1', TOP, dict(rough=.95, over=.05, fn=X.chain(X.flat(), X.folds(.1)))), ('culturalibre_hair_02', HAIR, Hr())], hook=[X.rucksack])),
 # student girl, short down jacket, long hair, scarf
 'puffer_w': dict(walk='walk_woman', rare=1.1, looks=[[0x2b1d14, 0x9c3b2a, DENIM, 0xcfc6b4], [0x492d1c, 0x2f3b52, INK, 0x8a2f2f], [0x1f1712, 0xc7b99c, BLACK, 0x4a5a48], [0x5a3a20, 0x4f6250, DENIM, 0xb98a3a], [0x241a14, 0x1c1c20, GREYJ, 0x9a9a9c]],
   make=dict(mood='smile', cm=165, skin='toigo_light_skin_with_natural_makeup', b=dict(gender=0, age=.44, weight=.4, height=.5, extra=ex({'nose-hump-incr': .25, 'mouth-lowerlip-volume-incr': .5, 'mouth-upperlip-volume-incr': .4, 'eye-scale-incr': .35, 'head-invertedtriangular': .3})), brow='eyebrow001', items=[TJ, SNK, ('mindfront_knitted_sweater_02', TOP, dict(over=.06, fn=X.puffer(.24, .8))), ('culturalibre_hair_01', HAIR, Hr())], hook=[lambda cs, V, J: X.scarf(cs, V, J, tail=False)])),
 # man in a long-worn puffer and knitted hat
 'puffer_m': dict(walk='walk_pockets', rare=1.1, looks=[[0x261c15, 0x15161a, 0x3a3d36, 0x5a5d62], [0x2b1f17, 0x2b3d2e, INK, 0xb06a28], [0x211a15, 0xa04520, BLACK, 0x23252a], [0x39271a, 0x24324c, KHAKI, 0x7a2020]],
   make=dict(mood='calm', cm=178, skin='jartur69_middleage_slavic_male_with_genitals_and_beard', b=dict(gender=1, age=.6, muscle=.55, weight=.58, height=.46, extra=ex({'nose-hump-incr': .6, 'nose-scale-vert-incr': .3, 'head-rectangular': .4})), brow='eyebrow012', items=[('cortu_cargo_pants', BOT, dict(gray=1, rough=.9)), RUN, ('mindfront_knitted_sweater_01', TOP, dict(over=.06, fn=X.puffer(.27, 1.0))), ('short04', HAIR, Hr()), ('mindfront_knitted_hat_01', ACC, dict(gray=.7, rough=.95))])),
 # old woman in black with a headscarf
 'bebo': dict(walk='walk_old', rare=1., stoop=.2, looks=[[0x9a9690, 0x17171a, 0x141416, 0x18181b], [0xb0aca6, 0x23212a, 0x17171a, 0x2a2430], [0x8a8680, 0x1b1c1e, 0x1c1c22, 0x4a3a34]],
   make=dict(mood='tired', cm=154, skin='old_caucasian_female', b=dict(gender=0, age=.94, muscle=.3, weight=.68, height=.28, cup=.6, firm=.2, extra=ex({'nose-hump-incr': .7, 'nose-volume-incr': .4, 'head-round': .4})), brow='eyebrow009', items=[('elvs_gored_midi_skirt', BOT, dict(gray=.3, rough=.95, fn=longer)), ('toigo_flats', FIX, dict(rough=.6, gray=.3, tone=0x1b1a1a)), ('janexx_old_female_sweater', ACC, dict(gray=.5, over=.04)), ('mindfront_cardigan_long_open_front', TOP, dict(gray=.6, rough=.95, over=.05, fn=shorter)), ('elvs_charity_veil1', ACC, dict(gray=.25, rough=.9, over=.03))])),
 # woman of thirty-five, jumper, long skirt, boots, ponytail
 'skirt_w': dict(walk='walk_woman', looks=[[0x392417, 0x7a2f2c, 0x2b2c31, 0], [0x261b14, 0xc9bda4, 0x5a3a26, 0], [0x593720, 0x3c5250, 0x17171a, 0], [0x211813, 0x8a7a92, 0x3a3f4a, 0]],
   make=dict(mood='warm', cm=167, skin='toigo_light_skin_female_bronze', b=dict(gender=0, age=.55, weight=.48, height=.52, extra=ex({'nose-hump-incr': .45, 'nose-scale-vert-incr': .2, 'cheek-bones-incr': .4})), brow='eyebrow004', items=[('elvs_gored_midi_skirt', BOT, dict(gray=.5, rough=.9)), ('punkduck_female_knee_boots', FIX, dict(rough=.4)), ('mindfront_knitted_sweater_01', TOP, dict(gray=.8, over=.05, rough=.95)), ('ponytail01', HAIR, Hr()), ('punkduck_handbag01', FIX, dict(over=.22, rough=.5))])),
 # office man in a suit
 'suit_m': dict(walk='walk_brisk', looks=[[0x392c24, None, None, None], [0x241c17, None, None, None], [0x5c5854, None, None, None]],
   make=dict(mood='frown', skin='middleage_caucasian_male', b=dict(gender=1, age=.64, muscle=.5, weight=.58, height=.46, extra=ex({'nose-hump-incr': .7, 'nose-scale-vert-incr': .3, 'head-square': .3})), brow='eyebrow010', items=[('toigo_male_suit_tie_and_jacket', TOP, dict(rough=.85)), OX, ('short02', HAIR, Hr())])),
 # office woman, dark jacket and pencil skirt
 'suit_w': dict(walk='walk_woman', rare=.8, looks=[[0x291c14, 0x24262c, None, None], [0x593520, 0x4a2530, None, None], [0x1f1712, 0x5a5f68, None, None]],
   make=dict(mood='calm', cm=166, skin='onlytheghosts_middle_aged_eurasian_female', b=dict(gender=0, age=.58, weight=.45, height=.5, extra=ex({'nose-hump-incr': .3, 'mouth-scale-horiz-incr': .3})), brow='eyebrow003', items=[('toigo_female_suit', TOP, dict(rough=.85, gray=None)), ('dressupdoc_balletflat1', FIX, dict(rough=.4, gray=.3, tone=0x17171a)), ('toigo_curled_under_bob', HAIR, Hr())])),
 # curly-haired woman in a tartan coat
 'plaid_w': dict(walk='walk_woman', rare=.8, looks=[[0x291b13, None, 0x17171a, 0x9a8a70], [0x492718, None, 0x2a3040, 0x23252a]],
   make=dict(mood='smile', cm=170, skin='young_caucasian_female2', b=dict(gender=0, age=.48, weight=.46, height=.56, extra=ex({'nose-hump-incr': .4, 'mouth-lowerlip-volume-incr': .5, 'head-triangular': .2})), brow='eyebrow005', items=[TJ, BOOT, SW, ('@tancoat', TOP, dict(sex=0, over=.05, wide=.9, size=1., parts=[(3, 5), (0, 2)], metal=(0,), drop=(0,), fn=X.plaid((.22, .02, .02), (.012, .012, .016), (.35, .3, .2)))), ('punkduck_alpha7_curly', HAIR, Hr(gray=.7))])),
 # stout man, field jacket and jeans
 'field_m': dict(walk='walk_relaxed', looks=[[0x2b1f18, None, None, None], [0x5b5148, None, None, None]],
   make=dict(mood='warm', cm=172, skin='onlytheghosts_old_eurasian_male', b=dict(gender=1, age=.68, muscle=.5, weight=.78, height=.45, extra=ex({'nose-hump-incr': .6, 'nose-volume-incr': .5, 'head-round': .5, 'neck-double-incr': .5})), brow='eyebrow012', items=[('male_casualsuit05', TOP, dict(rough=.9)), OX, ('culturalibre_hair_14', HAIR, Hr())])),
 # boy of ten
 'boy': dict(walk='walk_relaxed', rare=.45, small=1, looks=[[0x302016, 0x2c5a8a, INK, 0xb03a2a], [0x492f1d, 0x9a2f24, DENIM, 0x2a3040], [0x231b15, 0x3d5a34, GREYJ, 0xc08a30]],
   make=dict(mood='smile', cm=138, skin='young_caucasian_male', b=dict(gender=1, age=.21, muscle=.4, weight=.45, height=.5), brow='eyebrow008', items=[CJ, SNK, ('mindfront_knitted_sweater_01', TOP, dict(over=.05, fn=X.puffer(.24, .75))), ('short01', HAIR, Hr()), ('mindfront_knitted_hat_01', ACC, dict(gray=.7))])),
 # girl of seven or eight
 'girl': dict(walk='walk_relaxed', rare=.45, small=1, looks=[[0x392417, 0xb5486a, 0x3a3f58, 0xd8c8a8], [0x59371e, 0xc9a23a, 0x2a2c36, 0x7a3a5a], [0x261b14, 0x5a7aa0, 0x3a2a3a, 0xc0504a]],
   make=dict(mood='smile', cm=123, skin='young_caucasian_female', b=dict(gender=0, age=.17, muscle=.4, weight=.45, height=.5, cup=0), brow='eyebrow006', items=[TJ, SNK, ('mindfront_knitted_sweater_02', TOP, dict(over=.05, fn=X.puffer(.22, .7))), ('braid01', HAIR, Hr())], hook=[lambda cs, V, J: X.scarf(cs, V, J, r=.3, drop=-.3, tail=False)])),
 # street sweeper in orange
 'sweeper': dict(work='sweep', rare=.22, looks=[[0x493f38, 0xe0580f, 0xe0580f, 0x23262c], [0x7a756f, 0xe6640c, 0x22314a, 0x5a2a1c]],
   make=dict(mood='tired', cm=170, skin='old_asian_male', b=dict(gender=1, age=.7, muscle=.5, weight=.55, height=.42, extra=ex({'nose-hump-incr': .6})), brow='eyebrow011', items=[T2, OX, ('mindfront_knitted_sweater_01', TOP, dict(over=.06, rough=.8, fn=X.chain(X.inflate(.12), X.hivis))), ('short04', HAIR, Hr()), ('mindfront_knitted_hat_01', ACC, dict(gray=.7))], hook=[X.broom])),
 # girl of twenty in a hooded top and tights, long straight hair
 'hood_w': dict(walk='walk_woman', rare=1.1, looks=[[0x2b1d14, 0x8f9298, 0x17171a, 0], [0x6b4a2c, 0x5a3b52, INK, 0], [0x1b1511, 0xb9a88c, GREYJ, 0], [0x8a6a44, 0x39503f, 0x17171a, 0]],
   make=dict(mood='curious', cm=163, skin='young_caucasian_female2', b=dict(gender=0, age=.42, weight=.36, height=.5, extra=ex({'nose-hump-incr': .3, 'head-oval': .6, 'eye-scale-incr': .25})), brow='eyebrow001', items=[TJ, RUN, SW, ('elvs_hooded_sweat_jacket1', TOP, dict(rough=.95, over=.05, fn=X.chain(X.flat(), X.folds(.1), X.weave()))), ('long01', HAIR, Hr(fn=intohood))])),
 # lean man of forty with a beard, leather jacket and jeans
 'beard_m': dict(walk='walk_brisk', looks=[[0x231a14, 0x1a1612, DENIM, 0x4a4d50], [0x3a281b, 0x3b2416, INK, 0x8a8272], [0x5a5048, 0x20242b, GREYJ, 0x5a2a24]],
   make=dict(mood='warm', cm=176, skin='jartur69_middleage_slavic_male_with_genitals_and_beard', b=dict(gender=1, age=.62, muscle=.45, weight=.36, height=.48, extra=ex({'nose-hump-incr': .9, 'nose-scale-vert-incr': .5, 'head-rectangular': .5})), brow='eyebrow011', items=[CJ, OX, SW, ('@leather', TOP, dict(over=.05, wide=.87, parts=[(6, 8), (3, 5), (0, 2), (3, 5), (0, 2)], metal=(0, 1, 3), drop=(2,), reach=1., rough=.5, gray=.6, fn=crop(-.4))), ('short04', HAIR, Hr())])),
 # stout woman of sixty, down jacket over a long skirt
 'stout_w': dict(walk='walk_old', looks=[[0x7a6a5c, 0x3a2430, 0x1c1c20, 0], [0x9a948c, 0x1f2a3c, 0x3a3634, 0], [0x5a2f22, 0x4a4c50, 0x17171a, 0], [0x3a2a20, 0x5a4a34, 0x24262e, 0]],
   make=dict(mood='calm', cm=158, skin='middleage_caucasian_female', b=dict(gender=0, age=.8, muscle=.4, weight=.88, height=.4, cup=.6, extra=ex({'nose-hump-incr': .6, 'nose-volume-incr': .4, 'head-round': .6, 'neck-double-incr': .4})), brow='eyebrow009', items=[('elvs_gored_midi_skirt', BOT, dict(gray=.4, rough=.9)), ('punkduck_female_knee_boots', FIX, dict(rough=.45)), ('mindfront_knitted_sweater_02', TOP, dict(over=.06, fn=X.puffer(.2, 1.1))), ('toigo_blunt_bob', HAIR, Hr(gray=.7))])),
 # lad of sixteen in a zip jacket
 'teen_m': dict(walk='walk_relaxed', looks=[[0x2b1e15, 0x23262c, GREYJ, 0], [0x4a3220, 0x3c5a7a, INK, 0], [0x1d1713, 0x8a8478, DENIM, 0], [0x6a4a2c, 0x5a2430, BLACK, 0]],
   make=dict(mood='smile', cm=169, skin='toigo_light_skin_male_freckles', b=dict(gender=1, age=.38, muscle=.38, weight=.3, height=.5, extra=ex({'nose-hump-incr': .35, 'head-oval': .5, 'ear-scale-incr': .3})), brow='eyebrow008', items=[CJ, SNK, ('@bomber', TOP, dict(over=.05, wide=.84, reach=1.05, fn=X.chain(crop(-.2), X.folds(.08)))), ('culturalibre_hair_05', HAIR, Hr())])),
}
