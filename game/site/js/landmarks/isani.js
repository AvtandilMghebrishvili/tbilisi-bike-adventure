// Metro Isani under its concrete shell, the square before it, and the big plots round it: the walled tram depot that is being pulled down,
// the building site at the corner, the grove across the avenue. Built with the workshop of narikala.js.
// Outlines: OpenStreetMap; looks: street photographs of 2023-2025.
import * as T from '../../lib/three.module.js';
import { W, tileOf, nearest } from '../world.js';
import { shared } from '../sky.js';
import { spot } from '../glow.js';
import { Geo, S, stone, piece, watch, fence, vn, rnd, bench } from './narikala.js';

export const ids = ['isani'];
const { PI, cos, sin, hypot, atan2, max, min, abs, round, ceil, floor } = Math, LL = (x, z) => [x / (111320 * cos(41.6934 * PI / 180)) + 44.8015, 41.6934 - z / 111060];
const TS = 200, mix = (a, b, t) => a + (b - a) * t, STILL = typeof location !== 'undefined' && location.search.includes('still');
export const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };

// ---------- the ground: kinds as in ground.js (1 lawn, 2 rough grass, 3 paving, 6 bare, 9 asphalt); the last one laid is on top ----------
export const lay = (k, P) => { const X = P.map(p => p[0]), Z = P.map(p => p[1]), g = { k, r: [Float32Array.from(P.flat())], box: [min(...X), min(...Z), max(...X), max(...Z)] }; for (let j = floor((g.box[1] - W.Z0) / TS); j <= floor((g.box[3] - W.Z0) / TS); j++) for (let i = floor((g.box[0] - W.X0) / TS); i <= floor((g.box[2] - W.X0) / TS); i++) W.tileGround[j * W.TX + i]?.push(g); };
// More trees: [x, z, kind]. 32 + n: species n of green.js, 64 + n: a tall one. Those in a street or a house are left out
export function grove(L) {
  const t = W.t, nt = W.TX * W.TZ, F = new Uint32Array(nt + 1), add = new Map(), x = [], z = [], k = [], s = [];
  for (const a of L) { const n = nearest(a[0], a[1], 14, e => !e.tu && !e.br && e.c < 10); if (n && n.d < n.e.w / 2 + 1.1) continue; const q = tileOf(a[0], a[1]); (add.get(q) || add.set(q, []).get(q)).push(a); }
  for (let q = 0; q < nt; q++) { for (let i = W.tFirst[q]; i < W.tFirst[q + 1]; i++) { x.push(t.x[i]); z.push(t.z[i]); k.push(t.k[i]); if (t.s) s.push(t.s[i]); } for (const a of add.get(q) || []) { x.push(a[0]); z.push(a[1]); k.push(a[2]); if (t.s) s.push(0); } F[q + 1] = x.length; }
  W.tFirst = F; W.t = { ...t, n: x.length, x: Float32Array.from(x), z: Float32Array.from(z), k: Uint8Array.from(k), ...(t.s ? { s: Float32Array.from(s) } : {}) };
}
// Off the carriageways and paths: a post moves away from the nearest one until it stands r clear of its edge
export function off([x, z, ...q], r = .7) { if (W.edges) for (let i = 0; i < 6; i++) { const n = nearest(x, z, 16, e => !e.tu && !e.br); if (!n) break; const w = n.e.w / 2 + r - n.d; if (w <= 0) break; const dx = x - n.x, dz = z - n.z, l = hypot(dx, dz) || 1; x += dx / l * (w + .05); z += dz / l * (w + .05); } return [x, z, ...q]; }
const row = (a, b, step, k, seed = 1, wob = 1.2) => { const L = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(L / step)), out = []; for (let i = 0; i <= n; i++) { const f = i / n; if (vn(i * 3.7, seed) < .16) continue; out.push([mix(a[0], b[0], f) + (vn(i * 9.1, seed) - .5) * 2 * wob, mix(a[1], b[1], f) + (vn(seed, i * 9.1) - .5) * 2 * wob, typeof k === 'function' ? k(i) : k]); } return out; };

// ---------- plots ----------
const DEPOT = [[2921.9, 865.9], [2915.9, 851.4], [2927.2, 843.2], [2937.2, 787], [2942.1, 774.2], [2947.6, 765.6], [2956.4, 758.4], [2995.7, 764.9], [2994.6, 772.3], [3016.8, 775.7], [3046.5, 779.9], [3096.6, 788.4], [3130.4, 794.2], [3139.1, 795.6], [3140.9, 802.9], [3150, 805.6], [3145.9, 838.2], [3137.8, 837.6], [3136, 871.5], [3145.8, 871.7], [3145.3, 879.6], [3135.8, 895], [3111.3, 919.3], [3087.4, 928.4], [3049.9, 926.5], [2946, 901.9], [2928.7, 879.7]];
const CORNER = [[3150.4, 802.9], [3201.6, 805.2], [3205.9, 806.9], [3207.8, 811.7], [3207, 855.8], [3202.8, 855.7], [3202.5, 870.6], [3145.8, 871.7], [3136, 871.5], [3137.8, 837.6], [3145.9, 838.2], [3150, 805.6]];
const HOARD = [[3150.5, 818], [3193, 820], [3192, 868.5]];           // the site behind the parked cars; its other sides are the depot's wall
const GROVE = [[3047.9, 689.3], [3168.2, 714.1], [3156.1, 758.9], [3037.8, 738.9]], PARK = [[3176.5, 728.9], [3252.4, 732], [3250.9, 768.7], [3172.9, 759.3]];
const APRON = [[2962, 776], [3020, 784], [3128, 804], [3126, 846], [3040, 838], [2952, 822]], HALLS = [[2966, 832, 3040, 868], [3052, 850, 3112, 884]];
const FRONT = [[3252, 741], [3262, 738.5], [3298, 740], [3298, 768], [3313, 769], [3309, 777.5], [3252, 772]];

