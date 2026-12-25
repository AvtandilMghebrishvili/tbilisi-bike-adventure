# game: how to plug into main.js

- **Slices.** `tile()` in ground/buildings/detail/green/street may be a generator (`*tile(){ … yield; … return out }`): main.js steps it inside its frame budget. A plain function also works, but then it must stay under ~6 ms by itself.
- **Memory.** When a tile goes, main.js disposes every non-instanced mesh geometry and every InstancedMesh in its group. A geometry shared between tiles in a plain Mesh: set `geometry.userData.shared = true`. Extra per-tile textures or materials: put `object.userData.free = () => {…}` on the mesh.
- **Docks.** `W.docks` (after `World.index()`) = `[{x,z,y,a,side,e,s,n,real}]`, kerbside points along real streets; `site/js/docks.js` puts rows of `dock()` from bike.js there and makes them solid.
- **Mounting.** Optional `bike.mount(t)`: 0 = rider stands beside the bike, 1 = seated. There is no fallback animation without it.
- **Per frame**, when present: `x.update(dt, t, eye, me)` for cars; `people.update(dt, eye, me)`; `sound.update(dt, s)` with `s.scene` = `{ cars, people, river, area, h, hour, rain, eye }`; `post.render(scene, cam, over, info)`, `post.quality(level)` with level low|mid|high|max.
- `window.game` (st, bike, fly, cam, scene, tiles, queue, land, hour, frame …) stays for the tools.

- **Haze.** main.js sets `scene.fog.density` and thins it with height: .000075 at 150 m down to .000022 above 1450 m.
- **Cover.** `node tools/hero.mjs outDir wide|tall agma2`, then save as `site/cover.jpg` / `site/cover-tall.jpg` (needs a new shot when the look changes).
- **Tests.** `tools/flow.mjs outDir desk|phone`, `tools/finds.mjs`, `tools/stream.mjs`, `tools/credits.mjs --check`.

## Asks
- landmarks: all 18 modules in `site/js/landmarks/` are still empty. The stand-in Parliament in landmarks.js (`put('parliament', ...)`) hangs over Zakaria Chichinadze street as a plain box.
- everybody: the first load is 72 MB against 45. Largest: road-l/n.jpg 8, cars 8, walls 6, people 5, buildings.bin 5, above.webp 3.7.
- textures: drop asphalt-n, paving-n, cobble-d, cobble-n, grass-d, clouds (see road.md, light.md), after a search for readers.
- grand, old: single slices of 20-27 ms were measured in `?still`, where they build at once.
- blocks: list yard walls, kiosks and porches in `segs`, otherwise the bike rides through them.
