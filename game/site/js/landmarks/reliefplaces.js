// Ground finished where the relief was put right (RELIEF in world.js): the yard of the television tower on Mtatsminda, and Tamarashvili Street between its two rock walls.
// Lines come from the open map (ODbL), looks from street photographs; what is guessed stands in notes/w-relief.md.
import { W, rand } from '../world.js';
import { Spot, cleared, trees, lawn, free, inHouse, lamp } from './stadium.js';
import { fell } from './oldchurches.js';
import { wall as stopWall } from '../solids.js';
import { spot } from '../glow.js';

const { hypot, atan2, max, min, abs, round, sin, cos, PI } = Math;
const lay = (k, P) => { const n = W.ground.length; lawn(P); W.ground[n].k = k; };
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const cut = (L, d) => { const Q = []; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / d)); for (let j = i > 1 ? 1 : 0; j <= n; j++) Q.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } return Q; };

// ---------- the yard of the tower
const YARD = [[-1414, -302], [-1337, -302], [-1337, -304], [-1268, -291], [-1268, -262], [-1276, -240], [-1288, -219], [-1331, -215], [-1388, -224.5], [-1413, -231]];
const FENCE = [[-1397.3, -227.8], [-1401.3, -224.8], [-1440.8, -234.7], [-1470.3, -243.7], [-1474.4, -245], [-1470.6, -268.6], [-1447.1, -284.1], [-1417.4, -307.4], [-1388.7, -311.8], [-1363, -318.8], [-1305.7, -321.7], [-1270.8, -312.2], [-1248.5, -302.2], [-1272, -235.9]], FENCE2 = [[-1389, -222.2], [-1352.6, -214.2], [-1332.1, -212.7]], FENCE3 = [[-1332.1, -212.7], [-1328.8, -221.6]];
const BEDS = [[[-1384, -222.6], [-1353, -215.8], [-1333, -214.4], [-1334, -219.4], [-1354, -220.6], [-1382.5, -226.4]], [[-1372, -296], [-1345, -296], [-1345, -301], [-1372, -301]], [[-1340, -254], [-1334, -256], [-1330, -247], [-1337, -245]], [[-1412, -234], [-1402, -231.5], [-1403, -236], [-1412, -237]]];
const LAMPS = [[-1384, -229, 2.9], [-1360, -223.4, 0], [-1334, -222, 0], [-1410, -256, 1.57], [-1410, -282, 1.57], [-1375, -294, 0], [-1343, -294, 0], [-1366, -246, .6]];
// marked bays: first corner, along the row, into the bay, how many
const BAYS = [[[-1383, -238.2], [.977, .213], [.213, -.977], 6], [[-1377, -293], [1, 0], [0, 1], 12], [[-1366, -229.4], [.987, .16], [.16, -.987], 10]];

// ---------- Tamarashvili Street
const WALLW = [[-4674, -2649], [-4682.5, -2585], [-4689, -2536], [-4697, -2478]], FOOTE = [[-4614.4, -2645], [-4618, -2600], [-4622.4, -2540], [-4626.4, -2494]];
const PICKET = [[-4612.6, -2658], [-4613, -2666], [-4612.4, -2684]], PICKET2 = [[-4611.6, -2702], [-4596.6, -2864]], PICKET3 = [[-4596, -2876], [-4593, -2908]], BOARDS = [[-4674.4, -2678], [-4670.2, -2721], [-4658.2, -2840], [-4654.6, -2902]];
const MEDIAN = [[-4664.6, -2536], [-4652.8, -2670], [-4640, -2846], [-4620.6, -2846], [-4629.4, -2679], [-4641.4, -2534], [-4646, -2484], [-4666, -2484]];
const mid = z => { const M = [[-2476, -4658], [-2619, -4648], [-2791, -4633], [-2854, -4628]]; let i = 1; while (i < 3 && z < M[i][0]) i++; const [a, x] = M[i - 1], [b, y] = M[i]; return x + (y - x) * (z - a) / (b - a); };       // the walk down the middle
const kerbW = z => z > -2536 ? -4670 + 5.6 - (z + 2536) * .092 : -4670 + 5.6 + (-2536 - z) * 12 / 134, kerbE = z => z > -2534 ? -4636 - 5.6 - (z + 2534) * .086 : -4636 - 5.6 + (-2534 - z) * 12 / 145;
const BOX = [-4616, -2694], GAS = [-4661, -2433.5];

