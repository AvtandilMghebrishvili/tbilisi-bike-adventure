// Merab Kostava Street 14 and 12: the former printing house (Stamba hotel on the street, Rooms hotel on Chovelidze Street) and the brick house with the green gabled oriel beside it.
// Plan: OpenStreetMap (ODbL). Look: own reading of street photographs of 2017-2025; what is guessed stands in notes/w8-stamba.md.
import * as T from '../../lib/three.module.js';
import { W } from '../world.js';
import { Spot, cleared, trees, lawn, rnd } from './stadium.js';
import { fell } from './oldchurches.js';
import { wall as stopWall } from '../solids.js';
import { sign } from './iveria.js';

export const ids = ['w8stamba'];
const { hypot, atan2, max, min, round, PI, abs } = Math;
const inside = (P, x, z) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) on = !on; } return on; };
const MAIN = [[-1076.5, -1329.3], [-1159.3, -1399.6], [-1168.7, -1388.1], [-1157.4, -1378.8], [-1142.3, -1365], [-1129, -1344.6], [-1091.5, -1312.7]];
const MID = [[-1142.3, -1365], [-1190.1, -1309.7], [-1173.9, -1295.6], [-1130.1, -1349.2]], ROOMS = [[-1168.7, -1388.1], [-1211.6, -1329.4], [-1200.8, -1321.2], [-1157.4, -1378.8]], EAST = [[-1122.2, -1323.2], [-1158.5, -1281.1], [-1144.8, -1269.2], [-1102, -1320]];
const TWELVE = [[-1054, -1317], [-1072.4, -1334.1], [-1076.5, -1329.3], [-1091.5, -1312.7], [-1101, -1303], [-1095, -1297], [-1081, -1312], [-1069, -1301]];
const COURT = [[-1128, -1345], [-1171, -1295], [-1159, -1283], [-1124, -1324]], ALL = [MAIN, MID, ROOMS, EAST, TWELVE];
const Y0 = 447.6, EAVE = 17, BAYS = 21, DOOR = [8, 9], O = [-1130, -1345];
// no planes on the south-west kerb between the metro and Stamba: the houses stand there over the pavement
const BARE = [[-960, -1213], [-966, -1229], [-990, -1262], [-1010, -1281], [-1036, -1305], [-1062, -1327.5], [-1072, -1337], [-1076, -1330], [-1050, -1300], [-1000, -1250], [-972, -1213]];
export const clear = cleared([[-1102, -1336], [-1129, -1301], [-1165, -1346], [-1077, -1310]], () => {
  const was = W.treeless, bare = (x, z) => inside(BARE, x, z) || ALL.some(P => inside(P, x, z)); W.treeless = (x, z) => bare(x, z) || !!was?.(x, z); fell((x, z) => bare(x, z) || inside(COURT, x, z), [[-1130, -1340, 95], [-1020, -1280, 80]]);
  lawn(COURT); trees([[-1133, -1337, 2], [-1141, -1326, 0], [-1139, -1332, 5], [-1150, -1318, 2], [-1133, -1326, 6]]);
});

