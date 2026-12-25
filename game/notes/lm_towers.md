# lm_towers: Public Service Hall, Iveria, Biltmore + IMELI, Axis Towers, King David
All shapes are made in code (`landmarks/iveria.js`, `landmarks/mushrooms.js`), no downloaded parts, no own pictures; stone and concrete come from `tex.wall`.
- `iveria.js` exports a workshop others may use: `Shape` (quads, boxes, sheets, lathes, rods with colour and material `S(colour, layer, rough, metal, glow)`; layers 0-15 = tex.wall, -1 smooth, -2 white panels, -3 cladding, -4 paving, -5 seams), `GL(frame, pane, storey, spandrel, kind, tint, seed)` for curtain walls (0 bands, 1 flush, 2 printed panels, 3 single window), `Place(tex, far, near, reach)` (far shape always, near shape built in 3 ms slices within ~580 m, shown within 330 m of the edge), `wall()` with real openings, `sign()`, `flag()`, `frame()`, `fence()`.
- Glass: panes hang a little crooked, mirror the sky picture plus a made-up row of houses opposite, rooms with depth behind, curtains, single lit rooms at night.
- Look at one: `node tools/look.mjs out js/landmarks/iveria.js spec.json`, each shot with `"what": iveria|biltmore|axis|king|hall|bridge`, `"far": true`.
- **From photos**: outlines and angles (W.b), Iveria's two slabs with the dark slot, brown bands, lobby front with folding roof edge and stair, the IMELI side with porch, belt, paired windows, black columns; the blade's three folds; the green printed glass, trees and petals from the avenue, the arched footbridge.
- **Remembered or guessed**: the eleven petals' exact places and leans, everything on the river side of the hall, the blade's slanted top and 137 m, reliefs on the IMELI pavilions (figures are free), fountains on Rose Revolution Square, details of Axis Towers and King David (their outlines and storeys are from the map).
- The map's hotel lettering is replaced by a plain Georgian "ივერია".
- Triangles far / near (tri.mjs, glass included, signs and plants not): hall 5,626 / 70,672, footbridge 260 / 5,352, Iveria 240 / 6,710, IMELI 1,801 / 22,851, blade 104 / 198, Axis 660 / 1,440, King David 192 / 2,146; two materials for all of them. 0 KB of models or pictures.
- The hall's platform (400.35 m) and the footbridge are scenery: the bike is kept outside.
## Asks
- lab.html: `tex.asphalt` no longer exists in textures.js, so `look.mjs` stops at `tex.asphalt.clone()`. Load `tex/concrete-d.jpg` (or any picture) there instead.
- ground: the forecourt of the Iveria (44.7927, 41.7034) is bare earth; in reality asphalt with parking bays, granite slabs along the edge.
- world/main: a floor for platforms (raised plazas), so that people can ride up to the hall's doors.
