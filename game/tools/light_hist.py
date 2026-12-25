#!/usr/bin/env python3
"""Brightness, colour and contrast of pictures side by side: light_hist.py a.jpg b.jpg …  (percentiles of luminance 0-255, mean colour, saturation)"""
import sys, numpy as np
from PIL import Image
for n in sys.argv[1:]:
    a = np.asarray(Image.open(n).convert('RGB')).astype(float); h = a.shape[0]; l = a @ [.2126, .7152, .0722]; mx = a.max(-1)
    row = lambda v: ' '.join(f'{int(x):4d}' for x in v)
    print(n.split('/')[-1][:18].ljust(18), 'p1 5 25 50 75 95 99', row(np.percentile(l, [1, 5, 25, 50, 75, 95, 99])), '| mean', row(a.mean((0, 1))), '| top/bottom half', row([l[:h // 2].mean(), l[h // 2:].mean()]), '| sat %.2f' % ((mx - a.min(-1)) / np.maximum(mx, 1)).mean())