// k stands at a wall from a to b (metres of the world), +z looks out of it; returns its length
const face = (k, o, a, b, f) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = hypot(dx, dz); k.push(a[0] - o.x, -o.y, a[1] - o.z, atan2(-dz, dx)); f(L, (u, w = .3) => W.h(a[0] + dx * u / L - dz / L * w, a[1] + dz * u / L + dx / L * w)); k.pop(); };
const turned = P => { let A = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; }); return A > 0 ? [...P].reverse() : P; };
// Steel window of the works: slate frame, small panes, some of them open
function pane(k, near, x0, x1, y0, y1, z, nx, ny, f = 0x31383d) {
  k.s('glass', 0x6f8796); k.r = rnd() * .8; k.q([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]); k.r = 0; k.s('paint', f); const b = (a, c, d, e, h = .03) => k.q([a, d, z + h], [c, d, z + h], [c, e, z + h], [a, e, z + h], [0, 0, 1]);
  if (!near) { for (let i = 1; i < 4; i++) b(x0 + (x1 - x0) * i / 4 - .03, x0 + (x1 - x0) * i / 4 + .03, y0, y1); b(x0, x1, (y0 + y1) / 2 - .03, (y0 + y1) / 2 + .03); return; }
  for (const x of [x0, x1 - .07]) k.box(x, x + .07, y0, y1, z, z + .09, 'kb'); k.box(x0, x1, y0, y0 + .07, z, z + .09, 'kb').box(x0, x1, y1 - .07, y1, z, z + .09, 'k');
  for (let i = 1; i < nx; i++) { const x = x0 + (x1 - x0) * i / nx; b(x - .02, x + .02, y0, y1, i % 2 ? .035 : .05); } for (let i = 1; i < ny; i++) { const y = y0 + (y1 - y0) * i / ny; b(x0, x1, y - .02, y + .02, .04); }
  if (rnd() < .16) { const i = 1 + (rnd() * (nx - 2) | 0), w = (x1 - x0) / nx, h = (y1 - y0) / ny, x = x0 + i * w, y = y1 - 2 * h; k.s('dark', 0x0b0c0d); k.q([x, y, z + .055], [x + w, y, z + .055], [x + w, y + h, z + .055], [x, y + h, z + .055]); k.s('paint', f).box(x, x + w, y + h - .03, y + h, z + .05, z + .42, 'k'); }
}
const ivyTop = n => 13.9 - n * .75 + (n + 2) % 3 * 1.1; // how high the climbers stand on pier n
const FL = [4.85, 7.8, 10.75, 13.7], SLATE = 0x30373d, STONE = 0xc4baa4;

