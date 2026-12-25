// University Street: Tbilisi Arena, the Olympic Palace and the building ground across the road; further down the row of car houses:
// Mercedes-Benz, Volvo with Tegeta Motors, Toyota Center Tegeta. Plans: OpenStreetMap (ODbL). Notes and what is guessed: notes/w11arena.md
import { W } from '../world.js';
import { shared } from '../sky.js';
import { spot } from '../glow.js';
import { wall as stopWall } from '../solids.js';
import { Spot, cleared, lawn, level, lamp, rnd } from './stadium.js';
import { fell } from './oldchurches.js';
import { sign } from './iveria.js';
import * as T from '../../lib/three.module.js';

const { hypot, min, max, round, atan2, PI, abs, sin, cos } = Math;
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const len = (a, b) => hypot(b[0] - a[0], b[1] - a[1]), lay = (k, P) => { const n = W.ground.length; lawn(P); W.ground[n].k = k; };
const area = P => { let a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a / 2; };
const off = (P, d) => { let x = 1e9; const n = P.length, sg = area(P) > 0 ? 1 : -1; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = len(a, b), t = min(1, max(0, ((d[0] - a[0]) * (b[0] - a[0]) + (d[1] - a[1]) * (b[1] - a[1])) / l / l)); x = min(x, hypot(d[0] - a[0] - (b[0] - a[0]) * t, d[1] - a[1] - (b[1] - a[1]) * t)); } return inside(P, ...d) ? 0 : x; };
const soft = t => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };
// draws on the wall a → b: x along it from its middle, z outwards
const side = (k, a, b, sg, f) => { const l = len(a, b), nx = (b[1] - a[1]) / l * sg, nz = -(b[0] - a[0]) / l * sg; k.push((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, atan2(nx, nz)); f(l); k.pop(); };
const wallOf = (P, i) => { const a = P[i], b = P[(i + 1) % P.length], l = len(a, b), sg = area(P) > 0 ? 1 : -1, nx = (b[1] - a[1]) / l * sg, nz = -(b[0] - a[0]) / l * sg; return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, a: atan2(nx, nz), nx, nz, ux: nz, uz: -nx, l }; };
const at = (w, u, v) => [w.x + w.ux * u + w.nx * v, w.z + w.uz * u + w.nz * v];
const ground = (o, a, b) => { let m = 1e9, M = -1e9; for (const t of [.02, .35, .65, .98]) { const h = W.h(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) - o.y; m = min(m, h); M = max(M, h); } return [m, M]; };

// ================================================================ plans
const ARENA = [[-6258.8, -2712.1], [-6246.2, -2697.8], [-6176.9, -2698.5], [-6164.6, -2712.8], [-6165.6, -2761.6], [-6181.4, -2776], [-6242.9, -2775], [-6258.8, -2761.2]];
const HALL = [[-6086.8, -2704.7], [-6013.2, -2731.3], [-6035.4, -2792.3], [-6110.4, -2765.2]], WING = [[-6110.4, -2765.2], [-6119.3, -2789.7], [-6164.2, -2773.5], [-6148.8, -2731], [-6102.4, -2747.7]];
const MERC = [[-5507, -2708.3], [-5514.3, -2735.4], [-5575.8, -2718.9], [-5571.4, -2704.1], [-5586.1, -2699.7], [-5566.3, -2627.5], [-5554.6, -2624.7], [-5517.7, -2634.9], [-5535.4, -2700.5]];
const VOLV = [[-5457.3, -2726.6], [-5485.4, -2722.3], [-5476.7, -2665.9], [-5474.7, -2666.3], [-5469.2, -2630.8], [-5437.1, -2635.8], [-5444.8, -2685.5], [-5450.9, -2684.6]];
const TOYO = [[-5415.9, -2739.7], [-5378.7, -2745.4], [-5366.9, -2665], [-5408.8, -2658.6], [-5413.4, -2688], [-5419.5, -2687.1], [-5424.8, -2723.8], [-5413.7, -2725.5]];
const MF = MERC.slice(0, 4), SITE = [[-6345.2, -2662.4], [-6093, -2672.7], [-6070.4, -2672], [-6068.8, -2669.7], [-6050.7, -2624.3], [-6106, -2618], [-6298, -2615], [-6315.9, -2618.4], [-6336.7, -2636.3], [-6342.9, -2645.1]];
const FRONT = [[-6262, -2697], [-6163, -2697.4], [-6153, -2705], [-6161, -2714], [-6164, -2712], [-6176.9, -2698.5], [-6246.2, -2697.8], [-6258.8, -2712.1], [-6262, -2709]];
const YM = 480.2, YV = 479.1, YT = 477.75, YA = 528.2, YP = 523.1;

export const ids = ['w11arena'];
export const clear = cleared([], () => {
  const B = W.b, mine = [ARENA, HALL, WING, MERC, VOLV, TOYO]; for (let i = 0; i < B.n; i++) { const x = B.x[i], z = B.z[i]; if (z > -2800 && z < -2620 && x > -6260 && x < -5360 && (x < -6010 || x > -5590) && mine.some(P => inside(P, x, z)) || hypot(x + 5479.7, z + 2742) < 2) B.kind[i] = 8; }     // the last one: a hut before Volvo that the map no longer has
  // showrooms stand on level ground, 10 m of slope round them
  level(-5470, -2690, 135, (x, z, h) => { for (const [P, y] of [[MF, YM], [VOLV, YV]]) { const d = off(P, [x, z]); if (d < 13) h += (y - h) * (1 - soft((d - 4) / 9)); } return h; });
  const fs = W.fenceSkip; W.fenceSkip = P => { let n = 0, m = P.length / 2; for (let i = 0; i < P.length; i += 2) if (P[i] > -6348 && P[i] < -6064 && P[i + 1] > -2676 && P[i + 1] < -2612) n++; if (n > m / 2) return true;
    // no wall between the showrooms and the street: pieces that run along the front, not the ones between the plots
    n = 0; for (let i = 0; i < P.length; i += 2) if (P[i] > -5600 && P[i] < -5350 && P[i + 1] - (-2745 - .165 * (P[i] + 5541)) < 9 && P[i + 1] - (-2745 - .165 * (P[i] + 5541)) > -4) n++; return n > m * .7 || !!fs?.(P); };
  lay(3, FRONT); const bare = (x, z) => mine.some(P => inside(P, x, z)) || inside(FRONT, x, z) || abs(z + 2671.5) < 2.4 && x > -6346 && x < -6068 || CABIN.some(c => hypot(c[0] - x, c[1] - z) < 6) || hypot(CRANE[0] - x, CRANE[1] - z) < 5;
  fell(bare, [[-6210, -2735, 70], [-6090, -2750, 80], [-6210, -2650, 150], [-5480, -2690, 130]]); const t = W.treeless; W.treeless = (x, z) => z > -2800 && z < -2600 && x > -6350 && x < -5360 && bare(x, z) || !!t?.(x, z);
  // new cars: inside the open glass fronts, in the yards and on the forecourts
  const L = W.lots ||= [], put = (w, u, v, a, s, k) => { const [x, z] = at(w, u, v); L.push({ x, z, a: w.a + a, s, k }); };
  { const w = wallOf(MERC, 1); for (let i = 0; i < 9; i++) put(w, -25 + i * 6.2, -4.4, .5, 1101 + i, i % 3 === 1 ? 7 : 2); } { const w = wallOf(VOLV, 0); for (let i = 0; i < 4; i++) put(w, -9 + i * 6, -4.4, .45, 1131 + i, i % 2 ? 7 : 4); for (let i = 0; i < 7; i++) put(w, -9.6 + i * 3.1, 4.7, PI, 1141 + i, [7, 4, 1, 7, 5, 4, 7][i]); }
  { const w = wallOf(TOYO, 0); for (let i = 0; i < 5; i++) put(w, -13 + i * 6.4, -4.2, .5, 1161 + i, i % 2 ? 7 : 4); } { const w = wallOf(TOYO, 2); for (let i = 0; i < 13; i++) put(w, -18.6 + i * 3.1, 3.9, i % 5 ? PI : 0, 1171 + i, [7, 4, 5, 8, 7, 4][i % 6]); }
  for (let i = 0; i < 13; i++) { const f = i / 13; L.push({ x: -5497.1 + f * 7.6, z: -2674 + f * 42, a: atan2(-.98, .19), s: 1201 + i, k: [2, 7, 2, 4, 11, 2][i % 6] }); }
});

