# grand
site/js/detail/grand.js: relief for kinds 2, 6, 7. Kit: tools/grand_ornament.py → tools/grand_sheet.py → tools/grand_kit.py (rerun in that order).
`?still`, the lab and node build at once; in play a tile is built in ~3 ms slices.
Shop holes copy the split in shops.js (`floor(l / 6.5)`, `l / n - .24`): change both together.

## Asks
- Shops/walls: painted shop glazing from grid.js shows beside the real shutters where the splits differ (44.7980,41.6978).
- Walls: painted pilasters and floor bands on kinds 2 and 7 double the real ones near the rider.
- Roofs: keep chimneys and tanks off corners that carry a turret (`h.gd.towers`).
