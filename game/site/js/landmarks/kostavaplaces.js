// Kostava Street and Saburtalo: the old television house (Kostava 68), the ribbed office tower at Delisi metro (Vazha-Pshavela 45) and the Trade Unions' house of culture beside it with its fenced lot;
// and, for the whole district, lawns, playgrounds, lift barriers and guard booths that the open map knows.
// Plans: OpenStreetMap (ODbL). Looks: own reading of street photographs. Notes: notes/w-kostava.md
import * as T from '../../lib/three.module.js';
import { W, tileOf } from '../world.js';
import { shared } from '../sky.js';
import { wall as stop } from '../solids.js';
import { aside, onStreet, cleared, free, inHouse } from './stadium.js';
import { Mk, L, skin, Site, spot } from './chronicle.js';
import { AREAS, ROWS, GATES } from './kostavamap.js';

export const ids = ['kostava', 'tvhouse', 'delisitower'];
const { min, max, abs, hypot, floor, ceil, round, sin, cos, PI, atan2 } = Math, STILL = new URLSearchParams(location.search).has('still');
const hh = (x, z) => { const s = sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - floor(s); };
const within = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const area = P => { let a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a / 2; }, turn = P => area(P) > 0 ? P : [...P].reverse();
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], len = (a, b) => hypot(b[0] - a[0], b[1] - a[1]);

// ---------- plans (metres, x east, z south) ----------
const TV = [[-1908.4, -2321.4], [-1883.8, -2283.6], [-1830.7, -2318], [-1877.7, -2390.2], [-1918.8, -2363.7], [-1929.3, -2355.8], [-1922.3, -2345.1], [-1923.3, -2344.4]];
const TV2 = [[-1932.1, -2314.2], [-1930.5, -2311], [-1910.3, -2277.9], [-1918, -2273], [-1933.2, -2293.1], [-1943.4, -2286.7], [-1934.8, -2275.6], [-1925.7, -2267.2], [-1917.5, -2261.8], [-1896.2, -2274.8], [-1912.3, -2299], [-1921.5, -2313.2], [-1929.1, -2324.9], [-1936.4, -2320.8], [-1940.7, -2328.1], [-1946.4, -2324.9], [-1940.2, -2315], [-1935.5, -2318.1]];
const TV3 = [[-1961.3, -2308.3], [-1961.7, -2312.6], [-2024.9, -2308.8], [-2023.9, -2281.5], [-1960.4, -2285], [-1961.2, -2304.8]], TVA = [[-1915.9, -2312.5], [-1919.6, -2310.2], [-1921.5, -2313.2], [-1908.4, -2321.4], [-1906.5, -2318.5]], TVB = [[-1961.3, -2308.3], [-1961.2, -2304.8], [-1930.5, -2311], [-1932.1, -2314.2]];
const TOW = [[-4811.7, -3577.4], [-4815.3, -3605.1], [-4793.1, -3608], [-4789.4, -3580.3]], PORCH = [[-4803.9, -3578.4], [-4803, -3572.2], [-4797.1, -3572.9], [-4797.9, -3579.1]], LINK = [[-4809.1, -3616.2], [-4807.8, -3606.1], [-4800.4, -3607.1], [-4801.7, -3617.1]], SLAB = [[-4839.6, -3612.5], [-4769.4, -3621.1], [-4770.8, -3632.5], [-4841, -3623.9]], KIOSK = [[-4837.6, -3601.9], [-4833, -3602.6], [-4830.8, -3588.3], [-4835.4, -3587.5]];
const HALL = [[-4643.8, -3657.4], [-4639.8, -3623.8], [-4736.6, -3612.2], [-4740.7, -3645.8]], STAGE = [[-4671.4, -3629.2], [-4647.2, -3632], [-4650.5, -3656.6], [-4674.2, -3653.7]], CC2 = [[-4686.8, -3652.2], [-4688, -3662.1], [-4651.6, -3666.3], [-4650.5, -3656.6]], CC3 = [[-4734.6, -3646.5], [-4736.5, -3664.1], [-4742.4, -3663.5], [-4744.6, -3682.7], [-4708.1, -3686.8], [-4704.8, -3657.6], [-4722.1, -3655.6], [-4721.3, -3648.1]], CC4 = [[-4652.6, -3675.1], [-4706.1, -3669.1], [-4708.1, -3686.8], [-4744.6, -3682.7], [-4745.9, -3694.5], [-4702.7, -3699.3], [-4700.6, -3681.5], [-4648.1, -3687.4], [-4646.8, -3675.7]];
const LOT = [[-4632.7, -3661.5], [-4628.5, -3625.1], [-4626.5, -3624.8], [-4622, -3579.8], [-4710.1, -3569.5], [-4717.7, -3574.4], [-4723.9, -3573.8], [-4722.9, -3578], [-4731.9, -3584.3], [-4745, -3583], [-4747.9, -3611], [-4736.6, -3612.2], [-4639.8, -3623.8], [-4643.8, -3657.4]];
const GONE = [TV, TV2, TV3, TVA, TVB, TOW, PORCH, LINK, SLAB, KIOSK, HALL, STAGE, CC2, CC3, CC4], HOUSES = [...GONE];
// along the front of the television house: s from its south corner, d outward
const FA = TV[2], FB = TV[3], FL = len(FA, FB), FU = [(FB[0] - FA[0]) / FL, (FB[1] - FA[1]) / FL], front = (s, d) => [FA[0] + FU[0] * s + .838 * d, FA[1] + FU[1] * s - .546 * d], WALL = s => 11.6 + s * .056, GAPS = [31, 62];

