# Roof textures from ambientCG (CC0): python3 -I tools/roofs_tex.py rawDir. Each picture is evened to mean linear .4 grey-ish, so the shader can tint it.
import sys, os, numpy as np
from PIL import Image
R, O = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '../site/tex/')
rd = lambda a, k: Image.open(f'{R}/{a}/{a}_1K-JPG_{k}.jpg').convert('RGB').resize((512, 512), Image.LANCZOS)
def even(a, sat, ao=None, con=1.):
    x = (np.asarray(a) / 255.) ** 2.2
    if ao is not None: x = x * (np.asarray(ao) / 255.) ** .8
    l = x.mean(2, keepdims=True); x = l + (x - l) * sat; x = x / x.mean((0, 1)); x = np.clip(1 + (x - 1) * con, .02, 3)
    return Image.fromarray((np.clip(x * .4, 0, 1) ** (1 / 2.2) * 255).astype('uint8'))
even(rd('RoofingTiles014A', 'Color'), .7, rd('RoofingTiles014A', 'AmbientOcclusion'), 1.3).save(O + 'roof-tile-d.jpg', quality=84)
rd('RoofingTiles014A', 'NormalGL').save(O + 'roof-tile-n.jpg', quality=84)
even(rd('Rust006', 'Color'), .3, None, .8).save(O + 'roof-rust-d.jpg', quality=82)
even(rd('Metal012', 'Color'), .5, None, 3.).save(O + 'roof-metal-d.jpg', quality=82)
even(rd('Asphalt010', 'Color'), .6, None, 1.).save(O + 'roof-felt-d.jpg', quality=78)
