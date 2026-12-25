// The centre's small places: the flower market on Orbeliani Square under its three striped roofs, the stairs and parapet walls between 9 April Park and
// Leonidze Park with the round bed below them, the round basins, the stone tree tubs of Pushkin Park, and the slab strip down the middle of Jorjadze Street.
// Built with the workshop of narikala.js. Outlines of roofs, stairs and basins: OpenStreetMap; looks: street photographs of 2018-2025.
import { W, along } from '../world.js';
import { Geo, S, stone, piece, watch, fence, vn, rnd, bench } from './narikala.js';

export const ids = ['flowers', 'philharmonic'];
const { PI, cos, sin, hypot, atan2, max, min, abs, round, sqrt } = Math, LL = (x, z) => [x / (111320 * cos(41.6934 * PI / 180)) + 44.8015, 41.6934 - z / 111060];
// Middle lines and widths of the three roofs
const ROOFS = [
  { w: 5.1, p: [[111.7, -385.3], [117.9, -385], [123.1, -386.1], [127.9, -388.2], [132, -391.2]] },
  { w: 5.2, p: [[134.1, -393.2], [137.3, -396.9], [139.9, -401.7], [141.6, -407], [143.3, -412.5]] },
  { w: 5.3, p: [[144, -415.1], [149.6, -434.5]] },
];
// Stairs of the two parks: from, to, clear width, height of the parapet
const STAIRS = [[[-119.5, -584.1], [-112.3, -594.3], 7], [[-105.5, -607.5], [-96.3, -617.8], 8], [[-171, -570.7], [-176.5, -565], 7]];
const WALLS = [[[-108.6, -591.4], [-102.6, -587.4], [-84, -574.4], [-63, -559.8]], [[-116.2, -597.4], [-121.6, -601.4], [-127.2, -608.6], [-133.2, -616.8], [-140.2, -626.4], [-161.6, -652.4]]];
const BED = [-90, -625.2, 6.4], BASINS = [[-154.1, -579.4, 7.5, .5], [33.9, -103.9, 4.1, .55]];
const PARK = [[45, -84.7], [36.1, -73.5], [-17.1, -74.8], [-33.3, -95.2], [20.1, -126.6], [43, -139]]; // Pushkin Park, roughly
const inPark = (x, z) => { let c = false; for (let i = 0, j = PARK.length - 1; i < PARK.length; j = i++) { const [ax, az] = PARK[i], [bx, bz] = PARK[j]; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; };
const off = (p, L) => { let m = 1e9; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], dx = L[i][0] - a, dz = L[i][1] - b, u = max(0, min(1, ((p[0] - a) * dx + (p[1] - b) * dz) / (dx * dx + dz * dz))); m = min(m, hypot(p[0] - a - dx * u, p[1] - b - dz * u)); } return m; };

