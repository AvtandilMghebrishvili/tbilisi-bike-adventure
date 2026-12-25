# lm_narikala: Narikala, Kartlis Deda, Abanotubani, mosque, Leghvtakhevi bridges
- `landmarks/narikala.js` also exports the workshop used by `baths.js`: `Geo` (boxes, lathes, walls with real arched openings, colour + surface per vertex), `S` (0-15 = tex.wall layers, 16 rubble, 17 majolica, 18 plain, 19 glass, 20 enamel), `stone(tex)` one material for all of it, `piece({kind,x,z,y,r,see,group,far,make*})` near/far swap built in small slices, `early(kind, load)` pictures fetched inside 1.1 km, `fence(solids, line, r)`.
- Pictures: `python tools/lm_nari_tex.py`. Statue: `python tools/lm_nari_mother.py` (about 1 min; one distance-field sculpture meshed to 30k + 2k triangles, needs trimesh and scikit-image and tools/people_mh.py).
- Triangles near/far: fortress 54k/4.5k, statue 38k/2.4k, baths + Orbeliani + bridges 89k/7.2k (far is over the 5k budget), mosque 18k/2.1k.
- `baths.js` sets `e.own = 1` on the bridges it draws itself.
- **From photos and the map**: outlines of the bath houses and the mosque, the Orbeliani front (tile bands, great arch, corner turrets, turquoise side, red stepped roof), dome shapes and brick, mosque's octagonal minaret and brick/buff colours, fortress brick bands in rubble, the statue's pose and dress, steel walkways in the canyon.
- **Remembered or guessed**: exact run of parts of the curtain wall and the places and heights of the 11 towers, which battlements have fallen, details of St Nicholas (reliefs left out), mosque sides away from the street, the tile drawing (own pattern, not a copy), the sword and fold details of the statue, the back of every building, the size and rise of the white arch bridge.
## Asks
- landmarks.js: pass the eye to `update(t, eye)`; until then `watch(group)` hangs on `scene.onBeforeRender`.
- landmarks.js: solids are circles only; long walls need about one per metre. Segments would be cheaper.
- tools/lab.html still reads `tex.asphalt`, which textures.js no longer has, so tools/look.mjs fails.
- Trees: the plane trees on the bath square stand right before the Orbeliani front and hide much of it.
- detail/grand.js puts a drum and cone on every house of kind 6 that no landmark clears; a mosque or synagogue elsewhere would get a church dome.
