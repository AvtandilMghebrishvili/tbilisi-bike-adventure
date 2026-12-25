# Missions (deliveries) and the cart button
- `site/js/jobs.js`: only data, 13 missions (words ka/en, places as lon/lat, who waits, which thing). `site/js/missions.js`: plays them; main.js imports it with the first mission (`missions()`, `mission(id|null)`), so without one it does nothing.
- Running: ring + beam + thing = 3 draw calls; person is an ordinary one of people.js (`mode:'wait'`, `keep:1`), cat/dog from animals.js. Distances looked at 5 times a second. Way: Dijkstra from the goal over all streets (`Way`), 2.5 ms a frame, about 40 frames, once per goal; afterwards the way from anywhere is a walk along `up`.
- Reached: within 7.5 m and slower than 3.2 m/s (bike, on foot), or within 26 m and lower than 14 m in the cart. Stars: time against `goal()`, one less for a knock when `soft`. `after`: opens when that many others are done.
- Save: `save.job` {id, stage, t, h} under way (goes on after a reload), `save.jobs` {id: {s, t, n}} done. Page `#p-jobs` (ui.js `jobs()`), HUD `#job` (arrow, goal, distance), `#say` (speech), plan and small window: `mark()`, `line()`, `path`.
- A place is given only roughly: `spot()` puts it on a street, `end()` looks for free pavement for the person.
- The cart button `#b-cart` (key G, gamepad D-pad up) is always on the screen, `callCart()` in main.js: first press loads cart.js; riding = into the cart and back; no room = `cart.launch()` into the air; over the city = into the air at that place with a camera swoop (`st.swoop`).
- Tests: `node tools/jobs_test.mjs` (no browser), `node tools/cart_test.mjs out desk`.
