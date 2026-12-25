# Surfaces and cut-outs for Soviet blocks, towers, sheds: run with the raw ambientCG folders in /home/user/assets/blocks/tex
import numpy as np, glob, os, math, random
from PIL import Image, ImageDraw, ImageFilter, ImageChops
R = '/home/user/assets/blocks/tex/'; O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../site/tex/'); S = 512
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
def m(a, k, s=S):
    f = glob.glob(f'{R}{a}/*_{k}.jpg'); return None if not f else np.asarray(Image.open(f[0]).convert('RGB').resize((s, s), Image.LANCZOS)).astype(np.float32) / 255
def blur(a, r): # by Fourier, so it wraps round
    k = np.fft.fftfreq(S)[:, None] ** 2 + np.fft.fftfreq(S)[None] ** 2; g = np.exp(-2 * (math.pi * r) ** 2 * k)[..., None]; return np.fft.ifft2(np.fft.fft2(a, axes=(0, 1)) * g, axes=(0, 1)).real.astype(np.float32)
def slope(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k; n = np.stack([-dx, -dy, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True)
def joints(nx, ny, w, off=0., wob=0.): # distance mask of masonry joints, 1 in the joint
    y, x = np.mgrid[0:S, 0:S] / S; r = np.random.RandomState(4); wy = wob * np.sin(x * 6.283 * 3) * .5 + wob * np.sin(x * 6.283 * 7 + 2) * .3; v = (y + wy) * ny; row = np.floor(v).astype(int); u = x * nx + (row % 2) * off
    fx = np.abs(u - np.round(u)) / nx; fy = np.abs(v - np.round(v)) / ny; j = np.clip(1.5 - np.minimum(fx, fy) / w, 0, 1); shade = r.rand(ny + 2, nx + 2)[row % ny, np.floor(u).astype(int) % nx]; return j, shade
A = ['Gravel022', 'Concrete046', 'PaintedPlaster012', 'Bricks101', 'Bricks097', 'Concrete034', 'CorrugatedSteel005', 'PaintedMetal006', 'WoodSiding009', 'Planks008', 'Travertine009', 'Bricks075A', 'Tiles107', 'Granite002A', 'Rust007', 'Bricks104']
D = Image.new('RGB', (S * 4, S * 4)); N = Image.new('RGB', (S * 4, S * 4))
for i, a in enumerate(A):
    c = lin(m(a, 'Color')); n = m(a, 'NormalGL') * 2 - 1; ro = m(a, 'Roughness')[..., 0]
    if a == 'Gravel022': n[..., :2] *= .5; c = c.mean() * .45 + c * .55            # stones pressed into a panel
    if a in ('WoodSiding009',): g = c.mean(-1, keepdims=True); c = g * .85 + c * .15; n[..., :2] *= 1.3
    if a == 'Tiles107': n[..., :2] *= 1.5
    if i == 5:                                                                     # grey blocks with squeezed-out mortar
        j, sh = joints(3, 6, .011, .5, .006); g = blur(m('Concrete042A', 'Color'), .6).mean(-1); c = c * (.72 + .5 * sh[..., None]) * (g / g.mean())[..., None] ** 1.4; c = c * (1 - j[..., None]) + j[..., None] * c.mean() * 1.25 * (g / g.mean())[..., None]
        hh = blur(j[..., None], 1.2)[..., 0] * .5 + (g - g.mean()) * 1.2; q = slope(hh, 3.); n = q
    if i == 10:                                                                    # stone cladding in slabs with open joints
        j, sh = joints(2, 4, .003, 0); c = c * (.86 + .25 * sh[..., None]) * (1 - .8 * j[..., None]); q = slope(1 - blur(j[..., None], .8)[..., 0], 2.); n[..., :2] = n[..., :2] * .4 + q[..., :2]
    big = blur(c, 90); c = c / np.maximum(big, 1e-3) * big.mean((0, 1)) if a not in ('PaintedMetal006',) else c # evened out so it tiles quietly
    b = ro
    if a == 'PaintedMetal006':
        rust = np.clip((c[..., 0] - c[..., 1] * 1.15) * 14, 0, 1); keep = 1 - rust; mean = (c * keep[..., None]).sum((0, 1)) / keep.sum(); g = (c @ [.3, .5, .2]) / (mean @ [.3, .5, .2]); c = np.where(rust[..., None] > .5, c / .28, g[..., None]); b = rust
        ratio = c
    else: ratio = c / c.mean((0, 1))
    d = np.sqrt(np.clip(ratio / 4, 0, 1)); n = n / np.linalg.norm(n, axis=-1, keepdims=True); p = np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, b], -1)
    D.paste(Image.fromarray((d * 255 + .5).astype(np.uint8)), (i % 4 * S, i // 4 * S)); N.paste(Image.fromarray((np.clip(p, 0, 1) * 255 + .5).astype(np.uint8)), (i % 4 * S, i // 4 * S)); print(a, c.mean((0, 1)).round(3), ro.mean().round(2))
D.save(O + 'blocks-d.webp', quality=84, method=6); N.save(O + 'blocks-n.webp', quality=82, method=6)

# ---- cut-outs, 4x4 cells of 256 (drawn four times larger). Grey = light, tinted in the game
C = 256; K = 4; U = C * K; sheet = Image.new('RGBA', (C * 4, C * 4), (128, 128, 128, 0)); random.seed(7)
class Iron: # wrought iron: draws height, so round bars get light and shade
    def __init__(s): s.im = Image.new('L', (U, U), 0); s.d = ImageDraw.Draw(s.im)
    def line(s, p, w):
        q = [(x * U, (1 - y) * U) for x, y in p]; s.d.line(q, fill=255, width=int(w * U), joint='curve')
        for x, y in (q[0], q[-1]): r = w * U / 2; s.d.ellipse((x - r, y - r, x + r, y + r), fill=255)
        return s
    def arc(s, cx, cy, r, a0, a1, w, r2=None): r2 = r if r2 is None else r2; return s.line([(cx + (r + (r2 - r) * t / 40) * math.cos(math.radians(a0 + (a1 - a0) * t / 40)), cy + (r + (r2 - r) * t / 40) * math.sin(math.radians(a0 + (a1 - a0) * t / 40))) for t in range(41)], w)
    def put(s, i):
        a = np.asarray(s.im).astype(np.float32) / 255; t = np.zeros_like(a); b = a
        for r in (2, 4, 7): t += np.asarray(Image.fromarray((b * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))) / 255 / 3
        g = np.roll(t, 3, 0) - np.roll(t, -3, 0); l = np.clip(.62 - g * 1.1 + (t - .7) * .3, .12, 1); L = Image.fromarray((l * 255).astype(np.uint8)).resize((C, C), Image.LANCZOS); al = s.im.resize((C, C), Image.LANCZOS)
        # colour bled out past the edge, so no dark halo
        base = np.asarray(L).astype(np.float32); aa = np.asarray(al) / 255.; base = np.where(aa > .3, base, 150).astype(np.uint8); sheet.paste(Image.merge('RGBA', [Image.fromarray(base)] * 3 + [al]), (i % 4 * C, i // 4 * C))
def rails(k):
    s = Iron(); s.line([(0, .97), (1, .97)], .035).line([(0, .06), (1, .06)], .028)
    if k == 0: [s.line([((j + .5) / 8, .06), ((j + .5) / 8, .97)], .018) for j in range(8)]
    if k == 1: # rings and diamonds, seventies
        [s.line([(x, .06), (x, .97)], .022) for x in (0.0, .5, 1)]; [s.arc(x, .52, .17, 0, 360, .02) for x in (.25, .75)]; [s.line([(x - .25, .06), (x, .35)], .016).line([(x + .25, .06), (x, .35)], .016).line([(x - .25, .97), (x, .69)], .016).line([(x + .25, .97), (x, .69)], .016) for x in (.25, .75)]
    if k == 2: # scrolls
        [s.line([(x, .06), (x, .97)], .02) for x in (0., .25, .5, .75, 1)]
        for x in (.125, .375, .625, .875): s.arc(x - .035, .72, .02, 0, 420, .016, .075).arc(x + .035, .34, .02, 180, 600, .016, .075); s.line([(x + .03, .66), (x - .03, .4)], .016)
    if k == 3: [s.line([(0 + j / 6 - .5, .06), (j / 6 + .45, .97)], .014).line([(j / 6 + .5, .06), (j / 6 - .45, .97)], .014) for j in range(-3, 10)]
    return s
for k in range(4): rails(k).put(k)
s = Iron(); [s.line([(0.02, y), (.98, y)], .022) for y in (.02, .98, .5)]; [s.line([(x, .02), (x, .98)], .022) for x in (.02, .98)]                                              # 4 window grille: rising sun
for a in range(0, 181, 18): s.line([(.5 + .12 * math.cos(math.radians(a)), .02 + .12 * math.sin(math.radians(a))), (min(.98, max(.02, .5 + 1.2 * math.cos(math.radians(a)))), min(.98, .02 + 1.2 * math.sin(math.radians(a))))], .015)
s.arc(.5, .02, .12, 0, 180, .02).arc(.5, .02, .3, 0, 180, .015).put(4)
s = Iron(); [s.line([(j / 6, 0), (j / 6, 1)], .02) for j in range(7)]; [s.line([(0, y), (1, y)], .022) for y in (.02, .33, .66, .98)]; s.put(5)                                      # 5 plain bars
s = Iron(); [s.line([(0, y), (1, y)], .05) for y in (.08, .8)]; [s.line([(x, .02), (x, .9)], .026) for x in np.arange(.0625, 1, .125)]                                              # 6 gate with spears
for x in np.arange(.0625, 1, .125): s.d.polygon([(p[0] * U, (1 - p[1]) * U) for p in ((x - .025, .88), (x, .995), (x + .025, .88))], fill=255); s.arc(x + .0625, .72, .04, 0, 360, .014)
s.line([(0, .4), (1, .4)], .03); s.put(6)
# washing: 7 shirt, 8 trousers, 9 towels and sheet, 10 small things
def cloth(i, polys, folds=9, stripes=0):
    im = Image.new('L', (U, U), 0); d = ImageDraw.Draw(im); [d.polygon([(x * U, y * U) for x, y in p], fill=255) for p in polys]; im = im.filter(ImageFilter.GaussianBlur(5)).point(lambda v: 255 if v > 127 else 0)
    y, x = np.mgrid[0:C, 0:C] / C; l = .8 + .1 * np.sin(x * folds * 6.28 + 2 * np.sin(y * 5)) * y + .05 * np.sin(x * 47 + y * 9); 
    if stripes: l *= np.where((y * stripes) % 1 > .72, .6, 1.)
    e = np.asarray(im.resize((C, C), Image.LANCZOS)); inner = np.asarray(im.filter(ImageFilter.GaussianBlur(14)).resize((C, C))) / 255.; l = l * (.62 + .38 * np.clip(inner * 1.3, 0, 1)); L = Image.fromarray((np.clip(l, 0, 1) * 255).astype(np.uint8)); sheet.paste(Image.merge('RGBA', [L] * 3 + [Image.fromarray(e)]), (i % 4 * C, i // 4 * C))
cloth(7, [[(.3, .02), (.42, .07), (.58, .07), (.7, .02), (.98, .3), (.84, .42), (.74, .3), (.75, .97), (.25, .97), (.26, .3), (.16, .42), (.02, .3)]], 5)
cloth(8, [[(.26, .01), (.74, .01), (.82, .98), (.56, .98), (.5, .3), (.44, .98), (.18, .98)]], 7)
cloth(9, [[(.01, .01), (.99, .01), (.98, .97), (.02, .99)]], 6, 7)
cloth(10, [[(.02, .02), (.12, .02), (.13, .5), (.22, .62), (.16, .7), (.03, .55)], [(.3, .02), (.4, .02), (.41, .5), (.5, .62), (.44, .7), (.31, .55)], [(.58, .02), (.96, .02), (.93, .3), (.8, .42), (.74, .42), (.6, .3)]], 11)
# 11, 12 vine leaves from photographs
def leaves(i, src, cells, n, seed):
    random.seed(seed); c = Image.open(glob.glob(f'{R}{src}/*_Color.jpg')[0]).convert('RGB'); o = Image.open(glob.glob(f'{R}{src}/*_Opacity.jpg')[0]).convert('L'); W = c.width; q = Image.new('RGBA', (U, U), (62, 84, 34, 0))
    for t in range(n):
        x0, y0, x1, y1 = [int(v * W) for v in random.choice(cells)]; l = Image.merge('RGBA', [*c.crop((x0, y0, x1, y1)).split(), o.crop((x0, y0, x1, y1)).point(lambda v: 255 if v > 120 else 0)]); k = random.uniform(.3, .44) * U / max(l.size); l = l.resize((int(l.width * k), int(l.height * k)), Image.LANCZOS).rotate(random.uniform(0, 360), expand=True, resample=Image.BICUBIC)
        b = random.uniform(.45, 1) * (.55 + .45 * t / n); l = Image.merge('RGBA', [ch.point(lambda v: int(v * b)) for ch in l.split()[:3]] + [l.split()[3]]); a = random.uniform(0, 6.28); r = math.sqrt(random.random()) * .36; q.alpha_composite(l, (max(0, min(U - l.width, int((.5 + r * math.cos(a)) * U - l.width / 2))), max(0, min(U - l.height, int((.5 + r * math.sin(a)) * U - l.height / 2)))))
    q = q.resize((C, C), Image.LANCZOS); a = np.asarray(q).copy(); a[a[..., 3] < 20, :3] = (62, 84, 34); sheet.paste(Image.fromarray(a), (i % 4 * C, i // 4 * C))
leaves(11, 'LeafSet010', [(.05, .02, .5, .47), (.55, .02, .95, .47), (.05, .48, .5, .98), (.55, .48, .95, .98)], 26, 3)
leaves(12, 'LeafSet029', [(j / 3, k / 3, (j + 1) / 3, (k + 1) / 3) for j in range(3) for k in range(3) if not (k == 2 and j > 0)], 34, 5)
# 13 drip stain, 14 soot and damp patch, 15 scribbles and cracks: only alpha counts
r = np.random.RandomState(3); y, x = np.mgrid[0:C, 0:C] / C; a = np.zeros((C, C))
for t in range(26): cx = .5 + r.normal() * .13; w = r.uniform(.006, .03); ln = r.uniform(.35, 1); a += r.uniform(.2, .7) * np.exp(-((x - cx - .006 * np.sin(y * 9 + t)) / w) ** 2) * np.clip(1 - y / ln, 0, 1) ** .7
a = np.clip(a * np.clip(y * 14, 0, 1), 0, 1)
def al(i, a, g=255): sheet.paste(Image.merge('RGBA', [Image.new('L', (C, C), g)] * 3 + [Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))]), (i % 4 * C, i // 4 * C))
al(13, a)
n = sum(np.asarray(Image.fromarray((r.rand(2 ** k, 2 ** k) * 255).astype(np.uint8)).resize((C, C), Image.BICUBIC)) / 255. / 2 ** (k * .55) for k in range(2, 8)); n = (n - n.min()) / (n.max() - n.min()); al(14, np.clip((n - .38) * 3, 0, 1) * np.clip(1.25 - 2.6 * np.hypot(x - .5, y - .5), 0, 1))
im = Image.new('L', (U, U), 0); d = ImageDraw.Draw(im); random.seed(11)
def walk(x, y, a, n, w):
    p = [(x, y)]
    for _ in range(n): a += random.uniform(-.7, .7); x += math.cos(a) * 26; y += math.sin(a) * 26; p.append((x, y)); 
    d.line(p, fill=230, width=w, joint='curve'); return p
for _ in range(5): p = walk(random.uniform(.2, .8) * U, 10, 1.57, 34, 7); walk(*p[12], .6, 14, 5); walk(*p[20], 2.6, 12, 4)
al(15, np.asarray(im.filter(ImageFilter.GaussianBlur(2)).resize((C, C), Image.LANCZOS)) / 255.)
sheet.save(O + 'blocks-cut.webp', quality=88, method=6, exact=True); bg = Image.new('RGB', sheet.size, (150, 120, 170)); bg.paste(sheet, (0, 0), sheet); bg.save('/tmp/blk_cut.jpg'); D.resize((1024, 1024)).save('/tmp/blk_d.jpg')
