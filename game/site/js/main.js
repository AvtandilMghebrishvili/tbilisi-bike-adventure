// Borbali: the loop that ties everything together. Modes: load → fly (over the city) → dive (swoop, mount) → ride; screens lie on top.
import * as T from '../lib/three.module.js';
import * as World from './world.js';
import { Sky, HOURS, shared } from './sky.js';
import { Ground, initFlags, look as surface } from './ground.js';
import { Buildings } from './buildings.js';
import { DETAIL } from './detail/index.js';
import { Green } from './green.js';
import { Street } from './street.js';
import { landmarks, prepare, PLACES, ll } from './landmarks.js';
import { avenue, pits } from './avenue.js';
import { oldtown } from './oldtown.js';
import { Cars, besideParked } from './cars.js';
import { People } from './people.js';
import { Bike } from './bike.js';
import { Sound } from './sound.js';
import { FINDS } from './finds.js';
import { loadTex, cover, PATIENT, rest } from './textures.js';
import { Post } from './post.js';
import { Glow, fronts } from './glow.js';
import { UI, $, touch } from './ui.js';
import { CityMap, MapScreen } from './map.js';
import { SPOTS, AREAS } from './places.js';
import { Solids } from './solids.js';
import { newFrame } from './turn.js';
const grab = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ } };
const { W, TS, floor, nearest, along, tileOf } = World, Q = new URLSearchParams(location.search), STILL = Q.has('still'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- what is remembered ----------
const store = { get() { try { return JSON.parse(localStorage.getItem('tbilisi-ride') || '{}'); } catch { return {}; } }, set(v) { try { localStorage.setItem('tbilisi-ride', JSON.stringify(v)); } catch { } } };
const save = Object.assign({ lang: 'ka', hour: 'afternoon', quality: 'auto', lvl: touch ? 'low' : 'mid', traffic: 1, volume: .8, radio: 0, radioVol: .5, look: 1, units: 'km', found: [], odo: 0, view: 0, streets: [], metros: [], bridges: [], lands: 0 }, store.get(), Q.has('q') ? { quality: Q.get('q') } : {}), keep = () => store.set(save);
// r: tiles kept round the eye, px: sharpest pixel ratio, lod: how far houses stay detailed, tr: share of far trees, sh: shadow map redrawn every n-th frame
export const QUAL = { low: { r: 2, px: 1, lod: .45, tr: .5, sh: 2 }, mid: { r: 2, px: 1.25, lod: .75, tr: .75, sh: 1 }, high: { r: 3, px: 1.6, lod: 1, tr: 1, sh: 1 }, max: { r: 4, px: 2, lod: 1.3, tr: 1, sh: 1 } }, LEVELS = Object.keys(QUAL);
const level = () => QUAL[save.quality] ? save.quality : save.lvl, qual = () => QUAL[level()];

let ui, L, post, glow, R, scene, cam, sky, ground, build, green, street, marks, cars, people, bike, env, map, screen, plan; const sound = new Sound(), critters = {}, extra = [];
const st = { mode: 'load', menu: null, bells: 0, photos: 0, nightPhotos: 0, honked: 0, waved: 0, wheelieT: 0, skidT: 0, lightT: 0, stillT: 0, slowT: 0, wrongT: 0, stepT: 0, offT: 0, backT: 0, walkD: 0, walk: false, look: [0, 0], lookT: 0, hold: 0, back: 0, t: 0, view: save.view, streetEn: '' };
// Water seen from the air goes deep blue-green, as in the first frames of the film; from the banks it stays what water.js makes it
const river = w => { const m = w.mat, f = m?.onBeforeCompile; if (f) { m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('float roughnessFactor', '{ float l=dot(diffuseColor.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.020,.066,.072)*(.35+.65*clamp(l/.13,0.,2.))*(.62+.76*wn(vP.xz/vec2(170.,130.)+3.)),.86*smoothstep(150.,900.,length(vViewPosition))); }\nfloat roughnessFactor'); }; m.customProgramCacheKey = () => 'water-look'; } return w; };
const keys = {}, pad = { steer: 0, gas: 0, brake: 0, hand: 0, wheelie: 0 }, K = { gas: 0, brake: 0, steer: 0 };
const fly = { x: 250, z: -700, d: 7200, yaw: -.55, pitch: .5, vx: 0, vz: 0, vyaw: 0, vpitch: 0, gd: 2900, ax: null, az: 0, to: null }, tiles = new Map(), queue = [];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-dt * k)), smooth = t => t * t * t * (t * (6 * t - 15) + 10), step = rest;

// Parts that stand alone: the game runs without any of them.
const parts = {}; async function part2(name, file, f) { try { const m = await import(file); await step(); parts[name] = f(m); await parts[name]?.ready; if (parts[name]?.update) extra.push(parts[name]); } catch (e) { console.warn('without', name, e.message); } }

