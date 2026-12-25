// The two King David towers above Heroes Square (flats 32 floors, offices 19) on their common podium; the block of m² at 9-11 Mirtskhulava Street with its yard;
// the filling station and the overgrown bank on the right-bank embankment; the crossings of the junction below the towers.
// Plans: OpenStreetMap (ODbL), December 2026. Looks: photographs and pictures of the developers, looked at only. notes/w9king.md
import { W } from '../world.js';
import { S, GL, Place, ccw, frame, fence } from './iveria.js';
import { Spot, cleared, trees, lawn, free, lamp, bench } from './stadium.js';
import { fell } from './oldchurches.js';

const { hypot, min, max, round, sin, cos, atan2, PI } = Math;
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const lay = (k, P) => { const n = W.ground.length; lawn(P); W.ground[n].k = k; };
const chaos = i => { const v = sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

// ---------- King David
const KX = -1340, KZ = -2610, KY = 429, rel = (P, x, z) => P.map(p => [p[0] - x, p[1] - z]);
const HOMES = [[-1349.3, -2561.3], [-1344.2, -2557.8], [-1336.5, -2557.1], [-1308.7, -2560.8], [-1305.2, -2569.2], [-1309.9, -2582.3], [-1318.4, -2599.7], [-1321.5, -2606.2], [-1328.9, -2608.8], [-1335.7, -2606.4], [-1347.9, -2596.8], [-1357, -2587.9]];
const OFFICE = [[-1327.4, -2624.3], [-1333, -2643.3], [-1338.6, -2661.2], [-1344.6, -2662.2], [-1368.1, -2647.7], [-1368.7, -2640.5], [-1366.4, -2626.2], [-1360, -2617.3], [-1347.3, -2620.6], [-1334.1, -2621.3]];
const PODIUM = [[-1368.1, -2647.7], [-1368.7, -2640.5], [-1366.4, -2626.2], [-1360.9, -2614.9], [-1360.2, -2606.8], [-1360.8, -2601.7], [-1357, -2587.9], [-1349.3, -2561.3], [-1344.2, -2557.8], [-1336.5, -2557.1], [-1308.7, -2560.8], [-1305.2, -2569.2], [-1309.9, -2582.3], [-1318.4, -2599.7], [-1321.5, -2606.2], [-1327.4, -2624.3], [-1333, -2643.3], [-1338.6, -2661.2], [-1344.6, -2662.2]];
const soft = (P, n) => { for (; n--;) P = P.flatMap((a, i) => { const b = P[(i + 1) % P.length]; return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]]; }); return P; };
// outline moved outwards by k (or k(i)); lengths run along it
const outward = P => P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
const TAUPE = S(0xb4a99c, -2, .55, .15), PALE = S(0xcfc8bd, 2, .8), CROWN = S(0x35302d, -3, .5, .3), ROOF = S(0x77736d, 14, .95), SHADE = S(0x242526, -1, .7), POST = S(0xa79d92, -2, .6), SASH = S(0x3c5a6c, -1, .3, .4), STONE = S(0xbdb3a3, 3, .85);
function* king(s, g, fine) {
  s.in(); g.in(); const FH = 3.45, TOP = 15, body = P => { const O = ccw(soft(rel(P, KX, KZ), fine ? 2 : 1)), N = outward(O), U = [0]; for (let i = 0; i < O.length; i++) { const b = O[(i + 1) % O.length]; U.push(U[i] + hypot(b[0] - O[i][0], b[1] - O[i][1])); }
    const n = O.length, at = (i, k, y) => [O[i % n][0] + N[i % n][0] * k, y, O[i % n][1] + N[i % n][1] * k];
    const skin = (q, k0, k1, y0, y1) => { for (let i = 0; i < n; i++) q.quad(at(i, k0, y0), at(i + 1, k0, y0), at(i + 1, k1, y1), at(i, k1, y1), [[U[i], y0], [U[i + 1], y0], [U[i + 1], y1], [U[i], y1]]); };
    // a ledge round the floor: it swells and sinks as it goes
    const ledge = (y, k, h, sway, ph, from = k - 1) => { const L = U[n], w = u => sin(u / L * 6.28318 * 3 + ph) * sway, lo = i => y - h * .5 + w(U[i]) * .55, hi = i => y + h * .5 + w(U[i]) * 1.25, o = i => k + w(U[i]) * .8; for (let i = 0; i < n; i++) { const j = i + 1, jj = j; s.quad(at(i, o(i), lo(i)), at(j, o(jj % n), lo(jj % n)), at(j, o(jj % n), hi(jj % n)), at(i, o(i), hi(i))); if (fine) { s.quad(at(i, o(i), hi(i)), at(j, o(jj % n), hi(jj % n)), at(j, from, hi(jj % n)), at(i, from, hi(i))); s.quad(at(i, from, lo(i)), at(j, from, lo(jj % n)), at(j, o(jj % n), lo(jj % n)), at(i, o(i), lo(i)), 0, [.45, .45, .75, .75]); } } };
    const deck = (k, y, down) => { const R = O.map((p, i) => [p[0] + N[i][0] * k, p[1] + N[i][1] * k]); if (!down) s.lid(R, y); else { const b = s.n; s.lid(R, y); for (let i = s.I.length - (R.length - 2) * 3; i < s.I.length; i += 3) { const t = s.I[i]; s.I[i] = s.I[i + 1]; s.I[i + 1] = t; } for (let i = b; i < s.n; i++) s.N[i * 3 + 1] = -127; } };
    return { O, N, U, n, at, skin, ledge, deck }; };
  // podium: pale stone down the slope on the river side, dark shop glass, two taupe bands, a planted deck
  const P = body(PODIUM); s.mat(STONE); P.skin(s, .25, .25, -10, 1.2); g.mat(GL(0x3a3f42, 1.5, 3.45, .35, 1, 0x5a7482, .35)); P.skin(g, 0, 0, 1.2, TOP); s.mat(TAUPE); for (const y of [1.2, 8.1, TOP + .2]) P.ledge(y, y > 9 ? 1.1 : .5, y > 9 ? 1.5 : .7, y > 9 ? .3 : 0, .4, -.3); s.mat(PALE); P.deck(0, TOP + .15); yield;

  { const T = body(HOMES), F1 = 14, y1 = TOP + F1 * FH, t = f => .2 - 2.3 * f / F1; g.mat(GL(0x2c3a42, 1.3, FH, .25, 1, 0x93a9b3, .55)); T.skin(g, t(0), t(F1), TOP, y1); s.mat(ROOF); T.deck(t(F1), y1);
    if (fine) { s.mat(SASH); let c = 0; for (let f = 0; f < F1; f++) for (let i = 0; i < T.n; i++) { const l = T.U[i + 1] - T.U[i]; for (let u = .4; u < l - .5; u += 2.6) { if (chaos(++c) > .42) continue; const a = T.at(i, t(f + .4) + .06, 0), b = T.at(i + 1, t(f + .4) + .06, 0), q = (v, y, o = 0) => [a[0] + (b[0] - a[0]) * v / l + T.N[i][0] * o, TOP + f * FH + y, a[2] + (b[2] - a[2]) * v / l + T.N[i][1] * o]; s.quad(q(u, .9, .16), q(u + .5, .9, .16), q(u + .5, 2.5, 0), q(u, 2.5, 0)); } if (i % 24 === 0) yield; } }
    // the open floors: round posts under the upper block
    const y2 = y1 + 5.6; g.mat(GL(0x2a2c2e, 1.6, 5.6, .5, 1, 0x3f5561, .2)); T.skin(g, -6, -6, y1, y2); s.mat(POST); for (let i = 0; i < T.n; i += fine ? 4 : 2) s.rod(T.at(i, -3.2, y1), T.at(i, -3.2, y2), .55, .55, fine ? 12 : 5); s.mat(SHADE); T.deck(-1, y2, true); yield;
    const F2 = 10, y3 = y2 + F2 * FH, m = GL(0x413c39, 1.35, FH, .55, 0, 0x93a4ab, .75); for (let f = 0; f < F2; f++) { const k = -1.1 - .09 * f; g.mat(m); T.skin(g, k, k, y2 + f * FH, y2 + (f + 1) * FH); s.mat(TAUPE); T.ledge(y2 + f * FH + .1, k + 1, f ? .62 : 1.3, f ? .24 : .1, f % 2 * PI + 1); if (f % 3 === 2) yield; } s.mat(TAUPE); T.ledge(y3 + .3, -1, 1.1, .15, 2); s.mat(PALE); T.deck(-1.4, y3 + .2);
    // terrace floor, then the dark ring with the golden glass
    g.mat(GL(0xb9b2a8, 1.4, 6.4, .5, 1, 0x9fb0b4, .4)); T.skin(g, -5.2, -5.2, y3, y3 + 6.4); s.mat(CROWN); T.skin(s, -5, -2.2, y3 + 5, y3 + 6.6); T.skin(s, -2.2, -2, y3 + 6.6, y3 + 7.4); g.mat(GL(0x2d2926, 1.2, 3, .2, 1, 0xa98d5c, .65)); T.skin(g, -2.7, -2.5, y3 + 7.4, y3 + 9.8); s.mat(CROWN); T.skin(s, -2, -2.3, y3 + 9.8, y3 + 10.9); s.mat(ROOF); T.deck(-2.6, y3 + 10.4); const cx = T.O.reduce((a, p) => a + p[0], 0) / T.n, cz = T.O.reduce((a, p) => a + p[1], 0) / T.n; s.mat(CROWN).rod([cx, y3 + 10, cz], [cx, y3 + 19, cz], .16, .05, 6); yield; }

  { const T = body(OFFICE), F = 15; for (let f = 0; f < F; f++) { const k = .1 - .13 * f; g.mat(GL(0x34383a, 1.4, FH, .3, 1, 0x8a979c, .3 + f * .03)); T.skin(g, k - .5, k - .5, TOP + f * FH, TOP + (f + 1) * FH); s.mat(TAUPE); T.ledge(TOP + (f + 1) * FH, k + .75, .85, .42, f % 2 * PI + f * .35); if (f % 4 === 3) yield; }
    const y = TOP + F * FH; s.mat(PALE); T.deck(-1.9, y + .1); g.mat(GL(0x34383a, 1.6, 3.8, .3, 1, 0x8a979c, .5)); T.skin(g, -5, -5, y, y + 3.8); s.mat(SHADE); T.deck(-1.2, y + 3.8, true); s.mat(TAUPE); T.skin(s, -1.2, -.8, y + 3.8, y + 4.3); T.skin(s, -.8, -1.4, y + 4.3, y + 4.9); T.deck(-1.4, y + 4.9); s.mat(POST); for (let i = 0; i < T.n; i += fine ? 4 : 2) s.rod(T.at(i, -2.4, y), T.at(i, -2.4, y + 3.9), .22, .22, 6); yield; }
}

