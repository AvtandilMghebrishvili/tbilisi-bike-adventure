# Walls: where the windows are

`site/js/grid.js` says exactly where the walls' shader draws every opening. Same table, same hash, both sides.

```js
import { grid, place, LAY } from '../grid.js';
for (const h of out.houses) for (const e of h.E) {
  const g = grid(h, e);                     // cheap: a few numbers; win() is ~0.2 µs
  for (let i = 0; i < g.n; i++) {
    const d = g.door(i), s = g.shop(i);     // null when there is none in this bay
    for (let f = g.f0; f < g.floors; f++) { // f0 is below 0 where the ground falls away under the house
      const w = g.win(i, f); if (w.blank) continue;
      const p = place(h, e, w.u, w.y, .05); // [x,y,z] in the world, 5 cm in front of the wall
    }
  }
}
// or simply: for (const w of g.all()) …
```

- Metres. **u** runs from `e.a` to `e.b`, left to right for somebody outside looking at the wall; outward normal `(e.nx, e.nz)`, so the wall's right-hand direction is `(e.nz, -e.nx)`. **y** counts from `house.y`. `u, y` are the middle of the opening, `w, h` its whole width and height, `arch` the rise of a rounded head (0 = straight) included in `h`.
- `grid()` gives `style` (index in `STYLES`), `layer` (wall material, see `LAY`), `trim`, `cornice`, `frame` colour (sRGB 0..1), `bars`, `n` bays of width `b`, `floors` of height `fh`, `f0`, usual window `ww, wh, sill, arch`, `rec` depth of the glass behind the wall, `ground(i)` height of the ground at bay i.
- `kind`: `window`; `loggia` (open balcony) and `glazed` (closed-in balcony) on Soviet and modern blocks, whole column alike in place but each floor its own; `gallery` (glazed wooden gallery, old town); `curtain` (glass wall); `shop` (`.door` true in the bay with the entrance); `door`; `gate` (garage).
- Each edge also has `j`, `gab` (blind short wall), `g0`, `g1` (ground at both ends), `door`, `per`, `shop`. Fake houses for a lab: `{k, y, H, seed, E:[{a,b,l,nx,nz}], mh:0}`; set `g0:0,g1:0` if there is no world.
- The shader already draws glass, frame, bars, reveals, sill shadow and trim flat. Real parts should stand **in front of** the wall: 1–2 cm at least, so nothing flickers. Real balconies belong on `loggia`/`glazed` columns or under any window; cornices at `y = H`.
- Outlines are now always turned the same way (u to the right). `h.st` = style.

## Asks
- `tex.wall` / `tex.wallN` (texture arrays): layers as in `LAY`. Colour layers are **neutral**, mean .4 in every channel: shown colour = wanted linear colour × texel × 2.5. `OWN[layer]` (textures.js) is the material's natural colour, `SCALE[layer]` its repeats per metre. `wallN`: r,g slope, b shade in joints, a roughness. `tex.rooms`: furniture, plants, scrawls.
- Parapets (24 cm coping, inner face, .7 m high) and eaves boards are real geometry now, made in `tile()`; far houses have the same hipped roofs.
- Old files nobody loads any more: `tex/{plaster,brick,stone,tiles,tin}-{d,n}.jpg`, `tex/concrete-n.jpg`. Whoever owns `site/tex` may delete them (0.8 MB).
- `W.sig` must exist (`new Map()`) even when there are no signals: cars.js and main.js call `.get` on it.

Proof that both sides agree: `notes/walls-grid.jpg` (frames and crosses from `grid().all()` over the shader’s windows). Also seen in the city at dusk near 44.8076, 41.6907: black slivers with red and yellow glow along the kerb, a NaN in some ground or street-part shader, not in the walls.
