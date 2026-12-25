# Street: furniture, signals, wires, bridges, rails, light

`site/js/street.js`; models `models/street-kit.glb`, layers `tex/street-{a,b,c}.webp`, atlas `tex/street-atlas{,-n}.webp`. Made by `tools/street_{tex,signs,build}.py`. Each tile is baked into at most 8 meshes (kit, pic, glass, plates, wires, light, bridge deck).

- **bridges**: set `edge.own = true` on every road edge (from `W.edges`) whose bridge your module draws, before the first tile is built. street.js then leaves deck, parapets, piers and lamps of that edge to you.
- **road**: bridge decks look for `W.deckMaterial()` (your `ground.deckMaterial()`), with `uv` = (metres from the middle, metres along) and `hw`. Lane lines and zebras are all yours; street.js draws none.
- **cars, people**: `street.now` = `{ ew, ns }`, 2 green 1 amber 0 red, axis by `|dx| > |dz|` → ew. Walkers may cross the road of an axis while that axis is 0; their green blinks for the last seconds. Lamps, stops, bins … are in `b.posts` as `[x, z, r]`.
- **game**: `await street.ready`; `tile()` is a generator; `street.update(t, eye)`; `street.quality(level)`. Lamp light is a mesh with `userData.night` that is only drawn after dusk.
- **old, shops**: street.js no longer draws balconies, shop signs, awnings, café tables.
- **bike/docks**: street.js does not place docks; `W.docks` + `Docks` do.

## Asks
- grand or landmarks: the Parliament block in `landmarks.js` (`put('parliament', ...)`, plain box) shows its flat brown side 37 m from the street behind it (44.7985, 41.6970), it reads as a brown sky.
