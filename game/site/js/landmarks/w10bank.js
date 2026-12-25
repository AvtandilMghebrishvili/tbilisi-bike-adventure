// The river side of the former Ministry of Highways (the bank): one level car park at the foot of the northern tower, a little above the embankment road; the way up from its north end,
// the grass bank with its concrete wall, the mouth of the garage under the flagpoles, the name board. The building itself: modernicons.js. The land: RELIEF in world.js.
// Plans: OpenStreetMap (ODbL). Looks and heights: street photographs of 2019-2024 (looked at only). notes/w10-bank.md
import { W, tileOf } from '../world.js';
import { spot } from '../glow.js';
import { wall as stopWall } from '../solids.js';
import { sign } from './iveria.js';
import { beside, Spot, cleared, trees, lawn, lamp, level } from './stadium.js';
import { fell } from './oldchurches.js';

const { hypot, min, max, round, atan2, sin, cos } = Math;
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const lay = (k, P) => { const n = W.ground.length; lawn(P); W.ground[n].k = k; };

export const Y = 412.5;
const YARD = [[-2462.5, -4644], [-2475.5, -4692], [-2485, -4727], [-2491.5, -4736], [-2500.5, -4740.5], [-2499.5, -4751], [-2508, -4764], [-2518, -4767], [-2521.5, -4752], [-2524, -4738], [-2529, -4731], [-2529, -4712], [-2517, -4703], [-2505, -4690], [-2496, -4664], [-2489, -4640]];
const COURT = [[-2529, -4731], [-2524, -4738], [-2521.5, -4752], [-2537, -4751], [-2538, -4738], [-2546, -4730], [-2546, -4712], [-2529, -4712]];      // paving before the tower and the glass house
const BANK = [[-2454.5, -4664], [-2461.5, -4692], [-2472.5, -4725], [-2476, -4729.5], [-2489.5, -4746], [-2499.5, -4751], [-2500.5, -4740.5], [-2491.5, -4736], [-2485, -4727], [-2475.5, -4692], [-2466.5, -4659]];
const HILL = [[-2489, -4640], [-2496, -4664], [-2505, -4690], [-2517, -4703], [-2529, -4712], [-2546, -4712], [-2546, -4730], [-2538, -4738], [-2537, -4751], [-2550, -4752], [-2566, -4740], [-2572, -4722], [-2566, -4695], [-2552, -4672], [-2538, -4652], [-2512, -4634]];
// the wall along the slip road, broken by the garage; then up beside the ramp
const GATE = [[-2460.8, -4690.8], [-2463.9, -4701.4]], WALL = [[[-2454.3, -4664], GATE[0]], [GATE[1], [-2472.3, -4725], [-2475.8, -4729.3], [-2489.3, -4745.8], [-2495, -4750.5]]], SOUTH = [[-2448.6, -4656], [-2442, -4646], [-2434.5, -4639.4]];
const AX = [-.2756, -.9613];      // direction of the aisles

