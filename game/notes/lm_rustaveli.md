# Rustaveli Avenue (site/js/landmarks/rustaveli.js)
- Opera, Academy + House of Cinema, National Museum, Rustaveli Theatre, poet at the metro. Everything is written as code: `Sink` (walls with true openings, sweeps, turned parts), one function per building (`opera`, `academy`, …) makes both the near and the far version. Local axes: x along the avenue, z towards it, y from the pavement at the door.
- Near version is raised in 3 ms slices when the eye is within 700 m, shown within 380 m. `?still` builds at once.
- `tex/lm-rust-orn.webp`: eight bands of carving, own drawing, `tools/lm_rust_orn.py`. `models/lm-rust-poet.bin`: own sculpture, `tools/lm_rust_poet.py`. No outside material.
- Footprints come from the outlines in W.b, turned into the building's axes; `clear` holds exact centres of the 40 pieces removed.
- Walls stop the bike by rows of circles inside the outline.
- Lab: `p.ids`, each shot has `id`, `gy` (ground), `far`.
## Seen in photos / remembered / guessed
- Seen: opera side to the garden (windows, lace, loggia, round gables), wing corners, tower with dome; academy front, tower, cinema side, portal column; museum middle, wings, end bay.
- Remembered or guessed: opera's front portal in detail (photos blurred), rear sides; the whole Rustaveli Theatre above the ground floor (no usable photo); the poet (pose, base, exact spot); all courtyard sides.
## Asks
- bike/main: let landmarks give wall segments (`marks.segs`), so rows of circles are not needed.

## Ask: site/lab.html
It calls `tex.asphalt.clone()`, but `loadTex` in textures.js no longer returns `asphalt`, so every `tools/look.mjs` run times out. `(tex.asphalt || tex.concrete).clone()` is enough. Not edited here (shared file).

## Not checked
Footprints 117205 and 117206 at the back and side of the museum block are not cleared; the back was not looked at in the city.
A small brick kiosk (not from this module) stands close to the opera's side wall.
