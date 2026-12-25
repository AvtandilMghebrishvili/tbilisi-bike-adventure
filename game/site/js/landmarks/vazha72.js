// Vazha-Pshavela Avenue 72: the long low office house of the ministry, green glass between concrete fins, behind a tall clipped hedge. No name, no emblem.
// Plan: OpenStreetMap (ODbL). Look: own reading of street photographs. Notes: notes/z-nuts.md
import * as T from '../../lib/three.module.js';
import { W, rand } from '../world.js';
import { wall as stop } from '../solids.js';
import { Mk, L, skin, Site, spot, labOf } from './chronicle.js';
import { cleared } from './stadium.js';
import { fell } from './oldchurches.js';

export const ids = ['vazha72'];
const P = [[-5514.7, -3333], [-5493.4, -3336], [-5502.1, -3399.5], [-5706.1, -3371.5], [-5703.3, -3351.4], [-5687.6, -3353.5], [-5686.7, -3347.1], [-5640.4, -3353.4], [-5635.3, -3316.6], [-5616.5, -3319.2], [-5622.3, -3361.7], [-5580.6, -3367.4], [-5574.7, -3324.7], [-5555.7, -3327.3], [-5561.6, -3369.8], [-5545.5, -3372], [-5542, -3347.2], [-5517.1, -3350.6]];
const O = [-5604, -3385.5], H = 13.2, HEDGE = [[[-5701.4, -3404.2], [-5628.5, -3413.6]], [[-5618.1, -3415], [-5500, -3430.4]]], AREA = P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
export const clear = cleared([], () => { const B = W.b, x = -5599.7, z = -3362.6; for (let i = 0; i < B.n; i++) if (Math.abs(B.x[i] - x) < 14 && Math.abs(B.z[i] - z) < 24 && B.w[i] > 180) B.kind[i] = 8; fell((x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }, [[-5560, -3360, 75], [-5650, -3355, 75]]); });
function house(k, g, rich) {
  const con = 0xc3bba9, R = rand(72), Q = AREA > 0 ? P : [...P].reverse(), y0 = 0;
  Q.forEach((p, i) => { // each wall looks to +z of its own frame
    const q = Q[(i + 1) % Q.length], A = q, B = p; // area above 0 in x, z: the outside is (dz, -dx), so each wall is drawn from its end
    const l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(l / 3)), w = l / n, street = l > 150; k.push((A[0] + B[0]) / 2 - O[0], 0, (A[1] + B[1]) / 2 - O[1], Math.atan2(-(B[1] - A[1]), B[0] - A[0])); let lo = Math.min(g(A[0] - O[0], A[1] - O[1]), g(B[0] - O[0], B[1] - O[1])) - 1;
    k.lay(L.ashlar, 0xa79f90).rect(-l / 2, lo, l / 2, y0 + 1, 0); k.lay(L.concrete, con).rect(-l / 2, y0 + 1, l / 2, y0 + 2, 0).rect(-l / 2, y0 + 4.2, l / 2, y0 + 5.2, 0).rect(-l / 2, 11.9, l / 2, H, 0);
    const blank = c => street && (Math.abs(c - n * .43) < 3.6); // the plain concrete bay with the gate behind it
    for (let c = 0; c < n; c++) { const x0 = -l / 2 + c * w, x1 = x0 + w, x = (x0 + x1) / 2; if (blank(c)) { k.lay(L.concrete, con).rect(x0, y0 + 2, x1, 8.6, 0); } else k.pane(x0, y0 + 2, x1, y0 + 4.2, -.02);
      for (const [a, b] of blank(c) ? [[8.6, 11.9]] : [[5.2, 8.3], [8.6, 11.9]]) if (rich) { k.lay(L.plain, [0x1d6a5b, 0x23776a, 0x185a50, 0x2f8672][R() * 4 | 0]).rect(x0, a, x1, b, -.45).lay(L.concrete, 0x8f897c).quad([x0, a, 0], [x1, a, 0], [x1, a, -.45], [x0, a, -.45], .8).quad([x0, b, -.45], [x1, b, -.45], [x1, b, 0], [x0, b, 0], .5); k.lay(L.plain, 0x2a3331).rect(x - .04, a, x + .04, b, -.42).rect(x0, b - .8, x1, b - .74, -.42); } else k.lay(L.plain, 0x1f6d5f).rect(x0, a, x1, b, 0); }
    k.lay(L.concrete, 0xcbc4b3); for (let c = 0; c <= n; c++) k.at(-l / 2 + c * w, 8.5, .12).box(.32, 6.9, .7); k.at(0, 8.45, .06).box(l, .34, .5).at(0, 12.6, .2).box(l + .5, 1.4, .7); k.pop();
  });
  k.at(); const r = Q.map(p => [p[0] - O[0], p[1] - O[1]]); k.lay(L.bitumen, 0x8d887d).lid(r, H - .1); const t = Math.atan2(28, 204); // roof rooms and the aerials
  for (const [x, w] of [[-8, 24], [68, 16]]) { k.lay(L.concrete, 0xb0a897).at(x, H + 1.5, 8 - x * .137, t).box(w, 3.2, 7); if (rich) { k.lay(L.plain, 0x8b8f92); for (const e of [-1, 1]) k.at(x + e * 5, H + 5.5, 8 - x * .137).cyl(.06, .04, 6, 6); } }
}
// a solid clipped body, so that the hedge stands even when the leaves on it are not drawn
function hedge(k, g) { const R = rand(6); k.at(); for (const [a, b] of HEDGE) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 2.4); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = a[0] + (b[0] - a[0]) * t - O[0], z = a[1] + (b[1] - a[1]) * t - O[1], h = 3.6 + R() * .35; k.lay(L.plain, [0x26371d, 0x2b3d20, 0x22331b][R() * 3 | 0]).at(x, g(x, z) + h / 2 - .2, z, Math.atan2(-(b[1] - a[1]), b[0] - a[0])).box(l / n + .1, h - .35, .62 + R() * .14); } } }
export function build(ctx) {
  const { group, solids, tex, scene } = ctx, mat = skin(tex), green = { put: (g, kind, l) => { const G = scene?.userData.green || group.parent?.userData.green; if (G) Promise.resolve(G.ready).then(() => { G.put(g, kind, l); g.updateMatrixWorld(true); }); } } /* late: while the city is built the plants have no shape yet */, y = W.h(O[0], O[1] - 6), g = (a, b) => W.h(O[0] + a, O[1] + b) - y, R = rand(5), mesh = rich => { const k = new Mk(); house(k, g, rich); hedge(k, g); return spot(new T.Mesh(k.geo(), mat)); };
  const s = new Site(mesh(false), () => { const m = mesh(true), V = []; for (const [a, b] of HEDGE) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / .95); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; V.push([x - O[0], g(x - O[0], z - O[1]) - .1, z - O[1], .137 + (R() - .5) * .16, 1.05 + R() * .2, 0, 0, 3.4 + R() * .9]); } } green.put(m, 'hedge', V); return m; }, 330); s.position.set(O[0], y, O[1]); group.add(s);
  P.forEach((p, i) => stop(solids, p, P[(i + 1) % P.length], .3)); for (const [a, b] of HEDGE) stop(solids, a, b, .5);
}
export function update() { }
export async function lab({ scene, tex, ground, p }) { ground.visible = false; const World = await import('../world.js'); if (!W.b) { await World.load(() => { }); World.index(); } for (const _ of clear); const g = new T.Group(); scene.add(g); return labOf(scene, g, tex, p, [{ build }]); }
