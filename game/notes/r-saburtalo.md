# Saburtalo streets (r-saburtalo)
- `real/saburtalo.json`: about 350 houses. ~190 read off street photographs one by one, the university, telecentre, GTU, library and clinics set from map data and what stands beside them, the rest (why: "photo, colour measured") coloured by a median over the photographs. Houses other files already hold are left to them. Five-storey blocks on the main streets are 17.5 m, not 15.
- `site/js/landmarks/saburtaloplaces.js` + `site/data/saburtalo.json` (19 kB gzipped, fetched only when the eye is over Saburtalo): 1400 runs, 57 km of fences, garden walls, retaining walls and hedges from OpenStreetMap, built in 160 m tiles as you come near, all of them solid. A run is `[kind, height dm, x, z, dx, dz …]` in decimetres. Kinds: b bars, m mesh, t tin or boards, c concrete, k brick, r retaining (height from the ground on both sides), j road block, h hedge, p Medical University fence, x crossed kerb rail. Roads, paths and houses are already cut out of the lines.
- Bars are one flat see-through sheet; the shader widens them with distance, so there is no flicker. It is a transparent material, so its alpha is free.
- Medical University: iron fence with black pillars and gilt balls, flags (made-up colours, no real country meant), crossed rails on the kerb, conifers.
- Tamarashvili below Vazha-Pshavela: cut rock behind a low wall, laid over the survey 9.5 m nearer to the street than the map has it, because the 10 m relief starts climbing on the pavement.
- City Mall: glass front, grey frame, tower with a blank red screen. No name, no logo. Its three generated bodies are dropped in the json.
- University tall house (Maghlivi): ribs and domed stair caps on the generated slab. No photograph was found: guessed.
## Asks
- Relief: Tamarashvili 41.7160-41.7175 should keep the pavement flat up to x = -4612 and climb from there to about +15 m.
- `trees()` in stadium.js drops `W.t.s`; the module here keeps it by copying the list itself.
