# Churches: metekhi.js, oldchurches.js
- **Kit** in `oldchurches.js`: `Mason` (walls with real openings, swept mouldings, blind arcades, drum, stone roof, porch lantern, lamp, bench, rail, paving), `Site` (far shape always, near shape built in 2.5 ms slices inside 900 m, at once inside 300 m, shown inside 360 m), `stone(tex)` (one material for all). A place is a generator `make(mason, land)`; the same code draws near and far.
- Joints, block colours and weathering are drawn in the shader; carving is `tex/lm-church-orn.webp` (own drawing, `tools/lm_church_tex.py`); the king comes from `tools/lm_church_statue.py`.
- **Measured** from outlines, street photos and (Metekhi) looking at a CC BY photo scan, no pixels or mesh of it used: Metekhi whole body, apses, windows, roof; Kashveti west front, porch, bell tower; Anchiskhati west front and gate tower.
- **From memory or guessed**: Sioni details and both its bell towers (no photo shows them), Kashveti's east, north and south faces (after its model Samtavisi), Anchiskhati's north, south and east faces, Metekhi's north porch arches, lamps, benches and plants. The parapet follows the edge of our land, not the real wall. At the south-west tip our rock steps back under the rim, so the wall runs about 16 m down and hides the natural cliff there; bringing the rock out to the rim (water.js bank or terrain) would let it be low again; the king stands about 10 m from the dot on the map because the land falls away there.
- `update()` gets no eye from landmarks.js, so `watch(scene)` reads it from `scene.onBeforeRender` (chained).
- Trees on the four sites are taken out in `clear` (`fell`), before the trees are planted.
## Asks
- lab.html: `tex.asphalt` is gone from textures.js, so tools/look.mjs fails for everybody. Load `tex/asphalt-d.jpg` in the page.
- landmarks.js: pass `cam.position` on: `update: (t, eye) => … m.update?.(t, eye)`.
- water.js / terrain: at the south-west tip of the Metekhi plateau (around x 745-765, z 365-395) bring the rock out to the rim, then the wall in metekhi.js can be short.
