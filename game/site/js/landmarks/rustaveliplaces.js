// Rustaveli Avenue's missing houses and its street: the House of Communications (no. 12), the National Gallery, the shopping house Galleria, the ribbed office house on
// Rose Square, the hoarding of no. 30; walled beds along the kerb, cast-iron railings, benches, book stalls before the palace garden, little bronze figures, flags.
// Outlines: OpenStreetMap. Looks: street photographs of 2017 (360°) and 2023-2024. Built with the workshop of narikala.js.
import { W, along, tileOf } from '../world.js';
import { Geo, S, FILL, stone, piece, watch, fence, vn, bench } from './narikala.js';

export const ids = ['rustaveliplaces'];
const { PI, cos, sin, hypot, atan2, max, min, abs, round, floor } = Math, LL = (x, z) => [x / (111320 * cos(41.6934 * PI / 180)) + 44.8015, 41.6934 - z / 111060];
const COMM = [[-282, -540.9], [-311.6, -594.2], [-326.9, -585.8], [-299.5, -531.3]];                     // no. 12: front first, then the rear corners
const GAL = [[-246.3, -570.3], [-235.6, -549.3], [-238.8, -547.7], [-231.7, -533.8], [-228.4, -535.5], [-217.6, -514.3], [-207.8, -519.3], [-210.5, -524.6], [-200.9, -529.5], [-211.1, -549.4], [-206, -551.9], [-214.3, -568.1], [-219.2, -565.6], [-223.9, -574.8], [-233.4, -569.9], [-236.3, -575.4]];
const MALL = [[-159.4, -44.5], [-146, -52.2], [-147.5, -54.9], [-111, -74.7], [-108.7, -71.1], [-70.5, -90.1], [-97, -140.8], [-124.7, -195.8], [-128.3, -193.8], [-133.7, -204.2], [-157.4, -190.9], [-157.9, -192.1], [-179, -181.3], [-172.1, -167.9], [-173.6, -166.9], [-162.9, -144.9], [-200.6, -125.2], [-189.7, -106.4], [-192.6, -105], [-171.3, -63.5], [-169.5, -64.5]];
const RIB = [[-595.9, -1050.6], [-649.6, -1108.7], [-690.3, -1071.3], [-636.6, -1013.1]];
const HYATT = [[-517.3, -867], [-539.9, -892.3]];
const GONE = [[-221.4, -547.7], [-145.6, -125], [-643.1, -1060.9]];
export const clear = GONE.map(([x, z]) => [...LL(x, z), 1.5]);

// ---------- small tools ----------
// Stand before a wall from a to b (as walked with the house on the left): local x runs along it, z looks out. Returns its length.
const face = (g, a, b, y, out = 0) => { const l = hypot(b[0] - a[0], b[1] - a[1]), yaw = atan2(-(b[1] - a[1]), b[0] - a[0]); g.at((a[0] + b[0]) / 2 + sin(yaw) * out, y, (a[1] + b[1]) / 2 + cos(yaw) * out, yaw); return l; };
const area = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; };
const turned = P => area(P) < 0 ? P : [...P].reverse();     // so that face() looks outwards
const rect = (g, x0, y0, x1, y1, z, s = 1) => g.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], s);
// The cheeks of an opening, seen from outside
const cheek = (g, O, d) => { for (let i = 0; i < O.length; i++) { const a = O[i], b = O[(i + 1) % O.length]; g.poly([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], -d], [a[0], a[1], -d]], [.85, .85, .5, .5]); } };
const levels = P => { let lo = 1e9, hi = -1e9; for (const p of P) { const y = W.h(p[0], p[1]); lo = min(lo, y); hi = max(hi, y); } return [lo, hi]; };
function cap(g, P, y, down) { const V = P.map(p => new V2(p[0], -p[1])), F = Shape.triangulateShape(V, []); for (const f of F) { const t = f.map(i => [P[i][0], y, P[i][1]]), n = (t[1][2] - t[0][2]) * (t[2][0] - t[0][0]) - (t[1][0] - t[0][0]) * (t[2][2] - t[0][2]); g.poly((n > 0) === !down ? t : t.reverse()); } }
import { Vector2 as V2, ShapeUtils as Shape } from '../../lib/three.module.js';
const band = (g, P, y0, y1, out) => { for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = face(g, a, b, 0, 0); g.box(0, y0, out / 2 - .1, l + 2 * out, y1 - y0, out + .2); } };

