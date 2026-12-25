// Saakadze Square, north side: the building lot under City Hall behind its striped hoarding, the concrete wall with its hedge, lights where the open map has them;
// and the guarded car park no. 2 on Gelovani Avenue by the Tiger and the Young Man: one level platform cut into the hill (world.js, RELIEF), walls, bays, gates, kerbs.
// Plans: OpenStreetMap (ODbL), December 2026. Looks: street photographs of 2023-2024 (looked at only). notes/w9-saak.md
import { W, tileOf } from '../world.js';
import { spot } from '../glow.js';
import { wall as stopWall } from '../solids.js';
import { Spot, cleared, trees, lawn, free, lamp, level } from './stadium.js';
import { fell } from './oldchurches.js';

const { hypot, min, max, round, atan2 } = Math;
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const lay = (k, P) => { const n = W.ground.length; lawn(P); W.ground[n].k = k; };

// ---------- the square
const LOT = [[-2118.3, -3545], [-2109.2, -3545], [-2107.6, -3543.6], [-2086.7, -3554], [-2085, -3567], [-2074, -3573], [-2077.5, -3577.4], [-2099.4, -3604.2], [-2118.3, -3591.4], [-2118.1, -3582.7], [-2123.9, -3578.5], [-2135, -3568.5]];
const HEDGE = [[-2080, -3558.6], [-2075, -3562], [-2070.6, -3565]];
const LIGHTS = [[-2052.6, -3447], [-2112, -3514.3], [-2106, -3531], [-2107, -3533], [-2066, -3518], [-2047, -3423], [-2089, -3403], [-2075, -3398.5], [-2029, -3567.3], [-2043, -3575], [-2033, -3576], [-2021, -3578]];
const sq = (x, z) => x > -2135 && x < -2005 && z > -3590 && z < -3385;

// ---------- the car park: s metres north along its west wall, o metres from that wall towards the street
export const Y = 415.4; const A = [-2687.2, -5303.1], D = [-.2284, -.9736], at = (s, o) => [A[0] + D[0] * s - D[1] * o, A[1] + D[1] * s + D[0] * o];
const EAST = [[-2660.1, -5298.3], [-2664.6, -5324.4], [-2675, -5366.6]], PARK = [[-2687.1, -5290.2], [-2675.4, -5294.1], ...EAST, [-2681.3, -5364.4], [-2686.5, -5362.8], [-2689, -5374.9], [-2703.2, -5371.4], [-2690.5, -5311.4], [-2715, -5306.9], [-2717.8, -5303], [-2714.8, -5297.3], [-2705.5, -5292.2], [-2699.1, -5291], [-2689, -5295]];
const BACK = [[-2689, -5374.9], [-2703.2, -5371.4], [-2690.5, -5311.4], [-2715, -5306.9], [-2717.8, -5303], [-2714.8, -5297.3], [-2705.5, -5292.2], [-2699.4, -5291]];
const SOUTH = [[[-2687.1, -5290.2], [-2679.4, -5292.8]], [[-2671.8, -5295.1], [-2660.1, -5298.3]]], NORTH = [[[-2675, -5366.6], [-2677.6, -5365.7]], [[-2684.6, -5363.4], [-2686.5, -5362.8], [-2689, -5374.9]]];
const APRON = [[-2687.1, -5290.2], [-2675.4, -5294.1], [-2660.1, -5298.3], [-2657.5, -5290], [-2657, -5282.4], [-2668.5, -5281], [-2670.6, -5262], [-2676.4, -5262], [-2677.4, -5275.5], [-2683.3, -5280.7]];
const FOOT = [[-2683.3, -5280.7], [-2677.4, -5275.5], [-2676.4, -5262], [-2678.3, -5262], [-2679.4, -5274.6], [-2684.6, -5279.4]];
const LAWN = [[-2659, -5299.5], [-2663.4, -5324.6], [-2673.6, -5366], [-2670, -5366], [-2661.5, -5338], [-2656.5, -5316], [-2655, -5300]];
const ROWS = [[4, .4, 26, 0], [14, 10.6, 12, 0], [4, 20.6, 18, 1]], MASTS = [[2, 1.2], [36, .6], [68, 1.2], [24, 25.4], [48, 25.2]];

