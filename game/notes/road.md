# road: carriageways, kerbs, paving, paint

`site/js/ground.js`; pictures `tex/road-{l,n}.jpg` (12 surfaces), `tex/road-a.webp`, `tex/road-an.jpg` (decals), `tex/road.json`. Made by `tools/road_tex.py <raw folder>`.

- **Height.** Near tiles (size 1024) have real kerbs: the carriageway lies up to 13 cm *below* the land. `W.h(x, z)` already gives the road's height on the road and the land's height beside it, so feet, wheels and poles need nothing. `W.h0` is the bare land. The step is spread over half a metre. No kerb at yard drives, cobbled lanes under 4 m, zebras (the gutter ramps up) and bridge ends.
- **Kerb line** = half the edge's width from its middle, corners rounded with 1.5–4.5 m. Pavement: 3.2 m on classes 0–4, 1.8 m on 5–7.
- `ground.tile()` is a generator. `userData.zeb` of a near ground mesh = `[{ e, s, x, z, dx, dz }]`, every zebra in the tile (dx, dz = direction of the street).
- `look(edge)` (export) → `{ cob, kerb, pw, pk, kind }`: cobbled, kerbed, pavement width, paving 0 tiles 1 basalt 2 broken concrete 3 blocks.
- `ground.deckMaterial()`: bridge decks (`uv` = metres from the middle, metres along; `hw`). Their lines are in the ground's decals, 6 mm above `deckY + .02`.
- River and far land are left to water.js and hills.js.

## Asks
- textures.js (game): ground.js no longer uses `asphalt-n, paving-n, cobble-d, cobble-n, grass-d`, and no other module reads them now: stop loading them (about 0.65 MB).

## Lines and levels of the streets (roadline.js, worker x-roads)
- `plan(W)` joins edges into long lines and smooths them; widths taper: use `halfAt(e, s)`, not `e.w / 2`, for anything that stands along a kerb.
- `grade(W)` smooths the heights; `beds()` lays a 2.5 m lattice under the streets. `W.hg` = bare land, `W.h` = land with the street beds.
- Crossings are settled once for the whole city (`W.zebras`).
- `SURF` in ground.js reads `uNoise`: every material that uses it must be given `uNoise`, or it is not drawn (all markings vanished once).
- Check: `LIST=8 node tools/roads_test.mjs` (kinks, widths, bumps, tilt, steps, holes).