function planting() {
  const R = rand(77), out = [], slope = (x, z) => hypot(W.h(x + 5, z) - W.h(x - 5, z), W.h(x, z + 5) - W.h(x, z - 5)) / 10;
  fell((x, z) => inside(MEDIAN, x, z) || x > -4740 && x < -4560 && z > -2670 && z < -2470 && slope(x, z) > .75 || inside(YARD, x, z) || hypot(x - GAS[0], z - GAS[1]) < 13 || hypot(x - BOX[0], z - BOX[1]) < 7);
  // stone pines, cedars and spruces between the carriageways, on both sides of the walk
  for (let z = -2492; z > -2844; z -= 5.6) for (const s of [-1, 1]) for (const f of [.34, .78]) { const c = mid(z), k = s < 0 ? kerbW(z) : kerbE(z), Z = z + (R() - .5) * 3, x = c + (k - c) * f + (R() - .5) * 1.4; if (abs(x - c) < 2.4 || abs(x - k) < 1.5 || R() < .2 || !free(x, Z, 1.2)) continue; const q = R(); out.push([x, Z, (R() < .45 ? 64 : 32) + (q < .62 ? 11 : q < .9 ? 12 : 13)]); }
  // a thin row of robinias and cypresses at the foot of the western rock, behind the wall
  for (let i = 0; i < 24; i++) { const z = -2646 + i * 5.2, x = -4674 - (z + 2649) * .1345 - 3.2 - R(); if (R() < .3 || z > -2532 && R() < .5 || slope(x, z) > 1.1) continue; out.push([x, z, 32 + (R() < .6 ? 4 : 13)]); }
  // behind the white fence
  for (let z = -2706; z > -2860; z -= 7) for (const d of [4.5, 10]) { const x = -4611.6 + (-2702 - z) * .0926 + d + R() * 2, q = R(); if (q > .2 && !inHouse(x, z) && free(x, z, 1)) out.push([x, z, 32 + (q < .5 ? 11 : q < .7 ? 0 : 2)]); }
  trees(out);
}
export const ids = ['tamarashvili'];
export const clear = cleared([[-4615.9, -2694.1, 2], [-4665.4, -2433.6, 2], [-4656.2, -2433.5, 2]], () => {
  planting(); lay(9, YARD); for (const b of BEDS) lay(1, b); lay(1, MEDIAN); lay(3, [...WALLW, [-4684, -2478], [-4676, -2536], [-4669, -2585], [-4663, -2649]]);
  for (const g of W.ground) if (g.k === 6 && abs(g.box[0] + 4619) < 3 && abs(g.box[1] + 2632) < 3) g.k = 2;   // the hill east of the cut carries dry grass; its faces show rock by themselves
  lay(9, [[-4676, -2444], [-4645, -2444], [-4645, -2424], [-4676, -2424]]);
  const R = rand(31), L = W.lots ||= []; for (const [a, d, n, m] of BAYS) for (let i = 0; i < m; i++) if (R() < .62) { const u = 2.6 * (i + .5), s = R() < .4 ? -1 : 1; L.push({ x: a[0] + d[0] * u + n[0] * 2.5, z: a[1] + d[1] * u + n[1] * 2.5, a: atan2(n[0] * s, n[1] * s), s: R() * 1e6 | 0 }); }
});

