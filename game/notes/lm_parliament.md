# lm_parliament
Parliament of Georgia and Palace of Youth (was mistaken for the First Gymnasium until wave 9), plus the poets before the real one (`lm-parl-poets`). `node tools/lm_parl_build.mjs [quick]` (needs only node) writes `site/models/lm-parl{,-far,-gym,-gym-far}.bin`; `tools/lm_parl_kit.mjs` is the mason's kit (walls with openings, arches, cornices, turned columns, corner-shade bake, packing). `site/js/landmarks/parliament.js` loads them, holds the one stone/glass/tin/water material, flags, fountains, planting, collision posts.
- Frame: x to the right for somebody on Rustaveli facing the front, z out of the front, y = 0 (446 m) at the top of the grey plinth. Same numbers `O`, `TH`, `Y0` in both files.
- Near model loads by itself within 1.15 km, is shown within 330 m (Gymnasium 260 m) of the walls; far model always there. The choice hangs on `scene.onBeforeRender` (chained).
- Texture layers come from `tex.wall`; block pattern, streaks, floodlight and curtains are in the shader.

## Seen in photos
15 arches, pier and storey proportions, plinth, stairs, gates, fountains, corbel table, gable with ribs and wreath, two flagstaffs, plain first bays and the giant order on the sides, white rusticated Gymnasium with arches below, steel planters.
## Remembered or guessed
Inner courts, cross house, windows of the older rear house and its columned front on Zhvania street, roofs, back of the Gymnasium, its middle gable, relief drawing in the attic, size, place and lettering of the 9 April stone, the poets' poses. Outline, gates and passages follow the map.
## Asks
- bike.js: `solids` is a list of circles only; walls as segments would be cheaper than the roughly 400 posts set here (every bike step loops over all of them).
- lab.html/shoot.mjs: models that load by themselves need one real pause after the first frame of a scene, otherwise stills show the far version.
- lab.html line 7 still calls `tex.asphalt.clone()`, but textures.js no longer loads asphalt, so `tools/look.mjs` stops with a TypeError: use `tex.asphalt || new T.Texture()` or the like.
