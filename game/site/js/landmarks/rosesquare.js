// The top of Rustaveli Avenue: the round metro station, the poet's terrace, the corner house with the rotunda, the pavement gallery at the Academy; and Rose Square with
// its car park, the bicycle on the upper deck, the pavilion and stairs below. Built with stadium.js's kit. Outlines: OpenStreetMap. Looks: street photographs of 2017-2024.
import { W, along, floor } from '../world.js';
import { spot } from '../glow.js';
import { Spot, cleared, local, bench, lamp, lawn, trees, free, rnd } from './stadium.js';
import { kiosk, pay, board, letterM, planter, clearOf } from './metro.js';
import { fell } from './oldchurches.js';
import { wall as stopWall, deck } from '../solids.js';
import { sign } from './iveria.js';
import { EDGE } from './radisson.js';
import { build as republic, forecourt, sky } from './republic.js';

export const ids = ['rosesquare'];
const { PI, sin, cos, atan2, hypot, min, max, abs, floor: fl, round } = Math;
const inside = (P, x, z) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) on = !on; } return on; };

// ---------- where things stand (world metres) ----------
const DRUM = Array.from({ length: 27 }, (_, i) => { const t = -.4736 + i / 26 * 4.0888; return [-995 + 16 * sin(t), -1193.6 + 16 * cos(t)]; }); // a true round, cut straight on the side of the hill
// the retaining wall runs on along Kostava Street as far as the low cafe; behind it a garden terrace against the hill: x, z, height of the top
const BANK = [[-983.5, -1206.6, 450.9], [-975.5, -1215.5, 451], [-988, -1238, 450.6], [-995, -1251, 449.7], [-1002.3, -1262.8, 448.5], [-1012.5, -1254.5, 448.8], [-1022, -1242, 450.3], [-1029, -1229, 451], [-1018, -1209, 450.9], [-1003, -1202, 450.9]];
// planters of grey stone with clipped hedges: along the kerb and at the foot of the great wall
const TROUGH = [[[-967.6, -1227.3], [-976.2, -1239.6]], [[-978.6, -1243], [-987, -1254.8]], [[-977.6, -1221.6], [-986.2, -1237.2]], [[-988.8, -1241.8], [-994, -1251]]];
const POET = { x: -962, z: -1164.6, a: .945, y: 444.9 }, PT = local(POET.x, POET.z, POET.a), HW = 11.6, ZB = -9, ZF = 9.2, STAIR = 8.75;
const ROT = { x: -960, z: -1122.6, y: 444.3 }, WING = [[-980.4, -1128.7], [-962.3, -1113.8], [-965.6, -1127.2], [-976.6, -1129.6], [-978.9, -1130.7]];
const RAIL = [[-956, -1206], [-951.5, -1196], [-946.8, -1182], [-942.6, -1166.5], [-940, -1150]];
const WEDGE = [[-914, -1189], [-884, -1207.5], [-889, -1208.5], [-905, -1201.5], [-916.5, -1196.5]];
const YARD = [[-729, -1157], [-660, -1109], [-695, -1071], [-756, -1125]];
const PAV = [[-783.9, -1197.3], [-803.5, -1218.5], [-812, -1210.5], [-792.5, -1189]];
const COURT = [[-761, -1173], [-786, -1194], [-805, -1219.5], [-798, -1229], [-771, -1204], [-751, -1187]];
const TUB = [-703, -1041], STEPS = [[-747.6, -1167.4], [-757.4, -1178.6]];
const ACAD = local(-891, -1094.4, 2.5514);
const MID = [[-736, -1102], [-862, -1232], [-874, -1206], [-765, -1094], [-752, -1085]], SIDE = [[-756, -1122], [-745, -1152], [-815, -1222], [-840, -1212]];
const CROSS = [[-812, -1064], [-795, -1056], [-768, -1048], [-741, -1043], [-716, -1039.5], [-700, -1030], [-686, -1024], [-672, -1014], [-666, -1016], [-688, -1042], [-694, -1050], [-706, -1066], [-722, -1062], [-740, -1058], [-790, -1066]], LOWER = [[-756, -1200], [-770, -1198], [-792, -1226], [-792, -1242], [-782, -1236]];
const plaza = (x, z) => inside(CROSS, x, z) || inside(LOWER, x, z) || inside(MID, x, z) || inside(SIDE, x, z) || x > -1000 && x < -936 && z > -1213 && z < -1130 || inside(YARD, x, z) || hypot(x - TUB[0], z - TUB[1]) < 8 || inside(COURT, x, z);

export const clear = cleared([[-990.6, -1192.4], [-959.6, -1122.9], [-966.5, -1126], [-998.4, -1215.7], [-797, -1205], [-751, -1154]], () => {
  W.lone = TUB; W.treeless = (x, z) => hypot(x - TUB[0], z - TUB[1]) > 1.2 && (plaza(x, z) || sky(x, z)); // the one big tree of the round island stays const skip = W.metroSkip; W.metroSkip = (x, z) => hypot(x + 985, z + 1121) < 60 || skip?.(x, z);
  fell((x, z) => plaza(x, z) || sky(x, z) || inside(BANK, x, z) || inside(PAV, x, z) || inside(WEDGE, x, z), [[-970, -1170, 60], [-1000, -1230, 45], [-710, -1115, 65], [-795, -1215, 75], [-800, -1160, 80], [-900, -1198, 25], [-740, -1052, 90]]);
  trees([[-909, -1196.4, 64], [-973.2, -1207.6, 64 + 12], [-968, -1181, 64 + 12], [-985, -1155.6, 64 + 12], [-976.5, -1149.5, 32 + 5], [-988, -1163, 32 + 2], [-990, -1229, 5], [-999, -1240, 2], [-1003, -1249, 0], [-995, -1217, 2], [-1009, -1206, 32 + 8], [-985, -1219, 5], [TUB[0], TUB[1], 32 + 8]]);
  for (const g of W.ground) if (g.k === 1 && (g.box[0] < -963 && g.box[2] > -1000 && g.box[1] > -1216 && g.box[3] < -1160)) g.k = 3; // scraps of lawn round the station: paved, the green stands in the planters and on the terrace
  { const was = W.fenceSkip; W.fenceSkip = P => { for (let i = 0; i < P.length; i += 2) if (!(P[i] > -1012 && P[i] < -968 && P[i + 1] > -1270 && P[i + 1] < -1164)) return !!was?.(P); return true; }; }
  lawn(WEDGE); const lay = (P, k) => { const n = W.ground.length; lawn(P); W.ground[n].k = k; }; lay(COURT, 3); forecourt(lay);
  // no walking through the poet's terrace; the map's steps there are built here in stone
  for (const e of W.edges) { if (e.c < 9 || e.tu || e.br || hypot(e.P[0] + 890, e.P[1] + 1170) > 170) continue; for (let s = 1; s < e.L; s += 2) { const o = [0, 0, 0, 0]; along(e, s, o); const [u, w] = PT.from(o[0], o[1]), t = abs(u) < HW && w > ZB && w < 14.4, st = hypot(o[0] + 752.5, o[1] + 1173) < 9; if (t) e.th = true; if ((t || st) && e.c === 14) e.c = 11; } }
});

