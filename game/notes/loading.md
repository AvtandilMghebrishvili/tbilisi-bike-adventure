# Loading and older browsers
- dist.mjs puts all scripts in one file, js/city-HASH.js (rolldown, target Safari 15 / Chrome 100 / Firefox 100); js/main.js is only a pointer for old pages.
- site/js/net.js: files that do not come are asked for again; own inflate where DecompressionStream is missing.
- main.js: an error in one picture does not stop the start; a failed start reloads once at low quality in the afternoon, then says what broke.
- Before every update run, with ROOT=../dist: `node boot_test.mjs '?' '{"lvl":"high","hour":"night"}'` (poses as a real card, which ?still does not), `node lost_files_test.mjs`, `node webkit_test.mjs '?q=low'` (needs the packages webkit2gtk-driver and xvfb).
- 2026-12-24: a deck of Mtatsminda without heights (e.Y) broke the start at night only. Always check night as well.
- Memory at mid: 212 MB of objects, peak 820 MB (was 1250).
- gl.js opens the 3D canvas: five tries over 7.5 s, then steps for that browser and its own reason. Test: tools/no3d_test.mjs (99 = never, 4 = the fifth try works).
- gl.js card(): the start level follows the card name (software/very old → low + lite; UHD/GT/MX → low; strong Direct3D → mid, then climbs by itself to max; Apple M → high). A level that proved too heavy is remembered (save.cap). localStorage tbilisi-start marks an unfinished start: the next one is lighter. tbilisi-fell keeps the last failure for the panel.
- warm.js: without KHR_parallel_shader_compile (Firefox) all shaders are built behind the cover, none while riding.
- Tests: cards_test (plain node), lost_card_test, firefox_like_test, flow.
- Levels: only Rustaveli Avenue is `even` in roadline.js (its edges weigh 5x); city-wide it made steep ends on side streets. The Parliament forecourt is a plane in world.js RELIEF; after changing it run tools/lm_parl_build.mjs again.
- Real Direct3D 11 in Chrome without Windows: tools/d3d (Electron for win32-x64 under wine 9 + Xvfb; lives in /tmp/we). Needed: fresh `env -i`; windows.ui off; fonts named Tahoma, Segoe UI, Arial copied to windows/Fonts and entered in the registry (f.reg), otherwise the window recurses to death; flags disable-gpu-compositing, disable-direct-composition, disable-gpu-sandbox, disable-http-cache. Serve dist on 8099, `go.sh seconds query [js]`; it counts shader errors. Run before updates that touch shaders.
- 24 Dec: one shader had vec3(x,0,0) beside vec3(1,0,x). ANGLE names both vec3_ctor_int_int, HLSL calls that ambiguous, the draw-time compile fails and is repeated at EVERY draw on the graphics thread (Chrome and Firefox). lib/three.module.js wholeNumbers() now writes whole numbers inside vecN() as 0. / 1.
- Chrome blocks 3D for a page after two context losses; the page's own reload does not lift it, F5 by the user does (Chromium context_lost_integration_test).
- 25 Dec: W.h() anywhere lays the 2.5 m street bed of that whole tile. Nothing may ask W.h for the whole city at the start: green.js takes W.hg and settles each tile's trees when the tile opens, hills.js skips points inside the city. Beds laid at start: 24,463 -> 2,455. tools/load_profile.mjs (CPU by function), net_times.mjs (files), place_times.mjs (each landmark module) measure it.

`fell(bad, where)` (oldchurches.js): always pass `where` ([[x, z, r], ...]). Without it every one of the 574,000 trees is asked, about 0.2 s per call at the start. Likewise read `W.tileEdges` only for the tiles around a place.
