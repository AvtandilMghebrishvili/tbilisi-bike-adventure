# Slopes, bridges, underpasses, the Mtkvari

## Files
- `site/js/landmarks/bridges.js` draws every edge of `W.decks` nobody owned before it and sets `edge.own = true`. Squares of 500 m: a light body always there (45 k triangles for the whole city, one mesh per 3 km block) and a full one inside 420 m, built in slices of 2.5 ms.
- `site/js/world.js` reads the new `roads.bin`; `site/js/water.js` draws the river and keeps the holes for open cuts (`cutAt(x, z)`, inside `riverSD()` in the shaders).
- `tools/slopes_grade.py` works out heights of decks, ramps and tunnels for the whole net; `tools/build_world.py` calls it. `tools/land_relief.py` was changed too (gives back slopes the smoothing had flattened).
- Rebuild only heights and roads: `ONLY=relief OUT=site/data python3 tools/build_world.py`. Without `ONLY` it also rewrites buildings, trees and city data.
- After build_world.py: `ROADS=<fresh roads.bin> node tools/slopes_fit.mjs <out>` solves all deck heights together (land, slope, clearance, overlaps), then `python3 tools/pack_data.py roads`. Always start from the fresh file, not from a fitted one.
- `node tools/slopes_ride.mjs [route ...]` rides the real game over bridges, tunnels, embankments and hill streets both ways (LANE=.25, TRAFFIC=1).
- `node tools/slopes_test.mjs` rides every structure and lists steps above 15 cm, slopes above 13 %, low clearance.

## roads.bin
Flags: 1 bridge, 2 tunnel nobody can enter, 4 one way, 8 underpass one can ride (`un`), 16 ramp. After the points, each edge with flag 1 has a count and that many int16, cm above h0: its height every few metres.

## For other modules
- `deckY(e, s)` height of the surface; `edgeY(e, s, x, z)` for any edge; `deckHalf(e)` half width with pavement; `openCut(e)` where an underpass has no roof; `floor(x, z, y)` the surface under a wheel.
- `e.br` is true for bridges, ramps and underpasses, so whatever uses `edgeY` for `e.br` is right on all three.
- `W.deep` is true while the bike is in an underpass; only then does `nearest()` return `un` edges.
- Footways drawn along a carriageway are that bridge's pavement (`e.held`), without a body of their own.

## What is known, what is guessed
- From photos (looked at, not used): Baratashvili's dark steel lower galleries, the Dry Bridge as one wide arch with pale ring and brick, Metekhi's cast-iron scroll rail and posts, Galaktion's arches and lantern columns.
- From memory: seated bronze figures on Baratashvili (their number, places and poses are invented), market stalls on the Dry Bridge.
- Guessed: number of arches of Metekhi, Galaktion and Tamar Mepe, all pier positions, V-shaped piers of Vakhushti, every height between two street levels. OpenStreetMap says only which road is above which.
- No second elevation source could be reached, so slopes were compared only with the tiles the land is made of.

## Asks
- main.js: the replacement of `vec3 c=mix(lake,mud,riv);` in `river()` finds nothing any more and can go; colour from the air is in water.js.
- done: grass, walkers, lamps and benches keep off open cuts and low decks (`lowDecks`, `taken` in world.js); rock faces (hills.js) keep off tunnel mouths.

## Known weak points (slopes_test)
- 1 jump above 15 cm on the middle line (.19 m, Tamar Mepe at -1521,-2308), about 75 kinks up to .4 m when riding off the middle, mostly where two decks overlap.
- 62 pieces steeper than 13 % (worst 35 %, a service road at -1901,-2036); 5 crossings below 5.9 m (Baratashvili 5.69, Saarbruecken 4.67, Choloqashvili over a service road 2.48).
- Tamar Mepe at -1484,-2330: riding against the traffic one climbs the pavement of the flyover's ramp beside the street and ends 2 m above it.
- Heroes Square is the heaviest square: 82 k triangles in full.