let done = false;
function early() {
  if (done || !W.tileGround || !W.t) return; done = true;
  lay(9, DEPOT); lay(2, [[2925, 866], [2921, 852], [2931, 846], [2941, 789], [2953, 764], [2996, 771], [3014, 783], [2962, 776], [2952, 822], [3040, 838], [3126, 846], [3126, 900], [3108, 915], [3086, 925], [3050, 923], [2948, 898]]); lay(6, [[3044, 842], [3128, 847], [3130, 892], [3106, 912], [3060, 905]]);
  lay(6, CORNER); lay(9, [[3150, 805], [3202, 806], [3206, 812], [3205.5, 855], [3202, 868], [3193, 868], [3194, 819], [3150, 817]]);
  lay(2, GROVE); lay(9, [[3042, 716], [3160, 741], [3156, 757], [3039, 737]]); lay(3, PARK); for (const P of [[[3180, 731], [3206, 732], [3205, 743], [3179, 742]], [[3212, 733], [3249, 734.5], [3248.5, 745], [3212, 744]], [[3205, 749], [3228, 750], [3227, 761], [3204, 759]], [[3233, 751], [3248, 752], [3247, 764], [3232, 762]]]) lay(1, P);
  lay(3, FRONT);
  const pl = 64, big = i => vn(i, 4) > .3 ? 64 : 65, pine = i => vn(i * 3, 8) > .45 ? 43 : 45, T0 = [
    ...row([3153, 808], [3202, 810], 9.5, big, 3), ...row([3203, 816], [3202, 860], 10, big, 5), ...row([3152, 815.5], [3190, 817.5], 12, big, 6),       // the planes round the marshrutkas
    ...row([2945, 780], [2932, 845], 8, i => i % 3 ? 34 : 43, 11), ...row([2935, 882], [2952, 896], 8, 36, 12), ...row([2956, 900], [3048, 921], 9, i => i % 2 ? 36 : 41, 13), ...row([3054, 922], [3088, 923], 9, 36, 14), ...row([3095, 919], [3134, 888], 10, 38, 15),
    ...row([3000, 777], [3126, 799], 7.5, i => i % 4 ? big(i) : 43, 16), ...row([3003, 783], [3090, 797], 13, 36, 17),                               // tall trees over the wall on the avenue
    ...row([3052, 694], [3162, 717], 8.5, big, 21), ...row([3050, 703], [3160, 726], 9.5, pine, 22), ...row([3046, 712], [3080, 719], 9, big, 23), ...row([3120, 727], [3156, 734], 10, pine, 24),
    ...row([3182, 733], [3248, 736], 8, pine, 31), ...row([3182, 740], [3248, 743], 9.5, big, 32), ...row([3205, 752], [3228, 753], 7.5, big, 33), ...row([3234, 754], [3246, 755], 7, 45, 34), ...row([3204, 757.5], [3246, 762], 10, big, 35),
    [3258, 737, 43], [3264, 735.5, 45], [3288, 737, 43], [3295, 738, 43], [3282, 736, 45]];
  grove(T0);
  // cars: marshrutkas under the planes, taxis and shoppers' cars. k: a model of cars.js
  const lots = W.lots ||= [], put = (x, z, a, s, k) => lots.push({ x, z, a, s: 7100 + s, k }), R = rnd(9);
  for (let i = 0; i < 12; i++) if (i % 5 !== 3) put(3154 + i * 3.1, 813.2, .04 + (i % 2) * 0, i, i % 3 ? 11 : 10); for (let i = 0; i < 12; i++) if (R() < .8) put(3197.6, 822 + i * 3.1, 1.55, 30 + i, i % 4 ? undefined : 11);
  for (let i = 0; i < 34; i++) if (R() < .72) put(3045 + i * 3.3, 727 + i * .68, .2 + (i % 2 ? 0 : PI), 50 + i);
  for (const [x, z, a, k] of [[2968, 782, 1.7, 12], [2975, 786, 1.5, 12], [3118, 808, .4, 10], [3112, 808, .3], [3106, 806, .3], [3121, 826, 2, 12], [3164, 846, 1.2, 12]]) put(x, z, a, 100 + x % 97, k);
}
export const clear = { *[Symbol.iterator]() { early(); for (const [x, z, r] of [[3276, 756, 5], [3290.3, 772.8, 2]]) yield [...LL(x, z), r]; } };

