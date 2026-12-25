# r-left: left bank

`real/left.json` (360 houses, read off street photographs) and `site/js/landmarks/leftplaces.js` (fences, terrace, mosaic hall, lawn, churchyard; no files). Lines come from the open map; heights and shapes are estimated from photographs.

- Fences: `LINES` (line, gate corners `g`) and `ST` (kinds). A panel that would stand in a road, path or house is left open.
- Tree species from a landmark: kind 32 + index in SPECIES (45 cypress, 43 pine). Kinds below 32 are area kinds, not species.
- Mushtaidi's and Dinamo's gates are guessed; the mosaic's pattern is random on purpose.
- Not walked: Kutaisi street, Nadzaladevi's main street, Fabrika, both Javakhishvili streets, Kalandadze (name not in the map data), most of the left embankment, Mushtaidi's alleys, gaps in middle and upper Aghmashenebeli.

## Asks
1. buildings.js: a photographed colour (`SEEN`) is still mixed with the material's own colour (`own` in grid.js STYLES, 55–80 % for ashlar, eclar, thinbrick). House 91862 is recorded #b5623f, but is drawn as beige ashlar. For SEEN houses lower `own` to about .15, or pick the style whose material is nearest to the colour. This touches every real/*.json.
2. 32 houses on north Tsereteli and Dadiani are in both left.json and north.json; north wins by file name. Someone should choose.
3. Saarbruecken square (506 calls) and Marjanishvili square (509) are over 450 calls at mid; the cause is not isolated.
4. Far versions of the Dinamo, Mushtaidi and Expo fences are 7.7–9.1k triangles, over the 5k limit.
