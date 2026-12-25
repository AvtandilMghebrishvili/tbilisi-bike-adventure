// Round the Ilia University campus: the three towers of Alliance Highline, the football ground with its running track behind the wall of Tamarashvili Avenue,
// the building site north of it, and the yard of the campus (paving, lawns, car park, courts, the wall in the east, the gate on Chavchavadze).
// Plans: OpenStreetMap (ODbL). Looks: own reading of street photographs of 2023-2024. The campus houses themselves stand in iliauni.js. Notes: notes/x-ilia.md
import * as T from '../../lib/three.module.js';
import { W, rand } from '../world.js';
import { wall as stop } from '../solids.js';
import { Mk, L, skin, Site, spot, labOf } from './chronicle.js';
import { cleared, lawn, trees, free } from './stadium.js';
import { fell } from './oldchurches.js';

export const ids = ['iliacampus'];
const { min, max, abs, hypot, sin, cos, PI, ceil, round, atan2 } = Math, mix = (a, b, t) => a + (b - a) * t, G = (x, z) => W.h(x, z);
const lay = (k, P) => { const n = W.ground.length; lawn(P); W.ground[n].k = k; };
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };

// ---------- plans
// middle, storeys, storey height, angle and turn of the swelling. Residential 40, apartments 33, hotel 26
const TOWERS = [[-4670.8, -2198.2, 40, 3.3, .6, .4], [-4718, -2194, 33, 3.3, 2.6, .5], [-4767.1, -2189.7, 26, 3.35, 4.4, .56]], TO = [-4718, -2194];
const PODIUM = [[[-4782.9, -2204.3], [-4780.5, -2174.6], [-4743, -2177.6], [-4745.4, -2207.4]], [[-4745.4, -2207.4], [-4743, -2177.6], [-4694, -2181.6], [-4696.4, -2211.4]], [[-4696.4, -2211.4], [-4694, -2181.6], [-4655.4, -2184.8], [-4657.8, -2214.6]]];
const TRACK = [[-4635, -2134], [-4630.8, -2130.2], [-4623.4, -2125.9], [-4616.9, -2123.5], [-4616.5, -2120.8], [-4503.5, -2136.6], [-4497.8, -2139.1], [-4493.7, -2142.3], [-4489.2, -2148.3], [-4486.6, -2153.1], [-4484.2, -2160.1], [-4482.5, -2166.7], [-4481.4, -2173.3], [-4481.1, -2179.4], [-4481.2, -2184.8], [-4482.4, -2190.2], [-4484.6, -2195.4], [-4487.5, -2199.9], [-4493.4, -2206], [-4499.6, -2211.1], [-4506.1, -2215.3], [-4511.1, -2217.1], [-4515.3, -2217.4], [-4549.9, -2212.7], [-4617.9, -2202.7], [-4624.6, -2200.8], [-4629.7, -2198], [-4634.4, -2194.2], [-4638.9, -2188.2], [-4642.9, -2178.9], [-4645.1, -2172.7], [-4645.9, -2165.6], [-4645.6, -2156.6], [-4643.8, -2147.6], [-4639.3, -2139]];
const FIELD = [[-4486.2, -2181.9], [-4486.2, -2177.5], [-4487, -2171.2], [-4488.2, -2164.1], [-4490.3, -2158.1], [-4491.8, -2153.6], [-4494.3, -2148.8], [-4497.8, -2145.4], [-4503.9, -2142.1], [-4609.3, -2127], [-4614, -2128.2], [-4620, -2130.4], [-4625.5, -2133.5], [-4629.4, -2136.2], [-4633.1, -2139.5], [-4636.1, -2143.8], [-4639.4, -2151.4], [-4641, -2161.8], [-4640.6, -2169.7], [-4638.5, -2176.1], [-4634.1, -2186.4], [-4629.6, -2191.9], [-4625.1, -2194.9], [-4619.6, -2197], [-4514, -2212.1], [-4511.1, -2211.6], [-4506.2, -2209.3], [-4501.5, -2205.9], [-4496.8, -2202.4], [-4493.2, -2198.7], [-4490.9, -2195.6], [-4489.1, -2192.8], [-4487.2, -2188.5]];
const PITCH = { x: -4561.7, z: -2169.5, a: 2.999, l: 106.7 }, FO = [-4562, -2140];
const PLOT = [[-4632.4, -2070.9], [-4591.9, -2074.8], [-4583.7, -2022.3], [-4536.1, -2028.9], [-4534.1, -2038.1], [-4520.3, -2041.9], [-4492.5, -2052.2], [-4495.7, -2074.7], [-4503.3, -2073.8], [-4509.7, -2126.5], [-4620.8, -2114.5], [-4638.4, -2109.3]];
const CAMPUS = [[-4270.4, -2056.1], [-4304.5, -2054.5], [-4329.9, -2051.4], [-4371.5, -2044.9], [-4417, -2039], [-4424, -2090.2], [-4431, -2150.5], [-4429.3, -2166.9], [-4432.5, -2195.3], [-4430.6, -2197.2], [-4394.8, -2191.2], [-4375, -2187.6], [-4374.5, -2141.5], [-4308.1, -2147.1], [-4307.6, -2141.2], [-4281.1, -2124.3], [-4274.9, -2066.3], [-4272, -2066.5]], YO = [-4345, -2105];
// lawns with their kerbs: behind the western fence, round S, before F, round the court, between the houses
const LAWNS = [[[-4419.6, -2061.5], [-4413, -2062], [-4416, -2086.6], [-4423, -2085.6]], [[-4424.6, -2094], [-4412.6, -2095], [-4416.6, -2130], [-4420, -2148], [-4430.2, -2148]], [[-4428.4, -2170], [-4421, -2170], [-4421.4, -2178.4], [-4415, -2189.8], [-4395, -2182], [-4379, -2176], [-4378, -2187], [-4430.8, -2195.4]], [[-4403, -2136], [-4378, -2138], [-4378, -2152], [-4388, -2156], [-4400, -2150]], [[-4370, -2047], [-4364.4, -2047.6], [-4359, -2056], [-4371.6, -2059]], [[-4358.6, -2048.6], [-4331, -2052.6], [-4306, -2055.4], [-4306, -2057], [-4358, -2056]], [[-4343, -2112], [-4312, -2112.4], [-4311, -2122], [-4342, -2122.4]], [[-4340, -2128], [-4300, -2130], [-4308, -2139.6], [-4341, -2142.6]]];
const PARK = [[-4379, -2114], [-4364, -2114.5], [-4355, -2050], [-4372, -2058]];
const BAY = { a: [-4365.2, -2111.5], d: [.137, .9906], n: [-.9906, .137], m: 23, w: 2.55 };   // the row of cars along the way through the yard

