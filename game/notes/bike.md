# Bike

Files: `site/js/bike.js`; `site/models/bike.glb` (tools/bike_build.py), `hands.glb` (tools/bike_hands.py; sleeve cloth cached in /home/user/assets/bike/sleeve.npz), `bike_rider.glb` (tools/bike_rider.py, `-pack` skips the slow body part). Run the tools with `/home/user/assets/v/bin/python`.

Bike space: z forward, y up, x left, wheels on y = 0, metres. One material for all bike parts: vertex colour = sqrt(colour × corner shadow), vertex alpha = material number / 15 (table in `bikeMat`).

## Bike class
As before: `ready, cock, bars, cl, ch, model, place(x,z,a), step(dt,k,env), display(kmh,dist,clock,lit), mount(t), pose(m), bumpInto(x,z,env)` and all state fields main.js reads. `mount(0)` = standing beside the bike, `1` = in the saddle (left side, 2.2 s clip).
New fields: `rough` 0–1 surface under the wheels (cobbles .85, grass .62, asphalt .10), `coast` freewheeling, `dive` nose-down on the brakes (rad), `sus` tyre/arm travel, `brk` brake held, `slip` rear wheel angle in a skid, `landed` seconds in the air at the last landing, `empty` set true/false to hide/show the rider (unset: hidden while `game.st.walk`).
`bars` keeps the position main.js gives it; the lift and shake sit in a group inside it. `cl` is softened a little inside `cock.onBeforeRender` (warm sun made black plastic khaki) and casts the cockpit's own shadows.

## dock(n, { skip:[…], near:16, gap:.76 })
`import { dock } from './bike.js'; const g = dock(8, { skip:[2,5] }); g.position.set(x,y,z); g.rotation.y = a; scene.add(g);`
Returns a THREE.Group at once; `g.ready` resolves when it is filled. Row along x, centred, .76 m apart; bikes face +z, posts at z ≈ 1.06, ground y = 0. `skip` = empty places. Draw calls: posts 1 + bikes 1 (THREE.LOD: 13.1k triangles a bike nearer than `near` metres, 2.8k beyond). Geometry is shared between rows (`userData.shared`), so do not dispose it. For many far rows lower `near`.

## lab
`p.v`: `cock` (rider's eye), `side`, `ride` (`p.s` = bike fields, `p.mount` 0–1), `dock` (`p.n`, `p.skip`).

Mounting: trunk and legs come from the clip, both hands from arm(): left on its grip, right from saddle to grip. Glove colour rises with uNight (`HG.m`).

## Asks
- main.js: optional, set `bike.empty` when the bike is parked; use `bike.dive` and `bike.sus` a little on the eye camera so that head and bars move together.
- sound: `bike.coast` for the freewheel tick, `bike.rough` for tyre noise.
- street/docks: draw the docks of `W.docks` with `dock()`.
