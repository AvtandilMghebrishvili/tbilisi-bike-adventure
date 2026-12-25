// The Philharmonic (Tbilisi Concert Hall, 1971) on its podium, the cinema under it, the stairs from the corner, the bronze Muse (M. Berdzenishvili), the low curved walls round the
// passage, and across Kostava Street the round seats at the mouth of the passage and the wall with the big screen. Plan: OpenStreetMap; looks: street photographs of 2017-2025 (looked at only).
import { W } from '../world.js';
import { Spot, cleared, level, rail, rnd, bench } from './stadium.js';
import { fell } from './oldchurches.js';
import { wall as stopWall, deck } from '../solids.js';
import { soft, skin } from './palace.js';
import { sign } from './iveria.js';
import { wells } from '../world.js';

export const ids = ['muse'];
const { PI, sin, cos, atan2, hypot, max, min, round, ceil, floor } = Math, TAU = 2 * PI;
export const POD = [[-1401.1, -1571.9], [-1355, -1547.3], [-1310.8, -1523.8], [-1290, -1515.1], [-1278.8, -1528.4], [-1276.8, -1539.8], [-1266.3, -1547.7], [-1302.6, -1612.4], [-1322.3, -1639.7], [-1338, -1633.2], [-1397.3, -1595.4]];
const D = { x: -1318.7, z: -1570, r: 35.4 }, TOP = 452.4, O = { x: -1300, y: 446, z: -1560 }, MUSE = { x: -1266.7, z: -1546.1, a: PI / 6, top: TOP + .75 };
const inside = (P, x, z) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) on = !on; } return on; };
const off = (x, z, L) => { let m = 1e9; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], dx = L[i][0] - a, dz = L[i][1] - b, u = max(0, min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz))); m = min(m, hypot(x - a - dx * u, z - b - dz * u)); } return m; };
const STREET = POD.slice(6, 9), BRIDGE = [[-1267.8, -1550.3], [-1245.3, -1562.6]];
// stairs from the corner of the two streets up to the forecourt: middle of the upper edge, way down, width
const ST = { x: -1284.4, z: -1521.75, dx: .764, dz: .645, w: 11 };
// low stone walls that curve round the way down to the passage
const CURVES = [[[-1247.8, -1528], [-1247, -1523.6], [-1247.2, -1519.2], [-1249, -1512.6], [-1252.7, -1507.2], [-1257.7, -1503.4], [-1262.5, -1501.1], [-1266.3, -1499.9]], [[-1266, -1503.7], [-1262.7, -1504.7], [-1259.6, -1506.1], [-1256.3, -1508.7], [-1253.8, -1511.3], [-1252, -1514.2], [-1251.4, -1515.7], [-1251, -1517.6], [-1250.7, -1519.9]]];
// the seats: upper and lower edge of each half
const SEATS = [[[[-1231.3, -1556.2], [-1229.6, -1552.7], [-1227.4, -1550.4], [-1223.2, -1547.5], [-1218.8, -1546.1]], [[-1226.4, -1559], [-1225.2, -1556.6], [-1223.4, -1554.6], [-1220.4, -1552.1], [-1217.8, -1550.8]]], [[[-1213.6, -1545.2], [-1209.4, -1545.3], [-1204.9, -1546.3], [-1199.8, -1550], [-1194.5, -1554.8]], [[-1213.3, -1550.2], [-1209.8, -1550.3], [-1206.4, -1551.6], [-1203, -1554.6], [-1199.6, -1558.3]]]];
const GATE = { x: -1215.6, z: -1550.4 }, SCREEN = [[-1240.7, -1553], [-1223.5, -1562.4]], ISLES = [[-1218.6, -1488.6], [-1228.4, -1494.6], [-1193.5, -1499.2]];
// crossings that street photographs and the open map really show here
const CROSS = [[-1302, -1492], [-1261, -1499], [-1249, -1493], [-1240, -1482], [-1245, -1473], [-1244, -1461], [-1202, -1468], [-1182, -1469], [-1225, -1508], [-1227, -1511], [-1215, -1514], [-1206, -1524], [-1255, -1573], [-1146, -1511], [-1389, -1536], [-1405, -1570]];
const near0 = (x, z) => x > -1395 && x < -1140 && z > -1612 && z < -1455;