// ================================================================ parts
const G1 = 0xc9cccd, G2 = 0xb3b8ba, G3 = 0x9da3a6, ANTH = 0x33383c, WHITE = 0xe9ebea;
// a hall is lit as a whole at night, not window by window: two seeds that give an even, uncurtained light
const pane = (k, x0, x1, y0, y1, c = 0x5a6e78, z = 0, lit = true) => { k.s(c > 0xffffff ? 'paint' : 'glass', c & 0xffffff, c > 0xffffff ? .12 : 0); k.r = lit ? (rnd() < .3 ? .7425 : .7105) + rnd() * .004 : rnd() * .5; k.q([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1]); };
// a wall of glass, w and h the size of a pane
function glazing(k, l, y0, y1, near, o = {}) {
  const n = max(1, round(l / (near ? o.w || 2.4 : 9))), m = max(1, round((y1 - y0) / (near ? o.h || 2.6 : 5))), X = i => -l / 2 + l * i / n, Y = j => y0 + (y1 - y0) * j / m;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) pane(k, X(i), X(i + 1), Y(j), Y(j + 1), o.tint?.(i, j) ?? 0x5a6e78, 0, j < 2);
  k.s('metal', o.fr ?? 0x4a5257); if (near) { for (let i = 0; i <= n; i++) k.box(X(i) - .05, X(i) + .05, y0, y1, 0, .14, 'bk'); for (let j = 0; j <= m; j++) k.box(-l / 2, l / 2, Y(j) - .045, Y(j) + .045, 0, .1, 'k'); }
}
// metal sheets with open joints between them
function sheets(k, l, y0, y1, near, o = {}) {
  const C = o.c || [G1, G2, G3]; if (!near) { k.s('paint', C[0]).q([-l / 2, y0, 0], [l / 2, y0, 0], [l / 2, y1, 0], [-l / 2, y1, 0], [0, 0, 1]); return; }
  const n = max(1, round(l / (o.w || 3))), m = max(1, round((y1 - y0) / (o.h || 1.5))); k.s('dark', 0x24272a).q([-l / 2, y0, 0], [l / 2, y0, 0], [l / 2, y1, 0], [-l / 2, y1, 0], [0, 0, 1]);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = -l / 2 + l * i / n, y = y0 + (y1 - y0) * j / m; k.s('paint', C[rnd() * C.length | 0]).box(x + .025, x + l / n - .025, y + .02, y + (y1 - y0) / m - .02, .01, .05, 'k'); }
}
const roller = (k, x, y, w, h, near, col = 0xc6cacb) => { k.s('metal', col).box(x - w / 2, x + w / 2, y, y + h, 0, .06, 'k'); if (near) { k.s('dark', 0x5b6063); for (let q = .5; q < h; q += .5) k.box(x - w / 2, x + w / 2, y + q, y + q + .035, .06, .065, 'k'); k.s('metal', ANTH).box(x - w / 2 - .12, x - w / 2, y, y + h, 0, .16, 'k').box(x + w / 2, x + w / 2 + .12, y, y + h, 0, .16, 'k').box(x - w / 2 - .12, x + w / 2 + .12, y + h, y + h + .16, 0, .16, 'k'); k.s('glass', 0x46505a); k.r = rnd(); k.box(x - w * .3, x + w * .3, y + 1.5, y + 1.95, .06, .08, 'k'); } };
// showroom front with nothing in the frames, so that the cars standing in it can be seen; from afar plain panes
function show(k, l, y, h, d, near, o = {}) {
  if (!near) { glazing(k, l, y, y + h, false, o); return; } const s = l / 2;
  k.s('pave', 0xd2d3d1).box(-s, s, y - 1, y + .03, -d, .1); k.s('paint', o.wall ?? 0xdfe2e2, .42).q([-s, y, -d], [s, y, -d], [s, y + h, -d], [-s, y + h, -d], [0, 0, 1]); for (const e of [-1, 1]) k.q([e * s, y, -d], [e * s, y, 0], [e * s, y + h, 0], [e * s, y + h, -d], [-e, 0, 0]); k.s('paint', 0xb9bdbf, .25).q([-s, y + h, -d], [s, y + h, -d], [s, y + h, 0], [-s, y + h, 0], [0, -1, 0]);
  k.s('lamp', 0xfff4e2); k.r = .32; for (let x = -s + 3; x < s - 2; x += 4) k.box(x - 1.1, x + 1.1, y + h - .1, y + h - .04, -d * .55 - .1, -d * .55 + .1, 't');
  const n = round(l / 3.05); k.s('metal', o.fr ?? 0x3a4146); for (let i = 0; i <= n; i++) { const x = -s + l * i / n; k.box(x - .045, x + .045, y, y + h, -.12, .06); } for (const q of [.02, h * .36, h * .68, h - .12]) k.box(-s, s, y + q, y + q + .08, -.1, .05, '');
  k.s('paint', o.desk ?? 0x8b9398); for (const x of [-s * .55, s * .3]) k.box(x - 1.4, x + 1.4, y, y + 1.1, -d + .8, -d + 1.5); k.s('dark', 0x1c2023); for (const x of [-s * .7, s * .05, s * .68]) k.box(x - 1.1, x + 1.1, y + 2.1, y + 3.3, -d + .02, -d + .08, 'k');
}
const units = (k, L, y) => { for (const [x, z, w = 1.6] of L) k.s('tin', 0xb9bcba).box(x - w, x + w, y, y + 1.7, z - 1.1, z + 1.1).s('dark', 0x2b2d2e).box(x - w * .7, x + w * .7, y + .3, y + 1.35, z + 1.1, z + 1.12, 'k'); };
const rim = (k, Q, y, h, c, t = .35, no = -1) => { const sg = area(Q) > 0 ? 1 : -1; for (let i = 0; i < Q.length; i++) if (i !== no) side(k, Q[i], Q[(i + 1) % Q.length], sg, l => k.s('metal', c).box(-l / 2 - t * .6, l / 2 + t * .6, y, y + h, -t, .18, '')); };
const pole = (k, x, y, z, h, i, near) => { k.s('metal', 0xd4d6d4).cyl(x, z, y - .3, y + h, .075, .04, near ? 7 : 4); const F = [0xf2f0ea, 0x2a5fa8, 0xf2f0ea, 0xb5242c, 0xf2f0ea, 0x2f7f55][i % 6], y0 = y + h - 1.75, W0 = [0, .8, 1.6, 2.4], Z = [0, .16, -.1, .12]; for (let j = 0; j < 3; j++) for (const s of [1, -1]) { const q = (a, b, c, d) => k.q([x + .06 + a, b - a * .08, z + c], [x + .06 + d, b - d * .08, z + Z[j + 1]], [x + .06 + d, b - d * .08 + 1.5, z + Z[j + 1]], [x + .06 + a, b - a * .08 + 1.5, z + c], [0, 0, s]); k.s('paint', F); q(W0[j], y0, Z[j], W0[j + 1]); } if (near && i % 2 === 0) { k.s('paint', 0xc8202a); for (const s of [.02, -.02]) k.box(x + 1.08, x + 1.36, y0 - .08, y0 + 1.42, z + s - .03, z + s + .03, '').box(x + .08, x + 2.4, y0 + .5, y0 + .78, z + s + .02, z + s + .07, ''); } };
const mast = (k, x, y, z, a, h, c, band, near) => { k.push(x, y, z, a); k.s('concrete', 0x9b978d).box(-1.1, 1.1, -.8, .25, -.5, .5); k.s('paint', c).box(-.95, .95, .25, h, -.2, .2, 'b'); k.s('paint', band, .35).box(-.97, .97, h - 2.2, h - .15, -.22, .22, 'b'); if (near) k.s('metal', 0xd5d8d8).box(-1, -.92, .25, h + .05, -.24, .24, 'b').box(.92, 1, .25, h + .05, -.24, .24, 'b'); k.pop(); };