// ---------- the shell of Isani: four vaults that lean on four feet ----------
const C = [3275, 755], OUT = [[3263.5, 745.6], [3268.9, 742.8], [3272, 741.1], [3277.1, 740.7], [3280.1, 742.2], [3282.7, 744.7], [3286.7, 748.1], [3290.1, 750.1], [3292.7, 752.2], [3293.7, 755.1], [3293.6, 757.1], [3292.9, 759.6], [3290.2, 762.5], [3286.7, 764.6], [3282.9, 767.2], [3278.5, 769], [3273, 769.4], [3266, 767.3], [3261.6, 763.7], [3257.6, 760.3], [3255.8, 758.1], [3255.5, 754.8], [3255.8, 751], [3257.5, 748.6], [3260.6, 747]];
const ang = (x, z) => atan2(x - C[0], z - C[1]), FEET = [ang(3265, 766.4), ang(3286.6, 765), ang(3285.4, 746.4), ang(3262.8, 746.4) + 2 * PI], CROWN = [10.9, 8.9, 8.2, 8.5], FOOT = 4.3, HUB = 8.3; // lobes: south, east, north, west
const lobes = [[FEET[0], FEET[1], 1.6], [FEET[1], FEET[2], 1.2], [FEET[2], FEET[3], .6], [FEET[3] - 2 * PI, FEET[0], 1.2]];
const reach = a => { const s = sin(a), c = cos(a); let r = 14; for (let i = 0; i < OUT.length; i++) { const p = OUT[i], q = OUT[(i + 1) % OUT.length], ax = p[0] - C[0], az = p[1] - C[1], bx = q[0] - p[0], bz = q[1] - p[1], d = s * bz - c * bx; if (abs(d) < 1e-6) continue; const t = (ax * bz - az * bx) / d, u = (ax * c - az * s) / d; if (t > 0 && u >= -.001 && u <= 1.001) r = t; } return r; };
const shellAt = (l, u, t) => { const [a0, a1, ex] = lobes[l], a = mix(a0, a1, u), v = 1 - (2 * u - 1) ** 2, r = (reach(a) + ex * v) * t, e = FOOT + (CROWN[l] - FOOT) * v; return [sin(a) * r, HUB + (e - HUB) * t ** 1.75, cos(a) * r]; };
function shell(g, y, fine) {
  const n = fine ? 18 : 8, m = fine ? 9 : 3, th = .2; g.at(C[0], y, C[1]);
  for (let l = 0; l < 4; l++) for (const low of [0, 1]) {
    if (low && !fine) g.mat(S.plain).col(0x77746c); else low ? g.mat(S.plaster, 0, .5).col(0xc6c2b6) : g.mat(S.concrete, 0, .10).col(0x9d9a90); const id = [];
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n, t = max(.001, j / m), p = shellAt(l, u, t), a = shellAt(l, min(1, u + .02), t), b = shellAt(l, max(0, u - .02), t), c = shellAt(l, u, min(1, t + .02)), d = shellAt(l, u, max(.001, t - .02)); const e = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], f = [c[0] - d[0], c[1] - d[1], c[2] - d[2]]; let N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const q = (hypot(...N) || 1) * (N[1] < 0 ? -1 : 1) * (low ? -1 : 1); if (j === 0) N = [0, low ? -1 : 1, 0]; else N = N.map(v => v / q);
      id.push(g.v(p[0], p[1] + (low ? 0 : th), p[2], ...N, p[0], p[2], low ? .62 : .92 + .12 * vn(p[0] * .5, p[2] * .5))); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = j * (n + 1) + i, a = id[k], b = id[k + 1], c = id[k + n + 2], d = id[k + n + 1]; low ? (g.tri(a, b, c), g.tri(a, c, d)) : (g.tri(a, c, b), g.tri(a, d, c)); }
    if (!low) { g.mat(S.concrete, 0, .25).col(0xb8b4a8); for (let i = 0; i < n; i++) { const a = shellAt(l, i / n, 1), b = shellAt(l, (i + 1) / n, 1), c = shellAt(l, i / n, .985), d = shellAt(l, (i + 1) / n, .985); g.poly([[a[0], a[1] - .12, a[2]], [b[0], b[1] - .12, b[2]], [b[0], b[1] + th, b[2]], [a[0], a[1] + th, a[2]]]); g.poly([[c[0], c[1] - .12, c[2]], [d[0], d[1] - .12, d[2]], [b[0], b[1] - .12, b[2]], [a[0], a[1] - .12, a[2]]].reverse(), .6); } }
  }
  // feet: a fin under every valley
  for (let l = 0; l < 4; l++) { const a = lobes[l][0], r = reach(a), yaw = a, w = 1.15; g.mat(S.concrete, 0, .35).col(0xa39f94); g.at(C[0], y, C[1], yaw); const P = [[r * .70, -1.2], [r * 1.0, -1.2], [r * 1.0, FOOT + .05], [r * .7, HUB + (FOOT - HUB) * .7 ** 1.75 + .05]]; for (const s of [1, -1]) { const q = P.map(p => [s * w / 2, p[1], p[0]]); g.poly(s > 0 ? q.reverse() : q, [1, 1, .7, .7]); } const face = (p, q) => g.poly([[-w / 2, p[1], p[0]], [w / 2, p[1], p[0]], [w / 2, q[1], q[0]], [-w / 2, q[1], q[0]]]); face(P[1], P[2]); g.poly([[w / 2, P[0][1], P[0][0]], [-w / 2, P[0][1], P[0][0]], [-w / 2, P[3][1], P[3][0]], [w / 2, P[3][1], P[3][0]]]); }
  // glass under the vaults, set back from the edge
  const G = .86, pts = l => { const k = fine ? 10 : 5, o = []; for (let i = 0; i <= k; i++) { const u = .055 + .89 * i / k; o.push(shellAt(l, u, G)); } return o; };
  for (let l = 0; l < 4; l++) { const P = pts(l), back = l === 2; g.at(C[0], y, C[1]);
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if (back) g.mat(S.plaster).col(0xb9b5aa); else g.mat(S.glass, .6).col(0x26343a); g.poly([[a[0], -.6, a[2]], [b[0], -.6, b[2]], [b[0], b[1], b[2]], [a[0], a[1], a[2]]]); }
    if (fine && !back) { for (let i = 0; i < P.length; i++) { const p = P[i], q = P[min(P.length - 1, i + 1)], o = P[max(0, i - 1)], yaw = atan2(-(q[2] - o[2]), q[0] - o[0]); g.at(C[0] + p[0], y, C[1] + p[2], yaw); g.mat(S.enamel).col(0x5d6468); g.box(0, -.4, .06, .11, p[1] + .4, .14); if (i < P.length - 1) { const L = hypot(q[0] - p[0], q[2] - p[2]), w = atan2(-(q[2] - p[2]), q[0] - p[0]); g.at(C[0] + (p[0] + q[0]) / 2, y, C[1] + (p[2] + q[2]) / 2, w); for (const h of [1.35, 2.9, 4.5, 6.1, 7.7]) if (h < min(p[1], q[1])) g.box(0, h, .06, L, .08, .1); g.mat(S.tuff).col(0x8f8a80); g.box(0, -.8, .1, L, 1.25, .3); } } } }
  // the way in: a white frame round four doors, a dark blue strip, the red M over it
  const f = shellAt(0, .5, G), fa = mix(lobes[0][0], lobes[0][1], .5); g.at(C[0] + f[0], y, C[1] + f[2], fa); g.mat(S.enamel, 0, .5).col(0xe3e5e4); for (const s of [-1, 1]) g.box(s * 3.35, -.4, .7, .4, 3.7, 1.5); g.box(0, 2.95, .7, 7.1, .4, 1.6); g.mat(S.enamel, 0, .6).col(0x24356e); g.box(0, 3.35, .7, 7.1, .55, 1.3); g.mat(S.glass, 1).col(0x3c3629); g.poly([[-3.2, 0, .5], [3.2, 0, .5], [3.2, 2.95, .5], [-3.2, 2.95, .5]]); if (fine) { g.mat(S.enamel).col(0x9aa0a2); for (let i = -4; i <= 4; i++) g.box(i * .78, 0, .56, .07, 2.95, .1); g.box(0, 2.2, .56, 6.3, .07, .1); }
  em(g, 0, 4.15, .95, 2.1);
  if (fine) for (let i = 0; i < 3; i++) { g.at(C[0] + f[0], y, C[1] + f[2], fa); g.mat(S.tuff).col(0x9d978c); g.box(0, -.5 - .13 * i, 1.6 + .35 * i, 8 + i * .5, .5, 1.8 + .7 * i); }
  g.at(0, 0, 0);
}
// The red M of the metro, h tall, standing at (x, y, z) in the frame that is set
function em(g, x, y, z, h) { g.mat(S.enamel, 0, 2.2).col(0xd0141c); const w = h * .62, t = h * .23, d = .16; for (const s of [-1, 1]) for (const q of [[[w, 0], [w + t, 0], [w * .62 + t * .5, h], [w * .62 - t * .5, h]], [[-t * .5, h * .12], [t * .5, h * .12], [w * .62 + t * .5, h], [w * .62 - t * .5, h]]]) { const P = q.map(p => [x + s * p[0], y + p[1], z + d]), Q = s > 0 ? P : P.reverse(); g.poly(Q); for (let i = 0; i < 4; i++) { const a = Q[i], b = Q[(i + 1) % 4]; g.poly([[a[0], a[1], z], [b[0], b[1], z], b, a], .6); } } }

