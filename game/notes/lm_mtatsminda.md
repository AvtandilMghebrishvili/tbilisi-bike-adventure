# Mount Mtatsminda (site/js/landmarks/mtatsminda.js)
All of it is code, no downloads (0 MB): one material for everything, one small geometry builder (class `B`), one function per building that makes both the far and the near version.
Metres (x, z) and floor heights: TV tower mast (-1350,-260); ferris wheel (-1697,-233); upper funicular station facade about (-1222,-167), floor 727.8; track down to the lower station (-804,-214); middle station about (-1030,-188); Mamadaviti church (-1047,-271), yard 586, with the Pantheon round it; carousel (-1378,-40), wishing tree (-1462,-146), pavilions (-1300,-189) and (-1214,-111).
## How it works
- `clear` is an iterator: landmarks.js walks it right after the city data is indexed, and at that moment `grade()` levels `W.H` (station terrace, church yard, wheel, pavilion) and moves trees off the track. If landmarks.js ever reads `clear` later than the ground is made, terraces will sink.
- The terrace carries the bike through one pseudo bridge edge put into `W.tileEdges` / `W.nodeEdges`. Walls stop the bike by rows of circles.
- `lod()`: far version always there; near version is built one part per frame when the eye is within the site's radius + 260 m; `?still` and the lab build at once.
- Thin steel (layers STEEL and WHEEL) is widened in the vertex shader to about one pixel and faded towards the haze by the same factor, so it should not shimmer. Dark rails are not (they turned white).
- Night: running light on the tower mast and legs, wheel lights, floodlit facades.
## Triangles far / near
tower 2816 / 28518; wheel base 84 / 1172 plus rim and 36 instanced cabins (not counted); upper station 5162 / 76740; church and Pantheon 1388 / 39474; lower station 1618 / 12598; track five pieces of 290-400 / 6600-9300; park 1040 / 36600. One draw per piece (wheel 3, carousel 2).
## Seen / guessed
- Seen in photos: tower with its storeys and colours, upper station front, church from below, track and viaduct.
- From map data: outlines, places and heights.
- Guessed or remembered: order of storeys and roof belvedere of the upper station; look of the lower and middle stations; cars' design and colour; which way the wheel faces and its legs; exact spots of pavilions and carousel; the graves and busts; the bell tower's details; machine house at the tower's foot.
## Weak
- Building parts takes up to 36 ms on the shared test machine (contract asks about 6 ms); not measured on a laptop. Splitting the first track piece and the park would help.
- At night with low quality the big windows of the upper station show broken frame patterns.
- Below the Pantheon the path climbs steeply over rock (terrain and street data, not models).
- The grotto with Griboedov's grave was turned to face the valley and has not been looked at since.
- Not tested: frame rate, shimmer in motion, riding along the walls, tools/flow.mjs, tools/finds.mjs.
## Asks
- finds.js: the find `wheel` sits at the old place (-1537,-200), radius 120; the wheel now stands at (-1697,-233). Please move it.
- landmarks.js: the stand-in wheel's turning rim object is still updated; harmless, can go.
- lab.html: uses `tex.asphalt`, which textures.js no longer loads, so every lab run fails at line 7. `(tex.asphalt||new T.Texture())` cures it.
