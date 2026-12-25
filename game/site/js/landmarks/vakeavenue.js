// Chavchavadze Avenue as it was rebuilt about 2020: between the kerb and the pavement a strip of grass with big round shrubs, and behind it a black cycle path where no cycle lane is painted on the road;
// at Bagebi a clipped hedge along both kerbs. Which stretch has what: lane tags of OpenStreetMap (ODbL), flags set by vakeplaces.js (e.vg, e.bk). Looks: own reading of street photographs of 2018 to 2024.
import * as T from '../../lib/three.module.js';
import { W, along } from '../world.js';
import { crossings } from '../ground.js';
import { Mk, stone, free, inv, inHouse } from './stadium.js';
import { wall as stopWall } from '../solids.js';

const TS = 100, SHOW = 170, tiles = new Map(), STILL = /[?&](still|m=)/.test(globalThis.location?.search || ''); let group, tx, made = [];
export const ids = ['vakeavenue'];
export const clear = [[44.74184, 41.7097, 4]];     // a plain box stands there in the map: the old gate house at the way up to the Bagebi campus
const GATE = [-4959.4, -1810, .98], WALL = [[-4944.7, -1820], [-4930.2, -1797.6]];     // x, z, heading of its arch; the cream wall across the street
export const count = () => made;
const tile = (x, z) => { const i = Math.floor(x / TS), j = Math.floor(z / TS), k = i + ',' + j; let t = tiles.get(k); if (!t) tiles.set(k, t = { x: (i + .5) * TS, z: (j + .5) * TS, bed: [], path: [], bush: [], tuft: [], hedge: [] }); return t; };

