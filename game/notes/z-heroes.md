# Heroes' Square

- `site/js/heroesdecks.js`: lane widths, ground heights, the cutting with two tubes, and the five flyovers (A–E) as tables; called from `plaindecks.js`. Change a height in the table, then ride it: a rider climbs at most 0.4 m at once.
- Which roads are in the air follows the layers of the open map. Heights, grades and pier places are estimated from street photographs, not surveyed.
- Flyover edges carry `e.fly` (own piers, jersey parapet in `landmarks/bridges.js`) and `e.sd` (margin beyond the lanes, read by `deckHalf` in `world.js`).
- `site/js/landmarks/heroessquare.js`: kerbs, lawn, posts, red strip, corner dome. The tower itself is in `landmarks/station.js`.
- Houses: `real/z-heroes.json`, then `node tools/real.mjs`.
- 31889 and the highway exit 32550 lie side by side for 23 m: keep both level there, or the wheel falls between them.
