# q-outer: outer districts, landing, the rim
- **Landing** (`spot`, `housed`, `inLake` in main.js): scores places along nearby streets (distance, slope, walls by true outline, lakes, river, rim). `node tools/land_many.mjs 4000 5` tests the rule in seconds without a browser; `node tools/land_test.mjs 40 3` in the real game.
- **Rim**: `rim()` slows the bike over the last ~90 m, `flight()` springs back, both say so (`rimSay`). Past the rim hills.js carries the sharp picture on, sheared, then the coarse one with borrowed grain.
- **Yards**: `yards()` in detail/soviet.js puts drying lines, carpet bars, tables, benches, swings, slides, climbing frames, flower beds in front of kind 3 walls, in the same bags as the facades (no extra draw calls), solid through `out.posts`; `out.yard` lists them.
- **Yard trees**: `node tools/yard_trees.mjs` then `python3 tools/pack_data.py trees`, after every build_world.py (30,719 trees added).
- `node --check x.js` says nothing about ES modules here: copy to .mjs first.
