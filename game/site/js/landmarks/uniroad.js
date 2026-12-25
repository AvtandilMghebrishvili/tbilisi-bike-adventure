// The highway above the university campus (Tsqneti Highway, west of the footbridge): no pavement, a steel guard rail and a row of tall pines on the valley side, a bare slope on the other.
// Plan: OpenStreetMap (ODbL). Look: own reading of street photographs. Notes: notes/z-nuts.md
import * as T from '../../lib/three.module.js';
import { W, rand } from '../world.js';
import { wall as stop } from '../solids.js';
import { Mk, L, skin, Site, spot, labOf } from './chronicle.js';
import { cleared, trees } from './stadium.js';
import { fell } from './oldchurches.js';

export const ids = ['uniroad'];
const A = [-8461, -2296], B = [-6984, -2185], STEP = 4, RUN = 30; let E = null, V = null;
// a point of the road by its length from the west end; the last two are the unit vector to the valley (north)
const at = s => { const P = E.P; let j = 1; while (j < E.k - 1 && E.S[j] < s) j++; const ax = P[2 * j - 2], az = P[2 * j - 1], dx = P[2 * j] - ax, dz = P[2 * j + 1] - az, l = Math.hypot(dx, dz) || 1, t = s - E.S[j - 1], f = V; return [ax + dx / l * t, az + dz / l * t, f * dz / l, -f * dx / l]; };
const off = (x, z) => { let d = 1e9; for (let j = 1; j < E.k; j++) { const ax = E.P[2 * j - 2], az = E.P[2 * j - 1], ex = E.P[2 * j] - ax, ez = E.P[2 * j + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); d = Math.min(d, Math.hypot(x - ax - ex * t, z - az - ez * t)); } return d; };
export const clear = cleared([], () => {
  const is = (e, j, p) => Math.hypot(e.P[2 * j] - p[0], e.P[2 * j + 1] - p[1]) < 4; E = W.edges.find(e => e.c === 3 && !e.br && !e.tu && (is(e, 0, A) && is(e, e.k - 1, B) || is(e, 0, B) && is(e, e.k - 1, A))) || null; if (!E) return;
  V = E.P[0] < E.P[2 * E.k - 2] ? 1 : -1; E.lk = { cob: false, kerb: false, pw: 0, pk: 2, kind: 2, h: 0 }; E.vg = 1; // asphalt to the grass, no street furniture
  const box = (x, z) => x > -8475 && x < -6975 && z > -2420 && z < -2120, near = (x, z) => box(x, z) && off(x, z) < 13, t0 = W.treeless; W.treeless = (x, z) => near(x, z) || !!t0?.(x, z);
  const mid = []; for (let s = 0; s < E.L; s += 60) { const p = at(s); mid.push([p[0], p[1], 50]); } fell((x, z) => near(x, z), mid);
  const R = rand(6699), N = [], b = W.b, houses = []; for (let i = 0; i < b.n; i++) if (b.kind[i] !== 8 && box(b.x[i], b.z[i])) houses.push([b.x[i], b.z[i], Math.hypot(b.w[i], b.d?.[i] || b.w[i]) / 2 + 2]);
  const add = (s, u) => { const [x, z, nx, nz] = at(s), X = x + nx * u, Z = z + nz * u; if (!houses.some(h => Math.hypot(h[0] - X, h[1] - Z) < h[2])) N.push([X, Z, 64 + 11 + (R() < .5 ? 1 : 0)]); }, w = E.w / 2;
  for (let s = 12; s < E.L - 12; s += 5 + R() * 5) { const gap = Math.sin(s * .021) + Math.sin(s * .0083 + 1) > 1.25; if (gap) continue; add(s, w + 2.6 + R() * 1.6); if (R() < .45) add(s + 3, w + 6.5 + R() * 4); }
  for (let s = 20; s < E.L - 20; s += 22 + R() * 45) add(s, -(w + 7 + R() * 5.5)); trees(N);
});
function rail(k, g, s0, s1, rich) {
  const n = Math.max(1, Math.round((s1 - s0) / STEP)), u = E.w / 2 + .75, P = []; for (let i = 0; i <= n; i++) { const [x, z, a, b] = at(s0 + (s1 - s0) * i / n); P.push([x + a * u, z + b * u, a, b]); }
  const up = p => W.h(p[0], p[1]) - g.y; for (let i = 0; i < n; i++) { const p = P[i], q = P[i + 1], a = new T.Vector3(p[0] - g.x, up(p) + .62, p[1] - g.z), b = new T.Vector3(q[0] - g.x, up(q) + .62, q[1] - g.z), m = a.clone().add(b).multiplyScalar(.5), d = b.sub(a), l = d.length(); k.at(m.x, m.y, m.z, Math.atan2(d.x, d.z), -Math.asin(d.y / l)); k.lay(L.plain, 0xa4a9aa);
    if (rich) { k.box(.03, .31, l + .1); for (const h of [-.1, .1]) { k.at(m.x - p[2] * .03, m.y + h, m.z - p[3] * .03, Math.atan2(d.x, d.z), -Math.asin(d.y / l)); k.box(.06, .09, l + .1); } k.lay(L.plain, 0x7f8586).at(p[0] - g.x + p[2] * .13, up(p) + .28, p[1] - g.z + p[3] * .13, Math.atan2(d.x, d.z)).box(.1, 1.1, .14); } else k.box(.06, .3, l); }
  return P;
}
export function build(ctx) {
  if (!E) return; const { group, solids, tex } = ctx, mat = skin(tex), n = Math.round((E.L - 24) / (RUN * 4)), d = (E.L - 24) / n;
  for (let i = 0; i < n; i++) { const s0 = 12 + i * d, c = at(s0 + d / 2), g = { x: c[0], z: c[1], y: W.h(c[0], c[1]) }, mesh = rich => { const k = new Mk(); rail(k, g, s0, s0 + d, rich); return spot(new T.Mesh(k.geo(), mat)); }, s = new Site(mesh(false), () => mesh(true), 130); s.position.set(g.x, g.y, g.z); group.add(s);
    const P = rail(new Mk(), g, s0, s0 + d, false); for (let j = 3; j < P.length + 2; j += 3) stop(solids, P[j - 3], P[Math.min(j, P.length - 1)], .15); }
}
export function update() { }
export async function lab({ scene, tex, ground, p }) { ground.visible = false; const World = await import('../world.js'); if (!W.b) { await World.load(() => { }); World.index(); } for (const _ of clear); const g = new T.Group(); scene.add(g); return labOf(scene, g, tex, p, [{ build }]); }
