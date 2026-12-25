// The descent from Vera Park to Heroes' Square and the start of the flyover on Queen Tamar Avenue: Kostava 49 being rebuilt behind its old front, the red brick silk factory, the cleared lot before it,
// and planted slopes where the open map's yard lanes and stairs had left stumps. Plans: OpenStreetMap (ODbL). Looks: street photographs of 2017-2024 and newspapers of 2025-2026 (looked at only). notes/w8-heroes.md
import * as T from '../../lib/three.module.js';
import { W, rand } from '../world.js';
import { wall as stopWall } from '../solids.js';
import { aside, beside, Spot, cleared, trees, lawn, free, inHouse } from './stadium.js';
import { fell } from './oldchurches.js';

const { hypot, min, max, floor, round, atan2, sin, cos, PI } = Math;
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const lay = (k, P) => { const n = W.ground.length; lawn(P); W.ground[n].k = k; };
const toLine = (L, x, z) => { let d = 1e9; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], ex = L[i][0] - ax, ez = L[i][1] - az, t = min(1, max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); d = min(d, hypot(x - ax - ex * t, z - az - ez * t)); } return d; };

// ---------- plans
const K49 = [[-1406.7, -1885.8], [-1397.6, -1889.8], [-1396.4, -1892.2], [-1346.3, -1925.3], [-1367.5, -1958.9], [-1433.4, -1932.7], [-1428, -1920.9], [-1430.5, -1919.8], [-1416.6, -1890.2], [-1412.9, -1886], [-1410.9, -1885.5]];
const LOT = [[-1411, -1875], [-1439, -1938], [-1432, -1941], [-1434, -1947], [-1428, -1949], [-1376, -1972], [-1358, -1946], [-1346.5, -1928.7], [-1394, -1887]], CRANE = [-1399, -1954.5];
const MILL = [[-1323.4, -2019.2], [-1374.5, -2050.9], [-1385.2, -2033.6], [-1334.2, -2002]], SHOP = [[-1388.4, -2033.9], [-1381.1, -2049.8], [-1404.1, -2060.3], [-1411.6, -2044.1], [-1402.5, -2040], [-1406.5, -2031.4], [-1401.5, -2029.1], [-1397.4, -2038]];
// the cleared lot: hoarding along the highway, iron pickets along Kostava Street
const BOARDS = [[-1344, -2100.6], [-1376, -2111.6], [-1443, -2131.6], [-1494, -2141.4], [-1508, -2139.8], [-1520, -2129], [-1529.5, -2119.5]], PICKET = [[-1529.5, -2119.5], [-1532.5, -2102.5], [-1512, -2070], [-1482, -2026.5], [-1462, -2001], [-1455, -1983]];
const FIELD = [[-1344, -2099], [-1376, -2110], [-1443, -2130], [-1494, -2140], [-1507, -2138], [-1527, -2118], [-1525, -2106], [-1498, -2074], [-1470, -2058], [-1420, -2036], [-1400, -2064], [-1372, -2060], [-1330, -2040], [-1318, -2060]];
const HILL = [[-1455, -1983], [-1462, -2001], [-1482, -2026], [-1512, -2070], [-1530, -2101], [-1525, -2106], [-1498, -2074], [-1470, -2058], [-1420, -2036], [-1398, -2024], [-1390, -2030], [-1335, -1998], [-1318, -1985], [-1356, -1950], [-1377, -1974], [-1430, -1951], [-1440, -1983]];
const YARD = [[-1456.5, -1896.5], [-1462, -1909], [-1467, -1920], [-1476, -1945], [-1482, -1954], [-1489, -1953], [-1497, -1945], [-1509, -1927], [-1498, -1913], [-1484, -1914], [-1473, -1897], [-1463, -1891]], BEAM = [[-1457, -1886], [-1462, -1903], [-1465, -1911], [-1478, -1952]];                                                                                                       // between the two legs of Nikoladze Street
// both sides of the flyover's start: the bank of the circus hill on the left, the bank under the school on the right
const RIGHT = [[-1446, -2384], [-1470, -2362], [-1490, -2342], [-1514, -2323], [-1526, -2318], [-1556, -2318], [-1560, -2329], [-1562, -2360], [-1550, -2392], [-1528, -2398], [-1500, -2398], [-1478, -2414], [-1452, -2412], [-1434, -2398]];
const LEFT = [[-1478, -2320], [-1437, -2362], [-1405, -2394], [-1392, -2380], [-1405, -2350], [-1418, -2318], [-1424, -2307], [-1474, -2302.5]], LEFT2 = [[-1480, -2293], [-1424, -2298], [-1420, -2280], [-1436, -2255], [-1470, -2247], [-1488, -2263], [-1496, -2272], [-1493, -2282]], PLAZA = [[-1474, -2292.6], [-1474, -2303.4], [-1486, -2305], [-1497, -2301], [-1497, -2292], [-1486, -2290]];
// lanes, stairs and paths that end nowhere or lie behind a hoarding today: [edge, x, z of its first point]
const GONE = [[32092, -1469, -2089], [32104, -1461, -2111], [32096, -1392, -2025], [32005, -1364, -1995], [27956, -1552, -2350], [32215, -1551, -2331], [32220, -1480, -2377], [32190, -1485, -2292], [32209, -1479, -2298], [32195, -1495, -2286], [32206, -1485, -2301], [32207, -1488, -2297]];

