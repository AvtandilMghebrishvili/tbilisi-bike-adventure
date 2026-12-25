// Ilia State University's side of Chavchavadze Avenue and Gegeshidze Park behind it: the raised square with its steps before Pixel, the two stairs of the underpass, signs in the glass foot;
// the garden, lamps and name of building A, the terrace of the book house and cafe Ligamus; the park's fountain, writer's monument, playground, trees and fence. The houses themselves: w9iliamap.js, drawn by w8chav1.js.
// Plan: OpenStreetMap (ODbL). Looks: own reading of street photographs. Notes: notes/w9-ilia.md
import * as T from '../../lib/three.module.js';
import { W, rand } from '../world.js';
import { shared } from '../sky.js';
import { Spot, cleared, trees, lawn, bench, rail, free, inHouse, local } from './stadium.js';
import { fell } from './oldchurches.js';
import { others } from './metro.js';
import { wall as stopWall } from '../solids.js';

const { hypot, sin, cos, PI, max, min, round, abs, atan2, ceil } = Math;
const within = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const seg = (x, z, L) => { let d = 1e9; for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], dx = b[0] - a[0], dz = b[1] - a[1], t = min(1, max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); d = min(d, hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return d; };
export const ids = ['iliapark'];

// ---------- frames: u runs west along a front, v out to the avenue
const PA = atan2(.2486, -.9686), P = local(-2576.8, -1737.1, PA), AA = atan2(.2506, -.9681), A = local(-2510.4, -1720.4, AA), WA = atan2(-.9686, -.2495), WS = local(-2621.5, -1748.6, WA);
const CAM = { x: -2566, z: -1738, r: 62, show: 260 }, PARK = { x: -2655, z: -1626, r: 48, show: 240 };
const floor0 = () => max(...[[-2576.8, -1737.1], [-2621.5, -1748.6], [-2633.6, -1701.6], [-2588.9, -1690.1]].map(p => W.h(...p))) + 1.05;     // Pixel's floor, as in vaketowers.js
const U0 = 3, U1 = 47.2, V1 = 3.6, S0 = 11.5, S1 = 34;     // the square: from u, to u, depth; the broad steps
others.push({ x: -2597, z: -1749, r: 40, show: 220, f: s => { const o = { col: 0xb9a79c, layer: 'ashlar', L: 9.6 }; s.pit(P.to(-2.4, 7.4), P.to(7.6, 7.4), 2.6, o); s.pit(P.to(46.6, 7.4), P.to(36.6, 7.4), 2.6, o); } });

