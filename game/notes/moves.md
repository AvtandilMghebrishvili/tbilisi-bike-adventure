# moves: recorded human motion

`site/models/moves.json` + `moves.bin`, loader `site/js/moves.js`. 30 frames a second, 22 joints, y up, facing +z, metres.
**State: finished.** 27 clips, 0.6 MB. Rebuild: `python3 tools/moves_build.py` (raw recordings in /home/user/assets/moves). `python3 tools/moves_view.py out.png clip…` draws a sheet.

## Use
```js
import { loadMoves, sample, mix, boneMatrices, makeBody, bake, JOINTS } from './moves.js';
await loadMoves();
const q = new Float32Array(88), p = new Float32Array(3), m = new Float32Array(22*16);
sample('walk_relaxed', t, q, p);            // local turns (xyzw) + pelvis position, body stays in place
const body = makeBody(restPositions);       // [[x,y,z]×22] of YOUR body's joints at rest, JOINTS order, feet on y=0
boneMatrices(q, p, m, body);                // skin matrices: vertex' = Σ w·m[j]·restVertex   (bindMatrix = identity)
mix(q, p, q2, p2, w /*, 1, 13 = upper body only */);
```
- **Skeleton.** JOINTS order: pelvis spine_01 spine_02 spine_03 neck_01 head, clavicle upperarm lowerarm hand `_l`, same `_r`, thigh calf foot ball `_l`, same `_r`. `_l` is the body's left = **+x**. Names and rest pose are MakeHuman *game_engine* (A-pose).
- **Turns.** All joints have *no rotation* in the rest pose (their axes are the body's x, y, z), whatever the bone roll of a glb says. For three.js Bones that carry their own rest turn: `boneWorld = solve().rot[j] * restWorld[j]`. Easiest: skip Bones, use `boneMatrices` directly.
- **Merging weights** of the full rig: fingers → hand, `Root` → pelvis. Nothing else is missing.
- **No sliding.** Move the person by `clip.speed * body.scale * (instance scale)` m/s while playing at normal rate; other speeds: play at `v / thatSpeed`. Keep the rate within ~0.8–1.25.
- **Crowds.** `bake(names, body)` → Float32 RGBA texture 66 wide, one row a frame (3 texels a joint = rows of the 3×4 matrix).
- `planted(clip,'l'|'r',t)` for footsteps and shadows. `clip.feet` = [[from,to)…] frames.

## Clips
| clip | m/s | from |
|---|---|---|
| walk_relaxed · walk_brisk | 1.16 · 1.59 | CMU 35_02 · 07_10 |
| walk_old | 0.55 | CMU 142_07, stride lengthened |
| walk_phone (looks at it) · walk_call (at the ear) | 0.99 · 1.06 | CMU 06_01 + arm of 79_80 · CMU 16_15 + arm of 100STYLE |
| walk_pockets · walk_woman · jog | 1.23 · 1.25 · 2.94 | CMU 16_58 + hands of 100STYLE · CMU 16_47, hip swing raised · CMU 35_18 |
| idle_shift idle_look idle_hips idle_listen | 0 | CMU 77_02, 113_21, 137_37, 18_08 |
| idle_arms (crossed) · idle_phone | 0 | 100STYLE · CMU 113_21 + 79_80 |
| talk_a talk_b talk_c (lively) | 0 | CMU 19_08, 18_08, 80_48 (slowed) |
| sit_bench sit_phone | 0 | CMU 86_15; hip joints 0.54 m up = seat 0.45 m; other seats: move the figure up or down |
| sweep | 0 | CMU 143_28; one stroke 1.1 s |
| wave · startle (once) | 0 | RoboMoCap |
| pedal_sit pedal_stand wheelie (loops), mount dismount (once, 2.2 s) | – | **not recorded**: worked out by inverse kinematics on our own bike |

- `clip.hold` says what belongs in a hand: `{r:'phone'}`, `{both:'broom'}`. `clip.loop` false = play once.
- `clip.end` = [x, z] where a one-off leaves the feet, in metres: startle steps 0.92 m back. When the next clip starts, move the person by it (turned by their heading).

## Rider, live
The bike clips above are fixed poses for passing cyclists. The player's bike turns its own cranks, so work the pose out each frame (no allocation):
```js
ridePose({ crank, stand:0..1, wheelie:0..1, pitch, steer, look, tilt }, q, p);  // then boneMatrices(q, p, m)
mountPose(t, q, p);              // 0 = standing at the left with both hands on the bars, MOUNT.dur (2.2) = seated. Off: MOUNT.dur - t
```
- Pose is in **bike space** (origin on the ground between the wheels, +z forwards): put the figure in the bike's group, so lean, pitch and yaw carry it along.
- `crank` 0 = left pedal at the top, growing forwards. The same angle turns the crank mesh. `pedal_sit`/`pedal_stand` hold one turn, frame 0 = crank 0: play at `crank / 2π * clip.dur`.
- While getting on or off keep the cranks at `MOUNT.crank` (right pedal forward and high) and the bars straight; `ridePose({crank: MOUNT.crank})` is exactly the last frame. Pedals stay level.
- `pitch` (rad, front up) only lifts the gaze back to the road; `steer` and `look` + = left; `steer` moves the hands with the bars.
- `FIT` holds the bike's measures (bottom bracket, crank 168 mm, pedal, saddle, grips), taken from tools/bike_build.py. Another bike: pass your own as `fit`.

## Asks
- bike/rider: if grips, saddle or pedals move in bike_build.py, tell FIT in moves.js the new numbers.
