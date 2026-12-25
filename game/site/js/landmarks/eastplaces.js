// East bank and the old town's northern edge: the city wall along Baratashvili Avenue, on whose back the balcony houses stand,
// and the grain silos on Moscow Avenue. Built with the workshop of narikala.js. Line of the wall and of the beds: OpenStreetMap.
import { W } from '../world.js';
import { Geo, S, FILL, stone, sheet, piece, watch, fence, vn, bench, early } from './narikala.js';

export const ids = ['citywall', 'silos'];
const { PI, cos, sin, hypot, atan2, max, min, abs, round } = Math, LL = (x, z) => [x / (111320 * cos(41.6934 * PI / 180)) + 44.8015, 41.6934 - z / 111060];
// Houses we stand in for; and no planes on the southern footway, there stand clipped yews: those trees go into the garden under the wall
export const clear = { *[Symbol.iterator]() { if (!W.b) return; const t = W.t; for (let i = 0; i < t.n; i++) { const x = t.x[i], z = t.z[i]; if (x > 160 && x < 358 && z > kerb(x) - 1 && z < kerb(x) + (x > 300 ? 20 : 9)) { const k = (x * 7.3 % 1 + 1) % 1; t.x[i] = 163 + k * 46; t.z[i] = -297 - k * 13 - (z * 3.7 % 1 + 1) % 1 * 9; } } for (const [x, z, r] of [[324.3, -314.5, 2], [5191.8, 1253.5, 4], ...HOUSES.map(h => h.at)]) yield [...LL(x, z), r]; } };