// ---------- lettering, one sheet
const TX = [['ნექსთი', '#f2f2ef', '#1f2224'], ['ბალდი', '#1f2123', '#f3f1ea'], ['პსპ', '#e9f0ea', '#1d7a46'], ['პიქსელი', '#33383b', '#f4f4f2'], ['სილქნეტი', '#53307f', '#ffffff'], ['იოიოსო', '#f4f1ee', '#c42f3a'], ['აიტექნიკსი', '#e9eaea', '#22282c'], ['კურაკურა', '#f0c93c', '#23211e'], ['ლოტუსი', '#efe7ea', '#7b2c52'], ['ლიგამუსი', '#5b2325', '#f4e8cf'], ['ილიას სახელმწიფო უნივერსიტეტი', '#e6e3da', '#5a2a22'], ['წიგნის სახლი  •  კაფე', '#5b2325', '#f4e8cf'], ['კონსტანტინე გამსახურდია', '#4b4a48', '#d9c58e'], ['გეგეშიძის ბაღი', '#2f4a3a', '#f1efe4'], ['გუდვილი', '#c8202c', '#ffffff'], ['ავერსი', '#2f7d3c', '#ffffff']];
let sheet = null;
function paint() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const draw = () => { TX.forEach(([s, bg, fg], i) => { const y = i * 64; g.fillStyle = bg; g.fillRect(0, y, 1024, 64); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = 46; do g.font = `600 ${z--}px "Borbali Sans","Noto Sans Georgian","DejaVu Sans",sans-serif`; while (g.measureText(s).width > 980 && z > 12); g.fillText(s, 512, y + 34); }); t.needsUpdate = true; };
  draw(); document.fonts?.ready?.then?.(draw); sheet = new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0, roughness: .5 });
}
// [row, frame, a, u, y, v, width, height]: only as much of the row as the board is wide
function boards(L) {
  const Q = [], N = [], U = [], I = []; for (const [i, F, a, u, y, v, w, h] of L) { const f = min(1, w / h / 16) / 2, b = Q.length / 3; for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const [x, z] = F.to(u + (s - .5) * w, v); Q.push(x, y + (t - .5) * h, z); N.push(sin(a), 0, cos(a)); U.push(.5 + (s * 2 - 1) * f, 1 - (i + .04 + (1 - t) * .92) / 16); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(Q, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}

// ---------- before Pixel and building A
const TER = [47.5, 60.5, 5.2], SHOPS = [[0, 4, 11.2], [1, 11.7, 16], [2, 16.5, 20.6], [3, 21.2, 26.2], [4, 26.8, 36.4], [5, 37, 45]], WSH = [[14, 4, 14], [6, 29, 35.6], [7, 36.2, 41], [8, 41.6, 46]];
const terY = () => max(...[TER[0], 54, TER[1]].map(u => W.h(...A.to(u, .5)))) + .5;
function* campus(k, near) {
  const o = CAM, F = floor0() - o.y, G = (f, u, v) => W.h(...f.to(u, v)) - o.y;
  { const p = P.to(0, 0); k.push(p[0] - o.x, 0, p[1] - o.z, PA); let g = 1e9; for (let u = -4; u < 50; u += 3) for (const v of [2, 5, 9]) g = min(g, G(P, u, v));
    k.s('pave', 0xb4aca2).box(U0, U1, g - .6, F, -1.6, V1, 'kb'); k.s('ashlar', 0xc3b2a6).box(U0, U1, F - .14, F + .015, V1 - .4, V1 + .05, 'kb'); const n = ceil((F - g) / .16);
    k.s('ashlar', 0xaaa59c); for (let i = 1; i <= n; i++) k.box(S0, S1, g - .6, F - i * .16, V1, V1 + i * .37, 'kb'); for (let i = 1; i < 7; i++) k.box(U0 - i * .4, U0, g - .6, F - i * .16, -.1, V1, 'kbr');     // the broad steps, a few more at the east end
    for (const u of [S0, S1]) { k.s('ashlar', 0xc9b5a8); const L = n * .37 + .3, s = u === S0 ? -1 : 1, a = min(u, u + s * .5), b = max(u, u + s * .5); k.q([a, F + .5, V1], [b, F + .5, V1], [b, g + .5, V1 + L], [a, g + .5, V1 + L], [0, 1, 0]); for (const x of [a, b]) k.q([x, g - .6, V1], [x, F + .5, V1], [x, g + .5, V1 + L], [x, g - .6, V1 + L], [x === a ? -1 : 1, 0, 0]); k.q([a, g - .6, V1 + L], [b, g - .6, V1 + L], [b, g + .5, V1 + L], [a, g + .5, V1 + L], [0, 0, 1]); }
    if (near) { rail(k, [U0, F, V1 - .2], [S0 - .5, F, V1 - .2], 1.05, 0x9ea3a5); rail(k, [S1 + .5, F, V1 - .2], [U1 - .1, F, V1 - .2], 1.05, 0x9ea3a5); rail(k, [U1 - .15, F, V1 - .2], [U1 - .15, F, .4], 1.05, 0x9ea3a5); const L = n * .37; for (const u of [19, 26.5]) { k.s('metal', 0xa9adae).bar([u, F + .95, V1], [u, g + .95, V1 + L], .05); for (const t of [0, .33, .67, 1]) k.bar([u, F + (g - F) * t - .3, V1 + L * t], [u, F + (g - F) * t + .95, V1 + L * t], .045); } }
    yield;
    for (const [i, a, b] of SHOPS) { k.s('paint', [0xf2f2ef, 0x1f2123, 0xe9f0ea, 0x33383b, 0x53307f, 0xf4f1ee][i]).box(a, b, F + 3.55, F + 4.75, -1.58, -1.02, 'k'); if (near) { k.s('metal', 0x2a2e30); for (let u = a; u <= b + .01; u += (b - a) / round((b - a) / 1.9)) k.box(u - .04, u + .04, F, F + 3.55, -1.6, -1.5, 'kbt'); if (i === 3) for (let u = a + .5; u < b; u += 1.05) { k.s('metal', 0xc9cccc).box(u - .03, u + .03, F + .9, F + 1.5, -1.5, -1.43, 'k'); } else { k.s('paint', [0xd7d3ca, 0x8d8a86, 0x6fa58a, 0, 0x7a55a5, 0xd9776f][i] || 0x888888); for (let u = a + .9; u < b - .4; u += 1.9) k.box(u - .3, u + .3, F + .1, F + .1 + (u * 7 % 3 < 1 ? 1.7 : .9), -1.58, -1.54, 'k'); } } }
    // along the kerb: posts, lamps with two boards, the avenue's lamps with globes
    for (let u = -3; u < 49; u += near ? 2.3 : 6.9) { if (abs(u - 25) < 3) continue; const y = G(P, u, 15.1); k.s('metal', 0x2b2e30).cyl(u, 15.1, y - .2, y + .95, .055, .05, near ? 8 : 4); if (near) k.s('metal', 0xb9bcbc).cyl(u, 15.1, y + .82, y + .88, .062, .062, 8, false); }
    for (const u of [4, 38]) { const y = G(P, u, 13.4); k.s('metal', 0x202325).box(u - .05, u + .05, y - .2, y + 3.6, 13.35, 13.45); for (const s of [-1, 1]) { k.s('metal', 0x202325).box(u + s * .62 - .5, u + s * .62 + .5, y + 2.1, y + 3.5, 13.33, 13.47, ''); k.s('lamp', 0xdfe3e2); k.r = .12; for (const z of [13.32, 13.48]) k.box(u + s * .62 - .42, u + s * .62 + .42, y + 2.18, y + 3.42, z - .005, z + .005, 'lrtb'); k.r = 0; } }
    k.pop(); yield; }
  { const p = WS.to(0, 0); k.push(p[0] - o.x, 0, p[1] - o.z, WA); for (const [i, a, b] of WSH) k.s('paint', { 14: 0xc8202c, 6: 0xe9eaea, 7: 0xf0c93c, 8: 0xefe7ea }[i]).box(a, b, F + 3.55, F + 4.75, -1.58, -1.02, 'k'); k.pop(); }
  // ---- building A: fence and planted ground, the terrace of Ligamus
  const p = A.to(0, 0); k.push(p[0] - o.x, 0, p[1] - o.z, AA); const Y = terY() - o.y, [a, b, d] = TER, lo = min(G(A, a, d), G(A, b, d), G(A, b, 0)) - .5;
  k.s('wood', 0x8a6444).box(a, b, lo, Y, 0, d, 'kb'); k.s('ashlar', 0x8f8a82).box(a - .12, b + .12, lo, Y - .06, .02, d + .1, 'kbt'); { const g = G(A, 55.4, d + 1), n = max(1, ceil((Y - g) / .16)); for (let i = 1; i <= n; i++) k.box(54, 56.8, lo, Y - i * .16, d, d + i * .34, 'kb'); }
  k.s('dark', 0x231a16).box(54.1, 56.7, Y, Y + 2.75, .02, .1, 'kb'); k.s('glass', 0x46505a); k.r = .7; k.box(54.25, 55.35, Y + .1, Y + 2.6, .1, .13, 'klrtb').box(55.45, 56.55, Y + .1, Y + 2.6, .1, .13, 'klrtb'); k.r = 0; k.s('metal', 0xc2a866).box(55.2, 55.26, Y + .9, Y + 1.5, .13, .2, 'k').box(55.54, 55.6, Y + .9, Y + 1.5, .13, .2, 'k');
  k.s('paint', 0x6b2a2b).q([a + .4, Y + 3.15, .1], [b - .4, Y + 3.15, .1], [b - .4, Y + 2.5, 3.5], [a + .4, Y + 2.5, 3.5], [0, 1, 0]).q([a + .4, Y + 3.13, .1], [b - .4, Y + 3.13, .1], [b - .4, Y + 2.48, 3.5], [a + .4, Y + 2.48, 3.5], [0, -1, 0]).box(a + .4, b - .4, Y + 2.22, Y + 2.5, 3.48, 3.51, ''); k.s('paint', 0x5b2325).box(51.8, 59, Y + 3.3, Y + 4.2, 0, .16, 'k'); 
  if (near) {
    for (const u of [a + .5, 53.4, 57.4, b - .5]) k.s('metal', 0x2d2b29).bar([u, Y, 3.4], [u, Y + 2.52, 3.4], .05); rail(k, [a + .1, Y, d - .1], [53.9, Y, d - .1], .95); rail(k, [56.9, Y, d - .1], [b - .1, Y, d - .1], .95); rail(k, [a + .1, Y, .1], [a + .1, Y, d - .1], .95); rail(k, [b - .1, Y, .1], [b - .1, Y, d - .1], .95);
    for (const [u, v] of [[48.9, 1.6], [48.9, 4], [51.4, 3.9], [51.4, 1.6], [59, 1.6], [59, 4]]) { k.s('wood', 0xa9835a).cyl(u, v, Y + .72, Y + .76, .38, .38, 14); k.s('metal', 0x2d2b29).cyl(u, v, Y, Y + .72, .035, .035, 6, false).cyl(u, v, Y, Y + .04, .24, .2, 10); for (const s of [-1, 1]) { const x = u + s * .72; k.s('wood', 0x7d5638).box(x - .2, x + .2, Y + .43, Y + .47, v - .2, v + .2, '').box(x + s * .18 - .02, x + s * .18 + .02, Y + .47, Y + .88, v - .19, v + .19, ''); k.s('metal', 0x2d2b29); for (const e of [-.17, .17]) for (const f of [-.17, .17]) k.bar([x + e, Y, v + f], [x + e, Y + .44, v + f], .025); } k.s('paint', 0xefe9da).cyl(u + .1, v, Y + .76, Y + .85, .035, .04, 8); }
    for (const u of [53.5, 57.3]) { k.s('tiles', 0x8b5a42).cyl(u, .6, Y, Y + .45, .2, .27, 10); }
    k.s('paint', 0x23211e).box(50.3, 50.9, Y, Y + 1.1, 4.5, 4.56, 'b'); k.s('paint', 0xe7e2d2).box(50.38, 50.82, Y + .55, Y + .95, 4.56, 4.57, 'k');
    // shelves of books behind the glass on both sides of the door
    for (const u of [52.1, 58.8]) for (let i = 0; i < 9; i++) k.s('paint', [0xa8483c, 0x3f5f78, 0xc9a659, 0x5d7a55, 0xd9d3c4][i % 5]).box(u - .55 + i * .12, u - .45 + i * .12, Y + .98, Y + 1.25 + (i * 7 % 3) * .05, .02, .05, 'k');
  } yield;
  for (const [s, e] of FEN) for (let u = s; u < e; u += 3) { const w = min(e, u + 3), y0 = G(A, u, 8.7), y1 = G(A, w, 8.7); k.s('ashlar', 0x86827a); k.q([u, y0 - .3, 8.85], [w, y1 - .3, 8.85], [w, y1 + .32, 8.85], [u, y0 + .32, 8.85], [0, 0, 1]).q([u, y0 - .3, 8.55], [w, y1 - .3, 8.55], [w, y1 + .32, 8.55], [u, y0 + .32, 8.55], [0, 0, -1]).q([u, y0 + .32, 8.55], [w, y1 + .32, 8.55], [w, y1 + .32, 8.85], [u, y0 + .32, 8.85], [0, 1, 0]); if (near) rail(k, [u, y0 + .32, 8.7], [w, y1 + .32, 8.7], .6, 0x2a2d2c); }
  for (const u of [22.6, 41.3]) { const y = G(A, u, 9.6); k.s('metal', 0x26292a).cyl(u, 9.6, y - .2, y + .5, .16, .1, 8).cyl(u, 9.6, y + .5, y + 3.5, .06, .045, 8, false); for (const [dx, h] of [[-.45, 3.45], [.45, 3.45], [0, 3.85]]) { k.s('metal', 0x26292a).bar([u, y + 3.2, 9.6], [u + dx, y + h - .2, 9.6], .04); k.s('lamp', 0xfff3da); k.r = .9; k.lathe(u + dx, 9.6, [[.02, y + h - .2], [.15, y + h - .12], [.2, y + h], [.15, y + h + .13], [0, y + h + .19]], near ? 12 : 6, { soft: 1 }); k.r = 0; } }
  for (const u of [27, 37]) { const y = G(A, u, 9.6); k.s('metal', 0x9da1a2).cyl(u, 9.6, y - .2, y + 6.4, .06, .05, 6); k.s('paint', 0xa6282c).box(u + .08, u + .9, y + 4, y + 6.2, 9.58, 9.62, ''); }
  if (near) for (const u of [24.5, 39.4]) bench(k, u, G(A, u, 7.4) + .04, 7.4, 0);
  k.pop(); yield;
  // the gate of the drive between building A and the tower at no. 30: a barrier, a guard's cabin
  { const g = [-2506.6, -1721.2], y = W.h(...g) - o.y; k.push(g[0] - o.x, y, g[1] - o.z, atan2(.2486, .9686) - PI / 2 + PI / 2); k.s('paint', 0xd8a72c).box(-.18, .18, -.2, 1.05, -.16, .16); for (let i = 0; i < 6; i++) k.s('paint', i % 2 ? 0xf0f0ec : 0xc22a26).box(.18 + i * .62, .8 + i * .62, .86, .95, -.035, .035, ''); k.pop(); }
  { const c = [-2508.2, -1716.4], y = W.h(...c) - o.y; k.push(c[0] - o.x, y, c[1] - o.z, AA); k.s('tin', 0xd9d8d0).box(-.8, .8, -.3, 1, -.9, .9, ''); k.s('glass', 0x46505a).box(-.76, .76, 1, 2.05, -.86, .86, 'tb'); k.s('tin', 0x55606a).box(-1, 1, 2.05, 2.25, -1.1, 1.1, ''); k.pop(); }
}
const FEN = [[1, 23.3], [40.6, 47.2]];     // the garden's low wall with bars, open before the doors and the terrace
const plants = () => { const L = { hedge: [], bush: [], geranium: [], boxball: [] }; for (const [s, e] of FEN) for (let u = s + .5; u < e; u += 1.05) { const p = A.to(u, 7.9); L.hedge.push([p[0], W.h(...p) - .1, p[1], AA, 1]); } for (const [u, v, r] of [[48.1, 5.7, .8], [59.7, 5.7, .8], [53.3, 5.6, .7], [57.5, 5.6, .7]]) { const p = A.to(u, v); L.boxball.push([p[0], W.h(...p), p[1], u, r]); }
  for (const u of [53.5, 57.3]) { const p = A.to(u, .6); L.geranium.push([p[0], terY() + .42, p[1], u, .9]); } for (let u = 3; u < 47; u += 3.7) if (u < 22 || u > 41) { const p = A.to(u, 1.6 + u * 3 % 2); L.bush.push([p[0], W.h(...p), p[1], u, .9 + u % 1 * .5]); } return L; };

// ---------- the park
const FOUNT = [[-2655.4, -1644.4], [-2656.7, -1636], [-2652.7, -1635.4], [-2651.4, -1643.8]], WRI = [-2656, -1630], FENCE = [[-2697.6, -1619.9], [-2684.2, -1617.9], [-2663.1, -1614.3], [-2622, -1606.8], [-2627.6, -1565.7]], PLAY = [[-2667.8, -1639.9], [-2678.9, -1642], [-2680.7, -1632.6], [-2669.1, -1630.4]], ALL = [[-2693, -1657.5], [-2616, -1646.7], [-2623.8, -1587], [-2699.6, -1594]];
const grow = (Q, d) => { const c = Q.reduce((a, p) => [a[0] + p[0] / Q.length, a[1] + p[1] / Q.length], [0, 0]); return Q.map(p => { const l = hypot(p[0] - c[0], p[1] - c[1]); return [p[0] + (p[0] - c[0]) / l * d, p[1] + (p[1] - c[1]) / l * d]; }); };
function* park(k, near) {
  const o = PARK, H = (x, z) => W.h(x, z) - o.y, R = Q => Q.map(p => [p[0] - o.x, p[1] - o.z]);
  { const y = max(...FOUNT.map(p => H(...p))), O = R(FOUNT), I = R(grow(FOUNT, -.55)); k.s('ashlar', 0xb9b2a4).plan(O, y - .8, y + .46, { holes: [I] }); k.s('tiles', 0x6f98a0); for (let i = 0; i < 4; i++) { const a = I[i], b = I[(i + 1) % 4]; k.q([a[0], y - .1, a[1]], [b[0], y - .1, b[1]], [b[0], y + .46, b[1]], [a[0], y + .46, a[1]], [-(a[0] + b[0]) / 2 + (O[0][0] + O[2][0]) / 2, 0, -(a[1] + b[1]) / 2 + (O[0][1] + O[2][1]) / 2]); } k.s('ceramic', 0x4f7f88).plan(I, y, y + .3, { side: 0 });
    const m = t => [(O[0][0] + O[3][0]) / 2 * (1 - t) + (O[1][0] + O[2][0]) / 2 * t, (O[0][1] + O[3][1]) / 2 * (1 - t) + (O[1][1] + O[2][1]) / 2 * t]; k.s('paint', 0xdfeaec); for (const t of [.2, .4, .6, .8]) { const [x, z] = m(t); k.lathe(x, z, [[.05, y + .3], [.07, y + 1.2], [.13, y + 1.45], [0, y + 1.6]], near ? 7 : 4, { soft: 1 }); if (near) for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; k.bar([x, y + 1.5, z], [x + sin(a) * .3, y + 1.2, z + cos(a) * .3], .025, 3).bar([x + sin(a) * .3, y + 1.2, z + cos(a) * .3], [x + sin(a) * .42, y + .3, z + cos(a) * .42], .02, 3); } } } yield;
  // Konstantine Gamsakhurdia: a bronze head and shoulders on a block of grey granite, looking to the fountain
  { const y = H(...WRI); k.push(WRI[0] - o.x, y, WRI[1] - o.z, PI + .15); k.s('ashlar', 0x9c978e).box(-1.3, 1.3, -.4, .18, -1.1, 1.1, 'b').box(-.9, .9, .18, .36, -.75, .75, 'b'); k.s('ashlar', 0x5e5b57).box(-.42, .42, .36, 2.35, -.36, .36, 'b'); const c = 0x4b4334; k.s('metal', c).lathe(0, 0, [[.2, 2.35], [.36, 2.5], [.42, 2.75], [.34, 2.95], [.14, 3.03], [.115, 3.12], [.17, 3.22], [.2, 3.38], [.185, 3.54], [.1, 3.64], [0, 3.66]], near ? 16 : 8, { soft: 1 }); k.box(-.03, .03, 3.31, 3.42, .17, .235, 'k').box(-.5, .5, 2.42, 2.78, -.14, .14, 'b'); k.pop(); } yield;
  // the playground: a tower with a slide, swings, a seesaw, two springing animals, a sandpit
  { const at = (x, z, a, f) => { k.push(x - o.x, H(x, z) + .02, z - o.z, a); f(); k.pop(); };
    at(-2676.4, -1636.6, -.2, () => { for (const x of [-.75, .75]) for (const z of [-.75, .75]) k.s('paint', 0x2f6ea8).cyl(x, z, -.2, 2.9, .06, .06, 6, false); k.s('wood', 0xb98c55).box(-.8, .8, 1.3, 1.4, -.8, .8, ''); k.s('paint', 0xcf3b31); k.q([-.95, 2.8, -.95], [.95, 2.8, -.95], [0, 3.7, 0], [0, 3.7, 0], [0, .5, -1]).q([-.95, 2.8, .95], [.95, 2.8, .95], [0, 3.7, 0], [0, 3.7, 0], [0, .5, 1]).q([-.95, 2.8, -.95], [-.95, 2.8, .95], [0, 3.7, 0], [0, 3.7, 0], [-1, .5, 0]).q([.95, 2.8, -.95], [.95, 2.8, .95], [0, 3.7, 0], [0, 3.7, 0], [1, .5, 0]); k.s('paint', 0xe9b92e).q([-.32, 1.4, .8], [.32, 1.4, .8], [.32, .25, 3.3], [-.32, .25, 3.3], [0, 1, 0]).q([-.32, 1.36, .8], [.32, 1.36, .8], [.32, .21, 3.3], [-.32, .21, 3.3], [0, -1, 0]); for (const s of [-.34, .34]) k.bar([s, 1.55, .8], [s, .38, 3.3], .07); k.s('metal', 0x8d9294); for (let i = 1; i < 5; i++) k.bar([-.35, i * .28, -.85 - (5 - i) * .1], [.35, i * .28, -.85 - (5 - i) * .1], .05); for (const x of [-.78, .78]) k.s('paint', 0x4a9a5a).box(x - .03, x + .03, 1.4, 2.1, -.75, .75, ''); });
    at(-2671.2, -1638.3, 1.35, () => { k.s('paint', 0x3d8f57); for (const x of [-1.7, 1.7]) for (const z of [-.8, .8]) k.bar([x, -.1, z], [x, 2.3, 0], .08); k.bar([-1.7, 2.3, 0], [1.7, 2.3, 0], .08); for (const x of [-.8, .8]) { k.s('metal', 0x7b7f80); for (const e of [-.22, .22]) k.bar([x + e, .5, 0], [x + e, 2.28, 0], .02, 3); k.s('paint', 0x26292b).box(x - .25, x + .25, .46, .51, -.12, .12, ''); } });
    at(-2673.6, -1633.2, .5, () => { k.s('paint', 0xcf3b31).bar([-1.4, .35, 0], [1.4, .8, 0], .14); k.s('metal', 0x7b7f80).cyl(0, 0, -.1, .55, .1, .07, 8); for (const [x, y] of [[-1.15, .42], [1.15, .8]]) k.bar([x, y, -.2], [x, y + .28, 0], .03).bar([x, y, .2], [x, y + .28, 0], .03); });
    for (const [x, z, c] of [[-2678.2, -1640, 0xe9b92e], [-2676.6, -1640.6, 0x3d7fb5]]) at(x, z, x, () => { k.s('metal', 0x6f7476).cyl(0, 0, -.1, .4, .09, .09, 8); k.s('paint', c).box(-.12, .12, .4, .75, -.4, .3, '').box(-.09, .09, .7, 1.05, .2, .48, ''); });
    at(-2670.7, -1633.3, 0, () => { k.s('wood', 0xa67c4b); for (const [a, b, c, d] of [[-1, 1, -1, -.85], [-1, 1, .85, 1], [-1, -.85, -1, 1], [.85, 1, -1, 1]]) k.box(a, b, -.1, .28, c, d, 'b'); k.s('gravel', 0xd9c08d).box(-.85, .85, 0, .18, -.85, .85, 'bklrf'); }); } yield;
  // bars between the garden and the yard of no. 21; the board with the park's name
  for (let i = 1; i < FENCE.length; i++) { const a = FENCE[i - 1], b = FENCE[i], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 3)); for (let j = 0; j < n; j++) { const p = t => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return [x - o.x, H(x, z), z - o.z]; }, q = p(j / n), r = p((j + 1) / n); if (near) rail(k, q, r, 1.5, 0x2c4436); else k.s('metal', 0x2c4436).bar([q[0], q[1] + 1.5, q[2]], [r[0], r[1] + 1.5, r[2]], .06).bar(q, [q[0], q[1] + 1.5, q[2]], .06); } yield; }
  { const p = SIGN, y = H(...p); k.push(p[0] - o.x, y, p[1] - o.z, SA); k.s('metal', 0x2b3a31); for (const x of [-.85, .85]) k.box(x - .04, x + .04, -.2, 1.75, -.04, .04); k.box(-.95, .95, 1.05, 1.62, -.05, .05, ''); k.pop(); }
}
const SIGN = [-2646.2, -1649.4], SA = PI + .13;
const beds = () => { const L = { geranium: [], boxball: [], bush: [] }; for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; if (abs(sin(a / 2)) < .3) continue; const p = [WRI[0] + sin(a) * 1.75, WRI[1] - cos(a) * 1.6]; L.geranium.push([p[0], W.h(...p), p[1], a, 1.1]); } for (const [x, z] of [[-2657.4, -1645.6], [-2657.9, -1637], [-2650.4, -1644.8], [-2651.4, -1634.6]]) if (free(x, z, .2)) L.boxball.push([x, W.h(x, z), z, x, .8]); return L; };

