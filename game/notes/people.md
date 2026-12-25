# People: common skeleton (fixed, retarget to this)

**Settled: I use the 22 joints, order and loader of `notes/moves.md` (`site/js/moves.js`, `bake`).** No root, no finger joint (hands are modelled half closed). `notes/people_rig.json` holds the neutral body (extra root and fingers_* there are to be ignored).

- y up, facing +z, feet on y = 0, the figure's own left (`_l`) is +x. Height 1.68 m.
- Rest pose is MakeHuman's A pose (arms ~45° down, elbows a little forward), exactly the positions in the JSON.
- **Every joint's rest rotation is identity**: local axes are parallel to the model axes in rest pose. So a clip value for a joint is `q_local = inverse(q_world(parent)) * q_world(joint)`, where `q_world` is the rotation that carries the rest pose limb to its posed direction, in model space. All identity = rest pose.
- Every character is posed to the same limb directions in rest, with its own bone lengths.

## Result
`tools/people_cast.py` lists the 22 characters; `python tools/people_build.py [ids]` (needs /home/user/assets/people, bpy) then `python tools/people_pack.py` write `models/people.bin` + `people_<id>_{a,n}.webp`. `site/js/people.js` draws them (class `People`, `lab`). Then `python3 tools/pack_data.py people` (always, after people_pack). To try things without touching the game: `PEOPLE_DST=…/models/_x/ people_pack.py`, lab option `p.base`. Colour choices of an existing character live in `looks` and need only the pack step.

### How the clothes stay whole
finish(): skirt (one bell), lift (long hair on the coat), tuck, wrists, drape, cull, trunk (no belly, socks), scalp. people_fit.sleeves() puts the arm in the middle of scanned sleeves; crop() gives jackets a straight hem. `mood` = face expression.
### In the street
No twins: a kind and a look close by are avoided, shade, height and width vary. Walkers go alone, in pairs, in threes (one a step behind) or as parent and child. Blink is packed in iA.z (`f + 2*round(7*b)`), lids are painted on the eyeball. Compare vR with a margin, never `==`. Below `high`, a kind with people at LOD1 draws its LOD2 people there too.

## Asks
- **street**: benches that were really put up, so that people can sit: in `tile()`, at the start `const seats = []; (W.seats ||= new Map()).set(id, seats);` and in `stand`, before `return true`, `if (n.startsWith('bench')) seats.push({ x, z, y: H(x, z), a, n: 0 });` (`a` = where a sitter looks; add Math.PI if the bench's front is -z). Seat height expected about 0.45 m. Until then nobody sits.