// ---------- the wall ----------
// Runs of [x, z, height over the lawn], street on the left of the way; gates: [x, z, width, height, arch]
const RUNS = [
  { p: [[162, -279.6, 4], [183, -286.6, 4.4], [189, -289.9, 4.6], [212.4, -299.8, 4.6]], teeth: 0 },
  { p: [[212.4, -299.8, 4.6], [229, -302.2, 4.6], [244.2, -304.6, 4.8]], teeth: 0, niche: 3.9 },
  { p: [[244.2, -304.6, 4.9], [252, -305.2, 4.9], [281.6, -309.2, 5.2]], teeth: 1, niche: 5.2 },
  { p: [[306, -316, 5.2], [319.6, -318.4, 5.2]], teeth: 1 },
  { p: [[328, -320.2, 5], [342.6, -323.2, 4.8]], teeth: 1, niche: 6 },
];
const WAY = [[262.6, -306, 3.2, 3.4]], TOWER = [324, -315, 4.4, 7.4];
const TH = 1.1;
const rub = (g, k = .5, t = 1.1) => g.mat(S.rubble, k, .45).tint(t, t * .97, t * .93);
function run(g, R, fine) {
  for (let i = 1; i < R.p.length; i++) {
    const [ax, az, ah] = R.p[i - 1], [bx, bz, bh] = R.p[i], L = hypot(bx - ax, bz - az), n = max(1, round(L / (fine ? 7.5 : 15))), dx = (bx - ax) / L, dz = (bz - az) / L, yaw = atan2(dz, -dx), nx = dz, nz = -dx;
    for (let j = 0; j < n; j++) {
      const f = (j + .5) / n, x = ax + (bx - ax) * f, z = az + (bz - az) * f, w = L / n, gy = W.h(x + nx * 2, z + nz * 2), h = ah + (bh - ah) * f + (vn(x * .3, z) - .5) * .5, lo = 1.6, H = h + lo;
      g.at(x, gy - lo, z, atan2(nx, nz)); rub(g, .5, 1.0 + .18 * vn(x * .2, 3));
      const holes = [], gate = WAY.find(q => abs((q[0] - x) * dx + (q[1] - z) * dz) < w / 2 && hypot(q[0] - x, q[1] - z) < w), brick = [[.62, .40, .30], [S.thinbrick, 0, .4, 0]];
      const inside = g => { g.mat(S.rubble, .9, .3).tint(.75); };
      if (gate) holes.push({ x: 0, y: .02, w: gate[2], h: lo + gate[3], arch: 'round', d: 2 * TH, trim: .32, tm: brick, ex: .04 });
      else if (R.niche && fine) for (let u = -w / 2 + R.niche / 2; u < w / 2 - 1; u += R.niche) { const door = vn(x + u, 9) > .72; holes.push({ x: u, y: lo - .1, w: 1.9, h: 2.7, arch: 'round', d: door ? .5 : .75, trim: .26, tm: brick, ex: .05, fill: door ? FILL.door(0x4a2c1e) : (g, q, O, d) => { inside(g); g.poly(O.map(p => [p[0], p[1], -d])); } }); }
      const pts = []; if (fine) for (let k = 0; k <= 10; k++) pts.push([w / 2 - w * k / 10, H + (k % 10 ? (vn(x + k * 1.7, z) - .5) * .22 : 0)]);
      const at = g.o; g.at(x + nx * TH / 2, gy - lo, z + nz * TH / 2, atan2(nx, nz)); g.panel(w, H, holes, { base: .72, top: fine ? pts : undefined });
      g.at(x - nx * TH / 2, gy - lo, z - nz * TH / 2, atan2(-nx, -nz)); rub(g); g.panel(w, H, gate ? [{ x: 0, y: .02, w: gate[2], h: lo + gate[3], arch: 'round', d: .1 }] : [], { base: .72 });
      g.at(x, gy - lo, z, atan2(nx, nz)); rub(g, .1, 1.2); g.poly([[-w / 2, H, TH / 2], [w / 2, H, TH / 2], [w / 2, H - .05, -TH / 2], [-w / 2, H - .05, -TH / 2]]);
      for (const s of [-1, 1]) if (j === (s < 0 ? 0 : n - 1)) { const q = [[s * w / 2, 0, TH / 2], [s * w / 2, 0, -TH / 2], [s * w / 2, H, -TH / 2], [s * w / 2, H, TH / 2]]; g.poly(s > 0 ? q : q.reverse()); }
      if (R.teeth) { const m = round(w / 1.45), t = w / m; for (let k = 0; k < m; k++) { const e = .55 + .16 * vn(x + k * 3, 1), u = -w / 2 + (k + .5) * t; rub(g, .97, .95); if (fine) { g.box(u, H - .12, TH / 2 - .24, .78, e, .46); g.box(u, H - .13 + e, TH / 2 - .24, .5, .2, .4); } else g.box(u, H - .12, TH / 2 - .24, .8, e + .1, .46); } }
    }
  }
  g.at(0, 0, 0);
}
function tower(g, fine) {
  const [x, z, r, h] = TOWER, y = W.h(x + 1, z - r - 1), n = fine ? 30 : 12; rub(g, .5, 1.12); g.at(x, y - 1.5, z);
  g.lathe([[r + .25, 0, .7], [r + .12, 1.6, .85], [r, 3], [r, h + 1.5], [r - .8, h + 1.5], [r - .8, h + .7], [0, h + .7]], n, { wob: fine ? .16 : 0 });
  const m = 15; for (let i = 0; i < m; i++) { const a = i / m * 2 * PI; rub(g, .97, .95); g.at(x + sin(a) * (r - .3), y + h - .1, z + cos(a) * (r - .3), a); g.box(0, 0, 0, 1.05, .8, .55); if (fine) g.box(0, .8, 0, .65, .22, .45); }
  g.at(0, 0, 0);
}
// Low stone beds with grass, and the stub of the gate by the bridge
const BEDS = [[[355, -342.4], [340.2, -339.6], [340.7, -337.2], [355.4, -340.3]], [[330, -338], [324, -336.4], [322, -333.7], [323, -329.6], [326, -330.2], [325.6, -333.9], [331, -335.6]]];
const STUB = [[366, -341.9], [365, -344.4], [360, -343.3], [360.2, -341]];
function prism(g, P, y0, y1, side, top) { let A = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; A += a[0] * b[1] - b[0] * a[1]; } const Q = A < 0 ? P : [...P].reverse(); side(); for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; g.poly([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [.7, .7, 1, 1]); } top(); return Q; }
function beds(g) {
  g.at(0, 0, 0); for (const P of BEDS) { const c = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]), y = W.h(...c); const Q = prism(g, P, y - 1.2, y + .95, () => rub(g, .3, 1.05), () => g.mat(S.plain).col(0x4f6128)); const o = g.n; for (const p of Q) g.v(p[0], y + .93, p[1], 0, 1, 0, p[0], p[1]); const I = P.length === 4 ? [[0, 1, 2], [0, 2, 3]] : ears(Q); for (const t of I) g.tri(o + t[0], o + t[1], o + t[2]); }
  { const y = W.h(363, -342.7), Q = prism(g, STUB, y - 1, y + 2.1, () => rub(g, .5, 1.05), () => rub(g, .1, 1.2)); g.poly(Q.map(p => [p[0], y + 2.1, p[1]])); }
}
function ears(P) { const I = P.map((_, i) => i), out = [], ar = (a, b, c) => (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[c][0] - P[a][0]) * (P[b][1] - P[a][1]); let s = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; }); let guard = 99; while (I.length > 3 && guard--) for (let i = 0; i < I.length; i++) { const a = I[(i + I.length - 1) % I.length], b = I[i], c = I[(i + 1) % I.length]; if (ar(a, b, c) * s <= 0) continue; if (I.some(k => k !== a && k !== b && k !== c && ar(a, b, k) * s >= 0 && ar(b, c, k) * s >= 0 && ar(c, a, k) * s >= 0)) continue; out.push([a, b, c]); I.splice(i, 1); break; } out.push(I); return out; }
// Clipped yews along the footway: [x, z, height]; kerb posts
const kerb = x => -327 - (x - 159) * 25 / 198 + 5;                               // south kerb of the avenue
const YEWS = [[178, 3.4], [187, 3.8], [222, 3.4], [228.5, 4.6], [234.5, 3.7], [246, 3.2], [250.5, 2.9], [255, 2.7], [275, 3.6], [309.5, 3.8], [315.5, 3.6], [333.5, 4.6]];
function yew(g, x, z, h, fine) { const y = W.h(x, z); g.mat(S.plain).col(0x33461f); g.at(x, y, z); const r = h * .17; g.lathe([[.1, .12], [r * .95, .22, .6], [r, .5, .8], [r * .62, h * .5], [r * .28, h * .86], [.02, h]], fine ? 14 : 6, { wob: fine ? .22 : 0 }); g.mat(S.wood); g.box(0, -.2, 0, .16, .5, .16); }