const CY = 45, inBox = (P, a, b, c, d) => { for (let i = 0; i < P.length; i += 2) if (P[i] < a || P[i] > c || P[i + 1] < b || P[i + 1] > d) return false; return true; };
export const clear = cleared([...TOWERS.map(t => [t[0], t[1], 1.2]), [-4719, -2194.3, 1], [-4697, -2171, 1.5], [-4655, -2134, 1.5]], () => {
  // one fence of our own instead of the scattered pieces; the wire round the court stays
  const was = W.fenceSkip; W.fenceSkip = P => inBox(P, -4440, -2207, -4262, -2030) && !inBox(P, -4374.6, -2143.6, -4343.4, -2123.4) || inBox(P, -4787, -2210, -4764, -2170) || !!was?.(P);
  const R = rand(515), bad = (x, z) => inside(TRACK, x, z) || TOWERS.some(t => hypot(x - t[0], z - t[1]) < 16) || inside(PLOT, x, z) && x < -4520 || inside(PARK, x, z); fell(bad, [[-4480, -2150, 420]]);
  lay(12, CAMPUS); for (const P of LAWNS) lay(1, P);
  lay(10, PLOT); lay(4, FIELD); W.ground = W.ground.filter(g => !(g.k === 4 && g.r.length === 2 && abs(g.box[0] + 4645.9) < 1));
  const out = [[-4374.6, -2089.4, CY], [-4371.8, -2067.4, CY], [-4369, -2063.6, CY]];
  for (const [x, z, k] of [[-4396, -2139.5, 34], [-4384, -2142, 43], [-4390, -2149, 45], [-4367, -2052, 45], [-4338, -2055, 34], [-4350, -2053.6, 45], [-4326, -2056, 45], [-4334, -2117, 34], [-4322, -2117, 36], [-4336, -2134, 43], [-4324, -2134, 34], [-4313, -2137, 43], [-4304, -2133, 36], [-4287, -2120, 34], [-4279, -2098, 45], [-4277.6, -2084, 45], [-4276.6, -2072, 45]]) out.push([x, z, k]);
  for (let i = 0; i < 26; i++) { const t = i / 26, x = mix(-4622, -4500, t) + R() * 2, z = mix(-2114.5, -2129.5, t) - 2.3; if (!bad(x, z) && R() < .75) out.push([x, z, R() < .6 ? 43 : 45]); }
  trees(out.filter(q => free(q[0], q[1], .6)));
  const S = W.lots ||= []; for (let i = 0; i < BAY.m; i++) if (R() < .78 && i !== 9) { const u = BAY.w * (i + .5), s = R() < .4 ? -1 : 1; S.push({ x: BAY.a[0] + BAY.d[0] * u + BAY.n[0] * 2.5, z: BAY.a[1] + BAY.d[1] * u + BAY.n[1] * 2.5, a: atan2(BAY.n[0] * s, BAY.n[1] * s), s: 88000 + i * 37 }); }
});

