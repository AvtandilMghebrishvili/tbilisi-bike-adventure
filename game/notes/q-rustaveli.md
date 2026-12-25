# q-rustaveli: Rustaveli Avenue and Kostava Street
`site/js/avenue.js`: `avenue()` (main.js, after `prepare()`) plants the rows of planes (tree kind 3, own size in `W.t.s`), lays paving 46 m to both sides (ground kind 3, only in `W.tileGround`, not on the map), lawns, the asphalt yard at the Iveria (ground kind 9), levels Kostava Street, marks `edge.park` for kerb parking; `pits(scene)` draws the planting pits. `W.ave` = the avenue's edges.
- ground.js: near pieces overlap by 3 cm; this removed the white dots on roads in the views checked. `W.tileTurn` turns the paving far from kerbs in line with the avenue.
- No planes in front of the Parliament: the photos show none.
- Guessed: lawns and trees in the yard north-west of the Parliament and on the empty plot after it.
## Asks
- Riding at mid is still over budget in places: Gymnasium 580 calls / 2.83 M triangles, Iveria 488 / 2.05 M, Theatre 504 / 2.26 M.