// ---------- small things ----------
export function disc(g, x, z, h, fine) { const y = W.h(x, z); g.at(x, y, z); g.mat(S.enamel).col(0x24272a); g.lathe([[.13, -.3], [.13, .5], [.085, .6], [.07, h]], fine ? 8 : 4); g.lathe([[.1, h - .1], [.75, h + .02], [.8, h + .1], [.1, h + .22], [0, h + .22]], fine ? 18 : 8); g.mat(S.enamel, 0, 5).col(0xf3e6c8); const n = fine ? 14 : 6, P = []; for (let i = n - 1; i >= 0; i--) { const a = i / n * 2 * PI; P.push([sin(a) * .7, h - .01, -cos(a) * .7]); } g.poly(P); }
function kiosk(g, x, z, a, w, d, h, wall, top, fine) { g.at(x, W.h(x, z), z, a); g.mat(S.enamel).col(wall); g.box(0, -.4, 0, w, .95, d); g.mat(S.glass, .9).col(0x39434a); g.box(0, .55, 0, w - .06, h - 1.4, d - .06); g.mat(S.enamel, 0, .9).col(top); g.box(0, h - .85, 0, w + .3, 1.05, d + .3); g.mat(S.tin).col(0x8b9094); g.box(0, h + .2, 0, w, .05, d); if (fine) { g.mat(S.enamel).col(0xd8dcdd); for (const s of [-1, 1]) for (const t of [-1, 0, 1]) g.box(t * (w / 2 - .05), .5, s * (d / 2), .07, h - 1.3, .07); for (const t of [-1, 1]) g.box(t * w / 2, .5, 0, .07, h - 1.3, .07); const L = [0xd9b23a, 0xb8432f, 0x3e7a4f, 0xe8e2d2, 0x456d9c]; for (let i = 0; i < 16; i++) { g.mat(S.enamel, 0, .4).col(L[i % 5]); g.box(-w / 2 + .3 + (i % 8) * (w - .5) / 8, .7 + (i > 7 ? .75 : 0), d / 2 - .01, .22, .32 + .2 * vn(i, 3), .05); } } }
const benchAt = (g, x, z, a) => { g.at(x, W.h(x, z), z, a); g.mat(S.tuff).col(0x8d887d); for (const s of [-.75, .75]) g.box(s, -.1, 0, .16, .5, .46); g.mat(S.wood, 0, 0, false).col(0x7a5234); for (let i = 0; i < 4; i++) g.box(0, .42, -.2 + i * .13, 1.9, .05, .1); for (let i = 0; i < 2; i++) g.box(0, .62 + i * .16, -.26, 1.9, .1, .04); };
const table = (g, x, z, a, hue) => { g.at(x, W.h(x, z), z, a); g.mat(S.enamel).col(0x5e6366); for (const s of [-1.1, 1.1]) for (const t of [-.4, .4]) g.box(s, 0, t, .05, .8, .05); g.mat(S.wood, 0, 0, false).col(0x8a6a48); g.box(0, .8, 0, 2.4, .05, .95); for (let i = 0; i < 14; i++) { g.mat(S.plain).col([0xc9552e, 0xd9b13a, 0x7d2a2a, 0x5f8a3c, 0xe3d9c0, 0x8d6b3a][floor(vn(i * 7, x) * 5.99)]); g.box(-1 + (i % 7) * .33, .85, i > 6 ? .22 : -.2, .27, .12 + .12 * vn(i, z), .34); } g.mat(S.enamel).col(0xb9bdc0); g.box(0, 0, 0, .05, 2.5, .05); g.mat(S.plain).col(hue); g.lathe([[1.7, 2.2], [.9, 2.5], [.03, 2.75]], 8, { flat: 1 }); };
const heap = (g, x, z, r, h, c) => { g.at(x, W.h(x, z) - .1, z, x); g.mat(S.rough).col(c); g.lathe([[r, 0, .7], [r * .72, h * .45, .9], [r * .3, h * .86], [.02, h]], 13, { wob: r * .5 }); };
// A container used as a site hut; a stack of slabs; a mast with floodlights
const hut = (g, x, z, a, c, fine) => { g.at(x, W.h(x, z), z, a); g.mat(S.enamel).col(c); g.box(0, .1, 0, 6, 2.5, 2.4); g.mat(S.enamel).col(0xcfd2d2); g.box(0, 2.6, 0, 6.1, .12, 2.5); if (fine) { g.mat(S.enamel).col(c, .82); for (let i = 0; i < 20; i++) g.box(-2.9 + i * .305, .15, 1.21, .1, 2.4, .05); g.mat(S.glass, .7).col(0x2a3338); g.box(-1.4, 1.1, 1.22, 1.1, .9, .08); g.mat(S.enamel).col(0xb9bcbc); g.box(1.3, .15, 1.22, .9, 2, .08); } };
const MASTS = [[2968, 800], [3040, 818], [3122, 852], [3060, 900], [2975, 878], [3188, 846], [3158, 862]];
const mast = (g, x, z) => { const y = W.h(x, z); g.at(x, y, z, x); g.mat(S.enamel).col(0x74797b); g.lathe([[.2, -.5], [.13, 6], [.09, 12.5]], 6); g.box(0, 12.3, 0, 2.4, .1, .12); for (const s of [-.8, 0, .8]) { g.mat(S.enamel).col(0x33373a); g.box(s, 12.4, .1, .5, .42, .16); g.mat(S.enamel, 0, 5).col(0xfff0d0); g.box(s, 12.45, .19, .42, .32, .02); } };

