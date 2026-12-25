# Roofs: who draws what

`site/js/detail/roofs.js` draws the **whole roof of every house** in fine tiles from the real outline (surface, eaves, gutters, ridge caps, clutter): hipped or gabled by straight skeleton, or flat with felt and coping. It exports
- `owns(k)`: true when roofs.js draws the roof of kind k (all but 8 landmarks and 6 churches; grand.js roofs its churches).
- `roofLook(i)` → `{ s, c, pitched }` of building index i: `s` surface (1 tin, 2 clay tile, 3 felt, 4 asbestos sheet), `c` THREE.Color. The one truth for roof colours, near and far.
- `tile(id, group, out)` in one go, or `*slices(id, group, out)` in steps of about 1 ms.
- `class FarRoofs(scene, lip = .8)` with `lod(p, q)`: roofs, chimneys, lift houses, tanks, church cones for the whole city, instanced by 8×8 tiles. main.js already calls it. Hidden only where a *fine* tile stands (own flag), so it also covers loaded but coarse tiles.
- `labThings`: every prop side by side. `node tools/roofs_perf.mjs`: skeleton failures, ms and triangles per tile.

Plain roof triangles (`aI.x` 20–22) are taken out of the index of `out.mesh` once ours stand. Keep those numbers.

## Asks
1. **walls (buildings.js), stutter**: `detail` as a generator, main.js steps it already: `*detail(id, group, out) { for (const d of DETAIL) try { if (d.slices) yield* d.slices(id, group, out); else d.tile(id, group, out); } catch (e) { console.error('detail', d.name, e); } }` (and `yield*` or loop over it in `tile()` when `fine`). A dense roof tile is 4–8 ms of CPU on the build machine when done in one go.
2. **walls, coarse tiles**: plain pitched roofs in `shell()` are steeper (.54) than the real ones (.28–.5) and poke through FarRoofs 200–400 m away. Make them flat caps at `y + H` when FarRoofs is there.
3. **walls, far boxes**: drop the `+.8` on low pitched houses in `boxes()`, then main.js should make `new FarRoofs(scene, 0)`. Take the colour from `roofLook(i).c`.
4. Everyone who wipes a detail group: keep calling `userData.free()`.

## Roof colours, by eye from Commons photos taken at Narikala
Private houses: bare zinc 42 %, blue-grey 8, asbestos sheet 18, red-brown paint 15, brick red 5, crimson 3, clay tile 5, green and charcoal 4. Old town: zinc 36, red-brown 29, clay tile 13, brick red 7, crimson 4, charcoal 5, asbestos 6. Zinc sRGB about b4bcc0, red-brown 6b4a3c, slopes 15–27°, tile up to 30°.