// ---------- Alliance Highline
// Each tower is a round stack of dark glass storeys; eighteen white ribs run up it, bulge out and draw in, and stand free above the roof.
const NR = 18, WHITE = 0xdedfdc, DARK = 0x26282c;
function towers(k, rich) {
  const quad = (a, b, c, d, s) => k.quad(a, b, c, d, s);
  TOWERS.forEach(([X, Z, n, fh, ph, at], ti) => {
    const base = max(G(X, Z), G(X + 10, Z), G(X - 10, Z)) + .9 - TO[2], y0 = base + 6, y1 = y0 + (n - 2) * fh, cx = X - TO[0], cz = Z - TO[1], top = y1 + 5.5;
    // reach of the ribs: narrow foot, swelling, waist, a little wider at the head; the swelling climbs round the tower
    const rad = (th, y) => { const t = min(1, max(0, (y - base) / (y1 - base))) + .075 * cos(th - ph), b = (t - at) / .2, w = (t - at - .36) / .16; return 11 + 3 * Math.exp(-b * b) - 1.1 * Math.exp(-w * w) + .5 * cos(2 * (th - ph)) * Math.exp(-b * b); };
    const TH = i => (i / NR) * 2 * PI + ti * .1, p = (th, r, y) => [cx + cos(th) * r, y, cz + sin(th) * r];
    // the entrance hall: tall glass behind the ribs
    k.lay(L.plain, DARK); for (let i = 0; i < NR; i++) { const a = TH(i + 1), b = TH(i), r = rad(b, base) - 1.6; const l = k.l; k.l = L.glass + k.R() * .98; quad(p(a, r, base - .5), p(b, r, base - .5), p(b, r, y0), p(a, r, y0)); k.l = l; }
    const st = rich ? 1 : 1; for (let f = 0; f < n - 2; f += st) { const y = y0 + f * fh, yt = y + fh * st; for (let i = 0; i < NR; i++) {
      const a = TH(i + 1), b = TH(i), ra = rad(a, y) - .35, rb = rad(b, y) - .35, zig = rich ? ((f + i) % 2 ? .75 : 0) : 0, back = 1.15; const l = k.l;
      if (!rich) { k.lay(L.plain, DARK); quad(p(a, ra, y - .28), p(b, rb, y - .28), p(b, rb, y + .32), p(a, ra, y + .32), .9); k.l = L.glass + k.R() * .98; quad(p(a, ra - .5, y + .3), p(b, rb - .5, y + .3), p(b, rad(b, yt) - .85, yt - .25), p(a, rad(a, yt) - .85, yt - .25)); continue; }
      const m = (a + b) / 2, rm = (ra + rb) / 2 - zig * .9, A = [a, ra], M = [m, rm], B = [b, rb]; // the edge of the floor folds in or out in the middle
      for (const [U, V] of [[A, M], [M, B]]) { k.lay(L.plain, DARK); quad(p(...U, y - .26), p(...V, y - .26), p(...V, y + .08), p(...U, y + .08)); quad(p(U[0], U[1] - back, y - .26), p(V[0], V[1] - back, y - .26), p(...V, y - .26), p(...U, y - .26), [.35, .35, .8, .8]); quad(p(...U, y + .08), p(...V, y + .08), p(V[0], V[1] - back, y + .08), p(U[0], U[1] - back, y + .08), [1, 1, .6, .6]);
        k.lay(L.plain, 0x44525c); quad(p(U[0], U[1] - .06, y + .08), p(V[0], V[1] - .06, y + .08), p(V[0], V[1] - .06, y + 1.12), p(U[0], U[1] - .06, y + 1.12)); }
      k.l = L.glass + k.R() * .98; quad(p(a, ra - back, y + .08), p(m, (ra + rb) / 2 - back, y + .08), p(m, (ra + rb) / 2 - back, y + fh - .26), p(a, ra - back, y + fh - .26)); k.l = L.glass + k.R() * .98; quad(p(m, (ra + rb) / 2 - back, y + .08), p(b, rb - back, y + .08), p(b, rb - back, y + fh - .26), p(m, (ra + rb) / 2 - back, y + fh - .26)); k.l = l;
    } }
    // roof, plant room, wind turbines
    { const P = []; for (let i = 0; i < NR; i++) P.push([cx + cos(TH(i)) * (rad(TH(i), y1) - .4), cz + sin(TH(i)) * (rad(TH(i), y1) - .4)]); k.at(); k.lay(L.bitumen, 0x6e6d69).lid(P, y1 + .3); k.lay(L.plain, DARK); P.forEach((q, i) => { const r = P[(i + 1) % NR]; quad([r[0], y1 - .3, r[1]], [q[0], y1 - .3, q[1]], [q[0], y1 + .9, q[1]], [r[0], y1 + .9, r[1]]); if (rich) quad([q[0], y1 + .3, q[1]], [r[0], y1 + .3, r[1]], [r[0], y1 + .9, r[1]], [q[0], y1 + .9, q[1]], .7); }); k.lay(L.concrete, 0xaaa9a3).at(cx, y1 + 1.9, cz).cyl(5.2, 5.2, 3.6, rich ? 20 : 10); if (rich) { k.lay(L.tin, 0xdfe2e2); for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; k.at(cx + cos(a) * 7.8, y1 + 2, cz + sin(a) * 7.8).cyl(.05, .05, 3.4, 5).at(cx + cos(a) * 7.8, y1 + 3, cz + sin(a) * 7.8, a).box(.7, 1.5, .05); } } }
    // ribs
    const hw = .56, dp = 1.05, ns = rich ? ceil((top - base) / (fh * 1.5)) : 9; k.at(); for (let i = 0; i < NR; i++) { const th = TH(i), q = (y, s, d) => { const r = rad(th, y) + .3 - d; return [cx + cos(th) * r - sin(th) * hw * s, y, cz + sin(th) * r + cos(th) * hw * s]; }, h = top - (i % 3) * .5; k.lay(L.plain, WHITE); for (let j = 0; j < ns; j++) { const a = mix(base - 1.5, h, j / ns), b = mix(base - 1.5, h, (j + 1) / ns); quad(q(a, 1, 0), q(a, -1, 0), q(b, -1, 0), q(b, 1, 0)); quad(q(a, -1, 0), q(a, -1, dp), q(b, -1, dp), q(b, -1, 0), .82); quad(q(a, 1, dp), q(a, 1, 0), q(b, 1, 0), q(b, 1, dp), .82); } quad(q(h, 1, 0), q(h, -1, 0), q(h, -1, dp), q(h, 1, dp)); for (const u of [y1 + .6]) quad(q(u, -1, dp), q(u, 1, dp), q(h, 1, dp), q(h, -1, dp), .85); }
    // the garden deck round it
    const P = PODIUM[2 - ti].map(([x, z]) => [x - TO[0], z - TO[1]]), yd = base - .1; k.lay(L.gravel, 0x59653a).lid(P, yd + .02); let A = 0; P.forEach((a, i) => { const b = P[(i + 1) % 4]; A += a[0] * b[1] - b[0] * a[1]; }); const Q = A > 0 ? [...P].reverse() : P; Q.forEach((a, i) => { const b = Q[(i + 1) % 4], m = rich ? 6 : 2; for (let j = 0; j < m; j++) { const s = t => [mix(a[0], b[0], t), mix(a[1], b[1], t)], u = s(j / m), v = s((j + 1) / m), g = q => G(q[0] + TO[0], q[1] + TO[1]) - TO[2] - .6; k.lay(L.ashlar, 0xb9b6ad); quad([u[0], min(g(u), yd - .5), u[1]], [v[0], min(g(v), yd - .5), v[1]], [v[0], yd + .45, v[1]], [u[0], yd + .45, u[1]], [.75, .75, 1, 1]); if (rich) { const c = [cx, cz], n = q => [q[0] + (c[0] - q[0]) * .03, q[1] + (c[1] - q[1]) * .03], uu = n(u), vv = n(v); quad([u[0], yd + .45, u[1]], [v[0], yd + .45, v[1]], [vv[0], yd + .45, vv[1]], [uu[0], yd + .45, uu[1]]); quad([vv[0], yd, vv[1]], [uu[0], yd, uu[1]], [uu[0], yd + .45, uu[1]], [vv[0], yd + .45, vv[1]], .7); } } });
    if (rich) { k.lay(L.concrete, 0xc2bfb6).at(cx, yd + .06, cz).cyl(14.6, 14.6, .12, 36); }
  });
}

