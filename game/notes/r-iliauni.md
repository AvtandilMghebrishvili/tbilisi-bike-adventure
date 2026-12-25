# Ilia State University, Giorgi Tsereteli Exit, the Tamarashvili corner (r-iliauni)
`site/js/landmarks/iliauni.js` (two Sites: campus + towers + wall, and the block Tamarashvili 11) and `real/vake-uni.json` (14 houses).
- **Slope**: `relief()` runs once from `clear`, before trees and ground are drawn. The exit falls evenly 494.5 -> 490.5 m from Chavchavadze to Tamarashvili (the survey had a hump half way). Houses and bus stops in the box x -4650..-4320, z -2280..-1980 are put on the new land.
- **Wall**: foot line from the open map, height `TALL` (1.7 -> 4.1 m along it), coping in steps along Tamarashvili. The earth behind it is a surface of its own, because the 10 m grid cannot hold it: `W.bank(x, z)` is its height above `W.h`; green.js adds it for trees.
- **Trees**: `planting()` rewrites `W.t` in the area. Kinds from 32 up name the species directly (`k - 32` in green.js).
- **Murals**: own paintings on a canvas (`murals()`), not copies of the real ones. Advertisements are invented.
- **Shadows**: near, the far shape throws the shadow (`shade`, not drawn); the fine mesh in all shadow passes cost over half a million triangles.
- **From photographs** (2017-2024): storeys, colours, fences, steps, entrances, shops or none. **From the map**: outlines, wall line. **Guessed**: metre heights, wall height to about half a metre, backs of buildings, exact window counts, order of shops in Tamarashvili 11, exact places of trees; T is ochre here, in some sunny photos it looks yellow.
- **Asks**: calls in this area are above 450 at some points even with this module hidden (505 at the Tamarashvili corner).
