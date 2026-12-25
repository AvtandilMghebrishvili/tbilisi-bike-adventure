# z-ground: houses on their street, decks that meet
- `site/js/stand.js`: `stand(W)` (index() in world.js, before beds()) sets `B.y`: the ground floor meets the pavement of its main street front (two steps below the high end at most); up to two basement storeys show on the low side; a hill behind lifts it by up to a metre. `W.aprons` (by tile) = strips between pavement and front, laid level into the street beds by `aprons()` in roadline.js; houses whose kind is 8 are skipped.
- `settle(W)` in plaindecks.js (end of beds()): driven decks end on the street's height, kinks inside a deck are eased, low foot bridges over carriageways become paths, come down before the kerb, or stay above 4 m.
- bridges.js `flags()`: no railing where another lane runs at the pavement's edge.
- Checks: `LIST=8 node tools/houses_test.mjs`, `LIST=8 node tools/decks_test.mjs` (ALL=1 with Heroes' and Republic Square).
- Known: about 1580 houses still have over .8 m of land against a street front (mostly a block between two streets many metres apart); backs against a slope are not cut. No retaining walls are built.
