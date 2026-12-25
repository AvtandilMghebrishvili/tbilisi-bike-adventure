# r-north: the north of the city, and the ground between houses everywhere

- `real/north.json`: 526 houses walked with street photographs of 2023-26 (Didube, Aghmashenebeli Alley, Mirian Mepe, Beliashvili, Parnavaz Mepe, Gelovani, right bank, Guramishvili, Khizanishvili, Vekua, Mukhiani, Temka, Gmirta). Entries point at the middle of the footprint; floors are counted, height = floors x 3 m or read against a known neighbour.
- `ground.js`, `yards()`: what the mask of a tile gets where the map is silent, painted before the map's own lawns and squares. Blocks: lawn 20 m wide, a strip of asphalt at the wall, a drive along the longest side, places for cars in broken bands by service roads. Old and grand houses: hard court. Sheds, showrooms: forecourt. Private houses: garden. Big roads outside the centre: green verge. Kind 6 of the map (bare) and paths still win. To keep a place bare or paved, lay a ground polygon there as before (`W.tileGround`).
- `ground.js`, `medians(id)`: samples `[x, z, half width, dx, dz, metres to a junction]` of the strip between two parallel carriageways, cached by tile. The strip is cut out of the asphalt, gets a kerb on both sides and lawn (green and blue together in the mask = lawn that also beats paving). Chavchavadze Avenue and Rustaveli are left out. `green.js` plants clipped shrubs (`shrub`) and grass there, and grass and bushes round the blocks.
- `landmarks/northplaces.js`: railings with a key pattern round metro Akhmeteli, concrete balustrade on the right bank at Vashlijvari, low concrete wall along Vekua Street. Runs break at crossings, stops, junctions, paths.

Guessed: which side of a block has the drive (the longest wall), exact ends of railings and wall, height of the wall (.74 m), shrubs every 12 m, balustrade between the places seen.
Not there: petrol stations are drawn as low sheds, not canopies; towers built after the map's survey are missing (for example red and white, about 11 floors, 44.7683,41.7890).

## Asks
- buildings: a kind for petrol stations (canopy on posts). There are more than twenty on these streets.
- world data: a list of added houses (footprint, floors, colour) beside `real/*.json`, for towers newer than the map.

## Open
- Over budget: right bank at 44.77539,41.75210 looking at the river (heading .80): 611 calls, 2.15 M triangles at mid. Not known how much was there before; the other 11 views taken last are at 320-445 calls.
- Not measured: time of `tile()` with `yards()` and `medians()`, first load, night. Not ridden: railings, balustrade and wall as obstacles.