// ---------- the football ground: worn concrete track with its lanes, goals, benches, floodlights
const along = (P, n) => { const S = [0]; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; S.push(S[i] + hypot(q[0] - p[0], q[1] - p[1])); }); return Array.from({ length: n }, (_, j) => { const s = S.at(-1) * j / n; let i = 0; while (S[i + 1] < s) i++; const a = P[i], b = P[(i + 1) % P.length], t = (s - S[i]) / (S[i + 1] - S[i]); return [mix(a[0], b[0], t), mix(a[1], b[1], t)]; }); };
const foot = (P, x, z) => { let d = 1e9, r = null; P.forEach((a, i) => { const b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], t = min(1, max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), q = [a[0] + dx * t, a[1] + dz * t], e = hypot(q[0] - x, q[1] - z); if (e < d) { d = e; r = q; } }); return r; };
function ground(k, rich) {
  const N = rich ? 150 : 60, O = along(TRACK, N), I = O.map(p => foot(FIELD, ...p)), y = (x, z) => G(x, z) - FO[2], q = (i, t, h) => { const a = O[(i + N) % N], b = I[(i + N) % N], x = mix(a[0], b[0], t), z = mix(a[1], b[1], t); return [x - FO[0], y(x, z) + h, z - FO[1]]; }; let A = 0; O.forEach((p, i) => { const r = O[(i + 1) % N]; A += p[0] * r[1] - r[0] * p[1]; });
  const strip = (t0, t1, h, i) => { const a = q(i, t0, h), b = q(i + 1, t0, h), c = q(i + 1, t1, h), d = q(i, t1, h); A > 0 ? k.quad(d, c, b, a) : k.quad(a, b, c, d); }, R = rand(7);
  k.at(); for (let i = 0; i < N; i++) { k.lay(L.concrete, new T.Color(0xa88d7c).multiplyScalar(.94 + R() * .1)); strip(0, .5, .07, i); strip(.5, 1, .07, i); if (rich) { k.lay(L.plain, 0xd8d4ca); for (const t of [.02, .25, .5, .75, .97]) strip(t, t + .018, .085, i); } }
  if (!rich) return; const c = cos(PITCH.a), s = sin(PITCH.a);
  for (const e of [-1, 1]) { const x = PITCH.x + c * e * PITCH.l / 2, z = PITCH.z + s * e * PITCH.l / 2, g = y(x, z), an = atan2(-s, c); k.push(x - FO[0], g, z - FO[1], an); k.lay(L.plain, 0xf0f0ec); for (const w of [-3.66, 3.66]) k.at(0, 1.22, w).cyl(.06, .06, 2.44, 8).at(e * 1.7, .6, w).cyl(.03, .03, 1.2, 5).at(e * .85, 1.83, w, 0, 0, -e * .96 + (e > 0 ? 0 : 0)).box(2.05, .04, .04); k.at(0, 2.44, 0, 0, PI / 2).cyl(.06, .06, 7.4, 8); k.lay(L.plain, 0xdfe2e0); for (let i = 0; i <= 12; i++) k.at(e * 1.7, .6, -3.66 + i * .61).box(.012, 1.2, .012); for (let i = 1; i < 5; i++) k.at(e * 1.7, i * .27, 0).box(.012, .012, 7.3); k.pop(); }
  // two rows of low concrete benches on the side of the avenue, and the masts
  for (let i = 0; i < 7; i++) { const t = .2 + i * .09, x = mix(-4508, -4612, t), z = mix(-2131.6, -2117.2, t) - 1.2; for (const r of [0, 1]) { const Z = z + r * .9 - 1.5; k.lay(L.concrete, 0xaca79c).at(x - FO[0], y(x, Z) + .25 + r * .3, Z - FO[1], .137).box(8, .4 + r * .5, .6); k.lay(L.plain, 0x7b5a3c).at(x - FO[0], y(x, Z) + .5 + r * .55, Z - FO[1], .137).box(8, .06, .5); } }
  for (const [x, z] of [[-4622, -2121.4], [-4505, -2135.2], [-4513, -2217.8], [-4622, -2202.6]]) { const g = y(x, z); k.lay(L.tin, 0xa5aaab).at(x - FO[0], g + 9, z - FO[1]).cyl(.2, .1, 18, 8).at(x - FO[0], g + 17.6, z - FO[1], atan2(PITCH.x - x, PITCH.z - z)).box(2.6, .1, .1); k.push(x - FO[0], g + 17.9, z - FO[1], atan2(PITCH.x - x, PITCH.z - z), .5); for (const u of [-.95, -.32, .32, .95]) { k.lay(L.tin, 0x6f7475).at(u, 0, 0).box(.5, .42, .25); k.lay(L.lamp, 0xf4f3ea).at(u, 0, .14).box(.42, .34, .02); } k.pop(); }
}

