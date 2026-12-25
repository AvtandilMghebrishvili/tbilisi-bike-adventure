# r-vakepark: Vake Park
Module `landmarks/vakepark.js` (plan, land, paths, trees, gate, gardens, decks, stops) + `vakepark2.js` (tools, lamps, pools, podium, cascade, monument, cable car). Local metres from the middle of the gate (44.75153, 41.7117), heights above 480.
- `clear` runs once and edits W: relief behind the gate (x ±48, z −8…72 only), `W.water` (two flat park pools out), own paths out of `tileEdges`, cycle lanes in the park are paved walks, beige earth → grass, about one tree per 80 m². Tree kinds: `W.t.k` 32 + species number, 64 + number = a big one (green.js).
- The plant shader fades by `instanceMatrix`, so `green.put` needs world places. Plants given in places relative to a moved group fade away.
- Guessed (no photographs): figure of Victory, relief wall, Unknown Soldier's stone, panthers, cable car house and cabins, shelters, playgrounds, colours of kiosks.
## Relief
- Mended by RELIEF in world.js: round square 474.7-475.2, pools climb to 482.9, the road at local z 558 crosses the axis at 536.6 (TOP 56.6, MON 60.7). Heights of road and terrace are estimates.