// ---------- long things that follow the ground. P(t, y, w): along the piece, up from the ground, to the side
const STYLE = {
  // black iron pickets on a concrete foot
  iron: { d: 2.5, f(k, near, P, l, i) { k.s('concrete', 0x8f8c84); slab(k, P, -.5, .22, .13); k.s('metal', 0x1f2423).bar(P(0, .2, 0), P(0, 2.05, 0), .09).bar(P(0, .42, 0), P(1, .42, 0), .045).bar(P(0, 1.72, 0), P(1, 1.72, 0), .045); const n = near ? round(l / .17) : 6; for (let j = 1; j < n; j++) k.bar(P(j / n, .25, 0), P(j / n, 1.95, 0), near ? .024 : .05, 3); } },
  // white pickets on a low wall
  white: { d: 2.5, f(k, near, P, l) { k.s('concrete', 0xa19d94); slab(k, P, -.5, .35, .15); k.s('metal', 0xdcdcd6).bar(P(0, .3, 0), P(0, 2.0, 0), .08).bar(P(0, .6, 0), P(1, .6, 0), .04).bar(P(0, 1.65, 0), P(1, 1.65, 0), .04); const n = near ? round(l / .16) : 6; for (let j = 1; j < n; j++) k.bar(P(j / n, .36, 0), P(j / n, 1.88, 0), near ? .028 : .055, 3); } },
  // squared stone holding the foot of the rock, posts for the net above it
  stone: { d: 2.6, f(k, near, P, l, i) { k.s('rough', 0x8f877a); slab(k, P, -1, 1.35, .28); k.s('ashlar', 0x9d968a); slab(k, P, 1.35, 1.5, .34); if (i % 2) return; k.s('metal', 0x6c706d).bar(P(.5, 1.4, -.1), P(.5, 3.5, -.1), .07); if (near) for (const y of [1.9, 2.4, 2.9, 3.4]) k.bar(P(-.5, y, -.1), P(1.5, y, -.1), .014, 3); } },
  low: { d: 3, f(k, near, P) { k.s('concrete', 0xb4b0a6); slab(k, P, -.8, .28, .3); slab(k, P, .28, .95, .13); } },
  // hoarding round a building site
  board: { d: 2.5, f(k, near, P, l, i) { k.s('paint', [0x2a2d30, 0x34383a, 0x2a2d30, 0xb9bab5][i % 4]); slab(k, P, .1, 2.45, .04); k.s('metal', 0x6e7272).bar(P(0, -.2, -.1), P(0, 2.6, -.1), .08); } },
};
function slab(k, P, y0, y1, w) { const O = P(.5, 0, 0), S = P(.5, 0, 1), s = [S[0] - O[0], 0, S[2] - O[2]]; k.q(P(0, y0, w), P(1, y0, w), P(1, y1, w), P(0, y1, w), s).q(P(0, y0, -w), P(1, y0, -w), P(1, y1, -w), P(0, y1, -w), s.map(v => -v)).q(P(0, y1, -w), P(1, y1, -w), P(1, y1, w), P(0, y1, w), [0, 1, 0]); }
const run = (k, near, L, name, o) => { const s = STYLE[name], Q = cut(L, s.d); for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1, ya = W.h(...a) - o.y, yb = W.h(...b) - o.y; if (!free((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .1)) continue; s.f(k, near, (t, y, w) => [a[0] + dx * t - o.x - dz / l * w, ya + (yb - ya) * t + y, a[1] + dz * t - o.z + dx / l * w], l, i); } };
class Strip extends Spot { update(cam) { super.update(cam); const e = cam.matrixWorld.elements, o = this.o; if (hypot(e[12] - o.x, e[14] - o.z, e[13] - o.y) - o.r > (o.end || 700)) { this.far.visible = false; if (this.near) this.near.visible = false; } } }

