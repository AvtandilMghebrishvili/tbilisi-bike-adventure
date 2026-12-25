// Vazha-Pshavela metro square: the poet's monument (G. Ochiauri, architect R. Kiknadze, 1972) with its stones and antlers, the building site beside the metro stairs,
// the curve where the avenue parts, and the paving round both metro exits. Plan: OpenStreetMap (ODbL). What is guessed: notes/w11vazha.md
import * as T from '../../lib/three.module.js';
import { W } from '../world.js';
import { shared } from '../sky.js';
import { spot } from '../glow.js';
import { wall as stopWall } from '../solids.js';
import { Spot, cleared, lawn, trees, level, bench, lamp } from './stadium.js';
import { others, stand, planter } from './metro.js';
import { fell } from './oldchurches.js';
import { soft, skin } from './palace.js';
import { crane, truck, cabin, stack, digger } from './w9tamar.js';

const { hypot, atan2, max, min, abs, round, sin, cos, PI, floor } = Math, sat = v => min(1, max(0, v)), ease = v => { v = sat(v); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const toLine = (L, x, z) => { let b = 1e9; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length], dx = q[0] - p[0], dz = q[1] - p[1], t = sat(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1)); b = min(b, hypot(x - p[0] - dx * t, z - p[1] - dz * t)); } return b; };
const hh = (i, j) => { let n = Math.imul(i + 911, 374761393) ^ Math.imul(j + 77, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const lay = (k, P) => { const n = W.ground.length; lawn(P); W.ground[n].k = k; }, disc = (x, z, r, n = 26) => Array.from({ length: n }, (_, i) => [x + sin(i / n * 2 * PI) * r, z + cos(i / n * 2 * PI) * r]);
const tileOf = (x, z) => floor((z - W.Z0) / 200) * W.TX + floor((x - W.X0) / 200);

// ---------- the plan
const VP = { x: -6026, z: -3380, a: PI / 2, r: 8.6 };      // the statue looks east, to the traffic that comes up the avenue
const LOT = [[-5957.5, -3358.6], [-5897.5, -3367], [-5884, -3361.6], [-5872.6, -3277.4], [-5906.6, -3273.6], [-5914.6, -3327.4], [-5952, -3322.4]], YARD_Y = 501.7;
const PAVE = [[-5914, -3364.8], [-5907, -3377], [-5893, -3386], [-5870, -3397], [-5838, -3408.5], [-5797, -3404], [-5797, -3397], [-5842.5, -3391.5], [-5841, -3362], [-5850, -3357], [-5884, -3356], [-5886.5, -3363.4], [-5897.5, -3368.6]];
const CARS = [[-5894.4, -3370.2], [-5893.6, -3376.2], [-5891, -3377], [-5876, -3385], [-5870.5, -3387.8], [-5860, -3392], [-5852.4, -3393.2], [-5851, -3376.4], [-5871, -3374.4], [-5872.4, -3369.8]];
const GRASS = [[[-5838.6, -3389.6], [-5838, -3384], [-5799, -3389], [-5800, -3395.8]], [[-5885.4, -3364.4], [-5876.4, -3363.2], [-5876, -3358], [-5884, -3358.4]]];
const PARK = [[-5843.6, -3374.6], [-5800.6, -3380.6], [-5798, -3368], [-5826, -3363.8], [-5842.6, -3366.8]];
const NORTH = [[-5899, -3421.4], [-5897, -3431], [-5872, -3434.6], [-5858.2, -3433.4], [-5859.4, -3417], [-5880, -3415]], BED = [[-5893.6, -3424.6], [-5892.8, -3429], [-5882, -3430.4], [-5876, -3430.6], [-5876.4, -3427.4], [-5887.4, -3426.2]];
const near0 = (x, z) => x > -6020 && x < -5752 && z > -3440 && z < -3340;
// the map has crossings only at the lights by Marijani Street and over the side street: under the avenue itself runs the passage of the metro
const CROSS = [[-5853.3, -3420.9], [-5964.4, -3357], [-5976.8, -3354.7], [-6006.2, -3360.9], [-6011.2, -3404.2], [-5988.6, -3420.1]];
{ const z0 = W.noZebra, h0 = W.noHalt; W.noZebra = (x, z) => near0(x, z) && !CROSS.some(c => hypot(c[0] - x, c[1] - z) < 8) || !!z0?.(x, z);
  // the two streams part, join and pass the side street without a line; only the turning lane gives way where it comes into the westbound road
  W.noHalt = (e, end) => { const j = end ? 2 * e.k - 2 : 0, x = e.P[j], z = e.P[j + 1]; return x > -5906 && x < -5830 && z > -3420 && z < -3374 && e.c === 2 && e.w !== 4.8 || !!h0?.(e, end); }; }

export const ids = ['w11vazha'];
export const clear = cleared([], () => {
  const sy = W.h(VP.x, VP.z); level(VP.x, VP.z, 20, (x, z, h) => mix(h, sy, ease((17 - hypot(x - VP.x, z - VP.z)) / 9)));
  level(-5914, -3320, 60, (x, z, h) => inside(LOT, x, z) ? mix(h, YARD_Y - (z > -3330 ? .8 : 0), ease((toLine(LOT, x, z) - 1) / 8)) : h);
  for (const g of W.ground) if (g.k === 1 && g.box[2] > VP.x - 12 && g.box[0] < VP.x + 12 && g.box[3] > VP.z - 12 && g.box[1] < VP.z + 12) for (const [i, q] of g.r.entries()) { const L = []; for (let j = 0, m = q.length; j < m; j += 2) { const a = q[j], b = q[j + 1], c = q[(j + 2) % m], d = q[(j + 3) % m], n = max(1, round(hypot(c - a, d - b) / 1.5)); for (let e = 0; e < n; e++) L.push(mix(a, c, e / n), mix(b, d, e / n)); } const p = g.r[i] = new Float32Array(L); for (let j = 0; j < p.length; j += 2) { const dx = p[j] - VP.x, dz = p[j + 1] - VP.z, d = hypot(dx, dz) || 1; if (d < VP.r + 1.7) { p[j] = VP.x + dx / d * (VP.r + 1.7); p[j + 1] = VP.z + dz / d * (VP.r + 1.7); } } } // the lawns keep clear of the paving, so nothing grows through it
  lay(3, disc(VP.x, VP.z, VP.r)); lay(3, PAVE); lay(9, CARS); lay(9, PARK); for (const g of GRASS) lay(1, g); lay(3, NORTH); lay(1, BED); lay(6, LOT.map(([x, z]) => [mix(x, -5912, .004), mix(z, -3325, .004)]));
  const own = P => P.every((_, i) => i % 2 || inside(LOT, P[i], P[i + 1]) || toLine(LOT, P[i], P[i + 1]) < 5), s0 = W.fenceSkip, n0 = W.noFence, at = (x, z) => inside(PAVE, x, z) || inside(NORTH, x, z) || inside(LOT, x, z) || toLine(LOT, x, z) < 2.5;
  W.fenceSkip = P => own(P) || !!s0?.(P); W.noFence = (x, z) => near0(x, z) && at(x, z) || x > -5960 && x < -5870 && z > -3370 && z < -3270 && at(x, z) || !!n0?.(x, z);
  const bad = (x, z) => inside(LOT, x, z) || toLine(LOT, x, z) < 1.5 || inside(PAVE, x, z) || inside(NORTH, x, z) || hypot(x - VP.x, z - VP.z) < VP.r + 1.5 || x > VP.x && x < VP.x + 42 && abs(z - VP.z) < 6.5 || inside(PARK, x, z); fell(bad, [[VP.x, VP.z, 45], [-5912, -3322, 62], [-5855, -3385, 65]]); const t0 = W.treeless; W.treeless = (x, z) => x > -6040 && x < -5790 && z > -3440 && z < -3270 && bad(x, z) || !!t0?.(x, z);
  trees([[-5834, -3387.2, 32], [-5823, -3388.6, 32], [-5812, -3390, 32], [-5803, -3391.4, 34], [-5880.4, -3361, 34], [-5889, -3427.4, 34]]);
  for (const [t, q] of W.bays || []) W.bays.set(t, q.filter(b => !inside(PAVE, b.x, b.z))); if (W.bays) for (const [x, z, dx, dz, n] of [[-5887.2, -3377, .888, -.459, 10], [-5841.6, -3373.9, .99, -.138, 15]]) { const t = tileOf(x, z); (W.bays.get(t) || W.bays.set(t, []).get(t)).push({ x, z, dx, dz, n, f: 0 }); }
});

// ---------- the poet, in a man's metres: x to the right as seen from the front, z to the front. The felt cloak hangs from both shoulders, the right arm lifts one side of it
const MAN = [
  [-.11, .08, .02, -.1, .5, 0, .07, .088, 1], [.12, .08, -.02, .1, .5, 0, .07, .088, 1], [-.115, .045, .02, -.135, .04, .18, .058, .042, 1], [.125, .045, -.01, .16, .04, .14, .058, .042, 1],
  [0, 1.02, 0, 0, 1.36, 0, .15, .185, .7], [-.19, 1.45, 0, .19, 1.45, 0, .09, .09, .9], [0, 1.48, 0, 0, 1.64, .015, .07, .062, 1], [-.06, .985, .15, .09, .7, .2, .024, .012, 1],
  [-.2, 1.45, 0, -.5, 1.47, .06, .085, .068, 1], [-.5, 1.47, .06, -.77, 1.54, .11, .064, .044, 1], [.21, 1.43, .01, .31, 1.17, .08, .085, .07, 1], [.31, 1.17, .08, .11, 1.21, .22, .064, .046, 1]];
// the head on its own, finer: skull, brow, nose, moustache, a broad beard to the chest, hair combed back over the collar
const SKULL = [[0, 1.8, -.012, 0, 1.825, -.02, .094, .092, 1.12], [0, 1.735, .028, 0, 1.79, .03, .062, .075, 1]], BROW = [[-.046, 1.803, .098, .046, 1.803, .098, .014, .014, 1], [0, 1.8, .1, 0, 1.752, .127, .011, .016, 1], [-.013, 1.75, .115, .013, 1.75, .115, .011, .011, 1], [-.052, 1.758, .07, -.035, 1.752, .086, .024, .016, 1], [.052, 1.758, .07, .035, 1.752, .086, .024, .016, 1]];
const HAIR = [[-.078, 1.84, -.01, -.088, 1.72, -.045, .034, .034, 1], [.078, 1.84, -.01, .088, 1.72, -.045, .034, .034, 1], [0, 1.87, -.03, 0, 1.68, -.075, .07, .072, 1], [-.05, 1.885, .03, .055, 1.89, .025, .03, .03, 1]], TASH = [[0, 1.733, .118, -.05, 1.712, .1, .013, .009, 1], [0, 1.733, .118, .05, 1.712, .1, .013, .009, 1]], CHIN = [[0, 1.69, .068, 0, 1.6, .105, .066, .058, 1], [0, 1.6, .105, 0, 1.5, .135, .056, .022, 1], [-.074, 1.75, .02, -.04, 1.67, .06, .026, .04, 1], [.074, 1.75, .02, .04, 1.67, .06, .026, .04, 1]], NECK = [[0, 1.5, -.01, 0, 1.68, 0, .068, .06, 1]];
const FACE = [SKULL, BROW, HAIR, TASH, CHIN, NECK].map(g => soft([g], .03)), HS = 3, face = (x, y, z) => { x /= HS; y /= HS; z /= HS; const f = FACE.map(q => q(x, y, z)), th = atan2(x, z); let d = join(f[0], f[1], .022);
  for (const s of [-1, 1]) { const e = hypot(x - s * .034, (y - 1.779) * 1.25, z - .104) - .0165; d = max(d, -e) ; d = min(d, hypot(x - s * .034, y - 1.778, z - .083) - .0145); }
  d = join(d, f[5], .03); d = join(d, f[2] + .0035 * sin(th * 26 + y * 40), .012); d = join(d, f[4] + .004 * sin(x * 210 + y * 34 + sin(y * 70)), .014); return join(d, f[3] + .0015 * sin(x * 500), .006) * HS * .8; };
const HAND = [[-.77, 1.54, .11, -.86, 1.565, .125, .04, .034, .7], [-.86, 1.585, .13, -.965, 1.6, .14, .016, .01, 1], [-.86, 1.565, .13, -.975, 1.572, .145, .016, .01, 1], [-.855, 1.545, .13, -.955, 1.543, .14, .015, .01, 1], [-.81, 1.58, .12, -.85, 1.645, .13, .016, .011, 1], [.11, 1.21, .22, .045, 1.26, .235, .046, .036, .8]];
const COLLAR = [[-.2, 1.475, -.05, .2, 1.475, -.05, .085, .085, 1], [-.1, 1.5, .04, -.14, 1.3, .16, .05, .03, .7], [.1, 1.5, .04, .15, 1.28, .17, .05, .03, .7]];
const body = soft([MAN, HAND, COLLAR], .07), join = (a, b, m) => { const h = max(0, m - abs(a - b)) / m; return min(a, b) - h * h * m * .25; };
const man = (x, y, z) => { // the coat flares from the belt and ends in a clean hem over the boots
  const y0 = sat((.98 - y) / .62), w = .165 + .125 * y0, r = hypot(x, (z - .01) / .82), t = atan2(x, z); return join(body(x, y, z), max(r - w - .012 * y0 * sin(t * 11 + 1), y - 1, .345 + .012 * sin(t * 3) - y) * .78, .03); };
const cloak = (x, y, z) => { // a bell of heavy felt open in front, folds deeper towards the hem
  const t = atan2(x, (z + .03) / .84), r = hypot(x, (z + .03) / .84), low = sat((1.45 - y) / 1.2), R = .235 + .2 * Math.pow(low, .8) + .03 * low * sin(t * 9 + y * 1.4 + sin(t * 3)), gap = .42 + .62 * low, hem = .2 + .03 * sin(t * 5);
  const bell = max(abs(r - R) - .03, (gap - abs(t)) * r, y - 1.47, hem - y) * .72, u = -x, z0 = -.06 - .05 * sin(u * 13 + y * 2.2) * sat((1.5 - y) * 1.3) - .1 * sat(1.4 - y) + .1 * sat(u - .2);
  const wing = max(abs(z - z0) - .026, y - 1.46 - .05 * u, .3 + 1.15 * sat(u - .28) + .04 * sin(u * 17) - y, u - .7, .16 - u) * .66; return join(bell, wing, .06); };
const flesh = (x, y, z) => { let d = man(x, y, z); if (d < .05 && z > 0) { if (y > .93 && y < 1) d -= .008; /* belt */ if (y > 1.26 && y < 1.345 && abs(x) > .035 && abs(x) < .15) d -= .006 * (.5 + .5 * sin(x * 250)); /* cartridge row */ } return join(d, cloak(x, y, z), .035); };
const cast = (k, K, m) => new Proxy(k, { get: (o, p) => p === 'v' ? (q, ...r) => o.v([q[0] * K, q[1] * K, q[2] * K], ...r) : typeof o[p] === 'function' ? o[p].bind(o) : o[p], set: (o, p, v) => { o[p] = p === 'c' ? v.map((c, i) => c * m[i]) : v; return true; } });
const BRONZE = [2.1, 1.7, 1.65], antler = (k, near, p, d, l, w, n, s) => { let a = p, u = d; const m = near ? 5 : 2; if (!near && n < 1) return; for (let i = 0; i < m; i++) { const b = [a[0] + u[0] * l / m, a[1] + u[1] * l / m, a[2] + u[2] * l / m]; k.bar(a, b, w * (1 - i / m * .45), near ? 5 : 3); if (n && i % 2 === 1 - (n & 1) && i < m - 1) antler(k, near, b, [u[0] * .5 + s * .75, u[1] * .6 + .35, u[2] + (i % 4 ? .35 : -.35)], l * .5, w * .55, n - 1, -s); a = b; u = [u[0] * .93 - s * .1, u[1] + .06, u[2] * .92]; } };
const DEER = [[0, .1, -.3, 0, .55, -.05, .26, .2, 1], [0, .55, -.05, 0, .72, .1, .2, .17, 1], [0, .72, .12, 0, .55, .5, .15, .09, 1], [0, .54, .5, 0, .52, .56, .085, .075, 1], [-.14, .82, .02, -.36, .92, -.05, .06, .03, .6], [.14, .82, .02, .36, .92, -.05, .06, .03, .6]], deer = soft([DEER], .1);
const ROCKS = [[-4.6, -3.4, 1.5, .4], [-3.1, -4.9, 1, 1.9], [4.4, -3.8, 1.25, 2.6], [5.7, -2, .8, .2], [-6, -1.2, .75, 1.1], [3, -5.6, .7, 3.4]];
const stoneB = i => (x, y, z) => { const r = hypot(x, y * 1.25, z * 1.15); return max(r - .82 - .09 * sin(x * 3.1 + i * 2) * cos(z * 2.7 + i) - .05 * sin(y * 5 + x * 4 + i), abs(x * .8 + y * .5 + z * .2 * sin(i)) - .78, y - .62 + .12 * x) * .7; };
function* monument(k, near) {
  const o = this, G = (u, v) => { const c = cos(o.a), s = sin(o.a); return W.h(o.x + c * u + s * v, o.z - s * u + c * v) - o.y; };
  k.s('ashlar', 0x77726a).box(-2.7, 2.7, -1.6, .16, -2.7, 2.7); k.s('ashlar', 0x5b5852).box(-1.75, 1.75, .16, .34, -1.75, 1.75); k.s('ashlar', 0x4b4945).box(-1.45, 1.45, .34, 1.12, -1.4, 1.4); k.s('ashlar', 0x5b5852).box(-1.52, 1.52, 1.12, 1.24, -1.47, 1.47, '');
  if (near) { k.s('dark', 0x2b2a27); for (const z of [-1.404, 1.404]) for (const x of [-.72, .72]) k.box(x - .008, x + .008, .34, 1.12, z - .004, z + .004); }
  yield; k.push(0, 1.22, 0); k.s('metal', 0x7a6248, .1); yield* skin(cast(k, 2.12, BRONZE), near ? .025 : .085, flesh, [-1.02, -.02, -.52], [1.6, 1.66, 1.0]); yield* skin(cast(k, 2.12 / HS, BRONZE), near ? .03 : .15, face, [-.42, 4.38, -.55], [.84, 1.5, 1.1]); k.pop();
  // boulders from the Aragvi gorge, the basalt altar with the deer's head, the tree of antlers
  for (const [i, [x, z, r, a]] of ROCKS.entries()) { k.push(x, G(x, z) + r * .22, z, a); k.s('rough', 0x77746c, .02); yield* skin(cast(k, r, [2.7, 2.75, 3.3]), near ? .13 : .4, stoneB(i), [-1.1, -.75, -1.1], [2.2, 1.6, 2.2]); k.pop(); }
  { const x = 4.9, z = 2.7, y = G(x, z); k.push(x, y, z, -.35); k.s('ashlar', 0x3e3d3b).box(-1.15, 1.15, -.8, .22, -.8, .8); k.s('ashlar', 0x34332f).box(-.8, .8, .22, 1.05, -.52, .52); k.s('ashlar', 0x403f3c).box(-1, 1, 1.05, 1.24, -.68, .68, ''); k.push(0, 1.16, .05); k.s('metal', 0x5a4a38, .1); yield* skin(cast(k, .95, BRONZE), near ? .06 : .2, deer, [-.5, .02, -.65], [1.0, 1.05, 1.4]); k.s('metal', 0x5d5142, .08); for (const s of [-1, 1]) antler(k, near, [s * .09, .8, 0], [s * .5, .8, -.12], 1.15, .075, 2, s); k.pop().pop(); } yield;
  { const x = -5, z = 2.4; k.push(x, G(x, z), z); k.s('ashlar', 0x4b4945).lathe(0, 0, [[.85, -.8], [.85, .2], [.6, .34], [0, .36]], near ? 14 : 7); k.s('metal', 0x5d5142, .08); k.bar([0, .2, 0], [.06, 1.7, .03], .2, near ? 8 : 4).bar([.06, 1.7, .03], [-.02, 3, 0], .15, near ? 7 : 4); for (let i = 0; i < 9; i++) { const y = 1.1 + i * .24, a = i * 2.4, s = i % 2 ? 1 : -1; antler(k, near, [0, y, 0], [sin(a) * .8, .55 + i * .05, cos(a) * .8], 1.5 - i * .08, .085, 2, s); } k.pop(); } yield;
  // benches, a ring of low walls for the flowers, floodlights
  for (const [x, z, a] of BENCH) bench(k, x, G(x, z), z, a);
  for (const s of [-1, 1]) for (const v of [-1, 1]) { k.push(s * 2.2, .16, v * 2.2, atan2(-s, -v)); k.s('dark', 0x1c1d1e).box(-.2, .2, 0, .22, -.12, .12); k.s('lamp', 0xffe4b8); k.r = .9; k.q([-.16, .08, .125], [.16, .08, .125], [.16, .22, .1], [-.16, .22, .1], [0, .3, 1]); k.r = 0; k.pop(); }
  for (const s of [-1, 1]) { const x = s * 6.9, z = 4.2; k.push(x, G(x, z), z); k.s('metal', 0x23282a).cyl(0, 0, -.2, .5, .12, .1, 8).cyl(0, 0, .5, 3.7, .055, .045, 6); k.s('lamp', 0xfff0d2); k.r = .8; k.lathe(0, 0, [[.1, 3.7], [.2, 3.9], [.2, 4.1], [0, 4.25]], near ? 10 : 6); k.r = 0; k.pop(); }
}
const BENCH = [[-2.8, 6.8, PI], [2.8, 6.8, PI], [7.2, -.2, -PI / 2], [-7.4, .4, PI / 2]];
const vto = (u, v) => [VP.x + cos(VP.a) * u + sin(VP.a) * v, VP.z - sin(VP.a) * u + cos(VP.a) * v];
const plants = () => { const g = [], b = [], p = (L, u, v, s) => { const q = vto(u, v); L.push([q[0], W.h(...q) - .02, q[1], u, s]); }; for (let i = 0; i < 13; i++) { p(g, -2.7 + i * .45, 3.1, .8); if (i % 2) p(g, -2.7 + i * .45, 3.5, .75); } for (const s of [-1, 1]) for (let i = 0; i < 9; i++) p(g, s * 3.1, -2.4 + i * .6, .75); for (const [u, v] of [[-3.9, -6.4], [-1.4, -7], [1.3, -7], [6.6, -4.4]]) p(b, u, v, .8); return { geranium: g, bush: b }; };

// ---------- the building going up: a slab house along the avenue, raw frame above, block walls below; and the raft of the wing behind it
const A = .1396, FR = { x: -5925.6, z: -3346.4, y: 502.7, a: A, r: 27, show: 190 }, LX = 23, LZ = 10.6, FH = 3.25, G0 = 4.5, N = 7;
function* frame(k, near) {
  const Y = f => f ? G0 + (f - 1) * FH : 0, C = [0xb3afa6, 0xaba79e, 0xbab6ac], cols = 7, sx = (2 * LX - 1) / (cols - 1), rows = [-LZ + .5, -3.5, 3.5, LZ - .5];
  k.s('concrete', 0x8f8b83).box(-LX - .4, LX + .4, -5, .02, -LZ - .4, LZ + .4);
  for (let f = 0; f < N; f++) {
    const y = Y(f), y1 = Y(f + 1), h = y1 - y - .26; k.s('concrete', C[f % 3]).box(-LX, LX, y1 - .26, y1, -LZ, LZ, ''); if (f === 3) k.box(-LX - 1.2, -LX, y1 - .26, y1, -4, 4, '');
    k.s('concrete', 0xa19d94); for (let i = 0; i < cols; i++) for (const z of rows) { const x = -LX + .5 + i * sx; k.box(x - .28, x + .28, y, y + h, z - .28, z + .28, 'bt'); }
    if (f < 3) for (const [a, l, d, m] of [[PI, LX, LZ, 12], [0, LX, LZ, 12], [PI / 2, LZ, LX, 5], [-PI / 2, LZ, LX, 5]]) { // infill of concrete blocks; the windows are in on the lower floors
      k.push(0, y, 0, a); const w = 2 * l / m; for (let j = 0; j < m; j++) { if (f === 2 && hh(j, a * 9 | 0) < .35) continue; const shop = !f && a === PI, u = -l + (j + .5) * w; k.push(u, 0, d - .06); k.s('brick', f === 1 && hh(j, 5) < .3 ? 0xa39d90 : 0x9b968c).pan(-w / 2, w / 2, 0, h, { x: 0, y: shop ? .15 : .95, w: shop ? w - .5 : 1.9, h: shop ? 3.3 : 1.65, d: .28, fill: f < 2 ? 'win' : 'dark', fr: 0x2c2f31, mul: shop ? 3 : 2 }); k.pop(); } k.pop(); }
    else if (near || f % 2) { k.s('wood', 0xc9a052); for (const v of [-LZ, LZ]) for (const q of [.55, 1.05]) k.box(-LX, LX, y + q, y + q + .1, v - .03, v + .03, ''); for (const u of [-LX, LX]) for (const q of [.55, 1.05]) k.box(u - .03, u + .03, y + q, y + q + .1, -LZ, LZ, ''); }
    yield;
  }
  // stair and lift shaft, stairs in the open bays, props under the newest slab, shutters and bars for the next storey
  const T0 = Y(N); k.s('concrete', 0x98948b).box(3.6, 11, 0, T0 + 3, -2.6, 3); k.s('dark', 0x1d1c1a).box(4.4, 5.6, T0, T0 + 2.1, 2.98, 3.02, 'k'); k.s('paint', 0xd9a321).box(3.35, 3.6, T0, T0 + 3.1, -2.6, 3).box(3.6, 11, T0, T0 + 3.1, -2.85, -2.6);
  if (near) { k.s('metal', 0xb7bcbf); for (let x = -LX + 2; x < LX - 1; x += 2.3) for (let z = -LZ + 1.6; z < LZ - 1; z += 2.4) if (!(x > 3 && x < 11.5 && abs(z) < 3.4)) k.box(x - .035, x + .035, Y(N - 1), T0 - .26, z - .035, z + .035, 'bt'); yield; }
  for (let i = 0; i < cols; i++) for (const [j, z] of rows.entries()) { const x = -LX + .5 + i * sx, s = hh(i, j); if (x > 3 && x < 11.5 && abs(z) < 4) continue; if (s < .4) { k.s('paint', 0xd9a321).box(x - .4, x + .4, T0, T0 + 2.9, z - .4, z + .4); if (near) { k.s('metal', 0x8d2a20); for (const h of [.5, 1.4, 2.3]) k.box(x - .48, x + .48, T0 + h, T0 + h + .1, z - .48, z + .48, ''); } } else { k.s('metal', 0x7a4a33); for (const u of near ? [-.2, .2] : [0]) for (const v of near ? [-.2, .2] : [0]) k.box(x + u - .025, x + u + .025, T0, T0 + 1.4, z + v - .025, z + v + .025); } }
  k.s('metal', 0x7d4a30); for (let i = 0; i < 5; i++) k.box(-16, -7, T0 + .05, T0 + .25, -4 + i * .5, -3.8 + i * .5); k.s('wood', 0xb88d4c).box(14, 17, T0, T0 + .8, 4, 6); yield;
  // scaffold with green net over the west half of the avenue front
  { const x0 = -LX, x1 = -3, z = -LZ - .25, top = Y(6) + 1; k.s('metal', 0xc2c5c4); const n = near ? 9 : 3; for (let i = 0; i <= n; i++) for (const d of near ? [0, 1] : [1]) { const x = mix(x0, x1, i / n); k.box(x - .03, x + .03, -3, top, z - d - .03, z - d + .03, 'bt'); } if (near) for (let y = 2; y < top; y += 2) for (const q of [0, 1]) { k.bar([x0, y + q, z - 1], [x1, y + q, z - 1], .05, 3); }
    k.s('wood', 0xa98452); for (let y = 2; y < top; y += 2) k.box(x0, x1, y - .05, y, z - 1, z, ''); k.s('paint', 0x7d9a86); for (const [a, b, h] of [[.02, .3, 1], [.36, .62, .8], [.7, .98, 1]]) for (const s of [1, -1]) k.q([mix(x0, x1, a), 2.2, z - 1.08 - s * .01], [mix(x0, x1, b), 2.2, z - 1.08 - s * .01], [mix(x0, x1, b), top * h, z - 1.08 - s * .01], [mix(x0, x1, a), top * h, z - 1.08 - s * .01], [0, 0, -s]); } yield;
}
const RAFT = { x: -5894.6, z: -3305, a: A }, GATE = [-5890.75, -3364.3], CRANE = [-5889.4, -3341, 47, 2.6, 34], CABINS = [[-5943, -3329.4, A, 2, 0xe6e7e4], [-5936.6, -3330.4, A, 1, 0x3f6f9a]], TRUCKS = [[-5893.4, -3353.6, 1.72, 0]], STACKS = [[-5910.4, -3330.6, .15, 0], [-5900.4, -3331, .3, 1], [-5924, -3331.6, A, 2], [-5879.4, -3318, 1.7, 4], [-5882, -3352, 1.7, 1], [-5904.6, -3281.4, .2, 3]];
const YD = { x: -5912, z: -3325, r: 52, show: 130 };
function* yard(k, near) {
  const o = this, X = x => x - o.x, Z = z => z - o.z, G = (x, z) => W.h(x, z) - o.y; for (const c of CABINS) cabin(k, near, X(c[0]), G(c[0], c[1]), Z(c[1]), c[2], c[3], c[4]); for (const t of TRUCKS) truck(k, near, X(t[0]), G(t[0], t[1]), Z(t[1]), t[2], t[3]); yield; for (const s of STACKS) stack(k, near, X(s[0]), G(s[0], s[1]), Z(s[1]), s[2], s[3]); crane(k, near, X(CRANE[0]), G(CRANE[0], CRANE[1]), Z(CRANE[1]), CRANE[2], CRANE[3], CRANE[4]); yield;
  // the foundation behind: raft, cellar walls half raised, column stubs with bars; the bank that slid in July lies against its west side, fenced off
  { const y = max(...[[-8, -15], [8, -15], [8, 15], [-8, 15]].map(([u, v]) => G(RAFT.x + cos(A) * u + sin(A) * v, RAFT.z - sin(A) * u + cos(A) * v))) + .05; k.push(X(RAFT.x), y, Z(RAFT.z), A); k.s('concrete', 0xa9a59c).box(-9.5, 9.5, -2.5, .5, -17, 17); k.s('concrete', 0x98958d);
    for (const [a, b, c, d, h] of [[-9.2, -8.8, -16.6, 16.6, 3.2], [8.8, 9.2, -16.6, 4, 2.4], [-8.8, 8.8, -16.6, -16.2, 3.2], [-3, 3, -3, -2.7, 4.2], [-3, 3, 2.7, 3, 4.2], [-3, -2.7, -2.7, 2.7, 4.2], [2.7, 3, -2.7, 2.7, 3.4]]) k.box(a, b, .5, h, c, d); k.s('paint', 0xd9a321).box(9.2, 9.45, .5, 2.6, -9, 2).box(-2.6, 2.6, .5, 3.4, 3, 3.25);
    for (const x of [-5.6, 0, 5.6]) for (const z of [-11.5, -6.5, 7, 12]) { const h = hh(x * 9 | 0, z | 0) < .5 ? 3.1 : 1; k.s('concrete', 0xa29e95).box(x - .35, x + .35, .5, h, z - .35, z + .35); k.s('metal', 0x7d4a30); for (const u of near ? [-.25, .25] : [0]) for (const v of near ? [-.25, .25] : [0]) k.box(x + u - .025, x + u + .025, h, h + 1.3, z + v - .025, z + v + .025, 'bt'); }
    k.s('gravel', 0x8d7758); for (let i = 0; i < 7; i++) k.lathe(-11.6 - .5 * (i % 2), -9 + i * 3.1, [[2.7, -1.4], [2, .5], [1, 1.4 + .4 * hh(i, 1)], [0, 1.7 + .4 * hh(i, 1)]], near ? 12 : 7);
    for (let i = 0; i < 9; i++) { const z = -12 + i * 3; k.s('metal', 0xc9ccca).box(-15.3, -15.24, -1, 1.5, z, z + .06); if (i < 8) { k.s('paint', i % 2 ? 0xc8321f : 0xeeeeea); k.box(-15.29, -15.25, .75, 1.35, z + .06, z + 2.94, ''); } } k.pop(); }
  digger(k, near, X(-5883.4), G(-5883.4, -3327), Z(-3327), 1.2); yield;
}
// ---------- hoarding, with the gate by the lane to the metro
const PIECES = (() => { const S = []; LOT.forEach((a, i) => { const b = LOT[(i + 1) % LOT.length], l = hypot(b[0] - a[0], b[1] - a[1]), g = i === 1, n = max(1, round(l / 2.5)); for (let j = 0; j < n; j++) { const m = [mix(a[0], b[0], (j + .5) / n), mix(a[1], b[1], (j + .5) / n)]; if (g && hypot(m[0] - GATE[0], m[1] - GATE[1]) < 4.2) continue; S.push([mix(a[0], b[0], j / n), mix(a[1], b[1], j / n), mix(a[0], b[0], (j + 1) / n), mix(a[1], b[1], (j + 1) / n)]); } }); return S; })();
function* hoarding(k, near) {
  const o = this, G = (x, z) => W.h(x, z) - o.y; let n = 0; for (const [ax, az, bx, bz] of PIECES) { const dx = bx - ax, dz = bz - az, l = hypot(dx, dz), ya = G(ax, az), yb = G(bx, bz), nx = dz / l, nz = -dx / l, p = (t, h, d) => [ax + dx * t - o.x + nx * d, mix(ya, yb, t) + h, az + dz * t - o.z + nz * d];
    k.s('paint', n % 6 === 5 ? 0xd9dcda : 0x2f5674); for (const s of [1, -1]) k.q(p(0, -.4, s * .03), p(1, -.4, s * .03), p(1, 2.5, s * .03), p(0, 2.5, s * .03), [nx * s, 0, nz * s]); k.s('metal', 0x8b9092); k.q(p(0, 2.5, .05), p(1, 2.5, .05), p(1, 2.5, -.05), p(0, 2.5, -.05), [0, 1, 0]);
    if (near) { const q = p(0, 0, 0); k.push(q[0], q[1], q[2], atan2(-dz, dx)); k.s('metal', 0x6b7073).box(-.04, .04, -.4, 2.56, -.08, .08, 'b'); k.s('metal', 0x274860); for (let u = .28; u < l; u += .28) for (const s of [-1, 1]) k.box(u - .02, u + .02, 0, 2.45 + (yb - ya) * u / l * .5, s > 0 ? .03 : -.045, s > 0 ? .045 : -.03, s > 0 ? 'bktlr' : 'bftlr'); k.pop(); } if (++n % 24 === 0) yield; }
  { const [x, z] = GATE, y = G(x, z), a = atan2(-(LOT[2][1] - LOT[1][1]), LOT[2][0] - LOT[1][0]); k.push(x - o.x, y, z - o.z, a); k.s('metal', 0x54595c); for (const s of [-1, 1]) { k.box(s * 4.1 - .13, s * 4.1 + .13, -.5, 3, -.13, .13, 'b'); k.push(s * 4.1, 0, 0, s * .16); k.s('metal', 0x6b7073); const e = -s * 3.85; for (const h of [.2, 1.3, 2.35]) k.bar([0, h, 0], [e, h, 0], .08); for (let i = 1; i <= 10; i++) k.bar([e * i / 10, .2, 0], [e * i / 10, 2.35, 0], .05, 3); k.s('paint', 0x2f5674).box(min(0, e), max(0, e), .25, 1.3, -.02, .02, ''); k.pop(); } k.pop(); }
}

// ---------- the metro forecourt: posts round the car park, tubs, benches, lamps
const POSTS = (() => { const S = [], at = [CARS[9], ...CARS.slice(1).reverse()]; for (let i = 1; i < CARS.length; i++) { const a = CARS[i], b = CARS[(i + 1) % CARS.length], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 1.9)); for (let j = 0; j < n; j++) S.push([mix(a[0], b[0], j / n), mix(a[1], b[1], j / n)]); } return S; })();
const SQ = { x: -5866, z: -3388, r: 58, show: 210, f: s => {
  s.put(-5866, -3388, 0, (k, near) => { const y0 = W.h(-5866, -3388); k.s('metal', 0x2b2f31); for (const [x, z] of POSTS) { const y = W.h(x, z) - y0; k.cyl(x + 5866, z + 3388, y - .2, y + .78, .07, .065, near ? 8 : 4); if (near) { k.s('paint', 0xe9e7df).lathe(x + 5866, z + 3388, [[.072, y + .56], [.074, y + .66]], 8); k.s('metal', 0x2b2f31); } } }, 0);
  for (const [x, z, a] of SEAT) s.put(x, z, a, k => bench(k, 0, 0, 0, 0), .5); for (const [x, z] of [[-5880, -3365.6], [-5845.4, -3386.4], [-5845, -3380], [-5890.4, -3418.8], [-5871, -3420.2]]) s.put(x, z, A, k => planter(k), .7);
  for (const [x, z, a] of LAMP) s.put(x, z, a, k => lamp(k, 0, 0, 0, 8, false), .25);
} };
const SEAT = [[-5846, -3391, -PI / 2], [-5846.2, -3395, -PI / 2], [-5882.4, -3367, 0], [-5867, -3428.6, PI], [-5895.4, -3427, PI / 2]], LAMP = [[-5848.6, -3388.6, 2.9], [-5871.6, -3390.4, 1.1], [-5895.6, -3368, -.4], [-5868.4, -3431.6, .2], [-5893, -3420, 1.6]]; others.push(SQ);