export const clear = { *[Symbol.iterator]() {
  if (!W.b) return;
  for (const R of ROOFS) for (let i = 1; i < R.p.length; i++) { const a = R.p[i - 1], b = R.p[i]; yield [...LL((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), 2.2]; }
  // the map's own outlines of these places: whatever house lies for the most part on them goes
  { const B = W.b, hits = []; for (let b = 0; b < B.x.length; b++) { const x = B.x[b], z = B.z[b], m = hypot(x - 130, z + 405) < 45, h = hypot(x + 1330, z + 1572) < 60; if (!m && !h) continue; const O = W.outline(b), n = O.filter(q => m ? ROOFS.some(R => off(q, R.p) < R.w / 2 + 1.2) : hypot(q[0] - DRUM[0], q[1] - DRUM[1]) < DRUM[2] + 1.5 || off(q, [...POD, POD[0]]) < 2.5).length; if (n > O.length * .6) hits.push([x, z]); } for (const q of hits) yield [...LL(...q), .2]; }
  { const t = W.t, inP = (x, z) => { let c = false; for (let i = 0, j = POD.length - 1; i < POD.length; j = i++) { const [ax, az] = POD[i], [bx, bz] = POD[j]; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; } return c; }; for (let i = 0; i < t.n; i++) { const x = t.x[i], z = t.z[i]; if (x > -1405 && x < -1240 && z > -1642 && z < -1512 && (inP(x, z) || off([x, z], POD) < 1.8 || off([x, z], BRIDGE) < 3)) { t.x[i] = -9000 - i % 100; t.z[i] = -9000; } } }
  // no tree through a roof, on a stair or in a basin: those move out of the city
  const t = W.t; for (let i = 0; i < t.n; i++) { const x = t.x[i], z = t.z[i]; if (x < -200 || x > 160 || z > -70 || z < -640) continue; const q = [x, z]; if (ROOFS.some(R => off(q, R.p) < R.w / 2 + .3) || STAIRS.some(s => off(q, s) < s[2] / 2 + 1) || WALLS.some(w => off(q, w) < .7) || BASINS.some(b => hypot(b[0] - x, b[1] - z) < b[2] + .8) || hypot(BED[0] - x, BED[1] - z) < BED[2] + 2) { t.x[i] = -9000 - i % 100; t.z[i] = -9000; } }
  for (const s of STAIRS) for (const e of W.edges) if (e.c === 14 && hypot((e.P[0] + e.P[2 * e.k - 2] - s[0][0] - s[1][0]) / 2, (e.P[1] + e.P[2 * e.k - 1] - s[0][1] - s[1][1]) / 2) < 2) e.w = s[2];
} };

// Points every d metres along a line: [x, z, dx, dz]
function steps(P, d) { const out = [], L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = L.at(-1), n = max(1, round(T / d)); for (let k = 0; k <= n; k++) { const s = T * k / n; let i = 1; while (i < P.length - 1 && L[i] < s) i++; const f = (s - L[i - 1]) / (L[i] - L[i - 1]), l = L[i] - L[i - 1], dx = (P[i][0] - P[i - 1][0]) / l, dz = (P[i][1] - P[i - 1][1]) / l; out.push([P[i - 1][0] + dx * f * l, P[i - 1][1] + dz * f * l, dx, dz]); }
  for (let k = 1; k < out.length - 1; k++) { const a = out[k - 1], b = out[k + 1], l = hypot(b[0] - a[0], b[1] - a[1]); out[k][2] = (b[0] - a[0]) / l; out[k][3] = (b[1] - a[1]) / l; } return out; }

// ---------- the flower market ----------
const GREEN = 0x1f4640, HEADS = [0xc8283c, 0xe9e4da, 0xe7b23a, 0xd98aa6, 0xb04a86, 0xe0692e, 0x7d4a9c, 0xf0d8dc, 0xa51f2c];
function roof(g, R, fine) {
  const C = steps(R.p, fine ? .56 : 2.4), m = fine ? 8 : 4, hw = R.w / 2, at = (c, t) => { const x = c[0] - c[3] * t * hw, z = c[1] + c[2] * t * hw; return [x, c.y + 3 + 1.2 * sqrt(max(0, 1 - t * t * .93)) - .32, z]; };
  C.forEach((c, i) => { let s = 0; for (let k = -3; k <= 3; k++) { const q = C[max(0, min(C.length - 1, i + k * (fine ? 4 : 1)))]; s += W.h(q[0], q[1]); } c.y = s / 7; });
  g.at(0, 0, 0);
  for (let i = 1; i < C.length; i++) { const a = C[i - 1], b = C[i], col = k => g.mat(S.tin).col(GREEN, k * (fine ? 1.15 : 1.25));
    for (let j = 0; j < m; j++) { const t0 = j / m * 2 - 1, t1 = (j + 1) / m * 2 - 1, F = [at(a, t0), at(a, t1), at(b, t1), at(b, t0)]; col(1); g.poly(F); g.mat(S.tin).col(0x8fa394, .55); g.poly(F.map(p => [p[0], p[1] - .05, p[2]]).reverse()); if (fine && i % 2 === 0) { const k = .82, up = p => [p[0], p[1] + .035, p[2]], q = (u, v) => up(u.map((m, n) => m + (v[n] - m) * k)); g.mat(S.tin).col(0x7c4238); g.poly([q(F[0], F[3]), q(F[1], F[2]), up(F[2]), up(F[3])]); } } // slim red-brown ribs over the joints
    for (const t of [-1, 1]) { const p = at(a, t), q = at(b, t), v = fine ? .34 + .08 * (i % 2) : .36, F = [[p[0], p[1] - v, p[2]], [q[0], q[1] - v, q[2]], q, p]; col(.9); g.poly(F); g.poly([...F].reverse()); } }
  // open ends: a fan of glass bars
  for (const [c, s] of [[C[0], -1], [C.at(-1), 1]]) { g.mat(S.enamel).col(GREEN); const w = at(c, 0); g.at(w[0], 0, w[2], atan2(c[2] * s, c[3] * s)); g.box(0, c.y + 2.98, 0, R.w, .12, .1); if (fine) for (let k = -4; k <= 4; k++) { const t = k / 4.5; g.box(t * hw, c.y + 3.05, 0, .05, 1.2 * sqrt(1 - t * t * .93) - .42, .05); } }
  // posts with brackets
  const n = round(C.length / (fine ? 6 : 1.5)); for (let k = 0; k <= n; k++) { const c = C[min(C.length - 1, round(k * (C.length - 1) / n))]; for (const t of [-1, 1]) { const x = c[0] - c[3] * t * (hw - .22), z = c[1] + c[2] * t * (hw - .22), y = W.h(x, z); g.mat(S.enamel).col(GREEN, .9); g.at(x, y - .3, z, atan2(-c[3], c[2])); g.box(0, 0, 0, .11, c.y + 3 - y + .3, .11); if (fine) { g.box(0, 0, 0, .24, .62, .24); for (let q = 0; q < 3; q++) { g.box(0, c.y + 2.55 - y + .3 + q * .14, -t * (.1 + q * .13), .06, .06, .2 + q * .1); } } } }
  return C;
}
function stall(g, C, R, seed) { // tiers of pails to both sides of a lattice wall
  const r = rnd(seed), hw = R.w / 2;
  for (let i = 1; i < C.length; i++) { const a = C[i - 1], b = C[i], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, l = hypot(b[0] - a[0], b[1] - a[1]) + .02, yaw = atan2(-(a[3] + b[3]), a[2] + b[2]), y = W.h(x, z);
    g.at(x, y, z, yaw); if (i % 9 !== 0) { g.mat(S.enamel).col(GREEN, .75); g.box(0, 0, 0, l, 2.15, .06); g.mat(S.wood).col(0x6f5338); g.box(0, 2.1, 0, l, .1, .5); if (i % 4 === 0) { g.mat(S.glass, 1).col(0xfff0d0); for (const q of [-1, 1]) { g.box(0, 2.62, .9 * q, .13, .13, .13); g.box(0, 2.72, 2.1 * q, .12, .12, .12); } } }
    if (i % 9 === 0) continue;
    for (const s of [-1, 1]) { g.at(x, y, z, yaw + (s < 0 ? PI : 0)); g.mat(S.wood).col(0x5c4630, .9); g.box(0, 0, .55, l, .72, .5); g.box(0, 0, 1.05, l, .36, .5); for (let u = 0; u < 3; u++) for (let v = 0; v < 2; v++) { g.mat(S.enamel).col((i * 3 + u + v) % 2 ? 0xd9d8d2 : 0x1c1e20); const a = -l / 2 + l * u / 3, b = a + l / 3, c = .02 + v * .17; g.poly([[a, c, 1.31], [b, c, 1.31], [b, c + .17, 1.31], [a, c + .17, 1.31]]); }
      for (const [oy, oz] of [[.72, .55], [.36, 1.05], [0, 1.58]]) { if (r() < .13) continue; const o = g.o, c = [(r() - .5) * .1, oz], cc = cos(o[5]), ss = sin(o[5]), h = HEADS[((i / 3 | 0) * 5 + (oz * 7 | 0) + (s > 0 ? 3 : 0) + (r() < .25 ? 2 : 0)) % HEADS.length];
        const kp = [...o]; g.at(o[0] + c[0] * cc + c[1] * ss, y + oy, o[2] - c[0] * ss + c[1] * cc, r() * 6); g.mat(S.enamel).col(r() < .5 ? 0x24262a : 0x8d9498); g.lathe([[.11, 0], [.145, .28]], 6, { flat: 0 }); g.mat(S.plain).col(0x35502a); g.lathe([[.1, .27], [.2, .42], [.04, .56]], 6);
        for (let q = 0; q < 5; q++) { const A = q * 2.4, d = .075 * sqrt(q) * 1.1, X = cos(A) * d, Z = sin(A) * d, Y = .6 - d * d * 3 + r() * .04, e = .08; g.mat(S.plain).col(h, .75 + r() * .4); { const O = g.o, co = cos(O[5]), si = sin(O[5]); g.o = [O[0] + X * co + Z * si, O[1] + Y, O[2] - X * si + Z * co, co, si, O[5]]; g.lathe([[e, -.03], [e * .7, .035], [0, .055]], 5); g.o = O; } }
        g.o = kp; }
      if (r() < .45) { const c0 = r() < .5 ? 0xb89a72 : r() < .5 ? 0xd9cfe0 : 0xe8e2d4, kp = [...g.o], X = (r() - .5) * .1, Z = .32; g.o = [kp[0] + X * kp[3] + Z * kp[4], y + 1.28, kp[2] - X * kp[4] + Z * kp[3], kp[3], kp[4], kp[5]]; g.mat(S.plain).col(c0); g.lathe([[.03, 0], [.2, .52], [.23, .56]], 7); g.mat(S.plain).col(HEADS[r() * HEADS.length | 0]); g.lathe([[.19, .5], [.17, .62], [0, .68]], 7); g.o = kp; } } }
  g.at(0, 0, 0);
}
function parasol(g, x, z, c) { const y = W.h(x, z); g.at(x, y, z, x); g.mat(S.plain).col(0x17181a); g.lathe([[.2, .02], [.33, .02], [.36, .11], [.33, .2], [.2, .2]], 14); g.mat(S.wood).col(0x9a8a70); g.box(0, 0, 0, .05, 2.5, .05); for (const s of [0, 1]) for (let k = 0; k < 8; k++) { const a = k * PI / 4, b = a + PI / 4, R = 1.35, F = [[sin(a) * R, 2.05, cos(a) * R], [sin(b) * R, 2.05, cos(b) * R], [0, 2.55, 0]]; g.mat(S.plain).col(c, s ? .55 : k % 2 ? 1 : .88); g.poly(s ? F.reverse() : F); } g.at(0, 0, 0); }

// ---------- the parks ----------
const cast = (g, k = 1) => g.mat(S.concrete, 0, 0).col(0xa99d88, k); // plastered concrete, warm grey
function parapet(g, a, b, h, th, fine, up = 0) { // wall along a line, its top in level steps when it goes with a stair
  const C = steps([a, b], fine ? 1.1 : 3); for (let i = 1; i < C.length; i++) { const p = C[i - 1], q = C[i], x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, l = hypot(q[0] - p[0], q[1] - p[1]) + .01, ya = W.h(p[0], p[1]), yb = W.h(q[0], q[1]), lo = min(ya, yb) - .9, dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, nx = -dz * th / 2, nz = dx * th / 2, T = [ya + h + up, yb + h + up];
    for (const [w, s, y] of [[1, 0, 0], [1.28, 1, .14]]) { const X = nx * w, Z = nz * w, A = [p[0], p[1]], B = [q[0], q[1]], b0 = s ? [T[0], T[1]] : [lo, lo], t0 = [T[0] + y, T[1] + y]; cast(g, s ? 1.12 : .92 + .16 * vn(x * .4, z * .4)); g.at(0, 0, 0);
      const P = (e, m, v) => [e[0] + X * m, v, e[1] + Z * m]; const f1 = [P(A, 1, b0[0]), P(B, 1, b0[1]), P(B, 1, t0[1]), P(A, 1, t0[0])], f2 = [P(B, -1, b0[1]), P(A, -1, b0[0]), P(A, -1, t0[0]), P(B, -1, t0[1])]; g.poly(f1, .95); g.poly(f2, .95); g.poly([P(A, 1, t0[0]), P(B, 1, t0[1]), P(B, -1, t0[1]), P(A, -1, t0[0])]);
      if (i === 1) g.poly([P(A, -1, b0[0]), P(A, 1, b0[0]), P(A, 1, t0[0]), P(A, -1, t0[0])]); if (i === C.length - 1) g.poly([P(B, 1, b0[1]), P(B, -1, b0[1]), P(B, -1, t0[1]), P(B, 1, t0[1])]); } } }
const sides = ([a, b, w]) => { const l = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, o = w / 2 + .3; return [-1, 1].map(s => [[a[0] - dz * o * s - dx * .4, a[1] + dx * o * s - dz * .4], [b[0] - dz * o * s + dx * .6, b[1] + dx * o * s + dz * .6]]); };
function parks(g, fine) {
  for (const s of STAIRS) for (const [a, b] of sides(s)) { parapet(g, a, b, .95, .5, fine); for (const p of [a, b]) { cast(g, 1.05); g.at(p[0], W.h(p[0], p[1]) - .6, p[1], atan2(b[0] - a[0], b[1] - a[1])); g.box(0, 0, 0, .78, 1.9, .78); g.box(0, 1.9, 0, .92, .13, .92); } }
  for (const L of WALLS) for (let i = 1; i < L.length; i++) parapet(g, L[i - 1], L[i], .85, .42, fine);
  const n = fine ? 48 : 16, ring = (x, z, r, h, w, y) => { cast(g, 1.05); g.at(x, y, z); g.lathe([[r, -2.6], [r, h - .14], [r + .08, h - .12], [r + .08, h], [r - w, h], [r - w, .1]], n); };
  { const [x, z, r] = BED, y = W.h(x, z); ring(x, z, r, .85, .55, y); g.mat(S.plain).col(0x4c6130); g.lathe([[r - .5, .62], [r * .5, .9], [0, 1]], n); }
  for (const [x, z, r, h] of BASINS) { let y = -1e9; for (let k = 0; k < 8; k++) y = max(y, W.h(x + cos(k * PI / 4) * r, z + sin(k * PI / 4) * r)); ring(x, z, r, h, .5, y); g.mat(S.enamel).col(0x33595a); g.lathe([[r - .45, h - .2], [0, h - .19]], n); cast(g, .95); g.lathe([[.55, 0], [.4, h + .1], [.75, h + .35], [.8, h + .45], [.1, h + .4], [.05, h + .7], [0, h + .7]], fine ? 18 : 8); if (r > 5) for (let k = 0; k < 8; k++) { g.at(x + cos(k * PI / 4) * r * .55, y, z + sin(k * PI / 4) * r * .55); g.mat(S.enamel).col(0x55605c); g.lathe([[.07, 0], [.05, h + .05], [0, h + .05]], 6); } }
  for (const [x, z] of TUBS) { let y = -1e9; for (let k = 0; k < 6; k++) y = max(y, W.h(x + cos(k) * 1.5, z + sin(k) * 1.5)); cast(g, 1.25); g.at(x, y, z); g.lathe([[1.42, -.7], [1.5, .6], [1.6, .62], [1.6, .76], [1.18, .76], [1.18, .5]], fine ? 28 : 10); g.mat(S.plain).col(0x3a3120); g.lathe([[1.2, .6], [0, .68]], 12); }
  g.at(0, 0, 0);
}
let TUBS = [];
// Seats round the bed: slats on iron feet
function seat(g, x, z, a) { g.at(x, W.h(x, z), z, a); g.mat(S.enamel).col(0x202324); for (const s of [-.7, .7]) { g.box(s, 0, 0, .06, .44, .46); g.box(s, .44, -.24, .06, .46, .06); } g.mat(S.wood).col(0x7a5a3a); for (let k = 0; k < 4; k++) g.box(0, .43, -.17 + k * .12, 1.7, .04, .1); for (let k = 0; k < 3; k++) g.box(0, .56 + k * .13, -.25, 1.7, .1, .035); g.at(0, 0, 0); }

// ---------- the Philharmonic: only its outline, for the houses and trees that must go; the hall itself is w8phil.js ----------
const POD = [[-1401.1, -1571.9], [-1355, -1547.3], [-1310.8, -1523.8], [-1290, -1515.1], [-1278.8, -1528.4], [-1276.8, -1539.8], [-1266.3, -1547.7], [-1302.6, -1612.4], [-1322.3, -1639.7], [-1338, -1633.2], [-1397.3, -1595.4]], DRUM = [-1318.7, -1570, 35.4], TOP = 452.4;
const BRIDGE = [[-1267.8, -1550.3], [-1245.3, -1562.6]];

// ---------- slabs down the middle of the cobbled street ----------
function strip(g) { for (const e of W.edges) { if (!/^Archil Jorjadze Street$/.test(e.n ? W.names[e.n - 1][1] : '') || e.c > 8) continue; const o = [0, 0, 0, 0], n = round(e.L / 1.15), d = e.L / n, w = .46; let r = [];
    for (let i = 0; i <= n; i++) { along(e, i * d, o); const F = s => { const x = o[0] - o[3] * s, z = o[1] + o[2] * s; return [x, W.h(x, z) + .022, z]; }; r.push([F(-w), F(w)]); }
    g.at(0, 0, 0); for (let i = 0; i < n; i++) { const [a, b] = r[i], [c, q] = r[i + 1], k = f => (u, v) => u.map((m, j) => m + (v[j] - m) * f); g.mat(S.concrete).col(0x777a7a, .86 + .26 * vn(i * 3.7, e.i)); g.poly([k(.012)(b, q), k(.988)(b, q), k(.988)(a, c), k(.012)(a, c)].reverse()); } } }

export function build(ctx) {
  const { group, tex, solids, place } = ctx, mat = stone(tex); watch(group);
  // the big trees on the paving of Pushkin Park stand in round stone tubs
  { const t = W.t, L = []; for (let i = 0; i < t.n; i++) if (abs(t.x[i]) < 60 && t.z[i] > -145 && t.z[i] < -70 && inPark(t.x[i], t.z[i])) { const p = [t.x[i], t.z[i]]; if (BASINS.every(b => hypot(b[0] - p[0], b[1] - p[1]) > b[2] + 2.5) && L.every(q => hypot(q[0] - p[0], q[1] - p[1]) > 9) && !W.edges.some(e => e.c < 9 && abs(e.P[0] - p[0]) < 90 && abs(e.P[1] - p[1]) < 90 && off(p, Array.from({ length: e.k }, (_, j) => [e.P[2 * j], e.P[2 * j + 1]])) < e.w / 2 + 3)) L.push(p); } TUBS = L.slice(0, 9); }
  const near = (x, z, r, see, far, make) => piece({ x, z, y: W.h(x, z), r, see, group, far, make });
  { const g = new Geo(); for (const R of ROOFS) roof(g, R, false); const far = g.mesh(mat); group.add(far);
    near(135, -404, 25, 95, far, function* (n) { const g = new Geo(); for (const [i, R] of ROOFS.entries()) { const C = roof(g, R, true); yield; stall(g, C, R, 31 + i); yield; } for (const [x, z, c] of [[127.5, -395.5, 0xb03038], [132.4, -402.6, 0xb03038], [135.4, -410.6, 0x2c3c66], [121.6, -393.2, 0x2c3c66]]) parasol(g, x, z, c); n.add(g.mesh(mat));
      const green = group.parent?.userData.green; if (green) { const L = []; for (let k = 0; k < 26; k++) { const C = ROOFS[k % 2].p, i = 1 + (k * 7 % (C.length - 1)), f = vn(k, 3.3), a = C[i - 1], b = C[i], l = hypot(b[0] - a[0], b[1] - a[1]), s = 2.9 + vn(k, 9) * .5, x = a[0] + (b[0] - a[0]) * f - (b[1] - a[1]) / l * -s * -1, z = a[1] + (b[1] - a[1]) * f + (b[0] - a[0]) / l * -s * -1; L.push([x, W.h(x, z) + .1, z, k * 1.7, .45 + .35 * vn(k, 5)]); } green.put(n, 'bush', L); } });
    for (const R of ROOFS) fence(solids, R.p, 1.7); place('flowers', 128, -400, W.h(128, -400)); }
  { const g = new Geo(); parks(g, false); const far = g.mesh(mat); group.add(far);
    near(-110, -600, 60, 200, far, function* (n) { const g = new Geo(); parks(g, true); yield; for (let k = 0; k < 9; k++) { const a = k / 9 * 2 * PI + .3; if (k === 0 || k === 5) continue; const x = BED[0] + sin(a) * 12.4, z = BED[1] + cos(a) * 12.4; if (STAIRS.some(s => off([x, z], s) < 6)) continue; seat(g, x, z, a + PI); } n.add(g.mesh(mat)); const green = group.parent?.userData.green; if (green) { const L = []; for (let k = 0; k < 16; k++) { const a = k * PI / 8; L.push([BED[0] + sin(a) * 4.9, W.h(BED[0], BED[1]) + .72, BED[1] + cos(a) * 4.9, k, .5]); } for (const [x, z] of TUBS) for (let k = 0; k < 6; k++) L.push([x + sin(k) * .85, W.h(x, z) + .6, z + cos(k) * .85, k, .38]); green.put(n, 'bush', L); } });
    for (const s of STAIRS) for (const q of sides(s)) fence(solids, q, .4); for (const L of WALLS) fence(solids, L, .4); solids.push([BED[0], BED[1], BED[2] + .2]); for (const b of BASINS) solids.push([b[0], b[1], b[2] + .2]); for (const [x, z] of TUBS) solids.push([x, z, 1.7]); }
  place('philharmonic', DRUM[0], DRUM[1], TOP); // built in w8phil.js
  near(-130, -490, 90, 110, null, function* (n) { const g = new Geo(); strip(g); if (g.n) { const m = g.mesh(mat); m.castShadow = false; n.add(m); } yield; });
}
export const update = () => { };          // narikala.js runs the workshop's near parts
export const lab = o => bench({ build }, o, o.p.park ? [-200, -670, -40, -520] : o.p.hall ? [-1420, -1660, -1220, -1490] : [90, -450, 170, -365]);