export const clear = cleared([], () => {
  const z0 = W.noZebra; W.noZebra = (x, z) => near0(x, z) && !CROSS.some(c => hypot(c[0] - x, c[1] - z) < 6.5) || !!z0?.(x, z);
  // the cycle ways the map draws over the junction are plain asphalt or paving in every photograph: no green paint
  for (const e of W.edges) if (e.c === 10 && near0(e.P[0], e.P[1])) e.c = 11;
  // the wide stairs are built here: not the game's narrow flight along the same line
  const mine = e => { if (e.c !== 14 || e.tu) return false; const x = (e.P[0] + e.P[2 * e.k - 2]) / 2, z = (e.P[1] + e.P[2 * e.k - 1]) / 2; return inside(POD, x, z) || hypot(x - ST.x - 5, z - ST.z - 4) < 7; };
  for (const t of new Set(W.tileEdges)) for (let i = (t?.length || 0); i--;) if (mine(t[i])) t.splice(i, 1);
  // the seats and the gate stand where the game would dig its plain stairwell
  const L = wells(); for (let i = L.length; i--;) if (hypot(L[i].x - GATE.x, L[i].z - GATE.z) < 16) L.splice(i, 1);
  // the forecourt is one level with the hall's floor
  const low = new Map(); for (let x = -1400; x <= -1250; x += 10) for (let z = -1650; z <= -1530; z += 10) if (inside(POD, x, z) && off(x, z, STREET) <= 12) { let m = 1e9, q; for (let i = 1; i < STREET.length; i++) for (let t = 0; t <= 1; t += .05) { const u = STREET[i - 1], v = STREET[i], X = u[0] + (v[0] - u[0]) * t, Z = u[1] + (v[1] - u[1]) * t, d = hypot(X - x, Z - z); if (d < m) { m = d; q = [X, Z]; } } low.set(x + ',' + z, W.h(q[0] + (q[0] - x) / (m || 1) * 3, q[1] + (q[1] - z) / (m || 1) * 3)); }
  const deep = (x, z) => off(x, z, STREET) > 12; level(D.x, D.z, 85, (x, z, h) => low.has(x + ',' + z) ? min(h, low.get(x + ',' + z)) : h); level(D.x, D.z, 62, (x, z, h) => deep(x, z) && (hypot(x - D.x, z - D.z) < D.r + 3 || x > -1322 && inside(POD, x, z)) ? TOP - .12 : x > -1345 && z > -1545 && (inside(POD, x, z) || off(x, z, POD.slice(0, 4)) < 6) ? min(h, TOP - .12) : h);
  const bad = (x, z) => inside(POD, x, z) || off(x, z, [...POD, POD[0]]) < 1.6 || hypot(x - MUSE.x, z - MUSE.z) < 7.5 || off(x, z, [[ST.x, ST.z], [ST.x + ST.dx * 14, ST.z + ST.dz * 14]]) < 7 || off(x, z, SCREEN) < 7 || SEATS.some(s => inside([...s[0], ...[...s[1]].reverse()], x, z)) || hypot(x - GATE.x, z - GATE.z) < 8;
  const t = W.treeless; W.treeless = (x, z) => bad(x, z) || !!t?.(x, z); fell(bad, [[-1330, -1575, 85], [-1215, -1550, 30]]);
});

