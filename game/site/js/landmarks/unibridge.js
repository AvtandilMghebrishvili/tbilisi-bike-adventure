// The Ivane Javakhishvili footbridge over the Vere (red pylon, cables, planters) and the university library house behind it with its fluted concrete crown.
// Plan: OpenStreetMap (ODbL). Look: own reading of street photographs. Notes: notes/z-nuts.md
import * as T from '../../lib/three.module.js';
import { W, rand } from '../world.js';
import { wall as stop } from '../solids.js';
import { Mk, L, skin, Site, spot, labOf } from './chronicle.js';
import { cleared } from './stadium.js';
import { fell } from './oldchurches.js';

export const ids = ['unibridge'];
const X = -6536, Z0 = -2483, Z1 = -2280, ZP = -2400, HW = 3.3, RED = 0xc02a20, LIB = [-6453, -2580];
let E = null; const deckY = z => { if (!E) return 524; const m = E.Y.length - 1, t = Math.max(0, Math.min(1, (z - Z0) / (Z1 - Z0))) * m, i = Math.min(m - 1, t | 0), f = t - i, a = E.P[1] < E.P[2 * E.k - 1] ? j => E.Y[j] : j => E.Y[m - j]; return a(i) * (1 - f) + a(i + 1) * f + .12; };
export const clear = cleared([], () => {
  E = W.edges.find(e => e.br && e.c === 9 && Math.abs(e.P[0] - X) < 2 && [0, e.k - 1].some(j => Math.abs(e.P[2 * j + 1] - Z0) < 3) && [0, e.k - 1].some(j => Math.abs(e.P[2 * j + 1] - Z1) < 3)) || null;
  if (E) E.own = true; // the street layer keeps the floor but draws no deck and no balustrade of its own
  const B = W.b; for (let i = 0; i < B.n; i++) if (B.x[i] > -6492 && B.x[i] < -6398 && B.z[i] < -2512 && B.z[i] > -2650) B.kind[i] = 8;
  fell((x, z) => Math.abs(x - X) < 6 && z > Z0 - 3 && z < Z1 + 3 || x > -6494 && x < -6412 && z > -2651 && z < -2510, [[X, -2430, 60], [X, -2330, 60], [-6453, -2580, 82]]);
});
const bar = (k, a, b, t, t2 = t) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), m = A.clone().add(B).multiplyScalar(.5), e = B.sub(A), l = e.length(); return k.at(...m.toArray(), Math.atan2(e.x, e.z), -Math.asin(e.y / l)).box(t, t2, l); };
// origin: pylon foot at deck height; z as in the world
function bridge(k, y0, rich, ground) {
  const y = z => deckY(z + ZP) - y0, a = Z0 - ZP, b = Z1 - ZP, n = 24, st = (b - a) / n;
  for (let i = 0; i < n; i++) { const p = a + i * st, q = p + st, yp = y(p), yq = y(q); k.lay(L.plain, RED); for (const s of [-1, 1]) bar(k, [s * (HW - .1), yp - .62, p], [s * (HW - .1), yq - .62, q], .3, .95); k.lay(L.plain, 0x8f2620); if (rich) bar(k, [-HW, yp - .8, p], [HW, yp - .8, p], .25, .6); k.lay(L.concrete, 0x9d978b); bar(k, [0, yp - .19, p], [0, yq - .19, q], 2 * HW, .3); }
  // rails: seven grey tubes on white posts that lean in like ribs
  for (const s of [-1, 1]) { const x = h => s * (HW - .02 - .32 * (h / 1.2) ** 2 + .12 * Math.sin(h * 2.6)); k.lay(L.plain, 0x6f7478); for (let i = 0; i < n; i++) { const p = a + i * st, q = p + st; for (const h of rich ? [.16, .34, .52, .7, .88, 1.06, 1.22] : [.5, 1.2]) bar(k, [x(h), y(p) + h, p], [x(h), y(q) + h, q], h > 1.2 || !rich ? .08 : .045); } if (rich) { k.lay(L.plain, 0xdadcdc); for (let z = a + 1; z < b; z += 2) for (let j = 0; j < 4; j++) { const h = j * .31, g = h + .31; bar(k, [x(h), y(z) + h, z], [x(g), y(z) + g, z], .05, .13); } } }
  // the pylon: legs from the valley spread at the deck, close together from half height, tied by plates
  const top = 31, foot = Math.min(ground(-4, 0), ground(4, 0)) - 1.5; k.lay(L.plain, RED); for (const s of [-1, 1]) { bar(k, [s * 4.6, foot, 0], [s * .95, 16, 0], 1.05, .95); bar(k, [s * .95, 15.6, 0], [s * .8, top, 0], .8, .95); } bar(k, [-1.4, 15.9, 0], [1.4, 15.9, 0], .8, 1.1); for (const h of [19.5, 23, 26.5, 29.6]) { k.lay(L.plain, RED); bar(k, [-.8, h, 0], [.8, h, 0], .5, 1); if (rich) { k.lay(L.plain, 0x3a1512); for (const s of [-1, 1]) for (const f of [-1, 1]) k.at(s * .85, h, f * .5).box(.22, .22, .08); } } k.lay(L.concrete, 0x9d968a); for (const s of [-1, 1]) k.at(s * 4.5, foot + .9, 0).box(2.4, 2.6, 2.6);
  k.lay(L.plain, 0xb9bfc3); for (const f of [-1, 1]) for (let i = 0; i < 6; i++) { const z = f < 0 ? a * (i + 1.4) / 7.6 : b * (i + 1.2) / 7.4; for (const s of [-1, 1]) bar(k, [s * .85, 19.5 + i * 2, f * .3], [s * (HW + .05), y(z) - .3, z], rich ? .075 : .1); }
  // big steel tubs with shrubs, thin leaning lamps, benches
  if (rich) for (let z = a + 9, i = 0; z < b - 5; z += 9.4, i++) { const s = i % 2 ? 1 : -1; if (Math.abs(z) < 4) continue; k.lay(L.plain, 0x53585c).at(s * (HW - 1.05), y(z) + .42, z).box(1, .75, 2.3).lay(L.concrete, 0xb5b1a8).at(s * (HW - 1.05), y(z) + .05, z).box(1.15, .12, 2.5); for (const [d, h] of [[-.7, .5], [0, .75], [.68, .58]]) k.lay(L.plain, d ? 0x33472a : 0x3c5230).at(s * (HW - 1.05), y(z) + .78 + h / 2, z + d, d * .5).box(.56, h * .7, .74); if (i % 3 === 0) { k.lay(L.plain, 0x474c50); let q = [s * (HW - .1), y(z + 4), z + 4]; for (let j = 1; j < 7; j++) { const t = j / 6, r = [s * (HW - .1 - 2.2 * t * t), y(z + 4) + 5.2 * Math.sin(t * 1.35), z + 4]; bar(k, q, r, .1 - t * .04); q = r; } k.lay(L.lamp, 0xfff0d0).at(q[0], q[1] - .05, q[2]).box(.5, .06, .16); } if (i % 4 === 1) { k.lay(L.wood, 0x6f4a30).at(-s * (HW - .75), y(z) + .45, z).box(.45, .07, 1.7).lay(L.plain, 0x3b3f42); for (const e of [-.7, .7]) k.at(-s * (HW - .75), y(z) + .22, z + e).box(.4, .42, .06); } }
}
const tubs = () => { const L = [], a = Z0 - ZP, b = Z1 - ZP; for (let z = a + 9, i = 0; z < b - 5; z += 9.4, i++) if (Math.abs(z) >= 4) L.push([(i % 2 ? 1 : -1) * (HW - 1.05), z]); return L; };
// rounded oblong, [x, z] turning so that walls look outward
const round = (x0, x1, z0, z1, r, n = 5) => { const P = []; for (const [cx, cz, a0] of [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 1], [x0 + r, z0 + r, 2], [x1 - r, z0 + r, 3]]) for (let i = 0; i <= n; i++) { const a = (a0 + i / n) * Math.PI / 2; P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return P; };
function library(k, ground, rich) {
  const con = 0xcfc09c, dark = 0xbcae8d, P = (d, r) => round(-38.3 + d, 37.7 - d, -68 + d, 67 - d, r, rich ? 6 : 3), slab = (p, y0, y1, c = con) => { k.at(); k.lay(L.concrete, c).prism(p, y0, y1, { low: .85 }); k.lid(p, y0, -1, .55); }, glass = (p, y0, y1) => { k.at(); const n = p.length; for (let i = 0; i < n; i++) { const q = p[(i + 1) % n], o = p[i], l = Math.hypot(q[0] - o[0], q[1] - o[1]), m = Math.max(1, rich ? Math.round(l / 2.2) : 1); for (let j = 0; j < m; j++) { const A = [o[0] + (q[0] - o[0]) * j / m, o[1] + (q[1] - o[1]) * j / m], B = [o[0] + (q[0] - o[0]) * (j + 1) / m, o[1] + (q[1] - o[1]) * (j + 1) / m]; k.lay(L.glass + k.R() * .98).quad([B[0], y0, B[1]], [A[0], y0, A[1]], [A[0], y1, A[1]], [B[0], y1, B[1]]); if (rich && m > 1) { k.lay(L.concrete, dark).at(A[0], (y0 + y1) / 2, A[1], Math.atan2(-(q[1] - o[1]), q[0] - o[0])).box(.28, y1 - y0, .4); k.at(); } } } };
  let lo = 0; for (const [x, z] of P(0, 1)) lo = Math.min(lo, ground(x, z)); k.at(); k.lay(L.concrete, dark).prism(P(1.5, 5), lo - 1, .6, { low: .8 }); glass(P(3.4, 5), .5, 3.6); slab(P(1.5, 6), 3.6, 6.6); glass(P(4, 6), 6.6, 9.4); slab(P(0, 7), 9.4, 13); glass(P(3, 6), 13, 16); slab(P(.6, 7), 16, 19.4);
  // the crown: a windowless box of upright flutes
  const x0 = -27.5, x1 = 28.4, z0 = -58, z1 = 9, y0 = 21.2, y1 = 34; k.at(); glass([[x1 - 2, z1 - 2], [x0 + 2, z1 - 2], [x0 + 2, z0 + 2], [x1 - 2, z0 + 2]], 19.3, y0); k.lay(L.concrete, con);
  for (const [w, cx, cz, ry] of [[x1 - x0, (x0 + x1) / 2, z1, 0], [z1 - z0, x1, (z0 + z1) / 2, Math.PI / 2], [x1 - x0, (x0 + x1) / 2, z0, Math.PI], [z1 - z0, x0, (z0 + z1) / 2, -Math.PI / 2]]) { k.push(cx, 0, cz, ry); const n = Math.round(w / 2.8), b = w / n; for (let i = 0; i < n; i++) { const x = -w / 2 + i * b, g = b * .13, d = 1.9; k.quad([x + g, y0, 0], [x + b - g, y0, 0], [x + b - g, y1, .35], [x + g, y1, .35], [.8, .8, 1, 1]); k.quad([x, y0, -d], [x + g, y0, 0], [x + g, y1, .35], [x, y1, -d], [.22, .7, .9, .3]).quad([x + b - g, y0, 0], [x + b, y0, -d], [x + b, y1, -d], [x + b - g, y1, .35], [.7, .22, .3, .9]); } k.pop(); }
  k.at(); k.lay(L.bitumen, 0x8a857a).lid([[x1 - .3, z1 - .3], [x0 + .3, z1 - .3], [x0 + .3, z0 + .3], [x1 - .3, z0 + .3]], y1 - .4); k.lid([[x1, z1], [x0, z1], [x0, z0], [x1, z0]], y0, -1, .5);
  slab(round(-9.1, 9.4, 29, 53.6, 1, 2), 19.4, 26, con); k.lay(L.bitumen, 0x8a857a);
  // broad steps on the side of the campus road
  if (rich) { k.lay(L.concrete, dark); for (let i = 0; i < 22; i++) k.at(38.5 + i * .75, 3.6 - i * .165 - 2, -24.6).box(.77, 4 - i * .02, 17.6); }
}
export function build(ctx) {
  const { group, solids, place, tex, scene } = ctx, mat = skin(tex), green = { put: (g, kind, l) => { const G = scene?.userData.green || group.parent?.userData.green; if (G) Promise.resolve(G.ready).then(() => { G.put(g, kind, l); g.updateMatrixWorld(true); }); } } /* late: while the city is built the plants have no shape yet */, y0 = deckY(ZP), R = rand(48);
  const make = (x, y, z, f, reach, more) => { const H = (a, b) => W.h(x + a, z + b) - y, mesh = rich => { const k = new Mk(); f(k, H, rich); const g = spot(new T.Mesh(k.geo(), mat)); if (rich) more?.(g); return g; }, s = new Site(mesh(false), () => mesh(true), reach); s.position.set(x, y, z); group.add(s); };
  make(X, y0, ZP, (k, H, r) => bridge(k, y0, r, H), 330, g => green.put(g, 'bush', tubs().flatMap(([x, z]) => [-.65, 0, .65].map(d => [x, deckY(z + ZP) - y0 + .7, z + d, R() * 6.28, .62 + R() * .25])))); place('unibridge', X, ZP, y0 - 8);
  let ly = 0; for (const [a, b] of [[-38, 0], [-38, 60], [-38, -60], [30, 0], [0, 60], [0, -60]]) ly = Math.max(ly, W.h(LIB[0] + a, LIB[1] + b)); make(LIB[0], ly, LIB[1], library, 420);
  const w = (a, b, r, lo, hi) => stop(solids, a, b, r, lo, hi), n = 12, dz = (Z1 - Z0) / n; for (const s of [-1, 1]) { for (let i = 0; i < n; i++) { const p = Z0 + i * dz, y = Math.min(deckY(p), deckY(p + dz)); w([X + s * (HW - .05), p], [X + s * (HW - .05), p + dz], .15, y - 2.5, y + 5); } w([X + s * 4.4, ZP - .5], [X + s * 4.4, ZP + .5], .9, -1e4, y0 - 3); }
  for (const [x, z] of tubs()) { const y = deckY(z + ZP); w([X + x, ZP + z - .9], [X + x, ZP + z + .9], .55, y - 2, y + 3); }
  const Q = [[-6489.5, -2646], [-6417, -2646], [-6417, -2514.6], [-6489.5, -2514.6]]; Q.forEach((p, i) => w(p, Q[(i + 1) % 4], .8));
}
export function update() { }
export async function lab({ scene, tex, ground, p }) { ground.visible = false; const World = await import('../world.js'); if (!W.b) { await World.load(() => { }); World.index(); } for (const _ of clear); const g = new T.Group(); scene.add(g); return labOf(scene, g, tex, p, [{ build }]); }