// ================================================================ Tbilisi Arena: a dark ring of glass, on it a leaning body of light metal, the way in on the street
const LOW = 5.4, TOPA = 20.4;
function* arena(k, near) {
  const o = this, P = ARENA.map(p => [p[0] - o.x, p[1] - o.z]), n = 8, sg = area(P) > 0 ? 1 : -1, lean = 1 + 2.1 / 46, S = (i, t, y) => { const a = P[i], b = P[(i + 1) % n], q = 1.012 + (lean - 1) * max(0, y - LOW) / (TOPA - LOW), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return [x * q, y, z * q]; };
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], l = len(a, b), [g, G] = ground(o, ARENA[i], ARENA[(i + 1) % n]), out = [(b[1] - a[1]) * sg, 0, -(b[0] - a[0]) * sg], back = i >= 3 && i <= 7;
    side(k, a, b, sg, () => { k.s('concrete', 0x8d8f8d).box(-l / 2, l / 2, g - 1.5, max(0, min(G, 0)) + .02, -.4, .12, 'k'); if (back) { const s = max(1, round(l / 6)); for (let j = 0; j < s; j++) k.s('concrete', 0x9fa19e).pan(-l / 2 + j * l / s, -l / 2 + (j + 1) * l / s, 0, LOW, G > 2.5 ? null : { x: -l / 2 + (j + .5) * l / s, y: max(.3, G + .4), w: 3.4, h: 1.7, d: .25, fill: 'win', fr: 0x4a5257 }); } else glazing(k, l, .05, LOW, near, { w: 1.9, h: 2.7 }); });
    // body: sheets, each row leaning a little further; every third joint a fin
    const c = max(1, round(l / (near ? 2.3 : 12))), R = near ? 6 : 1; for (let j = 0; j < c; j++) for (let r = 0; r < R; r++) { const y0 = LOW + (TOPA - LOW) * r / R, y1 = LOW + (TOPA - LOW) * (r + 1) / R, e = near ? .05 : 0, t0 = (j + e * .5) / c, t1 = (j + 1 - e * .5) / c; k.s('paint', near ? [G1, 0xd8dada, G2, G1, G3][(j * 7 + r * 5 + i * 3 + (rnd() * 2 | 0)) % 5] : 0xc2c6c7).q(S(i, t0, y0 + e), S(i, t1, y0 + e), S(i, t1, y1 - e), S(i, t0, y1 - e), out); }
    if (near) { const f = .985, D = p => [p[0] * f, p[1], p[2] * f]; k.s('dark', 0x2a2d30).q(D(S(i, 0, LOW)), D(S(i, 1, LOW)), D(S(i, 1, TOPA)), D(S(i, 0, TOPA)), out); k.s('metal', 0x7b8286); for (let j = 0; j <= c; j += 3) { const A = S(i, j / c, LOW), B = S(i, j / c, TOPA); k.bar([A[0] * 1.004, A[1], A[2] * 1.004], [B[0] * 1.004, B[1], B[2] * 1.004], .16, 4); } }
    k.s('lamp', 0x9fd0ff); k.r = .3; k.bar(S(i, 0, LOW - .05), S(i, 1, LOW - .05), .16, 3); k.s('metal', 0x6b7276).bar(S(i, 0, TOPA + .2), S(i, 1, TOPA + .2), .75, 4); k.s('dark', 0x4b5053).q(S(i, 0, LOW), S(i, 1, LOW), [b[0], LOW, b[1]], [a[0], LOW, a[1]], [0, -1, 0]); yield;
  }
  // the way in: a tall glass portal in a light frame, doors, steps down to the paving on the falling side, a canopy
  side(k, P[1], P[2], sg, l => { k.push(0, 0, 2.6); const w = 13.5; k.s('paint', WHITE).box(-w - .9, -w, -1, 17.4, -6, .5).box(w, w + .9, -1, 17.4, -6, .5).box(-w - .9, w + .9, 16.5, 17.6, -6, .7, ''); k.push(0, 0, -.25); glazing(k, 2 * w, 3.6, 16.5, near, { w: 2.7, h: 2.6 }); k.s('dark', 0x202427).box(-w, w, 0, 3.6, -.6, -.4, 'k'); const m = near ? 10 : 4; for (let i = 0; i < m; i++) { const x = -w + (i + .5) * 2 * w / m; pane(k, x - w / m + .12, x + w / m - .12, .08, 2.9, 0x8ba0aa, -.38); if (near) k.s('metal', 0xc4c8ca).box(x - .06, x - .02, .9, 1.7, -.36, -.28, 'k').box(x + .02, x + .06, .9, 1.7, -.36, -.28, 'k'); } k.pop(); k.s('metal', 0x7b8286).box(-w - 2, w + 2, 3.7, 4.1, -.3, 3.6, ''); if (near) { k.s('lamp', 0xfff0d8); k.r = .5; for (let x = -12; x <= 12; x += 3) k.box(x - .3, x + .3, 3.66, 3.7, 1.5, 1.8, 't'); } k.pop();
    const d = 6.2; k.s('pave', 0xaaa69c).box(-17, 17, -2.4, .04, 0, d - 1); const w1 = wallOf(ARENA, 1); for (let i = 0; i < 4; i++) { const f = -.16 * (i + 1); k.s('concrete', i & 1 ? 0xb9b5aa : 0xaca89d).box(-17 - .35 * (i + 1), 17 + .35 * (i + 1), -2.4, f, 0, d - 1 + .35 * (i + 1)); } if (near) for (const x of [-15, 15]) k.s('metal', 0xc4c8ca).bar([x, 1, d - 1], [x, .3, d + .6], .06).bar([x, 0, d - 1], [x, 1, d - 1], .06).bar([x, -.6, d + .6], [x, .3, d + .6], .06); });
  yield;
  // roof: a flat edge behind the parapet, then a low hipped crown over the bowl
  const Q = P.map(p => [p[0] * lean, p[1] * lean]), I = P.map(p => [p[0] * .82, p[1] * .82]), J = P.map(p => [p[0] * .3, p[1] * .3]); k.s('bitumen', 0x9b9d9a).plan(Q, TOPA - .9, TOPA - .7, { side: 0 }); for (let i = 0; i < n; i++) { const a = I[i], b = I[(i + 1) % n], c = J[(i + 1) % n], d = J[i]; k.s('metal', 0xaab0b2).q([a[0], TOPA - .7, a[1]], [b[0], TOPA - .7, b[1]], [b[0], TOPA + .9, b[1]], [a[0], TOPA + .9, a[1]], [a[0] + b[0], 0, a[1] + b[1]]); k.s('tin', 0xc3c7c7).q([a[0], TOPA + .9, a[1]], [b[0], TOPA + .9, b[1]], [c[0], TOPA + 4.1, c[1]], [d[0], TOPA + 4.1, d[1]], [0, 1, 0]); if (near) k.s('metal', 0x8d9497).bar([a[0], TOPA + .95, a[1]], [d[0], TOPA + 4.15, d[1]], .22, 4); } k.s('tin', 0xb7bcbc).plan(J, TOPA + 4, TOPA + 4.1, { side: 0 });
  if (near) { units(k, [[-41, -12], [-41, -4], [-41, 5], [41, -10], [41, 0], [-14, -36], [-4, -36], [8, -36], [20, -36]], TOPA - .7); k.s('metal', 0xaab0b2).box(-6, 6, TOPA + 4.1, TOPA + 5.2, -3, 3); }
  yield; for (let i = 0; i < 7; i++) { const x = -6245 + i * 4.4, z = -2689.3; pole(k, x - o.x, W.h(x, z) - o.y, z - o.z, 9, i, near); } yield;
}