// ---------- the hall ----------
const loc = (x, z, y = O.y) => [x - O.x, y - O.y, z - O.z];
function* hall(k, near) {
  const n = near ? 84 : 42, X = D.x - O.x, Z = D.z - O.z, T = TOP - O.y, r = D.r, CR = 0xd8d2c4, WH = 0xe6e8e4;
  const pt = (R, a, y) => [X + sin(a) * R, T + y, Z + cos(a) * R], band = (R, y0, y1, col, step = 1, base = 0) => { for (let i = 0; i < n; i += step) { const a = i / n * TAU, b = (i + step) / n * TAU, m = (a + b) / 2; k.s('glass', col); k.r = rnd() * (rnd() < .5 ? .6 : 1); k.q(pt(R, a, y0), pt(R, b, y0), pt(R, b, y1), pt(R, a, y1), [sin(m), 0, cos(m)]); } k.r = 0; };
  const posts = (R, y0, y1, w, col, step = 1, d = w) => { k.s('paint', col); for (let i = 0; i < n; i += step) { const a = i / n * TAU; k.push(X + sin(a) * R, T, Z + cos(a) * R, a).box(-w / 2, w / 2, y0, y1, -d / 2, d / 2, 'bt').pop(); } };
  // ground floor set back behind dark round piers: shop windows and the doors of the foyer
  band(r - 6, -.1, 3.9, 0x5c666a, near ? 2 : 3); if (near) { posts(r - 5.9, -.1, 3.9, .1, 0x2a2d2f, 2, .14); k.s('paint', 0x2a2d2f).lathe(X, Z, [[r - 5.95, T + 2.75], [r - 5.8, T + 2.75], [r - 5.8, T + 2.9], [r - 5.95, T + 2.9]], n); }
  k.s('ashlar', 0x34332f); for (let i = 0; i < 28; i++) { const a = (i + .5) / 28 * TAU; k.cyl(X + sin(a) * (r - 1.6), Z + cos(a) * (r - 1.6), T - 3, T + 4.1, .42, .42, near ? 12 : 6, false); } yield;
  // the open gallery round the first floor
  k.s('concrete', 0x9d978a).lathe(X, Z, [[r - 6, T + 3.9], [r + 1.7, T + 4.1]], n); k.s('plaster', CR, .12).lathe(X, Z, [[r + 1.7, T + 4.05], [r + 1.85, T + 4.15], [r + 1.85, T + 4.95], [r - 1.4, T + 5]], n);
  band(r - 1.4, 5, 8.1, 0x8a9a9c); posts(r - 1.32, 5, 8.1, .16, WH);
  k.s('plaster', CR, .1).lathe(X, Z, [[r - 1.4, T + 8.05], [r + .35, T + 8.15], [r + .35, T + 8.85], [r, T + 8.9]], n); yield;
  // the great window, four panes high
  const H = 2.12; for (let j = 0; j < 4; j++) band(r, 8.9 + j * H, 8.9 + (j + 1) * H, 0x9fb6ba); posts(r + .03, 8.9, 8.9 + 4 * H, near ? .13 : .18, WH, 1, .2); k.s('paint', WH); for (let j = 1; j < 4; j++) { const y = T + 8.9 + j * H; k.lathe(X, Z, [[r, y - .06], [r + .12, y - .06], [r + .12, y + .06], [r, y + .06]], n); } yield;
  // upper gallery, top floor, the thick round cornice, the roof
  const y0 = 8.9 + 4 * H; k.s('plaster', CR, .08).lathe(X, Z, [[r, T + y0 - .05], [r + .5, T + y0], [r + .5, T + y0 + .5], [r - 1.3, T + y0 + .55]], n); band(r - 1.3, y0 + .55, y0 + 3.5, 0x8fa3a6); posts(r - 1.24, y0 + .5, y0 + 3.5, .14, WH, 2);
  const C = [], cy = y0 + 4.15; for (let i = 0; i <= (near ? 12 : 6); i++) { const a = -PI * .62 + i / (near ? 12 : 6) * PI * 1.24; C.push([r + .75 + cos(a) * 1.35, T + cy + sin(a) * 1.05]); } k.s('plaster', 0xc3bdb0, .06).lathe(X, Z, [[r - 1.4, T + cy - 1.05], ...C, [r - 1, T + cy + .95]], n, { soft: 1 });
  k.s('tin', 0x8e918f).lathe(X, Z, [[r - 1, T + cy + .95], [r - 1.6, T + cy + .6], [r * .5, T + cy + 1.8], [0, T + cy + 2.3]], n);
  if (near) { for (const [R, y] of [[r + 1.75, 5], [r + .42, y0 + .5]]) { posts(R, y, y + 1, .045, WH, 1); k.s('paint', WH); for (const h of [.35, .68, 1]) k.lathe(X, Z, [[R - .03, T + y + h - .03], [R + .03, T + y + h - .03], [R + .03, T + y + h + .03], [R - .03, T + y + h + .03]], n); }
    k.s('metal', 0x777c7d); for (let i = 0; i < 9; i++) { const a = i * 2.4, R = 9 + (i * 5 % 17), y = T + cy + 2.1 - R * .04; k.box(X + sin(a) * R - 1, X + sin(a) * R + 1, y - .3, y + 1.1, Z + cos(a) * R - .7, Z + cos(a) * R + .7); } } yield;
  // main doors to the corner, under a thin canopy
  { const a = atan2(ST.x - D.x, ST.z - D.z); k.push(X, T, Z, a); const z = r - 5.8; k.s('concrete', 0xc9c4b8).box(-6.5, 6.5, 3.05, 3.4, z - .2, z + 3.4, ''); k.s('lamp', 0xfff0d2); k.r = .5; for (let i = -2; i < 3; i++) k.box(i * 2.4 - .3, i * 2.4 + .3, 3, 3.05, z + 1.2, z + 1.8, 't'); k.r = 0; for (let i = -3; i <= 3; i++) { k.s('glass', 0x93a0a2); k.r = .75; k.q([i * 1.75 - .8, .1, z + .02], [i * 1.75 + .8, .1, z + .02], [i * 1.75 + .8, 2.6, z + .02], [i * 1.75 - .8, 2.6, z + .02], [0, 0, 1]); k.r = 0; if (near) { k.s('metal', 0xb9bcbc); for (const s of [-.85, 0, .85]) k.box(i * 1.75 + s - .04, i * 1.75 + s + .04, 0, 2.65, z, z + .1); for (const s of [-.14, .14]) k.box(i * 1.75 + s - .02, i * 1.75 + s + .02, .8, 1.5, z + .1, z + .16); k.box(i * 1.75 - .87, i * 1.75 + .87, 2.6, 2.7, z, z + .1); } } k.pop(); } yield;
  yield* podium(k, near, T);
}
function* podium(k, near, T) {
  const DARK = 0x4a4742, P = POD.map(p => [p[0] - O.x, p[1] - O.z]), m = [-1330 - O.x, -1575 - O.z], N = P.length;
  k.s('pave', 0x827c72).plan(P, T - .01, T, { side: 0 });
  for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N], l = hypot(b[0] - a[0], b[1] - a[1]); let yaw = atan2(-(b[1] - a[1]), b[0] - a[0]); if (((a[0] + b[0]) / 2 - m[0]) * sin(yaw) + ((a[1] + b[1]) / 2 - m[1]) * cos(yaw) < 0) yaw += PI;
    const ha = W.h(...POD[i]), hb = W.h(...POD[(i + 1) % N]), lo = min(ha, hb) - O.y; if (i === 3 || i === 2 || lo > T - .1) { k.push((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, yaw); k.s('concrete', 0xb9b2a5).box(-l / 2, l / 2, min(lo, T) - 1.5, T + .01, -.4, 0, 'bk'); k.pop(); continue; }
    k.push((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, yaw); const shop = i === 6 || i === 7;
    if (!shop) { // pale garden wall with a clipped top
      k.s('ashlar', 0xb3aa9a, .02).box(-l / 2 - .1, l / 2 + .1, lo - 1.5, T + .5, -.5, 0); k.s('concrete', 0xcdc6b8).box(-l / 2 - .2, l / 2 + .2, T + .5, T + .64, -.6, .1, ''); }
    else { // a storey of dark shop fronts under a heavy fascia of stone slabs
      const y0 = lo - 1.5, y1 = T - 1.55, bays = round(l / (i === 7 ? 5.6 : 6.4)), w = l / bays; k.s('ashlar', 0x6d665c).box(-l / 2 - .9, l / 2 + .9, y1, T + .12, -1, 1.3, ''); k.s('concrete', 0x918a7d).box(-l / 2 - 1, l / 2 + 1, T + .12, T + .24, -1, 1.4, '');
      k.s('tiles', 0x2b2927).box(-l / 2, l / 2, y0, y1, -2.6, -2.2);
      for (let j = 0; j < bays; j++) { const x0 = -l / 2 + j * w, g = W.h(POD[i][0] + (POD[i + 1][0] - POD[i][0]) * (j + .5) / bays, POD[i][1] + (POD[i + 1][1] - POD[i][1]) * (j + .5) / bays) - O.y; k.s('ashlar', DARK).box(x0 - .4, x0 + .4, y0, y1, -1.5, .5); k.s('pave', 0x6f6a62).box(x0, x0 + w, y0, g + .06, -2.2, .4);
        k.s('tiles', 0x3c3936).box(x0 + .4, x0 + w - .4, g + 3, y1, -2.2, -1.9);
        const lit = rnd(); if (i === 7 && j !== 3) { for (const s of [.3, .7]) { const X = x0 + w * s, c = [0x7a5a2c, 0x3f6f86, 0x8a3040, 0x4c7a56, 0x6a4b86, 0xa58a3a][(j * 2 + (s > .5)) % 6]; k.s('dark', 0x111111).box(X - .85, X + .85, g + .9, g + 3.05, -2.2, -2.08); k.s('paint', c, .55).box(X - .75, X + .75, g + 1, g + 2.95, -2.08, -2.05, 'btlrk'); k.s('paint', 0xe8dcc0, .5).box(X - .5, X + .5, g + 1.25, g + 1.5, -2.05, -2.04, 'btlrk').box(X - .3, X + .3, g + 1.9, g + 2.6, -2.05, -2.04, 'btlrk'); } if (near) { k.s('wood', 0x6b5138).box(x0 + w * .3, x0 + w * .7, g + .42, g + .5, -1.6, -1.1, ''); k.s('metal', 0x222425).box(x0 + w * .34, x0 + w * .36, g, g + .42, -1.6, -1.1).box(x0 + w * .64, x0 + w * .66, g, g + .42, -1.6, -1.1); } }
        else { k.s('glass', 0x59605f); k.r = .5 + lit * .5; k.q([x0 + .5, g + .5, -2.1], [x0 + w - .5, g + .5, -2.1], [x0 + w - .5, g + 2.95, -2.1], [x0 + .5, g + 2.95, -2.1], [0, 0, 1]); k.r = 0; k.s('paint', 0x202223); for (let q = 0; q <= 4; q++) k.box(x0 + .5 + (w - 1) * q / 4 - .04, x0 + .5 + (w - 1) * q / 4 + .04, g, g + 3, -2.1, -2); k.box(x0 + .5, x0 + w - .5, g + .4, g + .52, -2.1, -2, ''); if (i === 6 && j % 3 === 1) k.s('paint', [0xb53a2c, 0x7b3f9a, 0x2f6d5a][j / 3 | 0] || 0xb53a2c, .5).box(x0 + 1.2, x0 + w - 1.2, g + 3.15, g + 3.7, -1.9, -1.84, 'btlrk'); } if (!(j % 4)) yield; }
      k.s('ashlar', DARK).box(l / 2 - .4, l / 2 + .4, y0, y1, -1.5, .5); if (near) rail(k, [-l / 2, T + .2, 1.1], [l / 2, T + .2, 1.1], 1.05, 0xb4b8b6); else k.s('metal', 0xb4b8b6).box(-l / 2, l / 2, T + 1.2, T + 1.26, 1.07, 1.13, ''); }
    k.pop(); yield; }
  // the wide stairs from the corner
  { const a = atan2(ST.dx, ST.dz); let len = 5, y = 0; for (let q = 0; q < 6; q++) { y = W.h(ST.x + ST.dx * len, ST.z + ST.dz * len) - O.y; len = max(2, ceil((T - y) / .155) * .4); } const s = ceil((T - y) / .155), h = (T - y) / s; k.push(ST.x - O.x, 0, ST.z - O.z, a); k.s('pave', 0xc0b9ac); for (let i = 0; i < s; i++) k.box(-ST.w / 2, ST.w / 2, y - 1, T - i * h, i ? i * .4 - .42 : -.4, i * .4 + .02, 'bk'); if (near) { k.s('concrete', 0xe2dccf); for (let i = 0; i < s; i++) k.box(-ST.w / 2, ST.w / 2, T - i * h - .045, T - i * h + .004, i * .4 - .05, i * .4 + .035, 'bk'); } for (const u of [-1, 1]) { k.s('ashlar', 0xb3aa9a).box(u * (ST.w / 2 + .3) - .3, u * (ST.w / 2 + .3) + .3, y - 1.4, y + .55, len - .2, len + .7); const q = u * (ST.w / 2 + .3), A = [q, T + .5, -.3], B = [q, y + .5, len]; for (const v of [-.3, .3]) k.q([q + v, y - 1.4, -.3], [q + v, y - 1.4, len], [q + v, B[1], len], [q + v, A[1], -.3], [v, 0, 0]); k.s('concrete', 0xcdc6b8).q([q - .36, A[1], -.3], [q + .36, A[1], -.3], [q + .36, B[1], len], [q - .36, B[1], len], [0, 1, 0]); }
    if (near) for (const u of [-1.9, 1.9]) { k.s('metal', 0xaeb2b2).bar([u, T + .95, -.2], [u, y + .95, len], .06, 6); for (let i = 0; i < 4; i++) { const t = i / 3; k.bar([u, T + (y - T) * t - .1, len * t], [u, T + (y - T) * t + .95, len * t], .05, 5); } } k.pop(); } yield;
  // glazed foot bridge over Kostava Street: truss sides, dark red underneath
  { const [a, b] = BRIDGE, L = hypot(b[0] - a[0], b[1] - a[1]), yaw = atan2(b[0] - a[0], b[1] - a[1]); k.push((a[0] + b[0]) / 2 - O.x, T + .1, (a[1] + b[1]) / 2 - O.z, yaw); k.s('metal', 0x5a2b2c).box(-1.55, 1.55, -.5, 0, -L / 2, L / 2, ''); k.s('metal', 0xb9bfc0).box(-1.65, 1.65, 2.75, 2.92, -L / 2, L / 2, ''); const m = 10, d = L / m;
    for (const s of [-1, 1]) { for (let j = 0; j < m; j++) { k.s('glass', 0x9fb3b4); k.r = rnd() * .6; const z = -L / 2 + j * d; k.q([s * 1.4, 0, z], [s * 1.4, 0, z + d], [s * 1.4, 2.75, z + d], [s * 1.4, 2.75, z], [s, 0, 0]); k.r = 0; if (near) k.s('metal', 0x5d6a6c).bar([s * 1.5, j % 2 ? 2.65 : .1, z], [s * 1.5, j % 2 ? .1 : 2.65, z + d], .12); } k.s('metal', 0x5d6a6c).box(s * 1.5 - .08, s * 1.5 + .08, 0, .16, -L / 2, L / 2, '').box(s * 1.5 - .08, s * 1.5 + .08, 2.6, 2.76, -L / 2, L / 2, ''); } k.pop(); } yield;
  if (near) { // tubs and benches on the forecourt
    for (const [x, z, a] of [[-1296, -1524.6, .4], [-1290.5, -1536, 1.9], [-1303, -1529, 0], [-1284.5, -1536.5, -.9]]) { if (hypot(x - D.x, z - D.z) < D.r + 2.4) continue; bench(k, x - O.x, T, z - O.z, a); }
    k.s('concrete', 0xa59e90); for (const [x, z] of [[-1294, -1520.2], [-1282, -1533.4], [-1281.4, -1538]]) k.box(x - O.x - .9, x - O.x + .9, T, T + .75, z - O.z - .9, z - O.z + .9); }
}
const plants = () => ({ bush: [[-1294, TOP + .6, -1520.2, 0, .8], [-1282, TOP + .6, -1533.4, 1, .8], [-1281.4, TOP + .6, -1538, 2, .8], ...Array.from({ length: 24 }, (_, i) => { const j = i >> 1, q = i % 2 * 1.5 + 1.1, x = (j < 6 ? -1278 + j * .4 : -1275.6 + (j - 6) * 1.45) + q * (j < 6 ? .95 : .6), z = (j < 6 ? -1529.6 - j * 1.6 : -1540.4 - (j - 6) * 1.1) + q * (j < 6 ? .2 : .8); return [x, W.h(x, z) - .05, z, i % 3, .8 + i % 4 * .1]; })] });