async function boot() {
  ui = new UI({ save, keep, hours: HOURS, act, change, level, where: () => W.edges ? where().join(', ') : '', goto: (x, z) => { act('map'); screen.x = x; screen.z = z; screen.s = .6; screen.pick(screen.w / 2, screen.h / 2); } }); L = ui.L;
  try { R = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); } catch { ui.note('ამ ბრაუზერში 3D გრაფიკა (WebGL 2) გამორთულია. ჩართე ან სხვა ბრაუზერით სცადე.', 'This browser has 3D graphics (WebGL 2) switched off. Turn it on or try another browser.'); return; }
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.AgXToneMapping; R.autoClear = false; R.info.autoReset = false;
  $('view').addEventListener('webglcontextlost', e => { e.preventDefault(); st.lost = 1; ui.note('გრაფიკა შეწყდა. გადატვირთე გვერდი, შენი აღმოჩენები შენახულია.', 'The graphics stopped. Reload the page; your finds are kept.'); });
  // Progress is real: bytes of the city first, then files the loaders have finished, then building steps.
  let base = 0, span = .6; T.DefaultLoadingManager.onProgress = (u, a, b) => { if (st.mode === 'load') ui.progress(base + span * Math.min(1, a / Math.max(b, 24))); }; const part = (a, b, ka, en) => { base = a; span = b - a; ui.progress(a, ka, en); return step(); };
  await part(0, .6, 'ქუჩებს ვშლით', 'Unrolling the streets'); await World.load(p => ui.progress(p * .6));
  await part(.62, .64, 'სახლებს ვითვლით', 'Counting the houses'); World.index(); await step(); await prepare(); await step(); await avenue(); await step(); oldtown(); initFlags(); await step(); map = new CityMap(); plan = { points: W.docks.map(d => ({ x: d.x, z: d.z, col: '#1f6f70' })) };
  await part(.64, .74, 'კედლებს ვღებავთ', 'Painting the walls'); const tex = await loadTex(); if (tex.land) { tex.land.start(R); extra.push({ update: () => tex.land.step(R) }); cover.then(() => tex.land.sharpen((fly.x - W.X0) / (W.X1 - W.X0), (fly.z - W.Z0) / (W.Z1 - W.Z0))); }
  await part(.74, .8, 'მთებს ვალაგებთ', 'Setting out the hills'); post = new Post(R); scene = new T.Scene(); glow = new Glow(R, scene, !touch); cam = new T.PerspectiveCamera(58, 1, .3, 40000); sky = new Sky(R, scene, !touch); sky.u.clouds.value = tex.clouds; await step(); ground = new Ground(scene, tex, tex.above); await ground.ready; if (ground.deckMaterial) W.deckMaterial = () => ground.deckMaterial(); await part2('water', './water.js', m => river(new m.Water(scene, tex))); await part2('hills', './hills.js', m => new m.Hills(scene, tex, ground));
  await part(.8, .85, 'სახურავებს ვხურავთ', 'Putting the roofs on'); build = new Buildings(scene, tex); await build.ready; await step(); await part2('roofs', './detail/roofs.js', m => new m.FarRoofs(scene)); await step(); green = new Green(scene, tex); await green.ready; pits(scene);
  await part(.85, .9, 'ფარნებს ვანთებთ', 'Lighting the lamps'); street = new Street(scene, tex); await street.ready; await step(); marks = landmarks(scene, tex); await marks.ready;
  await part(.9, .97, 'ხალხს ვაღვიძებთ', 'Waking people up'); cars = new Cars(scene, street, tex); await step(); people = new People(scene, tex); await step(); bike = new Bike(R, tex); await Promise.all([cars.ready, people.ready, bike.ready]); await part2('docks', './docks.js', m => new m.Docks(scene, green)); people.traffic = cars.list; cars.folk = people.list; people.street = street; W.thru = e => people.thru(e); W.house = (x, z) => people.house(x, z); cars.density = people.density = save.traffic; bike.odo = save.odo; scene.add(bike.model); bike.model.visible = false; { const pets = () => part2('animals', './animals.js', m => m.mount(scene, { sound, ll, me: Me, street, critters })); if (PATIENT) await pets(); else cover.then(() => setTimeout(pets, 10000)); }
  env = { segs: id => tiles.get(id)?.segs, solid: W.solid = new Solids(marks.solids, marks.segs), cars, people, posts(x, z) { const L = POSTS; L[0] = tiles.get(tileOf(x, z))?.b?.posts; L[1] = parts.docks?.near(x, z); L[2] = people.near2?.(x, z); return L; } }; sound.vol = save.volume; sound.radio({ on: save.radio, vol: save.radioVol }); hour(save.hour); size(); applyLevel(); addEventListener('resize', () => { size(); if (st.menu === 'map') screen.fit(); }); input(); labels();
  screen = new MapScreen(map, $('mapc'), $('mtip'), { L, lang: () => save.lang, me: () => { const P = st.mode === 'ride' ? st.walk || bike : { x: fly.x, z: fly.z, a: fly.yaw + Math.PI }; return { x: P.x, z: P.z, a: P.a, ride: st.mode === 'ride' }; }, docks: W.docks, finds: () => FINDS.filter(f => f.x !== undefined).map(f => ({ ...f, ok: save.found.includes(f.id) })), areas: [...SPOTS, ...AREAS], land: (x, z) => { menu(null); land(x, z); } });
  map.north = L('ჩ', 'N'); fly.y = W.h(fly.x, fly.z); fly.yaw = Math.PI - sky.hour.az * Math.PI / 180 + .45; /* sun at our back: the first look at the city is a bright one */ flight(.001); await part(.97, 1, 'ზარს ვცდით', 'Trying the bell'); if (!STILL) await Promise.race([R.compileAsync(scene, cam).catch(() => { }), new Promise(r => setTimeout(r, 12000))]);
  window.game = { st, bike, post, fly, cam, scene, R, W, T, tiles, queue, land, hour, frame, settle, sky, cars, people, street, save, go, ll, PLACES, FINDS, critters, ui, act, menu, QUAL, map, get screen() { return screen; }, photo: snap, floor, nearest, marks, sound, stats, parts, ph };
  await Promise.race([sky.ready, new Promise(r => setTimeout(r, 6000))]); ui.progress(1); st.mode = 'fly'; document.body.dataset.mode = 'fly'; if (STILL) { ui.uncover(); return; } ui.ready(); $('b-fly').onclick = () => { sound.start(); ui.uncover(); menu(null); }; $('b-ride').onclick = () => { sound.start(); ui.uncover(); surprise(); };
  last = performance.now(); requestAnimationFrame(loop);
}
// ---------- tiles around the eye ----------
const wanted = { key: '', x: 0, z: 0, fx: 0, fz: 0 }; let job = null; const seen = new WeakSet(), stats = { built: 0, dropped: 0, slow: 0 };
function want(x, z, on, fx = 0, fz = 0) {
  const r = on ? qual().r : -1, ti = Math.floor((x - W.X0) / TS), tj = Math.floor((z - W.Z0) / TS), key = ti + ',' + tj + ',' + r, turned = Math.abs(fx - wanted.fx) + Math.abs(fz - wanted.fz) > .7; if (key === wanted.key && !turned) return; const moved = key !== wanted.key; Object.assign(wanted, { key, x, z, fx, fz });
  const score = (a, b) => { const dx = W.X0 + (a + .5) * TS - x, dz = W.Z0 + (b + .5) * TS - z, d = Math.hypot(dx, dz) || 1; return d - (dx * fx + dz * fz) / d * 170; };
  if (moved) {
    queue.length = 0; const keepSet = new Set();
    for (let j = -r - 1; j <= r + 1; j++) for (let i = -r - 1; i <= r + 1; i++) {
      const a = ti + i, b = tj + j, q = i * i + j * j; if (a < 0 || b < 0 || a >= W.TX || b >= W.TZ) continue; const id = b * W.TX + a, d = Math.max(Math.abs(i), Math.abs(j)), t = tiles.get(id); if (q > r * r + 1.5) { if (t && q <= (r + 1) ** 2 + .5) keepSet.add(id); continue; }
      keepSet.add(id); const fine = d <= 1 || d === 2 && !!t?.fine; if (!t || t.fine !== fine) queue.push({ id, ti: a, tj: b, size: fine ? 1024 : 512, fine });
    }
    for (const [id, t] of tiles) if (!keepSet.has(id)) drop(id, t); if (job) { const q = queue.findIndex(q => q.id === job.q.id); if (!keepSet.has(job.q.id)) abandon(); else if (q >= 0 && queue[q].fine === job.q.fine) queue.splice(q, 1); }
  }
  for (const q of queue) q.o = score(q.ti, q.tj) - (q.fine ? 120 : 0); queue.sort((a, b) => a.o - b.o); queue.busy = job ? 1 : 0;
}
const wipe = g => g.traverse(m => { m.userData.free?.(); if (m.isInstancedMesh) m.dispose(); else if ((m.isMesh || m.isLine || m.isPoints) && !m.geometry.userData.shared) m.geometry.dispose(); });
const wipeGround = o => { if (!o) return; o.userData.mask?.t.dispose(); wipe(o); o.material.dispose(); };
function drop(id, t) { scene.remove(t.g); if (t.ground) { t.g.remove(t.ground); wipeGround(t.ground); } wipe(t.g); W.flag(id, false); tiles.delete(id); W.fronts?.delete(id); W.lamps?.delete(id); stats.dropped++; }
function abandon() { const t = job.t; job = null; if (t && !tiles.has(t.id)) { t.ground && t.g.remove(t.ground); wipeGround(t.ground); wipe(t.g); } }
// Some builders hand back a generator so that a heavy tile can be made over several frames.
function* run(r, name) { if (job) job.now = name; if (r && typeof r.next === 'function') r = yield* r; yield; return r; }
// Wait for new kinds of surface to be compiled in the background before showing them: this is what used to jerk.
function* warm(g) { if (STILL || !R.extensions.has('KHR_parallel_shader_compile')) return; let fresh = false; g.traverse(m => { for (const a of [m.material].flat()) if (a && !seen.has(a.program || a) && !seen.has(a)) { seen.add(a); fresh = true; } }); if (!fresh) return; let done = false; const t0 = performance.now(); R.compileAsync(g, cam, scene).then(() => done = true, () => done = true); while (!done && performance.now() - t0 < 1500) yield 'wait'; }
function* make(q, J) {
  let t = tiles.get(q.id); const id = q.id;
  if (!t) {
    t = J.t = { id, g: new T.Group(), fine: false }; t.g.userData.tile = 1; t.ground = yield* run((job.now = 'ground', ground.tile(q.ti, q.tj, q.size)), 'ground'); t.g.add(t.ground); t.dg = new T.Group(); t.g.add(t.dg); const b = t.b = yield* run((job.now = 'walls', build.tile(id, t.dg, false)), 'walls'); if (b.mesh) t.g.add(b.mesh); t.segs = b.segs; fronts(id, b.houses); yield* warm(t.g);
    scene.add(t.g); tiles.set(id, t); W.flag(id, true); const g = new T.Group(); yield* run((job.now = 'green', green.tile(id, g)), 'green'); yield* warm(g); t.g.add(g); t.sg = new T.Group(); yield* run((job.now = 'street', street.tile(id, t.sg, b, q.fine)), 'street'); yield* warm(t.sg); t.g.add(t.sg);
  } else {
    const o = t.ground; t.ground = yield* run((job.now = 'ground', ground.tile(q.ti, q.tj, q.size)), 'ground'); t.g.add(t.ground); t.g.remove(o); wipeGround(o);
    const s = new T.Group(); yield* run((job.now = 'street', street.tile(id, s, t.b, q.fine)), 'street'); yield* warm(s); t.g.add(s); t.g.remove(t.sg); wipe(t.sg); t.sg = s;
  }
  if (q.fine && !t.fine) { const d = new T.Group(); for (const D of DETAIL) try { const f = D.slices || D.steps; job.now = D.name || 'detail'; yield* run(f ? f(id, d, t.b) : D.tile(id, d, t.b), D.name); } catch (e) { console.error('detail', D.name, e); } yield* warm(d); t.g.add(d); t.g.remove(t.dg); wipe(t.dg); t.dg = d; } else if (!q.fine && t.fine) { t.g.remove(t.dg); wipe(t.dg); t.dg = new T.Group(); t.g.add(t.dg); }
  t.fine = q.fine; t.size = q.size; stats.built++;
}
function work(budget) {
  const t0 = performance.now(); while (performance.now() - t0 < budget) {
    if (!job) { const q = queue.shift(); if (!q) break; job = { q }; job.run = make(q, job); }
    const t1 = performance.now(); let r; try { r = job.run.next(); } catch (e) { console.error('tile', job.q.id, e); r = { done: true }; if (!tiles.has(job.q.id)) abandon(); } const ms = performance.now() - t1; if (ms > stats.slow) stats.slow = ms; if (stats.log && ms > 6) stats.log.push([job?.now || '?', ms]); if (r.done) job = null; else if (r.value === 'wait') break;
  }
  queue.busy = job ? 1 : 0;
}
const near9 = () => { const ti = Math.floor((bike.x - W.X0) / TS), tj = Math.floor((bike.z - W.Z0) / TS); let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (tiles.get((tj + j) * W.TX + ti + i)?.fine) n++; return n; };
// For the tools: build everything that is wanted now
function settle() { for (let n = 0; n < 4000 && (queue.length || job); n++) work(50); }