// ================================================================ Olympic Palace: glass on the street and on the court under a deep light roof band; clad sides; the small hall lower beside it
function* palace(k, near) {
  const o = this, rel = L => L.map(p => [p[0] - o.x, p[1] - o.z]);
  for (const [R, F, H, open, base] of [[HALL, 11.6, 17.6, [0, 1, 3], 0], [WING, 8.6, 13.2, [2, 3], 3]]) {
    const P = rel(R), n = P.length, sg = area(P) > 0 ? 1 : -1; for (let i = 0; i < n; i++) {
      if (R === WING && i === 4) continue; const a = P[i], b = P[(i + 1) % n], [g, G] = ground(o, R[i], R[(i + 1) % n]), y0 = max(base, R === HALL && i === 0 ? 0 : -9);
      side(k, a, b, sg, l => {
        k.s('ashlar', 0x77797a).box(-l / 2, l / 2, g - 1.5, y0 + .02, -.4, .14, 'k');
        if (open.includes(i)) { const lift = max(0, min(5.6, G - y0)), cut = i === 1 && R === HALL ? l * .55 : l; if (lift > .6) sheets(k, l, y0, y0 + lift, near, { c: [0x7f8689, 0x888f92] }); if (cut < l) { k.push(-l / 2 + (l - cut) / 2, 0, 0); if (k.m) sheets(k, l - cut, y0 + lift, y0 + F - base, near); k.pop(); k.push(l / 2 - cut / 2, 0, 0); glazing(k, cut, y0 + lift, F, near, { w: 2.3, h: 2.9, tint: (p, q) => q % 2 ? 0x53707f : 0x688592 }); k.pop(); } else glazing(k, l, y0 + lift, F, near, { w: 2.3, h: 2.9, tint: (p, q) => q % 2 ? 0x53707f : 0x688592 });
          if (i !== 3 || R === WING) { const c = max(2, round(l / 9)); for (let j = 0; j <= c; j++) { const x = -l / 2 + .6 + (l - 1.2) * j / c; k.s('concrete', 0xe0e0dc).cyl(x, 2, g - 1, F, .38, .38, near ? 14 : 6, false); } } }
        else { sheets(k, l, y0, F, near); if (near) for (let x = -l / 2 + 5; x < l / 2 - 3; x += 7) if (G < 6) { pane(k, x - 1.6, x + 1.6, max(y0 + 5, G + .8), max(y0 + 6.4, G + 2.2), 0x46505a, .07, false); } }
      }); if (i % 2) yield;
    }
    // roof band: three fine steps, lit from below on the open sides
    const m = [P.reduce((s, p) => s + p[0], 0) / n, P.reduce((s, p) => s + p[1], 0) / n], big = P.map(p => { const d = hypot(p[0] - m[0], p[1] - m[1]), q = 1 + 3.2 / d; return [m[0] + (p[0] - m[0]) * q, m[1] + (p[1] - m[1]) * q]; }); k.s('metal', 0xaeb3b5).plan([...big].reverse(), F, F + .01, { side: 0 }); for (let i = 0; i < n; i++) side(k, big[i], big[(i + 1) % n], sg, l => { k.push(0, 0, 0); sheets(k, l, F, H, near, { c: [WHITE, 0xe1e4e4, 0xdadedf], w: 4.2, h: 1.5 }); k.s('metal', 0x8b9296).box(-l / 2 - .25, l / 2 + .25, H, H + .35, -.6, .3, ''); if (open.includes(i)) { k.s('lamp', 0xffe9c8); k.r = .26; k.box(-l / 2, l / 2, F - .12, F - .02, -.35, -.2, 't'); } k.pop(); }); k.q(...[0, 1, 2].map(i => [big[i][0], F, big[i][1]]), [big[3][0], F, big[3][1]], [0, -1, 0]);
    k.s('bitumen', 0x8f918e).plan(big, H - .5, H - .3, { side: 0 }); const up = P.map(p => [m[0] + (p[0] - m[0]) * .74, m[1] + (p[1] - m[1]) * .74]); k.s('metal', 0xb3b8ba).plan(up, H - .4, H + 2.6, { lid: 0 }); k.s('tin', 0xc5c9c9).plan(up, H + 2.5, H + 2.6, { side: 0 }); if (near) { units(k, R === HALL ? [[m[0] - 30, m[1] + 12], [m[0] - 26, m[1] + 18], [m[0] + 31, m[1] - 9]] : [[m[0] + 17, m[1] + 8], [m[0] - 19, m[1] - 6]], H - .3); const w = wallOf(R, 0); for (let u = -.32; u < .4; u += .16) { const A = [m[0] + w.ux * w.l * u * .9 - w.nx * 16, m[1] + w.uz * w.l * u * .9 - w.nz * 16], C = [A[0] + w.nx * 32, A[1] + w.nz * 32]; if (R === HALL) k.s('glass', 0x7d929c).bar([A[0], H + 2.62, A[1]], [C[0], H + 2.62, C[1]], 1.3, 4); } } yield;
  }
  // main doors on the street, wide steps, canopy; a second pair towards the car park
  const P = rel(HALL), sg = area(P) > 0 ? 1 : -1; for (const [i, u, w] of [[0, -4, 9], [3, 14, 5]]) side(k, P[i], P[(i + 1) % 4], sg, l => { const [wx, wz] = at(wallOf(HALL, i), u, 5), y = i ? max(0, W.h(wx, wz) - o.y) : 0; k.push(u, y, 0); k.s('metal', 0xdfe2e2).box(-w - .6, w + .6, 3.5, 4.1, 0, 4.6, '').box(-w - .6, -w, 0, 3.5, 0, 1).box(w, w + .6, 0, 3.5, 0, 1); k.s('dark', 0x1f2326).box(-w, w, 0, 3.5, 0, .3, 'k'); const m = near ? round(w / .95) : 4; for (let j = 0; j < m; j++) { const x = -w + (j + .5) * 2 * w / m; pane(k, x - w / m + .08, x + w / m - .08, .08, 2.8, 0x8ba0aa, .32); if (near) k.s('metal', 0xc4c8ca).box(x + w / m - .28, x + w / m - .22, .9, 1.7, .32, .4, 'k'); } if (near) { k.s('lamp', 0xfff0d8); k.r = .5; for (let x = -w + 1.5; x < w; x += 3) k.box(x - .3, x + .3, 3.46, 3.5, 2.4, 2.7, 't'); }
    k.s('pave', 0xaaa69c).box(-w - 3, w + 3, -2.5, .04, 0, 5.6); for (let j = 0; j < 5; j++) k.s('concrete', j & 1 ? 0xb9b5aa : 0xaca89d).box(-w - 3 - .34 * (j + 1), w + 3 + .34 * (j + 1), -2.5, -.15 * (j + 1), 0, 5.6 + .34 * (j + 1)); k.pop(); });
  yield; for (let i = 0; i < 8; i++) { const x = -6066 + i * 5.6, z = -2698.7; pole(k, x - o.x, W.h(x, z) - o.y, z - o.z, 9.5, i, near); } if (near) for (const [x, z] of [[-6092, -2700], [-6014, -2700.5], [-5996, -2722], [-6143, -2706.5]]) lamp(k, x - o.x, W.h(x, z) - o.y, z - o.z, 8, false, 0); yield;
}