// ---------- the building site between the avenue and the football ground (Vake Skyview; the houses that stood there are gone): a pit slab with its first walls, a crane, cabins, heaps
function site(k, rich) {
  const X = -4606, Z = -2096, y = (x, z) => G(x, z) - FO[2], at = (x, z, h = 0) => k.at(x - FO[0], y(x, z) + h, z - FO[1], .137), g = y(X, Z), u = (dx, dz) => [X + dx * .99 + dz * .137, Z - dx * .137 + dz * .99];
  k.lay(L.concrete, 0xa7a49c); at(X, Z, .1).box(34, .9, 22); for (const [dx, dz, w, d, h] of [[0, -6, 9, .4, 4.6], [0, 4, 9, .4, 4.6], [-4.4, -1, .4, 10, 4.6], [4.4, -3.4, .4, 5.6, 4.6]]) { const [x, z] = u(dx, dz); at(x, z, .5 + h / 2).box(w, h, d); }
  if (rich) for (let i = 0; i < 7; i++) for (const s of [-9.4, 9.4]) { const [x, z] = u(-15 + i * 5, s); k.lay(L.concrete, 0xa7a49c); at(x, z, 1.9).box(.7, 2.8, .7); k.lay(L.plain, 0x7a4a34); for (const a of [-.25, .25]) for (const b of [-.25, .25]) k.at(x - FO[0] + a, y(x, z) + 3.8, z - FO[1] + b).box(.03, 1.2, .03); }
  { const [x, z] = u(14, -14), b = y(x, z), Y = 0xd8a21f, H = 46; const lat = (len, w, vert) => { k.lay(L.plain, Y); for (const a of [-w, w]) for (const c of [-w, w]) vert ? k.at(a, len / 2, c).box(.14, len, .14) : k.at(len / 2, a, c).box(len, .12, .12); if (rich) for (let i = 0; i < len / 2.2; i++) for (const s of [-w, w]) { const t = i * 2.2 + 1.1, r = (i % 2 ? 1 : -1) * atan2(2 * w, 2.2); vert ? k.at(s, t, 0, 0, r).box(.06, 2.6, .06).at(0, t, s, 0, 0, r).box(.06, 2.6, .06) : k.at(t, 0, s, 0, 0, r).box(2.6, .06, .06); } }; k.push(x - FO[0], b, z - FO[1], .5); lat(H, .8, 1); k.lay(L.concrete, 0x9c9a93).at(0, .3, 0).box(5, 1.2, 5); k.push(0, H + 1, 0); lat(42, .6, 0); k.pop(); k.push(0, H + 1, 0, PI); lat(13, .6, 0); k.lay(L.concrete, 0x9a978f).at(11, -1.4, 0).box(3, 2.6, 1.4); k.pop(); k.lay(L.plain, Y).at(0, H + 4, 0).box(.5, 7, .5); k.lay(L.plain, 0x2a2b2c); k.at(15, H + 4.4, 0, 0, 0, -.19).box(31, .07, .07).at(-5.5, H + 4.4, 0, 0, 0, .45).box(12.6, .07, .07); k.lay(L.plain, 0xe9e8e2).at(1.3, H - .4, .9).box(1.5, 1.9, 1.3); k.lay(L.plain, 0x2a2b2c).at(27, H - 8, 0).box(.05, 17, .05); k.pop(); }
  if (!rich) return; [[-4574, -2106, 0xe3e1da], [-4567.6, -2106.9, 0x3d6a94], [-4561.2, -2107.8, 0xe3e1da], [-4574, -2106, 0x3d6a94, 1], [-4567.6, -2106.9, 0xe3e1da, 1]].forEach(([x, z, c, up = 0]) => { k.lay(L.tin, c); at(x, z, 1.45 + up * 2.6).box(6, 2.5, 2.4); k.lay(L.plain, 0x22282b); k.at(x - FO[0] - .17, y(x, z) + 1.6 + up * 2.6, z - FO[1] - 1.21, .137).box(1.4, 1, .06); });
  const R = rand(3); for (let i = 0; i < 6; i++) { const x = -4552 + i * 6.5, z = -2100 + R() * 14; k.lay(L.gravel, [0x9c8a70, 0x8d8a84][i % 2]); at(x, z, .7).cyl(3.2 + R(), .5, 2, 11); } for (let i = 0; i < 5; i++) { k.lay(L.plain, 0x8b6a45); at(-4584 + i * 1.8, -2088, .35).box(1.4, .5, 5); }
}

