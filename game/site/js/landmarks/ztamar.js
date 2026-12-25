// Where Tamarashvili Avenue meets the road through the Vere gorge to Heroes' Square: the Wissol station under its two oval roofs, Dunkin' and Smart on the same island,
// the cut rock on both sides, concrete barriers, pines. Plans and lines: OpenStreetMap (ODbL). Looks: own reading of street photographs of 2023-2024. notes/z-tamar.md
import * as T from '../../lib/three.module.js';
import { W, rand, nearest, along, mend } from '../world.js';
import { shared } from '../sky.js';
import { texture } from '../textures.js';
import { turn, whole } from '../turn.js';
import { look } from '../ground.js';
import { spot } from '../glow.js';
import { wall as stopWall } from '../solids.js';
import { Spot, cleared, trees, lawn, free } from './stadium.js';
import { fell } from './oldchurches.js';

const { hypot, atan2, max, min, abs, round, floor, ceil, sin, cos, sqrt, PI } = Math, sat = v => min(1, max(0, v)), soft = v => { v = sat(v); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const lay = (k, P) => { const n = W.ground.length; lawn(P); W.ground[n].k = k; };
const O = [-4662, -2424], BOX = (x, z) => x > -4692 && x < -4598 && z > -2482 && z < -2384;

// ---------- plans
const ROOF_W = [[-4661.2, -2428.3], [-4662.8, -2426.4], [-4664.3, -2425.9], [-4665.9, -2426.2], [-4667.4, -2427.3], [-4668.6, -2429], [-4669.8, -2431.2], [-4670.3, -2435], [-4669.5, -2439], [-4668.7, -2440.5], [-4667.4, -2441.3], [-4666.3, -2441.6], [-4664.9, -2441.5], [-4663.4, -2440.4], [-4661.9, -2437.9], [-4660.9, -2435], [-4660.7, -2431.3]];
const ROOF_E = [[-4661.4, -2431], [-4661.4, -2433.5], [-4660.9, -2435], [-4659.9, -2437.1], [-4657.3, -2440.1], [-4656, -2440.8], [-4654.1, -2441.1], [-4652.6, -2440.5], [-4651.1, -2438.2], [-4651.1, -2434.9], [-4652.2, -2431], [-4654.5, -2427.5], [-4656.3, -2426.4], [-4657.8, -2426], [-4659.5, -2426.4], [-4660.9, -2428]];
const DUNKIN = [[-4672.9, -2398.1], [-4672.6, -2407.2], [-4671.2, -2408.5], [-4668.8, -2408.9], [-4666.4, -2408.4], [-4664, -2407], [-4664.7, -2397.7]], SMART = [[-4659, -2399.2], [-4659, -2404.4], [-4658, -2405.4], [-4657, -2405.8], [-4655.7, -2405.8], [-4654.6, -2405.4], [-4653.5, -2404.6], [-4652.9, -2403.8], [-4653.1, -2399.2]];
const PARK = [[-4673.2, -2393.4], [-4650.5, -2393.6], [-4650.2, -2382.2], [-4647.5, -2371.2], [-4641.2, -2353], [-4635.1, -2339.2], [-4620.8, -2317.5], [-4601.8, -2298.3], [-4600, -2281], [-4610.3, -2275.9], [-4627, -2289.9], [-4637, -2301.5], [-4652.4, -2325], [-4662.3, -2347.1], [-4670, -2370]];
const ISLE = [[-4667, -2456.5], [-4650, -2454.6], [-4649, -2470], [-4658, -2468.6], [-4668, -2463.5]], ROUND = [[-4573, -2457.4], [-4593, -2450.5], [-4608.7, -2444.3], [-4615.9, -2445], [-4621.7, -2451.2], [-4622.4, -2457.4], [-4619.1, -2463.7], [-4613, -2466.6], [-4596, -2463]], EASTG = [[-4634, -2444], [-4635.6, -2419.8], [-4635.9, -2392.5], [-4631, -2360], [-4632, -2385.2], [-4629.9, -2403], [-4624.3, -2418.5], [-4614.4, -2432.2], [-4607, -2439.3], [-4616.6, -2438.9]];
const JERSEY = [[[-4604.7, -2318.8], [-4611.4, -2329.4], [-4615.8, -2339.5], [-4620.2, -2352.6], [-4623.1, -2363.7], [-4624.7, -2378.1], [-4625.2, -2392.7], [-4623.7, -2401.3], [-4620.6, -2410.4], [-4615.7, -2419.7], [-4607.7, -2429.5], [-4599.3, -2436.6], [-4592.7, -2441.5], [-4581.4, -2446.4], [-4572.2, -2448.5], [-4553.9, -2451.1], [-4502, -2459.6]],
  [[-4632.2, -2385], [-4631, -2398], [-4628.3, -2410], [-4624.6, -2418.7], [-4619.4, -2426.6], [-4614.7, -2432.4], [-4607.5, -2438.5]], [[-4624.6, -2467.6], [-4627, -2464.2], [-4628.6, -2460.4], [-4629, -2456.9], [-4628.5, -2453.2]]];
const CROSS = [[-4661.2, -2412.9], [-4661, -2422.6], [-4658.6, -2472.8], [-4660, -2452.1], [-4675.7, -2471.4], [-4642, -2462.3], [-4633.1, -2475.5], [-4635.1, -2448.8], [-4625, -2449.6]];

// ---------- ground, trees, crossings; before the streets are drawn
const slope = (x, z) => hypot(W.h(x + 5, z) - W.h(x - 5, z), W.h(x, z + 5) - W.h(x, z - 5)) / 10;
function planting() {
  const R = rand(911), out = [], put = (x, z, k, m = 1.2) => { if (free(x, z, m) && !out.some(q => hypot(q[0] - x, q[1] - z) < 2.6)) out.push([x, z, k]); };
  fell((x, z) => BOX(x, z) || inside(PARK, x, z) || inside(ROUND, x, z) || inside(EASTG, x, z) || inside(ROCKS, x, z) && slope(x, z) > .5, [[-4300, -2480, 700]]);
  // tall stone pines, cedars and spruces on the lawn between the two carriageways, towards the station
  for (let x = -4672; x < -4600; x += 6.4) for (let z = -2391; z < -2278; z += 6.4) { const X = x + (R() - .5) * 3.4, Z = z + (R() - .5) * 3.4, q = R(); if (q < .82 && inside(PARK, X, Z) && inside(PARK, X + 2, Z) && inside(PARK, X - 2, Z)) put(X, Z, q < .34 ? 75 : q < .5 ? 43 : q < .68 ? 44 : 45, 1.8); }
  for (const [x, z, k] of [[-4656.5, -2447.4, 76], [-4664, -2459, 76], [-4655, -2463, 75], [-4651.6, -2459, 44], [-4660.8, -2465, 44]]) out.push([x, z, k]);
  for (let i = 0; i < 9; i++) put(-4633.8 + .1 * i, -2438 + i * 5.2, 45, .6);                                  // cypresses behind the barrier of the slip road
  for (const [x, z, k] of [[-4617, -2450, 36], [-4614, -2461, 34], [-4604, -2461, 34], [-4600, -2451, 36], [-4594, -2459, 34], [-4588, -2454.5, 34]]) put(x, z, k, .6);
  // scrub on the slopes above the gorge road, a line of pines along the crest
  for (let i = 0; i < 420; i++) { const x = mix(-4600, -3860, R()), z = mix(-2660, -2480, R()), s = slope(x, z); if (!inside(ROCKS, x, z) || !free(x, z, 3)) continue; if (s < .34 && W.h(x, z) > 493 && R() < .6) put(x, z, 32 + (R() < .7 ? 11 : 12)); else if (s > .34 && s < .8 && R() < .22) put(x, z, 32 + (R() < .5 ? 8 : 7)); }
  for (let i = 0; i < 60; i++) { const x = mix(-4820, -4690, R()), z = mix(-2660, -2470, R()), s = slope(x, z); if (inside(ROCKS, x, z) && s < .5 && R() < .5) put(x, z, 32 + (R() < .4 ? 11 : 8), 2); }
  trees(out);
}
// the land that carries rock faces: west of the cut, and east of it all along the gorge road
const ROCKS = [[-4835, -2690], [-4835, -2462], [-4760, -2456], [-4690, -2452], [-4600, -2462], [-4350, -2478], [-3790, -2478], [-3790, -2690]];
{ const old = W.noRock; W.noRock = (x, z) => inside(ROCKS, x, z) || !!old?.(x, z); const zb = W.noZebra; W.noZebra = (x, z) => BOX(x, z) && !CROSS.some(c => hypot(c[0] - x, c[1] - z) < 6) || !!zb?.(x, z); const st = W.noStrip; W.noStrip = (x, z) => BOX(x, z) || !!st?.(x, z); }
export const ids = ['ztamar'];
export const clear = cleared([[-4668.6, -2403, 2], [-4656, -2402.4, 2]], () => {
  mend(W.H, W.X0, W.Z0, W.C, W.NX, [{ ring: [[-4677, -2472], [-4646, -2472], [-4646, -2388], [-4677, -2388]] }]);     // the survey saw the roofs as a hump: the island falls evenly from one roadway to the other
  planting(); if (W.hunt?.fuel) W.hunt.fuel = W.hunt.fuel.filter(q => hypot(q[1] / 5 - O[0], q[2] / 5 - O[1]) > 30);     // the plain station of plainthings.js would stand in this one
  // dry hillside grass and bare earth in place of lawns where nobody waters
  lay(11, [[-4618, -2660], [-4619, -2500], [-4604, -2474], [-4560, -2472], [-4350, -2496], [-4240, -2520], [-4120, -2506], [-4070, -2490], [-3800, -2524], [-3800, -2690], [-4560, -2690]]); lay(11, [[-4688, -2384], [-4688, -2470], [-4697, -2478], [-4690, -2536], [-4675, -2650], [-4830, -2660], [-4830, -2455], [-4765, -2446], [-4726, -2423], [-4710, -2408]]);
  lay(6, [[-4618, -2650], [-4621, -2515], [-4614, -2494], [-4600, -2478], [-4604, -2496], [-4609, -2520], [-4602, -2640]]); lay(6, [[-4600, -2478], [-4350, -2497], [-4240, -2521], [-4240, -2530], [-4352, -2510], [-4600, -2494]]);
  lay(11, [[-4612, -2336], [-4618, -2353], [-4622.6, -2383], [-4619, -2406], [-4608, -2426], [-4592, -2439], [-4571, -2445], [-4566, -2420], [-4566, -2408], [-4602, -2395], [-4596, -2379], [-4599, -2316]]);
  lay(9, [[-4688, -2384], [-4681, -2348], [-4665, -2317], [-4641, -2289], [-4645, -2284], [-4673, -2316], [-4687, -2341], [-4696, -2360], [-4699, -2383]]);   // parking before the row of shops
  for (const P of [PARK, ISLE, ROUND, EASTG]) lay(1, P);
  lay(9, [[-4677, -2456], [-4644, -2449], [-4644, -2396.5], [-4676, -2396.5]]); lay(3, [[-4674, -2411], [-4674, -2396], [-4652, -2396], [-4650.5, -2407]]);
  lay(3, Array.from({ length: 18 }, (_, i) => [-4609.6 + 3.1 * cos(i / 9 * PI), -2455 + 3.1 * sin(i / 9 * PI)]));
  for (const e of W.edges) if (e.c === 2 && /Amirejibi/.test(W.names?.[e.n - 1]?.[1] || '') && !e.br && e.P[0] < -3500) look(e).pw = 1.1;    // a highway: a narrow edge, no city pavement
  const L = W.lots ||= []; for (const [i, x] of [-4668.6, -4665.6, -4657, -4654.2].entries()) L.push({ x, z: -2417.6, a: i % 2 ? 0 : PI, s: 7919 * (i + 3) });
});

// ---------- signs: one sheet of plain letters and the board of prices
const ROWS = [['ვისოლი', '#ffd21c'], ['WISSOL', '#ffd21c'], ['სმარტი', '#e0251b'], ['SMART', '#e0251b'], ['დანკინი', '#ff6a13'], ["DUNKIN'", '#d81b72']], WIDE = [];
let sheet = null;
function type() {
  if (sheet) return sheet; const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const F = '"Borbali Sans","Noto Sans Georgian","DejaVu Sans",sans-serif', draw = () => { g.clearRect(0, 0, 1024, 1024); g.textBaseline = 'middle'; g.textAlign = 'left'; ROWS.forEach(([s, col], i) => { g.fillStyle = col; g.globalAlpha = .012; g.fillRect(0, i * 128, 700, 128); g.globalAlpha = 1; g.font = '700 96px ' + F; const w = g.measureText(s).width || 400; WIDE[i] ||= min(660, w); g.save(); g.translate(8, i * 128 + 66); g.scale(WIDE[i] / w, 1); g.fillText(s, 0, 0); g.lineWidth = 3; g.strokeStyle = col; g.strokeText(s, 0, 0); g.restore(); });
    g.fillStyle = '#101416'; g.fillRect(720, 0, 304, 1024); g.fillStyle = '#ffd21c'; g.fillRect(1006, 0, 18, 1024); g.beginPath(); g.arc(862, 90, 52, 0, 7); g.fill(); g.fillStyle = '#101416'; g.font = '700 60px ' + F; g.textAlign = 'center'; g.fillText('ვ', 862, 92); g.font = '700 46px ' + F; g.fillStyle = '#f2f2ee'; g.fillText('ვისოლი', 862, 196);
    [['95', '3.29'], ['92', '3.09'], ['98', '3.59'], ['D', '3.19'], ['EV', '1.10']].forEach(([a, b], i) => { const y = 320 + i * 130; g.fillStyle = '#e9ebe6'; g.font = '700 54px ' + F; g.textAlign = 'left'; g.fillText(a, 742, y); g.fillStyle = '#ff5a1e'; g.font = '700 72px ' + F; g.textAlign = 'right'; g.fillText(b, 994, y); g.fillStyle = '#2b3236'; g.fillRect(738, y + 58, 256, 3); }); t.needsUpdate = true; };
  draw(); document.fonts?.ready?.then?.(draw); sheet = new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0, alphaTest: .35, roughness: .5 }); return sheet;
}
// L: [row, x, z of the middle, way it looks, height of its foot, height of the letters]; row -1: the price board, width third
function letters(L, y0) {
  const m = type(), P = [], N = [], U = [], I = []; for (const [i, x, z, a, y, h, w0] of L) { const w = i < 0 ? w0 : WIDE[i] / 96 * h, b = P.length / 3, q = i < 0 ? 0 : h * .17, n = [sin(a), 0, cos(a)]; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const s = (u - .5) * w; P.push(x + cos(a) * s - O[0], y - y0 + (v ? h + q : -q), z - sin(a) * s - O[1]); N.push(...n); if (i < 0) U.push((720 + u * 304) / 1024, v ? 1 : 0); else U.push((8 + u * WIDE[i]) / 1024, 1 - (i * 128 + (v ? 2 : 126)) / 1024); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); const q = new T.Mesh(g, m); q.position.set(O[0], y0, O[1]); q.updateMatrixWorld(true); return q;
}

