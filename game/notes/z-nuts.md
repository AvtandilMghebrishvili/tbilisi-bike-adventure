# z-nuts: Nutsubidze, the university road, Vazha-Pshavela 72

New modules: `nutsubidze.js` (id skybridge), `unibridge.js`, `vazha72.js`, `uniroad.js`; map corrections in `real/z-nuts.json` (then `node tools/real.mjs`).

**True (OSM plan, street photographs, looked at only)**
- The three towers with sky bridges stand at 44.7190, 41.7262 (Nutsubidze Plateau, 1st microdistrict, nos. 1-3), not at 44.7225, 41.729. The old invention in `modernicons.js` is gone; two plain 16-storey blocks (Jgenti 81, 85) stand there again.
- 16 storeys, half-round loggias, dark wood cladding on tower 1, black steel trusses, white rails on the gangway to Bedia Street. The gangway and passage are floors one can ride on.
- Footbridge by the university: red A-shaped pylon, cables, planters. Its map edge has `E.own = true`, so street.js draws no bridge over it.
- University library: ribbon bands, fluted crown. Vazha-Pshavela 72: green glass, concrete fins, tall clipped hedge.
- Tsqneti Highway above the campus (edge -8461..-6984): no pavement, guard rail and pines on the valley side. `E.lk` set by hand = no pavement; `E.vg` = no street furniture.

**Guessed**: tower backs, inside of the passage, pylon height (31 m over the deck), back of the library, floor heights, hedge height, exact place of every pine.

**Known faults**
- The road bridge beside the footbridge climbs about 12 m above it at the far end; in photographs they are almost level (heights of the shared data, not touched).
- State University and Vazha-Pshavela metro entrances: no usable photograph, left as they were. Shop signs, underpasses, yards, night: not done.
- Leaves asked with `green.put` for the hedge of no. 72 and the planters of the footbridge never showed in stills (cause not found); plain green bodies stand there instead.
