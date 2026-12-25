"""Draws the printed things of the street (road signs, invented adverts, bus board, kiosk window) as one 2048 square.
usage: street_signs.py georgian.ttf latin.ttf out.png out.json   Every advert is made up; no real business is named."""
import sys, json, math, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
GE, LA, OUT, OJ = sys.argv[1:5]; K = 2; C = Image.new('RGB', (2048 * K, 2048 * K), (120, 120, 118)); R = {}; rng = np.random.default_rng(5)
def font(s, w=700, la=False):
    f = ImageFont.truetype(LA if la else GE, int(s * K))
    try: ax = f.get_variation_axes(); f.set_variation_by_axes([w if b'eight' in a['name'] else 100 for a in ax])
    except Exception: pass
    return f
class Cell:
    def __init__(s, n, x, y, w, h, bg): s.n, s.x, s.y, s.w, s.h = n, x, y, w, h; s.i = Image.new('RGB', (w * K, h * K), bg); s.d = ImageDraw.Draw(s.i); R[n] = [x + 1.5, y + 1.5, w - 3, h - 3]
    def done(s): C.paste(s.i, (s.x * K, s.y * K))
    def p(s, pts, f): s.d.polygon([(a * K, b * K) for a, b in pts], fill=f)
    def e(s, x, y, r, f, ry=None): ry = ry or r; s.d.ellipse(((x - r) * K, (y - ry) * K, (x + r) * K, (y + ry) * K), fill=f)
    def r(s, x, y, w, h, f, q=0): s.d.rounded_rectangle((x * K, y * K, (x + w) * K, (y + h) * K), q * K, fill=f)
    def l(s, pts, f, w): s.d.line([(a * K, b * K) for a, b in pts], fill=f, width=int(w * K), joint='curve'); [s.e(a, b, w / 2, f) for a, b in pts]
    def t(s, x, y, txt, size, f, w=700, anchor='mm', maxw=None):
        la = all(ord(c) < 0x250 or c in '−–—€„“' for c in txt); q = font(size, w, la)
        while maxw and q.getlength(txt) > maxw * K: size *= .96; q = font(size, w, la)
        s.d.text((x * K, y * K), txt, font=q, fill=f, anchor=anchor)
    def grad(s, a, b, y0=0, y1=None): # vertical blend with a little grain
        y1 = y1 or s.h; n = int((y1 - y0) * K); t = np.linspace(0, 1, n)[:, None, None]; m = np.array(a) * (1 - t) + np.array(b) * t; m = np.repeat(m, s.w * K, 1) + rng.normal(0, 1.5, (n, s.w * K, 1)); s.i.paste(Image.fromarray(np.uint8(np.clip(m, 0, 255))), (0, int(y0 * K)))
RED, BLUE, WHITE, BLK, YG = (196, 24, 30), (16, 78, 160), (244, 244, 240), (20, 20, 20), (206, 226, 40)
def man(c, x, y, s, f, walk=1): # walking or standing figure, s = height
    c.e(x, y - s * .43, s * .085, f); c.l([(x, y - s * .3), (x, y - s * .02)], f, s * .15)
    if walk: c.l([(x, y - s * .02), (x + s * .13, y + s * .2), (x + s * .2, y + s * .44)], f, s * .085); c.l([(x, y - s * .02), (x - s * .06, y + s * .22), (x - s * .2, y + s * .42)], f, s * .085); c.l([(x, y - s * .3), (x + s * .17, y - s * .14), (x + s * .24, y - s * .02)], f, s * .06); c.l([(x, y - s * .3), (x - s * .15, y - s * .14), (x - s * .16, y + s * .02)], f, s * .06)
    else:
        for q in (-1, 1): c.l([(x + q * s * .045, y), (x + q * s * .05, y + s * .44)], f, s * .085); c.l([(x + q * s * .08, y - s * .3), (x + q * s * .13, y)], f, s * .055)