// ---------- station and the two shops
const round2 = (P, n = 1) => { for (; n--;) P = P.flatMap((p, i) => { const q = P[(i + 1) % P.length]; return [[mix(p[0], q[0], .25), mix(p[1], q[1], .25)], [mix(p[0], q[0], .75), mix(p[1], q[1], .75)]]; }); return P; };
const ccw = P => { let A = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; A += a[0] * b[1] - b[0] * a[1]; }); return A < 0 ? [...P].reverse() : P; };
const mid = P => [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
const off = (P, d) => { const n = P.length; return P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], f = (u, v) => { const l = hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[1] - u[1]) / l, -(v[0] - u[0]) / l]; }, s = f(a, p), t = f(p, b), k = 1 / max(.45, 1 + s[0] * t[0] + s[1] * t[1]); return [p[0] + (s[0] + t[0]) * k * d, p[1] + (s[1] + t[1]) * k * d]; }); };
const GREEN = 0x0b8a58, WHITE = 0xeceeea, ORANGE = 0xe85a1c, YA = 480.2, YB = 479.5;
function canopy(k, near, P, y) {
  P = round2(ccw(P), near ? 1 : 0).map(p => [p[0] - O[0], p[1] - O[1]]); const c = mid(P), n = P.length, A = (i, s, h) => { const p = P[i % n]; return [c[0] + (p[0] - c[0]) * s, h, c[1] + (p[1] - c[1]) * s]; };
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], o = [(a[0] + b[0]) / 2 - c[0], 0, (a[1] + b[1]) / 2 - c[1]], band = (y0, y1, s0, s1, dir = o) => k.q(A(i, s0, y0), A(i + 1, s0, y0), A(i + 1, s1, y1), A(i, s1, y1), dir);
    k.s('paint', GREEN, .5); band(y, y + .95, .985, 1.01); k.s('paint', 0xf2d638, .5); band(y + .56, y + .63, 1.008, 1.01); band(y + .72, y + .79, 1.012, 1.014); k.s('paint', 0x0a6e47, .4); band(y + .95, y + 1.02, 1.01, .98, [0, 1, 0]); band(y + 1.02, y + .8, .98, .95, [-o[0], 1, -o[2]]);
    k.s('paint', WHITE, .28); band(y, y - .07, .985, .9, [0, -1, 0]); band(y - .07, y + .02, .9, .02, [0, -1, 0]); k.s('tin', 0xbfc4c2); band(y + .8, y + .95, .95, .02, [0, 1, 0]); }
}
function pumps(k, near, x, z, a, gy, y) { // two white posts in green sleeves, the pumps between them on a kerbed island
  k.push(x - O[0], gy, z - O[1], a); k.s('concrete', 0xb5b2a9).box(-2, 2, -.7, .16, -.62, .62); k.s('metal', GREEN).box(-2.02, 2.02, .05, .165, -.64, .64, 'b');
  for (const s of [-1, 1]) { k.s('paint', WHITE).cyl(s * .85, 0, .1, y - gy, .27, .27, near ? 14 : 6, false); k.s('paint', GREEN, .15).box(s * 1.05 - .42, s * 1.05 + .42, .16, 2.05, -.4, .4); k.s('paint', WHITE, .1).box(s * 1.05 - .33, s * 1.05 + .33, .5, 1.25, -.42, .42, 'bt'); k.s('dark', 0x121617).box(s * 1.05 - .28, s * 1.05 + .28, 1.38, 1.8, -.415, .415, 'btlr'); k.s('lamp', 0xff6a2a); k.r = .25; k.box(s * 1.05 - .2, s * 1.05 + .2, 1.5, 1.68, -.42, .42, 'btlr'); k.r = 0;
    if (near) for (const f of [-1, 1]) for (const u of [-.2, 0, .2]) { k.s('dark', 0x16191a).bar([s * 1.05 + u, 1.2, f * .44], [s * 1.05 + u, .75, f * .47], .055, 4).bar([s * 1.05 + u, .75, f * .47], [s * 1.05 + u * 1.5, .34, f * .5], .025, 3); } }
  k.s('metal', 0xd7dad7).box(-.3, .3, .16, 1.1, -.3, .3); k.pop();
}
function shop(k, near, P, y, H, o) { // white walls, glass round the bow, an orange belt that hangs over
  P = ccw(P).map(p => [p[0] - O[0], p[1] - O[1]]); const n = P.length, g = y - .05; k.s('concrete', 0xa7a39a).plan(off(P, .12), y - 1.6, y + .12); k.s('plaster', 0xe6e4dc).plan(P, g, y + H, { lid: 0 });
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, nx = uz, nz = -ux, wx = (a[0] + b[0]) / 2 + O[0], wz = (a[1] + b[1]) / 2 + O[1], pt = (u, h, d) => [a[0] + ux * u + nx * d, y + h, a[1] + uz * u + nz * d], rect = (u0, u1, h0, h1, d) => k.q(pt(u0, h0, d), pt(u1, h0, d), pt(u1, h1, d), pt(u0, h1, d), [nx, 0, nz]);
    if (nz > .7) { k.s('paint', 0xb9bcb6); rect(l * .1, l * .1 + 1, .1, 2.1, .03); continue; }                // the back: a plain wall and a service door
    const m = max(1, round(l / 1.5)); for (let j = 0; j < m; j++) { const u0 = l * j / m + .05, u1 = l * (j + 1) / m - .05; if (l > 4 && (j < 1 || j > m - 2) && !(o.all)) continue; k.s('paint', 0x23282a); rect(u0, u1, .2, 2.55, .025); k.s('glass', 0x5d6a70); k.r = .72 + .2 * ((i * 7 + j * 3) % 5) / 5; rect(u0 + .06, u1 - .06, .28, 2.48, .04); k.r = 0; if (near) { k.s('paint', 0x23282a); rect(u0, u1, 1.98, 2.04, .055); } }
    if (o.poster && near && l > 4) { k.s('paint', o.poster); rect(l * .04, l * .04 + 1.05, .5, 2.2, .04); }
  }
  const Q = round2(off(P, .55), 1), top = off(P, .2); k.s('paint', ORANGE, .35).plan(Q, y + 2.72, y + 3.42, { lid: 0 }); k.s('paint', WHITE, .3).plan(off(Q, .03), y + 3.42, y + 3.54); k.s('paint', 0xcfd0ca).plan(off(Q, -.02), y + 2.7, y + 2.71, { side: 0 }); { const c = mid(Q); for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; k.q([a[0], y + 2.72, a[1]], [b[0], y + 2.72, b[1]], [c[0], y + 2.72, c[1]], [c[0], y + 2.72, c[1] + .01], [0, -1, 0]); } }
  k.s('plaster', 0xdedcd3).plan(top, y + 3.5, y + H + .3, { lid: 0 }); k.s('bitumen', 0x6d6e6b).plan(top, y + H, y + H + .12, { side: 0 }); const c = mid(P); k.s('metal', 0xb9bdbb).box(c[0] - 1.1, c[0] + .3, y + H, y + H + .95, c[1] + 1, c[1] + 2); if (o.tank) k.s('metal', 0xe4e5e1).cyl(c[0] + 2, c[1] + 2, y + H, y + H + 2, .75, .75, near ? 16 : 7);
}
function board(k, near, x, z, a, w, h, y, col) { // big hoarding on two legs, plain
  const g = W.h(x, z); k.push(x - O[0], g - O[2], z - O[1], a); k.s('metal', 0x39424a); for (const s of [-.36, .36]) k.cyl(s * w, 0, -.6, y + .4, .22, .2, near ? 10 : 5); k.box(-w / 2, w / 2, y, y + h, -.22, .22, ''); k.s('paint', col, .5).box(-w / 2 + .12, w / 2 - .12, y + .12, y + h - .12, -.235, .235, 'btlr'); if (near) for (let i = 0; i < 6; i++) { const u = -w / 2 + w * (i + .5) / 6; k.s('metal', 0x39424a).bar([u, y + h, .1], [u, y + h + .5, 1.2], .05).box(u - .14, u + .14, y + h + .42, y + h + .54, 1.1, 1.35); } k.pop();
}
const TOTEM = [-4652.2, -2388.5, PI / 2 - .25], TOTEM2 = [-4662.9, -2459, -.12];
function* place(k, near) {
  const o = { y: O[2] }, G = (x, z) => W.h(x, z) - o.y; canopy(k, near, ROOF_W, YA - o.y); canopy(k, near, ROOF_E, YB - o.y); yield;
  for (const [x, z, a, y] of POSTS) pumps(k, near, x, z, a, G(x, z) + .02, y - o.y); if (near) { k.s('lamp', 0xf4f7ff); k.r = .9; for (const [x, z, a, y] of POSTS) for (const d of [-1.9, 1.9]) { const X = x - O[0] + sin(a) * d, Z = z - O[1] + cos(a) * d; k.box(X - .3, X + .3, y - o.y - .09, y - o.y - .06, Z - .3, Z + .3, 'tlrkf'); } k.r = 0; } yield;
  shop(k, near, DUNKIN, max(...DUNKIN.map(p => G(...p))) + .02, 3.9, { tank: 1, poster: 0xd81b72 }); yield; shop(k, near, SMART, max(...SMART.map(p => G(...p))) + .02, 3.7, { all: 1 }); yield;
  // price boards
  for (const [x, z, a] of [TOTEM, TOTEM2]) { k.push(x - O[0], G(x, z), z - O[1], a); k.s('paint', 0x14181a).box(-.95, .95, -.4, 6.7, -.2, .2, 'b').s('paint', 0xffd21c, .5).box(.95, 1.02, .2, 6.7, -.19, .19, 'b'); k.pop(); }
  board(k, near, -4662, -2394.6, 0, 15, 4.4, 5.4, 0x35505f); board(k, near, -4653.5, -2467.4, .12, 11, 3.6, 5.2, 0x5f7f57);
  // the low hoarding that closes the yard to the north, a cash desk, bins, air hose
  k.push(-4663.6 - O[0], G(-4663.6, -2446.4), -2446.4 - O[1], .1); k.s('metal', 0x3a3f41).box(-4.6, 4.6, .1, 2.5, -.07, .07); k.s('paint', 0xe9d9bd, .4).box(-4.5, 4.5, .25, 2.4, -.085, .085, 'btlr').s('paint', 0xe07a3a, .4).box(-4.5, -1.2, .25, 2.4, -.09, .09, 'btlr').s('paint', 0x8a4a2c, .3).box(1.5, 4.5, .25, .9, -.09, .09, 'btlr'); k.pop();
  for (const [x, z, c, h] of [[-4666, -2433.6, 0xe8eae6, 1.7], [-4655.6, -2433.6, 0xe8eae6, 1.7], [-4668.2, -2444.8, 0x51585a, 1.2], [-4662.4, -2409.6, 0x3a4144, 1.05]]) k.s('paint', c).box(x - O[0] - .45, x - O[0] + .45, G(x, z) - .2, G(x, z) + h, z - O[1] - .32, z - O[1] + .32); yield;
  // the round seat of setts with its stone, on the corner lawn
  { const x = -4609.6, z = -2455, y = G(x, z); k.s('ashlar', 0x9f988b).cyl(x - O[0], z - O[1], y - .4, y + .22, 1.5, 1.45, near ? 18 : 8); k.s('rough', 0x7f776b); k.lathe(x - O[0], z - O[1], [[.75, y + .2], [.68, y + 1.1], [.4, y + 1.7], [0, y + 1.85]], near ? 9 : 5); }
}
const POSTS = [[-4665.6, -2430, 0, YA], [-4665.6, -2437.8, 0, YA], [-4657.6, -2430.2, .34, YB], [-4654.9, -2437, .34, YB]].map(p => [...p]);
const bushes = () => { const L = { boxball: [], bush: [], hedge: [] }, R = rand(5), on = (x, z) => W.h(x, z) - .05; for (const [P, m] of [[PARK, 34], [ISLE, 10], [ROUND, 16]]) { const X = P.map(p => p[0]), Z = P.map(p => p[1]); for (let i = 0, n = 0; i < 700 && n < m; i++) { const x = mix(min(...X), max(...X), R()), z = mix(min(...Z), max(...Z), R()); if (P === PARK && z > -2320 || !inside(P, x, z) || !free(x, z, 1.4) || hypot(x + 4609.6, z + 2455) < 4.5) continue; const q = R(); L[q < .7 ? 'boxball' : 'bush'].push([x, on(x, z), z, i, .9 + R() * .6, 0, 0, 1]); n++; } } return L; };

