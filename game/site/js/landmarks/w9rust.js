// The First Classical Gymnasium, Rustaveli 10, with its forecourt: the middle block with seven arches, clock gable and balustrade, two low links under red roofs, two long wings that reach out to the avenue;
// broad steps from the pavement, the terrace, beds, cedars, retaining walls. Ilia and Akaki themselves come from tools/lm_parl_build.mjs (parliament.js shows them).
// Outline: OpenStreetMap way 25699483. Looks: street photographs of 2023-2024. Notes: notes/w9rust.md. Local frame: x to the right for somebody on the avenue looking at the front, z out to the avenue, y = 0 at the door.
import { W, along, deckY } from '../world.js';
import { Spot, cleared, local, trees, lawn, bench } from './stadium.js';
import { fell } from './oldchurches.js';
import { sign } from './iveria.js';
import { wall as stopWall, deck } from '../solids.js';
import { spot } from '../glow.js';

const { hypot, sin, cos, PI, max, min, round, abs, atan2 } = Math;
export const ids = ['gymnasium1'];
const G = { x: -298.75, z: -471.05, y: 436.6, a: 2.0438 }, L = local(G.x, G.z, G.a), land = (x, z) => W.h(...L.to(x, z)) - G.y;
const TER = -1.6, FOOT = -3.28;       // terrace with the monument; pavement of the avenue
const ST = { x0: -13.6, x1: 16.6, z0: 40.5, z1: 48.5 };
// [ax, az, bx, bz, kind], going round so that the wall looks to the right hand side of the way: c middle block, l link, w wing (e its end on the avenue)
const OUT = [[-42.9, 27.3, -24.6, 27.3, 'e'], [-24.6, 27.3, -24.6, -2.8, 'w'], [-24.6, -2.8, -11.3, -2.8, 'l'], [-11.3, -2.8, -11.3, 0, 'c'], [-11.3, 0, 11.3, 0, 'C'], [11.3, 0, 11.3, -2.8, 'c'], [11.3, -2.8, 25.3, -2.8, 'l'], [25.3, -2.8, 25.3, 27.1, 'w'], [25.3, 27.1, 43.3, 27.1, 'e'], [43.3, 27.1, 43.3, -38.8, 'w'], [43.3, -38.8, 24.3, -38.8, 'w'], [24.3, -38.8, 24.3, -26.2, 'w'], [24.3, -26.2, 5.3, -26.2, 'l'], [5.3, -26.2, 5.3, -32.5, 'l'], [5.3, -32.5, -5.3, -32.5, 'l'], [-5.3, -32.5, -5.3, -26.2, 'l'], [-5.3, -26.2, -24.5, -26.2, 'l'], [-24.5, -26.2, -24.5, -38.8, 'w'], [-24.5, -38.8, -42.9, -38.8, 'w'], [-42.9, -38.8, -42.9, 27.3, 'w']];
const inYard = (x, z) => x > -25 && x < 25.6 && z > -3 && z < 41 || x > -42 && x < 44 && z > 27 && z < 41, inHouse = (x, z) => abs(x) < 43.5 && z > -39 && z < 27.5 && !(abs(x) < 24.6 && z > -2.8);