function* yard(k, near, o) {
  const H = (x, z) => W.h(x, z) - o.y, X = x => x - o.x, Z = z => z - o.z, line = (a, b, w, y = .025) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1, u = -dz / l * w / 2, v = dx / l * w / 2; k.q([X(a[0] + u), H(...a) + y, Z(a[1] + v)], [X(b[0] + u), H(...b) + y, Z(b[1] + v)], [X(b[0] - u), H(...b) + y, Z(b[1] - v)], [X(a[0] - u), H(...a) + y, Z(a[1] - v)], [0, 1, 0]); };
  // kerbs round the lawns and along the outer edge of the asphalt
  const kerb = (L, w = .09, h = .15) => { for (let i = 1; i < L.length; i++) { const Q = cut([L[i - 1], L[i]], 5); for (let j = 1; j < Q.length; j++) { const a = Q[j - 1], b = Q[j], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1, ya = H(...a), yb = H(...b); slab(k, (t, y, v) => [X(a[0] + dx * t - dz / l * v), ya + (yb - ya) * t + y, Z(a[1] + dz * t + dx / l * v)], -.4, h, w); } } };
  k.s('concrete', 0xa7a298); for (const b of BEDS) kerb([...b, b[0]]); kerb(YARD.slice(0, 5)); kerb([YARD[9], YARD[0]]); yield;
  if (near) { k.s('paint', 0xd9d8d0); for (const [a, d, n, m] of BAYS) for (let i = 0; i <= m; i++) { const p = [a[0] + d[0] * i * 2.6, a[1] + d[1] * i * 2.6]; line(p, [p[0] + n[0] * 5, p[1] + n[1] * 5], .1); } }
  for (const [x, z, a] of LAMPS) lamp(k, X(x), H(x, z), Z(z), 7, false, a); yield;
  // gate: two stone posts, a sliding leaf pushed open, the lifting bar and the guard's hut
  const g = [-1393, -225.2], a = atan2(-(-222.2 + 227.8), 8.3); k.push(X(g[0]), H(...g), Z(g[1]), a); for (const s of [-1, 1]) k.s('ashlar', 0xb0a99b).box(s * 4.9 - .35, s * 4.9 + .35, -.5, 2.5, -.35, .35).s('concrete', 0x8f8b83).box(s * 4.9 - .45, s * 4.9 + .45, 2.5, 2.66, -.45, .45, '');
  k.s('metal', 0x1f2423); for (const y of [.15, 1.1, 2.05]) k.box(5.3, 13.6, y, y + .08, -.55, -.47, ''); for (let i = 0; i <= (near ? 34 : 9); i++) { const x = 5.3 + 8.3 * i / (near ? 34 : 9); k.box(x - .02, x + .02, .15, 2.1, -.53, -.49, 'bt'); }
  k.s('metal', 0x9b2f28).box(-4.4, -4, 0, 1, -1.6, -1.2); k.s('paint', 0xe4e2da); k.bar([-4.2, .95, -1.4], [-2.4, 5, -1.4], .1); k.pop();
  k.push(X(-1399.4), H(-1399.4, -231.4), Z(-231.4), a); k.s('plaster', 0xd9d1bd).box(-1.6, 1.6, -.4, 2.7, -1.4, 1.4, 'b'); k.s('glass', 0x46505a); k.r = .8; k.box(-1.1, 1.1, 1, 2.15, 1.38, 1.43, 'kb').box(1.58, 1.63, 1, 2.15, -.8, .9, 'lb'); k.r = 0; k.s('tin', 0x6f2f2a).box(-2, 2, 2.7, 2.85, -1.8, 1.9, ''); k.pop();
}
const yardPlants = () => { const L = { hedge: [], boxball: [], bush: [] }, on = (x, z) => W.h(x, z) - .04; for (const l of [[[-1383, -223.6], [-1353, -217], [-1334, -215.6]]]) for (const [i, p] of cut(l, 1).entries()) { const q = cut(l, 1)[min(i + 1, 48)]; L.hedge.push([p[0], on(...p), p[1], atan2(-(q[1] - p[1]), q[0] - p[0] || 1), 1, 0, 0, 1]); }
  for (let i = 0; i < 9; i++) { const x = -1370 + i * 2.9, z = -298.4; L.boxball.push([x, on(x, z), z, i, 1.1, 0, 0, 1]); } for (let i = 0; i < 9; i++) { const x = -1379 + i * 5, z = -223.4 + i * .85; L.bush.push([x, on(x, z), z, i, .8, 0, 0, 1]); } return L; };

