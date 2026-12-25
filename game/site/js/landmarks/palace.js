// The President's palace (Orbeliani Palace) on Atoneli Street behind its iron fence; the Tiger and the Young Man on the right embankment with its garden and road islands;
// the long concrete house on the slope behind the monument; the paved corner at the Dry Bridge. Outlines: OpenStreetMap. Looks: street photographs of 2016-2025 (looked at only).
import { W, floor } from '../world.js';
import { spot } from '../glow.js';
import { beside, Spot, cleared, lawn, trees, lamp, local, free, bench, ring, rnd } from './stadium.js';
import { fell } from './oldchurches.js';
import { wall as stopWall } from '../solids.js';

export const ids = ['palace', 'tiger'];
const { PI, sin, cos, atan2, hypot, min, max, abs, round, sqrt } = Math;
const inside = (P, x, z) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) on = !on; } return on; };
const lay = (P, k) => { const n = W.ground.length; lawn(P); W.ground[n].k = k; return W.ground[n]; }, circle = (x, z, r, n = 28) => Array.from({ length: n }, (_, i) => [x + r * cos(i / n * 2 * PI), z + r * sin(i / n * 2 * PI)]);

// ---------- places, in world metres ----------
const PAL = { x: 101.6, y: 408.75, z: -663.85, a: -.917 }, PL = local(PAL.x, PAL.z, PAL.a);          // x along the front from north-west to south-east, z towards the street
const COURT = [[-17.6, 15.6], [13.2, 16.4], [16, 0], [-16, 0]].map(p => PL.to(...p)), WALK = [[61, -690], [77.5, -667.5], [78.5, -668.3], [96.6, -643.4], [104, -632], [96, -626], [76, -652], [52, -686]];
const GATES = [-15.2, 10.9], FZ = x => 15.6 + (x + 17.6) * .026;
const TIG = { x: -2605.3, z: -5160.1, a: PI + .2269 }, TL = local(TIG.x, TIG.z, TIG.a), TY = 410.2;    // front looks to 347 degrees, down the paved walk
const PATHW = [[-3, 9], [3, 9], [3, 32], [-3, 32]].map(p => TL.to(...p)), DISC = circle(TIG.x, TIG.z, 9.6);
const ISLES = [[[-2648, -5294], [-2640, -5296], [-2632, -5290], [-2626, -5295], [-2612, -5300], [-2608, -5256], [-2598, -5226], [-2590, -5188], [-2597, -5192], [-2613, -5194], [-2630, -5189], [-2640, -5176], [-2645, -5200], [-2648, -5240]]];
const FM = { x: -2718, y: 425, z: -5040 };
const MARKETS = [[[171, -921], [140, -885], [96.5, -825], [98.9, -813.5], [100, -806], [113, -819], [152, -872], [158, -884]], [[192.9, -904], [134.4, -815.2], [126, -811], [117, -817], [152, -870], [176, -905], [186, -911]]];
const VERGE = [[126.7, -804.6], [118, -775], [108, -783], [108, -804], [118, -806]];

export const clear = cleared([[118.2, -678.9, 4], [-2706.7, -5064, 3], [-2685, -5041, 3], [-2725, -5040, 3], [-2720, -5059, 3]], () => {
  for (const L of W.tileEdges) for (let i = L.length - 1; i >= 0; i--) { const e = L[i]; if (e.c === 8 && !e.br && !e.tu) { let n = 0; for (let j = 0; j < e.k; j++) if (hypot(e.P[2 * j] - 90, e.P[2 * j + 1] + 656) < 25) n++; if (n === e.k) L.splice(i, 1); } }     // the drive in the court is paving, not a lane with dusty edges
  lay(WALK, 3); lay(COURT, 3);
  // level ground for the monument, running out softly into the slope
  const { H, NX, X0, Z0, C } = W, i0 = Math.floor((TIG.x - 34 - X0) / C), j0 = Math.floor((TIG.z - 34 - Z0) / C); for (let j = j0; j < j0 + 9; j++) for (let i = i0; i < i0 + 9; i++) { const d = hypot(X0 + i * C - TIG.x, Z0 + j * C - TIG.z), t = min(1, max(0, (32 - d) / 17)), s = t * t * (3 - 2 * t), q = j * NX + i; H[q] += (TY - .1 - H[q]) * s; }
  for (const P of ISLES) lay(P, 1); for (const P of MARKETS) lay(P, 3); lay(VERGE, 1);
  for (const g of [...W.ground]) if (g.k === 1 && g.box[0] < TIG.x - 12 && g.box[2] > TIG.x + 12 && g.box[1] < TIG.z - 12 && g.box[3] > TIG.z + 12) g.r.push(new Float32Array(DISC.flat()));
  lay(DISC, 3); lay(PATHW, 3);
  const gone = (x, z) => inside(COURT, x, z) || hypot(x - TIG.x, z - TIG.z) < 14 || inside(PATHW, x, z) || inside(ISLES[0], x, z) || inside([[-2560, -5110], [-2634, -5110], [-2640, -5178], [-2588, -5182]], x, z) || x > -2762 && x < -2674 && z > -5080 && z < -5020;
  fell(gone, [[88, -656, 30], [-2618, -5200, 125], [-2718, -5045, 60]]);
  const T = []; for (const [x, z, k] of [[-7, 12.4, 12], [2.4, 11.6, 13], [-10.5, 11.2, 13], [13.2, 9, 13], [6.3, 12.6, 13]]) T.push([...PL.to(x, z), 32 + k]);     // cedar and pointed evergreens behind the fence
  // plums and evergreens round the monument, one great plane on Gagarin Street
  for (const [x, z, k] of [[-2592, -5172, 7], [-2589.5, -5166, 7], [-2587, -5160, 7], [-2584.5, -5153, 7], [-2582, -5146, 7], [-2596, -5177, 7]]) T.push([x, z, 64 + k]);
  for (let i = 0; i < 11; i++) T.push([-2632.5 + i * .16, -5166 + i * 2.5, 32 + 13]); T.push([-2633, -5131, 64]); for (let i = 0; i < 9; i++) T.push([-2622 + i * 4.3, -5143.5 + (i % 2) * 2.5, 32 + [13, 11, 13, 12, 2][i % 5]]);
  // the islands: trees in the middle, as the owner asked
  for (const [x, z, k] of [[-2634, -5202, 0], [-2631, -5214, 2], [-2622, -5202, 13], [-2617.5, -5199, 13], [-2612, -5232, 0], [-2616, -5244, 13], [-2619, -5254, 2], [-2607.5, -5216, 13], [-2641.5, -5240, 13], [-2640, -5252, 2], [-2643, -5264, 13], [-2642.5, -5226, 0], [-2600.5, -5203, 13], [-2622, -5262, 13]]) if (free(x, z, 1.1)) T.push([x, z, 32 + k]);
  trees(T);
  // signals only where they stand: at the stop lines the map names, one arm over the lanes each; and no zebras painted over a junction that has none
  const at = (x, z) => x > -2665 && x < -2575 && z < -5125 && z > -5330, s0 = W.sigLine, z0 = W.noZebra; W.sigLine = (x, z) => at(x, z) || s0?.(x, z); W.noZebra = (x, z) => at(x, z) || z0?.(x, z);
});