export const clear = cleared([[-304, -468.6, 4]], () => {
  const R = 72, { X0, Z0, C, NX, H } = W; for (let j = Math.floor((G.z - R - Z0) / C); j <= (G.z + R - Z0) / C; j++) for (let i = Math.floor((G.x - R - X0) / C); i <= (G.x + R - X0) / C; i++) {
    const [x, z] = L.from(X0 + i * C, Z0 + j * C), k = j * NX + i; if (inHouse(x, z) && abs(x) < 36 && z > -28) { H[k] = min(H[k], G.y - .3); continue; }
    if (z > -2.8 && z < 41 && abs(x) < 26) H[k] = z > 17 ? G.y + TER - .14 : G.y + TER - .14 + min(1, (17 - z) / 12) * 1.45; else if (z >= 27 && z < 41 && x > -40 && x < 44) H[k] = min(H[k], G.y + TER + (x < 0 ? (-x - 26) * .07 : -.14)); else if (z >= 41 && z < 60 && x > -17 && x < 44) H[k] = min(H[k], G.y + FOOT - (x < 24 && z < 57 ? .16 : .02)); }
  carpark();
  const mine = (x, z) => { const q = L.from(x, z); return inYard(...q) || q[0] > -15 && q[0] < 18 && q[1] > 40 && q[1] < 49; }, old = W.treeless; fell(mine, [[G.x, G.z, 70]]); W.treeless = (x, z) => abs(x + 290) < 75 && abs(z + 478) < 75 && mine(x, z) || !!old?.(x, z);
  for (const g of W.ground) if (g.k === 1 && g.box[0] > -330 && g.box[2] < -255 && g.box[1] > -525 && g.box[3] < -435 && mine((g.box[0] + g.box[2]) / 2, (g.box[1] + g.box[3]) / 2)) g.k = 3; // the map's own beds: they would plant hedges of their own
  const lay = (k, P) => { const n = W.ground.length; lawn(P.map(p => L.to(...p))); W.ground[n].k = k; };
  lay(3, [[-24.4, -2.6], [25.2, -2.6], [25.2, 27.2], [43.2, 27.2], [43.2, 48], [-14, 48], [-14, 38], [-42, 38], [-42, 27.4], [-24.4, 27.4]]); lay(1, [[-24.4, -2.4], [-8, -2.4], [-8, 6], [-10, 18], [-15, 27], [-15, 32.6], [-41, 32.6], [-41, 27.6], [-24.4, 27.4]]); lay(1, [[4.4, 6], [12, -2.4], [25, -2.4], [25, 27.4], [43, 27.4], [43, 41], [17.4, 41], [17.4, 27], [8, 18]]);
  // no footway of the map runs through the beds: hedges and benches follow this plan, not that one
  for (const e of W.edges) if (e.c > 8 && !e.tu && !e.br && e.L < 40 && abs(e.P[0] + 285) < 45 && abs(e.P[1] + 480) < 50) { const m = L.from((e.P[0] + e.P[2 * e.k - 2]) / 2, (e.P[1] + e.P[2 * e.k - 1]) / 2); if (inYard(...m) || abs(m[0]) < 16 && m[1] > 38 && m[1] < 48) { e.th = true; if (e.c === 14) e.c = 11; } }
  trees([[14.5, 21.5, 43], [20.5, 14, 44], [21.5, 32, 43], [33, 33, 44], [-17, 20, 43], [-20, 11, 44], [-23, 31, 37], [-33, 30.6, 43], [15, 6, 37], [-15.5, 4.5, 37], [38.5, 37.5, 37]].map(([x, z, k]) => [...L.to(x, z), k]));
});

// The square beside the Radisson: the survey still carries the bulk of the old hall as dunes round the car park; between the lobby's level and the avenue the land lies in one even fall
function carpark() { const { X0, Z0, C, NX, H } = W, free = []; for (let x = -720; x <= -670; x += 10) for (let z = -1150; z <= -1100; z += 10) free.push(round((z - Z0) / C) * NX + round((x - X0) / C)); for (let n = 0; n < 160; n++) for (const k of free) H[k] += ((H[k - 1] + H[k + 1] + H[k - NX] + H[k + NX]) / 4 - H[k]) * 1.5; }
// The garage road below it: a white line along both kerbs [edge, from metre, to metre]
const LINED = [[39177, 0, 148], [39181, 0, 110], [39182, 0, 40], [39183, 0, 49], [132715, 0, 16]], GR = { x: -650, z: -1130, y: 431 };
function* lines(k, near) { if (!near) return; const o = [0, 0, 0, 0]; k.s('paint', 0xb9b7ae); for (const [i, a, b] of LINED) { const e = W.edges[i]; if (!e?.Y || !e.un || hypot(e.P[0] + 650, e.P[1] + 1130) > 120) continue; const n = max(2, round((min(b, e.L) - a) / 3)), S = []; for (let j = 0; j <= n; j++) { const s = a + (min(b, e.L) - a) * j / n; along(e, s, o); S.push([...o, deckY(e, s) + .09 - GR.y]); } for (let j = 1; j <= n; j++) for (const g of [-1, 1]) { const p = (q, u) => [q[0] - q[3] * u - GR.x, q[4], q[1] + q[2] * u - GR.z], u = g * (e.w / 2 - .32); k.q(p(S[j - 1], u - .06), p(S[j], u - .06), p(S[j], u + .06), p(S[j - 1], u + .06), [0, 1, 0]); } yield; } }