// ---------- m²: [outline, floors, turn of the pattern]
const MX = -2320, MZ = -5845, MY = 414.4, BLOCKS = [
  [[[-2329.5, -5781], [-2311, -5784.7], [-2320.5, -5831.5], [-2339, -5827.8]], 19, 0],
  [[[-2340.1, -5835.7], [-2321.8, -5839.4], [-2329.6, -5878.3], [-2388.3, -5866.6], [-2400.1, -5836.4], [-2401.4, -5833.2], [-2384.4, -5826.6], [-2375.1, -5850.3], [-2344.2, -5856.5]], 22, 1],
  [[[-2370.7, -5759.6], [-2366.9, -5741.2], [-2299.7, -5755], [-2303.4, -5773.4]], 14, 2],
  [[[-2409.5, -5822.6], [-2428.4, -5778.2], [-2410.7, -5770.7], [-2391.9, -5815.2]], 17, 3],
  [[[-2255.1, -5851.8], [-2236.8, -5765.2], [-2282, -5755.7], [-2286.2, -5775.6], [-2260.2, -5781], [-2270.4, -5829.1], [-2295.1, -5824], [-2299, -5842.5]], 22, 4],
  [[[-2305.6, -5848.5], [-2308.3, -5861.9], [-2249.8, -5873.7], [-2247.1, -5860.2]], 0, 0],
  [[[-2358.6, -5912.5], [-2369.9, -5901.2], [-2371.3, -5899.4], [-2353.3, -5882.2], [-2339.5, -5896.7], [-2357.1, -5913.4]], 20, 1],
  [[[-2359.6, -5924.9], [-2371.3, -5936.9], [-2378.5, -5929], [-2385.9, -5929.2], [-2386.3, -5909.1], [-2377.6, -5908.9], [-2369.9, -5901.2], [-2358.6, -5912.5], [-2363.2, -5917]], 22, 2],
  [[[-2359.6, -5924.9], [-2355.5, -5920.8], [-2336.7, -5939], [-2316.6, -5934.2], [-2311.9, -5952.6], [-2337.1, -5957.6], [-2354.2, -5956.1], [-2371.3, -5936.9]], 20, 3]];