// ---------- no. 12, the House of Communications: pale stone, ten tall arches over two plain storeys ----------
const PALE = 0xb9b0a1, GRANITE = 0x6a6966;
function comm(g, fine) {
  const P = turned(COMM), [lo, hi] = levels(P), Y = hi - .1, H = 26, down = lo - Y - 1.5, lit = .3;
  const skin = k => g.mat(S.plaster, 0, .28).col(PALE, k ?? 1);
  const win = (x, y, w, h, z = 0) => { g.mat(S.glass, lit).col(0x20282b); rect(g, x - w / 2, y, x + w / 2, y + h, z + .02); g.mat(S.enamel).col(0x3b3632); if (fine) { g.box(x, y, z + .05, .07, h, .07); g.box(x, y + h * .66, z + .05, w, .06, .07); } };
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], L = face(g, a, b, Y), front = L > 55 && P[i][0] + P[(i + 1) % P.length][0] > -600; if (L < 2) continue;
    if (front) {
      const step = 5.45, x0 = L / 2 - 3.6, A = Array.from({ length: 10 }, (_, k) => x0 - k * step - .4), door = A[7], gate = A[0];        // the passage is at the right-hand end, the great portal towards the left
      const holes = []; for (const x of A) holes.push({ x, y: 12.3, w: 3.9, h: 11.6, arch: 'round', d: .75, trim: .34, ex: .1, sill: 0, fill: (g, q, O, d) => { skin(.8); cheek(g, O, d); g.poly(O.map(p => [p[0], p[1], -d])); for (const y of [12.55, 16.3, 19.8]) for (const s of [-1, 1]) win(x + s * .8, y, 1.25, y < 13 ? 2.2 : 2, -d); skin(.95); for (const y of [15.6, 19.1]) g.box(x, y, -d + .14, 3.5, .22, .28); } });
      for (const x of A) { if (x !== door) holes.push({ x, y: 7.9, w: 2.5, h: 2.7, d: .45, trim: .3, ex: .1, sill: 1, fill: (g, q, O, d) => { cheek(g, O, d); win(x, 7.9, 2.5, 2.7, -d); } }); if (x !== door && x !== gate) holes.push({ x, y: 3.5, w: 2.3, h: 2.7, d: .4, fill: (g, q, O, d) => { cheek(g, O, d); win(x - .6, 3.5, 1.1, 2.7, -d); win(x + .6, 3.5, 1.1, 2.7, -d); } }); }
      { const x = -L / 2 + 3.3; holes.push({ x, y: 12.5, w: 2.2, h: 2.8, d: .4, trim: .3, ex: .1, fill: (g, q, O, d) => { cheek(g, O, d); win(x, 12.5, 2.2, 2.8, -d); } }); }
      skin(); if (fine) { g.panel(L, H, holes, { fine: .8 }); } else { rect(g, -L / 2, 0, L / 2, H, 0); for (const q of holes) { if (q.arch) { skin(.62); const n = 8, r = q.w / 2, s = q.y + q.h - r, O = [[q.x - r, q.y], [q.x + r, q.y]]; for (let k = 0; k <= n; k++) O.push([q.x + cos(k / n * PI) * r, s + sin(k / n * PI) * r]); g.poly(O.map(p => [p[0], p[1], .04])); for (const y of [12.55, 16.3, 19.8]) win(q.x, y, 2.8, 2, .05); } else win(q.x, q.y, q.w, q.h, .04); } }
      // granite foot with cellar windows, string course under the balconies
      const foot = (x0, x1) => { g.mat(S.ashlar).col(GRANITE); g.box((x0 + x1) / 2, down, .1, x1 - x0, 2.7 - down, .3); g.mat(S.ashlar).col(GRANITE, 1.2); g.box((x0 + x1) / 2, 2.62, .13, x1 - x0, .16, .4); }; foot(-L / 2, door - 2.6); foot(door + 2.6, gate - 1.7); foot(gate + 1.7, L / 2);
      for (const x of A) if (x !== door && x !== gate) { g.mat(S.glass, .15).col(0x15191a); rect(g, x - .75, .8, x + .75, 1.75, .27); if (fine) { g.mat(S.enamel).col(0x1d1e1f); for (let k = -3; k <= 3; k++) g.box(x + k * .22, .78, .3, .04, 1, .04); } }
      skin(1.04); g.box(0, 11.75, .12, L, .3, .34);
      for (const x of A) { skin(.95); g.box(x, 12.05, .5, 3.6, .2, 1.05); if (fine) { g.box(x - 1.3, 11.55, .35, .28, .5, .7); g.box(x + 1.3, 11.55, .35, .28, .5, .7); } g.mat(S.enamel).col(0x1c1d1e); g.box(x, 13.12, .98, 3.6, .07, .06); if (fine) { for (let k = 0; k <= 20; k++) g.box(x - 1.76 + k * .176, 12.25, .98, .03, .9, .03); for (const s of [-1, 1]) g.box(x + s * 1.77, 13.12, .5, .05, .07, 1); } else rect(g, x - 1.8, 12.25, x + 1.8, 12.75, .98); }
      // portal: stepped dark granite; the passage beside no. 14
      g.mat(S.ashlar).col(0x3f3f40); for (const s of [-1, 1]) g.box(door + s * 2.45, down, .35, 1.5, 7.4 - down, 1); g.box(door, 6.9, .35, 6.4, 1.7, 1); g.box(door, 8.6, .4, 7, .3, 1.25); g.mat(S.wood).col(0x3f2616); g.box(door, down, 0, 3.4, 6.9 - down, .2); if (fine) { g.mat(S.wood).col(0x5a381f); for (const s of [-1, 1]) for (const y of [.3, 2.2, 4.4]) g.box(door + s * .83, y, .14, 1.3, 1.7, .1); }
      g.mat(S.plain).col(0x141312); rect(g, gate - 1.7, down, gate + 1.7, 3.6, .03); g.mat(S.enamel).col(0x232526); g.box(gate, 3.6, .1, 3.4, 3.1, .2);
      if (fine) { const [ox, , oz, c, q] = g.o, yd = W.h(ox + door * c + 1.6 * q, oz - door * q + 1.6 * c) - Y; g.mat(S.ashlar).col(GRANITE, .9); for (let k = 0; k < 2; k++) g.box(door, down, .95 + k * .36, 5, yd + .3 - k * .15 - down, .4); }
    } else {
      skin(.93); rect(g, -L / 2, down, L / 2, H, 0); g.mat(S.ashlar).col(GRANITE); g.box(0, down, .06, L, 2.7 - down, .16); const n = floor(L / 4.4); for (let k = 0; k < n; k++) for (const y of [3.5, 7.9, 12.6, 16.3, 19.8]) { if (b[1] < -585 && a[1] < -585 && y < 14) continue; win((k - (n - 1) / 2) * 4.4, y, 1.7, 2.1, .01); } }
    // cornice with brackets
    g.at(g.o[0], g.o[1], g.o[2], g.o[5]); skin(1.05); g.box(0, H - .5, .1, L + .5, .9, .8); g.box(0, H + .35, .65, L + 1.8, .3, 1.5); if (fine && front) for (let k = 0; k < L / .95; k++) g.box(-L / 2 + .5 + k * .95, H, .65, .34, .36, .95); g.mat(S.tin).col(0x51624f); g.box(0, H + .65, .6, L + 1.9, .1, 1.6);
  }
  g.at(0, 0, 0); g.mat(S.tin).col(0x66645e); cap(g, P, Y + H + .66);
}