export function build(ctx) {
  group = ctx.group; tx = ctx.tex; const { solids } = ctx, o = [0, 0, 0, 0], done = new Set(), zeb = new Map(), t = W.t, near = (x, z, r) => { const i = Math.floor((z - W.Z0) / 200) * W.TX + Math.floor((x - W.X0) / 200); for (let k = W.tFirst[i]; k < W.tFirst[i + 1]; k++) if (Math.hypot(t.x[k] - x, t.z[k] - z) < r) return true; return false; };
  const cross = (x, z) => { const i = Math.floor((z - W.Z0) / 200) * W.TX + Math.floor((x - W.X0) / 200); if (!zeb.has(i)) zeb.set(i, crossings(i)); return zeb.get(i).some(y => Math.abs((x - y.x) * y.dx + (z - y.z) * y.dz) < 2.9 && Math.hypot(x - y.x, z - y.z) < y.e.w / 2 + 6); };
  let n = 0, beds = 0, hedges = 0;
  for (const L of W.tileEdges) for (const e of L) {
    if (!e.vg || done.has(e)) continue; done.add(e); const west = e.vg === 2, hw = e.w / 2, D = 2, N = Math.floor(e.L / D); if (west && inv(e.P[0], e.P[1])[0] > 44.7447) continue;
    for (const side of west ? [-1, 1] : [1]) for (let i = 0, last = null; i < N; i++) {
      const at = (s, u) => { along(e, s, o); return [o[0] - o[3] * u * side, o[1] + o[2] * u * side]; }, s = (i + .5) * D, m = west ? .55 : 1.1, c = at(s, hw + m), bed = !cross(...c) && [0, D / 2, D].every(q => { const p = at(i * D + q, hw + m); return free(...p, west ? .4 : .85) && !inHouse(...p); });
      if (west) { if (!bed) { last = null; continue; } const G = tile(...c), a = Math.atan2(-o[3], o[2]); for (const q of [.5, 1.5]) { const p = at(i * D + q, hw + m); G.hedge.push([p[0], W.h(...p) - .04, p[1], a, 1.02]); hedges++; } const p = at(i * D, hw + m), q = at((i + 1) * D, hw + m); if (last && i % 4 < 3) last[1] = q; else { if (last) stopWall(solids, ...last, .25); last = [p, q]; } if (i === N - 1) stopWall(solids, ...last, .25); continue; }
      const strip = (l, u0, u1) => tile(...c)[l].push([at(i * D, u0), at((i + 1) * D, u0), at((i + 1) * D, u1), at(i * D, u1)]);
      if (!e.bk && [2.8].every(u => { const p = at(s, hw + u); return free(...p, .2) && !inHouse(...at(s, hw + 4.4)); })) strip('path', hw + 2.1, hw + 3.5);
      if (!bed) continue; beds++; const prev = i && last === i - 1; last = i; strip('bed', hw + .22, hw + 2); tile(...c).bed.at(-1).end = !prev; const G = tile(...c);
      for (let k = 0; k < 7; k++) { const q = ++n * .618 % 1, v = n * .377 % 1, p = at((i + q) * D, hw + .45 + v * 1.35); G.tuft.push([p[0], W.h(...p) + .03, p[1], n, .5 + v * .35]); }
      if (i % 2 === 0 && n * .271 % 1 < .86) { const p = at(s, hw + 1.1); if (!near(...p, 1)) { const z = 1.15 + n * .1 % .45; G.bush.push([p[0], W.h(...p) - .02, p[1], n, z, 0, 0, .95]); stopWall(solids, p, [p[0] + .01, p[1]], .45); } }
    }
  }
  // the highway below Mziuri Park: tall clipped conifers along both sides, behind the footway
  for (const L of W.tileEdges) for (const e of L) if (e.c === 2 && !e.br && !e.tu && !done.has(e) && /Amirejibi/.test(W.names[e.n - 1]?.[1])) { const q = inv((e.P[0] + e.P[2 * e.k - 2]) / 2, 0)[0]; if (q < 44.7712 || q > 44.7759) continue; done.add(e); for (let s = 5; s < e.L - 4; s += 3) { along(e, s, o); const u = e.w / 2 + 2.75, p = [o[0] - o[3] * u, o[1] + o[2] * u]; if (!free(...p, 1) || inHouse(...p)) continue; const v = ++n * .618 % 1; tile(...p).hedge.push([p[0], W.h(...p) - 1.15, p[1], Math.atan2(-o[3], o[2]), 2.6, 0, 0, 2.45 + v * .35, 3.3]); hedges += 3; stopWall(solids, [p[0] - o[2] * 1.5, p[1] - o[3] * 1.5], [p[0] + o[2] * 1.5, p[1] + o[3] * 1.5], .7); } }
  tile(...GATE).gate = 1; stopWall(solids, [GATE[0] - .4, GATE[1] - .4], [GATE[0] + .4, GATE[1] + .4], 1.5); stopWall(solids, ...WALL, .2);
  made = [beds * 2, hedges, tiles.size];
}
function make(q) {
  const g = new T.Group(), k = new Mk(false), y0 = W.h(q.x, q.z), h = (p, y) => [p[0] - q.x, W.h(...p) + y - y0, p[1] - q.z];
  for (const [a, b, c, d] of q.bed) { k.s('gravel', 0x6f8a3c).q(h(a, .07), h(b, .07), h(c, .07), h(d, .07), [0, 1, 0]); k.s('concrete', 0xa7a39a).q(h(d, -.1), h(c, -.1), h(c, .09), h(d, .09), [d[0] - a[0], 0, d[1] - a[1]]).q(h(a, -.1), h(b, -.1), h(b, .07), h(a, .07), [a[0] - d[0], 0, a[1] - d[1]]); }
  for (const [a, b, c, d] of q.path) k.s('bitumen', 0x4b4c4e).q(h(a, .03), h(b, .03), h(c, .03), h(d, .03), [0, 1, 0]);
  if (q.gate) {
    const [x, z, a] = GATE; k.push(x - q.x, W.h(x, z) - y0, z - q.z, a).s('tuff', 0xb99f7c); k.box(-1.5, 1.5, -.5, .5, -1.4, 1.4).box(-1.35, 1.35, .5, 4.3, -1.25, 1.25, 'bt').box(-1.6, 1.6, 4.3, 4.6, -1.5, 1.5, '').box(-1.45, 1.45, 4.6, 4.8, -1.35, 1.35);
    for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(s * 1.2 - .3, s * 1.2 + .3, 4.8, 5.3, t * 1.1 - .3, t * 1.1 + .3); const arch = (w, y) => { const P = [[-w, .5]]; for (let i = 0; i <= 12; i++) P.push([-Math.cos(i / 12 * Math.PI) * w, y + Math.sin(i / 12 * Math.PI) * w]); P.push([w, .5]); return P; };
    k.s('tuff', 0xc9b28f).prism(arch(1.02, 2.6), 1.25, 1.33); k.s('tuff', 0x8d7860).prism(arch(.8, 2.6), 1.33, 1.335); k.s('ashlar', 0xb5a184); for (const u of [2.5, 5.7]) k.box(u - .28, u + .28, -.5, 2.7, -.28, .28).box(u - .36, u + .36, 2.7, 2.85, -.36, .36, ''); k.s('metal', 0x2c2723); for (let u = 2.8; u < 5.42; u += .13) k.bar([u, .08, 0], [u, 2.2 + .25 * Math.sin((u - 2.8) / 2.6 * Math.PI), 0], .025, 3); for (const y of [.15, 1.1, 2.1]) k.bar([2.78, y, 0], [5.42, y, 0], .045); k.pop();
    const [A, B] = WALL, l = Math.hypot(B[0] - A[0], B[1] - A[1]), m = 9, P = i => [A[0] + (B[0] - A[0]) * i / m, A[1] + (B[1] - A[1]) * i / m], N = [-(B[1] - A[1]) / l * .15, (B[0] - A[0]) / l * .15], off = (p, s) => [p[0] + N[0] * s, p[1] + N[1] * s];
    for (let i = 0; i < m; i++) { const a = P(i), b = P(i + 1); k.s('plaster', 0xe2d9c2); for (const s of [-1, 1]) k.q(h(off(a, s), -.5), h(off(b, s), -.5), h(off(b, s), 2.1), h(off(a, s), 2.1), [N[0] * s, 0, N[1] * s]); k.q(h(off(a, -1), 2.1), h(off(b, -1), 2.1), h(off(b, 1), 2.1), h(off(a, 1), 2.1), [0, 1, 0]); if (!i || i === m - 1) { const e = i ? b : a, d = i ? 1 : -1; k.q(h(off(e, -1), -.5), h(off(e, 1), -.5), h(off(e, 1), 2.1), h(off(e, -1), 2.1), [(B[0] - A[0]) * d, 0, (B[1] - A[1]) * d]); } }
  }
  if (k.I.length) { const m = new T.Mesh(k.geo(), stone(tx)); m.position.set(q.x, y0, q.z); m.receiveShadow = true; m.castShadow = !!q.gate; m.userData.rings = q.gate ? 3 : 0; g.add(m); }
  const G = group.parent?.userData.green; if (G?.put) for (const n of ['bush', 'tuft', 'hedge']) if (q[n].length) G.put(g, n, q[n]); return g;
}
export function update(t, eye) {
  if (!eye || !group?.parent?.userData.green) return; let one = 0; for (const q of tiles.values()) { const d = Math.max(Math.abs(eye.x - q.x), Math.abs(eye.z - q.z)) - TS / 2, on = d < SHOW && eye.y - W.h(q.x, q.z) < 160; if (on && !q.g && (STILL || !one)) { q.g = make(q); group.add(q.g); one = 1; } if (q.g) q.g.visible = on; }
}