// ---------- the walls. Everything in one storey bay: base, rusticated floor, tall floor
const CREAM = 0xe2d8c0, TRIM = 0xefe8d6, BASE = 0xe9e6de, PLINTH = 0x77736b, FR = 0x4b3a2e, F1 = 3.35, F2 = 7.85, F3 = 13.1, FL = 11.9, GL = .1;
const courses = (k, a, b, y0, y1, d = .05, h = .52) => { if (b - a < .15) return; const n = max(1, round((y1 - y0) / h)), s = (y1 - y0) / n; for (let i = 0; i < n; i++) k.box(a, b, y0 + i * s + .035, y0 + (i + 1) * s - .035, 0, d, 'k'); };
const bow = (k, x, y, r, w, d, n = 10, a0 = 0, a1 = PI) => { for (let i = 0; i < n; i++) { const p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n, g = (a, m, z) => [x + cos(a) * m, y + sin(a) * m, z], m = (p + q) / 2; k.q(g(p, r, d), g(p, r + w, d), g(q, r + w, d), g(q, r, d), [0, 0, 1]).q(g(p, r + w, 0), g(p, r + w, d), g(q, r + w, d), g(q, r + w, 0), [cos(m), sin(m), 0]); } };
const disc = (k, x, y, r, z, n = 20) => { for (let i = 0; i < n; i++) { const p = i / n * 2 * PI, q = (i + 1) / n * 2 * PI; k.q([x, y, z], [x + cos(p) * r, y + sin(p) * r, z], [x + cos(q) * r, y + sin(q) * r, z], [x, y, z], [0, 0, 1]); } };
function front(k, near, [ax, az, bx, bz, kind]) {
  const len = hypot(bx - ax, bz - az), h = len / 2, C = kind === 'C' || kind === 'c', link = kind === 'l', T = link ? FL : F3, n = kind === 'C' ? 7 : max(1, round(len / (link ? 2.8 : 3.3))), w = len / n, seen = kind === 'C' || kind === 'e' || az > -4 && bz > -4 || abs(ax) > 42 && abs(bx) > 42;
  const at = s => { const t = (s + h) / len, x = ax + (bx - ax) * t, z = az + (bz - az) * t, nx = -(bz - az) / len, nz = (bx - ax) / len; return min(land(x + nx * .8, z + nz * .8), land(x + nx * .1, z + nz * .1)); }, hi = s => { const t = (s + h) / len, x = ax + (bx - ax) * t, z = az + (bz - az) * t, nx = -(bz - az) / len, nz = (bx - ax) / len; return land(x + nx * 1.2, z + nz * 1.2); };
  k.push((ax + bx) / 2, 0, (az + bz) / 2, atan2(-(bz - az), bx - ax)); const blind = len < 3.1;
  for (let j = 0; j < n; j++) {
    const x = -h + w * (j + .5), lo = min(at(x - w / 2), at(x), at(x + w / 2)) - .9, g = max(hi(x - .8), hi(x + .8)), door = kind === 'C' && j === 3, ok = (y) => !blind && y > g + .25; k.push(x, 0, 0); const a = -w / 2, b = w / 2, ww = kind === 'C' ? 1.42 : link ? 1.2 : 1.45;
    k.s('ashlar', PLINTH).q([a, lo, .12], [b, lo, .12], [b, .1, .12], [a, .1, .12], [0, 0, 1]).q([a, .1, .12], [b, .1, .12], [b, .16, 0], [a, .16, 0], [0, 1, 0]);
    k.s('plaster', C ? BASE : CREAM, GL).pan(a, b, .1, F1, door ? { x: 0, y: .1, w: 1.7, h: 2.75, d: .4, fill: 'door', fr: FR, dr: 0x4a2f20, trim: near && .2, tc: TRIM } : ok(1) ? { x: 0, y: 1, w: ww * .92, h: 1.55, d: .28, fill: 'win', fr: FR, mul: 1, trim: near && seen && .12, tc: TRIM } : null);
    k.pan(a, b, F1, F2, ok(F1 + 1) ? { x: 0, y: F1 + 1.05, w: ww, h: 2.25, d: .3, fill: 'win', fr: FR, mul: 1, trim: near && .15, tc: TRIM } : null);
    k.pan(a, b, F2, T, ok(F2 + .8) ? { x: 0, y: F2 + .95, w: ww, h: link ? 2.1 : 3.05, arch: !link && near, d: .3, fill: 'win', fr: FR, mul: 1, trim: near && .16, tc: TRIM } : null);
    if (near && !blind) { k.s('plaster', TRIM, GL); if (seen && !link && F1 + 1 > g) { const e = ww / 2 + .2; courses(k, a, -e, F1 + .3, F2 - .3); courses(k, e, b, F1 + .3, F2 - .3); }
      if (!link && ok(F2 + .8)) { const y = F2 + 4 - ww / 2; bow(k, 0, y, ww / 2 + .34, .16, .24, 8, .28, PI - .28); if (seen) { for (const s of [-1, 1]) k.box(s * (w / 2 - .02) - .2, s * (w / 2 - .02) + .2, F2 + .35, T - .55, 0, .13, 'k').box(s * (w / 2 - .02) - .27, s * (w / 2 - .02) + .27, T - .85, T - .55, 0, .2, 'k'); k.box(-ww / 2 - .1, ww / 2 + .1, F2 + .42, F2 + .78, 0, .06, 'k'); } } }
    k.pop(); }
  // string courses, cornice with its blocks
  const e = .001; k.s('plaster', TRIM, GL).box(-h - e, h + e, F1 - .12, F1 + .14, 0, .14, near ? 'k' : 'kb').box(-h - .05, h + .05, F2 - .16, F2 + .2, 0, .2, near ? 'k' : 'kb').box(-h - .1, h + .1, T - .5, T - .3, 0, .13, 'k').box(-h - .42, h + .42, T + .3, T + .62, 0, .46, 'k').box(-h - .5, h + .5, T + .62, T + .78, 0, .56, 'k'); k.s('plaster', CREAM, GL).q([-h, T, 0], [h, T, 0], [h, T + .3, .0], [-h, T + .3, .0], [0, 0, 1]); if (near) { k.s('plaster', TRIM, GL); const m = round(len / .62); for (let i = 0; i < m; i++) { const x = -h + len * (i + .5) / m; k.box(x - .11, x + .11, T + .06, T + .3, 0, .36, 'k'); } }
  if (kind === 'C') middle(k, near, h, w, T + .78); if (kind === 'e') gable(k, near, h, T + .78); k.pop();
}
// Balustrade on pedestals, the gable with the clock and two urns, the balcony over the door
function middle(k, near, h, w, y) {
  const urn = x => { k.s('plaster', TRIM, GL).lathe(x, .02, [[.16, y + 1.45], [.1, y + 1.6], [.27, y + 1.85], [.3, y + 2], [.12, y + 2.12], [.06, y + 2.35], [0, y + 2.4]], near ? 10 : 5, { soft: 1 }); };
  k.s('plaster', TRIM, GL).box(-h - .05, h + .05, y, y + .2, -.36, .12).box(-h - .05, h + .05, y + 1.02, y + 1.2, -.36, .14, ''); for (let i = 0; i <= 7; i++) { const x = -h + w * i; if (abs(x) < 2) continue; k.box(x - .3, x + .3, y + .2, y + 1.36, -.4, .18); if (i % 7 === 0) urn(x); }
  if (near) for (let i = 0; i < 7; i++) { if (i === 3) continue; for (let j = 0; j < 8; j++) { const x = -h + w * i + .48 + (w - .96) * j / 7; k.lathe(x, -.12, [[.09, y + .2], [.1, y + .3], [.05, y + .42], [.12, y + .66], [.05, y + .9], [.09, y + 1.02]], 6, { soft: 1 }); } } else k.box(-h, h, y + .2, y + 1.02, -.2, -.05);
  k.s('plaster', CREAM, GL).box(-1.75, 1.75, y, y + 2.15, -.5, .16); k.s('plaster', TRIM, GL).box(-2, 2, y + 2.15, y + 2.36, -.6, .3); k.prism([[-1.5, y + 2.36], [1.5, y + 2.36], [1.1, y + 2.78], [.5, y + 3.02], [0, y + 3.1], [-.5, y + 3.02], [-1.1, y + 2.78]], -.45, .2); for (const s of [-1, 1]) { k.box(s * 1.62 - .22, s * 1.62 + .22, y, y + 2.15, 0, .28, 'k'); urn(s * 2.35); } k.lathe(0, -.1, [[.16, y + 3.05], [.24, y + 3.3], [.06, y + 3.5], [0, y + 3.95]], 8);
  k.s('paint', 0xf0ece0, .35); disc(k, 0, y + 1.15, .66, .19); if (near) { k.s('plaster', TRIM, GL); bow(k, 0, y + 1.15, .66, .16, .27, 20, 0, 2 * PI); k.s('dark', 0x1c1a18); for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; k.bar([cos(a) * .5, y + 1.15 + sin(a) * .5, .2], [cos(a) * .6, y + 1.15 + sin(a) * .6, .2], .035, 3); } k.bar([0, y + 1.15, .21], [.25, y + 1.42, .21], .05, 3).bar([0, y + 1.15, .21], [-.05, y + 1.65, .21], .035, 3); }
  k.s('concrete', 0xcfc7b4).box(-1.7, 1.7, F2 + .02, F2 + .2, 0, 1.15, 'k'); if (near) { for (const s of [-1, 1]) k.box(s * 1.35 - .12, s * 1.35 + .12, F2 - .55, F2 + .02, 0, .7, 'k'); k.s('metal', 0x25262a).box(-1.65, 1.65, F2 + 1.1, F2 + 1.16, 1.06, 1.12, ''); for (const s of [-1, 1]) k.box(s * 1.62 - .03, s * 1.62 + .03, F2 + 1.1, F2 + 1.16, 0, 1.12, ''); for (let i = 0; i <= 24; i++) k.bar([-1.62 + i * .135, F2 + .2, 1.09], [-1.62 + i * .135, F2 + 1.1, 1.09], .022, 3); for (const s of [-1, 1]) for (let i = 1; i < 8; i++) k.bar([s * 1.62, F2 + .2, i * .135], [s * 1.62, F2 + 1.1, i * .135], .022, 3); }
}
function gable(k, near, h, y) { const P = [[-h * .52, y]]; for (let i = 0; i <= 12; i++) { const a = PI * (1 - i / 12); P.push([cos(a) * h * .42, y + .75 + sin(a) * 1.5]); } P.push([h * .52, y]); k.s('plaster', CREAM, GL).prism(P, -.5, .12); k.s('plaster', TRIM, GL); for (let i = 1; i < 13; i++) { const [a, b] = [P[i], P[i + 1]]; k.bar([a[0], a[1], .05], [b[0], b[1], .05], .3, 4); } k.box(-h, h, y, y + .28, -.4, .1); if (near) { bow(k, 0, y + 1.15, .42, .13, .2, 14, 0, 2 * PI); k.s('glass', 0x46505a); disc(k, 0, y + 1.15, .42, .13); } k.s('metal', 0x3a3d3e).lathe(0, -.1, [[.2, y + 2.2], [.1, y + 2.5], [.16, y + 2.65], [.03, y + 2.85], [0, y + 3.6]], 6).bar([-.22, y + 3.2, -.1], [.22, y + 3.2, -.1], .05, 3); for (const s of [-1, 1]) k.s('plaster', TRIM, GL).box(s * (h - .4) - .4, s * (h - .4) + .4, y, y + .9, -.7, .1); }
const hip = (k, x0, x1, z0, z1, y, rise, m, c) => { k.s(m, c); const w = x1 - x0, d = z1 - z0, r = min(w, d) / 2, A = [x0, y, z1], B = [x1, y, z1], C = [x1, y, z0], D = [x0, y, z0], up = [0, 1, 0], [P, Q] = w > d ? [[x0 + r, y + rise, (z0 + z1) / 2], [x1 - r, y + rise, (z0 + z1) / 2]] : [[(x0 + x1) / 2, y + rise, z1 - r], [(x0 + x1) / 2, y + rise, z0 + r]]; if (w > d) k.q(A, B, Q, P, up).q(C, D, P, Q, up).q(B, C, Q, Q, up).q(D, A, P, P, up); else k.q(A, B, P, P, up).q(B, C, Q, P, up).q(C, D, Q, Q, up).q(D, A, P, Q, up); };
function* house(k, near) {
  k.ao = near ? (x, y) => .8 + .2 * min(1, max(0, (y + 1.5) / 4)) : null; for (const e of OUT) { front(k, near, e); yield; } k.ao = null;
  hip(k, -43.4, -24.1, -39.3, 27.8, F3 + .76, 3.1, 'tin', 0x8d918d); hip(k, 24.8, 43.8, -39.3, 27.6, F3 + .76, 3.1, 'tin', 0x8d918d); hip(k, -26, 26, -26.7, -2.3, FL + .76, 3, 'tiles', 0xb4633f); hip(k, -5.8, 5.8, -33, -20, FL + .74, 2.2, 'tiles', 0xb4633f); yield;
  // the middle block stands higher than its links: its own sides and back above their roofs
  k.s('plaster', CREAM, GL).box(-11.3, 11.3, FL, F3 + .78, -13, -.02, 'bf'); hip(k, -11.4, 11.4, -13.1, -.3, F3 + .76, 1.6, 'tin', 0x8d918d); for (const s of [-1, 1]) k.s('plaster', CREAM, GL).q([s * 24.7, FL, -2.7], [s * 24.7, FL, -26.3], [s * 24.7, F3 + .7, -26.3], [s * 24.7, F3 + .7, -2.7], [-s, 0, 0]);
  if (near) { k.s('brick', 0x9a6a50); for (const [x, z, y] of [[-33.5, 8, 15.6], [-33.5, -16, 15.6], [34.2, 6, 15.6], [34.2, -20, 15.6], [-16, -14, 14.2], [16, -14, 14.2]]) k.box(x - .45, x + .45, y - 1, y + 2.2, z - .7, z + .7).box(x - .55, x + .55, y + 2.2, y + 2.36, z - .8, z + .8, ''); k.s('metal', 0x7d817e); for (const [x, z] of [[-24.5, 27.45], [25.2, 27.25], [-11.2, .1], [11.2, .1]]) k.bar([x, TER + .3, z], [x, F3, z], .11, 5); }
  // the low light board beside the door with two lamps
  if (near) { k.s('metal', 0x26282a); for (const s of [-1, 1]) k.box(s * 1.35 - .1, s * 1.35 + .1, 2.2, 2.65, .02, .22, ''); k.s('lamp', 0xffe9c4); k.r = .7; for (const s of [-1, 1]) k.box(s * 1.35 - .07, s * 1.35 + .07, 2.25, 2.6, .22, .25, 'k'); k.r = 0; } yield;
}
// ---------- the forecourt
const STONE = 0x9b978d, DARKST = 0x7d7a72;
function stairs(k, near, x0, x1, za, ya, zb, yb, n, land2 = 0) {      // from (za, ya) below up to (zb, yb); land2: depth of a landing half way
  const run = (abs(za - zb) - land2) / n, r = (yb - ya) / n, half = n / 2; for (let i = 0; i < n; i++) { const z1 = za - run * i - (land2 && i >= half ? land2 : 0), z0 = i === n - 1 ? zb - .02 : za - run * (i + 1) - (land2 && i >= half - 1 ? land2 : 0), y = ya + r * (i + 1); k.s('concrete', STONE).box(x0, x1, y - r - (i ? .02 : .6), y, z0, z1, 'bk'); if (near) k.s('concrete', DARKST).box(x0, x1, y - r + .012, y - .035, z1 - .02, z1 + .006, 'bktrl'); if (land2 && i === half - 1) k.s('pave', 0xa8a49a).box(x0, x1, y - .02, y + .004, z0, z1 - .42, 'bkfrl'); }
}
const kerbBox = (k, x0, x1, z0, z1, y0, y1, c = 0x8f8b81, t = .3) => { k.s('ashlar', c).box(x0, x1, y0, y1, z1 - t, z1).box(x0, x1, y0, y1, z0, z0 + t).box(x0, x0 + t, y0, y1, z0 + t, z1 - t, 'bfk').box(x1 - t, x1, y0, y1, z0 + t, z1 - t, 'bfk'); };
// a wall along x at z, its top never below the land behind it
function bank(k, near, x0, x1, z, t, rise, c = 0x9a958a) { const n = near ? max(1, round((x1 - x0) / 3)) : 2; for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, y = max(land(a, z - 1), land(b, z - 1), land(a, z + .6), land(b, z + .6)) + rise, lo = min(land(a, z + .8), land(b, z + .8)) - .7; k.s('ashlar', c).box(a, b, lo, y, z - t / 2, z + t / 2, 'b'); k.s('concrete', 0xb2ada1).box(a - .01, b + .01, y, y + .12, z - t / 2 - .06, z + t / 2 + .06, near ? '' : 'b'); } }
const BED = { x0: -5.6, x1: 6.4, z0: 21.4, z1: 30.2 };
function* court(k, near) {
  stairs(k, near, ST.x0, ST.x1, ST.z1, FOOT, ST.z0, TER, 10, 2.6); for (const [x0, x1] of [[ST.x0 - .5, ST.x0], [ST.x1, ST.x1 + .5]]) k.s('ashlar', 0x9a958a).box(x0, x1, FOOT - .6, TER + .1, ST.z0 - .2, ST.z0 + 3, 'b').box(x0, x1, FOOT - .6, TER - .72, ST.z0 + 3, ST.z1 - 1.2, 'b'); yield;
  k.s('pave', 0xa19d94).box(ST.x0 - .5, ST.x1 + .5, TER - .7, TER, 16.4, ST.z0, 'b').box(-11.2, 11.2, -.9, -.02, .12, 5.4, 'bk').box(-8.4, 5, -1.6, TER - .002, 15, 16.5, 'b'); if (near) k.s('ashlar', 0x7a5f59).box(-13, 16, TER, TER + .006, 33.2, 34, 'bklrf').box(-13, 16, TER, TER + .006, 37.4, 38.2, 'bklrf'); stairs(k, near, -6, 2, 16.4, TER, 5.4, -.02, 10); for (const x of [-6.35, 2]) { k.s('ashlar', 0x97928a); for (let i = 0; i < 3; i++) k.box(x, x + .35, TER - .8, TER + .38 + (i + 1) * .53, 16.4 - 11 * (i + 1) / 3, 16.4 - 11 * i / 3, 'b'); } yield;
  // the bed round the poets, its kerb and clipped balls; low iron hoops round the lawns
  kerbBox(k, BED.x0, BED.x1, BED.z0, BED.z1, TER - .2, TER + .48); k.s('rough', 0x4f6530).box(BED.x0 + .3, BED.x1 - .3, TER, TER + .4, BED.z0 + .3, BED.z1 - .3, 'b'); yield;
  bank(k, near, 17.1, 43.2, 41, .5, .45); bank(k, near, 17.1, 43.2, 38.4, .4, .75, 0x6f746f); bank(k, near, -41, -14.1, 38.6, .5, .5); bank(k, near, -41, -14.1, 33, .4, .35, 0x6f746f); yield;
  if (near) { k.s('metal', 0x2a2d2c); for (const [a, b] of [[[17.4, 27], [17.4, 37.9]], [[8.2, 17.6], [17.4, 27]], [[-9.6, 17.6], [-15, 27]], [[-15, 27], [-15, 32.4]]]) { const l = hypot(b[0] - a[0], b[1] - a[1]), n = round(l / .55); for (let i = 0; i < n; i++) { const P = t => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return [x, max(land(x, z), TER - .05), z]; }, p = P(i / n), q = P((i + 1) / n), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + .42, (p[2] + q[2]) / 2]; k.bar(p, [p[0], p[1] + .3, p[2]], .03, 3).bar([p[0], p[1] + .3, p[2]], m, .03, 3).bar(m, [q[0], q[1] + .3, q[2]], .03, 3); } } } yield;
  if (near) { for (const [x, z, a] of [[-17.3, 36.4, PI], [-25.2, 36.4, PI], [-31.7, 36.2, PI]]) bench(k, x, land(x, z), z, 0); for (const [x, z, a] of [[-10.5, 24, PI / 2], [11.5, 24.5, -PI / 2]]) bench(k, x, TER, z, a); // the tall information post by the steps
    k.s('paint', 0xe9ebea).box(-12.6, -11.5, TER, TER + 2.9, 38.4, 38.65, 'b'); k.s('dark', 0x202428).box(-12.45, -11.65, TER + .8, TER + 2.6, 38.65, 38.67, 'k'); } yield;
}
const plants = () => { const P = { boxball: [], hedge: [], bush: [], tuft: [] }, put = (kind, x, z, y, s, r = 0) => { const [X, Z] = L.to(x, z); P[kind].push([X, G.y + y, Z, r + G.a, s]); };
  for (let i = 0; i < 5; i++) for (const s of [0, 1]) put('boxball', s ? 3.6 + i * .58 : -2.8 - i * .58, 29.2 - i * 1.6, TER + .36, .85, i); for (let i = 0; i < 10; i++) put('hedge', -4.5 + i * 1.1, 21.9, TER + .36, 1.1);
  for (let i = 0; i < 20; i++) { const x = 18.4 + i * 1.25; put('bush', x, 39.7, land(x, 39.7) - .05, .9 + .3 * abs(sin(i * 2.3)), i * 2); } for (let i = 0; i < 18; i++) { const x = -15.6 - i * 1.4; put(i % 3 ? 'hedge' : 'bush', x, 32, land(x, 32) - .05, 1, i % 3 ? 0 : i); }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const x = s * (12.6 + i * 1.3), z = -1.2 + .5 * sin(i * 3); put('bush', x, z, land(x, z) - .1, 1 + .4 * abs(sin(i * 1.7)), i); } for (let i = 0; i < 11; i++) for (const s of [-1, 1]) { const x = s * 23.4, z = 2 + i * 2.2; put('bush', x, z, land(x, z) - .1, .9 + .5 * abs(sin(i * 2.9 + s)), i); } return P; };