// the blue glass office on one leg over the pavement
function* glassBox(k, near) {
  k.s('concrete', 0x8b8a86).cyl(2.2, 0, -.6, 5.2, .95, .85, near ? 20 : 8); k.s('tin', 0x3d4448).box(-4, 4.2, 5.2, 5.6, -4.2, 4.2, ''); k.s('glass', 0x6fa0c4); k.r = .5; k.box(-3.8, 4, 5.6, 10.4, -4, 4, 'bt'); k.r = 0; k.s('metal', 0x23292d); for (const y of [7.1, 8.0, 9.5]) k.box(-3.86, 4.06, y, y + .07, -4.06, 4.06, 'bt'); if (near) for (let i = 0; i <= 6; i++) { const x = -3.83 + 7.86 * i / 6, z = -4.03 + 8.06 * i / 6; for (const s of [-1, 1]) k.box(x - .035, x + .035, 5.6, 10.4, s * 4.04 - .04, s * 4.04 + .04, 'bt'); for (const q of [-3.84, 4.04]) k.box(q - .04, q + .04, 5.6, 10.4, z - .035, z + .035, 'bt'); }
  k.s('tin', 0x2b3237).box(-4, 4.2, 10.4, 11.3, -4.2, 4.2, ''); yield; k.s('concrete', 0x9b9890); for (let i = 0; i < 14; i++) k.box(3.4 + i * 0, 4.8, i * .38 - .3, i * .38 + .02, 4.4 + i * .3, 4.74 + i * .3, ''); k.s('metal', 0x2d3336).bar([4.8, 1, 4.4], [4.8, 6.2, 8.6], .06);
}
const greenery = z0 => () => { // clipped bushes along both kerbs of the middle strip, a hedge behind the white fence
  const L = { bush: [], hedge: [] }; for (let z = min(z0, -2492); z > z0 - 90 && z > -2842; z -= 4.6) for (const s of [-1, 1]) { const x = s < 0 ? kerbW(z) + 1.7 : kerbE(z) - 1.7; if (free(x, z, .7)) L.bush.push([x, W.h(x, z) - .05, z, z, .85 + .3 * abs(sin(z)), 0, 0, 1.4]); }
  for (let z = max(z0 - 90, -2862); z < min(z0, -2703); z += 1) { const x = -4611.6 + (-2702 - z) * .0926 + 1; L.hedge.push([x, W.h(x, z) - .05, z, PI / 2, 1, 0, 0, 1]); } return L; };

export function build(ctx) {
  const { group, tex, solids } = ctx, stop = (L, r = .2) => { for (let i = 1; i < L.length; i++) stopWall(solids, L[i - 1], L[i], r); }, add = (x, z, r, show, make, o = {}) => { const q = { x, z, y: W.h(x, z), r, show, ...o }; q.make = (k, n) => make(k, n, q); const s = new Strip(q, tex); group.add(s); return s; };
  add(-1345, -258, 80, 200, yard, { plants: yardPlants, end: 1400 });
  const long = (L, name, show = 70) => { const Q = cut(L, 20), n = 5; for (let i = 0; i < Q.length - 1; i += n) { const S = Q.slice(i, i + n + 1), m = S[S.length >> 1]; add(m[0], m[1], 50, show, function* (k, near, o) { run(k, near, S, name, o); }); } stop(L, name === 'stone' || name === 'low' ? .35 : .2); };
  // corners must survive the cutting into stretches, so each line goes in by its straight parts put together
  long(FENCE, 'iron'); long(FENCE2, 'iron'); long(FENCE3, 'iron'); long(WALLW, 'stone', 120); long(FOOTE, 'low', 120); long(PICKET, 'white'); long(PICKET2, 'white'); long(PICKET3, 'white');     // BOARDS: the hoarding of w9tamar.js stands there now
  add(...BOX, 9, 220, glassBox, { end: 1500 }); solids.push([BOX[0] + 2.2, BOX[1], 1.1]);
  for (const z of [-2490, -2580, -2670, -2760]) add(mid(z - 45), z - 45, 48, 10, function* () { }, { plants: greenery(z), end: 300 });
  for (const [x, z] of LAMPS) spot(x, z, 13); stop([[-1399.4, -231.4], [-1399.4, -231.5]], 1.7);
}
export function update() { }