// ---------- the Muse: arms flung wide, a mask in either hand, hair blown aside, cloth from the hip down. In a woman's metres: x to the right as seen from the front, z to the front
const BODY = [
  [-.05, 1.585, .015, -.045, 1.64, 0, .092, .1, 1], [-.05, 1.55, .035, -.05, 1.52, .045, .075, .05, 1], [-.03, 1.5, 0, 0, 1.38, -.01, .052, .066, 1],
  [-.15, 1.365, -.01, .16, 1.37, -.01, .078, .078, 1], [0, 1.33, 0, 0, 1.18, .01, .145, .13, .78], [0, 1.18, .01, -.015, 1.03, .015, .13, .104, .82], [-.015, 1.03, .015, -.045, .82, 0, .102, .15, .88],
  [-.075, 1.245, .085, -.08, 1.235, .1, .066, .062, 1], [.078, 1.25, .085, .083, 1.24, .1, .066, .062, 1], [-.1, .8, -.05, -.1, .78, -.06, .088, .085, 1], [.03, .82, -.05, .03, .8, -.06, .088, .085, 1],
  [-.18, 1.37, 0, -.5, 1.455, .04, .076, .058, 1], [-.5, 1.455, .04, -.775, 1.66, .08, .06, .042, 1], [-.775, 1.66, .08, -.86, 1.72, .1, .036, .03, 1.2], [.18, 1.375, 0, .47, 1.43, .04, .076, .058, 1], [.47, 1.43, .04, .7, 1.67, .08, .06, .042, 1], [.7, 1.67, .08, .76, 1.745, .1, .036, .03, 1.2]];
