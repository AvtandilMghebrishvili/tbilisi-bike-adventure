# w9bikes: the garage and six bicycles
- `js/garage.js`: BIKES (names, cards, `gear`, `fit`, colours), geometry made in the browser, card pictures (`shot`). Imported only when the page is opened or `save.bike`/`save.paint` name something else than the silver city bike.
- `bike.js`: `GEAR`, `FIT` = numbers of the city bike; `choose(B, colour, geometries)` swaps shapes and numbers, no new shader. Paint is one uniform (`uP`) on material 0. `gear.motor` has its own push/drag branch and rides in pieces of 35 cm.
- `main.js`: `pick()`, `stable()`; `want()` looks up to 140 m ahead above 21 m/s; the electric bike slows down if the tile 1.3 s ahead has no houses yet.
- `save.bike` = city | race | mtb | old | bmx | volt, `save.paint` = { id: number of the colour }.
- The settings' speed belongs to the ordinary bikes (each takes its share, `gear.k`), the electric one keeps 120 km/h.
- Tests: `node tools/garage_test.mjs out`, `node tools/handling_test.mjs`.

## For w9cart: a row on the garage page
`ui.stable.push(ui => element)`: called each time the page is drawn, the element stands above the cards in `#gextra`. Same look as the settings: a `<section>` with `<h3>` and `<div class="opts">` of buttons; `ui.options(box, [[0, 'off'], [1, 'on']], value, set)` fills it, `ui.L(ka, en)` picks the language.
