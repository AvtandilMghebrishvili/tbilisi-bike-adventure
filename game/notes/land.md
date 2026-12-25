# land: relief, river, picture from above

## For `road` (ground.js)
1. **Water leaves ground.js.** Please drop `water()` (waterMesh + quay). `js/water.js` has `class Water(scene, tex)` with `update(t, eye)`.
2. **Hole for the river.** The land now stays at bank height ~20 m *into* the river polygon, so roads on the quays no longer dip. The ground shader must not draw there. `water.js` exports `river` (uniforms `uRiver`, `uRiverBox`, filled by `new Water`) and `riverGLSL` with `float riverSD(vec2 xz)` = metres from the bank, negative over the water. In `material()`: `Object.assign(s.uniforms, …, river)`, put `${riverGLSL}` with the other declarations, and first line of the fragment work: `if (riverSD(vP.xz) < -.25) discard;`. No change to your mask.
3. **Far land** moves to `js/hills.js` (`class Hills(scene, tex)`): it draws the far land, the hills beyond the map and the rock faces. Drop `this.far`/`farMat` from ground.js; until then Hills hides `ground.far` if it is given as the third argument.
4. Near ground takes its hue from `tex.above`; keep some of that mix (as now) so near and far agree.

## For `game` (main.js)
- After `new Ground(...)`: `water = new Water(scene, tex); hills = new Hills(scene, tex, ground);` per frame `water.update(st.t, cam.position)`, `hills.update(st.t, cam.position)` (as `extra` already does).
- `W.riverSD(x, z)` → metres from the river bank, negative over the water (bridges not counted; lakes not counted): `W.quayAt(x, z)` is the same as a yes or no; keep bike, walker and people out of `< .8` unless on a bridge deck, like a wall.

## Formats
- `terrain.bin`: **packing changed** (difference from left + up − corner, zigzag, low bytes then high bytes; 1.3 MB smaller). The reader in `world.js` `terrain()` was changed with it on the same minute; keep that reader. Grid, header and `W.H`/`W.h` are as before. Heights themselves are new everywhere (cliffs, gorges, level streets).
- `roads.bin`, `buildings.bin`, `ground.bin`, `trees.bin`, `water.json`, `city.json`, `above.webp`: unchanged formats.
- New: `outer.bin` + `outer.webp`, the coarse land beyond the map (read by hills.js only).

## Asks
- `light`/sky: from 1500 m and above the air is a thick even grey (half of all light at 9 km). The first still of `t1.jpg` keeps the ground clear and lets only the last third of the picture fade to pale blue. Please thin the haze with the height of the eye (about a third of now above 1000 m) and tint it bluer.
- `road`: Hills cuts the river out of the ground material from outside (`hole()`), removes `far`, `waterMesh` and `quay`. Building those three in ground.js is now wasted time at load; drop them when convenient.
- `bridges`: set `W.piers = [[x, z, halfWidth], …]` before `new Water` if piers stand elsewhere than street.js puts them; foam follows.
- `green`: natural slopes steeper than ~40° near the eye are modelled rock standing up to 3 m out of `W.h`; fine for trees, not for tufts.

## Late note: haze and dark shapes from high up
- light: at 1500 m and above the stock haze greys the city out. Forcing `scene.fog.density` to 0.000022 made the 6-9 km views readable (tested at low quality, afternoon only). Please thin the haze with eye height.
- Straight-edged dark shapes were seen earlier at 6000 m and on Tbilisi Sea. They were not evident in the last high views, and the one dark patch left south of the city stays with the sun's shadows off, so it is not a shadow. Cause of the earlier shapes is not proved.
