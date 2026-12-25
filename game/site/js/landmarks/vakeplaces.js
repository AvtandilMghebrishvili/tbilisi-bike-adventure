// Vake: the Round Garden, the old planes of Chavchavadze Avenue, the wooded slopes of Varaziskhevi and the university's stone garden wall on Varaziskhevi.
// Plan: OpenStreetMap (ODbL). Looks: own reading of street photographs, most of them from 2017.
import { W } from '../world.js';
import { onStreet, Spot, cleared, trees, free, inHouse, lawn, bench, ring } from './stadium.js';
import { fell } from './oldchurches.js';
import { wall as stopWall } from '../solids.js';

const TAU = Math.PI * 2, S = Math.sin, C = Math.cos, RG = { x: -2209.44, z: -1542.62, r: 28.7 };
const GATES = [[0, -32], [33, 0], [0, 32], [-29, 10]].map(p => Math.atan2(p[0], p[1])), HALF = .075;          // angles from +z towards +x, where paths come in
const turnOf = (a, b) => Math.abs(((a - b) % TAU + TAU * 1.5) % TAU - Math.PI), open = a => GATES.some(g => turnOf(a, g) < HALF);
const at = (a, r) => [RG.x + S(a) * r, RG.z + C(a) * r];

// ---------- Chavchavadze Avenue: its two carriageways touch, so no tree stands between them, and those at the kerbs are old planes, not young street trees
const lonOf = x => x / 111320 / Math.cos(41.6934 * Math.PI / 180) + 44.8015, others = x => { const o = lonOf(x); return o > 44.7447 && o < 44.7512; };     // Ilia University and Vake Park see to their own stretch
const against = (e, q) => { const n = 2 * e.k - 2, m = 2 * q.k - 2, a = e.P[n] - e.P[0], b = e.P[n + 1] - e.P[1], c = q.P[m] - q.P[0], d = q.P[m + 1] - q.P[1]; return a * c + b * d < -.8 * Math.hypot(a, b) * Math.hypot(c, d); };     // the other carriageway, also where both end at one junction
function join() {     // the carriageways reach each other: only paint divides them, no kerb
  const nm = new Set(W.names.flatMap((n, i) => n[1] === 'Ilia Chavchavadze Avenue' ? [i + 1] : [])), A = new Set(), wide = new Map(); for (const L of W.tileEdges) for (const e of L) if (nm.has(e.n) && e.c === 3 && !e.br && !e.tu && e.L > 2 && !others(e.P[0]) && e.P[0] > -4450) A.add(e);
  for (const e of A) { const j = Math.max(1, e.k >> 1), x = (e.P[2 * j - 2] + e.P[2 * j]) / 2, z = (e.P[2 * j - 1] + e.P[2 * j + 1]) / 2; let D = 99; for (const q of A) if (q !== e && (against(e, q) || q.a !== e.a && q.a !== e.b && q.b !== e.a && q.b !== e.b)) for (let i = 1; i < q.k; i++) { const ax = q.P[2 * i - 2], az = q.P[2 * i - 1], dx = q.P[2 * i] - ax, dz = q.P[2 * i + 1] - az, t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), over = 4 / Math.hypot(dx, dz); if (t >= -over && t <= 1 + over) D = Math.min(D, Math.hypot(ax + dx * t - x, az + dz * t - z)); } e.D = D; const o = lonOf(x); if (D > e.w && D < e.w + 3.2 && !(o > 44.7561 && o < 44.7568) /* an island with a bus stop */) wide.set(e, D + .3); }
  for (const [e, w] of wide) e.w = w; rebuilt(wide); return wide.size;
}
// The avenue as rebuilt: in the middle a bus lane on each side, run against the cars (e.mid: which side of the edge the middle is on, e.isl: a stop island there, e.cf: how far to the left a bus keeps),
// a cycle lane at the right kerb (e.bk), elsewhere a cycle path behind the planted strip (e.vg); nobody parks at the kerb. West of the park one road of six lanes. From the lane tags of the open map of 2026.
const BIKE = { w: [[44.77498, 44.77684], [44.7695, 44.77328], [44.76496, 44.76793], [44.76142, 44.76261], [44.75689, 44.76054]], e: [[44.7554, 44.75578], [44.75717, 44.76182], [44.76275, 44.76811], [44.76934, 44.77412], [44.775, 44.77834]] };
function rebuilt(wide) {
  const nm = new Set(W.names.flatMap((n, i) => n[1] === 'Ilia Chavchavadze Avenue' ? [i + 1] : []));
  for (const L of W.tileEdges) for (const e of L) if (e.c === 4 && e.w === 9 && e.L < 25 && Math.hypot(e.P[0] + 1511, e.P[1] + 1210) < 40 && /Barnov/.test(W.names[e.n - 1]?.[1])) e.w = 5.6;     // an old house stands in the street there
  for (const L of W.tileEdges) for (const e of L) if (nm.has(e.n) && e.c === 3 && !e.br && !e.tu && e.vg === undefined) {
    const n = 2 * e.k - 2, o = lonOf((e.P[0] + e.P[n]) / 2); if (o < 44.7535) { if (!e.ow && o > 44.7418) { e.w = 19; e.vg = 2; } continue; } if (!e.ow || !(e.D < 20)) continue;
    e.vg = 1; e.mid = -1; e.isl = !wide.has(e); e.cf = e.D - e.w / 2 + 1.65; e.bk = BIKE[e.P[n] < e.P[0] ? 'w' : 'e'].some(q => o > q[0] && o < q[1]);
  }
}
// pushed out of the widened road, a little behind the kerb
const back = () => { const t = W.t; for (let i = 0; i < t.n; i++) { const x = t.x[i], z = t.z[i]; const v = x > -1840 && x < -1700 && z > -2045 && z < -1782, w = x > -4985 && x < -4435 && z < -1770 && z > -2060 /* the six lanes at Bagebi */, g = w ? 2 : 1.3; if (!v && !w && (t.k[i] !== 3 || x > -1840 || x < -4450 || z < -2100 || z > -1650 || others(x))) continue; let b = 9, ox = 0, oz = 0; for (const e of W.tileEdges[Math.floor((z - W.Z0) / 200) * W.TX + Math.floor((x - W.X0) / 200)] || []) if (e.c === (v ? 2 : 3) && !e.tu && !e.br) for (let j = 1; j < e.k; j++) { const ax = e.P[2 * j - 2], az = e.P[2 * j - 1], dx = e.P[2 * j] - ax, dz = e.P[2 * j + 1] - az, q = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), ux = x - ax - dx * q, uz = z - az - dz * q, l = Math.hypot(ux, uz), d = l - e.w / 2; if (d < b && l > 1) { b = d; ox = ux / l; oz = uz / l; } } if (b < g) { t.x[i] += ox * (g - b); t.z[i] += oz * (g - b); } } };
const lay = (k, P) => { const n = W.ground.length; lawn(P); W.ground[n].k = k; };
function varaz() {     // stone setts on Varaziskhevi (its garden and slopes: w8tsu.js)
  for (const L of W.tileEdges) for (const e of L) if (e.c === 2 && !e.br && !e.tu && e.P[0] > -1830 && e.P[0] < -1700 && e.P[1] > -2045 && e.P[1] < -1755 && /ვარაზის/.test(W.names[e.n - 1]?.[0] + W.names[e.n - 1]?.[1])) { e.lk = { cob: true, kerb: true, pw: 3.2, pk: 0, kind: 3, h: 40 }; }
}
function avenue() {
  const nm = new Set(W.names.flatMap((n, i) => n[1] === 'Ilia Chavchavadze Avenue' ? [i + 1] : [])), cell = new Map(), seen = new Set(), key = (i, j) => i * 65536 + j, B = 40;
  for (const L of W.tileEdges) for (const e of L) if (nm.has(e.n) && e.c === 3 && !e.br && !e.tu && !seen.has(e)) { seen.add(e); for (let j = 1; j < e.k; j++) { const g = [e.P[2 * j - 2], e.P[2 * j - 1], e.P[2 * j], e.P[2 * j + 1], e.w / 2]; for (let u = Math.floor((Math.min(g[0], g[2]) - 20) / B); u <= Math.floor((Math.max(g[0], g[2]) + 20) / B); u++) for (let v = Math.floor((Math.min(g[1], g[3]) - 20) / B); v <= Math.floor((Math.max(g[1], g[3]) + 20) / B); v++) { const k = key(u, v); (cell.get(k) || cell.set(k, []).get(k)).push(g); } } }
  // which sides of (x, z) the avenue lies on, within d metres of its kerb
  const t = W.t, gone = new Set(), kept = []; for (let i = 0; i < t.n; i++) {
    const x = t.x[i], z = t.z[i], G = cell.get(key(Math.floor(x / B), Math.floor(z / B))); if (!G || others(x)) continue; let best = 9, bx = 0, bz = 0, both = false; const D = [];
    for (const [ax, az, cx, cz, w] of G) { const dx = cx - ax, dz = cz - az, q = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), ox = ax + dx * q - x, oz = az + dz * q - z, l = Math.hypot(ox, oz) || .01, d = l - w; if (d < 9) D.push([ox / l, oz / l, d]); if (d < best) { best = d; bx = ox / l; bz = oz / l; } }
    if (best > 4) continue; for (const q of D) if (q[0] * bx + q[1] * bz < -.6) both = true; if (both || kept.some(p => Math.abs(p[0] - x) < 4.6 && Math.hypot(p[0] - x, p[1] - z) < 4.6)) gone.add(x + '_' + z); else { kept.push([x, z]); t.k[i] = x < -4450 ? [43, 32, 44, 43, 47][kept.length % 5] /* Bagebi: cedars and pines behind the hedges, few planes */ : 3; }
  }
  { const X = new Set([...gone].map(q => +q.split('_')[0])); fell((x, z) => X.has(x) && gone.has(x + '_' + z)); } return [gone.size, kept.length];
}
const within = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
// the Round Garden: tall planes and maples close together, open round the fountain
function grove() {
  const out = [], t = W.t, had = (x, z) => { for (let i = 0; i < t.n; i++) if (Math.abs(t.x[i] - x) < 3.4 && Math.abs(t.z[i] - z) < 3.4) return true; return false; };
  for (const [r, n, k] of [[25.6, 26, 3], [20.6, 19, 0], [13.6, 11, 3]]) for (let i = 0; i < n; i++) { const a = (i + .5 + .25 * S(i * 7.3)) / n * TAU, p = at(a, r + S(i * 3.1) * .8); if (GATES.some(g => turnOf(a, g) * r < 2.4) || had(...p) || !free(...p, .7)) continue; out.push([...p, i % 4 === 3 ? 0 : k]); } return out;
}
let made = [];
export const ids = ['roundgarden'];
export const clear = cleared([[-3616, -1792.4, 1.5]] /* a kiosk in the middle of Paliashvili Street */, () => { W.water = W.water.filter(q => { const [x, z] = q.p[0][0]; return Math.hypot(x - RG.x, z - RG.z) > 14; }); fell((x, z) => Math.hypot(x - RG.x, z - RG.z) < 10.6, [[RG.x, RG.z, 11]]); const j = join(), a = avenue(); varaz(); back(); lay(3, Array.from({ length: 28 }, (_, i) => at(i / 28 * TAU, 10))); const b = grove(); made = [j, ...a, b.length]; trees(b); });
export const count = () => made;