export const ids = ['w9saak'];
export const clear = cleared([], () => {
  const was = W.fenceSkip; W.fenceSkip = P => {
    let lot = true, park = true, steps = true; for (let i = 0; i < P.length; i += 2) { const x = P[i], z = P[i + 1]; if (!(x > -2137 && x < -2072 && z > -3606 && z < -3543)) lot = false; if (!(x > -2722 && x < -2657 && z > -5378 && z < -5287)) park = false; if (x < -2086 || z < -3572) steps = false; }
    return lot && !steps || park || !!was?.(P); };
  const nf = W.noFence; W.noFence = (x, z) => x > -2137 && x < -2090 && z > -3600 && z < -3543 || x > -2725 && x < -2656 && z > -5380 && z < -5255 || !!nf?.(x, z);
  const B = W.b; for (let i = 0; i < B.n; i++) if (hypot(B.x[i] + 2130, B.z[i] + 3580) < 5 && B.w[i] < 12 || hypot(B.x[i] + 2675, B.z[i] + 5368) < 5 && B.w[i] < 9) B.kind[i] = 8;     // huts with vines that nobody has there
  // lights: one for each stop line of the map, none elsewhere
  const S = W.city.points, L = S.traffic_signals; S.traffic_signals = [...L.filter(p => !sq(...p)), ...LIGHTS]; for (const [t, q] of W.sig) W.sig.set(t, q.filter(p => !sq(...p))); for (const p of LIGHTS) { const t = tileOf(...p); (W.sig.get(t) || W.sig.set(t, []).get(t)).push(p); }
  const s0 = W.sigLine; W.sigLine = (x, z) => sq(x, z) || !!s0?.(x, z);
  // bays of the car park, in place of the ones drawn over its walls
  for (const [t, q] of W.bays || []) W.bays.set(t, q.filter(b => !(b.x > -2720 && b.x < -2655 && b.z > -5380 && b.z < -5285))); for (const [s, o, n, f] of ROWS) { const [x, z] = at(s, o), t = tileOf(x, z); (W.bays.get(t) || W.bays.set(t, []).get(t)).push({ x, z, dx: D[0], dz: D[1], n, f }); }
  // the avenue's shoulder must not pull the edge of the platform down
  level(-2683, -5330, 60, (x, z, h) => inside(PARK, x, z) || x === -2670 && z > -5365 && z < -5295 ? Y : h);
  lay(6, LOT); lay(1, LAWN); lay(12, PARK); lay(12, APRON); lay(3, FOOT);
  const bare = (x, z) => inside(PARK, x, z) || inside(APRON, x, z) || inside(FOOT, x, z) || x > -2712 && x < -2684 && z > -5378 && z < -5300, t0 = W.treeless; W.treeless = (x, z) => bare(x, z) || !!t0?.(x, z);
  fell((x, z) => bare(x, z) || inside(LOT, x, z), [[-2685, -5320, 80], [-2100, -3570, 50]]);
  const EDGE = [[-2084, -3550], [-2092, -3546.5], [-2126.5, -3510], [-2026.5, -3573.5]]; fell((x, z) => EDGE.some(p => hypot(p[0] - x, p[1] - z) < .8), [[-2080, -3540, 90]]);     // these stood on the asphalt of the wider carriageways
  // cedar and spruces before the old cable car station, young trees behind the hoarding; a cypress by the upper gate, a few trees on the cut
  trees([[-2089, -3580, 32 + 12], [-2095, -3591, 32 + 13], [-2091.5, -3587, 32 + 13], [-2110, -3553, 3], [-2115, -3556, 2], [-2101, -3553.5, 3], [-2093, -3557.5, 3], [-2122, -3563, 2], [-2694, -5380, 32 + 13], [-2720, -5325, 2], [-2723, -5345, 3], [-2717, -5362, 2], [-2727, -5314, 3], [-2700, -5279, 3]].filter(p => free(p[0], p[1], 1)));
});

