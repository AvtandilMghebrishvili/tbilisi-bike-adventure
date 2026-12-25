# freedom: Freedom Square

`site/js/landmarks/freedom.js`; `models/lm-free.glb` (George, Pushkin; loads itself within 1.2 km) and `lm-free-far.glb` (19 KB, always).
Rebuild: `tools/lm_free_statue.py` (Blender) → `tools/lm_free_bust.py`, then `gltf-transform quantize`.

- `Pen` draws straight into arrays: `wall(a, b, y)` stands before a wall, `bay()` is one bay with an opening, `run()` a long moulding. One material for all; kinds of surface in `aM.x` (WALL … CLOCK).
- The near square is built in ~3 ms slices when the eye comes within 620 m and shown inside 380 m. `Switch` is an LOD to the renderer, so it needs no call from main.js.
- `clear` is an iterable: before the houses to remove it also gives the square's streets a cobbled look (`edge.lk`, see `look()` in ground.js) and moves away the trees that stood on the island and in the carriageway (`W.t`).
- Night: floodlight is painted per point (`k.flood`), windows by seed, `LAMP`, water and clock glow with `uNight`.

## Seen in the photos
Column with gold scroll capital, drum and group; hotel (seven storeys, arches on the fourth, set-back top floor); gabled neighbour; west block with round columns on granite blocks, green mansard, round pediments; old bank with arches, six-column loggia, turret; City Hall with its long roof line, two-step tower, lantern and spire; pink and cream stripes with pointed arches (from its Dadiani Street side); basalt setts on the square, no trees round the column.
## Remembered or guessed
Fountain basin and jets, steps, number and order of the flags, Pushkin's pedestal and terrace, ground floor of the City Hall, all courtyard sides (painted windows only), interiors behind the shop glass.

## Asks
- lab.html: `tex.asphalt` no longer exists in textures.js, so every `look.mjs` run dies after two minutes: use `(tex.asphalt || tex.concrete)`.
- main.js: solids are only circles, so the walls here are rows of circles (235). True wall segments for landmarks would be cheaper.