// ---------- landing: swoop, mount, settle behind the bars ----------
// A place to set the bike down: on a street near x, z, clear of houses and lakes, not on a cliff path, not at the rim of the map. The nearest one that is all right, or else the least bad.
function spot(x, z, dock) {
  const tried = new Set(), o = [0, 0, 0, 0]; let best = null, bq = 1e9;
  const look = (e, s, side) => {
    along(e, s, o); const d = e.ow ? 1 : side || 1, off = Math.max(0, Math.min(e.w * .3, e.w / 2 - 1, besideParked(e))), px = o[0] - o[3] * off * d, pz = o[1] + o[2] * off * d, a = Math.atan2(o[2] * d, o[3] * d), sx = Math.sin(a), sz = Math.cos(a), up = Math.abs(W.h(px + sx * 2, pz + sz * 2) - W.h(px - sx * 2, pz - sz * 2)) / 4, rim = Math.min(px - W.X0, W.X1 - px, pz - W.Z0, W.Z1 - pz);
    let q = Math.hypot(px - x, pz - z) + Math.max(0, up - .16) * 900 + (rim < 170 ? 900 : 0) + (W.riverSD?.(px, pz) < 1 || inLake(px, pz) ? 3000 : 0); if (housed(px, pz, .7)) q += 2500; else for (const f of [1.5, 3, 5, 8]) if (housed(px + sx * f, pz + sz * f, .5)) { q += 420 / f; break; } if (q < bq) { bq = q; best = { x: px, z: pz, a, d, e }; } return q;
  };
  if (dock) { const n = nearest(x, z, 60, e => e === dock.e); if (n && look(n.e, n.s, n.side) < 60) return best; }
  // streets first, then lanes and tracks, then whatever there is; along each a few steps to both sides
  for (const [max, ok, more] of [[120, e => e.c > 1 && e.c < 8 && e.L > 12, 0], [600, e => e.c < 12, 60], [600, e => e.c < 14, 60], [2600, e => e.c > 1 && e.c < 12, 0]]) {
    for (let i = 0; i < 8; i++) { const n = nearest(x, z, max, e => !e.tu && !e.br && !tried.has(e) && ok(e)); if (!n || n.d > bq) break; tried.add(n.e); for (const u of [0, 8, -8, 20, -20, 40, -40, 80, -80]) { const s = n.s + u; if (s < 0 || s > n.e.L) continue; if (look(n.e, s, n.side) < n.d + Math.abs(u) + 12) break; } }
    if (bq < max + more) break;
  }
  return best;
}
// Inside a house, or nearer than r to its wall, by the true outline
function housed(x, z, r) {
  const ti = Math.floor((x - W.X0) / TS), tj = Math.floor((z - W.Z0) / TS), B = W.b;
  for (let j = Math.max(0, tj - 1); j <= Math.min(W.TZ - 1, tj + 1); j++) for (let i = Math.max(0, ti - 1); i <= Math.min(W.TX - 1, ti + 1); i++) for (let t = j * W.TX + i, k = W.bFirst[t]; k < W.bFirst[t + 1]; k++) {
    if (B.kind[k] === 8 || B.mh[k] > 2.5 || Math.hypot(B.x[k] - x, B.z[k] - z) > (B.w[k] + B.d[k]) / 2 + r + 4) continue; const O = W.outline(k); let c = false; for (let a = 0, b = O.length - 1; a < O.length; b = a++) { const [ax, az] = O[a], [bx, bz] = O[b], dx = bx - ax, dz = bz - az, q = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - dx * q, z - az - dz * q) < r) return true; if (az > z !== bz > z && x < dx * (z - az) / dz + ax) c = !c; } if (c) return true; }
  return false;
}
let lakes; function inLake(x, z) {
  lakes ||= W.water.filter(w => !w.r).map(w => { const r = w.p[0]; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of r) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); } return { r, a, b, c, d }; });
  for (const { r, a, b, c, d } of lakes) { if (x < a || x > c || z < b || z > d) continue; let q = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > z !== r[j][1] > z && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) q = !q; if (q) return true; } return false;
}
function land(x, z, instant) {
  const dock = W.docks.reduce((b, d) => { const l = Math.hypot(d.x - x, d.z - z); return l < 55 && l < (b?.l ?? 1e9) ? { d, l } : b; }, null)?.d; if (dock) { x = dock.x; z = dock.z; }
  const s0 = spot(x, z, dock); if (!s0) return false; const { x: px, z: pz, a, d } = s0;
  bike.place(px, pz, a, W.h(px, pz) + .6); { const s = Math.sin(a) * .55, c = Math.cos(a) * .55; bike.pitch = bike.slope = Math.atan((floor(px + s, pz + c, bike.y + 1).h - floor(px - s, pz - c, bike.y + 1).h) / 1.1); } st.walk = false; st.look = [0, 0]; st.back = 0; menu(null); release(); save.lands++; if (instant || calm) { ride(); return true; }
  const h = cam.position.y - bike.y; bike.model.visible = true; st.mode = 'dive'; document.body.dataset.mode = 'dive'; st.dive = { t: 0, p: 0, from: cam.position.clone(), aim: new T.Vector3(fly.x, fly.y ?? 0, fly.z), len: clamp(1.7 + Math.log(Math.max(1, h / 25)) * .42, 1.8, 4.2), side: d }; if (cam.position.distanceTo(st.dive.aim) < 1) st.dive.aim.set(px, bike.y, pz); return true;
}
function surprise() { const D = W.docks.filter(d => Math.hypot(d.x, d.z) < 3500), d = D[Math.random() * D.length | 0]; land(d.x, d.z); }
function ride() { st.mode = 'ride'; document.body.dataset.mode = 'ride'; st.dive = null; st.stillT = 0; bike.mount?.(1); if (!st.told && !STILL) { st.told = 1; ui.toast(touch ? L('დაადე ცერი, რომ წახვიდე. გაასრიალე, რომ მოუხვიო.', 'Rest your thumb to go. Slide it to steer.') : L('W პედალია, A და D უხვევს. H ყველაფერს გიხსნის.', 'W pedals, A and D steer. H explains the rest.'), 6500); } }
function go() { if (st.mode === 'fly') return; const P = st.walk || bike; Object.assign(fly, { x: P.x, z: P.z, y: bike.y, d: 26, yaw: P.a + Math.PI, pitch: .42, vx: 0, vz: 0, vyaw: 0, vpitch: 0, gd: 1300, ax: null, to: { pitch: .74 } }); st.walk = false; st.mode = 'fly'; document.body.dataset.mode = 'fly'; menu(null); release(); keep(); }
const eye = new T.Vector3(), aim = new T.Vector3(), p1 = new T.Vector3(), p2 = new T.Vector3(), eu = new T.Euler(0, 0, 0, 'YXZ'), qq = new T.Quaternion(), q2 = new T.Quaternion(), mat = new T.Matrix4(), UP = new T.Vector3(0, 1, 0);
function dive(dt) {
  const d = st.dive, b = bike, s = Math.sin(b.a), c = Math.cos(b.a);
  // the watching place: ahead of the bike, out over the road, turning slowly while the rider gets on
  const sw = .55 + d.p * .5; let r = 4.6; for (; r > 1.8 && walled(b.x + Math.sin(b.a + d.side * sw) * r, b.z + Math.cos(b.a + d.side * sw) * r, b.y + 1.6); r -= .4); r = d.r = d.r ? Math.min(r, d.r + dt) : r; const ox = Math.sin(b.a + d.side * sw) * r, oz = Math.cos(b.a + d.side * sw) * r; p1.set(b.x + ox, 0, b.z + oz); p1.y = Math.max(b.y + 1.55, floor(p1.x, p1.z, b.y + 2).h + 1.1); p2.set(b.x, b.y + 1.05, b.z);
  if (d.t < 1) { const wait = near9() < 5 && !(d.late > 7) || !b.rider && !(d.late > 25); d.late = (d.late || 0) + dt; const v = wait && d.t > .8 ? Math.max(.02, (.97 - d.t) * 1.2) : 1; d.t = Math.min(wait ? .975 : 1, d.t + dt / d.len * v); const e = smooth(d.t), y0 = Math.max(3, d.from.y - b.y), y1 = p1.y - b.y; aim.lerpVectors(d.aim, p2, Math.min(1, e * 1.5)); // first over the place, then down, for a flat path would run through houses; a bird's line, not a lift's: out to one side, banking, the view widening with the fall
    const k = d.sw = calm ? 0 : Math.sin(Math.PI * e), way = t => { const e = smooth(t), w = 1 - (1 - e) ** 2.2, y = .65 * Math.exp(Math.log(y0) * (1 - e) + Math.log(y1) * e) + .35 * (y1 + (y0 - y1) * (1 - e) ** 1.3), o = (calm ? 0 : Math.sin(Math.PI * e)) * y * .35 * d.side; cam.position.set(d.from.x + (p1.x - d.from.x) * w + c * o, b.y + y, d.from.z + (p1.z - d.from.z) * w - s * o); return cam.position; };
    // over the roofs, not through them: the line rises before it comes to a house
    let up = 0; for (let j = 5; j >= 0; j--) { const p = way(Math.min(1, d.t + j * .028)); up = Math.max(up, roofAt(p.x, p.z) + 1.2 - p.y); } const top = roofAt(cam.position.x, cam.position.z) + .6 - cam.position.y; d.lift = Math.max(top, ease(d.lift || 0, up, up > (d.lift || 0) ? 16 : 7, dt)); cam.position.y += d.lift; cam.lookAt(aim); cam.rotateZ(-.38 * k * k * d.side); b.mount?.(0); if (d.t >= 1) sound.dock?.(); }
  else { d.p += dt / (b.mount ? 2.5 : 1.1); const m = Math.min(1, d.p); b.mount?.(m); view(dt); qq.setFromEuler(eu); const k = smooth(clamp((d.p - .72) / .62, 0, 1)); cam.position.copy(p1); mat.lookAt(p1, p2, UP); q2.setFromRotationMatrix(mat);
    // swing round the outside of the rider to the saddle instead of flying through him
    if (k > 0) { const a0 = Math.atan2(ox, oz), a1 = b.a + Math.PI * d.side * .999, back = Math.hypot(eye.x - b.x, eye.z - b.z), da = a1 - a0, an = a0 + da * k, rr = r + (back - r) * k * k; cam.position.set(b.x + Math.sin(an) * rr, p1.y + (eye.y - p1.y) * k, b.z + Math.cos(an) * rr); cam.position.lerp(eye, smooth(clamp((k - .55) / .45, 0, 1))); aim.copy(p2); aim.x += s * 14 * k * k; aim.z += c * 14 * k * k; aim.y += k * .4; mat.lookAt(cam.position, aim, UP); q2.setFromRotationMatrix(mat).slerp(qq, smooth(clamp((k - .5) / .5, 0, 1))); }
    cam.quaternion.copy(q2); b.model.visible = st.view === 1 || k < .62; if (k >= 1) ride(); }
}
function skipDive() { const d = st.dive; if (d && d.t >= 1 && d.p > .1) d.p = Math.max(d.p, .72); }