// ---------- the ground, the trees, the parked cars: before the first tile is made ----------
const lay = (k, ...R) => { const p = R[0], g = { k, r: R.map(r => Float32Array.from(r.flat())), box: [min(...p.map(q => q[0])), min(...p.map(q => q[1])), max(...p.map(q => q[0])), max(...p.map(q => q[1]))] }; W.ground.push(g); if (W.tileGround) for (let j = floor((g.box[1] - W.Z0) / 200); j <= floor((g.box[3] - W.Z0) / 200); j++) for (let i = floor((g.box[0] - W.X0) / 200); i <= floor((g.box[2] - W.X0) / 200); i++) W.tileGround[j * W.TX + i]?.push(g); };
const ring = r => { const P = []; let x = 0, z = 0; for (let i = 0; i < r.length; i += 2) P.push([(x += r[i]) / 5, (z += r[i + 1]) / 5]); return P; };
const PLAY = [];
function plant() {
  const add = new Map(), t = W.t, F = W.tFirst, nt = F.length - 1, out = { x: [], z: [], k: [], s: [] }, G = new Uint32Array(nt + 1), bad = (x, z) => HOUSES.some(P => within(P, x, z)) || inBay(x, z);
  const put = (x, z, k, m = 1) => { if (!free(x, z, m) || bad(x, z)) return; const i = tileOf(x, z); (add.get(i) || add.set(i, []).get(i)).push([x, z, k]); };
  // before the television house: conifers and cedars on the lawn, clipped low planting left to the grass
  for (let i = 0; i < 15; i++) { const s = 3 + i * 5.7, d = 8.2 + 3.2 * hh(i, 3) + s * .02; if (GAPS.some(g => abs(g - s) < 3)) continue; put(...front(s, d), [75, 43, 76, 43, 75][i % 5], .6); }
  for (let i = 0; i < 9; i++) put(-1884.4 + (-1926 + 1884.4) * i / 8, -2391 + 24 * i / 8, i % 3 ? 3 : 0);
  // the tower: poplars and conifers round it; behind the hoarding a wild row of planes and young trees
  for (let i = 0; i < 10; i++) put(-4817 + i * 4.8, -3564.5 - (i % 2) * 1.6 + (i - 5) * -.55, i % 3 === 1 ? 76 : i % 3 ? 43 : 75, .6);
  for (let i = 0; i < 6; i++) put(-4768 - (i % 2), -3578 - i * 6, i % 2 ? 3 : 0);
  for (let i = 0; i < 15; i++) { put(-4628 - i * 6.1, -3584.4 + i * .72 + 2.2 * hh(i, 5), i % 4 ? 3 : 1); put(-4631 - i * 6.6, -3592 - 3.4 * hh(i, 6) + i * .7, [0, 1, 3, 4][i % 4]); }
  for (let i = 0; i < 16; i++) { const x = -4636 - 96 * hh(i, 8), z = -3602 - 12 * hh(i, 9) - (x + 4636) * -.1; if (within(LOT, x, z)) put(x, z, [1, 0, 4, 2][i % 4]); }
  for (let q = 0; q < nt; q++) { for (let i = F[q]; i < F[q + 1]; i++) { if (t.x[i] < -1700 && t.x[i] > -9000 && t.z[i] < -1800 && t.z[i] > -4800 && bad(t.x[i], t.z[i])) continue; out.x.push(t.x[i]); out.z.push(t.z[i]); out.k.push(t.k[i]); out.s.push(t.s?.[i] || 0); } for (const [x, z, k] of add.get(q) || []) { out.x.push(x); out.z.push(z); out.k.push(k); out.s.push(0); } G[q + 1] = out.x.length; }
  W.t = { ...t, n: out.x.length, x: Float32Array.from(out.x), z: Float32Array.from(out.z), k: Uint8Array.from(out.k), s: Float32Array.from(out.s) }; W.tFirst = G;
}
// bays: own rows for the two houses, then those of the map. A bay is kept when neither road nor house is in it
const BAYS = [], cell = new Map(), key = (x, z) => floor(x / 40) * 65536 + floor(z / 40);
const inBay = (x, z) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const b of cell.get(key(x + i * 40, z + j * 40)) || []) if (hypot(b[0] - x, b[1] - z) < 2.9) return true; return false; };
function bays() {
  const cars = W.lots ||= []; ROWS.forEach(([x, z, a, n, t], r) => { a /= 1000; x /= 10; z /= 10; const w = t ? 5.6 : 2.5, dp = t ? 2.2 : 5, c = cos(a), s = sin(a); for (let i = 0; i < n; i++) { const u = (i + .5) * w, X = x + c * u - s * dp / 2, Z = z + s * u + c * dp / 2; if (inHouse(X, Z)) continue; BAYS.push([X, Z, a, w, dp, t]); const k = key(X, Z); (cell.get(k) || cell.set(k, []).get(k)).push([X, Z]);
    if (hh(X, Z) < .66) cars.push({ x: X + .3 * (hh(Z, X) - .5), z: Z, a: (t ? atan2(c, s) : atan2(-s, c)) + (hh(X, 7) < .45 ? PI : 0) + .05 * (hh(Z, 3) - .5), s: 1 + (hh(X, Z + 5) * 1e6 | 0) }); } });
}
// the city's fences (plotdata.js) leave out the lines drawn here: the hoarding of the lot and the iron before the tower
const HOARD = LOT.slice(1, 12), IRONS = [[-4821.8, -3557.4], [-4775.3, -3563]], off = (L, x, z) => { let d = 1e9; for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], l = len(a, b) ** 2, t = min(1, max(0, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / l)), p = lerp(a, b, t); d = min(d, hypot(p[0] - x, p[1] - z)); } return d; };
const ours = P => { for (let i = 0; i < P.length; i += 2) if (off(HOARD, P[i], P[i + 1]) > 2.5 && off(IRONS, P[i], P[i + 1]) > 2.5) return false; return true; };
export const clear = cleared([], () => {
  const was = W.fenceSkip; W.fenceSkip = P => ours(P) || !!was?.(P);
  const B = W.b, H = GONE.map(turn); for (let i = 0; i < B.n; i++) { const x = B.x[i], z = B.z[i]; if (x > -1800 || x < -4900 || z > -2200 || z < -3750) continue; if (H.some(P => within(P, x, z))) B.kind[i] = 8; }
  for (const [k, ...R] of AREAS) { const P = R.map(r => ring(Array.isArray(r) ? r : R)); const q = P[0]; if (k === 21) { PLAY.push(q); lay(1, q); } else lay(k, ...(Array.isArray(R[0]) ? P : [q])); }
  // the television house: lawn before it, paved walks through it, asphalt round the back
  lay(9, [front(-6, 0), front(-8, 7), front(100, 7), [-1893, -2424], [-1950, -2396], [-1934, -2354], [-1950, -2330], [-2028, -2314], [-2028, -2276], [-1938, -2264], [-1880, -2262], [-1828, -2288]]);
  lay(1, [front(-14, 7.2), front(-14, 10.8), ...[0, 30, 60, 90].map(s => front(s, WALL(s) - .3)), front(97, 16), front(97, 7.2)]); lay(1, [front(95, 1.5), front(95, 12), front(112, 11), [-1893, -2421], [-1903, -2414], [-1892, -2395]]);
  for (const g of GAPS) lay(3, [front(g - 1.6, 6.5), front(g + 1.6, 6.5), front(g + 1.6, WALL(g) + 1), front(g - 1.6, WALL(g) + 1)]);
  // the tower: asphalt round it, paving before the door, lawns at the avenue and at its sides
  lay(9, [[-4835, -3583], [-4840, -3612], [-4768, -3621], [-4763, -3568], [-4775, -3562], [-4822, -3557]]); lay(1, [[-4822.5, -3560], [-4775.5, -3565.6], [-4778, -3570], [-4817.5, -3565]]); lay(3, [[-4812, -3573], [-4811.7, -3577.4], [-4789.4, -3580.3], [-4788.6, -3575.6]]);
  lay(1, [[-4816.8, -3582], [-4820, -3606], [-4815.3, -3605.1], [-4812, -3580]]); lay(1, [[-4766, -3570], [-4762.5, -3569], [-4768, -3616], [-4771.5, -3617]]);
  // the lot before the house of culture: rough grass, a trodden way through it
  lay(4, LOT); lay(6, [[-4742, -3590], [-4746, -3608], [-4650, -3620], [-4632, -3622], [-4631, -3614], [-4690, -3606]]); lay(9, [[-4748, -3647], [-4750, -3700], [-4644, -3706], [-4630, -3664], [-4644, -3657.4], [-4740.7, -3645.8]]);
  bays(); plant();
});