// ---------- the National Gallery: one tall windowless storey, coupled pilasters, a portico with a stair ----------
function gallery(g, fine) {
  const P = turned(GAL), [lo, hi] = levels(P), Y = hi + .5, down = lo - Y - 1, STO = 0xa89f8e, skin = k => g.mat(S.ashlar, 0, .5).col(STO, k ?? 1);
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = face(g, a, b, Y), fr = -sin(g.o[5]) * .87 + cos(g.o[5]) * .48 > .8, mid = fr && L < 17 && L > 12, H = mid ? 12.4 : 9.6; if (L < 1) continue;
    skin(); if (!mid) rect(g, -L / 2, down, L / 2, H, 0); g.mat(S.ashlar).col(0x7b756b); if (mid) { g.box(0, down, -.1, L, -down, .2); } else { g.box(0, down, .12, L + .2, 1.5 - down, .3); skin(1.06); g.box(0, 1.5, .14, L + .2, .18, .36); } skin(1.06); g.box(0, H - 1.5, .1, L + .1, .22, .25); g.box(0, H - .55, .25, L + .5, .35, .7); g.box(0, H - .2, .1, L + .2, .9, .4); if (fine) for (let k = 0; k < L / .5; k++) g.box(-L / 2 + .25 + k * .5, H - .78, .3, .22, .2, .34);
    if (mid) { // recessed porch between four columns, high attic, stair
      g.mat(S.plaster, 0, .4).col(0x96897a); rect(g, -L / 2, 0, L / 2, H - 1.5, -2.6); g.mat(S.wood).col(0x4d3220); g.box(0, 0, -2.55, 2.6, 4.6, .2); for (const s of [-1, 1]) { g.mat(S.glass, .4).col(0x223236); g.box(s * 4.6, .6, -2.55, 1.9, 5, .1); }
      skin(.97); g.poly([[-L / 2, 0, 0], [L / 2, 0, 0], [L / 2, 0, -2.6], [-L / 2, 0, -2.6]]); g.poly([[-L / 2, H - 1.5, -2.6], [L / 2, H - 1.5, -2.6], [L / 2, H - 1.5, 0], [-L / 2, H - 1.5, 0]]); rect(g, -L / 2, H - 1.5, L / 2, H, 0); for (const s of [-1, 1]) { g.box(s * (L / 2 - 1.1), 0, -1.2, 2.2, H - 1.5, 2.6); }
      const [ox, oy, oz, , , yw] = g.o; for (const x of [-4.4, -1.75, 1.75, 4.4]) { g.at(ox + x * cos(yw) - .8 * sin(yw), oy, oz - x * sin(yw) - .8 * cos(yw), yw); g.box(0, 0, 0, 1.3, .35, 1.3); g.lathe([[.62, .35], [.66, .5], [.53, .66], [.52, 4], [.45, H - 2.7], [.5, H - 2.62], [.5, H - 2.5], [.72, H - 1.72]], fine ? 20 : 9); g.box(0, H - 1.75, 0, 1.4, .28, 1.4); } g.at(ox, oy, oz, yw);
      const n = 9, r = max(.1, -down - .4) / n; g.mat(S.ashlar).col(0x857f75); for (let k = 0; k < n; k++) g.box(0, down, .17 + k * .36, L - 3 + k * .5, -down - k * r, .38);
    } else { // panels between banded piers
      const n = max(1, round(L / 3.9)), w = L / n; for (let k = 0; k <= n; k++) { const x = -L / 2 + k * w; if (fr || fine) { skin(1.03); g.box(x, 1.68, .12, .95, H - 3.2, .3); if (fine && fr) for (let q = 0; q < 9; q++) g.box(x, 2.1 + q * .66, .2, 1.1, .3, .3); } if (k < n && fr) { skin(.72); rect(g, x + w / 2 - .95, 2.5, x + w / 2 + .95, H - 2.2, .03); if (fine) { skin(1.06); g.box(x + w / 2, 2.3, .1, 2.3, .2, .24); g.box(x + w / 2, H - 2.25, .12, 2.4, .22, .3); for (const s of [-1, 1]) g.box(x + w / 2 + s * 1.02, 2.5, .06, .16, H - 4.7, .14); } } } } }
  g.at(0, 0, 0); g.mat(S.tin).col(0x7b7d78); cap(g, P, Y + 9.9); g.at(-221.5, Y, -547, 2.05); skin(.95); g.box(0, 9.5, 0, 22, 1.4, 12); g.mat(S.glass, .5).col(0x5f7a80); g.box(0, 10.9, 0, 21, 1, 11);
}

