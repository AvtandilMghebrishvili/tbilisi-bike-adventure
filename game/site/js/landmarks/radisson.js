// Round the Radisson: the land under the car park and the edge of the square, the mouth of the garage road with its basalt wall and the stairs beside it, the hotel's green slope,
// the wall and fence along the lower street and the park beyond. Outlines: OpenStreetMap. Looks: street photographs of 2023-2025. Built with stadium.js's kit; the tower itself is in iveria.js.
import { plate } from '../plaindecks.js';
import { W } from '../world.js';
import { spot } from '../glow.js';
import { Spot, cleared, bench, lawn, trees, free, level } from './stadium.js';
import { wall as stopWall, deck } from '../solids.js';

export const ids = ['radissonyard'];
const { PI, sin, cos, atan2, hypot, min, max, abs, round } = Math;
export const EDGE = 438.25;                       // the square's paving above the mouth
const ST = 431, RD = [-.78, -.63], PN = [.63, -.78], M = [-738.2, -1182.2];       // the street; the way out of the mouth, the way along its front, the middle of the front
const inside = (P, x, z) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) on = !on; } return on; };
const at = (u, w) => [M[0] + PN[0] * u + RD[0] * w, M[1] + PN[1] * u + RD[1] * w];       // u along the front towards the river, w out of the mouth
const HOTEL = { x: -643.6, z: -1153.6, c: cos(-.7872), s: sin(-.7872) }, HL = (x, z) => [(x - HOTEL.x) * HOTEL.c - (z - HOTEL.z) * HOTEL.s, (x - HOTEL.x) * HOTEL.s + (z - HOTEL.z) * HOTEL.c], HW = (u, w) => [HOTEL.x + HOTEL.c * u + HOTEL.s * w, HOTEL.z - HOTEL.s * u + HOTEL.c * w];
const PARKING = [[-694, -1149], [-676, -1149], [-658, -1130], [-653, -1121], [-664, -1111], [-702, -1078], [-713, -1090], [-733, -1112], [-749, -1130], [-750, -1139], [-716, -1171]];
// the low wall with a fence that keeps the lower street from the slope of the park
const PARKWALL = [[-734.6, -1198.8], [-748.1, -1217.1], [-758, -1233], [-768.6, -1250.4], [-777, -1266], [-784.6, -1280.4], [-792.8, -1298.3]];
const DRIVE = [[-731.5, -1199.5], [-724.4, -1202.4], [-715, -1205.3], [-702, -1209.2]];
const SLOPE = [[-712, -1176], [-702.5, -1172], [-683, -1191], [-662, -1213], [-640, -1192], [-632, -1185], [-600, -1154], [-590, -1160], [-562, -1172], [-579, -1163], [-609, -1182], [-629, -1186], [-673, -1231], [-690, -1219], [-707, -1210], [-701, -1205], [-712, -1199], [-714, -1192]];
const FIX = { '-1150': { '-770': 440.5, '-760': 440, '-750': 439.4, '-740': 440.2 }, '-1160': { '-760': 438.6, '-750': 438, '-740': 439, '-730': 440, '-720': 440.6 }, '-1170': { '-760': 434, '-750': 431.4, '-740': 438, '-730': 439, '-720': 440, '-710': 440.7, '-700': 440.8 }, '-1180': { '-760': 432, '-750': 431, '-740': 431, '-730': 437.75, '-720': 439.2, '-710': 440.2, '-700': 440.4 }, '-1190': { '-750': 430.9, '-740': 430.9, '-730': 431, '-720': 434.3, '-710': 436, '-700': 436.6 }, '-1200': { '-740': 431, '-730': 431, '-720': 431.1, '-710': 431.3, '-700': 432.4, '-690': 433 }, '-1210': { '-720': 430, '-710': 430.6, '-700': 430.8 } };