// ---------- parts ----------
const edge = (k, A, B, y, f) => { k.push((A[0] + B[0]) / 2, y, (A[1] + B[1]) / 2, atan2(B[1] - A[1], A[0] - B[0])); f(len(A, B)); k.pop().at(); };
const around = (k, P, y, f) => { P = turn(P); P.forEach((p, i) => edge(k, p, P[(i + 1) % P.length], y, w => f(w, i, p, P[(i + 1) % P.length]))); };
const G = (x, z) => W.h(x, z), foot = P => min(...P.map(p => G(...p))) - 1.2, top = P => max(...P.map(p => G(...p)));
const lift = (k, x, y, z, ry, w = 4.4, up = false) => { // red and white arm, its box to one side of the lane; the lane runs along local z
  k.push(x, y, z, ry); k.lay(L.plain, 0xd9dad6).at(-w / 2 - .25, .5, 0).box(.32, 1.1, .3); k.lay(L.plain, 0xb5281f).at(-w / 2 - .25, 1.1, 0).box(.36, .12, .34); k.push(-w / 2 - .2, .95, .2, 0, 0, up ? 1.35 : 0); for (let i = 0; i < 6; i++) k.lay(L.plain, i % 2 ? 0xe9e7e0 : 0xb5281f).at(w / 6 * (i + .5), 0, 0).box(w / 6, .09, .05); k.pop().at(); if (!up) k.lay(L.plain, 0x55595a).at(w / 2 + .1, .42, .2).box(.08, .95, .08); k.pop().at();
};
const booth = (k, x, y, z, ry, c = 0xdfe0da) => { // white panels to the breast, glass above, a flat roof that shades it
  k.push(x, y, z, ry); k.lay(L.concrete, 0x9a968c).at(0, .05, 0).box(2.4, .4, 2.4); k.lay(L.plain, c).at(0, .75, 0).box(2, 1.1, 2); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.at(a * .96, 1.8, b * .96).box(.09, 1.1, .09); for (let i = 0; i < 4; i++) { k.push(0, 0, 0, i * PI / 2); k.pane(-.92, 1.3, .92, 2.3, .97); k.lay(L.plain, c).rect(-.03, 1.3, .03, 2.3, .985); k.pop().at(); } k.lay(L.plain, 0xc9cac4).at(0, 2.42, 0).box(2.7, .18, 2.7); k.lay(L.plain, 0x6b6f70).at(.45, .95, 1.01).box(.7, 1.6, .03); k.lay(L.lamp, 0xfff0d2).at(0, 2.32, 1.2).box(.5, .04, .1); k.pop().at();
};
const pole = (k, x, y, z, h) => k.lay(L.plain, 0xd5d7d6).at(x, y + h / 2, z).cyl(.06, .035, h, 6);
const FLAGC = [0xf2f0ea, 0xb5281f];
const flag = (k, x, y, z, a, eu) => { pole(k, x, y, z, 8.4); k.push(x, y + 7.6, z, a); for (let i = 0; i < 4; i++) for (const s of [0, 1]) { const u0 = i * .5, u1 = u0 + .5, f = u => .13 * sin(u * 4); const q = (y0, y1, c, o = 0) => { k.lay(L.plain, c); const A = [u0, y0, f(u0) + o], B = [u1, y0, f(u1) + o], C = [u1, y1, f(u1) + o], D = [u0, y1, f(u0) + o]; s ? k.quad(A, B, C, D) : k.quad(B, A, D, C); }; q(-.65, .65, eu ? 0x24468f : FLAGC[0]); if (!eu) { q(-.12, .12, FLAGC[1], s ? .01 : -.01); if (i === 1) { k.lay(L.plain, FLAGC[1]); } } } if (!eu) for (const s of [1, -1]) k.lay(L.plain, FLAGC[1]).at(1, 0, .13 * sin(4)).box(.24, 1.3, .03); k.pop().at(); };
const ac = (k, x, y, z = .28) => { k.lay(L.plain, 0xd2d1ca).at(x, y, z).box(.85, .6, .36); k.lay(L.plain, 0x5b5f60).at(x - .1, y, z + .185).box(.5, .5, .01); };
const roofKit = (k, P, y, n, seed) => { const xs = P.map(p => p[0]), zs = P.map(p => p[1]); for (let i = 0, m = 0; i < 60 && m < n; i++) { const x = min(...xs) + (max(...xs) - min(...xs)) * hh(i, seed), z = min(...zs) + (max(...zs) - min(...zs)) * hh(seed, i); if (![[2, 2], [-2, 2], [2, -2], [-2, -2]].every(([a, b]) => within(P, x + a, z + b))) continue; m++; const r = hh(i, seed + 3); if (r < .4) { k.lay(L.concrete, 0xa29c90).at(x, y + .6, z, 1).box(1.1, 1.2, .8); k.lay(L.tin, 0x8c8f8c).at(x, y + 1.25, z, 1).box(1.3, .1, 1); } else if (r < .8) k.lay(L.tin, 0xb4b6b2).at(x, y + .55, z, 1).box(1.6, 1.1, 1); else pole(k, x, y, z, 3.2); } };
const plainWalls = (k, P, y0, lv, fh, fine, col, o = {}) => { // walls with a regular row of windows on each long side
  const lo = foot(P); around(k, P, 0, w => { k.lay(o.mat ?? L.plaster, col).rect(-w / 2, lo, w / 2, y0, 0, [.7, .7, .95, .95]); const n = round(w / (o.bay || 3.1)); if (w < 3 || !n) k.rect(-w / 2, y0, w / 2, y0 + lv * fh, 0); else k.facade(w, y0, fh, lv, n, { w: (o.w || .56) * w / n, h: fh * .5, sill: fh * .27, d: .16, nx: fine ? 2 : 1, frame: 0xc9c7be, on: (i, j) => o.on ? o.on(i, j, w, n) : hh(i + w, j) < .03 ? null : {}, after: fine ? (q, x, y, i, j) => { if (hh(i * 3 + w, j) < .16) ac(q, x + w / n * .4, y + .5); } : undefined }); k.lay(L.concrete, 0xb9b1a2).at(0, y0 + lv * fh + .12, .12).box(w + .4, .5, .55); });
  k.lay(L.bitumen, 0x8a8884).lid(P, y0 + lv * fh + .05); if (fine) roofKit(k, P, y0 + lv * fh, o.kit ?? 5, round(abs(P[0][0])));
};
// a pane of dark office glass: few pale blinds, else the seed is drawn again
const dim = (k, ...q) => { let e = k.R() * .98; for (let t = 0; t < 9 && e * 37.7 % 1 > .62 && k.R() < .88; t++) e = k.R() * .98; const l = k.l; k.l = L.glass + e; k.rect(...q); k.l = l; };
const curtain = (k, w, y0, lv, fh, cw, fine, fr = 0x59605d, half = 2) => { const n = max(1, round(w / cw)), m = fine ? lv * half : lv, a = w / n, b = lv * fh / m; k.lay(L.plain, fr).rect(-w / 2, y0, w / 2, y0 + lv * fh, 0); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) dim(k, -w / 2 + i * a + .05, y0 + j * b + (j % half ? .04 : .14), -w / 2 + (i + 1) * a - .05, y0 + (j + 1) * b - .05, .03); if (fine) { k.lay(L.plain, fr); for (let i = 0; i <= n; i++) k.at(-w / 2 + i * a, y0 + lv * fh / 2, .08).box(.07, lv * fh, .16); for (let j = 1; j < lv; j++) k.at(0, y0 + j * fh, .07).box(w, .16, .12); } };

