# look: the frame as a whole
- **Cockpit** (`cockpit()` in main.js): bars at (0, -.605, -.665) from the eye; the dash starts at about 80 % of the picture height, hands span ~55 % of the width. Upright screens push the bars away (`far`) until both hands fit.
- **Swoop** (`dive()`): over the place first, then down, banked and with a wider view; `walled()` lifts the path off roofs. `info.swoop` lengthens the motion blur in post.js.
- **Head**: `bob`, `sway` in `view()`, off with prefers-reduced-motion. View angle grows with speed (67 to 79 degrees). Blur = 15 ms shutter.
- **Light by height**: `Sky.tint()` makes far air bluer above 60 m; `uTone` in post.js = colour gain + contrast (`.w`, pivot .14), stronger with height, only by day.
- **Shade**: `can` in HOURS (.72 by day) = how dark deep streets get; the .74 in sky.js = how blue shade is; vignette .1 in post.js.
- **above.webp / outer.webp**: after `land_above.py`, run `python3 tools/look_above.py rawDir` with its two results named above0.webp, outer0.webp. The untouched pair lies in /home/user/assets/look.
- **River from the air** (beyond 150 m, full at 1100 m) is pulled to dark blue-green by `river()` in main.js, after whatever colour water.js gives; near water is untouched. If the muddy tone is wanted from the air too, drop that wrapper.
- **Broken pixels**: sky.js guarded the colour but computed the alpha (share of direct light) from the same broken sum, so NaN reached post.js. Now both are guarded in `opaque_fragment`, colours are capped at 80, and every pass of post.js that reads the city drops a broken point (`good()`). Own ShaderMaterials do not pass through that chunk.
- **Dark dashes on streets and roof edges** came from the near/far chessboard in the half-size depth; flat surfaces now use the middle depth. Railings no longer darken the ground a metre behind them.
## Asks
- shops: at `low` (no MSAA) light dashes run along the bevels of shop beams (44.7985, 41.6905, a .8): two surfaces at the same depth there.
- cover: `site/cover.jpg`, `cover-tall.jpg` show the old look; new shots with tools/hero.mjs.
