# w-rose: top of Rustaveli, metro square, Rose Square

Module `site/js/landmarks/rosesquare.js` (kit of stadium.js, five Spots, one draw call each near or far):
- metro: round station (OSM outline; heights from photos), canopy, stone wall with green top, poet's terrace with two flights and basin, cast railing, kiosks, book shelf, easels, scooters.
- corner: rotunda house (ochre ground floor, dark piers and glass, balcony ring, dome), wing, awnings, sunshades, plain lettered sign.
- gallery: picture stands and book tables before the Academy. All pictures are invented.
- rose: car park bays (`W.lots`), sett strip, red no-parking field, masts, planters, olive in its tub, wide stairs, fascia of the garage mouth.
- lower: rosesquare.js keeps only the striped court. Everything on and before the edge is `republic.js` (own frame `at(x, z)`: x right seen from the junction, z out of the edge toward the river): level overpass slab, fascia with three plain hoardings, two road mouths with a pier, bicycle (8.4 m, wheel 3.1 m), corner block with gate and stairs, terrace, lamps, wires, asphalt forecourt. Two `Spot`s; deck strips stand .12 higher than given because floor() returns them .12 low.
- ground for it: last `RELIEF` entry in world.js (level slab, upright edge); `republic(W)` in plaindecks.js (top streets on the slab, junction as plain streets, footways of the old crossing off); stop walls with a height range (`wall(..., lo, hi)` in solids.js) so that above and below do not block each other; `W.noMouth(x, z)` in bridges.js: no tunnel portal there; land heights beside the terrace in radisson.js FIX.

Shared edits: `rustaveli.js` poet (pedestal 1.8 m taller, ry .945, y 444.9), `avenue.js` (`W.treeless(x,z)`: no tree there; yard larger), `world.js` (`FLAT`: Rose Square garage road has a flat roof), `ground.js` (no dust strip on lanes through asphalt yards).

Known limits: sizes are judged from photographs, not measured; the ground right of the mouths is a plain grass bank; a small grass island is left in the junction; the arcade's shops and the landing under the stairs are simplified.
Guessed: height of the round building's upper band, pavilion depth, roof terrace furniture, text and colours of all boards, which bays stand empty.
