// Chavchavadze Avenue from Barnabishvili's corner to Vake Park: the tall houses the map only gives as boxes, and what stands before them.
// The Axis Towers themselves stand in iveria.js. Here: the pair of towers with one leaning roof at no. 37, Hilton Garden Inn and its twin, Hausart Plaza, no. 50b, the dark office at Kipshidze Street,
// the long house of the Enguri builders and the slab of no. 39a with their loggias, and the old stone house no. 33d. Plans and storeys: OpenStreetMap (ODbL). Looks: own reading of street photographs of 2017 to 2019,
// when several of them were still shells; what is guessed stands in notes/w8-chav2.md.
import * as T from '../../lib/three.module.js';
import { W } from '../world.js';
import { shared } from '../sky.js';
import { S, GL, Place, ccw } from './iveria.js';
import { cleared, trees, free, inHouse } from './stadium.js';
import { wall as stopWall } from '../solids.js';

const { hypot, sin, cos, PI, max, min, floor, round, sign } = Math, mix = (a, b, t) => a + (b - a) * t, hash = n => { const q = sin(n * 127.1) * 43758.5453; return q - floor(q); };

// A side runs from p to q, left to right for somebody outside; u along it, y up, k metres in front
const side = (p, q) => { const L = hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L; return { L, P: (u, y, k = 0) => [p[0] + dx * u - dz * k, y, p[1] + dz * u + dx * k] }; };
const sides = O => { O = ccw(O); return O.map((p, i) => side(p, O[(i + 1) % O.length])); };
const face = (s, F, u0, u1, y0, y1, k = 0) => s.quad(F.P(u0, y0, k), F.P(u1, y0, k), F.P(u1, y1, k), F.P(u0, y1, k), [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
const slab = (s, F, u0, u1, y0, y1, k, w = 'tblr') => { face(s, F, u0, u1, y0, y1, k); const P = F.P; if (w.includes('t')) s.quad(P(u0, y1, k), P(u1, y1, k), P(u1, y1), P(u0, y1)); if (w.includes('b')) s.quad(P(u0, y0), P(u1, y0), P(u1, y0, k), P(u0, y0, k), 0, [.5, .5, .8, .8]); if (w.includes('l')) s.quad(P(u0, y0), P(u0, y0, k), P(u0, y1, k), P(u0, y1)); if (w.includes('r')) s.quad(P(u1, y0, k), P(u1, y0), P(u1, y1), P(u1, y1, k)); };
const FELT = S(0x5b5d5e, 14, .9), shrink = (O, f) => { const c = [0, 1].map(i => O.reduce((a, p) => a + p[i], 0) / O.length); return O.map(p => [mix(c[0], p[0], f), mix(c[1], p[1], f)]); };
const roof = (s, O, y, near, wall) => { s.mat(FELT).lid(O, y); if (near) { s.mat(S(0x9a9d9e, -5, .5, .3)); const c = shrink(O, 0)[0]; for (let i = 0; i < 6; i++) { const x = c[0] + (hash(i + c[0]) - .5) * 9, z = c[1] + (hash(i * 7 + c[1]) - .5) * 7; s.box(x - 1, y, z - .7, x + 1, y + 1.1 + hash(i) * .6, z + .7, 'd'); } } if (wall) { s.mat(wall).ring(shrink(O, .4), y, y + 3, false); s.mat(FELT).lid(shrink(O, .4), y + 3); } };

/* A house of bands and piers over glass: o = { fh storey, bw bay, sp parapet, col, pier, k how far the bands stand out, kp the piers, tint, foot height of the glazed foot, footK } */
function* frame(s, g, O, y0, n, o, near) {
  const y1 = y0 + n * o.fh, w = S(o.col, o.lay ?? 2, .7), pw = S(o.pier ?? o.col, o.lay ?? 2, .7), LL = sides(O);
  for (const [i, F] of LL.entries()) {
    if (F.L < .3) continue; const blind = o.blind?.(F, i), b = max(1, round(F.L / o.bw)), t = F.L / b;
    if (blind) { s.mat(S(o.gable ?? o.col, o.glay ?? 2, .8)); face(s, F, 0, F.L, y0, y1 + .9); if (near && blind === 2) for (let f = 0; f < n; f++) { g.mat(GL(0xd8d8d2, 1.3, 1.5, 0, 3, 0x56666e, hash(f + i))); const u = F.L * .5 - .65; g.quad(F.P(u, y0 + f * o.fh + 1, .05), F.P(u + 1.3, y0 + f * o.fh + 1, .05), F.P(u + 1.3, y0 + f * o.fh + 2.5, .05), F.P(u, y0 + f * o.fh + 2.5, .05), [[0, 0], [1.3, 0], [1.3, 1.5], [0, 1.5]]); } continue; }
    if (!near) { g.mat(GL(o.col, t, o.fh, o.sp, 0, o.tint, hash(i + O[0][0]))); face(g, F, 0, F.L, y0, y1); if (o.kp > .5) { s.mat(pw); for (let q = 0; q <= b; q += 2) { const u = min(F.L - .2, max(.2, q * t)); slab(s, F, u - .2, u + .2, y0, y1, o.kp, 'lr'); } } s.mat(w); face(s, F, 0, F.L, y1, y1 + .9); continue; }
    g.mat(GL(o.mull ?? 0x3a3f42, t / 2, o.fh, 0, 0, o.tint, hash(i + O[0][0]))); face(g, F, 0, F.L, y0, y1); 
    for (let f = 0; f < n; f++) { const y = y0 + f * o.fh; if (o.mixed) { for (let q = 0; q < b; q++) { const h = hash(f * 31 + q * 7 + i * 3), c = h < .16 ? 3 : 0; s.mat(c ? S([0xdfe3e2, 0x8f9a9d, 0xb8a184][floor(h * 18)], 5, .5) : S(o.mixed[(q + o.shift * f) % o.mixed.length], o.lay ?? 2, .8)); slab(s, F, q * t, (q + 1) * t, y - .12, y + o.sp, o.k, 'tb'); if (h > .1 && h < .42) { g.mat(GL(0xe4e4df, t / 3, o.fh - o.sp, 0, 0, 0x5c6b70, h)); face(g, F, q * t + .1, (q + 1) * t - .1, y + o.sp, y + o.fh - .12, o.k - .12); } } } else { s.mat(w); slab(s, F, 0, F.L, y - .12, y + o.sp, o.k, 'tb'); } }
    s.mat(pw); for (let q = 0; q <= b; q++) { const u = min(F.L - o.pt / 2, max(o.pt / 2, q * t)); if (o.zig && q % 2) continue; slab(s, F, u - o.pt / 2, u + o.pt / 2, y0, y1, o.kp, 'lr'); }
    if (o.zig) for (let f = 0; f < n; f++) for (let q = 0; q < b; q++) { const u = q * t, y = y0 + f * o.fh, a = (f + q) % 2 ? [u, u + t] : [u + t, u]; s.quad(F.P(a[0] - .14, y, o.kp), F.P(a[0] + .14, y, o.kp), F.P(a[1] + .14, y + o.fh, o.kp), F.P(a[1] - .14, y + o.fh, o.kp)); }
    s.mat(w); slab(s, F, 0, F.L, y1 - .1, y1 + .9, o.k, 'tb'); yield;
  }
  if (o.foot) for (const [i, F] of LL.entries()) if (F.L > 2) { g.mat(GL(0x2b2f31, 2.2, o.foot, .3, 1, 0x4a5c64, hash(i + 3))); face(g, F, 0, F.L, y0 - o.foot, y0, -.02); if (near) { s.mat(S(o.col, 2, .7)); const m = max(1, round(F.L / 7)); for (let q = 0; q <= m; q++) { const u = min(F.L - .35, max(.35, q * F.L / m)); slab(s, F, u - .35, u + .35, y0 - o.foot, y0, .25, 'lr'); } slab(s, F, 0, F.L, y0 - .9, y0, .3, 'tb'); } }
  s.mat(S(0x8d8a83, 10, .85)); const b0 = y0 - (o.foot || 0); s.ring(O.map(p => p), b0 - 9, b0 + .05, false);
}

// ---------- letters
const ROWS = [['AXIS TOWERS', '#ffffff'], ['PULLMAN', '#ffffff'], ['Hilton Garden Inn', '#ffffff'], ['ჰილტონ გარდენ ინნ', '#ffffff'], ['HAUSART PLAZA', '#f3e7c8'], ['ჰალიკ ბანკი', '#ffffff'], ['ქართუ ბანკი', '#ffd9a0'], ['CARTU BANK', '#ffd9a0']]; let sheet = null; const WIDE = [];
function type() {
  if (sheet) return sheet; const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const draw = () => { g.clearRect(0, 0, 1024, 512); g.textBaseline = 'middle'; ROWS.forEach(([s, col], i) => { g.fillStyle = col; g.globalAlpha = .012; g.fillRect(0, i * 64, 1024, 64); g.globalAlpha = 1; g.font = '700 46px "Borbali Sans","Noto Sans Georgian","DejaVu Sans",sans-serif'; const w = g.measureText(s).width || 400; WIDE[i] ||= min(1000, w); g.save(); g.translate(8, i * 64 + 33); g.scale(WIDE[i] / w, 1); g.fillText(s, 0, 0); g.restore(); }); t.needsUpdate = true; };
  draw(); document.fonts?.ready?.then?.(draw); return sheet = new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0, alphaTest: .35, roughness: .5 });
}
// L: [row, side, middle u, foot y, height of the letters, k]
function letters(L) {
  const m = type(), P = [], N = [], U = [], I = []; for (const [i, F, u, y, h, k] of L) { const w = WIDE[i] / 46 * h, b = P.length / 3, a = F.P(0, 0, 0), n = F.P(0, 0, 1), q = h * .195; for (const [x, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(...F.P(u + (x - .5) * w, y + (v ? h + q : -q), k)); N.push(n[0] - a[0], 0, n[2] - a[2]); U.push((8 + x * WIDE[i]) / 1024, 1 - (i * 64 + (v ? 1 : 63)) / 512); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return new T.Mesh(g, m);
}

const rel = (o, L) => L.map(p => [p[0] - o.x, p[1] - o.z]);

// ---------- no. 37, over the shops: two slim towers back to back under steep roofs that fall away from the core between them
const LT = { x: -3653, y: 0, z: -2050 }, LA = rel(LT, [[-3632.5, -2032.9], [-3653.3, -2038], [-3649.2, -2057.4], [-3627.7, -2052.9]]), LB = rel(LT, [[-3657.8, -2044.9], [-3678.8, -2049.8], [-3674.6, -2069.1], [-3653.7, -2063.1]]), LC = rel(LT, [[-3653.3, -2038.6], [-3656.3, -2039.3], [-3655.2, -2044.3], [-3657.8, -2044.9], [-3653.7, -2063.1], [-3650.6, -2062.4], [-3649.3, -2056.3]]);
function* lean(s, g, near) {
  const o = { fh: 3.3, bw: 4.2, sp: 1.05, col: 0xe3e0d8, k: .5, kp: .62, pt: .4, tint: 0x51646c }, y0 = 6.4;
  for (const [O, n, hi] of [[LA, 16, 0], [LB, 13, 1]]) {
    yield* frame(s, g, O, y0, n, o, near); const y1 = y0 + n * 3.3 + .9, r = hi ? 15 : 18;
    // p0 p1 p2 p3: high along the side that touches the core
    const h = hi ? [r, 0, 0, r] : [0, r, r, 0], V = O.map((p, i) => [p[0], y1 + h[i], p[1]]), B = O.map(p => [p[0], y1, p[1]]); const up = (V[1][2] - V[0][2]) * (V[2][0] - V[0][0]) - (V[1][0] - V[0][0]) * (V[2][2] - V[0][2]) > 0; s.mat(S(0x7d8285, -5, .45, .35)); up ? s.quad(V[0], V[1], V[2], V[3]) : s.quad(V[3], V[2], V[1], V[0]);
    for (const [a, b] of up ? [[0, 1], [1, 2], [2, 3], [3, 0]] : [[1, 0], [2, 1], [3, 2], [0, 3]]) { if (!h[a] && !h[b]) continue; const tall = h[a] && h[b]; s.mat(S(0xe3e0d8, 2, .7)); if (tall) s.quad(B[a], B[b], V[b], V[a]); else if (h[a]) s.quad(B[a], B[b], V[a], V[a]); else s.quad(B[a], B[b], V[b], V[b]); }
    if (near) { g.mat(GL(0x5c6568, 1.2, 1.6, 0, 3, 0x6d8792, .4)); const at = (u, v) => { const e = [0, 1, 2].map(i => mix(mix(V[0][i], V[1][i], u), mix(V[3][i], V[2][i], u), v)); return [e[0], e[1] + .12, e[2]]; }; for (let i = 0; i < 4; i++) for (let q = 0; q < 3; q++) { const u = .12 + i * .2, v = .14 + q * .27; g.quad(at(u, v), at(u + .1, v), at(u + .1, v + .1), at(u, v + .1), [[0, 0], [1.2, 0], [1.2, 1.6], [0, 1.6]]); } } yield;
  }
  s.mat(S(0xb9b4a8, 2, .75)).ring(LC, y0 - 2, 77, false); s.mat(FELT).lid(LC, 77);
}

// ---------- Hilton Garden Inn and its twin: bowed fronts of dark glass behind close white uprights, blind pale gables with a cut corner
const HI = { x: -3610, y: 0, z: -1930 }, HA = rel(HI, [[-3659.4, -1941.7], [-3661.1, -1932.3], [-3658.4, -1928.3], [-3621, -1920.6], [-3616.5, -1923.6], [-3614.5, -1934.9], [-3618, -1939.6], [-3638.5, -1944.6], [-3653.5, -1947.5]]), HB = rel(HI, [[-3603.4, -1917.2], [-3564.7, -1909.4], [-3561.3, -1911.5], [-3559, -1922.9], [-3562.6, -1926.9], [-3579, -1931.2], [-3595.4, -1933.5], [-3600.4, -1931.6]]);
function* hilton(s, g, near) {
  const blind = F => F.L < 13;
  yield* frame(s, g, HA, 6.6, 18, { fh: 3.4, bw: 1.9, sp: .7, col: 0xe6e5e0, pier: 0xf0efeb, k: .18, kp: .55, pt: .26, tint: 0x3d5360, foot: 6.6, blind, gable: 0xd9d7d0, glay: -3, lay: -1 }, near);
  yield* frame(s, g, HB, 6.6, 14, { fh: 3.4, bw: 3.8, sp: 1.15, col: 0xcdc6b8, pier: 0xb7a88f, k: .3, kp: .5, pt: .5, tint: 0x4a5c62, foot: 6.6, blind, gable: 0xc9c2b4, glay: -3, lay: -1 }, near);
  roof(s, HA, 6.6 + 61.2, near, S(0xd9d7d0, -3, .6)); roof(s, HB, 6.6 + 47.6, near, S(0xc9c2b4, -3, .6));
}

// ---------- Hausart Plaza: a white frame in three steps over a tall glazed foot
const HP = { x: -3434, y: 0, z: -1882 }, HO = rel(HP, [[-3404.5, -1893.1], [-3456.9, -1903.1], [-3463.2, -1870.2], [-3410.8, -1860.2]]);
const strip = (O, a, b, c = 0, d = 1) => { const at = (u, v) => [0, 1].map(i => mix(mix(O[0][i], O[1][i], u), mix(O[3][i], O[2][i], u), v)); return [at(a, c), at(b, c), at(b, d), at(a, d)]; };
function* hausart(s, g, near) {
  const o = { fh: 3.45, bw: 4.4, sp: .5, col: 0xe8e7e2, pier: 0xe8e7e2, k: .9, kp: .95, pt: .45, tint: 0x4b5f69, lay: -1 };
  yield* frame(s, g, HO, 8.6, 3, { ...o, foot: 8.6, sp: .35, tint: 0x3f525b }, near); s.mat(FELT).lid(HO, 8.6 + 10.4);
  for (const [a, b, n, p] of [[.02, .3, 15, .06], [.3, .72, 20, 0], [.72, .98, 17, .06]]) { const O = strip(HO, a, b, p, 1 - p); yield* frame(s, g, O, 19.4, n, { ...o, sp: p ? .95 : .5 }, near); roof(s, O, 19.4 + n * 3.45, near, p ? null : S(0xe0dfda, -3, .6)); }
}

// ---------- no. 50b: pale slanting louvres before ten storeys of glass, shops below
const FB = { x: -3148, y: 0, z: -1836 }, FO = rel(FB, [[-3121, -1849.6], [-3133.8, -1851.4], [-3133.8, -1845.8], [-3173.5, -1851.4], [-3175.6, -1836.6], [-3131.4, -1830.3], [-3133.9, -1813.4], [-3122.5, -1811.8], [-3117.2, -1848.7]]);
function* fifty(s, g, near) { yield* frame(s, g, FO, 5, 8, { fh: 3.3, bw: 2.6, sp: .55, col: 0xe2dfd6, k: .35, kp: .8, pt: .22, tint: 0x4c5b60, foot: 5, zig: 1, lay: -1 }, near); roof(s, FO, 5 + 26.4, near, null); }

// ---------- the dark office at the corner of Kipshidze Street
const KC = { x: -3846, y: 0, z: -2066 }, KO = rel(KC, [[-3860.8, -2046.3], [-3861.5, -2040.8], [-3855.4, -2043.3], [-3845.6, -2041.5], [-3844.2, -2049.8], [-3847.1, -2053.5], [-3845.9, -2062.8], [-3843.5, -2067.6], [-3840.3, -2071], [-3828.8, -2079.6], [-3830.4, -2081.9], [-3827.8, -2088.6], [-3857.1, -2093.5], [-3858.9, -2079.4], [-3860.9, -2065.1], [-3863.4, -2047.8]]);
function* corner(s, g, near) { yield* frame(s, g, KO, 4.6, 16, { fh: 3.6, bw: 3.6, sp: .9, col: 0x33373a, k: .12, kp: .2, pt: .16, tint: 0x3a4a52, foot: 4.6, lay: -3 }, near); roof(s, KO, 4.6 + 57.6, near, S(0x3b3f42, -3, .6)); }

// ---------- two Soviet slabs: twelve storeys of loggias in brick red and cream (the house of the Enguri builders), fifteen of deep concrete loggias between blind gables (39a, Cartu Bank)
const EN = { x: -3936, y: 0, z: -2077 }, EO = rel(EN, [[-3880, -2055.7], [-3876.4, -2071.9], [-3993.2, -2098], [-3996.9, -2081.8]]), CA = { x: -4045, y: 0, z: -2088 }, CO = rel(CA, [[-4029.6, -2073.1], [-4023.7, -2088.3], [-4061, -2102.9], [-4067, -2087.7]]);
function* enguri(s, g, near) { yield* frame(s, g, EO, 3.4, 11, { fh: 3, bw: 5.8, sp: 1.05, col: 0xd6c3a2, pier: 0xcdb894, k: 1.15, kp: 1.2, pt: .24, tint: 0x46525a, foot: 3.4, mull: 0xd2cfc6, mixed: [0xb9745c, 0xd9c8a8, 0xb9745c], shift: 0, blind: F => F.L < 30 && 2, gable: 0xc8a48c, glay: 1 }, near); roof(s, EO, 3.4 + 33, near, null); if (near) for (const u of [.16, .39, .62, .85]) { const O = strip(ccwO(EO), u - .025, u + .025, .25, .75); s.mat(S(0xb98a72, 1, .85)).ring(O, 36.4, 39.2, false); s.mat(FELT).lid(O, 39.2); } }
const ccwO = O => O; 
function* cartu(s, g, near) { yield* frame(s, g, CO, 4.2, 14, { fh: 3, bw: 3.3, sp: 1, col: 0xc6c4ba, pier: 0xb9b6aa, k: 1.1, kp: 1.35, pt: .22, tint: 0x3f4a50, foot: 4.2, mull: 0xd2cfc6, blind: F => F.L < 20 && 1, gable: 0xbba982, glay: 2 }, near); roof(s, CO, 4.2 + 42, near, S(0xb9b6aa, 2, .8)); }

// ---------- no. 33d: one storey of ochre stone, round-headed windows in raised frames, corner blocks, a heavy cornice, tiled roof
const ST = { x: -3207, y: 0, z: -1906 }, SO = rel(ST, [[-3198, -1913.6], [-3223.4, -1917.3], [-3225.9, -1899.9], [-3188.8, -1894.5], [-3188.2, -1899], [-3193.5, -1899.7], [-3193.1, -1902.5], [-3199.5, -1903.4]]);
function* stonehouse(s, g, near) {
  const wall = S(0xc6a873, 3, .85), trim = S(0xd8c294, 3, .8), H = 5.4; for (const [i, F] of sides(SO).entries()) {
    s.mat(S(0x9a8a6e, 11, .9)); face(s, F, 0, F.L, -6, .9, .1); s.quad(F.P(0, .9, .1), F.P(F.L, .9, .1), F.P(F.L, .9), F.P(0, .9)); s.mat(wall); face(s, F, 0, F.L, .9, H); s.mat(trim); slab(s, F, -.35, F.L + .35, H - .1, H + .28, .5, 'tblr'); slab(s, F, -.2, F.L + .2, H - .5, H - .1, .25, 'blr'); slab(s, F, 0, F.L, 1.15, 1.35, .1, 'tb');
    if (near) for (let u = .3; u < F.L - .2; u += .62) slab(s, F, u, u + .28, H - .84, H - .5, .2, 'blr');
    for (const u of [0, F.L]) for (let y = .9, q = 0; y < H - .6; y += .44, q++) { const w = q % 2 ? .72 : .5; slab(s, F, u ? u - w : 0, u ? u : w, y, y + .4, .09); }
    if (F.L < 5) continue; const n = max(1, floor(F.L / 3.1)), t = F.L / n; for (let q = 0; q < n; q++) {
      const c = (q + .5) * t, door = i === 2 && q === n >> 1, w = .62, y0 = door ? .05 : 1.75, y1 = 3.45, m = near ? 10 : 5, A = r => Array.from({ length: m + 1 }, (_, e) => [c - cos(e / m * PI) * r, y1 + sin(e / m * PI) * r]);
      g.mat(GL(0x4a3a2a, w, 1.7, 0, 3, door ? 0x3a2f28 : 0x54636a, hash(q + i * 9))); const uv = (u, y) => [u - c + w, y - y0]; g.quad(F.P(c - w, y0, .03), F.P(c + w, y0, .03), F.P(c + w, y1, .03), F.P(c - w, y1, .03), [uv(c - w, y0), uv(c + w, y0), uv(c + w, y1), uv(c - w, y1)]); const a = A(w), b = A(w + .3); for (let e = 0; e < m; e++) { g.quad(F.P(c, y1, .03), F.P(a[e + 1][0], a[e + 1][1], .03), F.P(a[e][0], a[e][1], .03), F.P(c, y1, .03), [uv(c, y1), uv(...a[e + 1]), uv(...a[e]), uv(c, y1)]); }
      s.mat(trim); for (let e = 0; e < m; e++) { const [p, r, x, z] = [a[e], a[e + 1], b[e + 1], b[e]]; s.quad(F.P(...p, .16), F.P(...r, .16), F.P(...x, .16), F.P(...z, .16)).quad(F.P(...r, .16), F.P(...p, .16), F.P(...p, 0), F.P(...r, 0), 0, [.8, .8, .5, .5]).quad(F.P(...z, .16), F.P(...x, .16), F.P(...x, 0), F.P(...z, 0)); }
      for (const e of [-1, 1]) slab(s, F, c + (e < 0 ? -w - .3 : w), c + (e < 0 ? -w : w + .3), y0, y1, .16, 'lr'); slab(s, F, c - w - .42, c + w + .42, y0 - .2, y0, .26); slab(s, F, c - .16, c + .16, y1 + w - .02, y1 + w + .46, .24);
    } yield;
  }
  // hipped roof over the long part, a low one over the wing
  const hip = (O, y, h, e) => { const c = [0, 1].map(i => O.reduce((a, p) => a + p[i], 0) / 4), Q = O.map(p => { const l = hypot(p[0] - c[0], p[1] - c[1]); return [p[0] + (p[0] - c[0]) / l * e, y, p[1] + (p[1] - c[1]) / l * e]; }), L = hypot(Q[1][0] - Q[0][0], Q[1][2] - Q[0][2]), D = hypot(Q[2][0] - Q[1][0], Q[2][2] - Q[1][2]), k = min(.49, D / 2 / L), M = (a, b, t) => [0, 1, 2].map(i => mix(a[i], b[i], t)), m0 = M(Q[0], Q[3], .5), m1 = M(Q[1], Q[2], .5), r0 = M(m0, m1, k), r1 = M(m0, m1, 1 - k); r0[1] = r1[1] = y + h; s.mat(S(0xa65a3e, 4, .8)); s.quad(Q[0], Q[1], r1, r0).quad(Q[2], Q[3], r0, r1).quad(Q[1], Q[2], r1, r1).quad(Q[3], Q[0], r0, r0); };
  hip(rel(ST, [[-3198, -1913.6], [-3223.4, -1917.3], [-3225.9, -1899.9], [-3200.2, -1896.2]]), H + .3, 3.3, .7); s.mat(FELT).lid(rel(ST, [[-3200.2, -1896.2], [-3199.5, -1903.4], [-3193.1, -1902.5], [-3193.5, -1899.7], [-3188.2, -1899], [-3188.8, -1894.5]]), H + .3);
}

const ALL = [
  { id: 'chav37', o: LT, f: lean, O: null, r: 32 },
  { id: 'hiltongarden', o: HI, f: hilton, O: [HA, HB], r: 55, signs: () => { const A = sides(HA), q = A.reduce((b, F, i) => F.L > 12 && F.P(0, 0, 1)[2] - F.P(0, 0, 0)[2] < -.8 && F.L > (b?.L || 0) ? F : b, null); return q ? [[2, q, q.L / 2, 5.2, 1.1, .5], [3, q, q.L / 2, 3.9, .7, .5]] : []; } },
  { id: 'hausart', o: HP, f: hausart, O: [HO], r: 34, signs: () => { const F = sides(HO).reduce((b, F) => F.P(0, 0, 1)[2] - F.P(0, 0, 0)[2] < b[1] ? [F, F.P(0, 0, 1)[2] - F.P(0, 0, 0)[2]] : b, [null, 0])[0]; return [[4, F, 14, 7.75, .7, .45], [5, F, 38, 4.2, .75, .45]]; } },
  { id: 'chav50b', o: FB, f: fifty, O: [FO], r: 32 }, { id: 'chavcorner', o: KC, f: corner, O: [KO], r: 30 }, { id: 'enguri', o: EN, f: enguri, O: [EO], r: 62 },
  { id: 'cartu', o: CA, f: cartu, O: [CO], r: 24, signs: () => { const F = sides(CO).reduce((b, F) => F.P(0, 0, 1)[2] - F.P(0, 0, 0)[2] > b[1] && F.L > 20 ? [F, F.P(0, 0, 1)[2] - F.P(0, 0, 0)[2]] : b, [null, -9])[0]; return [[6, F, 9, 3.3, .7, .5], [7, F, 28, 3.3, .7, .5]]; } },
  { id: 'stonehouse', o: ST, f: stonehouse, O: [SO], r: 22 }];

export const ids = ALL.map(q => q.id);
const OWN = [[-3640.7, -2045], [-3666.2, -2057], [-3654, -2051]];
let gone = []; const C0 = [HA, HB, HO, FO, KO, EO, CO, SO].map((O, i) => { const o = [HI, HI, HP, FB, KC, EN, CA, ST][i]; return O.map(p => [p[0] + o.x, p[1] + o.z]); });
const ina = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const mid = O => O.reduce((a, p) => [a[0] + p[0] / O.length, a[1] + p[1] / O.length], [0, 0]);
// the generated boxes go by what they cover, not by a radius: the low houses round the towers stay
function mine() { const B = W.b; for (let b = 0; b < B.n; b++) { const x = B.x[b], z = B.z[b]; if (x > -3100 || x < -4100 || z > -1800 || z < -2120 || B.kind[b] === 8) continue; const O = W.outline(b), m = mid(O), tall = B.h[b] > 45 && OWN.some(p => hypot(p[0] - m[0], p[1] - m[1]) < 5); if (tall || C0.some(P => hypot(mid(P)[0] - m[0], mid(P)[1] - m[1]) < 6 && ina(P, ...m))) { B.kind[b] = 8; gone.push(b); } } }
// cedars and pines behind the fence of the north side, before the embassy, no. 37 and the church; planes stay at the kerb
const NORTH = [[-3372, -1950], [-3363, -1945], [-3355, -1948], [-3347, -1943], [-3338, -1941], [-3331, -1938], [-3436, -1957], [-3445, -1959], [-3455, -1964], [-3466, -1966], [-3476, -1970], [-3412, -1954], [-3500, -1976], [-3512, -1981], [-3524, -1984], [-3560, -1984], [-3570, -1984], [-3581, -1985], [-3614, -1991], [-3284, -1922], [-3292, -1925], [-3300, -1929], [-3246, -1902], [-3238, -1901]];
export const clear = cleared([], () => { mine(); const near = (x, z) => { const t = W.t, i = floor((z - W.Z0) / 200) * W.TX + floor((x - W.X0) / 200); for (let k = W.tFirst[i]; k < W.tFirst[i + 1]; k++) if (hypot(t.x[k] - x, t.z[k] - z) < 3.6) return true; return false; }; trees(NORTH.filter(p => free(...p, 1.2) && !inHouse(...p) && !near(...p)).map((p, i) => [...p, [43, 44, 75, 43, 45][i % 5]])); });
export const count = () => gone;

export function build(ctx) {
  const { group, tex, solids, place } = ctx;
  for (const q of ALL) {
    const O = (q.O || []).flat(), H = O.length ? O.map(p => W.h(p[0] + q.o.x, p[1] + q.o.z)) : [W.h(q.o.x, q.o.z)]; H.sort((a, b) => a - b); q.o.y = O.length ? H[floor(H.length * .6)] : H[0];
    const P = q.P = new Place(tex, (s, g) => q.f(s, g, false), (s, g) => q.f(s, g, true), q.r, 190); P.far.traverse(e => { e.castShadow = false; }); P.position.set(q.o.x, q.o.y, q.o.z); group.add(P); P.updateMatrixWorld(true);
    const L = q.signs ? (type(), q.signs()) : []; if (L.length) { const m = letters(L); P.add(m); }
    place(q.id, q.o.x, q.o.z, q.o.y); for (const R of q.O || []) R.forEach((p, i) => { const r = R[(i + 1) % R.length]; stopWall(solids, [p[0] + q.o.x, p[1] + q.o.z], [r[0] + q.o.x, r[1] + q.o.z], .35); });
  }
}
export function update() { if (sheet) sheet.emissiveIntensity = shared.uNight.value * .85; }
// { "what": id, "far": true }
export async function lab({ scene, tex }) { if (!W.h) W.h = () => 0; const made = {}; return (t, o) => { const w = o.what || 'chav37', k = w + (o.far ? 1 : 0), q = ALL.find(a => a.id === w); if (!made[k]) { const P = made[k] = new Place(tex, (s, g) => q.f(s, g, false), (s, g) => q.f(s, g, true), q.r, o.far ? -1e5 : 900); if (q.signs) { type(); const L = q.signs(); if (L.length) P.add(letters(L)); } scene.add(P); } for (const e in made) made[e].visible = e === k; update(); }; }
