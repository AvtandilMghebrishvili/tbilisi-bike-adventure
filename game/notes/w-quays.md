# Embankments of the Mtkvari (w-quays)
`site/js/landmarks/quays.js`, both banks from Metekhi to the Hippodrome turn (world z -4300 … 560). No files; shapes and heights come from Mapillary street photographs of 2024-25 (looked at, never used as textures).
- **Bank line**: `bankLine()` in `water.js` gives points every ~6 m with the landward normal, wall top and kind. Only 'stone' banks beside an embankment road, and not under bridges, get the new parapet.
- **Parapet**: piers, footing, cast balusters, rail; ~180 m pieces shown within 160 m. `W.quayOwn` tells the shader in `water.js` to hide its plain parapet within 150 m of the camera.
- **Right bank roads** of class 1 become class 2 with `e.quay = 1`: kerbs and pavements, no motorway crash barriers (`street.js`).
- **Planes**: one row by the river every ~9 m, a second where the walk is wider than 11 m, one row on the landward side. Trees keep off carriageways, not off mapped footpaths (the footpath is the walk itself).
- **Lanterns** on every sixth pier (spacing guessed). **Retaining walls** where the hill rises behind the walk: 1.7-3.7 m, height follows the relief. Ivy on them through `green.put`.
- The slope under Rose Revolution square (`others()`) belongs to w-rose; underpass mouths to w-tunnel.
- **Houses**: `real/w-quays.json`; entries that say "not certain" were matched to the plan by position only.
- `green.put` needs world positions: it fades plants by distance from the eye. Put local lists in a group at -O (see `extra()` in `dedaena.js`).
