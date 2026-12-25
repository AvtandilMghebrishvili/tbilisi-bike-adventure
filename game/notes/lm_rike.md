# lm_rike: Bridge of Peace, Rike tubes, cable car, clock tower
Files: `site/js/landmarks/peace.js` (bridge, tubes, cable car; also the small mesh builder `Shape`, `solidMat`, `glassMat`, `lod` that clocktower.js uses) and `clocktower.js`. No models, no pictures: all built from formulas at start (about 0.2 s here), wall layers from `tex.wall`, dials and signs painted on a canvas.

- **Riding over the bridge.** The deck is the city's own bridge edge (W.edges 71315, 71314, 71313), so `floor()` carries the bike. The drawn deck reads its height from `deckY` (world.js), so both always agree: 403.5 at the old-town end (469, 51), 405.6 at the top (525, 48), 405.4 at (543, 47), 404.1 at (584, 45), 402.5 at the Rike end (620, 44), where bridges.js goes on with 71312 and 71311. If the profile in the packed data changes a lot, shift the canopy with `LIFT`. `clear` in peace.js is an iterable: when `prepare()` walks through it, it sets `own = 1` on these edges and on the four side stairs, so nobody draws them twice. The stairs cannot be ridden (class 14).
- The same step moves the park trees that stood inside the tubes.
- **Cable car**: real station and pylon points from the open map: (771,156) → (758,175) → (729,220) → (487,576) → (475,595). 14 cabins, 4.2 m/s. The upper station clears the box house at (487, 584); narikala.js should leave that spot alone.
- **Tower** stands on its mapped footprint, clock to the south-west, beam to the west; the theatre replaces house 117361.

Measured or seen in photos: bridge outline and width, wave, white net, edge pipes, side stairs; the exhibition mouth with its stairs; tower order, beam, ladder, carved box, red café. **From memory or guessed**: exact place and length of the two tubes (not in the map data; fitted between the footpaths and the gap in the retaining wall), the second mouth, the look of both cable stations, the back and sides of the theatre, the pictures on tiles and posters, the angel.

## Asks
- street.js or whoever sets lamps: one tall lamp post stands on the forecourt before the exhibition mouth, about (706, -70).
- Not tried: riding sideways into the glass parapet. `guard()` in bridges.js should hold the rider there, as on every deck.