// ---------- Kostava 68: glass bays between stone piers under one thin roof ----------
const Y1 = () => max(...[0, 30, 60, 86].map(s => G(...front(s, .5)))) + .25;
function tv(fine, cx, cy, cz) {
  const k = new Mk(), y = Y1(), fh = 4, lv = 4, hi = y + fh * lv, STONE = 0xd3bd8c; k.push(-cx, -cy, -cz);
  around(k, TV, 0, (w, i, A, B) => {
    const isFront = w > 80, lo = min(G(...A), G(...B)) - 1.5;
    if (w < 14) { k.lay(L.eclar, STONE).rect(-w / 2, lo, w / 2, hi, 0, [.75, .75, 1, 1]); return; }
    k.lay(L.rough, 0x8f887a).rect(-w / 2, lo, w / 2, y, .06, [.7, .7, 1, 1]); const n = isFront ? 7 : max(1, round((w + 4.3) / 13)), pier = isFront ? 4.3 : 4.4, gw = isFront ? 8.6 : (w - (n + 1) * pier) / n; let x = -w / 2;
    if (!isFront) { k.lay(L.eclar, STONE).rect(x, y, x + pier, hi, 0); x += pier; }
    for (let j = 0; j < n; j++) { k.push(x + gw / 2, 0, -.12); curtain(k, gw, y, lv, fh, 1.23, fine); k.pop().at(); k.lay(L.eclar, STONE); for (const e of [x, x + gw]) { const s = e === x ? 1 : -1; s > 0 ? k.quad([e, y, 0], [e, y, -.12], [e, hi, -.12], [e, hi, 0], .7) : k.quad([e, y, -.12], [e, y, 0], [e, hi, 0], [e, hi, -.12], .7); } x += gw; if (j < n - 1 || !isFront) { k.lay(L.eclar, STONE).rect(x, y, x + pier, hi, 0); if (fine) for (let q = 0; q < lv; q++) for (const e of [.9, 2.1, 3.3]) if (hh(i * 7 + j + e, q) < .42) ac(k, x + e, y + q * fh + 1 + 1.4 * hh(j, q + e)); x += pier; } }
    if (isFront) { // the way in: steps, a slab on two posts, doors, letters over it
      const d = -w / 2 + 8.6 * 3.5 + 4.3 * 3; k.lay(L.concrete, 0xb4aea2); for (let s = 0; s < 3; s++) k.at(d, y - .15 - s * .16 - .4, 1.2 + s * .2).box(9 + s * .7, .82, 2.6 + s * .7); k.lay(L.concrete, 0xc9c2b2).at(d, y + 3.5, 1.7).box(10, .26, 3.6); k.lay(L.plain, 0x3a3d3e); for (const s of [-4.3, 4.3]) k.at(d + s, y + 1.7, 3).box(.2, 3.5, .2); k.lay(L.plain, 0xb8bab8); for (const s of [-1.9, -.95, 0, .95, 1.9]) k.at(d + s, y + 1.2, .05).box(.07, 2.4, .1); k.at(d, y + 2.42, .05).box(3.9, .1, .1); k.lay(L.lamp, 0xffe2b0); for (const s of [-3, 0, 3]) k.at(d + s, y + 3.35, 1.7).box(.7, .03, .7);
    }
  });
  const O = turn(TV).map((p, i, P) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], n = (q, r) => { const l = len(q, r); return [(r[1] - q[1]) / l, -(r[0] - q[0]) / l]; }, [u, v] = [n(a, p), n(p, b)], f = 1.1 / (1 + max(-.3, u[0] * v[0] + u[1] * v[1])); return [p[0] + (u[0] + v[0]) * f, p[1] + (u[1] + v[1]) * f]; });
  k.lay(L.concrete, 0x8d8a83).prism(O, hi + .05, hi + .42, { low: 1 }); k.lay(L.concrete, 0xa8a398).lid(O, hi + .05, -1, .6); if (fine) { roofKit(k, TV, hi + .42, 14, 5); const [x, z] = [-1886, -2330]; k.lay(L.plaster, 0xc9bfa6).at(x, hi + 1.8, z, .58).box(9, 2.8, 6); for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) k.lay(L.plain, 0xa8462f).at(-1893 + a * 1.2, hi + 8, -2352 + b * 1.2).box(.1, 15.4, .1); for (let i = 0; i < 9; i++) k.lay(L.plain, i % 2 ? 0xd8d8d2 : 0xa8462f).at(-1892.4, hi + 1.4 + i * 1.7, -2351.4).box(1.25, .08, 1.25); } else k.lay(L.plaster, 0xc9bfa6).at(-1886, hi + 1.8, -2330, .58).box(9, 2.8, 6);
  plainWalls(k, TV2, y - .6, 3, 3.8, fine, 0xc9bea4); plainWalls(k, TV3, max(y - 3, top(TV3) + .2), 4, 3.6, fine, 0xc4bba8); for (const P of [TVA, TVB]) around(k, P, 0, w => { if (w < 8) return; k.push(0, 0, 0); curtain(k, w, y + 4, 1, 3.6, 1.6, fine); k.pop().at(); k.lay(L.plaster, 0xc9bea4).rect(-w / 2, y + 7.6, w / 2, y + 8.4, .02).rect(-w / 2, y + 3.4, w / 2, y + 4, .02); }); for (const P of [TVA, TVB]) k.lay(L.bitumen, 0x8a8884).lid(P, y + 8.4).lid(P, y + 3.4, -1, .5);
  if (!fine) return k;
  // the wall along the pavement, two ways through it, and what stands at the gate
  for (let s = -12; s < 96; s += 4) { const a = s, b = s + 4; if (GAPS.some(g => abs(g - (a + b) / 2) < 2.1)) continue; const A = front(b, WALL(b)), B = front(a, WALL(a)); k.lay(L.rough, 0xa59b88); const yy = p => G(...p); const h = .75, ya = yy(A), yb = yy(B), t = .42, C = front(a, WALL(a) - t), D = front(b, WALL(b) - t); k.quad([B[0], yb - .6, B[1]], [A[0], ya - .6, A[1]], [A[0], ya + h, A[1]], [B[0], yb + h, B[1]], [.7, .7, 1, 1]).quad([D[0], ya - .6, D[1]], [C[0], yb - .6, C[1]], [C[0], yb + h, C[1]], [D[0], ya + h, D[1]], [.7, .7, 1, 1]); k.lay(L.concrete, 0xc3bcab).quad([B[0], yb + h, B[1]], [A[0], ya + h, A[1]], [D[0], ya + h, D[1]], [C[0], yb + h, C[1]]); }
  for (const g of GAPS) for (const e of [-2, 2]) { const p = front(g + e, WALL(g) - 1.6), q = G(...p); k.lay(L.rough, 0xb0a48f).at(p[0], q + .3, p[1], atan2(.838, -.546)).box(.4, 1.6, 3.4); }
  for (let i = 0; i < 6; i++) { const p = front(8 + i * 15, 6.9), q = G(...p); k.lay(L.plain, 0x3b3f40).at(p[0], q + 1.9, p[1]).cyl(.06, .04, 3.8, 6); k.lay(L.lamp, 0xffe8c0).at(p[0], q + 3.9, p[1]).ball(.2, 8); }
  { const [x, z] = [-1866.6, -2408.2]; lift(k, x, G(x, z), z, atan2(12, 6), 4.6); const p = [-1870.5, -2411.5]; booth(k, p[0], G(...p), p[1], .5); } for (let i = 0; i < 3; i++) { const p = front(98 + i * 2.6, 9.2); flag(k, p[0], G(...p), p[1], .6, i === 1); }
  return k;
}