const HAIR = [[-.02, 1.69, -.03, -.17, 1.7, -.05, .075, .055, 1], [-.17, 1.7, -.05, -.3, 1.66, -.03, .055, .012, 1], [-.03, 1.62, -.06, -.2, 1.6, -.08, .09, .055, 1], [-.2, 1.6, -.08, -.34, 1.55, -.06, .055, .012, 1], [-.03, 1.55, -.07, -.16, 1.5, -.09, .06, .035, 1], [-.16, 1.5, -.09, -.27, 1.46, -.08, .035, .01, 1]];
const MASKS = [[-.9, 1.76, .1, -.92, 1.85, .1, .062, .082, .5], [-.87, 1.82, .14, -.885, 1.79, .15, .018, .02, 1], [.8, 1.79, .1, .83, 1.88, .1, .06, .08, .5], [.835, 1.84, .14, .82, 1.81, .15, .018, .02, 1]];
const CLOTH = [[-.075, .8, .015, .03, .83, .015, .125, .12, .95], [-.09, .78, .02, -.075, .5, .05, .118, .088, 1], [.02, .78, 0, .055, .46, .02, .112, .085, 1], [-.075, .5, .05, .05, .2, .03, .09, .066, 1], [.055, .46, .02, .13, .16, -.03, .088, .07, 1], [-.02, .62, -.03, .1, .22, -.05, .11, .1, .9, 1], [.07, .3, 0, .16, .01, -.01, .095, .15, .95, 1], [.1, .56, -.07, .27, .05, -.12, .05, .1, .7, 1], [-.1, .6, .06, .1, .1, .08, .03, .045, .8]];
const SASH = [[-.17, .95, .05, .12, .9, .09, .035, .04, 1], [-.14, .93, -.08, .13, .91, -.08, .04, .04, 1], [.1, .9, .09, .12, .7, .1, .03, .02, .9], [-.02, .91, .12, -.01, .87, .125, .035, .035, 1], [-.15, 1.32, .06, .13, 1.12, .1, .018, .02, 1]];
const flesh = soft([BODY, HAIR, MASKS, CLOTH, SASH], .075), K = 4.75, scaled = k => new Proxy(k, { get: (o, p) => p === 'v' ? (q, ...r) => o.v([q[0] * K, q[1] * K, q[2] * K], ...r) : typeof o[p] === 'function' ? o[p].bind(o) : o[p], set: (o, p, v) => { o[p] = p === 'c' ? [v[0] * 1.05, v[1] * 1.5, v[2] * 1.55] : v; return true; } }); // the green of old bronze
function* muse(k, near) {
  const o = this;  const lo = min(...[-1.5, 1.5].flatMap(a => [-1.5, 1.5].map(b => W.h(o.x + a, o.z + b)))) - o.y - .8;
  k.s('ashlar', 0x7d776c).box(-1.75, 1.75, lo, -.95, -1.6, 1.6); k.s('concrete', 0x8d877b).box(-1.95, 1.95, -.95, -.8, -1.8, 1.8, ''); k.s('ashlar', 0x54524c).box(-1.2, 1.2, -.82, 0, -1.1, 1.1); yield;
  k.s('metal', 0x5c7a68, .14); yield* skin(scaled(k), near ? .021 : .06, (x, y, z) => { const c = max(0, min(1, (.72 - y) * 2.2)); return flesh(x - .02, y, z) + c * .011 * sin((atan2(z, x - .09 + y * .2) * 1.2 + y * 2.6) * 7) + (y > .74 && y < .92 && z > 0 ? .004 * sin(y * 110) : 0); }, [-1.06, -.02, -.32], [2.04, 2.04, .66]);
}
// ---------- walls, seats, gate and lamps round the junction ----------
const G0 = { x: -1230, y: 446, z: -1525 };
function* ground(k, near) {
  const o = this;  const H = (x, z) => W.h(x, z) - o.y, wall = (L, h, w, col) => { for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], l = hypot(b[0] - a[0], b[1] - a[1]), A = H(...a), B = H(...b), nx = -(b[1] - a[1]) / l * w / 2, nz = (b[0] - a[0]) / l * w / 2, P = (p, s, y) => [p[0] - o.x + nx * s, y, p[1] - o.z + nz * s]; k.s('ashlar', col); for (const s of [-1, 1]) k.q(P(a, s, A - .8), P(b, s, B - .8), P(b, s, B + h), P(a, s, A + h), [nx * s, 0, nz * s]); k.s('concrete', 0xcdc6b8); k.q(P(a, -1.2, A + h), P(b, -1.2, B + h), P(b, 1.2, B + h), P(a, 1.2, A + h), [0, 1, 0]); if (i === 1 || i === L.length - 1) { const [p, y] = i === 1 ? [a, A] : [b, B], s = i === 1 ? -1 : 1; k.q(P(p, -1, y - .8), P(p, 1, y - .8), P(p, 1, y + h), P(p, -1, y + h), [(b[0] - a[0]) * s, 0, (b[1] - a[1]) * s]); } } };
  wall(CURVES[0], .55, .5, 0xb3aa9a); wall(CURVES[1], .75, .5, 0xb3aa9a); yield;
  if (near) for (let i = 1; i < CURVES[1].length; i++) { const p = q => [q[0] - o.x, H(...q) + .75, q[1] - o.z]; rail(k, p(CURVES[1][i - 1]), p(CURVES[1][i]), .75, 0x9aa0a0); } yield;
  // granite seats in rings, wooden boards here and there
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], foot = H(-1213, -1560) - .1;
  for (const [i, [U, V]] of SEATS.entries()) { const top = max(...U.map(p => H(...p))) + .12, n = max(4, ceil((top - foot) / .42)), h = (top - foot) / n;
    for (let j = 0; j < n; j++) { const y = top - j * h; for (let q = 1; q < U.length; q++) { const f = (c, t) => lerp(U[c], V[c], t), a = f(q - 1, j / n), b = f(q, j / n), c = f(q, (j + 1) / n), d = f(q - 1, (j + 1) / n), P = (p, y) => [p[0] - o.x, y, p[1] - o.z], to = [d[0] - a[0], 0, d[1] - a[1]]; k.s('concrete', 0xb5b0a6); k.q(P(a, y), P(b, y), P(c, y), P(d, y), [0, 1, 0]).q(P(d, y - h - .3), P(c, y - h - .3), P(c, y), P(d, y), to); for (const [e, g, s] of [[a, d, q === 1 ? 1 : 0], [b, c, q === U.length - 1 ? -1 : 0]]) if (s) k.q(P(e, foot - .8), P(g, foot - .8), P(g, y), P(e, y), [(a[0] - b[0]) * s, 0, (a[1] - b[1]) * s]);
        if (near && (j * 3 + q + i) % 4 === 0 && j < n - 1) { const w0 = lerp(a, b, .15), w1 = lerp(a, b, .85), v0 = lerp(d, c, .15), v1 = lerp(d, c, .85); k.s('wood', 0xa9753f); for (let s = 0; s < 4; s++) { const t0 = .25 + s * .19, t1 = t0 + .15; k.q(P(lerp(w0, v0, t0), y + .07), P(lerp(w1, v1, t0), y + .07), P(lerp(w1, v1, t1), y + .07), P(lerp(w0, v0, t1), y + .07), [0, 1, 0]); } k.q(P(lerp(w0, v0, .97), y), P(lerp(w1, v1, .97), y), P(lerp(w1, v1, .97), y + .07), P(lerp(w0, v0, .97), y + .07), to); } } } yield; }
  // mouth of the passage: grey concrete cheeks, a dark hall with lit stalls, a hood of riveted steel over it
  { const y = H(GATE.x, GATE.z - 1.5) - .05; k.push(GATE.x - o.x, y, GATE.z - o.z, PI); k.s('concrete', 0x8f8c86).box(-3.2, -2.35, -1, 3.1, -5.2, 0).box(2.35, 3.2, -1, 3.1, -5.2, 0); k.s('dark', 0x17181a).box(-2.35, 2.35, 0, 2.75, -5.2, -1.5, 'b'); k.s('lamp', 0xfff0d2); k.r = .7; for (const x of [-1.2, .1, 1.3]) k.box(x - .25, x + .25, 2.3, 2.34, -1.48, -1.3, 't'); k.r = 0; if (near) for (let i = 0; i < 14; i++) k.s('paint', [0x7c3540, 0x2f4c66, 0xb79a5c, 0x54614a, 0x8a5a7a][i % 5], .12).box(-2.2 + i * .31 + (i > 6 ? .5 : 0), -1.95 + i * .31 + (i > 6 ? .5 : 0), .5 + (i % 3) * .15, 1.75, -1.48, -1.36);
    k.s('metal', 0xaeb1b1); k.q([-3.35, 2.6, .5], [3.35, 2.6, .5], [3.35, 4.1, -.5], [-3.35, 4.1, -.5], [0, .5, 1]).q([-3.35, 4.1, -.5], [3.35, 4.1, -.5], [3.35, 3.2, -5.4], [-3.35, 3.2, -5.4], [0, 1, 0]).q([-3.35, 2.6, .5], [3.35, 2.6, .5], [3.35, 2.6, -5.4], [-3.35, 2.6, -5.4], [0, -1, 0]); for (const s of [-1, 1]) { k.q([s * 3.35, 2.6, .5], [s * 3.35, 2.6, -5.4], [s * 3.35, 3.2, -5.4], [s * 3.35, 4.1, -.5], [s, 0, 0]); } if (near) { k.s('metal', 0x7d8182); for (let i = 0; i <= 14; i++) for (const t of [.08, .92]) { const x = -3.2 + i * .457; k.box(x - .03, x + .03, 2.6 + 1.5 * t - .03, 2.6 + 1.5 * t + .03, .5 - t - .05, .5 - t + .05); } } k.pop(); } yield;
  // the lamps of the square: black masts with a flat disc
  for (const [x, z] of ISLES) { k.push(x - o.x, H(x, z), z - o.z); k.s('metal', 0x17191b).cyl(0, 0, -.3, .4, .22, .2, near ? 12 : 6).cyl(0, 0, .4, 9.2, .13, .1, near ? 10 : 5, false); k.lathe(0, 0, [[.1, 9.1], [1.25, 9.22], [1.3, 9.32], [1.25, 9.4], [0, 9.5]], near ? 24 : 10); k.s('lamp', 0xfff0d2); k.r = .9; k.lathe(0, 0, [[0, 9.09], [1.1, 9.2]].reverse(), near ? 20 : 8); k.r = 0; k.pop(); } yield;
  // the blind wall towards the square, clad in white, with its screen and a dark row of windows below
  { const [a, b] = SCREEN, l = hypot(b[0] - a[0], b[1] - a[1]), yaw = atan2(-(b[1] - a[1]), b[0] - a[0]), g = min(H(...a), H(...b)); k.push((a[0] + b[0]) / 2 - o.x, g, (a[1] + b[1]) / 2 - o.z, yaw); k.s('concrete', 0xd9d8d2, .03).box(-l / 2, l / 2, -1, 15.2, -.3, .35); k.s('dark', 0x1f2224).box(-l / 2 + 2.6, l / 2 - .4, 1.1, 4.2, .3, .42, 'bk').box(-l / 2 + 2.6, l / 2 - .4, 5, 13.8, .3, .55, 'k'); k.s('glass', 0x6f7c80); for (let i = 0; i < 9; i++) { k.r = rnd(); const x = -l / 2 + 2.9 + i * (l - 3.6) / 9; k.q([x, 1.3, .44], [x + (l - 3.6) / 9 - .14, 1.3, .44], [x + (l - 3.6) / 9 - .14, 4, .44], [x, 4, .44], [0, 0, 1]); } k.r = 0;
    const x0 = -l / 2 + 2.9, w = l - 3.6, col = [0x1f4fae, 0x2f6bc4, 0x7a3a9a, 0xb8306c, 0xd2486a, 0xe08a5a], N = near ? 44 : 16, J = near ? 22 : 6; for (let i = 0; i < N; i++) for (let j = 0; j < J; j++) { const t = i / N + .16 * sin(j / J * 5 + i * .11), c = col[max(0, min(5, floor(t * 6)))]; k.s('paint', c, .75); k.q([x0 + w * i / N, 5.25 + 8.3 * j / J, .57], [x0 + w * (i + 1) / N, 5.25 + 8.3 * j / J, .57], [x0 + w * (i + 1) / N, 5.25 + 8.3 * (j + 1) / J, .57], [x0 + w * i / N, 5.25 + 8.3 * (j + 1) / J, .57], [0, 0, 1]); } k.pop(); } yield;
}