// ---------- plain lettering
const signs = []; let sm;
function letters(rows) { const c = document.createElement('canvas'); c.width = 1024; c.height = 128 * rows.length; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const draw = () => { rows.forEach(([s, bg, fg], i) => { g.fillStyle = bg; g.fillRect(0, i * 128, 1024, 128); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 70px "Borbali Sans","Noto Sans Georgian","DejaVu Sans",sans-serif'; g.fillText(s, 512, i * 128 + 68, 980); }); t.needsUpdate = true; }; draw(); document.fonts?.load?.('700 70px "Borbali Sans"', 'ა').then(draw, () => { }); return new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0, roughness: .6 }); }
const ROWS = [['ვაჟა-ფშაველა', '#4b4945', '#d9c48a'], ['მიმდინარეობს მშენებლობა', '#2f5674', '#f4f2ea'], ['ფრთხილად!  სამშენებლო ობიექტი', '#e2b52c', '#1c1c1a']];
const plate = (i, w, h, x, y, z, a) => { const g = new T.PlaneGeometry(w, h), u = g.attributes.uv, n = ROWS.length; for (let j = 0; j < 4; j++) u.setY(j, 1 - (i + 1 - u.getY(j)) / n); g.rotateY(a); g.translate(x, y, z); return g; };
export function build(ctx) {
  const { group: g, tex, solids } = ctx; VP.y = W.h(VP.x, VP.z); g.add(new Spot({ ...VP, r: 9, show: 300, make: monument, plants }, tex)); solids.push([VP.x, VP.z, 2.6]);
  for (const [x, z, r] of [...ROCKS.map(q => [q[0], q[1], q[2] * .85]), [4.9, 2.7, 1.2], [-5, 2.4, .9]]) solids.push([...vto(x, z), r]);
  g.add(new Spot({ ...FR, make: frame }, tex)); for (const q of [YD, { ...YD, show: 70 }]) { q.y = W.h(q.x, q.z); q.make = q === YD ? yard : hoarding; g.add(new Spot(q, tex)); }
  for (const p of PIECES) stopWall(solids, [p[0], p[1]], [p[2], p[3]], .15); for (const s of [-1, 1]) solids.push([GATE[0] + s * 4.1 * .928, GATE[1] + s * 4.1 * .371, .3]);
  { const to = (u, v) => [FR.x + cos(A) * u + sin(A) * v, FR.z - sin(A) * u + cos(A) * v], P = [to(-LX, -LZ), to(LX, -LZ), to(LX, LZ), to(-LX, LZ)]; P.forEach((p, i) => stopWall(solids, p, P[(i + 1) % 4], .4)); }
  stand(SQ, ctx); for (const p of POSTS) solids.push([...p, .1]);
  // signs in one mesh: the name on the plinth, boards on the hoarding and the building
  sm = letters(ROWS); const f = vto(0, 1.415), G = [plate(0, 2.3, .29, f[0], VP.y + .74, f[1], VP.a)], a0 = LOT[0], b0 = LOT[1], l = hypot(b0[0] - a0[0], b0[1] - a0[1]), nx = (b0[1] - a0[1]) / l, nz = -(b0[0] - a0[0]) / l; for (const [t, i, w] of [[.12, 1, 6.4], [.5, 2, 6.4], [.86, 1, 6.4]]) { const x = mix(a0[0], b0[0], t) + nx * .12, z = mix(a0[1], b0[1], t) + nz * .12; G.push(plate(i, w, w / 8, x, W.h(x, z) + 1.75, z, atan2(nx, nz))); }
  const P = [], N_ = [], U = [], I = []; for (const q of G) { const b = P.length / 3; P.push(...q.attributes.position.array); N_.push(...q.attributes.normal.array); U.push(...q.attributes.uv.array); for (const i of q.index.array) I.push(i + b); q.dispose(); } const geo = new T.BufferGeometry(), c = [-5975, 505, -3370]; for (let i = 0; i < P.length; i += 3) { P[i] -= c[0]; P[i + 1] -= c[1]; P[i + 2] -= c[2]; } geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(N_, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); geo.setIndex(I); const m = new T.Mesh(geo, sm); m.position.set(...c); m.name = 'names'; g.add(m); signs.push(m);
  spot(VP.x + 3, VP.z, 10); spot(...vto(-6.9, 4.2), 8); spot(...vto(6.9, 4.2), 8); for (const [x, z] of LAMP) spot(x, z, 11);
  for (const [x, z, a] of [...SEAT, ...BENCH.map(([u, v, a]) => [...vto(u, v), a + VP.a])]) SEATS.push({ x, z, y: W.h(x, z), a, n: 0 });
  // people who wait by the exits and stand before the poet
  for (const L of [[[-5870.6, -3366.4, 1.2, 'idle_phone'], [-5872, -3365, .4, 'idle_look']], [[-5887.6, -3420.8, 1.9, 'idle_shift'], [-5888.6, -3422.4, 1.5, 'idle_phone'], [-5889.8, -3420.2, 2.2, 'idle_look']], [[-6018.6, -3378.4, -1.6, 'idle_look'], [-6018.4, -3379.6, -1.5, 'talk_a']], [[-5844.6, -3370.6, -1, 'idle_phone'], [-5845, -3368.8, 3, 'idle_shift']]]) FOLK.push({ x: L[0][0], z: L[0][1], n: 0, c: L });
}
const SEATS = [], FOLK = []; let tick = 0;
export function update(t, eye) {
  if (sm) sm.emissiveIntensity = .22 * shared.uNight.value; if (eye) for (const m of signs) m.visible = hypot(eye.x + 5975, eye.z + 3370) < 420;
  if (t - tick < 1 && t >= tick) return; tick = t; for (const [M, L] of [[W.seats, SEATS], [W.cafe, FOLK]]) if (M) for (const q of L) { const l = M.get(tileOf(q.x, q.z)); if (l && !l.includes(q)) l.push(q); } // tiles make these lists anew whenever they are rebuilt
}
export async function lab({ scene, tex, p }) { W.h = () => 0; W.lamps = new Map(); const g = new T.Group(), q = p?.what === 'site' ? [-5912, -3330] : [VP.x, VP.z]; FR.y = 1; g.position.set(-q[0], 0, -q[1]); const S = p?.what === 'site' ? [{ ...FR, make: frame }, { ...YD, y: 0, make: yard }, { ...YD, y: 0, make: hoarding }] : [{ ...VP, y: 0, show: 900, make: monument }]; for (const o of S) g.add(new Spot(o, tex)); scene.add(g); g.updateMatrixWorld(true); for (const s of g.children) { const c = new T.PerspectiveCamera(); c.position.set(s.o.x, 10, s.o.z); c.updateMatrixWorld(true); for (let i = 0; i < 4000 && !s.near?.visible; i++) s.update(c); s.update = () => { }; } }