const WHITE = S(0xe6e5e1, 0, .85), GREY = S(0x6b6763, 0, .85), RUST = S(0x5e3526, -2, .7), LIGHT = S(0xc4c1bb, 0, .85), RAIL = S(0x3f4244, -1, .5, .4);
function* homes(s, g, fine) {
  s.in(); g.in(); const FH = 3.05, SHOP = 7.4; let job = 0;
  for (const [P0, F, turn] of BLOCKS) {
    const O = ccw(rel(P0, MX, MZ)), Y = P0.reduce((a, p) => a + W.h(...p), 0) / P0.length - MY, y0 = Y + SHOP, y1 = y0 + F * FH;
    for (let e = 0; e < O.length; e++) {
      const a = O[e], b = O[(e + 1) % O.length], L = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, p = (t, k, y) => [a[0] + dx * t - dz * k, y, a[1] + dz * t + dx * k];
      const face = (q, t0, t1, k, lo, hi, u0) => q.quad(p(t0, k, lo), p(t1, k, lo), p(t1, k, hi), p(t0, k, hi), u0 === undefined ? 0 : [[u0, lo - y0], [u0 + t1 - t0, lo - y0], [u0 + t1 - t0, hi - y0], [u0, hi - y0]]);
      const slab = (t0, t1, k, lo, hi, all = true) => { face(s, t0, t1, k, lo, hi); s.quad(p(t0, 0, lo), p(t0, k, lo), p(t0, k, hi), p(t0, 0, hi)); s.quad(p(t1, k, lo), p(t1, 0, lo), p(t1, 0, hi), p(t1, k, hi)); if (all) { s.quad(p(t0, k, hi), p(t1, k, hi), p(t1, 0, hi), p(t0, 0, hi)); s.quad(p(t0, 0, lo), p(t1, 0, lo), p(t1, k, lo), p(t0, k, lo), 0, [.45, .45, .7, .7]); } };
      // ground: a white frame two storeys high with dark shop windows, the rust-brown band over it
      s.mat(WHITE); face(s, 0, L, .02, Y - 3.5, Y + .4); g.mat(GL(0x2d2f31, 1.9, 3.7, .35, 1, 0x4a5a62, .3)); g.quad(p(0, 0, Y + .4), p(L, 0, Y + .4), p(L, 0, y0), p(0, 0, y0), [[0, .4], [L, .4], [L, SHOP], [0, SHOP]]); const m = max(1, round(L / 6)); s.mat(WHITE); for (let i = 0; i <= m; i++) { const t = min(L - .8, max(0, i / m * L - .4)); slab(t, t + .8, .35, Y - 3.5, y0, false); } if (fine) slab(0, L, .3, Y + 3.5, Y + 4); s.mat(RUST); slab(-.4, L + .4, .75, y0 - .7, y0 + .6);
      if (!F) continue;
      const n = max(1, round(L / 3.3)), w = L / n, top = y1 + 1.3; for (let i = 0; i < n; i++) {
        const t0 = i * w, t1 = t0 + w, end = L > 14 && (i === 0 || i === n - 1), k = end ? 5 : L < 9 ? 3 : (i + turn + e * 2) % 5, u = (e * 40 + i * 3.3 + turn * 7) % 190;
        if (k === 0 || k === 3) { const q = .28 * w; s.mat(k ? LIGHT : WHITE); face(s, t0, t0 + q, 0, y0, top); face(s, t1 - q, t1, 0, y0, top); g.mat(GL(k ? 0xc4c1bb : 0xe6e5e1, w - 2 * q, FH, 1.5, 0, 0x52636c, .5)); face(g, t0 + q, t1 - q, 0, y0, y1, u); s.mat(k ? LIGHT : WHITE); face(s, t0 + q, t1 - q, 0, y1, top); if (!k) { slab(t0, t0 + .5, .55, y0, top, false); slab(t1 - .5, t1, .55, y0, top, false); } }
        else { g.mat(GL(fine ? 0x6b6763 : 0xa19e99, w / 2, FH, fine ? 1 : 1.35, 0, 0x4d5d66, .35)); face(g, t0, t1, 0, y0, y1, u); s.mat(GREY); face(s, t0, t1, 0, y1, top);
          if (fine) for (let f = 0; f < F; f++) { const y = y0 + f * FH; s.mat(WHITE); if (end) slab(t0 + .1, t1 - .1, 1.5, y - .15, y + 1.05); else { slab(t0 + .3, t1 - .3, 1.15, y - .15, y + .08); s.mat(RAIL); face(s, t0 + .3, t1 - .3, 1.13, y + .92, y + 1.02); face(s, t0 + .3, t1 - .3, 1.12, y + .16, y + .24); for (let j = 0; j < 5; j++) { const t = t0 + .3 + j * (w - .66) / 4; face(s, t, t + .06, 1.12, y + .08, y + .95); } } }
          else if (end) { s.mat(WHITE); for (let f = 0; f < F; f += 4) face(s, t0, t1, 1.1, y0 + f * FH, y0 + f * FH + 1.1); } }
        if (++job % 12 === 0) yield; }
      // the brown frame: up one corner and along the roof
      s.mat(RUST); slab(-.5, L + .5, 1.65, y1 + .5, y1 + 1.9); if (L > 14) slab(L - .9, L + .1, 1.65, e % 2 ? y0 : y0 + F * FH * .45, y1 + .5, false);
    }
    s.mat(ROOF); s.lid(O, F ? y1 + .9 : y0 + .5); if (F) { const cx = (O[0][0] + O[1][0] + O[2][0]) / 3, cz = (O[0][1] + O[1][1] + O[2][1]) / 3; s.mat(LIGHT); s.box(cx - 2.5, y1 + .9, cz - 2.5, cx + 2.5, y1 + 4, cz + 2.5, 'd'); } yield;
  }
}
// the yard: a fenced pitch, a round playground, benches, bays paved in red
const YARD = [[-2370, -5773], [-2341, -5779], [-2350, -5823], [-2378.5, -5817]], C = [-2355.5, -5788], G = [-2364, -5810], YA = 1.373;     // along the lanes
function* yard(k, near) {
  const o = this, y = (x, z) => W.h(x, z) - o.y; { const top = max(...[[-13, -8], [13, -8], [13, 8], [-13, 8]].map(([u, v]) => y(C[0] + u * cos(YA) + v * sin(YA), C[1] - u * sin(YA) + v * cos(YA)))) + .06;
    k.push(C[0] - o.x, top, C[1] - o.z, YA); k.s('concrete', 0xb4afa6).box(-13.4, 13.4, -1, 0, -7.9, 7.9); k.s('pitch', 0x3f7d45).box(-13, 13, 0, .03, -7.5, 7.5); k.s('paint', 0xf0f0ea); for (const v of [-7, 7]) k.box(-12.4, 12.4, .03, .04, v - .05, v + .05); for (const u of [-12.4, 0, 12.4]) k.box(u - .05, u + .05, .03, .04, -7, 7);
    k.s('metal', 0x2f5a3c); const post = (u, v) => k.bar([u, 0, v], [u, 4, v], .07); for (let u = -13; u <= 13; u += 3.25) { post(u, -7.6); post(u, 7.6); } for (let v = -3.8; v < 7; v += 3.8) { post(-13, v); post(13, v); } for (const h of near ? [.1, 1, 2, 3, 4] : [2, 4]) { for (const v of [-7.6, 7.6]) k.bar([-13, h, v], [13, h, v], .035); for (const u of [-13, 13]) k.bar([u, h, -7.6], [u, h, 7.6], .035); }
    k.s('paint', 0xf0f0ea); for (const u of [-12.3, 12.3]) k.bar([u, 0, -1.5], [u, 2, -1.5], .09).bar([u, 0, 1.5], [u, 2, 1.5], .09).bar([u, 2, -1.5], [u, 2, 1.5], .09); k.pop(); } yield;
  const gy = y(...G) + .05; k.push(G[0] - o.x, gy, G[1] - o.z, YA); k.s('concrete', 0xb4afa6).cyl(0, 0, -.8, .02, 6.6, 6.6, 24); k.s('pitch', 0x4c8f58).cyl(0, 0, 0, .05, 6.2, 6.2, 24);
  k.s('paint', 0xd9b02c); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.bar([u, 0, v], [u, 3, v], .12); k.s('wood', 0x9a6a3c).box(-1.1, 1.1, 1.4, 1.5, -1.1, 1.1, ''); k.s('paint', 0xc8472f); k.q([-1.3, 3, -1.3], [1.3, 3, -1.3], [1.3, 3.8, 0], [-1.3, 3.8, 0]).q([1.3, 3, 1.3], [-1.3, 3, 1.3], [-1.3, 3.8, 0], [1.3, 3.8, 0]); k.s('paint', 0xe8e6df).q([1.1, 1.45, -.5], [1.1, 1.45, .5], [3.6, .2, .5], [3.6, .2, -.5], [0, 1, 0]); k.pop(); yield;
  for (const [x, z, a] of [[-2355, -5808, 0], [-2357, -5814, .4], [-2371, -5803, 1.4], [-2346, -5806, 1.4], [-2368, -5817, .2]]) bench(k, x - o.x, y(x, z), z - o.z, a); for (const [x, z] of [[-2344, -5804], [-2374, -5796], [-2352, -5820], [-2368, -5776]]) lamp(k, x - o.x, y(x, z), z - o.z, 5.5, false, 0); yield;
}

