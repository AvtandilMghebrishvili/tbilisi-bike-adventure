// Public Service Hall by the Mtkvari: seven glass boxes round a high hall, under eleven white petals on steel trees; the arched footbridge at its door.
import * as T from '../../lib/three.module.js';
import { W } from '../world.js';
import { deck as rideDeck, wall as stopWall, walls } from '../solids.js';
import { S, GL, Place, frame, fence, rnd, flag } from './iveria.js';
const F = frame(426, 400.35, -626, .149);     // x: towards the river, z: south, turned as on the map
const SHELL = S(0xe9e9e5, -2, .5), UNDER = S(0xb9bbb9, -2, .7, 0, .5), EDGE = S(0xd6d7d5, -1, .4, .2), TRUNK = S(0xe2e2dd, -1, .45, 0, .35), CONC = S(0xa29d94, 2, .9), PAVE = S(0x97938c, -4, .8), STEEL = S(0xb4b8ba, -1, .35, .7), DARK = S(0x1c1d1e, -1, .6), GREY = S(0x6d7375, -3, .5, .3), FELT = S(0x8a8985, 15, .95), LAMP = S(0xfff2dc, -1, .4, 0, 9);
const fr = (sd, tint = 0x86ad9d) => GL(0xa9bdb2, 1.15, 3.7, 0, 2, tint, sd), clearG = sd => GL(0x59655f, 1.5, 4.2, 0, 2, 0x7c9f92, sd), roofG = sd => GL(0x9aa3a3, 1.6, 1.6, 0, 1, 0x5d7f84, sd);

/* The petals: middle, half length, half width, turn, height of the lower rim, rise, lean along and across, then the feet of its trees */
const P = [
  { x: 1, z: -57, a: 24, b: 16.5, r: 1.45, y: 17.6, h: 6.3, l: .03, w: -.05, f: [[-13, -65, 1], [16, -62, 1]] },
  { x: -29, z: -41, a: 22, b: 15.5, r: 1.05, y: 19.2, h: 6.1, l: .02, w: .05, f: [[-34, -49.5, 1], [-41, -31, 1]] },
  { x: -36, z: -9, a: 25, b: 17.5, r: 1.72, y: 20.8, h: 6.6, l: -.04, w: -.10, f: [[-45, -19, 1], [-45, 3, 1]] },
  { x: -29, z: 29, a: 24, b: 17, r: 1.35, y: 25, h: 6.6, l: .05, w: -.30, f: [[-34, 20, 1.15], [-34, 38, 1]] },
  { x: 3, z: 56, a: 26, b: 18, r: .12, y: 19.4, h: 6.9, l: .03, w: -.05, f: [[-14.5, 58, 1], [-3, 68.5, 1], [20, 62, 1]] },
  { x: 32, z: 35, a: 25, b: 16, r: 1.62, y: 18.8, h: 6.2, l: -.02, w: -.06, f: [[45, 24, 1], [45, 46, 1]] },
  { x: 33, z: -2, a: 21, b: 14.5, r: 1.5, y: 20.2, h: 5.8, l: .04, w: -.08, f: [[45, -8, 1], [45, 8, 1]] },
  { x: 25, z: -33, a: 21, b: 14, r: 1.25, y: 19.6, h: 5.8, l: -.03, w: -.07, f: [[30, -42, 1], [30.5, -24, 1]] },
  { x: -7, z: -26, a: 25, b: 18.5, r: .75, y: 30, h: 8.0, l: -.17, w: .08, f: [[-13.5, -34, 1.2], [3, -16, 1.2]] },
  { x: 7, z: 21, a: 26, b: 19, r: 2.2, y: 31, h: 8.3, l: .13, w: -.08, f: [[1, 27, 1.2], [13, 13, 1.2]] },
  { x: -10, z: 2, a: 27, b: 17.5, r: 2.75, y: 27.6, h: 7.5, l: .22, w: .04, f: [[-13.5, 8, 1.2]] }];
