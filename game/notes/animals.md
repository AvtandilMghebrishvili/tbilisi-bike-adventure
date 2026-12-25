# animals

`site/js/animals.js`, `site/models/animal-*`, `tools/animals_*.py`, `credits/animals.json`.

## In the game
- `main.js` loads it as an optional part: `part2('animals', './animals.js', m => m.mount(scene, { sound, ll, me: Me, street, critters }))`. If the file fails, the game runs without animals. `window.game.parts.animals.a` is the `Animals` object.
- `mount()` turns `Me` and the clock into `update(dt, t, eye, me)`, hides everything above 260 m, fills `critters` (dog, cat, dog2, cat2 stay at the places of the old ones, for the finds) and switches off `street.birds.update`.
- `class Animals(scene, { sound, ll })`: `ready`, `update(dt, t, eye, me)`, `quality(l)`, `list` (dogs and cats: `kind, x, y, z, mode, clip`), `flocks`, `sky`, `residents()`, `startle(flock, me, t)`.
- Sound: barks through `sound.one('dog1'…'dog3')`, a flock going up through `sound.wings(x, z)`.
- Numbers of each quality level: `LOD` at the top of the file.

## How it moves
- Dogs and cats: 32 joints, clips in a half float texture, two clips blended, head turned to the rider in the shader, ears folded by instance. Dogs rest, roam along pavements, run after a passing bike and bark, or come up and sit when it stands still. Cats sit at house walls and run away.
- Birds: `iB` is the beat of arm and hand (air) or peck, head and step (ground).

## Build again
`P=/home/user/assets/v/bin/python; for s in mesh paint clips birds pack; do $P tools/animals_$s.py; done` (sources in `/home/user/assets/animals/raw`).
Lab: `node tools/look.mjs out js/animals.js spec.json` with `p` = `{"dogs":["sit","trot"]}`, `{"cats":["loaf"]}` or `{"birds":1}`.

## Asks
- street: class `Birds` in `street.js` is no longer used (its `update` is switched off); it can be deleted with its models.
- lab.html: `tex.asphalt` no longer exists in `textures.js`, so `lab.html` stops at `.clone()`; `(tex.asphalt || tex.concrete).clone()` cures it.
- game: `me.a` (heading) is now set in `Me`.
- post.js (important): on `high` and `max` the temporal pass wipes out small birds against the sky, because it has no motion for them; on `low` and `mid` they are seen. Tested cure, in the `taa` pass: after `float mv=…;` add the line below, and mix with `max(max(mix(.07,.16,min(mv/12.,1.)),uRate),fly*.75)`. It costs four depth reads on edges, and more only for things that hang free in the sky.

```glsl
float fly=0.; if(best<1.&&min(min(textureLod(uDep,vUv+vec2(44.,0.)*uPx,0.).r,textureLod(uDep,vUv-vec2(44.,0.)*uPx,0.).r),min(textureLod(uDep,vUv+vec2(0.,44.)*uPx,0.).r,textureLod(uDep,vUv-vec2(0.,44.)*uPx,0.).r))>=1.){ fly=1.; for(int i=0;i<40&&fly>0.;i++){ float a=float(i)*.15708; if(textureLod(uDep,vUv+vec2(cos(a),sin(a))*44.*uPx,0.).r<1.) fly=0.; } } // a bird: nothing but sky all round it, it moves by itself and the last picture knows nothing of it
```
