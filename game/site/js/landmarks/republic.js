// The edge of the upper Republic Square above the junction, after street photographs of 2023: the dark stone overpass with three hoardings and two road mouths, the iron bicycle on it,
// the corner block with the white clover gate, stairs, and the long terrace over the arcade. The land under it is laid level in world.js (RELIEF) and plaindecks.js (republic).
// One frame for everything: x to the right seen from the junction, z out of the edge towards the river, y the height above the sea. rosesquare.js puts it in place.
import { W, openCut, along } from '../world.js';
import { spot } from '../glow.js';
import { Spot, rnd, free } from './stadium.js';
import { plate } from '../plaindecks.js';
import { wall as stopWall, deck as strip } from '../solids.js';

const { PI, sin, cos, atan2, min, max, abs, hypot, round } = Math;
export const at = (x, z) => [-821.8 - .6607 * x + .7507 * z, -1220.2 - .7507 * x - .6607 * z];
const ANG = atan2(.7507, -.6607), D = 439.55, TOP = 440.7, SOF = 436.95, F = 2.35;    // deck, top of its parapet, underside, its face
const XB = -12.5, XW = -3.7, ZB = 20.4, ZT = 17.8, XE = -84, XR = 50, BX = 10, BZ = .35, BIG = 1.8;        // corner block (left, right, front), terrace face, both ends, middle of the bicycle
const PIER = 17.8, LAMPS = [[18.6, -1.2], [38, -1.2], [-9, 4], [-40, -1]];
const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), land = (x, z) => W.h(...at(x, z)), lev = x => x < XW ? plate(-x) + .05 : D - .9 * ease((x - 36) / 14);
const SLATE = [0x4a4743, 0x55514c, 0x5f5a54, 0x443f3b, 0x68635b, 0x514e4a], DARK = 0x4b4743, COPE = 0x78736a;
// where the top is laid: strips from the edge back to the land or the kerb of the street, [x, z front, z back]
let strips; const slab = () => strips ||= [[XE, ZT, -7], [-74, ZT, -9], [-64, ZT, -9], [-54, ZT, -9], [-44, ZT, -8], [-34, ZT, -7], [-24, ZT, -9], [-17, ZT, -14], [XB, ZT, -14.2], [XB, ZB, -14.2], [XW, ZB, -14.4], [XW, F, -15], [6, F, -17], [14, F, -17.3], [22, F, -17.2], [30, F, -15.2], [36, F, -13.6], [41, F, -13], [46, F, -11.5], [XR, F, -9.6]].map(([x, a, b]) => ({ x, a, b, ya: lev(x), yb: x > 0 ? Math.max(land(x, b) + .12, lev(x) - 1.1) : lev(x) }));

// The junction before it is one sheet of asphalt from the wall to the far pavement: no kerbs between its carriageways, no trees, posts, fences or zebras on it
const inv = (x, z) => [-(x + 821.8) * .6607 - (z + 1220.2) * .7507, (x + 821.8) * .7507 - (z + 1220.2) * .6607];
export const sky = (x, z) => { const [a, b] = inv(x, z); return before(x, z) || a > -9 && a < 46 && b > -24 && b < 0; }; // nor trees right behind the bicycle: in the photographs it stands against the sky
export const before = (x, z) => { const [a, b] = inv(x, z); return a > -64 && a < 31 && b > -16 && b < (a > -22 ? 54 : a > -40 ? 46 : 30) || a > 30 && a < 52 && b > -14 && b < 6; };
// Behind the slab the two tubes stay closed until the street above has crossed them (it used to run through the corner of the mouth). For that they lie up to 1.1 m deeper there and are 4.55 m high
function under() {
  const off = z => { const t = (-12 - z) / 36; return 1.1 * (t < 1 ? ease(t) : 1 - max(0, min(1, (-54 - z) / 40))); }, o = [0, 0, 0, 0];
  for (const e of W.edges) { if (e.c !== 2 || !e.un || !e.Y) continue; const [a, b] = inv((e.P[0] + e.P[2 * e.k - 2]) / 2, (e.P[1] + e.P[2 * e.k - 1]) / 2); if (a < 5 || a > 32 || b > 0 || b < -90) continue; const m = e.Y.length - 1; for (let j = 0; j <= m; j++) { along(e, e.L * j / m, o); e.Y[j] -= off(inv(o[0], o[1])[1]); } e.h0 = e.Y[0]; e.h1 = e.Y[m]; if (!e.ramp) e.high = 4.55; }
}
export function forecourt(lay) {
  const P = L => L.map(q => at(...q)); lay(P([[30.5, 2], [XW, 2], [XW, 20], [-12, 20.5], [-24, 24], [-50, 26], [-50, 34], [-30, 36], [-14, 52], [4, 52], [16, 42], [26, 40], [32.5, 37], [31, 18]]), 9); lay(P([[31, 3.4], [50, 3.4], [50, 14], [46, 20], [33, 24], [31.6, 18]]), 1);
  for (const e of W.edges) if (e.c === 2 && !e.br && !e.tu) { const [a, b] = inv((e.P[0] + e.P[2 * e.k - 2]) / 2, (e.P[1] + e.P[2 * e.k - 1]) / 2); if (a > 5 && a < 30 && b > 2 && b < 34) e.lk = { cob: false, kerb: false, pw: 0, pk: 0, kind: 2, h: 50 }; }
  // the two tubes are closed under the slab: no cut in the paving, no railing round it
  for (const e of W.edges) if (e.c === 2 && e.un && !e.ramp && e.Y) { const n = 2 * e.k, A = inv(e.P[0], e.P[1]), B = inv(e.P[n - 2], e.P[n - 1]), q = hypot(A[0] - 18, A[1] - 3) < 12 ? A : hypot(B[0] - 18, B[1] - 3) < 12 ? B : 0; if (!q) continue; const O = openCut(e), m = O.length - 1; for (let j = 0; j <= m; j++) { const s = (q === A ? j : m - j) * e.L / m; if (s > 12) O[j] = 0; } }
  under();
  { const old = W.noMouth; W.noMouth = (x, z) => { const [a, b] = inv(x, z); return a > -2 && a < 38 && b > -24 && b < 6 || old?.(x, z); }; }
  { const old = W.noRock; W.noRock = (x, z) => { const [a, b] = inv(x, z); return a > -110 && a < 62 && b > -34 && b < 26 || old?.(x, z); }; } // the upright edge is masonry, not a cliff
  const old = W.noZebra; W.noZebra = (x, z) => before(x, z) || old?.(x, z);
}

