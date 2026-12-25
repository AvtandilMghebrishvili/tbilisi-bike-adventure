# lm_arena: stadium, station, circus, Heroes' memorial, university, sports palace

`site/js/landmarks/stadium.js` (Dinamo Arena, Sports Palace, university, and the building kit) and `station.js` (station, circus, memorial; imports the kit). Everything is made from numbers at run time: no model or picture files, nothing to download.

- **Kit** (exported from stadium.js, free for others): `Mk` (quads, boxes, prisms, turned shapes, `pan()` = wall with one opening, frame, trim), `stone(tex)` = one material for all (wall layers 0-15, paint, glass that lights up at night, lamps, seats, football field, paving, signs), `Spot` = far model always, near model built in slices (aim 2 ms; the longest single slice measured in node on the busy machine was about 40 ms) once the eye is within 1 km and shown inside 350 m. One draw call per place, plus plants.
- **Ground**: walking through `clear` also changes `W.H` once, straight after the land is read: a hollow for the stadium's field, level tracks and square at the station (the survey carried the building as a hump), flat top for the circus. It also adds lawns and trees for the university garden (`lawn()`, `trees()`).
- **True places**: the points in the task for Heroes' Square, circus and sports palace were off. From the map: memorial -1580, -2190; circus -1368, -2316; sports palace -1821, -2908 (metres).
- **From photos**: stadium's leaning blades, stepped underside, dark rim (n1); station's white shell roof, leaning parapet, stacked block, travertine end (n2, n3, n5, n6); lamps at the circus stairs.
- **Remembered or guessed**: stadium: arches behind the blades, seat pattern, running track, light galleries on the rim, scoreboards. Station: platform side, trains, hall over the tracks (outline is real). Circus: whole order of columns, portico, dome (outline is real). Memorial: ring heights and radii are from the map, ring faces, name plates, tip and granite wall are guessed. University: outline real, front guessed after the photos of its neighbour; courts guessed. Sports palace: outline real, rest remembered.

- **Sign texts** are invented; no real brands.
- **Triangles** far/near: stadium 4,772 / 118,842; station 2,688 / 57,226; circus 3,535 / 74,496; memorial 670 / 7,007; university 2,672 / 72,156; sports palace 1,010 / 19,712.

## Known weak spots
- Collision is circles in `solids`; nobody has ridden into it yet.
- Small humps of ground show inside the station's arcade; university garden is thin on trees (12 added).
- The circus stair side walls were lengthened down to the ground after a picture showed them ending in the air; the new state was not photographed.

## Asks
- main.js: `clear` here also changes land, lawns and trees while it is walked through, so it must stay before Ground, Buildings and Green. A proper hook would be cleaner.
- Station terrace: the drive (edge 25695) is not a bridge in the road data, so bikes pass under the terrace, not over it.
- University: the second building (96870, portico and dome in the photos) is still a generated house.
