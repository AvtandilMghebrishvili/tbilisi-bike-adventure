#!/usr/bin/env python3
"""Cuts site/data/above.webp for loading: above-s.webp, small and there from the first picture, and 4 x 4 sharp pieces above-<row><column>.webp that js/above.js blends in after the cover.
Run after anything that writes above.webp (look_above.py does it by itself). tools/dist.mjs leaves the whole picture out and refuses pieces older than it."""
from PIL import Image; import os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../site/data/")
def split(q=60):
    a = Image.open(D + "above.webp").convert("RGB"); w, h = a.size; n = 0
    a.resize((1536, 1536 * h // w), Image.LANCZOS).save(D + "above-s.webp", quality=54, method=6)
    for j in range(4):
        for i in range(4): f = D + f"above-{j}{i}.webp"; a.crop((w * i // 4, h * j // 4, w * (i + 1) // 4, h * (j + 1) // 4)).save(f, quality=q, method=6); n += os.path.getsize(f)
    print("above-s", os.path.getsize(D + "above-s.webp") // 1000, "KB, pieces", n // 1000, "KB")
if __name__ == "__main__": split(int(os.environ.get("Q", 60)))