// ---------- small tools; o is the Spot's own record ----------
const at = (k, o, x, z, a, f, y) => { k.push(x - o.x, (y ?? W.h(x, z)) - o.y, z - o.z, a); f(); k.pop(); };
// Steps from the ground at b up to the point a, w wide, with cheeks; heights in the world
function flight(k, near, o, a, b, w, ya, yb, col = 0x9d998f, hug = 0, cheek = 0xa39e92, deep = 1.6) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = hypot(dx, dz), n = near ? max(3, round((ya - yb) / .16)) : 4; k.push(a[0] - o.x, 0, a[1] - o.z, atan2(dx, dz)); const q = w / 2, Y = y => y - o.y;
  k.s('concrete', col); for (let i = 0; i < n; i++) { const z0 = L * i / n, z1 = L * (i + 1) / n; let y1 = ya - (ya - yb) * (i + 1) / n; if (hug) for (const u of [-q, 0, q]) for (const z of [z0, z1]) y1 = max(y1, W.h(a[0] + dx * z / L + dz / L * u, a[1] + dz * z / L - dx / L * u) + .05); k.box(-q, q, Y(y1) - .9, Y(y1), z0 - .02, z1, 'bk'); if (near) { k.s('concrete', 0x6f6b63).q([-q, Y(y1), z0 + .004], [q, Y(y1), z0 + .004], [q, Y(y1) + (ya - yb) / n - .03, z0 + .004], [-q, Y(y1) + (ya - yb) / n - .03, z0 + .004]); k.s('concrete', col); } }
  for (const s of [-1, 1]) { const x0 = s * (q + .22) - .22, x1 = x0 + .44, h = .75; k.s('ashlar', cheek); for (const x of [x0, x1]) k.q([x, Y(ya) - deep, 0], [x, Y(yb) - 1.2, L + .3], [x, Y(yb) + h, L + .3], [x, Y(ya) + h, 0], [x === x0 ? -1 : 1, 0, 0]); k.q([x0, Y(yb) - 1.2, L + .3], [x1, Y(yb) - 1.2, L + .3], [x1, Y(yb) + h, L + .3], [x0, Y(yb) + h, L + .3], [0, 0, 1]); k.s('concrete', 0xb9b4a8).q([x0 - .04, Y(ya) + h, 0], [x1 + .04, Y(ya) + h, 0], [x1 + .04, Y(yb) + h, L + .3], [x0 - .04, Y(yb) + h, L + .3], [0, 1, 0]); }
  k.pop();
}
// Cast-iron railing along the kerb: posts with balls, a ring and crossed scrolls in each panel
function castRail(k, near, o, L) {
  for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 2)), P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], Q = (t, y) => { const p = P(t), g = (W.h(...P(0)) * (1 - t) + W.h(...P(1)) * t); return [p[0] - o.x, max(g, W.h(...p) - .05) - o.y + y, p[1] - o.z]; };
    k.s('metal', 0x17181a); for (let j = 0; j < n; j++) { const s = j / n, e = (j + 1) / n, m = (s + e) / 2; if (!clearOf(...P(m), .3)) continue;
      k.bar(Q(s, .98), Q(e, .98), .06).bar(Q(s, .14), Q(e, .14), .05); if (!near) { k.bar(Q(s, -.2), Q(s, 1.1), .1); k.bar(Q(s, .55), Q(e, .55), .25, 3); continue; }
      const p = Q(s, 0); k.cyl(p[0], p[2], p[1] - .3, p[1] + 1.1, .06, .05, 6, false).lathe(p[0], p[2], [[.03, p[1] + 1.1], [.09, p[1] + 1.19], [.03, p[1] + 1.28], [0, p[1] + 1.29]], 6); k.bar(Q(s, .78), Q(e, .78), .035);
      const c = t => s + (e - s) * t; let last; for (let q = 0; q <= 10; q++) { const g = q / 10 * 2 * PI, r = Q(c(.5 + .14 * cos(g)), .46 + .28 * sin(g)); if (last) k.bar(last, r, .03, 3); last = r; }
      for (const [t0, t1] of [[.03, .36], [.64, .97]]) k.bar(Q(c(t0), .16), Q(c(t1), .76), .028, 3).bar(Q(c(t0), .76), Q(c(t1), .16), .028, 3); for (const t of [.2, .8]) k.bar(Q(c(t), .14), Q(c(t), .78), .03, 3); for (let q = 1; q < 8; q++) k.bar(Q(c(q / 8), .78), Q(c(q / 8), .98), .025, 3); } }
}
const scooter = (k, x, y, z, a, c) => { k.push(x, y, z, a); k.s('metal', 0x23272b).box(-.07, .07, .12, .17, -.42, .4, '').bar([0, .15, .4], [0, 1.12, .52], .05).bar([-.24, 1.12, .52], [.24, 1.12, .52], .035); k.s('paint', c).box(-.06, .06, .3, .75, .4, .5, ''); k.s('dark', 0x151515).cyl(0, 0, 0, 0, 0, 0, 3); for (const w of [-.5, .5]) { k.push(0, .11, w, PI / 2); k.prism(Array.from({ length: 8 }, (_, i) => [cos(i / 4 * PI) * .11, sin(i / 4 * PI) * .11]), -.03, .03); k.pop(); } k.pop(); };
// A small painting: sky, hills, a river or roofs, all invented here
const picture = (k, x, y, w, h, z = 0) => { k.s('wood', [0x3a2716, 0x9b7a35, 0xd9d4c6][fl(rnd() * 3)]).box(x - w / 2 - .04, x + w / 2 + .04, y - .04, y + h + .04, z - .03, z, 'k'); const p = [[0x9fc3da, 0x4d6f8f, 0x5d7a3a], [0xe8c27a, 0xb5623a, 0x6f3e2a], [0xc9d8dc, 0x7d8f9a, 0xa9b4a0], [0x2f3f6a, 0x6a4a7a, 0xd8a24a], [0xe9e0c8, 0xb04a3a, 0x5a6a4a]][fl(rnd() * 5)], X0 = x - w / 2, X1 = x + w / 2, m = y + h * (.35 + rnd() * .25), e = z + .004; k.s('paint', p[0]).q([X0, y, e], [X1, y, e], [X1, y + h, e], [X0, y + h, e]); k.s('paint', p[1]).q([X0, y, e + .004], [X1, y, e + .004], [X1, m, e + .004], [X0, m + h * (rnd() - .3) * .5, e + .004]); k.s('paint', p[2]).q([X0, y, e + .008], [X1, y, e + .008], [X1, y + h * rnd() * .3, e + .008], [X0, y + h * .25, e + .008]); if (rnd() > .4) { const q = x + w * (rnd() - .5) * .5; k.s('paint', 0xefe6d2).box(q - w * .07, q + w * .07, y + h * .2, y + h * .45, e + .008, e + .012, 'bk').s('paint', 0xa5432c).q([q - w * .1, y + h * .45, e + .013], [q + w * .1, y + h * .45, e + .013], [q, y + h * .6, e + .013], [q, y + h * .6, e + .013]); } };
const easel = (k, n) => { k.s('wood', 0x6d5338); for (const s of [-1, 1]) k.box(s * 1.05 - .025, s * 1.05 + .025, -.1, 1.75, -.03, .02, ''); k.box(-1.1, 1.1, .3, .35, -.02, .05, '').box(-1.1, 1.1, 1.05, 1.1, -.02, .05, ''); for (const [x, y, w, h] of [[-.7, .38, .55, .55], [0, .38, .7, .5], [.72, .38, .5, .6], [-.6, 1.14, .75, .5], [.35, 1.14, .9, .55]]) picture(k, x, y, w, h, .06); };
const umbrella = (k, near, c, r = 1.7) => { k.s('metal', 0x4a4d4e).cyl(0, 0, -.1, 2.6, .035, .035, 6, false); k.s('paint', c).lathe(0, 0, [[r, 2.15], [0, 2.85]], 8); k.lathe(0, 0, [[0, 2.8], [r, 2.12]], 8); if (!near) return; k.s('wood', 0x7b5a3c).cyl(0, 0, .7, .75, .42, .42, 10); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .5; k.push(sin(a) * .85, 0, cos(a) * .85, a + PI); k.s('metal', 0x2c3032).box(-.2, .2, .42, .46, -.2, .2, '').box(-.2, .2, .46, .85, -.21, -.18, ''); for (const x of [-.18, .18]) for (const z of [-.18, .18]) k.box(x - .015, x + .015, 0, .42, z - .015, z + .015, 'bt'); k.pop(); } };