// ---------- concrete barriers with orange plates
const cut = (L, d) => { const Q = []; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / d)); for (let j = i > 1 ? 1 : 0; j <= n; j++) Q.push([mix(a[0], b[0], j / n), mix(a[1], b[1], j / n)]); } return Q; };
function barrier(k, near, Q, o) {
  for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1, ya = W.h(...a) - o.y, yb = W.h(...b) - o.y, P = (t, y, w) => [a[0] + dx * t - o.x - dz / l * w, mix(ya, yb, t) + y, a[1] + dz * t - o.z + dx / l * w], s = P(0, 0, 1), c = P(0, 0, 0), d = [s[0] - c[0], 0, s[2] - c[2]];
    k.s('concrete', i % 4 ? 0xb9ae9a : 0xaea391); for (const e of [1, -1]) { const D = d.map(v => v * e); k.q(P(0, -.6, .3 * e), P(1, -.6, .3 * e), P(1, .12, .3 * e), P(0, .12, .3 * e), D); k.q(P(0, .12, .3 * e), P(1, .12, .3 * e), P(1, .34, .15 * e), P(0, .34, .15 * e), [D[0], .5, D[2]]).q(P(0, .34, .15 * e), P(1, .34, .15 * e), P(1, .88, .1 * e), P(0, .88, .1 * e), D); if (near && i % 2) k.with('paint', 0xf09a16, () => k.q(P(.35, .55, .155 * e), P(.6, .55, .155 * e), P(.6, .72, .14 * e), P(.35, .72, .14 * e), D), .1); }
    k.q(P(0, .88, -.1), P(1, .88, -.1), P(1, .88, .1), P(0, .88, .1), [0, 1, 0]); if (i === 1 || i === Q.length - 1) { const t = i === 1 ? 0 : 1, v = i === 1 ? -1 : 1; k.q(P(t, -.4, -.3), P(t, -.4, .3), P(t, .88, .1), P(t, .88, -.1), [dx * v, 0, dz * v]); } }
}

