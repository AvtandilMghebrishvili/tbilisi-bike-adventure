# Metro stations and Station Square (metro.js, stationsq.js)

**Parts, exported by `landmarks/metro.js`** (stand at the origin of the pushed `Mk` frame, look to +z; `near` = 0 for the far body): `mpost(k)`, `letterM(k,x,y,z,size)`, `board(k,x0,x1,y0,y1,z,cell)` (cells: `NAME.isani/samgori/avlabari/rustaveli/freedom` are painted already; 22 exit, 23 pharmacy … 31), `exitSign`, `kiosk`, `stall`, `shelter`, `pay`, `planter`, `fence(k,near,a,b,'bars'|'lattice'|'tube')`, `car(k,near,colour,bus)`, `hall(k,near,w,d,h,{name,doors…})`.
**A station of your own**: `import { Site, stand } from './metro.js'`, `const o = { x, z, r, f: s => { s.pit([mouth x,z],[end x,z], 3.2, { roof:'glass'|'slab', name }); s.try(x,z,a,(k,near)=>…, radius); s.fence([[x,z]…],'bars'); } }`, then `stand(o, ctx)` in build. `try` moves a part up to 5 m off carriageways, houses and other parts, or drops it.
**Stair openings**: nothing is dug. A flat quad .18 m above the ground follows the look into steps and passage in its shader (`Holes`, one call a station, hidden beyond 400 m). Walls round it are solid.
**`W.metroSkip(x,z)`** in street.js keeps the plain post and pavilion away from stations in `OWN`.
**`W.metroOff(x,z)`** keeps street furniture out of stairs and halls; the game's own plain stairwells (`wells()`) within 9.5 m of our stairs are taken out. A site kept in another module joins both with `others.push(site)` before the world is prepared.
**Lettering**: second sheet `signB()` in stadium.js, u + 4; two columns of 16.

**The drive at the station**: edges 25571, 25694–25698, 25565 are made decks at load (`raise()` in stationsq.js), 11 % up from the south-east, 15 % down to the north-west. If the world is built again the pieces are found by their ends, not by number.

**Guessed** (no street photograph): entrances of Didube, Gotsiridze, Tsereteli, Technical University, Vazha-Pshavela, State University; the interior of every stair; the height and look of the footbridge over the tracks; where exactly taxis, stalls and kiosks stand.
