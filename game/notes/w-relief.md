# w-relief: corrections of the land
`RELIEF` + `mend()` in `world.js` run once on the height grid while it is read, before roads and houses, so every reader sees the same land. One patch: `ring` = border, inside it the land is a skin stretched from the border; `pads` = [corners, height or three points]; `lines` = [x, z, height] held along a line. Later pads win. Metres, heights above sea.
`landmarks/reliefplaces.js`: yard of the television tower (asphalt, kerbs, fence, gate, bays, lamps) and Tamarashvili Street (stone wall, parapet, white fence, hoarding, office on one leg, filling station, trees in the middle). `real/relief.json`: houses of the tower and the social centre at Tamarashvili 13.
## Guessed
- Crest of the two rock walls on Tamarashvili (about 25 m above the road, read from panoramas, good to a few metres).
- Tower yard: bays, beds, gate, hut and lamps; the map gives fence, hedges, road and houses.
- Social centre at Tamarashvili 13: two storeys; no photograph shows it, it only is not seen above the trees.
- Vake Park: round square at 474.7-475.2, road across the axis at 536.6.
- Hotel Sheraton Metekhi and the blocks at the west end of Chavchavadze: hump taken out by the land around, not measured.