function view(dt) {
  const b = bike, sh = st.back ? Math.PI : 0, look = st.look, wob = Math.sin(b.cad) * .012 * (b.stand + .25) * Math.min(1, b.v / 3), go = calm ? 0 : Math.min(1, b.v / 5) * (b.coast ? .35 : 1), bob = Math.sin(b.cad * 2) * .007 * go + (Math.sin(st.t * 37) + Math.sin(st.t * 53.7)) * .0011 * go * (b.rough || 0), sway = Math.sin(b.cad) * .0032 * go;
  if (st.walk) { const w = st.walk; eye.set(w.x, w.y + 1.66 + Math.sin(w.ph * 2) * .025, w.z); eu.set(look[1], w.a + Math.PI + look[0], 0); }
  else if (st.view === 0) { const s = Math.sin(b.a), c = Math.cos(b.a), back = .3 - b.stand * .16; eye.set(b.x - s * back + c * (b.lean * -.42 + wob), b.y + 1.56 + bob + b.stand * .14 - Math.abs(b.lean) * .16 + b.wheelie * .16 - b.bump * .09 - (calm ? 0 : (b.dive || 0) * .25 - (b.sus || 0) * .02), b.z - c * back - s * (b.lean * -.42 + wob)); eu.set(b.pitch * .8 + b.wheelie * .75 - .13 - (calm ? 0 : (b.dive || 0) * .35) + look[1] + b.bump * .03 + bob * .35, b.a + Math.PI + look[0] + sh + sway * .5, -b.lean * .5 * (sh ? -1 : 1) + sway); }
  else { const a = b.a + look[0] + sh; let r = 4.3; for (; r > 1.6 && walled(b.x - Math.sin(a) * r, b.z - Math.cos(a) * r, b.y + 2); r -= .45); eye.set(b.x - Math.sin(a) * r, 0, b.z - Math.cos(a) * r); eye.y = Math.max(b.y + 2.05 - look[1] * 3, floor(eye.x, eye.z, b.y + 1).h + .6); st.cy = st.cy === undefined || Math.abs(st.cy - eye.y) > 4 ? eye.y : ease(st.cy, eye.y, 8, dt); eye.y = st.cy; eu.set(-.17 + look[1] * .6 + b.pitch * .55, a + Math.PI, 0); }
}
// Is this point inside a house?
// The highest roof over a place, -1e9 in the open
function roofAt(x, z) { const t = tileOf(x, z), B = W.b; let h = -1e9; for (let g = 0; g < 5; g++) { const q = g ? tileOf(x + (g < 3 ? g * 60 - 90 : 0), z + (g > 2 ? g * 60 - 210 : 0)) : t; if (g && q === t || !(q >= 0 && q < W.TX * W.TZ)) continue; for (let i = W.bFirst[q]; i < W.bFirst[q + 1]; i++) { const y = B.y[i] + B.h[i]; if (B.kind[i] === 8 || y <= h) continue; const ux = x - B.x[i], uz = z - B.z[i]; if (ux > 70 || ux < -70 || uz > 70 || uz < -70) continue; const a = B.a[i], c = Math.cos(a), s = Math.sin(a); if (Math.abs(ux * c + uz * s) < B.w[i] / 2 + .8 && Math.abs(uz * c - ux * s) < B.d[i] / 2 + .8) h = y; } } return h; }
function walled(x, z, y) { const t = tileOf(x, z), B = W.b; for (let g = 0; g < 5; g++) { const q = g ? tileOf(x + (g < 3 ? g * 50 - 75 : 0), z + (g > 2 ? g * 50 - 175 : 0)) : t; /* a house belongs to one tile and may stand in two */ if (g && q === t || !(q >= 0 && q < W.TX * W.TZ)) continue; for (let i = W.bFirst[q]; i < W.bFirst[q + 1]; i++) { if (B.kind[i] === 8 || B.y[i] + B.h[i] < y || B.mh[i] > 3) continue; const a = B.a[i], c = Math.cos(a), s = Math.sin(a), ux = x - B.x[i], uz = z - B.z[i]; if (Math.abs(ux * c + uz * s) < B.w[i] / 2 + .25 && Math.abs(-ux * s + uz * c) < B.d[i] / 2 + .25) return true; } } return false; }

// ---------- the clock ----------
let last = 0, fps = 60, acc = 0, cnt = 0, scale = 1, good = 0, ceiling = 3, shN = 0, next = 0, busy = 0;
function loop(now) { requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (document.hidden || st.lost) return; const t0 = performance.now(), q = clock.begin(); frame(Math.min(.05, raw)); clock.end(q); busy += (Math.max(performance.now() - t0, clock.ms) - busy) * .05; if (raw < .5) adapt(raw); }
// How long the graphics card itself needs, where the browser tells: a screen that shows 60 pictures a second says nothing about what is to spare
const clock = { ms: 0, n: 0, open: null, begin() { const gl = R.getContext(), x = this.x ??= gl.getExtension('EXT_disjoint_timer_query_webgl2') || 0; if (!x) return; if (this.open) { if (gl.getQueryParameter(this.open, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(x.GPU_DISJOINT_EXT)) { const m = gl.getQueryParameter(this.open, gl.QUERY_RESULT) / 1e6; this.ms = this.ms ? this.ms + (m - this.ms) * .3 : m; } gl.deleteQuery(this.open); this.open = null; } return; } if (++this.n % 12) return; const q = gl.createQuery(); gl.beginQuery(x.TIME_ELAPSED_EXT, q); return q; }, end(q) { if (q) { R.getContext().endQuery(this.x.TIME_ELAPSED_EXT); this.open = q; } } };
// Quality follows measured speed. The sharpness may change at any time, a little; another level means new shaders, so it waits until nobody would notice: the rider stands, or a page is open.
// A level that proved too heavy is not tried again.
function adapt(raw) {
  const calmNow = st.menu && st.menu !== 'photo' || (st.mode === 'ride' ? Math.abs(bike.v) < .3 && st.stillT > 1.2 : st.mode === 'fly' && !st.grab && Math.hypot(fly.vx, fly.vz) < fly.d * .01 && Math.abs(fly.vyaw) < .02);
  if (next && calmNow) { const up = next > 0; save.lvl = LEVELS[clamp(LEVELS.indexOf(level()) + next, 0, 3)]; if (up || scale < .85) scale = up ? 1 : .85; next = good = acc = cnt = 0; applyLevel(); return; }
  if (st.menu || st.mode === 'load' || st.mode === 'dive' || queue.length > 6) { acc = cnt = 0; return; } acc += raw; cnt++; if (acc < 2) return; fps = cnt / acc; acc = cnt = 0; const o = scale, i = LEVELS.indexOf(level()), auto = !QUAL[save.quality];
  if (fps < 42) { good = 0; if (scale > .72) scale = Math.max(.7, scale * .86); else { if (auto && i > 0) { ceiling = i - 1; next = -1; } scale = Math.max(.5, scale * .9); } }
  else if (fps > 54) { if (scale < 1) scale = Math.min(1, scale * 1.07); else if (auto && busy < 9 && i < Math.min(ceiling, touch ? 1 : 3)) { if (++good > 5) next = 1; } if (next < 0) next = 0; } else { good = 0; if (next > 0) next = 0; }
  if (Math.abs(o - scale) > .015) size();
}
function applyLevel() { const l = level(); for (const o of [post, glow, people, cars, street, green, ground, build, sky, ...extra]) if (typeof o.quality === 'function') o.quality(l); else if ('quality' in o) o.quality = l; wanted.key = ''; size(); keep(); }
function size() { const w = innerWidth, h = innerHeight; if (!w || !h) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, qual().px) * scale); R.setSize(w, h, false); post?.size?.(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }

const POSTS = [null, null, null];
const Me = { x: 0, z: 0, y: 0, v: 0, on: false }, C = { x: 0, z: 0, y: 0 }, feed = { cars: null, people: null, river: 0, area: '', h: 0, hour: null, eye: null }, tone = { v: 0, gas: 0, air: false, fly: false, rough: false, skid: 0, river: 0, scene: feed }, info = { high: 0, hour: null, v: 0, dt: 0 };
function frame(dt) {
  if (st.menu === 'map') { screen.tick(dt); sound.update(dt, tone); return; }
  const shooting = st.menu === 'photo', paused = !!st.menu; if (!paused) { st.t += dt; shared.uTime.value = st.t; } gamepad();
  if (!st.hold) { st.lookT -= dt; if (st.lookT < 0 && bike.v > 1 && !st.walk) { const k = Math.exp(-dt * 2.4); st.look[0] *= k; st.look[1] *= k; } }
  if (st.mode === 'ride' && !paused) pedal(dt);
  const b = bike, P = st.walk || b; let h = 0; if (st.mode !== 'dive') b.model.visible = st.mode === 'fly' ? fly.d < 160 : shooting || st.view === 1 || !!st.walk; b.pose(st.mode === 'dive' && st.dive.t >= 1 ? Math.min(1, st.dive.p) : undefined);
  if (shooting) { lens(dt); h = Math.max(0, cam.position.y - W.h(cam.position.x, cam.position.z)); want(cam.position.x, cam.position.z, h < 700); }
  else if (st.mode === 'fly') { flight(dt); h = cam.position.y - W.h(cam.position.x, cam.position.z); want(fly.x, fly.z, fly.d < 900, -Math.sin(fly.yaw), -Math.cos(fly.yaw)); }
  else if (st.mode === 'dive') { dive(dt); if (st.mode === 'dive') want(b.x, b.z, true, Math.sin(b.a), Math.cos(b.a)); h = cam.position.y - b.y; }
  else if (st.mode === 'ride') { view(dt); cam.position.copy(eye); cam.quaternion.setFromEuler(eu); want(P.x, P.z, true, Math.sin(P.a), Math.cos(P.a)); }
  if (newFrame(st.mode === 'ride', job || queue.length)) work(st.mode === 'ride' ? b.v < .5 ? 6 : 3.5 : st.mode === 'dive' ? 8 : 6);
  const nr = h > 40 ? Math.min(20, h * .04) : shooting || st.mode === 'dive' ? .12 : .3, fv = shooting ? ph.fov : tall(st.mode === 'ride' && st.view === 0 ? 67 + Math.min(12, b.v * .9) : st.mode === 'dive' ? 58 + 16 * (st.dive.sw || 0) : 58), f2 = shooting ? fv : ease(cam.fov, fv, 3, dt); if (Math.abs(cam.near - nr) > nr * .1 || Math.abs(cam.fov - f2) > .02) { cam.near = nr; cam.fov = f2; cam.updateProjectionMatrix(); }
  Me.x = P.x; Me.z = P.z; Me.y = P.y; Me.a = P.a; Me.v = st.walk ? 0 : b.v; Me.on = st.mode === 'ride'; const E = shooting ? cam.position : st.mode === 'fly' ? fly : P; C.x = E.x; C.z = E.z; C.y = E.y || 0; const life = h < 260; cars.group.visible = life; if (people.group) people.group.visible = h < 105; else for (const s of people.sets) s.visible = h < 105;
  if (!paused && life) { street.update(st.t, cam.position); if ((st.pk = (st.pk || 0) - dt) < 0) { st.pk = .7; cars.park(C); } cars.update(dt, st.t, C, Me); people.update(dt, C, Me); if (cars.honked) { sound.horn(1, cars.honked); if (Math.hypot(cars.honked.x - P.x, cars.honked.z - P.z) < 25) st.honked = 1; } } marks.update(st.t, cam.position); for (const x of extra) x.update(st.t, cam.position, h);
  if ((st.lod = (st.lod || 0) - dt) < 0) { st.lod = .3; const q = qual(); build.lod(cam.position, q.lod * 1.2); parts.roofs?.lod(cam.position, q.lod); green.lod(cam.position, q.tr); const on = shared.uNight.value > .2; if (on !== st.lit || (st.nl = (st.nl || 0) + 1) % 4 === 0) { st.lit = on; scene.traverse(nightly); } }
  scene.fog.density = (h > 60 ? .000075 - .000022 * smooth(clamp((h - 150) / 1300, 0, 1)) : .00016) * (sky.hour.night ? 1.25 : 1); sky.follow(st.mode === 'fly' && !shooting ? aim.set(fly.x, W.h(fly.x, fly.z), fly.z) : h > 60 && !shooting ? aim.set(b.x, b.y, b.z) : cam.position, h); if (!st.dry) shine(h, dt);
  const every = qual().sh; R.shadowMap.autoUpdate = every < 2 || STILL || shN++ % every === 0; info.high = h; info.hour = sky.hour; info.v = st.mode === 'dive' ? 20 : st.mode === 'fly' ? Math.min(20, Math.abs(fly.vyaw) * 8 + Math.hypot(fly.vx, fly.vz) / fly.d * 9) : b.v; info.swoop = st.mode === 'dive' && st.dive.t < 1; info.dt = dt; R.info.reset(); if (!st.dry) post.render(scene, cam, st.mode === 'ride' && st.view === 0 && !st.walk && !st.back && !shooting ? cockpit : null, info);
  if (st.mode === 'fly' && !paused) place(); if (st.mode === 'ride' && !paused) hud(dt);
  st.riverD = st.mode === 'ride' ? riverDist(P.x, P.z) : 999; feed.cars = cars.list; feed.people = people.list; feed.h = h; feed.hour = sky.hour; feed.eye = cam; feed.area = st.areaId; feed.river = tone.river = Math.max(0, 1 - st.riverD / 90); tone.v = st.mode === 'ride' && !paused && !st.walk ? b.v : 0; tone.gas = K.gas; tone.brake = st.mode === 'ride' && !paused ? K.brake : 0; tone.cobbles = b.near?.e && b.near.d < b.near.e.w / 2 && surface?.(b.near.e)?.cob ? 1 : 0; tone.air = b.air; tone.fly = st.mode !== 'ride'; tone.rough = b.off; tone.skid = paused ? 0 : b.skid; sound.update(dt, tone);
}
// Light of lamps and shops round the eye, and the bicycle's own lamp
const ray0 = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0, on: false }; function shine(h, dt) { const s = Math.sin(bike.a), c = Math.cos(bike.a), k = Math.cos(bike.pitch || 0), y = Math.sin(bike.pitch || 0); Object.assign(ray0, { x: bike.x + s * .75, y: bike.y + 1, z: bike.z + c * .75, dx: s * k * .995, dy: y - .1, dz: c * k * .995, on: st.mode === 'ride' && !st.walk }); glow.update(sky.p, h, cam, ray0, dt); }
const nightly = m => { if (m.userData.night) m.visible = st.lit; };
function pedal(dt) {
  const k = keys, P = pad; K.gas = Math.max(k.KeyW || k.ArrowUp ? 1 : 0, P.gas, G.gas); K.brake = Math.max(k.KeyS || k.ArrowDown ? 1 : 0, P.brake, P.hand, G.brake); if (P.hand) K.gas = 0; K.steer = clamp((k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + P.steer + G.steer, -1, 1); K.stand = k.ShiftLeft || k.ShiftRight || G.stand ? 1 : 0; K.wheelie = k.KeyQ || P.wheelie || G.wheelie ? 1 : 0; K.hop = st.hop; st.hop = 0; st.back = k.KeyC || G.back ? 1 : 0;
  if (st.walk) walkStep(dt); else {
    const x = bike.x, z = bike.z; rim(dt); bike.step(dt, K, env); if (W.quayAt?.(bike.x, bike.z) && !bike.on && !bike.air) { bike.x = x; bike.z = z; bike.v *= -.2; bike.y = floor(x, z, bike.y + .4).h; }
    if (bike.crash > 2.5) { sound.crash(Math.min(1, bike.crash / 9)); if (bike.hitCar && st.t - (st.hornT || -9) > 3) { st.hornT = st.t; sound.horn(1, bike.hitCar); } bike.crash = 0; } bike.hitCar = null; if (bike.bump > .25 && !st.bumped) { st.bumped = 1; sound.land(bike.bump); } if (bike.bump < .1) st.bumped = 0;
  }
  tally(dt);
}
// The map ends softly: the last 90 m before the rim hold the bike back like deep grass, only when it heads outwards, and a line says why
const edge = (x, z) => Math.min(x - W.X0, W.X1 - x, z - W.Z0, W.Z1 - z);
const goesOut = (x, z, dx, dz) => { const E = [[x - W.X0, -dx], [W.X1 - x, dx], [z - W.Z0, -dz], [W.Z1 - z, dz]]; let m = 1e9, o = 0; for (const [d, v] of E) if (d < m) { m = d; o = v; } return o; };
function rimSay() { if (st.t - (st.rimT ?? -99) < 14) return; st.rimT = st.t; ui.toast(L('რუკა აქ მთავრდება. იქით მხოლოდ მთებია, მობრუნდი.', 'The map ends here. Beyond are only hills, turn back.'), 4200); }
function rim(dt) { const d = edge(bike.x, bike.z); if (d > 165) return; const s = Math.sign(bike.v || 1), o = goesOut(bike.x, bike.z, Math.sin(bike.a) * s, Math.cos(bike.a) * s); if (o <= .05) return; const top = Math.max(0, (d - 72) * .11) / o; if (d < 76) { bike.v = 0; rimSay(); return; } if (Math.abs(bike.v) > top) { bike.v = ease(bike.v, top * s, 2.6, dt); rimSay(); } }
let ccam; function cockpit() {
  ccam ||= new T.PerspectiveCamera(60, 1, .02, 6); const b = bike, lk = st.look, dt = info.dt; ccam.aspect = cam.aspect; ccam.fov = cam.fov; ccam.updateProjectionMatrix(); ccam.position.set(0, 0, 0); ccam.quaternion.setFromEuler(eu.set(-.13 + lk[1], lk[0], -b.lean * .5, 'YXZ'));
  const g = b.bars; // low and small, as a rider who looks down the road sees them; on upright screens far enough away for both hands to fit
  const far = Math.max(1, Math.min(1.45, .56 / (Math.tan(ccam.fov * Math.PI / 360) * ccam.aspect))); g.position.set(Math.sin(b.cad) * .004, (-.605 - b.stand * .1) * far + b.wheelie * .1 + b.bump * .02 + Math.sin(st.t * 31) * .0008 * Math.min(1, b.v / 6), -.665 * far + b.stand * .08); g.rotation.set(-.02, -b.steer * .75, -b.lean * .82, 'YXZ');
  const D = sky.dir, a = -(b.a + Math.PI); b.cl.position.set(D.x * Math.cos(a) + D.z * Math.sin(a), D.y, -D.x * Math.sin(a) + D.z * Math.cos(a)); if (!(st.shade >= 0)) st.shade = 1; st.shade = ease(st.shade, shadeAt() ? .12 : 1, 6, dt); b.cl.color.copy(sky.light.color); b.cl.intensity = sky.light.intensity * st.shade; b.ch.color.copy(sky.hemi.color); b.ch.intensity = sky.hemi.intensity * 1.2 + shared.uNight.value * .25; b.cock.environment = scene.environment; b.cock.environmentIntensity = scene.environmentIntensity * .85; R.clearDepth(); const au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.render(b.cock, ccam); R.shadowMap.autoUpdate = au;
  if ((st.dq = (st.dq || 0) - dt) < 0) { st.dq = .2; b.display(b.v * 3.6, b.trip, new Date().toTimeString().slice(0, 5), shared.uNight.value > .3); }
}
// Is a house between the rider and the sun? Walks towards the sun over the walls of near tiles.
function shadeAt() { if ((st.shq = (st.shq || 0) - 1) > 0) return st.shv; st.shq = 10; const D = sky.dir, hl = Math.hypot(D.x, D.z) || 1e-3; st.shv = false; for (let s = 2; s < 90; s += 4) if (walled(bike.x + D.x / hl * s, bike.z + D.z / hl * s, bike.y + 1.3 + D.y / hl * s)) return st.shv = true; return false; }
const riverDist = (x, z) => { if ((riverDist.n = (riverDist.n || 0) - 1) > 0) return riverDist.v; riverDist.n = 12; let d = 1e9; for (const p of W.city.river) d = Math.min(d, Math.hypot(p[0] - x, p[1] - z)); return riverDist.v = d; };

function walkStep(dt) { const w = st.walk, sp = (K.gas - K.brake * .6) * (K.stand ? 4.4 : 1.9); w.a -= K.steer * dt * 1.9; if (sp) w.ph += dt * (K.stand ? 7 : 4.6); let x = w.x + Math.sin(w.a) * sp * dt, z = w.z + Math.cos(w.a) * sp * dt; w.on = floor(w.x, w.z, w.y + .5).on; const h = bike.bumpInto(x, z, env, w, .32); if (h) { x = h.x; z = h.z; } if (W.quayAt?.(x, z) && !floor(x, z, w.y + .5).on) { x = w.x; z = w.z; } if (edge(x, z) < 72 && edge(x, z) < edge(w.x, w.z)) { x = w.x; z = w.z; rimSay(); } st.walkD += Math.hypot(x - w.x, z - w.z); w.x = x; w.z = z; w.y = ease(w.y, floor(x, z, w.y + .5).h, 14, dt); }
function onoff() { if (st.mode !== 'ride') return; if (st.walk) { if (Math.hypot(st.walk.x - bike.x, st.walk.z - bike.z) < 3.5) { st.walk = false; st.look = [0, 0]; } else ui.toast(L('ველოსიპედი შორს დაგრჩა', 'Your bike is too far away')); } else if (Math.abs(bike.v) < 2) { bike.v = 0; st.walk = { x: bike.x - Math.cos(bike.a), z: bike.z + Math.sin(bike.a), y: bike.y, a: bike.a, ph: 0 }; st.look = [0, 0]; } else ui.toast(L('ჯერ გააჩერე', 'Stop first')); }
function ring() { sound.start(); sound.bell(); if (st.mode !== 'ride') return; st.bells = st.t - (st.bellT ?? -9) < 1.4 ? st.bells + 1 : 1; st.bellT = st.t; for (const c of people.list) if (Math.hypot(c.x - bike.x, c.z - bike.z) < 14) { c.wave = 1.6; st.waved = 1; } }

// ---------- what counts as a find ----------
const S = {}; function tally(dt) {
  const b = bike, P = st.walk || b, v = Math.abs(b.v), quiet = !st.walk && v < .3, T1 = (k, ok) => st[k] = ok ? st[k] + dt : 0; T1('wheelieT', b.wheelie > .35 && v > 1); T1('skidT', b.skid >= 1); T1('stillT', quiet); T1('slowT', !st.walk && v > .3 && v < 1.39); T1('backT', st.back && v > 1); T1('offT', b.off && v > 1.5 && !st.walk);
  if ((st.fq = (st.fq || 0) - dt) > 0) return; const q = .25 + Math.max(0, -st.fq); st.fq = .25; const n = nearest(P.x, P.z, 14, e => !e.tu && e.c < 15), e = n?.e, on = n && n.d < e.w / 2 + 1.2, T2 = (k, ok) => st[k] = ok ? st[k] + q : 0; st.streetEn = on && e.n ? W.streetName(e.n, 'en') : '';
  T2('wrongT', on && e.ow && e.c < 8 && v > 2 && (Math.sin(b.a) * n.dx + Math.cos(b.a) * n.dz) < -.6); const sp = nearest(P.x, P.z, 3, e => e.c === 14); T2('stepT', !!sp && v > .8 && !st.walk); const sg = W.sig.get(tileOf(b.x, b.z)); T2('lightT', quiet && sg?.some(s => Math.hypot(s[0] - b.x, s[1] - b.z) < 24));
  if (on && e.n && e.c < 12 && save.streets.length < 400 && !save.streets.includes(e.n)) save.streets.push(e.n); if (b.on && riverDist(P.x, P.z) < 40 && !save.bridges.some(p => Math.hypot(p[0] - P.x, p[1] - P.z) < 170)) save.bridges.push([P.x | 0, P.z | 0]); W.city.points.subway_station.forEach((p, i) => { if (Math.hypot(p[0] - P.x, p[1] - P.z) < 45 && !save.metros.includes(i)) save.metros.push(i); });
  save.odo = b.odo; if ((st.kp = (st.kp || 0) + 1) % 40 === 0) keep();
  Object.assign(S, st, { on: true, v, y: P.y, air: b.air, landed: b.landed || 0, odo: b.odo, hour: save.hour, bridge: !!b.on, street: st.streetEn, streets: save.streets.length, metros: save.metros.length, bridges: save.bridges.length, found: save.found.length, to: (x, z) => Math.hypot(x - P.x, z - P.z), crit: id => critters[id] ? Math.hypot(critters[id][0] - P.x, critters[id][1] - P.z) : 1e9, sea: seaDist(P.x, P.z) }); b.landed = 0;
  for (const f of FINDS) if (!save.found.includes(f.id) && f.t(S)) { save.found.push(f.id); keep(); sound.find(); ui.found(f); if (['sameba', 'sioni', 'metekhi', 'kashveti', 'anchi', 'makhata', 'pantheon'].includes(f.id)) sound.church(.8); st.fq = 1.2; break; }
}
let seaP; const seaDist = (x, z) => { if (!seaP) { let m = 0; for (const w of W.water) { if (w.r) continue; let a = 0; const r = w.p[0]; for (let i = 0; i < r.length; i++) { const q = r[(i + 1) % r.length]; a += r[i][0] * q[1] - q[0] * r[i][1]; } if (Math.abs(a) > m) { m = Math.abs(a); seaP = r; } } } let d = 1e9; for (const p of seaP) d = Math.min(d, Math.hypot(p[0] - x, p[1] - z)); return d; };

// ---------- over the city ----------
function flight(dt) {
  const f = fly, still = !!st.menu; if (f.to) { f.pitch = ease(f.pitch, f.to.pitch, 1.6, dt); if (Math.abs(f.pitch - f.to.pitch) < .01) f.to = null; }
  if (!still) { const k = (a, b) => keys[a] || keys[b] ? 1 : 0, s = f.d * 2.6 * dt, u = clamp(k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') - G.ly, -1, 1), r = clamp(k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + G.steer, -1, 1); if (u || r) push(-r * s, u * s); f.vyaw += ((keys.KeyQ ? 1 : 0) - (keys.KeyE ? 1 : 0) - G.rx) * dt * 5; f.vpitch += G.ry * dt * 3; const z = (keys.Minus || keys.KeyX ? 1 : 0) - (keys.Equal || keys.KeyZ ? 1 : 0) + G.brake - G.gas; if (z) { f.gd = clamp(f.gd * Math.exp(z * dt * 1.6), 60, 17000); f.ax = null; } }
  // what is let go of glides on and slows down
  const hold = st.grab ? 0 : 1, fr = Math.exp(-dt * 3.4); f.x += f.vx * dt * hold; f.z += f.vz * dt * hold; f.vx *= fr; f.vz *= fr; f.yaw += f.vyaw * dt * hold; f.pitch = clamp(f.pitch + f.vpitch * dt * hold, .14, 1.52); const fr2 = Math.exp(-dt * 5); f.vyaw *= fr2; f.vpitch *= fr2;
  const d0 = f.d; f.d = Math.exp(ease(Math.log(f.d), Math.log(f.gd), f.to ? 1.5 : 6, dt)); if (f.ax !== null) { const k = f.d / d0; f.x = f.ax + (f.x - f.ax) * k; f.z = f.az + (f.z - f.az) * k; }
  // past the rim the flight is drawn back like on a spring instead of hitting glass
  { const m = 200, bx = clamp(f.x, W.X0 + m, W.X1 - m), bz = clamp(f.z, W.Z0 + m, W.Z1 - m); if (bx !== f.x || bz !== f.z) { const give = Math.min(900, f.d * .25), k = Math.exp(-dt * 5), ox = clamp(f.x - bx, -give, give), oz = clamp(f.z - bz, -give, give); if (Math.hypot(f.x - bx, f.z - bz) > give * .3) rimSay(); f.x = bx + (st.grab ? ox : ox * k); f.z = bz + (st.grab ? oz : oz * k); f.vx *= k; f.vz *= k; f.ax = null; } }
  f.y = f.y === undefined ? W.h(f.x, f.z) : ease(f.y, W.h(f.x, f.z), 3, dt); const c = Math.cos(f.pitch) * f.d; cam.position.set(f.x + Math.sin(f.yaw) * c, f.y + Math.sin(f.pitch) * f.d, f.z + Math.cos(f.yaw) * c); cam.position.y = Math.max(cam.position.y, W.h(cam.position.x, cam.position.z) + 8); cam.lookAt(f.x, f.y, f.z);
}
const turnXZ = (dx, dy) => { const s = Math.sin(fly.yaw), c = Math.cos(fly.yaw); return [-c * dx - s * dy, s * dx - c * dy]; };
function push(dx, dy) { const [x, z] = turnXZ(dx, dy); fly.vx += x * 1.3; fly.vz += z * 1.3; fly.ax = null; }
function drag(dx, dy, ms) { const [x, z] = turnXZ(dx, dy); fly.x += x; fly.z += z; const k = 1000 / Math.max(8, ms); fly.vx = fly.vx * .6 + x * k * .4; fly.vz = fly.vz * .6 + z * k * .4; fly.ax = null; fly.to = null; }
function turn(da, dp, ms) { fly.yaw += da; fly.pitch = clamp(fly.pitch + dp, .14, 1.52); const k = 1000 / Math.max(8, ms); fly.vyaw = da * k * .5; fly.vpitch = dp * k * .5; fly.to = null; }
function zoom(k, px, py) { const q = px === undefined ? null : ray(px, py); fly.gd = clamp(fly.gd * k, 60, 17000); if (q) { fly.ax = q.x; fly.az = q.z; } else fly.ax = null; fly.to = null; }
function ray(px, py) { const p = cam.position.clone(), v = new T.Vector3(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2, .5).unproject(cam).sub(p).normalize(); for (let i = 0; i < 900; i++) { const h = p.y - W.h(p.x, p.z); if (h < 1) return p; p.addScaledVector(v, Math.max(1.5, h * .35)); if (p.x < W.X0 || p.x > W.X1 || p.z < W.Z0 || p.z > W.Z1) return null; } return null; }
// Upright screens see a wider slice, otherwise the street shrinks to a slit
const tall = f => cam.aspect >= 1 ? f : Math.min(f + 20, Math.max(f, Math.atan(.47 / cam.aspect) * 114.6));
const tags = []; function labels() { const mk = (s, small) => { const b = document.createElement('button'); b.className = small ? 'tag s' : 'tag'; b.textContent = L(s.ka, s.en); b.hidden = true; b.onclick = () => { sound.start(); land(s.x, s.z); }; $('tags').append(b); tags.push({ b, s, small, w: 0 }); }; for (const s of SPOTS) mk(s); for (const s of AREAS) mk(s, 1); }
const vv = new T.Vector3(), used = []; function place() { used.length = 0; const W2 = innerWidth, H2 = innerHeight, foot = touch ? 150 : 96; for (const t of tags) { const { b, s, small } = t; vv.set(s.x, W.h(s.x, s.z) + 40, s.z).project(cam); const x = (vv.x + 1) / 2 * W2, y = (1 - vv.y) / 2 * H2 - 24, w = (t.w ||= 9 * b.textContent.length + 26) / 2 + 5; let ok = vv.z < 1 && x > w && x < W2 - w && y > 40 && y < H2 - foot && !(y < 74 && x > W2 - 100) && !(small && fly.d > 7600); if (ok) for (let i = 0; i < used.length; i += 3) if (Math.abs(used[i] - x) < w + used[i + 2] && Math.abs(used[i + 1] - y) < 37) { ok = false; break; } if (b.hidden === ok) { b.hidden = !ok; if (ok) t.w = b.offsetWidth; } if (ok) { used.push(x, y, w); b.style.transform = `translate(${x | 0}px,${y | 0}px) translate(-50%,-100%)`; } } }

// ---------- the camera in your hands ----------
const ph = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, fov: 58, frame: 'none', move: [0, 0, 0] };
function pickUp() { if (st.mode === 'ride') { const P = st.walk || bike, a = P.a + .55; ph.x = P.x + Math.sin(a) * 4.2; ph.z = P.z + Math.cos(a) * 4.2; for (let r = 4.2; r > 1.5 && walled(ph.x, ph.z, P.y + 2); r -= .5) { ph.x = P.x + Math.sin(a) * r; ph.z = P.z + Math.cos(a) * r; } ph.y = Math.max(P.y, W.h(ph.x, ph.z)) + 1.5; ph.yaw = a; ph.pitch = -.06; } else { eu.setFromQuaternion(cam.quaternion, 'YXZ'); ph.x = cam.position.x; ph.y = cam.position.y; ph.z = cam.position.z; ph.yaw = eu.y; ph.pitch = eu.x; } ph.roll = 0; ph.fov = 58; ph.hx = ph.x; ph.hz = ph.z; $('p-fov').value = ph.fov; $('p-roll').value = 0; photoBar(); }
function lens(dt) { const k = keys, m = ph.move, f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) - m[2] - G.ly, r = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + m[0] + G.steer, u = (k.KeyE ? 1 : 0) - (k.KeyQ ? 1 : 0) + m[1] + G.gas - G.brake, hg = Math.max(0, ph.y - W.h(ph.x, ph.z)), v = (2.2 + hg * .7) * (k.ShiftLeft || k.ShiftRight || G.stand ? 3.5 : 1) * dt, cp = Math.cos(ph.pitch); ph.yaw -= G.rx * dt * 1.4; ph.pitch = clamp(ph.pitch - G.ry * dt, -1.5, 1.5); const nx = ph.x + (-Math.sin(ph.yaw) * f * cp + Math.cos(ph.yaw) * r) * v, nz = ph.z + (-Math.cos(ph.yaw) * f * cp - Math.sin(ph.yaw) * r) * v; ph.x = clamp(nx, W.X0 + 60, W.X1 - 60); ph.z = clamp(nz, W.Z0 + 60, W.Z1 - 60); ph.y = clamp(ph.y + (u + Math.sin(ph.pitch) * f) * v, floor(ph.x, ph.z, ph.y + 1).h + .25, 6000); cam.position.set(ph.x, ph.y, ph.z); cam.quaternion.setFromEuler(eu.set(ph.pitch, ph.yaw, ph.roll, 'YXZ')); }
function photoBar() { ui.options($('p-hour'), HOURS.map(h => [h.id, L(h.ka, h.en)]), save.hour, hour); ui.options($('p-frame'), [['none', L('უჩარჩოდ', 'No frame')], ['card', L('ღია ბარათი', 'Postcard')], ['square', L('კვადრატი', 'Square')], ['wide', L('კინო', 'Cinema')]], ph.frame, v => { ph.frame = v; $('pframe').dataset.f = v; }); }
function snap() {
  if (st.menu !== 'photo') { act('photo'); } frame(0); const c = $('view'), cw = c.width, ch = c.height, F = ph.frame; let sw = cw, sh = ch; if (F === 'square') sw = sh = Math.min(cw, ch); else if (F === 'wide') { if (cw / ch > 2.39) sw = ch * 2.39; else sh = cw / 2.39; } const u = Math.max(sw, sh) / 1000, b = F === 'card' ? 26 * u : 0, foot = F === 'card' ? 78 * u : 0, o = document.createElement('canvas'); o.width = sw + 2 * b; o.height = sh + 2 * b + foot; const g = o.getContext('2d'); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, (cw - sw) / 2, (ch - sh) / 2, sw, sh, b, b, sw, sh);
  const [a, near] = st.mode === 'ride' ? where() : [L('თბილისი', 'Tbilisi'), '']; g.textBaseline = 'alphabetic'; if (F === 'card') { g.fillStyle = '#8e2b2b'; g.font = `700 ${30 * u}px "Borbali Serif",serif`; g.fillText(a, b, o.height - 48 * u, o.width * .62); g.fillStyle = '#6f5a4b'; g.font = `500 ${15 * u}px "Borbali Sans",sans-serif`; const osm = '© OpenStreetMap contributors', room = o.width - 2 * b - g.measureText(osm).width - 24 * u, hr = L(sky.hour.ka, sky.hour.en), full = [near, hr].filter(Boolean).join(' · '), line = [full, near, hr].find(t => t && g.measureText(t).width < room); if (line) g.fillText(line, b, o.height - 22 * u); g.textAlign = 'right'; g.fillText(osm, o.width - b, o.height - 22 * u); } else { g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 5 * u; g.textAlign = 'right'; g.font = `500 ${12 * u}px "Borbali Sans",sans-serif`; g.fillText('© OpenStreetMap contributors', o.width - 12 * u, o.height - 11 * u); }
  let url; try { url = o.toDataURL('image/jpeg', .93); } catch { return; } $('shot').src = url; $('shot').alt = a; sound.start(); sound.shutter(); st.photos++; if (save.hour === 'night') st.nightPhotos++; menu('print');
}