// ---------- the Round Garden
const shut = a => !open(a) && !onStreet(...at(a, 28.9), .2);
function* garden(k, near) {
  const g = (a, r) => W.h(...at(a, r)) - RG.y, V = (a, r, y = 0) => [S(a) * r, g(a, r) + y, C(a) * r], n = near ? 120 : 60, white = 0xe6e5df, step = TAU / n;
  // kerb and the white railing on it, a cross in every bay
  for (let i = 0; i < n; i++) { const a = i * step, b = a + step; if (!shut((a + b) / 2)) continue; k.s('concrete', 0x9c9890).q(V(a, 29.05, -.3), V(b, 29.05, -.3), V(b, 29.05, .16), V(a, 29.05, .16), [S(a), 0, C(a)]).q(V(a, 28.75, .16), V(a, 29.05, .16), V(b, 29.05, .16), V(b, 28.75, .16), [0, 1, 0]);
    k.s('metal', white).bar(V(a, 28.9, 1.06), V(b, 28.9, 1.06), .06).bar(V(a, 28.9, .3), V(b, 28.9, .3), .05); if (near) { k.bar(V(a, 28.9, .1), V(a, 28.9, 1.14), .075).bar(V(a, 28.9, .3), V(b, 28.9, 1.06), .032).bar(V(b, 28.9, .3), V(a, 28.9, 1.06), .032); } }
  yield;
  for (const q of GATES) for (const s of [-1, 1]) { const a = q + s * HALF, [x, y, z] = V(a, 28.9); k.s('concrete', 0xb9b4a8).push(x, y, z, a).box(-.24, .24, -.3, 1.35, -.24, .24).box(-.31, .31, 1.35, 1.46, -.31, .31, '').pop(); }
  // the basin and the boy on his planet
  const y0 = Math.max(...[0, 1, 2, 3, 4, 5].map(i => g(i, 3.5))); k.s('ashlar', 0xd2cabb).lathe(0, 0, [[3.55, -1.2], [3.55, y0 + .34], [3.62, y0 + .34], [3.62, y0 + .46], [3.2, y0 + .46], [3.2, y0 + .12]], near ? 32 : 12); k.s('glass', 0x35565c); k.r = .3; k.lathe(0, 0, [[3.22, y0 + .3], [0, y0 + .31]], near ? 32 : 12);
  k.s('concrete', 0x8d877b).cyl(0, 0, y0, y0 + 1, .5, .34, near ? 12 : 6); k.s('metal', 0x8a8a72).lathe(0, 0, Array.from({ length: 9 }, (_, i) => [S(i / 8 * Math.PI) * .72, y0 + 1.6 - C(i / 8 * Math.PI) * .72]), near ? 16 : 8, { soft: 1 });
  const f = y0 + 2.28; k.s('metal', 0x9a8a58).lathe(0, 0, [[.16, f], [.15, f + .5], [.27, f + .52], [.17, f + .85], [.13, f + 1.02], [.05, f + 1.08]], near ? 10 : 6, { soft: 1 }).lathe(0, 0, [[0, f + 1.05], [.12, f + 1.1], [.15, f + 1.21], [.1, f + 1.33], [0, f + 1.37]], near ? 10 : 6, { soft: 1 }); if (near) k.bar([-.13, f + .98, 0], [-.36, f + .7, .1], .07).bar([.13, f + .98, 0], [.38, f + .84, .12], .07).bar([.04, f + .98, -.1], [.3, f + .92, -.42], .09);
  if (!near) return; yield;
  // the poet's bust, the dog, benches and lamps
  { const [x, y, z] = [.8, 0, 18.9], h = W.h(RG.x + x, RG.z + z) - RG.y; k.s('ashlar', 0x7d6f66).push(x, h, z, Math.PI).box(-.45, .45, -.3, .2, -.45, .45).box(-.3, .3, .2, 1.65, -.3, .3).box(-.36, .36, 1.65, 1.75, -.36, .36, ''); k.s('metal', 0x4a4a3e).lathe(0, 0, [[.17, 1.75], [.3, 1.95], [.27, 2.1], [.09, 2.2], [.09, 2.27]], 10, { soft: 1 }).lathe(0, .02, [[0, 2.2], [.12, 2.27], [.145, 2.4], [.1, 2.54], [0, 2.58]], 10, { soft: 1 }).pop(); }
  { const x = 3.9, z = 11.6, h = W.h(RG.x + x, RG.z + z) - RG.y; k.s('metal', 0x6b6660).push(x, h, z, 2.4); for (const [a, b] of [[-.28, -.1], [-.28, .1], [.3, -.1], [.3, .1]]) k.bar([a, 0, b], [a, .42, b], .05); k.box(-.36, .38, .4, .62, -.12, .12, '').box(.36, .62, .6, .82, -.09, .09, '').bar([-.36, .58, 0], [-.6, .8, 0], .045).pop(); }
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU + .12, r = 10.9, p = at(a, r); if (!GATES.some(q => turnOf(a, q) < .16)) bench(k, p[0] - RG.x, g(a, r) + .02, p[1] - RG.z, a + Math.PI); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .42, r = i % 2 ? 11.6 : 21.5, [x, y, z] = V(a, r); k.s('metal', 0xa9acab).push(x, y, z).cyl(0, 0, -.2, .4, .11, .09, 8).cyl(0, 0, .4, 3.6, .055, .045, 8).cyl(0, 0, 4, 4.08, .26, .2, 10); k.s('lamp', 0xfff0d2); k.r = 1; k.cyl(0, 0, 3.6, 4, .15, .22, 10, false).pop(); } k.r = 0;
}
const plants = () => { const L = { bush: [] }; for (let i = 0; i < 34; i++) { const a = i / 34 * TAU; if (GATES.some(g => turnOf(a, g) < .13)) continue; const p = at(a, 27.7); L.bush.push([p[0], W.h(...p) - .04, p[1], i, .62, 0, 0, 1]); } return L; };

// ---------- the foot of the university's garden. Line [x, z]
const cut = (L, d) => { const Q = []; for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / d)); for (let j = i > 1 ? 1 : 0; j <= n; j++) Q.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } return Q; };
const good = (a, b) => { const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; return free(x, z, .25) && !inHouse(x, z); };
export function build(ctx) {
  const { group, tex, solids } = ctx; RG.y = W.h(RG.x, RG.z); group.add(new Spot({ x: RG.x, y: RG.y, z: RG.z, r: 30, show: 190, make: garden, plants }, tex)); ctx.place('roundgarden', RG.x, RG.z, RG.y);
  for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, b = (i + 1) / 72 * TAU; if (shut((a + b) / 2)) stopWall(solids, at(a, 28.9), at(b, 28.9), .2); } ring(solids, Array.from({ length: 10 }, (_, i) => at(i / 10 * TAU, 3.2)), .5);
}
export function update() { }