export const ids = ['w10bank'];
export const clear = cleared([], () => {
  const mine = (x, z) => inside(YARD, x, z) || inside(BANK, x, z) || inside(COURT, x, z);
  const f0 = W.fenceSkip; W.fenceSkip = P => { for (let i = 0; i < P.length; i += 2) if (mine(P[i], P[i + 1]) || inside(HILL, P[i], P[i + 1])) return true; return !!f0?.(P); };
  const l0 = W.lineSkip; W.lineSkip = P => { for (let i = 0; i < P.length; i += 2) if (mine(P[i], P[i + 1])) return true; return !!l0?.(P); };
  const n0 = W.noFence; W.noFence = (x, z) => mine(x, z) || inside(HILL, x, z) || !!n0?.(x, z);
  for (const [t, q] of W.bays || []) W.bays.set(t, q.filter(b => !(b.x > -2512 && b.x < -2462 && b.z > -4762 && b.z < -4640)));
  // bays: along the edge above the grass, and against the hill
  const bay = (x, z, n, f) => { const t = tileOf(x, z); (W.bays.get(t) || W.bays.set(t, []).get(t)).push({ x, z, dx: AX[0], dz: AX[1], n, f }); };
  bay(-2467.6, -4660, 11, 1); bay(-2476.6, -4691.5, 13, 1); bay(-2497.5, -4672, 11, 0); bay(-2517.8, -4709.5, 7, 0);
  level(-2500, -4705, 80, (x, z, h) => inside(YARD, x, z) || inside(COURT, x, z) && x > -2540 ? Y : x === -2470 && z >= -4710 && z <= -4690 ? 411.6 : h);
  lay(2, HILL); lay(1, BANK); lay(12, YARD); lay(3, COURT);
  const bare = (x, z) => mine(x, z) || hypot(x + 2538, z + 4721) < 13 || hypot(x + 2528, z + 4682) < 11, t0 = W.treeless; W.treeless = (x, z) => bare(x, z) || !!t0?.(x, z);
  fell(bare, [[-2500, -4705, 80]]);
  // the wood on the slope, spruces and cedars by the glass house
  const L = [], q = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(41); for (let i = 0; i < 900 && L.length < 74; i++) { const x = -2572 + q() * 84, z = -4752 + q() * 118; if (!inside(HILL, x, z) || bare(x, z) || hypot(x + 2579, z + 4710) < 13 || L.some(p => hypot(p[0] - x, p[1] - z) < 4.6)) continue; L.push([x, z, [0, 1, 2, 32 + 13, 5, 0, 32 + 12][L.length % 7]]); }
  trees([...L, [-2513.5, -4748, 32 + 12], [-2512, -4737.5, 32 + 13], [-2515.5, -4742.5, 32 + 12]]);
});

const parts = (L, d) => { const Q = [L[0]]; for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / d)); for (let j = 1; j <= n; j++) Q.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } return Q; };
const each = (o, L, d, f) => { const Q = parts(L, d); for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], l = hypot(b[0] - a[0], b[1] - a[1]), ya = W.h(...a) - o.y, yb = W.h(...b) - o.y, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; f((t, y, w = 0) => [a[0] + (b[0] - a[0]) * t - o.x + nx * w, ya + (yb - ya) * t + y, a[1] + (b[1] - a[1]) * t - o.z + nz * w], [nx, 0, nz], i / (Q.length - 1)); } };
const slab = (k, P, y0, y1, w, n) => { const m = n.map(v => -v); k.q(P(0, y0, w), P(1, y0, w), P(1, y1, w), P(0, y1, w), n).q(P(0, y0, -w), P(1, y0, -w), P(1, y1, -w), P(0, y1, -w), m).q(P(0, y1, -w), P(1, y1, -w), P(1, y1, w), P(0, y1, w), [0, 1, 0]); };