// ---------- three balcony houses on the wall ----------
// o: outline, turning so that the street is on the left; y ground; fl: floor heights; gal: per edge the floors with a gallery and its look; arch: arches at the foot
const HOUSES = [
  { at: [299.9, -310.8, 2], o: [[304.3, -324.1], [279.8, -321], [282, -308.3], [295.6, -308.2], [298, -298.7], [312.1, -299.6], [311.2, -307], [319.1, -307.9], [317, -317.3], [305.9, -315.4]], y: [292, -324], fl: [3.4, 3, 3, 2.9], wall: [S.thinbrick, 0xb08c74], wood: 0x8a5a50, rail: 0x93605a, gal: { 0: [1, 2, 3], 1: [2, 3] }, d: 1.7, foot: 0, frame: 0x5a2c26 },
  { at: [229.9, -295.7, 2], o: [[244.2, -303.4], [212.7, -298.4], [216.4, -284.8], [246.7, -292.7]], y: [228, -305], fl: [4.8, 3.1, 3.1], wall: [S.plaster, 0xa9adad], wood: 0x9ea6a8, rail: 0xc4c9ca, gal: { 0: [1, 2] }, d: 1.9, frame: 0xd9dcda },
  { at: [350.3, -319.8, 2], o: [[353.4, -336.1], [348.1, -335.1], [341, -334.6], [343.1, -322.8], [351, -300.5], [357, -302.6], [358.8, -310.4]], y: [347, -337], fl: [4.3, 4.4], wall: [S.brick, 0xb07a68], wood: 0xd9d5c6, rail: 0xe4e0d2, gal: { 1: [1] }, d: 1.8, grand: 1, frame: 0x6a3a2c },
];
function gallery(g, L, h, d, H, fine, grand, top) { // local frame: x along the wall, z out of it, y = 0 the floor
  const wood = k => g.mat(S.wood).col(H.wood, k), n = max(2, round(L / (grand ? 1.75 : 2.5))), t = L / n;
  wood(.75); g.box(0, -.22, d / 2, L, .22, d); wood(.9); g.box(0, h - .42, d - .09, L, .2, .14); if (top) { g.mat(S.tin).col(0x6d4a40); g.box(0, h - .2, d / 2 + .15, L + .7, .1, d + .8); }
  for (let i = 0; i <= n; i++) { const x = -L / 2 + i * t + (i ? i === n ? -.07 : 0 : .07); wood(1); g.box(x, 0, d - .09, .14, h - .3, .14); if (fine) { g.box(x, .98, d - .09, .2, .07, .2); g.box(x, h - .95, d - .09, .2, .07, .2); wood(.7); for (let k = 0; k < 3; k++) g.box(x, -.42 - k * .2, d * (.42 - k * .13), .12, .2, d * (.84 - k * .27)); } }
  g.mat(S.wood).col(H.rail); g.box(0, .95, d - .09, L, .07, .1); g.box(0, .08, d - .09, L, .06, .07);
  if (fine) { for (let x = -L / 2 + .15; x < L / 2; x += .17) g.box(x, .12, d - .09, .05, .84, .035); for (const s of [-1, 1]) { g.box(s * (L / 2 - .07), .95, d / 2, .1, .07, d); for (let z = .15; z < d - .1; z += .17) g.box(s * (L / 2 - .07), 0, z, .035, .96, .05); }
    // carved heads between the posts: each a sheet with an arched edge, seen from both sides
    wood(.95); for (let i = 0; i < n; i++) { const a = -L / 2 + i * t + .07, w = t - .14, top = h - .42, rise = grand ? 1.1 : .5, P = []; for (let k = 0; k <= 12; k++) { const f = k / 12 * 2 - 1, y = grand ? (abs(f) < .45 ? sin(Math.acos(min(1, abs(f) / .45))) * .45 + .55 : sin(Math.acos(min(1, abs(abs(f) - .72) / .28))) * .5) : sin(Math.acos(abs(f))); P.push([a + w * (k / 12), top - rise + rise * .9 * y]); } for (let k = 0; k < 12; k++) { const p = P[k], q = P[k + 1], F = [[p[0], p[1], d - .07], [q[0], q[1], d - .07], [q[0], top, d - .07], [p[0], top, d - .07]]; g.poly(F); g.poly(F.map(v => [v[0], v[1], d - .11]).reverse()); } } }
}
function house(g, H, fine) {
  const y0 = W.h(...H.y), n = H.o.length, tot = H.fl.reduce((a, b) => a + b, 0) + .35; let A = 0; H.o.forEach((a, i) => { const b = H.o[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; }); const O = H.o, wall = k => { g.mat(...[H.wall[0], 0, .25]).col(H.wall[1], k); };
  const glaze = FILL.pane(.45, H.frame, 2, 3);
  for (let e = 0; e < n; e++) { const a = O[e], b = O[(e + 1) % n], L = hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L * (A < 0 ? -1 : 1) * -1, nz = (b[0] - a[0]) / L * (A < 0 ? -1 : 1) * -1, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, yaw = atan2(nx, nz), gal = H.gal[e] || [];
    g.at(mx, y0 - 2, mz, yaw); const holes = []; let y = 2; H.fl.forEach((h, f) => { const G = gal.includes(f), foot = f === 0 && H.foot === e, step = foot ? L / 5 : H.grand && e !== 1 ? 3.6 : 2.5, m = max(L > 2 ? 1 : 0, round(L / step)); if (f > 0 || foot || (!H.gal[e] && L < 30 && f)) for (let i = 0; i < m; i++) { const x = -L / 2 + (i + .5) * L / m; if (foot) holes.push({ x, y: y + .05, w: min(3.6, L / m - .9), h: 2.6, arch: 'round', d: .7, trim: .3, tm: [[.62, .45, .34], [S.thinbrick, 0, .3, 0]], fill: (g, q, O, d) => { g.mat(S.glass, .8).col(0x241c16); g.poly(O.map(p => [p[0], p[1], -d])); } }); else holes.push({ x, y: y + (G ? .12 : .95), w: G ? 1.15 : 1, h: G ? 2.25 : 1.65, arch: H === HOUSES[1] ? 'round' : '', d: .22, fill: glaze }); } y += h; });
    wall(.9 + .12 * vn(e * 3.1, y0)); if (fine) g.panel(L, tot + 2, holes, { base: .8 }); else { g.panel(L, tot + 2, []); g.mat(S.glass, .45).col(0x20282b); for (const q of holes) g.poly([[q.x - q.w / 2, q.y, .04], [q.x + q.w / 2, q.y, .04], [q.x + q.w / 2, q.y + q.h, .04], [q.x - q.w / 2, q.y + q.h, .04]]); }
    let fy = 0; H.fl.forEach((h, f) => { if (gal.includes(f)) { const half = H.grand ? L : L + (e === 0 && H.gal[1] ? 0 : 0); g.at(mx, y0 + fy, mz, yaw); gallery(g, half, h, H.d, H, fine, H.grand, f === H.fl.length - 1); } fy += h; });
    g.at(mx, y0 + tot, mz, yaw); g.mat(S.tin).col(0x6d4a40); g.box(0, -.08, .1, L + .5, .2, 1); }
  g.at(0, 0, 0); g.mat(S.tin).col(0x7a5347); const Q = A < 0 ? O : [...O].reverse(), o = g.n; for (const p of Q) g.v(p[0], y0 + tot + .1, p[1], 0, 1, 0, p[0], p[1]); for (const t of ears(Q)) g.tri(o + t[0], o + t[1], o + t[2]);
}

// ---------- the silos ----------
// Along the building's own axis (s from its eastern end, t across), measured on the ground plan; blocks: [from s, number of barrels, barrel pitch]
const SO = [5275.2, 1291.9], SU = [-.908, -.4192], SN = [.4192, -.908], ROAD = [5242, 1208], BLOCKS = [[0, 7, 6], [43.4, 6, 5.9], [82.4, 8, 5.9], [130.8, 9, 5.8]], SY = atan2(SN[0], SN[1]);
const sp = (s, t) => [SO[0] + SU[0] * s + SN[0] * t, SO[1] + SU[1] * s + SN[1] * t];
function silos(g, fine) {
  const top = W.h(...ROAD) + 19.6; // eaves of the gallery floor over the street
  const con = (k = 1) => g.mat(S.concrete, 0, 0).col(0x99958a, k);
  for (const [s0, n, w] of BLOCKS) {
    const L = n * w, r = w / 2; let low = 1e9; for (let i = 0; i <= n; i++) low = min(low, W.h(...sp(s0 + i * w, 7)), W.h(...sp(s0 + i * w, -7)));
    for (let i = 0; i < n; i++) for (const t of [-4.6, 4.6]) { const [x, z] = sp(s0 + (i + .5) * w, t), y0 = W.h(x, z) - 1; con(.9 + .2 * vn(i * 7.3 + s0, t)); g.at(x, y0, z, SY + (t < 0 ? PI : 0)); g.lathe([[r * 1.0, 0, .7], [r * 1.0, 2, .95], [r * 1.0, top - y0]], fine ? 22 : 8, fine ? {} : { a0: -PI * .6, a1: PI * .6 }); }
    const [cx, cz] = sp(s0 + L / 2, 0); g.at(cx, 0, cz, SY); con(.8); g.box(0, low - 1, 0, L - w, top - low + 1, 7.5);
    con(1.12); g.box(0, top, 0, L + .3, .45, 15.4); con(1); g.box(0, top + .45, 0, L - .5, 2.35, 14.2); con(1.15); g.box(0, top + 2.8, 0, L + .2, .28, 15);
    if (fine) for (const s of [1, -1]) { g.at(cx, 0, cz, SY + (s < 0 ? PI : 0)); for (let u = -L / 2 + 5; u < L / 2 - 4; u += 2.9) { g.mat(S.plain).col(0x9c9a90); g.box(u, top + 1.35, 7.1, .95, .8, .08); g.mat(S.glass, .05).col(0x15181a); g.box(u, top + 1.42, 7.16, .72, .66, .06); } g.mat(S.concrete).col(0x3c3a34); for (let k = 0; k < 9; k++) g.box(-L / 2 + vn(k, s0) * L, top + .46, 7.11, .5, 1.1 + vn(k, 4), .03); }
  }
  // bridges between the blocks
  for (let i = 1; i < BLOCKS.length; i++) { const a = BLOCKS[i - 1], e = a[0] + a[1] * a[2], [x, z] = sp((e + BLOCKS[i][0]) / 2, 1); g.at(x, 0, z, SY); con(1.05); g.box(0, top + .3, 0, BLOCKS[i][0] - e + 1, 2.3, 5); }
  g.at(0, 0, 0);
}

function* wallNear(n, ctx, mat) {
  const g = new Geo(); for (const R of RUNS) { run(g, R, true); yield; } for (const H of HOUSES) { house(g, H, true); yield; } tower(g, true); beds(g); yield; for (const [x, h] of YEWS) yew(g, x, kerb(x) + 1.9, h, true);
  g.at(0, 0, 0); g.mat(S.enamel).col(0x1a1b1c); for (let x = 296; x < 356; x += 2.6) { const z = kerb(x) + .45; g.at(x, W.h(x, z), z); g.lathe([[.06, 0], [.06, .7], [.08, .74], [.05, .82], [0, .86]], 6); }
  for (let x = 170; x < 192; x += 1.9) { const z = kerb(x) + .9; g.at(x, W.h(x, z), z, atan2(.126, 1)); g.box(0, 0, 0, .07, 1, .07); g.box(.95, .85, 0, 1.9, .05, .04); g.box(.95, .16, 0, 1.9, .04, .04); for (let k = 1; k < 9; k++) g.box(k * .21, .16, 0, .025, .7, .025); }
  g.at(0, 0, 0); n.add(g.mesh(mat)); yield;
  const green = ctx.group.parent?.userData.green; if (!green) return; const ivy = [], ball = [], bush = [];
  const along = (R, step, f) => { for (let i = 1; i < R.p.length; i++) { const [ax, az, ah] = R.p[i - 1], [bx, bz] = R.p[i], L = hypot(bx - ax, bz - az), nx = (bz - az) / L, nz = -(bx - ax) / L; for (let s = step / 2; s < L; s += step) f(ax + (bx - ax) * s / L, az + (bz - az) * s / L, nx, nz, ah); } };
  for (const R of RUNS) along(R, 1.7, (x, z, nx, nz, h) => { const q = vn(x * .16, z * .16 + 5), gate = WAY.some(w => hypot(w[0] - x, w[1] - z) < 3); if (gate) return; const X = x + nx * .62, Z = z + nz * .62, y = W.h(x + nx * 2, z + nz * 2); if (q > .57) for (let k = 0; k < 3; k++) ivy.push([X, y + .5 + k * h * .33, Z, atan2(nx, nz), 1.5 + q]); if (q < .5 && vn(x, 2) > .35) { const d = 1.6 + vn(z, x) * 2.6; bush.push([x + nx * d, W.h(x + nx * d, z + nz * d) - .05, z + nz * d, x * 7, .8 + .7 * vn(x * 2, 1)]); } });
  for (const [x, h] of YEWS) { const z = kerb(x) + 1.9, y = W.h(x, z); for (let k = 0; k < 5; k++) { if (!k) { bush.push([x, y - .05, z, x, h * .27], [x, y - .05, z, x + 2, h * .27]); continue; } const q = h * (.235 - .036 * k) / .31; ball.push([x, y + .12 + h * (.17 + .185 * k) - .72 * q, z, k * 2 + x, q]); }; }
  green.put(n, 'ivy', ivy); green.put(n, 'boxball', ball); green.put(n, 'bush', bush);
}
export function build(ctx) {
  const { group, tex, solids, place } = ctx, mat = stone(tex); watch(group);
  { const g = new Geo(); for (const R of RUNS) run(g, R, false); for (const H of HOUSES) house(g, H, false); tower(g, false); beds(g); for (const [x, h] of YEWS) yew(g, x, kerb(x) + 1.9, h, false); const far = g.mesh(mat); group.add(far);
    for (const R of RUNS) for (let i = 1; i < R.p.length; i++) { const a = R.p[i - 1], b = R.p[i], w = WAY.find(q => q[0] > a[0] && q[0] < b[0]); if (!w) fence(solids, [a, b], .7); else { const L = hypot(b[0] - a[0], b[1] - a[1]), at = d => { const f = (w[0] - a[0]) / (b[0] - a[0]) + d / L; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }; fence(solids, [a, at(-2)], .7); fence(solids, [at(2), b], .7); } }
    for (const H of HOUSES) fence(solids, [...H.o, H.o[0]], .3); solids.push([TOWER[0], TOWER[1], TOWER[2] + .4]); for (const P of BEDS) fence(solids, [...P, P[0]], .3); fence(solids, [...STUB, STUB[0]], .4); for (const [x, h] of YEWS) solids.push([x, kerb(x) + 1.9, h * .2]);
    early('rubble', () => { sheet('uRub', 'tex/lm-nari-d.webp', true); sheet('uRubN', 'tex/lm-nari-n.webp', false); });
    piece({ kind: 'rubble', x: 255, z: -305, y: W.h(255, -305), r: 90, see: 260, group, far, make: n => wallNear(n, ctx, mat) }); place('citywall', 262, -318, W.h(262, -318)); }
  { const g = new Geo(); silos(g, false); const far = g.mesh(mat), c = sp(92, 0); group.add(far); fence(solids, [sp(3, 0), sp(181, 0)], 8.2);
    piece({ x: c[0], z: c[1], y: W.h(...c) + 10, r: 90, see: 300, group, far, make: function* (n) { const g = new Geo(); silos(g, true); yield; n.add(g.mesh(mat)); const green = ctx.group.parent?.userData.green; if (!green) return; const L = []; for (let s = 0; s < 184; s += 2.3) for (const t of [10, 12.5]) { const [x, z] = sp(s + vn(s, t) * 2, t + vn(t, s) * 2); if (vn(s * .2, t) > .3) L.push([x, W.h(x, z) - .1, z, s * 5, 2.2 + 2.4 * vn(s, 3)]); } green.put(n, 'bush', L); } }); place('silos', ...c, W.h(...c)); }
}
export const update = () => { };          // narikala.js runs the workshop's near parts
export const lab = o => bench({ build }, o, o.p.silo ? [5080, 1190, 5310, 1330] : [150, -350, 380, -270]);
