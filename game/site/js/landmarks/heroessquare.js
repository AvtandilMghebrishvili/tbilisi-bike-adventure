// Heroes' Square: what lies on the ground round the memorial. Black and white kerbs, lawns without trees, the red strip between the two carriageways of the cutting, the orange posts on the flyover, clipped bushes at the foot of the hill, the dome of the house above.
// Levels and widths of the roads are in heroesdecks.js, the tower in station.js, the flyovers in bridges.js. Plan: OpenStreetMap; looks: street photographs of 2023-2024 (looked at only).
import { W, along, deckY, halfAt } from '../world.js';
import { Spot, cleared, lawn, trees } from './stadium.js';
import { fell } from './oldchurches.js';
import { LAND } from '../heroesdecks.js';
export const ids = [];
const { hypot, sin, cos, PI, abs } = Math, O = { x: -1580, z: -2190 }, o = [0, 0, 0, 0];
let GROUND = null; const roads = () => GROUND ||= LAND.map(i => W.edges[i]).filter(e => e && !e.br);
const toRoad = (x, z, skip) => { let b = 1e9; for (const e of roads()) { if (e === skip) continue; for (let j = 1; j < e.k; j++) { const ax = e.P[2 * j - 2], az = e.P[2 * j - 1], dx = e.P[2 * j] - ax, dz = e.P[2 * j + 1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = hypot(x - ax - dx * t, z - az - dz * t) - e.w / 2; if (d < b) b = d; } } return b; };
// the lawns of the square: no avenue trees, none under or beside the flyovers
const bare = (x, z) => hypot(x - O.x, z - O.z) < 74 || x > -1535 && x < -1430 && z > -2262 && z < -2135 && toRoad(x, z) < 4;
const RING = [[-1636, -2248], [-1600, -2256], [-1560, -2254], [-1522, -2236], [-1514, -2214], [-1510, -2190], [-1528, -2160], [-1560, -2148], [-1600, -2146], [-1632, -2166], [-1640, -2190], [-1640, -2220]];
const HOUSE = [44.78336, 41.71132];
export const clear = cleared([], () => {
  lawn(RING); fell(bare, [[O.x, O.z, 80], [-1480, -2200, 90]]); const t = W.treeless; W.treeless = (x, z) => bare(x, z) || !!t?.(x, z);
  const L = []; for (let i = 0; i < 9; i++) L.push([-1650 + i * 5.2, -2100 - (i % 2) * 2, 32 + 13]); for (const [x, z] of [[-1644, -2109], [-1626, -2112], [-1612, -2110]]) L.push([x, z, 32 + 11]); trees(L.filter(p => toRoad(p[0], p[1]) > 2));
});
function* square(k, near) {
  if (!near) { k.s('paint', 0x9a9a96).box(0, .01, -.5, -.49, 0, .01); return; } const Y = this.y;
  // painted kerb stones, a metre each
  let c = 0; for (const e of roads()) { if (e.c > 6) continue; for (const sd of [-1, 1]) { let was = null; const n = Math.max(1, Math.round(e.L)); for (let i = 0; i <= n; i++) { const s = e.L * i / n; along(e, s, o); const [x0, z0, dx, dz] = o, u = sd * (halfAt(e, s) + .14), x = x0 - dz * u, z = z0 + dx * u, ok = hypot(x - O.x, z - O.z) < 100 && toRoad(x, z, e) > .3, y = W.h(x - dz * sd * .5, z + dx * sd * .5) + .07 - Y, P = ok ? [-1, 1].map(k => [x - dz * sd * .15 * k - O.x, y, z + dx * sd * .15 * k - O.z]) : null;
    if (P && was) { const low = p => [p[0], p[1] - .32, p[2]], [a, b] = was, [c, d] = P, m = [-dz * sd, 0, dx * sd]; k.s('concrete', i % 2 ? 0xe6e4dc : 0x24262a, .04).q(a, c, d, b, [0, 1, 0]).q(low(a), low(c), c, a, [-m[0], 0, -m[2]]).q(low(b), low(d), d, b, m); } was = P; } } if (!(++c % 3)) yield; }
  // orange posts between the lanes where the flyovers have become one
  for (const [i, u] of [[32297, 0], [32323, -1.5], [32323, 1.7]]) { const e = W.edges[i]; if (!e?.br) continue; for (let s = 3; s < e.L - 2; s += 3) { along(e, s, o); k.push(o[0] - o[3] * u - O.x, deckY(e, s) + .02 - Y, o[1] + o[2] * u - O.z); k.s('dark', 0x1c1c1c).cyl(0, 0, 0, .04, .13, .12, 8); k.s('paint', 0xd8641c, .1).cyl(0, 0, .04, .78, .045, .04, 7); k.s('paint', 0xb9b9b4, .1).cyl(0, 0, .5, .58, .048, .048, 7, false).cyl(0, 0, .64, .72, .048, .048, 7, false); k.pop(); } }
  yield;
}
// the raised red strip between the carriageways of the cutting, white and black at its edges
function* strip(k, near) {
  const Y = this.y, X = this.x, Z = this.z; for (const [a, b] of this.pairs) { const A = W.edges[a], B = W.edges[b]; if (!A?.un || !B?.un) continue; const P = [], n = Math.ceil(A.L / (near ? 2 : 8)); for (let i = 0; i <= n; i++) { along(A, A.L * i / n, o); const x = o[0], z = o[1]; let bd = 1e9, q = null, bs = 0; for (let j = 0; j <= 80; j++) { along(B, B.L * j / 80, o); const d = hypot(o[0] - x, o[1] - z); if (d < bd) { bd = d; q = [o[0], o[1]]; bs = B.L * j / 80; } } const h = (bd - (A.w + B.w) / 2) / 2 + .55; const ya = deckY(A, A.L * i / n), yb = deckY(B, bs); if (bd > 19 || h < .2 || abs(ya - yb) > .7) { P.push(null); continue; } const ux = (q[0] - x) / bd, uz = (q[1] - z) / bd, m = A.w / 2 + (bd - (A.w + B.w) / 2) / 2; P.push([x + ux * m - X, Math.max(ya, yb) - Y, z + uz * m - Z, ux, uz, Math.min(h, 2.4)]); }
    for (let i = 1; i <= n; i++) { const p = P[i - 1], q = P[i]; if (!p || !q) continue; const f = (r, u, h) => [r[0] + r[3] * u * r[5], r[1] + h, r[2] + r[4] * u * r[5]]; k.s('gravel', 0x9a3a2c).q(f(p, -.9, .22), f(p, .9, .22), f(q, .9, .22), f(q, -.9, .22), [0, 1, 0]); for (const u of [-1, 1]) { k.s('concrete', i % 2 ? 0xd9d7cf : 0x2a2c2e, .04).q(f(p, u, -.1), f(q, u, -.1), f(q, u, .24), f(p, u, .24), [p[3] * u, 0, p[4] * u]).q(f(p, u, .24), f(q, u, .24), f(q, u * .88, .24), f(p, u * .88, .24), [0, 1, 0]); } } yield; }
}
// The round corner of the house on the hill, two storeys above its roof, with a dome and lantern
function* dome(k, near) {
  const n = near ? 28 : 12, R = 4.6, h = this.h; k.s('plaster', 0xbdb2a0, .12).lathe(0, 0, [[R, -4], [R, h - .5], [R + .45, h - .2], [R + .45, h + .25], [R - .5, h + .3], [R - .5, h + 4.2], [R - .1, h + 4.5], [R - .1, h + 4.9]], n);
  if (near) for (let j = 0; j < 9; j++) for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, y = j < 8 ? 1 + j * h / 8.2 : h + .8, r = j < 8 ? R : R - .5; if (y > h - 1 && j < 8) continue; k.push(sin(a) * (r + .02), y, cos(a) * (r + .02), a); k.s('glass', 0x46505a); k.r = (i * 7 + j * 3) % 10 / 10; k.q([-.65, 0, 0], [.65, 0, 0], [.65, 2.2, 0], [-.65, 2.2, 0], [0, 0, 1]); k.s('concrete', 0xd6ccba, .1).box(-.85, -.65, -.1, 2.4, -.1, .12).box(.65, .85, -.1, 2.4, -.1, .12).box(-.95, .95, 2.2, 2.45, -.1, .16).box(-.95, .95, -.25, 0, -.1, .22); k.pop(); }
  const D = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * PI / 2 * .93; D.push([cos(t) * (R - .3), h + 4.9 + sin(t) * 4]); } k.s('tin', 0x59635f).lathe(0, 0, D, n, { soft: 1 }); k.s('plaster', 0xcfc5b2, .15).lathe(0, 0, [[.75, h + 8.7], [.75, h + 10]], 10); k.s('tin', 0x59635f).lathe(0, 0, [[.95, h + 10], [.6, h + 10.6], [.08, h + 11.2], [.03, h + 12.6], [0, h + 12.6]], 10); yield;
}
export function build(ctx) {
  const { group, tex, solids } = ctx, add = q => group.add(new Spot(q, tex)); if (!W.edges[32297]?.fly) return;
  add({ x: O.x, y: W.h(O.x, O.z), z: O.z, r: 60, show: 200, make: square }); add({ x: -1430, y: 410, z: -2162, r: 60, show: 420, make: strip, pairs: [[32302, 132695]] }); add({ x: -1710, y: 418, z: -2270, r: 65, show: 420, make: strip, pairs: [[32300, 32291]] });
  const [hx, hz] = ctx.ll ? ctx.ll(...HOUSE) : [(HOUSE[0] - 44.8015) * 111320 * cos(41.6934 * PI / 180), (41.6934 - HOUSE[1]) * 111060], B = W.b; let b = -1, bd = 12; for (let i = 0; i < B.n; i++) { const d = hypot(B.x[i] - hx, B.z[i] - hz); if (d < bd) { bd = d; b = i; } }
  if (b >= 0) { const P = W.outline(b); let p = P[0]; for (const q of P) if (hypot(q[0] - O.x, q[1] - O.z) < hypot(p[0] - O.x, p[1] - O.z)) p = q; const l = hypot(B.x[b] - p[0], B.z[b] - p[1]) || 1; add({ x: p[0] + (B.x[b] - p[0]) / l * 2.4, y: W.h(...p), z: p[1] + (B.z[b] - p[1]) / l * 2.4, h: B.h[b] + B.y[b] - W.h(...p) + .5, r: 8, show: 420, make: dome }); solids.push([p[0], p[1], 4.4]); }
}
export function update() { }