// ---------- small tools ----------
const FL = { w: 0xf2f1ec, r: 0xc8201f, b: 0x23408e, y: 0xf0c62a };
// The flag of Georgia or the stars of Europe on a sheet w by h hanging from its upper edge, both sides
function flag(k, w, h, eu, up) {
  const c = eu ? FL.b : FL.w; k.s('paint', c, .12).box(-w / 2, w / 2, -h, 0, -.012, .012, '');
  for (const z of [-.018, .018]) { const o = [0, 0, z], R = (x0, x1, y0, y1) => k.q([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], o);
    if (eu) { k.s('paint', FL.y, .12); const r = min(w, h) * .3; for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, x = cos(a) * r, y = -h / 2 + sin(a) * r, q = r * .13; R(x - q, x + q, y - q, y + q); } continue; }
    k.s('paint', FL.r, .12); const t = min(w, h) * .1, q = min(w, h) * .085; R(-t, t, -h, 0); R(-w / 2, w / 2, -h / 2 - t, -h / 2 + t); for (const x of [-w / 4 - t / 2, w / 4 + t / 2]) for (const y of [-h / 4 + t / 2, -h * .75 - t / 2]) { R(x - q, x + q, y - q * .3, y + q * .3); R(x - q * .3, x + q * .3, y - q, y + q); } }
}
const mast = (k, x, y, z, h, eu) => { k.push(x, y, z); k.s('metal', 0xd8d9d6).cyl(0, 0, -.2, h, .05, .03, 6).cyl(0, 0, h, h + .1, .06, .06, 6); k.push(.95, h - .1, 0); flag(k, 1.7, 1.15, eu); k.pop().pop(); };
const baluster = [[.05, 0], [.05, .06], [.035, .1], [.075, .27], [.035, .45], [.05, .5], [.05, .56]];
function balustrade(k, near, x0, x1, y, z) { k.s('concrete', 0xe9e5da, .12).box(x0, x1, y, y + .12, z - .12, z + .12).box(x0, x1, y + .68, y + .82, z - .14, z + .14, ''); if (!near) { k.box(x0, x1, y + .1, y + .7, z - .04, z + .04, 'tb'); return; } const n = max(1, round((x1 - x0) / .22)); for (let i = 0; i < n; i++) { k.push(x0 + (i + .5) * (x1 - x0) / n, y + .12, z); k.lathe(0, 0, baluster, 6); k.pop(); } }
const arcStrip = (k, x, y, w, h, t, z0, z1) => { const n = 8, P = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1; P.push([x + u * w / 2, y + h * (1 - u * u)]); } for (let i = n; i >= 0; i--) { const u = i / n * 2 - 1; P.push([x + u * (w / 2 - t * .4), y + h * (1 - u * u) - t]); } k.prism(P, z0, z1); };
function palm(k, near, x, y, z, h) {
  k.push(x, y, z); k.s('rough', 0x4a3b2c).cyl(0, 0, -.3, h, .2, .17, near ? 9 : 5, false); if (near) for (let i = 0; i < 60; i++) { const a = i * 2.4, v = h * (.25 + .75 * i / 60); k.s('wood', i % 2 ? 0x3e3023 : 0x57452f).bar([sin(a) * .15, v, cos(a) * .15], [sin(a) * .34, v + .13, cos(a) * .34], .06, 3); }
  const n = near ? 34 : 12; for (let i = 0; i < n; i++) { const a = i * 2.399, e = 1.25 - 2 * i / n, L = 1.2, c = [sin(a) * cos(e) * L, h + sin(e) * L, cos(a) * cos(e) * L], u = [cos(a), 0, -sin(a)]; k.s('metal', 0x4b5a2c).bar([0, h, 0], c, .035, 3);
    for (let j = 0; j < (near ? 9 : 4); j++) { const f = (j / (near ? 8 : 3) - .5) * 2.4, d = [sin(a) * cos(e) * cos(f) + u[0] * sin(f), sin(e) * cos(f) - .25 - .2 * abs(f), cos(a) * cos(e) * cos(f) + u[2] * sin(f)], w = near ? .07 : .2, t = [u[0] * cos(f) * w, sin(f) * .02, u[2] * cos(f) * w], p = [c[0] + d[0] * .85, c[1] + d[1] * .85, c[2] + d[2] * .85]; k.s('dark', j % 2 ? 0x32461f : 0x3d5526); for (const s of [1, -1]) k.q([c[0] - t[0] * .4, c[1], c[2] - t[2] * .4], [c[0] + t[0] * .4, c[1], c[2] + t[2] * .4], [p[0] + t[0], p[1], p[2] + t[2]], [p[0] - t[0], p[1], p[2] - t[2]], [d[1] * s * -d[0], s, d[1] * s * -d[2]]); } }
  k.pop();
}

