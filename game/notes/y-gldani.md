# y-gldani: the microdistricts of Gldani, Sarajishvili and Guramishvili squares
`site/js/landmarks/gldaniyards.js` with `gldanidata.js` (house numbers of the map as it stands before `newer()`; ignored with a warning if the number of houses changes). Reworked in `gldani.js`: City Mall, porch of Okros Nali, the second house over Vekua Street (`O.over`, OSM way 187776659).
Real: storeys of the slabs, garages, playgrounds, pitches, outlines (OSM); look of yards, median, square, mall (street photographs 2023-25, only looked at).
Estimated: which walls carry hung extensions and how tall, colours, pieces on a playground, single trees and parked cars, hedge pattern on Guramishvili Avenue, kiosks at Sarajishvili, columns and floor height of the second house.
`W.bayCars` is chained: yard cars are kept by tile. `cull.js` (main picture, rider near the ground): a mesh over 1.3 km away that would be under some 2.5 fine pixels high is not drawn; that took most calls off Khizanishvili Street.