// ---------- the metro station and its square ----------
function* metro(k, near, o) {
  const Y = v => v - o.y, X = P => P.map(p => [p[0] - o.x, p[1] - o.z]), G = 443.2, c = [-995, -1193.6], inner = f => DRUM.map(p => [c[0] + (p[0] - c[0]) * f - o.x, c[1] + (p[1] - c[1]) * f - o.z]);
  // one tall storey round the escalator hall, upright joints in pale concrete, a plain coping; the flat roof lies as high as the terrace behind (street photographs 2016-2024)
  k.s('ashlar', 0x9b9486).plan(inner(1.012), Y(440.5), Y(G + .9), { lid: 0 }); k.s('concrete', 0xb9b2a2).plan(X(DRUM), Y(G + .8), Y(G + 6), { lid: 0 }); k.s('concrete', 0xc6c0b1).plan(inner(1.03), Y(G + 6), Y(G + 6.7), { lid: 0 }); k.s('concrete', 0xaaa497).plan(inner(1.03), 0, Y(G + 6.7), { side: 0, holes: [inner(.97)] }); k.s('concrete', 0x8b867a).plan(inner(.97), Y(G + 6.2), Y(G + 6.7), { lid: 0 }); k.s('gravel', 0x87837a).plan(inner(.975), 0, Y(G + 6.25), { side: 0 });
  k.s('concrete', 0xa8a294).cyl(-996 - o.x, -1194 - o.z, Y(G + 6.2), Y(G + 7.1), 3.4, 3.4, near ? 24 : 10); k.s('metal', 0x70757a).cyl(-996 - o.x, -1194 - o.z, Y(G + 7.1), Y(G + 7.25), 3.7, 3.7, near ? 24 : 10); yield;
  if (near) for (let i = 0; i + 1 < DRUM.length; i++) { const a = inner(1)[i], b = inner(1)[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 1.2)); for (let j = 0; j < n; j++) { const x = a[0] + (b[0] - a[0]) * j / n, z = a[1] + (b[1] - a[1]) * j / n, t = atan2(x - c[0] + o.x, z - c[1] + o.z); k.push(x, 0, z, t).s('concrete', 0xa39c8c).box(-.09, .09, Y(G + .9), Y(G + 6), -.1, .1, 'btk').pop(); } }
  // the way in: a deep white canopy with the red M and the name, dark glass under it
  k.push(-979.5 - o.x, Y(442.95), -1196.3 - o.z, PI / 2 - .04); k.s('concrete', 0xc9c5ba).box(-6.6, -6, -1.2, 3.7, -1, 3.6, 'b').box(6, 6.6, -1.2, 3.7, -1, 3.6, 'b'); k.s('pave', 0x9a968c).box(-6, 6, -1.2, .06, -1, 3.8, 'b');
  k.s('paint', 0xe9e8e2, .12); for (const [y0, z0, y1, z1] of [[3.55, 4.6, 4.75, 5.1]]) k.q([-7.2, y0, z0], [7.2, y0, z0], [7.2, y1, z1], [-7.2, y1, z1], [0, 0, 1]).q([-7.2, y1, z1], [7.2, y1, z1], [7.2, 5.1, -1.2], [-7.2, 5.1, -1.2], [0, 1, 0]).q([-7.2, y0, z0], [7.2, y0, z0], [7.2, 3.4, -1.2], [-7.2, 3.4, -1.2], [0, -1, 0]); for (const s of [-1, 1]) k.q([s * 7.2, 3.55, 4.6], [s * 7.2, 4.75, 5.1], [s * 7.2, 5.1, -1.2], [s * 7.2, 3.4, -1.2], [s, 0, 0]);
  k.s('paint', 0x1f3f8c, .5).box(-6.4, 6.4, 5.02, 5.16, 4.7, 4.8, ''); letterM(k, 0, 4.95, 4.72, 1.7, .16); board(k, -6.2, -1.3, 3.85, 4.55, 4.96, 20); board(k, 1.3, 6.2, 3.85, 4.55, 4.96, 20);
  k.s('dark', 0x17181a).box(-6, 6, 0, 3.45, .5, .55, 'kb'); k.s('glass', 0x46505a); for (let i = 0; i < 6; i++) { k.r = .75 + rnd() * .2; k.box(-5.8 + i * 1.95, -4.05 + i * 1.95, .1, 2.6, .6, .66, 'kb'); } k.r = 0; k.s('metal', 0xb9bcbd); for (let i = 0; i <= 6; i++) k.box(-5.92 + i * 1.95, -5.84 + i * 1.95, 0, 2.7, .6, .72, 'b'); k.box(-6, 6, 2.6, 2.72, .6, .74, ''); if (near) { k.s('lamp', 0xf4f8ff); k.r = .9; for (const x of [-4, 0, 4]) k.box(x - .9, x + .9, 3.37, 3.41, 1.2, 1.4, 't'); k.r = 0; k.push(-8.2, 0, 3.2); pay(k); k.pop(); } k.pop(); yield;
  // the great wall of rough stone beside it, with a buttress at the corner, coping, climbers and trees on top
  const nb = BANK.length, bank = X(BANK), T = i => BANK[i % nb][2]; for (let i = 0; i < nb; i++) { const a = bank[i], b = bank[(i + 1) % nb]; k.s('ashlar', 0x7c7466).q([a[0], Y(440), a[1]], [b[0], Y(440), b[1]], [b[0], Y(T(i + 1)), b[1]], [a[0], Y(T(i)), a[1]], [(a[0] + b[0]) / 2 + 1005 + o.x, 0, (a[1] + b[1]) / 2 + 1228 + o.z]); if (i < 4) k.s('concrete', 0x9f998c).bar([a[0], Y(T(i)) + .04, a[1]], [b[0], Y(T(i + 1)) + .04, b[1]], .55); }
  k.s('rough', 0x46552f); const mid = [-1005 - o.x, Y(450.6), -1228 - o.z]; for (let i = 0; i < nb; i++) { const a = bank[i], b = bank[(i + 1) % nb]; k.q(mid, mid, [a[0], Y(T(i)) - .1, a[1]], [b[0], Y(T(i + 1)) - .1, b[1]], [0, 1, 0]); }
  k.s('ashlar', 0x958d7e).push(bank[1][0], 0, bank[1][1], .85).box(-1, 1, Y(440.5), Y(451.5), -1, 1).pop(); k.s('concrete', 0xa9a294).push(bank[1][0], 0, bank[1][1], .85).box(-1.12, 1.12, Y(451.5), Y(451.7), -1.12, 1.12).pop(); yield;
  for (const [a, b] of TROUGH) { const l = hypot(b[0] - a[0], b[1] - a[1]), n = 4; k.push(a[0] - o.x, 0, a[1] - o.z, atan2(-(b[1] - a[1]), b[0] - a[0])); for (let i = 0; i < n; i++) { const t = (i + .5) / n, h = W.h(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); k.s('ashlar', 0x9d988c).box(l * i / n, l * (i + 1) / n, Y(h - .6), Y(h + .5), -.55, .55, 'bt').s('concrete', 0xb1aca0).box(l * i / n, l * (i + 1) / n, Y(h + .5), Y(h + .6), -.6, .6, 'b').s('rough', 0x33451f).box(l * i / n + .05, l * (i + 1) / n - .05, Y(h + .55), Y(h + 1.05), -.3, .3, 'b'); } k.pop(); } yield;
  // the poet's terrace: walls, coping, paving, two flights, the low basin in front
  k.push(POET.x - o.x, 0, POET.z - o.z, POET.a); const t = Y(POET.y), low = Y(440), g = (u, w) => Y(W.h(...PT.to(u, w)));
  const F = [[-HW, ZB], [HW, ZB], [HW, ZF], [STAIR + 2.6, ZF], [STAIR - 2.6, ZF], [-STAIR + 2.6, ZF], [-STAIR - 2.6, ZF], [-HW, ZF]]; k.s('ashlar', 0x9f9a8e).plan(F, low, t - .02, { lid: 0 }); k.s('pave', 0xa5a097).plan(F, t - .3, t, { side: 0 });
  k.s('ashlar', 0xa9a498); const para = (x0, x1, z0, z1) => { k.s('ashlar', 0xa19c90).box(x0, x1, t - .4, t + .72, z0, z1).s('concrete', 0xbdb8ac).box(x0 - .07, x1 + .07, t + .72, t + .86, z0 - .07, z1 + .07, ''); };
  para(-STAIR + 2.6, STAIR - 2.6, ZF - .5, ZF); para(-HW, -HW + .5, ZB, ZF - 5); para(HW - .5, HW, ZB, ZF - 3); para(-HW, HW, ZB, ZB + .5); para(STAIR + 2.6, HW, ZF - .5, ZF); para(-HW, -STAIR - 2.6, ZF - .5, ZF);
  k.s('concrete', 0x8f8b80).box(-5.6, 5.6, low, Y(442.9), ZF, 14).s('ashlar', 0xa8a397); k.box(-5.9, 5.9, low, Y(443.35), 13.9, 14.4).box(-5.9, -5.4, low, Y(443.35), ZF, 14).box(5.4, 5.9, low, Y(443.35), ZF, 14); k.s('glass', 0x2d4a52).box(-5.4, 5.4, 0, Y(443.05), ZF, 13.9, 'blrkf'); k.pop();
  for (const s of [-1, 1]) { const a = PT.to(s * STAIR, ZF), b = PT.to(s * STAIR, 14.4); flight(k, near, o, a, b, 4.2, POET.y, W.h(...b) + .02); } yield;
  // sloped planted walls on both flanks
  k.push(POET.x - o.x, 0, POET.z - o.z, POET.a); for (const s of [-1, 1]) { const x0 = s * (HW + .3), x1 = s * (HW + 3.2), y1 = g(x1, 6) + .5; k.s('rough', 0x51632f).q([x0, t + .3, ZB + 1], [x0, t + .3, ZF], [x1, y1, ZF], [x1, y1, ZB + 1], [0, 1, 0]); k.s('ashlar', 0xa19c90).box(min(x1, x1 + s * .4), max(x1, x1 + s * .4), y1 - 2.5, y1 + .12, ZB + 1, ZF); k.q([x0, t - 4, ZF], [x1, t - 4, ZF], [x1, y1, ZF], [x0, t + .3, ZF], [0, 0, 1]).q([x0, t - 4, ZB + 1], [x1, t - 4, ZB + 1], [x1, y1, ZB + 1], [x0, t + .3, ZB + 1], [0, 0, -1]); }
  if (near) { bench(k, -8.6, t, -4, PI / 2); bench(k, -8.6, t, 1, PI / 2); bench(k, 8.6, t, -4, -PI / 2); bench(k, 8.6, t, 1, -PI / 2); for (const s of [-1, 1]) { k.push(s * 5.2, t, ZB + 1.2); planter(k); k.pop(); } } for (const s of [-1, 1]) lamp(k, s * 9.6, t, 6.6, 5, false, s > 0 ? PI : 0); k.pop(); yield;
  castRail(k, near, o, RAIL); yield;
  // kiosks, papers, terminals, a shelf of old books at the foot of the stair, bicycles, scooters
  for (const [x, z, a, w, col, cell] of [[-957.5, -1201.5, -PI / 2 - .3, 3, 0x22382f, 27], [-955.5, -1195.5, -PI / 2 - .3, 2.4, 0x1c2022, 24]]) at(k, o, x, z, a, () => { kiosk(k, near, w, col, cell); k.push(0, 0, -1.12, PI); k.s('wood', 0x2a2a28).box(-w / 2 + .1, w / 2 - .1, .3, 2.35, 0, .03, 'k'); for (let i = 0; i < 4; i++) picture(k, (i % 2 ? .26 : -.26) * w, i < 2 ? .42 : 1.42, w * .42, .8, .06); k.pop(); k.s('metal', 0x2a3a36).lathe(0, 0, [[w * .42, 2.7], [w * .4, 3.05], [w * .26, 3.45], [.1, 3.65], [.03, 4.05], [0, 4.06]], near ? 14 : 6, { soft: 1 }); });
  for (const [x, z] of [[-946.6, -1174], [-946.2, -1172.6]]) at(k, o, x, z, -PI / 2, () => pay(k, 0x2b6c9e)); if (!near) return;
  at(k, o, ...PT.to(13.9, 9.9), POET.a, () => { for (const s of [-1.2, 1.2]) { k.s('wood', 0x4b321e).box(s - 1.1, s + 1.1, -.2, 2.1, -.35, -.3).box(s - 1.1, s - 1.04, -.2, 2.1, -.3, .15).box(s + 1.04, s + 1.1, -.2, 2.1, -.3, .15).box(s - 1.1, s + 1.1, 2.1, 2.16, -.35, .4, ''); for (let j = 0; j < 4; j++) { const y = .35 + j * .45; k.s('wood', 0x6a4a2c).box(s - 1.04, s + 1.04, y - .04, y, -.3, .1, ''); let x = s - 1; while (x < s + .95) { const w = .04 + rnd() * .05; k.s('paint', [0x7a2f28, 0x2f4a66, 0xcfc4a6, 0x3f5a3a, 0x8a6a38, 0x222426][fl(rnd() * 6)]).box(x, x + w - .006, y, y + .22 + rnd() * .12, -.24, -.04, 'bk'); x += w; } } } }); yield;
  at(k, o, -949.5, -1190, 1.3, () => { k.s('metal', 0x9aa0a3); for (let i = 0; i < 7; i++) { const x = -2.7 + i * .9; k.bar([x, -.1, -.35], [x, .8, -.35], .05).bar([x, .8, -.35], [x, .8, .35], .05).bar([x, .8, .35], [x, -.1, .35], .05); } });
  for (let i = 0; i < 9; i++) { const p = PT.to((i < 5 ? -5.4 : 1.2) + i * .8, 15.4); scooter(k, p[0] - o.x, W.h(...p) - o.y + .05, p[1] - o.z, POET.a + .35 + rnd() * .3, [0x2fb36a, 0x2468c9, 0xe5c02c][i % 3]); }
  for (const [x, z, a] of [[-966, -1192, -1.3], [-964, -1186.5, -1.3], [-951, -1178, PI + 1.25], [-948.5, -1171, PI + 1.25]]) at(k, o, x, z, a, () => bench(k, 0, 0, 0, 0)); yield;
  for (const [x, z, a] of [[-968, -1200.5, 1.2], [-967.2, -1204, 1.2], [-962.5, -1185, .9], [-960.2, -1181.6, .9]]) { at(k, o, x, z, a, () => easel(k)); yield; }
}
const metroPlants = () => { const L = { boxball: [], bush: [], geranium: [], ivy: [], hedge: [] }, [x0, z0, y] = [POET.x, POET.z, POET.y]; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) for (const r of [0, 1, 2]) { const f = r / 2, lo = W.h(...PT.to(s * (HW + 3.2), 6)) + .5, p = PT.to(s * (HW + .55 + r * 1.05), ZB + 2 + i * 1.95 + r * .6); if (i < 8 || r < 1) L.bush.push([p[0], (y + .2) * (1 - f * .85) + lo * f * .85 - .15, p[1], i * 2 + r, 1.35 - .15 * r]); }
  for (const s of [-1, 1]) for (const w of [-2.6, 2.6]) { const p = PT.to(s * 3, w); L.boxball.push([p[0], y, p[1], 0, .9]); } for (let i = 0; i < 5; i++) { const p = PT.to(-1.6 + i * .8, 2.7); L.geranium.push([p[0], y, p[1], i, 1]); }
  for (let i = 0; i < 4; i++) { const a = BANK[i], b = BANK[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, n = fl(l / 1.25); let nx = -dz, nz = dx; if ((a[0] + 1005) * nx + (a[1] + 1228) * nz < 0) { nx = -nx; nz = -nz; }
    for (let j = 0; j < n; j++) { const t = (j + .5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = a[2] + (b[2] - a[2]) * t, q = abs(sin(j * 2.3 + i * 5)); L.bush.push([x - nx * (.7 + q), y - .1, z - nz * (.7 + q), j, 1 + .8 * q]); if (i) for (let m = 0; m < 1 + (i > 1 ? 7 : 3) * q; m++) L.ivy.push([x + nx * .14, y - .75 - m * .85, z + nz * .14, atan2(nx, nz), 1.25]); } }
  for (let i = 0; i < 16; i++) { const z = -1204.5 + i * 1.1, x = -973.5; if (abs(z + 1196) > 8.5) L.bush.push([x, W.h(x, z), z, i, 1]); } for (const [a, b] of TROUGH) { const l = hypot(b[0] - a[0], b[1] - a[1]), n = round(l / .95); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; L.hedge.push([x, W.h(x, z) + .5, z, atan2(-(b[1] - a[1]), b[0] - a[0]), 1]); } }
  for (const [x, z] of [[-966, -1158], [-951, -1207]]) L.boxball.push([x, W.h(x, z), z, 0, 1.1]); return L; };

