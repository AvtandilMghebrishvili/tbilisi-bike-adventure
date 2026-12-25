# w-tunnel: mouths, cuttings, outdoor stairs, passages for walkers

- **Mouths** (`world.js` openCut, `landmarks/bridges.js` passage/mouth). `openCut(e)` has four flags for every step of `e.Y` on underpasses (one on ramps and decks): always convert by proportion, never index with Y's index. A mouth stands where the hill is high enough for it; the hill may also close over the last 16 m of a ramp. The face is drawn at the end of an edge too (before, only when a mouth lay inside one edge: that was the owner's open hillside).
- Bores deeper than 10.5 m are vaults (`e.vault`), the rest flat boxes. `head(e)`, `soffit(e, u)`.
- Walls of consecutive edges meet on the mitre (`onward`), at a fork each side follows its own branch. Where streets lie side by side `Road.side` fills the strip the cut takes out of the ground; without it the sky shows through (the white patches).
- `fill()` in world.js lifts the land by up to 2.2 m beside approaches that stood on stilts. It is the only change to heights, only beside underpasses.
- `wells()` in world.js: stairs down to pedestrian passages under streets (map: tunnel footways that cross a street). None within 80 m of a metro station (metro.js builds those), none for tunnels over 140 m, none where there is no room. Their holes are in `cutBoxes()`, `taken()` keeps furniture off. They cannot be entered.
- hills.js: modelled rock sinks into the ground 4–13 m before a cutting.
- street.js `steps()`: closed steps, side walls into the ground, landings at bends, rails. Profile never goes down on the way up.
- Guessed: vault of the Zhordania embankment tunnel, shape of all pedestrian entrances. The Choloqashvili tunnel follows street photographs (without its murals).
- `CUT` in water.js is 64 (was 40): ground holes drawn at once, nearest first by the closer of centre and ends. The densest place (-799,-1267) has 83 within 260 m. Each hole takes a vec4 and a float uniform in every material with `riverGLSL`; not tried on a weak phone.