export const clear = cleared([], () => {
  // The height model carries the hotel's own bulk: the forecourt lies level with the lobby (441) and rises gently to Rustaveli, the hill under the tower is taken off
  level(-700, -1140, 95, (x, z, h) => { const f = FIX[z]?.[x]; if (f) return f; { const X = x + 821.8, Z = z + 1220.2, p = -X * .6607 - Z * .7507, q = X * .7507 - Z * .6607; if (p > -96 && p < 2 && q > -24 && q < 14) h = min(h, plate(-p) - (q > -12 ? .1 : 0)); } /* never through the slab of republic.js */ const [u, w] = HL(x, z); if (u > -54 && u < 30 && w < 18 && w > -30) return min(h, 440.6); if (w >= 18 && w < 90 && x > -745 && x < -652 && x + z > -1890) { const t = min(1, max(0, (w - 26) / 58)); return 441 + (max(h, 441) - 441) * t * t * (3 - 2 * t); } return h; });
  const lay = (P, k, yard) => { const n = W.ground.length; lawn(P); W.ground[n].k = k; if (yard) W.ground[n].yard = 1; };
  lay(SLOPE, 2); lay([[-734.6, -1198.8], [-748, -1217], [-768.6, -1250.4], [-784.6, -1280.4], [-793, -1299], [-786, -1321], [-785, -1329], [-775, -1360], [-753, -1334], [-756, -1299], [-707, -1210], [-722, -1204]], 2);
  lay([[-748, -1140], [-733, -1112], [-700, -1078], [-650, -1112], [-645, -1128], [-681, -1166], [-703, -1171], [-714, -1176], [-722, -1194], [-733, -1187], [-751, -1168]], 3); lay(PARKING, 12, 1);
  lay([[-736, -1186], [-747, -1202], [-757, -1217], [-770, -1238], [-785, -1258], [-797, -1290], [-797, -1297], [-792.8, -1298.3], [-784.6, -1280.4], [-768.6, -1250.4], [-748, -1217], [-734.6, -1198.8], [-731.5, -1199.5], [-722, -1203], [-702, -1209.2], [-700, -1204], [-715, -1198], [-731, -1192]], 12, 1); // the street before the tunnel: asphalt
  // pavement round the old telegraph house, grass over the road tunnel beside the hall
  lay([[-701, -1070], [-637, -997], [-628, -1006], [-592, -1040], [-578, -1062], [-582, -1086], [-606, -1105], [-630, -1112], [-651, -1115], [-704, -1074]], 3); lay([[-642, -1127], [-626, -1129], [-609, -1145], [-596, -1132], [-588, -1134], [-560, -1127], [-580, -1118.5], [-604, -1125]], 1);
  lay([[-745, -1174], [-776, -1208], [-793, -1226], [-801, -1234], [-805, -1241], [-798, -1251], [-788, -1240], [-764, -1208], [-756, -1196], [-748, -1186]], 3); lay([[-734, -1190], [-743, -1175], [-749, -1180], [-757, -1195], [-752, -1200], [-741, -1194]], 12, 1);
  // where the garage road lies level with the street it has no walls of its own
  for (const e of W.decks || []) if (e.un && e.c < 9 && e.P[0] < -590 && e.P[0] > -760 && e.P[1] < -1110 && e.P[1] > -1200) e.bare = q => q.x < -726;
  // what the map's walkers must not go through; bank trees
  for (const e of W.edges) { if (e.c < 9 || e.tu || e.br) continue; const x = (e.P[0] + e.P[e.P.length - 2]) / 2, z = (e.P[1] + e.P[e.P.length - 1]) / 2; if (x > -731 && x < -714 && z < -1185 && z > -1198 || x > -759 && x < -745 && z < -1168 && z > -1181) { e.th = true; if (e.c === 14) e.c = 11; } }
  const L = []; let s = 7; const q = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 260 && L.length < 46; i++) { const x = -714 + q() * 150, z = -1228 + q() * 70; if (!inside(SLOPE, x, z)) continue; const [u, w] = HL(x, z); if (u > -59 && u < 34 && w > -35 && w < 22 || !free(x, z, 1.6) || L.some(p => hypot(p[0] - x, p[1] - z) < 5.6)) continue; L.push([x, z, [0, 1, 2, 32 + 2, 5][L.length % 5]]); }
  const woods = W.ground.filter(g => g.k === 2 && g.box[0] < -728 && g.box[2] > -790 && g.box[1] < -1202 && g.box[3] > -1330).map(g => Array.from({ length: g.r[0].length / 2 }, (_, j) => [g.r[0][2 * j], g.r[0][2 * j + 1]]));
  for (let i = 0; i < 200 && L.length < 84; i++) { const x = -790 + q() * 62, z = -1330 + q() * 128; if (!woods.some(P => inside(P, x, z)) || !free(x, z, 2) || L.some(p => hypot(p[0] - x, p[1] - z) < 6)) continue; if (PARKWALL.some((p, j) => j && away(PARKWALL[j - 1], p, x, z) < 2.4)) continue; L.push([x, z, [1, 0, 2, 5][L.length % 4]]); }
  trees(L);
});
function away(a, b, x, z) { const dx = b[0] - a[0], dz = b[1] - a[1], t = min(1, max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return hypot(x - a[0] - dx * t, z - a[1] - dz * t); }

// ---------- pieces; o is the Spot's own record ----------
const cut = (L, step) => { const R = []; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let j = 0; j < n; j++) R.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } R.push(L[L.length - 1]); return R; };
// A wall that follows the land along a line, its top never below the land on either side; with a fence on it
function follow(k, near, o, L, t, h, layer, col, fence) {
  const P = cut(L, near ? 2.4 : 8), n = P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l * t / 2, (b[0] - a[0]) / l * t / 2]; }), g = P.map((p, i) => [-1, 0, 1].map(s => W.h(p[0] + n[i][0] * 2.4 * s, p[1] + n[i][1] * 2.4 * s))), top = g.map(v => max(...v) + h), lo = g.map(v => min(...v) - .8);
  for (let i = 1; i < P.length; i++) { const V = (j, s, y) => [P[j][0] + n[j][0] * s - o.x, y - o.y, P[j][1] + n[j][1] * s - o.z], a = i - 1, b = i; k.s(layer, col); for (const s of [-1, 1]) k.q(V(a, s, lo[a]), V(b, s, lo[b]), V(b, s, top[b]), V(a, s, top[a]), [n[a][0] * s, 0, n[a][1] * s]); k.s('concrete', 0xb3aea2).q(V(a, -1.25, top[a]), V(b, -1.25, top[b]), V(b, 1.25, top[b]), V(a, 1.25, top[a]), [0, 1, 0]); if (near) for (const s of [-1, 1]) k.q(V(a, 1.25 * s, top[a] - .1), V(b, 1.25 * s, top[b] - .1), V(b, 1.25 * s, top[b]), V(a, 1.25 * s, top[a]), [n[a][0] * s, 0, n[a][1] * s]);
    if (fence) { k.s('metal', fence); const A = V(a, 0, top[a]), B = V(b, 0, top[b]), up = (p, y) => [p[0], p[1] + y, p[2]]; k.bar(up(A, 0), up(A, 1.5), .07).bar(up(A, 1.42), up(B, 1.42), .05).bar(up(A, .14), up(B, .14), .05); if (near) { const m = 14; for (let j = 1; j < m; j++) { const t = j / m, p = [0, 1, 2].map(q => A[q] + (B[q] - A[q]) * t); k.bar(up(p, .1), up(p, 1.5), .022, 3); } } else k.bar(up(A, .8), up(B, .8), .1, 3); } }
}
// A solid flight from a (low) to b (high)
function flight(k, near, o, a, b, w, ya, yb, base, col = 0xa29d92) { const l = hypot(b[0] - a[0], b[1] - a[1]), n = near ? max(2, round((yb - ya) / .16)) : 5; k.push(a[0] - o.x, -o.y, a[1] - o.z, atan2(b[0] - a[0], b[1] - a[1])); k.s('concrete', col); for (let i = 0; i < n; i++) { const y = ya + (yb - ya) * (i + 1) / n; k.box(-w / 2, w / 2, base, y, l * i / n, l * (i + 1) / n + (i === n - 1 ? 0 : .02), 'bf').q([-w / 2, y - (yb - ya) / n, l * i / n], [w / 2, y - (yb - ya) / n, l * i / n], [w / 2, y, l * i / n], [-w / 2, y, l * i / n], [0, 0, -1]); if (near) k.s('concrete', 0x77736a).box(-w / 2, w / 2, y - .035, y + .004, l * i / n - .025, l * i / n + .03, 'bk').s('concrete', col); } k.pop(); }
const planter = (k, w, d, h) => { k.s('tin', 0x4c281b).box(-w / 2, w / 2, -.5, h, -d / 2, d / 2); k.s('rough', 0x46582c).box(-w / 2 + .05, w / 2 - .05, h, h + .04, -d / 2 + .05, d / 2 - .05, 'b'); };