// ---------- plate, map window ----------
const nearestOf = (L2, x, z) => { let b = null, d = 1e9; for (const q of L2) { const l = Math.hypot(q.x - x, q.z - z); if (l < d) { d = l; b = q; } } return [b, d]; }, ALL = [...SPOTS, ...AREAS];
function where() { const P = st.mode === 'fly' ? fly : st.walk || bike, n = nearest(P.x, P.z, 45, e => e.n > 0 && e.c < 11 && !e.tu), a = n ? W.streetName(n.e.n, save.lang) : '', x = n && nearest(P.x, P.z, 90, e => e.n > 0 && e.c < 9 && !e.tu && e.n !== n.e.n), [ar, d] = nearestOf(ALL, P.x, P.z), an = d < 2600 ? L(ar.ka, ar.en) : L('თბილისი', 'Tbilisi'); st.areaId = ar?.id; return a ? [a, (x ? L(`${W.streetName(x.e.n, save.lang)}, `, `near ${W.streetName(x.e.n, save.lang)}, `) : '') + an] : [an, '']; }
let hq = 0, nq = 0, pts = []; function hud(dt) { ui.speed(st.walk ? 0 : bike.v); if ((hq -= dt) > 0) return; hq = .066; const P = st.walk || bike; if ((nq -= .066) < 0) { nq = .45; const [a, b] = where(); ui.plate(a, b); pts = plan.points.filter(d => Math.abs(d.x - P.x) < 300 && Math.abs(d.z - P.z) < 300); for (const f of FINDS) if (f.x !== undefined && Math.abs(f.x - P.x) < 300 && Math.abs(f.z - P.z) < 300) pts.push({ x: f.x, z: f.z, col: save.found.includes(f.id) ? '#c58b2e' : '#8e2b2b' }); } if (!job) map.work(1); map.mini($('mini').firstElementChild, P, pts); }