// ---------- the corner site: a frame going up behind sheets of tin, and its crane ----------
const SITE = [3168, 843, -.02], GRID = [6, 5.6, 3, 4]; // bays along x, step, bays along z, floors that stand
function site(g, fine) {
  const [cx, cz, a] = SITE, [nx, st, nz, fl] = GRID, y0 = W.h(cx, cz) - .3, X = nx * st, Z = nz * 6; g.at(cx, y0, cz, a); const con = k => g.mat(S.concrete, 0, .05).col(0xa7a49a, k);
  con(.9); g.box(0, -2, 0, X + 3, 2.35, Z + 3);
  for (let f = 0; f < fl; f++) { const h = .35 + f * 3.3, part = f === fl - 1 ? 2 : 0; for (let i = 0; i <= nx - part; i++) for (let j = 0; j <= nz; j++) { con(.95 + .1 * vn(i + f, j)); g.box(-X / 2 + i * st, h, -Z / 2 + j * 6, .5, 3.08, .5); if (fine && f === fl - 1) { g.mat(S.enamel).col(0x6a3c26); for (const s of [-.15, .15]) for (const t of [-.15, .15]) g.box(-X / 2 + i * st + s, h + 3, -Z / 2 + j * 6 + t, .03, 1.5, .03); } } con(1.04); if (f < fl - 1) g.box(0, h + 3.05, 0, X + 1.4, .24, Z + 1.4); else g.box(-st, h + 3.05, 0, X - 2 * st + 1.4, .24, Z + 1.4); con(.9); g.box(st * .5, h, 0, st, 3.08, .25); g.box(0, h, 1.5, .25, 3.08, 3);
    if (fine) { g.mat(S.enamel).col(0xc9a23a); const e = h + 3.3; if (f < fl - 1) for (const s of [-1, 1]) g.box(0, e + 1, s * (Z / 2 + .6), X + 1.2, .06, .05); if (f < 2) { g.mat(S.brick).col(0xb06a4e); for (let i = 0; i < nx; i++) if (vn(i * 5, f) > .4) g.box(-X / 2 + (i + .5) * st, h, Z / 2, st - .5, 2.2 + .85 * vn(i, 7), .2); } } }
  if (fine) { g.mat(S.wood, 0, 0, false).col(0xb08a4c); for (let i = 0; i < 26; i++) g.box(-X / 2 + 2 + vn(i, 1) * (X - 3), .35 + 2 * 3.3 + 3.29 - 3.3, -Z / 2 + 1 + vn(3, i) * (Z - 2), 2.4, .06, .22, 1, i); }
  // crane: mast, jib and counter jib as open girders
  const m = (x, y, z, w, h, d, r) => { g.mat(S.enamel).col(0xd7a11d); g.box(x, y, z, w, h, d, 1, r); }; g.at(cx + X / 2 + 5, y0, cz + 2, .7); con(.8); g.box(0, -.6, 0, 4.2, 1.2, 4.2); const H = 34;
  for (const s of [-.75, .75]) for (const t of [-.75, .75]) m(s, .5, t, .16, H, .16); if (fine) for (let y = 1; y < H; y += 1.7) for (const s of [-.75, .75]) { m(0, y, s, 1.5, .08, .08); m(s, y, 0, .08, .08, 1.5); g.poly([[-.75, y, s], [-.65, y, s], [.75, y + 1.6, s], [.65, y + 1.6, s]]); g.poly([[-.75, y, s], [-.65, y, s], [.75, y + 1.6, s], [.65, y + 1.6, s]].reverse()); } else m(0, 1, 0, .5, H - 1, .5);
  for (const s of [-.6, .6]) m(13, H + .5, s, 40, .13, .13); m(13, H + 1.8, 0, 38, .12, .12); if (fine) for (let x = -6; x < 32; x += 1.6) for (const s of [-1, 1]) { g.poly([[x, H + .55, s * .6], [x + .1, H + .55, s * .6], [x + .85, H + 1.8, 0], [x + .75, H + 1.8, 0]]); g.poly([[x, H + .55, s * .6], [x + .1, H + .55, s * .6], [x + .85, H + 1.8, 0], [x + .75, H + 1.8, 0]].reverse()); } m(0, H + .5, 0, 1.2, 6, .3); g.mat(S.concrete).col(0x8b8880); g.box(-6, H - 1.4, 0, 2.2, 2.2, 1.4); g.mat(S.glass, .9).col(0x38424a); g.box(1.1, H - 1.1, .9, 1.3, 1.6, 1.2); g.mat(S.enamel).col(0x34383a); g.box(18, H - 14, 0, .05, 14.5, .05); g.box(18, H - 14.4, 0, .4, .5, .3); g.mat(S.enamel, 0, 6).col(0xff2a18); g.box(0, H + 6.5, 0, .3, .3, .3); g.box(32.8, H + 1.9, 0, .25, .25, .25);
  g.at(0, 0, 0);
}
function hoarding(g, P, fine) { for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], L = hypot(bx - ax, bz - az), n = ceil(L / 3), yaw = atan2(-(bz - az), bx - ax); for (let k = 0; k < n; k++) { const f = (k + .5) / n, x = mix(ax, bx, f), z = mix(az, bz, f), y = W.h(x, z); g.at(x, y, z, yaw); g.mat(S.tin).col(k % 7 === 3 ? 0x4d5f6b : 0x3a4147, .9 + .25 * vn(k, i)); g.box(0, -.4, 0, L / n + .02, 2.75, .05); if (fine) { for (let q = 0; q < 10; q++) g.box((q + .5) * L / n / 10 - L / n / 2, -.4, .035, .1, 2.72, .05); g.mat(S.enamel).col(0x6b4a32); g.box(-L / n / 2, -.4, -.12, .09, 3, .09); } } } }