// ---------- the corner house with the rotunda: burger bar below, balcony ring with crossed railing, ribbed dome ----------
function* corner(k, near, o) {
  const N = 14, R = 5.5, b = -1.8, OCH = 0xc79a55, lat = (P, y0, y1) => { k.s('metal', 0x6d7476); for (let i = 1; i < P.length; i++) { const A = P[i - 1], B = P[i], p = (q, y) => [q[0], y, q[1]]; k.bar(p(A, y1), p(B, y1), .08).bar(p(A, y0 + .12), p(B, y0 + .12), .05).bar(p(A, y0), p(A, y1 + .08), .09); if (near) k.bar(p(A, y0 + .12), p(B, y1), .04, 3).bar(p(B, y0 + .12), p(A, y1), .04, 3); } }, ringP = r => Array.from({ length: near ? 41 : 17 }, (_, i, n = near ? 40 : 16) => [sin(i / n * 2 * PI) * r, cos(i / n * 2 * PI) * r]);
  const w = 2 * R * sin(PI / N), d = R * cos(PI / N);
  for (let i = 0; i < N; i++) { const a = (i + .5) / N * 2 * PI, back = cos(a - 3.9) > .55; k.push(0, 0, 0, a).push(0, 0, d);
    k.s('ashlar', OCH).pan(-w / 2, w / 2, b, 4.3, back ? null : { x: 0, y: i % 3 ? .75 : .05, w: 1.6, h: i % 3 ? 2.9 : 3.6, arch: 1, d: .35, fill: i % 3 ? 'win' : 'door', fr: 0x3a2a1c, dr: 0x3c2417, trim: .16, tc: 0xdfc28c }); k.s('concrete', 0xd8c090).box(-w / 2 - .05, w / 2 + .05, 4.2, 4.55, -.05, .22);
    k.s('concrete', 0x3b3a39).box(-w / 2 - .06, -w / 2 + .26, 4.5, 8.7, -.2, .16).box(w / 2 - .26, w / 2 + .06, 4.5, 8.7, -.2, .16); k.s('glass', 0x46505a); for (let j = 0; j < 3; j++) { k.r = .25 + rnd() * .7; k.q([-w / 2 + .2, 4.55 + j * 1.38, 0], [w / 2 - .2, 4.55 + j * 1.38, 0], [w / 2 - .2, 5.93 + j * 1.38, 0], [-w / 2 + .2, 5.93 + j * 1.38, 0]); } k.r = 0; if (near) { k.s('metal', 0x5a5f63); for (const y of [5.9, 7.28]) k.box(-w / 2 + .2, w / 2 - .2, y, y + .1, 0, .06, 'k'); k.box(-.03, .03, 4.55, 8.7, 0, .05, 'kbt'); } k.pop().pop(); if (i % 5 === 4) yield; }
  const n = near ? 36 : 14; k.s('concrete', 0xcfc3a8).lathe(0, 0, [[R, 8.35], [6.6, 8.6], [6.95, 8.7], [6.95, 9.4], [6.8, 9.45], [4.6, 9.45]], n); lat(ringP(6.75), 9.45, 10.6);
  k.s('concrete', 0xd6c49b).lathe(0, 0, [[4.7, 9.4], [4.7, 12.1], [5.15, 12.25], [5.15, 12.6], [4.85, 12.7]], n); k.s('tin', 0x6e767a).lathe(0, 0, [[4.85, 12.7], [4.55, 14], [3.75, 15.3], [2.5, 16.3], [1.1, 16.9], [.35, 17.05], [.3, 17.5], [.12, 17.9], [.04, 18.9], [0, 18.95]], n, { soft: 1 }); yield;
  if (near) { for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, P = [[4.9, 12.7], [4.6, 14], [3.8, 15.3], [2.55, 16.32], [1.15, 16.94]]; k.s('metal', 0x545b5f); for (let j = 1; j < 5; j++) k.bar([sin(a) * P[j - 1][0], P[j - 1][1], cos(a) * P[j - 1][0]], [sin(a) * P[j][0], P[j][1], cos(a) * P[j][0]], .11, 3); } for (let i = 0; i < 12; i++) { k.push(0, 0, 0, i / 12 * 2 * PI).push(0, 0, 4.71); k.r = rnd(); k.s('glass', 0x46505a).box(-.45, .45, 10, 11.7, 0, .03, 'kb'); k.s('paint', 0xe5dfcd).box(-.55, -.45, 9.9, 11.8, 0, .07, 'kb').box(.45, .55, 9.9, 11.8, 0, .07, 'kb').box(-.55, .55, 11.7, 11.82, 0, .08, 'kb'); k.r = 0; k.pop().pop(); } }
  // the plain wing towards the side street and its other side to the avenue
  const P = WING.map(p => [p[0] - o.x, p[1] - o.z]); k.s('plaster', 0xcfa667).plan(P, b, 11); k.s('concrete', 0xd8c090).plan(P.map(p => [p[0] * 1.02, p[1] * 1.02]), 10.6, 11.05); lat([P[0], P[4], P[3], P[2]].flatMap((p, i, L) => i ? [0, 1, 2, 3].map(j => [L[i - 1][0] + (p[0] - L[i - 1][0]) * (j + 1) / 4, L[i - 1][1] + (p[1] - L[i - 1][1]) * (j + 1) / 4]) : [p]), 11.05, 12.1);
  for (const [A, B] of [[P[3], P[2]], [P[2], P[1]]]) { const dx = B[0] - A[0], dz = B[1] - A[1], l = hypot(dx, dz); let a = atan2(-dz, dx); const m = round(l / 2.7), x0 = (A[0] + B[0]) / 2, z0 = (A[1] + B[1]) / 2; if ((sin(a) * x0 + cos(a) * z0) * 1 < 0 && A === P[3]) a += PI; k.push(x0, 0, z0, a); for (let i = 0; i < m; i++) { const x = -l / 2 + l * (i + .5) / m; for (const [y, h, ar] of [[.9, 2.8, 1], [5, 2, 0], [8, 1.9, 0]]) { k.s('plaster', 0xcfa667); k.push(0, 0, .04); k.pan(x - .95, x + .95, y - .2, y + h + .3, { x, y, w: 1.25, h, arch: ar, d: .2, fill: 'win', fr: 0x5a4230, trim: .12, tc: 0xe2cb98 }); k.pop(); } } k.pop(); yield; }
  // awnings, terrace with sunshades behind flower boxes
  if (near) for (let i = 0; i < 5; i++) { const a = .35 + i * .42; k.push(0, 0, 0, a).push(0, 0, 5.6); k.s('paint', 0x8a2a22).q([-.95, 3.75, 0], [.95, 3.75, 0], [.95, 3.1, 1], [-.95, 3.1, 1], [0, 1, 0]).q([-.95, 3.72, 0], [.95, 3.72, 0], [.95, 3.07, 1], [-.95, 3.07, 1], [0, -1, 0]); k.pop().pop(); }
  for (let i = 0; i < 4; i++) { const a = .5 + i * .52, x = sin(a) * 8.6, z = cos(a) * 8.6; if (!free(x + o.x, z + o.z, 1.2)) continue; k.push(x, W.h(x + o.x, z + o.z) - o.y + .05, z, a); umbrella(k, near, 0x7c2a24); k.pop(); } yield;
}
// ---------- pictures and books in front of the Academy ----------
function* gallery(k, near, o) {
  for (let i = -9; i <= 9; i++) { const u = i * 3.1, w = 4.6; if (abs(i) < 1) continue; const p = ACAD.to(u, w); if (!clearOf(...p, 1.4)) continue;
    k.push(p[0] - o.x, W.h(...p) - o.y + .06, p[1] - o.z, 2.5514); if (!near) { k.s('paint', [0x8a6a48, 0x5a6f7a, 0x9a5a3a][abs(i) % 3]).box(-1.05, 1.05, .35, 1.7, -.03, .06, 'b'); k.pop(); continue; }
    if (i % 3) easel(k); else { k.s('wood', 0x6a4a2c).box(-1.1, 1.1, .68, .74, -.4, .4, ''); for (const x of [-1, 1]) k.box(x - .03, x + .03, -.1, .68, -.35, .35, 'bt'); for (let j = 0; j < 26; j++) { k.s('paint', [0x7a2f28, 0x2f4a66, 0xcfc4a6, 0x3f5a3a, 0x8a6a38][j % 5]).box(-1.05 + (j % 13) * .16, -.93 + (j % 13) * .16, .74, .78 + rnd() * .1, j < 13 ? -.3 : .05, j < 13 ? -.05 : .3, 'b'); } } k.pop(); yield; }
}