// ================================================================ the palace
const WHITE = 0xeceae2, TRIM = 0xf6f4ec, CREAM = 0xd8cbb0, LIT = .13;
function* palace(k, near, o) {
  const wall = (h = WHITE) => k.s('plaster', h, LIT), trim = () => k.s('concrete', TRIM, LIT), low = -6;
  // two storeys of a wing, n windows wide; z = 0 is its face
  function* wing(x0, x1, n, door) {
    const w = (x1 - x0) / n; k.s('ashlar', CREAM, LIT).box(x0 - .06, x1 + .06, low, .95, -.3, .12, 'bk'); trim().box(x0 - .1, x1 + .1, .95, 1.07, -.3, .18, 'k');
    for (let i = 0; i < n; i++) { const a = x0 + i * w, b = a + w, x = (a + b) / 2;
      wall().pan(a, b, 1.07, 5.55, door ? { x, y: 1.07, w: 2, h: 4, arch: 1, d: .4, fill: 'door', fr: 0xf2f0ea, dr: 0xe9e6dc, trim: .24, tc: TRIM } : { x, y: 1.75, w: min(1.5, w * .56), h: 3.1, arch: 1, d: .32, fill: 'win', fr: 0xf2f0ea, trim: .2, tc: TRIM });
      wall().pan(a, b, 6.1, 10.7, { x, y: 7, w: door ? 1.45 : min(1.35, w * .52), h: 2.6, d: .3, fill: 'win', fr: 0xf2f0ea, trim: .19, tc: TRIM });
      if (near) { // joints of the courses, keystone, panels, pediments
        k.s('dark', 0x9f9b90); const q = door ? 1.32 : min(1.5, w * .56) / 2 + .24; for (let j = 0; j < 10; j++) { const y = 1.5 + j * .43; for (const [c, d] of [[a, x - q], [x + q, b]]) if (d - c > .08) k.q([c, y, .006], [d, y, .006], [d, y + .03, .006], [c, y + .03, .006], [0, 0, 1]); }
        for (let j = 0; j < 10; j++) { const y = 6.5 + j * .42; for (const [c, d] of [[a, x - 1.05], [x + 1.05, b]]) if (d - c > .15) k.q([c, y, .006], [d, y, .006], [d, y + .025, .006], [c, y + .025, .006], [0, 0, 1]); }
        trim(); if (door) k.prism([[x - 1.25, 9.98], [x + 1.25, 9.98], [x, 10.55]], 0, .3); else arcStrip(k, x, 9.95, 2.3, .42, .16, 0, .3); for (const s of [-1, 1]) k.box(x + s * .92 - .1, x + s * .92 + .1, 9.6, 9.95, 0, .22, 'k'); k.box(x - .95, x + .95, 6.2, 6.75, 0, .08, 'k').box(x - .2, x + .2, door ? 4.95 : 4.75, 5.5, 0, .2, 'k'); k.s('metal', 0xa08a58).lathe(x, .16, [[0, 5.1], [.12, 5.12], [.1, 5.3], [0, 5.36]], 6);
        for (const s of [-1, 1]) for (const v of door ? [2.25] : []) { trim().box(x + s * v - .2, x + s * v + .2, 6.1, 10.7, 0, .13, 'k').box(x + s * v - .26, x + s * v + .26, 10.25, 10.7, 0, .2, 'k'); k.push(x + s * 1.75, 0, .42); trim().lathe(0, 0, [[.3, .4], [.3, 1.5], [.24, 1.6], [.26, 1.7], [.2, 1.85], [.17, 4.7], [.26, 4.85], [.28, 5.1]], 12); k.pop(); } }
    } yield;
    trim().box(x0 - .04, x1 + .04, 5.55, 5.72, -.1, .16, 'k').box(x0 - .1, x1 + .1, 5.72, 5.95, -.1, .3, 'k').box(x0 - .04, x1 + .04, 5.95, 6.1, -.1, .12, 'k');
    if (near) for (let x = x0; x < x1 - .1; x += .24) k.box(x, x + .12, 5.6, 5.72, .16, .26, 'k'); if (door) { arcStrip(k, (x0 + x1) / 2, 5.65, 4.4, .7, .2, .1, .6); }
    top(x0, x1); yield;
  }
  function top(x0, x1) { // frieze, brackets, cornice, attic
    trim().box(x0 - .02, x1 + .02, 10.7, 11.3, -.2, .06, 'k').box(x0 - .1, x1 + .1, 11.3, 11.42, -.2, .22, 'k').box(x0 - .4, x1 + .4, 11.55, 11.8, -.3, .62, '').box(x0 - .3, x1 + .3, 11.42, 11.55, -.3, .5, ''); wall().box(x0, x1, 11.8, 12.6, -.5, .1); trim().box(x0 - .06, x1 + .06, 12.6, 12.75, -.55, .17, '');
    if (near) for (let x = x0 + .25; x < x1; x += .78) { trim().box(x - .09, x + .09, 11, 11.42, .06, .42, 'k').box(x - .07, x + .07, 10.8, 11, .06, .2, 'k'); k.s('dark', 0xcfcabd).q([x + .2, 11.92, .106], [x + .6, 11.92, .106], [x + .6, 12.45, .106], [x + .2, 12.45, .106], [0, 0, 1]); }
  }
  k.push(0, 0, 0); yield* wing(-16, -5.6, 3); yield* wing(7.6, 16, 3); k.pop(); k.push(0, 0, .75); yield* wing(2.4, 7.6, 1, true); k.pop();
  wall(); for (const x of [2.4, 7.6]) k.box(x - .01, x + .01, low, 12.6, -.2, .75, 'b');
  // dormer over the entrance: window between scrolls under a round gable with a shell
  k.push(5, 0, .2); wall().box(-1.15, 1.15, 12.6, 15.4, -1.8, 0); k.s('dark', 0x2b2824).box(-.42, .42, 13.1, 14.4, 0, .02, 'k'); trim().box(-1.3, 1.3, 14.75, 14.95, -.2, .3, '').box(-.6, -.42, 13, 14.5, 0, .1, 'k').box(.42, .6, 13, 14.5, 0, .1, 'k').box(-.7, .7, 14.45, 14.6, 0, .16, 'k'); arcStrip(k, 0, 14.95, 2.5, .8, .24, -.2, .28); k.prism([[-1.1, 14.9], [1.1, 14.9], [.6, 15.5], [-.6, 15.5]], -.2, .1);
  if (near) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = i * .62, r = .42 - i * .036, b = (i + 1) * .62, q = r - .036; k.bar([s * (1.45 - cos(a) * r), 13.05 + sin(a) * r, 0], [s * (1.45 - cos(b) * q), 13.05 + sin(b) * q, 0], .13, 4); } k.pop(); yield;
  // the loggia: three bays, columns and steps below, arches and balustrade above
  const bx = [-5.6, -2.93, -.27, 2.4]; k.s('pave', 0xb7ad99, .08).box(-5.6, 2.4, low, 1.02, -3, .5); wall().box(-5.6, 2.4, 1, 11, -3.2, -3).box(-5.75, -5.6, 1, 11, -3, 0, 'b').box(2.4, 2.5, 1, 11, -3, 0, 'b'); k.s('concrete', 0xe6e2d8, .2).box(-5.6, 2.4, 5.5, 6.1, -3, .06, ''); k.box(-5.6, 2.4, 10.8, 11, -3, 0, '');
  for (let i = 0; i < 3; i++) { const x = (bx[i] + bx[i + 1]) / 2, w = bx[i + 1] - bx[i]; for (const y of [1.02, 6.1]) { k.push(x, y, -2.99); k.s('plaster', 0xddd4c0, .2).pan(-w / 2, w / 2, 0, 4.4, { x: 0, y: .02, w: 1.4, h: 3.3, arch: 1, d: .12, fill: 'door', fr: 0xefece4, dr: 0x6a4c33, trim: .12, tc: TRIM }); k.pop(); }
    wall().pan(bx[i], bx[i + 1], 6.1, 10.7, near ? { x, y: 6.1, w: w - .7, h: 3.7, arch: 1, d: .4, fill: 'none', trim: .16, tc: TRIM } : { x, y: 6.1, w: w - .7, h: 3.7, fill: 'dark' }); balustrade(k, near, bx[i] + .3, bx[i + 1] - .3, 6.1, -.1); }
  top(-5.6, 2.4); yield; for (let i = 0; i < 4; i++) for (const y of [0, 1]) { const x = bx[i] + (i ? i === 3 ? -.3 : 0 : .3); k.push(x, y ? 6.1 : 1.02, y ? .12 : .1); trim(); if (y) k.lathe(0, 0, [[.16, 0], [.16, .9], [.13, 1], [.11, 2.6], [.17, 2.75]], near ? 10 : 5); else { k.box(-.3, .3, 0, 1, -.3, .3).lathe(0, 0, [[.28, 1], [.22, 1.12], [.24, 1.2], [.22, 1.9], [.25, 1.95], [.19, 2.05], [.17, 3.95], [.2, 4], [.27, 4.2]], near ? 14 : 6); k.box(-.32, .32, 4.2, 4.48, -.32, .32, ''); } k.pop(); }
  k.push(0, 0, .35); balustrade(k, near, bx[1] + .3, bx[2] - .3, 1.02, 0); k.pop();
  k.s('concrete', 0x8b8880, .05); for (const s of [0, 2]) for (let j = 0; j < 7; j++) k.box(bx[s] + .1 - (s ? 0 : j * .07), bx[s + 1] - .1 + (s ? j * .07 : 0), -.6, 1.02 - (j + 1) * .145, .5 + j * .3, .8 + j * .3, 'bk'); trim(); for (const [x, s] of [[bx[0] - .1, -1], [bx[1] + .1, 0], [bx[2] - .1, 0], [2.3, 1]]) k.prism([[0, -.5], [2.7, -.5], [2.7, .3], [.2, 1.55], [0, 1.55]].map(([a, b]) => [a, b]), 0, 0.001, false).q([x, -.5, 3.1], [x + .01, -.5, .5], [x + .01, 1.5, .5], [x, .35, 3.1], [s || 1, 0, 0]).bar([x, .3, 3.1], [x, 1.5, .5], .3); yield;
  // coat of arms, long banners between the columns, steps at the door
  k.s('metal', 0xb0302a, .15).box(-.62, .08, 5.55, 6.05, .1, .16, 'k'); k.s('metal', 0xc9a13c, .2).box(-.5, -.04, 5.6, 6.0, .16, .2, 'k').lathe(-.27, .14, [[.16, 6.05], [.22, 6.2], [0, 6.3]], 8); k.push(-4.3, 5.9, .55); flag(k, 1.25, 4.3, false); k.pop(); k.push(1.1, 5.9, .55); flag(k, 1.25, 4.3, true); k.pop();
  k.s('concrete', 0x8b8880, .05); for (let j = 0; j < 6; j++) k.box(3.1 - j * .2, 6.9 + j * .2, -.6, 1.07 - j * .18, .75, 1.2 + (j + 1) * .3, 'bk');
  // slate roof with diamond pattern, steep in front, and the flat middle; the long body behind
  const S = 0x82878d, y0 = 12.7, y1 = 15.5; k.s('tin', S); k.q([-15.9, y0, -.4], [15.9, y0, -.4], [14.4, y1, -2.2], [-14.4, y1, -2.2], [0, 1, 1]); for (const s of [-1, 1]) k.q([s * 15.9, y0, -.4], [s * 15.9, y0, -22], [s * 14.4, y1, -20.5], [s * 14.4, y1, -2.2], [s, 1, 0]); k.q([-14.4, y1, -2.2], [14.4, y1, -2.2], [14.4, y1 + .7, -11], [-14.4, y1 + .7, -11], [0, 1, 0]).q([-14.4, y1, -20.5], [14.4, y1, -20.5], [14.4, y1 + .7, -11], [-14.4, y1 + .7, -11], [0, 1, 0]).q([-15.9, y0, -22], [15.9, y0, -22], [14.4, y1, -20.5], [-14.4, y1, -20.5], [0, 1, -1]); trim().bar([-14.4, y1 + .05, -2.2], [14.4, y1 + .05, -2.2], .22);
  if (near) { k.s('metal', 0x5d6267); const L = 31; for (let i = -7; i < 62; i++) for (const s of [1, -1]) { const p = t => { const x = -15.9 + i * .52 + (s > 0 ? t : 1 - t) * 3.4; return [x, y0 + (y1 - y0) * t + .02, -.4 - 1.8 * t + .03]; }, a = p(0), b = p(1); if (min(a[0], b[0]) > -15.4 && max(a[0], b[0]) < 15.2 && !(abs((a[0] + b[0]) / 2 - 5) < 2.4)) k.bar(a, b, .025, 3); } } yield;
  for (const s of [-1, 1]) { k.push(s * 16, 0, -11, s * PI / 2); wall().box(-11, 11, low, 12.6, -.4, 0, 'kb'); trim().box(-11, 11, 11.4, 11.8, 0, .5, 'k'); for (let i = 0; i < 6; i++) for (const y of [1.6, 7]) { k.s('glass', 0x46505a); k.r = rnd(); k.box(-9.7 + i * 3.5, -8.3 + i * 3.5, y, y + 2.6, 0, .04, 'k'); trim().box(-9.9 + i * 3.5, -8.1 + i * 3.5, y + 2.6, y + 2.85, 0, .16, 'k'); } k.pop(); }
  wall(0xe2dccd).box(-20, 18.4, low - 2, 12.2, -45, -22); k.s('bitumen', 0x55565a).box(-20, 18.4, 12.2, 12.25, -45, -22, 'blrkf'); for (const [x, a, w, z] of [[-20, -PI / 2, 22, -33.5], [18.4, PI / 2, 22, -33.5], [0, PI, 36, -45]]) { k.push(x, 0, z, a); const n = round(w / 3.4); for (let i = 0; i < n; i++) for (const y of [-2.6, 1.4, 5, 8.6]) { k.s('glass', 0x46505a); k.r = rnd(); const u = -w / 2 + (i + .5) * w / n; k.box(u - .7, u + .7, y, y + 2, 0, .04, 'k'); if (near) trim().box(u - .85, u + .85, y - .15, y, 0, .16, 'k'); } k.pop(); }
  mast(k, -1.5, 15.5, -2.4, 4, false); mast(k, 2.6, 15.5, -2.4, 4, false); yield;
  // the yard: drive round an oval lawn, low kerbs; the free flagpole; gate posts, fence, booths
  const g = (x, z) => { const p = PL.to(x, z); return W.h(...p) - o.y; }; mast(k, -8.6, g(-8.6, 7), 7, 9, false); palm(k, near, -3.4, g(-3.4, 12), 12, 7.2); palm(k, near, 9, g(9, 9), 9.4, 5.2); yield;
  const F = near ? .21 : 1.5, IR = 0x2f3336; const post = x => { k.push(x, g(x, FZ(x)), FZ(x)); k.s('ashlar', 0xd9d0bd, .05).box(-.42, .42, -.6, 3.1, -.42, .42); k.s('concrete', 0xe9e3d4, .05).box(-.52, .52, 0, .45, -.52, .52).box(-.54, .54, 3.1, 3.28, -.54, .54, '').box(-.4, .4, 3.28, 3.42, -.4, .4, ''); k.s('metal', IR).cyl(0, 0, 3.42, 3.7, .06, .05, 6); k.s('lamp', 0xffe9c4); k.r = .9; k.lathe(0, 0, [[.07, 3.7], [.2, 3.85], [.2, 4.05], [0, 4.25]], 10, { soft: 1 }); k.r = 0; k.pop(); };
  for (const x of GATES) { post(x - 2.3); post(x + 2.3); }
  const run = (a, b, gate) => { const n = max(1, round((b - a) / F)), Y = x => g(x, FZ(x)), z = x => FZ(x), h = gate ? 2.75 : 2.35; if (!gate) for (let i = 0, m = max(1, round((b - a) / 2)); i < m; i++) { const p = a + (b - a) * i / m, q = a + (b - a) * (i + 1) / m; k.push((p + q) / 2, Y((p + q) / 2), z((p + q) / 2)); k.s('ashlar', 0xbdb4a2).box(-(q - p) / 2, (q - p) / 2, -.6, .3, -.2, .2); k.pop(); }
    k.s('metal', IR); for (const [y, w] of [[.42, .05], [h - .42, .045], [h, .06]]) { const m = max(1, round((b - a) / 3)); for (let i = 0; i < m; i++) { const p = a + (b - a) * i / m, q = a + (b - a) * (i + 1) / m; k.bar([p, Y(p) + y, z(p)], [q, Y(q) + y, z(q)], w); } }
    for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, y = Y(x), c = z(x); k.s('metal', IR).bar([x, y + .1, c], [x, y + h + (i % 2 ? .05 : .15), c], near ? .032 : .06, near ? 4 : 3); if (!near) continue;
      if (i % 2) { let l = [x, y + h, c]; for (let j = 1; j < 6; j++) { const e = [x + sin(j * 1.5) * .025, y + h + j * .1, c]; k.bar(l, e, .034 - j * .004, 3); l = e; } } else { const v = y + h + .14; for (const s of [0, 1]) { const u = s ? [0, .055] : [.055, 0], w = s ? [.012, 0] : [0, .012]; k.q([x - u[0], v + .08, c - u[1]], [x, v, c], [x + u[0], v + .08, c + u[1]], [x, v + .34, c], [w[0], 0, w[1]]).q([x - u[0], v + .08, c - u[1]], [x, v, c], [x + u[0], v + .08, c + u[1]], [x, v + .34, c], [-w[0], 0, -w[1]]); } }
      k.box(x - .03, x + .03, y + h - .75, y + h - .69, c - .03, c + .03, ''); if (i < n) { const d = (b - a) / n; let l; for (let j = 0; j <= 5; j++) { const t = j / 5, e = [x + d * t, y + h - .4 + .34 * sqrt(max(0, 1 - (2 * t - 1) ** 2)), c]; if (l) k.bar(l, e, .018, 3); l = e; } } } };
  run(-17.6, GATES[0] - 2.7); run(GATES[0] + 2.7, GATES[1] - 2.7); yield; for (const x of GATES) { run(x - 1.86, x - .03, true); run(x + .03, x + 1.86, true); } yield;
  for (const [x, z] of [[GATES[0] + 4, 13.4], [GATES[1] - 4, 13.6]]) { k.push(x, g(x, z), z); k.s('paint', 0xe9e8e2, .06).box(-.9, .9, -.4, .95, -.9, .9); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box(a * .84 - .06, a * .84 + .06, .95, 2.35, b * .84 - .06, b * .84 + .06, 'bt'); k.s('glass', 0x46505a); k.r = .8; k.box(-.84, .84, .95, 2.35, -.84, .84, 'tb'); k.r = 0; k.s('tin', 0x3c4247).box(-1.1, 1.1, 2.35, 2.52, -1.1, 1.1, ''); k.lathe(0, 0, [[1.1, 2.52], [0, 2.95]], 4, { a0: PI / 4, a1: PI / 4 + 2 * PI }); k.pop(); }
  if (near) { k.s('lamp', 0xffe2b0); k.r = .7; for (const x of [-14, -10.8, -7.4, 3, 7, 9.4, 12, 14.8]) { k.push(x, g(x, 2.2), 2.4); k.box(-.12, .12, 0, .12, -.08, .08); k.pop(); } k.r = 0; } yield;
}
const palacePlants = () => { const L = { boxball: [], bush: [], hedge: [], geranium: [] }, p = (t, x, z, s) => { const q = PL.to(x, z); L[t].push([q[0], W.h(...q) - .02, q[1], x, s]); }; for (let i = 0; i < 20; i++) p('hedge', -11.2 + i * 1, FZ(0) - .75, .7); for (const [x, z] of [[-12, 9], [-6, 9.4], [0, 10], [4, 9.6]]) p('bush', x, z, 1); for (const x of [-13.7, -10.3, -6.9, 9, 12, 15]) p('boxball', x, 1, .9); for (let i = 0; i < 12; i++) p('geranium', -8 + i, 9.1, .8); return L; };