// ---------- the bicycle: dark iron, the same at both ends; y = 0 under the wheels. Modelled 8.6 m long, as measured on street photographs; set up BIG times larger by the owner's wish
function* bicycle(k, near) {
  const I = 0x2d2b2a, G = .95, ax = 2.75, R = 1.55, hy = R, n = near ? 46 : 20, E = near ? 8 : 5, S = c => k.s('metal', c, G);
  for (const s of [-1, 1]) {
    const c = [s * ax, hy], P = (r, a, z) => [c[0] + cos(a) * r, c[1] + sin(a) * r, z], r0 = 1.26, r1 = near ? 1.43 : 1.52, w = .13; S(I);
    for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, m = (a + b) / 2, o = [cos(m), sin(m), 0]; for (const z of [-w, w]) k.q(P(r0, a, z), P(r0, b, z), P(r1, b, z), P(r1, a, z), [0, 0, z]); k.q(P(r1, a, -w), P(r1, b, -w), P(r1, b, w), P(r1, a, w), o).q(P(r0, a, -w), P(r0, b, -w), P(r0, b, w), P(r0, a, w), [-o[0], -o[1], 0]);
      if (near) { const u = a + (b - a) * .24, v = b - (b - a) * .24, r2 = 1.56; for (const z of [-w, w]) k.q(P(r1, u, z), P(r1, v, z), P(r2, v, z), P(r2, u, z), [0, 0, z]); k.q(P(r2, u, -w), P(r2, v, -w), P(r2, v, w), P(r2, u, w), o); for (const q of [u, v]) k.q(P(r1, q, -w), P(r2, q, -w), P(r2, q, w), P(r1, q, w), [(q === u ? 1 : -1) * sin(m), (q === u ? -1 : 1) * cos(m), 0]); } }
    yield; for (let i = 0; i < 8; i++) k.bar(P(.15, i * PI / 4, 0), P(r0 + .03, i * PI / 4, 0), .105, near ? 6 : 4);
    k.push(c[0], c[1], 0); k.prism(Array.from({ length: near ? 14 : 6 }, (_, i, L) => { const a = i / (near ? 14 : 6) * 2 * PI; return [cos(a) * .2, sin(a) * .2]; }), -.34, .34); k.pop();
    // fork: two legs past the wheel, crown, one fat stem leaning in to the bars
    const lean = y => c[0] - s * (y - hy) * .15, up = y => [lean(y), y, 0]; for (const z of [-.24, .24]) k.bar([c[0], hy - .08, z], [lean(hy + 1.8), hy + 1.8, z], .22, E); k.bar([lean(hy + 1.75), hy + 1.75, -.35], [lean(hy + 1.75), hy + 1.75, .35], .26, E).bar(up(hy + 1.7), up(hy + 3.72), .25, E);
    const T = up(hy + 3.68), x1 = T[0] - s * .16, h = T[1]; k.bar([T[0], h, -.3], [T[0], h, .3], .27, E); for (const z of [-1, 1]) { k.bar([T[0], h, z * .25], [x1 + s * .1, h + .1, z * .8], .17, E).bar([x1 + s * .1, h + .1, z * .8], [T[0] - s * .3, h + .13, z * .95], .17, E); k.s('dark', 0x1b1a19, G).bar([T[0] - s * .2, h + .13, z * .93], [T[0] - s * .98, h + .02, z * .98], .24, E); S(I); }
    // down tube to the crank, chain stay, seat post and its fat seat
    const ty = hy + 2.02; k.bar([lean(ty), ty - .04, 0], [s * .2, hy + .04, 0], .24, E).bar([c[0], hy, .3], [0, hy, .3], .09, 4); k.bar([s * 1.02, ty, 0], [s * 1.02, ty + .3, 0], .13, E);
    k.s('dark', 0x201e1d, G); k.push(s * 1.02, ty + .28, 0, s > 0 ? -PI / 2 : PI / 2); { const B = [[-.42, .16, .26], [-.3, .29, .36], [-.08, .27, .34], [.14, .13, .24], [.42, .085, .2]]; for (let i = 1; i < B.length; i++) { const [z0, a, u] = B[i - 1], [z1, b, v] = B[i]; k.q([-a, u, z0], [a, u, z0], [b, v, z1], [-b, v, z1], [0, 1, 0]).q([-a, 0, z0], [a, 0, z0], [b, .04, z1], [-b, .04, z1], [0, -1, 0]); for (const q of [-1, 1]) k.q([q * a, 0, z0], [q * b, .04, z1], [q * b, v, z1], [q * a, u, z0], [q, 0, 0]); } k.q([-.16, 0, -.42], [.16, 0, -.42], [.16, .26, -.42], [-.16, .26, -.42], [0, 0, -1]).q([-.085, .04, .42], [.085, .04, .42], [.085, .2, .42], [-.085, .2, .42], [0, 0, 1]); } k.pop(); yield; }
  S(I); const ty = hy + 2.02; k.bar([-ax + .3, ty, 0], [ax - .3, ty, 0], .25, E); k.push(0, hy, 0); k.prism(Array.from({ length: near ? 20 : 8 }, (_, i) => { const a = i / (near ? 20 : 8) * 2 * PI; return [cos(a) * .4, sin(a) * .4]; }), .22, .36); k.box(-.36, .36, -.2, .2, -.24, .24, ''); k.bar([0, 0, -.42], [0, 0, .42], .16, 6).bar([0, 0, .42], [.42, -.32, .42], .12).bar([0, 0, -.42], [-.42, .32, -.42], .12).box(.28, .6, -.39, -.3, .42, .78, '').box(-.6, -.28, .3, .39, -.78, -.42, ''); k.pop();
  // feet let into the slab
  k.s('concrete', 0x6d6961); for (const s of [-1, 1]) k.box(s * ax - .55, s * ax + .55, -.1, .16, -.32, .32);
}