const FRONT = () => [P.to(-4.4, 0), P.to(-4.4, 15.7), P.to(49, 15.7), P.to(49, 0)];
export const clear = cleared([[-2500.5, -1688.7, .6], [-2494.7, -1676.4, .6], [-2470.7, -1669.6, .6], [-2489.3, -1674.6, .6], [-2545.8, -1689.6, .6]], () => {     // four sheds and a brick block that the map no longer has
  const lay = (k, Q) => { const n = W.ground.length; lawn(Q); W.ground[n].k = k; }, sq = FRONT();
  lay(3, sq); lay(3, [A.to(-1, 8.6), A.to(-1, 12.8), A.to(65, 12.8), A.to(65, 8.6)]); lay(3, [A.to(23.3, 0), A.to(23.3, 9), A.to(40.6, 9), A.to(40.6, 0)]); lay(3, [A.to(47.2, 0), A.to(47.2, 9), A.to(65, 9), A.to(65, 0)]); lay(1, [A.to(1, .3), A.to(1, 8.6), A.to(23.3, 8.6), A.to(23.3, .3)]); lay(1, [A.to(40.6, .3), A.to(40.6, 8.6), A.to(47.2, 8.6), A.to(47.2, .3)]);
  lay(3, [[-2572.6, -1713.5], [-2531, -1702.8], [-2537.2, -1678.6], [-2578.4, -1689.3]]);     // the court round the theatre
  const inA = (x, z) => { const [u, v] = A.from(x, z); return u > 23 && u < 40.8 && v > -1 && v < 9 || u > 46.5 && u < 64 && v > -1 && v < 9; };
  const bare = (x, z) => within(sq, x, z) || inA(x, z), mine = (x, z) => within(ALL, x, z), F = W.treeless;
  fell((x, z) => bare(x, z) || mine(x, z), [[-2600, -1745, 60], [-2540, -1735, 50], [-2657, -1622, 62]]); W.treeless = (x, z) => x < -2505 && x > -2632 && z < -1715 && z > -1766 && bare(x, z) || !!F?.(x, z);
  // old, shady trees: planes and limes with a few pines; closer together behind the fence
  const R = rand(9191), L = [], ok = (x, z, m) => !L.some(q => hypot(q[0] - x, q[1] - z) < m);
  for (let x = -2700; x < -2614; x += 6.4) for (let z = -1658; z < -1587; z += 6.4) { const X = x + (R() - .5) * 4.6, Z = z + (R() - .5) * 4.6, k = [64, 32 + 12, 64 + 12, 32 + 11, 64 + 1, 32 + 2, 32 + 5, 64 + 12][R() * 8 | 0]; if (!within(ALL, X, Z) || !free(X, Z, 1.1) || inHouse(X, Z) || inHouse(X + 2, Z) || inHouse(X - 2, Z) || seg(X, Z, FENCE) < 1.3 || within(grow(PLAY, 1.6), X, Z) || within(grow(FOUNT, 2.4), X, Z) || hypot(X - WRI[0], Z - WRI[1]) < 4 || hypot(X - SIGN[0], Z - SIGN[1]) < 3 || X > -2646 && X < -2632 && Z > -1637 && Z < -1625 || !ok(X, Z, 5.2)) continue; L.push([X, Z, k]); }
  trees(L); parkTrees = L.length;
});
export let parkTrees = 0;
export function build(ctx) {
  const { group, tex, solids, place } = ctx, wall = (Q, r = .2) => { for (let i = 1; i < Q.length; i++) stopWall(solids, Q[i - 1], Q[i], r); }; CAM.y = W.h(CAM.x, CAM.z); PARK.y = W.h(PARK.x, PARK.z);
  group.add(new Spot({ ...CAM, make: campus, plants }, tex)); group.add(new Spot({ ...PARK, make: park, plants: beds }, tex)); paint();
  const F = floor0(), B = [], add = (i, f, a, u, y, v, w, h) => B.push([i, f, a, u, y, v, w, h]);
  for (const [i, a, b] of SHOPS) add(i, P, PA, (a + b) / 2, F + 4.15, -1, min(b - a, 8) - .3, .95); for (const [i, a, b] of WSH) add(i, WS, WA, (a + b) / 2, F + 4.15, -1, min(b - a, 8) - .3, .95);
  const Y = terY(), q = A.to(31.9, 1.2); add(9, A, AA, 55.4, Y + 3.75, .19, 4.6, .82); add(11, A, AA, 55.4, Y + 2.36, 3.53, 3.6, .22); add(10, A, AA, 31.9, W.h(...q) + .08 + 4.82, .74, 9.2, .56);
  const nf = local(WRI[0], WRI[1], PI + .15), yw = W.h(...WRI); add(12, nf, PI + .15, 0, yw + 1.75, .375, .76, .06); const sf = local(...SIGN, SA), ys = W.h(...SIGN); add(13, sf, SA, 0, ys + 1.34, .06, 1.84, .27); add(13, local(...SIGN, SA + PI), SA + PI, 0, ys + 1.34, .06, 1.84, .27);
  const m = new T.Mesh(boards(B), sheet); m.name = 'w9ilia signs'; signs = m; group.add(m);
  const to = (f, L) => L.map(p => f.to(...p)); wall(to(P, [[U0 - .2, V1], [S0, V1]])); wall(to(P, [[S0, V1], [S0, V1 + 4.2], [S1, V1 + 4.2], [S1, V1], [U1, V1], [U1, 0]]));
  wall(to(A, [[TER[0], 0], [TER[0], TER[2]], [TER[1], TER[2]], [TER[1], 0]])); for (const [s, e] of FEN) wall(to(A, [[s, 0], [s, 8.7], [e, 8.7], [e, 0]])); wall([...FOUNT, FOUNT[0]], .25); wall(FENCE); solids.push([...WRI, 1.5], [-2508.2, -1716.4, 1.2], [-2676.4, -1636.6, 1.3], [...SIGN, .9]);
  place('iliapark', -2650, -1628, W.h(-2650, -1628));
}
let signs = null;
export function update(t, eye) { if (sheet) sheet.emissiveIntensity = shared.uNight.value * .75; if (eye && signs) signs.visible = hypot(eye.x + 2595, eye.z + 1700, max(0, eye.y - 540)) < 300; }