// ---------- screens ----------
function menu(m) { const was = st.menu; if (was === 'map' && m !== 'map') screen.close(); st.menu = m; release(); ui.menu(m); if (m === 'map') screen.open(); }
function act(g) { sound.start(); sound.click?.(); if (g === 'close') menu(null); else if (g === 'back') { if (st.menu === 'map' && st.mapFrom !== 'main') menu(null); else menu('main'); } else if (g === 'map') { st.mapFrom = st.menu; menu('map'); } else if (g === 'fly') { menu(null); go(); } else if (g === 'photo') { if (st.menu !== 'print') pickUp(); menu('photo'); } else if (g === 'ride') { menu(null); if (st.mode === 'fly') { if (!land(fly.x, fly.z)) surprise(); } } else menu(g); }
function release() { for (const k in keys) keys[k] = 0; pad.gas = pad.steer = pad.brake = pad.hand = pad.wheelie = 0; $('b-brake').classList.remove('on'); $('thumb').hidden = true; ph.move = [0, 0, 0]; }
function hour(id) { const h = HOURS.find(h => h.id === id) || HOURS[3]; save.hour = h.id; keep(); if (!STILL && st.mode !== 'load' && !sky.photos[h.id]?.t) { sky.photo(h.id).then(t => { if (t) sky.photos[h.id].t = t; if (save.hour === h.id) turnTo(h); }); return; } turnTo(h); }
function turnTo(h) { sky.set(h); if (street?.signMat) street.signMat.emissiveIntensity = h.night * .75; st.lod = 0; }
function change(k, v) { if (k === 'hour') hour(v); else if (k === 'quality') { scale = 1; good = next = 0; ceiling = 3; applyLevel(); } else if (k === 'traffic') { cars.density = people.density = v; st.pk = 0; } else if (k === 'volume') { sound.start(); sound.set(v); } else if (k === 'radio' || k === 'radioVol') { sound.start(); sound.radio({ on: save.radio, vol: save.radioVol }); } else if (k === 'view') st.view = v; else if (k === 'lang') { ui.text(); map && (map.north = L('ჩ', 'N')); for (const t of tags) { t.b.textContent = L(t.s.ka, t.s.en); t.w = 0; t.b.hidden = true; } nq = 0; } else if (k === 'wipe') { Object.assign(save, { found: [], streets: [], metros: [], bridges: [], odo: 0 }); bike.odo = 0; Object.assign(st, { bells: 0, photos: 0, nightPhotos: 0, honked: 0, waved: 0, walkD: 0 }); keep(); } }

