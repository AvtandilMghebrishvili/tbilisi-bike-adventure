# Rustaveli Avenue, building by building (w-rustaveli)

- `real/rustaveli.json` -> `node tools/real.mjs` -> `site/data/real.json`: 33 houses with colour, height, kind and shopfront places. Colours and floors read off street photographs of 2017 and 2023-2024, shopfronts from the shop points of OpenStreetMap. It sorts after `centre.json`, so it wins.
- `site/js/landmarks/rustaveliplaces.js`: no. 12 (House of Communications, not in the map data at all: `COMM` is its outline), National Gallery, Galleria, the ribbed office house on Rose Square, hoarding of no. 30, book stalls, hotel flags, small bronze figures, and the street's walled beds, railings and benches.
- `plan()` lays beds and railings from `W.ave`, so `avenue()` must have run. It keeps off crossings, stops, bike docks, side streets, paths, steps, the Parliament's front, and any wall nearer than 4.2 m. Beds are published as `W.beds`; `street.js` keeps its bins and plants out of them.
- `Geo.panel` in narikala.js winds the cheeks of its openings the wrong way (they are culled from outside); `cheek()` here draws them again. Not changed there, because every place uses it.
- Guessed: sides and backs of all houses, what stands in Galleria's shop windows, plants in the beds, exact ends of each bed, book stall contents, the shape of the small figures, flags.
- Missing: statue of Tsereteli and Chavchavadze (-277, -483), busts of Dante (-60, -355) and Ninoshvili (-252, -579).