export function build(ctx) {
  const { group, tex, solids } = ctx, q = { x: G.x, z: G.z, y: G.y, a: G.a, r: 48, show: 330, make: house }, d = { x: G.x, z: G.z, y: G.y, a: G.a, r: 48, show: 210, make: court, plants }; group.add(new Spot(q, tex), new Spot(d, tex), new Spot({ ...GR, a: 0, r: 80, show: 150, make: lines }, tex));
  const s = sign('თბილისის კლასიკური გიმნაზია', 8.6, .46, { color: 0x3a332c }), p = L.to(0, .2); s.position.set(p[0], G.y + F1 - .42, p[1]); s.rotation.y = G.a; group.add(s);
  const line = (a, b, r = .3) => stopWall(solids, L.to(...a), L.to(...b), r); for (const [ax, az, bx, bz] of OUT) { const l = hypot(bx - ax, bz - az), nx = (bz - az) / l * .45, nz = -(bx - ax) / l * .45; line([ax + nx, az + nz], [bx + nx, bz + nz], .45); }
  line([17.1, 41], [43.2, 41], .25); line([-41, 38.6], [-14.1, 38.6], .25); for (const x of [ST.x0 - .25, ST.x1 + .25]) line([x, ST.z0], [x, ST.z1 - 1.2], .2); line([17.1, 38.4], [17.1, 41], .2); line([-41, 33], [-14.1, 33], .2); for (const x of [-6.2, 2.2]) line([x, 5.6], [x, 16.2], .15); const B = BED; for (const [a, b] of [[[B.x0, B.z0], [B.x1, B.z0]], [[B.x1, B.z0], [B.x1, B.z1]], [[B.x1, B.z1], [B.x0, B.z1]], [[B.x0, B.z1], [B.x0, B.z0]]]) line(a, b, .15);
  // floors: the broad steps with their landing, the terrace, the way up to the door
  const m = (ST.x0 + ST.x1) / 2, w = ST.x1 - ST.x0, y = v => G.y + v, f = (za, ya, zb, yb, x = m, ww = w) => deck(W, L.to(x, za), L.to(x, zb), ww, y(ya), y(yb)), mid = (FOOT + TER) / 2; f(ST.z1, FOOT, ST.z1 - 2.7, mid); f(ST.z1 - 2.7, mid, ST.z0 + 2.7, mid); f(ST.z0 + 2.7, mid, ST.z0, TER); f(ST.z0, TER, 15, TER); f(16.4, TER, 5.4, -.02, -2, 8); f(5.4, -.02, .2, -.02, 0, 22);
  for (const [x, z, r] of [[0, 26, 11], [0, 2, 9], [-20, 30, 9], [22, 30, 9]]) spot(...L.to(x, z), r);
}
export function update() { }