// ---------- Galleria Tbilisi: white printed glass in upright strips with narrow dark slots, dark glass above the shops and under the roof ----------
function mall(g, fine) {
  const P = turned(MALL), [lo, hi] = levels(P), Y = lo - .6, R = hi - lo + .6, z1 = R + 5, z2 = R + 7, z3 = R + 21.5, z4 = R + 25; let q = 0;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = face(g, a, b, Y), n = max(1, round(L / (fine ? 1.2 : 4.8))), w = L / n, road = L > 50 && a[0] + b[0] > -230 && a[0] > -130, G = max(W.h(...a), W.h(...b)) - Y;
    g.mat(S.plain).col(0x25282a); rect(g, -L / 2, 0, L / 2, G + .3, 0); g.mat(S.glass, .5).col(0x59605c); rect(g, -L / 2, G + .3, L / 2, z1, -.02); g.mat(S.glass, .35).col(0x15191c); rect(g, -L / 2, z1, L / 2, z2, 0); g.mat(S.glass, .55).col(0x34444b); rect(g, -L / 2, z3, L / 2, z4, -.15);
    for (let k = 0; k < n; k++) { const x = -L / 2 + (k + .5) * w; q++; for (let r = 0; r < 4; r++) { const y0 = z2 + (z3 - z2) * r / 4, y1 = z2 + (z3 - z2) * (r + 1) / 4, v = vn(q * 3.7, r * 5.1 + 2); const slot = fine && vn(q * 7.3 + r * 31, r * 2.7) > .74; if (slot) { g.mat(S.glass, .7).col(0x171c20); rect(g, x - w / 2, y0, x - w / 2 + .42, y1, .02); } { g.mat(S.enamel, 0, .16).col(0xc9d3d3, .86 + .2 * v); rect(g, x - w / 2 + (slot ? .42 : fine ? .02 : 0), y0 + .02, x + w / 2, y1, .06 + .05 * (q % 2)); } } if (fine) { g.mat(S.enamel).col(0x9da6a8); g.box(x - w / 2, z3, 0, .07, z4 - z3, .22); g.mat(S.enamel).col(0x3a3f42); g.box(x - w / 2, z1, .05, .06, z2 - z1, .14); } }
    g.mat(S.enamel).col(0xb9c0c1); g.box(0, z4, 0, L + .3, .4, .7); g.box(0, z2 - .12, .08, L + .2, .24, .4); g.box(0, z1 - .2, .15, L + .2, .3, .5);
    if (road) { const m = round(L / 7.4), t = L / m; for (let k = 0; k < m; k++) { const x = -L / 2 + (k + .5) * t; g.mat(S.enamel, 0, 0).col([0x9a8347, 0x20615f, 0x2b2d30, 0x8a2b2b][(k + i) % 4]); g.box(x, z1 - 1.1, .16, t - .5, .85, .24); for (const s of [-1, 1]) { g.mat(S.enamel).col(0x33383b); g.box(x + s * (t / 2 - .1), G, .1, .3, z1 - G - .2, .4); } if (fine) { for (let j = 0; j < 5; j++) { g.mat(S.enamel).col(0x3a3f42); g.box(x + (j / 4 - .5) * (t - .5), G + .3, .03, .07, z1 - G - 1.4, .1); if (j < 4) { const u = x + ((j + .5) / 4 - .5) * (t - .5), v = vn(k * 3.1 + j, i * 7); g.mat(S.plain, 0, .7).col([0xb59f7c, 0xa89a86, 0xb8ad98][k % 3], .55); rect(g, u - .85, G + .5, u + .85, z1 - 1.5, -.01); if (v > .3) { g.mat(S.plain, 0, .3).col([0x3b2c26, 0x2d3440, 0x5e4a3a, 0x6d3530, 0x7a7468][floor(vn(j * 5, k) * 4.99)]); const O = [[-.2, .6], [.2, .6], [.17, 1.35], [.27, 1.75], [.2, 2.05], [.07, 2.1], [.1, 2.3], [0, 2.38], [-.1, 2.3], [-.07, 2.1], [-.2, 2.05], [-.27, 1.75], [-.17, 1.35]]; g.poly(O.map(p => [u + (v - .5) + p[0], G + p[1], .0])); } g.mat(S.plain, 0, 1).col(0xf0dcb0); rect(g, u - .6, z1 - 1.5, u + .6, z1 - 1.38, .0); } } } } } }
  g.at(0, 0, 0); g.mat(S.concrete).col(0x8c8e8c); cap(g, P, Y + z4 + .1); g.at(-140, Y + z4, -118, .5); g.mat(S.tin).col(0x8f9596); g.box(0, 0, 0, 26, 2.6, 14); g.box(-24, 0, 6, 9, 3.4, 7); for (let k = 0; k < 5; k++) g.box(17 + k * 3.4, 0, -10, 2.3, 1.7, 5); g.mat(S.glass, .6).col(0x5d757c); g.box(0, 2.6, 0, 22, 1.2, 10); g.at(0, 0, 0);
}