// ================================================================ the Tiger and the Young Man (E. Amashukeli)
// Muscles as soft-joined cones [ax, ay, az, bx, by, bz, radius a, radius b, flatness in depth, ridges]; x to the right as seen from the walk, z to the front
const YOUTH = [
  [-2.42, 3.12, .02, -2.3, 3.16, .02, .22, .23, 1], [-2.4, 2.98, 0, -2.4, 2.7, 0, .13, .17, 1], [-2.42, 2.42, 0, -2.6, 1.85, 0, .38, .31, .78], [-2.6, 1.85, 0, -2.42, 1.12, 0, .31, .37, .85],
  [-2.36, 2.62, -.36, -2.36, 2.62, .36, .19, .19, 1], [-2.3, 2.6, .4, -1.55, 2.28, .5, .17, .125, 1], [-1.55, 2.28, .5, -.92, 2.5, .3, .12, .085, 1], [-2.3, 2.62, -.4, -1.55, 2.62, -.46, .17, .125, 1], [-1.55, 2.62, -.46, -.88, 2.86, -.24, .12, .09, 1],
  [-2.35, 1.02, .24, -1.05, .98, .42, .29, .19, 1], [-1.05, .98, .42, .1, .5, .4, .18, .1, 1], [.1, .5, .4, .42, .52, .46, .1, .06, 1], [-2.35, .98, -.26, -1.45, .55, -.36, .28, .18, 1], [-1.45, .55, -.36, -2.75, .78, -.32, .17, .1, 1], [-2.75, .78, -.32, -3.1, .84, -.32, .1, .075, 1]];