// ---------- Vazha-Pshavela 45: a slab of ribs with an open crown of arches ----------
function arches(k, w, n, y0, h, t) { // a screen with round-headed openings through which the sky shows
  const b = w / n, o = b * .68, r = o / 2, ys = y0 + .5, yt = y0 + h - .75, cy = yt - r, S = 6; for (let i = 0; i < n; i++) { const c = -w / 2 + (i + .5) * b, pts = []; for (let j = 0; j <= S; j++) { const a = PI - PI * j / S; pts.push([c + r * cos(a), cy + r * sin(a)]); }
    for (const f of [0, 1]) { const z = f ? -t : 0, q = (A, B, C, D) => { const V = [A, B, C, D].map(p => [...p, z]); f ? k.quad(V[1], V[0], V[3], V[2], .8) : k.quad(...V); }, x0 = c - b / 2, x1 = c + b / 2; q([x0, y0], [x1, y0], [x1, ys], [x0, ys]); q([x0, ys], [c - r, ys], [c - r, cy], [x0, cy]); q([c + r, ys], [x1, ys], [x1, cy], [c + r, cy]); for (let j = 0; j < S; j++) { const A = pts[j], B = pts[j + 1], e = p => [p === A && !j ? x0 : p === B && j === S - 1 ? x1 : p[0], y0 + h]; if (!j) q([x0, cy], A, [A[0], y0 + h], [x0, y0 + h]); q(A, B, [B[0], y0 + h], [A[0], y0 + h]); if (j === S - 1) q(B, [x1, cy], [x1, y0 + h], [B[0], y0 + h]); } }
    k.quad([c - r, ys, -t], [c - r, ys, 0], [c - r, cy, 0], [c - r, cy, -t], .6); k.quad([c + r, ys, 0], [c + r, ys, -t], [c + r, cy, -t], [c + r, cy, 0], .6); k.quad([c - r, ys, 0], [c + r, ys, 0], [c + r, ys, -t], [c - r, ys, -t], .9); for (let j = 0; j < S; j++) { const A = pts[j], B = pts[j + 1]; k.quad([A[0], A[1], -t], [B[0], B[1], -t], [B[0], B[1], 0], [A[0], A[1], 0], .5); } }
  k.quad([-w / 2, y0 + h, 0], [w / 2, y0 + h, 0], [w / 2, y0 + h, -t], [-w / 2, y0 + h, -t]);
}
const Y2 = () => top(TOW) + .2;
function tower(fine, cx, cy, cz) {
  const k = new Mk(), y = Y2(), fh = 3.3, lv = 18, hi = y + fh * lv, C1 = 0xcfc6b4, lo = foot(TOW); k.push(-cx, -cy, -cz);
  around(k, TOW, 0, w => {
    const n = w > 25 ? 11 : 9, b = w / n; k.lay(L.eclar, C1).rect(-w / 2, lo, w / 2, y, 0, .8);
    k.lay(L.plaster, 0xb9b1a1); if (fine) k.facade(w, y, fh, lv, n * 2, { w: b * .29, h: 1.95, sill: .85, d: .18, nx: 1, frame: 0xb9b8b0, on: (i, j) => j === 0 && i > n - 3 && i < n + 2 && w < 25 ? { h: 2 } : {}, after: (q, x, yy, i, j) => { if (j && hh(i + w * 3, j) < .13) ac(q, x, yy + .42, .22); } });
    else { k.rect(-w / 2, y, w / 2, hi, 0); for (let j = 0; j < lv; j++) for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * b; k.pane(x - b * .39, y + j * fh + .85, x + b * .39, y + j * fh + 2.8, .04); } k.lay(L.plaster, 0xb9b1a1); }
    k.lay(L.eclar, C1); for (let i = 0; i <= n; i++) k.at(-w / 2 + i * b, (y + hi) / 2, .2).box(.42, hi - y, .5); if (fine) for (let i = 0; i < n; i++) k.at(-w / 2 + (i + .5) * b, (y + hi) / 2, .1).box(.2, hi - y, .26);
    k.at(0, hi + .3, .2).box(w + .6, .7, .7); k.push(0, 0, .2); arches(k, w + .4, n, hi + .6, 4.4, .5); k.pop().at(); k.at(0, hi + 5.1, .1).box(w + .9, .3, .9);
  });
  k.lay(L.bitumen, 0x8a8884).lid(TOW, hi + .5); const m = [-4802.3, -3592.7]; k.lay(L.plaster, 0xbfb6a5).at(m[0], hi + 2.4, m[1], .13).box(11, 4, 8); k.lay(L.bitumen, 0x77756f).at(m[0], hi + 4.5, m[1], .13).box(11.6, .2, 8.6); if (fine) { roofKit(k, TOW, hi + .5, 8, 9); for (const s of [-3, 0, 3]) pole(k, m[0] + s, hi + 4.5, m[1], 5 + s * .6); }
  // porch: dark glass under a broad slab
  around(k, PORCH, 0, w => { k.lay(L.concrete, 0x8f8a80).rect(-w / 2, lo, w / 2, y, 0); k.push(0, 0, 0); curtain(k, w, y, 1, 3.4, 1.2, fine, 0x1f2426); k.pop().at(); }); { const c = PORCH.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]); k.lay(L.concrete, 0xc2baaa).at(c[0] - .1, y + 3.62, c[1] + .9, .13).box(9.4, .45, 9); k.lay(L.concrete, 0xada697); for (let s = 0; s < 3; s++) k.at(c[0] + .55, y - .5 - s * .16, c[1] + 4.5 + s * .18, .13).box(8 + s * .7, .82, 2.4 + s * .7); k.lay(L.lamp, 0xffe2b0); for (const s of [-2.6, 0, 2.6]) k.at(c[0] + .5 + s, y + 3.37, c[1] + 4 + s * .13, .13).box(.6, .04, .6); }
  plainWalls(k, LINK, y, 2, 3.4, fine, 0xc6bdab, { kit: 0 }); plainWalls(k, SLAB, y, 3, 3.6, fine, 0xc9c0ad, { bay: 2.9, w: .62 });
  { const P = KIOSK, a = top(P) + .1; around(k, P, 0, w => { k.lay(L.plaster, 0xb8afa0).rect(-w / 2, a - 1.6, w / 2, a + 3.4, 0); if (w > 8) { k.push(0, 0, .03); curtain(k, w - 1, a + .3, 1, 2.4, 1.7, fine); k.pop().at(); } k.lay(L.plain, 0x6d3a30).at(0, a + 3.2, .3).box(w + .6, .6, .7); }); k.lay(L.bitumen, 0x8a8884).lid(P, a + 3.4); }
  if (!fine) return k;
  // the fence towards the avenue: low wall, iron, piers; the lane to the west has the barrier and the booth
  const A = [-4818.6, -3558.3], B = [-4777.6, -3563.2], n = 16; for (let i = 0; i < n; i++) { const p = lerp(A, B, i / n), q = lerp(A, B, (i + 1) / n), ya = G(...p), yb = G(...q); if (i > 4 && i < 7) continue; const a = atan2(-(q[1] - p[1]), q[0] - p[0]), c = lerp(p, q, .5), l = len(p, q), sl = atan2(yb - ya, l); k.lay(L.concrete, 0xb9b1a2).at(c[0], (ya + yb) / 2 + .05, c[1], a, 0, sl).box(l, .75, .3); k.lay(L.plain, 0x2c3134); for (const h of [.55, 1.65]) k.at(c[0], (ya + yb) / 2 + h, c[1], a, 0, sl).box(l, .05, .05); for (let j = 0; j < 14; j++) { const e = lerp(p, q, (j + .5) / 14); k.at(e[0], ya + (yb - ya) * (j + .5) / 14 + 1.1, e[1]).box(.025, 1.15, .025); } k.lay(L.eclar, C1).at(p[0], ya + .7, p[1], a).box(.45, 2.2, .45); }
  { const x = -4818.6, z = -3566, r = atan2(4, -7); lift(k, x, G(x, z), z, r); } booth(k, -4814.6, G(-4814.6, -3563.4), -3563.4, .13); { const x = -4776, z = -3568.6; lift(k, x, G(x, z), z, atan2(6, 9), 4.4, true); }
  for (let i = 0; i < 4; i++) { const x = -4815 + i * 12, z = -3571.8 - i * 1.5, q = G(x, z); k.lay(L.plain, 0x3b3f40).at(x, q + 2.4, z).cyl(.07, .05, 4.8, 6); k.lay(L.lamp, 0xffe8c0).at(x, q + 4.9, z).box(.7, .12, .25); }
  return k;
}