// ---------- the ribbed office house on Rose Square: ochre stone, upright ribs before dark windows, a far-reaching roof ----------
function ribs(g, fine) {
  const P = turned(RIB), [lo, hi] = levels(P), Y = hi, down = lo - hi - 1.5, H = 26.5, STO = 0xb0997a, F = 3.5;
  for (let i = 0; i < 4; i++) { const L = face(g, P[i], P[(i + 1) % 4], Y), n = round(L / 3.4), w = L / n; g.mat(S.glass, .16).col(0x2c4a3b); rect(g, -L / 2, 5, L / 2, H, -.7); g.mat(S.glass, .3).col(0x1f2527); rect(g, -L / 2, .4, L / 2, 4.4, -.9); g.mat(S.ashlar).col(0x6e5a40); rect(g, -L / 2, down, L / 2, .5, -.85); g.mat(S.eclar, 0, .2).col(STO, .92); g.box(0, 4.3, -.35, L, .9, 1.1); g.mat(S.enamel).col(0x8c2f25); g.box(0, 3.55, -.1, L * .8, .7, .2);
    for (let r = 0; r < 6; r++) { g.mat(S.eclar, 0, .15).col(STO, .82); g.box(0, 5 + r * F + 2.35, -.5, L, 1.1, .4); } for (let k = 0; k <= n; k++) { g.mat(S.eclar, 0, .25).col(STO, 1.02); g.box(-L / 2 + k * w, down, -.1, .62, H - down, 1); if (fine && k < n) { g.mat(S.enamel).col(0x5a4a35); g.box(-L / 2 + (k + .5) * w, 5, -.62, .08, H - 5, .1); } if (fine) { g.mat(S.eclar, 0, .25).col(STO, .95); g.box(-L / 2 + k * w, H - .8, .8, .45, .8, 1.9); } }
    g.mat(S.eclar, 0, .2).col(STO, 1.05); g.box(0, H, .7, L + 3.2, .75, 2.8); g.mat(S.glass, .3).col(0x2a2f30); g.box(0, H + .75, -2.2, L - 4.4, 2.6, .2); g.mat(S.eclar, 0, .1).col(STO, .95); g.box(0, H + 3.3, -1.6, L - 2.4, .5, 2); }
  g.at(0, 0, 0); g.mat(S.concrete).col(0x9a917f); cap(g, P, Y + H + .7); const m = P.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]); cap(g, P.map(p => [m[0] + (p[0] - m[0]) * .95, m[1] + (p[1] - m[1]) * .95]), Y + H + 3.8);
}