const FRONT = 8.4, BACK = -9.5;              // half the mouth's width; how far its roof runs back under the square
const UP = [[-728.6, -1189.2], [-717.6, -1193]], LOW = [[-728.6, -1195.4], [-717.6, -1198.6]];      // the two flights: upper one from the square, lower one from the street
function* mouth(k, near, o) {
  const w = (u, v, y) => { const p = at(u, v); return [p[0] - o.x, y - o.y, p[1] - o.z]; }, flat = (P, y) => P.map(([u, v]) => { const p = at(u, v); return [p[0] - o.x, p[1] - o.z]; }), Y = y => y - o.y;
  // the roof over the last metres of the road: paving above, concrete ribs below
  k.push(M[0] - o.x, -o.y, M[1] - o.z, atan2(RD[0], RD[1]));       // here x runs along the front (towards the stairs), z out of the mouth
  k.s('pave', 0xa9a69e).box(-FRONT - 5, FRONT, EDGE - .25, EDGE, BACK, 0, 'bf'); k.s('pave', 0xa9a69e).box(FRONT, FRONT + 4.6, EDGE - .25, EDGE, BACK, -.6, 'bf'); k.s('rough', 0x6f6257).box(FRONT, FRONT + 4.6, ST - 1, EDGE - .02, BACK, -.5, 'btk').s('concrete', 0xa49f94).box(FRONT, FRONT + 4.6, EDGE, EDGE + .55, -1.7, -.5, 'b'); k.s('concrete', 0x6b675f).box(-FRONT, FRONT, ST + 5.02, ST + 5.1, BACK, .2, 't');
  if (near) { k.s('concrete', 0x7d786f); for (let z = BACK + .6; z < 0; z += 1.5) k.box(-FRONT, FRONT, ST + 4.7, ST + 5.05, z, z + .32, 't'); }
  k.s('concrete', 0x8a857b); for (const s of [-1, 1]) k.box(s > 0 ? 7.35 : -FRONT, s > 0 ? FRONT : -7.35, ST - 1, ST + 5.1, BACK, .1, 'b'); k.box(-.55, .55, ST - .6, ST + 5.1, -5.5, .1, 'b');
  k.s('concrete', 0x77726a).box(-FRONT, FRONT, ST + 3.95, ST + 5.1, -5.6, -5.2, ''); k.s('concrete', 0x5d5a54).box(-FRONT, FRONT, ST - .6, ST - .07, BACK, 0, 'b');       // a beam and a floor hide where the land is cut
  // red steel cheeks, the long white band with plain lettering in the way of a banner, ivy bed on top
  k.s('tin', 0x6e2f22); for (const s of [-1, 1]) k.box(s * 7.75 - .7, s * 7.75 + .7, ST - .6, ST + 5.2, .1, .34, 'b'); k.s('concrete', 0x8d8980).box(-FRONT, FRONT, ST + 5, EDGE + .1, -.5, .3, ''); k.s('paint', 0xe9e8e3, .15).box(-7.7, 7.7, ST + 5.15, EDGE - .15, .3, .4, 'k'); k.s('paint', 0xc9ccc9, .1).box(-7.5, 1.2, ST + 5.3, ST + 5.36, .4, .41, 'k'); k.s('paint', 0xb0b5b6, .12).box(1.5, 5.6, ST + 5.4, EDGE - .4, .4, .415, 'k'); k.s('paint', 0xb3242b, .15).box(5.9, 7.4, ST + 5.4, EDGE - .4, .4, .42, 'k');
  k.s('rough', 0x4a5a30).box(-FRONT, FRONT, EDGE, EDGE + .35, -3, -.3, 'b'); k.s('concrete', 0xa49f94).box(-FRONT, FRONT, EDGE, EDGE + .5, -.3, .3, 'b').box(-FRONT, FRONT, EDGE, EDGE + .45, -3.3, -3, 'b');
  // striped marker and blue arrow before the pier, black and white kerb stones
  k.s('paint', 0xe9e8e2).box(-.16, .16, ST, ST + 1.3, .3, .36, ''); k.s('paint', 0xc3262b, .1); for (let i = 0; i < 4; i++) k.q([-.16, ST + .1 + i * .32, .365], [.16, ST + .22 + i * .32, .365], [.16, ST + .36 + i * .32, .365], [-.16, ST + .24 + i * .32, .365]); k.s('paint', 0x1d5aa8, .2); k.push(0, ST + 1.65, .36); k.prism(Array.from({ length: 14 }, (_, i) => [cos(i / 7 * PI) * .32, sin(i / 7 * PI) * .32]), -.02, .02); k.pop();
  k.s('lamp', 0xfff0d2); k.r = .8; for (const x of [-3.7, 3.7]) for (const z of [-2, -7]) k.box(x - .7, x + .7, ST + 4.62, ST + 4.68, z - .12, z + .12, 't'); k.r = 0; k.pop(); yield;
  // the basalt wall: a curved, bulging front from the mouth round to the stairs, the bank of the square behind it, solid down to the street
  const bend = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = at(FRONT, .2), c = [-731.6, -1193.8], b = [-728, -1194.2], m = 1 - t; bend.push([a[0] * m * m + 2 * c[0] * m * t + b[0] * t * t, a[1] * m * m + 2 * c[1] * m * t + b[1] * t * t]); } bend.push([-722.8, -1195.8], [-717.6, -1197.4]);
  let u = 0; for (let i = 1; i < bend.length; i++) { const a = bend[i - 1], b = bend[i], l = hypot(b[0] - a[0], b[1] - a[1]), h = j => EDGE + .55 - max(0, j - 10) * .9, O = [i > 12 ? -.3 : -.75, 0, -.8], V = (p, y, d = 0) => [p[0] - o.x + O[0] * d, Y(y), p[1] - o.z + O[2] * d]; k.s('rough', 0x6f6257).q(V(a, ST - 1, .35), V(b, ST - 1, .35), V(b, h(i)), V(a, h(i - 1)), O, [[u, 0], [u + l, 0], [u + l, 7], [u, 7]]); if (near) { k.s('rough', 0x685b50); for (let j = 0; j < 1; j++) { const t = .15 + .7 * abs(sin(i * 7.3)), x = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; k.bar(V(x, ST - .4, .36), V(x, h(i) - .35 - 3 * abs(sin(i * 3.1 + j * 5)), .06), .16, 3); } } k.s('concrete', 0x8c867b).bar(V(a, h(i - 1) + .05), V(b, h(i) + .05), .42); u += l; }
  for (const [c, on] of [[0x6f6257, { lid: 0 }], [0x51632f, { side: 0 }]]) k.s('rough', c).plan([...bend.slice(0, 13), [-728.6, -1191.2], ...[[-729.8, -1188.4], [-731, -1186]]].map(p => [p[0] - o.x, p[1] - o.z]), Y(ST - 1), Y(EDGE + .3), on); yield;
  // stairs: up from the street, a landing, back up to the square
  const yl = 434.7; flight(k, near, o, LOW[0], LOW[1], 2.3, ST + .15, yl, ST - 1.5); flight(k, near, o, UP[1], UP[0], 2.3, yl, EDGE, ST - 1.5); k.s('concrete', 0xa29d92).plan([[-717.7, -1191.6], [-717.5, -1199.8], [-714.6, -1200], [-714.4, -1191.2]].map(p => [p[0] - o.x, p[1] - o.z]), Y(ST - 1.5), Y(yl)); k.s('concrete', 0xa29d92).plan([[-728.4, -1187.8], [-729, -1190.6], [-731.6, -1189.5], [-729.4, -1185.5], [-722, -1181.5], [-718, -1184]].map(p => [p[0] - o.x, p[1] - o.z]), Y(ST - 1), Y(EDGE));
  { const hand = (a, b, ya, yb) => { k.s('metal', 0x3a3f42); const V = (t, y) => [a[0] + (b[0] - a[0]) * t - o.x, ya + (yb - ya) * t + y - o.y, a[1] + (b[1] - a[1]) * t - o.z], n = 6; k.bar(V(0, .95), V(1, .95), .06).bar(V(0, .5), V(1, .5), .035); for (let i = 0; i <= n; i++) k.bar(V(i / n, -.1), V(i / n, .95), .045); }; hand([-728.4, -1196.6], [-717.2, -1199.8], ST + .15, yl); hand([-717.2, -1199.8], [-714.6, -1200], yl, yl); hand([-714.6, -1200], [-714.4, -1191.2], yl, yl); hand([-717.4, -1191.8], [-728.2, -1188], yl, EDGE); } yield;
}
const mouthPlants = () => { const L = { bush: [], ivy: [] }; for (let i = 0; i < 17; i++) for (const v of [-.9, -2.2]) { const p = at(-7.9 + i * .98, v); L.bush.push([p[0], EDGE + .2, p[1], i * 1.7 + v, .85 + .3 * abs(sin(i * 2.1 + v))]); } for (let i = 0; i < 11; i++) L.bush.push([-733.6 + (i % 5) * 1.1, EDGE + .15, -1187.6 - (i % 3) * 1.4, i, .9]); for (let i = 0; i < 9; i++) { const x = -719 + i * .7, z = -1189.5 + (i % 3) * 1.6; L.bush.push([x, W.h(x, z) - .1, z, i, 1.3]); } return L; };

