# z-nadz: Didube, Nadzaladevi, Ghrmaghele, Temka

`site/js/landmarks/nadzplaces.js`, `real/z-nadz.json` (heights that OSM storeys contradict, colours from photographs).

- Houses of our own on their true outlines (the map's body goes: `GONE`): cream and blue tower and the notaries' house on Tsereteli Avenue, brick market row with round tin roofs, corner house and "folds" house at the Ghrmaghele crossing, peach tower with white top storeys and the bank house at Temka's main crossing.
- `bands()` = long windows between floor bands, `punched()` = single windows, some with balconies; both take any outline.
- `CONNECT`: three round roofs over the underpass; `W.noFuel(x, z)` keeps plainthings.js from drawing its own station there. `FUEL`: the station on the median of Shatili Street, which stood as a 15 m house.
- Pavement things (clock, clothes rails, stalls, buses, fence): `place()` with the `Site` of metro.js; `try` moves or drops what stands in a road.
- Tree rows: `ZONES` = street, radius, spacing. Planted only where no tree, house, crossing or stop is near.

**From photographs of 2024-25**: looks of all the above, clock, clothes market, plane rows of Dadiani Street, cypresses, turquoise fence.
**Guessed**: number of storeys of the notaries' house (counted seven), number and place of single stalls and buses, backs of all houses, second colour of billboards, which tower of Sanzona is the red and white one.
**Not worked on**: Khudadovi forest edge, Lotkini, Didube Pantheon; at Gotsiridze only house heights and colours.

**Last edits, not seen in a picture** (the machine had no room for a browser): clothes stalls moved to the east pavement of Manjgaladze Street, trees felled at the middle of the Ghrmaghele crossing, peach colour and bank base at Temka. Also never seen from the road: the two Didube towers, corner and folds houses, the station on Shatili Street, everything at night. Scenes ready: `/tmp/z-nadz/s4.json`.

## Second pass (y-nadz)
- `nadzdata.js` (made from OpenStreetMap and Overture): `KEEP` small houses with known storeys, `HALLS` works and markets, `NAMES`/`LET` mapped businesses. In `clear` every other house under 400 m² between Nadzaladevi and Temka becomes a private one of 1-3 floors (3800 had the height of the blocks round them), 140 halls get 7.5-9 m, and mapped shops get their shopfront (`W.real … let`).
- `W.plain(i)`: houses where detail/old.js makes carved balconies rare.
- Square: `arc`, `pale`, `frames`, `pavilion` are one body; `MOUND` between the two roads (cedars, cars), `IVY` wall; at Gotsiridze `LONG`, `CREAM` wall, stone wall on Eristavi Street.
- `kerb()` replaces free() for street trees: footpaths drawn on the pavement had kept the planes away.
- **Guessed**: floors of the 3800 houses one by one, colours of name boards, exact ends of the walls, cars on the mound, tree species at Khudadovi, all backs.
- **Not done**: Didube Pantheon, cobbled lanes of Lotkini, red and white crossings, pipes over the lanes. The two Didube towers are still unseen from the road.