// ---------- the house of culture of the Trade Unions ----------
const TILE = [0xb4553a, 0xcf8a4e, 0xe3c48a, 0x7f3b32, 0x5b7f86, 0xd9d2bd, 0x9c6a3f];
const Y3 = () => max(...HALL.slice(1, 3).map(p => G(...p))) + .5;
function culture(fine, cx, cy, cz) {
  const k = new Mk(), y = Y3(), fh = 3.9, hi = y + 3 * fh, C1 = 0xd9c7a0; k.push(-cx, -cy, -cz);
  around(k, HALL, 0, (w, i, A, B) => { const lo = min(G(...A), G(...B)) - 1.4; k.lay(L.rough, 0x9a9080).rect(-w / 2, lo, w / 2, y, 0, .85); k.lay(L.eclar, C1).rect(-w / 2, y, w / 2, hi, 0);
    if (w > 60) for (let j = 0; j < 3; j++) { const n = 32, b = (w - 4) / n; for (let q = 0; q < n; q++) { const x = -w / 2 + 2 + q * b; k.pane(x, y + j * fh + 1.05, x + b, y + j * fh + 3.05, .04); } k.lay(L.eclar, C1); for (let q = 0; q <= n; q++) k.at(-w / 2 + 2 + q * b, y + j * fh + 2.05, .14).box(q % 4 ? .16 : .5, 2.1, .3); k.lay(L.concrete, 0xc8b78f).at(0, y + j * fh + .92, .16).box(w - 3, .2, .4); if (fine) { k.lay(L.plain, 0x3a3d3e); for (const u of [1.75]) k.at(0, y + j * fh + u, .07).box(w - 4, .06, .04); } }
    else k.facade(w, y, fh, 3, 9, { w: 1.7, h: 1.9, sill: 1.05, d: .16, nx: fine ? 2 : 1, frame: 0xc9c7be });
    // the deep cornice leans outward
    k.lay(L.concrete, 0xd2c4a2).quad([-w / 2 - .3, hi - .3, .02], [w / 2 + .3, hi - .3, .02], [w / 2 + 1.5, hi + .5, 1.5], [-w / 2 - 1.5, hi + .5, 1.5], .6).quad([-w / 2 - 1.5, hi + .5, 1.5], [w / 2 + 1.5, hi + .5, 1.5], [w / 2 + 1.5, hi + 1.1, 1.5], [-w / 2 - 1.5, hi + 1.1, 1.5]).quad([-w / 2 - 1.5, hi + 1.1, 1.5], [w / 2 + 1.5, hi + 1.1, 1.5], [w / 2 - .5, hi + 1.1, -.5], [-w / 2 + .5, hi + 1.1, -.5]).quad([w / 2 - .5, hi + .4, -.5], [-w / 2 + .5, hi + .4, -.5], [-w / 2 + .5, hi + 1.1, -.5], [w / 2 - .5, hi + 1.1, -.5], .7);
    if (w > 60 && A[1] + B[1] > -7250) { const d = -8; k.lay(L.concrete, 0xb4aea2); for (let s = 0; s < 4; s++) k.at(d, y - .15 - s * .16 - .5, 1.5 + s * .2).box(16 + s * .8, .98, 3 + s * .8); k.lay(L.concrete, 0xcdbf9e).at(d, y + 3.55, 2.2).box(17, .35, 4.6); k.lay(L.eclar, C1); for (const s of [-7.6, -2.6, 2.6, 7.6]) k.at(d + s, y + 1.7, 3.9).box(.4, 3.5, .4); k.push(d, 0, .32); curtain(k, 9, y, 1, 3.2, 1.5, fine); k.pop().at(); k.lay(L.lamp, 0xffe2b0); for (const s of [-5, 0, 5]) k.at(d + s, y + 3.35, 2.4).box(.7, .03, .7); }
  });
  k.lay(L.bitumen, 0x908e88).lid(HALL, hi + .4); if (fine) roofKit(k, HALL, hi + .4, 10, 3);
  // the stage tower and its picture of small stones, an own pattern of sails and suns
  const h2 = hi + 8.6; around(k, STAGE, 0, (w, i, A, B) => { const south = A[1] + B[1] > -7270 && w > 20; k.lay(L.plaster, 0xc9b28c).rect(-w / 2, y - 3, w / 2, h2, 0); k.lay(L.concrete, 0xb9ab8c).at(0, h2 + .15, .1).box(w + .5, .5, .5); if (!south && !(w > 20)) return; const nx = fine ? 34 : 12, ny = fine ? 11 : 4, W0 = w - 1.6, H0 = h2 - hi - 2.2; for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) { const u = (a + .5) / nx, v = (b + .5) / ny, x = u * W0, yy = v * H0, r1 = hypot(x - W0 * .27, yy - H0 * .55), r2 = hypot(x - W0 * .76, yy - H0 * .3), s = sin(x * .55 + yy * 1.1) + sin(x * .23 - yy * .9); let c = r1 < 1.6 ? 2 : r1 < 3 ? 1 : r2 < 2.2 ? 4 : r2 < 3.3 ? 5 : s > .6 ? 0 : s > -.3 ? 6 : 3; if (hh(a, b) < .14) c = (c + 1) % 7; k.lay(L.plain, TILE[c]).rect(-W0 / 2 + a * W0 / nx, hi + 1.6 + b * H0 / ny, -W0 / 2 + (a + 1) * W0 / nx, hi + 1.6 + (b + 1) * H0 / ny, .05, .82 + .3 * hh(a + 5, b)); } });
  k.lay(L.bitumen, 0x908e88).lid(STAGE, h2); if (fine) roofKit(k, STAGE, h2, 4, 8);
  plainWalls(k, CC2, max(y + 2, top(CC2)), 2, 3.6, fine, 0xcdbc98, { kit: 2 }); plainWalls(k, CC3, max(y + 2, top(CC3) - 1), 2, 3.7, fine, 0xcbbb99); plainWalls(k, CC4, top(CC4) + .2, 3, 3.6, fine, 0xc7b896, { kit: 7 });
  if (fine) for (let i = 1, m = 0; i < HOARD.length; i++) { const [A, B] = [HOARD[i - 1], HOARD[i]], l = len(A, B), n = max(1, round(l / 2.5)), a = atan2(A[1] - B[1], B[0] - A[0]); for (let j = 0; j < n; j++, m++) { const p = lerp(A, B, (j + .5) / n), q = G(...p), r = hh(m, 4); if (i === 6 && j < 2) continue; k.lay(L.concrete, r < .5 ? 0xb9b8b2 : r < .8 ? 0xcfcec7 : 0x9fa6a6).at(p[0], q + .95, p[1], a).box(l / n - .06, 2.7 + .12 * hh(m, 9), .14); k.lay(L.concrete, 0x8f8d86).at(p[0], q + .1, p[1], a).box(1.1, .55, .7); } }
  if (fine) for (const [x, z] of [[-4668, -3611], [-4700, -3607], [-4728, -3604]]) { const q = G(x, z); k.lay(L.plain, 0x3b3f40).at(x, q + 2.4, z).cyl(.07, .05, 4.8, 6); k.lay(L.lamp, 0xffe8c0).at(x, q + 4.9, z).box(.7, .12, .25); }
  return k;
}

