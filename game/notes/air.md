# air: the city from above
- **Light by height**: sky.js `air[4].w` = 0..1 (eye 60 to 760 m up) steepens the haze: clear to about 8 km, blue beyond. Shade gets up to 1.7 x hemisphere light by day. Cloud shadows .2 deep at most (`csm[5].x`).
- **Tone**: `uTone`, `uSat` in post.js: `k` = low flight (40 to 220 m), `far` = high flight (500 to 2000 m); low sun has its own gain.
- **False shadows**: land far down the light lay beyond the depth of the far shadow ring (dark slabs at the Tbilisi Sea). Rings now reach 3h + 1600 m deep; shader (`R` in csRing) and camera (`k.far`) must stay the same.
- **Colours**: roofs keep 80 to 90 % of their colour (roofs.js: near, far and farColor), flat roofs also light grey and white. Picture of the land: tools/look_above.py (raw pair in /home/user/assets/look).
- **Cost**: hills.js has a second grid (every 8 cells) beyond 2.5 km; cull.js drops crumbs of a tile above 60 m, street furniture shadows above 100 m; `userData.near = metres` on a mesh hides it farther off.
- **Opening view** (main.js): sun behind the camera at every hour, comes to rest at 2900 m.
- **Covers**: `tools/hero.mjs out wide peace`, `tools/hero.mjs out tall air3`; views may have `fly`.
## Asks
- slopes: hole with sky in it on the road at Metekhi bridge / Gorgasali Square (x 647, z 373). Land stands .15 to 1.4 m above three short ramps there (edges of 18.7, 25.5 and 36.9 m, class 4 and 5), openCut() cuts it, and the boxes are wider than the decks. Grade the land down to the ramps (tools/slopes_grade.py).
