// Javakhishvili Street beside the Radisson: one level face for both tubes under the way up to the square (it stands clear of that way), one solid median between the two open cuttings,
// and narrow footways on the way up. Plans: OpenStreetMap (ODbL). No street photographs show this corner: the faces are guessed. notes/w10-portal.md
import { W, along, openCut } from '../world.js';
import { wall as stopWall } from '../solids.js';
import { Spot, cleared } from './stadium.js';

const { hypot, min, max, ceil } = Math;
const near = (e, x, z, r) => { const n = 2 * e.k; return hypot(e.P[0] - x, e.P[1] - z) < r || hypot(e.P[n - 2] - x, e.P[n - 1] - z) < r; };
export const ids = ['w10portal'];
let N = [], S = [], up = null, X0 = -624, face = null; const XE = -582.5, HALF = 3.6;          // northern and southern road, the way up; where the median begins and ends; half a tube with its ledges
// a road at x: [z, height, slope of its line]
const line = L => { const o = [0, 0, 0, 0], Q = []; for (const e of L) { const m = ceil(e.L); for (let i = 0; i <= m; i++) { along(e, e.L * i / m, o); const f = i / m * ((e.Y?.length || 1) - 1), j = min(f | 0, (e.Y?.length || 2) - 2); Q.push([o[0], o[1], e.Y ? e.Y[j] + (e.Y[j + 1] - e.Y[j]) * (f - j) : W.h(o[0], o[1])]); } } Q.sort((a, b) => a[0] - b[0]); return x => { let i = 1; while (i < Q.length - 1 && Q[i][0] < x) i++; const a = Q[i - 1], b = Q[i], t = min(1, max(0, (x - a[0]) / (b[0] - a[0] || 1))); let p = i - 1, q = i; while (p > 0 && Q[i][0] - Q[p][0] < 2) p--; while (q < Q.length - 1 && Q[q][0] - Q[i][0] < 2) q++; return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, (Q[q][1] - Q[p][1]) / (Q[q][0] - Q[p][0] || 1)]; }; };
let A, B, R;
export const clear = cleared([], () => {
  const own = W.edges.filter(e => e.c === 5 && e.P[0] < -540 && e.P[0] > -740 && e.P[1] < -1090 && e.P[1] > -1185);
  up = own.find(e => e.br && !e.un && near(e, -554, -1107, 3) && near(e, -631, -1121, 3)); N = own.filter(e => near(e, -604, -1119, 2) || near(e, -589, -1114, 2)); S = own.filter(e => near(e, -606, -1110, 2)); if (!up || N.length < 2 || S.length < 2) { up = null; return; }
  up.sd = .9; A = line(N); B = line(S); R = line([up]);
  // where both tubes close: the same line for the two
  const shut = (e, x) => { const O = openCut(e), m = O.length - 1, o = [0, 0, 0, 0]; for (let j = 0; j <= m; j++) { along(e, e.L * j / m, o); if (o[0] > -650) O[j] = o[0] > x ? 1 : 0; } e.cuts = true; }; for (const e of [...N, ...S]) if (e.un && !e.ramp) shut(e, X0);
  const old = W.noMouth; W.noMouth = (x, z) => x > -632 && x < -616 && z > -1128 && z < -1110 || !!old?.(x, z);
  // no walls of their own on the sides that look at the median
  for (const e of N) if (e.un) { const b = e.bare; e.bare = (q, g) => q.x > X0 - 1 && q.x < XE + 1 && q.nz * g > 0 || !!b?.(q, g); }
  for (const e of S) if (e.un) { const b = e.bare; e.bare = (q, g) => q.x > X0 - 1 && q.x < XE + 1 && q.nz * g < 0 || !!b?.(q, g); }
});
const wide = (f, x) => { const q = f(x); return HALF * hypot(1, q[2]); }, inner = x => { const a = A(x), b = B(x); let n = a[0] + wide(A, x), s = b[0] - wide(B, x); if (s - n < .5) n = s = (n + s) / 2, n -= .25, s += .25; return [n, s, min(a[1], b[1]), max(a[1], b[1])]; };
const land = (x, n, s) => max(W.h(x, n), W.h(x, (n + s) / 2), W.h(x, s));
function* make(k, fine) {
  const o = this, P = (x, y, z) => [x - o.x, y - o.y, z - o.z], step = fine ? 2 : 6, L = []; for (let x = X0 - .4; x < XE; x += step) L.push(x); L.push(XE);
  // the median: vertical sides, a level top that hides the strip of land between the cuttings, a coping
  const T = L.map(x => { const [n, s, , r] = inner(x); return [x, n, s, max(r + .55, land(x, n, s) + .22)]; }); for (let i = T.length - 2; i >= 0; i--) T[i][3] = max(T[i][3], T[i + 1][3]);
  for (let i = 1; i < T.length; i++) { const [x0, n0, s0, t0] = T[i - 1], [x1, n1, s1, t1] = T[i], g0 = inner(x0)[2] - .3, g1 = inner(x1)[2] - .3; k.s('concrete', 0x9b968b).q(P(x0, g0, s0), P(x1, g1, s1), P(x1, t1, s1), P(x0, t0, s0), [0, 0, 1]).q(P(x0, g0, n0), P(x1, g1, n1), P(x1, t1, n1), P(x0, t0, n0), [0, 0, -1]); k.s('concrete', 0xb0aba0).q(P(x0, t0, n0 - .06), P(x1, t1, n1 - .06), P(x1, t1, s1 + .06), P(x0, t0, s0 + .06), [0, 1, 0]); for (const [a, b, d] of [[n0 - .06, n1 - .06, -1], [s0 + .06, s1 + .06, 1]]) k.q(P(x0, t0 - .16, a), P(x1, t1 - .16, b), P(x1, t1, b), P(x0, t0, a), [0, 0, d]); }
  { const [x, n, s, t] = T[T.length - 1], g = inner(x)[2] - .3; k.s('concrete', 0x9b968b).q(P(x, g, n), P(x, g, s), P(x, t, s), P(x, t, n), [1, 0, 0]); for (let i = 0; i < 4; i++) k.s('paint', i % 2 ? 0x2a2a2a : 0xe9e8e2).q(P(x + .02, t - .5, n + (s - n) * i / 4), P(x + .02, t - .5, n + (s - n) * (i + 1) / 4), P(x + .02, t - .02, n + (s - n) * (i + 1) / 4), P(x + .02, t - .02, n + (s - n) * i / 4), [1, 0, 0]); } yield;
  // the face over both openings: from the way up to the wall of the yard; under the way up only a beam
  const f = face, x = X0 + .25, xb = X0 - .7, box = (z0, z1, y0, y1, c = 0x9b968b, d = 0) => { k.s('concrete', c).box(xb - d - o.x, x + d - o.x, y0 - o.y, y1 - o.y, z0 - o.z, z1 - o.z); };
  box(f.n, f.edge, f.sof, f.under, 0x8d887d); box(f.edge, f.s, f.sof, f.top); box(f.edge, f.s, f.top, f.top + .16, 0xb0aba0, .1); box(f.edge, f.s, f.sof - .02, f.sof + .4, 0xaaa598, .06); box(f.s - 1.5, f.s, f.y - .6, f.sof, 0x9b968b); box(f.n, f.n + .5, f.y - .6, f.sof, 0x8d887d);
  const [n, s] = inner(X0); box(n, s, f.y - .4, f.sof, 0x9b968b); k.s('metal', 0x3a3f42); const zz = xb + .5 - o.x, y = f.top + .16 - o.y; k.bar([zz, y + .95, f.edge - o.z], [zz, y + .95, f.s - o.z], .06).bar([zz, y + .5, f.edge - o.z], [zz, y + .5, f.s - o.z], .035); for (let z = f.edge + .1; z < f.s; z += fine ? 1.4 : 4) k.bar([zz, y, z - o.z], [zz, y + .95, z - o.z], .05); yield;
}
export function build(ctx) {
  if (!up) return; const a = A(X0), b = B(X0), r = R(X0), s = b[0] + wide(B, X0) + 1.1, edge = r[0] + (up.w / 2 + up.sd) * hypot(1, r[2]), y = max(a[1], b[1]), h = max(...[.8, 2, 3.5].flatMap(d => [edge + .4, (edge + s) / 2, s].map(z => W.h(X0 - d, z)))); face = { n: a[0] - wide(A, X0) - .4, s, edge, y, sof: y + 5, under: r[1] - .3, top: max(h + .2, y + 5.6) };
  ctx.group.add(new Spot({ x: -604, z: -1115, y, r: 30, show: 380, make }, ctx.tex));
  for (const q of [0, 1]) for (let x = X0; x < XE - .1; x += 6) { const e = min(XE, x + 6); stopWall(ctx.solids, [x, inner(x)[q]], [e, inner(e)[q]], .15, 400, r[1] - 3); }

}
export function update() { }