// ================================================================ the car houses
const shell = (k, o, P, i, f) => side(k, P[i], P[(i + 1) % P.length], area(P) > 0 ? 1 : -1, l => { const A = [P[i][0] + o.x, P[i][1] + o.z], B = [P[(i + 1) % P.length][0] + o.x, P[(i + 1) % P.length][1] + o.z]; f(l, ground(o, A, B)); });
function* mercedes(k, near) {
  const o = this, P = MERC.map(p => [p[0] - o.x, p[1] - o.z]), n = P.length, H = 8.4, HB = 7.6, C = [0x7c8488, 0x858d91, 0x747c80];
  for (let i = 0; i < n; i++) { shell(k, o, P, i, (l, [g, G]) => { const front = i <= 2, h = front ? H : HB; k.s('concrete', 0x85867f).box(-l / 2, l / 2, g - 1.5, .05, -.4, .08, 'k');
    if (i === 1) { show(k, l, 0, 5.6, 8.2, near, { fr: 0x23282b }); k.s('paint', 0x24292c).box(-l / 2 - .3, l / 2 + .3, 5.6, H + .3, -.5, .5, ''); if (near) { k.s('metal', 0xc9cdce).box(-l / 2 - .3, l / 2 + .3, 5.6, 5.72, .5, .56, ''); k.s('glass', 0x9ab0b8); k.r = .8; k.box(-1.3, 1.3, 0, 2.9, .06, .14, 'k'); k.s('paint', 0x24292c).box(-2.1, 2.1, 3, 3.3, .05, 2.4, ''); } }
    else if (i === 0 || i === 2) { sheets(k, l, 0, h, near, { c: C }); k.push(l * (i ? -.1 : .1), 0, .08); glazing(k, l * .55, .5, 5.2, near, { w: 2.2 }); k.pop(); }
    else { sheets(k, l, 0, h, near, { c: C, w: 4, h: 1.25 }); const c = max(1, round(l / 7)); if (l > 14) for (let j = 0; j < c; j++) { const x = -l / 2 + (j + .5) * l / c; if (i === 7 && j % 3 < 2) roller(k, x, .02, 4, 4.4, near); else if (G < 3) { k.push(0, 0, .08); pane(k, x - 2.4, x + 2.4, max(4.2, G + 1), 6, 0x46505a, 0, j % 3 === 0); k.pop(); if (near) k.s('metal', ANTH).box(x - 2.5, x + 2.5, max(4.1, G + .9), max(4.2, G + 1), .05, .15, 'k').box(x - .04, x + .04, max(4.2, G + 1), 6, .08, .13, 'k'); } } }
  }); if (i % 3 === 2) yield; }
  const F = P.slice(0, 4), R = [P[0], P[3], ...P.slice(4)]; k.s('bitumen', 0x8d8f8c).plan(F, H - .4, H - .2, { side: 0 }).plan(P, HB - .3, HB - .1, { side: 0 }); rim(k, [P[3], P[4], P[5], P[6], P[7], P[8], P[0]], HB, .35, 0x5a6266, .35, 6);
  if (near) { units(k, [[-26, 0], [-20, 12], [8, 38], [-10, 26], [-18, 40]], HB - .1); k.s('glass', 0x7d929c); for (let i = 0; i < 6; i++) { const z = -5 + i * 8; k.r = .3; k.box(-22 + i * 3.4, -8 + i * 2, HB - .1, HB + .5, z, z + 2); } } yield;
  { const [x, z] = [-5518.5, -2740.2]; mast(k, x - o.x, W.h(x, z) - o.y, z - o.z, .1, 9.5, 0x24292c, 0x15181a, near); } yield;
}
function* volvo(k, near) {
  const o = this, P = VOLV.map(p => [p[0] - o.x, p[1] - o.z]), n = P.length, H = 10.6, HB = 9, tint = (i, j) => (i * 3 + j * 2) % 5 < 2 ? 0x1e6edf0 : (i + j) % 3 ? 0x12d6ba3 : 0x16f9fc4;
  for (let i = 0; i < n; i++) { shell(k, o, P, i, (l, [g, G]) => { const front = i === 0; k.s('concrete', 0x8d8e88).box(-l / 2, l / 2, g - 1.5, .05, -.4, .08, 'k');
    if (front) { show(k, l, 0, 4.4, 8, near, { fr: 0xd8dcdd, tint, desk: 0xb99a74 }); k.push(0, 0, -.02); glazing(k, l, 4.4, 9, near, { w: 1.8, h: 2.3, tint, fr: 0xe1e4e4 }); k.pop(); k.s('paint', WHITE).box(-l / 2 - .2, l / 2 + .2, 9, H, -.5, .4, '').box(-l / 2 - .2, -l / 2 + .5, 0, 9, -.3, .4).box(l / 2 - .5, l / 2 + .2, 0, 9, -.3, .4); if (near) { k.s('glass', 0x9ab0b8); k.r = .8; k.box(7, 9.4, 0, 2.8, .05, .13, 'k'); k.s('paint', WHITE).box(6.4, 10, 2.9, 3.15, .05, 2.2, ''); } }
    else if (i === 1 || i === 7) { const w = min(l, 24); k.push((i === 1 ? -1 : 1) * (l - w) / 2, 0, 0); glazing(k, w, .1, 9, near, { w: 2, h: 2.25, tint, fr: 0xe1e4e4 }); k.pop(); if (l > w) { k.push((i === 1 ? 1 : -1) * w / 2, 0, 0); sheets(k, l - w, 0, HB, near, { c: [WHITE, 0xdfe3e4], w: 4 }); if (near) for (let j = 0; j < 7; j++) for (let r = 0; r < 2; r++) k.s('paint', 0x17233c).box(-(l - w) / 2 + 1 + j * 4.3, -(l - w) / 2 + 5 + j * 4.3, 4.3 + r * 2.1, 6.2 + r * 2.1, .06, .14, 'k'); k.pop(); } k.s('paint', WHITE).box(-l / 2, l / 2, 9, i === 1 || i === 7 ? 9.4 : H, -.4, .2, 'b'); }
    else { sheets(k, l, 0, HB, near, { c: [0xb9bfc2, 0xc4c9cb, 0xb0b6b9], w: 4 }); const c = round(l / 5.4); if (l > 20) for (let j = 0; j < c; j++) { const x = -l / 2 + (j + .5) * l / c; if (i === 5) roller(k, x, .02, 4, 4.3, near, 0xdadedf); if (i !== 5 && j % 2 && G < 3) { k.push(0, 0, .07); pane(k, x - 2, x + 2, 4.6, 6.6, 0x46505a); k.pop(); } } if (l > 20) k.s('paint', 0xd9551e).box(-l / 2, l / 2, HB - 1, HB - .5, 0, .09, 'k'); }
  }); if (i % 3 === 2) yield; }
  // roof with the 693 solar panels in rows
  const sg = area(P) > 0 ? 1 : -1; k.s('bitumen', 0xa9aba8).plan(P, HB - .1, HB + .02, { side: 0 }); rim(k, P, HB, .3, 0xd5d9da, .3, 0);
  { const [a, b, c] = [P[0], P[1], P[2]], ux = (b[0] - a[0]) / len(a, b), uz = (b[1] - a[1]) / len(a, b), vx = (c[0] - b[0]) / len(b, c), vz = (c[1] - b[1]) / len(b, c), h = (u, v) => [a[0] + ux * u + vx * v, a[1] + uz * u + vz * v]; k.s('bitumen', 0xb0b2af).plan([h(0, 0), h(28.4, 0), h(28.4, 24), h(0, 24)], HB, H - .4, {}); const N = near ? 31 : 8, dv = 63 / N; for (let i = 0; i < N; i++) { const v = 26 + i * dv, s = v > 57 ? -3 : 0, A = h(1.5 + (v > 40 ? 7 : 0) + s, v), B = h(26.6 + s, v), C = h(26.6 + s, v + dv * .72), D = h(1.5 + (v > 40 ? 7 : 0) + s, v + dv * .72); k.s('paint', 0x15203a).q([A[0], HB + .75, A[1]], [B[0], HB + .75, B[1]], [C[0], HB + .2, C[1]], [D[0], HB + .2, D[1]], [0, 1, 0]); if (near) k.s('metal', 0xc7cbcc).bar([A[0], HB + .77, A[1]], [B[0], HB + .77, B[1]], .06, 3).s('metal', 0x8d9497).q([A[0], HB, A[1]], [B[0], HB, B[1]], [B[0], HB + .75, B[1]], [A[0], HB + .75, A[1]], [-vx, 0, -vz]); } } yield;
  // chargers before the cars on the forecourt
  if (near) { const w = wallOf(VOLV, 0); for (let i = 0; i < 5; i++) { const [x, z] = at(w, -8 + i * 3.1, 1.5), y = W.h(x, z) - o.y; k.push(x - o.x, y, z - o.z, w.a); k.s('paint', WHITE).box(-.22, .22, 0, 1.6, -.14, .14); k.s('lamp', 0x6fe0a0); k.r = .3; k.box(-.15, .15, 1.25, 1.45, .14, .16, 'k'); k.s('dark', 0x202326).bar([.24, 1.2, 0], [.34, .3, .1], .05, 4); k.pop(); } }
  { const [x, z] = [-5469, -2744.6]; mast(k, x - o.x, W.h(x, z) - o.y, z - o.z, .12, 10.5, 0xe4e7e7, 0x1c2f55, near); } yield;
}
function* toyota(k, near) {
  const o = this, P = TOYO.map(p => [p[0] - o.x, p[1] - o.z]), n = P.length, H = 7.4, C = [WHITE, 0xe1e4e4, 0xd8dcdc], RED = 0xc21a22;
  for (let i = 0; i < n; i++) { shell(k, o, P, i, (l, [g, G]) => { k.s('concrete', 0x8d8e88).box(-l / 2, l / 2, g - 1.5, .05, -.4, .08, 'k');
    if (i === 0) { show(k, l, 0, 4.9, 7.4, near, { fr: 0x6d7579 }); k.s('paint', WHITE).box(-l / 2 - .3, l / 2 + .3, 4.9, H + .5, -.5, .6, ''); k.s('paint', RED, .3).box(-l / 2 - .32, l / 2 + .32, 4.9, 5.2, .6, .66, ''); k.box(l / 2 - 5.4, l / 2 - .2, 0, H + 1.6, .1, .95); k.s('glass', 0x9ab0b8); k.r = .85; k.box(l / 2 - 4.2, l / 2 - 1.4, 0, 3, .95, 1, 'k'); }
    else { sheets(k, l, 0, H, near, { c: C, w: 3.6 }); if (l > 9) k.s('paint', RED).box(-l / 2, l / 2, H - 1.05, H - .75, 0, .08, 'k'); if (i === 1 || i === 7) { k.push(i === 1 ? -l / 2 + 9 : 0, 0, .08); glazing(k, min(16, l - 1), .4, 4.6, near); k.pop(); } const c = round(l / 5.4); if (l > 24) for (let j = i === 1 ? 4 : 0; j < c; j++) roller(k, -l / 2 + (j + .5) * l / c, .02, 3.8, 4.1, near, 0xc9cdce); }
  }); if (i % 3 === 2) yield; }
  k.s('bitumen', 0x8f918e).plan(P, H - .3, H - .1, { side: 0 }); rim(k, P, H, .3, 0xcfd3d3, .3, 0); if (near) units(k, [[-6, 12], [4, 20], [-12, -10], [10, 32], [-2, -4]], H - .1);
  { const [x, z] = [-5404, -2761]; mast(k, x - o.x, W.h(x, z) - o.y, z - o.z, .15, 10, 0xe9ebea, RED, near); } yield;
}