// k 0..1 from the crown to the rim, t round it; top or lower skin
const skin = (p, k, t, top) => { const c = Math.cos(t), s = Math.sin(t), e = 1 - .22 * c - .06 * Math.cos(2 * t), lx = p.a * k * c * (1 + .05 * c), lz = p.b * k * s * e, q = Math.max(0, 1 - k * k), y = top ? p.h * Math.pow(q, .85) + .34 : p.h * .42 * q * q, bend = -.055 * p.h * k * k * c * c * 4 + (lx * p.l + lz * p.w), cr = Math.cos(p.r), sr = Math.sin(p.r); return [p.x + lx * cr + lz * sr, p.y + y + bend, p.z - lx * sr + lz * cr]; };
const below = (p, x, z) => { let k = 0, t = 0, best = 1e9, y = p.y; for (let i = 0; i <= 20; i++) for (let j = 0; j < 40; j++) { const q = skin(p, i / 20, j / 40 * 6.2832, false), d = (q[0] - x) ** 2 + (q[2] - z) ** 2; if (d < best) { best = d; y = q[1]; } } return y; };
function petal(s, p, fine) {
  const n = fine ? 56 : 18, m = fine ? 14 : 4, L = p.a * 5; const K = v => v * (1.65 - .65 * v);     // rings crowd at the rim, where the curve is tight
  s.mat(SHELL); s.sheet((u, v) => skin(p, .004 + .996 * K(v), u * 6.2832, true), n, m, L, p.b); s.mat(EDGE); s.sheet((u, v) => { v = 1 - v; const a = skin(p, 1, u * 6.2832, false), k = Math.sin(v * Math.PI) * .12, o = Math.hypot(a[0] - p.x, a[2] - p.z); return [a[0] + (a[0] - p.x) / o * k, a[1] + .34 * v, a[2] + (a[2] - p.z) / o * k]; }, n, fine ? 3 : 1);
  s.mat(UNDER); s.sheet((u, v) => skin(p, .004 + .996 * K(1 - v), u * 6.2832, false), n, m, L, p.b, (u, v) => 1 - .38 * v);
  if (!fine) return; s.mat(S(0xa9acaa, -1, .6, 0, .35)); const N = 14; for (let i = 0; i < N; i++) { const t = i / N * 6.2832; let a = null; for (let j = 0; j <= 7; j++) { const b = skin(p, .1 + .87 * j / 7, t, false); b[1] -= .09; if (a) s.rod(a, b, .07, .07, 4); a = b; } } // ribs under the skin
}
// A steel tree: three or four slim stems from one foot, running close together, then branching out under the petal
function tree(s, p, x, z, k, y0, fine) {
  const N = fine ? 10 : 3, Y = below(p, x, z), sd = Math.abs(x * 13 + z * 7) % 6.28, H = Y - y0, q = 3; for (let i = 0; i < q; i++) { const a = sd + i * 6.2832 / q, r0 = .55 * k, r1 = 1.0 * k, r2 = 4.6 * k, h = y0 + H * (.60 + .07 * i), A = [x + Math.cos(a) * r0, y0 - .3, z + Math.sin(a) * r0], B = [x + Math.cos(a) * r1, h, z + Math.sin(a) * r1], X = x + Math.cos(a) * r2, Z = z + Math.sin(a) * r2, C = [X, below(p, X, Z) + .15, Z];
    s.mat(TRUNK); s.rod(A, B, .33 * k, .27 * k, N); s.rod(B, C, .27 * k, .15 * k, N); if (fine) s.ball(...B, .275 * k, .29 * k, .275 * k, 8); const a2 = a + .9, X2 = x + Math.cos(a2) * r2 * 1.12, Z2 = z + Math.sin(a2) * r2 * 1.12, M = [B[0] + (C[0] - B[0]) * .22, B[1] + (C[1] - B[1]) * .22, B[2] + (C[2] - B[2]) * .22]; s.rod(M, [X2, below(p, X2, Z2) + .15, Z2], .19 * k, .11 * k, fine ? 8 : 3); }
  if (fine) { s.mat(CONC); s.turn(x, z, [[1.15 * k, y0 - .2], [1.15 * k, y0 + .16], [1.05 * k, y0 + .22], [0, y0 + .22]], 20); s.mat(LAMP); for (let i = 0; i < 3; i++) { const a = sd + i * 2.0944 + 1; s.turn(x + Math.cos(a) * 1.5, z + Math.sin(a) * 1.5, [[.13, y0], [.13, y0 + .1], [0, y0 + .1]], 8); } }
}
/* The boxes: x0 z0 x1 z1, set-back ground floor, hanging box, set-back top */
const BOX = [[-14.3, -66, 17.3, -45, 4.2, 12.6, 15.8], [-28.9, -50.4, -6, -30, 4.6, 13.4, 17], [-41.7, -30.5, -13, 10.9, 4.4, 14.2, 18.4], [-30.1, 10.9, -6, 45.4, 4.6, 15.4, 19.6], [-12.1, 40, 17.2, 66.1, 4.4, 14, 17.4], [16, 12, 43, 54.7, 4.4, 13, 16.6], [16, -17, 43, 12, 4.2, 14.4, 18], [-4, -46.4, 27.7, -16, 4.4, 14, 17.8]];
function glassBox(s, g, x0, z0, x1, z1, y0, y1, m, lid = true) { g.mat(m); const q = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); g.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], [[0, y0], [l, y0], [l, y1], [0, y1]]); }; q([x0, z1], [x1, z1]); q([x1, z1], [x1, z0]); q([x1, z0], [x0, z0]); q([x0, z0], [x0, z1]); if (lid) { s.mat(FELT); s.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); } }
function* hall(s, g, fine) {
  s.in(); g.in(); const R = rnd(91);
  // platform with a stair along the avenue side and walls down to the ground
  s.mat(PAVE).box(-22, -5, -68, 50, 0, 72, 'd').box(-49, -5, -68, -22, 0, 38, 'd'); s.quad([-49, 0, 38], [-35.5, 0, 55], [-22, 0, 72], [-22, 0, 38]); s.quad([-49, -5, 38], [-22, -5, 72], [-22, 0, 72], [-49, 0, 38]); // the corner is cut where the embankment passes
  s.mat(CONC); { const a = [-49.24, 38.2], b = [-22.2, 72.24], c = [-48.8, 37.8], d = [-21.8, 71.8], f = (p, y) => [p[0], y, p[1]]; s.quad(f(a, -5), f(b, -5), f(b, .5), f(a, .5)); s.quad(f(a, .5), f(b, .5), f(d, .5), f(c, .5)); s.quad(f(d, 0), f(c, 0), f(c, .5), f(d, .5)); }
  for (const [x0, z0, x1, z1] of [[-49.3, -68.3, 50.3, -68], [-22, 72, 50.3, 72.3], [-49.3, 12, -49, 38], [-49.3, -68.3, -49, -26], [50, -68.3, 50.3, 72.3]]) s.box(x0, -5, z0, x1, .5, z1, 'd');
  { const n = fine ? 17 : 4, H = 2.72, D = 6; s.mat(CONC); for (let i = 0; i < n; i++) s.box(-49 - (i + 1) * D / n, -4, -25, -49 - i * D / n, -(i + 1) * H / n, 11, 'dr'); s.box(-55.4, -4, -25.4, -49, .5, -25, 'd').box(-55.4, -4, 11, -49, .5, 11.4, 'd'); if (fine) { s.mat(STEEL); for (const z of [-15, -4, 5]) { s.rod([-49, .95, z], [-55, -1.75, z], .025, .025, 6); for (const t of [0, .5, 1]) s.rod([-49 - 6 * t, -2.72 * t, z], [-49 - 6 * t, .95 - 2.7 * t, z], .02, .02, 6); } } }
  for (const [i, [x0, z0, x1, z1, a, b, c]] of BOX.entries()) {
    const k = .1 + i * .11, i1 = 1.6; glassBox(s, g, x0 + i1, z0 + i1, x1 - i1, z1 - i1, 0, a, clearG(k), false); s.mat(DARK, .8); s.quad([x0, a, z0], [x1, a, z0], [x1, a, z1], [x0, a, z1]); const mid = a + 5.1, o = i % 2 ? .75 : 0; // two trays, one pushed past the other
    glassBox(s, g, x0, z0, x1, z1, a, mid, fr(k)); s.mat(GREY).box(x0 - .06, mid - .16, z0 - .06, x1 + .06, mid + .1, z1 + .06, 'd'); glassBox(s, g, x0 + o, z0 + o, x1 - o, z1 - o, mid + .1, b, fr(k + .05, 0x8db3a4)); glassBox(s, g, x0 + 3.2, z0 + 3.2, x1 - 3.2, z1 - 3.2, b, c, clearG(k + .07));
    s.mat(GREY); s.box(x0 - .1, a - .12, z0 - .1, x1 + .1, a + .12, z1 + .1, 'd').box(x0 + o - .1, b - .12, z0 + o - .1, x1 - o + .1, b + .3, z1 - o + .1, ''); s.box(x0 + 3, c - .1, z0 + 3, x1 - 3, c + .22, z1 - 3, '');
    if (fine) { s.mat(TRUNK, .9); for (const x of [x0 + .9, (x0 + x1) / 2, x1 - .9]) for (const z of [z0 + .8, z1 - .8]) s.turn(x, z, [[.24, 0], [.24, a]], 14); // rail round the roof terrace, plant and blinds
      s.mat(STEEL); for (const [p, q, u, v] of [[x0 + o, z1 - o - .2, x1 - o, z1 - o - .2], [x0 + o, z0 + o + .2, x1 - o, z0 + o + .2], [x0 + o + .2, z0 + o, x0 + o + .2, z1 - o], [x1 - o - .2, z0 + o, x1 - o - .2, z1 - o]]) { for (const y of [.7, 1.1]) s.rod([p, b + .2 + y, q], [u, b + .2 + y, v], .025, .025, 5); const n = Math.round(Math.hypot(u - p, v - q) / 2); for (let j = 0; j <= n; j++) s.rod([p + (u - p) * j / n, b + .2, q + (v - q) * j / n], [p + (u - p) * j / n, b + 1.3, q + (v - q) * j / n], .022, .022, 4); }
      // thin green blades standing off the glass
      const n = Math.floor((z1 - z0) / 2.3); s.mat(S(0xaebdb4, -1, .3, .2)); for (let j = 1; j < n; j++) if (R() < .7) { const z = z0 + j * 2.3; s.box(x0 - .22, a + .2, z - .025, x0, mid - .2, z + .025, 'rtd'); s.box(x1, a + .2, z - .025, x1 + .22, mid - .2, z + .025, 'ltd'); } yield; }
  }
  // the hall in the middle, clear glass all the way up, and the glazed gaps between the petals
  glassBox(s, g, -14, -40, 17, 45, 13, 25.6, clearG(.77), false); g.mat(roofG(.35)); g.quad([-14, 25.6, 45], [17, 25.6, 45], [17, 27.4, 0], [-14, 27.4, 0]); g.quad([-14, 27.4, 0], [17, 27.4, 0], [17, 25.6, -40], [-14, 25.6, -40]); s.mat(EDGE); s.box(-14.3, 25.4, -40.3, 17.3, 25.75, -40, '').box(-14.3, 25.4, 45, 17.3, 25.75, 45.3, '').box(-14.3, 25.4, -40, -14, 27.5, 45, '').box(17, 25.4, -40, 17.3, 27.5, 45, ''); yield;
  for (const p of P) { petal(s, p, fine); yield; for (const [x, z, k] of p.f) { const top = Math.abs(x) < 14.2 && z > -40 && z < 45 && p.y > 26; tree(s, p, x, z, k, top ? 14 : 0, fine); } yield; }
  // doors in the avenue front under a thin glass roof
  s.mat(GREY).box(-46.2, 3.5, -13, -40, 3.75, -2, ''); s.mat(STEEL).box(-40.25, 0, -10.6, -39.9, 3, -4.4, 'r'); g.mat(clearG(.5)); for (let i = 0; i < 4; i++) { const z = -10.3 + i * 1.5; g.quad([-40.3, .08, z], [-40.3, .08, z + 1.35], [-40.3, 2.8, z + 1.35], [-40.3, 2.8, z], [[z, 0], [z + 1.35, 0], [z + 1.35, 2.8], [z, 2.8]]); }
  if (fine) { yield; for (let i = 0; i < 4; i++) { const z = -10.3 + i * 1.5; s.mat(STEEL).box(-40.42, .9, z + (i % 2 ? .16 : 1.12), -40.36, 1.9, z + (i % 2 ? .2 : 1.16)); } s.mat(LAMP); for (let z = -12; z < -2; z += 1.6) s.box(-43.6, 3.47, z, -43.3, 3.5, z + .3, 't');
    // white tubs in a row, benches, lamps, flag poles
    s.mat(S(0xe8e8e4, -1, .4)); for (const [x, z] of POTS) s.turn(x, z, [[.34, 0], [.36, .05], [.52, .95], [.55, 1], [.47, 1], [.45, .86], [0, .86]], 18); for (const [x, z] of [[-47, -33], [-47, -40], [-47, 18], [-47, 30], [30, 60], [36, 60], [48, -30], [48, 34]]) { s.mat(CONC).box(x - .28, 0, z - 1, x + .28, .4, z + 1, 'd'); s.mat(S(0x6b4a2f, 13, .7)); for (let i = 0; i < 4; i++) s.box(x - .3 + i * .155, .4, z - 1.02, x - .19 + i * .155, .45, z + 1.02, 'd'); }
    for (const [x, z] of POSTS) { s.mat(STEEL); s.turn(x, z, [[.13, 0], [.13, .3], [.07, .34], [.055, 4.6]], 10); s.mat(LAMP); s.turn(x, z, [[.05, 4.5], [.2, 4.55], [.2, 4.75], [0, 4.78]], 12); } s.mat(STEEL); for (const z of POLES) s.rod([-47.6, 0, z], [-47.6, 10, z], .07, .035, 8); yield; }
}
const POTS = [-22, -19, -16, 3, 6, 9].map(z => [-46.6, z]), POSTS = [[-47.5, -58], [-47.5, 34], [-33, 55], [-20, 70], [12, 70], [40, 70], [48, 52], [48, 14], [48, -18], [48, -52], [22, -66.5], [-30, -66.5]], POLES = [13.6, 15.2, 16.8];
const BED = [[-47.8, 22, -43.5, 28], [-47.8, 48, -36, 68], [-47.8, -64, -34, -53], [24, 58, 47, 70]];