// ---------- the street ----------
const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [e, f] = P[j]; if (b > z !== f > z && x < (e - a) * (z - b) / (f - b) + a) c = !c; } return c; };
const offLine = (x, z, a, b, c, d) => { const dx = c - a, dz = d - b, u = max(0, min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return hypot(x - a - dx * u, z - b - dz * u); };
const HALL = [-237.15, -393.9]; // the Parliament's front has its own beds
let runs = null;
// Where beds and railings lie: runs of [x, z, nx, nz] (n points away from the carriageway) every two metres
function plan() {
  if (runs) return runs; runs = { bed: [], rail: [] }; const ave = [...W.ave || []].filter(e => !e.br && !e.tu && e.P[0] > -930 && e.P[0] < 40 && e.P[1] > -1180 && e.n && /Rustaveli/.test(W.names[e.n - 1][1])), pts = [], o = [0, 0, 0, 0];
  for (const [k, r] of [['crossing', 4.5], ['bus_stop', 10], ['traffic_signals', 4]]) for (const p of W.city.points[k] || []) if (p[0] > -960 && p[0] < 60 && p[1] > -1200 && p[1] < 60) pts.push([p[0], p[1], r]); for (const d of W.docks || []) pts.push([d.x, d.z, 4.2]);
  const houses = []; for (let b = 0; b < W.b.x.length; b++) { const x = W.b.x[b], z = W.b.z[b]; if (x > -1000 && x < 60 && z > -1250 && z < 60 && W.b.kind[b] !== 8) houses.push([W.outline(b), x, z, (W.b.w[b] + W.b.d[b]) / 2 + 6]); } for (const P of [COMM, GAL, MALL]) houses.push([P, P[0][0], P[0][1], 140]);
  const lanes = W.edges.filter(e => !e.tu && !e.br && e.c < 9 && e.P[0] > -1000 && e.P[0] < 100 && e.P[1] > -1250 && e.P[1] < 100), walks = W.edges.filter(e => (e.tu || e.c === 14) && e.P[0] > -1000 && e.P[0] < 100 && e.P[1] > -1250 && e.P[1] < 100);
  const near = (L, x, z, m, skip) => { for (const e of L) if (e !== skip) { const P = e.P, r = e.w / 2 + m; for (let j = 1; j < e.k; j++) { const p = P[2 * j - 2], q = P[2 * j - 1], dx = P[2 * j] - p, dz = P[2 * j + 1] - q; let u = ((x - p) * dx + (z - q) * dz) / (dx * dx + dz * dz || 1); u = u > 0 ? u < 1 ? u : 1 : 0; const s = x - p - dx * u, t = z - q - dz * u; if (s * s + t * t < r * r) return true; } } return false; };
  for (const e of ave) for (const s of [-1, 1]) { let run = [], rail = []; const end = () => { if (run.length > 4) runs.bed.push(run); run = []; }, stop = () => { if (rail.length > 3) runs.rail.push(rail); rail = []; };
    for (let d = 1; d < e.L; d += 2) { along(e, d, o); const nx = -o[3] * s, nz = o[2] * s, u = e.w / 2, x = o[0] + nx * u, z = o[1] + nz * u, cx = x + nx * 1.9, cz = z + nz * 1.9;
      const shut = pts.some(p => hypot(p[0] - x, p[1] - z) < p[2] + (p[2] > 9 ? 0 : 1.2)) || near(lanes, cx, cz, 1.4, e) || near(walks, cx, cz, .9), front = hypot(x - HALL[0], z - HALL[1]) < 58 && nx < 0; let wall = 99; if (!shut) for (const [P, hx, hz, r] of houses) { if (abs(hx - cx) > r + 9 || abs(hz - cz) > r + 9) continue; if (inPoly(P, cx, cz)) { wall = 0; break; } for (let i = 0, j = P.length - 1; i < P.length; j = i++) wall = min(wall, offLine(cx, cz, P[j][0], P[j][1], P[i][0], P[i][1])); }
      const p = [x, z, nx, nz], ok = !shut && !front && wall > 4.2; if (ok) { run.push(p); stop(); if (run.length > 15) { end(); d += 2; } } else { end(); if (!shut && wall > 1.6) rail.push(p); else stop(); } }
    end(); stop(); }
  return runs;
}
// A cross-section [[u, v], …] pulled along a run; u outwards from the kerb, v above the ground
function pull(g, R, sec) { for (let i = 1; i < R.length; i++) { const a = R[i - 1], b = R[i], at = (p, q) => { const x = p[0] + p[2] * q[0], z = p[1] + p[3] * q[0]; return [x, W.h(x, z) + q[1], z]; }; for (let k = 1; k < sec.length; k++) { const F = [at(a, sec[k - 1]), at(b, sec[k - 1]), at(b, sec[k]), at(a, sec[k])]; g.poly(R.flip ? F.reverse() : F); } } }
const flip = R => { const a = R[0], b = R[1]; R.flip = (b[0] - a[0]) * a[3] - (b[1] - a[1]) * a[2] < 0; return R; }; // which side of the way the pavement lies
function seat(g, x, z, yaw) { g.at(x, W.h(x, z), z, yaw); g.mat(S.enamel).col(0x17191a); for (const s of [-.85, .85]) { g.box(s, 0, 0, .06, .43, .5); g.box(s, .43, -.24, .06, .5, .06); g.box(s, .62, .02, .06, .05, .5); } for (let k = 0; k < 4; k++) g.box(0, .42, -.18 + k * .13, 1.8, .04, .09); for (let k = 0; k < 4; k++) g.box(0, .53 + k * .11, -.25, 1.8, .07, .03); }
function bed(g, R) {
  flip(R); const f = R[0], l = R.at(-1), tone = .94 + .1 * vn(f[0], f[1]); g.at(0, 0, 0); g.mat(S.concrete).col(0xa8a294, tone);
  pull(g, R, [[.32, -.3], [.32, .28], [.54, .28], [.54, .12]]); pull(g, R, [[2.9, .15], [2.9, .47], [2.84, .47], [2.84, .54], [3.26, .54], [3.26, .47], [3.2, .47], [3.2, -.4]]);
  g.mat(S.plain).col(0x47602b, .9 + .3 * vn(f[1], 3)); pull(g, R, [[.5, .2], [1.7, .36], [2.92, .36]]);
  for (const [p, q] of [[f, R[1]], [l, R.at(-2)]]) { const d = hypot(p[0] - q[0], p[1] - q[1]), dx = (p[0] - q[0]) / d, dz = (p[1] - q[1]) / d, x = p[0] + p[2] * 1.76, z = p[1] + p[3] * 1.76, y = W.h(x, z); g.at(x, y, z, atan2(dx, dz)); g.mat(S.concrete).col(0xa8a294, tone); g.box(0, -.4, 0, 2.94, .87, .34); g.box(0, .47, 0, 3.0, .07, .42); }
}
function railing(g, R) { // cast iron: posts with knobs, two rails, rings between uprights
  for (let i = 0; i < R.length; i++) { const p = R[i], x = p[0] + p[2] * .36, z = p[1] + p[3] * .36, y = W.h(x, z); g.mat(S.enamel).col(0x17191a); g.at(x, y, z, atan2(p[2], p[3])); g.box(0, -.2, 0, .1, 1.2, .1); g.lathe([[.08, .98], [.08, 1.06], [0, 1.13]], 6); if (!i) continue;
    const q = R[i - 1], X = q[0] + q[2] * .36, Z = q[1] + q[3] * .36, l = hypot(x - X, z - Z), yy = W.h(X, Z), P = (t, v) => [X + (x - X) * t, yy + (y - yy) * t + v, Z + (z - Z) * t], bar = (t0, v0, t1, v1) => { const F = [P(t0, v0), P(t1, v0), P(t1, v1), P(t0, v1)]; g.poly(F); g.poly([...F].reverse()); }; g.at(0, 0, 0); bar(0, .88, 1, .94); bar(0, .68, 1, .71); bar(0, .14, 1, .19); const n = 9; for (let k = 1; k < n; k++) { const t = k / n; bar(t - .009, .16, t + .009, .9); if (k % 3 === 1) { const a = t + 1.5 / n; for (let m = 0; m < 10; m++) { const c = m / 10 * 2 * PI, e = (m + 1) / 10 * 2 * PI, r = .19 / l; const F = [[a + cos(c) * r, .44 + sin(c) * .19], [a + cos(e) * r, .44 + sin(e) * .19], [a + cos(e) * r * .84, .44 + sin(e) * .16], [a + cos(c) * r * .84, .44 + sin(c) * .16]].map(v => P(...v)); g.poly(F); g.poly([...F].reverse()); } } } }
}
// Before the garden beside the palace: tall iron fence between stone posts, second-hand books on wooden shelves in front of it
const YARD = [[-165, -275], [-154, -254], [-138, -229], [-151, -221]];
function books(g) {
  for (let i = 1; i < YARD.length; i++) { const a = YARD[i], b = YARD[i - 1], L = hypot(a[0] - b[0], a[1] - b[1]), n = round(L / 4.6); for (let k = 0; k < n; k++) { const p = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], q = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n], y = min(W.h(...p), W.h(...q)); let l = face(g, p, q, y); const flipd = -sin(g.o[5]) * .87 + 0 > 0; if (sin(g.o[5]) < 0) g.at(g.o[0], y, g.o[2], g.o[5] + PI);
      g.mat(S.ashlar).col(0x8f8b84); g.box(-l / 2, -.5, 0, .55, 4.1, .55); g.box(-l / 2, 3.6, 0, .72, .18, .72); g.box(0, -.5, 0, l, 1, .35); g.mat(S.enamel).col(0x1b1d1e); g.box(0, 3.05, 0, l, .06, .06); g.box(0, .62, 0, l, .06, .06); g.box(0, 2.6, 0, l, .04, .04); for (let j = 1; j < l / .17; j++) { const x = -l / 2 + j * .17; rect(g, x - .012, .5, x + .012, 3.35, 0); g.poly([[x - .012, 3.35, 0], [x + .012, 3.35, 0], [x + .012, .5, 0], [x - .012, .5, 0]]); }
      if (i > 2) continue; for (const s of [-1, 1]) { const x = s * l / 4, w = l / 2 - .35; g.mat(S.wood).col(0x5a3a22, .8 + .4 * vn(k, i + s)); g.box(x, 0, .55, w, .12, .75); g.box(x, 2.15, .62, w + .1, .08, 1); for (const e of [-1, 1]) g.box(x + e * w / 2, 0, .55, .06, 2.15, .75); g.box(x, 0, .3, w, 2.15, .06); for (let r = 0; r < 5; r++) { const h = .3 + r * .37; g.mat(S.wood).col(0x6a4629); g.box(x, h, .5, w, .035, .4); let u = -w / 2 + .06; while (u < w / 2 - .1) { const v = vn(u * 31 + k * 7 + s, r * 9.1 + i), t = .05 + .09 * vn(u * 17, r + k); g.mat(S.plain).col([0x7c2f28, 0x2f4a68, 0xc9bfa2, 0x3f5a3a, 0x8c6a34, 0x2b2b2e, 0xd8d2c4, 0x6b3d5c][floor(v * 7.99)]); const z = .7; g.poly([[x + u, h + .035, z], [x + u + t, h + .035, z], [x + u + t, h + .22 + .1 * v, z], [x + u, h + .22 + .1 * v, z]]); u += t + .006; } } if (vn(k * 3.3, s * 5) > .4) { g.mat(S.wood).col(0xb89a6a); g.box(x, 0, 1.45, .8, .32, .5); g.mat(S.plain).col(0x9a4438); g.box(x - .15, .32, 1.45, .3, .06, .4); g.mat(S.plain).col(0xcfc8b8); g.box(x + .2, .32, 1.45, .26, .09, .38); } } } }
  g.at(0, 0, 0);
}
// Boards round the building site of no. 30, with a roof over the walkers
function boards(g) { const [a, b] = HYATT, L = hypot(a[0] - b[0], a[1] - b[1]), n = round(L / 2.44); for (let k = 0; k < n; k++) { const p = [b[0] + (a[0] - b[0]) * k / n, b[1] + (a[1] - b[1]) * k / n], q = [b[0] + (a[0] - b[0]) * (k + 1) / n, b[1] + (a[1] - b[1]) * (k + 1) / n], y = min(W.h(...p), W.h(...q)); const l = face(g, p, q, y); if (sin(g.o[5]) < 0) g.at(g.o[0], y, g.o[2], g.o[5] + PI); g.mat(S.wood).col(0xb79c72, .8 + .35 * vn(k * 2.3, 4)); g.box(0, -.3, 0, l - .01, 3.4, .06); for (let j = 0; j < 6; j++) { const x = (vn(k * 5 + j, 1) - .5) * l * .8, v = .5 + vn(k, j * 3.1) * 1.6; g.mat(S.plain).col([0xd9d6cb, 0xb7a043, 0x3a5a86, 0xcfc9bc, 0x8d3b30][floor(vn(j * 9, k * 7) * 4.99)], .9); rect(g, x - .22, v, x + .22, v + .62, .034 + j * .002); } g.mat(S.wood).col(0x8f7450); g.poly([[-l / 2, 3.1, 0], [-l / 2, 2.75, 1.7], [l / 2, 2.75, 1.7], [l / 2, 3.1, 0]]); g.poly([[-l / 2, 3.09, 0], [l / 2, 3.09, 0], [l / 2, 2.74, 1.7], [-l / 2, 2.74, 1.7]]); g.box(-l / 2, 2.6, .8, .06, .2, 1.7); } g.at(0, 0, 0); }
// Knee-high bronze townspeople beside the shops
const FIG = [[-387.7, -735.9], [-383.5, -732.1], [-366.5, -713.3], [-361.5, -707.8], [-418.5, -714.9], [-466.2, -766], [-477.8, -778.6], [-489.8, -792.2], [-507.5, -812.1], [-518.2, -822.9], [-530.8, -836.3], [-625.5, -941.1], [-648.2, -966], [-659.5, -977.9]];
function figures(g) { FIG.forEach(([x, z], i) => { const y = W.h(x, z), r = vn(i * 3.3, 1), B = () => g.mat(S.tin).col(0x5b4a2c, .75 + .4 * r); g.at(x, y, z, 2.2 + r * 1.6); g.mat(S.ashlar).col(0x55585a); g.lathe([[.21, -.2], [.21, .34], [.24, .36], [.24, .42], [0, .42]], 12); B(); g.lathe([[.17, .42], [.13, .62], [.12, .8], [.15, .95], [.13, 1.04], [.05, 1.08], [.05, 1.11], [.09, 1.15], [.1, 1.22], [.07, 1.29], [.12, 1.3], [.09, 1.36], [0, 1.38]], 12); for (const s of [-1, 1]) { g.box(s * .16, .78, .04, .06, .24, .07); g.box(s * .1, .8, .13, .1, .06, .16); } }); g.at(0, 0, 0); }
function flags(g) { // the hotel's canopy and flags
  const L = face(g, [-271.1, -607], [-282.5, -624.7], 0), out = sin(g.o[5]) > 0 ? PI : 0, y = max(W.h(-271, -606), W.h(-283, -624)); g.at(g.o[0], y, g.o[2], g.o[5] + out); g.mat(S.enamel).col(0x1d2422); g.box(0, 4.1, 1.7, 9, .25, 3.4); g.mat(S.glass, 1).col(0x3b3a30); g.box(0, 4.06, 1.7, 8.6, .04, 3.1); for (const s of [-1, 1]) { g.mat(S.enamel).col(0x8c7440); g.box(s * 4.2, 0, 3.1, .13, 4.1, .13); }
  const F = [[0xe9e9e6, 0xc22b30], [0x27408b, 0xe0c13a], [0xe9e9e6, 0x7a1f2a], [0xb02a30, 0xe9e9e6]]; for (let k = 0; k < 4; k++) { const x = -5.4 + k * 3.6; g.mat(S.enamel).col(0xc9c9c4); for (let j = 0; j < 8; j++) g.box(x, 6.6 + j * .28, .2 + j * .28, .05, .3, .3); for (const s of [1, -1]) { const q = [[x, 8.7, 2.3], [x, 7.3, .9], [x + .1, 5.6, 1.1], [x - .1, 6.7, 2.5]]; g.mat(S.plain).col(F[k][0]); g.poly(s > 0 ? q : [...q].reverse()); } } g.at(0, 0, 0); }