// ================================================================ the building ground opposite the arena: hoarding, gate, crane at the block still going up, cabins, stores
const GATE = [-6226, -2667.3], CRANE = [-6236, -2645.5], CABIN = [[-6204, -2655, .04, 2, 0xe6e7e4], [-6204, -2651.9, .04, 1, 0x3f6f9a], [-6196.6, -2655, .04, 1, 0xe6e7e4], [-6188, -2655.4, .04, 1, 0xb5562c]], EDGE = SITE.slice(0, 4), HEAPS = [[-6176, -2650, 3.4, 0], [-6169, -2645, 2.6, 0], [-6158, -2653, 0, 1], [-6158, -2647.5, 0, 1], [-6212, -2642, 0, 2], [-6212, -2638.4, 0, 2], [-6184, -2640, 0, 1]];
const boards = () => { const L = []; for (let i = 1; i < EDGE.length; i++) { const a = EDGE[i - 1], b = EDGE[i], n = max(1, round(len(a, b) / 2.6)); for (let j = 0; j < n; j++) { const A = [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n], B = [a[0] + (b[0] - a[0]) * (j + 1) / n, a[1] + (b[1] - a[1]) * (j + 1) / n]; L.push([A, B, abs((A[0] + B[0]) / 2 - GATE[0]) < 4 ? 1 : 0]); } } return L; };
function* works(k, near) {
  const o = this, y = (x, z) => W.h(x, z) - o.y; let i = 0; for (const [a, b, gate] of boards()) { i++; const ya = y(...a), yb = y(...b), A = [a[0] - o.x, a[1] - o.z], B = [b[0] - o.x, b[1] - o.z]; if (gate) { k.s('metal', 0x5b6367).bar([A[0], ya + .3, A[1]], [B[0], yb + .3, B[1]], .08).bar([A[0], ya + 2.2, A[1]], [B[0], yb + 2.2, B[1]], .08).bar([A[0], ya + .3, A[1]], [B[0], yb + 2.2, B[1]], .06); } else { k.s('tin', i % 9 < 2 ? 0xdfe2e0 : 0x3a6a8c); for (const s of [-1, 1]) k.q([A[0], ya + .08, A[1]], [B[0], yb + .08, B[1]], [B[0], yb + 2.25, B[1]], [A[0], ya + 2.25, A[1]], [0, 0, s]); } if (near) k.s('metal', 0x70787b).box(A[0] - .05, A[0] + .05, ya - .4, ya + 2.4, A[1] + .02, A[1] + .12); if (i % 40 === 0) yield; }
  for (const [x, z, a, f, c] of CABIN) { k.push(x - o.x, y(x, z), z - o.z, a); for (let j = 0; j < f; j++) { const b = .25 + j * 2.6; k.s('tin', c).box(-3, 3, b, b + 2.5, -1.2, 1.2, ''); if (near) { pane(k, -1.9, -.7, b + 1, b + 1.9, 0x46505a, 1.22, x > -6200); pane(k, .3, 1.5, b + 1, b + 1.9, 0x46505a, 1.22, x > -6200); k.s('paint', 0xf0efe9).box(1.9, 2.7, b + .05, b + 2.1, 1.2, 1.24, 'k'); } } k.s('concrete', 0x9b978d).box(-3, -2.4, -.5, .25, -1.1, 1.1).box(2.4, 3, -.5, .25, -1.1, 1.1); k.pop(); }
  // tower crane: a lattice mast, the arm over the new block, the shorter arm with its weights
  { const [x, z] = CRANE, b = y(x, z), h = 46, Y = 0xd9a21b, s = .85; k.push(x - o.x, b, z - o.z, .35); k.s('concrete', 0xa09c92).box(-2.4, 2.4, -1, .5, -2.4, 2.4); k.s('metal', Y); if (near) { for (const u of [-s, s]) for (const v of [-s, s]) k.bar([u, .5, v], [u, h, v], .17, 4); for (let q = 0; q < 26; q++) { const y0 = .5 + q * 1.75, y1 = y0 + 1.75, e = q & 1 ? 1 : -1; k.bar([-s * e, y0, s], [s * e, y1, s], .08, 3).bar([-s * e, y0, -s], [s * e, y1, -s], .08, 3).bar([s, y0, -s * e], [s, y1, s * e], .08, 3).bar([-s, y0, -s * e], [-s, y1, s * e], .08, 3); } } else k.bar([0, .5, 0], [0, h, 0], 1.2, 4);
    const J = 42; k.bar([-12, h, -.6], [J, h, -.6], .16, 4).bar([-12, h, .6], [J, h, .6], .16, 4).bar([0, h + 1.5, 0], [J, h + 1.2, 0], .16, 4); if (near) for (let q = 0; q < 28; q++) { const u = q * 1.5; k.bar([u, h, -.6], [u + .75, h + 1.4, 0], .06, 3).bar([u + .75, h + 1.4, 0], [u + 1.5, h, .6], .06, 3); } k.bar([0, h, 0], [0, h + 7, 0], .5, 4); k.s('metal', 0x5b6063).bar([0, h + 7, 0], [28, h + 1.3, 0], .08, 3).bar([0, h + 7, 0], [-11, h, 0], .08, 3).bar([24, h, 0], [24, h - 14, 0], .06, 3); k.s('concrete', 0x8f8b82).box(-12, -9, h - 2.2, h + .2, -.7, .7, ''); k.s('paint', WHITE).box(.9, 2.3, h - 2.2, h - .1, -.7, .7, ''); k.s('lamp', 0xff3020); k.r = .6; k.box(-.15, .15, h + 7, h + 7.3, -.15, .15, ''); k.pop(); } yield;
  if (near) for (const [x, z, r, t] of HEAPS) { const b = y(x, z); if (t === 0) k.s('gravel', 0xa79b86).lathe(x - o.x, z - o.z, [[r, b - .3], [r * .55, b + r * .33], [0, b + r * .5]], 12, { soft: 1 }); else if (t === 1) for (let u = 0; u < 3; u++) for (let v = 0; v < 2; v++) k.s('brick', 0xb8b2a6).box(x - o.x + u * 1.5 - 2, x - o.x + u * 1.5 - .8, b - .1, b + 1.1 + v * .1, z - o.z + v * 1.4 - 1.2, z - o.z + v * 1.4 - .1); else for (let u = 0; u < 9; u++) k.s('metal', 0x7a4a34).bar([x - o.x - 5, b + .12 + (u % 3) * .1, z - o.z + u * .13], [x - o.x + 5, b + .12 + (u % 3) * .1, z - o.z + u * .13], .06, 3); } yield;
}

