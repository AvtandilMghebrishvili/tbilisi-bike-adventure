# Vazha-Pshavela Avenue and Nutsubidze Street, end to end (y-nuts)
- `landmarks/avenues.js`: trees that stood in the wider carriageway go to the new kerb (385) or are felled (13); no invented bread kiosks (`W.noKiosk`), no invented mosaics on gables (`W.noMosaic(i)`); names over shops. `landmarks/avenames.js`: `[x, z, name, trade]`, 444 from OpenStreetMap, plain lettering on one sheet. 323 find a front; the rest are skipped. `detail/shops.js` calls `W.brand(tile, bays)` before building and `W.brandPut(group, bays)` after; `bay.br` = name, `''` = blank board (a shop the map does not name).
- `real/y-nuts.json`: 182 houses get fronts only on the walls where the map puts named shops.
- `lanes.js`: Vazha-Pshavela widths from mapped lane counts (1 4.8, 2 7.6, 3 10.6, 4 14, 5 17, 6 20 m). Rails along the kerb (`saburtaloplaces.js`, kind x) follow the kerb and leave side streets open.
- `cull.js` `Flock.take`: instanced plants in a moved group were tested and drawn at the world's origin; that is why `green.put` leaves were missing at no. 72 and on the footbridge.
- `plaindecks.js` `VERE`: height table of the road bridge beside the footbridge (528.5 m over the valley, 540.5 m at the south).
- `metro.js`: guessed kiosks taken away at Medical University, Delisi and Vazha-Pshavela.
- Sky bridge ridden both ways (nogl): 7.7 m/s and more, walls hold at .98 m from the middle, no hole; the south end is closed.
- No street photographs: Nutsubidze Street except near no. 77 and the towers; Vazha-Pshavela west of University Street. There houses are as the map says, colours guessed.