// ---------- the lower street's park side ----------
function* lower(k, near, o) {
  follow(k, near, o, PARKWALL, .5, .55, 'ashlar', 0x8d877b, 0x5d6366); yield; follow(k, near, o, DRIVE, .4, .25, 'concrete', 0x99948a, 0x6d7477); yield;
  // the gate of the service drive and two white containers in the yard under the hotel
  for (const [x, z, a, c] of [[-707.5, -1203.6, .28, 0xdcdad2], [-713.6, -1202, .28, 0xcfd2cf]]) { k.push(x - o.x, W.h(x, z) - o.y, z - o.z, a); k.s('paint', c).box(-2.9, 2.9, -.2, 2.55, -1.15, 1.15); k.s('metal', 0x9a9d9b); if (near) for (let i = 0; i < 20; i++) for (const s of [-1, 1]) k.box(-2.8 + i * .29, -2.7 + i * .29, .1, 2.4, s > 0 ? 1.15 : -1.18, s > 0 ? 1.18 : -1.15, ''); k.s('dark', 0x23282b).box(1, 1.9, 1.1, 2, 1.15, 1.19, 'k'); k.pop(); }
  // lamps along the walk
  for (let i = 0; i < 5; i++) { const a = PARKWALL[i], b = PARKWALL[i + 1], x = (a[0] + b[0]) / 2 - 1.2, z = (a[1] + b[1]) / 2 + .6; k.push(x - o.x, W.h(x, z) - o.y, z - o.z, atan2(a[0] - b[0], a[1] - b[1])); k.s('metal', 0x1f2325).cyl(0, 0, -.2, .5, .13, .1, 8).cyl(0, 0, .5, 6.4, .07, .045, 8).bar([0, 6.3, 0], [-1.3, 6.7, 0], .06).box(-1.75, -1.15, 6.66, 6.76, -.12, .12); k.s('lamp', 0xfff0d2); k.r = 1; k.box(-1.7, -1.2, 6.63, 6.66, -.1, .1, 'ktflr'); k.r = 0; k.pop(); } yield;
}
// ---------- the square before the hotel ----------
const KERB = [[-750.5, -1139.5], [-733, -1155.4], [-716.5, -1171.2], [-694, -1149.6], [-677, -1149.6]], LONG = [[-738, -1136.5, 9], [-724.5, -1121.8, 9], [-711, -1107, 9], [-722, -1152, 7], [-701.5, -1130.5, 7]], ALONG = atan2(-(-1152.1 + 1104.3), -731.9 + 685.9), BENCH = [[-742, -1157], [-733, -1165.5], [-724, -1174]];
const BEDS = () => LONG.flatMap(([x, z, l]) => Array.from({ length: round(l / 3) }, (_, i) => { const d = -l / 2 + 1.5 + i * 3; return [x + cos(ALONG) * d, z - sin(ALONG) * d]; })).filter(p => free(...p, 1));
// cars before the hotel's glass front, where the lanes leave room
const ROW = () => [38.4, 47].flatMap(w => Array.from({ length: 26 }, (_, i) => [-51 + i * 2.7, w])).filter(([u, w]) => [[-1.3, -2.6], [1.3, -2.6], [-1.3, 2.6], [1.3, 2.6]].every(d => { const p = HW(u + d[0], w + d[1]); return inside(PARKING, ...p) && free(...p, .3) && !(w > 40 && inside([[-733, -1160], [-658, -1105], [-695, -1068], [-760, -1125]], ...p)); }) && ![[-37, 36.5], [-6, 36.5]].some(m => hypot(m[0] - u, m[1] - w) < 3.2));
function* court(k, near, o) {
  const g = (x, z) => W.h(x, z) - o.y; for (const L of [KERB, [[-749.5, -1131], [-733.5, -1112.6], [-713.5, -1090.6], [-702.5, -1079]]]) { const P = cut(L, near ? 2 : 8); k.s('concrete', 0xa8a398); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if (!free((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .3)) continue; k.bar([a[0] - o.x, g(...a) + .02, a[1] - o.z], [b[0] - o.x, g(...b) + .02, b[1] - o.z], .26); } } yield;
  k.s('paint', 0xd9d8d0); if (near) for (const [u, w] of ROW()) for (const s of [-1.35, 1.35]) { const a = HW(u + s, w - 2.5), b = HW(u + s, w + 2.5); k.bar([a[0] - o.x, g(...a) - .02, a[1] - o.z], [b[0] - o.x, g(...b) - .02, b[1] - o.z], .1, 4); } yield;
  // long rusted troughs with clipped balls between the rows of cars; the parapet along the edge of the square; benches
  for (const [x, z] of BEDS()) { k.push(x - o.x, g(x, z), z - o.z, ALONG); planter(k, 2.96, 1.1, .62); k.pop(); }
  if (near) for (const [x, z] of BENCH) bench(k, x - o.x, g(x, z) + .02, z - o.z, atan2(-.7, -.7)); yield;
  // flower tubs on the hotel's terrace, sunshades of its restaurant towards the park
  for (let i = 0; i < 6; i++) { const p = HW(-57.2, 24 - i * 8.6), y = W.h(...p) - o.y; k.push(p[0] - o.x, max(y, -1.2), p[1] - o.z, -.7872); k.s('concrete', 0x8f8a80).box(-2.1, 2.2, -6, .06, -4.3, 4.3, 'b'); k.s('metal', 0x2f3437); for (const s of [0, 1]) k.box(-2.08, -2.02, .06, 1.1, -4.3 + s * 8.5, -4.2 + s * 8.5, 'b'); k.box(-2.1, -2, 1.04, 1.1, -4.3, 4.3, ''); k.s('glass', 0x5a6a70).box(-2.07, -2.03, .15, 1.02, -4.2, 4.2, ''); if (i % 2 === 0) { k.s('metal', 0x5a5d5e).cyl(0, 0, 0, 2.7, .04, .04, 6, false); k.s('paint', 0xe4dfd2).lathe(0, 0, [[1.9, 2.3], [0, 2.95]], 8).lathe(0, 0, [[0, 2.9], [1.9, 2.27]], 8); } k.pop(); } yield;
}
const courtPlants = () => { const L = { boxball: [] }; for (const [x, z] of BEDS()) for (const d of [-.75, .75]) L.boxball.push([x + cos(ALONG) * d, W.h(x, z) + .12, z - sin(ALONG) * d, x, 1.05 + .2 * sin(d * 2.7 + x)]); return L; };

