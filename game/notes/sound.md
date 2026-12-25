# sound: what feeds it

`js/sound.js`, recordings in `snd/` (66 mp3, 3.7 MB, loaded after `start()`: bike first, then beds, street, animals). Rebuild: `tools/sound_fetch.py`, `tools/sound_build.py`; check: `node tools/sound_check.mjs /tmp/sound [scene]` renders the engine offline and prints loudness, peak and loop seams; listen: `sound-lab.html`.

`update(dt, s)`, `s` = `{ v, gas, air, fly, rough, skid 0…1, river 0…1, brake? 0…1, cobbles? 0…1, scene }`. The present feed in main.js (`cars.list`, `people.list`, `eye`, `hour`, `h`, `river`) already works. Everything in `scene` is optional:

| field | meaning | without it |
|---|---|---|
| `eye` | camera; ears stand there and turn with it | `x, z, a` (a = heading, 0 = south) |
| `cars` | live objects `{x,z,v,k,seed}`; `k` as numbered in cars.js: 0 electric, 10 van, 11 marshrutka, 12 lorry, 13 bus | no traffic |
| `people` | array `{x,z,v,ph}` (steps fall on `ph`), or a number | silent pavements |
| `hour` | an entry of HOURS, its id, or 0…24 | midday |
| `h` | metres above ground, fades the city when flying | 0 |
| `class` / `road` | road class number of roads.bin | nearest road, asked from world.js |
| `trees`, `built` | 0…1 | counted in the tile |
| `places` | `[{id,d}]` or `[{id,x,z}]`; ids sameba, sioni, metekhi, church, fountain, cafe, funicular, cable | churches and fountains of city.json and a short list |
| `cobbles` | 0…1 | lanes of the old town |

Calls: `bell() horn(near, car?) church(v) find() land(v) crash(v) shutter()` as before, and new: `click()` for buttons, `dock()` for taking or parking a bike, `brake(v)`, `door(x, z)`, `wings(x, z)`.
Houses between the ear and a source muffle it (a few looks through world.js); `new Sound({ occ: (x, z) => 0…1 })` replaces that.

## Asks
- game: put `tone.brake = K.brake` beside `tone.gas` (brake squeal); `sound.click()` on menu buttons; `sound.dock()` when a bike is taken or parked; pass real surface as `tone.cobbles` if ground.js ever knows it.
- game: a paused menu keeps `update()` running with v 0, which is right: the city goes on quietly.
- traffic: if the order of MODELS in cars.js changes, tell sound.js (`HEAVY`, `DIESEL`, 0, 11, 13).
- people: whoever flies pigeons can call `sound.wings(x, z)` as they go up.
- credits page: list `credits/sound.json`.

## Voices of passers-by (`site/js/voices.js`)

- All recorded speech, nothing synthetic. `site/snd/voices.json` holds the lines (file, offset, length, text, voice class, uses); `v-react.mp3` loads after sound starts, `v-men.mp3` / `v-women.mp3` when talk is first wanted.
- Uses: b bumped, n too close, s skid, r hurried bell, g greeting, G good morning, t talk, p phone, l laugh, o wordless, k a child may say it.
- `sound.js` plays them: `say(q, who, v, opts)`, `quiet(who)`, `voices(v)` (the settings slider, `save.voices`). At 0 the sound stops, the words over the head stay.
- Rebuild: `OMP_WAIT_POLICY=PASSIVE /home/user/assets/voices/asr/bin/python tools/voices_build.py /home/user/assets/voices` (about 5 min; also writes `credits/voices.json`).
- `sound_build.py` deletes every `site/snd/*.mp3`, so the `v-*` and `m-*` files must be rebuilt after it.
- Checks: `node tools/voices_check.mjs OUT` (page), `node tools/voices_mix.mjs` (level against the street).