const TIGER = [
  [1.15, .98, 0, 1.72, 1.65, 0, .46, .42, .95, 1], [1.72, 1.65, 0, 1.78, 2.5, 0, .42, .46, .95, 1], [1.78, 2.5, 0, 1.38, 3.2, 0, .46, .47, 1, 1], [1.38, 3.2, 0, .8, 3.58, 0, .46, .4, .95, 1], [.8, 3.58, 0, .22, 3.58, 0, .4, .36, .95, 1], [.22, 3.52, 0, -.34, 3.28, 0, .3, .2, .9], [.12, 3.24, 0, -.3, 2.98, 0, .15, .1, 1.2], [.42, 3.86, -.24, .42, 4.0, -.27, .12, .06, 1], [.42, 3.86, .24, .42, 4.0, .27, .12, .06, 1],
  [1.2, 2.85, .38, .55, 2.32, .46, .26, .19, 1], [.55, 2.32, .46, -.5, 2.42, .4, .18, .13, 1], [-.5, 2.42, .4, -.86, 2.5, .36, .17, .14, 1], [1.2, 2.85, -.38, .5, 2.4, -.48, .26, .19, 1], [.5, 2.4, -.48, -.7, 2.72, -.42, .18, .14, 1],
  [1.1, 1, .36, .66, 1.18, .42, .4, .24, 1], [.66, 1.18, .42, 1.2, .5, .44, .2, .12, 1], [1.2, .5, .44, .72, .36, .44, .13, .15, 1], [1.1, 1, -.36, .7, 1.05, -.42, .4, .24, 1], [.7, 1.05, -.42, 1.35, .48, -.44, .2, .12, 1], [1.35, .48, -.44, .9, .36, -.44, .13, .15, 1],
  [1.5, .7, -.1, 1.2, .42, -.72, .14, .11, 1], [1.2, .42, -.72, .1, .4, -.85, .11, .1, 1], [.1, .4, -.85, -.9, .62, -.7, .1, .09, 1]];