function plant() {
  const R = rand(4901), out = [], put = (x, z, k, m = 1.4, gap = 3.4) => { if (free(x, z, m) && !inHouse(x, z) && !out.some(q => hypot(q[0] - x, q[1] - z) < gap)) out.push([x, z, k]); };
  fell((x, z) => inside(LOT, x, z) || inside(FIELD, x, z) || inside(HILL, x, z) || inside(RIGHT, x, z) || inside(LEFT, x, z) || inside(LEFT2, x, z) || inside(YARD, x, z) || inside(PLAZA, x, z), [[-1440, -2180, 420]]);
  // a wood hides the slope: planes and maples below, cypresses and pines above
  const wood = (P, n, kinds, m) => { const X = P.map(p => p[0]), Z = P.map(p => p[1]), a = min(...X), b = max(...X), c = min(...Z), d = max(...Z); for (let i = 0; i < n; i++) { const x = a + (b - a) * R(), z = c + (d - c) * R(); if (inside(P, x, z)) put(x, z, kinds[floor(R() * kinds.length)], m, 4.6); } };
  wood(HILL, 420, [0, 2, 2, 3, 3, 45, 43], 1.6); wood(RIGHT, 380, [0, 2, 3, 3, 2, 45, 75], 2.6); wood(LEFT, 170, [0, 2, 3, 3, 75, 43], 2.6); wood(LEFT2, 90, [0, 2, 3, 75], 2.6); wood(YARD, 60, [0, 2, 3], 1.2); trees(out);
}
export const ids = ['w8heroes'];
let ok = false; const HOMES = [K49, MILL, SHOP];
export const clear = cleared([], () => {
  const was = W.fenceSkip, near = (P, L, d) => { for (let i = 0; i < P.length; i += 2) if (toLine(L, P[i], P[i + 1]) > d) return false; return true; }; const foot = P => { for (let i = 0; i < P.length; i += 2) if (P[i] < -1518 || P[i] > -1424 || P[i + 1] < -2322 || P[i + 1] > -2262) return false; return true; }; W.fenceSkip = P => { if (near(P, BEAM, 2.5) || foot(P)) return true; let a = 1; for (let i = 0; i < P.length && a; i += 2) { const x = P[i], z = P[i + 1]; a = x > -1545 && x < -1340 && z > -2146 && z < -1935 && !(x < -1484 && z > -2056 && x < -1500 + (z + 2056) * .3) && (toLine([...BOARDS, ...PICKET], x, z) < 5 || inside(LOT, x, z) || toLine([...LOT, LOT[0]], x, z) < 3 || inside(HILL, x, z)); } return !!a; }; const mine = W.fenceSkip; W.lineSkip = mine; W.fenceSkip = P => mine(P) || !!was?.(P);
  const B = W.b; for (let i = 0; i < B.n; i++) if (B.x[i] > -1420 && B.x[i] < -1330 && B.z[i] > -2070 && B.z[i] < -1890 && HOMES.some(P => inside(P, B.x[i], B.z[i]))) B.kind[i] = 8;
  for (const [i, x, z] of GONE) { const e = W.edges[i]; if (e && hypot(e.P[0] - x, e.P[1] - z) < 4) e.tu = 2; }
  lay(6, FIELD); lay(10, [[-1344, -2098], [-1376, -2109], [-1440, -2128], [-1452, -2118], [-1400, -2092], [-1352, -2076]]); lay(2, HILL); lay(6, LOT); lay(1, YARD); lay(2, RIGHT); lay(2, LEFT); lay(1, LEFT2); lay(3, PLAZA);
  const nf = W.noFence; W.noFence = (x, z) => x > -1514 && x < -1424 && z > -2330 && z < -2250 || !!nf?.(x, z);   // walls beside the paths that are gone
  const t = W.treeless; W.treeless = (x, z) => inside(PLAZA, x, z) || !!t?.(x, z); plant(); ok = true;
});

