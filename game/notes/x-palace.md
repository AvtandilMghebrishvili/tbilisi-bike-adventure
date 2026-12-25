# x-palace: the President's palace, the Tiger and the Young Man, the Dry Bridge corner
- `landmarks/palace.js`: palace (outline w65333597), monument (n1238933130), house at 24 Gagarin Street (w58604141), islands, Dry Bridge paving. `lab`: `{"p":{"what":"palace"|"tiger"|"slab"}}`.
- `lanes.js`: carriageway widths by edge number, with an end point as a check; it runs before `plan`. Edges that no longer match are listed in `W.lanesMissed`: look there after `build_world.py`.
- `W.sigLine(x,z)`: the map gives the stop line itself, so one signal there. `W.noZebra(x,z)`: no crossing may be drawn there. Chain the old function when you set them.
- The bronze group is a field of soft-joined cones (YOUTH, TIGER, ROCK), skinned when the place is first built.
- Known from photographs: front, fence, plinth, group, garden, two flags, lanes. Guessed: places of the guards' booths, rear and sides of the palace, exact plants, lower floors of the house on the slope.