// ---------- letters: plain Georgian letters on dark boards, lit from behind at night ----------
let ink; const LINES = ['საზოგადოებრივი მაუწყებელი', 'ვაჟა-ფშაველას გამზირი 45', 'კულტურის ცენტრი'];
const letters = () => { if (ink) return ink; const c = document.createElement('canvas'); c.width = 2048; c.height = 384; const g = c.getContext('2d'); g.fillStyle = '#20282b'; g.fillRect(0, 0, 2048, 384); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 92px "Noto Sans Georgian","DejaVu Sans",sans-serif'; LINES.forEach((s, i) => g.fillText(s, 1024, 64 + i * 128, 2000)); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; ink = new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xfff0d8, emissiveIntensity: 0, roughness: .6 }); return ink; };
const sign = (i, w, x, y, z, ry, c) => { const g = new T.PlaneGeometry(w, w / 16), u = g.attributes.uv; for (let j = 0; j < 4; j++) u.setY(j, 1 - (i + 1 - u.getY(j)) / 3); const m = new T.Mesh(g, letters()); m.position.set(x, y, z); m.rotation.y = ry; return m; };

// ---------- the district, tile by tile: bays, barriers, booths, playgrounds ----------
const TS = 200, tiles = new Map(), bin = (x, z, q) => { const a = floor(x / TS), b = floor(z / TS), id = a + ',' + b; let t = tiles.get(id); if (!t) tiles.set(id, t = { x: (a + .5) * TS, z: (b + .5) * TS, L: [] }); t.L.push(q); };
const flat = (k, P, ox, oz, up) => k.quad(...P.map(([x, z]) => [x - ox, G(x, z) + up, z - oz]));
const box4 = P => { let b = 0, a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length], l = len(p, q); if (l > b) { b = l; a = atan2(q[1] - p[1], q[0] - p[0]); } }); const c = cos(a), s = sin(a), U = P.map(p => p[0] * c + p[1] * s), V = P.map(p => -p[0] * s + p[1] * c), u0 = min(...U), u1 = max(...U), v0 = min(...V), v1 = max(...V); return { a, w: u1 - u0, h: v1 - v0, fill: abs(area(P)) / ((u1 - u0) * (v1 - v0) || 1), to: (u, v) => { const p = (u0 + u1) / 2 + u, q = (v0 + v1) / 2 + v; return [p * c - q * s, p * s + q * c]; } }; };
function play(k, P, ox, oz) {
  const b = box4(P); if (b.w < 6 || b.h < 4 || b.w > 60) return; const w = min(b.w * .7, 14), h = min(b.h * .7, 9), sd = hh(P[0][0], P[0][1]), nu = ceil(w / 3), nv = ceil(h / 3); k.lay(L.gravel, [0x9a4d3c, 0x4b7a5a, 0x3e6f90, 0xb08a4a][floor(sd * 4)]); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) flat(k, [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]].map(([u, v]) => b.to(-w / 2 + u * w / nu, -h / 2 + v * h / nv)), ox, oz, .07);
  { const p = b.to(-w * .22, 0); k.push(p[0] - ox, G(...p), p[1] - oz, -b.a); k.lay(L.plain, 0xc0392b); for (const s of [-1.9, 1.9]) for (const e of [-.6, .6]) k.at(s, 1.1, e, 0, e > 0 ? -.27 : .27).box(.09, 2.4, .09); k.at(0, 2.2, 0).box(4, .09, .09); for (const s of [-.9, .9]) { k.lay(L.plain, 0x8b8f90); for (const e of [-.24, .24]) k.at(s + e, 1.35, 0).box(.02, 1.7, .02); k.lay(L.wood, 0x7a4c2a).at(s, .5, 0).box(.56, .05, .24); } k.pop().at(); }
  { const p = b.to(w * .24, 0); k.push(p[0] - ox, G(...p), p[1] - oz, -b.a); k.lay(L.plain, 0xe0a92f); for (const a of [-.55, .55]) for (const e of [-.55, .55]) k.at(a, 1.3, e).box(.1, 2.7, .1); k.lay(L.wood, 0x8a5a34).at(0, 1.35, 0).box(1.2, .1, 1.2); k.lay(L.plain, 0x2f7f8b).at(0, 2.75, 0, 0).box(1.5, .1, 1.5); k.lay(L.plain, 0xd2552f).at(1.55, .75, 0, 0, 0, -.62).box(2.3, .07, .55); for (const e of [-.3, .3]) k.at(1.55, .87, e, 0, 0, -.62).box(2.3, .22, .05); k.lay(L.plain, 0xe0a92f); for (let i = 0; i < 4; i++) k.at(-.6 - .12 * (3 - i), .2 + i * .33, 0).box(.07, .06, .8); k.pop().at(); }
}
// two busts and the stone of 2008 beside Heroes' Square: general figures, no likeness
const STONES = [[-1626.4, -2110.1, 0], [-1644.7, -2103.4, 0], [-1655.5, -2090.1, 1]];
function stone(k, x, z, big, ox, oz) { const r = nearestRoad(x, z); k.push(x - ox, G(x, z), z - oz, r); k.lay(L.ashlar, 0x8b857b).at(0, .1, 0).box(big ? 5 : 2.4, .5, big ? 3 : 2.4); if (big) { for (const s of [-1.5, 0, 1.5]) k.lay(L.ashlar, 0x4b4947).at(s, 1.35, -.6).box(1.3, 2.2, .25); k.lay(L.plain, 0x8a2a24).at(0, .42, .5).box(1.6, .14, .5); } else { k.lay(L.ashlar, 0x6f655c).at(0, 1.25, 0).box(.75, 2, .7); k.lay(L.plain, 0x37322b).at(0, 2.42, 0).ball(.3, 10, .7); k.at(0, 2.72, 0).cyl(.1, .09, .2, 8); k.at(0, 2.93, .02).ball(.17, 10, 1.25); } k.pop().at(); }
const nearestRoad = (x, z) => { let d = 1e9, a = 0; for (const e of W.tileEdges[tileOf(x, z)] || []) if (!e.tu && e.c < 9) for (let j = 0; j < e.k; j++) { const q = hypot(e.P[2 * j] - x, e.P[2 * j + 1] - z); if (q < d) { d = q; a = atan2(e.P[2 * j] - x, e.P[2 * j + 1] - z); } } return a; };
function make(t, tex) {
  const k = new Mk(), ox = t.x, oz = t.z; for (const [ty, q] of t.L) {
    if (ty === 0) { const [X, Z, a, w, d] = q, c = cos(a), s = sin(a), p = (u, v) => [X + c * u - s * v, Z + s * u + c * v]; k.lay(L.plain, 0xc9c8c0); for (const e of [-w / 2, w / 2]) for (const [v0, v1] of [[-d / 2, 0], [0, d / 2]]) flat(k, [p(e - .05, v1), p(e + .05, v1), p(e + .05, v0), p(e - .05, v0)], ox, oz, .045); }
    else if (ty === 1) { const [b, x, z, a] = q, y = G(x, z), sd = hh(x, z); if (b) booth(k, x - ox, y, z - oz, a, [0xdfe0da, 0xc8cdc9, 0xb9c4cc][floor(sd * 3)]); else lift(k, x - ox, y, z - oz, a, 4.4, sd < .45); }
    else if (ty === 3) play(k, q, ox, oz); else stone(k, ...q, ox, oz);
  }
  const m = k.mesh(skin(tex)); m.position.set(ox, 0, oz); return m;
}