def bike(c, x, y, s, f):
    for q in (-1, 1): c.e(x + q * s * .3, y + s * .1, s * .2, f); c.e(x + q * s * .3, y + s * .1, s * .15, BLUE)
    c.l([(x - s * .3, y + s * .1), (x - s * .12, y - s * .15), (x + s * .18, y - s * .15), (x - s * .02, y + s * .1), (x - s * .3, y + s * .1)], f, s * .04); c.l([(x + s * .3, y + s * .1), (x + s * .15, y - s * .25), (x + s * .24, y - s * .27)], f, s * .04); c.l([(x - s * .02, y + s * .1), (x - s * .15, y - s * .24)], f, s * .04); c.l([(x - s * .22, y - s * .24), (x - s * .08, y - s * .24)], f, s * .05)
tri = lambda c, m, k=1: [(c.w / 2 + k * m * math.sin(a), c.h * .58 - k * m * math.cos(a)) for a in (0, 2.0944, 4.18879)]
S = lambda n, i, bg=WHITE: Cell(n, i % 8 * 256, i // 8 * 256, 256, 256, bg)
c = S('crossing', 0, YG); c.r(26, 26, 204, 204, BLUE, 10); c.p([(128, 44), (218, 206), (38, 206)], WHITE); man(c, 128, 140, 108, BLK); [c.r(74 + k * 28, 192, 14, 8, BLK) for k in range(4)]; c.done()
c = S('nopark', 1, RED); c.e(128, 128, 98, BLUE); c.l([(56, 56), (200, 200)], RED, 24); c.done()
c = S('noentry', 2, RED); c.r(34, 104, 188, 48, WHITE, 3); c.done()
c = S('speed', 3, RED); c.e(128, 128, 98, WHITE); c.t(126, 128, '40', 116, BLK); c.done()
c = S('yield', 4, RED); c.p([(24, 26), (232, 26), (128, 206)], RED); c.p([(62, 48), (194, 48), (128, 162)], WHITE); c.done()
c = S('stop', 5, RED); c.t(128, 126, 'STOP', 84, WHITE, 800); c.done()
c = S('main', 6, WHITE); c.p([(128, 40), (216, 128), (128, 216), (40, 128)], (243, 190, 20)); c.done()
c = S('park', 7, BLUE); c.t(128, 126, 'P', 190, WHITE, 800); c.done()
c = S('oneway', 8, BLUE); c.p([(128, 30), (182, 96), (148, 96), (148, 226), (108, 226), (108, 96), (74, 96)], WHITE); c.done()
c = S('children', 9, RED); c.p([(128, 58), (206, 196), (50, 196)], WHITE); man(c, 114, 148, 74, BLK); man(c, 150, 158, 58, BLK); c.done()
c = S('bikes', 10, BLUE); bike(c, 128, 128, 170, WHITE); c.done()
c = S('bus', 11, BLUE); c.r(52, 36, 152, 184, WHITE, 8); c.r(74, 62, 108, 100, BLK, 16); c.r(82, 74, 92, 44, WHITE, 4); [c.e(94 + 68 * k, 138, 8, WHITE) for k in (0, 1)]; [c.r(82 + 72 * k, 158, 20, 18, BLK, 3) for k in (0, 1)]; c.t(128, 198, 'A', 34, BLK); c.done()
c = S('mred', 12, (6, 6, 6)); man(c, 128, 130, 200, (255, 255, 255), 0); c.done()
c = S('mgreen', 13, (6, 6, 6)); man(c, 128, 130, 200, (255, 255, 255)); c.done()
c = S('metro', 14, (190, 18, 28)); c.p([(44, 206), (44, 50), (84, 50), (128, 132), (172, 50), (212, 50), (212, 206), (174, 206), (174, 118), (138, 186), (118, 186), (82, 118), (82, 206)], WHITE); c.done()
c = S('danger', 15, (240, 196, 24)); c.p([(128, 26), (236, 218), (20, 218)], BLK); c.p([(128, 50), (214, 206), (42, 206)], (240, 196, 24)); c.p([(142, 76), (98, 146), (124, 146), (110, 196), (160, 126), (134, 126)], BLK); c.done()
def hills(c, y, amp, col, seed, step=6):
    r = np.random.default_rng(seed); ph = r.uniform(0, 6, 5); pts = [(x, y - amp * sum(math.sin(x / c.w * f + p) / (k + 1) for k, (f, p) in enumerate(zip((5, 11, 23, 47, 90), ph)))) for x in range(0, c.w + step, step)]; c.p(pts + [(c.w, c.h), (0, c.h)], col)
def bunch(c, x, y, s, col):
    for r in range(7):
        for k in range(7 - r): X = x + (k - (6 - r) / 2) * s * 1.7; Y = y + r * s * 1.5; c.e(X, Y, s, tuple(int(v * .7) for v in col)); c.e(X - s * .1, Y - s * .1, s * .84, col); c.e(X - s * .35, Y - s * .35, s * .22, tuple(min(255, v + 90) for v in col))
def cup(c, x, y, s, col):
    c.e(x, y + s * .62, s * 1.05, (0, 0, 0), s * .16); c.e(x, y + s * .55, s, (238, 230, 216), s * .16); c.e(x + s * .62, y, s * .3, col); c.e(x + s * .62, y, s * .19, (214, 190, 150)); c.p([(x - s * .62, y - s * .4), (x + s * .62, y - s * .4), (x + s * .42, y + s * .5), (x - s * .42, y + s * .5)], col); c.e(x, y - s * .4, s * .62, tuple(min(255, v + 14) for v in col), s * .15); c.e(x, y - s * .39, s * .54, (72, 40, 22), s * .11)
    for k in (-.25, .05, .32): c.l([(x + s * (k + .06 * math.sin(q * .9)), y - s * (.62 + q * .09)) for q in range(9)], (246, 236, 220), s * .035)
B = lambda n, i, bg=WHITE: Cell(n, i % 3 * 682, 512 + i // 3 * 340, 682, 340, bg)
c = B('bb0', 0); c.grad((58, 120, 190), (250, 214, 160)); c.e(520, 96, 38, (255, 240, 200)); hills(c, 200, 34, (120, 140, 170), 2); hills(c, 240, 24, (70, 110, 110), 3); hills(c, 290, 14, (38, 82, 58), 4); c.t(40, 92, 'მთის წყალი „სიო“', 54, WHITE, 800, 'lm', 420); c.t(40, 150, 'ცივი. სუფთა. ჩვენი.', 32, WHITE, 500, 'lm'); c.done()
c = B('bb1', 1); c.grad((74, 16, 40), (30, 8, 22)); [bunch(c, 540 + dx, 70 + dy, 13, (112, 36, 92)) for dx, dy in ((-60, 30), (50, 0))]; c.p([(480, 60), (560, 20), (640, 66), (560, 80)], (70, 120, 50)); c.t(40, 100, 'ღვინის ფესტივალი', 58, (250, 224, 170), 800, 'lm', 372); c.t(40, 172, 'რიყის პარკი', 38, WHITE, 500, 'lm'); c.t(40, 226, '4–6 ოქტომბერი', 38, WHITE, 500, 'lm'); c.done()
c = B('bb2', 2); c.grad((250, 196, 40), (244, 150, 30)); c.e(560, 170, 128, (255, 226, 120)); bk = Cell('_', 0, 0, 300, 200, BLUE); c.l([(470, 220), (520, 140), (610, 140), (548, 220), (470, 220)], (40, 50, 60), 9); [(c.e(x, 220, 56, (40, 50, 60)), c.e(x, 220, 47, (252, 206, 80))) for x in (470, 646)]; c.l([(646, 220), (600, 110), (632, 104)], (40, 50, 60), 9); c.l([(548, 220), (508, 110)], (40, 50, 60), 9); c.l([(488, 108), (530, 108)], (40, 50, 60), 12); c.t(36, 110, 'ქალაქი', 76, (40, 34, 30), 800, 'lm'); c.t(36, 196, 'ორ ბორბალზე', 54, (40, 34, 30), 700, 'lm', 370); c.t(36, 262, 'დატოვე მანქანა სახლში', 26, (90, 50, 20), 500, 'lm'); c.done()
c = B('bb3', 3); c.grad((18, 30, 62), (60, 40, 96)); [c.e(rng.uniform(0, 682), rng.uniform(0, 200), rng.uniform(.6, 1.7), WHITE) for _ in range(120)]; [c.r(20 + k * 47, 340 - h, 40, h, (24 + k % 3 * 8, 22, 48)) for k, h in enumerate(rng.integers(50, 150, 14))]; [c.r(26 + k * 47 + (j % 3) * 11, 300 - (j // 3) * 18, 6, 9, (250, 208, 110)) for k in range(14) for j in range(6) if rng.random() < .6]; c.t(341, 92, 'ღამის ჯაზი ეზოში', 64, (255, 214, 120), 800, 'mm', 600); c.t(341, 160, 'ყოველ პარასკევს · 21:00', 34, WHITE, 500); c.done()
c = B('bb4', 4, (232, 226, 214)); c.r(0, 0, 220, 340, (196, 60, 40)); cup(c, 110, 180, 84, (240, 236, 226)); c.t(250, 110, 'დილა იწყება აქ', 58, (60, 30, 20), 800, 'lm', 410); c.t(250, 184, 'ახლად მოხალული ყავა', 34, (120, 70, 50), 500, 'lm', 410); c.t(250, 250, 'ყავახანა „ფანჯარა“', 28, (196, 60, 40), 700, 'lm', 410); c.done()
c = B('bb5', 5); c.grad((222, 238, 240), (150, 200, 206)); [c.p([(60 + k * 98, 340), (60 + k * 98, 150 - k % 3 * 34), (108 + k * 98, 120 - k % 3 * 34), (150 + k * 98, 150 - k % 3 * 34), (150 + k * 98, 340)], [(60, 130, 140), (90, 160, 160), (40, 100, 116)][k % 3]) for k in range(6)]; [c.r(76 + k * 98 + j % 3 * 20, 180 + j // 3 * 30, 12, 18, (240, 246, 240)) for k in range(6) for j in range(15)]; c.r(0, 0, 682, 100, (250, 250, 248)); c.t(341, 50, 'ახალი სახლი ვაკეში — 2028', 48, (30, 80, 96), 800, 'mm', 630); c.done()
V = lambda n, i, bg=WHITE: Cell(n, i * 300, 1192, 300, 436, bg)
c = V('cl0', 0, (90, 10, 18)); a = np.arange(300 * K) / K; f = .55 + .45 * np.sin(a * .23 + 1.4 * np.sin(a * .031)); v = np.clip(1.15 - np.abs(np.arange(436 * K) / K - 210) / 420, 0, 1); c.i.paste(Image.fromarray(np.uint8(np.clip(v[:, None, None] * f[None, :, None] * np.array([190, 26, 34]), 0, 255)))); c.d = ImageDraw.Draw(c.i); c.t(150, 120, 'ვეფხის', 62, (252, 226, 170), 800, 'mm', 250); c.t(150, 188, 'ტყაოსანი', 52, (252, 226, 170), 800, 'mm', 260); c.l([(70, 236), (230, 236)], (252, 226, 170), 2); c.t(150, 268, 'პრემიერა', 28, WHITE, 500); c.t(150, 372, 'დრამატული თეატრი', 24, WHITE, 500, 'mm', 260); c.t(150, 404, '12 ნოემბრიდან', 20, (250, 226, 180), 500); c.done()
c = V('cl1', 1); c.grad((250, 236, 214), (240, 200, 160)); cup(c, 142, 260, 92, (40, 110, 104)); c.t(150, 60, 'ყავა', 64, (60, 34, 24), 800); c.t(150, 114, 'მზიან მხარეს', 28, (150, 80, 50), 500); c.done()
c = V('cl2', 2); c.grad((20, 90, 120), (10, 40, 66)); [c.r(56 + k * 26, 330 - h, 22, h, col) for k, (h, col) in enumerate(((190, (220, 90, 60)), (160, (240, 220, 180)), (210, (240, 180, 60)), (176, (120, 170, 120)), (200, (200, 210, 220)), (150, (180, 60, 90)), (186, (90, 130, 190))))]; c.r(36, 330, 228, 10, (120, 80, 50)); c.t(150, 56, 'წიგნის კვირეული', 32, WHITE, 800, 'mm', 270); c.t(150, 384, 'წაიკითხე მეტი', 26, (250, 214, 130), 500); c.done()
c = V('cl3', 3, (240, 74, 60)); c.e(150, 236, 118, (250, 224, 60)); c.t(150, 226, '−50%', 88, (240, 60, 50), 800, 'mm', 210); c.t(150, 52, 'ზამთრის', 40, WHITE, 800); c.t(150, 92, 'ფასდაკლება', 36, WHITE, 700, 'mm', 270); c.t(150, 392, 'მხოლოდ დეკემბერში', 22, WHITE, 500); c.done()
c = V('cl4', 4); c.grad((130, 190, 220), (236, 240, 230)); hills(c, 250, 50, (150, 170, 190), 8); hills(c, 310, 30, (90, 130, 110), 9); hills(c, 370, 16, (50, 96, 60), 11); c.p([(196, 372), (196, 250), (208, 236), (220, 250), (220, 372)], (120, 108, 90)); c.t(150, 60, 'სვანეთი', 54, (30, 60, 80), 800); c.t(150, 104, 'იქ, სადაც ცაა', 26, (30, 60, 80), 500); c.done()
c = V('cl5', 5); c.grad((250, 214, 226), (246, 160, 180)); [(c.e(150 + 74 * math.cos(a), 240 + 74 * math.sin(a), 46, (238, 90, 130)), c.e(150 + 60 * math.cos(a + .5), 240 + 60 * math.sin(a + .5), 30, (250, 150, 175))) for a in np.arange(0, 6.28, .7854)]; c.e(150, 240, 38, (250, 206, 80)); c.t(150, 62, 'ყვავილების', 36, (130, 30, 66), 800, 'mm', 270); c.t(150, 104, 'ბაზრობა', 36, (130, 30, 66), 800); c.t(150, 390, 'ვერის ბაღი · შაბათ-კვირას', 20, (130, 30, 66), 600, 'mm', 270); c.done()
c = Cell('table', 1800, 1192, 248, 436, (246, 246, 242)); c.r(0, 0, 248, 46, BLUE); c.t(124, 24, 'განრიგი', 26, WHITE); 
for k in range(9): c.r(12, 60 + k * 40, 44, 26, [(16, 78, 160), (196, 60, 40), (40, 130, 80)][k % 3], 4); c.t(34, 73 + k * 40, str([301, 317, 351, 304, 337, 310, 326, 349, 368][k]), 16, WHITE); [c.r(66, 62 + k * 40 + j * 9, int(rng.integers(80, 165)), 3, (110, 110, 110)) for j in range(3)]
c.done()
c = Cell('column', 0, 1628, 1000, 420, (206, 198, 184)); x = 6 # layers of old bills, torn edges
for k in range(26): w = int(rng.integers(90, 170)); h = int(rng.integers(110, 210)); px = int(rng.integers(-20, 940)); py = int(rng.integers(0, 330)); col = [(226, 220, 204), (214, 196, 160), (238, 234, 226), (196, 70, 54), (222, 186, 90), (120, 140, 150), (70, 90, 84)][int(rng.integers(0, 7))]; c.r(px, py, w, h, col); [c.r(px + 10, py + 14 + j * 16, int(w * rng.uniform(.4, .85)), 7, tuple(int(v * .4) for v in col)) for j in range(int(h / 18) - 1)]
for k, (tt, sub, bg, fg) in enumerate((('ჯაზი', 'ეზოში · 21:00', (26, 30, 64), (250, 206, 110)), ('ღვინო', '4–6 ოქტომბერი', (110, 24, 50), (250, 226, 190)), ('ოპერა', 'აბესალომ და ეთერი', (228, 214, 180), (110, 30, 30)), ('კინო', 'ღია ცის ქვეშ', (236, 130, 40), (40, 24, 20)), ('ცეკვა', 'ქართული ანსამბლი', (30, 90, 80), (246, 236, 210)))): X = 14 + k * 198; c.r(X, 60 + k % 2 * 26, 176, 262, bg); c.t(X + 88, 120 + k % 2 * 26, tt, 46, fg, 800, 'mm', 160); c.e(X + 88, 210 + k % 2 * 26, 42, fg); c.e(X + 100, 200 + k % 2 * 26, 36, bg); c.t(X + 88, 292 + k % 2 * 26, sub, 19, fg, 500, 'mm', 164)
c.done()
c = Cell('kiosk', 1000, 1628, 500, 420, (52, 46, 40)); # shelves behind the glass
for r in range(5):
    y = 14 + r * 80; c.r(0, y + 66, 500, 5, (150, 140, 124)); xx = 6
    while xx < 480: w = int(rng.integers(12, 40)); h = int(rng.integers(34, 62)); col = [(200, 48, 40), (240, 236, 226), (228, 176, 60), (50, 92, 60), (60, 78, 120), (150, 96, 60), (92, 60, 44), (238, 214, 170), (212, 108, 52)][int(rng.integers(0, 9))]; c.r(xx, y + 66 - h, w, h, col, 3 if r > 2 else 0); c.r(xx + 2, y + 66 - h * .7, w - 4, h * .22, tuple(min(255, v + 70) for v in col)); xx += w + int(rng.integers(1, 6))
c.done()
c = Cell('eboard', 1500, 1628, 340, 170, (8, 8, 10))
for k, (n, d, m) in enumerate((('301', 'ვაკე', '2'), ('317', 'ნაძალადევი', '5'), ('351', 'ისანი', '8'), ('304', 'საბურთალო', '12'))): y = 26 + k * 40; c.t(14, y, n, 26, (255, 160, 30), 700, 'lm'); c.t(80, y, d, 24, (255, 160, 30), 600, 'lm'); c.t(326, y, m + ' წთ', 24, (255, 160, 30), 600, 'rm')
c.done()
c = Cell('meter', 1500, 1800, 200, 248, (30, 70, 130)); c.r(20, 20, 160, 70, (160, 176, 150), 6); c.t(100, 55, '12:40', 40, (30, 40, 30)); c.t(100, 128, 'P', 60, WHITE, 800); [c.e(40 + k * 40, 190, 13, [(60, 160, 80), (220, 220, 216), (200, 50, 40), (220, 220, 216)][k]) for k in range(4)]; c.r(40, 220, 120, 12, BLK, 3); c.done()
for k, (a, b, d) in enumerate((('ხაჭაპური', 'ცხელი!', '12 ₾'), ('ყავა', 'თან წასაღები', '6 ₾'))): c = Cell(f'ab{k}', 1704 + k * 172, 1800, 172, 248, (34, 38, 36)); c.t(86, 52, a, 34, (250, 246, 230), 700, 'mm', 156); c.t(86, 98, b, 20, (250, 206, 110), 500, 'mm', 150); c.l([(30, 122), (142, 122)], (230, 226, 210), 2); c.t(86, 176, d, 50, (246, 170, 150), 700); c.done()
c = Cell('white', 1840, 1628, 100, 172, (236, 236, 232)); c.done(); c = Cell('stripe', 1940, 1628, 108, 172, WHITE); [c.p([(-20, y), (128, y - 60), (128, y - 30), (-20, y + 30)], RED) for y in range(0, 260, 60)]; c.done()
R.pop('_', None); C.resize((2048, 2048), Image.LANCZOS).save(OUT); json.dump(R, open(OJ, 'w'))
