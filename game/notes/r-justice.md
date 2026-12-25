# Round the Public Service Hall and Dedaena Park (landmarks/dedaena.js)

From the open map: outlines of both car parks, rows of bays, gates, paths, splash pad, monument circle, playground, dog run, fitness bars, skatepark outline and its two round beds, bar pavilion, benches, 31 trees.
From street photographs (2018-2025): planes, hedge and wire panels between the embankment and the lane, the asphalt wedge with green posts and its two signs, the blue board, ring-headed masts, conifers left and right of the hall, flea market on the bridge side.
Guessed: everything inside the park that a map does not say, above all the ramps of the skatepark (no open photograph from inside was found), looks of bar, kiosks and monument, number of stalls and tables, most park trees, tables for ping-pong. Lettering on walls and board is our own.

How it works
- `clear` runs before anything is drawn: ground polygons, trees, false houses, aisles taken out of tileEdges.
- `deck(..., top)` = a ramp standing on another floor: floor() always counts it. Heights are handed over with +.12.
- `W.lots = [{x,z,a,s}]`: marked bays for cars.js. A café place may carry its own clip and height: `[x, z, a, clip, y]`.
- `W.noStrip(x, z)`: no green strip between carriageways there.
- cars.js: at most near x 4 cars are drawn in the middle shape, the rest in the far one; a full car park cost 1.2 M triangles before.