// ---------- Rose Square ----------
const A0 = YARD[0], LX = 84, ux = (YARD[1][0] - A0[0]) / 84.05, uz = (YARD[1][1] - A0[1]) / 84.05, SQ = (s, t) => [A0[0] + ux * s - uz * t, A0[1] + uz * s + ux * t];   // s along the long side, t away from the river
const ROWS = [[2, 1], [18.2, -1], [23.8, 1], [40, -1]];     // where a row's back line lies, and which way the bays open from it
const bays = () => { const L = []; for (const [t, d] of ROWS) for (let s = 5; s < 74; s += 2.55) { const a = SQ(s + 1.27, t + d * 2.4); if (inside(YARD, ...SQ(s, t + d * 5)) && inside(YARD, ...SQ(s + 2.55, t)) && inside(YARD, ...SQ(s, t)) && inside(YARD, ...SQ(s + 2.55, t + d * 5)) && free(...a, 1.5) && free(...SQ(s + 1.27, t), .4)) L.push([s, t, d]); } return L; };
const MASTS = [[10, 21], [40, 21], [68, 21]];
function* rose(k, near, o) {
  const Q = (s, t, y = .03) => { const p = SQ(s, t); return [p[0] - o.x, W.h(...p) - o.y + y, p[1] - o.z]; }, strip = (s0, s1, t0, t1, y) => { const n = max(1, round(abs(s1 - s0) / 2)), m = max(1, round(abs(t1 - t0) / 2)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n, c = t0 + (t1 - t0) * j / m, d = t0 + (t1 - t0) * (j + 1) / m; k.q(Q(a, c, y), Q(b, c, y), Q(b, d, y), Q(a, d, y), [0, 1, 0]); } };
  // the cobbled middle between two rows of cars, slab pavement along the upper edge
  k.s('rough', 0x6d6a66); strip(4, 76, 18.4, 23.6, .05); yield; k.s('concrete', 0xa9a59b); if (near) for (const t of [18.3, 23.7]) for (let s = 4; s < 76; s += 4) k.bar(Q(s, t, .04), Q(s + 4, t, .04), .16); yield;
  k.s('paint', 0xd9d8d0); if (near) { const B = bays(); for (const [s, t, d] of B) { strip(s - .05, s + .05, t, t + d * 5, .035); if (!B.some(b => b[1] === t && abs(b[0] - s - 2.55) < .1)) strip(s + 2.5, s + 2.6, t, t + d * 5, .035); } } yield;
  // no parking at the garage mouth: red ground in a white frame behind posts
  k.s('paint', 0xa33a2e); strip(72.5, 80, 8, 15, .04); k.s('paint', 0xdeddd6); for (const [a, b, c, d] of [[72.3, 72.55, 8, 15], [79.95, 80.2, 8, 15], [72.3, 80.2, 7.8, 8.05], [72.3, 80.2, 14.95, 15.2]]) strip(a, b, c, d, .05); if (near) for (let i = 0; i < 6; i++) for (const s of [72.4, 80.1]) { const p = Q(s, 8.4 + i * 1.3, 0); k.s('paint', 0xd8682a).cyl(p[0], p[2], p[1] - .1, p[1] + .8, .05, .05, 6); k.s('paint', 0xe8e8e2).cyl(p[0], p[2], p[1] + .4, p[1] + .55, .055, .055, 6, false); } yield;
  for (const [s, t] of MASTS) { const p = Q(s, t, 0); k.s('metal', 0x8f9698).cyl(p[0], p[2], p[1] - .3, p[1] + 14, .2, .1, near ? 10 : 5); for (let i = 0; i < 3; i++) { k.push(p[0], p[1] + 14, p[2], i * 2 * PI / 3); k.s('metal', 0x3a3f42).bar([0, -.2, 0], [0, .1, .9], .08).box(-.35, .35, -.05, .35, .8, 1.05, ''); k.s('lamp', 0xfff3dc); k.r = 1; k.q([-.3, 0, 1.06], [.3, 0, 1.06], [.3, .3, 1.06], [-.3, .3, 1.06]); k.r = 0; k.pop(); } }
  for (let i = 0; i < 12; i++) { const p = Q(8 + i * 6, -.6, 0); if (!free(p[0] + o.x, p[2] + o.z, 1)) continue; k.push(p[0], p[1], p[2], atan2(-uz, ux)); k.s('tin', 0x7a4428).box(-1.1, 1.1, -.4, .75, -.5, .5); k.s('rough', 0x3d2f22).box(-1.02, 1.02, .75, .77, -.42, .42, 'b'); k.pop(); } yield;
  // an old olive tree in a round stone tub
  at(k, o, ...TUB, 0, () => { k.s('ashlar', 0xb3aa98).lathe(0, 0, [[2.5, -.5], [2.5, .45], [2.7, .5], [2.7, .7], [2.25, .72], [2.2, .3]], near ? 28 : 12); k.s('rough', 0x4e5a30).lathe(0, 0, [[2.25, .42], [0, .6]], near ? 18 : 8); if (near) { k.s('rough', 0x6b5d49); for (let i = 0; i < 7; i++) k.bar([sin(i * .9) * .9, .2, cos(i * .9) * .9], [sin(i * .9 + .8) * .22, 1.7 + i * .08, cos(i * .9 + .8) * .22], .3, 5); } }); yield;
  // the wide stairs down to the lower square between rusty planters, and the flat double mouth of the road under the hotel
  const a = STEPS[0], b = STEPS[1], dx = (b[0] - a[0]) / 14.9, dz = (b[1] - a[1]) / 14.9, ya = EDGE, yb = W.h(...b) + .05; flight(k, near, o, a, b, 7, ya, yb, 0xa8a49a, 1, 0xa39e92, 8); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const f = (i + .5) / 4, x = a[0] + (b[0] - a[0]) * f - dz * s * 5.1, z = a[1] + (b[1] - a[1]) * f + dx * s * 5.1, y = ya + (yb - ya) * f; k.push(x - o.x, y - o.y, z - o.z, atan2(dx, dz)); k.s('tin', 0x5e301d).box(-.8, .8, -7.5, .8, -1.5, 1.5); k.pop(); } yield;
  // the mouth of the road under the square itself: radisson.js
}
const rosePlants = () => { const L = { boxball: [], bush: [], mumpot: [] }; for (let i = 0; i < 12; i++) for (const d of [-.6, .6]) { const p = SQ(8 + i * 6 + d, -.6); if (free(...SQ(8 + i * 6, -.6), 1)) L.boxball.push([p[0], W.h(...SQ(8 + i * 6, -.6)) + .28, p[1], i, .95]); } const a = STEPS[0], b = STEPS[1], l = 14.9, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) for (const q of [-.7, .7]) { const f = (i + .5) / 4 + q / l; L.boxball.push([a[0] + dx * l * f - dz * s * 5.1, EDGE + (W.h(...b) + .05 - EDGE) * (i + .5) / 4 + .33, a[1] + dz * l * f + dx * s * 5.1, i, .9]); } return L; };