// ---------- tools
const panels = (k, near, x0, x1, y0, y1, z, step = .62) => { k.s('ashlar', DARK).q([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1]); if (!near) return; const n = max(1, round((x1 - x0) / step)), d = (x1 - x0) / n; for (let i = 0; i < n; i++) { let y = y0; while (y < y1 - .05) { const h = min(y1 - y, 1.1 + rnd() * 1.7), e = .02 + rnd() * .035; k.s('ashlar', SLATE[rnd() * 6 | 0]).box(x0 + i * d + .012, x0 + (i + 1) * d - .012, y + .012, y + h - .012, z, z + e, 'k'); y += h; } } };
const side = (k, near, x, z0, z1, y0, y1, out) => { k.push(x, 0, (z0 + z1) / 2, out * PI / 2); panels(k, near, -(z1 - z0) / 2, (z1 - z0) / 2, y0, y1, 0); k.pop(); };   // a wall across the frame, out = 1: seen from the right
function balusters(k, near, a, b, y0, y1) { const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(2, round(l / .36)); k.s('concrete', 0x8b867b); const P = (t, y) => [a[0] + (b[0] - a[0]) * t, y0 + (y1 - y0) * t + y, a[1] + (b[1] - a[1]) * t]; k.bar(P(0, .95), P(1, .95), .26).bar(P(0, .1), P(1, .1), .24); if (near) for (let i = 0; i < n; i++) { const p = P((i + .5) / n, 0); k.box(p[0] - .075, p[0] + .075, p[1] + .12, p[1] + .88, p[2] - .075, p[2] + .075, 'bt'); } else k.q(P(0, .1), P(1, .1), P(1, .9), P(0, .9)); }
// Steps going from p (height ya) to q (height yb), closed down to the ground, cheeks on both sides
function steps(k, near, p, q, w, ya, yb, foot) { const L = hypot(q[0] - p[0], q[1] - p[1]), n = near ? max(4, round((ya - yb) / .165)) : 5; k.push(p[0], 0, p[1], atan2(q[0] - p[0], q[1] - p[1])); for (let i = 0; i < n; i++) { const y = ya - (ya - yb) * (i + 1) / n; k.s('concrete', 0x827d74).box(-w / 2, w / 2, foot, y, L * i / n, L, 'bkfrl').q([-w / 2, y, L * i / n], [w / 2, y, L * i / n], [w / 2, y + (ya - yb) / n, L * i / n], [-w / 2, y + (ya - yb) / n, L * i / n], [0, 0, 1]); }
  for (const s of [-1, 1]) { const x0 = s * (w / 2 + .17), O = (a, z, y) => [a, y, z]; k.s('ashlar', 0x5a5650); for (const a of [x0 - .17, x0 + .17]) k.q(O(a, 0, foot), O(a, L + .3, foot), O(a, L + .3, yb + .75), O(a, 0, ya + .75), [a - x0, 0, 0]); k.q(O(x0 - .17, L + .3, foot), O(x0 + .17, L + .3, foot), O(x0 + .17, L + .3, yb + .75), O(x0 - .17, L + .3, yb + .75), [0, 0, 1]); k.s('concrete', COPE).q(O(x0 - .2, 0, ya + .76), O(x0 + .2, 0, ya + .76), O(x0 + .2, L + .32, yb + .76), O(x0 - .2, L + .32, yb + .76), [0, 1, 0]); } k.pop(); }