// ---------- the yard of the campus
function yard(k, rich, wallOnly) {
  const y = (x, z) => G(x, z) - YO[2], seg = (a, b, st, f) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / st)), an = atan2(-(b[1] - a[1]), b[0] - a[0]); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = mix(a[0], b[0], t), z = mix(a[1], b[1], t), e = l / n / 2 / l, s = atan2(y(mix(a[0], b[0], t + e), mix(a[1], b[1], t + e)) - y(mix(a[0], b[0], t - e), mix(a[1], b[1], t - e)), l / n); f(x - YO[0], y(x, z), z - YO[1], an, l / n, s, i); } };
  // the plastered wall in the east
  const E = [[-4270.4, -2056.1], [-4272, -2066.5], [-4274.9, -2066.3], [-4280.4, -2113.7], [-4281.1, -2124.3]]; for (let i = 1; i < E.length; i++) seg(E[i - 1], E[i], 4, (x, g, z, an, l, s, j) => { k.lay(L.plaster, 0xcfc4a6).at(x, g + .9, z, an, 0, s).box(l + .04, 2.4, .28); k.lay(L.concrete, 0xa9a498).at(x, g + 2.14, z, an, 0, s).box(l + .06, .12, .42); if (rich) k.lay(L.plaster, 0xbdb294).at(x - cos(an) * l / 2, g + 1, z + sin(an) * l / 2, an).box(.4, 2.6, .42); });
  if (!rich) return;
  // kerbs round the lawns, paths of slabs across the yard
  for (const P of LAWNS) P.forEach((a, i) => { const b = P[(i + 1) % P.length]; k.lay(L.concrete, 0xb5b1a7); seg(a, b, 5, (x, g, z, an, l, s) => k.at(x, g + .02, z, an, 0, s).box(l + .03, .26, .14)); });
  const way = (P, w, c = 0xb3aca0) => { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * w / 2, nz = (b[0] - a[0]) / l * w / 2, n = max(1, round(l / 2.5)); for (let j = 0; j < n; j++) { const q = (t, s) => { const x = mix(a[0], b[0], t) + nx * s, z = mix(a[1], b[1], t) + nz * s; return [x - YO[0], y(x, z) + .09, z - YO[1]]; }; k.lay(L.ashlar, c).at().quad(q(j / n, 1), q((j + 1) / n, 1), q((j + 1) / n, -1), q(j / n, -1)); } } };
  way([[-4362.5, -2046.4], [-4364.4, -2057], [-4371.6, -2071.4]], 3); way([[-4377, -2093.6], [-4400, -2090.6], [-4413, -2091]], 2.4); way([[-4388, -2113], [-4380, -2114], [-4372, -2121]], 2.4); way([[-4391, -2136], [-4393, -2150], [-4403, -2155]], 2.4); way([[-4421, -2166.5], [-4428.6, -2166.9]], 4);
  // the marked bays
  k.lay(L.plain, 0xdedcd4); for (let i = 0; i <= BAY.m; i++) { const u = i * BAY.w, x = BAY.a[0] + BAY.d[0] * u + BAY.n[0] * 2.5, z = BAY.a[1] + BAY.d[1] * u + BAY.n[1] * 2.5; k.at(x - YO[0], y(x, z) + .05, z - YO[1], atan2(-BAY.n[1], BAY.n[0])).box(5, .02, .1); }
  // the gate on the avenue: two leaves of bars between stone posts, a keeper's box with a barrier
  { const gate = (x, z, w, an) => { const g = y(x, z); k.push(x - YO[0], g, z - YO[1], an); for (const s of [-1, 1]) { k.lay(L.ashlar, 0xbdb5a3).at(s * (w / 2 + .3), 1.2, 0).box(.55, 2.6, .55).lay(L.concrete, 0xa7a296).at(s * (w / 2 + .3), 2.56, 0).box(.72, .14, .72); k.push(s * w / 2, 0, 0, s > 0 ? -1.15 : 1.15 + PI); k.lay(L.plain, 0x2c302d); const W2 = w / 2 - .1; for (const h of [.25, 1.1, 1.95]) k.at((s > 0 ? -1 : -1) * W2 / 2, h, 0).box(W2, .06, .05); for (let i = 0; i <= W2 / .16; i++) k.at(-i * .16, 1.12, 0).box(.028, 1.8, .028); k.pop(); } k.pop(); }; gate(-4362.4, -2046.1, 5, .137); gate(-4275.1, -2055.5, 3.6, .1);
    const x = -4358.2, z = -2049.6, g = y(x, z); k.push(x - YO[0], g, z - YO[1], .137); k.lay(L.tin, 0xd9d8d2).at(0, 1.25, 0).box(2, 2.5, 1.8); k.pane(-.7, 1.05, .7, 2, .92); k.lay(L.tin, 0x7c3a33).at(0, 2.58, 0).box(2.4, .14, 2.2); k.lay(L.plain, 0xc6381f).at(-1.7, .5, .2).box(.3, 1, .3); for (let i = 0; i < 9; i++) k.lay(L.plain, i % 2 ? 0xd23a2a : 0xf0efea).at(-2 - i * .5, .95, .2).box(.5, .09, .06); k.pop(); }
  // benches and lamps by the ways, racks for bicycles
  for (const [x, z, a] of [[-4384, -2115.4, .1], [-4390.4, -2142, 1.5], [-4395.6, -2146, 1.5], [-4338, -2113, 0], [-4328, -2113.2, 0], [-4318, -2113.4, 0], [-4368.6, -2056, 1.4]]) { const g = y(x, z); k.push(x - YO[0], g, z - YO[1], a); k.lay(L.concrete, 0xa39f95); for (const s of [-.7, .7]) k.at(s, .22, 0).box(.12, .46, .45); k.lay(L.plain, 0x8a5a34); for (let i = 0; i < 4; i++) k.at(0, .47, -.18 + i * .12).box(1.8, .04, .09); for (let i = 0; i < 2; i++) k.at(0, .72 + i * .16, -.26, 0, -.2).box(1.8, .1, .03); k.pop(); }
  for (const [x, z] of [[-4366.8, -2060], [-4371, -2095], [-4376, -2116], [-4392, -2137], [-4345, -2111], [-4312, -2113], [-4404, -2152], [-4427, -2168.4]]) { const g = y(x, z); k.lay(L.plain, 0x33383a).at(x - YO[0], g + 2, z - YO[1]).cyl(.06, .045, 4, 7); k.lay(L.lamp, 0xffe9c4).at(x - YO[0], g + 4.1, z - YO[1]).ball(.2, 8); }
  k.lay(L.tin, 0xb9bdbe); for (let i = 0; i < 6; i++) { const x = -4383.6 + i * .95, z = -2103 - i * .1; k.at(x - YO[0], y(x, z) + .4, z - YO[1], .1).box(.04, .8, .8); }
}

