# sameba: Holy Trinity Cathedral and its precinct

Files: `site/js/landmarks/sameba.js`, `site/models/lm-sameba.bin` (near), `site/models/lm-sameba-far.bin`, `site/tex/lm-sameba-n.webp`.
Rebuild: `python3 tools/lm_sameba_tex.py`, then `node tools/lm_sameba.mjs` (about a minute; `quick` leaves out the baked shade, `count` only counts).

## How it works
- Local frame: x east, z south, y = 0 at the terrace top. Three parts (church, terrace, west = avenue, gate, bell tower), each swaps near and far by its own distance (390, 270, 250 m).
- One material. The first number of `aK` picks the surface, the second the share of floodlight; `aC` = colour and baked shade.
- `clear` is an iterable: reading it runs `early(W)`, which moves trees and adds the floors before the green and the houses are made.
- Floors are own "bridge" edges put into `W.tileEdges`. Paths that end on the avenue are cut back to its edge, so none of their street lamps stand on it.
- The height table of the avenue (`LINE`, `avY`) is in both sameba.js and tools/lm_sameba.mjs. Change both.
- Plants hang in a group at the world origin, because the leaf shader ignores the transforms of parents.

## Size
Near: church 62,022, terrace 64,785, west 34,674 triangles. All three together are 161,481, above the 120k budget; this happens when the rider is close to all of them. Far: 7,713, above the 5k budget. Files 379 + 36 + 126 KB.

## Remembered or guessed
North, south and east fronts, pavilions and chapel, gate house, details of the bell tower, base of the drum, reliefs on the pillars. The west front, stairs, avenue, pillars and lamps follow the photographs.

## Asks
- green.js: a "cypress" kind for `W.t` (conifers stand in now).
- green.js: let the leaf shader respect parent transforms.
- landmarks.js: hand the camera to `update`.

## Known faults
- Own bridge edges need `Y` (heights) and `open`, as world.js reads them since the decks were changed.
- A street lamp of street.js stands just outside the gate passage.
- At night the pillars and tubs still glow a little too yellow.
- Checked: riding up the stairs and being stopped at the church wall. Not checked: collisions elsewhere, the ramp from the east.