function mast(k, near, x, z, y, h = 9.8) { k.push(x, y, z); k.s('metal', 0x9a9d9c).cyl(0, 0, -.3, h * .72, .17, .11, near ? 10 : 5, false); k.s('metal', 0x55585a).cyl(0, 0, h * .6, h * .76, .2, .16, near ? 8 : 5); for (const s of [-1, 1]) { k.s('metal', 0x77797a).bar([0, h * .73, 0], [s * 1.55, h, 0], .1, 5).bar([0, h * .73, 0], [s * 1.05, h * .765, .1], .09, 4).bar([s * 1.05, h * .765, .1], [s * 1.7, h * .755, .15], .08, 4); for (const [a, b, c] of [[s * 1.5, h - .05, 0], [s * 1.6, h * .75, .15]]) { k.s('metal', 0x2e3133).box(a - .16, a + .5 * s + .16, b, b + .17, c - .16, c + .16, ''); k.s('lamp', 0xffe9c4); k.r = 1; k.box(a - .1, a + .3 * s + .1, b - .03, b, c - .12, c + .12, 't'); k.r = 0; } } k.pop(); }
const wire = (k, a, b, sag = .5, n = 7) => { let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; k.bar(p, q, .035, 3); p = q; } };
const top = (k, i, j) => { const S = slab(), p = S[i], q = S[j]; k.s('pave', 0x97928a).q([p.x, p.ya, p.a], [q.x, q.ya, q.a], [q.x, q.yb, q.b], [p.x, p.yb, p.b], [0, 1, 0]); };
const frame = (k, o) => k.push(at(0, 0)[0] - o.x, -o.y, at(0, 0)[1] - o.z, ANG);