export function build(ctx) {
  const { group, tex, solids } = ctx, add = (x, z, y, r, show, make, plants) => { const q = { x, z, y, r, show, plants }; q.make = (k, n) => make(k, n, q); group.add(new Spot(q, tex)); }, stop = (L, r = .3) => { for (let i = 1; i < L.length; i++) stopWall(solids, L[i - 1], L[i], r); };
  add(-734, -1184, 434, 18, 230, mouth, mouthPlants); add(-755, -1235, 430, 55, 190, lower); add(-705, -1140, 441, 48, 200, court, courtPlants);
  // floors: the roof over the mouth, the wide stairs beside it, the two flights
  deck(W, at(FRONT + 1.6, -4.6), at(-FRONT - 4.4, -4.6), 9.6, EDGE, EDGE); deck(W, [-747.9, -1167.8], [-757.4, -1178.6], 7, EDGE, W.h(-757.4, -1178.6) + .1); deck(W, [-742.5, -1161.5], [-748.2, -1168.2], 8, max(EDGE, W.h(-742.5, -1161.5)), EDGE);
  { const y = 434.7, c = [-716, -1191.6], d = [-716, -1199.6]; deck(W, UP[1], UP[0], 2.3, y, EDGE); deck(W, UP[0], [-731.2, -1188.3], 3, EDGE, EDGE); deck(W, [-725.5, -1183.5], [-730.8, -1189], 3, EDGE, EDGE); deck(W, c, d, 3, y, y); deck(W, LOW[0], LOW[1], 2.3, ST + .15, y); }
  stop([at(FRONT, .2), [-731.4, -1192.6], [-728, -1194.2], [-717.6, -1197.4]]); stop([[-728.4, -1196.6], [-717.2, -1199.8], [-714.6, -1200], [-714.4, -1191.2]], .15); stop([[-728.2, -1187.9], [-717.4, -1191.6]], .15);
  // Street and square lie above each other here: what stops the wheels depends on which of them the rider is on
  const way = (a, b, w, up) => { const o = [...a, ...b, -99]; o.live = 1; solids.push(o); LIVE.push([o, w, up]); }; LIVE.length = 0; way(at(-FRONT - 4.4, -.55), at(FRONT, -.55), .2, true); for (const u of [-7.9, 7.9]) way(at(u, .1), at(u, -9), .3, false); way(at(0, .1), at(0, -5.5), .45, false); way(at(-FRONT, -.4), at(-FRONT - 4.6, -.4), .3, false);
  stop(PARKWALL, .4); stop(DRIVE, .3); for (const [x, z] of BEDS()) stop([[x - cos(ALONG) * 1.2, z + sin(ALONG) * 1.2], [x + cos(ALONG) * 1.2, z - sin(ALONG) * 1.2]], .55); stop([HW(-59.3, 28), HW(-59.3, -24)], .2);
  W.lots ||= []; ROW().forEach(([u, w], i) => { if (i % 6 === 4) return; const [x, z] = HW(u, w); W.lots.push({ x, z, a: -.7872 + (i % 4 ? 0 : PI), s: 8300 + i }); });
  for (const [x, z, r] of [[-744, -1186, 9], [-733, -1172, 8], [-690, -1150, 14]]) spot(x, z, r);
}
const LIVE = [];
export function update() { const G = globalThis.game, b = G?.st?.walk || G?.bike; if (!b) return; const near = hypot(b.x - M[0], b.z - M[1]) < 40, high = b.y > EDGE - 2; for (const [o, w, up] of LIVE) o[4] = near && up === high ? w : -99; }
