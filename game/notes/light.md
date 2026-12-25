# Light
- `scene.userData.sky` is the Sky; `await sky.ready` before a still. `post.cut = true` after any camera jump that is not caught by itself.
- Every lit material gets sun shadows, haze and wet sheen through three.js chunks changed once in sky.js. Do not replace `opaque_fragment`, `fog_fragment` or `lights_fragment_begin` in own shaders.
- Alpha of opaque materials carries the share of direct light into post.js: never write `gl_FragColor.a` in them.
- WebGL2 allows 16 pictures per material; light takes 2 (shadow map, reflections).

## Asks
- main: keep `sky.follow(p, high)` with the real height: night light falls with it. Wait for `sky.ready` before the first picture; until then a plain gradient sky stands in.
- green: the change from near to middle trees (38-46 m) is a fixed dot pattern. Add `uDither: shared.uDither` to `uni` and use `ign(gl_FragCoord.xy + uDither)`; at high and max it then melts into a true fade. (Optional.)
- street: at dusk and night the pools under lamps are nearly white. Warmer (about 0xffc890) and a third weaker would match the stills; from the air at dusk they read as pale blotches.
- ground: at low, single bright dots on the pavements (Rustaveli 44.8009, 41.6941): probably hairline gaps between pieces. Overlap the edges by 1 cm.
- textures: the sky no longer uses `clouds.jpg` (156 KB); drop it if nobody else needs it.