const text = (group, s, w, h, x, y, z, a, o) => { const m = sign(s, w, h, o); m.material.alphaTest = .22; m.position.set(x, y, z); m.rotation.y = a; group.add(m); };
export function build(ctx) {
  const { group, tex, solids, place } = ctx, add = q => { const s = new Spot(q, tex); group.add(s); return s; };
  add({ ...O, r: 60, show: 300, make: hall, plants }); add({ x: MUSE.x, y: MUSE.top, z: MUSE.z, a: MUSE.a, r: 3, show: 320, make: muse }); add({ ...G0, r: 38, show: 220, make: ground }); place?.('muse', MUSE.x, MUSE.z, MUSE.top);
  // the name round the edge of the gallery, one word at a time so that it follows the curve; the cinema's on the stone fascia
  { const a = atan2(ST.x - D.x, ST.z - D.z), R = D.r + 1.9; for (const [t, w, u] of [['თბილისის', 6.4, -9.4], ['საკონცერტო', 7.6, -1.1], ['დარბაზი', 5.4, 6.7]]) { const b = a + u / R, d = R + w * w / 8 / R * .35; text(group, t, w, 1.05, D.x + sin(b) * d, TOP + 4.55, D.z + cos(b) * d, b, { color: 0x3a2a1c, font: '900', px: 128 }); } }
  { const [p, q] = [POD[7], POD[8]], b = atan2(-(p[1] - q[1]), p[0] - q[0]), a = sin(b) * (p[0] + 1330) + cos(b) * (p[1] + 1575) < 0 ? b + PI : b, x = (p[0] + q[0]) / 2 + sin(a) * 1.36, z = (p[1] + q[1]) / 2 + cos(a) * 1.36, e = [cos(a), -sin(a)]; text(group, 'კინოთეატრი ამირანი', 10.5, 1.05, x - e[0] * 5.6, TOP - .72, z - e[1] * 5.6, a, { font: '800', px: 128 }); text(group, 'AMIRANI CINEMA', 8, .95, x + e[0] * 5.4, TOP - .72, z + e[1] * 5.4, a, { font: '800', px: 128 }); }
  // what stops a wheel
  const ring = Array.from({ length: 29 }, (_, i) => [D.x + sin(i / 28 * TAU) * (D.r - 5.6), D.z + cos(i / 28 * TAU) * (D.r - 5.6)]), line = (L, r) => { for (let i = 1; i < L.length; i++) stopWall(solids, L[i - 1], L[i], r); };
  line(ring, .4); line(POD.slice(4, 10), .5); const u = ST.w / 2 + .3, n = [ST.dz, -ST.dx]; for (const s of [-1, 1]) line([[ST.x + n[0] * u * s, ST.z + n[1] * u * s], [ST.x + n[0] * u * s + ST.dx * 7, ST.z + n[1] * u * s + ST.dz * 7]], .3); line([POD[3], [ST.x + n[0] * u, ST.z + n[1] * u]], .3); line([POD[4], [ST.x - n[0] * u, ST.z - n[1] * u]], .3);
  solids.push([MUSE.x, MUSE.z, 1.9]); for (const L of CURVES) line(L, .3); for (const [U, V] of SEATS) { line(U, .3); line(V, .3); } for (const s of [-2.8, 2.8]) stopWall(solids, [GATE.x + s, GATE.z], [GATE.x + s, GATE.z + 5], .45); stopWall(solids, [GATE.x - 2.8, GATE.z + 1.6], [GATE.x + 2.8, GATE.z + 1.6], .3); for (const p of ISLES) solids.push([...p, .3]);
  { let len = 5, y = 0; for (let q = 0; q < 6; q++) { y = W.h(ST.x + ST.dx * len, ST.z + ST.dz * len); len = max(2, ceil((TOP - y) / .155) * .4); } deck(W, [ST.x - ST.dx * .5, ST.z - ST.dz * .5], [ST.x + ST.dx * (len + .3), ST.z + ST.dz * (len + .3)], ST.w, TOP, y); }
}
export const update = () => { };
export const lab = async ({ scene, tex, ground, p }) => { const { land } = await import('./narikala.js'), w = await import('../world.js'); await w.load(() => { }); w.index(); for (const _ of clear); await land(scene, tex, ...(p.box || [-1400, -1660, -1180, -1470]), ground); const g = new (await import('../../lib/three.module.js')).Group(); scene.add(g); build({ group: g, tex, solids: [] }); return () => { }; };