// ---------- the filling station under the bank
const PUMP = [-1806.3, -3697.4], PA = -.985, SHOPB = [[-1809, -3685], [-1794, -3673], [-1789, -3681], [-1804, -3692.5]], APRON = [[-1819, -3717], [-1812, -3721], [-1800, -3706.5], [-1771, -3672.5], [-1801, -3667.5], [-1817, -3682]];
const WOOD = [[-1832, -3701], [-1837, -3716], [-1845, -3752], [-1853, -3764], [-1874, -3784], [-1907, -3813], [-1932, -3833], [-1941, -3835], [-1956, -3818], [-1987, -3778], [-1950, -3747], [-1933, -3743], [-1946, -3744], [-1936, -3702], [-1910, -3691], [-1900, -3701], [-1883, -3705], [-1869, -3701]];
const DIRT = [[-1933, -3743], [-1910, -3736], [-1888, -3727], [-1889, -3720], [-1914, -3719], [-1928, -3727]];
function* station(k, near) {
  const o = this, y = (x, z) => W.h(x, z) - o.y; const [cx, cz] = PUMP; k.push(cx - o.x, y(cx, cz), cz - o.z, PA);
  k.s('concrete', 0xb6b2aa).box(-5.6, 5.6, -.6, .16, -1.1, 1.1); k.s('metal', 0xd9dbda); for (const u of [-4.6, 4.6]) k.cyl(u, 0, .1, 5, .2, .2, 10); k.s('paint', 0xf1f1ee).box(-7.6, 7.6, 5, 5.95, -4.4, 4.4, ''); k.s('paint', 0x1f5fa6).box(-7.65, 7.65, 5.12, 5.42, -4.45, 4.45, 'bt'); k.s('paint', 0xc4312c).box(-7.65, 7.65, 5.5, 5.62, -4.45, 4.45, 'bt'); k.s('lamp', 0xfff4dd); k.r = 1; for (const u of [-6, -2, 2, 6]) for (const v of [-3, 3]) k.box(u - .5, u + .5, 4.97, 5, v - .5, v + .5, 't'); k.r = 0;
  for (const u of [-2.4, 2.4]) { k.s('paint', 0xeeeeea).box(u - .55, u + .55, .16, 1.9, -.35, .35); k.s('paint', 0x1f5fa6).box(u - .57, u + .57, 1.9, 2.2, -.38, .38); if (near) { k.s('dark', 0x16181a).box(u - .35, u + .35, 1.2, 1.7, -.37, .37); k.s('metal', 0x222426).bar([u + .5, 1.3, .4], [u + .42, .5, .5], .04).bar([u - .5, 1.3, -.4], [u - .42, .5, -.5], .04); } } k.pop(); yield;
  // shop: one storey, glass towards the pumps and the road
  { const [a, b, c, d] = SHOPB, by = y(-1799, -3683), L = hypot(b[0] - a[0], b[1] - a[1]), D = hypot(c[0] - b[0], c[1] - b[1]), mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, w = L / 2, h = D / 2; k.push(mx - o.x, by, mz - o.z, atan2(-(b[1] - a[1]), b[0] - a[0]));
    k.s('plaster', 0xe9e8e3).box(-w, w, -2, 4.3, -h, h, 'b'); k.s('paint', 0x1f5fa6).box(-w - .12, w + .12, 3.5, 4.1, -h - .12, h + .12, 'b'); k.s('bitumen', 0x6f6c67).box(-w + .2, w - .2, 4.3, 4.35, -h + .2, h - .2); k.s('glass', 0x46505a).box(-w + 1, w - 1, .3, 3, -h - .05, -h + .1, 'k' && ''); k.s('metal', 0xe0e0dc); for (let u = -w + 1; u <= w - .9; u += (2 * w - 2) / 8) k.box(u - .04, u + .04, .2, 3.05, -h - .1, -h); k.s('glass', 0x46505a).box(-w - .05, -w + .1, .3, 3, -h + 1, h - 3, ''); k.s('tin', 0xb8bbba); for (const u of [-5, 1]) k.box(u, u + 1.6, 4.35, 5.3, -1, .4); k.pop(); } yield;
  // price board by the road
  { const x = -1815.5, z = -3717; k.push(x - o.x, y(x, z), z - o.z, PA); k.s('metal', 0xc9cbca).box(-.12, .12, -.5, 7.6, -1, 1); k.s('paint', 0xf1f1ee).box(-.17, .17, 6, 7.6, -1.05, 1.05, ''); k.s('paint', 0x1f5fa6).box(-.18, .18, 6.4, 6.9, -.8, .8, ''); k.s('paint', 0x202428).box(-.17, .17, 2.4, 5.9, -1.05, 1.05, ''); k.s('lamp', 0xe8f4e4); k.r = 1; for (let i = 0; i < 4; i++) k.box(-.19, .19, 2.7 + i * .82, 3.1 + i * .82, -.1, .8, ''); k.r = 0; k.pop(); }
  for (const [x, z, a] of [[-1786, -3687, 2.5], [-1808, -3713.5, 2.5]]) lamp(k, x - o.x, y(x, z), z - o.z, 8, false, a); yield;
}

