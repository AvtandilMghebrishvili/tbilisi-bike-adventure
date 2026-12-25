# y-radisson: Republic Square round the hotel
Built in `landmarks/radisson.js` (id `radissonyard`): land levels (FIX), forecourt, car bays, troughs, terrace and sunshades, garage mouth under the square, two small stair flights, lower street walls and fence, service drive, park and trees.
- `EDGE` = height of the mouth's roof; `rosesquare.js` takes it for the wide stairs.
- `LIVE` walls: street and square lie above each other, so `update()` switches walls by the rider's height.
- `e.bare` on the road under the square: `bridges.js` hangs no ledges there.
- Shared edits: `index.js`, `rosesquare.js` (old mouth front removed, stairs and planters), `iveria.js` (crown, lettering), `rustaveliplaces.js` (office block colours), `bridges.js` (ledges).
Guesses: levels of forecourt and roof, number of steps, containers, places of troughs, sunshades and trees, slope of the tower's crown, extent of the park. The banner over the mouth has no text on purpose.
Left: 490-560 calls in the riding stills (budget 450), `count.mjs` not run; land shows as a paved wedge at the inner corner of the mouth; glass tower unchanged; office block and telegraph house only recoloured.