// ---------- building
const parts = (L, d) => { const Q = [L[0]]; for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / d)); for (let j = 1; j <= n; j++) Q.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } return Q; };
// f(P, l, i, n) for each piece of a line; P(t, y, w): t along, y over base(x, z), w aside
const each = (o, L, d, base, f) => { const Q = parts(L, d); for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], l = hypot(b[0] - a[0], b[1] - a[1]), ya = base(...a) - o.y, yb = base(...b) - o.y, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; f((t, y, w = 0) => [a[0] + (b[0] - a[0]) * t - o.x + nx * w, ya + (yb - ya) * t + y, a[1] + (b[1] - a[1]) * t - o.z + nz * w], l, i, [nx, 0, nz]); } };
const slab = (k, P, y0, y1, w, n) => { const m = n.map(v => -v); k.q(P(0, y0, w), P(1, y0, w), P(1, y1, w), P(0, y1, w), n).q(P(0, y0, -w), P(1, y0, -w), P(1, y1, -w), P(0, y1, -w), m).q(P(0, y1, -w), P(1, y1, -w), P(1, y1, w), P(0, y1, w), [0, 1, 0]); };
const land = (x, z) => W.h(x, z), flat = () => Y;

function* hoarding(k, near) {
  const o = this; for (const [L, white] of [[LOT.slice(0, 4), 1], [LOT.slice(3, 6), 0], [LOT.slice(5, 9), 0], [[...LOT.slice(8), LOT[0]], 0]]) {
    each(o, L, 2.5, land, (P, l, i, n) => {
      k.s('concrete', 0x9a968d); slab(k, P, -.7, white ? .6 : .25, .15, n); k.s('tin', white ? 0xdedcd4 : 0x8d9290); slab(k, P, white ? .6 : .25, 2.7, .04, n); k.s('metal', 0x5c6163).bar(P(0, 0, -.1), P(0, 2.75, -.1), .07);
      if (white) { k.s('paint', 0x1d1e20); const c = near ? 4 : 2; for (let j = 0; j < c; j++) { const t = j / c, u = .5 / c, r = min(1, t + u * 2) - u; for (const w of [.052, -.052]) k.q(P(t, .62, w), P(t + u, .62, w), P(r + u, 2.68, w), P(r, 2.68, w), n.map(v => v * Math.sign(w))); } } });
    yield; }
  each(o, HEDGE, 3, land, (P, l, i, n) => { k.s('rough', 0x97938a); slab(k, P, -.8, 1.35, .16, n); k.s('concrete', 0xaaa69c); slab(k, P, 1.35, 1.45, .22, n); });
  // cabins of the builders, flagpoles of the old station
  for (const [x, z, a, c, up] of [[-2121, -3570, .98, 0x3f6f94, 0], [-2121, -3570, .98, 0xd7d5cd, 2.6], [-2116, -3576, .98, 0xd7d5cd, 0]]) { k.push(x - o.x, W.h(x, z) - o.y + up, z - o.z, a); k.s('tin', c).box(-3, 3, up ? 0 : -.6, 2.6, -1.2, 1.2); if (near) { k.s('glass', 0x46505a).box(-1.9, -.7, 1, 2, 1.18, 1.23); k.s('paint', 0x4a4f52).box(.7, 1.6, .05, 2.1, 1.18, 1.23); } k.pop(); }
  for (let i = 0; i < 4; i++) { const x = -2083.5 - i * 1.9, z = -3581.5 - i * 2.3; k.s('metal', 0xd4d6d4).cyl(x - o.x, z - o.z, W.h(x, z) - o.y - .3, W.h(x, z) - o.y + 9, .06, .035, 6); } yield;
}

