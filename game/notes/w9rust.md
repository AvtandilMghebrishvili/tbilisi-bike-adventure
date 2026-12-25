# w9rust: First Classical Gymnasium, lanes off Rustaveli, garage road (wave 9)
- `landmarks/w9rust.js`: Gymnasium, Rustaveli 10 (OSM way 25699483), local frame G (door level 436.6, z to the avenue). Generated house 114644 is cleared, annex 114643 stays. `OUT` = outline with the kind of each wall; `front` draws a wall in bays, windows below the ground are left out.
- Court: `level` by hand in `clear` (terrace -1.6, pavement -3.28 below the door); steps `ST`, decks at the end of `build`. Do not touch local x < -17, z > 41: stairs of the underpass.
- Poets Ilia and Akaki: `poets()` in `tools/lm_parl_build.mjs` -> `lm-parl-poets{,-far}.bin`, shown by `parliament.js` (third entry of `parts`). `lm-parl-gym` is the Palace of Youth.
- Parliament: `LV` = ground at the stone of 9 April; the front stairs have 54 steps down to it.
- `carpark()` in w9rust.js takes the dunes off the square by the Radisson; `lines()` paints the edge lines of the garage road; `garageRoad()` in mended.js lets edge 38874 lie on the ground.
- Even lanes: ten entries at the end of RELIEF in world.js, made from each lane's own smoothed height. The jag "by the Conservatoire" is lane 38700 and its yard; Griboedov Street (38697/38698) itself lies at (-787,-993) and was smooth.
- Guessed: back of the building, colours of the roofs, windows of the inner sides, trees in the court, lines and kerbs in the garage road (no street photograph shows it).
