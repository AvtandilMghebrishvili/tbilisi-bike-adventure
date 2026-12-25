# lm_icons: Chronicle of Georgia and the modern landmarks
`site/js/landmarks/chronicle.js` (Chronicle + shared tools `Mk`, `skin`, `Site`, `clearing`, `away`) and `modernicons.js` (bank, skybridge, victory, memorial, wedding).
Rebuild reliefs: `/home/user/assets/v/bin/python tools/lm_chron_relief.py`, then `node tools/lm_chron_mesh.mjs`.

- `Site` is a T.LOD: light version always there, rich one made in an idle moment when the eye is within 900 m (Chronicle 1200 m), shown inside 350-420 m. All rich models except the reliefs are code, nothing to download.
- `clear` is an iterable, not an array: when main.js walks it, it also moves W.t trees off the building sites. `ID` lists are building numbers in buildings.bin: **if buildings.bin is rebuilt, check them**. Heights follow W.h, so new terrain is fine.
- Places found in the data, different from the first guesses: bank 44.7710, 41.7357 (footprint and floor heights of all five blocks); Wedding Palace 44.82782, 41.68502 (organic outline on its hill); Vake memorial 44.75154, 41.7082; old id `memorial` is the Shota Rustaveli Memorial on the Khudadov hill.

## Real, remembered, guessed
- Chronicle: the 16 pillars, their closed cross-shaped ring and podium outline are from the data, the joined heads from the photos. Figures are composed freely, not copies of the real panels. Height 33 m.
- Bank: size, position, height of every block real; window rhythm remembered.
- Skybridge: three towers 74686, 74685, 77507 are my best reading of the slope, **not confirmed**; the levels and lattice of the bridges are guessed.
- Vake: stairs, cascade and pool follow the mapped paths; the statue's pose (wreath raised in both hands) is remembered loosely.
- Rustaveli memorial: only place and round base are real, the form is invented.
- Wedding Palace: outline real, the inner volumes and tower simplified from memory.

## Asks
- main: bikes cannot climb the podium, stairs or bridges (blocked by circles); walking on them needs a floor hook for landmarks.
- finds.js / places.js: may use the new PLACES ids `bank`, `skybridge`, `victory`, `wedding`.

Credits: reliefs, statues and buildings are own work, so `credits/lm_icons.json` is empty (the check wants a url for every entry). Footprints come from the city data and wall layers from tex.wall, both credited elsewhere.
Not seen in the city itself: the chapel and grapevine cross beside the Chronicle, only in the software preview.