// ---------- the overpass
function* overpass(k, near, o) {
  frame(k, o); const S = slab(), G = 429.5, i0 = S.findIndex(q => q.x === XW && q.a === F);
  for (let i = i0; i + 1 < S.length; i++) top(k, i, i + 1); { const e = S[S.length - 1]; k.s('concrete', 0x6f6b64).q([e.x, e.ya, e.a], [e.x, e.yb, e.b], [e.x, 434, e.b], [e.x, 434, e.a], [1, 0, 0]); }
  // face, parapet with its coping, underside with the ribs of the beams
  panels(k, near, XW, XR, SOF, TOP - .12, F); k.s('ashlar', 0x5b5751).q([XW, 438.3, F - .42], [XR, 438.3, F - .42], [XR, TOP, F - .42], [XW, TOP, F - .42], [0, 0, -1]); k.s('concrete', COPE).box(XW, XR + .1, TOP - .12, TOP, F - .5, F + .12, ''); k.s('ashlar', DARK).box(XR - .02, XR + .02, 434, TOP - .1, F - .42, F, ''); yield;
  k.s('concrete', 0x3d3a37).q([XW, SOF, F], [XR, SOF, F], [XR, SOF, -14], [XW, SOF, -14], [0, -1, 0]); if (near) for (let z = 1; z > -12; z -= 1.5) k.s('concrete', 0x36332f).box(4.8, 30.8, SOF - .3, SOF, z - .16, z + .16, 't'); yield;
  // what it stands on: the block at the left, the pier between the roads, the wall at the right
  const solid = P => k.s('ashlar', 0x47433f).plan(P, G, SOF + .02, { lid: 0 }); solid([[XW, F - .25], [5, F - .25], [5.1, -13], [XW, -13]]); solid([[16.45, 2.1], [19.15, 2.1], [18.5, -13], [16.2, -13]]); solid([[30.6, F - .2], [XR, F - .2], [XR, -9], [29.8, -13]]);
  panels(k, near, XW, 5, G, SOF, F - .25); panels(k, near, 16.45, 19.15, G, SOF, 2.1, .7); panels(k, near, 30.6, XR, G, SOF, F - .2); yield;
  k.s('concrete', 0xa29d92).box(16.3, 19.3, G, land(PIER, 4) + .2, 2, 6.2); k.s('concrete', 0x8f8a80).box(16.6, 19, G, land(PIER, 4) + .95, 2, 2.5);
  { const y = land(PIER, 5); k.s('metal', 0x8a8d8e).cyl(PIER - .5, 5.2, y, y + 2.9, .04, .04, 6).cyl(PIER + 1, 5.4, y, y + 2.5, .04, .04, 6); k.s('paint', 0xb3261d).box(PIER - .85, PIER - .15, y + 2.25, y + 2.95, 5.25, 5.28, ''); k.s('paint', 0xf0efe9).box(PIER - .75, PIER - .25, y + 2.52, y + 2.68, 5.28, 5.295, 'k'); k.s('paint', 0x1f57a4).box(PIER + .7, PIER + 1.3, y + 1.9, y + 2.5, 5.44, 5.47, ''); for (let i = 0; i < 6; i++) k.s('paint', i % 2 ? 0xc0332a : 0xf0efe9).box(PIER + .78, PIER + 1.22, y + .5 + i * .2, y + .7 + i * .2, 5.44, 5.47, ''); }
  // the shop in the wall at the right: a shutter, a dark board with its lamp
  k.s('dark', 0x151516).box(33, 37.6, G, land(35, 3) + 2.8, F - .15, F - .05, 'k'); k.s('paint', 0x20233a, .5).box(32.6, 38, land(35, 3) + 3, land(35, 3) + 4.6, F - .15, F + .06, 'k'); k.s('paint', 0xd9a441, .8).box(33.2, 37.4, land(35, 3) + 3.3, land(35, 3) + 3.55, F + .06, F + .08, 'k').box(34.4, 36.2, land(35, 3) + 3.8, land(35, 3) + 4.2, F + .06, F + .08, 'k'); yield;
  // three hoardings, six metres by three, with adverts of nobody
  const H = [[12, 0x2a63b4, 0x9fd3ea, 0xf0f3f6], [18.9, 0xe5bf23, 0xa8662c, 0xfaf1c8], [25.5, 0xa61f2c, 0x231418, 0xf2e2dc]]; H.forEach(([x, a, b, c], j) => { k.push(x, 437.02, F + .06); k.s('metal', 0x3d4042).box(-3.06, 3.06, -.06, 3.06, 0, .12, 'k'); const z = .125, Q = (l, ...p) => { k.s('paint', l, .55).q(...p.map(q => [q[0], q[1], z + Q.n])); Q.n += .004; }; Q.n = 0; Q(a, [-3, 0], [3, 0], [3, 3], [-3, 3]);
    if (j === 0) { Q(c, [1.3, 0], [3, 0], [3, 3], [.2, 3]); Q(b, [.6, 0], [1.3, 0], [.2, 3], [-.5, 3]); Q(0x2f7fc4, [1.6, 1.5], [2.1, 1.1], [2.6, 1.5], [2.1, 2.5]); Q(0x2a63b4, [1.55, .55], [2.65, .55], [2.65, .8], [1.55, .8]); for (const [y, l] of [[1.75, 2], [1.25, 1.7]]) Q(c, [-2.7, y], [-2.7 + l, y], [-2.7 + l, y + .24], [-2.7, y + .24]); }
    if (j === 1) { Q(0xc99a5a, [1.2, 0], [3, 0], [3, 3], [1.2, 3]); Q(b, [-1, 0], [1.7, 0], [1.2, .9], [-.6, .8]); Q(c, [.3, .8], [1.1, .8], [1.2, 2.5], [.2, 2.5]); Q(0xa0302a, [.35, 1.2], [1.05, 1.2], [1.08, 1.6], [.32, 1.6]); for (const [y, l] of [[2.3, 1.8], [1.85, 1.3], [1.45, 2]]) Q(0xa0302a, [-2.7, y], [-2.7 + l, y], [-2.7 + l, y + .22], [-2.7, y + .22]); }
    if (j === 2) { Q(b, [-.1, .4], [2.7, .4], [2.5, 1.5], [.1, 1.5]); for (let i = 0; i < 5; i++) Q(b, [.15 + i * .5, 1.4], [.5 + i * .5, 1.4], [.45 + i * .5, 1.95], [.2 + i * .5, 1.95]); for (const [y, l] of [[2.45, 1.9], [2.1, 1.4], [1.75, 1.7]]) Q(c, [-2.7, y], [-2.7 + l, y], [-2.7 + l, y + .18], [-2.7, y + .18]); for (let i = 0; i < 3; i++) Q(c, [-2.7 + i * .75, .8], [-2.15 + i * .75, .8], [-2.15 + i * .75, 1.35], [-2.7 + i * .75, 1.35]); }
    if (near) { k.s('metal', 0x35383a); for (const u of [-2, 0, 2]) k.bar([u, 3.05, .1], [u, 3.3, .75], .04, 4).box(u - .2, u + .2, 3.24, 3.34, .68, .84, ''); } k.pop(); }); yield;
  k.push(BX, D, BZ); { const i0 = k.P.length, O = k.m.slice(2, 5); yield* bicycle(k, near); for (let i = i0; i < k.P.length; i++) k.P[i] = O[i % 3] + (k.P[i] - O[i % 3]) * BIG; } k.pop(); if (near) { k.s('lamp', 0xffd9a0); k.r = .7; for (const x of [-6.6, -2.2, 2.2, 6.6]) k.box(BX + x - .16, BX + x + .16, D, D + .14, -1.75, -1.5, ''); k.r = 0; } yield;
  // masts, the backs of road signs, wires over the junction
  for (const [x, z] of LAMPS.slice(0, 2)) mast(k, near, x, z, lev(x)); for (const x of [25, 29]) { k.s('metal', 0x8f9293).cyl(x, -12.6, lev(x) - .8, lev(x) + 3.6, .04, .04, 5); k.s('metal', 0x7d8284).box(x - .3, x + .3, lev(x) + 2.6, lev(x) + 3.6, -12.6, -12.56, ''); }
  // the tall lamp on the pavement at the corner of the wall
  { const x = -.6, z = 15.6, y = land(x, z); k.s('metal', 0xaeb1b0).cyl(x, z, y - .4, y + 8.8, .17, .1, near ? 10 : 5, false).bar([x, y + 8.7, z], [x + 2, y + 9.9, z - .3], .09, 5); k.s('metal', 0x35383a).box(x + 1.8, x + 2.7, y + 9.85, y + 10.02, z - .5, z - .15, ''); k.s('lamp', 0xffe9c4); k.r = 1; k.box(x + 1.9, x + 2.6, y + 9.82, y + 9.85, z - .45, z - .2, 't'); k.r = 0;
    if (near) { k.s('dark', 0x1a1b1c); for (let i = 0; i < 4; i++) wire(k, [x, y + 6 + i * .5, z], [18.6, lev(18.6) + 4.6 + i * .55, -1.2], .7); for (let i = 0; i < 3; i++) { wire(k, [18.6, lev(18.6) + 5 + i * .6, -1.2], [38, lev(38) + 5 + i * .6, -1.2], .5); wire(k, [x, y + 6.2 + i * .5, z], [-24, 442.8 + i * .3, 15], .6); } } }
  // kerbs, lane lines and the stop line on the asphalt
  { const line = (P, w, dash, c, h, l = 'paint') => { k.s(l, c); for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], L = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; for (let s = 0; s < L - .1; s += dash ? 6 : 2) { const e = min(L, s + (dash ? 3 : 2)), q = (s, u, y) => { const x = a[0] + dx * s - dz * u, z = a[1] + dz * s + dx * u; return [x, land(x, z) + y, z]; }; k.q(q(s, -w, h), q(e, -w, h), q(e, w, h), q(s, w, h), [0, 1, 0]); if (h > .1) for (const u of [-w, w]) k.q(q(s, u, -.2), q(e, u, -.2), q(e, u, h), q(s, u, h), [-dz * u, 0, dx * u]); } } };
    line([[5.2, 2.2], [4.9, 14], [3.6, 18.5], [.5, 20.6], [XW, 21.2]], .13, 0, 0x8f8b82, .15, 'concrete'); line([[30.6, 2.2], [31.2, 15], [31.8, 25], [33.4, 36]], .13, 0, 0x8f8b82, .15, 'concrete');
} yield;
  if (near) { const y = land(2.4, 9); for (const x of [1.2, 2.9]) { k.s('dark', 0x23282a).box(x - .65, x + .65, y + .18, y + 1.25, 8.2, 9.2); k.s('dark', 0x181b1c).box(x - .7, x + .7, y + 1.25, y + 1.36, 8.1, 9.25, ''); } } k.pop();
}