const ROCK = [[-1.5, .02, 0, 1.5, .02, 0, .42, .5, 1.5], [-.5, .2, .1, .9, .16, -.1, .36, .34, 1.7]], ALL = [YOUTH, TIGER, ROCK];
const cone = (b, x, y, z) => { const ex = b[3] - b[0], ey = b[4] - b[1], ez = b[5] - b[2], px = x - b[0], py = y - b[1], pz = z - b[2], t = min(1, max(0, (px * ex + py * ey + pz * ez) / (ex * ex + ey * ey + ez * ez || 1))), qx = px - ex * t, qy = py - ey * t, qz = (pz - ez * t) / b[8]; let d = hypot(qx, qy, qz) - b[6] - (b[7] - b[6]) * t; if (b[9] && d < .25) d += .022 * abs(sin(atan2(qz, qx * -ey + qy * ex + 1e-6) * 6)); return d; };
export const soft = (ALL, m = .13) => (x, y, z) => { let all = 9; for (const S of ALL) { let d = 9; for (const b of S) { const e = cone(b, x, y, z), h = max(0, m - abs(d - e)) / m; d = min(d, e) - h * h * m * .25; } const h = max(0, .04 - abs(all - d)) / .04; all = min(all, d) - h * h * .01; } return all; };
const group3 = soft(ALL);
// Skin over the field by surface nets, slab by slab; size = the box looked through, from its corner lo
export function* skin(k, step, body = group3, lo = [-3.35, -.3, -1.2], size = [5.75, 4.5, 2.4]) {
  const n = size.map(v => round(v / step)), [X, Y, Z] = n, F = new Float32Array(X * Y * Z), at = (i, j, l) => (i * Y + j) * Z + l;
  for (let i = 0; i < X; i++) { for (let j = 0; j < Y; j++) for (let l = 0; l < Z; l++) { const d = F[at(i, j, l)] = body(lo[0] + i * step, lo[1] + j * step, lo[2] + l * step), skip = Math.floor((d - .12) / step / 1.6); for (let q = 0; q < skip && l < Z - 1; q++) F[at(i, j, ++l)] = d * .5; } if (i % 4 === 0) yield; }
  const V = new Int32Array(X * Y * Z).fill(-1), c0 = [.075, .072, .055];
  for (let i = 0; i < X - 1; i++) { for (let j = 0; j < Y - 1; j++) for (let l = 0; l < Z - 1; l++) {
    let m = 0, sx = 0, sy = 0, sz = 0; const f = q => F[at(i + (q & 1), j + (q >> 1 & 1), l + (q >> 2 & 1))]; let any = 0; for (let q = 0; q < 8; q++) if (f(q) < 0) any++; if (!any || any === 8) continue;
    for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b)) { const a = f(q), c = f(q | b); if (a < 0 === c < 0) continue; const t = a / (a - c); sx += (q & 1) + (b === 1 ? t : 0); sy += (q >> 1 & 1) + (b === 2 ? t : 0); sz += (q >> 2 & 1) + (b === 4 ? t : 0); m++; }
    const x = lo[0] + (i + sx / m) * step, y = lo[1] + (j + sy / m) * step, z = lo[2] + (l + sz / m) * step, e = .02, d = body(x, y, z), nx = body(x + e, y, z) - d, ny = body(x, y + e, z) - d, nz = body(x, y, z + e) - d, r = hypot(nx, ny, nz) || 1, ao = min(1, max(.25, .3 + body(x + nx / r * .3, y + ny / r * .3, z + nz / r * .3) * 2.6)), up = max(0, ny / r);
    k.c = c0.map((v, q) => v * ao * (1 + up * [.7, .85, .8][q])); V[at(i, j, l)] = k.v([x, y, z], nx / r, ny / r, nz / r, x * .7 + z, y * .7); } if (i % 6 === 0) yield; }
  for (let i = 1; i < X - 1; i++) { for (let j = 1; j < Y - 1; j++) for (let l = 1; l < Z - 1; l++) { const a = F[at(i, j, l)] < 0; for (const [p, q, r, s, o] of [[at(i + 1, j, l), at(i, j - 1, l - 1), at(i, j, l - 1), at(i, j - 1, l), 0], [at(i, j + 1, l), at(i - 1, j, l - 1), at(i - 1, j, l), at(i, j, l - 1), 1], [at(i, j, l + 1), at(i - 1, j - 1, l), at(i, j - 1, l), at(i - 1, j, l), 2]]) { if (F[p] < 0 === a) continue; const A = V[q], B = V[r], C = V[at(i, j, l)], D = V[s]; if (A < 0 || B < 0 || C < 0 || D < 0) continue; a ? k.I.push(A, B, C, A, C, D) : k.I.push(A, C, B, A, D, C); } } if (i % 12 === 0) yield; }
}
function* tiger(k, near, o) {
  const low = -3; k.s('ashlar', 0xc79b60, .07);
  // two tall slabs of yellow stone with a slot between them, a low step under, a sloped cap above
  for (const s of [-1, 1]) { const a = s < 0 ? -2.6 : .05, b = s < 0 ? -.05 : 2.6; k.s('ashlar', 0xc79b60, .07).box(a, b, .1, 5.35, -1.45, 1.45); k.s('concrete', 0x8d8a82, .05); const y = 5.35, t = 5.95, i = .3; const P = [[a, 1.45], [b, 1.45], [b, -1.45], [a, -1.45]], Q = [[a + (s < 0 ? i : 0), 1.1], [b - (s > 0 ? i : 0), 1.1], [b - (s > 0 ? i : 0), -1.1], [a + (s < 0 ? i : 0), -1.1]]; for (let j = 0; j < 4; j++) { const u = P[j], v = P[(j + 1) % 4], w = Q[(j + 1) % 4], x = Q[j]; k.q([u[0], y, u[1]], [v[0], y, v[1]], [w[0], t, w[1]], [x[0], t, x[1]], [(u[0] + v[0]) / 2 - (a + b) / 2, .2, (u[1] + v[1]) / 2]); } k.q([Q[0][0], t, Q[0][1]], [Q[1][0], t, Q[1][1]], [Q[2][0], t, Q[2][1]], [Q[3][0], t, Q[3][1]], [0, 1, 0]); }
  k.s('dark', 0x3a2c1c).box(-.05, .05, .1, 5.9, -1.3, 1.3, 'lrb');
  if (near) { k.s('dark', 0x7a5c36); for (let j = 1; j < 9; j++) { const y = .1 + j * .583; for (const z of [-1.454, 1.454]) for (const [a, b] of [[-2.6, -.05], [.05, 2.6]]) k.q([a, y, z], [b, y, z], [b, y + .02, z], [a, y + .02, z], [0, 0, z]); for (const x of [-2.604, 2.604]) k.q([x, y, -1.45], [x, y, 1.45], [x, y + .02, 1.45], [x, y + .02, -1.45], [x, 0, 0]); for (let i = 0; i < 6; i++) { const x = -2.35 + i * .86 + (j % 2) * .4; if (abs(x) > .1 && x < 2.5) for (const z of [-1.454, 1.454]) k.q([x, y - .583, z], [x + .018, y - .583, z], [x + .018, y, z], [x, y, z], [0, 0, z]); } } }
  k.s('pave', 0xa29c90).box(-3.6, 3.6, low, .1, -2.5, 2.5); k.s('concrete', 0x8e897e).lathe(0, 0, [[9.7, low], [9.7, .02], [9.4, .05]], near ? 40 : 14); yield;
  k.s('metal', 0x4a473c, .16); k.push(.28, 5.95, 0); k.push(0, 0, 0); yield* skin(k, near ? .07 : .17); k.pop().pop();
  // the wall that holds the lawn towards the embankment, capped; low lamps on poles, benches
  const X = (x, z) => [x - o.x, W.h(x, z) - o.y, z - o.z], inv = (x, z) => TL.from(x, z); for (let i = 1; i < RW.length; i++) for (let j = 0; j < 4; j++) { const p = t => [RW[i - 1][0] + (RW[i][0] - RW[i - 1][0]) * t, RW[i - 1][1] + (RW[i][1] - RW[i - 1][1]) * t], a = p(j / 4), b = p((j + 1) / 4), P = q => { const u = inv(...q); return [u[0], W.h(...q) - o.y, u[1]]; }, A = P(a), B = P(b), c = [B[0] - A[0], B[2] - A[2]], l = hypot(...c), n = [-c[1] / l, c[0] / l]; k.s('ashlar', 0x9c9488); const E = (q, s, y) => [q[0] + n[0] * s, q[1] + y, q[2] + n[1] * s]; for (const s of [-.2, .2]) k.q(E(A, s, -1.2), E(B, s, -1.2), E(B, s, .75), E(A, s, .75), [n[0] * s, 0, n[1] * s]); k.s('concrete', 0xb7b1a5); k.q(E(A, -.27, .75), E(B, -.27, .75), E(B, -.27, .87), E(A, -.27, .87), [-n[0], 0, -n[1]]).q(E(A, .27, .75), E(B, .27, .75), E(B, .27, .87), E(A, .27, .87), [n[0], 0, n[1]]).q(E(A, -.27, .87), E(B, -.27, .87), E(B, .27, .87), E(A, .27, .87), [0, 1, 0]); } yield;
  for (const [x, z] of LAMPS) { const p = TL.to(x, z); k.push(x, W.h(...p) - o.y, z); k.s('metal', 0x8f9594).cyl(0, 0, -.3, 6, .08, .05, near ? 8 : 4); k.s('metal', 0x3a3f42).box(-.28, .28, 5.9, 6.3, -.16, .16, ''); k.s('lamp', 0xfff0d2); k.r = .8; k.q([-.24, 5.93, z > 0 ? -.17 : .17], [.24, 5.93, z > 0 ? -.17 : .17], [.24, 6.27, z > 0 ? -.17 : .17], [-.24, 6.27, z > 0 ? -.17 : .17], [0, 0, z > 0 ? -1 : 1]); k.r = 0; k.pop(); }
  if (near) for (const [x, z, a] of [[-7.6, 2.4, PI / 2], [7.6, 2.4, -PI / 2], [-6.6, -4.6, .96], [6.6, -4.6, -.96]]) bench(k, x, .02, z, a);
}
const LAMPS = [[-8.8, 6.5], [8.8, 6.5], [-8.4, -5.5], [8.4, -5.5], [-4.6, 22], [4.6, 22]];
const tigerPlants = () => { const L = { bush: [], hedge: [] }, p = (t, x, z, s, a = x) => { const q = TL.to(x, z); if (free(...q, .6)) L[t].push([q[0], W.h(...q) - .02 + (hypot(x, z) < 9.4 ? .12 : 0), q[1], a, s]); };
  for (let i = 0; i < 11; i++) for (const s of [-1, 1]) p('bush', s * 3.75, 10.6 + i * 1.9, .85);
  // hedge along the island noses and round yellow bushes on the slope
  for (let i = 0; i < 9; i++) p('bush', 14 + (i % 3) * 1.4, -4 + i * 2.6, 1); const H = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = round(l); for (let i = 0; i < n; i++) { const x = a[0] + (b[0] - a[0]) * (i + .5) / n, z = a[1] + (b[1] - a[1]) * (i + .5) / n; if (free(x, z, .9)) L.hedge.push([x, W.h(x, z) - .02, z, atan2(-(b[1] - a[1]), b[0] - a[0]), 1]); } }; H([-2636, -5194], [-2616, -5198]); H([-2615, -5250], [-2606, -5222]); H([-2636, -5205], [-2632, -5228]); H([-2643, -5210], [-2643, -5262]); return L; };