// ---------- hands: keys, mouse, fingers, gamepad ----------
const G = { gas: 0, brake: 0, steer: 0, ly: 0, rx: 0, ry: 0, stand: 0, wheelie: 0, back: 0, was: [] };
function gamepad() {
  let g = null; try { g = [...navigator.getGamepads?.() || []].find(g => g?.connected); } catch { } if (!g) { if (G.on) { G.on = 0; G.gas = G.brake = G.steer = G.ly = G.rx = G.ry = G.stand = G.wheelie = 0; } return; } G.on = 1; const ax = i => { const v = g.axes[i] || 0; return Math.abs(v) < .14 ? 0 : v; }, b = i => g.buttons[i]?.value || 0, hit = i => b(i) > .5 && !(G.was[i] > .5);
  G.steer = ax(0); G.ly = ax(1); G.rx = ax(2); G.ry = ax(3); G.gas = b(7); G.brake = b(6); G.stand = b(5); G.wheelie = b(4); if (st.mode === 'ride' && !st.menu && (G.rx || G.ry)) { st.look[0] = ease(st.look[0], -G.rx * 1.9, 9, .016); st.look[1] = ease(st.look[1], -G.ry * .7, 9, .016); st.lookT = .2; }
  if (st.menu) { const page = $('p-' + st.menu), f = [...page.querySelectorAll('button,a,input')].filter(e => e.offsetParent), i = f.indexOf(document.activeElement); if (st.menu !== 'photo') { if (hit(13) || hit(15)) f[(i + 1) % f.length]?.focus(); if (hit(12) || hit(14)) f[(i - 1 + f.length) % f.length]?.focus(); } if (hit(0)) st.menu === 'photo' ? snap() : st.menu === 'map' ? screen.choice ? screen.go() : screen.pick(screen.w / 2, screen.h / 2) : document.activeElement?.click(); if (st.menu === 'map') { screen.x += G.steer * 9 / screen.s; screen.z += G.ly * 9 / screen.s; if (G.gas || G.brake) screen.zoom(1 + (G.gas - G.brake) * .03); if (G.steer || G.ly) screen.dirty = true; } if (hit(1)) escape(); if (hit(9)) menu(null); }
  else { if (st.mode === 'ride') { if (hit(0)) st.hop = 1; if (hit(2)) ring(); if (hit(3)) go(); if (hit(1)) onoff(); if (hit(11)) st.view = save.view = 1 - st.view; G.back = b(10); } else if (st.mode === 'fly' && hit(0)) { if (!land(fly.x, fly.z)) surprise(); } else if (st.mode === 'dive' && hit(0)) skipDive(); if (hit(8)) act('map'); if (hit(9)) menu('main'); }
  for (let i = 0; i < 16; i++) G.was[i] = b(i);
}
function escape() { const m = st.menu; if (!m) menu('main'); else if (m === 'main' || m === 'photo' || m === 'print') menu(null); else act('back'); }
const ring2 = (x, y, dx, dy) => { const t = $('thumb'); t.hidden = false; t.style.transform = `translate(${x}px,${y}px)`; t.classList.toggle('b', dy > 45); t.firstElementChild.style.transform = `translate(${clamp(dx, -63, 63)}px,${clamp(dy, -14, 20)}px)`; };
function input() {
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !document.body.classList.contains('ready')) return; const c = e.code; if (c === 'Escape') { e.preventDefault(); escape(); return; } if (st.menu === 'photo') { if (e.target.matches('input') && c.startsWith('Arrow')) return; keys[c] = 1; if (/^Arrow/.test(c)) e.preventDefault(); if (c === 'KeyP') snap(); return; } if (st.menu === 'map' && c === 'KeyM') return menu(null); if (st.menu) return;
    if (e.target.closest?.('button') && (c === 'Space' || c === 'Enter')) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault(); keys[c] = 1; if (e.repeat) return; sound.start();
    if (c === 'KeyM') act('map'); else if (c === 'KeyP') act('photo'); else if (c === 'KeyH') menu('controls'); else if (c === 'KeyT') { const i = HOURS.findIndex(h => h.id === save.hour); hour(HOURS[(i + 1) % HOURS.length].id); const h = HOURS.find(h => h.id === save.hour); ui.toast(L(h.ka, h.en), 1800); }
    else if (st.mode === 'dive') skipDive(); else if (st.mode === 'fly') { if (c === 'Enter' && !land(fly.x, fly.z)) surprise(); } else if (st.mode === 'ride') { if (c === 'Space') st.hop = 1; else if (c === 'KeyB') ring(); else if (c === 'KeyF') go(); else if (c === 'KeyV') { st.view = save.view = 1 - st.view; keep(); } else if (c === 'KeyE') onoff(); }
  });
  addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', release); document.addEventListener('visibilitychange', () => { release(); if (document.hidden) { keep(); sound.c?.suspend?.(); } else if (sound.c) { sound.c.resume?.(); last = performance.now(); } });
  const v = $('view'), P = new Map(); let moved = 0, pinch = 0, ang = 0, midY = 0, gas = null, t0 = 0; v.addEventListener('contextmenu', e => e.preventDefault());
  v.addEventListener('pointerdown', e => { sound.start(); if (document.activeElement !== v) v.focus({ preventScroll: true }); if (st.menu) return; grab(v, e); P.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, b: e.button, t: e.timeStamp }); if (P.size === 1) moved = 0; else moved = 99; pinch = 0; t0 = performance.now(); if (st.mode === 'fly') { st.grab = 1; fly.vx = fly.vz = fly.vyaw = fly.vpitch = 0; } else if (st.mode === 'dive') skipDive(); else if (e.pointerType === 'touch') { if (gas === null) { gas = e.pointerId; pad.gas = 1; ring2(e.clientX, e.clientY, 0, 0); } } else st.hold = 1; });
  v.addEventListener('pointermove', e => {
    const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y, ms = e.timeStamp - p.t; p.x = e.clientX; p.y = e.clientY; p.t = e.timeStamp; moved += Math.abs(dx) + Math.abs(dy);
    if (st.mode === 'fly') { if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y), t = Math.atan2(b.y - a.y, b.x - a.x), my = (a.y + b.y) / 2; if (pinch) { zoom(pinch / d, (a.x + b.x) / 2, my); fly.d = fly.gd; let q = t - ang; q = Math.atan2(Math.sin(q), Math.cos(q)); turn(q, (my - midY) * .004, 999); } pinch = d; ang = t; midY = my; } else if (p.b === 2 || e.shiftKey) turn(-dx * .005, dy * .004, ms); else { const s = 2 * Math.tan(cam.fov * Math.PI / 360) * fly.d / innerHeight; drag(dx * s, dy * s / Math.max(.4, Math.sin(fly.pitch)), ms); } }
    else if (st.mode === 'ride') { if (e.pointerId === gas) { const ox = p.x - p.sx, oy = p.y - p.sy; pad.steer = clamp(Math.sign(ox) * Math.max(0, Math.abs(ox) - 6) / 80, -1, 1); pad.brake = oy > 45 ? Math.min(1, (oy - 45) / 55) : 0; pad.gas = oy > 25 ? 0 : 1; ring2(p.sx, p.sy, ox, oy); } else if (e.pointerType === 'touch') { st.look[0] = clamp(st.look[0] + dx * .006 * save.look, -2.6, 2.6); st.look[1] = clamp(st.look[1] + dy * .004 * save.look, -1, 1.1); st.lookT = 1; } else { st.look[0] = clamp(st.look[0] + dx * .0042 * save.look, -2.6, 2.6); st.look[1] = clamp(st.look[1] + dy * .0032 * save.look, -1, 1.1); st.lookT = 2.2; } }
  });
  { const b = $('b-brake'), set = v => e => { e.preventDefault(); if (v) { sound.start(); grab(b, e); } pad.hand = v; b.classList.toggle('on', !!v); }; b.addEventListener('pointerdown', set(1)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, set(0)); b.addEventListener('contextmenu', e => e.preventDefault()); }
  const up = e => { const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); pinch = 0; st.hold = 0; if (!P.size) { st.grab = 0; if (e.timeStamp - p.t > 70) fly.vx = fly.vz = fly.vyaw = fly.vpitch = 0; } if (e.pointerId === gas) { gas = null; $('thumb').hidden = true; pad.gas = pad.steer = pad.brake = 0; if (p.sy - p.y > 70 && performance.now() - t0 < 380) st.hop = 1; } if (st.mode === 'fly' && !st.menu && moved < 8 && p.b !== 2 && e.type === 'pointerup') { const q = ray(p.x, p.y); if (!q || !land(q.x, q.z)) ui.toast(L('აქამდე გზა არ მიდის. სცადე გვერდით.', 'No road goes there. Try next to it.')); } }; v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
  v.addEventListener('wheel', e => { e.preventDefault(); const d = e.deltaY * (e.deltaMode === 1 ? 16 : 1); if (st.mode === 'fly') zoom(Math.exp(clamp(d, -240, 240) * .0016), e.clientX, e.clientY); else if (st.mode === 'ride') { if ((st.wh = (st.wh || 0) * .8 + d) > 260) { st.wh = 0; go(); } } }, { passive: false });
  // photo screen: look by dragging anywhere on the picture
  const pp = $('p-photo'), vP = new Map(); pp.style.pointerEvents = 'auto'; pp.style.touchAction = 'none'; let pd = 0; pp.addEventListener('pointerdown', e => { if (e.target !== pp) return; grab(pp, e); vP.set(e.pointerId, [e.clientX, e.clientY]); pd = 0; }); pp.addEventListener('pointermove', e => { const p = vP.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1], k = ph.fov / 58 * .0032 * save.look; p[0] = e.clientX; p[1] = e.clientY; if (vP.size === 2) { const [a, b] = [...vP.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) lensTo(ph.fov * pd / d); pd = d; } else { ph.yaw += dx * k; ph.pitch = clamp(ph.pitch + dy * k, -1.5, 1.5); } }); for (const t of ['pointerup', 'pointercancel']) pp.addEventListener(t, e => { vP.delete(e.pointerId); pd = 0; }); pp.addEventListener('wheel', e => { e.preventDefault(); lensTo(ph.fov * Math.exp(e.deltaY * .001)); }, { passive: false }); const lensTo = f => { ph.fov = clamp(f, 14, 95); $('p-fov').value = ph.fov; };
  $('p-fov').oninput = e => ph.fov = +e.target.value; $('p-roll').oninput = e => ph.roll = -e.target.value * Math.PI / 180; $('p-snap').onclick = snap; for (const b of $('ppad').children) { const m = b.dataset.m.split(',').map(Number); b.onpointerdown = e => { e.preventDefault(); grab(b, e); ph.move = m; }; b.onpointerup = b.onpointercancel = () => ph.move = [0, 0, 0]; b.oncontextmenu = e => e.preventDefault(); }
  $('m-go').onclick = () => screen.go(); for (const b of $('mzoom').children) b.onclick = () => { if (b.dataset.z === 'me') { const m = screen.k.me(); screen.x = m.x; screen.z = m.z; screen.vx = screen.vz = 0; screen.dirty = true; } else screen.zoom(+b.dataset.z); };
  $('b-menu').onclick = () => menu('main'); $('b-bell').onclick = ring; $('b-walk').onclick = onoff; $('b-random').onclick = () => { sound.start(); surprise(); };
}
boot().catch(e => { console.error(e); (ui || { note: t => { $('note').textContent = t; $('note').hidden = false; } }).note('ქალაქი ვერ ჩაიტვირთა. შეამოწმე ინტერნეტი და გადატვირთე გვერდი.', 'The city could not be loaded. Check the connection and reload the page.'); });