const MASTS = [[-2466.5, -4652], [-2475, -4684], [-2484.5, -4718], [-2503, -4748], [-2496.5, -4668], [-2514, -4704]];
const BOARD = [-2491.5, -4742, .62];
function* yard(k, near) {
  const o = this;
  for (const L of [...WALL, SOUTH]) { each(o, L, 3, (P, n, t) => { const h = L === WALL[1] ? 1.2 - .8 * max(0, (t - .45) / .55) : 1.3; k.s('concrete', 0x9f9a8f); slab(k, P, -1.2, h, .17, n); k.s('concrete', 0xb0aba0); slab(k, P, h, h + .1, .23, n); }); yield; }
  // kerb round the yard on the grass side and under the hill
  each(o, YARD.slice(0, 4), 4, (P, n) => { k.s('concrete', 0xb4afa4); slab(k, P, -.3, .14, .08, n); }); each(o, YARD.slice(11), 4, (P, n) => { k.s('concrete', 0xa7a297); slab(k, P, -.5, .75, .15, n); k.s('concrete', 0xb6b1a6); slab(k, P, .75, .83, .2, n); }); yield;
  // the garage: a concrete frame with two mouths, grass runs over it
  { const [a, b] = GATE, l = hypot(b[0] - a[0], b[1] - a[1]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, y = W.h(x + 1.5, z) - o.y; k.push(x - o.x, y, z - o.z, atan2(-(b[1] - a[1]), b[0] - a[0]));       // +z looks to the road
    const s = l / 2; k.s('concrete', 0x9b968b).box(-s, s, 3.1, 4.5, -9, .5).box(-s, -s + .5, -.4, 3.1, -9, .45).box(s - .5, s, -.4, 3.1, -9, .45).box(-.3, .3, -.4, 3.1, -6, .45); k.s('concrete', 0xaaa598).box(-s - .1, s + .1, 4.5, 4.95, .2, .6); k.s('bitumen', 0x3b3b3a).box(-s + .5, s - .5, -.35, .04, -9, .4); k.s('dark', 0x16171a).box(-s + .5, s - .5, -.3, 3.1, -9, -8.6);
    if (near) for (const c of [-s / 2 - .1, s / 2 + .1]) { k.s('paint', 0xd8a320).box(c - 2, c - 1.75, 0, 1, -.6, -.35); for (let i = 0; i < 5; i++) k.s('paint', i % 2 ? 0xc2261f : 0xeeece6).box(c - 1.7 + i * .7, c - 1 + i * .7, .86, .95, -.52, -.44, ''); k.s('lamp', 0xfff0d0).box(c - .6, c + .6, 2.95, 3.05, -3, -2.8, ''); }
    // six poles on the roof
    for (let i = 0; i < 6; i++) { const u = -s + 1 + i * (l - 2) / 5; k.s('metal', 0xd4d6d4).cyl(u, -1.6, 4.4, 15.4, .07, .04, 7); k.s('paint', [0xf0eee8, 0x27408b, 0xb8232b, 0xf0eee8, 0xe0702a, 0xf0eee8][i]).box(u + .05, u + 1.75, 13.9, 15.1, -1.62, -1.58, ''); if (i % 5 === 0) k.s('paint', 0xc8202a).box(u + .78, u + .98, 13.9, 15.1, -1.64, -1.56, '').box(u + .05, u + 1.75, 14.4, 14.6, -1.64, -1.56, ''); if (near && i % 5 === 0) for (const [p, q] of [[.4, 14.2], [1.36, 14.2], [.4, 14.85], [1.36, 14.85]]) k.box(u + p - .04, u + p + .12, q - .02, q + .04, -1.63, -1.57, '').box(u + p + .01, u + p + .07, q - .07, q + .09, -1.63, -1.57, ''); }
    k.pop(); } yield;
  // name board on the grass
  { const [x, z, a] = BOARD; k.push(x - o.x, W.h(x, z) - o.y, z - o.z, a); k.s('paint', 0xeceae5).box(-3.6, 3.6, .35, 2.35, -.35, .35, ''); k.s('concrete', 0x8c887e).box(-3, 3, -.8, .35, -.25, .25); k.s('paint', 0xe0642a).box(-3.2, -1.9, .75, 1.95, .35, .4); k.pop(); }
  for (const [x, z] of MASTS) lamp(k, x - o.x, W.h(x, z) - o.y, z - o.z, 8, false, x < -2495 ? 0 : Math.PI); yield;
}
export function build(ctx) {
  const { group, tex, solids } = ctx; SOUTH.splice(0, 9, ...beside(SOUTH)); group.add(new Spot({ x: -2480, z: -4700, y: Y, r: 60, show: 420, make: yard }, tex));
  { const [x, z, a] = BOARD; for (const [t, dy, h] of [['საქართველოს ბანკი', 1.65, .62], ['BANK OF GEORGIA', 1.02, .44]]) { const m = sign(t, 4.8, h, { color: 0x4a4a4c }); m.position.set(x + cos(a) * .8 + sin(a) * .37, W.h(x, z) + dy, z - sin(a) * .8 + cos(a) * .37); m.rotation.y = a; group.add(m); } solids.push([x, z, 2]); }
  for (const L of [...WALL, SOUTH, YARD.slice(11)]) for (let i = 1; i < L.length; i++) stopWall(solids, L[i - 1], L[i], .25);
  for (const p of MASTS) { solids.push([...p, .2]); spot(...p, 11); }
}
export function update() { }
