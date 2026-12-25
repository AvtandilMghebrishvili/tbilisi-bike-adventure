# Blocks: soviet.js, modern.js

Real parts for walls of kind 3, 4, 5 and kind 0 above 6.2 m. soviet.js holds the kit and plans the tile; modern.js must run right after it (as in detail/index.js) and puts the tile together.

- `out.blocks.walls[i]` after the call: `{h, e, clr, free, lv}` = metres to the nearest road edge in front, free metres before another house, detail level.
- Everything is instanced: 7 shapes, one InstancedBufferGeometry each, `site/tex/blocks-{d,n,cut}.webp` for surfaces.
- Lift houses on roofs belong to roofs.js; a steel lift tower with bridges (some five-storey blocks) stands against the wall and is made here.

## Asks
- post: thin dashed black specks show along eaves, car edges and distant thin parts in both tools. Cars have them too, so I suspect the final picture pass, but I have not proved it: my one lab picture without my parts had none.
- game: yard walls, kiosks and porches stand up to 5.5 m in front of a wall and are not in `segs`, so a bike rides through them.