// ---------- the depot: halls gone, their floors, rails and rubble left ----------
function depot(g, fine) {
  for (const [x0, z0, x1, z1] of HALLS) { const nx = ceil((x1 - x0) / 7.4), nz = ceil((z1 - z0) / 7.4), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (vn(i * 3 + x0, j * 5) < .2) continue; const x = x0 + (i + .5) * dx, z = z0 + (j + .5) * dz, h = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([s, t]) => [x + s * dx / 2 * .985, W.h(x + s * dx / 2, z + t * dz / 2) + .12, z + t * dz / 2 * .985]); g.at(0, 0, 0); g.mat(S.concrete).col(0x9c988c, .85 + .3 * vn(i * 7, j * 3 + x0)); g.poly(h); for (let k = 0; k < 4; k++) { const a = h[k], b = h[(k + 1) % 4]; g.poly([[a[0], a[1] - .6, a[2]], [b[0], b[1] - .6, b[2]], b, a], .7); } }
    for (let i = 0; i <= nx; i++) for (const j of [0, nz]) { const x = x0 + i * dx, z = z0 + j * dz, h = .5 + 3.6 * max(0, vn(i * 9, j + z0) - .45); g.at(x, W.h(x, z), z); g.mat(S.concrete).col(0x8d897d); g.box(0, -.4, 0, .45, .5 + h, .45); if (fine && h > 1) { g.mat(S.enamel).col(0x6a3c26); g.box(.1, h, .1, .03, .7, .03); g.box(-.12, h, -.08, .03, .5, .03); } } }
  // tracks fanning out from the gate
  g.at(0, 0, 0); g.mat(S.enamel).col(0x5e4a3c); for (let k = 0; k < 6; k++) for (const o of [-.76, .76]) { let p = null; const ln = t => { const x = mix(3132, 2966, t), z = 806 + (mix(0, 1, min(1, t * 2.2)) ** 1.4) * (k * 5.2 + 3) - t * 24 + o; return [x, W.h(x, z) + .035, z]; }; for (let i = 0; i <= (fine ? 34 : 10); i++) { const q = ln(i / (fine ? 34 : 10)); if (p) g.poly([[p[0], p[1], p[2] + .05], [p[0], p[1], p[2] - .05], [q[0], q[1], q[2] - .05], [q[0], q[1], q[2] + .05]].reverse()); p = q; } }
  for (const [x, z, r, h, c] of [[3118, 893, 7, 3.1, 0x9b8b76], [3104, 899, 5.5, 2.3, 0x8d8474], [3075, 902, 6, 2.4, 0xa08d74], [2992, 884, 5, 1.8, 0x968f82], [3050, 843, 3.4, 1.3, 0x8b8478], [2958, 842, 4, 1.6, 0x9a7f66], [3142, 860, 3, 1.4, 0xb09772]]) heap(g, x, z, r, h, c);
  for (const [x, z, a, c] of [[3127, 813, 1.4, 0x3f6a8c], [3126.5, 822, 1.4, 0xc7c9c4], [3126, 831, 1.45, 0x9a4a34], [3143, 852, 1.55, 0xc7c9c4], [2970, 772, .15, 0x47674c]]) hut(g, x, z, a, c, fine);
  g.mat(S.concrete).col(0xa09c90); for (const [x, z, a] of [[3095, 815, .2], [3089, 814, .2], [3022, 797, .3], [2985, 812, 1.2]]) { g.at(x, W.h(x, z), z, a); for (let i = 0; i < 5; i++) g.box((i % 2) * .12, i * .3, 0, 5.8, .24, 1.4); }
  // gate to the avenue
  g.at(3143, W.h(3143, 800), 800, PI / 2 + 1.2); g.mat(S.tin).col(0x46606e); for (const s of [-1, 1]) g.box(s * 1.9, .1, 0, 3.7, 2.3, .07); g.mat(S.concrete).col(0x99958a); for (const s of [-1, 1]) g.box(s * 4, -.4, 0, .5, 3.2, .5);
  g.at(0, 0, 0);
}