// ---------- together
const shade = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
export function build(ctx) {
  const { group, solids, place, tex } = ctx, mat = skin(tex, null); TO[2] = G(...TO); FO[2] = G(...FO); YO[2] = G(...YO);
  const make = (O, f, reach) => { const mesh = r => { const k = new Mk(); k.at(); f(k, r); if (/lab/.test(location.pathname)) console.warn('iliacampus', r ? 'near' : 'far', k.I.length / 3); return spot(new T.Mesh(k.geo(), mat)); }, far = mesh(false), s = new Site(far, () => { const g = mesh(true), c = new T.Mesh(far.children[0].geometry, shade); g.children[0].castShadow = false; c.castShadow = true; g.add(c); return g; }, reach); s.position.set(O[0], O[2], O[1]); group.add(s); s.updateMatrixWorld(true); };
  make(TO, towers, 230); make(FO, (k, r) => { ground(k, r); site(k, r); }, 230); make(YO, yard, 190); place('iliacampus', TO[0], TO[1], TO[2]);
  for (const P of PODIUM) for (let i = 0; i < 4; i++) stop(solids, P[i], P[(i + 1) % 4], .4); for (const s of [-1, 1]) for (const w of [-3.66, 3.66]) solids.push([PITCH.x + cos(PITCH.a) * s * PITCH.l / 2 - sin(PITCH.a) * w, PITCH.z + sin(PITCH.a) * s * PITCH.l / 2 + cos(PITCH.a) * w, .2]);
}
export function update() { }
