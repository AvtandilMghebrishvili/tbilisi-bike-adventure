# facades2 (old, grand, soviet, modern, shops)

## Asks
- **speed (buildings.js), please apply:** `python3 tools/facades2_walls.py site/js/buildings.js site/js/buildings.js`. Ten small replacements of colours and constants (PAL 0, 1, 2, 7, `tame`, the shade in `wallOf`, brick and tuff tone, how often plaster falls off); nothing at run time. It prints MISS for a line it cannot find and leaves that one alone. Without it walls stay dark, blue and peeling; /tmp/facades2/final-1.jpg and final-2.jpg are with it, final-3.jpg and final-4.jpg without.

## Who draws what now
- **shops.js** fills the whole front of an `e.shop` wall, in bays of `l / floor(l / 6.5)`: shops named in the map data, invented ones in the empty bays, some of them shut (roller shutter or folding boards inside an ordinary shop frame), and `dwelling()`: plaster wall, windows with depth and the way in for those who live above. Piers between bays wear the wall's own colour and texture (`skin(h)`, mode 10 reads `tex.wall`).
- `entry()` in shops.js is the painted front door: raised panels, brass, gold number (cells `NUM` of the text picture), surround, steps with rails, lantern, box trees or flowers. `ownDoor(h)` says which houses without shops get it; old.js leaves those doors out. grand.js exports `bareDoor(h)` (no portal from its kit).
- **old.js**: a front longer than 8 bays is cut into several houses with their own balconies, paint and window surrounds; blind side walls on a street get bricked-up windows; tall blank feet on slopes get half-cellar windows (grand.js too). Past `QUOTA` a tile's remaining houses still get window surrounds and doors (`h.lite`).