// ---------- names on boards ----------
let ink; function letters() { if (ink) return ink; const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#24356e'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#9c5732'; g.fillRect(0, 64, 512, 64); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '700 44px "Noto Sans Georgian","DejaVu Sans",sans-serif'; g.fillText('მეტრო  ისანი', 256, 33); g.fillText('ავლაბარი', 256, 97); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; ink = new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0, roughness: .4 }); ink.onBeforeRender = () => { ink.emissiveIntensity = .9 * shared.uNight.value; }; return ink; }
function board(n, x, y, z, a, w, h, i) { const g = new T.PlaneGeometry(w, h), u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setY(k, (i ? 0 : .5) + u.getY(k) * .5); const m = new T.Mesh(g, letters()); m.position.set(x, y, z); m.rotation.y = a; m.updateMatrix(); m.matrixAutoUpdate = false; n.add(m); }

// ---------- setting it up ----------
export function build(ctx) {
  const { group, tex, solids, place } = ctx, mat = stone(tex); watch(group); LAMPS.forEach((p, i) => LAMPS[i] = off(p)); const KI = off([3283.6, 773], 1.7); const LX = (x, z, r = 9) => { if (W.edges) spot(x, z, r); };
  { // the station
    const y = W.h(3277, 768) + .12, g = new Geo(); shell(g, y, false); const far = g.mesh(mat); group.add(far); const f = shellAt(0, .5, .86), fa = mix(lobes[0][0], lobes[0][1], .5);
    piece({ x: C[0], z: C[1], y: y + 4, r: 16, see: 230, group, far, make: function* (n) { const g = new Geo(); shell(g, y, true); yield;
      kiosk(g, 3290.4, 772.9, -.05, 4.2, 3, 3.2, 0xbfc6c8, 0x9ccad6, true); g.at(KI[0], W.h(...KI), KI[1], .1); g.mat(S.enamel).col(0x3b4043); g.box(0, -.3, 0, 2.6, 3.5, 2.2); g.mat(S.enamel, 0, 2.2).col(0xb23a63); g.box(0, 1.2, 1.1, 1.8, 1.3, .06); g.mat(S.enamel, 0, 2.2).col(0xe5e2ea); g.box(-.3, 1.5, 1.14, .8, .5, .03);
      for (const [x, z, a, h] of [[3262, 773.5, .1, 0xb54038], [3258.5, 768.5, .8, 0x3f6e9a], [3300.5, 771.5, -.2, 0xd8cfb4], [3246, 770.5, .1, 0x4f7f55]]) table(g, x, z, a, h); yield;
      for (const [x, z, a] of [[3209, 746.5, 0], [3222, 747.5, 0], [3239, 748, 0], [3230.3, 756, 1.6], [3253.6, 748, 1.4], [3254, 756, 1.4], [3180, 745.5, 0], [3202, 754, -1.5]]) benchAt(g, x, z, a);
      g.at(3244.5, W.h(3244.5, 748.4), 748.4, 0); g.mat(S.tuff).col(0x7d6a60); g.box(0, -.3, 0, 1.3, .7, 1.3); g.box(0, .4, 0, .8, 1.7, .8); g.mat(S.enamel).col(0x5a4a38); g.lathe([[.18, 2.1], [.42, 2.2], [.4, 2.45], [.16, 2.62], [.14, 2.72], [.2, 2.85], [.21, 3.02], [.12, 3.2], [0, 3.24]], 14); // the bust in the garden
      for (const [x, z] of LAMPS) disc(g, x, z, 5.2, true); for (let i = 0; i < 9; i++) { const x = 3262 + i * 4.4, z = 776.3 + i * .06; g.at(x, W.h(x, z), z); g.mat(S.concrete).col(0x5a5a58); g.lathe([[.24, -.1], [.27, .18], [.16, .4], [0, .46]], 10); }
      n.add(g.mesh(mat)); board(n, C[0] + f[0] + sin(fa) * 1.37, y + 3.62, C[1] + f[2] + cos(fa) * 1.37, fa, 4.4, .5, 0); } });
    const ring = OUT.map(p => [mix(C[0], p[0], .87), mix(C[1], p[1], .87)]); fence(solids, [...ring, ring[0]], .3); solids.push([3290.4, 772.9, 2.2], [...KI, 1.6]); for (const p of LAMPS) { LX(...p, 10); solids.push([...p, .2]); } LX(3277, 771, 16); LX(3262, 772, 8); LX(3291, 775, 8); place('isani', ...C, y);
  }
  { // the plots: far and near are the same places with and without their small parts
    const g = new Geo(); depot(g, false); for (const p of MASTS) mast(g, ...p); const far = g.mesh(mat); group.add(far); far.castShadow = false;
    piece({ x: 3035, z: 840, y: W.h(3035, 840), r: 100, see: 160, group, far, make: function* (n) { const g = new Geo(); depot(g, true); yield; for (const p of MASTS) mast(g, ...p); n.add(g.mesh(mat)); } });
    const h = new Geo(); site(h, false); hoarding(h, HOARD, false); const f2 = h.mesh(mat); group.add(f2);
    piece({ x: 3170, z: 843, y: W.h(3170, 843) + 6, r: 30, see: 230, group, far: f2, make: function* (n) { const g = new Geo(); site(g, true); yield; hoarding(g, HOARD, true); n.add(g.mesh(mat)); } });
    fence(solids, HOARD, .4); fence(solids, [[3146, 802], [3140, 798]], .5); for (const p of MASTS) { LX(...p, 26); solids.push([...p, .3]); } for (const [x, z] of [[3165, 812], [3188, 813], [3200, 838], [3060, 728], [3095, 735], [3130, 742]]) LX(x, z, 13); for (const [x0, z0, x1, z1] of HALLS) for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) solids.push([x, z, .5]);
  }

}
const LAMPS = [[3254, 744], [3253, 764], [3231, 748], [3209.5, 748], [3181, 747], [3269, 774.5], [3299, 773]];
export const update = () => { };          // narikala.js runs the workshop's near parts
export const lab = o => { early(); return bench({ build }, o, o.p.box || [3040, 690, 3330, 890]); };