export const PLACES = { arena: { x: -6211, z: -2736.5, y: YA, r: 48, show: 300, make: arena }, palace: { x: -6088, z: -2747, y: YP, r: 78, show: 280, make: palace }, mercedes: { x: -5541, z: -2682, y: YM, r: 60, show: 240, make: mercedes }, volvo: { x: -5461, z: -2678, y: YV, r: 52, show: 240, make: volvo }, toyota: { x: -5396, z: -2702, y: YT, r: 48, show: 240, make: toyota }, works: { x: -6210, z: -2652, y: 527, r: 135, show: 160, make: works } };
const names = [];
export function build({ group, tex, solids }) {
  for (const o of Object.values(PLACES)) group.add(new Spot(o, tex));
  // lettering, seen within its own distance
  const text = (s, w, h, p, y, a, col, far) => { const m = sign(s, w, h, { color: col, font: '700' }); m.position.set(p[0], y, p[1]); m.rotation.y = a; m.visible = false; group.add(m); names.push([m, far]); return m; }, on = (P, i, u, v) => at(wallOf(P, i), u, v), face = (P, i) => wallOf(P, i).a;
  text('თბილისი არენა', 17, 2.1, on(ARENA, 1, 0, 3.45), YA + 18.9, face(ARENA, 1), 0xf4f6f6, 900); text('TBILISI ARENA', 24, 3.1, on(ARENA, 3, 0, 2.7), YA + 17.2, face(ARENA, 3), 0x14284f, 900);
  text('ოლიმპიური სასახლე', 23, 2.5, on(HALL, 0, 0, 3.4), YP + 15.6, face(HALL, 0), 0x2b3f63, 900); text('OLYMPIC PALACE', 17, 1.9, on(HALL, 0, 0, 3.4), YP + 13, face(HALL, 0), 0x2b3f63, 500); text('ოლიმპიური სასახლე', 15, 1.7, on(WING, 3, 0, 3.4), YP + 11.2, face(WING, 3), 0x2b3f63, 600);
  text('Mercedes-Benz', 14, 1.7, on(MERC, 1, 4, .56), YM + 7.2, face(MERC, 1), 0xf2f4f4, 700); text('VOLVO', 7.5, 1.5, on(VOLV, 0, 0, .46), YV + 9.8, face(VOLV, 0), 0x1c2f55, 600); text('თეგეტა მოტორსი', 13, 1.5, on(VOLV, 5, 4, .16), YV + 7, face(VOLV, 5), 0xd9551e, 500); text('TEGETA MOTORS', 13, 1.5, on(VOLV, 1, -14, .3), YV + 7.9, face(VOLV, 1), 0xd9551e, 500);
  text('TOYOTA', 8.5, 1.35, on(TOYO, 0, 9, .68), YT + 6.6, face(TOYO, 0), 0xc21a22, 600); text('ტოიოტა ცენტრი თეგეტა', 13, 1.15, on(TOYO, 0, -7, .68), YT + 6.6, face(TOYO, 0), 0x33383c, 500);
  for (const [s, x, z, a, h, c] of [['Mercedes-Benz', -5518.5, -2740.2, .1, 9.5, 0xf2f4f4], ['TEGETA', -5469, -2744.6, .12, 10.5, 0xf2f4f4], ['TOYOTA', -5404, -2761, .15, 10, 0xf2f4f4]]) { for (const e of [0, PI]) text(s, 1.75, .42, [x + sin(a + e) * .24, z + cos(a + e) * .24], W.h(x, z) + h - 1.1, a + e, c, 160); solids.push([x, z, .9]); }
  text('შენი სახლი უნივერსიტეტის ქუჩაზე', 14, 1.05, [-6262, -2666.02], W.h(-6262, -2666) + 1.2, PI + .04, 0xf4f4f0, 260);
  const ring = (P, skip = []) => P.forEach((p, i) => skip.includes(i) || stopWall(solids, p, P[(i + 1) % P.length], .3)); ring(ARENA); ring(HALL); ring(WING, [4]); ring(MERC); ring(VOLV); ring(TOYO);
  for (let i = 1; i < EDGE.length; i++) stopWall(solids, EDGE[i - 1], EDGE[i], .25); solids.push([...CRANE, 2.6]); for (const c of CABIN) solids.push([c[0], c[1], 2.4]); for (const i of [0, 1]) for (const e of [-1, 1]) solids.push([...at(wallOf([ARENA, HALL][i], i ? 0 : 1), e * (i ? 12 : 13.9), 2.8), .8]);
  for (const [P, i, U, v] of [[ARENA, 1, [-26, 0, 26], 8], [HALL, 0, [-28, -4, 22], 7], [WING, 3, [-12, 12], 5], [MERC, 1, [-22, 0, 22], 4], [VOLV, 0, [-7, 7], 5], [TOYO, 0, [-10, 10], 5]]) for (const u of U) spot(...at(wallOf(P, i), u, v), 13);
}
let last = -1; export function update(t, eye) { if (t - last < .4 && t >= last) return; last = t; if (eye) for (const [m, far] of names) m.visible = hypot(eye.x - m.position.x, eye.z - m.position.z) < far; }

export async function lab({ scene, tex, p }) { shared.uNight.value = p.night || 0; const h = W.h; const o = { ...PLACES[p.of] }; W.h = () => o.y; const s = new Spot({ ...o, x: o.x, z: o.z }, tex); scene.add(s); s.position.set(0, 0, 0); s.near = s.mesh((k => { for (const _ of o.make(k, 1)); return k; })(new (await import('./stadium.js')).Mk(false))); s.add(s.near); s.far.visible = !!p.far; s.near.visible = !p.far; s.update = () => { }; s.updateMatrixWorld(true); console.warn(p.of, 'far', s.far.userData.tris, 'near', s.near.userData.tris); W.h = h; }
