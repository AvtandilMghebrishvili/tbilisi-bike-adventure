# speed: what is drawn, what is loaded

## Drawing less (js/cull.js)
- `cull.start(scene)` sits between three.js and the card (scene.onBeforeRender, shadowMap.render, renderBufferDirect). It knows which picture is being drawn: the main one or one of the four shadow rings of sky.js.
- `userData.rings` on an object or a group above it says in which rings it throws a shadow: bit 1 = nearest (15 m) … 8 = farthest. Street furniture, joinery and people: 3, cars: 7, walls, roofs, trees, land: all.
- `sorting(mesh)` / `sortAll(group)`: the triangles of a big merged mesh are put in order by 25 m cells and, inside a cell, by the size of the piece they belong to. Per frame only the cells in view, and in them only pieces larger than a pixel or so, are drawn: one draw plus one multi-draw per mesh. A group with `userData.sort = 1` gets its later children sorted too.
- `Pack`: things by the thousand (far houses, far roofs), kept by tile and big before small; every picture gets its own short list.
- `hidden(x0, z0, x1, z1, top)`: is this box behind the row of houses round the rider? From 90 m up it is always "no".
- `?nocull` switches all of it off; `game.scene.userData.cull.ref = true` draws everything for comparison.

## Loading (js/textures.js, js/unpack.js)
- `cover` is a promise that opens when the cover does (`document.body.dataset.mode`); `PATIENT` is true in `?still` and in the labs, where everything is awaited. Road surfaces, wall pictures, street kit, near-house pictures, cars and people wait for `cover`; `.ready` does not hold up the cover any more. Until the wall pictures are there the arrays hold each wall's plain colour and are then filled in place.
- Cars arrive two at a time, the ones seen most often first; traffic is made only of those that are there.
- `tools/pack_data.py` writes the fields of a file as columns of differences and deflates them; no bit is lost. `people.bin`, `car-*.bin`, `street-kit.bin` are such files: after `people_pack.py`, `cars_build.py`, `street_build.py` run e.g. `python3 tools/pack_data.py people car-leaf.glb street-kit.glb`. `… car-leaf.bin` gives the .glb back.
- `road-n.jpg`, `road-l.jpg` are 768 px a layer now (road_tex.py writes 1024).

## Measuring
`node tools/speed.mjs out scenes.json [quality] [WxH]`: calls and triangles per part, main picture and each ring. A scene with `"ref": 1` also saves `-a` (as played) and `-b` (nothing left out) of the same moment. `LIVE=1 LIST=40` measures megabytes at the cover and in the ride.

`node --max-old-space-size=6000 tools/count.mjs scenes.json mid` counts the same without a browser (all rings at once, mean and worst of 40 riding pictures; `LIST=30` the dearest parts). Budget while riding at mid: 450 calls, 2.2 M triangles.

## Wave 5
- cull.js `flock(mesh, key)`: instanced meshes of one kind from all tiles become one mesh, filled with the 25 m cells in view. Numbers must not change after they are handed in. It holds a mesh only while it is in the scene.
- landmarks.js: every module's static opaque meshes are sorted into cells by themselves. A geometry whose index is rewritten later needs `geometry.userData.own = 1`.
- main.js `adapt()` calls `spare(0..3)`: at low frame rates small far parts go first.
- `nearest()` and `free()` compare squares; loops over all houses or trees in `prepare` cost everybody start-up time, use `W.bFirst` / `W.tFirst`.

## Asks
1. **world.js** (3 MB off the first load): `import { unpack } from './unpack.js'` and in `load()` make it `const bin = async n => unpack((await inflate(await read('data/' + n, on))).buffer);`. It reads both kinds. Then `python3 tools/pack_data.py buildings roads ground trees` (5.14→3.68, 2.17→1.55, 1.24→0.76, 1.67→1.17 MB; checked bit for bit), after every build_world.py.
2. **bike.js, green.js, detail/grand.js, landmarks**: `new GLTFLoader().parseAsync(await packed('models/x.bin'), 'models/')` from unpack.js instead of loadAsync, then `python3 tools/pack_data.py x.glb`: bike 1.85→0.52, bike_rider 0.78→0.53, hands 0.50→0.40, tree-all 1.31→0.71, grand-kit 0.95→0.17, lm-nari-mother 0.52→0.30, lm-church-king 0.46→0.29, lm-free 0.29→0.16 MB.
3. **main.js / bike.js**: do not await `bike.ready` before the cover; load after `cover` (textures.js). Same for `animals.js` (1.8 MB). `data/above.webp` is 4.2 MB: quality 75 would do. `data/city.json` 0.94 MB deflates to 0.23.
4. **hills.js**: beyond 2.5 km a step of 8 cells instead of 4 would halve the biggest item left when flying.
5. **Landmarks**: `userData.rings = 3` on railings, lamps, statues' small parts; every mesh is drawn in all four rings otherwise.

## Numbers (900x506, an ordinary frame with its shadow rings; before -> now)
- mid, Rustaveli: 570 calls / 4.20 M triangles -> 411 / 2.08 M. Other rides 246-448 calls, 0.7-2.1 M. After 9 s of moving traffic there: 434 / 2.30 M. high, Rustaveli: 460 / 2.44 M; dusk at Freedom square 511 / 2.20 M.
- mid, flying at 420 m: 664 / 2.68 M (994 / 3.01 M before the last steps); at 2600 m 360 / 1.91 M. high at 420 m: 757 / 3.20 M.
- Loading: 72 MB before the cover -> 33.1 MB; 57 MB three seconds into the ride, 66 MB with everything round the rider.
## Not done
- Bright dots at kerbs (44.8009, 41.6941), dark slivers near 44.8076, 41.6907; painted glazing and pilasters doubling real parts (notes/grand.md); normal maps of walls kept at full size (shrinking bleeds between the four sheets and saves only 0.7 MB).
- Unread but kept: tex/{asphalt,paving,cobble}-*, {plaster,brick,stone,tiles,tin}-*, clouds, {grass,soil,bark,concrete}-n. tools/shops_rooms.py reads brick-d.jpg, the post lab paving-d and bark-d.