function* street(k, near, o) {
  const y = v => Y0 + v;
  face(k, o, MAIN[0], MAIN[1], (L, g) => {
    const b = L / BAYS, p = .8; // from the brick house at the metro end to Chovelidze Street
    for (let i = 0; i < BAYS; i++) {
      const n = i, x0 = i * b + p, x1 = (i + 1) * b - p, lo = g(i * b + b / 2) - .5, plinth = n > 10 ? 1.15 : .35;
      k.s('ashlar', STONE).box(i ? i * b - p : 0, x0, lo, y(16.2), -.6, .1, 'kbt'); if (i === BAYS - 1) k.box(x1, L, lo, y(16.2), -.6, .1, 'kbt');
      if (near) { k.s('ashlar', 0xb3a992); for (const x of i ? [i * b - .3, i * b + .24] : []) k.box(x, x + .06, y(1.6), y(15.9), .1, .125, 'kb'); }
      for (const f of FL) { pane(k, near, x0, x1, y(f), y(f + 2.2), -.45, 7, 4); k.s('paint', SLATE).box(x0, x1, y(f - .75), y(f), -.6, -.3, 'k'); if (near) k.box(x0, x1, y(f - .1), y(f), -.3, -.2, 'k').box(x0, x1, y(f - .75), y(f - .68), -.3, -.22, 'k'); }
      k.s('paint', SLATE).box(x0, x1, y(15.9), y(16.2), -.6, -.3, 'k');
      if (!DOOR.includes(n)) { pane(k, near, x0, x1, y(plinth), y(4.1), -.4, 5, 4); k.s(n > 10 ? 'ashlar' : 'concrete', n > 10 ? 0x6d4c42 : 0xa79e8c).box(x0, x1, lo, y(plinth), -.6, n > 10 ? .16 : -.1, 'kb'); if (n > 10) k.box(x0 - 1.6, x0, lo, y(plinth - .12), -.1, .22, 'kb'); }
      else { k.s('dark', 0x0d0d0e).q([x0, lo, -1.6], [x1, lo, -1.6], [x1, y(4.1), -1.6], [x0, y(4.1), -1.6]); k.s('wood', 0x3a2a1e); for (let j = 0; j <= 4; j++) { const x = x0 + (x1 - x0) * j / 4; k.box(x - .06, x + .06, lo, y(3.3), -1.6, -1.45, 'kb'); } k.box(x0, x1, y(3.1), y(3.3), -1.6, -1.42, 'k').s('lamp', 0xffc880); k.r = .5; k.box(x0 + .5, x1 - .5, y(3.7), y(3.76), -1.1, -1, ''); k.r = 0; for (const x of [x0, x1]) k.s('ashlar', 0x9c927d).q([x, lo, -1.6], [x, lo, -.1], [x, y(4.1), -.1], [x, y(4.1), -1.6], [x === x0 ? 1 : -1, 0, 0]); }
      if (near && n > 4 && n < 20 && i) { k.s('metal', 0x24272a).box(i * b - .09, i * b + .09, y(3.9), y(4.3), .1, .32, 'k').s('lamp', 0xffc070); k.r = .7; k.box(i * b - .06, i * b + .06, y(3.88), y(3.9), .12, .3, 't'); k.r = 0; }
      // climbers on the piers at the metro end: a dark body, the leaves come as plants
      if (n && n <= DOOR[0]) { const h = ivyTop(n); k.s('rough', 0x2c4420).box(i * b - .72, i * b + .7, lo, y(h), .08, .16, 'kb'); if (near && n % 2) k.s('metal', 0x5a3524).box(i * b - .85, i * b + .55, lo, y(1.75), .15, .75, 'k'); }
    }
    k.s('ashlar', STONE).box(0, L, y(16.2), y(EAVE), -.6, .1, 'kb'); k.s('paint', 0x23282c).box(-.1, L + 1.3, y(EAVE), y(EAVE + .22), -2, 1.5, '').box(-.1, L + 1.35, y(EAVE + .22), y(EAVE + .62), -2, 1.55, ''); 
    if (near) { k.s('paint', 0x2d3338); for (let x = .6; x < L; x += 1.3) k.box(x - .07, x + .07, y(EAVE - .12), y(EAVE), .1, 1.4, 'kt'); }
    // the canopy over the doors, rusty underneath
    const c0 = DOOR[0] * b - .3, c1 = (DOOR[1] + 1) * b + .3; k.s('metal', 0x6b3527).box(c0, c1, y(4.05), y(4.4), -.2, 3.6, 'k').s('metal', 0x4a2a20); for (let x = c0 + .6; x < c1; x += 1.1) k.box(x - .04, x + .04, y(3.93), y(4.05), 0, 3.5, 'kt'); for (const x of [c0 + 1, c1 - 1]) k.bar([x, y(4.4), 3.3], [x, y(6.6), .1], .05);
    if (near) { for (const x of [c0 + .1, (c0 + c1) / 2, c1 - .1]) { const h = g(x, 1.1); k.s('metal', 0x35302b).cyl(x, 1.1, h - .1, h + .85, .42, .5, 12).s('rough', 0x35502a).lathe(x, 1.1, [[.2, h + .8], [.62, h + 1.3], [.66, h + 1.7], [.4, h + 2.15], [0, h + 2.3]], 10, { soft: 1 }); } }
  }); yield;
}
// Works wall with steel windows; brick or plain concrete, floors every 2.95 m; the ground may cover the lower ones
function works(k, near, o, a, b, col, lay, top, q = {}) { face(k, o, a, b, (L, g) => {
  const n = max(1, round(L / 5)), w = L / n, lo = min(g(0), g(L / 2), g(L)) - 1, ys = [1, ...FL]; k.s(lay, col); if (q.blank) { k.box(0, L, lo, Y0 + top, -.4, 0, 'kbt'); if (near) for (const f of ys) { k.s('paint', 0x3a4146).box(L * .62, L * .62 + .8, Y0 + f + .5, Y0 + f + 1.5, -.05, .04, 'k'); k.s('dark', 0x15181a).box(L * .62 + .07, L * .62 + .73, Y0 + f + .57, Y0 + f + 1.43, 0, .05, 'k'); } return; }
  for (let i = 0; i <= n; i++) k.s(lay, col).box(max(0, i * w - .55), min(L, i * w + .55), lo, Y0 + top, -.5, .12, 'kbt');
  for (let i = 0; i < n; i++) { const x0 = i * w + .55, x1 = x0 + w - 1.1, h = max(g(x0), g(x1)); let last = lo; for (const f of ys) { if (Y0 + f + 1 < h || f + 2.2 > top) continue; const s = max(Y0 + f, h + .2); k.s(lay, col).box(x0, x1, last, s, -.5, 0, 'kbt'); pane(k, near, x0, x1, s, Y0 + f + 2.2, -.22, 6, 4); if (near) k.s('concrete', 0xa9a294).box(x0 - .05, x1 + .05, s - .12, s, -.2, .14, 'k'); last = Y0 + f + 2.2; } k.s(lay, col).box(x0, x1, last, Y0 + top, -.5, 0, 'kbt'); }
  k.s('metal', 0x2b3034).box(-.15, L + .15, Y0 + top, Y0 + top + .25, -.4, .35, 'k'); if (near) for (const x of [.8, L - .8]) k.cyl(x, .22, lo + 1, Y0 + top, .06, .06, 6, false);
}); }
const roof = (k, o, P, top, col = 0x5f5c56) => k.s('gravel', col).plan(P.map(p => [p[0] - o.x, p[1] - o.z]), 0, Y0 + top - o.y, { side: 0 });
function* house(k, near, o) {
  yield* street(k, near, o); const M = MAIN, BR = 0x84705f, CO = 0xaaa394;
  works(k, near, o, M[1], M[2], STONE, 'ashlar', EAVE, { blank: 1 }); works(k, near, o, M[6], M[0], CO, 'concrete', EAVE, { blank: 1 }); for (const [a, b] of [[M[5], M[6]], [M[4], M[5]], [M[3], M[4]]]) works(k, near, o, a, b, CO, 'concrete', EAVE); yield; roof(k, o, M, EAVE + .1);
  const wing = (P, col, lay, top) => { for (let i = 0; i < 3; i++) works(k, near, o, P[i], P[i + 1], col, lay, top); roof(k, o, P, top - .3); }; wing(MID, CO, 'concrete', EAVE - .6); yield; wing(ROOMS, BR, 'brick', EAVE - .6); yield; wing(EAST, CO, 'concrete', 15); yield;
  // the roof: pool with its deck, loungers, sun shades, planters, plant rooms, a rail
  k.push(-1118 - o.x, Y0 + EAVE - o.y, -1353 - o.z, atan2(.649, -.761)); k.s('wood', 0x8d6b4a).box(-13, 13, 0, .75, -6, 4, ''); k.s('paint', 0xd8d5cc).box(-7.4, 7.4, .7, .95, -2.8, 1.8, ''); k.s('glass', 0x2aa6b8); k.r = .3; k.box(-7, 7, .9, .97, -2.4, 1.4, 'blrkf'); k.r = 0; k.s('paint', 0x4fc3cf).box(-7, 7, .9, .975, -2.4, 1.4, 'blrkf');
  k.s('concrete', 0x9a958a).box(14.5, 21, 0, 2.9, -7, -1, '').s('metal', 0x85898b).box(-22, -16, 0, 2.2, -6.5, -2.5, '');
  if (near) { for (let i = 0; i < 6; i++) { const x = -11 + i * 1.5 + (i > 2 ? 14.5 : 0); k.s('paint', 0xe8e4da).box(x - .35, x + .35, 1.0, 1.1, 2.1, 3.7, '').box(x - .35, x + .35, 1.1, 1.55, 2, 2.1, ''); } for (const x of [-10, 10]) { k.s('metal', 0x44484a).cyl(x, 3, .7, 3, .03, .03, 6, false).s('paint', 0xd9cfb8).lathe(x, 3, [[1.5, 2.6], [0, 3.1]], 8); } k.s('metal', 0x2f3436); for (let x = -13; x <= 13; x += 1.3) k.box(x - .02, x + .02, .75, 1.75, 3.95, 4, 'b'); k.box(-13, 13, 1.72, 1.77, 3.93, 4.02, ''); for (let i = 0; i < 9; i++) k.s('rough', 0x3f5a2e).lathe(-12 + i * 3, -5.4, [[.5, .75], [.6, 1.3], [.3, 1.8], [0, 1.9]], 8, { soft: 1 }); } k.pop(); yield;
  // skylights and coolers on the long wings
  for (const [P, h] of [[MID, EAVE - .9], [EAST, 14.7]]) { const a = [(P[0][0] + P[3][0]) / 2, (P[0][1] + P[3][1]) / 2], b = [(P[1][0] + P[2][0]) / 2, (P[1][1] + P[2][1]) / 2], l = hypot(b[0] - a[0], b[1] - a[1]); k.push(a[0] - o.x, Y0 + h - o.y, a[1] - o.z, atan2(-(b[1] - a[1]), b[0] - a[0])); for (let x = 5, i = 0; x < l - 4; x += 5.6, i++) { if (i % 3 === 2) { k.s('metal', 0x8b9093).box(x - 1, x + 1, 0, 1.3, 2, 3.2, ''); continue; } k.s('concrete', 0x99948a).box(x - 1.7, x + 1.7, 0, .5, -2, 1, ''); k.s('glass', 0x7f97a4); k.r = rnd() * .6; k.q([x - 1.5, .52, -1.8], [x + 1.5, .52, -1.8], [x + 1.5, .95, -.5], [x - 1.5, .95, -.5], [0, 1, 0]).q([x - 1.5, .52, .8], [x + 1.5, .52, .8], [x + 1.5, .95, -.5], [x - 1.5, .95, -.5], [0, 1, 0]); k.r = 0; } k.pop(); }
  // Rooms' roof terrace behind its rail, and the box of the lift
  k.push((ROOMS[0][0] + ROOMS[2][0]) / 2 - o.x, Y0 + EAVE - .9 - o.y, (ROOMS[0][1] + ROOMS[2][1]) / 2 - o.z, atan2(-58.7, -42.9)); k.s('concrete', 0xa19b8e).box(-20, -14, 0, 2.8, -3, 3, ''); k.s('metal', 0x2f3436); for (const z of [-5.9, 5.9]) { k.box(-32, 30, 1.25, 1.31, z - .03, z + .03, ''); if (near) for (let x = -32; x <= 30; x += 2) k.box(x - .03, x + .03, .2, 1.3, z - .03, z + .03, 'b'); } k.pop();
  // seats of oak in steps at the head of the garden court
  const a = [-1156, -1302], h = W.h(...a); k.push(a[0] - o.x, h - o.y, a[1] - o.z, atan2(-.655, .755)); for (let i = 0; i < 5; i++) k.s('concrete', 0x8f8a7e).box(-7, 7, -2.5, .42 * i + .3, -1.1 * i - 1.1, -1.1 * i, 'kb').s('wood', 0x8a6442).box(-7, 7, .42 * i + .3, .42 * i + .36, -1.1 * i - .7, -1.1 * i, 'kb'); k.pop(); yield;
}
// Number 12: pale brick on a dark stone foot, corner tower with a tent roof, wooden loggia, green timbered oriel under a steep gable
function* twelve(k, near, o) {
  const B = 447.1, Y = v => B + v, BRK = 0xb8a888, GRN = 0x2f4f43, TIN = 0x7d3b30, TOP = 11.6, P = turned(TWELVE);
  face(k, o, TWELVE[0], TWELVE[1], (L, g) => { // seen from the street: the tower stands at the metro end, left of the viewer
    const X = t => L * t, lo = g(0) - 1, win = (x, y, w, h, c = 0x4a4038) => { k.s('concrete', 0xa99a80).box(x - w / 2 - .14, x + w / 2 + .14, Y(y + h), Y(y + h + .28), -.05, .14, 'k').box(x - w / 2 - .1, x + w / 2 + .1, Y(y - .14), Y(y), -.05, .2, 'k'); k.s('paint', c).box(x - w / 2, x + w / 2, Y(y), Y(y + h), 0, .05, 'kb'); k.s('glass', 0x5b646b); const n = max(1, round(w / .75)), d = w / n; for (let i = 0; i < n; i++) { k.r = rnd(); for (const [a, b] of [[.05, .62], [.67, .95]]) k.q([x - w / 2 + i * d + .06, Y(y + h * a), .056], [x - w / 2 + (i + 1) * d - .06, Y(y + h * a), .056], [x - w / 2 + (i + 1) * d - .06, Y(y + h * b), .056], [x - w / 2 + i * d + .06, Y(y + h * b), .056]); } k.r = 0; };
    const bal = (x, y, w) => { k.s('concrete', 0x7d766a).box(x - w / 2, x + w / 2, Y(y - .16), Y(y), 0, 1, 'k').s('metal', 0x1d1f20).box(x - w / 2, x + w / 2, Y(y + .92), Y(y + .97), .93, .99, '').box(x - w / 2, x + w / 2, Y(y + .1), Y(y + .14), .93, .99, ''); if (near) for (let q = x - w / 2; q <= x + w / 2; q += .14) k.box(q - .012, q + .012, Y(y), Y(y + .95), .95, .975, 'kb'); };
    k.s('ashlar', 0x857a69).box(0, L, lo, Y(4), -.4, 0, 'kbt').s('brick', BRK).box(0, L, Y(4), Y(TOP), -.4, 0, 'kbt').s('concrete', 0xa2947c).box(0, L, Y(3.85), Y(4.1), 0, .22, 'k').box(0, L, Y(TOP - .35), Y(TOP), 0, .35, 'k');
    // openings of the ground floor: the pavement runs through behind them
    for (const [x, w, h] of [[.05, 1.2, 2.7], [.14, 2.6, 3], [.32, 2.7, 3.1], [.45, 2.7, 3.1], [.6, 2.6, 3], [.74, 1.4, 2.8], [.88, 3.2, 3.1]]) { const f = g(X(x)); k.s('dark', 0x111110).box(X(x) - w / 2, X(x) + w / 2, f, Y(h + .1), 0, .03, 'kb'); k.s('glass', 0x3c4144); k.r = rnd(); k.box(X(x) - w / 2 + .15, X(x) + w / 2 - .15, f + .5, Y(h - .15), 0, .05, 'kb'); k.r = 0; k.s('ashlar', 0x9a8e7a).box(X(x) - w / 2 - .2, X(x) + w / 2 + .2, Y(h + .1), Y(h + .4), 0, .1, 'k'); }
    const u = X;
    win(u(.15), 5, 2.2, 1.9); win(u(.15), 8.4, 2.2, 1.8); win(u(.27), 5.2, .7, 1.7); win(u(.27), 8.6, .7, 1.6); bal(u(.15), 4.85, 3); for (const t of [.36, .43, .5, .57]) win(u(t), 5, 1.1, 1.9); for (const y of [5, 8.4]) { win(u(.86), y, 2.4, 2); win(u(.96), y, 1.2, 2); bal(u(.86), y - .15, 3); }
    // loggia
    k.s('wood', 0x4a3527).box(u(.31), u(.63), Y(7.6), Y(7.9), 0, 1.5, 'k').box(u(.31), u(.63), Y(7.9), Y(8.85), 1.38, 1.46, '').box(u(.31), u(.63), Y(11.2), Y(11.5), 0, 1.6, 'k'); k.s('brick', 0x8a7a66).box(u(.31), u(.63), Y(7.9), Y(11.2), .01, .04, 'k'); k.s('wood', 0x553d2c); for (let i = 0; i <= 5; i++) { const x = u(.31) + (u(.63) - u(.31)) * i / 5; k.box(x - .09, x + .09, Y(7.9), Y(11.2), 1.32, 1.5, 'b'); if (near) k.bar([x, Y(10.6), 1.41], [x + .55, Y(11.2), 1.41], .09).bar([x, Y(10.6), 1.41], [x - .55, Y(11.2), 1.41], .09); }
    k.s('tin', TIN); k.q([u(.31), Y(11.5), 1.7], [u(.63), Y(11.5), 1.7], [u(.63), Y(13.4), -2.4], [u(.31), Y(13.4), -2.4], [0, 1, .5]);
    // oriel
    const x0 = u(.64), x1 = u(.8), xm = (x0 + x1) / 2; k.s('paint', GRN).box(x0, x1, Y(4.3), Y(12), 0, 1.15, 'k'); for (const [y, h] of [[5.2, 1.9], [8.6, 1.9]]) { k.s('glass', 0x55626a); for (let i = 0; i < 3; i++) { const w = (x1 - x0 - .5) / 3, x = x0 + .25 + i * w; k.r = rnd(); k.box(x + .09, x + w - .09, Y(y), Y(y + h), 1.15, 1.17, 'kb'); } k.r = 0; k.s('paint', 0xd9ceb4); for (let i = 0; i < 3; i++) { const w = (x1 - x0 - .5) / 3, x = x0 + .25 + i * w; k.box(x + .09, x + w - .09, Y(y + h + .3), Y(y + h + .95), 1.15, 1.17, 'kb'); } }
    k.s('paint', 0xcfc4aa).q([x0, Y(12), 1.15], [x1, Y(12), 1.15], [xm, Y(15.4), 1.15], [xm, Y(15.4), 1.15], [0, 0, 1]); k.s('paint', GRN).bar([x0 - .2, Y(11.8), 1.22], [xm, Y(15.6), 1.22], .26).bar([x1 + .2, Y(11.8), 1.22], [xm, Y(15.6), 1.22], .26).bar([xm, Y(12), 1.2], [xm, Y(15.3), 1.2], .16).bar([x0 + .8, Y(13.2), 1.2], [x1 - .8, Y(13.2), 1.2], .14).bar([x0 + .4, Y(12.1), 1.2], [xm, Y(13.2), 1.2], .1).bar([x1 - .4, Y(12.1), 1.2], [xm, Y(13.2), 1.2], .1);
    for (const [a, s] of [[x0 - .3, -1], [x1 + .3, 1]]) k.s('tin', TIN).q([a, Y(11.7), 1.35], [xm, Y(15.7), 1.35], [xm, Y(15.7), -4], [a, Y(11.7), -4], [s, .8, 0]); k.s('metal', 0x33383a).cyl(xm, 1.2, Y(15.6), Y(16.7), .05, .01, 6, false);
    // tower at the metro end, dormers
    const t0 = u(.2), t1 = u(.31) - .4; k.s('ashlar', BRK).box(t0, t1 + .4, Y(TOP), Y(14), -3.2, .05, 'b'); k.s('dark', 0x181a1b).box((t0 + t1) / 2 - .45, (t0 + t1) / 2 + .85, Y(12.3), Y(13.4), 0, .08, 'kb'); const tx = (t0 + t1 + .4) / 2, tw = (t1 + .4 - t0) / 2 + .8, tz = -1.575; k.s('wood', 0x2f2620).box(tx - tw, tx + tw, Y(14), Y(14.25), tz - 2.4, tz + 2.4, ''); k.s('tin', TIN); const C = [[-tw, 2.4], [tw, 2.4], [tw, -2.4], [-tw, -2.4]]; C.forEach((p, i) => { const q = C[(i + 1) % 4]; k.q([tx + p[0], Y(14.25), tz + p[1]], [tx + q[0], Y(14.25), tz + q[1]], [tx, Y(16.4), tz], [tx, Y(16.4), tz], [p[0] + q[0], 2, p[1] + q[1]]); });
    for (const t of [.12, .47, .87]) { const x = u(t); k.s('wood', 0x4a3a2e).box(x - 1.1, x + 1.1, Y(TOP + .1), Y(13.3), -2.2, -.5, 'kb'); k.s('glass', 0x596269); k.r = rnd(); k.box(x - .9, x + .9, Y(TOP + .4), Y(13), -.5, -.48, 'kb'); k.r = 0; k.s('tin', TIN).q([x - 1.35, Y(13.2), -.3], [x + 1.35, Y(13.2), -.3], [x + 1, Y(13.9), -2.4], [x - 1, Y(13.9), -2.4], [0, 1, .3]).box(x - 1.35, x + 1.35, Y(13.15), Y(13.25), -2.4, -.3, ''); }
    k.s('tin', TIN).q([0, Y(TOP), .3], [L, Y(TOP), .3], [L, Y(13.6), -5], [0, Y(13.6), -5], [0, 1, 1]);
  }); yield;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], hit = (p, q) => p[0] === q[0] && p[1] === q[1]; if (hit(a, TWELVE[1]) && hit(b, TWELVE[0]) || hit(a, TWELVE[0]) && hit(b, TWELVE[1])) continue; const nearFront = hit(a, TWELVE[1]) || hit(b, TWELVE[1]); face(k, o, a, b, (L, g) => { const lo = min(g(0), g(L)) - 1, gable = nearFront ? 13.4 : TOP; k.s('plaster', 0xa89a86).box(0, L, lo, Y(gable), -.3, 0, 'kb'); const n = round(L / 3.2); for (let i = 0; i < n && !nearFront; i++) for (const y of [1, 4.6, 8]) { const x = (i + .5) * L / n; if (Y(y) < g(x) + .4) continue; k.s('paint', 0x5a4a3c).box(x - .55, x + .55, Y(y), Y(y + 1.8), 0, .05, 'kb').s('glass', 0x555c60); k.r = rnd(); k.box(x - .45, x + .45, Y(y + .1), Y(y + 1.7), .05, .06, 'kb'); k.r = 0; } }); }
  k.s('tin', 0x8a4a3c).plan(TWELVE.map(p => [p[0] - o.x, p[1] - o.z]), 0, Y(TOP + .05) - o.y, { side: 0 });
}
// leaves on the piers, and big climbers down the garden walls
const plants = () => { const L = { ivy: [], bush: [], boxball: [] }, [a, b] = [MAIN[0], MAIN[1]], l = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, nx = -dz, nz = dx, s = nx * .649 - nz * .761 > 0 ? 1 : -1, yaw = atan2(nx * s, nz * s), w = l / BAYS;
  for (let n = 1; n <= DOOR[0]; n++) { const h = ivyTop(n), u = n * w; for (let y = 0; y < h + .3; y += .82) for (const q of [-.42, .42]) { const e = u + q * (1 + .12 * Math.sin(y * 3 + n)), x = a[0] + dx * e + nx * s * .17, z = a[1] + dz * e + nz * s * .17; L.ivy.push([x, max(Y0 - .2, W.h(x, z)) + y, z, yaw, 1.05 + .25 * abs(Math.sin(y * 7 + n))]); } const x = a[0] + dx * u + nx * s * .5, z = a[1] + dz * u + nz * s * .5; L.bush.push([x, W.h(x, z) - .1, z, n, .7]); }
  for (const [A, B, m] of [[MID[3], MID[2], 14], [EAST[0], EAST[1], 14]]) { const q = hypot(B[0] - A[0], B[1] - A[1]), cx = COURT.reduce((t, p) => t + p[0] / 4, 0), cz = COURT.reduce((t, p) => t + p[1] / 4, 0), ux = (B[0] - A[0]) / q, uz = (B[1] - A[1]) / q; let px = -uz, pz = ux; if ((cx - A[0]) * px + (cz - A[1]) * pz < 0) { px = -px; pz = -pz; } for (let i = 0; i < m; i += 2) { const e = 3 + i * (q - 6) / m; for (let y = 0; y < 5 + i % 3 * 2.4; y += .85) L.ivy.push([A[0] + ux * e + px * .16, W.h(A[0] + ux * e, A[1] + uz * e) + y, A[1] + uz * e + pz * .16, atan2(px, pz), 1.1]); L.bush.push([A[0] + ux * e + px * 1.2, W.h(A[0] + ux * e + px * 1.2, A[1] + uz * e + pz * 1.2), A[1] + uz * e + pz * 1.2, i, 1.1]); } }
  return L; };