export function build(ctx) {
  const { group, tex, solids, place } = ctx, mat = stone(tex); watch(group);
  const house = (x, z, r, see, make) => { const f = new Geo(); make(f, false); const far = f.mesh(mat); group.add(far); piece({ x, z, y: W.h(x, z), r, see, group, far, make: function* (n) { const g = new Geo(); yield; make(g, true); yield; n.add(g.mesh(mat)); } }); };
  house(-304, -562, 32, 190, comm); house(-222, -545, 32, 170, gallery); house(-140, -125, 80, 170, mall); house(-643, -1061, 48, 170, ribs);
  for (const P of [COMM, GAL, MALL, RIB]) fence(solids, [...P, P[0]].map(p => { const m = P.reduce((s, q) => [s[0] + q[0] / P.length, s[1] + q[1] / P.length], [0, 0]), l = hypot(p[0] - m[0], p[1] - m[1]); return [p[0] + (m[0] - p[0]) / l * .5, p[1] + (m[1] - p[1]) / l * .5]; }), .6);
  const { bed: B, rail: Q } = plan(), cell = new Map(), put = (R, k) => { const m = R[R.length >> 1], c = floor(m[0] / 110) + ',' + floor(m[1] / 110); (cell.get(c) || cell.set(c, { bed: [], rail: [], m: [0, 0], n: 0 }).get(c))[k].push(R); const q = cell.get(c); q.m[0] += m[0]; q.m[1] += m[1]; q.n++; }; B.forEach(R => put(R, 'bed')); Q.forEach(R => put(R, 'rail'));
  W.beds = []; for (const R of B) { for (const p of R) W.beds.push([p[0] + p[2] * 1.9, p[1] + p[3] * 1.9, 1.15]); fence(solids, [R[0], ...R.filter((_, i) => i % 4 === 3), R.at(-1)].map(p => [p[0] + p[2] * 1.76, p[1] + p[3] * 1.76]), 1.45); } for (const R of Q) fence(solids, [R[0], ...R.filter((_, i) => i % 5 === 4), R.at(-1)].map(p => [p[0] + p[2] * .36, p[1] + p[3] * .36]), .08);
  for (const c of cell.values()) { const x = c.m[0] / c.n, z = c.m[1] / c.n; piece({ x, z, y: W.h(x, z), r: 55, see: 120, group, far: null, make: function* (n) {
    const g = new Geo(), L = [], M = []; for (const R of c.bed) { bed(g, R); for (let i = 2; i < R.length - 1; i += 5) { const p = R[i], x = p[0] + p[2] * 3.72, z = p[1] + p[3] * 3.72; if (vn(p[0], p[1] * .7) < .72) seat(g, x, z, atan2(p[2], p[3])); } for (let i = 0; i < R.length; i++) { const p = R[i], v = vn(p[0] * 2.1, p[1] * 1.7), u = 1.2 + .9 * vn(p[1], p[0]), X = p[0] + p[2] * u, Z = p[1] + p[3] * u; if (v > .45 && v < .72) L.push([X, W.h(X, Z) + .3, Z, v * 50, .5 + .5 * vn(p[0] * 9, 2)]); else if (v < .3) M.push([X, W.h(X, Z) + .3, Z, v * 40, .8]); } yield; } g.at(0, 0, 0);
    for (const R of c.rail) { railing(g, R); yield; } g.at(0, 0, 0); if (g.n) { const m = g.mesh(mat); n.add(m); } const green = group.parent?.userData.green; if (green) { if (L.length) green.put(n, 'bush', L); if (M.length) green.put(n, 'mumpot', M); } } }); }
  const small = (x, z, r, see, make) => piece({ x, z, y: W.h(x, z), r, see, group, far: null, make: function* (n) { const g = new Geo(); make(g); yield; const m = g.mesh(mat); n.add(m); } });
  small(-150, -246, 30, 110, books); small(-532, -874, 20, 110, boards); small(-277, -616, 10, 130, flags); small(-430, -770, 90, 25, figures);
  fence(solids, YARD, .7); fence(solids, HYATT, .2); for (const [x, z] of FIG) solids.push([x, z, .25]);
  place('gallery', -222, -545, W.h(-222, -545));
}
export const update = () => { };          // narikala.js runs the workshop's near parts
export const lab = o => bench({ build }, o, o.p.box || [-340, -620, -190, -490]);