// ================================================================ the long house on the slope (24 Gagarin Street): three bands of floors, each standing out over the one below, on round piers
function* slab(k, near, o) {
  const X0 = -39.8, X1 = 40.3, Z0 = -12, Z1 = 13.2, SAND = 0xb59a78, CON = 0x928d82, low = -6;
  const band = (x0, x1, z0, z1, y0, floors, blank) => { const top = y0 + floors * 3.4; k.s('concrete', CON).box(x0, x1, y0 - .5, y0 + .55, z0, z1, ''); k.s('dark', 0x26282a).box(x0 + .7, x1 - .7, y0 + .5, top, z0 + .7, z1 - .7);
    for (let f = 0; f < floors; f++) { const y = y0 + f * 3.4; k.s('concrete', f ? 0x9c978b : CON).box(x0 + .1, x1 - .1, y + .4, y + 1.15, z0 + .1, z1 - .1, ''); for (const [w, a, cx, cz] of [[x1 - x0, 0, (x0 + x1) / 2, z1], [x1 - x0, PI, (x0 + x1) / 2, z0], [z1 - z0, PI / 2, x1, (z0 + z1) / 2], [z1 - z0, -PI / 2, x0, (z0 + z1) / 2]]) { k.push(cx, y, cz, a); const n = round(w / (near ? 1.7 : 5)); for (let i = 0; i < n; i++) { const p = -w / 2 + .6 + (w - 1.2) * i / n, q = p + (w - 1.2) / n; k.s('glass', 0x46505a); k.r = rnd() * .82; k.q([p, 1.15, -.45], [q, 1.15, -.45], [q, 2.95, -.45], [p, 2.95, -.45], [0, 0, 1]); if (near) k.s('concrete', 0xa8a296).box(p - .11, p + .11, 1.1, 3, -.45, -.05, 'bt'); } k.r = 0; k.pop(); } k.s('concrete', 0x7f7b71).box(x0 + .05, x1 - .05, y + 2.95, y + 3.4, z0 + .05, z1 - .05, ''); }
    if (blank) { k.s('ashlar', SAND).box(x0, x1, top, top + blank, z0, z1); k.s('concrete', 0xa39d91).box(x0 - .12, x1 + .12, top + blank, top + blank + .35, z0 - .12, z1 + .12, ''); k.s('bitumen', 0x57585b).box(x0, x1, top + blank + .3, top + blank + .36, z0, z1, 'blrkf'); } };
  band(X0, X1, Z0, Z1, 15.2, 2, 2.7); yield; band(X0 + 2, X1 - 5, Z0 + 2.4, Z1 - 2.4, 8.3, 2, 0); yield; band(X0 + 14, X1 - 15, Z0 + 3.6, Z1 - 3.6, 1.4, 2, 0); yield; band(3.6, 19.2, -35, Z0 + 2, 11.8, 2, 1.4); yield;
  k.s('concrete', 0x99948a); for (const x of [X1 - 1.6, X1 - 8.5, X1 - 15.4, 14, 4, -8]) for (const z of [Z0 + 1.8, Z1 - 1.8]) k.cyl(x, z, low, 15.2, .55, .5, near ? 14 : 6, false); for (const x of [5, 17.6]) for (const z of [-33.5, -24]) k.cyl(x, z, low, 11.6, .5, .5, near ? 12 : 6, false); k.s('concrete', 0x7d7970).box(X0 + 16, X1 - 22, low, 1.4, Z0 + 5, Z1 - 5); k.box(X1 - 13, X1 - 9, low, 15, -3, 3);
  k.s('paint', 0x1d3f7a, .5).box(X1 + .1, X1 + .2, 22.3, 24.2, -7, 1); k.s('paint', 0xe9e8e2, .5).box(X1 + .1, X1 + .2, 22.3, 24.2, 2, 11).box(26, 38, 22.3, 24.2, Z0 - .2, Z0 - .1);
}