// ---------- rock. A finer skin over the steep land: ledges along tilted beds, scree at the foot, dry grass where it lies flat
const ih = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const vn = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), f = t => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k), l = (p, q) => mix(ih(i, p, q), ih(i + 1, p, q), a); return mix(mix(l(j, k), l(j + 1, k), b), mix(l(j, k + 1), l(j + 1, k + 1), b), c); };
let ROCK = null; export const rockSkin = () => ROCK ||= (() => {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .96 }), u = { uRk: { value: null }, uRn: { value: null } }; m.userData.u = u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aG; varying float vGr; varying vec3 vRp,vRn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGr=aG; vRp=(modelMatrix*vec4(position,1.)).xyz; vRn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGr; varying vec3 vRp,vRn; uniform sampler2D uRk,uRn; vec3 rkN;').replace('#include <color_fragment>', `#include <color_fragment>
 { vec3 g=normalize(vRn), b=pow(abs(g),vec3(5.)); b/=b.x+b.y+b.z; float d=vRp.y*.95+vRp.z*.24+vRp.x*.05; vec2 A=vec2(vRp.z,d), B=vec2(vRp.x,d), C=vRp.xz;
   vec3 L=vec3(.33); float a=dot(texture2D(uRk,A/6.3).rgb*b.x+texture2D(uRk,B/6.3).rgb*b.z+texture2D(uRk,C/6.3).rgb*b.y,L), c=dot(texture2D(uRk,A/23.+.37).rgb*b.x+texture2D(uRk,B/23.+.37).rgb*b.z+texture2D(uRk,C/19.).rgb*b.y,L), f=dot(texture2D(uRk,A/1.7+.6).rgb*b.x+texture2D(uRk,B/1.7+.6).rgb*b.z+texture2D(uRk,C/1.7).rgb*b.y,L);
   float k=clamp(a/.17,.25,1.55)*.44+clamp(c/.17,.4,1.6)*.30+clamp(f/.17,.3,1.5)*.26; k=pow(max(k,.05),1.25); diffuseColor.rgb*=mix(k*.98,.62+.38*k,vGr);
   vec3 t=(texture2D(uRn,A/6.3).xyz-.5)*b.x+(texture2D(uRn,B/6.3).xyz-.5)*b.z+(texture2D(uRn,C/6.3).xyz-.5)*b.y+.5*((texture2D(uRn,A/1.7+.6).xyz-.5)*b.x+(texture2D(uRn,B/1.7+.6).xyz-.5)*b.z); vec3 tx=normalize(cross(vec3(0.,1.,0.),g)+1e-4),ty=cross(g,tx); rkN=normalize(g+(tx*t.x+ty*t.y)*1.8*(1.-.7*vGr)*smoothstep(420.,50.,length(vViewPosition))); }`)
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(rkN,0.)).xyz);'); };
  Promise.all([texture('tex/land-rock-d.jpg'), texture('tex/land-rock-n.jpg', false)]).then(([a, b]) => { u.uRk.value = a; u.uRn.value = b; ready = true; }); return m; })();
let ready = false; const fades = new Map();
const fade = (x, z) => { const q = 5, i = floor(x / q), j = floor(z / q), at = (a, b) => { const k = a * 100003 + b; let v = fades.get(k); if (v === undefined) { const r = nearest(a * q, b * q, 14, e => !e.tu && !e.br && e.c < 8); fades.set(k, v = (inside(ROCKS, a * q, b * q) ? 1 : 0) * (r ? sat((r.d - r.e.w / 2 - 3.4) / 3) : 1)); } return v; }, u = x / q - i, v = z / q - j; return mix(mix(at(i, j), at(i + 1, j), u), mix(at(i, j + 1), at(i + 1, j + 1), u), v); };
const COL = ['#b3a58c', '#cbbd9f', '#8c7f6c', '#a0968a', '#7f766a', '#927a63', '#9a915a', '#7f7d48'].map(c => new T.Color(c)), tint = new T.Color();
function* skin(x0, z0, x1, z1, C) {
  const nx = round((x1 - x0) / C), nz = round((z1 - z0) / C), V = (nx + 3), P = new Float32Array(V * (nz + 3) * 3), K = new Float32Array(V * (nz + 3) * 3), G = new Float32Array(V * (nz + 3)), F = new Float32Array(V * (nz + 3)), fine = C < 2;
  for (let j = 0; j < nz + 3; j++) { for (let i = 0; i < V; i++) { const o = j * V + i, x = x0 + (i - 1) * C, z = z0 + (j - 1) * C, y = W.h(x, z), gx = (W.h(x - 4, z) - W.h(x + 4, z)) / 8, gz = (W.h(x, z - 4) - W.h(x, z + 4)) / 8, s = hypot(gx, gz), f = s > .3 ? fade(x, z) : 0, jag = vn(x / 7, y / 6, z / 7), w = soft((s + .22 * (jag - .5) - .46) / .3) * f, l = sqrt(s * s + 1), hx = s > .01 ? gx / s : 0, hz = s > .01 ? gz / s : 0;
      let d = -.5; const west = x < -4640 ? 1 : 0, bed = (y * .95 + z * .24 + x * .05) + 1.6 * vn(x / 23, 7, z / 23); if (w > 0) { const a = bed / 2.3, b = bed / .74, fa = a - floor(a), fb = b - floor(b), h1 = ih(floor(a), 5, floor((x + z) / 17)), led = min(1, fa * 4) * (1 - .8 * fa) * (.4 + h1), l2 = min(1, fb * 3) * (1 - .7 * fb); d = mix(-.5, .25 + 1.5 * vn(x / 9, y / 12, z / 9) + 1.25 * led + (fine ? .42 * l2 + 1.15 * (vn(x / 3.1, y / 2.4, z / 3.1) - .35) : 0), w); }
      P[o * 3] = x + hx * d * .85; P[o * 3 + 1] = y + d / l * .5; P[o * 3 + 2] = z + hz * d * .85; F[o] = w;
      // colour: sandy to the east, greyer and darker to the west, rusty scree at the foot
      const t = vn(bed * .55, 3, (x + z) / 60), t2 = vn(x / 14, y / 9, z / 14); tint.copy(COL[west ? 3 : 0]).lerp(COL[west ? 0 : 1], soft(t * 2 - .75)).lerp(COL[west ? 4 : 2], .75 * soft(1.1 - t * 2.9)); if (!west) tint.lerp(COL[5], .75 * soft((484 - (x + 4600) * .012 - y + 8 * (t2 - .5)) / 9) * soft((x + 4585) / 40));
      const gr = sat(1 - w * 1.5) * .9 + (1 - sat(1 - w * 1.5)) * .85 * soft((vn(x / 6, y / 3, z / 6) * .6 + vn(x / 1.9, y / 1.9, z / 1.9) * .4 - .6 + (.75 - s) * .35) * 6); tint.lerp(COL[t2 > .5 ? 6 : 7], gr); G[o] = gr; const sh = .84 + .3 * vn(x / 3, y / 3, z / 3); K[o * 3] = tint.r * sh; K[o * 3 + 1] = tint.g * sh; K[o * 3 + 2] = tint.b * sh; } if (j % 6 === 5) yield; }
  const id = new Int32Array(V * (nz + 3)).fill(-1), p = [], n = [], c = [], g = [], I = [], vert = (i, j) => { const o = j * V + i; if (id[o] >= 0) return id[o]; const a = (o + 1) * 3, b = (o - 1) * 3, e = (o + V) * 3, f = (o - V) * 3, ax = P[a] - P[b], ay = P[a + 1] - P[b + 1], az = P[a + 2] - P[b + 2], bx = P[e] - P[f], by = P[e + 1] - P[f + 1], bz = P[e + 2] - P[f + 2], X = by * az - bz * ay, Y = bz * ax - bx * az, Z = bx * ay - by * ax, l = hypot(X, Y, Z) || 1, q = o * 3; p.push(P[q], P[q + 1], P[q + 2]); n.push(X / l, Y / l, Z / l); c.push(K[q], K[q + 1], K[q + 2]); g.push(G[o]); return id[o] = p.length / 3 - 1; };
  for (let j = 1; j <= nz; j++) for (let i = 1; i <= nx; i++) { const o = j * V + i; if (!(F[o] || F[o + 1] || F[o + V] || F[o + V + 1])) continue; const a = vert(i, j), b = vert(i + 1, j), d = vert(i, j + 1), e = vert(i + 1, j + 1); (i * 7 + j * 3) % 5 % 2 ? I.push(a, d, b, b, d, e) : I.push(a, d, e, a, e, b); }
  if (!I.length) return null; const q = new T.BufferGeometry(); for (const [k, a, m] of [['position', p, 3], ['normal', n, 3], ['color', c, 3], ['aG', g, 1]]) q.setAttribute(k, new T.Float32BufferAttribute(a, m)); q.setIndex(I); const m = new T.Mesh(q, rockSkin()); m.receiveShadow = m.castShadow = true; m.matrixAutoUpdate = false; m.name = 'rock'; return m;
}
const all = g => { let r; do r = g.next(); while (!r.done); return r.value; };
const BLOCKS = []; let group = null;
for (let x = -4836; x < -3790; x += 175) for (let z = -2690; z < -2450; z += 240) BLOCKS.push({ x, z, X: x + 175, Z: z + 240, far: null, near: undefined, job: null });
const dist = (b, e) => hypot(max(b.x - e.x, 0, e.x - b.X), max(b.z - e.z, 0, e.z - b.Z), max(0, e.y - 520));

export function build(ctx) {
  const { group: g, tex, solids } = ctx; group = g; const stop = (P, r = .3, shut = true) => P.forEach((p, i) => { const q = P[i + 1] || shut && P[0]; if (q) stopWall(solids, p, q, r); });
  O[2] = W.h(O[0], O[1]); g.add(new Spot({ x: O[0], z: O[1], y: O[2], r: 38, show: 210, make: place, plants: bushes }, tex));
  const yd = max(...DUNKIN.map(p => W.h(...p))), ys = max(...SMART.map(p => W.h(...p))); type();
  g.add(letters([[1, -4669.4, -2434, -PI / 2, YA + 1.05, 1.35], [0, -4652.2, -2434.4, PI / 2 + .3, YB + 1.05, 1.35], [2, -4655.4, -2406.9, PI - .15, ys + 3.62, .95], [3, -4652.2, -2401.6, PI / 2, ys + 3.62, .8], [5, -4668.6, -2409.6, PI, yd + 3.62, .95], [4, -4673.5, -2403, -PI / 2, yd + 3.62, .85],
    ...[TOTEM, TOTEM2].flatMap(([x, z, a]) => [0, PI].map(q => [-1, x + sin(a + q) * .215, z + cos(a + q) * .215, a + q, W.h(x, z) + .5, 6.1, 1.84]))], O[2]));
  stop(DUNKIN); stop(SMART); for (const [x, z, a] of POSTS) stop([[x - cos(a) * 1.7, z + sin(a) * 1.7], [x + cos(a) * 1.7, z - sin(a) * 1.7]], .6, false); for (const t of [TOTEM, TOTEM2]) solids.push([t[0], t[1], .9]); for (const [x, z] of POSTS) spot(x, z, 9); spot(-4668.6, -2411.5, 7); spot(-4655.6, -2408.5, 6);
  const lines = JERSEY.map(L => cut(L, 2.5)); { const e = W.edges.find(e => e.c === 2 && abs(e.P[0] + 3540) < 4 && abs(e.P[1] + 2555) < 4 && abs(e.P[2 * e.k - 2] + 4614) < 4), o = [0, 0, 0, 0], L = []; if (e) for (let s = e.L - 640; s < e.L - 14; s += 2.5) { along(e, s, o); L.push([o[0] - o[3] * (e.w / 2 + 1.5), o[1] + o[2] * (e.w / 2 + 1.5)]); } if (L.length) lines.push(L); }
  for (const Q of lines) { stop(Q.filter((_, i) => i % 3 === 0 || i === Q.length - 1), .25, false); for (let i = 0; i < Q.length - 1; i += 70) { const S = Q.slice(i, i + 71), m = S[S.length >> 1], o = { x: m[0], z: m[1], y: W.h(...m), r: 85, show: 30 }; o.make = function* (k, near) { barrier(k, near, S, o); }; g.add(new Spot(o, tex)); } }
  for (const b of BLOCKS) { b.far = all(skin(b.x, b.z, b.X, b.Z, 175 / 44)); if (b.far) { b.far.visible = false; g.add(b.far); } }
}
export function update(t, eye) {
  if (sheet) sheet.emissiveIntensity = shared.uNight.value * .9; if (!group || !eye || !ready) return;
  let best = null, bd = 150; const w = whole(); for (const b of BLOCKS) { if (!b.far) continue; const d = dist(b, eye), near = !!b.near && d < 140; b.far.visible = !near && d < 2600; if (b.near) b.near.visible = near; if (b.near === undefined && d < bd) { bd = d; best = b; } if (b.near && d > 500) { group.remove(b.near); b.near.geometry.dispose(); b.near = undefined; } }
  if (!best || !w && !turn(BLOCKS)) return; const t0 = performance.now(); do { best.job ||= skin(best.x, best.z, best.X, best.Z, 175 / 140); const r = best.job.next(); if (r.done) { best.job = null; best.near = r.value; if (r.value) { r.value.castShadow = false; group.add(r.value); r.value.visible = true; best.far.visible = false; } if (!w) break; best = BLOCKS.find(b => b.far && b.near === undefined && dist(b, eye) < 150); if (!best) break; } } while (w || performance.now() - t0 < 2);
}