export const parts = { king, homes, yard, station };
export const ids = ['kingdavid', 'm2mirtskhulava'];
const CROSS = [[-1421, -2958], [-1431, -2952], [-1536, -3156], [-1527, -3161], [-1553, -3160], [-1561, -3143], [-1568, -3135]], fork = (x, z) => x > -1590 && x < -1360 && z > -3175 && z < -2800;
export const clear = cleared([[-2325, -5806], [-2307, -5834], [-2269, -5804], [-2278, -5861], [-2342, -5943], [-2375, -5918], [-2356, -5898], [-2365, -5851], [-2365, -5800], [-2410, -5797], [-2335, -5757], [-2360, -5777], [-1801, -3688], [-1946, -3818]], () => {
  { const z0 = W.noZebra; W.noZebra = (x, z) => fork(x, z) && !CROSS.some(c => hypot(c[0] - x, c[1] - z) < 7) || !!z0?.(x, z); }
  const box = (x, z) => x > -1965 && x < -1822 && z > -3835 && z < -3695 || x > -2405 && x < -2235 && z > -5960 && z < -5740, f0 = W.fenceSkip, n0 = W.noFence; W.noFence = (x, z) => box(x, z) || !!n0?.(x, z); W.fenceSkip = P => { for (let i = 0; i < P.length; i += 2) if (!box(P[i], P[i + 1])) return !!f0?.(P); return true; };
  if (W.hunt?.frame) W.hunt.frame = W.hunt.frame.filter(q => hypot(q[1] / 5 + 2237, q[2] / 5 + 5765.2) > 3);     // block 7 was drawn as a bare concrete frame by plainthings.js
  lay(1, WOOD); lay(6, DIRT); lay(12, APRON); lay(3, [[-2372, -5741], [-2298, -5756], [-2247, -5752], [-2232, -5764], [-2250, -5876], [-2390, -5875], [-2404, -5834], [-2432, -5777], [-2410, -5768]]); lay(1, YARD); lay(3, [[-2376, -5803], [-2346, -5808], [-2350, -5822], [-2378, -5817]]);
  lay(12, [[-1371, -2560], [-1376, -2584], [-1400, -2588], [-1404, -2562]]); lay(3, [[-1371, -2655], [-1372, -2640], [-1369, -2625], [-1363, -2606], [-1360, -2588], [-1351, -2559], [-1354, -2557], [-1363, -2586], [-1368, -2612], [-1376, -2640], [-1375, -2656]]);
  const hard = (x, z) => inside(APRON, x, z) || inside(PODIUM, x, z) || BLOCKS.some(b => inside(b[0], x, z)) || hypot(x - G[0], z - G[1]) < 7.5 || hypot(x - C[0], z - C[1]) < 14, t0 = W.treeless; W.treeless = (x, z) => hard(x, z) || !!t0?.(x, z); fell(hard, [[-1800, -3695, 40], [-1340, -2610, 60], [-2320, -5845, 130]]);
  const L = []; let c = 0; for (let z = -3834; z < -3690; z += 6.6) for (let x = -1986; x < -1830; x += 6.6) { const a = x + (chaos(++c) - .5) * 5, b = z + (chaos(c + 999) - .5) * 5, r = chaos(c + 77); if (r < .8 && inside(WOOD, a, b) && !inside(DIRT, a, b) && free(a, b, 1.6)) L.push([a, b, r < .1 ? 32 + 13 : r < .16 ? 32 + 12 : r < .5 ? 2 : 3]); }
  for (const p of [[-2343.5, -5782], [-2346, -5796], [-2349, -5812], [-2371.5, -5780], [-2374, -5792], [-2372, -5815], [-2360, -5820], [-2353, -5803], [-2367, -5802], [-2352, -5816], [-2376, -5739], [-2356, -5734.5], [-2340, -5738], [-2324, -5741], [-2308, -5744.5], [-2348, -5868], [-2275, -5880], [-2292, -5876], [-2310, -5872], [-1372, -2609], [-1376, -2622], [-1381, -2636], [-1366, -2578], [-1358, -2556], [-1340, -2551], [-1322, -2553]]) if (free(p[0], p[1], 1)) L.push([p[0], p[1], chaos(p[0]) < .5 ? 2 : 3]);
  trees(L);
});

export function build(ctx) {
  const { tex, group, solids, place } = ctx, two = f => [(s, g) => f(s, g, false), (s, g) => f(s, g, true)], put = (x, y, z, f, r, id) => { const p = new Place(tex, ...two(f), r, 330); p.position.set(x, y, z); group.add(p); place(id, x, z, y); };
  put(KX, KY, KZ, king, 60, 'kingdavid'); put(MX, MY, MZ, homes, 125, 'm2mirtskhulava');
  const add = q => group.add(new Spot(q, tex)); add({ x: -2358, z: -5798, y: W.h(-2358, -5798), r: 30, show: 260, make: yard }); add({ x: -1801, z: -3692, y: W.h(-1801, -3692), r: 28, show: 300, make: station });
  const shut = (P, x, z) => { const F = frame(x, 0, z, 0), O = ccw(rel(P, x, z)).reverse(); fence(solids, F, [...O, O[0]]); }; shut(PODIUM, KX, KZ); for (const [P] of BLOCKS) shut(P, MX, MZ); shut(SHOPB, -1801, -3692);
}
