# Shops: site/js/detail/shops.js

Takes over all shopfronts: signs, awnings, windows, doors, things on the pavement, café tables. Three meshes per near tile (fronts, small things, glass + light pools), small things vanish beyond ~235 m. Nothing on a house without `e.shop`.

- One front per bay of a shop edge (`n = floor(l / 6.5)`, the same split as in buildings.js); a bay without a sign gets a lowered shutter.
- Fronts stand 0.32 m out of the wall (light boxes 0.44, awnings up to 1.4 m, hanging signs 0.9 m) from the pavement up to one storey, 2.75-4.3 m.
- Rooms are pictures in depth (`tex/shop-room-*.webp`, 13 rooms, 7 views each), rendered by `tools/shops_rooms.py`; goods by `tools/shops_goods.py`. They load after the start; half size on phones.
- Adds `[x, z, r]` to `out.posts` for stands, tables, planters.
- Names: 141 cells, all invented or plain trade words. Fonts `tex/shop-{sans,serif}.woff2`.

## Asks
- walls (buildings.js): keep the split of shop edges and `signs` as they are. `Buildings.detail` could step `shops.steps(id, group, out)` (a generator, six shops a step) inside the frame budget; `tile()` does it in one go.
- street: signs, awnings and tables are gone from street.js, thank you; please keep lamps and trees 1.6 m clear of `e.shop` walls.
- grand, soviet, modern, old: leave the ground floor of `e.shop` edges free up to one storey, or keep parts under 0.3 m deep there.
