# x-expo: Expo Georgia, Eliava market, Agladze Street
File: `site/js/landmarks/expo.js`. "The park above the market" in the owner's words is the park of the exhibition ground itself (OSM: two leisure=park areas between the halls, Tsereteli Avenue 118).
- `PAV`: one line a hall (outline in `HALL`, height, style, relief or mosaic, name). `trade()` turns the map's houses of the market and of Agladze Street without storeys or a photograph (`W.real`) into sheds and sets shop fronts wherever a lane or yard lies before a wall; `front()` draws six kinds.
- Hooks for others: `W.noFence(x, z)` (plots.js), `W.noReeds(x, z)` (green.js), `edge.full` = share of the kerb taken by parked cars and `W.lots[].k` = car model (cars.js).
**From photographs or map**: outlines, portal with ivy, post fence, blue Hall 11, trees, pool, ground plan, long low trade street with vans.
**Guessed**: faces, heights, reliefs and mosaics of all halls but 11 (no photograph from inside could be opened), statues, fountains, lamps, what each stall sells, place of the two market portals.