function* park(k, near) {
  const o = this;
  // towards the avenue: white concrete, green matting on a steel frame above it; at the back the wall that holds the cut
  const green = (L, w) => each(o, L, 2.5, flat, (P, l, i, n) => { k.s('concrete', 0xc9c7c0); slab(k, P, -3.4, .55, w, n); k.s('concrete', 0xb5b2aa); slab(k, P, .55, .64, w + .05, n); k.s('rough', i % 3 ? 0x35602b : 0x3b6830); slab(k, P, .7, 2.6, .05, n); k.s('metal', 0x3c4244).bar(P(0, .6, -.09), P(0, 2.7, -.09), .07); if (near) k.bar(P(0, 2.62), P(1, 2.62), .06); });
  green(EAST, .2); for (const L of [...SOUTH, ...NORTH]) green(L, .14); yield;
  each(o, BACK, 3, flat, (P, l, i, n) => { k.s('concrete', i % 2 ? 0xb3afa6 : 0xaeaaa1); slab(k, P, -1.5, 2.3, .18, n); k.s('concrete', 0xc0bcb2); slab(k, P, 2.3, 2.42, .25, n); }); yield;
  // kerbs, wheel stops
  const kerb = L => each(o, L, 3, land, (P, l, i, n) => { k.s('concrete', 0xb4afa4); slab(k, P, -.3, .14, .08, n); });
  for (const L of [[[-2657.5, -5290], [-2660.4, -5297.4]], [[-2657, -5282.4], [-2668.5, -5281], [-2670.6, -5262]], [[-2676.4, -5262], [-2677.4, -5275.5], [-2683.3, -5280.7]], LAWN.slice(3)]) kerb(L);
  if (near) for (const [s, off, n, f] of ROWS) for (let i = 0; i < n; i++) { const [x, z] = at(s + (i + .5) * 2.5, off + (f ? 4.55 : .45)); k.push(x - o.x, Y - o.y, z - o.z, atan2(-D[1], D[0]) + Math.PI / 2); k.s('concrete', i % 2 ? 0xc6b45a : 0x4a4a48).box(-.8, .8, -.02, .11, -.07, .07); k.pop(); } yield;
  // two gates with their bars up and a guard's box each
  for (const [x, z, a, bx, bz] of [[-2679, -5293.4, 0, -2681.5, -5289.7], [-2677.9, -5366.2, 1, -2688, -5362]]) { const y = land(x, z) - o.y; k.s('paint', 0xd8a320).box(x - o.x - .16, x - o.x + .16, y - .3, y + 1.05, z - o.z - .16, z - o.z + .16); for (let i = 0; i < 6; i++) k.s('paint', i % 2 ? 0xc2261f : 0xeeece6).bar([x - o.x, y + .95 + i, z - o.z], [x - o.x + (a ? -.1 : .1), y + 1.95 + i, z - o.z], .08, 4);
    k.push(bx - o.x, land(bx, bz) - o.y, bz - o.z, -.28); if (!a) { k.s('paint', 0xe2e1da).box(-1, 1, -.4, 2.5, -1, 1); k.s('glass', 0x46505a).box(-.8, .8, 1, 2.1, .98, 1.03).box(.98, 1.03, 1, 2.1, -.8, .8); k.s('tin', 0x4a5558).box(-1.25, 1.25, 2.5, 2.62, -1.25, 1.25); } k.pop(); }
  for (const [s, off] of MASTS) { const [x, z] = at(s, off); lamp(k, x - o.x, Y - o.y, z - o.z, 7.5, false, off < 10 ? 0 : Math.PI); } yield;
}
const hedge = () => { const L = { hedge: [] }; const Q = parts(HEDGE, 1); for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], x = (a[0] + b[0]) / 2 - .75, z = (a[1] + b[1]) / 2 - 1; L.hedge.push([x, W.h(x, z) + .1, z, atan2(-(b[1] - a[1]), b[0] - a[0]), 1.25, 0, 0, 1.9]); } return L; };

export function build(ctx) {
  const { group, tex, solids } = ctx, add = q => group.add(new Spot(q, tex));
  add({ x: -2102, z: -3570, y: W.h(-2102, -3570), r: 38, show: 330, make: hoarding, plants: hedge }); add({ x: -2683, z: -5325, y: Y, r: 52, show: 380, make: park });
  for (const L of [[...LOT, LOT[0]], HEDGE, EAST, BACK, ...SOUTH, ...NORTH]) for (let i = 1; i < L.length; i++) stopWall(solids, L[i - 1], L[i], .25);
  solids.push([-2681.5, -5289.7, 1.3]); for (const [s, o] of MASTS) { const p = at(s, o); solids.push([...p, .2]); spot(...p, 11); }
}
export function update() { }
// { "p": { "what": "park" | "lot" } }: one by itself on flat ground
export async function lab({ scene, tex, p }) { const l = p.what === 'lot', q = l ? { x: -2102, z: -3570, y: 0, make: hoarding } : { x: -2683, z: -5325, y: Y, make: park }; W.h = () => q.y; const s = new Spot({ ...q, r: 60, show: 900 }, tex); s.position.set(0, 0, 0); scene.add(s); s.updateMatrixWorld(true); }