// ---------- parts. Everything is made in the frame of its Spot (no turn): x, z less the middle
const len = (a, b) => hypot(b[0] - a[0], b[1] - a[1]), rel = (P, o) => P.map(p => [p[0] - o.x, p[1] - o.z]);
const area = P => { let a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a / 2; };
// f(l) draws on a wall from a to b: x along it from its middle, z towards the outside
const side = (k, a, b, sg, y, f) => { const l = len(a, b), nx = (b[1] - a[1]) / l * sg, nz = -(b[0] - a[0]) / l * sg; k.push((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, atan2(nx, nz)); f(l); k.pop(); };
const shrink = (P, d) => { const sg = area(P) > 0 ? 1 : -1, n = P.length; return P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = hypot(...u), lv = hypot(...v), m = [-(u[1] / lu + v[1] / lv) * sg, (u[0] / lu + v[0] / lv) * sg], q = hypot(...m) || 1; return [p[0] + m[0] / q * d, p[1] + m[1] / q * d]; }); };

// the ceiling under a floor, looking down
const under = (k, P, y) => { if (area(P) < 0) P = [...P].reverse(); const V = P.map(p => k.v([p[0], y, p[1]], 0, -1, 0, p[0], p[1])); for (const [a, b, c] of T.ShapeUtils.triangulateShape(P.map(p => new T.Vector2(p[0], p[1])), [])) k.I.push(V[a], V[b], V[c]); };
// Kostava 49: the old stone front with its deep arches stands along the street, behind it nine floors of bare concrete
const FRONT = [[5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 0], [0, 1]];
function* rebuild(k, near) {
  const P = rel(K49, this), sg = area(P) > 0 ? 1 : -1, FL = 3.7, IN = shrink(P, 1.6), H = 24.4, N = 9;
  // floors, columns, stair towers
  for (let f = 0; f <= N; f++) { k.s('concrete', f % 2 ? 0xa8a49b : 0xb0aca3).plan(f > 6 ? shrink(P, 4) : IN, f * FL - .32, f * FL); if (f) { k.s('concrete', 0x77736c); under(k, f > 6 ? shrink(P, 4) : IN, f * FL - .32); } if (f % 3 === 2) yield; }
  const deep = shrink(P, 5), step = near ? 6.2 : 9.3; k.s('concrete', 0x9b978e); for (let x = -46; x < 46; x += step) for (let z = -40; z < 40; z += step) if (inside(deep, x, z)) k.box(x - .28, x + .28, 0, N * FL, z - .28, z + .28); yield;
  for (const [x, z] of [[18, 4], [-22, 8]]) k.s('concrete', 0x8d8981).box(x - 3.4, x + 3.4, 0, N * FL + 3.4, z - 3, z + 3);
  // light steel frame over the upper terrace
  for (const [x, z, w, d, h, c] of [[-6, -10, 2.4, 1.2, 1.2, 0x9b7f56], [6, 12, 6, 1, .7, 0x6d5a4c], [-14, 14, 1.4, 1.4, 1.5, 0xb9b2a2], [2, -2, 1.4, 1.4, 1.5, 0xb9b2a2], [26, 14, 5, 2.4, .5, 0x9b7f56], [-28, 0, 3, 2, 2.3, 0x3f6f94]]) if (inside(shrink(P, 6), x, z)) k.s('wood', c).box(x - w / 2, x + w / 2, N * FL, N * FL + h, z - d / 2, z + d / 2); if (near) { k.s('metal', 0x6b4a3a); for (let x = -46; x < 46; x += step) for (let z = -40; z < 40; z += step) if (inside(shrink(P, 7), x, z)) for (const [u, v] of [[-.2, -.2], [.2, .2], [.2, -.2], [-.2, .2]]) k.bar([x + u, N * FL, z + v], [x + u, N * FL + 1.3, z + v], .04, 3); }
  k.s('metal', 0x8d9294); const T9 = shrink(P, 6), top = N * FL; T9.forEach((a, i) => { const b = T9[(i + 1) % T9.length], l = len(a, b); if (l < 5) return; k.bar([a[0], top + 3, a[1]], [b[0], top + 3, b[1]], .22); const n = round(l / 5); for (let j = 0; j < n; j++) { const t = j / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; k.bar([x, top - .1, z], [x, top + 3, z], .16); } });
  yield;
  // edges of the open floors: boards and orange net between posts, not everywhere
  if (near) for (let f = 1; f < N; f++) { const Q = f > 6 ? shrink(P, 4.1) : shrink(P, 1.7); for (let i = 1; i < 5; i++) { const a = Q[i], b = Q[i + 1]; if (len(a, b) < 6) continue; side(k, a, b, sg, f * FL, l => { k.s('metal', 0x7d8284); for (let x = -l / 2; x < l / 2; x += 3.1) k.box(x, x + .05, 0, 1.1, -.08, -.03); k.s('paint', (f * 3 + i) % 4 ? 0xc9b27c : 0xd2622a).box(-l / 2, l / 2, .95, 1.08, -.06, -.03).box(-l / 2, l / 2, .45, .56, -.06, -.03); }); } if (f % 3 === 0) yield; }
  // the front that stays
  for (const [i, j] of FRONT) { const a = P[i], b = P[j]; side(k, a, b, sg, 0, l => {
    const wide = l > 7, n = wide ? round(l / 4.1) : 1, w = l / n; for (let c = 0; c < n; c++) { const x0 = -l / 2 + c * w, x1 = x0 + w, m = (x0 + x1) / 2;
      if (l < 3) { k.s('ashlar', 0xbca684).pan(x0, x1, -3, H - 1.1); continue; }
      k.s('ashlar', 0xa8906c).pan(x0, x1, -3, .6); k.pan(x0, x1, .6, 6.8, { x: m, y: .6, w: min(2.7, w * .66), h: 5.3, arch: 1, d: 1.1, fill: 'dark' }); k.s('ashlar', 0xc2ad8b);
      for (let f = 0; f < 4; f++) k.pan(x0, x1, 6.8 + f * 4.1, 10.9 + f * 4.1, { x: m, y: 7.9 + f * 4.1, w: min(1.7, w * .45), h: 2.4, d: .45, fill: (c * 7 + f * 3 + i) % 5 ? 'dark' : 'win', trim: near ? .18 : 0, tc: 0xcdbb9c }); }
    k.s('ashlar', 0xcfbf9f).box(-l / 2, l / 2, 6.6, 7, -.2, .28, 'k').box(-l / 2, l / 2, H - 1.3, H - .8, -.3, .75, 'k').box(-l / 2, l / 2, H - .8, H + .3, -.5, .15); k.s('ashlar', 0x9c8868).box(-l / 2, l / 2, -2.5, H, -.9, -.88); }); yield; }
  // tubes and boards of a scaffold on the long side of the front
  if (near) side(k, P[7], P[8], sg, 0, l => { for (let x = -l / 2 + 1; x <= l / 2 - 1; x += 2.5) { k.s('metal', 0x9aa0a2).bar([x, -.5, .8], [x, 21, .8], .055, 3).bar([x, -.5, 1.9], [x, 21, 1.9], .055, 3); } for (let f = 1; f < 10; f++) { const y = f * 2.05; k.s('wood', 0x9c7a4e).box(-l / 2 + 1, l / 2 - 1, y, y + .05, .8, 1.9, ''); k.s('metal', 0x9aa0a2).bar([-l / 2 + 1, y + 1, 1.92], [l / 2 - 1, y + 1, 1.92], .045, 3); if (f % 3 === 1) k.bar([-l / 2 + 1, y, 1.95], [-l / 2 + 8, y + 6, 1.95], .045, 3); } });
  yield;
}
// tower crane, red cab and short arm, white long arm to the west
function* crane(k, near) {
  const H = 50, a = -1.9, w = .85, lat = (y0, y1) => { const n = near ? round((y1 - y0) / 2.4) : 8; for (const [x, z] of [[-w, -w], [w, -w], [w, w], [-w, w]]) k.bar([x, y0, z], [x, y1, z], near ? .16 : .26, 3); for (let i = 0; i < n; i++) { const p = y0 + (y1 - y0) * i / n, q = y0 + (y1 - y0) * (i + 1) / n; for (const [u, v] of [[-w, 1], [w, 1], [-w, 0], [w, 0]]) v ? k.bar([-w, i % 2 ? p : q, u], [w, i % 2 ? q : p, u], .08, 3) : k.bar([u, i % 2 ? p : q, -w], [u, i % 2 ? q : p, w], .08, 3); } };
  k.s('concrete', 0xa5a29a).box(-3, 3, -2, .7, -3, 3); k.s('paint', 0xe2e1da); lat(.5, H); yield; k.push(0, H, 0, a); k.s('paint', 0xb3271f).box(-1.2, 1.2, 0, 1, -1.2, 1.2, '').box(1.3, 2.9, -.6, 1.6, -.9, .9, ''); k.s('glass', 0x46505a).box(1.35, 2.85, .2, 1.4, .9, .94);
  k.s('paint', 0xb3271f).bar([0, 1, 0], [0, 8, 0], .5).bar([-.7, 1.2, 0], [-.7, 1.2, -15], .24, 3).bar([.7, 1.2, 0], [.7, 1.2, -15], .24, 3); k.s('concrete', 0x8b8880).box(-1.1, 1.1, -1.6, 1.6, -15, -12, '');
  k.s('paint', 0xe6e4dc); for (const x of [-.7, .7]) k.bar([x, 1.2, 0], [x, 1.2, 46], .16, 3); k.bar([0, 2.5, 0], [0, 2.5, 45], .18, 3); const n = near ? 30 : 10; for (let i = 0; i < n; i++) { const p = 46 * i / n, q = 46 * (i + 1) / n; for (const x of [-.7, .7]) k.bar([x, 1.2, p], [0, 2.5, (p + q) / 2], .07, 3).bar([0, 2.5, (p + q) / 2], [x, 1.2, q], .07, 3); }
  k.s('metal', 0x4a4e50).bar([0, 8, 0], [0, 2.5, 30], .07, 3).bar([0, 8, 0], [0, 1.4, -13], .07, 3).bar([0, 1.2, 24], [0, -15, 24], .05, 3); k.s('paint', 0xc9a227).box(-.35, .35, -16, -15, 23.7, 24.3, ''); k.pop(); yield;
}
// dark red brick, five rows of small light windows, a plain parapet
function* mill(k, near) {
  for (const [Q, y0, fl, st, tin] of [[MILL, this.lo, 4.5, 5, 0], [SHOP, this.lo2, 4, 3, 1]]) {
    const P = rel(Q, this), sg = area(P) > 0 ? 1 : -1, Y = y0 - this.y, H = fl * st;
    for (let i = 0; i < P.length; i++) { side(k, P[i], P[(i + 1) % P.length], sg, Y, l => { const n = max(1, round(l / 3.5)), w = l / n; for (let c = 0; c < n; c++) { const x0 = -l / 2 + c * w, m = x0 + w / 2; k.s('brick', 0x7c5547); for (let f = 0; f < st; f++) k.pan(x0, x0 + w, f * fl, (f + 1) * fl, l < 4 ? null : { x: m, y: f * fl + 1.3, w: 1.25, h: 2.1, d: .3, fill: 'win', fr: 0xe4e0d6, mul: 1, trim: 0 }); if (near && l > 4) { k.s('brick', 0x694539).box(x0 - .3, x0 + .3, 0, H, -.05, .14, 'bk'); for (let f = 0; f < st; f++) k.box(m - .85, m + .85, f * fl + 3.42, f * fl + 3.68, -.05, .08, 'k'); } }
      k.s('brick', 0x694539); for (let f = 1; f < st; f++) k.box(-l / 2, l / 2, f * fl - .12, f * fl + .12, -.05, .1, 'k'); k.box(-l / 2, l / 2, H - .1, H + .28, -.1, .3, 'k').box(-l / 2, l / 2, H, H + 1.1, -.35, .02); k.s('tin', 0x7d4a40).box(-l / 2, l / 2, H + 1.1, H + 1.16, -.42, .1, 'b'); }); if (i % 2) yield; }
    k.s(tin ? 'tin' : 'bitumen', tin ? 0x85503f : 0x6f6c67).plan(P, Y + H - .2, Y + H + .1, { side: 0 }); if (!tin) for (const [u, v, w, h] of [[-12, -7, 4, 3], [8, 4, 3, 2.4], [20, 12, 2, 1.8]]) k.s('brick', 0x6f4a3e).box(u - w, u + w, Y + H, Y + H + h, v - 2, v + 2); yield;
  }
}
const cut = (L, d) => { const Q = []; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], n = max(1, round(len(a, b) / d)); for (let j = i > 1 ? 1 : 0; j <= n; j++) Q.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } return Q; };
const each = (k, o, L, d, f) => { const Q = cut(L, d); for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], l = len(a, b), ya = W.h(...a) - o.y, yb = W.h(...b) - o.y, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; f((t, y, w = 0) => [a[0] + (b[0] - a[0]) * t - o.x + nx * w, ya + (yb - ya) * t + y, a[1] + (b[1] - a[1]) * t - o.z + nz * w], l, i, [nx, 0, nz]); } };
const slab = (k, P, y0, y1, w, n) => k.q(P(0, y0, w), P(1, y0, w), P(1, y1, w), P(0, y1, w), n).q(P(0, y0, -w), P(1, y0, -w), P(1, y1, -w), P(0, y1, -w), n.map(v => -v)).q(P(0, y1, -w), P(1, y1, -w), P(1, y1, w), P(0, y1, w), [0, 1, 0]);
const board = (k, o, near, L, col) => each(k, o, L, 2.5, (P, l, i, n) => { k.s('paint', col[floor(i / 5) % col.length]); slab(k, P, .06, 2.4, .035, n); k.s('paint', 0xc9762c); slab(k, P, 2.4, 2.52, .05, n); if (near) k.s('metal', 0x6e7272).bar(P(0, -.2, -.1), P(0, 2.5, -.1), .08); });
function* field(k, near) {
  const o = this, H = (x, z) => W.h(x, z) - o.y; board(k, o, near, BOARDS, [0xd9d7cf, 0x2d3942]); yield;
  each(k, o, PICKET, 3, (P, l, i, n) => { k.s('concrete', 0x8f8c84); slab(k, P, -.5, .45, .16, n); if (i % 2) { const [x, y, z] = P(0, 0); k.box(x - .25, x + .25, y - .4, y + 2.1, z - .25, z + .25); } k.s('metal', 0x23292a).bar(P(0, .6), P(1, .6), .045).bar(P(0, 1.75), P(1, 1.75), .045); const m = near ? round(l / .18) : 5; for (let j = 1; j < m; j++) k.bar(P(j / m, .45), P(j / m, 1.95), near ? .026 : .06, 3); }); yield;
  // what is left of the broken-up buildings: heaps of earth and brick, a slab of old floor
  const R = rand(77), X = x => x - o.x, Z = z => z - o.z; for (const [x, z, r, h, c] of [[-1452, -2104, 9, 3.4, 0x8a7355], [-1438, -2112, 6, 2.2, 0x8a5e4a], [-1412, -2097, 7.5, 2.6, 0x7e6c55], [-1487, -2118, 8, 2.8, 0x8a7355], [-1476, -2083, 6, 2, 0x94755f], [-1385, -2094, 5, 1.7, 0x86604f]]) for (let q = 0; q < (near ? 6 : 3); q++) { const u = x + (R() - .5) * r * 1.3, v = z + (R() - .5) * r * 1.1, f = q ? .35 + R() * .3 : .72; k.s('rough', q % 3 === 1 ? 0x8a8378 : c); k.push(X(u), H(u, v) - .4, Z(v), R() * 6); k.lathe(0, 0, [[r * f, 0], [r * f * .7, h * f * .5], [r * f * .3, h * f * 1.02], [0, h * f * 1.12]], near ? 7 : 5); k.pop(); }
  // containers of the builders, stacked two and two, and skips
  for (const [x, z, a, c, y] of [[-1366, -2098, .33, 0x3f6f94, 0], [-1366, -2098, .33, 0xd7d5cd, 2.6], [-1373, -2100.4, .33, 0xd7d5cd, 0], [-1380, -2087, 1.9, 0xb5552d, 0]]) { k.push(X(x), H(x, z) + y, Z(z), -a); k.s('tin', c).box(-3, 3, -.1, 2.6, -1.22, 1.22); if (near) { k.s('glass', 0x46505a).box(-1.9, -.7, 1, 2, 1.2, 1.25); k.s('paint', 0x4a4f52).box(.7, 1.6, .05, 2.1, 1.2, 1.25); } k.pop(); } yield;
  for (const [x, z, a] of [[-1442, -2098, .6], [-1424, -2105, 2.6]]) digger(k, near, X(x), H(x, z), Z(z), a); yield;
}
function digger(k, near, x, y, z, a) {
  k.push(x, y, z, a); for (const s of [-1, 1]) k.s('dark', 0x222322).box(-1.9, 1.9, 0, .8, s * 1.15 - .3, s * 1.15 + .3); k.s('paint', 0xd69a1c).box(-2.2, 1.1, .95, 2.1, -1.25, 1.25, ''); k.box(.1, 1.5, 1.1, 2.9, .2, 1.2, ''); k.s('glass', 0x46505a).box(.2, 1.53, 1.9, 2.8, .25, 1.24, 'b');
  k.s('paint', 0xd69a1c).bar([1.2, 1.7, -.3], [4.3, 4.6, -.3], .5).bar([4.3, 4.6, -.3], [6.6, 2.1, -.3], .38); k.s('dark', 0x3a3a38).box(6.1, 7.1, .9, 2, -.85, .25, ''); if (near) k.s('metal', 0xc5c8c8).bar([1.4, 1.5, -.3], [3, 3.9, -.3], .13); k.pop();
}
let LB; function* lot(k, near) { LB ||= beside(LOT.slice(3, 8)); const L = [...LOT, LOT[0]].slice(0, 3); board(k, this, near, [LOT[0], LOT[1]], [0xe0ded6, 0xe0ded6, 0x39434a]); board(k, this, near, LB, [0x8d8f8c]); yield; }