// ---------- the corner block, the stairs and the terrace over the arcade
const LAND = 434.5;      // the landing half way
function* terrace(k, near, o) {
  frame(k, o); const S = slab(), G = 429, Y = x => lev(x); for (let i = 0; S[i].x < XW; i++) if (S[i].x !== S[i + 1].x) top(k, i, i + 1); yield;
  // the block: front with the gate, the long wall beside the road
  panels(k, near, XB, XW, G, D, ZB); side(k, near, XW, F - .3, ZB, G, D, 1); side(k, near, XB, ZT, ZB, LAND - .2, D, -1); k.s('concrete', COPE).box(XB, XW + .1, D - .02, D + .12, ZB - .35, ZB + .12, '').box(XW - .35, XW + .1, D - .02, D + .12, F - .4, ZB, ''); balusters(k, near, [XB, ZB - .12], [XW - .1, ZB - .12], D + .06, D + .06); balusters(k, near, [XW - .12, ZB - .12], [XW - .12, F], D + .06, D + .06); k.s('concrete', 0x8b867b).box(XW - .4, XW + .12, D, D + 1.2, ZB - .4, ZB + .12); yield;
  { const x0 = -11.4, x1 = -6.2, y = land(-9, ZB + .5), h = 4.9; k.s('paint', 0x9fa09a).box(x0, x1, y - .3, y + h, ZB, ZB + .16, 'k'); if (near) { k.s('paint', 0xaeafa8); const w = (x1 - x0) / 4, v = h / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const X = x0 + w * i, V = y + v * j; k.s('paint', 0xaeafa8).box(X + .08, X + w - .08, V + .08, V + v - .08, ZB + .16, ZB + .2, 'k'); k.s('dark', 0x202326); if (j) for (const [p, q] of [[0, .12], [0, -.12], [.12, 0], [-.12, 0], [0, 0]]) k.box(X + w / 2 + p - .075, X + w / 2 + p + .075, V + v / 2 + q - .075, V + v / 2 + q + .075, ZB + .2, ZB + .21, 'k'); } k.s('metal', 0x7f8384).box(-8.83, -8.77, y - .1, y + h, ZB + .2, ZB + .24, 'k'); } }
  k.push(XW, 0, 8.5, PI / 2); k.s('paint', 0xb02a26, .35).box(-2.2, 2.2, 432.6, 435.6, .05, .12, 'k'); k.s('paint', 0xf0e8df, .35).box(-1.8, .2, 434.6, 435.1, .12, .13, 'k').box(-1.8, 1.5, 433.6, 433.8, .12, .13, 'k'); k.pop(); yield;
  // upper flight along the wall, landing on its dark cellar, lower flight out to the road
  const z0 = (ZT + ZB) / 2, w = 2.1; steps(k, near, [XB, z0], [-19.6, z0], w, D, LAND, G); balusters(k, near, [-19.6, ZB - .1], [XB, ZB - .1], LAND + .7, D + .06); k.s('concrete', 0x827d74).box(-23.4, -19.6, LAND - .5, LAND, ZT, ZB, ''); k.s('ashlar', DARK).box(-23.4, -23, G, LAND + .8, ZT, ZB, ''); panels(k, near, -23.4, -21.6, LAND - .7, LAND + .8, ZB); k.s('concrete', COPE).box(-23.4, -21.6, LAND + .78, LAND + .88, ZB - .3, ZB + .08, ''); k.s('dark', 0x131313).q([-23, G, ZB - .4], [-19.6, G, ZB - .4], [-19.6, LAND - .5, ZB - .4], [-23, LAND - .5, ZB - .4], [0, 0, 1]);
  steps(k, near, [-20.4, ZB], [-20.4, ZB + 5.4], 2, LAND, land(-20.4, ZB + 5.6) + .02, G); yield;
  // the terrace: a band of dark stone, a deep shadow with columns under it
  const seg = near ? 7 : 4; for (let i = 0; i < seg; i++) { const a = XE + (XB - XE) * i / seg, b = XE + (XB - XE) * (i + 1) / seg, y = Y((a + b) / 2); panels(k, near, a, b, SOF - .1 + y - D, y + 1.05, ZT, .7); k.s('concrete', COPE).box(a, b, y + 1.05, y + 1.17, ZT - .42, ZT + .12, ''); k.s('ashlar', 0x5b5751).q([a, y - .3, ZT - .36], [b, y - .3, ZT - .36], [b, y + 1.06, ZT - .36], [a, y + 1.06, ZT - .36], [0, 0, -1]); if (i % 3 === 2) yield; }
  k.s('concrete', 0x34312e).q([XE, SOF + 1, ZT], [-23, SOF, ZT], [-23, SOF, 12], [XE, SOF + 1, 12], [0, -1, 0]); const zb = x => x < -50 ? 16.2 : 13; k.s('dark', 0x1b1a1a).q([-50, G, 13], [XB, G, 13], [XB, 438, 13], [-50, 438, 13], [0, 0, 1]).q([XE, G, 16.2], [-50, G, 16.2], [-50, 439, 16.2], [XE, 439, 16.2], [0, 0, 1]).q([-50, G, 13], [-50, G, 16.2], [-50, 439, 16.2], [-50, 439, 13], [1, 0, 0]);
  for (let x = -76; x < -24; x += 8.6) { k.s('concrete', 0x5d5952).box(x - .35, x + .35, G, SOF + 1, ZT - 1.5, ZT - .8, 'bt'); } yield;
  const boards = [0x23262a, 0x7a5f2a, 0x31424c, 0x5c2320, 0x2c3a2c]; for (let i = 0, x = -80; x < -26; x += 8.6, i++) { const y = land(x + 3.5, ZT), z = zb(x + 2) + .04; k.s('paint', boards[i % 5], .3).box(x, x + 7, y + 3.2, y + 4.1, z, z + .12, 'k'); k.s('paint', 0xd8d3c6, .4).box(x + 1, x + 4.6, y + 3.52, y + 3.78, z + .12, z + .13, 'k'); k.s('glass', 0x46505a); for (let j = 0; j < 3; j++) { k.r = .3 + rnd() * .65; k.box(x + .1 + j * 2.35, x + 2.3 + j * 2.35, y + .2, y + 3, z, z + .05, 'kb'); } k.r = 0; } k.s('paint', 0x3f6fae, .5).box(-29, -25.4, 438.2, 438.9, ZT + .06, ZT + .12, 'k'); yield;
  side(k, near, XE, 5, ZT, 431, Y(XE) + 1.1, -1); k.s('concrete', COPE).box(XE - .1, XE + .4, Y(XE) + 1.06, Y(XE) + 1.18, 5, ZT + .1, '');
  // the rusty steel tub with its roof garden and pergola, set back behind the parapet
  const a = -60, b = -14.5, z1 = 14.6, z2 = 3.4, R = 442.2; k.s('tin', 0x6b3d28).box(a, b, 439, R, z2, z1); if (near) for (let x = a; x < b - 1; x += 2.6) k.s('tin', rnd() > .5 ? 0x74442b : 0x613725).box(x + .02, x + 2.55, 439.1, R - .03, z1, z1 + .03, 'k'); k.s('rough', 0x3b3a26).box(a + .15, b - .15, R, R + .08, z1 - 1.3, z1 - .1); k.s('wood', 0x7a5a40).box(a + .2, b - .2, R, R + .05, z2, z1 - 1.3); yield;
  k.s('wood', 0x5f4633); for (let x = -40; x <= b - .4; x += 3.1) { for (const z of [z1 - 1.6, z2 + 2]) k.box(x - .08, x + .08, R, R + 2.6, z - .08, z + .08, 'b'); k.box(x - .06, x + .06, R + 2.6, R + 2.8, z2 + 1, z1 - .4, ''); } for (const z of [z1 - 1.6, z2 + 2]) k.box(-40.4, b, R + 2.5, R + 2.62, z - .07, z + .07, ''); if (near) for (let z = z2 + 1.4; z < z1 - .5; z += .9) k.box(-40.4, b, R + 2.8, R + 2.86, z - .03, z + .03, '');
  k.s('glass', 0x46505a); k.r = .7; k.box(-58, -43, R, R + 2.7, z2 + .5, z1 - 3); k.r = 0; k.s('metal', 0x2f3234).box(-58.4, -42.6, R + 2.7, R + 2.95, z2 + .1, z1 - 2.6, ''); if (near) for (let x = -58; x <= -43; x += 2.5) k.box(x - .04, x + .04, R, R + 2.7, z1 - 3, z1 - 2.95, ''); yield;
  if (near) for (let i = 0; i < 5; i++) { const x = -38 + i * 5; k.s('wood', 0x7b5a3c).cyl(x, 9, R + .7, R + .76, .45, .45, 10); k.s('metal', 0x2c3032).cyl(x, 9, R, R + .7, .04, .04, 6, false); for (const q of [-.9, .9]) k.box(x + q - .22, x + q + .22, R + .42, R + .47, 8.8, 9.2, '').box(x + q * 1.22 - .03, x + q * 1.22 + .03, R + .42, R + .9, 8.8, 9.2, '').box(x + q - .2, x + q + .2, R, R + .42, 8.98, 9.02, 'bt'); }
  for (const [x, z] of LAMPS.slice(2)) mast(k, near, x, z > 0 ? 2.2 : z, Y(x)); k.pop();
}
const plants = () => { const L = { bush: [], ivy: [], geranium: [] }; for (let i = 0; i < 38; i++) { const p = at(-59 + i * 1.18, 13.9); L.bush.push([p[0], 442.15, p[1], i, .75 + .5 * abs(sin(i * 1.9))]); } for (let i = 0; i < 7; i++) { const p = at(-34 - i * 5.2, 21); if (!free(...p, .8)) continue; L.bush.push([p[0], W.h(...p) + .55, p[1], i, .9]); L.geranium.push([p[0], W.h(...p) + .75, p[1], i, 1.3]); } return L; };
export const tubs = () => Array.from({ length: 7 }, (_, i) => at(-34 - i * 5.2, 21)).filter(p => free(...p, .8));