export function build(ctx) {
  const { group, tex, solids } = ctx, add = (x, z, y, r, show, make, plants) => { const q = { x, z, y, r, show, plants }; q.make = (k, n) => make(k, n, q); group.add(new Spot(q, tex)); };
  add(O[0], O[1], Y0, 72, 240, house, plants); add(-1072, -1315, 447, 20, 230, twelve); for (const P of ALL) P.forEach((p, i) => stopWall(solids, p, P[(i + 1) % P.length], .4));
  const put = (t, a, b, u, y, w, h, c) => { const l = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, m = sign(t, w, h, { color: c }); m.position.set(a[0] + dx * u - dz * .14, y, a[1] + dz * u + dx * .14); m.rotation.y = atan2(-dz, dx); group.add(m); };
  const L = hypot(MAIN[0][0] - MAIN[1][0], MAIN[0][1] - MAIN[1][1]); put('Stamba', MAIN[0], MAIN[1], (DOOR[1] + 1) * L / BAYS, Y0 + 2.6, 1.35, .34, 0x2b2b2a); put('ROOMS HOTEL', MAIN[1], MAIN[2], 7, Y0 + 5.2, 4.2, .6, 0x2b2b2a);
}
export function update() { }
export async function lab({ scene, tex, ground, p }) {
  ground.visible = false; const World = await import('../world.js'); if (!W.b) { await World.load(() => { }); World.index(); } for (const _ of clear); const g = new T.Group(); scene.add(g); build({ group: g, tex, solids: [] }); g.position.set(-O[0], -Y0, -O[1]); g.updateMatrixWorld(true);
  const P = new T.PlaneGeometry(260, 260, 60, 60).rotateX(-PI / 2), A = P.attributes.position; for (let i = 0; i < A.count; i++) A.setY(i, W.h(A.getX(i) + O[0], A.getZ(i) + O[1]) - Y0 - .05); P.computeVertexNormals(); scene.add(new T.Mesh(P, new T.MeshStandardMaterial({ color: 0x55585a, roughness: 1 })));
  return { update() { } };
}