export function build(ctx) {
  if (!ok) return; for (const p of LOT) [p[0], p[1]] = aside(p[0], p[1], .5); const { group, tex, solids } = ctx, add = q => group.add(new Spot(q, tex)), at = (x, z) => ({ x, z, y: W.h(x, z) });
  add({ x: -1390, z: -1921, y: min(...K49.map(p => W.h(...p))) + .4, r: 45, show: 330, make: rebuild }); add({ ...at(...CRANE), r: 6, show: 260, make: crane }); add({ ...at(-1398, -1925), r: 46, show: 220, make: lot });
  const lo = min(...MILL.map(p => W.h(...p))) - .3, lo2 = min(...SHOP.map(p => W.h(...p))) - .3; add({ x: -1360, z: -2030, y: lo, lo, lo2, r: 45, show: 330, make: mill }); add({ ...at(-1440, -2085), r: 95, show: 200, make: field });
  for (const P of HOMES) P.forEach((p, i) => stopWall(solids, p, P[(i + 1) % P.length], .3)); for (const L of [BOARDS, PICKET, [LOT[0], LOT[1]], LB ||= beside(LOT.slice(3, 8))]) for (let i = 1; i < L.length; i++) stopWall(solids, L[i - 1], L[i], .25); solids.push([...CRANE, 3.4]);
}
export function update() { }
// { "p": { "what": "k49" | "mill" | "crane" | "field" } }: one of them on flat ground
export async function lab({ scene, tex, p }) { W.h = () => 0; const o = { x: 0, y: 0, z: 0, r: 60, show: 900, lo: 0, lo2: 0 }, q = { k49: [-1390, -1921, rebuild], mill: [-1360, -2030, mill], crane: [0, 0, crane], field: [-1440, -2085, field] }[p.what]; const s = new Spot({ ...o, x: q[0], z: q[1], make: q[2] }, tex); s.position.set(0, 0, 0); scene.add(s); s.updateMatrixWorld(true); }