/* The footbridge over the embankment: a white wing that springs from the platform's foot to the pavement across the road */
const A0 = [331, -553], B0 = [391, -604], FBX = (A0[0] + B0[0]) / 2, FBZ = (A0[1] + B0[1]) / 2, FL = Math.hypot(B0[0] - A0[0], B0[1] - A0[1]) / 2, FR = -Math.atan2(B0[1] - A0[1], B0[0] - A0[0]);
let BF = null; const deck = t => { const u = Math.abs(t), k = (Math.cos(Math.PI * Math.min(1, u)) + 1) / 2; return 8.3 * Math.pow(k, .9) + .15; };
function* span(s, g, fine) {
  s.in(); g.in(); const n = fine ? 44 : 14, ya = BF.h(-FL, 0), yb = BF.end ?? 0, y = t => deck(t) + ya + (yb - ya) * (t + 1) / 2, w = 2, pt = t => { const u = Math.min(1, Math.abs(t)); return Math.max(.22, .55 + .3 * Math.sin(Math.PI * u) - .3 * u); }, X = t => t * FL, Z = t => 2.2 * Math.sin(t * Math.PI * .5) ** 3;
  const line = (f, su) => (u, v) => { const t = u * 2 - 1, q = f(v, pt(t)); return [X(t), y(t) + q[1], Z(t) + q[0]]; }; s.mat(PAVE); s.sheet((u, v) => line(v => [w - v * w * 2, 0])(u, v), n, 1, FL * 2, 4); s.mat(S(0xc3c7c8, -2, .4, .1)); const m = fine ? 10 : 4; s.sheet((u, v) => line((v, h) => { const a = v * Math.PI; return [(w + .3) * Math.cos(a) * -1 * (1 - .28 * Math.sin(a)), .12 - h * Math.sin(a)]; })(u, v), n, m, FL * 2, 6); s.mat(EDGE); for (const q of [-1, 1]) s.sheet((u, v) => line(v => [q * (w + (q > 0 ? .3 - v * .34 : -.04 + v * .34)), .12])(u, v), n, 1, FL * 2, .3);
  for (const t of [-.52, .62]) for (const e of [-1, 1]) { const x = t * FL, top = y(t) - pt(t) * .8, gr = BF.h(x, 0) - .3; s.mat(TRUNK); s.rod([x + e * 1.7, gr, Z(t) + e * .7], [x + e * .35, top, Z(t) + e * 1], .3, .22, fine ? 10 : 4); s.rod([x - e * 1.4, gr, Z(t) + e * .9], [x + e * .2, top, Z(t) - e * .6], .26, .2, fine ? 10 : 4); }
  yield; if (!fine) return; for (const q of [-1, 1]) { for (let i = 0; i < n; i++) { const t0 = i / n * 2 - 1, t1 = (i + 1) / n * 2 - 1, z = q * (w - .06), a = [X(t0), y(t0) + .1, Z(t0) + z], b = [X(t1), y(t1) + .1, Z(t1) + z], c = [b[0], b[1] + 1, b[2]], d = [a[0], a[1] + 1, a[2]]; s.mat(STEEL); s.rod(d, c, .03, .03, 6); for (const e of [.25, .45, .65, .85]) s.rod([a[0], a[1] + e, a[2]], [b[0], b[1] + e, b[2]], .009, .009, 3); s.box(a[0] - .015, a[1] - .2, a[2] - .04, a[0] + .015, d[1], a[2] + .04, 'd'); } yield; }
}
export const ids = ['mushrooms'];
export const clear = [];     // the data already leaves this footprint empty
export function build({ tex, group, solids, place, ll }) {
  const p = new Place(tex, (s, g) => hall(s, g, false), (s, g) => hall(s, g, true), 80); p.position.set(F.x, F.y, F.z); p.rotation.y = F.ry; group.add(p); place('mushrooms', F.x, F.z, F.y);
  p.extra = g => { for (const z of POLES) { const f = flag(); f.position.set(-47.55, 8.8, z); g.add(f); } const G = group.parent?.userData.green; if (!G?.put) return; const R = rnd(7), box = POTS.map(([x, z]) => [x, .85, z, z, .85]), hedge = [], tuft = []; for (const [x0, z0, x1, z1] of BED) for (let i = 0; i < (x1 - x0) * (z1 - z0) / 5; i++) (i % 3 ? tuft : hedge).push([x0 + R() * (x1 - x0), 0, z0 + R() * (z1 - z0), R() * 6, .8 + R() * .6]); try { G.put(g, 'boxball', box); G.put(g, 'bush', hedge); G.put(g, 'tuft', tuft); } catch (e) { console.warn('plants', e.message); } };
  BF = frame(FBX, W.h(FBX, FBZ), FBZ, FR); BF.end = F.y - BF.y; const q = new Place(tex, (s, g) => span(s, g, false), (s, g) => span(s, g, true), 30); q.position.set(BF.x, BF.y, BF.z); q.rotation.y = BF.ry; group.add(q);
  for (const x of [-.52, .62]) solids.push([BF.x + x * FL * BF.c, BF.z - x * FL * BF.s, 1.9]);
  // The platform is open to all: up the stair on the avenue side, round the glass boxes, under the petals. Its low walls, the boxes and the trees stop the wheel
  const to = (x, z) => [F.x + x * F.c + z * F.s, F.z - x * F.s + z * F.c]; rideDeck(W, to(-49, 2), to(50, 2), 140, F.y, F.y); rideDeck(W, to(-55, -7), to(-49, -7), 36, F.y - 2.72, F.y);
  { const E = [[-49, 11.4], [-49, 38], [-22, 72], [50, 72], [50, -68], [-49, -68], [-49, -25.4]]; for (let i = 1; i < E.length; i++) stopWall(solids, to(...E[i - 1]), to(...E[i]), .3); for (const z of [-25.2, 11.2]) stopWall(solids, to(-55.2, z), to(-49, z), .3); }
  BOX.forEach(([x0, z0, x1, z1]) => walls(solids, to, x0 + 1.4, z0 + 1.4, x1 - 1.4, z1 - 1.4, .5)); walls(solids, to, -14, -40, 17, 45, .5); for (const p of P) for (const [x, z, k] of p.f) solids.push([...to(x, z), 1.25 * k]); for (const [x, z] of POTS) solids.push([...to(x, z), .55]);
}
export function update() { }
// For the lab in iveria.js
export const shows = { hall: [hall, 80], bridge: [function* (s, g, f) { BF = frame(0, 0, 0, 0); yield* span(s, g, f); }, 30] };