let group, tx, FAR = [];
export function build(ctx) {
  tx = ctx.tex; group = ctx.group; const sol = ctx.solids, m = skin(ctx.tex), near = [TV, TV2, TV3, TOW, PORCH, LINK, SLAB, KIOSK, HALL, STAGE, CC2, CC3, CC4];
  for (const P of near) P.forEach((p, i) => stop(sol, p, P[(i + 1) % P.length], .25));
  for (const [f, x, z, y, r, s] of [[tv, -1868, -2340, Y1(), 420, () => { const p = front(43, 5.6); return sign(0, 17, p[0], Y1() + 4.55, p[1], atan2(.838, -.546)); }], [tower, -4802, -3592, Y2(), 480, () => sign(1, 8, -4799.6, Y2() + 3.62, -3569.9, .13)], [culture, -4690, -3640, Y3(), 420, () => { const a = turn(HALL), i = a.findIndex((p, j) => { const q = a[(j + 1) % 4]; return len(p, q) > 60 && p[1] + q[1] > -7250; }), p = a[i], q = a[(i + 1) % 4], w = len(p, q), n = [(q[1] - p[1]) / w, -(q[0] - p[0]) / w], c = lerp(p, q, .5 + 8 / w); return sign(2, 15, c[0] + n[0] * 4.7, Y3() + 4.35, c[1] + n[1] * 4.7, atan2(n[0], n[1])); }]]) {
    const S = new Site(spot(f(false, x, y, z).mesh(m)), () => { const l = s(); l.position.x -= x; l.position.y -= y; l.position.z -= z; return spot([f(true, x, y, z).mesh(m), l]); }, r, 900); S.position.set(x, y, z); FAR.push(S); group.add(S);
  }
  for (let s = -12; s < 96; s += 4) { if (GAPS.some(g => abs(g - s - 2) < 2.1)) continue; stop(sol, front(s, WALL(s) - .2), front(s + 4, WALL(s + 4) - .2), .2); } for (let i = 1; i < HOARD.length; i++) if (i !== 6) stop(sol, HOARD[i - 1], HOARD[i], .3); stop(sol, [-4818.6, -3558.3], [-4808.3, -3559.5], .2); stop(sol, [-4800.7, -3560.4], [-4777.6, -3563.2], .2);
  for (const b of BAYS) bin(b[0], b[1], [0, b]);
  for (const [b, x, z, a] of GATES) { const X = x / 10, Z = z / 10, r = a / 1000; if (GONE.some(P => within(P, X, Z)) || b && inHouse(X, Z) || !b && hypot(X + 1874.9, Z + 2393.3) < 3) continue; let p = [X, Z]; if (!b) { const C = cos(r), S = sin(r); for (let u = 0; u < 5 && onStreet(p[0] - C * 2.45, p[1] + S * 2.45, .3); u += .25) p = [X - C * u, Z + S * u]; if (onStreet(p[0] - C * 2.45, p[1] + S * 2.45, .3)) continue; } if (b) { if (!free(X, Z, 1.3)) { const e = [1, -1].map(s => [X + cos(r) * 4 * s, Z - sin(r) * 4 * s]).find(q => free(...q, 1.2) && !inHouse(...q)); if (!e) continue; p = e; } } bin(...p, [1, [b, ...p, r]]); const c = cos(r), s = sin(r); if (b) for (const e of [-.7, .7]) stop(sol, [p[0] - c + s * e, p[1] + s + c * e], [p[0] + c + s * e, p[1] - s + c * e], .3); else stop(sol, [p[0] - c * 2.5, p[1] + s * 2.5], [p[0] - c * 2.4, p[1] + s * 2.4], .2); }
  for (const q of STONES) if (!inHouse(q[0], q[1])) { bin(q[0], q[1], [4, q]); stop(sol, [q[0] - .4, q[1]], [q[0] + .4, q[1]], .8); }
  for (const P of PLAY) bin(P[0][0], P[0][1], [3, P]);
}
export function update(t, eye) {
  if (ink) ink.emissiveIntensity = shared.uNight.value * .9; if (!eye || !tx) return; if (!STILL && (eye.x > -600 || eye.x < -9200)) { for (const q of tiles.values()) if (q.g) q.g.visible = false; return; }
  let made = 0; for (const q of tiles.values()) { const d = max(abs(eye.x - q.x), abs(eye.z - q.z)) - TS / 2, on = d < 130 && eye.y - G(q.x, q.z) < 190; if (on && !q.g && (STILL || !made)) { q.g = make(q, tx); q.L = null; group.add(q.g); made = 1; } if (q.g) { q.g.visible = on; q.g.castShadow = d < 30; } }
}