let RW = [[-2589.5, -5178], [-2583, -5160], [-2576, -5139], [-2569, -5118]];
export function build(ctx) {
  RW = beside(RW);
  const { group, tex, solids } = ctx, add = q => { const make = q.make; q.make = (k, n) => make(k, n, q); group.add(new Spot(q, tex)); }, stop = (L, r = .3) => { for (let i = 1; i < L.length; i++) stopWall(solids, L[i - 1], L[i], r); };
  add({ ...PAL, r: 34, show: 260, make: palace, plants: palacePlants }); add({ x: TIG.x, y: TY, z: TIG.z, a: TIG.a, r: 24, show: 330, make: tiger, plants: tigerPlants }); add({ ...FM, r: 45, show: 380, make: slab }); ctx.place?.('palace', PAL.x, PAL.z, PAL.y); ctx.place?.('tiger', TIG.x, TIG.z, TY);
  ring(solids, [[-16, -.3], [16, -.3], [18, -44], [-19.6, -44]].map(p => PL.to(...p)), .6); stop([[-17.6, FZ(-17.6)], [GATES[0] - 1.9, FZ(GATES[0])]].map(p => PL.to(...p))); stop([[GATES[0] - 1.9, 15.7], [GATES[1] + 1.9, 16.3]].map(p => PL.to(...p)), .2);     // both gates are shut: guards let nobody in
  stop([[-2.4, 1.3], [2.4, 1.3], [2.4, -1.3], [-2.4, -1.3], [-2.4, 1.3]].map(p => TL.to(...p)), .3); stop(RW, .25); ring(solids, [[-2756, -5050], [-2682, -5050], [-2682, -5029], [-2756, -5029]], .6);
  for (const [x, z] of LAMPS) { const p = TL.to(x, z); solids.push([...p, .15]); spot(...p, 9); } spot(...TL.to(0, 4), 13); for (const x of [-12, -4, 4, 12]) spot(...PL.to(x, 5), 9); for (const x of GATES) spot(...PL.to(x, 17.5), 8);
}
export function update() { }
// { "p": { "what": "palace" | "tiger" | "slab" } }: one by itself on flat ground
export async function lab({ scene, tex, p, ground }) { W.h ||= () => 0; const q = { palace: { ...PAL, r: 34, make: palace }, tiger: { ...TIG, r: 24, make: tiger }, slab: { ...FM, r: 45, make: slab } }[p.what || 'palace']; W.h = () => q.y || 0; const o = { ...q, make: null }; o.y ||= 0; const make = q.make; o.make = (k, n) => make(k, n, o); const s = new Spot(o, tex); s.position.set(0, 0, 0); s.o = { ...o, x: 0, y: 0, z: 0 }; s.rotation.y = 0; scene.add(s); s.updateMatrixWorld(true); }