// ---------- the lower square: striped granite before the arcade. What stands above it, with the overpass and the bicycle: republic.js
function* lower(k, near, o) {
  const v = (p, y) => [p[0] - o.x, y - o.y, p[1] - o.z]; if (!near) return; /* plain paving: bands of dark granite read as broken stairs */
  yield;
}

export function build(ctx) {
  const { group, tex, solids } = ctx, add = (x, z, y, r, show, make, plants) => { const q = { x, z, y, r, show, plants }; q.make = (k, n) => make(k, n, q); group.add(new Spot(q, tex)); }, stop = (L, r = .35, shut) => { for (let i = 1; i < L.length + (shut ? 1 : 0); i++) stopWall(solids, L[i - 1], L[i % L.length], r); };
  add(-968, -1185, 443, 42, 230, metro, metroPlants); add(ROT.x, ROT.z, ROT.y, 18, 260, corner); const g = ACAD.to(0, 4.6); add(g[0], g[1], W.h(...g), 32, 90, gallery); const q = SQ(40, 22); add(q[0], q[1], W.h(...q), 48, 220, rose, rosePlants); add(-778, -1200, 431, 36, 160, lower); republic(group, tex, solids);
  const face = (t, x, y, z, a, w, h, o) => { const m = sign(t, w, h, o); m.position.set(x, y, z); m.rotation.y = a; group.add(m); }; { const a = 1.05, r = 5.95; face('მაკდონალდსი', ROT.x + sin(a) * r, ROT.y + 4.38, ROT.z + cos(a) * r, a, 3.4, .5, { color: '#f0c23a' }); }
  // what stops the wheels
  stop(DRUM, .4, 1); stop(BANK, .5, 1); for (const L of TROUGH) stop(L, .55); stop([[-HW, ZB], [HW, ZB], [HW + 3.4, ZB + 1], [HW + 3.4, ZF], [STAIR + 2.3, 14.4], [-STAIR - 2.3, 14.4], [-HW - 3.4, ZF], [-HW - 3.4, ZB + 1]].map(p => PT.to(...p)), .3, 1); solids.push([ROT.x, ROT.z, 5.6]); stop(WING, .4, 1); solids.push([TUB[0], TUB[1], 2.7]);
  for (let i = 1; i < RAIL.length; i++) { const a = RAIL[i - 1], b = RAIL[i], n = round(hypot(b[0] - a[0], b[1] - a[1]) / 4), p = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let j = 0; j < n; j++) if (clearOf(...p((j + .5) / n), .3)) stop([p(j / n), p((j + 1) / n)], .12); }
  for (const [s, t] of MASTS) solids.push([...SQ(s, t), .25]); for (const p of [[-957.5, -1201.5], [-955.5, -1195.5]]) solids.push([...p, 1.5]);
  // cars in the marked bays, some left empty
  W.lots ||= []; bays().forEach(([s, t, d], i) => { if (abs(sin(i * 12.9898) * 43758.5453 % 1) > .62) return; const [x, z] = SQ(s + 1.27, t + d * 2.5); W.lots.push({ x, z, a: atan2(-uz * d, ux * d) + (i % 5 ? 0 : PI), s: 7100 + i }); });
  for (const [x, z, r] of [[-973, -1197, 10], [-962, -1164, 12], [-950, -1122, 10], [-956, -1201, 6], ...MASTS.map(m => [...SQ(...m), 17]), [-752, -1173, 9]]) spot(x, z, r);
}
export function update() { }