export function build(group, tex, solids) {
  for (const h of ['metroOff', 'noFence']) { const old = W[h]; W[h] = (x, z) => before(x, z) || old?.(x, z); }
  const deck = (w, a, b, m, ya, yb) => strip(w, a, b, m, ya + .12, yb + .12); /* the wheels stand on the paving, not in it */
  const add = (x, z, r, show, make, green) => { const p = at(x, z), q = { x: p[0], z: p[1], y: 434, r, show, plants: green }; q.make = (k, n) => make(k, n, q); group.add(new Spot(q, tex)); };
  add(22, -4, 34, 280, overpass); add(-44, 8, 44, 240, function* (k, near, o) { yield* terrace(k, near, o); for (const p of tubs()) { k.push(p[0] - o.x, W.h(...p) - o.y, p[1] - o.z, ANG); k.s('dark', 0x1e2022).box(-.8, .8, -.2, .7, -.45, .45, 'b'); k.pop(); } }, plants);
  // what can be ridden on; what stops the wheels above, below, or on both levels
  const S = slab(); for (let i = 0; i + 1 < S.length; i++) { const p = S[i], q = S[i + 1]; if (q.x - p.x < .1) continue; const m = (p.x + q.x) / 2; deck(W, at(m, (p.a + q.a) / 2), at(m, (p.b + q.b) / 2), q.x - p.x + 1.2, (p.ya + q.ya) / 2, (p.yb + q.yb) / 2); }
  const z0 = (ZT + ZB) / 2, g = land(-20.4, ZB + 5.6); deck(W, at(XB, z0), at(-19.6, z0), 2.1, D, LAND); deck(W, at(-19.6, z0), at(-23, z0), 2.4, LAND, LAND); deck(W, at(-20.4, ZB - .6), at(-20.4, ZB + 5.4), 2, LAND, g);
  const stop = (a, b, r = .2, lo, hi) => stopWall(solids, at(...a), at(...b), r, lo, hi), UP = [438.4, 460], LOW = [400, 438.3];
  stop([XW, F - .2], [XR, F - .2], .22, ...UP); for (const [a, b, r] of [[[XW, F - .4], [4.6, F - .4]], [[4.8, F - .4], [4.9, -13]], [[17.8, 1.4], [17.3, -13], .85], [[30.8, F - .4], [30, -13]], [[31, F - .4], [XR, F - .4]], [[17.8, 3], [17.8, 5.4], .7]]) stop(a, b, r, ...LOW);
  stop([XW - .2, F], [XW - .2, ZB - .2]); stop([XW - .2, ZB - .2], [XB, ZB - .2]); stop([XB, ZB - .1], [-19.2, ZB - .1]); stop([-21.6, ZB - .1], [-23.2, ZB - .1]); stop([-23.2, ZB - .1], [-23.2, ZT]); stop([XB - .2, ZT - .2], [XE, ZT - .2]); stop([XE + .2, ZT], [XE + .2, 5]); for (const x of [-21.6, -19.2]) stop([x, ZB], [x, ZB + 5.5], .1);
  for (const [a, b] of [[[-60, 14.6], [-14.5, 14.6]], [[-14.5, 14.6], [-14.5, 3.4]], [[-14.5, 3.4], [-60, 3.4]], [[-60, 3.4], [-60, 14.6]]]) stop(a, b, .1);
  const post = (x, z, r, lo, hi) => stop([x, z], [x + .01, z], r, lo, hi); for (const [x, z] of LAMPS) post(x, z > 0 ? 2.2 : z, .2, ...UP); for (const s of [-1, 1]) stop([BX + s * 1.2 * BIG, BZ], [BX + s * 4.3 * BIG, BZ], .45, ...UP); post(-.6, 15.6, .2);
  for (const [x, z, r] of [[18.6, 0, 13], [38, 0, 13], [-9, 4, 12], [-40, 0, 13], [1.5, 15, 12], [-20, 24, 9], [-45, 21, 10], [-65, 21, 10], [BX, .5, 10]]) spot(...at(x, z), r);
}
