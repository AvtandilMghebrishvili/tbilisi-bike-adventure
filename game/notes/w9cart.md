# Flying cart (w9cart)
**Changed 25 Dec 2026:** no settings row any more; the button is always on the screen, see notes/missions.md.
`site/js/cart.js`, asked for by `theCart(1)` in main.js only when `save.cart` is 1 (settings row in ui.js). Off: no file, no button, no keys. In dist/ all scripts are one file, so there it is only not run.
- **Craft** (own design in the spirit of the film's cart, one seat): about 30k triangles, 3 textured materials + propeller smear + lantern; pictures from site/tex (`leaf-bark`, `leaf-barkn`, `wall-wood`), cloth painted on a canvas. Space: z forward, wheels on y = 0. Shapes: `Geo.tube/box/turned/wind/sheet`. Cloth moves in the vertex shader (`wind`).
- **Rider** is `bike.rider`, moved into `cart.m.body` and back; `cart.pose` sets hands on the lever.
- **State**: `st.cart` is set while flying, `st.mode` stays `ride`. The bicycle is carried along unseen (`follow()`), so map, tiles, sound and people need no change. `go()`, `land()` and the settings call `leave()`.
- **Keys**: G bike/cart (landed and stopped), W faster, S slower/brake, A D or ← → turn, Space or ↑ climb, Shift or ↓ descend, V view, C behind. Phone: thumb = speed and turn, ▲ ▼ buttons. Gamepad: triggers speed, left stick turn and climb (pull), D-pad up = change.
- **Flight**: leaves the ground at 13.5 m/s with Space, by itself at 19.5; 15 to 45 m/s; 1500 m over the ground; the last 14 m down are slowed. Steep ground and water cannot be landed on, the wind lifts it over hills.
- **Solid**: houses by outline and height (`houses`), bridges by `floor()`, landmarks by `Cells`: their triangles poured into 2 m cells, 2.5 ms a frame, for places within 420 m. Trees and lamp posts are solid only on the ground.
- **Seat view**: the cart is drawn after the city with its own near plane (`cockpit`), through post.js' `over`.
- **Sound**: `sound.cart/creak/cartKnock`, all synthesis.
- Tests: `node tools/cart_test.mjs /tmp/x desk [pictures]`, `… phone`. Shape alone: `node tools/look.mjs /tmp/x js/cart.js spec.json`.
